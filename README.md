# Lantern Tide

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/yuzhou220913-spec/lantern-tide-cards/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/yuzhou220913-spec/lantern-tide-cards/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An open-hand card duel on the night water. Both lanterns are lit: you see the
Keeper's hand, the Keeper sees yours, and every trick is a small chess problem —
counter cheaply, bait the bright cards out, kindle at exactly the wrong moment
for them, and douse their flame before they douse yours.

![The table mid-duel](screenshots/2-table.jpg)

## How to play

- Each round you both hold **7 cards, face up**. The trick winner leads the next
  trick; the loser of a round leads the next round.
- **Power** = card value, **+4** if your suit beats theirs
  (Ember › Gale › Stone › Tide › Ember), **+2** "first light" for leading the
  trick, **+3** if the card is kindled. Ties go to the leader.
- The trick winner deals **damage equal to the power gap** (1–6), plus up to
  **+3 streak bonus** for winning tricks in a row. First flame (20 life) to
  zero loses the match. Overkilling wastes giants — winning by 1 is an art.
- **Kindle:** spend **2 oil** to give one card **+3 power** (button or `K`, then
  pick the card). Losing a trick banks 1 oil, so a comeback is always brewing.
- **Bright cards (8–10)** carry abilities: Sunspill (Ember) burns +2 power,
  Moonwell (Tide) heals 2 on a win, Tailwind (Gale) banks 2 oil on a win,
  Bulwark (Stone) raises a 3-point shield on a win.
- Hover any card while answering the Keeper to preview the exact result.
- Three difficulties (Calm / Storm / Tempest), and an endless ladder: beat a
  keeper and the next is stronger, your flame refilled, your streak kept.

Controls: mouse, or keys `1`–`7` to play, `K` kindle, `H` help, `M` mute,
`R` restart.

The Keeper is a real opponent, not a dice roll: it answers with the cheapest
sufficient counter, prices brights/oil/streaks/lethal, and on higher
difficulties looks a full trick ahead before leading. Difficulty scales how
often it blunders.

## Run it

Static files, no build step, no network. Either open `game/index.html` through
any static server, or use the bundled one:

```sh
node serve.ts          # http://localhost:8080
```

Add `?seed=123` for a reproducible deal, or `?shot=title|table|win|loss` to
render the choreographed screenshot states.

## Layout

```
game/
  index.html        page shell: backdrop, HUD, table, hands, overlays
  css/table.css     night-harbour scene, cards, animations
  src/
    config.js       suits, numbers, keepers, difficulties
    rng.js          seeded PRNG + shuffle
    deck.js         card factory, dealing
    rules.js        pure power/trick resolution
    ai.js           the Keeper's brain (counter search + lookahead)
    game.js         match controller and turn flow
    render.js       DOM rendering: cards, panels, overlays
    effects.js      sparks, lantern rain, floating text, card flight
    audio.js        synthesized WebAudio sound (no audio files)
    shots.js        deterministic screenshot staging
    main.js         boot, stage scaling, input wiring
main.ts / serve.ts / vendor/   make.fun kit harness (unchanged)
screenshots/                   title, table, win, loss
```

All art is CSS/SVG drawn in code and all sound is synthesized — the game loads
nothing from the network.
