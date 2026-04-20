import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import { connectSocket, getSocket } from '../services/socket';
import { roomAPI, teamAPI, playerAPI } from '../services/api';
import toast from 'react-hot-toast';

const roleBadgeClass = { batsman: 'badge-batsman', bowler: 'badge-bowler', 'all-rounder': 'badge-all-rounder', wicketkeeper: 'badge-wicketkeeper', impact: 'badge-impact' };

export default function ReAuction() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user, token } = useAuthStore();
  const [room, setRoom] = useState(null);
  const [team, setTeam] = useState(null);
  const [availablePlayers, setAvailablePlayers] = useState([]);
  const [selectedReplace, setSelectedReplace] = useState(null); // player to remove from team
  const [selectedPick, setSelectedPick] = useState(null);       // player to add from pool
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState('');

  useEffect(() => {
    loadData();
    const socket = connectSocket(token);
    socket.emit('join_room', { roomId });

    socket.on('re_auction_start', () => {
      toast.success('Re-auction round started!');
      loadData();
    });

    socket.on('auction_complete', () => {
      toast.success('Re-auction complete! Teams locked.');
      navigate(`/rooms/${roomId}`);
    });

    return () => { socket.off('re_auction_start'); socket.off('auction_complete'); };
  }, [roomId]);

  const loadData = async () => {
    try {
      const [roomRes, teamRes, playerRes] = await Promise.all([
        roomAPI.getById(roomId),
        teamAPI.getMy({ roomId }),
        playerAPI.getAll()
      ]);

      const roomData = roomRes.data.data.room;
      setRoom(roomData);

      const myTeam = teamRes.data.data.teams?.[0];
      setTeam(myTeam);

      // Filter out players already in any team in this room
      const allPlayers = playerRes.data.data.players || [];
      const teamPlayerIds = new Set((myTeam?.players || []).map(p => p.playerId?.toString() || p.playerId));

      // Also need to check other teams - for simplicity, show all non-team players
      const available = allPlayers.filter(p => !teamPlayerIds.has(p._id?.toString()));
      setAvailablePlayers(available);
    } catch (err) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSwap = async () => {
    if (!selectedReplace || !selectedPick) {
      toast.error('Select both a player to replace and a player to pick');
      return;
    }

    // Check role compatibility
    if (selectedReplace.role !== selectedPick.role) {
      // Validate team composition after swap
      const roleCounts = {};
      team.players.forEach(p => {
        if (p.playerId !== selectedReplace.playerId) {
          roleCounts[p.role] = (roleCounts[p.role] || 0) + 1;
        }
      });
      roleCounts[selectedPick.role] = (roleCounts[selectedPick.role] || 0) + 1;

      const maxSlots = { batsman: 5, bowler: 4, 'all-rounder': 3, wicketkeeper: 1, impact: 1 };
      const minSlots = { batsman: 4, bowler: 3, 'all-rounder': 2, wicketkeeper: 1, impact: 1 };

      for (const [role, max] of Object.entries(maxSlots)) {
        if ((roleCounts[role] || 0) > max) {
          toast.error(`Cannot have more than ${max} ${role}s`);
          return;
        }
      }

      // Check minimums after removing old player
      for (const [role, min] of Object.entries(minSlots)) {
        if ((roleCounts[role] || 0) < min && role !== selectedReplace.role) {
          // Only fail if we're removing the last player of a required role
          const remainingOfOldRole = team.players.filter(p => p.role === selectedReplace.role && p.playerId !== selectedReplace.playerId).length;
          if (remainingOfOldRole < minSlots[selectedReplace.role]) {
            toast.error(`Must have at least ${minSlots[selectedReplace.role]} ${selectedReplace.role}(s)`);
            return;
          }
        }
      }
    }

    // Budget check
    const budgetRemaining = room.budgetCap - team.totalSpent + selectedReplace.soldPrice;
    if (selectedPick.basePrice > budgetRemaining) {
      toast.error(`Not enough budget. Available: ₹${budgetRemaining.toFixed(1)} Cr`);
      return;
    }

    // Emit re-auction pick via socket
    const socket = getSocket();
    if (socket) {
      socket.emit('re_auction_pick', {
        roomId,
        replacePlayerId: selectedReplace.playerId,
        pickPlayerId: selectedPick._id,
        userId: user._id
      });
    }

    toast.success(`Swapped ${selectedReplace.playerName} → ${selectedPick.name}`);
    setSelectedReplace(null);
    setSelectedPick(null);
    setTimeout(loadData, 1000);
  };

  const filteredPlayers = roleFilter
    ? availablePlayers.filter(p => p.role === roleFilter)
    : availablePlayers;

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-ipl-blue border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="glass-card p-6">
        <h1 className="text-2xl font-bold text-white">🔄 Re-Auction Round</h1>
        <p className="text-gray-400 mt-1">Replace players from your team with available pool players</p>
        <p className="text-sm text-accent mt-2">Budget Remaining: ₹{((room?.budgetCap || 100) - (team?.totalSpent || 0)).toFixed(1)} Cr</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Your Team - Select player to replace */}
        <div className="glass-card p-5">
          <h2 className="text-lg font-semibold text-white mb-4">Your Team — Select player to replace</h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {team?.players?.map((p, i) => (
              <button key={i} onClick={() => setSelectedReplace(p)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all ${selectedReplace?.playerId === p.playerId ? 'bg-red-500/20 border border-red-500/40' : 'bg-white/5 hover:bg-white/10'}`}>
                <span className={`px-2 py-0.5 rounded-full text-xs text-white ${roleBadgeClass[p.role]}`}>
                  {p.role?.slice(0, 3).toUpperCase()}
                </span>
                <span className="text-white flex-1">{p.playerName}</span>
                <span className="text-accent text-sm font-medium">₹{p.soldPrice} Cr</span>
                {selectedReplace?.playerId === p.playerId && <span className="text-red-400 text-xs">REMOVING</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Available Pool - Select player to pick */}
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Available Players — Pick replacement</h2>
          </div>
          <div className="flex gap-2 mb-3 flex-wrap">
            <button onClick={() => setRoleFilter('')} className={`px-3 py-1 rounded-full text-xs ${!roleFilter ? 'bg-ipl-blue text-white' : 'bg-white/5 text-gray-400'}`}>All</button>
            {['batsman', 'bowler', 'all-rounder', 'wicketkeeper', 'impact'].map(r => (
              <button key={r} onClick={() => setRoleFilter(r)}
                className={`px-3 py-1 rounded-full text-xs ${roleFilter === r ? roleBadgeClass[r] + ' text-white' : 'bg-white/5 text-gray-400'}`}>
                {r.replace('-', ' ')}
              </button>
            ))}
          </div>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {filteredPlayers.map((p) => (
              <button key={p._id} onClick={() => setSelectedPick(p)}
                className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-all ${selectedPick?._id === p._id ? 'bg-green-500/20 border border-green-500/40' : 'bg-white/5 hover:bg-white/10'}`}>
                <span className={`px-2 py-0.5 rounded-full text-xs text-white ${roleBadgeClass[p.role]}`}>
                  {p.role?.slice(0, 3).toUpperCase()}
                </span>
                <div className="flex-1">
                  <span className="text-white">{p.name}</span>
                  <span className="text-xs text-gray-500 ml-2">{p.iplTeam}</span>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${p.injuryStatus === 'fit' ? 'status-fit' : p.injuryStatus === 'doubtful' ? 'status-doubtful' : 'status-injured'}`}>
                  {p.injuryStatus}
                </span>
                <span className="text-accent text-sm font-medium">₹{p.basePrice} Cr</span>
                {selectedPick?._id === p._id && <span className="text-green-400 text-xs">PICKING</span>}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Swap Action */}
      {(selectedReplace || selectedPick) && (
        <div className="glass-card p-5 flex flex-col sm:flex-row items-center justify-between gap-4 border border-accent/20 animate-slideUp">
          <div className="flex items-center gap-3">
            {selectedReplace && (
              <span className="px-3 py-1.5 bg-red-500/20 text-red-400 rounded-lg text-sm">
                ❌ {selectedReplace.playerName} (₹{selectedReplace.soldPrice} Cr)
              </span>
            )}
            {selectedReplace && selectedPick && <span className="text-gray-400">→</span>}
            {selectedPick && (
              <span className="px-3 py-1.5 bg-green-500/20 text-green-400 rounded-lg text-sm">
                ✅ {selectedPick.name} (₹{selectedPick.basePrice} Cr)
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <button onClick={() => { setSelectedReplace(null); setSelectedPick(null); }} className="btn-outline text-sm">
              Cancel
            </button>
            <button onClick={handleSwap} disabled={!selectedReplace || !selectedPick} className="btn-accent text-sm disabled:opacity-50">
              🔄 Confirm Swap
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
