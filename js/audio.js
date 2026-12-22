// Bütün sesler kodla üretilir (dosya yok)
class Sound {
  constructor(store) { this.store = store; this.acc = 0; this.step = 0; this.nextT = 0; }
  get on() { return this.store.d.sound; }
  wake() { // tarayıcı sesi ilk dokunuştan sonra açar
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      const c = this.ctx = new C(); this.out = c.createGain(); this.out.connect(c.destination); this.level();
      this.noise = c.createBuffer(1, c.sampleRate / 2, c.sampleRate); const a = this.noise.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  level() { if (this.out) this.out.gain.value = this.on ? 0.6 : 0; }
  toggle() { this.store.d.sound = !this.on; this.store.save(); this.wake(); this.level(); }
  quiet(m) { if (this.ctx) m ? this.ctx.suspend() : this.ctx.resume(); } // reklam ve arka planda
  tone(f, len, type, vol, at, to) {
    if (!this.ctx || !this.on) return; const c = this.ctx, t = at || c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + len);
  }
  hiss(f, len, vol, q, at) {
    if (!this.ctx || !this.on) return; const c = this.ctx, t = at || c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q || 1; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len);
    s.connect(b); b.connect(g); g.connect(this.out); s.start(t, Math.random() * 0.3, len + 0.02);
  }
  at(d) { return this.ctx ? this.ctx.currentTime + d : 0; }
  note(n) { return 293.66 * Math.pow(2, n / 12); }
  clink(v, d) { const f = 2300 + Math.random() * 900; [1, 1.51, 2.27].forEach((k, i) => this.tone(f * k, 0.22 - i * 0.05, 'sine', v / (i + 1), this.at(d || 0))); } // ince belli tıngırtısı
  coin(n) { const f = 900 + (n % 8) * 70; this.tone(f, 0.07, 'square', 0.05); this.tone(f * 1.5, 0.16, 'square', 0.05, this.at(0.06)); }
  serve(combo, far) { this.clink(0.16); const s = [0, 4, 7, 12, 16, 19], i = combo % 6; this.tone(this.note(12 + s[i]), 0.2, 'triangle', 0.24); if (far) this.tone(this.note(19 + s[i]), 0.3, 'triangle', 0.16, this.at(0.08)); }
  tea() { [0, 1, 2, 3, 4].forEach(i => this.tone(380 + i * 90, 0.09, 'sine', 0.16, this.at(i * 0.045), 560 + i * 100)); this.clink(0.1, 0.25); }
  loop() { this.hiss(900, 0.35, 0.3, 1.2); [0, 4, 7, 12].forEach((n, i) => this.tone(this.note(n + 12), 0.28, 'triangle', 0.2, this.at(i * 0.06))); this.clink(0.14, 0.2); }
  whoosh(v) { this.hiss(500 + v * 60, 0.16, Math.min(0.2, v * 0.018), 1.4); }
  spill() { this.hiss(3200, 0.22, 0.32, 0.8); this.clink(0.2); this.tone(420, 0.2, 'sine', 0.16, 0, 180); }
  crash() { this.hiss(700, 0.28, 0.55, 0.5); this.tone(170, 0.22, 'sine', 0.4, 0, 60); [0.03, 0.08, 0.15].forEach(d => this.clink(0.2, d)); }
  dead() { this.crash(); [7, 4, 1, 0].forEach((n, i) => this.tone(this.note(n), 0.26, 'triangle', 0.24, this.at(0.25 + i * 0.16))); }
  slip() { this.tone(500, 0.4, 'sine', 0.2, 0, 1500); }
  smash() { this.hiss(1200, 0.2, 0.4, 0.6); this.tone(240, 0.14, 'square', 0.12, 0, 90); }
  fever() { [0, 1, 4, 5, 7, 8, 11, 12].forEach((n, i) => this.tone(this.note(n + 12), 0.24, 'sawtooth', 0.09, this.at(i * 0.05))); this.hiss(300, 0.5, 0.6, 0.4); }
  click() { this.clink(0.1); this.tone(520, 0.06, 'triangle', 0.14, 0, 700); }
  buy() { [0, 4, 7, 12].forEach((n, i) => this.tone(this.note(n + 12), 0.2, 'triangle', 0.2, this.at(i * 0.08))); }
  music(tempo, hot) { // darbuka (düm tek) ve hicaz ezgi: özgün, kodla
    if (!this.ctx || !this.on || this.ctx.state !== 'running') return; const now = this.ctx.currentTime; if (this.nextT < now) this.nextT = now + 0.05;
    while (this.nextT < now + 0.15) {
      const t = this.nextT, i = this.step++ % 128, b = i % 16, part = i >> 5, drum = 'D-T-..T-D-..T-.t'[b], line = [[0, 0, 1, 4, 5, 4, 1, 0, 4, 5, 7, 5, 4, 1, 4, 0], [7, 7, 8, 7, 5, 4, 5, 7, 8, 7, 5, 4, 1, 4, 1, 0], [12, 0, 11, 8, 7, 8, 7, 5, 4, 5, 7, 8, 7, 5, 4, 5], [5, 7, 5, 4, 1, 0, 1, 4, 5, 4, 1, 4, 1, 0, 0, 0]][part];
      if (drum === 'D') { this.tone(120, 0.2, 'sine', 0.42, t, 62); this.hiss(300, 0.05, 0.12, 1, t); } else if (drum === 'T') { this.hiss(2600, 0.05, 0.2, 2, t); this.tone(420, 0.05, 'triangle', 0.1, t, 300); } else if (drum === 't' || hot) this.hiss(4200, 0.03, 0.08, 3, t);
      if (b % 8 === 0) this.tone(this.note([-12, -7, -5, -12][part]), 0.34, 'triangle', 0.16, t);
      if (i % 2 === 0) { const n = line[(i % 32) / 2], f = this.note(n + (hot ? 12 : 0)); this.tone(f, 0.17, 'sawtooth', 0.035, t); this.tone(f * 1.004, 0.15, 'triangle', 0.075, t); if (hot) this.tone(f * 1.5, 0.12, 'triangle', 0.04, t); }
      this.nextT += 0.118 / tempo;
    }
  }
}
