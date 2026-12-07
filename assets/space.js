/* ===== SPACE: the starry sky that runs through the portfolio =====
   Any element with the data-space attribute gets its own sky: stars at three depths that twinkle,
   a soft nebula, and the occasional shooting star.
   - With "reduce motion" on, every sky is drawn once and stays still.
   - A sky only animates while it is on screen and the tab is open, so the site stays fast.
   - Everything is added by this script: without it, the sections are plain navy. */
(() => {
  if (!window.HTMLCanvasElement) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const phone = window.matchMedia('(max-width: 760px)').matches;
  // phones: a slightly softer sky, redrawn 30 times a second (twinkling looks the same), so the orbit stays smooth
  const DPR = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
  const SKY_STEP = phone ? 32 : 0;
  let lastSky = -1e9;
  const skies = [];

  const canvas = (cls, parent, before) => {
    const c = document.createElement('canvas');
    c.className = cls; c.setAttribute('aria-hidden', 'true');
    parent.insertBefore(c, before === undefined ? parent.firstChild : before);
    return c;
  };

  // a repeatable random sequence, so each sky looks the same on every visit
  const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function Sky(el, index) {
    const warm = el.dataset.space === 'warm';           // the hero gets an orange glow near the photo
    const cv = canvas('starfield', el);
    const ctx = cv.getContext('2d');
    const sky = { el, onScreen: false, stars: [], near: [], far: null, neb: null, W: 0, H: 0, mx: 0, my: 0, tx: 0, ty: 0, meteor: null, last: 0, gap: 2500 + index * 1700 };

    sky.fit = () => {
      const r = el.getBoundingClientRect();
      sky.W = r.width; sky.H = r.height;
      cv.width = Math.max(1, sky.W * DPR); cv.height = Math.max(1, sky.H * DPR);
      const rnd = random(7 + index * 101);
      const count = Math.round(Math.min(700, (sky.W * sky.H) / 1500));
      sky.stars = Array.from({ length: count }, () => {
        const layer = rnd() < 0.62 ? 0 : rnd() < 0.75 ? 1 : 2;        // far, middle, near
        return { x: rnd(), y: rnd(), layer, r: [0.55, 0.95, 1.5][layer] * (0.7 + rnd() * 0.6),
                 a: 0.45 + rnd() * 0.55, tw: 0.6 + rnd() * 2.2, ph: rnd() * 6.283, amber: rnd() < 0.14 };
      });
      // the nebula is painted once per size, then reused every frame
      sky.neb = document.createElement('canvas');
      sky.neb.width = Math.max(1, Math.round(sky.W)); sky.neb.height = Math.max(1, Math.round(sky.H));
      const n = sky.neb.getContext('2d'), W = sky.W, H = sky.H, big = Math.max(W, H);
      const cloud = (x, y, r, col) => { const g = n.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); n.fillStyle = g; n.fillRect(0, 0, W, H); };
      const wide = W > 860;
      cloud(W * (0.15 + rnd() * 0.2), H * (0.15 + rnd() * 0.3), big * 0.45, 'rgba(70, 92, 170, 0.22)');
      cloud(W * (0.55 + rnd() * 0.35), H * (0.6 + rnd() * 0.3), big * 0.4, 'rgba(112, 72, 150, 0.16)');
      if (warm) cloud(W * (wide ? 0.72 : 0.5), H * (wide ? 0.5 : 0.3), big * 0.3, 'rgba(242, 134, 31, 0.10)');
      else cloud(W * (0.2 + rnd() * 0.6), H * rnd(), big * 0.25, 'rgba(242, 134, 31, 0.06)');
      // far stars all drift together, so they are painted once onto their own layer and slid each frame
      sky.far = document.createElement('canvas');
      sky.far.width = cv.width; sky.far.height = cv.height;
      const f = sky.far.getContext('2d');
      f.setTransform(DPR, 0, 0, DPR, 0, 0);
      for (const st of sky.stars) {
        if (st.layer) continue;
        f.globalAlpha = st.a * 0.82;
        f.fillStyle = st.amber ? '#ffcf8f' : '#e6ecff';
        f.beginPath(); f.arc(st.x * W, st.y * H, st.r, 0, 6.283); f.fill();
      }
      sky.near = sky.stars.filter((st) => st.layer);
    };

    sky.draw = (t) => {
      const { W, H } = sky;
      sky.mx += (sky.tx - sky.mx) * 0.05; sky.my += (sky.ty - sky.my) * 0.05;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (sky.neb) ctx.drawImage(sky.neb, sky.mx * -6, sky.my * -6, W, H);
      // as the section scrolls past, near stars move faster than far ones
      const r = el.getBoundingClientRect();
      const pass = (r.top + r.height / 2 - innerHeight / 2) / Math.max(innerHeight, 1);
      if (sky.far) ctx.drawImage(sky.far, sky.mx * 4, sky.my * 4 + pass * 12, W, H);
      for (const s of sky.near) {
        const depth = [4, 10, 20][s.layer];
        const x = s.x * W + sky.mx * depth;
        const y = s.y * H + sky.my * depth + pass * depth * 3;
        const tw = still.matches ? 1 : 0.65 + 0.35 * Math.sin(t / 1000 * s.tw + s.ph);
        ctx.globalAlpha = s.a * tw;
        ctx.fillStyle = s.amber ? '#ffcf8f' : '#e6ecff';
        ctx.beginPath(); ctx.arc(x, y, s.r, 0, 6.283); ctx.fill();
        if (s.layer === 2 && s.a > 0.75) {                             // a soft cross-glint on the brightest
          ctx.globalAlpha = s.a * tw * 0.35;
          ctx.fillRect(x - s.r * 4, y - 0.4, s.r * 8, 0.8);
          ctx.fillRect(x - 0.4, y - s.r * 4, 0.8, s.r * 8);
        }
      }
      if (!still.matches && !sky.meteor && t - sky.last > sky.gap) {    // a shooting star every 5 to 11 seconds
        sky.last = t; sky.gap = 5000 + Math.random() * 6000;
        const ang = 0.35 + Math.random() * 0.3, dist = 260 + Math.random() * 220;
        sky.meteor = { t0: t, x: Math.random() * W * 0.8, y: Math.random() * H * 0.4, ux: Math.cos(ang), uy: Math.sin(ang), d: dist };
      }
      const m = sky.meteor;
      if (m) {
        const k = (t - m.t0) / 900;
        if (k >= 1) sky.meteor = null;
        else {
          const hx = m.x + m.ux * m.d * k, hy = m.y + m.uy * m.d * k, len = 120;
          const g = ctx.createLinearGradient(hx, hy, hx - m.ux * len, hy - m.uy * len);
          g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.globalAlpha = Math.sin(k * Math.PI);
          ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - m.ux * len, hy - m.uy * len); ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };

    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      sky.tx = (e.clientX - r.left) / r.width - 0.5; sky.ty = (e.clientY - r.top) / r.height - 0.5;
    });
    el.addEventListener('pointerleave', () => { sky.tx = 0; sky.ty = 0; });
    return sky;
  }

  document.querySelectorAll('[data-space]').forEach((el, i) => skies.push(Sky(el, i)));
  if (!skies.length) return;

  let frame = 0;
  const anyOn = () => skies.some((s) => s.onScreen);
  const tick = (t) => {
    if (t - lastSky >= SKY_STEP) { lastSky = t; for (const s of skies) if (s.onScreen) s.draw(t); }
    frame = !still.matches && !document.hidden && anyOn() ? requestAnimationFrame(tick) : 0;
  };
  const start = () => { if (!frame && !still.matches && !document.hidden && anyOn()) frame = requestAnimationFrame(tick); };
  const drawAll = () => { for (const s of skies) s.draw(0); };

  for (const s of skies) s.fit();
  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const s = skies.find((k) => k.el === e.target);
        if (s) { s.onScreen = e.isIntersecting; if (e.isIntersecting) s.draw(performance.now()); }
      }
      start();
    }, { rootMargin: '120px 0px' });
    for (const s of skies) watch.observe(s.el);
  } else { for (const s of skies) s.onScreen = true; }
  drawAll(); start();
  if ('ResizeObserver' in window) {
    const refit = new ResizeObserver(() => { for (const s of skies) s.fit(); drawAll(); });
    for (const s of skies) refit.observe(s.el);
  }
  document.addEventListener('visibilitychange', start);
  if (still.addEventListener) still.addEventListener('change', () => { drawAll(); start(); });
})();
