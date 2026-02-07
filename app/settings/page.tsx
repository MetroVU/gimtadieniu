import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import SettingsClient from './SettingsClient';

export default async function SettingsPage() {
  const supabase = await createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    redirect('/login');
  }

  // Fetch user's profile with settings
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  const settings = {
    reminder_days_before: profile?.reminder_days_before ?? 3,
    reminder_time: profile?.reminder_time ?? '09:00',
    timezone: profile?.timezone ?? 'UTC',
    email_notifications_enabled: profile?.email_notifications_enabled ?? true,
    full_name: profile?.full_name ?? '',
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/dashboard" className="flex items-center gap-2 text-xl font-bold text-gray-800">
            <span className="text-2xl">🎂</span>
            Birthday Reminder
          </Link>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-12">
        <Link 
          href="/dashboard" 
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-6"
        >
          ← Back to Dashboard
        </Link>

        <div className="card">
          <h1 className="text-2xl font-bold mb-6">⚙️ Settings</h1>
          <SettingsClient initialSettings={settings} userEmail={user.email || ''} />
        </div>
      </main>
    </div>
  );
}
