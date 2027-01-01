/* وقّف الساعة — kind: score (الأقل أحسن) */
(function () {
  window.HD_GAMES = window.HD_GAMES || [];
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  window.HD_GAMES.push({
    id: 'stop', name: 'Stop the clock', nameAr: 'وقّف الساعة', emoji: '⏱️', kind: 'score',
    mount: function (root, api) {
      var target = 7000, round = 0, errs = [], running = false, t0 = 0, done = false;
      var big = el('div', 'duel-big', '٧ ثواني');
      var hint = el('div', 'duel-note', 'الساعة مخفية. دوس لما تحس إن ٧ ثواني عدّوا. محاولتين وبناخد المتوسط.');
      var btn = el('button', 'duel-tap', 'ابدأ');
      var status = el('div', 'duel-timer', '');
      [hint, big, btn, status].forEach(function (n) { root.appendChild(n); });

      btn.onclick = function () {
        if (done) return;
        if (!running) { running = true; t0 = performance.now(); big.textContent = '…'; btn.textContent = 'وقّف'; return; }
        running = false; round++;
        var e = Math.min(15000, Math.round(Math.abs(performance.now() - t0 - target)));
        errs.push(e);
        status.textContent = 'المحاولة ' + round + ': فرق ' + (e / 1000).toFixed(2) + ' ثانية';
        if (round >= 2) {
          done = true; btn.disabled = true; btn.textContent = 'خلصت'; big.textContent = '';
          api.end({ me: Math.round(errs.reduce(function (a, b) { return a + b; }, 0) / errs.length), higherIsBetter: false });
        } else { big.textContent = '٧ ثواني'; btn.textContent = 'ابدأ تاني'; }
      };

      return function () { done = true; };
    }
  });
})();
