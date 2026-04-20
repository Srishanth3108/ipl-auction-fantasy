const Match = require('../models/Match');
const Room = require('../models/Room');
const Team = require('../models/Team');
const { processPointsUpdate, calculateMatchWinner } = require('./scoringEngine');

// Store active polling intervals
const activePollers = new Map();

/**
 * Auto-lock teams at auction cutoff time (7:20 PM)
 * Runs every minute to check for matches passing cutoff
 */
async function checkAutoLock(io) {
  try {
    const now = new Date();

    // Find matches past cutoff but not yet locked
    const matches = await Match.find({
      status: 'scheduled',
      auctionCutoff: { $lte: now },
      matchStartTime: { $gt: now }
    });

    for (const match of matches) {
      // Lock all rooms for this match
      const rooms = await Room.find({
        matchId: match._id,
        status: { $in: ['waiting', 'auction', 're-auction'] }
      });

      for (const room of rooms) {
        room.status = 'locked';
        await room.save();

        // Lock all teams in this room
        await Team.updateMany(
          { roomId: room._id, isLocked: false },
          { isLocked: true, lockedAt: now }
        );

        // Notify via socket
        io.of('/auction').to(room._id.toString()).emit('room_closed', {
          reason: 'Auction cutoff time reached (7:20 PM). Teams are now locked.'
        });
      }

      console.log(`🔒 Auto-locked ${rooms.length} rooms for match: ${match.matchName}`);
    }
  } catch (error) {
    console.error('Auto-lock error:', error);
  }
}

/**
 * Check for matches that just started and begin live score polling
 */
async function checkMatchStart(io) {
  try {
    const now = new Date();

    const matches = await Match.find({
      status: 'scheduled',
      matchStartTime: { $lte: now }
    });

    for (const match of matches) {
      match.status = 'live';
      await match.save();

      console.log(`🏏 Match started: ${match.matchName}`);

      // Start polling for this match
      startLiveScorePolling(match._id, io);
    }
  } catch (error) {
    console.error('Match start check error:', error);
  }
}

/**
 * Start polling live scores every 2 overs for a match
 * In production, this would call CricAPI/SportMonks
 */
function startLiveScorePolling(matchId, io) {
  if (activePollers.has(matchId.toString())) return;

  let currentOver = 0;

  const interval = setInterval(async () => {
    try {
      const match = await Match.findById(matchId);
      if (!match || match.status === 'completed') {
        clearInterval(interval);
        activePollers.delete(matchId.toString());
        return;
      }

      currentOver += 2;

      // In production: fetch from CricAPI
      // const liveData = await fetchFromCricAPI(match.externalMatchId);
      // For now, generate simulated performance data
      const playerPerformances = await generateSimulatedPerformance(matchId, currentOver);

      // Process points
      await processPointsUpdate(matchId, currentOver, playerPerformances);

      // Update match live score
      match.liveScore = {
        ...match.liveScore,
        currentOver,
        lastUpdated: new Date()
      };
      await match.save();

      // Broadcast to all rooms for this match
      const rooms = await Room.find({ matchId, status: 'locked' });
      for (const room of rooms) {
        const teams = await Team.find({ roomId: room._id }).populate('userId', 'username');
        io.of('/auction').to(room._id.toString()).emit('points_update', {
          matchId,
          over: currentOver,
          teams: teams.map(t => ({
            userId: t.userId._id,
            username: t.userId.username,
            totalPoints: t.totalPoints,
            players: t.players
          }))
        });
      }

      console.log(`📊 Points updated for ${match.matchName} at over ${currentOver}`);

      // Check if match is over (40 overs total in T20)
      if (currentOver >= 40) {
        match.status = 'completed';
        await match.save();

        // Calculate winners for all rooms
        for (const room of rooms) {
          const result = await calculateMatchWinner(matchId, room._id);
          room.status = 'completed';
          await room.save();

          io.of('/auction').to(room._id.toString()).emit('match_end', {
            matchId,
            results: result
          });
        }

        clearInterval(interval);
        activePollers.delete(matchId.toString());
        console.log(`🏁 Match completed: ${match.matchName}`);
      }
    } catch (error) {
      console.error('Live polling error:', error);
    }
  }, 60000); // Poll every 60 seconds (represents ~2 overs in real-time)

  activePollers.set(matchId.toString(), interval);
}

/**
 * Simulated performance data for development
 * In production, replace with real API data
 */
async function generateSimulatedPerformance(matchId, overNumber) {
  const Team = require('../models/Team');
  const teams = await Team.find({ matchId, isLocked: true });

  const performances = [];
  const seenPlayers = new Set();

  for (const team of teams) {
    for (const tp of team.players) {
      if (seenPlayers.has(tp.playerId.toString())) continue;
      seenPlayers.add(tp.playerId.toString());

      const isBatsman = ['batsman', 'wicketkeeper', 'all-rounder', 'impact'].includes(tp.role);
      const isBowler = ['bowler', 'all-rounder'].includes(tp.role);

      const perf = { playerId: tp.playerId };

      if (isBatsman) {
        const progression = Math.min(overNumber / 40, 1);
        perf.runs = Math.floor(Math.random() * 80 * progression);
        perf.balls = Math.floor(perf.runs * (0.7 + Math.random() * 0.5));
        perf.fours = Math.floor(perf.runs / 15);
        perf.sixes = Math.floor(perf.runs / 25);
        perf.isOut = Math.random() < 0.3 * progression;
      }

      if (isBowler) {
        const bowlOvers = Math.min(Math.floor(overNumber / 5), 4);
        perf.wickets = Math.floor(Math.random() * 3 * (overNumber / 40));
        perf.oversBowled = bowlOvers;
        perf.runsConceded = bowlOvers * (5 + Math.floor(Math.random() * 6));
        perf.maidens = Math.random() < 0.15 ? 1 : 0;
      }

      if (tp.role === 'wicketkeeper') {
        perf.catches = Math.floor(Math.random() * 3);
        perf.stumpings = Math.random() < 0.2 ? 1 : 0;
      } else {
        perf.catches = Math.random() < 0.25 ? 1 : 0;
      }

      perf.runOutsDirect = Math.random() < 0.1 ? 1 : 0;
      perf.runOutsAssist = Math.random() < 0.1 ? 1 : 0;

      performances.push(perf);
    }
  }

  return performances;
}

/**
 * Initialize all scheduled jobs
 */
function initScheduledJobs(io) {
  // Check auto-lock every 30 seconds
  setInterval(() => checkAutoLock(io), 30000);

  // Check for match starts every 30 seconds
  setInterval(() => checkMatchStart(io), 30000);

  console.log('⏰ Scheduled jobs initialized (auto-lock + live polling)');
}

module.exports = { initScheduledJobs, startLiveScorePolling };
