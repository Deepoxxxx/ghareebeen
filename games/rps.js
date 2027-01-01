/* حجر ورقة مقص — kind: turn (أول واحد يوصل ٣ جولات) */
(function () {
  window.HD_GAMES = window.HD_GAMES || [];
  var PICKS = { rock: '✊', paper: '✋', scissors: '✌️' };
  var AR = { rock: 'حجر', paper: 'ورقة', scissors: 'مقص' };
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function beats(a, b) { return (a === 'rock' && b === 'scissors') || (a === 'paper' && b === 'rock') || (a === 'scissors' && b === 'paper'); }

  window.HD_GAMES.push({
    id: 'rps', name: 'Rock paper scissors', nameAr: 'حجر ورقة مقص', emoji: '✊', kind: 'turn',
    mount: function (root, api) {
      var me = api.isHost ? 'h' : 'g', them = api.isHost ? 'g' : 'h';
      var s = null, done = false, timer = null, nextAt = 0;

      var arena = el('div', 'rps-arena');
      var picks = el('div', 'rps-picks');
      var bar = el('div', 'turn-bar');
      var scoreLine = el('div', 'duel-timer', '');
      root.appendChild(arena); root.appendChild(picks); root.appendChild(bar); root.appendChild(scoreLine);

      Object.keys(PICKS).forEach(function (k) {
        var b = el('button', 'rps-btn', '<span>' + PICKS[k] + '</span>' + AR[k]);
        b.dataset.pick = k;
        b.onclick = function () { choose(k); };
        picks.appendChild(b);
      });

      function init() { return { picks: { h: null, g: null }, revealed: false, r: 1, sc: { h: 0, g: 0 }, over: false, win: null, last: null }; }

      function apply(p, by) {
        if (!s || s.over || s.revealed || s.picks[by]) return false;
        s.picks[by] = p;
        if (s.picks.h && s.picks.g) {
          var a = s.picks.h, b = s.picks.g;
          var w = a === b ? 'draw' : beats(a, b) ? 'h' : 'g';
          s.revealed = true; s.last = w;
          if (w !== 'draw') s.sc[w]++;
          if (s.sc.h >= 3 || s.sc.g >= 3) { s.over = true; s.win = s.sc.h > s.sc.g ? 'h' : 'g'; }
          else nextAt = Date.now() + 1800;
        }
        return true;
      }

      function draw() {
        if (!s) return;
        var mine = s.picks[me], theirs = s.picks[them];
        arena.innerHTML =
          '<div class="rps-side"><span class="rps-who">انت</span>' + (mine ? PICKS[mine] : '—') + '</div>' +
          '<div class="vs">VS</div>' +
          '<div class="rps-side"><span class="rps-who">هو</span>' + (s.revealed ? PICKS[theirs] : (theirs ? '❔' : '—')) + '</div>';
        Array.prototype.forEach.call(picks.children, function (b) {
          b.classList.toggle('is-picked', mine === b.dataset.pick);
          b.disabled = s.revealed || !!mine || s.over;
        });
        if (s.revealed) {
          bar.textContent = s.last === 'draw' ? 'تعادل في الجولة' : (s.last === me ? 'كسبت الجولة 👏' : 'خسرت الجولة');
        } else if (mine) {
          bar.textContent = 'اخترت ' + AR[mine] + ' — مستني الطرف التاني…';
        } else {
          bar.textContent = 'الجولة ' + s.r + ' — اختار';
        }
        scoreLine.textContent = 'انت ' + s.sc[me] + ' — ' + s.sc[them] + ' هو · أول واحد يوصل ٣';
        if (s.over) {
          bar.textContent = '';
          if (!done) { done = true; api.end({ winner: s.win === me ? 'me' : 'them' }); }
        }
      }

      function push() { api.send({ k: 'state', s: s }); draw(); }
      function choose(p) {
        if (!s || s.over || s.revealed || s.picks[me]) return;
        if (api.isHost) { if (apply(p, 'h')) push(); }
        else { api.send({ k: 'pick', p: p }); s.picks[me] = p; draw(); }
      }

      var off = api.onMessage(function (p) {
        if (p.k === 'state') { s = p.s; draw(); }
        else if (p.k === 'pick' && api.isHost && s) { if (apply(p.p, 'g')) push(); }
        else if (p.k === 'sync' && api.isHost && s) { push(); }
      });

      timer = setInterval(function () {
        if (api.isHost && s && s.revealed && !s.over && nextAt && Date.now() >= nextAt) {
          s.picks = { h: null, g: null }; s.revealed = false; s.r++; nextAt = 0;
          push();
        }
      }, 400);

      if (api.isHost) { s = init(); push(); }
      else { s = init(); bar.textContent = 'بنجهز…'; api.send({ k: 'sync' }); }

      return function () { off(); clearInterval(timer); };
    }
  });
})();
