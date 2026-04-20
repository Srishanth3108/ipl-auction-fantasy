import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { matchAPI, roomAPI } from '../services/api';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';

export default function MatchLobby() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [match, setMatch] = useState(null);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ timerSeconds: 20, budgetCap: 100, maxUsers: 2, roomName: '' });

  useEffect(() => { loadData(); }, [id]);

  const loadData = async () => {
    try {
      const [matchRes, roomRes] = await Promise.all([
        matchAPI.getById(id),
        roomAPI.getAll({ matchId: id })
      ]);
      setMatch(matchRes.data.data.match);
      setRooms(roomRes.data.data.rooms || []);
    } catch (err) {
      toast.error('Failed to load match');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    try {
      const res = await roomAPI.create({ matchId: id, ...createForm });
      toast.success(`Room ${res.data.data.room.roomCode} created!`);
      navigate(`/rooms/${res.data.data.room._id}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create room');
    }
  };

  const handleJoinRoom = async (roomId) => {
    try {
      await roomAPI.join(roomId);
      toast.success('Joined room!');
      navigate(`/rooms/${roomId}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to join');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-ipl-blue border-t-transparent rounded-full animate-spin" /></div>;
  if (!match) return <div className="glass-card p-8 text-center text-gray-400">Match not found</div>;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Match Header */}
      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-2">
          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${match.status === 'live' ? 'text-green-400 bg-green-400/10 animate-pulse' : 'text-blue-400 bg-blue-400/10'}`}>
            {match.status?.toUpperCase()}
          </span>
          {match.reAuctionEnabled && <span className="px-2 py-1 rounded-full text-xs text-purple-400 bg-purple-400/10">Re-Auction Enabled</span>}
        </div>
        <h1 className="text-2xl font-bold text-white">{match.matchName}</h1>
        <p className="text-gray-400 mt-1">🏟️ {match.venue}</p>
        <div className="flex flex-wrap gap-4 mt-4 text-sm text-gray-400">
          <span>🪙 Toss: {new Date(match.tossTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
          <span>🏏 Start: {new Date(match.matchStartTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
          <span>🔒 Cutoff: {new Date(match.auctionCutoff).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      </div>

      {/* Create Room */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">🏠 Available Rooms</h2>
        <button onClick={() => setShowCreate(!showCreate)} className="btn-accent text-sm">+ Create Room</button>
      </div>

      {showCreate && (
        <form onSubmit={handleCreateRoom} className="glass-card p-6 animate-slideUp space-y-4">
          <h3 className="text-lg font-semibold text-white">Create Auction Room</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-300 mb-1">Room Name</label>
              <input className="input-field" placeholder="My Room" value={createForm.roomName} onChange={(e) => setCreateForm({...createForm, roomName: e.target.value})} />
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1">Timer (seconds)</label>
              <select className="input-field" value={createForm.timerSeconds} onChange={(e) => setCreateForm({...createForm, timerSeconds: +e.target.value})}>
                <option value={10}>10s — Fast</option>
                <option value={20}>20s — Normal</option>
                <option value={30}>30s — Strategic</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1">Budget Cap (Cr)</label>
              <input type="number" className="input-field" min={50} max={200} value={createForm.budgetCap} onChange={(e) => setCreateForm({...createForm, budgetCap: +e.target.value})} />
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-1">Max Users</label>
              <select className="input-field" value={createForm.maxUsers} onChange={(e) => setCreateForm({...createForm, maxUsers: +e.target.value})}>
                {[2,3,4,5,6,7,8].map(n => <option key={n} value={n}>{n} players</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" className="btn-primary">Create Room</button>
            <button type="button" onClick={() => setShowCreate(false)} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}

      {/* Room List */}
      {rooms.length === 0 ? (
        <div className="glass-card p-8 text-center text-gray-400">No rooms yet. Be the first to create one!</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rooms.map((room) => {
            const isParticipant = room.participants?.some(p => p._id === user?._id);
            return (
              <div key={room._id} className="glass-card glass-card-hover p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-accent font-bold text-lg">{room.roomCode}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${room.status === 'waiting' ? 'text-yellow-400 bg-yellow-400/10' : room.status === 'auction' ? 'text-green-400 bg-green-400/10' : 'text-gray-400 bg-gray-400/10'}`}>
                    {room.status}
                  </span>
                </div>
                <p className="text-sm text-gray-400">{room.roomName || `Room ${room.roomCode}`}</p>
                <div className="flex flex-wrap gap-3 mt-3 text-xs text-gray-500">
                  <span>👥 {room.participants?.length}/{room.maxUsers}</span>
                  <span>⏱️ {room.timerSeconds}s</span>
                  <span>💰 {room.budgetCap} Cr</span>
                </div>
                <div className="flex gap-2 mt-4">
                  {isParticipant ? (
                    <button onClick={() => navigate(room.status === 'auction' ? `/auction/${room._id}` : `/rooms/${room._id}`)} className="btn-primary text-sm flex-1">
                      {room.status === 'auction' ? '⚡ Enter Auction' : '👁️ View Room'}
                    </button>
                  ) : room.status === 'waiting' && room.participants?.length < room.maxUsers ? (
                    <button onClick={() => handleJoinRoom(room._id)} className="btn-accent text-sm flex-1">Join Room</button>
                  ) : (
                    <span className="text-xs text-gray-500">Room full or auction started</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
