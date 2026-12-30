import * as T from './three.module.min.js';
import { OrbitControls } from './OrbitControls.js';
import { RoomEnvironment } from './RoomEnvironment.js';
import { load, maturovka, kopalovka } from './machines.js';
import { UI, COLORS, MACHINES, PARTS } from './texts.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const BUILD = { maturovka, kopalovka }, SIZE = { maturovka: 1131308, kopalovka: 562392 };
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* bez úložiště appka jede dál */ } } };
let lang = store.get('lang') || ((navigator.language || 'cs').match(/^(cs|sk)/) ? 'cs' : 'en');
const tr = p => p[lang === 'cs' ? 0 : 1];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- scéna ---------- */
const gl = $('#gl');
let renderer;
try { renderer = new T.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: 'high-performance' }); } catch { document.body.textContent = 'Tento prohlížeč neumí 3D zobrazení. / This browser cannot show 3D.'; throw new Error('WebGL'); }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
const scene = new T.Scene(); scene.background = new T.Color('#e9e0e3'); scene.fog = new T.Fog('#e9e0e3', 5, 11);
const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
const sun = new T.DirectionalLight('#fff4e6', 2.3); sun.position.set(1.9, 3.6, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.006;
Object.assign(sun.shadow.camera, { left: -1.9, right: 1.9, top: 2.2, bottom: -1.7, near: 0.5, far: 8 }); sun.target.position.set(0, 0.8, 0); scene.add(sun, sun.target);
const fill = new T.DirectionalLight('#dfe8ff', 0.7); fill.position.set(-3, 2, -2); scene.add(fill);
const floor = new T.Mesh(new T.CircleGeometry(9, 64), new T.MeshStandardMaterial({ color: '#d8ccd0', roughness: 0.95 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const world = new T.Group(); world.rotation.x = -Math.PI / 2; world.scale.setScalar(0.001); scene.add(world);
const camera = new T.PerspectiveCamera(34, 1, 0.05, 30), orbit = new OrbitControls(camera, gl);
Object.assign(orbit, { enableDamping: true, dampingFactor: 0.09, minDistance: 0.25, maxDistance: 6.5, maxPolarAngle: Math.PI * 0.52, zoomSpeed: 0.9, rotateSpeed: 0.75 });

const made = {}; let cur = null, id = null, mode = 'run', step = 0, playing = true, speed = 0.6, time = 0, held = 0, fly = null, chosen = null;

const eye = v => { const [az, el] = v.from.map(a => a * Math.PI / 180), wide = innerWidth > innerHeight, r = v.r / 1000 * (wide ? 1 : v === cur.views.home ? 1.42 : 1.18); const at = new T.Vector3(v.at[0], v.at[2], -v.at[1]).multiplyScalar(0.001); return { at, pos: new T.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).multiplyScalar(r).add(at) }; };
function look(name, quick) { const to = eye(cur.views[name]); if (quick || calm) { camera.position.copy(to.pos); orbit.target.copy(to.at); fly = null; } else fly = { t: 0, a: camera.position.clone(), b: to.pos, c: orbit.target.clone(), d: to.at }; }
gl.addEventListener('pointerdown', () => { fly = null; });

function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 40 : 34;
  const p = $('.panel').getBoundingClientRect(); // stroj drží ve volné části obrazovky
  if (!id) camera.clearViewOffset(); else if (w > h) camera.setViewOffset(w, h, -p.right / 2, 0, w, h); else camera.setViewOffset(w, h, 0, (h - p.top) / 2 - 24, w, h);
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

const FADE = 0.13;
function ghost(ids = []) { cur.root.traverse(m => { if (!m.isMesh || !m.userData.solid) return; const g = ids.includes(m.userData.part); m.material.transparent = g; m.material.opacity = g ? FADE : 1; m.material.depthWrite = !g; m.castShadow = !g; m.renderOrder = g ? 2 : 0; }); }
function mark(part) { cur.root.traverse(m => { if (m.userData.solid) { m.material.emissive.set(m.userData.part === part && part ? '#a9435b' : '#000'); m.material.emissiveIntensity = 0.75; } }); }
async function get(key, progress) {
  if (made[key]) return made[key];
  const parts = await load(`models/${key}.bin`, progress), m = BUILD[key](parts);
  for (const k in parts) if (parts[k].material.vertexColors) parts[k].userData.solid = true;
  m.root.visible = false; world.add(m.root); m.update(0.2); return made[key] = m;
}
const tint = c => { for (const k in made) made[k].glass.color.set(c); };

/* ---------- obrazovky ---------- */
function show(mach) { for (const k in made) made[k].root.visible = made[k] === mach; }
async function open(key) {
  const L = $('#load'), bar = $('#load s'), again = $('#load button');
  if (!made[key]) { L.hidden = false; bar.style.width = '0'; again.hidden = true; $('#load b').textContent = tr(UI.loading); }
  try { cur = await get(key, n => { bar.style.width = Math.min(100, n / SIZE[key] * 100) + '%'; }); } catch (e) { console.error(e); $('#load b').textContent = tr(UI.fail); again.hidden = false; again.textContent = tr(UI.retry); again.onclick = () => open(key); return; }
  L.hidden = true; id = key; show(cur); tint(color); $('#home').hidden = true; $('#stage').hidden = false; time = 0; playing = true; step = 0; setMode('run', true);
}
function home() { id = null; $('#stage').hidden = true; $('#home').hidden = false; tag(''); if (location.hash) history.replaceState(null, '', location.pathname + location.search); }
function setMode(m, quick) { mode = m; chosen = null; mark(null); tag(''); if (m === 'steps') setStep(0); else { ghost(); if (m === 'run') time = Math.max(time, 0); draw(); resize(); look('home', quick); } }
function setStep(n) { const S = MACHINES[id].steps; step = (n + S.length) % S.length; const s = S[step]; ghost(s.ghost); time = Math.floor(time) + s.phase[0]; held = 0; draw(); resize(); look(s.cam); }
let tagTimer; function tag(t) { const e = $('#tag'); clearTimeout(tagTimer); if (t) e.textContent = t; e.classList.toggle('on', !!t); }

function draw() {
  document.documentElement.lang = lang; $$('[data-t]').forEach(e => { e.textContent = tr(UI[e.dataset.t]); });
  $$('.lang').forEach(b => { b.textContent = lang === 'cs' ? 'EN' : 'CZ'; b.setAttribute('aria-label', lang === 'cs' ? 'Switch to English' : 'Přepnout do češtiny'); });
  $$('#cards button').forEach(b => { const m = MACHINES[b.dataset.id]; b.querySelector('b').textContent = tr(m.name); b.querySelector('em').textContent = tr(m.sub); });
  $('#back').setAttribute('aria-label', tr(UI.back)); $('#whole').setAttribute('aria-label', tr(UI.view)); $('#prev').setAttribute('aria-label', tr(UI.prev)); $('#next').setAttribute('aria-label', tr(UI.next)); $('#play').setAttribute('aria-label', tr(playing ? UI.pause : UI.play));
  $('#play path').setAttribute('d', playing ? 'M7 5h3v14H7zM14 5h3v14h-3z' : 'M8 5v14l11-7z');
  $$('#glass button').forEach((b, i) => { b.setAttribute('aria-pressed', COLORS[i][0] === color); b.setAttribute('aria-label', tr([COLORS[i][1], COLORS[i][2]])); });
  if (!id) return; const M = MACHINES[id];
  $('#name').textContent = tr(M.name); $$('.tabs button').forEach(b => b.setAttribute('aria-selected', b.dataset.mode === mode));
  $('#runbar').hidden = mode !== 'run'; $('#stepbar').hidden = mode !== 'steps';
  const s = M.steps[step], [a, b] = mode === 'steps' ? [tr(s.t), tr(s.x)] : mode === 'run' ? [tr(M.sub), tr(M.run)] : [chosen ? tr(PARTS[id][chosen]) : tr(UI.parts), tr(UI.tap)];
  $('#text h3').textContent = a; $('#text p').textContent = b;
  if (mode === 'steps') { $('#dots').replaceChildren(...M.steps.map((q, i) => { const d = document.createElement('button'); d.type = 'button'; d.append(document.createElement('i')); d.setAttribute('aria-label', tr(q.t)); d.setAttribute('aria-current', i === step); d.onclick = () => setStep(i); return d; })); }
}

/* ---------- ovládání ---------- */
let color = store.get('glass'); if (!COLORS.some(c => c[0] === color)) color = COLORS[0][0];
$('#glass').append(...COLORS.map(c => { const b = document.createElement('button'), i = document.createElement('i'); b.type = 'button'; i.style.background = c[0]; b.append(i); b.onclick = () => { color = c[0]; store.set('glass', color); tint(color); draw(); }; return b; }));
$('#cards').append(...Object.keys(MACHINES).map(k => { const b = document.createElement('button'), s = document.createElement('span'), im = document.createElement('img'); b.type = 'button'; b.dataset.id = k; im.src = `icons/${k}.jpg`; im.alt = ''; s.append(document.createElement('b'), document.createElement('em')); b.append(im, s); b.onclick = () => open(k); return b; }));
$$('.lang').forEach(b => { b.onclick = () => { lang = lang === 'cs' ? 'en' : 'cs'; store.set('lang', lang); draw(); if (id) resize(); }; });
$$('.tabs button').forEach(b => { b.onclick = () => setMode(b.dataset.mode); });
$('#back').onclick = home; $('#whole').onclick = () => look('home');
$('#play').onclick = () => { playing = !playing; draw(); }; $('#speed').oninput = e => { speed = +e.target.value; };
$('#prev').onclick = () => setStep(step - 1); $('#next').onclick = () => setStep(step + 1);
addEventListener('keydown', e => { if (!id) return; if (e.key === 'Escape') home(); if (mode === 'steps' && e.key === 'ArrowRight') setStep(step + 1); if (mode === 'steps' && e.key === 'ArrowLeft') setStep(step - 1); if (e.key === ' ' && mode === 'run' && e.target === document.body) { e.preventDefault(); $('#play').click(); } });

const ray = new T.Raycaster(), pt = new T.Vector2(); let dn = null;
gl.addEventListener('pointerdown', e => { dn = [e.clientX, e.clientY]; });
gl.addEventListener('pointerup', e => {
  if (!id || !dn || Math.hypot(e.clientX - dn[0], e.clientY - dn[1]) > 8) return;
  pt.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(pt, camera);
  const hit = ray.intersectObject(cur.root, true).find(h => PARTS[id][h.object.userData.part] && !(h.object.material.opacity < 0.5));
  chosen = hit ? hit.object.userData.part : null; mark(chosen); tag(chosen ? tr(PARTS[id][chosen]) : ''); if (mode === 'parts') draw(); else if (chosen) tagTimer = setTimeout(() => { mark(null); tag(''); }, 2600);
});

/* ---------- smyčka ---------- */
const clock = new T.Clock();
function frame() {
  const dt = Math.min(0.05, clock.getDelta()); if (!id || document.hidden) return;
  if (mode === 'steps') { // úsek pohybu se přehraje pomalu, chvíli počká a zopakuje
    const [a, b] = MACHINES[id].steps[step].phase, base = Math.floor(time + 1e-6), len = b - a;
    if (len > 0.99) time += dt / cur.period * 0.5; else if (held > 0) { held -= dt; if (held <= 0) time = base + a; } else { const n = time + dt / cur.period * (id === 'maturovka' ? 0.22 : 0.42); if (n >= base + b - 1e-4) { time = base + b - 1e-4; held = 1.1; } else time = n; }
  } else if (playing) time += dt / cur.period * speed;
  cur.update(time);
  if (fly) { fly.t = Math.min(1, fly.t + dt / 1.1); const f = fly.t < 0.5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2; camera.position.lerpVectors(fly.a, fly.b, f); orbit.target.lerpVectors(fly.c, fly.d, f); if (fly.t >= 1) fly = null; }
  orbit.update(); renderer.render(scene, camera);
}
draw(); renderer.setAnimationLoop(frame);
// jen pro kontrolu a tvorbu náhledů
window.app = { open, setMode, setStep, look, resize, get cur() { return cur; }, at: t => { time = t; playing = false; }, camera, orbit };

if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => { /* bez offline režimu */ });
