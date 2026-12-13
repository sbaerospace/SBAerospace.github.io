// SBHS Aerospace Club
// Everything that reacts on the site. Each part checks that its elements exist,
// so the same file runs on every page.

// ─── NEXT GENERAL MEETING ─────────────────────────────────
// Change this one line when the date is set; every page that shows the meeting reads it.
const NEXT_MEETING = 'Wednesday, January 13';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

$$('[data-meeting]').forEach(el => { el.textContent = NEXT_MEETING; });
// the date disc on the home page: "Wednesday, January 13" becomes Jan / 13 and Wednesday
(function meetingParts() {
  const m = NEXT_MEETING.match(/^(\w+),\s+(\w+)\s+(\d+)/);
  if (!m) return;
  $$('[data-meeting-weekday]').forEach(el => { el.textContent = m[1]; });
  $$('[data-meeting-month]').forEach(el => { el.textContent = m[2].slice(0, 3); });
  $$('[data-meeting-day]').forEach(el => { el.textContent = m[3]; });
})();

// ─── DARK AND LIGHT MODE ──────────────────────────────────
// Dark is the default. The choice is saved, and the page sets it before it draws (see the <head>).
(function theme() {
  const btn = $('#themeToggle');
  if (!btn) return;
  const root = document.documentElement;
  const meta = document.querySelector('meta[name="theme-color"]');
  const sync = () => {
    const light = root.dataset.theme === 'light';
    btn.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
    if (meta) meta.setAttribute('content', light ? '#ddeff5' : '#0c1622');
  };
  const flip = () => {
    root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('sba-theme', root.dataset.theme);
    sync();
  };
  // night comes down from the top and day comes up from the horizon, with a soft edge;
  // browsers without view transitions fade the colors instead.
  // While a switch is playing the button ignores clicks, so every switch that happens is animated.
  let busy = false, settle = 0;
  btn.addEventListener('click', () => {
    if (busy) return;
    if (reduceMotion) return flip();
    busy = true;
    btn.setAttribute('aria-busy', 'true');
    clearTimeout(settle);
    const dir = root.dataset.theme === 'light' ? 'to-dark' : 'to-light';
    const update = () => { flip(); root.classList.add('theme-changing'); };
    const finish = () => {
      root.classList.remove('to-dark', 'to-light', 'theme-fade');
      btn.removeAttribute('aria-busy');
      busy = false;
      settle = setTimeout(() => root.classList.remove('theme-changing'), 900);
    };
    root.classList.add(dir);
    if (document.startViewTransition) {
      document.startViewTransition(update).finished.then(finish, finish);
    } else {
      root.classList.add('theme-fade');
      update();
      setTimeout(finish, 700);
    }
  });
  sync();
})();
$$('#copy-year').forEach(el => { el.textContent = new Date().getFullYear(); });

