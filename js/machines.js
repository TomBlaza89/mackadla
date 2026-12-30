// Pohyb obou strojů. Souřadnice jsou v milimetrech, Z míří nahoru, obsluha sedí na straně -Y.
import * as T from './three.module.min.js';
import { CAMS } from './cams.js';
const rad = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const ramp = (t, a, b) => ease((t - a) / (b - a));
const HOT = new T.Color('#ff7a1a');
const metal = (c, r = 0.45) => new T.MeshStandardMaterial({ color: c, metalness: 0.75, roughness: r });
const matte = (c, r = 0.8) => new T.MeshStandardMaterial({ color: c, metalness: 0, roughness: r });

export async function load(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status);
  let buf;
  if (res.body && res.body.getReader) {
    const rd = res.body.getReader(), chunks = []; let n = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); n += value.length; onProgress && onProgress(n); }
    const all = new Uint8Array(n); let o = 0; for (const c of chunks) { all.set(c, o); o += c.length; } buf = all.buffer;
  } else buf = await res.arrayBuffer();
  const len = new DataView(buf).getUint32(0, true), base = 4 + len;
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))), parts = {};
  for (const p of head.parts) {
    let o = base + p.off; const g = new T.BufferGeometry();
    const pos = new Int16Array(buf.slice(o, o + p.nv * 8)); o += p.nv * 8;
    const xyz = new Float32Array(p.nv * 3); for (let i = 0; i < p.nv; i++) for (let k = 0; k < 3; k++) xyz[i * 3 + k] = pos[i * 4 + k] / 10;
    g.setAttribute('position', new T.BufferAttribute(xyz, 3));
    g.setAttribute('normal', new T.InterleavedBufferAttribute(new T.InterleavedBuffer(new Int8Array(buf.slice(o, o + p.nv * 4)), 4), 3, 0, true)); o += p.nv * 4;
    const col = new Uint8Array(buf.slice(o, o + p.nv * 4)); o += p.nv * 4;
    const rgb = new Float32Array(p.nv * 3), c = new T.Color();
    for (let i = 0; i < p.nv; i++) { c.setRGB(col[i * 4] / 255, col[i * 4 + 1] / 255, col[i * 4 + 2] / 255, T.SRGBColorSpace); c.toArray(rgb, i * 3); }
    g.setAttribute('color', new T.BufferAttribute(rgb, 3));
    g.setIndex(new T.BufferAttribute(p.wide ? new Uint32Array(buf.slice(o, o + p.ni * 4)) : new Uint16Array(buf.slice(o, o + p.ni * 2)), 1));
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.25, roughness: 0.62, side: T.DoubleSide }));
    m.castShadow = m.receiveShadow = true; m.userData.part = p.id.replace(/\[\d+\]$/, ''); parts[p.id] = m;
  }
  return parts;
}
const add = (parent, geo, mat, part, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; m.userData.part = part; parent.add(m); return m; };
const UP = new T.Vector3(0, 1, 0);
function between(m, a, b) { // válec délky 1 podél Y natáhne mezi dva body
  const d = b.clone().sub(a), l = d.length(); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(1, l, 1); m.quaternion.setFromUnitVectors(UP, d.normalize());
}

