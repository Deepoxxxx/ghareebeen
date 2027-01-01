/* الشات: رسايل + مؤشر كتابة + رسايل النظام */
window.Chat = (function () {
  var msgs, typingEl, input, form, toastEl, typingTimer = null, iAmTyping = false;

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

  function add(text, who, ts) {
    var em = msgs.querySelector('.empty');
    if (em) em.remove();
    var el = document.createElement('div');
    el.className = 'msg ' + (who || 'theirs');
    if (who === 'sys') {
      el.innerHTML = text;
    } else {
      el.innerHTML = linkify(text) + '<time>' + clock(ts) + '</time>';
    }
    msgs.appendChild(el);
    msgs.scrollTop = msgs.scrollHeight;
    return el;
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

  function clear() { msgs.innerHTML = ''; showEmpty(); }

  return { init: init, add: add, addImage: addImage, openViewer: openViewer, system: system, setTyping: setTyping, toast: toast, clear: clear, stopTyping: stopTyping };
})();
