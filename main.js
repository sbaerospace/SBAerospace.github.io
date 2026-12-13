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

// SVG motion (the alumni rocket) rests when people ask for reduced motion
if (reduceMotion) $$('animateMotion').forEach(m => m.remove());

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
