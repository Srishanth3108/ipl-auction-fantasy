import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import useAuthStore from './store/authStore';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import MatchLobby from './pages/MatchLobby';
import RoomView from './pages/RoomView';
import AuctionRoom from './pages/AuctionRoom';
import LiveMatch from './pages/LiveMatch';
import ReAuction from './pages/ReAuction';
import Leaderboard from './pages/Leaderboard';
import Profile from './pages/Profile';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminMatches from './pages/admin/AdminMatches';
import AdminPlayers from './pages/admin/AdminPlayers';
import AdminRooms from './pages/admin/AdminRooms';
import AdminAuditLogs from './pages/admin/AdminAuditLogs';
import './index.css';

function ProtectedRoute({ children }) {
  const token = useAuthStore((s) => s.token);
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

function AdminRoute({ children }) {
  const user = useAuthStore((s) => s.user);
  if (!user || (user.role !== 'admin' && user.role !== 'super-admin')) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#1E293B',
            color: '#E2E8F0',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '12px',
          },
        }}
      />
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="matches/:id" element={<MatchLobby />} />
          <Route path="rooms/:id" element={<RoomView />} />
          <Route path="auction/:roomId" element={<AuctionRoom />} />
          <Route path="live/:matchId/:roomId" element={<LiveMatch />} />
          <Route path="re-auction/:roomId" element={<ReAuction />} />
          <Route path="leaderboard" element={<Leaderboard />} />
          <Route path="profile" element={<Profile />} />
          {/* Admin Routes */}
          <Route path="admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
          <Route path="admin/users" element={<AdminRoute><AdminUsers /></AdminRoute>} />
          <Route path="admin/matches" element={<AdminRoute><AdminMatches /></AdminRoute>} />
          <Route path="admin/players" element={<AdminRoute><AdminPlayers /></AdminRoute>} />
          <Route path="admin/rooms" element={<AdminRoute><AdminRooms /></AdminRoute>} />
          <Route path="admin/audit-logs" element={<AdminRoute><AdminAuditLogs /></AdminRoute>} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
