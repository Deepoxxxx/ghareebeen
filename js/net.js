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

  function wire(c) {
    conn = c;
    c.on('open', function () {
      connected = true;
      guestRetries = 0;
      status('online', 'متصل');
      fire('open', { role: role });
    });
    c.on('data', function (d) {
      if (d && typeof d === 'object') fire('message', d);
    });
    c.on('close', function () {
      connected = false;
      status('offline', 'انقطع الاتصال');
      fire('close', {});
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
    code = (preferred || randomCode(5)).toUpperCase();
    status('connecting', 'بنجهز الغرفة…');
    var attempts = 0;

    function attempt() {
      if (destroyed) return;
      peer = new Peer(hostId(code), ICE);
      peer.on('open', function () {
        status('connecting', 'مستني الطرف التاني…');
        fire('code', { code: code, link: location.origin + location.pathname + '?room=' + code });
      });
      peer.on('connection', function (c) {
        if (conn && conn.open) { try { c.close(); } catch (e) {} return; }
        wire(c);
      });
      peer.on('error', function (err) {
        var t = err && err.type;
        if (t === 'unavailable-id' && attempts < 4) {
          attempts++;
          code = randomCode(5);
          killPeer();
          attempt();
          return;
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
      try { conn.send(obj); return true; } catch (e) { return false; }
    }
    return false;
  }

  function leave() {
    destroyed = true;
    send({ t: 'bye' });
    setTimeout(function () { killPeer(); }, 120);
    connected = false;
    status('offline', 'خرجت');
  }

  return {
    on: on, send: send, host: startHost, join: startGuest, leave: leave,
    get code() { return code; },
    get role() { return role; },
    get connected() { return connected; },
    get isHost() { return role === 'host'; }
  };
})();
