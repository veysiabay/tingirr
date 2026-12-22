// Üç boyutlu yarış ekranı: Run'ı adımlar, çizer. Oyuncu merkezde durur, dünya akar.
class Game {
  constructor(box) {
    Art.init(); this.box = box; this.mode = 'menu'; this.slow = 0; this.shake = 0; this.acc = 0; this.t = 0; this.cam = { y: 2.2, z: 5.2, ty: 1.35, tz: 0, x: 0 }; this.pool = {}; this.shown = new Map(); this.keys = {}; this.lag = 0; this.level = 0;
    const r = this.r = new T3.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T3.PCFShadowMap; box.appendChild(r.domElement);
    const s = this.scene = new T3.Scene(); s.background = new T3.Color('#f0cf95'); s.fog = new T3.Fog('#f0cf95', 26, 74); this.camera = new T3.PerspectiveCamera(60, 1, 0.1, 120); this.scene.add(this.camera);
    this.sky = new T3.HemisphereLight('#fff6e4', '#a5765a', 2.1); this.sun = new T3.DirectionalLight('#ffe2b0', 2.3); this.sun.position.set(-3.5, 9, 5); this.sun.target.position.set(0, 0, -5); this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.bias = -0.0015; this.sun.shadow.normalBias = 0.03; Object.assign(this.sun.shadow.camera, { left: -6, right: 6, top: 13, bottom: -9, near: 1, far: 34 }); s.add(this.sky, this.sun, this.sun.target);
    this.chunks = []; for (let i = 0; i < 11; i++) { const m = new T3.Mesh(undefined, Art.mat), lit = new T3.Mesh(undefined, Art.lit); m.receiveShadow = true; m.add(lit); m.lit = lit; m.halos = []; m.matrixAutoUpdate = true; m.frustumCulled = lit.frustumCulled = false; s.add(m); this.chunks.push(m); }
    this.coins = new T3.InstancedMesh(Art.coin(), Art.mat, 80); this.coins.castShadow = true; this.coins.frustumCulled = false; s.add(this.coins); this.d = new T3.Object3D(); this.d.position.y = -60; this.d.updateMatrix();
    this.bits = new T3.InstancedMesh(new T3.BoxGeometry(0.11, 0.11, 0.11), new T3.MeshLambertMaterial(), 160); this.bits.frustumCulled = false; this.bitList = []; this.bitCol = new T3.Color(); for (let i = 0; i < 160; i++) this.bits.setColorAt(i, this.bitCol); s.add(this.bits);
    this.want = new T3.SpriteMaterial({ map: this.bubble(), depthWrite: false }); this.tray = Art.tray(); s.add(this.tray); this.dress(0); this.input(); addEventListener('resize', () => this.size()); this.size(); this.reset();
    this.todo = []; Object.keys(KINDS).forEach(k => { if (k !== 'coin') [0.1, 0.3, 0.6, 0.8].forEach(q => this.todo.push(() => { const m = this.fresh(k); m.geometry = Art.thing(k, q); return m; })); }); ZONES.forEach((z, i) => [0, 1].forEach(o => this.todo.push(() => { const c = Art.chunk(i, o), m = new T3.Mesh(c.geo, Art.mat); if (c.lit) m.add(new T3.Mesh(c.lit, Art.lit)); this.scene.add(m); return m; })));
    let last = 0; const loop = ms => { requestAnimationFrame(loop); const dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms; if (!this.paused) { this.tick(dt); this.tune(dt); } }; requestAnimationFrame(loop);
  }
  warm() { // menüdeyken her karede bir modeli üretip ekran kartına yükler: koşarken takılma olmaz
    if (this.warmed) { this.scene.remove(this.warmed); this.warmed = null; } const f = this.todo.shift(); if (!f) return;
    this.warmed = f(); this.warmed.position.y = -60; this.warmed.traverse(o => { o.frustumCulled = false; });
  }
  bubble() { return Art.canvas(128, 144, g => { g.fillStyle = '#fff8ea'; g.strokeStyle = '#3b1d17'; g.lineWidth = 7; g.beginPath(); g.arc(64, 60, 52, 0.72 * Math.PI, 2.28 * Math.PI); g.lineTo(64, 136); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#c33d1c'; g.beginPath(); g.moveTo(42, 34); g.bezierCurveTo(60, 54, 32, 74, 46, 88); g.lineTo(82, 88); g.bezierCurveTo(96, 74, 68, 54, 86, 34); g.fill(); g.lineWidth = 5; g.stroke(); g.fillStyle = '#f4b73a'; g.fillRect(34, 90, 60, 8); }); }
  size() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, [2, 1.5, 1.1, 0.85][this.level])); this.r.setSize(w, h); this.camera.aspect = w / h; this.tall = clamp((w / h - 0.45) / 0.75, 0, 1); }
  tune(dt) { // yavaş cihazda çözünürlüğü ve gölgeyi düşür
    if (this.mode !== 'play' || this.level > 2) return; this.lag = lerp(this.lag, dt, 0.03); this.frames = (this.frames || 0) + 1; if (this.frames > 100 && this.lag > 0.0245) { this.level++; this.frames = 0; this.lag = 0.016; if (this.level === 2) this.sun.castShadow = false; this.size(); }
  }
  input() {
    let id = null, px = 0; const c = this.r.domElement; c.style.touchAction = 'none';
    c.addEventListener('pointerdown', e => { id = e.pointerId; px = e.clientX; if (c.setPointerCapture) try { c.setPointerCapture(id); } catch (x) {} });
    c.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' && e.pointerId !== id) return; const dx = e.clientX - px; px = e.clientX; if (this.mode === 'play' && Math.abs(dx) < 300) { this.run.steer(this.run.tx + dx * 6 / Math.min(innerWidth, 460)); this.moved = (this.moved || 0) + Math.abs(dx); } });
    ['pointerup', 'pointercancel'].forEach(n => c.addEventListener(n, () => { id = null; })); addEventListener('keydown', e => { this.keys[e.key] = true; if (e.key.startsWith('Arrow')) e.preventDefault(); }); addEventListener('keyup', e => { this.keys[e.key] = false; });
  }
  dress(i) { if (this.look === i) return; this.look = i; if (this.hero) this.scene.remove(this.hero); this.hero = Art.hero(LOOKS[i]); this.scene.add(this.hero); }
  reset(at) { this.run = new Run(); if (at) { this.run.pos = at; this.run.next = at + 26; } this.shown.forEach((m, o) => this.hide(o)); this.bitList.length = 0; this.fall = 0; this.slow = 0; this.acc = 0; this.hero.visible = this.tray.visible = true; }
  tick(dt) {
    this.t += dt; const r = this.run; this.slow = Math.max(0, this.slow - dt);
    if (this.mode === 'play') {
      const k = (this.keys.ArrowRight || this.keys.d ? 1 : 0) - (this.keys.ArrowLeft || this.keys.a ? 1 : 0); if (k) { r.steer(r.tx + k * 11 * dt); this.moved = 999; }
      this.acc += dt * (this.slow ? 0.35 : 1); while (this.acc >= 1 / 120) { this.acc -= 1 / 120; r.step(1 / 120); } const ev = r.events.splice(0); ev.forEach(e => { if (this['on_' + e.name]) this['on_' + e.name](e); });
      if (this.app) { this.app.hud(r); this.app.sound.music(1 + Math.min(0.28, r.pos / 6000), r.fever > 0); } if (Math.abs(r.va) > 7 && Math.cos(r.a) > 0.9 && this.t - (this.wh || 0) > 0.3) { this.wh = this.t; this.app.sound.whoosh(Math.abs(r.va)); }
    } else if (this.mode === 'menu') { this.warm(); r.a = Math.sin(this.t * 2.6) * 0.32; } else if (this.mode === 'dead') { this.fall += dt; if (this.fall > 1.1) { this.mode = 'over'; this.app.over(r.over); } }
    this.draw(dt); this.r.render(this.scene, this.camera);
  }
  // --- olaylar ---
  on_coin(e) { this.app.sound.coin(this.run.got); this.burst(e.o.x, 1.1, 0, '#ffd34d', 4, 2.5); }
  on_serve(e) { this.app.sound.serve(this.run.combo, e.far); this.app.float('+' + e.n, this.spot(e.o.x, 2.3, e.o), e.far); this.burst(e.o.x, 1.7, -(e.o.pos - this.run.pos), '#ffd34d', e.far ? 14 : 7, 4); this.app.buzz(12); if (e.far && !this.run.fever) this.app.word('far'); }
  on_tea(e) { this.app.sound.tea(); this.burst(e.o.x, 1, 0, '#d98a3d', 10, 4); this.app.float('+3', this.spot(e.o.x, 1.8, e.o)); }
  on_loop(e) { this.app.sound.loop(); this.slow = 0.45; this.app.word('loop'); this.app.float('+' + e.n, this.spot(this.run.x, 3, null), true); this.app.buzz(30); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28; this.burst(this.run.x + HAND + Math.cos(a) * 1.05, 1.9 + Math.sin(a) * 1.05, 0.7, ['#ffd34d', '#fff1dc', '#ff7a4a'][i % 3], 1, 2.4); } }
  on_spill() { this.app.sound.spill(); this.app.word('spill', true); this.burst(this.run.tipX, 1.9 - Math.cos(this.run.a) * ROPE, 0.7, '#b5301c', 16, 3.4); this.app.buzz(40); }
  on_slip() { this.app.sound.slip(); this.app.word('slip', true); }
  on_miss() {}
  on_crash(e) { this.app.sound.crash(); this.shake = 0.5; this.app.word('crash', true); this.burst(e.o.x, 0.9, -0.5, '#c98a4a', 18, 5.5); this.burst(this.run.tipX, 1, 0.7, '#b5301c', 10, 4); this.app.buzz([40, 40, 60]); }
  on_smash(e) { this.app.sound.smash(); this.shake = 0.25; this.burst(e.o.x, 0.9, -0.5, '#ffb84d', 14, 6); }
  on_fever() { this.app.sound.fever(); this.app.word('fever'); this.shake = 0.3; this.app.buzz([20, 30, 20, 30, 60]); }
  on_dead(e) { this.app.sound.dead(); this.mode = 'dead'; this.fall = 0; this.shake = 0.7; this.burst(this.run.x, 1.1, -0.4, '#c98a4a', 24, 6); this.burst(this.run.tipX, 1.2, 0.6, '#ffe9d2', 14, 5); this.app.buzz(120); }
  spot(x, y, o) { const v = new T3.Vector3(x, y, o ? -(o.pos - this.run.pos) : 0).project(this.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
  burst(x, y, z, c, n, v) { for (let i = 0; i < n; i++) { if (this.bitList.length >= 160) this.bitList.shift(); this.bitList.push({ x, y, z, vx: (Math.random() - 0.5) * v * 1.6, vy: Math.random() * v, vz: (Math.random() - 0.3) * v, t: 0.5 + Math.random() * 0.5, c, r: Math.random() * 6 }); } }

  // --- çizim ---
  draw(dt) {
    const r = this.run; this.street(dt); this.things(); this.actor(dt); this.view(dt);
    if (r.fever && this.mode === 'play' && Math.random() < 0.7) this.burst((Math.random() - 0.5) * 6, 4.5, -3 - Math.random() * 6, ['#ff5d6c', '#ffd34d', '#46d3c0', '#ffffff'][Math.random() * 4 | 0], 1, 1.5);
    const run = this.mode === 'play' ? r.speed : 0; let i = 0; this.bitList = this.bitList.filter(b => (b.t -= dt) > 0); for (const b of this.bitList) { b.vy -= 11 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += (b.vz + run * 0.5) * dt; if (b.y < 0.05) { b.y = 0.05; b.vy *= -0.4; } const d = this.d; d.position.set(b.x, b.y, b.z); d.rotation.set(b.r + b.t * 7, b.t * 9, 0); d.scale.setScalar(Math.min(1, b.t * 2.5)); d.updateMatrix(); this.bits.setMatrixAt(i, d.matrix); this.bits.setColorAt(i++, this.bitCol.set(b.c)); } this.bits.count = i; this.bits.instanceMatrix.needsUpdate = this.bits.instanceColor.needsUpdate = true;
  }
  zone(pos) { return Math.floor(Math.max(0, pos) / ZONE) % ZONES.length; }
  street(dt) {
    const len = Art.LEN(), pos = this.run.pos, first = Math.floor((pos - 10) / len);
    this.chunks.forEach((m, k) => { const i = first + ((k - first) % 11 + 11) % 11, zi = this.zone(i * len), key = i + '/' + zi; m.position.z = pos - i * len; if (m.key === key) return; m.key = key; const c = Art.chunk(zi, ((i % 2) + 2) % 2); m.geometry = c.geo; m.lit.visible = !!c.lit; if (c.lit) m.lit.geometry = c.lit; c.lamps.forEach((l, j) => { let h = m.halos[j]; if (!h) { h = m.halos[j] = new T3.Sprite(Art.glow); m.add(h); } h.visible = true; h.position.set(l[0], l[1], l[2]); h.scale.setScalar(l[3]); }); m.halos.forEach((h, j) => { if (j >= c.lamps.length) h.visible = false; }); });
    const z = ZONES[this.zone(pos + 14)], c = this.bitCol, f = Math.min(1, dt * 1.6), dark = z.goods === 'lamps', hot = this.run.fever > 0; this.scene.fog.color.lerp(c.set(z.fog), this.zoneSet ? f : 1); this.scene.background.copy(this.scene.fog.color); this.zoneSet = true;
    this.sky.intensity = lerp(this.sky.intensity, dark ? 1.75 : 2.1, f); this.sun.intensity = lerp(this.sun.intensity, dark ? 1.3 : z.sky ? 3 : 2.3, f); this.sun.color.lerp(c.set(hot ? '#ffc04d' : dark ? '#ffcf9a' : '#ffe2b0'), f);
    if (this.zoneNow !== z.k) { if (this.zoneNow && this.mode === 'play') this.app.place(z.k); this.zoneNow = z.k; }
  }
  hide(o) { const m = this.shown.get(o); this.shown.delete(o); m.visible = false; (this.pool[m.kind] = this.pool[m.kind] || []).push(m); }
  things() {
    const r = this.run, d = this.d; let n = 0; const alive = new Set();
    for (const o of r.things) {
      const z = -(o.pos - r.pos); if (z < -72) continue;
      if (o.kind === 'coin') { if (!o.gone && n < 80) { d.position.set(o.x, 0.95 + Math.sin(this.t * 3 + o.pos) * 0.07, z); d.rotation.set(0, this.t * 3.4 + o.pos * 0.5, 0); d.scale.setScalar(1); d.updateMatrix(); this.coins.setMatrixAt(n++, d.matrix); } continue; }
      if (o.gone) continue; alive.add(o); let m = this.shown.get(o);
      if (!m) { m = (this.pool[o.kind] || []).pop() || this.fresh(o.kind); m.kind = o.kind; m.geometry = Art.thing(o.kind, o.seed); m.visible = true; m.fly = 0; m.rotation.set(0, 0, 0); m.scale.setScalar(1); this.shown.set(o, m); }
      m.position.set(o.x, 0, z); const t = this.t + o.seed * 9;
      if (o.fly) { m.fly += 0.016; m.position.set(o.x + (o.x < r.x ? -1 : 1) * m.fly * 7, m.fly * 7 - m.fly * m.fly * 9, z - m.fly * 9); m.rotation.set(m.fly * 6, 0, m.fly * 7); }
      else if (o.kind === 'guest') { const s = Math.sign(o.x); m.rotation.y = Math.PI - s * 0.55; m.position.y = o.glad ? Math.abs(Math.sin(t * 9)) * 0.28 : Math.abs(Math.sin(t * 4)) * 0.05; m.rotation.z = o.glad ? 0 : Math.sin(t * 4) * 0.05; m.want.visible = !o.done; m.want.position.y = 2.45 + Math.sin(t * 4) * 0.06; m.cup.visible = !!o.glad; }
      else if (o.kind === 'porter') { m.position.y = Math.abs(Math.sin(t * 7)) * 0.07; m.rotation.z = Math.sin(t * 7) * 0.04; } else if (o.kind === 'crowd') m.position.y = Math.abs(Math.sin(t * 3)) * 0.04;
      else if (o.kind === 'cat' || o.kind === 'cart') { const v = Math.cos(o.t * 1.5); if (o.kind === 'cat') { m.rotation.y = v > 0 ? 0 : Math.PI; m.position.y = Math.abs(Math.sin(t * 9)) * 0.06; } else m.rotation.z = v * 0.03; } else if (o.kind === 'tea') { m.position.y = 0.05 + Math.sin(t * 3) * 0.1; m.rotation.y = t * 1.6; }
    }
    this.shown.forEach((m, o) => { if (!alive.has(o)) this.hide(o); }); this.coins.count = n; this.coins.instanceMatrix.needsUpdate = true;
  }
  fresh(kind) {
    const m = new T3.Mesh(undefined, Art.mat); m.castShadow = kind !== 'soap'; m.receiveShadow = true; this.scene.add(m);
    if (kind === 'guest') { m.want = new T3.Sprite(this.want); m.want.scale.set(0.8, 0.9, 1); m.add(m.want); m.cup = this.tray.cups[0].clone(); m.cup.visible = true; m.cup.position.set(0.5, 1.72, -0.15); m.cup.scale.setScalar(1.4); m.add(m.cup); } if (kind === 'tea') { const h = new T3.Sprite(Art.glow); h.scale.setScalar(2.4); h.position.y = 0.9; m.add(h); } return m;
  }
  actor(dt) {
    const h = this.hero, r = this.run, on = this.mode === 'play', menu = this.mode === 'menu', p = r.pos * 1.45, s = Math.sin(p), stride = on ? 0.95 : 0; const turn = menu ? Math.PI - 0.25 : clamp(-r.vx * 0.05, -0.5, 0.5); this.face = lerp(this.face === undefined ? turn : this.face, turn, Math.min(1, dt * 9));
    h.position.set(r.x, on ? Math.abs(Math.cos(p)) * 0.09 : 0, 0); h.rotation.set(on ? -0.09 : 0, this.face, clamp(-r.vx * 0.03, -0.3, 0.3)); h.legL.rotation.x = s * stride; h.legR.rotation.x = -s * stride; h.armL.rotation.x = on ? -s * 0.9 : Math.sin(this.t * 2) * 0.08; h.armL.rotation.z = -0.18; h.armR.scale.y = 1.2; h.armR.rotation.set(menu ? -0.55 : 0.7, 0, 0); h.body.scale.y = menu ? 1 + Math.sin(this.t * 2.6) * 0.012 : 1;
    h.visible = !(r.safe && on && !r.fever && Math.sin(this.t * 34) > 0.45); const T = this.tray; T.scale.setScalar(1);
    if (menu) { const c = Math.cos(this.face), q = Math.sin(this.face); T.position.set(0.4 * c - 0.4 * q, 2.0, -0.4 * q - 0.4 * c); } else T.position.set(r.x + HAND, 1.9 + h.position.y, 0.73);
    T.rotation.set(0, 0, r.a); T.cups.forEach((c, i) => { c.visible = i < (menu ? MAXTEA : r.teas); });
    if (this.mode === 'dead' || this.mode === 'over') { const f = Math.min(1, this.fall * 2.2); h.rotation.x = -f * 1.45; h.position.y = 0.12 * f + Math.sin(f * 3.14) * 0.35; h.position.z = -f * 0.5; T.position.y = Math.max(ROPE + 0.05 - f * 0.9 + 0.1, 1.9 + Math.sin(f * 3.1) * 1.2 - f * 1.6); T.position.z = 0.73 - f * 1.8; T.rotation.x = f * 5; T.cups.forEach(c => { c.visible = false; }); }
  }
  view(dt) {
    const c = this.cam, r = this.run, menu = this.mode === 'menu', w = this.tall, k = Math.min(1, dt * (menu ? 5 : 4)), hot = r.fever > 0 ? 1 : 0; const goal = menu ? { y: 1.9, z: lerp(6.1, 5, w), ty: lerp(1.05, 1.1, w), tz: 0, x: 0, f: 50 } : { y: lerp(4.5, 3.7, w), z: lerp(7.6, 6.6, w), ty: 1.1, tz: -4.5, x: r.x * lerp(0.72, 0.4, w), f: lerp(66, 56, w) + hot * 5 + (this.slow ? -6 : 0) };
    Object.keys(goal).forEach(n => { c[n] = c[n] === undefined ? goal[n] : lerp(c[n], goal[n], n === 'x' ? Math.min(1, dt * 7) : k); }); this.shake = Math.max(0, this.shake - dt * 1.4); const s = this.shake * 0.35; this.camera.fov = c.f; this.camera.position.set(c.x + (Math.random() - 0.5) * s, c.y + (Math.random() - 0.5) * s, c.z); this.camera.lookAt(c.x * 0.92, c.ty, c.tz); this.camera.updateProjectionMatrix();
  }
  portrait(i, cv) { // dükkân resmi: ana tuvalde çiz, kopyala
    if (!this.studio) { const s = this.studio = new T3.Scene(); s.add(new T3.HemisphereLight('#ffffff', '#c9a98a', 2.4)); const d = new T3.DirectionalLight('#fff2dc', 2.2); d.position.set(2, 4, 5); s.add(d); this.lens = new T3.PerspectiveCamera(30, 1, 0.1, 20); this.lens.position.set(0, 1.35, 3.1); this.lens.lookAt(0, 1.42, 0); }
    const h = Art.hero(LOOKS[i]), q = this.r.getPixelRatio(), n = 200, bg = new T3.Color('#ffe7bd'); h.rotation.y = Math.PI - 0.4; h.armL.rotation.z = -0.2; h.armR.rotation.z = -2.6; this.studio.background = bg; this.studio.add(h); this.r.setViewport(0, 0, n / q, n / q); this.r.setScissor(0, 0, n / q, n / q); this.r.setScissorTest(true); this.r.render(this.studio, this.lens); cv.width = cv.height = n; cv.getContext('2d').drawImage(this.r.domElement, 0, this.r.domElement.height - n, n, n, 0, 0, n, n); this.r.setScissorTest(false); this.r.setViewport(0, 0, innerWidth, innerHeight); this.studio.remove(h);
  }
}
