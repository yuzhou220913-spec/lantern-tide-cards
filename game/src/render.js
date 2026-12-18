// DOM rendering: cards, HUD panels, banner, overlays. Pure presentation —
// it reads state and emits HTML; the controller owns every state change.
import { RULES, SUITS, SUIT_ICONS, SUIT_ORDER, DIFFICULTIES, keeperName } from './config.js';

const $ = (id) => document.getElementById(id);
export const els = {
  stage: $('stage'), keeperPanel: $('keeper-panel'), playerPanel: $('player-panel'),
  matchPanel: $('match-panel'), keeperHand: $('keeper-hand'), playerHand: $('player-hand'),
  slotKeeper: $('slot-keeper'), slotPlayer: $('slot-player'), banner: $('banner'),
  streak: $('streak-flame'), overlay: $('overlay'), hint: $('hint'),
  kindleBtn: $('btn-kindle'), status: $('status'),
};

export function suitIcon(suit, cls = '') {
  return `<svg class="suit-icon ${cls}" viewBox="0 0 48 48" aria-hidden="true">${SUIT_ICONS[SUITS[suit].shape]}</svg>`;
}

/**
 * One card face. Big value + suit shape in the corner, a large emblem disc in
 * the middle, name and (for brights) the ability along the bottom — readable
 * from across the table and at thumbnail size.
 */
export function cardHTML(card, { kindled = false, power = null, keyHint = null } = {}) {
  const suit = SUITS[card.suit];
  return `
  <div class="card suit-${card.suit}${card.bright ? ' bright' : ''}${kindled ? ' kindled' : ''}"
       data-card-id="${card.id}" role="img"
       aria-label="${card.name}, value ${card.value}${card.bright ? `, ${suit.ability}` : ''}"
       style="--suit:${suit.color};--suit-deep:${suit.deep};--suit-soft:${suit.soft}">
    <div class="card-corner"><span class="card-value">${card.value}</span>${suitIcon(card.suit)}</div>
    <div class="card-corner flip"><span class="card-value">${card.value}</span>${suitIcon(card.suit)}</div>
    <div class="card-emblem">${suitIcon(card.suit, 'emblem-icon')}</div>
    <div class="card-name">${card.bright ? `✦ ${card.name}` : suit.name}</div>
    ${card.bright ? `<div class="card-ability">${suit.ability}</div>` : `<div class="card-ability faint">beats ${SUITS[suit.beats].name}</div>`}
    ${kindled ? '<div class="kindle-badge">🔥 +3</div>' : ''}
    ${power !== null ? `<div class="power-badge">${power}</div>` : ''}
    ${keyHint !== null ? `<div class="key-hint">${keyHint}</div>` : ''}
  </div>`;
}

function oilPips(oil) {
  let pips = '';
  for (let i = 0; i < RULES.maxOil; i++) {
    pips += `<span class="oil-pip${i < oil ? ' full' : ''}"></span>`;
  }
  return `<span class="oil" title="Oil: spend ${RULES.kindleCost} to kindle a card +${RULES.kindleBonus}">${pips}<b>${oil}</b></span>`;
}

function lifeBar(life, maxLife, shield) {
  const pct = Math.max(0, Math.min(100, (life / maxLife) * 100));
  return `<div class="life-row">
    <span class="flame">🏮</span>
    <div class="life-bar"><div class="life-fill" style="width:${pct}%"></div></div>
    <b class="life-num">${Math.max(0, life)}</b>
    ${shield > 0 ? `<span class="shield-badge" title="Shield blocks damage">🛡 ${shield}</span>` : ''}
  </div>`;
}

const keeperFace = `<svg class="keeper-face" viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="32" cy="32" r="30" fill="#1d2f52"/>
  <ellipse cx="32" cy="34" rx="17" ry="20" fill="#f7c873"/>
  <path d="M15 30q17-22 34 0l-3-14q-14-8-28 0Z" fill="#22365e"/>
  <circle cx="25" cy="33" r="2.6" fill="#22365e"/><circle cx="39" cy="33" r="2.6" fill="#22365e"/>
  <path d="M25 44q7 5 14 0" stroke="#22365e" stroke-width="2.6" fill="none" stroke-linecap="round"/>
  <path d="M32 6v6M26 9h12" stroke="#ffd166" stroke-width="3" stroke-linecap="round"/>
</svg>`;

