# 🎂 Birthday Reminder

A secure birthday reminder web application built with **Next.js**, **Supabase**, and **Vercel**.

## Features

- ✅ **User Authentication** - Secure signup/login with Supabase Auth
- ✅ **Birthday Groups** - Organize birthdays by groups (family, friends, coworkers)
- ✅ **Member Management** - Add, edit, delete members with their birthdays
- ✅ **Email Reminders** - Automatic emails 3 days before each birthday
- ✅ **Dashboard** - View upcoming birthdays and group statistics
- ✅ **Birthday Person Excluded** - They won't get reminders about their own birthday

## Security Features

- 🔐 **Secure Authentication** - Supabase Auth with encrypted passwords
- 🛡️ **Row Level Security (RLS)** - Users can only access their own data
- ⚡ **Rate Limiting** - Protection against brute force attacks
- 🔒 **Input Validation** - All inputs sanitized with Zod schemas
- 🚫 **XSS Protection** - Sanitized inputs and secure headers
- 📝 **HTTPS Only** - Strict Transport Security headers
- 🎯 **CSRF Protection** - Built into Supabase Auth
- 🔑 **Strong Passwords** - Minimum 8 chars with uppercase, lowercase, and numbers

## Setup

### 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Go to **SQL Editor** and run the schema from `supabase/schema.sql`
3. Go to **Settings > API** and copy your:
   - Project URL
   - Anon public key
   - Service role key

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Email (Gmail example)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Security
CRON_SECRET=generate-a-random-string

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Configure Email (Gmail)

For Gmail:
1. Enable 2-Factor Authentication
2. Go to https://myaccount.google.com/apppasswords
3. Generate an App Password
4. Use that as `EMAIL_PASS`

### 4. Install & Run Locally

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Deploy to Vercel

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/yourusername/birthday-reminder.git
git push -u origin main
```

### 2. Deploy on Vercel

1. Go to [vercel.com](https://vercel.com) and import your repository
2. Add all environment variables from `.env.local`
3. Deploy!

### 3. Configure Supabase Auth Callback

In Supabase Dashboard:
1. Go to **Authentication > URL Configuration**
2. Add your Vercel URL to **Site URL**: `https://your-app.vercel.app`
3. Add to **Redirect URLs**: `https://your-app.vercel.app/auth/callback`

### 4. Cron Job (Automatic)

Vercel will automatically run the birthday check cron job at 9:00 AM UTC daily.

Make sure to set `CRON_SECRET` in Vercel environment variables.

## Project Structure

```
birthday-reminder/
├── app/
│   ├── api/
│   │   ├── auth/session/route.ts
│   │   └── cron/birthdays/route.ts
│   ├── auth/callback/route.ts
│   ├── dashboard/
│   ├── groups/
│   │   ├── [id]/
│   │   └── new/
│   ├── login/
│   ├── signup/
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   └── server.ts
│   ├── email.ts
│   ├── rate-limit.ts
│   └── validation.ts
├── supabase/
│   └── schema.sql
├── middleware.ts
├── next.config.js
├── tailwind.config.js
├── vercel.json
└── package.json
```

## How Email Reminders Work

1. **Vercel Cron** triggers `/api/cron/birthdays` daily at 9:00 AM
2. The API fetches all birthdays within the next 3 days
3. For each upcoming birthday:
   - Gets all members in that group
   - Sends email to everyone EXCEPT the birthday person
   - Logs the notification to prevent duplicates
4. Emails are sent daily until the birthday

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/session` | GET | Get current user session |
| `/api/cron/birthdays` | GET | Trigger birthday notifications (requires CRON_SECRET) |

## Database Schema

See `supabase/schema.sql` for the complete schema including:
- `profiles` - User profiles
- `groups` - Birthday groups
- `members` - Group members with birthdays
- `notification_log` - Sent notification tracking
- Row Level Security policies

## Tech Stack

- **Frontend**: Next.js 14, React, Tailwind CSS, TypeScript
- **Backend**: Next.js API Routes (Serverless)
- **Database**: Supabase (PostgreSQL)
- **Authentication**: Supabase Auth
- **Email**: Nodemailer
- **Hosting**: Vercel
- **Cron Jobs**: Vercel Cron

## License

MIT
