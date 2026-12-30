// "How an ad gets made": the design window. The whole film is a function of one number, a. From -1 to 0 the section comes in
// and the brief, the reviews and four ads from the library rise into their places; 0 to 1 is brief and research, 1 to 2 idea and layout,
// 2 to 3 design and QC. js/home.js makes that number out of the scroll, so the film runs both ways and rests where the page rests.
// Every place is in the window's own units: 706 wide, a board of 706 x 600 under its bar (css/home.css has the same sizes).
import { lerp, seg, ease, out } from './sky.js?v=0afa2add';

export const STEPS = [0, 1, 2], STAND = [.92, 1.85, 3], END = 3; // where each step begins, the last picture of each step, and the end
const OP = [.945, .639, .535, .438, .351, .27, .2, .131, .061]; // how dark each headline line is in the ad (the sixth stands almost wholly behind the box)
const io = x => x < .5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2, over = x => 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; // over: a little too far, then back

// where the cursor is: [moment, x, y]. It clicks at the three moments in PRESS
const WAY = [[-.3, 620, 560], [.2, 60, 140], [.24, 60, 140], [.36, 206, 146], [.42, 52, 208], [.54, 190, 214], [.68, 62, 412], [.82, 200, 418], [.98, 420, 470], [1.5, 380, 330], [1.62, 372, 322], [1.88, 372, 322], [2.12, 380, 470], [2.36, 250, 120], [2.6, 250, 330], [2.7, 392, 500], [2.9, 588, 520], [3, 596, 526]];
const PRESS = [[.24, .03], [1.61, .035], [2.38, .035]];
const path = a => { let i = 1; while (i < WAY.length - 1 && a > WAY[i][0]) i++; const p = WAY[i - 1], q = WAY[i], k = io(seg(a, p[0], q[0])); return [lerp(p[1], q[1], k), lerp(p[2], q[2], k)]; };

