/* Seizure Watch - 3D Map.
   Source for docs/assets/command3d.js (build: see tools/command3d/README.md).
   The dashboard hands over a "bridge" (window.SWBridge) and fires "sw:view" whenever its filters change.
   Headlines come from news sites, so every string put into HTML goes through esc(). */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { feature, mesh as topoMesh } from 'topojson-client';

const CSS = `
#sw3d{position:relative;height:min(78vh,780px);min-height:540px;border-radius:14px;overflow:hidden;margin-bottom:12px;background:radial-gradient(ellipse at 50% 45%,#0d1d3d 0,#050a18 70%);color:#e6eeff;font:13px/1.4 -apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;-webkit-user-select:none;user-select:none}
#sw3d.full{position:fixed;inset:0;height:100%;z-index:45;border-radius:0;margin:0}
#sw3d canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}
#sw3d button,#sw3d input{font:inherit;color:inherit}
#sw3d .b{background:rgba(20,40,80,.75);border:1px solid #2c4676;border-radius:999px;padding:6px 12px;cursor:pointer;white-space:nowrap}
#sw3d .b.on{background:#2f6fe0;border-color:#8ab4ff}
#sw3d .g{background:rgba(8,16,34,.72);border:1px solid #223a66;border-radius:12px;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.s3top{position:absolute;left:10px;right:10px;top:10px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;pointer-events:none;z-index:3}
.s3top>*{pointer-events:auto}
.s3title{font-weight:700;font-size:15px;margin-right:6px}
.s3title small{display:block;font-weight:400;font-size:11px;color:#8fa6cf}
.s3sp{flex:1}
.s3stats{position:absolute;left:10px;top:62px;display:flex;flex-direction:column;gap:6px;z-index:2;pointer-events:none}
.s3stat{padding:6px 12px;min-width:112px}
.s3stat span{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:#8fa6cf}
.s3stat b{font-size:20px;font-variant-numeric:tabular-nums}
.s3leg{position:absolute;left:10px;right:10px;bottom:62px;display:flex;gap:5px;overflow-x:auto;z-index:2;padding-bottom:2px}
#sw3d .s3leg .b{font-size:11.5px;padding:4px 10px;display:flex;gap:6px;align-items:center}
.s3leg i{width:9px;height:9px;border-radius:50%;display:inline-block}
.s3time{position:absolute;left:10px;right:10px;bottom:10px;display:flex;gap:8px;align-items:center;padding:6px 10px;z-index:2}
.s3time input[type=range]{flex:1;min-width:60px;accent-color:#5d9bff}
.s3time output{min-width:118px;text-align:right;font-variant-numeric:tabular-nums;font-size:12px}
.s3side{position:absolute;right:10px;top:62px;bottom:104px;width:310px;max-width:calc(100% - 20px);padding:12px;overflow:auto;z-index:4;-webkit-overflow-scrolling:touch}
.s3side[hidden]{display:none}
.s3side h3{margin:0 30px 6px 0;font-size:17px;color:#fff}
.s3side h4{margin:12px 0 5px;font-size:10.5px;text-transform:uppercase;letter-spacing:.6px;color:#8fa6cf}
.s3x{position:absolute;right:8px;top:8px;width:28px;height:28px;padding:0!important}
.s3nums{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.s3nums div{background:#0f2044;border-radius:8px;padding:5px 8px;font-size:10px;color:#8fa6cf}
.s3nums b{display:block;font-size:17px;color:#fff}
.s3bar{display:grid;grid-template-columns:110px 1fr 34px;gap:6px;align-items:center;font-size:11.5px;margin:3px 0}
.s3bar span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.s3bar i{height:7px;border-radius:4px;background:#14264d;overflow:hidden}.s3bar u{display:block;height:100%;border-radius:4px}
#sw3d .s3ev{display:flex;gap:8px;width:100%;text-align:left;background:none;border:0;border-top:1px solid #1d325c;padding:7px 0;cursor:pointer}
.s3ev em{font-style:normal;font-weight:700;font-size:11px;border-radius:6px;padding:1px 6px;height:19px;color:#fff;background:#2e8b57}
.s3ev em.High{background:#d6453a}.s3ev em.Medium{background:#d68a10}
.s3ev small{display:block;color:#8fa6cf}
#sw3d .s3act{margin-top:10px;width:100%;background:#2f6fe0;border-color:#8ab4ff}
.s3lab{position:absolute;left:0;top:0;pointer-events:none;font-size:11px;font-weight:700;text-shadow:0 0 4px #000,0 0 4px #000;white-space:nowrap;z-index:1}
.s3lab small{font-weight:400;color:#9fc0ff;margin-left:4px}
.s3tip{position:absolute;left:0;top:0;pointer-events:none;padding:6px 10px;max-width:250px;z-index:6;opacity:0}
.s3tip b{display:block}
.s3news{position:absolute;left:50%;transform:translateX(-50%);bottom:100px;width:min(520px,calc(100% - 20px));padding:8px 12px;text-align:center;z-index:3;font-size:12.5px}
.s3news[hidden]{display:none}
.s3news small{display:block;color:#8fa6cf}
.s3jump{position:sticky;top:0;z-index:30;display:flex;gap:6px;overflow-x:auto;padding:8px 0;margin-bottom:6px;background:linear-gradient(#f5f7fa 75%,rgba(245,247,250,0))}
.s3jump button{flex:0 0 auto;border:1px solid #c9d6e8;background:#fff;color:#12355b;border-radius:999px;padding:6px 13px;font:600 12.5px -apple-system,Segoe UI,Roboto,sans-serif;cursor:pointer}
.s3jump button:first-child{background:#12355b;color:#fff;border-color:#12355b}
@media(max-width:700px){#sw3d{height:80vh}.s3stats{flex-direction:row;overflow-x:auto;right:10px;top:98px}.s3top [data-a=zin],.s3top [data-a=zout],.s3top .s3sp{display:none}#sw3d .s3top .b{padding:5px 10px}.s3title{width:100%}.s3stat{min-width:84px}.s3stat b{font-size:15px}.s3side{top:auto;height:55%;bottom:60px;left:10px;width:auto}.s3title small{display:none}}
@media print{#sw3d,.s3jump{display:none}}
`;

