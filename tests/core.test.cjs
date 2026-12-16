'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../core.js');

const cuts = text => C.parseCuts(text);

test('the keys handed out: GMK 33333, MKs 11333 and 55333, and six room keys', () => {
  assert.equal(C.cutsText(C.GMK), '33333');
  assert.deepEqual(C.FLOORS.map(f => C.cutsText(f.mk)), ['11333', '55333']);
  assert.deepEqual(C.ROOMS.map(r => r.id + ':' + C.cutsText(r.cuts)), ['101:11115', '102:11151', '103:11511', '201:55115', '202:55151', '203:55511']);
  assert.equal(C.KEYS.length, 9);
  assert.deepEqual(C.LOCKS, ['101', '102', '103', '201', '202', '203', 'entrance']);
});

test('each MK differs from the GMK only in the floor positions; each room key from its MK only in the room positions', () => {
  for (const f of C.FLOORS) {
    f.mk.forEach((v, i) => assert.ok(i < C.FLOOR_POSITIONS ? [1, 5].includes(v) : v === 3));
  }
  for (const r of C.ROOMS) {
    const mk = C.FLOORS.find(f => f.id === r.floor).mk;
    r.cuts.forEach((v, i) => assert.ok(i < C.FLOOR_POSITIONS ? v === mk[i] : [1, 5].includes(v)));
  }
});

test('room locks have two cuts per pin, the entrance three; breaks that line up are at least 2 apart', () => {
  assert.deepEqual(C.lockCuts('101').map(s => s.join('')), ['13', '13', '13', '13', '35']);
  assert.deepEqual(C.lockCuts('203').map(s => s.join('')), ['35', '35', '35', '13', '13']);
  assert.deepEqual(C.lockCuts(C.ENTRANCE).map(s => s.join('')), ['135', '135', '135', '135', '135']);
  for (const lock of C.LOCKS) assert.ok(C.masterRuleHolds(lock), lock);
});

test('one room lock opens with 2^5 = 32 keys, the entrance with 3^5 = 243', () => {
  for (const lock of C.ROOM_LOCKS) assert.equal(C.openingCount(lock), 32);
  assert.equal(C.openingCount(C.ENTRANCE), 243);
  // Counted directly over all 3,125 keys, too.
  for (const lock of C.LOCKS) assert.equal(C.allCuts().filter(k => C.opens(k, lock)).length, C.openingCount(lock), lock);
  // Of the 32, three are handed out: the room key, the floor key, the GMK.
  assert.deepEqual(C.keysOpening('101').map(k => k.id), ['gmk', 'mk1', '101']);
  assert.equal(C.keysOpening(C.ENTRANCE).length, 9);
});

test('which doors each handed-out key opens', () => {
  assert.deepEqual(C.doorsOpenedBy(C.GMK), C.LOCKS);
  assert.deepEqual(C.doorsOpenedBy(cuts('11333')), ['101', '102', '103', 'entrance']);
  assert.deepEqual(C.doorsOpenedBy(cuts('55333')), ['201', '202', '203', 'entrance']);
  assert.deepEqual(C.doorsOpenedBy(cuts('11115')), ['101', 'entrance']);
  assert.deepEqual(C.doorsOpenedBy(cuts('55511')), ['203', 'entrance']);
  assert.deepEqual(C.doorsOpenedBy(cuts('22222')), []);
});

test('an unintended key: 33115 opens 101 and 201 (and the entrance), and nobody was given it', () => {
  assert.deepEqual(C.doorsOpenedBy(cuts('33115')), ['101', '201', 'entrance']);
  assert.equal(C.keyOfCuts(cuts('33115')), null);
  const list = C.unintendedKeys();
  assert.equal(list[0], '33115');
  // 43 keys open two or more rooms; three of them (GMK and two MKs) were handed out.
  assert.equal(list.length, 40);
  for (const t of list) assert.ok(C.doorsOpenedBy(cuts(t)).filter(l => l !== 'entrance').length >= 2, t);
});

test('the 3,125 keys by the number of room doors they open: 2,992 / 90 / 33 / 6 / 3 / 1', () => {
  const c = C.census();
  assert.equal(c.total, 3125);
  assert.deepEqual(c.byRooms, { 0: 2992, 1: 90, 2: 33, 3: 6, 4: 3, 6: 1 });
  assert.equal(c.someRoom, 133);
  assert.equal(c.twoOrMore, 43);
  assert.equal(c.entrance, 243);
  // Every key that opens a room also opens the entrance.
  assert.equal(c.entranceAndRoom, 133);
  // The six room keys open one room each; the MKs three; the GMK six.
  for (const r of C.ROOMS) assert.equal(C.ROOM_LOCKS.filter(l => C.opens(r.cuts, l)).length, 1);
  for (const f of C.FLOORS) assert.equal(C.ROOM_LOCKS.filter(l => C.opens(f.mk, l)).length, 3);
});

test('the map: 9 rows by 27 columns of 1, 3, and 5; 110 open no room, 133 do; 2,882 keys with a 2 or a 4 open nothing', () => {
  const map = C.mapCells();
  assert.equal(map.length, 9);
  assert.ok(map.every(row => row.length === 27));
  const flat = map.flat();
  assert.equal(flat.filter(c => c.rooms === 0).length, 110);
  assert.equal(flat.filter(c => c.rooms > 0).length, 133);
  assert.ok(flat.every(c => c.entrance));
  assert.equal(flat.filter(c => c.key).length, 9);
  const off = C.allCuts().filter(k => k.some(v => v === 2 || v === 4));
  assert.equal(off.length, 2882);
  assert.ok(off.every(k => C.doorsOpenedBy(k).length === 0));
});

