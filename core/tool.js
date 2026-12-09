/*
 * Plumbing shared by the toolkit pages.
 *
 * A tool page binds its own keydown handler (it does not use controls.js, so
 * the games' key map is untouched). Everything except onKeys, button and
 * legend is plain data work and runs in node; nothing here touches the
 * document at load time.
 */
(function (root) {
  'use strict';

  var BG = root.BibleGames = root.BibleGames || {};

  var NAME_CUT = 40;
  var NAME_MAX = 60;

  function keyName(event) {
    var k = event && typeof event.key === 'string' ? event.key : '';
    return k === ' ' ? 'space' : k.toLowerCase();
  }

  // Keys with Ctrl/Cmd/Alt are the browser's; keys typed into a field are the
  // field's.
  function shouldIgnore(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) { return true; }
    var t = event.target;
    if (!t) { return false; }
    if (t.isContentEditable) { return true; }
    return t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT';
  }

  // A refused fullscreen request rejects its promise; nobody needs to hear it.
  function quiet(p) {
    if (p && typeof p.catch === 'function') { p.catch(function () {}); }
  }

  function toggleFullscreen() {
    try {
      if (typeof document === 'undefined') { return; }
      if (document.fullscreenElement) {
        if (document.exitFullscreen) { quiet(document.exitFullscreen()); }
      } else if (document.documentElement && document.documentElement.requestFullscreen) {
        quiet(document.documentElement.requestFullscreen());
      }
    } catch (e) { /* a browser without fullscreen just does nothing */ }
  }

  function onKeys(map, options) {
    var home = (options && options.home) || '../../index.html';
    var table = {};
    Object.keys(map || {}).forEach(function (k) { table[k] = map[k]; });
    if (!table.s) { table.s = function () { root.location.href = home; }; }
    if (!table.f) { table.f = toggleFullscreen; }
    if (!table['?']) {
      table['?'] = function () { document.body.classList.toggle('show-keys'); };
    }
    function handler(event) {
      if (event.repeat || shouldIgnore(event)) { return; }
      var name = keyName(event);
      if (!Object.prototype.hasOwnProperty.call(table, name)) { return; }
      event.preventDefault();
      table[name](event);
    }
    document.addEventListener('keydown', handler);
    return function detach() { document.removeEventListener('keydown', handler); };
  }

  // A button is not left focused after a click, so Space afterwards is the
  // page's key and not a second press of the button.
  function button(label, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tool-btn';
    b.textContent = label;
    b.addEventListener('click', function (event) {
      onClick(event);
      b.blur();
    });
    return b;
  }

  function copyOf(o) { return JSON.parse(JSON.stringify(o)); }

  function store() {
    try { return root.localStorage || null; } catch (e) { return null; }
  }

  function readRaw(key) {
    try {
      var s = store();
      return s ? s.getItem(key) : null;
    } catch (e) { return null; }
  }

  function writeRaw(key, text) {
    try {
      var s = store();
      if (s) { s.setItem(key, text); }
    } catch (e) { /* storage full or blocked: carry on without it */ }
  }

  function prefs(name, defaults, clean) {
    var key = 'tool:' + name;
    return {
      read: function () {
        try {
          var raw = readRaw(key);
          if (raw === null || raw === undefined) { return copyOf(defaults); }
          var out = clean(JSON.parse(raw));
          if (out === null || out === undefined) { return copyOf(defaults); }
          return copyOf(out);
        } catch (e) { return copyOf(defaults); }
      },
      write: function (obj) {
        try { writeRaw(key, JSON.stringify(obj)); } catch (e) { /* ignore */ }
      }
    };
  }

  function parseNames(text) {
    var seen = {};
    var out = [];
    String(text === null || text === undefined ? '' : text).split(/\r?\n/).forEach(function (line) {
      var n = line.trim().slice(0, NAME_CUT).trim();
      if (!n || out.length >= NAME_MAX) { return; }
      var low = n.toLowerCase();
      if (seen[low]) { return; }
      seen[low] = true;
      out.push(n);
    });
    return out;
  }

  var names = {
    parse: parseNames,
    read: function () {
      try {
        var v = JSON.parse(readRaw('tool:names'));
        return Array.isArray(v) ? parseNames(v.filter(function (x) { return typeof x === 'string'; }).join('\n')) : [];
      } catch (e) { return []; }
    },
    write: function (list) {
      writeRaw('tool:names', JSON.stringify(parseNames((list || []).join('\n'))));
    }
  };

  // Rendered like the games' legend; shown only under body.show-keys, with a
  // permanent small hint so the driver knows "?" reveals it.
  function legend(container, pairs) {
    container.textContent = '';
    container.classList.add('tool-legend');
    var hint = document.createElement('span');
    hint.className = 'tool-legend-hint';
    var hk = document.createElement('kbd');
    hk.textContent = '?';
    hint.appendChild(hk);
    hint.appendChild(document.createTextNode(' keys'));
    container.appendChild(hint);
    var list = document.createElement('span');
    list.className = 'tool-legend-keys';
    (pairs || []).forEach(function (pair) {
      var item = document.createElement('span');
      var k = document.createElement('kbd');
      k.textContent = pair[0];
      item.appendChild(k);
      item.appendChild(document.createTextNode(' ' + pair[1]));
      list.appendChild(item);
    });
    container.appendChild(list);
  }

  BG.tool = {
    keyName: keyName,
    shouldIgnore: shouldIgnore,
    onKeys: onKeys,
    button: button,
    prefs: prefs,
    names: names,
    legend: legend
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
