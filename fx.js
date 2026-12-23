// ===== Interactive polish: tilt + spotlight, count-up numbers, rotating role line,
// Karachi/Amherst panel, and the Ctrl+K quick-jump menu. Plain JS, no libraries. =====

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

const STOPS = [
  ['Fidelity Labs', 'Client project · Private fund classification'],
  ['UMass Amherst, Isenberg', 'Education · MS in Business Analytics'],
  ['Hotel UMass', 'Work · Front Desk Associate'],
  ['Amazon Fulfillment Center', 'Work · Extern'],
  ['Aga Khan University', 'Work · Grant Administrator'],
  ['IBA Karachi', 'Education · Bachelor of Business Administration'],
  ['Chevron Lubricants Pakistan', 'Work · Commercial Sales Intern'],
  ['DuPont Pakistan', 'Work · Product Development Intern']
];

const EMAIL = 'asharshamim@umass.edu';

export function showJourney(index) {
  window.dispatchEvent(new CustomEvent('journey:show', { detail: { index } }));
}

// ---- Tilt and spotlight --------------------------------------------------
function bindPointerFx(el, tilt) {
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
    el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    if (tilt) {
      el.style.setProperty('--rx', ((0.5 - y) * tilt).toFixed(2) + 'deg');
      el.style.setProperty('--ry', ((x - 0.5) * tilt).toFixed(2) + 'deg');
    }
  });
  el.addEventListener('pointerleave', () => {
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  });
}

export function initPointerFx() {
  if (!finePointer || reduce) return;
  document.querySelectorAll('.proj-card').forEach((el) => { el.classList.add('spot'); bindPointerFx(el, 7); });
  document.querySelectorAll('.jr-panel').forEach((el) => { el.classList.add('spot'); bindPointerFx(el, 0); });
  const photo = document.querySelector('.hero-photo');
  if (photo) { photo.classList.add('tilt'); bindPointerFx(photo, 16); }
}

// ---- Count-up numbers ------------------------------------------------------
export function countUpIn(root) {
  if (!root) return;
  root.querySelectorAll('.jr-stats strong, .proj-stats strong, .proof strong').forEach((el) => {
    const final = el.dataset.final || (el.dataset.final = el.textContent.trim());
    if (el._raf) cancelAnimationFrame(el._raf);
    const m = final.match(/^([^\d]*)([\d,]*\.?\d+)(.*)$/);
    if (!m || reduce) { el.textContent = final; return; }
    const pre = m[1], suf = m[3], dec = (m[2].split('.')[1] || '').length, comma = m[2].includes(',');
    const target = parseFloat(m[2].replace(/,/g, ''));
    const t0 = performance.now(), dur = 950;
    const fmt = (v) => comma
      ? v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec })
      : v.toFixed(dec);
    const step = (now) => {
      const p = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = p >= 1 ? final : pre + fmt(target * e) + suf;
      if (p < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
  });
}

export function initProjectStats() {
  const panels = document.querySelectorAll('.proj-stats, .proof');
  if (!panels.length || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((ents) => {
    ents.forEach((en) => { if (en.isIntersecting) { countUpIn(en.target); io.unobserve(en.target); } });
  }, { threshold: 0.35 });
  panels.forEach((p) => io.observe(p));
}

// ---- Rotating role line in the hero -------------------------------------------
export function initRotator() {
  const el = document.querySelector('[data-rotator]');
  if (!el || reduce) return;
  const words = ['analytics', 'operations', 'growth', 'strategy', 'AI'];
  let i = 0;
  el.textContent = words[0];
  el.classList.add('is-live');
  setInterval(() => {
    if (document.hidden) return;
    i = (i + 1) % words.length;
    el.textContent = words[i];
    el.animate(
      [{ transform: 'translateY(55%)', opacity: 0 }, { transform: 'translateY(0)', opacity: 1 }],
      { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' }
    );
  }, 2200);
}

// ---- Copy to clipboard (with a fallback) -----------------------------------------
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:-100px;opacity:0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e2) { return false; }
  }
}

