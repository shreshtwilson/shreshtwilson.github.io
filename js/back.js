// An open ad, picture or phone menu is a step of its own in the browser's history: Back, or two fingers to the right, closes it
// and the page stays where it is, also when the window has been turned or made larger meanwhile. back(shut) gives { in, out, drop }:
// in() when it has opened, out() when it has been closed by hand, drop() when a link takes its place.
const here = () => history.state?.open; let now = null, once = false, covers = false;
addEventListener('popstate', () => {
  const shut = now, y = scrollY; now = null; shut?.(); setTimeout(() => { history.scrollRestoration = 'auto'; }, 80);
  if (covers) { covers = false; requestAnimationFrame(() => scrollTo({ top: y, behavior: 'instant' })); }
});
export function back(shut, cover = false) { // cover: it hides the whole page, as the phone menu does
  if (!once && here()) history.back(); once = true; // the page was loaded again while something was open
  return {
    in() { // the browser is told not to move the page on the way back: it would go to where the page stood before, and with a #section in the address to that section. Under the menu it may, because the step underneath is needed as it was once a link has been followed
      now = shut; covers = cover; try { if (location.hash) history.replaceState(history.state, '', location.pathname + location.search); if (!cover) history.scrollRestoration = 'manual'; history.pushState({ open: 1 }, ''); } catch {} history.scrollRestoration = 'auto';
    },
    out() { if (now !== shut) return; now = null; if (here()) history.back(); else covers = false; },
    drop() { now = null; covers = false; history.replaceState(null, ''); }
  };
}
