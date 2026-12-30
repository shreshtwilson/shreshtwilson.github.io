// Section 4, the ads. Right below the headline 48 of them hang on a wall that curves round the reader from edge to edge. It comes up with the page, runs
// on with it at the same speed while it fills the window, and leaves with it, always upright (so the canvas stays glued to the page here, and until the last ad has left: nothing hops when the wall is caught and let go). Sideways it goes on for ever: it drifts by itself, so new ads keep
// coming in from the right, it goes where the pointer is, and it can be dragged, moved with two fingers or the arrow keys, and pinched. A click opens the
// ad, a click on its black bar opens the project.
import { spring, clamp, lerp, seg, mod } from './sky.js?v=7f1e026c';
import { lens } from './lens.js?v=7f1e026c';
import ADS from './ads.js?v=7f1e026c';
import ORDER from './order.js?v=7f1e026c';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], pad = n => String(n).padStart(2, '0'), N = 48;

// -- the face of a card, in its own pixels: the name of the style, the whole ad, and the bar that leads to its project --------------------
const CW = 200, CH = 307, AD = [8, 33, 184, 230], BAR = [8, 269, 184, 30], TILE = [10.5, 271.5, 25, 25];
export const faceSize = w => [w, Math.round(w * CH / CW)];
const box = (g, x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
const face = (i, im, cut) => (g, w, h) => {
  const [, , , colour, style] = ADS[i], k = w / CW; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#f7f3ee'; g.fillRect(0, 0, w, h); g.setTransform(k, 0, 0, h / CH, 0, 0); g.textBaseline = 'alphabetic';
  g.save(); box(g, ...AD, 7); g.clip(); g.fillStyle = colour; g.fillRect(...AD); if (im) g.drawImage(im, ...(cut || [0, 0, im.width, im.height]), ...AD); g.restore();
  g.font = '500 10.5px Satoshi, system-ui, sans-serif'; g.textAlign = 'left'; const t = g.measureText(style).width; box(g, 8, 8, t + 16, 18, 9); g.fillStyle = '#fff'; g.fill(); g.lineWidth = .8; g.strokeStyle = '#e4dacf'; g.stroke(); g.fillStyle = '#17130f'; g.fillText(style, 16, 20.7);
  box(g, ...BAR, 9.5); g.fillStyle = '#17130f'; g.fill(); const o = g.createLinearGradient(TILE[0], TILE[1], TILE[0] + TILE[2], TILE[1] + TILE[3]); o.addColorStop(0, '#ff9a4d'); o.addColorStop(1, '#ff5f22'); box(g, ...TILE, 7.5); g.fillStyle = o; g.fill();
  g.font = '500 11.5px Satoshi, system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('View project', (TILE[0] + TILE[2] + BAR[0] + BAR[2]) / 2, 288);
};

// -- the wall, unrolled: rows of twelve ads. After four rows it begins again, half its width further on. ORDER: which ad hangs where
const adAt = (c, row) => ORDER[mod(row + 1, 4) * 12 + mod(c + 6 + 6 * Math.floor((row + 1) / 4), 12)];
// in screens: LIFT: how far the wall runs up while it fills the window, as far as the page scrolls meanwhile (css/home.css: --h). EDGE: how far above and below its middle it ends when
// it comes and when it goes. Both ends belong to the page and move with it. The numbers fit the rows: five of them hang between the two ends, the first and the last one whole
const LIFT = .861, EDGE = .4486;

export function wall({ S, V, seen, add, near, load, openAd, dlg, small, root, gone }) {
  const mid = $('.cat__mid'), h2 = $('h2', mid), said = $$('.wd', mid), el = $('.cat__wall'), pin = el.firstElementChild, grab = $('.cat__grab', el), hint = $('.hint', el), ZOOM = [.62, 1.65];
  const pan = { x: 0, y: 0, vx: 0, vy: 0 }, steer = { x: 0, y: 0 }, zoom = spring(1, 210, 27), grow = new Map(); let was = 0, pace = 0, on = false, Z = 1, ready = false, asked = false, g = null, hot = null, keys = false, busy = false, lit = -1; // busy: an ad stood open in the last picture

  // -- the pictures: all 48 small ones first, so there is something to see while the real ones load -------------------------------------
  const dir = small ? 'img/ads-s/' : 'img/ads/', tw = small ? 320 : 512, th = small ? 400 : 640, wait = (ms, x) => new Promise(r => setTimeout(r, ms, x));
  async function fetchAds() {
    await Promise.race([document.fonts.load('500 20px Satoshi').catch(() => 0), wait(1200)]); const first = load('img/ads/first.webp').catch(() => null), quick = await Promise.race([first, wait(600, 1)]);
    if (!quick || quick === 1) { for (let i = 0; i < N; i++) S.paint(i, face(i)); S.mips(); ready = true; } const f = await first; // a slow line: every ad in its own colour first
    if (f) { const w = f.width / 8, h = f.height / 6; for (let i = 0; i < N; i++) { S.paint(i, face(i, f, [(i % 8) * w, (i / 8 | 0) * h, w, h])); if (i % 6 === 5) await wait(14); } f.close?.(); S.mips(); ready = true; }
    const ims = await Promise.all(Array.from({ length: 12 }, (_, i) => load(`${dir}${pad(i)}.webp`).catch(() => null))); for (let i = 0; i < 12; i++) { if (ims[i]) S.paint(i, face(i, ims[i])); ims[i]?.close?.(); if (i % 2) await wait(14); } S.mips();
    for (let s = 0; s < 3; s++) { const im = await load(`${dir}sheet-${s}.webp`).catch(() => null); if (!im) continue; for (let j = 0; j < 12; j++) { S.paint(12 + s * 12 + j, face(12 + s * 12 + j, im, [(j % 4) * tw, (j / 4 | 0) * th, tw, th])); if (j % 2) await wait(14); } im.close?.(); S.mips(); }
  }
  near(el, () => { asked = true; fetchAds(); }, '220%');

  // -- where things are. The same sums stand in the card's shader (js/light.js): change both, or clicks land beside the ad ----------------
  // the wall is as large as the window is high (100svh, so it keeps its size when the address bar of a phone slides away): cards, gaps and curve alike, on a phone as on a wide screen. x, y: its middle; from, to: its box in the window; top, low: its two ends, on the wall unrolled
  const measure = (W, H, y, from, to, lift, top, low) => ({ W, H, x: W / 2, y, from, to, lift, top, low, R: .949 * H, cw: .2125 * H, ch: .2125 * H * CH / CW, gx: .2412 * H, gy: .352 * H, off: -.0785 * H });
  const flat = (x, y) => { const dx = x - g.x, dy = y - g.y, d = Math.hypot(dx, dy), f = d > .01 ? g.R * Math.atan(d / g.R) / d : 1; return [dx * f, dy * f]; }; // from a point of the window to the wall unrolled
  const cell = (c, row) => [((c + .5) * g.gx - pan.x) * Z, (row * g.gy - g.off - pan.y - g.lift) * Z];
  const hit = (x, y) => { // the ad at a point of the window
    if (!g || !ready || y < g.from || y > g.to) return null; const [a, b] = flat(x, y); if (b < g.top || b > g.low) return null; const c = Math.floor((a / Z + pan.x) / g.gx), row = Math.round((b / Z + pan.y + g.lift + g.off) / g.gy), [X, Y] = cell(c, row);
    return Math.abs(a - X) < g.cw * Z / 2 && Math.abs(b - Y) < g.ch * Z / 2 ? { key: c + ',' + row, layer: adAt(c, row), bar: (b - Y) / (g.ch * Z) + .5 > BAR[1] / CH } : null;
  };

  // -- the reader's hands ------------------------------------------------------------------------------------------------------------------
  let id = null, btn0 = 0, lx = 0, ly = 0, lt = 0, moved = 0, g0 = 1, two = 0, mx = 0, my = 0; const fingers = new Map();
  const move = (x0, y0, x, y, side) => { if (!g) return [0, 0]; const a = flat(x0, y0), b = flat(x, y), dx = (a[0] - b[0]) / Z, dy = side ? 0 : (a[1] - b[1]) / Z; pan.x += dx; pan.y += dy; return [dx, dy]; };
  const pinch = (k, x, y) => { if (!g) return; zoom.to = clamp(zoom.to * k, ...ZOOM); [mx, my] = flat(x, y); };
  const wheel = e => { if (!g) return; if (e.ctrlKey) { e.preventDefault(); return pinch(Math.exp(-clamp(e.deltaY, -40, 40) * .011), e.clientX, e.clientY); }
    if (Math.abs(e.deltaX) < .5) return; pan.x += e.deltaX / Z; pan.vx = 0; if (e.cancelable && Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); pan.y += e.deltaY / Z; } };
  pin.addEventListener('wheel', wheel, { passive: false }); $('.nav').addEventListener('wheel', e => { if (el.classList.contains('is-open')) wheel(e); }, { passive: false }); // also with the pointer on the menu bar
  grab.addEventListener('pointerdown', e => { if (e.button || e.ctrlKey) return; id = e.pointerId; btn0 = e.buttons; lx = e.clientX; ly = e.clientY; lt = performance.now(); moved = 0; pan.vx = pan.vy = 0; if (e.pointerType === 'mouse') { grab.setPointerCapture(id); const c = hit(lx, ly); if (c && !c.bar) new Image().src = `img/ads-l/${pad(c.layer)}.webp`; /* the large picture is on its way before the click has ended */ } el.classList.add('is-held'); });
  grab.addEventListener('pointermove', e => { if (e.pointerId !== id) return; if (e.pointerType === 'mouse' && btn0 && !e.buttons) return up(e); const now = performance.now(), t = Math.max(8, now - lt) / 1000, touch = e.pointerType !== 'mouse'; moved += Math.hypot(e.clientX - lx, touch ? 0 : e.clientY - ly); const [dx, dy] = move(lx, ly, e.clientX, e.clientY, touch); pan.vx = lerp(pan.vx, clamp(dx / t, -3600, 3600), .45); pan.vy = lerp(pan.vy, clamp(dy / t, -3600, 3600), .45); lx = e.clientX; ly = e.clientY; lt = now; });
  const up = e => { if (e.pointerId !== id) return; id = null; el.classList.remove('is-held'); if (moved < 7 || performance.now() - lt > 90) pan.vx = pan.vy = 0; }; grab.addEventListener('pointerup', up); grab.addEventListener('pointercancel', up);
  for (const t of ['gesturestart', 'gesturechange']) pin.addEventListener(t, e => { e.preventDefault(); if (t === 'gesturestart') g0 = e.scale; else { pinch(e.scale / g0, e.clientX, e.clientY); g0 = e.scale; } }); // Safari's own pinch
  const apart = () => { const [a, b] = [...fingers.values()]; return [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }; let px = 0, py = 0;
  grab.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) { [two, px, py] = apart(); moved = 99; id = null; pan.vx = pan.vy = 0; } });
  grab.addEventListener('pointermove', e => { if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2 && two) { const [d, x, y] = apart(); if (!('GestureEvent' in window)) pinch(d / two, x, y); two = d; move(px, py, x, y, true); px = x; py = y; moved = 99; } });
  for (const t of ['pointerup', 'pointercancel']) grab.addEventListener(t, e => { fingers.delete(e.pointerId); if (fingers.size === 1) { [[id, [lx, ly]]] = [...fingers]; lt = performance.now(); pan.vx = pan.vy = 0; } });
  const project = i => { const a = document.createElement('a'); a.href = `work/${ADS[i][1]}.html`; document.body.append(a); a.click(); a.remove(); };
  grab.addEventListener('click', e => { if (moved >= 7) return; const c = hit(e.clientX, e.clientY); if (c) c.bar ? project(c.layer) : openAd(c.layer); }); // on click, not on pointerup: the same tap would land on the window that has just opened

  // with the keyboard: left and right move the wall one ad along (up and down stay the page's), Enter opens the ad in the middle
  const middle = () => { const c = Math.floor(pan.x / g.gx), row = Math.round((pan.y + g.lift + g.off) / g.gy); return { key: c + ',' + row, layer: adAt(c, row) }; };
  grab.addEventListener('blur', () => { keys = false; }); grab.addEventListener('pointermove', e => { if (Math.hypot(e.movementX, e.movementY) > 2) keys = false; });
  grab.addEventListener('focus', () => { keys = root.classList.contains('by-key'); const r = el.getBoundingClientRect(); if (keys && !busy && !gone() && (r.top > -.05 * innerHeight || r.bottom < 1.05 * innerHeight)) scrollTo({ top: r.top + scrollY + (r.height - innerHeight) / 2, behavior: 'instant' }); }); // to the place where one ad stands right in the middle. Not when an ad that closes gives the focus back: the page stays where it was
  grab.addEventListener('keydown', e => { if (!el.classList.contains('is-open')) return; const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key], c = e.key === 'Enter' && g && middle(); if (n && g) { e.preventDefault(); keys = true; pan.vx = clamp(pan.vx + n * g.gx * 3.1, -5200, 5200); } if (c) { e.preventDefault(); openAd(c.layer); } });

  // an ad for the graphics card: its place on the wall, its size and its picture. The shader puts every corner of it on the ball itself
  // (the bar of the ad the pointer is on travels with the number of its picture: .4 more is wide open)
  const tile = (c, row, w) => { const [X, Y] = cell(c, row), m = Z * (1 + (keys ? .1 : .045) * (w ? w.x : 0)); return [X, Y, g.cw * m, g.ch * m, adAt(c, row) + (w ? w.bar : 0) * .4]; };

  const leave = () => { on = false; pace = 0; g = hot = null; grow.clear(); zoom.set(1); Z = 1; pan.x = pan.y = pan.vx = pan.vy = steer.x = steer.y = 0; el.classList.remove('is-open', 'is-over'); hint.classList.remove('on'); }; // out of sight: next time it hangs as it was meant to
  add({
    layout() { lens(hint, { bezel: hint.offsetHeight * .34, bend: hint.offsetHeight * .3, blur: 1.2 }); }, // the pill stands still in the window, so it has a glass of its own, like the menu bar
    restore() { ready = false; if (asked) fetchAds(); },
    frame(V, v) {
      busy = dlg.open; const b = h2.getBoundingClientRect(); if (seen(b)) { const n = Math.ceil(seg(V.H - b.bottom, V.H * .03, V.H * .2) * said.length); if (n !== lit) said.forEach((w, i) => w.classList.toggle('lit', i < (lit = n))); } // the words turn to ink one after the other while they come up the window; the orange line follows (js/home.js)

      const r = el.getBoundingClientRect(), p = pin.getBoundingClientRect(), H = p.height; if (!seen({ top: r.top - .3 * H, bottom: r.bottom + .3 * H, width: r.width })) { if (on) leave(); return; } const { W, dt } = V, s = -r.top / H, end = r.height / H - 1, off = Math.abs(p.top) / H; // off: how far it is from filling the window, in screens
      const ds = on ? s - was : 0, left = Math.min(Math.max(s, 0), Math.max(end - s, 0)); was = s; on = true; if (dt) pace += (Math.abs(ds) / dt - pace) * (1 - Math.exp(-dt * 7)); // pace: how fast the page scrolls, in screens a second. left: how far the nearer end of the wall is from its edge of the window
      if (g && g.H !== H) { pan.x *= H / g.H; pan.y *= H / g.H; } // the window has another height now: the same ad stays in the middle
      g = measure(W, H, p.top + H / 2, r.top, r.bottom, LIFT * H * clamp(s / end, 0, 1), -(EDGE + Math.max(0, s)) * H, (EDGE + Math.max(0, end - s)) * H); el.classList.toggle('is-open', off < .6); if (!ready) return;

      const z0 = Z; Z = zoom.step(dt); if (Z !== z0) { pan.x += mx * (1 / z0 - 1 / Z); pan.y += my * (1 / z0 - 1 / Z); }
      // it drifts, so new ads keep coming in from the right, and it goes where the pointer is: to that side, up or down, faster towards the edges of the window, not at all in its middle.
      // Up and down only while the page rests: while it scrolls, the wall simply goes with it
      const led = V.m.in && !keys && !dlg.open ? 1 - seg(off, .05, .4) : 0, lead = m => Math.sign(m) * Math.max(0, Math.min(1, Math.abs(m)) - .25) * led, soon = 1 - Math.exp(-dt * 3.1), rest = (1 - seg(pace, .04, .3)) * seg(left, .02, .16); steer.x += (lead((V.m.x - g.x) / (W / 2)) * .438 * H - steer.x) * soon; steer.y += (lead((V.m.y - g.y) / (H / 2)) * rest * .415 * H - steer.y) * soon;
      if (id === null) { pan.x += (pan.vx + (keys || dlg.open ? 0 : (V.small ? .0113 : .0133) * H) + steer.x) / Z * dt; pan.y += (pan.vy + steer.y) / Z * dt; const f = Math.exp(-dt * 3.1); pan.vx *= f; pan.vy *= f;
        // however the reader has moved it, it begins and ends with a whole row: what is missing is made up little by little on the way to that end, so its speed hardly changes
        const low = s > end / 2, t = ((low ? EDGE / Z + LIFT : -EDGE / Z) * H + pan.y + g.off) / g.gy - .5, k = Math.max((low ? ds > 0 : ds < 0) ? Math.min(Math.abs(ds) / (left + Math.abs(ds)), 1 - Math.exp(-dt * 8)) : 0, (1 - Math.exp(-dt * 5)) * (1 - seg(left, .01, .08))); pan.y -= (t - Math.round(t)) * g.gy * k; }

      hot = id !== null || dlg.open ? null : keys ? middle() : V.m.in && grab.matches(':hover') ? hit(V.m.x, V.m.y) : null; if (hot && !grow.has(hot.key)) grow.set(hot.key, Object.assign(spring(0, 220, 20), { bar: 0 })); el.classList.toggle('is-over', !!hot);
      for (const [key, w] of grow) { w.to = hot?.key === key ? 1 : 0; w.step(dt); w.bar += ((w.to && hot.bar ? 1 : 0) - w.bar) * (1 - Math.exp(-dt * 12)); if (w.x < .002 && w.bar < .002 && !w.to) grow.delete(key); }

      // every ad that can be seen between its two ends, the one under the pointer last, so it lies on top
      const y0 = -S.pad - g.y, y1 = V.H + S.pad - g.y, far = Math.hypot(W / 2, Math.max(Math.abs(y0), Math.abs(y1))), way = g.R * Math.atan(far / g.R) / Z, nx = Math.ceil((way + g.cw) / g.gx), ny = Math.ceil((way + g.ch) / g.gy), c0 = Math.floor(pan.x / g.gx), r0 = Math.round((pan.y + g.lift + g.off) / g.gy), list = [], top = [];
      for (let c = c0 - nx; c <= c0 + nx; c++) for (let row = r0 - ny; row <= r0 + ny; row++) { const [X, Y] = cell(c, row); if (Y + g.ch * Z * .55 < g.top || Y - g.ch * Z * .55 > g.low) continue; const d = Math.hypot(X, Y), o = Math.min(1.45, d / g.R), f = d > .01 ? g.R * Math.tan(o) / d : 1, a = g.ch * Z * .62 / Math.cos(o) ** 2; if (Math.abs(X * f) > W / 2 + a || Y * f < y0 - a || Y * f > y1 + a) continue; const w = grow.get(c + ',' + row); (w ? top : list).push(tile(c, row, w)); }
      const soft = e => { const t = (e / Z + pan.y + g.lift + g.off) / g.gy; return (.012 + .13 * seg(Math.abs(mod(t, 1) - .5), .03, .2)) * H; }; // an end between two rows needs no softness; while it still runs through ads that were moved, they melt into the page
      v.cards = { R: g.R, x: g.x, y: g.y, list: list.concat(top), face: [CW, CH], bar: BAR, tile: TILE, edge: [g.top, g.low, soft(g.top), soft(g.low)] };
      const all = Math.hypot(W, H) / 2; v.blur = { x: g.x, y: (Math.max(0, r.top) + Math.min(innerHeight, r.bottom)) / 2, from: all * .46, over: all * .54, long: all * (V.small ? .17 : .139), R: g.R, edge: [g.top, g.low, g.y, .12 * H] }; // blurred outwards, sharp round the middle of what can be seen of it
      hint.classList.toggle('on', s > .15 && s < end - .19); // it fades in and out by itself, so it never stands there half clear where the page rests
    }
  });
}
