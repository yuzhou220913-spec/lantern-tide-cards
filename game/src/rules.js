// Pure trick rules: power calculation and resolution. No state, no DOM —
// the controller, the AI and the hover preview all ask the same questions here.
import { RULES, SUITS } from './config.js';

/**
 * Effective power of a played card.
 * play = { card, kindled } ; foeCard may be null when leading.
 * Returns the total plus a breakdown so the UI can show its working.
 */
export function powerOf(play, foeCard, isLeader) {
  const { card } = play;
  const parts = [{ label: `${card.value}`, amount: card.value }];
  let total = card.value;
  if (foeCard && SUITS[card.suit].beats === foeCard.suit) {
    total += RULES.suitBonus;
    parts.push({ label: `${SUITS[card.suit].name} beats ${SUITS[foeCard.suit].name} +${RULES.suitBonus}`, amount: RULES.suitBonus });
  }
  if (isLeader) {
    total += RULES.firstLightBonus;
    parts.push({ label: `first light +${RULES.firstLightBonus}`, amount: RULES.firstLightBonus });
  }
  if (card.bright && card.suit === 'ember') {
    total += RULES.emberBrightBonus;
    parts.push({ label: `Sunspill +${RULES.emberBrightBonus}`, amount: RULES.emberBrightBonus });
  }
  if (play.kindled) {
    total += RULES.kindleBonus;
    parts.push({ label: `kindled +${RULES.kindleBonus}`, amount: RULES.kindleBonus });
  }
  return { total, parts };
}

/**
 * Resolve a completed trick.
 * leaderPlay / followerPlay = { who: 'player'|'keeper', card, kindled }
 * streak = winner's consecutive-trick streak BEFORE this trick (per side map).
 * Returns winner, powers, and the damage the loser takes before shield.
 */
export function resolveTrick(leaderPlay, followerPlay, streaks) {
  const leaderPower = powerOf(leaderPlay, followerPlay.card, true);
  const followerPower = powerOf(followerPlay, leaderPlay.card, false);
  // Ties go to the leader: first light holds the water.
  const leaderWins = leaderPower.total >= followerPower.total;
  const winner = leaderWins ? leaderPlay : followerPlay;
  const loser = leaderWins ? followerPlay : leaderPlay;
  const diff = Math.abs(leaderPower.total - followerPower.total);
  const streakAfter = (streaks[winner.who] || 0) + 1;
  const streakBonus = Math.min(RULES.maxStreakBonus, Math.max(0, streakAfter - 1));
  const damage = Math.min(RULES.maxDamage, Math.max(1, diff)) + streakBonus;
  return {
    winner: winner.who,
    loser: loser.who,
    winnerPlay: winner,
    leaderPower, followerPower,
    damage, streakAfter, streakBonus,
  };
}

/** What a bright card grants its owner for winning the trick (null if none). */
export function brightReward(card) {
  if (!card.bright) return null;
  switch (card.suit) {
    case 'tide': return { kind: 'heal', amount: RULES.tideBrightHeal, text: `Moonwell heals ${RULES.tideBrightHeal}` };
    case 'gale': return { kind: 'oil', amount: RULES.galeBrightOil, text: `Tailwind +${RULES.galeBrightOil} oil` };
    case 'stone': return { kind: 'shield', amount: RULES.stoneBrightShield, text: `Bulwark shield ${RULES.stoneBrightShield}` };
    default: return null; // Ember's reward is its +2 power, already counted.
  }
}
