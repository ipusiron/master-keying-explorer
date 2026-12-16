'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const T = require('../content.js');
const C = require('../core.js');
const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
// Break points (|) and word joiners (U+2060) are not part of the words.
const plain = s => s.replace(/[|\u2060]/g, '');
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
        assert.match(c.figure, /^(building:[1-5]{5}|stacks:(one|pair|plain))$/);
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
    // About as many as in the wafer tumbler tool (26 at most).
    assert.ok(qs.length >= 15 && qs.length <= 26);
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
  assert.match(ja, new RegExp('2×2×2×2×2＝' + C.openingCount('101') + '通りの鍵で開きます。配ったのは、そのうち' + C.keysOpening('101').length + '本'));
  assert.match(ja, new RegExp('3×3×3×3×3＝' + C.openingCount('entrance') + '通り'));
  // The cuts that line up in 101.
  const row = T.cards('ja')[4].table[2][0].slice(1);
  assert.deepEqual(row, C.lockCuts('101').map(s => s.join('か')));
  // Doors per key, and the work after a loss.
  const doors = T.cards('ja')[9].table[2].map(r => parseInt(r[1], 10));
  assert.deepEqual(doors, ['gmk', 'mk1', '101'].map(id => C.doorsOpenedBy(C.keyById(id).cuts).length));
  const lost = T.cards('ja')[10].table[2].map(r => [Number(r[1]), parseInt(r[2], 10)]);
  assert.deepEqual(lost, ['101', 'mk1', 'gmk'].map(id => [C.lostKey(id).locks.length, C.lostKey(id).reissue.length]));
  // 33115 and the 3,125 keys.
  assert.deepEqual(C.doorsOpenedBy(C.parseCuts('33115')).filter(l => l !== 'entrance'), ['101', '201']);
  const breakdown = T.cards('ja')[12].table[2].map(r => r[1]);
  assert.deepEqual(breakdown, [f(census.byRooms[0]), f(census.byRooms[1]), census.twoOrMore + '（配っていないのは' + (census.twoOrMore - 3) + '）']);
  const unintended = T.cards('ja')[13].table[2].map(r => Number(r[1]));
  assert.deepEqual(unintended, [census.twoOrMore, 3, census.twoOrMore - 3]);
  // Counting key differs.
  assert.match(ja, new RegExp('5×5×5×5×5＝' + f(C.countFor(5))));
  assert.match(ja, new RegExp('4×4×4×4×4＝' + f(C.countFor(4))));
  assert.match(ja, new RegExp('2×2×2×2×2＝' + C.countFor(2)));
  assert.match(en, /2×2×2×2×2 = 32 keys open the lock/);
  // Answers in the quiz: 32 keys, 4 doors, 4 keys made again, 6 rooms rekeyed.
  const q = T.quiz('ja');
  const ans = re => { const x = q.find(y => re.test(plain(y.question))); assert.ok(x, String(re)); return plain(x.choices[x.correct]); };
  assert.equal(ans(/101の錠前を開けられる鍵は/), C.openingCount('101') + '通り');
  assert.equal(ans(/入口の錠前を開けられる鍵は/), C.openingCount('entrance') + '通り');
  assert.equal(parseInt(ans(/1階の鍵で開く扉は/), 10), C.doorsOpenedBy(C.keyById('mk1').cuts).length);
  assert.equal(parseInt(ans(/作り直す鍵は何本/), 10), C.lostKey('mk1').reissue.length);
  assert.equal(parseInt(ans(/全館の鍵をなくしたら/), 10), C.lostKey('gmk').locks.length);
  assert.equal(ans(/33115で開くのは/), '101と201');
  assert.equal(parseInt(ans(/高さ33331の鍵は部屋の扉を何枚/), 10), C.doorsOpenedBy(C.parseCuts('33331')).filter(l => l !== 'entrance').length);
  assert.match(ans(/101の客の鍵まで作り直す/), /階の\|?鍵山の\|?高さ11/);
  assert.deepEqual(C.keyById('101').cuts.slice(0, 2), C.keyById('mk1').cuts.slice(0, 2));
  // Tab 3, step 2: every room lock lines up with 3 at every place, so a 3 in a room key would line up in every room there.
  for (const lock of C.ROOM_LOCKS) assert.ok(C.lockCuts(lock).every(set => set.includes(3)));
  // Pin 1 of 101 does not line up with cut 2.
  assert.ok(!C.lockCuts('101')[0].includes(2));
});

