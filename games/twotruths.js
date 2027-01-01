/* ============================================================
   HD GAME · twotruths — "حقيقتين وكذبة"
   Each player writes 3 statements (2 true, 1 lie), then each
   guesses the other's lie. Exactly one correct guess wins.
   ============================================================ */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;

  var CSS = [
    '.hd2{--txt:#f1eefb;--mut:#9d97b8;--card:#181528;--card2:#211c36;--line:#2d2748;--acc:#b07cff;--pink:#ff6ba8;--ok:#3ddc97;--bad:#ff7b7b;',
    'font-family:"Cairo","Tajawal","Noto Kufi Arabic","Segoe UI",Tahoma,system-ui,-apple-system,sans-serif;',
    'color:var(--txt);direction:rtl;width:100%;max-width:440px;margin:0 auto;box-sizing:border-box;position:relative;',
    'background:radial-gradient(120% 55% at 50% 0%,rgba(176,124,255,.20),transparent 62%),linear-gradient(180deg,#131022,#0a0912 70%);',
    'border:1px solid #241f3a;border-radius:22px;padding:14px 13px 16px;display:flex;flex-direction:column;gap:11px;min-height:540px;',
    'overflow:hidden;-webkit-tap-highlight-color:transparent}',
    '.hd2 *{box-sizing:border-box}',
    '.hd2 :where(button){font-family:inherit;color:inherit;cursor:pointer;border:0;background:none;padding:0}',
    '.hd2-head{display:flex;align-items:center;justify-content:space-between;gap:8px}',
    '.hd2-title{font-size:16px;font-weight:800;letter-spacing:.2px}',
    '.hd2-step{font-size:11.5px;color:var(--mut);background:#1a1630;border:1px solid var(--line);border-radius:99px;padding:4px 9px}',
    '.hd2-hint{font-size:12.5px;color:var(--mut);line-height:1.5;margin:-4px 0 0}',
    '.hd2-rows{display:flex;flex-direction:column;gap:8px}',
    '.hd2-row{display:flex;align-items:center;gap:9px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:9px 11px;transition:border-color .2s}',
    '.hd2-row.lie{border-color:var(--bad);background:rgba(255,123,123,.08)}',
    '.hd2-num{flex:0 0 24px;height:24px;border-radius:8px;display:grid;place-items:center;font-size:12px;font-weight:900;background:#2a2440;color:#c3b8e8}',
    '.hd2-input{flex:1;min-width:0;background:none;border:0;outline:none;color:var(--txt);font-family:inherit;font-size:14px;padding:6px 0;direction:rtl}',
    '.hd2-input::placeholder{color:#6f688a}',
    '.hd2-liepick{display:flex;gap:6px}',
    '.hd2-liepick .lbl{flex:1;font-size:12.5px;color:var(--mut);display:flex;align-items:center}',
    '.hd2-seg{display:flex;gap:6px}',
    '.hd2-seg button{width:38px;height:38px;border-radius:11px;background:#1a1630;border:1px solid var(--line);font-size:13px;font-weight:800;color:#b7aede}',
    '.hd2-seg button.on{background:rgba(255,107,168,.18);border-color:var(--pink);color:#ffc6dd}',
    '.hd2-primary{width:100%;min-height:50px;border-radius:15px;font-size:15.5px;font-weight:800;color:#140a1e;',
    'background:linear-gradient(135deg,#c79bff,#ff8fbb);box-shadow:0 12px 26px -14px #b07cff}',
    '.hd2-primary[disabled]{opacity:.45;box-shadow:none}',
    '.hd2-ghost{width:100%;min-height:46px;border-radius:14px;font-size:14px;font-weight:700;color:#d9d2f2;background:#1a1630;border:1px solid var(--line)}',
    '.hd2-cards{display:flex;flex-direction:column;gap:8px}',
    '.hd2-card{display:flex;gap:10px;align-items:flex-start;text-align:right;padding:12px 13px;border-radius:15px;',
    'background:linear-gradient(160deg,var(--card2),var(--card));border:1.5px solid var(--line);min-height:60px;transition:border-color .15s,transform .1s}',
    '.hd2-card:active{transform:scale(.99)}',
    '.hd2-card.sel{border-color:var(--acc);box-shadow:0 0 0 3px rgba(176,124,255,.16)}',
    '.hd2-card.lie{border-color:var(--bad);background:rgba(255,123,123,.09)}',
    '.hd2-card.right{border-color:var(--ok);background:rgba(61,220,151,.09)}',
    '.hd2-card .n{flex:0 0 22px;height:22px;border-radius:7px;background:#2a2440;display:grid;place-items:center;font-size:11.5px;font-weight:900;color:#c3b8e8;margin-top:1px}',
    '.hd2-card .tx{flex:1;font-size:14px;line-height:1.45}',
    '.hd2-tag{font-size:10px;font-weight:800;padding:2px 7px;border-radius:99px;background:rgba(255,123,123,.16);color:#ffb3b3;white-space:nowrap}',
    '.hd2-tag.ok{background:rgba(61,220,151,.16);color:#a9f0cd}',
    '.hd2-wait{flex:1;display:flex;flex-direction:column;gap:10px;align-items:center;justify-content:center;text-align:center;color:var(--mut);font-size:13.5px;padding:20px 12px}',
    '.hd2-dots{display:flex;gap:6px}',
    '.hd2-dots i{width:8px;height:8px;border-radius:99px;background:var(--acc);animation:hd2b 1s infinite}',
    '.hd2-dots i:nth-child(2){animation-delay:.15s}.hd2-dots i:nth-child(3){animation-delay:.3s}',
    '@keyframes hd2b{0%,100%{opacity:.25;transform:translateY(0)}50%{opacity:1;transform:translateY(-4px)}}',
    '.hd2-sect{font-size:12px;font-weight:800;color:var(--mut);margin:2px 0 -2px}',
    '.hd2-banner{border-radius:15px;padding:13px;text-align:center;font-weight:800;font-size:17px}',
    '.hd2-banner.win{background:rgba(61,220,151,.12);border:1px solid rgba(61,220,151,.4);color:#b6f2d6}',
    '.hd2-banner.lose{background:rgba(255,123,123,.1);border:1px solid rgba(255,123,123,.35);color:#ffc2c2}',
    '.hd2-banner.draw{background:rgba(176,124,255,.12);border:1px solid rgba(176,124,255,.4);color:#dcc9ff}',
    '.hd2-score{text-align:center;font-size:12.5px;color:var(--mut)}'
  ].join('');

  var PLACEHOLDERS = [
    'مثال: جربت أكل حاجة غريبة',
    'مثال: عندي أخ توأم',
    'مثال: خفت من حاجة تافهة'
  ];

  function ensureStyle() {
    if (document.getElementById('hd-2tl-css')) return;
    var s = document.createElement('style');
    s.id = 'hd-2tl-css';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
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
      phase: 'write',       // write | guess | result
      myItems: null, myLie: null,
      theirItems: null, theirLie: null,
      myGuess: null, theirGuess: null,
      sentLie: false,
      endTimer: null
    };
    var offFns = [];
    var root = el('div', 'hd2');
    container.innerHTML = '';
    container.appendChild(root);

    function bothSet() { return !!(st.myItems && st.theirItems); }
    function bothGuessed() { return st.myGuess != null && st.theirGuess != null; }

    /* ---------- write phase ---------- */
    function renderWrite() {
      root.innerHTML = '';
      var head = el('div', 'hd2-head');
      head.appendChild(el('div', 'hd2-title', '🎭 حقيقتين وكذبة'));
      head.appendChild(el('div', 'hd2-step', 'الخطوة ١ من ٢'));
      root.appendChild(head);
      root.appendChild(el('p', 'hd2-hint', 'اكتب ٣ حاجات عنك: اتنين صح وواحدة كذب. هو هيحاول يلقط الكذبة.'));

      var rows = el('div', 'hd2-rows');
      var inputs = [];
      for (var i = 0; i < 3; i++) {
        var row = el('div', 'hd2-row');
        row.appendChild(el('span', 'hd2-num', ['١', '٢', '٣'][i]));
        var inp = el('input', 'hd2-input');
        inp.type = 'text';
        inp.maxLength = 80;
        inp.setAttribute('placeholder', PLACEHOLDERS[i]);
        inp.setAttribute('data-hd', 'item-' + i);
        inp.setAttribute('autocomplete', 'off');
        inputs.push(inp);
        row.appendChild(inp);
        rows.appendChild(row);
      }
      root.appendChild(rows);

      var lp = el('div', 'hd2-liepick');
      lp.appendChild(el('span', 'lbl', 'أنهي واحدة الكذبة؟'));
      var seg = el('div', 'hd2-seg');
      var lieIdx = null;
      var segBtns = [];
      for (var j = 0; j < 3; j++) {
        (function (k) {
          var b = el('button', null, ['١', '٢', '٣'][k]);
          b.type = 'button';
          b.setAttribute('data-hd', 'lie-' + k);
          b.addEventListener('click', function () {
            lieIdx = k;
            segBtns.forEach(function (x, xi) { x.className = xi === k ? 'on' : ''; });
            rows.children[k].className = 'hd2-row lie';
            for (var q = 0; q < 3; q++) if (q !== k) rows.children[q].className = 'hd2-row';
            check();
          });
          segBtns.push(b);
          seg.appendChild(b);
        })(j);
      }
      lp.appendChild(seg);
      root.appendChild(lp);

      var btn = el('button', 'hd2-primary', 'ابعت للطرف التاني');
      btn.type = 'button';
      btn.setAttribute('data-hd', 'submit');
      btn.disabled = true;
      btn.addEventListener('click', function () {
        if (btn.disabled) return;
        var items = inputs.map(function (x) { return x.value.trim(); });
        st.myItems = items;
        st.myLie = lieIdx;
        send({ t: 'set', items: items });
        setStatus('بعتّ حقيقتين وكذبة — مستنيينه يكتب');
        afterSet();
      });
      root.appendChild(btn);

      function check() {
        var ok = inputs.every(function (x) { return x.value.trim().length > 1; }) && lieIdx != null;
        btn.disabled = !ok;
      }
      inputs.forEach(function (x) { x.addEventListener('input', check); });
    }

    function afterSet() {
      if (bothSet()) { st.phase = 'guess'; render(); }
      else { renderWaiting('مستنيينه يكتب الـ٣ حاجات بتاعته…'); }
    }

    function renderWaiting(msg) {
      root.innerHTML = '';
      var head = el('div', 'hd2-head');
      head.appendChild(el('div', 'hd2-title', '🎭 حقيقتين وكذبة'));
      head.appendChild(el('div', 'hd2-step', 'استنى شوية'));
      root.appendChild(head);
      var w = el('div', 'hd2-wait');
      var dots = el('div', 'hd2-dots');
      dots.appendChild(el('i')); dots.appendChild(el('i')); dots.appendChild(el('i'));
      w.appendChild(dots);
      w.appendChild(el('div', null, msg));
      root.appendChild(w);
    }

    /* ---------- guess phase ---------- */
    function renderGuess() {
      root.innerHTML = '';
      var head = el('div', 'hd2-head');
      head.appendChild(el('div', 'hd2-title', '🎭 كلامه هو'));
      head.appendChild(el('div', 'hd2-step', 'الخطوة ٢ من ٢'));
      root.appendChild(head);
      root.appendChild(el('p', 'hd2-hint', 'واحدة بس من دول كذب. اختار اللي شايفها كذبة.'));

      var cards = el('div', 'hd2-cards');
      var picked = st.myGuess;
      var btns = [];
      st.theirItems.forEach(function (txt, k) {
        var b = el('button', 'hd2-card' + (picked === k ? ' sel' : ''));
        b.type = 'button';
        b.setAttribute('data-hd', 'guess-' + k);
        b.disabled = st.myGuess != null;
        b.appendChild(el('span', 'n', ['١', '٢', '٣'][k]));
        b.appendChild(el('span', 'tx', txt));
        b.addEventListener('click', function () {
          picked = k;
          btns.forEach(function (x, xi) { x.className = 'hd2-card' + (xi === k ? ' sel' : ''); });
          confirmBtn.disabled = false;
        });
        btns.push(b);
        cards.appendChild(b);
      });
      root.appendChild(cards);

      var confirmBtn = el('button', 'hd2-primary', st.myGuess != null ? 'مستنيينه يخمن كلامك…' : 'خلاص، دي الكذبة');
      confirmBtn.type = 'button';
      confirmBtn.setAttribute('data-hd', 'confirm-guess');
      confirmBtn.disabled = st.myGuess != null;
      confirmBtn.addEventListener('click', function () {
        if (picked == null || st.myGuess != null) return;
        st.myGuess = picked;
        send({ t: 'guess', idx: picked });
        setStatus('خمّنت — مستنيين تخمينه');
        if (st.theirGuess != null) { st.sentLie = true; send({ t: 'lie', idx: st.myLie }); }
        maybeFinish();
        if (st.phase !== 'result') render();
      });
      root.appendChild(confirmBtn);
    }

    /* ---------- result ---------- */
    function computeResult() {
      var iRight = st.myGuess === st.theirLie;     // I found their lie
      var theyRight = st.theirGuess === st.myLie;  // they found my lie
      return { iRight: iRight, theyRight: theyRight };
    }

    function renderResult() {
      var r = computeResult();
      root.innerHTML = '';
      var head = el('div', 'hd2-head');
      head.appendChild(el('div', 'hd2-title', '🎭 النتيجة'));
      head.appendChild(el('div', 'hd2-step', 'خلصتوا'));
      root.appendChild(head);

      var banner = el('div', 'hd2-banner');
      if (r.iRight && !r.theyRight) { banner.className += ' win'; banner.textContent = 'كسبت 🎉 لقيت كذبته'; }
      else if (!r.iRight && r.theyRight) { banner.className += ' lose'; banner.textContent = 'خسرت 😅 لقى كذبتك'; }
      else { banner.className += ' draw'; banner.textContent = r.iRight ? 'تعادل 🤝 كل واحد لقى كذبة التاني' : 'تعادل 🤝 محدش عرف يكذب'; }
      root.appendChild(banner);

      root.appendChild(el('div', 'hd2-sect', 'كلامه — الكذبة كانت رقم ' + ['١', '٢', '٣'][st.theirLie]));
      var c1 = el('div', 'hd2-cards');
      st.theirItems.forEach(function (txt, k) {
        var isLie = k === st.theirLie;
        var c = el('div', 'hd2-card' + (isLie ? ' lie' : ''));
        c.appendChild(el('span', 'n', ['١', '٢', '٣'][k]));
        c.appendChild(el('span', 'tx', txt));
        if (isLie) c.appendChild(el('span', 'hd2-tag', 'الكذبة'));
        c1.appendChild(c);
      });
      root.appendChild(c1);

      root.appendChild(el('div', 'hd2-sect', 'كلامك — كذبتك كانت رقم ' + ['١', '٢', '٣'][st.myLie]));
      var c2 = el('div', 'hd2-cards');
      st.myItems.forEach(function (txt, k) {
        var isLie = k === st.myLie;
        var c = el('div', 'hd2-card' + (isLie ? ' lie' : ''));
        c.appendChild(el('span', 'n', ['١', '٢', '٣'][k]));
        c.appendChild(el('span', 'tx', txt));
        if (isLie) c.appendChild(el('span', 'hd2-tag', 'الكذبة'));
        c2.appendChild(c);
      });
      root.appendChild(c2);

      root.appendChild(el('div', 'hd2-score', r.iRight ? 'انت: صح ✅' : 'انت: غلط ❌'));
      setStatus(r.iRight && !r.theyRight ? 'كسبت 🎉' : (!r.iRight && r.theyRight ? 'خسرت 😅' : 'تعادل 🤝'));
    }

    function render() {
      if (st.phase === 'result') return renderResult();
      if (st.phase === 'guess') {
        renderGuess();
        if (st.myGuess != null) {
          root.appendChild(el('p', 'hd2-score', 'بعتّ تخمينك — مستنيينه يخمن كلامك'));
        }
        return;
      }
      return renderWrite();
    }

    /* ---------- flow ---------- */
    function maybeFinish() {
      if (!(bothGuessed() && st.theirLie != null && st.myLie != null)) return;
      if (st.phase === 'result') return;
      st.phase = 'result';
      render();
      var r = computeResult();
      var winner = r.iRight && !r.theyRight ? 'me' : (!r.iRight && r.theyRight ? 'them' : 'draw');
      st.endTimer = setTimeout(function () {
        if (typeof api.end === 'function') api.end({ winner: winner });
      }, 2500);
    }

    var off = onMsg(function (m) {
      if (!m || typeof m !== 'object' || m.sid === SID) return;   // ignore our own echo
      switch (m.t) {
        case 'hi':
          // re-announce anything already sent so a late joiner catches up
          if (st.myItems) send({ t: 'set', items: st.myItems });
          if (st.myGuess != null) send({ t: 'guess', idx: st.myGuess });
          if (st.sentLie) send({ t: 'lie', idx: st.myLie });
          break;
        case 'set':
          if (st.theirItems || !m.items) return;
          st.theirItems = m.items.slice(0, 3);
          if (bothSet()) { st.phase = 'guess'; render(); }
          else if (st.myItems) { renderWaiting('مستنيينه…'); }
          break;
        case 'guess':
          if (m.idx == null || st.theirGuess != null) return;
          st.theirGuess = m.idx;
          if (st.myGuess != null) {
            st.sentLie = true;
            send({ t: 'lie', idx: st.myLie });
          }
          maybeFinish();
          if (st.phase !== 'result') render();
          break;
        case 'lie':
          if (m.idx == null || st.theirLie != null) return;
          st.theirLie = m.idx;
          if (st.myGuess != null && st.theirGuess != null) {
            st.sentLie = true;
            send({ t: 'lie', idx: st.myLie });
          }
          maybeFinish();
          break;
      }
    });
    if (typeof off === 'function') offFns.push(off);

    send({ t: 'hi' });
    renderWrite();
    setStatus('حقيقتين وكذبة — اكتبوا وخلوا التاني يخمن');

    return function cleanup() {
      if (st.endTimer) clearTimeout(st.endTimer);
      offFns.forEach(function (fn) { try { fn(); } catch (e) {} });
      offFns.length = 0;
      container.innerHTML = '';
    };
  }

  window.HD_GAMES = window.HD_GAMES || [];
  window.HD_GAMES.push({
    id: 'twotruths',
    name: 'Two truths and a lie',
    nameAr: 'حقيقتين وكذبة',
    emoji: '🎭',
    kind: 'talk',
    mount: mount
  });
})();
