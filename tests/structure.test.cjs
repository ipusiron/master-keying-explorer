'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const SCRIPTS = ['core.js', 'diagrams.js', 'content.js', 'app.js'];

test('index.html keeps a strict CSP, no referrer, and loads only local scripts in order', () => {
  const html = read('index.html');
  assert.match(html, /<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; base-uri 'none'; form-action 'none'">/);
  assert.match(html, /<meta name="referrer" content="no-referrer">/);
  assert.deepEqual([...html.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map(m => m[1]), SCRIPTS);
  assert.doesNotMatch(html, /<script>|<style\b|\sstyle=|\son[a-z]+=/i);
  assert.doesNotMatch(html, /https?:\/\/(?!ipusiron\.github\.io)[^"]*\.(js|css)/);
});

test('the scripts build the page without HTML strings, inline styles, network calls, or randomness', () => {
  for (const name of SCRIPTS) {
    const src = read(name);
    for (const bad of [/\.innerHTML\b/, /\.outerHTML\b/, /insertAdjacentHTML/, /document\.write/, /\beval\(/, /new Function/, /\.style\b/, /setAttribute\(\s*'style'/, /Math\.random/, /\bfetch\(/, /XMLHttpRequest/, /WebSocket/, /sendBeacon/, /\bimport\(/]) {
      assert.doesNotMatch(src, bad, name + ' uses ' + bad);
    }
  }
});

test('only the language, the theme, and the speed are saved', () => {
  const app = read('app.js');
  const saved = [...app.matchAll(/save\('([a-z]+)'\)/g)].map(m => m[1]);
  assert.deepEqual([...new Set(saved)].sort(), ['lang', 'speed', 'theme']);
  assert.equal((app.match(/localStorage\.setItem/g) || []).length, 1);
});

test('external links open safely', () => {
  const app = read('app.js');
  for (const m of app.matchAll(/target: '_blank'[^}]*\}/g)) assert.match(m[0], /rel: 'noopener noreferrer'/);
});

test('every id the app looks up is created by the app', () => {
  const app = read('app.js');
  const used = new Set([...app.matchAll(/\$\('([a-z0-9-]+)'\)/g)].map(m => m[1]));
  const made = new Set([...app.matchAll(/id: '([a-z0-9-]+)'/g)].map(m => m[1]));
  for (const m of app.matchAll(/btn\('([a-z0-9-]+)'/g)) made.add(m[1]);
  for (const m of app.matchAll(/(?:svgEl|details|building)\('([a-z0-9-]+)'/g)) made.add(m[1]);
  // Ids built from a prefix and a value (tabs, locks, keys, cuts, answers, rows).
  const prefixed = ['tab-', 'panel-', 'lock-', 'key-', 'key-cuts-', 'cut-', 'step1-', 'answer-', 'count-', 'floors-', 'row-', 'door-', 'cell-'];
  const missing = [...used].filter(id => id !== 'app' && !made.has(id) && !prefixed.some(p => id.startsWith(p) && made.has(id)));
  assert.deepEqual(missing, []);
});

test('the master pin is magenta; the driver and key pins keep their colors', () => {
  const d = read('diagrams.js');
  assert.match(d, /master: '#d6336c', masterEdge: '#8c1d44'/);
  assert.match(d, /upper: '#4788c2'/);
  assert.match(d, /lower: '#e49a4b'/);
  assert.doesNotMatch(d + read('style.css'), /#4f9a5b/i);
});

test('the style sheet covers dark mode, forced colors, print, reduced motion, and short tab names', () => {
  const css = read('style.css');
  for (const part of [':root[data-theme="dark"]', '@media(forced-colors:active)', '@media print', 'prefers-reduced-motion:reduce', '.tab-short', '.tab-long']) assert.ok(css.includes(part), part);
});

// The Japanese on screen: no space between Japanese and Latin letters or
// digits, and none of the words this tool does not use.
const japanese = () => SCRIPTS.map(name => [...read(name).matchAll(/'([^'\n]*[぀-ヿ一-鿿][^'\n]*)'/g)].map(m => m[1])).flat();
test('Japanese text has no space next to Latin letters or digits', () => {
  const bad = japanese().filter(s => /[぀-ヿ一-鿿　-〿！-～] [A-Za-z0-9]|[A-Za-z0-9] [぀-ヿ一-鿿]/.test(s));
  assert.deepEqual(bad, []);
});
test('Japanese text avoids the words this tool does not use', () => {
  const words = ['効く', '効い', '走る', '走っ', '照合', '突き合わせ', '断定', '構図', '落とし穴', '潰す', '潰し', '踏み込', '向き', 'おすすめ', '一致', '揃'];
  const bad = japanese().filter(s => words.some(w => s.includes(w)));
  assert.deepEqual(bad, []);
});
test('every Japanese string in the app has an English partner', () => {
  const app = read('app.js');
  // U('…', '…'): both sides are present.
  for (const m of app.matchAll(/U\('([^']*)'\s*,\s*'([^']*)'\)/g)) assert.ok(m[2].length > 0, m[1]);
  const help = require('../content.js');
  assert.equal(help.help('ja').length, help.help('en').length);
  help.help('ja').forEach((s, i) => assert.equal(s.items.length, help.help('en')[i].items.length, s.title));
});
test('English uses American spelling', () => {
  const all = SCRIPTS.map(read).join('\n');
  assert.doesNotMatch(all, /\b(colour|centre|behaviour|grey|favour|organis|recognis)\w*/i);
});

test('the repository holds no notes about how it was made and no local paths', () => {
  const files = fs.readdirSync(root, { recursive: true }).filter(f => !String(f).startsWith('.git' + path.sep) && String(f) !== '.git' && /\.(js|cjs|css|html|md|json|svg|yml)$/.test(String(f)));
  // Written as escapes so that this file passes its own check.
  const words = [/[A-Z]:[\\/]/, new RegExp(['ipusiron', 'work'].join('-')), /\btmp[\\/]/, /\u6e1a/, /\u672c\u4eba/, /\u8a66\u4f5c/, /\u30d7\u30ed\u30c8\u30bf\u30a4\u30d7/, /\u751f\u5f92\u5f79/, /\u4f5c\u8005\u306e\u6307\u6458/];
  for (const f of files) {
    const text = fs.readFileSync(path.join(root, String(f)), 'utf8');
    for (const w of words) assert.doesNotMatch(text, w, f + ' contains ' + w);
  }
});

test('the key tab starts with the simplest use: the building key all the way in the lock of 101', () => {
  const app = read('app.js');
  assert.match(app, /lock: '101', cuts: C\.GMK\.slice\(\)/);
  assert.match(app, /insertion: 1, angle: 0/);
  // The buttons go from the key that opens the most doors to the least.
  assert.match(app, /\['gmk', 'floor', 'room', 'other'\]\.map\(which => h\('button'/);
  assert.match(app, /\['gmk', 'mk1', '101'\]\.map\(id => btn\('step1-'/);
  assert.match(app, /h\('p', \{ class: 'guide' \}, U\('\u652f\u914d\u4eba\u306e\u93751\u672c\u3067/);
  // Choosing the entrance first says that every key handed out opens it.
  assert.match(app, /state\.lock === C\.ENTRANCE && !state\.phase[^\n]*U\('入口は配った9本（客6・清掃係2・支配人1）のどれでも開く作りで/);
  const C = require('../core.js');
  assert.deepEqual(C.doorsOpenedBy(C.GMK).length, 7);
  assert.equal(C.sample('101', C.GMK, 1).canTurn, true);
});

test('the help follows the same order: the building key first, the entrance last', () => {
  for (const lang of ['ja', 'en']) {
    const items = require('../content.js').help(lang)[0].items;
    assert.match(items[0], lang === 'ja' ? /^\u5168\u9928\u306e\u9375/ : /building key opens every door/);
    assert.match(items[1], lang === 'ja' ? /\u5165\u53e3/ : /entrance/);
  }
});

test('part names in the diagrams stay off the shear line', () => {
  const d = read('diagrams.js');
  // Side view: the dotted line ends at x 918; the names start at x 930 and keep 30 apart.
  assert.match(d, /line\(svg, few \? x0 - 22 : -110, Y\(10\), few \? right \+ 6 : 918, Y\(10\)/);
  assert.match(d, /text\(svg, 930, at\[i\] \+ 7/);
  assert.match(d, /const GAP = 30;/);
  // Front view: the dotted line ends at cx + 104 = 354; the master pin name starts at 362,
  // and the driver pin name stays at least 44 above it.
  assert.match(d, /line\(svg, cx - 104, shearY, cx \+ 104, shearY/);
  assert.match(d, /text\(svg, 362, masterY \+ 8/);
  assert.match(d, /if \(upperY > masterY - 44\) upperY = masterY - 44;/);
});
test('The READMEs name the tool, its pages, and the same nine screenshots in both languages', () => {
  const ja = read('README.md'), en = read('README.en.md');
  for (const line of ['id: day136', 'slug: master-keying-explorer', 'repo_url: "https://github.com/ipusiron/master-keying-explorer"', 'demo_url: "https://ipusiron.github.io/master-keying-explorer/"']) assert.ok(ja.includes(line), line);
  assert.match(ja, /\*\*Day136 - 生成AIで作るセキュリティツール200\*\*/);
  assert.match(en, /\*\*Day136 - Generative AI Security Tools 200\*\*/);
  assert.match(ja, /page_id=44607/); assert.match(ja, /hackinglab\.online\/#day136/);
  assert.match(en, /page_id=44607/); assert.match(en, /hackinglab\.online\/\?lang=en#day136/);
  for (let i = 1; i <= 9; i += 1) {
    assert.ok(ja.includes('](assets/screenshot' + i + '.png)'), 'ja ' + i);
    assert.ok(en.includes('](assets/en/screenshot' + i + '.png)'), 'en ' + i);
  }
  // The headings line up in both languages.
  assert.equal((ja.match(/^## /gm) || []).length, (en.match(/^## /gm) || []).length);
  // The numbers in the READMEs are those of the model.
  const census = require('../core.js').census(), T = require('../content.js');
  assert.match(ja, new RegExp(T.cardCount + '枚の座学カードと' + T.questionCount + '問の確認問題'));
  assert.match(en, new RegExp(T.cardCount + ' learning cards and ' + T.questionCount + ' quiz questions'));
  assert.equal(census.twoOrMore - 3, 40);
});