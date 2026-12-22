// Bütün modeller kodla: renkli ilkel parçalar tek geometride birleşir (az çizim çağrısı)
const T3 = THREE;
// Ufka doğru yol aşağı kıvrılır; gölge haritası (dik izdüşüm) etkilenmez
T3.ShaderChunk.project_vertex = T3.ShaderChunk.project_vertex.replace('gl_Position = projectionMatrix * mvPosition;', 'if (projectionMatrix[2][3] < -0.5) { float bend = max(0.0, -mvPosition.z - 9.0); mvPosition.y -= bend * bend * 0.0021; }\n gl_Position = projectionMatrix * mvPosition;');

class Kit { // parça birleştirici
  constructor() { this.parts = []; }
  add(geo, color, x, y, z, o) {
    o = o || {}; const g = geo.index ? geo.toNonIndexed() : geo.clone(), c = new T3.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3); g.deleteAttribute('uv');
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new T3.BufferAttribute(a, 3));
    const s = o.s || [1, 1, 1], r = o.r || [0, 0, 0]; g.applyMatrix4(new T3.Matrix4().compose(new T3.Vector3(x || 0, y || 0, z || 0), new T3.Quaternion().setFromEuler(new T3.Euler(r[0], r[1], r[2])), new T3.Vector3(s[0], s[1], s[2]))); this.parts.push(g); return this;
  }
  box(c, x, y, z, w, h, d, r) { return this.add(new T3.BoxGeometry(w, h, d), c, x, y, z, { r }); }
  tube(c, x, y, z, r1, r2, h, o, seg) { return this.add(new T3.CylinderGeometry(r1, r2, h, seg || (Math.max(r1, r2) < 0.1 ? 7 : 11)), c, x, y, z, o); }
  ball(c, x, y, z, r, s, seg) { seg = seg || (r < 0.1 ? 7 : r < 0.2 ? 10 : 14); return this.add(new T3.SphereGeometry(r, seg, Math.ceil(seg * 0.6)), c, x, y, z, { s }); }
  cone(c, x, y, z, r, h, o, seg) { return this.add(new T3.ConeGeometry(r, h, seg || 14), c, x, y, z, o); }
  ring(c, x, y, z, r, t, o, arc) { return this.add(new T3.TorusGeometry(r, t, r > 1 ? 6 : 5, r > 1 ? 18 : r > 0.25 ? 16 : 11, arc || Math.PI * 2), c, x, y, z, o); }
  lathe(c, x, y, z, pts, o) { return this.add(new T3.LatheGeometry(pts.map(p => new T3.Vector2(p[0], p[1])), 14), c, x, y, z, o); }
  geo() { return T3.mergeGeometries(this.parts); }
  mesh(mat, shade) { const m = new T3.Mesh(this.geo(), mat || Art.mat); m.castShadow = shade !== false; m.receiveShadow = true; return m; }
}

const ZONES = [ // renkler: duvar, kemer, süs, zemin çifti, sis, tezgâh; mal: dükkânın sattığı
  { k: 'z0', wall: '#e9c98f', arch: '#c8553d', trim: '#2f7f86', floor: ['#d9b98c', '#cfab7a'], fog: '#f0cf95', wood: '#7a4a2c', cloth: ['#c33d3a', '#f4e3c1'], goods: 'rugs' },
  { k: 'z1', wall: '#d9a066', arch: '#5c7a3a', trim: '#e3b23c', floor: ['#c79a68', '#bb8c5a'], fog: '#f3bf7a', wood: '#5f3b24', cloth: ['#4f7d3c', '#f6e7bd'], goods: 'spice' },
  { k: 'z2', wall: '#3f4f86', arch: '#e0a03a', trim: '#46b3a6', floor: ['#6a6794', '#5e5b88'], fog: '#4a4a86', wood: '#3c2c4c', cloth: ['#7a3f8f', '#f0b84a'], goods: 'lamps' },
  { k: 'z3', wall: '#9fc4c0', arch: '#b5652f', trim: '#f2ead6', floor: ['#b8c4bd', '#a9b7b0'], fog: '#cfe2dc', wood: '#6d4a34', cloth: ['#2f7f86', '#f7efdc'], goods: 'copper' },
  { k: 'z4', sky: true, wall: '#f0b79c', arch: '#d06a4e', trim: '#fff1dc', floor: ['#cf7b56', '#c26f4b'], fog: '#f9b48c', wood: '#8a5138', cloth: ['#e8697a', '#fff1dc'], goods: 'pots' }];

