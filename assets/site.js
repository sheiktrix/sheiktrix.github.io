/* =====================================================================
   Sheik Mohideen A - portfolio scripts, shared by every page
   Opening each page at its start, menu, copy email, phone reveal,
   skill tiles, card tilt, "On This Page" on case studies, scroll motion,
   the reading progress line, and the 3D orbit and hero depth on the homepage.
   ===================================================================== */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const toggle = document.querySelector('.menu-toggle');
  const nav = document.getElementById('site-nav');

  // ===== OPEN AT THE START: a page you open from a link here begins at its top, or at the #section the link names =====
  // Reload, Back and Forward still return you to where you were. This also stops a window that hosts these
  // pages (such as a preview) from carrying the last page's scroll position over to the next page.
  {
    const root = document.documentElement;
    const KEY = 'portfolio-opened';
    const here = location.pathname + location.hash;
    let clicked = false;
    try {
      const note = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      clicked = !!note && note.to === here && Date.now() - note.at < 15000;
      sessionStorage.removeItem(KEY);
    } catch (err) { /* storage blocked: go by where the visit came from */ }
    let fromHere = false;
    try { fromHere = new URL(document.referrer).origin === location.origin; } catch (err) { /* no referrer */ }
    // clicking a link to another page here tells that page it was opened fresh
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if ((a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      try { sessionStorage.setItem(KEY, JSON.stringify({ to: url.pathname + url.hash, at: Date.now() })); } catch (err) { /* see above */ }
    });
    const how = (window.performance && performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
    let target = null;
    try { target = location.hash ? document.getElementById(decodeURIComponent(location.hash.slice(1))) : null; } catch (err) { /* odd #: leave it */ }
    if ((clicked || (fromHere && how.type === 'navigate')) && (!location.hash || target)) {
      let held = true;
      const spot = () => {
        if (!target) return 0;
        const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
        const most = root.scrollHeight - window.innerHeight;
        return Math.max(0, Math.min(most, Math.round(target.getBoundingClientRect().top + window.scrollY - margin)));
      };
      const keep = () => {
        if (!held) return;
        const y = spot();
        if (Math.abs(window.scrollY - y) < 2) return;
        const glide = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';            // jump, don't glide:
        void getComputedStyle(root).scrollBehavior;    // apply that before scrolling
        window.scrollTo(0, y);
        root.style.scrollBehavior = glide;
      };
      // hold that spot until you scroll, tap, click or press a key, or for two seconds after the page loads
      const yours = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
      const release = () => {
        held = false;
        yours.forEach((type) => window.removeEventListener(type, release, true));
        window.removeEventListener('scroll', keep);
      };
      yours.forEach((type) => window.addEventListener(type, release, { capture: true, passive: true }));
      window.addEventListener('scroll', keep, { passive: true });
      keep();
      const loaded = () => { keep(); setTimeout(release, 2000); };
      if (document.readyState === 'complete') loaded(); else window.addEventListener('load', loaded, { once: true });
      // inside a frame that grows with its page, bring the top of the new page into view
      if (!location.hash && window.self !== window.top) {
        const head = document.querySelector('.site-header');
        if (head) head.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  // Mobile menu
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('click', (e) => {
    if (nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });

  // Underline the menu item for the section on screen (only links to sections on this page)
  const linkFor = new Map();
  nav.querySelectorAll('a[href*="#"]').forEach((a) => {
    const url = new URL(a.getAttribute('href'), location.href);
    const id = url.hash.slice(1);
    if (url.pathname === location.pathname && id && document.getElementById(id)) linkFor.set(id, a);
  });
  if (linkFor.size && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        linkFor.forEach((a) => a.removeAttribute('aria-current'));
        const link = linkFor.get(entry.target.id);
        if (link) link.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    // watch every section, so a section with no menu item (such as Education) clears the underline
    const watched = new Set([...linkFor.keys()].map((id) => document.getElementById(id)));
    document.querySelectorAll('main section[id]').forEach((section) => watched.add(section));
    watched.forEach((el) => observer.observe(el));
  }

  // Soft shadow under the sticky header once the page scrolls
  const header = document.querySelector('.site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Copy email
  const status = document.querySelector('.copy-status');
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        status.textContent = 'Email copied.';
      } catch (err) {
        status.textContent = "Couldn't copy automatically. Select the address above to copy it.";
      }
    });
  });

  // Show phone number on request (kept in pieces so scrapers can't read it)
  const phoneBtn = document.getElementById('show-phone');
  if (phoneBtn) {
    phoneBtn.addEventListener('click', () => {
      const parts = ['+91', '72002', '80751'];
      const link = document.createElement('a');
      link.className = 'btn btn-ghost';
      link.href = 'tel:' + parts.join('');
      link.textContent = parts.join(' ');
      phoneBtn.replaceWith(link);
      link.focus();
    });
  }

  // ===== SKILLS: the 3D tiles spin once as the section scrolls into view =====
  const skills = document.querySelector('.skills');
  if (skills && 'IntersectionObserver' in window) {
    const box = skills.getBoundingClientRect();
    const onScreenAtLoad = box.top < window.innerHeight && box.bottom > 0;
    if (!onScreenAtLoad && !reduceMotion.matches) {
      const spin = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        skills.classList.add('is-spinning');
        spin.disconnect();
      }, { threshold: 0.2 });
      spin.observe(skills);
    }
    // pause the sway while the tiles are off screen
    new IntersectionObserver(([entry]) => {
      skills.classList.toggle('is-paused', !entry.isIntersecting);
    }).observe(skills);
  }

  // ===== CARDS: a gentle 3D tilt that follows the mouse (projects and skills) =====
  if (finePointer.matches && !reduceMotion.matches) {
    document.querySelectorAll('.project, .skill-card').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const box = card.getBoundingClientRect();
        card.style.setProperty('--ry', (((e.clientX - box.left) / box.width - 0.5) * 5).toFixed(2) + 'deg');
        card.style.setProperty('--rx', (((e.clientY - box.top) / box.height - 0.5) * -5).toFixed(2) + 'deg');
      });
      card.addEventListener('pointerleave', () => {
        card.style.removeProperty('--rx');
        card.style.removeProperty('--ry');
      });
    });
  }

  // ===== CASE STUDY PAGES: mark the section you're reading in "On This Page" =====
  const tocLinks = [...document.querySelectorAll('.toc a[href^="#"]')];
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const tocFor = new Map(tocLinks.map((a) => [a.getAttribute('href').slice(1), a]));
    const tocObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        tocLinks.forEach((a) => a.removeAttribute('aria-current'));
        const link = tocFor.get(entry.target.id);
        if (link) link.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    tocFor.forEach((_, id) => {
      const section = document.getElementById(id);
      if (section) tocObserver.observe(section);
    });
  }

  // ===== SCROLL MOTION: card pairs, headings, charts and big numbers play once as they scroll into view =====
  // Only things that start below the screen are touched, so every page is complete without this,
  // and none of it runs for people who ask their device to reduce motion.
  const motionOK = !reduceMotion.matches && 'IntersectionObserver' in window;
  if (motionOK) {
    const pending = new Map();                       // element -> jobs to run when it plays
    let trigger, safety;
    const play = (el, instant = false) => {
      const jobs = pending.get(el);
      if (!jobs) return;
      pending.delete(el);
      trigger.unobserve(el);
      safety.unobserve(el);
      el.classList.remove('is-pre');
      el.classList.add('is-played');
      jobs.forEach((job) => job(instant));
    };
    const playAll = (instant) => [...pending.keys()].forEach((el) => play(el, instant));
    trigger = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) play(entry.target); });
    }, { rootMargin: '0px 0px -12% 0px' });
    // safety net: anything on screen for a second without playing (at the very bottom of a page, say) plays anyway
    safety = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) setTimeout(() => play(entry.target), 1000); });
    });
    const register = (el) => {
      if (!el) return false;
      if (pending.has(el)) return true;
      const box = el.getBoundingClientRect();
      if (!box.height || box.top < window.innerHeight * 0.92) return false;   // hidden, or already on screen: leave as designed
      el.classList.add('is-pre');
      pending.set(el, []);
      trigger.observe(el);
      safety.observe(el);
      return true;
    };
    const addJob = (el, job) => { if (job && pending.has(el)) pending.get(el).push(job); };

    // Big numbers count up from zero. The visible digits animate; a hidden copy keeps the real value for screen readers.
    const counter = (el, delay = 0, ms = 900, leadingOnly = false) => {
      if (!el) return null;
      const node = [...el.childNodes].find((n) => n.nodeType === 3 && /\d/.test(n.nodeValue));
      if (!node) return null;
      const m = node.nodeValue.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)([\s\S]*)$/);
      if (!m || /^[–-]\d/.test(m[3])) return null;                 // leave ranges such as "3–10 min" alone
      if (leadingOnly && m[1].trim().length > 1) return null;      // only a number that opens the sentence
      const [, before, digits, after] = m;
      const goal = parseFloat(digits.replace(/,/g, ''));
      const places = (digits.split('.')[1] || '').length;
      const format = (v) => (digits.includes(',')
        ? v.toLocaleString('en-US', { minimumFractionDigits: places, maximumFractionDigits: places })
        : v.toFixed(places));
      const shown = document.createElement('span');
      shown.className = 'count';
      shown.setAttribute('aria-hidden', 'true');
      shown.textContent = format(0);
      const real = document.createElement('span');
      real.className = 'visually-hidden';
      real.textContent = digits;
      const parts = document.createDocumentFragment();
      if (before) parts.append(before);
      parts.append(shown, real);
      if (after) parts.append(after);
      node.replaceWith(parts);
      return (instant) => {
        if (instant) { shown.textContent = digits; return; }
        const start = performance.now() + delay;
        const step = (now) => {
          const k = Math.min(1, Math.max(0, (now - start) / ms));
          shown.textContent = k < 1 ? format(goal * (1 - Math.pow(1 - k, 3))) : digits;
          if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      };
    };
    const stagger = (box, rows) => box.querySelectorAll(rows).forEach((row, i) => row.style.setProperty('--i', i));

    // The Signal, then The Real Problem (project cards and At a Glance).
    // On a case study, a number that opens the Signal counts up.
    document.querySelectorAll('.split, .glance-grid').forEach((pair) => {
      if (!register(pair) || !pair.classList.contains('glance-grid')) return;
      addJob(pair, counter(pair.querySelector('.split-signal p:not(.split-label)'), 150, 900, true));
    });
    // section headings: the orange-and-blue bar draws in
    document.querySelectorAll('.section-title').forEach(register);
    // charts grow from zero, row by row
    document.querySelectorAll('.funnel').forEach(register);
    document.querySelectorAll('.score-bars').forEach((box) => { stagger(box, '.sb-row'); register(box); });
    document.querySelectorAll('.plan').forEach((box) => { stagger(box, '.plan-row'); register(box); });
    document.querySelectorAll('.targets').forEach((box) => { stagger(box, '.t-row'); register(box); });
    document.querySelectorAll('.map-svg').forEach((svg) => { stagger(svg, 'circle'); register(svg); });
    document.querySelectorAll('.map-list').forEach((list) => { stagger(list, 'li'); register(list); });
    document.querySelectorAll('.share-bar').forEach(register);
    // the big numbers on case studies count up
    document.querySelectorAll('.stat').forEach((stat) => {
      if (register(stat)) addJob(stat, counter(stat.querySelector('.stat-num'), 100));
    });

    window.addEventListener('beforeprint', () => { document.documentElement.classList.add('is-printing'); playAll(true); });
    window.addEventListener('afterprint', () => document.documentElement.classList.remove('is-printing'));
  }

  // ===== WORK EXPERIENCE: the line follows your scroll, drawing down and pulling back up;
  // each sphere is orange while the line reaches it and turns back to blue when the line pulls back above it =====
  const timeline = document.querySelector('.timeline');
  if (timeline && motionOK) {
    const stops = [...timeline.querySelectorAll('.entry')];
    let queued = false, near = false;
    const draw = () => {
      queued = false;
      const top = stops[0].getBoundingClientRect().top + 13;                     // centre of the first sphere
      const length = Math.max(1, stops[stops.length - 1].getBoundingClientRect().top + 13 - top);
      const drawn = Math.min(1, Math.max(0, (window.innerHeight * 0.62 - top) / length));   // the line ends 62% of the way down the screen
      timeline.style.setProperty('--tl-len', `${length}px`);
      timeline.style.setProperty('--tl-p', drawn.toFixed(4));
      stops.forEach((stop) => {
        stop.classList.toggle('is-reached', stop.getBoundingClientRect().top + 13 <= top + drawn * length + 1);
      });
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    timeline.classList.add('is-drawing');
    new IntersectionObserver(([entry]) => { near = entry.isIntersecting; if (near) queue(); }, { rootMargin: '25% 0px 25% 0px' }).observe(timeline);
    window.addEventListener('scroll', () => { if (near) queue(); }, { passive: true });
    window.addEventListener('resize', queue);
    draw();
  }

  // ===== READING PROGRESS: a thin orange-to-blue line under the menu fills as you scroll =====
  // On a case study it tracks the story itself; on the homepage, the whole page.
  if (header) {
    const story = document.querySelector('.case-layout');
    const bar = document.createElement('div');
    bar.className = 'read-progress';
    bar.setAttribute('aria-hidden', 'true');
    header.appendChild(bar);
    let queuedRead = false;
    const measure = () => {
      queuedRead = false;
      let read;
      if (story) {
        const box = story.getBoundingClientRect();
        read = (window.innerHeight * 0.5 - box.top) / box.height;
      } else {
        const room = document.documentElement.scrollHeight - window.innerHeight;
        read = room > 0 ? window.scrollY / room : 0;
      }
      bar.style.transform = `scaleX(${Math.min(1, Math.max(0, read)).toFixed(4)})`;
    };
    const queueRead = () => { if (!queuedRead) { queuedRead = true; requestAnimationFrame(measure); } };
    window.addEventListener('scroll', queueRead, { passive: true });
    window.addEventListener('resize', queueRead);
    measure();
  }

  // ===== HERO ORBIT (homepage only) =====
  // Data points circle your photo in 3D: orange (the human story) close in, blue (the data)
  // further out. They pass behind and in front of the photo, turn with the mouse,
  // and hold still for visitors who switch off motion in their device settings.
  const fig = document.querySelector('.hero-visual');
  const stage = fig && fig.querySelector('.portrait-stage');
  const back = fig && fig.querySelector('.orbit-back');
  const front = fig && fig.querySelector('.orbit-front');
  const bctx = back && back.getContext && back.getContext('2d');
  const fctx = front && front.getContext && front.getContext('2d');
  if (!fig || !stage || !bctx || !fctx) return;

  const DISC_Y = 445.9 / 826;  // centre of the orange disc, as a share of the photo's height
  const DISC_R = 376.6 / 760;  // radius of the disc, as a share of the photo's width

  // One shaded sphere per colour, drawn once and reused for every point
  const sphere = (light, mid, dark) => {
    const size = 96;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(size * 0.36, size * 0.32, size * 0.04, size * 0.5, size * 0.5, size * 0.5);
    grad.addColorStop(0, light);
    grad.addColorStop(0.55, mid);
    grad.addColorStop(1, dark);
    g.fillStyle = grad;
    g.beginPath();
    g.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
    g.fill();
    return c;
  };
  const SPRITE = { human: sphere('#ffe1a8', '#f29a1f', '#c45f08'), data: sphere('#f3f6fc', '#9db0d3', '#6b82b0') };

  let seed = 29;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const points = [];
  const addBand = (count, rMin, rMax, spread, seconds, humanShare, shell) => {
    for (let i = 0; i < count; i++) {
      const r = rMin + rand() * (rMax - rMin);
      points.push({
        angle: rand() * Math.PI * 2,
        r,
        h: (rand() * 2 - 1) * spread,
        speed: ((Math.PI * 2) / seconds) * (shell ? -1 : 1),
        kind: rand() < humanShare ? 'human' : 'data',
        size: 0.022 + rand() * 0.022,
        phi: shell ? Math.acos(rand() * 1.6 - 0.8) : 0,
        shell,
        delay: (r - 1.1) * 0.45,
      });
    }
  };
  addBand(40, 1.1, 1.3, 0.03, 46, 0.85, false);    // inner band: mostly the human story
  addBand(64, 1.3, 1.66, 0.08, 64, 0.2, false);    // wider band: mostly data
  addBand(22, 1.7, 1.88, 0, 110, 0, true);         // slow outer shell of data, always behind the photo

  let w = 0, h = 0, dpr = 1, cx = 0, cy = 0, R = 1, orbitSpeed = 1;
  const layout = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = back.clientWidth;
    h = back.clientHeight;
    [back, front].forEach((c) => { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); });
    cx = stage.offsetLeft + stage.offsetWidth / 2 - back.offsetLeft;
    cy = stage.offsetTop + stage.offsetHeight * DISC_Y - back.offsetTop;
    R = Math.max(stage.offsetWidth * DISC_R, 1);
    orbitSpeed = Math.min(Math.max(150 / R, 1), 1.7);   // smaller orbit on phones: turn faster so it doesn't feel sluggish
  };

  let yaw = 0, pitch = 0, aimYaw = 0, aimPitch = 0;
  const hero = fig.closest('.hero') || fig;
  hero.addEventListener('pointermove', (e) => {
    if (!finePointer.matches) return;
    const box = fig.getBoundingClientRect();
    const px = Math.max(-0.5, Math.min(0.5, (e.clientX - box.left) / box.width - 0.5));
    const py = Math.max(-0.5, Math.min(0.5, (e.clientY - box.top) / box.height - 0.5));
    aimYaw = px * 0.6;
    aimPitch = py * 0.3;
  });
  hero.addEventListener('pointerleave', () => { aimYaw = 0; aimPitch = 0; });

  const easeOut = (x) => 1 - Math.pow(1 - x, 3);
  const drawn = [];
  let started = performance.now();

  const draw = (now) => {
    const still = reduceMotion.matches;
    const t = still ? 10 : (now - started) / 1000;
    if (still) { yaw = 0; pitch = 0; }
    else {
      if (!finePointer.matches) aimYaw = Math.sin(t / 6) * 0.14;   // touch screens: a slow sway
      yaw += (aimYaw - yaw) * 0.06;
      pitch += (aimPitch - pitch) * 0.06;
    }
    const bob = still ? 0 : Math.sin((t * Math.PI * 2) / 6);       // the photo floats gently
    fig.style.setProperty('--float', (bob * -6).toFixed(2) + 'px');
    fig.style.setProperty('--lift', ((bob + 1) / 2).toFixed(3));
    fig.style.setProperty('--ry', (yaw * 22).toFixed(2) + 'deg');
    fig.style.setProperty('--rx', (pitch * -22).toFixed(2) + 'deg');

    const scrolled = Math.min(window.scrollY / Math.max(fig.offsetHeight, 1), 1);
    fig.style.setProperty('--depth', still ? '0' : scrolled.toFixed(3));   // hero depth: the photo and spheres drift apart (assets/site.css)
    const tilt = 0.42 + pitch + scrolled * 0.25;   // the orbit leans further back as you scroll
    const cT = Math.cos(tilt), sT = Math.sin(tilt), cY = Math.cos(yaw), sY = Math.sin(yaw);
    const focal = R * 7, centerY = cy - bob * 6, depth = R * 2.1;

    drawn.length = 0;
    for (const p of points) {
      const k = still ? 1 : easeOut(Math.min(Math.max((t - p.delay) / 1.4, 0), 1));
      if (k <= 0) continue;
      const a = p.angle + t * p.speed * orbitSpeed;
      const rr = p.r * R * (0.55 + 0.45 * k);   // points open out from the photo on load
      let x, y, z;
      if (p.shell) {
        const s = Math.sin(p.phi);
        x = rr * s * Math.cos(a); y = rr * Math.cos(p.phi) * 0.72; z = rr * s * Math.sin(a);
      } else {
        x = rr * Math.cos(a); y = p.h * R; z = rr * Math.sin(a);
      }
      const y1 = y * cT + z * sT;     // tilt: the near half of the orbit dips below the face
      const z1 = z * cT - y * sT;
      const x2 = x * cY + z1 * sY;    // turn with the mouse
      const z2 = z1 * cY - x * sY;
      const s = focal / (focal - z2); // perspective: nearer points draw bigger
      drawn.push({ x: cx + x2 * s, y: centerY + y1 * s, z: z2, s, p, k });
    }
    drawn.sort((m, n) => m.z - n.z);

    [bctx, fctx].forEach((ctx) => { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h); });
    for (const d of drawn) {
      const ctx = d.p.shell || d.z < 0 ? bctx : fctx;
      const rad = d.p.size * R * d.s;
      ctx.globalAlpha = d.k * (0.45 + 0.55 * Math.min(Math.max((d.z + depth) / (2 * depth), 0), 1));
      ctx.drawImage(SPRITE[d.p.kind], d.x - rad, d.y - rad, rad * 2, rad * 2);
    }
    bctx.globalAlpha = 1;
    fctx.globalAlpha = 1;
  };

  // Run only while the hero is on screen
  let frame = 0, onScreen = true;
  const tick = (now) => {
    draw(now);
    frame = onScreen && !reduceMotion.matches ? requestAnimationFrame(tick) : 0;
  };
  let ready = false;   // the orbit opens out once the page has loaded and settled, so it never slows the first view
  const start = () => { if (ready && !frame && onScreen && !reduceMotion.matches) frame = requestAnimationFrame(tick); };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; if (onScreen) start(); }).observe(fig);
  }
  const refit = () => { layout(); draw(performance.now()); };
  if ('ResizeObserver' in window) new ResizeObserver(refit).observe(fig);
  else window.addEventListener('resize', refit);
  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener('change', () => { started = performance.now(); refit(); start(); });
  }
  refit();
  const go = () => { ready = true; started = performance.now(); start(); };
  const settle = () => ('requestIdleCallback' in window ? requestIdleCallback(go, { timeout: 1000 }) : setTimeout(go, 200));
  if (document.readyState === 'complete') settle(); else window.addEventListener('load', settle, { once: true });
})();
