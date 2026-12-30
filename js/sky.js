// Runs the light on a page. It keeps the canvas glued to the page while it scrolls (or to the window while a section is
// held), lets the pointer or a finger brush the aurora, and draws every element marked data-glass as a piece of glass.
// A page adds its own scenes with add(part); a part's frame(view, scene) puts what it wants drawn into the scene. Its before(view) runs
// ahead of everything that is measured: a part that moves the page does it there, or the light and the glass would be a frame behind.
import { createLight, LIGHTDIR } from './light.js?v=6caf58ad';

const $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, SMALL = '(max-width: 1023px), (max-aspect-ratio: 1/1)';
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, k) => a + (b - a) * k, seg = (t, a, b) => clamp((t - a) / (b - a)), ease = x => x * x * (3 - 2 * x), out = x => 1 - (1 - x) ** 3, mod = (a, n) => ((a % n) + n) % n;
// a value on a spring: soft enough to look liquid
export const spring = (x = 0, k = 170, c = 20) => ({ x, v: 0, to: x, step(dt) { for (let n = Math.ceil(dt / .012), d = dt / n; n-- > 0;) { this.v += (k * (this.to - this.x) - c * this.v) * d; this.x += this.v * d; } return this.x; }, set(v) { this.x = this.to = v; this.v = 0; } });

// how each kind of glass is cut: bezel, how far light bends (both in shares of the shape's height), white in the body, width of the rainbow
const CUT = { btn: { b: .34, T: .30, tint: .16, bow: 7 }, plate: { b: .20, T: .16, tint: .10, bow: 10, max: 30 }, card: { b: .16, T: .15, tint: .02, bow: 11, max: 34, shade: .74 } };

