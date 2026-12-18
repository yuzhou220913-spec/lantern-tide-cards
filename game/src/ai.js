// The Keeper's brain. Both hands are open, so the Keeper plays like a chess
// opponent: when following it finds the cheapest winning reply (or the least
// painful loss); when leading, higher difficulties look one full trick ahead
// and pick the lead whose best enemy reply still hurts least. `blunder` is the
// chance it plays a careless card instead — that is what difficulty scales.
import { RULES } from './config.js';
import { powerOf, resolveTrick, brightReward } from './rules.js';
import { pick } from './rng.js';

const other = (who) => (who === 'player' ? 'keeper' : 'player');

/** Every legal play from a hand: each card, plain and (if affordable) kindled. */
function legalPlays(hand, oil) {
  const plays = hand.map((card) => ({ card, kindled: false }));
  if (oil >= RULES.kindleCost) {
    for (const card of hand) plays.push({ card, kindled: true });
  }
  return plays;
}

/**
 * Score a trick outcome from `me`'s point of view. Damage is king; after that
 * we price the card spent (keep brights and high counters), oil burned/gained,
 * bright rewards, and streaks. Lethal damage dominates everything.
 */
function outcomeScore(result, myPlay, foePlay, state, me) {
  const foe = other(me);
  let score = 0;
  if (result.winner === me) {
    const lethal = result.damage >= state[foe].life + state[foe].shield;
    score += lethal ? 1000 : result.damage * 10;
    const reward = brightReward(myPlay.card);
    if (reward) score += reward.amount * 4;
    score += result.streakBonus * 3;
  } else {
    const lethal = result.damage >= state[me].life + state[me].shield;
    score -= lethal ? 1000 : result.damage * 10;
    score += RULES.oilOnLoss * 2; // losing banks oil
    const reward = brightReward(foePlay.card);
    if (reward) score -= reward.amount * 4;
  }
  score -= myPlay.card.value * 0.55;              // prefer spending cheap cards
  if (myPlay.card.bright) score -= 2.2;           // brights are precious
  if (myPlay.kindled) score -= RULES.kindleCost * 1.6;
  return score;
}

/** Best reply `who` can make to a lead, judged from who's own perspective. */
function bestReply(state, who, leaderPlay) {
  let best = null;
  for (const play of legalPlays(state[who].hand, state[who].oil)) {
    const mine = { ...play, who };
    const result = resolveTrick(leaderPlay, mine, state.streaks);
    const score = outcomeScore(result, mine, leaderPlay, state, who);
    if (!best || score > best.score) best = { play, score, result };
  }
  return best;
}

/**
 * Choose the Keeper's play.
 * state: { player:{hand,life,oil,shield}, keeper:{...}, streaks, leader, ledPlay }
 * Returns { card, kindled }.
 */
export function chooseKeeperPlay(state, difficulty, rng) {
  const me = 'keeper';
  const hand = state.keeper.hand;
  if (hand.length === 1) {
    // Last card: kindle only if it flips the trick or makes it lethal.
    const plain = { card: hand[0], kindled: false };
    if (state.ledPlay && state.keeper.oil >= RULES.kindleCost) {
      const led = state.ledPlay;
      const winsPlain = resolveTrick(led, { ...plain, who: me }, state.streaks).winner === me;
      const kindled = { card: hand[0], kindled: true };
      const winsKindled = resolveTrick(led, { ...kindled, who: me }, state.streaks).winner === me;
      if (!winsPlain && winsKindled) return kindled;
    }
    return plain;
  }

  if (rng() < difficulty.blunder) {
    // Careless: a middling card, never kindled, bright only if nothing else.
    const plain = hand.filter((c) => !c.bright);
    return { card: pick(rng, plain.length ? plain : hand), kindled: false };
  }

  if (state.ledPlay) {
    // Following: cheapest sufficient answer, exact arithmetic.
    return bestReply(state, me, state.ledPlay).play;
  }

  // Leading.
  const candidates = legalPlays(hand, state.keeper.oil);
  let best = null;
  for (const play of candidates) {
    const mine = { ...play, who: me };
    let score;
    if (difficulty.lookahead) {
      // Assume the player replies optimally; value the lead by that outcome,
      // plus a small lure bonus for leading a suit the player cannot counter.
      const reply = bestReply(state, 'player', mine);
      const result = resolveTrick(mine, { ...reply.play, who: 'player' }, state.streaks);
      score = outcomeScore(result, mine, reply.play, state, me);
      const playerCanCounter = state.player.hand.some(
        (c) => powerOf({ card: c, kindled: false }, play.card, false).total >=
               powerOf(mine, c, true).total);
      if (!playerCanCounter) score += 6;
    } else {
      // Calm keeper leads low and hopes.
      score = -play.card.value + (play.kindled ? -50 : 0) + rng() * 4;
    }
    if (!best || score > best.score) best = { play, score };
  }
  return best.play;
}
