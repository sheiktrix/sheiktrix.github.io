/* ===== SPACE: the starry sky that runs through the portfolio =====
   Any element with the data-space attribute gets its own sky: stars at three depths that twinkle,
   a soft nebula, and the occasional shooting star. The homepage hero also gets a ring of rocks and
   dust orbiting your photo, passing behind it on the far side and in front of it on the near side.
   - With "reduce motion" on, every sky is drawn once and stays still.
   - A sky only animates while it is on screen and the tab is open, so the site stays fast.
   - Everything is added by this script: without it, the sections are plain navy. */
(() => {
  if (!window.HTMLCanvasElement) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const DPR = Math.min(window.devicePixelRatio || 1, 2);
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
    const sky = { el, onScreen: false, stars: [], neb: null, W: 0, H: 0, mx: 0, my: 0, tx: 0, ty: 0, meteor: null, last: 0, gap: 2500 + index * 1700 };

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
      for (const s of sky.stars) {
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

  // ---------- the ring of rocks and dust around your photo (homepage only) ----------
  function Ring(visual) {
    const back = canvas('belt belt-back', visual);
    const front = canvas('belt belt-front', visual, null);
    const cb = back.getContext('2d'), cf = front.getContext('2d');
    const ring = { el: visual, onScreen: false, rocks: [], dust: [], BW: 0, BH: 0 };
    ring.fit = () => {
      const b = back.getBoundingClientRect();
      ring.BW = b.width; ring.BH = b.height;
      for (const c of [back, front]) { c.width = Math.max(1, ring.BW * DPR); c.height = Math.max(1, ring.BH * DPR); }
      const rnd = random(31), small = innerWidth < 600;
      ring.dust = Array.from({ length: small ? 90 : 160 }, () => ({ angle: rnd() * 6.283, lane: 0.86 + rnd() * 0.3, lift: (rnd() - 0.5) * 0.05, r: 0.5 + rnd() * 1.1, a: 0.3 + rnd() * 0.5 }));
      const n = small ? 16 : 26;
      const scale = ring.BW / 520;
      ring.rocks = Array.from({ length: n }, (_, i) => {
        const size = (3.5 + rnd() * rnd() * 13) * scale;
        return { angle: (i / n) * 6.283 + rnd() * 0.35, lane: 0.92 + rnd() * 0.22, lift: (rnd() - 0.5) * 0.08,
                 size, spin: (rnd() - 0.5) * 0.7, rot: rnd() * 6.28, ...rockSprite(size * 1.15, rnd) };
      });
    };
    // one rock, drawn once: a lumpy rounded outline, a dusty grey-brown surface, speckles and a few craters.
    // Light and shadow are added each frame (in draw), so they stay on the side facing your photo as it tumbles.
    function rockSprite(maxR, rnd) {
      const px = Math.ceil(maxR * 2.4 * DPR) + 4, sp = document.createElement('canvas');
      sp.width = sp.height = px;
      const c = sp.getContext('2d'), mid = px / 2, R = maxR * DPR;
      const pts = 11 + Math.floor(rnd() * 5);
      const radii = Array.from({ length: pts }, () => 0.72 + rnd() * 0.3);
      const squash = 0.72 + rnd() * 0.25;                       // most asteroids are longer than they are wide
      const at = (i) => { const th = (i / pts) * 6.283, r = radii[i % pts] * R; return [mid + Math.cos(th) * r, mid + Math.sin(th) * r * squash]; };
      const outline = (ctx) => {
        ctx.beginPath();
        for (let i = 0; i <= pts; i++) {                        // curves through the midpoints: rounded, not faceted
          const [x1, y1] = at(i), [x2, y2] = at(i + 1);
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
          i ? ctx.quadraticCurveTo(x1, y1, mx, my) : ctx.moveTo(mx, my);
        }
        ctx.closePath();
      };
      const base = 74 + Math.floor(rnd() * 26), warm = rnd() < 0.5 ? 8 : 0;
      outline(c);
      c.fillStyle = `rgb(${base + warm}, ${base - 4}, ${base - 10 - warm})`;
      c.fill();
      c.save(); outline(c); c.clip();
      for (let k = 0; k < R * R * 0.35; k++) {                  // grain: fine light and dark specks
        const v = rnd() < 0.5 ? 0 : 255;
        c.fillStyle = `rgba(${v}, ${v}, ${v}, ${0.05 + rnd() * 0.09})`;
        c.fillRect(mid - R + rnd() * R * 2, mid - R + rnd() * R * 2, DPR * (0.6 + rnd()), DPR * (0.6 + rnd()));
      }
      const craters = R > 7 * DPR ? 2 + Math.floor(rnd() * 3) : 1;
      for (let k = 0; k < craters; k++) {                       // craters: a dark bowl with a faint lit lip
        const cr = R * (0.12 + rnd() * 0.18), cx = mid + (rnd() - 0.5) * R * 1.0, cy = mid + (rnd() - 0.5) * R * 0.8;
        const g = c.createRadialGradient(cx - cr * 0.2, cy - cr * 0.2, cr * 0.1, cx, cy, cr);
        g.addColorStop(0, 'rgba(20, 18, 20, 0.55)'); g.addColorStop(0.75, 'rgba(20, 18, 20, 0.25)'); g.addColorStop(1, 'rgba(255, 245, 230, 0.10)');
        c.fillStyle = g; c.beginPath(); c.arc(cx, cy, cr, 0, 6.283); c.fill();
      }
      c.restore();
      const lit = document.createElement('canvas'); lit.width = lit.height = px;
      return { sprite: sp, lit, half: px / 2 / DPR };
    }
    ring.draw = (t) => {
      const { BW, BH } = ring, sec = t / 1000;
      const cx = BW / 2, cy = BH * 0.5, rx = BW * 0.44, ry = BH * 0.14, tilt = -0.22;
      const turn = still.matches ? 0 : sec * 0.09;
      for (const c of [cb, cf]) { c.setTransform(DPR, 0, 0, DPR, 0, 0); c.clearRect(0, 0, BW, BH); }
      const place = (ang, lane, lift) => {
        const ex = Math.cos(ang) * rx * lane, ey = Math.sin(ang) * ry * lane + lift * BH;
        return [cx + ex * Math.cos(tilt) - ey * Math.sin(tilt), cy + ex * Math.sin(tilt) + ey * Math.cos(tilt)];
      };
      for (const d of ring.dust) {
        const ang = d.angle + turn * 1.15, [x, y] = place(ang, d.lane, d.lift);
        const near = Math.sin(ang), c = near > 0 ? cf : cb;
        c.globalAlpha = d.a * (0.45 + 0.55 * (near + 1) / 2);
        c.fillStyle = d.a > 0.65 ? '#ffd2a0' : '#c9d3ee';
        c.beginPath(); c.arc(x, y, d.r, 0, 6.283); c.fill();
      }
      cb.globalAlpha = 1; cf.globalAlpha = 1;
      for (const r of ring.rocks) {
        const a = r.angle + turn, [x, y] = place(a, r.lane, r.lift);
        const near = Math.sin(a), c = near > 0 ? cf : cb;
        const k = 0.78 + 0.3 * near;                            // nearer rocks look a little bigger
        // tumble the rock on its own small canvas, then add light and shadow there
        const L = r.lit.getContext('2d'), P = r.lit.width, m = P / 2;
        L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, P, P);
        L.translate(m, m); L.rotate(r.rot + (still.matches ? 0 : sec * r.spin)); L.drawImage(r.sprite, -m, -m);
        L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-atop';
        const lx = cx - x, ly = cy - y, d = Math.hypot(lx, ly) || 1, ux = lx / d, uy = ly / d;   // towards your photo
        const R = m * 0.85;
        const sh = L.createLinearGradient(m + ux * R, m + uy * R, m - ux * R, m - uy * R);
        sh.addColorStop(0, 'rgba(0, 0, 0, 0)'); sh.addColorStop(0.45, 'rgba(6, 8, 16, 0.25)'); sh.addColorStop(1, 'rgba(6, 8, 16, 0.88)');
        L.fillStyle = sh; L.fillRect(0, 0, P, P);
        const hl = L.createRadialGradient(m + ux * R * 0.55, m + uy * R * 0.55, 0, m + ux * R * 0.55, m + uy * R * 0.55, R * 1.1);
        hl.addColorStop(0, 'rgba(255, 196, 140, 0.42)'); hl.addColorStop(0.5, 'rgba(255, 196, 140, 0.12)'); hl.addColorStop(1, 'rgba(255, 196, 140, 0)');
        L.fillStyle = hl; L.fillRect(0, 0, P, P);
        c.globalAlpha = near > 0 ? 1 : 0.55 + 0.35 * (near + 1);     // the far side of the ring is dimmer
        const h = r.half * k;
        c.drawImage(r.lit, x - h, y - h, h * 2, h * 2);
      }
      cb.globalAlpha = 1; cf.globalAlpha = 1;
    };
    return ring;
  }

  document.querySelectorAll('[data-space]').forEach((el, i) => skies.push(Sky(el, i)));
  const visual = document.querySelector('.hero[data-space] .hero-visual');
  if (visual) skies.push(Ring(visual));
  if (!skies.length) return;

  let frame = 0;
  const anyOn = () => skies.some((s) => s.onScreen);
  const tick = (t) => {
    for (const s of skies) if (s.onScreen) s.draw(t);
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
