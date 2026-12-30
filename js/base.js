// Shared by every page: the floating menu, the phone menu, the light in the footer name, the picture viewer.
import { lens } from './lens.js?v=0d44506c';
import { back } from './back.js?v=0d44506c';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
addEventListener('keydown', e => { if (e.key === 'Tab') root.classList.add('by-key'); }, true); addEventListener('pointerdown', () => root.classList.remove('by-key'), true);

// menu: folds into a floating bar once the page has moved
const nav = $('.nav'), night = $('.night'), ads = $('.live .cat__wall');
if (nav) {
  const fold = () => { nav.classList.toggle('is-bar', scrollY > 60); const b = nav.getBoundingClientRect(); if (ads) { const r = ads.getBoundingClientRect(); nav.classList.toggle('on-ads', r.top < b.bottom && r.bottom > b.top); } if (night) nav.classList.toggle('on-dark', night.getBoundingClientRect().top < b.top + b.height * .5); }; // clearer while ads run behind it, dark over the end of the page
  addEventListener('scroll', fold, { passive: true }); addEventListener('resize', fold); fold();
  const g = document.createElement('div'); g.className = 'nav__g glass'; nav.prepend(g); const bend = () => lens(g, { bezel: g.offsetHeight * .36, bend: g.offsetHeight * .34, blur: 1.6, turn: true }); document.fonts.ready.then(bend); addEventListener('resize', bend);
}

// phone menu
const mb = $('.nav__btn'), sheet = $('.sheet'), mail = $('.sheet .btn--l');
if (mb && sheet) {
  const set = open => {
    mb.setAttribute('aria-expanded', open); mb.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    sheet.classList.toggle('is-open', open); sheet.inert = !open; document.documentElement.style.overflow = open ? 'hidden' : ''; if (open && mail) { mail.classList.add('glass'); lens(mail, { bezel: mail.offsetHeight * .33, bend: mail.offsetHeight * .29 }); }
  };
  set(false); const past = back(() => set(false), true), isOpen = () => sheet.classList.contains('is-open'), shut = () => { if (isOpen()) { set(false); past.out(); } };
  mb.addEventListener('click', () => { if (isOpen()) shut(); else { set(true); past.in(); } });
  sheet.addEventListener('click', e => { const a = e.target.closest('a'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; set(false); if (a.target || a.origin !== location.origin) return setTimeout(past.out, 300); // another site or a mail: first that, then the menu's step is taken back
    e.preventDefault(); past.drop(); location.replace(a.href); }); // a place on this site takes the menu's step, so Back leads from there straight to where the reader was
  addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen()) { shut(); mb.focus(); } });
  matchMedia('(min-width: 1024px) and (min-aspect-ratio: 1/1)').addEventListener('change', shut); // the same words as in the CSS that hides the menu
}

// footer: the outlined name lights up around the pointer; with no pointer the light walks across by itself
const name = $('.foot__name');
if (name) {
  const lit = $('.lit', name), foot = $('.foot'); let x = .5, y = .5, tx = .5, ty = .5, mouse = 0, on = false, raf = 0;
  const step = t => {
    if (t - mouse > 2600) { tx = .5 + .46 * Math.sin(t / 2600); ty = .5 + .2 * Math.cos(t / 1900); }
    x += (tx - x) * .08; y += (ty - y) * .08; lit.style.setProperty('--mx', x * 100 + '%'); lit.style.setProperty('--my', y * 100 + '%');
    raf = on ? requestAnimationFrame(step) : 0;
  };
  foot.addEventListener('pointermove', e => { const r = name.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; mouse = performance.now(); });
  if (calm) lit.style.setProperty('--mx', '30%');
  else new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) raf = requestAnimationFrame(step); }).observe(name);
}

// picture viewer: any <a data-zoom href="picture">; arrows and swipes go through the page's pictures
const zoom = $$('a[data-zoom]');
if (zoom.length && window.HTMLDialogElement) {
  const d = document.createElement('dialog'); d.className = 'view'; d.setAttribute('aria-label', 'Picture');
  d.tabIndex = -1; d.innerHTML = '<img alt=""><button class="view__x" type="button" aria-label="Close"></button><button class="view__a view__a--p" type="button" aria-label="Previous picture"></button><button class="view__a view__a--n" type="button" aria-label="Next picture"></button>';
  document.body.append(d); const im = $('img', d), past = back(() => d.close()); let i = 0, sx = null, opened = 0; const near = () => (window.visualViewport?.scale || 1) > 1.05; window.visualViewport?.addEventListener('resize', () => { d.style.touchAction = near() ? 'auto' : ''; }); // zoomed in, a finger moves the picture instead of changing it
  const show = n => { i = (n + zoom.length) % zoom.length; const t = $('img', zoom[i]); im.removeAttribute('src'); im.src = zoom[i].href; im.alt = t ? t.alt : ''; };
  zoom.forEach((a, n) => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); show(n); d.showModal(); past.in(); opened = performance.now(); if (!root.classList.contains('by-key')) d.focus(); $$('button', d).forEach(b => { b.classList.add('glass'); lens(b, { bezel: 17, bend: 15 }); }); }));
  d.addEventListener('click', e => { if (e.detail > 1 || performance.now() - opened < 400) return; if (e.target === d || e.target === im || e.target.closest('.view__x')) d.close(); });
  $('.view__a--p', d).addEventListener('click', () => show(i - 1)); $('.view__a--n', d).addEventListener('click', () => show(i + 1));
  addEventListener('keydown', e => { if (!d.open) return; if (e.key === 'ArrowLeft') show(i - 1); if (e.key === 'ArrowRight') show(i + 1); }); // on the window: Safari's Tab can leave the viewer without a focus
  d.addEventListener('pointerdown', e => { sx = e.isPrimary && !near() ? e.clientX : null; });
  d.addEventListener('pointerup', e => { if (sx === null) return; const dx = e.clientX - sx; if (Math.abs(dx) > 50 && e.pointerType === 'touch') show(i + (dx < 0 ? 1 : -1)); });
  d.addEventListener('close', () => { past.out(); zoom[i].focus({ preventScroll: true }); });
}
