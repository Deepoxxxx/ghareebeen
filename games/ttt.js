/* إكس-أو — kind: turn */
(function () {
  window.HD_GAMES = window.HD_GAMES || [];
  var LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  window.HD_GAMES.push({
    id: 'ttt', name: 'Tic-tac-toe', nameAr: 'إكس-أو', emoji: '⭕', kind: 'turn',
    mount: function (root, api) {
      var me = api.isHost ? 'h' : 'g', other = api.isHost ? 'g' : 'h';
      var s = null, done = false;

      var board = el('div', 'board-ttt');
      var bar = el('div', 'turn-bar');
      root.appendChild(board);
      root.appendChild(bar);

      function init() { return { b: ['','','','','','','','',''], t: 'h', over: false, win: null, line: null }; }

      function apply(m, by) {
        if (s.over || s.t !== by || s.b[m.i]) return false;
        s.b[m.i] = by === 'h' ? 'X' : 'O';
        for (var i = 0; i < LINES.length; i++) {
          var l = LINES[i];
          if (s.b[l[0]] && s.b[l[0]] === s.b[l[1]] && s.b[l[1]] === s.b[l[2]]) { s.over = true; s.win = by; s.line = l; break; }
        }
        if (!s.over && s.b.every(function (x) { return x; })) { s.over = true; s.win = 'draw'; }
        if (!s.over) s.t = by === 'h' ? 'g' : 'h';
        return true;
      }

      function draw() {
        board.innerHTML = '';
        s.b.forEach(function (v, i) {
          var c = el('button', 'cell-ttt' + (v === 'X' ? ' x' : v === 'O' ? ' o' : '') + (s.line && s.line.indexOf(i) > -1 ? ' win' : ''), v || '');
          c.disabled = s.over || s.t !== me;
          c.onclick = function () { play(i); };
          board.appendChild(c);
        });
        if (s.over) {
          bar.textContent = '';
          if (!done) { done = true; api.end({ winner: s.win === 'draw' ? 'draw' : (s.win === me ? 'me' : 'them') }); }
        } else {
          bar.className = 'turn-bar' + (s.t === me ? '' : ' their-turn');
          bar.innerHTML = s.t === me ? '<b>دورك</b>' : '<b>دور هو</b>';
        }
      }

      function push() { api.send({ k: 'state', s: s }); draw(); }

      function play(i) {
        if (!s || s.over || s.t !== me || s.b[i]) return;
        if (api.isHost) { if (apply({ i: i }, 'h')) push(); }
        else api.send({ k: 'move', m: { i: i } });
      }

      var off = api.onMessage(function (p) {
        if (p.k === 'state') { s = p.s; draw(); }
        else if (p.k === 'move' && api.isHost && s) { if (apply(p.m, 'g')) push(); }
        else if (p.k === 'sync' && api.isHost && s) { push(); }
      });

      if (api.isHost) { s = init(); push(); }
      else { s = init(); s.t = 'h'; board.innerHTML = ''; bar.textContent = 'بنجهز…'; api.send({ k: 'sync' }); }

      return function () { off(); };
    }
  });
})();
