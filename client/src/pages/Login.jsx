import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [isAdminSetup, setIsAdminSetup] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', username: '', adminSecret: '' });
  const { login, register, loading, error, clearError } = useAuthStore();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();

    if (isAdminSetup) {
      // Admin setup / creation
      try {
        const res = await authAPI.setupSuperAdmin({
          email: form.email,
          password: form.password,
          username: form.username,
          adminSecret: form.adminSecret
        });
        if (res.data.success) {
          const { token, user } = res.data.data;
          localStorage.setItem('token', token);
          localStorage.setItem('user', JSON.stringify(user));
          useAuthStore.setState({ user, token });
          toast.success('Super admin created! 👑');
          navigate('/admin');
        }
      } catch (err) {
        toast.error(err.response?.data?.message || 'Admin setup failed');
      }
      return;
    }

    if (isLogin) {
      const result = await login(form.email, form.password);
      if (result.success) {
        toast.success(`Welcome back${result.user?.role !== 'user' ? ' Admin' : ''}! 🏏`);
        navigate(result.user?.role !== 'user' ? '/admin' : '/dashboard');
      } else {
        toast.error(result.message);
      }
    } else {
      const result = await register(form.email, form.password, form.username);
      if (result.success) {
        toast.success('Account created! Welcome! 🎉');
        navigate('/dashboard');
      } else {
        toast.error(result.message);
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-ipl-blue/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-accent/10 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-ipl-blue/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative z-10 animate-slideUp">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-ipl-blue to-accent mb-4 shadow-lg shadow-ipl-blue/20">
            <span className="text-4xl">🏏</span>
          </div>
          <h1 className="text-3xl font-bold text-white">IPL Auction</h1>
          <p className="text-gray-400 mt-1">Fantasy Platform</p>
        </div>

        {/* Card */}
        <div className="glass-card p-8">
          {/* Tabs */}
          <div className="flex gap-1 p-1 bg-black/20 rounded-xl mb-6">
            <button onClick={() => { setIsLogin(true); setIsAdminSetup(false); clearError(); }}
              className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all ${isLogin && !isAdminSetup ? 'bg-ipl-blue text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}>
              Login
            </button>
            <button onClick={() => { setIsLogin(false); setIsAdminSetup(false); clearError(); }}
              className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all ${!isLogin && !isAdminSetup ? 'bg-ipl-blue text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}>
              Register
            </button>
            <button onClick={() => { setIsAdminSetup(true); clearError(); }}
              className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all ${isAdminSetup ? 'bg-accent text-black shadow-lg' : 'text-gray-400 hover:text-white'}`}>
              Admin
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {(!isLogin || isAdminSetup) && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Username</label>
                <input type="text" className="input-field" placeholder="Your display name"
                  value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Email</label>
              <input type="email" className="input-field" placeholder="you@example.com"
                value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1.5">Password</label>
              <input type="password" className="input-field" placeholder="••••••••"
                value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            </div>

            {isAdminSetup && (
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">Admin Secret Key</label>
                <input type="password" className="input-field" placeholder="Enter admin secret"
                  value={form.adminSecret} onChange={(e) => setForm({ ...form, adminSecret: e.target.value })} required />
                <p className="text-xs text-gray-500 mt-1">Required for first-time super admin setup</p>
              </div>
            )}

            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-400">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading}
              className={`w-full py-3 rounded-xl font-semibold text-white transition-all duration-200 ${isAdminSetup ? 'bg-gradient-to-r from-accent to-accent-dark hover:shadow-lg hover:shadow-accent/30' : 'bg-gradient-to-r from-ipl-blue to-ipl-blue-dark hover:shadow-lg hover:shadow-ipl-blue/30'} disabled:opacity-50`}>
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                  Processing...
                </span>
              ) : isAdminSetup ? '🛡️ Setup Super Admin' : isLogin ? '🏏 Login' : '🎉 Create Account'}
            </button>
          </form>

          {isAdminSetup && (
            <p className="text-center text-xs text-gray-500 mt-4">
              This creates the platform's super admin account. Only works once.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
