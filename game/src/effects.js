// Visual effects: spark particles on a canvas overlay, floating combat text,
// screen shake, and the card-flight animation from a hand to the table.
// All coordinates are in stage space (1280x800); the stage itself is CSS-scaled.

const canvas = () => document.getElementById('fx');
let sparks = [];
let rafId = null;

export function burst(x, y, { count = 26, colors = ['#ffd166', '#ff8c42', '#fff3d6'], speed = 3.2, gravity = 0.05, life = 55, size = 3 } = {}) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const v = (0.3 + Math.random() * 0.7) * speed;
    sparks.push({
      x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - 1.1,
      life: life * (0.6 + Math.random() * 0.7), age: 0,
      color: colors[i % colors.length], size: size * (0.6 + Math.random()),
      gravity,
    });
  }
  runLoop();
}

/** Rising lantern motes for the victory screen. */
export function lanternRain(count = 90) {
  for (let i = 0; i < count; i++) {
    sparks.push({
      x: Math.random() * 1280, y: 820 + Math.random() * 160,
      vx: (Math.random() - 0.5) * 0.5, vy: -(0.9 + Math.random() * 1.3),
      life: 340 + Math.random() * 220, age: -Math.random() * 160,
      color: ['#ffd166', '#ffb35c', '#ff8c42', '#ffe9b8'][i % 4],
      size: 3.5 + Math.random() * 4.5, gravity: -0.0015, glow: true,
    });
  }
  runLoop();
}

function runLoop() {
  if (rafId) return;
  const ctx = canvas().getContext('2d');
  const tick = () => {
    ctx.clearRect(0, 0, 1280, 800);
    sparks = sparks.filter((s) => s.age < s.life);
    for (const s of sparks) {
      s.age++;
      if (s.age < 0) continue;
      s.x += s.vx; s.y += s.vy; s.vy += s.gravity; s.vx *= 0.99;
      const fade = Math.min(1, (s.life - s.age) / 30, s.age / 12);
      ctx.globalAlpha = Math.max(0, fade);
      ctx.fillStyle = s.color;
      if (s.glow) { ctx.shadowColor = s.color; ctx.shadowBlur = 18; } else ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    rafId = sparks.length ? requestAnimationFrame(tick) : null;
    if (!rafId) ctx.clearRect(0, 0, 1280, 800);
  };
  rafId = requestAnimationFrame(tick);
}

/** Floating text ("-4", "+2 oil", "SHIELD") that rises and fades. */
export function floater(x, y, text, className = '') {
  const el = document.createElement('div');
  el.className = `floater ${className}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  document.getElementById('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1500);
}

export function shake(strength = 6) {
  const stage = document.getElementById('stage');
  stage.animate([
    { transform: 'translate(0,0)' },
    { transform: `translate(${-strength}px, ${strength * 0.4}px)` },
    { transform: `translate(${strength}px, ${-strength * 0.3}px)` },
    { transform: `translate(${-strength * 0.5}px, 0)` },
    { transform: 'translate(0,0)' },
  ], { duration: 320, easing: 'ease-out' });
}

/**
 * Fly a clone of `fromEl` to `toEl`'s box with a slight arc and settle snap.
 * Resolves when the flight lands; the caller then renders the real card.
 */
export function flyCard(fromEl, toEl, { duration = 380 } = {}) {
  return new Promise((resolve) => {
    const stage = document.getElementById('stage');
    const stageRect = stage.getBoundingClientRect();
    const scale = stageRect.width / 1280;
    const from = fromEl.getBoundingClientRect();
    const to = toEl.getBoundingClientRect();
    const clone = fromEl.cloneNode(true);
    clone.classList.add('flying-card');
    clone.style.left = `${(from.left - stageRect.left) / scale}px`;
    clone.style.top = `${(from.top - stageRect.top) / scale}px`;
    clone.style.width = `${from.width / scale}px`;
    clone.style.height = `${from.height / scale}px`;
    clone.style.transform = 'rotate(0deg)';
    stage.appendChild(clone);
    const dx = (to.left - from.left) / scale + (to.width - from.width) / scale / 2;
    const dy = (to.top - from.top) / scale + (to.height - from.height) / scale / 2;
    const grow = (to.width / from.width);
    const anim = clone.animate([
      { transform: 'translate(0,0) rotate(0deg) scale(1)' },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 46}px) rotate(${dx > 0 ? 5 : -5}deg) scale(${1 + (grow - 1) * 0.6})`, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(${grow})` },
    ], { duration, easing: 'cubic-bezier(.22,.9,.3,1.15)', fill: 'forwards' });
    anim.onfinish = () => { clone.remove(); resolve(); };
    setTimeout(() => { clone.remove(); resolve(); }, duration + 250); // safety net
  });
}

/** Centre of an element in stage coordinates, for bursts/floaters. */
export function stageCentre(el) {
  const stageRect = document.getElementById('stage').getBoundingClientRect();
  const scale = stageRect.width / 1280;
  const r = el.getBoundingClientRect();
  return {
    x: (r.left + r.width / 2 - stageRect.left) / scale,
    y: (r.top + r.height / 2 - stageRect.top) / scale,
  };
}
