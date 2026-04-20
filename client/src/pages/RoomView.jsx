import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { roomAPI } from '../services/api';
import useAuthStore from '../store/authStore';
import { connectSocket, getSocket, disconnectSocket } from '../services/socket';
import toast from 'react-hot-toast';

export default function RoomView() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuthStore();
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRoom();
    const socket = connectSocket(token);
    socket.emit('join_room', { roomId: id });
    socket.on('user_joined', () => loadRoom());
    socket.on('user_left', () => loadRoom());
    socket.on('auction_started', () => { toast.success('Auction started!'); navigate(`/auction/${id}`); });
    return () => { socket.off('user_joined'); socket.off('user_left'); socket.off('auction_started'); };
  }, [id]);

  const loadRoom = async () => {
    try {
      const res = await roomAPI.getById(id);
      setRoom(res.data.data.room);
    } catch (err) {
      toast.error('Failed to load room');
    } finally {
      setLoading(false);
    }
  };

  const handleStartAuction = () => {
    const socket = getSocket();
    if (socket) socket.emit('start_auction', { roomId: id });
  };

  const handleLeave = async () => {
    try {
      await roomAPI.leave(id);
      toast.success('Left room');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to leave');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-ipl-blue border-t-transparent rounded-full animate-spin" /></div>;
  if (!room) return <div className="glass-card p-8 text-center text-gray-400">Room not found</div>;

  const isCreator = room.createdBy?._id === user?._id;
  const canStart = isCreator && room.status === 'waiting' && room.participants?.length >= 2;

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fadeIn">
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-gray-400">Room Code</p>
            <p className="text-3xl font-mono font-bold text-accent">{room.roomCode}</p>
          </div>
          <span className={`px-3 py-1.5 rounded-full text-sm font-medium ${room.status === 'waiting' ? 'text-yellow-400 bg-yellow-400/10' : 'text-green-400 bg-green-400/10'}`}>
            {room.status === 'waiting' ? '⏳ Waiting' : room.status}
          </span>
        </div>
        <p className="text-lg font-semibold text-white">{room.matchId?.matchName || 'Match'}</p>
        <div className="flex gap-4 mt-3 text-sm text-gray-400">
          <span>⏱️ {room.timerSeconds}s timer</span>
          <span>💰 {room.budgetCap} Cr budget</span>
          <span>👥 {room.participants?.length}/{room.maxUsers} players</span>
        </div>
      </div>

      {/* Participants */}
      <div className="glass-card p-6">
        <h2 className="text-lg font-semibold text-white mb-4">👥 Participants</h2>
        <div className="space-y-3">
          {room.participants?.map((p) => (
            <div key={p._id} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-ipl-blue to-accent flex items-center justify-center text-white font-bold">
                {p.username?.[0]?.toUpperCase()}
              </div>
              <div className="flex-1">
                <p className="text-white font-medium">{p.username}</p>
                {room.createdBy?._id === p._id && <span className="text-xs text-accent">👑 Host</span>}
              </div>
              {p._id === user?._id && <span className="text-xs text-ipl-blue-light px-2 py-0.5 bg-ipl-blue/10 rounded-full">You</span>}
            </div>
          ))}
          {room.participants?.length < room.maxUsers && (
            <div className="flex items-center gap-3 p-3 bg-white/3 rounded-xl border border-dashed border-white/10">
              <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-gray-600">?</div>
              <p className="text-gray-500 text-sm">Waiting for players...</p>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        {canStart && (
          <button onClick={handleStartAuction} className="btn-accent flex-1 text-lg py-4">
            🏏 Start Auction
          </button>
        )}
        {room.status === 'waiting' && (
          <button onClick={handleLeave} className="btn-outline">Leave Room</button>
        )}
        {room.status === 'auction' && (
          <button onClick={() => navigate(`/auction/${id}`)} className="btn-primary flex-1">
            ⚡ Enter Auction
          </button>
        )}
      </div>

      {!canStart && isCreator && room.participants?.length < 2 && (
        <p className="text-center text-sm text-gray-400">Need at least 2 players to start the auction.</p>
      )}

      {/* Share Code */}
      <div className="glass-card p-4 text-center">
        <p className="text-sm text-gray-400 mb-2">Share this code with friends:</p>
        <button onClick={() => { navigator.clipboard.writeText(room.roomCode); toast.success('Code copied!'); }}
          className="text-2xl font-mono font-bold text-accent hover:text-accent-light transition-colors cursor-pointer">
          {room.roomCode} 📋
        </button>
      </div>
    </div>
  );
}
