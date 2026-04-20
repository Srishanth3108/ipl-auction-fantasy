import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import useAuthStore from '../store/authStore';
import { HiHome, HiTrophy, HiUser, HiCog, HiArrowRightOnRectangle, HiBars3, HiXMark, HiShieldCheck, HiUsers, HiCalendar, HiUserGroup, HiClipboardDocumentList } from 'react-icons/hi2';

export default function Layout() {
  const { user, logout, isAdmin } = useAuthStore();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const admin = isAdmin();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { to: '/dashboard', icon: <HiHome className="w-5 h-5" />, label: 'Dashboard' },
    { to: '/leaderboard', icon: <HiTrophy className="w-5 h-5" />, label: 'Leaderboard' },
    { to: '/profile', icon: <HiUser className="w-5 h-5" />, label: 'Profile' },
  ];

  const adminItems = [
    { to: '/admin', icon: <HiCog className="w-5 h-5" />, label: 'Admin Panel' },
    { to: '/admin/users', icon: <HiUsers className="w-5 h-5" />, label: 'Users' },
    { to: '/admin/matches', icon: <HiCalendar className="w-5 h-5" />, label: 'Matches' },
    { to: '/admin/players', icon: <HiUserGroup className="w-5 h-5" />, label: 'Players' },
    { to: '/admin/rooms', icon: <HiShieldCheck className="w-5 h-5" />, label: 'Rooms' },
    { to: '/admin/audit-logs', icon: <HiClipboardDocumentList className="w-5 h-5" />, label: 'Audit Logs' },
  ];

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0B1120] border-r border-white/5 transform transition-transform duration-300 lg:relative lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center gap-3 px-6 py-5 border-b border-white/5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-ipl-blue to-accent flex items-center justify-center text-white font-bold text-lg">🏏</div>
            <div>
              <h1 className="text-lg font-bold text-white">IPL Auction</h1>
              <p className="text-xs text-gray-500">Fantasy Platform</p>
            </div>
            <button onClick={() => setSidebarOpen(false)} className="lg:hidden ml-auto text-gray-400">
              <HiXMark className="w-6 h-6" />
            </button>
          </div>

          {/* Nav Items */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${isActive ? 'bg-ipl-blue/20 text-ipl-blue-light border border-ipl-blue/30' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
                {item.icon}
                {item.label}
              </NavLink>
            ))}

            {admin && (
              <>
                <div className="pt-4 pb-2 px-4">
                  <p className="text-xs font-semibold text-gray-600 uppercase tracking-wider">Admin Controls</p>
                </div>
                {adminItems.map((item) => (
                  <NavLink key={item.to} to={item.to} end onClick={() => setSidebarOpen(false)}
                    className={({ isActive }) => `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${isActive ? 'bg-accent/20 text-accent border border-accent/30' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}>
                    {item.icon}
                    {item.label}
                  </NavLink>
                ))}
              </>
            )}
          </nav>

          {/* User Info */}
          <div className="px-4 py-4 border-t border-white/5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-ipl-blue to-ipl-blue-light flex items-center justify-center text-white font-bold text-sm">
                {user?.username?.[0]?.toUpperCase() || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-white truncate">{user?.username}</p>
                <p className="text-xs text-gray-500 truncate">{user?.role === 'super-admin' ? '👑 Super Admin' : user?.role === 'admin' ? '🛡️ Admin' : '🏏 Player'}</p>
              </div>
            </div>
            <button onClick={handleLogout} className="w-full flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-red-400 hover:bg-red-500/10 transition-colors">
              <HiArrowRightOnRectangle className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Backdrop */}
      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-[#0F172A]/80 backdrop-blur-lg border-b border-white/5 px-6 py-4 flex items-center gap-4">
          <button onClick={() => setSidebarOpen(true)} className="lg:hidden text-gray-400 hover:text-white">
            <HiBars3 className="w-6 h-6" />
          </button>
          <div className="flex-1" />
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-sm font-medium text-white">{user?.username}</p>
              <p className="text-xs text-accent">{user?.totalPoints || 0} pts</p>
            </div>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-accent to-accent-dark flex items-center justify-center text-white font-bold text-sm">
              {user?.username?.[0]?.toUpperCase() || 'U'}
            </div>
          </div>
        </header>

        <div className="p-6 animate-fadeIn">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
