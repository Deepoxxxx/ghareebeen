/* ============================================================
   HD GAME · wouldyourather — "تفضّل إيه؟"
   Two players face a dilemma, pick a side, compare, and can
   react to each other's choice. 7 rounds, agreement score.
   ============================================================ */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;

  var CSS = [
    '.hdy{--txt:#eef2ff;--mut:#98a2ba;--card:#1b2436;--card2:#26324a;--line:#39465f;--acc:#5b8cff;--pink:#ff5c8a;--ok:#3ddc97;--bad:#ff8a8a;',
    'font-family:"Cairo","Tajawal","Noto Kufi Arabic","Segoe UI",Tahoma,system-ui,-apple-system,sans-serif;',
    'color:var(--txt);direction:rtl;width:100%;max-width:440px;margin:0 auto;box-sizing:border-box;position:relative;',
    'background:radial-gradient(120% 55% at 50% 0%,rgba(91,140,255,.22),transparent 62%),linear-gradient(180deg,#101623,#0a0c13 70%);',
    'border:1px solid #1e2536;border-radius:22px;padding:14px 13px 16px;display:flex;flex-direction:column;gap:11px;min-height:520px;',
    'overflow:hidden;-webkit-tap-highlight-color:transparent}',
    '.hdy *{box-sizing:border-box}',
    '.hdy :where(button){font-family:inherit;color:inherit;cursor:pointer;border:0;background:none;padding:0}',
    '.hdy-top{display:flex;align-items:center;justify-content:space-between;gap:8px}',
    '.hdy-step{font-size:12px;color:var(--mut);background:#141a27;border:1px solid var(--line);border-radius:99px;padding:4px 10px}',
    '.hdy-pct{font-size:12px;font-weight:800;color:#bfe0ff;background:rgba(91,140,255,.14);border:1px solid rgba(91,140,255,.4);border-radius:99px;padding:4px 10px}',
    '.hdy-head{text-align:center;font-size:13px;color:#a9b6d4;font-weight:700;letter-spacing:.3px}',
    '.hdy-opts{display:flex;flex-direction:column;gap:9px;margin-bottom:auto}',
    '.hdy-opt{position:relative;display:flex;gap:11px;align-items:flex-start;width:100%;padding:15px 14px;min-height:94px;',
    'background:linear-gradient(160deg,var(--card2),var(--card));border:1.5px solid var(--line);border-radius:17px;text-align:right;',
    'transition:transform .12s,border-color .2s,box-shadow .2s}',
    '.hdy-opt:active{transform:scale(.985)}',
    '.hdy-opt.me{border-color:var(--acc);box-shadow:0 0 0 3px rgba(91,140,255,.16)}',
    '.hdy-opt.them{border-color:rgba(255,92,138,.5)}',
    '.hdy-opt.both{border-color:var(--ok);box-shadow:0 0 0 3px rgba(61,220,151,.14)}',
    '.hdy-badge{flex:0 0 26px;height:26px;border-radius:9px;display:grid;place-items:center;font-size:13px;font-weight:900;',
    'background:#232c40;color:#9fb0d0;margin-top:2px}',
    '.hdy-opt.me .hdy-badge{background:rgba(91,140,255,.25);color:#cfe0ff}',
    '.hdy-opt.them .hdy-badge{background:rgba(255,92,138,.2);color:#ffc2d3}',
    '.hdy-opt.both .hdy-badge{background:rgba(61,220,151,.2);color:#b6f2d6}',
    '.hdy-txt{flex:1;font-size:15px;font-weight:600;line-height:1.45}',
    '.hdy-marks{display:flex;flex-direction:column;gap:4px;align-items:flex-end}',
    '.hdy-mark{font-style:normal;font-size:10.5px;font-weight:800;padding:2px 7px;border-radius:99px;white-space:nowrap}',
    '.hdy-mark.me{background:rgba(91,140,255,.22);color:#cfe0ff;border:1px solid rgba(91,140,255,.45)}',
    '.hdy-mark.them{background:rgba(255,92,138,.16);color:#ffc2d3;border:1px solid rgba(255,92,138,.4)}',
    '.hdy-status{min-height:34px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:13px;',
    'color:var(--mut);border-radius:13px;padding:7px 10px;background:#10151f;border:1px dashed #232c40;line-height:1.4}',
    '.hdy-status.ok{color:#a9f0cd;background:rgba(61,220,151,.08);border:1px solid rgba(61,220,151,.32)}',
    '.hdy-status.bad{color:#ffc9c9;background:rgba(255,107,107,.08);border:1px solid rgba(255,107,107,.28)}',
    '.hdy-reacts{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}',
    '.hdy-react{width:42px;height:42px;border-radius:13px;background:#151c29;border:1px solid var(--line);font-size:19px;display:grid;place-items:center;transition:transform .1s}',
    '.hdy-react:active{transform:scale(.9)}',
    '.hdy-react.on{border-color:var(--acc);background:rgba(91,140,255,.18)}',
    '.hdy-their-react{text-align:center;font-size:12.5px;color:var(--mut);min-height:18px}',
    '.hdy-their-react b{font-size:16px}',
    '.hdy-next{width:100%;min-height:50px;border-radius:15px;font-size:16px;font-weight:800;color:#0a1020;',
    'background:linear-gradient(135deg,#7fb0ff,#a08bff);box-shadow:0 12px 26px -14px #5b8cff}',
    '.hdy-wait{flex:1;display:flex;align-items:center;justify-content:center;text-align:center;color:var(--mut);font-size:14px;padding:24px}',
    '.hdy-done{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:8px 4px;position:relative}',
    '.hdy-eyebrow{position:absolute;top:6px;left:0;right:0;font-size:11.5px;font-weight:700;letter-spacing:1px;color:#7b86a0}',
    '.hdy-big{font-size:46px;font-weight:900;line-height:1;background:linear-gradient(135deg,#7fb0ff,#c9a4ff);-webkit-background-clip:text;background-clip:text;color:transparent}',
    '.hdy-done h3{margin:0;font-size:20px}',
    '.hdy-done p{margin:0;color:var(--mut);font-size:13.5px;line-height:1.5}',
    '.hdy-again{width:100%;min-height:48px;border-radius:15px;font-weight:800;font-size:15px;color:#e9f0ff;background:#1b2233;border:1px solid var(--line);margin-top:6px}'
  ].join('');

  var CARDS = [
    { a: 'تبقى غني جدًا بس مشهور، ومحدش يعرف شكلك', b: 'تبقى مشهور جدًا ومش معاك فلوس' },
    { a: 'تقدر تطير بس مش تعرف تنزل على الأرض', b: 'تقدر تختفي وقت ما تحب بس مش تتحكم امتى ترجع' },
    { a: 'تعيش سنة كاملة من غير نت', b: 'تعيش سنة كاملة من غير أكل من بره' },
    { a: 'تعرف كل حاجة عن أي حد تقابله', b: 'محدش يعرف عنك حاجة أبدًا' },
    { a: 'ترجع ١٠ سنين لورا بعقلك دلوقتي', b: 'تشوف المستقبل ١٠ سنين قدام' },
    { a: 'تبقى أذكى واحد في الأوضة', b: 'تبقى أسعد واحد في الأوضة' },
    { a: 'مفيش مواصلات خالص لمدة شهر', b: 'مفيش موبايل خالص لمدة شهر' },
    { a: 'تشتغل شغل بتحبه بفلوس قليلة', b: 'شغل مش بتحبه بفلوس كتير' }
  ];
  var ROUNDS = 7;
  var REACTS = ['😂', '😱', '❤️', '🤯', '🔥'];

  function ensureStyle() {
    if (document.getElementById('hd-wyr-css')) return;
    var s = document.createElement('style');
    s.id = 'hd-wyr-css';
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
  function label(pct) {
    if (pct >= 85) return { t: 'نفس الدماغ 🧠', d: 'تقريبًا كل قرار واخدينه سوا. مخيف شوية.' };
    if (pct >= 60) return { t: 'متفقين أكتر من لا 😌', d: 'أغلب المواقف شوفتوها بنفس الطريقة.' };
    if (pct >= 35) return { t: 'كل واحد في اتجاه 🙂', d: 'في توافق، وفي اختلافات كتير. أهو ده الحلو.' };
    return { t: 'مختلفين تمامًا 🌗', d: 'تقريبًا مفيش موقف اتفقتوا عليه. محادثات طويلة جاية!' };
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

    var st = {
      deck: null, round: 0, mine: null, theirs: null, score: 0,
      myReact: null, theirReact: null, phase: 'wait' // wait | pick | reveal | waitNext | done
    };
    var offFns = [];
    var root = el('div', 'hdy');
    container.innerHTML = '';
    container.appendChild(root);

    function snapshot() {
      return { t: 'start', deck: st.deck, round: st.round, score: st.score, mine: st.mine, theirs: st.theirs };
    }
    function begin() {
      st.deck = shuffled(CARDS).slice(0, ROUNDS);
      st.round = 0; st.score = 0; st.mine = null; st.theirs = null;
      st.myReact = null; st.theirReact = null; st.phase = 'pick';
      send(snapshot());
      render();
    }
    function pick(side) {
      if (st.phase !== 'pick' || st.mine) return;
      st.mine = side;
      send({ t: 'pick', round: st.round, side: side });
      settle();
    }
    function settle() {
      if (st.mine && st.theirs) {
        if (st.phase === 'pick') {
          st.phase = 'reveal';
          if (st.mine === st.theirs) st.score++;
        }
      }
      render();
    }
    function react(e) {
      if (st.phase !== 'reveal' || st.myReact) return;
      st.myReact = e;
      send({ t: 'react', round: st.round, e: e });
      render();
    }
    function advance(from) {
      if (from !== st.round) return;
      if (st.round + 1 >= st.deck.length) {
        st.phase = 'done';
        if (isHost) send({ t: 'done', score: st.score });
        setStatus('خلصتوا: توافق ' + pct() + '%');
        render();
        return;
      }
      st.round++; st.mine = null; st.theirs = null; st.myReact = null; st.theirReact = null; st.phase = 'pick';
      if (isHost) send({ t: 'round', round: st.round, score: st.score });
      render();
    }
    function next() {
      var r = st.round;
      send({ t: 'next', round: r });
      if (isHost) advance(r);
      else { st.phase = 'waitNext'; render(); }
    }
    function pct() { return Math.round((st.score / st.deck.length) * 100); }

    function render() {
      root.innerHTML = '';
      if (st.phase === 'wait') { root.appendChild(el('div', 'hdy-wait', 'مستنيين الطرف التاني يدخل اللعبة…')); return; }
      if (st.phase === 'done') return renderDone();

      var card = st.deck[st.round];
      var top = el('div', 'hdy-top');
      top.appendChild(el('div', 'hdy-step', 'سؤال ' + ar(st.round + 1) + ' من ' + ar(st.deck.length)));
      top.appendChild(el('div', 'hdy-pct', 'توافق ' + ar(pct()) + '%'));
      root.appendChild(top);
      root.appendChild(el('div', 'hdy-head', st.phase === 'reveal' ? 'إجاباتكم 👇' : 'تفضّل إيه؟'));

      var opts = el('div', 'hdy-opts');
      ['a', 'b'].forEach(function (side) {
        var mine = st.mine === side, theirs = st.theirs === side;
        var cls = 'hdy-opt';
        if (mine && theirs) cls += ' me them both';
        else if (mine) cls += ' me';
        else if (theirs) cls += ' them';
        var b = el('button', cls);
        b.type = 'button';
        b.setAttribute('data-hd', side);
        b.disabled = st.phase !== 'pick' || !!st.mine;
        b.appendChild(el('span', 'hdy-badge', side === 'a' ? 'أ' : 'ب'));
        b.appendChild(el('span', 'hdy-txt', card[side]));
        var marks = el('span', 'hdy-marks');
        if (mine) marks.appendChild(el('em', 'hdy-mark me', 'انت'));
        if (theirs) marks.appendChild(el('em', 'hdy-mark them', 'هو'));
        b.appendChild(marks);
        b.addEventListener('click', function () { pick(side); });
        opts.appendChild(b);
      });
      root.appendChild(opts);

      var line = el('div', 'hdy-status');
      if (st.phase === 'reveal') {
        if (st.mine === st.theirs) { line.className = 'hdy-status ok'; line.textContent = 'اتفقتوا ✅ نفس الاختيار'; }
        else { line.className = 'hdy-status bad'; line.textContent = 'اختلفتوا ❌'; }
      } else if (st.phase === 'waitNext') {
        line.textContent = 'مستني الطرف التاني يكمّل…';
      } else if (st.mine) {
        line.textContent = 'مستنيين اختياره… 👀';
      } else {
        line.textContent = 'اختار بسرعة، مفيش إجابة غلط';
      }
      root.appendChild(line);

      if (st.phase === 'reveal') {
        var rr = el('div', 'hdy-reacts');
        REACTS.forEach(function (e) {
          var btn = el('button', 'hdy-react' + (st.myReact === e ? ' on' : ''), e);
          btn.type = 'button';
          btn.setAttribute('data-hd', 'react-' + e);
          btn.disabled = !!st.myReact;
          btn.addEventListener('click', function () { react(e); });
          rr.appendChild(btn);
        });
        root.appendChild(rr);
        var theirs = el('div', 'hdy-their-react');
        if (st.theirReact) { theirs.appendChild(document.createTextNode('رد فعله على اختيارك: ')); theirs.appendChild(el('b', null, st.theirReact)); }
        else if (st.myReact) theirs.textContent = 'بعتت رد فعلك…';
        else theirs.textContent = 'بص على اختياره وابعتله رد فعلك';
        root.appendChild(theirs);

        var nx = el('button', 'hdy-next', st.round + 1 >= st.deck.length ? 'شوف النتيجة' : 'السؤال اللي بعده');
        nx.type = 'button';
        nx.setAttribute('data-hd', 'next');
        nx.addEventListener('click', next);
        root.appendChild(nx);
      }
    }

    function renderDone() {
      var p = pct(), l = label(p);
      var box = el('div', 'hdy-done');
      box.appendChild(el('div', 'hdy-eyebrow', 'خلصتوا اللعبة'));
      box.appendChild(el('div', 'hdy-big', ar(p) + '%'));
      box.appendChild(el('h3', null, l.t));
      box.appendChild(el('p', null, l.d));
      box.appendChild(el('p', null, 'اتفقتوا في ' + ar(st.score) + ' من ' + ar(st.deck.length)));
      var again = el('button', 'hdy-again', isHost ? 'لعبة جديدة 🔁' : 'استنى الطرف التاني يبدأ من جديد');
      again.type = 'button';
      again.setAttribute('data-hd', 'again');
      if (!isHost) again.disabled = true;
      again.addEventListener('click', function () { if (isHost) begin(); });
      box.appendChild(again);
      root.appendChild(box);
    }

    var off = onMsg(function (m) {
      if (!m || typeof m !== 'object' || m.sid === SID) return;   // ignore our own echo
      switch (m.t) {
        case 'hi':
          if (isHost && st.deck) send(snapshot());
          break;
        case 'start':
          if (isHost || !m.deck) return;
          st.deck = m.deck; st.round = m.round || 0; st.score = m.score || 0;
          st.mine = m.mine || null; st.theirs = m.theirs || null;
          st.phase = (st.mine && st.theirs) ? 'reveal' : 'pick';
          render();
          break;
        case 'pick':
          if (m.round !== st.round) return;
          st.theirs = m.side;
          settle();
          break;
        case 'react':
          if (m.round !== st.round) return;
          st.theirReact = m.e;
          render();
          break;
        case 'next':
          if (isHost) advance(m.round);
          break;
        case 'done':
          if (isHost) return;
          st.score = m.score != null ? m.score : st.score;
          st.phase = 'done';
          render();
          break;
        case 'round':
          if (isHost) return;
          st.round = m.round; st.score = m.score || 0;
          st.mine = null; st.theirs = null; st.myReact = null; st.theirReact = null; st.phase = 'pick';
          render();
          break;
      }
    });
    if (typeof off === 'function') offFns.push(off);

    if (isHost) begin();
    else { send({ t: 'hi' }); render(); }
    setStatus('تفضّل إيه؟ — قارنوا اختياراتكم');

    return function cleanup() {
      offFns.forEach(function (fn) { try { fn(); } catch (e) {} });
      offFns.length = 0;
      container.innerHTML = '';
    };
  }

  window.HD_GAMES = window.HD_GAMES || [];
  window.HD_GAMES.push({
    id: 'wouldyourather',
    name: 'Would you rather',
    nameAr: 'تفضّل إيه؟',
    emoji: '🤷',
    kind: 'talk',
    mount: mount
  });
})();
