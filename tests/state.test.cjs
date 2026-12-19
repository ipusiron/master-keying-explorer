'use strict';
// The whole page run in a small stand-in for a browser (fake-dom.cjs): what the
// page shows after clicks, keys, and pointer moves.
const test = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('./fake-dom.cjs');

const JA = /[぀-ヿ一-鿿]/;
const pinTarget = (p, id, i) => p.$(id).querySelector('[data-lift-pin="' + i + '"]');
// Keys go to the pin that has the focus (the picture is drawn afresh after each key).
const pinKeys = (p, id, i, keys) => { pinTarget(p, id, i).focus(); keys.forEach(k => p.key(p.doc.activeElement, k)); };

test('Switching the language follows into ?lang= in the address, so a reload keeps it', () => {
  const p = load({ search: '?lang=en' });
  assert.equal(p.doc.documentElement.lang, 'en');
  p.$('language').click();
  assert.equal(p.doc.documentElement.lang, 'ja');
  assert.equal(p.location.search, '?lang=ja');
  const again = load({ search: p.location.search, storage: Object.fromEntries(p.storage) });
  assert.equal(again.doc.documentElement.lang, 'ja');
  // No ?lang= in the address: none is added.
  const plain = load();
  plain.$('language').click();
  assert.equal(plain.location.search, '');
});

test('A pin let go at the shear line is told in the language now shown', () => {
  const p = load({ search: '?lang=ja' });
  p.$('tab-count').click();
  // Pin 1 of the two-pin picture: back to rest, up to cut 1 (its upper break), let go.
  pinKeys(p, 'three-figure', 0, ['Home', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter']);
  p.step(1000);
  assert.match(p.$('three-figure-lift-line').textContent, /離したので/);
  p.$('language').click();
  const line = p.$('three-figure-lift-line').textContent;
  assert.match(line, /let go with the upper break at the shear line/);
  assert.doesNotMatch(line, JA);
});

test('The note "the key in the lock is still ..." goes away when the key changes', () => {
  // Less motion: the key goes in at once.
  const p = load({ search: '?lang=en', media: { '(prefers-reduced-motion: reduce)': true } });
  p.$('key-room').click(); p.step(0);
  p.fire(p.$('building').querySelector('[data-door="102"]'), 'click'); p.step(0);
  assert.match(p.$('key-result').textContent, /still the room 101 key/);
  // A cut changed by hand.
  const cut = p.$('cut-4'); cut.value = '1'; p.fire(cut, 'change');
  assert.doesNotMatch(p.$('key-result').textContent, /still the/);
  // A key chosen in "Keys and doors", then back to the key tab.
  p.$('key-room').click(); p.step(0);
  p.fire(p.$('building').querySelector('[data-door="103"]'), 'click'); p.step(0);
  assert.match(p.$('key-result').textContent, /still the room 102 key/);
  p.$('tab-doors').click(); p.$('step1-gmk').click(); p.$('tab-key').click();
  assert.doesNotMatch(p.$('key-result').textContent, /still the/);
});

test('A pin that is falling still falls back to rest when another pin is taken hold of', () => {
  const p = load({ search: '?lang=en' });
  p.$('tab-count').click();
  // Pin 1 lifted to 2 (no break there) and let go: it starts to fall.
  pinKeys(p, 'three-figure', 0, ['Home', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp']);
  assert.equal(pinTarget(p, 'three-figure', 0).getAttribute('aria-valuenow'), '2');
  p.key(p.doc.activeElement, 'Enter');
  p.step(32);
  // Pin 2 taken hold of before pin 1 reaches the bottom.
  const at = { pointerId: 5, pointerType: 'mouse', button: 0, clientX: 0, clientY: 0 };
  p.fire(pinTarget(p, 'three-figure', 1), 'pointerdown', at);
  p.step(1000);
  assert.equal(pinTarget(p, 'three-figure', 0).getAttribute('aria-valuenow'), '-2');
  p.fire(p.$('three-figure'), 'pointerup', at);
  // Taking hold of the falling pin itself still stops it where it is.
  pinKeys(p, 'three-figure', 0, ['ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp', 'Enter']);
  p.step(32);
  p.fire(pinTarget(p, 'three-figure', 0), 'pointerdown', at);
  p.step(1000);
  assert.notEqual(pinTarget(p, 'three-figure', 0).getAttribute('aria-valuenow'), '-2');
});

test('Pictures drawn once (card 01 in "Learn") are drawn again when the width crosses 600px', () => {
  const p = load({ search: '?lang=en' });
  const radius = () => p.$('card-fig-01').querySelector('[data-part="pin-number"]').getAttribute('r');
  assert.equal(radius(), '17');
  p.setMedia('(min-width: 600px)', true);
  assert.equal(Number(radius()), 17 * 0.55);
});

test('Escape while dragging the key puts it back and ends the drag', () => {
  const p = load({ search: '?lang=en' });
  const side = p.$('side');
  const at = x => ({ pointerId: 3, pointerType: 'mouse', button: 0, clientX: x, clientY: 0 });
  p.fire(side.querySelector('[data-key-drag]'), 'pointerdown', at(500));
  assert.ok(side.classList.contains('is-dragging'));
  p.fire(side, 'pointermove', at(100));
  assert.equal(p.$('insertion').value, '0');
  p.win.dispatchEvent(new p.context.Event('keydown', { key: 'Escape' }));
  assert.equal(side.classList.contains('is-dragging'), false);
  assert.equal(side.hasPointerCapture(3), false);
  assert.equal(p.$('insertion').value, '1000');
});

test('The table of cells holds its grids in a group, not a grid inside a grid', () => {
  const p = load({ search: '?lang=en' });
  const map = p.$('key-map');
  assert.equal(map.getAttribute('role'), 'group');
  assert.ok(map.getAttribute('aria-label'));
  const grids = map.querySelectorAll('[role="grid"]');
  assert.equal(grids.length, 3);
  for (const g of grids) assert.equal(g.parentNode.closest('[role="grid"]'), null);
});

test('Rebuilding the page (language, theme) adds no more page-wide listeners', () => {
  const p = load({ search: '?lang=en' });
  const count = () => [p.doc.listenerCount('pointerdown'), p.doc.listenerCount('keydown'), p.win.listenerCount('scroll')];
  const before = count();
  p.$('language').click(); p.$('theme').click(); p.$('language').click();
  assert.deepEqual(count(), before);
  // The bubble still closes on a press outside the table.
  p.$('tab-doors').click();
  assert.equal(p.$('map-tip').getAttribute('data-show'), 'false');
});