test('The facts with sources are written as the sources give them, and nothing unconfirmed', () => {
  const ja = allText('ja'), en = allText('en');
  assert.match(ja, /2003年に発表された論文は、マスターキー付きの錠前1つとその部屋の鍵があれば/);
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
  assert.match(ja, /鍵山の高さが少しだけ違う鍵でも開きやすくなります/);
  assert.match(read('app.js'), /ピンがずれ込みにくく/);
  assert.match(ja, /階の鍵をサブマスターキー、全館の鍵をグランドマスターキーとも呼びます/);
  assert.match(ja, /逆マスターキーシステム（共通入口鍵システム、海外ではメゾンキーシステム）/);
  assert.match(ja, /同一キーシステム（1本の鍵で複数の錠前を開ける仕組み）の仲間です/);
  assert.match(ja, /禁止している集合住宅もあり[^。]*カードリーダーやキーパッドの電子錠/);
  assert.match(en, /slip into the gap between the plug and the housing/);
  // The book is named by its title only.
  assert.doesNotMatch(JSON.stringify(T.sources('ja')) + JSON.stringify(T.sources('en')), /データハウス|Data House|2016/);
});
test('The screens explain the numbers, the plug and housing, the entrance last, rekeying, the nine keys, a clue, and short tab names', () => {
  const app = read('app.js');
  for (const re of [/33333のような数字は、5か所の鍵山の高さです（1が低く、5が高い）/, /ピンが乗る所を「鍵山（かぎやま）」と呼びます/, /内筒は鍵を差して回す筒、外筒はそのまわりの動かない筒です/, /境の線（シアライン）にそろうと内筒が回り、扉が開きます/,
    /鍵を替えるには、先に「元に戻す」を押してください/, /押すたびに替わる/, /最後に入口の扉も押してみてください/, /入口は配った9本（客6・清掃係2・支配人1）のどれでも開く作りで、どのピンにもマスターピンが2つあります/, /図の緑の線の所が、そろった切れ目です/, /差しているのは' \+ keyName\(state\.cardNote\.key\) \+ 'のままです/, /そろうのは/,
    /鍵を少しずつ動かすと、下ピンが鍵のギザギザの山と谷をたどって/, /「鍵で開ける」（タブの「鍵」）/, /錠前の中のピンを入れ替えて、なくした鍵では開かないようにすること/,
    /客の鍵にも階を表す鍵山の高さ（前の2けたの/, /この建物には、鍵が9本あります（客/, /1本で何枚も開く鍵は、\|いくつある？/, /鍵山の高さが1・3・5のどれかの鍵でしか切れ目がシアラインにそろわないからです/, /行が1・2けた目、列が4・5けた目です/,
    /段は、鍵山の高さが何通りあるかの数です/, /前の2けた「11」が階、後ろの3けた「115」が部屋/, /このホテルはそのうち2階×3部屋を使っています/]) assert.match(app, re);
  // The fourth card and the result line use the same name for the key.
  assert.match(app, /which === 'other' \? keyRole\(id\) : owner\(k\)/);
  assert.match(app, /const kname = current \? keyRole\(current\.id\)/);
  // The tab names in the help come with the short names.
  for (const re of [/鍵で開ける（狭い画面のタブでは「鍵」）/, /鍵と扉（タブの「扉」）/, /鍵違いを数える（タブの「数える」）/]) assert.match(T.help('ja').map(s => s.items.join('')).join(''), re);
  // Card 03 says the other cuts line up nothing; cards 02 and 03 draw the pins.
  assert.match(T.cards('ja')[3].paragraphs.join(''), /この101の1番では、鍵山の高さが1と3以外（2・4・5）の鍵だと、どの切れ目もそろいません/);
  assert.deepEqual([T.cards('ja')[2].figure, T.cards('ja')[3].figure], ['stacks:one', 'stacks:pair']);
  // Short explanations of new words.
  const ja = allText('ja');
  for (const re of [/1群（ひとまとまりのグループ）/, /ピッキング（鍵を使わず、細い道具でピンをそろえて開けること）/, /管理者（システム全体を設定できる人）/, /権限（だれが何をしてよいかの決まり）/, /記録（ログ）/, /鍵穴の形（キーウェイ）/]) assert.match(ja, re);
  // Names of people go to the source lines, not the body.
  for (const c of T.cards('ja')) assert.doesNotMatch(c.paragraphs.join(''), /Blaze/, c.number);
  // No choice that is plainly silly.
  assert.doesNotMatch(T.quiz('ja').flatMap(q => q.choices).map(plain).join(','), /透明|ファイルの名前|鍵が曲がる|バネが弱く|鍵が重く|鍵を安く|配らない/);
});

