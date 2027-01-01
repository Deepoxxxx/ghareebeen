/* ============================================================
   HD Games — Halves / نصين
   kind: score · lower is better (area error in tenths of a percent)
   Dependencies: none (canvas 2D)
   ============================================================ */
(function () {
  const ID = 'halves';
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

.hdg-halves .hd-stage{background:radial-gradient(circle at 50% 50%,rgba(99,230,255,.07),transparent 65%);touch-action:none}
.hdg-halves canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.hdg-halves .bar{position:absolute;left:10px;right:10px;bottom:10px;z-index:3;display:flex;gap:8px}
.hdg-halves .bar .hd-btn{flex:1}
.hdg-halves .hintline{position:absolute;top:10px;left:0;right:0;text-align:center;font-size:11.5px;color:#8b9cb3;z-index:2;pointer-events:none}
`;

  function mount(container, api) {
    const root = hd.el('div', 'hdg hdg-halves');
    root.setAttribute('dir', 'rtl');
    root.innerHTML = `<style>${CSS}</style>
      <div class="hd-top">
        <div class="hd-chip dim">اقطع الشكل نصين بالظبط</div>
        <div class="hd-chip" data-live>٥٠٪</div>
      </div>
      <div class="hd-stage" data-stage>
        <canvas data-cv></canvas>
        <div class="hintline">اسحب الخط وشوف النصين — الهدف نص بالظبط</div>
        <div class="bar" data-bar>
          <button class="hd-btn" data-cut>اقطع هنا</button>
        </div>
        <div class="hd-over" data-over style="display:none"></div>
      </div>
      <div class="hd-hint" data-hint>الفكرة: خلي مساحة النصين زي بعض</div>`;
    container.appendChild(root);

    const q = function (s) { return root.querySelector(s); };
    const stage = q('[data-stage]'), cv = q('[data-cv]'), live = q('[data-live]');
    const hint = q('[data-hint]'), cutBtn = q('[data-cut]'), over = q('[data-over]'), bar = q('[data-bar]');
    const ctx = cv.getContext('2d');

    let pts = [], total = 0, cutX = 0, minX = 0, maxX = 0, box = 0, offX = 0, offY = 0;
    let dragging = false, done = false, ready = false;

    function gen(S) {
      const cx = 0, cy = 0, R = S * 0.36;
      const a = Math.random() * 6.28, b = Math.random() * 6.28;
      const k1 = 1.4 + Math.random() * 1.8, k2 = 2.6 + Math.random() * 2.4;
      const rot = Math.random() * 6.28;
      const out = [];
      for (let i = 0; i < 96; i++) {
        const th = (i / 96) * Math.PI * 2;
        let r = 1 + 0.24 * Math.sin(k1 * th + a) + 0.15 * Math.sin(k2 * th + b);
        if (r < 0.6) r = 0.6;
        const x = Math.cos(th) * r * R, y = Math.sin(th) * r * R;
        out.push([x * Math.cos(rot) - y * Math.sin(rot), x * Math.sin(rot) + y * Math.cos(rot)]);
      }
      return out;
    }
    function area(p) {
      let s = 0;
      for (let i = 0; i < p.length; i++) { const n = p[(i + 1) % p.length]; s += p[i][0] * n[1] - n[0] * p[i][1]; }
      return Math.abs(s) / 2;
    }
    function clipLeft(p, x) {
      const out = [];
      for (let i = 0; i < p.length; i++) {
        const A = p[i], B = p[(i + 1) % p.length];
        const ain = A[0] <= x, bin = B[0] <= x;
        if (ain) out.push(A);
        if (ain !== bin) { const t = (x - A[0]) / (B[0] - A[0]); out.push([x, A[1] + t * (B[1] - A[1])]); }
      }
      return out;
    }
    function path(p) {
      ctx.beginPath();
      ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]);
      ctx.closePath();
    }
    function splitPct() {
      const l = area(clipLeft(pts, cutX));
      return (l / total) * 100;
    }
    function draw() {
      if (!ready) return;
      const w = cv.clientWidth, h = cv.clientHeight;
      const dpr = Math.min(2.5, window.devicePixelRatio || 1);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(offX, offY);
      path(pts);
      ctx.fillStyle = 'rgba(99,230,255,.10)';
      ctx.fill();
      const left = clipLeft(pts, cutX);
      if (left.length > 2) {
        const g = ctx.createLinearGradient(minX, 0, cutX, 0);
        g.addColorStop(0, 'rgba(99,230,255,.55)');
        g.addColorStop(1, 'rgba(167,139,250,.55)');
        path(left); ctx.fillStyle = g; ctx.fill();
      }
      path(pts);
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.stroke();
      // cut line
      ctx.beginPath();
      ctx.moveTo(cutX, -box / 2 - 6); ctx.lineTo(cutX, box / 2 + 6);
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2; ctx.setLineDash([7, 6]); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(cutX, -box / 2 - 6, 8, 0, 6.283);
      ctx.fillStyle = '#fbbf24'; ctx.fill();
      ctx.beginPath(); ctx.arc(cutX, box / 2 + 6, 6, 0, 6.283); ctx.fill();
      ctx.restore();
      const p = splitPct();
      live.textContent = 'فرق ' + hd.num(Math.abs(p - (100 - p)), 0) + '٪';
    }
    function fit() {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2.5, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      box = Math.min(w, h) - 46;
      offX = w / 2; offY = h / 2 - 8;
      if (!pts.length) { pts = gen(box); total = area(pts); }
      let a = 1e9, b = -1e9;
      for (let i = 0; i < pts.length; i++) { a = Math.min(a, pts[i][0]); b = Math.max(b, pts[i][0]); }
      minX = a + (b - a) * 0.16; maxX = b - (b - a) * 0.16;
      if (!cutX) cutX = (a + b) / 2;
      cutX = hd.clamp(cutX, minX, maxX);
      ready = true;
      draw();
    }

    function setCut(clientX) {
      if (done) return;
      const r = cv.getBoundingClientRect();
      cutX = hd.clamp(clientX - r.left - offX, minX, maxX);
      draw();
    }
    function down(e) { if (done) return; dragging = true; if (e.cancelable) e.preventDefault(); setCut(e.clientX); }
    function move(e) { if (!dragging || done) return; if (e.cancelable) e.preventDefault(); setCut(e.clientX); }
    function up() { dragging = false; }

    function finish() {
      if (done) return;
      done = true;
      const p = splitPct();
      const err = Math.abs(p - 50);
      const score = Math.round(err * 10);
      hint.textContent = 'فرق ' + hd.num(err, 1) + '٪ بين النصين';
      bar.style.display = 'none';
      over.style.display = 'flex';
      over.innerHTML =
        '<div class="hd-lbl">النصين ' + hd.num(p, 1) + '٪ و ' + hd.num(100 - p, 1) + '٪</div>' +
        '<div class="hd-big">' + hd.num(err, 1) + '<span style="font-size:22px">٪</span></div>' +
        '<div class="hd-lbl">الفرق عن النص — أقل أحسن</div>' +
        '<div class="hd-chip" style="margin-top:4px">النتيجة اتبعتت</div>' +
        '<div class="hd-note">استنى الخصم لحد ما يخلص</div>';
      hd.vib(err < 1 ? 20 : 10);
      try { api.setStatus('فرق ' + hd.num(err, 1) + '٪ عن النص'); } catch (e) {}
      try { api.end({ me: score, higherIsBetter: false }); } catch (e) {}
    }

    cutBtn.addEventListener('click', finish);
    cv.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    const onResize = function () { ready = false; pts = []; total = 0; cutX = 0; fit(); };
    window.addEventListener('resize', onResize);
    const t = setTimeout(fit, 30);
    fit();

    return function cleanup() {
      done = true;
      clearTimeout(t);
      cutBtn.removeEventListener('click', finish);
      cv.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('resize', onResize);
      if (root.parentNode) root.parentNode.removeChild(root);
    };
  }

  window.HD_GAMES = window.HD_GAMES || [];
  if (!window.HD_GAMES.some(function (g) { return g.id === ID; })) {
    window.HD_GAMES.push({ id: ID, name: 'Halves', nameAr: 'نصين', emoji: '✂️', kind: 'score', unit: '٪', scale: 0.1, mount: mount });
  }
})();