// ─── NAVIGATION ───────────────────────────────────────────
(function nav() {
  const btn = $('#hamburger');
  const menu = $('#mobileNav');
  if (btn && menu) {
    const set = (open) => {
      menu.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open);
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      document.body.style.overflow = open ? 'hidden' : '';
    };
    btn.addEventListener('click', () => set(!menu.classList.contains('open')));
    $$('a', menu).forEach(a => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('open')) { set(false); btn.focus(); } });
    window.addEventListener('resize', () => { if (window.innerWidth > 1020) set(false); });
  }

  const page = location.pathname.split('/').pop() || 'index.html';
  $$('.tabs > a, .nav-dropdown-link, .mobile-nav > a').forEach(a => {
    const href = (a.getAttribute('href') || '').split('#')[0];
    if (href === page || href === page + '.html' || (page === '' && href === 'index.html')) {
      a.classList.add('active');
      a.setAttribute('aria-current', 'page');
    }
  });

  // one underline that glides to whichever link you point at, then back to the current page
  const tabs = $('.tabs');
  if (tabs) {
    const ink = document.createElement('span');
    ink.className = 'nav-ink';
    ink.setAttribute('aria-hidden', 'true');
    tabs.appendChild(ink);
    tabs.classList.add('has-ink');
    const items = $$('.tabs > a, .nav-dropdown-link', tabs);
    const home = items.find(a => a.classList.contains('active'));
    const place = (a) => {
      if (!a) { ink.style.opacity = '0'; return; }
      const fromHidden = ink.style.opacity !== '1';
      if (fromHidden) ink.classList.remove('ready');
      const t = tabs.getBoundingClientRect(), b = a.getBoundingClientRect(), cs = getComputedStyle(a);
      const pl = parseFloat(cs.paddingLeft), pr = parseFloat(cs.paddingRight);
      ink.style.transform = `translateX(${b.left - t.left + pl}px)`;
      ink.style.width = `${b.width - pl - pr}px`;
      ink.style.opacity = '1';
      if (fromHidden) { ink.offsetWidth; ink.classList.add('ready'); }
    };
    place(home);
    items.forEach(a => { a.addEventListener('mouseenter', () => place(a)); a.addEventListener('focus', () => place(a)); });
    tabs.addEventListener('mouseleave', () => place(home));
    tabs.addEventListener('focusout', e => { if (!tabs.contains(e.relatedTarget)) place(home); });
    window.addEventListener('resize', () => place(home));
    if (document.fonts) document.fonts.ready.then(() => place(home));
  }

  const dd = $('#teamsDropdown');
  if (dd) {
    const toggle = $('.nav-dropdown-toggle', dd);
    const set = (open) => { dd.classList.toggle('open', open); toggle.setAttribute('aria-expanded', open); };
    toggle.addEventListener('click', e => { e.stopPropagation(); set(!dd.classList.contains('open')); });
    document.addEventListener('click', e => { if (!dd.contains(e.target)) set(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    $$('.nav-dropdown-menu a', dd).forEach(a => a.addEventListener('click', () => { set(false); a.blur(); }));
  }
})();

// ─── PAPER SKY: clouds and sky objects drift with the pointer ─
// Each layer moves a different amount, and the movement eases in and out so it never jumps.
$$('.sky').forEach(sky => {
  if (reduceMotion) return;
  const layers = [
    [$('.clouds.far', sky), 10],
    [$('.sky-objects', sky), 16],
    [$('.clouds.near', sky), 26],
  ].filter(([el]) => el);
  if (!layers.length) return;
  let tx = 0, ty = 0, x = 0, y = 0, raf = 0;
  const step = () => {
    x += (tx - x) * 0.06; y += (ty - y) * 0.06;
    layers.forEach(([el, k]) => { el.style.transform = `translate3d(${(x * k).toFixed(2)}px, ${(y * k * 0.5).toFixed(2)}px, 0)`; });
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.001 ? requestAnimationFrame(step) : 0;
  };
  sky.addEventListener('pointermove', e => {
    const b = sky.getBoundingClientRect();
    tx = ((e.clientX - b.left) / b.width - 0.5) * -2;
    ty = ((e.clientY - b.top) / b.height - 0.5) * -2;
    if (!raf) raf = requestAnimationFrame(step);
  }, { passive: true });
  sky.addEventListener('pointerleave', () => { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(step); });
});

// ─── ABOUT TIMELINE: a rocket flies down the line as you read ──
(function timelineRocket() {
  const line = $('.timeline'), track = $('.tl-track');
  if (!line || !track) return;
  const items = $$('.timeline-item', line);
  const ROCKET = 95;
  let raf = 0;
  const update = () => {
    raf = 0;
    const h = track.offsetHeight, r = track.getBoundingClientRect();
    const nose = reduceMotion ? h : clamp(innerHeight * 0.6 - r.top, 0, h);
    track.style.setProperty('--tl', `${clamp(nose - ROCKET, 0, h - ROCKET)}px`);
    const top = track.offsetTop;
    items.forEach(it => it.classList.toggle('passed', it.offsetTop + 16 - top <= Math.max(nose, ROCKET)));
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  update();
})();

// ─── BACK TO TOP: a quick, smooth trip up on every page ──
$$('a[href="#top"]').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  const start = window.scrollY;
  const land = () => { const brand = $('.brand'); if (brand) brand.focus({ preventScroll: true }); };
  if (reduceMotion || start < 2) { window.scrollTo(0, 0); return land(); }
  const t0 = performance.now(), dur = Math.min(700, 320 + start / 20);
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const step = now => {
    const p = Math.min(1, (now - t0) / dur);
    window.scrollTo(0, Math.round(start * (1 - ease(p))));
    if (p < 1) requestAnimationFrame(step); else land();
  };
  requestAnimationFrame(step);
}));

