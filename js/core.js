// Kurallar: çizimden bağımsız, Node'da botla ölçülebilir. Birim: metre, saniye, radyan.
const HALF = 2.3, HAND = 0.4, ROPE = 1.05, MAXTEA = 6, FEVER = 6, ZONE = 260;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const KINDS = { // w: yarım genişlik, d: yarım derinlik, hit: çarpılır
  crate: { w: 0.55, d: 0.45, hit: 1 }, crowd: { w: 1.15, d: 0.35, hit: 1 }, porter: { w: 0.5, d: 0.4, hit: 1, v: -2.2 }, cart: { w: 0.7, d: 0.45, hit: 1, sweep: 1.3 }, cat: { w: 0.3, d: 0.3, hit: 1, sweep: 0.7 },
  soap: { w: 0.7, d: 0.7 }, tea: { w: 0.5, d: 0.5 }, coin: { w: 0.32, d: 0.45 }, guest: { w: 0.85, d: 1.3 } };

class Thing {
  constructor(kind, pos, x, extra) { this.kind = kind; this.k = KINDS[kind]; this.pos = pos; this.x = this.x0 = x; this.t = Math.random() * 6; this.done = false; this.seed = Math.random(); Object.assign(this, extra); }
  move(dt, near) { this.t += dt; if (this.k.v && near) this.pos += this.k.v * dt; if (this.k.sweep) this.x = this.x0 + Math.sin(this.t * 1.5) * this.k.sweep; }
  get reach() { return this.k.w + (this.k.sweep || 0); } // yol ararken kapladığı en geniş alan
}

class Run {
  constructor(rand) {
    this.rand = rand || Math.random; this.pos = 0; this.time = 0; this.x = 0; this.tx = 0; this.vx = 0; this.a = 0; this.va = 0; this.spun = 0;
    this.teas = 4; this.got = 0; this.combo = 0; this.guests = 0; this.loops = 0; this.fevers = 0; this.meter = 0; this.fever = 0; this.safe = 0; this.slip = 0; this.wet = 0; this.stun = 0;
    this.things = []; this.events = []; this.next = 26; this.gap = 0; this.side = 1; this.sinceTea = 0; this.over = null; this.revived = false;
  }
  get metres() { return Math.floor(this.pos); }
  get speed() { return (7.5 + 10 * (1 - Math.exp(-this.pos / 750))) * (this.stun > 0 ? 0.55 : 1) * (this.fever ? 1.15 : 1); }
  get tipX() { return this.x + HAND + Math.sin(this.a) * ROPE; }
  get mult() { return 1 + Math.min(4, Math.floor(this.combo / 5)); }
  say(name, data) { this.events.push(Object.assign({ name }, data)); }
  steer(x) { this.tx = clamp(x, -HALF, HALF); }
  pay(n, x) { const v = n * (this.fever ? 2 : 1); this.got += v; return v; }

  step(dt) { // dt küçük ve sabit olmalı (1/120)
    if (this.over) return;
    this.time += dt; this.pos += this.speed * dt;
    ['safe', 'slip', 'wet', 'stun'].forEach(k => { this[k] = Math.max(0, this[k] - dt); });
    if (this.fever) { this.fever = Math.max(0, this.fever - dt); if (!this.fever) { this.safe = 1.2; this.say('feverEnd'); } }
    const k = this.slip ? 26 : 150, c = this.slip ? 4 : 23, ax = clamp((this.tx - this.x) * k - this.vx * c, -110, 110);
    this.vx += ax * dt; this.x += this.vx * dt; if (Math.abs(this.x) > HALF) { this.x = clamp(this.x, -HALF, HALF); this.vx = 0; }
    this.swing(ax, dt); this.spawn(); this.meet(dt);
  }
  swing(ax, dt) { // gerçek sarkaç: el yana ivmelenince tepsi savrulur; ip gevşerse çay dökülür
    const g = 13; this.va += (-g * Math.sin(this.a) - ax * 0.42 * Math.cos(this.a)) / ROPE * dt - this.va * 0.55 * dt; this.va = clamp(this.va, -13, 13);
    const da = this.va * dt; this.a += da; this.spun = this.spun * da < 0 && Math.abs(this.a) < 1.6 ? 0 : this.spun; this.spun += da;
    if (Math.abs(this.a) > Math.PI) { this.a -= Math.sign(this.a) * 2 * Math.PI; this.turned = true; }
    const pull = this.va * this.va * ROPE + g * Math.cos(this.a);
    if (this.turned && Math.abs(this.a) < 0.7) { this.turned = false; this.loop(); }
    if (pull < 0 && !this.wet && !this.fever) { this.wet = 0.8; this.turned = false; this.va *= 0.35; if (this.teas) { this.lose(1); this.say('spill'); } }
  }
  loop() { this.loops++; this.combo += 2; this.teas = Math.min(MAXTEA, this.teas + 1); this.say('loop', { n: this.pay(10 * this.mult) }); this.heat(0.3); }
  heat(n) { if (this.fever) return; this.meter += n; if (this.meter >= 1) { this.meter = 0; this.fever = FEVER; this.fevers++; this.teas = MAXTEA; this.say('fever'); } }
  lose(n) { this.teas = Math.max(0, this.teas - n); this.combo = 0; }

