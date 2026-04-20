import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import { connectSocket, getSocket } from '../services/socket';
import { roomAPI, teamAPI } from '../services/api';
import toast from 'react-hot-toast';

const roleBadgeClass = { batsman: 'badge-batsman', bowler: 'badge-bowler', 'all-rounder': 'badge-all-rounder', wicketkeeper: 'badge-wicketkeeper', impact: 'badge-impact' };
const injuryClass = { fit: 'status-fit', doubtful: 'status-doubtful', injured: 'status-injured', unavailable: 'status-injured' };

// Simple audio oscillator for beep
const playBeep = (freq = 440, duration = 100, vol = 0.1) => {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.type = 'sine';
    oscillator.frequency.value = freq;
    
    gainNode.gain.setValueAtTime(vol, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration / 1000);
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + duration / 1000);
  } catch (e) {
    // Ignore if audio context fails (e.g. strict browser policy)
  }
};

export default function AuctionRoom() {
  const { roomId } = useParams();
  const { user, token } = useAuthStore();
  const [room, setRoom] = useState(null);
  const [currentPlayer, setCurrentPlayer] = useState(null);
  const [auctionId, setAuctionId] = useState(null);
  const [currentBid, setCurrentBid] = useState(0);
  const [bidder, setBidder] = useState('');
  const [timer, setTimer] = useState(0);
  const [team, setTeam] = useState([]);
  const [budget, setBudget] = useState(100);
  const [totalSpent, setTotalSpent] = useState(0);
  const [customBid, setCustomBid] = useState('');
  const [category, setCategory] = useState('');
  const [soldOverlay, setSoldOverlay] = useState(null);
  const [auctionDone, setAuctionDone] = useState(false);
  
  // New features
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [bidHistory, setBidHistory] = useState([]);

  useEffect(() => {
    const init = async () => {
      try {
        const roomRes = await roomAPI.getById(roomId);
        setRoom(roomRes.data.data.room);
        setBudget(roomRes.data.data.room.budgetCap);
        const teamRes = await teamAPI.getMy({ roomId });
        if (teamRes.data.data.teams?.length > 0) {
          const t = teamRes.data.data.teams[0];
          setTeam(t.players || []);
          setTotalSpent(t.totalSpent || 0);
        }
      } catch {}
    };
    init();

    const socket = connectSocket(token);
    socket.emit('join_room', { roomId });

    socket.on('auction_start', (data) => {
      setCurrentPlayer(data);
      setAuctionId(data.auctionId);
      setCurrentBid(data.basePrice);
      setBidder('');
      setTimer(data.timer);
      setCategory(data.category);
      setSoldOverlay(null);
      setBidHistory([{ bidderName: 'System', amount: data.basePrice, type: 'start' }]);
    });

    socket.on('bid_update', (data) => {
      setCurrentBid(data.currentBid);
      setBidder(data.bidderName);
      setBidHistory(prev => [{ bidderName: data.bidderName, amount: data.currentBid, type: 'bid' }, ...prev]);
      playBeep(600, 150, 0.1); // High beep for bid
      if (data.bidderId !== user?._id) toast(`💰 ${data.bidderName} bid ₹${data.currentBid} Cr`, { icon: '🏏' });
    });

    socket.on('chat_message', (data) => {
      setChatMessages(prev => [...prev, data]);
    });

    socket.on('timer_update', (data) => { 
      setTimer(data.secondsLeft); 
      if (data.secondsLeft <= 5 && data.secondsLeft > 0) {
        playBeep(800, 100, 0.05); // Urgent tick
      }
    });

    socket.on('auction_end', (data) => {
      playBeep(400, 400, 0.2); // Lower longer beep for sold
      setSoldOverlay({ playerName: data.playerName, price: data.soldPrice, soldTo: data.soldTo });
      if (data.soldTo === user?._id) {
        toast.success(`You won ${data.playerName} for ₹${data.soldPrice} Cr! 🎉`);
        setTotalSpent(prev => prev + data.soldPrice);
        setTeam(prev => [...prev, { playerName: data.playerName, soldPrice: data.soldPrice, role: currentPlayer?.role }]);
      }
      setTimeout(() => setSoldOverlay(null), 2500);
    });

    socket.on('player_unsold', () => { toast('Player unsold', { icon: '❌' }); });
    socket.on('category_change', (data) => { setCategory(data.category); toast(`📂 Category: ${data.category}`, { icon: '📋' }); });
    socket.on('auction_complete', () => { setAuctionDone(true); toast.success('Auction complete! Teams locked. 🔒'); });
    socket.on('error', (data) => { toast.error(data.message); });

    return () => {
      socket.off('auction_start'); socket.off('bid_update'); socket.off('timer_update');
      socket.off('auction_end'); socket.off('player_unsold'); socket.off('category_change');
      socket.off('auction_complete'); socket.off('error'); socket.off('chat_message');
    };
  }, [roomId, token]);

  const sendChatMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const socket = getSocket();
    if (socket) socket.emit('send_chat_message', { roomId, message: chatInput });
    setChatInput('');
  };

  const placeBid = useCallback((amount) => {
    const socket = getSocket();
    if (!socket || !auctionId) return;
    if (amount > budget - totalSpent) { toast.error('Exceeds budget!'); return; }
    if (amount <= currentBid) { toast.error('Bid must be higher!'); return; }
    socket.emit('place_bid', { roomId, auctionId, amount });
  }, [auctionId, currentBid, budget, totalSpent, roomId]);

  const dropBid = useCallback(() => {
    const socket = getSocket();
    if (socket && auctionId) socket.emit('drop_bid', { roomId, auctionId });
  }, [auctionId, roomId]);

  const budgetPercent = ((budget - totalSpent) / budget) * 100;
  const roleSlots = { batsman: { min: 4, max: 5 }, bowler: { min: 3, max: 4 }, 'all-rounder': { min: 2, max: 3 }, wicketkeeper: { min: 1, max: 1 }, impact: { min: 1, max: 1 } };

  if (auctionDone) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 animate-fadeIn">
        <div className="glass-card p-8 text-center">
          <h1 className="text-3xl font-bold text-white mb-2">🏏 Auction Complete!</h1>
          <p className="text-gray-400">Your team is locked. Good luck!</p>
        </div>
        <div className="glass-card p-6">
          <h2 className="text-lg font-semibold text-white mb-4">Your Team ({team.length}/12)</h2>
          <div className="space-y-2">
            {team.map((p, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-white/5 rounded-xl">
                <span className={`px-2 py-0.5 rounded-full text-xs text-white ${roleBadgeClass[p.role] || 'bg-gray-600'}`}>{p.role}</span>
                <span className="text-white flex-1">{p.playerName}</span>
                <span className="text-accent font-bold">₹{p.soldPrice} Cr</span>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-white/10 flex justify-between text-sm">
            <span className="text-gray-400">Total Spent</span>
            <span className="text-white font-bold">₹{totalSpent} Cr</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-6 animate-fadeIn">
      {/* Main Auction Area */}
      <div className="flex-1 space-y-6">
        {/* Category header */}
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1.5 rounded-full text-sm font-bold text-white ${roleBadgeClass[category] || 'bg-gray-600'}`}>
            {category?.replace('-', ' ').toUpperCase() || 'STARTING...'}
          </span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        {/* Player Card */}
        {currentPlayer ? (
          <div className={`glass-card p-6 relative overflow-hidden ${timer <= 5 && timer > 0 ? 'animate-pulse-border border-red-500/50' : ''}`}>
            {/* Sold overlay */}
            {soldOverlay && (
              <div className="absolute inset-0 bg-black/80 z-20 flex items-center justify-center animate-sold-banner">
                <div className="text-center">
                  <p className="text-5xl font-black text-accent transform -rotate-5">SOLD!</p>
                  <p className="text-xl text-white mt-2">{soldOverlay.playerName}</p>
                  <p className="text-2xl text-accent font-bold">₹{soldOverlay.price} Cr</p>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-6">
              {/* Player Image */}
              <div className="w-32 h-32 sm:w-40 sm:h-40 shrink-0 bg-white/5 rounded-2xl overflow-hidden border border-white/10 relative">
                {currentPlayer.imageUrl ? (
                  <img src={currentPlayer.imageUrl} alt={currentPlayer.playerName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-ipl-blue/30 to-accent/30 text-5xl">
                    🏏
                  </div>
                )}
                {/* IPL Team Badge */}
                <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/60 backdrop-blur-sm rounded text-[10px] font-bold text-white border border-white/20 uppercase">
                  {currentPlayer.iplTeam}
                </div>
              </div>

              {/* Player info */}
              <div className="flex-1 flex flex-col justify-center">
                <div className="flex items-center gap-3 mb-3">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-bold text-white ${roleBadgeClass[currentPlayer.role]}`}>
                    {currentPlayer.role?.replace('-', ' ').toUpperCase()}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${injuryClass[currentPlayer.injuryStatus]}`}>
                    {currentPlayer.injuryStatus?.toUpperCase()}
                  </span>
                </div>
                <h2 className="text-2xl font-bold text-white">{currentPlayer.playerName}</h2>
                <p className="text-gray-400 mt-1 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-accent"></span>
                  {currentPlayer.iplTeam}
                </p>
                <p className="text-sm text-gray-500 mt-2">{currentPlayer.lastMatchStats?.summary || 'No recent stats'}</p>
                <p className="text-xs text-gray-600 mt-1">Base Price: ₹{currentPlayer.basePrice} Cr</p>
              </div>

              {/* Timer & Current Bid */}
              <div className="flex flex-col items-center gap-4">
                <div className="timer-ring">
                  <svg width="80" height="80" viewBox="0 0 80 80">
                    <circle cx="40" cy="40" r="35" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="4" />
                    <circle cx="40" cy="40" r="35" fill="none" stroke={timer <= 5 ? '#EF4444' : '#1565C0'} strokeWidth="4"
                      strokeDasharray={`${(timer / (room?.timerSeconds || 20)) * 220} 220`}
                      strokeLinecap="round" className="transition-all duration-1000" />
                  </svg>
                  <span className={`timer-text ${timer <= 5 ? 'animate-countdown-urgent' : 'text-white'}`}>
                    {timer}
                  </span>
                </div>
                <div className="text-center animate-bid-flash" key={currentBid}>
                  <p className="text-xs text-gray-400">Current Bid</p>
                  <p className="text-3xl font-black text-accent">₹{currentBid} Cr</p>
                  {bidder && <p className="text-sm text-ipl-blue-light mt-1">by {bidder}</p>}
                </div>
              </div>
            </div>

            {/* Bid Controls */}
            <div className="mt-6 pt-4 border-t border-white/10">
              <div className="flex flex-wrap gap-2">
                {[0.5, 1, 2].map((inc) => (
                  <button key={inc} onClick={() => placeBid(currentBid + inc)}
                    className="btn-primary text-sm px-4 py-2.5">
                    +{inc} Cr
                  </button>
                ))}
                <div className="flex gap-2">
                  <input type="number" step="0.1" min={currentBid + 0.1} placeholder="Custom" className="input-field w-28 text-sm"
                    value={customBid} onChange={(e) => setCustomBid(e.target.value)} />
                  <button onClick={() => { if (customBid) placeBid(parseFloat(customBid)); }} className="btn-accent text-sm px-4">Bid</button>
                </div>
                <button onClick={dropBid} className="btn-danger text-sm px-4 py-2.5 ml-auto">
                  🚫 DROP OUT
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="glass-card p-12 text-center">
            <div className="w-16 h-16 border-2 border-ipl-blue border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-400 text-lg">Waiting for next player...</p>
          </div>
        )}
      </div>

      {/* Team Sidebar */}
      <div className="w-full lg:w-80 space-y-4">
        {/* Budget */}
        <div className="glass-card p-4">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-gray-400">Budget Remaining</span>
            <span className={`font-bold ${budgetPercent <= 10 ? 'text-red-400' : budgetPercent <= 30 ? 'text-amber-400' : 'text-green-400'}`}>
              ₹{(budget - totalSpent).toFixed(1)} Cr
            </span>
          </div>
          <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-500 ${budgetPercent <= 10 ? 'bg-red-500' : budgetPercent <= 30 ? 'bg-amber-500' : 'bg-green-500'}`}
              style={{ width: `${budgetPercent}%` }} />
          </div>
        </div>

        {/* Team Slots */}
        <div className="glass-card p-4">
          <h3 className="text-sm font-semibold text-white mb-3">Team ({team.length}/12)</h3>
          {Object.entries(roleSlots).map(([role, { min, max }]) => {
            const filled = team.filter(p => p.role === role);
            return (
              <div key={role} className="mb-3">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-gray-400 capitalize">{role.replace('-', ' ')}</span>
                  <span className="text-xs text-gray-500">{filled.length}/{max}</span>
                </div>
                <div className="flex gap-1">
                  {Array.from({ length: max }).map((_, i) => (
                    <div key={i} className={`h-8 flex-1 rounded-lg text-xs flex items-center justify-center transition-all duration-300 ${i < filled.length ? `${roleBadgeClass[role]} text-white font-medium` : 'bg-white/5 text-gray-600 border border-dashed border-white/10'}`}>
                      {i < filled.length ? filled[i].playerName?.split(' ').pop() : '—'}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        {/* Bid History */}
        {currentPlayer && (
          <div className="glass-card p-4">
            <h3 className="text-sm font-semibold text-white mb-3">Bid History</h3>
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {bidHistory.map((bid, i) => (
                <div key={i} className="flex items-center justify-between text-xs p-2 bg-white/5 rounded">
                  <span className={bid.bidderName === user?.username ? 'text-ipl-blue-light' : 'text-gray-300'}>
                    {bid.bidderName}
                  </span>
                  <span className="font-bold text-accent">₹{bid.amount} Cr</span>
                </div>
              ))}
              {bidHistory.length === 0 && <p className="text-xs text-gray-500">No bids yet</p>}
            </div>
          </div>
        )}

        {/* Chat Panel */}
        <div className="glass-card p-4 flex flex-col h-64">
          <h3 className="text-sm font-semibold text-white mb-2">Room Chat</h3>
          <div className="flex-1 overflow-y-auto space-y-2 mb-2 pr-1">
            {chatMessages.map((msg, i) => (
              <div key={i} className={`text-sm p-2 rounded-lg ${msg.userId === user?._id ? 'bg-ipl-blue/20 ml-auto max-w-[85%]' : 'bg-white/5 mr-auto max-w-[85%]'}`}>
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <span className={`text-xs font-bold ${msg.userId === user?._id ? 'text-ipl-blue-light' : 'text-gray-400'}`}>{msg.username}</span>
                  <span className="text-[10px] text-gray-500">{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
                <p className="text-white break-words">{msg.message}</p>
              </div>
            ))}
          </div>
          <form onSubmit={sendChatMessage} className="flex gap-2 mt-auto">
            <input type="text" value={chatInput} onChange={e => setChatInput(e.target.value)} 
              placeholder="Type message..." className="input-field text-sm py-2 px-3 flex-1" />
            <button type="submit" className="btn-primary py-2 px-3">Send</button>
          </form>
        </div>
      </div>
    </div>
  );
}
