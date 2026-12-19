(function () {
  'use strict';
  const C = globalThis.MasterCore, D = globalThis.MasterDiagrams, T = globalThis.MasterContent;
  const $ = id => document.getElementById(id);
  const STORE = 'master-keying-';
  // The tabs: id, name (Japanese, English), and the short name shown on
  // narrow screens (Japanese, English). The full name is always read aloud.
  const TABS = [
    ['key', '鍵で|開ける', 'Open with a key', '鍵', 'Key'],
    ['doors', '鍵と扉', 'Keys and doors', '扉', 'Doors'],
    ['count', '鍵違いを|数える', 'Count the keys', '数える', 'Count'],
    ['learn', '座学', 'Learn', '座学', 'Learn'],
    ['quiz', '確認問題', 'Quiz', '問題', 'Quiz']
  ];
  // The three keys of the "Keys and doors" tab, and the choices for the
  // question in step 2: their numbers of room locks to rekey (worked out by
  // the core), and 7, every door counting the entrance.
  const STEP_KEYS = ['gmk', 'mk1', '101'];
  const ANSWERS = [...new Set([...STEP_KEYS.map(id => C.lostKey(id).locks.length), C.LOCKS.length])].sort((a, b) => a - b);
  // Choices for the question in step 4, from the core: the keys handed out
  // that open two or more rooms, the keys that open one room lock, the keys
  // that open two or more rooms (the answer), and those that open any room.
  const CENSUS = C.census();
  // A room key that used 3 at pin 1 (not one of this hotel's keys): it would also open 101.
  const THREE_KEY = [3, 1, 1, 1, 5];
  const FLAT_COUNT = C.mapCells().flat().length;
  // The one height a building key can have when room keys use 1 and 5 with gaps of 2 or more.
  const GMK_HEIGHT = C.GMK[0];
  const EXAMPLE4 = '33115', EXAMPLE4_ROOMS = C.doorsOpenedBy(C.parseCuts('33115')).filter(l => l !== C.ENTRANCE);
  const ANSWERS4 = [...new Set([C.KEYS.filter(k => k.kind !== 'change').length, C.openingCount('101'), CENSUS.twoOrMore, CENSUS.someRoom])].sort((a, b) => a - b);
  const read = (key, allowed, fallback) => {
    try { const v = localStorage.getItem(STORE + key); return allowed.includes(v) ? v : fallback; } catch (_) { return fallback; }
  };
  const urlLang = new URLSearchParams(location.search).get('lang');
  const state = {
    lang: ['ja', 'en'].includes(urlLang) ? urlLang : read('lang', ['ja', 'en'], 'ja'),
    theme: read('theme', ['light', 'dark'], matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
    speed: read('speed', ['slow', 'normal', 'fast'], 'normal'),
    tab: 'key',
    // The key in the "Open with a key" tab. The same cuts are shown in the
    // table and the map of the "Keys and doors" tab.
    lock: '101', cuts: C.GMK.slice(), otherIndex: 0,
    // At first the manager's key is all the way in the lock of room 101.
    insertion: 1, angle: 0, phase: null, selected: 2, view: 'side', note: null,
    open: { legend: false, slow: false, edit: false, table: false, map: false, doorsLegend: false, countMore: false, countWords: false },
    step1: null, answer: null, example: -1, door: null, answer4: null, view4: 'bars',
    // Questions: wrong choices so far, whether solved, and whether the first choice was right.
    quiz: T.quiz('ja').map(() => ({ wrong: [], right: false, first: null })),
    // The count tab: which steps have been counted, and the places for the floor.
    counted: [false, false, false], countLocks: false, floors: null
  };
  const DURATION = { in: { slow: 4000, normal: 1500, fast: 700 }, turn: { slow: 1600, normal: 800, fast: 400 } };
  const TURN = 35;
  let raf = 0, last = null, drag = null, buildingSig = '';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 1024px)');
  // From this width the pictures of whole locks are drawn larger, with smaller labels.
  const figWide = matchMedia('(min-width: 600px)');
  const small = matchMedia('(max-width: 359px)');
  // Below this width, whole locks that can be lifted are cut closer so they are drawn larger.
  const narrowFig = matchMedia('(max-width: 599px)');
  const tightFront = matchMedia('(max-width: 389px)');
  const U = (ja, en) => state.lang === 'ja' ? ja : en;
  const save = name => { try { localStorage.setItem(STORE + name, state[name]); } catch (_) {} };
  // A ?lang= in the address wins over the saved language, so it follows a switch.
  const syncUrlLang = () => {
    try {
      const url = new URL(location.href);
      if (!url.searchParams.has('lang') || url.searchParams.get('lang') === state.lang) return;
      url.searchParams.set('lang', state.lang);
      history.replaceState(history.state, '', url.href);
    } catch (_) {}
  };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fmt = v => v.toLocaleString('en-US');

  // Build elements without HTML strings. A string child becomes text; | in
  // it becomes a place where the line may break (<wbr>).
  function phrase(value) {
    if (!value.includes('|')) return document.createTextNode(value);
    const frag = document.createDocumentFragment();
    value.split('|').forEach((part, i) => { if (i) frag.append(document.createElement('wbr')); frag.append(part); });
    return frag;
  }
  function h(tag, attrs, ...kids) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') node.className = v;
      else node.setAttribute(k, v === true ? '' : String(v));
    }
    for (const kid of kids.flat(Infinity)) {
      if (kid === null || kid === undefined || kid === false) continue;
      node.append(typeof kid === 'string' ? phrase(kid) : kid);
    }
    return node;
  }
  const svgEl = (id, cls) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.id = id; if (cls) s.setAttribute('class', cls); s.setAttribute('role', 'img'); return s; };
  const btn = (id, label, cls, extra) => h('button', Object.assign({ type: 'button', id, class: cls || null }, extra || {}), label);
  const fill = (id, ...kids) => $(id).replaceChildren(...kids.flat(Infinity).filter(k => k !== null && k !== undefined && k !== false).map(k => typeof k === 'string' ? phrase(k) : k));
  const setText = (id, value) => { const node = $(id); if (node.textContent !== value) node.textContent = value; };
  const plain = v => v.replace(/\|/g, '');

  // Names.
  const lockName = lock => lock === C.ENTRANCE ? U('入口', 'Entrance') : lock;
  // The same inside an English sentence or list: "the entrance".
  const lockWord = lock => lock === C.ENTRANCE ? U('入口', 'the entrance') : lock;
  const keyName = id => {
    const k = C.keyById(id);
    if (k.kind === 'gmk') return U('全館の鍵', 'building key');
    if (k.kind === 'mk') return U(k.floor + '階の鍵', 'floor ' + k.floor + ' key');
    return U(k.room + 'の鍵', 'room ' + k.room + ' key');
  };
  const keyRole = id => {
    const k = C.keyById(id);
    if (k.kind === 'gmk') return U('全館の鍵（支配人）', 'Building key (manager)');
    if (k.kind === 'mk') return U(k.floor + '階の鍵（清掃係）', 'Floor ' + k.floor + ' key (cleaner)');
    return U(k.room + 'の鍵（客）', 'Room ' + k.room + ' key (guest)');
  };
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const currentName = () => { const k = C.keyOfCuts(state.cuts); return k ? cap(keyName(k.id)) : U('配っていない鍵', 'A key never handed out'); };
  const listJa = items => items.join('・');
  const listEn = items => items.length < 3 ? items.join(' and ') : items.slice(0, -1).join(', ') + ', and ' + items[items.length - 1];
  const list = items => U(listJa(items), listEn(items));
  const pinList = nums => state.lang === 'ja' ? nums.join('・') + '番' : (nums.length === 1 ? 'pin ' : 'pins ') + listEn(nums.map(String));

  // The keys behind the four buttons of the "Open with a key" tab, for the
  // chosen lock: its room key, its floor key, the building key, and the
  // keys of other people (another room or the other floor), in turn.
  function choices(lock) {
    const room = lock === C.ENTRANCE ? '101' : lock;
    const floor = 'mk' + C.roomById(room).floor;
    const others = C.KEYS.filter(k => k.id !== room && k.id !== floor && k.id !== 'gmk').map(k => k.id);
    return { room, floor, gmk: 'gmk', others };
  }
  const otherKey = () => { const o = choices(state.lock).others; return o[state.otherIndex % o.length]; };

  // ---------- Building the page ----------
  function shell() {
    document.documentElement.lang = state.lang;
    document.documentElement.dataset.theme = state.theme;
    document.title = 'Master Keying Explorer — ' + U('マスターキーシステムのシミュレーター', 'A master key system simulator');
    document.querySelector('meta[name="description"]').content = U('1つの錠前が何本の鍵で開くか、1本の鍵がどの扉まで開けるかがわかる、マスターキーシステムのシミュレーターです。', 'A master key system simulator. See how many keys open one lock, and how many doors one key opens.');
    const app = $('app');
    app.replaceChildren(
      h('header', null, h('div', { class: 'header-inner' },
        h('div', { class: 'header-copy' },
          h('h1', null, 'Master Keying Explorer'),
          h('p', { class: 'subtitle' }, U('マスターキーシステムの|シミュレーター', 'A master key system simulator')),
          h('p', { class: 'subtitle subtitle-2' }, U('1つの錠前が|何本の鍵で|開くか、|1本の鍵が|どの扉まで|開けるかが|わかる', 'See how many keys open one lock, and how many doors one key opens'))),
        h('div', { class: 'header-actions' },
          btn('language', state.lang === 'ja' ? 'EN' : 'JA', null, { 'aria-label': state.lang === 'ja' ? 'Switch to English' : '日本語に切り替える' }),
          btn('theme', state.theme === 'dark' ? '☀' : '☾', 'icon-button', { 'aria-label': U(state.theme === 'dark' ? 'ライトモードに切り替える' : 'ダークモードに切り替える', state.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode') }),
          btn('help-open', '?', 'icon-button', { 'aria-label': U('ヘルプを開く', 'Open help') })))),
      h('main', null,
        h('nav', { class: 'tabs', role: 'tablist', 'aria-label': U('学習内容', 'Explore') }, TABS.map(([id, ja, en, sja, sen]) =>
          h('button', { type: 'button', role: 'tab', id: 'tab-' + id, 'aria-controls': 'panel-' + id, 'aria-selected': String(state.tab === id), tabindex: state.tab === id ? 0 : -1, 'aria-label': plain(U(ja, en)) },
            h('span', { class: 'tab-long', 'aria-hidden': 'true' }, U(ja, en)), h('span', { class: 'tab-short', 'aria-hidden': 'true' }, U(sja, sen))))),
        keyPanel(), doorsPanel(), countPanel(),
        learnPanel(), quizPanel()),
      h('footer', null, h('p', null, '© 2026 IPUSIRON'), h('div', { class: 'footer-links' },
        h('a', { href: 'https://hackinglab.online/', target: '_blank', rel: 'noopener noreferrer' }, U('ハッキング・ラボ・オンライン', 'Hacking Lab Online')),
        h('span', { class: 'footer-separator', 'aria-hidden': 'true' }),
        h('a', { href: 'https://github.com/ipusiron/master-keying-explorer', target: '_blank', rel: 'noopener noreferrer' }, 'GitHub'))),
      h('dialog', { id: 'help', 'aria-labelledby': 'help-title' },
        h('div', { class: 'dialog-head' }, h('h2', { id: 'help-title' }, U('使い方', 'Help')), btn('help-close', '×', 'icon-button', { 'aria-label': U('ヘルプを閉じる', 'Close help') })),
        h('div', { class: 'help-sections' }, T.help(state.lang).map(sec => h('section', null, h('h3', null, sec.title), h('ul', null, sec.items.map(item => h('li', null, item))))))));
    $('speed').value = state.speed;
    buildingSig = '';
    ['gmk', 'floor', 'room', 'other'].forEach(w => D.renderKeyIcon($('key-icon-' + w)));
    pinPicture('three-figure', { sets: [[1, 3], [3]].concat(C.lockCuts('101').slice(2)), cuts: [3, 3, 1, 1, 5], insertion: 1, ...PAIR });
    $('three-figure').setAttribute('aria-label', U('鍵山の高さが3の鍵は、切れ目が2つある101の錠前の1番でも、切れ目が1つのその部屋の錠前の1番でも、シアラインにそろう', 'A key with cut 3 lines up pin 1 both in lock 101, which has breaks for 1 and 3, and in that room’s lock'));
    pinPicture('gap-figure', { sets: [[1, 3], [2, 3]].concat(C.lockCuts('101').slice(2)), cuts: [1, 2, 1, 1, 5], insertion: 1, ...PAIR });
    $('gap-figure').setAttribute('aria-label', U('マスターピンの長さは、2つの切れ目をそろえる鍵山の高さの差です。差が2なら長さ2、差が1なら長さ1の薄いピンになります。', 'A master pin is as long as the gap between its two cuts: a gap of 2 gives a pin 2 long, a gap of 1 a thin pin 1 long.'));
    bind();
    render();
  }

  const details = (id, openKey, summary, ...body) => h('details', { id, open: state.open[openKey] ? true : null, 'data-open-key': openKey }, h('summary', null, summary), h('div', { class: 'fold' }, ...body));

  function keyPanel() {
    const stepHead = (n, id, text) => h('h2', { class: 'pick-step', id }, h('span', { class: 'pick-num', 'aria-hidden': 'true' }, String(n)), h('span', null, h('span', { class: 'sr-only' }, U('手順' + n + '：', 'Step ' + n + ': ')), text));
    return h('section', { id: 'panel-key', class: 'panel', role: 'tabpanel', 'aria-labelledby': 'tab-key' },
      h('div', { class: 'card flow' },
        h('p', { class: 'guide' }, U('支配人の鍵1本で、全部の扉が開きます。1で差す鍵を選び、2で中を見る扉を建物の図で押すと、その錠前のピンが下の図に出ます。鍵を替えると、同じ101の錠前がほかの鍵でも開くことがわかります。', 'The manager’s one key opens every door. Choose a key in step 1, then press a door in the building picture in step 2, and the pins of that lock appear in the diagram below. Change the key, and you will see that the same lock of room 101 opens with other keys too.')),
        h('div', { class: 'key-top' },
          h('div', { class: 'key-pick', role: 'group', 'aria-labelledby': 'key-pick-label' },
            stepHead(1, 'key-pick-label', U('差す鍵を選ぶ', 'Choose the key to put in')),
            h('p', { id: 'key-cards-why', class: 'notice', role: 'status' }),
            h('div', { class: 'key-grid' }, ['gmk', 'floor', 'room', 'other'].map(which => h('button', { type: 'button', id: 'key-' + which, class: 'key-card' },
              svgEl('key-icon-' + which, 'key-icon'),
              h('span', { class: 'key-card-text' }, h('strong', { id: 'key-name-' + which }), h('small', { id: 'key-sub-' + which }),
                which === 'other' ? h('small', { class: 'key-card-note' }, U('押すたびに替わる', 'Changes each time you press it')) : null)))),
            h('p', { class: 'small' }, U('鍵のギザギザのうち、ピンが乗る所を「鍵山（かぎやま）」と呼びます。33333のような数字は、5か所の鍵山の高さです（1が低く、5が高い）。', 'The places on the key’s edge where the pins rest are its cuts. A number like 33333 gives the heights of the five cuts (1 is low, 5 is high).')),
        h('p', { class: 'small' }, U('ピンタンブラー錠のしくみから知りたい人は、', 'To start from how a pin tumbler lock works, see '), h('a', { href: '#theory-01', class: 'card-link', 'data-card': '01', id: 'key-to-review' }, U('座学のカード01', 'card 01 in “Learn”')), U('へ。', '.')),
),
          h('div', { class: 'door-pick' },
            stepHead(2, 'door-pick-label', U('中を見る扉を、建物の図で押す', 'Press the door whose lock you want to see')),
            h('div', { class: 'building-frame' }, svgEl('building', 'building-svg')),
            h('p', { class: 'small building-legend' }, U('開いた扉（黄）：いまの鍵で開く／閉じた扉（灰）：開かない／太い緑の枠：中を見ている錠前', 'Open door (yellow): opens with this key / Closed door (gray): does not / Thick green frame: the lock shown below')))),
        h('p', { id: 'key-result', class: 'pick-result', role: 'status' }),
        h('p', { id: 'key-next', class: 'small key-next' }),
        h('p', { class: 'small' }, U('内筒は鍵を差して回す筒、外筒はそのまわりの動かない筒です。5本のピンの切れ目が、内筒と外筒の境の線（シアライン）にそろうと内筒が回り、扉が開きます。', 'The plug is the cylinder you put the key in and turn; the housing is the part around it that does not move. When a break of each of the five pin stacks lines up with the line between them (the shear line), the plug turns and the door opens.')),
        h('div', { class: 'legend legend-line', 'aria-hidden': 'true' },
          h('span', { class: 'upper' }, U('上ピン', 'Driver pin')), h('span', { class: 'master' }, U('マスターピン', 'Master pin')), h('span', { class: 'lower' }, U('下ピン', 'Key pin')), h('span', { class: 'shear' }, U('シアライン', 'Shear line'))),
        h('div', { id: 'stage', class: 'stage', 'data-view': state.view },
          h('button', { type: 'button', id: 'view-toggle', class: 'view-toggle', role: 'switch', 'aria-checked': String(state.view === 'front'), 'aria-label': U('正面から見る', 'Front view') },
            h('span', { class: 'view-toggle-track' }, h('span', { 'data-view': 'side' }, U('横から', 'Side')), h('span', { 'data-view': 'front' }, U('正面から', 'Front')))),
          svgEl('side', 'stage-side'), svgEl('front', 'stage-front')),
        h('div', { id: 'key-status', class: 'status status-fixed', role: 'status' },
          h('div', { class: 'status-head' }, h('strong', { id: 'key-title' }), h('span', { id: 'key-tag', class: 'custom-key' })),
          h('p', { id: 'key-body' }),
          h('p', { id: 'key-aha', class: 'aha' }, h('b', { class: 'aha-label' }, U('なるほど', 'Aha')), h('span', { id: 'key-aha-text' }))),
        h('div', { class: 'actions' }, btn('key-action', U('鍵を入れる', 'Insert key')), btn('turn-action', U('内筒を回す', 'Turn the plug'), null, { 'aria-describedby': 'key-why' })),
        h('p', { id: 'key-why', class: 'why' }),
        details('key-legend', 'legend', U('凡例（色と印）', 'Legend (colors and marks)'),
          h('div', { class: 'legend' },
            h('span', { class: 'upper' }, U('青：上ピン', 'Blue: driver pin')),
            h('span', { class: 'master' }, U('赤紫：マスターピン', 'Magenta: master pin')),
            h('span', { class: 'lower' }, U('橙：下ピン', 'Orange: key pin')),
            h('span', { class: 'key' }, U('金：鍵', 'Gold: key')),
            h('span', { class: 'shear' }, U('紫の点線：シアライン', 'Purple dashes: shear line')),
            h('span', { class: 'aligned-line' }, U('緑の線：シアラインにそろった切れ目', 'Green line: break lined up with the shear line')),
            h('span', { class: 'aligned-mark' }, U('緑の丸：そろったピン', 'Green circle: lined-up pin')),
            h('span', { class: 'blocked-mark' }, U('赤茶の×：内筒を止めているピン', 'Red-brown ×: pin stopping the plug')),
            h('span', { class: 'opens-mark' }, U('建物の図の開いた扉（黄）：いまの鍵で開く扉', 'Open door (yellow) in the building: opens with the current key')))),
        details('key-slow', 'slow', U('鍵の位置と速さ', 'Key position and speed'),
          h('p', { class: 'small' }, U('鍵を少しずつ動かすと、下ピンが鍵のギザギザの山と谷をたどって上下する様子を見られます。', 'Move the key a little at a time to watch the key pins follow the peaks and valleys of the cuts.')),
          h('div', { class: 'progress-control' }, h('label', { class: 'progress-label', for: 'insertion' }, h('span', null, U('鍵の位置', 'Key position')), h('output', { id: 'insertion-value' }, '0%')),
            h('input', { id: 'insertion', type: 'range', min: 0, max: 1000, step: 1, value: 0 })),
          h('div', { class: 'speed-row' }, h('label', { for: 'speed' }, U('動きの速さ', 'Speed')),
            h('select', { id: 'speed' }, h('option', { value: 'slow' }, U('ゆっくり（奥まで4秒）', 'Slow (4 seconds)')), h('option', { value: 'normal' }, U('ふつう（奥まで1.5秒）', 'Normal (1.5 seconds)')), h('option', { value: 'fast' }, U('はやい（奥まで0.7秒）', 'Fast (0.7 seconds)'))),
            btn('reset', U('最初に戻す', 'Start over')))),
        details('key-edit', 'edit', U('自分で鍵を作る', 'Make your own key'),
          h('p', { class: 'small' }, U('5か所の鍵山の高さを1〜5で選びます。数字が大きいほど、その鍵山は高くなります。数字を変えると、鍵は錠前の外に戻ります。', 'Choose each of the five cuts from 1 to 5. A larger number makes that cut higher. Changing a number moves the key back outside the lock.')),
          h('div', { class: 'edit-grid' }, [0, 1, 2, 3, 4].map(i => h('label', null, U((i + 1) + '番', 'Cut ' + (i + 1)), h('input', { id: 'cut-' + i, type: 'number', min: 1, max: 5, step: 1, inputmode: 'numeric', value: state.cuts[i] })))),
          h('p', { class: 'small' }, U('作った鍵で開く扉は、建物の図（開いた扉）と、その下の結果の行と、「鍵と扉」のます目の表にも出ます。', 'The doors your key opens are shown in the building picture (open doors), in the result line below it, and in the table of cells in “Keys and doors.”'))),
        h('p', { class: 'small' }, U('図の中の番号の丸を押すと、そのピンを正面（鍵を入れる側）から見た図に替わります。マスターピンが内筒と一緒に回るか、外筒の側に残るかが見えます。', 'Select a numbered circle in the diagram to see that pin from the front (the side where the key goes in). You can see whether the master pin turns with the plug or stays in the housing.'))));
  }

  // The same building picture as in "Open with a key", as a picture only.
  const building = id => h('div', { class: 'building-frame building-small' }, svgEl(id, 'building-svg'));
  const step = (n, title, ...body) => h('section', { class: 'step', 'aria-labelledby': 'step-title-' + n },
    h('h2', { class: 'step-head', id: 'step-title-' + n }, h('span', { class: 'step-badge' }, U('手順' + n, 'Step ' + n)), h('span', null, title)), ...body);

  function doorsPanel() {
    return h('section', { id: 'panel-doors', class: 'panel', role: 'tabpanel', 'aria-labelledby': 'tab-doors' },
      h('div', { class: 'card flow steps' },
        h('p', { class: 'guide' }, U('この建物には、鍵が9本あります（客' + C.KEYS.filter(k => k.kind === 'change').length + '本・清掃係' + C.KEYS.filter(k => k.kind === 'mk').length + '本・支配人' + C.KEYS.filter(k => k.kind === 'gmk').length + '本）。鍵によって、開けられる扉の数が違います。手順1から順に押してください。', 'This building has nine keys (' + C.KEYS.filter(k => k.kind === 'change').length + ' for guests, ' + C.KEYS.filter(k => k.kind === 'mk').length + ' for cleaners, ' + C.KEYS.filter(k => k.kind === 'gmk').length + ' for the manager). Each key opens a different number of doors. Press the steps in order from step 1.')),
        step(1, U('鍵を1本選ぶ', 'Choose one key'),
          h('p', null, U('だれの鍵かを選んでください。選んだ鍵で開く扉が、建物の図で開きます。', 'Choose whose key it is. The doors it opens swing open in the building picture.')),
          h('div', { class: 'step1-keys' }, ['gmk', 'mk1', '101'].map(id => btn('step1-' + id, { '101': U('客の鍵|（101）', 'Guest’s key (101)'), mk1: U('清掃係の鍵|（1階）', 'Cleaner’s key (floor\u00a01)'), gmk: U('支配人の鍵|（全館）', 'Manager’s key (building)') }[id], 'big-choice'))),
          h('div', { class: 'step-result-row' }, building('step1-building'), h('div', { id: 'step1-result', class: 'step-result', role: 'status' }))),
        step(2, U('鍵をなくしたときの|手間を比べる', 'Compare the work when a key is lost'),
          h('p', { class: 'step-aim' }, U('開けられる扉が多い鍵ほど、なくしたときに組み直す錠前と作り直す鍵が増えます。便利なマスターキーほど、なくすと困ります。', 'The more doors a key opens, the more locks must be rekeyed and the more keys must be made again when it is lost. The handier a master key is, the worse it is to lose it.')),
          h('p', { id: 'step2-text' }),
          h('div', { class: 'answer-row', role: 'group', 'aria-labelledby': 'step2-q' }, h('span', { id: 'step2-q' }, U('組み直す部屋の錠前はいくつ？', 'How many room locks must be rekeyed?')),
            ANSWERS.map(v => btn('answer-' + v, String(v), 'answer', { 'aria-describedby': 'step2-why' })), btn('answer-skip', U('答えずに見る', 'Just show me'), null, { 'aria-describedby': 'step2-why' })),
          h('p', { id: 'step2-why', class: 'why' }),
          h('div', { id: 'step2-result', class: 'step-result', role: 'status' }),
          h('div', { id: 'step2-after', class: 'step2-after' },
            h('div', { class: 'step-result-row' }, building('step2-building'), h('p', { id: 'step2-entrance', class: 'step-note' })),
            h('h3', { class: 'bars-head' }, U('3本を比べる', 'The three keys compared')),
            h('p', { class: 'small' }, U('赤茶の棒：組み直す部屋の錠前の数／金の棒：作り直す鍵の数', 'Red-brown bar: room locks to rekey / Gold bar: keys to make again')),
            h('div', { class: 'bars-frame' }, svgEl('lost-bars', 'bars-svg')))),
        step(3, U('配っていない鍵でも開く', 'Keys nobody was given can open doors'),
          h('p', { class: 'step-aim' }, U('マスターピンを組み込むと、錠前は配った鍵のほかに、鍵山の高さが違う鍵でも開くようになります。配っていない鍵で扉が開くのは、マスターキーの困る点です。', 'With master pins built in, a lock opens not only with the keys handed out but also with keys of other cuts. A door that opens with a key nobody was given is a weak point of master keys.')),
          h('p', null, U('101の錠前は、どのピンにもマスターピンがあり、切れ目が2つ（マスターピンの上と下）あります。', 'In the lock of room 101, every pin has a master pin, so it has two breaks (above and below the master pin).')),
          liftLine('pins101'),
          h('div', { class: 'stack-frame pins-frame' }, svgEl('pins101', 'stack-svg')),
          liftBar('pins101'),
          h('p', { class: 'small pins-legend' }, U('右の短い線は切れ目の印です（1番のピンに「上」「下」）。上の切れ目はマスターピンと上ピンの間、下の切れ目は下ピンとマスターピンの間です。', 'The short lines on the right mark the breaks (U and L on pin 1). The upper break is between the master pin and the driver pin; the lower break is between the key pin and the master pin. '), h('span', { id: 'pins-key-note' }, U('黄は差した鍵、緑の線はシアラインにそろった切れ目です。', 'Yellow is the key in the lock; green lines mark the breaks at the shear line.'))),
          h('p', null, U('そのため、ピンごとに、合う鍵山の高さが2つあります。', 'So for each pin, two cut heights fit.')),
          h('div', { class: 'table-scroll' }, h('table', { id: 'cuts101', class: 'cuts-table' })),
          h('p', { id: 'cuts101-why', class: 'small' }),
          h('p', { id: 'step3-count' }),
          h('div', { class: 'step-buttons' }, btn('try-unintended', U('配っていない鍵の例を見る', 'Show a key nobody was given'))),
          h('div', { id: 'step3-out', class: 'step3-out' },
            h('p', { id: 'step3-result', class: 'step-result step-result-warn', role: 'status' }),
            h('p', { id: 'pins-second-title', class: 'small pins-title' }),
            h('div', { class: 'stack-frame pins-frame' }, svgEl('pins-second', 'stack-svg')),
            h('div', { class: 'step-result-row' }, building('step3-building'), h('div', { class: 'table-scroll' }, h('table', { id: 'step3-table', class: 'cuts-table' }))),
            h('p', { id: 'step3-why', class: 'small' }),
            h('div', { class: 'step-buttons' }, btn('send-to-key', U('この鍵を「鍵で開ける」（タブの「鍵」）で差して、ピンを見る', 'Put this key in under “Open with a key” (the “Key” tab) and watch the pins'), 'link-button')))),
        step(4, U('1本で何枚も開く鍵は、|いくつある？', 'How many keys open several doors?'),
          h('p', { class: 'step-aim' }, U('たとえば鍵山の高さ' + EXAMPLE4 + 'の鍵は、' + listJa(EXAMPLE4_ROOMS) + 'の' + EXAMPLE4_ROOMS.length + '枚の部屋を開けます。このように、1本で2枚以上の部屋を開けてしまう鍵が、全部で何通りあるかを数えます。', 'For example, the key with cut heights ' + EXAMPLE4 + ' opens ' + EXAMPLE4_ROOMS.length + ' rooms, ' + listEn(EXAMPLE4_ROOMS) + '. Count how many keys like it open two or more rooms on their own.')),
          h('p', null, U('鍵山の高さの組み合わせは、全部で' + fmt(CENSUS.total) + '通りあります。そのうち、2か4が1か所でも入った鍵は、どの扉も開けません。この建物の錠前は、どのピンも、鍵山の高さが1・3・5のどれかの鍵でしか切れ目がシアラインにそろわないからです。', 'There are ' + fmt(CENSUS.total) + ' keys in all. A key with a 2 or a 4 anywhere opens no door, because every pin of every lock in this building lines up only with 1, 3, or 5.')),
          h('p', null, U('残りは、1・3・5だけでできた' + C.mapCells().flat().length + '通りです。この中に、2枚以上の部屋を開けられる鍵がいくつあるかを予想してください。', 'That leaves the ' + C.mapCells().flat().length + ' keys made only of 1, 3, and 5. Guess how many of them open two or more rooms.')),
          h('div', { class: 'answer-row', role: 'group', 'aria-labelledby': 'step4-q' }, h('span', { id: 'step4-q' }, U('部屋の扉を2枚以上|開けられる鍵は、|' + C.mapCells().flat().length + '通りのうち|いくつ？', 'Of the ' + C.mapCells().flat().length + ', how many open two or more room doors?')),
            ANSWERS4.map(v => btn('answer4-' + v, String(v), 'answer answer-wide')), btn('answer4-skip', U('答えずに見る', 'Just show me'))),
          h('div', { id: 'step4-result', class: 'step-result', role: 'status' }),
          h('div', { id: 'step4-after', class: 'step2-after' },
            // Two ways to show the 243 keys; the chosen key is the same in both.
            h('div', { class: 'view-switch', role: 'group', 'aria-label': U('表し方', 'How to show the keys') },
              btn('view4-bars', U('枚数で分ける', 'By number of doors'), 'view-button'), btn('view4-map', U('表で見る', 'See the table'), 'view-button')),
            h('div', { class: 'view4-stack' },
              h('div', { id: 'view4-bars-panel', class: 'view4-panel' },
                h('p', { class: 'small b-intro' }, U('1・3・5だけでできる' + FLAT_COUNT + '通りの鍵を、開けられる部屋の枚数で分けました。', 'The ' + FLAT_COUNT + ' keys made only of 1, 3, and 5, sorted by how many room doors they open.')),
                h('div', { class: 'stack-frame bars-frame rooms-bars-frame b-bars' }, svgEl('rooms-bars', 'stack-svg')),
                h('p', { class: 'small b-tagtext' }, U('下は、部屋の扉を2枚以上開ける' + CENSUS.twoOrMore + '通りの鍵です（数字は鍵山の高さ）。札を押すと、その鍵で開く扉が建物の図に出ます。', 'Below are the ' + CENSUS.twoOrMore + ' keys that open two or more room doors (the numbers are cut heights). Press one to see the doors it opens in the building picture.')),
                h('div', { class: 'multi-view b-view' }, building('multi-building'), h('p', { id: 'multi-line', class: 'map-line', role: 'status' })),
                h('div', { id: 'multi-keys', class: 'multi-keys b-keys' }),
                h('p', { class: 'small legend multi-legend b-legend' }, h('span', { class: 'mk' }, U('白い点：配った鍵', 'White dot: a key handed out')))),
              h('div', { id: 'view4-map-panel', class: 'view4-panel' },
                h('p', { class: 'small' }, U('1ますが1本の鍵です。鍵の1けた目は1番のピン、2けた目は2番のピンに当たる鍵山の高さです（3〜5けた目も同じ）。表は3けた目で3つに分け、行が1・2けた目、列が4・5けた目です。色が濃いほど、たくさんの部屋を開けます。ますを押すと、その行と列の見出しが色付きになり、その鍵で開く扉が出ます（ますに合わせるだけでも出ます）。', 'One cell is one key. The first digit of a key is the cut height for pin 1, the second for pin 2 (and so on to the fifth). The three tables are split by the third digit; rows are the first two digits, columns the last two. The darker the color, the more rooms it opens. Press a cell: its row and column headings are colored, and the doors that key opens are shown (pointing at it is enough).')),
                h('p', { id: 'map-route', class: 'map-route' }),
                h('p', { id: 'map-example', class: 'map-example', 'aria-live': 'off' }),
                h('p', { class: 'small' }, GRAY_NOTE()),
                h('div', { class: 'legend map-legend' },
                  h('span', { class: 'm0' }, U('灰：部屋の扉を開けない', 'Gray: opens no room door')),
                  h('span', { class: 'm1' }, U('薄い緑：1枚', 'Light green: 1 door')),
                  h('span', { class: 'm2' }, U('橙：2枚', 'Orange: 2 doors')),
                  h('span', { class: 'm3' }, U('赤茶：3枚以上', 'Red-brown: 3 or more')),
                  h('span', { class: 'mk' }, U('白い点：配った9本', 'White dot: the nine keys handed out'))),
                h('div', { class: 'map-wrap' }, h('div', { id: 'key-map', class: 'key-map', role: 'group', 'aria-label': U('全部の鍵のます目の表', 'Table of every key') })),
                h('div', { class: 'map-nav' }, btn('map-prev', U('◀ 前のます', '◀ Previous'), 'map-step'), h('p', { id: 'map-line', class: 'map-line', role: 'status' }), btn('map-next', U('次のます ▶', 'Next ▶'), 'map-step')))))),
        details('doors-table', 'table', U('全部の鍵と扉の表（9本×7枚）', 'Table of every key and door (9 × 7)'),
          h('p', { class: 'small' }, U('鍵の名前を押すと、その鍵で開く扉がわかります。扉の名前を押すと、その扉を開ける鍵が光ります。', 'Press a key’s name to see which doors it opens. Press a door’s name to light up the keys that open it.')),
          h('div', { class: 'table-scroll', tabindex: 0, role: 'region', 'aria-label': U('鍵と扉の表', 'Table of keys and doors') }, h('table', { id: 'key-table', class: 'key-table' })),
          h('p', { id: 'table-line', class: 'table-line', role: 'status' })),
        details('doors-legend', 'doorsLegend', U('凡例（色と印）', 'Legend (colors and marks)'),
          h('div', { class: 'legend' },
            h('span', { class: 'opens-mark' }, U('開いた扉（黄）：選んだ鍵で開く扉', 'Open door (yellow): opens with the chosen key')),
            h('span', { class: 'rekey-mark' }, U('赤茶の枠と「組み直す」の札：組み直す錠前', 'Red-brown frame and “Rekey” tag: lock to rekey')),
            h('span', { class: 'note-mark' }, U('点線の枠と「開いたまま」の札：なくした鍵で開いたままの入口', 'Dashed frame and “Stays open” tag: the entrance still opens with the lost key')),
            h('span', { class: 'table-dot' }, U('●：その鍵でその扉が開く', '●: that key opens that door'))))));
  }

  function countPanel() {
    const pros = id => h('div', { class: 'pros-cons' }, h('p', { class: 'pro' }, h('b', null, U('よい点', 'Good')), h('span', { id: id + '-pro' })), h('p', { class: 'con' }, h('b', null, U('困る点', 'Bad')), h('span', { id: id + '-con' })));
    const result = id => h('div', { id: id + '-result', class: 'count-result', role: 'status' }, h('p', { id: id + '-formula', class: 'count-formula' }), h('p', { id: id + '-sentence', class: 'count-sentence' }), pros(id));
    const lockBox = (id, title, value, formula, pro, con) => h('div', { class: 'lock-count', id }, h('p', { class: 'small' }, title), liftLine(id + '-fig'), h('div', { class: 'stack-frame pins-frame' }, svgEl(id + '-fig', 'stack-svg')), liftBar(id + '-fig'), h('p', { class: 'lock-count-value' }, value), h('p', { class: 'small' }, formula),
      h('div', { class: 'pros-cons' }, h('p', { class: 'pro' }, h('b', null, U('よい点', 'Good')), h('span', null, pro)), h('p', { class: 'con' }, h('b', null, U('困る点', 'Bad')), h('span', null, con))));
    const room = C.openingCount('101'), given = C.keysOpening('101').length;
    return h('section', { id: 'panel-count', class: 'panel', role: 'tabpanel', 'aria-labelledby': 'tab-count' },
      h('div', { class: 'card flow steps count' },
        h('p', { class: 'guide' }, U('マスターキーを設けると、部屋の鍵に使える鍵山の高さの組み合わせ（鍵違い）が減ります。なぜ減るのか、減ると何が困るのかを、上から順に見ていきます。', 'Setting up master keys reduces the cuts left for room keys (the key differs). Go from the top to see why they drop, and what goes wrong when they do.')),
        step(1, U('鍵違いとは', 'What key differs are'),
          h('p', null, U('鍵違いは、鍵山の高さの組み合わせが違う鍵を何通り作れるかの数です。この模型の鍵は5か所に鍵山があり、1か所の高さは1〜5の5段です（段は、鍵山の高さが何通りあるかの数です）。まず、マスターキーがない場合を数えます。', 'The key differs are how many keys with different combinations of cut heights can be made. Each key in this model has five cuts, and each cut has five heights, 1 to 5 (the steps: how many heights a cut can have). First, count with no master key.')),
          h('div', { class: 'step-buttons' }, btn('count-0', U('マスターキーなしで数える', 'Count with no master key'))), result('count0')),
        step(2, U('支配人の鍵を設ける', 'Set up the manager’s key'),
          h('p', null, U('全館の鍵（33333）で全部の部屋を開けるには、どの錠前のどのピンにも、鍵山の高さが3の鍵でそろう切れ目を設けます。だから部屋の鍵のある場所に3を使うと、その場所は支配人の鍵と同じく、どの錠前でもそろってしまいます。', 'For the building key (33333) to open every room, every pin of every lock gets a break that lines up with cut 3. So if a room key used 3 at some place, that place would line up in every lock, just as the manager’s key does.')),
          h('p', null, U('たとえば、ある部屋の鍵を' + C.cutsText(THREE_KEY) + 'にしたとします。1番の3は、どの錠前でもそろいます。残りの4か所（' + C.cutsText(THREE_KEY).slice(1) + '）が101の鍵（' + C.cutsText(C.keyById('101').cuts) + '）と同じなので、この鍵で101も開いてしまいます。', 'Say some room’s key were ' + C.cutsText(THREE_KEY) + '. The 3 at pin 1 lines up in every lock. The other four places (' + C.cutsText(THREE_KEY).slice(1) + ') match the room 101 key (' + C.cutsText(C.keyById('101').cuts) + '), so this key would open 101 too.')),
          liftLine('three-figure'),
          h('div', { class: 'stack-frame pair-frame' }, svgEl('three-figure', 'stack-svg')),
          liftBar('three-figure'),
          h('p', { class: 'small' }, U('左：101の錠前の1番（鍵山の高さが1の鍵でも3の鍵でもそろう）　右：その部屋の錠前の1番（3の鍵でだけそろう）。鍵山の高さが3の鍵は、どちらでもそろいます。', 'Left: pin 1 of lock 101 (a key with cut height 1 or 3 lines it up). Right: pin 1 of that room’s lock (only cut height 3). A key with cut height 3 lines up both.')),
          h('div', { class: 'step-buttons' }, btn('count-1', U('3を除いて数える', 'Count without 3'))), result('count1')),
        step(3, U('薄すぎるマスターピンを避ける', 'Avoid master pins that are too thin'),
          h('p', null, U('マスターピンの長さは、2つの切れ目をそろえる鍵山の高さの差です。差が1のマスターピンはとても薄く、内筒と外筒のすき間にずれ込んで鍵が抜けなくなるおそれがあり、鍵山の高さが少し違う鍵でも開きやすくなります。そこで、3と差が1の2と4も、部屋の鍵には使いません。', 'A master pin is as long as the gap between the two cuts it serves. A master pin only 1 long is very thin: it can slip into the gap between the plug and the housing and jam the key, and a key whose cuts differ a little opens the lock more easily. So 2 and 4, which are 1 away from 3, are not used for room keys either.')),
          liftLine('gap-figure'),
          h('div', { class: 'stack-frame pair-frame' }, svgEl('gap-figure', 'stack-svg')),
          liftBar('gap-figure'),
          h('p', { class: 'small' }, U('左：差が2（鍵山の高さ1と3）　右：差が1（鍵山の高さ2と3）。マスターピン（赤紫）の長さはこの差なので、右は薄くなります。', 'Left: a gap of 2 (cut heights 1 and 3). Right: a gap of 1 (cut heights 2 and 3). A master pin (magenta) is as long as the gap, so the right one is thin.')),
          h('div', { class: 'step-buttons' }, btn('count-2', U('2と4も除いて数える', 'Count without 2 and 4 too'))), result('count2')),
        step(4, U('階と部屋に分ける', 'Split into floors and rooms'),
          h('p', null, U('手順3の32通りを、階と部屋に割り振ります。たとえば101の鍵11115は、前の2けた「11」が階、後ろの3けた「115」が部屋を表します。5か所のうち何か所を階に使うかを選んでください（この建物は2か所）。', 'Share the 32 keys of step 3 between floors and rooms. In the room 101 key 11115, for example, the first two digits (11) tell the floor and the last three (115) the room. Choose how many of the five places tell the floor (this building uses 2).')),
          h('div', { class: 'floors-row' }, h('span', { id: 'floors-label' }, U('階に使う場所の数', 'Places for the floor')),
            h('div', { class: 'floors-pick', role: 'radiogroup', 'aria-labelledby': 'floors-label' }, [1, 2, 3, 4].map(v => h('button', { type: 'button', role: 'radio', id: 'floors-' + v, 'aria-checked': 'false', tabindex: -1 }, String(v))))),
          h('div', { class: 'stack-frame split-frame' }, svgEl('split-figure', 'stack-svg')),
          result('floors')),
        step(5, U('1つの錠前を開けられる鍵の数', 'How many keys open one lock'),
          h('p', null, U('今度は、1つの錠前を開けてしまう鍵が何通りあるかを数えます。手順3の32は「部屋の鍵として配れる鍵の種類」で、ここで出る部屋の錠前の32は「1つの錠前を開けられる鍵の数」です。同じ32でも意味が違います。', 'Now count how many keys open one lock. The 32 of step 3 is how many kinds of room keys can be handed out; the 32 for a room lock here is how many keys open one lock. The same number means two different things.')),
          h('div', { class: 'step-buttons' }, btn('count-lock', U('錠前ごとに数える', 'Count for each lock'))),
          h('p', { id: 'count-locks-note', class: 'small' }, U('図の右の短い線は切れ目の印です。部屋の錠前はどのピンも切れ目が2つで、合う鍵山の高さが2通り、入口はどのピンも切れ目が3つで3通りです。ここでの32は「1つの錠前を開けられる鍵の数」で、手順3の32（配れる部屋の鍵の種類）とは別の数です。', 'The short lines on the right mark the breaks. Every pin of a room lock has two breaks, so two cut heights fit; every pin of the entrance has three, so three fit. This 32 is how many keys open one lock; it is not the 32 of step 3 (how many kinds of room keys can be handed out).')),
          h('div', { id: 'count-locks', class: 'lock-counts' },
            lockBox('count-room', U('部屋の錠前', 'A room lock'), U(room + '通り', String(room)), U('どのピンも2通り：2×2×2×2×2', 'Two at every pin: 2×2×2×2×2'), U(given + '本の鍵（客・清掃係・支配人）で開けられる', given + ' keys (guest, cleaner, manager) can open it'), U('配っていない' + (room - given) + '通りでも開く', (room - given) + ' keys nobody was given also open it')),
            lockBox('count-entrance', U('入口の錠前', 'The entrance lock'), U(C.openingCount(C.ENTRANCE) + '通り', String(C.openingCount(C.ENTRANCE))), U('どのピンも3通り：3×3×3×3×3', 'Three at every pin: 3×3×3×3×3'), U('9本どれでも通れる', 'All nine keys get in'), U('合わない鍵や、ピッキング（鍵を使わず、細い道具でピンをそろえて開けること）で開きやすい', 'Easier to open with a wrong key or by picking (opening a lock without its key, by lining up the pins with thin tools)')))),
        h('p', { class: 'count-summary' }, h('b', null, U('まとめ：', 'In short: ')), U('マスターキーを設けるほど鍵は便利になりますが、作れる鍵違いが減り、1つの錠前を開けられる鍵の数が増えます。便利さと安全さは引き換えです。', 'The more master keys are set up, the handier the keys get, but fewer key differs can be made, and each lock opens with more keys. Convenience is traded for security.')),
        details('count-words', 'countWords', U('言葉の説明（段・チェンジキー）', 'Words (steps, change key)'),
          h('ul', { class: 'reading' },
            h('li', null, U('段：鍵山の高さが何通りあるかの数。この模型は1〜5の5段です。', 'Steps: how many heights a cut can have. This model has five, 1 to 5.')),
            h('li', null, U('チェンジキー：1つの部屋だけを開ける鍵。このツールでは部屋の鍵と呼びます。', 'Change key: a key that opens one room only. This tool calls it the room key.'))))));
  }

  // "Learn": the cards in their groups, then this model and the sources.
  // A {NN} in a paragraph links to card NN.
  function linked(text) {
    const out = [];
    // A link in parentheses keeps them on its line: （{03}） in Japanese, ({03}) in English.
    text.split(/(（\{\d\d\}）|\(\{\d\d\}\)|\{\d\d\})/).forEach(part => {
      const m = part.match(/^([（(])?\{(\d\d)\}([）)])?$/);
      const link = m && h('a', { href: '#theory-' + m[2], class: 'card-link', 'data-card': m[2] }, U('カード' + m[2], 'card ' + m[2]));
      if (m && m[1]) out.push(h('span', { class: 'nowrap' }, m[1], link, m[3]));
      else if (m) out.push(link);
      else if (part) out.push(part);
    });
    return out;
  }
  // The mark for a link that leaves the tool: a small box with an arrow out of it, drawn (not a font glyph).
  function extIcon() {
    const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
    for (const [k, v] of Object.entries({ class: 'ext-icon', viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' })) s.setAttribute(k, v);
    const p = document.createElementNS(NS, 'path');
    for (const [k, v] of Object.entries({ d: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5', fill: 'none', stroke: 'currentColor', 'stroke-width': '2.4', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })) p.setAttribute(k, v);
    s.append(p);
    return s;
  }
  // label: words that may break, then a name kept whole (with the mark after it).
  const extLink = (url, label, name, cls) => h('a', { href: url, target: '_blank', rel: 'noopener noreferrer', class: cls || null }, label ? h('span', { class: 'ext-label' }, label) : null, h('span', { class: 'nowrap ext-name' }, name, extIcon()), h('span', { class: 'sr-only' }, U('（新しいタブで開く）', ' (opens in a new tab)')));
  const PIN_TUMBLER_URL = 'https://ipusiron.github.io/pin-tumbler-explorer/';
  function cardTable(t) {
    // Column widths follow what is in them: the longest piece that cannot break
    // (between | marks, spaces, and punctuation) sets the least, a little more for longer cells.
    const em = s => [...s].reduce((n, ch) => n + (/[\x00-\x7f]/.test(ch) ? 0.55 : 1), 0);
    const cols = t[1].map((_, j) => [t[1][j], ...t[2].map(row => row[j] || '')]);
    const weight = cols.map(cells => {
      const pieces = cells.flatMap(c => c.split(/[|、。・\s]|(?=（)/));
      const longest = Math.max(1, ...pieces.map(em)), avg = cells.reduce((n, c) => n + em(c.replace(/\|/g, '')), 0) / cells.length;
      return Math.max(longest + 1.2, avg * 0.55);
    });
    const total = weight.reduce((n, v) => n + v, 0);
    return h('div', { class: 'table-scroll card-table-wrap' }, h('table', { class: 'card-table' }, t[0] ? h('caption', null, t[0]) : null,
      h('colgroup', null, weight.map(v => h('col', { width: (Math.round(v / total * 1000) / 10) + '%' }))),
      h('thead', null, h('tr', null, t[1].map(c => h('th', { scope: 'col' }, c)))),
      h('tbody', null, t[2].map(row => h('tr', null, row.map((c, k) => k ? h('td', null, c) : h('th', { scope: 'row' }, c)))))));
  }
  function learnPanel() {
    const cards = T.cards(state.lang), total = T.questionCount;
    let first = 0;
    return h('section', { id: 'panel-learn', class: 'panel', role: 'tabpanel', 'aria-labelledby': 'tab-learn' },
      h('p', { class: 'guide' }, U('図と短い文で、マスターキーの仕組みと弱点を説明します。読んだことは、', 'Short texts, tables, and pictures explain how master keying works and where it is weak. Check what you have read with the '),
        h('a', { href: '#panel-quiz', class: 'quiz-jump', id: 'learn-to-quiz' }, U('「確認問題」（タブの「問題」）の' + total + '問', total + ' questions in “Quiz”')), U('で確かめられます。', '.')),
      T.groups(state.lang).map((g, gi) => {
        const part = cards.slice(first, first + g.count); first += g.count;
        return h('section', { class: 'theory-group', 'aria-labelledby': 'theory-group-' + (gi + 1) },
          h('h2', { id: 'theory-group-' + (gi + 1) }, g.title), g.lead ? h('p', { class: 'small' }, g.lead) : null,
          h('div', { class: 'cards-grid' }, part.map(c => h('article', { class: 'card theory-card', id: 'theory-' + c.number, tabindex: -1 },
            h('h3', null, h('span', { class: 'kicker' }, c.number), ' ', c.title),
            h('a', { class: 'quiz-back', id: 'theory-back-' + c.number, href: '#panel-quiz', hidden: true }),
            LIFTABLE['card-fig-' + c.number] ? liftLine('card-fig-' + c.number) : null,
            c.figure ? h('div', { class: c.figure === 'stacks:plain' ? 'stack-frame pins-frame card-figure' : c.figure.startsWith('stacks') ? 'stack-frame pair-frame card-figure' : 'building-frame card-figure' }, svgEl('card-fig-' + c.number, c.figure.startsWith('stacks') ? 'stack-svg' : 'building-svg')) : null,
            LIFTABLE['card-fig-' + c.number] ? liftBar('card-fig-' + c.number) : null,
            c.paragraphs.map(p => h('p', null, linked(p))),
            c.table ? cardTable(c.table) : null,
            c.note ? h('p', { class: 'small' }, linked(c.note)) : null,
            c.figure === 'stacks:plain' ? h('p', { class: 'ext-row' }, extLink(PIN_TUMBLER_URL, U('ピンタンブラー錠のしくみを|くわしく見る', 'See how a pin tumbler lock works in detail '), U('（Pin Tumbler Explorer）', '(Pin Tumbler Explorer)'), 'ext-button')) : null,
            c.number === String(T.cardCount).padStart(2, '0') ? h('ul', { class: 'other-tools' }, T.others(state.lang).map(o => h('li', null, extLink(o.url, U(o.kind + 'のしくみを見る', 'See how ' + o.kind + ' work '), U('（' + o.name + '）', '(' + o.name + ')'), 'ext-button')))) : null))));
      }),
      h('section', { class: 'card', 'aria-labelledby': 'sources-title' }, h('h2', { id: 'sources-title' }, U('この模型と参考資料', 'This model and sources')),
        h('p', null, U('この模型は、5本のピンを持つ架空の錠前（鍵山の高さは1〜5）と、2階建ての架空のホテルです。数は模型の数で、実在の製品や建物のものではありません。', 'This model is a fictional lock with five pin stacks and cuts 1 to 5, in a fictional two-story hotel. Its numbers belong to the model, not to any real product or building.')),
        h('p', { class: 'small' }, U('カードでは、この模型で数えたことと、資料に書かれていることを分けて書いています。部屋の鍵からマスターキーを割り出す手順は扱いません。', 'The cards keep apart what was counted in this model and what the sources say. They do not cover how to work out a master key from a room key.')),
        h('ul', { class: 'reference-list' }, T.sources(state.lang).map(s => h('li', null, s.url ? h('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer' }, s.title) : s.title)))));
  }
  // "Quiz": the questions in their groups, then the score.
  function quizPanel() {
    const qs = T.quiz(state.lang);
    let first = 0;
    return h('section', { id: 'panel-quiz', class: 'panel', role: 'tabpanel', 'aria-labelledby': 'tab-quiz' },
      h('p', { class: 'guide', id: 'quiz-title', tabindex: -1 }, U('「座学」のカードの内容を、' + qs.length + '問で確かめます。3つの中から1つ選んでください。まちがえても、何度でも選び直せます。', 'These ' + qs.length + ' questions check what the cards in “Learn” explain. Choose one of the three answers. If you get one wrong, you can choose again as many times as you like.')),
      T.quizGroups(state.lang).map((g, gi) => {
        const start = first; first += g.count;
        return h('section', { class: 'theory-group', 'aria-labelledby': 'quiz-group-' + (gi + 1) }, h('h2', { id: 'quiz-group-' + (gi + 1) }, g.title),
          h('div', { class: 'card quiz' }, qs.slice(start, start + g.count).map((q, k) => {
            const i = start + k;
            return h('fieldset', { class: 'quiz-item', id: 'quiz-q-' + i, tabindex: -1, 'data-result': 'none' },
              h('legend', null, U('問' + (i + 1) + '　', 'Q' + (i + 1) + '. '), q.question),
              h('div', { class: 'quiz-options' }, q.choices.map((c, j) => h('button', { type: 'button', class: 'quiz-option', id: 'quiz-opt-' + i + '-' + j, 'aria-pressed': 'false', 'data-mark': 'none' },
                h('span', { class: 'quiz-mark', id: 'quiz-mark-' + i + '-' + j, 'aria-hidden': 'true' }), h('span', { class: 'quiz-choice' }, c), h('span', { class: 'sr-only', id: 'quiz-note-' + i + '-' + j })))),
              h('div', { class: 'quiz-result' },
                h('p', { class: 'quiz-wait' }, U('答えを選ぶと、ここに結果が出ます。', 'The result appears here after you choose.')),
                h('p', { class: 'quiz-right' }, h('b', { class: 'result-head' }, U('○ 正解です。', '○ Correct. ')), q.reason),
                h('p', { class: 'quiz-wrong' }, h('b', { class: 'result-head' }, U('× ちがいます。', '× Not quite. ')), h('span', null, U('カード' + q.card + 'を読んで、もう一度選んでください。', 'Read card ' + q.card + ', then choose again.')), ' ',
                  h('a', { class: 'quiz-review', id: 'quiz-review-' + i, href: '#theory-' + q.card, 'data-card': q.card, 'data-question': i }, U('カード' + q.card + 'を読む', 'Read card ' + q.card)))),
);
          })));
      }),
      h('div', { class: 'card quiz-end' }, h('p', { id: 'quiz-score', role: 'status' }), btn('quiz-reset', U('最初からやり直す', 'Start the questions over'))));
  }
  // Go to a card in "Learn"; from a question, leave a way back to it.
  function showCard(number, fromQuestion) {
    switchTab('learn');
    document.querySelectorAll('.quiz-back').forEach(a => { a.hidden = true; });
    if (fromQuestion !== undefined) {
      const back = $('theory-back-' + number);
      back.hidden = false; back.dataset.question = String(fromQuestion);
      back.textContent = U('問' + (fromQuestion + 1) + 'へ戻る', 'Back to Q' + (fromQuestion + 1));
    }
    const card = $('theory-' + number);
    card.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'auto' : 'smooth' });
    card.focus({ preventScroll: true });
  }
  function answerQuiz(i, j) {
    const q = T.quiz(state.lang)[i], s = state.quiz[i];
    if (s.right) return;
    if (s.first === null) s.first = j === q.correct;
    if (j === q.correct) s.right = true; else if (!s.wrong.includes(j)) s.wrong.push(j);
    renderQuiz(i, j);
  }
  function renderQuiz(only, chosen) {
    const qs = T.quiz(state.lang);
    qs.forEach((q, i) => {
      if (only !== undefined && only !== i) return;
      const s = state.quiz[i];
      $('quiz-q-' + i).dataset.result = s.right ? 'right' : s.wrong.length ? 'wrong' : 'none';
      q.choices.forEach((c, j) => {
        const b = $('quiz-opt-' + i + '-' + j);
        const mark = s.right && j === q.correct ? 'right' : s.wrong.includes(j) ? 'wrong' : 'none';
        b.dataset.mark = mark;
        b.setAttribute('aria-pressed', String(s.right && j === q.correct));
        b.setAttribute('aria-disabled', String(s.right));
        setText('quiz-mark-' + i + '-' + j, mark === 'right' ? '○' : mark === 'wrong' ? '×' : '');
        setText('quiz-note-' + i + '-' + j, mark === 'right' ? U('（正解）', ' (correct)') : mark === 'wrong' ? U('（まちがい）', ' (wrong)') : '');
      });
    });
    const firstRight = state.quiz.filter(s => s.first === true).length, done = state.quiz.filter(s => s.right).length;
    setText('quiz-score', U('正解した問題：' + done + '／' + qs.length + '問。1回目で正解：' + firstRight + '問。', 'Answered correctly: ' + done + ' of ' + qs.length + '. Right the first time: ' + firstRight + '.'));
  }
  function bindLearnQuiz() {
    $('key-to-review').addEventListener('click', e => { e.preventDefault(); showCard('01'); });
    $('panel-learn').addEventListener('click', e => {
      const link = e.target.closest('[data-card]'), back = e.target.closest('.quiz-back');
      if (back) { e.preventDefault(); const q = Number(back.dataset.question); switchTab('quiz'); const f = $('quiz-q-' + q); f.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'auto' : 'smooth' }); f.focus({ preventScroll: true }); return; }
      if (link) { e.preventDefault(); showCard(link.dataset.card); return; }
      if (e.target.closest('#learn-to-quiz')) { e.preventDefault(); switchTab('quiz'); $('quiz-title').focus(); }
    });
    $('panel-quiz').addEventListener('click', e => {
      const opt = e.target.closest('.quiz-option');
      if (opt) { const [, i, j] = opt.id.match(/quiz-opt-(\d+)-(\d+)/); answerQuiz(Number(i), Number(j)); return; }
      const review = e.target.closest('.quiz-review');
      if (review) { e.preventDefault(); showCard(review.dataset.card, Number(review.dataset.question)); }
    });
    $('quiz-reset').addEventListener('click', () => { state.quiz = T.quiz('ja').map(() => ({ wrong: [], right: false, first: null })); renderQuiz(); $('quiz-title').focus(); });
    // Card figures: the building with the doors a key opens, or pin stacks
    // drawn as in the side view (pin 1 of room 101: cuts 1 and 3).
    // one: pin 5 of 101 with the names of its parts; pair: pin 1 of 101 with
    // cut 1 (left) and with cut 3 (right), cut out of the side view.
    const STACKS = {
      one: { lock: '101', cuts: C.GMK, insertion: 0, crop: false, view: '806 70 256 330' },
      pair: { sets: [[1, 3], [1, 3]].concat(C.lockCuts('101').slice(2)), cuts: [1, 3, 1, 1, 5], insertion: 1, ...PAIR },
      // An ordinary pin tumbler lock: one break in each pin, the key in and lined up.
      plain: { sets: PLAIN_CUTS.map(c => [c]), cuts: PLAIN_CUTS, insertion: 1 }
    };
    T.cards(state.lang).forEach(c => {
      if (!c.figure) return;
      const [kind, arg] = c.figure.split(':');
      if (kind === 'stacks') pinPicture('card-fig-' + c.number, STACKS[arg]);
      else D.renderBuilding($('card-fig-' + c.number), { lang: state.lang, lock: null, opened: C.doorsOpenedBy(C.parseCuts(arg)), static: true });
      $('card-fig-' + c.number).setAttribute('aria-label', c.figureLabel);
      $('card-fig-' + c.number).removeAttribute('aria-labelledby');
    });
    renderQuiz();
  }

  // ---------- Behavior ----------
  // A picture of pins drawn by the side view of "Open with a key": a still
  // picture with a short line at each break.
  // Two pins drawn as a lock of their own (the housing and plug close after them).
  const PAIR = { pinCount: 2, masterLengths: true };
  function pinPicture(id, opts) {
    // Whole locks: on a wide screen the picture is larger, so its labels are drawn
    // smaller and keep about the size of the text. Cut-out pins keep their size.
    const big = !opts.view && !opts.pinCount && figWide.matches;
    LAST[id] = opts;
    // On the narrowest screens a whole lock that can be lifted is cut a little
    // closer, so each pin keeps 44px or more to take hold of.
    const close = !opts.view && !opts.pinCount && LIFTABLE[id] && narrowFig.matches ? { view: '486 40 432 370' } : {};
    const names = PIN_NAMES[id] ? { pinNames: PIN_NAMES[id]().map(p => p.lines) } : {};
    const lifts = LIFT[id] ? LIFT[id].lifts : null;
    D.renderSide($(id), Object.assign({ lang: state.lang, lock: '101', angle: 0, selected: 2, crop: true, static: true, splitMarks: true, markSelected: false, labelScale: big ? 0.55 : 1 }, opts, close, names, lifts ? { lifts, holds: LIFT[id].holds, insertion: 0 } : {}));
    $(id).setAttribute('role', LIFTABLE[id] ? 'group' : 'img');
    if (LIFTABLE[id]) {
      addLiftTargets(id);
      if ($(id + '-lift-line')) setText(id + '-lift-line', liftLineText(id));
      if (id === 'pins101') markCutsTable();
    }
  }

  // ---------- Lifting pins by hand ----------
  // In the pictures of "Keys and doors" and "Count the keys", a pin can be
  // picked up and pushed up, the way a key would lift it. Where a break
  // reaches the shear line it stops lightly. The value is the height in cut
  // heights (C.REST_LIFT is where it rests with no key: lower than any cut).
  // The ordinary lock of the review card: no master pins.
  const PLAIN_CUTS = [3, 1, 4, 2, 5];
  const LIFTABLE = { 'card-fig-01': [0, 1, 2, 3, 4], pins101: [0, 1, 2, 3, 4], 'three-figure': [0, 1], 'gap-figure': [0, 1], 'count-room-fig': [0, 1, 2, 3, 4], 'count-entrance-fig': [0, 1, 2, 3, 4] };
  const LIFT = {}, LAST = {};
  // The two-pin pictures name their pins under them, and the sentences use the same names.
  const PIN_NAMES = {
    'three-figure': () => [{ lines: state.lang === 'ja' ? ['101の', '1番'] : ['Lock', '101,', 'pin 1'], name: U('101の1番', 'Lock 101, pin 1') }, { lines: state.lang === 'ja' ? ['その部屋の', '1番'] : ['Room', 'lock,', 'pin 1'], name: U('その部屋の1番', 'The room lock, pin 1') }],
    'card-fig-04': () => [{ lines: [U('鍵山1', 'Cut 1')], name: U('鍵山1', 'Cut 1') }, { lines: [U('鍵山3', 'Cut 3')], name: U('鍵山3', 'Cut 3') }],
    'gap-figure': () => [{ lines: [U('差2', 'Gap 2'), U('（1と3）', '(1, 3)'), U('長さ2', 'length 2')], name: U('差2（1と3）のピン', 'The gap-2 pin (1 and 3)') }, { lines: [U('差1', 'Gap 1'), U('（2と3）', '(2, 3)'), U('長さ1', 'length 1')], name: U('差1（2と3）のピン', 'The gap-1 pin (2 and 3)') }]
  };
  const pinLabel = (id, i) => PIN_NAMES[id] ? PIN_NAMES[id]()[i].name : U((i + 1) + '番', 'Pin ' + (i + 1));
  let lifting = null;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const setsOf = id => LAST[id].sets || C.lockCuts(LAST[id].lock || '101');
  // Where each pin is now: lifted by hand, or held by the key in the picture.
  function liftsOf(id) {
    if (LIFT[id]) return LIFT[id].lifts;
    const o = LAST[id];
    return C.sampleSets(setsOf(id), o.cuts || C.GMK, o.insertion || 0).pins.map(p => p.lift);
  }
  // A pin let go at the shear line stays split there: the parts above it are
  // caught on the housing (holds[i] is the height they were held at), and the
  // parts below fall into the plug.
  const holdsOf = id => (LIFT[id] && LIFT[id].holds) || [null, null, null, null, null];
  // The height that counts for lining up: where the upper parts are held, or the pin itself.
  const lineHeight = (id, i) => { const hd = holdsOf(id)[i]; return hd === null ? liftsOf(id)[i] : hd; };
  const breakName = (fromTop, breaks) => breaks === 1 ? U('切れ目', 'the break') : breaks === 3
    ? [U('上の切れ目', 'the upper break'), U('真ん中の切れ目', 'the middle break'), U('下の切れ目', 'the lower break')][fromTop]
    : [U('上の切れ目', 'the upper break'), U('下の切れ目', 'the lower break')][fromTop];
  const heightText = v => String(Math.round(v * 10) / 10);
  // The parts below a break at the shear line, which fall when the pin is let go there.
  function fallenParts(set, cut) {
    const b = C.liftedBreak(set, cut), below = b.breaks - b.fromTop - 1;
    if (below === 0) return U('下ピン', 'the key pin');
    return b.breaks === 3 ? U('下ピンとマスターピン' + below + 'つ', 'the key pin and ' + below + (below === 1 ? ' master pin' : ' master pins')) : U('下ピンとマスターピン', 'the key pin and the master pin');
  }
  // The sentence for a pin at a lift: which break lined up, and the cut height that holds it there.
  function liftSentence(id, i, lift) {
    const set = setsOf(id)[i], b = C.liftedBreak(set, lift), who = pinLabel(id, i);
    if (!b) return lift > C.REST_LIFT ? U(who + '：持ち上げています。どの切れ目もシアラインにそろっていません。', who + ': lifted, but no break is at the shear line.') : '';
    const others = set.slice().sort((x, y) => x - y).filter(c => c !== b.cut).map(c => ({ cut: c, name: breakName(C.liftedBreak(set, c).fromTop, b.breaks) }));
    const head = U(who + '：' + breakName(b.fromTop, b.breaks) + 'がシアラインにそろいました。鍵山の高さ' + b.cut + 'の鍵と同じ位置です。',
      who + ': ' + breakName(b.fromTop, b.breaks) + ' is at the shear line, as with cut height ' + b.cut + '. ');
    // A pin with one break lines up with one cut height only.
    if (!others.length) return head + U('切れ目が1つなので、高さ' + b.cut + 'でだけそろいます。', 'One break: only ' + b.cut + ' lines it up.');
    return head + U(others.map(o => o.name.replace('の切れ目', '') + 'は高さ' + o.cut).join('、') + 'でそろいます。', cap(listEn(others.map(o => o.name + ' lines up at ' + o.cut))) + '.');
  }
  // The sentence for a pin let go at the shear line: what stayed and what fell.
  function heldSentence(id, i, cut) {
    const set = setsOf(id)[i], b = C.liftedBreak(set, cut), who = pinLabel(id, i);
    return U(who + '：' + breakName(b.fromTop, b.breaks) + 'でそろえて離したので、シアラインより上は残り、' + fallenParts(set, cut) + 'は落ちました（鍵山の高さ' + cut + 'の位置）。',
      who + ': let go with ' + breakName(b.fromTop, b.breaks) + ' at the shear line, so the parts above it stayed and ' + fallenParts(set, cut) + ' fell (cut height ' + cut + ').');
  }
  // The line above a picture that can be lifted: how to, what the last pin did, or all five split at the shear line.
  const keyed = id => Boolean(LAST[id]) && LAST[id].insertion === 1;
  function liftLineText(id) {
    const hint = U('ピンをつまんで上下に動かせます（矢印キーでも）。' + (keyed(id) ? '持ち上げるあいだは、鍵を抜いた状態で見せます。' : ''), 'Pick up a pin and move it up or down (or use the arrow keys).' + (keyed(id) ? ' While you hold a pin, the key is shown out of the lock.' : ''));
    // The review card opens on the key in and every pin lined up.
    if (!LIFT[id] && id === 'card-fig-01') return U('5本とも切れ目がシアラインにそろっているので、内筒が回ります。ピンをつまむと、ずれたときに内筒が止まるようすを確かめられます。', 'The breaks of all five pins are at the shear line, so the plug turns. Pick up a pin to see how the plug stops when one is off.');
    if (!LIFT[id]) return hint;
    const sets = setsOf(id), heights = LIFTABLE[id].map(k => lineHeight(id, k));
    if (LIFTABLE[id].length === 5 && heights.every((v, k) => C.liftedBreak(sets[k], v))) {
      const lock = LAST[id].lock || (LAST[id].sets ? null : '101'), text = heights.map(v => String(v)).join('');
      const opens = lock ? U('（' + lockName(lock) + 'が開きます）', ' (' + (lock === C.ENTRANCE ? 'the entrance' : lock) + ' opens)') : U('（扉が開きます）', ' (the door opens)');
      // Split at the shear line (let go there), or lined up and still held by the keys.
      const split = LIFTABLE[id].every(k => holdsOf(id)[k] !== null);
      return U('5本とも' + (split ? 'シアラインで分かれました' : '切れ目がシアラインにそろいました') + '。鍵山の高さ' + text + 'の鍵を差したときと同じで、内筒が回ります' + opens + '。',
        'All five pins are ' + (split ? 'split at' : 'lined up at') + ' the shear line, as with key ' + text + ': the plug turns' + opens + '.');
    }
    // A pin let go at the shear line: said again in the language now shown.
    if (LIFT[id].kept) return heldSentence(id, LIFT[id].kept.pin, LIFT[id].kept.cut);
    // Nothing to say about the last pin (it is back at rest): the hint again.
    return liftSentence(id, LIFT[id].moved, liftsOf(id)[LIFT[id].moved]) || hint;
  }
  // The table of step 3 follows the pins of 101: the row of the pin moved, and the cell of each break at the shear line.
  function markCutsTable() {
    const on = Boolean(LIFT.pins101), sets = C.lockCuts('101');
    for (let i = 0; i < 5; i += 1) {
      const row = $('cuts101-row-' + i);
      if (!row) return;
      const b = on ? C.liftedBreak(sets[i], lineHeight('pins101', i)) : null;
      row.dataset.hl = String(on && LIFT.pins101.moved === i);
      $('cuts101-up-' + i).dataset.hl = String(Boolean(b) && b.fromTop === 0);
      $('cuts101-low-' + i).dataset.hl = String(Boolean(b) && b.fromTop === 1);
    }
  }
  function addLiftTargets(id) {
    const svg = $(id), lifts = liftsOf(id), sets = setsOf(id), holds = holdsOf(id);
    for (const i of LIFTABLE[id]) {
      const x = 492 + C.POSITIONS[i] * 3, v = lineHeight(id, i), b = C.liftedBreak(sets[i], v);
      const r = document.createElementNS(SVGNS, 'rect');
      const state0 = holds[i] !== null ? U('シアラインで分かれ、上は鍵山の高さ' + heightText(v) + 'の位置に残っている', 'split at the shear line; the upper parts stay at cut height ' + heightText(v))
        : (lifts[i] === C.REST_LIFT ? U('元の位置', 'resting') : U('鍵山の高さ' + heightText(lifts[i]) + 'の位置', 'at cut height ' + heightText(lifts[i]))) + (b ? U('。' + breakName(b.fromTop, b.breaks) + 'がシアラインにそろっている', '; ' + breakName(b.fromTop, b.breaks) + ' is at the shear line') : '');
      const attrs = { x: x - 36, y: 98, width: 72, height: 240, class: 'lift-target', 'data-lift-pin': i, 'data-held': String(holds[i] !== null), tabindex: 0, role: 'slider', 'aria-orientation': 'vertical',
        'aria-label': U(pinLabel(id, i) + (/ピン$/.test(pinLabel(id, i)) ? '' : 'のピン') + 'を持ち上げる', 'Lift ' + pinLabel(id, i).charAt(0).toLowerCase() + pinLabel(id, i).slice(1)), 'aria-valuemin': C.REST_LIFT, 'aria-valuemax': C.LIFT_MAX, 'aria-valuenow': heightText(v),
        'aria-valuetext': state0 };
      for (const [k, val] of Object.entries(attrs)) r.setAttribute(k, String(val));
      if (lifting && lifting.id === id && lifting.i === i) r.setAttribute('data-dragging', 'true');
      svg.append(r);
      // The ring shown on focus: as wide as the pin chamber, so it covers no other pin or name.
      const ring = document.createElementNS(SVGNS, 'rect');
      for (const [k, val] of Object.entries({ x: x - 16, y: 100, width: 32, height: 214, rx: 5, class: 'lift-ring', 'aria-hidden': 'true' })) ring.setAttribute(k, String(val));
      svg.append(ring);
    }
  }
  function ensureLift(id, i) {
    if (LIFT[id]) return;
    // With a key in the picture, taking hold of a pin takes the key out:
    // the other pins drop, and this one stays where the key held it.
    const now = liftsOf(id);
    LIFT[id] = { lifts: now.map((v, k) => k === i ? v : C.REST_LIFT), holds: [null, null, null, null, null], moved: i };
  }
  // Take hold of a pin: a pin split at the shear line comes together again where its upper parts are.
  function takeHold(id, i) {
    ensureLift(id, i);
    const hd = LIFT[id].holds[i];
    if (hd !== null) { LIFT[id].holds = LIFT[id].holds.slice(); LIFT[id].holds[i] = null; LIFT[id].lifts = LIFT[id].lifts.slice(); LIFT[id].lifts[i] = hd; }
    return LIFT[id].lifts[i];
  }
  function setLift(id, i, value, focus) {
    takeHold(id, i);
    LIFT[id].lifts = LIFT[id].lifts.slice();
    LIFT[id].lifts[i] = C.snapLift(setsOf(id)[i], value);
    LIFT[id].moved = i;
    delete LIFT[id].kept;
    drawLift(id, focus ? i : null);
  }
  function drawLift(id, focusPin) {
    pinPicture(id, LAST[id]);
    if (focusPin !== null && focusPin !== undefined) { const t = $(id).querySelector('[data-lift-pin="' + focusPin + '"]'); if (t) t.focus(); }
  }
  function resetLift(id) { delete LIFT[id]; if (LAST[id]) drawLift(id, null); }
  // Put one pin back where it rests (Home).
  function dropPin(id, i, focus) {
    ensureLift(id, i);
    LIFT[id].holds = LIFT[id].holds.slice(); LIFT[id].holds[i] = null;
    LIFT[id].lifts = LIFT[id].lifts.slice(); LIFT[id].lifts[i] = C.REST_LIFT; LIFT[id].moved = i; delete LIFT[id].kept;
    drawLift(id, focus ? i : null);
  }
  // Let go. Think of a light turning force on the plug: at the shear line the
  // parts above it are caught on the housing and stay, and the parts below fall
  // into the plug. Anywhere else the spring takes the whole pin back down.
  function release(id, i, focus) {
    if (!LIFT[id]) { drawLift(id, null); return; }
    const from = LIFT[id].lifts[i], set = setsOf(id)[i];
    const lined = Boolean(C.liftedBreak(set, from));
    if (lined) { LIFT[id].holds = LIFT[id].holds.slice(); LIFT[id].holds[i] = from; LIFT[id].kept = { pin: i, cut: from }; }
    else delete LIFT[id].kept;
    LIFT[id].moved = i;
    if (from === C.REST_LIFT) { drawLift(id, focus ? i : null); return; }
    const owner = LIFT[id];
    const settle = v => { if (LIFT[id] !== owner) return; LIFT[id].lifts = LIFT[id].lifts.slice(); LIFT[id].lifts[i] = v; drawLift(id, focus ? i : null); };
    if (reduced.matches) { settle(C.REST_LIFT); return; }
    const t0 = performance.now(), span = 60 * (from - C.REST_LIFT);
    const fall = now => {
      // Taking hold of this pin again stops its fall; another pin of the picture does not.
      if (LIFT[id] !== owner || (lifting && lifting.id === id && lifting.i === i)) return;
      const k = Math.min(1, (now - t0) / span);
      settle(k < 1 ? C.REST_LIFT + (from - C.REST_LIFT) * (1 - k) : C.REST_LIFT);
      if (k < 1) requestAnimationFrame(fall);
    };
    requestAnimationFrame(fall);
  }
  function svgY(svg, e) {
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse()).y;
  }
  function bindLift(id) {
    const svg = $(id);
    svg.addEventListener('pointerdown', e => {
      const t = e.target.closest && e.target.closest('[data-lift-pin]');
      if (!t || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      const i = Number(t.getAttribute('data-lift-pin'));
      const start = takeHold(id, i);
      lifting = { id, i, pointer: e.pointerId, y: svgY(svg, e), start };
      svg.setPointerCapture(e.pointerId);
      setLift(id, i, start, true);
    });
    svg.addEventListener('pointermove', e => {
      if (!lifting || lifting.id !== id || lifting.pointer !== e.pointerId) return;
      setLift(id, lifting.i, lifting.start + (lifting.y - svgY(svg, e)) / 8, true);
    });
    const end = e => {
      if (!lifting || lifting.id !== id || lifting.pointer !== e.pointerId) return;
      const i = lifting.i; lifting = null; release(id, i, false);
    };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
    // A finger on a pin moves the pin, not the page.
    svg.addEventListener('touchstart', e => { if (e.target.closest && e.target.closest('[data-lift-pin]')) e.preventDefault(); }, { passive: false });
    // Keys: the arrows move and hold a pin; Enter or Space lets it go; Home puts it back.
    svg.addEventListener('keydown', e => {
      const t = e.target.closest && e.target.closest('[data-lift-pin]');
      if (!t) return;
      const i = Number(t.getAttribute('data-lift-pin'));
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (LIFT[id] && holdsOf(id)[i] === null) release(id, i, true); return; }
      if (e.key === 'Home') { e.preventDefault(); dropPin(id, i, true); return; }
      const now = lineHeight(id, i);
      const next = { ArrowUp: Math.floor(now + 1e-9) + 1, ArrowRight: Math.floor(now + 1e-9) + 1, ArrowDown: Math.ceil(now - 1e-9) - 1, ArrowLeft: Math.ceil(now - 1e-9) - 1, End: C.LIFT_MAX, PageUp: C.LIFT_MAX, PageDown: C.REST_LIFT }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      setLift(id, i, clamp(next, C.REST_LIFT, C.LIFT_MAX), true);
    });
    $(id + '-lift-reset').addEventListener('click', () => resetLift(id));
  }
  // The line above a picture that can be lifted, and under it the reset and how letting go works.
  const liftLine = id => h('p', { id: id + '-lift-line', class: 'lift-line', role: 'status' });
  const liftBar = id => h('div', { class: 'lift-bar' }, h('p', { class: 'small' }, U('内筒に軽く回す力がかかっているつもりで、シアラインにそろえて離すと、シアラインより上の部品は外筒に引っかかって残ります。ほかの位置で離すと、バネで元へ戻ります。', 'Think of a light turning force on the plug: let a pin go at the shear line, and the parts above it catch on the housing and stay. Let it go anywhere else, and the spring takes it back down.')), btn(id + '-lift-reset', U('元に戻す', 'Put back'), 'lift-reset'));
  function bind() {
    $('language').addEventListener('click', () => { stop(); state.lang = state.lang === 'ja' ? 'en' : 'ja'; save('lang'); syncUrlLang(); const f = document.activeElement && document.activeElement.id; shell(); if (f && $(f)) $(f).focus(); });
    $('theme').addEventListener('click', () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; save('theme'); shell(); $('theme').focus(); });
    $('help-open').addEventListener('click', () => { stop(); $('help').showModal(); });
    $('help-close').addEventListener('click', () => $('help').close());
    $('help').addEventListener('click', e => { if (e.target === $('help')) $('help').close(); });
    TABS.forEach(([id], i) => {
      $('tab-' + id).addEventListener('click', () => switchTab(id));
      $('tab-' + id).addEventListener('keydown', e => {
        const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
        if (k === undefined) return;
        e.preventDefault();
        switchTab(TABS[(k + TABS.length) % TABS.length][0], true);
      });
    });
    document.querySelectorAll('details[data-open-key]').forEach(d => d.addEventListener('toggle', () => { state.open[d.dataset.openKey] = d.open; }));
    // Key tab.
    // Step 2: a door in the building picture (mouse, touch, Enter, or Space).
    const pickDoor = e => { const g = e.target.closest('[data-door]'); if (g) chooseLock(g.getAttribute('data-door')); };
    $('building').addEventListener('click', pickDoor);
    $('building').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickDoor(e); } });
    // Step 1: a key card. The key goes into the lock that is shown.
    ['gmk', 'floor', 'room', 'other'].forEach(which => $('key-' + which).addEventListener('click', () => {
      if (busy()) return;
      const ch = choices(state.lock);
      let id;
      if (which === 'other') {
        if (C.keyOfCuts(state.cuts) && C.keyOfCuts(state.cuts).id === otherKey()) state.otherIndex = (state.otherIndex + 1) % ch.others.length;
        id = otherKey();
      } else id = ch[which];
      state.cardNote = null;
      setCuts(C.keyById(id).cuts);
      start('in');
    }));
    $('key-action').addEventListener('click', () => {
      if (state.phase === 'in' || state.phase === 'out') { stop(); render(); return; }
      if (state.angle > 0) return;
      start(state.insertion === 1 ? 'out' : 'in');
    });
    $('turn-action').addEventListener('click', () => {
      if (state.phase === 'turn' || state.phase === 'back') { stop(); render(); return; }
      if (state.angle > 0) { start('back'); return; }
      if (!sample().canTurn || state.phase) return;
      start('turn');
    });
    $('reset').addEventListener('click', () => { keyOut(); render(); });
    $('speed').addEventListener('change', e => { state.speed = e.target.value; save('speed'); });
    $('insertion').addEventListener('input', e => { if (state.angle > 0) { render(); return; } stop(); state.insertion = Number(e.target.value) / 1000; render(); });
    for (let i = 0; i < 5; i += 1) $('cut-' + i).addEventListener('change', e => {
      const v = clamp(Math.round(Number(e.target.value) || 1), 1, 5);
      const cuts = state.cuts.slice(); cuts[i] = v; setCuts(cuts); render();
    });
    $('view-toggle').addEventListener('click', () => { state.view = state.view === 'side' ? 'front' : 'side'; render(); });
    bindSide();
    // Doors tab.
    ['101', 'mk1', 'gmk'].forEach(id => $('step1-' + id).addEventListener('click', () => {
      state.step1 = id; state.answer = null; state.door = null; setCuts(C.keyById(id).cuts); render();
    }));
    [...ANSWERS, 'skip'].forEach(v => $('answer-' + v).addEventListener('click', () => { if (!state.step1) return; state.answer = v; render(); }));
    $('try-unintended').addEventListener('click', () => {
      const list = C.unintendedKeys();
      state.example = (state.example + 1) % list.length; delete LIFT.pins101;
      setCuts(C.parseCuts(list[state.example])); render();
    });
    $('send-to-key').addEventListener('click', () => {
      if (state.example < 0) return;
      const cuts = C.parseCuts(C.unintendedKeys()[state.example]);
      const rooms = C.doorsOpenedBy(cuts).filter(l => l !== C.ENTRANCE);
      state.lock = rooms[0] || '101'; setCuts(cuts); switchTab('key'); start('in');
    });
    [...ANSWERS4, 'skip'].forEach(v => $('answer4-' + v).addEventListener('click', () => { state.answer4 = v; render(); }));
    ['bars', 'map'].forEach(v => $('view4-' + v).addEventListener('click', () => { state.view4 = v; hideTip(); render(); }));
    $('map-prev').addEventListener('click', () => stepMap(-1));
    $('map-next').addEventListener('click', () => stepMap(1));
    buildTable(); buildMap(); buildMulti(); bindLearnQuiz();
    Object.keys(LIFTABLE).forEach(bindLift);
    // Count tab.
    [0, 1, 2].forEach(i => $('count-' + i).addEventListener('click', () => { state.counted[i] = true; render(); }));
    $('count-lock').addEventListener('click', () => { state.countLocks = true; render(); });
    [1, 2, 3, 4].forEach((v, i, all) => {
      $('floors-' + v).addEventListener('click', () => { state.floors = v; render(); });
      $('floors-' + v).addEventListener('keydown', e => {
        const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!d) return;
        e.preventDefault(); state.floors = all[((state.floors ? all.indexOf(state.floors) : i) + d + all.length) % all.length]; render(); $('floors-' + state.floors).focus();
      });
    });
  }

  function buildTable() {
    const table = $('key-table');
    table.append(h('caption', { class: 'sr-only' }, U('鍵（行）と扉（列）。●は開くことを表す。', 'Keys (rows) and doors (columns). ● means it opens.')),
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, U('鍵＼扉', 'Key \\ door')), C.LOCKS.map(lock => h('th', { scope: 'col' }, btn('door-' + lock, lockName(lock), 'table-head'))))),
      h('tbody', null, C.KEYS.map(k => h('tr', { 'data-key': k.id }, h('th', { scope: 'row' }, btn('row-' + k.id, cap(keyName(k.id)), 'table-head', { 'aria-describedby': 'table-line' })),
        C.LOCKS.map(lock => h('td', { 'data-lock': lock, 'data-opens': String(C.opens(k.cuts, lock)) }, C.opens(k.cuts, lock) ? h('span', { 'aria-label': U('開く', 'opens') }, '●') : h('span', { class: 'sr-only' }, U('開かない', 'does not open'))))))));
    C.KEYS.forEach(k => $('row-' + k.id).addEventListener('click', () => { state.door = null; setCuts(k.cuts); render(); }));
    C.LOCKS.forEach(lock => $('door-' + lock).addEventListener('click', () => { state.door = state.door === lock ? null : lock; render(); }));
  }

  let mapRest = 0, mapGlobals = false;
  const MAP = C.mapCells();
  const FLAT = MAP.flat();
  // The map in three blocks, one for each cut at pin 3 (1, 3, 5). In each
  // block, rows are pins 1 and 2 and columns pins 4 and 5: 9 × 9 cells that
  // stay large enough to read and press on a narrow screen.
  const PAIRS = [];
  for (const x of C.MAP_CUTS) for (const y of C.MAP_CUTS) PAIRS.push('' + x + y);
  // Rows (first two digits) and columns (last two) where no key opens any room.
  const GRAY_ROWS = PAIRS.filter(p => FLAT.filter(c => c.text.slice(0, 2) === p).every(c => c.rooms === 0));
  const GRAY_COLS = PAIRS.filter(p => FLAT.filter(c => c.text.slice(3) === p).every(c => c.rooms === 0));
  const GRAY_NOTE = () => U('灰色の行・列：1・2けた目が' + GRAY_ROWS.join('・') + 'の鍵は、1階の錠前（1・2番は' + C.lockCuts('101')[0].join('か') + '）にも2階の錠前（' + C.lockCuts('201')[0].join('か') + '）にもそろわないので、どの部屋も開けません。4・5けた目が' + GRAY_COLS.join('・') + 'の鍵も、どの部屋の錠前にもそろいません。',
    'Gray rows and columns: keys whose first two digits are ' + listEn(GRAY_ROWS) + ' fit neither the floor 1 locks (pins 1-2 take ' + C.lockCuts('101')[0].join(' or ') + ') nor the floor 2 locks (' + C.lockCuts('201')[0].join(' or ') + '), so they open no room. Keys whose last two digits are ' + listEn(GRAY_COLS) + ' fit no room lock either.');
  const cellAt = (b, r, c) => PAIRS[r] + C.MAP_CUTS[b] + PAIRS[c];
  const whereIs = text => ({ b: C.MAP_CUTS.indexOf(Number(text[2])), r: PAIRS.indexOf(text.slice(0, 2)), c: PAIRS.indexOf(text.slice(3)) });
  function buildMap() {
    const grid = $('key-map');
    const byText = Object.fromEntries(FLAT.map(c => [c.text, c]));
    C.MAP_CUTS.forEach((cut3, b) => grid.append(h('div', { class: 'map-block', role: 'grid', 'aria-label': U('3けた目が' + cut3 + 'の鍵', 'Keys whose third digit is ' + cut3) },
      h('p', { class: 'map-block-title' }, U('3けた目が' + cut3, 'Third digit ' + cut3)),
      h('p', { class: 'map-block-axes' }, U('行：1・2けた目　列：4・5けた目', 'Rows: digits 1-2, columns: digits 4-5')),
      h('div', { class: 'map-row map-head', role: 'row' }, h('span', { class: 'map-corner', role: 'columnheader' }, h('span', { class: 'sr-only' }, U('1・2けた目＼4・5けた目', 'Digits 1-2 \\ digits 4-5'))), PAIRS.map((p, c) => h('span', { class: 'map-col-label', role: 'columnheader', id: 'mapcol-' + b + '-' + c }, p))),
      PAIRS.map((row, r) => h('div', { class: 'map-row', role: 'row' },
        h('span', { class: 'map-row-label', role: 'rowheader', id: 'maprow-' + b + '-' + r }, row),
        PAIRS.map((col, c) => {
          const cell = byText[cellAt(b, r, c)];
          return h('button', { type: 'button', role: 'gridcell', class: 'map-cell', id: 'cell-' + cell.text, tabindex: -1, 'data-rooms': String(Math.min(cell.rooms, 3)), 'data-handed': cell.key ? 'true' : 'false',
            'aria-label': cell.text + '：' + (cell.rooms ? U('部屋' + cell.rooms + '枚', cell.rooms + (cell.rooms === 1 ? ' room' : ' rooms')) : U('部屋は開かない', 'no room')) + U('、入口', ', entrance') + (cell.key ? U('（' + keyName(cell.key) + '）', ' (' + keyName(cell.key) + ')') : '') });
        }))))));
    const tip = svgEl('map-tip', 'map-tip'); tip.setAttribute('aria-hidden', 'true'); tip.setAttribute('data-show', 'false');
    grid.append(tip);
    // A press chooses the key and closes the bubble (the line under the table says the same).
    let pressed = false;
    grid.addEventListener('pointerdown', () => { pressed = true; });
    grid.addEventListener('click', e => {
      const btn0 = e.target.closest('.map-cell'); if (!btn0) return;
      state.door = null; setCuts(C.parseCuts(btn0.id.slice(5))); render(); hideTip();
    });
    // The pointer resting on a cell for a moment shows it; moving or scrolling does not.
    grid.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(mapRest); hideTip();
      const c = e.target.closest('.map-cell');
      if (c) mapRest = setTimeout(() => { if (c.matches(':hover')) showTip(c); }, 450);
    });
    grid.addEventListener('pointerleave', () => { clearTimeout(mapRest); hideTip(); });
    // Focus from the keyboard shows it.
    grid.addEventListener('focusin', e => { const c = e.target.closest('.map-cell'); if (c && !pressed) showTip(c); pressed = false; });
    grid.addEventListener('focusout', e => { if (!e.relatedTarget || !grid.contains(e.relatedTarget)) hideTip(); });
    // The page-wide listeners are added once, not again each time the page is rebuilt.
    if (!mapGlobals) {
      mapGlobals = true;
      window.addEventListener('scroll', () => { clearTimeout(mapRest); hideTip(); }, { passive: true });
      document.addEventListener('pointerdown', e => { const map = $('key-map'); if (!map || !map.contains(e.target)) hideTip(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape') hideTip(); });
    }
    grid.addEventListener('keydown', e => {
      const btn0 = e.target.closest('.map-cell'); if (!btn0) return;
      let { b, r, c } = whereIs(btn0.id.slice(5));
      if (e.key === 'ArrowRight') { c += 1; if (c > 8) { if (b < 2) { b += 1; c = 0; } else c = 8; } }
      else if (e.key === 'ArrowLeft') { c -= 1; if (c < 0) { if (b > 0) { b -= 1; c = 8; } else c = 0; } }
      else if (e.key === 'ArrowDown') r = Math.min(8, r + 1);
      else if (e.key === 'ArrowUp') r = Math.max(0, r - 1);
      else if (e.key === 'Home') c = 0;
      else if (e.key === 'End') c = 8;
      else return;
      e.preventDefault();
      const text = cellAt(b, r, c);
      state.door = null; setCuts(C.parseCuts(text)); render(); $('cell-' + text).focus();
    });
  }
  // The keys that open two or more room doors, by the number of doors.
  const MULTI = [...new Set(FLAT.filter(c => c.rooms >= 2).map(c => c.rooms))].sort((x, y) => y - x)
    .map(rooms => ({ rooms, cells: FLAT.filter(c => c.rooms === rooms) }));
  // How many of the keys made of 1, 3, and 5 open each number of room doors.
  const ROOM_ROWS = [...new Set(FLAT.map(c => c.rooms))].sort((x, y) => x - y).map(rooms => ({ rooms, count: FLAT.filter(c => c.rooms === rooms).length }));
  function buildMulti() {
    fill('multi-keys', MULTI.map(g => h('div', { class: 'multi-group', role: 'group', 'aria-labelledby': 'multi-head-' + g.rooms },
      h('p', { class: 'multi-head', id: 'multi-head-' + g.rooms }, U('部屋' + g.rooms + '枚（' + g.cells.length + '通り）', g.rooms + ' room doors (' + g.cells.length + ')')),
      h('div', { class: 'multi-tags' }, g.cells.map(c => btn('tag-' + c.text, [c.text, c.key ? h('span', { class: 'tag-handed' }, U('配った鍵', 'handed out')) : null], 'key-tag',
        { 'data-handed': c.key ? 'true' : 'false', 'aria-pressed': 'false', 'aria-label': c.text + (c.key ? U('（配った鍵：' + keyName(c.key) + '）', ' (handed out: ' + keyName(c.key) + ')') : '') }))))));
    $('multi-keys').addEventListener('click', e => {
      const t = e.target.closest('.key-tag'); if (!t) return;
      state.door = null; setCuts(C.parseCuts(t.id.slice(4))); render();
      // The building picture comes into view (at once with less motion); the tag keeps the focus.
      const view = $('multi-building').closest('.multi-view');
      if (view.scrollIntoView) view.scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'auto' : 'smooth' });
    });
  }
  // One line for a key: the doors it opens and how many of them are rooms.
  function keyLine(cuts) {
    const text = C.cutsText(cuts), opened = C.doorsOpenedBy(cuts), rooms = opened.filter(l => l !== C.ENTRANCE).length, k = C.keyOfCuts(cuts);
    const given = k ? U('（配った鍵：' + keyName(k.id) + '）', ' (handed out: ' + keyName(k.id) + ')') : '';
    if (!opened.length) return U(text + '：どの扉も開かない', text + ': opens no door');
    return U(text + '：' + listJa(opened.map(lockName)) + 'が開く（部屋' + rooms + '枚）' + given, text + ': opens ' + listEn(opened.map(l => l === C.ENTRANCE ? 'the entrance' : l)) + ' (' + rooms + (rooms === 1 ? ' room)' : ' rooms)') + given);
  }
  // The bubble by a cell of the map. It is drawn in an SVG laid over the map
  // (positions are attributes), and hidden from screen readers: the cell's
  // own name already says the same.
  const TIP_FONT = 13, TIP_LINE = 18, TIP_PAD = 8;
  function tipLines(text) {
    const cuts = C.parseCuts(text), k = C.keyOfCuts(cuts);
    const opened = C.doorsOpenedBy(cuts), rooms = opened.filter(l => l !== C.ENTRANCE).length;
    return [
      U('鍵山の高さ' + text + 'の鍵', 'Key with cut heights ' + text),
      opened.length ? U(listJa(opened.map(lockName)) + 'が開く（部屋' + rooms + '枚）', 'Opens ' + listEn(opened.map(l => l === C.ENTRANCE ? 'the entrance' : l)) + ' (' + rooms + (rooms === 1 ? ' room)' : ' rooms)')) : U('どの扉も開かない', 'Opens no door'),
      U('1・2番＝' + text.slice(0, 2) + '、3番＝' + text[2] + '、4・5番＝' + text.slice(3), 'Pins 1-2 = ' + text.slice(0, 2) + ', pin 3 = ' + text[2] + ', pins 4-5 = ' + text.slice(3)),
      k ? U('（配った鍵：' + keyName(k.id) + '）', '(Handed out: ' + keyName(k.id) + ')') : null
    ].filter(Boolean);
  }
  function hideTip() { const t = $('map-tip'); if (t) { t.setAttribute('data-show', 'false'); t.removeAttribute('data-cell'); } }
  function showTip(cell) {
    const tip = $('map-tip'), map = $('key-map');
    if (!tip || !cell || state.view4 !== 'map') return;
    const mr = map.getBoundingClientRect(), cr = cell.getBoundingClientRect();
    const W = Math.round(map.clientWidth), H = Math.round(map.clientHeight);
    tip.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    tip.setAttribute('data-show', 'true');
    tip.setAttribute('data-cell', cell.id.slice(5));
    tip.replaceChildren();
    const NS = 'http://www.w3.org/2000/svg';
    const make = (tag, attrs, text) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v)); if (text) n.textContent = text; tip.append(n); return n; };
    const box = make('rect', { rx: 6, class: 'tip-box' });
    const arrow = make('path', { class: 'tip-box' });
    // Lines wider than the map are broken between words (or after ・、 and before （).
    const room = W - 4 - TIP_PAD * 2;
    const lines = [];
    tipLines(cell.id.slice(5)).forEach((t, i) => {
      const attrs = { x: 0, y: 0, 'font-size': TIP_FONT, 'font-weight': i === 1 ? 700 : 400, class: 'tip-text' };
      const tokens = state.lang === 'en' ? t.split(/(?<= )/) : t.split(/(?<=[・、）])|(?=（)/);
      let cur = make('text', attrs, '');
      tokens.forEach(tok => {
        const before = cur.textContent;
        cur.textContent = before + tok;
        if (before && cur.getComputedTextLength() > room) { cur.textContent = before.trimEnd(); lines.push(cur); cur = make('text', attrs, tok); }
      });
      lines.push(cur);
    });
    const w = Math.min(W - 4, Math.max(...lines.map(l => l.getComputedTextLength())) + TIP_PAD * 2), hgt = lines.length * TIP_LINE + TIP_PAD * 2 - 4;
    const cx = cr.left - mr.left + cr.width / 2, top = cr.top - mr.top, bottom = top + cr.height;
    // Above the cell; below it near the top of the map. Never past the sides.
    const above = top - hgt - 10 >= 0;
    const y = above ? top - hgt - 8 : bottom + 8, x = clamp(cx - w / 2, 2, Math.max(2, W - w - 2));
    box.setAttribute('x', x); box.setAttribute('y', y); box.setAttribute('width', w); box.setAttribute('height', hgt);
    const ax = clamp(cx, x + 10, x + w - 10);
    arrow.setAttribute('d', above ? 'M' + (ax - 7) + ' ' + (y + hgt - 1) + 'L' + ax + ' ' + (y + hgt + 7) + 'L' + (ax + 7) + ' ' + (y + hgt - 1) + 'Z' : 'M' + (ax - 7) + ' ' + (y + 1) + 'L' + ax + ' ' + (y - 7) + 'L' + (ax + 7) + ' ' + (y + 1) + 'Z');
    lines.forEach((l, i) => { l.setAttribute('x', x + TIP_PAD); l.setAttribute('y', y + TIP_PAD + 10 + i * TIP_LINE); });
    tip.setAttribute('data-side', above ? 'above' : 'below');
  }
  function stepMap(d) {
    const i = FLAT.findIndex(c => C.sameCuts(c.cuts, state.cuts));
    const j = i < 0 ? 0 : (i + d + FLAT.length) % FLAT.length;
    state.door = null; setCuts(FLAT[j].cuts); render();
  }

  function setCuts(cuts) {
    stop();
    state.cuts = C.validateCuts(cuts);
    // A new key: the note about the key left in after changing the door no longer holds.
    state.cardNote = null;
    state.insertion = 0; state.angle = 0; state.view = 'side';
  }
  // Show another lock with the same key. If that key is now "someone else's
  // key" for this lock, the fourth card shows it, so one card stays pressed.
  function chooseLock(lock) {
    if (busy()) return;
    const before = choices(state.lock);
    state.lock = lock;
    const cur = C.keyOfCuts(state.cuts), others = choices(lock).others, after = choices(lock);
    const moved = cur && others.includes(cur.id) && (before.room === cur.id || before.floor === cur.id);
    state.cardNote = moved ? { card: before.room === cur.id ? 'room' : 'floor', now: before.room === cur.id ? after.room : after.floor, key: cur.id } : null;
    state.otherIndex = cur && others.includes(cur.id) ? others.indexOf(cur.id) : 0;
    keyOut();
    start('in');
  }
  function keyOut() { stop(); state.insertion = 0; state.angle = 0; state.view = 'side'; }
  const busy = () => state.angle > 0 || state.phase === 'turn' || state.phase === 'back';
  const sample = () => C.sample(state.lock, state.cuts, state.insertion);

  function switchTab(id, focus) {
    stop();
    state.tab = id;
    TABS.forEach(([t]) => { const b = $('tab-' + t); b.setAttribute('aria-selected', String(t === id)); b.tabIndex = t === id ? 0 : -1; });
    render();
    if (focus) $('tab-' + id).focus();
    const nav = document.querySelector('.tabs');
    if (nav.getBoundingClientRect().top < 0) scrollTo({ top: scrollY + $('panel-' + id).getBoundingClientRect().top - nav.offsetHeight - 8 });
  }

  // Animation of the key and the plug.
  function start(phase) {
    stop();
    if (phase === 'in' && state.insertion === 1) return;
    state.phase = phase;
    if (reduced.matches) { advance(Infinity); render(); return; }
    last = null; raf = requestAnimationFrame(tick); render();
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; last = null; if (state.phase) { state.phase = null; } }
  function tick(time) {
    const dt = last === null ? 16 : time - last; last = time;
    advance(dt); render();
    if (state.phase) raf = requestAnimationFrame(tick); else raf = 0;
  }
  function advance(dt) {
    const p = state.phase;
    if (p === 'in' || p === 'out') {
      const step = dt / DURATION.in[state.speed];
      state.insertion = p === 'in' ? Math.min(1, state.insertion + step) : Math.max(0, state.insertion - step);
      if ((p === 'in' && state.insertion === 1) || (p === 'out' && state.insertion === 0)) state.phase = null;
    } else if (p === 'turn' || p === 'back') {
      const step = TURN * dt / DURATION.turn[state.speed];
      state.angle = p === 'turn' ? Math.min(TURN, state.angle + step) : Math.max(0, state.angle - step);
      if (p === 'turn') state.view = 'front';
      if ((p === 'turn' && state.angle === TURN) || (p === 'back' && state.angle === 0)) { if (p === 'back') state.view = 'side'; state.phase = null; }
    }
  }

  // Drag the key in the side view; arrow keys move it too.
  function bindSide() {
    const svg = $('side');
    const point = e => { const m = svg.getScreenCTM(); return m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()).x : 0; };
    svg.addEventListener('pointerdown', e => {
      const target = e.target.closest('[data-key-drag]');
      if (!target || busy()) return;
      stop();
      drag = { id: e.pointerId, x: point(e), from: state.insertion };
      svg.setPointerCapture(e.pointerId); svg.classList.add('is-dragging');
      e.preventDefault();
    });
    svg.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      state.insertion = clamp(drag.from + (point(e) - drag.x) / (C.TIP * 3), 0, 1);
      render();
    });
    const end = e => { if (!drag || e.pointerId !== drag.id) return; drag = null; svg.classList.remove('is-dragging'); if (svg.hasPointerCapture(e.pointerId)) svg.releasePointerCapture(e.pointerId); render(); };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    svg.addEventListener('keydown', e => {
      const pin = e.target.closest('[data-pin-select]');
      if (pin && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); choosePin(Number(pin.dataset.pinSelect)); return; }
      if (!e.target.closest('[data-key-drag]') || busy()) return;
      const d = { ArrowRight: .05, ArrowLeft: -.05, Home: -1, End: 1 }[e.key];
      if (d === undefined) return;
      e.preventDefault(); stop();
      state.insertion = clamp(Math.round((state.insertion + d) * 100) / 100, 0, 1); render();
    });
    svg.addEventListener('click', e => { const pin = e.target.closest('[data-pin-select]'); if (pin) choosePin(Number(pin.dataset.pinSelect)); });
  }
  function choosePin(i) { state.selected = i; if (!wide.matches) state.view = 'front'; render(); }

  // ---------- Drawing the state ----------
  function render() {
    document.querySelectorAll('.panel').forEach(p => { p.hidden = p.id !== 'panel-' + state.tab; });
    if (state.tab === 'key') renderKey();
    if (state.tab === 'doors') renderDoors();
    if (state.tab === 'count') renderCount();
  }


  function renderKey() {
    const m = sample();
    const moving = Boolean(state.phase);
    const ch = choices(state.lock);
    const current = C.keyOfCuts(state.cuts);
    const opened = C.doorsOpenedBy(state.cuts);
    // Step 1: the four key cards. The room and floor cards follow the lock shown.
    const owner = k => k.kind === 'gmk' ? U('支配人', 'Manager') : k.kind === 'mk' ? U('清掃係', 'Cleaner') : U('客', 'Guest');
    const ownerOf = k => k.kind === 'mk' ? U(k.floor + '階の清掃係', 'Floor ' + k.floor + ' cleaner') : U(k.room + 'の客', 'Room ' + k.room + ' guest');
    const ids = { gmk: 'gmk', floor: ch.floor, room: ch.room, other: otherKey() };
    Object.entries(ids).forEach(([which, id]) => {
      const k = C.keyById(id);
      $('key-' + which).setAttribute('aria-pressed', String(Boolean(current) && current.id === id));
      $('key-' + which).setAttribute('aria-disabled', String(busy()));
      setText('key-name-' + which, which === 'other' ? U('ほかの人の鍵', 'Someone else’s key') : cap(keyName(id)));
      setText('key-sub-' + which, (which === 'other' ? keyRole(id) : owner(k)) + U('・', ' · ') + C.cutsText(k.cuts));
    });
    $('key-cards-why').hidden = !busy();
    setText('key-cards-why', busy() ? U('内筒を回しています。鍵を替えるには、先に「元に戻す」を押してください。', 'The plug is turned. To change the key, press “Turn it back” first.') : '');
    setText('key-next', state.lock === C.ENTRANCE ? '' : U('いろいろな鍵を試したら、最後に入口の扉も押してみてください。入口は、ほかの扉と作りが違います。', 'After trying several keys, press the entrance door last. The entrance is built differently from the other doors.'));
    // Step 2: the building. Redrawn only when what it shows changes, so a
    // door keeps keyboard focus while the key moves.
    const sig = [state.lang, state.lock, C.cutsText(state.cuts), busy()].join('|');
    if (buildingSig !== sig) { buildingSig = sig; D.renderBuilding($('building'), { lang: state.lang, lock: state.lock, opened }); $('building').setAttribute('aria-labelledby', 'door-pick-label'); }
    $('building').querySelectorAll('[data-door]').forEach(g => g.setAttribute('aria-disabled', String(busy())));
    // The result of steps 1 and 2 in one line.
    const kname = current ? keyRole(current.id) : U('配っていない鍵（鍵山の高さ' + C.cutsText(state.cuts) + '）', 'a key nobody was given (' + C.cutsText(state.cuts) + ')');
    const where = state.lock === C.ENTRANCE ? U('入口の錠前', 'the entrance lock') : U(state.lock + 'の錠前', 'the lock of room ' + state.lock);
    fill('key-result', h('span', { class: 'pick-num pick-num-result', 'aria-hidden': 'true' }, '3'),
      h('span', null, U(where + 'に' + (current ? kname.replace(/）$/, '・' + C.cutsText(state.cuts) + '）') : kname) + 'を差しました。', 'You put ' + (current ? 'the ' + kname.charAt(0).toLowerCase() + kname.slice(1).replace(/\)$/, ', ' + C.cutsText(state.cuts) + ')') : kname) + ' in ' + where + '. '),
        h('b', null, opened.length ? U('この鍵で開く扉は' + opened.length + '枚', 'This key opens ' + opened.length + (opened.length === 1 ? ' door' : ' doors')) : U('この鍵で開く扉はありません', 'This key opens no door')),
        opened.length ? U('（建物の図で開いている扉）です。', ' (the open doors in the picture).') : U('（建物の図の扉は全部閉じています）。', ' (every door in the picture is closed).'),
        state.cardNote ? h('span', { class: 'card-note' }, U('差しているのは' + keyName(state.cardNote.key) + 'のままです。', ' The key in the lock is still the ' + keyName(state.cardNote.key) + '.')) : null));
    // Diagrams.
    const stage = $('stage');
    stage.dataset.view = state.view;
    $('view-toggle').setAttribute('aria-checked', String(state.view === 'front'));
    stage.classList.toggle('tall', small.matches);
    const ds = { lang: state.lang, lock: state.lock, cuts: state.cuts, insertion: state.insertion, angle: state.angle, selected: state.selected, crop: !wide.matches, tall: small.matches, showBlockers: state.insertion === 1 && !moving && !m.allAligned, keyInteractive: !busy(), tight: tightFront.matches && !wide.matches };
    D.renderSide($('side'), ds);
    D.renderFront($('front'), ds);
    // Status.
    const label = (current ? cap(keyRole(current.id)) : U('配っていない鍵', 'A key never handed out'));
    setText('key-tag', C.cutsText(state.cuts));
    $('key-status').setAttribute('aria-live', moving || drag ? 'off' : 'polite');
    const s = keyStatus(m, label);
    // The entrance is the last lock to try: first say what it is built for.
    if (state.lock === C.ENTRANCE && !state.phase && state.angle === 0) s.body = U('入口は配った9本（客6・清掃係2・支配人1）のどれでも開く作りで、どのピンにもマスターピンが2つあります。', 'The entrance opens with any of the nine keys (6 guests’, 2 cleaners’, 1 manager’s); every stack has two master pins. ') + s.body;
    setText('key-title', s.title); setText('key-body', s.body);
    $('key-aha').hidden = !s.aha; setText('key-aha-text', s.aha || '');
    // Buttons.
    const inMotion = state.phase === 'in' || state.phase === 'out';
    setText('key-action', inMotion ? U('止める', 'Stop') : state.insertion === 1 ? U('鍵を抜く', 'Take the key out') : U('鍵を入れる', 'Insert key'));
    $('key-action').setAttribute('aria-disabled', String(state.angle > 0));
    const turning = state.phase === 'turn' || state.phase === 'back';
    setText('turn-action', turning ? U('止める', 'Stop') : state.angle > 0 ? U('元に戻す', 'Turn it back') : U('内筒を回す', 'Turn the plug'));
    const canTurn = m.canTurn && !inMotion;
    $('turn-action').setAttribute('aria-disabled', String(!(canTurn || state.angle > 0 || turning)));
    $('key-action').classList.toggle('primary', !inMotion && state.angle === 0 && !m.canTurn);
    $('turn-action').classList.toggle('primary', canTurn && state.angle === 0 && !turning);
    setText('key-why', state.angle > 0 ? U('鍵や扉を替えるには、先に「元に戻す」を押してください。', 'To change the key or the door, press “Turn it back” first.') : turning || canTurn ? '' : state.insertion < 1 ? U('鍵を奥まで入れると、内筒を回せるか確かめられます。', 'Put the key all the way in to see whether the plug turns.') : U('そろっていないピンがあるので、内筒は回りません。', 'Some pins are not lined up, so the plug does not turn.'));
    const pct = Math.round(state.insertion * 100);
    setText('insertion-value', pct + '%');
    if (document.activeElement !== $('insertion')) $('insertion').value = String(Math.round(state.insertion * 1000));
    $('insertion').disabled = state.angle > 0;
    for (let i = 0; i < 5; i += 1) { const inp = $('cut-' + i); if (document.activeElement !== inp) inp.value = String(state.cuts[i]); inp.disabled = busy(); }
  }

  const partName = (name, masters) => {
    if (name === 'key') return U('下ピン', 'key pin');
    if (name === 'driver') return U('上ピン', 'driver pin');
    return U('マスターピン', 'master pin');
  };
  function keyStatus(m, label) {
    if (state.phase === 'in') return { title: U('鍵を入れています', 'Putting the key in'), body: U('下ピンの先が鍵山をたどり、ピンが上下します。', 'The tips of the key pins follow the cuts, and each stack moves up and down.') };
    if (state.phase === 'out') return { title: U('鍵を抜いています', 'Taking the key out'), body: '' };
    if (state.angle > 0) {
      const pin = m.pins[state.selected];
      const masterIn = pin.parts.slice(1, -1).filter(p => p.top <= C.H + 1e-9).length;
      const masterOut = pin.masters - masterIn;
      return {
        title: state.angle === TURN ? U('内筒が回りました（' + label + '）', 'The plug turned (' + label + ')') : U('内筒が回っています', 'The plug is turning'),
        body: U('シアラインより下の部品は内筒と一緒に回り、上の部品は外筒に残ります。' + (state.selected + 1) + '番のマスターピンは、' + (masterOut && masterIn ? masterIn + '個が内筒と一緒に回り、' + masterOut + '個が外筒の側に残ります。' : masterIn ? '内筒と一緒に回ります。' : '外筒の側に残ります。'),
          'Parts below the shear line turn with the plug; parts above it stay in the housing. In pin ' + (state.selected + 1) + ', ' + (masterOut && masterIn ? masterIn + ' master pin turns with the plug and ' + masterOut + ' stays in the housing.' : masterIn ? 'the master pin turns with the plug.' : 'the master pin stays in the housing.')),
        aha: U('マスターピンがどちらの側に残るかは、鍵山の高さで決まります。', 'Which side a master pin ends up on depends on the cut height of the key.')
      };
    }
    if (state.insertion === 0) return { title: U('鍵は錠前の外にあります（' + label + '）', 'The key is outside the lock (' + label + ')'), body: U('「鍵を入れる」を押すか、図の鍵を右へ動かしてください。', 'Press “Insert key,” or move the key in the diagram to the right.') };
    if (state.insertion < 1) return { title: U('鍵が途中まで入っています', 'The key is part of the way in'), body: U('奥まで入れると、ピンの切れ目がシアラインにそろうか確かめられます。', 'Put it all the way in to see whether the breaks line up with the shear line.') };
    if (m.allAligned) {
      const groups = new Map();
      m.pins.forEach(pin => {
        const b = C.breakNames(pin);
        const both = b.below.startsWith('master') && b.above.startsWith('master');
        const text = both ? U('「マスターピンどうしの間」', 'between the two master pins') : U('「' + partName(b.below, b.masters) + 'と' + partName(b.above, b.masters) + 'の間」', 'between the ' + partName(b.below, b.masters) + ' and the ' + partName(b.above, b.masters));
        groups.set(text, (groups.get(text) || []).concat(pin.index));
      });
      const parts = [...groups.entries()].map(([text, nums]) => U(pinList(nums) + 'は' + text, pinList(nums) + ' lined up ' + text));
      return {
        title: U('5本とも、切れ目がシアラインにそろいました（' + label + '）', 'All five pin breaks line up at the shear line (' + label + ')'),
        body: U(parts.join('、') + 'がそろいました。図の緑の線の所が、そろった切れ目です。', cap(parts.join('; ')) + '. The green lines in the diagram mark the breaks that lined up.'),
        aha: C.sameCuts(state.cuts, C.GMK) && state.lock !== C.ENTRANCE
          ? U('どの錠前のどのピンにも、全館の鍵の鍵山の高さ（3）でそろう切れ目があるので、全部の扉が開きます。', 'Every pin of every lock is built to line up with the building key’s cut (3), so it opens every door.')
          : state.lock === C.ENTRANCE
          ? U('入口の錠前は、どのピンにも切れ目が3か所あり、鍵山の高さが1・3・5のどの鍵でもそろいます。', 'Every pin of the entrance lock has three breaks, so cut 1, 3, or 5 lines up.')
          : U('切れ目が2か所あるので、鍵山の高さの違う鍵でも開きます。', 'Each pin has two breaks, so keys of other cuts open it too.') + (m.pins.some(p => p.masters > 0 && p.alignedBreak === p.masters)
          ? U('鍵山が低い（数字が小さい）と、ピンが低い所にとどまるので、マスターピンの上の切れ目がシアラインに来ます。', ' With a low cut (a small number), the pin stays low, so the break above the master pin comes to the shear line.') : '')
      };
    }
    const bad = m.pins.filter(p => !p.aligned);
    return {
      title: U('内筒は回りません（' + label + '）', 'The plug does not turn (' + label + ')'),
      body: U(pinList(bad.map(p => p.index)) + 'は、どの切れ目もシアラインにそろっていません。', cap(pinList(bad.map(p => p.index))) + (bad.length === 1 ? ' has' : ' have') + ' no break at the shear line.'),
      aha: U(bad.map(p => p.index + '番は鍵山の高さ' + state.cuts[p.index - 1] + '（そろうのは' + p.cuts.join('か') + 'の鍵）').join('、') + 'なので、そろいません。', cap(bad.map(p => 'pin ' + p.index + ' gets cut height ' + state.cuts[p.index - 1] + ' (only a key with ' + p.cuts.join(' or ') + ' lines it up)').join('; ')) + '.')
    };
  }

  // A building picture that only shows: open doors, and tags under doors.
  function paintBuilding(id, opened, tags, label) {
    D.renderBuilding($(id), { lang: state.lang, lock: null, opened, static: true, tags });
    $(id).setAttribute('aria-label', label);
    $(id).removeAttribute('aria-labelledby');
  }
  const who = id => ({ '101': U('客の鍵', 'guest’s key'), mk1: U('清掃係の鍵', 'cleaner’s key'), gmk: U('支配人の鍵', 'manager’s key') })[id];
  // An answer button after answering: the right number gets the right mark;
  // a wrong number that was chosen gets the wrong mark, as in the quiz.
  function markAnswer(b, v, chosen, right) {
    const answered = chosen !== null;
    const mark = !answered || v === 'skip' ? 'none' : v === right ? 'right' : v === chosen ? 'wrong' : 'none';
    b.dataset.mark = mark;
    b.setAttribute('aria-pressed', String(answered && v === chosen && v !== 'skip' && mark === 'right'));
    b.setAttribute('aria-label', String(v === 'skip' ? b.textContent : v) + (mark === 'right' ? U('（正解）', ' (right)') : mark === 'wrong' ? U('（まちがい）', ' (wrong)') : ''));
  }
  function renderDoors() {
    // Step 1.
    STEP_KEYS.forEach(id => $('step1-' + id).setAttribute('aria-pressed', String(state.step1 === id)));
    const k1 = state.step1 && C.keyById(state.step1);
    const d1 = k1 ? C.doorsOpenedBy(k1.cuts) : [];
    paintBuilding('step1-building', d1, {}, k1 ? U('建物の図。開いている扉：' + listJa(d1.map(lockName)), 'Building picture. Open doors: ' + listEn(d1.map(lockWord))) : U('建物の図。扉はまだ全部閉じています', 'Building picture. Every door is still closed'));
    if (k1) fill('step1-result', h('b', null, U('開く扉：' + d1.length + '枚', 'Doors it opens: ' + d1.length)), U('（' + listJa(d1.map(lockName)) + '）', ' (' + listEn(d1.map(lockWord)) + ')'), h('br'), h('span', { class: 'small' }, U('ほかの2本も押して、開く扉の数を比べてください。', 'Press the other two as well and compare the numbers of doors.')));
    else fill('step1-result', h('span', { class: 'small' }, U('鍵を選ぶと、ここに開く扉の数が出ます。', 'Choose a key, and the number of doors it opens appears here.')));
    // Step 2.
    const roomsOf = id => C.doorsOpenedBy(C.keyById(id).cuts).filter(l => l !== C.ENTRANCE).length;
    setText('step2-text', k1 ? U(who(state.step1) + 'をなくしたとします。拾った人は、手順1で開いた扉を開けられます。安全にするには、その錠前を組み直し（錠前の中のピンを入れ替えて、なくした鍵では開かないようにすること）、その鍵山の高さを使っている鍵を作り直します。ここでは部屋の錠前だけを数えてください（入口は答えのあとで別に考えます）。', 'Say the ' + who(state.step1) + ' is lost. Whoever finds it can open the doors that opened in step 1. To be safe, those locks must be rekeyed (the pins inside are changed so that the lost key no longer opens them), and the keys that use those cuts made again. Count the room locks only (the entrance is considered separately, after the answer).')
      : U('手順1で鍵を選ぶと、その鍵をなくした場面になります。', 'Choose a key in step 1, and this step shows what happens if it is lost.'));
    const lostN = k1 ? C.lostKey(state.step1).locks.length : null;
    [...ANSWERS, 'skip'].forEach(v => { const b = $('answer-' + v); b.setAttribute('aria-disabled', String(!k1)); markAnswer(b, v, state.answer, lostN); });
    setText('step2-why', k1 ? '' : U('手順1で鍵を選ぶと答えられます。', 'Choose a key in step 1 to answer.'));
    const lost = k1 && C.lostKey(state.step1);
    const answered = Boolean(lost) && state.answer !== null;
    $('step2-after').hidden = !answered;
    if (answered) {
      const n = lost.locks.length, right = state.answer === n;
      const keys = lost.reissue.map(id => keyName(id));
      $('step2-result').dataset.mark = state.answer === 'skip' ? 'skip' : right ? 'right' : 'wrong';
      fill('step2-result',
        h('b', { class: 'result-head' }, state.answer === 'skip' ? U('答え：' + n + 'つ', 'Answer: ' + n) : right ? U('○ 正解：' + n + 'つ', '○ Right: ' + n) : U('× ちがいます。正解は' + n + 'つです', '× Not quite. The answer is ' + n)),
        h('ul', { class: 'lost-list' },
          h('li', null, h('b', null, U('組み直す錠前：' + n + 'つ', 'Locks to rekey: ' + n)), U('（' + listJa(lost.locks.map(lockName)) + '）', ' (' + listEn(lost.locks.map(lockName)) + ')')),
          h('li', null, h('b', null, U('作り直す鍵：' + keys.length + '本', 'Keys to make again: ' + keys.length)), keys.length === C.KEYS.length ? U('（全部）', ' (all of them)') : U('（' + listJa(keys) + '）', ' (' + listEn(keys) + ')'))),
        C.keyById(state.step1).kind === 'mk' ? h('p', { class: 'small' }, U('客の鍵にも階を表す鍵山の高さ（前の2けたの' + C.keyById(state.step1).cuts.slice(0, 2).join('') + '）が入っているので、階の鍵山の高さを替えると、客の鍵も合わなくなります。', 'The guests’ keys also carry the floor cuts (the first two digits, ' + C.keyById(state.step1).cuts.slice(0, 2).join('') + '), so when the floor cuts change, the guests’ keys no longer fit either.')) : null,
        C.keyById(state.step1).kind === 'gmk' ? h('p', { class: 'small' }, U('全館の鍵の鍵山の高さ' + GMK_HEIGHT + 'は、どの錠前のどのピンにも使われています。これを替えると、どの錠前のマスターピンも替わります。差を2以上にする決まり（理由は「鍵違いを数える」の手順3）では1〜5のうち' + GMK_HEIGHT + 'しか全館の鍵に使えないので、客や清掃係の鍵の鍵山の高さも替えることになり、9本とも作り直します。', 'The building key’s cut height ' + GMK_HEIGHT + ' is used in every pin of every lock. Changing it changes the master pins of every lock. With gaps of 2 or more (why: step 3 of “Count the keys”), only ' + GMK_HEIGHT + ' of 1 to 5 can serve the building key, so the guests’ and cleaners’ cut heights must change too, and all nine keys are made again.')) : null,
        lost.keep.includes('gmk') && C.keyById(state.step1).kind === 'mk' ? h('p', { class: 'small' }, U('全館の鍵は、鍵山の高さを替えないので作り直しません。', 'The building key keeps its cuts, so it is not made again.')) : null,
        h('p', { class: 'small' }, U('客の鍵なら' + roomsOf('101') + 'つ、清掃係の鍵なら' + roomsOf('mk1') + 'つ、支配人の鍵なら' + roomsOf('gmk') + 'つです。', 'Room locks to rekey: ' + roomsOf('101') + ' for the guest’s key, ' + roomsOf('mk1') + ' for the cleaner’s key, and ' + roomsOf('gmk') + ' for the manager’s key.')));
      const tags = Object.fromEntries(lost.locks.map(l => [l, { text: U('組み直す', 'Rekey'), kind: 'rekey' }]));
      if (lost.entranceStillOpens) tags[C.ENTRANCE] = { text: U('開いたまま', 'Stays open'), kind: 'note' };
      paintBuilding('step2-building', C.doorsOpenedBy(C.keyById(state.step1).cuts), tags,
        U('建物の図。組み直す錠前：' + listJa(lost.locks.map(lockName)) + (lost.entranceStillOpens ? '。入口は、なくした鍵で開いたまま' : ''), 'Building picture. Locks to rekey: ' + listEn(lost.locks.map(lockName)) + (lost.entranceStillOpens ? '. The entrance still opens with the lost key' : '')));
      setText('step2-entrance', lost.entranceStillOpens
        ? U('入口は、配った9本のどれでも開く作りです。入口を組み直しても、なくした1本だけを締め出すことはできません。締め出すには、全員の鍵を替えることになります。それまで入口は、なくした鍵で開いたままです。', 'The entrance is built to open with any of the nine keys handed out. Rekeying it cannot shut out just the one lost key; that would mean changing everyone’s key. Until then, the entrance still opens with the lost key.')
        : U('入口は、配った9本のどれでも開く作りです。支配人の鍵をなくしたときは9本とも作り直すので、入口も組み直して締め出せます。', 'The entrance is built to open with any of the nine keys handed out. When the manager’s key is lost, all nine keys are made again, so the entrance can be rekeyed too and the lost key shut out.'));
      D.renderLostBars($('lost-bars'), { lang: state.lang, anyCurrent: true, rows: ['101', 'mk1', 'gmk'].map(id => { const l = C.lostKey(id); return { name: cap(who(id)), locks: l.locks.length, keys: l.reissue.length, current: id === state.step1 }; }) });
    } else { $('step2-result').dataset.mark = 'none'; fill('step2-result', h('span', { class: 'small' }, k1 ? U('数を選ぶと、組み直す錠前と作り直す鍵が出ます。', 'Choose a number, and the locks to rekey and the keys to make again appear.') : '')); }
    // Step 3.
    const or = set => set.join(U('か', ' or '));
    // The pins of 101, with the example key in them once an example is shown.
    const exampleCuts = state.example >= 0 ? C.parseCuts(C.unintendedKeys()[state.example]) : null;
    pinPicture('pins101', { lock: '101', cuts: exampleCuts || C.GMK, insertion: exampleCuts ? 1 : 0 });
    $('pins-key-note').hidden = !exampleCuts;
    $('pins101').setAttribute('aria-label', U('101の錠前の5本のピン。どのピンにもマスターピンがあり、切れ目が2つある', 'The five pins of the lock of 101. Every pin has a master pin and two breaks') + (exampleCuts ? U('。いまは鍵山の高さ' + C.cutsText(exampleCuts) + 'の鍵を差し、5本とも切れ目がシアラインにそろっている', '. The key ' + C.cutsText(exampleCuts) + ' is in, and all five breaks line up at the shear line') : '') + U('。', '.'));
    // The table: for each pin, the cut height that brings each split to the shear line.
    fill('cuts101', h('thead', null, h('tr', null, h('th', { scope: 'col' }, U('ピン', 'Pin')), h('th', { scope: 'col' }, U('上の切れ目を|シアラインに|そろえる|鍵山の高さ', 'Cut height that brings the upper break to the shear line')), h('th', { scope: 'col' }, U('下の切れ目を|そろえる|鍵山の高さ', 'Cut height that brings the lower break there')))),
      h('tbody', null, C.lockCuts('101').map((set, i) => h('tr', { id: 'cuts101-row-' + i }, h('th', { scope: 'row' }, String(i + 1)), h('td', { id: 'cuts101-up-' + i }, String(set[0])), h('td', { id: 'cuts101-low-' + i }, String(set[set.length - 1]))))));
    markCutsTable();
    const n101 = C.openingCount('101'), given = C.keysOpening('101');
    // Which keys give the cut other than 3 at each pin of 101.
    const roleOf = k => k.kind === 'gmk' ? U('支配人', 'manager') : k.kind === 'mk' ? U('清掃係', 'cleaner') : U('客', 'guest');
    const byOwners = new Map();
    C.lockCuts('101').forEach((set, i) => { const other = set.find(v => v !== 3); const owners = given.filter(k => k.cuts[i] === other).map(roleOf); const key = owners.join('|'); byOwners.set(key, (byOwners.get(key) || []).concat(i + 1)); });
    setText('cuts101-why', U('3は支配人の鍵の鍵山の高さです。もう1つは、' + [...byOwners.entries()].map(([o, nums]) => nums.join('・') + '番が' + o.split('|').join('と') + 'の鍵').join('、') + 'の鍵山の高さです。', 'The 3 is the cut height of the manager’s key. The other comes from ' + [...byOwners.entries()].map(([o, nums]) => listEn(o.split('|').map(w => 'the ' + w + '’s')) + (o.includes('|') ? ' keys at ' : ' key at ') + pinList(nums)).join(', and ') + '.'));
    setText('step3-count', U('2×2×2×2×2＝' + n101 + '通りの鍵山の高さの鍵で開きます。101を開けられる配った鍵は' + given.length + '本だけ（' + listJa(given.map(roleOf)) + '）なので、残りの' + (n101 - given.length) + '通りは、だれにも配っていない鍵です。',
      '2×2×2×2×2 = ' + n101 + ' keys open it. Only ' + given.length + ' of them were handed out (the guest’s, the cleaner’s, and the manager’s), so the other ' + (n101 - given.length) + ' are keys nobody was given.'));
    setText('try-unintended', state.example < 0 ? U('配っていない鍵の例を見る', 'Show a key nobody was given') : U('次の例を見る', 'Show the next example'));
    $('step3-out').hidden = state.example < 0;
    if (state.example >= 0) {
      const list = C.unintendedKeys();
      const text = list[state.example], cuts = C.parseCuts(text);
      const opened = C.doorsOpenedBy(cuts), rooms = opened.filter(l => l !== C.ENTRANCE);
      fill('step3-result', h('b', null, U('例' + (state.example + 1) + (state.answer4 !== null ? '／' + list.length : '') + '：' + text + 'で、' + listJa(rooms) + 'の扉が開きます。', 'Example ' + (state.example + 1) + (state.answer4 !== null ? ' of ' + list.length : '') + ': ' + text + ' opens the doors of ' + listEn(rooms) + '.')), U('だれにも配っていない鍵です。', ' Nobody was given this key.'));
      const second = rooms.find(r => r !== '101') || null;
      $('pins-second-title').hidden = !second; $('pins-second').parentNode.hidden = !second;
      if (second) {
        setText('pins-second-title', U('同じ鍵を' + second + 'の錠前に差したところ（上の図は101の錠前）。この錠前でも、5本のピンの切れ目がすべてシアラインにそろうので、内筒が回り、' + second + 'も開きます。', 'The same key in the lock of ' + second + ' (the picture above is the lock of 101). Here too all five pin breaks line up at the shear line, so the plug turns and ' + second + ' opens as well.'));
        pinPicture('pins-second', { lock: second, cuts, insertion: 1 });
        $('pins-second').setAttribute('aria-label', U(second + 'の錠前に' + text + 'を差した図。5本とも、切れ目がシアラインにそろう', 'The lock of ' + second + ' with ' + text + ': all five stacks line up'));
      }
      paintBuilding('step3-building', opened, {}, U('建物の図。' + text + 'で開く扉：' + listJa(opened.map(lockName)), 'Building picture. Doors ' + text + ' opens: ' + listEn(opened.map(lockWord))));
      fill('step3-table', h('thead', null, h('tr', null, h('th', { scope: 'col' }, U('番号', 'Pin')), rooms.map(r => h('th', { scope: 'col' }, U(r + 'を|開けられる|鍵山の高さ', 'Cut heights that open ' + r))), h('th', { scope: 'col', class: 'cut-col' }, text))),
        h('tbody', null, [0, 1, 2, 3, 4].map(i => h('tr', null, h('th', { scope: 'row' }, String(i + 1)), rooms.map(r => h('td', null, or(C.lockCuts(r)[i]))), h('td', { class: 'cut-hit' }, String(cuts[i]) + ' ✓')))));
      setText('step3-why', text === '33115'
        ? U('1・2番の3は支配人の鍵と同じ鍵山の高さで、どの部屋の錠前でもそろいます。3〜5番の115は、101の客の鍵とも201の客の鍵とも同じです。どのピンでも、表の鍵山の高さのどちらかに当たるので、両方の扉が開きます。', 'The 3s at pins 1 and 2 are the manager’s cuts, which line up in every room. The 115 at pins 3 to 5 matches the guest keys of both 101 and 201. Every pin hits one of the cuts in the table, so both doors open.')
        : U('どの場所の鍵山の高さも、開いた錠前それぞれの表にある鍵山の高さのどちらかに当たるので、それらの扉が開きます。', 'Every cut hits one of the cuts in the table for each of these locks, so their doors open.'));
    }
    // Step 4.
    [...ANSWERS4, 'skip'].forEach(v => markAnswer($('answer4-' + v), v, state.answer4, CENSUS.twoOrMore));
    $('step4-after').hidden = state.answer4 === null;
    if (state.answer4 !== null) {
      const right = state.answer4 === CENSUS.twoOrMore, handedMulti = C.KEYS.filter(k => k.kind !== 'change').length;
      const unintended = CENSUS.twoOrMore - handedMulti;
      $('step4-result').dataset.mark = state.answer4 === 'skip' ? 'skip' : right ? 'right' : 'wrong';
      fill('step4-result',
        h('b', { class: 'result-head' }, state.answer4 === 'skip' ? U('答え：' + CENSUS.twoOrMore + '通り', 'Answer: ' + CENSUS.twoOrMore) : right ? U('○ 正解：' + CENSUS.twoOrMore + '通り', '○ Right: ' + CENSUS.twoOrMore) : U('× ちがいます。正解は' + CENSUS.twoOrMore + '通りです。', '× Not quite. The answer is ' + CENSUS.twoOrMore + '.')),
        h('ul', { class: 'lost-list' },
          h('li', null, U('部屋の扉を1枚でも開けられるのは' + CENSUS.someRoom + '通り', CENSUS.someRoom + ' open at least one room door')),
          h('li', null, U('2枚以上開けられるのは' + CENSUS.twoOrMore + '通り。そのうち' + handedMulti + '通りは配った鍵（支配人の鍵と、1階・2階の鍵）', CENSUS.twoOrMore + ' open two or more. ' + handedMulti + ' of them were handed out (the manager’s key and the floor 1 and floor 2 keys)')),
          h('li', null, h('b', null, U('残りの' + unintended + '通りは、だれにも配っていないのに2枚以上の扉を開けてしまう', 'The other ' + unintended + ', never handed out, still open two or more doors')))),
        h('div', { class: 'pros-cons' }, h('p', { class: 'pro' }, h('b', null, U('よい点', 'Good')), h('span', null, U('1本で何枚も開く鍵を作れるので、清掃係や支配人の鍵が成り立つ', 'One key can open many doors, which is what the cleaners’ and the manager’s keys need'))),
          h('p', { class: 'con' }, h('b', null, U('困る点', 'Bad')), h('span', null, U('配っていない' + unintended + '通りの鍵でも、2枚以上の扉が開いてしまう', 'Even the ' + unintended + ' keys nobody was given open two or more doors')))));
    } else { $('step4-result').dataset.mark = 'none'; fill('step4-result', h('span', { class: 'small' }, U('数を選ぶと、答えと鍵の一覧が出ます。', 'Choose a number, and the answer and the keys appear.'))); }
    // Step 4: two ways to show the keys; the chosen key is shared.
    ['bars', 'map'].forEach(v => { $('view4-' + v).setAttribute('aria-pressed', String(state.view4 === v)); $('view4-' + v + '-panel').setAttribute('data-off', String(state.view4 !== v)); });
    if (state.answer4 !== null) {
      D.renderRoomBars($('rooms-bars'), { lang: state.lang, rows: ROOM_ROWS, multi: { count: CENSUS.twoOrMore, handed: FLAT.filter(c => c.rooms >= 2 && c.key).length } });
      const tagText = C.cutsText(state.cuts);
      document.querySelectorAll('.key-tag').forEach(t => t.setAttribute('aria-pressed', String(t.id === 'tag-' + tagText)));
      paintBuilding('multi-building', C.doorsOpenedBy(state.cuts), {}, U('建物の図。', 'Building picture. ') + keyLine(state.cuts));
      setText('multi-line', keyLine(state.cuts));
    }
    // Table.
    const current = C.keyOfCuts(state.cuts);
    C.KEYS.forEach(k => {
      const selectedRow = Boolean(current) && current.id === k.id;
      $('row-' + k.id).setAttribute('aria-pressed', String(selectedRow));
      const row = $('row-' + k.id).closest('tr');
      row.dataset.selected = String(selectedRow);
      row.dataset.lit = String(Boolean(state.door) && C.opens(k.cuts, state.door));
    });
    C.LOCKS.forEach(lock => $('door-' + lock).setAttribute('aria-pressed', String(state.door === lock)));
    document.querySelectorAll('#key-table td').forEach(td => { td.dataset.col = String(td.dataset.lock === state.door); });
    if (state.door) {
      const keys = C.keysOpening(state.door).map(k => keyName(k.id));
      const extra = C.openingCount(state.door) - keys.length;
      setText('table-line', U(lockName(state.door) + 'を開ける鍵：' + listJa(keys) + '（' + keys.length + '本）。配っていない鍵でも、ほかに' + fmt(extra) + '通りで開きます。', 'Keys that open ' + (state.door === C.ENTRANCE ? 'the entrance' : 'room ' + state.door) + ': ' + listEn(keys) + ' (' + keys.length + '). It also opens with ' + fmt(extra) + ' keys nobody was given.'));
    } else {
      const oc = C.doorsOpenedBy(state.cuts);
      setText('table-line', U((current ? keyName(current.id) : C.cutsText(state.cuts) + 'の鍵') + 'で開く扉：' + oc.length + '枚' + (oc.length ? '（' + listJa(oc.map(lockName)) + '）' : ''), cap(current ? keyName(current.id) : 'key ' + C.cutsText(state.cuts)) + ' opens ' + oc.length + (oc.length === 1 ? ' door' : ' doors') + (oc.length ? ' (' + listEn(oc.map(lockWord)) + ')' : '') + '.'));
    }
    // Map.
    const text = C.cutsText(state.cuts);
    const ex = FLAT.some(c => c.text === text) ? text : EXAMPLE4;
    fill('map-route', U('例：' + ex + 'を探すには', 'To find ' + ex), ' → ', h('span', { class: 'route-step' }, U('3けた目が' + ex[2] + 'の表', 'the table for third digit ' + ex[2])), ' → ', h('span', { class: 'route-step' }, U('行' + ex.slice(0, 2), 'row ' + ex.slice(0, 2))), ' → ', h('span', { class: 'route-step' }, U('列' + ex.slice(3), 'column ' + ex.slice(3))));
    document.querySelectorAll('.map-block').forEach((blk, b) => blk.dataset.hl = String(C.MAP_CUTS[b] === Number(ex[2])));
    fill('map-example', U('分けると：', 'In parts: '), h('span', { class: 'ex-part ex-row' }, U('行', 'row') + ' ' + ex.slice(0, 2)), ' ＋ ', h('span', { class: 'ex-part ex-table' }, U('表の3けた目', 'table') + ' ' + ex[2]), ' ＋ ', h('span', { class: 'ex-part ex-col' }, U('列', 'column') + ' ' + ex.slice(3)), ' ＝ ', h('b', { class: 'ex-part ex-key' }, ex));
    const onMap = FLAT.find(c => c.text === text);
    document.querySelectorAll('.map-cell').forEach(b => { const sel = b.id === 'cell-' + text; b.setAttribute('aria-selected', String(sel)); b.tabIndex = sel ? 0 : -1; });
    document.querySelectorAll('.map-row-label, .map-col-label').forEach(l => l.removeAttribute('data-hl'));
    if (FLAT.some(c => c.text === text)) { const w = whereIs(text); $('maprow-' + w.b + '-' + w.r).dataset.hl = 'true'; $('mapcol-' + w.b + '-' + w.c).dataset.hl = 'true'; }
    if (!onMap) document.querySelector('.map-cell').tabIndex = 0;
    if (onMap) {
      const rooms = C.doorsOpenedBy(state.cuts).filter(l => l !== C.ENTRANCE);
      setText('map-line', text + U('：', ': ') + (rooms.length ? U(listJa(rooms) + '・入口', listEn(rooms.concat('the entrance'))) : U('入口だけ', 'the entrance only')) + (onMap.key ? U('（' + keyName(onMap.key) + '）', ' (' + keyName(onMap.key) + ')') : ''));
    } else setText('map-line', U(text + 'はます目の表の外です（2か4を含む）。どの扉も開けません。', text + ' is not in the table of cells (it has a 2 or a 4). It opens no door.'));
  }

  const COUNT_TEXT = () => [
    { formula: U('5×5×5×5×5＝' + fmt(C.countFor(5)) + '通り', '5×5×5×5×5 = ' + fmt(C.countFor(5))), sentence: U('5か所それぞれに5段あるので、5を5回かけます。マスターキーがなければ、この全部を別々の部屋に配れます。', 'Each of the five places has five steps, so multiply 5 five times. With no master key, every one of them can go to a different room.'), pro: U('部屋の鍵をいちばん多く作れる', 'The most room keys can be made'), con: U('1本で全部を開ける鍵は作れない', 'No single key can open everything') },
    { formula: U('4×4×4×4×4＝' + fmt(C.countFor(4)) + '通り', '4×4×4×4×4 = ' + fmt(C.countFor(4))), sentence: U('どの位置も、3を除いた4通りから選びます。3を使うと、ほかの部屋の錠前も開けてしまうからです。', 'Each place now has four choices, without 3, because a 3 would open other rooms’ locks too.'), pro: U('支配人の鍵1本で全部開く', 'The manager’s one key opens everything'), con: U('部屋の鍵が' + fmt(C.countFor(5)) + '通りから' + fmt(C.countFor(4)) + '通りに減る', 'Room keys drop from ' + fmt(C.countFor(5)) + ' to ' + fmt(C.countFor(4))) },
    { formula: U('2×2×2×2×2＝' + C.countFor(2) + '通り', '2×2×2×2×2 = ' + C.countFor(2)), sentence: U('残るのは1と5だけで、どの位置も2通りです。', 'Only 1 and 5 are left, two choices at each place.'), pro: U('ピンがずれ込みにくく、鍵山の高さが少し違う鍵では開きにくい', 'The pins do not slip into gaps, and keys that differ a little do not open the lock'), con: U(C.countFor(2) + '通りしか作れず、大きな建物には足りない', 'Only ' + C.countFor(2) + ' can be made, too few for a large building') }
  ];
  function renderCount() {
    const show = (id, on, t) => {
      $(id + '-result').hidden = !on;
      if (!on) return;
      setText(id + '-formula', t.formula); setText(id + '-sentence', t.sentence); setText(id + '-pro', t.pro); setText(id + '-con', t.con);
    };
    [0, 1, 2].forEach(i => { $('count-' + i).setAttribute('aria-pressed', String(state.counted[i])); show('count' + i, state.counted[i], COUNT_TEXT()[i]); });
    [1, 2, 3, 4].forEach(v => { const b = $('floors-' + v); b.setAttribute('aria-checked', String(state.floors === v)); b.tabIndex = state.floors === v || (!state.floors && v === 1) ? 0 : -1; });
    if (state.floors) {
      const f = C.floorSplit(state.floors);
      show('floors', true, {
        formula: U(f.floors + '階分×1階あたり' + f.rooms + '部屋＝' + f.total, f.floors + ' floors × ' + f.rooms + ' rooms per floor = ' + f.total),
        sentence: U(state.floors + 'か所を階に使うと、階は' + f.floors + '通り、1階あたりの部屋は' + f.rooms + '部屋です。全部の部屋の数は32のままです。' + (state.floors === C.FLOOR_POSITIONS ? 'この数は分けられる上限で、このホテルはそのうち2階×3部屋を使っています。' : ''), 'With ' + state.floors + (state.floors === 1 ? ' place' : ' places') + ' for the floor, there are ' + f.floors + ' floors and ' + f.rooms + ' rooms on each. There are still 32 rooms in all.' + (state.floors === C.FLOOR_POSITIONS ? ' That is the most it allows; this hotel uses 2 floors × 3 rooms of it.' : '')),
        pro: U('階ごとに清掃係の鍵を分けられる', 'Each floor can have its own cleaner’s key'), con: U('階を増やすと、1階あたりの部屋が減る', 'More floors means fewer rooms on each')
      });
    } else show('floors', false);
    $('count-lock').setAttribute('aria-pressed', String(state.countLocks));
    $('count-locks').hidden = !state.countLocks;
    $('count-locks-note').hidden = !state.countLocks;
    D.renderFloorSplit($('split-figure'), { lang: state.lang, floors: state.floors || C.FLOOR_POSITIONS });
    $('split-figure').setAttribute('aria-label', U('101の鍵の鍵山の高さ11115を、階を表す場所と部屋を表す場所に分けた図', 'The cuts of the room 101 key 11115, split into places for the floor and places for the room'));
    if (state.countLocks) for (const [id, lock] of [['count-room', '101'], ['count-entrance', C.ENTRANCE]]) {
      pinPicture(id + '-fig', { lock, cuts: C.GMK, insertion: 0 });
      $(id + '-fig').setAttribute('aria-label', U(lockName(lock) + 'の錠前の5本のピン。どのピンも、切れ目をシアラインにそろえる鍵山の高さが' + C.lockCuts(lock)[0].length + '通りある', 'The five pin stacks of the ' + (lock === C.ENTRANCE ? 'entrance' : 'room ' + lock) + ' lock; every pin lines up with ' + C.lockCuts(lock)[0].length + ' cuts'));
    }
  }


  // Escape while dragging the key: the key goes back to where it was taken hold of.
  addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !drag) return;
    const svg = $('side'), pointer = drag.id;
    state.insertion = drag.from; drag = null;
    svg.classList.remove('is-dragging');
    try { if (svg.hasPointerCapture(pointer)) svg.releasePointerCapture(pointer); } catch (_) {}
    render();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); render(); } });
  [wide, small, tightFront, figWide, narrowFig].forEach(q => q.addEventListener('change', () => {
    if (wide.matches && state.view === 'front' && state.angle === 0) state.view = 'side';
    // Pictures drawn once (the cards of "Learn", the two-pin pictures) follow the new width too.
    Object.keys(LAST).forEach(id => { if ($(id)) pinPicture(id, LAST[id]); });
    render();
  }));
  shell();
}());
