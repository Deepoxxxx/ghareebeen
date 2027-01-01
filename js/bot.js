/* ============================================================================
   HDBot — منطق «العب مع بوت» لموقع غريبين
   ----------------------------------------------------------------------------
   ملف مستقل تمامًا: مفيش أي اعتماد على ملف تاني ولا على مكتبة خارجية.
   بياخد حالة اللعبة (بنفس شكل الحالة اللي جوه ملفات games/*.js) ويرجّع الحركة
   اللي اللعبة نفسها بتفهمها، بمستويات easy / medium / hard.

   الاستخدام:
     var r = HDBot.move('ttt', state, { level: 'hard' });
     if (r.ok) game.play(r.move);          // move = { i: 4 } زي ما ttt.js مستني

   كل الألعاب المدعومة والمستبعدة موثّقة في bot.md.
   ========================================================================== */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';
  var LEVELS = ['easy', 'medium', 'hard'];

  /* ---------------------------------------------------------------- أدوات */
  function rng(seed) {
    var s = (typeof seed === 'number' && isFinite(seed)) ? (seed >>> 0) : ((Math.random() * 4294967296) >>> 0);
    return function () {                       // mulberry32
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function ri(r, n) { return Math.floor(r() * n); }
  function pickOne(r, arr) { return arr[ri(r, arr.length)]; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function intIn(r, a, b) { return a + ri(r, b - a + 1); }      // [a,b] شامل
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function lvl(o) {
    var l = o && o.level;
    return LEVELS.indexOf(l) > -1 ? l : 'medium';
  }
  function playerOf(state, opts) {
    if (opts && (opts.player === 'h' || opts.player === 'g')) return opts.player;
    if (state && (state.t === 'h' || state.t === 'g')) return state.t;
    return 'h';
  }
  function other(p) { return p === 'h' ? 'g' : 'h'; }

  /* ================================================================ إكس-أو */
  var TTT_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  var TTT = {
    kind: 'turn', higherIsBetter: null, name: 'إكس-أو',
    init: function () { return { b: ['','','','','','','','',''], t: 'h', over: false, win: null, line: null }; },
    mark: function (p) { return p === 'h' ? 'X' : 'O'; },
    legal: function (s) {
      if (!s || s.over) return [];
      var out = [];
      for (var i = 0; i < 9; i++) if (!s.b[i]) out.push({ i: i });
      return out;
    },
    apply: function (s, m, p) {
      var n = clone(s);
      if (!n.b || n.over) return n;
      if (!m || typeof m.i !== 'number' || m.i < 0 || m.i > 8 || n.b[m.i]) return n;
      n.b[m.i] = TTT.mark(p);
      for (var k = 0; k < TTT_LINES.length; k++) {
        var L = TTT_LINES[k];
        if (n.b[L[0]] && n.b[L[0]] === n.b[L[1]] && n.b[L[1]] === n.b[L[2]]) {
          n.over = true; n.win = p; n.line = L; return n;
        }
      }
      if (n.b.every(function (x) { return !!x; })) { n.over = true; n.win = 'draw'; return n; }
      n.t = other(p);
      return n;
    },
    /* minimax كامل — إكس-أو صغيرة فالحل الكامل ممكن */
    solve: function (b, me, turn, depth) {
      var w = winnerOfTTT(b);
      if (w === TTT.mark(me)) return 10 - depth;
      if (w === TTT.mark(other(me))) return depth - 10;
      if (w === 'draw') return 0;
      var best = turn === me ? -99 : 99;
      for (var i = 0; i < 9; i++) {
        if (b[i]) continue;
        b[i] = TTT.mark(turn);
        var v = TTT.solve(b, me, other(turn), depth + 1);
        b[i] = '';
        if (turn === me) { if (v > best) best = v; } else { if (v < best) best = v; }
      }
      return best;
    },
    scored: function (s, p) {
      var out = [], b = s.b.slice();
      var order = [4, 0, 2, 6, 8, 1, 3, 5, 7];        // النص الأول عند التعادل
      for (var oi = 0; oi < 9; oi++) {
        var i = order[oi];
        if (b[i]) continue;
        b[i] = TTT.mark(p);
        out.push({ move: { i: i }, v: TTT.solve(b, p, other(p), 1) });
        b[i] = '';
      }
      out.sort(function (a, c) { return c.v - a.v; });
      return out;
    },
    choose: function (s, p, level, r) {
      var sc = TTT.scored(s, p);
      if (!sc.length) return null;
      if (level === 'hard') return sc[0].move;
      if (level === 'medium') return (r() < 0.75 ? sc[0] : pickOne(r, sc)).move;
      return (r() < 0.22 ? sc[0] : pickOne(r, sc)).move;      // easy: أغلبه عشوائي
    }
  };
  function winnerOfTTT(b) {
    for (var k = 0; k < TTT_LINES.length; k++) {
      var L = TTT_LINES[k];
      if (b[L[0]] && b[L[0]] === b[L[1]] && b[L[1]] === b[L[2]]) return b[L[0]];
    }
    return b.every(function (x) { return !!x; }) ? 'draw' : null;
  }

  /* ========================================================= أربعة في صف */
  var C4_DIRS = [[0,1],[1,0],[1,1],[1,-1]];
  var C4 = {
    kind: 'turn', higherIsBetter: null, name: 'أربعة في صف',
    init: function () { return { b: new Array(42).fill(0), t: 'h', over: false, win: null, line: null }; },
    val: function (p) { return p === 'h' ? 1 : 2; },
    dropRow: function (b, c) {
      for (var r = 5; r >= 0; r--) if (!b[r * 7 + c]) return r;
      return -1;
    },
    legal: function (s) {
      if (!s || s.over) return [];
      var out = [];
      for (var c = 0; c < 7; c++) if (!s.b[c]) out.push({ c: c });   // الخانة العليا فاضية = العمود فيه مكان
      return out;
    },
    apply: function (s, m, p) {
      var n = clone(s);
      if (!n.b || n.over || !m || typeof m.c !== 'number' || m.c < 0 || m.c > 6) return n;
      var r = C4.dropRow(n.b, m.c);
      if (r < 0) return n;
      var idx = r * 7 + m.c;
      n.b[idx] = C4.val(p);
      for (var d = 0; d < 4; d++) {
        var cells = [idx];
        [1, -1].forEach(function (sg) {
          var rr = r + C4_DIRS[d][0] * sg, cc = m.c + C4_DIRS[d][1] * sg;
          while (rr >= 0 && rr < 6 && cc >= 0 && cc < 7 && n.b[rr * 7 + cc] === n.b[idx]) {
            cells.push(rr * 7 + cc); rr += C4_DIRS[d][0] * sg; cc += C4_DIRS[d][1] * sg;
          }
        });
        if (cells.length >= 4) { n.over = true; n.win = p; n.line = cells; return n; }
      }
      if (n.b.every(function (x) { return !!x; })) { n.over = true; n.win = 'draw'; return n; }
      n.t = other(p);
      return n;
    },
    winner: function (b) {                       // فحص سريع على الشبكة
      for (var r = 0; r < 6; r++) for (var c = 0; c < 7; c++) {
        var v = b[r * 7 + c];
        if (!v) continue;
        for (var d = 0; d < 4; d++) {
          var n = 1;
          for (var k = 1; k < 4; k++) {
            var rr = r + C4_DIRS[d][0] * k, cc = c + C4_DIRS[d][1] * k;
            if (rr < 0 || rr > 5 || cc < 0 || cc > 6 || b[rr * 7 + cc] !== v) break;
            n++;
          }
          if (n >= 4) return v;
        }
      }
      return 0;
    },
    evalBoard: function (b, me) {
      var v = C4.val(me), o = C4.val(other(me)), sc = 0;
      function playable(rr, cc) {                       // الخانة ينفع يتلعب فيها؟
        if (rr < 0 || rr > 5 || cc < 0 || cc > 6) return false;
        if (b[rr * 7 + cc]) return false;
        return rr === 5 || !!b[(rr + 1) * 7 + cc];
      }
      for (var r = 0; r < 6; r++) for (var c = 0; c < 7; c++) {
        for (var d = 0; d < 4; d++) {
          var mine = 0, theirs = 0, ok = true, empties = [];
          for (var k = 0; k < 4; k++) {
            var rr = r + C4_DIRS[d][0] * k, cc = c + C4_DIRS[d][1] * k;
            if (rr < 0 || rr > 5 || cc < 0 || cc > 6) { ok = false; break; }
            var x = b[rr * 7 + cc];
            if (x === v) mine++; else if (x === o) theirs++; else empties.push([rr, cc]);
          }
          if (!ok || (mine && theirs)) continue;
          var live = empties.some(function (e) { return playable(e[0], e[1]); });
          if (mine === 3) sc += live ? 90 : 6;
          else if (mine === 2) sc += live ? 12 : 2;
          else if (mine === 1) sc += 1;
          if (theirs === 3) sc -= live ? 110 : 8;
          else if (theirs === 2) sc -= live ? 14 : 2;
          else if (theirs === 1) sc -= 1;
        }
      }
      for (var rr2 = 0; rr2 < 6; rr2++) { if (b[rr2 * 7 + 3] === v) sc += 4; else if (b[rr2 * 7 + 3] === o) sc -= 4; }
      return sc;
    },
    negamax: function (b, me, turn, depth, alpha, beta) {
      var w = C4.winner(b);
      if (w) return w === C4.val(me) ? 100000 + depth * 100 : -100000 - depth * 100;
      if (depth <= 0 || b.every(function (x) { return !!x; })) return C4.evalBoard(b, me);
      var order = [3, 2, 4, 1, 5, 0, 6], best = turn === me ? -1e9 : 1e9;
      for (var i = 0; i < 7; i++) {
        var c = order[i];
        var r = C4.dropRow(b, c);
        if (r < 0) continue;
        b[r * 7 + c] = C4.val(turn);
        var v = C4.negamax(b, me, other(turn), depth - 1, alpha, beta);
        b[r * 7 + c] = 0;
        if (turn === me) { if (v > best) best = v; if (best > alpha) alpha = best; }
        else { if (v < best) best = v; if (best < beta) beta = best; }
        if (beta <= alpha) break;
      }
      return best;
    },
    scored: function (s, p, depth) {
      var out = [], b = s.b.slice();
      for (var c = 0; c < 7; c++) {
        var r = C4.dropRow(b, c);
        if (r < 0) continue;
        b[r * 7 + c] = C4.val(p);
        out.push({ move: { c: c }, v: C4.negamax(b, p, other(p), depth - 1, -1e9, 1e9) });
        b[r * 7 + c] = 0;
      }
      out.sort(function (a, z) { return z.v - a.v; });
      return out;
    },
    choose: function (s, p, level, r) {
      var depth = level === 'hard' ? 6 : level === 'medium' ? 2 : 1;
      var sc = C4.scored(s, p, depth);
      if (!sc.length) return null;
      if (level === 'hard') return sc[0].move;
      if (level === 'medium') return (r() < 0.7 ? sc[0] : pickOne(r, sc.slice(0, Math.min(4, sc.length)))).move;
      return (r() < 0.35 ? pickOne(r, sc.slice(0, 3)) : pickOne(r, sc)).move;
    }
  };

  /* ========================================================= نقط ومربعات */
  /* الشبكة: h = ٥ صفوف × ٤ أعمدة (r 0..4, c 0..3) · v = ٤ صفوف × ٥ أعمدة
     (r 0..3, c 0..4) · b = ١٦ مربع (r,c 0..3). نفس أبعاد games/dots.js. */
  var DOTS = {
    kind: 'turn', higherIsBetter: null, name: 'نقط ومربعات',
    init: function () { return { h: new Array(20).fill(0), v: new Array(20).fill(0), b: new Array(16).fill(0), t: 'h', over: false, win: null, sc: { h: 0, g: 0 } }; },
    boxClosed: function (s, r, c) {
      return !!(s.h[r * 4 + c] && s.h[(r + 1) * 4 + c] && s.v[r * 5 + c] && s.v[r * 5 + c + 1]);
    },
    sidesOf: function (s, r, c) {
      var n = 0;
      if (s.h[r * 4 + c]) n++;
      if (s.h[(r + 1) * 4 + c]) n++;
      if (s.v[r * 5 + c]) n++;
      if (s.v[r * 5 + c + 1]) n++;
      return n;
    },
    legal: function (s) {
      if (!s || s.over) return [];
      var out = [], i, r, c;
      for (r = 0; r < 5; r++) for (c = 0; c < 4; c++) if (!s.h[r * 4 + c]) out.push({ k: 'h', r: r, c: c });
      for (r = 0; r < 4; r++) for (c = 0; c < 5; c++) if (!s.v[r * 5 + c]) out.push({ k: 'v', r: r, c: c });
      return out;
    },
    apply: function (s, m, p) {
      var n = clone(s);
      if (!n.h || n.over || !m) return n;
      var arr = m.k === 'h' ? n.h : m.k === 'v' ? n.v : null;
      if (!arr) return n;
      var idx = m.k === 'h' ? m.r * 4 + m.c : m.r * 5 + m.c;
      if (m.r < 0 || m.c < 0 || idx < 0 || idx >= 20 || arr[idx]) return n;
      arr[idx] = p === 'h' ? 1 : 2;
      var got = 0, rr, cc;
      var boxes = m.k === 'h' ? [[m.r - 1, m.c], [m.r, m.c]] : [[m.r, m.c - 1], [m.r, m.c]];
      for (var i = 0; i < 2; i++) {
        rr = boxes[i][0]; cc = boxes[i][1];
        if (rr < 0 || rr > 3 || cc < 0 || cc > 3) continue;
        if (!n.b[rr * 4 + cc] && DOTS.boxClosed(n, rr, cc)) {
          n.b[rr * 4 + cc] = p === 'h' ? 1 : 2; got++;
        }
      }
      if (got) n.sc[p] += got; else n.t = other(p);
      if (n.b.every(function (x) { return !!x; })) {
        n.over = true;
        n.win = n.sc.h === n.sc.g ? 'draw' : (n.sc.h > n.sc.g ? 'h' : 'g');
      }
      return n;
    },
    /* تقييم الحركة: خد مربعات، وابعد عن اللي بيدّي الخصم مربع */
    moveScore: function (s, m, p) {
      var sc = 0, rr, cc, boxes, i;
      boxes = m.k === 'h' ? [[m.r - 1, m.c], [m.r, m.c]] : [[m.r, m.c - 1], [m.r, m.c]];
      for (i = 0; i < 2; i++) {
        rr = boxes[i][0]; cc = boxes[i][1];
        if (rr < 0 || rr > 3 || cc < 0 || cc > 3) continue;
        if (s.b[rr * 4 + cc]) continue;
        var sides = DOTS.sidesOf(s, rr, cc) + 1;      // بعد الحركة
        if (sides === 4) sc += 14;                    // مربع كامل
        else if (sides === 3) sc -= 9;                // هيدّي الخصم مربع
        else if (sides === 2) sc -= 2;
        else sc += 1;
      }
      return sc;
    },
    scored: function (s, p) {
      var ms = DOTS.legal(s);
      return ms.map(function (m) { return { move: m, v: DOTS.moveScore(s, m, p) }; })
               .sort(function (a, b) { return b.v - a.v; });
    },
    choose: function (s, p, level, r) {
      var sc = DOTS.scored(s, p);
      if (!sc.length) return null;
      var best = sc[0].v;
      var top = sc.filter(function (x) { return x.v === best; });
      if (level === 'hard') return pickOne(r, top).move;
      if (level === 'medium') return (r() < 0.75 ? pickOne(r, top) : pickOne(r, sc.slice(0, 6))).move;
      return (r() < 0.25 ? pickOne(r, top) : pickOne(r, sc)).move;
    }
  };

  /* ====================================================== معركة بحر (٧×٧) */
  var SB = {
    kind: 'turn', higherIsBetter: null, name: 'معركة بحر',
    SIZE: 7, FLEET: [4, 3, 3, 2],
    init: function () {
      return { phase: 'place', size: 7, fleet: [4,3,3,2], incoming: {}, outgoing: {}, enemySunk: [], myShips: [], t: 'h' };
    },
    /* ترتيب أسطول: من غير تراكب. hard بيباعد بين السفن، easy بيلمّهم. */
    place: function (level, r) {
      var SIZE = 7, FLEET = [4, 3, 3, 2], ships = [], taken = {}, touches = {};
      for (var s = 0; s < FLEET.length; s++) {
        var len = FLEET[s], placed = null;
        for (var tries = 0; tries < 400 && !placed; tries++) {
          var horiz = r() < 0.5;
          var x = ri(r, horiz ? SIZE - len + 1 : SIZE);
          var y = ri(r, horiz ? SIZE : SIZE - len + 1);
          var cells = [], ok = true, near = 0;
          for (var i = 0; i < len; i++) {
            var cx = horiz ? x + i : x, cy = horiz ? y : y + i;
            var c = cy * SIZE + cx;
            if (taken[c]) { ok = false; break; }
            cells.push(c);
          }
          if (!ok) continue;
          if (level === 'hard') {                       // ميبقاش جنب سفينة تانية
            for (var j = 0; j < cells.length; j++) {
              var px = cells[j] % SIZE, py = Math.floor(cells[j] / SIZE);
              for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) {
                var nx = px + dx, ny = py + dy;
                if (nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE) continue;
                if (touches[ny * SIZE + nx]) near++;
              }
            }
            if (near > 0) continue;
          }
          placed = cells;
        }
        if (!placed) { placed = []; for (var k = 0; k < len; k++) placed.push(k); }
        placed.forEach(function (c) { taken[c] = true; });
        placed.forEach(function (c) {
          var px = c % SIZE, py = Math.floor(c / SIZE);
          for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) {
            var nx = px + dx, ny = py + dy;
            if (nx < 0 || ny < 0 || nx >= SIZE || ny >= SIZE) continue;
            touches[ny * SIZE + nx] = true;
          }
        });
        ships.push({ len: len, cells: placed });
      }
      return ships;
    },
    legal: function (s) {
      if (!s || s.over) return [];
      if (s.phase === 'place') return [{ place: true }];
      var out = [];
      for (var c = 0; c < 49; c++) if (!s.outgoing || !s.outgoing[c]) out.push({ x: c % 7, y: Math.floor(c / 7) });
      return out;
    },
    /* الطلقات اللي أصابت ولسه مش جزء من سفينة غرقانة */
    openHits: function (s) {
      var out = [], o = s.outgoing || {};
      for (var k in o) if (o[k] === 'hit') out.push(parseInt(k, 10));
      return out;
    },
    neighbours: function (cell) {
      var x = cell % 7, y = Math.floor(cell / 7), out = [];
      [[1,0],[-1,0],[0,1],[0,-1]].forEach(function (d) {
        var nx = x + d[0], ny = y + d[1];
        if (nx >= 0 && nx < 7 && ny >= 0 && ny < 7) out.push(ny * 7 + nx);
      });
      return out;
    },
    shoot: function (s, level, r) {
      var o = s.outgoing || {}, free = [];
      for (var c = 0; c < 49; c++) if (!o[c]) free.push(c);
      if (!free.length) return null;
      var hits = SB.openHits(s);
      if (level === 'easy') return SB.asMove(pickOne(r, free));
      if (hits.length) {
        /* لو في إصابتين جنب بعض: كمّل على نفس الخط */
        var target = [];
        if (level === 'hard') {
          for (var i = 0; i < hits.length; i++) {
            var line = SB.lineOf(hits[i], hits);
            if (line.length >= 2) {
              var xs = line.map(function (v) { return v % 7; });
              var ys = line.map(function (v) { return Math.floor(v / 7); });
              if (xs.every(function (v) { return v === xs[0]; })) {
                target.push((Math.min.apply(null, ys) - 1) * 7 + xs[0]);
                target.push((Math.max.apply(null, ys) + 1) * 7 + xs[0]);
              } else {
                target.push(ys[0] * 7 + Math.min.apply(null, xs) - 1);
                target.push(ys[0] * 7 + Math.max.apply(null, xs) + 1);
              }
            }
          }
        }
        hits.forEach(function (h) { target = target.concat(SB.neighbours(h)); });
        target = target.filter(function (c2) { return c2 >= 0 && c2 < 49 && !o[c2]; });
        if (target.length && r() < (level === 'hard' ? 0.97 : 0.75)) return SB.asMove(pickOne(r, target));
      }
      /* hunt: خانات بتبعد خطوتين عن بعض عشان تغطي البحر بسرعة */
      var parity = free.filter(function (c3) { return ((c3 % 7) + Math.floor(c3 / 7)) % 2 === 0; });
      var pool = parity.length ? parity : free;
      return SB.asMove(pickOne(r, pool));
    },
    lineOf: function (cell, hits) {
      var out = [cell], x = cell % 7, y = Math.floor(cell / 7), d;
      var dirs = [[1,0],[-1,0],[0,1],[0,-1]];
      for (var i = 0; i < dirs.length; i++) {
        var nx = x + dirs[i][0], ny = y + dirs[i][1];
        while (nx >= 0 && nx < 7 && ny >= 0 && ny < 7 && hits.indexOf(ny * 7 + nx) > -1) {
          out.push(ny * 7 + nx); nx += dirs[i][0]; ny += dirs[i][1];
        }
      }
      return out;
    },
    asMove: function (cell) { return { x: cell % 7, y: Math.floor(cell / 7) }; },
    choose: function (s, p, level, r) {
      if (!s) return null;
      if (s.phase === 'place') return { place: SB.place(level, r) };
      return SB.shoot(s, level, r);
    },
    /* تطبيق طلقة على الحالة (للتست والدمج) */
    apply: function (s, m, p) {
      var n = clone(s);
      if (m && m.place) { n.myShips = m.place; n.phase = 'battle'; return n; }
      if (!m || typeof m.x !== 'number' || typeof m.y !== 'number') return n;
      var c = m.y * 7 + m.x;
      if (c < 0 || c > 48 || (n.outgoing && n.outgoing[c])) return n;
      n.outgoing = n.outgoing || {};
      n.outgoing[c] = 'miss';
      return n;
    }
  };

  /* ==================================================== حجر ورقة مقص */
  var RPS = {
    kind: 'turn', higherIsBetter: null, name: 'حجر ورقة مقص',
    PICKS: ['rock', 'paper', 'scissors'],
    beats: function (a, b) { return (a === 'rock' && b === 'scissors') || (a === 'paper' && b === 'rock') || (a === 'scissors' && b === 'paper'); },
    init: function () { return { picks: { h: null, g: null }, revealed: false, r: 1, sc: { h: 0, g: 0 }, over: false, win: null, history: { h: [], g: [] } }; },
    legal: function (s) {
      if (!s || s.over || s.revealed) return [];
      return RPS.PICKS.map(function (k) { return { pick: k }; });
    },
    apply: function (s, m, p) {
      var n = clone(s);
      if (!m || RPS.PICKS.indexOf(m.pick) < 0 || n.picks[p]) return n;
      n.picks[p] = m.pick;
      n.history = n.history || { h: [], g: [] };
      n.history[p].push(m.pick);
      if (n.picks.h && n.picks.g) {
        var a = n.picks.h, b = n.picks.g;
        var w = a === b ? 'draw' : RPS.beats(a, b) ? 'h' : 'g';
        n.revealed = true;
        if (w !== 'draw') n.sc[w]++;
        if (n.sc.h >= 3 || n.sc.g >= 3) { n.over = true; n.win = n.sc.h > n.sc.g ? 'h' : 'g'; }
      }
      return n;
    },
    counter: function (p) { return p === 'rock' ? 'paper' : p === 'paper' ? 'scissors' : 'rock'; },
    choose: function (s, p, level, r) {
      var opp = other(p);
      var hist = (s && s.history && s.history[opp]) || [];
      if (level === 'easy') return { pick: pickOne(r, RPS.PICKS) };
      if (hist.length >= 3) {
        var count = { rock: 0, paper: 0, scissors: 0 };
        hist.forEach(function (x) { if (count[x] != null) count[x]++; });
        var top = RPS.PICKS.slice().sort(function (a, b) { return count[b] - count[a]; })[0];
        if (level === 'hard' || r() < 0.7) return { pick: RPS.counter(top) };
      }
      if (level === 'hard' && hist.length >= 2) {
        /* توقّع إنه يعمل عكس آخر حاجة لعبها */
        var last = hist[hist.length - 1];
        if (r() < 0.35) return { pick: RPS.counter(RPS.counter(last)) };
      }
      return { pick: pickOne(r, RPS.PICKS) };
    }
  };

  /* ============================================ اقطع وهو يختار (نقط) */
  var CC = {
    kind: 'score', higherIsBetter: true, name: 'اقطع وهو يختار',
    init: function (vals) { return { vals: vals || [5,5,5,5,5,5,5,5,5,5], role: 'cut', cutIdx: 5, round: 1 }; },
    legal: function (s) {
      if (!s) return [];
      if (s.role === 'pick') return [{ side: 'a' }, { side: 'b' }];
      var out = [];
      for (var i = 1; i <= 9; i++) out.push({ cutIdx: i });
      return out;
    },
    sides: function (vals, idx) {
      var a = 0, b = 0;
      for (var i = 0; i < vals.length; i++) { if (i < idx) a += vals[i]; else b += vals[i]; }
      return { a: a, b: b };
    },
    choose: function (s, p, level, r) {
      if (!s) return null;
      var vals = s.vals || [], i;
      if (s.role === 'pick') {
        var sd = CC.sides(vals, s.cutIdx);
        var big = sd.a >= sd.b ? 'a' : 'b';
        var small = big === 'a' ? 'b' : 'a';
        if (level === 'hard') return { side: big };
        if (level === 'medium') return { side: r() < 0.85 ? big : small };
        return { side: r() < 0.5 ? 'a' : 'b' };
      }
      /* قاطع: أقرب تقسيم للنص */
      var best = null, bestDiff = Infinity;
      for (i = 1; i <= 9; i++) {
        var s2 = CC.sides(vals, i);
        var d = Math.abs(s2.a - s2.b);
        if (d < bestDiff) { bestDiff = d; best = i; }
      }
      if (level === 'hard') return { cutIdx: best };
      if (level === 'medium') return { cutIdx: clamp(best + intIn(r, -1, 1), 1, 9) };
      return { cutIdx: intIn(r, 1, 9) };
    },
    apply: function (s, m) {
      var n = clone(s);
      if (!m) return n;
      if (typeof m.cutIdx === 'number') n.cutIdx = clamp(m.cutIdx, 1, 9);
      if (m.side === 'a' || m.side === 'b') n.picked = m.side;
      return n;
    }
  };

  /* ============================== ألعاب الاختيار (ده ولا ده / تفضّل أنهي) */
  function pickGame(name) {
    return {
      kind: 'pick', higherIsBetter: null, name: name,
      init: function () { return { round: 0, mine: null }; },
      legal: function () { return [{ side: 'a' }, { side: 'b' }]; },
      apply: function (s, m) {
        var n = clone(s);
        if (m && (m.side === 'a' || m.side === 'b')) n.mine = m.side;
        return n;
      },
      /* البوت ليه «شخصية» ثابتة: نفس السؤال بياخد نفس الاختيار.
         hard ثابت ١٠٠٪ · medium ٨٥٪ · easy ٥٠٪ (عشوائي). */
      choose: function (s, p, level, r, opts) {
        var key = String((opts && opts.key) || (s && (s.key || s.round)) || '');
        var h = 0;
        for (var i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
        var stable = (h % 2) ? 'b' : 'a';
        if (level === 'hard') return { side: stable };
        if (level === 'medium') return { side: r() < 0.85 ? stable : (stable === 'a' ? 'b' : 'a') };
        return { side: r() < 0.5 ? 'a' : 'b' };
      }
    };
  }

  /* --------------------------------------------------------- سجل الألعاب */
  var TURN = { ttt: TTT, c4: C4, dots: DOTS, seabattle: SB, rps: RPS };
  var PICK = { thisorthat: pickGame('ده ولا ده'), wouldyourather: pickGame('تفضّل أنهي') };
  var SCORE_DECIDE = { 'cut-choose': CC };
  /* تُستكمل في القسم اللي تحت: ألعاب النتيجة الفردية (محاكاة أداء) */
  var SCORE_SIM = {};

  global.HDBot = {
    version: VERSION,
    levels: LEVELS.slice(),
    _rng: rng,
    _turn: TURN, _pick: PICK, _scoreDecide: SCORE_DECIDE, _scoreSim: SCORE_SIM
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* ============================================================================
   الجزء التاني من HDBot: ألعاب النتيجة الفردية (محاكاة أداء البوت) + الواجهة.
   نفس الملف، نفس النطاق — مفيش أي اعتماد خارجي.
   ========================================================================== */
(function (global) {
  'use strict';
  var H = global.HDBot;
  if (!H) return;

  function intIn(r, a, b) { return a + Math.floor(r() * (b - a + 1)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* --------------------------------------------------------------------------
     ألعاب الفردي: البوت بيلعبها لوحده، فاللي بيهم هو النتيجة اللي بيطلعها.
     كل رقم هنا محسوب على مقياس اللعبة نفسها (نفس اللي بيتبعت في api.end):
     النبض نقط (٠..٤٨) · صب أعشار النسبة (٠..١٠٠٠) · متكبّش مل · سحب سريع مللي
     الساعة المخفية / وقّف على الوقت مللي · نصين أعشار النسبة · اهرب من البلوكات
     مللي · الأنماط النورانية خلايا (٠..١٢) · الكورة والحفرة ضربات (٣..٢٧)
     لاقي الأزواج مللي · صيد الأرقام مللي.
     ------------------------------------------------------------------------ */
  var SIM = {
    'pulse': { name: 'النبض', higherIsBetter: true, min: 0, max: 48, unit: 'نقطة',
      r: { easy: [8, 18], medium: [20, 32], hard: [36, 47] } },
    'pour': { name: 'صب', higherIsBetter: false, min: 0, max: 1000, unit: 'أعشار ٪',
      r: { easy: [45, 240], medium: [14, 60], hard: [0, 14] } },
    'dont-spill': { name: 'متكبّش', higherIsBetter: false, min: 0, max: 250, unit: 'مل',
      r: { easy: [55, 180], medium: [22, 70], hard: [0, 20] } },
    'quick-draw': { name: 'سحب سريع', higherIsBetter: false, min: 100, max: 1500, unit: 'مللي',
      r: { easy: [360, 700], medium: [245, 360], hard: [165, 245] } },
    'stop-clock': { name: 'الساعة المخفية', higherIsBetter: false, min: 0, max: 16000, unit: 'مللي',
      r: { easy: [800, 2800], medium: [300, 900], hard: [35, 300] } },
    'stop-on-time': { name: 'وقّف على الوقت', higherIsBetter: false, min: 0, max: 16000, unit: 'مللي',
      r: { easy: [250, 900], medium: [90, 260], hard: [8, 90] } },
    'halves': { name: 'نصين', higherIsBetter: false, min: 0, max: 500, unit: 'أعشار ٪',
      r: { easy: [55, 190], medium: [16, 55], hard: [1, 16] } },
    'dodge-line': { name: 'اهرب من البلوكات', higherIsBetter: true, min: 0, max: 300000, unit: 'مللي',
      r: { easy: [6000, 14000], medium: [15000, 30000], hard: [32000, 70000] } },
    'flash-pattern': { name: 'الأنماط النورانية', higherIsBetter: true, min: 0, max: 12, unit: 'خلية',
      r: { easy: [3, 6], medium: [7, 9], hard: [10, 12] } },
    'bounce-shot': { name: 'الكورة والحفرة', higherIsBetter: false, min: 3, max: 27, unit: 'ضربة',
      r: { easy: [15, 24], medium: [10, 15], hard: [5, 10] } },
    'find-pairs': { name: 'لاقي الأزواج', higherIsBetter: false, min: 15000, max: 240000, unit: 'مللي',
      r: { easy: [55000, 120000], medium: [32000, 55000], hard: [17000, 32000] } },
    'number-hunt': { name: 'صيد الأرقام', higherIsBetter: false, min: 5000, max: 260000, unit: 'مللي',
      r: { easy: [850, 1300], medium: [520, 850], hard: [300, 520] }, perNumber: true }
  };

  H._sim = SIM;

  var EXCLUDED = [
    { id: 'twotruths', name: 'حقيقتين وكذبة', reason: 'اللعبة قايمة على إن كل واحد يكتب ٣ حاجات حقيقية عن حياته وكذبة. البوت ملوش حياة، وأي محتوى نكتبهوله هيكشف نفسه على طول ومش هيلعب اللعبة صح.' },
    { id: 'twentyquestions', name: '٢٠ سؤال', reason: 'الطرف اللي بيسأل بيكتب أسئلته بلغة طبيعية حرّة، وفهم الأسئلة محتاج خدمة ذكاء اصطناعي خارجية — والملف لازم يبقى مستقل ومن غير سيرفر. لو السؤال من اختيارات جاهزة ينفع، لكن اللعبة الحالية مبنية على الكتابة الحرّة.' },
    { id: 'emojistory', name: 'قصة إيموجي', reason: 'لعبة كلام من غير فايز ولا نتيجة (kind: talk)، والهدف إن الاتنين يكتبوا قصة سوا. بوت بيحط إيموجي عشوائي بيبوّظ القصة بدل ما يشارك فيها.' }
  ];

  function simRange(def, level, opts) {
    var rr = def.r[level] || def.r.medium;
    if (def.perNumber) {
      var n = (opts && (opts.mode === 100 || opts.mode === 50)) ? opts.mode : 50;
      return [rr[0] * n, rr[1] * n];
    }
    return rr;
  }

  /* ------------------------------------------------------------------ واجهة */
  var H2 = {
    version: H.version,
    levels: H.levels.slice(),
    _sim: SIM,

    supports: function (id) {
      return !!(H._turn[id] || H._pick[id] || H._scoreDecide[id] || SIM[id]);
    },

    games: function () {
      var out = [];
      Object.keys(H._turn).forEach(function (id) { out.push({ id: id, name: H._turn[id].name, kind: H._turn[id].kind, mode: 'move' }); });
      Object.keys(H._pick).forEach(function (id) { out.push({ id: id, name: H._pick[id].name, kind: 'pick', mode: 'move' }); });
      Object.keys(H._scoreDecide).forEach(function (id) { out.push({ id: id, name: H._scoreDecide[id].name, kind: 'score', mode: 'move', higherIsBetter: H._scoreDecide[id].higherIsBetter }); });
      Object.keys(SIM).forEach(function (id) { out.push({ id: id, name: SIM[id].name, kind: 'score', mode: 'score', higherIsBetter: SIM[id].higherIsBetter }); });
      return out;
    },

    excluded: function () { return EXCLUDED.slice(); },

    /* حالة البداية بنفس شكل ملف اللعبة */
    newGame: function (id, opts) {
      var m = H._turn[id] || H._pick[id] || H._scoreDecide[id];
      if (m && m.init) return m.init(opts);
      if (SIM[id]) return { phase: 'bot-score' };
      return null;
    },

    legal: function (id, state, opts) {
      var m = H._turn[id] || H._pick[id] || H._scoreDecide[id];
      return m && m.legal ? m.legal(state, opts) : [];
    },

    apply: function (id, state, move, opts) {
      var m = H._turn[id] || H._pick[id] || H._scoreDecide[id];
      if (!m || !m.apply) return state;
      return m.apply(state, move, (opts && opts.player) || (state && state.t) || 'h');
    },

    /* الحركة الرئيسية: نفس شكل الرسالة اللي اللعبة بتفهمها */
    move: function (id, state, opts) {
      opts = opts || {};
      var level = H.levels.indexOf(opts.level) > -1 ? opts.level : 'medium';
      var r = H._rng(opts.seed);
      var m = H._turn[id] || H._pick[id] || H._scoreDecide[id];
      if (m) {
        if (!state) return { ok: false, error: 'state مطلوب' };
        if (state.over) return { ok: false, error: 'الجولة خلصت' };
        var player = (opts.player === 'h' || opts.player === 'g') ? opts.player : (state.t || 'h');
        var legal = m.legal ? m.legal(state, player) : [];
        if (!legal.length) return { ok: false, error: 'مفيش حركة قانونية' };
        var mv = m.choose(state, player, level, r, opts);
        if (!mv) return { ok: false, error: 'البوت مرجّعش حركة' };
        if (mv.place) return { ok: true, move: mv, level: level, player: player };
        var okLegal = legal.some(function (x) {
          return (typeof x.i === 'number' && x.i === mv.i) ||
                 (typeof x.c === 'number' && x.c === mv.c && mv.k == null) ||
                 (typeof x.x === 'number' && x.x === mv.x && x.y === mv.y) ||
                 (x.k && x.k === mv.k && x.r === mv.r && x.c === mv.c) ||
                 (x.pick && x.pick === mv.pick) ||
                 (x.side && x.side === mv.side) ||
                 (typeof x.cutIdx === 'number' && x.cutIdx === mv.cutIdx);
        });
        if (!okLegal) return { ok: false, error: 'حركة مش قانونية', move: mv };
        return { ok: true, move: mv, level: level, player: player };
      }
      if (SIM[id]) {
        var s = H2.score(id, level, opts);
        return { ok: true, move: { score: s.score }, level: level, score: s.score, meta: s.meta };
      }
      return { ok: false, error: 'اللعبة «' + id + '» مش مدعومة للبوت' };
    },

    /* نتيجة البوت في لعبة فردية */
    score: function (id, level, opts) {
      level = H.levels.indexOf(level) > -1 ? level : 'medium';
      var def = SIM[id];
      if (!def) return { ok: false, error: 'اللعبة مش من ألعاب الفردي المدعومة' };
      var r = H._rng(opts && opts.seed);
      var rg = simRange(def, level, opts);
      var v = intIn(r, Math.round(rg[0]), Math.round(rg[1]));
      v = clamp(v, def.min, def.max);
      var meta = {};
      if (id === 'number-hunt') {
        var n = (opts && (opts.mode === 100 || opts.mode === 50)) ? opts.mode : 50;
        meta.mode = n;
        meta.mistakes = level === 'hard' ? 0 : level === 'medium' ? intIn(r, 0, 2) : intIn(r, 0, 5);
      }
      if (id === 'quick-draw') {
        meta.rounds = [0, 1, 2].map(function () { return clamp(v + intIn(r, -60, 60), 120, 1500); });
      }
      return { ok: true, score: v, higherIsBetter: def.higherIsBetter, unit: def.unit, meta: meta, level: level };
    },

    /* جاهزة للـ api.end بتاع المحرك */
    play: function (id, level, opts) {
      var s = H2.score(id, level, opts);
      if (!s.ok) return s;
      return { ok: true, me: s.score, higherIsBetter: s.higherIsBetter, meta: s.meta };
    },

    compare: function (id, a, b) {
      var def = SIM[id] || H._scoreDecide[id];
      if (!def) return null;
      if (a === b) return 'draw';
      var hib = def.higherIsBetter !== false;
      return (hib ? a > b : a < b) ? 'a' : 'b';
    },

    /* فحص سريع: هل الحركة دي قانونية؟ */
    isLegal: function (id, state, move, opts) {
      var legal = H2.legal(id, state, opts);
      return legal.some(function (x) {
        return (typeof x.i === 'number' && x.i === move.i) ||
               (typeof x.c === 'number' && x.c === move.c && move.k == null) ||
               (typeof x.x === 'number' && x.x === move.x && x.y === move.y) ||
               (x.k && x.k === move.k && x.r === move.r && x.c === move.c) ||
               (x.pick && x.pick === move.pick) ||
               (x.side && x.side === move.side) ||
               (typeof x.cutIdx === 'number' && x.cutIdx === move.cutIdx) ||
               (x.place && move.place);
      });
    }
  };

  /* الدمج مع المحرك: لو حبيت تنده من جوه اللعبة نفسها */
  H2.turnFor = function (id, state, level) {
    var r = H2.move(id, state, { level: level || 'medium' });
    return r.ok ? r.move : null;
  };

  global.HDBot = H2;
})(typeof globalThis !== 'undefined' ? globalThis : this);

/* Node / اختبارات: نفس الملف بيشتغل من غير DOM */
if (typeof module !== 'undefined' && module.exports) { module.exports = global.HDBot; }
