/* محرك الألعاب — عقد HD_GAMES
   window.HD_GAMES = [{ id, name, nameAr, emoji, kind:'turn'|'score'|'talk', mount(container, api) -> cleanup }]
   api = { isHost, role, send(obj), onMessage(fn)->unsub, end(result), setStatus(text) } */
window.HD_GAMES = window.HD_GAMES || [];

window.GamesEngine = (function () {
  var games = [];
  var active = null;          // { def, cleanup, api, listeners:[] }
  var containerEl = null, statusEl = null, titleEl = null, navEl = null;
  var peerScores = {};        // id -> score from the other side
  var lastResult = null;

  function byId(id) {
    for (var i = 0; i < games.length; i++) if (games[i].id === id) return games[i];
    return null;
  }

  function register(def) {
    try {
      if (!def || !def.id || typeof def.mount !== 'function') return false;
      def.name = def.name || def.id;
      def.nameAr = def.nameAr || def.name;
      def.emoji = def.emoji || '🎮';
      def.kind = def.kind || 'turn';
      if (byId(def.id)) return false;
      games.push(def);
      return true;
    } catch (e) { return false; }
  }

  /* تحميل ملفات الألعاب: games/manifest.json، ولو مش موجود قايمة افتراضية */
  var FALLBACK = ['ttt.js', 'c4.js', 'rps.js', 'dots.js', 'pulse.js', 'pour.js', 'quickdraw.js', 'stop.js'];

  function loadScript(src) {
    return new Promise(function (resolve) {
      var s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload = function () { resolve(true); };
      s.onerror = function () { resolve(false); };
      document.head.appendChild(s);
    });
  }

  function loadAll() {
    var manifestUrl = 'games/manifest.json';
    return fetch(manifestUrl, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (m) {
        var files = FALLBACK;
        if (m) files = Array.isArray(m) ? m : (m.games || FALLBACK);
        files = files.filter(function (f) { return typeof f === 'string'; });
        return files.reduce(function (p, f) {
          return p.then(function () { return loadScript('games/' + f); });
        }, Promise.resolve());
      })
      .then(function () {
        (window.HD_GAMES || []).forEach(register);
        return games.length;
      });
  }

  /* ---------- واجهة اللعبة ---------- */
  function makeApi(def) {
    var listeners = [];
    var api = {
      isHost: Net.isHost,
      role: Net.isHost ? 'host' : 'guest',
      send: function (payload) {
        Net.send({ t: 'gm', g: def.id, p: payload });
      },
      onMessage: function (fn) {
        listeners.push(fn);
        return function () {
          var i = listeners.indexOf(fn);
          if (i > -1) listeners.splice(i, 1);
        };
      },
      end: function (result) { finish(def, result || {}); },
      setStatus: function (text) { if (statusEl) statusEl.textContent = text || ''; },
      toast: function (text) { if (window.Chat) Chat.toast(text); }
    };
    return { api: api, listeners: listeners };
  }

  function deliver(p) {
    if (!active) return;
    active.listeners.slice().forEach(function (fn) {
      try { fn(p); } catch (e) { console.error('game error', e); }
    });
  }

  /* ---------- فتح/غلق ---------- */
  function open(id, incoming) {
    var def = byId(id);
    if (!def || !containerEl) return;
    if (active && active.def.id === id) return;

    close();
    lastResult = null;
    containerEl.innerHTML = '';
    if (titleEl) titleEl.textContent = def.nameAr;
    if (statusEl) statusEl.textContent = '';
    if (window.App) App.markChip(id);

    var made = makeApi(def);
    active = { def: def, api: made.api, listeners: made.listeners, cleanup: null };
    try {
      var cleanup = def.mount(containerEl, made.api);
      active.cleanup = typeof cleanup === 'function' ? cleanup : null;
    } catch (e) {
      console.error('mount failed for ' + id, e);
      containerEl.innerHTML = '';
      containerEl.appendChild(errorBox(def, e));
      active = null;
      if (window.App) App.disableChip(id);
      return;
    }
    if (incoming) {
      if (window.App) App.openGameView(id);
      if (window.Chat) Chat.toast('هو فتح ' + def.nameAr);
    } else if (def.kind === 'score') {
      Net.send({ t: 'gm', g: id, p: { __hd: 'open' } });
    }
  }

  function errorBox(def, e) {
    var d = document.createElement('div');
    d.className = 'result-card';
    d.innerHTML = '<h3>اللعبة مش شغالة</h3><p>في مشكلة في تحميل «' + def.nameAr + '»</p>';
    return d;
  }

  function close() {
    if (!active) return;
    try { if (active.cleanup) active.cleanup(); } catch (e) {}
    active = null;
    if (containerEl) containerEl.innerHTML = '';
    if (statusEl) statusEl.textContent = '';
  }

  /* ---------- النتيجة ---------- */
  function finish(def, result) {
    if (!active || active.def.id !== def.id) return;
    if (lastResult) return;
    if (def.kind === 'score') {
      var mine = Number(result.me) || 0;
      var hib = result.higherIsBetter !== false;
      lastResult = { kind: 'score', mine: mine, hib: hib, theirs: peerScores[def.id] };
      Net.send({ t: 'gm', g: def.id, p: { __hd: 'score', me: mine, hib: hib } });
      renderScoreResult(def);
    } else {
      var w = result.winner;
      if (w === 'host') w = Net.isHost ? 'me' : 'them';
      else if (w === 'guest') w = Net.isHost ? 'them' : 'me';
      else if (w === 'opponent') w = 'them';
      var winner = (w === 'me' || w === 'them') ? w : 'draw';
      lastResult = { kind: 'turn', winner: winner };
      if (winner !== 'draw' && window.App) App.onWin(winner);
      renderTurnResult(def);
    }
  }

  function fmtVal(v, def) {
    var scale = typeof def.scale === 'number' ? def.scale : 1;
    var unit = def.unit || '';
    var x = v * scale;
    var out;
    try {
      out = new Intl.NumberFormat('ar-EG', { maximumFractionDigits: scale < 1 ? 1 : 0 }).format(x);
    } catch (e) { out = String(scale < 1 ? x.toFixed(1) : Math.round(x)); }
    return unit ? out + ' ' + unit : out;
  }

  function scoreResultView(def) {
    var r = lastResult;
    var box = document.createElement('div');
    box.className = 'result-card';
    var head = document.createElement('h3');
    var p = document.createElement('p');
    if (r.theirs == null) {
      head.textContent = 'نتيجتك: ' + fmtVal(r.mine, def);
      p.textContent = 'مستني الطرف التاني يخلص…';
    } else {
      var win = r.mine === r.theirs ? 'draw' : ((r.hib ? r.mine > r.theirs : r.mine < r.theirs) ? 'me' : 'them');
      head.textContent = win === 'me' ? 'كسبت 🎉' : win === 'them' ? 'خسرت' : 'تعادل';
      p.textContent = 'انت ' + fmtVal(r.mine, def) + ' — هو ' + fmtVal(r.theirs, def);
      if (win !== 'draw' && !r.awarded) { r.awarded = true; if (window.App) App.onWin(win); }
    }
    box.appendChild(head); box.appendChild(p);
    box.appendChild(rematchRow(def));
    return box;
  }

  function renderScoreResult(def) {
    if (!containerEl) return;
    var old = containerEl.querySelector('.result-card');
    if (old) old.remove();
    containerEl.appendChild(scoreResultView(def));
  }

  function renderTurnResult(def) {
    if (!containerEl) return;
    var r = lastResult;
    var box = document.createElement('div');
    box.className = 'result-card';
    var h = document.createElement('h3');
    h.textContent = r.winner === 'draw' ? 'تعادل' : r.winner === 'me' ? 'كسبت 🎉' : 'خسرت';
    var p = document.createElement('p');
    p.textContent = r.winner === 'draw' ? 'محدش كسب الجولة دي' : 'النتيجة اتسجلت في الغرفة';
    box.appendChild(h); box.appendChild(p); box.appendChild(rematchRow(def));
    containerEl.appendChild(box);
  }

  function rematchRow(def) {
    var row = document.createElement('div');
    row.className = 'row';
    var b = document.createElement('button');
    b.className = 'btn btn-primary';
    b.textContent = 'جولة تانية';
    b.onclick = function () { reopen(def.id); };
    row.appendChild(b);
    return row;
  }

  function reopen(id) {
    close();
    lastResult = null;
    open(id);
  }

  /* ---------- استقبال ---------- */
  function receive(msg) {
    if (!msg || msg.t !== 'gm') return;
    var id = msg.g;
    var def = byId(id);
    if (!def) return;
    var p = msg.p || {};
    if (p.__hd === 'open') {
      if (!active || active.def.id !== id) {
        if (window.Chat) Chat.toast('هو بدأ ' + def.nameAr + ' — العب انت كمان');
        markChip(id);
      }
      return;
    }
    if (p.__hd === 'score') {
      peerScores[id] = Number(p.me) || 0;
      if (active && active.def.id === id && lastResult && lastResult.kind === 'score') {
        lastResult.theirs = peerScores[id];
        renderScoreResult(def);
      }
      return;
    }
    if (!active || active.def.id !== id) {
      open(id, true);
      if (!active || active.def.id !== id) return;
    }
    deliver(p);
  }

  /* ---------- الشريط ---------- */
  function buildNav(el) {
    navEl = el;
    el.innerHTML = '';
    games.forEach(function (def) {
      var b = document.createElement('button');
      b.className = 'chip';
      b.dataset.game = def.id;
      b.innerHTML = '<span>' + def.emoji + '</span>' + def.nameAr;
      b.onclick = function () {
        if (!Net.connected) { if (window.Chat) Chat.toast('مستني الطرف التاني يدخل الأول'); return; }
        if (window.App) App.openGame(def.id);
      };
      el.appendChild(b);
    });
    el.scrollLeft = 0;
  }

  function markChip(id) {
    if (!navEl) return;
    Array.prototype.forEach.call(navEl.children, function (c) {
      c.classList.toggle('is-on', c.dataset.game === id);
    });
  }
  function disableChip(id) {
    if (!navEl) return;
    Array.prototype.forEach.call(navEl.children, function (c) {
      if (c.dataset.game === id) { c.classList.add('is-broken'); c.disabled = true; }
    });
  }

  function initUI(opts) { containerEl = opts.body; statusEl = opts.status; titleEl = opts.title; }
  function list() { return games.slice(); }
  function current() { return active ? active.def.id : null; }
  function hasState() { return !!active; }

  return {
    loadAll: loadAll, initUI: initUI, buildNav: buildNav, open: open, close: close,
    receive: receive, markChip: markChip, disableChip: disableChip, list: list,
    current: current, hasState: hasState, reopen: reopen
  };
})();
