// Hero motion for parsieval: a balance weighing meaning against Persian orthography; a click leaks an Arabic ي/ك or ASCII digit, the score dips, then it is fixed.
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'site-motion';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;border-radius:inherit';
  hero.style.position = 'relative';
  hero.style.isolation = 'isolate';
  hero.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0.5, y: 0.5, inside: false };
  let w = 0, h = 0, raf = 0, visible = true, t = 0;
  const color = (name, fb) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fb;

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = hero.clientWidth; h = hero.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  // --- subject-specific state and drawing ---
  // orthography pan holds correct Persian forms; a leak swaps one for its Arabic/ASCII lookalike for a while
  const glyphs = [{ ok: 'ی', bad: 'ي' }, { ok: 'ک', bad: 'ك' }, { ok: '۱۲', bad: '12' }].map(g => ({ ...g, timer: 0 }));
  let angle = 0;

  function pan(x, y, label, items, muted) {
    ctx.globalAlpha = 0.2; ctx.strokeStyle = muted; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 28, y + 46); ctx.moveTo(x, y); ctx.lineTo(x + 28, y + 46); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y + 40, 32, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
    items(x, y + 40);
    ctx.globalAlpha = 0.28; ctx.fillStyle = muted; ctx.font = '10px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText(label, x, y + 86);
  }

  function draw() {
    const accent = color('--accent', '#f2b84b'), alt = color('--accent2', '#d9822b'), ok = color('--ok', '#34d399'), bad = color('--bad', '#f87171'), muted = color('--muted', '#b6a897');
    ctx.clearRect(0, 0, w, h);
    const rtl = document.documentElement.dir === 'rtl', dir = rtl ? -1 : 1;
    const R = Math.min(300, w * 0.4), cx = rtl ? 30 + R / 2 : w - 30 - R / 2, py = h * 0.2, L = R / 2 - 14;
    let broken = 0;
    for (const g of glyphs) { if (g.timer > 0) g.timer -= 1; if (g.timer > 40) broken++; }
    // pointer leans the weighting; each leaked glyph drops the meaning side (orthography lost points)
    const target = (pointer.inside ? (pointer.x - 0.5) * 0.3 : Math.sin(t / 110) * 0.03) - dir * broken * 0.14;
    angle += (target - angle) * 0.06;
    const ex = Math.cos(angle) * L, ey = Math.sin(angle) * L;
    // post + beam
    ctx.globalAlpha = 0.2; ctx.strokeStyle = muted; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, py); ctx.lineTo(cx, py + 120); ctx.moveTo(cx - 22, py + 120); ctx.lineTo(cx + 22, py + 120); ctx.stroke();
    ctx.strokeStyle = accent; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - ex, py - ey); ctx.lineTo(cx + ex, py + ey); ctx.stroke();
    ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(cx, py, 4, 0, Math.PI * 2); ctx.fill();
    // meaning on the inline-start side, orthography on the inline-end side
    const mx = cx - dir * ex, my = py - dir * ey, ox = cx + dir * ex, oy = py + dir * ey;
    pan(mx, my, 'meaning', (x, y) => {
      ctx.globalAlpha = 0.3; ctx.fillStyle = alt;
      [22, 14, 18].forEach((bw, i) => ctx.fillRect(x - 24 + i * 17, y - 5, bw * 0.7, 5));
    }, muted);
    pan(ox, oy, 'orthography', (x, y) => {
      ctx.font = '600 16px Vazirmatn, sans-serif'; ctx.textAlign = 'center';
      glyphs.forEach((g, i) => {
        const leaking = g.timer > 40, fixed = g.timer > 0 && !leaking;
        ctx.globalAlpha = leaking ? 0.6 : fixed ? 0.45 : 0.3;
        ctx.fillStyle = leaking ? bad : fixed ? ok : accent;
        ctx.fillText(leaking ? g.bad : g.ok, x + (i - 1) * 20 + (leaking ? Math.sin(t * 0.8) * 1.5 : 0), y - 3);
      });
    }, muted);
    // score readout under the pivot
    ctx.globalAlpha = broken ? 0.55 : 0.3; ctx.fillStyle = broken ? bad : muted;
    ctx.font = '11px "JetBrains Mono", monospace'; ctx.textAlign = 'center';
    ctx.fillText('SCORE ' + (100 - broken * 25) + '/100', cx, py + 138);
    ctx.globalAlpha = 1;
  }

  function loop() {
    raf = 0;
    if (!visible || document.hidden || reduced.matches) return;
    t++; draw();
    raf = requestAnimationFrame(loop);
  }
  const start = () => { if (!raf) raf = requestAnimationFrame(loop); };

  hero.addEventListener('pointermove', e => {
    const b = hero.getBoundingClientRect();
    pointer.x = (e.clientX - b.left) / b.width; pointer.y = (e.clientY - b.top) / b.height; pointer.inside = true;
  });
  hero.addEventListener('pointerleave', () => { pointer.inside = false; });
  hero.addEventListener('pointerdown', () => {
    const clean = glyphs.filter(g => g.timer <= 40);
    if (clean.length) clean[Math.floor(Math.random() * clean.length)].timer = 140;
    if (reduced.matches) draw();
  });
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; start(); }).observe(hero);
  document.addEventListener('visibilitychange', start);
  reduced.addEventListener('change', () => { draw(); start(); });
  resize(); start();
})();