  meet(dt) {
    for (const o of this.things) {
      const near = o.pos - this.pos; o.move(dt, near < 45); if (o.done || near > 2) continue;
      const k = o.k, dx = Math.abs(o.x - this.x), tip = Math.abs(o.x - this.tipX);
      if (o.kind === 'guest') { if (Math.abs(near) < k.d && (tip < k.w || this.fever)) this.serve(o); else if (near < -k.d) { o.done = true; if (this.teas) this.say('miss', { o }); } continue; }
      if (Math.abs(near) > k.d + 0.15) continue;
      if (o.kind === 'coin') { if (dx < k.w + 0.35 || (tip < 0.6 && Math.cos(this.a) < 2) || this.fever) { o.done = o.gone = true; this.say('coin', { o, n: this.pay(1) }); } }
      else if (o.kind === 'tea') { if (dx < k.w + 0.3 || tip < 0.6) { o.done = o.gone = true; this.teas = Math.min(MAXTEA, this.teas + 3); this.say('tea', { o }); } }
      else if (dx < k.w + 0.18) {
        o.done = true;
        if (o.kind === 'soap') { if (!this.fever) { this.slip = 1.1; this.va += this.vx > 0 ? -3.2 : 3.2; this.say('slip', { o }); } }
        else if (this.fever) { o.fly = true; this.say('smash', { o, n: this.pay(3) }); }
        else if (!this.safe) this.crash(o);
      }
    }
    if (this.things.length && this.things[0].pos < this.pos - 9) this.things = this.things.filter(o => o.pos > this.pos - 8);
  }
  serve(o) {
    if (!this.teas && !this.fever) return; o.done = true; o.glad = true; if (!this.fever) this.teas--; this.guests++; this.combo++;
    const far = Math.abs(o.x - this.x) > 1.7, n = this.pay((far ? 6 : 3) * this.mult); this.say('serve', { o, n, far }); this.heat(far ? 0.12 : 0.07);
  }
  crash(o) {
    if (!this.teas) { this.over = o.kind; this.say('dead', { o }); return; }
    this.lose(2); this.safe = 1.7; this.stun = 0.6; this.va += (this.x < o.x ? -1 : 1) * 3; o.fly = true; this.say('crash', { o });
  }
  revive() { this.over = null; this.revived = true; this.teas = 4; this.safe = 3; this.things = this.things.filter(o => o.pos > this.pos + 14 || !o.k.hit); }

  add(kind, pos, x, extra) { const o = new Thing(kind, pos, x, extra); this.things.push(o); return o; }
  spawn() { while (this.next < this.pos + 78) this.row(this.next); }
  row(pos) { // her sırada geçilebilir bir boşluk vardır ve bir öncekine yetişilebilir uzaklıktadır
    const r = this.rand, lvl = clamp(pos / 950, 0, 1), hot = r(), step = lerp(10.5, 9.4, lvl);
    this.gap = clamp(this.gap + (r() - 0.5) * lerp(2.8, 4.6, lvl), -HALF + 0.3, HALF - 0.3);
    const free = lerp(0.9, 0.32, lvl), fits = (kind, x) => Math.abs(x - this.gap) > KINDS[kind].w + (KINDS[kind].sweep || 0) + free, bag = ['crate', 'crate'];
    if (pos > 70) bag.push('porter', 'crowd'); if (pos > 130) bag.push('cat', 'soap'); if (pos > 200) bag.push('cart', 'porter', 'crowd');
    let put = 0; const want = pos < 60 ? 1 : 1 + (r() < lerp(0.4, 1, lvl) ? 1 : 0) + (r() < lvl * 0.7 ? 1 : 0);
    for (let i = 0; i < 24 && put < want; i++) {
      const kind = bag[Math.floor(r() * bag.length)], x = lerp(-HALF, HALF, r()), z = pos + (r() - 0.5) * 1.5; if (!fits(kind, x) || this.things.some(o => o.k.hit && Math.abs(o.pos - z) < 2.5 && Math.abs(o.x0 - x) < o.reach + KINDS[kind].w + (KINDS[kind].sweep || 0))) continue;
      const v = KINDS[kind].v; this.add(kind, z, x, v ? { pos: z + 7 } : null); put++; if (kind === 'cart') break;
    }
    this.sinceTea += step;
    if (this.sinceTea > lerp(70, 120, lvl)) { this.sinceTea = 0; this.add('tea', pos + step / 2, clamp(this.gap + (r() - 0.5), -HALF + 0.4, HALF - 0.4)); }
    else if (hot < 0.5) for (let i = 0; i < 5; i++) this.add('coin', pos + step * 0.28 + i * 1.15, clamp(this.gap + Math.sin(i * 0.8) * 0.7 * this.side, -HALF, HALF));
    if (pos > 30 && r() < 0.85) { if (r() < 0.65) this.side = -this.side; this.add('guest', pos + step * (0.3 + r() * 0.4), this.side * 3.0); }
    this.things.sort((a, b) => a.pos - b.pos); this.next += step;
  }
}
if (typeof module !== 'undefined') module.exports = { Run, Thing, KINDS, HALF, HAND, ROPE, MAXTEA, ZONE, clamp, lerp };
