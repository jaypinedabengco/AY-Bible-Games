/*
 * Random picker: a number or a name, nobody twice until everyone has had a
 * turn. The pure parts sit first so node can test them; the page wiring below
 * only runs in a browser.
 */
(function (root) {
  'use strict';

  var BG = root.BibleGames = root.BibleGames || {};

  var MIN_N = 2;
  var MAX_N = 99;
  var MIN_NAMES = 2;
  var FALLBACK_NIGHT_MS = 43200000;   // 12 hours, as in core/teams.js
  var FLICKER_MS = 1000;
  var FLICKER_STEP_MS = 70;

  function nightMs() {
    return BG.teams && typeof BG.teams.NIGHT_MS === 'number' ? BG.teams.NIGHT_MS : FALLBACK_NIGHT_MS;
  }

  function isInt(n) { return typeof n === 'number' && isFinite(n) && Math.floor(n) === n; }

  function items(mode, n, names) {
    if (mode === 'names') { return Array.isArray(names) ? names.slice() : []; }
    if (!isInt(n) || n < MIN_N || n > MAX_N) { return []; }
    var out = [];
    for (var i = 1; i <= n; i++) { out.push(String(i)); }
    return out;
  }

  function keyOf(list) { return list.join('\n'); }

  // memory = { key, used, began }. A different list, or one begun more than a
  // night ago, is a fresh start.
  function pick(memory, list, noRepeat, rng, nowMs) {
    var key = keyOf(list);
    var m = memory && memory.key === key && Array.isArray(memory.used) &&
        typeof memory.began === 'number' && nowMs - memory.began <= nightMs()
      ? { key: key, used: memory.used.slice(), began: memory.began }
      : { key: key, used: [], began: nowMs };
    if (!list.length) { return { item: null, memory: m, wrapped: false }; }
    var pool = list;
    var wrapped = false;
    if (noRepeat) {
      pool = list.filter(function (x) { return m.used.indexOf(x) === -1; });
      if (!pool.length) {
        // A new cycle: anyone but the one picked last, or the same person
        // would be called twice running.
        var last = m.used[m.used.length - 1];
        m.used = [];
        pool = list.filter(function (x) { return x !== last; });
        if (!pool.length) { pool = list; }
        wrapped = true;
      }
    }
    var item = pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))];
    if (noRepeat) { m.used.push(item); }
    return { item: item, memory: m, wrapped: wrapped };
  }

  function cleanMemory(v) {
    if (!v || typeof v !== 'object' || typeof v.key !== 'string' || !Array.isArray(v.used) ||
        typeof v.began !== 'number' || !isFinite(v.began)) { return null; }
    for (var i = 0; i < v.used.length; i++) {
      if (typeof v.used[i] !== 'string') { return null; }
    }
    return { key: v.key, used: v.used.slice(), began: v.began };
  }

  var PREF_DEFAULTS = { mode: 'numbers', n: 30, noRepeat: true };

  function cleanPrefs(v) {
    var o = v && typeof v === 'object' ? v : {};
    return {
      mode: o.mode === 'names' ? 'names' : PREF_DEFAULTS.mode,
      n: isInt(o.n) && o.n >= MIN_N && o.n <= MAX_N ? o.n : PREF_DEFAULTS.n,
      noRepeat: typeof o.noRepeat === 'boolean' ? o.noRepeat : PREF_DEFAULTS.noRepeat
    };
  }

  // A name in vmin sized to the width of a 16:9 screen: 14 for short names
  // (at least 12 up to about 12 characters), shrinking for longer ones.
  function nameFontVmin(name) {
    var len = Math.max(1, String(name).length);
    return Math.max(3, Math.min(14, 150 / (len * 0.6)));
  }

  BG.picker = {
    items: items, keyOf: keyOf, pick: pick, cleanMemory: cleanMemory,
    cleanPrefs: cleanPrefs, nameFontVmin: nameFontVmin
  };

  if (typeof document === 'undefined') { return; }

  var tool = BG.tool;
  var prefs = tool.prefs('picker', PREF_DEFAULTS, cleanPrefs);
  var memStore = tool.prefs('picker-memory', null, cleanMemory);
  var p = prefs.read();
  var memory = memStore.read();
  var timer = null;
  var buttons = {};
  var badNote = false;   // the note is saying what is missing

  var namesBox = document.getElementById('names');
  var namesPane = document.getElementById('names-pane');
  var nInput = document.getElementById('n');
  var nField = document.getElementById('n-field');
  var area = document.getElementById('pick');
  var note = document.getElementById('note');
  var tally = document.getElementById('tally');

  function names() { return tool.names.parse(namesBox.value); }
  function list() { return items(p.mode, p.n, names()); }

  function reduced() {
    try {
      return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { return false; }
  }

  function stopFlicker() {
    if (timer !== null) { clearInterval(timer); timer = null; }
  }

  function show(text, isName) {
    area.textContent = text;
    area.className = 'tool-big pk-pick ' + (isName ? 'pk-name' : 'pk-num');
    area.style.fontSize = '';
    if (isName && text) {
      var fs = nameFontVmin(text);
      area.style.fontSize = fs + 'vmin';
      while (fs > 3 && area.scrollWidth > area.clientWidth + 1) {
        fs -= 0.5;
        area.style.fontSize = fs + 'vmin';
      }
    }
  }

  function setNote(text, big) {
    badNote = false;
    note.textContent = text;
    note.className = 'pk-note' + (big ? ' pk-wrap' : '');
  }

  function used() {
    var l = list();
    return memory && memory.key === keyOf(l) && Date.now() - memory.began <= nightMs()
      ? memory.used.length : 0;
  }

  function render() {
    var onNames = p.mode === 'names';
    buttons.numbers.setAttribute('aria-pressed', onNames ? 'false' : 'true');
    buttons.names.setAttribute('aria-pressed', onNames ? 'true' : 'false');
    buttons.repeat.setAttribute('aria-pressed', p.noRepeat ? 'true' : 'false');
    nField.style.display = onNames ? 'none' : '';
    namesPane.style.display = onNames ? '' : 'none';
    var l = list();
    var n = names().length;
    tally.textContent = onNames ? n + (n === 1 ? ' name' : ' names') : '';
    buttons.clear.disabled = namesBox.value === '';
    var bad = onNames ? n < MIN_NAMES : l.length === 0;
    buttons.pick.disabled = bad;
    if (bad && timer === null) {
      show('', false);
      setNote(onNames ? 'Add at least ' + MIN_NAMES + ' names' : 'From 1 to a number between ' + MIN_N + ' and ' + MAX_N, false);
      badNote = true;
    } else if (!bad && badNote) {
      // Fixed: the note stops saying what is missing straight away.
      setNote('Press Space or click to pick', false);
    }
  }

  function land() {
    stopFlicker();
    var l = list();
    var r = pick(memory, l, p.noRepeat, Math.random, Date.now());
    if (r.item === null) { render(); return; }
    memory = r.memory;
    memStore.write(memory);
    show(r.item, p.mode === 'names');
    if (r.wrapped) {
      setNote('Everyone has had a turn — starting again', true);
    } else if (p.noRepeat) {
      setNote(memory.used.length + ' of ' + l.length + ' picked', false);
    } else {
      setNote('', false);
    }
    buttons.pick.disabled = false;
  }

  function go() {
    if (timer !== null) { return; }
    var l = list();
    if (p.mode === 'names' ? l.length < MIN_NAMES : l.length === 0) { return; }
    if (reduced()) { land(); return; }
    setNote('', false);
    buttons.pick.disabled = true;
    var began = Date.now();
    timer = setInterval(function () {
      if (Date.now() - began >= FLICKER_MS) { land(); return; }
      show(l[Math.floor(Math.random() * l.length)], p.mode === 'names');
    }, FLICKER_STEP_MS);
  }

  function reset() {
    stopFlicker();
    memory = null;
    memStore.write(null);
    show('', false);
    setNote('Starting fresh', false);
    render();
  }

  function setMode(mode) {
    stopFlicker();
    p.mode = mode;
    prefs.write(p);
    show('', false);
    setNote('', false);
    render();
  }

  // Leaving mid-flicker leaves a name on screen nobody picked: remembered so
  // that coming back (back/forward cache) clears it.
  var interrupted = false;
  function leave() {
    if (timer !== null) { interrupted = true; }
    stopFlicker();
  }

  var tabs = document.getElementById('tabs');
  buttons.numbers = tool.button('Numbers', function () { setMode('numbers'); });
  buttons.names = tool.button('Names', function () { setMode('names'); });
  tabs.appendChild(buttons.numbers);
  tabs.appendChild(buttons.names);

  var actions = document.getElementById('actions');
  buttons.repeat = tool.button('No repeats', function () {
    p.noRepeat = !p.noRepeat;
    prefs.write(p);
    render();
  });
  buttons.pick = tool.button('Pick', go);
  buttons.reset = tool.button('Reset', reset);
  actions.appendChild(buttons.repeat);
  actions.appendChild(buttons.pick);
  actions.appendChild(buttons.reset);

  buttons.clear = tool.button('Clear names', function () {
    if (namesBox.value === '') { return; }
    namesBox.value = '';
    tool.names.write([]);
    render();
  });
  document.getElementById('clear-slot').appendChild(buttons.clear);

  namesBox.value = tool.names.read().join('\n');
  namesBox.addEventListener('input', function () {
    tool.names.write(names());
    render();
  });
  // Enter hands the keys back to the page, so Space picks straight away.
  nInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); nInput.blur(); }
  });
  nInput.value = p.n;
  nInput.addEventListener('input', function () {
    var s = nInput.value.trim();
    var v = /^\d+$/.test(s) ? parseInt(s, 10) : NaN;
    if (isInt(v) && v >= MIN_N && v <= MAX_N) { p.n = v; prefs.write(p); }
    render();
  });
  area.addEventListener('click', go);

  tool.onKeys({
    space: go,
    s: function () { leave(); root.location.href = '../../index.html'; }
  });
  window.addEventListener('pagehide', leave);
  // Back/forward cache restores the page as it was left, timers gone.
  window.addEventListener('pageshow', function () {
    stopFlicker();
    if (interrupted) {
      interrupted = false;
      show('', false);
      setNote('Press Space or click to pick', false);
    }
    buttons.pick.disabled = false;
    render();
  });
  tool.legend(document.getElementById('legend'), [
    ['Space', 'pick'], ['S', 'home'], ['F', 'fullscreen']
  ]);
  show('', false);
  setNote('Press Space or click to pick', false);
  render();
})(typeof globalThis !== 'undefined' ? globalThis : window);
