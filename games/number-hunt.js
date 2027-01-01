/* Number Hunt (صيد الأرقام) — standalone two-player race game.
 *
 * Peer protocol (all messages are plain objects sent through api.send):
 *   { type: 'nh:hello' }                                  on mount; peer re-syncs mode/ready/progress/finish
 *   { type: 'nh:mode', mode: 50|100 }                     host -> guest, whenever the host picks a range
 *   { type: 'nh:ready', mode }                            either side pressed "ready"
 *   { type: 'nh:start', mode, seed, startId }             host -> guest once BOTH are ready;
 *                                                         seed makes both grids identical
 *   { type: 'nh:progress', startId, next, total }         after every correct tap (next = number to find)
 *   { type: 'nh:finish', startId, mode, elapsedMs, mistakes }
 *   { type: 'nh:reset', forStartId }                      rematch request after a round
 *
 * Winner: decided only once BOTH finish times are known, by comparing each
 * player's own elapsed time (measured locally from their "go"), so network
 * delay on the start message does not decide the race.
 */
(function () {
  'use strict';

  var CSS = [
    '.nhunt-root{box-sizing:border-box;direction:rtl;font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans Arabic",sans-serif;',
    '  width:100%;max-width:390px;margin:0 auto;padding:14px 12px 18px;color:#eef2ff;',
    '  background:radial-gradient(120% 90% at 50% 0%,#1e2a52 0%,#11172e 55%,#0b0f1f 100%);',
    '  border:1px solid rgba(129,140,248,.25);border-radius:20px;position:relative;overflow:hidden}',
    '.nhunt-root *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}',
    '.nhunt-head{display:flex;align-items:center;gap:10px;margin-bottom:4px}',
    '.nhunt-emoji{font-size:30px;line-height:1}',
    '.nhunt-title{font-size:22px;font-weight:800;margin:0}',
    '.nhunt-sub{font-size:13px;color:#a5b4fc;margin:2px 0 0}',
    '.nhunt-presence{margin-inline-start:auto;font-size:11px;color:#94a3b8;background:rgba(148,163,184,.12);',
    '  border:1px solid rgba(148,163,184,.25);padding:4px 9px;border-radius:999px;white-space:nowrap}',
    '.nhunt-presence.nhunt-on{color:#6ee7b7;border-color:rgba(110,231,183,.4)}',
    '.nhunt-card{background:rgba(255,255,255,.05);border:1px solid rgba(148,163,184,.18);border-radius:14px;padding:10px 12px;margin-top:10px}',
    '.nhunt-label{font-size:12px;color:#a5b4fc;font-weight:700;margin-bottom:8px}',
    '.nhunt-modes{display:flex;gap:8px}',
    '.nhunt-mode-btn{flex:1;appearance:none;border:1px solid rgba(148,163,184,.35);background:rgba(15,23,42,.6);color:#cbd5e1;',
    '  font:inherit;font-size:16px;font-weight:800;padding:11px 6px;border-radius:12px;cursor:pointer;transition:all .15s}',
    '.nhunt-mode-btn small{display:block;font-size:11px;font-weight:600;color:#94a3b8;margin-top:2px}',
    '.nhunt-mode-btn.nhunt-sel{background:linear-gradient(135deg,#4f46e5,#0891b2);border-color:#67e8f9;color:#fff;',
    '  box-shadow:0 4px 18px rgba(79,70,229,.45)}',
    '.nhunt-mode-btn.nhunt-sel small{color:#cffafe}',
    '.nhunt-mode-btn:disabled{cursor:default;opacity:.85}',
    '.nhunt-stats{display:flex;gap:8px;margin-top:10px}',
    '.nhunt-stat{flex:1;background:rgba(255,255,255,.05);border:1px solid rgba(148,163,184,.18);border-radius:14px;',
    '  padding:8px 4px;text-align:center;min-width:0}',
    '.nhunt-stat .nhunt-k{font-size:11px;color:#94a3b8;font-weight:700}',
    '.nhunt-stat .nhunt-v{font-size:24px;font-weight:900;line-height:1.25;font-variant-numeric:tabular-nums}',
    '.nhunt-target-v{color:#67e8f9}',
    '.nhunt-bar-row{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:11px;font-weight:700;color:#cbd5e1}',
    '.nhunt-bar-row .nhunt-who{width:44px;flex:none}',
    '.nhunt-bar{flex:1;height:10px;border-radius:999px;background:rgba(148,163,184,.18);overflow:hidden}',
    '.nhunt-fill{height:100%;width:0%;border-radius:999px;transition:width .18s ease}',
    '.nhunt-fill-me{background:linear-gradient(90deg,#22d3ee,#34d399)}',
    '.nhunt-fill-opp{background:linear-gradient(90deg,#f472b6,#fb923c)}',
    '.nhunt-pct{width:38px;flex:none;text-align:left;font-variant-numeric:tabular-nums;color:#94a3b8}',
    '.nhunt-action{width:100%;appearance:none;border:0;font:inherit;font-size:17px;font-weight:900;color:#fff;cursor:pointer;',
    '  padding:14px;border-radius:14px;margin-top:12px;background:linear-gradient(135deg,#4f46e5,#0891b2);',
    '  box-shadow:0 6px 22px rgba(79,70,229,.45);transition:transform .1s,opacity .15s}',
    '.nhunt-action:active{transform:scale(.98)}',
    '.nhunt-action:disabled{opacity:.55;cursor:default;box-shadow:none}',
    '.nhunt-note{font-size:12.5px;color:#a5b4fc;text-align:center;margin-top:9px;min-height:17px;line-height:1.5}',
    '.nhunt-grid{display:grid;gap:7px;margin-top:12px}',
    '.nhunt-grid.nhunt-cols5{grid-template-columns:repeat(5,1fr)}',
    '.nhunt-grid.nhunt-cols10{grid-template-columns:repeat(10,1fr);gap:4px}',
    '.nhunt-cell{appearance:none;border:1px solid rgba(129,140,248,.35);background:linear-gradient(160deg,#1e293b,#141c33);',
    '  color:#e2e8f0;font:inherit;font-weight:800;font-size:18px;border-radius:10px;cursor:pointer;padding:0;',
    '  aspect-ratio:5/4;display:flex;align-items:center;justify-content:center;font-variant-numeric:tabular-nums;',
    '  transition:background .15s,color .15s,opacity .15s,transform .08s;user-select:none}',
    '.nhunt-cols10 .nhunt-cell{font-size:13.5px;border-radius:7px;aspect-ratio:1/1.08}',
    '.nhunt-cell:active{transform:scale(.93)}',
    '.nhunt-cell:disabled{cursor:default}',
    '.nhunt-cell.nhunt-done{background:linear-gradient(160deg,#065f46,#047857);border-color:#34d399;color:#a7f3d0;opacity:.45}',
    '.nhunt-cell.nhunt-wrong{background:linear-gradient(160deg,#7f1d1d,#b91c1c)!important;border-color:#f87171;color:#fff;',
    '  animation:nhunt-shake .32s ease}',
    '.nhunt-placeholder{grid-column:1/-1;text-align:center;color:#94a3b8;font-size:14px;line-height:1.8;',
    '  border:1.5px dashed rgba(148,163,184,.35);border-radius:14px;padding:34px 14px}',
    '.nhunt-result{display:none;text-align:center}',
    '.nhunt-result.nhunt-show{display:block}',
    '.nhunt-result .nhunt-big{font-size:21px;font-weight:900;line-height:1.5}',
    '.nhunt-result .nhunt-times{font-size:13.5px;color:#cbd5e1;margin-top:6px;line-height:1.9;font-variant-numeric:tabular-nums}',
    '.nhunt-count{position:absolute;inset:0;display:none;align-items:center;justify-content:center;z-index:5;',
    '  background:rgba(7,10,22,.55);backdrop-filter:blur(2px)}',
    '.nhunt-count.nhunt-show{display:flex}',
    '.nhunt-count span{font-size:96px;font-weight:900;color:#67e8f9;text-shadow:0 0 44px rgba(34,211,238,.65);',
    '  animation:nhunt-pop .65s ease}',
    '@keyframes nhunt-shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}',
    '@keyframes nhunt-pop{0%{transform:scale(1.55);opacity:0}35%{transform:scale(1);opacity:1}100%{transform:scale(.94);opacity:.92}}',
    '@media (max-width:360px){.nhunt-root{padding:12px 9px 15px}.nhunt-cell{font-size:16px}',
    '  .nhunt-cols10 .nhunt-cell{font-size:12px}.nhunt-stat .nhunt-v{font-size:21px}}'
  ].join('\n');

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffled(total, seed) {
    var rand = mulberry32(seed);
    var arr = [];
    for (var i = 1; i <= total; i++) arr.push(i);
    for (var j = arr.length - 1; j > 0; j--) {
      var k = Math.floor(rand() * (j + 1));
      var tmp = arr[j]; arr[j] = arr[k]; arr[k] = tmp;
    }
    return arr;
  }

  function fmtTime(ms) {
    if (ms == null || !isFinite(ms)) return '—';
    var s = ms / 1000;
    var m = Math.floor(s / 60);
    var rest = s - m * 60;
    return m + ':' + (rest < 10 ? '0' : '') + rest.toFixed(1);
  }

  window.HD_GAMES = window.HD_GAMES || [];
  window.HD_GAMES.push({
    id: 'number-hunt',
    name: 'Number hunt',
    nameAr: 'صيد الأرقام',
    emoji: '🔢',
    kind: 'race',

    mount: function (container, api) {
      var isHost = !!(api && api.isHost);
      var destroyed = false;

      /* ---------------- state ---------------- */
      var mode = 50;                 // 50 | 100 (host-authoritative)
      var phase = 'setup';           // setup | countdown | playing | waiting-finish | ended
      var localReady = false;
      var peerReady = false;
      var peerSeen = false;
      var startId = null;
      var next = 1;                  // next number I must tap
      var oppNext = 1;               // next number the opponent must tap
      var mistakes = 0;
      var startPerf = 0;
      var myFinish = null;           // { elapsedMs, mistakes }
      var oppFinish = null;          // { elapsedMs, mistakes }
      var endSent = false;
      var handledResets = {};

      var timers = [];
      var clockTimer = null;
      var listeners = [];
      var unsubscribe = null;

      /* ---------------- DOM helpers ---------------- */
      function el(tag, cls, text) {
        var node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text != null) node.textContent = text;
        return node;
      }
      function on(node, event, fn) {
        node.addEventListener(event, fn);
        listeners.push([node, event, fn]);
      }
      function later(fn, ms) {
        var id = setTimeout(function () {
          timers = timers.filter(function (t) { return t !== id; });
          if (!destroyed) fn();
        }, ms);
        timers.push(id);
        return id;
      }
      function clearTimers() {
        timers.forEach(function (id) { clearTimeout(id); });
        timers = [];
        if (clockTimer != null) { clearInterval(clockTimer); clockTimer = null; }
      }
      function setStatus(text) {
        try { if (api && api.setStatus) api.setStatus(text); } catch (e) { /* host UI is optional */ }
      }
      function send(obj) {
        try { if (api && api.send) api.send(obj); } catch (e) { /* peer may not be connected yet; hello re-syncs */ }
      }

      /* ---------------- build UI ---------------- */
      var style = el('style');
      style.textContent = CSS;

      var root = el('div', 'nhunt-root');
      root.setAttribute('dir', 'rtl');
      root.setAttribute('lang', 'ar');

      var head = el('div', 'nhunt-head');
      head.appendChild(el('span', 'nhunt-emoji', '🔢'));
      var headText = el('div');
      headText.appendChild(el('h2', 'nhunt-title', 'صيد الأرقام'));
      headText.appendChild(el('p', 'nhunt-sub', 'اضغط الأرقام بالترتيب بأسرع ما يمكن… الأسرع يكسب!'));
      head.appendChild(headText);
      var presence = el('span', 'nhunt-presence', 'بانتظار الخصم…');
      head.appendChild(presence);
      root.appendChild(head);

      // Mode picker (host chooses; guest sees the synced choice)
      var modeCard = el('div', 'nhunt-card');
      var modeLabel = el('div', 'nhunt-label',
        isHost ? 'اختر نطاق الأرقام (أنت المضيف)' : 'نطاق الأرقام (يختاره المضيف)');
      modeCard.appendChild(modeLabel);
      var modesRow = el('div', 'nhunt-modes');
      var modeBtns = {};
      [50, 100].forEach(function (m) {
        var b = el('button', 'nhunt-mode-btn');
        b.setAttribute('type', 'button');
        b.appendChild(el('span', null, 'من 1 إلى ' + m));
        b.appendChild(el('small', null, m === 50 ? 'جولة سريعة ⚡' : 'التحدي الكبير 🔥'));
        on(b, 'click', function () { pickMode(m); });
        modeBtns[m] = b;
        modesRow.appendChild(b);
      });
      modeCard.appendChild(modesRow);
      root.appendChild(modeCard);

      // Stats: target / clock / mistakes
      var stats = el('div', 'nhunt-stats');
      function stat(label, valueCls, initial) {
        var box = el('div', 'nhunt-stat');
        box.appendChild(el('div', 'nhunt-k', label));
        var v = el('div', 'nhunt-v ' + (valueCls || ''), initial);
        box.appendChild(v);
        stats.appendChild(box);
        return v;
      }
      var targetVal = stat('الرقم التالي 🎯', 'nhunt-target-v', '1');
      var clockVal = stat('الوقت ⏱️', '', '0:00.0');
      var mistakesVal = stat('أخطاء ❌', '', '0');
      root.appendChild(stats);

      // Progress bars
      function barRow(who, fillCls) {
        var row = el('div', 'nhunt-bar-row');
        row.appendChild(el('span', 'nhunt-who', who));
        var bar = el('div', 'nhunt-bar');
        var fill = el('div', 'nhunt-fill ' + fillCls);
        bar.appendChild(fill);
        row.appendChild(bar);
        var pct = el('span', 'nhunt-pct', '0٪');
        row.appendChild(pct);
        root.appendChild(row);
        return { fill: fill, pct: pct };
      }
      var myBar = barRow('أنت 🏃', 'nhunt-fill-me');
      var oppBar = barRow('الخصم 🏃', 'nhunt-fill-opp');

      var actionBtn = el('button', 'nhunt-action', 'أنا جاهز ✓');
      actionBtn.setAttribute('type', 'button');
      root.appendChild(actionBtn);

      var note = el('div', 'nhunt-note', '');
      root.appendChild(note);

      var resultCard = el('div', 'nhunt-card nhunt-result');
      var resultBig = el('div', 'nhunt-big', '');
      var resultTimes = el('div', 'nhunt-times', '');
      resultCard.appendChild(resultBig);
      resultCard.appendChild(resultTimes);
      root.appendChild(resultCard);

      var grid = el('div', 'nhunt-grid nhunt-cols5');
      root.appendChild(grid);

      var countOverlay = el('div', 'nhunt-count');
      var countNum = el('span', null, '3');
      countOverlay.appendChild(countNum);
      root.appendChild(countOverlay);

      container.appendChild(style);
      container.appendChild(root);

      /* ---------------- rendering ---------------- */
      function renderMode() {
        [50, 100].forEach(function (m) {
          var b = modeBtns[m];
          if (m === mode) b.classList.add('nhunt-sel'); else b.classList.remove('nhunt-sel');
          b.disabled = !isHost || phase !== 'setup' || localReady;
        });
        grid.className = 'nhunt-grid ' + (mode === 100 ? 'nhunt-cols10' : 'nhunt-cols5');
      }

      function renderBars() {
        var mine = Math.min(100, Math.round(((next - 1) / mode) * 100));
        var opp = Math.min(100, Math.round(((oppNext - 1) / mode) * 100));
        myBar.fill.style.width = mine + '%';
        myBar.pct.textContent = mine + '٪';
        oppBar.fill.style.width = opp + '%';
        oppBar.pct.textContent = opp + '٪';
      }

      function renderStats() {
        targetVal.textContent = next > mode ? '✔' : String(next);
        mistakesVal.textContent = String(mistakes);
        renderBars();
      }

      function showPlaceholder() {
        grid.innerHTML = '';
        var ph = el('div', 'nhunt-placeholder',
          'ستظهر الأرقام مخلوطة هنا عند الانطلاق 🔀\nاضغطها بالترتيب من 1 إلى ' + mode);
        grid.appendChild(ph);
      }

      function renderSetupNote() {
        if (phase !== 'setup') return;
        if (localReady && peerReady) note.textContent = 'الكل جاهز… جارٍ بدء العد التنازلي!';
        else if (localReady) note.textContent = 'أنت جاهز ✓ بانتظار أن يضغط الخصم «أنا جاهز»…';
        else if (peerReady) note.textContent = 'الخصم جاهز وينتظرك! اضغط «أنا جاهز» للبدء 🏁';
        else note.textContent = isHost
          ? 'اختر النطاق ثم اضغط «أنا جاهز» — سيبدأ العدّ عندما يجهز الطرفان.'
          : 'بانتظار المضيف… اضغط «أنا جاهز» عندما تكون مستعدًا.';
        setStatus(localReady ? 'جاهز — بانتظار الخصم' : 'صيد الأرقام: اضغط «أنا جاهز»');
      }

      function renderAction() {
        if (phase === 'setup') {
          actionBtn.style.display = '';
          actionBtn.disabled = localReady;
          actionBtn.textContent = localReady ? 'جاهز ✓ بانتظار الخصم…' : 'أنا جاهز ✓';
        } else if (phase === 'ended' || phase === 'waiting-finish') {
          actionBtn.style.display = '';
          actionBtn.disabled = false;
          actionBtn.textContent = 'جولة جديدة 🔄';
        } else {
          actionBtn.style.display = 'none';
        }
        renderMode();
      }

      /* ---------------- game flow ---------------- */
      function pickMode(m) {
        if (!isHost || phase !== 'setup' || localReady || m === mode) { renderMode(); return; }
        mode = m;
        send({ type: 'nh:mode', mode: mode });
        showPlaceholder();
        renderStats();
        renderSetupNote();
        renderAction();
      }

      function pressReady() {
        if (phase !== 'setup' || localReady) return;
        localReady = true;
        send({ type: 'nh:ready', mode: mode });
        renderAction();
        renderSetupNote();
        maybeStart();
      }

      function maybeStart() {
        // Only the host starts the round, and only once both sides are ready.
        if (!isHost || phase !== 'setup' || !localReady || !peerReady) return;
        var seed = Math.floor(Math.random() * 2147483647);
        var id = Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e9).toString(36);
        send({ type: 'nh:start', mode: mode, seed: seed, startId: id });
        beginCountdown(mode, seed, id);
      }

      function buildGrid(seed) {
        grid.innerHTML = '';
        grid.className = 'nhunt-grid ' + (mode === 100 ? 'nhunt-cols10' : 'nhunt-cols5');
        shuffled(mode, seed).forEach(function (n) {
          var cell = el('button', 'nhunt-cell', String(n));
          cell.setAttribute('type', 'button');
          cell.setAttribute('aria-label', 'رقم ' + n);
          cell.disabled = true; // enabled at "go"
          on(cell, 'click', function () { tap(n, cell); });
          grid.appendChild(cell);
        });
      }

      function setCellsEnabled(enabled) {
        for (var i = 0; i < grid.children.length; i++) {
          var c = grid.children[i];
          if (c.classList.contains('nhunt-cell') && !c.classList.contains('nhunt-done')) {
            c.disabled = !enabled;
          }
        }
      }

      function beginCountdown(roundMode, seed, id) {
        if (phase === 'countdown' || phase === 'playing') return;
        if (id && id === startId) return; // duplicate start
        mode = roundMode;
        startId = id;
        phase = 'countdown';
        next = 1; oppNext = 1; mistakes = 0;
        myFinish = null; oppFinish = null; endSent = false;
        resultCard.classList.remove('nhunt-show');
        buildGrid(seed);
        renderStats();
        renderAction();
        clockVal.textContent = '0:00.0';
        note.textContent = 'استعد… اضغط الأرقام بالترتيب من 1 إلى ' + mode + '!';
        setStatus('صيد الأرقام: العد التنازلي بدأ');

        countOverlay.classList.add('nhunt-show');
        ['3', '2', '1'].forEach(function (label, i) {
          later(function () {
            // Re-create the span so the pop animation replays each step.
            countNum.textContent = label;
            countOverlay.innerHTML = '';
            countNum = el('span', null, label);
            countOverlay.appendChild(countNum);
          }, i * 700);
        });
        later(go, 3 * 700);
      }

      function go() {
        phase = 'playing';
        countNum = el('span', null, 'انطلق! 🚀');
        countOverlay.innerHTML = '';
        countOverlay.appendChild(countNum);
        later(function () { countOverlay.classList.remove('nhunt-show'); }, 450);
        setCellsEnabled(true);
        startPerf = performance.now();
        note.textContent = 'انطلق! ابحث عن الرقم 1 ثم تابع بالترتيب 🔍';
        setStatus('صيد الأرقام: جارٍ اللعب — الرقم التالي 1');
        renderAction();
        clockTimer = setInterval(function () {
          if (destroyed || phase !== 'playing') return;
          clockVal.textContent = fmtTime(performance.now() - startPerf);
        }, 100);
      }

      function tap(n, cell) {
        if (destroyed || phase !== 'playing' || cell.disabled) return;
        if (n !== next) {
          // Wrong tap: feedback only, no advance.
          mistakes++;
          mistakesVal.textContent = String(mistakes);
          cell.classList.add('nhunt-wrong');
          later(function () { cell.classList.remove('nhunt-wrong'); }, 360);
          try { if (navigator.vibrate) navigator.vibrate(35); } catch (e) { /* optional */ }
          note.textContent = 'خطأ! الرقم المطلوب الآن هو ' + next + ' 🎯';
          return;
        }
        cell.classList.add('nhunt-done');
        cell.disabled = true;
        next++;
        renderStats();
        if (next > mode) {
          finishLocal();
        } else {
          note.textContent = 'أحسنت! الآن ابحث عن ' + next + ' 🔍';
          setStatus('صيد الأرقام: الرقم التالي ' + next + ' من ' + mode);
          send({ type: 'nh:progress', startId: startId, next: next, total: mode });
        }
      }

      function finishLocal() {
        var elapsed = Math.round(performance.now() - startPerf);
        myFinish = { elapsedMs: elapsed, mistakes: mistakes };
        phase = 'waiting-finish';
        if (clockTimer != null) { clearInterval(clockTimer); clockTimer = null; }
        clockVal.textContent = fmtTime(elapsed);
        setCellsEnabled(false);
        send({ type: 'nh:progress', startId: startId, next: mode + 1, total: mode });
        send({
          type: 'nh:finish', startId: startId, mode: mode,
          elapsedMs: elapsed, mistakes: mistakes
        });
        renderStats();
        renderAction();
        showResult();
      }

      function showResult() {
        resultCard.classList.add('nhunt-show');
        if (myFinish && oppFinish) {
          phase = 'ended';
          var iWin = myFinish.elapsedMs < oppFinish.elapsedMs;
          var draw = myFinish.elapsedMs === oppFinish.elapsedMs;
          resultBig.textContent = draw ? 'تعادل! 🤝 نفس الوقت بالضبط'
            : iWin ? '🎉 فزت! أنت الأسرع في صيد الأرقام'
            : 'خسرت هذه الجولة 😅 الخصم كان أسرع';
          resultTimes.textContent =
            'وقتك: ' + fmtTime(myFinish.elapsedMs) + ' (أخطاء: ' + myFinish.mistakes + ')' +
            ' — وقت الخصم: ' + fmtTime(oppFinish.elapsedMs) + ' (أخطاء: ' + oppFinish.mistakes + ')';
          note.textContent = 'انتهت الجولة! اضغط «جولة جديدة» للعب مرة أخرى.';
          setStatus(draw ? 'صيد الأرقام: تعادل' : iWin ? 'صيد الأرقام: فزت 🎉' : 'صيد الأرقام: خسرت الجولة');
          renderAction();
          if (!endSent) {
            endSent = true;
            var winner = draw ? 'draw' : (iWin === isHost ? 'host' : 'guest');
            try {
              if (api && api.end) {
                api.end({
                  gameId: 'number-hunt',
                  mode: mode,
                  winner: winner,
                  win: iWin,
                  draw: draw,
                  myTimeMs: myFinish.elapsedMs,
                  opponentTimeMs: oppFinish.elapsedMs,
                  mistakes: myFinish.mistakes,
                  opponentMistakes: oppFinish.mistakes,
                  startId: startId
                });
              }
            } catch (e) { /* host app decides how to record the result */ }
          }
        } else if (myFinish) {
          resultBig.textContent = 'أنهيت في ' + fmtTime(myFinish.elapsedMs) + '! 🏁';
          resultTimes.textContent = 'بانتظار أن ينهي الخصم لتحديد الفائز…';
          note.textContent = 'أحسنت! تقدّم الخصم يظهر في الشريط البرتقالي أعلاه.';
          setStatus('صيد الأرقام: أنهيت — بانتظار الخصم');
        } else if (oppFinish) {
          resultBig.textContent = 'الخصم أنهى في ' + fmtTime(oppFinish.elapsedMs) + '! ⏱️';
          resultTimes.textContent = 'أكمل أرقامك لتُحسم النتيجة بوقتك أنت.';
          note.textContent = 'لا تتوقف — أكمل حتى الرقم ' + mode + '!';
          setStatus('صيد الأرقام: الخصم أنهى — أكمل أرقامك');
        }
      }

      function resetRound(announce) {
        clearTimers();
        phase = 'setup';
        localReady = false;
        peerReady = false;
        next = 1; oppNext = 1; mistakes = 0;
        myFinish = null; oppFinish = null; endSent = false;
        countOverlay.classList.remove('nhunt-show');
        resultCard.classList.remove('nhunt-show');
        clockVal.textContent = '0:00.0';
        showPlaceholder();
        renderStats();
        renderAction();
        renderSetupNote();
        if (announce) {
          send({ type: 'nh:reset', forStartId: startId });
          if (isHost) send({ type: 'nh:mode', mode: mode });
        }
        startId = null;
      }

      on(actionBtn, 'click', function () {
        if (phase === 'setup') pressReady();
        else if (phase === 'ended' || phase === 'waiting-finish') resetRound(true);
      });

      /* ---------------- peer messages ---------------- */
      function markPeerSeen() {
        if (!peerSeen) {
          peerSeen = true;
          presence.textContent = 'الخصم متصل 🟢';
          presence.classList.add('nhunt-on');
        }
      }

      function onMessage(msg) {
        if (destroyed || !msg || typeof msg.type !== 'string') return;
        if (msg.type.indexOf('nh:') !== 0) return;
        markPeerSeen();

        switch (msg.type) {
          case 'nh:hello':
            // Peer (re)joined: re-sync everything it may have missed.
            if (isHost) send({ type: 'nh:mode', mode: mode });
            if (localReady && phase === 'setup') send({ type: 'nh:ready', mode: mode });
            if (phase === 'playing' || phase === 'waiting-finish') {
              send({ type: 'nh:progress', startId: startId, next: next, total: mode });
            }
            if (myFinish) {
              send({
                type: 'nh:finish', startId: startId, mode: mode,
                elapsedMs: myFinish.elapsedMs, mistakes: myFinish.mistakes
              });
            }
            break;

          case 'nh:mode':
            // Host is authoritative; a mode change voids any ready state.
            if (!isHost && (msg.mode === 50 || msg.mode === 100) && phase === 'setup') {
              if (msg.mode !== mode) {
                mode = msg.mode;
                localReady = false;
                showPlaceholder();
                renderStats();
              }
              renderAction();
              renderSetupNote();
            }
            break;

          case 'nh:ready':
            if (phase === 'setup') {
              peerReady = true;
              renderSetupNote();
              maybeStart();
            }
            break;

          case 'nh:start':
            if (!isHost && (msg.mode === 50 || msg.mode === 100) &&
                typeof msg.seed === 'number' && msg.startId) {
              peerReady = true;
              localReady = true;
              beginCountdown(msg.mode, msg.seed, msg.startId);
            }
            break;

          case 'nh:progress':
            if (msg.startId === startId && typeof msg.next === 'number') {
              oppNext = Math.max(oppNext, Math.min(msg.next, mode + 1));
              renderBars();
            }
            break;

          case 'nh:finish':
            if (msg.startId === startId && typeof msg.elapsedMs === 'number' && !oppFinish) {
              oppFinish = {
                elapsedMs: Math.round(msg.elapsedMs),
                mistakes: typeof msg.mistakes === 'number' ? msg.mistakes : 0
              };
              oppNext = mode + 1;
              renderBars();
              showResult();
            }
            break;

          case 'nh:reset': {
            var key = String(msg.forStartId || '');
            if (handledResets[key] && phase === 'setup') break; // duplicate rematch click
            handledResets[key] = true;
            if (phase !== 'setup' || localReady || peerReady) resetRound(false);
            break;
          }
        }
      }

      if (api && api.onMessage) {
        var maybeUnsub = api.onMessage(onMessage);
        if (typeof maybeUnsub === 'function') unsubscribe = maybeUnsub;
      }

      /* ---------------- init ---------------- */
      showPlaceholder();
      renderStats();
      renderAction();
      renderSetupNote();
      send({ type: 'nh:hello' });
      if (isHost) send({ type: 'nh:mode', mode: mode });

      /* ---------------- cleanup ---------------- */
      return function cleanup() {
        if (destroyed) return;
        destroyed = true;
        clearTimers();
        listeners.forEach(function (entry) {
          try { entry[0].removeEventListener(entry[1], entry[2]); } catch (e) { /* already gone */ }
        });
        listeners = [];
        if (unsubscribe) {
          try { unsubscribe(); } catch (e) { /* ignore */ }
          unsubscribe = null;
        }
        if (style.parentNode) style.parentNode.removeChild(style);
        else if (style.remove) style.remove();
        if (root.parentNode) root.parentNode.removeChild(root);
        else if (root.remove) root.remove();
        container.innerHTML = '';
      };
    }
  });
})();
