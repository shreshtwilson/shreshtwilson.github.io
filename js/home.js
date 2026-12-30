// Homepage. Every section stands complete without this file. Here the glass, the phone, the ads and the list come alive:
// the page scrolls as normal, and js/sky.js draws the light, the glass and the words under the glass behind it.
import { sky, words, spring, clamp, lerp, seg, ease, out, mod } from './sky.js?v=6caf58ad';
import { lens } from './lens.js?v=6caf58ad';
import ADS from './ads.js?v=6caf58ad';
import { wall, faceSize } from './wall.js?v=6caf58ad';
import { board, STEPS, STAND, END } from './make.js?v=6caf58ad';
import { back } from './back.js?v=6caf58ad';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, pad = n => String(n).padStart(2, '0');
// a picture for the canvas, decoded away from the page so nothing stands still while it comes in
const load = async src => { if (window.createImageBitmap) try { const r = await fetch(src); if (r.ok) return await createImageBitmap(await r.blob()); } catch {} const i = new Image(); i.src = src; await i.decode(); return i; };
let away = false; addEventListener('blur', () => { away = true; }); addEventListener('focus', () => setTimeout(() => { away = false; })); // coming back to the window gives the last link its focus again: that is nobody at the keyboard
const near = (el, f, m = '150%') => new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); f(); } }, { rootMargin: m + ' 0px' }).observe(el);

// ---- parts that work with or without the moving version -------------------------------------------------------
// the film: one click plays it with sound
const film = $('.film'), video = $('.film video'), play = $('.film__play > span'); let began = 0;
$('.film__play').addEventListener('click', () => { began = performance.now(); film.classList.add('is-on'); video.controls = true; video.play()?.catch(() => {}); video.focus({ preventScroll: true }); }); for (const n of ['click', 'dblclick']) video.addEventListener(n, e => { if (performance.now() - began < 500) e.preventDefault(); }); // the second click of a double click does not stop it again
video.addEventListener('playing', () => film.classList.add('is-in')); video.addEventListener('ended', () => { film.classList.remove('is-on', 'is-in'); video.controls = false; video.load(); });
new IntersectionObserver(([e]) => { if (!e.isIntersecting && !video.paused && !document.fullscreenElement && !document.pictureInPictureElement && !video.webkitDisplayingFullscreen) video.pause(); }).observe(film); // out of sight, the film waits
play.classList.add('glass'); const bendPlay = () => lens(play, { bezel: play.offsetHeight * .34, bend: play.offsetHeight * .3, dark: true, turn: true }); document.fonts.ready.then(bendPlay); addEventListener('resize', bendPlay);

// the phone: one size at a time. The feed is an ordinary scrolling box: it moves under the cursor, a finger or the arrow keys, and never by itself
const phone = $('.ph'), feed = $('.ph__screen'), posts = $$('.po:not([aria-hidden])'), shapes = $$('.shapes button'), postH = () => posts[0].getBoundingClientRect().height; let turn = 0, ad = 0;
function shape(f) {
  $('.shapes').classList.add('is-used'); if (phone.dataset.f === f) return; if (!turn) ad = Math.round(feed.scrollTop / postH()); phone.dataset.f = f; for (const b of shapes) b.setAttribute('aria-pressed', b.dataset.f === f);
  const t0 = performance.now(), keep = () => { feed.scrollTop = ad * postH(); turn = performance.now() - t0 < 720 ? requestAnimationFrame(keep) : 0; }; cancelAnimationFrame(turn); keep(); // the posts grow or shrink: the ad on the screen stays on the screen
}
for (const b of shapes) b.addEventListener('click', () => shape(b.dataset.f));
if (matchMedia('(hover: none)').matches) { // a finger that lands on the phone while the page is still moving goes on moving the page; the feed takes it once the page has come to rest with the phone in view
  let t = 0; const rest = () => { const r = phone.getBoundingClientRect(), h = Math.min(r.height, innerHeight); feed.classList.toggle('is-shut', Math.min(r.bottom, innerHeight) - Math.max(r.top, 0) < h * .86); }; feed.classList.add('is-shut'); rest(); addEventListener('scroll', () => { feed.classList.add('is-shut'); clearTimeout(t); t = setTimeout(rest, 300); }, { passive: true });
} else { // a mouse or a touchpad: when it stops, the feed goes on to the next whole ad in the direction it was going
  let t = 0, y0 = 0, way = 1, down = false; const settle = () => { if (turn || down) return; const h = postH(), p = feed.scrollTop / h, i = Math.floor(p + .012), f = p - i; if (f < .012) return; feed.scrollTo({ top: Math.min(posts.length - 1, way > 0 ? (f > .08 ? i + 1 : i) : (f < .92 ? i : i + 1)) * h, behavior: 'smooth' }); }, wait = () => { clearTimeout(t); t = setTimeout(settle, 150); };
  feed.addEventListener('scroll', () => { const y = feed.scrollTop; if (y !== y0) way = Math.sign(y - y0); y0 = y; wait(); }, { passive: true }); feed.addEventListener('wheel', wait, { passive: true });
  feed.addEventListener('touchstart', () => { down = true; }, { passive: true }); for (const n of ['touchend', 'touchcancel']) feed.addEventListener(n, () => { down = false; wait(); }, { passive: true }); // a finger that rests on a touch screen holds the feed
}

