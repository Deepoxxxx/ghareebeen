/* الاتصال: PeerJS cloud — غرفة بين اتنين، مفيش سيرفر خاص ومفيش تخزين */
window.Net = (function () {
  var ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var PREFIX = 'tsr-ar-';
  var ICE = {
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun.cloudflare.com:3478' }
      ]
    }
  };

  var listeners = {};
  var peer = null, conn = null;
  var role = null;          // 'host' | 'guest'
  var code = null;
  var connected = false;
  var destroyed = false;
  var guestRetries = 0;
  var queue = [];
  var retryTimer = null;
  var retryCount = 0;

  function on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); }
  function fire(evt, data) {
    (listeners[evt] || []).forEach(function (fn) {
      try { fn(data); } catch (e) { console.error(e); }
    });
  }
  function status(state, text) { fire('status', { state: state, text: text }); }
  function randomCode(n) {
    var s = '';
    for (var i = 0; i < (n || 5); i++) s += ALPH[Math.floor(Math.random() * ALPH.length)];
    return s;
  }
  function hostId(c) { return PREFIX + c.toLowerCase(); }

  function flush() {
    while (queue.length) {
      var m = queue.shift();
      try { conn.send(m); } catch (e) { break; }
    }
  }

  var lastRecv = 0, hbTimer = null;

  function startHeartbeat() {
    clearInterval(hbTimer);
    lastRecv = Date.now();
    hbTimer = setInterval(function () {
      if (!connected) return;
      try { conn.send({ t: 'hb' }); } catch (e) {}
      if (Date.now() - lastRecv > 14000) {
        connected = false;
        conn = null;
        status('offline', 'انقطع — بنحاول نرجع…');
        fire('close', {});
        scheduleRetry();
      }
    }, 5000);
  }

  function wire(c) {
    conn = c;
    c.on('open', function () {
      startHeartbeat();
      connected = true;
      guestRetries = 0;
      retryCount = 0;
      clearTimeout(retryTimer);
      status('online', 'متصل');
      fire('open', { role: role });
      flush();
    });
    c.on('data', function (d) {
      lastRecv = Date.now();
      if (d && typeof d === 'object') {
        if (d.t === 'hb') return;
        fire('message', d);
      }
    });
    c.on('close', function () {
      connected = false;
      if (conn === c) conn = null;
      if (destroyed) return;
      status('offline', 'انقطع — بنحاول نرجع…');
      fire('close', {});
      scheduleRetry();
    });
    c.on('error', function (e) {
      connected = false;
      status('offline', 'خطأ في الاتصال');
      fire('error', { message: String(e && e.message || e) });
    });
  }

  function killPeer() {
    try { if (peer && !peer.destroyed) peer.destroy(); } catch (e) {}
    peer = null; conn = null; connected = false;
  }

  function startHost(preferred) {
    killPeer();
    role = 'host';
    var restore = !!preferred;
    var restoreTries = 0;
    code = (preferred || randomCode(5)).toUpperCase();
    try { localStorage.setItem('hd_room', code); localStorage.setItem('hd_role', 'host'); } catch (e) {}
    try { history.replaceState(null, '', location.pathname + '?room=' + code); } catch (e) {}
    status('connecting', 'بنجهز الغرفة…');
    var attempts = 0;

    function attempt() {
      if (destroyed) return;
      peer = new Peer(hostId(code), ICE);
      peer.on('open', function () {
        try { localStorage.setItem('hd_room', code); localStorage.setItem('hd_role', 'host'); } catch (e) {}
        status('connecting', 'مستني الطرف التاني…');
        fire('code', { code: code, link: location.origin + location.pathname + '?room=' + code });
      });
      peer.on('connection', function (c) {
        if (conn && conn !== c) { try { conn.close(); } catch (e) {} }
        wire(c);
      });
      peer.on('error', function (err) {
        var t = err && err.type;
        if (t === 'unavailable-id') {
          if (restore) {
            restoreTries++;
            if (restoreTries <= 5) {
              killPeer();
              setTimeout(function () { if (!destroyed && !connected) attempt(); }, 4000 * restoreTries);
              return;
            }
            killPeer();
            startGuest(code);
            return;
          }
          if (attempts < 4) {
            attempts++;
            code = randomCode(5);
            killPeer();
            attempt();
            return;
          }
        }
        if (t === 'network' || t === 'server-error' || t === 'socket-error') {
          status('offline', 'سيرفر الاتصال مش متاح');
          fire('error', { message: 'تعذر الاتصال بسيرفر الغرف. جرّب تاني.' });
          return;
        }
        fire('error', { message: String(err && err.message || 'خطأ') });
      });
      peer.on('disconnected', function () {
        if (!destroyed) { try { peer.reconnect(); } catch (e) {} }
      });
    }
    attempt();
  }

  function startGuest(c) {
    killPeer();
    role = 'guest';
    code = String(c || '').toUpperCase().trim();
    if (!/^[A-Z0-9]{4,6}$/.test(code)) {
      status('offline', 'كود غلط');
      fire('error', { message: 'الكود لازم يكون ٤–٦ حروف/أرقام.' });
      return;
    }
    try { localStorage.setItem('hd_room', code); localStorage.setItem('hd_role', 'guest'); } catch (e) {}
    try { history.replaceState(null, '', location.pathname + '?room=' + code); } catch (e) {}
    status('connecting', 'بندخل الغرفة…');
    peer = new Peer(ICE);
    peer.on('open', function () { join(); });
    peer.on('error', function (err) {
      var t = err && err.type;
      if (t === 'peer-unavailable') {
        status('offline', 'الغرفة مش موجودة');
        fire('error', { message: 'مفيش غرفة بالكود ده. اتأكد من الكود أو خلي صاحبك يعمل غرفة جديدة.' });
      } else if (t === 'network' || t === 'server-error' || t === 'socket-error') {
        status('offline', 'سيرفر الاتصال مش متاح');
        fire('error', { message: 'تعذر الاتصال بسيرفر الغرف. جرّب تاني.' });
      }
    });
    peer.on('disconnected', function () {
      if (!destroyed && !connected) { try { peer.reconnect(); } catch (e) {} }
    });

    function join() {
      var c2 = peer.connect(hostId(code), { reliable: true, serialization: 'json' });
      if (!c2) return;
      var opened = false;
      c2.on('open', function () { opened = true; });
      setTimeout(function () {
        if (!opened && !connected && guestRetries < 3 && !destroyed) {
          guestRetries++;
          try { c2.close(); } catch (e) {}
          join();
        }
      }, 7000);
      wire(c2);
    }
  }

  function send(obj) {
    if (conn && conn.open) {
      try { conn.send(obj); return true; } catch (e) {}
    }
    if (!destroyed) {
      if (queue.length > 60) queue.shift();
      queue.push(obj);
    }
    return false;
  }

  /* إعادة اتصال تلقائي */
  function scheduleRetry() {
    clearTimeout(retryTimer);
    if (destroyed) return;
    var delay = Math.min(2000 + retryCount * 1500, 12000);
    retryTimer = setTimeout(function () {
      if (destroyed) return;
      retryCount++;
      if (role === 'guest') rejoin();
      else rehost();
    }, delay);
  }

  var failStreak = 0;

  function promote() {
    if (destroyed || connected) return;
    role = 'host';
    killPeer();
    status('connecting', 'الطرف التاني مش موجود — الغرفة شغالة عندك');
    try {
      peer = new Peer(hostId(code), ICE);
      peer.on('open', function () {
        try { localStorage.setItem('hd_room', code); localStorage.setItem('hd_role', 'host'); } catch (e) {}
        status('offline', 'مستني الطرف التاني يرجع…');
        fire('promoted', { code: code });
      });
      peer.on('connection', function (c) {
        if (conn && conn !== c) { try { conn.close(); } catch (e) {} }
        wire(c);
      });
      peer.on('error', function (ev) {
        hostFails++;
        if (hostFails >= 2) {
          hostFails = 0;
          killPeer();
          startGuest(code);
          return;
        }
        scheduleRetry();
      });
      peer.on('disconnected', function () { if (!destroyed) { try { peer.reconnect(); } catch (e) {} } });
    } catch (e) { scheduleRetry(); }
  }

  function rejoin() {
    if (destroyed || connected) return;
    status('connecting', 'بنحاول نرجع للغرفة…');
    try {
      if (!peer || peer.destroyed) {
        peer = new Peer(ICE);
        peer.on('open', function () { rejoin(); });
        peer.on('error', function () { scheduleRetry(); });
        return;
      }
      var c = peer.connect(hostId(code), { reliable: true, serialization: 'json' });
      if (!c) { scheduleRetry(); return; }
      wire(c);
      setTimeout(function () {
        if (connected || destroyed) return;
        failStreak++;
        if (failStreak >= 2) { failStreak = 0; promote(); return; }
        scheduleRetry();
      }, 8000);
    } catch (e) { scheduleRetry(); }
  }

  var hostFails = 0;

  function rehost() {
    if (destroyed) return;
    status('connecting', 'بنحاول نرجع للغرفة…');
    try {
      if (peer && !peer.destroyed && peer.open) {
        status('connecting', 'مستني الطرف التاني يرجع…');
        return;
      }
      killPeer();
      peer = new Peer(hostId(code), ICE);
      peer.on('open', function () { status('connecting', 'مستني الطرف التاني يرجع…'); });
      peer.on('connection', function (c) {
        if (conn && conn !== c) { try { conn.close(); } catch (e) {} }
        wire(c);
      });
      peer.on('error', function (ev) {
        hostFails++;
        if (hostFails >= 2) {
          hostFails = 0;
          killPeer();
          startGuest(code);
          return;
        }
        scheduleRetry();
      });
      peer.on('disconnected', function () { if (!destroyed) { try { peer.reconnect(); } catch (e) {} } });
    } catch (e) { scheduleRetry(); }
  }

  function leave() {
    destroyed = true;
    clearTimeout(retryTimer);
    queue = [];
    try { localStorage.removeItem('hd_room'); localStorage.removeItem('hd_role'); } catch (e) {}
    send({ t: 'bye' });
    setTimeout(function () { killPeer(); }, 120);
    connected = false;
    status('offline', 'خرجت');
  }

  return {
    on: on, send: send, host: startHost, join: startGuest, leave: leave,
    get queued() { return queue.length; },
    takeOver: promote,
    get code() { return code; },
    get role() { return role; },
    get connected() { return connected; },
    get isHost() { return role === 'host'; }
  };
})();
