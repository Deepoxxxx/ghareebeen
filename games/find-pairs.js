/* ============================================================
   HD Games — Find the pairs / لاقي الأزواج
   kind: score · lower is better (total time in ms, 4×4 then 6×4)
   Dependencies: none
   ============================================================ */
(function () {
  const ID = 'find-pairs';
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

.hdg-pairs .hd-stage{background:radial-gradient(circle at 50% 40%,rgba(99,230,255,.08),transparent 62%);flex-direction:column;gap:9px;justify-content:center}
.hdg-pairs .board{display:grid;gap:5px;z-index:2;justify-content:center}
.hdg-pairs .card{position:relative;perspective:600px;cursor:pointer}
.hdg-pairs .in{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .26s ease}
.hdg-pairs .card.open .in,.hdg-pairs .card.matched .in{transform:rotateY(180deg)}
.hdg-pairs .f{position:absolute;inset:0;border-radius:10px;display:grid;place-items:center;
-webkit-backface-visibility:hidden;backface-visibility:hidden;font-size:clamp(14px,4.6vw,26px)}
.hdg-pairs .f.back{background:linear-gradient(160deg,#1c2b3c,#131d28);border:1px solid rgba(255,255,255,.10);
box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}
.hdg-pairs .f.back::after{content:"";width:34%;height:34%;border-radius:50%;
background:radial-gradient(circle at 35% 30%,rgba(99,230,255,.5),rgba(99,230,255,.05));opacity:.55}
.hdg-pairs .f.front{transform:rotateY(180deg);background:linear-gradient(160deg,#233447,#182634);
border:1px solid rgba(99,230,255,.35)}
.hdg-pairs .card.matched .f.front{background:linear-gradient(160deg,rgba(52,211,153,.28),rgba(52,211,153,.12));
border-color:rgba(52,211,153,.55)}
.hdg-pairs .card.matched{opacity:.78}
.hdg-pairs .roundlbl{font-size:11.5px;color:#8b9cb3;z-index:2;text-align:center;min-height:16px}
.hdg-pairs .pairbar{display:flex;gap:4px;justify-content:center;flex-wrap:wrap;max-width:300px;z-index:2}
.hdg-pairs .pairbar i{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.12)}
.hdg-pairs .pairbar i.on{background:var(--ok)}
`;

  function mount(container, api) {
    const root = hd.el('div', 'hdg hdg-pairs');
    root.setAttribute('dir', 'rtl');
    root.innerHTML = `<style>${CSS}</style>
      <div class="hd-top">
        <div class="hd-chip dim" data-prog>٤×٤ · ٨ أزواج</div>
        <div class="hd-chip"><span data-time>٠٫٠</span> ث</div>
      </div>
      <div class="hd-stage" data-stage>
        <div class="roundlbl" data-rl>الجولة الأولى — ٤×٤</div>
        <div class="board" data-board></div>
        <div class="pairbar" data-pbar></div>
        <div class="hd-over" data-over>
          <div style="font-size:32px;line-height:1">🃏</div>
          <div style="font-weight:900;font-size:18px">لاقي الأزواج</div>
          <div class="hd-lbl" style="max-width:252px">اقلب كرتين. المتطابقين بيفضلوا مكشوفين. جولتين: ٤×٤ وبعدها ٦×٤. الوقت الكلي هو نتيجتك.</div>
          <button class="hd-btn" data-start>ابدأ</button>
        </div>
      </div>
      <div class="hd-hint" data-hint>الوقت بيجري — أقل وقت أحسن</div>`;
    container.appendChild(root);

    const q = function (s) { return root.querySelector(s); };
    const board = q('[data-board]'), over = q('[data-over]'), timeEl = q('[data-time]');
    const prog = q('[data-prog]'), rl = q('[data-rl]'), hint = q('[data-hint]'), startBtn = q('[data-start]');
    const stage = q('[data-stage]'), pbar = q('[data-pbar]');

    const SET = ['🍕', '🎧', '🚀', '🌵', '🐙', '🍩', '⚽', '🎸', '🦊', '🍓', '🧊', '🐳', '🌙', '🎲', '🍔', '🛸',
      '🐝', '🍋', '🦄', '🎯', '🥑', '🐼', '🔥', '💎'];
    const ROUNDS = [{ c: 4, r: 4, pairs: 8, label: '٤×٤' }, { c: 6, r: 4, pairs: 12, label: '٦×٤' }];

    let ri = 0, open = [], lock = false, matched = 0, t0 = 0, ended = false, timerId = 0, running = false;

    function shuffle(a) {
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }

    function fitBoard() {
      const cfg = ROUNDS[ri];
      const r = stage.getBoundingClientRect();
      if (!cfg || !r.width || !r.height) return;
      const gap = 5;
      const availW = Math.min(r.width - 6, 366);
      const availH = r.height - 96;
      const cell = Math.max(28, Math.min((availW - gap * (cfg.c - 1)) / cfg.c, (availH - gap * (cfg.r - 1)) / cfg.r));
      board.style.gridTemplateColumns = 'repeat(' + cfg.c + ', ' + cell + 'px)';
      board.style.gridAutoRows = cell + 'px';
    }

    function build() {
      const cfg = ROUNDS[ri];
      const pick = shuffle(SET.slice()).slice(0, cfg.pairs);
      const deck = shuffle(pick.concat(pick));
      fitBoard();
      pbar.innerHTML = '';
      for (let i = 0; i < cfg.pairs; i++) pbar.appendChild(hd.el('i'));
      board.innerHTML = '';
      open = []; lock = false; matched = 0;
      deck.forEach(function (sym) {
        const card = hd.el('div', 'card');
        card.innerHTML = '<div class="in"><div class="f back"></div><div class="f front">' + sym + '</div></div>';
        card.dataset.sym = sym;
        card.addEventListener('pointerdown', onCard);
        board.appendChild(card);
      });
      prog.textContent = cfg.label + ' · ' + hd.num(cfg.pairs) + ' أزواج';
      rl.textContent = ri === 0 ? 'الجولة الأولى — ٤×٤' : 'الجولة التانية — ٦×٤';
    }

    function onCard(e) {
      if (ended || lock || !running) return;
      const card = e.currentTarget;
      if (e.cancelable) e.preventDefault();
      if (card.classList.contains('open') || card.classList.contains('matched')) return;
      card.classList.add('open');
      hd.vib(5);
      open.push(card);
      if (open.length < 2) return;
      const a = open[0], b = open[1];
      if (a.dataset.sym === b.dataset.sym) {
        a.classList.add('matched'); b.classList.add('matched');
        open = []; matched++;
        if (pbar.children[matched - 1]) pbar.children[matched - 1].className = 'on';
        hd.vib(12);
        if (matched === ROUNDS[ri].pairs) {
          lock = true;
          setTimeout(function () {
            ri++;
            if (ri >= ROUNDS.length) finish(); else { build(); lock = false; hint.textContent = 'جولة ٦×٤ — أسرع!'; }
          }, 520);
        }
      } else {
        lock = true;
        setTimeout(function () {
          a.classList.remove('open'); b.classList.remove('open');
          open = []; lock = false;
        }, 720);
      }
    }

    function tickTime() {
      timeEl.textContent = hd.num((performance.now() - t0) / 1000, 1);
    }

    function finish() {
      if (ended) return;
      ended = true; running = false;
      clearInterval(timerId);
      const ms = Math.round(performance.now() - t0);
      over.style.display = 'flex';
      over.innerHTML =
        '<div class="hd-lbl">خلصت الـ٢٠ زوج</div>' +
        '<div class="hd-big">' + hd.num(ms / 1000, 1) + '<span style="font-size:20px">ث</span></div>' +
        '<div class="hd-lbl">الوقت الكلي — أقل أحسن</div>' +
        '<div class="hd-chip" style="margin-top:4px">النتيجة اتبعتت</div>' +
        '<div class="hd-note">استنى الخصم لحد ما يخلص</div>';
      hint.textContent = 'خلصت في ' + hd.num(ms / 1000, 1) + ' ثانية';
      hd.vib(18);
      try { api.setStatus('خلصت في ' + hd.num(ms / 1000, 1) + ' ثانية'); } catch (e) {}
      try { api.end({ me: ms, higherIsBetter: false }); } catch (e) {}
    }

    function start() {
      if (running || ended) return;
      over.style.display = 'none';
      ri = 0; running = true;
      build();
      t0 = performance.now();
      timerId = setInterval(tickTime, 100);
      hint.textContent = 'اقلب كرتين — الوقت بيجري';
      try { api.setStatus('الجولة ٤×٤'); } catch (e) {}
    }

    const onResize = function () { if (running) fitBoard(); };
    window.addEventListener('resize', onResize);
    startBtn.addEventListener('click', start);

    return function cleanup() {
      ended = true; running = false;
      clearInterval(timerId);
      startBtn.removeEventListener('click', start);
      window.removeEventListener('resize', onResize);
      if (root.parentNode) root.parentNode.removeChild(root);
    };
  }

  window.HD_GAMES = window.HD_GAMES || [];
  if (!window.HD_GAMES.some(function (g) { return g.id === ID; })) {
    window.HD_GAMES.push({ id: ID, name: 'Find the pairs', nameAr: 'لاقي الأزواج', emoji: '🃏', kind: 'score', unit: 'ث', scale: 0.001, mount: mount });
  }
})();
