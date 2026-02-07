import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.EMAIL_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

interface BirthdayReminderParams {
  recipientEmail: string;
  recipientName: string;
  birthdayPerson: string;
  daysUntil: number;
  groupName: string;
}

export async function sendBirthdayReminder({
  recipientEmail,
  recipientName,
  birthdayPerson,
  daysUntil,
  groupName,
}: BirthdayReminderParams): Promise<{ success: boolean; error?: string }> {
  const dayText = daysUntil === 0 ? 'TODAY!' : 
                  daysUntil === 1 ? 'TOMORROW!' : 
                  `in ${daysUntil} days`;
  
  const subject = daysUntil === 0 
    ? `🎂 It's ${birthdayPerson}'s Birthday TODAY!` 
    : `🎂 Birthday Reminder: ${birthdayPerson}'s birthday is ${dayText}`;
  
  const htmlContent = `
  <!DOCTYPE html>
  <html>
  <head>
    <style>
      body {
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
        background-color: #f5f5f5;
        margin: 0;
        padding: 20px;
      }
      .container {
        max-width: 600px;
        margin: 0 auto;
        background-color: #ffffff;
        border-radius: 16px;
        overflow: hidden;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      }
      .header {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 40px 30px;
        text-align: center;
      }
      .header h1 { margin: 0; font-size: 28px; }
      .cake-emoji { font-size: 64px; display: block; margin-bottom: 20px; }
      .content { padding: 30px; text-align: center; }
      .highlight {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
        font-weight: bold;
        font-size: 24px;
      }
      .days-badge {
        display: inline-block;
        background: ${daysUntil === 0 ? '#ff6b6b' : daysUntil <= 1 ? '#ffa502' : '#667eea'};
        color: white;
        padding: 10px 25px;
        border-radius: 50px;
        font-size: 18px;
        font-weight: bold;
        margin: 20px 0;
      }
      .message { color: #555; font-size: 16px; line-height: 1.6; margin: 20px 0; }
      .footer {
        background-color: #f8f9fa;
        padding: 20px;
        text-align: center;
        color: #888;
        font-size: 12px;
      }
      .group-name { color: #667eea; font-weight: bold; }
    </style>
  </head>
  <body>
    <div class="container">
      <div class="header">
        <span class="cake-emoji">🎂</span>
        <h1>Birthday Reminder!</h1>
      </div>
      <div class="content">
        <p class="message">Hey <strong>${recipientName}</strong>!</p>
        <p class="highlight">${birthdayPerson}'s Birthday</p>
        <div class="days-badge">${dayText.toUpperCase()}</div>
        <p class="message">
          ${daysUntil === 0 
            ? `Don't forget to wish <strong>${birthdayPerson}</strong> a happy birthday today! 🎉🎈` 
            : `<strong>${birthdayPerson}</strong>'s birthday is coming up ${dayText}. Time to prepare your birthday wishes! 🎁`
          }
        </p>
        <p class="message">
          From your birthday group: <span class="group-name">${groupName}</span>
        </p>
      </div>
      <div class="footer">
        <p>You're receiving this because you're part of the "${groupName}" birthday group.</p>
        <p>Birthday Reminder App 🎂</p>
      </div>
    </div>
  </body>
  </html>
  `;

  try {
    await transporter.sendMail({
      from: `"Birthday Reminder 🎂" <${process.env.EMAIL_USER}>`,
      to: recipientEmail,
      subject: subject,
      html: htmlContent,
    });

    return { success: true };
  } catch (error) {
    console.error(`Failed to send email to ${recipientEmail}:`, error);
    return { success: false, error: String(error) };
  }
}
