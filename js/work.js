// Project pages (and the 404 page): the same light as the homepage behind the project's name, and one piece of glass that
// runs over the letters and settles as the full stop. Without js/sky.js the page stands still and complete.
import { sky, words, spring, clamp, lerp, ease } from './sky.js?v=0afa2add';
import { lens } from './lens.js?v=0afa2add';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const K = root.classList.contains('live') && sky(); if (K) live(K); else root.classList.remove('live');

function live({ S, V, seen, add, start }) {
  // -- the name: aurora rising from behind the pictures. A clear lens runs over the letters and settles after them as the full
  //    stop, a drop of orange glass. It never follows the pointer. (On the 404 page it comes to rest on the word .w)
  const amber = () => { const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'), q = g.createRadialGradient(108, 112, 4, 84, 84, 96); [[0, '#ffe2c2'], [.35, '#ffb46a'], [.72, '#ff8a3d'], [1, '#ff6a2e']].forEach(([k, v]) => q.addColorStop(k, v)); g.fillStyle = q; g.fillRect(0, 0, 160, 160); return c; }; let drop = null;
  const box = $('.ph') || $('.lost'), h1 = $('h1', box), T = words(h1), spot = $('.w', h1), foot = $('.pg'), x = spring(0, 95, 15), y = spring(0, 95, 15), a = spring(0, 40, 13), big = spring(1, 130, 19); let fs = 100, hx = 0, hy = 0, my0 = 0, ww = 0, dot = 0, born = 0, go = 0;
  add({
    restore() { drop = null; },
    layout(V) {
      T.layout(S); fs = parseFloat(getComputedStyle(h1).fontSize); const b = h1.getBoundingClientRect(), t = T.at;
      if (spot) { const q = spot.getBoundingClientRect(); ww = q.width; hx = q.left + q.width / 2 - b.left + fs * .05; hy = my0 = q.top + q.height / 2 - b.top + fs * .12; }
      else { const room = box.getBoundingClientRect().right - parseFloat(getComputedStyle(box).paddingRight) - b.left - t.end - fs * .05; dot = clamp(fs * .2, 18 * V.u, Math.max(room, fs * .17)); hx = t.end + fs * .05 + dot / 2; hy = t.base - dot / 2 + dot * .03; my0 = t.base - fs * .27; }
      if (!born) { x.set(-fs * .5); y.set(my0); }
    },
    frame(V, v) {
      const r = box.getBoundingClientRect(), g = foot ? foot.getBoundingClientRect().top + (V.small ? 84 : 128) * V.u : r.top + r.height * .9; if (g < -S.pad - 80 * V.u && !seen(r)) return; const b = h1.getBoundingClientRect(); v.quads.push(T.quad(1, b)); if (!born) born = V.now;
      v.curtains.push({ a: ease(clamp((V.now - born) / 1600)), x: V.W / 2, y: g, h: V.small ? 128 : 98, hw: V.W / V.l / 2 + 300, soft: 200, seed: 2 });
      if (b.bottom < -fs * .3) { go = 0; x.set(-fs * .5); y.set(my0); a.set(0); big.set(1); return; } go ||= V.now; const D = clamp(fs * .84, (V.small ? 84 : 132) * V.u, 236 * V.u), far = Math.abs(x.x - hx) > fs * .5;
      if (V.now - go > 420) { x.to = hx; y.to = far ? my0 : hy; a.to = 1; } big.to = far ? 1 : 0; x.step(V.dt); y.step(V.dt); a.step(V.dt); big.step(V.dt);
      const d = spot ? D : Math.max(8, lerp(dot, D, big.x)), s = clamp(Math.hypot(x.v, y.v) / (D * 14)), w = spot ? ww + fs * (V.small ? .7 : .8) : d, h = spot ? fs * (V.small ? 1.27 : 1.62) : d, z = spot ? fs * (V.small ? .25 : .31) : d * lerp(.27, .19, clamp(big.x)), Z = spot ? fs * lerp(V.small ? .14 : .19, V.small ? .2 : .25, clamp(Math.hypot(x.x - hx, y.x - hy) / (fs * .35))) : z * .82;
      const X = b.left + x.x, Y = b.top + y.x; let lx = -.62, ly = -.78; if (V.m.in) { const ex = V.m.x - X, ey = V.m.y - Y, e = Math.hypot(ex, ey) + 1, k = clamp((e - 30 * V.u) / (160 * V.u)) * .5; lx = lerp(lx, ex / e, k); ly = lerp(ly, ey / e, k); }
      if (!spot && big.x < .7) v.quads.push({ tex: drop ||= S.image(amber()), x: X - d / 2, y: Y - d / 2, w: d, h: d, clip: [X, Y, d - 1, d - 1, d / 2], a: clamp(a.x) * clamp(1 - big.x * 1.5) });
      v.glass.push({ x: X, y: Y, w: w * (1 + .16 * s), h: h * (1 - .1 * s), r: h, bezel: z, T: Z, K: .35, mag: 1.07, tint: 0, caus: Math.min(26 * V.u, z), causA: .32, bow: Math.min(Math.max(7, 11 * V.u), Math.max(2.4, d * .13)), a: clamp(a.x), light: [lx, ly] });
    }
  });

  // -- one line that says what the pictures do: once in a visit, for a few seconds, or until a picture has been opened
  const tip = $('.tip'), links = $$('.pi a'); let used = false;
  if (tip && foot) { const bend = () => lens(tip, { bezel: tip.offsetHeight * .34, bend: tip.offsetHeight * .3, blur: 1.2 }); document.fonts.ready.then(bend); addEventListener('resize', bend); let t0 = 0, on = false, told = false; try { told = !!sessionStorage.told; } catch {} links.forEach(l => l.addEventListener('click', () => { used = true; }));
    add({ frame(V) { if (told && !on) return; const r = foot.getBoundingClientRect(), near = r.top < V.H * .62 && r.bottom > V.H * .5; if (near && !t0) t0 = V.now; const show = near && V.now - t0 < (used ? 1600 : 4600); if (t0 && !show && !told) { told = true; try { sessionStorage.told = 1; } catch {} } if (show !== on) tip.classList.toggle('on', on = show); } }); }
  start();
}
