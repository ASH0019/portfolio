// ===== FULL PAGE PARTICLE BACKGROUND =====
function initParticles() {
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;opacity:0.5;';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  let W, H, particles;

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }

  function randomBetween(a, b) { return a + Math.random() * (b - a); }

  function createParticles() {
    const count = Math.floor((W * H) / 8000);
    particles = Array.from({ length: count }, () => ({
      x: randomBetween(0, W),
      y: randomBetween(0, H),
      r: randomBetween(0.8, 2.2),
      vx: randomBetween(-0.1, 0.1),
      vy: randomBetween(-0.2, -0.04),
      alpha: randomBetween(0.15, 0.6),
      color: Math.random() > 0.3 ? 'rgba(150,170,220,0.8)' : 'rgba(44,74,124,0.9)'
    }));
  }

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastY = window.scrollY;

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const dy = calm ? 0 : Math.max(-60, Math.min(60, window.scrollY - lastY));
    lastY = window.scrollY;
    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.fill();
      p.x += p.vx;
      p.y += p.vy - dy * (0.1 + p.r * 0.12);
      if (p.y < -5) { p.y = H + 5; p.x = randomBetween(0, W); }
      if (p.y > H + 5) { p.y = -5; p.x = randomBetween(0, W); }
      if (p.x < -5) p.x = W + 5;
      if (p.x > W + 5) p.x = -5;
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(draw);
  }

  resize();
  createParticles();
  draw();

  window.addEventListener('resize', () => { resize(); createParticles(); });
}

initParticles();
