// Boot: stage scaling, backdrop dressing, input wiring, screenshot staging.
import { STAGE } from './config.js';
import { makeRng } from './rng.js';
import { LanternTide } from './game.js';
import { SHOTS } from './shots.js';
import * as view from './render.js';
import { initAudio, setMuted, isMuted, sfx } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = params.has('seed') ? Number(params.get('seed')) : (Date.now() % 2147483647);
const rng = makeRng(seed);

// Fit the fixed 1280x800 stage into any desktop window, letterboxed.
function fitStage() {
  const scale = Math.min(innerWidth / STAGE.width, innerHeight / STAGE.height);
  view.els.stage.style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

// Backdrop: twinkling stars and swaying harbour lanterns (pure decoration).
(function dressBackdrop() {
  const stars = document.getElementById('stars');
  const starRng = makeRng(20261218);
  for (let i = 0; i < 110; i++) {
    const star = document.createElement('i');
    const size = 1 + starRng() * 2.4;
    star.style.cssText = `left:${starRng() * 1280}px;top:${starRng() * 330}px;` +
      `width:${size}px;height:${size}px;animation-delay:${starRng() * 3.4}s`;
    stars.appendChild(star);
  }
  const string = document.getElementById('lantern-string');
  const lampColors = ['#ffb35c', '#ff8c69', '#ffd166', '#ff7a9e', '#7ae0c3'];
  [70, 250, 430, 850, 1030, 1200].forEach((x, i) => {
    const lantern = document.createElement('div');
    lantern.className = 'hanging-lantern';
    lantern.style.left = `${x}px`;
    lantern.style.animationDelay = `${i * 0.7}s`;
    lantern.style.setProperty('--drop', `${26 + (i % 3) * 22}px`);
    lantern.style.setProperty('--lamp', lampColors[i % lampColors.length]);
    lantern.innerHTML = '<div class="lamp"></div>';
    string.appendChild(lantern);
  });
})();

const game = new LanternTide(rng);

// Screenshot staging: ?shot=title|table|win|loss renders a choreographed state.
const shot = params.get('shot');
if (shot && SHOTS[shot]) {
  const staged = SHOTS[shot]();
  game.loadShot(staged.state, staged.overlay);
  view.setBanner(staged.banner, shot === 'win' ? 'good' : shot === 'loss' ? 'bad' : '');
  if (staged.hint) game.setHint(staged.hint);
} else {
  game.showTitle(); // also covers ?shot=title
}

// ---------- input ----------
view.els.kindleBtn.addEventListener('click', () => { initAudio(); game.toggleKindle(); });
document.getElementById('btn-help').addEventListener('click', () => { initAudio(); sfx.click(); game.showHelp(); });
document.getElementById('btn-restart').addEventListener('click', () => {
  initAudio(); sfx.click();
  const s = game.state;
  if (s.phase !== 'title') game.startMatch(s.difficulty, s.level, s.keepersBeaten);
});
const muteBtn = document.getElementById('btn-mute');
muteBtn.addEventListener('click', () => {
  initAudio();
  muteBtn.textContent = setMuted(!isMuted()) ? '✕' : '♪';
});

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key >= '1' && key <= '7') { initAudio(); game.playerPlays(Number(key) - 1); }
  else if (key === 'k') { initAudio(); game.toggleKindle(); }
  else if (key === 'h') game.showHelp();
  else if (key === 'm') muteBtn.click();
  else if (key === 'r') document.getElementById('btn-restart').click();
  else if (key === 'escape' && game.state.phase !== 'title') view.hideOverlay();
});
