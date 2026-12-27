const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), path = require('node:path');
test('every file kept for offline use exists', () => {
  const root = path.join(__dirname, '..'), sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const shell = sw.match(/SHELL\s*=\s*\[([\s\S]*?)\]/)[1].match(/'[^']+'/g).map(x => x.slice(1, -1));
  assert.ok(shell.length > 20);
  for (const f of shell) assert.ok(fs.existsSync(path.join(root, f === './' ? 'index.html' : f.split('?')[0])), f);
});
