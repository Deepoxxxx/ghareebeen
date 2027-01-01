/* ============================================================
   HD Games — Bounce shot / الكورة والحفرة
   kind: score · lower is better (total strokes, 3 holes)
   Dependencies: none (canvas 2D)
   ============================================================ */
(function () {
  const ID = 'bounce-shot';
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

.hdg-bounce .hd-stage{background:linear-gradient(180deg,#0d1a16,#080d10);touch-action:none}
.hdg-bounce canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.hdg-bounce .hd-over{z-index:7}
`;

  function mount(container, api) {
    const root = hd.el('div', 'hdg hdg-bounce');
    root.setAttribute('dir', 'rtl');
    root.innerHTML = `<style>${CSS}</style>
      <div class="hd-top">
        <div class="hd-chip dim" data-prog>حفرة ١ / ٣</div>
        <div class="hd-chip"><span data-strokes>٠</span> ضربة</div>
      </div>
      <div class="hd-stage" data-stage>
        <canvas data-cv></canvas>
        <div class="hd-over" data-over>
          <div style="font-size:32px;line-height:1">⛳</div>
          <div style="font-weight:900;font-size:18px">ارتد الكورة في الحفرة</div>
          <div class="hd-lbl" style="max-width:252px">اسحب من ناحية الكورة وأنت راجع، وسيب عشان تضرب. أقل ضربات في ٣ حفر = نتيجة أحسن.</div>
          <button class="hd-btn" data-start>ابدأ</button>
        </div>
      </div>
      <div class="hd-hint" data-hint>اسحب للخلف وسيب — زي المقاليع</div>`;
    container.appendChild(root);

    const q = function (s) { return root.querySelector(s); };
    const stage = q('[data-stage]'), cv = q('[data-cv]'), over = q('[data-over]');
    const prog = q('[data-prog]'), strokesEl = q('[data-strokes]'), hint = q('[data-hint]'), startBtn = q('[data-start]');
    const ctx = cv.getContext('2d');

    let R = 8, HOLE_R = 16;
    const FRICTION = 1.35, WALL = 0.82, MAXV = 1500, MAX_STROKES = 9;
    let W = 0, H = 0, dpr = 1;
    let ball = { x: 0, y: 0, vx: 0, vy: 0 };
    let hole = { x: 0, y: 0 }, obstacles = [];
    let holeIdx = 0, strokes = 0, total = 0, running = false, ended = false, sunk = false;
    let rafId = 0, last = 0, acc = 0, aiming = false, aim = { x: 0, y: 0 }, tween = 0;

    function fit() {
      const r = stage.getBoundingClientRect();
      W = r.width; H = r.height;
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const s = hd.clamp(Math.min(W, H) / 460, 0.9, 1.7);
      R = 8 * s; HOLE_R = 16 * s;
    }

    function layout(i) {
      const pad = 34;
      const spots = [
        { h: [0.5, 0.20], o: [] },
        { h: [0.30, 0.19], o: [[0.58, 0.46, 0.34, 0.05]] },
        { h: [0.72, 0.17], o: [[0.06, 0.42, 0.34, 0.05], [0.42, 0.62, 0.40, 0.05]] }
      ];
      const s = spots[i % spots.length];
      hole = { x: W * s.h[0], y: H * s.h[1] };
      obstacles = s.o.map(function (o) {
        return { x: W * o[0], y: H * o[1], w: W * o[2], h: H * o[3] };
      });
      ball.x = W * 0.5; ball.y = H - 46; ball.vx = 0; ball.vy = 0;
      sunk = false; strokes = 0;
      prog.textContent = 'حفرة ' + hd.num(i + 1) + ' / ٣';
      strokesEl.textContent = hd.num(total + strokes);
      void pad;
    }

    function phys(dt) {
      if (sunk) return;
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      const damp = Math.exp(-FRICTION * dt);
      ball.vx *= damp; ball.vy *= damp;
      if (Math.abs(ball.vx) < 6) ball.vx = 0;
      if (Math.abs(ball.vy) < 6) ball.vy = 0;

      // walls
      if (ball.x - R < 0) { ball.x = R; ball.vx = Math.abs(ball.vx) * WALL; }
      if (ball.x + R > W) { ball.x = W - R; ball.vx = -Math.abs(ball.vx) * WALL; }
      if (ball.y - R < 0) { ball.y = R; ball.vy = Math.abs(ball.vy) * WALL; }
      if (ball.y + R > H) { ball.y = H - R; ball.vy = -Math.abs(ball.vy) * WALL; }

      // obstacles
      for (let i = 0; i < obstacles.length; i++) {
        const o = obstacles[i];
        if (ball.x + R > o.x && ball.x - R < o.x + o.w && ball.y + R > o.y && ball.y - R < o.y + o.h) {
          const ox1 = (o.x - (ball.x + R)), ox2 = ((o.x + o.w) - (ball.x - R));
          const oy1 = (o.y - (ball.y + R)), oy2 = ((o.y + o.h) - (ball.y - R));
          const mx = Math.abs(ox1) < Math.abs(ox2) ? ox1 : ox2;
          const my = Math.abs(oy1) < Math.abs(oy2) ? oy1 : oy2;
          if (Math.abs(mx) < Math.abs(my)) { ball.x += mx; ball.vx = -ball.vx * WALL; }
          else { ball.y += my; ball.vy = -ball.vy * WALL; }
        }
      }

      // hole
      const dx = ball.x - hole.x, dy = ball.y - hole.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      const sp = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
      if (d < HOLE_R * 0.75 && sp < 430) {
        sunk = true; ball.vx = 0; ball.vy = 0;
        hd.vib(18);
        hint.textContent = 'دخلت! ' + hd.num(strokes) + ' ضربة';
        setTimeout(function () {
          total += strokes;
          strokesEl.textContent = hd.num(total);
          holeIdx++;
          if (holeIdx >= 3) finish(); else { layout(holeIdx); draw(); }
        }, 800);
      }
    }

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      // felt
      const g = ctx.createRadialGradient(W / 2, H * 0.3, 20, W / 2, H * 0.5, Math.max(W, H) * 0.9);
      g.addColorStop(0, 'rgba(52,211,153,.10)');
      g.addColorStop(1, 'rgba(52,211,153,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // frame
      ctx.strokeStyle = 'rgba(255,255,255,.07)'; ctx.lineWidth = 2;
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(3, 3, W - 6, H - 6, 14); ctx.stroke(); }
      // hole
      ctx.beginPath(); ctx.arc(hole.x, hole.y, HOLE_R, 0, 6.283);
      ctx.fillStyle = '#04120c'; ctx.fill();
      ctx.strokeStyle = 'rgba(52,211,153,.65)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.beginPath(); ctx.arc(hole.x, hole.y, HOLE_R + 4, 0, 6.283);
      ctx.strokeStyle = 'rgba(52,211,153,.18)'; ctx.lineWidth = 1; ctx.stroke();
      // obstacles
      obstacles.forEach(function (o) {
        ctx.fillStyle = 'rgba(255,255,255,.10)';
        if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(o.x, o.y, o.w, o.h, 6); ctx.fill(); }
        else ctx.fillRect(o.x, o.y, o.w, o.h);
        ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1;
        if (ctx.roundRect) ctx.stroke();
      });
      // ball
      if (!sunk) {
        ctx.beginPath(); ctx.arc(ball.x, ball.y, R, 0, 6.283);
        const bg = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 1, ball.x, ball.y, R);
        bg.addColorStop(0, '#ffffff'); bg.addColorStop(1, '#9fb3c8');
        ctx.fillStyle = bg; ctx.fill();
        ctx.shadowColor = 'rgba(255,255,255,.5)'; ctx.shadowBlur = 12;
        ctx.fill(); ctx.shadowBlur = 0;
      }
      // aim
      if (aiming) {
        const dx = aim.x - ball.x, dy = aim.y - ball.y;
        const len = Math.min(150, Math.sqrt(dx * dx + dy * dy));
        if (len > 4) {
          const ux = dx / Math.sqrt(dx * dx + dy * dy), uy = dy / Math.sqrt(dx * dx + dy * dy);
          ctx.setLineDash([5, 7]);
          ctx.beginPath(); ctx.moveTo(ball.x, ball.y);
          ctx.lineTo(ball.x + ux * len, ball.y + uy * len);
          ctx.strokeStyle = 'rgba(99,230,255,.85)'; ctx.lineWidth = 2; ctx.stroke();
          ctx.setLineDash([]);
          ctx.beginPath(); ctx.arc(ball.x + ux * len, ball.y + uy * len, 4, 0, 6.283);
          ctx.fillStyle = '#63e6ff'; ctx.fill();
        }
      }
    }

    function step() {
      if (ended) return;
      const now = performance.now();
      const dt = Math.min(50, now - last) / 1000;
      last = now;
      acc += dt;
      const h = 1 / 180;
      let guard = 0;
      while (acc >= h && guard++ < 12) { phys(h); acc -= h; }
      draw();
      rafId = requestAnimationFrame(step);
    }

    function shoot() {
      const dx = ball.x - aim.x, dy = ball.y - aim.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 10) return;
      const p = Math.min(1, d / 140);
      const v = 220 + p * (MAXV - 220);
      ball.vx = (dx / d) * v; ball.vy = (dy / d) * v;
      strokes++;
      strokesEl.textContent = hd.num(total + strokes);
      hint.textContent = p > 0.85 ? 'ضربة قوية' : p > 0.5 ? 'متوسطة' : 'خفيفة';
      hd.vib(8);
      if (strokes >= MAX_STROKES) {
        setTimeout(function () {
          if (ended || sunk) return;
          total += strokes;
          strokesEl.textContent = hd.num(total);
          holeIdx++;
          if (holeIdx >= 3) finish(); else { layout(holeIdx); draw(); hint.textContent = 'حفرة ' + hd.num(holeIdx + 1); }
        }, 900);
      }
    }

    function down(e) {
      if (ended || sunk) return;
      if (e.cancelable) e.preventDefault();
      const r = cv.getBoundingClientRect();
      aiming = true;
      aim = { x: e.clientX - r.left, y: e.clientY - r.top };
      draw();
    }
    function move(e) {
      if (!aiming) return;
      if (e.cancelable) e.preventDefault();
      const r = cv.getBoundingClientRect();
      aim = { x: e.clientX - r.left, y: e.clientY - r.top };
      draw();
    }
    function up(e) {
      if (!aiming) return;
      aiming = false;
      shoot();
      draw();
    }

    function finish() {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(rafId);
      over.style.display = 'flex';
      over.innerHTML =
        '<div class="hd-lbl">٣ حفر خلصوا</div>' +
        '<div class="hd-big">' + hd.num(total) + '</div>' +
        '<div class="hd-lbl">ضربة في المجموع — أقل أحسن</div>' +
        '<div class="hd-chip" style="margin-top:4px">النتيجة اتبعتت</div>' +
        '<div class="hd-note">استنى الخصم لحد ما يخلص</div>';
      hint.textContent = 'خلصت — ' + hd.num(total) + ' ضربة';
      try { api.setStatus('خلصت الـ٣ حفر في ' + hd.num(total) + ' ضربة'); } catch (e) {}
      try { api.end({ me: total, higherIsBetter: false }); } catch (e) {}
    }

    function start() {
      if (running || ended) return;
      over.style.display = 'none';
      fit(); holeIdx = 0; total = 0; strokes = 0;
      layout(0); draw();
      running = true; last = performance.now(); acc = 0;
      rafId = requestAnimationFrame(step);
      hint.textContent = 'اسحب للخلف وسيب';
      try { api.setStatus('حفرة ١'); } catch (e) {}
    }

    startBtn.addEventListener('click', start);
    cv.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    const onResize = function () { if (!running) { fit(); draw(); } };
    window.addEventListener('resize', onResize);
    const t = setTimeout(function () { fit(); draw(); }, 30);

    return function cleanup() {
      ended = true; running = false;
      cancelAnimationFrame(rafId); clearTimeout(t);
      startBtn.removeEventListener('click', start);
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
    window.HD_GAMES.push({ id: ID, name: 'Bounce shot', nameAr: 'الكورة والحفرة', emoji: '⛳', kind: 'score', unit: 'ضربة', scale: 1, mount: mount });
  }
})();