export function initCopy() {
  const status = document.querySelector('[data-copy-status]');
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    const label = btn.querySelector('.copy-label');
    const original = label.textContent;
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      const ok = await copyText(text);
      btn.classList.remove('is-done', 'is-fail');
      void btn.offsetWidth;
      btn.classList.add(ok ? 'is-done' : 'is-fail');
      label.textContent = ok ? 'Copied!' : text;
      if (status) status.textContent = ok ? 'Email address copied to clipboard' : 'Copy was blocked. The address is shown on the button: ' + text;
      clearTimeout(btn._t);
      btn._t = setTimeout(() => { btn.classList.remove('is-done', 'is-fail'); label.textContent = original; }, ok ? 2200 : 6000);
    });
  });
}

// ---- Magnetic buttons ---------------------------------------------------------------
export function initMagnetic() {
  if (!finePointer || reduce) return;
  document.querySelectorAll('[data-magnetic]').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      b.style.setProperty('--tx', (x * 0.16).toFixed(1) + 'px');
      b.style.setProperty('--ty', (y * 0.26).toFixed(1) + 'px');
    });
    b.addEventListener('pointerleave', () => { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
  });
}

// ---- Buttons that jump to a journey stop -----------------------------------------------
export function initStopLinks() {
  document.querySelectorAll('[data-goto-stop]').forEach((b) =>
    b.addEventListener('click', () => showJourney(Number(b.dataset.gotoStop))));
}

// ---- Karachi / Amherst panel + globe loader ---------------------------------------
export function initPlaces() {
  const root = document.querySelector('[data-places]');
  if (!root) return;
  const view = root.querySelector('[data-globe]');
  const tabs = Array.from(root.querySelectorAll('.gl-tab'));
  const lists = Array.from(root.querySelectorAll('[data-place-panel]'));
  let pending = null;

  function setPlace(id) {
    tabs.forEach((t) => {
      const on = t.dataset.place === id;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
    });
    lists.forEach((l) => { l.hidden = l.dataset.placePanel !== id; });
  }

  tabs.forEach((t) => t.addEventListener('click', () => {
    setPlace(t.dataset.place);
    if (view._globe) view._globe.select(t.dataset.place); else pending = t.dataset.place;
  }));
  root.querySelectorAll('[data-stop]').forEach((b) =>
    b.addEventListener('click', () => showJourney(Number(b.dataset.stop))));
  view.addEventListener('globe:select', (e) => setPlace(e.detail.id));
  view.addEventListener('globe:lost', () => root.classList.add('gl-fallback'));

  const load = () => {
    import('./globe.js').then((m) => {
      const api = m.initGlobe(view);
      if (!api) { root.classList.add('gl-fallback'); return; }
      view._globe = api;
      if (pending) api.select(pending);
    }).catch(() => root.classList.add('gl-fallback'));
  };
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((ents) => {
      if (ents[0].isIntersecting) { io.disconnect(); load(); }
    }, { rootMargin: '400px' });
    io.observe(view);
  } else {
    load();
  }
}

// ---- Fidelity PPM findings ------------------------------------------------------------
export function initPPM() {
  const root = document.querySelector('[data-ppm]');
  if (!root) return;
  root.classList.add('js');
  const tabs = Array.from(root.querySelectorAll('.pp-tab'));
  const views = Array.from(root.querySelectorAll('.pp-view'));
  function show(i) {
    tabs.forEach((t, k) => { t.classList.toggle('is-active', k === i); t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    views.forEach((v, k) => {
      if (k === i) { v.hidden = false; void v.offsetWidth; requestAnimationFrame(() => v.classList.add('go')); }
      else { v.hidden = true; v.classList.remove('go'); }
    });
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => show(i));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const n = (i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
      show(n); tabs[n].focus();
    });
  });
  const btns = Array.from(root.querySelectorAll('.pp-cls'));
  const d = (k) => root.querySelector('[data-d="' + k + '"]');
  const pct = (a, n) => (n ? Math.round((a / n) * 100) : 0);
  function pick(b) {
    btns.forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
    const n = Number(b.dataset.n);
    d('title').textContent = b.querySelector('.pp-lab').textContent;
    d('sub').textContent = b.dataset.cls === 'all' ? 'Across the full set' : n + ' offerings in this class';
    ['acc', 'red', 'con', 'ret'].forEach((k) => {
      const a = Number(b.dataset[k]), p = pct(a, n);
      root.querySelector('[data-v="' + k + '"]').textContent = p + '%';
      root.querySelector('[data-c="' + k + '"]').textContent = a + ' of ' + n;
      root.querySelector('[data-m="' + k + '"]').style.setProperty('--w', p + '%');
    });
  }
  btns.forEach((b) => b.addEventListener('click', () => pick(b)));
  if (btns[0]) pick(btns[0]);
}

