/* Ascension: the order a question's four options are shown in.
   A question met for the first time shows its options in the paper's order; every later attempt gets a new order. An order
   is a string such as "3142": the first place shows the paper's option 3, the second its option 1, and so on.
   Answers are always kept as the paper's option number, so marking, results and Review never depend on the order shown.
   canShuffle(q) decides question by question, from the question itself, so a new paper needs no list. */
(function (root) {
  'use strict';
  const PAPER = '1234';
  const ORDERS = (function perms(s) { return s.length < 2 ? [s] : [...s].flatMap(c => perms(s.replace(c, '')).map(r => c + r)); })(PAPER);
  const plain = x => String(x == null ? '' : x).replace(/[‘’“”'"$]/g, '').replace(/\s+/g, ' ').trim();

  // an option that points at another option by number, or speaks for all of them, only makes sense where the paper put it
  const POINTS = [
    /\b(both|either|neither|all|only|options?)\s*\(?[1-4]\)?\s*(and|or|nor|&|,)\s*\(?[1-4]\)?(?!\/)/i, /\b[1-4]\)?\s*(and|or|&)\s*\(?[1-4]\)?\s*both\b/i,
    /\([1-4]\)\s*(and|or|&|,)\s*\([1-4]\)/, /\boptions?\s*\(?[1-4]\b/i, /\bmore than one (option|answer|of)\b/i,
    /\b(all|none|any|both|neither|either)\s+(of\s+)?(the\s+|these\b|them\b|above|options?)/i, /^(all|none)( (are|is))?( (correct|incorrect|true|false|right|wrong|four|same|a part))?\.?$/i,
    /\bequal in all$/i, /\bcannot be (determined|predicted)/i, /\bnot given\b/i
  ];
  // a solution that names an option by its number
  const NAMES = /\b(option|answer|choice|statement|alternative)s?\s*(is|are|:|no\.?)?\s*\(?\s*[1-4]\b|\(\s*[1-4]\s*\)|\boption\b/i;

  function canShuffle(q) {
    const o = q.o || [];
    if (o.length !== 4 || (q.ob && q.ob.length !== 4)) return false;
    if (!q.ob && o.some(x => !plain(x))) return false;              // the options are only in a picture
    if (q.qi && !q.qb) return false;                                // the question is a picture, which may show its options
    if (q.si && !q.sb) return false;                                // so is the solution
    if (o.some(x => POINTS.some(r => r.test(plain(x))))) return false;
    return !NAMES.test(q.sb ? JSON.stringify(q.sb) : String(q.sol || ''));
  }

  const right = q => Array.isArray(q.a) ? q.a : [q.a];
  const spots = (q, order) => right(q).map(a => order.indexOf(String(a)));
  // A new order. A right answer never stands where the paper (and so every review screen) shows it, nor where it stood
  // last time; with so many right answers that this cannot be done, any order but those two.
  function newOrder(q, last, rnd) {
    const free = avoid => ORDERS.filter(x => x !== PAPER && x !== last && !spots(q, x).some(p => avoid.includes(p)));
    const paper = spots(q, PAPER);
    let list = last ? free([...paper, ...spots(q, last)]) : [];
    if (!list.length) list = free(paper);
    if (!list.length) list = free([]);
    return list[Math.floor((rnd || Math.random)() * list.length)];
  }

  // never reached in a real test, or a spare Section B question that was never opened
  const unopened = it => it.nr || (it.ne && !it.ch && !it.tm);
  // the questions met before -> the order each was last shown in (the paper's unless kept on the answer)
  function history(S) {
    const m = new Map();
    Object.keys(S.review || {}).concat(Object.keys(S.cleared || {})).forEach(id => m.set(id, PAPER));
    (S.tests || []).forEach(t => (t.items || []).forEach(it => { if (!unopened(it)) m.set(it.id, it.od || PAPER); }));
    return m;
  }
  // the orders for a new test, practice or review: {id: order}; a question not listed keeps the paper's order
  function forRun(S, ids, QS, rnd) {
    const h = history(S), out = {};
    ids.forEach(id => { if (h.has(id) && QS[id] && canShuffle(QS[id])) out[id] = newOrder(QS[id], h.get(id), rnd); });
    return out;
  }
  // the paper's option numbers in the order shown, and the paper's number for the place picked (1 to 4)
  const shown = (run, id) => [...((run.od && run.od[id]) || PAPER)].map(Number);
  const at = (run, id, place) => shown(run, id)[place - 1];

  root.OPTIONS = { canShuffle, newOrder, forRun, shown, at };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.OPTIONS;
})(typeof window !== 'undefined' ? window : globalThis);