// ─── ALUMNI LAUNCH FIELD (About) ───────────────────────────
// The rocket leaves the rail, flies over the school patches, comes down under its chute,
// and the recovery crew runs it back to the rail. Under reduced motion it just sits on the rail.
(function alumniLaunch() {
  const box = $('.alumni');
  const svg = box && $('.alumni-scene', box);
  if (!svg || !svg.createSVGPoint) return;
  const list = $('.alumni-list', box), trail = $('.trail', svg);
  const ground = $('.ground', svg), back = $('.ground-back', svg), edge = $('.ground-edge', svg);
  const legs = $('.rail-legs', svg), plate = $('.rail-plate', svg), rod = $('.rail-rod', svg);
  const crew = $('.crew', svg), chute = $('.chute', svg), flyer = $('.flyer', svg);
  const lerp = (a, b, p) => a + (b - a) * p;
  const smooth = p => p * p * (3 - 2 * p);
  // runs: speed ramps up over the first stretch, holds, and ramps down into the stop
  const RAMP = .2;
  const glide = p => p < RAMP ? p * p / (2 * RAMP) / (1 - RAMP)
    : p > 1 - RAMP ? 1 - (1 - p) * (1 - p) / (2 * RAMP) / (1 - RAMP)
    : (p - RAMP / 2) / (1 - RAMP);
  const pace = p => Math.min(1, p / RAMP, (1 - p) / RAMP);
  const put = (el, x, y, rot = 0, sx = 1) => el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(1)}) scale(${sx} 1)`);
  let g = null, phases = [], total = 0, raf = 0, startAt = 0, elapsed = 0, onScreen = false;

  const rocket = (x, y, rot, burn) => { put(flyer, x, y, rot); flyer.classList.toggle('burn', !!burn); };
  const team = (x, dir, run, carry, speed = 1) => {
    put(crew, x, g.gy, 0, dir);
    crew.classList.toggle('run', !!run);
    crew.classList.toggle('carry', !!carry);
    if (run) crew.getAnimations({ subtree: true }).forEach(a => { a.playbackRate = .3 + .7 * speed; });
  };
  const canopy = (x, y, s, o) => { chute.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(2)})`); chute.style.opacity = o; };
  const along = len => {
    const p = trail.getPointAtLength(len);
    const a = trail.getPointAtLength(Math.max(0, len - .5)), b = trail.getPointAtLength(Math.min(g.L, len + .5));
    return { x: p.x, y: p.y, rot: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 90 };
  };

  function layout() {
    const W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return false;
    const br = box.getBoundingClientRect(), lr = list.getBoundingClientRect();
    const gy = H - 24, x0 = Math.max(16, (lr.left - br.left) / 2), x1 = W - Math.max(16, (br.right - lr.right) / 2);
    const y0 = gy - 38, y1 = gy - 22, top = 18, xm = (x0 + x1) / 2, k = H > W * .8 ? .85 : .45; // tall phone layout: squarer corners clear the patches
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const up = `M${x0} ${y0} C${x0} ${top} ${xm - k * (xm - x0)} ${top} ${xm} ${top}`;
    trail.setAttribute('d', up);
    const L1 = trail.getTotalLength();
    trail.setAttribute('d', `${up} C${xm + k * (x1 - xm)} ${top} ${x1} ${top} ${x1} ${y1}`);
    edge.setAttribute('d', `M12 ${gy + 1.5} H${W - 12}`);
    ground.setAttribute('d', `M0 ${gy + 12} Q0 ${gy} 12 ${gy} H${W - 12} Q${W} ${gy} ${W} ${gy + 12} V${H} H0 Z`);
    back.setAttribute('d', `M10 ${gy + 2} C${W * .18} ${gy - 12} ${W * .34} ${gy - 12} ${W * .5} ${gy - 1} C${W * .66} ${gy - 14} ${W * .84} ${gy - 11} ${W - 10} ${gy + 2} Z`);
    legs.setAttribute('d', `M${x0 + 8} ${gy - 15} L${x0 - 4} ${gy} M${x0 + 8} ${gy - 15} L${x0 + 20} ${gy} M${x0 + 8} ${gy - 15} V${gy}`);
    plate.setAttribute('x', x0 - 10); plate.setAttribute('y', gy - 16);
    rod.setAttribute('x1', x0 + 8); rod.setAttribute('x2', x0 + 8); rod.setAttribute('y1', gy - 15); rod.setAttribute('y2', gy - 74);
    g = { W, H, gy, x0, x1, y0, y1, L1, L: trail.getTotalLength(), rest: x0 + 46, pick: x1 - 22, load: x0 + 26 };
    g.Ld = g.L1 + (g.L - g.L1) * .32; g.rd = along(g.Ld).rot;
    const N = 240, S = [], T = [0], slow = .3;
    const speed = s => s < g.L1 ? slow + (1 - slow) * Math.pow((g.L1 - s) / g.L1, 1.5) : slow + (.6 - slow) * Math.pow((s - g.L1) / (g.Ld - g.L1), 1.3);
    for (let i = 0; i <= N; i++) S.push(g.Ld * i / N);
    for (let i = 1; i <= N; i++) T.push(T[i - 1] + (S[i] - S[i - 1]) * 2 / (speed(S[i]) + speed(S[i - 1])));
    g.flight = p => {
      const t = p * T[N]; let lo = 0, hi = N;
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= t) lo = m; else hi = m; }
      return lerp(S[lo], S[hi], (t - T[lo]) / ((T[hi] - T[lo]) || 1));
    };
    const run1 = Math.max(950, (g.pick - g.rest) / .4), run2 = Math.max(1150, (g.pick - g.load) / .325);
    phases = [
      [1300, () => { rocket(g.x0, g.y0, 0); team(g.rest, 1); canopy(g.x0, g.y0, .2, 0); }],
      [2900, p => { const s = g.flight(p), a = along(s); rocket(a.x, a.y, a.rot, s < g.L1 * .55); }],
      [2400, p => {
        const a = along(lerp(g.Ld, g.L, p)), hang = 1 - smooth(Math.min(1, p / .3));
        const rot = g.rd * hang + Math.sin(p * Math.PI * 4) * 6 * (1 - p), rr = rot * Math.PI / 180;
        rocket(a.x, a.y, rot);
        canopy(a.x + 22 * Math.sin(rr), a.y - 22 * Math.cos(rr), Math.min(1, .25 + p * 6), 1);
      }],
      [500, p => {
        const f = smooth(p) * -90, r = f * Math.PI / 180;
        rocket(g.x1 + 22 * Math.sin(r), g.gy - 22 * Math.cos(r) - 3.5 * Math.abs(Math.sin(r)), f);
        canopy(g.x1 + 10 * p, lerp(g.y1 - 22, g.gy - 8, p), lerp(1, .5, p), 1 - p);
      }],
      [run1, p => { rocket(g.pick, g.gy - 3.5, -90); team(lerp(g.rest, g.pick, glide(p)), 1, true, false, pace(p)); }],
      [300, p => { rocket(g.pick, lerp(g.gy - 3.5, g.gy - 33, smooth(p)), -90); team(g.pick, -1, false, true); }],
      [run2, p => { const x = lerp(g.pick, g.load, glide(p)); rocket(x, g.gy - 33, -90); team(x, -1, true, true, pace(p)); }],
      [550, p => { const e = smooth(p); rocket(lerp(g.load, g.x0, e), lerp(g.gy - 33, g.y0, e), lerp(-90, 0, e)); team(g.load, -1, false, p < .5); }],
      [700, p => { rocket(g.x0, g.y0, 0); team(lerp(g.load, g.rest, smooth(p)), 1, p < .95, false, Math.min(1, .4 + 2 * Math.min(p, 1 - p))); }],
    ];
    total = phases.reduce((s, [d]) => s + d, 0);
    return true;
  }

  const draw = t => {
    t %= total;
    for (const [d, f] of phases) { if (t < d) { f(t / d); return; } t -= d; }
  };
  const tick = now => { elapsed = now - startAt; draw(elapsed); raf = requestAnimationFrame(tick); };
  const play = () => { if (raf || reduceMotion || !onScreen) return; startAt = performance.now() - elapsed; raf = requestAnimationFrame(tick); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  const ready = () => {
    if (!layout()) return;
    svg.classList.add('ready');
    if (reduceMotion) draw(0); else { draw(elapsed); play(); }
  };
  new ResizeObserver(() => { const going = !!raf; stop(); elapsed = 0; ready(); if (!going) draw(0); }).observe(box);
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; onScreen ? play() : stop(); }).observe(box);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { stop(); ready(); });
})();