const R = 100;                                   // globe radius
const PALETTE = { 'Cocaine': '#3ea6ff', 'Cannabis': '#4ee07a', 'Heroin/Opium': '#e0955f', 'Methamphetamine': '#ffab2e', 'NSA': '#c58bff',
  'Cigarettes': '#b8c4d6', 'Unspecified': '#e8e66a' };
const EXTRA = ['#2ee6d6', '#ff6bb0', '#ff6262', '#d9c07a', '#8fa8ff', '#a6f04e', '#ff8f6b', '#6be0ff'];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = n => Math.round(n).toLocaleString('en-GB');
const kgf = k => k >= 1000 ? (k / 1000).toFixed(1) + ' t' : Math.round(k) + ' kg';
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dLabel = s => (+s.slice(8, 10)) + ' ' + MON[+s.slice(5, 7) - 1] + ' ' + s.slice(0, 4);
const dayNum = s => Math.round(Date.parse(s + 'T00:00:00Z') / 864e5);
const dayStr = n => new Date(n * 864e5).toISOString().slice(0, 10);

function boot(B) {
  const host = document.getElementById('sw3d');
  if (!host) return;
  const style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { host.style.display = 'none'; return; }   // no WebGL: the rest of the dashboard is untouched
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 1);          // bloom needs a black clear; the navy comes from scene.background

  host.innerHTML = `
  <div class="s3top">
    <div class="s3title">3D Map<small>Follows your filters · drag, pinch, tap a country</small></div>
    <span class="s3sp"></span>
    <button class="b" data-a="tour">▶ Tour</button><button class="b on" data-a="spin">Spin</button>
    <button class="b" data-a="zin" aria-label="Zoom in">＋</button><button class="b" data-a="zout" aria-label="Zoom out">－</button>
    <button class="b" data-a="full" aria-label="Full screen">⛶</button>
  </div>
  <div class="s3stats"></div><div class="s3labs"></div>
  <div class="s3leg"></div>
  <div class="s3news g" hidden></div>
  <div class="s3time g"><button class="b" data-a="play">▶ Replay</button><input type="range" min="0" max="1000" value="1000" aria-label="Time"><output></output></div>
  <div class="s3side g" hidden></div><div class="s3tip g"></div>`;
  host.prepend(renderer.domElement);
  const q = s => host.querySelector(s);
  const statsEl = q('.s3stats'), labsEl = q('.s3labs'), legEl = q('.s3leg'), sideEl = q('.s3side'), tipEl = q('.s3tip'),
    newsEl = q('.s3news'), slider = q('input[type=range]'), outEl = q('output');

  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x040916);
  const camera = new THREE.PerspectiveCamera(40, 1, 1, 4000);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.48, 0.4, 0.66);
  composer.addPass(bloom); composer.addPass(new OutputPass());

  scene.add(new THREE.AmbientLight(0xbfd0ff, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(200, 220, 260); scene.add(sun);

  // ---------- stars
  {
    const n = 1600, p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(900 + Math.random() * 700); p.set([v.x, v.y, v.z], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x8fb4ff, size: 1.8, sizeAttenuation: true, transparent: true, opacity: .7 })));
  }
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();

  // ---------- globe
  const globe = new THREE.Group(); scene.add(globe);
  const ll = (lat, lon, r = R) => { const a = lat * Math.PI / 180, o = lon * Math.PI / 180; return new THREE.Vector3(r * Math.cos(a) * Math.sin(o), r * Math.sin(a), r * Math.cos(a) * Math.cos(o)); };
  const texCanvas = document.createElement('canvas'); texCanvas.width = 2048; texCanvas.height = 1024;
  const tex = new THREE.CanvasTexture(texCanvas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const geom = new THREE.SphereGeometry(R, 96, 64); geom.rotateY(-Math.PI / 2);     // texture centre = longitude 0 = +Z
  const sphere = new THREE.Mesh(geom, new THREE.MeshBasicMaterial({ map: tex })); globe.add(sphere);
  globe.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.13, 64, 48), new THREE.ShaderMaterial({
    transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: 'varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 m=modelViewMatrix*vec4(position,1.);v=-m.xyz;gl_Position=projectionMatrix*m;}',
    fragmentShader: 'varying vec3 n;varying vec3 v;void main(){float f=max(0.,dot(normalize(v),-normalize(n)));gl_FragColor=vec4(.2,.5,1.,pow(f,2.2)*1.5);}'
  })));

  let countries = [];                            // [{name, polys}]
  function paintMap(heat) {
    const x = texCanvas.getContext('2d'), W = 2048, H = 1024;
    x.fillStyle = '#071633'; x.fillRect(0, 0, W, H);
    x.strokeStyle = 'rgba(90,140,230,.13)'; x.lineWidth = 1;
    for (let lon = 0; lon <= 360; lon += 20) { x.beginPath(); x.moveTo(lon / 360 * W, 0); x.lineTo(lon / 360 * W, H); x.stroke(); }
    for (let lat = 0; lat <= 180; lat += 20) { x.beginPath(); x.moveTo(0, lat / 180 * H); x.lineTo(W, lat / 180 * H); x.stroke(); }
    const max = Math.max(1, ...Object.values(heat));
    countries.forEach(c => {
      const h = heat[c.name] ? Math.log1p(heat[c.name]) / Math.log1p(max) : 0;
      x.beginPath();
      c.polys.forEach(poly => poly.forEach(ring => {
        let prev = null, off = 0;
        ring.forEach(([lon, lat], i) => {          // unwrap rings that cross the date line
          if (prev != null) { if (lon - prev > 180) off -= 360; else if (prev - lon > 180) off += 360; }
          prev = lon; const px = (lon + off + 180) / 360 * W, py = (90 - lat) / 180 * H; i ? x.lineTo(px, py) : x.moveTo(px, py);
        });
        x.closePath();
      }));
      x.fillStyle = h ? `rgb(${Math.round(22 + 90 * h * h)},${Math.round(52 + 58 * h)},${Math.round(100 + 90 * h)})` : '#132a52';
      x.fill(); x.strokeStyle = 'rgba(125,175,255,.55)'; x.lineWidth = 1.1; x.stroke();
    });
    tex.needsUpdate = true;
  }
  function countryAt(lat, lon) {
    for (const c of countries) for (const poly of c.polys) {
      let inside = false;
      for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i], [xj, yj] = ring[j];
        if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) return c.name;
    }
    let best = null, bd = 4;                       // small islands and city states: nearest centre with data
    for (const [n, p] of Object.entries(B.GEO.c)) if (S.byCountry.has(n)) { const d = Math.hypot(p[0] - lat, p[1] - lon); if (d < bd) { bd = d; best = n; } }
    return best;
  }

  const dyn = new THREE.Group(); globe.add(dyn);       // pillars, arcs, comets
  const sky = new THREE.Group(); scene.add(sky);
  const net = new THREE.Group(); scene.add(net);

  // ---------- state
  const S = { mode: 'globe', all: [], shown: [], byCountry: new Map(), t: 1000, d0: 0, d1: 1, playing: false, spin: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    sel: null, tour: null, colors: new Map(), comets: [], pulses: [], picks: [], labels: [] };
  const cam = { th: 0, ph: 1.25, r: 330, tth: .25, tph: 1.12, tr: 330, tgt: new THREE.Vector3(), ttgt: new THREE.Vector3() };

  const colorOf = d => {
    if (PALETTE[d]) return PALETTE[d];
    if (!S.colors.has(d)) S.colors.set(d, EXTRA[S.colors.size % EXTRA.length]);
    return S.colors.get(d);
  };
  const stopsOf = e => {
    const a = [e.origin, ...String(e.transit || '').split(';').map(s => s.trim()), e.country, e.dest].filter(n => n && B.GEO.c[n]);
    return a.filter((n, i) => n !== a[i - 1]);
  };
  const count = (arr, f) => { const m = new Map(); arr.forEach(x => { const k = f(x); if (k) m.set(k, (m.get(k) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1]); };
  function aggregate(list) {
    const by = new Map(), edges = new Map();
    list.forEach(e => {
      const c = e.country;
      if (c && B.GEO.c[c]) {
        let o = by.get(c); if (!o) by.set(c, o = { name: c, n: 0, high: 0, kg: 0, drugs: new Map() });
        o.n++; if (e.band === 'High') o.high++; o.kg += e.kg || 0; o.drugs.set(e.drug, (o.drugs.get(e.drug) || 0) + 1);
      }
      const s = stopsOf(e);
      for (let i = 1; i < s.length; i++) {
        const k = s[i - 1] + '>' + s[i]; let o = edges.get(k); if (!o) edges.set(k, o = { a: s[i - 1], b: s[i], n: 0, drugs: new Map(), ev: [] });
        o.n++; o.drugs.set(e.drug, (o.drugs.get(e.drug) || 0) + 1); o.ev.push(e);
      }
    });
    return { by, edges: [...edges.values()].sort((a, b) => b.n - a.n) };
  }
  const topKey = m => [...m].sort((a, b) => b[1] - a[1])[0]?.[0];

  const disposeAll = g => { g.traverse(o => { o.geometry?.dispose(); if (o.material) { [].concat(o.material).forEach(m => { if (m.map && m.map !== glowTex) m.map.dispose(); m.dispose(); }); } }); g.clear(); };
  const sprite = (color, size, opacity = 1) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s; };
  const addComet = (curve, color, size, parent, speed) => { const dots = [0, 1, 2, 3, 4].map(i => { const s = sprite(color, size * (1 - i * .15), 1 - i * .18); parent.add(s); return s; }); S.comets.push({ curve, dots, t: Math.random(), speed }); };
  function addLabel(pos, html, group, onGlobe) { const el = document.createElement('div'); el.className = 's3lab'; el.innerHTML = html; labsEl.appendChild(el); S.labels.push({ el, pos, group, onGlobe }); }

  // ---------- globe layer
  function buildGlobe(ag) {
    const heat = {}; ag.by.forEach(o => heat[o.name] = o.n); paintMap(heat);
    const list = [...ag.by.values()].sort((a, b) => b.n - a.n), max = list[0]?.n || 1;
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, 0, .5);
    list.forEach((o, i) => {
      const p = B.GEO.c[o.name], h = 3 + 34 * Math.sqrt(o.n / max), w = .8 + 1.6 * Math.sqrt(o.n / max), col = colorOf(topKey(o.drugs));
      const m = new THREE.Mesh(box.clone(), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .9 }));
      m.position.copy(ll(p[0], p[1])); m.lookAt(m.position.clone().multiplyScalar(2)); m.scale.set(w, w, h);
      m.userData = { country: o.name, tip: [o.name, `${nf(o.n)} reports · ${nf(o.high)} high risk`, 'Mostly ' + topKey(o.drugs)] };
      dyn.add(m); S.picks.push(m);
      const tip = sprite(col, 2.5 + w * 2, .85); tip.position.copy(ll(p[0], p[1], R + h)); dyn.add(tip);
      if (o.high / o.n > .25 && o.n > 2 && S.pulses.length < 18) {   // red ring where much of it is high risk
        const ring = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 40), new THREE.MeshBasicMaterial({ color: 0xff4d4d, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
        ring.position.copy(ll(p[0], p[1], R + .5)); ring.lookAt(ring.position.clone().multiplyScalar(2)); dyn.add(ring); S.pulses.push({ m: ring, o: Math.random(), s: 4 + w * 3 });
      }
      if (i < 12) addLabel(ll(p[0], p[1], R + h + 3), `${esc(o.name)}<small>${nf(o.n)}</small>`, dyn, true);
    });
    box.dispose();
    const edges = (S.sel ? ag.edges.filter(e => e.a === S.sel || e.b === S.sel) : ag.edges).slice(0, S.sel ? 60 : 70);
    const emax = edges[0]?.n || 1;
    edges.forEach((e, i) => {
      const a = B.GEO.c[e.a], b = B.GEO.c[e.b], va = ll(a[0], a[1], 1), vb = ll(b[0], b[1], 1), ang = va.angleTo(vb);
      if (ang < .01) return;
      const axis = va.clone().cross(vb).normalize(), pts = [];
      for (let k = 0; k <= 48; k++) { const t = k / 48; pts.push(va.clone().applyAxisAngle(axis, ang * t).multiplyScalar(R + .4 + Math.sin(Math.PI * t) * (3 + ang * 17))); }
      const curve = new THREE.CatmullRomCurve3(pts), col = colorOf(topKey(e.drugs)), w = .12 + .55 * Math.sqrt(e.n / emax);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, w, 5), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .42, blending: THREE.AdditiveBlending, depthWrite: false }));
      tube.userData = { edge: e, tip: [`${e.a} → ${e.b}`, `${nf(e.n)} report${e.n > 1 ? 's' : ''}`, 'Mostly ' + topKey(e.drugs)] };
      dyn.add(tube); S.picks.push(tube);
      if (i < 45) addComet(curve, col, 3 + w * 5, dyn, .12 + .16 / (1 + ang));
    });
  }

  // ---------- skyline layer: weeks x items, height = reports
  function textSprite(text, color = '#cfe0ff', h = 5) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = '600 40px system-ui,sans-serif';
    c.width = Math.ceil(x.measureText(text).width) + 16; c.height = 56; x.font = '600 40px system-ui,sans-serif'; x.fillStyle = color; x.textBaseline = 'middle'; x.fillText(text, 8, 28);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(h * c.width / c.height, h, 1); return s;
  }
  function buildSky(list) {
    const items = count(list, e => e.drug).slice(0, 8).map(x => x[0]);
    const weekOf = e => Math.floor((S.d1 - dayNum(e.date)) / 7);
    const nW = Math.min(26, Math.floor((S.d1 - S.d0) / 7) + 1), cells = new Map(); let max = 1;
    list.forEach(e => { const w = weekOf(e), j = items.indexOf(e.drug); if (j < 0 || w >= nW) return; const k = w + ':' + j; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(e); max = Math.max(max, cells.get(k).length); });
    const sx = Math.min(13, 230 / nW), sz = 15, W = nW * sx, D = items.length * sz;
    const grid = new THREE.GridHelper(Math.max(W, D) * 1.3, 26, 0x2c4676, 0x142a52); grid.position.y = -.2; sky.add(grid);
    const box = new THREE.BoxGeometry(1, 1, 1); box.translate(0, .5, 0);
    cells.forEach((ev, k) => {
      const [w, j] = k.split(':').map(Number), col = new THREE.Color(colorOf(items[j])), h = 1.5 + 70 * ev.length / max;
      const m = new THREE.Mesh(box.clone(), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: .22, roughness: .45, metalness: .2 }));
      m.position.set(W / 2 - (w + .5) * sx, 0, -D / 2 + (j + .5) * sz); m.scale.set(sx * .72, .01, sz * .55);
      const from = dayStr(S.d1 - w * 7 - 6), to = dayStr(S.d1 - w * 7), high = ev.filter(e => e.band === 'High').length;
      m.userData = { h, tip: [items[j], `Week to ${dLabel(to)}`, `${nf(ev.length)} reports · ${nf(high)} high risk · tap to list`], cell: { title: items[j], sub: `${dLabel(from)} – ${dLabel(to)}`, ev } };
      sky.add(m); S.picks.push(m);
    });
    box.dispose();
    items.forEach((d, j) => { const s = textSprite(d, colorOf(d), 6); s.center.set(0, .5); s.position.set(W / 2 + 4, 2, -D / 2 + (j + .5) * sz); sky.add(s); });
    for (let w = 0; w < nW; w += Math.max(1, Math.round(nW / 6))) { const s = textSprite(dLabel(dayStr(S.d1 - w * 7)).slice(0, -5), '#8fa6cf', 4.5); s.position.set(W / 2 - (w + .5) * sx, 3, D / 2 + 9); sky.add(s); }
  }

  // ---------- network layer: countries linked by reported routes, 3D force layout
  function buildNet(ag) {
    const edges = ag.edges.slice(0, 120), nodes = new Map();
    edges.forEach(e => [e.a, e.b].forEach(n => { if (!nodes.has(n)) nodes.set(n, { name: n, w: 0, p: null, v: new THREE.Vector3(), nb: new Set() }); }));
    edges.forEach(e => { const a = nodes.get(e.a), b = nodes.get(e.b); a.w += e.n; b.w += e.n; a.nb.add(e.b); b.nb.add(e.a); });
    const N = [...nodes.values()].sort((a, b) => b.w - a.w);
    if (!N.length) { const s = textSprite('No routes (origin and destination) in this view', '#cfe0ff', 8); net.add(s); return; }
    N.forEach((n, i) => { const y = 1 - 2 * (i + .5) / N.length, r = Math.sqrt(1 - y * y), a = i * 2.39996; n.p = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(80); });
    for (let it = 0; it < 220; it++) {
      const k = 1 - it / 220;
      for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) { const d = N[i].p.clone().sub(N[j].p), l = Math.max(d.lengthSq(), 20); d.multiplyScalar(520 / l); N[i].v.add(d); N[j].v.sub(d); }
      edges.forEach(e => { const a = nodes.get(e.a), b = nodes.get(e.b), d = b.p.clone().sub(a.p), l = d.length(); d.multiplyScalar((l - 28) / l * .018 * Math.min(3, Math.sqrt(e.n))); a.v.add(d); b.v.sub(d); });
      N.forEach(n => { n.v.addScaledVector(n.p, -.012); n.p.add(n.v.clampLength(0, 6 * k + .2)); n.v.multiplyScalar(.55); });
    }
    const ext = Math.max(...N.map(n => n.p.length())); N.forEach(n => n.p.setLength(115 * Math.pow(n.p.length() / ext, .5)));   // opens up the crowded middle
    const lit = n => !S.sel || n === S.sel || nodes.get(S.sel)?.nb.has(n);
    const wmax = N[0].w, ball = new THREE.SphereGeometry(1, 24, 16);
    N.forEach((n, i) => {
      const r = 1.2 + 4.4 * Math.sqrt(n.w / wmax), o = ag.by.get(n.name), col = new THREE.Color(o ? colorOf(topKey(o.drugs)) : '#7f93bd');
      const m = new THREE.Mesh(ball.clone(), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: lit(n.name) ? .28 : .03, roughness: .35, transparent: true, opacity: lit(n.name) ? 1 : .18 }));
      m.position.copy(n.p); m.scale.setScalar(r); m.userData = { country: n.name, tip: [n.name, `${nf(n.w)} route links · connected to ${n.nb.size} countries`, 'Tap for details'] };
      net.add(m); S.picks.push(m);
      if ((i < 16 && !S.sel) || (S.sel && lit(n.name))) addLabel(n.p.clone().add(new THREE.Vector3(0, r + 3, 0)), esc(n.name), net, false);
    });
    ball.dispose();
    edges.forEach((e, i) => {
      const a = nodes.get(e.a).p, b = nodes.get(e.b).p, mid = a.clone().add(b).multiplyScalar(.5); mid.addScaledVector(mid.clone().normalize(), 10);
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b), col = colorOf(topKey(e.drugs)), on = !S.sel || e.a === S.sel || e.b === S.sel;
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, .13 + .75 * Math.sqrt(e.n / edges[0].n), 5), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: on ? (S.sel ? .5 : .26) : .03, blending: THREE.AdditiveBlending, depthWrite: false }));
      m.userData = { edge: e, tip: [`${e.a} → ${e.b}`, `${nf(e.n)} report${e.n > 1 ? 's' : ''}`] }; net.add(m); if (on) S.picks.push(m);
      if (on && (i < 24 || S.sel)) addComet(curve, col, 3.5, net, .22);
    });
  }

  // ---------- rebuild
  let current = null;
  function timeWindow() {
    if (S.t >= 1000 && !S.playing) return { list: S.all, end: S.d1, rolling: false };
    const end = Math.round(S.d0 + (S.d1 - S.d0) * S.t / 1000), start = end - 6;
    return { list: S.all.filter(e => { const d = dayNum(e.date); return d >= start && d <= end; }), end, rolling: true };
  }
  function rebuild() {
    const tw = timeWindow(); S.shown = tw.list; const ag = aggregate(tw.list); S.byCountry = ag.by; current = ag;
    [dyn, sky, net].forEach(disposeAll); S.comets = []; S.pulses = []; S.picks = []; S.labels = []; labsEl.innerHTML = ''; hideTip();
    globe.visible = S.mode === 'globe'; sky.visible = S.mode === 'sky'; net.visible = S.mode === 'net';
    if (S.mode === 'globe') buildGlobe(ag); else if (S.mode === 'sky') buildSky(tw.list); else buildNet(ag);
    outEl.textContent = tw.rolling ? 'Week to ' + dLabel(dayStr(tw.end)) : 'Whole period';
    stats(tw.list, ag); legend();
    if (tw.rolling && tw.list.length) {
      const top = tw.list.filter(e => dayNum(e.date) === tw.end).sort((a, b) => b.score - a.score)[0] || [...tw.list].sort((a, b) => b.score - a.score)[0];
      newsEl.hidden = false; newsEl.innerHTML = `${esc(top.title_en || top.title || top.drug)}<small>${esc(dLabel(top.date))} · ${esc(top.country || 'place not named')} · risk ${+top.score}</small>`;
    } else newsEl.hidden = true;
    if (S.sel) showCountry(S.sel);
  }
  const shownNum = {};
  function stats(list, ag) {
    const v = [['Reports', list.length], ['High risk', list.filter(e => e.band === 'High').length], ['Countries', ag.by.size], ['Routes', ag.edges.length], ['Weight', list.reduce((s, e) => s + (e.kg || 0), 0), kgf]];
    if (!statsEl.children.length) statsEl.innerHTML = v.map(x => `<div class="s3stat g"><span>${x[0]}</span><b>0</b></div>`).join('');
    v.forEach(([k, n, f], i) => { shownNum[k] = { from: shownNum[k]?.now || 0, to: n, now: shownNum[k]?.now || 0, k: S.playing ? 1 : 0, el: statsEl.children[i].lastChild, f: f || nf }; });
  }
  function legend() {
    const top = count(S.all, e => e.drug).slice(0, 12), cur = B.$('fDrug').value;
    legEl.innerHTML = (cur ? '<button class="b on" data-drug="">✕ Show all types</button>' : '') +
      top.map(([d, n]) => `<button class="b${cur === d ? ' on' : ''}" data-drug="${esc(d)}"><i style="background:${colorOf(d)}"></i>${esc(d)} ${nf(n)}</button>`).join('');
  }

  // ---------- side panel
  function bars(rows, color) { const m = rows[0]?.[1] || 1; return rows.map(([k, n]) => `<div class="s3bar"><span>${esc(k)}</span><i><u style="width:${100 * n / m}%;background:${color ? color : colorOf(k)}"></u></i><span>${nf(n)}</span></div>`).join('') || '<small>None named.</small>'; }
  const evRows = ev => [...ev].sort((a, b) => b.score - a.score || (a.date < b.date ? 1 : -1)).slice(0, 25)
    .map(e => `<button class="s3ev" data-ev="${+e.id}"><em class="${esc(e.band)}">${+e.score}</em><span>${esc(e.title_en || e.title || e.drug)}<small>${esc(dLabel(e.date))} · ${esc(e.drug)}${e.country ? ' · ' + esc(e.country) : ''}</small></span></button>`).join('');
  function showPanel(title, ev, extra = '', action = '') {
    const high = ev.filter(e => e.band === 'High').length, kg = ev.reduce((s, e) => s + (e.kg || 0), 0);
    sideEl.innerHTML = `<button class="b s3x" data-a="close" aria-label="Close">✕</button><h3>${esc(title)}</h3>
      <div class="s3nums"><div><b>${nf(ev.length)}</b>reports</div><div><b>${nf(high)}</b>high risk</div><div><b>${kgf(kg)}</b>stated weight</div></div>
      ${action}<h4>What was seized</h4>${bars(count(ev, e => e.drug).slice(0, 5))}${extra}
      <h4>Highest-scoring reports · tap for checklist</h4>${evRows(ev) || '<small>None in this view.</small>'}`;
    sideEl.hidden = false;
  }
  function showCountry(name) {
    const here = S.shown.filter(e => e.country === name), through = S.shown.filter(e => e.country !== name && stopsOf(e).includes(name));
    const inb = count(S.shown.filter(e => e.country === name), e => e.origin && e.origin !== name ? e.origin : null).slice(0, 5);
    const out = count(S.shown.filter(e => e.origin === name), e => e.dest && e.dest !== name ? e.dest : null).slice(0, 5);
    showPanel(name, here.length ? here : through,
      `<h4>Goods arriving from</h4>${bars(inb, '#5d9bff')}<h4>Goods from here heading to</h4>${bars(out, '#ff9f55')}<h4>How it was hidden</h4>${bars(count(here, e => e.conceal && e.conceal.split('; ')[0]).slice(0, 4), '#9fe870')}` +
      (here.length ? `<p><small>Plus ${nf(through.length)} reports seized elsewhere that name ${esc(name)} on the route.</small></p>` : '<p><small>No seizure placed here in this view; the list shows reports naming it on a route.</small></p>'),
      `<button class="b s3act" data-filter="${esc(name)}">Filter the whole dashboard to ${esc(name)}</button>`);
  }
  function fly(name) {
    const p = B.GEO.c[name]; if (!p) return;
    const want = p[1] * Math.PI / 180, cur = cam.th;
    cam.tth = cur + Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
    // on wide screens the panel covers the right side, so look slightly east of the country to keep it visible
    if (host.clientWidth > 700) cam.tth += .28;
    cam.tph = Math.min(2.6, Math.max(.45, Math.PI / 2 - p[0] * Math.PI / 180 + .08)); cam.tr = host.clientWidth > 700 ? 255 : 300;
    if (host.clientWidth <= 700) cam.tph = Math.min(2.7, cam.tph + .3);
  }
  function select(name, doFly = true) {
    S.sel = name; S.spin = false; q('[data-a=spin]').classList.remove('on');
    if (doFly && S.mode === 'globe') fly(name);
    rebuild();
  }
  function closePanel() { sideEl.hidden = true; if (S.sel) { S.sel = null; rebuild(); } }
  function stopTour() { if (S.tour) { clearInterval(S.tour); S.tour = null; q('[data-a=tour]').textContent = '▶ Tour'; } }
  function startTour() {
    setMode('globe'); const top = [...S.byCountry.values()].sort((a, b) => b.high - a.high || b.n - a.n).slice(0, 8); if (!top.length) return;
    let i = 0; const step = () => select(top[i++ % top.length].name);
    step(); S.tour = setInterval(step, 5500); q('[data-a=tour]').textContent = '■ Stop tour';
  }
  function setPlay(on) {
    S.playing = on; q('[data-a=play]').textContent = on ? '❚❚ Pause' : '▶ Replay';
    if (on && S.t >= 1000) { S.t = 0; slider.value = 0; rebuild(); }
  }
  const HOME = { globe: [.25, 1.12, 330], sky: [.55, 1.02, 340], net: [.3, 1.35, 330] };
  function setMode(m) {
    if (S.mode === m) return; S.mode = m; S.sel = null; sideEl.hidden = true;
    host.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
    [cam.tth, cam.tph, cam.tr] = HOME[m]; cam.ttgt.set(0, m === 'sky' ? 12 : 0, 0);
    if (m === 'sky') { setPlay(false); S.t = 1000; slider.value = 1000; }
    q('.s3time').style.display = m === 'sky' ? 'none' : '';
    rebuild();
  }

  host.addEventListener('click', ev => {
    const t = ev.target.closest('button'); if (!t) return;
    const a = t.dataset.a;
    if (t.dataset.mode) { stopTour(); setMode(t.dataset.mode); }
    else if (a === 'spin') { S.spin = !S.spin; t.classList.toggle('on', S.spin); }
    else if (a === 'zin') cam.tr = Math.max(150, cam.tr * .82);
    else if (a === 'zout') cam.tr = Math.min(700, cam.tr * 1.22);
    else if (a === 'full') { host.classList.toggle('full'); document.body.style.overflow = host.classList.contains('full') ? 'hidden' : ''; resize(); }
    else if (a === 'close') { stopTour(); closePanel(); }
    else if (a === 'tour') { if (S.tour) { stopTour(); closePanel(); } else startTour(); }
    else if (a === 'play') { stopTour(); setPlay(!S.playing); }
    else if (t.dataset.drug !== undefined) {
      const d = t.dataset.drug; if (d) { B.$('fCategory').value = ''; B.fillTypes(); }
      B.$('fDrug').value = B.$('fDrug').value === d ? '' : d; B.render();
    } else if (t.dataset.filter) { B.$('fQ').value = t.dataset.filter; B.render(); }
    else if (t.dataset.ev) { if (host.classList.contains('full')) { host.classList.remove('full'); document.body.style.overflow = ''; resize(); } B.openEvent(+t.dataset.ev); }
  });
  slider.addEventListener('input', () => { stopTour(); setPlay(false); S.t = +slider.value; rebuild(); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && host.classList.contains('full')) { host.classList.remove('full'); document.body.style.overflow = ''; resize(); } });

  // ---------- pointer: drag, pinch, tap
  const el = renderer.domElement, ptrs = new Map(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down = null, pinch = 0;
  function pickAt(x, y) {
    const r = el.getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(S.mode === 'globe' ? [sphere, ...S.picks] : S.picks, false);
    if (!hits.length) return null;
    const h = hits[0];
    if (h.object === sphere) {
      const p = h.point.clone().normalize(), name = countryAt(Math.asin(p.y) * 180 / Math.PI, Math.atan2(p.x, p.z) * 180 / Math.PI); if (!name) return null;
      const o = S.byCountry.get(name); return { country: name, tip: [name, o ? `${nf(o.n)} reports · ${nf(o.high)} high risk` : 'No seizures placed here in this view'] };
    }
    return h.object.userData;
  }
  const hideTip = () => { tipEl.style.opacity = 0; };
  function showTip(x, y, tip) {
    const r = host.getBoundingClientRect(); tipEl.innerHTML = `<b>${esc(tip[0])}</b>` + tip.slice(1).map(t => `<div>${esc(t)}</div>`).join('');
    tipEl.style.opacity = 1; tipEl.style.transform = `translate(${Math.max(4, Math.min(x - r.left + 14, r.width - 260))}px,${Math.min(y - r.top + 14, r.height - 80)}px)`;
  }
  el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); down = ptrs.size === 1 ? [e.clientX, e.clientY] : null; pinch = 0; stopTour(); });
  el.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId);
    if (!p) { if (e.pointerType === 'mouse') { const h = pickAt(e.clientX, e.clientY); if (h?.tip) { showTip(e.clientX, e.clientY, h.tip); el.style.cursor = 'pointer'; } else { hideTip(); el.style.cursor = 'grab'; } } return; }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.tr = Math.min(700, Math.max(150, cam.tr * pinch / d)); pinch = d; return; }
    const k = .0052 * cam.r / 330; cam.tth -= dx * k; cam.tph = Math.min(2.85, Math.max(.28, cam.tph - dy * k)); if (S.mode === 'sky') cam.tph = Math.min(1.5, cam.tph); hideTip();
  });
  const up = e => {
    ptrs.delete(e.pointerId); pinch = 0;
    if (!down || e.type === 'pointercancel' || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 7) return;
    const h = pickAt(e.clientX, e.clientY); hideTip();
    if (!h) return closePanel();
    if (h.country) select(h.country);
    else if (h.cell) showPanel(h.cell.title, h.cell.ev, `<h4>${esc(h.cell.sub)}</h4>${bars(count(h.cell.ev, e => e.country).slice(0, 6), '#5d9bff')}`);
    else if (h.edge) showPanel(`${h.edge.a} → ${h.edge.b}`, h.edge.ev);
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('pointerleave', hideTip);
  el.addEventListener('wheel', e => { if (!(e.ctrlKey || e.metaKey || host.classList.contains('full'))) return; e.preventDefault(); cam.tr = Math.min(700, Math.max(150, cam.tr * (1 + Math.sign(e.deltaY) * .09))); }, { passive: false });

  // ---------- loop
  function resize() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); camera.aspect = w / h;
    camera.fov = w < h ? 2 * Math.atan(Math.tan(20 * Math.PI / 180) * Math.min(1.75, h / w)) * 180 / Math.PI : 40; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(host); resize();
  let visible = true, last = performance.now(), clock = 0, acc = 0;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(host);   // rest when scrolled away
  const v3 = new THREE.Vector3();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!visible || document.hidden) return;
    clock += dt;
    if (S.playing) { acc += dt; if (acc > .32) { acc = 0; S.t = Math.min(1000, S.t + 1000 / Math.max(1, (S.d1 - S.d0) / 2)); slider.value = S.t; if (S.t >= 1000) { setPlay(false); } rebuild(); } }
    if (S.spin && !ptrs.size) cam.tth += dt * (S.mode === 'sky' ? 0 : .07);
    const k = 1 - Math.pow(.004, dt); cam.th += (cam.tth - cam.th) * k; cam.ph += (cam.tph - cam.ph) * k; cam.r += (cam.tr - cam.r) * k; cam.tgt.lerp(cam.ttgt, k);
    camera.position.setFromSphericalCoords(cam.r, cam.ph, cam.th).add(cam.tgt); camera.lookAt(cam.tgt);
    S.comets.forEach(c => { c.t = (c.t + dt * c.speed) % 1; c.dots.forEach((d, i) => { const t = c.t - i * .022; d.visible = t >= 0; if (d.visible) c.curve.getPoint(t, d.position); }); });
    S.pulses.forEach(p => { const t = (clock * .6 + p.o) % 1; p.m.scale.setScalar(1 + t * p.s); p.m.material.opacity = (1 - t) * .8; });
    if (sky.visible) sky.children.forEach(m => { if (m.userData.h) m.scale.y += (m.userData.h - m.scale.y) * Math.min(1, dt * 5); });
    Object.values(shownNum).forEach(n => { if (n.k >= 1 && n.now === n.to) return; n.k = Math.min(1, n.k + dt * 1.8); n.now = n.from + (n.to - n.from) * (1 - Math.pow(1 - n.k, 3)); if (n.k >= 1) n.now = n.to; n.el.textContent = n.f(n.now); });
    composer.render();
    // labels: project, hide the far side of the globe, and drop ones that would overlap
    const w = host.clientWidth, h = host.clientHeight, placed = [];
    S.labels.forEach(l => {
      v3.copy(l.pos); const front = !l.onGlobe || v3.clone().normalize().dot(camera.position.clone().sub(v3).normalize()) > .12;
      v3.project(camera); const x = (v3.x + 1) / 2 * w, y = (1 - v3.y) / 2 * h;
      const hit = placed.some(p => Math.abs(p[0] - x) < 74 && Math.abs(p[1] - y) < 15);
      const show = front && !hit && v3.z < 1 && x > 0 && x < w && y > (w < 700 ? 175 : 58) && y < h - 100;
      l.el.style.display = show ? '' : 'none'; if (show) { placed.push([x, y]); l.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; }
    });
  }

  function setView(list) {
    S.all = list;
    const days = list.map(e => dayNum(e.date));
    S.d1 = days.length ? days.reduce((a, b) => Math.max(a, b)) : dayNum(B.D.meta.asof);
    S.d0 = days.length ? days.reduce((a, b) => Math.min(a, b)) : S.d1 - 1;
    S.t = 1000; slider.value = 1000; S.playing = false; q('[data-a=play]').textContent = '▶ Replay';
    rebuild();
  }
  window.addEventListener('sw:view', e => { stopTour(); setView(e.detail); });

  const ready = window.SW3D_WORLD ? Promise.resolve(window.SW3D_WORLD) : fetch('dashboard/world.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  ready.then(topo => {
    countries = feature(topo, topo.objects.countries).features.filter(f => f.geometry).map(f => ({
      name: f.properties.c || f.properties.name, polys: f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates }));
  }).catch(() => { /* no borders: pillars and arcs still work */ }).then(() => {
    setView(B.view()); cam.th = -1.4; cam.r = 620; requestAnimationFrame(frame);
    window.SW3D = { select, setMode, state: S, cam, aggregate: () => current };
  });
}

if (window.SWBridge) boot(window.SWBridge);