export function maturovka(P) {
  const root = new T.Group(), furnace = new T.Group(), lift = new T.Group(), head = new T.Group(), jaw = new T.Group(), needle = new T.Group(), shaft = new T.Group();
  const shaftPivot = new T.Group(); shaftPivot.position.set(0, 350, 880); shaft.position.set(0, -350, -880); shaftPivot.add(shaft);
  root.add(furnace, head, shaftPivot); furnace.add(lift); head.add(jaw); jaw.add(needle);
  const where = { podvozek: furnace, trmen: furnace, sroub_zvedaci: furnace, madlo_dolni: furnace, pec: lift, horak: lift, zlab: lift, hridel: shaft, hlava: head, ojnice: head, kap_zadni: head, celist: jaw, kap_predni: jaw, jehla: needle };
  for (const id in P) (id.startsWith('kola') ? furnace : where[id] || root).add(P[id]);
  for (const id of ['kap_zadni', 'kap_predni', 'jehla']) { P[id].material.metalness = 0.8; P[id].material.roughness = 0.3; }
  // pružiny kreslím lehčí než v původním modelu
  for (const x of [150, 300]) {
    const pts = []; for (let i = 0; i <= 200; i++) { const a = i / 200 * 15 * 2 * Math.PI; pts.push(new T.Vector3(11 * Math.cos(a), 11 * Math.sin(a), i / 200 * 75)); }
    const s = add(root, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 260, 2, 6), metal('#c0b289'), 'pruziny', x, 262, 920);
    s.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(0, 0.85, 0.52).normalize());
  }
  const glass = new T.MeshPhysicalMaterial({ color: '#c4283c', metalness: 0, roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.86 });
  // tyče ve žlabu
  const along = new T.Vector3(0, 0.573576, 0.819152), nrm = new T.Vector3(0, -0.819152, 0.573576), o = new T.Vector3(225, 800, 1557), rods = [];
  for (let i = 0; i < 6; i++) { const m = add(lift, new T.CylinderGeometry(6, 6, 620, 12), glass, 'tyce'); m.quaternion.setFromUnitVectors(UP, along); m.userData.x = (i - 2.5) * 17; rods.push(m); }
  // miska
  const prof = [[0, 0], [88, 0], [112, 60], [109, 60], [86, 3], [0, 3]].map(p => new T.Vector2(...p));
  const dish = add(root, new T.LatheGeometry(prof, 40), metal('#b4b8bb', 0.35), 'miska', 225, -372, 180); dish.rotation.x = Math.PI / 2; dish.material.side = T.DoubleSide;
  for (const a of [90, 210, 330]) { const l = add(root, new T.CylinderGeometry(7, 7, 180, 10), metal('#6d6a64'), 'miska', 225 + 75 * Math.cos(a * rad), -372 + 75 * Math.sin(a * rad), 90); l.rotation.x = Math.PI / 2; }
  // proužek skla a řetízek perel
  const hot = new T.MeshStandardMaterial({ color: '#ff8a2a', emissive: '#ff5a10', emissiveIntensity: 1.6, roughness: 0.4 });
  const stream = add(root, new T.CylinderGeometry(8, 5, 1, 16), hot, 'sklo'); stream.castShadow = false;
  const drip = add(root, new T.SphereGeometry(9, 16, 12), hot, 'sklo', 225, 170, 974); drip.castShadow = false;
  const N = 20, PITCH = 48, beadMat = () => new T.MeshStandardMaterial({ color: '#fff', roughness: 0.16, metalness: 0 });
  const beads = new T.InstancedMesh(new T.SphereGeometry(7.4, 20, 14), beadMat(), N), links = new T.InstancedMesh(new T.BoxGeometry(9, 2.4, 1), beadMat(), N);
  for (const m of [beads, links]) { m.castShadow = true; m.frustumCulled = false; m.userData.part = 'sklo'; m.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3).fill(1), 3); root.add(m); }
  const pile = new T.InstancedMesh(new T.SphereGeometry(7.4, 16, 10), glass, 60); pile.castShadow = true; pile.frustumCulled = false; pile.userData.part = 'sklo'; root.add(pile);
  const dm = new T.Object3D(); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 60; i++) { const r = Math.sqrt(rnd()) * 74, a = rnd() * 6.283; dm.position.set(225 + r * Math.cos(a), -372 + r * Math.sin(a), 192 + Math.floor(i / 26) * 11); dm.scale.setScalar(1); dm.updateMatrix(); pile.setMatrixAt(i, dm.matrix); }
  pile.count = 0;
  const lamp = new T.PointLight('#ff7a2a', 0.35, 1.4, 1.6); lamp.position.set(225, 110, 930); root.add(lamp);
  const path = [[225, 170, 832], [225, 168, 775], [225, 150, 752], [225, 60, 683], [225, -250, 433], [225, -300, 330], [225, -350, 196]].map(p => new T.Vector3(...p)), seg = [0];
  for (let i = 1; i < path.length; i++) seg.push(seg[i - 1] + path[i].distanceTo(path[i - 1]));
  const at = (s, v) => { let i = 1; while (i < path.length - 1 && s > seg[i]) i++; return v.copy(path[i - 1]).lerp(path[i], clamp((s - seg[i - 1]) / (seg[i] - seg[i - 1]))); };
  const v1 = new T.Vector3(), v2 = new T.Vector3(), cc = new T.Color(), chainEnd = seg[4], END = seg[6];
  return {
    root, period: 2.4, glass, sway: -40,
    views: {
      home: { at: [130, 180, 1130], from: [28, 9], r: 4000 }, chute: { at: [225, 720, 1650], from: [-52, 22], r: 1900 }, outlet: { at: [225, 165, 890], from: [36, 13], r: 640 },
      mould: { at: [225, 160, 822], from: [38, 24], r: 430 }, slide: { at: [225, -80, 600], from: [50, 22], r: 1150 },
    },
    update(time) { // time = počet cyklů
      const c = Math.floor(time), t = time - c;
      furnace.position.y = -450;
      const close = ramp(t, 0.02, 0.13) * (1 - ramp(t, 0.62, 0.74)), pin = ramp(t, 0.14, 0.24) * (1 - ramp(t, 0.5, 0.6));
      const down = t < 0.13 ? 0 : t < 0.63 ? (t - 0.13) * PITCH : t < 0.72 ? 24 : 24 * (1 - ramp(t, 0.74, 0.97));
      jaw.position.y = 22 * close; needle.position.y = 24 * pin; head.position.z = -down;
      shaft.parent.rotation.x = time * 2 * Math.PI;
      const s0 = (t - 0.13) * PITCH, zTop = 976, zB = 832 - Math.max(0, s0) + (s0 < 0 ? 0 : 0);
      stream.position.set(225, 170, (zTop + zB) / 2); stream.rotation.x = Math.PI / 2; stream.scale.y = zTop - zB;
      drip.scale.setScalar(1 + 0.06 * Math.sin(time * 9));
      let n = 0;
      for (let k = 0; k < N; k++) {
        let s = s0 + k * PITCH; if (s < 0 || s > END) continue; // perla vzniká ve formě
        const born = k ? 1 : ramp(t, 0.1, 0.16); at(s, v1); const cool = clamp((s - 25) / 300);
        cc.copy(HOT).lerp(glass.color, ease(cool)); if (cool < 1) cc.multiplyScalar(1 + 0.9 * (1 - cool));
        const drop = clamp((s - chainEnd) / 40);
        dm.position.copy(v1); dm.quaternion.identity(); dm.scale.setScalar(Math.max(0.001, born)); dm.updateMatrix(); beads.setMatrixAt(n, dm.matrix); beads.setColorAt(n, cc);
        at(Math.max(0, s - PITCH), v2); if (!k) v2.set(225, 170, zB + 10);
        dm.position.copy(v1).add(v2).multiplyScalar(0.5); dm.scale.set(1 - drop, 1, Math.max(0.01, v1.distanceTo(v2) * (drop >= 1 ? 0 : 1))); if (drop >= 1) dm.scale.setScalar(0.001);
        dm.lookAt(v2); dm.updateMatrix(); links.setMatrixAt(n, dm.matrix); links.setColorAt(n, cc); n++;
      }
      beads.count = links.count = n; for (const m of [beads, links]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
      pile.count = Math.min(60, Math.floor(time % 75));
      rods.forEach((m, i) => { const q = (time * 6 + i * 23) % 150; m.position.copy(o).addScaledVector(along, 470 - q).addScaledVector(nrm, 30); m.position.x = 225 + m.userData.x; });
      lamp.intensity = 0.32 + 0.04 * Math.sin(time * 13);
    },
  };
}

