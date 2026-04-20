import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      const res = await adminAPI.getAnalytics();
      setAnalytics(res.data.data);
    } catch (err) {
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>;

  const stats = analytics?.overview || {};
  const cards = [
    { label: 'Total Users', value: stats.totalUsers, icon: '👥', color: 'from-blue-500 to-blue-700' },
    { label: 'Active Users', value: stats.activeUsers, icon: '✅', color: 'from-green-500 to-green-700' },
    { label: 'New Today', value: stats.newUsersToday, icon: '🆕', color: 'from-purple-500 to-purple-700' },
    { label: 'Total Matches', value: stats.totalMatches, icon: '🏏', color: 'from-amber-500 to-amber-700' },
    { label: 'Live Matches', value: stats.liveMatches, icon: '🔴', color: 'from-red-500 to-red-700' },
    { label: 'Active Rooms', value: stats.activeRooms, icon: '🏠', color: 'from-cyan-500 to-cyan-700' },
    { label: 'Total Bids', value: stats.totalBids, icon: '💰', color: 'from-yellow-500 to-yellow-700' },
    { label: 'Total Players', value: stats.totalPlayers, icon: '⚾', color: 'from-indigo-500 to-indigo-700' },
  ];

  const adminLinks = [
    { to: '/admin/users', label: 'User Management', icon: '👥', desc: 'Manage users, roles, suspensions' },
    { to: '/admin/matches', label: 'Match Management', icon: '🏏', desc: 'Create and manage matches' },
    { to: '/admin/players', label: 'Player Management', icon: '⚾', desc: 'Import and manage player data' },
    { to: '/admin/rooms', label: 'Room Control', icon: '🏠', desc: 'Monitor and control rooms' },
    { to: '/admin/audit-logs', label: 'Audit Logs', icon: '📋', desc: 'View all admin actions' },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold text-white">🛡️ Admin Dashboard</h1>
        <span className="px-3 py-1 rounded-full text-xs bg-accent/10 text-accent font-medium">Full Control</span>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="glass-card p-4">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${c.color} flex items-center justify-center text-lg mb-3`}>{c.icon}</div>
            <p className="text-2xl font-bold text-white">{c.value ?? 0}</p>
            <p className="text-xs text-gray-500 mt-1">{c.label}</p>
          </div>
        ))}
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {adminLinks.map((link) => (
          <Link key={link.to} to={link.to} className="glass-card glass-card-hover p-5 block">
            <span className="text-2xl">{link.icon}</span>
            <h3 className="text-lg font-semibold text-white mt-2">{link.label}</h3>
            <p className="text-sm text-gray-400 mt-1">{link.desc}</p>
          </Link>
        ))}
      </div>

      {/* Recent Activity */}
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold text-white mb-4">📋 Recent Admin Activity</h2>
        {analytics?.recentActivity?.length > 0 ? (
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {analytics.recentActivity.map((log, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-white/3 rounded-lg text-sm">
                <span className="text-accent font-mono text-xs">{new Date(log.createdAt).toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}</span>
                <span className="text-gray-300">{log.adminId?.username || 'Admin'}</span>
                <span className="px-2 py-0.5 rounded-full text-xs bg-ipl-blue/10 text-ipl-blue-light">{log.action}</span>
                <span className="text-gray-500">{log.targetType}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-500 text-sm">No recent activity</p>
        )}
      </div>
    </div>
  );
}
