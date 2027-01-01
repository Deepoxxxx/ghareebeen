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
    var manifestUrl = 'games/manifest.json?v=2';
    return fetch(manifestUrl, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (m) {
        var files = FALLBACK;
        if (m) files = Array.isArray(m) ? m : (m.games || FALLBACK);
        files = files.filter(function (f) { return typeof f === 'string'; });
        return files.reduce(function (p, f) {
          return p.then(function () { return loadScript('games/' + f + '?v=2'); });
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

  /* ---------- وضع البوت ---------- */
  var botState = null;

  function openBot(id, level) {
    var def = byId(id);
    if (!def || !containerEl) return;
    close();
    lastResult = null;
    containerEl.innerHTML = '';
    if (titleEl) titleEl.textContent = def.nameAr;
    if (statusEl) statusEl.textContent = 'بوت · ' + (level === 'easy' ? 'سهل' : level === 'hard' ? 'صعب' : 'متوسط');
    if (window.App) App.markChip(id);

    botState = { def: def, level: level, listeners: [], timer: null, done: false };
    var api = {
      isHost: true,
      role: 'host',
      send: function (p) { botOnSend(p); },
      onMessage: function (fn) { botState.listeners.push(fn); return function () {}; },
      end: function (r) { botFinish(r || {}); },
      setStatus: function (t) { if (statusEl) statusEl.textContent = t || ''; },
      toast: function (t) { if (window.Chat) Chat.toast(t); }
    };
    active = { def: def, api: api, listeners: botState.listeners, cleanup: null, bot: true };
    try {
      var wrap2 = document.createElement('div');
      wrap2.className = 'game-scale';
      var inner2 = document.createElement('div');
      inner2.className = 'game-scale-in';
      wrap2.appendChild(inner2);
      containerEl.appendChild(wrap2);
      var cleanup = def.mount(inner2, api);
      active.cleanup = typeof cleanup === 'function' ? cleanup : null;
      fitScale();
    } catch (err) {
      console.error('bot mount failed', err);
      containerEl.innerHTML = '';
      containerEl.appendChild(errorBox(def, err));
      active = null; botState = null;
      if (window.App) App.disableChip(id);
    }
  }

  function botDeliver(p) {
    if (!botState) return;
    botState.listeners.slice().forEach(function (fn) {
      try { fn(p); } catch (e) { console.error(e); }
    });
  }

  function botOnSend(p) {
    if (!botState || !p) return;
    var id = botState.def.id, lvl = botState.level;
    if (p.k === 'state' && p.s && !p.s.over) {
      clearTimeout(botState.timer);
      botState.timer = setTimeout(function () {
        if (!botState || !window.HDBot) return;
        if (p.s.t !== 'g') return;
        var r = HDBot.move(id, p.s, { level: lvl, player: 'g' });
        if (!r || !r.ok) return;
        if (id === 'rps') { botDeliver({ k: 'pick', p: r.move.pick }); return; }
        botDeliver({ k: 'move', m: r.move });
      }, 500 + Math.random() * 600);
    }
  }

  function botFinish(r) {
    if (!botState || botState.done) return;
    botState.done = true;
    var def = botState.def;
    var lvl = botState.level;
    if (def.kind === 'score' || def.kind === 'race') {
      var botPlay = (window.HDBot && HDBot.play) ? HDBot.play(def.id, lvl) : null;
      var botScore = (botPlay && botPlay.ok) ? botPlay.me : ((window.HD_BOT && HD_BOT.scoreFor) ? HD_BOT.scoreFor(def.id, lvl) : 0);
      var hib = botPlay && botPlay.ok ? botPlay.higherIsBetter !== false : r.higherIsBetter !== false;
      lastResult = { kind: 'score', mine: Number(r.me) || 0, hib: hib, theirs: botScore, awarded: false };
      renderScoreResult(def);
    } else {
      var w = r.winner;
      if (w === 'host') w = 'me';
      if (w === 'guest') w = 'them';
      lastResult = { kind: 'turn', winner: (w === 'me' || w === 'them') ? w : 'draw', bot: true };
      renderTurnResult(def);
    }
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
      var wrap = document.createElement('div');
      wrap.className = 'game-scale';
      var inner = document.createElement('div');
      inner.className = 'game-scale-in';
      wrap.appendChild(inner);
      containerEl.appendChild(wrap);
      var cleanup = def.mount(inner, made.api);
      active.cleanup = typeof cleanup === 'function' ? cleanup : null;
      fitScale();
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

  function fitScale() {
    if (!containerEl) return;
    var wrap = containerEl.querySelector('.game-scale');
    var inner = containerEl.querySelector('.game-scale-in');
    if (!wrap || !inner) return;
    inner.style.transform = '';
    wrap.style.height = '';
    wrap.style.overflow = '';
    var avail = containerEl.clientHeight - 6;
    var h = inner.scrollHeight;
    if (h > avail + 4) {
      var k = Math.max(0.72, avail / h);
      inner.style.transform = 'scale(' + k.toFixed(3) + ')';
      inner.style.transformOrigin = 'top center';
      wrap.style.height = Math.round(h * k) + 'px';
      wrap.style.overflow = 'hidden';
    }
  }

  function errorBox(def, e) {
    var d = document.createElement('div');
    d.className = 'result-card';
    d.innerHTML = '<h3>اللعبة مش شغالة</h3><p>في مشكلة في تحميل «' + def.nameAr + '»</p>';
    return d;
  }

  function close() {
    if (botState && botState.timer) clearTimeout(botState.timer);
    botState = null;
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
  var ICONS = {
    ttt: '<path d="M4 4l6 6M10 4l-6 6"/><circle cx="17.5" cy="17" r="3.6"/>',
    c4: '<circle cx="5" cy="12" r="2.4"/><circle cx="10.3" cy="12" r="2.4"/><circle cx="15.6" cy="12" r="2.4"/><circle cx="20" cy="12" r="2.4"/>',
    rps: '✊',
    dots: '<path d="M4 4h.01M12 4h.01M20 4h.01M4 12h.01M12 12h.01M20 12h.01M4 20h.01M12 20h.01M20 20h.01" stroke-width="3.4"/><path d="M4 12h8v8" stroke-width="1.4" opacity=".7"/>',
    seabattle: '<path d="M3 16.5h18l-3.2 4H6.2z"/><path d="M12 16.5V6.5l6 3.5-6 2.2"/>',
    thisorthat: '<path d="M4 9h12l-3.2-3.2M20 15H8l3.2 3.2"/>',
    wouldyourather: '<path d="M12 3.5v17M5 7h14"/><path d="M5 7l-2.6 5.2a2.9 2.9 0 005.2 0z"/><path d="M19 7l-2.6 5.2a2.9 2.9 0 005.2 0z"/>',
    twotruths: '<path d="M3.5 7h17v5.5a6.5 6.5 0 01-6.5 6.5h-4A6.5 6.5 0 013.5 12.5z"/><circle cx="9" cy="11.5" r="1"/><circle cx="15" cy="11.5" r="1"/>',
    twentyquestions: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.6a2.5 2.5 0 113.3 2.4c-.8.3-1.4 1.1-1.4 2v.4"/><circle cx="11.6" cy="17.2" r=".9" fill="currentColor" stroke="none"/>',
    emojistory: '<path d="M4 5.5A2.5 2.5 0 016.5 3H20v15.5H6.5A2.5 2.5 0 004 21z"/><path d="M8.5 8h7.5M8.5 12h7.5"/>',
    pulse: '<path d="M2 12h3.5l2-6 3.2 12 2.4-8 1.9 4H22"/>',
    pour: '<path d="M12 3s6 6.3 6 10.2A6 6 0 016 13.2C6 9.3 12 3 12 3z"/>',
    'dont-spill': '<path d="M6.5 6h11l-1.8 13H8.3z" transform="rotate(-12 12 12)"/><path d="M9 10h6"/>',
    'quick-draw': '<path d="M13 2.5L4.5 14H11l-1 7.5L19.5 10H13z"/>',
    'stop-clock': '<circle cx="12" cy="13" r="8"/><path d="M12 9v4.2l3 1.8M9.5 2.5h5"/>',
    'stop-on-time': '<circle cx="12" cy="12" r="9"/><path d="M8 12.2l2.8 2.8L16.5 9"/>',
    halves: '<circle cx="12" cy="12" r="9"/><path d="M12 3v18" stroke-dasharray="2 3"/>',
    'cut-choose': '<path d="M4 19.5h16"/><path d="M4.5 15.5c2.2 0 2.2-2 4.4-2s2.2 2 4.4 2 2.2-2 4.4-2 2 1.4 2 1.4V19.5h-15z"/><path d="M12 3.5v6"/>',
    'dodge-line': '<path d="M3 8.5h18M3 15.5h18"/><path d="M14 4.5l-3.5 6 3 2.5-2 6.5"/>',
    'flash-pattern': '<rect x="3" y="3" width="6.5" height="6.5" rx="1.6"/><rect x="14.5" y="3" width="6.5" height="6.5" rx="1.6"/><rect x="8.8" y="14.5" width="6.5" height="6.5" rx="1.6" fill="currentColor" stroke="none"/>',
    'bounce-shot': '<circle cx="5.5" cy="17" r="2.6"/><path d="M7.5 15.2l6.5-8 5 4.6"/><ellipse cx="18.5" cy="19.5" rx="3.2" ry="1.3"/>',
    'find-pairs': '<rect x="3" y="6" width="8" height="12" rx="2"/><rect x="13" y="6" width="8" height="12" rx="2"/>',
    'number-hunt': '<path d="M8 4l-2 16M18 4l-2 16M4.5 9.5h15M3.8 14.5h15"/>'
  };
  var HELP = {
    ttt: 'لعبة دور: كل واحد بيحط علامته (انت X وهو O). اللي يعمل تلاتة على خط واحد أفقي أو رأسي أو مائل يكسب الجولة. لو مليتوا التسع خانات ومفيش خط، الجولة تعادل.',
    c4: 'لعبة دور: بتنزّل قرص في أي عمود، والقرص بينزل لآخر خانة فاضية. اللي يوصّل أربعة أقراص على خط واحد (أفقي أو رأسي أو مائل) يكسب. لو الشبكة اتملت ومحدش وصّل، تعادل.',
    rps: 'كل واحد بيختار حجر أو ورقة أو مقص من غير ما يشوف اختيار التاني، وبعدها بيتكشفوا. الحجر بيكسر المقص، المقص بيقطع الورقة، الورقة بتغلّف الحجر. الجولة بتتكرر لحد ما واحد يوصل ٣ جولات.',
    dots: 'لعبة دور: كل واحد بيرسم خط واحد بين نقطتين. اللي يقفل الضلع الأخير في مربع، المربع بيبقى بتاعه ويلعب تاني على طول. لما الـ١٦ مربع يتقفلوا، اللي عنده مربعات أكتر يكسب.',
    seabattle: 'كل واحد بيرتّب أسطوله (٤ سفن بأطوال ٤ و٣ و٣ و٢) على شبكة ٧×٧. بعدها بتضربوا بالتبادل على خانات الخصم. اللي يغرّق أسطول التاني الأول يكسب.',
    pulse: 'خط بيتحرك يمين وشمال، وفيه منطقة خضراء. دوس بالظبط لما الخط يبقى جوه المنطقة الخضراء — كل ضربة صح بتزيد النتيجة والخط بيبقى أسرع. عندك ٢٠ ثانية، واللي يجيب ضربات أكتر يكسب.',
    pour: 'اضغط باستمرار على الزرار والميّة بتعلى في الكوباية. سيب الزرار عند الخط بالظبط. عندك ٣ محاولات، ومجموع الأخطاء هو نتيجتك — الأقل يكسب.',
    'dont-spill': 'بتصبّوا بالتبادل: كل واحد بيصب شوية والميّة بتزيد. اللي يفوّت الكوباية (يسيل) أو يفضل ناقص كتير بيخسر. الفرق بين اللي صبّيته والهدف هو نتيجتك — الأقل يكسب.',
    'quick-draw': 'الشاشة بتبقى حمرا… استنى. أول ما تبقى خضرا دوس بأسرع ما يمكن. لو دست بدري بتاخد جزاء. ٣ محاولات، وبناخد متوسط سرعتك بالمللي — الأسرع يكسب.',
    'stop-clock': 'الساعة مخفية عنك تمامًا. شغّلها في دماغك ودوس لما تحس إن ١٠ ثواني عدّوا. الفرق بين وقتك و١٠ ثواني هو نتيجتك — الأقرب يكسب.',
    'stop-on-time': 'الساعة ظاهرة قدامك وبتعد. دوس بالظبط على الوقت المطلوب. الفرق بين اللي وقفت عنده والهدف هو نتيجتك — الأقرب يكسب.',
    halves: 'شكل قدامك وخط تقدر تسحبه. حرّك الخط لحد ما الشكل يتقسم لنصين متساويين في المساحة بالظبط. نسبة الفرق بين النصين هي نتيجتك — الأقل يكسب.',
    'cut-choose': 'واحد بيقطع القطعة والتاني بيختار نصّه. اللي بيقطع بيحاول يعدّل القطعين، واللي بيختار بياخد الأكبر. بتتلعب كذا جولة والنقط بتتجمع — الأعلى يكسب.',
    'dodge-line': 'بتجري في حارات وبتغيّر حارتك بسرعة عشان تتجنّب البلوكات اللي جاية. كل ما تعيش أطول، النتيجة أعلى. اللي يفضل عايش أطول يكسب.',
    'flash-pattern': 'أنماط من الخلايا بتنوّر بترتيب معيّن، وانت بتعيد نفس الترتيب. كل ما تعدّي مستوى الترتيب بيطول. اللي يوصل لمستوى أعلى يكسب.',
    'bounce-shot': 'اضرب الكورة عشان ترتد وتدخل الحفرة. كل ما تحتاج ضربات أقل، نتيجتك أحسن — الأقل يكسب.',
    'find-pairs': 'كروت مقلوبة: اقلب كرتين في كل دور. لو الاتنين متطابقين بيفضلوا مكشوفين. خلّص كل الأزواج بأسرع وقت ممكن — الأسرع يكسب.',
    'number-hunt': 'أرقام مبعترة على الشاشة. دوس عليها بالترتيب من ١ لحد آخر رقم بأسرع ما يمكن. اللي يخلص الأول (أو الوقت بتاعه أقل) يكسب.',
    thisorthat: 'أسئلة سريعة «ده ولا ده» — كل واحد بيختار من غير ما يشوف اختيار التاني. في الآخر بتشوفوا كام سؤال اخترتوا فيه نفس الحاجة.',
    wouldyourather: 'مواقف غريبة وكل واحد بيختار تفضيله. بعد كل سؤال بتشوفوا لو اخترتوا نفس الحاجة، وفي الآخر نسبة التوافق بينكم.',
    twotruths: 'كل واحد بيكتب ٣ حاجات عن نفسه: اتنين صح وواحدة كذبة. الطرف التاني بيحاول يخمّن الكذبة. اللي يكتشف كذب التاني أكتر يكسب.',
    twentyquestions: 'واحد بيفكر في حاجة والتاني بيسأل أسئلة عشان يخمّنها. اللي يخمّن في أسئلة أقل يكسب — أو اللي يوصل للإجابة الأول.',
    emojistory: 'بتكتبوا قصة سوا بالتبادل: كل واحد بيضيف إيموجي واحد في كل دور. مفيش فايز وخاسر — دي لعبة كلام وهزار.'
  };

  var PALETTE = ['#8b5cff', '#22d3ee', '#34d399', '#ffc44d', '#ff5d6c', '#4f7cff', '#f472b6', '#a3e635'];
  var KIND_AR = { turn: 'سوا', talk: 'كلام', score: 'فردية', race: 'فردية' };

  function iconFor(id) {
    var ic = ICONS[id] || '<circle cx="12" cy="12" r="8"/><path d="M9 12h6"/>';
    if (ic.charAt(0) !== '<') return '<span class="ico-emoji">' + ic + '</span>';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + ic + '</svg>';
  }

  function buildNav(el) {
    navEl = el;
    el.innerHTML = '';
    games.forEach(function (def, i) {
      var b = document.createElement('button');
      b.className = 'game-row';
      b.dataset.game = def.id;
      b.setAttribute('role', 'listitem');
      b.style.setProperty('--c', PALETTE[i % PALETTE.length]);
      b.innerHTML = '<span class="game-ico">' + iconFor(def.id) + '</span>' +
                    '<span class="game-name">' + def.nameAr + '</span>' +
                    '<span class="game-kind">' + (KIND_AR[def.kind] || 'لعبة') + '</span>' +
                    '<span class="game-help" role="button" aria-label="شرح اللعبة">؟</span>';
      b.querySelector('.game-help').onclick = function (ev) {
        ev.stopPropagation();
        if (window.App) App.showHelp(def.id);
      };
      b.onclick = function () {
        var botOn = window.App && App.isBot && App.isBot();
        if (!Net.connected && !botOn) { if (window.Chat) Chat.toast('مستني الطرف التاني يدخل الأول، أو العب مع بوت'); return; }
        if (window.App) App.openGame(def.id);
      };
      el.appendChild(b);
    });
    var cnt = document.getElementById('games-count');
    if (cnt) cnt.textContent = games.length;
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

  function helpFor(id) {
    return HELP[id] || 'لعبة بين اتنين. افتحها واتفقوا مع بعض على طريقة اللعب.';
  }

  function initUI(opts) { containerEl = opts.body; statusEl = opts.status; titleEl = opts.title; }
  function list() { return games.slice(); }
  function current() { return active ? active.def.id : null; }
  function hasState() { return !!active; }

  return {
    loadAll: loadAll, initUI: initUI, helpFor: helpFor, openBot: openBot, fitScale: fitScale, buildNav: buildNav, open: open, close: close,
    receive: receive, markChip: markChip, disableChip: disableChip, list: list,
    current: current, hasState: hasState, reopen: reopen
  };
})();
