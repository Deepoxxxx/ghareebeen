/* Sea Battle (معركة بحر) — two-player turn game for HD_GAMES.
   7x7 grid, fleet 4/3/3/2. Ship placement never leaves the device:
   only shots and hit/miss/sunk results cross the wire. */
(function () {
  'use strict';
  window.HD_GAMES = window.HD_GAMES || [];

  var SIZE = 7;
  var FLEET = [4, 3, 3, 2];

  function idx(x, y) { return y * SIZE + x; }
  function inBounds(x, y) { return x >= 0 && x < SIZE && y >= 0 && y < SIZE; }

  function randomFleet() {
    for (var attempt = 0; attempt < 200; attempt++) {
      var occupied = {};
      var ships = [];
      var ok = true;
      for (var s = 0; s < FLEET.length; s++) {
        var len = FLEET[s];
        var placed = null;
        for (var t = 0; t < 200 && !placed; t++) {
          var horiz = Math.random() < 0.5;
          var x = Math.floor(Math.random() * (horiz ? SIZE - len + 1 : SIZE));
          var y = Math.floor(Math.random() * (horiz ? SIZE : SIZE - len + 1));
          var cells = [];
          var free = true;
          for (var i = 0; i < len; i++) {
            var c = idx(horiz ? x + i : x, horiz ? y : y + i);
            if (occupied[c]) { free = false; break; }
            cells.push(c);
          }
          if (free) placed = cells;
        }
        if (!placed) { ok = false; break; }
        placed.forEach(function (c) { occupied[c] = true; });
        ships.push({ len: len, cells: placed, hits: {} });
      }
      if (ok) return ships;
    }
    return [];
  }

  window.HD_GAMES.push({
    id: 'seabattle',
    name: 'Sea battle',
    nameAr: 'معركة بحر',
    emoji: '🚢',
    kind: 'turn',

    mount: function (container, api) {
      var uid = 'sb7-' + Math.random().toString(36).slice(2, 9);
      var destroyed = false;

      /* ---------- state ---------- */
      var phase = 'place'; // place | wait | battle | over
      var myShips = randomFleet();
      var shipAt = {};            // cell -> ship object
      var incoming = {};          // cell -> 'hit' | 'miss' (shots at me)
      var resultCache = {};       // cell -> result msg (idempotent resend)
      var outgoing = {};          // cell -> 'pending'|'hit'|'miss'|'sunk'
      var enemySunk = [];         // lengths of enemy ships I sank
      var meReady = false;
      var oppReady = false;
      var myTurn = false;
      var shotSeq = 0;
      var pendingShot = null;     // {seq, cell}
      var winner = null;          // 'me' | 'opp'
      var lastEvent = '';
      var timers = [];

      function rebuildShipAt() {
        shipAt = {};
        myShips.forEach(function (ship) {
          ship.cells.forEach(function (c) { shipAt[c] = ship; });
        });
      }
      rebuildShipAt();

      function every(ms, fn) {
        var id = setInterval(function () { if (!destroyed) fn(); }, ms);
        timers.push(id);
        return id;
      }

      /* ---------- style (scoped to this instance) ---------- */
      var style = document.createElement('style');
      style.id = uid + '-style';
      style.textContent = [
        '.' + uid + '{direction:rtl;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;',
        'background:linear-gradient(160deg,#0b1626,#0e2238 55%,#0a1a2e);color:#e8f1fb;',
        'border-radius:18px;padding:14px 12px 16px;max-width:430px;margin:0 auto;box-sizing:border-box;',
        '-webkit-tap-highlight-color:transparent;user-select:none}',
        '.' + uid + ' *{box-sizing:border-box}',
        '.' + uid + ' .sb-title{font-size:20px;font-weight:800;text-align:center;margin:2px 0 2px}',
        '.' + uid + ' .sb-sub{font-size:12.5px;color:#9db8d2;text-align:center;margin-bottom:10px}',
        '.' + uid + ' .sb-banner{min-height:40px;display:flex;align-items:center;justify-content:center;',
        'text-align:center;font-size:15px;font-weight:700;border-radius:12px;padding:8px 10px;margin-bottom:10px;',
        'background:rgba(56,189,248,.12);border:1px solid rgba(56,189,248,.35)}',
        '.' + uid + ' .sb-banner.mine{background:rgba(52,211,153,.16);border-color:rgba(52,211,153,.55)}',
        '.' + uid + ' .sb-banner.over-win{background:rgba(250,204,21,.18);border-color:rgba(250,204,21,.6)}',
        '.' + uid + ' .sb-banner.over-lose{background:rgba(248,113,113,.16);border-color:rgba(248,113,113,.55)}',
        '.' + uid + ' .sb-label{font-size:13px;font-weight:700;color:#c7dcf2;margin:8px 2px 6px;',
        'display:flex;justify-content:space-between;align-items:center}',
        '.' + uid + ' .sb-fleet{font-size:11px;color:#8fb0cf;font-weight:600;letter-spacing:1px}',
        '.' + uid + ' .sb-grid{direction:ltr;display:grid;grid-template-columns:repeat(7,1fr);gap:4px}',
        '.' + uid + ' .sb-grid.small{gap:3px;max-width:238px;margin:0 auto}',
        '.' + uid + ' .sb-cell{aspect-ratio:1/1;border-radius:8px;border:1px solid rgba(125,211,252,.22);',
        'background:linear-gradient(145deg,#12314f,#0d2742);display:flex;align-items:center;justify-content:center;',
        'font-size:17px;line-height:1;padding:0;color:#e8f1fb;cursor:default;transition:transform .08s,background .15s}',
        '.' + uid + ' .sb-grid.small .sb-cell{font-size:12px;border-radius:6px}',
        '.' + uid + ' button.sb-cell{cursor:pointer;font-family:inherit}',
        '.' + uid + ' button.sb-cell:not(:disabled):active{transform:scale(.92)}',
        '.' + uid + ' button.sb-cell:not(:disabled):hover{background:linear-gradient(145deg,#1b4a73,#123a5e)}',
        '.' + uid + ' .sb-cell:disabled{opacity:1}',
        '.' + uid + ' .sb-cell.ship{background:linear-gradient(145deg,#475569,#334155);border-color:#94a3b8}',
        '.' + uid + ' .sb-cell.hit{background:linear-gradient(145deg,#b45309,#92400e);border-color:#f59e0b}',
        '.' + uid + ' .sb-cell.sunk{background:linear-gradient(145deg,#991b1b,#7f1d1d);border-color:#ef4444}',
        '.' + uid + ' .sb-cell.miss{background:#0a1f36;color:#5b84ab}',
        '.' + uid + ' .sb-cell.pending{background:linear-gradient(145deg,#155e75,#164e63);border-color:#22d3ee}',
        '.' + uid + ' .sb-actions{display:flex;gap:8px;margin-top:14px}',
        '.' + uid + ' .sb-btn{flex:1;border:0;border-radius:12px;padding:13px 8px;font-size:15px;font-weight:800;',
        'font-family:inherit;cursor:pointer;background:#1e3a56;color:#e8f1fb;border:1px solid rgba(125,211,252,.35)}',
        '.' + uid + ' .sb-btn.primary{background:linear-gradient(145deg,#0284c7,#0369a1);border-color:#38bdf8}',
        '.' + uid + ' .sb-btn:active{transform:scale(.98)}',
        '.' + uid + ' .sb-hint{font-size:12px;color:#8fb0cf;text-align:center;margin-top:10px;line-height:1.7}'
      ].join('');
      document.head.appendChild(style);

      var root = document.createElement('div');
      root.className = uid;
      container.appendChild(root);

      function setStatus(text) {
        if (api && typeof api.setStatus === 'function') {
          try { api.setStatus(text); } catch (e) { /* host status is best-effort */ }
        }
      }

      function send(msg) {
        if (destroyed) return;
        try { api.send(msg); } catch (e) { /* channel errors must not crash the game */ }
      }

      /* ---------- rendering ---------- */
      function fleetLabel(sunkLengths) {
        var left = FLEET.slice();
        sunkLengths.forEach(function (len) {
          var i = left.indexOf(len);
          if (i >= 0) left.splice(i, 1);
        });
        if (!left.length) return 'غرقت كلها 💀';
        return left.map(function (len) { return '🚢×' + len; }).join('  ');
      }

      function mySunkLengths() {
        return myShips.filter(function (s) {
          return s.cells.every(function (c) { return s.hits[c]; });
        }).map(function (s) { return s.len; });
      }

      function cellHtml(kind, cell) {
        if (kind === 'enemy') {
          var st = outgoing[cell];
          var canShoot = phase === 'battle' && myTurn && !pendingShot && !st;
          var mark = st === 'hit' ? '💥' : st === 'sunk' ? '🔥' :
                     st === 'miss' ? '•' : st === 'pending' ? '🎯' : '';
          var cls = 'sb-cell' + (st ? ' ' + st : '');
          return '<button type="button" class="' + cls + '" data-cell="' + cell + '"' +
            (canShoot ? '' : ' disabled') + ' aria-label="خلية ' + (cell + 1) + '">' + mark + '</button>';
        }
        var ship = shipAt[cell];
        var inc = incoming[cell];
        var mCls = 'sb-cell';
        var mMark = '';
        if (ship) {
          var sunk = ship.cells.every(function (c) { return ship.hits[c]; });
          mCls += sunk ? ' sunk' : inc === 'hit' ? ' hit' : ' ship';
          mMark = sunk ? '🔥' : inc === 'hit' ? '💥' : '⬛';
        } else if (inc === 'miss') {
          mCls += ' miss';
          mMark = '•';
        }
        return '<div class="' + mCls + '">' + mMark + '</div>';
      }

      function gridHtml(kind, small) {
        var html = '<div class="sb-grid' + (small ? ' small' : '') + '">';
        for (var c = 0; c < SIZE * SIZE; c++) html += cellHtml(kind, c);
        return html + '</div>';
      }

      function banner() {
        if (phase === 'place') {
          return { cls: '', text: 'رتّب أسطولك ⚓ دوس «خلط» لحد ما يعجبك التوزيع، وبعدين «جاهز»' };
        }
        if (phase === 'wait') {
          return { cls: '', text: oppReady ? 'خصمك جاهز… بنبدأ ⚔️' : 'جاهز ✅ مستني خصمك يجهّز أسطوله…' };
        }
        if (phase === 'over') {
          return winner === 'me'
            ? { cls: 'over-win', text: '🏆 كسبت! غرّقت أسطول خصمك كله' }
            : { cls: 'over-lose', text: '💀 خسرت… أسطولك غرق كله' };
        }
        if (pendingShot) return { cls: 'mine', text: '🎯 الطلقة في الطريق…' };
        if (myTurn) return { cls: 'mine', text: 'دورك 🔥 دوس على خلية في مياه الخصم' };
        return { cls: '', text: 'دور خصمك… استنى طلقتُه 👀' };
      }

      function render() {
        if (destroyed) return;
        var b = banner();
        var html = '<div class="sb-title">🚢 معركة بحر</div>' +
          '<div class="sb-sub">أسطول من ٤ سفن (٤-٣-٣-٢) على شبكة ٧×٧ — غرّق أسطول خصمك قبل ما يغرّقك</div>' +
          '<div class="sb-banner ' + b.cls + '">' + b.text + '</div>';

        if (phase === 'place' || phase === 'wait') {
          html += '<div class="sb-label"><span>⚓ أسطولك</span>' +
            '<span class="sb-fleet">' + fleetLabel([]) + '</span></div>' +
            gridHtml('mine', false);
          if (phase === 'place') {
            html += '<div class="sb-actions">' +
              '<button type="button" class="sb-btn" data-act="shuffle">🔀 خلط التوزيع</button>' +
              '<button type="button" class="sb-btn primary" data-act="ready">✅ جاهز للمعركة</button>' +
              '</div>' +
              '<div class="sb-hint">مكان سفنك سرّي — خصمك ما يعرفوش، وانت ما تعرفش مكانه.</div>';
          } else {
            html += '<div class="sb-hint">' +
              (oppReady ? 'المعركة بتبدأ…' : 'أول ما خصمك يدوس «جاهز» المعركة هتبدأ، والمضيف بيضرب أول طلقة.') +
              '</div>';
          }
        } else {
          html += '<div class="sb-label"><span>🎯 مياه الخصم — اضرب هنا</span>' +
            '<span class="sb-fleet">' + fleetLabel(enemySunk) + '</span></div>' +
            gridHtml('enemy', false) +
            '<div class="sb-label"><span>⚓ أسطولك</span>' +
            '<span class="sb-fleet">' + fleetLabel(mySunkLengths()) + '</span></div>' +
            gridHtml('mine', true);
          if (lastEvent) html += '<div class="sb-hint">' + lastEvent + '</div>';
        }
        root.innerHTML = html;
      }

      /* ---------- game flow ---------- */
      function startBattle() {
        if (phase === 'battle' || phase === 'over') return;
        phase = 'battle';
        myTurn = !!api.isHost; // host fires first
        lastEvent = api.isHost ? 'انت المضيف — أول طلقة ليك 🎯' : 'خصمك المضيف — هيضرب الأول';
        setStatus(myTurn ? 'دورك في معركة بحر 🚢' : 'دور خصمك في معركة بحر 🚢');
        render();
      }

      function maybeStart() {
        if (meReady && oppReady) startBattle();
      }

      function finish(iWon) {
        if (phase === 'over') return;
        phase = 'over';
        winner = iWon ? 'me' : 'opp';
        pendingShot = null;
        setStatus(iWon ? 'كسبت معركة بحر 🏆' : 'خسرت معركة بحر 💀');
        render();
        if (api && typeof api.end === 'function') {
          try {
            api.end({
              winner: iWon ? 'me' : 'opponent',
              hostWon: iWon ? !!api.isHost : !api.isHost,
              isHost: !!api.isHost
            });
          } catch (e) { /* host end handler is best-effort */ }
        }
      }

      function shoot(cell) {
        if (phase !== 'battle' || !myTurn || pendingShot || outgoing[cell]) return;
        shotSeq += 1;
        pendingShot = { seq: shotSeq, cell: cell };
        outgoing[cell] = 'pending';
        send({ t: 'sb-shot', seq: shotSeq, x: cell % SIZE, y: Math.floor(cell / SIZE) });
        render();
      }

      function onShot(msg) {
        var x = msg.x, y = msg.y;
        if (!Number.isInteger(x) || !Number.isInteger(y) || !inBounds(x, y)) return;
        var cell = idx(x, y);

        // Duplicate of a shot already answered: resend the cached result,
        // never apply it twice.
        if (resultCache[cell]) { send(resultCache[cell]); return; }

        if (phase !== 'battle' || myTurn) {
          // Out of turn (or not started): reject so the sender can resync
          // instead of waiting forever on a result that will never come.
          send({ t: 'sb-reject', seq: msg.seq, yourTurn: phase === 'battle' && !myTurn });
          return;
        }

        var ship = shipAt[cell] || null;
        var hit = !!ship;
        var sunkLen = null;
        var sunkCells = null;
        if (ship) {
          ship.hits[cell] = true;
          if (ship.cells.every(function (c) { return ship.hits[c]; })) {
            sunkLen = ship.len;
            sunkCells = ship.cells.slice();
          }
        }
        incoming[cell] = hit ? 'hit' : 'miss';
        var win = myShips.every(function (s) {
          return s.cells.every(function (c) { return s.hits[c]; });
        });

        var result = {
          t: 'sb-result', seq: msg.seq, x: x, y: y,
          hit: hit, sunk: sunkLen, sunkCells: sunkCells, win: win
        };
        resultCache[cell] = result;
        send(result);

        if (win) { finish(false); return; }
        myTurn = true; // turns strictly alternate, hit or miss
        lastEvent = hit
          ? (sunkLen ? '💥 خصمك غرّق سفينتك اللي طولها ' + sunkLen + '!' : '💥 خصمك صاب سفينة من سفنك!')
          : '🌊 طلقة خصمك وقعت في الميه — دورك';
        setStatus('دورك في معركة بحر 🚢');
        render();
      }

      function onResult(msg) {
        if (!pendingShot || msg.seq !== pendingShot.seq) return; // stale/foreign
        var cell = pendingShot.cell;
        if (msg.x !== cell % SIZE || msg.y !== Math.floor(cell / SIZE)) return;
        pendingShot = null;

        if (msg.hit) {
          outgoing[cell] = 'hit';
          if (msg.sunk) {
            enemySunk.push(msg.sunk);
            (Array.isArray(msg.sunkCells) ? msg.sunkCells : [cell]).forEach(function (c) {
              if (Number.isInteger(c) && c >= 0 && c < SIZE * SIZE) outgoing[c] = 'sunk';
            });
            lastEvent = '🔥 غرّقت سفينة طولها ' + msg.sunk + ' من أسطول خصمك!';
          } else {
            lastEvent = '💥 إصابة! صبت سفينة من سفن خصمك';
          }
        } else {
          outgoing[cell] = 'miss';
          lastEvent = '🌊 وقعت في الميه…';
        }

        if (msg.win) { finish(true); return; }
        myTurn = false;
        setStatus('دور خصمك في معركة بحر 🚢');
        render();
      }

      function onMessage(msg) {
        if (destroyed || !msg || typeof msg !== 'object') return;
        switch (msg.t) {
          case 'sb-hello':
            // Peer (re)mounted after we already readied up: re-announce so
            // its handshake can complete.
            if (meReady && phase !== 'battle' && phase !== 'over') send({ t: 'sb-ready' });
            break;
          case 'sb-ready':
            if (phase === 'battle' || phase === 'over') break;
            oppReady = true;
            maybeStart();
            if (phase !== 'battle') render();
            break;
          case 'sb-shot':
            onShot(msg);
            break;
          case 'sb-result':
            onResult(msg);
            break;
          case 'sb-reject':
            if (pendingShot && msg.seq === pendingShot.seq) {
              delete outgoing[pendingShot.cell];
              pendingShot = null;
              myTurn = !!msg.yourTurn && phase === 'battle';
              lastEvent = '⚠️ الطلقة اترفضت (مش دورك) — اتزامنّا من جديد';
              render();
            }
            break;
          default:
            break; // unknown messages are ignored
        }
      }

      function onClick(ev) {
        if (destroyed) return;
        var target = ev.target;
        var actEl = target.closest ? target.closest('[data-act]') : null;
        if (actEl && root.contains(actEl)) {
          var act = actEl.getAttribute('data-act');
          if (act === 'shuffle' && phase === 'place') {
            myShips = randomFleet();
            rebuildShipAt();
            render();
          } else if (act === 'ready' && phase === 'place') {
            meReady = true;
            phase = 'wait';
            send({ t: 'sb-ready' });
            setStatus('مستني خصمك يجهّز في معركة بحر 🚢');
            maybeStart();
            if (phase !== 'battle') render();
          }
          return;
        }
        var cellEl = target.closest ? target.closest('[data-cell]') : null;
        if (cellEl && root.contains(cellEl) && !cellEl.disabled) {
          shoot(parseInt(cellEl.getAttribute('data-cell'), 10));
        }
      }

      container.addEventListener('click', onClick);
      if (api && typeof api.onMessage === 'function') api.onMessage(onMessage);

      // Announce ourselves; if the peer readied before we mounted it will
      // re-send sb-ready in reply.
      send({ t: 'sb-hello' });

      // Reliability: re-send ready while waiting, and re-send an unanswered
      // shot (same seq — the peer answers duplicates from its cache).
      every(3000, function () {
        if (phase === 'wait') send({ t: 'sb-ready' });
      });
      every(4000, function () {
        if (pendingShot && phase === 'battle') {
          send({
            t: 'sb-shot', seq: pendingShot.seq,
            x: pendingShot.cell % SIZE, y: Math.floor(pendingShot.cell / SIZE)
          });
        }
      });

      setStatus('رتّب أسطولك في معركة بحر 🚢');
      render();

      return function cleanup() {
        destroyed = true;
        timers.forEach(function (id) { clearInterval(id); });
        timers = [];
        container.removeEventListener('click', onClick);
        if (style.parentNode) style.parentNode.removeChild(style);
        if (root.parentNode) root.parentNode.removeChild(root);
        container.innerHTML = '';
      };
    }
  });
})();
