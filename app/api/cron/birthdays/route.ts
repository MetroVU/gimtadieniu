import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import { sendBirthdayReminder } from '@/lib/email';

// This endpoint is called by Vercel Cron every hour
// It checks which users should receive notifications based on their timezone and preferred time
export async function GET(request: Request) {
  // Verify cron secret
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;
  
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const supabase = createAdminClient();
    const now = new Date();
    const todayUTC = now.toISOString().split('T')[0];
    const currentHourUTC = now.getUTCHours();
    
    console.log(`🔍 Cron running at ${now.toISOString()} (Hour: ${currentHourUTC} UTC)`);

    // Get all upcoming birthdays with user settings
    const { data: upcomingBirthdays, error } = await supabase
      .rpc('get_upcoming_birthdays_with_settings');

    if (error) {
      console.error('Error fetching birthdays:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!upcomingBirthdays || upcomingBirthdays.length === 0) {
      console.log('📭 No upcoming birthdays');
      return NextResponse.json({ message: 'No upcoming birthdays', sent: 0 });
    }

    console.log(`🎂 Found ${upcomingBirthdays.length} potential birthday notification(s)`);

    let emailsSent = 0;
    const errors: string[] = [];

    // Group birthdays by user (group owner) to check their settings
    const birthdaysByUser: Record<string, typeof upcomingBirthdays> = {};
    for (const birthday of upcomingBirthdays) {
      if (!birthdaysByUser[birthday.user_id]) {
        birthdaysByUser[birthday.user_id] = [];
      }
      birthdaysByUser[birthday.user_id].push(birthday);
    }

    // Process each user's birthdays
    for (const userId of Object.keys(birthdaysByUser)) {
      const userBirthdays = birthdaysByUser[userId];
      const userSettings = userBirthdays[0]; // All have same settings
      
      // Check if notifications are enabled
      if (!userSettings.email_notifications_enabled) {
        console.log(`⏭️ Notifications disabled for user ${userId}`);
        continue;
      }

      // Check if it's the right time for this user based on their timezone
      if (!isRightTimeForUser(currentHourUTC, userSettings.reminder_time, userSettings.timezone)) {
        continue;
      }

      console.log(`⏰ It's reminder time for user ${userId} (${userSettings.timezone})`);

      // Group birthdays by group_id for this user
      const birthdaysByGroup: Record<string, typeof userBirthdays> = {};
      for (const birthday of userBirthdays) {
        // Only include if within user's reminder window
        if (birthday.days_until <= userSettings.reminder_days_before) {
          if (!birthdaysByGroup[birthday.group_id]) {
            birthdaysByGroup[birthday.group_id] = [];
          }
          birthdaysByGroup[birthday.group_id].push(birthday);
        }
      }

      // Process each group
      for (const groupId of Object.keys(birthdaysByGroup)) {
        const groupBirthdays = birthdaysByGroup[groupId];
        
        // Get all members in this group
        const { data: groupMembers } = await supabase
          .from('members')
          .select('*')
          .eq('group_id', groupId);

        if (!groupMembers) continue;

        // For each birthday person
        for (const birthdayPerson of groupBirthdays) {
          const daysUntil = birthdayPerson.days_until;
          
          console.log(`🎈 ${birthdayPerson.member_name}'s birthday is in ${daysUntil} day(s)`);

          // Send notification to all OTHER members in the group
          for (const recipient of groupMembers) {
            // Skip the birthday person
            if (recipient.id === birthdayPerson.member_id) {
              continue;
            }

            // Create a unique notification key for today
            const notificationKey = `${birthdayPerson.member_id}:${todayUTC}`;

            // Check if notification already sent today for this birthday person to this recipient
            const { data: existingLog } = await supabase
              .from('notification_log')
              .select('id')
              .eq('member_id', recipient.id)
              .eq('notification_date', notificationKey)
              .single();

            if (existingLog) {
              console.log(`   ⏭️ Already notified ${recipient.name} today about ${birthdayPerson.member_name}`);
              continue;
            }

            // Send email
            console.log(`   📧 Sending reminder to ${recipient.name} (${recipient.email})`);
            
            const result = await sendBirthdayReminder({
              recipientEmail: recipient.email,
              recipientName: recipient.name,
              birthdayPerson: birthdayPerson.member_name,
              daysUntil,
              groupName: birthdayPerson.group_name,
            });

            if (result.success) {
              emailsSent++;
              
              // Log notification
              await supabase.from('notification_log').insert({
                member_id: recipient.id,
                notification_date: notificationKey,
              });
            } else {
              errors.push(`Failed to send to ${recipient.email}: ${result.error}`);
            }
          }
        }
      }
    }

    console.log(`✅ Birthday check complete. Sent ${emailsSent} emails.`);

    return NextResponse.json({
      message: 'Birthday notifications processed',
      sent: emailsSent,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error) {
    console.error('Cron job error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Check if current UTC hour matches user's preferred time in their timezone
function isRightTimeForUser(currentHourUTC: number, reminderTime: string, timezone: string): boolean {
  try {
    // Get the current time in user's timezone
    const now = new Date();
    const userTime = new Date(now.toLocaleString('en-US', { timeZone: timezone }));
    const userHour = userTime.getHours();
    
    // Parse the reminder time (format: "HH:MM")
    const [targetHour] = reminderTime.split(':').map(Number);
    
    // Check if current hour in user's timezone matches their preferred hour
    return userHour === targetHour;
  } catch (error) {
    // If timezone is invalid, default to checking against 9 AM UTC
    console.warn(`Invalid timezone ${timezone}, defaulting to UTC check`);
    return currentHourUTC === 9;
  }
}
