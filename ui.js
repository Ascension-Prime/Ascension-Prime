/* Ascension: the smooth layer. It only redraws parts of screens that already exist; no rule, score or saved value is touched.
   Loaded after every other script, with ui.css. Remove the two tags from index.html and the app is as it was.
   Ideas from OpenSourceUI by Bidyut Kundu (https://opensourceui.in): sunrise horizon, event countdown, app dock, Apple notification,
   spotlight bar, expandable rows.
   Written again for this app in plain CSS and JavaScript; none of the library's code is used. */
(() => {
  document.documentElement.classList.add('ui');
  const EASE = 'cubic-bezier(.22,1,.36,1)', q = (s, r = document) => r.querySelector(s), qa = (s, r = document) => [...r.querySelectorAll(s)];
  const anim = (el, frames, ms, o) => calm() || !el.animate ? null : el.animate(frames, Object.assign({ duration: ms, easing: EASE }, o));
  const ic = (d, w = 1.75) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

  /* ================= the page's arrival ends once it has arrived ================= */
  const _go = go; let goT = 0;
  go = function () {
    const r = _go.apply(this, arguments); clearTimeout(goT);
    // the class goes once the page has arrived, so redrawing Today (a sync, a change) never raises the sun again
    goT = setTimeout(() => $('#main').classList.remove('pg-in'), 700); return r;
  };

  /* ================= the navigation: one pill glides to the chosen page (app dock) ================= */
  let pillAt = null;
  const inList = b => ({ x: b.offsetLeft, y: b.offsetTop, w: b.offsetWidth, h: b.offsetHeight });
  const put = (el, p) => { el.style.transform = `translate(${p.x}px,${p.y}px)`; el.style.width = p.w + 'px'; el.style.height = p.h + 'px'; };
  function placeNav(glide) {
    const list = q('#nav .navlist'); if (!list) return;
    let pill = q('.nav-pill', list); if (!pill) { pill = document.createElement('i'); pill.className = 'nav-pill'; pill.setAttribute('aria-hidden', 'true'); list.prepend(pill); }
    const cur = qa('.navbtn[aria-current=page]', list).find(b => b.offsetWidth);
    if (!cur) { pill.style.opacity = 0; pillAt = null; return; }
    const to = inList(cur), from = pillAt; pill.style.opacity = 1; put(pill, to); pillAt = to;
    if (glide && from && (from.x !== to.x || from.y !== to.y))
      anim(pill, [{ transform: `translate(${from.x}px,${from.y}px)`, width: from.w + 'px' }, { transform: `translate(${to.x}px,${to.y}px)`, width: to.w + 'px' }], 420);
  }
  new MutationObserver(() => placeNav(true)).observe($('#nav'), { childList: true });
  addEventListener('resize', () => placeNav(false));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placeNav(false));

  /* ================= clocks: only the digit that changes rolls (event countdown) ================= */
  function roll(box, text) {
    const old = box.dataset.t || ''; if (old === text) return; box.dataset.t = text;
    if (old.length !== text.length) { box.innerHTML = [...text].map(c => `<span class="rd${/\d/.test(c) ? '' : ' s'}"><i>${c}</i></span>`).join(''); return; }
    [...text].forEach((c, i) => {
      if (c === old[i]) return; const cell = box.children[i]; qa('.out', cell).forEach(x => x.remove());
      const was = cell.firstElementChild, now = document.createElement('i'); now.textContent = c; cell.prepend(now); if (!was) return;
      if (calm() || document.hidden) return was.remove();
      was.className = 'out';
      anim(now, [{ transform: 'translateY(-70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 340);
      const a = anim(was, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(70%)', opacity: 0 }], 340, { fill: 'forwards' }); a.onfinish = a.oncancel = () => was.remove();
    });
  }
  // the app keeps writing the time into its own element; the rolling copy beside it follows
  function mirror(src) {
    if (!src || src.dataset.rolled) return; src.dataset.rolled = 1; src.classList.add('u-src');
    const m = document.createElement(src.tagName); m.className = 'roll'; m.setAttribute('aria-hidden', 'true'); src.after(m); roll(m, src.textContent);
    new MutationObserver(() => roll(m, src.textContent)).observe(src, { childList: true, characterData: true, subtree: true });
  }

  /* ================= Today: a horizon whose sun climbs with the day's study ================= */
  const part = h => h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 16 ? 'day' : h >= 16 && h < 19 ? 'dusk' : 'night';
  function horizon(p) {
    const stars = [[96, 34], [210, 72], [330, 26], [455, 58], [560, 22], [690, 84], [742, 30], [905, 52], [1010, 24], [1120, 66], [1168, 28], [268, 110], [618, 118]];
    const y = 176 - Math.min(1, p) * 128;   // on the ridge at nothing studied, high above it at the full target
    return `<svg class="hz" viewBox="0 0 1200 240" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      <defs><linearGradient id="hzs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="s0"/><stop offset=".62" class="s1"/><stop offset="1" class="s2"/></linearGradient></defs>
      <rect width="1200" height="240" fill="url(#hzs)"/>
      <g class="hz-stars">${stars.map(([x, b], i) => `<circle cx="${x}" cy="${b}" r="${i % 3 ? 1 : 1.5}"/>`).join('')}</g>
      <g class="hz-sun" style="--y:${y.toFixed(1)}px"><circle class="halo" r="46"/><circle class="disc" r="24"/></g>
      <path class="r1" d="M0 206c60-10 110-22 176-20 78 2 118 16 190 6 82-12 128-44 206-52 46-4 74 14 112 8 52-8 84-54 138-72 34-12 58 10 92 24 44 18 80 8 120 26 60 26 104 34 166 40v74H0Z"/>
      <path class="r2" d="M0 222c80-8 150-16 236-12 92 4 150 10 238-4 70-12 112-30 176-32 60-2 92 18 150 6 62-12 98-62 158-72 40-6 64 26 104 40 46 16 86 22 138 32v60H0Z"/>
      <path class="r3" d="M0 234c110-10 220-10 330-8 150 2 260 2 390-14 90-10 150-26 230-22 90 4 160 20 250 18v32H0Z"/></svg>`;
  }
  const dayLeft = () => { const n = new Date(), e = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), s = Math.max(0, Math.floor((e - n) / 1000)), p = x => String(x).padStart(2, '0'); return p(Math.floor(s / 3600)) + 'h ' + p(Math.floor(s / 60) % 60) + 'm ' + p(s % 60) + 's'; };
  const _today = VIEWS.today;
  VIEWS.today = a => {
    const t = today(), p = S.study ? StudyCore.minutesOn(S, t, Date.now()) / StudyCore.target(S, t) : 0, full = dayPct(t) === 100;
    return _today(a).replace('<header class="page-head dash-head">', `<header class="page-head dash-head hero" data-sky="${part(new Date().getHours())}">${horizon(p)}`)
      .replace('</header>', `${full ? '' : `<div class="dayend" role="timer" aria-live="off"><span>Day ends in</span><b data-dayleft>${dayLeft()}</b></div>`}</header>`)
      .replace(/(<span class="qc-go">[^<]*)<svg.*?<\/svg>/g, `$1${ic('<path class="go-l" pathLength="1" d="M5 12h13.5"/><path class="go-c" d="m13 6 6 6-6 6"/>')}`);
  };
  setInterval(() => { const d = q('[data-dayleft]'); if (d && !document.hidden) d.textContent = dayLeft(); }, 1000);

  // the two bubbles fill as the work is done, in pale ink until the task is finished
  const _sheet = window.studySheet, FX = typeof FX_MIN === 'number' ? FX_MIN : 0;
  if (_sheet) window.studySheet = (t, W, b1, b2) => {
    const v = [StudyCore.minutesOn(S, t) / StudyCore.target(S, t), (Math.min(W.qa, DAILY_Q) + Math.min(W.fa || 0, FX)) / (DAILY_Q + FX)]; let i = 0;
    return _sheet(t, W, b1, b2).replace(/<span class="bub ([a-z]*)"><\/span>/g, (m, c) => { const x = v[i++]; return c || x === undefined ? m : `<span class="bub fillup" style="--p:${Math.round(Math.min(1, x) * 100)}%"></span>`; });
  };

  /* ================= notes arrive as notifications ================= */
  const leave = n => { if (!n.isConnected || n.dataset.off) return; n.dataset.off = 1; const a = anim(n, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-10px) scale(.96)', opacity: 0 }], 220, { fill: 'forwards' }); a ? a.onfinish = () => n.remove() : n.remove(); };
  plainToast = function (t) {
    const n = document.createElement('div'); n.className = 'toast-plain note-n'; n.innerHTML = `<span class="nn-ic"><span class="mark" data-mark="stack"></span></span><div><p><b>Ascension</b><small>now</small></p><span class="nn-t"></span></div><button type="button" class="nn-x" aria-label="Dismiss">${ic('<path d="M7 7l10 10M17 7 7 17"/>', 2)}</button>`;
    q('.nn-t', n).textContent = t; q('.nn-x', n).onclick = () => leave(n); $('#toasts').appendChild(n);
    let left = 4800, at = Date.now(), tm = setTimeout(() => leave(n), left);
    n.onpointerenter = () => { clearTimeout(tm); left -= Date.now() - at; }; n.onpointerleave = () => { at = Date.now(); tm = setTimeout(() => leave(n), Math.max(900, left)); };
  };

  /* ================= rows open and close smoothly ================= */
  const grow = (el, open) => {
    if (open) el.hidden = false; const h = el.offsetHeight, cs = getComputedStyle(el), shut = { height: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 }, full = { height: h + 'px', paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, opacity: 1 };
    el.getAnimations().forEach(a => a.cancel()); el.style.overflow = 'hidden';
    const a = anim(el, open ? [shut, full] : [full, shut], open ? 340 : 240), end = () => { el.style.overflow = ''; if (!open) el.hidden = true; };
    a ? a.onfinish = end : end();
  };
  ACT.info = el => { const b = el.parentNode.querySelector('.qrow-body'), open = el.getAttribute('aria-expanded') === 'true'; el.setAttribute('aria-expanded', !open); grow(b, !open); };

  /* ================= Ctrl K: the selection glides (spotlight bar) ================= */
  const L = $('#ck-list');
  if (L) {
    const g = document.createElement('i'); g.className = 'ck-glide'; g.setAttribute('aria-hidden', 'true'); L.before(g);
    let seen = false;
    const move = jump => { const s = q('li[aria-selected=true]', L); if (!s || $('#cmdk').hidden) { g.style.opacity = 0; seen = false; return; }
      g.style.transition = jump || !seen ? 'none' : ''; g.style.opacity = 1; g.style.width = s.offsetWidth + 'px'; g.style.height = s.offsetHeight + 'px'; g.style.transform = `translate(${s.offsetLeft}px,${s.offsetTop - L.scrollTop}px)`;
      if (!seen) { void g.offsetWidth; seen = true; } };
    new MutationObserver(() => move()).observe(L, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
    new MutationObserver(() => move()).observe($('#cmdk'), { attributes: true, attributeFilter: ['hidden'] });
    L.addEventListener('scroll', () => move(true), { passive: true });
  }

  /* ================= the first screen stands on the same horizon ================= */
  const sky = () => `<div class="gate-sky" data-sky="${part(new Date().getHours())}">${horizon(.55)}</div>`, _setup = VIEWS.setup;
  VIEWS.setup = a => { const h = _setup(a); return h && sky() + h; };
  // where there is a login page (login.js), it covers the app
  if (window.Login) { const under = () => { const b = q('body>.lg'); if (b && !q('.gate-sky', b)) b.insertAdjacentHTML('afterbegin', sky()); }; under(); new MutationObserver(under).observe(document.body, { childList: true }); }

  /* ================= after every render ================= */
  const _render = render;
  render = function () { const r = _render.apply(this, arguments); qa('[data-dayleft]').forEach(mirror); return r; };
  if (S) render(); placeNav(false);
})();
