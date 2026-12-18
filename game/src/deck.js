// Deck construction: 4 suits x values 1..10. A card is a plain object so the
// rules and AI modules can reason about it without any DOM knowledge.
import { RULES, SUITS, SUIT_ORDER } from './config.js';
import { shuffle } from './rng.js';

let nextId = 1;

export function makeCard(suit, value) {
  const bright = value >= RULES.brightAt;
  return {
    id: nextId++,
    suit,
    value,
    bright,
    name: bright ? SUITS[suit].brightName : `${SUITS[suit].name} ${value}`,
  };
}

export function buildDeck() {
  const deck = [];
  for (const suit of SUIT_ORDER) {
    for (let value = 1; value <= 10; value++) deck.push(makeCard(suit, value));
  }
  return deck;
}

/** Deal one round: fresh shuffled deck, `handSize` cards each, hands sorted for reading. */
export function dealRound(rng) {
  const deck = shuffle(rng, buildDeck());
  const sortHand = (hand) => hand.sort((a, b) =>
    SUIT_ORDER.indexOf(a.suit) - SUIT_ORDER.indexOf(b.suit) || a.value - b.value);
  return {
    player: sortHand(deck.slice(0, RULES.handSize)),
    keeper: sortHand(deck.slice(RULES.handSize, RULES.handSize * 2)),
  };
}
