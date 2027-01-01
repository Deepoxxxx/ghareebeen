/* ============================================================
   HD Games — Quick draw / سحب سريع
   kind: score · lower is better (reaction ms, 3 rounds, average)
   Dependencies: none
   ============================================================ */
(function () {
  const ID = 'quick-draw';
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

.hdg-qd .hd-stage{background:#1a0d12;transition:background .08s;cursor:pointer}
.hdg-qd .hd-stage.go{background:radial-gradient(circle at 50% 50%,#12a06f 0%,#0b6b4c 45%,#064434 100%)}
.hdg-qd .msg{text-align:center;padding:0 18px;pointer-events:none}
.hdg-qd .msg .big{font-size:34px;font-weight:900;letter-spacing:-1px;color:#f2fffa}
.hdg-qd .msg .sm{font-size:12.5px;color:#9fb0c4;margin-top:8px;line-height:1.5}
.hdg-qd .msg .ms{font-size:56px;font-weight:900;letter-spacing:-2px;color:#eaf6ff;line-height:1}
.hdg-qd .dots{display:flex;gap:6px;justify-content:center;margin-top:14px}
.hdg-qd .dot{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.18)}
.hdg-qd .dot.done{background:var(--acc)}
.hdg-qd .flash{position:absolute;inset:0;background:#34d399;opacity:0;pointer-events:none}
.hdg-qd .flash.on{animation:qdfl .4s ease-out}
@keyframes qdfl{0%{opacity:.5}100%{opacity:0}}
.hdg-qd .early{color:#fb7185}
`;

  function mount(container, api) {
    const root = hd.el('div', 'hdg hdg-qd');
    root.setAttribute('dir', 'rtl');
    root.innerHTML = `<style>${CSS}</style>
      <div class="hd-top">
        <div class="hd-chip dim" data-prog>جولة ١ / ٣</div>
        <div class="hd-chip"><span data-last>—</span></div>
      </div>
      <div class="hd-stage" data-stage>
        <div class="msg" data-msg>
          <div class="big">استنى الأخضر</div>
          <div class="sm">دوس أول ما الشاشة تبقى خضراء</div>
          <div class="dots" data-dots><i class="dot"></i><i class="dot"></i><i class="dot"></i></div>
        </div>
        <div class="flash" data-flash></div>
      </div>
      <div class="hd-hint" data-hint>٣ جولات — المتوسط هو نتيجتك</div>`;
    container.appendChild(root);

    const q = function (s) { return root.querySelector(s); };
    const stage = q('[data-stage]'), msg = q('[data-msg]'), hint = q('[data-hint]');
    const prog = q("[data-prog]"), lastEl = q("[data-last]"), flash = q("[data-flash]");
    let dots = q("[data-dots]");

    const ROUNDS = 3, CAP = 1500;
    const times = [];
    let state = 'idle', waitId = 0, nextId = 0, goAt = 0, done = false;

    function paintDots() {
      const ds = dots.children;
      for (let i = 0; i < ds.length; i++) ds[i].className = 'dot' + (i < times.length ? ' done' : '');
    }

    function arm() {
      state = 'wait';
      stage.classList.remove('go');
      prog.textContent = 'جولة ' + hd.num(times.length + 1) + ' / ' + hd.num(ROUNDS);
      msg.innerHTML = '<div class="big">استنى…</div><div class="sm">متسبقش نفسك</div>' +
        '<div class="dots" data-dots><i class="dot"></i><i class="dot"></i><i class="dot"></i></div>';
      dots = q('[data-dots]'); paintDots();
      hint.textContent = 'استنى الأخضر ومتدوسش';
      waitId = setTimeout(function () {
        state = 'go';
        goAt = performance.now();
        stage.classList.add('go');
        flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on');
        msg.innerHTML = '<div class="big" style="color:#d1fae5">دوس!</div>';
        hd.vib(18);
      }, 1100 + Math.random() * 2200);
    }

    function record(ms, early) {
      state = 'res';
      times.push(ms);
      lastEl.textContent = hd.num(ms) + ' مللي';
      if (early) {
        msg.innerHTML = '<div class="ms early">' + hd.num(ms) + '</div><div class="sm early">بدري! الجولة محسوبة ' +
          hd.num(CAP) + ' مللي</div>';
        hint.textContent = 'دست قبل الأخضر';
        hd.vib([20, 60, 20]);
      } else {
        msg.innerHTML = '<div class="ms">' + hd.num(ms) + '</div><div class="sm">مللي</div>';
        hint.textContent = ms < 220 ? 'سريع جدًا!' : ms < 340 ? 'كويس' : 'بطيء شوية';
        hd.vib(10);
      }
      nextId = setTimeout(function () {
        if (times.length >= ROUNDS) finish(); else arm();
      }, 950);
    }

    function tap(e) {
      if (done) return;
      if (state === 'go') {
        record(Math.round(performance.now() - goAt), false);
      } else if (state === 'wait') {
        clearTimeout(waitId);
        stage.classList.remove('go');
        record(CAP, true);
      }
    }

    function finish() {
      if (done) return;
      done = true;
      const avg = Math.round(times.reduce(function (a, b) { return a + b; }, 0) / times.length);
      const over = hd.el('div', 'hd-over');
      over.innerHTML =
        '<div class="hd-lbl">' + times.map(function (t) { return hd.num(t); }).join(' · ') + ' مللي</div>' +
        '<div class="hd-big">' + hd.num(avg) + '</div>' +
        '<div class="hd-lbl">متوسط رد فعلك بالمللي — أقل أحسن</div>' +
        '<div class="hd-chip" style="margin-top:4px">النتيجة اتبعتت</div>' +
        '<div class="hd-note">استنى الخصم لحد ما يخلص</div>';
      stage.appendChild(over);
      hint.textContent = 'خلصت — ' + hd.num(avg) + ' مللي';
      try { api.setStatus('متوسط رد فعلك ' + hd.num(avg) + ' مللي'); } catch (e) {}
      try { api.end({ me: avg, higherIsBetter: false }); } catch (e) {}
    }

    const startId = setTimeout(arm, 400);
    stage.addEventListener('pointerdown', tap);

    return function cleanup() {
      done = true;
      clearTimeout(waitId); clearTimeout(nextId); clearTimeout(startId);
      stage.removeEventListener('pointerdown', tap);
      if (root.parentNode) root.parentNode.removeChild(root);
    };
  }

  window.HD_GAMES = window.HD_GAMES || [];
  if (!window.HD_GAMES.some(function (g) { return g.id === ID; })) {
    window.HD_GAMES.push({ id: ID, name: 'Quick draw', nameAr: 'سحب سريع', emoji: '⚡', kind: 'score', unit: 'مللي', scale: 1, mount: mount });
  }
})();
