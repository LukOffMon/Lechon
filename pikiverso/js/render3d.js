'use strict';
/* Pikiverso — motor 3D real (Three.js/WebGL). Cámaras: 3D perspectiva, ISO ortográfica y Plano cenital.
   Coordenadas: la casilla (x,y) del mapa ocupa [x,x+1]×[y,y+1] en el plano XZ, Y es la altura. */
const R = {
  t:0, cam:{ x:10, y:10 }, deco:null, sel:null, parts:[], wx:[], bf:null, bfT:45, spawnT:1, syncT:0, autoT:6,
  an:[], vis:[], npcs:[], hybs:[], pet:null, sig:{}, spinners:[], lights:[], labels:[], bubbles:[],
  init(cv) {
    const T = THREE; this.cv = cv; const q = this.quality();
    try { this.ren = new T.WebGLRenderer({ canvas:cv, antialias:q !== 'low', powerPreference:'high-performance' }); } catch (e) { try { this.ren = new T.WebGLRenderer({ canvas:cv, antialias:false }); } catch (e2) { const er = new Error('NO_WEBGL'); er.noWebGL = 1; throw er; } }
    this.ov = document.createElement('canvas'); this.ov.id = 'ov'; cv.after(this.ov); this.x = this.ov.getContext('2d');
    this.scene = new T.Scene();
    this.hemi = new T.HemisphereLight(0xffffff, 0x6b8f4e, .7); this.sun = new T.DirectionalLight(0xfff4e0, .8); this.sun.position.set(-10, 25, 14);
    this.scene.add(this.hemi, this.sun);
    this.persp = new T.PerspectiveCamera(36, 1, .5, 400); this.ortho = new T.OrthographicCamera(-1, 1, 1, -1, .5, 400);
    this.root = new T.Group(); this.scene.add(this.root);
    this.ray = new T.Raycaster(); this.plane = new T.Plane(new T.Vector3(0, 1, 0), 0); this.v3 = new T.Vector3();
    addEventListener('resize', () => this.resize()); this.resize(); this.input();
  },
  quality() { return window.S && S.set.q !== 'auto' ? S.set.q : ((navigator.hardwareConcurrency || 4) <= 4 || (navigator.deviceMemory || 4) <= 3 ? 'low' : 'high'); },
  resize() {
    const q = this.quality(); this.W = innerWidth; this.H = innerHeight;
    this.dpr = Math.min(devicePixelRatio || 1, q === 'low' ? 1 : 1.75);
    this.ren.setPixelRatio(this.dpr); this.ren.setSize(this.W, this.H);
    const od = Math.min(devicePixelRatio || 1, 2); this.ov.width = this.W * od; this.ov.height = this.H * od; this.ov.style.width = this.W + 'px'; this.ov.style.height = this.H + 'px'; this.od = od;
    this.persp.aspect = this.W / this.H; this.persp.updateProjectionMatrix();
  },
  // ---------- cámara ----------
  updCam() {
    const v = S.set.view, yaw = S.set.yaw, z = S.set.zoom, port = this.W < this.H, tx = this.cam.x, tz = this.cam.y;
    let cam = this.ortho, pitch, dist = 80;
    if (v === '3d') { cam = this.persp; pitch = .82; dist = (port ? 44 : 27) / z; }
    else { pitch = v === 'iso' ? .6155 : 1.42; const h = (port ? 30 : 17) / z, a = this.W / this.H; cam.left = -h * a / 2; cam.right = h * a / 2; cam.top = h / 2; cam.bottom = -h / 2; cam.updateProjectionMatrix(); }
    cam.position.set(tx + Math.cos(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, tz + Math.sin(yaw) * Math.cos(pitch) * dist);
    cam.lookAt(tx, 0, tz); cam.updateMatrixWorld(); this.camera = cam;
  },
  scr(x, y, z) { const v = this.v3.set(x, y, z).project(this.camera); return { x:(v.x + 1) / 2 * this.W, y:(1 - v.y) / 2 * this.H, ok:v.z < 1 && v.z > -1 }; },
  ground(sx, sy) { this.ray.setFromCamera({ x:sx / this.W * 2 - 1, y:-(sy / this.H) * 2 + 1 }, this.camera); const o = new THREE.Vector3(); return this.ray.ray.intersectPlane(this.plane, o) ? { x:o.x, y:o.z } : null; },
  pxSize(x, y, z, h) { const a = this.scr(x, y, z), b = this.scr(x, y + h, z); return Math.abs(a.y - b.y); },
  // ---------- iconos (sprites emoji) ----------
  iconMat:{},
  icon(e, s = .6) {
    let m = this.iconMat[e];
    if (!m) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '100px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.fillText(e, 64, 72); const tx = new THREE.CanvasTexture(c); m = this.iconMat[e] = new THREE.SpriteMaterial({ map:tx, depthWrite:false, transparent:true }); }
    const sp = new THREE.Sprite(m); sp.scale.set(s, s, s); return sp;
  },
  img:{},
  spr(e) { let c = this.img[e]; if (c) return c; c = document.createElement('canvas'); c.width = c.height = 72; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '56px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.fillText(e, 36, 40); return this.img[e] = c; },
  // ---------- construcción del mundo ----------
  clear(g) { while (g.children.length) g.remove(g.children[0]); },
  resetWorld() {
    const T = THREE, Wd = WK[S.cur];
    this.clear(this.root); this.sig = {}; this.an = []; this.vis = []; this.npcs = []; this.hybs = []; this.pet = null; this.parts = []; this.wx = []; this.spinners = []; this.lights = [];
    this.layers = {}; ['static', 'hab', 'st', 'deco', 'act', 'fx'].forEach(k => { this.layers[k] = new T.Group(); this.root.add(this.layers[k]); });
    this.habG = []; this.stG = [];
    for (let i = 0; i < 8; i++) { const g = new T.Group(); this.layers.hab.add(g); this.habG.push(g); }
    for (let j = 0; j < 6; j++) { const g = new T.Group(); this.layers.st.add(g); this.stG.push(g); }
    this.buildSky(); this.buildGround(); this.buildScenery();
    // monedas, selección, flecha, mariposa
    this.coins = PLOTS.map(() => { const c = M3.coin(); c.visible = false; this.layers.fx.add(c); return c; });
    const selM = new T.MeshBasicMaterial({ color:0xfff176, transparent:true, opacity:.4, depthWrite:false });
    this.selMesh = new T.Mesh(new T.BoxGeometry(3.1, .05, 3.1), selM); this.selMesh.visible = false; this.layers.fx.add(this.selMesh);
    this.arrow = M3.arrow(); this.arrow.visible = false; this.layers.fx.add(this.arrow);
    this.bfMesh = M3.butterfly(); this.bfMesh.visible = false; this.layers.fx.add(this.bfMesh);
    this.decoHi = null;
    this.sync(true); this.makeNpcs();
  },
  buildSky() {
    const Wd = WK[S.cur], c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, Wd.sky[0]); gr.addColorStop(.65, Wd.sky[1]); gr.addColorStop(1, '#ffffff'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    this.scene.background = new THREE.CanvasTexture(c);
    this.scene.fog = new THREE.Fog(new THREE.Color(Wd.sky[1]), 45, 120);
  },
  tileCol(c, i, j, th, Wd) {
    const n = ((i * 73856093) ^ (j * 19349663)) >>> 0, noise = (n % 100) / 100 - .5;
    const g1 = th.g1 || Wd.g1, g2 = th.g2 || Wd.g2, pc = th.path || Wd.path;
    let col = (i + j) & 1 ? g1 : g2, amt = noise * 6;
    if (c === 'P' || c === 'E' || c === 'F' || c === 'N' || c === 'B' || c === 'R') { col = pc; amt = noise * 8; }
    else if (c === 'W') { col = Wd.water; amt = -10; }
    else if (c >= 'a' && c <= 'f') { col = pc; amt = -6; }
    else if (c === 'T') amt -= 6;
    return M3.shadeC(col, amt);
  },
  buildGround() {
    const T = THREE, Wd = WK[S.cur], th = THEMES[S.worlds[S.cur].theme] || {}, M = 5, pos = [], col = [], C = new T.Color();
    const quad = (x0, z0, x1, z1, y, c) => { C.set(c); pos.push(x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0); for (let k = 0; k < 6; k++) col.push(C.r, C.g, C.b); };
    const sand = S.cur === 'polo' ? '#e3f2fd' : S.cur === 'volcan' ? '#4e342e' : S.cur === 'bosque' ? '#fce4ec' : '#f3e0a8';
    for (let j = -M; j < N + M; j++) for (let i = -M; i < N + M; i++) {
      const inside = i >= 0 && j >= 0 && i < N && j < N, d = Math.max(-i - 1, -j - 1, i - N, j - N);
      let c; if (inside) c = this.tileCol(MAP[j][i], i, j, th, Wd); else c = d >= M - 2 ? M3.shadeC(sand, ((i + j) & 1) * 4) : M3.shadeC((i + j) & 1 ? Wd.g1 : Wd.g2, -10);
      quad(i, j, i + 1, j + 1, 0, c);
    }
    // borde de la isla (acantilado)
    const a = -M, b = N + M, dep = 2.2, side = S.cur === 'polo' ? '#90a4ae' : S.cur === 'arrecife' ? '#d7b56d' : '#6d4c41', side2 = M3.shadeC(side, -12);
    const wall = (x0, z0, x1, z1, c) => { C.set(c); pos.push(x0, 0, z0, x0, -dep, z0, x1, -dep, z1, x0, 0, z0, x1, -dep, z1, x1, 0, z1); for (let k = 0; k < 6; k++) col.push(C.r, C.g, C.b); };
    wall(a, b, b, b, side); wall(b, b, b, a, side2); wall(b, a, a, a, side); wall(a, a, a, b, side2);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    this.layers.static.add(new T.Mesh(g, M3.VC));
    // mar
    const og = new T.PlaneGeometry(260, 260, 36, 36); og.rotateX(-Math.PI / 2);
    this.ocean = new T.Mesh(og, new T.MeshLambertMaterial({ color:S.cur === 'volcan' ? '#ff6e40' : S.cur === 'bosque' ? '#b39ddb' : '#29b6f6', emissive:S.cur === 'volcan' ? '#802000' : '#000000' }));
    this.ocean.position.set(N / 2, -.6, N / 2); this.layers.static.add(this.ocean); this.oceanBase = og.attributes.position.array.slice();
    // agua del estanque
    const wm = new T.MeshLambertMaterial({ color:Wd.water, transparent:true, opacity:.85, emissive:S.cur === 'volcan' ? '#ff3d00' : '#003050' });
    this.pond = new T.Mesh(new T.BoxGeometry(3, .1, 3), wm); this.pond.position.set(14.5, .02, 10.5); this.layers.static.add(this.pond);
  },
  buildScenery() {
    const T = THREE, tmp = new T.Group(), Wd = WK[S.cur], q = this.quality();
    const put = (obj, x, z, s = 1, r = -Math.PI / 4, y = 0) => { obj.position.set(x, y, z); obj.scale.setScalar(s); obj.rotation.y = r; tmp.add(obj); return obj; };
    let k = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (MAP[j][i] === 'T' && (q !== 'low' || (i + j) % 2 === 0)) put(M3.tree(S.cur, k++), i + .5 + ((k * 37) % 10 - 5) / 30, j + .5, .9 + (k % 4) * .1, k);
    // margen exterior: bosque, rocas, flores
    const rnd = rng(hashStr(S.cur));
    for (let n = 0; n < (q === 'low' ? 40 : 90); n++) {
      const side = Math.floor(rnd() * 4), t = rnd() * (N + 6) - 3, d = 1 + rnd() * 2.6;
      const x = side === 0 ? t : side === 1 ? N + d : side === 2 ? t : -d, z = side === 0 ? -d : side === 1 ? t : side === 2 ? N + d : t;
      const r = rnd(); if (r < .55) put(M3.tree(S.cur, n + 7), x, z, .8 + rnd() * .5, rnd() * 6); else if (r < .8) { const g = new T.Group(); M3.rock(g, 0, 0, .8 + rnd(), S.cur === 'polo' ? '#cfd8dc' : '#8d8d8d'); put(g, x, z, 1, rnd() * 6); } else { const g = new T.Group(); M3.bush(g, 0, 0, 1.2, S.cur === 'bosque' ? '#f48fb1' : '#43a047'); M3.flowers(g, .2, .2, ['#e91e63', '#ffeb3b', '#fff']); put(g, x, z, 1, 0); }
    }
    // césped y flores dentro del parque (decoración de fondo)
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const c = MAP[j][i]; if (c === 'G' && ((i * 7 + j * 13) % 5 === 0)) { const g = new T.Group(); M3.flowers(g, 0, 0, S.cur === 'polo' ? ['#b3e5fc', '#fff'] : ['#ffeb3b', '#f06292', '#fff']); put(g, i + .25 + ((i * j) % 5) / 10, j + .3, .8, 0); } }
    // montañas y monumento de fondo según el mundo
    const mc = { selva:'#2e7d32', polo:'#eceff1', sabana:'#c48b47', arrecife:'#26a69a', bosque:'#ce93d8', volcan:'#4e342e' }[S.cur];
    for (let n = 0; n < 9; n++) { const a = -2.6 + n * .28, R0 = 48 + (n % 3) * 6, h = 10 + (n * 37 % 9); const g = new T.Group(); M3.m('cone', [6 + (n % 3) * 2, h, 6], mc, 0, h / 2, 0, 1, 1, 1, 0, 0, 0, g); if (S.cur === 'polo' || S.cur === 'sabana' || n % 3 === 0) M3.m('cone', [2.2, 3, 6], S.cur === 'volcan' ? '#ff6d00' : '#fafafa', 0, h - 1.3, 0, 1, 1, 1, 0, 0, 0, g); put(g, N / 2 + Math.cos(a) * R0, N / 2 + Math.sin(a) * R0, 1, n); }
    const back = { selva:'piramide', polo:'iglu', sabana:'baobab', arrecife:'faro', bosque:'castdulce', volcan:'templo' }[S.cur];
    put(M3.landmark(back), -2.8, 6, 2.2, -Math.PI / 4); put(M3.landmark(LUGARES[S.cur][0][0]), N + 2.6, 4, 1.8, -Math.PI / 2);
    // camino: bancos, papeleras y farolas
    const lamps = [[1, 5], [18, 5], [1, 14], [18, 14], [5, 5], [13, 5], [5, 14], [13, 14], [9, 7], [9, 12]];
    for (const [x, y] of lamps) { const l = M3.lamp(); l.position.set(x + .12, 0, y + .12); this.layers.static.add(l); this.lights.push([x + .3, 1, y + .12]); }
    [[8.1, 9.3, Math.PI / 2], [10.9, 11.7, -Math.PI / 2], [3.9, 5.25, 0], [15.1, 14.75, Math.PI]].forEach(([x, z, r]) => put(M3.bench(), x, z, 1, r));
    [[7.85, 5.2], [11.15, 14.8], [1.2, 9.5]].forEach(([x, z]) => put(M3.bin(), x, z, 1, 0));
    // plaza, entrada y edificios
    put(M3.plaza(), 9.5, 10.5, 1, 0); put(M3.gate(), 9.5, 19.5, 1, 0);
    const nest = M3.nest(); nest.position.set(BUILD.N.x + 1, 0, BUILD.N.y + 1); this.layers.static.add(nest); this.nestM = nest;
    const baz = M3.bazaar(); baz.position.set(BUILD.B.x + 1, 0, BUILD.B.y + .5); baz.rotation.y = -Math.PI / 2 + .3; this.layers.static.add(baz);
    const wh = M3.wheel(); wh.position.set(BUILD.R.x + .5, 0, BUILD.R.y + .5); wh.rotation.y = -Math.PI / 4; this.layers.static.add(wh); this.wheelM = wh;
    // nenúfares en el estanque
    for (let n = 0; n < 4; n++) { const g = new T.Group(); M3.m('cyl', [.18, .18, .02, 8], S.cur === 'volcan' ? '#3e2723' : '#66bb6a', 0, 0, 0, 1, 1, 1, 0, 0, 0, g); if (n % 2) M3.m('sph', [.06], '#f8bbd0', .05, .05, 0, 1, 1, 1, 0, 0, 0, g); put(g, 13.4 + (n * 1.1) % 2.8, 9.4 + (n * .9) % 2.6, 1, n, .09); }
    const mesh = new T.Mesh(M3.bakeGeo(tmp), M3.VC); this.layers.static.add(mesh);
    // nubes y aves
    this.clouds = []; for (let n = 0; n < (q === 'low' ? 4 : 8); n++) { const c = M3.cloud(n % 3); c.position.set(-20 + n * 9, 9 + (n % 3) * 2, -10 + (n * 13) % 40); c.scale.setScalar(1 + (n % 3) * .4); this.layers.static.add(c); this.clouds.push(c); }
    this.gulls = []; for (let n = 0; n < 4; n++) { const b = M3.bird2(); this.layers.static.add(b); this.gulls.push({ m:b, a:n * 1.6, r:12 + n * 3, h:7 + n }); }
    this.duck = M3.animal(S.cur === 'polo' ? 'pinguino' : S.cur === 'arrecife' ? 'payaso' : S.cur === 'volcan' ? 'lagarto' : 'cisne'); this.duck.scale.setScalar(.7); this.layers.static.add(this.duck);
  },
  habTier: l => l >= 100 ? 3 : l >= 50 ? 2 : l >= 25 ? 1 : 0,
  aquatic: sk => { const t = M3.specFor(sk).t; return ['fish', 'whale', 'octo', 'shrimp'].includes(t) ? 2 : ['penguin', 'seal', 'turtle', 'crab'].includes(t) || ['hipo', 'coco', 'cisne', 'flamenco'].includes(sk) ? 1 : 0; },
  buildHab(i) {
    const T = THREE, Wd = WK[S.cur], h = S.worlds[S.cur].hab[i], p = PLOTS[i], g = this.habG[i], sk = Wd.sp[i][0], front = p.y < 10 ? 1 : -1;
    this.clear(g); g.position.set(p.x, 0, p.y);
    if (!h.l) {
      const first = i === 0 || S.worlds[S.cur].hab[i - 1].l;
      const slab = new T.Mesh(new T.BoxGeometry(2.9, .04, 2.9), new T.MeshBasicMaterial({ color:first ? 0xffffff : 0x000000, transparent:true, opacity:first ? .22 : .15, depthWrite:false })); slab.position.set(1.5, .03, 1.5); g.add(slab);
      for (const [x, z, w, d] of [[1.5, .08, 2.9, .06], [1.5, 2.92, 2.9, .06], [.08, 1.5, .06, 2.9], [2.92, 1.5, .06, 2.9]]) { const b = new T.Mesh(new T.BoxGeometry(w, .05, d), new T.MeshBasicMaterial({ color:first ? 0xffffff : 0x888888 })); b.position.set(x, .05, z); g.add(b); }
      if (first) { const c = M3.crate(); c.position.set(1.1, 0, 1.6); c.rotation.y = -.6; g.add(c); const s = M3.sign(); s.position.set(1.9, 0, front > 0 ? 2.4 : .6); s.rotation.y = -Math.PI / 4; g.add(s); const ic = this.icon(Wd.sp[i][2], .9); ic.position.set(1.5, 1.6, 1.5); ic.userData.bob = 1; g.add(ic); }
      else { const ic = this.icon('🔒', .6); ic.position.set(1.5, .7, 1.5); g.add(ic); }
      return;
    }
    const tier = this.habTier(h.l), aq = this.aquatic(sk), fc = ['#8d5a3b', '#b0bec5', '#ffca28', '#80deea'][tier];
    g.add(M3.make(`hab:${S.cur}:${i}:${tier}:${aq}`, b => {
      const base = M3.shadeC(Wd.plot, 0);
      M3.m('box', [2.96, .2, 2.96], M3.shadeC(base, -18), 1.5, .1, 1.5, 1, 1, 1, 0, 0, 0, b);
      M3.m('box', [2.8, .04, 2.8], base, 1.5, .22, 1.5, 1, 1, 1, 0, 0, 0, b);
      if (aq) M3.m('box', aq === 2 ? [2.5, .05, 2.5] : [1.4, .05, 1.2], Wd.water, aq === 2 ? 1.5 : 2, .25, aq === 2 ? 1.5 : 1, 1, 1, 1, 0, 0, 0, b);
      // valla
      const posts = []; for (let t = 0; t <= 12; t++) { const u = t / 12 * 2.9 + .05; posts.push([u, .05], [u, 2.95], [.05, u], [2.95, u]); }
      for (const [x, z] of posts) { if (Math.abs(x - 1.5) < .35 && Math.abs(z - (front > 0 ? 2.95 : .05)) < .01) continue; M3.m('box', [.07, .42, .07], fc, x, .42, z, 1, 1, 1, 0, 0, 0, b); }
      for (const y of [.36, .55]) { M3.m('box', [2.9, .05, .04], M3.shadeC(fc, -10), 1.5, y, .05, 1, 1, 1, 0, 0, 0, b); M3.m('box', [.04, .05, 2.9], M3.shadeC(fc, -10), .05, y, 1.5, 1, 1, 1, 0, 0, 0, b); M3.m('box', [.04, .05, 2.9], M3.shadeC(fc, -10), 2.95, y, 1.5, 1, 1, 1, 0, 0, 0, b); for (const x of [.6, 2.4]) M3.m('box', [.9, .05, .04], M3.shadeC(fc, -10), x, y, 2.95 - (front > 0 ? 0 : 2.9), 1, 1, 1, 0, 0, 0, b); }
      // props interiores (más cosas con más nivel)
      if (aq !== 2) { M3.rock(b, .55, .55, .7, S.cur === 'polo' ? '#eceff1' : '#9e9e9e'); M3.bush(b, 2.45, .5, .9, S.cur === 'bosque' ? '#f48fb1' : '#66bb6a'); }
      else { M3.TREE.coral(M3.grp(b, .5, .2, .5), 1, i); M3.rock(b, 2.4, 2.3, .6, '#90a4ae'); }
      M3.m('cyl', [.17, .13, .1, 8], '#90a4ae', 2.4, .27, 2.3, 1, 1, 1, 0, 0, 0, b); M3.m('cyl', [.14, .14, .04, 8], '#8d6e63', 2.4, .32, 2.3, 1, 1, 1, 0, 0, 0, b);
      if (tier >= 1) { const tg = M3.grp(b, .5, .22, 2.45); M3.TREE[{ selva:'palm', polo:'pine', sabana:'acacia', arrecife:'palm', bosque:'candy', volcan:'dead' }[S.cur]](tg, 1, S.cur === 'polo' ? true : 1); tg.scale.setScalar(.6); }
      if (tier >= 2) { M3.m('sph', [.12], '#e53935', 1.2, .34, .7, 1, 1, 1, 0, 0, 0, b); M3.m('tor', [.12, .02, 4, 10], '#fafafa', 1.2, .34, .7, 1, 1, 1, 0, .6, 0, b); M3.flowers(b, 2.6, 1.4, ['#ffeb3b', '#e91e63']); }
      if (tier >= 3) { M3.m('cyl', [.12, .15, .35, 6], '#ffd600', .4, .4, 1.5, 1, 1, 1, 0, 0, 0, b); M3.m('oct', [.15], '#ffd600', .4, .75, 1.5, 1, 1, 1, 0, 0, 0, b); }
      // cartel con el nombre
      M3.m('box', [.6, .3, .05], '#fff8e1', 1.5, .65, front > 0 ? 3.02 : -.02, 1, 1, 1, 0, 0, 0, b); M3.m('box', [.64, .06, .06], fc, 1.5, .82, front > 0 ? 3.02 : -.02, 1, 1, 1, 0, 0, 0, b);
    }));
    const ic = this.icon(Wd.sp[i][2], .32); ic.position.set(1.5, .66, front > 0 ? 3.06 : -.06); g.add(ic);
    if (h.k) { const kp = M3.person(3, 'keeper'); kp.position.set(.4, .22, front > 0 ? 3.35 : -.35); kp.rotation.y = front > 0 ? -Math.PI / 2 : Math.PI / 2; kp.userData.keeper = 1; g.add(kp); }
  },
  buildStall(j) {
    const g = this.stG[j], sp = STALLPOS[j], Ws = S.worlds[S.cur], l = Ws.st[j], st = WK[S.cur].stl[j]; this.clear(g); g.position.set(sp.x + .5, 0, sp.y + .5);
    const facing = sp.x < 9 ? 0 : Math.PI; g.rotation.y = sp.y > 10 ? Math.PI / 2 : -Math.PI / 2;
    if (!l) { const avail = Ws.hab.some(h => h.l) && (j === 0 || Ws.st[j - 1]); if (avail) { const c = M3.crate(); g.add(c); const ic = this.icon(st[0], .5); ic.position.set(0, 1, 0); ic.userData.bob = 1; g.add(ic); } return; }
    const tier = this.habTier(l), cols = ['#e53935', '#1e88e5', '#43a047', '#fb8c00', '#8e24aa', '#ec407a'];
    g.add(M3.kiosk(cols[j], tier)); const ic = this.icon(st[0], .55); ic.position.set(0, 1.25, 0); ic.userData.bob = 1; g.add(ic);
  },
  buildDecos() {
    const L = this.layers.deco; this.clear(L); this.spinners = this.spinners.filter(s => s.static); this.decoLights = [];
    const D = S.worlds[S.cur].deco;
    for (const k in D) {
      const [i, j] = k.split(',').map(Number), d = DECO[D[k]]; if (!d) continue;
      let o = d.lm ? M3.landmark(d.id) : M3.deco(d.id); if (!o) { o = new THREE.Group(); o.add(this.icon(d.e, .8)); o.children[0].position.y = .4; }
      o.position.set(i + .5, 0, j + .5); o.rotation.y = -Math.PI / 4; o.scale.setScalar(d.lm ? .55 : (d.sz ? .75 + (d.sz - 1) * .4 : .8)); L.add(o);
      if (o.userData.spin) this.spinners.push(o.userData.spin);
      if (d.light) this.decoLights.push([i + .5, 1, j + .5]);
    }
  },
  sync(force) {
    const Ws = S.worlds[S.cur];
    for (let i = 0; i < 8; i++) { const h = Ws.hab[i], first = i === 0 || Ws.hab[i - 1].l, s = h.l ? `${this.habTier(h.l)}${h.k}` : 'x' + (first ? 1 : 0); if (force || this.sig['h' + i] !== s) { this.sig['h' + i] = s; this.buildHab(i); } }
    for (let j = 0; j < 6; j++) { const l = Ws.st[j], av = Ws.hab.some(h => h.l) && (j === 0 || Ws.st[j - 1]), s = l ? 'o' + this.habTier(l) : 'x' + (av ? 1 : 0); if (force || this.sig['s' + j] !== s) { this.sig['s' + j] = s; this.buildStall(j); } }
    const ds = JSON.stringify(Ws.deco); if (force || this.sig.deco !== ds) { this.sig.deco = ds; this.buildDecos(); if (this.deco) this.buildDecoHi(); }
    if (force || this.sig.theme !== Ws.theme) { if (!force) { this.resetWorld(); return; } this.sig.theme = Ws.theme; }
    this.syncAnimals(); this.makeNpcs(); this.syncPet(); this.syncHybrids();
  },
  syncAnimals() {
    const W = S.worlds[S.cur], WD = WK[S.cur];
    for (let i = 0; i < 8; i++) {
      const h = W.hab[i], want = h.l ? 1 + (h.l >= 25) + (h.l >= 100) + (h.l >= 300) : 0, have = this.an.filter(a => a.i === i), sk = WD.sp[i][0];
      for (let n = have.length; n < want; n++) {
        const p = PLOTS[i], m = M3.animal(sk); this.layers.act.add(m);
        this.an.push({ i, sp:SPECIES[sk], m, x:p.x + .8 + Math.random() * 1.4, y:p.y + .8 + Math.random() * 1.4, tx:p.x + 1.5, ty:p.y + 1.5, wait:Math.random() * 2, ph:0, f:Math.random() * 6, j:0, cd:0, aq:this.aquatic(sk), hat:null, hatId:'', v:'n' });
      }
      if (have.length > want) have.slice(want).forEach(a => { this.layers.act.remove(a.m); this.an.splice(this.an.indexOf(a), 1); });
      for (const a of this.an.filter(a => a.i === i)) {
        if (a.hatId !== h.h) { if (a.hat) a.m.remove(a.hat); a.hat = h.h ? M3.hat(h.h) : null; if (a.hat) { const tp = a.m.userData.top, hr = a.m.userData.hr || .18; a.hat.position.copy(tp); a.hat.position.y -= hr * .15; a.hat.scale.setScalar(hr * 1.1); a.m.add(a.hat); } a.hatId = h.h; }
        if (a.v !== h.v) { a.v = h.v; this.setVariant(a.m, h.v); }
      }
    }
  },
  varMats:{},
  setVariant(m, v) {
    const mesh = m.userData.mesh; if (!mesh) return;
    if (v === 'n') { mesh.material = M3.VC; return; }
    let mt = this.varMats[v]; if (!mt) mt = this.varMats[v] = new THREE.MeshLambertMaterial({ vertexColors:true, color:v === 's' ? 0xd6f4ff : v === 'g' ? 0xffe28a : 0xffffff, emissive:v === 's' ? 0x0a2a40 : v === 'g' ? 0x3a2600 : 0x220022 });
    mesh.material = mt;
  },
  npcVisible(id) { const st = S.mis.story; return { lulu:1, turbo:1, castor:st >= 2, koala:st >= 5, mimi:has('deco'), pepe:has('bazar'), raton:has('eggs'), tortu:has('worlds') }[id]; },
  makeNpcs() {
    const keys = Object.keys(PATHN).filter(k => k !== ENTRANCE.x + ',' + ENTRANCE.y);
    Object.keys(NPCS).forEach(id => {
      if (!this.npcVisible(id) || this.npcs.some(n => n.id === id)) return;
      const [x, y] = keys[Math.floor(Math.random() * keys.length)].split(',').map(Number), m = M3.npc(id); this.layers.act.add(m);
      this.npcs.push(this.walker({ id, m, sp:.5, cx:x, cy:y, life:1e9, talk:3 + Math.random() * 8 }));
    });
  },
  syncPet() {
    const id = S.pet; if ((this.pet && this.pet.id) === id) return;
    if (this.pet) this.layers.act.remove(this.pet.m); this.pet = null; if (!id) return;
    const m = M3.pet(id); this.layers.act.add(m); this.pet = { id, m, x:this.cam.x, y:this.cam.y + 1, tx:this.cam.x, ty:this.cam.y, ph:0, f:0, wait:1, task:null };
  },
  syncHybrids() {
    const keys = Object.keys(S.hyb).slice(-6); if (this.sig.hyb === keys.join()) return; this.sig.hyb = keys.join();
    this.hybs.forEach(h => this.layers.act.remove(h.m)); this.hybs = keys.map((k, n) => { const m = M3.animal(k); m.scale.setScalar(.85); this.layers.act.add(m); return { k, m, x:11 + (n % 3), y:7 + (n % 2), tx:12, ty:7.5, wait:n, ph:0, f:0 }; });
  },
  walker(o) { const nb = PATHN[o.cx + ',' + o.cy]; const n = nb[Math.floor(Math.random() * nb.length)]; return Object.assign({ px:o.cx, py:o.cy, nx:n[0], ny:n[1], p:0, a:0, ox:(Math.random() - .5) * .45, oy:(Math.random() - .5) * .45, ph:Math.random() * 6, wait:0, bub:null, bt:0, f:0 }, o); },
  stepWalker(v, dt) {
    if (v.wait > 0) { v.wait -= dt; v.ph = 0; }
    else {
      v.p += dt * v.sp; v.ph += dt * 10;
      while (v.p >= 1) {
        v.p -= 1; v.px = v.cx; v.py = v.cy; v.cx = v.nx; v.cy = v.ny;
        let o = PATHN[v.cx + ',' + v.cy].filter(n => !(n[0] === v.px && n[1] === v.py) && !(n[0] === ENTRANCE.x && n[1] === ENTRANCE.y));
        if (!o.length) o = PATHN[v.cx + ',' + v.cy];
        const n = o[Math.floor(Math.random() * o.length)]; v.nx = n[0]; v.ny = n[1];
        if (v.id && Math.random() < .25) v.wait = 1 + Math.random() * 3;
      }
    }
    v.x = v.cx + (v.nx - v.cx) * v.p + .5 + v.ox; v.y = v.cy + (v.ny - v.cy) * v.p + .5 + v.oy;
    const tf = Math.atan2(-(v.ny - v.cy), v.nx - v.cx); v.f = lerpAng(v.f, tf, .2);
  },
  place(m, x, y, z, f, sq) { m.position.set(x, z, y); m.rotation.y = f; m.scale.y = m.scale.x * (1 - (sq || 0)); },
  update(dt) {
    this.t += dt; const q = this.quality(), W = S.worlds[S.cur];
    this.syncT -= dt; if (this.syncT <= 0) { this.syncT = .5; this.sync(); }
    // animales
    for (const a of this.an) {
      a.cd -= dt; a.j = Math.max(0, a.j - dt); const p = PLOTS[a.i];
      if (a.wait > 0) { a.wait -= dt; a.ph = 0; }
      else {
        const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
        if (d < .05) { a.wait = 1 + Math.random() * 3.5; a.tx = p.x + .55 + Math.random() * 1.9; a.ty = p.y + .55 + Math.random() * 1.9; }
        else { const st = Math.min(d, (a.aq === 2 ? .5 : .55) * dt); a.x += dx / d * st; a.y += dy / d * st; a.ph += dt * 11; a.f = lerpAng(a.f, Math.atan2(-dy, dx), .15); }
      }
      const u = a.m.userData, hop = a.aq === 2 ? .12 + Math.sin(this.t * 2 + a.x) * .05 : u.fly ? .5 + Math.sin(this.t * 3 + a.x) * .12 : a.ph ? Math.abs(Math.sin(a.ph)) * .1 : 0;
      const jz = a.j > 0 ? Math.sin((1 - a.j / .6) * Math.PI) * .6 : 0, sq = a.j > .5 ? .18 : a.ph ? Math.sin(a.ph * 2) * .06 : Math.sin(this.t * 2.2 + a.x) * .03;
      this.place(a.m, a.x, a.y, .22 + hop + jz, a.f + (a.aq === 2 ? Math.sin(this.t * 5 + a.x) * .2 : 0), sq);
      if (a.j > 0) a.m.rotation.z = Math.sin(a.j * 20) * .15; else a.m.rotation.z = a.ph ? Math.sin(a.ph) * .06 : 0;
      if (a.v === 'r' && u.mesh) u.mesh.material.color.setHSL((this.t * .3) % 1, .6, .8);
    }
    // visitantes
    const cap = Math.min(visitors(S.cur), q === 'low' ? 12 : 26);
    this.spawnT -= dt;
    if (this.spawnT <= 0 && this.vis.length < cap) {
      this.spawnT = Math.max(.6, 3 - cap / 12); const vip = Math.random() < .06, idx = Math.floor(Math.random() * 10);
      const m = M3.person(idx, vip ? 'vip' : ''); this.layers.act.add(m);
      this.vis.push(this.walker({ m, cx:ENTRANCE.x, cy:ENTRANCE.y, sp:.8 + Math.random() * .6, life:40 + Math.random() * 50, vip }));
    }
    for (const v of this.vis) {
      this.stepWalker(v, dt); v.life -= dt;
      const s = v.life < 1 ? Math.max(.01, v.life) : Math.min(1, (v.a += dt * 2)); v.m.scale.setScalar(s);
      this.place(v.m, v.x, v.y, Math.abs(Math.sin(v.ph)) * .05, v.f, 0);
      v.bt -= dt; if (v.bt <= 0) { v.bub = null; if (Math.random() < .12) { v.bub = BUBBLES[Math.floor(Math.random() * BUBBLES.length)]; v.bt = 1.8; } else v.bt = 1.5; }
    }
    this.vis = this.vis.filter(v => { if (v.life > 0) return true; this.layers.act.remove(v.m); return false; });
    for (const n of this.npcs) { this.stepWalker(n, dt); this.place(n.m, n.x, n.y, Math.abs(Math.sin(n.ph)) * .07, n.f, n.ph ? Math.sin(n.ph * 2) * .04 : 0); n.talk -= dt; if (n.talk <= 0) { n.talk = 9 + Math.random() * 14; n.say = NPCS[n.id].l[Math.floor(Math.random() * NPCS[n.id].l.length)]; n.sayT = 3.5; } n.sayT = (n.sayT || 0) - dt; }
    this.updPet(dt); this.updHyb(dt); this.updInc(dt);
    // monedas sobre los hábitats
    PLOTS.forEach((p, i) => { const h = W.hab[i], c = this.coins[i], show = h.l && !h.k && h.t > 0; c.visible = !!show; if (!show) return; const full = RATES[S.cur] && h.t >= RATES[S.cur].hab[i] * tankSec() * .98; c.position.set(p.x + 1.5, 1.4 + Math.abs(Math.sin(this.t * (full ? 5 : 2.5) + i)) * .25, p.y + 1.5); c.rotation.y = this.t * 3; c.scale.setScalar(full ? 1.6 : 1.1); });
    // decoración que gira, edificios
    for (const s of this.spinners) { const ax = s.userData.axis || 'y'; s.rotation[ax] += dt * (ax === 'y' ? 1.2 : .6); }
    if (this.wheelM && this.wheelM.userData.spin) this.wheelM.userData.spin.rotation.x += dt * (spinReady() ? 1.5 : .2);
    this.layers.hab.children.concat(this.layers.st.children).forEach(g => g.children.forEach(c => { if (c.userData.bob) c.position.y = (c.userData.by = c.userData.by || c.position.y) + Math.sin(this.t * 3) * .08; if (c.userData.keeper) c.position.y = .22 + Math.abs(Math.sin(this.t * 3)) * .03; }));
    // selección y flecha
    this.selMesh.visible = !!(this.sel && this.sel.k === 'hab'); if (this.selMesh.visible) { const p = PLOTS[this.sel.i]; this.selMesh.position.set(p.x + 1.5, .28, p.y + 1.5); this.selMesh.material.opacity = .25 + Math.sin(this.t * 6) * .15; }
    const hint = this.hintTarget(); this.arrow.visible = !!hint; if (hint) { this.arrow.position.set(hint.x, 2.3 + Math.abs(Math.sin(this.t * 4)) * .5, hint.y); this.arrow.rotation.y = this.t * 2; }
    if (this.decoHi) this.decoHi.material.opacity = .25 + Math.sin(this.t * 4) * .1;
    // mar, nubes, aves, pato
    if (q !== 'low' && this.ocean) { const a = this.ocean.geometry.attributes.position, b = this.oceanBase; for (let k = 0; k < a.count; k++) a.array[k * 3 + 1] = Math.sin(b[k * 3] * .25 + this.t) * .12 + Math.cos(b[k * 3 + 2] * .3 + this.t * .8) * .1; a.needsUpdate = true; }
    for (const c of this.clouds) { c.position.x += dt * .6; if (c.position.x > 50) c.position.x = -30; }
    for (const g of this.gulls) { g.a += dt * .25; g.m.position.set(N / 2 + Math.cos(g.a) * g.r, g.h + Math.sin(g.a * 3) * .5, N / 2 + Math.sin(g.a) * g.r); g.m.rotation.y = -g.a - Math.PI; g.m.rotation.x = Math.sin(this.t * 8 + g.a) * .3; }
    { const a = this.t * .35; this.duck.position.set(14.5 + Math.cos(a) * .9, .08, 10.5 + Math.sin(a) * .9); this.duck.rotation.y = -a - Math.PI / 2; }
    // mariposa dorada (evento)
    this.bfT -= dt * (1 + .1 * U('lucky') + .1 * perk('luck'));
    if (!this.bf && this.bfT <= 0 && S.mis.story >= 3) { const L = Math.random() < .5; this.bf = { x:L ? -2 : N + 2, y:3 + Math.random() * 14, vx:L ? 1.6 : -1.6, t:0 }; }
    this.bfMesh.visible = !!this.bf;
    if (this.bf) { const b = this.bf; b.t += dt; b.x += b.vx * dt; this.bfMesh.position.set(b.x, 2.6 + Math.sin(b.t * 3) * .5, b.y + Math.sin(b.t * 1.3) * 1.5); this.bfMesh.rotation.y = b.vx > 0 ? 0 : Math.PI; this.bfMesh.children.forEach(c => { if (c.userData.wing) c.rotation.x = c.userData.wing * Math.sin(this.t * 18) * .9; }); if (Math.random() < .3) { const s = this.scr(this.bfMesh.position.x, this.bfMesh.position.y, this.bfMesh.position.z); this.parts.push({ x:s.x, y:s.y, vx:0, vy:20, g:0, life:.8, max:.8, e:'✨', sz:12 }); } if (b.x < -4 || b.x > N + 4) { this.bf = null; this.bfT = 70 + Math.random() * 140; } }
    // partículas 2D
    for (const p of this.parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g || 0) * dt; }
    this.parts = this.parts.filter(p => p.life > 0); if (this.parts.length > 160) this.parts.splice(0, this.parts.length - 160);
    this.updWeather(dt, q);
  },
  updPet(dt) {
    const P = this.pet; if (!P) return; const W = S.worlds[S.cur];
    // ventaja "auto": corre al hábitat más lleno y lo recoge
    if (PET[P.id].perk === 'auto' && !P.task) { this.autoT -= dt; if (this.autoT <= 0) { this.autoT = autoEvery(); let best = -1, bv = 0; W.hab.forEach((h, i) => { if (h.l && !h.k && h.t > bv) { bv = h.t; best = i; } }); if (best >= 0 && bv > 0) { const p = PLOTS[best]; P.task = best; P.tx = p.x + 1.5; P.ty = p.y < 10 ? p.y + 3.4 : p.y - .4; } } }
    const dx = P.tx - P.x, dy = P.ty - P.y, d = Math.hypot(dx, dy);
    if (d > .08) { const sp = P.task !== null && P.task !== undefined ? 3 : 1.6, st = Math.min(d, sp * dt); P.x += dx / d * st; P.y += dy / d * st; P.ph += dt * 14; P.f = lerpAng(P.f, Math.atan2(-dy, dx), .2); }
    else {
      P.ph = 0;
      if (P.task !== null && P.task !== undefined) { const i = P.task; P.task = null; this.collectAt(i, true); }
      else { P.wait -= dt; if (P.wait <= 0) { P.wait = 2 + Math.random() * 4; P.tx = clamp(this.cam.x + (Math.random() - .5) * 4, 1.5, N - 1.5); P.ty = clamp(this.cam.y + (Math.random() - .5) * 4, 1.5, N - 1.5); } }
    }
    const u = P.m.userData; this.place(P.m, P.x, P.y, (u.fly ? .5 + Math.sin(this.t * 3) * .1 : 0) + (P.ph ? Math.abs(Math.sin(P.ph)) * .15 : 0) + (P.j > 0 ? Math.sin((1 - P.j / .6) * Math.PI) * .6 : 0), P.f, P.ph ? Math.sin(P.ph * 2) * .06 : 0);
    P.j = Math.max(0, (P.j || 0) - dt);
  },
  // Incidentes amables (como los de Fallout Shelter, pero sin castigo): si no los atiendes, se resuelven solos
  incT:200, inc:null,
  updInc(dt) {
    const W = S.worlds[S.cur];
    if (!this.inc) { this.incT -= dt; if (this.incT > 0 || S.mis.story < 4) return; this.incT = 240 + Math.random() * 240;
      const owned = W.hab.map((h, i) => h.l ? i : -1).filter(i => i >= 0); if (!owned.length) return;
      const keys = Object.keys(PATHN).filter(k => k !== ENTRANCE.x + ',' + ENTRANCE.y), [x, y] = keys[Math.floor(Math.random() * keys.length)].split(',').map(Number);
      if (Math.random() < .6) { const i = owned[Math.floor(Math.random() * owned.length)], sk = WK[S.cur].sp[i][0], m = M3.animal(sk); this.layers.act.add(m); this.inc = this.walker({ type:'escape', i, sk, m, cx:x, cy:y, sp:1.6, life:45 }); UI.toast({ t:`🚨 ¡Se escapó ${SPECIES[sk].n}! Tócalo para devolverlo`, c:'bad' }); AU.voice(SPECIES[sk]); }
      else { const m = M3.person(0, ''); m.scale.setScalar(.75); this.layers.act.add(m); this.inc = this.walker({ type:'lost', m, cx:x, cy:y, sp:.4, life:50 }); UI.toast({ t:'😭 Un niño se perdió en el parque. ¡Ayúdalo!' }); }
      return; }
    const v = this.inc; this.stepWalker(v, dt); v.life -= dt; this.place(v.m, v.x, v.y, Math.abs(Math.sin(v.ph)) * .15, v.f, 0);
    if (v.life <= 0) { this.layers.act.remove(v.m); this.inc = null; UI.toast({ t:v.type === 'escape' ? `${SPECIES[v.sk].e} volvió solito a su hábitat` : 'Sus papás lo encontraron 🙂' }); }
  },
  solveInc(sx, sy) {
    const v = this.inc; if (!v) return; this.layers.act.remove(v.m); this.inc = null;
    if (v.type === 'escape') { const val = Math.max(50, curRate() * 60); gain(val); S.brillos += 2; S.worlds[S.cur].hab.forEach(h => { if (h.l) h.hp = Math.min(1, (h.hp || 1) + .1); }); this.floater(sx, sy - 30, '+' + fmt(val) + ' +2✨'); UI.toast({ t:`🎉 ¡Devolviste a ${SPECIES[v.sk].n}! Todo el parque está más feliz`, c:'good' }); }
    else { S.brillos += 3; passXP(20); this.floater(sx, sy - 30, '+3 ✨'); UI.toast({ t:'🤗 ¡Niño de vuelta con su familia! +3 ✨', c:'good' }); }
    S.stats.vip++; AU.fanfare(); this.burst(sx, sy, '💖', 8, 140);
  },
  updHyb(dt) {
    for (const h of this.hybs) {
      if (h.wait > 0) { h.wait -= dt; h.ph = 0; }
      else { const dx = h.tx - h.x, dy = h.ty - h.y, d = Math.hypot(dx, dy); if (d < .05) { h.wait = 1 + Math.random() * 4; h.tx = 10.6 + Math.random() * 6; h.ty = 6.4 + Math.random() * 2.2; } else { const st = Math.min(d, .5 * dt); h.x += dx / d * st; h.y += dy / d * st; h.ph += dt * 11; h.f = lerpAng(h.f, Math.atan2(-dy, dx), .15); } }
      this.place(h.m, h.x, h.y, h.ph ? Math.abs(Math.sin(h.ph)) * .1 : 0, h.f, h.ph ? Math.sin(h.ph * 2) * .05 : 0);
    }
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
  buildDecoHi() {
    if (this.decoHi) this.layers.fx.remove(this.decoHi);
    const pos = [], Ws = S.worlds[S.cur];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (MAP[j][i] === 'G' && !Ws.deco[i + ',' + j]) { const a = i + .06, b = i + .94, c = j + .06, d = j + .94, y = .03; pos.push(a, y, c, a, y, d, b, y, d, a, y, c, b, y, d, b, y, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.decoHi = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color:0x69f0ae, transparent:true, opacity:.3, depthWrite:false })); this.layers.fx.add(this.decoHi);
  },
  setDeco(on) { if (on) this.buildDecoHi(); else if (this.decoHi) { this.layers.fx.remove(this.decoHi); this.decoHi = null; } },
  hintTarget() {
    const m = S.mis.list.find(m => m.story); if (!m || m.w !== S.cur) return null;
    if (m.type === 'buyHab' && !S.worlds[S.cur].hab[m.i].l) { const p = PLOTS[m.i]; return { x:p.x + 1.5, y:p.y + 1.5 }; }
    if (m.type === 'collect' && S.mis.story === 1) { const p = PLOTS[0]; return { x:p.x + 1.5, y:p.y + 1.5 }; }
    if (m.type === 'stall' && !S.worlds[S.cur].st[0]) { const p = STALLPOS[0]; return { x:p.x + .5, y:p.y + .5 }; }
    return null;
  },
  // ---------- efectos 2D ----------
  burst(x, y, e, n = 6, sp = 140) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2; this.parts.push({ x, y, vx:Math.cos(a) * sp * Math.random(), vy:Math.sin(a) * sp * Math.random() - sp * .6, g:260, life:.9 + Math.random() * .5, max:1.4, e, sz:16 + Math.random() * 10 }); } },
  floater(x, y, txt, col = '#ffe066') { this.parts.push({ x, y, vx:0, vy:-55, g:0, life:1.4, max:1.4, txt, col }); },
  confetti() { const cols = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ff70a6']; for (let i = 0; i < 70; i++) this.parts.push({ x:Math.random() * this.W, y:-20 - Math.random() * 200, vx:(Math.random() - .5) * 80, vy:80 + Math.random() * 120, g:30, life:3 + Math.random() * 2, max:5, col:cols[i % cols.length], cf:1, r:Math.random() * 6 }); },
  pill(px, py, txt, bg = 'rgba(30,20,60,.85)', fg = '#fff', fs = 12) {
    const x = this.x; x.font = `800 ${fs}px ui-rounded,system-ui,sans-serif`; const w = x.measureText(txt).width + fs, h = fs + 8, r = h / 2, l = px - w / 2, t = py - h / 2;
    x.fillStyle = bg; x.beginPath(); x.moveTo(l + r, t); x.arcTo(l + w, t, l + w, t + h, r); x.arcTo(l + w, t + h, l, t + h, r); x.arcTo(l, t + h, l, t, r); x.arcTo(l, t, l + w, t, r); x.fill();
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, px, py + 1);
  },
  say(px, py, t) {
    const x = this.x; x.font = '700 12px ui-rounded,system-ui,sans-serif'; const w = Math.min(190, x.measureText(t).width + 16), lines = wrap(x, t, w - 14), h = lines.length * 15 + 10;
    x.fillStyle = 'rgba(255,255,255,.96)'; x.beginPath(); if (x.roundRect) x.roundRect(px - w / 2, py - h - 6, w, h, 10); else x.rect(px - w / 2, py - h - 6, w, h); x.fill();
    x.beginPath(); x.moveTo(px - 6, py - 7); x.lineTo(px + 6, py - 7); x.lineTo(px, py); x.fill();
    x.fillStyle = '#3d2466'; x.textAlign = 'center'; x.textBaseline = 'top'; lines.forEach((l, i) => x.fillText(l, px, py - h - 1 + i * 15)); x.textBaseline = 'alphabetic';
  },
  // ---------- dibujo ----------
  draw() {
    this.updCam(); const x = this.x, Ws = S.worlds[S.cur], Wd = WK[S.cur], q = this.quality();
    const ph = (Date.now() / 1000 % 480) / 480, nt = (1 - Math.cos(ph * Math.PI * 2)) / 2, dark = Math.max(0, (nt - .55) / .45) * .5;
    const wb = S.cur === 'polo' ? .82 : 1; this.sun.intensity = (.8 - dark * 1.1) * wb; this.hemi.intensity = (.72 - dark * .6) * wb;
    this.ren.render(this.scene, this.camera);
    x.setTransform(this.od, 0, 0, this.od, 0, 0); x.clearRect(0, 0, this.W, this.H);
    if (dark > .01) {
      x.fillStyle = `rgba(16,18,70,${dark * .55})`; x.fillRect(0, 0, this.W, this.H);
      x.globalCompositeOperation = 'lighter';
      for (const l of this.lights.concat(this.decoLights || [])) { const s = this.scr(l[0], l[1], l[2]); if (!s.ok) continue; const r = this.pxSize(l[0], 0, l[2], 1) * 1.6 + 10, rg = x.createRadialGradient(s.x, s.y, 0, s.x, s.y, r); rg.addColorStop(0, `rgba(255,210,110,${dark * 1.1})`); rg.addColorStop(1, 'rgba(255,210,110,0)'); x.fillStyle = rg; x.fillRect(s.x - r, s.y - r, r * 2, r * 2); }
      x.globalCompositeOperation = 'source-over';
      if (q !== 'low') for (let i = 0; i < 30; i++) { x.fillStyle = `rgba(255,255,255,${dark * (.5 + .5 * Math.sin(this.t * 2 + i))})`; x.fillRect((i * 137) % this.W, (i * 71) % (this.H * .3), 2, 2); }
    }
    // etiquetas
    const lab = (wx, wy, wz, t, bg, fs = 11) => { const s = this.scr(wx, wy, wz); if (s.ok && s.x > -60 && s.x < this.W + 60 && s.y > -20 && s.y < this.H + 20) this.pill(s.x, s.y, t, bg, '#fff', fs); };
    PLOTS.forEach((p, i) => {
      const h = Ws.hab[i], front = p.y < 10 ? 3.4 : -.4;
      if (!h.l) { if (i === 0 || Ws.hab[i - 1].l) { const c = HC0(wi(S.cur), i); lab(p.x + 1.5, 2.3, p.y + 1.5, `${Wd.sp[i][2]} ${Wd.sp[i][1]} · 🪙 ${fmt(c)}`, S.piki >= c ? 'rgba(46,160,67,.95)' : 'rgba(30,20,60,.85)'); } }
      else { const hp = h.hp === undefined ? 1 : h.hp; lab(p.x + 1.5, 0, p.y + front, `${Wd.sp[i][2]} Nv ${h.l}${h.k ? ' 👷' : ''}${hp < .45 ? ' 😢' : hp < .65 ? ' 😐' : ''}`, ['rgba(91,42,134,.92)', 'rgba(25,118,210,.92)', 'rgba(230,145,0,.95)', 'rgba(0,150,170,.95)'][this.habTier(h.l)]);
        if (!h.k && RATES[S.cur] && h.t >= RATES[S.cur].hab[i] * tankSec() * .98) lab(p.x + 1.5, 2.3, p.y + 1.5, '¡Lleno! Toca 🪙', 'rgba(220,40,60,.95)'); }
    });
    STALLPOS.forEach((sp, j) => { const l = Ws.st[j]; if (l) lab(sp.x + .5, 0, sp.y + .5, 'Nv ' + l, 'rgba(239,108,0,.92)', 10); else if (Ws.hab.some(h => h.l) && (j === 0 || Ws.st[j - 1])) { const c = SC0(wi(S.cur), j); lab(sp.x + .5, 1.5, sp.y + .5, '🪙 ' + fmt(c), S.piki >= c ? 'rgba(46,160,67,.95)' : 'rgba(30,20,60,.85)', 10); } });
    const ready = S.nest.eggs.filter(e => e.end <= now()).length;
    lab(BUILD.N.x + 1, 2.4, BUILD.N.y + 1, has('nest') ? `🥚 Criadero${ready ? ' · ¡' + ready + ' listo!' : S.nest.eggs.length ? ' · ' + S.nest.eggs.length + ' incubando' : ''}` : `🥚 Criadero · Nv ${FEATURES.nest}`, ready ? 'rgba(46,160,67,.95)' : 'rgba(142,36,170,.9)');
    lab(BUILD.B.x + 1, 1.5, BUILD.B.y + .5, has('bazar') ? '🦝 Bazar' : `🦝 Bazar · Nv ${FEATURES.bazar}`, 'rgba(84,110,122,.92)');
    lab(BUILD.R.x + .5, 2.1, BUILD.R.y + .5, spinReady() ? '🎡 ¡Giro gratis!' : '🎡 ' + fmtTime((S.spin - now()) / 1000), spinReady() ? 'rgba(229,57,53,.95)' : 'rgba(30,20,60,.8)', 10);
    for (const n of this.npcs) { const top = n.m.userData.top.y * 1.15 + .25, s = this.scr(n.x, top, n.y); if (!s.ok) continue; const st = UI.npcState(n.id); if (st) x.drawImage(this.spr(st), s.x - 12, s.y - 30 - Math.abs(Math.sin(this.t * 4)) * 6, 24, 24); if (n.sayT > 0) this.say(s.x, s.y - 4, n.say); else if (S.set.zoom >= 1.25) this.pill(s.x, s.y - 8, NPCS[n.id].n, NPCS[n.id].c, '#fff', 10); }
    if (this.pet && S.set.zoom >= 1.1) { const s = this.scr(this.pet.x, .9, this.pet.y); if (s.ok) this.pill(s.x, s.y, `${PET[this.pet.id].e} Nv ${petLvl(this.pet.id)}`, 'rgba(236,64,122,.9)', '#fff', 10); }
    if (this.inc) { const s = this.scr(this.inc.x, 1.1, this.inc.y); if (s.ok) x.drawImage(this.spr(this.inc.type === 'escape' ? '❗' : '😭'), s.x - 14, s.y - 30 - Math.abs(Math.sin(this.t * 6)) * 8, 28, 28); }
    for (const v of this.vis) if (v.bub || v.vip) { const s = this.scr(v.x, 1.15, v.y); if (s.ok) x.drawImage(this.spr(v.bub || '👑'), s.x - 11, s.y - 22, 22, 22); }
    this.drawWeather();
    for (const p of this.parts) {
      const a = Math.min(1, p.life / (p.max * .5)); x.globalAlpha = a;
      if (p.txt) { x.font = '900 18px ui-rounded,system-ui,sans-serif'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = 'rgba(40,20,70,.8)'; x.strokeText(p.txt, p.x, p.y); x.fillStyle = p.col; x.fillText(p.txt, p.x, p.y); }
      else if (p.cf) { x.fillStyle = p.col; x.save(); x.translate(p.x, p.y); x.rotate(this.t * 5 + p.r); x.fillRect(-4, -2, 8, 4); x.restore(); }
      else x.drawImage(this.spr(p.e), p.x - p.sz / 2, p.y - p.sz / 2, p.sz, p.sz);
    }
    x.globalAlpha = 1;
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
  // ---------- entrada ----------
  input() {
    const cv = this.ov, ptrs = new Map(); let drag = null, moved = false, pinch = null;
    const startDrag = (x, y) => { this.updCam(); drag = { x, y, w:this.ground(x, y), cx:this.cam.x, cy:this.cam.y }; };
    cv.addEventListener('pointerdown', e => {
      AU.init(); cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x:e.clientX, y:e.clientY });
      if (ptrs.size === 1) { startDrag(e.clientX, e.clientY); moved = false; }
      if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d:Math.hypot(a.x - b.x, a.y - b.y), z:S.set.zoom, ang:Math.atan2(b.y - a.y, b.x - a.x), yaw:S.set.yaw }; moved = true; }
    });
    cv.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x:e.clientX, y:e.clientY });
      if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; S.set.zoom = clamp(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, .5, 3); S.set.yaw = pinch.yaw - (Math.atan2(b.y - a.y, b.x - a.x) - pinch.ang); return; }
      if (drag && ptrs.size === 1 && drag.w) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) moved = true;
        if (moved) { this.cam.x = drag.cx; this.cam.y = drag.cy; this.updCam(); const w = this.ground(e.clientX, e.clientY); if (w) { this.cam.x = clamp(drag.cx + drag.w.x - w.x, 0, N); this.cam.y = clamp(drag.cy + drag.w.y - w.y, 0, N); } }
      }
    });
    const up = e => {
      ptrs.delete(e.pointerId);
      if (ptrs.size === 0) { if (drag && !moved) this.tap(e.clientX, e.clientY); drag = null; pinch = null; }
      else if (ptrs.size === 1) { const [p] = [...ptrs.values()]; startDrag(p.x, p.y); pinch = null; }
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); drag = null; pinch = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); S.set.zoom = clamp(S.set.zoom * (e.deltaY > 0 ? .9 : 1.1), .5, 3); }, { passive:false });
  },
  tap(sx, sy) {
    if (!S) return; this.updCam();
    const pick = [], add = (x, y, z, h, k, ref, pri = 0) => { const s = this.scr(x, y + h / 2, z); if (!s.ok) return; const r = Math.max(26, this.pxSize(x, y, z, h) * .75), d = Math.hypot(s.x - sx, s.y - sy); if (d < r) pick.push({ d:d - pri * 30, k, ref }); };
    if (this.inc) add(this.inc.x, 0, this.inc.y, .8, 'inc', this.inc, 2);
    if (this.bf) add(this.bfMesh.position.x, this.bfMesh.position.y - .3, this.bfMesh.position.z, .8, 'bf', null, 3);
    PLOTS.forEach((p, i) => { if (this.coins[i].visible) add(this.coins[i].position.x, this.coins[i].position.y - .3, this.coins[i].position.z, .6, 'coin', i, 2); });
    if (!this.deco) {
      for (const v of this.vis) if (v.vip) add(v.x, 0, v.y, 1, 'vip', v, 1);
      for (const n of this.npcs) add(n.x, 0, n.y, .9, 'npc', n.id, 1);
      if (this.pet) add(this.pet.x, 0, this.pet.y, .6, 'pet', this.pet);
      for (const a of this.an) add(a.x, .2, a.y, .7, 'an', a);
      for (const h of this.hybs) add(h.x, 0, h.y, .7, 'hyb', h);
    }
    pick.sort((a, b) => a.d - b.d); const h = pick[0];
    if (h) {
      if (h.k === 'bf') { const s = this.scr(this.bfMesh.position.x, this.bfMesh.position.y, this.bfMesh.position.z); UI.butterfly(s.x, s.y); this.bf = null; this.bfT = 70 + Math.random() * 140; return; }
      if (h.k === 'coin') { this.collectAt(h.ref); return; }
      if (h.k === 'inc') { this.solveInc(sx, sy); return; }
      if (h.k === 'vip') { h.ref.vip = false; this.layers.act.remove(h.ref.m); h.ref.m = M3.person(1, ''); this.layers.act.add(h.ref.m); const v = Math.max(50, curRate() * 25); gain(v); S.stats.vip++; passXP(10); AU.sparkle(); this.burst(sx, sy - 20, '⭐', 8); this.floater(sx, sy - 40, '👑 +' + fmt(v)); return; }
      if (h.k === 'npc') { AU.pop(); UI.npc(h.ref); return; }
      if (h.k === 'pet') { h.ref.j = .6; AU.voice({ k:'pet', v:'squeak', p:1200 }); this.burst(sx, sy - 20, '💕', 5, 90); UI.open('shop', 'pets'); return; }
      if (h.k === 'an') { const a = h.ref; if (a.cd > 0) return; a.cd = .35; a.j = .6; const v = pet(a.sp, a.i); this.burst(sx, sy - 20, '💖', 4, 90); this.floater(sx, sy - 40, '+' + fmt(v)); return; }
      if (h.k === 'hyb') { h.ref.j = .6; AU.voice({ k:'hy', v:'chirp', p:900 }); this.burst(sx, sy - 20, '🧬', 4, 90); UI.toast({ t:`🧬 ${hybName(h.ref.k)} ${hybEmoji(h.ref.k)}` }); return; }
    }
    const g = this.ground(sx, sy); if (!g) return; const tx = Math.floor(g.x), ty = Math.floor(g.y);
    if (this.pet && !this.deco) { this.pet.tx = clamp(g.x, 1, N - 1); this.pet.ty = clamp(g.y, 1, N - 1); this.pet.wait = 4; }
    if (this.deco) { UI.decoTap(tx, ty, sx, sy); return; }
    if (tx < 0 || ty < 0 || tx >= N || ty >= N) return;
    const c = MAP[ty][tx];
    if (c >= '0' && c <= '7') { const i = +c, H = S.worlds[S.cur].hab[i]; if (H.t > 0 && !H.k) this.collectAt(i); else { AU.click(); UI.openHab(i); } }
    else if (c >= 'a' && c <= 'f') { const j = 'abcdef'.indexOf(c); if (S.worlds[S.cur].hab.some(h => h.l)) { AU.click(); UI.openStall(j); } }
    else if (c === 'N') { AU.click(); UI.open('nest'); }
    else if (c === 'B') { AU.click(); UI.open('bazar'); }
    else if (c === 'R') { AU.click(); UI.wheel(); }
    else if (c === 'F') { AU.sparkle(); this.burst(sx, sy, '💧', 6, 120); }
  },
  collectAt(i, byPet) {
    const v = collect(i); if (!v) return; const p = PLOTS[i], s = this.scr(p.x + 1.5, 1.4, p.y + 1.5);
    this.burst(s.x, s.y, '🪙', 7, 160); this.floater(s.x, s.y - 20, (byPet ? '🐾 ' : '+') + fmt(v)); UI.flyCoins(s.x, s.y, byPet ? 2 : 4);
  },
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function lerpAng(a, b, t) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * t; }
function wrap(x, t, w) { const out = []; let line = ''; for (const word of t.split(' ')) { const test = line ? line + ' ' + word : word; if (x.measureText(test).width > w && line) { out.push(line); line = word; } else line = test; } out.push(line); return out; }
