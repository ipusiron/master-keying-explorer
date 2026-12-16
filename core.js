(function (root, factory) {
  'use strict';

  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MasterCore = api;
}(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  // A fictional, unitless teaching model of a small hotel with a master key
  // system. These are not the cut depths of any real lock or key system.
  //
  // Five pins, each cut from 1 (shallow, low) to 5 (high).
  // The grand master key (GMK) is 33333. Positions 1 and 2 tell the floor,
  // positions 3 to 5 tell the room. A floor's master key (MK) changes only the
  // floor positions (to 1 or 5); a room's key (change key) keeps the floor
  // positions of its MK and changes only the room positions (to 1 or 5).
  const PINS = 5;
  const MIN_CUT = 1;
  const MAX_CUT = 5;
  const GMK = Object.freeze([3, 3, 3, 3, 3]);
  const FLOOR_POSITIONS = 2;

  const freeze = cuts => Object.freeze(cuts.slice());
  const FLOORS = Object.freeze([
    Object.freeze({ id: '1', mk: freeze([1, 1, 3, 3, 3]) }),
    Object.freeze({ id: '2', mk: freeze([5, 5, 3, 3, 3]) })
  ]);
  const ROOMS = Object.freeze([
    Object.freeze({ id: '101', floor: '1', cuts: freeze([1, 1, 1, 1, 5]) }),
    Object.freeze({ id: '102', floor: '1', cuts: freeze([1, 1, 1, 5, 1]) }),
    Object.freeze({ id: '103', floor: '1', cuts: freeze([1, 1, 5, 1, 1]) }),
    Object.freeze({ id: '201', floor: '2', cuts: freeze([5, 5, 1, 1, 5]) }),
    Object.freeze({ id: '202', floor: '2', cuts: freeze([5, 5, 1, 5, 1]) }),
    Object.freeze({ id: '203', floor: '2', cuts: freeze([5, 5, 5, 1, 1]) })
  ]);
  const ENTRANCE = 'entrance';

  // The nine keys handed out: the GMK, two MKs, and six change keys.
  const KEYS = Object.freeze([
    Object.freeze({ id: 'gmk', kind: 'gmk', cuts: GMK }),
    ...FLOORS.map(f => Object.freeze({ id: 'mk' + f.id, kind: 'mk', floor: f.id, cuts: f.mk })),
    ...ROOMS.map(r => Object.freeze({ id: r.id, kind: 'change', floor: r.floor, room: r.id, cuts: r.cuts }))
  ]);
  const LOCKS = Object.freeze([...ROOMS.map(r => r.id), ENTRANCE]);
  const ROOM_LOCKS = Object.freeze(ROOMS.map(r => r.id));

  function validateCuts(cuts) {
    if (!Array.isArray(cuts) || cuts.length !== PINS) throw new TypeError('A key must be an array of five cuts.');
    for (const c of cuts) {
      if (!Number.isInteger(c) || c < MIN_CUT || c > MAX_CUT) throw new RangeError('Each cut must be an integer from 1 to 5.');
    }
    return cuts.slice();
  }
  function validateLock(lock) {
    if (!LOCKS.includes(lock)) throw new RangeError('Unknown lock: ' + lock);
    return lock;
  }
  const cutsText = cuts => validateCuts(cuts).join('');
  const parseCuts = text => validateCuts(String(text).split('').map(Number));
  const sameCuts = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const keyById = id => KEYS.find(k => k.id === id) || null;
  const keyOfCuts = cuts => KEYS.find(k => sameCuts(k.cuts, cuts)) || null;
  const roomById = id => ROOMS.find(r => r.id === id) || null;

  // The keys that are meant to open a lock: for a room, the GMK, the MK of
  // its floor, and its own key; the shared entrance is opened by all nine
  // keys (a reverse master: every key opens it).
  function intendedKeys(lock) {
    validateLock(lock);
    if (lock === ENTRANCE) return KEYS.slice();
    const room = roomById(lock);
    return KEYS.filter(k => k.kind === 'gmk' || (k.kind === 'mk' && k.floor === room.floor) || k.room === lock);
  }

  // The cuts that line up a break with the shear line, pin by pin, from the
  // lowest to the highest. Each is a cut of a key meant for this lock.
  function lockCuts(lock) {
    const keys = intendedKeys(lock);
    return Array.from({ length: PINS }, (_, i) => Array.from(new Set(keys.map(k => k.cuts[i]))).sort((a, b) => a - b));
  }

  // Two breaks that can line up in one pin must be at least 2 apart: a
  // master pin 1 high would be very thin: it could slip into the gap between
  // the plug and the housing, and keys that differ a little would open the lock.
  const MIN_MASTER = 2;
  function masterRuleHolds(lock) {
    return lockCuts(lock).every(cuts => cuts.every((c, j) => j === 0 || c - cuts[j - 1] >= MIN_MASTER));
  }

  function opens(cuts, lock) {
    validateCuts(cuts);
    return lockCuts(lock).every((set, i) => set.includes(cuts[i]));
  }
  function doorsOpenedBy(cuts) {
    validateCuts(cuts);
    return LOCKS.filter(lock => opens(cuts, lock));
  }
  function keysOpening(lock) {
    return KEYS.filter(k => opens(k.cuts, lock));
  }
  // How many of the 3,125 keys open this lock: the number of cuts that line
  // up, multiplied over the five pins (2^5 = 32 for a room, 3^5 = 243 for the
  // entrance).
  function openingCount(lock) {
    return lockCuts(lock).reduce((n, set) => n * set.length, 1);
  }

  // Every key the model can cut, in order: 11111, 11112, ..., 55555.
  function allCuts() {
    const out = [];
    const total = Math.pow(MAX_CUT - MIN_CUT + 1, PINS);
    for (let n = 0; n < total; n += 1) {
      const cuts = [];
      let rest = n;
      for (let i = 0; i < PINS; i += 1) { cuts.unshift(rest % 5 + MIN_CUT); rest = Math.floor(rest / 5); }
      out.push(cuts);
    }
    return out;
  }

  // How the 3,125 keys split by the number of room doors they open, and how
  // many open the entrance.
  function census() {
    const byRooms = {};
    let entrance = 0, entranceAndRoom = 0, someRoom = 0, twoOrMore = 0;
    for (const cuts of allCuts()) {
      const rooms = ROOM_LOCKS.filter(lock => opens(cuts, lock)).length;
      byRooms[rooms] = (byRooms[rooms] || 0) + 1;
      if (rooms > 0) someRoom += 1;
      if (rooms > 1) twoOrMore += 1;
      if (opens(cuts, ENTRANCE)) { entrance += 1; if (rooms > 0) entranceAndRoom += 1; }
    }
    return { total: Math.pow(5, PINS), byRooms, someRoom, twoOrMore, entrance, entranceAndRoom };
  }

  // The map of keys made only of the cuts 1, 3, and 5: 9 rows (pins 1 and 2)
  // by 27 columns (pins 3 to 5), 243 cells. Any key with a 2 or a 4 opens no
  // door at all.
  const MAP_CUTS = Object.freeze([1, 3, 5]);
  function mapCells() {
    const rows = [];
    for (const a of MAP_CUTS) for (const b of MAP_CUTS) {
      const row = [];
      for (const c of MAP_CUTS) for (const d of MAP_CUTS) for (const e of MAP_CUTS) {
        const cuts = [a, b, c, d, e];
        const doors = doorsOpenedBy(cuts);
        const key = keyOfCuts(cuts);
        row.push({ cuts, text: cuts.join(''), rooms: doors.filter(l => l !== ENTRANCE).length, entrance: doors.includes(ENTRANCE), key: key ? key.id : null });
      }
      rows.push(row);
    }
    return rows;
  }

  // Keys that were never handed out but open two or more room doors. The
  // first one is 33115 (it opens 101 and 201).
  function unintendedKeys() {
    const found = [];
    for (const row of mapCells()) for (const cell of row) if (!cell.key && cell.rooms >= 2) found.push(cell.text);
    const first = '33115';
    return [first, ...found.filter(t => t !== first)];
  }

  // A lost key: the room locks it opens must be rekeyed, and the keys that
  // use the changed cuts must be made again. A change key: its room, and only
  // that key. An MK: the rooms of its floor; its floor cuts change, so the
  // MK and every change key of that floor (the GMK keeps its cuts). The GMK:
  // every room and every key.
  // The entrance is counted apart: any of the nine keys opens it, so
  // rekeying it cannot shut out one lost key unless every key is changed.
  function lostKey(id) {
    const key = keyById(id);
    if (!key) throw new RangeError('Unknown key: ' + id);
    const locks = doorsOpenedBy(key.cuts).filter(l => l !== ENTRANCE);
    let reissue;
    if (key.kind === 'gmk') reissue = KEYS.map(k => k.id);
    else if (key.kind === 'mk') reissue = KEYS.filter(k => k.floor === key.floor).map(k => k.id);
    else reissue = [key.id];
    const everyKey = reissue.length === KEYS.length;
    return { key: key.id, locks, reissue, keep: KEYS.filter(k => !reissue.includes(k.id)).map(k => k.id), entranceStillOpens: !everyKey };
  }

  // Counting keys (the "count" tab).
  const COUNT_STEPS = Object.freeze([
    Object.freeze({ id: 'none', perPin: 5 }),
    Object.freeze({ id: 'noGmk', perPin: 4 }),
    Object.freeze({ id: 'apart', perPin: 2 })
  ]);
  const countFor = perPin => Math.pow(perPin, PINS);
  // Using n of the 5 positions for the floor leaves 5 - n for the room. With
  // two cuts per position (1 or 5), there are 2^n floors and 2^(5-n) rooms
  // per floor, always 32 rooms in all.
  function floorSplit(floorPositions) {
    if (!Number.isInteger(floorPositions) || floorPositions < 1 || floorPositions > 4) throw new RangeError('Floor positions must be 1 to 4.');
    const floors = Math.pow(2, floorPositions), rooms = Math.pow(2, PINS - floorPositions);
    return { floors, rooms, total: floors * rooms };
  }

  // Geometry of the side and front views. Same scale and pin spacing as the
  // single-pin-per-chamber model it follows; only the stack in each chamber
  // differs.
  const POSITIONS = Object.freeze([24, 48, 72, 96, 120]);
  const H = 10;            // shear line
  const TOP_LENGTH = 6;    // driver pin
  const CEILING = 24;      // top of the spring
  const TIP = 132;         // length of the blade
  const BLADE_TOP = 5.5;   // the uncut edge of the blade
  const CUT_FLAT = 2;      // half the width of the flat bottom of a cut
  // The sides of a cut slope at 45 degrees as drawn (3 units across, 8 up).
  const SLOPE = 3 / 8;
  const BEVEL_START = 126; // the tip bevel runs from here (at the top) to TIP
  // With no key under it, a key pin hangs down into the keyway to here, so
  // every pin stack is well away from lining up (the driver pin crosses the
  // shear line). The tip of the blade comes down to the same height, so a
  // key going in lifts the pins smoothly from it.
  const REST_LIFT = -2;

  // The top edge of the blade: V-shaped cuts with a flat bottom, and a peak
  // where the sides of two neighboring cuts meet (or a flat top, if they
  // reach the uncut edge first).
  function profile(cuts) {
    const h = validateCuts(cuts);
    const pts = [{ x: 0, y: BLADE_TOP }];
    const rise = dy => dy / SLOPE;
    POSITIONS.forEach((x, i) => {
      const left = x - CUT_FLAT, y = h[i];
      if (i === 0) {
        pts.push({ x: left - rise(BLADE_TOP - y), y: BLADE_TOP });
      } else {
        const px = POSITIONS[i - 1] + CUT_FLAT, py = h[i - 1];
        const mx = (left + px) / 2 + (y - py) / (2 * SLOPE);
        const my = py + (mx - px) * SLOPE;
        if (my >= BLADE_TOP) {
          pts.push({ x: px + rise(BLADE_TOP - py), y: BLADE_TOP });
          pts.push({ x: left - rise(BLADE_TOP - y), y: BLADE_TOP });
        } else pts.push({ x: mx, y: my });
      }
      pts.push({ x: left, y }, { x: x + CUT_FLAT, y });
    });
    // After the last cut, the side rises until it meets the top or the bevel.
    const lx = POSITIONS[PINS - 1] + CUT_FLAT, ly = h[PINS - 1];
    const bevel = (BLADE_TOP - REST_LIFT) / (TIP - BEVEL_START);
    // Rising line y = ly + (x - lx) * SLOPE; bevel y = BLADE_TOP - (x - BEVEL_START) * bevel.
    const ix = (BLADE_TOP + BEVEL_START * bevel - ly + lx * SLOPE) / (SLOPE + bevel);
    if (ix <= BEVEL_START) {
      pts.push({ x: lx + rise(BLADE_TOP - ly), y: BLADE_TOP }, { x: BEVEL_START, y: BLADE_TOP });
    } else {
      pts.push({ x: ix, y: ly + (ix - lx) * SLOPE });
    }
    pts.push({ x: TIP, y: REST_LIFT });
    return pts;
  }
  function heightOnProfile(points, x) {
    if (x < points[0].x || x > points[points.length - 1].x) return REST_LIFT;
    for (let i = 1; i < points.length; i += 1) {
      const r = points[i];
      if (x <= r.x) {
        const l = points[i - 1];
        return r.x === l.x ? Math.max(l.y, r.y) : l.y + (r.y - l.y) * (x - l.x) / (r.x - l.x);
      }
    }
    return 0;
  }

  // The parts in one chamber, from the bottom: the key pin, the master pins
  // (none, one, or two), and the driver pin. The key pin is 10 minus the
  // highest cut long; each master pin is the gap between two cuts. With the
  // key pin resting at `lift`, break t (above part t) is at the shear line
  // when lift equals the matching cut.
  function stack(set, lift) {
    const cuts = set.slice().sort((a, b) => a - b);
    const m = cuts.length - 1;
    const parts = [];
    let bottom = lift, top = lift + H - cuts[m];
    parts.push({ kind: 'key', bottom, top });
    for (let t = 1; t <= m; t += 1) {
      bottom = top; top = lift + H - cuts[m - t];
      parts.push({ kind: 'master', number: t, bottom, top });
    }
    parts.push({ kind: 'driver', bottom: top, top: top + TOP_LENGTH });
    const EPS = 1e-9;
    let alignedBreak = null;
    for (let t = 0; t < parts.length - 1; t += 1) if (Math.abs(parts[t].top - H) <= EPS) alignedBreak = t;
    return { parts, alignedBreak, masters: m };
  }

  // One lock with a key `p` of the way in (0 outside, 1 all the way in).
  function sample(lock, cuts, p) {
    return sampleSets(lockCuts(lock), cuts, p);
  }
  // The same with the cuts that line up given pin by pin (for a picture of
  // pins taken from different locks).
  function sampleSets(sets, cuts, p) {
    if (!Number.isFinite(p) || p < 0 || p > 1) throw new RangeError('Insertion must be from 0 to 1.');
    const points = profile(cuts);
    const shift = TIP * (p - 1);
    const pins = POSITIONS.map((x, i) => {
      const lift = heightOnProfile(points, x - shift);
      const s = stack(sets[i], lift);
      // The part whose break is at the shear line, and what is below it,
      // turn with the plug.
      return { index: i + 1, x, lift, cuts: sets[i], parts: s.parts, masters: s.masters, alignedBreak: s.alignedBreak, aligned: s.alignedBreak !== null };
    });
    const allAligned = pins.every(pin => pin.aligned);
    return { pins, allAligned, canTurn: p === 1 && allAligned };
  }
  // Pins lifted by hand with no key in the lock: lifts[i] is where the
  // bottom of key pin i rests, in the units of a cut height (REST_LIFT is the
  // resting place; lifting to cut c is where a key with cut c would hold it).
  const LIFT_MAX = 5;
  function sampleLifts(sets, lifts) {
    const pins = POSITIONS.map((x, i) => {
      const v = Number(lifts[i]);
      const lift = Math.max(REST_LIFT, Math.min(LIFT_MAX, Number.isFinite(v) ? v : REST_LIFT));
      const s = stack(sets[i], lift);
      return { index: i + 1, x, lift, cuts: sets[i], parts: s.parts, masters: s.masters, alignedBreak: s.alignedBreak, aligned: s.alignedBreak !== null };
    });
    return { pins, allAligned: pins.every(pin => pin.aligned), canTurn: false };
  }
  // Pins let go at the shear line: holds[i] (a cut height, or null) is where
  // the parts above the break were held; they stay there, caught on the
  // housing, while the parts below follow lifts[i] (falling into the plug).
  function sampleHeld(sets, lifts, holds) {
    const base = sampleLifts(sets, lifts);
    const pins = base.pins.map((pin, i) => {
      const hd = holds ? holds[i] : null;
      if (hd === null || hd === undefined) return pin;
      const upper = stack(sets[i], hd), t = upper.alignedBreak;
      if (t === null) return pin;
      const parts = pin.parts.slice(0, t + 1).concat(upper.parts.slice(t + 1));
      return Object.assign({}, pin, { parts, held: hd, alignedBreak: t, aligned: true, split: true });
    });
    return { pins, allAligned: pins.every(p => p.aligned), canTurn: false };
  }
  // Lifting by hand stops lightly where a break reaches the shear line.
  function snapLift(set, lift, reach) {
    const v = Math.max(REST_LIFT, Math.min(LIFT_MAX, lift));
    const near = set.find(c => Math.abs(c - v) <= (reach === undefined ? 0.3 : reach));
    return near === undefined ? v : near;
  }
  // The break at the shear line for a lift, counted from the top
  // (0 upper, then down), and the cut height that holds a pin there.
  function liftedBreak(set, lift) {
    const s = stack(set, lift);
    if (s.alignedBreak === null) return null;
    const cuts = set.slice().sort((a, b) => a - b);
    return { fromTop: s.masters - s.alignedBreak, breaks: s.masters + 1, cut: cuts[s.masters - s.alignedBreak] };
  }

  // Which break lined up in each pin, named by the parts on either side.
  function breakNames(pin) {
    if (!pin.aligned) return null;
    const t = pin.alignedBreak, m = pin.masters;
    const below = t === 0 ? 'key' : 'master' + t;
    const above = t === m ? 'driver' : 'master' + (t + 1);
    return { below, above, masters: m };
  }

  return Object.freeze({
    PINS, MIN_CUT, MAX_CUT, GMK, FLOOR_POSITIONS, FLOORS, ROOMS, ENTRANCE, KEYS, LOCKS, ROOM_LOCKS, MIN_MASTER, MAP_CUTS, COUNT_STEPS,
    POSITIONS, H, TOP_LENGTH, CEILING, TIP, BLADE_TOP, CUT_FLAT,
    validateCuts, cutsText, parseCuts, sameCuts, keyById, keyOfCuts, roomById, intendedKeys, lockCuts, masterRuleHolds,
    opens, doorsOpenedBy, keysOpening, openingCount, allCuts, census, mapCells, unintendedKeys, lostKey, countFor, floorSplit,
    profile, heightOnProfile, stack, sample, sampleSets, breakNames, REST_LIFT, LIFT_MAX, sampleLifts, sampleHeld, snapLift, liftedBreak
  });
}));
