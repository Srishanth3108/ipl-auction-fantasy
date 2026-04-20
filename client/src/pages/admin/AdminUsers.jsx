import { useState, useEffect } from 'react';
import { adminAPI, authAPI } from '../../services/api';
import useAuthStore from '../../store/authStore';
import toast from 'react-hot-toast';

export default function AdminUsers() {
  const { user: currentUser } = useAuthStore();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showCreateAdmin, setShowCreateAdmin] = useState(false);
  const [adminForm, setAdminForm] = useState({ email: '', password: '', username: '', adminSecret: '' });
  const [showResetPwd, setShowResetPwd] = useState(null);
  const [newPwd, setNewPwd] = useState('');

  useEffect(() => { loadUsers(); }, [page, search, roleFilter]);

  const loadUsers = async () => {
    try {
      const res = await adminAPI.getUsers({ page, limit: 15, search, role: roleFilter });
      setUsers(res.data.data.users);
      setTotalPages(res.data.data.pagination.pages);
    } catch {
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  const handleSuspend = async (id) => {
    if (!confirm('Suspend this user?')) return;
    try {
      await adminAPI.suspendUser(id);
      toast.success('User suspended');
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const handleActivate = async (id) => {
    try {
      await adminAPI.activateUser(id);
      toast.success('User activated');
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const handleRoleChange = async (id, role) => {
    try {
      await adminAPI.changeRole(id, role);
      toast.success('Role changed');
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const handleResetPassword = async (id) => {
    if (!newPwd || newPwd.length < 6) { toast.error('Min 6 characters'); return; }
    try {
      await adminAPI.resetPassword(id, newPwd);
      toast.success('Password reset');
      setShowResetPwd(null);
      setNewPwd('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const handleCreateAdmin = async (e) => {
    e.preventDefault();
    try {
      await authAPI.createAdmin(adminForm);
      toast.success('Admin created!');
      setShowCreateAdmin(false);
      setAdminForm({ email: '', password: '', username: '', adminSecret: '' });
      loadUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const isSuperAdmin = currentUser?.role === 'super-admin';
  const roleColors = { 'super-admin': 'text-yellow-400 bg-yellow-400/10', admin: 'text-accent bg-accent/10', user: 'text-blue-400 bg-blue-400/10' };

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-white">👥 User Management</h1>
        {isSuperAdmin && (
          <button onClick={() => setShowCreateAdmin(!showCreateAdmin)} className="btn-accent text-sm">+ Create Admin</button>
        )}
      </div>

      {/* Create Admin Form */}
      {showCreateAdmin && (
        <form onSubmit={handleCreateAdmin} className="glass-card p-6 space-y-4 animate-slideUp">
          <h3 className="text-lg font-semibold text-white">Create Admin Account</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input className="input-field" placeholder="Email" type="email" required value={adminForm.email} onChange={(e) => setAdminForm({...adminForm, email: e.target.value})} />
            <input className="input-field" placeholder="Username" required value={adminForm.username} onChange={(e) => setAdminForm({...adminForm, username: e.target.value})} />
            <input className="input-field" placeholder="Password (min 8 chars)" type="password" required value={adminForm.password} onChange={(e) => setAdminForm({...adminForm, password: e.target.value})} />
            <input className="input-field" placeholder="Admin Secret Key" type="password" required value={adminForm.adminSecret} onChange={(e) => setAdminForm({...adminForm, adminSecret: e.target.value})} />
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-accent">Create Admin</button>
            <button type="button" onClick={() => setShowCreateAdmin(false)} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="glass-card p-4 flex flex-wrap gap-3">
        <input className="input-field max-w-xs" placeholder="Search users..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select className="input-field w-40" value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}>
          <option value="">All Roles</option>
          <option value="user">User</option>
          <option value="admin">Admin</option>
          <option value="super-admin">Super Admin</option>
        </select>
      </div>

      {/* Users Table */}
      {loading ? <div className="flex justify-center p-8"><div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div> : (
        <div className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left">
                  <th className="px-4 py-3 text-gray-400 font-medium">User</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Role</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Status</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Points</th>
                  <th className="px-4 py-3 text-gray-400 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id} className="border-b border-white/5 hover:bg-white/3">
                    <td className="px-4 py-3">
                      <p className="text-white font-medium">{u.username}</p>
                      <p className="text-xs text-gray-500">{u.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${roleColors[u.role] || ''}`}>{u.role}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${u.isActive ? 'text-green-400 bg-green-400/10' : 'text-red-400 bg-red-400/10'}`}>
                        {u.isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-accent font-medium">{u.totalPoints || 0}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {u.isActive ? (
                          <button onClick={() => handleSuspend(u._id)} className="px-2 py-1 text-xs text-red-400 bg-red-400/10 rounded hover:bg-red-400/20">Suspend</button>
                        ) : (
                          <button onClick={() => handleActivate(u._id)} className="px-2 py-1 text-xs text-green-400 bg-green-400/10 rounded hover:bg-green-400/20">Activate</button>
                        )}
                        {isSuperAdmin && u.role !== 'super-admin' && (
                          <>
                            <button onClick={() => handleRoleChange(u._id, u.role === 'admin' ? 'user' : 'admin')}
                              className="px-2 py-1 text-xs text-accent bg-accent/10 rounded hover:bg-accent/20">
                              {u.role === 'admin' ? 'Demote' : 'Promote'}
                            </button>
                            <button onClick={() => setShowResetPwd(showResetPwd === u._id ? null : u._id)}
                              className="px-2 py-1 text-xs text-blue-400 bg-blue-400/10 rounded hover:bg-blue-400/20">
                              Reset Pwd
                            </button>
                          </>
                        )}
                      </div>
                      {showResetPwd === u._id && (
                        <div className="mt-2 flex gap-2">
                          <input type="password" className="input-field text-xs py-1 w-32" placeholder="New password" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} />
                          <button onClick={() => handleResetPassword(u._id)} className="px-2 py-1 text-xs bg-ipl-blue text-white rounded">Reset</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Pagination */}
          <div className="flex justify-between items-center px-4 py-3 border-t border-white/5">
            <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page <= 1} className="btn-outline text-xs disabled:opacity-30">Previous</button>
            <span className="text-sm text-gray-400">Page {page} of {totalPages}</span>
            <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page >= totalPages} className="btn-outline text-xs disabled:opacity-30">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
