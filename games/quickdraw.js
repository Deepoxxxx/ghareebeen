/* سرعة الرد — kind: score (الأقل أحسن) */
(function () {
  window.HD_GAMES = window.HD_GAMES || [];
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  window.HD_GAMES.push({
    id: 'quickdraw', name: 'Quick draw', nameAr: 'سرعة الرد', emoji: '⚡', kind: 'score',
    mount: function (root, api) {
      var big = el('div', 'duel-big', 'جاهز؟');
      var hint = el('div', 'duel-note', 'هيبقى أحمر… استنى لما يبقى أخضر وبعدين دوس بأسرع ما يمكن. ٣ محاولات، وبناخد المتوسط.');
      var btn = el('button', 'duel-tap wait', 'استنى…');
      [hint, big, btn].forEach(function (n) { root.appendChild(n); });

      var round = 0, times = [], waiting = false, goAt = 0, to = null, done = false;

      function nextRound() {
        if (done) return;
        round++;
        big.textContent = 'المحاولة ' + round + ' من ٣';
        btn.className = 'duel-tap wait'; btn.textContent = 'استنى…';
        waiting = true; goAt = 0;
        to = setTimeout(function () {
          if (done) return;
          goAt = performance.now();
          btn.className = 'duel-tap go'; btn.textContent = 'دوس!';
          big.textContent = 'دوس دلوقتي';
        }, 1400 + Math.random() * 2200);
      }
      btn.onclick = function () {
        if (!waiting || done) return;
        if (!goAt) { times.push(1500); big.textContent = 'بدري! +١٥٠٠'; }
        else { var t = Math.round(performance.now() - goAt); times.push(t); big.textContent = t + ' مللي'; }
        waiting = false; goAt = 0; clearTimeout(to);
        btn.className = 'duel-tap'; btn.textContent = '…';
        if (round >= 3) {
          done = true; btn.disabled = true;
          var avg = Math.round(times.reduce(function (a, b) { return a + b; }, 0) / times.length);
          api.end({ me: avg, higherIsBetter: false });
        } else setTimeout(nextRound, 900);
      };
      nextRound();

      return function () { done = true; clearTimeout(to); };
    }
  });
})();
