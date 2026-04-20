const Points = require('../models/Points');
const Team = require('../models/Team');
const User = require('../models/User');
const Match = require('../models/Match');

/**
 * Dream11-style Fantasy Points Scoring System
 */
const SCORING_RULES = {
  runScored: 1,
  boundaryBonus: 1,       // per 4
  sixBonus: 2,            // per 6
  fiftyBonus: 8,          // 50+ runs
  centuryBonus: 16,       // 100+ runs
  duckPenalty: -2,         // 0 runs, out
  wicketTaken: 25,
  maidenOver: 12,
  catchTaken: 8,
  stumping: 12,
  runOutDirect: 12,
  runOutAssist: 6,
  economyBonusThreshold: 5,    // < 5 economy
  economyBonus: 6,
  economyPenaltyThreshold: 10, // > 10 economy
  economyPenalty: -6,
  strikeRateBonusThreshold: 170,   // > 170 SR
  strikeRateBonus: 6,
  strikeRatePenaltyThreshold: 70,  // < 70 SR, min 10 balls
  strikeRatePenalty: -6,
  strikeRateMinBalls: 10
};

/**
 * Calculate fantasy points for a single player's performance
 * @param {Object} performance - Player's match performance data
 * @returns {Object} { total, breakdown }
 */
function calculatePlayerPoints(performance) {
  const breakdown = {
    runPoints: 0,
    boundaryPoints: 0,
    sixPoints: 0,
    fiftyBonus: 0,
    centuryBonus: 0,
    duckPenalty: 0,
    wicketPoints: 0,
    maidenPoints: 0,
    catchPoints: 0,
    stumpingPoints: 0,
    runOutPoints: 0,
    economyBonus: 0,
    strikeRateBonus: 0
  };

  const {
    runs = 0, balls = 0, fours = 0, sixes = 0, isOut = false,
    wickets = 0, maidens = 0, oversBowled = 0, runsConceded = 0,
    catches = 0, stumpings = 0, runOutsDirect = 0, runOutsAssist = 0
  } = performance;

  // Batting points
  breakdown.runPoints = runs * SCORING_RULES.runScored;
  breakdown.boundaryPoints = fours * SCORING_RULES.boundaryBonus;
  breakdown.sixPoints = sixes * SCORING_RULES.sixBonus;

  if (runs >= 100) breakdown.centuryBonus = SCORING_RULES.centuryBonus;
  else if (runs >= 50) breakdown.fiftyBonus = SCORING_RULES.fiftyBonus;

  if (runs === 0 && isOut && balls > 0) {
    breakdown.duckPenalty = SCORING_RULES.duckPenalty;
  }

  // Strike rate bonus/penalty (min 10 balls)
  if (balls >= SCORING_RULES.strikeRateMinBalls) {
    const strikeRate = (runs / balls) * 100;
    if (strikeRate > SCORING_RULES.strikeRateBonusThreshold) {
      breakdown.strikeRateBonus = SCORING_RULES.strikeRateBonus;
    } else if (strikeRate < SCORING_RULES.strikeRatePenaltyThreshold) {
      breakdown.strikeRateBonus = SCORING_RULES.strikeRatePenalty;
    }
  }

  // Bowling points
  breakdown.wicketPoints = wickets * SCORING_RULES.wicketTaken;
  breakdown.maidenPoints = maidens * SCORING_RULES.maidenOver;

  // Economy bonus/penalty (min 2 overs)
  if (oversBowled >= 2) {
    const economy = runsConceded / oversBowled;
    if (economy < SCORING_RULES.economyBonusThreshold) {
      breakdown.economyBonus = SCORING_RULES.economyBonus;
    } else if (economy > SCORING_RULES.economyPenaltyThreshold) {
      breakdown.economyBonus = SCORING_RULES.economyPenalty;
    }
  }

  // Fielding points
  breakdown.catchPoints = catches * SCORING_RULES.catchTaken;
  breakdown.stumpingPoints = stumpings * SCORING_RULES.stumping;
  breakdown.runOutPoints = (runOutsDirect * SCORING_RULES.runOutDirect) + (runOutsAssist * SCORING_RULES.runOutAssist);

  const total = Object.values(breakdown).reduce((sum, v) => sum + v, 0);
  return { total, breakdown };
}

/**
 * Process points update for a match at a given over
 * Called every 2 overs with live match data
 */
async function processPointsUpdate(matchId, overNumber, playerPerformances) {
  try {
    const teams = await Team.find({ matchId, isLocked: true });

    for (const team of teams) {
      let teamPointsUpdate = 0;

      for (const teamPlayer of team.players) {
        const perf = playerPerformances.find(
          p => p.playerId?.toString() === teamPlayer.playerId?.toString()
        );
        if (!perf) continue;

        const { total, breakdown } = calculatePlayerPoints(perf);

        // Get previous cumulative for this player
        const lastPoint = await Points.findOne({
          matchId, playerId: teamPlayer.playerId, userId: team.userId
        }).sort({ overNumber: -1 });

        const previousCumulative = lastPoint?.cumulativePoints || 0;
        const pointsThisUpdate = total - previousCumulative;

        if (pointsThisUpdate !== 0) {
          await Points.create({
            matchId,
            playerId: teamPlayer.playerId,
            userId: team.userId,
            teamId: team._id,
            overNumber,
            pointsAwarded: pointsThisUpdate,
            cumulativePoints: total,
            breakdown
          });

          teamPointsUpdate += pointsThisUpdate;

          // Update player points in team
          teamPlayer.fantasyPoints = total;
        }
      }

      // Update team total
      team.totalPoints = team.players.reduce((sum, p) => sum + (p.fantasyPoints || 0), 0);
      await team.save();

      // Update user's total points
      await User.findByIdAndUpdate(team.userId, {
        $inc: { totalPoints: teamPointsUpdate, weeklyPoints: teamPointsUpdate }
      });
    }

    return true;
  } catch (error) {
    console.error('Points processing error:', error);
    return false;
  }
}

/**
 * Calculate match winner and apply 20% reward
 */
async function calculateMatchWinner(matchId, roomId) {
  try {
    const teams = await Team.find({ matchId, roomId, isLocked: true })
      .populate('userId', 'username totalPoints weeklyPoints wins losses');

    if (teams.length < 2) return null;

    // Sort by total points descending
    teams.sort((a, b) => b.totalPoints - a.totalPoints);

    const winner = teams[0];
    const loser = teams[1];

    if (winner.totalPoints > loser.totalPoints) {
      // Winner gets 20% of loser's points
      const reward = Math.floor(loser.totalPoints * 0.2);

      await User.findByIdAndUpdate(winner.userId._id, {
        $inc: { totalPoints: reward, weeklyPoints: reward, wins: 1 }
      });

      await User.findByIdAndUpdate(loser.userId._id, {
        $inc: { losses: 1 }
      });

      // Add to match history
      for (const team of teams) {
        await User.findByIdAndUpdate(team.userId._id, {
          $addToSet: { matchHistory: matchId, teamHistory: team._id }
        });
      }

      return {
        winnerId: winner.userId._id,
        winnerName: winner.userId.username,
        winnerPoints: winner.totalPoints,
        loserId: loser.userId._id,
        loserName: loser.userId.username,
        loserPoints: loser.totalPoints,
        reward
      };
    }

    return { tie: true, points: winner.totalPoints };
  } catch (error) {
    console.error('Winner calculation error:', error);
    return null;
  }
}

module.exports = {
  SCORING_RULES,
  calculatePlayerPoints,
  processPointsUpdate,
  calculateMatchWinner
};