// ─── SKILL ICON MOTION (Club) ──────────────────────────────
// Hovering a skill starts its icon's loops. Leaving doesn't cut them off: each loop runs to the end of
// its current pass, which is the icon's resting pose, and only then stops. Coming back mid-finish keeps going.
$$('.skill-item').forEach(item => {
  let held = [], stopping = false;
  item.addEventListener('pointerenter', () => {
    if (item.classList.contains('sk-play')) {
      stopping = false;
      held.forEach(a => { a.effect.updateTiming({ iterations: Infinity }); if (a.playState !== 'running') a.play(); });
    } else {
      item.classList.add('sk-play');
    }
  });
  item.addEventListener('pointerleave', () => {
    held = item.getAnimations({ subtree: true }).filter(a => a.animationName);
    if (!held.length) { item.classList.remove('sk-play'); return; }
    stopping = true;
    held.forEach(a => {
      const pass = a.effect.getComputedTiming().currentIteration;
      a.effect.updateTiming({ iterations: (pass == null ? 0 : pass) + 1 });
    });
    Promise.allSettled(held.map(a => a.finished)).then(() => {
      if (stopping) { stopping = false; item.classList.remove('sk-play'); }
    });
  });
});

// ─── ALUMNI PATCH FLIP (About) ─────────────────────────────
// Hover (or tap, or keyboard focus) turns a patch over to its ranking; letting go keeps it
// turning the same way back to the front, then the angle quietly resets so it never winds up.
$$('.alumni-school').forEach(li => {
  const card = $('.flip-card', li);
  if (!card) return;
  let angle = 0, shown = false;
  card.style.transform = 'rotateY(0deg)';
  const show = want => {
    if (want === shown) return;
    shown = want;
    angle += 180;
    li.classList.toggle('flipped', want);
    card.style.transform = `rotateY(${angle}deg)`;
  };
  card.addEventListener('transitionend', e => {
    if (e.propertyName !== 'transform' || shown || angle === 0) return;
    card.style.transition = 'none';
    angle = 0;
    card.style.transform = 'rotateY(0deg)';
    card.getBoundingClientRect();
    card.style.transition = '';
  });
  li.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') show(true); });
  li.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') show(false); });
  li.addEventListener('pointerup', e => { if (e.pointerType === 'touch') show(!shown); });
  li.addEventListener('focus', () => { if (li.matches(':focus-visible')) show(true); });
  li.addEventListener('blur', () => show(false));
  li.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(!shown); } });
});

