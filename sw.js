/* Ascension service worker: the app opens instantly and offline.
   - The app itself (page, scripts, data, icons) is stored on install; a new version replaces it (bump VERSION).
   - Question pictures, solution pictures are stored the first time each is opened.
   - Requests to other sites (sign-in, online progress) are never touched. */
const VERSION = 'ascension-prime-1';
const SHELL = ['./', 'index.html', 'prime.js', 'merge.js', 'timing.js', 'lock.js', 'cloud.js', 'study-core.js', 'neet-syllabus.js', 'options.js', 'mastery.js', 'star.js', 'study.js', 'study.css', 'sky/sky.html', 'manifest.webmanifest', 'papers/mock.js', 'papers/figures.js', 
  'icons/logo.svg', 'icons/favicon-32.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'katex/katex.min.js', 'katex/katex.min.css', 'katex/mhchem.min.js',
  'katex/fonts/KaTeX_AMS-Regular.woff2', 'katex/fonts/KaTeX_Caligraphic-Bold.woff2', 'katex/fonts/KaTeX_Caligraphic-Regular.woff2', 'katex/fonts/KaTeX_Fraktur-Bold.woff2',
  'katex/fonts/KaTeX_Fraktur-Regular.woff2', 'katex/fonts/KaTeX_Main-Bold.woff2', 'katex/fonts/KaTeX_Main-BoldItalic.woff2', 'katex/fonts/KaTeX_Main-Italic.woff2',
  'katex/fonts/KaTeX_Main-Regular.woff2', 'katex/fonts/KaTeX_Math-BoldItalic.woff2', 'katex/fonts/KaTeX_Math-Italic.woff2', 'katex/fonts/KaTeX_SansSerif-Bold.woff2',
  'katex/fonts/KaTeX_SansSerif-Italic.woff2', 'katex/fonts/KaTeX_SansSerif-Regular.woff2', 'katex/fonts/KaTeX_Script-Regular.woff2', 'katex/fonts/KaTeX_Size1-Regular.woff2',
  'katex/fonts/KaTeX_Size2-Regular.woff2', 'katex/fonts/KaTeX_Size3-Regular.woff2', 'katex/fonts/KaTeX_Size4-Regular.woff2', 'katex/fonts/KaTeX_Typewriter-Regular.woff2'];
// some hosts answer page.html with a redirect to /page; a browser refuses to open a stored redirect, so only the page is kept
const plain = r => r.redirected ? r.blob().then(b => new Response(b, {status: r.status, headers: r.headers})) : r;
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(SHELL.map(f => fetch(f, {cache: 'no-cache'}).then(r => { if (!r.ok) throw new Error(f); return plain(r); }).then(r => c.put(f, r))))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'ascension-media-2').map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.hostname.endsWith('.supabase.co')) return;   // online progress: network only
  const media = /\.(png|jpe?g|pdf|woff2?)$/i.test(u.pathname) && !/\/(icons|katex)\//.test(u.pathname);
  if (media) {   // pictures, fonts: from storage if seen before, otherwise fetched once and kept
    e.respondWith(caches.open('ascension-media-2').then(c => c.match(e.request).then(hit => hit ||
      fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; }))));
    return;
  }
  // the app: answer from storage at once, refresh it in the background for next time
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, {ignoreSearch: true}).then(hit => {
    const net = fetch(e.request).then(r => { if (r.ok && u.origin === location.origin && !u.searchParams.has('code')) Promise.resolve(plain(r.clone())).then(k => c.put(e.request, k)); return r; }).catch(() => hit);
    return hit || net;
  })));
});