// an ad on its own, with the way to its project
const dlg = $('dialog.ad'), past = back(() => dlg.close()); let opened = 0; dlg.tabIndex = -1; dlg.addEventListener('close', past.out);
function openAd(i) {
  const [, page, name, , style] = ADS[i], im = $('.ad__p', dlg), b = $('.ad__t a', dlg); im.removeAttribute('src'); im.style.background = ADS[i][3]; im.src = `img/ads-l/${pad(i)}.webp`; im.alt = `${name} ad`;
  $('h3', dlg).textContent = style; b.href = `work/${page}.html`; $('.ad__t p', dlg).textContent = `${page === 'monaara' ? 'Carousel' : 'Static ad'} for ${name}`; dlg.showModal(); past.in(); opened = performance.now(); dlg.scrollTop = 0; if (!root.classList.contains('by-key')) dlg.focus();
}
// the second click of a double click lands on the window that has just opened: it does nothing
dlg.addEventListener('click', e => { if (e.detail > 1 || performance.now() - opened < 400) return e.preventDefault(); if (e.target === dlg || e.target.closest('.ad__x')) dlg.close(); }); // beside the sheet, or the cross

// the list of work: one row is the current one, its picture beside it
const rows = $$('.pj a'), pics = $$('.pj__pic img'), picLink = $('.pj__pic'); let cur = 0, rest = 0;
function pick(i, set) { if (i === cur) return; if (set) { picLink.classList.add('is-set'); requestAnimationFrame(() => requestAnimationFrame(() => picLink.classList.remove('is-set'))); } rows[cur].classList.remove('on'); rows[i].classList.add('on'); pics.forEach(p => p.classList.remove('was')); pics[cur].classList.replace('on', 'was'); pics[i].classList.add('on'); picLink.href = rows[i].href; cur = i; clearTimeout(rest); rest = setTimeout(() => pics.forEach(p => p.classList.remove('was')), 1000); }
// pictures that wait behind another one are fetched before they are asked for, so a switch never shows the old one first
const fetchNow = list => list.forEach(i => { i.loading = 'eager'; }); near($('#work'), () => fetchNow(pics)); addEventListener('scroll', () => { $$('.po .a11, .po .a916').forEach(i => { i.fetchPriority = 'low'; }); fetchNow($$('.po img')); }, { once: true, passive: true });

const small = matchMedia('(max-width: 1023px), (max-aspect-ratio: 1/1)').matches, [adW, adH] = faceSize(small ? 320 : 512), K = root.classList.contains('live') && sky({ ads: 48, adW, adH });
for (const a of $$('.cat__still a')) a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); openAd(+a.dataset.i); }); // the still sheet of ads
if (K) live(K); else still();

function still() {
  root.classList.remove('live');
  rows.forEach((a, i) => { a.addEventListener('pointerenter', () => pick(i)); a.addEventListener('focus', () => pick(i)); });
}