export function renderPanels(state) {
  els.keeperPanel.innerHTML = `
    ${keeperFace}
    <div class="panel-body">
      <div class="panel-name">${keeperName(state.level)} <span class="level-tag">Lv ${state.level}</span></div>
      ${lifeBar(state.keeper.life, state.keeper.maxLife, state.keeper.shield)}
      ${oilPips(state.keeper.oil)}
    </div>`;
  els.playerPanel.innerHTML = `
    <div class="panel-body">
      <div class="panel-name">You <span class="level-tag">${DIFFICULTIES[state.difficulty].name}</span>
      ${state.keepersBeaten > 0 ? `<span class="beaten-tag">🏮 × ${state.keepersBeaten} beaten</span>` : ''}</div>
      ${lifeBar(state.player.life, state.player.maxLife, state.player.shield)}
      ${oilPips(state.player.oil)}
    </div>`;
  els.matchPanel.innerHTML = `
    <div class="match-round">Round ${state.round}</div>
    <div class="match-trick">Trick ${Math.min(state.trick, RULES.handSize)} / ${RULES.handSize}</div>
    <div class="wheel" title="Suit wheel">${SUIT_ORDER.map((s) =>
      `<span class="wheel-suit" style="color:${SUITS[s].color}">${suitIcon(s)}<small>${SUITS[s].name}</small></span>`).join('<span class="wheel-arrow">›</span>')}
      <span class="wheel-arrow">›</span><span class="wheel-suit" style="color:${SUITS.ember.color}">${suitIcon('ember')}</span>
    </div>`;
}

/** Render a hand; `playable` cards get hover lift + click handlers via callback. */
export function renderHand(container, hand, { playable = false, kindleArmed = false, previewFor = null, onPlay = null, dealIn = false } = {}) {
  container.innerHTML = hand.map((card, i) => {
    const tilt = (i - (hand.length - 1) / 2) * 2.2;
    const preview = previewFor ? previewFor(card) : null;
    return `<div class="hand-slot${playable ? ' playable' : ''}" data-index="${i}"
      style="--tilt:${tilt}deg;--deal-delay:${i * 70}ms"
      ${preview ? `data-preview="${preview.text}" data-preview-kind="${preview.kind}"` : ''}>
      ${cardHTML(card, { kindled: playable && kindleArmed, keyHint: playable ? i + 1 : null })}
    </div>`;
  }).join('');
  if (dealIn) container.classList.add('dealing'); else container.classList.remove('dealing');
  if (playable && onPlay) {
    container.querySelectorAll('.hand-slot').forEach((slot) => {
      slot.addEventListener('click', () => onPlay(Number(slot.dataset.index)));
    });
  }
}

export function renderTrick(state, powers = {}) {
  const renderSlot = (slot, play, who) => {
    slot.innerHTML = play
      ? cardHTML(play.card, { kindled: play.kindled, power: powers[who] ?? null })
      : `<span class="slot-label">${who === 'keeper' ? 'Keeper' : 'You'}</span>`;
    slot.classList.toggle('filled', Boolean(play));
    slot.classList.toggle('winner', state.trickWinner === who);
    slot.classList.toggle('loser', Boolean(state.trickWinner) && state.trickWinner !== who);
  };
  renderSlot(els.slotKeeper, state.plays.keeper, 'keeper');
  renderSlot(els.slotPlayer, state.plays.player, 'player');
}

export function setBanner(text, kind = '') {
  els.banner.textContent = text;
  els.banner.className = kind ? `show ${kind}` : 'show';
  els.status.textContent = text;
}

export function renderStreak(state) {
  const { player, keeper } = state.streaks;
  const best = Math.max(player, keeper);
  if (best >= 2) {
    els.streak.textContent = `🔥 ${player > keeper ? 'Your' : "Keeper's"} streak ×${best} — bonus damage!`;
    els.streak.className = `show ${player > keeper ? 'mine' : 'theirs'}`;
  } else {
    els.streak.className = 'hidden';
  }
}

// ---------- overlays ----------

export function showOverlay(html) {
  els.overlay.innerHTML = html;
  els.overlay.classList.remove('hidden');
}
export function hideOverlay() {
  els.overlay.classList.add('hidden');
  els.overlay.innerHTML = '';
}

