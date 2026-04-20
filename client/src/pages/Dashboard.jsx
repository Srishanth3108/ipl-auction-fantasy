import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { matchAPI, roomAPI } from '../services/api';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const { user } = useAuthStore();
  const [matches, setMatches] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joinCode, setJoinCode] = useState('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [matchRes, roomRes] = await Promise.all([
        matchAPI.getAll(),
        roomAPI.getAll()
      ]);
      setMatches(matchRes.data.data.matches || []);
      setRooms(roomRes.data.data.rooms || []);
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleJoinByCode = async (e) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    try {
      const res = await roomAPI.joinByCode(joinCode.toUpperCase());
      toast.success('Joined room!');
      setJoinCode('');
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to join');
    }
  };

  const statusColors = {
    scheduled: 'text-blue-400 bg-blue-400/10',
    live: 'text-green-400 bg-green-400/10',
    completed: 'text-gray-400 bg-gray-400/10',
    cancelled: 'text-red-400 bg-red-400/10'
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-ipl-blue border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Welcome */}
      <div className="glass-card p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Welcome back, {user?.username}! 🏏</h1>
          <p className="text-gray-400 mt-1">Ready for the next auction?</p>
        </div>
        <div className="flex gap-4">
          <div className="text-center px-4 py-2 bg-ipl-blue/10 rounded-xl border border-ipl-blue/20">
            <p className="text-xl font-bold text-ipl-blue-light">{user?.totalPoints || 0}</p>
            <p className="text-xs text-gray-400">Total Points</p>
          </div>
          <div className="text-center px-4 py-2 bg-accent/10 rounded-xl border border-accent/20">
            <p className="text-xl font-bold text-accent">{user?.wins || 0}</p>
            <p className="text-xs text-gray-400">Wins</p>
          </div>
        </div>
      </div>

      {/* Quick Join */}
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold text-white mb-4">🎟️ Quick Join by Room Code</h2>
        <form onSubmit={handleJoinByCode} className="flex gap-3">
          <input type="text" className="input-field max-w-xs uppercase" placeholder="Enter 6-character code"
            value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} maxLength={6} />
          <button type="submit" className="btn-accent whitespace-nowrap">Join Room</button>
        </form>
      </div>

      {/* Active Matches */}
      <div>
        <h2 className="text-xl font-bold text-white mb-4">📅 Matches</h2>
        {matches.length === 0 ? (
          <div className="glass-card p-8 text-center text-gray-400">No matches available yet.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {matches.map((match) => (
              <Link key={match._id} to={`/matches/${match._id}`}
                className="glass-card glass-card-hover p-5 block transition-all duration-300">
                <div className="flex items-center justify-between mb-3">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${statusColors[match.status] || ''}`}>
                    {match.status?.toUpperCase()}
                  </span>
                  {match.reAuctionEnabled && (
                    <span className="px-2 py-1 rounded-full text-xs font-medium text-purple-400 bg-purple-400/10">Re-Auction</span>
                  )}
                </div>
                <h3 className="text-lg font-bold text-white mb-1">{match.matchName}</h3>
                <p className="text-sm text-gray-400 mb-1">🏟️ {match.venue}</p>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/5">
                  <span className="text-xs text-gray-500">
                    {new Date(match.matchStartTime).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="text-xs text-ipl-blue-light font-medium">View →</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* My Rooms */}
      <div>
        <h2 className="text-xl font-bold text-white mb-4">🏠 Active Rooms</h2>
        {rooms.length === 0 ? (
          <div className="glass-card p-8 text-center text-gray-400">No active rooms. Join a match to create one!</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rooms.filter(r => r.status !== 'completed').slice(0, 6).map((room) => (
              <Link key={room._id} to={room.status === 'auction' || room.status === 're-auction' ? `/auction/${room._id}` : `/rooms/${room._id}`}
                className="glass-card glass-card-hover p-5 block">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-mono text-accent font-bold">{room.roomCode}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${room.status === 'auction' ? 'text-green-400 bg-green-400/10 animate-pulse' : room.status === 'waiting' ? 'text-yellow-400 bg-yellow-400/10' : 'text-gray-400 bg-gray-400/10'}`}>
                    {room.status}
                  </span>
                </div>
                <p className="text-sm text-white">{room.matchId?.matchName || 'Match'}</p>
                <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                  <span>👥 {room.participants?.length || 0}/{room.maxUsers}</span>
                  <span>⏱️ {room.timerSeconds}s</span>
                  <span>💰 {room.budgetCap} Cr</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
