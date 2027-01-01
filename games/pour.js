/* ============================================================
   HD Games — Pour / صب
   kind: score · lower is better (distance from the line)
   Dependencies: none
   ============================================================ */
(function () {
  const ID = 'pour';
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

.hdg-pour .hd-stage{background:radial-gradient(circle at 50% 100%,rgba(99,230,255,.10),transparent 60%);cursor:pointer}
.hdg-pour .glass{position:relative;width:clamp(100px,32%,138px);height:min(460px,100%);border-radius:12px 12px 22px 22px;
background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.015));
border:2px solid rgba(255,255,255,.16);border-top:0;overflow:hidden;
box-shadow:inset 0 0 30px rgba(99,230,255,.06),0 24px 50px -30px #000}
.hdg-pour .liq{position:absolute;left:0;right:0;bottom:0;height:0%;
background:linear-gradient(180deg,#63e6ff,#2b9fd8 60%,#1b6f9e);transition:height .05s linear}
.hdg-pour .liq::after{content:"";position:absolute;left:0;right:0;top:-6px;height:12px;border-radius:50%;
background:rgba(160,240,255,.9);filter:blur(1px);opacity:.85}
.hdg-pour .shine{position:absolute;top:8px;bottom:8px;right:9px;width:7px;border-radius:6px;
background:linear-gradient(180deg,rgba(255,255,255,.22),transparent);pointer-events:none}
.hdg-pour .target{position:absolute;left:-6px;right:-6px;height:0;border-top:2px dashed rgba(251,191,36,.95);z-index:3}
.hdg-pour .target span{position:absolute;left:6px;top:-16px;font-size:10.5px;font-weight:800;color:#fde68a;
white-space:nowrap;background:rgba(12,18,26,.72);border-radius:6px;padding:1px 6px}
.hdg-pour .jet{position:absolute;top:0;left:50%;transform:translateX(-50%);width:5px;height:0;
background:linear-gradient(180deg,rgba(160,240,255,.95),rgba(99,230,255,.15));border-radius:4px;opacity:0;transition:opacity .12s}
.hdg-pour .jet.on{height:70px;opacity:1}
.hdg-pour .drop{position:absolute;top:0;left:50%;width:6px;height:9px;margin-left:-3px;border-radius:50%;
background:#9be9ff;opacity:.9;pointer-events:none}
.hdg-pour .tick{position:absolute;left:0;width:8px;height:1px;background:rgba(255,255,255,.14)}
.hdg-pour .press{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);font-size:11.5px;color:var(--mut);white-space:nowrap}
`;

  function mount(container, api) {
    const root = hd.el('div', 'hdg hdg-pour');
    root.setAttribute('dir', 'rtl');
    root.innerHTML = `<style>${CSS}</style>
      <div class="hd-top">
        <div class="hd-chip dim">وقّف الصب عند الخط</div>
        <div class="hd-chip"><span data-live>٠٪</span></div>
      </div>
      <div class="hd-stage" data-stage>
        <div class="glass" data-glass>
          <div class="liq" data-liq></div>
          <div class="shine"></div>
          <div class="target" data-target style="bottom:0"><span>الخط</span></div>
          <div class="jet" data-jet></div>
        </div>
        <div class="press" data-press>اضغط باستمرار على الشاشة عشان تصب</div>
      </div>
      <div class="hd-hint" data-hint>شيل صباعك عند الخط بالظبط</div>`;
    container.appendChild(root);

    const q = function (s) { return root.querySelector(s); };
    const stage = q('[data-stage]'), liq = q('[data-liq]'), targetEl = q('[data-target]');
    const jet = q('[data-jet]'), live = q('[data-live]'), hint = q('[data-hint]'), press = q('[data-press]');

    const TARGET = 52 + Math.random() * 34;   // 52 .. 86 %
    const RATE = 46;                          // % per second
    let level = 0, pouring = false, done = false, rafId = 0, last = 0, settleId = 0;

    targetEl.style.bottom = TARGET.toFixed(2) + '%';
    live.textContent = '٠٪';

    for (let i = 1; i < 8; i++) {
      const t = hd.el('div', 'tick'); t.style.bottom = (i * 12.5) + '%'; q('[data-glass]').appendChild(t);
    }

    function render() {
      liq.style.height = level.toFixed(2) + '%';
      live.textContent = hd.num(level, 0) + '٪';
    }

    function tick() {
      if (!pouring || done) return;
      const now = performance.now();
      const dt = Math.min(48, now - last) / 1000;
      last = now;
      level = Math.min(100, level + RATE * dt);
      render();
      if (level >= 100) { hint.textContent = 'فاض! شيل صباعك'; }
      rafId = requestAnimationFrame(tick);
    }

    function down(e) {
      if (done) return;
      if (e && e.cancelable) e.preventDefault();
      if (pouring) return;
      pouring = true;
      jet.classList.add('on');
      press.textContent = 'سيب عند الخط';
      hint.textContent = 'كمّل…';
      last = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    function up() {
      if (!pouring || done) return;
      pouring = false;
      cancelAnimationFrame(rafId);
      jet.classList.remove('on');
      press.textContent = '';
      settleId = setTimeout(finish, 420);
    }

    function finish() {
      if (done) return;
      done = true;
      cancelAnimationFrame(rafId);
      const diff = Math.abs(level - TARGET);
      const score = Math.round(diff * 10);            // tenths of a percent
      const exact = level >= TARGET;
      hint.textContent = exact ? 'عدّيت الخط بـ ' + hd.num(diff, 1) + '٪' : 'ناقص ' + hd.num(diff, 1) + '٪ عن الخط';
      const over = hd.el('div', 'hd-over');
      over.innerHTML =
        '<div class="hd-lbl">' + (exact ? 'عدّيت الخط' : 'قبل الخط') + '</div>' +
        '<div class="hd-big">' + hd.num(diff, 1) + '<span style="font-size:22px">٪</span></div>' +
        '<div class="hd-lbl">بعدك عن الخط — أقل أحسن</div>' +
        '<div class="hd-chip" style="margin-top:4px">النتيجة اتبعتت</div>' +
        '<div class="hd-note">استنى الخصم لحد ما يخلص</div>';
      stage.appendChild(over);
      try { api.setStatus('بعدك ' + hd.num(diff, 1) + '٪ عن الخط — مستنيين الخصم'); } catch (e) {}
      hd.vib(exact ? 14 : [8, 40, 8]);
      try { api.end({ me: score, higherIsBetter: false }); } catch (e) {}
    }

    stage.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);

    return function cleanup() {
      done = true; pouring = false;
      cancelAnimationFrame(rafId); clearTimeout(settleId);
      stage.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      if (root.parentNode) root.parentNode.removeChild(root);
    };
  }

  window.HD_GAMES = window.HD_GAMES || [];
  if (!window.HD_GAMES.some(function (g) { return g.id === ID; })) {
    window.HD_GAMES.push({ id: ID, name: 'Pour', nameAr: 'صب', emoji: '🥤', kind: 'score', unit: '٪', scale: 0.1, mount: mount });
  }
})();
