/* ============================================================
   HD GAME · twentyquestions — "٢٠ سؤال"
   One player thinks of something, the other asks up to 20
   yes/no questions, then guesses. Guesser wins on a correct
   final guess; thinker wins if the 20 run out.
   ============================================================ */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;

  var CSS = [
    '.hd20{--txt:#eaf1ff;--mut:#93a0bb;--card:#151c2a;--card2:#1d2637;--line:#27334a;--acc:#39d0c8;--acc2:#5b8cff;--ok:#3ddc97;--bad:#ff7b7b;--warn:#ffc46b;',
    'font-family:"Cairo","Tajawal","Noto Kufi Arabic","Segoe UI",Tahoma,system-ui,-apple-system,sans-serif;',
    'color:var(--txt);direction:rtl;width:100%;max-width:440px;margin:0 auto;box-sizing:border-box;position:relative;',
    'background:radial-gradient(120% 55% at 50% 0%,rgba(57,208,200,.18),transparent 62%),linear-gradient(180deg,#0f1622,#090c12 70%);',
    'border:1px solid #1d2637;border-radius:22px;padding:13px 12px 14px;display:flex;flex-direction:column;gap:10px;min-height:540px;',
    'overflow:hidden;-webkit-tap-highlight-color:transparent}',
    '.hd20 *{box-sizing:border-box}',
    '.hd20 :where(button){font-family:inherit;color:inherit;cursor:pointer;border:0;background:none;padding:0}',
    '.hd20 input{font-family:inherit}',
    '.hd20-head{display:flex;align-items:center;justify-content:space-between;gap:8px}',
    '.hd20-title{font-size:15.5px;font-weight:800}',
    '.hd20-count{font-size:11.5px;font-weight:800;color:#a9f0ea;background:rgba(57,208,200,.13);border:1px solid rgba(57,208,200,.4);border-radius:99px;padding:4px 10px}',
    '.hd20-role{font-size:11.5px;color:var(--mut)}',
    '.hd20-log{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:7px;padding:2px 2px 6px;min-height:170px;max-height:330px;scrollbar-width:thin}',
    '.hd20-bub{max-width:88%;padding:9px 12px;border-radius:14px;font-size:13.5px;line-height:1.45;animation:hd20in .18s ease-out}',
    '@keyframes hd20in{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}',
    '.hd20-bub.q{align-self:flex-start;background:linear-gradient(160deg,#22304a,#1a2434);border:1px solid #2b3a55;border-top-right-radius:5px}',
    '.hd20-bub.a{align-self:flex-end;font-weight:800;border-top-left-radius:5px;min-width:64px;text-align:center}',
    '.hd20-bub.a.yes{background:rgba(61,220,151,.14);border:1px solid rgba(61,220,151,.4);color:#a9f0cd}',
    '.hd20-bub.a.no{background:rgba(255,123,123,.12);border:1px solid rgba(255,123,123,.35);color:#ffc2c2}',
    '.hd20-bub.a.maybe{background:rgba(255,196,107,.12);border:1px solid rgba(255,196,107,.35);color:#ffe0ad}',
    '.hd20-bub.guess{align-self:flex-start;background:rgba(91,140,255,.14);border:1px solid rgba(91,140,255,.45);font-weight:700}',
    '.hd20-bub .qnum{font-size:10.5px;color:var(--mut);margin-inline-end:5px;font-weight:800}',
    '.hd20-ask{display:flex;flex-direction:column;gap:8px}',
    '.hd20-cur{background:linear-gradient(160deg,#1f2c42,#18202e);border:1px solid #2b3a55;border-radius:15px;padding:12px}',
    '.hd20-cur .lbl{font-size:11px;color:var(--mut);font-weight:800;margin-bottom:5px}',
    '.hd20-cur .q{font-size:15px;font-weight:700;line-height:1.45}',
    '.hd20-answers{display:flex;gap:7px;margin-top:10px}',
    '.hd20-answers button{flex:1;min-height:46px;border-radius:12px;font-size:14px;font-weight:800;background:#1b2536;border:1px solid var(--line)}',
    '.hd20-answers .yes{color:#a9f0cd;border-color:rgba(61,220,151,.4);background:rgba(61,220,151,.1)}',
    '.hd20-answers .no{color:#ffc2c2;border-color:rgba(255,123,123,.35);background:rgba(255,123,123,.09)}',
    '.hd20-answers .maybe{color:#ffe0ad;border-color:rgba(255,196,107,.35);background:rgba(255,196,107,.09)}',
    '.hd20-chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none}',
    '.hd20-chips::-webkit-scrollbar{display:none}',
    '.hd20-chip{flex:0 0 auto;font-size:12.5px;padding:8px 12px;border-radius:99px;background:#161f2d;border:1px solid var(--line);color:#c2cee6;white-space:nowrap}',
    '.hd20-chip.on{background:rgba(57,208,200,.16);border-color:rgba(57,208,200,.5);color:#a9f0ea}',
    '.hd20-bar{display:flex;gap:7px;align-items:center}',
    '.hd20-input{flex:1;min-width:0;background:#131a26;border:1px solid var(--line);border-radius:13px;padding:12px 13px;color:var(--txt);font-size:14px;outline:none;direction:rtl}',
    '.hd20-input::placeholder{color:#68758d}',
    '.hd20-send{flex:0 0 48px;height:48px;border-radius:13px;display:grid;place-items:center;font-size:19px;color:#08120f;',
    'background:linear-gradient(135deg,#5ee0d4,#5b8cff);font-weight:900}',
    '.hd20-send[disabled]{opacity:.4}',
    '.hd20-ghost{width:100%;min-height:44px;border-radius:13px;font-size:13px;font-weight:700;color:#c8d4ea;background:#161f2d;border:1px solid var(--line)}',
    '.hd20-setup{display:flex;flex-direction:column;gap:10px;flex:1;justify-content:center}',
    '.hd20-hint{font-size:12.5px;color:var(--mut);line-height:1.5;text-align:center}',
    '.hd20-grid{display:flex;flex-wrap:wrap;gap:7px}',
    '.hd20-pick{font-size:13.5px;padding:10px 13px;border-radius:12px;background:#161f2d;border:1px solid var(--line);color:#d3dcee}',
    '.hd20-pick.on{background:rgba(57,208,200,.16);border-color:rgba(57,208,200,.55);color:#a9f0ea;font-weight:800}',
    '.hd20-primary{width:100%;min-height:50px;border-radius:14px;font-size:15.5px;font-weight:800;color:#07110f;',
    'background:linear-gradient(135deg,#5ee0d4,#5b8cff);box-shadow:0 12px 26px -14px #39d0c8}',
    '.hd20-primary[disabled]{opacity:.45;box-shadow:none}',
    '.hd20-wait{flex:1;display:flex;flex-direction:column;gap:10px;align-items:center;justify-content:center;text-align:center;color:var(--mut);font-size:13.5px;padding:20px 12px}',
    '.hd20-dots{display:flex;gap:6px}',
    '.hd20-dots i{width:8px;height:8px;border-radius:99px;background:var(--acc);animation:hd20b 1s infinite}',
    '.hd20-dots i:nth-child(2){animation-delay:.15s}.hd20-dots i:nth-child(3){animation-delay:.3s}',
    '@keyframes hd20b{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-4px)}}',
    '.hd20-result{border-radius:15px;padding:14px;text-align:center}',
    '.hd20-result.win{background:rgba(61,220,151,.12);border:1px solid rgba(61,220,151,.4)}',
    '.hd20-result.lose{background:rgba(255,123,123,.1);border:1px solid rgba(255,123,123,.35)}',
    '.hd20-result h3{margin:0 0 6px;font-size:18px}',
    '.hd20-result p{margin:0;font-size:13.5px;color:var(--mut);line-height:1.5}',
    '.hd20-result b{color:#eaf1ff;font-size:16px}'
  ].join('');

  var CATS = [
    { id: 'animal', label: '🐾 حيوان', items: ['فيل', 'قطة', 'عصفور', 'تمساح', 'جمل', 'دولفين', 'نملة'] },
    { id: 'food', label: '🍽️ أكل', items: ['كنافة', 'ملوخية', 'بيتزا', 'مانجا', 'شيبسي', 'فول', 'كشري'] },
    { id: 'place', label: '🗺️ مكان', items: ['الأهرامات', 'البحر', 'مدرسة', 'مستشفى', 'مطار', 'الأسكندرية', 'سوبر ماركت'] },
    { id: 'thing', label: '🎒 حاجة', items: ['موبايل', 'مفتاح', 'نظارة', 'مشط', 'شاحن', 'جزمة', 'ساعة'] },
    { id: 'star', label: '⭐ مشهور', items: ['محمد صلاح', 'أحمد حلمي', 'إيلون ماسك', 'رونالدو', 'عمرو دياب', 'ميسي'] }
  ];
  var QUICK = ['هل هو حي؟', 'هل بيتاكل؟', 'هل بنستخدمه كل يوم؟', 'هل هو مكان؟', 'هل هو كبير؟', 'هل هو في البيت؟', 'هل هو إنسان؟', 'هل هو مشهور؟', 'هل بيلبس؟', 'هل هو غالي؟'];
  var MAXQ = 20;
  var ANSWERS = { yes: 'أيوه', no: 'لأ', maybe: 'يمكن' };

  function ensureStyle() {
    if (document.getElementById('hd-20q-css')) return;
    var s = document.createElement('style');
    s.id = 'hd-20q-css';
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

  function mount(container, api) {
    ensureStyle();
    api = api || {};
    var isHost = !!api.isHost;             // host = thinker
    var thinker = isHost;
    var SID = 'g' + Math.random().toString(36).slice(2, 9);
    var rawSend = typeof api.send === 'function' ? api.send : function () {};
    var send = function (o) { if (o && typeof o === 'object') { try { o.sid = SID; } catch (e) {} } rawSend(o); };
    var onMsg = typeof api.onMessage === 'function' ? api.onMessage : function () { return function () {}; };
    var setStatus = typeof api.setStatus === 'function' ? api.setStatus : function () {};

    var st = {
      phase: 'setup',      // setup | play | result   (thinker: setup until secret chosen)
      ready: false,        // asker: thinker ready
      cat: null,
      secret: null,
      log: [],             // [{n, q, a}]
      cur: null,           // thinker: question awaiting answer {n,q}
      guessing: false,     // asker waiting for guessResult
      result: null,        // {winner, secret, reason}
      sentOut: false,
      endTimer: null
    };
    var offFns = [];
    var root = el('div', 'hd20');
    container.innerHTML = '';
    container.appendChild(root);

    /* ---------------- thinker ---------------- */
    function renderSetup() {
      root.innerHTML = '';
      var head = el('div', 'hd20-head');
      head.appendChild(el('div', 'hd20-title', '🔍 ٢٠ سؤال'));
      head.appendChild(el('div', 'hd20-role', 'انت اللي هتفكر'));
      root.appendChild(head);
      root.appendChild(el('p', 'hd20-hint', 'اختار حاجة تفكر فيها، والطرف التاني هيسأل ٢٠ سؤال ويحاول يخمنها.'));

      var setup = el('div', 'hd20-setup');
      var chips = el('div', 'hd20-chips');
      var grid = el('div', 'hd20-grid');
      var inp = el('input', 'hd20-input');
      inp.type = 'text';
      inp.placeholder = 'أو اكتب حاجة من عندك…';
      inp.maxLength = 40;
      inp.setAttribute('data-hd', 'secret-input');
      var chosen = null;

      CATS.forEach(function (c) {
        var b = el('button', 'hd20-chip', c.label);
        b.type = 'button';
        b.setAttribute('data-hd', 'cat-' + c.id);
        b.addEventListener('click', function () {
          chips.querySelectorAll('.hd20-chip').forEach(function (x) { x.className = 'hd20-chip'; });
          b.className = 'hd20-chip on';
          grid.innerHTML = '';
          c.items.forEach(function (it) {
            var g = el('button', 'hd20-pick', it);
            g.type = 'button';
            g.setAttribute('data-hd', 'secret-' + it);
            g.addEventListener('click', function () {
              grid.querySelectorAll('.hd20-pick').forEach(function (x) { x.className = 'hd20-pick'; });
              g.className = 'hd20-pick on';
              chosen = it;
              inp.value = '';
              go.disabled = false;
            });
            grid.appendChild(g);
          });
        });
        chips.appendChild(b);
      });
      setup.appendChild(chips);
      setup.appendChild(grid);
      setup.appendChild(inp);
      root.appendChild(setup);

      inp.addEventListener('input', function () {
        chosen = inp.value.trim() || null;
        grid.querySelectorAll('.hd20-pick').forEach(function (x) { x.className = 'hd20-pick'; });
        go.disabled = !chosen;
      });

      var go = el('button', 'hd20-primary', 'يلا، فكرت 💭');
      go.type = 'button';
      go.setAttribute('data-hd', 'think');
      go.disabled = true;
      go.addEventListener('click', function () {
        if (!chosen) return;
        st.secret = chosen;
        st.phase = 'play';
        send({ t: 'ready', cat: null });
        setStatus('فكرت في: ' + chosen + ' — مستني الأسئلة');
        render();
      });
      root.appendChild(go);
    }

    function thinkerPlay() {
      root.innerHTML = '';
      var head = el('div', 'hd20-head');
      head.appendChild(el('div', 'hd20-title', '🔍 ٢٠ سؤال'));
      var pill = el('div', 'hd20-count', 'سؤال ' + ar(st.log.length) + '/' + ar(MAXQ));
      head.appendChild(pill);
      root.appendChild(head);
      root.appendChild(el('div', 'hd20-role', 'سرك: ' + st.secret + ' — جاوب بصراحة، متقولش الإجابة 😉'));

      var log = el('div', 'hd20-log');
      if (!st.log.length) {
        log.appendChild(el('div', 'hd20-bub q', 'لسه مفيش أسئلة… استنى أول سؤال.'));
      }
      st.log.forEach(function (e) {
        var q = el('div', 'hd20-bub q');
        q.appendChild(el('span', 'qnum', '#' + ar(e.n)));
        q.appendChild(document.createTextNode(e.q));
        log.appendChild(q);
        if (e.a) {
          var a = el('div', 'hd20-bub a ' + (e.a === 'yes' ? 'yes' : e.a === 'no' ? 'no' : 'maybe'), ANSWERS[e.a]);
          log.appendChild(a);
        }
      });
      root.appendChild(log);

      if (st.cur) {
        var cur = el('div', 'hd20-cur');
        cur.appendChild(el('div', 'lbl', 'سؤال ' + st.cur.n + ' — جاوب'));
        cur.appendChild(el('div', 'q', st.cur.q));
        var ans = el('div', 'hd20-answers');
        ['yes', 'no', 'maybe'].forEach(function (k) {
          var b = el('button', k, ANSWERS[k]);
          b.type = 'button';
          b.setAttribute('data-hd', 'ans-' + k);
          b.addEventListener('click', function () { answer(k); });
          ans.appendChild(b);
        });
        cur.appendChild(ans);
        root.appendChild(cur);
      } else {
        root.appendChild(el('p', 'hd20-hint', 'مستني سؤاله…'));
      }

      var give = el('button', 'hd20-ghost', 'خلاص، اقول الإجابة 🙈');
      give.type = 'button';
      give.setAttribute('data-hd', 'giveup');
      give.addEventListener('click', function () {
        if (st.phase !== 'play') return;
        send({ t: 'reveal', secret: st.secret, reason: 'giveup' });
        finish('them', 'استسلمت وقال الإجابة', 'giveup');
      });
      root.appendChild(give);
      scrollLog();
    }

    function answer(k) {
      if (!st.cur || st.phase !== 'play') return;
      var entry = st.log.filter(function (e) { return e.n === st.cur.n; })[0];
      if (entry) entry.a = k;
      send({ t: 'a', n: st.cur.n, ans: k });
      st.cur = null;
      render();
    }

    /* ---------------- asker ---------------- */
    function askerPlay() {
      root.innerHTML = '';
      var head = el('div', 'hd20-head');
      head.appendChild(el('div', 'hd20-title', '🔍 ٢٠ سؤال'));
      head.appendChild(el('div', 'hd20-count', 'سؤال ' + ar(st.log.length) + '/' + ar(MAXQ)));
      root.appendChild(head);
      root.appendChild(el('div', 'hd20-role', 'انت اللي بتسأل — اسأل أسئلة أيوه/لأ'));

      var log = el('div', 'hd20-log');
      if (!st.log.length) log.appendChild(el('div', 'hd20-bub q', 'يلا، اسأل أول سؤال 👇'));
      st.log.forEach(function (e) {
        var q = el('div', 'hd20-bub q');
        q.appendChild(el('span', 'qnum', '#' + ar(e.n)));
        q.appendChild(document.createTextNode(e.q));
        log.appendChild(q);
        if (e.a) log.appendChild(el('div', 'hd20-bub a ' + (e.a === 'yes' ? 'yes' : e.a === 'no' ? 'no' : 'maybe'), ANSWERS[e.a]));
        else if (e.n === st.log.length && st.guessing) log.appendChild(el('div', 'hd20-bub a maybe', 'بيفكر…'));
      });
      root.appendChild(log);

      var full = st.log.length >= MAXQ;

      var chips = el('div', 'hd20-chips');
      QUICK.forEach(function (q) {
        var b = el('button', 'hd20-chip', q);
        b.type = 'button';
        b.setAttribute('data-hd', 'quick-' + QUICK.indexOf(q));
        b.addEventListener('click', function () {
          if (full || st.guessing) return;
          inp.value = q;
          sendQ(q);
        });
        chips.appendChild(b);
      });
      root.appendChild(chips);

      var bar = el('div', 'hd20-bar');
      var inp = el('input', 'hd20-input');
      inp.type = 'text';
      inp.maxLength = 70;
      inp.placeholder = full ? 'خلصت الـ٢٠ سؤال — خمّن بقى' : 'اكتب سؤالك…';
      inp.setAttribute('data-hd', 'q-input');
      inp.disabled = full || st.guessing;
      var sbtn = el('button', 'hd20-send', '➤');
      sbtn.type = 'button';
      sbtn.setAttribute('data-hd', 'ask');
      sbtn.disabled = full || st.guessing;
      sbtn.setAttribute('aria-label', 'اسأل');
      function doAsk() {
        var v = inp.value.trim();
        if (!v || full || st.guessing) return;
        inp.value = '';
        sendQ(v);
      }
      sbtn.addEventListener('click', doAsk);
      inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') doAsk(); });
      bar.appendChild(inp);
      bar.appendChild(sbtn);
      root.appendChild(bar);

      var g = el('button', 'hd20-ghost', 'تخمين نهائي 🎯');
      g.type = 'button';
      g.setAttribute('data-hd', 'guess');
      g.disabled = st.guessing || st.log.length < 1;
      g.addEventListener('click', function () {
        var v = inp.value.trim();
        if (!v) {
          inp.placeholder = 'اكتب تخمينك في الخانة الأول…';
          inp.focus();
          return;
        }
        inp.value = '';
        st.guessing = true;
        send({ t: 'guess', text: v });
        setStatus('خمّنت: ' + v + ' — مستني رده');
        render();
      });
      root.appendChild(g);
      scrollLog();
    }

    function sendQ(text) {
      if (st.log.length >= MAXQ) return;
      var n = st.log.length + 1;
      st.log.push({ n: n, q: text, a: null });
      send({ t: 'q', n: n, text: text });
      render();
    }

    function scrollLog() {
      var l = root.querySelector('.hd20-log');
      if (l) l.scrollTop = l.scrollHeight;
    }

    /* ---------------- result ---------------- */
    function finish(winner, reason, kind) {
      st.phase = 'result';
      st.result = { winner: winner, secret: st.secret || st.result && st.result.secret, reason: reason, kind: kind };
      render();
      setStatus(winner === 'me' ? 'كسبت 🎉' : 'خسرت 😅');
      if (st.endTimer) clearTimeout(st.endTimer);
      st.endTimer = setTimeout(function () {
        if (typeof api.end === 'function') api.end({ winner: winner });
      }, 2500);
    }

    function renderResult() {
      root.innerHTML = '';
      var r = st.result;
      var box = el('div', 'hd20-result ' + (r.winner === 'me' ? 'win' : 'lose'));
      var title;
      if (r.kind === 'guessed') title = r.winner === 'me' ? 'خمّنت صح 🎯' : 'خمّن صح 😅';
      else if (r.kind === 'wrong') title = r.winner === 'me' ? 'كسبت 🎉 التخمين غلط' : 'خمّن غلط 😅';
      else if (r.kind === 'out') title = r.winner === 'me' ? 'كسبت 🎉 خلصت الـ٢٠' : 'خلاص، خلصت الـ٢٠ سؤال';
      else title = r.winner === 'me' ? 'كسبت 🎉' : 'استسلم';
      box.appendChild(el('h3', null, title));
      var p = el('p');
      p.appendChild(document.createTextNode('الحاجة كانت: '));
      p.appendChild(el('b', null, r.secret || '—'));
      box.appendChild(p);
      box.appendChild(el('p', null, 'عدد الأسئلة: ' + ar(st.log.length)));
      root.appendChild(box);

      var log = el('div', 'hd20-log');
      st.log.forEach(function (e) {
        var q = el('div', 'hd20-bub q');
        q.appendChild(el('span', 'qnum', '#' + ar(e.n)));
        q.appendChild(document.createTextNode(e.q));
        log.appendChild(q);
        if (e.a) log.appendChild(el('div', 'hd20-bub a ' + (e.a === 'yes' ? 'yes' : e.a === 'no' ? 'no' : 'maybe'), ANSWERS[e.a]));
      });
      root.appendChild(log);
    }

    function render() {
      if (st.phase === 'result') return renderResult();
      if (thinker) {
        if (st.phase === 'setup') return renderSetup();
        return thinkerPlay();
      }
      // asker
      if (!st.ready) return renderWait();
      return askerPlay();
    }

    function renderWait() {
      root.innerHTML = '';
      var head = el('div', 'hd20-head');
      head.appendChild(el('div', 'hd20-title', '🔍 ٢٠ سؤال'));
      head.appendChild(el('div', 'hd20-role', 'انت اللي بتسأل'));
      root.appendChild(head);
      var w = el('div', 'hd20-wait');
      var dots = el('div', 'hd20-dots');
      dots.appendChild(el('i')); dots.appendChild(el('i')); dots.appendChild(el('i'));
      w.appendChild(dots);
      w.appendChild(el('div', null, 'مستني الطرف التاني يختار الحاجة اللي هيفكر فيها…'));
      root.appendChild(w);
    }

    /* ---------------- messages ---------------- */
    var off = onMsg(function (m) {
      if (!m || typeof m !== 'object' || m.sid === SID) return;   // ignore our own echo
      switch (m.t) {
        case 'hi':
          if (thinker && st.phase === 'play') send({ t: 'state', log: st.log, secret: null });
          break;
        case 'state':
          if (thinker) return;
          st.ready = true;
          st.log = (m.log || []).slice();
          st.phase = 'play';
          render();
          break;
        case 'ready':
          if (thinker) return;
          st.ready = true;
          st.phase = 'play';
          setStatus('يلا، اسأل');
          render();
          break;
        case 'q':
          if (!thinker || st.phase !== 'play') return;
          if (st.log.some(function (e) { return e.n === m.n; })) return;
          st.log.push({ n: m.n, q: m.text, a: null });
          st.cur = { n: m.n, q: m.text };
          render();
          break;
        case 'a':
          if (thinker) return;
          st.log.forEach(function (e) { if (e.n === m.n) e.a = m.ans; });
          if (st.log.length >= MAXQ && !st.sentOut &&
              st.log.every(function (e) { return !!e.a; })) {
            st.sentOut = true;
            send({ t: 'out' });
          }
          render();
          break;
        case 'guess':
          if (!thinker || st.phase !== 'play') return;
          var ok = String(m.text || '').trim() === String(st.secret).trim();
          send({ t: 'guessResult', ok: ok, secret: st.secret });
          finish(ok ? 'them' : 'me', ok ? 'خمّن صح' : 'التخمين غلط', ok ? 'guessed' : 'wrong');
          break;
        case 'guessResult':
          if (thinker) return;
          st.guessing = false;
          st.secret = m.secret;
          finish(m.ok ? 'me' : 'them', m.ok ? 'خمّنت صح' : 'التخمين غلط', m.ok ? 'guessed' : 'wrong');
          break;
        case 'reveal':
          if (thinker) return;
          st.guessing = false;
          st.secret = m.secret;
          finish('me', 'استسلم', 'giveup');
          break;
        case 'out':
          if (!thinker) return;
          send({ t: 'reveal', secret: st.secret, reason: 'out' });
          finish('me', 'خلصت الـ٢٠ سؤال', 'out');
          break;
      }
    });
    if (typeof off === 'function') offFns.push(off);

    if (thinker) {
      renderSetup();
      setStatus('٢٠ سؤال — فكر في حاجة');
    } else {
      send({ t: 'hi' });
      renderWait();
      setStatus('٢٠ سؤال — استنى يختار');
    }

    return function cleanup() {
      if (st.endTimer) clearTimeout(st.endTimer);
      offFns.forEach(function (fn) { try { fn(); } catch (e) {} });
      offFns.length = 0;
      container.innerHTML = '';
    };
  }

  window.HD_GAMES = window.HD_GAMES || [];
  window.HD_GAMES.push({
    id: 'twentyquestions',
    name: '20 questions',
    nameAr: '٢٠ سؤال',
    emoji: '🔍',
    kind: 'talk',
    mount: mount
  });
})();
