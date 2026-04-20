import { useState } from 'react';
import useAuthStore from '../store/authStore';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function Profile() {
  const { user, refreshUser } = useAuthStore();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ username: user?.username || '', avatar: user?.avatar || '' });
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });
  const [showPwd, setShowPwd] = useState(false);

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await authAPI.updateMe(form);
      await refreshUser();
      setEditing(false);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    try {
      await authAPI.changePassword(pwdForm);
      setPwdForm({ currentPassword: '', newPassword: '' });
      setShowPwd(false);
      toast.success('Password changed!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fadeIn">
      {/* Profile Header */}
      <div className="glass-card p-8 text-center">
        <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-ipl-blue to-accent flex items-center justify-center text-white font-bold text-3xl mb-4">
          {user?.username?.[0]?.toUpperCase()}
        </div>
        <h1 className="text-2xl font-bold text-white">{user?.username}</h1>
        <p className="text-gray-400">{user?.email}</p>
        <span className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-medium ${user?.role === 'super-admin' ? 'text-yellow-400 bg-yellow-400/10' : user?.role === 'admin' ? 'text-accent bg-accent/10' : 'text-ipl-blue-light bg-ipl-blue/10'}`}>
          {user?.role === 'super-admin' ? '👑 Super Admin' : user?.role === 'admin' ? '🛡️ Admin' : '🏏 Player'}
        </span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Points', value: user?.totalPoints || 0, color: 'text-accent' },
          { label: 'Weekly Points', value: user?.weeklyPoints || 0, color: 'text-ipl-blue-light' },
          { label: 'Wins', value: user?.wins || 0, color: 'text-green-400' },
          { label: 'Losses', value: user?.losses || 0, color: 'text-red-400' },
        ].map((stat) => (
          <div key={stat.label} className="glass-card p-4 text-center">
            <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Edit Profile */}
      <div className="glass-card p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-white">Edit Profile</h2>
          <button onClick={() => setEditing(!editing)} className="btn-outline text-sm">{editing ? 'Cancel' : 'Edit'}</button>
        </div>
        {editing && (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-300 mb-1">Username</label>
              <input className="input-field" value={form.username} onChange={(e) => setForm({...form, username: e.target.value})} />
            </div>
            <button type="submit" className="btn-primary">Save Changes</button>
          </form>
        )}
      </div>

      {/* Change Password */}
      <div className="glass-card p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-semibold text-white">Change Password</h2>
          <button onClick={() => setShowPwd(!showPwd)} className="btn-outline text-sm">{showPwd ? 'Cancel' : 'Change'}</button>
        </div>
        {showPwd && (
          <form onSubmit={handleChangePassword} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-300 mb-1">Current Password</label>
              <input type="password" className="input-field" value={pwdForm.currentPassword} onChange={(e) => setPwdForm({...pwdForm, currentPassword: e.target.value})} required />
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1">New Password</label>
              <input type="password" className="input-field" value={pwdForm.newPassword} onChange={(e) => setPwdForm({...pwdForm, newPassword: e.target.value})} required />
            </div>
            <button type="submit" className="btn-primary">Update Password</button>
          </form>
        )}
      </div>
    </div>
  );
}
