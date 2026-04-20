import axios from 'axios';

const API_BASE = '/api';

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' }
});

// Add auth token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ============ AUTH ============
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me'),
  updateMe: (data) => api.patch('/auth/me', data),
  changePassword: (data) => api.patch('/auth/change-password', data),
  createAdmin: (data) => api.post('/auth/admin/create', data),
  setupSuperAdmin: (data) => api.post('/auth/super-admin/setup', data),
};

// ============ MATCHES ============
export const matchAPI = {
  getAll: (status) => api.get('/matches', { params: { status } }),
  getById: (id) => api.get(`/matches/${id}`),
  create: (data) => api.post('/matches', data),
  update: (id, data) => api.patch(`/matches/${id}`, data),
  delete: (id) => api.delete(`/matches/${id}`),
  toggleReAuction: (id) => api.patch(`/matches/${id}/re-auction`),
};

// ============ PLAYERS ============
export const playerAPI = {
  getAll: (params) => api.get('/players', { params }),
  getById: (id) => api.get(`/players/${id}`),
  create: (data) => api.post('/players', data),
  import: (players) => api.post('/players/import', { players }),
  update: (id, data) => api.patch(`/players/${id}`, data),
  updateInjury: (id, status) => api.patch(`/players/${id}/injury`, { injuryStatus: status }),
  delete: (id) => api.delete(`/players/${id}`),
};

// ============ ROOMS ============
export const roomAPI = {
  getAll: (params) => api.get('/rooms', { params }),
  getById: (id) => api.get(`/rooms/${id}`),
  create: (data) => api.post('/rooms', data),
  join: (id) => api.post(`/rooms/${id}/join`),
  joinByCode: (code) => api.post('/rooms/join-by-code', { roomCode: code }),
  leave: (id) => api.post(`/rooms/${id}/leave`),
};

// ============ TEAMS ============
export const teamAPI = {
  getMy: (params) => api.get('/teams/my', { params }),
  getById: (id) => api.get(`/teams/${id}`),
  getMatchPoints: (matchId) => api.get(`/teams/points/match/${matchId}`),
  getLeaderboard: () => api.get('/teams/leaderboard/weekly'),
  distributeRewards: (data) => api.patch('/teams/leaderboard/distribute', data),
};

// ============ ADMIN ============
export const adminAPI = {
  getUsers: (params) => api.get('/admin/users', { params }),
  getUserById: (id) => api.get(`/admin/users/${id}`),
  suspendUser: (id) => api.patch(`/admin/users/${id}/suspend`),
  activateUser: (id) => api.patch(`/admin/users/${id}/activate`),
  changeRole: (id, role) => api.patch(`/admin/users/${id}/role`, { role }),
  resetPassword: (id, pwd) => api.patch(`/admin/users/${id}/reset-password`, { newPassword: pwd }),
  getRooms: (params) => api.get('/admin/rooms', { params }),
  forceCloseRoom: (id) => api.patch(`/admin/rooms/${id}/force-close`),
  getAnalytics: () => api.get('/admin/analytics'),
  getAuditLogs: (params) => api.get('/admin/audit-logs', { params }),
};

export default api;
