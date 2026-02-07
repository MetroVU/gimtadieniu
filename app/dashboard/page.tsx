import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import DashboardClient from './DashboardClient';

export default async function DashboardPage() {
  const supabase = await createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    redirect('/login');
  }

  // Fetch user's groups
  const { data: groups, error } = await supabase
    .from('groups')
    .select(`
      *,
      members:members(count)
    `)
    .order('created_at', { ascending: false });

  // Get upcoming birthdays across all groups
  const { data: upcomingBirthdays } = await supabase
    .from('members')
    .select(`
      *,
      group:groups(name)
    `);

  // Calculate days until birthday for each member
  const today = new Date();
  today.setHours(0, 0, 0, 0); // Normalize to start of day
  
  const birthdaysWithDays = (upcomingBirthdays || [])
    .map(member => {
      const birthday = new Date(member.birthday);
      const thisYear = today.getFullYear();
      
      // Handle leap year birthdays (Feb 29)
      let month = birthday.getMonth();
      let day = birthday.getDate();
      
      // If birthday is Feb 29 and this year isn't a leap year, use Feb 28
      if (month === 1 && day === 29) {
        const isLeapYear = (year: number) => 
          year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
        
        if (!isLeapYear(thisYear)) {
          day = 28;
        }
      }
      
      let thisYearBirthday = new Date(thisYear, month, day);
      thisYearBirthday.setHours(0, 0, 0, 0);
      
      if (thisYearBirthday < today) {
        // Check next year's leap year status for Feb 29 birthdays
        const nextYear = thisYear + 1;
        if (birthday.getMonth() === 1 && birthday.getDate() === 29) {
          const isLeapYear = (year: number) => 
            year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
          day = isLeapYear(nextYear) ? 29 : 28;
        }
        thisYearBirthday = new Date(nextYear, month, day);
      }
      
      const diffTime = thisYearBirthday.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      return { ...member, daysUntilBirthday: diffDays };
    })
    .filter(m => m.daysUntilBirthday <= 30)
    .sort((a, b) => a.daysUntilBirthday - b.daysUntilBirthday);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link href="/dashboard" className="flex items-center gap-2 text-xl font-bold text-gray-800">
            <span className="text-2xl">🎂</span>
            Birthday Reminder
          </Link>
          <DashboardClient user={user} />
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="card text-center">
            <div className="text-4xl mb-2">👥</div>
            <div className="text-3xl font-bold text-primary-600">{groups?.length || 0}</div>
            <div className="text-gray-500">Groups</div>
          </div>
          <div className="card text-center">
            <div className="text-4xl mb-2">🎂</div>
            <div className="text-3xl font-bold text-primary-600">
              {groups?.reduce((acc, g) => acc + (g.members?.[0]?.count || 0), 0) || 0}
            </div>
            <div className="text-gray-500">Total Members</div>
          </div>
          <div className="card text-center">
            <div className="text-4xl mb-2">🎉</div>
            <div className="text-3xl font-bold text-primary-600">{birthdaysWithDays.length}</div>
            <div className="text-gray-500">Upcoming (30 days)</div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Groups Section */}
          <section>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">Your Groups</h2>
              <Link href="/groups/new" className="btn btn-primary text-sm py-2 px-4">
                + New Group
              </Link>
            </div>
            
            {groups && groups.length > 0 ? (
              <div className="space-y-4">
                {groups.map((group) => (
                  <Link 
                    key={group.id} 
                    href={`/groups/${group.id}`}
                    className="card block hover:shadow-lg transition-shadow"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="text-3xl">👥</div>
                        <div>
                          <h3 className="font-bold">{group.name}</h3>
                          <p className="text-sm text-gray-500">
                            {group.members?.[0]?.count || 0} members
                          </p>
                        </div>
                      </div>
                      <span className="text-gray-400">→</span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="card text-center py-12">
                <div className="text-5xl mb-4">📝</div>
                <h3 className="text-lg font-medium mb-2">No groups yet</h3>
                <p className="text-gray-500 mb-4">Create your first birthday group to get started</p>
                <Link href="/groups/new" className="btn btn-primary">
                  Create Group
                </Link>
              </div>
            )}
          </section>

          {/* Upcoming Birthdays Section */}
          <section>
            <h2 className="text-xl font-bold mb-4">Upcoming Birthdays</h2>
            
            {birthdaysWithDays.length > 0 ? (
              <div className="card space-y-4">
                {birthdaysWithDays.slice(0, 10).map((member) => (
                  <div key={member.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white font-bold">
                        {member.name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-medium">{member.name}</div>
                        <div className="text-sm text-gray-500">{member.group?.name}</div>
                      </div>
                    </div>
                    <div>
                      {member.daysUntilBirthday === 0 ? (
                        <span className="badge bg-red-100 text-red-700">Today! 🎉</span>
                      ) : member.daysUntilBirthday === 1 ? (
                        <span className="badge bg-orange-100 text-orange-700">Tomorrow</span>
                      ) : member.daysUntilBirthday <= 3 ? (
                        <span className="badge bg-yellow-100 text-yellow-700">{member.daysUntilBirthday} days</span>
                      ) : (
                        <span className="badge bg-gray-100 text-gray-600">{member.daysUntilBirthday} days</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="card text-center py-12">
                <div className="text-5xl mb-4">🎈</div>
                <p className="text-gray-500">No upcoming birthdays in the next 30 days</p>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
