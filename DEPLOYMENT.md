# 🎂 Birthday Reminder - Deployment Guide

This guide will help you deploy your Birthday Reminder app to Vercel with Supabase.

## Prerequisites

- A [Vercel](https://vercel.com) account (free tier works)
- A [Supabase](https://supabase.com) account (free tier works)
- A Gmail account (or other SMTP provider) for sending emails

---

## Step 1: Set Up Supabase

### 1.1 Create a New Project

1. Go to [supabase.com](https://supabase.com) and sign in
2. Click "New Project"
3. Choose your organization
4. Enter a project name (e.g., "birthday-reminder")
5. Set a strong database password (save this!)
6. Select a region close to your users
7. Click "Create new project"

### 1.2 Run the Database Schema

1. In your Supabase dashboard, go to **SQL Editor**
2. Click "New Query"
3. Copy the entire contents of `supabase/schema.sql` from this project
4. Paste it into the SQL Editor
5. Click "Run" to execute
6. You should see "Success. No rows returned"

### 1.3 Get Your API Keys

1. Go to **Settings** → **API**
2. Copy these values (you'll need them later):
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key → `SUPABASE_SERVICE_ROLE_KEY` (keep this secret!)

### 1.4 Configure Auth Settings

1. Go to **Authentication** → **URL Configuration**
2. Set **Site URL** to your Vercel domain (e.g., `https://your-app.vercel.app`)
3. Add to **Redirect URLs**:
   - `https://your-app.vercel.app/auth/callback`
   - `https://your-app.vercel.app/reset-password`

---

## Step 2: Set Up Email (Gmail SMTP)

### 2.1 Enable 2-Factor Authentication

1. Go to [myaccount.google.com](https://myaccount.google.com)
2. Click **Security**
3. Enable **2-Step Verification** if not already enabled

### 2.2 Create an App Password

1. Go to [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords)
2. Select app: **Mail**
3. Select device: **Other** (enter "Birthday Reminder")
4. Click **Generate**
5. Copy the 16-character password (you'll need this!)

---

## Step 3: Deploy to Vercel

### 3.1 Push to GitHub

1. Create a new repository on GitHub
2. Push your code:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/birthday-reminder.git
   git push -u origin main
   ```

### 3.2 Import to Vercel

1. Go to [vercel.com](https://vercel.com) and sign in
2. Click **Add New** → **Project**
3. Import your GitHub repository
4. Vercel will auto-detect Next.js

### 3.3 Configure Environment Variables

In the Vercel project settings, add these environment variables:

| Variable | Value |
|----------|-------|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Your Supabase service role key |
| `EMAIL_HOST` | `smtp.gmail.com` |
| `EMAIL_PORT` | `587` |
| `EMAIL_USER` | Your Gmail address |
| `EMAIL_PASS` | Your Gmail app password |
| `EMAIL_FROM` | `Birthday Reminder <your-email@gmail.com>` |
| `CRON_SECRET` | Generate with: `openssl rand -base64 32` |
| `NEXT_PUBLIC_APP_URL` | `https://your-app.vercel.app` |

### 3.4 Deploy

1. Click **Deploy**
2. Wait for the build to complete
3. Your app is now live!

---

## Step 4: Verify Cron Job

The birthday reminder cron job runs every hour to check for users who need notifications based on their timezone settings.

### Verify in Vercel Dashboard

1. Go to your Vercel project
2. Click **Settings** → **Crons**
3. You should see the cron job listed
4. Check the **Logs** to see execution history

### Test Manually

You can trigger the cron job manually for testing:

```bash
curl -X GET "https://your-app.vercel.app/api/cron/birthdays" \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```

---

## Step 5: Update Supabase Auth URLs

After deployment, update your Supabase settings:

1. Go to **Authentication** → **URL Configuration**
2. Update **Site URL** to your Vercel URL
3. Make sure redirect URLs include your production domain

---

## Troubleshooting

### Emails Not Sending

1. Check Vercel logs for errors
2. Verify Gmail app password is correct
3. Make sure 2FA is enabled on Gmail
4. Check spam folder

### Auth Not Working

1. Verify Supabase URL and keys are correct
2. Check redirect URLs in Supabase
3. Make sure schema was run successfully

### Cron Not Running

1. Cron jobs only work on Vercel Pro/Enterprise for custom schedules
2. On Hobby plan, you get 1 cron job per day
3. Check Vercel Cron logs for errors

---

## Environment Variables Summary

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=xxxx-xxxx-xxxx-xxxx
EMAIL_FROM=Birthday Reminder <your-email@gmail.com>

# Security
CRON_SECRET=random-32-char-string

# App
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app
```

---

## Features

- ✅ User authentication (signup/login/password reset)
- ✅ Create birthday groups
- ✅ Add members with name, email, birthday
- ✅ Automatic email reminders
- ✅ Customizable reminder settings:
  - Days before birthday to start reminders
  - Preferred time for emails
  - Timezone support
- ✅ Test email functionality
- ✅ Leap year handling

---

## Support

If you encounter issues:

1. Check the browser console for errors
2. Check Vercel function logs
3. Verify all environment variables are set correctly
4. Make sure Supabase schema is up to date
