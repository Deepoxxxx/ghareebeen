/* ============================================================
   HD Games — Pulse / النبض
   kind: score · higher is better
   Dependencies: none
   ============================================================ */
(function () {
  const ID = 'pulse';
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

.hdg-pulse .hd-stage{background:radial-gradient(circle at 50% 58%,rgba(99,230,255,.10),transparent 62%)}
.hdg-pulse .wrap{position:absolute;inset:0;display:grid;place-items:center;cursor:pointer}
.hdg-pulse .beat{position:absolute;height:clamp(168px,46%,236px);aspect-ratio:1;border-radius:50%;
border:2px solid rgba(99,230,255,.45);transform:scale(.86);opacity:.4;will-change:transform,opacity}
.hdg-pulse .b2{height:clamp(216px,60%,306px);border-color:rgba(167,139,250,.32)}
.hdg-pulse .b3{height:clamp(266px,74%,376px);border-color:rgba(99,230,255,.13)}
.hdg-pulse .core{position:relative;height:clamp(132px,34%,180px);aspect-ratio:1;border-radius:50%;display:grid;place-items:center;text-align:center;
background:radial-gradient(circle at 34% 28%,#1e3145,#0d1620 72%);border:1px solid rgba(255,255,255,.11);
box-shadow:0 24px 70px -34px rgba(99,230,255,.95);transition:transform .08s ease-out,box-shadow .12s}
.hdg-pulse .core.hit{transform:scale(.93);box-shadow:0 0 0 7px rgba(52,211,153,.28),0 24px 70px -34px rgba(52,211,153,.95)}
.hdg-pulse .core.miss{box-shadow:0 0 0 7px rgba(251,113,133,.26),0 24px 70px -34px rgba(251,113,133,.9)}
.hdg-pulse .core .t{font-weight:900;font-size:19px;letter-spacing:.2px}
.hdg-pulse .core .s{font-size:11px;color:var(--mut);margin-top:3px}
.hdg-pulse .core .n{position:absolute;bottom:12px;font-size:10.5px;color:var(--mut);font-variant-numeric:tabular-nums}
`;

  function mount(container, api) {
    const root = hd.el('div', 'hdg hdg-pulse');
    root.setAttribute('dir', 'rtl');
    root.innerHTML = `<style>${CSS}</style>
      <div class="hd-top">
        <div class="hd-chip dim" data-prog>٢٤ نبضة</div>
        <div class="hd-chip"><span data-score>٠</span> / ٤٨</div>
      </div>
      <div class="hd-stage" data-stage>
        <div class="wrap" data-wrap>
          <div class="beat b3"></div>
          <div class="beat b2" data-b2></div>
          <div class="beat" data-b1></div>
          <div class="core" data-core>
            <div>
              <div class="t">دوس</div>
              <div class="s">مع النبض</div>
            </div>
            <div class="n" data-count></div>
          </div>
        </div>
        <div class="hd-over" data-over>
          <div style="font-size:32px;line-height:1">🎵</div>
          <div style="font-weight:900;font-size:18px">دوس مع كل نبضة</div>
          <div class="hd-lbl" style="max-width:252px">٢٤ نبضة. الدقيقة = ٢ نقطة، والقريبة = ١. النبض بيتسمع كمان.</div>
          <button class="hd-btn" data-start>ابدأ</button>
        </div>
      </div>
      <div class="hd-hint" data-hint>استنى أول نبضة وابدأ الدوس</div>`;
    container.appendChild(root);

    const q = function (s) { return root.querySelector(s); };
    const wrap = q('[data-wrap]'), core = q('[data-core]'), over = q('[data-over]');
    const b1 = q('[data-b1]'), b2 = q('[data-b2]');
    const scoreEl = q('[data-score]'), hint = q('[data-hint]'), prog = q('[data-prog]');
    const countEl = q('[data-count]'), startBtn = q('[data-start]');

    const BEAT = 620, BEATS = 24, LEAD = 1400, MAX = BEATS * 2;
    let t0 = 0, running = false, ended = false, rafId = 0;
    let lastBeat = -1, lastHit = -99, pts = 0, hits = 0, perfect = 0, ac = null;

    function audio() {
      if (ac) return ac;
      try { const C = window.AudioContext || window.webkitAudioContext; ac = C ? new C() : null; } catch (e) { ac = null; }
      return ac;
    }
    function beep(freq, dur, vol, type) {
      if (!ac) return;
      try {
        const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
        o.type = type || 'sine'; o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.03);
      } catch (e) {}
    }
    function paint() { scoreEl.textContent = hd.num(pts); }

    function onTap() {
      if (!running || ended) return;
      const now = performance.now();
      const rel = now - t0 - LEAD;
      if (rel < 0) { hint.textContent = 'لسه… استنى أول نبضة'; return; }
      const nb = Math.round(rel / BEAT);
      if (nb > BEATS - 1) return;
      if (nb === lastHit) return;
      lastHit = nb;
      const err = Math.abs(rel - nb * BEAT);
      if (err <= 130) {
        pts += 2; perfect++; hits++;
        hd.pop(wrap, '+٢', 'var(--ok)'); beep(1420, .07, .16, 'triangle'); hd.vib(12);
        hint.textContent = 'نبضة ' + hd.num(nb + 1) + ' — دقيقة!';
      } else if (err <= 245) {
        pts += 1; hits++;
        hd.pop(wrap, '+١', '#fbbf24'); beep(1020, .07, .1, 'triangle'); hd.vib(8);
        hint.textContent = 'نبضة ' + hd.num(nb + 1) + ' — قريبة';
      } else {
        hd.pop(wrap, 'بعيد', 'var(--bad)');
        hd.vib([5, 30, 5]);
        core.classList.add('miss'); setTimeout(function () { core.classList.remove('miss'); }, 170);
        hint.textContent = 'نبضة ' + hd.num(nb + 1) + ' — راحت';
      }
      core.classList.add('hit'); setTimeout(function () { core.classList.remove('hit'); }, 110);
      paint();
    }

    function loop() {
      if (!running) return;
      const now = performance.now();
      const rel = now - t0 - LEAD;
      const idx = Math.floor(rel / BEAT);
      if (idx !== lastBeat && idx >= 0 && idx < BEATS) {
        lastBeat = idx;
        beep(880, .09, .15, 'sine');
        prog.textContent = hd.num(idx + 1) + ' / ' + hd.num(BEATS);
        countEl.textContent = hd.num(idx + 1);
        if (idx === BEATS - 1) hint.textContent = 'آخر نبضة!';
      }
      if (rel >= 0) {
        const local = (rel % BEAT) / BEAT;
        b1.style.transform = 'scale(' + (0.86 + 0.2 * Math.exp(-local * 6.5)).toFixed(3) + ')';
        b1.style.opacity = (0.3 + 0.65 * Math.exp(-local * 4)).toFixed(2);
        b2.style.transform = 'scale(' + (0.86 + 0.28 * Math.exp(-local * 4.6)).toFixed(3) + ')';
        b2.style.opacity = (0.14 + 0.45 * Math.exp(-local * 3)).toFixed(2);
      }
      if (rel > BEATS * BEAT + 260) { finish(); return; }
      rafId = requestAnimationFrame(loop);
    }

    function finish() {
      if (ended) return;
      ended = true; running = false;
      cancelAnimationFrame(rafId);
      const acc = Math.round((hits / BEATS) * 100);
      over.style.display = 'flex';
      over.innerHTML =
        '<div class="hd-lbl">' + hd.num(perfect) + ' نبضة دقيقة من ' + hd.num(BEATS) + '</div>' +
        '<div class="hd-big">' + hd.num(pts) + '</div>' +
        '<div class="hd-lbl">من ' + hd.num(MAX) + ' نقطة · دقة ' + hd.num(acc) + '٪</div>' +
        '<div class="hd-chip" style="margin-top:4px">النتيجة اتبعتت</div>' +
        '<div class="hd-note">استنى الخصم لحد ما يخلص</div>';
      hint.textContent = 'خلصت — نتيجتك ' + hd.num(pts) + ' نقطة';
      try { api.setStatus('نتيجتك ' + hd.num(pts) + ' نقطة — مستنيين الخصم'); } catch (e) {}
      beep(520, .28, .1, 'sine');
      try { api.end({ me: pts, higherIsBetter: true }); } catch (e) {}
    }

    function start() {
      if (running || ended) return;
      audio();
      if (ac && ac.state === 'suspended') { try { ac.resume(); } catch (e) {} }
      over.style.display = 'none';
      t0 = performance.now(); running = true;
      lastBeat = -1; lastHit = -99; pts = 0; hits = 0; perfect = 0;
      paint(); prog.textContent = '١ / ' + hd.num(BEATS); countEl.textContent = '';
      hint.textContent = 'يلا… دوس مع النبض';
      try { api.setStatus('دوس مع كل نبضة'); } catch (e) {}
      rafId = requestAnimationFrame(loop);
    }

    wrap.addEventListener('pointerdown', onTap);
    startBtn.addEventListener('click', start);

    return function cleanup() {
      running = false; ended = true;
      cancelAnimationFrame(rafId);
      wrap.removeEventListener('pointerdown', onTap);
      startBtn.removeEventListener('click', start);
      try { if (ac && ac.close) ac.close(); } catch (e) {}
      ac = null;
      if (root.parentNode) root.parentNode.removeChild(root);
    };
  }

  window.HD_GAMES = window.HD_GAMES || [];
  if (!window.HD_GAMES.some(function (g) { return g.id === ID; })) {
    window.HD_GAMES.push({ id: ID, name: 'Pulse', nameAr: 'النبض', emoji: '🎵', kind: 'score', unit: 'نقطة', scale: 1, mount: mount });
  }
})();
