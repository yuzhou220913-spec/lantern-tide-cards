// Match controller: owns state and turn flow, drives rendering, animation and
// sound. Rules math lives in rules.js, the Keeper's choices in ai.js.
import { RULES, DIFFICULTIES, keeperName } from './config.js';
import { dealRound } from './deck.js';
import { powerOf, resolveTrick, brightReward } from './rules.js';
import { chooseKeeperPlay } from './ai.js';
import * as view from './render.js';
import { sfx, initAudio, startAmbience } from './audio.js';
import { burst, lanternRain, floater, shake, flyCard, stageCentre } from './effects.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const other = (who) => (who === 'player' ? 'keeper' : 'player');

export class LanternTide {
  constructor(rng) {
    this.rng = rng;
    this.token = 0; // bumped on restart so stale async turns die quietly
    this.bestStreak = Number(localStorage.getItem('lantern-tide-best') || 0);
    this.state = this.freshState('storm', 1, 0);
    this.dealInto(this.state);
    this.renderAll({ dealIn: true });
  }

  freshState(difficulty, level, keepersBeaten) {
    const diff = DIFFICULTIES[difficulty];
    const keeperLife = diff.keeperLife + Math.min(6, (level - 1) * 2);
    return {
      phase: 'title', difficulty, level, keepersBeaten,
      round: 1, trick: 1, leader: 'player',
      plays: { player: null, keeper: null }, trickWinner: null,
      streaks: { player: 0, keeper: 0 },
      stats: { tricksWon: 0, tricksLost: 0, bestStreak: 0 },
      kindleArmed: false,
      player: { hand: [], life: RULES.startLife, maxLife: RULES.startLife, oil: RULES.startOil, shield: 0 },
      keeper: { hand: [], life: keeperLife, maxLife: keeperLife, oil: diff.keeperOil, shield: 0 },
    };
  }

  dealInto(state) {
    const { player, keeper } = dealRound(this.rng);
    state.player.hand = player;
    state.keeper.hand = keeper;
  }

  // ---------- match flow ----------

  async startMatch(difficulty, level = 1, keepersBeaten = 0) {
    const token = ++this.token;
    initAudio(); startAmbience();
    this.state = this.freshState(difficulty, level, keepersBeaten);
    view.hideOverlay();
    await this.startRound(token, true);
  }

  async startRound(token, first = false) {
    const s = this.state;
    s.phase = 'dealing';
    s.trick = 1;
    s.plays = { player: null, keeper: null };
    s.trickWinner = null;
    s.kindleArmed = false;
    if (!first) {
      s.player.oil = Math.min(RULES.maxOil, s.player.oil + RULES.oilPerRound);
      s.keeper.oil = Math.min(RULES.maxOil, s.keeper.oil + RULES.oilPerRound);
    }
    // The loser of the last round (or the player, first time) leads.
    s.leader = first ? 'player' : s.nextLeader || 'player';
    this.dealInto(s);
    this.renderAll({ dealIn: true });
    view.setBanner(first
      ? `${keeperName(s.level)} — both hands open. You lead, first light +${RULES.firstLightBonus}.`
      : `Round ${s.round} — fresh hands, +${RULES.oilPerRound} oil each.`, '');
    for (let i = 0; i < 5; i++) { sfx.deal(); await sleep(85); if (token !== this.token) return; }
    await sleep(420);
    if (token !== this.token) return;
    await this.beginTrick(token);
  }

  async beginTrick(token) {
    const s = this.state;
    s.plays = { player: null, keeper: null };
    s.trickWinner = null;
    s.kindleArmed = false;
    this.renderAll();
    if (s.leader === 'keeper') {
      s.phase = 'animating';
      view.setBanner('The Keeper is reading your hand…');
      this.setHint('Watch the lead — then counter it.');
      await sleep(780);
      if (token !== this.token) return;
      await this.keeperPlays(token);
    } else {
      s.phase = 'awaitPlayer';
      view.setBanner(s.trick === 1 && s.round === 1
        ? 'Your lead. Hover a card to see its power.'
        : 'Your lead — set a trap the Keeper must answer.');
      this.setHint('Click a card or press 1–7. K kindles +3.');
      this.renderAll();
    }
  }