export function titleHTML(bestStreak) {
  const wheel = SUIT_ORDER.map((s) =>
    `<span class="wheel-big" style="--suit:${SUITS[s].color}">${suitIcon(s)}<b>${SUITS[s].name}</b><small>${SUITS[s].blurb}</small></span>`
  ).join('<span class="wheel-arrow big">›</span>');
  return `<div class="sheet title-sheet">
    <div class="title-lanterns">🏮 🏮 🏮</div>
    <h1>Lantern Tide</h1>
    <p class="tagline">An open-hand card duel on the night water.<br>
    Both lanterns are lit — you see the Keeper's hand, the Keeper sees yours.<br>
    Out-read, out-counter, and douse their flame.</p>
    <div class="wheel-row">${wheel}<span class="wheel-arrow big">›</span>
      <span class="wheel-big" style="--suit:${SUITS.ember.color}">${suitIcon('ember')}<b>Ember</b></span></div>
    <ul class="title-rules">
      <li>🃏 Higher <b>power</b> wins the trick. Winning suit <b>+4</b>, leading <b>+2</b> first light.</li>
      <li>💥 Winner deals damage = power gap. Win tricks in a row for <b>streak bonus</b>.</li>
      <li>🔥 Spend <b>2 oil</b> to <b>Kindle</b> a card for <b>+3</b>. Losing a trick banks oil.</li>
      <li>✦ Bright cards (8–10) heal, shield, bank oil, or burn hotter.</li>
    </ul>
    <div class="difficulty-row">
      ${Object.values(DIFFICULTIES).map((d) => `
        <button class="diff-btn" data-difficulty="${d.id}">
          <b>${d.name}</b><small>${d.tagline}</small>
        </button>`).join('')}
    </div>
    ${bestStreak > 0 ? `<p class="best-streak">Best run: ${bestStreak} keeper${bestStreak === 1 ? '' : 's'} beaten 🏮</p>` : ''}
    <p class="controls-note">Mouse or keys 1–7 to play · K kindle · H help · M mute · R restart</p>
  </div>`;
}

export function helpHTML() {
  return `<div class="sheet help-sheet">
    <h2>How to play</h2>
    <ul class="title-rules">
      <li>Each round you both hold <b>${RULES.handSize} cards, face up</b>. The trick winner leads the next trick.</li>
      <li>Power = card value, <b>+${RULES.suitBonus}</b> if your suit beats theirs
        (Ember › Gale › Stone › Tide › Ember), <b>+${RULES.firstLightBonus}</b> for leading,
        <b>+${RULES.kindleBonus}</b> if kindled. Ties go to the leader.</li>
      <li>The winner deals <b>damage equal to the power gap</b> (1–${RULES.maxDamage}),
        plus up to <b>+${RULES.maxStreakBonus}</b> for a winning streak. First flame to 0 loses.</li>
      <li><b>Kindle:</b> press K or the Kindle button, then play a card — ${RULES.kindleCost} oil for +${RULES.kindleBonus} power.
        You gain ${RULES.oilOnLoss} oil whenever you lose a trick, so comebacks are always brewing.</li>
      <li><b>Bright cards (8–10):</b> Sunspill (Ember) +2 power · Moonwell (Tide) heals ${RULES.tideBrightHeal} on a win ·
        Tailwind (Gale) +${RULES.galeBrightOil} oil on a win · Bulwark (Stone) shield ${RULES.stoneBrightShield} on a win.</li>
      <li>Hover a card while answering the Keeper to preview the result. Don't overkill:
        a cheap counter that wins by 1 keeps your giants for later.</li>
      <li>Beat a keeper and the next one is stronger — how many lanterns can you douse?</li>
    </ul>
    <button class="big-btn" id="btn-close-help">Back to the water</button>
  </div>`;
}

export function endHTML(state, won) {
  const name = keeperName(state.level);
  return `<div class="sheet end-sheet ${won ? 'won' : 'lost'}">
    <div class="end-emoji">${won ? '🏮✨🏮' : '🌊💧🌊'}</div>
    <h2>${won ? 'The lanterns rise!' : 'Your flame gutters out'}</h2>
    <p class="tagline">${won
      ? `You doused the ${name}. The harbour lights a lantern in your honour.`
      : `The ${name} keeps the water tonight. Bank your oil and read the hand again.`}</p>
    <div class="end-stats">
      <span>Round <b>${state.round}</b></span>
      <span>Tricks won <b>${state.stats.tricksWon}</b> – <b>${state.stats.tricksLost}</b></span>
      <span>Keepers beaten <b>${state.keepersBeaten}</b></span>
      <span>Best streak <b>×${state.stats.bestStreak}</b></span>
    </div>
    <div class="end-buttons">
      ${won ? `<button class="big-btn" id="btn-next-keeper">Face ${keeperName(state.level + 1)} →</button>` : ''}
      <button class="big-btn ${won ? 'ghost' : ''}" id="btn-rematch">${won ? 'Rematch this keeper' : 'Try again'}</button>
      <button class="big-btn ghost" id="btn-title">Title screen</button>
    </div>
  </div>`;
}
