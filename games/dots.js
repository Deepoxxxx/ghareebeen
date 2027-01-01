/* نقط ومربعات — kind: turn */
(function () {
  window.HD_GAMES = window.HD_GAMES || [];
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  window.HD_GAMES.push({
    id: 'dots', name: 'Dots and boxes', nameAr: 'نقط ومربعات', emoji: '🔲', kind: 'turn',
    mount: function (root, api) {
      var me = api.isHost ? 'h' : 'g', them = api.isHost ? 'g' : 'h';
      var s = null, done = false;

      var grid = el('div', 'board-dots');
      var bar = el('div', 'turn-bar');
      var scoreLine = el('div', 'duel-timer', '');
      root.appendChild(grid); root.appendChild(bar); root.appendChild(scoreLine);

      function init() { return { h: new Array(20).fill(0), v: new Array(20).fill(0), b: new Array(16).fill(0), t: 'h', over: false, win: null, sc: { h: 0, g: 0 } }; }

      function closed(r, c) {
        return s.h[r * 4 + c] && s.h[(r + 1) * 4 + c] && s.v[r * 5 + c] && s.v[r * 5 + c + 1];
      }
      function claim(r, c, by) {
        if (s.b[r * 4 + c] || !closed(r, c)) return 0;
        s.b[r * 4 + c] = by === 'h' ? 1 : 2; return 1;
      }

      function apply(m, by) {
        if (!s || s.over || s.t !== by) return false;
        var arr = m.k === 'h' ? s.h : s.v;
        var idx = m.k === 'h' ? m.r * 4 + m.c : m.r * 5 + m.c;
        if (arr[idx]) return false;
        arr[idx] = by === 'h' ? 1 : 2;
        var got = 0;
        if (m.k === 'h') {
          if (m.r > 0) got += claim(m.r - 1, m.c, by);
          if (m.r < 4) got += claim(m.r, m.c, by);
        } else {
          if (m.c > 0) got += claim(m.r, m.c - 1, by);
          if (m.c < 4) got += claim(m.r, m.c, by);
        }
        if (got) s.sc[by] += got; else s.t = by === 'h' ? 'g' : 'h';
        if (s.b.every(function (x) { return x; })) {
          s.over = true;
          s.win = s.sc.h === s.sc.g ? 'draw' : (s.sc.h > s.sc.g ? 'h' : 'g');
        }
        return true;
      }

      function draw() {
        if (!s) return;
        grid.innerHTML = '';
        for (var r = 0; r < 9; r++) {
          for (var c = 0; c < 9; c++) {
            var re = r % 2 === 0, ce = c % 2 === 0;
            if (re && ce) { grid.appendChild(el('div', 'dot')); }
            else if (re && !ce) {
              var hi = (r / 2) * 4 + (c - 1) / 2, hv = s.h[hi];
              var hb = el('button', 'dot-line h' + (hv ? ' on' + (hv === 2 ? ' p2' : '') : ''));
              hb.disabled = s.over || s.t !== me || !!hv;
              (function (rr, cc) { hb.onclick = function () { play({ k: 'h', r: rr, c: cc }); }; })(r / 2, (c - 1) / 2);
              grid.appendChild(hb);
            } else if (!re && ce) {
              var vi = ((r - 1) / 2) * 5 + c / 2, vv = s.v[vi];
              var vb = el('button', 'dot-line v' + (vv ? ' on' + (vv === 2 ? ' p2' : '') : ''));
              vb.disabled = s.over || s.t !== me || !!vv;
              (function (rr, cc) { vb.onclick = function () { play({ k: 'v', r: rr, c: cc }); }; })((r - 1) / 2, c / 2);
              grid.appendChild(vb);
            } else {
              var bv = s.b[((r - 1) / 2) * 4 + (c - 1) / 2];
              grid.appendChild(el('div', 'box' + (bv === 1 ? ' p1' : bv === 2 ? ' p2' : ''), bv ? (bv === 1 ? '●' : '◆') : ''));
            }
          }
        }
        scoreLine.textContent = 'انت ' + s.sc[me] + ' — ' + s.sc[them] + ' هو · من ١٦ مربع';
        if (s.over) {
          bar.textContent = '';
          if (!done) { done = true; api.end({ winner: s.win === 'draw' ? 'draw' : (s.win === me ? 'me' : 'them') }); }
        } else {
          bar.className = 'turn-bar' + (s.t === me ? '' : ' their-turn');
          bar.innerHTML = s.t === me ? '<b>دورك</b>' : '<b>دور هو</b>';
        }
      }

      function push() { api.send({ k: 'state', s: s }); draw(); }
      function play(m) {
        if (!s || s.over || s.t !== me) return;
        if (api.isHost) { if (apply(m, 'h')) push(); }
        else api.send({ k: 'move', m: m });
      }

      var off = api.onMessage(function (p) {
        if (p.k === 'state') { s = p.s; draw(); }
        else if (p.k === 'move' && api.isHost && s) { if (apply(p.m, 'g')) push(); }
        else if (p.k === 'sync' && api.isHost && s) { push(); }
      });

      if (api.isHost) { s = init(); push(); }
      else { s = init(); bar.textContent = 'بنجهز…'; api.send({ k: 'sync' }); }

      return function () { off(); };
    }
  });
})();