const LOOKS = [ // oyuncular: aynı iskelet, farklı kılık
  { k: 'cayci', skin: '#e8b48a', shirt: '#fbf6ea', vest: '#30303f', pants: '#3f4660', hat: 'cap', hatc: '#6b4a3a', tache: '#3a2a22', price: 0 },
  { k: 'nine', skin: '#f0c39c', shirt: '#d8577a', vest: '#7a3f8f', pants: '#4c6fa8', hat: 'scarf', hatc: '#f4c542', price: 250 },
  { k: 'chef', skin: '#c98d62', shirt: '#ffffff', vest: '#ffffff', pants: '#7d8794', hat: 'chef', hatc: '#ffffff', tache: '#22222c', price: 600 },
  { k: 'cat', skin: '#f29a3f', shirt: '#4fa39a', vest: '#2f7f86', pants: '#f29a3f', hat: 'ears', hatc: '#f29a3f', snout: '#fff1dc', price: 1200 },
  { k: 'robot', skin: '#b9c6d2', shirt: '#8fa2b4', vest: '#e2683c', pants: '#6f8193', hat: 'antenna', hatc: '#e2683c', price: 2200 },
  { k: 'penguin', skin: '#2c3550', shirt: '#2c3550', vest: '#f7f3e8', pants: '#2c3550', hat: 'fez', hatc: '#c8342f', snout: '#f5a623', price: 3600 },
  { k: 'astro', skin: '#f1c7a3', shirt: '#eef2f6', vest: '#d5dde6', pants: '#eef2f6', hat: 'helmet', hatc: '#eef2f6', price: 6000 },
  { k: 'gold', skin: '#f3c23c', shirt: '#e8ab22', vest: '#c98a12', pants: '#e8ab22', hat: 'cap', hatc: '#c98a12', tache: '#8a5a08', price: 10000 }];

