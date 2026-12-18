// Deterministic screenshot staging (?shot=title|table|win|loss).
// Builds honest mid-match states with the real card factory so screenshots are
// unedited renders of the actual game UI — only the deal is choreographed.
import { makeCard } from './deck.js';

const hand = (...specs) => specs.map(([suit, value]) => makeCard(suit, value));

function baseState() {
  return {
    phase: 'shot', difficulty: 'storm', level: 2, keepersBeaten: 1,
    round: 2, trick: 2, leader: 'keeper',
    plays: { player: null, keeper: null }, trickWinner: null,
    streaks: { player: 2, keeper: 0 },
    stats: { tricksWon: 9, tricksLost: 6, bestStreak: 3 },
    kindleArmed: false,
    player: { hand: [], life: 14, maxLife: 20, oil: 4, shield: 0 },
    keeper: { hand: [], life: 11, maxLife: 22, oil: 3, shield: 3 },
  };
}

/** Mid-duel: Keeper has led a kindled Sunspill; player holds the Tide counter. */
export function tableShot() {
  const s = baseState();
  s.keeper.hand = hand(['gale', 9], ['stone', 10], ['tide', 6], ['ember', 4], ['gale', 2]);
  s.player.hand = hand(['tide', 10], ['ember', 7], ['gale', 8], ['stone', 5], ['tide', 3], ['ember', 2]);
  s.plays.keeper = { card: makeCard('ember', 9), kindled: true };
  s.phase = 'awaitPlayer'; // playable styling + previews, as in real play
  return {
    state: s,
    banner: 'Keeper leads ✦ Sunspill, kindled 🔥 — counter with Tide, or bank the oil?',
    hint: 'Hover to preview · K to kindle +3 · streak ×2 burning',
  };
}

export function winShot() {
  const s = baseState();
  s.phase = 'matchEnd';
  s.round = 3; s.trick = 5; s.keepersBeaten = 2;
  s.keeper.life = 0; s.player.life = 9;
  s.stats = { tricksWon: 14, tricksLost: 8, bestStreak: 4 };
  s.keeper.hand = hand(['gale', 3], ['stone', 6]);
  s.player.hand = hand(['tide', 8], ['ember', 5], ['gale', 4]);
  s.plays.player = { card: makeCard('tide', 10), kindled: true };
  s.plays.keeper = { card: makeCard('ember', 8), kindled: false };
  s.trickWinner = 'player';
  return { state: s, overlay: 'win', banner: "🏮 The Keeper's flame is out!" };
}

export function lossShot() {
  const s = baseState();
  s.phase = 'matchEnd';
  s.round = 3; s.trick = 6; s.keepersBeaten = 1;
  s.player.life = 0; s.keeper.life = 6;
  s.streaks = { player: 0, keeper: 3 };
  s.stats = { tricksWon: 11, tricksLost: 13, bestStreak: 3 };
  s.keeper.hand = hand(['ember', 10], ['tide', 4]);
  s.player.hand = hand(['stone', 2], ['gale', 5]);
  s.plays.keeper = { card: makeCard('gale', 10), kindled: true };
  s.plays.player = { card: makeCard('stone', 8), kindled: false };
  s.trickWinner = 'keeper';
  return { state: s, overlay: 'loss', banner: '🌑 Your flame is out…' };
}

export const SHOTS = { table: tableShot, win: winShot, loss: lossShot };
