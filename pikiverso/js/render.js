'use strict';
/* Motor de render en Canvas 2D con tres cámaras: 2D (cenital), 2.5D (isométrica) y 3D (perspectiva giratoria) */
const R = {
  cv:null, x:null, W:0, H:0, dpr:1, t:0, cam:{ x:7, y:7.2 }, ts:60,
  an:[], vis:[], npcs:[], parts:[], wx:[], hits:[], bf:null, bfT:40, spawnT:1, syncT:0,
  deco:null, sel:null, PG:[], duck:0, shake:0,
  img:{},
  init(cv) {
    this.cv = cv; this.x = cv.getContext('2d');
    addEventListener('resize', () => this.resize()); this.resize(); this.input();
  },
  quality() { const q = S && S.set.q !== 'auto' ? S.set.q : ((navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 3 ? 'low' : 'high'); return q; },
  resize() {
    const q = window.S ? this.quality() : 'high';
    this.dpr = Math.min(devicePixelRatio || 1, q === 'low' ? 1.25 : 2);
    this.W = innerWidth; this.H = innerHeight;
    this.cv.width = this.W * this.dpr; this.cv.height = this.H * this.dpr;
    this.cv.style.width = this.W + 'px'; this.cv.style.height = this.H + 'px';
    this.ts = Math.min(this.W, this.H) / 11;
  },
  // ---- sprites emoji cacheados (una sola rasterización por emoji) ----
  spr(e) {
    let c = this.img[e]; if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = 96;
    const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '76px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    g.fillText(e, 48, 54); this.img[e] = c; return c;
  },
  // ---- proyección unificada ----
  P(x, y, z = 0) {
    const v = S.set.view, dx = x - this.cam.x, dy = y - this.cam.y, zm = S.set.zoom, W2 = this.W / 2, H2 = this.H / 2 + 10;
    if (v === '2d') { const s = this.ts * zm; return { x:W2 + dx * s, y:H2 + dy * s - z * s * .5, s, d:y + z * .01 }; }
    if (v === 'iso') { const h = this.ts * zm * .55; return { x:W2 + (dx - dy) * h, y:H2 + (dx + dy) * h * .5 - z * h * 1.5, s:this.ts * zm * .85, d:x + y + z * .01 }; }
    const c = Math.cos(S.set.yaw), sn = Math.sin(S.set.yaw), rx = dx * c - dy * sn, ry = dx * sn + dy * c;
    const D = 11, SP = Math.sin(.95), CP = Math.cos(.95);
    const Zd = D - ry * CP - z * SP; if (Zd < .4) return null;
    const k = this.ts * zm * D * 1.05 / Zd;
    return { x:W2 + rx * k, y:H2 + (ry * SP - z * CP) * k, s:k, d:-Zd };
  },
  unproj(sx, sy) {
    const v = S.set.view, zm = S.set.zoom, W2 = this.W / 2, H2 = this.H / 2 + 10;
    if (v === '2d') { const s = this.ts * zm; return { x:this.cam.x + (sx - W2) / s, y:this.cam.y + (sy - H2) / s }; }
    if (v === 'iso') { const h = this.ts * zm * .55, A = (sx - W2) / h, B = 2 * (sy - H2) / h; return { x:this.cam.x + (A + B) / 2, y:this.cam.y + (B - A) / 2 }; }
    const D = 11, SP = Math.sin(.95), CP = Math.cos(.95), f = this.ts * zm * D * 1.05;
    const k = (sy - H2) / f, ry = k * D / (SP + k * CP), Zd = D - ry * CP, rx = (sx - W2) * Zd / f;
    const c = Math.cos(S.set.yaw), sn = Math.sin(S.set.yaw);
    return { x:this.cam.x + rx * c + ry * sn, y:this.cam.y - rx * sn + ry * c };
  },
  // ---- entidades ----
  resetWorld() { this.an = []; this.vis = []; this.npcs = []; this.parts = []; this.wx = []; this.syncAnimals(); this.makeNpcs(); },
  syncAnimals() {
    const W = S.worlds[S.cur], WD = WK[S.cur];
    for (let i = 0; i < 8; i++) {
      const h = W.hab[i], want = h.l ? 1 + (h.l >= 25) + (h.l >= 100) + (h.l >= 300) : 0, have = this.an.filter(a => a.i === i);
      for (let n = have.length; n < want; n++) { const p = PLOTS[i]; this.an.push({ i, sp:SPECIES[WD.sp[i][0]], x:p.x + .5 + Math.random(), y:p.y + .5 + Math.random(), tx:p.x + 1, ty:p.y + 1, wait:Math.random() * 2, ph:0, f:1, j:0, cd:0 }); }
      if (have.length > want) this.an = this.an.filter(a => a.i !== i || have.indexOf(a) < want);
    }
  },
  npcVisible(id) {
    const st = S.mis.story;
    return { lulu:1, turbo:1, castor:st >= 2, koala:st >= 5, mimi:has('deco'), pepe:has('bazar'), raton:has('eggs'), tortu:has('worlds') }[id];
  },
  makeNpcs() {
    const keys = Object.keys(PATHN).filter(k => k !== '6,13');
    Object.keys(NPCS).forEach(id => {
      if (!this.npcVisible(id) || this.npcs.some(n => n.id === id)) return;
      const [x, y] = keys[Math.floor(Math.random() * keys.length)].split(',').map(Number);
      this.npcs.push(this.walker({ id, e:NPCS[id].e, sp:.55, cx:x, cy:y, life:1e9, talk:3 + Math.random() * 8 }));
    });
  },
  walker(o) { const nb = PATHN[o.cx + ',' + o.cy]; const n = nb[Math.floor(Math.random() * nb.length)]; return Object.assign({ px:o.cx, py:o.cy, nx:n[0], ny:n[1], p:0, a:0, ox:(Math.random() - .5) * .4, oy:(Math.random() - .5) * .4, ph:Math.random() * 6, wait:0, bub:null, bt:0 }, o); },
  stepWalker(v, dt) {
    if (v.wait > 0) { v.wait -= dt; return; }
    v.p += dt * v.sp; v.ph += dt * 9;
    while (v.p >= 1) {
      v.p -= 1; v.px = v.cx; v.py = v.cy; v.cx = v.nx; v.cy = v.ny;
      let o = PATHN[v.cx + ',' + v.cy].filter(n => !(n[0] === v.px && n[1] === v.py) && !(n[0] === 6 && n[1] === 13));
      if (!o.length) o = PATHN[v.cx + ',' + v.cy];
      const n = o[Math.floor(Math.random() * o.length)]; v.nx = n[0]; v.ny = n[1];
      if (v.id && Math.random() < .25) v.wait = 1 + Math.random() * 3;
    }
    v.x = v.cx + (v.nx - v.cx) * v.p + .5 + v.ox; v.y = v.cy + (v.ny - v.cy) * v.p + .5 + v.oy;
    v.f = (v.nx - v.cx) + (v.ny - v.cy) * .01 < 0 ? -1 : 1;
  },
  update(dt) {
    this.t += dt; const q = this.quality(), W = S.worlds[S.cur];
    this.syncT -= dt; if (this.syncT <= 0) { this.syncT = .5; this.syncAnimals(); this.makeNpcs(); }
    for (const a of this.an) {
      a.cd -= dt; a.j = Math.max(0, a.j - dt);
      if (a.wait > 0) { a.wait -= dt; a.ph = 0; continue; }
      const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
      if (d < .04) { a.wait = 1 + Math.random() * 3.5; const p = PLOTS[a.i]; a.tx = p.x + .35 + Math.random() * 1.3; a.ty = p.y + .35 + Math.random() * 1.3; }
      else { const st = Math.min(d, .6 * dt); a.x += dx / d * st; a.y += dy / d * st; a.ph += dt * 11; if (Math.abs(dx) > .01) a.f = dx < 0 ? -1 : 1; }
    }
    // visitantes
    const cap = Math.min(visitors(S.cur), q === 'low' ? 12 : 26);
    this.spawnT -= dt;
    if (this.spawnT <= 0 && this.vis.length < cap) {
      this.spawnT = Math.max(.6, 3 - cap / 12);
      this.vis.push(this.walker({ e:VISITORS[Math.floor(Math.random() * VISITORS.length)], cx:6, cy:13, sp:.8 + Math.random() * .6, life:35 + Math.random() * 50, vip:Math.random() < .06 }));
    }
    for (const v of this.vis) {
      this.stepWalker(v, dt); v.life -= dt;
      v.a = v.life < 1 ? Math.max(0, v.life) : Math.min(1, v.a + dt * 2);
      v.bt -= dt; if (v.bt <= 0) { v.bub = null; if (Math.random() < .12) { v.bub = BUBBLES[Math.floor(Math.random() * BUBBLES.length)]; v.bt = 1.8; } else v.bt = 1.5; }
    }
    this.vis = this.vis.filter(v => v.life > 0);
    for (const n of this.npcs) { this.stepWalker(n, dt); n.talk -= dt; if (n.talk <= 0) { n.talk = 9 + Math.random() * 14; n.say = NPCS[n.id].l[Math.floor(Math.random() * NPCS[n.id].l.length)]; n.sayT = 3.5; } n.sayT = (n.sayT || 0) - dt; }
    // mariposa dorada
    this.bfT -= dt * (1 + .1 * U('lucky'));
    if (!this.bf && this.bfT <= 0 && S.mis.story >= 3) { const L = Math.random() < .5; this.bf = { x:L ? -30 : this.W + 30, y:this.H * (.25 + Math.random() * .4), vx:(L ? 1 : -1) * (40 + Math.random() * 30), t:0 }; }
    if (this.bf) { const b = this.bf; b.t += dt; b.x += b.vx * dt; b.yy = b.y + Math.sin(b.t * 3) * 40; if (b.x < -60 || b.x > this.W + 60) { this.bf = null; this.bfT = 70 + Math.random() * 140; } }
    // partículas
    for (const p of this.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; }
    this.parts = this.parts.filter(p => p.life > 0);
    if (this.parts.length > 160) this.parts.splice(0, this.parts.length - 160);
    this.updWeather(dt, q);
  },
  updWeather(dt, q) {
    const type = WK[S.cur].wx, want = q === 'low' ? 25 : 60, W = this.W, H = this.H;
    while (this.wx.length < want) this.wx.push({ x:Math.random() * W, y:Math.random() * H, s:Math.random(), r:Math.random() * 6 });
    for (const p of this.wx) {
      if (type === 'rain') { p.y += (500 + p.s * 300) * dt; p.x -= 60 * dt; }
      else if (type === 'snow') { p.y += (30 + p.s * 40) * dt; p.x += Math.sin(this.t + p.r) * 20 * dt; }
      else if (type === 'dust') { p.x += (30 + p.s * 30) * dt; p.y += Math.sin(this.t * .7 + p.r) * 8 * dt; }
      else if (type === 'bubbles') { p.y -= (25 + p.s * 40) * dt; p.x += Math.sin(this.t * 2 + p.r) * 15 * dt; }
      else if (type === 'petals') { p.y += (25 + p.s * 25) * dt; p.x += (Math.sin(this.t + p.r) * 30 + 15) * dt; }
      else { p.y -= (40 + p.s * 50) * dt; p.x += Math.sin(this.t * 3 + p.r) * 10 * dt; }
      if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; } if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
      if (p.x > W + 10) p.x = -10; if (p.x < -10) p.x = W + 10;
    }
  },
  burst(x, y, e, n = 6, sp = 140) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2; this.parts.push({ x, y, vx:Math.cos(a) * sp * Math.random(), vy:Math.sin(a) * sp * Math.random() - sp * .6, g:260, life:.9 + Math.random() * .5, max:1.4, e, sz:16 + Math.random() * 10 }); } },
  floater(x, y, txt, col = '#ffe066') { this.parts.push({ x, y, vx:0, vy:-55, g:0, life:1.4, max:1.4, txt, col }); },
  confetti() { const cols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff70a6']; for (let i = 0; i < 70; i++) this.parts.push({ x:Math.random() * this.W, y:-20 - Math.random() * 200, vx:(Math.random() - .5) * 80, vy:80 + Math.random() * 120, g:30, life:3 + Math.random() * 2, max:5, col:cols[i % cols.length], cf:1, r:Math.random() * 6 }); },
  // ---- dibujo ----
  poly(pts, fill, stroke, lw = 1) { const x = this.x; x.beginPath(); x.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i].x, pts[i].y); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw; x.stroke(); } },
  pill(px, py, txt, bg = 'rgba(30,20,60,.85)', fg = '#fff', fs = 12) {
    const x = this.x; x.font = `800 ${fs}px ui-rounded,system-ui,sans-serif`; const w = x.measureText(txt).width + fs, h = fs + 8;
    x.fillStyle = bg; x.beginPath(); const r = h / 2, l = px - w / 2, t = py - h / 2;
    x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.fill();
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, px, py + 1); return { x0:l, y0:t, x1:l + w, y1:t + h };
  },
  sprite(e, wx, wy, wz, size, o = {}) {
    const p = this.P(wx, wy, wz); if (!p) return null; const s = size * p.s, x = this.x;
    if (p.x < -s || p.x > this.W + s || p.y < -s * 1.5 || p.y > this.H + s) return null;
    if (o.sh !== false) { const g = wz ? this.P(wx, wy, 0) || p : p; x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.ellipse(g.x, g.y, s * .32, s * .11, 0, 0, Math.PI * 2); x.fill(); }
    if (o.glow) {
      const col = o.glow === 'rainbow' ? `hsl(${(this.t * 120) % 360},90%,65%)` : o.glow;
      x.globalAlpha = .55 + Math.sin(this.t * 4) * .2; x.fillStyle = col; x.beginPath(); x.arc(p.x, p.y - s * .45, s * .5, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1;
    }
    const sq = o.sq || 0; x.save(); if (o.a !== undefined) x.globalAlpha = o.a;
    x.translate(p.x, p.y); x.scale((o.f || 1) * (1 + sq), 1 - sq);
    x.drawImage(this.spr(e), -s / 2, -s * 1.02, s, s); x.restore();
    if (o.hat) { const hs = HAT[o.hat]; const hz = hs && hs.face ? .55 : .9; x.drawImage(this.spr(o.hat), p.x - s * .22 + (o.f || 1) * s * .04, p.y - s * (hz + .25) * (1 - sq), s * .44, s * .44); }
    x.globalAlpha = 1;
    return { x0:p.x - s / 2, y0:p.y - s, x1:p.x + s / 2, y1:p.y, p, s };
  },
  draw() {
    const x = this.x, Wd = WK[S.cur], Ws = S.worlds[S.cur], th = THEMES[Ws.theme] || {}, q = this.quality();
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const ph = (Date.now() / 1000 % 480) / 480, nt = (1 - Math.cos(ph * Math.PI * 2)) / 2, dark = Math.max(0, (nt - .55) / .45) * .45;
    const bg = x.createLinearGradient(0, 0, 0, this.H); bg.addColorStop(0, Wd.sky[0]); bg.addColorStop(1, Wd.sky[1]); x.fillStyle = bg; x.fillRect(0, 0, this.W, this.H);
    // nubes lejanas
    x.globalAlpha = .5; for (let i = 0; i < 4; i++) { const cx = ((this.t * (8 + i * 3) + i * 300) % (this.W + 200)) - 100; x.drawImage(this.spr('☁️'), cx, 40 + i * 50, 70 + i * 10, 70 + i * 10); } x.globalAlpha = 1;
    // malla proyectada
    const PG = this.PG; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) PG[j * (N + 1) + i] = this.P(i, j, 0);
    const g = (i, j) => PG[j * (N + 1) + i];
    // isla base (borde de tierra) para dar volumen
    if (S.set.view !== '2d') {
      const dep = .6, c = [[0, 0], [N, 0], [N, N], [0, N]];
      for (let e = 0; e < 4; e++) { const a = c[e], b = c[(e + 1) % 4]; const pts = [this.P(a[0], a[1], 0), this.P(b[0], b[1], 0), this.P(b[0], b[1], -dep), this.P(a[0], a[1], -dep)]; if (pts.every(Boolean)) this.poly(pts, e % 2 ? '#6d4c41' : '#5d4037'); }
    }
    const g1 = th.g1 || Wd.g1, g2 = th.g2 || Wd.g2, pc = th.path || Wd.path;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const c = MAP[j][i]; if (c >= '0' && c <= '7') continue;
      const a = g(i, j), b = g(i + 1, j), cc = g(i + 1, j + 1), d = g(i, j + 1); if (!a || !b || !cc || !d) continue;
      let col = (i + j) & 1 ? g1 : g2;
      if (c === 'P' || c === 'E') col = pc;
      else if (c === 'W') { const l = Math.sin(this.t * 2 + i + j) * 6; col = shade(Wd.water, l); }
      else if (c >= 'a' && c <= 'f') col = shade(pc, -8);
      this.poly([a, b, cc, d], col, S.set.view === '3d' || c === 'P' ? null : 'rgba(0,0,0,.04)');
    }
    // terrenos de hábitat
    const tc = this.tilePlaceable ? 1 : 0;
    PLOTS.forEach((p, i) => {
      const h = Ws.hab[i], pts = [g(p.x, p.y), g(p.x + 2, p.y), g(p.x + 2, p.y + 2), g(p.x, p.y + 2)]; if (pts.some(v => !v)) return;
      if (h.l) this.poly(pts, Wd.plot, 'rgba(0,0,0,.15)', 2);
      else { this.poly(pts, 'rgba(0,0,0,.12)'); x.setLineDash([6, 6]); this.poly(pts, null, 'rgba(255,255,255,.7)', 2); x.setLineDash([]); }
      if (this.sel && this.sel.k === 'hab' && this.sel.i === i) this.poly(pts, `rgba(255,255,120,${.25 + Math.sin(this.t * 6) * .15})`, '#fff59d', 3);
    });
    // modo decorar: casillas libres
    if (this.deco) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (MAP[j][i] === 'G' && !Ws.deco[i + ',' + j]) { const pts = [g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)]; if (pts.every(Boolean)) this.poly(pts, `rgba(120,255,160,${.18 + Math.sin(this.t * 4 + i + j) * .08})`, 'rgba(255,255,255,.5)'); }
    // ---- objetos ordenados por profundidad ----
    const L = [], hits = this.hits = [], self = this;
    const push = (wx, wy, fn) => { const p = this.P(wx, wy, 0); if (p) L.push({ d:p.d, fn }); };
    // vallas
    PLOTS.forEach((p, i) => {
      if (!Ws.hab[i].l) return; const hgt = .28, E = [[p.x, p.y, p.x + 2, p.y], [p.x + 2, p.y, p.x + 2, p.y + 2], [p.x + 2, p.y + 2, p.x, p.y + 2], [p.x, p.y + 2, p.x, p.y]];
      E.forEach(e => push((e[0] + e[2]) / 2, (e[1] + e[3]) / 2, () => { const pts = [this.P(e[0], e[1], 0), this.P(e[2], e[3], 0), this.P(e[2], e[3], hgt), this.P(e[0], e[1], hgt)]; if (pts.every(Boolean)) { this.poly(pts, Wd.fence + 'cc', 'rgba(0,0,0,.25)'); const a = pts[3], b = pts[2]; x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); } }));
    });
    // árboles del borde
    const tree = { selva:'🌴', polo:'🌲', sabana:'🌳', arrecife:'🌴', bosque:'🌸', volcan:'🪨' }[S.cur];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (MAP[j][i] === 'T' && (q !== 'low' || (i + j) % 2 === 0)) push(i + .5, j + .5, () => this.sprite(tree, i + .5, j + .5, 0, 1.15 + ((i * 7 + j * 3) % 5) * .06, { sq:Math.sin(this.t * 1.5 + i + j) * .02 }));
    // decoración
    for (const k in Ws.deco) { const [i, j] = k.split(',').map(Number), d = DECO[Ws.deco[k]]; if (!d) continue; push(i + .5, j + .55, () => { this.sprite(d.e, i + .5, j + .55, 0, (d.sz || 1) * .95, { sq:Math.sin(this.t * 2 + i * j) * .02 }); if (d.light && dark > .08) this.glows.push([i + .5, j + .5]); }); }
    // pato en el estanque
    { const a = this.t * .4, dx = 9 + Math.cos(a) * .55, dy = 7 + Math.sin(a) * .55; push(dx, dy, () => this.sprite(S.cur === 'volcan' ? '🔥' : '🦆', dx, dy, 0, .55, { f:Math.cos(a + 1.57) < 0 ? -1 : 1, sh:false })); }
    // entrada
    push(6.5, 13.6, () => { const p = this.P(6.5, 13.4, .6); if (p) this.pill(p.x, p.y, '🎟️ Entrada', 'rgba(255,255,255,.9)', '#5b2a86', 11); });
    // puestos
    STALLPOS.forEach((sp, j) => {
      const l = Ws.st[j], st = Wd.stl[j];
      push(sp.x + .5, sp.y + .5, () => {
        if (!l) { const avail = Ws.hab.some(h => h.l) && (j === 0 || Ws.st[j - 1]); if (!avail) return; const r = this.sprite('🏗️', sp.x + .5, sp.y + .6, 0, .6, { a:.75 }); if (r) { hits.push({ ...r, k:'stall', j }); const pr = this.pill(r.p.x, r.y0 - 6, '🪙 ' + fmt(SC0(wi(S.cur), j)), S.piki >= SC0(wi(S.cur), j) ? 'rgba(46,160,67,.92)' : 'rgba(30,20,60,.8)', '#fff', 10); } return; }
        const p = this.P(sp.x + .5, sp.y + .5, 0); if (p) { x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(p.x, p.y, p.s * .42, p.s * .17, 0, 0, Math.PI * 2); x.fill(); }
        const r = this.sprite(st[0], sp.x + .5, sp.y + .55, .05 + Math.abs(Math.sin(this.t * 2 + j)) * .06, .72);
        if (r) { hits.push({ ...r, k:'stall', j }); this.labels.push([r.p.x, r.y1 + 8, 'Nv ' + l, 'rgba(239,108,0,.9)']); }
      });
    });
    // hábitats: animales, carteles, cuidadores, monedas
    const hint = this.hintTarget();
    PLOTS.forEach((p, i) => {
      const h = Ws.hab[i], cx = p.x + 1, cy = p.y + 1;
      if (!h.l) {
        const first = i === 0 || Ws.hab[i - 1].l;
        push(cx, cy, () => { const r = this.sprite(first ? '🏗️' : '🔒', cx, cy, 0, first ? .9 : .6, { a:first ? 1 : .55, sq:first ? Math.sin(this.t * 3) * .04 : 0 }); if (r) { hits.push({ ...r, k:'hab', i }); if (first) { const c = HC0(wi(S.cur), i); this.labels.push([r.p.x, r.y0 - 4, Wd.sp[i][2] + ' 🪙 ' + fmt(c), S.piki >= c ? 'rgba(46,160,67,.95)' : 'rgba(30,20,60,.85)']); } } });
        return;
      }
      if (h.k) push(p.x + .2, p.y + 2.05, () => this.sprite('👷', p.x + .2, p.y + 2.05, 0, .5, { sq:Math.sin(this.t * 3 + i) * .04 }));
      push(cx, p.y + 2.2, () => { const pp = this.P(cx, p.y + 2, 0); if (pp) this.labels.push([pp.x, pp.y + 12, `${Wd.sp[i][2]} Nv ${h.l}`, 'rgba(91,42,134,.9)']); });
      if (!h.k && h.t > 0) push(cx, cy - .2, () => {
        const full = RATES[S.cur] && h.t >= RATES[S.cur].hab[i] * tankSec() * .98, b = Math.abs(Math.sin(this.t * (full ? 6 : 3) + i)) * .25;
        const r = this.sprite('🪙', cx, cy, 1.2 + b, full ? .62 : .48, { sh:false }); if (r) { hits.push({ ...r, k:'coin', i }); if (full) this.labels.push([r.p.x, r.y0 - 4, '¡Lleno!', 'rgba(220,40,60,.95)']); }
      });
    });
    for (const a of this.an) {
      const h = Ws.hab[a.i];
      push(a.x, a.y, () => {
        const hop = a.ph ? Math.abs(Math.sin(a.ph)) * .12 : 0, jz = a.j > 0 ? Math.sin((1 - a.j / .6) * Math.PI) * .7 : 0;
        const sq = a.j > .5 ? .15 : a.ph ? Math.sin(a.ph * 2) * .05 : Math.sin(this.t * 2 + a.x) * .03;
        const r = this.sprite(a.sp.e, a.x, a.y, hop + jz, .78 + (a.i >= 6 ? .12 : 0), { f:-a.f, sq, hat:h.h, glow:h.v !== 'n' && VARIANTS[h.v].col });
        if (r) hits.push({ ...r, k:'an', a });
      });
    }
    for (const v of this.vis) push(v.x, v.y, () => {
      const r = this.sprite(v.e, v.x, v.y, Math.abs(Math.sin(v.ph)) * .06, .55, { f:v.f, a:v.a, hat:v.vip ? '👑' : '' });
      if (r && v.vip) hits.push({ ...r, k:'vip', v });
      if (r && v.bub) x.drawImage(this.spr(v.bub), r.p.x - r.s * .2, r.y0 - r.s * .45, r.s * .4, r.s * .4);
    });
    for (const n of this.npcs) push(n.x, n.y, () => {
      const r = this.sprite(n.e, n.x, n.y, Math.abs(Math.sin(n.ph)) * .08, .7, { f:-n.f });
      if (!r) return; hits.push({ ...r, k:'npc', id:n.id });
      const st = UI.npcState(n.id); if (st) x.drawImage(this.spr(st), r.p.x - r.s * .2, r.y0 - r.s * .5 - Math.abs(Math.sin(this.t * 4)) * 6, r.s * .4, r.s * .4);
      if (n.sayT > 0) this.bubbles.push([r.p.x, r.y0 - 8, n.say]);
      else if (S.set.zoom >= 1.3) this.labels.push([r.p.x, r.y1 + 8, NPCS[n.id].n, NPCS[n.id].c]);
    });
    if (hint) push(hint.x, hint.y, () => { const r = this.sprite('👇', hint.x, hint.y, 1.6 + Math.abs(Math.sin(this.t * 5)) * .4, .6, { sh:false }); });
    this.labels = []; this.bubbles = []; this.glows = [];
    L.sort((a, b) => a.d - b.d); for (const o of L) o.fn();
    for (const l of this.labels) this.pill(l[0], l[1], l[2], l[3], '#fff', 11);
    // noche
    if (dark > .01) {
      x.fillStyle = `rgba(16,18,64,${dark})`; x.fillRect(0, 0, this.W, this.H);
      x.globalCompositeOperation = 'lighter';
      for (const gl of this.glows) { const p = this.P(gl[0], gl[1], .3); if (!p) continue; const rg = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s * 1.4); rg.addColorStop(0, `rgba(255,200,90,${dark})`); rg.addColorStop(1, 'rgba(255,200,90,0)'); x.fillStyle = rg; x.fillRect(p.x - p.s * 1.4, p.y - p.s * 1.4, p.s * 2.8, p.s * 2.8); }
      x.globalCompositeOperation = 'source-over';
      if (q !== 'low') for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(255,255,255,${dark * (.5 + .5 * Math.sin(this.t * 2 + i))})`; x.fillRect((i * 137) % this.W, (i * 71) % (this.H * .35), 2, 2); }
    }
    for (const b of this.bubbles) this.say(b[0], b[1], b[2]);
    this.drawWeather();
    // mariposa dorada
    if (this.bf) { const b = this.bf, s = 46 + Math.sin(this.t * 14) * 6; x.globalAlpha = .6; x.fillStyle = '#ffd54f'; x.beginPath(); x.arc(b.x, b.yy, 30, 0, Math.PI * 2); x.fill(); x.globalAlpha = 1; x.drawImage(this.spr('🦋'), b.x - s / 2, b.yy - s / 2, s, s); if (Math.random() < .3) this.parts.push({ x:b.x, y:b.yy, vx:0, vy:20, g:0, life:.8, max:.8, e:'✨', sz:12 }); }
    // partículas
    for (const p of this.parts) {
      const a = Math.min(1, p.life / (p.max * .5)); x.globalAlpha = a;
      if (p.txt) { x.font = '900 18px ui-rounded,system-ui,sans-serif'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = 'rgba(40,20,70,.8)'; x.strokeText(p.txt, p.x, p.y); x.fillStyle = p.col; x.fillText(p.txt, p.x, p.y); }
      else if (p.cf) { x.fillStyle = p.col; x.save(); x.translate(p.x, p.y); x.rotate(this.t * 5 + p.r); x.fillRect(-4, -2, 8, 4); x.restore(); }
      else x.drawImage(this.spr(p.e), p.x - p.sz / 2, p.y - p.sz / 2, p.sz, p.sz);
    }
    x.globalAlpha = 1;
  },
  say(px, py, t) {
    const x = this.x; x.font = '700 12px ui-rounded,system-ui,sans-serif'; const w = Math.min(190, x.measureText(t).width + 16), lines = wrap(x, t, w - 14), h = lines.length * 15 + 10;
    x.fillStyle = 'rgba(255,255,255,.96)'; x.beginPath(); x.roundRect ? x.roundRect(px - w / 2, py - h - 6, w, h, 10) : x.rect(px - w / 2, py - h - 6, w, h); x.fill();
    x.beginPath(); x.moveTo(px - 6, py - 7); x.lineTo(px + 6, py - 7); x.lineTo(px, py); x.fill();
    x.fillStyle = '#3d2466'; x.textAlign = 'center'; x.textBaseline = 'top'; lines.forEach((l, i) => x.fillText(l, px, py - h - 1 + i * 15)); x.textBaseline = 'alphabetic';
  },
  drawWeather() {
    const x = this.x, type = WK[S.cur].wx;
    for (const p of this.wx) {
      if (type === 'rain') { if (p.s > .6) continue; x.strokeStyle = 'rgba(200,230,255,.45)'; x.lineWidth = 1; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - 4, p.y + 12); x.stroke(); }
      else if (type === 'snow') { x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(p.x, p.y, 1.5 + p.s * 2, 0, 7); x.fill(); }
      else if (type === 'dust') { x.fillStyle = 'rgba(255,230,170,.4)'; x.fillRect(p.x, p.y, 2, 2); }
      else if (type === 'bubbles') { x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1; x.beginPath(); x.arc(p.x, p.y, 2 + p.s * 4, 0, 7); x.stroke(); }
      else if (type === 'petals') { x.fillStyle = 'rgba(255,170,210,.8)'; x.beginPath(); x.ellipse(p.x, p.y, 4, 2, this.t + p.r, 0, 7); x.fill(); }
      else { x.fillStyle = `rgba(255,${120 + p.s * 80},40,${.5 + p.s * .4})`; x.fillRect(p.x, p.y, 2, 2); }
    }
  },
  hintTarget() {
    const m = S.mis.list.find(m => m.story); if (!m || m.w !== S.cur) return null;
    if (m.type === 'buyHab' && !S.worlds[S.cur].hab[m.i].l) { const p = PLOTS[m.i]; return { x:p.x + 1, y:p.y + 1 }; }
    if (m.type === 'collect' && S.mis.story === 1) { const p = PLOTS[0]; return { x:p.x + 1, y:p.y + 1 }; }
    if (m.type === 'stall' && S.mis.story === 5 && !S.worlds[S.cur].st[0]) { const p = STALLPOS[0]; return { x:p.x + .5, y:p.y + .5 }; }
    return null;
  },
  // ---- entrada táctil / ratón ----
  input() {
    const cv = this.cv, ptrs = new Map(); let drag = null, moved = false, pinch = null;
    cv.addEventListener('pointerdown', e => {
      AU.init(); cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x:e.clientX, y:e.clientY });
      if (ptrs.size === 1) { drag = { x:e.clientX, y:e.clientY, w:this.unproj(e.clientX, e.clientY), cx:this.cam.x, cy:this.cam.y }; moved = false; }
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d:Math.hypot(a.x - b.x, a.y - b.y), z:S.set.zoom, ang:Math.atan2(b.y - a.y, b.x - a.x), yaw:S.set.yaw }; moved = true; }
    });
    cv.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x:e.clientX, y:e.clientY });
      if (pinch && ptrs.size === 2) {
        const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
        S.set.zoom = clamp(pinch.z * d / pinch.d, .45, 2.6);
        if (S.set.view === '3d') S.set.yaw = pinch.yaw - (Math.atan2(b.y - a.y, b.x - a.x) - pinch.ang);
        return;
      }
      if (drag && ptrs.size === 1) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) moved = true;
        if (moved) { this.cam.x = drag.cx; this.cam.y = drag.cy; const w = this.unproj(e.clientX, e.clientY); this.cam.x = clamp(drag.cx + drag.w.x - w.x, 1, N - 1); this.cam.y = clamp(drag.cy + drag.w.y - w.y, 1, N - 1); }
      }
    });
    const up = e => {
      ptrs.delete(e.pointerId);
      if (ptrs.size === 0) { if (drag && !moved) this.tap(e.clientX, e.clientY); drag = null; pinch = null; }
      else if (ptrs.size === 1) { const [p] = [...ptrs.values()]; drag = { x:p.x, y:p.y, w:this.unproj(p.x, p.y), cx:this.cam.x, cy:this.cam.y }; pinch = null; }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); drag = null; pinch = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); S.set.zoom = clamp(S.set.zoom * (e.deltaY > 0 ? .9 : 1.1), .45, 2.6); }, { passive:false });
  },
  tap(sx, sy) {
    if (!S) return;
    if (this.bf && Math.hypot(sx - this.bf.x, sy - this.bf.yy) < 50) { UI.butterfly(sx, sy); this.bf = null; this.bfT = 70 + Math.random() * 140; return; }
    const g = this.unproj(sx, sy), tx = Math.floor(g.x), ty = Math.floor(g.y);
    if (this.deco) { UI.decoTap(tx, ty, sx, sy); return; }
    for (let i = this.hits.length - 1; i >= 0; i--) {
      const h = this.hits[i]; if (sx < h.x0 || sx > h.x1 || sy < h.y0 - 6 || sy > h.y1 + 4) continue;
      if (h.k === 'an') { const a = h.a; if (a.cd > 0) return; a.cd = .35; a.j = .6; const v = pet(a.sp); this.burst(sx, sy - 20, '💖', 4, 90); this.floater(sx, sy - 40, '+' + fmt(v)); return; }
      if (h.k === 'coin') { this.collectAt(h.i); return; }
      if (h.k === 'vip') { h.v.vip = false; const v = Math.max(50, RATES.total * 25); gain(v); S.stats.vip++; passXP(10); AU.sparkle(); this.burst(sx, sy - 20, '⭐', 8); this.floater(sx, sy - 40, '👑 +' + fmt(v)); return; }
      if (h.k === 'npc') { AU.pop(); UI.npc(h.id); return; }
      if (h.k === 'stall') { AU.click(); UI.openStall(h.j); return; }
      if (h.k === 'hab') { AU.click(); UI.openHab(h.i); return; }
    }
    if (tx < 0 || ty < 0 || tx >= N || ty >= N) return;
    const c = MAP[ty][tx];
    if (c >= '0' && c <= '7') { const i = +c; if (S.worlds[S.cur].hab[i].t > 0 && !S.worlds[S.cur].hab[i].k) this.collectAt(i); else { AU.click(); UI.openHab(i); } }
    else if (c >= 'a' && c <= 'f') { const j = 'abcdef'.indexOf(c); if (S.worlds[S.cur].hab.some(h => h.l)) { AU.click(); UI.openStall(j); } }
  },
  collectAt(i) {
    const v = collect(i); if (!v) return; const p = PLOTS[i], pp = this.P(p.x + 1, p.y + 1, 1);
    if (pp) { this.burst(pp.x, pp.y, '🪙', 7, 160); this.floater(pp.x, pp.y - 20, '+' + fmt(v)); UI.flyCoins(pp.x, pp.y, 4); }
  },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function shade(hex, amt) { const n = parseInt(hex.slice(1), 16); const r = clamp((n >> 16) + amt, 0, 255), g = clamp((n >> 8 & 255) + amt, 0, 255), b = clamp((n & 255) + amt, 0, 255); return `rgb(${r},${g},${b})`; }
function wrap(x, t, w) { const out = []; let line = ''; for (const word of t.split(' ')) { const test = line ? line + ' ' + word : word; if (x.measureText(test).width > w && line) { out.push(line); line = word; } else line = test; } out.push(line); return out; }
