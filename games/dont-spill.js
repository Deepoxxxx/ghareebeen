/* ============================================================
   HD Games — Don't spill / متكبّش
   kind: score · lower is better (ml spilled + ml short)
   Dependencies: none
   ============================================================ */
(function () {
  const ID = 'dont-spill';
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

.hdg-spill .hd-stage{background:radial-gradient(circle at 50% 100%,rgba(99,230,255,.08),transparent 62%);cursor:pointer}
.hdg-spill .cups{display:flex;align-items:flex-end;gap:30px;height:min(380px,100%)}
.hdg-spill .cupwrap{display:flex;flex-direction:column;align-items:center;gap:7px;height:100%}
.hdg-spill .caplbl{font-size:11px;color:var(--mut);font-weight:800;white-space:nowrap}
.hdg-spill .cup{position:relative;flex:1;width:clamp(66px,22%,88px);border-radius:8px 8px 18px 18px;
background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.015));
border:2px solid rgba(255,255,255,.15);border-top:0;overflow:hidden;transition:box-shadow .2s,border-color .2s}
.hdg-spill .cup.active{border-color:rgba(99,230,255,.7);box-shadow:0 0 0 3px rgba(99,230,255,.14),0 0 34px -6px rgba(99,230,255,.5)}
.hdg-spill .cup .liq{position:absolute;left:0;right:0;bottom:0;height:0%;
background:linear-gradient(180deg,#63e6ff,#2b9fd8 62%,#1b6f9e)}
.hdg-spill .cup .liq::after{content:"";position:absolute;left:0;right:0;top:-5px;height:10px;border-radius:50%;background:rgba(160,240,255,.85)}
.hdg-spill .cup.hot .liq{background:linear-gradient(180deg,#fb7185,#e11d48 60%,#9f1239)}
.hdg-spill .min{position:absolute;left:0;right:0;border-top:1px dashed rgba(251,191,36,.55);z-index:2}
.hdg-spill .min span{position:absolute;right:6px;top:-15px;font-size:10px;color:#fbbf24;font-weight:800}
.hdg-spill .rim{position:absolute;top:-1px;left:0;right:0;height:3px;background:rgba(251,113,133,.5)}
.hdg-spill .splash{position:absolute;top:-6px;left:50%;width:120%;height:16px;transform:translateX(-50%);
background:radial-gradient(ellipse at center,rgba(251,113,133,.9),transparent 70%);opacity:0;pointer-events:none}
.hdg-spill .splash.on{opacity:1;animation:hdspl .35s infinite alternate}
@keyframes hdspl{from{transform:translateX(-50%) scaleX(.9)}to{transform:translateX(-50%) scaleX(1.15)}}
`;

  function mount(container, api) {
    const root = hd.el('div', 'hdg hdg-spill');
    root.setAttribute('dir', 'rtl');
    root.innerHTML = `<style>${CSS}</style>
      <div class="hd-top">
        <div class="hd-chip dim" data-prog>كوباية ١ / ٦</div>
        <div class="hd-chip"><span data-ov>٠</span> مل كبّ</div>
      </div>
      <div class="hd-stage" data-stage>
        <div class="cups">
          <div class="cupwrap">
            <div class="caplbl">كوباية ١</div>
            <div class="cup" data-cup="0">
              <div class="liq" data-liq></div>
              <div class="min" style="bottom:50%"><span>٥٠</span></div>
              <div class="rim"></div>
              <div class="splash" data-splash></div>
            </div>
          </div>
          <div class="cupwrap">
            <div class="caplbl">كوباية ٢</div>
            <div class="cup" data-cup="1">
              <div class="liq" data-liq></div>
              <div class="min" style="bottom:50%"><span>٥٠</span></div>
              <div class="rim"></div>
              <div class="splash" data-splash></div>
            </div>
          </div>
        </div>
      </div>
      <div class="hd-hint" data-hint>اضغط باستمرار عشان تصب · سيب قبل ما يفوّت</div>`;
    container.appendChild(root);

    const q = function (s) { return root.querySelector(s); };
    const stage = q('[data-stage]'), hint = q('[data-hint]'), prog = q('[data-prog]'), ovEl = q('[data-ov]');
    const cups = [q('[data-cup="0"]'), q('[data-cup="1"]')];
    const liqs = [cups[0].querySelector('[data-liq]'), cups[1].querySelector('[data-liq]')];
    const splashes = [cups[0].querySelector('[data-splash]'), cups[1].querySelector('[data-splash]')];

    const POURS = 6, RATE = 34, MIN = 50, CAP = 100, HARD = 122;
    const levels = [0, 0];
    let step = 0, active = 0, pouring = false, done = false, rafId = 0, last = 0, gapId = 0;
    let overflow = 0, deficit = 0, spills = 0, closed = [false, false];

    function render() {
      for (let i = 0; i < 2; i++) {
        liqs[i].style.height = Math.min(100, levels[i]).toFixed(1) + '%';
        cups[i].classList.toggle('hot', levels[i] > CAP - 6);
      }
      ovEl.textContent = hd.num(Math.round(overflow));
    }

    function setActive(i) {
      active = i;
      cups[0].classList.toggle('active', i === 0);
      cups[1].classList.toggle('active', i === 1);
      prog.textContent = 'كوباية ' + hd.num(step + 1) + ' / ' + hd.num(POURS) + ' · ' + (i === 0 ? '١' : '٢');
    }

    function tick() {
      if (!pouring || done) return;
      const now = performance.now();
      const dt = Math.min(48, now - last) / 1000;
      last = now;
      const before = levels[active];
      levels[active] = Math.min(HARD, before + RATE * dt);
      if (levels[active] > CAP) {
        const add = Math.min(levels[active], before + RATE * dt) - Math.max(before, CAP);
        if (add > 0) { overflow += add; if (!closed[active]) { spills++; closed[active] = true; } }
        splashes[active].classList.add('on');
        hint.textContent = 'كبّيت! سيب حالًا';
        hd.vib(6);
        if (levels[active] >= HARD) { up(); return; }
      }
      render();
      rafId = requestAnimationFrame(tick);
    }

    function down(e) {
      if (done || pouring || gapId) return;
      if (e && e.cancelable) e.preventDefault();
      pouring = true; last = performance.now();
      hint.textContent = 'كمّل… سيب قبل الحرف';
      rafId = requestAnimationFrame(tick);
    }

    function up() {
      if (!pouring || done) return;
      pouring = false;
      cancelAnimationFrame(rafId);
      splashes[active].classList.remove('on');
      step++;
      if (step >= POURS) { finish(); return; }
      setActive(step % 2);
      gapId = setTimeout(function () { gapId = 0; hint.textContent = 'دور الكوباية ' + (active === 0 ? '١' : '٢') + ' — اضغط واستمر'; }, 620);
    }

    function finish() {
      if (done) return;
      done = true;
      cancelAnimationFrame(rafId);
      for (let i = 0; i < 2; i++) if (levels[i] < MIN) deficit += MIN - levels[i];
      const score = Math.round(overflow + deficit);
      const over = hd.el('div', 'hd-over');
      over.innerHTML =
        '<div class="hd-lbl">كبّيت ' + hd.num(Math.round(overflow)) + ' مل · ناقص ' + hd.num(Math.round(deficit)) + ' مل</div>' +
        '<div class="hd-big">' + hd.num(score) + '<span style="font-size:20px"> مل</span></div>' +
        '<div class="hd-lbl">كبّ ونقص — أقل أحسن</div>' +
        '<div class="hd-chip" style="margin-top:4px">النتيجة اتبعتت</div>' +
        '<div class="hd-note">استنى الخصم لحد ما يخلص</div>';
      stage.appendChild(over);
      hint.textContent = 'خلصت — ' + hd.num(spills) + ' كبّة';
      try { api.setStatus('كبّيت ' + hd.num(Math.round(overflow)) + ' مل — مستنيين الخصم'); } catch (e) {}
      hd.vib(spills ? [10, 50, 10] : 16);
      try { api.end({ me: score, higherIsBetter: false }); } catch (e) {}
    }

    setActive(0);
    render();
    stage.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);

    return function cleanup() {
      done = true; pouring = false;
      cancelAnimationFrame(rafId); clearTimeout(gapId);
      stage.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (root.parentNode) root.parentNode.removeChild(root);
    };
  }

  window.HD_GAMES = window.HD_GAMES || [];
  if (!window.HD_GAMES.some(function (g) { return g.id === ID; })) {
    window.HD_GAMES.push({ id: ID, name: "Don't spill", nameAr: 'متكبّش', emoji: '💧', kind: 'score', unit: 'مل', scale: 1, mount: mount });
  }
})();
