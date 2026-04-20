import { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';

export default function AdminRooms() {
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => { loadRooms(); }, [statusFilter]);

  const loadRooms = async () => {
    try {
      const res = await adminAPI.getRooms({ status: statusFilter });
      setRooms(res.data.data.rooms || []);
    } catch { toast.error('Failed'); } finally { setLoading(false); }
  };

  const handleForceClose = async (id) => {
    if (!confirm('Force close this room?')) return;
    try { await adminAPI.forceCloseRoom(id); toast.success('Room closed'); loadRooms(); } catch { toast.error('Failed'); }
  };

  const statusColors = { waiting: 'text-yellow-400 bg-yellow-400/10', auction: 'text-green-400 bg-green-400/10', 're-auction': 'text-purple-400 bg-purple-400/10', locked: 'text-blue-400 bg-blue-400/10', completed: 'text-gray-400 bg-gray-400/10' };

  return (
    <div className="space-y-6 animate-fadeIn">
      <h1 className="text-2xl font-bold text-white">🏠 Room Control</h1>

      <div className="glass-card p-4 flex gap-3">
        <select className="input-field w-40" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="waiting">Waiting</option><option value="auction">Auction</option>
          <option value="re-auction">Re-Auction</option><option value="locked">Locked</option><option value="completed">Completed</option>
        </select>
        <span className="text-sm text-gray-400 self-center">{rooms.length} rooms</span>
      </div>

      {loading ? <div className="flex justify-center p-8"><div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div> : (
        <div className="space-y-3">
          {rooms.map((r) => (
            <div key={r._id} className="glass-card p-5 flex flex-col sm:flex-row justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-accent font-bold">{r.roomCode}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[r.status] || ''}`}>{r.status}</span>
                </div>
                <p className="text-white text-sm">{r.matchId?.matchName || 'Unknown match'}</p>
                <div className="flex gap-3 mt-1 text-xs text-gray-500">
                  <span>👤 Creator: {r.createdBy?.username}</span>
                  <span>👥 {r.participants?.length}/{r.maxUsers}</span>
                  <span>⏱️ {r.timerSeconds}s</span>
                  <span>💰 {r.budgetCap} Cr</span>
                </div>
                {r.participants?.length > 0 && (
                  <div className="flex gap-1 mt-2">
                    {r.participants.map(p => (
                      <span key={p._id} className="px-2 py-0.5 text-xs bg-white/5 rounded text-gray-300">{p.username}</span>
                    ))}
                  </div>
                )}
              </div>
              {r.status !== 'completed' && (
                <button onClick={() => handleForceClose(r._id)} className="btn-danger text-sm self-start">Force Close</button>
              )}
            </div>
          ))}
          {rooms.length === 0 && <div className="glass-card p-8 text-center text-gray-400">No rooms found.</div>}
        </div>
      )}
    </div>
  );
}
