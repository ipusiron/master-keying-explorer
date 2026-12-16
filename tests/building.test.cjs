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
  assert.equal(widths[2][1], 250);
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
  assert.deepEqual(titles, ['1:鍵違いとは', '2:支配人の鍵を設ける', '3:薄すぎるマスターピンを避ける', '4:階と部屋に分ける', '5:1つの錠前が開く刻みの数']);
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
test('Pin pictures: the tags at the breaks are the cuts of each lock in the core, and with a key the lined-up tags are its cuts', () => {
  for (const lock of ['101', '201', 'entrance']) {
    const svg = new Node('svg');
    D.renderLockPins(svg, { lang: 'ja', lock, counts: lock === 'entrance' });
    const tags = svg.all().filter(n => n.attrs['data-part'] === 'break-tag');
    const sets = C.lockCuts(lock);
    for (let i = 0; i < 5; i += 1) assert.deepEqual(tags.filter(t => t.attrs['data-pin'] === String(i + 1)).map(t => Number(t.attrs['data-cut'])).sort(), sets[i], lock + ' pin ' + (i + 1));
    if (lock === 'entrance') assert.deepEqual(svg.all().filter(n => n.attrs['data-part'] === 'pins-count').map(n => n.textContent), sets.map(s => s.length + '通り'));
  }
  // 33115 in 101 and in 201: every pin has exactly one lined-up tag, and it is the key's cut.
  for (const lock of ['101', '201']) {
    const svg = new Node('svg');
    D.renderLockPins(svg, { lang: 'en', lock, cuts: C.parseCuts('33115') });
    const lined = svg.all().filter(n => n.attrs['data-part'] === 'break-tag' && n.attrs['data-lined'] === 'true');
    assert.deepEqual(lined.map(t => Number(t.attrs['data-cut'])), [3, 3, 1, 1, 5]);
  }
  // Tags of the building key's cut and of the other cuts have different colors.
  const svg = new Node('svg');
  D.renderLockPins(svg, { lang: 'ja', lock: '101' });
  const color = Object.fromEntries(svg.all().filter(n => n.attrs['data-part'] === 'break-tag').map(t => [t.attrs['data-cut'], t.childNodes[0].attrs.fill]));
  assert.notEqual(color['3'], color['1']);
  assert.equal(color['1'], color['5']);
});

test('Count tab pictures: the floor and room bands follow the split, the numbers are the core’s, and a 3 in a room key opens 101', () => {
  for (const n of [1, 2, 3, 4]) {
    const svg = new Node('svg');
    D.renderFloorSplit(svg, { lang: 'ja', floors: n });
    const bands = svg.all().filter(x => x.attrs['data-part'] === 'split-band');
    assert.deepEqual(bands.map(b => [b.attrs['data-band'], b.attrs['data-from'], b.attrs['data-to']]), [['floor', '1', String(n)], ['room', String(n + 1), '5']]);
    const split = C.floorSplit(n);
    assert.equal(svg.all().filter(x => x.attrs['data-part'] === 'split-room').length, split.floors * split.rooms);
    assert.match(svg.all().find(x => x.attrs['data-part'] === 'split-floors').textContent, new RegExp('＝' + split.floors + '通り'));
    assert.match(svg.all().find(x => x.attrs['data-part'] === 'split-rooms').textContent, new RegExp('＝' + split.rooms + '通り'));
    assert.equal(svg.all().filter(x => x.attrs['data-used'] === 'true').length, n === C.FLOOR_POSITIONS ? 6 : 0);
    assert.deepEqual(svg.all().filter(x => x.attrs['data-part'] === 'split-digit').map(x => Number(x.textContent)), C.keyById('101').cuts);
  }
  // The example in step 2: a room key using 3 at pin 1 would open 101 too.
  assert.ok(C.opens([3, 1, 1, 1, 5], '101'));
  assert.ok(C.lockCuts('101').every(set => set.includes(3)));
});
test('Pin pictures: every badge stays inside the picture, and no badge touches another badge or a pin chamber', () => {
  for (const lock of ['101', '201', 'entrance']) for (const cuts of [null, C.parseCuts('33115'), C.parseCuts('55511')]) {
    const svg = new Node('svg');
    D.renderLockPins(svg, { lang: 'en', lock, cuts, counts: true });
    const [, , W, H] = svg.attrs.viewBox.split(' ').map(Number);
    const badges = svg.all().filter(n => n.attrs['data-part'] === 'break-tag').map(g => { const c = g.childNodes[0].attrs; return [Number(c.cx), Number(c.cy), Number(c.r)]; });
    const chambers = svg.all().filter(n => n.attrs['data-part'] === 'pins-chamber').map(r => [Number(r.attrs.x), Number(r.attrs.x) + Number(r.attrs.width)]);
    badges.forEach(([x, y, r], i) => {
      assert.ok(x - r >= 0 && x + r <= W && y - r >= 0 && y + r <= H, lock + ' badge ' + i + ' outside');
      badges.forEach(([x2, y2, r2], j) => { if (j > i) assert.ok(Math.hypot(x - x2, y - y2) >= r + r2, lock + ' badges ' + i + '/' + j); });
      chambers.forEach(([a, b]) => assert.ok(x + r <= a || x - r >= b, lock + ' badge ' + i + ' on a chamber'));
    });
  }
});