test('a lost key: the room locks to rekey (1, 3, 6) and the keys to make again (1, 4, 9); the entrance apart', () => {
  const g101 = C.lostKey('101');
  assert.deepEqual([g101.locks, g101.reissue, g101.entranceStillOpens], [['101'], ['101'], true]);
  const mk = C.lostKey('mk1');
  assert.deepEqual([mk.locks, mk.reissue, mk.entranceStillOpens], [['101', '102', '103'], ['mk1', '101', '102', '103'], true]);
  // The GMK keeps its cuts when a floor key is lost.
  assert.ok(mk.keep.includes('gmk'));
  const g = C.lostKey('gmk');
  assert.deepEqual([g.locks, g.reissue.length, g.keep, g.entranceStillOpens], [['101', '102', '103', '201', '202', '203'], 9, [], false]);
  assert.deepEqual(['101', 'mk1', 'gmk'].map(id => [C.lostKey(id).locks.length, C.lostKey(id).reissue.length]), [[1, 1], [3, 4], [6, 9]]);
  // The entrance is never counted: any key handed out still opens it.
  for (const k of C.KEYS) assert.ok(!C.lostKey(k.id).locks.includes('entrance') && C.opens(k.cuts, 'entrance'));
  assert.throws(() => C.lostKey('nope'), RangeError);
});

test('counting: 5^5 = 3,125, 4^5 = 1,024, 2^5 = 32; floor positions trade floors for rooms, 32 in all', () => {
  assert.deepEqual(C.COUNT_STEPS.map(s => C.countFor(s.perPin)), [3125, 1024, 32]);
  assert.deepEqual([1, 2, 3, 4].map(n => C.floorSplit(n)), [
    { floors: 2, rooms: 16, total: 32 }, { floors: 4, rooms: 8, total: 32 }, { floors: 8, rooms: 4, total: 32 }, { floors: 16, rooms: 2, total: 32 }
  ]);
  assert.throws(() => C.floorSplit(5), RangeError);
});

test('in the lock, each pin stack has one break at the shear line exactly when the cut is one of its cuts', () => {
  const m = C.sample('101', cuts('11333'), 1);
  assert.equal(m.canTurn, true);
  assert.deepEqual(m.pins.map(p => C.breakNames(p)).map(b => b.below + '/' + b.above), ['master1/driver', 'master1/driver', 'key/master1', 'key/master1', 'master1/driver']);
  const e = C.sample('entrance', cuts('13513'), 1);
  assert.deepEqual(e.pins.map(p => C.breakNames(p)).map(b => b.below + '/' + b.above), ['master2/driver', 'master1/master2', 'key/master1', 'master2/driver', 'master1/master2']);
  const wrong = C.sample('101', cuts('55333'), 1);
  assert.deepEqual(wrong.pins.map(p => p.aligned), [false, false, true, true, true]);
  assert.equal(wrong.canTurn, false);
  // Part of the way in, the plug does not turn even when the pins happen to line up.
  assert.equal(C.sample('101', cuts('11333'), 0.5).canTurn, false);
  // Lengths: key pin 10 - highest cut, master pin = gap between cuts, driver pin 6.
  const s = C.stack([1, 3], 3);
  assert.deepEqual(s.parts.map(p => [p.kind, p.top - p.bottom]), [['key', 7], ['master', 2], ['driver', 6]]);
});

test('every key in every lock, all the way in: it turns exactly when the lock opens', () => {
  for (const lock of C.LOCKS) for (const k of C.allCuts()) assert.equal(C.sample(lock, k, 1).canTurn, C.opens(k, lock));
});

test('the blade: V-shaped cuts with flat bottoms at the cut heights, and peaks no higher than the blade', () => {
  for (const k of [cuts('11333'), cuts('15151'), cuts('55555'), cuts('11111')]) {
    const p = C.profile(k);
    C.POSITIONS.forEach((x, i) => {
      assert.equal(C.heightOnProfile(p, x - C.CUT_FLAT), k[i]);
      assert.equal(C.heightOnProfile(p, x + C.CUT_FLAT), k[i]);
    });
    assert.ok(p.every(pt => pt.y <= C.BLADE_TOP + 1e-9));
    for (let i = 1; i < p.length; i += 1) assert.ok(p[i].x >= p[i - 1].x, 'x goes forward');
    assert.equal(p[p.length - 1].x, C.TIP);
  }
  // Between cut 1 and cut 5 the peak is where both 45-degree sides meet.
  const p = C.profile(cuts('11333'));
  assert.ok(p.some(pt => pt.x > 26 && pt.x < 46 && pt.y > 1 && pt.y < C.BLADE_TOP));
});

test('inputs are checked, and no randomness is used', () => {
  assert.throws(() => C.validateCuts([1, 2, 3]), TypeError);
  assert.throws(() => C.validateCuts([0, 1, 1, 1, 1]), RangeError);
  assert.throws(() => C.opens(cuts('11111'), '301'), RangeError);
  assert.throws(() => C.sample('101', cuts('11111'), 2), RangeError);
  assert.doesNotMatch(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'core.js'), 'utf8'), /Math\.random/);
});
