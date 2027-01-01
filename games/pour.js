/* صبّ — kind: score (الأقل أحسن) */
(function () {
  window.HD_GAMES = window.HD_GAMES || [];
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  window.HD_GAMES.push({
    id: 'pour', name: 'Pour', nameAr: 'صبّ', emoji: '🥛', kind: 'score',
    mount: function (root, api) {
      var hint = el('div', 'duel-note', 'اضغط باستمرار لحد الخط، وسيب عند الخط بالظبط. ٣ محاولات، مجموع الأخطاء.');
      var glass = el('div', 'pour-glass'), water = el('div', 'pour-water'), line = el('div', 'pour-line');
      glass.appendChild(water); glass.appendChild(line);
      var status = el('div', 'duel-timer', '');
      var btn = el('button', 'duel-tap', 'اضغط وسيب');
      [hint, glass, status, btn].forEach(function (n) { root.appendChild(n); });

      var round = 0, total = 0, target = 0, level = 0, pouring = false, tick = null, last = performance.now(), done = false;

      function newRound() {
        if (done) return;
        round++; level = 0;
        target = 55 + Math.random() * 32;
        line.style.bottom = target + '%';
        water.style.height = '0%';
        status.textContent = 'المحاولة ' + round + ' من ٣';
        pouring = false;
        btn.textContent = 'اضغط وسيب';
      }
      function down(e) { e.preventDefault(); if (done || round > 3 || pouring) return; pouring = true; btn.textContent = 'سيب عند الخط'; }
      function up() {
        if (!pouring || done) return;
        pouring = false;
        var err = Math.round(Math.abs(level - target) * 10);
        total += err;
        status.textContent = 'خطأ ' + err + ' · المجموع ' + total;
        if (round >= 3) {
          done = true; btn.disabled = true; btn.textContent = 'خلصت';
          if (tick) clearInterval(tick);
          api.end({ me: total, higherIsBetter: false });
        } else setTimeout(newRound, 700);
      }
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('pointerleave', up);

      tick = setInterval(function () {
        var now = performance.now(), dt = now - last; last = now;
        if (pouring) { level = Math.min(100, level + dt * 0.055); water.style.height = level + '%'; }
      }, 30);
      newRound();

      return function () { done = true; if (tick) clearInterval(tick); };
    }
  });
})();
