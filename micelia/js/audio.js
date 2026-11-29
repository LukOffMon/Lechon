'use strict';
/* Sonido 100% sintetizado con WebAudio: cero archivos de audio, carga instantánea */
const AU = {
  c:null, m:null, sg:null, mg:null, nb:null, last:{},
  init() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.c = new C();
    this.m = c.createGain(); this.m.connect(c.destination);
    this.sg = c.createGain(); this.sg.connect(this.m);
    this.mg = c.createGain(); this.mg.connect(this.m);
    const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.nb = b; this.apply();
  },
  apply() { if (!this.c || !window.S) return; this.sg.gain.value = S.set.sfx ? .55 : 0; this.mg.gain.value = S.set.mus ? .12 : 0; },
  ok(k, gap) { const n = performance.now(); if (this.last[k] && n - this.last[k] < gap) return false; this.last[k] = n; return true; },
  t(f, dur, type = 'sine', vol = .3, to = 0, dl = 0, dest) {
    if (!this.c || !f) return;
    const c = this.c, t0 = c.currentTime + dl, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t0);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    o.connect(g); g.connect(dest || this.sg); o.start(t0); o.stop(t0 + dur + .05);
  },
  n(dur, vol = .2, freq = 2000, dl = 0, dest, type = 'bandpass') {
    if (!this.c) return;
    const c = this.c, t0 = c.currentTime + dl, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.nb; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.sg); s.start(t0, Math.random() * .5); s.stop(t0 + dur + .05);
  },
  coin() { if (!this.ok('coin', 60)) return; this.t(988, .08, 'square', .1); this.t(1319, .2, 'square', .1, 0, .07); },
  click() { this.t(620, .05, 'triangle', .15, 900); },
  buy() { [523, 659, 784].forEach((f, i) => this.t(f, .12, 'triangle', .2, 0, i * .05)); },
  up() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.t(f, .16, 'square', .09, 0, i * .07)); },
  err() { this.t(220, .2, 'sawtooth', .1, 120); },
  pop() { this.t(400, .08, 'sine', .25, 900); },
  whoosh() { this.n(.3, .15, 900, 0, null, 'lowpass'); },
  crack() { this.n(.12, .35, 1800); this.n(.1, .3, 2500, .12); },
  fanfare() { [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => this.t(f, .22, 'square', .08, 0, i * .1)); },
  sparkle() { for (let i = 0; i < 6; i++) this.t(1500 + Math.random() * 1800, .12, 'sine', .07, 0, i * .05); },
  place() { this.t(300, .08, 'sine', .3, 150); this.n(.08, .15, 800); },
  voice(sp) { if (!sp) return;
    if (!sp || !this.ok('v' + sp.k, 250)) return;
    const p = sp.p * (0.9 + Math.random() * .2);
    switch (sp.v) {
      case 'chirp': this.t(p, .08, 'sine', .2, p * 1.6); this.t(p * 1.2, .1, 'sine', .2, p * 1.8, .1); break;
      case 'squeak': this.t(p, .12, 'triangle', .2, p * 1.5); this.t(p * 1.3, .08, 'triangle', .15, p * 1.7, .12); break;
      case 'growl': this.t(p, .4, 'sawtooth', .12, p * .7); this.n(.35, .08, 400); break;
      case 'roar': this.t(p, .7, 'sawtooth', .15, p * .55); this.n(.6, .12, 500); break;
      case 'honk': this.t(p, .22, 'square', .1, p * 1.12); break;
      case 'hiss': this.n(.5, .18, 5000, 0, null, 'highpass'); break;
      case 'howl': this.t(p, .8, 'sine', .2, p * 1.7); break;
      case 'bubble': for (let i = 0; i < 3; i++) this.t(p + i * 200, .06, 'sine', .2, p * 2, i * .07); break;
      case 'trumpet': this.t(p, .5, 'sawtooth', .12, p * 1.6); break;
    }
  },
  build() { this.n(.15, .3, 300); [196, 262, 330].forEach((f, i) => this.t(f, .12, 'square', .1, 0, .05 + i * .06)); },
  hit() { if (!this.ok('hit', 90)) return; this.n(.08, .25, 1200); this.t(160, .1, 'square', .1, 80); },
  alarm() { for (let i = 0; i < 3; i++) { this.t(660, .18, 'square', .1, 440, i * .4); this.t(440, .18, 'square', .1, 660, i * .4 + .2); } },
  drums() { if (!this.ok('drums', 800)) return; for (let i = 0; i < 6; i++) { this.t(110, .18, 'sine', .45, 50, i * .16); if (i % 2) this.n(.06, .2, 3000, i * .16); } },
  ready() { if (!this.ok('ready', 700)) return; this.t(1175, .1, 'sine', .12); this.t(1568, .16, 'sine', .1, 0, .08); },
  golden() { [784, 988, 1175, 1568, 1976].forEach((f, i) => this.t(f, .2, 'triangle', .12, 0, i * .06)); this.sparkle(); },
  shutter() { this.n(.05, .4, 4000, 0, null, 'highpass'); this.n(.08, .3, 2000, .07); },
  akey:'',
  // himno del clan: cambia con el nivel del clan (más instrumentos) y con la capa que miras (tono y timbre)
  anthem(lv, layer) {
    const key = Math.min(4, Math.floor((lv - 1) / 4)) + ':' + layer; if (key === this.akey || !this.c) return; this.akey = key;
    const tier = Math.min(4, Math.floor((lv - 1) / 4)), r = rng(77 + tier * 13), sc = [[0, 3, 5, 7, 10, 12, 15, 17], [0, 2, 4, 7, 9, 12, 14, 16], [0, 2, 3, 7, 8, 12, 14, 15], [0, 3, 5, 6, 7, 10, 12, 15], [0, 2, 5, 7, 9, 12, 14, 17]][layer % 5], lead = [], bass = [], prog = [0, 8, 5, 7];
    let idx = 3; for (let i = 0; i < 32; i++) { idx = Math.max(0, Math.min(sc.length - 1, idx + Math.floor(r() * 5) - 2)); lead.push(r() < .38 + tier * .04 ? sc[idx] : null); bass.push(i % (tier >= 2 ? 4 : 8) === 0 ? prog[(i >> 3) % 4] - 12 : null); }
    this.mu.pat = { lead, bass, root:[196, 174.6, 155.6, 146.8, 130.8][layer % 5], w:['triangle', 'triangle', 'sine', 'square', 'sawtooth'][layer % 5], drums:tier >= 1, spb:60 / (80 + tier * 6) / 2 };
    if (!this.mu.timer) { this.mu.next = this.c.currentTime + .1; this.mu.timer = setInterval(() => this.sched(), 60); }
  },
  mu:{ timer:0, step:0, next:0, pat:null },
  music() {
    if (!this.c) return; const r = rng(77), sc = [0, 3, 5, 7, 10, 12, 15, 17], lead = [], bass = [], prog = [0, 8, 5, 7];
    let idx = 3; for (let i = 0; i < 32; i++) { idx = Math.max(0, Math.min(sc.length - 1, idx + Math.floor(r() * 5) - 2)); lead.push(r() < .42 ? sc[idx] : null); bass.push(i % 8 === 0 ? prog[i >> 3] - 12 : null); }
    this.mu.pat = { lead, bass, root:196, w:'triangle', drums:0, spb:60 / 84 / 2 };
    if (!this.mu.timer) { this.mu.next = this.c.currentTime + .1; this.mu.timer = setInterval(() => this.sched(), 60); }
  },
  sched() {
    const p = this.mu.pat, c = this.c; if (!p || !c || document.hidden) return;
    while (this.mu.next < c.currentTime + .25) {
      const s = this.mu.step, dl = this.mu.next - c.currentTime, f = n => p.root * Math.pow(2, n / 12);
      if (p.lead[s] !== null) this.t(f(p.lead[s]), p.spb * 1.6, p.w, .18, 0, dl, this.mg);
      if (p.bass[s] !== null) this.t(f(p.bass[s]), p.spb * 2.5, 'triangle', .3, 0, dl, this.mg);
      if (p.drums && p.w === 'sawtooth' && s % 8 === 4) this.n(.25, .05, 300, dl, this.mg, 'lowpass');
      if (p.drums) { if (s % 4 === 0) this.t(130, .15, 'sine', .4, 45, dl, this.mg); if (s % 2 === 1) this.n(.04, .12, 7000, dl, this.mg, 'highpass'); }
      this.mu.next += p.spb; this.mu.step = (s + 1) % 32;
    }
  },
};

function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