// ---- the moving version ---------------------------------------------------------------------------------------
function live({ S, V, seen, add, start }) {
  // where a held section is, and whether it is standing still right now: then the canvas stands still with it. from: only this many px after it has been caught
  const held = (el, v, from = 0) => { const r = el.getBoundingClientRect(); if (r.top <= -from && r.bottom >= innerHeight - 1) v.held = true; return r; };

  // -- 1 the headline: a piece of glass slides along the line and comes to a stop on "stop". It never follows the pointer; it
  //      runs once when the page opens, and again when the headline has been out of sight and comes back ---------------------
  { const el = $('.hero'), h1 = $('h1', el), T = words(h1), w = $('.w', h1), under = $('.ul', h1), x = spring(0, 95, 15), a = spring(0, 40, 13); let line = '', fs = 100, hx = 0, hy = 0, ww = 0, born = 0, go = 0;
    add({
      layout(V) { T.layout(S); fs = parseFloat(getComputedStyle(h1).fontSize); const b = h1.getBoundingClientRect(), q = w.getBoundingClientRect(); hx = q.left + q.width / 2 - b.left + fs * (V.small ? .015 : .025); hy = q.top + q.height / 2 - b.top + fs * .12; ww = q.width; if (!born) x.set(-fs * .6); },
      frame(V, v) {
        const r = el.getBoundingClientRect(); if (!seen(r)) return; const b = h1.getBoundingClientRect(); v.quads.push(T.quad(1, b)); if (!born) born = V.now;
        v.curtains.push({ a: ease(clamp((V.now - born) / 1600)), x: V.W / 2, y: r.top + r.height * (V.small ? .9 : .875), h: V.small ? 150 : 124, hw: V.W / V.l / 2 + 300, soft: 200, seed: 0 });
        if (b.bottom < -fs * .3) { go = 0; x.set(-fs * .6); a.set(0); return; } go ||= V.now; if (V.now - go > 420) { x.to = hx; a.to = 1; } x.step(V.dt); a.step(V.dt); const k = ease(seg(V.now - go, 1250, 2050)).toFixed(3); if (k !== line) under.style.setProperty('--ul', line = k); // the line follows the glass
        const s = clamp(Math.abs(x.v) / (fs * 26)), away = clamp(Math.abs(x.x - hx) / (fs * .35)); v.glass.push({ x: b.left + x.x, y: b.top + hy, w: (ww + fs * (V.small ? .54 : .62)) * (1 + .2 * s), h: fs * (V.small ? 1.27 : 1.62) * (1 - .1 * s), r: fs, bezel: fs * (V.small ? .25 : .31), T: fs * lerp(V.small ? .14 : .19, V.small ? .2 : .25, away), K: .34, mag: 1.08, tint: 0, caus: fs * .26, causA: .34, bow: Math.max(8, fs * .105), a: clamp(a.x), light: lamp(b.left + x.x, b.top + hy) });
      }
    }); }
  // the orange line under a word of the other headings goes with the scroll: drawn while the heading comes up the screen, taken back when it goes down again
  { const lines = $$('.ul').filter(el => !el.closest('.hero')).map(el => ({ el, k: 0, css: '' }));
    add({ frame(V) { for (const l of lines) { const r = l.el.getBoundingClientRect(); if (!seen(r)) continue; l.k += (ease(seg(V.H - r.bottom, V.H * .14, V.H * .42)) - l.k) * (1 - Math.exp(-V.dt * 11)); const s = l.k.toFixed(3); if (s !== l.css) l.el.style.setProperty('--ul', l.css = s); } } }); }
  // the light on a piece of glass leans towards the pointer
  function lamp(x, y) { let a = -.62, b = -.78; if (V.m.in) { const dx = V.m.x - x, dy = V.m.y - y, d = Math.hypot(dx, dy) + 1, k = clamp((d - 30 * V.u) / (160 * V.u)) * .5; a = lerp(a, dx / d, k); b = lerp(b, dy / d, k); } return [a, b]; }

  // -- 2 the phone: the light rises behind it, and answers when a size is chosen -----------------------------------------
  { const el = $('#sizes'); add({ frame(V, v) { if (!seen(el.getBoundingClientRect())) return; const b = phone.getBoundingClientRect(); v.curtains.push({ a: 1, x: b.left + b.width / 2, y: b.bottom - b.height * (V.small ? .06 : .09), h: V.small ? 190 : 178, hw: V.small ? 700 : 330, soft: V.small ? 200 : 330, seed: 3 }); } });
    for (const b of shapes) b.addEventListener('click', () => { const p = phone.getBoundingClientRect(); S.touch(p.left + p.width / 2, p.bottom - p.height * .16, 250); }); }

  // -- 4 the ads: a wall from edge to edge, right below the headline (js/wall.js) --------------------------------------------
  wall({ S, V, seen, add, near, load, openAd, dlg, small, root, gone: () => away });

  // -- 5 how an ad gets made: the section is held, and the scroll plays the design window: down makes the ad, up takes it apart again, and where the
  //      page rests the window rests too. Nothing plays by itself. A click on a step moves the page through that step; whoever scrolls takes over at once --
  { const el = $('#process'), pin = el.firstElementChild, win = $('.win'), steps = $$('.steps li'), btns = [], one = matchMedia('(max-width: 1023px), (max-aspect-ratio: 1/1), (max-height: 579px)') /* one step at a time, as in css/home.css */, B = board(win);
    // how the way down is shared out: [this share of it, this moment of the film]. The last step has the most to show
    const PACE = [[0, 0], [.29, 1], [.6, 2], [1, END]], via = (x, a, b) => { let i = 1; while (i < PACE.length - 1 && PACE[i][a] < x) i++; return lerp(PACE[i - 1][b], PACE[i][b], seg(x, PACE[i - 1][a], PACE[i][a])); }, place = t => via(t, 1, 0), moment = p => via(p, 0, 1);
    const REST = .2, SPEED = .27; let t = -1, was = null, ran = null, first = true, asked = false, run = null, H = 1, late = 0; // REST: at the end the finished ad stands for a moment. SPEED: of a clicked step, in steps a second
    const far = () => { H = pin.offsetHeight; return el.offsetHeight / H - 1 - REST; }, at = m => el.getBoundingClientRect().top + scrollY + far() * H * place(m) + (STAND.includes(m) ? 2 : 0); // where the page has to stand for a moment of the film (a hair past a last picture, because the browser rounds to whole pixels)
    const show = () => { B.draw(t); const p = place(Math.max(0, t)); steps.forEach((s, i) => { const a = place(STEPS[i]), on = run ? i === run.n : p >= a && (i === 2 || p < place(STEPS[i + 1])); s.style.setProperty('--k', seg(p, a, place(STAND[i])).toFixed(4)); s.classList.toggle('on', on); btns[i].tabIndex = on || !one.matches ? 0 : -1; }); was = t; ran = run; }; // a clicked step opens at once, before the film has got there
    const get = async () => { if (asked) return; asked = true; try { await B.ready(); } catch { $('.make__p').classList.add('is-off'); } }; near(el, get, '200%'); addEventListener('load', () => setTimeout(get, 2600), { once: true }); // a picture is missing: the finished ad stands there, and the steps still go with the scroll
    const fit = () => { B.size(); B.draw(t); }; new ResizeObserver(fit).observe(win); one.addEventListener('change', () => show()); document.addEventListener('visibilitychange', () => { if (document.hidden) run = null; }); // coming back never moves the page
    // a clicked step: the page glides to where that step begins, then goes through it at the film's own speed and stops on its last picture
    steps.forEach((s, n) => { const h = $('h3', s), b = btns[n] = document.createElement('button'); b.type = 'button'; b.append(...h.childNodes); h.append(b); b.addEventListener('click', e => { if (e.detail) b.blur(); /* a mouse leaves no focus behind, so the space bar goes on moving the page */ const y1 = at(STEPS[n]), r = win.getBoundingClientRect(); S.touch(r.left + r.width * .6, r.bottom, 260); run = { n, m: STEPS[n], age: 0, y0: scrollY, y: scrollY, k: Math.abs(y1 - scrollY) < 8 ? 1 : 0, ms: Math.min(1000, 140 + .55 * Math.abs(y1 - scrollY)) }; show(); }); });
    for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, () => { run = null; }, { passive: true, capture: true });
    add({
      layout() {
        late = Math.max(0, -parseFloat(getComputedStyle(el).scrollMarginTop) || 0); // so far into this section the curved end of the wall still hangs in the upper corners (css/home.css, #process). Until it has left, the canvas goes with the page, or those ads would hop
        const u = steps[0].parentElement.style, words = x => { u.webkitTextSizeAdjust = u.textSizeAdjust = x; }; words(''); if (parseFloat(getComputedStyle(steps[0]).webkitTextSizeAdjust) > 130 && one.matches && win.offsetWidth < 190) words('130%'); /* very large text set in the browser would leave the window no room */
        u.setProperty('--p', one.matches ? 'auto' : Math.ceil(Math.max(...steps.map(s => $('p', s).scrollHeight))) + 'px'); fit();
      },
      before(V) {
        if (!run) return; run.age += V.dt; if (Math.abs(scrollY - run.y) > 3) { if (run.age > .3) return void (run = null); /* the scrollbar was taken */ run.y0 = run.y = scrollY; run.k = 0; return; } // right after the click it is only the wheel or the space bar still running out: the glide starts where that ends
        if (run.k < 1) { run.k = Math.min(1, run.k + V.dt * 1000 / run.ms); scrollTo({ top: lerp(run.y0, at(run.m), ease(run.k)), behavior: 'instant' }); } else { run.m = Math.min(run.m + V.dt * SPEED, STAND[run.n]); scrollTo({ top: at(run.m), behavior: 'instant' }); } run.y = scrollY;
      },
      frame(V, v) {
        const r = held(el, v, late); if (!seen(r)) { first = true; run = null; return; } const end = far(), s = -r.top / H, b = (win.offsetWidth ? win : $('.make__ad')).getBoundingClientRect(), k = V.u / V.l;
        v.curtains.push({ a: 1, x: b.left + b.width * (V.small ? .5 : .64), y: b.bottom + (V.small ? 10 : 4) * V.u + late - clamp(-r.top, 0, late), h: (V.small ? 150 : 210) * k, hw: (V.small ? 560 : 300) * k, soft: (V.small ? 200 : 330) * k, seed: 5 }); // the orange light behind the window. In a wide window it comes up a little after it
        // the brief, the reviews and the ads come up while the section is still on its way in: as soon as the window can be seen, beside the words or below them
        const to = run?.k === 1 ? run.m : s < 0 ? seg(s, one.matches && innerWidth <= innerHeight ? -.6 : -1, 0) - 1 : moment(seg(s, 0, end)); if (run?.k === 1 && run.m === STAND[run.n]) run = null; // it has arrived
        t = first ? to : t + (to - t) * (1 - Math.exp(-V.dt * 12)); if (s > end) t = lerp(t, to, seg(s, end, end + REST * .8)); /* however hard the flick was: the ad is finished before the section lets go */ if (Math.abs(to - t) < .0004) t = to; first = false; if (t !== was || run !== ran) show(); // a little behind the scroll, so the notches of a mouse wheel become one movement
      }
    }); show(); }

  // -- 6 selected work: a drop of glass on the current name. Two things move it, never the pointer: the page scrolls, or a name is
  //      clicked. The first click picks a name and puts the page, unseen, at that name's own place in the scroll, so scrolling
  //      goes on from there. A click on the current name, its button or the picture opens the project ------------------------
  { const el = $('#work'), T = rows.map(a => words($('h3', a))), warm = rows.map(() => spring(0, 160, 24)), y = spring(0, 130, 17), w = spring(0, 110, 17), N = rows.length, IN = .04, OUT = .96; let last = -1, first = true, R = [], go = null, hold = null;
    const now = r => Math.min(N - 1, Math.floor(seg(clamp(-r.top / (r.height - innerHeight)), IN, OUT) * N)), sit = i => { const r = el.getBoundingClientRect(); scrollTo({ top: r.top + scrollY + lerp(IN, OUT, (i + .5) / N) * (r.height - innerHeight), behavior: 'instant' }); last = i; };
    const free = () => { go = null; hold = { n: cur, from: now(el.getBoundingClientRect()) }; }; // the page is moved before the glide has ended: the clicked name keeps the glass until the scroll has come to it
    const aim = (i, t0, t = t0) => { const r = el.getBoundingClientRect(); let off = r.top > 0 ? r.top : Math.min(0, r.bottom - innerHeight); if (Math.abs(off) < 2) { off = 0; sit(i); } go = { i, off, y0: scrollY, y: scrollY, t, t0 }; }, to = i => { pick(i); hold = null; aim(i, performance.now()); }; // the section is only partly on the screen: the page first glides to where it stands whole
    for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, () => { if (go) free(); }, { passive: true, capture: true }); document.addEventListener('visibilitychange', () => { if (document.hidden && go) free(); }); // coming back never moves the page
    const open = () => { try { sessionStorage.work = cur; } catch {} }; picLink.addEventListener('click', open);
    rows.forEach((a, i) => { a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; if (go?.off && e.detail > 1) return e.preventDefault(); /* a double click while the page glides: the second one would land on a neighbour */ if (i === cur || !e.detail) return open(cur === i || pick(i)); e.preventDefault(); to(i); }); a.addEventListener('focus', () => { if (!away && a.matches(':focus-visible')) to(i); });
      a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') warm[i].to = 1; }); a.addEventListener('pointerleave', () => { warm[i].to = 0; }); });
    add({
      layout() { T.forEach(t => t.layout(S)); first = true; },
      before(V) {
        if (!go) return; if (Math.abs(scrollY - go.y) > 2) { if (V.now - go.t0 > 400) return free(); go.y = scrollY; go.late = V.now; return; } // right after the click it is only the space bar or the wheel still running out: the name keeps the glass, and the page goes on from where that ends
        if (go.late) { if (V.now - go.late < 60) return; aim(go.i, go.t0, V.now); }
        const { i, off, y0, t } = go, k = clamp((V.now - t) / (off ? 560 : 350)); if (off) scrollTo({ top: y0 + off * ease(k), behavior: 'instant' }); go.y = scrollY; if (k === 1) { go = null; sit(i); }
      },
      frame(V, v) {
        const r = held(el, v); if (!seen(r)) { first = true; hold = null; last = cur; return; } const i = now(r); if (hold && Math.sign(i - hold.n) !== Math.sign(hold.from - hold.n)) hold = null; if (!go && !hold && i !== last) { if (last >= 0 || i) pick(i, first); last = i; } // first: just come into sight, so glass and picture are set, not moved
        const top = el.firstElementChild.getBoundingClientRect().top; R = rows.map(a => a.getBoundingClientRect()); const a = R[cur]; y.to = a.top - top + a.height / 2; w.to = a.width; if (first) { y.set(y.to); w.set(w.to); first = false; } y.step(V.dt); w.step(V.dt);
        const gy = top + y.x, s = clamp(Math.abs(y.v) / (1500 * V.u)); T.forEach((q, n) => { const d = Math.abs(R[n].top + R[n].height / 2 - gy) / R[n].height; v.quads.push(q.quad(lerp(lerp(1, .5, ease(clamp(d))), 1, clamp(warm[n].step(V.dt)) * .7))); });
        const h = a.height * (1 + .24 * s); v.glass.push({ x: a.left + w.x / 2 + (1 - 1 / (1 + .03 * s)) * w.x, y: gy, w: w.x * (1 - .03 * s), h, r: h, bezel: a.height * .17, T: a.height * .15, K: .36, mag: 1.03, tint: .04, caus: 24 * V.u, causA: .26, bow: Math.max(7, 10 * V.u), light: lamp(a.left + w.x / 2, gy) });
      }
    });
    // back through "Work" in the menu of a project page: the list stands at the name that was opened, not at the first
    let i = 0; try { i = +sessionStorage.work || 0; if (location.hash === '#work') delete sessionStorage.work; } catch {} const again = () => { if (Math.abs(el.getBoundingClientRect().top) < 4) { pick(i, true); sit(i); first = true; } };
    if (i && location.hash === '#work' && performance.getEntriesByType('navigation')[0]?.type === 'navigate') { document.fonts.ready.then(() => requestAnimationFrame(again)); if (document.readyState !== 'complete') addEventListener('load', () => requestAnimationFrame(again), { once: true }); } }

  // -- 8 the letter: grey words turn to ink as they are read. Where all of it fits the window, all of it is ink once the section fills it --
  { const box = $('.letter'), sec = $('#about'), all = []; for (const p of $$('p', box)) { const t = p.textContent.split(/(\s+)/); p.textContent = ''; for (const w of t) if (/\S/.test(w)) { const s = document.createElement('span'); s.textContent = w; p.append(s); all.push(s); } else p.append(w); } let lit = 0;
    add({ frame(V) { const r = box.getBoundingClientRect(); if (r.top > V.H || r.bottom < 0 && lit === all.length) return; const from = innerHeight * .84, off = r.top - sec.getBoundingClientRect().top, end = from - r.height * .94, to = off + r.height < innerHeight * 1.05 ? Math.max(end, off + 12) : end, n = Math.round(clamp((from - r.top) / Math.max(1, from - to)) * all.length); while (lit < n) all[lit++].classList.add('lit'); while (lit > n) all[--lit].classList.remove('lit'); } }); }

  start();
}
