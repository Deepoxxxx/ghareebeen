/* ============================================================
   HD Games — You cut, they choose / اقطع وهو يختار
   kind: score · higher is better (points kept across 2 rounds)
   Needs: api.send / api.onMessage for the cut & pick exchange,
          with a local fallback if the opponent is silent.
   Dependencies: none
   ============================================================ */
(function () {
  const ID = 'cut-choose';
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

.hdg-cc .hd-stage{flex-direction:column;gap:0;background:radial-gradient(circle at 50% 45%,rgba(167,139,250,.09),transparent 62%)}
.hdg-cc .cake{position:relative;width:calc(100% - 24px);height:min(150px,24%);min-height:104px;display:flex;gap:3px;border-radius:14px;
overflow:hidden;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.03);touch-action:none;z-index:2}
.hdg-cc .sl{position:relative;height:100%;background:linear-gradient(180deg,#2b3f57,#1a2836);transition:filter .15s}
.hdg-cc .sl:nth-child(even){background:linear-gradient(180deg,#33495f,#1d2c3b)}
.hdg-cc .side{position:absolute;top:0;bottom:0;z-index:3;cursor:pointer;display:flex;align-items:flex-end;justify-content:center;padding-bottom:6px}
.hdg-cc .side.a{right:0}
.hdg-cc .side.b{left:0}
.hdg-cc .side .tag{font-size:10.5px;font-weight:800;color:#04121a;background:var(--acc);border-radius:8px;padding:3px 8px}
.hdg-cc .side.b .tag{background:var(--acc2);color:#0f0720}
.hdg-cc .side.pickable{box-shadow:inset 0 0 0 2px rgba(99,230,255,.5)}
.hdg-cc .side.chosen{background:rgba(52,211,153,.18)}
.hdg-cc .divider{position:absolute;top:-6px;bottom:-6px;width:4px;margin-inline-start:-2px;background:#fbbf24;
border-radius:4px;z-index:4;box-shadow:0 0 14px rgba(251,191,36,.7)}
.hdg-cc .divider::after{content:"";position:absolute;top:-9px;left:50%;transform:translateX(-50%);
width:14px;height:14px;border-radius:50%;background:#fbbf24}
.hdg-cc .panel{position:relative;z-index:5;text-align:center;padding:14px 16px 0;min-height:74px}
.hdg-cc .panel .t{font-size:14px;font-weight:900}
.hdg-cc .panel .s{font-size:11.5px;color:var(--mut);margin-top:5px;line-height:1.5}
.hdg-cc .foot{position:absolute;left:10px;right:10px;bottom:10px;z-index:5;display:flex;gap:8px}
.hdg-cc .foot .hd-btn{flex:1}
.hdg-cc .rounds{position:absolute;top:8px;left:0;right:0;display:flex;gap:6px;justify-content:center;z-index:2}
.hdg-cc .rc{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:900;
background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);color:var(--mut)}
.hdg-cc .rc.on{border-color:var(--acc);color:var(--acc)}
.hdg-cc .rc.done{background:rgba(52,211,153,.2);border-color:rgba(52,211,153,.6);color:#6ee7b7}
`;

  function mount(container, api) {
    const root = hd.el('div', 'hdg hdg-cc');
    root.setAttribute('dir', 'rtl');
    root.innerHTML = `<style>${CSS}</style>
      <div class="hd-top">
        <div class="hd-chip dim" data-prog>جولة ١ / ٢</div>
        <div class="hd-chip"><span data-kept>٠</span> نقطة</div>
      </div>
      <div class="hd-stage" data-stage>
        <div class="rounds" data-rounds><div class="rc on">١</div><div class="rc">٢</div></div>
        <div class="cake" data-cake>
          <div class="divider" data-divider></div>
        </div>
        <div class="panel" data-panel>
          <div class="t" data-pt>اقطع الحلويات</div>
          <div class="s" data-ps>حرّك الفاصل بين القطع</div>
        </div>
        <div class="foot" data-foot>
          <button class="hd-btn" data-confirm>خلّصت القطع</button>
        </div>
        <div class="hd-over" data-over style="display:none"></div>
      </div>
      <div class="hd-hint" data-hint>اللي بيقطع بياخد النص الأصغر — واللي بيختار بياخد الأكبر</div>`;
    container.appendChild(root);

    const q = function (s) { return root.querySelector(s); };
    const cake = q('[data-cake]'), divider = q('[data-divider]'), panel = q('[data-pt]');
    const psub = q('[data-ps]'), foot = q('[data-foot]'), confirmBtn = q('[data-confirm]');
    const over = q('[data-over]'), hint = q('[data-hint]'), prog = q('[data-prog]');
    const keptEl = q('[data-kept]'), roundsEl = q('[data-rounds]'), stage = q('[data-stage]');

    const N = 10, TOTAL_ROUNDS = 2, WAIT_MS = 22000;
    let vals = [], cutIdx = 5, round = 1, myKept = 0, ended = false;
    let role = api && api.isHost ? 'cut' : 'pick';
    let state = 'idle', waitId = 0, dragging = false, sides = [];

    function rollCake() {
      vals = [];
      for (let i = 0; i < N; i++) vals.push(2 + Math.floor(Math.random() * 8));
      cutIdx = 5;
    }
    function sideA() { return vals.slice(0, cutIdx).reduce(function (a, b) { return a + b; }, 0); }
    function sideB() { return vals.slice(cutIdx).reduce(function (a, b) { return a + b; }, 0); }

    function render() {
      Array.prototype.slice.call(cake.querySelectorAll('.sl, .side')).forEach(function (n) { n.remove(); });
      for (let i = 0; i < N; i++) {
        const s = hd.el('div', 'sl');
        s.style.flex = String(vals[i]);
        cake.appendChild(s);
      }
      const pctA = (sideA() / (sideA() + sideB())) * 100;
      const a = hd.el('div', 'side a'); a.style.width = pctA + '%';
      const b = hd.el('div', 'side b'); b.style.width = (100 - pctA) + '%';
      a.innerHTML = '<span class="tag">النص الأول</span>';
      b.innerHTML = '<span class="tag">النص التاني</span>';
      cake.appendChild(a); cake.appendChild(b);
      cake.appendChild(divider);
      sides = [a, b];
      divider.style.right = pctA + '%';
      keptEl.textContent = hd.num(myKept);
      prog.textContent = 'جولة ' + hd.num(round) + ' / ' + hd.num(TOTAL_ROUNDS);
      const rcs = roundsEl.children;
      for (let i = 0; i < rcs.length; i++) {
        rcs[i].className = 'rc' + (i + 1 === round ? ' on' : '') + (i + 1 < round ? ' done' : '');
      }
    }

    function setSideHighlight() {
      sides.forEach(function (s) { s.classList.remove('pickable', 'chosen'); });
    }

    function cutFromX(clientX) {
      const r = cake.getBoundingClientRect();
      const fromRight = r.right - clientX;         // RTL: index 0 at the right edge
      const frac = hd.clamp(fromRight / r.width, 0, 1);
      let acc = 0, total = sideA() + sideB(), idx = N - 1;
      const sum = vals.reduce(function (a, b) { return a + b; }, 0);
      for (let i = 0; i < N; i++) {
        acc += vals[i] / sum;
        if (frac <= acc) { idx = i; break; }
      }
      cutIdx = hd.clamp(idx + 1, 1, N - 1);
      render();
    }

    function askCut() {
      state = 'cut';
      setSideHighlight();
      panel.textContent = 'اقطع انت';
      psub.textContent = 'حرّك الفاصل بين القطع، وبعدين خلّصت';
      foot.style.display = 'flex';
      hint.textContent = 'خلي النصين قريبين من بعض — الخصم بياخد الأكبر';
      divider.style.display = 'block';
      sides.forEach(function (s) { s.classList.remove('pickable'); });
      waitId = setTimeout(function () {
        if (state !== 'cut') return;
        hint.textContent = 'لسه بتفكر؟ خد وقتك';
      }, 40000);
    }

    function sendCut() {
      if (state !== 'cut' || ended) return;
      clearTimeout(waitId);
      foot.style.display = 'none';
      divider.style.display = 'block';
      state = 'waitPick';
      panel.textContent = 'الخصم بيختار…';
      psub.textContent = 'قطعك: ' + hd.num(sideA()) + ' / ' + hd.num(sideB()) + ' نقطة';
      hint.textContent = 'مستنيين اختيار الخصم';
      try { api.send({ t: 'cc-cut', r: round, i: cutIdx, v: vals.slice() }); } catch (e) {}
      waitId = setTimeout(function () {
        if (state !== 'waitPick') return;
        const a = sideA(), b = sideB();
        applyPick(a >= b ? 'a' : 'b', true);
      }, WAIT_MS);
    }

    function applyPick(which, auto) {
      if (ended) return;
      clearTimeout(waitId);
      const a = sideA(), b = sideB();
      const mine = which === 'a' ? b : a;      // picker takes the chosen side; cutter keeps the other
      const chosenPts = which === 'a' ? a : b;
      if (role === 'cut') {
        myKept += mine;
        panel.textContent = 'الخصم خد ' + hd.num(chosenPts) + ' · انت ' + hd.num(mine);
      } else {
        myKept += chosenPts;
        panel.textContent = 'خدت ' + hd.num(chosenPts) + ' نقطة';
      }
      psub.textContent = auto ? 'الخصم مش متصل — لعبنا بالنيابة' : 'النتيجة: ' + hd.num(sideA()) + ' / ' + hd.num(sideB());
      keptEl.textContent = hd.num(myKept);
      sides.forEach(function (s, i) {
        if ((i === 0 && which === 'a') || (i === 1 && which === 'b')) s.classList.add('chosen');
      });
      hd.vib(10);
      state = 'between';
      setTimeout(nextRound, 1500);
    }

    function nextRound() {
      if (ended) return;
      if (round >= TOTAL_ROUNDS) { finish(); return; }
      round++;
      role = role === 'cut' ? 'pick' : 'cut';
      rollCake();
      render();
      setSideHighlight();
      if (role === 'cut') askCut(); else askPick();
    }

    function askPick() {
      state = 'waitCut';
      foot.style.display = 'none';
      divider.style.display = 'none';
      panel.textContent = 'الخصم بيقطع…';
      psub.textContent = 'استنى لحد ما يبعتلك قطعته';
      hint.textContent = 'لما يوصل القطع اختار النص اللي عاجبك';
      waitId = setTimeout(function () {
        if (state !== 'waitCut') return;
        cutIdx = 3 + Math.floor(Math.random() * 5);
        render();
        hint.textContent = 'الخصم مش متصل — قطعنا بالنيابة';
        enablePick();
      }, WAIT_MS);
    }

    function enablePick() {
      clearTimeout(waitId);
      state = 'pick';
      divider.style.display = 'block';
      panel.textContent = 'اختار نصك';
      psub.textContent = 'دوس على النص اللي عايزه';
      sides.forEach(function (s) { s.classList.add('pickable'); });
      hint.textContent = 'اللي بيختار بياخد الأكبر عادةً';
    }

    function choose(which) {
      if (state !== 'pick' || ended) return;
      sides.forEach(function (s) { s.classList.remove('pickable'); });
      try { api.send({ t: 'cc-pick', r: round, s: which }); } catch (e) {}
      applyPick(which, false);
    }

    function finish() {
      if (ended) return;
      ended = true;
      clearTimeout(waitId);
      foot.style.display = 'none';
      over.style.display = 'flex';
      over.innerHTML =
        '<div class="hd-lbl">مجموع اللي خدته في الجولتين</div>' +
        '<div class="hd-big">' + hd.num(myKept) + '</div>' +
        '<div class="hd-lbl">نقطة — أعلى أحسن</div>' +
        '<div class="hd-chip" style="margin-top:4px">النتيجة اتبعتت</div>' +
        '<div class="hd-note">استنى الخصم لحد ما يخلص</div>';
      hint.textContent = 'خلصت — ' + hd.num(myKept) + ' نقطة';
      hd.vib(16);
      try { api.setStatus('جمعت ' + hd.num(myKept) + ' نقطة'); } catch (e) {}
      try { api.end({ me: myKept, higherIsBetter: true }); } catch (e) {}
    }

    // ---- interaction
    function onDown(e) {
      if (state !== 'cut') return;
      dragging = true;
      if (e.cancelable) e.preventDefault();
      cutFromX(e.clientX);
    }
    function onMove(e) {
      if (!dragging || state !== 'cut') return;
      if (e.cancelable) e.preventDefault();
      cutFromX(e.clientX);
    }
    function onUp() { dragging = false; }
    function onSide(e) {
      if (state !== 'pick') return;
      const which = e.currentTarget === sides[0] ? 'a' : 'b';
      choose(which);
    }

    cake.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    confirmBtn.addEventListener('click', sendCut);

    if (api && api.onMessage) {
      api.onMessage(function (m) {
        if (!m || typeof m !== 'object') return;
        if (m.t === 'cc-cut' && m.r === round && role === 'pick') {
          if (Array.isArray(m.v) && m.v.length === N) vals = m.v.slice();
          cutIdx = hd.clamp(Number(m.i) || 5, 1, N - 1);
          render();
          enablePick();
        } else if (m.t === 'cc-pick' && m.r === round && role === 'cut') {
          applyPick(m.s === 'a' ? 'a' : 'b', false);
        }
      });
    }

    // bind side clicks after each render
    const bindSides = function () { sides.forEach(function (s) { s.addEventListener('pointerdown', onSide); }); };
    const origRender = render;
    render = function () { origRender(); bindSides(); };

    rollCake();
    render();
    if (role === 'cut') askCut(); else askPick();

    return function cleanup() {
      ended = true;
      clearTimeout(waitId);
      cake.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      confirmBtn.removeEventListener('click', sendCut);
      if (root.parentNode) root.parentNode.removeChild(root);
    };
  }

  window.HD_GAMES = window.HD_GAMES || [];
  if (!window.HD_GAMES.some(function (g) { return g.id === ID; })) {
    window.HD_GAMES.push({ id: ID, name: 'You cut, they choose', nameAr: 'اقطع وهو يختار', emoji: '🍰', kind: 'score', unit: 'نقطة', scale: 1, mount: mount });
  }
})();
