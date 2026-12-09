/*
 * Group maker: how many groups, and how big; or shuffle a list of names into
 * groups. The pure parts sit first so node can test them; the page wiring
 * below only runs in a browser.
 */
(function (root) {
  'use strict';

  var BG = root.BibleGames = root.BibleGames || {};

  var MIN_PEOPLE = 2;
  var MAX_PEOPLE = 99;
  var MIN_SIZE = 2;
  var MAX_SIZE = 12;
  var MIN_NAMES = 4;
  var MAX_COLS = 6;

  function isInt(n) { return typeof n === 'number' && isFinite(n) && Math.floor(n) === n; }

  function maxGroups(people) { return isInt(people) ? Math.floor(people / 2) : 0; }

  // n people into g groups, as even as possible, largest first.
  function spread(people, g) {
    var base = Math.floor(people / g);
    var extra = people - base * g;
    var sizes = [];
    for (var i = 0; i < g; i++) { sizes.push(i < extra ? base + 1 : base); }
    return { sizes: sizes };
  }

  function badPeople(people) {
    return isInt(people) && people >= MIN_PEOPLE && people <= MAX_PEOPLE
      ? null : { error: 'People must be ' + MIN_PEOPLE + ' to ' + MAX_PEOPLE };
  }

  function bySize(people, size) {
    var bad = badPeople(people);
    if (bad) { return bad; }
    if (!isInt(size) || size < MIN_SIZE || size > MAX_SIZE) {
      return { error: 'Group size must be ' + MIN_SIZE + ' to ' + MAX_SIZE };
    }
    var g = Math.floor(people / size);
    if (g < 2) { return { error: 'Too few people for groups of ' + size }; }
    // One group more can land closer to the size asked (23 in groups of 8:
    // 8, 8, 7 rather than 12, 11). The closer wins; a tie keeps fewer groups.
    var more = g + 1;
    if (people % size !== 0 && more <= maxGroups(people) &&
        far(spread(people, more).sizes, size) < far(spread(people, g).sizes, size)) {
      g = more;
    }
    return spread(people, g);
  }

  // How far the group furthest from the size asked is from it.
  function far(sizes, size) {
    var most = 0;
    for (var i = 0; i < sizes.length; i++) { most = Math.max(most, Math.abs(sizes[i] - size)); }
    return most;
  }

  function byCount(people, groups) {
    var bad = badPeople(people);
    if (bad) { return bad; }
    var max = maxGroups(people);
    if (!isInt(groups) || groups < 2 || groups > max) {
      return { error: 'Number of groups must be 2 to ' + max };
    }
    return spread(people, groups);
  }

  function summary(sizes) {
    var runs = [];
    sizes.forEach(function (s) {
      var last = runs[runs.length - 1];
      if (last && last.size === s) { last.n++; } else { runs.push({ size: s, n: 1 }); }
    });
    if (runs.length === 1) { return sizes.length + ' groups of ' + sizes[0]; }
    return sizes.length + ' groups: ' + runs.map(function (r) {
      return r.n + ' of ' + r.size;
    }).join(' and ');
  }

  function deal(names, sizes, rng) {
    var a = names.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    var out = [];
    var at = 0;
    sizes.forEach(function (s) {
      out.push(a.slice(at, at + s));
      at += s;
    });
    return out;
  }

  // Name size in vmin so the columns fit a 16:9 screen without scrolling:
  // limited by the rows that must stack and by the width of a column.
  function fontVmin(sizes) {
    var cols = Math.min(MAX_COLS, sizes.length);
    var bands = Math.ceil(sizes.length / MAX_COLS);
    var longest = Math.max.apply(null, sizes);
    var byHeight = 58 / (bands * (longest + 1.6) * 1.3);
    var byWidth = (165 / cols - 3) / (11 * 0.55);
    return Math.max(2, Math.min(6, byHeight, byWidth));
  }

  var PREF_DEFAULTS = { tab: 'count', people: 26, mode: 'size', value: 4 };

  function cleanPrefs(v) {
    var o = v && typeof v === 'object' ? v : {};
    return {
      tab: o.tab === 'names' ? 'names' : PREF_DEFAULTS.tab,
      people: isInt(o.people) && o.people >= MIN_PEOPLE && o.people <= MAX_PEOPLE ? o.people : PREF_DEFAULTS.people,
      mode: o.mode === 'groups' ? 'groups' : PREF_DEFAULTS.mode,
      value: isInt(o.value) && o.value >= 2 && o.value <= MAX_PEOPLE ? o.value : PREF_DEFAULTS.value
    };
  }

  BG.groups = {
    bySize: bySize, byCount: byCount, maxGroups: maxGroups, summary: summary,
    deal: deal, fontVmin: fontVmin, cleanPrefs: cleanPrefs
  };

  if (typeof document === 'undefined') { return; }

  var tool = BG.tool;
  var prefs = tool.prefs('group-maker', PREF_DEFAULTS, cleanPrefs);
  var p = prefs.read();
  var shown = null;     // the dealt groups on the By names tab, or null
  var buttons = {};

  var peopleInput = document.getElementById('people');
  var valueInput = document.getElementById('value');
  var valueLabel = document.getElementById('value-label');
  var namesBox = document.getElementById('names');
  var namesPane = document.getElementById('names-pane');
  var result = document.getElementById('result');
  var sub = document.getElementById('sub');
  var groupsEl = document.getElementById('groups');
  var tally = document.getElementById('tally');
  var peopleField = document.getElementById('people-field');

  function save() { prefs.write(p); }

  function parsedValue() {
    var s = valueInput.value.trim();
    return /^\d+$/.test(s) ? parseInt(s, 10) : NaN;
  }

  function parsedPeople() {
    var s = peopleInput.value.trim();
    return /^\d+$/.test(s) ? parseInt(s, 10) : NaN;
  }

  function split(people, value) {
    return p.mode === 'size' ? bySize(people, value) : byCount(people, value);
  }

  function clampValue() {
    var max = p.mode === 'size' ? MAX_SIZE : Math.max(2, maxGroups(p.people));
    if (p.value > max) { p.value = max; }
    if (p.value < 2) { p.value = 2; }
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== undefined) { e.textContent = text; }
    return e;
  }

  function renderGroups() {
    groupsEl.textContent = '';
    var sizes = shown.map(function (g) { return g.length; });
    groupsEl.style.fontSize = fontVmin(sizes) + 'vmin';
    groupsEl.style.gridTemplateColumns = 'repeat(' + Math.min(MAX_COLS, shown.length) + ', 1fr)';
    shown.forEach(function (g, i) {
      var col = el('div', 'gm-col');
      col.appendChild(el('div', 'gm-head', 'Group ' + (i + 1)));
      g.forEach(function (n) { col.appendChild(el('div', 'gm-name', n)); });
      groupsEl.appendChild(col);
    });
    // The estimate cannot know how long the names are: shrink until it fits.
    var fs = fontVmin(sizes);
    while (fs > 1.5 && (groupsEl.scrollHeight > groupsEl.clientHeight + 1 ||
        groupsEl.scrollWidth > groupsEl.clientWidth + 1)) {
      fs -= 0.25;
      groupsEl.style.fontSize = fs + 'vmin';
    }
  }

  function render() {
    var onNames = p.tab === 'names';
    buttons.count.setAttribute('aria-pressed', onNames ? 'false' : 'true');
    buttons.names.setAttribute('aria-pressed', onNames ? 'true' : 'false');
    buttons.size.setAttribute('aria-pressed', p.mode === 'size' ? 'true' : 'false');
    buttons.groups.setAttribute('aria-pressed', p.mode === 'groups' ? 'true' : 'false');
    valueLabel.textContent = p.mode === 'size' ? 'Group size' : 'Number of groups';
    var people = onNames ? names().length : parsedPeople();
    valueInput.min = 2;
    valueInput.max = p.mode === 'size' ? MAX_SIZE : Math.max(2, maxGroups(isInt(people) ? people : 0));
    peopleField.style.display = onNames ? 'none' : '';
    namesPane.style.display = onNames ? '' : 'none';
    buttons.shuffle.style.display = onNames ? '' : 'none';
    result.className = 'tool-big gm-result';
    sub.textContent = '';
    groupsEl.textContent = '';
    if (!onNames) {
      var r = split(people, parsedValue());
      if (r.error) {
        result.textContent = r.error;
        result.className = 'tool-big gm-result gm-error';
      } else {
        result.textContent = summary(r.sizes);
        sub.textContent = 'Count off 1 to ' + r.sizes.length;
      }
      return;
    }
    var n = names().length;
    tally.textContent = n + (n === 1 ? ' name' : ' names');
    buttons.clear.disabled = namesBox.value === '';
    var dealt = shown !== null;
    namesPane.classList.toggle('gm-hidden', dealt);
    buttons.edit.style.display = dealt ? '' : 'none';
    if (n < MIN_NAMES) {
      shown = null;
      namesPane.classList.remove('gm-hidden');
      buttons.edit.style.display = 'none';
      result.textContent = 'Add at least ' + MIN_NAMES + ' names';
      result.className = 'tool-big gm-result gm-error';
      return;
    }
    var rr = split(n, parsedValue());
    if (rr.error) {
      shown = null;
      namesPane.classList.remove('gm-hidden');
      buttons.edit.style.display = 'none';
      result.textContent = rr.error;
      result.className = 'tool-big gm-result gm-error';
      return;
    }
    result.textContent = summary(rr.sizes);
    if (shown) { renderGroups(); } else { sub.textContent = 'Press Space or Shuffle'; }
  }

  function names() { return tool.names.parse(namesBox.value); }

  function shuffle() {
    if (p.tab !== 'names') { return; }
    var list = names();
    if (list.length < MIN_NAMES) { return; }
    var r = split(list.length, parsedValue());
    if (r.error) { return; }
    shown = deal(list, r.sizes, Math.random);
    render();
  }

  function setTab(tab) {
    p.tab = tab;
    shown = null;
    valueInput.value = p.value;
    save();
    render();
  }

  function setMode(mode) {
    p.mode = mode;
    shown = null;
    clampValue();
    valueInput.value = p.value;
    save();
    render();
  }

  function onValue() {
    var v = parsedValue();
    if (isInt(v) && v >= 2 && v <= MAX_PEOPLE) { p.value = v; save(); }
    shown = null;
    render();
  }

  function onPeople() {
    var v = parsedPeople();
    if (isInt(v) && v >= MIN_PEOPLE && v <= MAX_PEOPLE) { p.people = v; save(); }
    render();
  }

  var tabs = document.getElementById('tabs');
  buttons.count = tool.button('By count', function () { setTab('count'); });
  buttons.names = tool.button('By names', function () { setTab('names'); });
  tabs.appendChild(buttons.count);
  tabs.appendChild(buttons.names);

  var modes = document.getElementById('modes');
  buttons.size = tool.button('Group size', function () { setMode('size'); });
  buttons.groups = tool.button('Number of groups', function () { setMode('groups'); });
  modes.appendChild(buttons.size);
  modes.appendChild(buttons.groups);

  var actions = document.getElementById('actions');
  buttons.shuffle = tool.button('Shuffle', shuffle);
  buttons.edit = tool.button('Edit names', function () { shown = null; render(); });
  actions.appendChild(buttons.shuffle);
  actions.appendChild(buttons.edit);

  buttons.clear = tool.button('Clear names', function () {
    if (namesBox.value === '') { return; }
    namesBox.value = '';
    tool.names.write([]);
    shown = null;
    render();
  });
  document.getElementById('clear-slot').appendChild(buttons.clear);

  namesBox.value = tool.names.read().join('\n');
  namesBox.addEventListener('input', function () {
    tool.names.write(names());
    shown = null;
    render();
  });
  peopleInput.value = p.people;
  valueInput.value = p.value;
  peopleInput.addEventListener('input', onPeople);
  valueInput.addEventListener('input', onValue);
  // Enter hands the keys back to the page, so Space shuffles straight away.
  [peopleInput, valueInput].forEach(function (input) {
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
    });
  });
  // The columns were fitted to the window they were drawn in: fit them again
  // when it changes size, or goes in or out of fullscreen.
  function refit() { if (shown && p.tab === 'names') { renderGroups(); } }
  window.addEventListener('resize', refit);
  document.addEventListener('fullscreenchange', refit);

  tool.onKeys({ space: shuffle });
  tool.legend(document.getElementById('legend'), [
    ['Space', 'shuffle (By names)'], ['S', 'home'], ['F', 'fullscreen']
  ]);
  render();
})(typeof globalThis !== 'undefined' ? globalThis : window);
