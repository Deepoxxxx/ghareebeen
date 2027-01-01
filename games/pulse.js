/* نبض — kind: score (الأعلى أحسن) */
(function () {
  window.HD_GAMES = window.HD_GAMES || [];
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  window.HD_GAMES.push({
    id: 'pulse', name: 'Pulse', nameAr: 'نبض', emoji: '🎵', kind: 'score',
    mount: function (root, api) {
      var bar = el('div', 'pulse-bar'), zone = el('div', 'pulse-zone'), mark = el('div', 'pulse-mark');
      bar.appendChild(zone); bar.appendChild(mark);
      var info = el('div', 'duel-big', '0');
      var hint = el('div', 'duel-note', 'دوس لما الخط يدخل المنطقة الخضراء. ٢٠ ثانية.');
      var timer = el('div', 'duel-timer', '٢٠ ثانية');
      var tap = el('button', 'duel-tap', 'دوس');
      [hint, bar, info, timer, tap].forEach(function (n) { root.appendChild(n); });

      var pos = 0, dir = 1, speed = 0.9, hits = 0, zoneStart = 35, zoneW = 26, running = true, t0 = Date.now(), raf = null, tick = null, stopTo = null;
      zone.style.insetInlineStart = zoneStart + '%'; zone.style.width = zoneW + '%';

      function frame() {
        if (!running) return;
        pos += dir * speed * 0.9;
        if (pos > 100) { pos = 100; dir = -1; }
        if (pos < 0) { pos = 0; dir = 1; }
        mark.style.insetInlineStart = pos + '%';
        raf = requestAnimationFrame(frame);
      }
      frame();

      function hit(e) {
        if (e) e.preventDefault();
        if (!running) return;
        if (pos >= zoneStart && pos <= zoneStart + zoneW) {
          hits++; info.textContent = hits;
          zoneStart = 8 + Math.random() * 60;
          zone.style.insetInlineStart = zoneStart + '%';
          speed = Math.min(2.6, speed + 0.12);
        }
      }
      bar.onclick = hit; tap.onclick = hit;

      function finishGame() {
        running = false;
        if (raf) cancelAnimationFrame(raf);
        if (tick) clearInterval(tick);
        if (stopTo) clearTimeout(stopTo);
        tap.disabled = true;
        api.end({ me: hits, higherIsBetter: true });
      }
      stopTo = setTimeout(finishGame, 20000);
      tick = setInterval(function () {
        timer.textContent = Math.max(0, 20 - Math.floor((Date.now() - t0) / 1000)) + ' ثانية';
      }, 250);

      return function () {
        running = false;
        if (raf) cancelAnimationFrame(raf);
        if (tick) clearInterval(tick);
        if (stopTo) clearTimeout(stopTo);
      };
    }
  });
})();
