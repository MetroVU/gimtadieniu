import { createClient } from '@/lib/supabase/server';
import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import GroupClient from './GroupClient';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function GroupPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    redirect('/login');
  }

  // Fetch group with members
  const { data: group, error } = await supabase
    .from('groups')
    .select('*')
    .eq('id', id)
    .single();

  if (error || !group) {
    notFound();
  }

  // Fetch members
  const { data: members } = await supabase
    .from('members')
    .select('*')
    .eq('group_id', id)
    .order('birthday');

  // Calculate days until birthday for each member
  const today = new Date();
  const membersWithDays = (members || []).map(member => {
    const birthday = new Date(member.birthday);
    const thisYearBirthday = new Date(today.getFullYear(), birthday.getMonth(), birthday.getDate());
    
    if (thisYearBirthday < today) {
      thisYearBirthday.setFullYear(today.getFullYear() + 1);
    }
    
    const diffDays = Math.ceil((thisYearBirthday.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    
    // Calculate age
    const age = today.getFullYear() - birthday.getFullYear();
    
    return { ...member, daysUntilBirthday: diffDays, currentAge: age };
  });

  // Sort by upcoming birthday
  const upcomingMembers = [...membersWithDays].sort((a, b) => a.daysUntilBirthday - b.daysUntilBirthday);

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

      <main className="max-w-4xl mx-auto px-4 py-8">
        <Link 
          href="/dashboard" 
          className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-6"
        >
          ← Back to Dashboard
        </Link>

        {/* Group Header */}
        <div className="card mb-8">
          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2">
                <span>👥</span>
                {group.name}
              </h1>
              <p className="text-gray-500 mt-1">
                {membersWithDays.length} member{membersWithDays.length !== 1 ? 's' : ''}
              </p>
            </div>
            <GroupClient groupId={id} groupName={group.name} />
          </div>
        </div>

        {/* Add Member Form */}
        <GroupClient 
          groupId={id} 
          groupName={group.name} 
          showAddForm 
          members={membersWithDays}
          upcomingMembers={upcomingMembers}
        />
      </main>
    </div>
  );
}
