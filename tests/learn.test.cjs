'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const T = require('../content.js');
const C = require('../core.js');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const plain = s => s.replace(/\|/g, '');
const sentences = (lang, s) => lang === 'ja' ? (s.match(/。/g) || []).length : (s.match(/[.?!](\s|$)/g) || []).length;
const allText = lang => [
  ...T.cards(lang).flatMap(c => [c.title, ...c.paragraphs, c.note, c.figureLabel, ...(c.table ? [c.table[0], ...c.table[1], ...c.table[2].flat()] : [])]),
  ...T.quiz(lang).flatMap(q => [q.question, ...q.choices, q.reason]),
  ...T.groups(lang).flatMap(g => [g.title, g.lead]), ...T.help(lang).flatMap(s => [s.title, ...s.items])
].map(plain).join('\n');

for (const lang of ['ja', 'en']) {
  test('Learn: 20 to 25 cards in groups, each with a figure or a table, in ' + lang, () => {
    const cards = T.cards(lang);
    assert.equal(cards.length, T.cardCount);
    assert.ok(T.cardCount >= 20 && T.cardCount <= 25, String(T.cardCount));
    assert.equal(T.groups(lang).reduce((n, g) => n + g.count, 0), cards.length);
    cards.forEach((c, i) => {
      assert.equal(c.number, String(i + 1).padStart(2, '0'));
      assert.ok(c.figure || c.table, c.number);
      if (c.figure) {
        assert.match(c.figure, /^building:[1-5]{5}$/);
        assert.ok(c.figureLabel, c.number);
      }
    });
  });

  test('Learn: each card has two to four sentences, one or two to a paragraph, in ' + lang, () => {
    for (const c of T.cards(lang)) {
      const n = c.paragraphs.reduce((sum, p) => sum + sentences(lang, p), 0);
      assert.ok(n >= 2 && n <= 4, c.number + ': ' + n);
      for (const p of c.paragraphs) assert.ok(sentences(lang, p) >= 1 && sentences(lang, p) <= 2, c.number + ': ' + p);
    }
    for (const q of T.quiz(lang)) assert.ok(sentences(lang, q.reason) >= 1 && sentences(lang, q.reason) <= 2, q.reason);
  });

  test('Quiz: 15 to 20 questions in groups, each pointing at a card, in ' + lang, () => {
    const qs = T.quiz(lang);
    assert.equal(qs.length, T.questionCount);
    assert.ok(qs.length >= 15 && qs.length <= 20);
    assert.equal(T.quizGroups(lang).reduce((n, g) => n + g.count, 0), qs.length);
    const cards = new Set(T.cards(lang).map(c => c.number));
    for (const q of qs) {
      assert.ok(cards.has(q.card), q.card);
      assert.equal(q.choices.length, 3);
      assert.ok([0, 1, 2].includes(q.correct));
    }
    // Questions that ask to predict first.
    assert.ok(qs.filter(q => /（予測）|\(predict\)/.test(q.question)).length >= 3);
  });

  test('Card links point at cards that exist, in ' + lang, () => {
    const numbers = new Set(T.cards(lang).map(c => c.number));
    for (const c of T.cards(lang)) for (const m of (c.paragraphs.join(' ') + c.note).matchAll(/\{(\d\d)\}/g)) assert.ok(numbers.has(m[1]), c.number + ' -> ' + m[1]);
  });
}

test('Quiz: the right answers are spread out, never three in a row at the same place, the same in both languages', () => {
  const at = T.quiz('ja').map(q => q.correct);
  for (let i = 2; i < at.length; i++) assert.ok(!(at[i] === at[i - 1] && at[i] === at[i - 2]), String(i));
  for (const k of [0, 1, 2]) assert.ok(at.filter(v => v === k).length >= 6, 'answer ' + k);
  assert.deepEqual(T.quiz('ja').map(q => [q.card, q.correct]), T.quiz('en').map(q => [q.card, q.correct]));
  assert.deepEqual(T.cards('ja').map(c => [c.figure, Boolean(c.table)]), T.cards('en').map(c => [c.figure, Boolean(c.table)]));
});

