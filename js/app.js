// Menüler ve tur akışı
const $ = s => document.querySelector(s), esc = n => Number(n).toLocaleString(Lang.code);
class App {
  constructor() {
    this.store = new Store(); this.sound = new Sound(this.store); this.ads = Ads.create(this.sound); const game = this.game = new Game($('#stage')); game.app = this; window.tingirr = this; game.dress(this.store.d.skin);
    const on = (id, f) => $(id).addEventListener('click', () => { this.sound.wake(); this.sound.click(); f(); });
    on('#play', () => this.start()); on('#again', () => this.leave(() => this.start())); on('#home2', () => this.leave(() => this.home())); on('#home', () => this.home());
    on('#revive', () => this.watch('#revive', () => { game.run.revive(); game.mode = 'play'; game.fall = 0; this.show('hudbox'); }));
    on('#twice', () => this.watch('#twice', () => { this.store.add(this.res); this.res *= 2; this.sound.buy(); $('#twice').hidden = true; this.count(); }));
    on('#pause', () => this.pause()); on('#resume', () => { game.paused = false; this.show('hudbox'); }); on('#shopb', () => this.shop()); on('#goalb', () => this.goals());
    document.querySelectorAll('.back').forEach(b => b.addEventListener('click', () => { this.sound.click(); this.home(); }));
    document.querySelectorAll('.snd').forEach(b => b.addEventListener('click', () => { this.sound.toggle(); this.sound.click(); this.soundIcon(); }));
    on('#take', () => { this.store.takeGift(this.g); this.sound.buy(); $('#gift').hidden = true; this.count(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); this.sound.quiet(document.hidden); });
    $('#adset').addEventListener('click', () => this.ads.options()); if (this.ads.ready) this.ads.ready.then(() => { $('#adset').hidden = !this.ads.privacy; });
    const C = window.Capacitor; if (C && C.Plugins && C.Plugins.App) C.Plugins.App.addListener('backButton', () => { if (this.view === 'hudbox') this.pause(); else if (this.view === 'menu') C.Plugins.App.exitApp(); else if (this.view === 'over') this.leave(() => this.home()); else this.home(); });
    this.cups = []; for (let i = 0; i < MAXTEA; i++) { const e = document.createElement('i'); $('#teas').append(e); this.cups.push(e); } this.soundIcon(); this.home();
  }
  show(v) { this.view = v; document.querySelectorAll('.view').forEach(e => { e.hidden = e.id !== v; }); this.count(); }
  count() { document.querySelectorAll('.coins').forEach(e => { e.textContent = esc(this.store.d.coins); }); $('#best').textContent = esc(this.store.d.best); $('#oL').textContent = '+' + esc(this.res || 0); }
  soundIcon() { document.querySelectorAll('.snd').forEach(b => b.classList.toggle('off', !this.sound.on)); }
  buzz(ms) { if (this.sound.on && this.sound.ctx && navigator.vibrate) navigator.vibrate(ms); }
  home() { this.game.paused = false; this.game.reset(); this.game.mode = 'menu'; this.show('menu'); this.g = this.store.gift(); $('#gift').hidden = !this.g || !this.store.d.runs; if (this.g) { $('#gday').textContent = Lang.t('gday', this.g.day); $('#gtxt').textContent = Lang.t('gift', this.g.n); } $('#rec').hidden = !this.store.d.best; }
  start() { this.game.reset(); this.game.moved = 0; this.game.mode = 'play'; this.res = 0; this.show('hudbox'); this.hintNow = null; $('#word').className = $('#place').className = ''; }
  pause() { if (this.view !== 'hudbox' || this.game.mode !== 'play') return; this.game.paused = true; this.show('paused'); }
  hud(r) { // yalnız değişen metni yazar
    const set = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; }; set('#m', String(r.metres)); set('#l', String(r.got)); set('#x', r.mult > 1 || r.fever ? '×' + r.mult * (r.fever ? 2 : 1) : '');
    $('#fill').style.transform = 'scaleX(' + (r.fever ? r.fever / FEVER : r.meter) + ')'; $('#bar').classList.toggle('hot', r.fever > 0); if (this.had !== r.teas) { this.had = r.teas; this.cups.forEach((e, i) => e.classList.toggle('on', i < r.teas)); $('#teas').classList.toggle('low', !r.teas); }
    this.teach(r);
  }
  teach(r) { // ilk turlarda sırayla: kaydır, servis et, savur
    const d = this.store.d; if (d.learn === 0 && this.game.moved > 110) d.learn = 1; if (d.learn === 1 && r.guests) d.learn = 2; if (d.learn === 2 && r.loops) { d.learn = 3; this.store.save(); }
    const h = d.learn > 2 || (d.learn === 2 && r.pos > 420) ? '' : ['h1', 'h2', 'h3'][d.learn]; if (this.hintNow !== h) { this.hintNow = h; $('#hint').hidden = !h; if (h) { $('#hint').textContent = Lang.t(h); $('#finger').hidden = h === 'h2'; } else $('#finger').hidden = true; }
  }
  word(k, bad) { const e = $('#word'); e.textContent = Lang.t(k); e.className = bad ? 'bad' : ''; void e.offsetWidth; e.classList.add('go'); }
  place(k) { const e = $('#place'); e.textContent = Lang.t(k); e.className = ''; void e.offsetWidth; e.className = 'go'; }
  float(text, at, big) { const e = document.createElement('b'); e.className = 'float' + (big ? ' big' : ''); e.textContent = text; e.style.left = clamp(at[0], 16, innerWidth - 84) + 'px'; e.style.top = clamp(at[1], 90, innerHeight - 80) + 'px'; $('#floats').append(e); setTimeout(() => e.remove(), 800); }
  over(why) {
    const r = this.game.run; $('#why').textContent = Lang.t('w_' + why); $('#oM').textContent = esc(r.metres); $('#oG').textContent = esc(r.guests); $('#oT').textContent = esc(r.loops); $('#revive').hidden = r.revived || r.metres < 40; this.res = r.got; $('#twice').hidden = r.got < 15; $('#recnew').hidden = r.metres <= this.store.d.best || !this.store.d.runs; $('#dones').textContent = ''; this.busy = false; this.saved = false; this.show('over');
  }
  settle() { // tur kesin bitti: bir kez kaydet
    if (this.saved) return 0; this.saved = true; const done = this.store.finish(this.game.run); done.forEach(g => { const p = document.createElement('p'); p.textContent = Lang.t('done', g.prize); $('#dones').append(p); }); if (done.length) this.sound.buy(); this.count(); return done.length;
  }
  async leave(go) { if (this.busy) return; this.busy = true; if (this.settle()) await new Promise(r => setTimeout(r, 900)); await this.ads.between(); this.busy = false; go(); }
  async watch(id, win) {
    if (this.busy) return; this.busy = true; const b = $(id).querySelector('span'), old = b.textContent; b.textContent = Lang.t('wait'); if (id === '#twice') { this.settle(); $('#revive').hidden = true; }
    const r = await this.ads.rewarded(); b.textContent = old; this.busy = false;
    if (r === 'none') { $('#toast').textContent = Lang.t('noad'); $('#toast').hidden = false; setTimeout(() => { $('#toast').hidden = true; }, 2200); }
    if (r !== 'no') { this.ads.last = Date.now(); win(); }
  }
  shop() {
    const box = $('#looks'), d = this.store.d; this.icons = this.icons || LOOKS.map((l, i) => { const c = document.createElement('canvas'); this.game.portrait(i, c); return c; }); box.textContent = '';
    LOOKS.forEach((p, i) => { const own = d.own.includes(i), b = document.createElement('button'), n = document.createElement('strong'), s = document.createElement('span'); b.className = 'look' + (d.skin === i ? ' on' : '') + (!own && d.coins < p.price ? ' poor' : ''); n.textContent = Lang.t('c_' + p.k); s.textContent = d.skin === i ? Lang.t('used') : own ? Lang.t('use') : esc(p.price); if (!own) s.className = 'price'; b.append(this.icons[i], n, s);
      b.onclick = () => { if (this.store.pick(i)) { own ? this.sound.click() : this.sound.buy(); this.game.dress(i); this.shop(); } else { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } }; box.append(b); }); this.show('shop');
  }
  goals() { const box = $('#goals'); box.textContent = ''; this.store.goals().forEach(g => { const li = document.createElement('li'), t = document.createElement('b'), m = document.createElement('progress'), s = document.createElement('small'); t.textContent = Lang.t('g_' + g.k, esc(g.need)); m.max = g.need; m.value = g.have; s.textContent = esc(g.have) + ' / ' + esc(g.need) + '  ·  +' + esc(g.prize); li.append(t, m, s); box.append(li); }); this.show('goalv'); }
}
Lang.init();
try { new App(); } catch (e) { console.error(e); const p = document.createElement('p'); p.className = 'nogl'; p.textContent = Lang.t('nogl'); document.body.append(p); }
if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.Capacitor) navigator.serviceWorker.register('sw.js');
