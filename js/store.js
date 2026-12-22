// Kalıcı kayıt, görevler, günlük hediye
const GOALS = { dist: [100, 250, 500, 800, 1200, 1800, 2500], coin: [100, 400, 1200, 3000, 7000, 15000], guests: [5, 25, 80, 200, 500, 1200], loops: [1, 5, 20, 60, 150, 400], fevers: [1, 4, 12, 30, 80] };
class Store {
  constructor() {
    this.d = { best: 0, coins: 0, own: [0], skin: 0, sound: true, learn: 0, level: {}, prog: {}, day: '', streak: 0, runs: 0 };
    try { Object.assign(this.d, JSON.parse(localStorage.getItem('tingirr') || '{}')); } catch (e) {}
  }
  save() { try { localStorage.setItem('tingirr', JSON.stringify(this.d)); } catch (e) {} }
  add(n) { this.d.coins += n; this.save(); }
  pick(i) { // sahipse giyer, değilse satın alır
    const d = this.d; if (!d.own.includes(i)) { if (d.coins < LOOKS[i].price) return false; d.coins -= LOOKS[i].price; d.own.push(i); }
    d.skin = i; this.save(); return true;
  }
  goals() { return Object.keys(GOALS).map(k => { const l = this.d.level[k] || 0, a = GOALS[k], need = l < a.length ? a[l] : Math.round(a[a.length - 1] * Math.pow(1.5, l - a.length + 1)); return { k, need, have: Math.min(need, this.d.prog[k] || 0), prize: 50 * (l + 1) }; }); }
  finish(r) { // tur bitti: rekor, bahşiş, görevler
    const d = this.d, p = d.prog; d.runs++; d.best = Math.max(d.best, r.metres); p.dist = Math.max(p.dist || 0, r.metres);
    Object.entries({ coin: r.got, guests: r.guests, loops: r.loops, fevers: r.fevers }).forEach(([k, n]) => { p[k] = (p[k] || 0) + n; });
    const done = this.goals().filter(g => g.have >= g.need); done.forEach(g => { d.level[g.k] = (d.level[g.k] || 0) + 1; d.coins += g.prize; }); d.coins += r.got; this.save(); return done;
  }
  gift() { // bugün alınmadıysa {day, n}
    const day = new Date().toDateString(); if (this.d.day === day) return null;
    const s = this.d.day === new Date(Date.now() - 864e5).toDateString() ? this.d.streak + 1 : 1; return { day: s, n: 40 * Math.min(s, 7) };
  }
  takeGift(g) { this.d.day = new Date().toDateString(); this.d.streak = g.day; this.add(g.n); }
}