// ---- Prime Air hub map ------------------------------------------------------------
export function initHubMap() {
  const root = document.querySelector('[data-hubmap]');
  if (!root) return;
  root.classList.add('js');
  const tabs = Array.from(root.querySelectorAll('.hm-tab'));
  const hubs = Array.from(root.querySelectorAll('.hm-hub, .hm-ring, .hm-item'));
  const items = Array.from(root.querySelectorAll('.hm-item'));
  const detail = root.querySelector('[data-detail]');
  const stat = (k) => root.querySelector('[data-s="' + k + '"]');
  let phase = 3, picked = null;

  function paint() {
    hubs.forEach((el) => el.classList.toggle('on', Number(el.dataset.phase) <= phase));
    root.querySelectorAll('.hm-hub, .hm-item').forEach((el) => {
      const on = picked && el.dataset.hub === picked;
      el.classList.toggle('is-picked', !!on);
      if (el.classList.contains('hm-item')) el.setAttribute('aria-pressed', String(!!on));
    });
    root.querySelectorAll('.hm-ring').forEach((el) => el.classList.toggle('is-picked', picked === el.dataset.hub));
  }
  function setPhase(p) {
    phase = p;
    tabs.forEach((t) => {
      const on = Number(t.dataset.phase) === p;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      if (on) {
        stat('hubs').textContent = t.dataset.hubs;
        stat('cov').textContent = t.dataset.cov;
        stat('day').textContent = t.dataset.day;
        stat('week').textContent = t.dataset.week;
      }
    });
    if (picked) {
      const it = items.find((i) => i.dataset.hub === picked);
      if (it && Number(it.dataset.phase) > p) picked = null;
    }
    if (!picked) detail.textContent = 'Tap a hub on the map or in the list to see what it is.';
    paint();
  }
  function pick(n) {
    const it = items.find((i) => i.dataset.hub === n);
    if (!it) return;
    if (picked === n) { picked = null; setPhase(phase); return; }
    const need = Number(it.dataset.phase);
    if (need > phase) setPhase(need);
    picked = n;
    detail.textContent = 'Hub ' + n + ': ' + it.dataset.name + '. ' + it.dataset.type + ' in ' + it.dataset.region +
      ', opens in phase ' + need + ' and serves ' + it.dataset.towns + ' towns.';
    paint();
  }
  tabs.forEach((t) => t.addEventListener('click', () => setPhase(Number(t.dataset.phase))));
  items.forEach((i) => i.addEventListener('click', () => pick(i.dataset.hub)));
  root.querySelectorAll('.hm-hub').forEach((g) => {
    g.addEventListener('click', () => pick(g.dataset.hub));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(g.dataset.hub); } });
  });
  setPhase(3);
}

