'use strict';
/* Micelia — vista 3D en corte de la colonia. Toca una sala para entrar y verla completa en 3D (arrastra para girar). */
const R = {
  t:0, tx:13, ty:-2, dist:30, yaw:0, c:{ x:13, y:-2, d:30, yaw:0 }, fit:0, focus:null, build:null, parts:[], bm:{}, fm:[], rg:{}, sig:'', ghost:null, zoomT:null,
  init(cv) {
    const T = THREE; this.cv = cv;
    this.ren = new T.WebGLRenderer({ canvas:cv, antialias:this.quality() !== 'low', powerPreference:'high-performance' });
    this.ov = document.createElement('canvas'); this.ov.id = 'ov'; cv.after(this.ov); this.x = this.ov.getContext('2d');
    this.scene = new T.Scene(); this.scene.background = new T.Color('#1b1035'); this.scene.fog = new T.Fog('#1b1035', 45, 120);
    this.hemi = new T.HemisphereLight(0xfff3e0, 0x3e2723, .85); this.sun = new T.DirectionalLight(0xffffff, .55); this.sun.position.set(6, 18, 20);
    this.scene.add(this.hemi, this.sun);
    this.cam = new T.PerspectiveCamera(38, 1, .3, 300); this.ray = new T.Raycaster(); this.v = new T.Vector3();
    this.world = new T.Group(); this.scene.add(this.world);
    this.surf = MM.surface(); this.scene.add(this.surf);
    this.stars = new T.Group(); for (let i = 0; i < 60; i++) { const s = new T.Mesh(new T.SphereGeometry(.08, 4, 3), new T.MeshBasicMaterial({ color:0xffffff })); s.position.set(-30 + Math.random() * 90, 6 + Math.random() * 25, -30 - Math.random() * 10); this.stars.add(s); }
    const moon = new T.Mesh(new T.SphereGeometry(2.5, 16, 12), new T.MeshBasicMaterial({ color:'#fff8e1' })); moon.position.set(40, 22, -35); this.stars.add(moon); this.scene.add(this.stars);
    // luciérnagas 3D que flotan por los túneles
    this.flies = new T.Group(); const fm = new T.MeshBasicMaterial({ color:'#e6ee9c' }), fg = new T.SphereGeometry(.07, 5, 4); for (let i = 0; i < 26; i++) { const f = new T.Mesh(fg, fm); f.userData = { x:Math.random() * COLS * CW, r:Math.random() * 12, s:.3 + Math.random() * .6, p:Math.random() * 6 }; this.flies.add(f); } this.scene.add(this.flies);
    addEventListener('resize', () => this.resize()); this.resize(); this.input();
  },
  quality() { return window.S && S.set.q !== 'auto' ? S.set.q : ((navigator.hardwareConcurrency || 4) <= 4 ? 'low' : 'high'); },
  resize() { this.W = innerWidth; this.H = innerHeight; this.ren.setPixelRatio(Math.min(devicePixelRatio || 1, this.quality() === 'low' ? 1 : 1.75)); this.ren.setSize(this.W, this.H); const od = Math.min(devicePixelRatio || 1, 2); this.od = od; this.ov.width = this.W * od; this.ov.height = this.H * od; this.ov.style.width = this.W + 'px'; this.ov.style.height = this.H + 'px'; this.cam.aspect = this.W / this.H; this.cam.updateProjectionMatrix(); },
  clear(g) { while (g.children.length) g.remove(g.children[0]); },
  // ---------- construcción de la escena ----------
  rebuild() {
    const T = THREE; this.clear(this.world); this.rg = {};
    const g = grid(), maxR = Math.max(3, ...S.rooms.map(r => r.r)) + 3, cells = [];
    for (let r = 0; r <= Math.min(ROWS - 1, maxR); r++) for (let c = 0; c < COLS; c++) if (!g[r * COLS + c]) cells.push([r, c]);
    this.world.add(MM.soil(cells, layerOf));
    // roca profunda de fondo
    const deep = new T.Mesh(new T.BoxGeometry(COLS * CW + 40, 120, 2), new T.MeshLambertMaterial({ color:'#2a1a12' })); deep.position.set(COLS * CW / 2, -60 - (maxR + 1) * CH * 0 - 0, -CD - 1.2); this.world.add(deep);
    for (const rm of S.rooms) {
      const D = ROOMS[rm.t], wall = rm.t === 'raiz' ? '#a1887f' : MM.shade(D.col, 22), grp = MM.room(rm.t, rm.w, rm.lv, wall);
      grp.position.set(rm.c * CW, -(rm.r + 1) * CH, 0); this.world.add(grp); this.rg[rm.id] = grp; grp.userData.base = grp.position.clone();
      if (layerOf(rm.r).glow) { const gl = new T.PointLight(layerOf(rm.r).glow, 0, 8); }
    }
    // emblema del clan sobre el hongo
    this.banner = new T.Mesh(new T.PlaneGeometry(2.2, 2.2), new T.MeshBasicMaterial({ map:new T.CanvasTexture(UI.emblemCanvas(S.clan.emb, 256)), transparent:true }));
    this.banner.position.set(3, 3.2, -1.2); this.world.add(this.banner);
    this.sig = this.sigOf(); this.buildGhost();
  },
  sigOf() { return S.rooms.map(r => [r.id, r.t, r.r, r.c, r.w, r.lv].join(',')).join('|') + JSON.stringify(S.clan.emb); },
  buildGhost() {
    if (this.ghost) { this.world.remove(this.ghost); this.ghost = null; } if (!this.build) return;
    const T = THREE, gm = new T.Group(), mat = new T.MeshBasicMaterial({ color:0x69f0ae, transparent:true, opacity:.35, depthWrite:false });
    this.valid = [];
    const maxR = Math.min(ROWS - 1, Math.max(...S.rooms.map(r => r.r)) + 1);
    for (let r = 0; r <= maxR; r++) for (let c = 0; c < COLS; c++) if (canBuild(this.build, r, c)) { const b = new T.Mesh(new T.BoxGeometry(CW - .2, CH - .2, .3), mat); b.position.set(c * CW + CW / 2, -(r + 1) * CH + CH / 2, .4); gm.add(b); this.valid.push([r, c]); }
    this.ghost = gm; this.world.add(gm);
  },
  // ---------- actores ----------
  meshFor(b) {
    const key = [b.look.skin, b.look.hat, b.look.hatC, b.look.cape, b.look.face, b.kid ? 1 : 0, b.tool].join(':');
    let e = this.bm[b.id];
    if (!e || e.key !== key) {
      if (e) this.world.remove(e.m);
      const m = MM.brote(b.look, b.kid); const it = b.tool && invItem(b.tool); if (it && !b.kid) { const tm = MM.tool(it.k); if (tm) { tm.position.set(.05, .25, .24); tm.rotation.x = -.3; m.add(tm); } }
      this.world.add(m); e = this.bm[b.id] = { m, key, x:0, y:0, z:-1.5, tx:0, tz:-1.5, wait:Math.random() * 2, ph:0, f:0, room:-1 };
    }
    return e;
  },
  roomBox(rm) { return { x0:rm.c * CW + .45, x1:(rm.c + rm.w) * CW - .45, y:-(rm.r + 1) * CH + .2 }; },
  update(dt) {
    this.t += dt; if (this.sigOf() !== this.sig) this.rebuild();
    const lobby = S.rooms.find(r => r.t === 'puerta'), seen = new Set();
    for (const b of S.brotes) {
      const e = this.meshFor(b); seen.add(b.id); const away = b.exp || b.quest; e.m.visible = !away; if (away) continue;
      let rm = b.room && roomById(b.room); if (!rm) rm = lobby;
      const B = this.roomBox(rm);
      if (e.room !== rm.id) { e.hop = .55; e.room = rm.id; e.x = B.x0 + Math.random() * (B.x1 - B.x0); e.z = -.8 - Math.random() * 1.4; e.tx = e.x; e.tz = e.z; this.puff(e.x, B.y + .4, e.z); }
      const foes = this.foesIn(rm);
      if (b.ko) { e.m.position.set(e.x, B.y + .1, e.z); e.m.rotation.set(0, 0, Math.PI / 2); continue; }
      e.m.rotation.z = 0;
      if (foes.length) { const fp = this.foePos(rm, 0); const dx = fp.x - e.x; e.f = lerpAng(e.f, Math.atan2(0, dx), .3); const lunge = Math.max(0, Math.sin(this.t * 8 + b.id)) * .25; e.m.position.set(e.x + Math.sign(dx) * lunge, B.y + Math.abs(Math.sin(this.t * 8 + b.id)) * .1, e.z); e.m.rotation.y = dx >= 0 ? 0 : Math.PI; continue; }
      if (e.wait > 0) { e.wait -= dt; e.ph = 0; } else { const dx = e.tx - e.x, dz = e.tz - e.z, d = Math.hypot(dx, dz); if (d < .05) { e.wait = 1 + Math.random() * 4; e.tx = B.x0 + Math.random() * (B.x1 - B.x0); e.tz = -.7 - Math.random() * 1.6; } else { const s = Math.min(d, .9 * dt); e.x += dx / d * s; e.z += dz / d * s; e.ph += dt * 12; e.f = lerpAng(e.f, Math.atan2(-dz, dx), .2); } }
      const work = ROOMS[rm.t].stat && !e.ph ? Math.abs(Math.sin(this.t * 4 + b.id)) * .05 : 0;
      if (e.hop > 0) e.hop = Math.max(0, e.hop - dt); const hop = e.hop > 0 ? Math.sin((1 - e.hop / .55) * Math.PI) * .45 : 0, night = rm.t === 'nido' && isNight();
      if (night && !e.ph) { e.m.position.set(e.x, B.y + .05, e.z); e.m.rotation.set(0, e.f, Math.PI / 2.4); continue; }
      e.m.position.set(e.x, B.y + hop + (e.ph ? Math.abs(Math.sin(e.ph)) * .08 : work), e.z); e.m.rotation.y = e.f; e.m.scale.y = e.m.scale.x * (1 - (e.ph ? Math.sin(e.ph * 2) * .05 : 0));
    }
    for (const id in this.bm) if (!seen.has(+id)) { this.world.remove(this.bm[id].m); delete this.bm[id]; }
    // números de daño en las peleas
    this.dmgT -= dt; if (this.dmgT <= 0) { this.dmgT = .55; for (const rm of S.rooms) { const fs = this.foesIn(rm); if (!fs.length) continue; const ws = workers(rm).filter(b => !b.ko); if (!ws.length) continue; const d = Math.round(ws.reduce((a, b) => a + 3 + toolDmg(b) * 1.2 + statOf(b, 'mus') * .4, 0) * .55), p = this.foePos(rm, 0), sc = this.scr(p.x, p.y + .7, p.z); if (sc.ok) this.parts.push({ x:sc.x + rnd(-12, 12), y:sc.y, vx:rnd(-15, 15), vy:-70, life:.9, max:.9, txt:'-' + d, col:'#ff8a80', small:1 }); } }
    // salas que aparecen o mejoran: rebote elástico; la puerta tiembla durante una incursión
    for (const id in this.rg) { const g = this.rg[id], t0 = this.pops[id]; if (t0 !== undefined) { const k = (this.t - t0) / .7; if (k >= 1) { delete this.pops[id]; g.scale.set(1, 1, 1); } else { const e = 1 + Math.sin(k * Math.PI * 2.5) * (1 - k) * .18; g.scale.set(e, 2 - e, 1); } } }
    if (S.raid && S.raid.door > 0) { const d = S.rooms.find(r => r.t === 'puerta'), g = d && this.rg[d.id]; if (g && g.userData.base) g.position.x = g.userData.base.x + Math.sin(this.t * 40) * .04; }
    // enemigos
    this.fm.forEach(m => this.world.remove(m)); this.fm = [];
    for (const rm of S.rooms) { const fs = this.foesIn(rm); fs.forEach((f, i) => { const m = MM.foe(f.k), p = this.foePos(rm, i); m.position.set(p.x, p.y + (m.userData.fly ? Math.sin(this.t * 4 + i) * .15 : Math.abs(Math.sin(this.t * 6 + i)) * .05), p.z); m.rotation.y = Math.PI; if (f.k === 'sombra') m.scale.setScalar(1.2); this.world.add(m); this.fm.push(m); }); }
    // cámara
    const T = THREE;
    // cámara: el objetivo (tx,ty,dist,yaw) lo mueven el jugador y las salas; la cámara real (c) lo sigue suave
    if (this.focus) { const rm = roomById(this.focus); if (!rm) { this.focus = null; UI.leaveRoom(); } else { const V = this.view(), half = Math.tan(THREE.MathUtils.degToRad(19)); this.tx = (rm.c + rm.w / 2) * CW; if (this.fit) { this.fitT = .6; this.fit = 0; } if (this.fitT > 0) { this.fitT -= dt; this.dist = this.fitDist(rm); } this.ty = -(rm.r + .5) * CH - (this.H / 2 - (V.top + V.bot) / 2) * (2 * this.dist * half / this.H); if (this.dist > this.fitDist(rm) * 2.3) UI.leaveRoom(); } }
    else this.yaw = 0;
    const C = this.c, k = Math.min(1, dt * 9); C.x += (this.tx - C.x) * k; C.y += (this.ty - C.y) * k; C.d += (this.dist - C.d) * k; C.yaw += (this.yaw - C.yaw) * k;
    const cx = C.x + Math.sin(C.yaw) * C.d, cz = Math.cos(C.yaw) * C.d - 1.5;
    this.cam.position.set(cx, C.y + C.d * .04, cz); this.cam.lookAt(C.x, C.y, -1.5);
    // brillo según energía e incursión
    const dark = S.res.luz <= 0 ? .45 : 0; this.hemi.intensity = .85 - dark; this.sun.intensity = .55 - dark * .5;
    const deep = Math.max(...S.rooms.map(r => r.r)) + 1; for (const f of this.flies.children) { const u = f.userData, t = this.t * u.s + u.p; f.position.set(clamp(u.x + Math.sin(t) * 3, 0, COLS * CW), -((u.r % deep) + .5) * CH + Math.sin(t * 1.7) * .6, -.4 + Math.cos(t * .8) * .3); f.visible = S.set.q !== 'low'; f.scale.setScalar(.7 + Math.sin(t * 6) * .3); }
    for (const p of this.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; } this.parts = this.parts.filter(p => p.life > 0);
  },
  // zona libre de la pantalla entre el HUD de arriba y el panel de la sala: ahí se encuadra la sala para que se vean los Brotes
  view() { const rb = document.getElementById('roombar'), top = Math.max(0, ...['top', 'clanbtn', 'amber'].map(id => { const el = document.getElementById(id); return el ? el.getBoundingClientRect().bottom : 0; })) + 4, r = rb && !rb.classList.contains('hidden') ? rb.getBoundingClientRect() : null, bot = r && r.height ? r.top - 4 : this.H - 70; return bot - top > 70 ? { top, bot } : { top:0, bot:this.H }; },
  fitDist(rm) { const half = Math.tan(THREE.MathUtils.degToRad(19)), asp = this.W / this.H, V = this.view(), k = this.H / Math.max(70, V.bot - V.top), w = rm.w * CW * .5 + .6, h = CH * .5 + .5; return Math.max(5, w / (half * asp), h / half * k) * 1.04; },
  maxRow() { return Math.max(...S.rooms.map(r => r.r)); },
  clampGoal() { this.tx = clamp(this.tx, -2, COLS * CW + 2); this.ty = clamp(this.ty, -(this.maxRow() + 2.5) * CH, 9); this.dist = clamp(this.dist, this.focus ? 4 : 7, 75); },
  unitsPerPx() { return 2 * (this.c.d) * Math.tan(THREE.MathUtils.degToRad(19)) / this.H; },
  // zoom anclado al punto bajo los dedos/cursor: lo que miras se queda bajo tus dedos
  zoomAt(sx, sy, f) {
    const d0 = this.dist, d1 = clamp(d0 * f, this.focus ? 4 : 7, 75); if (this.focus) { this.dist = d1; return; }
    const u = this.unitsPerPx(), wx = this.c.x + (sx - this.W / 2) * u, wy = this.c.y - (sy - this.H / 2) * u, r = d1 / d0;
    this.tx = wx - (wx - this.tx) * r; this.ty = wy - (wy - this.ty) * r; this.dist = d1; this.clampGoal();
  },
  foesIn(rm) { const out = []; if (rm.inc) out.push(...rm.inc.foes); if (S.raid && S.raid.at === rm.id) out.push(...S.raid.foes); return out; },
  foePos(rm, i) { const B = this.roomBox(rm); return { x:rm.t === 'puerta' && S.raid && S.raid.door > 0 ? .9 + i * .35 : B.x1 - .3 - i * .5, y:B.y, z:-1 - (i % 3) * .5 }; },
  puff(x, y, z) { const s = this.scr(x, y, z); if (s.ok) for (let i = 0; i < 6; i++) this.parts.push({ x:s.x, y:s.y, vx:rnd(-50, 50), vy:rnd(-70, -10), g:60, life:.7, max:.7, e:'spark', sz:12, rot:rnd(0, 6) }); },
  pops:{}, pop(id) { this.pops[id] = this.t; }, dmgT:0,
  scr(x, y, z) { const v = this.v.set(x, y, z).project(this.cam); return { x:(v.x + 1) / 2 * this.W, y:(1 - v.y) / 2 * this.H, ok:v.z < 1 }; },
  burst(x, y, e, n = 6) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28; this.parts.push({ x, y, vx:Math.cos(a) * 130 * Math.random(), vy:Math.sin(a) * 130 * Math.random() - 90, g:240, life:1, max:1, e, sz:16 + Math.random() * 8, rot:rnd(0, 6), vr:rnd(-6, 6) }); } },
  floater(x, y, txt, ic, col = '#ffe082') { this.parts.push({ x, y, vx:0, vy:-50, life:1.4, max:1.4, txt, ic, col }); },
  pill(px, py, txt, bg, fs = 11) { const x = this.x; x.font = `800 ${fs}px ui-rounded,system-ui,sans-serif`; const w = x.measureText(txt).width + fs, h = fs + 8, r = h / 2, l = px - w / 2, t = py - h / 2; x.fillStyle = bg; x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, px, py + 1); return w; },
  pillI(px, py, ic, txt, bg, fs = 11) { const x = this.x; x.font = `800 ${fs}px ui-rounded,system-ui,sans-serif`; const tw = txt ? x.measureText(txt).width : 0, w = tw + fs + (ic ? fs + 6 : 0), h = fs + 9, r = h / 2, l = px - w / 2, t = py - h / 2; x.fillStyle = bg; x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.fill(); if (ic) ICO.draw(x, ic, l + fs * .5 + (fs + 4) / 2, py, fs + 4); x.fillStyle = '#fff'; x.textAlign = 'left'; x.textBaseline = 'middle'; if (txt) x.fillText(txt, l + fs * .5 + (ic ? fs + 6 : 0), py + 1); return w; },
  img:{}, spr(e) { let c = this.img[e]; if (c) return c; c = document.createElement('canvas'); c.width = c.height = 72; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '56px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.fillText(e, 36, 40); return this.img[e] = c; },
  draw() {
    this.ren.render(this.scene, this.cam);
    const x = this.x; x.setTransform(this.od, 0, 0, this.od, 0, 0); x.clearRect(0, 0, this.W, this.H);
    if (S.raid) { x.fillStyle = `rgba(200,0,30,${.08 + Math.sin(this.t * 5) * .05})`; x.fillRect(0, 0, this.W, this.H); }
    const scale = this.pxPerUnit(), small = scale < 12, boxes = [], free = (x0, y0, w, h) => { for (const b of boxes) if (x0 < b[2] && x0 + w > b[0] && y0 < b[3] && y0 + h > b[1]) return false; boxes.push([x0, y0, x0 + w, y0 + h]); return true; };
    for (const rm of S.rooms) {
      const D = ROOMS[rm.t], cx = (rm.c + rm.w / 2) * CW, top = -rm.r * CH - .25, s = this.scr(cx, top, 0); if (!s.ok || s.y < -40 || s.y > this.H + 40) continue;
      if (rm.t === 'raiz') continue;
      if (rm.inc) { ICO.draw(x, FOES[rm.inc.foes[0].k].e, s.x, s.y + 22 - Math.abs(Math.sin(this.t * 6)) * 6, 30); ICO.draw(x, 'alert', s.x + 16, s.y + 10, 16); continue; }
      if (rm.ready) { const b = this.scr(cx, -(rm.r + .55) * CH, .3), bob = Math.abs(Math.sin(this.t * 4 + rm.id)) * 8, pulse = 1 + Math.sin(this.t * 6 + rm.id) * .08; x.globalAlpha = .35; x.fillStyle = RES[D.res].c; x.beginPath(); x.arc(b.x, b.y - bob, 24 * pulse, 0, 7); x.fill(); x.globalAlpha = 1; x.fillStyle = '#fff'; x.beginPath(); x.arc(b.x, b.y - bob, 19, 0, 7); x.fill(); ICO.draw(x, RES[D.res].e, b.x, b.y - bob, 28 * pulse); }
      if (!small) {
        const ws = workers(rm).length, cap = rm.t === 'puerta' ? 4 : capOf(rm);
        const idle = D.stat && !ws.length && rm.t !== 'puerta', dim = D.res && !powerOn() && rm.t !== 'generador';
        let label = `${rm.lv > 1 ? 'Nv' + rm.lv + ' ' : ''}${scale > 30 && rm.w * scale * 3 > 150 ? D.n : ''}${cap ? ' ' + ws + '/' + cap : ''}`.trim();
        this.x.font = '800 10px ui-rounded,system-ui,sans-serif'; const lw = this.x.measureText(label).width + 32;
        if (free(s.x - lw / 2, s.y + 3, lw, 19)) { this.pillI(s.x, s.y + 12, idle ? 'sleep' : dim ? 'dark' : D.e, label, idle ? 'rgba(120,60,20,.88)' : 'rgba(30,18,50,.8)', 10); }
        if ((D.res || rm.t === 'faro' || rm.t === 'nido') && rm.prog > 0 && !rm.ready) { const bw = Math.min(90, rm.w * scale * 2.2), by = s.y + 26; x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(s.x - bw / 2, by, bw, 5); x.fillStyle = rm.t === 'nido' ? '#f48fb1' : (RES[D.res] || { c:'#ffb300' }).c; x.fillRect(s.x - bw / 2, by, bw * rm.prog, 5); }
        if (rm.craft) { const p = clamp(1 - (rm.craft.end - now()) / (rm.craft.end - rm.craft.st), 0, 1); this.pillI(s.x, s.y + 40, p >= 1 ? 'gift' : 'hammer2', p >= 1 ? '¡Listo!' : Math.round(p * 100) + '%', p >= 1 ? 'rgba(46,160,67,.95)' : 'rgba(120,80,40,.9)', 10); }
      }
    }
    if (S.raid && S.raid.door > 0) { const d = S.rooms.find(r => r.t === 'puerta'), s = this.scr(.5, -.4, 0); if (s.ok) { this.pillI(s.x + 40, s.y - 18, 'door', `${Math.ceil(S.raid.door)}/${Math.ceil(S.raid.doorMax)}`, 'rgba(200,30,50,.95)', 11); } }
    // nombres de Brotes al entrar en una sala
    if (this.focus) for (const b of S.brotes) { const e = this.bm[b.id]; if (!e || !e.m.visible || e.room !== this.focus) continue; const s = this.scr(e.m.position.x, e.m.position.y + .95, e.m.position.z); if (s.ok) this.pillI(s.x, s.y, b.ko ? 'hap0' : b.leg ? 'star' : null, `${b.n.split(' ')[0]} · ${b.lv}`, b.leg ? 'rgba(255,160,0,.92)' : 'rgba(30,18,50,.8)', 10); if (!b.ko && b.hp < maxHp(b) * .99) { x.fillStyle = '#000a'; x.fillRect(s.x - 18, s.y + 9, 36, 4); x.fillStyle = '#66bb6a'; x.fillRect(s.x - 18, s.y + 9, 36 * b.hp / maxHp(b), 4); } }
    for (const p of this.parts) { x.globalAlpha = Math.min(1, p.life / (p.max * .5)); if (p.txt) { x.font = `900 ${p.small ? 13 : 17}px ui-rounded,system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 4; x.strokeStyle = 'rgba(30,15,50,.8)'; const tw = x.measureText(p.txt).width, ox = p.ic ? 11 : 0; x.strokeText(p.txt, p.x - ox, p.y); x.fillStyle = p.col; x.fillText(p.txt, p.x - ox, p.y); if (p.ic) ICO.draw(x, p.ic, p.x + tw / 2 + 2, p.y, 20); } else { x.save(); x.translate(p.x, p.y); x.rotate((p.rot || 0) + (p.vr || 0) * (p.max - p.life)); ICO.draw(x, p.e, 0, 0, p.sz * (.6 + .4 * Math.min(1, p.life / p.max * 2))); x.restore(); } }
    // brillos de los Brotes brillantes, zzz en el Nido de noche, gotas en evento de goteras
    for (const b of S.brotes) { const e = this.bm[b.id]; if (!e || !e.m.visible) continue; const rm = roomById(e.room); if (b.shiny && Math.sin(this.t * 3 + b.id) > .7) { const s = this.scr(e.m.position.x + .25, e.m.position.y + .8, e.m.position.z); if (s.ok) { x.globalAlpha = (Math.sin(this.t * 3 + b.id) - .7) / .3; ICO.draw(x, 'spark', s.x, s.y, 14, '#fff59d'); x.globalAlpha = 1; } } if (rm && rm.t === 'nido' && isNight() && scale > 8) { const s = this.scr(e.m.position.x, e.m.position.y + .6, e.m.position.z), k = (this.t * .6 + b.id * .3) % 1; if (s.ok) { x.globalAlpha = 1 - k; ICO.draw(x, 'sleep', s.x + k * 14, s.y - k * 22, 12 + k * 6, '#b3e5fc'); x.globalAlpha = 1; } } }
    if (evOn('leak')) for (let i = 0; i < 8; i++) { const k = (this.t * .7 + i * .37) % 1, s = this.scr((i * 3.3) % (COLS * CW), -4 * CH - k * 4 * CH, -.5); if (s.ok) ICO.draw(x, 'leak', s.x, s.y, 12, '#4fc3f7'); }
    x.globalAlpha = 1;
  },
  // modo foto: compone la vista 3D con el emblema y el nombre del clan
  snap() {
    this.ren.render(this.scene, this.cam); const c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height; const g = c.getContext('2d'); g.drawImage(this.cv, 0, 0); g.drawImage(this.ov, 0, 0, c.width, c.height);
    const s = c.width / this.W, e = UI.emblemCanvas(S.clan.emb, 128); g.fillStyle = 'rgba(20,10,40,.7)'; g.fillRect(0, c.height - 70 * s, c.width, 70 * s); g.drawImage(e, 12 * s, c.height - 64 * s, 58 * s, 58 * s); g.fillStyle = '#fff'; g.font = `900 ${20 * s}px ui-rounded,system-ui,sans-serif`; g.fillText(S.clan.name, 80 * s, c.height - 38 * s); g.font = `700 ${12 * s}px ui-rounded,system-ui,sans-serif`; g.fillStyle = '#ffe082'; g.fillText(`${clanTitle()} · nivel ${S.clan.lv} · ${pop()} Brotes · Micelia`, 80 * s, c.height - 16 * s);
    return c.toDataURL('image/png');
  },
  pxPerUnit() { const a = this.scr(this.tx, this.ty, 0), b = this.scr(this.tx + 1, this.ty, 0); return Math.abs(b.x - a.x); },
  // ---------- entrada ----------
  hit(sx, sy) {
    this.ray.setFromCamera({ x:sx / this.W * 2 - 1, y:-(sy / this.H) * 2 + 1 }, this.cam);
    const pl = new THREE.Plane(new THREE.Vector3(0, 0, 1), 1.5), p = new THREE.Vector3(); if (!this.ray.ray.intersectPlane(pl, p)) return null;
    return { x:p.x, y:p.y, c:Math.floor(p.x / CW), r:Math.floor(-p.y / CH) };
  },
  input() {
    const cv = this.ov, P = new Map(); let drag = null, moved = false, pinch = null, lastTap = 0;
    const start = (x, y) => { drag = { x, y, tx:this.tx, ty:this.ty, yaw:this.yaw, u:this.unitsPerPx() }; };
    cv.addEventListener('pointerdown', e => { AU.init(); cv.setPointerCapture(e.pointerId); P.set(e.pointerId, { x:e.clientX, y:e.clientY }); if (P.size === 1) { start(e.clientX, e.clientY); moved = false; } if (P.size === 2) { const [a, b] = [...P.values()]; pinch = { d:Math.hypot(a.x - b.x, a.y - b.y) }; moved = true; } });
    cv.addEventListener('pointermove', e => {
      if (!P.has(e.pointerId)) return; P.set(e.pointerId, { x:e.clientX, y:e.clientY });
      if (pinch && P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (d > 10) { this.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, Math.pow(pinch.d / d, S.set.cam || 1)); pinch.d = d; } return; }
      if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.hypot(dx, dy) > 8) moved = true; if (!moved) return;
      if (this.focus) { this.yaw = clamp(drag.yaw - dx * .005 * (S.set.cam || 1), -.85, .85); return; }
      this.tx = drag.tx - dx * drag.u; this.ty = drag.ty + dy * drag.u; this.clampGoal(); this.c.x = this.tx; this.c.y = this.ty; // pegado al dedo
    });
    const up = e => { P.delete(e.pointerId); if (!P.size) { if (drag && !moved) { const t = performance.now(); if (t - lastTap < 280) { lastTap = 0; this.dbl(e.clientX, e.clientY); } else { lastTap = t; this.tap(e.clientX, e.clientY); } } drag = null; pinch = null; } else if (P.size === 1) { const [q] = [...P.values()]; start(q.x, q.y); pinch = null; } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { P.delete(e.pointerId); drag = null; pinch = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); this.zoomAt(e.clientX, e.clientY, Math.pow(e.deltaY > 0 ? 1.12 : .89, S.set.cam || 1)); }, { passive:false });
  },
  // doble toque: dentro de una sala sale; fuera acerca la vista a ese punto
  dbl(sx, sy) { if (this.focus) { UI.leaveRoom(); return; } this.zoomAt(sx, sy, .55); },
  tap(sx, sy) {
    if (!S) return;
    // iconos de recurso listo
    for (const rm of S.rooms) if (rm.ready) { const b = this.scr((rm.c + rm.w / 2) * CW, -(rm.r + .55) * CH, .3); if (Math.hypot(b.x - sx, b.y - sy) < 34) { const res = ROOMS[rm.t].res, r = collectAllOf(res); this.burst(sx, sy, RES[res].e, 7); this.floater(sx, sy - 30, '+' + r.tot, RES[res].e); this.floater(sx, sy - 56, '+' + r.amb, 'ambar'); UI.flyAmber(sx, sy); return; } }
    const h = this.hit(sx, sy); if (!h) return;
    if (this.build) { if (this.valid.some(([r, c]) => r === h.r && c === h.c)) { const rm = build(this.build, h.r, h.c); if (rm) { this.burst(sx, sy, 'frag', 8); this.burst(sx, sy + 10, 'dust', 12); this.pop(rm.id); UI.afterBuild(rm); } } else AU.err(); return; }
    // Brote tocado (en la sala abierta)
    if (this.focus) { let best = null, bd = 40; for (const b of S.brotes) { const e = this.bm[b.id]; if (!e || !e.m.visible || e.room !== this.focus) continue; const s = this.scr(e.m.position.x, e.m.position.y + .35, e.m.position.z), d = Math.hypot(s.x - sx, s.y - sy); if (d < bd) { bd = d; best = b; } } if (best) { AU.pop(); UI.brote(best.id); return; } }
    if (h.y > 0 && !this.focus) { AU.click(); UI.open('clan'); return; }
    const rm = h.c >= 0 && h.c < COLS && h.r >= 0 && roomAt(h.r, h.c);
    if (rm && rm.t !== 'raiz') { if (rm.id !== this.focus) { AU.click(); UI.enterRoom(rm.id); } }
    else if (this.focus) UI.leaveRoom();
  },
};
function lerpAng(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }

const isNight = () => { const h = new Date(now()).getHours(); return h >= 22 || h < 7; };
