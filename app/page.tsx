import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();

  if (session) {
    redirect('/dashboard');
  }

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <header className="bg-gradient-to-r from-primary-500 to-secondary-500 text-white">
        <nav className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2 text-xl font-bold">
            <span className="text-2xl">🎂</span>
            Birthday Reminder
          </div>
          <div className="flex gap-4">
            <Link href="/login" className="px-4 py-2 rounded-lg hover:bg-white/10 transition">
              Log In
            </Link>
            <Link href="/signup" className="px-4 py-2 bg-white text-primary-600 rounded-lg font-medium hover:bg-gray-100 transition">
              Sign Up
            </Link>
          </div>
        </nav>
        
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <span className="text-7xl block mb-6 animate-bounce-slow">🎂</span>
          <h1 className="text-5xl font-bold mb-6">Never Miss a Birthday Again</h1>
          <p className="text-xl opacity-90 mb-8 max-w-2xl mx-auto">
            Create birthday groups, add friends and family, and get automatic email reminders 
            3 days before each celebration.
          </p>
          <Link 
            href="/signup" 
            className="inline-flex items-center gap-2 px-8 py-4 bg-white text-primary-600 rounded-xl font-bold text-lg hover:shadow-lg hover:-translate-y-1 transition-all"
          >
            Get Started Free
            <span>→</span>
          </Link>
        </div>
      </header>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">How It Works</h2>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="card text-center">
              <div className="text-5xl mb-4">👥</div>
              <h3 className="text-xl font-bold mb-2">Create Groups</h3>
              <p className="text-gray-600">
                Organize your birthdays by creating groups - family, friends, coworkers, and more.
              </p>
            </div>
            
            <div className="card text-center">
              <div className="text-5xl mb-4">📝</div>
              <h3 className="text-xl font-bold mb-2">Add People</h3>
              <p className="text-gray-600">
                Add names, emails, and birthdays. Everyone in the group gets notified except the birthday person!
              </p>
            </div>
            
            <div className="card text-center">
              <div className="text-5xl mb-4">📧</div>
              <h3 className="text-xl font-bold mb-2">Get Reminders</h3>
              <p className="text-gray-600">
                Automatic email reminders sent 3 days before, and every day until the birthday.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Security Section */}
      <section className="py-20 px-4 bg-gray-100">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">🔒 Security First</h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white rounded-xl p-6">
              <div className="text-3xl mb-3">🔐</div>
              <h3 className="font-bold mb-2">Secure Authentication</h3>
              <p className="text-gray-600 text-sm">Powered by Supabase Auth with encrypted passwords</p>
            </div>
            
            <div className="bg-white rounded-xl p-6">
              <div className="text-3xl mb-3">🛡️</div>
              <h3 className="font-bold mb-2">Data Protection</h3>
              <p className="text-gray-600 text-sm">Row-level security ensures you only see your data</p>
            </div>
            
            <div className="bg-white rounded-xl p-6">
              <div className="text-3xl mb-3">⚡</div>
              <h3 className="font-bold mb-2">Rate Limiting</h3>
              <p className="text-gray-600 text-sm">Protection against brute force attacks</p>
            </div>
            
            <div className="bg-white rounded-xl p-6">
              <div className="text-3xl mb-3">✅</div>
              <h3 className="font-bold mb-2">Input Validation</h3>
              <p className="text-gray-600 text-sm">All inputs sanitized to prevent XSS attacks</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 bg-gradient-to-r from-primary-500 to-secondary-500 text-white text-center">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold mb-4">Ready to Remember Every Birthday?</h2>
          <p className="text-lg opacity-90 mb-8">
            Join now and never forget an important birthday again.
          </p>
          <Link 
            href="/signup" 
            className="inline-flex items-center gap-2 px-8 py-4 bg-white text-primary-600 rounded-xl font-bold text-lg hover:shadow-lg transition-all"
          >
            Create Free Account
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 text-center text-gray-500">
        <p>🎂 Birthday Reminder • Built with Next.js & Supabase</p>
      </footer>
    </div>
  );
}
