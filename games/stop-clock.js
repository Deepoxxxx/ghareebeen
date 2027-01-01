/* ============================================================
   HD Games — Stop the clock / الساعة المخفية
   kind: score · lower is better (|elapsed - 10s| in ms)
   Dependencies: none
   ============================================================ */
(function () {
  const ID = 'stop-clock';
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

.hdg-sc .hd-stage{background:radial-gradient(circle at 50% 50%,rgba(167,139,250,.10),transparent 62%);cursor:pointer}
.hdg-sc .ctr{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:18px}
.hdg-sc .orbwrap{position:relative;width:clamp(150px,50%,220px);aspect-ratio:1;display:grid;place-items:center}
.hdg-sc .orb{position:absolute;inset:0;border-radius:50%;
background:radial-gradient(circle at 40% 34%,rgba(167,139,250,.75),rgba(99,230,255,.22) 55%,rgba(99,230,255,0) 72%);
filter:blur(1px);animation:hdbreathe 5.2s ease-in-out infinite}
.hdg-sc .orb2{position:absolute;width:58%;height:58%;border-radius:50%;border:1px solid rgba(255,255,255,.16);
animation:hdbreathe 3.4s ease-in-out infinite reverse}
@keyframes hdbreathe{0%,100%{transform:scale(.88);opacity:.6}50%{transform:scale(1.12);opacity:1}}
.hdg-sc .txt{text-align:center}
.hdg-sc .txt .q{font-size:40px;font-weight:900;letter-spacing:-1px;line-height:1.1}
.hdg-sc .txt .s{font-size:12.5px;color:var(--mut);margin-top:6px;max-width:260px;line-height:1.5}
.hdg-sc .stopbar{position:absolute;left:12px;right:12px;bottom:12px;z-index:3}
.hdg-sc .stopbar .hd-btn{width:100%;background:linear-gradient(135deg,#fb7185,#f43f5e);color:#2a0410;
box-shadow:0 10px 26px -12px rgba(244,63,94,.9)}
`;

  function mount(container, api) {
    const root = hd.el('div', 'hdg hdg-sc');
    root.setAttribute('dir', 'rtl');
    root.innerHTML = `<style>${CSS}</style>
      <div class="hd-top">
        <div class="hd-chip dim">وقّف عند ١٠ ثواني</div>
        <div class="hd-chip">الساعة مخفية</div>
      </div>
      <div class="hd-stage" data-stage>
        <div class="ctr">
          <div class="orbwrap"><div class="orb"></div><div class="orb2"></div></div>
          <div class="txt" data-ctr>
            <div class="q">١٠٫٠٠</div>
            <div class="s">عدّ في سرك… من غير ساعة</div>
          </div>
        </div>
        <div class="stopbar" data-bar style="display:none">
          <button class="hd-btn" data-stop>وقّف</button>
        </div>
        <div class="hd-over" data-over>
          <div style="font-size:32px;line-height:1">⏱️</div>
          <div style="font-weight:900;font-size:18px">الساعة مخفية</div>
          <div class="hd-lbl" style="max-width:250px">من غير أي أرقام. عدّ ١٠ ثواني في دماغك ودوس وقّف في الوقت المناسب.</div>
          <button class="hd-btn" data-start>ابدأ</button>
        </div>
      </div>
      <div class="hd-hint" data-hint>مفيش أي مؤشر للوقت — ده التحدي</div>`;
    container.appendChild(root);

    const q = function (s) { return root.querySelector(s); };
    const stage = q('[data-stage]'), over = q('[data-over]'), bar = q('[data-bar]');
    const ctr = q('[data-ctr]'), hint = q('[data-hint]'), stopBtn = q('[data-stop]'), startBtn = q('[data-start]');

    const TARGET = 10000, LIMIT = 26000;
    let t0 = 0, running = false, ended = false, stopId = 0;

    function begin() {
      if (running || ended) return;
      over.style.display = 'none';
      bar.style.display = 'block';
      ctr.innerHTML = '<div class="q">عدّ…</div><div class="s">ودوس وقّف عند ١٠ بالظبط</div>';
      t0 = performance.now(); running = true;
      hint.textContent = 'مركّز؟ متعدّش بسرعة';
      stopId = setTimeout(stop, LIMIT);
    }

    function stop() {
      if (!running || ended) return;
      ended = true; running = false;
      clearTimeout(stopId);
      const elapsed = Math.min(LIMIT, performance.now() - t0);
      const diff = Math.round(Math.abs(elapsed - TARGET));
      const sec = elapsed / 1000;
      bar.style.display = 'none';
      ctr.innerHTML = '<div class="q" style="font-size:34px">' + hd.num(sec, 2) + '<span style="font-size:16px">ث</span></div>' +
        '<div class="s">' + (elapsed > TARGET ? 'عدّيت الـ١٠ ثواني' : 'وقفت قبل الـ١٠ ثواني') + '</div>';
      over.style.display = 'flex';
      over.innerHTML =
        '<div class="hd-lbl">وقفت عند ' + hd.num(sec, 2) + ' ثانية</div>' +
        '<div class="hd-big">' + hd.num(diff) + '<span style="font-size:18px"> مللي</span></div>' +
        '<div class="hd-lbl">بعدك عن ١٠ ثواني — أقل أحسن</div>' +
        '<div class="hd-chip" style="margin-top:4px">النتيجة اتبعتت</div>' +
        '<div class="hd-note">استنى الخصم لحد ما يخلص</div>';
      hint.textContent = 'خلصت — ' + hd.num(diff) + ' مللي بعيد';
      hd.vib(diff < 300 ? 18 : [8, 40, 8]);
      try { api.setStatus('بعدك ' + hd.num(diff) + ' مللي عن ١٠ ثواني'); } catch (e) {}
      try { api.end({ me: diff, higherIsBetter: false }); } catch (e) {}
    }

    function onStage(e) {
      if (!running) return;
      if (e && e.cancelable) e.preventDefault();
      stop();
    }

    startBtn.addEventListener('click', begin);
    stopBtn.addEventListener('click', function (e) { e.stopPropagation(); stop(); });
    stage.addEventListener('pointerdown', onStage);

    return function cleanup() {
      running = false; ended = true;
      clearTimeout(stopId);
      startBtn.removeEventListener('click', begin);
      stage.removeEventListener('pointerdown', onStage);
      if (root.parentNode) root.parentNode.removeChild(root);
    };
  }

  window.HD_GAMES = window.HD_GAMES || [];
  if (!window.HD_GAMES.some(function (g) { return g.id === ID; })) {
    window.HD_GAMES.push({ id: ID, name: 'Stop the clock', nameAr: 'الساعة المخفية', emoji: '⏱️', kind: 'score', unit: 'مللي', scale: 1, mount: mount });
  }
})();