export function board(win) {
  const $ = s => win.querySelector(s), $$ = s => [...win.querySelectorAll(s)], notes = $$('.note'), libs = $$('.lib'), hls = $$('.note .hl'), [ra, rc, rb] = $$('.ruf'), adx = $('.adx'), ink = $('.adx__l'), trap = $('.adx__t'), small = $('.fifth'), sel = $('.sel'), cur = $('.cur'), zoom = $('.win__bar em'); let w = 1, low = 439; // low: how far down the small copy ends
  ink.innerHTML = OP.map((o, i) => `<i style="top:${((228 + 68 * i) / 13.5).toFixed(3)}%"></i>`).join(''); const lines = $$('.adx__l i');
  // one thing on the board: its place, its size when that changes, how much of it is seen, its scale
  const put = (e, x, y, o = 1, W = 0, H = 0, s = 1) => { const c = e.style; c.transform = `translate(${(x * w).toFixed(2)}px, ${(y * w).toFixed(2)}px)${s === 1 ? '' : ` scale(${s.toFixed(4)})`}`; if (W) { c.width = (W * w).toFixed(2) + 'px'; c.height = (H * w).toFixed(2) + 'px'; } c.opacity = o; c.visibility = o < .004 ? 'hidden' : ''; };

  function draw(a) {
    const inn = i => out(seg(a, -.5 + i * .05, -.12 + i * .05)), go = i => io(seg(a, .93 + i * .012, 1.08 + i * .012)); // the first six things come up one after the other, and leave the same way
    win.style.transform = a < 0 ? `translateY(${((1 - out(seg(a, -.7, 0))) * 90 * w).toFixed(2)}px)` : '';
    [[36, 52], [36, 339]].forEach(([x, y], i) => { const q = go(i); put(notes[i], x - 40 * q, y + (1 - inn(i)) * 60, inn(i) * (1 - q), 0, 0, 1 - .06 * q); });
    [[271, 52], [479, 52], [271, 307.5], [479, 307.5]].forEach(([x, y], i) => { const q = go(i + 2), n = inn(i + 2); put(libs[i], x + 40 * q, y + (1 - n) * 60, n * (1 - q), 0, 0, 1 - .06 * q); });
    [[.24, .36], [.44, .54], [.7, .82]].forEach(([p, q], i) => hls[i].style.setProperty('--k', io(seg(a, p, q)).toFixed(4)));

    // three rough layouts; the middle one is picked and grows into the ad
    const come = i => out(seg(a, 1.04 + i * .07, 1.24 + i * .07)), dim = lerp(1, .34, seg(a, 1.62, 1.72)), gone = io(seg(a, 1.86, 2)), g = io(seg(a, 1.9, 2.14)), x = lerp(255, 52, g), y = lerp(177.5, 67, g), W = lerp(196, 372, g), H = W * 1.25, solid = ease(seg(a, 2.1, 2.24));
    put(ra, 36 - 30 * gone, 177.5 + (1 - come(0)) * 70, come(0) * dim * (1 - gone)); put(rc, 474 + 30 * gone, 177.5 + (1 - come(2)) * 70, come(2) * dim * (1 - gone));
    put(rb, x, y + (1 - come(1)) * 70, solid < 1 ? come(1) : 0, W, H); put(adx, x, y, solid, W, H);

    // the lines of the headline run down the sheet, then the trap is let go and lands
    lines.forEach((e, i) => { const q = out(seg(a, 2.2 + i * .026, 2.3 + i * .026)); e.style.opacity = OP[i] * (i ? seg(q, 0, .5) : q); e.style.transform = `translateY(${((q - 1) * 100).toFixed(2)}%)`; });
    const d = seg(a, 2.4, 2.6), fall = over(d); trap.style.opacity = seg(d, 0, .2); trap.style.transform = `translateY(${((fall - 1) * 42.6).toFixed(2)}%) rotate(${((1 - fall) * -7).toFixed(3)}deg)`;

    // the last check: a copy of the ad goes down to a fifth of its size
    const f = io(seg(a, 2.7, 2.9)), fw = lerp(372, 74.4, f), fx = lerp(52, 526, f), fy = lerp(67, low, f); put(small, fx, fy, a > 2.68 ? 1 : 0, fw, fw * 1.25); const z = Math.round(lerp(100, 20, f)) + '%'; if (zoom.textContent !== z) zoom.textContent = z;

    // the frame of what is selected: the middle layout, the trap while it falls, the small copy. And the cursor
    const s1 = seg(a, 1.6, 1.66) * (1 - seg(a, 2.2, 2.26)), s2 = seg(a, 2.36, 2.42) * (1 - seg(a, 2.62, 2.66)), s3 = seg(a, 2.68, 2.72);
    if (s2 > 0) put(sel, x + W * .1611, y + H * (.2489 + (fall - 1) * .2893), s2, W * .7343, H * .6289); else if (s3 > 0) put(sel, fx, fy, s3, fw, fw * 1.25); else put(sel, x, y, s1, W, H);
    const [cx, cy] = path(a), down = Math.max(0, ...PRESS.map(([m, r]) => 1 - Math.abs(a - m) / r)); cur.style.transform = `translate(${(cx * w).toFixed(2)}px, ${((cy + 46) * w).toFixed(2)}px) scale(${(1 - .14 * down).toFixed(4)})`; cur.style.opacity = seg(a, -.5, -.3); cur.classList.toggle('flip', w < .8 && cx > 500); // in a small window its name goes to the other side before it runs out of it
  }
  return { draw, size() { w = win.offsetWidth / 706; low = w < .7 ? 253 : 439; WAY.at(-2)[2] = low + 81; WAY.at(-1)[2] = low + 87; } /* on a phone the small copy ends halfway up: below it there is no room for the cursor's name */, ready() { return Promise.all($$('img').map(i => { i.loading = 'eager'; return i.decode(); })); } };
}
