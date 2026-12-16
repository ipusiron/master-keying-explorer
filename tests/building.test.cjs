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
  const widths = groups.map(g => g.childNodes.filter(n => n.tag === 'rect' && n.attrs.height === '28').map(r => Number(r.attrs.width)));
  assert.ok(widths[0][0] < widths[1][0] && widths[1][0] < widths[2][0]);
  assert.equal(widths[2][1], 380);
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