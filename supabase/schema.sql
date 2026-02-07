-- Supabase Database Schema for Birthday Reminder App
-- Run this in Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (extends Supabase auth.users)
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    -- Email notification settings
    reminder_days_before INTEGER DEFAULT 3 CHECK (reminder_days_before >= 0 AND reminder_days_before <= 30),
    reminder_time TEXT DEFAULT '09:00' CHECK (reminder_time ~ '^([01]?[0-9]|2[0-3]):[0-5][0-9]$'),
    timezone TEXT DEFAULT 'UTC',
    email_notifications_enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Birthday groups table
CREATE TABLE public.groups (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Group members table
CREATE TABLE public.members (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    group_id UUID REFERENCES public.groups(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    birthday DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notification log table (prevent duplicate emails)
CREATE TABLE public.notification_log (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    member_id UUID REFERENCES public.members(id) ON DELETE CASCADE NOT NULL,
    notification_date DATE NOT NULL,
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(member_id, notification_date)
);

-- Indexes for performance
CREATE INDEX idx_groups_user_id ON public.groups(user_id);
CREATE INDEX idx_members_group_id ON public.members(group_id);
CREATE INDEX idx_members_birthday ON public.members(birthday);
CREATE INDEX idx_notification_log_member ON public.notification_log(member_id, notification_date);

-- Row Level Security (RLS) Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_log ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile" 
    ON public.profiles FOR SELECT 
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" 
    ON public.profiles FOR UPDATE 
    USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" 
    ON public.profiles FOR INSERT 
    WITH CHECK (auth.uid() = id);

-- Groups policies
CREATE POLICY "Users can view own groups" 
    ON public.groups FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can create own groups" 
    ON public.groups FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own groups" 
    ON public.groups FOR UPDATE 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own groups" 
    ON public.groups FOR DELETE 
    USING (auth.uid() = user_id);

-- Members policies
CREATE POLICY "Users can view members of own groups" 
    ON public.members FOR SELECT 
    USING (
        EXISTS (
            SELECT 1 FROM public.groups 
            WHERE groups.id = members.group_id 
            AND groups.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can create members in own groups" 
    ON public.members FOR INSERT 
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.groups 
            WHERE groups.id = members.group_id 
            AND groups.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update members in own groups" 
    ON public.members FOR UPDATE 
    USING (
        EXISTS (
            SELECT 1 FROM public.groups 
            WHERE groups.id = members.group_id 
            AND groups.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete members from own groups" 
    ON public.members FOR DELETE 
    USING (
        EXISTS (
            SELECT 1 FROM public.groups 
            WHERE groups.id = members.group_id 
            AND groups.user_id = auth.uid()
        )
    );

-- Notification log policies (service role only for cron jobs)
CREATE POLICY "Service role can manage notification logs" 
    ON public.notification_log FOR ALL 
    USING (true)
    WITH CHECK (true);

-- Function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email)
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_groups_updated_at
    BEFORE UPDATE ON public.groups
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER update_members_updated_at
    BEFORE UPDATE ON public.members
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Function to get upcoming birthdays (for cron job)
-- Handles year boundaries and leap years correctly
CREATE OR REPLACE FUNCTION public.get_upcoming_birthdays(days_ahead INTEGER DEFAULT 3)
RETURNS TABLE (
    member_id UUID,
    member_name TEXT,
    member_email TEXT,
    birthday DATE,
    group_id UUID,
    group_name TEXT,
    user_id UUID,
    user_email TEXT,
    days_until INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        m.id as member_id,
        m.name as member_name,
        m.email as member_email,
        m.birthday,
        g.id as group_id,
        g.name as group_name,
        p.id as user_id,
        p.email as user_email,
        (
            -- Calculate the next occurrence of this birthday
            CASE 
                WHEN (
                    -- This year's birthday (handle Feb 29 -> Feb 28 for non-leap years)
                    MAKE_DATE(
                        EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
                        EXTRACT(MONTH FROM m.birthday)::INTEGER,
                        LEAST(
                            EXTRACT(DAY FROM m.birthday)::INTEGER,
                            -- Handle Feb 29 for non-leap years
                            CASE 
                                WHEN EXTRACT(MONTH FROM m.birthday) = 2 AND EXTRACT(DAY FROM m.birthday) = 29
                                    AND NOT (EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 4 = 0 
                                        AND (EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 100 != 0 
                                            OR EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 400 = 0))
                                THEN 28
                                ELSE EXTRACT(DAY FROM m.birthday)::INTEGER
                            END
                        )
                    )
                ) >= CURRENT_DATE
                THEN (
                    MAKE_DATE(
                        EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
                        EXTRACT(MONTH FROM m.birthday)::INTEGER,
                        LEAST(
                            EXTRACT(DAY FROM m.birthday)::INTEGER,
                            CASE 
                                WHEN EXTRACT(MONTH FROM m.birthday) = 2 AND EXTRACT(DAY FROM m.birthday) = 29
                                    AND NOT (EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 4 = 0 
                                        AND (EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 100 != 0 
                                            OR EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 400 = 0))
                                THEN 28
                                ELSE EXTRACT(DAY FROM m.birthday)::INTEGER
                            END
                        )
                    ) - CURRENT_DATE
                )::INTEGER
                ELSE (
                    -- Next year's birthday
                    MAKE_DATE(
                        EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER + 1,
                        EXTRACT(MONTH FROM m.birthday)::INTEGER,
                        LEAST(
                            EXTRACT(DAY FROM m.birthday)::INTEGER,
                            CASE 
                                WHEN EXTRACT(MONTH FROM m.birthday) = 2 AND EXTRACT(DAY FROM m.birthday) = 29
                                    AND NOT ((EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER + 1) % 4 = 0 
                                        AND ((EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER + 1) % 100 != 0 
                                            OR (EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER + 1) % 400 = 0))
                                THEN 28
                                ELSE EXTRACT(DAY FROM m.birthday)::INTEGER
                            END
                        )
                    ) - CURRENT_DATE
                )::INTEGER
            END
        ) as days_until
    FROM public.members m
    JOIN public.groups g ON m.group_id = g.id
    JOIN public.profiles p ON g.user_id = p.id
    WHERE (
        -- Calculate days until birthday and filter
        CASE 
            WHEN (
                MAKE_DATE(
                    EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
                    EXTRACT(MONTH FROM m.birthday)::INTEGER,
                    LEAST(
                        EXTRACT(DAY FROM m.birthday)::INTEGER,
                        CASE 
                            WHEN EXTRACT(MONTH FROM m.birthday) = 2 AND EXTRACT(DAY FROM m.birthday) = 29
                                AND NOT (EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 4 = 0 
                                    AND (EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 100 != 0 
                                        OR EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 400 = 0))
                            THEN 28
                            ELSE EXTRACT(DAY FROM m.birthday)::INTEGER
                        END
                    )
                )
            ) >= CURRENT_DATE
            THEN (
                MAKE_DATE(
                    EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
                    EXTRACT(MONTH FROM m.birthday)::INTEGER,
                    LEAST(
                        EXTRACT(DAY FROM m.birthday)::INTEGER,
                        CASE 
                            WHEN EXTRACT(MONTH FROM m.birthday) = 2 AND EXTRACT(DAY FROM m.birthday) = 29
                                AND NOT (EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 4 = 0 
                                    AND (EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 100 != 0 
                                        OR EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 400 = 0))
                            THEN 28
                            ELSE EXTRACT(DAY FROM m.birthday)::INTEGER
                        END
                    )
                ) - CURRENT_DATE
            )::INTEGER
            ELSE (
                MAKE_DATE(
                    EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER + 1,
                    EXTRACT(MONTH FROM m.birthday)::INTEGER,
                    LEAST(
                        EXTRACT(DAY FROM m.birthday)::INTEGER,
                        CASE 
                            WHEN EXTRACT(MONTH FROM m.birthday) = 2 AND EXTRACT(DAY FROM m.birthday) = 29
                                AND NOT ((EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER + 1) % 4 = 0 
                                    AND ((EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER + 1) % 100 != 0 
                                        OR (EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER + 1) % 400 = 0))
                            THEN 28
                            ELSE EXTRACT(DAY FROM m.birthday)::INTEGER
                        END
                    )
                ) - CURRENT_DATE
            )::INTEGER
        END
    ) <= days_ahead;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get upcoming birthdays with user-specific reminder settings
-- This respects each user's reminder_days_before preference
CREATE OR REPLACE FUNCTION public.get_upcoming_birthdays_with_settings()
RETURNS TABLE (
    member_id UUID,
    member_name TEXT,
    member_email TEXT,
    birthday DATE,
    group_id UUID,
    group_name TEXT,
    user_id UUID,
    user_email TEXT,
    days_until INTEGER,
    reminder_days_before INTEGER,
    reminder_time TEXT,
    timezone TEXT,
    email_notifications_enabled BOOLEAN
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        m.id as member_id,
        m.name as member_name,
        m.email as member_email,
        m.birthday,
        g.id as group_id,
        g.name as group_name,
        p.id as user_id,
        p.email as user_email,
        (
            CASE 
                WHEN (
                    MAKE_DATE(
                        EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
                        EXTRACT(MONTH FROM m.birthday)::INTEGER,
                        LEAST(
                            EXTRACT(DAY FROM m.birthday)::INTEGER,
                            CASE 
                                WHEN EXTRACT(MONTH FROM m.birthday) = 2 AND EXTRACT(DAY FROM m.birthday) = 29
                                    AND NOT (EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 4 = 0 
                                        AND (EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 100 != 0 
                                            OR EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 400 = 0))
                                THEN 28
                                ELSE EXTRACT(DAY FROM m.birthday)::INTEGER
                            END
                        )
                    )
                ) >= CURRENT_DATE
                THEN (
                    MAKE_DATE(
                        EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER,
                        EXTRACT(MONTH FROM m.birthday)::INTEGER,
                        LEAST(
                            EXTRACT(DAY FROM m.birthday)::INTEGER,
                            CASE 
                                WHEN EXTRACT(MONTH FROM m.birthday) = 2 AND EXTRACT(DAY FROM m.birthday) = 29
                                    AND NOT (EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 4 = 0 
                                        AND (EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 100 != 0 
                                            OR EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER % 400 = 0))
                                THEN 28
                                ELSE EXTRACT(DAY FROM m.birthday)::INTEGER
                            END
                        )
                    ) - CURRENT_DATE
                )::INTEGER
                ELSE (
                    MAKE_DATE(
                        EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER + 1,
                        EXTRACT(MONTH FROM m.birthday)::INTEGER,
                        LEAST(
                            EXTRACT(DAY FROM m.birthday)::INTEGER,
                            CASE 
                                WHEN EXTRACT(MONTH FROM m.birthday) = 2 AND EXTRACT(DAY FROM m.birthday) = 29
                                    AND NOT ((EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER + 1) % 4 = 0 
                                        AND ((EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER + 1) % 100 != 0 
                                            OR (EXTRACT(YEAR FROM CURRENT_DATE)::INTEGER + 1) % 400 = 0))
                                THEN 28
                                ELSE EXTRACT(DAY FROM m.birthday)::INTEGER
                            END
                        )
                    ) - CURRENT_DATE
                )::INTEGER
            END
        ) as days_until,
        COALESCE(p.reminder_days_before, 3) as reminder_days_before,
        COALESCE(p.reminder_time, '09:00') as reminder_time,
        COALESCE(p.timezone, 'UTC') as timezone,
        COALESCE(p.email_notifications_enabled, true) as email_notifications_enabled
    FROM public.members m
    JOIN public.groups g ON m.group_id = g.id
    JOIN public.profiles p ON g.user_id = p.id
    WHERE p.email_notifications_enabled = true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
