// Lantern Tide — static configuration: suits, numbers, keepers, difficulties.
// Everything tunable lives here so the rules/AI/render modules stay declarative.

export const STAGE = { width: 1280, height: 800 };

export const RULES = {
  handSize: 7,          // cards each per round (= tricks per round)
  startLife: 20,        // lantern flame
  startOil: 2,          // kindle resource
  maxOil: 6,
  oilOnLoss: 1,         // losing a trick banks oil for a comeback
  oilPerRound: 1,
  kindleCost: 2,        // oil to boost one card
  kindleBonus: 3,       // power added by kindling
  suitBonus: 4,         // power when your suit beats theirs
  firstLightBonus: 2,   // power for the player who leads the trick
  brightAt: 8,          // values >= this are "bright" lantern cards with an ability
  emberBrightBonus: 2,  // extra power on bright Ember
  tideBrightHeal: 2,    // life regained when bright Tide wins a trick
  galeBrightOil: 2,     // oil gained when bright Gale wins a trick
  stoneBrightShield: 3, // damage blocked by the shield bright Stone grants
  maxDamage: 6,         // cap on power-difference damage before streak bonus
  maxStreakBonus: 3,    // extra damage from a winning streak
};

// The counter wheel: Ember > Gale > Stone > Tide > Ember.
// Each suit is distinguished by colour AND shape so it reads at thumbnail size.
export const SUITS = {
  ember: {
    id: 'ember', name: 'Ember', beats: 'gale', color: '#ff5a2e', deep: '#b32d0e',
    soft: '#ffe3d3', shape: 'flame', brightName: 'Sunspill',
    ability: '+2 power', blurb: 'Ember burns Gale',
  },
  gale: {
    id: 'gale', name: 'Gale', beats: 'stone', color: '#0fb5a3', deep: '#067a6e',
    soft: '#d2f4ee', shape: 'swirl', brightName: 'Tailwind',
    ability: 'win: +2 oil', blurb: 'Gale wears Stone',
  },
  stone: {
    id: 'stone', name: 'Stone', beats: 'tide', color: '#8b6fe8', deep: '#5b3fc0',
    soft: '#e6defc', shape: 'hexagon', brightName: 'Bulwark',
    ability: 'win: shield 3', blurb: 'Stone dams Tide',
  },
  tide: {
    id: 'tide', name: 'Tide', beats: 'ember', color: '#2e7bff', deep: '#1750b8',
    soft: '#d8e8ff', shape: 'wave', brightName: 'Moonwell',
    ability: 'win: heal 2', blurb: 'Tide douses Ember',
  },
};
export const SUIT_ORDER = ['ember', 'gale', 'stone', 'tide'];

// Inline SVG emblems (no external art). viewBox 0 0 48 48, filled with currentColor.
export const SUIT_ICONS = {
  flame: '<path d="M24 3c3 8-6 12-6 19a8 8 0 0 0 16 0c0-4-2-6-4-9 5 2 8 7 8 13a14 14 0 1 1-28 0C10 15 20 10 24 3z"/>',
  swirl: '<path d="M24 5a19 19 0 1 1-13 32l4-5a13 13 0 1 0 9-21v7l11-9-9-11v7zM24 19a5 5 0 1 1 0 10 5 5 0 0 1 0-10z"/>',
  hexagon: '<path d="M24 3 42 14v20L24 45 6 34V14Z M24 13 34 19v10L24 35 14 29V19Z" fill-rule="evenodd"/>',
  wave: '<path d="M4 16c6-7 12-7 18 0s12 7 22 0v7c-10 7-16 7-22 0s-12-7-18 0Z M4 30c6-7 12-7 18 0s12 7 22 0v7c-10 7-16 7-22 0s-12-7-18 0Z"/>',
};

export const DIFFICULTIES = {
  calm:    { id: 'calm',    name: 'Calm',    tagline: 'A gentle first keeper',   blunder: 0.38, lookahead: false, keeperLife: 18, keeperOil: 2 },
  storm:   { id: 'storm',   name: 'Storm',   tagline: 'The keeper reads you',    blunder: 0.12, lookahead: true,  keeperLife: 20, keeperOil: 2 },
  tempest: { id: 'tempest', name: 'Tempest', tagline: 'No mercy on the water',   blunder: 0.0,  lookahead: true,  keeperLife: 22, keeperOil: 3 },
};

// Endless ladder: beat a keeper, face the next, flame refilled, streak kept.
export const KEEPERS = [
  'Keeper of First Light', 'Keeper of the Low Tide', 'Keeper of Gulls',
  'Keeper of the Ninth Bell', 'Keeper of Deep Water', 'Keeper of the Storm Glass',
  'Keeper of Embers', 'Keeper of the Last Lantern',
];
export const keeperName = (level) => KEEPERS[Math.min(level - 1, KEEPERS.length - 1)];
