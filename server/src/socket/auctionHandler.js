const Room = require('../models/Room');
const Player = require('../models/Player');
const Auction = require('../models/Auction');
const Team = require('../models/Team');
const Match = require('../models/Match');

// Active auction timers per room
const auctionTimers = new Map();

module.exports = (io) => {
  const auctionNsp = io.of('/auction');

  auctionNsp.on('connection', (socket) => {
    console.log(`⚡ User connected: ${socket.user.username} (${socket.user._id})`);

    // JOIN ROOM
    socket.on('join_room', async ({ roomId }) => {
      try {
        const room = await Room.findById(roomId).populate('participants', 'username avatar');
        if (!room) return socket.emit('error', { code: 'ROOM_NOT_FOUND', message: 'Room not found' });

        socket.join(roomId);
        socket.roomId = roomId;

        auctionNsp.to(roomId).emit('user_joined', {
          userId: socket.user._id,
          username: socket.user.username,
          participants: room.participants
        });
      } catch (err) {
        socket.emit('error', { code: 'JOIN_ERROR', message: err.message });
      }
    });

    // LEAVE ROOM
    socket.on('leave_room', ({ roomId }) => {
      socket.leave(roomId);
      auctionNsp.to(roomId).emit('user_left', {
        userId: socket.user._id,
        username: socket.user.username
      });
    });

    // START AUCTION (room creator only)
    socket.on('start_auction', async ({ roomId }) => {
      try {
        const room = await Room.findById(roomId);
        if (!room) return socket.emit('error', { code: 'ROOM_NOT_FOUND', message: 'Room not found' });
        if (room.createdBy.toString() !== socket.user._id.toString()) {
          return socket.emit('error', { code: 'UNAUTHORIZED', message: 'Only room creator can start auction' });
        }
        if (room.participants.length < 2) {
          return socket.emit('error', { code: 'MIN_USERS', message: 'Minimum 2 users required' });
        }
        if (room.status !== 'waiting') {
          return socket.emit('error', { code: 'INVALID_STATE', message: 'Auction already started' });
        }

        room.status = 'auction';
        room.currentCategory = 'batsman';
        room.currentPlayerIndex = 0;
        room.auctionStartedAt = new Date();
        await room.save();

        auctionNsp.to(roomId).emit('auction_started', { roomId, category: 'batsman' });

        // Start first player auction
        await startNextPlayer(roomId, auctionNsp);
      } catch (err) {
        socket.emit('error', { code: 'START_ERROR', message: err.message });
      }
    });

    // PLACE BID
    socket.on('place_bid', async ({ roomId, auctionId, amount }) => {
      try {
        const auction = await Auction.findById(auctionId);
        if (!auction || auction.status !== 'active') {
          return socket.emit('error', { code: 'INVALID_AUCTION', message: 'Auction not active' });
        }

        const room = await Room.findById(roomId);
        const team = await Team.findOne({ userId: socket.user._id, roomId });

        // Budget check
        const budgetRemaining = room.budgetCap - (team?.totalSpent || 0);
        if (amount > budgetRemaining) {
          return socket.emit('error', { code: 'BUDGET_EXCEEDED', message: 'Insufficient budget' });
        }

        // Must be higher than current bid
        if (amount <= auction.currentBid) {
          return socket.emit('error', { code: 'BID_TOO_LOW', message: 'Bid must be higher than current bid' });
        }

        // Check team slot availability
        const player = await Player.findById(auction.playerId);
        if (team) {
          const roleCount = team.players.filter(p => p.role === player.role).length;
          const maxSlots = { batsman: 5, bowler: 4, 'all-rounder': 3, wicketkeeper: 1, impact: 1 };
          if (roleCount >= (maxSlots[player.role] || 0)) {
            return socket.emit('error', { code: 'SLOT_FULL', message: `No ${player.role} slot available` });
          }
          if (team.players.length >= 12) {
            return socket.emit('error', { code: 'TEAM_FULL', message: 'Team is already full (12 players)' });
          }
        }

        auction.currentBid = amount;
        auction.currentBidder = socket.user._id;
        auction.bids.push({ userId: socket.user._id, username: socket.user.username, amount, timestamp: new Date() });
        auction.timerStartedAt = new Date();
        await auction.save();

        // Reset timer
        resetAuctionTimer(roomId, auctionId, room.timerSeconds, auctionNsp);

        auctionNsp.to(roomId).emit('bid_update', {
          auctionId,
          currentBid: amount,
          bidderId: socket.user._id,
          bidderName: socket.user.username,
          bidsCount: auction.bids.length
        });
      } catch (err) {
        socket.emit('error', { code: 'BID_ERROR', message: err.message });
      }
    });

    // DROP BID
    socket.on('drop_bid', async ({ roomId, auctionId }) => {
      try {
        const auction = await Auction.findById(auctionId);
        if (!auction || auction.status !== 'active') return;

        if (!auction.droppedUsers.includes(socket.user._id)) {
          auction.droppedUsers.push(socket.user._id);
          await auction.save();
        }

        auctionNsp.to(roomId).emit('user_dropped', {
          auctionId,
          userId: socket.user._id,
          username: socket.user.username
        });

        // Check if all users dropped except one (or all dropped)
        const room = await Room.findById(roomId);
        const activeUsers = room.participants.filter(p => !auction.droppedUsers.includes(p));

        if (activeUsers.length <= 1) {
          await endPlayerAuction(roomId, auctionId, auctionNsp);
        }
      } catch (err) {
        socket.emit('error', { code: 'DROP_ERROR', message: err.message });
      }
    });

    // LOCK TEAM
    socket.on('lock_team', async ({ roomId, teamId }) => {
      try {
        const team = await Team.findById(teamId);
        if (!team) return socket.emit('error', { code: 'TEAM_NOT_FOUND', message: 'Team not found' });
        if (team.userId.toString() !== socket.user._id.toString()) {
          return socket.emit('error', { code: 'UNAUTHORIZED', message: 'Not your team' });
        }
        team.isLocked = true;
        team.lockedAt = new Date();
        await team.save();

        auctionNsp.to(roomId).emit('team_locked', { userId: socket.user._id, teamId });
      } catch (err) {
        socket.emit('error', { code: 'LOCK_ERROR', message: err.message });
      }
    });

    // CHAT MESSAGE
    socket.on('send_chat_message', ({ roomId, message }) => {
      if (!message || message.trim() === '') return;
      auctionNsp.to(roomId).emit('chat_message', {
        userId: socket.user._id,
        username: socket.user.username,
        message: message.trim(),
        timestamp: new Date()
      });
    });

    // DISCONNECT
    socket.on('disconnect', () => {
      console.log(`❌ User disconnected: ${socket.user.username}`);
      if (socket.roomId) {
        auctionNsp.to(socket.roomId).emit('user_left', {
          userId: socket.user._id,
          username: socket.user.username
        });
      }
    });
  });

  // ============ HELPER FUNCTIONS ============

  async function startNextPlayer(roomId, nsp) {
    const room = await Room.findById(roomId);
    if (!room || room.status === 'completed' || room.status === 'locked') return;

    const categories = ['batsman', 'bowler', 'all-rounder', 'wicketkeeper', 'impact'];
    let catIndex = categories.indexOf(room.currentCategory);
    let playerIndex = room.currentPlayerIndex;

    // Get players for current category
    let players = await Player.find({ role: categories[catIndex] }).sort({ basePrice: -1 });

    while (catIndex < categories.length) {
      if (playerIndex < players.length) {
        const player = players[playerIndex];

        // Check if already auctioned in this room
        const existing = await Auction.findOne({ roomId, playerId: player._id, isReAuction: false });
        if (existing) {
          playerIndex++;
          continue;
        }

        // Create auction record
        const auction = await Auction.create({
          roomId, matchId: room.matchId, playerId: player._id,
          currentBid: player.basePrice, category: categories[catIndex],
          status: 'active', timerStartedAt: new Date()
        });

        room.currentPlayerIndex = playerIndex;
        room.currentCategory = categories[catIndex];
        await room.save();

        nsp.to(roomId).emit('auction_start', {
          auctionId: auction._id,
          playerId: player._id,
          playerName: player.name,
          role: player.role,
          iplTeam: player.iplTeam,
          basePrice: player.basePrice,
          lastMatchStats: player.lastMatchStats,
          injuryStatus: player.injuryStatus,
          imageUrl: player.imageUrl,
          category: categories[catIndex],
          timer: room.timerSeconds
        });

        // Start timer
        startAuctionTimer(roomId, auction._id.toString(), room.timerSeconds, nsp);
        return;
      }

      // Move to next category
      catIndex++;
      playerIndex = 0;
      if (catIndex < categories.length) {
        players = await Player.find({ role: categories[catIndex] }).sort({ basePrice: -1 });
        nsp.to(roomId).emit('category_change', { category: categories[catIndex] });
      }
    }

    // All categories done — check for re-auction or finish
    const match = await Match.findById(room.matchId);
    if (match && match.reAuctionEnabled && room.status !== 're-auction') {
      room.status = 're-auction';
      await room.save();
      nsp.to(roomId).emit('re_auction_start', { message: 'Re-auction round begins!' });
    } else {
      room.status = 'locked';
      await room.save();
      nsp.to(roomId).emit('auction_complete', { message: 'All auctions completed. Teams locked.' });

      // Auto-lock all teams
      await Team.updateMany({ roomId }, { isLocked: true, lockedAt: new Date() });
    }
  }

  function startAuctionTimer(roomId, auctionId, seconds, nsp) {
    let remaining = seconds;

    const interval = setInterval(async () => {
      remaining--;
      nsp.to(roomId).emit('timer_update', { auctionId, secondsLeft: remaining });

      if (remaining <= 0) {
        clearInterval(interval);
        auctionTimers.delete(`${roomId}-${auctionId}`);
        await endPlayerAuction(roomId, auctionId, nsp);
      }
    }, 1000);

    auctionTimers.set(`${roomId}-${auctionId}`, interval);
  }

  function resetAuctionTimer(roomId, auctionId, seconds, nsp) {
    const key = `${roomId}-${auctionId}`;
    const existing = auctionTimers.get(key);
    if (existing) clearInterval(existing);
    startAuctionTimer(roomId, auctionId, seconds, nsp);
  }

  async function endPlayerAuction(roomId, auctionId, nsp) {
    const key = `${roomId}-${auctionId}`;
    const existing = auctionTimers.get(key);
    if (existing) { clearInterval(existing); auctionTimers.delete(key); }

    const auction = await Auction.findById(auctionId);
    if (!auction || auction.status !== 'active') return;

    const room = await Room.findById(roomId);

    if (auction.currentBidder) {
      // SOLD
      auction.status = 'sold';
      auction.soldTo = auction.currentBidder;
      auction.soldPrice = auction.currentBid;
      await auction.save();

      const player = await Player.findById(auction.playerId);

      // Add to winner's team
      await Team.findOneAndUpdate(
        { userId: auction.currentBidder, roomId },
        {
          $push: { players: { playerId: player._id, soldPrice: auction.currentBid, role: player.role, playerName: player.name, fantasyPoints: 0 } },
          $inc: { totalSpent: auction.currentBid }
        }
      );

      nsp.to(roomId).emit('auction_end', {
        auctionId, soldTo: auction.currentBidder, soldPrice: auction.currentBid,
        playerId: player._id, playerName: player.name
      });
    } else {
      // UNSOLD
      auction.status = 'unsold';
      await auction.save();
      nsp.to(roomId).emit('player_unsold', { playerId: auction.playerId, auctionId });
    }

    // Move to next player
    room.currentPlayerIndex++;
    await room.save();

    setTimeout(() => startNextPlayer(roomId, nsp), 2000);
  }
};