// ─── PROSPECTUS VIEWER (Sponsor) ───────────────────────────
// "Read the prospectus" opens the pages in a themed window instead of the browser's PDF viewer.
(function prospectusViewer() {
  const dlg = $('#prospectus-viewer');
  if (!dlg || typeof dlg.showModal !== 'function') return;
  const scroller = $('.pv-pages', dlg), pages = $$('.pv-page', dlg), thumbs = $$('.pv-rail button', dlg);
  const num = $('.pv-count b', dlg), prev = $('.pv-prev', dlg), next = $('.pv-next', dlg);
  let current = 1, opener = null;
  const mark = n => {
    current = n;
    num.textContent = n;
    prev.disabled = n === 1;
    next.disabled = n === pages.length;
    thumbs.forEach((t, i) => t.setAttribute('aria-current', i === n - 1 ? 'true' : 'false'));
  };
  const go = n => {
    n = Math.min(pages.length, Math.max(1, n));
    pages[n - 1].scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    thumbs[n - 1].scrollIntoView({ block: 'nearest' });
    mark(n);
  };
  const seen = new Map();
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => seen.set(e.target, e.intersectionRatio));
    let best = current, ratio = 0;
    pages.forEach((p, i) => { const r = seen.get(p) || 0; if (r > ratio) { ratio = r; best = i + 1; } });
    if (ratio > 0 && best !== current) mark(best);
  }, { root: scroller, threshold: [0, .25, .5, .75, 1] });
  pages.forEach(p => io.observe(p));

  $$('a[data-prospectus]').forEach(a => a.addEventListener('click', e => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    opener = a;
    document.documentElement.classList.add('pv-open');
    dlg.showModal();
    scroller.scrollTop = 0;
    mark(1);
  }));
  dlg.addEventListener('close', () => {
    document.documentElement.classList.remove('pv-open');
    if (opener) opener.focus();
  });
  $('.pv-close', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => {
    if (e.target !== dlg) return;
    const r = dlg.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close();
  });
  prev.addEventListener('click', () => go(current - 1));
  next.addEventListener('click', () => go(current + 1));
  thumbs.forEach((t, i) => t.addEventListener('click', () => go(i + 1)));
  dlg.addEventListener('keydown', e => {
    const step = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }[e.key];
    if (step) { e.preventDefault(); go(current + step); }
    else if (e.key === 'Home') { e.preventDefault(); go(1); }
    else if (e.key === 'End') { e.preventDefault(); go(pages.length); }
  });
})();

