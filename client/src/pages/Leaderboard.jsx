import { useState, useEffect } from 'react';
import { teamAPI } from '../services/api';
import toast from 'react-hot-toast';

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const loadLeaderboard = async () => {
    try {
      const res = await teamAPI.getLeaderboard();
      setLeaderboard(res.data.data.leaderboard);
    } catch (err) {
      toast.error('Failed to load leaderboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-ipl-blue border-t-transparent rounded-full animate-spin" /></div>;

  const rankings = leaderboard?.rankings || [];
  const medalEmojis = ['🥇', '🥈', '🥉'];

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
      <div className="glass-card p-6">
        <h1 className="text-2xl font-bold text-white">🏆 Weekly Leaderboard</h1>
        <p className="text-gray-400 mt-1">
          {leaderboard ? `${new Date(leaderboard.weekStartDate).toLocaleDateString('en-IN')} — ${new Date(leaderboard.weekEndDate).toLocaleDateString('en-IN')}` : 'Current Week'}
        </p>
        {leaderboard?.rewardsDistributed && <span className="inline-block mt-2 px-3 py-1 text-xs bg-green-500/10 text-green-400 rounded-full">✅ Rewards Distributed</span>}
      </div>

      {rankings.length === 0 ? (
        <div className="glass-card p-8 text-center text-gray-400">No rankings yet this week.</div>
      ) : (
        <div className="space-y-3">
          {rankings.map((r, i) => (
            <div key={r.userId || i} className={`glass-card p-4 flex items-center gap-4 ${i < 3 ? 'border-accent/20' : ''}`}>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-lg ${i === 0 ? 'bg-gradient-to-br from-yellow-400 to-amber-500 text-black' : i === 1 ? 'bg-gradient-to-br from-gray-300 to-gray-400 text-black' : i === 2 ? 'bg-gradient-to-br from-amber-600 to-amber-700 text-white' : 'bg-white/5 text-gray-400'}`}>
                {i < 3 ? medalEmojis[i] : r.rank || i + 1}
              </div>
              <div className="flex-1">
                <p className="text-white font-medium">{r.username}</p>
                <p className="text-xs text-gray-500">{r.rewardStatus}</p>
              </div>
              <div className="text-right">
                <p className="text-xl font-bold text-accent">{r.weeklyPoints}</p>
                <p className="text-xs text-gray-500">points</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
