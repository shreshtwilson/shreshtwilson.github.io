// Clear glass for things that float over the page itself (the menu bar, the film's play button, the ad window). The browser
// bends what is behind the element with an SVG displacement map, seven times, once for each colour; the shine is drawn on top.
// Only Chromium browsers can bend a backdrop; elsewhere the glass is plain and clear, with the same shine.
const BENDS = !!(window.chrome || navigator.userAgentData?.brands?.some(b => /Chrom/.test(b.brand))) && CSS.supports('backdrop-filter', 'url(#a)'), NS = 'http://www.w3.org/2000/svg'; let id = 0, defs;
const BOW = [[255, 61, 51], [255, 148, 36], [255, 230, 56], [77, 219, 107], [51, 209, 242], [66, 117, 255], [158, 87, 250]], N = 7;
const W = (() => { const s = [0, 0, 0], raw = Array.from({ length: N }, (_, i) => { const x = (i + .5) / N; return [Math.max(0, 1 - Math.abs(x - .16) * 3) + Math.max(0, x - .84) * 1.6, Math.max(0, 1 - Math.abs(x - .45) * 2.9), Math.max(0, 1 - Math.abs(x - .78) * 3)]; }); raw.forEach(r => r.forEach((v, k) => s[k] += v)); return raw.map(r => r.map((v, k) => v / s[k])); })();
const sdf = (x, y, w, h, r) => { const a = Math.abs(x) - w + r, b = Math.abs(y) - h + r; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r; };

