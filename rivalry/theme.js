// Rivalry is a page of the study app: the theme, the picture behind the page and its glass follow the app around it. Opened by itself, it goes to the app.
(() => {
  if (parent === window) return location.replace('../');
  const root = document.documentElement, out = parent.document.documentElement;
  const set = () => {
    const t = out.dataset.theme; root.dataset.theme = t === 'dark' ? 'dark' : 'light';
    const c = t === 'paper' ? { bg: '#f1e9da', card: '#fbf7ef', fill: 'rgba(120,96,60,.13)', line: 'rgba(90,70,40,.14)', ink: '#2b2620', muted: '#665c4c' } : null;
    ['bg', 'card', 'fill', 'line', 'ink', 'muted'].forEach(k => c ? root.style.setProperty('--' + k, c[k]) : root.style.removeProperty('--' + k));
    // a picture behind: this page lets it through, and takes the app's glass and inks as they are there
    const on = out.classList.contains('has-scene'), here = parent.document.getElementById('main'), css = here && parent.getComputedStyle(here); root.classList.toggle('over', on);
    ['g-card', 'g-row', 'g-float', 'g-dark', 'g-edge', 'g-blur', 'g-sh', 'p-muted', 'link', 'bad'].forEach(k => on && css ? root.style.setProperty('--on-' + k, css.getPropertyValue('--' + k)) : root.style.removeProperty('--on-' + k));
    // how much of this page lies under the app's bars and menu: #rv says it in its scroll-padding
    const pad = parent.getComputedStyle(frameElement); ['Top', 'Bottom', 'Left'].forEach(k => root.style.setProperty('--in-' + k.toLowerCase(), pad['scrollPadding' + k] === 'auto' ? '0px' : pad['scrollPadding' + k]));
  };
  set(); new MutationObserver(set).observe(out, { attributes: true, attributeFilter: ['data-theme', 'class', 'data-navc'] }); parent.matchMedia('(max-width:900px)').addEventListener('change', set); addEventListener('resize', set);
  // the first page (sign in, no connection) fills the window, with the menu floating over it
  const full = () => { frameElement.classList.toggle('full', document.body.classList.contains('gate')); set(); };
  addEventListener('DOMContentLoaded', () => { full(); new MutationObserver(full).observe(document.body, { attributes: true, attributeFilter: ['class'] }); });
})();
