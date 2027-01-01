/* أربعة في صف — kind: turn */
(function () {
  window.HD_GAMES = window.HD_GAMES || [];
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  var DIRS = [[0,1],[1,0],[1,1],[1,-1]];

  window.HD_GAMES.push({
    id: 'c4', name: 'Four in a row', nameAr: 'أربعة في صف', emoji: '🔴', kind: 'turn',
    mount: function (root, api) {
      var me = api.isHost ? 'h' : 'g';
      var s = null, done = false;

      var wrap = el('div', 'board-c4');
      var bar = el('div', 'turn-bar');
      root.appendChild(wrap); root.appendChild(bar);

      function init() { return { b: new Array(42).fill(0), t: 'h', over: false, win: null, line: null }; }

      function apply(m, by) {
        if (s.over || s.t !== by) return false;
        var c = m.c, r;
        for (r = 5; r >= 0; r--) if (!s.b[r * 7 + c]) break;
        if (r < 0) return false;
        var idx = r * 7 + c;
        s.b[idx] = by === 'h' ? 1 : 2;
        for (var d = 0; d < 4; d++) {
          var cells = [idx];
          [1, -1].forEach(function (sg) {
            var rr = r + DIRS[d][0] * sg, cc = c + DIRS[d][1] * sg;
            while (rr >= 0 && rr < 6 && cc >= 0 && cc < 7 && s.b[rr * 7 + cc] === s.b[idx]) {
              cells.push(rr * 7 + cc); rr += DIRS[d][0] * sg; cc += DIRS[d][1] * sg;
            }
          });
          if (cells.length >= 4) { s.over = true; s.win = by; s.line = cells; break; }
        }
        if (!s.over && s.b.every(function (x) { return x; })) { s.over = true; s.win = 'draw'; }
        if (!s.over) s.t = by === 'h' ? 'g' : 'h';
        return true;
      }

      function draw() {
        wrap.innerHTML = '';
        for (var c = 0; c < 7; c++) {
          var col = el('div', 'col-c4');
          for (var r = 0; r < 6; r++) {
            var v = s.b[r * 7 + c];
            var cell = el('button', 'cell-c4' + (v === 1 ? ' p1' : v === 2 ? ' p2' : '') + (s.line && s.line.indexOf(r * 7 + c) > -1 ? ' win' : ''));
            cell.disabled = s.over || s.t !== me;
            (function (cc) { cell.onclick = function () { play(cc); }; })(c);
            col.appendChild(cell);
          }
          wrap.appendChild(col);
        }
        if (s.over) {
          bar.textContent = '';
          if (!done) { done = true; api.end({ winner: s.win === 'draw' ? 'draw' : (s.win === me ? 'me' : 'them') }); }
        } else {
          bar.className = 'turn-bar' + (s.t === me ? '' : ' their-turn');
          bar.innerHTML = s.t === me ? '<b>دورك</b>' : '<b>دور هو</b>';
        }
      }

      function push() { api.send({ k: 'state', s: s }); draw(); }
      function play(c) {
        if (!s || s.over || s.t !== me) return;
        if (api.isHost) { if (apply({ c: c }, 'h')) push(); }
        else api.send({ k: 'move', m: { c: c } });
      }

      var off = api.onMessage(function (p) {
        if (p.k === 'state') { s = p.s; draw(); }
        else if (p.k === 'move' && api.isHost && s) { if (apply(p.m, 'g')) push(); }
        else if (p.k === 'sync' && api.isHost && s) { push(); }
      });

      if (api.isHost) { s = init(); push(); }
      else { s = init(); wrap.innerHTML = ''; bar.textContent = 'بنجهز…'; api.send({ k: 'sync' }); }

      return function () { off(); };
    }
  });
})();
