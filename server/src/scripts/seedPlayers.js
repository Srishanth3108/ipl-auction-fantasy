/**
 * Seed script to populate IPL 2026 players data
 * Usage: node src/scripts/seedPlayers.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Player = require('../models/Player');

const players = [
  // === BATSMEN ===
  { name: 'Virat Kohli', role: 'batsman', iplTeam: 'RCB', basePrice: 2, lastMatchStats: { runs: 73, strikeRate: 152, balls: 48, summary: '73(48) | SR 152' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Shubman Gill', role: 'batsman', iplTeam: 'GT', basePrice: 1.5, lastMatchStats: { runs: 56, strikeRate: 140, balls: 40, summary: '56(40) | SR 140' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Ruturaj Gaikwad', role: 'batsman', iplTeam: 'CSK', basePrice: 1.5, lastMatchStats: { runs: 44, strikeRate: 131, balls: 34, summary: '44(34) | SR 131' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Yashasvi Jaiswal', role: 'batsman', iplTeam: 'RR', basePrice: 1.5, lastMatchStats: { runs: 89, strikeRate: 168, balls: 53, summary: '89(53) | SR 168' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'KL Rahul', role: 'batsman', iplTeam: 'LSG', basePrice: 2, lastMatchStats: { runs: 61, strikeRate: 135, balls: 45, summary: '61(45) | SR 135' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Devon Conway', role: 'batsman', iplTeam: 'CSK', basePrice: 1, lastMatchStats: { runs: 45, strikeRate: 125, balls: 36, summary: '45(36) | SR 125' }, injuryStatus: 'fit', nationality: 'New Zealand' },
  { name: 'Faf du Plessis', role: 'batsman', iplTeam: 'RCB', basePrice: 1, lastMatchStats: { runs: 38, strikeRate: 119, balls: 32, summary: '38(32) | SR 119' }, injuryStatus: 'fit', nationality: 'South Africa' },
  { name: 'Sanju Samson', role: 'batsman', iplTeam: 'RR', basePrice: 1.5, lastMatchStats: { runs: 52, strikeRate: 148, balls: 35, summary: '52(35) | SR 148' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Abhishek Sharma', role: 'batsman', iplTeam: 'SRH', basePrice: 1, lastMatchStats: { runs: 75, strikeRate: 178, balls: 42, summary: '75(42) | SR 178' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Travis Head', role: 'batsman', iplTeam: 'SRH', basePrice: 1.5, lastMatchStats: { runs: 67, strikeRate: 162, balls: 41, summary: '67(41) | SR 162' }, injuryStatus: 'fit', nationality: 'Australia' },

  // === BOWLERS ===
  { name: 'Jasprit Bumrah', role: 'bowler', iplTeam: 'MI', basePrice: 2, lastMatchStats: { wickets: 3, economy: 6.5, overs: 4, summary: '3/26 | Econ 6.5' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Yuzvendra Chahal', role: 'bowler', iplTeam: 'RR', basePrice: 1, lastMatchStats: { wickets: 2, economy: 7.2, overs: 4, summary: '2/29 | Econ 7.2' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Rashid Khan', role: 'bowler', iplTeam: 'GT', basePrice: 2, lastMatchStats: { wickets: 2, economy: 5.8, overs: 4, summary: '2/23 | Econ 5.8' }, injuryStatus: 'fit', nationality: 'Afghanistan' },
  { name: 'Mohammed Shami', role: 'bowler', iplTeam: 'GT', basePrice: 1.5, lastMatchStats: { wickets: 4, economy: 8.0, overs: 4, summary: '4/32 | Econ 8.0' }, injuryStatus: 'doubtful', nationality: 'India' },
  { name: 'Trent Boult', role: 'bowler', iplTeam: 'RR', basePrice: 1.5, lastMatchStats: { wickets: 2, economy: 7.5, overs: 4, summary: '2/30 | Econ 7.5' }, injuryStatus: 'fit', nationality: 'New Zealand' },
  { name: 'Arshdeep Singh', role: 'bowler', iplTeam: 'PBKS', basePrice: 1, lastMatchStats: { wickets: 3, economy: 8.2, overs: 4, summary: '3/33 | Econ 8.2' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Kuldeep Yadav', role: 'bowler', iplTeam: 'DC', basePrice: 1, lastMatchStats: { wickets: 2, economy: 6.0, overs: 4, summary: '2/24 | Econ 6.0' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Harshal Patel', role: 'bowler', iplTeam: 'PBKS', basePrice: 1, lastMatchStats: { wickets: 1, economy: 9.0, overs: 4, summary: '1/36 | Econ 9.0' }, injuryStatus: 'fit', nationality: 'India' },

  // === ALL-ROUNDERS ===
  { name: 'Hardik Pandya', role: 'all-rounder', iplTeam: 'MI', basePrice: 2, lastMatchStats: { runs: 42, wickets: 1, strikeRate: 155, economy: 8.5, summary: '42(27) & 1/34' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Ravindra Jadeja', role: 'all-rounder', iplTeam: 'CSK', basePrice: 2, lastMatchStats: { runs: 35, wickets: 2, strikeRate: 145, economy: 6.5, summary: '35(24) & 2/26' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Andre Russell', role: 'all-rounder', iplTeam: 'KKR', basePrice: 2, lastMatchStats: { runs: 54, wickets: 1, strikeRate: 192, economy: 9.0, summary: '54(28) & 1/36' }, injuryStatus: 'fit', nationality: 'West Indies' },
  { name: 'Marcus Stoinis', role: 'all-rounder', iplTeam: 'LSG', basePrice: 1.5, lastMatchStats: { runs: 28, wickets: 1, strikeRate: 140, economy: 8.0, summary: '28(20) & 1/32' }, injuryStatus: 'fit', nationality: 'Australia' },
  { name: 'Axar Patel', role: 'all-rounder', iplTeam: 'DC', basePrice: 1, lastMatchStats: { runs: 22, wickets: 2, strikeRate: 129, economy: 6.8, summary: '22(17) & 2/27' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Sunil Narine', role: 'all-rounder', iplTeam: 'KKR', basePrice: 1.5, lastMatchStats: { runs: 48, wickets: 1, strikeRate: 185, economy: 5.5, summary: '48(26) & 1/22' }, injuryStatus: 'fit', nationality: 'West Indies' },

  // === WICKETKEEPERS ===
  { name: 'MS Dhoni', role: 'wicketkeeper', iplTeam: 'CSK', basePrice: 1, lastMatchStats: { runs: 18, catches: 2, summary: '18(10) | 2 catches' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Rishabh Pant', role: 'wicketkeeper', iplTeam: 'DC', basePrice: 2, lastMatchStats: { runs: 58, catches: 1, summary: '58(38) | 1 catch' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Ishan Kishan', role: 'wicketkeeper', iplTeam: 'MI', basePrice: 1.5, lastMatchStats: { runs: 34, catches: 2, summary: '34(25) | 2 catches' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Quinton de Kock', role: 'wicketkeeper', iplTeam: 'LSG', basePrice: 1, lastMatchStats: { runs: 45, catches: 1, summary: '45(30) | 1 catch' }, injuryStatus: 'fit', nationality: 'South Africa' },

  // === IMPACT PLAYERS ===
  { name: 'Rinku Singh', role: 'impact', iplTeam: 'KKR', basePrice: 0.5, isImpactPlayer: true, lastMatchStats: { runs: 42, strikeRate: 210, summary: '42(20) | Impact Player' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Dhruv Jurel', role: 'impact', iplTeam: 'RR', basePrice: 0.5, isImpactPlayer: true, lastMatchStats: { runs: 28, strikeRate: 155, summary: '28(18) | Impact Player' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Tilak Varma', role: 'impact', iplTeam: 'MI', basePrice: 0.5, isImpactPlayer: true, lastMatchStats: { runs: 35, strikeRate: 145, summary: '35(24) | Impact Player' }, injuryStatus: 'fit', nationality: 'India' },
  { name: 'Venkatesh Iyer', role: 'impact', iplTeam: 'KKR', basePrice: 0.5, isImpactPlayer: true, lastMatchStats: { runs: 50, strikeRate: 170, summary: '50(29) | Impact Player' }, injuryStatus: 'fit', nationality: 'India' },
];

const { connectDB, disconnectDB } = require('../config/db');

const seedPlayers = async () => {
  try {
    await connectDB();
    console.log('Connected to DB for seeding');

    await Player.deleteMany({});
    const result = await Player.insertMany(players.map(p => ({ ...p, season: '2026' })));
    console.log(`✅ ${result.length} players seeded successfully!`);

    await disconnectDB();
    process.exit(0);
  } catch (error) {
    console.error('Error seeding players:', error.message);
    process.exit(1);
  }
};

seedPlayers();
