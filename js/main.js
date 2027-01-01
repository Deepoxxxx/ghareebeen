/* الربط: الشاشات، الاستقبال، النتيجة، شريط الألعاب */
window.App = (function () {
  var screenLanding, screenRoom, msgsEl, typingEl, inputEl, formEl, toastEl;
  var scoreYou, scoreThem, roomLabel, statusEl, statusText;
  var gameBody, gameTitle, gameSub, gamesNav, viewChat, viewGame;
  var scores = { me: 0, them: 0 };
  var soloScores = {};
  var activeGame = null;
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
    viewGame.classList.remove('is-active');
    viewGame.hidden = true;
    viewChat.classList.add('is-active');
    viewChat.hidden = false;
    inputEl.focus({ preventScroll: true });
  }
  function showGameView(id) {
    viewChat.classList.remove('is-active');
    viewChat.hidden = true;
    viewGame.hidden = false;
    viewGame.classList.add('is-active');
    activeGame = id;
    Array.prototype.forEach.call(gamesNav.children, function (c) {
      c.classList.toggle('is-on', c.dataset.game === id);
    });
  }

  function openGameView(id) { showGameView(id); }

  function openGame(id) {
    closePanel();
    showGameView(id);
    GamesEngine.open(id);
  }

  /* ---------- شريط الألعاب ---------- */
  function buildNav() { GamesEngine.buildNav(gamesNav); }
  function markChip(id) { GamesEngine.markChip(id); }
  function disableChip(id) { GamesEngine.disableChip(id); }

  /* ---------- الرسايل ---------- */
  function onSendText(text) {
    var ts = Date.now();
    Chat.add(text, 'mine', ts);
    Net.send({ t: 'chat', text: text, ts: ts });
  }

  function receive(msg) {
    if (!msg || !msg.t) return;
    switch (msg.t) {
      case 'chat':
        Chat.add(msg.text, 'theirs', msg.ts);
        Chat.setTyping(false);
        break;
      case 'typing':
        Chat.setTyping(!!msg.on);
        break;
      case 'gm':
        GamesEngine.receive(msg);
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
      Chat.system('الكلام بيتبعت مباشرة بين الجهازين ومش بيتخزن في أي مكان.');
    } else {
      Chat.system('دخلت الغرفة <b>' + code + '</b>.');
    }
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
    });
    Net.on('close', function () {
      Chat.system('انقطع الاتصال بالطرف التاني');
    });
    Net.on('message', receive);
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
    $('btn-back').onclick = function () { showChat(); };
    var tg = $('games-toggle'); if (tg) tg.onclick = togglePanel;
    var gc = $('games-close'); if (gc) gc.onclick = closePanel;

    gamesReady = GamesEngine.loadAll().then(function (n) {
      buildNav();
      return n;
    });
    var params = new URLSearchParams(location.search);
    var room = params.get('room');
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
    onSendText: onSendText, onWin: onWin, setGameTitle: setGameTitle,
    openGameView: openGameView, openGame: openGame, markChip: markChip, disableChip: disableChip
  };
})();
