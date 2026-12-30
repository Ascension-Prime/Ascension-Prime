/* Ascension: the backgrounds of Settings → Background: their pictures, their light and their sound. No rule, score or saved answer is touched.
   Blossom breeze, Garden butterflies, Koi pond, Paper planes, Snowfall and Sunrise horizon follow the OpenSourceUI backgrounds of the same names by
   Bidyut Kundu (https://opensourceui.in). Drawn again for this app; none of the library's code is used. Soft snow is this app's own.
   A scene is make(w, h, rnd) → { skin(theme | 'auto', sharpness), hour(0 to 24), step(dt, t, hand), draw(g, t, look), tap(x, y)?, warm(), close() } and knows nothing about the app.
   Its sound is sound(audioContext, output) → { plan(until), tone(0 day to 1 night) }. */
(() => {
  /* ---------- numbers ---------- */
  const TAU = Math.PI * 2, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, p) => a + (b - a) * p;
  const ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
  const many = (n, f) => Array.from({ length: Math.round(n) }, (_, i) => f(i));

  /* ---------- colour: blended in OKLab, so no gradient turns grey or shows a seam ---------- */
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const ink = (c, a) => `rgba(${rgb(c)},${a})`;
  const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  const gam = v => Math.round(255 * clamp(v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055, 0, 1));
  const lab = c => { const [r, g, b] = rgb(c).map(lin), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [.2104542553 * l + .793617785 * m - .0040720468 * s, 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, .0259040371 * l + .7827717662 * m - .808675766 * s]; };
  const unlab = ([L, a, b]) => { const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(gam); };
  const blend = (a, b, p) => { const x = lab(a), y = lab(b); return '#' + unlab(x.map((v, i) => mix(v, y[i], p))).map(v => v.toString(16).padStart(2, '0')).join(''); };
  // fills a gradient from [position, colour, alpha] stops, rounding off the corner at every stop
  const pour = (gr, stops) => { const N = 48, S = stops.map(([p, c, a = 1]) => [p, [...lab(c), a]]);
    let q = many(N + 1, i => { const p = i / N, j = Math.max(1, S.findIndex(s => s[0] >= p)), a = S[j - 1], b = S[j] || a, k = clamp((p - a[0]) / (b[0] - a[0] || 1), 0, 1); return a[1].map((v, n) => mix(v, b[1][n], k)); });
    for (let r = 0; r < 14; r++) q = q.map((v, i) => i && i < N ? v.map((x, n) => (q[i - 1][n] + 2 * x + q[i + 1][n]) / 4) : v);
    q.forEach((v, i) => gr.addColorStop(i / N, `rgba(${unlab(v)},${clamp(v[3], 0, 1)})`)); return gr; };
  const down = (g, y0, y1, stops) => pour(g.createLinearGradient(0, y0, 0, y1), stops);

  /* ---------- drawing ---------- */
  const sheet = (w, h, k, f) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * k)); c.height = Math.max(1, Math.ceil(h * k)); const g = c.getContext('2d'); g.scale(k, k); f(g); return c; };
  const at = (g, x, y, a, sx, sy, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(sx, sy); f(); g.restore(); };
  // a round of light: full to `hard`, then a bell curve down to nothing, so it has no rim
  const bell = (gr, c, hard = 0) => { for (let i = 0; i <= 16; i++) { const p = i / 16; gr.addColorStop(mix(hard, 1, p), ink(c, (1 - p * p) ** 2)); } return gr; };
  const blot = (c, hard = 0, s = 128) => sheet(s, s, 1, g => { g.fillStyle = bell(g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2), c, hard); g.fillRect(0, 0, s, s); });
  const dab = (g, b, x, y, rx, ry, a) => { if (a <= .003) return; g.globalAlpha = Math.min(1, a); g.drawImage(b, x - rx, y - ry, rx * 2, ry * 2); g.globalAlpha = 1; };
  // out-of-focus copy: halved n times and brought back up
  const haze = (c, n) => { const steps = [c]; for (let i = 0; i < n; i++) { const p = steps[i]; steps.push(sheet(Math.max(1, p.width / 2), Math.max(1, p.height / 2), 1, g => g.drawImage(p, 0, 0, Math.max(1, p.width / 2), Math.max(1, p.height / 2)))); }
    let q = steps[n]; for (let i = n - 1; i >= 0; i--) { const s = steps[i], b = q; q = sheet(s.width, s.height, 1, g => { g.imageSmoothingQuality = 'high'; g.drawImage(b, 0, 0, s.width, s.height); }); } return q; };
  // seamless noise, and a cloud coloured from it: lit where it faces up, shaded below
  const field = (w, h, R, cells, rows, oct = 5) => { const n = new Float32Array(w * h);
    for (let o = 0, amp = 1; o < oct; o++, amp *= .5) { const cx = cells << o, cy = rows << o, gx = new Float32Array(cx * cy), gy = new Float32Array(cx * cy); for (let i = 0; i < cx * cy; i++) { const a = R() * TAU; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
      const f = x => x * x * x * (x * (x * 6 - 15) + 10), d = (i, j, x, y) => { const q = (j % cy) * cx + i % cx; return gx[q] * x + gy[q] * y; };
      for (let y = 0; y < h; y++) { const v = y / h * cy, j = v | 0, fy = v - j, sy = f(fy); for (let x = 0; x < w; x++) { const u = x / w * cx, i = u | 0, fx = u - i, sx = f(fx); n[y * w + x] += amp * mix(mix(d(i, j, fx, fy), d(i + 1, j, fx - 1, fy), sx), mix(d(i, j + 1, fx, fy - 1), d(i + 1, j + 1, fx - 1, fy - 1), sx), sy); } } }
    return { n, w, h }; };
  const tint = ({ n, w, h }, lit, shade, relief, mask) => sheet(w, h, 1, g => { const im = g.createImageData(w, h), A = rgb(shade), B = rgb(lit), d = Math.max(2, Math.round(h / 36));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, q = i * 4, l = clamp(.55 + (n[Math.min(h - 1, y + d) * w + x] - n[Math.max(0, y - d) * w + x]) * relief, 0, 1); for (let c = 0; c < 3; c++) im.data[q + c] = mix(A[c], B[c], l); im.data[q + 3] = 255 * clamp(mask(n[i], y / h, x / w), 0, 1); }
    g.putImageData(im, 0, 0); });
  // lays a seamless strip across the page at any offset
  const drift = (g, c, x, y, W, H, w, a = 1) => { g.globalAlpha = a; x = Math.round((((x % W) - W) % W) * 2) / 2; for (; x < w; x += W) g.drawImage(c, x, y, W, H); g.globalAlpha = 1; };

  /* ---------- the time of day: a scene has a set of moods, and Auto pours one into the next as the hours pass ---------- */
  const HOURS = [[0, 'night'], [4.4, 'night'], [5.6, 'dawn'], [6.9, 'light'], [9.5, 'day'], [15.5, 'day'], [17.5, 'golden'], [18.7, 'sunset'], [19.7, 'dusk'], [21.2, 'night'], [24, 'night']];
  // an exact mix of two moods: numbers, colours and pictures alike, so the light never jumps
  const pots = {};
  const fuse = (a, b, p, key = '') => { if (a === b) return a; if (typeof a === 'number') return mix(a, b, p); if (typeof a === 'string') return blend(a, b, p); if (Array.isArray(a)) return a.map((x, i) => fuse(x, b[i], p, key + '/' + i));
    if (a instanceof HTMLCanvasElement) { const c = pots[key] || (pots[key] = document.createElement('canvas')), g = c.getContext('2d'); if (c.width !== a.width || c.height !== a.height) { c.width = a.width; c.height = a.height; } g.globalCompositeOperation = 'copy'; g.globalAlpha = 1 - p; g.drawImage(a, 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = p; g.drawImage(b, 0, 0, c.width, c.height); return c; }
    return Object.fromEntries(Object.keys(a).map(k => [k, fuse(a[k], b[k], p, key + '/' + k)])); };
  const free = a => { if (a instanceof HTMLCanvasElement) a.width = a.height = 0; else if (a && typeof a === 'object') Object.values(a).forEach(free); };
  // `s` is how much of a night a mood is, `star` how clearly the stars show; the hours are described as a step between two known moods plus what differs
  const days = (L, more) => { [['light', 0], ['paper', 0], ['dark', 1]].forEach(([n, s]) => { L[n].s = s; L[n].star = L[n].star || 0; }); for (const n in more) { const [a, b, p, own] = more[n]; L[n] = { ...fuse(L[a], L[b], p), ...own }; } return L; };
  // sun and moon on their way over; each path is [x at rise, x at set, y at the horizon, y at its highest], in parts of the page
  const orbit = (day, w, h, sun, moon) => day === null ? null : [[12.5, 13, sun, -.5, .08], [.5, 9.6, moon, 0, .3]].map(([top, len, P, a, b], i) => { const x = (day - top + 36) % 24 - 12, up = Math.cos(Math.min(Math.PI, Math.abs(x) / len * Math.PI)); return { moon: i === 1, up, x: w * mix(P[0], P[1], .5 + x / len), y: h * mix(P[2], P[3], up), sky: ease(a, b, up) }; }).filter(q => q.sky > 0);
  // light is added on a dark sky and laid over a bright one
  const shine = (g, b, x, y, rx, ry, a, s) => { if (s < 1) dab(g, b, x, y, rx, ry, a * (1 - s)); if (s > 0) { g.globalCompositeOperation = 'screen'; dab(g, b, x, y, rx, ry, a * s); g.globalCompositeOperation = 'source-over'; } };
  const dot = blot('#ffffff'), moonFace = sheet(256, 256, 1, g => { g.drawImage(blot('#eef2ff', .86, 256), 0, 0); g.globalCompositeOperation = 'source-atop'; [[88, 84, 62, .3], [156, 100, 48, .2], [104, 160, 66, .24], [182, 168, 40, .16]].forEach(([x, y, s, a]) => dab(g, blot('#9fb0d8'), x, y, s, s, a)); });
  const heaven = (w, h, n) => { const R = seeded(60493); return many(n, () => ({ x: R() * w, y: R() ** 1.4 * h, s: mix(.5, 1.3, R() ** 3), k: R() * TAU, v: mix(.2, .65, R()) })); };
  const twinkle = (g, t, list, h, a) => { if (a > .01) list.forEach(s => dab(g, dot, s.x, s.y, s.s * 1.8, s.s * 1.8, a * (.25 + .45 * (.5 + .5 * Math.sin(t * s.v + s.k))) * (1 - s.y / h))); };
  // holds the moods a scene needs now, builds the next one piece by piece, and lets go of the rest
  const develop = s => { const made = {}; let A, sharp = 1, day = null, seg = 0, mark = -1, last = 0, job = null;
    const mood = n => { if (!made[n]) { const it = job && job.n === n ? job.it : s.skin(s.LOOK[n], sharp); if (job && job.n === n) job = null; let r; do r = it.next(); while (!r.done); made[n] = r.value; } return made[n]; };
    const keep = list => { for (const n in made) if (!list.includes(n)) { free(made[n]); delete made[n]; } }, next = () => (HOURS[seg + 1] || HOURS[1])[1];
    return {
      skin(T, k) { if (k !== sharp) { sharp = k; job = null; keep([]); } seg = 0; if (T !== 'auto') { day = null; job = null; A = mood(T); keep([T]); } },
      hour(v) { day = v; const j = Math.max(1, HOURS.findIndex(q => q[0] > v)), [a, from] = HOURS[j - 1], [b, to] = HOURS[j], p = (v - a) / (b - a), m = Math.round(p * 1500), now = performance.now();
        if (j !== seg || m !== mark && now - last > 28) { const turn = j !== seg; seg = j; mark = m; last = now; A = fuse(mood(from), mood(to), p); if (turn) keep([from, to, next()]); } return A.C.s; },
      warm() { if (day === null) return; const n = next(); if (made[n]) return; if (!job || job.n !== n) job = { n, it: s.skin(s.LOOK[n], sharp) }; const r = job.it.next(); if (r.done) { made[n] = r.value; job = null; } },
      close() { job = null; keep([]); }, step: s.step, tap: s.tap, draw(g, t, look) { s.draw(g, t, look, A, day); } }; };

  /* ---------- the sound room: everything heard is made here, from noise and pure tones ---------- */
  function studio(ac, out, voice) {
    const gate = ac.createGain(); gate.gain.value = voice.loud; gate.connect(out); out = gate; // so that every scene is equally loud
    const rate = ac.sampleRate, n = rate * 9 | 0, lap = rate >> 1, noise = ac.createBuffer(2, n, rate), turns = [], clocks = [], rnd = (a, b) => mix(a, b, Math.random());
    for (let c = 0; c < 2; c++) { const d = noise.getChannelData(c), a = new Float32Array(n + lap); let p = 0, q = 0, s = 0;
      for (let i = -4000; i < a.length; i++) { const x = Math.random() * 2 - 1; p = .99765 * p + x * .099046; q = .963 * q + x * .2965164; s = .57 * s + x * 1.0526913; if (i >= 0) a[i] = (p + q + s + x * .1848) * .14; }
      for (let i = 0; i < n; i++) d[i] = i < lap ? a[i] * Math.sqrt(i / lap) + a[n + i] * Math.sqrt(1 - i / lap) : a[i]; } // the end runs into the start, so the loop has no seam
    const k = { ac, out, rnd,
      pass(type, f, q = .5) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; },
      level(v) { const g = ac.createGain(); g.gain.value = v; return g; },
      side(v) { const p = ac.createStereoPanner(); p.pan.value = v; return p; },
      chain: (...a) => a.reduce((x, y) => (x.connect(y), y)),
      sway(param, by, hz) { const o = ac.createOscillator(), g = k.level(by); o.frequency.value = hz; o.connect(g); g.connect(param); o.start(); },
      // a steady breath of noise through the given filters
      air(v, ...via) { const s = ac.createBufferSource(), g = k.level(v); s.buffer = noise; s.loop = true; k.chain(s, ...via, g); s.start(0, rnd(0, 8)); return g; },
      // a swell that gathers gently, turns over and draws back slowly
      swell(at, long, turn, lo, hi, peak, to, type = 'lowpass') { const s = ac.createBufferSource(), f = k.pass(type, lo, type === 'lowpass' ? .5 : .7), g = k.level(0); s.buffer = noise; s.loop = true; f.frequency.setValueAtTime(lo, at); f.frequency.exponentialRampToValueAtTime(hi, at + long * turn); f.frequency.exponentialRampToValueAtTime(lo * 1.1, at + long);
        g.gain.setValueCurveAtTime(Float32Array.from({ length: 128 }, (_, i) => { const x = i / 127, u = x < turn ? x / turn : 1 - (x - turn) / (1 - turn); return peak * (x < turn ? u * u * (3 - 2 * u) : u ** 2); }), at, long); k.chain(s, f, g, k.side(rnd(-.45, .45)), to); s.start(at, rnd(0, 8)); s.stop(at + long + .05); },
      // one struck or sung note: [ratio, loudness, seconds] for each overtone
      note(at, f, v, parts, to, pan = 0, soft = .006) { const p = k.side(pan); p.connect(to); parts.forEach(([r, a, d]) => { const o = ac.createOscillator(), g = k.level(0); o.frequency.value = f * r; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v * a, at + soft); g.gain.setTargetAtTime(0, at + soft, d / 5); k.chain(o, g, p); o.start(at); o.stop(at + soft + d * 1.6); }); },
      // a loop of many tiny sounds, each written so that it wraps round the end
      tape(sec, write) { const N = rate * sec | 0, b = ac.createBuffer(2, N, rate), L = b.getChannelData(0), Q = b.getChannelData(1), s = ac.createBufferSource(); write((t, dur, f, pan = 0) => { const i0 = t * rate | 0, m = dur * rate | 0, l = Math.cos((pan + 1) * Math.PI / 4), r = Math.sin((pan + 1) * Math.PI / 4); for (let j = 0; j < m; j++) { const v = f(j / rate), i = (i0 + j) % N; L[i] += v * l; Q[i] += v * r; } }, sec); s.buffer = b; s.loop = true; s.start(0, rnd(0, sec)); return s; },
      // a soft, dark room for sounds that come from far off
      room(sec, f = 2600) { const N = rate * sec | 0, b = ac.createBuffer(2, N, rate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < N; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / N) ** 3 * Math.min(1, i / (rate * .012)); } const v = ac.createConvolver(), i = k.level(1); v.buffer = b; k.chain(i, k.pass('lowpass', f), v, out); return i; },
      every(a, b, f, first = rnd(1, a)) { clocks.push({ at: ac.currentTime + first, a, b, f }); },
      // a setting that goes with the light: one value by day, another by night
      hours(param, day, night) { turns.push([param, day, night]); } };
    voice(k);
    let fresh = true;
    return { plan(until) { clocks.forEach(c => { c.at = Math.max(c.at, ac.currentTime + .05); while (c.at < until) { c.f(c.at); c.at += rnd(c.a, c.b); } }); },
      tone(s) { turns.forEach(([p, d, e]) => { if (fresh) p.value = mix(d, e, s); p.setTargetAtTime(mix(d, e, s), ac.currentTime, 1.5); }); fresh = false; } };
  }

  const SCENES = {};

  /* ---------- blossom breeze: a cherry branch against a soft spring sky, petals at three depths of focus ---------- */
  SCENES.blossom = (() => {
  function scene(w, h, R) {
    const S = clamp(Math.min(w / 1250, h / 700), .55, 1.25), BW = 780, BH = 470, OX = 720, OY = 50, CW = Math.max(1200, w);
    const sky = [field(512, 160, R, 3, 2), field(512, 160, R, 3, 2)];
    const LOOK = {
      light: { sky: ['#cddcee', '#e6e2ee', '#f8e6e6', '#fdf1ea'], sun: '#ffeef0', lit: '#fffafa', shade: '#ecccd8', bark: ['#6d5557', '#a58a88'], heart: '#e58aa6', mid: '#f7bfd0', rim: '#fff1f4', under: '#e79ab2', leaf: '#b98f7c', orb: '#ffffff', a: 1 },
      paper: { sky: ['#e3cda9', '#ecd9ba', '#f5e6cd', '#fbf1df'], sun: '#fff6dc', lit: '#fffaf0', shade: '#e3c5a4', bark: ['#6e523f', '#a88a70'], heart: '#d98a86', mid: '#f0bfb2', rim: '#fff3e6', under: '#d99d90', leaf: '#a98a58', orb: '#fffaf0', a: 1 },
      dark: { sky: ['#090c1b', '#161731', '#2a2141', '#40294a'], sun: '#cdb4e8', lit: '#77608f', shade: '#241f3c', bark: ['#241b27', '#6a5262'], heart: '#a9526f', mid: '#cf8aa2', rim: '#efc9d6', under: '#87455f', leaf: '#5d4650', orb: '#c9a4cc', a: .92 } };
    days(LOOK, {
      dawn: ['light', 'dark', .6, { sky: ['#222a58', '#544a80', '#a07898', '#ecb0a0'], sun: '#ffc0a4', lit: '#e8b4b4', shade: '#6c5480', s: .7, star: .25 }],
      day: ['light', 'light', 0, { sky: ['#8fbfe8', '#b9d8f0', '#dcebf4', '#f4f3ee'], sun: '#fffbee', lit: '#ffffff', shade: '#cfdcec' }],
      golden: ['light', 'paper', .55, { sky: ['#b4c0dc', '#ecd0c0', '#fbd5a8', '#ffe2b4'], sun: '#ffdc9c', lit: '#fff4e2', shade: '#e8bda6' }],
      sunset: ['light', 'dark', .42, { sky: ['#5f639c', '#a880ac', '#e89a92', '#ffbe8c'], sun: '#ffb27c', lit: '#ffd0b8', shade: '#a87496', s: .55 }],
      dusk: ['light', 'dark', .82, { sky: ['#141838', '#37305c', '#6c4a74', '#a8697a'], sun: '#e89aa0', s: .9, star: .4 }],
      night: ['dark', 'dark', 0, { sky: ['#070b1e', '#111838', '#1c2650', '#2b3866'], sun: '#b4c4f0', lit: '#6d7db0', shade: '#1c2546', star: 1 }] });
    const stars = heaven(w, h * .8, 70);
    // the branch: one long limb from the top right, and the twigs that leave it
    const bez = (a, b, c, t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; };
    const main = [[50, -40], [-250, -30], [-610, 150]], on = t => bez(...main, t);
    const limbs = [[...main, 15, 2.2], [on(.14), [-110, 70], [-120, 215], 6.5, 1.3], [on(.32), [-240, 120], [-335, 285], 7, 1.3], [on(.5), [-370, 0], [-540, -8], 4.6, 1.1], [on(.6), [-430, 130], [-440, 250], 4.6, 1], [on(.76), [-540, 160], [-590, 270], 3.4, .9]].map(([a, b, c, p, q]) => ({ pts: many(41, i => bez(a, b, c, i / 40)), p, q }));
    const seat = many(42, i => { const l = limbs[i % limbs.length], j = Math.round(mix(i % limbs.length ? 9 : 14, 40, Math.pow(R(), .7))); return { at: l.pts[j], n: 2 + Math.floor(R() * 4), k: R() }; });
    const bloom = seat.flatMap(s => many(s.n, () => { const a = R() * TAU, d = Math.sqrt(R()) * 25; return { x: s.at[0] + Math.cos(a) * d, y: s.at[1] + Math.sin(a) * d * .85 + 4, a: R() * TAU, s: mix(.5, .98, R()), q: mix(.6, 1, R()), t: (R() - .5) * 2, back: R() < .38 }; })).sort((a, b) => b.back - a.back);
    const buds = limbs.flatMap(l => many(4, i => ({ at: l.pts[Math.round(mix(24, 40, i / 3))], a: (R() - .5) * 1.1, s: mix(.5, .9, R()), l: R() < .35 })));
    const orbs = many(11, () => ({ x: R(), y: mix(.05, .95, R()), r: mix(24, 86, R() * R()) * S, k: R() * TAU, a: mix(.1, .3, R()) }));
    const born = (p, first) => { const z = R(); return Object.assign(p, { z, near: z > .93, s: z > .93 ? mix(1.9, 2.8, R()) : mix(.3, .92, z), x: first ? R() * w * 1.1 : R() < .5 ? w - R() * 520 * S : R() * w * 1.2, y: first ? R() * h : -30 - R() * 80, vx: -18, vy: 16, a: R() * TAU, va: (R() - .5) * .9, f: R() * TAU, vf: mix(.6, 1.7, R()), k: R() * TAU, c: R() < .5 ? 0 : 1, age: 0 }); };
    const P = many(clamp(w * h / 24000, 18, 52), () => born({}, true)); let breeze = 0;
    const petalPath = g => { g.beginPath(); g.moveTo(0, 13); g.bezierCurveTo(-7, 9, -12.5, -3, -8, -10); g.bezierCurveTo(-6, -13, -2.6, -12.6, 0, -9.4); g.bezierCurveTo(2.6, -12.6, 6, -13, 8, -10); g.bezierCurveTo(12.5, -3, 7, 9, 0, 13); };
    return { LOOK,
      *skin(C, k) { const kk = k * S;
        const petal = [[C.mid, C.rim], [C.under, C.mid]].map(([a, b]) => sheet(48, 48, 3, g => { g.translate(24, 24); petalPath(g); g.fillStyle = pour(g.createLinearGradient(-3, 13, 4, -13), [[0, a], [.45, blend(a, b, .55)], [1, b]]); g.fill(); g.save(); g.clip(); g.fillStyle = pour(g.createLinearGradient(-10, 0, 10, 0), [[0, C.heart, .22], [.5, C.rim, 0], [1, C.rim, .3]]); g.fillRect(-14, -14, 28, 28); g.restore(); }));
        yield; const flower = [0, 1].map(back => sheet(64, 64, 3, g => { g.translate(32, 32);
          for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * TAU / 5 + .1); g.shadowColor = ink(C.heart, .3); g.shadowBlur = 7; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-9, -5, -15, -17, -8.5, -24); g.bezierCurveTo(-6, -27, -2.4, -26, 0, -22.6); g.bezierCurveTo(2.4, -26, 6, -27, 8.5, -24); g.bezierCurveTo(15, -17, 9, -5, 0, 0); g.fillStyle = pour(g.createRadialGradient(0, 0, 0, 0, 0, 27), back ? [[0, C.heart], [.5, C.under], [1, C.mid]] : [[0, C.heart], [.3, C.mid], [.72, C.rim], [1, C.rim]]); g.fill(); g.restore(); }
          g.lineWidth = .7; for (let i = 0; i < 13; i++) { const a = i * TAU / 13 + (i % 2) * .1, d = 6.5 + (i * 7 % 5) * .8; g.strokeStyle = ink(C.heart, .55); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * d, Math.sin(a) * d); g.stroke(); g.fillStyle = blend('#efbd62', '#e0b673', C.s); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 1.05, 0, TAU); g.fill(); } }));
        yield; const branch = sheet(BW, BH, kk, g => { g.translate(OX, OY); g.lineCap = 'round';
          limbs.forEach(({ pts, p, q }) => [[C.bark[0], 1, 0], [C.bark[1], .42, -.22]].forEach(([c, f, up]) => { g.strokeStyle = c; for (let i = 1; i < pts.length; i++) { const wd = mix(p, q, (i / 40) ** .7); g.lineWidth = wd * f; g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1] + wd * up); g.lineTo(pts[i][0], pts[i][1] + wd * up); g.stroke(); } }));
          buds.forEach(b => at(g, b.at[0], b.at[1] + 6, b.a, b.s, b.s, () => { g.strokeStyle = C.leaf; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -8); g.quadraticCurveTo(2, 0, 0, 7); g.stroke(); if (b.l) { g.fillStyle = C.leaf; g.globalAlpha = .75; g.beginPath(); g.moveTo(0, -6); g.quadraticCurveTo(13, 0, 9, 24); g.quadraticCurveTo(-3, 12, 0, -6); g.fill(); g.globalAlpha = 1; } else g.drawImage(petal[1], -11, 2, 22, 30); }));
          bloom.forEach(b => at(g, b.x, b.y, b.t, b.s, b.s * b.q, () => { g.rotate(b.a); g.drawImage(flower[+b.back], -32, -32, 64, 64); })); });
        yield; const far = haze(branch, 4); yield;
        return { C, petal, branch, far, soft: petal.map(p => haze(p, 4)), orb: blot(C.orb, .55), sun: blot(C.sun, 0, 256),
          back: sheet(w, h, .25, g => { g.fillStyle = pour(g.createLinearGradient(w * .72, -h * .1, w * .3, h), C.sky.map((c, i) => [i / 3, c])); g.fillRect(0, 0, w, h); }),
          cloud: sky.map((f, i) => tint(f, C.lit, C.shade, 1.1, (n, v) => ease(-.05, .7, n) * Math.sin(v * Math.PI) ** 1.2 * [.85, .7][i])) }; },
      step(dt, t, hand) { breeze = .5 + .3 * Math.sin(t * .21) + .2 * Math.sin(t * .47 + 1);
        P.forEach(p => { const d = Math.hypot(p.x - hand.x, p.y - hand.y), tx = -(12 + 30 * breeze) * mix(.5, 1.2, p.z) + Math.sin(t * .7 + p.k) * 13, ty = mix(11, 27, p.z) + Math.cos(t * .9 + p.k * 2) * 7;
          if (d < 130) { const f = (1 - d / 130) ** 2 * 150 * hand.on * dt; p.vx += (p.x - hand.x) / (d + 1) * f; p.vy += (p.y - hand.y) / (d + 1) * f; }
          const q = 1 - Math.exp(-dt * .9); p.vx += (tx - p.vx) * q; p.vy += (ty - p.vy) * q; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt * (.5 + breeze); p.f += p.vf * dt; p.age += dt;
          if (p.y > h + 60 || p.x < -70) { if (p.extra) p.gone = 1; else born(p); } });
        for (let i = P.length; i--;) if (P[i].gone) P.splice(i, 1); },
      draw(g, t, look, A, day) { const { C } = A, v = (a, b) => mix(a, b, C.s), big = Math.max(w, h); g.drawImage(A.back, 0, 0, w, h); twinkle(g, t, stars, h * .8, C.star);
        (orbit(day, w, h, [.08, .92, .8, .04], [.14, .6, .5, .2]) || [{ x: w * .8, y: h * .1, sky: 1 }]).forEach(q => { const x = q.x + look.x * 4; if (q.moon) { dab(g, A.sun, x, q.y, h * .4, h * .4, .3 * q.sky); dab(g, A.sun, x, q.y, 100 * S, 100 * S, .45 * q.sky); dab(g, moonFace, x, q.y, 31 * S, 31 * S, .95 * q.sky); } else dab(g, A.sun, x, q.y, big * .55, big * .5, v(.85, .32) * q.sky * (1 + .06 * Math.sin(t * .3))); });
        drift(g, A.cloud[0], -t * 3 - look.x * 5, h * .02, CW, h * .5, w, v(.85, .5)); drift(g, A.cloud[1], -t * 4.6 + CW * .5 - look.x * 9, h * .42, CW * 1.2, h * .5, w, v(.7, .4));
        orbs.forEach(o => dab(g, A.orb, ((o.x * 1.3 - t * .0016 + 9) % 1.3 - .15) * w - look.x * 10, o.y * h + Math.sin(t * .16 + o.k) * 14, o.r, o.r, o.a * (.6 + .4 * Math.sin(t * .27 + o.k)) * v(.9, .3)));
        const fall = p => { const age = ease(0, 1.6, p.age); g.globalAlpha = age * C.a * (p.near ? .55 : mix(.5, 1, p.z)); const c = Math.cos(p.f), sx = p.s * Math.sign(c || 1) * Math.sqrt(c * c + .03), im = (p.near || p.z < .3 ? A.soft : A.petal)[p.c]; at(g, p.x - look.x * p.s * 9, p.y - look.y * p.s * 5, p.a, sx, p.s, () => g.drawImage(im, -24, -24, 48, 48)); g.globalAlpha = 1; };
        P.forEach(p => { if (p.z < .3) fall(p); });
        g.globalAlpha = v(.42, .32); at(g, w + 150 * S - look.x * 6, (w < 700 ? 50 : -70 * S) - look.y * 3, -.2 + Math.sin(t * .37 + 2) * .008, S * 1.35, S * 1.35, () => g.drawImage(A.far, -OX, -OY, BW, BH)); g.globalAlpha = 1;
        g.globalAlpha = C.a; at(g, w - look.x * 13, (w < 700 ? 148 : 46 * S) - look.y * 7, Math.sin(t * .44) * .009 + (breeze - .5) * .014, S, S, () => g.drawImage(A.branch, -OX, -OY, BW, BH)); g.globalAlpha = 1;
        P.forEach(p => { if (p.z >= .3) fall(p); }); },
      tap(x, y) { if (P.length > 90) return; for (let i = 0; i < 9; i++) { const a = R() * TAU, v = 25 + R() * 70; P.push(Object.assign(born({}, true), { z: mix(.35, .9, R()), near: false, s: mix(.45, .85, R()), x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, extra: 1, age: .5 })); } }
    };
  }

  // a spring breeze in the branches, and now and then a wind chime some way off
  function voice(k) {
    const { rnd, out } = k, bed = k.air(.17, k.pass('lowpass', 420)), leaves = k.air(.03, k.pass('highpass', 1500), k.pass('lowpass', 4600)); bed.connect(out); leaves.connect(out); k.sway(bed.gain, .05, .047); k.sway(leaves.gain, .016, .083); k.hours(leaves.gain, .03, .02);
    k.every(7, 12, at => k.swell(at, rnd(8, 13), .42, 320, rnd(700, 1200), rnd(.16, .34), out), .3);
    const room = k.room(3.6, 3000), near = k.level(.35), far = k.level(.8); near.connect(out); far.connect(room); const chime = k.level(1); chime.connect(near); chime.connect(far); k.hours(chime.gain, 1, .8);
    k.every(9, 21, at => { const scale = [587.3, 659.3, 740, 880, 987.8, 1174.7]; let i = Math.floor(rnd(1, 6)); for (let j = 0, m = Math.floor(rnd(1, 4.5)); j < m; j++) { k.note(at, scale[i], rnd(.04, .075), [[1, 1, 4.2], [2.756, .28, 2.2], [5.404, .09, .9]], chime, rnd(-.5, .5)); at += rnd(.22, .8); i = clamp(i + (Math.random() < .5 ? -1 : 1) * Math.ceil(rnd(0, 2)), 0, 5); } }, 4);
  }
  voice.loud = 1.45;
  return { name: 'Blossom breeze', seed: 87109, make: (w, h, R) => develop(scene(w, h, R)), sound: (ac, out) => studio(ac, out, voice) };
  })();

  /* ---------- garden butterflies: a meadow in low light, butterflies that glide down and settle on its flowers ---------- */
  SCENES.garden = (() => {
  function scene(w, h, R) {
    const G = clamp(h * .36, 150, 330), S = clamp(h / 760, .7, 1.2), small = w < 700, CW = Math.max(1100, w);
    const mistF = field(512, 128, R, 3, 2);
    const LOOK = {
      light: { sky: ['#c3dbea', '#dcebe8', '#f3f1dc', '#fdefd0'], sun: '#fff0c4', trees: ['#c3d8c6', '#a5c6a9'], ground: '#8db784', grass: [['#a9cba0', '#86b286'], ['#7fae78', '#5d9468'], ['#5b8f5c', '#3a6d4c']], tip: ['#dbe8bd', '#c4da98', '#a5c67c'], mist: '#fdf6e0', mote: '#fff3c4', petals: [['#e9e4ec', '#ffffff', '#ffffff'], ['#e79bb2', '#f8cdd8', '#fff0f3'], ['#a99ad6', '#d3caee', '#f4f1fc']], a: 1 },
      paper: { sky: ['#e2cb9f', '#ecd9b2', '#f7e6c2', '#fdeec9'], sun: '#fff5cf', trees: ['#cfc394', '#b9b17c'], ground: '#a5a062', grass: [['#bdb983', '#a19f69'], ['#969655', '#7a7f45'], ['#717a3e', '#525f2e']], tip: ['#ecdfae', '#d9cc86', '#bdb665'], mist: '#fdf0cf', mote: '#fff6cf', petals: [['#efe3cc', '#fffdf6', '#ffffff'], ['#d9917e', '#f3c9b4', '#fff0e2'], ['#c9973f', '#eecb82', '#fff0cc']], a: 1 },
      dark: { sky: ['#050d18', '#0a1d29', '#12312f', '#1f4639'], sun: '#a9d9cf', trees: ['#143732', '#0f2c29'], ground: '#0f2b26', grass: [['#1f4a3c', '#1a4036'], ['#1c4236', '#14332b'], ['#13302a', '#0b211e']], tip: ['#3a6d55', '#336350', '#254d40'], mist: '#4f8a78', mote: '#ffe08a', petals: [['#8fa5b5', '#c5d6df', '#e2edf1'], ['#8d5a76', '#c08fa8', '#e2bfce'], ['#5f5f9c', '#9292c8', '#c3c4e8']], a: .9 } };
    Object.assign(LOOK.light, { dye: '#d8a860', deep: 0 }); Object.assign(LOOK.paper, { dye: '#d8a860', deep: .28 }); Object.assign(LOOK.dark, { dye: '#12242c', deep: .16 });
    days(LOOK, {
      dawn: ['light', 'dark', .6, { sky: ['#26305c', '#5c5c88', '#b08c9c', '#f4c0a4'], sun: '#ffc8a0', mist: '#c8b4bc', s: .65, star: .25 }],
      day: ['light', 'light', 0, { sky: ['#8ec2ea', '#bcdcf0', '#e0eef0', '#f3f3e2'], sun: '#fffbe4', mist: '#f4f8f4' }],
      golden: ['light', 'paper', .6, { sky: ['#b4c6d8', '#ecd8b8', '#fcd79c', '#ffdf9c'], sun: '#ffd68c', mist: '#ffe8bc' }],
      sunset: ['paper', 'dark', .48, { sky: ['#5c6496', '#b08498', '#f0a07c', '#ffc27c'], sun: '#ffab68', mist: '#f2b898', s: .55 }],
      dusk: ['light', 'dark', .85, { sky: ['#141c3c', '#34385e', '#6a5872', '#a87e74'], sun: '#e8a08c', mist: '#7c7c94', s: .9, star: .4 }],
      night: ['dark', 'dark', 0, { sky: ['#050c1c', '#0a1a30', '#12303c', '#1f4644'], sun: '#a9c9e8', star: 1 }] });
    const stars = heaven(w, h * .55, 80);
    // grass in three rows, each blade bending to the same slow wave of wind
    const rows = [0, 1, 2].map(L => many(clamp(w / [6, 7.5, 11][L], [70, 50, 34][L], [320, 250, 170][L]), i => ({ x: ((i * .618034 + L * .21) % 1) * (w + 60) - 30, tall: G * [.62, .66, .56][L] * mix(.5, 1.1, R()), lean: (R() - .5) * [26, 36, 50][L], k: R() * TAU, wd: [2.2, 3.4, 5.4][L] * mix(.7, 1.25, R()) * S, c: R() < .5 ? 0 : 1 })));
    const flowers = [1, 2].flatMap(L => many(clamp(w / (L === 1 ? 40 : 62), 8, 46), i => ({ L, x: ((i * .618034 + L * .37) % 1) * (w + 20) - 10, tall: G * mix(.44, .92, R()) * (L === 1 ? 1 : .84), lean: (R() - .5) * 34, k: R() * TAU, c: R() < .56 ? 0 : R() < .6 ? 1 : 2, s: mix(.42, .7, R()) * (L === 1 ? .8 : 1.12) * S, tilt: mix(.5, .9, R()), r: R() * TAU })));
    const wave = (x, t) => Math.sin(t * .62 - x * .0052) * .7 + Math.sin(t * .37 + x * .0021 + 1) * .5 + Math.sin(t * 1.15 - x * .011) * .16;
    const tip = (s, t) => [s.x + s.lean + (wave(s.x, t) * 11 + Math.sin(t * .8 + s.k) * 2.2) * s.tall / 150, h - s.tall];
    const motes = many(small ? 16 : 34, () => ({ x: R() * w, y: h - R() * G * 1.9, k: R() * TAU, v: mix(2, 7, R()), s: mix(1.4, 3.4, R() ** 2) }));
    const B = many(small ? 4 : 6, i => ({ x: R() * w, y: h * mix(.25, .7, R()), a: 0, sp: mix(30, 46, R()), s: mix(.5, .82, R()) * S, k: R() * TAU, c: i, rest: 0, to: null, vx: 0, vy: 0, f: R() * 9, open: 1, scare: 0, glide: 0 }));
    const aim = b => { b.to = R() < .55 ? { f: flowers[Math.floor(R() * flowers.length)] } : { x: w * mix(.08, .92, R()), y: h * mix(.16, .66, R()) }; };
    let now = 0, lawn, mown, beat = 0, seenT; const turf = [0, 1].map(() => sheet(1, 1, 1, () => {}));
    return { LOOK,
      *skin(C, k) { const Q = seeded(4421);
        const head = C.petals.map((c, n) => sheet(64, 64, 3, g => { g.translate(32, 32); const m = [15, 8, 11][n];
          [1, .84].forEach((q, ring) => { for (let i = 0; i < m; i++) { g.save(); g.rotate((i + ring * .5) * TAU / m); g.scale(1, q); g.shadowColor = ink(c[0], .5); g.shadowBlur = 4; const b = [5.2, 12, 8.4][n]; g.beginPath(); g.moveTo(0, -3); g.bezierCurveTo(-b, -11, -b * .92, -27, 0, -28); g.bezierCurveTo(b * .92, -27, b, -11, 0, -3); g.fillStyle = pour(g.createLinearGradient(0, 0, 0, -28), [[0, c[0]], [.45, c[1]], [1, c[2]]]); g.fill(); g.restore(); } });
          g.fillStyle = pour(g.createRadialGradient(-2, -2, 0, 0, 0, 8), [[0, blend('#ffdf83', '#d9b05e', C.s)], [1, blend('#dc9a3a', '#8f6430', C.s)]]); g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.fill(); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i) * 1.25; g.fillStyle = i % 2 ? 'rgba(150,86,20,.4)' : 'rgba(255,240,180,.6)'; g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, .6, 0, TAU); g.fill(); } }));
        yield; // wings run from a pale heart to a deeper rim of the same colour; no outline
        const dye = [['#e88f55', '#ffd3a0', '#a3502e'], ['#6fa3d8', '#cfe6fb', '#38598f'], ['#e3a6ba', '#fbe3ea', '#a85d78'], ['#ecc25c', '#fff0be', '#a8762c'], ['#9d8fd4', '#e0d9f7', '#5a4b95'], ['#74b8b2', '#d2f0ea', '#357570']].map(c => c.map(x => blend(x, C.dye, C.deep)));
        const wing = dye.map(([a, b, e]) => sheet(48, 72, 3, g => { g.translate(2, 36);
          const fore = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(4, -17, 22, -35, 38, -31); g.bezierCurveTo(45, -28, 38, -4, 0, 1); }, hind = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(17, -4, 34, 3, 30, 16); g.bezierCurveTo(27, 29, 12, 30, 0, 3); };
          [hind, fore].forEach((f, i) => { g.save(); g.shadowColor = ink(e, .4); g.shadowBlur = 6; f(); g.fillStyle = pour(g.createRadialGradient(2, 0, 0, 2, 0, i ? 49 : 36), [[0, b], [.3, blend(a, b, .55)], [.68, a], [1, e]]); g.fill(); g.restore(); g.save(); f(); g.clip(); g.strokeStyle = ink(e, .32); g.lineWidth = .7; (i ? [[36, -31], [41, -22], [37, -13], [27, -5]] : [[31, 8], [27, 21], [17, 26]]).forEach(p => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(p[0] * .45, p[1] * .75, ...p); g.stroke(); }); g.fillStyle = 'rgba(255,255,255,.55)'; (i ? [[37, -27], [38.5, -22], [36, -16.5]] : [[29, 13], [25, 21]]).forEach(p => { g.beginPath(); g.arc(...p, 1.1, 0, TAU); g.fill(); }); g.restore(); }); }));
        yield; const back = sheet(8, h, 1, g => { g.fillStyle = down(g, 0, h, [[0, C.sky[0]], [.34, C.sky[1]], [.6, C.sky[2]], [.8, C.sky[3]], [1, C.ground]]); g.fillRect(0, 0, 8, h); });
        const wood = haze(sheet(w + 80, G * 1.7, .5, g => { [0, 1].forEach(i => { const base = G * [.98, 1.22][i]; g.fillStyle = down(g, base - G * .45, base + G * .35, [[0, C.trees[i]], [1, blend(C.trees[i], C.sky[3], .5)]]); g.beginPath(); for (let x = -20; x < w + 100; x += mix(16, 34, Q())) { const r = mix(16, 44, Q()) * S * [1, .8][i], y = base - (.5 + .5 * Math.sin(x / 170 + i * 2.4)) * G * [.26, .2][i]; g.moveTo(x + r, y); g.ellipse(x, y, r, r * mix(.9, 1.5, Q()), 0, 0, TAU); } g.fill(); g.fillRect(0, base, w + 80, G); }); }), 3);
        yield; const bed = haze(sheet(w, G * .75, .5, g => { g.fillStyle = down(g, 0, G * .75, [[0, C.grass[0][0], 0], [.3, C.grass[0][0], .85], [1, C.grass[1][1]]]); g.fillRect(0, 0, w, G * .75); for (let i = 0; i < w / 9; i++) { const y = mix(.2, .7, Q()) * G * .75, r = mix(1.5, 4.5, Q()) * S; g.fillStyle = ink(C.petals[Q() < .6 ? 0 : Q() < .5 ? 1 : 2][1], .7); g.beginPath(); g.ellipse(Q() * w, y, r * 1.3, r, 0, 0, TAU); g.fill(); } }), 1);
        yield; return { C, head, wing, back, wood, bed, sun: blot(C.sun, 0, 256), disc: blot(blend(C.sun, '#fffdf2', .8), .6, 256), mote: blot(C.mote), mist: tint(mistF, C.mist, C.mist, 0, (n, v) => ease(-.25, .6, n) * Math.sin(v * Math.PI) ** 1.3 * .7) }; },
      step(dt, t, hand) { now = t; const s = (k) => 1 - Math.exp(-dt * k);
        motes.forEach(m => { m.y -= m.v * dt; m.x += Math.sin(t * .4 + m.k) * 7 * dt; if (m.y < h - G * 2.3) { m.y = h - 10; m.x = R() * w; } });
        B.forEach(b => { b.scare = Math.max(0, b.scare - dt); if (hand.on > .4 && Math.hypot(b.x - hand.x, b.y - hand.y) < 60 && b.scare <= 0) { b.rest = 0; b.scare = 2; b.to = { x: clamp(b.x + (b.x - hand.x) * 4, 40, w - 40), y: clamp(b.y - 150, 50, h * .7) }; }
          if (b.rest > 0) { b.rest -= dt; b.f += dt * 1.25; b.open += (mix(.3, .92, .5 + .5 * Math.sin(b.f)) - b.open) * s(5); const p = tip(b.to.f, t); b.x += (p[0] - b.x) * s(9); b.y += (p[1] - 4 - b.y) * s(9); b.a += (.25 * Math.sin(b.k) - b.a) * s(2); b.vx *= .96; b.vy *= .96; if (b.rest <= 0) aim(b); return; }
          if (!b.to) aim(b); const p = b.to.f ? tip(b.to.f, t) : [b.to.x, b.to.y], dx = p[0] - b.x, dy = p[1] - b.y, d = Math.hypot(dx, dy) || 1;
          if (d < (b.to.f ? 9 : 34)) { if (b.to.f) { b.rest = 5 + R() * 7; b.f = Math.PI / 2; } else aim(b); return; }
          // a few beats, then a glide with the wings held open
          b.glide += ((Math.sin(t * .72 + b.k) + .5 * Math.sin(t * 1.3 + b.k * 3) > .35 && d > 90 && b.scare <= 0 ? 1 : 0) - b.glide) * s(2.4); b.f += dt * mix(11.5, 1.5, b.glide); b.open += (mix(mix(.34, 1, .5 + .5 * Math.sin(b.f)), .94 + .04 * Math.sin(b.f), b.glide) - b.open) * s(22);
          const near = clamp(d / 90, 0, 1), v = b.sp * mix(.4, 1, near) * (1 + ease(0, 1.4, b.scare) * 1.3);
          b.vx += (dx / d * v + Math.sin(t * .9 + b.k) * 20 * near - b.vx) * s(1.5); b.vy += (dy / d * v + (Math.sin(t * 1.9 + b.k) * 17 + b.glide * 9) * near - b.vy) * s(1.7); b.x += b.vx * dt; b.y += b.vy * dt; b.a += (clamp(b.vx * .015, -.7, .7) - b.a) * s(1.6); }); },
      draw(g, t, look, A, day) { const { C } = A, v = (a, b) => mix(a, b, C.s), limb = blend('#53403f', '#1b1a22', C.s), up = orbit(day, w, h, [.12, .88, .66, .13], [.2, .7, .5, .16]) || [{ x: w * .27, y: h * .4, sky: 1 }];
        g.drawImage(A.back, 0, 0, w, h); twinkle(g, t, stars, h * .55, C.star);
        up.forEach(q => { const x = q.x + look.x * 4; dab(g, A.sun, x, q.y, Math.max(w * .55, h * .6), h * .62, v(.8, .24) * q.sky * (1 + .05 * Math.sin(t * .28))); if (day === null) return; dab(g, A.sun, x, q.y, 110 * S, 110 * S, .5 * q.sky); if (q.moon) dab(g, moonFace, x, q.y, 28 * S, 28 * S, .95 * q.sky); else dab(g, A.disc, x, q.y, 34 * S, 34 * S, .9 * q.sky); });
        g.drawImage(A.wood, -40 - look.x * 5, h - G * 1.95, w + 80, G * 1.7); up.forEach(q => dab(g, A.sun, q.x + look.x * 4, h - G * .9, w * .5, G * .7, v(.5, .1) * q.sky));
        drift(g, A.mist, t * 3.4 - look.x * 7, h - G * 1.35, CW, G * .8, w, v(.6, .16)); g.drawImage(A.bed, 0, h - G * .75, w, G * .75);
        const blades = (g, L) => [0, 1].forEach(c => { g.fillStyle = lawn[L][c]; g.beginPath(); rows[L].forEach(s => { if (s.c !== c) return; const [x, y] = tip(s, t), px = -look.x * [2, 5, 9][L], bx = s.x + px, mx = bx + s.lean * .12, my = h - s.tall * .58; g.moveTo(bx - s.wd / 2, h + 6); g.quadraticCurveTo(mx - s.wd / 2, my, x + px, y); g.quadraticCurveTo(mx + s.wd / 2, my, bx + s.wd / 2, h + 6); }); g.fill(); });
        if (mown !== A) mown = A, lawn = C.grass.map((p, L) => p.map(c => down(g, h - G * [.66, .72, .6][L], h, [[0, C.tip[L]], [.5, blend(c, C.tip[L], .25)], [1, c]])));
        const stalks = (g, L) => { g.strokeStyle = lawn[L][1]; g.lineWidth = 1.7 * S; g.lineCap = 'round'; g.beginPath(); flowers.forEach(s => { if (s.L !== L) return; const [x, y] = tip(s, t), px = -look.x * [2, 5, 9][L]; g.moveTo(s.x + px, h + 6); g.quadraticCurveTo(s.x + px + s.lean * .12, h - s.tall * .58, x + px, y); }); g.stroke(); flowers.forEach(s => { if (s.L !== L) return; const [x, y] = tip(s, t); g.globalAlpha = C.a; at(g, x - look.x * [2, 5, 9][L], y, (x - s.x) * .011, s.s, s.s * s.tilt, () => { g.rotate(s.r); g.drawImage(A.head[s.c], -32, -32, 64, 64); }); g.globalAlpha = 1; }); };
        // the far row and the near rows are kept as two pictures and redrawn in turn, a frame each: a blade moves less than half a dot in that time
        const k = g.canvas.width / w, top = Math.max(0, Math.floor((h - G - 40 * S) * k)), all = t === seenT, odd = beat++ % 2; seenT = t;
        const lay = (i, f) => { const c = turf[i], q = c.getContext('2d'), tall = g.canvas.height - top, fresh = c.width !== g.canvas.width || c.height !== tall; if (fresh) { c.width = g.canvas.width; c.height = tall; } if (all || fresh || odd === i) { q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, c.width, c.height); q.setTransform(k, 0, 0, k, 0, -top); f(q); } g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, top); g.restore(); };
        lay(0, q => blades(q, 0)); drift(g, A.mist, -t * 2.6 + CW * .5, h - G * .8, CW, G * .6, w, v(.35, .1)); lay(1, q => { blades(q, 1); stalks(q, 1); blades(q, 2); stalks(q, 2); });
        motes.forEach(m => { const b = .5 + .5 * Math.sin(t * .8 + m.k * 3), y = 1 - ease(G * 1.5, G * 2.3, h - m.y); const z = m.s * v(3, 7); shine(g, A.mote, m.x, m.y, z, z, b * b * y * v(.9, .75), C.s); dab(g, dot, m.x, m.y, m.s * 1.1, m.s * 1.1, b * b * y * .9 * C.s); });
        B.forEach(b => at(g, b.x, b.y, b.a, b.s, b.s, () => { g.globalAlpha = v(1, .92); [1, -1].forEach(d => { g.save(); g.transform(d * b.open, d * (1 - b.open) * -.1, 0, 1, 0, 0); g.drawImage(A.wing[b.c], -2, -36, 48, 72); g.restore(); }); g.fillStyle = g.strokeStyle = limb; g.beginPath(); g.ellipse(0, 0, 1.7, 10, 0, 0, TAU); g.fill(); g.lineWidth = .7; g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(-1.5, -17, -6, -21); g.moveTo(0, -9); g.quadraticCurveTo(1.5, -17, 6, -21); g.stroke(); g.globalAlpha = 1; })); },
      tap(x, y) { B.forEach(b => { const d = Math.hypot(b.x - x, b.y - y); if (d < 280) { b.rest = 0; b.scare = 2; b.to = { x: clamp(b.x + (b.x - x) * 1.4 + 1, 40, w - 40), y: clamp(b.y - 170, 50, h * .7) }; } }); }
    };
  }

  // wind over the grass; far-off birds while it is light, crickets once it is dark
  function voice(k) {
    const { rnd, out } = k, bed = k.air(.14, k.pass('lowpass', 380)), grass = k.air(.034, k.pass('highpass', 1900), k.pass('lowpass', 5600)); bed.connect(out); grass.connect(out); k.sway(bed.gain, .045, .053); k.sway(grass.gain, .018, .097); k.hours(grass.gain, .034, .02);
    k.every(7, 12, at => k.swell(at, rnd(8, 12), .42, 300, rnd(650, 1100), rnd(.14, .3), out), .3);
    const room = k.room(2.6, 4200), birds = k.level(1), near = k.level(.22), pan = () => rnd(-.75, .75); birds.connect(near); near.connect(out); birds.connect(room); k.hours(birds.gain, 1, 0);
    // a phrase of a few whistled notes, each one sliding a little
    k.every(5, 13, at => { const base = rnd(2300, 3300), side = k.side(pan()), v = rnd(.04, .085), shape = Math.random(); side.connect(birds); for (let i = 0, m = Math.floor(rnd(2, 6)); i < m; i++) { const o = k.ac.createOscillator(), g = k.level(0), d = rnd(.09, .2), a = base * [1, 1.12, 1.26, 1.5][Math.floor(rnd(0, 4))], b = a * (shape < .5 ? rnd(1.05, 1.22) : rnd(.8, .94)); o.frequency.setValueAtTime(a, at); o.frequency.exponentialRampToValueAtTime(b, at + d); g.gain.setValueCurveAtTime(Float32Array.from({ length: 48 }, (_, j) => v * Math.sin(Math.PI * j / 47) ** 2), at, d); k.chain(o, g, side); o.start(at); o.stop(at + d + .02); at += d + rnd(.04, .22); } }, 2.5);
    const night = k.level(0), soft = k.pass('lowpass', 5200); soft.connect(night); night.connect(out); k.hours(night.gain, 0, .5);
    [13.1, 9.7].forEach((sec, n) => k.tape(sec, put => { for (let c = 0; c < 2; c++) { const f = rnd(3700, 4600), gap = rnd(.7, 1.15), side = rnd(-.8, .8), v = rnd(.022, .05); for (let t = rnd(0, gap); t < sec - .2; t += gap * rnd(.94, 1.08)) { if (Math.random() < .12) t += gap * 2; for (let i = 0; i < 3 + n; i++) put(t + i * .034, .022, x => v * Math.sin(Math.PI * x / .022) ** 2 * Math.sin(TAU * f * x), side); } } }).connect(soft));
  }
  voice.loud = 1.7;
  return { name: 'Garden butterflies', seed: 182137, make: (w, h, R) => develop(scene(w, h, R)), sound: (ac, out) => studio(ac, out, voice) };
  })();

  /* ---------- koi pond: slow koi under moving light, lily pads in the corners; touch the water and they come ---------- */
  SCENES.koi = (() => {
  function scene(w, h, R) {
    const S = clamp(Math.min(w, h * 1.6) / 1200, .52, 1.2), small = w < 700;
    const ripple = [field(320, 320, R, 4, 4, 3), field(320, 320, R, 5, 5, 3)], bedF = field(256, 256, R, 2, 2, 4);
    const LOOK = {
      light: { water: ['#d3ebe5', '#a9d3cf', '#7fb7b9'], bed: '#4f8f94', light: '#ffffff', la: .4, shadow: '#1f5a62', sa: .3, pads: [['#a3c79f', '#74a57c'], ['#7faf83', '#528a62'], ['#c3dcb4', '#97bf92']], vein: '#f1fae6', petal: ['#fffafb', '#fbd9e2', '#eb9db4'], ring: '#ffffff', dim: '#4c8c92', a: 1 },
      paper: { water: ['#e6e3c4', '#c8cda6', '#a2b18b'], bed: '#74845c', light: '#fffbe6', la: .38, shadow: '#4b5733', sa: .3, pads: [['#a9b47c', '#7f8f55'], ['#8c9c61', '#647741'], ['#cbcf9f', '#a4ae75']], vein: '#fbf8da', petal: ['#fffaf0', '#fbdcc6', '#e39c86'], ring: '#fffbe8', dim: '#75855d', a: 1 },
      dark: { water: ['#134049', '#0c2a34', '#061620'], bed: '#030d14', light: '#8fe0dc', la: .22, shadow: '#000a10', sa: .5, pads: [['#2f5c48', '#1d4236'], ['#27503f', '#17372e'], ['#3d6b53', '#275141']], vein: '#a5d9b8', petal: ['#f7e3ea', '#dfa5b9', '#a85f7d'], ring: '#a9e4e0', dim: '#02090e', a: .88 } };
    days(LOOK, {
      dawn: ['light', 'dark', .55, { water: ['#c8a4b0', '#7c90a4', '#365a70'], light: '#ffd8c8', la: .3, s: .6 }],
      day: ['light', 'light', 0, { water: ['#c9eef0', '#93cfd6', '#5fa9b6'], la: .46 }],
      golden: ['light', 'paper', .55, { water: ['#fbe3b0', '#b4cfb6', '#5f9ea2'], light: '#ffeab4', la: .5 }],
      sunset: ['light', 'dark', .42, { water: ['#e8b09c', '#a88c9c', '#4c6c86'], light: '#ffcfa0', la: .34, s: .45 }],
      dusk: ['light', 'dark', .8, { water: ['#5c5a80', '#34466a', '#16283f'], light: '#d8b0d0', la: .24, s: .85 }],
      night: ['dark', 'dark', 0, { water: ['#123a50', '#0b2438', '#061422'], light: '#a8c8f0', la: .2 }] });
    const N = 18, girth = s => s < .24 ? .5 + .5 * Math.sqrt(1 - ((.24 - s) / .24) ** 2) : 1 - ((s - .24) / .76) ** 1.45 * .88;
    const coats = [['#f8f3ea', '#d9593a', '#f3b7a2', [[.14, .95, .17, .1], [.42, 1, .14, -.2], [.7, .9, .09, .15]]], ['#eeb658', '#d98534', '#f6d7a0', [[.2, .85, .16, 0], [.52, .7, .12, .1]]], ['#f6f3ee', '#2f3440', '#c3c8d1', [[.12, .9, .12, .3], [.38, .75, .11, -.3], [.62, .9, .1, .2]], '#d9593a'], ['#faf6f0', '#e88a55', '#f8d2ba', [[.3, 1, .2, .1], [.64, .8, .1, -.1]]], ['#e9eef2', '#5b7da6', '#c4d3e4', [[.16, .85, .14, -.15], [.46, .95, .15, .15]]]];
    const pale = blot('#eef3ff', .5), spots = coats.flatMap(c => [c[1], c[4] || c[1]]).map(c => blot(c, .62));
    const fish = many(small ? 3 : 5, i => { const L = mix(128, 178, R()) * S, x = w * mix(.24, .76, R()), y = h * mix(.22, .78, R()), a = R() * TAU; return { L, a, p: many(N, j => [x - Math.cos(a) * j * L / N, y - Math.sin(a) * j * L / N]), v: mix(17, 26, R()) * Math.sqrt(S), k: R() * 99, ph: R() * 9, c: i, turn: 0, boost: 0, pace: 1 }; });
    const fallen = many(small ? 4 : 8, () => ({ x: R() * w, y: R() * h, a: R() * TAU, k: R() * TAU, s: mix(.45, .8, R()) * S }));
    let rings = [], food = null, beat = 0, seenA, seenT; const other = sheet(Math.ceil(w / 3), Math.ceil(h / 3), 1, () => {}), og = other.getContext('2d'), lc = sheet(Math.ceil(w / 3), Math.ceil(h / 3), 1, () => {}), lg = lc.getContext('2d'), sc = sheet(Math.ceil(w / 4), Math.ceil(h / 4), 1, () => {}), sg = sc.getContext('2d');
    // the body as one closed curve through the spine's two sides
    const shape = f => { const W = f.L * .118, pts = f.p.map((p, i) => { const q = f.p[Math.min(N - 1, i + 1)], o = f.p[Math.max(0, i - 1)], a = Math.atan2(o[1] - q[1], o[0] - q[0]), s = i / (N - 1), sway = Math.sin(f.ph - s * 4.6) * f.L * .055 * s * s; return { x: p[0] - Math.sin(a) * sway, y: p[1] + Math.cos(a) * sway, a, w: W * girth(s) }; });
      const side = d => pts.map(p => [p.x + Math.sin(p.a) * p.w * d, p.y - Math.cos(p.a) * p.w * d]), n = pts[0], nose = [n.x + Math.cos(n.a) * W * .95, n.y + Math.sin(n.a) * W * .95]; return { W, pts, loop: [nose, ...side(1), ...side(-1).reverse()] }; };
    const trace = (g, q) => { const n = q.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.beginPath(); g.moveTo(...m(q[n - 1], q[0])); for (let i = 0; i < n; i++) g.quadraticCurveTo(...q[i], ...m(q[i], q[(i + 1) % n])); g.closePath(); };
    const tailPath = (g, k, b) => { g.beginPath(); g.moveTo(-k * .12, -k * .05); g.bezierCurveTo(k * .3, -k * .1, k * .55, -k * .42 + b, k * 1.08, -k * .4 + b * 2.2); g.bezierCurveTo(k * .86, -k * .16 + b, k * .7, b * .8, k * .62, b * .6); g.bezierCurveTo(k * .7, k * .1 + b, k * .86, k * .2 + b, k * 1.02, k * .42 + b * 2.2); g.bezierCurveTo(k * .5, k * .42 + b, k * .3, k * .1, -k * .12, k * .05); g.closePath(); };
    const petalPath = g => { g.beginPath(); g.moveTo(0, 13); g.bezierCurveTo(-13, 6, -11, -11, 0, -13); g.bezierCurveTo(11, -11, 13, 6, 0, 13); };
    return { LOOK,
      *skin(C, k) { const kk = k * S, v = (a, b) => mix(a, b, C.s);
        const pad = (g, x, y, r, a, c) => at(g, x, y, a, 1, 1, () => { const edge = () => { g.beginPath(); g.moveTo(r * .06, 0); for (let i = 0; i <= 90; i++) { const q = mix(.2, TAU - .2, i / 90), e = Math.min(i, 90 - i) / 7, rr = r * (1 + .014 * Math.sin(q * 5 + x) + .008 * Math.sin(q * 11 + y)) * (e < 1 ? mix(.93, 1, Math.sqrt(e * (2 - e))) : 1); g.lineTo(Math.cos(q) * rr, Math.sin(q) * rr); } g.closePath(); };
          g.save(); g.shadowColor = ink(C.shadow, v(.42, .7)); g.shadowBlur = 26 * kk; g.shadowOffsetX = 7 * kk; g.shadowOffsetY = 13 * kk; edge(); g.fillStyle = c[1]; g.fill(); g.restore();
          edge(); g.save(); g.clip(); g.fillStyle = pour(g.createRadialGradient(0, 0, 0, 0, 0, r), [[0, blend(c[0], C.vein, .3)], [.3, c[0]], [.82, blend(c[0], c[1], .7)], [1, c[1]]]); g.fillRect(-r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
          g.lineCap = 'round'; for (let i = 0; i < 15; i++) { const q = mix(.3, TAU - .3, i / 14); g.strokeStyle = ink(C.vein, v(.3, .16)); for (const [z, lw] of [[.9, .7], [.6, 1], [.3, 1.4]]) { g.lineWidth = lw; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(q + .07) * r * z * .55, Math.sin(q + .07) * r * z * .55, Math.cos(q) * r * z, Math.sin(q) * r * z); g.stroke(); } }
          g.rotate(-a); const l = g.createLinearGradient(-r, -r, r * .7, r); g.fillStyle = pour(l, [[0, C.light, v(.36, .16)], [.5, C.light, 0], [1, C.shadow, .22]]); g.fillRect(-r * 1.1, -r * 1.1, r * 2.2, r * 2.2); g.restore(); edge(); g.strokeStyle = ink(C.vein, v(.42, .16)); g.lineWidth = 1; g.stroke(); });
        const lotus = (g, x, y, s) => at(g, x, y, .2, s, s, () => { [[13, 44, 12.5], [12, 36, 12], [9, 27, 10.5], [7, 17, 8]].forEach(([n, l, b], ring) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i * TAU / n + ring * .31); g.shadowColor = ink(ring ? C.petal[2] : C.shadow, ring ? .5 : .4); g.shadowBlur = (ring ? 7 : 13) * kk * s; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-b, -l * .3, -b * .9, -l * .78, 0, -l); g.bezierCurveTo(b * .9, -l * .78, b, -l * .3, 0, 0); g.fillStyle = pour(g.createLinearGradient(0, 0, 0, -l), [[0, C.petal[1]], [.4, C.petal[0]], [.75, C.petal[1]], [1, blend(C.petal[1], C.petal[2], .85 - ring * .14)]]); g.fill(); g.restore(); } });
          g.fillStyle = pour(g.createRadialGradient(-2, -2, 0, 0, 0, 9), [[0, blend('#fff0b0', '#e8c878', C.s)], [1, blend('#e2aa48', '#a87a34', C.s)]]); g.beginPath(); g.arc(0, 0, 7.5, 0, TAU); g.fill(); for (let i = 0; i < 18; i++) { const a = i * TAU / 18; g.fillStyle = blend('#f2c25e', '#c99a4c', C.s); g.beginPath(); g.arc(Math.cos(a) * 9, Math.sin(a) * 9, 1.1, 0, TAU); g.fill(); } });
        const P = C.pads, raft = (W, H, f) => ({ W, H, c: sheet(W, H, kk, f) });
        const one = Object.assign(raft(460, 420, g => { pad(g, 62, 118, 58, .6, P[2]); pad(g, 92, 312, 130, -1.2, P[0]); pad(g, 262, 338, 82, 1.9, P[1]); pad(g, 352, 236, 44, -1, P[2]); lotus(g, 238, 326, 1.12); }), { x: 0, y: h, ox: 24, oy: 396, k: 0 }); yield;
        const two = Object.assign(raft(410, 380, g => { pad(g, 292, 110, 122, 2.6, P[0]); pad(g, 122, 66, 74, 2, P[1]); pad(g, 82, 196, 40, -.3, P[2]); pad(g, 332, 292, 60, -2.3, P[1]); lotus(g, 282, 118, 1.08); }), { x: w, y: 0, ox: 386, oy: 24, k: 2 }); yield;
        const three = small ? [] : [Object.assign(raft(310, 270, g => { pad(g, 210, 134, 80, 2.1, P[2]); pad(g, 84, 188, 46, -1.4, P[1]); lotus(g, 80, 182, .46); }), { x: w, y: h, ox: 290, oy: 250, k: 4 })]; yield;
        return { C, rafts: [one, two, ...three], glow: blot(C.light, 0, 256),
          back: sheet(w, h, .5, g => { const D = Math.hypot(w, h); g.fillStyle = pour(g.createRadialGradient(w * .34, h * .22, 0, w * .4, h * .34, D * .82), [[0, C.water[0]], [.45, C.water[1]], [1, C.water[2]]]); g.fillRect(0, 0, w, h); g.globalAlpha = v(.34, .8); g.imageSmoothingQuality = 'high'; const c = tint(bedF, C.bed, C.bed, 0, n => ease(-.1, .9, n) * .8); g.drawImage(c, 0, 0, Math.max(w, h) * 1.2, Math.max(w, h) * 1.2); }),
          caustic: ripple.map(f => tint(f, C.light, C.light, 0, n => Math.max(0, 1 - Math.abs(n) * 2.1) ** 3.2)),
          petal: sheet(40, 40, 3, g => { g.translate(20, 20); g.shadowColor = ink(C.shadow, .45); g.shadowBlur = 12; g.shadowOffsetY = 8; petalPath(g); g.fillStyle = pour(g.createLinearGradient(0, 13, 0, -13), [[0, C.petal[2]], [.5, C.petal[1]], [1, C.petal[0]]]); g.fill(); }) }; },
      step(dt, t) { rings.forEach(r => r.t += dt); rings = rings.filter(r => r.t < 5); if (food && (food.t -= dt) < 0) food = null; const s = k => 1 - Math.exp(-dt * k);
        fish.forEach(f => { const p = f.p[0]; let vx = Math.cos(f.a + Math.sin(t * .17 + f.k) * .7), vy = Math.sin(f.a + Math.sin(t * .17 + f.k) * .7), pull = .42;
          // the shore pushes back gently, growing as it nears, so a koi curves away long before it arrives
          const m = 170 * S, e = (a, b) => ease(m, -m * .3, a) - ease(m, -m * .3, b), ex = e(p[0], w - p[0]), ey = e(p[1], h - p[1]); vx += ex * 2.6; vy += ey * 2.6; pull += Math.hypot(ex, ey) * .5;
          fish.forEach(o => { if (o === f) return; for (const j of [0, 9]) { const dx = p[0] - o.p[j][0], dy = p[1] - o.p[j][1], d = Math.hypot(dx, dy) || 1, r = 120 * S; if (d < r) { const q = (1 - d / r) ** 2 * 1.8; vx += dx / d * q; vy += dy / d * q; } } });
          if (food) { const dx = food.x - p[0], dy = food.y - p[1], d = Math.hypot(dx, dy) || 1, q = ease(40, 130, d) * 1.9; vx += dx / d * q; vy += dy / d * q; pull += q * .3; f.boost += (q * .5 - f.boost) * s(.8); } else f.boost += -f.boost * s(.4);
          const want = Math.atan2(vy, vx), da = Math.atan2(Math.sin(want - f.a), Math.cos(want - f.a)); f.turn += (clamp(da, -1.2, 1.2) * pull - f.turn) * s(1.3); f.a += f.turn * dt;
          const v = f.v * (1 + f.boost) * (1 + .28 * Math.sin(t * .4 + f.k)); f.ph += dt * (1.5 + v * .05 + Math.abs(f.turn) * 1.4); p[0] += Math.cos(f.a) * v * dt; p[1] += Math.sin(f.a) * v * dt;
          const seg = f.L / N; for (let i = 1; i < N; i++) { const a = f.p[i - 1], b = f.p[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; b[0] = a[0] + (b[0] - a[0]) / d * seg; b[1] = a[1] + (b[1] - a[1]) / d * seg; } });
        fallen.forEach(q => { q.x += (2.4 + Math.sin(t * .13 + q.k) * 2) * dt; q.y += Math.sin(t * .1 + q.k * 2) * 2 * dt; q.a += Math.sin(t * .09 + q.k) * .05 * dt; if (q.x > w + 30) q.x = -30; });
        if (R() < dt * .1) rings.push({ x: R() * w, y: R() * h, t: 0, s: mix(.4, .7, R()) }); },
      draw(g, t, look, A, day) { const { C } = A, all = !seenA || t === seenT || day === null && A !== seenA, odd = beat++ % 2; seenA = A; seenT = t; g.drawImage(A.back, 0, 0, w, h); const form = fish.map(shape), K = 1 / 4;
        // shadows are gathered small and laid down large, which is what softens them; they and the light on the water take turns, a frame each
        if (all || odd) { sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, sc.width, sc.height); sg.setTransform(K, 0, 0, K, 0, 0); sg.fillStyle = C.shadow; fish.forEach((f, i) => { const { pts, loop } = form[i], e = pts[N - 1]; trace(sg, loop); sg.fill(); at(sg, e.x, e.y, e.a + Math.PI, 1, 1, () => { tailPath(sg, f.L * .3, Math.sin(f.ph - 5.4) * f.L * .04); sg.fill(); }); }); }
        for (const [o, a] of [[0, .4], [4, .35], [8, .25]]) { g.globalAlpha = C.sa * a; g.drawImage(sc, (15 + o * .6) * S, (24 + o) * S, sc.width * 4, sc.height * 4); } g.globalAlpha = 1;
        fish.forEach((f, i) => { const [base, patch, fin, marks, odd] = coats[f.c], { W, pts, loop } = form[i], e = pts[N - 1], veil = (x, k) => { const l = g.createLinearGradient(0, 0, k, 0); l.addColorStop(0, ink(x, .85)); l.addColorStop(.5, ink(x, .5)); l.addColorStop(1, ink(x, .06)); return l; };
          at(g, e.x, e.y, e.a + Math.PI, 1, 1, () => { const k = f.L * .33; g.fillStyle = veil(fin, k * 1.05); tailPath(g, k, Math.sin(f.ph - 5.4) * f.L * .05); g.fill(); });
          [[4, 1, .25, 1], [10, .7, .14, .75]].forEach(([j, sc, l, o]) => [-1, 1].forEach(d => { const p = pts[j]; at(g, p.x - Math.sin(p.a) * p.w * d * .72, p.y + Math.cos(p.a) * p.w * d * .72, p.a + Math.PI - d * (.86 + Math.sin(f.ph * .55 + d * .6) * .15), 1, d, () => { const k = f.L * l; g.globalAlpha = o; g.fillStyle = veil(fin, k); g.beginPath(); g.moveTo(-2, -k * .1); g.bezierCurveTo(k * .4, -k * .34 * sc, k * .9, -k * .3, k, -k * .02); g.bezierCurveTo(k * .9, k * .26, k * .4, k * .3, -2, k * .12); g.fill(); g.globalAlpha = 1; }); }));
          g.save(); trace(g, loop); g.fillStyle = base; g.fill(); g.clip();
          marks.forEach(([s, wd, l, off], n) => { const p = pts[Math.round(s * (N - 1))]; at(g, p.x, p.y, p.a, 1, 1, () => [[0, 0, 1, 1], [.62, -.45, .62, .7], [-.58, .5, .66, .62], [.2, .7, .5, .5]].forEach(([dx, dy, rx, ry], m) => dab(g, spots[f.c * 2 + (n === 1 ? 1 : 0)], dx * f.L * l * .8, (off + dy * (n % 2 ? -1 : 1)) * p.w, f.L * l * rx * .86, p.w * wd * ry * 1.2, .95))); });
          g.lineJoin = 'round'; [[1.1, .07], [.7, .08], [.35, .09]].forEach(([q, a]) => { g.strokeStyle = `rgba(40,42,60,${a})`; g.lineWidth = W * q; trace(g, loop); g.stroke(); });
          g.lineCap = 'round'; [[.62, .13], [.34, .16], [.14, .2]].forEach(([q, a]) => { g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = W * q; g.beginPath(); g.moveTo(pts[1].x, pts[1].y); for (let j = 2; j < 13; j++) g.quadraticCurveTo(pts[j].x, pts[j].y, (pts[j].x + pts[j + 1].x) / 2, (pts[j].y + pts[j + 1].y) / 2); g.stroke(); });
          g.restore(); g.fillStyle = '#23242c'; [-1, 1].forEach(d => { const p = pts[1]; g.beginPath(); g.arc(p.x - Math.sin(p.a) * p.w * .74 * d, p.y + Math.cos(p.a) * p.w * .74 * d, Math.max(1, W * .095), 0, TAU); g.fill(); });
        });
        if (C.s > 0) { g.fillStyle = `rgba(8,34,44,${.3 * C.s})`; g.fillRect(0, 0, w, h); }
        // light on the water: two drifting nets of brightness, seen only where they cross
        if (all || !odd) { lg.setTransform(1, 0, 0, 1, 0, 0); lg.clearRect(0, 0, lc.width, lc.height); lg.setTransform(1 / 3, 0, 0, 1 / 3, 0, 0); const net = (c, Z, x, y) => { x = ((x % Z) - Z) % Z; y = ((y % Z) - Z) % Z; for (let i = x; i < w; i += Z) for (let j = y; j < h; j += Z) lg.drawImage(c, i, j, Z + .5, Z + .5); };
        const Z = 760 * S; lg.globalCompositeOperation = 'source-over'; net(A.caustic[0], Z, t * 7, t * 4); og.setTransform(1, 0, 0, 1, 0, 0); og.clearRect(0, 0, other.width, other.height); og.setTransform(1 / 3, 0, 0, 1 / 3, 0, 0); { const Y = Z * 1.18, x = ((-t * 6 % Y) - Y) % Y, y = ((t * 5 % Y) - Y) % Y; for (let i = x; i < w; i += Y) for (let j = y; j < h; j += Y) og.drawImage(A.caustic[1], i, j, Y + .5, Y + .5); }
        lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'destination-in'; lg.drawImage(other, 0, 0); lg.globalCompositeOperation = 'source-over'; }
        [['source-over', 1 - C.s], ['screen', C.s]].forEach(([how, a]) => { if (a <= 0) return; g.globalCompositeOperation = how; g.globalAlpha = C.la * a; g.drawImage(lc, 0, 0, lc.width * 3, lc.height * 3); }); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        // the moon lies on the water, broken into slices by the ripples
        (orbit(day, w, h, [0, 1, 1, 0], [.36, .6, .62, .4]) || []).forEach(q => { if (!q.moon) return; const r = 40 * S, x = q.x - look.x * 9, n = 30; shine(g, A.glow, x, q.y, r * 5.5, r * 5, .34 * q.sky, C.s); shine(g, A.glow, x, q.y, r * 2.2, r * 2.2, .3 * q.sky, C.s); for (let i = 0; i < n; i++) { const p = i / (n - 1), e = Math.abs(p * 2 - 1), wd = 1 + .22 * Math.sin(t * .8 + i * 1.7) * (.3 + e); g.globalAlpha = q.sky * mix(.62, .3, e) * (.62 + .38 * Math.sin(t * 1.3 - i * 1.13)); g.drawImage(pale, 0, i * 128 / n, 128, 128 / n, x - r * wd + Math.sin(t * .9 + i * .8) * r * (.05 + .3 * e * e), q.y - r * 1.25 + p * 2.5 * r, r * 2 * wd, 2.5 * r / n * .82); } g.globalAlpha = 1; });
        rings.forEach(r => [0, .6, 1.2].forEach((d, i) => { const q = (r.t - d) / 3.4; if (q <= 0 || q >= 1) return; const o = 1 - (1 - q) ** 2, a = Math.sin(Math.PI * Math.min(1, q * 4) / 2) * (1 - q) ** 1.6 * (1 - i * .22), rr = (8 + o * 120) * r.s; [[C.dim, 5, .12, 1.5], [C.ring, 3.4, .22, 0], [C.ring, 1.2, .5, 0]].forEach(([c, lw, k, off]) => { g.strokeStyle = ink(c, a * k * mix(1, .6, C.s)); g.lineWidth = lw; g.beginPath(); g.arc(r.x, r.y + off, rr, 0, TAU); g.stroke(); }); }));
        fallen.forEach(q => { g.globalAlpha = C.a; at(g, q.x - look.x * 4, q.y - look.y * 3, q.a, q.s, q.s, () => g.drawImage(A.petal, -20, -20, 40, 40)); });
        A.rafts.forEach(p => { g.globalAlpha = C.a; at(g, p.x - look.x * 7 + Math.sin(t * .23 + p.k) * 2, p.y - look.y * 5 + Math.cos(t * .19 + p.k) * 2, Math.sin(t * .24 + p.k) * .011, S, S, () => g.drawImage(p.c, -p.ox, -p.oy, p.W, p.H)); }); g.globalAlpha = 1; },
      tap(x, y) { rings.push({ x, y, t: 0, s: 1 }); food = { x, y, t: 7 }; }
    };
  }

  // water trickling into the pond, made of many small bubbles, and once in a while the knock of a bamboo spout
  function voice(k) {
    const { rnd, out } = k, stream = k.air(.075, k.pass('bandpass', 850, .5)), bed = k.air(.09, k.pass('lowpass', 300)), warm = k.pass('lowpass', 3400), run = k.level(.75); stream.connect(warm); bed.connect(out); run.connect(warm); warm.connect(out); k.sway(stream.gain, .018, .11); k.sway(run.gain, .14, .067); k.hours(warm.frequency, 3400, 2300);
    [11.3, 7.9].forEach((sec, n) => k.tape(sec, put => { for (let i = 0; i < sec * [20, 13][n]; i++) { const f = rnd(420, 1500) * [1, .7][n], d = rnd(.02, .075), v = .1 * Math.random() ** 2.2 + .008, up = rnd(2, 9), side = rnd(-.6, .6); put(rnd(0, sec), d * 3.2, x => v * Math.min(1, x / .002) * Math.exp(-x / d * 1.9) * Math.sin(TAU * f * x * (1 + x * up)), side); } }).connect(run));
    const room = k.room(2.4, 1900), dry = k.level(.5); dry.connect(out); const spout = k.level(1); spout.connect(dry); spout.connect(room);
    k.every(26, 48, at => { k.note(at, 392, .1, [[1, 1, .3], [2.42, .35, .14], [.5, .4, .34]], spout, .35, .002); k.note(at + .19, 372, .025, [[1, 1, .22], [2.42, .3, .1]], spout, .35, .002); }, 9);
  }
  voice.loud = 2.4;
  return { name: 'Koi pond', seed: 39595, make: (w, h, R) => develop(scene(w, h, R)), sound: (ac, out) => studio(ac, out, voice) };
  })();

  /* ---------- paper planes: folded gliders above a sea of cloud; a tap throws another ---------- */
  SCENES.planes = (() => {
  function scene(w, h, R) {
    const S = clamp(Math.min(w / 1200, h / 720), .8, 1.2), small = w < 700, CW = Math.max(1300, w * 1.1);
    const high = field(512, 160, R, 3, 2), banks = many(3, i => field(640, 240, R, 4 + i, 2));
    const LOOK = {
      light: { sky: ['#9dbfe6', '#c3d8f0', '#eadfe9', '#fde3d2'], sun: '#ffdfd0', lit: '#ffffff', shade: ['#d9d6e8', '#c9d0e6', '#b9c6e0'], paper: ['#8497c2', '#d3dcef', '#ffffff'], trail: '#ffffff', a: .85 },
      paper: { sky: ['#d6bb92', '#e6d0a9', '#f4e2c0', '#fcebc9'], sun: '#fff3cf', lit: '#fffaec', shade: ['#ead0a4', '#dfc297', '#d2b286'], paper: ['#a58656', '#e6d1a8', '#fffcf2'], trail: '#fffaf0', a: .85 },
      dark: { sky: ['#080d20', '#151b40', '#352f5e', '#77506f'], sun: '#ff9e8a', lit: '#8a7ba8', shade: ['#3f355f', '#2b2850', '#191b3a'], paper: ['#3c4268', '#a9abc9', '#f3e9ee'], trail: '#c9c3ea', a: .5, star: 1 } };
    days(LOOK, {
      dawn: ['light', 'dark', .6, { sky: ['#20295a', '#5a4f86', '#b07c98', '#f4b49c'], sun: '#ffb490', lit: '#f0c0b8', shade: ['#9c7498', '#6c5a88', '#443f6c'], s: .7, star: .3 }],
      day: ['light', 'light', 0, { sky: ['#6faae4', '#a3cdf0', '#d0e4f2', '#eef2f0'], sun: '#fffbe8', shade: ['#d4dfee', '#c0d0e6', '#aac2de'] }],
      golden: ['light', 'paper', .5, { sky: ['#8fa9d4', '#d4c4cc', '#fbcf9c', '#ffdc9c'], sun: '#ffd080', lit: '#fff2dc', shade: ['#ecc6a8', '#d8b0a4', '#b89cac'] }],
      sunset: ['light', 'dark', .45, { sky: ['#44508c', '#9470a4', '#ec8c7c', '#ffb46c'], sun: '#ffa05c', lit: '#ffd0b0', shade: ['#c88494', '#94688e', '#5f507e'], s: .55, star: .1 }],
      dusk: ['dark', 'dark', 0, {}],
      night: ['dark', 'dark', 0, { sky: ['#050a1c', '#0d1738', '#1c2a58', '#334478'], sun: '#9db4ec', lit: '#8a9ccc', shade: ['#37487c', '#243460', '#141f42'], paper: ['#343f68', '#a0aed0', '#eef0fa'], trail: '#c4d0f4' }] });
    const stars = many(80, () => ({ x: R() * w, y: R() ** 1.4 * h * .55, s: mix(.6, 1.4, R() ** 3), k: R() * TAU, v: mix(.25, .7, R()) }));
    const born = (p, any) => { const right = R() < .68, z = p.z ?? R(); return Object.assign(p, { z, dir: right ? 1 : -1, x: any ? mix(.05, .95, R()) * w : right ? -110 : w + 110, y: h * mix(.12, .7, R()), a: right ? -.05 : Math.PI + .05, turn: 0, sp: mix(20, 46, z) * Math.sqrt(S), s: mix(11, 34, z ** 1.3) * S, k: R() * 99, loop: 0, go: 0, next: mix(14, 60, R()), trail: [], roll: 0, age: any ? 9 : 0 }); };
    const P = many(small ? 6 : 7, i => born({ z: (i + .5) / (small ? 6 : 7) }, true));
    // a real fold: nose, two wing tips, two inner creases and the keel, turned in space and shaded by its angle to the sun
    const V = [[1.25, 0, 0], [-1, 1.02, .16], [-1, -1.02, .16], [-.94, .2, .03], [-.94, -.2, .03], [-1.04, 0, -.5]], F = [[0, 5, 3], [0, 5, 4], [0, 3, 1], [0, 4, 2]];
    const fold = (g, p, t, C, tones) => { const roll = .74 + p.roll + Math.sin(t * .5 + p.k) * .13, yaw = Math.sin(t * .23 + p.k * 2) * .24, cr = Math.cos(roll), sr = Math.sin(roll), cy = Math.cos(yaw), sy = Math.sin(yaw);
      const q = V.map(([x, y, z]) => { const d = y * cr - z * sr, u = y * sr + z * cr; return [x * cy - d * sy, u, d * cy + x * sy]; }), ux = Math.sin(p.a) * p.dir, uy = -Math.cos(p.a) * p.dir, fx = Math.cos(p.a), fy = Math.sin(p.a), pt = v => [p.x + (v[0] * fx + v[1] * ux) * p.s, p.y + (v[0] * fy + v[1] * uy) * p.s];
      F.map((f, side) => { const [a, b, c] = f.map(i => q[i]), e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], k = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = [e[1] * k[2] - e[2] * k[1], e[2] * k[0] - e[0] * k[2], e[0] * k[1] - e[1] * k[0]]; const L = Math.hypot(...n) || 1; n = n.map(v => v / L * (n[2] > 0 ? -1 : 1)); return { f, z: (a[2] + b[2] + c[2]) / 3, l: clamp(.5 + n[0] * .12 + n[1] * .5 - n[2] * .12, 0, 1) * [.3, .16, .74, 1][side] }; }).sort((a, b) => b.z - a.z)
        .forEach(({ f, l }) => { const [a, b, c] = f.map(i => pt(q[i])), col = tones[Math.round(l * 24)], gr = g.createLinearGradient(...a, (b[0] + c[0]) / 2, (b[1] + c[1]) / 2); gr.addColorStop(0, tones[Math.min(24, Math.round(l * 24) + 3)]); gr.addColorStop(1, col); g.fillStyle = g.strokeStyle = gr; g.lineWidth = .6; g.lineJoin = 'round'; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.closePath(); g.fill(); g.stroke(); }); };
    return { LOOK,
      *skin(C) { const tone = air => many(25, i => { const p = i / 24, c = p < .5 ? blend(C.paper[0], C.paper[1], p * 2) : blend(C.paper[1], C.paper[2], p * 2 - 1); return blend(c, C.sky[2], air); });
        const near = tone(0), mid = tone(.22), far = tone(.45), bank = []; yield; for (const [i, f] of banks.entries()) { bank.push(tint(f, blend(C.lit, C.sky[3], [.35, .16, 0][i]), C.shade[i], 1.7, (n, v) => ease(.08, .42, n * .8 + (v - .3) * 1.25) * ease(0, .12, v))); yield; }
        return { C, near, mid, far, banks: bank, sun: blot(C.sun, 0, 256), disc: blot(blend(C.sun, '#fffdf2', .8), .6, 256), back: sheet(8, h, 1, g => { g.fillStyle = down(g, 0, h, [[0, C.sky[0]], [.36, C.sky[1]], [.68, C.sky[2]], [.92, C.sky[3]], [1, C.sky[3]]]); g.fillRect(0, 0, 8, h); }),
          high: tint(high, C.lit, C.shade[0], 1.2, (n, v) => ease(.02, .66, n) * Math.sin(v * Math.PI) ** 1.3 * .8) }; },
      step(dt, t) { const s = k => 1 - Math.exp(-dt * k);
        P.forEach(p => { p.age += dt; p.next -= dt; if (p.next < 0 && !p.loop && p.z > .45 && p.x > w * .2 && p.x < w * .8 && p.y > h * .28) { p.loop = TAU; p.next = 40 + R() * 50; }
          // now and then a wide, unhurried loop; otherwise the heading only ever leans
          p.go += ((p.loop > 0 ? 1 : 0) - p.go) * s(1.6); if (p.loop > 0) { const d = Math.min(p.loop, dt * .95 * p.go); p.loop -= d; p.a -= d * p.dir; if (p.loop < .02) p.loop = 0; p.turn = 0; }
          else { const want = (p.dir > 0 ? 0 : Math.PI) + p.dir * (Math.sin(t * .23 + p.k) * .2 + Math.sin(t * .11 + p.k * 2) * .1 - .02), da = Math.atan2(Math.sin(want - p.a), Math.cos(want - p.a)); p.turn += (da * .6 - p.turn) * s(1.1); p.a += p.turn * dt; }
          p.roll += (clamp(p.turn * p.dir * 1.6, -.4, .4) - p.roll) * s(1.2); if (p.kick) { p.kick = p.kick < 1.01 ? 0 : mix(p.kick, 1, s(.7)); }
          const v = p.sp * (p.kick || 1) * (1 + .22 * Math.sin(p.a) + p.go * .35); p.x += Math.cos(p.a) * v * dt; p.y += Math.sin(p.a) * v * dt;
          const l = p.trail[p.trail.length - 1]; if (!l || Math.hypot(l[0] - p.x, l[1] - p.y) > 5) { p.trail.push([p.x, p.y]); if (p.trail.length > 46) p.trail.shift(); }
          if ((p.dir > 0 ? p.x > w + 260 : p.x < -260) || p.y < -160 || p.y > h + 160) { if (p.extra) p.gone = 1; else born(p); } });
        for (let i = P.length; i--;) if (P[i].gone) P.splice(i, 1); },
      draw(g, t, look, A, day) { const { C } = A, v = (a, b) => mix(a, b, C.s); g.drawImage(A.back, 0, 0, w, h);
        if (C.star > .01) stars.forEach(s => dab(g, dot, s.x, s.y, s.s * 1.8, s.s * 1.8, C.star * (.25 + .45 * (.5 + .5 * Math.sin(t * s.v + s.k))) * (1 - s.y / (h * .6))));
        (orbit(day, w, h, [.16, .84, .72, .15], [.18, .64, .6, .17]) || [{ x: w * .74, y: h * .69, sky: 1 }]).forEach(q => { const x = q.x + look.x * 4, k = q.moon ? .6 : 1; shine(g, A.sun, x, q.y + h * .01, Math.max(w, h) * .56 * k, h * .62 * k, v(.85, .42) * q.sky * (1 + .04 * Math.sin(t * .29)), C.s); shine(g, A.sun, x, q.y - h * .01, h * .26 * k, h * .24 * k, v(.55, .3) * q.sky, C.s); if (day === null) return; if (q.moon) dab(g, moonFace, x, q.y, 33 * S, 33 * S, .95 * q.sky); else { dab(g, A.sun, x, q.y, 96 * S, 96 * S, .7 * q.sky); dab(g, A.disc, x, q.y, 37 * S, 37 * S, q.sky); } });
        drift(g, A.high, t * 3 - look.x * 4, h * .04, CW, h * .44, w, v(.8, .4));
        const fly = (lo, hi, tones) => P.forEach(p => { if (p.z < lo || p.z >= hi) return; const px = -look.x * p.z * 14, py = -look.y * p.z * 8, in_ = ease(0, 1.2, p.age); g.save(); g.translate(px, py);
          // the trail is one stroke that thins to nothing behind the plane
          const q = p.trail, n = q.length; if (n > 6) { const a = q[0], b = [p.x, p.y], gr = g.createLinearGradient(...a, ...b), k = C.a * mix(.35, .9, p.z) * in_ * (1 - p.go * .6); gr.addColorStop(0, ink(C.trail, 0)); gr.addColorStop(.5, ink(C.trail, k * .28)); gr.addColorStop(.92, ink(C.trail, k)); gr.addColorStop(1, ink(C.trail, 0)); g.strokeStyle = gr; g.lineCap = 'round'; g.lineWidth = mix(1, 2, p.z) * S; g.beginPath(); g.moveTo(...a); for (let i = 1; i < n - 1; i++) g.quadraticCurveTo(...q[i], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); g.lineTo(...b); g.stroke(); }
          g.globalAlpha = in_; fold(g, p, t, C, tones); g.restore(); });
        const bank = (i, y, H, v, px, a) => drift(g, A.banks[i], t * v + i * 400 - look.x * px, h * y - look.y * px * .3 + Math.sin(t * .14 + i * 2) * 4, CW * [1, 1.15, 1.35][i], h * H, w, a);
        fly(0, .34, A.far); bank(0, .6, .42, 2.2, 5, .9); fly(.34, .7, A.mid); bank(1, .69, .42, 3.4, 9, .95); fly(.7, 9, A.near); bank(2, .81, .4, 5, 15, 1); },
      tap(x, y) { if (P.length > 18) return; const dir = x < w / 2 ? 1 : -1; P.push(Object.assign(born({ z: .85 }, true), { x, y, dir, a: dir > 0 ? -.35 : Math.PI + .35, kick: 2.6, extra: 1, next: 99, age: 0 })); }
    };
  }

  // high, open air, with a very quiet warm chord inside it that never quite settles
  function voice(k) {
    const { rnd, out } = k, low = k.pass('lowpass', 460), bed = k.air(.26, low), thin = k.air(.05, k.pass('bandpass', 1500, .6)); bed.connect(out); thin.connect(out); k.sway(bed.gain, .08, .041); k.sway(low.frequency, 120, .029); k.sway(thin.gain, .022, .063); k.hours(thin.gain, .05, .03);
    k.every(8, 14, at => k.swell(at, rnd(10, 15), .45, 260, rnd(620, 1150), rnd(.2, .42), out), .3);
    const room = k.room(4, 1500), pad = k.level(1), dry = k.level(.45), soft = k.pass('lowpass', 1100); k.chain(pad, soft, dry, out); soft.connect(room); k.hours(soft.frequency, 1100, 620);
    // each voice of the chord breathes in and out at its own pace
    [146.8, 220, 277.2, 329.6, 440].forEach((f, i) => [-1, 1].forEach(d => { const o = k.ac.createOscillator(), g = k.level(.017); o.type = i < 2 ? 'triangle' : 'sine'; o.frequency.value = f * (1 + d * .0013); k.sway(g.gain, .015, .031 + i * .0131 + d * .002); k.chain(o, g, k.side(d * .5), pad); o.start(); }));
  }
  voice.loud = 1.1;
  return { name: 'Paper planes', seed: 245489, make: (w, h, R) => develop(scene(w, h, R)), sound: (ac, out) => studio(ac, out, voice) };
  })();

  /* ---------- snowfall: a quiet valley, pines in the mist and one lit window; a double tap brings a flurry ---------- */
  SCENES.snow = (() => {
  function scene(w, h, R) {
    const S = clamp(Math.min(w / 1200, h / 720), .6, 1.25), M = 40, CW = Math.max(1200, w), mistF = [field(512, 128, R, 3, 2), field(512, 128, R, 4, 2)];
    const LOOK = {
      light: { sky: ['#8fa8ca', '#b4c5dd', '#dcd9e4', '#f6e3da'], sun: '#ffe8dc', ridge: ['#bcc6da', '#94a7c2', '#6b83a3'], fog: '#e6e3ea', snow: ['#ffffff', '#c6d5ea', '#bccce3'], flake: '#ffffff', wood: '#5b4c52', roof: '#ffffff', lamp: '#ffc56e', a: .95 },
      paper: { sky: ['#c5ab84', '#dbc49c', '#eedbb8', '#f8e6c4'], sun: '#fff5d6', ridge: ['#d3bd96', '#b69d75', '#8f7753'], fog: '#f0dfbd', snow: ['#fffbf0', '#ead9b9', '#d3bc93'], flake: '#fffdf5', wood: '#5f4833', roof: '#fffbf0', lamp: '#ffc460', a: .95 },
      dark: { sky: ['#050a1a', '#0e1836', '#25315e', '#4c4d7d'], sun: '#b9c8f5', ridge: ['#2b3866', '#1a2549', '#0f1732'], fog: '#3b467a', snow: ['#8e9dcb', '#4a5990', '#222d58'], flake: '#e8eeff', wood: '#120f1c', roof: '#97a5d0', lamp: '#ffb458', a: .85, star: 1 } };
    days(LOOK, {
      dawn: ['light', 'dark', .58, { sky: ['#1e2a58', '#505888', '#a08cac', '#f0bcac'], sun: '#ffc4ac', fog: '#a89cb8', s: .68, star: .3 }],
      day: ['light', 'light', 0, { sky: ['#7fb0e0', '#aecdec', '#d4e2ee', '#eef0f0'], sun: '#fffbf0', fog: '#e4ebf2' }],
      golden: ['light', 'paper', .4, { sky: ['#94a8cc', '#d8c4c8', '#f8cfa4', '#ffdca4'], sun: '#ffd490', fog: '#f4dcc8', snow: ['#fff6ea', '#e4cfd0', '#c4b4cc'] }],
      sunset: ['light', 'dark', .4, { sky: ['#4c5a92', '#94789f', '#e8988c', '#ffbc88'], sun: '#ffa870', fog: '#c89cac', snow: ['#f4d0cc', '#b898b8', '#8478a4'], s: .55, star: .1 }],
      dusk: ['light', 'dark', .8, { sky: ['#10183c', '#2c3064', '#5c4c7c', '#a06c84'], sun: '#e49098', s: .9, star: .5 }],
      night: ['dark', 'dark', 0, {}] });
    const hill = [x => h * .665 + (Math.sin(x / 260 + .4) * 30 + Math.sin(x / 101 + 2) * 9) * S, x => h * .745 + (Math.sin(x / 310 + 2.2) * 30 + Math.sin(x / 127) * 8) * S, x => h * .83 + (Math.sin(x / 360 + 4.1) * 24 + Math.sin(x / 170 + 1) * 7) * S, x => h * .91 + (Math.sin(x / 520 + 1.1) * 22 + Math.sin(x / 210 + 3) * 5) * S];
    const born = (p, any) => { const z = R(), near = R() < .07; return Object.assign(p, { z, near, x: R() * (w + 120) - 60, y: any ? R() * h : -40 - R() * 60, st: !near && z > .72 && R() < .24 ? Math.floor(R() * 3) : -1, r: near ? mix(9, 20, R()) : mix(1.3, 4.6, z * z), v: near ? mix(34, 46, R()) : mix(9, 29, z), k: R() * TAU, a: R() * TAU, va: (R() - .5) * .35, px: 0, py: 0 }); };
    const P = many(clamp(w * h / 6200, 60, 240), () => born({}, true)), stars = many(70, () => ({ x: R() * w, y: R() ** 1.5 * h * .5, s: mix(.5, 1.3, R() ** 3), k: R() * TAU, v: mix(.2, .6, R()) }));
    const cx = w * (w < 700 ? .68 : .73), cy = hill[2](cx) + 3 * S, puffs = many(9, i => ({ p: i / 9, k: R() * TAU })); let flurry = 0, gust = 0, lastTap = 0;
    return { LOOK,
      *skin(C, k) { const Q = seeded(7741), v = (a, b) => mix(a, b, C.s);
        // a pine is a stack of drooping tiers, a little uneven, dusted on the lit side
        const pine = (g, x, y, H, c, snow) => { const W = H * mix(.17, .23, Q()), n = 8; g.fillStyle = c; g.beginPath(); g.moveTo(x, y - H); const side = d => { const o = []; for (let i = 1; i <= n; i++) { const p = i / n, r = W * p ** .85 * mix(.82, 1.12, Q()); o.push([x + d * r, y - H + H * .96 * p + r * .12], [x + d * r * .5, y - H + H * .96 * p - H * .012]); } return o; };
          const r = side(1), l = side(-1); r.forEach(([a, b], i) => i % 2 ? g.lineTo(a, b) : g.quadraticCurveTo(x + (a - x) * .45, b - H * .05, a, b)); g.lineTo(x + W * .07, y + 3); g.lineTo(x - W * .07, y + 3); l.reverse().forEach(([a, b]) => g.lineTo(a, b)); g.closePath(); g.fill();
          if (snow) { g.save(); g.clip(); g.fillStyle = ink(C.snow[0], snow); for (let i = 1; i <= n; i++) { const p = i / n, rr = W * p ** .85, yy = y - H + H * .96 * p; g.beginPath(); g.ellipse(x - rr * mix(.25, .6, Q()), yy - H * .03, rr * mix(.2, .5, Q()), H * mix(.008, .017, Q()), -.4, 0, TAU); g.fill(); } g.restore(); } };
        const land = (i, y0, c, foot, trees) => sheet(w + M * 2, h - y0, k, g => { g.translate(M, -y0); trees && trees(g); g.beginPath(); g.moveTo(-M, h); for (let x = -M; x <= w + M; x += 5) g.lineTo(x, hill[i](x)); g.lineTo(w + M, h); g.closePath(); g.fillStyle = down(g, h * [.62, .7, .79, .87][i], h * [.82, .9, .93, 1][i], [[0, c], [1, foot]]); g.fill(); });
        const wood = (i, n, lo, hi, c, snow, gap) => g => { const xs = many(n, j => ((j + Q()) / n) * (w + M * 2) - M).filter(x => !gap || Math.abs(x - cx) > gap); xs.forEach(x => { const clump = .55 + .45 * Math.sin(x / 130 + i * 2); if (Q() > clump + .15) return; pine(g, x, hill[i](x) + 5, mix(lo, hi, Q()) * S * mix(.7, 1.1, clump), blend(c, C.fog, Q() * .14), snow); }); };
        const y = [.44, .47, .56, .8].map(v => h * v), layers = [];
        layers.push(land(0, y[0], blend(C.ridge[0], C.fog, .25), C.fog, wood(0, w / 11, 34, 70, C.ridge[0], 0))); yield;
        layers.push(land(1, y[1], blend(C.ridge[1], C.snow[1], .45), blend(C.snow[1], C.fog, .5), wood(1, w / 19, 66, 128, C.ridge[1], v(.22, .1)))); yield;
        layers.push(land(2, y[2], C.snow[0], C.snow[1], wood(2, w / 46, 104, 176, C.ridge[2], v(.5, .2), 96 * S))); yield; layers.push(land(3, y[3], C.snow[0], C.snow[2])); yield;
        const hut = sheet(150, 120, k * S * 1.5, g => { g.translate(75, 96); g.fillStyle = C.wood; g.fillRect(-24, -26, 48, 28); g.fillRect(9, -52, 8, 18); g.fillStyle = down(g, -26, 2, [[0, '#000000', .3], [1, '#000000', 0]]); g.fillRect(-24, -26, 48, 28);
          g.fillStyle = pour(g.createLinearGradient(0, -50, 0, -20), [[0, C.roof], [1, C.snow[1]]]); g.beginPath(); g.moveTo(0, -50); g.quadraticCurveTo(4, -49, 33, -24); g.quadraticCurveTo(35, -19, 29, -20); g.lineTo(0, -41); g.lineTo(-29, -20); g.quadraticCurveTo(-35, -19, -33, -24); g.quadraticCurveTo(-4, -49, 0, -50); g.fill(); g.fillStyle = C.wood; g.beginPath(); g.moveTo(0, -41); g.lineTo(-25, -23); g.lineTo(25, -23); g.closePath(); g.fill(); g.fillStyle = C.roof; g.beginPath(); g.ellipse(13, -53, 6, 2.6, 0, 0, TAU); g.fill();
          g.fillStyle = pour(g.createRadialGradient(-9, -12, 0, -9, -12, 9), [[0, '#fff3c8'], [1, C.lamp]]); g.fillRect(-15, -18, 11, 11); g.fillStyle = blend(C.wood, C.lamp, .35); g.fillRect(-10, -18, 1, 11); g.fillRect(-15, -13, 11, 1); g.fillStyle = blend(C.wood, '#000000', .3); g.fillRect(4, -18, 10, 20);
          g.fillStyle = C.snow[0]; g.beginPath(); g.ellipse(0, 4, 40, 5, 0, 0, TAU); g.fill(); });
        const star = many(3, v => sheet(48, 48, 3, g => { g.translate(24, 24); g.lineCap = 'round'; g.shadowColor = ink(C.flake, .9); g.shadowBlur = 9; g.strokeStyle = C.flake; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -19); g.stroke(); g.lineWidth = 1.1; g.beginPath(); [[7, 4], [11.5, 5.4], [15.5, 3]].forEach(([y, l], j) => { if (v === 1 && !j || v === 2 && j === 2) return; g.moveTo(-l, -y - l * .8); g.lineTo(0, -y); g.lineTo(l, -y - l * .8); }); g.stroke(); g.restore(); } }));
        yield; return { C, layers, hut, star, flake: blot(C.flake, .25), soft: blot(C.flake, .5), sun: blot(C.sun, 0, 256), disc: blot(blend(C.sun, '#fffdf2', .8), .6, 256), lamp: blot(C.lamp, 0, 256), smoke: blot(blend(C.fog, C.snow[0], .5)),
          mist: mistF.map(f => tint(f, C.fog, C.fog, 0, (n, v) => ease(-.3, .5, n) * Math.sin(v * Math.PI) ** 1.4 * .85)), back: sheet(8, h, 1, g => { g.fillStyle = down(g, 0, h * .8, [[0, C.sky[0]], [.36, C.sky[1]], [.72, C.sky[2]], [1, C.sky[3]]]); g.fillRect(0, 0, 8, h); }) }; },
      step(dt, t, hand) { flurry = Math.max(0, flurry - dt * .12); gust += (ease(0, .7, flurry) - gust) * (1 - Math.exp(-dt * 1.4)); const wind = Math.sin(t * .13) * 9 + Math.sin(t * .31 + 1) * 4 + gust * 44;
        P.forEach(p => { const d = Math.hypot(p.x - hand.x, p.y - hand.y); if (d < 120) { const f = (1 - d / 120) ** 2 * 95 * hand.on * dt; p.px += (p.x - hand.x) / (d + 1) * f; p.py += (p.y - hand.y) / (d + 1) * f; } const q = Math.exp(-dt * 1.1); p.px *= q; p.py *= q;
          p.x += (wind * mix(.35, 1.2, p.z) + Math.sin(t * .55 + p.k) * 7 + p.px) * dt; p.y += (p.v * (1 + gust * 1.1) + Math.sin(t * .8 + p.k * 2) * 2 + p.py) * dt; p.a += p.va * dt; if (p.y > h + 30) { if (p.extra) p.gone = 1; else born(p); } if (p.x > w + 65) p.x = -60; if (p.x < -65) p.x = w + 60; });
        for (let i = P.length; i--;) if (P[i].gone) P.splice(i, 1); },
      draw(g, t, look, A, day) { const { C } = A, v = (a, b) => mix(a, b, C.s), y = [.44, .47, .56, .8].map(q => h * q), glow = .88 + .08 * Math.sin(t * .9) + .04 * Math.sin(t * 2.3 + 1); g.drawImage(A.back, 0, 0, w, h);
        if (C.star > .01) stars.forEach(s => dab(g, dot, s.x, s.y, s.s * 1.8, s.s * 1.8, C.star * (.25 + .4 * (.5 + .5 * Math.sin(t * s.v + s.k))) * (1 - s.y / (h * .55))));
        (orbit(day, w, h, [.12, .88, .62, .19], [.16, .58, .5, .17]) || [C.s ? { moon: true, x: w * .3, y: h * .24, sky: 1 } : { x: w * .3, y: h * .5, sky: 1 }]).forEach(q => { const x = q.x + look.x * 4;
          if (q.moon) { dab(g, A.sun, x, q.y, h * .52, h * .52, .3 * q.sky); dab(g, A.sun, x, q.y, h * .15, h * .15, .45 * q.sky); dab(g, moonFace, x, q.y, 27 * S, 27 * S, .95 * q.sky); }
          else { dab(g, A.sun, x, q.y, Math.max(w, h) * .55, h * .5, v(.9, .45) * q.sky); if (day !== null) { dab(g, A.sun, x, q.y, h * .16, h * .16, .5 * q.sky); dab(g, A.sun, x, q.y, 84 * S, 84 * S, .7 * q.sky); dab(g, A.disc, x, q.y, 32 * S, 32 * S, q.sky); } } });
        const layer = (i, p) => g.drawImage(A.layers[i], -M - look.x * p, y[i], w + M * 2, h - y[i]), snow = (lo, hi) => P.forEach(p => { if (p.near || p.z < lo || p.z >= hi) return; const a = mix(.45, 1, p.z) * C.a, x = p.x - look.x * p.z * 9, yy = p.y - look.y * p.z * 5; if (p.st < 0) dab(g, A.flake, x, yy, p.r * 1.25, p.r * 1.25, a); else { g.globalAlpha = a * .9; at(g, x, yy, p.a, .42 * S, .42 * S, () => g.drawImage(A.star[p.st], -24, -24, 48, 48)); g.globalAlpha = 1; } });
        layer(0, 3); drift(g, A.mist[0], t * 3 - look.x * 4, h * .56, CW, h * .24, w, v(.95, .6)); snow(0, .25); layer(1, 6); drift(g, A.mist[1], -t * 3.8 + 300 - look.x * 8, h * .67, CW * 1.2, h * .22, w, v(.8, .5));
        layer(2, 10); const x = cx - look.x * 10, u = S * 1.5; shine(g, A.lamp, x - 9 * u, cy - 12 * u, 120 * S, 100 * S, v(.28, .5) * glow, C.s);
        puffs.forEach(q => { const p = (q.p + t * .032) % 1; dab(g, A.smoke, x + 13 * u + (p * p * 46 + Math.sin(t * .4 + p * 5) * 5 * p) * S + gust * p * 40, cy - 56 * u - p * 105 * S, mix(4, 24, p) * S, mix(4, 21, p) * S, ease(0, .12, p) * (1 - p) ** 1.5 * v(.85, .4)); });
        g.drawImage(A.hut, x - 75 * u, cy - 96 * u, 150 * u, 120 * u); dab(g, A.lamp, x - 9 * u, cy - 12 * u, 26 * S, 24 * S, .75 * glow); dab(g, A.lamp, x - 12 * u, cy + 9 * u, 64 * S, 11 * S, v(.3, .55) * glow);
        snow(.25, .7); layer(3, 16); snow(.7, 2); P.forEach(p => { if (p.near) dab(g, A.soft, p.x - look.x * 26, p.y - look.y * 14, p.r * S, p.r * S, v(.38, .16)); }); },
      tap() { const n = performance.now(); if (n - lastTap < 420 && P.length < 420) { flurry = 1; for (let i = 0; i < 90; i++) { const p = born({}); p.y = -30 - R() * h * .9; p.extra = 1; P.push(p); } } lastTap = n; }
    };
  }

  // muffled wind across the valley, and the fire in the cabin; the fire comes closer after dark
  function voice(k) {
    const { rnd, out } = k, hollow = k.pass('bandpass', 330, 1.4), wind = k.air(.2, hollow), bed = k.air(.17, k.pass('lowpass', 260)); wind.connect(out); bed.connect(out); k.sway(hollow.frequency, 90, .037); k.sway(wind.gain, .08, .059); k.sway(bed.gain, .05, .043);
    k.every(9, 15, at => k.swell(at, rnd(9, 14), .45, 230, rnd(420, 760), rnd(.16, .36), out), .3);
    const fire = k.level(.6); fire.connect(out); k.hours(fire.gain, .55, 1);
    const low = k.air(.13, k.pass('lowpass', 170)); low.connect(fire); k.sway(low.gain, .04, .31);
    const crackle = k.pass('highpass', 500); k.chain(crackle, k.pass('lowpass', 3800), fire);
    // sparks: mostly tiny ticks, sometimes a small run of them, seldom a real pop
    [16.7, 11.9].forEach(sec => k.tape(sec, put => { const tick = (t, v, d) => { const f = rnd(700, 2600), side = rnd(-.3, .45); put(t, d * 6, x => v * Math.exp(-x / d) * (.55 * (Math.random() * 2 - 1) + .45 * Math.sin(TAU * f * x)), side); };
      for (let i = 0; i < sec * 3.2; i++) tick(rnd(0, sec), .085 * Math.random() ** 2 + .012, rnd(.0012, .005)); for (let i = 0; i < sec / 3; i++) { let t = rnd(0, sec); for (let j = 0, m = rnd(3, 9); j < m; j++) tick(t += rnd(.02, .1), rnd(.015, .06), rnd(.001, .004)); } for (let i = 0; i < 2; i++) tick(rnd(0, sec), rnd(.07, .1), .007); }).connect(crackle));
  }
  voice.loud = 1.5;
  return { name: 'Snowfall', seed: 372193, make: (w, h, R) => develop(scene(w, h, R)), sound: (ac, out) => studio(ac, out, voice) };
  })();

  /* ---------- soft snow: nothing but snow and light. Fine snow far off, a few true crystals turning in focus, and large soft flakes passing close by; a tap breathes on them ---------- */
  SCENES.soft = (() => {
  function scene(w, h, R) {
    const S = clamp(Math.min(w / 1200, h / 720), .7, 1.25), CW = Math.max(1200, w), veils = [field(512, 160, R, 3, 2), field(512, 160, R, 2, 2)];
    const LOOK = {
      light: { sky: ['#86a1c8', '#a9bbda', '#c8cfe5', '#e2d8e4'], sun: '#fff0ea', haze: '#eceaf4', flake: '#ffffff', a: 1 },
      paper: { sky: ['#b7966e', '#cbad84', '#dcc49d', '#e9d7b6'], sun: '#fff2d4', haze: '#f3e6ca', flake: '#fffdf6', a: 1 },
      dark: { sky: ['#060a1c', '#0f1938', '#1d2a56', '#343f70'], sun: '#8aa4e8', haze: '#4a5b96', flake: '#e4ecff', a: .9 } };
    days(LOOK, {
      dawn: ['light', 'dark', .55, { sky: ['#2a3568', '#5a6096', '#a08eb4', '#e4b3b2'], sun: '#ffc8b4', haze: '#c0a9c0', s: .62 }],
      day: ['light', 'light', 0, { sky: ['#719fd3', '#98bbe0', '#bcd2e9', '#d8e2ee'], sun: '#ffffff', haze: '#edf3fa' }],
      golden: ['light', 'paper', .4, { sky: ['#8796c2', '#baa5bc', '#e2b49c', '#f0c696'], sun: '#ffdda0', haze: '#f6dcc6' }],
      sunset: ['light', 'dark', .45, { sky: ['#424d88', '#836d9e', '#cc8292', '#eea684'], sun: '#ffb284', haze: '#d0a0b0', s: .5 }],
      dusk: ['light', 'dark', .85, { sky: ['#131a40', '#2e3266', '#584a7c', '#866284'], sun: '#d6929e', haze: '#75658f', s: .88 }],
      night: ['dark', 'dark', 0, {}] });
    // six crystals, each grown from its own numbers: a plate at the heart and arms that branch alike on every side
    const grown = many(6, i => ({ plate: mix(3, 8, R()), tip: R() < .5, ribs: many(3 + i % 3, j => ({ at: mix(10, 33, (j + mix(.1, .7, R())) / (3 + i % 3)), len: mix(4, 12, R()) * (1 - j * .1), lean: mix(.75, 1.05, R()) })) }));
    const born = (p, any) => { const z = p.z ?? R(); return Object.assign(p, { z, x: R() * (w + 160) - 80, y: any ? R() * (h + 80) - 40 : -50 - R() * 90, k: R() * TAU, a: R() * TAU, va: (R() - .5) * .3, f: R() * TAU, vf: mix(.18, .5, R()), px: 0, py: 0 }); };
    const fine = many(clamp(w * h / 6000, 80, 300), () => { const p = born({}, true); p.r = mix(1.1, 4.4, p.z ** 1.6) * S; p.v = mix(8, 27, p.z); return p; });
    const stars = many(clamp(w / 100, 6, 14), i => Object.assign(born({ z: mix(.7, 1.05, R()) }, true), { r: mix(8, 17, R()) * S, v: mix(17, 27, R()), n: i % 6 }));
    const near = many(clamp(w / 95, 6, 14), () => { const p = born({ z: mix(1.4, 2.4, R()) }, true); p.r = mix(20, 62, R() ** 1.5) * S; p.v = mix(26, 44, R()); p.o = mix(.09, .24, R()); return p; });
    const all = [fine, stars, near];
    return { LOOK,
      *skin(C) {
        const crystal = grown.map(q => sheet(96, 96, 2, g => { g.translate(48, 48); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = C.flake; g.shadowColor = ink(C.flake, .8); g.shadowBlur = 7;
          const hex = r => { g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(Math.sin(i * TAU / 6) * r, -Math.cos(i * TAU / 6) * r); g.closePath(); };
          for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); g.lineWidth = 1.7; g.beginPath(); g.moveTo(0, -q.plate * .6); g.lineTo(0, -40); g.stroke(); g.lineWidth = 1.15; g.beginPath(); q.ribs.forEach(b => [-1, 1].forEach(d => { g.moveTo(0, -b.at); g.lineTo(d * Math.sin(b.lean) * b.len, -b.at - Math.cos(b.lean) * b.len); })); g.stroke(); if (q.tip) { g.fillStyle = C.flake; g.beginPath(); g.arc(0, -40, 1.7, 0, TAU); g.fill(); } g.restore(); }
          g.fillStyle = ink(C.flake, .35); hex(q.plate); g.fill(); g.lineWidth = 1; g.stroke(); })); yield;
        // out of focus a flake becomes a disc of light, a little brighter toward its rim
        const orb = sheet(160, 160, 1, g => { g.fillStyle = pour(g.createRadialGradient(80, 80, 0, 80, 80, 80), [[0, C.flake, .62], [.55, C.flake, .7], [.76, C.flake, 1], [.9, C.flake, .3], [1, C.flake, 0]]); g.fillRect(0, 0, 160, 160); }); yield;
        return { C, crystal, orb, flake: blot(C.flake, .3), soft: blot(C.flake), sun: blot(C.sun, 0, 256), haze: blot(C.haze, 0, 256),
          veil: veils.map(f => tint(f, C.haze, C.haze, 0, (n, v) => ease(-.15, .7, n) * Math.sin(v * Math.PI) ** 1.3 * .7)),
          back: sheet(8, h, 1, g => { g.fillStyle = down(g, 0, h, C.sky.map((c, i) => [i / 3, c])); g.fillRect(0, 0, 8, h); }) }; },
      step(dt, t, hand) { const lull = 7 * Math.sin(t * .11) + 4 * Math.sin(t * .27 + 1), hold = Math.exp(-dt * 1.1);
        all.forEach(list => { for (let i = list.length; i--;) { const p = list[i], dx = p.x - hand.x, dy = p.y - hand.y, d = Math.hypot(dx, dy);
          if (d < 150) { const f = (1 - d / 150) ** 2 * 85 * hand.on * dt; p.px += dx / (d + 1) * f; p.py += dy / (d + 1) * f; } p.px *= hold; p.py *= hold;
          // neighbours ride the same slow currents, so the snow moves as one body of air
          const u = Math.sin(p.y * .0046 + t * .21) + .6 * Math.sin(p.x * .0031 - t * .16 + 2), l = Math.cos(p.x * .0038 + t * .19 + p.z);
          p.x += ((lull + u * 9) * mix(.45, 1.1, Math.min(1, p.z)) + Math.sin(t * .5 + p.k) * 4 + p.px) * dt; p.y += (p.v * (1 + .16 * l) + p.py) * dt; p.a += p.va * dt; p.f += p.vf * dt;
          const e = p.r + 20; if (p.y > h + e) { if (p.extra) { list.splice(i, 1); continue; } born(p); p.y = -e - R() * 60; } if (p.x > w + 85) p.x = -80; if (p.x < -85) p.x = w + 80; } }); },
      draw(g, t, look, A, day) { const { C } = A, v = (a, b) => mix(a, b, C.s), big = Math.max(w, h); g.drawImage(A.back, 0, 0, w, h);
        const lamps = orbit(day, w, h, [.14, .86, .66, .12], [.2, .74, .5, .14]) || [{ x: w * .68, y: h * .2, sky: 1 }]; lamps.forEach(q => { const x = q.x + look.x * 5, y = q.y + look.y * 3, b = q.sky * (1 + .05 * Math.sin(t * .26)); shine(g, A.sun, x, y, big * .6, big * .52, v(.62, .4) * b, C.s); shine(g, A.sun, x, y, big * .22, big * .21, v(.5, .34) * b, C.s); });
        // a flake is brighter the nearer it hangs to the light
        const reach = big * .5, lit = p => { let l = .74; for (const q of lamps) l = Math.max(l, mix(.74, 1.25, q.sky * Math.max(0, 1 - Math.hypot(p.x - q.x, p.y - q.y) / reach))); return l * C.a; };
        const dust = (lo, hi) => fine.forEach(p => { if (p.z >= lo && p.z < hi) dab(g, p.z < .3 ? A.soft : A.flake, p.x - look.x * p.z * 9, p.y - look.y * p.z * 6, p.r * 1.35, p.r * 1.35, mix(.4, .95, p.z) * lit(p)); });
        dust(0, .35); drift(g, A.veil[0], t * 3.2 - look.x * 6, h * .08, CW, h * .6, w, v(.42, .3)); dust(.35, .7); drift(g, A.veil[1], -t * 4.4 + 300 - look.x * 10, h * .46, CW * 1.3, h * .62, w, v(.55, .34)); dust(.7, 2);
        stars.forEach(p => { const c = Math.cos(p.f), m = p.r / 42; g.globalAlpha = Math.min(1, (.5 + .5 * c ** 8) * lit(p)); at(g, p.x - look.x * 13, p.y - look.y * 9, p.a, m, m * mix(.42, 1, Math.abs(c)), () => g.drawImage(A.crystal[p.n], -48, -48, 96, 96)); }); g.globalAlpha = 1;
        near.forEach(p => dab(g, A.orb, p.x - look.x * p.z * 17, p.y - look.y * p.z * 11, p.r, p.r, p.o * lit(p) * v(1, .72))); },
      tap(x, y) { if (fine.length > 420) return; for (let i = 0; i < 16; i++) { const a = R() * TAU, f = mix(20, 90, R()), p = born({ z: mix(.4, 1, R()) }, true); Object.assign(p, { x, y, px: Math.cos(a) * f, py: Math.sin(a) * f - 25, r: mix(1.6, 4.4, R()) * S, v: mix(12, 24, R()), extra: 1 }); fine.push(p); }
        all.forEach(l => l.forEach(p => { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy); if (d > 1 && d < 260) { const f = (1 - d / 260) ** 2 * 70; p.px += dx / d * f; p.py += dy / d * f; } })); }
    };
  }

  // the hush of falling snow: soft, muffled air, and slow glassy notes that swell and melt away
  function voice(k) {
    const { rnd, out } = k, bed = k.air(.2, k.pass('lowpass', 300)), hush = k.air(.034, k.pass('bandpass', 1300, .5)); bed.connect(out); hush.connect(out); k.sway(bed.gain, .06, .039); k.sway(hush.gain, .014, .067); k.hours(hush.gain, .034, .022);
    k.every(9, 15, at => k.swell(at, rnd(10, 15), .46, 220, rnd(440, 820), rnd(.12, .27), out), .3);
    const room = k.room(4.5, 2400), dry = k.level(.3), glass = k.level(1); dry.connect(out); glass.connect(dry); glass.connect(room); k.hours(glass.gain, 1, .85);
    let i = 3; k.every(6, 12, at => { const scale = [293.7, 370, 440, 493.9, 587.3, 740, 880]; i = clamp(i + Math.round(rnd(-2.4, 2.4)), 0, 6); k.note(at, scale[i], rnd(.035, .06), [[1, 1, 6], [2, .22, 4], [3.01, .06, 2.4]], glass, rnd(-.45, .45), .55); if (Math.random() < .45) k.note(at + rnd(.9, 1.8), scale[clamp(i + 2, 0, 6)], rnd(.022, .04), [[1, 1, 5], [2, .18, 3]], glass, rnd(-.45, .45), .6); }, 3);
  }
  voice.loud = 1.4;
  return { name: 'Soft snow', seed: 518207, make: (w, h, R) => develop(scene(w, h, R)), sound: (ac, out) => studio(ac, out, voice) };
  })();

  /* ---------- sunrise horizon: the sun comes up slowly over still water and lays a path of light. In Auto the light follows the clock ---------- */
  SCENES.sunrise = (() => {
  function scene(w, h, R) {
    const line = Math.round(h * .68), r = clamp(Math.min(w, h) * .068, 26, 62), cx = w * .5, M = 30, CW = Math.max(1100, w * .9);
    const veils = [field(512, 128, R, 3, 2), field(512, 128, R, 4, 2)];
    const stars = many(90, () => ({ x: R() * w, y: Math.pow(R(), 1.5) * line * .7, s: mix(.5, 1.3, R() ** 3), k: R() * TAU, v: mix(.25, .7, R()) }));
    const path = many(120, i => ({ p: Math.pow((i + R()) / 120, 1.35), o: R() + R() + R() - 1.5, k: R() * TAU, v: mix(.35, .85, R()), l: mix(.6, 1.3, R()) }));
    const calm = many(46, () => ({ p: Math.pow(R(), .9), x: R(), k: R() * TAU, v: mix(.16, .4, R()), l: mix(.7, 1.6, R()) }));
    const LOOK = {
      light: { sky: ['#bfd0e8', '#dcd8ea', '#f7dcd8', '#ffe3c6'], sea: ['#fbdcc6', '#d3cfdf', '#9fb6d1'], sun: '#fffaf0', glow: '#ffd29a', wide: '#ffc4a8', far: '#c3b4c6', near: '#a29cb6', lit: '#fffaf6', shade: '#eec5c6', glint: '#fffdf6', n: { s: 0, a: .95 } },
      paper: { sky: ['#e2cfae', '#ecd4ab', '#f4cf9c', '#fbe0b2'], sea: ['#f4d3a0', '#cfb68e', '#a3906f'], sun: '#fffbea', glow: '#ffdc98', wide: '#f7b878', far: '#cbaa82', near: '#ab8d69', lit: '#fff8e8', shade: '#e0b587', glint: '#fffbe8', n: { s: 0, a: .9 } },
      dark: { sky: ['#070b1b', '#151737', '#41294c', '#b7655a'], sea: ['#9d5a58', '#2c2444', '#080c1c'], sun: '#ffe0b4', glow: '#ff9c62', wide: '#d8566a', far: '#4a2f4c', near: '#271f3c', lit: '#e39a86', shade: '#8a4f62', glint: '#ffc894', n: { s: 1, a: .8, star: 1 } },
      // the hours between, used by Auto
      night: { sky: ['#050816', '#0a112c', '#152046', '#2b3a66'], sea: ['#26355f', '#111a3a', '#050918'], sun: '#ffd9b0', glow: '#8fa8e0', wide: '#46609f', far: '#1c2749', near: '#111933', lit: '#8494c0', shade: '#36456f', glint: '#cddaff', n: { s: 1, a: .62, star: 1, wide: .3, halo: .3, c0: .26, c1: .3, mist: .22, deep: .3 } },
      dawn: { sky: ['#18204a', '#453f70', '#946a8e', '#e9a48c'], sea: ['#cf9088', '#5c4f7a', '#1a2148'], sun: '#ffe0b4', glow: '#ffb27c', wide: '#e4787c', far: '#6e4e72', near: '#3e325a', lit: '#f2b8a6', shade: '#8c6280', glint: '#ffd4b0', n: { s: .85, a: .85, star: .3 } },
      morning: { sky: ['#93bbe2', '#b8d3ec', '#dbe6ef', '#f5ebda'], sea: ['#e6e6e0', '#aac5da', '#7199bb'], sun: '#fffdf4', glow: '#fff0c8', wide: '#ffe7cc', far: '#adbdcf', near: '#8ea5bb', lit: '#ffffff', shade: '#cfdbe9', glint: '#ffffff', n: { s: .1, a: .95 } },
      noon: { sky: ['#74abdd', '#9fc7ea', '#c9e0f1', '#e8f0f2'], sea: ['#d3e3ea', '#90bad6', '#5589b1'], sun: '#ffffff', glow: '#fff8de', wide: '#f6f3e4', far: '#a3bdd2', near: '#7f9fba', lit: '#ffffff', shade: '#cadbea', glint: '#ffffff', n: { s: .1, a: .9, wide: .4 } },
      golden: { sky: ['#9db5d6', '#d9cacb', '#f6cfa2', '#ffd796'], sea: ['#f8cb94', '#bda8a8', '#7489a8'], sun: '#fff6da', glow: '#ffc670', wide: '#ffa46c', far: '#b39496', near: '#8d778a', lit: '#fff1dc', shade: '#e2ad98', glint: '#fff1ce', n: { s: 0, a: .95 } },
      sunset: { sky: ['#4c5c92', '#9a7ba4', '#e69282', '#ffb872'], sea: ['#f2a676', '#8a6890', '#33406e'], sun: '#ffe4ac', glow: '#ff9e56', wide: '#f2666c', far: '#805a78', near: '#524266', lit: '#ffc8a6', shade: '#a06a88', glint: '#ffd4a0', n: { s: .55, a: .95 } } };
    const HOURS = [[0, 'night'], [4.3, 'night'], [5.5, 'dawn'], [6.8, 'light'], [9, 'morning'], [12.5, 'noon'], [15.8, 'morning'], [17.6, 'golden'], [18.7, 'sunset'], [19.6, 'dark'], [21.2, 'night'], [24, 'night']];
    const LAYERS = ['back', 'hills', 'halo', 'wide', 'sun', 'glint', 'mist', 'cloud0', 'cloud1'], made = {};
    const land = (amp, k1, gap) => g => { g.beginPath(); g.moveTo(-M, line + 1); for (let x = -M; x <= w + M; x += 4) { const q = Math.abs(x - cx) / (w / 2), up = ease(gap, 1.05, q); g.lineTo(x, line - up * amp * (.72 + .2 * Math.sin(x / 150 + k1) + .09 * Math.sin(x / 57 + k1 * 2) + .03 * Math.sin(x / 19))); } g.lineTo(w + M, line + 1); g.closePath(); g.fill(); };
    const mood = name => { if (made[name]) return made[name]; const C = LOOK[name], s = C.n.s, v = (a, b) => mix(a, b, s);
      return made[name] = { halo: blot(C.glow, 0, 256), wide: blot(C.wide, 0, 256), sun: blot(C.sun, .8, 256), glint: blot(C.glint), mist: blot(C.sky[3]),
        n: { star: 0, wide: v(.55, .5), halo: v(.7, .5), c0: v(.8, .42), c1: v(.75, .5), mist: v(.7, .3), deep: v(.62, .5), core: v(.42, .2), calm: v(.34, .1), ...C.n },
        hills: sheet(w + M * 2, line * .4, sharp, g => { g.translate(M, -line * .6); g.fillStyle = down(g, line - h * .1, line, [[0, C.far, .75], [1, C.far, .2]]); land(h * .085, 1.3, .3)(g); g.fillStyle = down(g, line - h * .055, line, [[0, C.near, .8], [1, C.near, .35]]); land(h * .05, 3.3, .52)(g); }),
        back: sheet(8, h, 1, g => { g.fillStyle = down(g, 0, line, [[0, C.sky[0]], [.42, C.sky[1]], [.76, C.sky[2]], [1, C.sky[3]]]); g.fillRect(0, 0, 8, line + 1); g.fillStyle = down(g, line, h, [[0, C.sea[0]], [.38, C.sea[1]], [1, C.sea[2]]]); g.fillRect(0, line, 8, h - line); }),
        ...Object.fromEntries(veils.map((f, i) => ['cloud' + i, tint(f, C.lit, C.shade, 1.3, (n, v) => ease(.0, .62, n + .06) * Math.sin(v * Math.PI) ** 1.4 * [.8, .6][i])])) }; };
    // one mood poured into the next: each layer is an exact mix of the two, so the light never jumps
    const between = {}, fuse = (a, b, p) => { if (a === b || p <= 0) return a; if (p >= 1) return b;
      LAYERS.forEach(k => { const c = between[k] || (between[k] = document.createElement('canvas')), g = c.getContext('2d'); if (c.width !== a[k].width || c.height !== a[k].height) { c.width = a[k].width; c.height = a[k].height; } g.globalCompositeOperation = 'copy'; g.globalAlpha = 1 - p; g.drawImage(a[k], 0, 0); g.globalCompositeOperation = 'lighter'; g.globalAlpha = p; g.drawImage(b[k], 0, 0); });
      return { ...between, n: Object.fromEntries(Object.keys(a.n).map(k => [k, mix(a.n[k], b.n[k], p)])) }; };
    // how high something stands that crosses the sky in `len` hours and is highest at `top`
    const arc = (hour, top, len) => { const x = (hour - top + 36) % 24 - 12; return { d: .5 + x / len, up: Math.cos(Math.min(Math.PI, Math.abs(x) / len * Math.PI)) }; };
    const star = blot('#ffffff'), moon = sheet(256, 256, 1, g => { g.drawImage(blot('#eef2ff', .86, 256), 0, 0); g.globalCompositeOperation = 'source-atop'; [[88, 84, 62, .3], [156, 100, 48, .2], [104, 160, 66, .24], [182, 168, 40, .16]].forEach(([x, y, s, a]) => dab(g, blot('#9fb0d8'), x, y, s, s, a)); });
    let up = 0, A, sharp = 1, day = null, mark = '';
    return {
      get up() { return up; }, set up(v) { up = v; },
      skin(T, k) { if (k !== sharp) { sharp = k; for (const n in made) delete made[n]; } mark = ''; if (T === 'auto') return; day = null; A = mood(T); },
      // sets the hour of the day (0 to 24); answers how much of a night it is
      hour(v) { day = v; const j = Math.max(1, HOURS.findIndex(q => q[0] > v)), [a, from] = HOURS[j - 1], [b, to] = HOURS[j], p = (v - a) / (b - a), m = j + ':' + Math.round(p * 1500); if (m !== mark) { mark = m; A = fuse(mood(from), mood(to), p); } return A.n.s; },
      // prepares one more hour ahead of time; false once all are ready
      warm() { const q = HOURS.find(q => !made[q[1]]); if (q) mood(q[1]); return !!q; },
      close() { [...Object.values(made), between].forEach(free); for (const n in made) delete made[n]; },
      step(dt) { if (day === null) up = Math.min(1, up + dt / 22); },
      draw(g, t, look) { const n = A.n, e = 1 - (1 - up) ** 3, breath = 1 + Math.sin(t * .32) * .03, bob = Math.sin(t * .13) * 2;
        // light is added on a dark sky and laid over a bright one
        const shine = (b, x, y, rx, ry, a) => { if (n.s < 1) dab(g, b, x, y, rx, ry, a * (1 - n.s)); if (n.s > 0) { g.globalCompositeOperation = 'screen'; dab(g, b, x, y, rx, ry, a * n.s); g.globalCompositeOperation = 'source-over'; } };
        // what shines: size, light in the sky, light on the water
        let suns = [{ x: cx, y: line + r * .7 - e * r * 2.5 + bob, face: A.sun, size: 1, sky: mix(.5, 1, e), sea: e }];
        if (day !== null) { const s = arc(day, 12.5, 13), m = arc(day, .5, 9.6), at = q => ({ x: w * mix(.36, .64, q.d), y: line + r * .7 - q.up * line * .62 + bob });
          suns = [{ ...at(s), face: A.sun, size: 1, sky: ease(-.5, .08, s.up), sea: ease(-.02, .22, s.up) }, { ...at(m), face: moon, size: .72, sky: ease(0, .3, m.up), sea: ease(.04, .4, m.up) }].filter(q => q.sky > 0); }
        suns.forEach(q => q.x += look.x * 3);
        g.drawImage(A.back, 0, 0, w, h);
        if (n.star > .01) stars.forEach(s => dab(g, star, s.x, s.y, s.s * 1.8, s.s * 1.8, n.star * (.3 + .45 * (.5 + .5 * Math.sin(t * s.v + s.k))) * (1 - s.y / line)));
        g.save(); g.beginPath(); g.rect(0, 0, w, line); g.clip();
        suns.forEach(q => { const z = r * q.size; shine(A.wide, q.x, line, w * .62, h * .5 * breath, n.wide * q.sky); shine(A.halo, q.x, q.y, z * 7.5 * breath, z * 7.5 * breath, n.halo * q.sky); shine(A.halo, q.x, q.y, z * 2.9, z * 2.9, .75 * (day === null ? 1 : q.sky)); dab(g, q.face, q.x, q.y, z * 1.1, z * 1.1, 1); });
        drift(g, A.cloud0, t * 3.2 + look.x * 5, line * .2, CW, line * .44, w, n.c0); drift(g, A.cloud1, -t * 2.1 + CW * .4 + look.x * 9, line * .5, CW * 1.25, line * .4, w, n.c1);
        g.restore();
        const hx = -M + look.x * 8, hh = line * .4; g.drawImage(A.hills, hx, line - hh, w + M * 2, hh);
        g.save(); g.beginPath(); g.rect(0, line, w, h - line); g.clip(); g.globalAlpha = .34; g.translate(0, line * 2); g.scale(1, -1); g.translate(0, line * .3); g.scale(1, .7); g.drawImage(A.hills, hx, line - hh, w + M * 2, hh); g.restore();
        dab(g, A.mist, cx, line, w * .75, h * .045, n.mist);
        // the water: a broad glow under the sun, then slow glints that swell and fade where they are
        const deep = h - line; g.save(); g.beginPath(); g.rect(0, line, w, deep); g.clip();
        suns.forEach(q => { const z = r * q.size; shine(A.halo, q.x, line, z * 3.4, deep * 1.05, n.deep * q.sea); shine(A.glint, q.x, line, z * 1.3, deep * .75, n.core * q.sea); });
        calm.forEach(q => { const b = .5 + .5 * Math.sin(t * q.v + q.k); shine(A.glint, ((q.x * 1.2 + t * .0016 * q.l) % 1.2 - .1) * w, line + 6 + q.p * deep, mix(40, 190, q.p) * q.l, mix(.8, 3.2, q.p), b * b * n.calm); });
        suns.forEach(s => { if (s.sea > .01) path.forEach(q => { const z = r * s.size, b = .5 + .5 * Math.sin(t * q.v + q.k), wd = mix(z * .45, z * 1.7, q.p) * q.l; shine(A.glint, s.x + q.o * mix(.75, 2.6, q.p) * z + Math.sin(t * .3 + q.k) * 5, line + 3 + q.p * deep * .96, wd * (.6 + .4 * b), mix(1.1, 4.2, q.p), b * b * (1 - q.p * .72) * n.a * s.sea * Math.exp(-q.o * q.o * .9)); }); });
        g.restore(); }
    };
  }

  /* ---------- the sound of the sea, made here from filtered noise: a far-off hush, a little air, and waves that come in every few seconds ---------- */
  function sea(ac, out) {
    const rate = ac.sampleRate, n = rate * 9 | 0, lap = rate >> 1, noise = ac.createBuffer(2, n, rate);
    for (let c = 0; c < 2; c++) { const d = noise.getChannelData(c), a = new Float32Array(n + lap); let p = 0, q = 0, s = 0;
      for (let i = -4000; i < a.length; i++) { const x = Math.random() * 2 - 1; p = .99765 * p + x * .099046; q = .963 * q + x * .2965164; s = .57 * s + x * 1.0526913; if (i >= 0) a[i] = (p + q + s + x * .1848) * .14; }
      for (let i = 0; i < n; i++) d[i] = i < lap ? a[i] * Math.sqrt(i / lap) + a[n + i] * Math.sqrt(1 - i / lap) : a[i]; } // the end runs into the start, so the loop has no seam
    const pass = (type, f, q = .5) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }, level = v => { const g = ac.createGain(); g.gain.value = v; return g; };
    const chain = (...a) => a.reduce((x, y) => (x.connect(y), y)), hiss = () => { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; return s; };
    const sway = (g, by, hz) => { const o = ac.createOscillator(); o.frequency.value = hz; chain(o, level(by)).connect(g.gain); o.start(); };
    const bed = hiss(), hush = level(.34); chain(bed, pass('lowpass', 340), hush, out); sway(hush, .09, .043); bed.start(0, 1);
    const air = hiss(), breeze = level(.035); chain(air, pass('bandpass', 620, .4), breeze, out); sway(breeze, .02, .071); air.start(0, 5);
    // a swell gathers gently, turns over, and draws back slowly
    const shape = (peak, turn, late = 0) => Float32Array.from({ length: 128 }, (_, i) => { const x = (i / 127 - late) / (1 - late), u = x < turn ? x / turn : 1 - (x - turn) / (1 - turn); return x <= 0 ? 0 : peak * (x < turn ? u * u * (3 - 2 * u) : u ** 2.4); });
    const wave = at => { const big = mix(.5, 1, Math.random()), long = mix(8, 11.5, Math.random()), turn = mix(.34, .42, Math.random()), a = hiss(), low = pass('lowpass', 260), body = level(0), foam = level(0), side = ac.createStereoPanner();
      side.pan.value = mix(-.4, .4, Math.random()); low.frequency.setValueAtTime(260, at); low.frequency.exponentialRampToValueAtTime(mix(800, 1500, big), at + long * turn); low.frequency.exponentialRampToValueAtTime(320, at + long);
      body.gain.setValueCurveAtTime(shape(.62 * big, turn), at, long); foam.gain.setValueCurveAtTime(shape(.1 * big, .3, .24), at, long);
      chain(a, low, body, side, out); chain(a, pass('highpass', 1700), pass('lowpass', 5200), foam, side); a.start(at, Math.random() * 8); a.stop(at + long + .05); return mix(5.5, 9, Math.random()); };
    let next = ac.currentTime + .2;
    return { plan(until) { next = Math.max(next, ac.currentTime + .05); while (next < until) next += wave(next); } };
  }
  return { name: 'Sunrise horizon', seed: 483059, ahead: true, make: scene, sound: (ac, out) => { const warm = ac.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 6500; warm.connect(out); return { plan: sea(ac, warm).plan, tone: v => warm.frequency.setTargetAtTime(mix(6500, 2600, v), ac.currentTime, 2) }; } };
  })();

  /* ================= the picture behind the page ================= */
  const still = () => calm(), root = document.documentElement, body = document.body;
  const box = document.createElement('div'); box.id = 'scene'; box.hidden = true; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<canvas></canvas><canvas></canvas><i></i><b></b>'; body.prepend(box);
  const [cv, veil, grain, wash] = box.children, g = cv.getContext('2d');
  let live = null, id = '', W = 0, H = 0, res = 1, clock = 0, last = 0, raf = 0, pace = 1 / 60, slow = 0, turn = 0, playing = 0, tone = '', due = 0, ahead = 0;
  // the pointer is followed at a distance: `look` leans the view, `hand` is where it is felt in the scene
  const look = { x: 0, y: 0 }, hand = { x: -999, y: -999, on: 0 }, seen = { x: -999, y: -999, t: -1e9 };
  const has = () => !!SCENES[PREF.scene];
  // questions, real tests, the lock and the sign-in always sit on the plain page
  const open = () => has() && body.dataset.mode === 'app' && !/^(run|fxrun|rivalry|exam)$/.test(view) && !body.classList.contains('locked');

  /* the light: your theme, or the time of day. By the clock the app itself turns light and dark with the picture; "Watch a day" runs once round it in a minute */
  const byDay = () => has() && (PREF.scLight === 'day' || playing > 0);
  const hourNow = () => { const d = new Date(); let h = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; if (playing) { const p = Math.min(1, (performance.now() - playing) / 60000); h += 24 * (p - Math.sin(TAU * p) / TAU * .7); } return h % 24; };
  let night = -1, dark = (h => h < 6 || h >= 19)(hourNow());
  const _themeNow = themeNow; themeNow = () => byDay() ? dark ? 'dark' : PREF.theme === 'paper' ? 'paper' : 'light' : _themeNow();
  const tell = () => { const s = byDay() ? live.hour(hourNow()) : themeNow() === 'dark' ? 1 : 0; if (Math.abs(s - night) > .02) { night = s; if (heard) heard.tone(s); }
    // a thin wash of the page colour keeps the words readable; it is strongest at dusk and dawn, when the sky is neither light nor dark, and gone in full screen
    const a = only ? 0 : ((s > .5 ? .22 : .1) + .5 * Math.min(1, 1.6 * (1 - Math.abs(2 * s - 1)))).toFixed(2); if (wash.style.opacity !== String(a)) wash.style.opacity = a;
    if (byDay()) { dark = dark ? s > .46 : s > .54; const as = themeNow(); if (root.dataset.theme !== as) { root.dataset.theme = as; const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = getComputedStyle(body).backgroundColor; } } };
  const paint = () => { tell(); const k = cv.width / W; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); live.draw(g, clock, look); };
  const size = () => { cv.width = Math.round(W * res); cv.height = Math.round(H * res); };
  function frame(now) {
    raf = requestAnimationFrame(frame); const gap = now - last; if (gap < 9) return; last = now;
    if (playing && now - playing >= 60000) return watch(false);
    pace += (Math.min(.05, gap / 1000) - pace) * .15; clock += pace;
    // a slow device gets a slightly softer picture instead of a jerky one
    slow = gap > 26 && gap < 200 ? slow + 1 : Math.max(0, slow - .5); if (slow > 70 && res > .8) { res *= .8; slow = 0; size(); }
    const lean = 1 - Math.exp(-pace * 1.4), here = now - seen.t < 2500; look.x += ((here ? seen.x / W * 2 - 1 : 0) - look.x) * lean; look.y += ((here ? seen.y / H * 2 - 1 : 0) - look.y) * lean;
    if (hand.on < .02) { hand.x = seen.x; hand.y = seen.y; } const near = 1 - Math.exp(-pace * 5); hand.x += (seen.x - hand.x) * near; hand.y += (seen.y - hand.y) * near; hand.on += ((here ? 1 : 0) - hand.on) * (1 - Math.exp(-pace * 2));
    live.step(pace, clock, hand); paint(); if (playing && ++turn % 3 === 0) live.warm();
  }
  const run = () => { if (!raf && !still()) { last = performance.now(); raf = requestAnimationFrame(frame); } }, halt = () => { cancelAnimationFrame(raf); raf = 0; };
  // whatever is on screen melts into what comes next
  function melt(f) {
    const was = live && cv.width > 1 && !box.hidden; if (was) { veil.width = cv.width; veil.height = cv.height; veil.getContext('2d').drawImage(cv, 0, 0); }
    f(); veil.getAnimations().forEach(a => a.cancel()); if (still()) return;
    if (was) veil.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.4,0,.2,1)' }).finished.then(() => { veil.width = veil.height = 1; }, () => {}); else cv.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-out' });
  }
  function dress() { live.skin(byDay() ? 'auto' : themeNow(), Math.min(2, Math.max(1, res))); tell(); clearTimeout(ahead);
    if (byDay() && SCENES[id].ahead) { const more = () => { if (byDay() && open() && live.warm()) ahead = setTimeout(more, 160); }; ahead = setTimeout(more, 1600); } }
  function build() {
    halt(); melt(() => { const same = id === PREF.scene && live, up = same ? live.up : 0; if (live) live.close(); id = PREF.scene; W = Math.max(1, box.clientWidth); H = Math.max(1, box.clientHeight); res = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5.5e6 / (W * H))); size(); slow = 0;
      live = SCENES[id].make(W, H, seeded(SCENES[id].seed)); live.up = up; dress(); clock = 0; for (let i = 0, n = still() ? 500 : 120; i < n; i++) live.step(.05, clock += .05, hand); paint(); });
  }
  const toneNow = () => byDay() ? 'auto' : themeNow();
  function sync() {
    const on = open(); root.classList.toggle('has-scene', on); box.hidden = !on; body.classList.toggle('scene-only', only && on); clearTimeout(due); controls(); hear();
    if (!on) { halt(); if (only) leave(); return; }
    if (!grain.style.background) grain.style.background = `url(${sheet(160, 160, 1, g => { const im = g.createImageData(160, 160), R = seeded(9173); for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = R() < .5 ? 0 : 255; im.data[i + 3] = R() * 5.5; } g.putImageData(im, 0, 0); }).toDataURL()}) 0 0/${160 / Math.min(2, devicePixelRatio || 1)}px`;
    // the page is shown first, the picture right after it
    if (id !== PREF.scene || box.clientWidth !== W || Math.abs(box.clientHeight - H) > 120) due = setTimeout(() => { if (!open()) return; tone = toneNow(); build(); run(); }, 30);
    else if (tone !== toneNow()) due = setTimeout(() => { if (!open()) return; tone = toneNow(); melt(() => { dress(); paint(); }); run(); }, 30);
    else { if (still()) halt(); paint(); run(); }
  }
  let rs = 0; const fit = () => { clearTimeout(rs); rs = setTimeout(() => { if (box.clientWidth && (box.clientWidth !== W || Math.abs(box.clientHeight - H) > 120)) sync(); }, 180); }; new ResizeObserver(fit).observe(box);   // window size, and the sidebar folding
  setInterval(() => { if (!raf && live && open() && byDay()) paint(); }, 60000);   // with Motion off the picture stands still, but still follows the hour
  const felt = e => { seen.x = e.clientX - box.offsetLeft; seen.y = e.clientY; seen.t = performance.now(); }; addEventListener('pointermove', felt, { passive: true }); addEventListener('pointerdown', felt, { passive: true });
  // only a tap on the bare page reaches the scene
  document.addEventListener('click', e => { if (raf && live && live.tap && performance.now() - woke > 350 && (only ? !bar.contains(e.target) : e.target.matches('html,body,#app,#main,.st-page,.page-head'))) live.tap(e.clientX - box.offsetLeft, e.clientY); });
  const watch = on => { if (!has() || still()) on = false; const was = !!playing; playing = on ? performance.now() : 0; if (on === was) return controls(); if (on) return sync(); if (PREF.scLight === 'day' && live && open()) melt(paint); applyPrefs(); };

  /* ================= sound: off until asked for, faded in and out, a little softer at night, silent on questions and tests ================= */
  const canHear = !!(window.AudioContext || window.webkitAudioContext); let heard = null, touched = false;
  const loud = () => clamp(+(PREF.scVol ?? 65), 0, 100) / 100;
  function room(name) {
    const ac = new (window.AudioContext || window.webkitAudioContext)(), out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination); const s = SCENES[name].sound(ac, out); let beat = 0, hold = 0;
    const plan = () => s.plan(ac.currentTime + 90), fade = (v, sec) => { out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(v, ac.currentTime, sec); };
    return { name, ac, on: false, tone: v => s.tone(v), volume: () => fade(loud(), .15),
      play() { clearTimeout(hold); if (this.on) { if (ac.state !== 'running') ac.resume(); return; } this.on = true; ac.resume(); plan(); clearInterval(beat); beat = setInterval(plan, 10000); fade(loud(), .9); },
      rest() { if (!this.on) return; this.on = false; clearInterval(beat); fade(0, .3); clearTimeout(hold); hold = setTimeout(() => ac.suspend(), 1800); },
      close() { this.on = false; clearInterval(beat); clearTimeout(hold); fade(0, .3); setTimeout(() => ac.close(), 1800); } };
  }
  // a browser lets a page make sound only after the first touch or key, so a saved "On" waits for that
  function hear() {
    const want = canHear && touched && PREF.scSound === 'on' && open();
    if (heard && (heard.name !== PREF.scene || !has())) { heard.close(); heard = null; }
    if (!want) { if (heard) heard.rest(); return; }
    if (!heard) { heard = room(PREF.scene); heard.tone(Math.max(0, night)); } heard.play();
  }
  ['pointerup', 'keydown'].forEach(n => addEventListener(n, () => { if (touched) { if (heard && heard.on && heard.ac.state !== 'running') heard.ac.resume(); return; } touched = true; setTimeout(hear, 0); }, true));

  /* ================= full screen: only the picture. Its buttons go away when nothing moves and come back at the first touch, move or key ================= */
  let only = false, rest = 0, woke = 0, from = null;
  const bar = document.createElement('div'); bar.id = 'scene-bar'; bar.hidden = true; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Background'); body.append(bar);
  const big = () => document.fullscreenElement || document.webkitFullscreenElement;
  const wake = e => { if (!only || e && e.type === 'pointermove' && !e.movementX && !e.movementY) return; if (root.hasAttribute('data-idle')) { root.removeAttribute('data-idle'); woke = performance.now(); } clearTimeout(rest); rest = setTimeout(function hide() { if (!only) return; if (bar.querySelector(':focus-visible')) rest = setTimeout(hide, 4000); else root.setAttribute('data-idle', ''); }, 4000); };
  ['pointermove', 'pointerdown', 'keydown', 'focusin'].forEach(n => addEventListener(n, wake, { passive: true }));
  function enter() { if (only || !open()) return; only = true; from = document.activeElement; bar.hidden = false; sync(); wake(); bar.querySelector('[data-act=sceneLeave]').focus({ preventScroll: true });
    const f = root.requestFullscreen || root.webkitRequestFullscreen; if (f) { const p = f.call(root); if (p) p.catch(() => {}); } }
  function leave() { if (!only) return; only = false; clearTimeout(rest); root.removeAttribute('data-idle'); bar.hidden = true; if (big()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); sync(); const b = from && from.isConnected ? from : document.querySelector('[data-act=sceneFull]'); if (b && b.focus) b.focus({ preventScroll: true }); }
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(n => document.addEventListener(n, () => { if (!big()) leave(); }));
  // the app's own shortcuts wait while only the picture shows
  addEventListener('keydown', e => { if (!only) return; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); leave(); } else if (!/^(Tab|Enter| |F11)$/.test(e.key)) e.stopImmediatePropagation(); }, true);

  /* ================= Settings → Background, and Ctrl K ================= */
  const NAMES = [['none', 'Plain'], ...Object.entries(SCENES).map(([k, s]) => [k, s.name])], cur = () => has() ? PREF.scene : 'none';
  const dayLabel = () => playing ? 'Back to now' : 'Watch a day';
  function controls() {
    document.querySelectorAll('.sc-tile').forEach(b => b.setAttribute('aria-checked', b.dataset.v === cur()));
    const set = document.getElementById('sc-set'); if (set) { const opened = set.hidden && has(); set.hidden = !has(); if (opened) set.querySelectorAll('.seg').forEach(s => { s.classList.remove('ready'); placeSeg(s); });
      document.getElementById('sc-day').hidden = still(); document.getElementById('sc-vol').hidden = PREF.scSound !== 'on'; }
    document.querySelectorAll('[data-act=sceneDay]').forEach(b => { b.textContent = b.closest('#scene-bar') ? dayLabel() : playing ? 'Back to now' : 'Play'; b.hidden = still(); });
    document.querySelectorAll('#scene-bar [data-act=sceneSound]').forEach(b => { const on = PREF.scSound === 'on'; b.setAttribute('aria-pressed', on); b.textContent = on ? 'Sound on' : 'Sound off'; });
  }
  bar.innerHTML = `<button type="button" data-act="sceneDay"></button>${canHear ? '<button type="button" data-act="sceneSound"></button>' : ''}<button type="button" data-act="sceneLeave">Back to the app</button>`;
  const quiet = f => (...a) => { if (only && performance.now() - woke < 350) return; f(...a); };   // a touch that only woke the buttons presses nothing
  const pick = v => { PREF.scene = v; savePrefs(); if (playing) playing = 0; applyPrefs(); };
  ACT.scene = el => pick(el.dataset.v);
  ACT.sceneDay = quiet(() => watch(!playing));
  ACT.sceneSound = quiet(() => setPref('scSound', PREF.scSound === 'on' ? 'off' : 'on'));
  ACT.sceneFull = () => enter();
  ACT.sceneLeave = quiet(() => leave());
  document.addEventListener('input', e => { if (e.target.id !== 'sc-range') return; PREF.scVol = +e.target.value; e.target.style.setProperty('--v', e.target.value + '%'); savePrefs(); if (heard && heard.on) heard.volume(); });
  // choosing a theme by hand puts the picture back on that theme
  const _setPref = setPref; setPref = function (k, v) { if (k === 'theme' && byDay()) { playing = 0; PREF.scLight = 'theme'; document.querySelectorAll('.seg[data-pref="scLight"]').forEach(s => { s.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === 'theme')); placeSeg(s); }); } return _setPref.call(this, k, v); };
  const _settings = VIEWS.settings;
  VIEWS.settings = function () {
    const html = _settings.apply(this, arguments), i = html.indexOf('</section>'), vol = Math.round(loud() * 100);   // right after Comfort
    const part = `<section class="sheet"><h2>Background</h2><p class="muted" style="margin:-8px 0 16px">A living picture behind the pages. Questions and real tests stay on a plain page.</p>
      <div class="sc-tiles" role="radiogroup" aria-label="Background">${NAMES.map(([v, l], n) => `<button type="button" class="sc-tile" role="radio" data-act="scene" data-v="${v}" aria-checked="${v === cur()}"><span class="sc-pic"${n ? ` style="--n:${n - 1}"` : ' data-plain'}></span><span class="sc-name">${l}</span></button>`).join('')}</div>
      <div id="sc-set"${has() ? '' : ' hidden'}>
      <div class="setrow"><div><b>Light</b><span>Your theme, or the time of day: dawn, daylight, sunset and stars. The app turns light and dark with it.</span></div>${seg('scLight', [['theme', 'My theme'], ['day', 'Time of day']], PREF.scLight === 'day' ? 'day' : 'theme', 'Light')}</div>
      ${canHear ? `<div class="setrow"><div><b>Sound</b><span>Wind, water, birds or a fire, made for each picture. Silent on questions and real tests.</span></div>${seg('scSound', [['off', 'Off'], ['on', 'On']], PREF.scSound === 'on' ? 'on' : 'off', 'Sound')}</div>
      <div class="setrow" id="sc-vol"${PREF.scSound === 'on' ? '' : ' hidden'}><label for="sc-range"><b>Volume</b></label><input type="range" id="sc-range" min="5" max="100" step="5" value="${vol}" style="--v:${vol}%"></div>` : '<div id="sc-vol" hidden></div>'}
      <div class="setrow" id="sc-day"${still() ? ' hidden' : ''}><div><b>Watch a day</b><span>Twenty-four hours pass in one minute.</span></div><button type="button" class="btn quiet" data-act="sceneDay">${playing ? 'Back to now' : 'Play'}</button></div>
      <div class="setrow"><div><b>Full screen</b><span>Only the picture, for a break. Esc brings you back.</span></div><button type="button" class="btn quiet" data-act="sceneFull">Open</button></div>
      </div></section>`;
    return i < 0 ? html + part : html.slice(0, i + 10) + part + html.slice(i + 10);
  };
  const _ck = ckCommands; ckCommands = function () { const l = _ck.apply(this, arguments); if (view === 'exam') return l; const add = (n, run) => l.push({ ic: 'paper', l: n, g: 'Comfort', run }); NAMES.forEach(([v, n]) => add('Background: ' + n, () => pick(v)));
    if (open()) { if (canHear) add('Background sound: ' + (PREF.scSound === 'on' ? 'off' : 'on'), () => setPref('scSound', PREF.scSound === 'on' ? 'off' : 'on')); if (!still()) add('Background: ' + dayLabel().toLowerCase(), () => watch(!playing)); add('Background: full screen', enter); } return l; };

  const _render = render; render = function () { const r = _render.apply(this, arguments); sync(); return r; };
  const _prefs = applyPrefs; applyPrefs = function () { const r = _prefs.apply(this, arguments); sync(); return r; };
  if (S && view === 'settings') render(); else applyPrefs();
})();
