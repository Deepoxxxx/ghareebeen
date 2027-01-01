/* ============================================================
   HD GAME · thisorthat — "ده ولا ده"
   Two players pick between two options; the app shows whether
   they matched. Host drives round order; both sides converge.
   Contract: window.HD_GAMES.push({ id, name, nameAr, emoji, kind, mount })
   ============================================================ */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;

  var CSS = [
    '.hdt{--txt:#eef2ff;--mut:#98a2ba;--card:#1b2233;--card2:#26314a;--line:#39465f;--acc:#7c5cff;--pink:#ff5c8a;--ok:#3ddc97;--bad:#ff6b6b;',
    'font-family:"Cairo","Tajawal","Noto Kufi Arabic","Segoe UI",Tahoma,system-ui,-apple-system,sans-serif;',
    'color:var(--txt);direction:rtl;width:100%;max-width:440px;margin:0 auto;box-sizing:border-box;position:relative;',
    'background:radial-gradient(120% 55% at 50% 0%,rgba(124,92,255,.20),transparent 62%),linear-gradient(180deg,#111521,#0a0c13 70%);',
    'border:1px solid #1e2536;border-radius:22px;padding:14px 13px 16px;display:flex;flex-direction:column;gap:12px;min-height:520px;',
    'overflow:hidden;-webkit-tap-highlight-color:transparent}',
    '.hdt *{box-sizing:border-box}',
    '.hdt :where(button){font-family:inherit;color:inherit;cursor:pointer;border:0;background:none;padding:0}',
    '.hdt-top{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:22px}',
    '.hdt-dots{display:flex;gap:5px;flex:1}',
    '.hdt-dot{width:100%;max-width:22px;height:5px;border-radius:99px;background:#232c40;transition:background .25s}',
    '.hdt-dot.on{background:linear-gradient(90deg,var(--acc),var(--pink))}',
    '.hdt-dot.cur{background:#4a5573}',
    '.hdt-score{font-size:12px;color:var(--mut);white-space:nowrap;background:#141a27;border:1px solid var(--line);border-radius:99px;padding:4px 9px}',
    '.hdt-q{text-align:center;font-size:15px;font-weight:700;color:#cfd6ea;letter-spacing:.2px;padding-top:2px}',
    '.hdt-cards{display:flex;flex-direction:column;gap:8px;margin-bottom:auto}',
    '.hdt-card{position:relative;display:flex;align-items:center;gap:12px;width:100%;min-height:100px;padding:16px;',
    'background:linear-gradient(160deg,var(--card2),var(--card));border:1.5px solid var(--line);border-radius:18px;',
    'transition:transform .12s,border-color .2s,box-shadow .2s;text-align:right}',
    '.hdt-card:active{transform:scale(.985)}',
    '.hdt-card[disabled]{cursor:default}',
    '.hdt-card.me{border-color:var(--acc);box-shadow:0 0 0 3px rgba(124,92,255,.16),0 10px 24px -14px var(--acc)}',
    '.hdt-card.them{border-color:rgba(255,92,138,.75)}',
    '.hdt-card.both{border-color:var(--ok);box-shadow:0 0 0 3px rgba(61,220,151,.14)}',
    '.hdt-emoji{font-size:38px;line-height:1;filter:drop-shadow(0 6px 12px rgba(0,0,0,.45))}',
    '.hdt-lbl{flex:1;font-size:20px;font-weight:700;line-height:1.25}',
    '.hdt-tags{display:flex;gap:5px;flex-direction:column;align-items:flex-end}',
    '.hdt-tag{font-style:normal;font-size:10.5px;font-weight:700;padding:3px 8px;border-radius:99px;white-space:nowrap}',
    '.hdt-tag.me{background:rgba(124,92,255,.22);color:#c9bbff;border:1px solid rgba(124,92,255,.5)}',
    '.hdt-tag.them{background:rgba(255,92,138,.16);color:#ffb3c9;border:1px solid rgba(255,92,138,.45)}',
    '.hdt-or{align-self:center;font-size:12px;font-weight:800;color:var(--mut);background:#141a27;border:1px solid var(--line);',
    'border-radius:99px;padding:3px 12px;margin:-2px 0}',
    '.hdt-note{min-height:38px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:13.5px;',
    'color:var(--mut);border-radius:14px;padding:8px 10px;background:#10151f;border:1px dashed #232c40;line-height:1.4}',
    '.hdt-note.ok{color:#a9f0cd;background:rgba(61,220,151,.08);border:1px solid rgba(61,220,151,.35)}',
    '.hdt-note.bad{color:#ffc2c2;background:rgba(255,107,107,.08);border:1px solid rgba(255,107,107,.3)}',
    '.hdt-next{width:100%;min-height:50px;border-radius:15px;font-size:16px;font-weight:800;color:#0b0c12;',
    'background:linear-gradient(135deg,#a08bff,#ff86a8);box-shadow:0 12px 26px -14px #7c5cff}',
    '.hdt-next:active{transform:translateY(1px)}',
    '.hdt-wait{flex:1;display:flex;align-items:center;justify-content:center;text-align:center;color:var(--mut);font-size:14px;padding:24px}',
    '.hdt-done{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:10px 4px;position:relative}',
    '.hdt-eyebrow{position:absolute;top:6px;left:0;right:0;font-size:11.5px;font-weight:700;letter-spacing:1px;color:#7b86a0}',
    '.hdt-big{font-size:44px;font-weight:900;line-height:1;background:linear-gradient(135deg,#a08bff,#ff86a8);',
    '-webkit-background-clip:text;background-clip:text;color:transparent}',
    '.hdt-done h3{margin:0;font-size:20px}',
    '.hdt-done p{margin:0;color:var(--mut);font-size:13.5px;line-height:1.5}',
    '.hdt-again{width:100%;min-height:48px;border-radius:15px;font-weight:800;font-size:15px;color:#e9e6ff;',
    'background:#1b2233;border:1px solid var(--line);margin-top:6px}'
  ].join('');

  var PAIRS = [
    { a: { t: 'بحر', e: '🌊' }, b: { t: 'جبل', e: '⛰️' } },
    { a: { t: 'كشري', e: '🍲' }, b: { t: 'بيتزا', e: '🍕' } },
    { a: { t: 'قهوة', e: '☕' }, b: { t: 'شاي', e: '🫖' } },
    { a: { t: 'فيلم في البيت', e: '🎬' }, b: { t: 'سهرة بره', e: '🕺' } },
    { a: { t: 'شتا', e: '❄️' }, b: { t: 'صيف', e: '☀️' } },
    { a: { t: 'قطة', e: '🐱' }, b: { t: 'كلب', e: '🐶' } },
    { a: { t: 'تسافر', e: '✈️' }, b: { t: 'تريّح في البيت', e: '🛋️' } },
    { a: { t: 'حلو', e: '🍰' }, b: { t: 'مالح', e: '🧂' } },
    { a: { t: 'صوت عالي', e: '🔊' }, b: { t: 'هدوء', e: '🤫' } },
    { a: { t: 'مدينة', e: '🏙️' }, b: { t: 'ريف', e: '🌾' } },
    { a: { t: 'مكرونة', e: '🍝' }, b: { t: 'شاورما', e: '🌯' } },
    { a: { t: 'شاي بلبن', e: '🥛' }, b: { t: 'قهوة سادة', e: '🫖' } }
  ];
  var ROUNDS = 8;

  function ensureStyle() {
    if (document.getElementById('hd-thisorthat-css')) return;
    var s = document.createElement('style');
    s.id = 'hd-thisorthat-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function ar(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.charAt(+d); });
  }
  function shuffled(arr) {
    var a = arr.slice(), i, j, t;
    for (i = a.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function rating(score, total) {
    var r = total ? score / total : 0;
    if (r >= 0.85) return { t: 'توأم أرواح 😍', d: 'انتو حرفيًا نفس الشخص. مفيش اختلاف.' };
    if (r >= 0.6) return { t: 'متفقين جدًا 😄', d: 'اتفقتوا في معظم الحاجات. الجو بينكم ماشي.' };
    if (r >= 0.35) return { t: 'نص نص 🙂', d: 'في حاجات اتفقتوا عليها وحاجات لأ. طبيعي.' };
    return { t: 'عالمين مختلفين 😅', d: 'تقريبًا مفيش حاجة اتفقتوا عليها. مثير للاهتمام!' };
  }

  function mount(container, api) {
    ensureStyle();
    api = api || {};
    var isHost = !!api.isHost;
    var SID = 'g' + Math.random().toString(36).slice(2, 9);
    var rawSend = typeof api.send === 'function' ? api.send : function () {};
    var send = function (o) { if (o && typeof o === 'object') { try { o.sid = SID; } catch (e) {} } rawSend(o); };
    var onMsg = typeof api.onMessage === 'function' ? api.onMessage : function () { return function () {}; };
    var setStatus = typeof api.setStatus === 'function' ? api.setStatus : function () {};

    var state = {
      deck: null,        // [{a,b}] set by host
      round: 0,
      mine: null,        // 'a' | 'b' | null
      theirs: null,
      score: 0,
      phase: 'wait',     // wait | pick | reveal | done
      themHere: false
    };
    var cleanups = [];
    var root = el('div', 'hdt');
    container.innerHTML = '';
    container.appendChild(root);

    function snapshot() {
      return { t: 'start', deck: state.deck, round: state.round, score: state.score, mine: state.mine, theirs: state.theirs };
    }
    function startDeck() {
      state.deck = shuffled(PAIRS).slice(0, ROUNDS);
      state.round = 0; state.score = 0; state.mine = null; state.theirs = null;
      state.phase = 'pick';
      send(snapshot());
      render();
    }

    function pick(side) {
      if (state.phase !== 'pick' || state.mine) return;
      state.mine = side;
      send({ t: 'pick', round: state.round, side: side });
      settle();
    }

    function settle() {
      if (state.mine && state.theirs) {
        if (state.phase === 'pick') {
          state.phase = 'reveal';
          if (state.mine === state.theirs) state.score++;
          setStatus('توافق ' + state.score + '/' + state.deck.length);
        }
      } else {
        state.phase = 'pick';
      }
      render();
    }

    function advance(fromRound) {
      if (fromRound !== state.round) return;
      if (state.round + 1 >= state.deck.length) {
        state.phase = 'done';
        if (isHost) send({ t: 'done', score: state.score });
        setStatus('خلصتوا: توافق ' + state.score + '/' + state.deck.length);
        render();
        return;
      }
      state.round++;
      state.mine = null; state.theirs = null; state.phase = 'pick';
      if (isHost) send({ t: 'round', round: state.round, score: state.score });
      render();
    }

    function onNext() {
      var r = state.round;
      send({ t: 'next', round: r });
      if (isHost) advance(r);
      else { state.phase = 'waitNext'; render(); }
    }

    /* ---------- render ---------- */
    function render() {
      root.innerHTML = '';
      if (state.phase === 'wait') {
        root.appendChild(el('div', 'hdt-wait', 'مستنيين الطرف التاني يدخل اللعبة…'));
        return;
      }
      if (state.phase === 'done') return renderDone();

      var pair = state.deck[state.round];

      var top = el('div', 'hdt-top');
      var dots = el('div', 'hdt-dots');
      for (var i = 0; i < state.deck.length; i++) {
        dots.appendChild(el('i', 'hdt-dot' + (i < state.round ? ' on' : '') + (i === state.round ? ' cur' : '')));
      }
      top.appendChild(dots);
      top.appendChild(el('div', 'hdt-score', 'توافق ' + ar(state.score) + '/' + ar(state.deck.length)));
      root.appendChild(top);

      root.appendChild(el('div', 'hdt-q', state.phase === 'reveal' ? 'النتيجة 👀' : 'ده ولا ده؟ اختار بسرعة'));

      var cards = el('div', 'hdt-cards');
      ['a', 'b'].forEach(function (side, idx) {
        var opt = pair[side];
        var mine = state.mine === side, theirs = state.theirs === side;
        var cls = 'hdt-card';
        if (mine && theirs) cls += ' me them both';
        else if (mine) cls += ' me';
        else if (theirs) cls += ' them';
        var b = el('button', cls);
        b.type = 'button';
        b.setAttribute('data-hd', side);
        b.disabled = state.phase !== 'pick' || !!state.mine;
        b.appendChild(el('span', 'hdt-emoji', opt.e));
        b.appendChild(el('span', 'hdt-lbl', opt.t));
        var tags = el('span', 'hdt-tags');
        if (mine) tags.appendChild(el('em', 'hdt-tag me', 'انت'));
        if (theirs) tags.appendChild(el('em', 'hdt-tag them', 'هو'));
        b.appendChild(tags);
        b.addEventListener('click', function () { pick(side); });
        cards.appendChild(b);
        if (idx === 0) cards.appendChild(el('div', 'hdt-or', 'ولا'));
      });
      root.appendChild(cards);

      var note = el('div', 'hdt-note');
      if (state.phase === 'reveal') {
        if (state.mine === state.theirs) { note.className = 'hdt-note ok'; note.textContent = 'اتفقتوا ✅ نفس الاختيار'; }
        else { note.className = 'hdt-note bad'; note.textContent = 'اختلفتوا ❌ انت: ' + pair[state.mine].t + ' — هو: ' + pair[state.theirs].t; }
      } else if (state.phase === 'waitNext') {
        note.textContent = 'مستني الطرف التاني يكمّل…';
      } else if (state.mine) {
        note.textContent = 'مستنيين اختياره… 👀';
      } else {
        note.textContent = 'اختار من غير تفكير كتير، أول حاجة في دماغك';
      }
      root.appendChild(note);

      if (state.phase === 'reveal') {
        var nx = el('button', 'hdt-next', state.round + 1 >= state.deck.length ? 'شوف النتيجة' : 'التالي');
        nx.type = 'button';
        nx.setAttribute('data-hd', 'next');
        nx.addEventListener('click', onNext);
        root.appendChild(nx);
      }
    }

    function renderDone() {
      var r = rating(state.score, state.deck.length);
      var box = el('div', 'hdt-done');
      box.appendChild(el('div', 'hdt-eyebrow', 'خلصتوا اللعبة'));
      box.appendChild(el('div', 'hdt-big', ar(state.score) + '/' + ar(state.deck.length)));
      box.appendChild(el('h3', null, r.t));
      box.appendChild(el('p', null, r.d));
      var again = el('button', 'hdt-again', isHost ? 'لعبة جديدة 🔁' : 'استنى الطرف التاني يبدأ من جديد');
      again.type = 'button';
      again.setAttribute('data-hd', 'again');
      if (!isHost) again.disabled = true;
      again.addEventListener('click', function () { if (isHost) startDeck(); });
      box.appendChild(again);
      root.appendChild(box);
      setStatus('توافق ' + state.score + '/' + state.deck.length + ' — ' + r.t);
    }

    /* ---------- wire ---------- */
    var off = onMsg(function (m) {
      if (!m || typeof m !== 'object' || m.sid === SID) return;   // ignore our own echo
      switch (m.t) {
        case 'hi':
          if (isHost) { state.themHere = true; if (state.deck) send(snapshot()); }
          break;
        case 'start':
          if (isHost || !m.deck) return;
          state.deck = m.deck; state.round = m.round || 0; state.score = m.score || 0;
          state.mine = m.mine || null; state.theirs = m.theirs || null;
          state.phase = (state.mine && state.theirs) ? 'reveal' : 'pick';
          render();
          break;
        case 'pick':
          if (m.round !== state.round) return;
          state.theirs = m.side;
          settle();
          break;
        case 'next':
          if (isHost) advance(m.round);
          break;
        case 'done':
          if (isHost) return;
          state.score = m.score != null ? m.score : state.score;
          state.phase = 'done';
          render();
          break;
        case 'round':
          if (isHost) return;
          state.round = m.round; state.score = m.score || 0;
          state.mine = null; state.theirs = null; state.phase = 'pick';
          render();
          break;
      }
    });
    if (typeof off === 'function') cleanups.push(off);

    if (isHost) startDeck();
    else { send({ t: 'hi' }); render(); }

    setStatus('ده ولا ده — اختاروا واتفقوا');

    return function cleanup() {
      cleanups.forEach(function (fn) { try { fn(); } catch (e) {} });
      cleanups.length = 0;
      container.innerHTML = '';
    };
  }

  window.HD_GAMES = window.HD_GAMES || [];
  window.HD_GAMES.push({
    id: 'thisorthat',
    name: 'This or that',
    nameAr: 'ده ولا ده',
    emoji: '🤔',
    kind: 'talk',
    mount: mount
  });
})();
