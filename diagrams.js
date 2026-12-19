(function (root) {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const C = Object.freeze({
    bg: 'var(--diagram-bg, #ffffff)', text: 'var(--diagram-text, #172e36)',
    muted: 'var(--diagram-muted, #4b6169)', housing: 'var(--diagram-housing, #dce5e9)',
    plug: 'var(--diagram-plug, #f2f6f7)', chamber: 'var(--diagram-chamber, #ffffff)',
    stroke: 'var(--diagram-stroke, #637b86)', upper: '#4788c2', upperEdge: '#245578',
    master: '#d6336c', masterEdge: '#8c1d44',
    lower: '#e49a4b', lowerEdge: '#81501d', key: '#e6be5b', keyEdge: '#826016',
    // Colors that change in the dark theme come from CSS variables (light values as fallbacks).
    shear: 'var(--diagram-shear, #7753a3)', good: 'var(--diagram-good, #087767)', selected: 'var(--diagram-selected, #075f76)', blocked: 'var(--diagram-blocked, #a94025)',
    chamberEdge: 'var(--diagram-chamber-edge, #9aaeb7)', note: 'var(--diagram-note, #5b3c81)', onGood: 'var(--diagram-on-good, #ffffff)',
    // Words and leaders in the colors of the parts (lighter in the dark theme; the parts keep theirs).
    inkUpper: 'var(--diagram-ink-upper, #245578)', inkMaster: 'var(--diagram-ink-master, #8c1d44)', inkLower: 'var(--diagram-ink-lower, #81501d)', inkKey: 'var(--diagram-ink-key, #826016)',
    frontPart: 'var(--diagram-front-part, #d6e0e3)', frontPartEdge: 'var(--diagram-front-part-edge, #9aadb4)'
  });
  // Visible windows of the side view: the lock and the end of the blade for
  // narrow layouts, and the whole key with the names of the parts for wide
  // ones. tall: a deeper strip of numbers on the narrowest screens.
  const VIEW = Object.freeze({ crop: '478 40 448 370', tall: '478 40 448 380', full: '-110 60 1170 340' });
  const LABEL = 23;
  const NUMBER_STRIP_TOP = 322;
  let titleSequence = 0;

  function n(value) { return Number(value.toFixed(3)); }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, Number(value) || 0)); }
  function el(parent, tag, attrs, content) {
    const node = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, String(attrs[key])); });
    if (content !== undefined) node.textContent = content;
    parent.appendChild(node);
    return node;
  }
  function text(parent, x, y, content, extra) {
    return el(parent, 'text', Object.assign({ x: n(x), y: n(y), fill: C.text, 'font-size': 18 }, extra), content);
  }
  function line(parent, x1, y1, x2, y2, extra) {
    return el(parent, 'line', Object.assign({ x1: n(x1), y1: n(y1), x2: n(x2), y2: n(y2), stroke: C.stroke, 'stroke-width': 2 }, extra));
  }
  function reset(svg, width, height, title, description, preserved) {
    if (preserved) {
      Array.from(svg.childNodes).forEach(function (node) { if (node !== preserved) node.remove(); });
    } else svg.replaceChildren();
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    svg.setAttribute('role', 'img');
    svg.setAttribute('font-family', "Meiryo, 'Yu Gothic', sans-serif");
    const titleId = 'mk-diagram-title-' + (++titleSequence);
    svg.setAttribute('aria-labelledby', titleId);
    el(svg, 'title', { id: titleId }, title);
    if (description) el(svg, 'desc', {}, description);
    return el(svg, 'rect', { width: width, height: height, fill: C.bg });
  }
  function spring(parent, x, top, bottom, halfWidth) {
    const span = bottom - top;
    const steps = 12;
    const points = [[x, top], [x, top + span * .08]];
    for (let i = 1; i < steps; i += 1) points.push([x + (i % 2 ? -halfWidth : halfWidth), top + span * (.08 + .84 * i / steps)]);
    points.push([x, top + span * .92], [x, bottom]);
    el(parent, 'polyline', { points: points.map(function (p) { return n(p[0]) + ',' + n(p[1]); }).join(' '), fill: 'none', stroke: C.stroke, 'stroke-width': 2.4, 'stroke-linejoin': 'round' });
  }
  // The key pin: a flat top (or, when it turns with the plug, a top that
  // follows the plug's edge) and a pointed tip resting on the key.
  function keyPin(parent, x, top, tip, halfWidth, circleTop) {
    let start;
    if (circleTop) {
      const edgeY = circleTop.cy - Math.sqrt(circleTop.r * circleTop.r - halfWidth * halfWidth);
      start = 'M ' + n(x - halfWidth) + ' ' + n(edgeY) + ' A ' + circleTop.r + ' ' + circleTop.r + ' 0 0 1 ' + n(x + halfWidth) + ' ' + n(edgeY);
    } else start = 'M ' + n(x - halfWidth) + ' ' + n(top) + ' L ' + n(x + halfWidth) + ' ' + n(top);
    return el(parent, 'path', {
      d: start + ' L ' + n(x + halfWidth) + ' ' + n(tip - 2 * halfWidth) + ' L ' + n(x) + ' ' + n(tip) + ' L ' + n(x - halfWidth) + ' ' + n(tip - 2 * halfWidth) + ' Z',
      fill: C.lower, stroke: C.lowerEdge, 'stroke-width': 1.6, 'stroke-linejoin': 'round', 'data-part': 'key-pin'
    });
  }
  // A master pin: a short cylinder. When it turns with the plug, its top
  // follows the plug's edge.
  function masterPin(parent, x, bottom, top, halfWidth, circleTop) {
    let d;
    if (circleTop) {
      const edgeY = circleTop.cy - Math.sqrt(circleTop.r * circleTop.r - halfWidth * halfWidth);
      d = 'M ' + n(x - halfWidth) + ' ' + n(edgeY) + ' A ' + circleTop.r + ' ' + circleTop.r + ' 0 0 1 ' + n(x + halfWidth) + ' ' + n(edgeY) + ' L ' + n(x + halfWidth) + ' ' + n(bottom) + ' L ' + n(x - halfWidth) + ' ' + n(bottom) + ' Z';
      return el(parent, 'path', { d: d, fill: C.master, stroke: C.masterEdge, 'stroke-width': 1.6, 'stroke-linejoin': 'round', 'data-part': 'master-pin' });
    }
    return el(parent, 'rect', { x: n(x - halfWidth), y: n(top), width: 2 * halfWidth, height: n(bottom - top), rx: 2, fill: C.master, stroke: C.masterEdge, 'stroke-width': 1.6, 'data-part': 'master-pin' });
  }
  function crossBadge(parent, x, y, radius, part) {
    const g = el(parent, 'g', { 'data-part': part });
    el(g, 'circle', { cx: n(x), cy: n(y), r: radius, fill: C.blocked, stroke: '#ffffff', 'stroke-width': 1.5 });
    const a = radius * .45;
    line(g, x - a, y - a, x + a, y + a, { stroke: '#ffffff', 'stroke-width': 2.4, 'stroke-linecap': 'round' });
    line(g, x - a, y + a, x + a, y - a, { stroke: '#ffffff', 'stroke-width': 2.4, 'stroke-linecap': 'round' });
    return g;
  }

  // The key seen from the side: the blade with V-shaped cuts and the peaks
  // between them, the shoulder, and the bow. The top edge is exactly the
  // profile the pins rest on.
  function keyShape(parent, cuts, x, baseline, sx, sy, options) {
    const core = root.MasterCore;
    const shape = options.existing || el(parent, 'g', { 'data-part': 'key-shape' });
    const part = function (tag, name, attributes) {
      const existing = shape.querySelector('[data-part="' + name + '"]');
      if (!existing) return el(shape, tag, Object.assign({ 'data-part': name }, attributes));
      Object.keys(attributes).forEach(function (key) { existing.setAttribute(key, String(attributes[key])); });
      return existing;
    };
    const profile = core.profile(cuts);
    const tip = core.TIP;
    const xAt = function (p) { return n(x + p * sx); };
    const yAt = function (p) { return n(baseline - p * sy); };
    const top = profile.map(function (p, i) { return (i ? 'L ' : 'M ') + xAt(p.x) + ' ' + yAt(p.y); }).join(' ');
    const bowLeft = xAt(-62), bowRight = xAt(-12), bowCenterY = yAt(1.4);
    const bowTop = n(bowCenterY - 25 * sx), bowBottom = n(bowCenterY + 25 * sx);
    const corner = 10 * sx;
    const outline = top +
      ' L ' + xAt(tip) + ' ' + yAt(Math.min(-1.2, core.REST_LIFT)) +
      ' L ' + xAt(tip - 2.5) + ' ' + yAt(-2.5) +
      ' L ' + xAt(-7) + ' ' + yAt(-2.5) +
      ' Q ' + xAt(-10) + ' ' + yAt(-2.5) + ' ' + bowRight + ' ' + n(yAt(-2.5) + 4 * sx) +
      ' L ' + bowRight + ' ' + n(bowBottom - corner) +
      ' Q ' + bowRight + ' ' + bowBottom + ' ' + n(bowRight - corner) + ' ' + bowBottom +
      ' L ' + n(bowLeft + corner) + ' ' + bowBottom +
      ' Q ' + bowLeft + ' ' + bowBottom + ' ' + bowLeft + ' ' + n(bowBottom - corner) +
      ' L ' + bowLeft + ' ' + n(bowTop + corner) +
      ' Q ' + bowLeft + ' ' + bowTop + ' ' + n(bowLeft + corner) + ' ' + bowTop +
      ' L ' + n(bowRight - corner) + ' ' + bowTop +
      ' Q ' + bowRight + ' ' + bowTop + ' ' + bowRight + ' ' + n(bowTop + corner) +
      ' L ' + bowRight + ' ' + n(yAt(5) - 4 * sx) +
      ' Q ' + xAt(-10) + ' ' + yAt(5) + ' ' + xAt(-7) + ' ' + yAt(5) +
      ' L ' + xAt(-3) + ' ' + yAt(5) +
      ' L ' + xAt(-3) + ' ' + yAt(5.5) +
      ' L ' + xAt(0) + ' ' + yAt(5.5) + ' Z';
    part('path', 'key-blade', { d: outline, fill: C.key, stroke: C.keyEdge, 'stroke-width': options.small ? 1.1 : 2, 'stroke-linejoin': 'round' });
    part('circle', 'key-bow-hole', { cx: xAt(-48), cy: bowCenterY, r: 7 * sx, fill: C.bg, stroke: C.keyEdge, 'stroke-width': options.small ? .8 : 1.5 });
    [-.7, -1.6].forEach(function (height, i) {
      part('line', 'key-groove-' + (i + 1), { x1: xAt(2), y1: yAt(height), x2: xAt(tip - 10), y2: yAt(height), stroke: '#b48b32', 'stroke-width': options.small ? .65 : 1.3 });
    });
    if (options.draggable) {
      shape.setAttribute('class', 'key-drag-target');
      shape.setAttribute('data-key-drag', 'true');
      shape.setAttribute('data-key-interactive', String(Boolean(options.interactive)));
      part('path', 'key-hit-path', { d: outline, fill: 'transparent', stroke: 'transparent', 'stroke-width': 26, 'stroke-linejoin': 'round', 'pointer-events': 'all', 'data-key-drag': 'true', 'aria-hidden': 'true' });
      part('rect', 'key-hit-band', { x: xAt(-3), y: n(yAt(-2.5) - 90), width: n((tip + 3) * sx), height: 90, fill: 'transparent', 'pointer-events': 'all', 'data-key-drag': 'true', 'aria-hidden': 'true' });
    }
    return shape;
  }

  const names = function (en, masters) {
    return {
      key: en ? 'Key pin' : '下ピン', driver: en ? 'Driver pin' : '上ピン',
      master: en ? (masters > 1 ? 'Master pins' : 'Master pin') : 'マスターピン'
    };
  };

  // state: lang, lock, cuts, insertion (0 to 1), angle (degrees), selected
  // (0 to 4), crop, tall, showBlockers, keyInteractive.
  // For a picture only (static): no key to drag and no numbers to press.
  // splitMarks: a short line at each break (named upper and lower on pin 1).
  // sets: the cuts of each pin, for pins taken from different locks.
  // view: a window of its own (a viewBox string).
  // pinCount: a lock of fewer pins (the first ones), drawn whole: the housing and
  // the plug close after the last pin, the key is cut off at the far wall, the
  // names of the housing and plug go outside on the right, and the names of the
  // breaks of pin 1 go to its left.
  // masterLengths: a bracket along each master pin, for its length.
  function renderSide(svg, state) {
    const core = root.MasterCore;
    const en = state.lang === 'en';
    // A still picture is drawn afresh each time, so no old key stays in it.
    const previousKey = state.static ? null : svg.querySelector('[data-part="key-shape"]');
    const insertion = clamp(state.insertion, 0, 1);
    // lifts: pins lifted by hand (no key drawn).
    const lifted = Array.isArray(state.lifts);
    const sets = state.sets || core.lockCuts(state.lock);
    const m = lifted ? core.sampleHeld(sets, state.lifts, state.holds || null) : core.sampleSets(sets, state.cuts, insertion);
    const still = Boolean(state.static);
    // Labels and numbers can be drawn smaller in a picture shown large.
    const LS = Number(state.labelScale) || 1;
    const rotated = clamp(state.angle, 0, 35) > 0;
    const x0 = 492, base = 300, sx = 3, sy = 8;
    const selected = Math.round(clamp(state.selected, 0, 4));
    const X = function (x) { return x0 + x * sx; };
    const count = Math.max(1, Math.min(5, Math.round(Number(state.pinCount) || 5)));
    const few = count < 5;
    // Inside width of the lock: the whole blade for five pins; up to 24 past the last pin for fewer.
    const LOCK_W = few ? (core.POSITIONS[count - 1] + 24) * sx : 140 * sx;
    const right = x0 + LOCK_W;
    const Y = function (y) { return base - y * sy; };
    const background = reset(svg, 1000, 430,
      en ? 'Five pin stacks seen from the side' : '5本のピンを横から見た図',
      en ? 'The key enters from the left. The tip of each key pin follows the cuts of the key. Each stack has a key pin, one or two master pins, and a driver pin, so each stack has two or more breaks.' : '左から鍵が入ります。下ピンの先が鍵山をたどります。どのピンも下ピン・マスターピン・上ピンでできていて、切れ目が2か所以上あります。', previousKey);
    svg.setAttribute('role', 'group');
    const cropped = state.crop !== false;
    const tall = cropped && Boolean(state.tall);
    svg.setAttribute('viewBox', state.view || (few ? (x0 - 22) + ' 40 ' + (LOCK_W + 22 + 104) + ' 380' : tall ? VIEW.tall : cropped ? VIEW.crop : VIEW.full));
    svg.setAttribute('data-window', cropped ? 'crop' : 'full');
    background.setAttribute('x', '-110');
    background.setAttribute('width', '1170');
    svg.setAttribute('data-key-scale-x', sx);
    svg.setAttribute('data-key-travel', core.TIP);
    svg.setAttribute('data-key-x', n(X(core.TIP * (insertion - 1))));
    el(svg, 'rect', { x: X(0), y: 96, width: LOCK_W, height: 244, rx: 12, fill: C.housing, stroke: C.stroke, 'stroke-width': 2, 'data-part': 'housing-side' });
    el(svg, 'rect', { x: X(0), y: Y(10), width: LOCK_W, height: 108, fill: C.plug, stroke: C.stroke, 'stroke-width': 1.4, 'data-part': 'plug-side' });
    const pins = m.pins.slice(0, count);
    pins.forEach(function (pin, i) {
      const x = X(pin.x);
      el(svg, 'rect', { x: x - 13, y: Y(core.CEILING) - 2, width: 26, height: 208, rx: 3, fill: C.chamber, stroke: C.chamberEdge, 'stroke-width': 1, 'data-part': 'pins-chamber' });
    });
    el(svg, 'rect', { x: X(0), y: Y(5.5), width: LOCK_W - 8, height: 66, fill: C.chamber, 'data-part': 'keyway-side' });
    line(svg, X(0), Y(-2.9), right, Y(-2.9), { 'data-part': 'keyway-floor' });
    if (few) {
      // Outside on the right, each with a short leader to its part.
      line(svg, right - 14, 150, right + 8, 150, { stroke: C.muted, 'stroke-width': 1.5, 'pointer-events': 'none' });
      text(svg, right + 12, 158, en ? 'Housing' : '外筒', { 'font-size': LABEL * LS, fill: C.muted, 'pointer-events': 'none', 'data-part': 'housing-label' });
      line(svg, right - 14, 300, right + 8, 300, { stroke: C.text, 'stroke-width': 1.5, 'pointer-events': 'none' });
      text(svg, right + 12, 308, en ? 'Plug' : '内筒', { 'font-size': LABEL * LS, 'pointer-events': 'none', 'data-part': 'plug-label' });
    } else {
      text(svg, 496, 86, en ? 'Housing' : '外筒', { 'font-size': LABEL * LS, fill: C.muted, 'pointer-events': 'none', 'data-part': 'housing-label' });
      text(svg, 496, 248, en ? 'Plug' : '内筒', { 'font-size': LABEL * LS, 'pointer-events': 'none', 'data-part': 'plug-label' });
    }
    if (!cropped) text(svg, 366, 206, en ? 'Shear line' : 'シアライン', { 'font-size': LABEL, fill: C.shear, 'font-weight': en ? 400 : 700, 'pointer-events': 'none' });
    if (rotated) {
      (en ? ['Pins shown', 'before turning'] : ['回す前の', 'ピンの位置']).forEach(function (content, i) {
        text(svg, 366, 124 + i * 30, content, { 'font-size': LABEL, fill: C.note, 'pointer-events': 'none', 'data-part': 'before-turning-note' });
      });
    }

    const keyX = X(core.TIP * (insertion - 1));
    const interactive = state.keyInteractive !== false && !rotated;
    // A still picture with the key out shows no key at all.
    const noKey = still && (insertion === 0 || lifted);
    const keyGroup = noKey ? el(svg, 'g', { 'data-part': 'no-key' }) : keyShape(svg, state.cuts, keyX, base, sx, sy, { existing: previousKey, draggable: !still, interactive: interactive && !still });
    if (previousKey) Array.from(svg.childNodes).forEach(function (node) { if (node !== previousKey) svg.insertBefore(node, previousKey); });
    const percent = Math.round(insertion * 100);
    const slider = {
      role: 'slider', tabindex: interactive ? 0 : -1, 'aria-orientation': 'horizontal', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': percent,
      'aria-valuetext': percent === 0 ? (en ? 'Outside the lock' : '錠前の外') : percent === 100 ? (en ? 'All the way in' : '奥まで入った') : percent + '%',
      'aria-label': en ? 'Key ' + state.cuts.join('') + '. Drag it, or use the left and right arrow keys.' : '鍵（' + state.cuts.join('') + '）。ドラッグか、左右の矢印キーで動かす',
      'aria-disabled': String(!interactive)
    };
    if (few && !noKey) {
      // The key is cut off at the far wall of the shorter lock.
      const clipId = 'side-clip-' + (svg.id || 'x');
      const clip = el(svg, 'clipPath', { id: clipId });
      el(clip, 'rect', { x: -400, y: 0, width: right - 2 + 400, height: 430 });
      keyGroup.setAttribute('clip-path', 'url(#' + clipId + ')');
    }
    if (!still) Object.keys(slider).forEach(function (name) { keyGroup.setAttribute(name, String(slider[name])); });
    else keyGroup.setAttribute('aria-hidden', 'true');

    pins.forEach(function (pin, i) {
      const x = X(pin.x);
      const group = el(svg, 'g', { 'data-pin': i + 1, 'pointer-events': 'none', 'data-aligned': String(pin.aligned) });
      const blocked = Boolean(state.showBlockers) && !pin.aligned;
      group.setAttribute('data-blocked', String(blocked));
      const driver = pin.parts[pin.parts.length - 1];
      spring(group, x, Y(core.CEILING), Y(driver.top), 7);
      el(group, 'rect', { x: x - 9, y: n(Y(driver.top)), width: 18, height: core.TOP_LENGTH * sy, rx: 2, fill: C.upper, stroke: C.upperEdge, 'stroke-width': 1.6, 'data-part': 'driver-pin' });
      pin.parts.slice(1, -1).forEach(function (p) { masterPin(group, x, Y(p.bottom), Y(p.top), 9); });
      const kp = pin.parts[0];
      keyPin(group, x, Y(kp.top), Y(kp.bottom), 9);
      // A bracket in the gap left of the pin, as long as its master pin.
      if (state.masterLengths) pin.parts.slice(1, -1).forEach(function (p) {
        const top = Y(p.top), bottom = Y(p.bottom);
        el(group, 'path', { d: 'M' + (x - 9) + ' ' + n(top) + 'H' + (x - 12) + 'V' + n(bottom) + 'H' + (x - 9), fill: 'none', stroke: C.inkMaster, 'stroke-width': 2, 'data-part': 'master-length', 'data-length': n(p.top - p.bottom) });
      });
      if (pin.aligned) line(group, x - 13, Y(10) + 1, x + 13, Y(10) + 1, { stroke: C.good, 'stroke-width': 4, 'data-part': 'aligned-break' });
      if (blocked) crossBadge(group, x + 23, Y(10), 10, 'blocking-mark');
      const note = pin.aligned ? (en ? ' (lined up)' : '（そろっている）') : blocked ? (en ? ' (stopping the plug)' : '（内筒を止めている）') : '';
      const target = still ? el(svg, 'g', { 'data-part': 'pin-label', 'aria-hidden': 'true' }) : el(svg, 'g', {
        'data-pin-select': i, role: 'button', tabindex: 0, 'aria-pressed': String(i === selected),
        'aria-label': (en ? 'View pin ' + (i + 1) + ' from the front' : (i + 1) + '番のピンを正面から見る') + note,
        class: 'pin-select-target'
      });
      if (!still) el(target, 'rect', { x: x - 36, y: NUMBER_STRIP_TOP, width: 72, height: (tall ? 420 : 400) - NUMBER_STRIP_TOP, fill: 'transparent', 'pointer-events': 'all', 'aria-hidden': 'true' });
      const ok = pin.aligned && insertion === 1;
      // pinNames: a name of two short lines under each pin, in place of its number.
      const named = Array.isArray(state.pinNames) && state.pinNames[i];
      if (named) state.pinNames[i].forEach(function (words, k) { text(target, x, 358 + k * 24, words, { 'text-anchor': 'middle', 'font-size': en ? 14 : 15, 'font-weight': 700, 'data-part': 'pin-name' }); });
      if (!Array.isArray(state.pinNames)) el(target, 'circle', { cx: x, cy: 367, r: 17 * LS, fill: ok ? C.good : C.bg, stroke: blocked ? C.blocked : ok ? C.good : C.selected, 'stroke-width': blocked ? 3.5 : i === selected && !still ? 3 : 1.4, 'data-part': 'pin-number' });
      if (state.splitMarks) {
        // A short line at each split, right of the chamber. On pin 1 the
        // splits are named (upper and lower) when there are two of them.
        const splits = pin.parts.slice(0, -1).map(function (p) { return Y(p.top); });
        const left = few && i === 0, mx0 = left ? x - 24 : x + 13, mx1 = left ? x - 13 : x + 24;
        splits.forEach(function (y, t) { line(svg, mx0, y, mx1, y, { stroke: C.text, 'stroke-width': 2.5, 'pointer-events': 'none', 'data-part': 'split-mark', 'data-pin': i + 1 }); });
        if (i === 0 && splits.length === 2) {
          // Each name sits right of its mark and moves with it as the pin
          // moves. Where that would touch the shear line or the other name, it
          // steps aside, and a short leader joins it to its mark. The box of a
          // glyph reaches about 1.1 fs above its baseline and 0.45 fs below it.
          const fs = 20 * LS, shear = Y(core.H), GAP = 4, NX = left ? x - 28 : x + 31;
          const box = function (b) { return [b - 1.1 * fs, b + 0.45 * fs]; };
          const beside = function (y) { return y + 0.33 * fs; };
          const clear = function (b, other) {
            const r = box(b);
            if (r[1] > shear - 1 - GAP && r[0] < shear + 1 + GAP) return false;
            if (r[0] < 44 || r[1] > 400) return false;
            if (other !== null) { const o = box(other); if (r[1] > o[0] - GAP && r[0] < o[1] + GAP) return false; }
            return true;
          };
          const place = function (want, other, below) {
            for (let d = 0; d <= 120; d += 0.5) for (const b of [want - d, want + d]) {
              if (other !== null && (below ? b < other + 1.55 * fs : b > other - 1.55 * fs)) continue;
              if (clear(b, other)) return b;
            }
            return want;
          };
          // Try the upper name first and the lower name first; keep the closer pair.
          const a1 = place(beside(splits[1]), null, false), a2 = place(beside(splits[0]), a1, true);
          const b2 = place(beside(splits[0]), null, true), b1 = place(beside(splits[1]), b2, false);
          const cost = function (u, l) { return Math.abs(u - beside(splits[1])) + Math.abs(l - beside(splits[0])); };
          const pair = cost(a1, a2) <= cost(b1, b2) ? [a1, a2] : [b1, b2];
          const name = function (b, markY, words) {
            const mid = b - 0.33 * fs;
            if (Math.abs(mid - markY) > 2) line(svg, left ? x - 24 : x + 24, markY, left ? NX + 2 : NX - 2, mid, { stroke: C.text, 'stroke-width': 1.5, 'pointer-events': 'none', 'data-part': 'split-leader' });
            // A rim of the color behind the name lifts it off the picture.
            text(svg, NX, b, words, { 'font-size': fs, 'font-weight': 700, 'text-anchor': left ? 'end' : 'start', 'pointer-events': 'none', 'data-part': 'split-name', 'data-mark-y': n(markY), stroke: b < shear ? C.housing : C.plug, 'stroke-width': 4, 'stroke-linejoin': 'round', 'paint-order': 'stroke' });
          };
          name(pair[0], splits[1], en ? 'U' : '上');
          name(pair[1], splits[0], en ? 'L' : '下');
        }
      }
      if (!Array.isArray(state.pinNames)) text(target, x, 367 + 8 * LS, String(i + 1), { 'text-anchor': 'middle', 'font-size': LABEL * LS, 'font-weight': 700, fill: ok ? C.onGood : blocked ? C.blocked : C.text });
    });
    // The names of the three parts, led out to the right of pin 5 (shown in
    // the wide window only).
    const last = m.pins[4];
    const nm = names(en, last.masters);
    const masters = last.parts.slice(1, -1);
    const driverLast = last.parts[last.parts.length - 1];
    const x5 = X(last.x);
    const labels = [
      [nm.driver, Y(driverLast.top) + 24, C.inkUpper, 'label-driver'],
      // A pin with no master pin (an ordinary pin tumbler lock) names two parts.
      masters.length ? [nm.master, Y((masters[0].bottom + masters[masters.length - 1].top) / 2), C.inkMaster, 'label-master'] : null,
      [nm.key, Y(last.parts[0].top) + 20, C.inkLower, 'label-key-pin']
    ].filter(Boolean);
    // The names keep at least one line of space between them. The shear line
    // ends at the right edge of the lock, so it never runs through a name.
    const GAP = 30;
    const at = labels.map(function (item) { return item[1]; });
    if (labels.length === 3) {
      at[0] = Math.min(at[0], at[1] - GAP);
      at[2] = Math.max(at[2], at[1] + GAP);
    } else at[1] = Math.max(at[1], at[0] + GAP);
    if (!cropped) labels.forEach(function (item, i) {
      el(svg, 'polyline', { points: [x5 + 10, n(item[1]), 916, n(item[1]), 925, n(at[i])].join(' ').replace(/(\S+) (\S+)/g, '$1,$2'), fill: 'none', stroke: item[2], 'stroke-width': 1.2, 'pointer-events': 'none' });
      text(svg, 930, at[i] + 7, item[0], { fill: item[2], 'font-size': 19, 'font-weight': 700, 'pointer-events': 'none', 'data-part': item[3] });
    });
    line(svg, few ? x0 - 22 : -110, Y(10), few ? right + 6 : 918, Y(10), { stroke: C.shear, 'stroke-width': 2, 'stroke-dasharray': '7 5', opacity: .9, 'pointer-events': 'none', 'data-part': 'shear-line-guide' });
    // The frame around the pin shown in the front view is drawn last, over the
    // key, and has no fill, so all of it shows and nothing under it is hidden.
    if (state.markSelected !== false) {
      const sx0 = X(m.pins[selected].x);
      el(svg, 'rect', { x: sx0 - 20, y: 101, width: 40, height: 231, rx: 7, fill: 'none', stroke: C.selected, 'stroke-width': 2.5, 'stroke-dasharray': '5 4', 'pointer-events': 'none', 'data-part': 'selected-frame' });
    }
    return m;
  }

  // One pin seen from the front (from the side where the key goes in). The
  // parts below the break at the shear line turn with the plug; the parts
  // above stay in the housing.
  function renderFront(svg, state) {
    const core = root.MasterCore;
    const en = state.lang === 'en';
    const insertion = clamp(state.insertion, 0, 1);
    const m = core.sample(state.lock, state.cuts, insertion);
    const selected = Math.round(clamp(state.selected, 0, 4));
    const pin = m.pins[selected];
    const angle = clamp(state.angle, 0, 35);
    const cx = 250, cy = 260, radius = 100, scale = 10;
    const Y = function (height) { return cy - height * scale; };
    const EPS = 1e-9;
    const below = pin.parts.filter(function (p, i) { return i < pin.parts.length - 1 && pin.aligned && p.top <= core.H + EPS; });
    const masterIn = pin.parts.slice(1, -1).filter(function (p) { return below.indexOf(p) >= 0; }).length;
    const masterOut = pin.masters - masterIn;
    reset(svg, 500, 440,
      en ? 'Pin ' + (selected + 1) + ' seen from the front' : (selected + 1) + '番のピンを正面から見た図',
      pin.aligned
        ? (en ? masterOut + (masterOut === 1 ? ' master pin stays' : ' master pins stay') + ' above the shear line, in the housing; ' + masterIn + (masterIn === 1 ? ' turns' : ' turn') + ' with the plug.' : 'マスターピンのうち' + masterOut + '個はシアラインより上（外筒の側）に残り、' + masterIn + '個は内筒と一緒に回ります。')
        : (en ? 'No break of this pin is at the shear line.' : 'このピンは、どの切れ目もシアラインにそろっていません。'));
    const tight = Boolean(state.tight);
    if (tight) svg.setAttribute('viewBox', '0 4 500 400');
    const labelSize = tight ? 24 : 23;
    const labelWidth = function (content) { return content.length * labelSize * (en ? .56 : 1); };
    text(svg, 20, 32, en ? 'Pin ' + (selected + 1) + ' · ' + Math.round(angle) + '°' : (selected + 1) + '番のピン　' + Math.round(angle) + '°', { 'font-size': labelSize, 'font-weight': 700, 'data-part': 'front-heading' });
    el(svg, 'circle', { cx: cx, cy: cy, r: 136, fill: C.housing, stroke: C.stroke, 'stroke-width': 2 });
    el(svg, 'rect', { x: cx - 35, y: 12, width: 70, height: 156, rx: 8, fill: C.housing, stroke: C.stroke, 'stroke-width': 2 });
    el(svg, 'rect', { x: cx - 13, y: 18, width: 26, height: 155, fill: C.chamber });
    const moving = el(svg, 'g', { transform: 'rotate(' + n(angle) + ' ' + cx + ' ' + cy + ')', 'data-part': 'rotating-group' });
    el(moving, 'circle', { cx: cx, cy: cy, r: radius, fill: C.plug, stroke: C.shear, 'stroke-width': 2.5 });
    el(moving, 'rect', { x: cx - 13, y: Y(10) + 5, width: 26, height: 142, rx: 5, fill: C.frontPart, stroke: C.frontPartEdge, 'stroke-width': 1 });
    const reached = core.TIP * insertion >= pin.x;
    if (reached) el(moving, 'path', { d: 'M ' + (cx - 8) + ' ' + n(Y(pin.lift)) + ' L ' + (cx + 8) + ' ' + n(Y(pin.lift)) + ' L ' + (cx + 8) + ' ' + Y(-2.5) + ' L ' + (cx - 8) + ' ' + Y(-2.5) + ' Z', fill: C.key, stroke: C.keyEdge, 'stroke-width': 1.6, 'data-part': 'key-section' });
    const cap = { cy: cy, r: radius };
    pin.parts.forEach(function (p, i) {
      if (p.kind === 'driver') return;
      const turns = below.indexOf(p) >= 0;
      const parent = turns ? moving : svg;
      const atShear = turns && Math.abs(p.top - core.H) <= EPS;
      if (p.kind === 'key') keyPin(parent, cx, Y(p.top), Y(p.bottom), 9, atShear ? cap : null);
      else masterPin(parent, cx, Y(p.bottom), Y(p.top), 9, atShear ? cap : null);
    });
    const driver = pin.parts[pin.parts.length - 1];
    spring(svg, cx, Y(core.CEILING), Y(driver.top), 7);
    el(svg, 'rect', { x: cx - 9, y: n(Y(driver.top)), width: 18, height: core.TOP_LENGTH * scale, rx: 2, fill: C.upper, stroke: C.upperEdge, 'stroke-width': 1.6, 'data-part': 'driver-pin' });
    const shearY = Y(core.H);
    line(svg, cx - 104, shearY, cx + 104, shearY, { stroke: C.shear, 'stroke-width': 2, 'stroke-dasharray': '2 5', 'stroke-linecap': 'round', 'data-part': 'shear-reference-front' });
    if (!angle && pin.aligned) line(svg, cx - 13, shearY, cx + 13, shearY, { stroke: C.good, 'stroke-width': 3, 'data-part': 'aligned-break' });
    if (state.showBlockers && !pin.aligned && !angle) crossBadge(svg, cx + 27, shearY, 11, 'blocking-mark');

    const springLabel = en ? 'Spring' : 'バネ';
    text(svg, 22, 73, springLabel, { 'font-size': labelSize });
    line(svg, 30 + labelWidth(springLabel), 65, 226, 65, { stroke: C.stroke, 'stroke-width': 1.4 });
    // The master pin label sits at the right, level with the master pins;
    // the driver pin label goes above it, never on top of it.
    const masterParts = pin.parts.slice(1, -1);
    const masterMid = Y((masterParts[0].bottom + masterParts[masterParts.length - 1].top) / 2);
    // The master pin name sits right of the dotted shear line (which ends at
    // x = 354), so the two never cross; the driver pin name stays a full line
    // above it.
    const masterY = Math.max(100, Math.min(186, masterMid));
    let upperY = Math.min(Y(driver.top - core.TOP_LENGTH / 2), shearY - 20);
    if (upperY > masterY - 44) upperY = masterY - 44;
    text(svg, 322, upperY + 8, en ? 'Driver pin' : '上ピン', { 'font-size': labelSize, 'data-part': 'label-driver' });
    line(svg, 271, upperY, 311, upperY, { stroke: C.inkUpper, 'stroke-width': 1.4 });
    const nm = names(en, pin.masters);
    text(svg, 362, masterY + 8, nm.master, { 'font-size': en ? 19 : 21, 'font-weight': 700, fill: C.inkMaster, stroke: C.bg, 'stroke-width': 5, 'stroke-linejoin': 'round', 'paint-order': 'stroke', 'data-part': 'label-master' });
    line(svg, 262, n(masterMid), 357, masterY, { stroke: C.inkMaster, 'stroke-width': 1.4 });
    const shearLabel = en ? 'Shear line' : 'シアライン';
    text(svg, 22, 147, shearLabel, { 'font-size': labelSize, fill: C.shear });
    el(svg, 'path', { d: 'M ' + n(28 + labelWidth(shearLabel)) + ' 139 H 174 V ' + n(shearY), fill: 'none', stroke: C.shear, 'stroke-width': 1.5 });
    text(svg, 381, 230, en ? 'Housing' : '外筒', { 'font-size': labelSize });
    text(svg, 287, 312, en ? 'Plug' : '内筒', { 'font-size': labelSize, 'font-weight': 700 });
    const turned = function (x, y) {
      const a = angle * Math.PI / 180, dx = x - cx, dy = y - cy;
      return [n(cx + dx * Math.cos(a) - dy * Math.sin(a)), n(cy + dx * Math.sin(a) + dy * Math.cos(a))];
    };
    const kp = pin.parts[0];
    const keyPinTurns = below.indexOf(kp) >= 0;
    const lowerLines = en ? ['Key', 'pin'] : ['下ピン'];
    const step = Math.round(labelSize * 1.5);
    const lowerTop = 250 - (lowerLines.length - 1) * step;
    lowerLines.forEach(function (content, i) { text(svg, 228, lowerTop + i * step, content, { 'font-size': labelSize, 'text-anchor': 'end' }); });
    const mid = [cx - 6, Y((kp.top + kp.bottom) / 2)];
    const lowerAt = keyPinTurns ? turned(mid[0], mid[1]) : mid;
    const fromTop = lowerAt[1] < lowerTop - labelSize;
    line(svg, fromTop ? 214 : 232, fromTop ? lowerTop - labelSize + 1 : lowerTop - 8, lowerAt[0], lowerAt[1], { stroke: C.inkLower, 'stroke-width': 1.4 });
    if (reached) {
      const keyAt = turned(cx + 6, 262);
      text(svg, 274, 270, en ? 'Key' : '鍵', { 'font-size': labelSize });
      line(svg, 271, 262, keyAt[0], keyAt[1], { stroke: C.inkKey, 'stroke-width': 1.4 });
    }
    if (!tight) text(svg, 250, 426, en ? 'Pin ' + (selected + 1) + ', seen from the key side' : (selected + 1) + '番のピンの所を、鍵を入れる側から見た図', { 'font-size': 22, 'text-anchor': 'middle', fill: C.muted });
    return { masterIn: masterIn, masterOut: masterOut, aligned: pin.aligned };
  }

  // The front of the two-story hotel. Each door is a button: an open door
  // (a yellow leaf swung out, dark inside) opens with the current key; a
  // closed door (gray) does not. The door whose lock is shown has a thick
  // green frame and a tag. Colors of the building come from CSS variables so
  // that it does not glare in dark mode.
  const B = Object.freeze({
    roof: 'var(--bldg-roof, #8b5a3c)', roofEdge: 'var(--bldg-roof-edge, #5e3a22)', wall: 'var(--bldg-wall, #f3e9da)',
    wallEdge: 'var(--bldg-edge, #8a7560)', window: 'var(--bldg-window, #cfe2ea)', windowEdge: 'var(--bldg-window-edge, #8a9da4)',
    inside: 'var(--bldg-inside, #343a3c)', closed: 'var(--bldg-closed, #b4bcbf)', closedEdge: 'var(--bldg-closed-edge, #5f6b70)',
    text: 'var(--bldg-text, #172e36)', muted: 'var(--bldg-muted, #5b6866)', leaf: '#f2c14e', leafEdge: '#7d5f0e', pick: 'var(--bldg-pick, #087767)', rekey: 'var(--bldg-rekey, #a94025)', note: 'var(--bldg-note, #8a5a12)'
  });
  const DOOR_X = Object.freeze({ entrance: 122, 101: 230, 102: 365, 103: 505, 201: 230, 202: 365, 203: 505 });
  // Tags under doors: large enough to read on a 320px screen.
  const TAG_FONT = 30;
  const DOOR_W = 52, DOOR_H = 84, HIT_W = 106;
  const FLOOR_TOP = Object.freeze({ 2: 64, 1: 250 });
  function doorFloor(id) { return id === 'entrance' || id.charAt(0) === '1' ? 1 : 2; }
  function renderBuilding(svg, state) {
    const en = state.lang === 'en';
    const opened = state.opened || [];
    // static: a picture only (no buttons). tags: { door: { text, kind } } puts
    // a framed tag under a door: kind 'rekey' (red-brown) or 'note' (dashed).
    const still = Boolean(state.static), tags = state.tags || {};
    const focused = svg.contains(document.activeElement) ? document.activeElement.getAttribute('data-door') : null;
    // With tags the picture is a little taller: the entrance tag gets its own
    // row below the tags of the rooms, so every tag can be large.
    const tagged = Object.keys(tags).length > 0, EXTRA = tagged ? 44 : 0;
    reset(svg, 620, 440 + EXTRA, en ? 'Front of the hotel' : 'ホテルの正面の図',
      en ? 'Two floors: rooms 201 to 203 above, and the entrance and rooms 101 to 103 below. Open doors open with the current key.' : '2階に201〜203、1階に入口と101〜103があります。開いている扉は、いまの鍵で開く扉です。');
    svg.setAttribute('role', still ? 'img' : 'group');
    svg.querySelector(':scope > rect').setAttribute('fill', 'transparent');
    el(svg, 'polygon', { points: '10,66 310,8 610,66', fill: B.roof, stroke: B.roofEdge, 'stroke-width': 3, 'stroke-linejoin': 'round' });
    text(svg, 310, 54, 'HOTEL', { 'font-size': 30, 'font-weight': 700, 'text-anchor': 'middle', fill: '#ffffff', 'letter-spacing': 2 });
    el(svg, 'rect', { x: 30, y: 64, width: 560, height: 368 + EXTRA, fill: B.wall, stroke: B.wallEdge, 'stroke-width': 2.5 });
    line(svg, 30, 250, 590, 250, { stroke: B.wallEdge, 'stroke-width': 2.5 });
    if (!still) text(svg, 588, 98, en ? 'F2' : '2階', { 'font-size': 24, fill: B.muted, 'text-anchor': 'end' });
    if (!still) text(svg, 588, 284, en ? 'F1' : '1階', { 'font-size': 24, fill: B.muted, 'text-anchor': 'end' });
    [[125, 2], [295, 2], [435, 2], [565, 2], [565, 1]].forEach(function (w) {
      const y = FLOOR_TOP[w[1]] + 74;
      el(svg, 'rect', { x: w[0] - 20, y: y, width: 40, height: 40, fill: B.window, stroke: B.windowEdge, 'stroke-width': 2 });
      line(svg, w[0], y, w[0], y + 40, { stroke: B.windowEdge, 'stroke-width': 1.5 });
    });
    ['201', '202', '203', 'entrance', '101', '102', '103'].forEach(function (id) {
      const cx = DOOR_X[id], top = FLOOR_TOP[doorFloor(id)];
      const isOpen = opened.indexOf(id) >= 0, picked = state.lock === id;
      const wide = id === 'entrance';
      const w = wide ? 86 : DOOR_W, x0 = cx - w / 2, dTop = top + 48, dBottom = dTop + DOOR_H;
      const name = id === 'entrance' ? (en ? 'Entrance' : '入口') : id;
      const g = still ? el(svg, 'g', { 'data-door': id, 'data-open': String(isOpen), 'data-tag': tags[id] ? tags[id].kind : 'none' }) : el(svg, 'g', {
        class: 'door-target', role: 'button', tabindex: 0, 'data-door': id, 'data-open': String(isOpen), 'aria-pressed': String(picked),
        'aria-label': en ? (id === 'entrance' ? 'Entrance door' : 'Door of room ' + id) + (isOpen ? ' (this key opens it)' : ' (this key does not open it)') + (picked ? ', lock shown' : '')
          : name + 'の扉' + (isOpen ? '（この鍵で開く）' : '（この鍵では開かない）') + (picked ? '、中を見ている錠前' : '')
      });
      if (!still) el(g, 'rect', { class: 'door-hit', x: cx - HIT_W / 2, y: top + 8, width: HIT_W, height: 178, rx: 8, fill: 'transparent', stroke: 'none', 'pointer-events': 'all' });
      el(g, 'rect', { x: x0, y: dTop, width: w, height: DOOR_H, fill: isOpen ? B.inside : B.closed, stroke: isOpen ? B.inside : B.closedEdge, 'stroke-width': 2, 'data-part': 'doorway' });
      if (isOpen) {
        // The leaf swings out toward the viewer, so its free edge looks shorter.
        const leaf = function (hinge, dir, width) {
          const free = hinge + dir * width;
          el(g, 'polygon', { points: [hinge, dTop, free, dTop + 7, free, dBottom - 7, hinge, dBottom].map(n).join(' ').replace(/(\S+) (\S+)/g, '$1,$2'), fill: B.leaf, stroke: B.leafEdge, 'stroke-width': 2, 'stroke-linejoin': 'round', 'data-part': 'door-leaf' });
          el(g, 'circle', { cx: n(free - dir * 6), cy: n(dTop + DOOR_H / 2), r: 3, fill: B.leafEdge });
        };
        if (wide) { leaf(x0, 1, 26); leaf(x0 + w, -1, 26); } else leaf(x0, 1, 32);
      } else {
        if (wide) line(g, cx, dTop, cx, dBottom, { stroke: B.closedEdge, 'stroke-width': 2 });
        (wide ? [cx - 8, cx + 8] : [x0 + w - 9]).forEach(function (kx) { el(g, 'circle', { cx: kx, cy: dTop + DOOR_H / 2, r: 3.5, fill: B.closedEdge }); });
      }
      // The English word for the entrance is long: a little smaller, so it stays inside its frame.
      text(g, cx, top + 40, name, { 'font-size': en && wide ? (still ? 24 : 22) : still ? 30 : 26, 'font-weight': 700, 'text-anchor': 'middle', fill: picked ? B.pick : B.text, 'data-part': 'door-number' });
      if (picked) {
        el(g, 'rect', { x: cx - (wide ? 52 : 38), y: top + 12, width: wide ? 104 : 76, height: dBottom - top - 6, rx: 8, fill: 'none', stroke: B.pick, 'stroke-width': 6, 'data-part': 'door-picked' });
        const tag = en ? 'Lock shown' : '見ている錠前';
        const tw = en ? 156 : 166;
        el(g, 'rect', { x: cx - tw / 2, y: dBottom + 8, width: tw, height: 32, rx: 6, fill: B.pick });
        text(g, cx, dBottom + 32, tag, { 'font-size': 24, 'font-weight': 700, 'text-anchor': 'middle', fill: 'var(--bldg-tag-text, #ffffff)' });
      }
      const t = tags[id];
      if (t && !picked) {
        const rekey = t.kind === 'rekey', color = rekey ? B.rekey : B.note;
        el(g, 'rect', { x: cx - (wide ? 52 : 38), y: top + 12, width: wide ? 104 : 76, height: dBottom - top - 6, rx: 8, fill: 'none', stroke: color, 'stroke-width': rekey ? 6 : 4, 'stroke-dasharray': rekey ? 'none' : '10 6', 'data-part': 'door-tag-frame' });
        const fs = TAG_FONT, tw = Math.round(t.text.length * fs * (en ? .58 : 1) + 10);
        const ty = dBottom + 8 + (wide ? 44 : 0);
        el(g, 'rect', { x: cx - tw / 2, y: ty, width: tw, height: 36, rx: 6, fill: color, 'data-part': 'door-tag-box' });
        text(g, cx, ty + 27, t.text, { 'font-size': fs, 'font-weight': 700, 'text-anchor': 'middle', fill: '#ffffff', 'data-part': 'door-tag' });
      }
    });
    if (focused) { const again = svg.querySelector('[data-door="' + focused + '"]'); if (again) again.focus(); }
  }
  // Three keys side by side: how many room locks to rekey (red-brown) and how
  // many keys to make again (gold) when each one is lost. The row of the
  // current key is drawn strong; the others are pale. Both bars use the same
  // scale (9 = every key), so they can be compared.
  function renderLostBars(svg, state) {
    const en = state.lang === 'en';
    const rows = state.rows || [];
    const ROW = 122, MAX = 9, X0 = 100, LEN = 240, W = 420, PAD = 8;
    reset(svg, W, ROW * rows.length + 8, en ? 'Rekeying needed for each lost key' : '鍵をなくしたときの手間を3本で比べた図',
      rows.map(function (r) { return en ? r.name + ': ' + r.locks + (r.locks === 1 ? ' room lock, ' : ' room locks, ') + r.keys + (r.keys === 1 ? ' key' : ' keys') : r.name + '：錠前' + r.locks + 'つ、鍵' + r.keys + '本'; }).join(en ? '. ' : '。'));
    rows.forEach(function (r, i) {
      const y = 20 + i * ROW;
      const g = el(svg, 'g', { opacity: r.current || !state.anyCurrent ? 1 : .42, 'data-row': i, 'data-current': String(Boolean(r.current)) });
      // The frame of the current row keeps PAD of room around everything in it.
      if (r.current) el(g, 'rect', { x: 2, y: y - 18, width: W - 4, height: ROW - 6, rx: 10, fill: 'none', stroke: C.good, 'stroke-width': 4, 'data-part': 'bars-frame' });
      text(g, 16, y + 22, r.name, { 'font-size': 22, 'font-weight': 700, 'data-part': 'bars-content' });
      [[r.locks, en ? 'Locks' : '錠前', '#a94025', '#6e2814', 34], [r.keys, en ? 'Keys' : '鍵', C.key, C.keyEdge, 62]].forEach(function (b) {
        text(g, 16, y + b[4] + 18, b[1], { 'font-size': 20, fill: C.muted, 'data-part': 'bars-content' });
        el(g, 'rect', { x: X0, y: y + b[4], width: n(LEN * b[0] / MAX), height: 22, rx: 4, fill: b[2], stroke: b[3], 'stroke-width': 1.5, 'data-part': 'bars-content' });
        text(g, X0 + LEN * b[0] / MAX + 8, y + b[4] + 19, String(b[0]), { 'font-size': 22, 'font-weight': 700, 'data-part': 'bars-content' });
      });
    });
  }
  // The keys made only of 1, 3, and 5, sorted by how many room doors each
  // opens. rows: [{ rooms, count }]. multi: { count, handed } for the rows of
  // two or more, marked with a bracket and a line under the bars.
  const ROOM_COLORS = { 0: ['#e3e8e7', '#5b6866'], 1: ['#a9d4cf', '#3f7f77'], 2: ['#f0a868', '#9a5a1c'], 3: ['#9a3412', '#6e2814'] };
  function renderRoomBars(svg, state) {
    const en = state.lang === 'en';
    const rows = state.rows || [], multi = state.multi || { count: 0, handed: 0 };
    const ROW = 52, X0 = 118, LEN = 330, W = 600, TOP = 14, F = 26;
    const max = Math.max.apply(null, rows.map(function (r) { return r.count; }).concat(1));
    const H = TOP + ROW * rows.length + 96;
    reset(svg, W, H, en ? 'Keys by the number of room doors they open' : '開けられる部屋の枚数で分けた鍵の数',
      rows.map(function (r) { return en ? r.rooms + (r.rooms === 1 ? ' door: ' : ' doors: ') + r.count : r.rooms + '枚：' + r.count + '通り'; }).join(en ? ', ' : '、'));
    let first = null, lastY = null;
    rows.forEach(function (r, i) {
      const y = TOP + i * ROW, colors = ROOM_COLORS[Math.min(r.rooms, 3)];
      const g = el(svg, 'g', { 'data-part': 'room-bar', 'data-rooms': r.rooms, 'data-count': r.count, 'data-multi': String(r.rooms >= 2) });
      text(g, X0 - 14, y + 34, en ? r.rooms + (r.rooms === 1 ? ' door' : ' doors') : r.rooms + '枚', { 'font-size': F, 'font-weight': 700, 'text-anchor': 'end' });
      const len = Math.max(4, LEN * r.count / max);
      el(g, 'rect', { x: X0, y: y + 10, width: n(len), height: 32, rx: 4, fill: colors[0], stroke: colors[1], 'stroke-width': 1.5 });
      text(g, X0 + len + 10, y + 35, en ? String(r.count) : r.count + '通り', { 'font-size': F, 'font-weight': 700, 'data-part': 'room-bar-count' });
      if (r.rooms >= 2) { if (first === null) first = y + 8; lastY = y + 44; }
    });
    if (first !== null) {
      // A bracket to the right of the rows of two or more doors.
      const bx = W - 22;
      el(svg, 'path', { d: 'M' + (bx - 14) + ' ' + first + 'H' + bx + 'V' + lastY + 'H' + (bx - 14), fill: 'none', stroke: ROOM_COLORS[3][0], 'stroke-width': 4, 'data-part': 'multi-bracket' });
      const y = TOP + ROW * rows.length + 34;
      text(svg, 16, y, en ? '2 or more doors: ' + multi.count : '2枚以上：' + multi.count + '通り', { 'font-size': F, 'font-weight': 700, 'data-part': 'multi-total' });
      text(svg, 16, y + 40, en ? '(' + multi.handed + ' handed out + ' + (multi.count - multi.handed) + ' never handed out)' : '（配った鍵' + multi.handed + '通り＋配っていない' + (multi.count - multi.handed) + '通り）', { 'font-size': F, 'data-part': 'multi-split' });
    }
  }
  // items: [{ cuts: [low, high], lift, title }]. parts: name the parts and the
  // breaks. gap: a bracket for the master pin's length (the gap between the cuts).
  function renderStacks(svg, state) {
    const core = root.MasterCore;
    const en = state.lang === 'en';
    const items = state.items || [];
    const W = Math.max(460, 230 * items.length + 40), S = 11, top = 34;
    const Y = function (h) { return top + (24 - h) * S; };
    reset(svg, W, Y(-1) + 46, '', '');
    svg.removeAttribute('aria-labelledby');
    svg.querySelector(':scope > rect').setAttribute('fill', C.bg);
    line(svg, 8, Y(core.H), W - 8, Y(core.H), { stroke: C.shear, 'stroke-width': 2, 'stroke-dasharray': '7 5', 'data-part': 'stack-shear' });
    items.forEach(function (it, i) {
      const x = 120 + i * 230;
      const s = core.stack(it.cuts, it.lift);
      el(svg, 'rect', { x: x - 16, y: Y(24), width: 32, height: (24 - it.lift + 0.5) * S, rx: 3, fill: C.chamber, stroke: C.chamberEdge, 'stroke-width': 1 });
      el(svg, 'rect', { x: x - 30, y: Y(core.H), width: 60, height: (core.H - it.lift + 1) * S, fill: C.plug, opacity: .9 });
      const driver = s.parts[s.parts.length - 1];
      spring(svg, x, Y(24), Y(driver.top), 8);
      el(svg, 'rect', { x: x - 11, y: Y(driver.top), width: 22, height: core.TOP_LENGTH * S, rx: 2, fill: C.upper, stroke: C.upperEdge, 'stroke-width': 1.6 });
      s.parts.slice(1, -1).forEach(function (p) { masterPin(svg, x, Y(p.bottom), Y(p.top), 11); });
      keyPin(svg, x, Y(s.parts[0].top), Y(s.parts[0].bottom), 11);
      if (s.alignedBreak !== null) line(svg, x - 16, Y(core.H), x + 16, Y(core.H), { stroke: C.good, 'stroke-width': 4, 'data-part': 'stack-aligned' });
      const m = s.parts[1];
      if (state.gap && m) {
        const bx = x + 26;
        line(svg, bx, Y(m.top), bx, Y(m.bottom), { stroke: C.masterEdge, 'stroke-width': 2 });
        line(svg, bx - 5, Y(m.top), bx + 5, Y(m.top), { stroke: C.masterEdge, 'stroke-width': 2 });
        line(svg, bx - 5, Y(m.bottom), bx + 5, Y(m.bottom), { stroke: C.masterEdge, 'stroke-width': 2 });
        text(svg, bx + 10, Y(m.bottom) + 20, (en ? 'Length ' : '長さ') + (m.top - m.bottom), { 'font-size': 22, 'font-weight': 700, fill: C.masterEdge, 'data-part': 'stack-gap' });
      }
      if (state.parts) {
        const tag = function (y, words, color) { line(svg, x + 13, y, x + 30, y, { stroke: color, 'stroke-width': 1.4 }); text(svg, x + 34, y + 7, words, { 'font-size': 22, 'font-weight': 700, fill: color }); };
        tag((Y(driver.top) + Y(driver.bottom)) / 2, en ? 'Driver pin' : '上ピン', C.upperEdge);
        tag((Y(m.top) + Y(m.bottom)) / 2, en ? 'Master pin' : 'マスターピン', C.masterEdge);
        tag((Y(s.parts[0].top) + Y(s.parts[0].bottom)) / 2 + 8, en ? 'Key pin' : '下ピン', C.lowerEdge);
      }
      text(svg, x, Y(-1) + 32, it.title, { 'font-size': 22, 'text-anchor': 'middle', 'font-weight': 700, 'data-part': 'stack-title' });
    });
    text(svg, 10, 24, en ? 'Shear line: purple dashes' : '紫の点線：シアライン', { 'font-size': 22, fill: C.shear });
  }
  // How the five places of a room key are shared between the floor and the
  // room: the blade of the room 101 key with its cuts, a band for the floor
  // places and a band for the room places, the two counts, and a grid of
  // floors × rooms. With the split this hotel uses, its 2 floors × 3 rooms
  // are drawn strong.
  const BAND = Object.freeze({ floor: '#5b3c81', room: '#2e6b3a' });
  // Words in the band colors, lighter in the dark theme.
  const BAND_TEXT = Object.freeze({ floor: 'var(--diagram-floor-text, #5b3c81)', room: 'var(--diagram-room-text, #2e6b3a)' });
  function renderFloorSplit(svg, state) {
    const core = root.MasterCore;
    const en = state.lang === 'en';
    const n = state.floors;
    const split = core.floorSplit(n);
    const cuts = core.keyById('101').cuts;
    const W = 520, sx = 2.6, sy = sx * 8 / 3, kx = 170, base = 140, FS = 24;
    reset(svg, W, 600, '', '');
    svg.removeAttribute('aria-labelledby');
    svg.setAttribute('data-floors', n);
    keyShape(svg, cuts, kx, base, sx, sy, { small: true });
    const px = function (i) { return kx + core.POSITIONS[i] * sx; };
    cuts.forEach(function (c, i) { text(svg, px(i), 192, String(c), { 'font-size': 28, 'font-weight': 700, 'text-anchor': 'middle', 'data-part': 'split-digit' }); });
    [['floor', 0, n], ['room', n, 5]].forEach(function (b) {
      const x1 = px(b[1]) - 28, x2 = px(b[2] - 1) + 28;
      const g = el(svg, 'g', { 'data-part': 'split-band', 'data-band': b[0], 'data-from': b[1] + 1, 'data-to': b[2] });
      el(g, 'rect', { x: x1, y: 204, width: x2 - x1, height: 34, rx: 8, fill: BAND[b[0]] });
      text(g, (x1 + x2) / 2, 228, b[0] === 'floor' ? (en ? 'Floor' : '階') : (en ? 'Room' : '部屋'), { 'font-size': FS, 'font-weight': 700, 'text-anchor': 'middle', fill: '#ffffff' });
    });
    // Each place has 2 ways (1 or 5): 2×2 = 4 for two places, written as it is multiplied.
    const times = function (k, total) { return k === 1 ? (en ? String(total) : total + '通り') : (en ? Array(k).fill(2).join('×') + ' = ' + total : Array(k).fill(2).join('×') + '＝' + total + '通り'); };
    const places = function (k) { return en ? ' (' + k + (k === 1 ? ' place)' : ' places)') : '（' + k + 'か所）'; };
    text(svg, 12, 276, en ? 'Floor: ' + times(n, split.floors) + places(n) : '階：' + times(n, split.floors) + places(n), { 'font-size': FS, fill: BAND_TEXT.floor, 'font-weight': 700, 'data-part': 'split-floors' });
    text(svg, 12, 308, en ? 'Room: ' + times(5 - n, split.rooms) + places(5 - n) : '部屋：' + times(5 - n, split.rooms) + places(5 - n), { 'font-size': FS, fill: BAND_TEXT.room, 'font-weight': 700, 'data-part': 'split-rooms' });
    // The grid: one row for each floor (the top floor on top), one square for each room.
    const F = split.floors, R = split.rooms, top = 330, maxW = W - 24, maxH = 220;
    const cell = Math.min(maxW / R, maxH / F, 44), gap = Math.max(2, cell * 0.12);
    const gx = (W - cell * R) / 2;
    const hotel = n === core.FLOOR_POSITIONS;
    for (let f = 0; f < F; f += 1) for (let r = 0; r < R; r += 1) {
      const used = hotel && f < 2 && r < 3;
      el(svg, 'rect', { x: n2(gx + r * cell + gap / 2), y: n2(top + (F - 1 - f) * cell + gap / 2), width: n2(cell - gap), height: n2(cell - gap), rx: Math.min(4, cell / 6), fill: used ? BAND.room : '#e3e8e7', stroke: used ? '#173d1e' : '#9aaeb7', 'stroke-width': 1, 'data-part': 'split-room', 'data-used': String(used) });
    }
    const bottom = top + F * cell + 34;
    text(svg, W / 2, bottom, en ? F + ' floors × ' + R + ' rooms per floor' : F + '階分×1階あたり' + R + '部屋', { 'font-size': FS, 'text-anchor': 'middle', 'font-weight': 700 });
    if (hotel) text(svg, W / 2, bottom + 32, en ? 'Dark: the 2 floors × 3 rooms used' : '濃い四角：このホテルが使う2階×3部屋', { 'font-size': 24, 'text-anchor': 'middle', fill: BAND_TEXT.room, 'font-weight': 700 });
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + n2(bottom + (hotel ? 46 : 16)));
    svg.querySelector(':scope > rect').setAttribute('height', n2(bottom + 46));
  }
  function n2(v) { return Number(v.toFixed(2)); }
  // A small key for the key cards.
  function renderKeyIcon(svg) {
    reset(svg, 44, 28, '', '');
    svg.setAttribute('aria-hidden', 'true');
    svg.removeAttribute('aria-labelledby');
    svg.querySelector(':scope > rect').setAttribute('fill', 'transparent');
    el(svg, 'path', { d: 'M 18 11 L 41 11 L 41 15 L 38 15 L 38 18 L 35 18 L 35 15 L 31 15 L 31 19 L 28 19 L 28 15 L 18 15 Z', fill: C.key, stroke: C.keyEdge, 'stroke-width': 1.3, 'stroke-linejoin': 'round' });
    el(svg, 'circle', { cx: 11, cy: 13, r: 9, fill: C.key, stroke: C.keyEdge, 'stroke-width': 1.3 });
    el(svg, 'circle', { cx: 9, cy: 13, r: 3, fill: 'var(--surface, #ffffff)', stroke: C.keyEdge, 'stroke-width': 1 });
  }

  const api = { renderSide: renderSide, renderFront: renderFront, renderBuilding: renderBuilding, renderLostBars: renderLostBars, renderRoomBars: renderRoomBars, renderStacks: renderStacks, renderFloorSplit: renderFloorSplit, renderKeyIcon: renderKeyIcon, COLORS: C, VIEW: VIEW };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.MasterDiagrams = api;
}(typeof globalThis === 'object' ? globalThis : this));