// ─── WORK PAGE TABS ───────────────────────────────────────
(function tabs() {
  const btns = $$('.tab-btn');
  if (!btns.length) return;
  const panels = $$('.tab-panel');
  const show = (b) => {
    btns.forEach(x => { x.classList.toggle('active', x === b); x.setAttribute('aria-selected', x === b); x.tabIndex = x === b ? 0 : -1; });
    panels.forEach(p => p.classList.toggle('active', p.id === b.dataset.tab));
  };
  btns.forEach((b, i) => {
    b.addEventListener('click', () => show(b));
    b.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const next = btns[(i + (e.key === 'ArrowRight' ? 1 : btns.length - 1)) % btns.length];
      show(next); next.focus();
    });
  });
})();

// ─── FAQ ──────────────────────────────────────────────────
$$('.faq-item').forEach(item => {
  const q = $('.faq-q', item), a = $('.faq-a', item);
  if (!q || !a) return;
  q.setAttribute('aria-expanded', 'false');
  q.addEventListener('click', () => {
    const open = item.classList.toggle('open');
    q.setAttribute('aria-expanded', open);
    a.style.maxHeight = open ? a.scrollHeight + 'px' : '0';
  });
});

// ─── COPY THE CLASSROOM CODE ──────────────────────────────
$$('#copyCode').forEach(btn => {
  btn.addEventListener('click', () => {
    navigator.clipboard.writeText(btn.dataset.code || '').then(() => {
      btn.textContent = 'Copied';
      btn.classList.add('copied');
      setTimeout(() => { btn.textContent = 'Copy code'; btn.classList.remove('copied'); }, 1800);
    });
  });
});

// ─── TEAMS: one team at a time, picked by the URL hash ────
(function teams() {
  const panels = $$('.team-panel');
  if (!panels.length) return;
  const links = $$('.team-nav a');
  const show = (id, scroll) => {
    if (!panels.some(p => p.id === id)) id = panels[0].id;
    panels.forEach(p => { p.hidden = p.id !== id; });
    links.forEach(a => a.setAttribute('aria-current', a.dataset.team === id ? 'true' : 'false'));
    $$('.nav-dropdown-menu a, .mobile-subnav a').forEach(a => a.classList.toggle('active', a.getAttribute('href') === 'teams.html#' + id));
    if (scroll) document.getElementById(id).scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
  };
  window.addEventListener('hashchange', () => show(location.hash.slice(1), true));
  show(location.hash.slice(1), !!location.hash);
})();