class Art {
  static init() {
    this.mat = new T3.MeshLambertMaterial({ vertexColors: true, side: T3.DoubleSide }); this.lit = new T3.MeshBasicMaterial({ vertexColors: true, side: T3.DoubleSide });
    this.glow = new T3.SpriteMaterial({ map: this.halo(), blending: T3.AdditiveBlending, depthWrite: false, transparent: true, color: '#ffc46a', opacity: 0.55 }); this.made = {};
  }
  static canvas(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; return t; }
  static halo() { return this.canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(0.35, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }); }
  static once(key, f) { return this.made[key] || (this.made[key] = f()); } // aynı model bir kez üretilir

  // --- insanlar ---
  static head(k, p, y) {
    k.ball(p.skin, 0, y, 0, 0.25, [1, 1.06, 0.96]); [-1, 1].forEach(s => { k.ball('#ffffff', s * 0.09, y + 0.04, -0.2, 0.062); k.ball('#20202a', s * 0.09, y + 0.04, -0.25, 0.034); if (p.hat !== 'ears' && p.hat !== 'antenna') k.ball(p.skin, s * 0.25, y, 0, 0.065); });
    if (p.snout) p.k === 'penguin' ? k.cone(p.snout, 0, y - 0.05, -0.31, 0.07, 0.17, { r: [-Math.PI / 2, 0, 0] }) : k.ball(p.snout, 0, y - 0.07, -0.2, 0.1, [1.2, 0.8, 0.8]).ball('#e0567a', 0, y - 0.03, -0.29, 0.03); else k.ball(p.skin, 0, y - 0.02, -0.26, 0.05);
    if (p.tache) [-1, 1].forEach(s => k.ball(p.tache, s * 0.07, y - 0.09, -0.235, 0.06, [1.5, 0.6, 0.6]));
    const c = p.hatc, h = { cap: () => k.ball(c, 0, y + 0.13, 0.02, 0.27, [1.05, 0.5, 1.05]).tube(c, 0, y + 0.13, -0.2, 0.18, 0.18, 0.035), scarf: () => k.ball(c, 0, y + 0.05, 0.05, 0.285, [1, 1.02, 0.95]).cone(c, 0, y - 0.22, 0.12, 0.2, 0.3), chef: () => k.tube(c, 0, y + 0.27, 0, 0.21, 0.2, 0.2).ball(c, 0, y + 0.42, 0, 0.27, [1, 0.62, 1]),
      ears: () => [-1, 1].forEach(s => k.cone(c, s * 0.15, y + 0.27, 0, 0.1, 0.2, { r: [0, 0, -s * 0.25] })), antenna: () => k.tube('#6f8193', 0, y + 0.34, 0, 0.02, 0.02, 0.2).ball(c, 0, y + 0.46, 0, 0.06), fez: () => k.tube(c, 0, y + 0.32, 0, 0.14, 0.18, 0.22).tube('#20202a', 0.1, y + 0.37, 0.1, 0.02, 0.02, 0.16),
      helmet: () => k.ring(c, 0, y, 0, 0.3, 0.06, { r: [0.15, 0, 0] }).ball(c, 0, y + 0.03, 0.09, 0.31), hair: () => k.ball(c, 0, y + 0.09, 0.05, 0.265, [1.03, 0.85, 1]) }; h[p.hat](); return k;
  }
  static torso(k, p) { k.tube(p.shirt, 0, 1.02, 0, 0.2, 0.26, 0.56).ball(p.shirt, 0, 1.28, 0, 0.21, [1.1, 0.6, 0.9]); k.tube(p.vest, 0, 1.03, 0.015, 0.215, 0.272, 0.46).box(p.shirt, 0, 1.05, -0.245, 0.13, 0.42, 0.06); return k; }
  static hero(p) { // oynar parçalı koşucu
    const g = new T3.Group(), limb = (x, y, f) => { const o = new T3.Group(), k = new Kit(); f(k); o.add(k.mesh()); o.position.set(x, y, 0); g.add(o); return o; }, foot = p.k === 'penguin' ? '#f5a623' : '#2a2430';
    const body = new Kit(); this.torso(body, p); this.head(body, p, 1.6); if (p.hat === 'ears') body.tube(p.skin, 0, 0.98, 0.42, 0.035, 0.05, 0.5, { r: [0.9, 0, 0] }); if (p.k === 'astro') body.box('#c9d2dc', 0, 1.08, 0.32, 0.4, 0.5, 0.2); g.add(g.body = body.mesh());
    [-1, 1].forEach(s => { g[s < 0 ? 'legL' : 'legR'] = limb(s * 0.12, 0.76, k => k.tube(p.pants, 0, -0.32, 0, 0.11, 0.085, 0.64).ball(foot, 0, -0.66, -0.06, 0.11, [0.95, 0.75, 1.5])); });
    g.armL = limb(-0.27, 1.27, k => k.tube(p.shirt, 0, -0.22, 0, 0.075, 0.065, 0.46).ball(p.skin, 0, -0.48, 0, 0.08));
    g.armR = limb(0.27, 1.27, k => k.tube(p.shirt, 0.06, 0.38, 0.06, 0.062, 0.078, 0.78, { r: [0.12, 0, -0.16] }).ball(p.skin, 0.13, 0.8, 0.12, 0.085)); return g;
  }
  static person(i) { // müşteri ve kalabalık: dört hazır tip
    return this.once('p' + i, () => { const P = [{ skin: '#e2a97e', shirt: '#4c7fb8', vest: '#4c7fb8', pants: '#454b66', hat: 'hair', hatc: '#3a2a22' }, { skin: '#f0c7a0', shirt: '#e8834a', vest: '#e8834a', pants: '#5b4a75', hat: 'scarf', hatc: '#4aa89a' }, { skin: '#a8704a', shirt: '#5a9e5f', vest: '#3f7a48', pants: '#3c3c4e', hat: 'cap', hatc: '#d9c7a0', tache: '#4a3a30' }, { skin: '#eec09a', shirt: '#c94f7c', vest: '#c94f7c', pants: '#3f5a86', hat: 'hair', hatc: '#c98a3a' }][i], k = new Kit();
      this.torso(k, P); this.head(k, P, 1.6); [-1, 1].forEach(s => k.tube(P.pants, s * 0.12, 0.4, 0, 0.11, 0.09, 0.8).ball('#2a2430', s * 0.12, 0.08, -0.05, 0.11, [0.95, 0.75, 1.5])); k.tube(P.shirt, -0.33, 1.05, 0, 0.065, 0.07, 0.5, { r: [0, 0, -0.25] }).ball(P.skin, -0.39, 0.8, 0, 0.075); k.tube(P.shirt, 0.36, 1.42, -0.08, 0.06, 0.07, 0.5, { r: [-0.3, 0, -0.5] }).ball(P.skin, 0.5, 1.65, -0.15, 0.08); return k.geo(); });
  }

  // --- engeller ve toplananlar ---
  static thing(kind, seed) {
    const n = Math.floor(seed * 4), key = kind + (kind === 'crate' || kind === 'crowd' || kind === 'cat' ? n : ''); if (kind === 'guest') return this.person(n);
    return this.once(key, () => { const k = new Kit(); this['_' + kind](k, n); return k.geo(); });
  }
  static _crate(k, n) {
    const w = '#a8703f', d = '#7d4f2a', slat = (x, y, z, s) => { k.box(w, x, y, z, s, s * 0.62, s * 0.8); [-1, 1].forEach(q => k.box(d, x + q * s * 0.44, y, z, s * 0.1, s * 0.66, s * 0.86).box(d, x, y + q * s * 0.24, z, s * 1.02, s * 0.07, s * 0.84)); };
    slat(0, 0.34, 0, 1.08); const fruit = ['#f28c28', '#d83a3a', '#8bbf3f', '#f2c12e'][n]; if (n === 3) { slat(0.08, 0.98, 0.02, 0.9); } for (let i = 0; i < 9; i++) k.ball(fruit, (i % 3 - 1) * 0.29 + 0.02, (n === 3 ? 1.3 : 0.74) + (i === 4 ? 0.12 : 0), ((i / 3 | 0) - 1) * 0.25, 0.165, null, 9);
  }
  static _crowd(k, n) { [0, 1, 2].forEach(i => { const g = this.person((n + i) % 4).clone(); g.rotateY([0.35, 0, -0.35][i] + Math.PI * (n % 2)); g.translate((i - 1) * 0.78, 0, i === 1 ? 0.12 : 0); k.parts.push(g); }); k.tube('#30303f', 0.1, 1.9, -0.5, 0.014, 0.014, 0.9, { r: [1, 0, 0] }).box('#20202a', 0.1, 2.16, -0.88, 0.3, 0.17, 0.03).box('#8fd3ff', 0.1, 2.16, -0.862, 0.25, 0.13, 0.01); }
  static _porter(k) { const g = this.person(2).clone(); g.rotateY(Math.PI); k.parts.push(g); [['#b8322e', 0], ['#2f6f8f', 1], ['#d9a441', 2]].forEach(([c, i]) => { const x = (i - 1) * 0.29, y = 1.98 + (i === 1 ? 0.24 : 0); k.tube(c, x, y, 0, 0.17, 0.17, 1.7, { r: [Math.PI / 2, 0, 0] }); [-0.72, -0.5, 0.5, 0.72].forEach(z => k.tube('#fff1d0', x, y, z, 0.175, 0.175, 0.06, { r: [Math.PI / 2, 0, 0] })); }); }
  static _cart(k) { k.box('#c8342f', 0, 0.72, 0, 1.4, 0.5, 0.75).box('#ffd36a', 0, 0.98, 0, 1.46, 0.06, 0.82).box('#ffd36a', 0, 0.5, 0, 1.46, 0.05, 0.8); [-1, 1].forEach(s => { k.ring('#3a2a22', s * 0.42, 0.28, -0.36, 0.23, 0.045).ring('#3a2a22', s * 0.42, 0.28, 0.36, 0.23, 0.045).tube('#ffd36a', s * 0.42, 0.28, 0, 0.04, 0.04, 0.8, { r: [Math.PI / 2, 0, 0] }).tube('#fff1dc', s * 0.64, 1.45, 0, 0.03, 0.03, 0.95); for (let j = 0; j < 4; j++) k.ring('#c9803a', s * 0.33, 1.06 + j * 0.09, 0, 0.17, 0.06, { r: [Math.PI / 2 + 0.1 * j, 0, 0] }); }); for (let i = 0; i < 6; i++) k.box(i % 2 ? '#fff1dc' : '#c8342f', (i - 2.5) * 0.27, 1.95, 0, 0.27, 0.06, 1); }
  static _cat(k, n) { const c = ['#f0953c', '#4a4552', '#f4ead8', '#a99a8c'][n]; k.ball(c, 0, 0.3, 0, 0.22, [1.45, 0.9, 0.85]).ball(c, 0.33, 0.5, 0, 0.18).tube(c, -0.38, 0.55, 0, 0.03, 0.045, 0.5, { r: [0, 0, 0.35] }).ball('#fff', 0.45, 0.45, 0, 0.075); [-1, 1].forEach(s => { k.cone(c, 0.32, 0.69, s * 0.09, 0.065, 0.14).ball('#2a2a33', 0.47, 0.54, s * 0.07, 0.03).tube(c, 0.18, 0.1, s * 0.1, 0.045, 0.045, 0.24).tube(c, -0.2, 0.1, s * 0.1, 0.045, 0.045, 0.24); }); }
  static _soap(k) { k.add(new T3.CircleGeometry(0.75, 26), '#7fd0e8', 0, 0.025, 0, { r: [-Math.PI / 2, 0, 0], s: [1, 0.85, 1] }).add(new T3.CircleGeometry(0.5, 22), '#b9ebf7', 0.08, 0.032, 0.05, { r: [-Math.PI / 2, 0, 0], s: [1, 0.7, 1] }); [[0.3, 0.2, 0.1], [-0.35, 0.05, 0.13], [0.05, -0.3, 0.09], [-0.1, 0.25, 0.07], [0.5, -0.1, 0.08]].forEach(b => k.ball('#eefbff', b[0], b[2] * 0.7, b[1], b[2], null, 9)); }
  static _tea(k) { const c = '#d98a3d', b = '#f0b35e'; k.lathe(c, 0, 0.55, 0, [[0.001, 0], [0.24, 0], [0.32, 0.16], [0.3, 0.36], [0.16, 0.46], [0.001, 0.48]]).lathe('#fff4e0', 0, 1.0, 0, [[0.001, 0], [0.15, 0], [0.21, 0.12], [0.18, 0.24], [0.08, 0.3], [0.001, 0.31]]).ball('#c8342f', 0, 1.35, 0, 0.055).tube(c, 0.36, 0.84, 0, 0.03, 0.06, 0.34, { r: [0, 0, -0.8] }).tube('#fff4e0', 0.24, 1.18, 0, 0.02, 0.04, 0.22, { r: [0, 0, -0.8] }).ring(b, -0.3, 0.8, 0, 0.15, 0.035).ring('#fff4e0', -0.2, 1.14, 0, 0.09, 0.024).ring(b, 0, 0.73, 0, 0.32, 0.025, { r: [Math.PI / 2, 0, 0] }); }
  static coin() { return this.once('coin', () => new Kit().tube('#ffc93c', 0, 0, 0, 0.24, 0.24, 0.07, { r: [Math.PI / 2, 0, 0] }, 18).ring('#e89b16', 0, 0, 0.035, 0.19, 0.025).ring('#e89b16', 0, 0, -0.035, 0.19, 0.025).box('#e89b16', 0, 0, 0, 0.06, 0.2, 0.1).geo()); }

  // --- askılı tepsi: asılma noktası (0,0), tepsi -ROPE ---
  static tray() {
    const g = new T3.Group(), k = new Kit(), c = '#e6a03c', d = '#b8701f'; k.tube(c, 0, -ROPE, 0, 0.5, 0.46, 0.035, null, 26).ring(d, 0, -ROPE + 0.03, 0, 0.5, 0.03, { r: [Math.PI / 2, 0, 0] }).ring(d, 0, 0, 0, 0.07, 0.022).ball('#c8342f', 0, -0.1, 0, 0.05);
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, x = Math.cos(a) * 0.48, z = Math.sin(a) * 0.48, v = new T3.Vector3(x, -ROPE + 0.12, z), q = new T3.Quaternion().setFromUnitVectors(new T3.Vector3(0, 1, 0), v.clone().normalize()), e = new T3.Euler().setFromQuaternion(q); k.tube(d, x / 2, -ROPE / 2 + 0.03, z / 2, 0.017, 0.017, ROPE - 0.02, { r: [e.x, e.y, e.z] }, 7); } g.add(k.mesh());
    const cup = new Kit().tube('#fff', 0, 0.012, 0, 0.105, 0.075, 0.02).lathe('#b5301c', 0, 0.02, 0, [[0.001, 0], [0.05, 0.005], [0.068, 0.05], [0.05, 0.1], [0.062, 0.15], [0.001, 0.15]]).lathe('#ffe9d2', 0, 0.02, 0, [[0.063, 0.15], [0.074, 0.19]]).geo();
    g.cups = []; for (let i = 0; i < MAXTEA; i++) { const a = i * 1.257, m = new T3.Mesh(cup, this.mat); m.castShadow = true; i ? m.position.set(Math.cos(a) * 0.3, -ROPE + 0.02, Math.sin(a) * 0.3) : m.position.set(0, -ROPE + 0.02, 0); g.add(m); g.cups.push(m); } return g;
  }

  // --- çarşı dilimi (8 m) ---
  static LEN() { return 8; }
  static chunk(zi, odd) { return this.once('c' + zi + odd, () => this.build(ZONES[zi], odd)); }
  static build(z, odd) {
    const k = new Kit(), L = new Kit(), lamps = [], len = 8;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) k.box(z.floor[(i + j) % 2], (i - 1.5) * 1.5, -0.05, -(j + 0.5) * 2, 1.49, 0.1, 1.99); [-1, 1].forEach(s => k.box(z.trim, s * 3.05, -0.045, -4, 0.12, 0.11, len));
    [-1, 1].forEach(s => { k.box(z.wall, s * 4.75, z.sky ? 0.6 : 2.1, -4, 0.3, z.sky ? 1.2 : 4.3, len); [0, 1].forEach(j => this.stall(k, L, z, s, -2.1 - j * 3.9, (j + odd + (s > 0 ? 1 : 0)) % 2)); });
    if (!z.sky) { // tonoz, kemer, pencere, avize
      const half = new T3.CylinderGeometry(4.6, 4.6, len, 20, 1, true, -Math.PI / 2, Math.PI); k.add(half, z.wall, 0, 4.1, -4, { r: [-Math.PI / 2, 0, 0], s: [1, 1, 0.62] }); [0, -4].forEach(q => { k.ring(z.arch, 0, 4.1, q - 0.2, 4.5, 0.2, { s: [1, 0.62, 1] }, Math.PI).ring(z.trim, 0, 4.1, q - 0.2, 4.28, 0.06, { s: [1, 0.62, 1.6] }, Math.PI); [-1, 1].forEach(s => k.box(z.arch, s * 4.45, 2, q - 0.2, 0.45, 4.2, 0.5).box(z.trim, s * 4.45, 3.95, q - 0.2, 0.62, 0.22, 0.66)); });
      [-2.1, -6.1].forEach(q => { L.box('#fff3cf', 0, 6.88, q, 0.9, 0.04, 1.7); k.box(z.trim, 0, 6.9, q, 1.15, 0.03, 1.95); }); [[-2.2, 5.3, -2.2], [2.2, 5.3, -6.2]].forEach(p => this.lamp(k, L, lamps, p, odd ? '#ff9b54' : '#ffd27a', 1.1, 1));
      if (z.goods === 'lamps') for (let i = 0; i < 8; i++) this.lamp(k, L, lamps, [(i % 4 - 1.5) * 1.55, 5.25 + (i * 7 % 5) * 0.13 - Math.abs(i % 4 - 1.5) * 0.3, -0.7 - i * 0.95], ['#ff5d6c', '#46d3c0', '#ffc14d', '#a57bff'][i % 4], 1.2, 1);
    } else { [-1, 1].forEach(s => { k.box(z.trim, s * 4.75, 1.24, -4, 0.42, 0.1, len); const x = s * (7.6 + odd); k.ball(odd ? '#8fb6c2' : '#d98a6a', x, 0.4, -4, 2.4, [1, 0.95, 1], 18).tube('#ffd36a', x, 2.95, -4, 0.03, 0.05, 0.8).box('#fff1dc', x, -1, -4, 5, 2.6, 5); if (odd === (s > 0 ? 1 : 0)) { k.tube('#fff1dc', s * 12.5, 3.6, -5, 0.42, 0.52, 9).tube('#fff1dc', s * 12.5, 6, -5, 0.72, 0.6, 0.3).cone('#6f97a6', s * 12.5, 9.3, -5, 0.5, 2.4); } }); // çamaşır ve bayraklar
      for (let i = 0; i < 9; i++) k.box(['#c33d3a', '#f4c542', '#2f7f86', '#fff1dc'][i % 4], (i - 4) * 0.95, 6.3 - Math.sin(i / 8 * Math.PI) * 0.45, -4, 0.4, 0.44, 0.02); [-1, 1].forEach(s => k.tube(z.wood, s * 4.4, 3.2, -4, 0.06, 0.06, 6.6)); }
    return { geo: k.geo(), lit: L.parts.length ? L.geo() : null, lamps };
  }
  static lamp(k, L, lamps, p, c, top, small) { const r = small ? 0.17 : 0.25; k.tube('#5a3d22', p[0], p[1] + top / 2, p[2], 0.015, 0.015, top, null, 5).cone('#c98a2e', p[0], p[1] + r + 0.05, p[2], r * 0.7, 0.16); L.ball(c, p[0], p[1], p[2], r, [1, 1.15, 1]); k.ring('#c98a2e', p[0], p[1], p[2], r * 1.02, 0.018, { r: [Math.PI / 2, 0, 0] }).cone('#c98a2e', p[0], p[1] - r - 0.1, p[2], 0.05, 0.14, { r: [Math.PI, 0, 0] }); lamps.push([p[0], p[1], p[2], r * 6, c]); }
  static stall(k, L, z, s, at, alt) { // tezgâh + tente + mal; s: yan
    const x = s * 3.95, W = 3.1; k.box(z.wood, x, 0.42, at, 0.95, 0.84, W).box(z.trim, x - s * 0.03, 0.87, at, 1.08, 0.08, W + 0.1); for (let i = 0; i < 5; i++) k.box(z.cloth[1], x - s * 0.485, 0.42, at + (i - 2) * 0.6, 0.02, 0.5, 0.4);
    for (let i = 0; i < 8; i++) { const q = at + (i - 3.5) * W / 8; k.box(z.cloth[(i + alt) % 2], x - s * 0.12, 2.72, q, 1.5, 0.05, W / 8, [0, 0, s * 0.33]).tube(z.cloth[(i + alt) % 2], x - s * 0.83, 2.42, q, W / 16, W / 16, 0.04, { r: [0, 0, Math.PI / 2] }, 12); }
    const top = 0.91, cols = ['#c33d3a', '#2f6f8f', '#d9a441', '#5a8f4e', '#7a3f8f', '#e8834a'];
    if (z.goods === 'rugs') { if (alt) for (let i = 0; i < 6; i++) { k.tube(cols[i], x, top + 0.17 + (i > 3 ? 0.3 : 0), at + (i > 3 ? i - 4.5 : i - 1.5) * 0.62, 0.17, 0.17, 0.85, { r: [0, 0, Math.PI / 2] }).tube('#fff1d0', x - s * 0.3, top + 0.17 + (i > 3 ? 0.3 : 0), at + (i > 3 ? i - 4.5 : i - 1.5) * 0.62, 0.175, 0.175, 0.08, { r: [0, 0, Math.PI / 2] }); } else for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) k.box(cols[(i + j * 2) % 6], x, top + 0.07 + j * 0.13, at + (i - 1.5) * 0.74, 0.8, 0.11, 0.62); [0, 1].forEach(i => { const c = cols[(i * 2 + alt) % 6], q = at + (i - 0.5) * 1.4; k.box(c, s * 4.56, 1.85, q, 0.05, 1.5, 1.1).box('#f4e3c1', s * 4.53, 1.85, q, 0.05, 1.2, 0.8).box(cols[(i * 2 + alt + 1) % 6], s * 4.5, 1.85, q, 0.05, 0.8, 0.5, [Math.PI / 4, 0, 0]); }); }
    else if (z.goods === 'spice') for (let i = 0; i < 4; i++) { const q = at + (i - 1.5) * 0.74; k.tube('#d8c19a', x, top + 0.14, q, 0.31, 0.26, 0.3).cone(['#d8431f', '#f0b41e', '#8a9a3a', '#a8562a', '#f27c1e', '#c22f4a'][(i + alt * 3) % 6], x, top + 0.47, q, 0.29, 0.42); if (i % 2) for (let j = 0; j < 5; j++) k.cone('#c8241f', s * 4.3, 2.15 - j * 0.16, q, 0.09, 0.2, { r: [Math.PI, 0, 0] }, 7); }
    else if (z.goods === 'lamps') for (let i = 0; i < 4; i++) { const q = at + (i - 1.5) * 0.74, c = ['#ff7a5c', '#4fd6c4', '#ffd15c', '#b48aff'][(i + alt) % 4]; k.tube('#c98a2e', x, top + 0.12, q, 0.04, 0.13, 0.24); L.ball(c, x, top + 0.42, q, 0.2); k.ring('#c98a2e', x, top + 0.42, q, 0.2, 0.02); }
    else if (z.goods === 'copper') for (let i = 0; i < 4; i++) { const q = at + (i - 1.5) * 0.74, c = ['#d9803a', '#e8a84c', '#c56a2c'][(i + alt) % 3]; k.lathe(c, x, top, q, [[0.001, 0], [0.18, 0], [0.26, 0.2], [0.1, 0.42], [0.13, 0.6]]).ring(c, x, top + 0.38, q + 0.22, 0.1, 0.022, { r: [0, Math.PI / 2, 0] }); k.tube('#e0924a', s * 4.52, 1.95, q, 0.3, 0.3, 0.05, { r: [0, 0, Math.PI / 2] }, 18).tube('#b8641f', s * 4.49, 1.95, q, 0.14, 0.14, 0.05, { r: [0, 0, Math.PI / 2] }, 14); }
    else for (let i = 0; i < 4; i++) { const q = at + (i - 1.5) * 0.74; k.tube('#c8603a', x, top + 0.16, q, 0.22, 0.16, 0.32).ball('#4f8f4a', x, top + 0.45, q, 0.25, [1, 0.8, 1], 9); for (let j = 0; j < 4; j++) k.ball(['#ff5d6c', '#ffd15c', '#ffffff', '#c77bff'][(i + alt) % 4], x + Math.cos(j * 1.6) * 0.18, top + 0.6, q + Math.sin(j * 1.6) * 0.18, 0.07, null, 7); }
  }
}