  async keeperPlays(token) {
    const s = this.state;
    const ledPlay = s.plays.player ? { ...s.plays.player, who: 'player' } : null;
    const choice = chooseKeeperPlay(
      { player: s.player, keeper: s.keeper, streaks: s.streaks, ledPlay },
      this.effectiveDifficulty(), this.rng);
    const index = s.keeper.hand.findIndex((c) => c.id === choice.card.id);
    const slotEl = view.els.keeperHand.children[index];
    if (choice.kindled) { s.keeper.oil -= RULES.kindleCost; sfx.kindle(); }
    s.keeper.hand.splice(index, 1);
    s.plays.keeper = { card: choice.card, kindled: choice.kindled };
    sfx.play();
    if (slotEl) await flyCard(slotEl, view.els.slotKeeper);
    if (token !== this.token) return;
    this.renderAll();
    if (s.plays.player) {
      await this.resolveCurrentTrick(token);
    } else {
      s.phase = 'awaitPlayer';
      const c = choice.card;
      view.setBanner(`Keeper leads ${c.bright ? '✦ ' : ''}${c.name}${choice.kindled ? ', kindled 🔥' : ''} — your answer?`);
      this.setHint('Hover to preview. A cheap counter keeps your giants.');
      this.renderAll();
    }
  }

  /** Player clicked / keyed a card in hand. */
  async playerPlays(index) {
    const s = this.state;
    if (s.phase !== 'awaitPlayer') return;
    const card = s.player.hand[index];
    if (!card) return;
    const token = this.token;
    initAudio(); startAmbience();
    s.phase = 'animating';
    const kindled = s.kindleArmed && s.player.oil >= RULES.kindleCost;
    if (kindled) { s.player.oil -= RULES.kindleCost; sfx.kindle(); }
    s.kindleArmed = false;
    const slotEl = view.els.playerHand.children[index];
    s.player.hand.splice(index, 1);
    s.plays.player = { card, kindled };
    sfx.play();
    if (slotEl) await flyCard(slotEl, view.els.slotPlayer);
    if (token !== this.token) return;
    this.renderAll();
    if (s.plays.keeper) {
      await this.resolveCurrentTrick(token);
    } else {
      view.setBanner(`You lead ${card.bright ? '✦ ' : ''}${card.name}${kindled ? ', kindled 🔥' : ''}.`);
      await sleep(620);
      if (token !== this.token) return;
      await this.keeperPlays(token);
    }
  }

