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
  assert.equal(C.snapLift([1, 3], -2), 0);
  assert.equal(C.LIFT_MAX, 5);
  // The sentence: the break that lined up, the cut height that holds it there, and the other break.
  assert.match(app, /U\(n \+ '番：' \+ breakName\(b\.fromTop, b\.breaks\) \+ 'がシアラインにそろいました。鍵山の高さ' \+ b\.cut \+ 'の鍵を差したときと同じ位置です。'/);
  assert.match(app, /'の位置でもそろいます。'/);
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
  assert.match(app, /const LIFTABLE = \{ pins101: \[0, 1, 2, 3, 4\], 'three-figure': \[0, 1\], 'gap-figure': \[0, 1\], 'count-room-fig': \[0, 1, 2, 3, 4\], 'count-entrance-fig': \[0, 1, 2, 3, 4\] \};/);
  for (const id of ['pins101', 'three-figure', 'gap-figure']) assert.match(app, new RegExp("liftBar\\('" + id + "'\\)"));
  assert.match(app, /liftBar\(id \+ '-fig'\)/);
  assert.match(app, /role: 'slider', 'aria-orientation': 'vertical'/);
  assert.match(app, /'aria-valuemin': 0, 'aria-valuemax': C\.LIFT_MAX, 'aria-valuenow': heightText\(lifts\[i\]\)/);
  assert.match(app, /ArrowUp: Math\.floor\(now \+ 1e-9\) \+ 1/);
  assert.match(app, /Home: 0/);
  assert.match(app, /U\('ピンをつまんで上下に動かせます（矢印キーでも）。'/);
  assert.match(app, /btn\(id \+ '-lift-reset', U\('元に戻す'/);
  // Mouse and touch with pointer events, and a finger on a pin does not scroll the page.
  assert.match(app, /addEventListener\('pointerdown'/);
  assert.match(app, /setPointerCapture/);
  assert.match(app, /addEventListener\('touchstart', e => \{ if \(e\.target\.closest && e\.target\.closest\('\[data-lift-pin\]'\)\) e\.preventDefault\(\); \}, \{ passive: false \}\)/);
  assert.match(css, /\.lift-target\{fill:transparent;cursor:grab;touch-action:none\}/);
  assert.match(css, /\.lift-target:focus-visible\{stroke:var\(--focus\);stroke-width:4\}/);
  // Let go at a break and the pin stays; anywhere else the spring takes it down (at once with less motion).
  assert.match(app, /if \(!LIFT\[id\] \|\| set\.includes\(from\) \|\| from === 0\)/);
  assert.match(app, /if \(reduced\.matches\) \{ setLift\(id, i, 0, false\); return; \}/);
  // A target 72 units wide: at least 44px where the picture is narrowest (the closer view on small screens).
  assert.match(app, /width: 72, height: 240, class: 'lift-target'/);
  assert.match(app, /view: '488 40 392 370'/);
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
    if (lang === 'ja') { assert.equal(total, '2枚以上：43通り'); assert.equal(split, '（配った3本＋配っていない40本）'); }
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
  assert.match(app, /btn\('view4-map', U\('地図で見る'/);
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
  for (const ev of ['pointerover', 'focusin', 'focusout', 'pointerleave']) assert.match(app, new RegExp("grid\\.addEventListener\\('" + ev + "'"));
  assert.match(app, /document\.addEventListener\('keydown', e => \{ if \(e\.key === 'Escape'\) hideTip\(\); \}\)/);
  assert.match(app, /document\.addEventListener\('pointerdown', e => \{ if \(!grid\.contains\(e\.target\)\) hideTip\(\); \}\)/);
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
  assert.match(items('ja'), /「枚数で分ける」（棒グラフと鍵の札）と「地図で見る」を切り替えられます/);
  assert.match(items('ja'), /地図のますに合わせるか押すと、その鍵で開く扉が吹き出しに出ます/);
  assert.match(items('en'), /pick up a pin and move it up or down/);
  assert.match(items('en'), /“By number of doors” \(bars and key tags\) and “See the map\.”/);
  assert.match(items('en'), /a bubble shows the doors that key opens/);
});
