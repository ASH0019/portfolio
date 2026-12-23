// ===== 3D globe: Karachi to Amherst =====
// Loaded lazily (see main.js). Returns null if WebGL is not available.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, SphereGeometry, RingGeometry, TubeGeometry,
  ShaderMaterial, MeshBasicMaterial, BufferGeometry, Float32BufferAttribute, Points, PointsMaterial,
  CanvasTexture, LineSegments, LineBasicMaterial, CatmullRomCurve3, AdditiveBlending, BackSide, DoubleSide, Vector3
} from 'three';
import LAND from './globe-data.js';

const D = Math.PI / 180;
const PLACES = {
  karachi: { lat: 24.86, lon: 67.01, label: 'Karachi' },
  amherst: { lat: 42.37, lon: -72.52, label: 'Amherst' }
};

const ll2v = (lat, lon, r = 1) =>
  new Vector3(r * Math.cos(lat * D) * Math.sin(lon * D), r * Math.sin(lat * D), r * Math.cos(lat * D) * Math.cos(lon * D));

const wrap180 = (a) => ((a + 540) % 360) - 180;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.95)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.beginPath(); g.arc(32, 32, 30, 0, Math.PI * 2); g.fill();
  return new CanvasTexture(c);
}

export function initGlobe(el) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    if (!renderer.getContext()) return null;
  } catch (e) {
    return null;
  }

  const small = window.innerWidth < 700;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  el.prepend(canvas);

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 50);
  const globe = new Group();
  scene.add(globe);

  // Body of the planet, with a soft blue rim
  globe.add(new Mesh(
    new SphereGeometry(1, 64, 48),
    new ShaderMaterial({
      vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vN; void main(){ float r = pow(1.0 - abs(dot(vN, vec3(0.0,0.0,1.0))), 2.4); vec3 c = mix(vec3(0.035,0.06,0.125), vec3(0.14,0.26,0.52), r); gl_FragColor = vec4(c, 1.0); }'
    })
  ));

  // Atmosphere glow (not rotated with the globe)
  scene.add(new Mesh(
    new SphereGeometry(1.13, 48, 32),
    new ShaderMaterial({
      vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vN; void main(){ float i = pow(max(0.74 - dot(vN, vec3(0.0,0.0,1.0)), 0.0), 2.6); gl_FragColor = vec4(0.30,0.48,0.95,1.0) * i * 0.5; }',
      blending: AdditiveBlending, side: BackSide, transparent: true, depthWrite: false
    })
  ));

  // Graticule
  const gp = [];
  for (let lon = -180; lon < 180; lon += 30) {
    for (let lat = -80; lat < 80; lat += 10) {
      const a = ll2v(lat, lon, 1.001), b = ll2v(lat + 10, lon, 1.001);
      gp.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  for (const lat of [-60, -30, 0, 30, 60]) {
    for (let lon = -180; lon < 180; lon += 10) {
      const a = ll2v(lat, lon, 1.001), b = ll2v(lat, lon + 10, 1.001);
      gp.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const gg = new BufferGeometry();
  gg.setAttribute('position', new Float32BufferAttribute(gp, 3));
  globe.add(new LineSegments(gg, new LineBasicMaterial({ color: 0x2b4272, transparent: true, opacity: 0.32 })));

  // Land as dots
  const lp = [], lc = [];
  for (let i = 0; i < LAND.length; i += 2) {
    const v = ll2v(LAND[i] / 10, LAND[i + 1] / 10, 1.004);
    lp.push(v.x, v.y, v.z);
    const bright = (i * 2654435761 % 7) === 0;
    lc.push(bright ? 0.72 : 0.49, bright ? 0.8 : 0.6, bright ? 0.96 : 0.86);
  }
  const lg = new BufferGeometry();
  lg.setAttribute('position', new Float32BufferAttribute(lp, 3));
  lg.setAttribute('color', new Float32BufferAttribute(lc, 3));
  globe.add(new Points(lg, new PointsMaterial({
    size: small ? 0.05 : 0.042, map: dotTexture(), vertexColors: true, transparent: true,
    alphaTest: 0.25, depthWrite: false, sizeAttenuation: true
  })));

  // Markers with pulse rings
  const markers = {};
  for (const [id, p] of Object.entries(PLACES)) {
    const pos = ll2v(p.lat, p.lon, 1.006);
    const dot = new Mesh(new SphereGeometry(0.02, 20, 16), new MeshBasicMaterial({ color: 0xf2a93b }));
    dot.position.copy(pos);
    const ring = new Mesh(new RingGeometry(0.028, 0.036, 48),
      new MeshBasicMaterial({ color: 0xf2a93b, transparent: true, opacity: 0.8, side: DoubleSide, depthWrite: false }));
    ring.position.copy(pos);
    ring.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), pos.clone().normalize());
    globe.add(dot, ring);
    markers[id] = { pos, dot, ring };
  }

  // Arc from Karachi to Amherst
  const a = ll2v(PLACES.karachi.lat, PLACES.karachi.lon), b = ll2v(PLACES.amherst.lat, PLACES.amherst.lon);
  const om = Math.acos(clamp(a.dot(b), -1, 1)), so = Math.sin(om);
  const pts = [];
  for (let i = 0; i <= 80; i++) {
    const t = i / 80;
    const v = a.clone().multiplyScalar(Math.sin((1 - t) * om) / so).add(b.clone().multiplyScalar(Math.sin(t * om) / so)).normalize();
    pts.push(v.multiplyScalar(1.008 + 0.2 * Math.sin(Math.PI * t)));
  }
  const curve = new CatmullRomCurve3(pts);
  globe.add(new Mesh(new TubeGeometry(curve, 120, 0.0042, 6, false),
    new MeshBasicMaterial({ color: 0xe8a23a, transparent: true, opacity: 0.85 })));

  const trailN = 9, trail = [];
  const head = new Mesh(new SphereGeometry(0.015, 16, 12), new MeshBasicMaterial({ color: 0xfff0c8 }));
  const halo = new Mesh(new SphereGeometry(0.034, 16, 12),
    new MeshBasicMaterial({ color: 0xf2a93b, transparent: true, opacity: 0.28, blending: AdditiveBlending, depthWrite: false }));
  globe.add(head, halo);
  for (let i = 0; i < trailN; i++) {
    const m = new Mesh(new SphereGeometry(0.011 * (1 - i / (trailN + 2)), 10, 8),
      new MeshBasicMaterial({ color: 0xf2a93b, transparent: true, opacity: 0.55 * (1 - i / trailN), depthWrite: false }));
    globe.add(m); trail.push(m);
  }

  // Clickable pins (real buttons, so they work with keyboard and screen readers)
  const pins = {};
  for (const [id, p] of Object.entries(PLACES)) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'gl-pin';
    btn.dataset.place = id;
    btn.textContent = p.label;
    btn.setAttribute('aria-label', 'Show what I did in ' + p.label);
    btn.addEventListener('click', () => api.select(id, true));
    el.appendChild(btn);
    pins[id] = btn;
  }

  // View state: lat/lon is the point facing the camera
  const start = { lat: 33, lon: -2.5 };
  let lat = start.lat, lon = reduce ? start.lon : start.lon + 110, tLat = start.lat, tLon = start.lon;
  let autoSpin = !reduce, lastTouch = 0, drag = null, nx = 0, ny = 0, selected = null;

  function size() {
    const w = Math.max(el.clientWidth, 1), h = Math.max(el.clientHeight, 1);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = 1.24 / (Math.tan(camera.fov * D / 2) * Math.min(1, camera.aspect));
    camera.updateProjectionMatrix();
  }
  size();
  const ro = new ResizeObserver(size);
  ro.observe(el);

  canvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, lat: tLat, lon: tLon };
    autoSpin = false; lastTouch = performance.now();
    el.classList.add('is-drag', 'is-used');
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  canvas.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    if (!drag) return;
    tLon = drag.lon - (e.clientX - drag.x) * 0.32;
    tLat = clamp(drag.lat + (e.clientY - drag.y) * 0.24, -65, 65);
    lastTouch = performance.now();
  });
  const end = () => { drag = null; el.classList.remove('is-drag'); lastTouch = performance.now(); };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => { nx = 0; ny = 0; });
  el.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
    if (!k || e.target.closest('.gl-pin')) return;
    e.preventDefault(); autoSpin = false; lastTouch = performance.now();
    tLon += k[0]; tLat = clamp(tLat + k[1], -65, 65);
  });

  // Frame loop
  let running = false, raf = 0, prev = 0, t0 = performance.now();
  const world = new Vector3();

  function frame(now) {
    raf = 0;
    if (!running) return;
    const dt = Math.min((now - prev) / 1000 || 0.016, 0.05); prev = now;
    const time = (now - t0) / 1000;

    if (!drag && !reduce) {
      if (!autoSpin && now - lastTouch > 12000 && !selected) autoSpin = true;
      if (autoSpin) tLon += 7 * dt;
    }
    const k = 1 - Math.exp(-dt * (drag ? 18 : 3.2));
    lon += wrap180(tLon - lon) * k;
    lat += (tLat - lat) * k;
    globe.rotation.set(lat * D, -lon * D, 0, 'XYZ');

    // gentle camera parallax
    camera.position.x += (nx * 0.16 - camera.position.x) * 0.06;
    camera.position.y += (-ny * 0.1 - camera.position.y) * 0.06;
    camera.lookAt(0, 0, 0);

    // pulse rings
    Object.values(markers).forEach((m, i) => {
      const p = reduce ? 0.3 : ((time * 0.7 + i * 0.5) % 1);
      m.ring.scale.setScalar(1 + p * 2.6);
      m.ring.material.opacity = 0.8 * (1 - p);
    });

    // traveller along the arc
    const cyc = reduce ? 0.5 : ((time / 4.2) % 1.25);
    const u = Math.min(cyc, 1), e = u * u * (3 - 2 * u);
    const show = cyc <= 1.0 || reduce;
    head.visible = halo.visible = show;
    head.position.copy(curve.getPoint(e)); halo.position.copy(head.position);
    trail.forEach((m, i) => {
      m.visible = show;
      m.position.copy(curve.getPoint(Math.max(0, e - (i + 1) * 0.014)));
    });

    renderer.render(scene, camera);

    // labels follow their markers
    const w = el.clientWidth, h = el.clientHeight;
    for (const id of Object.keys(PLACES)) {
      world.copy(markers[id].pos).applyMatrix4(globe.matrixWorld);
      const facing = world.z > 1 / camera.position.z + 0.03;
      world.project(camera);
      const px = (world.x * 0.5 + 0.5) * w, py = (-world.y * 0.5 + 0.5) * h;
      const pin = pins[id];
      pin.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px) translate(-50%,-165%)';
      pin.style.opacity = facing ? '1' : '0';
      pin.style.pointerEvents = facing ? 'auto' : 'none';
      pin.tabIndex = facing ? 0 : -1;
    }
    raf = requestAnimationFrame(frame);
  }

  function run() { if (running) return; running = true; prev = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }

  const io = new IntersectionObserver((ents) => { ents[0].isIntersecting && !document.hidden ? run() : stop(); }, { threshold: 0.05 });
  io.observe(el);
  document.addEventListener('visibilitychange', () => { document.hidden ? stop() : (el.getBoundingClientRect().bottom > 0 && run()); });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); stop(); el.dispatchEvent(new CustomEvent('globe:lost')); });

  const api = {
    select(id, fromGlobe) {
      const p = PLACES[id]; if (!p) return;
      selected = id; autoSpin = false; lastTouch = performance.now();
      tLon = p.lon; tLat = clamp(p.lat * 0.85, -65, 65);
      Object.entries(pins).forEach(([k, b]) => b.classList.toggle('is-active', k === id));
      el.classList.add('is-used');
      if (fromGlobe) el.dispatchEvent(new CustomEvent('globe:select', { detail: { id } }));
    },
    destroy() { stop(); ro.disconnect(); io.disconnect(); renderer.dispose(); }
  };
  el.classList.add('is-ready');
  return api;
}