  async resolveCurrentTrick(token) {
    const s = this.state;
    s.phase = 'animating';
    const leaderPlay = { ...s.plays[s.leader], who: s.leader };
    const followerPlay = { ...s.plays[other(s.leader)], who: other(s.leader) };
    const result = resolveTrick(leaderPlay, followerPlay, s.streaks);
    const powers = {
      [s.leader]: result.leaderPower.total,
      [other(s.leader)]: result.followerPower.total,
    };
    s.trickWinner = result.winner;
    this.renderAll({ powers });
    sfx.flip();
    await sleep(650);
    if (token !== this.token) return;

    // Apply outcome: streaks, damage through shield, oil, bright rewards.
    s.streaks[result.winner] = result.streakAfter;
    s.streaks[result.loser] = 0;
    if (result.winner === 'player') {
      s.stats.tricksWon++;
      s.stats.bestStreak = Math.max(s.stats.bestStreak, result.streakAfter);
    } else s.stats.tricksLost++;

    const loserState = s[result.loser];
    const blocked = Math.min(loserState.shield, result.damage);
    loserState.shield -= blocked;
    const dealt = result.damage - blocked;
    loserState.life -= dealt;
    loserState.oil = Math.min(RULES.maxOil, loserState.oil + RULES.oilOnLoss);

    const reward = brightReward(result.winnerPlay.card);
    if (reward) {
      const w = s[result.winner];
      if (reward.kind === 'heal') w.life = Math.min(w.maxLife, w.life + reward.amount);
      if (reward.kind === 'oil') w.oil = Math.min(RULES.maxOil, w.oil + reward.amount);
      if (reward.kind === 'shield') w.shield += reward.amount;
    }

    const mine = result.winner === 'player';
    const streakNote = result.streakBonus > 0 ? ` Streak ×${result.streakAfter} (+${result.streakBonus})!` : '';
    view.setBanner(mine
      ? `You take the trick ${powers.player}–${powers.keeper} · ${dealt} damage${blocked ? ` (${blocked} shielded)` : ''}.${streakNote}${reward ? ` ${reward.text}.` : ''}`
      : `Keeper takes it ${powers.keeper}–${powers.player} · you take ${dealt}${blocked ? ` (${blocked} shielded)` : ''}, +1 oil.${streakNote}${reward ? ` ${reward.text}.` : ''}`,
      mine ? 'good' : 'bad');
    this.renderAll({ powers });

    const loserSlot = result.loser === 'player' ? view.els.slotPlayer : view.els.slotKeeper;
    const at = stageCentre(loserSlot);
    if (dealt > 0) {
      floater(at.x, at.y - 60, `-${dealt}`, 'hurt');
      burst(at.x, at.y, { count: dealt >= 5 ? 42 : 24, colors: mine ? ['#ffd166', '#ff8c42', '#fff3d6'] : ['#ff9a7a', '#8b6fe8', '#5b3fc0'] });
      shake(dealt >= 5 ? 8 : 4);
      sfx.damage(dealt >= 5);
    }
    if (blocked > 0) { floater(at.x, at.y - 110, `🛡 blocked ${blocked}`, 'shield'); sfx.shield(); }
    if (reward) {
      const winnerSlot = result.winner === 'player' ? view.els.slotPlayer : view.els.slotKeeper;
      const wAt = stageCentre(winnerSlot);
      floater(wAt.x, wAt.y - 120, reward.text, reward.kind === 'heal' ? 'heal' : reward.kind);
      if (reward.kind === 'heal') sfx.heal();
    }
    if (mine) sfx.winTrick(result.streakAfter); else sfx.loseTrick();

    await sleep(1450);
    if (token !== this.token) return;

    if (s.keeper.life <= 0) return this.endMatch(true);
    if (s.player.life <= 0) return this.endMatch(false);

    s.leader = result.winner;
    if (s.player.hand.length === 0) {
      s.round++;
      s.nextLeader = result.loser;
      view.setBanner(`Round over — flames at ${Math.max(0, s.player.life)} vs ${Math.max(0, s.keeper.life)}. Dealing…`);
      await sleep(900);
      if (token !== this.token) return;
      return this.startRound(token);
    }
    s.trick++;
    await this.beginTrick(token);
  }

  endMatch(won) {
    const s = this.state;
    s.phase = 'matchEnd';
    if (won) {
      s.keepersBeaten++;
      this.bestStreak = Math.max(this.bestStreak, s.keepersBeaten);
      localStorage.setItem('lantern-tide-best', String(this.bestStreak));
      sfx.victory();
      lanternRain(110);
      burst(640, 330, { count: 70, speed: 5, life: 80, size: 4 });
    } else {
      sfx.defeat();
    }
    view.setBanner(won ? '🏮 The Keeper\'s flame is out!' : '🌑 Your flame is out…', won ? 'good' : 'bad');
    this.renderAll();
    setTimeout(() => {
      if (this.state !== s) return;
      view.showOverlay(view.endHTML(s, won));
      this.wireEndButtons(won);
    }, won ? 1150 : 800);
  }

  wireEndButtons(won) {
    const s = this.state;
    const next = document.getElementById('btn-next-keeper');
    if (next) next.addEventListener('click', () => this.startMatch(s.difficulty, s.level + 1, s.keepersBeaten));
    document.getElementById('btn-rematch').addEventListener('click', () =>
      this.startMatch(s.difficulty, s.level, won ? s.keepersBeaten - 1 : s.keepersBeaten));
    document.getElementById('btn-title').addEventListener('click', () => this.showTitle());
  }