export function sky(opts = {}) {
  const S = createLight({ canvas: window.__cv || document.createElement('canvas'), ...opts }); if (!S) return null;
  const box = document.createElement('div'); box.className = 'sky'; box.setAttribute('aria-hidden', 'true'); box.append(S.canvas); document.body.prepend(box); let shown = false; const show = on => { shown = on; S.canvas.style.visibility = on ? '' : 'hidden'; root.classList.toggle('is-lost', !on); }; show(false); // out of sight until it holds a picture (an undrawn canvas is black), and whenever the graphics card drops it
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;width:calc(100 * var(--u));height:100lvh'; document.body.append(probe);
  const night = document.querySelector('.night'), V = { W: 1, H: 1, u: 1, l: 1, y: 0, t: 0, dt: .016, now: 0, small: false, m: { x: -1e4, y: -1e4, in: false, down: false } }, parts = [], glass = new Map(); let glows = [], raf = 0, prev = 0, clock = 11, ly = 0, n = 0, dirty = true, dpr = 0;

  function collect() {
    for (const el of $$('[data-glass]')) if (!glass.has(el)) {
      const g = { el, k: spring(0, 210, 17), press: spring(0, 420, 21), lx: LIGHTDIR[0], ly: LIGHTDIR[1], on: false }; glass.set(el, g);
      el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') g.k.to = 1; }); el.addEventListener('pointerleave', () => { g.k.to = 0; g.press.to = 0; }); el.addEventListener('pointerdown', () => { g.press.to = 1; }); for (const e of ['pointerup', 'pointercancel']) el.addEventListener(e, () => { g.press.to = 0; });
    }
    glows = $$('[data-glow]').flatMap(el => el.dataset.glow.split(';').map(s => { const [x, y, r, a] = s.trim().split(/\s+/).map(Number); return { el, x: x / 100, y: y / 100, r, a }; }));
  }
  // the canvas reaches a fifth of the window beyond it, above and below: so far the page moves between two pictures in a hard flick or when a key scrolls it, and until the next picture is drawn that reserve is what comes into view
  function measure() {
    dpr = devicePixelRatio; const r = probe.getBoundingClientRect(); V.W = root.clientWidth; V.H = Math.max(innerHeight, Math.round(r.height)); V.u = r.width / 100; V.small = matchMedia(SMALL).matches; V.l = V.u * (V.small ? .62 : 1); S.size(V.W, V.H, V.l, Math.max(200, Math.round(V.H * .2))); if (night) root.style.setProperty('--night', Math.max(0, night.offsetHeight - 220) + 'px'); collect(); parts.forEach(p => p.layout?.(V, S)); dirty = true; cancelAnimationFrame(raf); prev = performance.now(); frame(prev); // drawn at once, so a page opened in a background tab is ready too
  }
  const seen = r => r.bottom > -S.pad && r.top < V.H + S.pad && r.width > 0;

  function frame(now) {
    if (dpr !== devicePixelRatio) return measure(); // the window was moved to a sharper or a softer screen
    raf = document.hidden ? 0 : requestAnimationFrame(frame); const raw = Math.max(0, now - prev) / 1000, dt = Math.min(.05, raw); prev = now; clock += dt; n++; V.t = clock; V.dt = dt; V.now = now; for (const p of parts) p.before?.(V); V.y = scrollY;
    const dy = V.y - ly, tune = S.tune(Math.min(.25, raw), dy); if (tune > 1) dirty = true; ly = V.y; if (dy) S.wind(clamp(dy, -60, 60) * .05); S.step(dt);
    const v = { t: clock, curtains: [], glows: [], quads: [], glass: [], night: null, fog: null, cards: null, blur: null, held: false };
    for (const p of parts) p.frame?.(V, v, S);
    // the dark end of the page: the same light, in its real colours
    if (night) { const r = night.getBoundingClientRect(), d = r.top < V.H + S.pad; if (d) { v.night = { y: r.top, r: 0 }; const c = night.querySelector('.foot__cards').getBoundingClientRect(); v.curtains.push({ a: 1, x: V.W / 2, y: c.top + c.height * (V.small ? .62 : .74), h: V.small ? 210 : 176, hw: V.W / V.l / 2 + 300, soft: 200, seed: 6 }); } }
    for (const g of glows) { const r = g.el.getBoundingClientRect(), x = r.left + r.width * g.x, y = r.top + r.height * g.y, R = g.r * V.l * 1.7; if (y + R > -S.pad && y - R < V.H + S.pad) v.glows.push([x, y, g.r, g.a * clamp(Math.min(r.bottom, V.H - r.top) / 300)]); } // it comes and goes with its own section
    for (const g of glass.values()) {
      const r = g.el.getBoundingClientRect(); if (!seen(r)) continue; const c = CUT[g.el.dataset.glass] || CUT.btn, h = Math.min(r.height, r.width), k = g.k.step(dt), q = g.press.step(dt), x = r.left + r.width / 2, y = r.top + r.height / 2;
      let lx = LIGHTDIR[0], lz = LIGHTDIR[1]; if (V.m.in) { const dx = V.m.x - x, dz = V.m.y - y, d = Math.hypot(dx, dz) + 1, w = clamp(1.25 - d / (420 * V.u)); lx = lerp(lx, dx / d, w); lz = lerp(lz, dz / d, w); } const s = 1 - Math.exp(-dt * 9); g.lx += (lx - g.lx) * s; g.ly += (lz - g.ly) * s;
      const b = Math.min(c.b * h, (c.max || 40) * V.u); v.glass.push({ x, y, w: r.width * (1 + .035 * k - .03 * q) + 3 * k, h: r.height * (1 + .05 * k - .06 * q), r: parseFloat(getComputedStyle(g.el).borderTopLeftRadius) || h / 2, bezel: b, T: Math.min(c.T * h, 34 * V.u), K: .34, tint: c.tint, shade: c.shade || (g.el.closest('[data-night]') ? .3 : 0), bow: Math.max(6, c.bow * V.u), rim: 1 + .25 * k, light: [g.lx, g.ly], dark: g.el.closest('[data-night]') ? 1 : 0, a: 1 });
    }
    // a page at rest with nothing but a faint glow needs half the frames
    if (!dirty && !dy && !S.awake && !v.glass.length && !v.curtains.length && !v.quads.length && !v.cards && n & 1) return;
    if (tune === 1 && !dirty && shown) return;
    dirty = false; if (box.classList.contains('is-held') !== v.held) box.classList.toggle('is-held', v.held); S.canvas.style.transform = v.held ? `translate3d(0,${-S.pad}px,0)` : `translate3d(0,${V.y - S.pad}px,0)`; S.draw(v); if (!shown && !S.lost) show(true);
  }
  const kick = () => { if (!raf && !document.hidden) { prev = performance.now(); raf = requestAnimationFrame(frame); } };

  // brushing the light: a mouse always, a finger even while it scrolls the page
  let px, py; addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const x = V.m.x = e.clientX, y = V.m.y = e.clientY; if (px != null && V.m.in) S.push(x, y, clamp(x - px, -70, 70), clamp(y - py, -70, 70)); px = x; py = y; V.m.in = true; }, { passive: true });
  root.addEventListener('pointerleave', () => { V.m.in = false; }); let tx, ty; addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchmove', e => { const p = e.touches[0]; S.push(p.clientX, p.clientY, clamp((p.clientX - tx) * 1.1, -70, 70), clamp((p.clientY - ty) * .6, -50, 50), 230); tx = p.clientX; ty = p.clientY; }, { passive: true });
  // two fingers sliding sideways on a touchpad brush it as well (over the open wall of ads they turn the wall instead)
  addEventListener('wheel', e => { if (e.ctrlKey || e.defaultPrevented || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; S.push(e.clientX, e.clientY, clamp(-e.deltaX * 1.1, -70, 70), 0, 230); }, { passive: true });
  // and a click or a tap on it, wherever there is light
  let t0 = 0, ax = 0, ay = 0; addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { if (!e.button) S.touch(e.clientX, e.clientY); } else if (e.isPrimary) { t0 = performance.now(); ax = e.clientX; ay = e.clientY; } }, { passive: true });
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse' && e.isPrimary && performance.now() - t0 < 420 && Math.hypot(e.clientX - ax, e.clientY - ay) < 12) S.touch(e.clientX, e.clientY, 190); }, { passive: true });

  // on paper the page is its still version: complete, and nothing in it is held
  let was = 0; addEventListener('beforeprint', () => { was = scrollY; root.classList.remove('live'); }); addEventListener('afterprint', () => { root.classList.add('live'); measure(); scrollTo({ top: was, behavior: 'instant' }); });
  let gone = 0; S.onlost = () => { show(false); clearTimeout(gone); gone = setTimeout(() => root.classList.add('is-gone'), 3000); }; /* some browsers never give it back: css/home.css then shows the ads as a still sheet */ S.onrestore = () => { clearTimeout(gone); root.classList.remove('is-gone'); parts.forEach(p => p.restore?.(V, S)); measure(); }; document.addEventListener('visibilitychange', kick);
  // every height follows the window. In a new window size (full screen, zoom, a tablet turned round) the reader stays where they were reading, in a held section at the same share of its way
  const secs = $$('main > *, .night').flatMap(el => el.querySelector(':scope > .sc') ? [...el.children] : [el]); let at = null, iw = innerWidth, ih = innerHeight;
  addEventListener('scroll', () => { if (innerWidth !== iw || innerHeight !== ih) return; at = null; if (scrollY < 4) return; const m = ih / 2; for (const el of secs) { const r = el.getBoundingClientRect(); if (r.top <= m && r.bottom > m) { const h = el.matches('.live .sc'); at = [el, h, h ? -r.top / (r.height - ih) : (m - r.top) / r.height]; return; } } }, { passive: true });
  const stay = () => { if (!at) return; const [el, h, k] = at, on = el.querySelector('.film.is-on video'), film = on && !on.paused && on.parentElement, r = (film || el).getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (film ? (r.height - innerHeight - document.querySelector('.nav').getBoundingClientRect().bottom) / 2 /* the film is playing: all of it stays in view */ : h ? k * (r.height - innerHeight) : k * r.height - innerHeight / 2), behavior: 'instant' }); };
  // (an address bar that slides away leaves 100svh as it is, and then nothing has to be done. Browsers inside other apps and the tab bar of an iPad do change it)
  const sv = document.createElement('div'); sv.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;width:1px;height:100svh'; document.body.append(sv);
  let rz = 0, w0 = innerWidth, h0 = innerHeight, s0 = sv.offsetHeight; addEventListener('resize', () => { iw = innerWidth; ih = innerHeight; if (innerWidth === w0 && Math.abs(innerHeight - h0) < 130 && sv.offsetHeight === s0 && matchMedia('(hover: none)').matches) return; w0 = innerWidth; h0 = innerHeight; s0 = sv.offsetHeight; stay(); clearTimeout(rz); rz = setTimeout(measure, 50); });
  // the text size is changed in the browser while the page is open ("aA" on an iPhone): everything is measured again
  const say = document.createElement('div'); say.textContent = 'x'; say.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;left:0;top:0;font:20px/1 monospace'; document.body.append(say); let big = say.offsetHeight;
  new ResizeObserver(() => { if (say.offsetHeight === big) return; big = say.offsetHeight; clearTimeout(rz); rz = setTimeout(measure, 50); }).observe(say);
  // letters that are late (a slow line, a server that does not answer) never hold the page back: after 2.5 s it starts without them, and everything is measured again once they are there
  function start() { let on = 0; const go = () => { if (!on++) measure(); }; document.fonts.ready.then(() => { if (on) measure(); else go(); }); return Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]).then(go); }
  return { S, V, seen, measure, collect, add(p) { parts.push(p); p.layout?.(V, S); return p; }, start, dirty() { dirty = true; } };
}

// words the canvas draws instead of the page, so glass can bend them. The page keeps the real text for reading, copying and links
export function words(el) {
  const ink = getComputedStyle(el).color; let T = null; el.classList.add('gl-words');
  return { el, layout(S) { T = S.text(el, T, ink); el.classList.add('is-gl'); }, get at() { return T; }, quad(a = 1, r = el.getBoundingClientRect()) { return T && { tex: T.tex, x: r.left + T.dx, y: r.top + T.dy, w: T.w, h: T.h, a }; } };
}
