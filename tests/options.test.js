// node --test tests/   Options shown in a new order: the right questions, the right answers, a new order each time.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const O = require('../options.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const line = read('index.html').split(/\r?\n/).find(l => l.startsWith('const DATA='));
const w = {}; new Function('window', read('papers/mock.js'))(w);
const QS = {};
[...new Function(line + '\n;return DATA')().papers, ...w.MOCKS.papers].forEach(p => p.questions.forEach(q => { QS[`${p.label} Q${q.n}`] = q; }));
const all = Object.entries(QS), can = all.filter(([, q]) => O.canShuffle(q));
const right = q => Array.isArray(q.a) ? q.a : [q.a];
const Q = (o, x) => ({ o, a: 1, sol: 'Because.', ...x });

test('which questions can be shuffled', () => {
  assert.ok(O.canShuffle(Q(['5 N', '10 N', '15 N', '20 N'])));
  assert.ok(O.canShuffle(Q(['A and B only', 'B and C only', 'Both A and R are true', 'A is false'])));
  assert.ok(O.canShuffle(Q(['', '', '', ''], { ob: [1, 2, 3, 4].map(i => ({ fig: ['mol', i] })) })));
  for (const last of ['Both 1 and 2', 'Both ‘2’ and ‘3’', 'Both (1) and (3)', '1 and 3 both', 'either 1 or 2', 'All of these', 'All are correct', 'None', 'None of the above', 'More than one option is correct', 'Equal in all'])
    assert.equal(O.canShuffle(Q(['x', 'y', 'z', last])), false, last);
  assert.equal(O.canShuffle(Q(['', '', '', ''])), false);
  assert.equal(O.canShuffle(Q(['a', 'b', 'c', 'd'], { qi: 'q.png' })), false);
  assert.equal(O.canShuffle(Q(['a', 'b', 'c', 'd'], { si: 's.png' })), false);
  assert.equal(O.canShuffle(Q(['a', 'b', 'c', 'd'], { sol: 'So option (3) is right.' })), false);
});

test('the bank: more than half can be shuffled, none with its question, options or solution only in a picture', () => {
  assert.ok(can.length > all.length * .55, `${can.length} of ${all.length}`);
  can.forEach(([id, q]) => {
    assert.ok(!(q.qi && !q.qb) && !(q.si && !q.sb), id);
    q.o.forEach(x => assert.doesNotMatch(String(x).replace(/[‘’“”'"]/g, ''), /\bboth \(?[1-4]\)? and \(?[1-4]\b|^(all|none) of|^all are correct|\boption\b/i, `${id}: ${x}`));
  });
});

test('every question that can be shuffled: each place leads to its own option, and only the right answer is marked right', () => {
  can.forEach(([id, q]) => {
    let last = '1234';
    for (let k = 0; k < 12; k++) {
      const od = O.newOrder(q, last), run = { od: { [id]: od } };
      assert.equal([...od].sort().join(''), '1234', id);
      assert.notEqual(od, '1234', id); assert.notEqual(od, last, id);
      const list = O.shown(run, id);
      list.forEach((n, i) => {
        assert.equal(O.at(run, id, i + 1), n);
        assert.equal(right(q).includes(O.at(run, id, i + 1)), right(q).includes(n), id);
      });
      assert.equal(new Set(list.map(n => n - 1)).size, 4);
      if (right(q).length === 1) {   // not where the paper shows it, not where it stood last time
        const p = od.indexOf(String(q.a));
        assert.notEqual(p, q.a - 1, id); assert.notEqual(p, last.indexOf(String(q.a)), id);
      }
      last = od;
    }
  });
});

test('the paper’s order the first time, a new order after that, and the paper’s order for the rest', () => {
  const bank = { a: Q(['w', 'x', 'y', 'z']), b: Q(['w', 'x', 'y', 'z']), c: Q(['w', 'x', 'y', 'All of these']), d: Q(['w', 'x', 'y', 'z']), e: Q(['w', 'x', 'y', 'z']) };
  const S = { tests: [{ items: [{ id: 'a', r: 'w', od: '2143' }, { id: 'c', r: 'w' }, { id: 'd', r: 's', nr: 1 }, { id: 'b', r: 's', ne: 1, ch: null, tm: 0 }] }], review: { e: { wrong: 1 } }, cleared: {} };
  for (let i = 0; i < 50; i++) {
    const od = O.forRun(S, ['a', 'b', 'c', 'd', 'e', 'gone'], bank);
    assert.deepEqual(Object.keys(od), ['a', 'e']);
    assert.notEqual(od.a, '2143'); assert.ok(![0, 1].includes(od.a.indexOf('1')));
    assert.notEqual(od.e[0], '1');
  }
  assert.deepEqual(O.shown({}, 'b'), [1, 2, 3, 4]);      // a session saved before orders were kept
  assert.equal(O.at({ od: { a: '3142' } }, 'a', 1), 3);
});

test('two or four right answers still get a new order', () => {
  for (const a of [[1, 2], [1, 3], [1, 2, 3, 4]]) for (let k = 0, last = '1234'; k < 30; k++) { const od = O.newOrder({ a }, last); assert.notEqual(od, last); assert.notEqual(od, '1234'); last = od; }
});
