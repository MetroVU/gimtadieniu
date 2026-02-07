'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/Toast';

interface Member {
  id: string;
  name: string;
  email: string;
  birthday: string;
  daysUntilBirthday: number;
  currentAge: number;
}

interface GroupClientProps {
  groupId: string;
  groupName: string;
  showAddForm?: boolean;
  members?: Member[];
  upcomingMembers?: Member[];
}

export default function GroupClient({ 
  groupId, 
  groupName, 
  showAddForm, 
  members = [],
  upcomingMembers = []
}: GroupClientProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  
  // Add member form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [birthday, setBirthday] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Edit member state
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editBirthday, setEditBirthday] = useState('');

  const handleDeleteGroup = async () => {
    setDeleting(true);
    
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('groups')
        .delete()
        .eq('id', groupId);

      if (error) throw error;

      showToast('Group deleted successfully', 'success');
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      console.error('Error deleting group:', err);
      showToast('Failed to delete group', 'error');
      setDeleting(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate inputs
    if (!name.trim() || !email.trim() || !birthday) {
      setError('All fields are required');
      return;
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Invalid email address');
      return;
    }

    // Validate birthday is in the past
    if (new Date(birthday) >= new Date()) {
      setError('Birthday must be in the past');
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { error: insertError } = await supabase
        .from('members')
        .insert({
          group_id: groupId,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          birthday,
        });

      if (insertError) {
        setError(insertError.message);
        setLoading(false);
        return;
      }

      // Reset form
      setName('');
      setEmail('');
      setBirthday('');
      showToast('Member added successfully!', 'success');
      router.refresh();
    } catch (err) {
      setError('Failed to add member');
      showToast('Failed to add member', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMember = async (memberId: string) => {
    try {
      const supabase = createClient();
      await supabase.from('members').delete().eq('id', memberId);
      showToast('Member removed', 'success');
      router.refresh();
    } catch (err) {
      console.error('Error deleting member:', err);
      showToast('Failed to remove member', 'error');
    }
  };

  const handleEditMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;

    try {
      const supabase = createClient();
      await supabase
        .from('members')
        .update({
          name: editName.trim(),
          email: editEmail.trim().toLowerCase(),
          birthday: editBirthday,
        })
        .eq('id', editingMember.id);

      setEditingMember(null);
      showToast('Member updated', 'success');
      router.refresh();
    } catch (err) {
      console.error('Error updating member:', err);
      showToast('Failed to update member', 'error');
    }
  };

  const startEdit = (member: Member) => {
    setEditingMember(member);
    setEditName(member.name);
    setEditEmail(member.email);
    setEditBirthday(member.birthday);
  };

  const formatBirthday = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
  };

  if (!showAddForm) {
    // Just show delete button
    return (
      <>
        <button
          onClick={() => setShowDeleteConfirm(true)}
          className="text-red-500 hover:text-red-700 text-sm"
        >
          Delete Group
        </button>

        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4">
              <h3 className="text-xl font-bold mb-4">Delete Group?</h3>
              <p className="text-gray-600 mb-6">
                Are you sure you want to delete "{groupName}"? This will remove all members and cannot be undone.
              </p>
              <div className="flex gap-4">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={handleDeleteGroup}
                  disabled={deleting}
                  className="btn btn-danger flex-1"
                >
                  {deleting ? 'Deleting...' : 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      {/* Add Member Form */}
      <div className="card mb-8">
        <h2 className="text-lg font-bold mb-4">Add Member</h2>
        
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleAddMember} className="space-y-4">
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Name
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input"
                placeholder="John Doe"
                required
                maxLength={100}
              />
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input"
                placeholder="john@example.com"
                required
              />
            </div>
            <div>
              <label htmlFor="birthday" className="block text-sm font-medium text-gray-700 mb-1">
                Birthday
              </label>
              <input
                id="birthday"
                type="date"
                value={birthday}
                onChange={(e) => setBirthday(e.target.value)}
                className="input"
                required
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary disabled:opacity-50"
          >
            {loading ? 'Adding...' : '+ Add Member'}
          </button>
        </form>
      </div>

      {/* Members List */}
      <div className="card">
        <h2 className="text-lg font-bold mb-4">
          Members 
          <span className="ml-2 badge badge-primary">{members.length}</span>
        </h2>

        {members.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-5xl mb-4">👥</div>
            <p className="text-gray-500">No members yet. Add someone above!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {upcomingMembers.map((member) => (
              <div key={member.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
                    {member.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div className="font-medium">{member.name}</div>
                    <div className="text-sm text-gray-500">{member.email}</div>
                    <div className="text-sm text-gray-400">
                      🎂 {formatBirthday(member.birthday)} (turning {member.currentAge + 1})
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  {member.daysUntilBirthday === 0 ? (
                    <span className="badge bg-red-100 text-red-700">Today! 🎉</span>
                  ) : member.daysUntilBirthday === 1 ? (
                    <span className="badge bg-orange-100 text-orange-700">Tomorrow</span>
                  ) : member.daysUntilBirthday <= 3 ? (
                    <span className="badge bg-yellow-100 text-yellow-700">{member.daysUntilBirthday} days</span>
                  ) : (
                    <span className="badge bg-gray-100 text-gray-600">{member.daysUntilBirthday} days</span>
                  )}
                  <div className="flex gap-2">
                    <button
                      onClick={() => startEdit(member)}
                      className="text-sm text-primary-600 hover:underline"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteMember(member.id)}
                      className="text-sm text-red-500 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Modal */}
      {editingMember && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full mx-4">
            <h3 className="text-xl font-bold mb-4">Edit Member</h3>
            <form onSubmit={handleEditMember} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Birthday</label>
                <input
                  type="date"
                  value={editBirthday}
                  onChange={(e) => setEditBirthday(e.target.value)}
                  className="input"
                  required
                />
              </div>
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="btn btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary flex-1">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
