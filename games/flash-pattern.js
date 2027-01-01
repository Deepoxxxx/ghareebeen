/* ============================================================
   HD Games — Flash pattern / الأنماط النورانية
   kind: score · higher is better (correct cells, max 12)
   Dependencies: none
   ============================================================ */
(function () {
  const ID = 'flash-pattern';
  const hd = {
  el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; },
  clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
  num(n, d) {
    const v = Number(n) || 0;
    try { return new Intl.NumberFormat('ar-EG', { maximumFractionDigits: d == null ? 0 : d, minimumFractionDigits: d == null ? 0 : d }).format(v); }
    catch (e) { return String(Math.round(v * 100) / 100); }
  },
  vib(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} },
  pop(host, txt, color, top) {
    const p = hd.el('div', 'hd-pop', txt);
    p.style.color = color || 'var(--ok)';
    p.style.left = '50%'; p.style.top = (top || '40%');
    host.appendChild(p); setTimeout(function () { p.remove(); }, 760);
  },
  shake(el) { try { el.style.animation = 'hdshake .3s'; setTimeout(function () { el.style.animation = ''; }, 320); } catch (e) {} }
};

  const CSS = `.hdg{--ink:#e9eff8;--mut:#8b9cb3;--line:rgba(255,255,255,.09);
--acc:#63e6ff;--acc2:#a78bfa;--ok:#34d399;--bad:#fb7185;--warn:#fbbf24;
position:relative;box-sizing:border-box;height:100%;min-height:400px;padding:12px;
display:flex;flex-direction:column;gap:10px;direction:rtl;color:var(--ink);
background:radial-gradient(120% 80% at 100% 0%,#142030 0%,#0c1118 55%,#090d12 100%);
border:1px solid var(--line);border-radius:20px;overflow:hidden;
font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Tahoma,"Noto Kufi Arabic",system-ui,sans-serif;
-webkit-user-select:none;user-select:none;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.hdg *{box-sizing:border-box}
.hdg .hd-top{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:28px}
.hdg .hd-chip{background:rgba(255,255,255,.06);border:1px solid var(--line);border-radius:999px;padding:5px 11px;
font-weight:800;font-size:12px;color:var(--ink);font-variant-numeric:tabular-nums;white-space:nowrap}
.hdg .hd-chip.dim{color:var(--mut);font-weight:700}
.hdg .hd-stage{position:relative;flex:1;min-height:290px;display:flex;align-items:center;justify-content:center;
border-radius:16px;overflow:hidden}
.hdg .hd-hint{font-size:12.5px;color:var(--mut);text-align:center;min-height:17px;line-height:1.4}
.hdg .hd-btn{appearance:none;border:0;border-radius:14px;padding:0 22px;min-height:48px;font:inherit;font-weight:900;font-size:15px;
color:#04121a;background:linear-gradient(135deg,var(--acc),#7dd3fc);box-shadow:0 10px 26px -12px rgba(99,230,255,.9);cursor:pointer}
.hdg .hd-btn:active{transform:scale(.97)}
.hdg .hd-btn.ghost{background:rgba(255,255,255,.07);color:var(--ink);border:1px solid var(--line);box-shadow:none}
.hdg .hd-over{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;
text-align:center;padding:16px;background:rgba(8,12,17,.86);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);z-index:6}
.hdg .hd-big{font-size:46px;font-weight:900;line-height:1.05;letter-spacing:-1.5px;font-variant-numeric:tabular-nums}
.hdg .hd-lbl{font-size:12.5px;color:var(--mut);line-height:1.5}
.hdg .hd-note{font-size:11px;color:#5f7188;margin-top:2px}
.hdg .hd-pop{position:absolute;font-weight:900;font-size:17px;pointer-events:none;z-index:4;animation:hdpp .75s ease-out forwards}
@keyframes hdpp{0%{transform:translate(-50%,0) scale(.9);opacity:0}25%{transform:translate(-50%,-8px) scale(1);opacity:1}100%{transform:translate(-50%,-56px) scale(1);opacity:0}}
@keyframes hdshake{0%,100%{transform:translateX(0)}25%{transform:translateX(-5px)}75%{transform:translateX(5px)}}

.hdg-flash .hd-stage{background:radial-gradient(circle at 50% 45%,rgba(167,139,250,.09),transparent 62%)}
.hdg-flash .grp{display:flex;flex-direction:column;align-items:center;gap:12px;z-index:2;width:100%}
.hdg-flash .board{display:grid;gap:7px}
.hdg-flash .cell{border-radius:12px;background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.09);
display:grid;place-items:center;transition:background .1s,box-shadow .1s,transform .08s;cursor:pointer}
.hdg-flash .cell:active{transform:scale(.96)}
.hdg-flash .cell.lit{background:linear-gradient(135deg,#a78bfa,#63e6ff);box-shadow:0 0 26px rgba(139,124,250,.85);border-color:transparent}
.hdg-flash .cell.good{background:rgba(52,211,153,.5);border-color:rgba(52,211,153,.8)}
.hdg-flash .cell.bad{background:rgba(251,113,133,.55);border-color:rgba(251,113,133,.9);animation:hdshake .3s}
.hdg-flash .phase{font-size:12px;color:#8b9cb3;text-align:center;min-height:16px}
.hdg-flash .bars{display:flex;gap:6px;justify-content:center}
.hdg-flash .bars i{width:24px;height:3px;border-radius:2px;background:rgba(255,255,255,.14)}
.hdg-flash .bars i.done{background:var(--ok)}
.hdg-flash .bars i.on{background:var(--acc)}
`;

  function mount(container, api) {
    const root = hd.el('div', 'hdg hdg-flash');
    root.setAttribute('dir', 'rtl');
    root.innerHTML = `<style>${CSS}</style>
      <div class="hd-top">
        <div class="hd-chip dim" data-prog>٣×٣</div>
        <div class="hd-chip"><span data-score>٠</span> / ١٢</div>
      </div>
      <div class="hd-stage" data-stage>
        <div class="grp">
          <div class="phase" data-phase>استنى النمط…</div>
          <div class="board" data-board></div>
          <div class="bars" data-bars><i></i><i></i><i></i></div>
        </div>
        <div class="hd-over" data-over>
          <div style="font-size:32px;line-height:1">✨</div>
          <div style="font-weight:900;font-size:18px">كرّر النمط</div>
          <div class="hd-lbl" style="max-width:252px">٣ جولات: ٣×٣ و٤×٤ و٥×٥. شوف الخلايا اللي بتنوّر، وبعدين دوس عليها بنفس الترتيب. أي غلطة تنهي اللعبة.</div>
          <button class="hd-btn" data-start>ابدأ</button>
        </div>
      </div>
      <div class="hd-hint" data-hint>ركّز في الترتيب مش الشكل بس</div>`;
    container.appendChild(root);

    const q = function (s) { return root.querySelector(s); };
    const board = q('[data-board]'), phase = q('[data-phase]'), over = q('[data-over]');
    const scoreEl = q('[data-score]'), prog = q('[data-prog]'), hint = q('[data-hint]');
    const bars = q('[data-bars]'), startBtn = q('[data-start]'), stage = q('[data-stage]');

    const ROUNDS = [{ n: 3, len: 3 }, { n: 4, len: 4 }, { n: 5, len: 5 }];
    let ri = 0, seq = [], input = 0, score = 0, ended = false, showing = false;
    let timeouts = [], cells = [];

    function later(fn, ms) { const id = setTimeout(fn, ms); timeouts.push(id); return id; }
    function clearAll() { timeouts.forEach(clearTimeout); timeouts = []; }

    function fitBoard(n) {
      const r = stage.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const size = Math.max(170, Math.min(r.width - 8, r.height - 130, 370));
      board.style.width = size + 'px';
      board.style.height = size + 'px';
      board.style.gridTemplateColumns = 'repeat(' + n + ',1fr)';
      board.style.gridTemplateRows = 'repeat(' + n + ',1fr)';
    }

    function build(n) {
      fitBoard(n);
      board.innerHTML = '';
      cells = [];
      for (let i = 0; i < n * n; i++) {
        const c = hd.el('div', 'cell');
        c.dataset.i = i;
        c.addEventListener('pointerdown', onCell);
        board.appendChild(c);
        cells.push(c);
      }
      prog.textContent = n + '×' + n;
    }

    function paintBars() {
      const bs = bars.children;
      for (let i = 0; i < bs.length; i++) bs[i].className = i < ri ? 'done' : i === ri ? 'on' : '';
    }

    function startRound() {
      if (ended) return;
      const r = ROUNDS[ri];
      showing = true; input = 0;
      seq = [];
      const used = {};
      while (seq.length < r.len) {
        const v = Math.floor(Math.random() * r.n * r.n);
        if (used[v]) continue;
        used[v] = 1; seq.push(v);
      }
      build(r.n);
      paintBars();
      phase.textContent = 'شوف كويس…';
      hint.textContent = 'الجولة ' + hd.num(ri + 1) + ': ' + hd.num(seq.length) + ' خلايا';
      let t = 600;
      seq.forEach(function (idx) {
        later(function () {
          if (ended) return;
          const c = cells[idx];
          if (!c) return;
          c.classList.add('lit');
          later(function () { c.classList.remove('lit'); }, 330);
        }, t);
        t += 560;
      });
      later(function () {
        if (ended) return;
        showing = false;
        phase.textContent = 'دورك — كرّر النمط';
        hint.textContent = 'دوس على ' + hd.num(seq.length) + ' خلايا بنفس الترتيب';
      }, t - 200);
    }

    function onCell(e) {
      if (ended || showing) return;
      const i = Number(e.currentTarget.dataset.i);
      if (e.cancelable) e.preventDefault();
      if (i === seq[input]) {
        const c = cells[i];
        c.classList.add('good');
        hd.vib(8);
        later(function () { c.classList.remove('good'); }, 220);
        input++; score++;
        scoreEl.textContent = hd.num(score);
        if (input >= seq.length) {
          showing = true;
          phase.textContent = 'تمام!';
          later(function () {
            ri++;
            if (ri >= ROUNDS.length) finish(true); else startRound();
          }, 620);
        }
      } else {
        const c = cells[i];
        c.classList.add('bad');
        hd.vib([20, 50, 20]);
        finish(false);
      }
    }

    function finish(win) {
      if (ended) return;
      ended = true;
      clearAll();
      const max = ROUNDS.reduce(function (a, r) { return a + r.len; }, 0);
      over.style.display = 'flex';
      over.innerHTML =
        '<div class="hd-lbl">' + (win ? 'كمّلت كل الأنماط' : 'غلطت في الجولة ' + hd.num(ri + 1)) + '</div>' +
        '<div class="hd-big">' + hd.num(score) + '</div>' +
        '<div class="hd-lbl">من ' + hd.num(max) + ' خلية صح</div>' +
        '<div class="hd-chip" style="margin-top:4px">النتيجة اتبعتت</div>' +
        '<div class="hd-note">استنى الخصم لحد ما يخلص</div>';
      hint.textContent = 'خلصت — ' + hd.num(score) + ' خلية';
      try { api.setStatus('عرفت ' + hd.num(score) + ' خلية'); } catch (e) {}
      try { api.end({ me: score, higherIsBetter: true }); } catch (e) {}
    }

    function start() {
      if (ended || showing) return;
      over.style.display = 'none';
      ri = 0; score = 0; scoreEl.textContent = '٠';
      startRound();
    }

    const onResize = function () { if (cells.length) fitBoard(ROUNDS[ri] ? ROUNDS[ri].n : 3); };
    window.addEventListener('resize', onResize);
    startBtn.addEventListener('click', start);

    return function cleanup() {
      ended = true;
      clearAll();
      startBtn.removeEventListener('click', start);
      window.removeEventListener('resize', onResize);
      cells.forEach(function (c) { c.removeEventListener('pointerdown', onCell); });
      if (root.parentNode) root.parentNode.removeChild(root);
    };
  }

  window.HD_GAMES = window.HD_GAMES || [];
  if (!window.HD_GAMES.some(function (g) { return g.id === ID; })) {
    window.HD_GAMES.push({ id: ID, name: 'Flash pattern', nameAr: 'الأنماط النورانية', emoji: '✨', kind: 'score', unit: 'خلية', scale: 1, mount: mount });
  }
})();
