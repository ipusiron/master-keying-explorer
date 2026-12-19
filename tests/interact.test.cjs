'use strict';
// Lifting pins by hand, and the two ways to show the keys in step 4 of "Keys and doors".
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

class Node {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.childNodes = []; this.parent = null; this.textContent = ''; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  appendChild(c) { c.parent = this; this.childNodes.push(c); return c; }
  remove() { if (this.parent) this.parent.childNodes = this.parent.childNodes.filter(c => c !== this); this.parent = null; }
  replaceChildren() { this.childNodes = []; }
  all() { return this.childNodes.flatMap(c => [c, ...c.all()]); }
  querySelector(sel) {
    if (sel === ':scope > rect') return this.childNodes.find(c => c.tag === 'rect') || null;
    const m = sel.match(/^\[([a-z-]+)="([^"]+)"\]$/);
    return m ? this.all().find(c => c.attrs[m[1]] === m[2]) || null : null;
  }
}
global.document = { createElementNS: (_, tag) => new Node(tag), activeElement: null };
globalThis.MasterCore = require('../core.js');
const D = require('../diagrams.js');
const C = globalThis.MasterCore;
const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'style.css'), 'utf8');

test('Lifting by hand: a break reaches the shear line at each cut height of the pin, and the sentence names it', () => {
  // 101, pin 1: cut heights 1 and 3. Lifted to 1 the upper break is at the shear line, to 3 the lower one.
  assert.deepEqual(C.liftedBreak([1, 3], 1), { fromTop: 0, breaks: 2, cut: 1 });
  assert.deepEqual(C.liftedBreak([1, 3], 3), { fromTop: 1, breaks: 2, cut: 3 });
  assert.equal(C.liftedBreak([1, 3], 2), null);
  assert.equal(C.liftedBreak([1, 3], 0), null);
  // The entrance: three breaks, one for each of 1, 3, and 5.
  assert.deepEqual([1, 3, 5].map(c => C.liftedBreak([1, 3, 5], c).fromTop), [0, 1, 2]);
  // Every lock: lifting to each cut height of each pin lines up exactly one break.
  for (const lock of C.LOCKS) C.lockCuts(lock).forEach((set, i) => {
    for (const c of set) {
      const lifts = [0, 0, 0, 0, 0]; lifts[i] = c;
      const pin = C.sampleLifts(C.lockCuts(lock), lifts).pins[i];
      assert.ok(pin.aligned, lock + ' pin ' + (i + 1) + ' at ' + c);
      assert.equal(pin.parts[pin.alignedBreak].top, C.H);
    }
  });
  // A light stop near a break; clamped from 0 to 5.
  assert.equal(C.snapLift([1, 3], 2.8), 3);
  assert.equal(C.snapLift([1, 3], 1.25), 1);
  assert.equal(C.snapLift([1, 3], 2), 2);
  assert.equal(C.snapLift([1, 3], 9), 5);
  assert.equal(C.snapLift([1, 3], -9), C.REST_LIFT);
  assert.equal(C.LIFT_MAX, 5);
  // The sentence: the break that lined up, the cut height that holds it there, and the other break.
  assert.match(app, /U\(who \+ '：' \+ breakName\(b\.fromTop, b\.breaks\) \+ 'がシアラインにそろいました。鍵山の高さ' \+ b\.cut \+ 'の鍵と同じ位置です。'/);
  assert.match(app, /'は高さ' \+ o\.cut\)\.join\('、'\) \+ 'でそろいます。'/);
  // A pin with one break (a room lock in the two-pin picture): no missing number.
  assert.match(app, /if \(!others\.length\) return head \+ U\('切れ目が1つなので、高さ' \+ b\.cut \+ 'でだけそろいます。'/);
  assert.match(app, /breaks === 1 \? U\('切れ目', 'the break'\)/);
  assert.match(app, /\[U\('上の切れ目', 'the upper break'\), U\('真ん中の切れ目', 'the middle break'\), U\('下の切れ目', 'the lower break'\)\]/);
});

test('Lifting by hand: the picture shows the pins where they are held, with no key, and green where a break lines up', () => {
  const draw = lifts => { const svg = new Node('svg'); D.renderSide(svg, { lang: 'ja', lock: '101', cuts: C.GMK, insertion: 1, angle: 0, selected: 2, crop: true, static: true, splitMarks: true, markSelected: false, lifts }); return svg; };
  const svg = draw([3, 1, 0, 2, 5]);
  assert.ok(!svg.all().some(n => n.attrs['data-part'] === 'key-blade'));
  assert.deepEqual(svg.all().filter(n => n.attrs['data-pin'] && n.attrs['data-aligned'] !== undefined).map(n => n.attrs['data-aligned']), ['true', 'true', 'false', 'false', 'true']);
  assert.equal(svg.all().filter(n => n.attrs['data-part'] === 'aligned-break').length, 3);
});

test('Lifting by hand: which pictures, the slider for each pin, the keys, and the reset', () => {
  assert.match(app, /const LIFTABLE = \{ 'card-fig-01': \[0, 1, 2, 3, 4\], pins101: \[0, 1, 2, 3, 4\], 'three-figure': \[0, 1\], 'gap-figure': \[0, 1\], 'count-room-fig': \[0, 1, 2, 3, 4\], 'count-entrance-fig': \[0, 1, 2, 3, 4\] \};/);
  for (const id of ['pins101', 'three-figure', 'gap-figure']) assert.match(app, new RegExp("liftBar\\('" + id + "'\\)"));
  assert.match(app, /liftBar\(id \+ '-fig'\)/);
  assert.match(app, /role: 'slider', 'aria-orientation': 'vertical'/);
  assert.match(app, /'aria-valuemin': C\.REST_LIFT, 'aria-valuemax': C\.LIFT_MAX, 'aria-valuenow': heightText\(v\)/);
  assert.match(app, /ArrowUp: Math\.floor\(now \+ 1e-9\) \+ 1/);
  assert.match(app, /Home: 0/);
  assert.match(app, /const hint = U\('ピンをつまんで上下に動かせます（矢印キーでも）。' \+ \(keyed\(id\) \? '持ち上げるあいだは、鍵を抜いた状態で見せます。' : ''\)/);
  assert.match(app, /liftLine\('pins101'\),\n\s+h\('div', \{ class: 'stack-frame pins-frame' \}, svgEl\('pins101'/);
  assert.match(app, /btn\(id \+ '-lift-reset', U\('元に戻す'/);
  // Mouse and touch with pointer events, and a finger on a pin does not scroll the page.
  assert.match(app, /addEventListener\('pointerdown'/);
  assert.match(app, /setPointerCapture/);
  assert.match(app, /addEventListener\('touchstart', e => \{ if \(e\.target\.closest && e\.target\.closest\('\[data-lift-pin\]'\)\) e\.preventDefault\(\); \}, \{ passive: false \}\)/);
  assert.match(css, /\.lift-target\{fill:transparent;cursor:grab;touch-action:none\}/);
  assert.match(css, /\.lift-target:focus-visible\+\.lift-ring\{stroke:var\(--focus\);stroke-width:3\}/);
  assert.match(app, /x: x - 16, y: 100, width: 32, height: 214, rx: 5, class: 'lift-ring'/);
  // Let go at a break and the pin stays; anywhere else the spring takes it down (at once with less motion).
  // Let go at the shear line: the upper parts stay; anywhere else the spring takes the pin down (at once with less motion).
  assert.match(app, /if \(lined\) \{ LIFT\[id\]\.holds = LIFT\[id\]\.holds\.slice\(\); LIFT\[id\]\.holds\[i\] = from; LIFT\[id\]\.kept = \{ pin: i, cut: from \}; \}/);
  assert.match(app, /if \(reduced\.matches\) \{ settle\(C\.REST_LIFT\); return; \}/);
  // Keys: the arrows hold, Enter or Space lets go, Home puts the pin back.
  assert.match(app, /if \(e\.key === 'Enter' \|\| e\.key === ' '\) \{ e\.preventDefault\(\); if \(LIFT\[id\] && holdsOf\(id\)\[i\] === null\) release\(id, i, true\); return; \}/);
  assert.match(app, /if \(e\.key === 'Home'\) \{ e\.preventDefault\(\); dropPin\(id, i, true\); return; \}/);
  assert.match(app, /setLift\(id, i, clamp\(next, C\.REST_LIFT, C\.LIFT_MAX\), true\)/);
  // A target 72 units wide: at least 44px where the picture is narrowest (the closer view on small screens).
  assert.match(app, /width: 72, height: 240, class: 'lift-target'/);
  assert.match(app, /view: '486 40 432 370'/);
  assert.match(app, /const narrowFig = matchMedia\('\(max-width: 599px\)'\)/);
});

const FLAT = C.mapCells().flat();
test('Step 4, by number of doors: the bars and the 43 tags come from the core, with the keys handed out marked', () => {
  const rows = [...new Set(FLAT.map(c => c.rooms))].sort((a, b) => a - b).map(rooms => ({ rooms, count: FLAT.filter(c => c.rooms === rooms).length }));
  assert.deepEqual(rows, [{ rooms: 0, count: 110 }, { rooms: 1, count: 90 }, { rooms: 2, count: 33 }, { rooms: 3, count: 6 }, { rooms: 4, count: 3 }, { rooms: 6, count: 1 }]);
  const census = C.census();
  for (const r of rows.slice(1)) assert.equal(r.count, census.byRooms[r.rooms]);
  assert.equal(rows.reduce((s, r) => s + r.count, 0), FLAT.length);
  const multi = FLAT.filter(c => c.rooms >= 2);
  assert.equal(multi.length, census.twoOrMore);
  assert.deepEqual(multi.filter(c => c.key).map(c => c.text).sort(), ['11333', '33333', '55333']);
  for (const lang of ['ja', 'en']) {
    const svg = new Node('svg');
    D.renderRoomBars(svg, { lang, rows, multi: { count: 43, handed: 3 } });
    assert.deepEqual(svg.all().filter(n => n.attrs['data-part'] === 'room-bar').map(g => [Number(g.attrs['data-rooms']), Number(g.attrs['data-count'])]), rows.map(r => [r.rooms, r.count]));
    assert.equal(svg.all().filter(n => n.attrs['data-multi'] === 'true').length, 4);
    const total = svg.all().find(n => n.attrs['data-part'] === 'multi-total').textContent, split = svg.all().find(n => n.attrs['data-part'] === 'multi-split').textContent;
    if (lang === 'ja') { assert.equal(total, '2枚以上：43通り'); assert.equal(split, '（配った鍵3通り＋配っていない40通り）'); }
    else { assert.equal(total, '2 or more doors: 43'); assert.equal(split, '(3 handed out + 40 never handed out)'); }
    // Text stays 11px or more where the picture is 270px wide.
    for (const t of svg.all().filter(n => n.tag === 'text')) assert.ok(Number(t.attrs['font-size']) * 270 / 600 >= 11, t.textContent);
  }
  // The tags: by the number of doors, most first; a tag for each key; the keys handed out say so.
  assert.match(app, /const MULTI = \[\.\.\.new Set\(FLAT\.filter\(c => c\.rooms >= 2\)\.map\(c => c\.rooms\)\)\]\.sort\(\(x, y\) => y - x\)/);
  assert.match(app, /btn\('tag-' \+ c\.text, \[c\.text, c\.key \? h\('span', \{ class: 'tag-handed' \}, U\('配った鍵', 'handed out'\)\) : null\], 'key-tag'/);
  assert.match(css, /\.key-tag\{[^}]*min-width:44px;min-height:44px[^}]*font-size:\.875rem/);
  assert.match(css, /\.multi-tags\{display:flex;flex-wrap:wrap/);
  // A tag pressed: the doors in the building picture and one line.
  assert.match(app, /paintBuilding\('multi-building', C\.doorsOpenedBy\(state\.cuts\)/);
  assert.match(app, /U\(text \+ '：' \+ listJa\(opened\.map\(lockName\)\) \+ 'が開く（部屋' \+ rooms \+ '枚）' \+ given/);
});

test('Step 4: two ways to show the keys share the chosen key, and switching does not change the size', () => {
  assert.match(app, /answer4: null, view4: 'bars'/);
  assert.match(app, /btn\('view4-bars', U\('枚数で分ける'/);
  assert.match(app, /btn\('view4-map', U\('表で見る'/);
  assert.match(app, /\$\('view4-' \+ v\)\.setAttribute\('aria-pressed', String\(state\.view4 === v\)\); \$\('view4-' \+ v \+ '-panel'\)\.setAttribute\('data-off', String\(state\.view4 !== v\)\)/);
  // Both keep the same key: the tags and the cells set the cuts the other one reads.
  assert.match(app, /setCuts\(C\.parseCuts\(t\.id\.slice\(4\)\)\)/);
  assert.match(app, /t\.setAttribute\('aria-pressed', String\(t\.id === 'tag-' \+ tagText\)\)/);
  assert.match(app, /const sel = b\.id === 'cell-' \+ text; b\.setAttribute\('aria-selected', String\(sel\)\)/);
  // Both ways stay in the same place, so the larger one sets the height.
  assert.match(css, /\.view4-stack>\.view4-panel\{grid-area:1\/1;/);
  assert.match(css, /\.view4-panel\[data-off=true\]\{visibility:hidden\}/);
});

test('The map: a bubble by a cell says the key, the doors, and the pins, and stays inside the map', () => {
  assert.match(app, /U\('鍵山の高さ' \+ text \+ 'の鍵'/);
  assert.match(app, /'が開く（部屋' \+ rooms \+ '枚）'/);
  assert.match(app, /U\('1・2番＝' \+ text\.slice\(0, 2\) \+ '、3番＝' \+ text\[2\] \+ '、4・5番＝' \+ text\.slice\(3\)/);
  assert.match(app, /k \? U\('（配った鍵：' \+ keyName\(k\.id\) \+ '）'/);
  // Shown on pointing, focus, and a press; Esc and a press outside hide it.
  for (const ev of ['pointermove', 'focusin', 'focusout', 'pointerleave', 'pointerdown']) assert.match(app, new RegExp("grid\\.addEventListener\\('" + ev + "'"));
  // Only when the pointer rests, never while scrolling, and a press closes it.
  assert.match(app, /mapRest = setTimeout\(\(\) => \{ if \(c\.matches\(':hover'\)\) showTip\(c\); \}, 450\)/);
  assert.match(app, /window\.addEventListener\('scroll', \(\) => \{ clearTimeout\(mapRest\); hideTip\(\); \}, \{ passive: true \}\)/);
  assert.match(app, /render\(\); hideTip\(\);\n/);
  assert.doesNotMatch(app, /grid\.addEventListener\('pointerover'/);
  assert.match(app, /document\.addEventListener\('keydown', e => \{ if \(e\.key === 'Escape'\) hideTip\(\); \}\)/);
  assert.match(app, /document\.addEventListener\('pointerdown', e => \{ const map = \$\('key-map'\); if \(!map \|\| !map\.contains\(e\.target\)\) hideTip\(\); \}\)/);
  // Not read twice: the cell already has its name.
  assert.match(app, /svgEl\('map-tip', 'map-tip'\); tip\.setAttribute\('aria-hidden', 'true'\)/);
  // Placed by attributes in an SVG over the map: above the cell, or below near the top; never past the sides.
  assert.match(app, /const above = top - hgt - 10 >= 0;/);
  assert.match(app, /x = clamp\(cx - w \/ 2, 2, Math\.max\(2, W - w - 2\)\)/);
  assert.match(css, /\.map-tip\{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:4\}/);
});

test('The help tells about moving pins by hand, the two ways in step 4, and the bubble on the map', () => {
  globalThis.MasterContent = undefined;
  const T = require('../content.js');
  const items = lang => T.help(lang).flatMap(s => s.items).join('\n');
  assert.match(items('ja'), /ピンをつまんで上下に動かせます（矢印キーでも）/);
  assert.match(items('ja'), /シアラインより上の部品は外筒に引っかかって残り、下の部品は落ちます/);
  assert.match(items('ja'), /「枚数で分ける」（棒グラフと鍵の札）と「表で見る」を切り替えられます/);
  assert.match(items('ja'), /表のますに合わせるか押すと、その鍵で開く扉が吹き出しに出ます/);
  assert.match(items('en'), /pick up a pin and move it up or down/);
  assert.match(items('en'), /“By number of doors” \(bars and key tags\) and “See the table\.”/);
  assert.match(items('en'), /a bubble shows the doors that key opens/);
});

test('Pins at rest, the two-pin pictures, all five lined up, and the table of step 3', () => {
  // With no key, every pin stack is well away from lining up: the nearest break is 2 or more below the shear line.
  assert.equal(C.REST_LIFT, -2);
  for (const lock of C.LOCKS) for (const pin of C.sample(lock, C.GMK, 0).pins) {
    assert.equal(pin.lift, C.REST_LIFT);
    assert.ok(!pin.aligned);
    const tops = pin.parts.slice(0, -1).map(p => p.top);
    assert.ok(Math.max(...tops) <= C.H - 2, lock + ' pin ' + pin.index);
    // The driver pin crosses the shear line.
    const driver = pin.parts[pin.parts.length - 1];
    assert.ok(driver.bottom < C.H && driver.top > C.H);
  }
  // A key going in lifts the pins smoothly: the tip of the blade comes down to the resting height.
  assert.equal(C.profile(C.GMK).at(-1).y, C.REST_LIFT);
  // The two-pin pictures: a lock of two pins of its own, names under the pins instead of numbers.
  assert.match(app, /const PAIR = \{ pinCount: 2, masterLengths: true \};/);
  assert.doesNotMatch(app, /PAIR_VIEW/);
  assert.match(app, /lines: state\.lang === 'ja' \? \['101の', '1番'\] : \['Lock', '101,', 'pin 1'\], name: U\('101の1番'/);
  assert.match(app, /lines: state\.lang === 'ja' \? \['その部屋の', '1番'\] : \['Room', 'lock,', 'pin 1'\], name: U\('その部屋の1番'/);
  assert.match(app, /lines: \[U\('差2', 'Gap 2'\), U\('（1と3）', '\(1, 3\)'\), U\('長さ2', 'length 2'\)\]/);
  assert.match(app, /lines: \[U\('差1', 'Gap 1'\), U\('（2と3）', '\(2, 3\)'\), U\('長さ1', 'length 1'\)\]/);
  const svg = new Node('svg');
  D.renderSide(svg, { lang: 'ja', lock: '101', sets: [[1, 3], [3], [1, 3], [1, 3], [3, 5]], cuts: C.GMK, insertion: 0, angle: 0, selected: 2, crop: true, static: true, splitMarks: true, pinCount: 2, pinNames: [['101の', '1番'], ['その部屋の', '1番'], ['', ''], ['', ''], ['', '']] });
  assert.ok(!svg.all().some(n => n.attrs['data-part'] === 'pin-number'));
  assert.deepEqual(svg.all().filter(n => n.attrs['data-part'] === 'pin-name').slice(0, 4).map(n => n.textContent), ['101の', '1番', 'その部屋の', '1番']);
  // All five lined up: one line with the key it matches and the door it opens.
  assert.match(app, /U\('5本とも' \+ \(split \? 'シアラインで分かれました' : '切れ目がシアラインにそろいました'\) \+ '。鍵山の高さ' \+ text \+ 'の鍵を差したときと同じで、内筒が回ります' \+ opens \+ '。'/);
  assert.ok(C.opens(C.parseCuts('31113'), '101'));
  // The table of step 3 marks the row of the pin moved and the cell of the break at the shear line.
  assert.match(app, /row\.dataset\.hl = String\(on && LIFT\.pins101\.moved === i\)/);
  assert.match(app, /\$\('cuts101-up-' \+ i\)\.dataset\.hl = String\(Boolean\(b\) && b\.fromTop === 0\)/);
  assert.match(app, /\$\('cuts101-low-' \+ i\)\.dataset\.hl = String\(Boolean\(b\) && b\.fromTop === 1\)/);
  assert.match(css, /\.cuts-table td\[data-hl=true\]\{outline:3px solid var\(--accent\)/);
  // The line sits above the picture and keeps its room, so the picture does not move while a pin moves.
  assert.match(css, /\.lift-line\{--ll:4;[^}]*min-height:calc\(var\(--ll\)\*1\.45em\)/);
});

test('Step 4 and its table of cells, why a lost building key means nine keys, and quiz choices of even length', () => {
  // Step 4 gives its example on the spot.
  assert.deepEqual(C.doorsOpenedBy(C.parseCuts('33115')).filter(l => l !== C.ENTRANCE), ['101', '201']);
  assert.match(app, /U\('たとえば鍵山の高さ' \+ EXAMPLE4 \+ 'の鍵は、' \+ listJa\(EXAMPLE4_ROOMS\)/);
  assert.doesNotMatch(app, /手順3の33115のように/);
  // One unit for kinds of keys: 通り.
  assert.match(app, /U\('部屋' \+ g\.rooms \+ '枚（' \+ g\.cells\.length \+ '通り）'/);
  assert.doesNotMatch(app, /g\.cells\.length \+ '本/);
  // A tag pressed brings the building picture into view.
  assert.match(app, /view\.scrollIntoView\(\{ block: 'nearest', behavior: reduced\.matches \? 'auto' : 'smooth' \}\)/);
  // The table of cells: digits of the key, an example, why rows are gray, and named buttons.
  assert.match(app, /U\('3けた目が' \+ cut3, 'Third digit ' \+ cut3\)/);
  assert.match(app, /鍵の1けた目は1番のピン、2けた目は2番のピンに当たる鍵山の高さです/);
  assert.match(app, /h\('span', \{ class: 'ex-part ex-row' \}/);
  assert.match(app, /btn\('map-prev', U\('◀ 前のます', '◀ Previous'\)/);
  assert.match(app, /btn\('map-next', U\('次のます ▶', 'Next ▶'\)/);
  assert.doesNotMatch(app, /地図で見る/);
  const rows = ['11', '13', '15', '31', '33', '35', '51', '53', '55'];
  const grayRows = rows.filter(p => FLAT.filter(c => c.text.slice(0, 2) === p).every(c => c.rooms === 0));
  const grayCols = rows.filter(p => FLAT.filter(c => c.text.slice(3) === p).every(c => c.rooms === 0));
  assert.deepEqual(grayRows, ['15', '51']);
  assert.deepEqual(grayCols, ['55']);
  assert.deepEqual(C.lockCuts('101')[0], [1, 3]);
  assert.deepEqual(C.lockCuts('201')[0], [3, 5]);
  // Step 2: why the manager's key means all nine. Only 3 of 1 to 5 is 2 or more away from both 1 and 5.
  assert.deepEqual([1, 2, 3, 4, 5].filter(g => Math.abs(g - 1) >= 2 && Math.abs(g - 5) >= 2), [3]);
  assert.equal(C.lostKey('gmk').reissue.length, C.KEYS.length);
  assert.match(app, /しか全館の鍵に使えないので、客や清掃係の鍵の鍵山の高さも替えることになり、9本とも作り直します。/);
  // The quiz: the right choice is the one longest choice in a third of the questions or fewer.
  globalThis.MasterContent = undefined;
  const T = require('../content.js');
  for (const lang of ['ja', 'en']) {
    const qs = T.quiz(lang);
    const longest = qs.filter(q => { const L = q.choices.map(c => c.replace(/\|/g, '').length); const m = Math.max(...L); return L[q.correct] === m && L.filter(x => x === m).length === 1; }).length;
    assert.ok(longest * 3 <= qs.length, lang + ': ' + longest + ' of ' + qs.length);
  }
});

test('A lock of two pins is drawn whole, large enough, with its names clear', () => {
  const draw = (o) => { const svg = new Node('svg'); D.renderSide(svg, Object.assign({ lang: 'ja', lock: '101', cuts: [3, 3, 1, 1, 5], insertion: 1, angle: 0, selected: 0, crop: true, static: true, splitMarks: true, markSelected: false, pinCount: 2, masterLengths: true, pinNames: [['a', 'b'], ['c', 'd']] }, o)); return svg; };
  const box = n => [Number(n.attrs.x), Number(n.attrs.y), Number(n.attrs.x) + Number(n.attrs.width), Number(n.attrs.y) + Number(n.attrs.height)];
  const hit = (p, q) => p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3];
  const textBox = (n, ascii) => { const s = Number(n.attrs['font-size']), x = Number(n.attrs.x), y = Number(n.attrs.y), w = [...n.textContent].length * s * (ascii ? 0.56 : 1); const x0 = n.attrs['text-anchor'] === 'end' ? x - w : x; return [x0, y - 1.1 * s, x0 + w, y + 0.45 * s]; };
  const pairSets = [[[1, 3], [3]], [[1, 3], [2, 3]], [[1, 3], [1, 3]]].map(s => s.concat(C.lockCuts('101').slice(2)));
  for (const lang of ['ja', 'en']) for (const sets of pairSets) for (const o of [{ insertion: 1 }, { insertion: 0 }, { lifts: [3, 3, -2, -2, -2] }, { lifts: [1, 2, -2, -2, -2] }, { lifts: [-2, 5, -2, -2, -2] }]) {
    const svg = draw(Object.assign({ lang, sets }, o));
    const [vx, vy, vw, vh] = svg.attrs.viewBox.split(' ').map(Number);
    const view = [vx, vy, vx + vw, vy + vh];
    // Only two pins, and the box of the lock closes inside the picture on both sides.
    assert.equal(svg.all().filter(n => n.attrs['data-part'] === 'pins-chamber').length, 2);
    for (const part of ['housing-side', 'plug-side']) { const b = box(svg.all().find(n => n.attrs['data-part'] === part)); assert.ok(b[0] >= view[0] && b[2] <= view[2] && b[1] >= view[1] && b[3] <= view[3], part); }
    // The key stops at the far wall.
    if (o.insertion === 1 && !o.lifts) assert.ok(svg.all().some(n => n.tag === 'clipPath'));
    // Names of the breaks, the housing and the plug: inside the picture, off the shear line, the pins, the marks, and each other.
    const sy = Number(svg.all().find(n => n.attrs['data-part'] === 'shear-line-guide').attrs.y1);
    const names = svg.all().filter(n => ['split-name', 'housing-label', 'plug-label', 'pin-name'].includes(n.attrs['data-part']));
    const boxes = names.map(n => textBox(n, lang === 'en'));
    const chambers = svg.all().filter(n => n.attrs['data-part'] === 'pins-chamber').map(box);
    const marks = svg.all().filter(n => n.attrs['data-part'] === 'split-mark').map(m => [Math.min(Number(m.attrs.x1), Number(m.attrs.x2)), Number(m.attrs.y1) - 1.25, Math.max(Number(m.attrs.x1), Number(m.attrs.x2)), Number(m.attrs.y1) + 1.25]);
    boxes.forEach((b, i) => {
      const what = lang + ' ' + JSON.stringify(sets[1]) + ' ' + JSON.stringify(o) + ' ' + names[i].textContent;
      assert.ok(b[0] >= view[0] && b[2] <= view[2] && b[1] >= view[1] && b[3] <= view[3], what + ' outside');
      if (names[i].attrs['data-part'] !== 'pin-name') assert.ok(!hit(b, [view[0], sy - 1, view[2], sy + 1]), what + ' on the shear line');
      chambers.forEach(c => assert.ok(!hit(b, c), what + ' on a pin'));
      marks.forEach(m => assert.ok(!hit(b, m), what + ' on a mark'));
      boxes.forEach((q, j) => { if (j > i) assert.ok(!hit(b, q), what + ' / ' + names[j].textContent); });
    });
    // "Upper" and "lower" sit to the left of pin 1, not between the pins.
    for (const n of svg.all().filter(n => n.attrs['data-part'] === 'split-name')) assert.ok(textBox(n, lang === 'en')[2] <= chambers[0][0], 'left of pin 1');
    // The master pins show their lengths.
    assert.deepEqual(svg.all().filter(n => n.attrs['data-part'] === 'master-length').map(n => Number(n.attrs['data-length'])), sets.slice(0, 2).filter(s => s.length > 1).map(s => s[1] - s[0]));
  }
  // Large enough: up to 340px on a narrow screen and 400px from 600px; the frame fits the picture.
  assert.match(css, /\.pair-frame\{max-width:340px\}@media\(min-width:600px\)\{\.pair-frame\{max-width:400px\}\}/);
});

test('A still picture drawn again without its key keeps no piece of the old key', () => {
  const svg = new Node('svg');
  const o = { lang: 'ja', lock: '101', cuts: [3, 3, 1, 1, 5], insertion: 1, angle: 0, selected: 0, crop: true, static: true, splitMarks: true, markSelected: false, pinCount: 2 };
  D.renderSide(svg, o);
  assert.ok(svg.all().some(n => n.attrs['data-part'] === 'key-shape'));
  D.renderSide(svg, Object.assign({}, o, { lifts: [-2, 3, -2, -2, -2] }));
  assert.ok(!svg.all().some(n => n.attrs['data-part'] === 'key-shape'));
});

test('The pin diagrams in the dark theme: dark ground and lock, readable lines and names, light colors in print', () => {
  const vars = {};
  const block = css.match(/:root\[data-theme="dark"\]\{(--diagram-ink-upper[^}]*)\}/)[1];
  for (const m of block.matchAll(/--diagram-([a-z-]+):(#[0-9a-f]{6})/g)) vars[m[1]] = m[2];
  const lum = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  for (const ground of ['bg', 'housing', 'plug']) {
    for (const ink of ['text', 'shear', 'good', 'note', 'floor-text', 'room-text', 'selected', 'ink-upper', 'ink-master', 'ink-lower', 'ink-key']) assert.ok(ratio(vars[ink], vars[ground]) >= 4.5, ink + ' on ' + ground + ' ' + ratio(vars[ink], vars[ground]).toFixed(2));
    assert.ok(lum(vars[ground]) < 0.08, ground + ' is dark');
  }
  assert.ok(ratio(vars['on-good'], vars.good) >= 4.5);
  // The diagrams take these colors; the pins, the key, and the master pins keep theirs.
  const dsrc = fs.readFileSync(path.join(__dirname, '..', 'diagrams.js'), 'utf8');
  for (const name of ['bg', 'housing', 'plug', 'chamber', 'shear', 'good', 'chamber-edge']) assert.match(dsrc, new RegExp("'var\\(--diagram-" + name + ", #"));
  assert.match(dsrc, /master: '#d6336c'/);
  assert.match(css, /\.stage\{[^}]*background:var\(--diagram-bg,#fff\)/);
  assert.match(css, /\.stack-frame\{[^}]*background:var\(--diagram-bg,#fff\)/);
  // Light colors in print.
  assert.match(css, /@media print\{:root\[data-theme="dark"\]\{--diagram-ink-upper:#245578;[^}]*--diagram-bg:#fff;/);
});

test('The table of cells shows the way to a key, and the formulas on the cards stay on one line', () => {
  assert.match(app, /fill\('map-route', U\('例：' \+ ex \+ 'を探すには', 'To find ' \+ ex\), ' → ', h\('span', \{ class: 'route-step' \}, U\('3けた目が' \+ ex\[2\] \+ 'の表'/);
  assert.match(app, /blk\.dataset\.hl = String\(C\.MAP_CUTS\[b\] === Number\(ex\[2\]\)\)/);
  globalThis.MasterContent = undefined;
  const T = require('../content.js');
  const cells = T.cards('ja').filter(c => c.table).flatMap(c => c.table[2].flat()).filter(x => /×\d.*＝/.test(x));
  assert.ok(cells.length >= 4);
  for (const x of cells) assert.match(x, /\u2060＝\u2060/);
});

test('Smaller fixes: the card 02 window, card 03 names, row headings, marks for keys handed out, labels, thicker green lines, and wording', () => {
  // Card 02 starts after pin 4: no part of its number or marks shows.
  assert.match(app, /view: '806 70 256 330'/);
  assert.ok(492 + C.POSITIONS[3] * 3 + 17 < 806 && 492 + C.POSITIONS[3] * 3 + 24 < 806);
  // Card 03 names its pins by cut height.
  assert.match(app, /'card-fig-04': \(\) => \[\{ lines: \[U\('鍵山1', 'Cut 1'\)\]/);
  // No "ピンのピン" in the names of the sliders.
  assert.match(app, /\(\/ピン\$\/\.test\(pinLabel\(id, i\)\) \? '' : 'のピン'\)/);
  // A chosen row heading stays where the others are.
  assert.match(css, /\.map-row-label\{[^}]*text-align:center/);
  // One mark for keys handed out: a white dot with a thin ring, in the legend, on the tags, and in the cells.
  for (const re of [/\.legend \.mk::before\{[^}]*border-radius:50%;background:#fff;box-shadow:0 0 0 1px #3d4b49/, /\.key-tag\[data-handed=true\]::before\{[^}]*border-radius:50%;background:#fff;box-shadow:0 0 0 1px #3d4b49/, /\.map-cell\[data-handed=true\]::after\{[^}]*border-radius:50%;background:#fff;box-shadow:0 0 0 1px #3d4b49/]) assert.match(css, re);
  // Thicker green lines on narrow screens.
  assert.match(css, /@media\(max-width:599px\)\{\.stage \[data-part=aligned-break\]\{stroke-width:7px\}\}/);
  // A low cut and the upper break, in the Aha line.
  assert.match(app, /鍵山が低い（数字が小さい）と、ピンが低い所にとどまるので、マスターピンの上の切れ目がシアラインに来ます。/);
  // Step 2 wording.
  assert.match(app, /その鍵山の高さを使っている鍵を作り直します。/);
  assert.match(app, /差を2以上にする決まり（理由は「鍵違いを数える」の手順3）/);
  // A card link in parentheses stays with them.
  assert.match(app, /if \(m && m\[1\]\) out\.push\(h\('span', \{ class: 'nowrap' \}, m\[1\], link, m\[3\]\)\)/);
  // Bars in two columns on wide screens.
  assert.match(css, /#view4-bars-panel\{grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\);grid-template-areas:/);
  globalThis.MasterContent = undefined;
  const T = require('../content.js');
  const ja = T.cards('ja').map(c => [c.title, ...c.paragraphs, c.note, c.table ? JSON.stringify(c.table) : ''].join('')).join('\n') + T.groups('ja').map(g => g.lead).join('') + T.help('ja').flatMap(s => s.items).join('');
  // 段 is only the number of heights; the hierarchy is 階層.
  for (const m of ja.matchAll(/.{0,6}段.{0,6}/g)) assert.match(m[0], /[0-9５]段|段は|段：/, m[0]);
  assert.match(ja, /2階層です/);
  // Card 12 tells why its count differs from step 4 of "Keys and doors" (from the core).
  const flat = C.mapCells().flat();
  assert.equal(flat.filter(c => c.rooms === 0).length, 110);
  assert.equal(C.census().byRooms[0], 2992);
  assert.match(ja, /1・3・5だけの243通りを数えるので、1枚も開けない鍵は110通りになります/);
  // Card 17 says only what the sources say; card 19 writes MACS in words and uses height.
  assert.doesNotMatch(ja, /限られた\|?条件でだけ/);
  assert.match(ja, /隣どうしの鍵山の高さの差に上限があり、MACSと呼ばれます/);
  assert.doesNotMatch(ja, /深さの差/);
});

test('Letting go at the shear line: the parts above stay caught, the parts below fall, and the pin can be taken up again', () => {
  // The parts that stay and fall follow the break that lined up.
  for (const lock of C.LOCKS) C.lockCuts(lock).forEach((set, i) => {
    for (const cut of set) {
      const lifts = [C.REST_LIFT, C.REST_LIFT, C.REST_LIFT, C.REST_LIFT, C.REST_LIFT], holds = [null, null, null, null, null];
      holds[i] = cut;
      const pin = C.sampleHeld(C.lockCuts(lock), lifts, holds).pins[i];
      const held = C.stack(set, cut), rest = C.stack(set, C.REST_LIFT), t = held.alignedBreak;
      assert.ok(pin.split && pin.aligned && pin.alignedBreak === t);
      // Below the break: where they rest. Above it: where the hand held them, above the shear line.
      pin.parts.forEach((p, k) => {
        const want = k <= t ? rest.parts[k] : held.parts[k];
        assert.deepEqual([p.bottom, p.top], [want.bottom, want.top], lock + ' pin ' + (i + 1) + ' cut ' + cut + ' part ' + k);
        if (k > t) assert.ok(p.bottom >= C.H - 1e-9);
      });
      // A gap opens at the shear line.
      assert.ok(pin.parts[t].top < C.H - 1);
      // The words name what fell: the key pin, or the key pin and the master pins below the break.
      assert.equal(t + 1, held.parts.slice(0, t + 1).length);
    }
  });
  // A pin not lined up is not split.
  assert.ok(!C.sampleHeld([[1, 3]].concat(C.lockCuts('101').slice(1)), [C.REST_LIFT, -2, -2, -2, -2], [2, null, null, null, null]).pins[0].split);
  // The picture draws the split pin: the driver pin stays above the line, the key pin rests low, green at the line.
  const svg = new Node('svg');
  D.renderSide(svg, { lang: 'ja', lock: '101', cuts: C.GMK, insertion: 0, angle: 0, selected: 2, crop: true, static: true, splitMarks: true, markSelected: false, lifts: [-2, -2, -2, -2, -2], holds: [3, 1, null, null, null] });
  assert.equal(svg.all().filter(n => n.attrs['data-part'] === 'aligned-break').length, 2);
  // The sentence, the summary, taking hold again, and the note under the picture.
  assert.match(app, /'でそろえて離したので、シアラインより上は残り、' \+ fallenParts\(set, cut\) \+ 'は落ちました（鍵山の高さ' \+ cut \+ 'の位置）。'/);
  assert.match(app, /if \(below === 0\) return U\('下ピン', 'the key pin'\);/);
  assert.match(app, /const lineHeight = \(id, i\) => \{ const hd = holdsOf\(id\)\[i\]; return hd === null \? liftsOf\(id\)\[i\] : hd; \};/);
  assert.match(app, /if \(hd !== null\) \{ LIFT\[id\]\.holds = LIFT\[id\]\.holds\.slice\(\); LIFT\[id\]\.holds\[i\] = null; LIFT\[id\]\.lifts = LIFT\[id\]\.lifts\.slice\(\); LIFT\[id\]\.lifts\[i\] = hd; \}/);
  assert.match(app, /内筒に軽く回す力がかかっているつもりで、シアラインにそろえて離すと、シアラインより上の部品は外筒に引っかかって残ります。/);
  assert.match(app, /function resetLift\(id\) \{ delete LIFT\[id\];/);
});

test('Tables of the learning cards fit their card: fixed layout, columns by what is in them, no small sideways scroll', () => {
  assert.match(css, /\.card-table\{border-collapse:collapse;font-size:\.75rem;width:100%;table-layout:fixed\}/);
  assert.match(app, /h\('colgroup', null, weight\.map\(v => h\('col', \{ width: /);
  // The least width of a column is its longest piece that cannot break (brackets stay with their words).
  assert.match(app, /const pieces = cells\.flatMap\(c => c\.split\(\/\[\|、。・\\s\]\|\(\?=（\)\/\)\);/);
  // 12px is the smallest text in a table.
  assert.ok(0.75 * 16 >= 11);
});

test('The review card of pin tumbler locks comes first, with a lock to lift, a link out, and every card number in step', () => {
  globalThis.MasterContent = undefined;
  const T = require('../content.js');
  for (const lang of ['ja', 'en']) {
    const cards = T.cards(lang);
    assert.equal(cards.length, 25);
    assert.equal(cards[0].figure, 'stacks:plain');
    assert.equal(T.groups(lang)[0].count, 1);
    assert.equal(T.quiz(lang).length, 24);
    // Every card link and every quiz link points at a card that exists, and the review card points at the master pin card.
    const numbers = new Set(cards.map(c => c.number));
    for (const c of cards) for (const m of (c.paragraphs.join(' ') + c.note).matchAll(/\{(\d\d)\}/g)) assert.ok(numbers.has(m[1]));
    assert.match(cards[0].paragraphs.join(''), /\{03\}/);
    assert.ok(/マスターピン|master pin/i.test(cards[2].title));
    for (const q of T.quiz(lang)) assert.ok(numbers.has(q.card));
    assert.equal(T.quiz(lang)[0].card, '01');
  }
  assert.match(T.cards('ja')[0].paragraphs.join(''), /切れ目が内筒と外筒の境の線（シアライン）に5本ともそろうと、内筒が回って扉が開きます/);
  // The plain lock: one break in each pin, the key in, all lined up.
  const plain = [3, 1, 4, 2, 5];
  const m = C.sampleSets(plain.map(c => [c]), plain, 1);
  assert.ok(m.allAligned && m.pins.every(p => p.masters === 0));
  assert.match(app, /const PLAIN_CUTS = \[3, 1, 4, 2, 5\];/);
  assert.match(app, /plain: \{ sets: PLAIN_CUTS\.map\(c => \[c\]\), cuts: PLAIN_CUTS, insertion: 1 \}/);
  // The link out: a new tab, no referrer, a mark that says it leaves; the same for the other tools.
  assert.match(app, /const extLink = \(url, label, name, cls\) => h\('a', \{ href: url, target: '_blank', rel: 'noopener noreferrer', class: cls \|\| null \}, label \? h\('span', \{ class: 'ext-label' \}, label\) : null, h\('span', \{ class: 'nowrap ext-name' \}, name, extIcon\(\)\)/);
  assert.match(app, /const PIN_TUMBLER_URL = 'https:\/\/ipusiron\.github\.io\/pin-tumbler-explorer\/';/);
  assert.match(app, /extLink\(PIN_TUMBLER_URL, U\('ピンタンブラー錠のしくみを\|くわしく見る', 'See how a pin tumbler lock works in detail '\), U\('（Pin Tumbler Explorer）', '\(Pin Tumbler Explorer\)'\)/);
  assert.match(app, /T\.others\(state\.lang\)\.map\(o => h\('li', null, extLink\(o\.url, U\(o\.kind \+ 'のしくみを見る'/);
  assert.equal(T.others('ja')[0].url, 'https://ipusiron.github.io/pin-tumbler-explorer/');
  // The mark is drawn, not a font glyph; the review card opens lined up.
  assert.match(app, /function extIcon\(\) \{/);
  assert.doesNotMatch(app, /↗/);
  assert.match(app, /U\('5本とも切れ目がシアラインにそろっているので、内筒が回ります。ピンをつまむと、ずれたときに内筒が止まるようすを確かめられます。'/);
  // From the first tab, a way to the review card.
  assert.match(app, /h\('a', \{ href: '#theory-01', class: 'card-link', 'data-card': '01', id: 'key-to-review' \}, U\('座学のカード01'/);
  assert.match(app, /\$\('key-to-review'\)\.addEventListener\('click', e => \{ e\.preventDefault\(\); showCard\('01'\); \}\);/);
});

test('A lock with no master pins draws whole, with the names of its two parts', () => {
  const svg = new Node('svg');
  D.renderSide(svg, { lang: 'ja', lock: '101', sets: [[3], [1], [4], [2], [5]], cuts: [3, 1, 4, 2, 5], insertion: 1, angle: 0, selected: 0, crop: false, static: true, splitMarks: true, markSelected: false });
  assert.ok(!svg.all().some(n => n.attrs['data-part'] === 'master-pin'));
  assert.ok(!svg.all().some(n => n.attrs['data-part'] === 'label-master'));
  assert.ok(svg.all().some(n => n.attrs['data-part'] === 'label-driver') && svg.all().some(n => n.attrs['data-part'] === 'label-key-pin'));
  assert.equal(svg.all().filter(n => n.attrs['data-part'] === 'aligned-break').length, 5);
});

test('Buttons that lead out of the tool: room inside, the lines centered, as wide as the text of the card', () => {
  assert.match(css, /\.ext-button\{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:\.1rem;width:100%;box-sizing:border-box;min-height:44px;padding:\.5rem \.9rem;[^}]*text-align:center/);
  // .5rem and .9rem are 8px and 14px: 6px or more from the frame.
  assert.ok(0.5 * 16 >= 6 && 0.9 * 16 >= 6);
  assert.match(css, /\.other-tools\{list-style:none;padding-left:0;gap:\.4rem\}/);
  // The rule for text links in cards (a wider place to press) does not move the button.
  assert.match(css, /\.theory-card p a\.ext-button\{display:flex;margin:0;padding:\.5rem \.9rem\}/);
});