// ─── ROSTERS: season switcher ─────────────────────────────
$$('[data-roster]').forEach(roster => {
  const tabs = $$('.roster-tab', roster), years = $$('.roster-year', roster);
  if (!tabs.length) return;
  const show = (year) => {
    tabs.forEach(t => { const on = t.dataset.year === year; t.classList.toggle('active', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
    years.forEach(p => { p.hidden = p.dataset.year !== year; });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(t.dataset.year));
    t.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      show(next.dataset.year); next.focus();
    });
  });
  show(tabs[0].dataset.year);
});

// ─── PHOTO VIEWER ─────────────────────────────────────────
// Any <img data-lightbox="group"> opens full screen; arrows step through the same group.
// Images inside a hidden .lightbox-extra only show up in the viewer.
(function lightbox() {
  const imgs = $$('img[data-lightbox]');
  if (!imgs.length) return;
  const isExtra = el => !!el.closest('.lightbox-extra');
  const box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Photo viewer');
  box.hidden = true;
  box.innerHTML = `
    <button class="lightbox-btn lightbox-close" type="button" aria-label="Close photo viewer">&times;</button>
    <button class="lightbox-btn lightbox-prev" type="button" aria-label="Previous photo">&#8249;</button>
    <figure class="lightbox-figure"><img class="lightbox-img" alt="" /><figcaption class="lightbox-caption"><span class="lightbox-text"></span><span class="lightbox-count"></span></figcaption></figure>
    <button class="lightbox-btn lightbox-next" type="button" aria-label="Next photo">&#8250;</button>`;
  document.body.appendChild(box);
  const big = $('.lightbox-img', box), text = $('.lightbox-text', box), count = $('.lightbox-count', box);
  const prev = $('.lightbox-prev', box), next = $('.lightbox-next', box);
  let group = [], index = 0, opener = null;
  const show = (i) => {
    index = (i + group.length) % group.length;
    const img = group[index];
    big.src = img.dataset.full || img.currentSrc || img.src;
    big.alt = img.alt;
    text.textContent = img.dataset.caption || img.alt;
    count.textContent = group.length > 1 ? `${index + 1} / ${group.length}` : '';
    prev.hidden = next.hidden = group.length < 2;
  };
  const open = (img) => {
    group = imgs.filter(el => el.dataset.lightbox === img.dataset.lightbox && (isExtra(el) || el.offsetParent !== null));
    if (!group.includes(img)) group = [img];
    opener = img;
    show(group.indexOf(img));
    box.hidden = false;
    document.body.classList.add('lightbox-open');
    $('.lightbox-close', box).focus();
  };
  const close = () => {
    box.hidden = true;
    document.body.classList.remove('lightbox-open');
    big.removeAttribute('src');
    if (opener) opener.focus();
  };
  imgs.filter(img => !isExtra(img)).forEach(img => {
    const wrap = document.createElement('span');
    wrap.className = 'zoom-wrap';
    img.parentNode.insertBefore(wrap, img);
    wrap.appendChild(img);
    const frame = document.createElement('span');
    frame.className = 'zoom-frame';
    frame.setAttribute('aria-hidden', 'true');
    frame.innerHTML = '<i></i><i></i><i></i><i></i>';
    wrap.appendChild(frame);
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'View larger: ' + img.alt);
    img.classList.add('zoomable');
    img.addEventListener('click', () => open(img));
    img.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(img); } });
  });
  $('.lightbox-close', box).addEventListener('click', close);
  prev.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  box.addEventListener('click', e => { if (e.target === box) close(); });
  document.addEventListener('keydown', e => {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft' && group.length > 1) show(index - 1);
    else if (e.key === 'ArrowRight' && group.length > 1) show(index + 1);
    else if (e.key === 'Tab') {
      const f = $$('button:not([hidden])', box), first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  let touchX = null;
  box.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', e => {
    if (touchX === null || group.length < 2) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
    touchX = null;
  });
})();
