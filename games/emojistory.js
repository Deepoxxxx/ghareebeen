/* ============================================================
   HD GAME · emojistory — "قصة إيموجي"
   Players build a story together, one emoji per turn. 12 turns
   by default, then the story is shown as a finished card.
   ============================================================ */
(function () {
  'use strict';
  if (typeof window === 'undefined') return;

  var CSS = [
    '.hde{--txt:#fff2e8;--mut:#b09a8d;--card:#1e1a22;--card2:#282230;--line:#3a3240;--acc:#ff9a4d;--pink:#ff6b9d;--ok:#3ddc97;',
    'font-family:"Cairo","Tajawal","Noto Kufi Arabic","Segoe UI",Tahoma,system-ui,-apple-system,sans-serif;',
    'color:var(--txt);direction:rtl;width:100%;max-width:440px;margin:0 auto;box-sizing:border-box;position:relative;',
    'background:radial-gradient(120% 55% at 50% 0%,rgba(255,154,77,.18),transparent 62%),linear-gradient(180deg,#1a1620,#0c0a10 70%);',
    'border:1px solid #2b2533;border-radius:22px;padding:13px 12px 14px;display:flex;flex-direction:column;gap:10px;min-height:540px;',
    'overflow:hidden;-webkit-tap-highlight-color:transparent}',
    '.hde *{box-sizing:border-box}',
    '.hde :where(button){font-family:inherit;color:inherit;cursor:pointer;border:0;background:none;padding:0}',
    '.hde input{font-family:inherit}',
    '.hde-head{display:flex;align-items:center;justify-content:space-between;gap:8px}',
    '.hde-title{font-size:15.5px;font-weight:800}',
    '.hde-turn{font-size:11.5px;font-weight:800;border-radius:99px;padding:4px 10px;background:rgba(255,154,77,.14);border:1px solid rgba(255,154,77,.42);color:#ffd0a6}',
    '.hde-turn.them{background:#1d1a24;border-color:var(--line);color:var(--mut)}',
    '.hde-reel{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding:4px 2px;min-height:150px;max-height:300px;scrollbar-width:thin}',
    '.hde-step{display:flex;gap:9px;align-items:flex-end;max-width:90%;animation:hdein .2s ease-out}',
    '@keyframes hdein{from{opacity:0;transform:translateY(6px) scale(.97)}to{opacity:1;transform:none}}',
    '.hde-step.me{align-self:flex-start;flex-direction:row}',
    '.hde-step.them{align-self:flex-end;flex-direction:row-reverse}',
    '.hde-emoji{width:52px;height:52px;flex:0 0 52px;border-radius:16px;display:grid;place-items:center;font-size:27px;',
    'background:linear-gradient(160deg,#332a3c,#241f2c);border:1px solid #453a4d;box-shadow:0 8px 18px -12px #000}',
    '.hde-step.me .hde-emoji{border-color:rgba(255,154,77,.5)}',
    '.hde-step.them .hde-emoji{border-color:rgba(255,107,157,.5)}',
    '.hde-word{font-size:12.5px;color:#e2d3c6;background:#221d29;border:1px solid #352d3c;border-radius:11px;padding:5px 9px;margin-bottom:4px;max-width:180px;line-height:1.35}',
    '.hde-empty{flex:1;display:flex;align-items:center;justify-content:center;text-align:center;color:var(--mut);font-size:13px;padding:20px;line-height:1.6}',
    '.hde-picker{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;background:#171320;border:1px solid #2b2533;border-radius:15px;padding:7px}',
    '.hde-pick{aspect-ratio:1;border-radius:10px;display:grid;place-items:center;font-size:19px;background:#221d2b;transition:transform .1s}',
    '.hde-pick:active{transform:scale(.92)}',
    '.hde-pick.on{background:rgba(255,154,77,.22);box-shadow:inset 0 0 0 1.5px var(--acc)}',
    '.hde-bar{display:flex;gap:7px;align-items:center}',
    '.hde-input{flex:1;min-width:0;background:#171320;border:1px solid #2b2533;border-radius:13px;padding:12px 13px;color:var(--txt);font-size:13.5px;outline:none;direction:rtl}',
    '.hde-input::placeholder{color:#7a6b74}',
    '.hde-add{flex:0 0 52px;height:48px;border-radius:13px;display:grid;place-items:center;font-size:20px;color:#180d05;font-weight:900;',
    'background:linear-gradient(135deg,#ffb066,#ff7ba6)}',
    '.hde-add[disabled]{opacity:.4}',
    '.hde-picked{font-size:12px;color:var(--mut);text-align:center;min-height:16px}',
    '.hde-ghost{width:100%;min-height:42px;border-radius:13px;font-size:13px;font-weight:700;color:#d8c9bd;background:#1a1620;border:1px solid #2b2533}',
    '.hde-done{flex:1;display:flex;flex-direction:column;gap:10px;justify-content:flex-start;overflow-y:auto}',
    '.hde-card{border-radius:18px;padding:14px;background:linear-gradient(160deg,rgba(255,154,77,.12),rgba(255,107,157,.08));border:1px solid rgba(255,154,77,.3)}',
    '.hde-card h3{margin:0 0 10px;font-size:15px;color:#ffd0a6}',
    '.hde-line{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}',
    '.hde-line span{font-size:26px;line-height:1}',
    '.hde-words{font-size:12.5px;color:#cdbfb4;text-align:center;line-height:1.6;margin-top:9px}',
    '.hde-actions{display:flex;flex-direction:column;gap:7px}',
    '.hde-primary{width:100%;min-height:48px;border-radius:14px;font-size:15px;font-weight:800;color:#180d05;',
    'background:linear-gradient(135deg,#ffb066,#ff7ba6)}'
  ].join('');

  var EMOJIS = ['🐱', '🐶', '🌙', '⭐', '🏠', '🚗', '🍕', '🌊', '🔥', '👑', '🎈', '💀', '🌈', '⚡',
    '🎸', '🧠', '💔', '😱', '😴', '🚀', '🍫', '👽', '🐉', '🕵️', '🧟', '🌸', '🍔', '💎'];
  var MAX = 12;

  function ensureStyle() {
    if (document.getElementById('hd-emoji-css')) return;
    var s = document.createElement('style');
    s.id = 'hd-emoji-css';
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
    var isHost = !!api.isHost;
    var SID = 'g' + Math.random().toString(36).slice(2, 9);
    var rawSend = typeof api.send === 'function' ? api.send : function () {};
    var send = function (o) { if (o && typeof o === 'object') { try { o.sid = SID; } catch (e) {} } rawSend(o); };
    var onMsg = typeof api.onMessage === 'function' ? api.onMessage : function () { return function () {}; };
    var setStatus = typeof api.setStatus === 'function' ? api.setStatus : function () {};

    var st = { story: [], max: MAX, finished: false, picked: null, word: '' };
    var offFns = [];
    var root = el('div', 'hde');
    container.innerHTML = '';
    container.appendChild(root);

    function myTurn() {
      var hostTurn = st.story.length % 2 === 0;   // host starts
      return isHost ? hostTurn : !hostTurn;
    }
    function turnLabel() {
      if (st.story.length >= st.max || st.finished) return 'خلصت';
      return myTurn() ? 'دورك' : 'دوره';
    }

    function add(emoji, word) {
      if (st.story.length >= st.max || st.finished || !myTurn()) return;
      var item = { e: emoji, w: word || '' };
      var seq = st.story.length;
      st.story.push(item);
      send({ t: 'add', seq: seq, e: item.e, w: item.w });
      st.picked = null; st.word = '';
      setStatus('القصة: ' + st.story.length + '/' + st.max);
      render();
    }

    function finish() {
      st.finished = true;
      render();
    }

    function renderReel(box, limit) {
      if (!st.story.length) {
        box.appendChild(el('div', 'hde-empty', 'لسه مفيش قصة. أول إيموجي بيفتح الحكاية ✨'));
        return;
      }
      st.story.slice(0, limit || st.story.length).forEach(function (s, i) {
        var hostStep = i % 2 === 0;
        var mine = isHost ? hostStep : !hostStep;
        var step = el('div', 'hde-step ' + (mine ? 'me' : 'them'));
        step.appendChild(el('div', 'hde-emoji', s.e));
        if (s.w) step.appendChild(el('div', 'hde-word', s.w));
        box.appendChild(step);
      });
    }

    function render() {
      root.innerHTML = '';
      if (st.finished || st.story.length >= st.max) return renderDone();

      var head = el('div', 'hde-head');
      head.appendChild(el('div', 'hde-title', '📖 قصة إيموجي'));
      var turn = el('div', 'hde-turn' + (myTurn() ? '' : ' them'), turnLabel() + ' · ' + ar(st.story.length) + '/' + ar(st.max));
      head.appendChild(turn);
      root.appendChild(head);

      var reel = el('div', 'hde-reel');
      renderReel(reel);
      root.appendChild(reel);

      var picker = el('div', 'hde-picker');
      EMOJIS.forEach(function (e) {
        var b = el('button', 'hde-pick' + (st.picked === e ? ' on' : ''), e);
        b.type = 'button';
        b.setAttribute('data-hd', 'emoji-' + e);
        b.addEventListener('click', function () {
          st.picked = st.picked === e ? null : e;
          render();
        });
        picker.appendChild(b);
      });
      root.appendChild(picker);

      var bar = el('div', 'hde-bar');
      var inp = el('input', 'hde-input');
      inp.type = 'text';
      inp.maxLength = 18;
      inp.placeholder = 'كلمة صغيرة (اختياري)';
      inp.setAttribute('data-hd', 'word');
      inp.value = st.word || '';
      inp.addEventListener('input', function () { st.word = inp.value; });
      bar.appendChild(inp);
      var addBtn = el('button', 'hde-add', '＋');
      addBtn.type = 'button';
      addBtn.setAttribute('aria-label', 'ضيف');
      addBtn.setAttribute('data-hd', 'add');
      addBtn.disabled = !st.picked || !myTurn();
      addBtn.addEventListener('click', function () {
        if (!st.picked) return;
        add(st.picked, inp.value.trim());
      });
      bar.appendChild(addBtn);
      root.appendChild(bar);

      var hint = el('div', 'hde-picked',
        !myTurn() ? 'دوره دلوقتي — استنى إيموجيه 👀'
          : st.picked ? ('هتضيف ' + st.picked + ' — دوس ＋') : 'دورك! اختار إيموجي من فوق');
      root.appendChild(hint);

      if (st.story.length >= 3) {
        var fin = el('button', 'hde-ghost', 'خلاص، نقفل القصة هنا');
        fin.type = 'button';
        fin.setAttribute('data-hd', 'finish');
        fin.addEventListener('click', function () {
          send({ t: 'finish' });
          finish();
        });
        root.appendChild(fin);
      }
      var r = root.querySelector('.hde-reel');
      if (r) r.scrollTop = r.scrollHeight;
    }

    function renderDone() {
      var box = el('div', 'hde-done');
      var head = el('div', 'hde-head');
      head.appendChild(el('div', 'hde-title', '📖 قصتكم'));
      head.appendChild(el('div', 'hde-turn', ar(st.story.length) + ' إيموجي'));
      box.appendChild(head);

      var card = el('div', 'hde-card');
      card.appendChild(el('h3', null, 'الحكاية اللي كتبتوها'));
      var line = el('div', 'hde-line');
      st.story.forEach(function (s) { line.appendChild(el('span', null, s.e)); });
      card.appendChild(line);
      var words = st.story.filter(function (s) { return s.w; }).map(function (s) { return s.w; });
      if (words.length) card.appendChild(el('div', 'hde-words', words.join(' · ')));
      box.appendChild(card);

      var acts = el('div', 'hde-actions');
      var more = el('button', 'hde-primary', 'كمّل ٦ إيموجي كمان ➕');
      more.type = 'button';
      more.setAttribute('data-hd', 'extend');
      more.addEventListener('click', function () {
        st.max += 6; st.finished = false;
        send({ t: 'extend', max: st.max });
        render();
      });
      acts.appendChild(more);

      var again = el('button', 'hde-ghost', isHost ? 'قصة جديدة 🔁' : 'استنى الطرف التاني يبدأ قصة جديدة');
      again.type = 'button';
      again.setAttribute('data-hd', 'restart');
      if (!isHost) again.disabled = true;
      again.addEventListener('click', function () {
        if (!isHost) return;
        st.story = []; st.max = MAX; st.finished = false; st.picked = null; st.word = '';
        send({ t: 'restart' });
        render();
      });
      acts.appendChild(again);
      box.appendChild(acts);
      root.appendChild(box);
      setStatus('القصة خلصت — ' + st.story.length + ' إيموجي');
    }

    var off = onMsg(function (m) {
      if (!m || typeof m !== 'object' || m.sid === SID) return;   // ignore our own echo
      switch (m.t) {
        case 'hi':
          if (st.story.length) send({ t: 'state', story: st.story, max: st.max, finished: st.finished });
          break;
        case 'state':
          st.story = (m.story || []).slice();
          st.max = m.max || MAX;
          st.finished = !!m.finished;
          render();
          break;
        case 'add':
          if (m.seq !== st.story.length) return;   // ignore duplicates / out of order
          st.story.push({ e: m.e, w: m.w || '' });
          render();
          break;
        case 'finish':
          finish();
          break;
        case 'extend':
          st.max = m.max || (st.max + 6);
          st.finished = false;
          render();
          break;
        case 'restart':
          st.story = []; st.max = MAX; st.finished = false; st.picked = null; st.word = '';
          render();
          break;
      }
    });
    if (typeof off === 'function') offFns.push(off);

    send({ t: 'hi' });
    render();
    setStatus('قصة إيموجي — بالتبادل');

    return function cleanup() {
      offFns.forEach(function (fn) { try { fn(); } catch (e) {} });
      offFns.length = 0;
      container.innerHTML = '';
    };
  }

  window.HD_GAMES = window.HD_GAMES || [];
  window.HD_GAMES.push({
    id: 'emojistory',
    name: 'Emoji story',
    nameAr: 'قصة إيموجي',
    emoji: '📖',
    kind: 'talk',
    mount: mount
  });
})();
