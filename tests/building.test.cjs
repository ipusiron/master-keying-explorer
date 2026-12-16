'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// A small stand-in for the SVG DOM: enough for diagrams.js to draw into.
class Node {
  constructor(tag) { this.tag = tag; this.attrs = {}; this.childNodes = []; this.parent = null; this.textContent = ''; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  appendChild(c) { c.parent = this; this.childNodes.push(c); return c; }
  remove() { if (this.parent) this.parent.childNodes = this.parent.childNodes.filter(c => c !== this); this.parent = null; }
  replaceChildren() { this.childNodes = []; }
  contains(n) { for (let p = n; p; p = p.parent) if (p === this) return true; return false; }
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

const draw = (lock, cuts, lang = 'ja') => {
  const svg = new Node('svg');
  D.renderBuilding(svg, { lang, lock, opened: C.doorsOpenedBy(cuts) });
  return Object.fromEntries(svg.all().filter(n => n.attrs['data-door']).map(g => [g.attrs['data-door'], g]));
};

test('every door in the picture is open exactly when the current key opens that lock', () => {
  for (const lock of C.LOCKS) for (const key of C.KEYS) {
    const doors = draw(lock, key.cuts);
    assert.deepEqual(Object.keys(doors).sort(), C.LOCKS.slice().sort());
    for (const id of C.LOCKS) {
      const g = doors[id];
      const open = C.opens(key.cuts, id);
      assert.equal(g.attrs['data-open'], String(open), lock + ' ' + key.id + ' ' + id);
      // The shape differs, not only the color: an open door has a leaf swung out.
      assert.equal(g.all().some(n => n.attrs['data-part'] === 'door-leaf'), open);
      assert.equal(g.attrs['aria-pressed'], String(id === lock));
      assert.equal(g.all().some(n => n.attrs['data-part'] === 'door-picked'), id === lock);
    }
  }
});

test('the doors are buttons for the keyboard, and their names say whether they open', () => {
  const doors = draw('101', C.keyById('101').cuts);
  for (const g of Object.values(doors)) {
    assert.equal(g.attrs.role, 'button');
    assert.equal(g.attrs.tabindex, '0');
  }
  assert.equal(doors['101'].attrs['aria-label'], '101の扉（この鍵で開く）、中を見ている錠前');
  assert.equal(doors.entrance.attrs['aria-label'], '入口の扉（この鍵で開く）');
  assert.equal(doors['102'].attrs['aria-label'], '102の扉（この鍵では開かない）');
  const en = draw('101', C.keyById('101').cuts, 'en');
  assert.equal(en['102'].attrs['aria-label'], 'Door of room 102 (this key does not open it)');
  assert.equal(en['101'].attrs['aria-label'], 'Door of room 101 (this key opens it), lock shown');
});

test('the area to press is at least 44px on a 320px screen, and door numbers stay 11px or larger', () => {
  const doors = draw('101', C.GMK);
  // At 320px the picture is about 270px wide for 620 units.
  const scale = 270 / 620;
  for (const g of Object.values(doors)) {
    const hit = g.all().find(n => n.attrs.class === 'door-hit');
    assert.ok(Number(hit.attrs.width) * scale >= 44 && Number(hit.attrs.height) * scale >= 44);
    const num = g.all().find(n => n.attrs['data-part'] === 'door-number');
    assert.ok(Number(num.attrs['font-size']) * scale >= 11);
  }
  // Neighboring areas to press do not overlap.
  const box = id => { const r = doors[id].all().find(n => n.attrs.class === 'door-hit'); return [Number(r.attrs.x), Number(r.attrs.x) + Number(r.attrs.width)]; };
  for (const [a, b] of [['entrance', '101'], ['101', '102'], ['102', '103'], ['201', '202'], ['202', '203']]) assert.ok(box(a)[1] <= box(b)[0], a + ' ' + b);
});

test('the key tab picks a key first (step 1), then a door (step 2), and the doors answer to Enter and Space', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  assert.ok(app.indexOf("stepHead(1, 'key-pick-label'") < app.indexOf("stepHead(2, 'door-pick-label'"));
  assert.match(app, /\$\('building'\)\.addEventListener\('keydown', e => \{ if \(e\.key === 'Enter' \|\| e\.key === ' '\)/);
  assert.match(app, /\$\('building'\)\.addEventListener\('click', pickDoor\)/);
  const css = fs.readFileSync(path.join(__dirname, '..', 'style.css'), 'utf8');
  assert.match(css, /\.door-target:focus-visible \.door-hit\{stroke:var\(--focus\)/);
  assert.match(css, /:root\[data-theme="dark"\] \.building-frame\{/);
  assert.match(css, /\.building-svg\{[^}]*forced-color-adjust:none/);
});

test('lost key in the building picture: room locks get a "rekey" tag, the entrance a note while it still opens', () => {
  for (const id of ['101', 'mk1', 'gmk']) {
    const lost = C.lostKey(id);
    const tags = Object.fromEntries(lost.locks.map(l => [l, { text: '組み直す', kind: 'rekey' }]));
    if (lost.entranceStillOpens) tags.entrance = { text: '開いたまま', kind: 'note' };
    const svg = new Node('svg');
    D.renderBuilding(svg, { lang: 'ja', lock: null, opened: C.doorsOpenedBy(C.keyById(id).cuts), static: true, tags });
    const doors = Object.fromEntries(svg.all().filter(n => n.attrs['data-door']).map(g => [g.attrs['data-door'], g]));
    assert.equal(svg.attrs.role, 'img');
    for (const lock of C.LOCKS) {
      const g = doors[lock];
      // A picture only: no buttons inside.
      assert.equal(g.attrs.role, undefined);
      assert.equal(g.attrs.tabindex, undefined);
      const want = lost.locks.includes(lock) ? 'rekey' : lock === 'entrance' && lost.entranceStillOpens ? 'note' : 'none';
      assert.equal(g.attrs['data-tag'], want, id + ' ' + lock);
      assert.equal(g.all().filter(n => n.attrs['data-part'] === 'door-tag').map(n => n.textContent).join(), want === 'rekey' ? '組み直す' : want === 'note' ? '開いたまま' : '');
    }
  }
});

test('the bars compare the three keys with the numbers from the core: locks 1, 3, 6 and keys 1, 4, 9', () => {
  const svg = new Node('svg');
  const rows = ['101', 'mk1', 'gmk'].map(id => ({ name: id, locks: C.lostKey(id).locks.length, keys: C.lostKey(id).reissue.length, current: id === 'mk1' }));
  assert.deepEqual(rows.map(r => [r.locks, r.keys]), [[1, 1], [3, 4], [6, 9]]);
  D.renderLostBars(svg, { lang: 'ja', anyCurrent: true, rows });
  const groups = svg.all().filter(n => n.attrs['data-row'] !== undefined);
  assert.deepEqual(groups.map(g => g.attrs['data-current']), ['false', 'true', 'false']);
  assert.deepEqual(groups.map(g => g.attrs.opacity), ['0.42', '1', '0.42']);
  // Bar lengths follow the numbers on one scale.
  const widths = groups.map(g => g.childNodes.filter(n => n.tag === 'rect' && n.attrs.height === '22').map(r => Number(r.attrs.width)));
  assert.ok(widths[0][0] < widths[1][0] && widths[1][0] < widths[2][0]);
  assert.equal(widths[2][1], 240);
});

test('step 2 of "Keys and doors" states its aim first, and its choices come from the core', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  assert.match(app, /const ANSWERS = \[\.\.\.new Set\(\[\.\.\.STEP_KEYS\.map\(id => C\.lostKey\(id\)\.locks\.length\), C\.LOCKS\.length\]\)\]/);
  const answers = [...new Set([...['gmk', 'mk1', '101'].map(id => C.lostKey(id).locks.length), C.LOCKS.length])].sort((a, b) => a - b);
  assert.deepEqual(answers, [1, 3, 6, 7]);
  const aim = app.indexOf("class: 'step-aim'"), question = app.indexOf("id: 'step2-q'");
  assert.ok(aim > 0 && aim < question);
  // No old counts that included the entrance.
  assert.doesNotMatch(app, /\[1, 2, 4, 7/);
});
test('the dashed frame around the chosen pin is drawn after the key and has no fill, while the key moves and after turning', () => {
  for (const [insertion, angle] of [[0, 0], [0.4, 0], [1, 0], [1, 35]]) for (const selected of [0, 2, 4]) {
    const svg = new Node('svg');
    D.renderSide(svg, { lang: 'ja', lock: '101', cuts: C.GMK, insertion, angle, selected, crop: false });
    const order = svg.childNodes;
    const key = order.findIndex(n => n.attrs['data-part'] === 'key-shape');
    const frame = order.findIndex(n => n.attrs['data-part'] === 'selected-frame');
    assert.ok(key >= 0 && frame > key, 'frame after the key');
    const f = order[frame];
    assert.equal(f.attrs.fill, 'none');
    assert.equal(f.attrs['pointer-events'], 'none');
    // Around the chosen pin, from the top of the chamber to below the blade.
    assert.equal(Number(f.attrs.x) + 20, 492 + C.POSITIONS[selected] * 3);
    assert.ok(Number(f.attrs.y) + Number(f.attrs.height) > 320);
    // The marks at the shear line belong to the pins, which are drawn after the key too.
    const pins = order.map((n, i) => [n, i]).filter(([n]) => n.attrs['data-pin']);
    assert.ok(pins.every(([, i]) => i > key));
  }
});

test('tags under doors are large enough to read: 11px or more where the picture is 250px wide', () => {
  const svg = new Node('svg');
  const lost = C.lostKey('mk1');
  const tags = Object.fromEntries(lost.locks.map(l => [l, { text: '組み直す', kind: 'rekey' }]));
  tags.entrance = { text: '開いたまま', kind: 'note' };
  D.renderBuilding(svg, { lang: 'ja', lock: null, opened: C.doorsOpenedBy(C.keyById('mk1').cuts), static: true, tags });
  const scale = 250 / 620;
  const texts = svg.all().filter(n => n.attrs['data-part'] === 'door-tag');
  assert.equal(texts.length, 4);
  for (const t of texts) assert.ok(Number(t.attrs['font-size']) * scale >= 11, t.textContent);
  // Tag boxes do not overlap one another, and stay inside the picture.
  const boxes = svg.all().filter(n => n.attrs['data-part'] === 'door-tag-box').map(r => [Number(r.attrs.x), Number(r.attrs.y), Number(r.attrs.x) + Number(r.attrs.width), Number(r.attrs.y) + Number(r.attrs.height)]);
  for (let i = 0; i < boxes.length; i++) {
    assert.ok(boxes[i][0] >= 30 && boxes[i][2] <= 590 && boxes[i][3] <= Number(svg.attrs.viewBox.split(' ')[3]));
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      assert.ok(!(a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]), 'tags ' + i + ' and ' + j + ' overlap');
    }
  }
  // English tags too.
  const en = new Node('svg');
  D.renderBuilding(en, { lang: 'en', lock: null, opened: [], static: true, tags: Object.assign({}, tags, Object.fromEntries(Object.entries(tags).map(([k, v]) => [k, { text: v.kind === 'rekey' ? 'Rekey' : 'Stays open', kind: v.kind }]))) });
  const enBoxes = en.all().filter(n => n.attrs['data-part'] === 'door-tag-box').map(r => [Number(r.attrs.x), Number(r.attrs.x) + Number(r.attrs.width)]);
  assert.ok(enBoxes.every(b => b[0] >= 30 && b[1] <= 590));
});
test('steps 3 and 4 of "Keys and doors" state their aims first; their numbers come from the core', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  for (const [aim, after] of [["step(3,", "svgEl('pins101'"], ["step(4,", "id: 'step4-q'"]]) {
    const s = app.indexOf(aim), a = app.indexOf("class: 'step-aim'", s), q = app.indexOf(after, s);
    assert.ok(s > 0 && a > s && a < q, aim);
  }
  // Step 3: in 101, two cuts line up at each pin, 2^5 = 32 keys open it, 3 were handed out, 29 were not.
  assert.deepEqual(C.lockCuts('101').map(s => s.length), [2, 2, 2, 2, 2]);
  assert.equal(C.openingCount('101') - C.keysOpening('101').length, 29);
  // The first example opens 101 and 201, and every cut is one of each lock's cuts.
  const first = C.parseCuts(C.unintendedKeys()[0]);
  for (const r of ['101', '201']) C.lockCuts(r).forEach((set, i) => assert.ok(set.includes(first[i])));
  // Step 4: the choices include the answer, 43; 40 of the 43 were never handed out.
  const census = C.census();
  const answers = [...new Set([C.KEYS.filter(k => k.kind !== 'change').length, C.openingCount('101'), census.twoOrMore, census.someRoom])].sort((a, b) => a - b);
  assert.deepEqual(answers, [3, 32, 43, 133]);
  assert.equal(census.twoOrMore - C.KEYS.filter(k => k.kind !== 'change').length, 40);
  // The map is part of step 4 now, not a fold of its own.
  assert.doesNotMatch(app, /details\('doors-map'/);
  assert.match(app, /id: 'step4-after'[\s\S]*id: 'key-map'/);
});
test('the count tab goes step by step: key differs, the manager key, thin master pins, floors and rooms, keys per lock', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const panel = app.slice(app.indexOf('function countPanel()'), app.indexOf('// ---------- Behavior'));
  const titles = [...panel.matchAll(/step\((\d), U\('([^']+)'/g)].map(m => m[1] + ':' + m[2]);
  assert.deepEqual(titles, ['1:鍵違いとは', '2:支配人の鍵を設ける', '3:薄すぎるマスターピンを避ける', '4:階と部屋に分ける', '5:1つの錠前を開けられる鍵の数']);
  // Step 5 says plainly that its 32 is not the 32 of step 3.
  assert.match(panel, /同じ32でも意味が違います/);
  assert.match(panel, /class: 'count-summary'/);
  // "Set up" a master key, not "put it in": 入れる is kept for putting a key in a lock.
  for (const name of ['app.js', 'content.js']) {
    const src = fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
    assert.doesNotMatch(src, /マスター(キー|ピン)を入れ/);
  }
  assert.deepEqual([5, 4, 2].map(C.countFor), [3125, 1024, 32]);
});


test('Count tab pictures: the floor and room bands follow the split, the numbers are the core’s, and a 3 in a room key opens 101', () => {
  for (const n of [1, 2, 3, 4]) {
    const svg = new Node('svg');
    D.renderFloorSplit(svg, { lang: 'ja', floors: n });
    const bands = svg.all().filter(x => x.attrs['data-part'] === 'split-band');
    assert.deepEqual(bands.map(b => [b.attrs['data-band'], b.attrs['data-from'], b.attrs['data-to']]), [['floor', '1', String(n)], ['room', String(n + 1), '5']]);
    const split = C.floorSplit(n);
    assert.equal(svg.all().filter(x => x.attrs['data-part'] === 'split-room').length, split.floors * split.rooms);
    assert.match(svg.all().find(x => x.attrs['data-part'] === 'split-floors').textContent, new RegExp('[＝：]' + split.floors + '通り（' + n + 'か所）'));
    assert.match(svg.all().find(x => x.attrs['data-part'] === 'split-rooms').textContent, new RegExp('[＝：]' + split.rooms + '通り（' + (5 - n) + 'か所）'));
    assert.equal(svg.all().filter(x => x.attrs['data-used'] === 'true').length, n === C.FLOOR_POSITIONS ? 6 : 0);
    assert.deepEqual(svg.all().filter(x => x.attrs['data-part'] === 'split-digit').map(x => Number(x.textContent)), C.keyById('101').cuts);
  }
  // The example in step 2: a room key using 3 at pin 1 would open 101 too.
  assert.ok(C.opens([3, 1, 1, 1, 5], '101'));
  assert.ok(C.lockCuts('101').every(set => set.includes(3)));
});

// The pictures of pins in "Keys and doors" and "Count the keys" are drawn by
// the side view of "Open with a key", as a still picture with marks at the breaks.
const picture = (opts) => { const svg = new Node('svg'); D.renderSide(svg, Object.assign({ lang: 'ja', lock: '101', cuts: C.GMK, insertion: 0, angle: 0, selected: 2, crop: true, static: true, splitMarks: true, markSelected: false }, opts)); return svg; };
const marksOf = svg => svg.all().filter(n => n.attrs['data-part'] === 'split-mark');
const namesOf = svg => svg.all().filter(n => n.attrs['data-part'] === 'split-name');

test('Pin pictures use the side view of "Open with a key", with nothing to press', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  assert.match(app, /function pinPicture\(id, opts\) \{[\s\S]*?D\.renderSide\(/);
  for (const id of ['pins101', 'pins-second', 'three-figure', 'gap-figure']) assert.match(app, new RegExp("pinPicture\\('" + id + "'"));
  assert.match(app, /pinPicture\(id \+ '-fig'/);
  assert.doesNotMatch(app + fs.readFileSync(path.join(__dirname, '..', 'diagrams.js'), 'utf8'), /renderLockPins/);
  // The learning cards draw their pins the same way.
  assert.doesNotMatch(app, /D\.renderStacks/);
  assert.match(app, /if \(kind === 'stacks'\) pinPicture\(/);
  const svg = picture({});
  assert.ok(svg.all().some(n => n.attrs['data-part'] === 'housing-side') && svg.all().some(n => n.attrs['data-part'] === 'plug-side'));
  // With the key out, no piece of a key shows; with the key in, the same blade as in the side view.
  assert.ok(!svg.all().some(n => n.attrs['data-part'] === 'key-blade'));
  assert.ok(picture({ cuts: C.parseCuts('33115'), insertion: 1 }).all().some(n => n.attrs['data-part'] === 'key-blade'));
  assert.ok(!svg.all().some(n => n.attrs.role === 'button' || n.attrs.tabindex !== undefined || n.attrs.role === 'slider'));
});

test('Pin pictures: a short line at every break and no number badges; "upper" and "lower" on pin 1 only', () => {
  for (const lock of ['101', '201', 'entrance']) for (const [cuts, insertion] of [[C.GMK, 0], [C.parseCuts('33115'), 1]]) {
    const svg = picture({ lock, cuts, insertion });
    const sets = C.lockCuts(lock);
    // One mark for each break: a pin lined up by n cut heights has n breaks.
    for (let i = 0; i < 5; i += 1) assert.equal(marksOf(svg).filter(m => m.attrs['data-pin'] === String(i + 1)).length, sets[i].length, lock + ' pin ' + (i + 1));
    assert.ok(!svg.all().some(n => n.attrs['data-part'] === 'break-tag'));
    const names = namesOf(svg).map(n => n.textContent);
    assert.deepEqual(names, sets[0].length === 2 ? ['上', '下'] : [], lock);
  }
  assert.deepEqual(namesOf(picture({ lang: 'en' })).map(n => n.textContent), ['U', 'L']);
  // "Upper" sits above the upper mark and "lower" below the lower mark of pin 1, clear of pin 2.
  for (const labelScale of [1, 0.55]) {
    const svg = picture({ labelScale });
    const [lower, upper] = marksOf(svg).filter(m => m.attrs['data-pin'] === '1').map(m => Number(m.attrs.y1));
    const [up, low] = namesOf(svg);
    assert.ok(upper < lower);
    assert.ok(Number(up.attrs.y) < Number(low.attrs.y) - Number(low.attrs['font-size']), 'upper stays above lower');
    const chambers = svg.all().filter(n => n.attrs['data-part'] === 'pins-chamber').map(r => Number(r.attrs.x)).sort((a, b) => a - b);
    assert.ok(Number(up.attrs.x) + Number(up.attrs['font-size']) <= chambers[1], 'clear of pin 2');
  }
  // No picture in the app asks for badges any more.
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  assert.doesNotMatch(app + fs.readFileSync(path.join(__dirname, '..', 'diagrams.js'), 'utf8'), /badges|break-tag|丸の数字/);
});
test('Pin pictures: the names "upper", "lower", "housing", and "plug" touch neither the shear line, the pins, nor the marks', () => {
  // The box of a glyph reaches about 1.1 times its font size above the baseline and 0.45 below.
  const textBox = (n, ascii) => { const s = Number(n.attrs['font-size']), x = Number(n.attrs.x), y = Number(n.attrs.y); return [x, y - 1.1 * s, x + [...n.textContent].length * s * (ascii ? 0.56 : 1), y + 0.45 * s]; };
  const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const pairSets = [[[1, 3], [3]].concat(C.lockCuts('101').slice(2)), [[1, 3], [2, 3]].concat(C.lockCuts('101').slice(2))];
  for (const lang of ['ja', 'en']) for (const labelScale of [1, 0.55]) {
    const cases = [];
    for (const lock of ['101', '102', '103', '201', '202', '203', 'entrance']) for (const [cuts, insertion] of [[C.GMK, 0], [C.parseCuts('33115'), 1], [C.parseCuts('11115'), 1], [C.parseCuts('55511'), 1], [C.GMK, 1]]) cases.push({ lock, cuts, insertion });
    for (const sets of pairSets) for (const [cuts, insertion] of [[[3, 3, 1, 1, 5], 1], [[1, 2, 1, 1, 5], 1], [C.GMK, 0]]) cases.push({ sets, cuts, insertion });
    // Pins lifted by hand, pin 1 at every half step and at each cut height (lined up).
    for (const lock of ['101', '201', 'entrance']) for (let v = 0; v <= 5; v += 0.5) cases.push({ lock, cuts: C.GMK, insertion: 0, lifts: [v, 0, 0, 0, 0] });
    for (const sets of pairSets) for (let v = 0; v <= 5; v += 0.5) cases.push({ sets, cuts: C.GMK, insertion: 0, lifts: [v, v, 0, 0, 0] });
    for (const c of cases) {
      const svg = picture(Object.assign({ lang, labelScale }, c));
      const shearLine = svg.all().find(n => n.attrs['data-part'] === 'shear-line-guide');
      const sy = Number(shearLine.attrs.y1), shear = [-110, sy - 1, 918, sy + 1];
      const names = [...namesOf(svg), ...svg.all().filter(n => ['housing-label', 'plug-label'].includes(n.attrs['data-part']))];
      const boxes = names.map(n => textBox(n, lang === 'en'));
      const marks = marksOf(svg).map(m => [Number(m.attrs.x1), Number(m.attrs.y1) - 1.25, Number(m.attrs.x2), Number(m.attrs.y1) + 1.25]);
      const chambers = svg.all().filter(n => n.attrs['data-part'] === 'pins-chamber').map(r => [Number(r.attrs.x), Number(r.attrs.y), Number(r.attrs.x) + Number(r.attrs.width), Number(r.attrs.y) + Number(r.attrs.height)]);
      const where = lang + ' ' + labelScale + ' ' + JSON.stringify(c.lock || c.sets[1]) + ' ' + c.cuts.join('') + ' ' + c.insertion + ' ' + (c.lifts || '');
      // The names move with their marks: each stays near the mark it names.
      for (const nm of namesOf(svg)) {
        const s = Number(nm.attrs['font-size']), mid = Number(nm.attrs.y) - 0.33 * s, markY = Number(nm.attrs['data-mark-y']);
        assert.ok(marksOf(svg).some(m => m.attrs['data-pin'] === '1' && Math.abs(Number(m.attrs.y1) - markY) < 0.01), where + ' mark of ' + nm.textContent);
        assert.ok(Math.abs(mid - markY) <= 2.2 * s, where + ' ' + nm.textContent + ' far from its mark');
      }
      boxes.forEach((b, i) => {
        assert.ok(!hit(b, shear), where + ' ' + names[i].textContent + ' on the shear line');
        marks.forEach(m => assert.ok(!hit(b, m), where + ' ' + names[i].textContent + ' on a mark'));
        chambers.forEach(ch => assert.ok(!hit(b, ch), where + ' ' + names[i].textContent + ' on a pin'));
        boxes.forEach((o, j) => { if (j > i) assert.ok(!hit(b, o), where + ' names ' + i + '/' + j); });
      });
      // The rim behind "upper" and "lower" is drawn under the letters.
      for (const n of namesOf(svg)) assert.equal(n.attrs['paint-order'], 'stroke');
    }
  }
});
test('Step 3 of "Keys and doors" goes from the pins (the lock) to the keys, with a table of the cut heights from the core', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const order = ['101の錠前は、どのピンにもマスターピンがあり、切れ目が2つ（マスターピンの上と下）あります。', "svgEl('pins101'", 'そのため、ピンごとに、合う鍵山の高さが2つあります。', "id: 'cuts101'", "id: 'cuts101-why'", "id: 'step3-count'", "btn('try-unintended'"];
  const at = order.map(t => app.indexOf(t));
  at.forEach((p, i) => assert.ok(p > 0 && (i === 0 || p > at[i - 1]), order[i]));
  assert.match(app, /'上の切れ目を\|シアラインに\|そろえる\|鍵山の高さ'/);
  assert.match(app, /'下の切れ目を\|そろえる\|鍵山の高さ'/);
  assert.match(app, /h\('td', \{ id: 'cuts101-up-' \+ i \}, String\(set\[0\]\)\), h\('td', \{ id: 'cuts101-low-' \+ i \}, String\(set\[set\.length - 1\]\)\)/);
  assert.match(app, /3は支配人の鍵の鍵山の高さです。もう1つは/);
  assert.match(app, /通りの鍵山の高さの鍵で開きます。101を開けられる配った鍵は/);
  assert.match(app, /'を\|開けられる\|鍵山の高さ'/);
  // The table from the core: the upper break lines up with the lower cut height, the lower break with the higher.
  assert.deepEqual(C.lockCuts('101').map(s => [s[0], s[s.length - 1]]), [[1, 3], [1, 3], [1, 3], [1, 3], [3, 5]]);
  const lined = svg => svg.all().filter(n => n.attrs['data-part'] === 'aligned-break').length;
  assert.equal(lined(picture({ cuts: C.parseCuts('33115'), insertion: 1 })), 5);
  assert.equal(lined(picture({ lock: '201', cuts: C.parseCuts('33115'), insertion: 1 })), 5);
  // The same idea in step 5 of the count tab: the counts per pin in words.
  assert.match(app, /U\('どのピンも2通り：2×2×2×2×2'/);
  assert.match(app, /U\('どのピンも3通り：3×3×3×3×3'/);
  // "All five" means the breaks of the five pins at the shear line.
  for (const name of ['app.js', 'content.js', 'README.md']) assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '..', name), 'utf8'), /5組とも/);
  assert.match(app, /5本とも、切れ目がシアラインにそろいました/);
});
test('Words: the key side is the height of a cut (鍵山の高さ); the lock side is breaks and pins', () => {
  for (const name of ['app.js', 'content.js', 'diagrams.js', 'README.md', 'CLAUDE.md']) assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '..', name), 'utf8'), /刻み/, name);
  const content = fs.readFileSync(path.join(__dirname, '..', 'content.js'), 'utf8');
  assert.match(content, /ピンが乗る所を「鍵山（かぎやま）」と呼/);
  // The lock side is never called a cut.
  for (const name of ['app.js', 'content.js']) assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '..', name), 'utf8'), /錠前の鍵山|切れ目の鍵山|ピンの鍵山/);
});
test('Learning cards: no outer frame around the pictures and tables; the caption sits above the table without a frame', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'style.css'), 'utf8');
  assert.match(app, /h\('div', \{ class: 'table-scroll card-table-wrap' \}, h\('table', \{ class: 'card-table' \}, t\[0\] \? h\('caption'/);
  assert.match(css, /\.theory-card \.card-figure\{border:0;border-radius:0;padding:0;background:transparent\}/);
  // No table in the tool has an outer frame: only the rules of the table.
  assert.match(css, /\.table-scroll\{[^}]*border:0\}/);
  assert.doesNotMatch(css, /\.table-scroll\{[^}]*border:1px/);
  assert.doesNotMatch(css, /\.(table-scroll|card-table-wrap|key-table|cuts-table|card-table)\{[^}]*border-radius:[1-9]/);
  assert.match(css, /\.card-table caption\{[^}]*font-size:\.75rem[^}]*padding:0 0 \.4rem/);
  // The rules of the table stay.
  assert.match(css, /\.card-table th,\.card-table td\{border:1px solid var\(--border\)[^}]*word-break:keep-all;overflow-wrap:normal\}/);
  // Long Japanese cells have break points, so a word is never cut in two.
  const T = (globalThis.MasterContent = undefined, require('../content.js'));
  for (const card of T.cards('ja')) if (card.table) for (const cell of [card.table[0], ...card.table[1], ...card.table[2].flat()]) {
    const plain = cell.replace(/\|/g, '');
    // A single word, such as the name of a lock, is kept whole.
    if (['\u30c7\u30a3\u30b9\u30af\u30c7\u30a3\u30c6\u30a4\u30ca\u30fc\u9320'].includes(plain)) continue;
    if (/[\u3040-\u30ff\u4e00-\u9fff]/.test(plain) && plain.length > 10 && !/[、。・（\s]/.test(plain)) assert.ok(cell.includes('|'), card.number + ': ' + plain);
  }
  assert.ok(T.cards('ja')[7].table[2][1][0] === '意図しない|クロスキーイング');
});
test('After an answer, right, wrong, and "just show me" look different: ○ or × and the kind of box, not only the color', () => {
  const app = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
  const css = fs.readFileSync(path.join(__dirname, '..', 'style.css'), 'utf8');
  for (const id of ['step2-result', 'step4-result']) {
    assert.match(app, new RegExp("\\$\\('" + id + "'\\)\\.dataset\\.mark = state\\.answer4? === 'skip' \\? 'skip' : right \\? 'right' : 'wrong'"));
    assert.match(app, new RegExp("\\$\\('" + id + "'\\)\\.dataset\\.mark = 'none'"));
  }
  assert.match(app, /U\('○ 正解：' \+ n \+ 'つ'/);
  assert.match(app, /U\('× ちがいます。正解は' \+ n \+ 'つです'/);
  assert.match(app, /U\('答え：' \+ n \+ 'つ'/);
  assert.match(app, /h\('b', \{ class: 'result-head' \}, U\('× ちがいます。', '× Not quite\. '\)\)/);
  assert.match(app, /h\('b', \{ class: 'result-head' \}, U\('○ 正解です。', '○ Correct\. '\)\)/);
  assert.match(css, /\.step-result\[data-mark=wrong\],\.quiz-wrong\{border-left:4px solid var\(--warn\);background:var\(--wrong-soft\)/);
  assert.match(css, /\.step-result\[data-mark=wrong\] \.result-head,\.quiz-wrong \.result-head\{color:var\(--warn\)\}/);
  assert.match(css, /@media\(forced-colors:active\)\{\.step-result\[data-mark=wrong\],\.quiz-wrong\{border-left-style:dashed\}\}/);
  // Still one announcement: no hidden copy of the result.
  assert.doesNotMatch(app, /quiz-feedback/);
});
test('The frame of the current key in the bars keeps room around the bars, the words, and the numbers', () => {
  for (const lang of ['ja', 'en']) for (const current of ['101', 'mk1', 'gmk']) {
    const svg = new Node('svg');
    const rows = ['101', 'mk1', 'gmk'].map(id => ({ name: id === 'gmk' ? (lang === 'ja' ? '支配人の鍵' : 'Manager’s key') : id === 'mk1' ? (lang === 'ja' ? '清掃係の鍵' : 'Cleaner’s key') : (lang === 'ja' ? '客の鍵' : 'Guest’s key'), locks: C.lostKey(id).locks.length, keys: C.lostKey(id).reissue.length, current: id === current }));
    D.renderLostBars(svg, { lang, anyCurrent: true, rows });
    const group = svg.all().find(n => n.attrs['data-current'] === 'true');
    const fr = group.childNodes.find(n => n.attrs['data-part'] === 'bars-frame').attrs;
    const inner = [Number(fr.x) + 2, Number(fr.y) + 2, Number(fr.x) + Number(fr.width) - 2, Number(fr.y) + Number(fr.height) - 2];
    for (const c of group.childNodes.filter(n => n.attrs['data-part'] === 'bars-content')) {
      let box;
      if (c.tag === 'rect') box = [Number(c.attrs.x), Number(c.attrs.y), Number(c.attrs.x) + Number(c.attrs.width), Number(c.attrs.y) + Number(c.attrs.height)];
      else { const s = Number(c.attrs['font-size']), w = [...c.textContent].reduce((sum, ch) => sum + (/[\x00-\x7f]/.test(ch) ? 0.62 : 1) * s, 0); box = [Number(c.attrs.x), Number(c.attrs.y) - s, Number(c.attrs.x) + w, Number(c.attrs.y) + s * 0.25]; }
      assert.ok(box[0] - inner[0] >= 6 && box[1] - inner[1] >= 6 && inner[2] - box[2] >= 6 && inner[3] - box[3] >= 6, lang + ' ' + current + ' ' + (c.textContent || c.tag) + ' ' + box.join(','));
    }
  }
});

test('Wording: master pins add breaks to the lock; they do not make cuts', () => {
  const files = ['app.js', 'content.js', 'README.md', 'README.en.md'].map(n => fs.readFileSync(path.join(__dirname, '..', n), 'utf8')).join('\n');
  assert.doesNotMatch(files, /刻みができ|刻みが生まれ|開けてしまう刻みが増え/);
  assert.match(files, /錠前は配った鍵のほかに、鍵山の高さが違う鍵でも開くようになります/);
});