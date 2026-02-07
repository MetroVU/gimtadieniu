import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { sendBirthdayReminder } from '@/lib/email';

// Test email endpoint - only for authenticated users
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    
    // Verify user is authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { email } = await request.json();
    
    if (!email) {
      return NextResponse.json(
        { error: 'Email is required' },
        { status: 400 }
      );
    }

    // Send test email
    const result = await sendBirthdayReminder({
      recipientEmail: email,
      recipientName: 'You',
      birthdayPerson: 'Test Person',
      daysUntil: 3,
      groupName: 'Test Group',
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || 'Failed to send test email' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Test email sent to ${email}`,
    });
  } catch (error) {
    console.error('Test email error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
