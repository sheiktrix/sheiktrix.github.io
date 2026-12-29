/* ===== SPACE: the starry sky that runs through the portfolio =====
   Any element with the data-space attribute gets its own sky: stars at three depths that twinkle,
   a soft nebula, and the occasional shooting star.
   - With "reduce motion" on, every sky is drawn once and stays still.
   - A sky only animates while it is on screen and the tab is open, so the site stays fast.
   - The skies start moving once the page has loaded and settled; until then each one is a still picture.
   - Each frame redraws only the part of a sky that is on screen, and draws the stars in a few batches.
   - Everything is added by this script: without it, the sections are plain navy. */
(() => {
  if (!window.HTMLCanvasElement) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const phone = window.matchMedia('(max-width: 760px)').matches;
  // phones: a slightly softer sky, redrawn 30 times a second (twinkling looks the same), so the orbit stays smooth
  const DPR = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 2);
  const SKY_STEP = phone ? 32 : 0;
  const COLOURS = ['#e6ecff', '#ffcf8f'];   // white-blue and amber stars
  const LEVELS = 12;                         // twinkling brightness is drawn in 12 steps, one batch per step
  let lastSky = -1e9, ready = false;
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
    const batches = Array.from({ length: COLOURS.length * LEVELS }, () => []);
    const glints = [];

    sky.fit = (width, height) => {
      const W = Math.round(width), H = Math.round(height);
      if (W < 1 || H < 1 || (W === sky.W && H === sky.H)) return;
      sky.W = W; sky.H = H;
      cv.width = Math.max(1, Math.round(W * DPR)); cv.height = Math.max(1, Math.round(H * DPR));
      const rnd = random(7 + index * 101);
      const count = Math.round(Math.min(700, (W * H) / 1500));
      sky.stars = Array.from({ length: count }, () => {
        const layer = rnd() < 0.62 ? 0 : rnd() < 0.75 ? 1 : 2;        // far, middle, near
        return { x: rnd(), y: rnd(), layer, r: [0.55, 0.95, 1.5][layer] * (0.7 + rnd() * 0.6),
                 a: 0.45 + rnd() * 0.55, tw: 0.6 + rnd() * 2.2, ph: rnd() * 6.283, amber: rnd() < 0.14 };
      });
      // the nebula is painted once per size, then reused every frame
      sky.neb = document.createElement('canvas');
      sky.neb.width = W; sky.neb.height = H;
      const n = sky.neb.getContext('2d'), big = Math.max(W, H);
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
        f.fillStyle = COLOURS[st.amber ? 1 : 0];
        f.beginPath(); f.arc(st.x * W, st.y * H, st.r, 0, 6.283); f.fill();
      }
      sky.near = sky.stars.filter((st) => st.layer);
    };

    // whole: draw the entire sky (a still picture); otherwise only the band that is on screen
    sky.draw = (t, whole) => {
      const { W, H } = sky;
      if (!W) return;
      sky.mx += (sky.tx - sky.mx) * 0.05; sky.my += (sky.ty - sky.my) * 0.05;
      // as the section scrolls past, near stars move faster than far ones
      const r = el.getBoundingClientRect();
      const pass = (r.top + r.height / 2 - innerHeight / 2) / Math.max(innerHeight, 1);
      let y0 = 0, y1 = H;
      if (!whole) {
        y0 = Math.max(0, Math.floor(-r.top) - 4);
        y1 = Math.min(H, Math.ceil(innerHeight - r.top) + 4);
        if (y1 <= y0) return;
      }
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.save();
      if (!whole) { ctx.beginPath(); ctx.rect(0, y0, W, y1 - y0); ctx.clip(); }
      ctx.clearRect(0, y0, W, y1 - y0);
      if (sky.neb) ctx.drawImage(sky.neb, sky.mx * -6, sky.my * -6, W, H);
      if (sky.far) ctx.drawImage(sky.far, sky.mx * 4, sky.my * 4 + pass * 12, W, H);

      // sort the near stars into batches by colour and brightness, then fill each batch in one go
      for (const b of batches) b.length = 0;
      glints.length = 0;
      for (const s of sky.near) {
        const depth = [4, 10, 20][s.layer];
        const x = s.x * W + sky.mx * depth;
        const y = s.y * H + sky.my * depth + pass * depth * 3;
        if (y < y0 - 12 || y > y1 + 12) continue;
        const tw = still.matches ? 1 : 0.65 + 0.35 * Math.sin(t / 1000 * s.tw + s.ph);
        const a = s.a * tw, colour = s.amber ? 1 : 0;
        batches[colour * LEVELS + Math.min(LEVELS - 1, Math.floor(a * LEVELS))].push(x, y, s.r);
        if (s.layer === 2 && s.a > 0.75) glints.push(x, y, s.r, a, colour);   // a soft cross-glint on the brightest
      }
      for (let c = 0; c < COLOURS.length; c++) {
        ctx.fillStyle = COLOURS[c];
        for (let l = 0; l < LEVELS; l++) {
          const b = batches[c * LEVELS + l];
          if (!b.length) continue;
          ctx.globalAlpha = (l + 0.5) / LEVELS;
          ctx.beginPath();
          for (let i = 0; i < b.length; i += 3) { ctx.moveTo(b[i] + b[i + 2], b[i + 1]); ctx.arc(b[i], b[i + 1], b[i + 2], 0, 6.283); }
          ctx.fill();
        }
      }
      for (let i = 0; i < glints.length; i += 5) {
        const x = glints[i], y = glints[i + 1], rr = glints[i + 2];
        ctx.globalAlpha = glints[i + 3] * 0.35;
        ctx.fillStyle = COLOURS[glints[i + 4]];
        ctx.fillRect(x - rr * 4, y - 0.4, rr * 8, 0.8);
        ctx.fillRect(x - 0.4, y - rr * 4, 0.8, rr * 8);
      }

      if (!whole && !still.matches && !sky.meteor && t - sky.last > sky.gap) {    // a shooting star every 5 to 11 seconds
        sky.last = t; sky.gap = 5000 + Math.random() * 6000;
        const ang = 0.35 + Math.random() * 0.3, dist = 260 + Math.random() * 220;
        const top = Math.max(y0, 0), span = Math.max(1, Math.min(y1, H) - top);
        sky.meteor = { t0: t, x: Math.random() * W * 0.8, y: top + Math.random() * span * 0.4, ux: Math.cos(ang), uy: Math.sin(ang), d: dist };
      }
      const m = sky.meteor;
      if (m) {
        const k = (t - m.t0) / 900;
        if (k >= 1 || k < 0) sky.meteor = null;
        else {
          const hx = m.x + m.ux * m.d * k, hy = m.y + m.uy * m.d * k, len = 120;
          const g = ctx.createLinearGradient(hx, hy, hx - m.ux * len, hy - m.uy * len);
          g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.globalAlpha = Math.sin(k * Math.PI);
          ctx.strokeStyle = g; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - m.ux * len, hy - m.uy * len); ctx.stroke();
        }
      }
      ctx.restore();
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
  const moving = () => ready && !still.matches && !document.hidden && anyOn();
  const tick = (t) => {
    if (t - lastSky >= SKY_STEP) { lastSky = t; for (const s of skies) if (s.onScreen) s.draw(t, false); }
    frame = moving() ? requestAnimationFrame(tick) : 0;
  };
  const start = () => { if (!frame && moving()) frame = requestAnimationFrame(tick); };
  const picture = (s) => s.draw(performance.now(), true);   // the whole sky, still

  // each sky takes its size from the layout the browser has already done, so start-up adds no layout work
  if ('ResizeObserver' in window) {
    const refit = new ResizeObserver((entries) => {
      for (const e of entries) {
        const s = skies.find((k) => k.el === e.target);
        if (!s) continue;
        const box = e.borderBoxSize && e.borderBoxSize[0];
        if (box) s.fit(box.inlineSize, box.blockSize);
        else { const r = s.el.getBoundingClientRect(); s.fit(r.width, r.height); }
        picture(s);
      }
    });
    for (const s of skies) refit.observe(s.el);
  } else {
    for (const s of skies) { const r = s.el.getBoundingClientRect(); s.fit(r.width, r.height); picture(s); }
  }

  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const s = skies.find((k) => k.el === e.target);
        if (s) s.onScreen = e.isIntersecting;
      }
      start();
    }, { rootMargin: '120px 0px' });
    for (const s of skies) watch.observe(s.el);
  } else { for (const s of skies) s.onScreen = true; }

  // the skies start moving once the page has loaded and the browser is idle, so they never slow the first view
  const go = () => { ready = true; start(); };
  const settle = () => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 300));
  if (document.readyState === 'complete') settle(); else window.addEventListener('load', settle, { once: true });
  document.addEventListener('visibilitychange', start);
  if (still.addEventListener) still.addEventListener('change', () => { for (const s of skies) picture(s); start(); });
})();
