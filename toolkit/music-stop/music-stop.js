/*
 * Music & Stop: the simple hot potato. Music plays, stops at a random moment,
 * nobody can see it coming. The pure parts sit first so node can test them;
 * the page wiring below only runs in a browser.
 *
 * The delay comes from sound.delayMs, which is deliberately unseeded, and is
 * re-rolled every round. Nothing on screen may hint at it: the ring of people
 * passes the item round at one constant speed, and freezes on whoever holds it
 * only when the music has already stopped.
 *
 * The driver chooses the length, what is passed (the Hot Potato game's potato,
 * an emoji, or a typed word) and the tune. All three are kept in
 * tool:music-stop, each field checked on its own so one bad value never costs
 * the others.
 */
(function (root) {
  'use strict';

  var BG = root.BibleGames = root.BibleGames || {};

  var RANGES = { short: [5, 15], normal: [8, 25], long: [15, 45] };
  var LENGTHS = ['short', 'normal', 'long'];
  var LABELS = { short: 'Short', normal: 'Normal', long: 'Long' };

  function rangeFor(name) {
    var known = typeof name === 'string' && Object.prototype.hasOwnProperty.call(RANGES, name);
    return (known ? RANGES[name] : RANGES.normal).slice();
  }

  function next(state, event) {
    if (event === 'space') {
      if (state === 'ready' || state === 'stopped') { return 'playing'; }
      if (state === 'playing') { return 'stopped'; }
    }
    if (event === 'timeup' && state === 'playing') { return 'stopped'; }
    return state;
  }

  // What can be passed round. The potato has no emoji: it is paint.js's own
  // drawing, steam and all. 'custom' is a word the driver types.
  var ITEMS = [
    { key: 'potato', label: 'Potato', emoji: null },
    { key: 'ball', label: 'Ball', emoji: '🏐' },
    { key: 'bible', label: 'Bible', emoji: '📖' },
    { key: 'gift', label: 'Gift', emoji: '🎁' },
    { key: 'teddy', label: 'Teddy bear', emoji: '🧸' },
    { key: 'shoe', label: 'Shoe', emoji: '👟' },
    { key: 'pineapple', label: 'Pineapple', emoji: '🍍' },
    { key: 'custom', label: 'Your own…', emoji: null }
  ];
  var WORD_MAX = 12;

  function findItem(key) {
    for (var i = 0; i < ITEMS.length; i += 1) {
      if (ITEMS[i].key === key) { return ITEMS[i]; }
    }
    return null;
  }

  function itemFor(key) { return findItem(key) || ITEMS[0]; }

  // Trimmed, cut to WORD_MAX, trimmed again so a cut never leaves a trailing
  // space. Anything that is not a string is no word at all.
  function cleanWord(text) {
    if (typeof text !== 'string') { return ''; }
    return text.trim().slice(0, WORD_MAX).trim();
  }

  function isTune(key) {
    var songs = (BG.sound && BG.sound.SONGS) || [];
    for (var i = 0; i < songs.length; i += 1) {
      if (songs[i].key === key) { return true; }
    }
    return false;
  }

  var PREF_DEFAULTS = { length: 'normal', item: 'potato', word: '', tune: 'bounce' };

  // Each field on its own: a stored tune that no longer exists falls back to
  // bounce and keeps the length and the item. Task 5 stored only a length.
  function cleanPrefs(v) {
    var o = v && typeof v === 'object' ? v : {};
    return {
      length: LENGTHS.indexOf(o.length) !== -1 ? o.length : PREF_DEFAULTS.length,
      item: findItem(o.item) ? o.item : PREF_DEFAULTS.item,
      word: cleanWord(o.word),
      tune: isTune(o.tune) ? o.tune : PREF_DEFAULTS.tune
    };
  }

  // The element passingRing carries round, or null for the potato (which is
  // also what a 'Your own…' with no word yet shows).
  function itemNode(key, word) {
    var item = itemFor(key);
    var node = null;
    if (item.emoji) {
      node = document.createElement('span');
      node.className = 'hp-emoji';
      node.textContent = item.emoji;
    } else if (item.key === 'custom' && cleanWord(word)) {
      node = document.createElement('span');
      node.className = 'hp-chip';
      node.textContent = cleanWord(word);
    }
    if (node) { node.setAttribute('aria-hidden', 'true'); }
    return node;
  }

  BG.musicStop = {
    RANGES: RANGES, rangeFor: rangeFor, next: next,
    ITEMS: ITEMS, itemFor: itemFor, cleanWord: cleanWord,
    PREF_DEFAULTS: PREF_DEFAULTS, cleanPrefs: cleanPrefs, itemNode: itemNode
  };

  if (typeof document === 'undefined') { return; }

  var sound = BG.sound;
  var tool = BG.tool;
  var paint = BG.paint;
  var prefs = tool.prefs('music-stop', PREF_DEFAULTS, cleanPrefs);
  var chosen = prefs.read();
  var state = 'ready';
  var timer = null;
  var silent = false;

  var main = document.getElementById('main');
  var ringBox = document.createElement('div');
  var text = document.createElement('div');
  var ring = null;
  var buttons = { length: {}, item: {}, tune: {} };
  var word = document.createElement('input');
  var before = 'potato';   // the item to go back to if the typed word is emptied

  ringBox.className = 'ms-ring';
  text.className = 'ms-text';
  main.appendChild(ringBox);
  main.appendChild(text);

  function clearTimer() {
    if (timer !== null) { clearTimeout(timer); timer = null; }
  }

  function el(cls, content) {
    var e = document.createElement('div');
    e.className = cls;
    e.textContent = content;
    return e;
  }

  function save() { prefs.write(chosen); }

  // A new ring starts at the top person. Only ever rebuilt when the item
  // changes, which cannot happen while playing; every state change only
  // toggles .hp-frozen, so the pass carries on from where it stopped.
  function buildRing() {
    ringBox.textContent = '';
    ring = paint.passingRing(itemNode(chosen.item, chosen.word));
    ringBox.appendChild(ring);
  }

  function press(group, current) {
    Object.keys(buttons[group]).forEach(function (k) {
      buttons[group][k].setAttribute('aria-pressed', k === current ? 'true' : 'false');
      buttons[group][k].disabled = state === 'playing';
    });
  }

  function draw() {
    main.className = 'ms-main ms-' + state;
    ring.classList.toggle('hp-frozen', state !== 'playing');
    text.textContent = '';
    if (state === 'ready') {
      text.appendChild(el('ms-line', 'Press Space to start the music'));
    } else if (state === 'playing') {
      text.appendChild(el('ms-pass', 'Pass it on…'));
    } else {
      text.appendChild(el('ms-stop', 'STOP!'));
      text.appendChild(el('ms-small', 'Space for the next round'));
    }
    if (silent && state !== 'ready') {
      text.appendChild(el('ms-note', 'Sound is off on this laptop'));
    }
    press('length', chosen.length);
    press('item', chosen.item);
    press('tune', chosen.tune);
    word.disabled = state === 'playing';
  }

  function go(event) {
    var from = state;
    state = next(state, event);
    if (state === from) { return; }
    clearTimer();
    if (state === 'playing') {
      keepWord();   // a word box left open is kept, not lost, when play starts
      silent = !sound.play(chosen.tune);
      timer = setTimeout(function () { go('timeup'); }, sound.delayMs(rangeFor(chosen.length)));
    } else {
      sound.stop();
      sound.beep();
    }
    draw();
  }

  function leave() {
    clearTimer();
    sound.stop();
  }

  function choose(field, value) {
    if (state === 'playing') { return; }
    var itemChanged = field === 'item' && chosen.item !== value;
    chosen[field] = value;
    save();
    if (itemChanged) { buildRing(); }
    draw();
  }

  function row(id, label) {
    var bar = document.getElementById(id);
    bar.appendChild(el('ms-label', label));
    return bar;
  }

  var lengthBar = row('length', 'Length');
  LENGTHS.forEach(function (n) {
    buttons.length[n] = tool.button(LABELS[n], function () { choose('length', n); });
    lengthBar.appendChild(buttons.length[n]);
  });

  // "Your own…" opens a small box for the word; Enter or leaving the box
  // keeps it. An empty word goes back to whatever was passed before.
  function openWord() {
    if (state === 'playing') { return; }
    if (chosen.item !== 'custom') { before = chosen.item; }
    word.value = chosen.word;
    word.hidden = false;
    word.focus();
    word.select();
  }

  function keepWord() {
    if (word.hidden) { return; }
    word.hidden = true;
    var w = cleanWord(word.value);
    var wasItem = chosen.item;
    var wasWord = chosen.word;
    chosen.word = w;
    chosen.item = w ? 'custom' : (chosen.item === 'custom' ? before : chosen.item);
    save();
    if (chosen.item !== wasItem || chosen.word !== wasWord) { buildRing(); }
    draw();
  }

  var itemBar = row('item', 'Item');
  ITEMS.forEach(function (it) {
    var label = it.key === 'potato' ? '🥔 ' + it.label
      : (it.emoji ? it.emoji + ' ' + it.label : it.label);
    buttons.item[it.key] = tool.button(label, it.key === 'custom' ? openWord
      : function () { choose('item', it.key); });
    itemBar.appendChild(buttons.item[it.key]);
  });
  word.type = 'text';
  word.className = 'ms-word';
  word.maxLength = WORD_MAX;
  word.placeholder = 'Type a word';
  word.setAttribute('aria-label', 'What to pass round');
  word.hidden = true;
  word.addEventListener('blur', keepWord);
  // Kept here rather than left to the blur: a blur() fires no event in a
  // window that does not have the focus. keepWord runs once either way.
  word.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); keepWord(); word.blur(); }
  });
  itemBar.appendChild(word);

  var tuneBar = row('tune', 'Music');
  sound.SONGS.forEach(function (s) {
    buttons.tune[s.key] = tool.button(s.title, function () { choose('tune', s.key); });
    tuneBar.appendChild(buttons.tune[s.key]);
  });

  main.addEventListener('click', function () { go('space'); });
  window.addEventListener('pagehide', leave);
  // Back/forward cache restores the page as it was left: still 'playing',
  // with the music and the stop already gone. Start again from ready.
  window.addEventListener('pageshow', function () {
    clearTimer();
    if (state === 'playing') { state = 'ready'; }
    draw();
  });
  tool.onKeys({
    space: function () { go('space'); },
    s: function () { leave(); window.location.href = '../../index.html'; }
  });
  tool.legend(document.getElementById('legend'), [
    ['Space', 'start / stop'], ['S', 'home'], ['F', 'fullscreen']
  ]);
  buildRing();
  draw();
})(typeof globalThis !== 'undefined' ? globalThis : window);
