/* الشات: رسايل + مؤشر كتابة + رسايل النظام */
window.Chat = (function () {
  var msgs, typingEl, input, form, toastEl, typingTimer = null, iAmTyping = false;
  var byId = {}, seq = 0, replyTo = null, menuEl = null, pressTimer = null, lastTapId = null, press = null;
  var EMOJIS = ['❤️', '😂', '👍', '😮', '😢', '😡'];

  function init(opts) {
    msgs = opts.msgs; typingEl = opts.typing; input = opts.input; form = opts.form; toastEl = opts.toast;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value.trim();
      if (!v) return;
      input.value = '';
      stopTyping();
      window.App && App.onSendText(v);
    });
    input.addEventListener('input', function () {
      if (!input.value.trim()) { stopTyping(); return; }
      if (!iAmTyping) { iAmTyping = true; Net.send({ t: 'typing', on: true }); }
      clearTimeout(typingTimer);
      typingTimer = setTimeout(stopTyping, 1400);
    });
    input.addEventListener('blur', stopTyping);
    showEmpty();
  }

  function stopTyping() {
    clearTimeout(typingTimer);
    if (iAmTyping) { iAmTyping = false; Net.send({ t: 'typing', on: false }); }
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function linkify(s) {
    return esc(s).replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  }
  function clock(ts) {
    var d = ts ? new Date(ts) : new Date();
    return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }

  function showEmpty() {
    if (!msgs || msgs.querySelector('.empty')) return;
    var d = document.createElement('div');
    d.className = 'empty';
    d.innerHTML = '<div class="ico">💬</div><b>لسه مفيش رسايل</b><div>ابعت أول رسالة، أو افتح لعبة من تحت</div>';
    msgs.appendChild(d);
  }

  function add(text, who, ts, id, reply) {
    var em = msgs.querySelector('.empty');
    if (em) em.remove();
    var el = document.createElement('div');
    el.className = 'msg ' + (who || 'theirs');
    var mid = id || ('m' + (++seq) + Date.now().toString(36));
    if (byId[mid]) return byId[mid].el;
    el.dataset.mid = mid;
    if (who === 'sys') {
      el.innerHTML = text;
    } else {
      var q = '';
      if (reply && reply.text != null) {
        q = '<span class="quote" data-quote="' + (reply.id || '') + '"><b>' + (reply.who === 'mine' ? 'انت' : 'هو') + '</b><span>' + esc(reply.text) + '</span></span>';
      }
      el.innerHTML = q + '<span class="body">' + linkify(text) + '</span><span class="meta"><time>' + clock(ts) + '</time><button type="button" class="msg-emoji" aria-label="رياكت">🙂</button></span><span class="reacts"></span>';
      var mb = el.querySelector('.msg-emoji');
      if (mb) mb.onclick = function (ev) { ev.stopPropagation(); openMenu(el); };
      var qEl = el.querySelector('.quote');
      if (qEl) qEl.onclick = function () { jumpTo(qEl.dataset.quote); };
      el.insertAdjacentHTML('beforeend', '<span class="swipe-ico" aria-hidden="true">↩</span>');
      el.addEventListener('pointerdown', onPressStart);
      el.addEventListener('pointermove', onPressMove);
      el.addEventListener('pointerup', onPressEnd);
      el.addEventListener('pointercancel', onPressEnd);
      el.addEventListener('contextmenu', function (e) { e.preventDefault(); openMenu(el); });
    }
    msgs.appendChild(el);
    byId[mid] = { el: el, text: text, who: who, ts: ts, reply: reply || null, reacts: {} };
    msgs.scrollTop = msgs.scrollHeight;
    return el;
  }

  /* ---- ضغط مطوّل ---- */
  function onPressStart(e) {
    var el = e.currentTarget;
    clearTimeout(pressTimer);
    press = { el: el, x: e.clientX, y: e.clientY, dx: 0, active: false };
    pressTimer = setTimeout(function () {
      if (press && !press.active) openMenu(el);
    }, 460);
  }
  function onPressMove(e) {
    if (!press || press.el !== e.currentTarget) return;
    var dx = e.clientX - press.x, dy = e.clientY - press.y;
    if (!press.active) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { clearTimeout(pressTimer); press = null; return; }
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.3) {
        press.active = true;
        clearTimeout(pressTimer);
        press.el.style.transition = 'none';
      } else return;
    }
    press.dx = Math.max(-76, Math.min(76, dx));
    press.el.style.transform = 'translateX(' + press.dx + 'px)';
    press.el.style.setProperty('--swipe', String(Math.min(1, Math.abs(press.dx) / 52)));
  }
  function onPressEnd(e) {
    clearTimeout(pressTimer);
    if (!press) return;
    var el = press.el, d = press.dx, active = press.active;
    press = null;
    el.style.transition = 'transform .18s ease';
    el.style.transform = '';
    setTimeout(function () { el.style.removeProperty('--swipe'); }, 180);
    if (active && Math.abs(d) >= 50) {
      setReply(el.dataset.mid);
      try { if (navigator.vibrate) navigator.vibrate(12); } catch (err) {}
    }
  }

  function openMenu(el) {
    closeMenu();
    var mid = el.dataset.mid;
    if (!byId[mid]) return;
    var r = el.getBoundingClientRect();
    menuEl = document.createElement('div');
    menuEl.className = 'msg-menu';
    EMOJIS.forEach(function (em) {
      var b = document.createElement('button');
      b.textContent = em;
      b.onclick = function () { react(mid, em, 'mine'); closeMenu(); };
      menuEl.appendChild(b);
    });
    var rb = document.createElement('button');
    rb.className = 'reply-btn';
    rb.textContent = 'رد';
    rb.onclick = function () { setReply(mid); closeMenu(); };
    menuEl.appendChild(rb);
    document.body.appendChild(menuEl);
    var mw = menuEl.offsetWidth, mh = menuEl.offsetHeight;
    var left = Math.min(Math.max(8, r.left + r.width / 2 - mw / 2), window.innerWidth - mw - 8);
    var top = r.top - mh - 6;
    if (top < 8) top = r.bottom + 6;
    menuEl.style.left = left + 'px';
    menuEl.style.top = top + 'px';
    setTimeout(function () { document.addEventListener('pointerdown', outside); }, 10);
  }
  function outside(e) {
    if (menuEl && !menuEl.contains(e.target)) closeMenu();
  }
  function closeMenu() {
    document.removeEventListener('pointerdown', outside);
    if (menuEl) { menuEl.remove(); menuEl = null; }
  }

  /* ---- رياكت ---- */
  function react(mid, emoji, side) {
    var m = byId[mid];
    if (!m) return;
    m.reacts[side] = emoji;
    renderReacts(mid);
    if (side === 'mine' && window.App) App.onReact(mid, emoji);
  }
  function renderReacts(mid) {
    var m = byId[mid];
    if (!m) return;
    var box = m.el.querySelector('.reacts');
    if (!box) return;
    var list = [];
    if (m.reacts.mine) list.push('<i title="انت">' + m.reacts.mine + '</i>');
    if (m.reacts.theirs) list.push('<i title="هو">' + m.reacts.theirs + '</i>');
    box.innerHTML = list.join('');
  }

  /* ---- ريبلاي ---- */
  function setReply(mid) {
    var m = byId[mid];
    if (!m) return;
    replyTo = { id: mid, text: m.text, who: m.who };
    var bar = document.getElementById('reply-bar');
    var t = document.getElementById('rb-text');
    if (bar && t) { t.textContent = m.text.slice(0, 80); bar.hidden = false; }
    if (input) input.focus({ preventScroll: true });
  }
  function clearReply() {
    replyTo = null;
    var bar = document.getElementById('reply-bar');
    if (bar) bar.hidden = true;
  }
  function getReply() { return replyTo; }

  function jumpTo(mid) {
    var m = byId[mid];
    if (!m) { toast('الرسالة دي مش موجودة في الشات'); return; }
    m.el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    m.el.classList.remove('flash');
    void m.el.offsetWidth;
    m.el.classList.add('flash');
  }

  function system(html) { return add(html, 'sys'); }

  function addImage(src, who, meta) {
    var em = msgs.querySelector('.empty');
    if (em) em.remove();
    var el = document.createElement('div');
    el.className = 'msg img-msg ' + (who || 'theirs');
    var img = document.createElement('img');
    img.className = 'bubble-img';
    img.src = src;
    img.alt = 'صورة';
    if (meta && meta.w && meta.h) {
      var ratio = meta.h / meta.w;
      img.style.aspectRatio = meta.w + ' / ' + meta.h;
    }
    img.onclick = function () { openViewer(src); };
    el.appendChild(img);
    var cap = document.createElement('span');
    cap.className = 'img-cap';
    cap.textContent = clock();
    el.appendChild(cap);
    msgs.appendChild(el);
    msgs.scrollTop = msgs.scrollHeight;
    return el;
  }

  function invite(name, mode, onAccept, onDecline) {
    var em = msgs.querySelector('.empty');
    if (em) em.remove();
    var el = document.createElement('div');
    el.className = 'msg sys invite';
    el.innerHTML = '<div class="inv-title">🎮 دعوة لعبة</div><div class="inv-name">' + esc(name) + '</div>' +
      (mode === 'sent' ? '<div class="inv-note">مستني موافقته…</div>' :
       '<div class="inv-actions"><button class="inv-yes">موافق</button><button class="inv-no">لأ</button></div>');
    if (mode === 'received') {
      el.querySelector('.inv-yes').onclick = function () { el.querySelector('.inv-actions').remove(); el.querySelector('.inv-title').textContent = '🎮 ابدأنا'; onAccept && onAccept(); };
      el.querySelector('.inv-no').onclick = function () { el.querySelector('.inv-actions').remove(); el.querySelector('.inv-title').textContent = '🎮 رفضت الدعوة'; onDecline && onDecline(); };
    }
    msgs.appendChild(el);
    msgs.scrollTop = msgs.scrollHeight;
    return el;
  }

  function openViewer(src) {
    var v = document.getElementById('viewer');
    var i = document.getElementById('viewer-img');
    if (!v || !i) return;
    i.src = src;
    v.hidden = false;
  }

  function setTyping(on) {
    if (!typingEl) return;
    typingEl.hidden = !on;
    if (on) msgs.scrollTop = msgs.scrollHeight;
  }

  var toastTimer = null;
  function toast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.hidden = false;
    requestAnimationFrame(function () { toastEl.classList.add('show'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove('show');
      setTimeout(function () { toastEl.hidden = true; }, 220);
    }, 2600);
  }

  function clear() { msgs.innerHTML = ''; byId = {}; clearReply(); showEmpty(); }

  function replay(list) {
    clear();
    var seen = {};
    (list || []).forEach(function (r) {
      if (!r) return;
      if (r.id && seen[r.id]) return;
      if (r.id) seen[r.id] = 1;
      add(r.text, r.who, r.ts, r.id, r.reply || null);
    });
  }

  return { init: init, add: add, invite: invite, replay: replay, addImage: addImage, openViewer: openViewer, system: system, react: react, renderReacts: renderReacts, clearReply: clearReply, getReply: getReply, jumpTo: jumpTo, setTyping: setTyping, toast: toast, clear: clear, stopTyping: stopTyping };
})();
