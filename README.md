# Ascension Prime

NEET practice: past papers, mock tests, chapter practice with Mastered tests, a Study section with timers, and Review. Plain files, no build step. Runs in any browser and installs as an app.

```
index.html              the app and the NEET papers
papers/                 mock tests (mock.js), drawn figures (figures.js), question and solution pictures
prime.js                the one place for the online address and publishable key; empty means progress stays in the browser
cloud.js, merge.js      Continue with Google, saving online, joining two devices' progress
host.js, login.js/.css   login, not registered and joining pages; host.js holds what is Ascension's own
demo.js, sample.js      Look around first: the app with made-up progress that is never stored, and a tour
rivalry/                the Rivalry page; api.js talks to the backend, sample.js is a made-up pair
lock.js                 the closed page after a fall in Rivalry
study-core.js           Study rules: sessions, targets, productivity, weekly awards
study.js, study.css     the Study page and the session log
mastery.js, star.js     Mastered rules and star
options.js, timing.js   option order, question timers
neet-syllabus.js        NEET (UG) 2026 chapters
sw.js                   offline use; raise VERSION with every change
tests/                  node --test tests/
```

New papers: give every question `ch` (a chapter title from `neet-syllabus.js`) and `cls` (11 or 12), then run the tests. To have git run them on every commit: `git config core.hooksPath .githooks`.

Published by Cloudflare Pages on every push to `main`; `_headers` holds the page rules.

Without an address in `prime.js` the login button opens the app only on this computer (localhost), and Rivalry shows a made-up pair. Once there is an address, both use it. The backend answers `rv_load_progress` with `not registered` for an address that is not on the list and `not a member` for one that has not joined yet.
