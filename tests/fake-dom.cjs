'use strict';
// A small stand-in for a browser, enough to run the whole page (core.js,
// diagrams.js, content.js, app.js) in Node and check its state after clicks,
// keys, and pointer moves. Not a full DOM: only what the page uses.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
// MK_ROOT: run the same checks against another copy of the page (to see a check fail before a fix).
const PAGE = process.env.MK_ROOT || ROOT;

function load(options) {
  const opts = Object.assign({ search: '', storage: {} }, options);
  const listeners = new WeakMap();
  let doc = null;

  class EventTarget0 {
    addEventListener(type, fn) {
      if (!listeners.has(this)) listeners.set(this, {});
      const all = listeners.get(this);
      (all[type] = all[type] || []).push(fn);
    }
    removeEventListener(type, fn) {
      const all = listeners.get(this);
      if (all && all[type]) all[type] = all[type].filter(f => f !== fn);
    }
    listenerCount(type) { const all = listeners.get(this); return all && all[type] ? all[type].length : 0; }
    dispatchEvent(event) {
      if (!event.target) event.target = this;
      let node = this;
      const chain = [];
      while (node) { chain.push(node); node = node.parentNode || (node === doc ? win : null); }
      for (const n of chain) {
        event.currentTarget = n;
        const all = listeners.get(n);
        if (all && all[event.type]) for (const fn of all[event.type].slice()) fn.call(n, event);
        if (event.stopped || !event.bubbles) break;
      }
      return !event.defaultPrevented;
    }
  }

  class Event0 {
    constructor(type, init) { Object.assign(this, { bubbles: false }, init || {}); this.type = type; this.defaultPrevented = false; }
    preventDefault() { this.defaultPrevented = true; }
    stopPropagation() { this.stopped = true; }
  }

  class Text0 extends EventTarget0 {
    constructor(text) { super(); this.nodeType = 3; this.data = String(text); this.parentNode = null; }
    get textContent() { return this.data; }
    set textContent(v) { this.data = String(v); }
    remove() { if (this.parentNode) this.parentNode._drop(this); }
  }

  // Simple selectors: tag, #id, .class, [attr], [attr="v"], :hover, lists with
  // commas, and descendants with spaces; ":scope > tag" for direct children.
  function parseCompound(s) {
    const parts = { tag: null, id: null, classes: [], attrs: [], hover: false };
    const re = /([a-zA-Z][\w-]*)|#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]|(:hover)/g;
    let m;
    while ((m = re.exec(s))) {
      if (m[1]) parts.tag = m[1].toLowerCase();
      else if (m[2]) parts.id = m[2];
      else if (m[3]) parts.classes.push(m[3]);
      else if (m[4]) parts.attrs.push([m[4], m[5]]);
      else if (m[6]) parts.hover = true;
    }
    return parts;
  }
  function matchCompound(el, c) {
    if (!(el instanceof Element0)) return false;
    if (c.tag && el.tagName.toLowerCase() !== c.tag) return false;
    if (c.id && el.getAttribute('id') !== c.id) return false;
    const cls = (el.getAttribute('class') || '').split(/\s+/);
    if (c.classes.some(k => !cls.includes(k))) return false;
    if (c.attrs.some(([k, v]) => !el.hasAttribute(k) || (v !== undefined && el.getAttribute(k) !== v))) return false;
    if (c.hover) return false;
    return true;
  }
  function matchSelector(el, sel) {
    return sel.split(',').some(one => {
      const chain = one.trim().split(/\s+/).map(parseCompound);
      if (!matchCompound(el, chain[chain.length - 1])) return false;
      let k = chain.length - 2, node = el.parentNode;
      while (k >= 0 && node) { if (matchCompound(node, chain[k])) k -= 1; node = node.parentNode; }
      return k < 0;
    });
  }

  class Element0 extends EventTarget0 {
    constructor(tag, ns) {
      super();
      this.nodeType = 1; this.tagName = tag; this.namespaceURI = ns || null;
      this.attrs = new Map(); this.childNodes = []; this.parentNode = null;
      this.value = ''; this.disabled = false; this.open = false;
      const self = this;
      this.dataset = new Proxy({}, {
        get: (_, k) => typeof k === 'string' ? self.getAttribute('data-' + k.replace(/[A-Z]/g, c => '-' + c.toLowerCase())) ?? undefined : undefined,
        set: (_, k, v) => { self.setAttribute('data-' + k.replace(/[A-Z]/g, c => '-' + c.toLowerCase()), v); return true; }
      });
      this.classList = {
        add: (...ks) => { const s = new Set(self._classes()); ks.forEach(k => s.add(k)); self.setAttribute('class', [...s].join(' ')); },
        remove: (...ks) => { self.setAttribute('class', self._classes().filter(k => !ks.includes(k)).join(' ')); },
        toggle: (k, on) => { const has = self._classes().includes(k); const want = on === undefined ? !has : Boolean(on); if (want) self.classList.add(k); else self.classList.remove(k); return want; },
        contains: k => self._classes().includes(k)
      };
    }
    _classes() { return (this.getAttribute('class') || '').split(/\s+/).filter(Boolean); }
    get id() { return this.getAttribute('id') || ''; }
    set id(v) { this.setAttribute('id', v); }
    get className() { return this.getAttribute('class') || ''; }
    set className(v) { this.setAttribute('class', v); }
    get hidden() { return this.hasAttribute('hidden'); }
    set hidden(v) { if (v) this.setAttribute('hidden', ''); else this.removeAttribute('hidden'); }
    get tabIndex() { const v = this.getAttribute('tabindex'); return v === null ? -1 : Number(v); }
    set tabIndex(v) { this.setAttribute('tabindex', v); }
    get lang() { return this.getAttribute('lang') || ''; }
    set lang(v) { this.setAttribute('lang', v); }
    get content() { return this.getAttribute('content'); }
    set content(v) { this.setAttribute('content', v); }
    setAttribute(k, v) { this.attrs.set(k, String(v)); }
    getAttribute(k) { return this.attrs.has(k) ? this.attrs.get(k) : null; }
    hasAttribute(k) { return this.attrs.has(k); }
    removeAttribute(k) { this.attrs.delete(k); }
    get textContent() { return this.childNodes.map(c => c.textContent).join(''); }
    set textContent(v) { this.replaceChildren(); if (v !== '') this.append(String(v)); }
    get children() { return this.childNodes.filter(c => c instanceof Element0); }
    _drop(child) { this.childNodes = this.childNodes.filter(c => c !== child); child.parentNode = null; }
    _adopt(child) {
      if (typeof child === 'string') child = new Text0(child);
      if (child instanceof Fragment0) { const kids = child.childNodes.slice(); child.childNodes = []; return kids.map(k => this._adopt(k)); }
      if (child.parentNode) child.parentNode._drop(child);
      child.parentNode = this;
      return [child];
    }
    appendChild(child) { this.childNodes.push(...this._adopt(child)); return child; }
    append(...kids) { kids.forEach(k => this.appendChild(k)); }
    insertBefore(child, ref) {
      const kids = this._adopt(child);
      const at = ref ? this.childNodes.indexOf(ref) : -1;
      if (at < 0) this.childNodes.push(...kids); else this.childNodes.splice(at, 0, ...kids);
      return child;
    }
    replaceChildren(...kids) { this.childNodes.slice().forEach(c => this._drop(c)); this.append(...kids); }
    remove() { if (this.parentNode) this.parentNode._drop(this); }
    contains(node) { while (node) { if (node === this) return true; node = node.parentNode; } return false; }
    _all() { const out = []; this._find(e => { out.push(e); return false; }); return out; }
    // Depth first, in document order; stops at the first element for which fn is true.
    _find(fn) {
      const stack = this.childNodes.slice().reverse();
      while (stack.length) {
        const n = stack.pop();
        if (!(n instanceof Element0)) continue;
        if (fn(n)) return n;
        for (let i = n.childNodes.length - 1; i >= 0; i -= 1) stack.push(n.childNodes[i]);
      }
      return null;
    }
    matches(sel) { return matchSelector(this, sel); }
    closest(sel) { let n = this; while (n instanceof Element0) { if (n.matches(sel)) return n; n = n.parentNode; } return null; }
    querySelectorAll(sel) {
      const scoped = sel.match(/^:scope > (.+)$/);
      if (scoped) return this.children.filter(c => c.matches(scoped[1]));
      return this._all().filter(c => c.matches(sel));
    }
    querySelector(sel) {
      if (/^:scope/.test(sel)) return this.querySelectorAll(sel)[0] || null;
      return this._find(c => c.matches(sel));
    }
    focus() { doc.activeElement = this; }
    blur() { if (doc.activeElement === this) doc.activeElement = doc.body; }
    click() { this.dispatchEvent(new Event0('click', { bubbles: true })); }
    getBoundingClientRect() { return { x: 0, y: 0, top: 0, left: 0, width: 100, height: 100, right: 100, bottom: 100 }; }
    get clientWidth() { return 600; }
    get clientHeight() { return 400; }
    get offsetHeight() { return 40; }
    scrollIntoView() {}
    showModal() { this.open = true; }
    close() { this.open = false; }
    // SVG
    getComputedTextLength() { return this.textContent.length * 7; }
    createSVGPoint() { return { x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y }; } }; }
    getScreenCTM() { return { inverse: () => ({}) }; }
    setPointerCapture(id) { this._capture = id; }
    hasPointerCapture(id) { return this._capture === id; }
    releasePointerCapture(id) { if (this._capture === id) this._capture = undefined; }
  }
  class Fragment0 extends Element0 { constructor() { super('#fragment'); } }

  // Media queries that a test can turn on and off.
  const media = {};
  function matchMedia(q) {
    if (!media[q]) {
      const mq = { media: q, matches: Boolean(opts.media && opts.media[q]), fns: [], addEventListener(_, fn) { this.fns.push(fn); } };
      media[q] = mq;
    }
    return media[q];
  }
  function setMedia(q, on) { const mq = matchMedia(q); mq.matches = on; mq.fns.forEach(fn => fn({ matches: on })); }

  // Animation frames and time run only when a test steps them.
  let clock = 0, frames = [], frameId = 0;
  function requestAnimationFrame(fn) { frameId += 1; frames.push({ id: frameId, fn }); return frameId; }
  function cancelAnimationFrame(id) { frames = frames.filter(f => f.id !== id); }
  function step(ms) {
    const end = clock + ms;
    while (clock < end) {
      clock = Math.min(end, clock + 16);
      const now = frames; frames = [];
      now.forEach(f => f.fn(clock));
    }
  }

  const storage = new Map(Object.entries(opts.storage));
  const localStorage = { getItem: k => storage.has(k) ? storage.get(k) : null, setItem: (k, v) => storage.set(k, String(v)), removeItem: k => storage.delete(k) };
  const location = { href: 'http://127.0.0.1/index.html' + opts.search, search: opts.search };
  const history = {
    state: null,
    replaceState(state, _, url) { this.state = state; const u = new URL(url, location.href); location.href = u.href; location.search = u.search; }
  };

  const win = new EventTarget0();
  doc = new Element0('#document');
  doc.documentElement = new Element0('html');
  doc.appendChild(doc.documentElement);
  const head = new Element0('head'), body = new Element0('body');
  doc.documentElement.append(head, body);
  const meta = new Element0('meta'); meta.setAttribute('name', 'description'); head.append(meta);
  const appRoot = new Element0('div'); appRoot.setAttribute('id', 'app'); body.append(appRoot);
  doc.body = body; doc.activeElement = body; doc.title = ''; doc.hidden = false;
  doc.getElementById = id => doc._find(e => e.attrs.get('id') === id);
  doc.createElement = tag => new Element0(tag);
  doc.createElementNS = (ns, tag) => new Element0(tag, ns);
  doc.createTextNode = t => new Text0(t);
  doc.createDocumentFragment = () => new Fragment0();

  class DOMPoint0 { constructor(x, y) { this.x = x; this.y = y; } matrixTransform() { return { x: this.x, y: this.y }; } }
  class PointerEvent0 extends Event0 {}
  class KeyboardEvent0 extends Event0 {}

  const context = {
    document: doc, window: win, location, history, localStorage, matchMedia, requestAnimationFrame, cancelAnimationFrame,
    performance: { now: () => clock }, setTimeout, clearTimeout, URL, URLSearchParams, DOMPoint: DOMPoint0,
    Event: Event0, PointerEvent: PointerEvent0, KeyboardEvent: KeyboardEvent0, console,
    scrollTo() {}, scrollY: 0,
    addEventListener: (t, f) => win.addEventListener(t, f), removeEventListener: (t, f) => win.removeEventListener(t, f)
  };
  context.globalThis = context;
  vm.createContext(context);
  for (const file of ['core.js', 'diagrams.js', 'content.js', 'app.js']) {
    vm.runInContext(fs.readFileSync(path.join(PAGE, file), 'utf8'), context, { filename: file });
  }

  const $ = id => doc.getElementById(id);
  const fire = (target, type, init) => target.dispatchEvent(new Event0(type, Object.assign({ bubbles: true }, init)));
  const key = (target, k) => fire(target, 'keydown', { key: k });
  return { doc, win, $, fire, key, step, setMedia, location, storage, context };
}

module.exports = { load };
