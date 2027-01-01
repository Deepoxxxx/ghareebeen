/* الربط: الشاشات، الاستقبال، النتيجة، شريط الألعاب */
window.App = (function () {
  var screenLanding, screenRoom, msgsEl, typingEl, inputEl, formEl, toastEl;
  var scoreYou, scoreThem, roomLabel, statusEl, statusText;
  var gameBody, gameTitle, gameSub, gamesNav, viewChat, viewGame;
  var scores = { me: 0, them: 0 };
  var soloScores = {};
  var activeGame = null;
  var pendingInvite = null;
  var botMode = { on: false, level: 'medium' };
  var started = false;
  var gamesReady = null;

  function $(id) { return document.getElementById(id); }

  function norm(who) {
    if (who === 'host') return Net.isHost ? 'me' : 'them';
    if (who === 'guest') return Net.isHost ? 'them' : 'me';
    return who;
  }

  function renderScore() {
    scoreYou.textContent = scores.me;
    scoreThem.textContent = scores.them;
  }

  function onWin(who) {
    var w = norm(who);
    if (w === 'me') scores.me++; else scores.them++;
    renderScore();
  }

  function setSoloScore(game, side, val) {
    soloScores[game] = soloScores[game] || { mine: null, theirs: null };
    soloScores[game][side] = val;
  }
  function getSoloScore(game, side) {
    return soloScores[game] ? soloScores[game][side] : null;
  }

  function setGameTitle(t) { if (gameTitle) gameTitle.textContent = t; }

  function showHelp(id) {
    var sheet = $('help-sheet');
    if (!sheet) return;
    var name = gameName(id);
    $('help-title').textContent = name;
    $('help-text').textContent = GamesEngine.helpFor(id);
    sheet.hidden = false;
  }
  function hideHelp() {
    var sheet = $('help-sheet');
    if (sheet) sheet.hidden = true;
  }

  /* ---------- الشاشات ---------- */
  function showLanding() {
    screenRoom.classList.remove('is-active');
    screenLanding.classList.add('is-active');
  }
  function showRoom() {
    screenLanding.classList.remove('is-active');
    screenRoom.classList.add('is-active');
  }
  function closePanel() {
    var panel = document.getElementById('games-panel');
    var dock = document.querySelector('.dock');
    if (panel) panel.hidden = true;
    if (dock) dock.classList.remove('open');
    var t = document.getElementById('games-toggle');
    if (t) t.setAttribute('aria-expanded', 'false');
  }
  function togglePanel() {
    var panel = document.getElementById('games-panel');
    var dock = document.querySelector('.dock');
    if (!panel) return;
    var open = panel.hidden;
    panel.hidden = !open;
    if (dock) dock.classList.toggle('open', open);
    var t = document.getElementById('games-toggle');
    if (t) t.setAttribute('aria-expanded', String(open));
  }

  function showChat() {
    closeGame();
    inputEl.focus({ preventScroll: true });
  }
  function closeGame() {
    var stage = document.querySelector('.stage');
    if (stage) stage.classList.remove('split');
    viewGame.hidden = true;
    viewGame.classList.remove('is-active');
    GamesEngine.close();
  }
  function showGameView(id) {
    var stage = document.querySelector('.stage');
    if (stage) stage.classList.add('split');
    viewChat.classList.add('is-active');
    viewChat.hidden = false;
    viewGame.hidden = false;
    viewGame.classList.add('is-active');
    activeGame = id;
    Array.prototype.forEach.call(gamesNav.children, function (c) {
      c.classList.toggle('is-on', c.dataset.game === id);
    });
  }

  function openGameView(id) { showGameView(id); }

  function openGameNow(id, bot) {
    closePanel();
    showGameView(id);
    if (bot || botMode.on) {
      if (GamesEngine.openBot && HD_BOT.supported.indexOf(id) > -1) { GamesEngine.openBot(id, botMode.level); return; }
      if (HD_BOT.scoreFor && !GamesEngine.list().some(function (g) { return g.id === id && g.kind === 'talk'; })) {
        GamesEngine.openBot(id, botMode.level); return;
      }
      Chat.toast('اللعبة دي مالهاش بوت — بتتلعب مع حد تاني');
      GamesEngine.open(id);
      return;
    }
    GamesEngine.open(id);
  }

  function gameName(id) {
    var l = GamesEngine.list();
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i].nameAr;
    return 'لعبة';
  }

  function openGame(id) {
    closePanel();
    if (botMode.on) { openGameNow(id, true); return; }
    if (!Net.connected) {
      pendingInvite = id;
      Chat.invite(gameName(id), 'sent');
      Chat.toast('مش متصل — هبعت الدعوة أول ما يدخل');
      return;
    }
    Chat.invite(gameName(id), 'sent');
    Net.send({ t: 'invite', game: id });
  }

  function onInvite(msg) {
    closePanel();
    Chat.invite(gameName(msg.game), 'received', function () {
      Net.send({ t: 'invite-ok', game: msg.game });
      openGameNow(msg.game);
    }, function () {
      Net.send({ t: 'invite-no', game: msg.game });
    });
  }

  /* ---------- شريط الألعاب ---------- */
  function buildNav() { GamesEngine.buildNav(gamesNav); }
  function markChip(id) { GamesEngine.markChip(id); }
  function disableChip(id) { GamesEngine.disableChip(id); }

  /* ---------- حفظ المحادثة على الجهاز ---------- */
  function histKey(code) { return 'hd_hist_' + String(code || '').toUpperCase(); }

  function saveMsg(rec) {
    if (!Net.code || !rec || !rec.id) return;
    try {
      var k = histKey(Net.code);
      var arr = histLoad();
      for (var i = 0; i < arr.length; i++) if (arr[i].id === rec.id) return;
      arr.push(rec);
      if (arr.length > 120) arr = arr.slice(-120);
      localStorage.setItem(k, JSON.stringify(arr));
    } catch (e) {}
  }

  function histLoad() {
    try {
      var a = JSON.parse(localStorage.getItem(histKey(Net.code)) || '[]') || [];
      var seen = {}, out = [];
      a.forEach(function (r) { if (r && r.id && !seen[r.id]) { seen[r.id] = 1; out.push(r); } });
      return out;
    } catch (e) { return []; }
  }
  function histSave(list) {
    try { localStorage.setItem(histKey(Net.code), JSON.stringify(list.slice(-200))); } catch (e) {}
  }
  function histMerge(incoming) {
    var mine = histLoad(), seen = {}, out = [];
    mine.forEach(function (r) { if (r && r.id && !seen[r.id]) { seen[r.id] = 1; out.push(r); } });
    (incoming || []).forEach(function (r) {
      if (!r || !r.id) return;
      if (!seen[r.id]) { seen[r.id] = 1; out.push({ id: r.id, text: r.text, who: r.who === 'mine' ? 'theirs' : 'mine', ts: r.ts, reply: r.reply || null }); }
    });
    var cutoff = Date.now() - 7 * 24 * 3600 * 1000;
    out = out.filter(function (r) { return !r.ts || r.ts >= cutoff; });
    out.sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
    if (out.length > 200) out = out.slice(-200);
    histSave(out);
    return out;
  }

  function restoreHistory(code) {
    try {
      var arr = JSON.parse(localStorage.getItem(histKey(code)) || '[]');
      if (!arr.length) return;
      Chat.system('رجّعت آخر ' + arr.length + ' رسالة من المحادثة');
      arr.forEach(function (r) {
        Chat.add(r.text, r.who, r.ts, r.id, r.reply || null);
      });
    } catch (e) {}
  }

  /* ---------- الصور ---------- */
  var imgBuf = {};

  function compress(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var max = 1000, w = img.width, h = img.height;
        if (w > h && w > max) { h = Math.round(h * max / w); w = max; }
        else if (h >= w && h > max) { w = Math.round(w * max / h); h = max; }
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        var q = 0.72, data = c.toDataURL('image/jpeg', q);
        while (data.length > 190000 && q > 0.35) { q -= 0.1; data = c.toDataURL('image/jpeg', q); }
        URL.revokeObjectURL(url);
        resolve({ data: data, w: w, h: h });
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('bad image')); };
      img.src = url;
    });
  }

  function sendImage(data, w, h) {
    var id = 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var b64 = String(data).indexOf(',') > -1 ? String(data).split(',')[1] : String(data);
    Chat.addImage(data, 'mine', { w: w, h: h });
    var CH = 6000, parts = Math.ceil(b64.length / CH);
    Net.send({ t: 'img', a: 'start', id: id, w: w, h: h, n: parts, mime: 'image/jpeg' });
    for (var i = 0; i < parts; i++) {
      Net.send({ t: 'img', a: 'part', id: id, i: i, d: b64.slice(i * CH, (i + 1) * CH) });
    }
    Net.send({ t: 'img', a: 'end', id: id });
  }

  function receiveImage(msg) {
    if (msg.a === 'start') {
      imgBuf[msg.id] = { n: msg.n, parts: new Array(msg.n), w: msg.w, h: msg.h, mime: msg.mime || 'image/jpeg' };
      return;
    }
    if (msg.a === 'part') {
      var b = imgBuf[msg.id];
      if (b) b.parts[msg.i] = msg.d;
      return;
    }
    if (msg.a === 'end') {
      var buf = imgBuf[msg.id];
      if (!buf) return;
      delete imgBuf[msg.id];
      var ok = buf.parts.every(function (p) { return typeof p === 'string'; });
      if (!ok) { Chat.toast('وصلت صورة ناقصة'); return; }
      Chat.addImage('data:' + buf.mime + ';base64,' + buf.parts.join(''), 'theirs', { w: buf.w, h: buf.h });
    }
  }

  /* ---------- الرسايل ---------- */
  function onSendText(text) {
    var ts = Date.now();
    var id = 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var rep = Chat.getReply();
    var payload = { t: 'chat', text: text, ts: ts, id: id };
    if (rep) payload.reply = { id: rep.id, text: rep.text, who: rep.who === 'mine' ? 'mine' : 'theirs' };
    Chat.add(text, 'mine', ts, id, payload.reply);
    Net.send(payload);
    saveMsg({ id: id, text: text, who: 'mine', ts: ts, reply: payload.reply || null });
    Chat.clearReply();
  }

  function onReact(mid, emoji) {
    Net.send({ t: 'react', id: mid, emoji: emoji });
  }

  function receive(msg) {
    if (!msg || !msg.t) return;
    switch (msg.t) {
      case 'chat':
        var rep = msg.reply ? {
          id: msg.reply.id,
          text: msg.reply.text,
          who: msg.reply.who === 'mine' ? 'mine' : 'theirs'
        } : null;
        Chat.add(msg.text, 'theirs', msg.ts, msg.id, rep);
        saveMsg({ id: msg.id, text: msg.text, who: 'theirs', ts: msg.ts, reply: rep });
        Chat.setTyping(false);
        break;
      case 'react':
        Chat.react(msg.id, msg.emoji, 'theirs');
        break;
      case 'hist':
        var merged = histMerge(msg.msgs);
        Chat.replay(merged);
        Chat.system('اتزامنت المحادثة (' + merged.length + ' رسالة)');
        break;
      case 'invite':
        onInvite(msg);
        break;
      case 'invite-ok':
        Chat.system('اتفقوا على <b>' + gameName(msg.game) + '</b> — اللعبة بتبدأ');
        openGameNow(msg.game);
        break;
      case 'invite-no':
        Chat.system('الطرف التاني رفض لعبة <b>' + gameName(msg.game) + '</b>');
        break;
      case 'typing':
        Chat.setTyping(!!msg.on);
        break;
      case 'gm':
        GamesEngine.receive(msg);
        break;
      case 'img':
        receiveImage(msg);
        break;
      case 'bye':
        Chat.system('الطرف التاني خرج من الغرفة');
        Chat.toast('الطرف التاني خرج');
        break;
    }
  }

  /* ---------- دخول الغرفة ---------- */
  function enterRoom(role, code) {
    if (!started) { started = true; }
    roomLabel.textContent = code || '-----';
    showRoom();
    if (gamesReady) gamesReady.then(buildNav); else buildNav();
    Chat.clear();
    if (role === 'host') {
      Chat.system('الغرفة اتفتحت. ابعت الكود <b>' + code + '</b> أو اللينك لصاحبك.');
      Chat.system('الكلام بيتبعت مباشرة بين الجهازين، والنسخة اللي على جهازك بس هي اللي محفوظة.');
    } else {
      Chat.system('دخلت الغرفة <b>' + code + '</b>.');
    }
    restoreHistory(code);
  }

  function share() {
    var link = location.origin + location.pathname + '?room=' + (Net.code || '');
    var txt = link;
    if (navigator.share) {
      navigator.share({ title: 'غريبين', text: 'تعال نلعب', url: link }).catch(function () {});
      return;
    }
    copy(txt);
  }
  function copy(text) {
    function ok() { Chat.toast('اتنسخ ✓'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok).catch(fallback);
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); ok(); } catch (e) { Chat.toast(text); }
      document.body.removeChild(ta);
    }
  }

  /* ---------- التهيئة ---------- */
  function init() {
    screenLanding = $('screen-landing'); screenRoom = $('screen-room');
    msgsEl = $('msgs'); typingEl = $('typing'); inputEl = $('msg-input'); formEl = $('composer'); toastEl = $('toast');
    scoreYou = $('score-you'); scoreThem = $('score-them');
    roomLabel = $('room-code-label'); statusEl = $('status'); statusText = $('status-text');
    gameBody = $('game-body'); gameTitle = $('game-title'); gameSub = $('game-sub');
    gamesNav = $('games'); viewChat = $('view-chat'); viewGame = $('view-game');

    Chat.init({ msgs: msgsEl, typing: typingEl, input: inputEl, form: formEl, toast: toastEl });
    GamesEngine.initUI({ body: gameBody, status: gameSub, title: gameTitle });

    Net.on('status', function (s) {
      statusEl.dataset.state = s.state;
      statusText.textContent = s.text;
    });
    Net.on('code', function (d) {
      roomLabel.textContent = d.code;
      Chat.system('لينك الغرفة: <b>' + d.link + '</b>');
    });
    Net.on('open', function () {
      Chat.system('اتصلتوا ✓ ابدأ اتكلم أو العب');
      Chat.setTyping(false);
      try {
        var hist = histLoad();
        if (hist.length) Net.send({ t: 'hist', msgs: hist.map(function (r) { return { id: r.id, text: r.text, who: r.who, ts: r.ts, reply: r.reply }; }) });
      } catch (e) {}
      if (hadDrop) {
        hadDrop = false;
        Chat.system('رجعتوا للاتصال ✓');
        Chat.toast('الاتصال رجع');
      }
      if (pendingInvite) {
        var g = pendingInvite; pendingInvite = null;
        Net.send({ t: 'invite', game: g });
      }
    });
    var hadDrop = false;
    Net.on('close', function () {
      hadDrop = true;
      Chat.system('انقطع الاتصال — بنحاول نرجع تلقائي…');
    });
    Net.on('message', receive);
    Net.on('promoted', function () {
      Chat.system('الطرف التاني خرج — الغرفة شغالة عندك. لو رجع بنفس الكود هيدخل عادي.');
      Chat.toast('انت بقيت صاحب الغرفة');
    });
    Net.on('error', function (e) {
      if (!Net.connected) { Chat.toast(e.message); showLandingError(e.message); }
    });

    $('btn-create').onclick = function () {
      clearLandingError();
      Net.host();
      enterRoom('host', Net.code);
    };
    $('join-form').onsubmit = function (e) {
      e.preventDefault();
      var code = ($('join-code').value || '').toUpperCase().trim();
      if (code.length < 4) { showLandingError('اكتب الكود (٤–٦ حروف)'); return; }
      clearLandingError();
      Net.join(code);
      enterRoom('guest', code);
    };
    $('btn-share').onclick = share;
    $('btn-exit').onclick = function () {
      if (!confirm('تخرج من الغرفة؟')) return;
      Net.leave();
      location.href = location.pathname;
    };
    $('btn-back').onclick = function () { closeGame(); };
    var sp = $('splitter');
    if (sp) {
      var stageEl = document.querySelector('.stage');
      var dragging = false;
      function onMove(e) {
        if (!dragging || !stageEl) return;
        var r = stageEl.getBoundingClientRect();
        var h = Math.min(Math.max((e.clientY || 0) - r.top, 140), r.height * 0.74);
        stageEl.style.setProperty('--game-h', Math.round(h) + 'px');
        e.preventDefault();
      }
      function onUp() {
        dragging = false;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
      }
      sp.addEventListener('pointerdown', function (e) {
        dragging = true;
        window.addEventListener('pointermove', onMove, { passive: false });
        window.addEventListener('pointerup', onUp);
        e.preventDefault();
      });
    }
    var EMOJI_LIST = ['😀','😂','🥹','😍','😘','😎','🤔','😅','🙃','😴','😢','😡','🥳','😇','🤯','😱','👍','👎','👏','🙏','💪','🤝','✌️','👌','❤️','🧡','💚','💙','💜','🖤','🔥','✨','🎉','🎮','⚡','🌙','☀️','🍕','☕','🎵','💯','🤍','😮','😳','🤗'];
    var emojiPanel = $('emoji-panel');
    var emojiBtn = $('btn-emoji');
    if (emojiPanel && emojiBtn) {
      EMOJI_LIST.forEach(function (em) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = em;
        b.onclick = function () {
          var inp = $('msg-input');
          var start = inp.selectionStart == null ? inp.value.length : inp.selectionStart;
          var end = inp.selectionEnd == null ? inp.value.length : inp.selectionEnd;
          inp.value = inp.value.slice(0, start) + em + inp.value.slice(end);
          inp.selectionStart = inp.selectionEnd = start + em.length;
          inp.focus({ preventScroll: true });
        };
        emojiPanel.appendChild(b);
      });
      emojiBtn.onclick = function (e) {
        e.stopPropagation();
        var open = emojiPanel.hidden;
        emojiPanel.hidden = !open;
        emojiBtn.classList.toggle('on', open);
        if (open) { closePanel(); }
      };
      document.addEventListener('pointerdown', function (e) {
        if (!emojiPanel.hidden && !emojiPanel.contains(e.target) && e.target !== emojiBtn && !emojiBtn.contains(e.target)) {
          emojiPanel.hidden = true; emojiBtn.classList.remove('on');
        }
      });
    }
    var imgIn = $('img-input');
    $('btn-img').onclick = function () { if (!Net.connected) { Chat.toast('مستني الطرف التاني يدخل الأول'); return; } imgIn.click(); };
    imgIn.onchange = function () {
      var f = imgIn.files && imgIn.files[0];
      imgIn.value = '';
      if (!f) return;
      if (!/^image\//.test(f.type)) { Chat.toast('اختار صورة'); return; }
      compress(f).then(function (r) { sendImage(r.data, r.w, r.h); })
        .catch(function () { Chat.toast('مش عارف أقرا الصورة دي'); });
    };
    var vx = $('viewer-x'), vw = $('viewer');
    if (vx) vx.onclick = function () { vw.hidden = true; };
    if (vw) vw.onclick = function (e) { if (e.target === vw) vw.hidden = true; };
    var botSheet = $('bot-sheet');
    var botBtn = $('btn-bot');
    if (botBtn) botBtn.onclick = function () {
      try { botMode.level = localStorage.getItem('hd_bot_level') || 'medium'; } catch (e) {}
      document.querySelectorAll('.bot-levels button').forEach(function (b) {
        b.classList.toggle('on', b.dataset.level === botMode.level);
      });
      botSheet.hidden = false;
    };
    var bx = $('bot-x'); if (bx) bx.onclick = function () { botSheet.hidden = true; };
    if (botSheet) botSheet.onclick = function (e) { if (e.target === botSheet) botSheet.hidden = true; };
    document.querySelectorAll('.bot-levels button').forEach(function (b) {
      b.onclick = function () {
        botMode.level = b.dataset.level; botMode.on = true;
        try { localStorage.setItem('hd_bot_level', botMode.level); } catch (e) {}
        document.querySelectorAll('.bot-levels button').forEach(function (x) { x.classList.toggle('on', x === b); });
        botSheet.hidden = true;
        Chat.toast('بوت ' + (botMode.level === 'easy' ? 'سهل' : botMode.level === 'hard' ? 'صعب' : 'متوسط') + ' — اختار لعبة');
      };
    });
    var bo = $('bot-off');
    if (bo) bo.onclick = function () { botMode.on = false; botSheet.hidden = true; Chat.toast('البوت اتقفل'); };
    var hx = $('help-x'); if (hx) hx.onclick = hideHelp;
    var hs = $('help-sheet'); if (hs) hs.onclick = function (e) { if (e.target === hs) hideHelp(); };
    var gh = $('game-help');
    if (gh) gh.onclick = function () { if (GamesEngine.current()) showHelp(GamesEngine.current()); };
    var rbc = $('rb-cancel'); if (rbc) rbc.onclick = function () { Chat.clearReply(); };
    var tg = $('games-toggle'); if (tg) tg.onclick = togglePanel;
    var gc = $('games-close'); if (gc) gc.onclick = closePanel;

    gamesReady = GamesEngine.loadAll().then(function (n) {
      buildNav();
      return n;
    });
    var params = new URLSearchParams(location.search);
    var room = params.get('room');
    if (!room) {
      var saved = null;
      try { saved = localStorage.getItem('hd_room'); } catch (e) {}
      var savedRole = null;
      try { savedRole = localStorage.getItem('hd_role'); } catch (e) {}
      if (saved && /^[A-Z0-9]{4,6}$/.test(saved)) {
        $('join-code').value = saved;
        if (savedRole === 'guest') {
          Net.join(saved);
          enterRoom('guest', saved);
        } else {
          Net.host(saved);
          enterRoom('host', saved);
        }
        return;
      }
    }
    if (room) {
      $('join-code').value = room.toUpperCase();
      Net.join(room);
      enterRoom('guest', room.toUpperCase());
    }
  }

  function showLandingError(m) {
    var e = $('landing-error');
    if (!e) return;
    e.textContent = m; e.hidden = false;
  }
  function clearLandingError() {
    var e = $('landing-error');
    if (e) { e.hidden = true; e.textContent = ''; }
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    onSendText: onSendText, onReact: onReact, onWin: onWin, setGameTitle: setGameTitle,
    openGameView: openGameView, openGame: openGame, isBot: function () { return botMode.on; }, showHelp: showHelp, markChip: markChip, disableChip: disableChip
  };
})();
