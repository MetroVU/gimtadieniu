'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { User } from '@supabase/supabase-js';
import { useToast } from '@/components/Toast';

interface DashboardClientProps {
  user: User;
}

export default function DashboardClient({ user }: DashboardClientProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [showTestEmailModal, setShowTestEmailModal] = useState(false);
  const [sendingTestEmail, setSendingTestEmail] = useState(false);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/');
    router.refresh();
  };

  const handleTestEmail = async () => {
    setSendingTestEmail(true);
    
    try {
      const response = await fetch('/api/test-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to send test email');
      }

      showToast('Test email sent! Check your inbox.', 'success');
      setShowTestEmailModal(false);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to send test email', 'error');
    } finally {
      setSendingTestEmail(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-4">
        <Link
          href="/settings"
          className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1 rounded hover:bg-gray-100 transition"
          title="Settings"
        >
          ⚙️ Settings
        </Link>
        <button
          onClick={() => setShowTestEmailModal(true)}
          className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1 rounded hover:bg-gray-100 transition"
          title="Test email configuration"
        >
          📧 Test
        </button>
        <span className="text-sm text-gray-600">
          {user.email}
        </span>
        <button
          onClick={handleLogout}
          className="text-sm text-gray-500 hover:text-gray-700 px-3 py-1 rounded hover:bg-gray-100 transition"
        >
          Log Out
        </button>
      </div>

      {/* Test Email Modal */}
      {showTestEmailModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4 animate-fade-in">
            <h3 className="text-xl font-bold mb-4">📧 Send Test Email</h3>
            <p className="text-gray-600 mb-4">
              This will send a test birthday reminder email to <strong>{user.email}</strong> to verify your email configuration is working correctly.
            </p>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-6">
              <p className="text-sm text-yellow-700">
                <strong>Note:</strong> Make sure you've configured your SMTP settings in environment variables for this to work.
              </p>
            </div>
            <div className="flex gap-4">
              <button
                onClick={() => setShowTestEmailModal(false)}
                className="btn btn-secondary flex-1"
              >
                Cancel
              </button>
              <button
                onClick={handleTestEmail}
                disabled={sendingTestEmail}
                className="btn btn-primary flex-1"
              >
                {sendingTestEmail ? 'Sending...' : 'Send Test Email'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
