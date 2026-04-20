import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import { teamAPI, matchAPI } from '../services/api';
import { connectSocket } from '../services/socket';
import toast from 'react-hot-toast';

const roleBadgeClass = { batsman: 'badge-batsman', bowler: 'badge-bowler', 'all-rounder': 'badge-all-rounder', wicketkeeper: 'badge-wicketkeeper', impact: 'badge-impact' };

export default function LiveMatch() {
  const { matchId, roomId } = useParams();
  const { user, token } = useAuthStore();
  const [match, setMatch] = useState(null);
  const [teams, setTeams] = useState([]);
  const [myTeam, setMyTeam] = useState(null);
  const [currentOver, setCurrentOver] = useState(0);
  const [matchEnded, setMatchEnded] = useState(false);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();

    const socket = connectSocket(token);
    if (roomId) socket.emit('join_room', { roomId });

    socket.on('points_update', (data) => {
      setCurrentOver(data.over);
      setTeams(data.teams);
      const mine = data.teams.find(t => t.userId === user?._id);
      if (mine) setMyTeam(mine);
    });

    socket.on('match_end', (data) => {
      setMatchEnded(true);
      setResults(data.results);
      if (data.results?.winnerId === user?._id) {
        toast.success(`🏆 You won! +${data.results.reward} bonus points!`);
      }
    });

    return () => { socket.off('points_update'); socket.off('match_end'); };
  }, [matchId, roomId]);

  const loadData = async () => {
    try {
      const [matchRes, teamRes] = await Promise.all([
        matchAPI.getById(matchId),
        teamAPI.getMy({ matchId, roomId })
      ]);
      setMatch(matchRes.data.data.match);
      if (teamRes.data.data.teams?.length > 0) {
        setMyTeam(teamRes.data.data.teams[0]);
      }
    } catch (err) {
      toast.error('Failed to load match data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-ipl-blue border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
      {/* Match Header */}
      <div className="glass-card p-6">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-xs font-bold ${match?.status === 'live' ? 'text-green-400 bg-green-400/10 animate-pulse' : match?.status === 'completed' ? 'text-gray-400 bg-gray-400/10' : 'text-blue-400 bg-blue-400/10'}`}>
              {match?.status === 'live' ? '🔴 LIVE' : match?.status?.toUpperCase()}
            </span>
            <span className="text-sm text-gray-400">Over {currentOver}/40</span>
          </div>
        </div>
        <h1 className="text-2xl font-bold text-white">{match?.matchName}</h1>
        <p className="text-gray-400 text-sm mt-1">🏟️ {match?.venue}</p>

        {/* Over progress bar */}
        <div className="mt-4">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>Over {currentOver}</span>
            <span>40 Overs</span>
          </div>
          <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
            <div className="h-full bg-gradient-to-r from-ipl-blue to-accent rounded-full transition-all duration-1000"
              style={{ width: `${(currentOver / 40) * 100}%` }} />
          </div>
        </div>
      </div>

      {/* Match End Results */}
      {matchEnded && results && (
        <div className="glass-card p-8 text-center border-2 border-accent/30 animate-slideUp">
          <h2 className="text-3xl font-black text-white mb-2">🏆 Match Over!</h2>
          {results.tie ? (
            <p className="text-xl text-accent">It's a tie! Both scored {results.points} points</p>
          ) : (
            <>
              <p className="text-xl text-accent font-bold">{results.winnerName} wins!</p>
              <p className="text-gray-400 mt-2">
                {results.winnerPoints} pts vs {results.loserPoints} pts
              </p>
              <p className="text-sm text-green-400 mt-1">
                +{results.reward} bonus points awarded to winner
              </p>
            </>
          )}
        </div>
      )}

      {/* Score Comparison (if multiple teams) */}
      {teams.length > 1 && (
        <div className="grid grid-cols-2 gap-4">
          {teams.map((t) => (
            <div key={t.userId} className={`glass-card p-5 ${t.userId === user?._id ? 'border border-ipl-blue/30' : ''}`}>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-ipl-blue to-accent flex items-center justify-center text-white font-bold text-sm">
                  {t.username?.[0]?.toUpperCase()}
                </div>
                <span className="text-white font-medium">{t.username}</span>
                {t.userId === user?._id && <span className="text-xs text-ipl-blue-light">(You)</span>}
              </div>
              <p className="text-4xl font-black text-accent animate-count-up" key={t.totalPoints}>
                {t.totalPoints}
              </p>
              <p className="text-xs text-gray-500">Fantasy Points</p>
            </div>
          ))}
        </div>
      )}

      {/* My Team Performance */}
      {myTeam && (
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">📊 Your Team Performance</h2>
            <div className="text-right">
              <p className="text-2xl font-bold text-accent">{myTeam.totalPoints || 0}</p>
              <p className="text-xs text-gray-500">Total Points</p>
            </div>
          </div>

          <div className="space-y-2">
            {(myTeam.players || [])
              .sort((a, b) => (b.fantasyPoints || 0) - (a.fantasyPoints || 0))
              .map((p, i) => (
                <div key={i} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl hover:bg-white/8 transition-colors">
                  <span className="text-sm text-gray-500 w-6 text-center font-mono">{i + 1}</span>
                  <span className={`px-2 py-0.5 rounded-full text-xs text-white ${roleBadgeClass[p.role] || 'bg-gray-600'}`}>
                    {p.role?.slice(0, 3).toUpperCase()}
                  </span>
                  <span className="text-white flex-1 font-medium">{p.playerName}</span>
                  <span className="text-xs text-gray-500">₹{p.soldPrice} Cr</span>
                  <span className={`text-lg font-bold min-w-[60px] text-right animate-count-up ${(p.fantasyPoints || 0) > 0 ? 'text-green-400' : (p.fantasyPoints || 0) < 0 ? 'text-red-400' : 'text-gray-400'}`}
                    key={p.fantasyPoints}>
                    {p.fantasyPoints > 0 ? '+' : ''}{p.fantasyPoints || 0}
                  </span>
                </div>
              ))}
          </div>

          <div className="mt-4 pt-4 border-t border-white/10 flex justify-between items-center">
            <span className="text-gray-400 text-sm">Budget Spent</span>
            <span className="text-white font-bold">₹{myTeam.totalSpent || 0} Cr</span>
          </div>
        </div>
      )}

      {/* No team */}
      {!myTeam && !loading && (
        <div className="glass-card p-8 text-center text-gray-400">
          <p>You don't have a team for this match.</p>
        </div>
      )}
    </div>
  );
}
