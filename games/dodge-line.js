/* ============================================================
   HD Games — Dodge line / اهرب من البلوكات
   kind: score · higher is better (survival time in ms)
   Dependencies: none (canvas 2D)
   ============================================================ */
(function () {
  const ID = 'dodge-line';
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

.hdg-dodge .hd-stage{background:linear-gradient(180deg,#0a1017,#070b10);touch-action:none}
.hdg-dodge canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.hdg-dodge .tapz{position:absolute;inset:0;display:flex;z-index:2}
.hdg-dodge .tapz div{flex:1}
.hdg-dodge .hd-over{z-index:7}
`;

  function mount(container, api) {
    const root = hd.el('div', 'hdg hdg-dodge');
    root.setAttribute('dir', 'rtl');
    root.innerHTML = `<style>${CSS}</style>
      <div class="hd-top">
        <div class="hd-chip dim" data-prog>٣ حارات</div>
        <div class="hd-chip"><span data-time>٠٫٠</span> ث</div>
      </div>
      <div class="hd-stage" data-stage>
        <canvas data-cv></canvas>
        <div class="tapz" data-tapz><div data-l></div><div data-r></div></div>
        <div class="hd-over" data-over>
          <div style="font-size:32px;line-height:1">🚀</div>
          <div style="font-weight:900;font-size:18px">اهرب من البلوكات</div>
          <div class="hd-lbl" style="max-width:252px">دوس على يمين أو شمال الشاشة عشان تغيّر الحارة. كل ما تعيش أكتر، النتيجة أعلى.</div>
          <button class="hd-btn" data-start>ابدأ</button>
        </div>
      </div>
      <div class="hd-hint" data-hint>دوس على جنب الشاشة · أو أسهم الكيبورد</div>`;
    container.appendChild(root);

    const q = function (s) { return root.querySelector(s); };
    const stage = q('[data-stage]'), cv = q('[data-cv]'), over = q('[data-over]');
    const timeEl = q('[data-time]'), hint = q('[data-hint]'), startBtn = q('[data-start]');
    const tapz = q('[data-tapz]'), tapL = q('[data-l]'), tapR = q('[data-r]');
    const ctx = cv.getContext('2d');

    let W = 0, H = 0, laneW = 0, dpr = 1;
    let running = false, ended = false, rafId = 0, last = 0;
    let lane = 1, px = 0, target = 0, blocks = [], spawn = 0, elapsed = 0, speed = 200, spawnGap = 640, tAcc = 0;
    const PLAYER_H = 26, PLAYER_W = 0.5;

    function fit() {
      const r = stage.getBoundingClientRect();
      W = r.width; H = r.height;
      dpr = Math.min(2.5, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      laneW = W / 3;
      target = laneW * (lane + 0.5);
      if (!px) px = target;
    }

    function reset() {
      blocks = []; elapsed = 0; speed = 200; spawnGap = 640; spawn = 420; tAcc = 0;
      lane = 1; px = laneW * 1.5; target = px;
      timeEl.textContent = '٠٫٠';
    }

    function move(dir) {
      if (!running) return;
      lane = hd.clamp(lane + dir, 0, 2);
      target = laneW * (lane + 0.5);
      hd.vib(6);
    }

    function spawnBlock() {
      const l = Math.floor(Math.random() * 3);
      blocks.push({ l: l, y: -30, h: 26 + Math.random() * 14, dead: false });
      // occasionally a second block in another lane
      if (Math.random() < Math.min(0.35, elapsed / 40000)) {
        let l2 = (l + 1 + Math.floor(Math.random() * 2)) % 3;
        blocks.push({ l: l2, y: -30 - 60, h: 26, dead: false });
      }
    }

    function draw() {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      // lanes
      ctx.strokeStyle = 'rgba(255,255,255,.055)'; ctx.lineWidth = 1;
      for (let i = 1; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(i * laneW, 0); ctx.lineTo(i * laneW, H); ctx.stroke();
      }
      // blocks
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        const w = laneW * 0.62, x = laneW * (b.l + 0.5) - w / 2;
        const g = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
        g.addColorStop(0, 'rgba(251,113,133,.95)');
        g.addColorStop(1, 'rgba(190,24,93,.85)');
        ctx.fillStyle = g;
        roundRect(x, b.y, w, b.h, 8); ctx.fill();
      }
      // player
      const pw = laneW * PLAYER_W, py = H - 54;
      const pg = ctx.createLinearGradient(0, py - 16, 0, py + 16);
      pg.addColorStop(0, '#a5f3fc'); pg.addColorStop(1, '#22d3ee');
      ctx.shadowColor = 'rgba(34,211,238,.85)'; ctx.shadowBlur = 18;
      ctx.fillStyle = pg;
      roundRect(px - pw / 2, py - PLAYER_H / 2, pw, PLAYER_H, 9); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(4,18,26,.65)';
      roundRect(px - pw / 2 + 5, py - 5, pw - 10, 4, 2); ctx.fill();
    }

    function roundRect(x, y, w, h, r) {
      ctx.beginPath();
      if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
      ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
    }

    function loop() {
      if (!running) return;
      const now = performance.now();
      const dt = Math.min(48, now - last) / 1000;
      last = now;
      elapsed += dt * 1000;
      speed = 200 + Math.min(320, elapsed / 34);
      spawnGap = Math.max(310, 640 - elapsed / 55);

      px += (target - px) * Math.min(1, dt * 16);
      spawn -= dt * 1000;
      if (spawn <= 0) { spawnBlock(); spawn += spawnGap; }

      const py = H - 54;
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        b.y += speed * dt;
        const w = laneW * 0.62, x = laneW * (b.l + 0.5) - w / 2;
        const pw = laneW * PLAYER_W;
        const hitX = Math.abs((x + w / 2) - px) < (w / 2 + pw / 2 - 5);
        const hitY = (b.y + b.h) > (py - PLAYER_H / 2 + 4) && b.y < (py + PLAYER_H / 2 - 4);
        if (hitX && hitY) { crash(); return; }
      }
      blocks = blocks.filter(function (b) { return b.y < H + 60; });

      if (Math.random() < 0.5) timeEl.textContent = hd.num(elapsed / 1000, 1);
      draw();
      rafId = requestAnimationFrame(loop);
    }

    function crash() {
      if (!running) return;
      running = false; ended = true;
      cancelAnimationFrame(rafId);
      draw();
      const ms = Math.round(elapsed);
      over.style.display = 'flex';
      over.innerHTML =
        '<div class="hd-lbl">عشت</div>' +
        '<div class="hd-big">' + hd.num(elapsed / 1000, 1) + '<span style="font-size:20px">ث</span></div>' +
        '<div class="hd-lbl">وقت النجاة — أعلى أحسن</div>' +
        '<div class="hd-chip" style="margin-top:4px">النتيجة اتبعتت</div>' +
        '<div class="hd-note">استنى الخصم لحد ما يخلص</div>';
      timeEl.textContent = hd.num(elapsed / 1000, 1);
      hint.textContent = 'خبطت — عشت ' + hd.num(elapsed / 1000, 1) + ' ثانية';
      hd.vib([18, 60, 18]);
      try { api.setStatus('عشت ' + hd.num(elapsed / 1000, 1) + ' ثانية'); } catch (e) {}
      try { api.end({ me: ms, higherIsBetter: true }); } catch (e) {}
    }

    function start() {
      if (running || ended) return;
      over.style.display = 'none';
      reset(); fit();
      running = true; last = performance.now();
      hint.textContent = 'يلا… راوغ';
      try { api.setStatus('مستمر…'); } catch (e) {}
      rafId = requestAnimationFrame(loop);
    }

    function onLeft(e) { if (e && e.cancelable) e.preventDefault(); move(-1); }
    function onRight(e) { if (e && e.cancelable) e.preventDefault(); move(1); }
    function onKey(e) {
      if (e.key === 'ArrowLeft') { move(-1); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { move(1); e.preventDefault(); }
      else if (e.key === ' ' && !running && !ended) { start(); e.preventDefault(); }
    }
    const onResize = function () { if (!running) { fit(); if (W) draw(); } };

    startBtn.addEventListener('click', start);
    tapL.addEventListener('pointerdown', onLeft);
    tapR.addEventListener('pointerdown', onRight);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    const t = setTimeout(function () { fit(); draw(); }, 30);

    return function cleanup() {
      running = false; ended = true;
      cancelAnimationFrame(rafId); clearTimeout(t);
      startBtn.removeEventListener('click', start);
      tapL.removeEventListener('pointerdown', onLeft);
      tapR.removeEventListener('pointerdown', onRight);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      if (root.parentNode) root.parentNode.removeChild(root);
    };
  }

  window.HD_GAMES = window.HD_GAMES || [];
  if (!window.HD_GAMES.some(function (g) { return g.id === ID; })) {
    window.HD_GAMES.push({ id: ID, name: 'Dodge line', nameAr: 'اهرب من البلوكات', emoji: '🚀', kind: 'score', unit: 'ث', scale: 0.001, mount: mount });
  }
})();
