'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/Toast';

interface Settings {
  reminder_days_before: number;
  reminder_time: string;
  timezone: string;
  email_notifications_enabled: boolean;
  full_name: string;
}

interface SettingsClientProps {
  initialSettings: Settings;
  userEmail: string;
}

const TIMEZONES = [
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'America/New_York', label: 'Eastern Time (US & Canada)' },
  { value: 'America/Chicago', label: 'Central Time (US & Canada)' },
  { value: 'America/Denver', label: 'Mountain Time (US & Canada)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (US & Canada)' },
  { value: 'Europe/London', label: 'London (GMT/BST)' },
  { value: 'Europe/Paris', label: 'Paris, Berlin, Rome (CET/CEST)' },
  { value: 'Europe/Vilnius', label: 'Vilnius, Riga, Tallinn (EET/EEST)' },
  { value: 'Europe/Moscow', label: 'Moscow (MSK)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST)' },
  { value: 'Asia/Kolkata', label: 'Mumbai, Delhi (IST)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEST/AEDT)' },
  { value: 'Pacific/Auckland', label: 'Auckland (NZST/NZDT)' },
];

export default function SettingsClient({ initialSettings, userEmail }: SettingsClientProps) {
  const router = useRouter();
  const { showToast } = useToast();
  
  const [settings, setSettings] = useState<Settings>(initialSettings);
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    setLoading(true);

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        showToast('Please log in again', 'error');
        router.push('/login');
        return;
      }

      const { error } = await supabase
        .from('profiles')
        .update({
          reminder_days_before: settings.reminder_days_before,
          reminder_time: settings.reminder_time,
          timezone: settings.timezone,
          email_notifications_enabled: settings.email_notifications_enabled,
          full_name: settings.full_name,
        })
        .eq('id', user.id);

      if (error) {
        throw error;
      }

      showToast('Settings saved successfully!', 'success');
      router.refresh();
    } catch (err) {
      console.error('Error saving settings:', err);
      showToast('Failed to save settings', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Profile Section */}
      <section>
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <span>👤</span> Profile
        </h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              type="email"
              value={userEmail}
              disabled
              className="input bg-gray-100 cursor-not-allowed"
            />
            <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              value={settings.full_name}
              onChange={(e) => setSettings({ ...settings, full_name: e.target.value })}
              className="input"
              placeholder="Your name"
            />
          </div>
        </div>
      </section>

      {/* Email Notifications Section */}
      <section>
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <span>📧</span> Email Notifications
        </h2>
        <div className="space-y-4">
          {/* Enable/Disable Toggle */}
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
            <div>
              <div className="font-medium">Email Notifications</div>
              <div className="text-sm text-gray-500">Receive birthday reminder emails</div>
            </div>
            <button
              onClick={() => setSettings({ 
                ...settings, 
                email_notifications_enabled: !settings.email_notifications_enabled 
              })}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                settings.email_notifications_enabled ? 'bg-primary-500' : 'bg-gray-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  settings.email_notifications_enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Days Before */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Reminders (Days Before Birthday)
            </label>
            <select
              value={settings.reminder_days_before}
              onChange={(e) => setSettings({ 
                ...settings, 
                reminder_days_before: parseInt(e.target.value) 
              })}
              className="input"
              disabled={!settings.email_notifications_enabled}
            >
              <option value={0}>On the day (birthday only)</option>
              <option value={1}>1 day before</option>
              <option value={2}>2 days before</option>
              <option value={3}>3 days before</option>
              <option value={5}>5 days before</option>
              <option value={7}>1 week before</option>
              <option value={14}>2 weeks before</option>
              <option value={30}>1 month before</option>
            </select>
            <p className="text-xs text-gray-500 mt-1">
              You'll receive daily reminders from this many days before until the birthday
            </p>
          </div>

          {/* Reminder Time */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Reminder Time
            </label>
            <input
              type="time"
              value={settings.reminder_time}
              onChange={(e) => setSettings({ ...settings, reminder_time: e.target.value })}
              className="input"
              disabled={!settings.email_notifications_enabled}
            />
            <p className="text-xs text-gray-500 mt-1">
              Time when you want to receive reminder emails
            </p>
          </div>

          {/* Timezone */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Timezone
            </label>
            <select
              value={settings.timezone}
              onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
              className="input"
              disabled={!settings.email_notifications_enabled}
            >
              {TIMEZONES.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Summary */}
      {settings.email_notifications_enabled && (
        <div className="p-4 bg-primary-50 border border-primary-200 rounded-xl">
          <div className="text-sm text-primary-800">
            <strong>📅 Your Schedule:</strong> You'll receive birthday reminders starting{' '}
            <strong>{settings.reminder_days_before} day{settings.reminder_days_before !== 1 ? 's' : ''}</strong> before 
            each birthday, sent daily at <strong>{settings.reminder_time}</strong> ({settings.timezone}).
          </div>
        </div>
      )}

      {/* Save Button */}
      <div className="flex gap-4 pt-4 border-t">
        <button
          onClick={() => router.push('/dashboard')}
          className="btn btn-secondary flex-1"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={loading}
          className="btn btn-primary flex-1"
        >
          {loading ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </div>
  );
}
