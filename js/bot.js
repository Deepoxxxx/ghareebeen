/* بوت محلي: بيلعب دور الطرف التاني جوه نفس الصفحة */
window.HD_BOT = (function () {
  function rnd(n) { return Math.floor(Math.random() * n); }
  function chance(p) { return Math.random() < p; }

  /* ---------- إكس-أو ---------- */
  var LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  function winnerOf(b) {
    for (var i = 0; i < LINES.length; i++) {
      var l = LINES[i];
      if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return b[l[0]];
    }
    return null;
  }
  function tttBest(b, me, them, depth) {
    var w = winnerOf(b);
    if (w === me) return { score: 10 - depth };
    if (w === them) return { score: depth - 10 };
    if (b.every(function (x) { return x; })) return { score: 0 };
    var best = null;
    for (var i = 0; i < 9; i++) {
      if (b[i]) continue;
      b[i] = me;
      var r = tttBest(b, them, me, depth + 1);
      b[i] = '';
      var sc = -r.score;
      if (!best || sc > best.score) best = { score: sc, i: i };
    }
    return best || { score: 0 };
  }
  function tttMove(s, level) {
    var free = [];
    for (var i = 0; i < 9; i++) if (!s.b[i]) free.push(i);
    if (!free.length) return null;
    var blunder = level === 'easy' ? 0.45 : level === 'medium' ? 0.15 : 0;
    if (chance(blunder)) return { i: free[rnd(free.length)] };
    var best = tttBest(s.b.slice(), 'O', 'X', 0);
    return { i: best.i };
  }

  /* ---------- أربعة في صف ---------- */
  function c4Score(b, me, them, c) {
    var sc = 0, r;
    for (r = 5; r >= 0; r--) if (!b[r * 7 + c]) break;
    if (r < 0) return -1e9;
    b[r * 7 + c] = me;
    var dirs = [[0,1],[1,0],[1,1],[1,-1]];
    dirs.forEach(function (d) {
      var cnt = 1;
      [1, -1].forEach(function (sg) {
        var rr = r + d[0] * sg, cc = c + d[1] * sg;
        while (rr >= 0 && rr < 6 && cc >= 0 && cc < 7 && b[rr * 7 + cc] === me) { cnt++; rr += d[0] * sg; cc += d[1] * sg; }
      });
      if (cnt >= 4) sc += 1000;
      else sc += cnt * cnt;
    });
    b[r * 7 + c] = 0;
    sc += (3 - Math.abs(3 - c)) * 2;
    return sc;
  }
  function c4Move(s, level) {
    var opts = [];
    for (var c = 0; c < 7; c++) {
      var r;
      for (r = 5; r >= 0; r--) if (!s.b[r * 7 + c]) break;
      if (r < 0) continue;
      opts.push(c);
    }
    if (!opts.length) return null;
    var blunder = level === 'easy' ? 0.4 : level === 'medium' ? 0.12 : 0;
    if (chance(blunder)) return { c: opts[rnd(opts.length)] };
    var best = null, bestSc = -1e9;
    opts.forEach(function (c) {
      var mine = c4Score(s.b.slice(), 2, 1, c);
      var theirs = c4Score(s.b.slice(), 1, 2, c);
      var sc = mine * 1.05 + theirs;
      if (sc > bestSc) { bestSc = sc; best = c; }
    });
    return { c: best };
  }

  /* ---------- نقط ومربعات ---------- */
  function dotsClosed(s, r, c) {
    return s.h[r * 4 + c] && s.h[(r + 1) * 4 + c] && s.v[r * 5 + c] && s.v[r * 5 + c + 1];
  }
  function dotsMove(s, level) {
    var moves = [], i, r, c;
    for (r = 0; r < 5; r++) for (c = 0; c < 4; c++) if (!s.h[r * 4 + c]) moves.push({ k: 'h', r: r, c: c });
    for (r = 0; r < 4; r++) for (c = 0; c < 5; c++) if (!s.v[r * 5 + c]) moves.push({ k: 'v', r: r, c: c });
    if (!moves.length) return null;
    if (level === 'easy' && chance(0.5)) return moves[rnd(moves.length)];

    function closesWith(m) {
      var h = s.h.slice(), v = s.v.slice();
      if (m.k === 'h') h[m.r * 4 + m.c] = 2; else v[m.r * 5 + m.c] = 2;
      var tmp = { h: h, v: v }, n = 0;
      for (var rr = 0; rr < 4; rr++) for (var cc = 0; cc < 4; cc++) {
        if (!s.b[rr * 4 + cc] && tmp.h[rr * 4 + cc] && tmp.h[(rr + 1) * 4 + cc] && tmp.v[rr * 5 + cc] && tmp.v[rr * 5 + cc + 1]) n++;
      }
      return n;
    }
    function givesBox(m) {
      var h = s.h.slice(), v = s.v.slice();
      if (m.k === 'h') h[m.r * 4 + m.c] = 2; else v[m.r * 5 + m.c] = 2;
      var n = 0;
      for (var rr = 0; rr < 4; rr++) for (var cc = 0; cc < 4; cc++) {
        if (s.b[rr * 4 + cc]) continue;
        var sides = (h[rr * 4 + cc] ? 1 : 0) + (h[(rr + 1) * 4 + cc] ? 1 : 0) + (v[rr * 5 + cc] ? 1 : 0) + (v[rr * 5 + cc + 1] ? 1 : 0);
        if (sides === 3) n++;
      }
      return n;
    }
    var best = null, bestSc = -1e9;
    moves.forEach(function (m) {
      var sc = closesWith(m) * 100 - givesBox(m) * 10;
      if (level === 'medium') sc += Math.random() * 8;
      if (sc > bestSc) { bestSc = sc; best = m; }
    });
    return best;
  }

  /* ---------- حجر ورقة مقص ---------- */
  function rpsMove(s, level) {
    var picks = ['rock', 'paper', 'scissors'];
    if (level === 'easy') return { p: picks[rnd(3)] };
    var mine = s.picks ? s.picks.h : null;
    var last = s.last;
    if (level === 'hard' && s.picks && s.picks.g && mine) {
      var beat = { rock: 'paper', paper: 'scissors', scissors: 'rock' };
      if (chance(0.5)) return { p: beat[mine] };
    }
    return { p: picks[rnd(3)] };
  }

  /* ---------- نتيجه بوت لألعاب السكور ---------- */
  var RANGES = {
    pulse: [[5, 11], [13, 22], [24, 38]],
    pour: [[300, 520], [140, 280], [30, 130]],
    'dont-spill': [[250, 480], [120, 240], [20, 110]],
    'quick-draw': [[400, 540], [280, 390], [190, 265]],
    'stop-clock': [[2200, 4200], [1000, 2100], [250, 900]],
    'stop-on-time': [[2200, 4200], [1000, 2100], [250, 900]],
    halves: [[90, 220], [40, 90], [8, 35]],
    'cut-choose': [[2, 4], [5, 8], [9, 12]],
    'dodge-line': [[25000, 55000], [60000, 105000], [110000, 175000]],
    'flash-pattern': [[4, 7], [8, 12], [13, 20]],
    'bounce-shot': [[9, 15], [5, 8], [2, 4]],
    'find-pairs': [[45000, 70000], [28000, 44000], [16000, 27000]],
    'number-hunt': [[55000, 85000], [35000, 54000], [20000, 34000]]
  };
  function scoreFor(id, level) {
    var r = RANGES[id] || [[5, 15], [3, 10], [1, 6]];
    var band = level === 'easy' ? r[0] : level === 'medium' ? r[1] : r[2];
    return Math.round(band[0] + Math.random() * (band[1] - band[0]));
  }

  function turn(id, s, level) {
    try {
      if (!s) return null;
      if (id === 'ttt') return tttMove(s, level);
      if (id === 'c4') return c4Move(s, level);
      if (id === 'dots') return dotsMove(s, level);
      if (id === 'rps') return rpsMove(s, level);
      return null;
    } catch (e) { return null; }
  }

  return { turn: turn, scoreFor: scoreFor, supported: ['ttt', 'c4', 'dots', 'rps'] };
})();