export function kopalovka(P) {
  const root = new T.Group(), ram = new T.Group(), needle = new T.Group();
  const spin = (y, z) => { const p = new T.Group(), g = new T.Group(); p.position.set(0, y, z); g.position.set(0, -y, -z); p.add(g); root.add(p); return [p, g]; };
  const [shaft, shaftG] = spin(100, 1150), [pulley, pulleyG] = spin(100, 300);
  const lever = new T.Group(), leverG = new T.Group(); lever.position.set(345, 25, 985); leverG.position.set(-345, -25, -985); lever.add(leverG);
  root.add(ram, needle, lever);
  const where = { hridel: shaftG, setrvacnik: shaftG, venec_cerveny: shaftG, naboj_cerveny: shaftG, remenice: pulleyG, beran: ram, paka: leverG, kladka_paky: leverG, jehla: needle };
  for (const id in P) (id.startsWith('kladky') ? ram : where[id] || root).add(P[id]);
  for (const id of ['hridel', 'jehla', 'spodni_forma', 'kladky[0]', 'kladky[1]', 'kladka_paky']) { P[id].material.metalness = 0.8; P[id].material.roughness = 0.32; }
  P.zar_pece.material = new T.MeshStandardMaterial({ color: '#ff8a2b', emissive: '#ff5a10', emissiveIntensity: 1.8 }); P.zar_pece.castShadow = false;
  const fire = new T.PointLight('#ff7a2a', 0.9, 1.6, 1.5); fire.position.set(-700, -40, 930); root.add(fire);
  const steel = metal('#6d6a64'), dark = metal('#5b6064', 0.4); dark.side = T.DoubleSide;
  const box = (w, d, h, x, y, z, m, p) => add(root, new T.BoxGeometry(w, d, h), m, p, x, y, z);
  const pole = (r, h, x, y, z, m, p) => { const c = add(root, new T.CylinderGeometry(r, r, h, 12), m, p, x, y, z); c.rotation.x = Math.PI / 2; return c; };
  for (const [x, y] of [[-481.4, -503.2], [-527.5, -376.4]]) {
    box(230, 10, 10, x, y, 877, steel, 'stojanek'); for (const s of [-1, 1]) box(12, 12, 872, x + s * 109, y, 436, steel, 'stojanek');
    for (const s of [-93, -31, 31, 93]) pole(3, 24, x + s, y, 889, steel, 'stojanek');
  }
  // kotlík a skluz za strojem
  const pot = add(root, new T.LatheGeometry([[0, 0], [95, 0], [122, 18], [136, 60], [138, 130], [146, 134]].map(p => new T.Vector2(...p)), 48), dark, 'kotlik', 0, 455, 496); pot.rotation.x = Math.PI / 2;
  for (const [x, y] of [[0, 88], [-76.2, -44], [76.2, -44]]) pole(7, 500, x, 455 + y, 249, steel, 'kotlik');
  const slide = new T.Group(); slide.position.set(0, 200, 762); slide.rotation.x = -7.5 * rad; root.add(slide);
  add(slide, new T.BoxGeometry(76, 270, 2), dark, 'skluz_vzadu'); for (const s of [-1, 1]) add(slide, new T.BoxGeometry(2, 270, 16), dark, 'skluz_vzadu', s * 38, 0, 8);
  // tyče s nástavcem
  const glassA = new T.MeshPhysicalMaterial({ color: '#c4283c', roughness: 0.12, clearcoat: 1, transparent: true, opacity: 0.86 });
  const HOME = [[-505.3, -437.4], [-443.3, -437.4], [-567.3, -437.4]];
  const rods = HOME.map(([x, y]) => {
    const g = new T.Group(); g.position.set(x, y, 893); g.rotation.z = 20 * rad; root.add(g);
    add(g, new T.CylinderGeometry(11, 11, 280, 20), metal('#a8a49b', 0.35), 'tyce'); add(g, new T.CylinderGeometry(6, 6, 365, 14), glassA, 'tyce', 0, 322, 0);
    const mat = new T.MeshStandardMaterial({ color: '#ff8a2a', emissive: '#ff5a10', emissiveIntensity: 1.7, roughness: 0.4 });
    const tip = add(g, new T.CapsuleGeometry(7.5, 48, 6, 14), mat, 'tyce', 0, 505, 0); tip.castShadow = false; g.userData.tip = tip; return g;
  });
  // výlisky
  const press = [0, 1, 2].map(() => { const g = new T.Group(), m = new T.MeshStandardMaterial({ roughness: 0.18 }); add(g, new T.SphereGeometry(7.5, 20, 14), m, 'vylisky'); const d = add(g, new T.CylinderGeometry(12.5, 12.5, 2, 24), m, 'vylisky'); d.rotation.x = Math.PI / 2; root.add(g); g.userData.m = m; return g; });
  const pile = new T.InstancedMesh(new T.SphereGeometry(8, 16, 10), glassA, 42); pile.frustumCulled = false; pile.castShadow = true; pile.userData.part = 'vylisky'; root.add(pile);
  const dm = new T.Object3D(); let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 42; i++) { const r = Math.sqrt(rnd()) * 88, a = rnd() * 6.283; dm.position.set(r * Math.cos(a), 455 + r * Math.sin(a), 508 + Math.floor(i / 22) * 12); dm.updateMatrix(); pile.setMatrixAt(i, dm.matrix); }
  // židle a mačkář
  const wood = matte('#b98a55', 0.6), X = -290;
  box(400, 380, 24, X, -930, 440, wood, 'zidle'); box(380, 20, 190, X, -1112, 800, wood, 'zidle'); box(380, 18, 60, X, -1112, 610, wood, 'zidle');
  for (const s of [-1, 1]) { box(34, 34, 430, X + s * 178, -762, 215, wood, 'zidle'); box(34, 30, 900, X + s * 178, -1112, 450, wood, 'zidle'); }
  const skin = matte('#d9a585', 0.65), shirt = matte('#e9e4dc'), overall = matte('#34506e'), shoe = matte('#3a2e2a', 0.5), hair = matte('#5b4636', 0.9);
  const man = new T.Group(); root.add(man); const M = (g, m, x, y, z, par = man) => add(par, g, m, 'mackar', x, y, z);
  const limb = (r1, r2, m) => { const g = new T.Group(), c = M(new T.CylinderGeometry(r2, r1, 1, 20), m, 0, 0, 0, g), a = M(new T.SphereGeometry(r1, 20, 14), m, 0, 0, 0, g), b = M(new T.SphereGeometry(r2, 20, 14), m, 0, 0, 0, g); man.add(g); return (p, q) => { between(c, p, q); a.position.copy(p); b.position.copy(q); }; };
  const V = (x, y, z) => new T.Vector3(x, y, z);
  for (const s of [-1, 1]) { const hip = V(X + s * 85, -930, 535), knee = V(X + s * 105, -505 + (s > 0 ? 0 : 20), 545), foot = V(X + s * 105, -500, 95); limb(82, 62, overall)(hip, knee); limb(60, 44, overall)(knee, foot); const sh = M(new T.CapsuleGeometry(42, 150, 6, 14), shoe, foot.x, foot.y + 55, 44); sh.scale.z = 0.95; }
  const torso = new T.Group(); torso.position.set(X, -930, 520); man.add(torso);
  const body = M(new T.CapsuleGeometry(128, 260, 10, 28), shirt, 0, 0, 250, torso); body.rotation.x = Math.PI / 2; body.scale.set(1.18, 1, 0.86);
  const bib = M(new T.CapsuleGeometry(131, 150, 10, 28), overall, 0, 2, 165, torso); bib.rotation.x = Math.PI / 2; bib.scale.set(1.19, 1, 0.88);
  const neck = M(new T.CylinderGeometry(48, 54, 90, 20), skin, 0, 5, 525, torso); neck.rotation.x = Math.PI / 2;
  const headG = new T.Group(); headG.position.set(0, 18, 640); torso.add(headG);
  const hd = M(new T.SphereGeometry(98, 30, 22), skin, 0, 0, 0, headG); hd.scale.set(0.84, 0.95, 1.15);
  const hr = M(new T.SphereGeometry(102, 30, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, 0, -10, 12, headG); hr.rotation.x = Math.PI / 2 + 0.35; hr.scale.set(0.88, 1.12, 0.98);
  const nose = M(new T.SphereGeometry(14, 14, 10), skin, 0, 94, -8, headG); nose.scale.set(0.8, 1, 1.3);
  for (const s of [-1, 1]) { M(new T.SphereGeometry(8, 12, 10), shoe, s * 30, 84, 20, headG); const e = M(new T.SphereGeometry(20, 14, 10), skin, s * 82, -4, 0, headG); e.scale.set(0.4, 0.8, 1.2); }
  const arm = () => { const up = limb(56, 44, shirt), lo = limb(44, 32, skin), hand = M(new T.SphereGeometry(38, 20, 14), skin, 0, 0, 0); hand.scale.set(1, 1.15, 0.85); return { up, lo, hand }; };
  const R = arm(), L = arm(), S = V(0, 0, 0), E = V(0, 0, 0), H = V(0, 0, 0), D = V(0, 0, 0), B = V(0, 0, 0);
  const reach = (A, sh, target, bend) => { const a = 300, b = 285; D.copy(target).sub(sh); let l = Math.min(D.length(), a + b - 2); D.normalize(); const x = (a * a - b * b + l * l) / (2 * l), h = Math.sqrt(Math.max(0, a * a - x * x)); B.copy(bend).addScaledVector(D, -bend.dot(D)).normalize(); E.copy(sh).addScaledVector(D, x).addScaledVector(B, h); H.copy(sh).addScaledVector(D, l); A.up(sh, E); A.lo(E, H); A.hand.position.copy(H); };
  const LOOP = 12.6, TURN = 1.8, s20 = Math.sin(20 * rad), c20 = Math.cos(20 * rad);
  // klíče dráhy tyče: čas, střed nástavce x y z, natočení
  const keys = ([x, y]) => { const m = [x + 290 * s20, y - 290 * c20, 905, 20], pre = [0, -601, 809, 0], k = [[0, x, y, 893, 20], [0.15, x, y, 899, 20], [1.05, ...m], [2.3, ...pre], [2.35, ...pre]];
    for (let i = 0; i < 3; i++) { const q = i * TURN, yy = -526 + i * 7; k.push([2.8 + q, 0, yy, 797, 0], [4.07 + q, 0, yy, 797, 0], [4.32 + q, 0, i < 2 ? yy - 42 : -601, i < 2 ? 801 : 809, 0]); }
    k.push([8.95, ...m], [9.9, x, y, 899, 20], [10.05, x, y, 893, 20], [LOOP, x, y, 893, 20]); return k; };
  const tracks = [keys(HOME[0]), keys(HOME[1])];
  const sample = (k, t) => { let i = 1; while (i < k.length - 1 && t > k[i][0]) i++; const a = k[i - 1], b = k[i], f = ease((t - a[0]) / Math.max(1e-6, b[0] - a[0])); return [1, 2, 3, 4].map(n => a[n] + (b[n] - a[n]) * f); };
  const DROP = [[0, 0, 8, 792], [0.12, 0, 45, 797], [0.55, 0, 335, 757], [0.85, 0, 470, 512]];
  return {
    root, period: LOOP, glass: glassA, sway: 40,
    views: {
      home: { at: [-200, -230, 960], from: [56, 13], r: 4100 }, furnace: { at: [-640, -170, 890], from: [-34, 24], r: 1500 }, man: { at: [-230, -430, 860], from: [58, 19], r: 2750 },
      mould: { at: [0, -10, 800], from: [-24, 17], r: 620 }, cams: { at: [10, 40, 985], from: [20, 10], r: 1350 }, pot: { at: [0, 270, 680], from: [138, 34], r: 1250 },
    },
    update(time) {
      const c = Math.floor(time), t = (time - c) * LOOP, ang = 180 + (t - 2.6) / TURN * 360,
        a = ((ang % 360) + 360) % 360, i = Math.floor(a / 5) % 72, f = a / 5 - Math.floor(a / 5), A = CAMS[i], Bc = CAMS[(i + 1) % 72], v = n => A[n] + (Bc[n] - A[n]) * f;
      shaft.rotation.x = (ang - 180) * rad; pulley.rotation.x = (ang - 180) * 5.5 * rad;
      ram.position.z = -(v(0) - 75); lever.rotation.y = -(v(1) - 4.004) * rad; needle.position.x = -(v(2) + 13.65);
      const w = c % 2, rod = rods[w], other = rods[1 - w], p = sample(tracks[w], t);
      rod.position.set(p[0], p[1], p[2]); rod.rotation.z = p[3] * rad; other.position.set(...HOME[1 - w], 893); other.rotation.z = 20 * rad;
      const cold = clamp((t - 1.2) / 7) * (1 - ramp(t, 9.8, 12)); rod.userData.tip.material.emissiveIntensity = 1.7 - 0.9 * cold; other.userData.tip.material.emissiveIntensity = 1.7;
      press.forEach((g, k) => { 
        const q = t - (3.15 + k * TURN), u = q - 0.92; g.visible = q > 0 && u < 0.9; if (!g.visible) return;
        let n = 1; while (n < DROP.length - 1 && u > DROP[n][0]) n++; const e0 = DROP[n - 1], e1 = DROP[n], h = clamp((u - e0[0]) / (e1[0] - e0[0]));
        g.position.set(0, e0[2] + (e1[2] - e0[2]) * h, e0[3] + (e1[3] - e0[3]) * (n === 3 ? h * h : h)); const co = clamp((q - 0.6) / 1);
        g.userData.m.color.copy(HOT).lerp(glassA.color, co); g.userData.m.emissive.set('#ff5a10'); g.userData.m.emissiveIntensity = 1.4 * (1 - co);
      });
      let got = c * 3; for (let k = 0; k < 3; k++) if (t > 3.15 + k * TURN + 1.8) got++; pile.count = got % 43;
      // ruka: po vrácení tyče přejede k další
      H.set(p[0] - (-20) * Math.sin(p[3] * rad), p[1] - 20 * Math.cos(p[3] * rad), p[2] - 12); const tg = H.clone();
      if (t > 10.05) { const h2 = HOME[1 - w]; tg.lerp(V(h2[0] + 20 * s20, h2[1] - 20 * c20, 881), ramp(t, 10.5, 12.4)); tg.z += 45 * Math.sin(Math.PI * clamp((t - 10.1) / 2.4)); tg.y -= 50 * Math.sin(Math.PI * clamp((t - 10.1) / 2.4)); }
      const lean = clamp((tg.y + 760) / 330), side = clamp((-tg.x - 200) / 330);
      torso.rotation.set(-0.06 - 0.2 * lean, 0, 0.16 * side - 0.12 * (1 - side)); torso.updateMatrix(); headG.rotation.set(-0.3, 0, side * 0.35 - 0.3 * (1 - side));
      S.set(158, 6, 425).applyMatrix4(torso.matrix); reach(R, S.clone(), tg, V(0.55, -0.35, -0.9));
      S.set(-158, 6, 425).applyMatrix4(torso.matrix); reach(L, S.clone(), V(X - 95, -610, 640), V(-0.7, -0.5, -0.3));
      fire.intensity = 0.85 + 0.1 * Math.sin(time * 90) + 0.05 * Math.sin(time * 217);
    },
  };
}