test('The numbers on the cards and in the questions match the model', () => {
  const ja = allText('ja'), en = allText('en');
  const census = C.census();
  const f = n => n.toLocaleString('en-US');
  // 32 keys per room lock, 243 for the entrance, 3 handed out.
  assert.match(ja, new RegExp('2×2×2×2×2＝' + C.openingCount('101') + '通りの刻みで開きます。配ったのは、そのうち' + C.keysOpening('101').length + '本'));
  assert.match(ja, new RegExp('3×3×3×3×3＝' + C.openingCount('entrance') + '通り'));
  // The cuts that line up in 101.
  const row = T.cards('ja')[3].table[2][0].slice(1);
  assert.deepEqual(row, C.lockCuts('101').map(s => s.join('か')));
  // Doors per key, and the work after a loss.
  const doors = T.cards('ja')[8].table[2].map(r => parseInt(r[1], 10));
  assert.deepEqual(doors, ['gmk', 'mk1', '101'].map(id => C.doorsOpenedBy(C.keyById(id).cuts).length));
  const lost = T.cards('ja')[9].table[2].map(r => [Number(r[1]), parseInt(r[2], 10)]);
  assert.deepEqual(lost, ['101', 'mk1', 'gmk'].map(id => [C.lostKey(id).locks.length, C.lostKey(id).reissue.length]));
  // 33115 and the 3,125 keys.
  assert.deepEqual(C.doorsOpenedBy(C.parseCuts('33115')).filter(l => l !== 'entrance'), ['101', '201']);
  const breakdown = T.cards('ja')[11].table[2].map(r => r[1]);
  assert.deepEqual(breakdown, [f(census.byRooms[0]), f(census.byRooms[1]), census.twoOrMore + '（配っていないのは' + (census.twoOrMore - 3) + '）']);
  const unintended = T.cards('ja')[12].table[2].map(r => Number(r[1]));
  assert.deepEqual(unintended, [census.twoOrMore, 3, census.twoOrMore - 3]);
  // Counting key differs.
  assert.match(ja, new RegExp('5×5×5×5×5＝' + f(C.countFor(5))));
  assert.match(ja, new RegExp('4×4×4×4×4＝' + f(C.countFor(4))));
  assert.match(ja, new RegExp('2×2×2×2×2＝' + C.countFor(2)));
  assert.match(en, /2×2×2×2×2 = 32 keys open the lock/);
  // Answers in the quiz: 32 keys, 4 doors, 4 keys made again, 6 rooms rekeyed.
  const q = T.quiz('ja');
  assert.equal(q[3].choices[q[3].correct], C.openingCount('101') + '通り');
  assert.equal(parseInt(q[6].choices[q[6].correct], 10), C.doorsOpenedBy(C.keyById('mk1').cuts).length);
  assert.equal(parseInt(q[7].choices[q[7].correct], 10), C.lostKey('mk1').reissue.length);
  assert.equal(parseInt(q[10].choices[q[10].correct], 10), C.lostKey('gmk').locks.length);
  assert.deepEqual(q[9].choices[q[9].correct], '101と201');
  // Pin 1 of 101 does not line up with cut 2.
  assert.ok(!C.lockCuts('101')[0].includes(2));
});

test('The facts with sources are written as the sources give them, and nothing unconfirmed', () => {
  const ja = allText('ja'), en = allText('en');
  assert.match(ja, /2003年、Matt Blazeは、マスターキー付きの錠前1つとその部屋の鍵があれば/);
  assert.match(ja, /錠前は「回る」か「回らない」かだけを答えるので、ピンを1組ずつ確かめられてしまう/);
  assert.match(ja, /約10%が使えない/);
  assert.match(ja, /経営者と警備責任者は全部、IT担当はサーバー室、清掃員は部屋だけ/);
  // No count for a master ring, no product of a real maker, no hospital or fire-safety claims.
  assert.doesNotMatch(ja + en, /マスターリング[^。]*\d通り|master ring[^.]*\d (ways|keys)/i);
  assert.doesNotMatch(ja + en, /MIWA|美和|GOAL|病院|自衛消防|hospital/i);
  // How to work out a master key is not given: only that it is known, and that it is not covered.
  assert.match(ja, /割り出す手順は扱いません/);
  assert.doesNotMatch(ja + en, /やすり|ブランクを\d|試す鍵の作り方|file down|blanks? and a file/i);
  // Every source with a link opens in a new tab without access to this page.
  const app = read('app.js');
  assert.match(app, /s\.url \? h\('a', \{ href: s\.url, target: '_blank', rel: 'noopener noreferrer' \}/);
  assert.ok(T.sources('ja').filter(s => s.url).every(s => /^https:\/\//.test(s.url)));
});

test('Learn and Quiz: the writing rules', () => {
  const ja = allText('ja'), en = allText('en');
  assert.doesNotMatch(ja, /効く|効か|効い|走る|照合|突き合わせ|断定|構図|落とし穴|潰す|潰し|踏み込|おすすめ|向き/);
  for (const line of ja.split('\n')) assert.doesNotMatch(line, /[ぁ-んァ-ヶー一-龠々（）、。] [A-Za-z0-9]|[A-Za-z0-9] [ぁ-んァ-ヶー一-龠々（）、。]/, line);
  assert.doesNotMatch(ja, /マスター(キー|ピン)を入れ/);
  assert.doesNotMatch(en, /[ぁ-んァ-ヶ一-龠]/);
  assert.doesNotMatch(en, /colour|centre|behaviour|organis|recognis|grey\b/i);
});

test('What the book says: thin master pins slip into gaps (not "break"), the hotel names, and the entrance system', () => {
  const ja = allText('ja'), en = allText('en');
  const files = ['app.js', 'content.js', 'core.js'].map(read).join('\n');
  assert.doesNotMatch(files, /壊れ|break(s)? easily/);
  assert.match(ja, /薄いマスターピンは内筒と外筒のすき間にずれ込み/);
  assert.match(ja, /刻みが少しだけ違う鍵でも開きやすくなります/);
  assert.match(read('app.js'), /ピンがずれ込みにくく/);
  assert.match(ja, /階の鍵をサブマスターキー、全館の鍵をグランドマスターキーとも呼びます/);
  assert.match(ja, /逆マスターキーシステム（共通入口鍵システム、海外ではメゾンキーシステム）/);
  assert.match(ja, /同一キーシステム（1本の鍵で複数の錠前を開ける仕組み）の仲間です/);
  assert.match(ja, /禁止している集合住宅もあり[^。]*カードリーダーやキーパッドの電子錠/);
  assert.match(en, /slip into the gap between the plug and the housing/);
  // The book is named by its title only.
  assert.doesNotMatch(JSON.stringify(T.sources('ja')) + JSON.stringify(T.sources('en')), /データハウス|Data House|2016/);
});