  /** Higher keepers blunder less, whatever the chosen difficulty. */
  effectiveDifficulty() {
    const base = DIFFICULTIES[this.state.difficulty];
    return { ...base, blunder: Math.max(0, base.blunder - (this.state.level - 1) * 0.07), lookahead: base.lookahead || this.state.level >= 3 };
  }

  // ---------- interaction helpers ----------

  toggleKindle() {
    const s = this.state;
    if (s.phase !== 'awaitPlayer') return;
    if (!s.kindleArmed && s.player.oil < RULES.kindleCost) {
      view.setBanner(`Kindling costs ${RULES.kindleCost} oil — lose a trick to bank some.`, 'bad');
      return;
    }
    s.kindleArmed = !s.kindleArmed;
    if (s.kindleArmed) sfx.kindle(); else sfx.click();
    this.setHint(s.kindleArmed ? 'Kindled 🔥 — now pick the card to burn brighter.' : 'Click a card or press 1–7. K kindles +3.');
    this.renderAll();
  }

  /** Hover preview: exact outcome if the player answers/leads with this card. */
  previewFor(card) {
    const s = this.state;
    const play = { card, kindled: s.kindleArmed };
    if (s.plays.keeper) {
      const result = resolveTrick({ ...s.plays.keeper, who: 'keeper' }, { ...play, who: 'player' }, s.streaks);
      return result.winner === 'player'
        ? { kind: 'win', text: `✓ WIN · deal ${result.damage}` }
        : { kind: 'lose', text: `✗ LOSE · take ${result.damage} · +1 oil` };
    }
    return { kind: 'lead', text: `Power ${powerOf(play, null, true).total} with first light` };
  }

  showTitle() {
    this.token++;
    this.state = this.freshState(this.state.difficulty, 1, 0);
    this.dealInto(this.state);
    this.renderAll({ dealIn: true });
    view.setBanner('Both lanterns lit. Nothing hidden.');
    view.showOverlay(view.titleHTML(this.bestStreak));
    view.els.overlay.querySelectorAll('[data-difficulty]').forEach((btn) =>
      btn.addEventListener('click', () => this.startMatch(btn.dataset.difficulty)));
  }

  showHelp() {
    const wasTitle = this.state.phase === 'title';
    view.showOverlay(view.helpHTML());
    document.getElementById('btn-close-help').addEventListener('click', () => {
      if (wasTitle) this.showTitle(); else view.hideOverlay();
    });
  }

  /** Screenshot staging: install a prepared state verbatim, no turn flow. */
  loadShot(state, overlayKind) {
    this.token++;
    this.state = state;
    this.renderAll();
    if (overlayKind === 'win' || overlayKind === 'loss') {
      view.showOverlay(view.endHTML(state, overlayKind === 'win'));
      if (overlayKind === 'win') lanternRain(80);
    }
  }

  setHint(text) { view.els.hint.textContent = text; }

  renderAll({ dealIn = false, powers = {} } = {}) {
    const s = this.state;
    view.renderPanels(s);
    view.renderHand(view.els.keeperHand, s.keeper.hand, { dealIn });
    const playable = s.phase === 'awaitPlayer';
    view.renderHand(view.els.playerHand, s.player.hand, {
      playable, dealIn, kindleArmed: s.kindleArmed,
      previewFor: playable ? (card) => this.previewFor(card) : null,
      onPlay: (i) => this.playerPlays(i),
    });
    view.renderTrick(s, powers);
    view.renderStreak(s);
    const btn = view.els.kindleBtn;
    btn.classList.toggle('armed', s.kindleArmed);
    btn.disabled = !playable || (!s.kindleArmed && s.player.oil < RULES.kindleCost);
    btn.innerHTML = s.kindleArmed
      ? '<span class="kindle-flame">🔥</span> Kindled <b>+3</b><small>pick a card · K to cancel</small>'
      : `<span class="kindle-flame">🔥</span> Kindle <b>+3</b><small>cost ${RULES.kindleCost} oil · you have ${s.player.oil} · K</small>`;
  }
}
