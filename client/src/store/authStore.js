import { create } from 'zustand';
import { authAPI } from '../services/api';

const useAuthStore = create((set, get) => ({
  user: JSON.parse(localStorage.getItem('user') || 'null'),
  token: localStorage.getItem('token') || null,
  loading: false,
  error: null,

  isAuthenticated: () => !!get().token,
  isAdmin: () => {
    const u = get().user;
    return u && (u.role === 'admin' || u.role === 'super-admin');
  },
  isSuperAdmin: () => {
    const u = get().user;
    return u && u.role === 'super-admin';
  },

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const res = await authAPI.login({ email, password });
      const { token, user } = res.data.data;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      set({ user, token, loading: false });
      return { success: true, user };
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed';
      set({ loading: false, error: msg });
      return { success: false, message: msg };
    }
  },

  register: async (email, password, username) => {
    set({ loading: true, error: null });
    try {
      const res = await authAPI.register({ email, password, username });
      const { token, user } = res.data.data;
      localStorage.setItem('token', token);
      localStorage.setItem('user', JSON.stringify(user));
      set({ user, token, loading: false });
      return { success: true };
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed';
      set({ loading: false, error: msg });
      return { success: false, message: msg };
    }
  },

  logout: async () => {
    try { await authAPI.logout(); } catch {}
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    set({ user: null, token: null });
  },

  refreshUser: async () => {
    try {
      const res = await authAPI.getMe();
      const user = res.data.data.user;
      localStorage.setItem('user', JSON.stringify(user));
      set({ user });
    } catch {}
  },

  clearError: () => set({ error: null })
}));

export default useAuthStore;