// ---- Ctrl+K quick jump ------------------------------------------------------------
export function initPalette() {
  const jump = (sel) => () => { const t = document.querySelector(sel); if (t) t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); };
  const jumpCard = (name) => {
    const key = name.split(':')[0].toLowerCase();
    const card = Array.from(document.querySelectorAll('.proj-card')).find((c) => {
      const h = c.querySelector('h3'); return h && h.textContent.toLowerCase().startsWith(key.slice(0, 14));
    });
    if (!card) return jump('#projects')();
    card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    card.classList.add('flash');
    setTimeout(() => card.classList.remove('flash'), 1600);
  };
  const items = [
    ...STOPS.map(([name, hint], i) => ({ label: name, hint: 'Journey · ' + hint, run: () => showJourney(i) })),
    ...[
      ['Amazon Prime Air Drone Hub Network', 'Excel Solver'],
      ['GenAI Hotel Pricing Tool', 'Generative AI'],
      ['City Comparison Dashboard', 'Excel and VBA'],
      ['COVID-19 Case-to-Death Analysis', 'Python'],
      ['Equity Analysis', 'Python and finance'],
      ['Dastgyr Customer Segmentation', 'Python and Power BI'],
      ['Hotel Management System', 'SQL and Power BI']
    ].map(([name, tool]) => ({ label: name, hint: 'Project · ' + tool, run: () => jumpCard(name) })),
    { label: 'About', hint: 'Section', run: jump('#about') },
    { label: 'Toolkit', hint: 'Section · Skills', run: jump('#skills') },
    { label: 'Work', hint: 'Section · Projects', run: jump('#projects') },
    { label: 'Fidelity PPM findings', hint: 'Section · Interactive', run: jump('#ppm') },
    { label: 'Prime Air hub map', hint: 'Section · Interactive map', run: jump('#hubmap') },
    { label: 'Karachi to Amherst globe', hint: 'Section · 3D globe', run: jump('#places') },
    { label: 'Certifications', hint: 'Section', run: jump('#certifications') },
    { label: 'Contact', hint: 'Section', run: jump('#contact') },
    { label: 'Open resume (PDF)', hint: 'Link', run: () => window.open('/resume.pdf', '_blank', 'noopener') },
    { label: 'Copy email', hint: 'asharshamim@umass.edu', run: () => copyText(EMAIL).then((ok) => { if (!ok) window.location.href = 'mailto:' + EMAIL; }) },
    { label: 'LinkedIn', hint: 'Link', run: () => window.open('https://www.linkedin.com/in/asharshamim019/', '_blank', 'noopener') },
    { label: 'GitHub', hint: 'Link', run: () => window.open('https://github.com/ASH0019', '_blank', 'noopener') },
    { label: "Ask Ashar's AI", hint: 'Chat', run: () => { const b = document.getElementById('ai-chat-btn'); if (b) b.click(); } }
  ];

  const wrap = document.createElement('div');
  wrap.className = 'cmdk';
  wrap.hidden = true;
  wrap.innerHTML =
    '<div class="cmdk-box" role="dialog" aria-modal="true" aria-label="Quick jump">' +
    '<input class="cmdk-input" type="text" placeholder="Jump to a stop, section or link..." aria-label="Search" autocomplete="off" spellcheck="false">' +
    '<ul class="cmdk-list" role="listbox"></ul>' +
    '<div class="cmdk-foot"><span>Up and down to move</span><span>Enter to go</span><span>Esc to close</span></div></div>';
  document.body.appendChild(wrap);
  const input = wrap.querySelector('.cmdk-input'), list = wrap.querySelector('.cmdk-list');
  let shown = [], idx = 0, lastFocus = null;

  function render() {
    const q = input.value.trim().toLowerCase();
    shown = items.filter((it) => !q || (it.label + ' ' + it.hint).toLowerCase().includes(q));
    idx = Math.min(idx, Math.max(shown.length - 1, 0));
    list.innerHTML = '';
    if (!shown.length) {
      const li = document.createElement('li'); li.className = 'cmdk-empty'; li.textContent = 'Nothing matches that.'; list.appendChild(li); return;
    }
    shown.forEach((it, n) => {
      const li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.className = 'cmdk-item' + (n === idx ? ' is-on' : '');
      const a = document.createElement('strong'); a.textContent = it.label;
      const b = document.createElement('span'); b.textContent = it.hint;
      li.append(a, b);
      li.addEventListener('mousemove', () => { if (idx !== n) { idx = n; mark(); } });
      li.addEventListener('click', () => choose(n));
      list.appendChild(li);
    });
  }
  function mark() {
    Array.from(list.children).forEach((li, n) => li.classList.toggle('is-on', n === idx));
    const on = list.children[idx]; if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
  }
  function open() {
    lastFocus = document.activeElement; input.value = ''; idx = 0; render();
    wrap.hidden = false; document.body.classList.add('cmdk-open'); input.focus();
  }
  function close() {
    if (wrap.hidden) return;
    wrap.hidden = true; document.body.classList.remove('cmdk-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function choose(n) { const it = shown[n]; if (!it) return; close(); setTimeout(it.run, 30); }

  input.addEventListener('input', () => { idx = 0; render(); });
  wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) close(); });
  wrap.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (shown.length) { idx = (idx + 1) % shown.length; mark(); } }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (shown.length) { idx = (idx - 1 + shown.length) % shown.length; mark(); } }
    else if (e.key === 'Enter') { e.preventDefault(); choose(idx); }
    else if (e.key === 'Tab') { e.preventDefault(); }
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); wrap.hidden ? open() : close(); }
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) document.querySelectorAll('[data-kbd]').forEach((k) => { k.textContent = '\u2318 K'; });
  document.querySelectorAll('[data-open-palette]').forEach((b) => b.addEventListener('click', open));
}