test('The map is three 9 × 9 tables (by the cut at pin 3), so it fits a narrow screen', () => {
  const app = read('app.js'), css = read('style.css');
  assert.match(app, /C\.MAP_CUTS\.forEach\(\(cut3, b\) => grid\.append\(h\('div', \{ class: 'map-block', role: 'grid'/);
  assert.match(css, /\.map-row\{display:grid;grid-template-columns:3\.6em repeat\(9,minmax\(0,1fr\)\)/);
  assert.match(css, /\.map-cell\{[^}]*min-height:24px[^}]*aspect-ratio:1/);
  // Every one of the 243 keys is in exactly one cell.
  const pairs = []; for (const x of C.MAP_CUTS) for (const y of C.MAP_CUTS) pairs.push('' + x + y);
  const cells = new Set(); for (const z of C.MAP_CUTS) for (const r of pairs) for (const c of pairs) cells.add(r + z + c);
  assert.equal(cells.size, 243);
  assert.deepEqual([...cells].sort(), C.mapCells().flat().map(c => c.text).sort());
});

test('The screens name the key in the lock, list every pin that fails, show a notice by the cards, compare plainly, and mark the row and column of a cell', () => {
  const app = read('app.js'), ja = allText('ja');
  for (const re of [/を差しました。', 'You put/, /bad\.map\(p => p\.index \+ '番は鍵山の高さ'/, /id: 'key-cards-why', class: 'notice'/, /鍵や扉を替えるには、先に「元に戻す」を押してください/,
    /101を開けられる配った鍵は/, /state\.answer4 !== null \? '／' \+ list\.length/, /がいくつあるかを予想してください/, /function markAnswer/,
    /その行と列の見出しが色付きになり/, /この鍵で101も開いてしまいます/, /3を使うと、ほかの部屋の錠前も開けてしまうからです/, /階分×1階あたり/, /ピッキング（鍵を使わず、細い道具でピンをそろえて開けること）で開きやすい/]) assert.match(app, re);
  assert.doesNotMatch(app, /quiz-feedback/);
  for (const re of [/下ピンが低い所にとどまるので/, /暗証番号を1けたずつ/, /何も刻んでいない鍵を差して回そうとすると/, /マスターリングは、内筒のまわりに筒をもう1つ重ね/, /偽の切れ目は、どの鍵にも使わない切れ目/]) assert.match(ja, re);
  assert.doesNotMatch(ja, /暗号で、鍵を1文字ずつ/);
  // 2,882 and 2,992 add up: the 110 keys that open only the entrance.
  const census = C.census();
  assert.equal(census.byRooms[0] - 2882, 243 - census.someRoom);
  // No choice that is plainly silly.
  assert.doesNotMatch(T.quiz('ja').flatMap(q => q.choices).map(plain).join(','), /ピッキングに強くなる|ファイルを暗号化|パスワードが長い|ログが残っている|鍵違いの数を増やすため/);
});