export function lens(el, { bezel = 16, bend = 22, split = .34, dark = false, blur = 0, turn = false } = {}) {
  const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return; const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2), key = [w, h, r, dark].join(); if (el.__lens === key) return; el.__lens = key;
  let c = el.querySelector(':scope > canvas.shine:not(.shine--r)'); if (!c) { c = document.createElement('canvas'); c.className = 'shine'; c.setAttribute('aria-hidden', 'true'); el.append(c); }
  const paint = () => { shine(c, w, h, r, dark); if (turn) follow(el, c); }; c.oncontextrestored = paint; /* the graphics card had dropped it */ paint(); if (!BENDS) { el.classList.add('no-bend'); return; }
  // the map: red and green say how far each point looks sideways and up
  const m = document.createElement('canvas'); m.width = w; m.height = h; const g = m.getContext('2d'), d = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const X = x + .5 - w / 2, Y = y + .5 - h / 2, s = -sdf(X, Y, w / 2, h / 2, r), i = (y * w + x) * 4; let dx = 0, dy = 0;
    if (s < bezel) { const f = Math.pow(1 - Math.max(0, s) / bezel, 2.1), nx = sdf(X + .7, Y, w / 2, h / 2, r) - sdf(X - .7, Y, w / 2, h / 2, r), ny = sdf(X, Y + .7, w / 2, h / 2, r) - sdf(X, Y - .7, w / 2, h / 2, r), l = Math.hypot(nx, ny) || 1; dx = -nx / l * f; dy = -ny / l * f; }
    d.data[i] = 127.5 + dx * 127; d.data[i + 1] = 127.5 + dy * 127; d.data[i + 2] = 128; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  if (!defs) { defs = document.createElementNS(NS, 'svg'); defs.setAttribute('width', 0); defs.setAttribute('height', 0); defs.style.cssText = 'position:absolute'; defs.setAttribute('aria-hidden', 'true'); document.body.append(defs); }
  const name = el.__lensId ||= 'lens-' + ++id; document.getElementById(name)?.remove(); const f = document.createElementNS(NS, 'filter'), at = (n, o) => { const e = document.createElementNS(NS, n); for (const k in o) e.setAttribute(k, o[k]); f.append(e); };
  for (const [k, v] of Object.entries({ id: name, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(k, v);
  at('feImage', { href: m.toDataURL(), x: 0, y: 0, width: w, height: h, result: 'm', preserveAspectRatio: 'none' }); let src = 'SourceGraphic'; if (blur) { at('feGaussianBlur', { in: src, stdDeviation: blur, result: 's' }); src = 's'; }
  for (let i = 0; i < N; i++) { at('feDisplacementMap', { in: src, in2: 'm', scale: (2 * bend * (1 + split * ((i + .5) / N * 2 - 1))).toFixed(2), xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' + i }); const [R, G, B] = W[i].map(v => v.toFixed(4)); at('feColorMatrix', { in: 'd' + i, values: `${R} 0 0 0 0 0 ${G} 0 0 0 0 0 ${B} 0 0 0 0 0 1 0`, result: 'c' + i }); if (i) at('feComposite', { in: i > 1 ? 'a' + (i - 1) : 'c0', in2: 'c' + i, operator: 'arithmetic', k1: 0, k2: 1, k3: 1, k4: 0, result: 'a' + i }); }
  defs.append(f); el.style.backdropFilter = `url(#${name})`;
}

// the light goes round to the pointer's side: a second shine, lit from the right, fades in as the pointer moves over there
function follow(el, c) {
  let m = el.querySelector(':scope > canvas.shine--r'); if (!m) { m = document.createElement('canvas'); m.className = 'shine shine--r'; m.setAttribute('aria-hidden', 'true'); c.after(m); const at = el.closest('.nav, button') || el, set = k => el.style.setProperty('--lx', k.toFixed(2));
    at.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = el.getBoundingClientRect(); set(Math.max(0, Math.min(1, ((e.clientX - r.left) / r.width - .2) / .6))); }, { passive: true }); at.addEventListener('pointerleave', () => set(0)); }
  const paint = () => { m.width = c.width; m.height = c.height; const g = m.getContext('2d'); g.translate(m.width, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); }; m.oncontextrestored = paint; paint();
}

// the shine: a thin outline, a white line inside it, and white light coming apart at two opposite corners
export function shine(c, w, h, r, dark) {
  const k = Math.min(2, devicePixelRatio || 1), cw = Math.round(w * k), ch = Math.round(h * k); c.width = cw; c.height = ch; const g = c.getContext('2d'), im = g.createImageData(cw, ch), D = im.data, L = [-.622, -.783], len = Math.hypot(w, h) / 2, R0 = Math.min(r, h / 2, w / 2), co = [w / 2 - R0, h / 2 - R0], cl = (v, a) => Math.max(-a, Math.min(a, v)), hx = cl(L[0] * len * 1.2, co[0]) + L[0] * R0, hy = cl(L[1] * len * 1.2, co[1]) + L[1] * R0, sg = .24 * len + 16, bw = Math.max(6, Math.min(10, h * .13));
  const st = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; let o = 0;
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++, o += 4) {
    const X = (x + .5) / k - w / 2, Y = (y + .5) / k - h / 2, s = -sdf(X, Y, w / 2, h / 2, r); if (s < -.5 || s > 14) continue;
    const nx = sdf(X + .7, Y, w / 2, h / 2, r) - sdf(X - .7, Y, w / 2, h / 2, r), ny = sdf(X, Y + .7, w / 2, h / 2, r) - sdf(X, Y - .7, w / 2, h / 2, r), l = Math.hypot(nx, ny) || 1, nl = (nx * L[0] + ny * L[1]) / l;
    const a1 = Math.pow(Math.max(nl, 0), 1.5) * Math.exp(-((X - hx) ** 2 + (Y - hy) ** 2) / (2 * sg * sg)), a2 = Math.pow(Math.max(-nl, 0), 1.8) * Math.exp(-((X + hx) ** 2 + (Y + hy) ** 2) / (1.6 * sg * sg)), lit = a1 + a2 * .9, q = (s - 1.4) / (bw * (.45 + .75 * Math.min(1, a1 + a2)));
    let ra = st(q / .2) * (1 - st((q - .62) / .38)) * lit * (dark ? .85 : .72), p = Math.max(0, Math.min(.999, q)) * 6, i = p | 0, f = p - i, a = ra, R = 0, G = 0, B = 0; const A = BOW[i], C = BOW[i + 1]; R = (A[0] + (C[0] - A[0]) * f); G = (A[1] + (C[1] - A[1]) * f); B = (A[2] + (C[2] - A[2]) * f);
    const over = (r2, g2, b2, a3) => { const t = a3 + a * (1 - a3); if (t > 0) { R = (r2 * a3 + R * a * (1 - a3)) / t; G = (g2 * a3 + G * a * (1 - a3)) / t; B = (b2 * a3 + B * a * (1 - a3)) / t; } a = t; };
    over(255, 255, 255, st(s / .9) * (1 - st((s - 1.3) / 1.5)) * Math.min(1, .35 + 1.1 * lit) * .95); if (!dark) over(87, 51, 26, (1 - st(s / 1.15)) * .22); else over(255, 255, 255, (1 - st(s / 1.15)) * .26);
    D[o] = R; D[o + 1] = G; D[o + 2] = B; D[o + 3] = 255 * a * Math.max(0, Math.min(1, (s + .5) * k));
  }
  g.putImageData(im, 0, 0);
}
