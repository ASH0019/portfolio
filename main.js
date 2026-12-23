import './style.css';
import './particles.js';
import './chat.js';
import { initPointerFx, countUpIn, initProjectStats, initRotator, initPlaces, initHubMap, initPPM, initPalette, initCopy, initMagnetic, initStopLinks } from './fx.js';

// ===== Scroll-reveal =====
const revealEls = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('in-view');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0, rootMargin: '0px 0px -60px 0px' });
revealEls.forEach((el) => revealObserver.observe(el));

setTimeout(() => {
  revealEls.forEach((el) => el.classList.add('in-view'));
}, 2000);

// ===== Nav active-section highlight =====
const navLinks = document.querySelectorAll('nav a[href^="#"]');
const sections = Array.from(navLinks)
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter(Boolean);

const navObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    const id = '#' + entry.target.id;
    const link = document.querySelector(`nav a[href="${id}"]`);
    if (!link) return;
    if (entry.isIntersecting) {
      navLinks.forEach((l) => l.classList.remove('active'));
      link.classList.add('active');
    }
  });
}, { rootMargin: '-40% 0px -50% 0px', threshold: 0 });
sections.forEach((sec) => navObserver.observe(sec));

// ===== Journey slideshow =====
(() => {
  const root = document.querySelector('[data-journey]');
  if (!root) return;
  const tabs = Array.from(root.querySelectorAll('.jr-tab'));
  const panels = Array.from(root.querySelectorAll('.jr-panel'));
  const holder = root.querySelector('.jr-panels');
  const count = root.querySelector('.jr-count');
  const prev = root.querySelector('[data-dir="-1"]');
  const next = root.querySelector('[data-dir="1"]');
  let current = 0, ready = false;

  const fitHeight = () => { holder.style.height = panels[current].offsetHeight + 'px'; };

  function show(i, focusTab) {
    i = Math.max(0, Math.min(panels.length - 1, i));
    current = i;
    tabs.forEach((t, n) => {
      const on = n === i;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    panels.forEach((p, n) => {
      p.classList.toggle('is-active', n === i);
      p.classList.toggle('is-before', n < i);
    });
    count.textContent = (i + 1) + ' / ' + panels.length;
    prev.disabled = i === 0;
    next.disabled = i === panels.length - 1;
    fitHeight();
    if (ready) countUpIn(panels[i]);
    const t = tabs[i];
    if (root.querySelector('.jr-rail').scrollWidth > root.querySelector('.jr-rail').clientWidth) {
      const rail = root.querySelector('.jr-rail');
      rail.scrollTo({ left: t.offsetLeft - 12, behavior: 'smooth' });
    }
    if (focusTab) t.focus();
  }

  tabs.forEach((t, n) => t.addEventListener('click', () => show(n)));
  prev.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));

  root.addEventListener('keydown', (e) => {
    if (e.target.closest('a')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); show(current + 1, e.target.classList.contains('jr-tab')); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); show(current - 1, e.target.classList.contains('jr-tab')); }
  });

  // swipe on touch screens
  let x0 = null, y0 = null;
  root.querySelector('.jr-stage').addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  root.querySelector('.jr-stage').addEventListener('touchend', (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = y0 = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1));
  }, { passive: true });

  if ('ResizeObserver' in window) new ResizeObserver(fitHeight).observe(panels[0].parentElement);
  panels.forEach((p) => { if ('ResizeObserver' in window) new ResizeObserver(() => { if (p === panels[current]) fitHeight(); }).observe(p); });
  window.addEventListener('resize', fitHeight);
  window.addEventListener('load', fitHeight);
  window.addEventListener('journey:show', (e) => {
    show(e.detail.index);
    const sec = document.getElementById('journey');
    if (sec) sec.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en], o) => { if (en.isIntersecting) { countUpIn(panels[current]); o.disconnect(); } }, { threshold: 0.35 }).observe(root);
  }

  show(0);
  ready = true;
})();

initPointerFx();
initProjectStats();
initRotator();
initPlaces();
initHubMap();
initPPM();
initCopy();
initMagnetic();
initStopLinks();
initPalette();

// ===== Skill filter =====
const filterTags = document.querySelectorAll('.tag[data-filter]');
const projectCards = document.querySelectorAll('.proj-card');
const filterNote = document.querySelector('[data-filter-note]');

function clearFilter() {
  filterTags.forEach((t) => t.classList.remove('active'));
  projectCards.forEach((card) => card.classList.remove('filtered-out'));
  if (filterNote) filterNote.hidden = true;
}

filterTags.forEach((tag) => {
  tag.addEventListener('click', () => {
    const isActive = tag.classList.contains('active');
    if (isActive) { clearFilter(); return; }
    filterTags.forEach((t) => t.classList.remove('active'));
    tag.classList.add('active');
    const filterWords = tag.getAttribute('data-filter').split(' ');
    projectCards.forEach((card) => {
      const tools = (card.getAttribute('data-tools') || '').split(' ');
      card.classList.toggle('filtered-out', !filterWords.some((w) => tools.includes(w)));
    });
    if (filterNote) {
      filterNote.hidden = false;
      filterNote.querySelector('[data-filter-name]').textContent = tag.textContent.replace(/\s*\(.*$/, '');
    }
    document.getElementById('projects').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
});
const clearBtn = document.querySelector('[data-filter-clear]');
if (clearBtn) clearBtn.addEventListener('click', clearFilter);

// ===== Project card click =====
projectCards.forEach((card) => {
  card.addEventListener('click', (e) => {
    if (e.target.classList.contains('proj-link')) return;
    const link = card.querySelector('.proj-link');
    if (!link) return;
    if (link.getAttribute('href').startsWith('#')) {
      const t = document.querySelector(link.getAttribute('href'));
      if (t) t.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    window.open(link.href, '_blank', 'noopener');
  });
});

// ===== Scroll progress bar =====
const progressBar = document.getElementById('scroll-progress');
window.addEventListener('scroll', () => {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  progressBar.style.width = pct + '%';
}, { passive: true });
