// node --test tests/   Every question of every paper must carry a chapter the app knows, so chapter Practice never misses one.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const NS = require('../neet-syllabus.js');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

// chapters the current syllabus leaves out: allowed on a question, but they have no chapter page [subject + class, title]
const RETIRED = new Set([
  'B11|Transport in Plants', 'B11|Mineral Nutrition', 'B11|Digestion and Absorption', 'B12|Strategies for Enhancement in Food Production', 'B12|Environmental Issues',
  'C11|States of Matter', 'C11|Hydrogen', 'C11|The s-Block Elements', 'C11|Environmental Chemistry', 'C12|The Solid State', 'C12|Surface Chemistry',
  'C12|General Principles and Processes of Isolation of Elements', 'C12|Polymers', 'C12|Chemistry in Everyday Life'
]);
function problem(q) {
  if (!'BCP'.includes(q.s) || !q.s) return `unknown subject "${q.s}"`;
  if (q.cls !== 11 && q.cls !== 12) return `class is "${q.cls}", not 11 or 12`;
  if (!q.ch) return 'no chapter';
  if (NS.forQuestion(q).ch || RETIRED.has(`${q.s}${q.cls}|${q.ch}`)) return null;
  return `unknown chapter "${q.ch}" for ${NS.disciplines[q.s]}, class ${q.cls}`;
}
function papers() {
  const line = read('index.html').split(/\r?\n/).find(l => l.startsWith('const DATA='));
  const neet = new Function(line + '\n;return DATA')().papers, w = {};
  new Function('window', read('papers/mock.js'))(w);
  return [...neet, ...w.MOCKS.papers];
}
const all = papers();

test('every question of every paper has a valid chapter', () => {
  const bad = all.flatMap(p => p.questions.map(q => [q, problem(q)]).filter(x => x[1]).map(([q, why]) => `${p.label} Q${q.n}: ${why}`));
  assert.equal(bad.length, 0, `\n${bad.slice(0, 40).join('\n')}${bad.length > 40 ? `\n… and ${bad.length - 40} more` : ''}\n`);
});

test('paper ids are unique, and so are the question numbers in a paper', () => {
  assert.equal(new Set(all.map(p => p.id)).size, all.length);
  all.forEach(p => assert.equal(new Set(p.questions.map(q => q.n)).size, p.questions.length, p.label));
});

test('no question points to a page of a book, in a field of its own or in its solution', () => {
  const bad = all.flatMap(p => p.questions.filter(q => 'ref' in q || /NCERT[^.]{0,20}\b(p|pp|pg|page)s?\b\.? ?#? ?\d|\bon page \d/i.test(`${q.sol || ''} ${q.sb ? JSON.stringify(q.sb) : ''}`)).map(q => `${p.label} Q${q.n}`));
  assert.deepEqual(bad, []);
});

test('the check catches a missing, misspelt or wrong-class chapter', () => {
  assert.equal(problem({ s: 'P', cls: 11, ch: 'Laws of Motion' }), null);
  assert.equal(problem({ s: 'C', cls: 12, ch: 'Polymers' }), null);
  assert.match(problem({ s: 'P', cls: 11 }), /no chapter/);
  assert.match(problem({ s: 'P', cls: 11, ch: 'Law of Motions' }), /unknown chapter/);
  assert.match(problem({ s: 'P', cls: 12, ch: 'Laws of Motion' }), /unknown chapter/);
  assert.match(problem({ s: 'P', ch: 'Laws of Motion' }), /class/);
});
