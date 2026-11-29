'use strict';
/* Pikiverso — biblioteca de modelos 3D low-poly construidos con primitivas y "horneados" a una sola malla
   (vertex colors) para que cada objeto cueste 1 draw call en el celular. Todos miran hacia +X. */
const M3 = (() => {
  const T = THREE, geos = {}, mats = {}, cache = {};
  const flat = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); return g; };
  const GF = {
    box:(w, h, d) => new T.BoxGeometry(w, h, d), sph:(r, a = 8, b = 6) => new T.SphereGeometry(r, a, b),
    cyl:(t, b, h, s = 8) => new T.CylinderGeometry(t, b, h, s), cone:(r, h, s = 7) => new T.ConeGeometry(r, h, s),
    tor:(r, t, a = 6, b = 12, arc = Math.PI * 2) => new T.TorusGeometry(r, t, a, b, arc), ico:(r, d = 0) => new T.IcosahedronGeometry(r, d),
    dod:r => new T.DodecahedronGeometry(r, 0), oct:r => new T.OctahedronGeometry(r, 0), hemi:(r, s = 10) => new T.SphereGeometry(r, s, 5, 0, Math.PI * 2, 0, Math.PI / 2),
  };
  const geo = (k, a) => { const key = k + a.join(','); return geos[key] || (geos[key] = flat(GF[k](...a))); };
  const mat = c => mats[c] || (mats[c] = new T.MeshLambertMaterial({ color:c }));
  // m(tipo, args, color, x,y,z, sx,sy,sz, rx,ry,rz, padre)
  function m(k, a, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, p) {
    const o = new T.Mesh(geo(k, a), mat(c)); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); if (p) p.add(o); return o;
  }
  const grp = (p, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); if (p) p.add(g); return g; };
  const VC = new T.MeshLambertMaterial({ vertexColors:true });
  function bakeGeo(root) {
    root.updateMatrixWorld(true);
    const pos = [], nor = [], col = [], v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3(), c = new T.Color();
    const kept = o => { for (let q = o; q && q !== root; q = q.parent) if (q.userData.keep) return true; return false; };
    root.traverse(o => {
      if (!o.isMesh || kept(o)) return;
      const g = o.geometry, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color; nm.getNormalMatrix(o.matrixWorld); c.copy(o.material.color);
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z);
        n.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor.push(n.x, n.y, n.z);
        if (C) col.push(C.getX(i) * c.r, C.getY(i) * c.g, C.getZ(i) * c.b); else col.push(c.r, c.g, c.b);
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.computeBoundingSphere(); return g;
  }
  // construye y cachea: devuelve un Group nuevo con la malla horneada + partes "keep" (brillos, piezas que giran)
  function make(key, fn) {
    let c = cache[key];
    if (!c) { const tmp = new T.Group(); const info = fn(tmp) || {}; c = cache[key] = { geo:bakeGeo(tmp), keep:[], info }; tmp.traverse(o => { if (o.userData.keep && !(o.parent && o.parent !== tmp && (function up(q) { for (; q && q !== tmp; q = q.parent) if (q.userData.keep) return true; return false; })(o.parent))) c.keep.push(o); }); }
    const g = new T.Group(); const mesh = new T.Mesh(c.geo, VC); g.add(mesh); g.userData.mesh = mesh;
    for (const k of c.keep) { const cl = k.clone(); k.updateMatrixWorld(true); k.matrixWorld.decompose(cl.position, cl.quaternion, cl.scale); g.add(cl); if (k.userData.spin) g.userData.spin = cl; if (k.userData.glow) (g.userData.glows = g.userData.glows || []).push(cl); }
    Object.assign(g.userData, c.info); return g;
  }
  const glowMat = {}; const gm = c => glowMat[c] || (glowMat[c] = new T.MeshBasicMaterial({ color:c }));
  function glow(k, a, c, x, y, z, s = 1, p) { const o = new T.Mesh(geo(k, a), gm(c)); o.position.set(x, y, z); o.scale.setScalar(s); o.userData.keep = 1; o.userData.glow = 1; if (p) p.add(o); return o; }

  // ---------- partes comunes ----------
  function eyes(g, x, y, z, r = .055) { for (const s of [-1, 1]) { m('sph', [r, 6, 5], '#ffffff', x, y, z * s, 1, 1, .8, 0, 0, 0, g); m('sph', [r * .58, 6, 5], '#1d1d2b', x + r * .55, y + r * .05, z * s, 1, 1, 1, 0, 0, 0, g); m('sph', [r * .2, 4, 3], '#ffffff', x + r * .95, y + r * .3, z * s - r * .1 * s, 1, 1, 1, 0, 0, 0, g); } }
  function ears(H, t, r, c, a) {
    if (!t) return;
    for (const s of [-1, 1]) {
      if (t === 'round') { m('sph', [r * .38], c, -r * .1, r * .8, s * r * .62, .6, 1, 1, 0, 0, 0, H); m('sph', [r * .22], a, -r * .02, r * .8, s * r * .62, .5, 1, 1, 0, 0, 0, H); }
      if (t === 'big') { m('sph', [r * .55], c, -r * .1, r * .75, s * r * .8, .45, 1, 1, 0, 0, 0, H); m('sph', [r * .35], a, -r * .02, r * .75, s * r * .8, .4, 1, 1, 0, 0, 0, H); }
      if (t === 'pointy') m('cone', [r * .32, r * .7, 4], c, -r * .05, r * .95, s * r * .5, 1, 1, 1, s * .25, 0, 0, H);
      if (t === 'long') m('sph', [r * .25], c, -r * .2, r * 1.35, s * r * .35, .5, 2.2, 1, s * .15, 0, 0, H);
      if (t === 'floppy') m('sph', [r * .3], c, -r * .1, r * .1, s * r * .95, .5, 1.6, .4, s * .3, 0, 0, H);
      if (t === 'fan') m('sph', [r * .75], c, -r * .35, r * .1, s * r * .95, .3, 1.1, 1, s * .2, 0, 0, H);
      if (t === 'small') m('sph', [r * .18], c, -r * .2, r * .75, s * r * .55, 1, 1, 1, 0, 0, 0, H);
      if (t === 'tuft') m('cone', [r * .2, r * .6, 4], c, -r * .1, r * .95, s * r * .45, 1, 1, 1, s * .4, 0, 0, H);
    }
  }
  function tail(g, t, by, c, a) {
    if (!t) return;
    if (t === 'thin') m('cyl', [.02, .04, .35, 5], c, -.48, by + .1, 0, 1, 1, 1, 0, 0, .9, g);
    if (t === 'tuft') { m('cyl', [.02, .03, .35, 5], c, -.48, by + .05, 0, 1, 1, 1, 0, 0, .7, g); m('sph', [.07], a, -.62, by + .17, 0, 1, 1, 1, 0, 0, 0, g); }
    if (t === 'bushy') m('sph', [.2], c, -.48, by + .28, 0, .8, 1.5, .8, 0, 0, -.3, g);
    if (t === 'puff') m('sph', [.09], a, -.42, by + .04, 0, 1, 1, 1, 0, 0, 0, g);
    if (t === 'long') m('cone', [.09, .7, 5], c, -.65, by - .05, 0, 1, 1, .7, 0, 0, 1.45, g);
    if (t === 'curly') m('tor', [.08, .025, 4, 8], c, -.46, by + .12, 0, 1, 1, 1, 0, 0, 0, g);
    if (t === 'flat') m('box', [.28, .05, .2], '#5d4037', -.48, by - .05, 0, 1, 1, 1, 0, 0, .3, g);
    if (t === 'stripe') { m('sph', [.18], c, -.45, by + .25, 0, .8, 1.6, .8, 0, 0, -.3, g); m('sph', [.1], a, -.5, by + .45, 0, .8, 1.4, .8, 0, 0, -.3, g); }
  }
  // extras por especie
  const EX = {
    stripes:(g, H, o, by) => { for (const x of [-.2, 0, .2]) m('box', [.05, .5, .62], o.st || '#2b2b2b', x, by + .04, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.04, .12, .44], o.st || '#2b2b2b', .04, .12, 0, 1, 1, 1, 0, 0, 0, H); },
    spots:(g, H, o, by) => { [[.1, .2, .2], [-.15, .22, -.18], [.2, .16, -.22], [-.25, .14, .2], [0, .27, 0], [-.05, .1, .27]].forEach(p => m('sph', [.05], o.st || '#5d4037', p[0], by + p[1], p[2], 1, .5, 1, 0, 0, 0, g)); },
    mane:(g, H, o) => { m('ico', [.3, 0], o.mc || '#a0522d', -.05, 0, 0, .8, 1.05, 1.1, 0, 0, 0, H); },
    trunk:(g, H, o, by, hr) => { m('cyl', [.05, .08, .35, 6], o.col, hr * 1.05, -hr * .55, 0, 1, 1, 1, 0, 0, .3, H); m('cyl', [.04, .05, .2, 6], o.col, hr * 1.25, -hr * 1.2, 0, 1, 1, 1, 0, 0, -.2, H); },
    tusks:(g, H, o, by, hr) => { for (const s of [-1, 1]) m('cone', [.03, .2, 5], '#fffde7', hr * .9, -hr * .55, s * hr * .3, 1, 1, 1, 0, 0, -2.2, H); },
    horn:(g, H, o, by, hr) => m('cone', [.06, .22, 6], o.hc || '#e0e0e0', hr * 1.1, hr * .05, 0, 1, 1, 1, 0, 0, -.5, H),
    uhorn:(g, H, o, by, hr) => m('cone', [.045, .3, 6], '#ffd54f', hr * .4, hr * 1.15, 0, 1, 1, 1, 0, 0, -.4, H),
    antlers:(g, H, o, by, hr) => { for (const s of [-1, 1]) { m('cyl', [.015, .02, .3, 4], '#8d6e63', -hr * .1, hr * 1.2, s * hr * .45, 1, 1, 1, s * .4, 0, 0, H); m('cyl', [.012, .015, .15, 4], '#8d6e63', hr * .05, hr * 1.35, s * hr * .55, 1, 1, 1, s * .2, 0, -.8, H); } },
    rnose:(g, H, o, by, hr) => m('sph', [hr * .2], '#ff1744', hr * 1.4, -hr * .15, 0, 1, 1, 1, 0, 0, 0, H),
    hump:(g, H, o, by) => { m('sph', [.18], o.col, -.05, by + .27, 0, 1, .9, .9, 0, 0, 0, g); },
    horns2:(g, H, o, by, hr) => { for (const s of [-1, 1]) m('cone', [.04, .3, 5], '#bcaaa4', -hr * .3, hr * 1.05, s * hr * .35, 1, 1, 1, s * .2, 0, 1.1, H); },
    spikes:(g, H, o, by) => { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI, x = Math.cos(a) * .3 - .02, y = Math.sin(a) * .25; m('cone', [.05, .16, 4], o.st || '#5d4037', x, by + y + .05, (i % 2 ? .12 : -.12), 1, 1, 1, 0, 0, -Math.cos(a) * 1.2, g); } },
    mask:(g, H, o, by, hr) => m('box', [hr * .3, hr * .32, hr * 1.5], '#37474f', hr * .62, hr * .3, 0, 1, 1, 1, 0, 0, 0, H),
    shaggy:(g, H, o, by) => { for (const x of [-.25, 0, .25]) m('ico', [.2, 0], o.acc, x, by - .12, 0, 1, .8, 1.5, 0, 0, 0, g); },
    wings:(g, H, o, by) => { for (const s of [-1, 1]) { m('box', [.5, .03, .4], o.wc || o.acc, -.05, by + .32, s * .38, 1, 1, 1, s * .5, 0, 0, g); m('cone', [.08, .3, 3], o.wc || o.acc, -.05, by + .32, s * .6, 1, 1, 1, s * 1.3, 0, 0, g); } },
    patches:(g, H, o, by, hr) => { for (const s of [-1, 1]) m('sph', [hr * .22], '#212121', hr * .62, hr * .22, s * hr * .45, .7, 1.1, 1, 0, 0, 0, H); m('box', [.24, .2, .58], '#212121', .15, by + .05, 0, 1, 1, 1, 0, 0, 0, g); },
    backstripe:(g, H, o, by) => m('box', [.7, .06, .14], '#fafafa', -.05, by + .27, 0, 1, 1, 1, 0, 0, 0, g),
    teeth:(g, H, o, by, hr) => m('box', [.04, .08, .1], '#fff', hr * 1.08, -hr * .5, 0, 1, 1, 1, 0, 0, 0, H),
    chefhat:(g, H, o, by, hr) => { m('cyl', [hr * .45, hr * .45, hr * .4, 8], '#fff', 0, hr * 1.05, 0, 1, 1, 1, 0, 0, 0, H); m('sph', [hr * .55], '#fff', 0, hr * 1.4, 0, 1, .7, 1, 0, 0, 0, H); },
    bow:(g, H, o, by, hr) => { for (const s of [-1, 1]) m('cone', [hr * .25, hr * .4, 4], '#ff4081', 0, hr * 1, s * hr * .22, 1, 1, 1, s * 1.57, 0, 0, H); m('sph', [hr * .12], '#ff4081', 0, hr, 0, 1, 1, 1, 0, 0, 0, H); },
    goggles:(g, H, o, by, hr) => { m('tor', [hr * .9, hr * .08, 4, 14], '#37474f', 0, hr * .45, 0, 1, 1, 1, Math.PI / 2, 0, 0, H); },
    coat:(g, H, o, by) => m('sph', [.29], '#fafafa', -.02, by - .02, 0, 1.3, .9, 1.05, 0, 0, 0, g),
    tophat:(g, H, o, by, hr) => { m('cyl', [hr * .5, hr * .5, hr * .1, 8], '#3e2723', 0, hr * .95, 0, 1, 1, 1, 0, 0, 0, H); m('cyl', [hr * .33, hr * .33, hr * .5, 8], '#3e2723', 0, hr * 1.2, 0, 1, 1, 1, 0, 0, 0, H); },
    shawl:(g, H, o, by) => m('tor', [.16, .06, 5, 10], '#ab47bc', .3, by + .12, 0, 1, 1, 1, Math.PI / 2, 0, .4, g),
  };
  function quad(o) {
    return g => {
      const c = o.col, a = o.acc || o.col, L = o.leg !== undefined ? o.leg : .2, by = L + .17, lg = o.long || 1, fat = o.fat || 1;
      m('sph', [.28, 9, 7], c, 0, by, 0, 1.4 * lg, fat, fat, 0, 0, 0, g);
      if (o.belly) m('sph', [.24], a, .03, by - .08, 0, 1.25 * lg, .72, .86 * fat, 0, 0, 0, g);
      for (const [lx, lz] of [[.2, .14], [.2, -.14], [-.2, .14], [-.2, -.14]]) { m('cyl', [.06, .07, L + .08, 6], o.lc || c, lx * lg, (L + .08) / 2, lz * fat, 1, 1, 1, 0, 0, 0, g); m('sph', [.07, 6, 4], o.hoof || o.lc || c, lx * lg + .02, .03, lz * fat, 1.2, .6, 1, 0, 0, 0, g); }
      const nk = o.neck || 0; let hx = .38 * lg + .04, hy = by + .14;
      if (nk) { m('cyl', [.07, .1, nk, 6], c, .3 * lg, by + nk / 2 + .08, 0, 1, 1, 1, 0, 0, -.25, g); hx = .42 * lg + .08; hy = by + nk; }
      const hr = o.hr || .19, H = grp(g, hx, hy, 0);
      m('sph', [hr, 9, 7], c, 0, 0, 0, 1.05, 1, 1, 0, 0, 0, H);
      if (o.snout !== 0) { m('sph', [hr * .52], o.sn || a, hr * .82, -hr * .28, 0, 1.15 * (o.snl || 1), .8, 1, 0, 0, 0, H); m('sph', [hr * .15], '#2b1d1d', hr * (1.3 + .25 * ((o.snl || 1) - 1)), -hr * .12, 0, 1, .8, 1.2, 0, 0, 0, H); }
      eyes(H, hr * .6, hr * .3, hr * .45, hr * .3);
      ears(H, o.ears, hr, o.ec || c, a); tail(g, o.tail, by, o.tc || c, a);
      (o.x || []).forEach(e => EX[e] && EX[e](g, H, o, by, hr));
      return { top:new T.Vector3(hx, hy + hr * 1.05, 0), hr };
    };
  }
  function bird(o) {
    return g => {
      const c = o.col, a = o.acc || o.col, L = o.leg || .14, by = L + .2;
      for (const s of [-1, 1]) { m('cyl', [.018, .018, L + .05, 4], '#ff9800', 0, (L + .05) / 2, s * .07, 1, 1, 1, 0, 0, 0, g); m('box', [.1, .02, .06], '#ff9800', .04, .01, s * .07, 1, 1, 1, 0, 0, 0, g); }
      m('sph', [.2, 9, 7], c, 0, by, 0, 1.3, 1, .95, 0, 0, .25, g);
      if (o.belly !== 0) m('sph', [.16], a, .07, by - .04, 0, 1, .9, .85, 0, 0, .25, g);
      for (const s of [-1, 1]) m('sph', [.15], o.wc || c, -.06, by + .02, s * .17, 1.4, .7, .35, s * .2, 0, .2, g);
      m('cone', [.09, .3, 4], o.tc || c, -.33, by + .05, 0, 1, 1, .5, 0, 0, 1.9, g);
      let hx = .2, hy = by + .2; const nk = o.neck || 0;
      if (nk) { m('cyl', [.04, .05, nk, 6], c, .16, by + nk / 2 + .1, 0, 1, 1, 1, 0, 0, -.2, g); hx = .25; hy = by + nk + .05; }
      const hr = o.hr || .14, H = grp(g, hx, hy, 0);
      m('sph', [hr, 8, 6], o.hc || c, 0, 0, 0, 1, 1, 1, 0, 0, 0, H);
      m('cone', [hr * .4, hr * (o.bl || 1.1), 5], o.bc || '#ffb300', hr * 1.1, -hr * .15, 0, 1, 1, 1, 0, 0, -1.57 - (o.hook || 0), H);
      eyes(H, hr * .55, hr * .25, hr * .5, hr * .32);
      if (o.crest) m('cone', [hr * .3, hr * .8, 4], o.crest, -hr * .3, hr * .9, 0, 1, 1, 1, 0, 0, .6, H);
      (o.x || []).forEach(e => EX[e] && EX[e](g, H, o, by, hr));
      return { top:new T.Vector3(hx, hy + hr, 0), hr };
    };
  }
  function penguin(o) { return g => { m('sph', [.26, 9, 7], o.col, 0, .32, 0, .9, 1.3, .9, 0, 0, 0, g); m('sph', [.22], '#fafafa', .07, .28, 0, .8, 1.15, .8, 0, 0, 0, g); m('sph', [.18], o.col, .02, .66, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [.05, .14, 4], '#ff9800', .2, .62, 0, 1, 1, 1, 0, 0, -1.57, g); eyes(g, .14, .7, .08, .045); for (const s of [-1, 1]) { m('sph', [.1], o.col, 0, .38, s * .23, .5, 1.4, .3, s * .3, 0, 0, g); m('box', [.12, .03, .08], '#ff9800', .07, .015, s * .08, 1, 1, 1, 0, 0, 0, g); } m('sph', [.04], '#ffcdd2', .14, .6, .12, 1, .6, 1, 0, 0, 0, g); m('sph', [.04], '#ffcdd2', .14, .6, -.12, 1, .6, 1, 0, 0, 0, g); return { top:new T.Vector3(0, .85, 0), hr:.18 }; }; }
  function fish(o) {
    return g => {
      const c = o.col, a = o.acc || c, y = .0;
      m('sph', [.22, 9, 7], c, 0, y, 0, 1.4 * (o.long || 1), o.tall || .9, .65, 0, 0, 0, g);
      m('sph', [.17], a, .04, y - .07, 0, 1.2 * (o.long || 1), .6, .55, 0, 0, 0, g);
      m('cone', [.16, .25, 4], o.fc || c, -.36 * (o.long || 1), y, 0, 1, 1, .25, 0, 0, 1.57, g);
      m('cone', [.08, o.dorsal || .16, 4], o.fc || c, -.02, y + .2, 0, 1.5, 1, .3, 0, 0, -.3, g);
      for (const s of [-1, 1]) m('sph', [.07], o.fc || c, .05, y - .08, s * .14, 1.4, .3, .8, s * .5, 0, 0, g);
      eyes(g, .2 * (o.long || 1), y + .05, .1, .05);
      if (o.stripes) for (const x of [-.12, .12]) m('box', [.05, .36, .32], '#fafafa', x, y, 0, 1, 1, 1, 0, 0, 0, g);
      if (o.spk) for (let i = 0; i < 12; i++) { const t = i / 12 * Math.PI * 2; m('cone', [.025, .1, 3], '#e0a800', Math.cos(t) * .26, y + Math.sin(t) * .2, (i % 2 ? .1 : -.1), 1, 1, 1, 0, 0, t - 1.57, g); }
      if (o.smile) m('box', [.02, .02, .16], '#fafafa', .3, y - .07, 0, 1, 1, 1, 0, 0, 0, g);
      return { top:new T.Vector3(0, .25, 0), hr:.16, swim:1 };
    };
  }
  function whale(o) { return g => { const c = o.col; m('sph', [.4, 10, 7], c, 0, 0, 0, 1.5, .8, .85, 0, 0, 0, g); m('sph', [.32], o.acc, .1, -.12, 0, 1.4, .55, .7, 0, 0, 0, g); for (const s of [-1, 1]) { m('box', [.3, .04, .25], c, -.65, .05, s * .15, 1, 1, 1, 0, s * .5, .2, g); m('sph', [.1], c, .1, -.2, s * .34, 1.6, .3, .8, s * .5, 0, 0, g); } eyes(g, .45, .05, .2, .05); if (o.beak) m('cone', [.1, .25, 6], c, .62, -.05, 0, 1, 1, 1, 0, 0, -1.57, g); if (o.dorsal) m('cone', [.1, .25, 4], c, -.05, .35, 0, 1.4, 1, .3, 0, 0, -.4, g); return { top:new T.Vector3(0, .35, 0), hr:.2, swim:1 }; }; }
  function seal(o) { return g => { m('sph', [.25, 9, 7], o.col, -.08, .18, 0, 1.6, .75, .8, 0, 0, .15, g); m('sph', [.18], o.col, .25, .38, 0, 1, 1, 1, 0, 0, 0, g); m('sph', [.08], o.acc, .38, .33, 0, 1, .7, 1.3, 0, 0, 0, g); m('sph', [.03], '#222', .44, .36, 0, 1, 1, 1, 0, 0, 0, g); eyes(g, .34, .44, .08, .045); for (const s of [-1, 1]) m('sph', [.08], o.col, .12, .06, s * .2, 1.4, .3, .7, 0, s * .6, 0, g); m('box', [.18, .03, .25], o.col, -.48, .08, 0, 1, 1, 1, 0, 0, 0, g); return { top:new T.Vector3(.25, .56, 0), hr:.18 }; }; }
  function snake(o) { return g => { for (let i = 0; i < 7; i++) { const x = .3 - i * .1, z = Math.sin(i * 1.1) * .13, r = .09 - i * .006; m('sph', [r, 7, 5], i % 2 ? o.acc : o.col, x, r, z, 1.3, 1, 1, 0, 0, 0, g); } const H = grp(g, .38, .2, 0); m('sph', [.1, 8, 6], o.col, 0, 0, 0, 1.4, .9, 1.1, 0, 0, 0, H); eyes(H, .07, .06, .06, .035); m('box', [.1, .01, .02], '#e53935', .17, -.02, 0, 1, 1, 1, 0, 0, 0, H); m('cyl', [.06, .09, .25, 7], o.col, .32, .1, 0, 1, 1, 1, 0, 0, -.3, g); return { top:new T.Vector3(.38, .3, 0), hr:.09 }; }; }
  function ape(o) {
    return g => {
      const c = o.col, a = o.acc, s = o.big ? 1.25 : 1;
      m('sph', [.25 * s, 9, 7], c, 0, .32 * s, 0, .9, 1.1, 1, 0, 0, 0, g);
      m('sph', [.18 * s], a, .1 * s, .3 * s, 0, .6, 1, .8, 0, 0, 0, g);
      for (const z of [-1, 1]) { m('cyl', [.05 * s, .06 * s, .36 * s, 6], c, .1 * s, .25 * s, z * .26 * s, 1, 1, 1, z * -.3, 0, .2, g); m('sph', [.08 * s], c, .05 * s, .07 * s, z * .12 * s, 1.4, .7, 1, 0, 0, 0, g); }
      const H = grp(g, .08 * s, .65 * s, 0), hr = .18 * s;
      m('sph', [hr, 9, 7], c, 0, 0, 0, 1, 1, 1, 0, 0, 0, H); m('sph', [hr * .7], a, hr * .55, -hr * .15, 0, .7, .85, 1, 0, 0, 0, H); m('sph', [hr * .12], '#3e2723', hr * 1.02, -hr * .1, 0, 1, 1, 1, 0, 0, 0, H);
      eyes(H, hr * .7, hr * .2, hr * .38, hr * .26); ears(H, 'round', hr, c, a);
      if (o.tail) m('tor', [.15, .025, 4, 10, Math.PI * 1.3], c, -.25, .35, 0, 1, 1, 1, 0, 0, 0, g);
      return { top:new T.Vector3(.08 * s, .65 * s + hr, 0), hr };
    };
  }
  function frog(o) { return g => { m('sph', [.25, 9, 7], o.col, 0, .17, 0, 1.2, .7, 1.1, 0, 0, 0, g); m('sph', [.2], o.acc, .08, .12, 0, 1, .5, .9, 0, 0, 0, g); for (const s of [-1, 1]) { m('sph', [.09], o.col, .1, .34, s * .14, 1, 1, 1, 0, 0, 0, g); m('sph', [.06], '#fff', .15, .37, s * .14, 1, 1, 1, 0, 0, 0, g); m('sph', [.035], '#111', .2, .38, s * .14, 1, 1, 1, 0, 0, 0, g); m('sph', [.1], o.col, -.15, .07, s * .22, 1.5, .5, .8, 0, 0, 0, g); m('sph', [.05], '#ff8a80', .23, .16, s * .13, 1, .5, 1, 0, 0, 0, g); } m('box', [.02, .015, .2], '#2e7d32', .3, .13, 0, 1, 1, 1, 0, 0, 0, g); return { top:new T.Vector3(.08, .44, 0), hr:.13 }; }; }
  function turtle(o) { return g => { m('hemi', [.3], o.col, 0, .12, 0, 1.15, .9, 1, 0, 0, 0, g); m('cyl', [.33, .33, .05, 10], o.acc, 0, .12, 0, 1.15, 1, 1, 0, 0, 0, g); [[0, 0], [.15, .12], [-.15, .12], [.15, -.12], [-.15, -.12]].forEach(p => m('cyl', [.07, .08, .02, 6], o.st || '#a5d6a7', p[0], .38 - Math.abs(p[0]) * .4, p[1], 1, 1, 1, 0, 0, 0, g)); for (const [x, z] of [[.22, .2], [.22, -.2], [-.22, .2], [-.22, -.2]]) m('sph', [.07], o.skin, x, .06, z, 1.3, .7, 1, 0, 0, 0, g); const H = grp(g, .4, .2, 0); m('sph', [.12], o.skin, 0, 0, 0, 1.2, 1, 1, 0, 0, 0, H); eyes(H, .08, .04, .06, .04); (o.x || []).forEach(e => EX[e] && EX[e](g, H, o, .2, .12)); return { top:new T.Vector3(.4, .34, 0), hr:.12 }; }; }
  function crab(o) { return g => { m('sph', [.24, 9, 6], o.col, 0, .16, 0, 1.1, .55, 1.3, 0, 0, 0, g); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) m('cyl', [.015, .02, .25, 4], o.col, -.08 + i * .08, .08, s * .3, 1, 1, 1, s * 1, 0, 0, g); m('cyl', [.025, .03, .2, 4], o.col, .2, .2, s * .25, 1, 1, 1, s * .5, 0, -.6, g); m('sph', [.1], o.col, .32, .26, s * .3, 1.2, .9, .8, 0, 0, 0, g); m('cyl', [.012, .012, .15, 4], o.col, .12, .32, s * .07, 1, 1, 1, 0, 0, 0, g); m('sph', [.04], '#fff', .12, .4, s * .07, 1, 1, 1, 0, 0, 0, g); m('sph', [.022], '#111', .15, .41, s * .07, 1, 1, 1, 0, 0, 0, g); } return { top:new T.Vector3(0, .45, 0), hr:.12 }; }; }
  function octo(o) { return g => { m('sph', [.26, 10, 8], o.col, 0, .42, 0, 1, 1.15, 1, 0, 0, 0, g); for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; m('cyl', [.04, .07, .35, 5], o.col, Math.cos(t) * .2, .13, Math.sin(t) * .2, 1, 1, 1, Math.sin(t) * .7, 0, -Math.cos(t) * .7, g); m('sph', [.04], o.acc, Math.cos(t) * .32, .0, Math.sin(t) * .32, 1, .6, 1, 0, 0, 0, g); } eyes(g, .22, .42, .1, .07); return { top:new T.Vector3(0, .72, 0), hr:.2, swim:1 }; }; }
  function bugc(o) { return g => { for (let i = 0; i < 5; i++) m('sph', [.1 - i * .006], i % 2 ? o.acc : o.col, .18 - i * .12, .1 + (i === 0 ? .12 : 0), Math.sin(i) * .03, 1, 1, 1, 0, 0, 0, g); const H = grp(g, .25, .3, 0); m('sph', [.12], o.col, 0, 0, 0, 1, 1, 1, 0, 0, 0, H); eyes(H, .08, .03, .06, .04); for (const s of [-1, 1]) { m('cyl', [.01, .01, .14, 3], '#3e2723', -.02, .14, s * .05, 1, 1, 1, s * .3, 0, 0, H); m('sph', [.03], o.acc, -.02, .22, s * .08, 1, 1, 1, 0, 0, 0, H); } return { top:new T.Vector3(.25, .45, 0), hr:.1 }; }; }
  function fly(o) { return g => { m('cyl', [.04, .03, .3, 6], '#4e342e', 0, .3, 0, 1, 1, 1, 0, 0, 1.57, g); m('sph', [.06], '#4e342e', .16, .3, 0, 1, 1, 1, 0, 0, 0, g); eyes(g, .19, .32, .04, .025); for (const s of [-1, 1]) { m('sph', [.18], o.col, .02, .38, s * .2, 1, .15, 1, 0, 0, 0, g).rotation.x = s * .5; m('sph', [.13], o.acc, -.1, .26, s * .17, 1, .15, 1, 0, 0, 0, g).rotation.x = s * .5; m('cyl', [.005, .005, .15, 3], '#4e342e', .2, .4, s * .04, 1, 1, 1, s * .3, 0, -.4, g); } return { top:new T.Vector3(.16, .4, 0), hr:.06, fly:1 }; }; }
  function shrimp(o) { return g => { for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI; m('sph', [.09 - i * .008], i % 2 ? o.acc : o.col, Math.cos(t) * .2, .12 + Math.sin(t) * .18, 0, 1, 1, .8, 0, 0, 0, g); } m('cone', [.1, .12, 4], o.col, -.25, .14, 0, 1, 1, .4, 0, 0, 1.2, g); eyes(g, .26, .2, .05, .035); for (const s of [-1, 1]) m('cyl', [.006, .006, .35, 3], o.col, .32, .32, s * .04, 1, 1, 1, s * .3, 0, -.7, g); return { top:new T.Vector3(0, .35, 0), hr:.08, swim:1 }; }; }
  function lizard(o) { return g => { const c = o.col; m('sph', [.2, 9, 6], c, 0, .14, 0, 1.6 * (o.long || 1), .55, .8, 0, 0, 0, g); m('cone', [.1, .6, 5], c, -.55, .1, 0, 1, 1, .8, 0, 0, 1.45, g); for (const [x, z] of [[.18, .15], [.18, -.15], [-.18, .15], [-.18, -.15]]) m('cyl', [.03, .03, .14, 4], c, x, .07, z * 1.2, 1, 1, 1, z > 0 ? .8 : -.8, 0, 0, g); const H = grp(g, .38 * (o.long || 1), .16, 0); m('sph', [.12, 8, 6], c, 0, 0, 0, 1.2 * (o.snl || 1), .75, 1, 0, 0, 0, H); if (o.snl) m('box', [.26, .06, .14], c, .18, -.03, 0, 1, 1, 1, 0, 0, 0, H); eyes(H, .02, .08, .07, .04); if (o.ridge) for (let i = 0; i < 5; i++) m('cone', [.03, .08, 3], o.acc, .2 - i * .14, .26, 0, 1, 1, 1, 0, 0, 0, g); else m('box', [.5, .02, .1], o.acc, 0, .25, 0, 1, 1, 1, 0, 0, 0, g); return { top:new T.Vector3(.38, .3, 0), hr:.1 }; }; }
  function rex(o) { return g => { const c = o.col; for (const s of [-1, 1]) m('cyl', [.07, .09, .32, 6], c, -.05, .16, s * .13, 1, 1, 1, 0, 0, .2, g); m('sph', [.25, 9, 7], c, 0, .45, 0, 1.2, 1, .85, 0, 0, .5, g); m('sph', [.2], o.acc, .08, .4, 0, 1, 1, .7, 0, 0, .5, g); m('cone', [.14, .55, 6], c, -.42, .3, 0, 1, 1, .8, 0, 0, 1.9, g); for (const s of [-1, 1]) m('cyl', [.02, .025, .14, 4], c, .2, .45, s * .14, 1, 1, 1, 0, 0, -.9, g); const H = grp(g, .22, .78, 0); m('sph', [.18, 9, 7], c, 0, 0, 0, 1.3, .9, .9, 0, 0, 0, H); m('box', [.2, .03, .2], '#fff', .15, -.08, 0, 1, 1, 1, 0, 0, 0, H); eyes(H, .1, .08, .1, .045); for (let i = 0; i < 4; i++) m('cone', [.03, .08, 3], o.acc, -.1 - i * .1, .72 - i * .08, 0, 1, 1, 1, 0, 0, .3, g); return { top:new T.Vector3(.22, .96, 0), hr:.16 }; }; }
  function owl(o) { return g => { m('sph', [.25, 9, 7], o.col, 0, .32, 0, 1, 1.25, 1, 0, 0, 0, g); m('sph', [.2], o.acc, .08, .28, 0, .7, 1.05, .9, 0, 0, 0, g); for (const s of [-1, 1]) { m('sph', [.09], '#fff', .17, .5, s * .09, .6, 1, 1, 0, 0, 0, g); m('sph', [.05], '#111', .22, .5, s * .09, 1, 1, 1, 0, 0, 0, g); m('cone', [.05, .14, 4], o.col, 0, .72, s * .12, 1, 1, 1, s * .3, 0, 0, g); m('sph', [.12], o.col, -.02, .3, s * .22, .6, 1.3, .35, 0, 0, 0, g); m('box', [.06, .02, .04], '#ff9800', .05, .015, s * .07, 1, 1, 1, 0, 0, 0, g); } m('cone', [.035, .08, 4], '#ff9800', .24, .42, 0, 1, 1, 1, 0, 0, -1.9, g); (o.x || []).forEach(e => EX[e] && EX[e](g, grp(g, 0, .55, 0), o, .3, .2)); return { top:new T.Vector3(0, .78, 0), hr:.2 }; }; }
  function blob(o) { return g => { m('sph', [.28, 10, 8], o.col, 0, .24, 0, 1, .85, 1, 0, 0, 0, g); m('sph', [.18], o.acc, .06, .12, 0, 1, .5, 1, 0, 0, 0, g); eyes(g, .22, .3, .1, .06); (o.x || []).forEach(e => EX[e] && EX[e](g, grp(g, .02, .3, 0), o, .24, .25)); return { top:new T.Vector3(0, .5, 0), hr:.2 }; }; }
  function robot(o) { return g => { m('box', [.3, .3, .3], o.col, 0, .3, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.24, .2, .22], o.col, 0, .58, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.02, .08, .16], '#00e5ff', .125, .6, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.012, .012, .15, 4], '#9e9e9e', 0, .76, 0, 1, 1, 1, 0, 0, 0, g); m('sph', [.04], '#ff1744', 0, .85, 0, 1, 1, 1, 0, 0, 0, g); for (const s of [-1, 1]) { m('cyl', [.07, .07, .06, 8], '#424242', 0, .07, s * .12, 1, 1, 1, 1.57, 0, 0, g); m('cyl', [.03, .03, .2, 5], o.acc, 0, .32, s * .19, 1, 1, 1, 0, 0, 0, g); } return { top:new T.Vector3(0, .7, 0), hr:.12 }; }; }
  function ghost(o) { return g => { m('sph', [.22, 10, 8], o.col, 0, .5, 0, 1, 1.1, 1, 0, 0, 0, g); m('cone', [.24, .4, 10], o.col, 0, .26, 0, 1, 1, 1, Math.PI, 0, 0, g); eyes(g, .19, .52, .08, .05); return { top:new T.Vector3(0, .74, 0), hr:.2, fly:1 }; }; }
  const B = { quad, bird, penguin, fish, whale, seal, snake, ape, frog, turtle, crab, octo, bugc, fly, shrimp, lizard, rex, owl, blob, robot, ghost };

  // ---------- especies ----------
  const SP = {
    rana:{ t:'frog', col:'#66bb3a', acc:'#dcedc8' }, loro:{ t:'bird', col:'#e53935', acc:'#ffd54f', wc:'#1e88e5', tc:'#1e88e5', bc:'#fafafa', hook:.3, crest:'#ffd54f' },
    mono:{ t:'ape', col:'#8d5a3b', acc:'#f3d1a7', tail:1 }, perezoso:{ t:'ape', col:'#a1887f', acc:'#efebe9' },
    boa:{ t:'snake', col:'#43a047', acc:'#c0ca33' }, tigre:{ t:'quad', col:'#fb8c00', acc:'#fff3e0', belly:1, ears:'round', tail:'thin', x:['stripes'] },
    gorila:{ t:'ape', col:'#37474f', acc:'#78909c', big:1 }, jaguar:{ t:'quad', col:'#fbc02d', acc:'#fff8e1', belly:1, ears:'round', tail:'thin', x:['spots'], st:'#4e342e' },
    pinguino:{ t:'penguin', col:'#263238' }, foca:{ t:'seal', col:'#90a4ae', acc:'#cfd8dc' }, liebre:{ t:'quad', col:'#fafafa', acc:'#ffcdd2', ears:'long', tail:'puff', leg:.12, hr:.17, s:.8 },
    cisne:{ t:'bird', col:'#fafafa', acc:'#fafafa', neck:.3, bc:'#ff7043', belly:0 }, reno:{ t:'quad', col:'#8d6e63', acc:'#efebe9', belly:1, ears:'pointy', tail:'puff', leg:.28, x:['antlers', 'rnose'] },
    lobo:{ t:'quad', col:'#78909c', acc:'#eceff1', belly:1, ears:'pointy', tail:'bushy', snl:1.4 }, mamut:{ t:'quad', col:'#6d4c41', acc:'#8d6e63', ears:'fan', leg:.25, fat:1.2, s:1.25, snout:0, x:['trunk', 'tusks', 'shaggy'] },
    ballena:{ t:'whale', col:'#42a5f5', acc:'#e3f2fd' },
    jabali:{ t:'quad', col:'#795548', acc:'#a1887f', ears:'pointy', tail:'curly', snl:1.3, sn:'#d7a98c', x:['tusks'] }, cebra:{ t:'quad', col:'#fafafa', acc:'#fafafa', ears:'pointy', tail:'tuft', leg:.28, x:['stripes'], hoof:'#212121', snl:1.4, sn:'#424242' },
    flamenco:{ t:'bird', col:'#f48fb1', acc:'#f8bbd0', leg:.45, neck:.28, bc:'#212121', hook:.5 }, jirafa:{ t:'quad', col:'#fbc02d', acc:'#fff8e1', ears:'small', tail:'tuft', leg:.38, neck:.55, x:['spots'], st:'#8d5524', snl:1.3, hoof:'#5d4037' },
    hipo:{ t:'quad', col:'#9575cd', acc:'#d1c4e9', ears:'small', leg:.12, fat:1.2, long:1.1, hr:.24, snl:1.3, sn:'#b39ddb', s:1.1 }, rino:{ t:'quad', col:'#9e9e9e', acc:'#bdbdbd', ears:'pointy', tail:'thin', leg:.18, fat:1.1, long:1.1, snl:1.3, x:['horn'], s:1.1 },
    leon:{ t:'quad', col:'#f4b942', acc:'#fff3c4', belly:1, ears:'round', tail:'tuft', x:['mane'], mc:'#b5651d', s:1.05 }, elefante:{ t:'quad', col:'#9e9e9e', acc:'#bdbdbd', ears:'fan', leg:.28, fat:1.15, s:1.3, snout:0, x:['trunk', 'tusks'] },
    gamba:{ t:'shrimp', col:'#ff7043', acc:'#ffab91' }, payaso:{ t:'fish', col:'#ff6d00', acc:'#ffab40', fc:'#ff6d00', stripes:1 }, cangrejo:{ t:'crab', col:'#e53935' },
    globo:{ t:'fish', col:'#ffd54f', acc:'#fff9c4', tall:1.2, long:.8, spk:1 }, pulpo:{ t:'octo', col:'#ab47bc', acc:'#e1bee7' },
    tortuga:{ t:'turtle', col:'#558b2f', acc:'#33691e', skin:'#9ccc65' }, delfin:{ t:'whale', col:'#64b5f6', acc:'#e3f2fd', beak:1, dorsal:1 },
    tiburon:{ t:'fish', col:'#78909c', acc:'#eceff1', long:1.4, dorsal:.3, smile:1 },
    oruga:{ t:'bugc', col:'#7cb342', acc:'#ffeb3b' }, mariposa:{ t:'fly', col:'#f48fb1', acc:'#ce93d8' }, erizo:{ t:'quad', col:'#d7a98c', acc:'#fbe9e7', ears:'small', leg:.08, hr:.15, x:['spikes'], s:.8, st:'#6d4c41' },
    ardilla:{ t:'quad', col:'#e67e22', acc:'#fdebd0', belly:1, ears:'tuft', tail:'bushy', leg:.12, hr:.17, s:.85 }, zorrillo:{ t:'quad', col:'#263238', acc:'#fafafa', ears:'small', tail:'stripe', leg:.12, x:['backstripe'], s:.85 },
    oso:{ t:'quad', col:'#8d6e63', acc:'#d7ccc8', belly:1, ears:'round', leg:.2, fat:1.15, hr:.22, s:1.15 }, panda:{ t:'quad', col:'#fafafa', acc:'#fafafa', ears:'round', ec:'#212121', lc:'#212121', leg:.2, fat:1.15, hr:.22, x:['patches'], s:1.1 },
    unicornio:{ t:'quad', col:'#fafafa', acc:'#f8bbd0', ears:'pointy', tail:'bushy', tc:'#ce93d8', leg:.3, x:['uhorn', 'mane'], mc:'#ce93d8', hoof:'#ffd54f' },
    lagarto:{ t:'lizard', col:'#8bc34a', acc:'#ff7043' }, cabra:{ t:'quad', col:'#f5f5f5', acc:'#e0e0e0', ears:'floppy', tail:'puff', leg:.25, x:['horns2'], hoof:'#5d4037' },
    aguila:{ t:'bird', col:'#6d4c41', acc:'#8d6e63', hc:'#fafafa', bc:'#ffca28', hook:.6, leg:.18 }, llama:{ t:'quad', col:'#f5deb3', acc:'#fff8e1', ears:'long', tail:'puff', leg:.3, neck:.35 },
    coco:{ t:'lizard', col:'#2e7d32', acc:'#1b5e20', long:1.3, snl:1, ridge:1 }, camello:{ t:'quad', col:'#d4a056', acc:'#e9c891', ears:'small', tail:'tuft', leg:.35, neck:.25, x:['hump'], snl:1.3 },
    trex:{ t:'rex', col:'#43a047', acc:'#c5e1a5' }, dragon:{ t:'quad', col:'#e53935', acc:'#ffca28', ears:'pointy', tail:'long', belly:1, leg:.22, x:['wings', 'horns2'], wc:'#ff8f00', s:1.3 },
  };
  const NPCM = {
    lulu:{ t:'owl', col:'#8e6ccf', acc:'#ede7f6', x:['tophat'] }, castor:{ t:'quad', col:'#8d6e63', acc:'#d7ccc8', belly:1, ears:'small', tail:'flat', leg:.12, x:['teeth'] },
    koala:{ t:'quad', col:'#9e9e9e', acc:'#eeeeee', ears:'big', leg:.14, hr:.22, snl:1, sn:'#424242', x:['chefhat'] }, mimi:{ t:'quad', col:'#fafafa', acc:'#ffcdd2', ears:'pointy', tail:'thin', ec:'#ffcdd2', x:['bow'] },
    pepe:{ t:'quad', col:'#90a4ae', acc:'#eceff1', ears:'pointy', tail:'bushy', x:['mask', 'tophat'] }, raton:{ t:'quad', col:'#bdbdbd', acc:'#f8bbd0', ears:'big', tail:'thin', leg:.12, x:['coat'] },
    turbo:{ t:'quad', col:'#ff7043', acc:'#fff3e0', belly:1, ears:'pointy', tail:'bushy', snl:1.3, x:['goggles'] }, tortu:{ t:'turtle', col:'#7cb342', acc:'#558b2f', skin:'#c5e1a5', x:['shawl'] },
  };
  const PETS3 = {
    perrito:{ t:'quad', col:'#d7a86e', acc:'#fff3e0', belly:1, ears:'floppy', ec:'#8d5524', tail:'thin', leg:.12, hr:.21 }, gatito:{ t:'quad', col:'#ffa726', acc:'#fff3e0', belly:1, ears:'pointy', tail:'thin', leg:.12, hr:.21, x:['stripes'], st:'#e65100' },
    hamster:{ t:'blob', col:'#ffcc80', acc:'#fff3e0' }, pollito:{ t:'bird', col:'#ffee58', acc:'#fff59d', hr:.16 }, conejito:{ t:'quad', col:'#f8bbd0', acc:'#fff', ears:'long', tail:'puff', leg:.1, hr:.2 },
    dragoncito:{ t:'quad', col:'#7e57c2', acc:'#b39ddb', belly:1, ears:'pointy', tail:'long', leg:.12, hr:.22, x:['wings'], wc:'#4dd0e1' }, robot:{ t:'robot', col:'#b0bec5', acc:'#78909c' }, fantasma:{ t:'ghost', col:'#f3e5f5' },
    slime:{ t:'blob', col:'#69f0ae', acc:'#b9f6ca' }, pandarojo:{ t:'quad', col:'#d84315', acc:'#fbe9e7', belly:1, ears:'pointy', tail:'stripe', leg:.12, hr:.21 }, pulpito:{ t:'octo', col:'#4fc3f7', acc:'#b3e5fc' },
    unibebe:{ t:'quad', col:'#fff', acc:'#e1bee7', ears:'pointy', tail:'bushy', tc:'#80deea', leg:.16, hr:.22, x:['uhorn'] },
  };
  function specFor(key) {
    if (SP[key]) return SP[key];
    if (key.startsWith('h_')) { const [, a, b] = key.split('_'); const A = SP[a] || SP.rana, Bs = SP[b] || SP.leon; return Object.assign({}, A, { col:Bs.col, acc:Bs.acc, st:Bs.st, mc:Bs.col, x:[...new Set([...(A.x || []), ...(Bs.x || []).filter(e => ['horn', 'uhorn', 'antlers', 'wings', 'spikes', 'mane', 'stripes', 'spots'].includes(e))])].slice(0, 3) }); }
    return SP.rana;
  }
  const animal = key => make('a:' + key, g => { const o = specFor(key); const info = B[o.t](o)(g); if (o.s) { g.scale.setScalar(o.s); info.top.multiplyScalar(o.s); info.hr *= o.s; } return info; });
  const npc = id => make('n:' + id, g => { const o = NPCM[id]; const info = B[o.t](o)(g); g.scale.setScalar(1.15); info.top.multiplyScalar(1.15); return info; });
  const pet = id => make('p:' + id, g => { const o = PETS3[id]; const info = B[o.t](o)(g); g.scale.setScalar(.8); info.top.multiplyScalar(.8); return info; });

  // ---------- sombreros ----------
  const HATM = {
    '🎀':g => { for (const s of [-1, 1]) m('cone', [.3, .45, 4], '#ff4081', 0, .1, s * .25, 1, 1, 1, s * 1.57, 0, 0, g); m('sph', [.14], '#f50057', 0, .1, 0, 1, 1, 1, 0, 0, 0, g); },
    '🎩':g => { m('cyl', [.55, .55, .08, 10], '#212121', 0, 0, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.35, .38, .6, 10], '#212121', 0, .32, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.385, .385, .1, 10], '#d32f2f', 0, .1, 0, 1, 1, 1, 0, 0, 0, g); },
    '👑':g => { m('cyl', [.42, .4, .25, 8], '#ffd600', 0, .1, 0, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 5; i++) { const t = i / 5 * Math.PI * 2; m('cone', [.09, .25, 4], '#ffd600', Math.cos(t) * .38, .32, Math.sin(t) * .38, 1, 1, 1, 0, 0, 0, g); m('sph', [.05], '#e91e63', Math.cos(t) * .41, .12, Math.sin(t) * .41, 1, 1, 1, 0, 0, 0, g); } },
    '🧢':g => { m('hemi', [.45], '#1e88e5', 0, 0, 0, 1, .8, 1, 0, 0, 0, g); m('cyl', [.3, .3, .04, 10], '#1565c0', .35, .02, 0, 1.2, 1, 1, 0, 0, 0, g); },
    '🎓':g => { m('cyl', [.35, .35, .2, 8], '#212121', 0, .1, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.9, .05, .9], '#212121', 0, .24, 0, 1, 1, 1, 0, .78, 0, g); m('sph', [.06], '#ffd600', -.35, .1, .25, 1, 1, 1, 0, 0, 0, g); },
    '⛑️':g => { m('hemi', [.48], '#e53935', 0, 0, 0, 1, .9, 1, 0, 0, 0, g); m('box', [.1, .25, .05], '#fff', .46, .15, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.1, .05, .25], '#fff', .46, .15, 0, 1, 1, 1, 0, 0, 0, g); },
    '🌸':g => { for (let i = 0; i < 5; i++) { const t = i / 5 * Math.PI * 2; m('sph', [.14], '#f8bbd0', Math.cos(t) * .16, .1, Math.sin(t) * .16, 1, .4, 1, 0, 0, 0, g); } m('sph', [.09], '#ffeb3b', 0, .14, 0, 1, 1, 1, 0, 0, 0, g); },
    '🎉':g => { m('cone', [.3, .75, 8], '#7c4dff', 0, .37, 0, 1, 1, 1, 0, 0, 0, g); m('sph', [.1], '#ffeb3b', 0, .8, 0, 1, 1, 1, 0, 0, 0, g); m('tor', [.28, .04, 4, 10], '#ffeb3b', 0, .1, 0, 1, 1, 1, 1.57, 0, 0, g); },
    '🎃':g => { m('sph', [.4], '#ff8f00', 0, .25, 0, 1.1, .85, 1.1, 0, 0, 0, g); m('cyl', [.04, .05, .15, 5], '#33691e', 0, .6, 0, 1, 1, 1, 0, 0, 0, g); },
    '🍓':g => { m('cone', [.32, .55, 8], '#e53935', 0, .2, 0, 1, 1, 1, Math.PI, 0, 0, g); m('cone', [.3, .12, 6], '#43a047', 0, .5, 0, 1, 1, 1, 0, 0, 0, g); },
    '🌼':g => { for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; m('sph', [.13], '#fff', Math.cos(t) * .18, .08, Math.sin(t) * .18, 1.3, .3, .6, 0, -t, 0, g); } m('sph', [.1], '#ffb300', 0, .12, 0, 1, 1, 1, 0, 0, 0, g); },
    '🕶️':g => { for (const s of [-1, 1]) m('cyl', [.18, .18, .05, 10], '#111', .75, -.35, s * .3, 1, 1, 1, 0, 0, 1.57, g); m('box', [.05, .05, .25], '#111', .75, -.35, 0, 1, 1, 1, 0, 0, 0, g); },
    '💎':g => { m('oct', [.3], '#4dd0e1', 0, .35, 0, 1, 1.4, 1, 0, 0, 0, g); },
    '🎧':g => { m('tor', [.5, .05, 4, 12, Math.PI], '#212121', 0, 0, 0, 1, 1, 1, 0, 1.57, 0, g); for (const s of [-1, 1]) m('cyl', [.18, .18, .12, 10], '#e91e63', 0, -.1, s * .5, 1, 1, 1, 1.57, 0, 0, g); },
    '🌟':g => { m('oct', [.3], '#ffd600', 0, .45, 0, 1, 1, .4, 0, 0, 0, g); }, '🍀':g => { for (let i = 0; i < 4; i++) m('sph', [.16], '#43a047', Math.cos(i * 1.57) * .15, .15, Math.sin(i * 1.57) * .15, 1, .3, 1, 0, 0, 0, g); },
    '🔥':g => { m('cone', [.28, .6, 6], '#ff6d00', 0, .3, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [.16, .4, 6], '#ffd600', 0, .25, 0, 1, 1, 1, 0, 0, 0, g); },
    '💫':g => { m('tor', [.45, .05, 4, 16], '#ffd600', 0, .25, 0, 1, 1, 1, 1.57, 0, 0, g); m('oct', [.12], '#fff176', .45, .25, 0, 1, 1, 1, 0, 0, 0, g); },
    '🪸':g => { for (let i = 0; i < 4; i++) m('cyl', [.04, .07, .5, 5], '#ff7043', Math.cos(i * 1.57) * .1, .25, Math.sin(i * 1.57) * .1, 1, 1, 1, Math.sin(i) * .4, 0, Math.cos(i) * .4, g); },
    '🎖️':g => { m('box', [.12, .35, .3], '#1e88e5', 0, .2, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.22, .22, .06, 12], '#ffd600', .05, -.05, 0, 1, 1, 1, 0, 0, 1.57, g); m('oct', [.1], '#fff59d', .1, -.05, 0, 1, 1, .4, 0, 0, 0, g); },
    '🍬':g => { m('sph', [.25], '#ec407a', 0, .25, 0, 1.3, .8, .8, 0, 0, 0, g); for (const s of [-1, 1]) m('cone', [.15, .25, 4], '#f48fb1', 0, .25, s * .38, 1, 1, 1, s * -1.57, 0, 0, g); },
    '🌺':g => { for (let i = 0; i < 5; i++) { const t = i / 5 * Math.PI * 2; m('sph', [.17], '#ff1744', Math.cos(t) * .18, .08, Math.sin(t) * .18, 1, .3, 1, 0, 0, 0, g); } m('cyl', [.03, .03, .25, 4], '#ffeb3b', 0, .2, 0, 1, 1, 1, 0, 0, 0, g); },
  };
  const hat = id => HATM[id] ? make('h:' + id, g => { HATM[id](g); }) : null;

  // ---------- personas ----------
  const SHIRTS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#fb8c00', '#00acc1', '#ec407a', '#5d4037', '#3949ab'];
  const HAIR = ['#3e2723', '#212121', '#ffb300', '#d84315', '#9e9e9e', '#6d4c41'];
  const SKIN = ['#ffcc80', '#f0b27a', '#c68642', '#8d5524', '#ffe0bd'];
  function person(i, kind) {
    return make('v:' + i + kind, g => {
      const sh = kind === 'keeper' ? '#2e7d32' : SHIRTS[i % SHIRTS.length], hr = HAIR[(i * 3) % HAIR.length], sk = SKIN[(i * 7) % SKIN.length], kid = kind !== 'keeper' && i % 3 === 0, s = kid ? .72 : 1;
      for (const z of [-1, 1]) m('cyl', [.05, .05, .28, 5], kind === 'keeper' ? '#5d4037' : '#37474f', 0, .14, z * .07, 1, 1, 1, 0, 0, 0, g);
      m('cyl', [.12, .14, .32, 7], sh, 0, .44, 0, 1, 1, 1, 0, 0, 0, g);
      for (const z of [-1, 1]) m('cyl', [.035, .035, .26, 5], sh, 0, .44, z * .16, 1, 1, 1, z * .25, 0, 0, g);
      m('sph', [.13, 8, 6], sk, 0, .72, 0, 1, 1, 1, 0, 0, 0, g); m('hemi', [.14, 8], hr, -.02, .74, 0, 1, .9, 1, 0, 0, -.3, g);
      eyes(g, .09, .73, .05, .03);
      if (kind === 'keeper') { m('cyl', [.17, .17, .03, 8], '#a5d6a7', 0, .86, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.1, .12, .1, 8], '#a5d6a7', 0, .91, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.12, .1, .2], '#ffeb3b', .08, .5, 0, 1, 1, 1, 0, 0, 0, g); }
      if (kind === 'vip') { m('cyl', [.1, .09, .1, 6], '#ffd600', 0, .9, 0, 1, 1, 1, 0, 0, 0, g); for (let k = 0; k < 5; k++) m('cone', [.03, .08, 3], '#ffd600', Math.cos(k * 1.26) * .09, .98, Math.sin(k * 1.26) * .09, 1, 1, 1, 0, 0, 0, g); }
      g.scale.setScalar(s); return { top:new T.Vector3(0, (kind === 'vip' ? 1.05 : .88) * s, 0) };
    });
  }

  // ---------- vegetación y rocas ----------
  const TREE = {
    palm:(g, s = 1, k = 0) => { for (let i = 0; i < 4; i++) m('cyl', [.06, .08, .32, 6], '#8d6e63', i * .04, .16 + i * .3, 0, 1, 1, 1, 0, 0, -.12, g); for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; m('box', [.7, .03, .18], k ? '#2e7d32' : '#43a047', .14 + Math.cos(t) * .32, 1.22 - .08, Math.sin(t) * .32, 1, 1, 1, Math.sin(t) * .5, -t, -Math.cos(t) * .5, g); } for (const z of [-.06, .06]) m('sph', [.06], '#6d4c41', .17, 1.12, z, 1, 1, 1, 0, 0, 0, g); },
    pine:(g, s = 1, snow) => { m('cyl', [.06, .08, .3, 6], '#6d4c41', 0, .15, 0, 1, 1, 1, 0, 0, 0, g); [[.45, .55, .45], [.36, .45, .75], [.25, .38, 1.02]].forEach(c => { m('cone', [c[0], c[1], 7], '#2e7d32', 0, c[2], 0, 1, 1, 1, 0, 0, 0, g); if (snow) m('cone', [c[0] * .55, c[1] * .45, 7], '#fafafa', 0, c[2] + c[1] * .3, 0, 1, 1, 1, 0, 0, 0, g); }); },
    round:(g, s, c = '#66bb6a') => { m('cyl', [.07, .1, .45, 6], '#795548', 0, .22, 0, 1, 1, 1, 0, 0, 0, g); m('ico', [.42, 1], c, 0, .75, 0, 1, .9, 1, 0, 0, 0, g); m('ico', [.28, 0], shadeC(c, 15), .22, .92, .12, 1, 1, 1, 0, 0, 0, g); },
    acacia:g => { m('cyl', [.05, .08, .7, 6], '#6d4c41', 0, .35, 0, 1, 1, 1, 0, 0, .1, g); m('cyl', [.12, .55, .18, 9], '#9ccc65', .05, .78, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.5, .55, .1, 9], '#8bc34a', .05, .84, 0, 1, 1, 1, 0, 0, 0, g); },
    candy:(g, s, k) => { m('cyl', [.03, .03, .7, 5], '#fafafa', 0, .35, 0, 1, 1, 1, 0, 0, 0, g); const cols = ['#f48fb1', '#80deea', '#ce93d8', '#fff59d']; m('ico', [.32, 1], cols[k % 4], 0, .85, 0, 1, 1, 1, 0, 0, 0, g); m('ico', [.22, 1], cols[(k + 1) % 4], .2, .65, .1, 1, 1, 1, 0, 0, 0, g); },
    lolly:(g, s, k) => { m('cyl', [.03, .03, .7, 5], '#fafafa', 0, .35, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.3, .3, .08, 12], ['#ec407a', '#7e57c2', '#26c6da'][k % 3], 0, .95, 0, 1, 1, 1, 1.57, 0, 0, g); m('tor', [.18, .03, 4, 10], '#fff', .045, .95, 0, 1, 1, 1, 0, 1.57, 0, g); },
    dead:g => { m('cyl', [.05, .09, .8, 5], '#3e2723', 0, .4, 0, 1, 1, 1, 0, 0, .1, g); m('cyl', [.02, .04, .4, 4], '#3e2723', .15, .7, 0, 1, 1, 1, 0, 0, -.8, g); m('cyl', [.02, .04, .35, 4], '#3e2723', -.12, .6, .05, 1, 1, 1, .3, 0, .9, g); },
    coral:(g, s, k) => { const c = ['#ff7043', '#f06292', '#ba68c8', '#ffb74d'][k % 4]; for (let i = 0; i < 5; i++) m('cyl', [.04, .07, .5 + i * .05, 5], c, Math.cos(i * 1.3) * .12, .25, Math.sin(i * 1.3) * .12, 1, 1, 1, Math.sin(i * 2) * .5, 0, Math.cos(i * 2) * .5, g); },
    cactus:g => { m('cyl', [.12, .14, .8, 7], '#558b2f', 0, .4, 0, 1, 1, 1, 0, 0, 0, g); m('sph', [.12, 7, 5], '#558b2f', 0, .8, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.07, .07, .3, 6], '#558b2f', .18, .45, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.07, .07, .2, 6], '#558b2f', .12, .32, 0, 1, 1, 1, 0, 0, 1.57, g); m('sph', [.06], '#f06292', 0, .93, 0, 1, 1, 1, 0, 0, 0, g); },
  };
  function shadeC(hex, amt) { const c = new T.Color(hex); c.offsetHSL(0, 0, amt / 100); return '#' + c.getHexString(); }
  const rock = (g, x, z, s, c = '#9e9e9e') => m('dod', [.3], c, x, .1 * s, z, s, s * .7, s, 0, x * 3, 0, g);
  const bush = (g, x, z, s, c = '#4caf50') => m('ico', [.25, 0], c, x, .12 * s, z, s, s * .8, s, 0, 0, 0, g);
  const flowers = (g, x, z, c) => { for (let i = 0; i < 4; i++) { const a = i * 1.7, r = .12; m('cyl', [.008, .008, .12, 3], '#43a047', x + Math.cos(a) * r, .06, z + Math.sin(a) * r, 1, 1, 1, 0, 0, 0, g); m('sph', [.04, 5, 4], c[i % c.length], x + Math.cos(a) * r, .13, z + Math.sin(a) * r, 1, 1, 1, 0, 0, 0, g); } };
  const WTREE = { selva:['palm', 'round', 'palm'], polo:['pine', 'pine', 'pine'], sabana:['acacia', 'round', 'acacia'], arrecife:['palm', 'coral', 'palm'], bosque:['candy', 'lolly', 'candy'], volcan:['dead', 'pine', 'dead'] };
  function tree(world, k) { const types = WTREE[world], ty = types[k % types.length]; return make('t:' + world + k % 6, g => { const sc = .85 + (k % 3) * .15; const sub = grp(g); TREE[ty](sub, 1, ty === 'pine' ? world === 'polo' : (ty === 'round' ? (world === 'sabana' ? '#9ccc65' : '#66bb6a') : k)); sub.scale.setScalar(sc); sub.rotation.y = k; }); }

  // ---------- decoración (ids de DECO) ----------
  const DM = {
    tulipan:g => flowers(g, 0, 0, ['#e91e63', '#f44336', '#ffeb3b']) || flowers(g, .15, .1, ['#ab47bc', '#e91e63']),
    girasol:g => { m('cyl', [.02, .025, .55, 4], '#43a047', 0, .27, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.18, .18, .04, 10], '#ffca28', .03, .58, 0, 1, 1, 1, 0, 0, 1.3, g); m('cyl', [.09, .09, .05, 10], '#5d4037', .05, .58, 0, 1, 1, 1, 0, 0, 1.3, g); m('sph', [.07], '#66bb6a', 0, .25, .06, 1.5, .3, 1, 0, 0, 0, g); },
    rosa:g => { bush(g, 0, 0, 1.4, '#388e3c'); for (let i = 0; i < 5; i++) m('sph', [.06], '#e53935', Math.cos(i * 1.3) * .2, .2 + (i % 2) * .08, Math.sin(i * 1.3) * .2, 1, 1, 1, 0, 0, 0, g); },
    roca:g => { rock(g, 0, 0, 1.2); rock(g, .25, .15, .6, '#bdbdbd'); },
    hongo:g => { m('cyl', [.08, .11, .35, 7], '#fff8e1', 0, .17, 0, 1, 1, 1, 0, 0, 0, g); m('hemi', [.3], '#e53935', 0, .33, 0, 1, .7, 1, 0, 0, 0, g); [[.12, .08], [-.1, .14], [0, -.15], [.15, -.1]].forEach(p => m('sph', [.04], '#fff', p[0], .47, p[1], 1, .5, 1, 0, 0, 0, g)); },
    arbol:g => TREE.round(g, 1, '#66bb6a'), pino:g => TREE.pine(g, 1, false), palma:g => TREE.palm(g), cactus:g => TREE.cactus(g),
    maceta:g => { m('cyl', [.18, .13, .25, 8], '#d84315', 0, .12, 0, 1, 1, 1, 0, 0, 0, g); m('ico', [.22, 0], '#66bb6a', 0, .4, 0, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 3; i++) m('sph', [.05], '#ffeb3b', Math.cos(i * 2) * .15, .5, Math.sin(i * 2) * .15, 1, 1, 1, 0, 0, 0, g); },
    farol:g => { m('cyl', [.03, .05, .9, 6], '#37474f', 0, .45, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.18, .04, .18], '#37474f', 0, .92, 0, 1, 1, 1, 0, 0, 0, g); glow('sph', [.1, 8, 6], '#ffd54f', 0, 1.02, 0, 1, g); m('cone', [.14, .12, 4], '#37474f', 0, 1.15, 0, 1, 1, 1, 0, .78, 0, g); },
    globos:g => { const c = ['#e53935', '#1e88e5', '#fdd835', '#8e24aa', '#43a047']; for (let i = 0; i < 5; i++) { const x = Math.cos(i * 1.25) * .15, z = Math.sin(i * 1.25) * .15, y = 1 + (i % 2) * .15; m('cyl', [.005, .005, y, 3], '#eee', x / 2, y / 2, z / 2, 1, 1, 1, z, 0, -x, g); m('sph', [.13], c[i], x, y, z, 1, 1.2, 1, 0, 0, 0, g); } m('box', [.1, .08, .1], '#795548', 0, .04, 0, 1, 1, 1, 0, 0, 0, g); },
    carpa:g => { m('cone', [.45, .6, 6], '#ff7043', 0, .3, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.02, .3, .3], '#4e342e', .38, .15, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.01, .01, .2, 3], '#5d4037', 0, .68, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.15, .08, .01], '#ffeb3b', .07, .74, 0, 1, 1, 1, 0, 0, 0, g); },
    cabana:g => { m('cyl', [.35, .38, .4, 8], '#bcaaa4', 0, .2, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [.5, .45, 8], '#a1887f', 0, .62, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.02, .25, .16], '#4e342e', .36, .13, 0, 1, 1, 1, 0, 0, 0, g); },
    fuente:g => { m('cyl', [.45, .48, .15, 12], '#b0bec5', 0, .07, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.38, .38, .05, 12], '#4fc3f7', 0, .13, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.06, .08, .45, 6], '#b0bec5', 0, .35, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.2, .14, .06, 10], '#b0bec5', 0, .58, 0, 1, 1, 1, 0, 0, 0, g); glow('sph', [.08, 6, 5], '#b3e5fc', 0, .72, 0, 1, g); },
    estatua:g => { m('box', [.35, .25, .35], '#9e9e9e', 0, .12, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.25, .5, .2], '#bdbdbd', 0, .5, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.28, .3, .24], '#bdbdbd', .02, .9, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.1, .05, .26], '#757575', .14, .95, 0, 1, 1, 1, 0, 0, 0, g); },
    circo:g => { m('cyl', [.6, .65, .5, 10], '#fafafa', 0, .25, 0, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 5; i++) m('box', [.05, .5, .3], '#e53935', Math.cos(i * 1.26) * .62, .25, Math.sin(i * 1.26) * .62, 1, 1, 1, 0, -i * 1.26, 0, g); m('cone', [.7, .55, 10], '#e53935', 0, .77, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.01, .01, .3, 3], '#5d4037', 0, 1.15, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.18, .1, .01], '#fdd835', .09, 1.25, 0, 1, 1, 1, 0, 0, 0, g); },
    carrusel:g => { m('cyl', [.6, .6, .1, 12], '#ffd54f', 0, .05, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.05, .05, .9, 6], '#ffd600', 0, .5, 0, 1, 1, 1, 0, 0, 0, g); const sp = grp(g, 0, 0, 0); sp.userData.keep = 0; m('cone', [.7, .4, 12], '#ec407a', 0, 1.1, 0, 1, 1, 1, 0, 0, 0, g); const rot = new T.Group(); rot.userData.keep = 1; rot.userData.spin = 1; g.add(rot); for (let i = 0; i < 4; i++) { const t = i * 1.57; const h = new T.Mesh(geo('sph', [.12, 6, 5]), mat(['#fafafa', '#8d6e63', '#ffcc80', '#bcaaa4'][i])); h.position.set(Math.cos(t) * .42, .38, Math.sin(t) * .42); h.scale.set(1.5, 1, .8); rot.add(h); const p = new T.Mesh(geo('cyl', [.012, .012, .8, 3]), mat('#ffd600')); p.position.set(Math.cos(t) * .42, .55, Math.sin(t) * .42); rot.add(p); } },
    noria:g => { for (const z of [-.25, .25]) { m('cyl', [.04, .05, 1.2, 5], '#5c6bc0', .25, .6, z, 1, 1, 1, 0, 0, .3, g); m('cyl', [.04, .05, 1.2, 5], '#5c6bc0', -.25, .6, z, 1, 1, 1, 0, 0, -.3, g); } const w = new T.Group(); w.position.set(0, 1.15, 0); w.userData.keep = 1; w.userData.spin = 1; w.userData.axis = 'z'; g.add(w); const ring = new T.Mesh(geo('tor', [.8, .03, 4, 20]), mat('#e53935')); w.add(ring); for (let i = 0; i < 8; i++) { const t = i / 8 * Math.PI * 2; const sp = new T.Mesh(geo('cyl', [.012, .012, .8, 3]), mat('#fafafa')); sp.position.set(Math.cos(t) * .4, Math.sin(t) * .4, 0); sp.rotation.z = t + 1.57; w.add(sp); const cab = new T.Mesh(geo('box', [.16, .14, .16]), mat(['#ffca28', '#29b6f6', '#66bb6a', '#ec407a'][i % 4])); cab.position.set(Math.cos(t) * .8, Math.sin(t) * .8 - .08, 0); w.add(cab); } },
    castillo:g => { m('box', [1, .6, 1], '#cfd8dc', 0, .3, 0, 1, 1, 1, 0, 0, 0, g); for (const [x, z] of [[.5, .5], [.5, -.5], [-.5, .5], [-.5, -.5]]) { m('cyl', [.16, .18, 1, 8], '#b0bec5', x, .5, z, 1, 1, 1, 0, 0, 0, g); m('cone', [.22, .4, 8], '#5e35b1', x, 1.2, z, 1, 1, 1, 0, 0, 0, g); } m('box', [.04, .35, .25], '#5d4037', .51, .18, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.2, .25, .5, 8], '#cfd8dc', 0, .85, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [.3, .5, 8], '#5e35b1', 0, 1.35, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.15, .1, .01], '#ffd600', .08, 1.65, 0, 1, 1, 1, 0, 0, 0, g); },
    pinata:g => { m('cyl', [.005, .005, .5, 3], '#eee', 0, .95, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.04, 1.2, .04], '#795548', -.3, .6, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.35, .04, .04], '#795548', -.15, 1.2, 0, 1, 1, 1, 0, 0, 0, g); const c = ['#e91e63', '#ffeb3b', '#29b6f6', '#66bb6a']; for (let i = 0; i < 4; i++) m('box', [.4, .07, .25], c[i], 0, .55 + i * .07, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.15, .1, .15], c[0], .22, .7, 0, 1, 1, 1, 0, 0, 0, g); },
    arcoiris:g => { ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'].forEach((c, i) => m('tor', [.75 - i * .07, .035, 4, 16, Math.PI], c, 0, 0, 0, 1, 1, 1, 0, 0, 0, g)); m('ico', [.18, 0], '#fff', .72, .08, 0, 1, .6, 1, 0, 0, 0, g); m('ico', [.18, 0], '#fff', -.72, .08, 0, 1, .6, 1, 0, 0, 0, g); },
    portal:g => { for (const z of [-.4, .4]) m('cyl', [.05, .06, 1, 6], '#d32f2f', 0, .5, z, 1, 1, 1, 0, 0, 0, g); m('box', [.15, .08, 1.1], '#d32f2f', 0, 1.02, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.1, .06, .95], '#d32f2f', 0, .85, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.16, .04, 1.2], '#212121', 0, 1.08, 0, 1, 1, 1, 0, 0, 0, g); },
    ovni:g => { const u = new T.Group(); u.userData.keep = 1; u.userData.spin = 1; u.position.y = .7; g.add(u); [['sph', [.45, 12, 6], '#b0bec5', 1, .25, 1], ['sph', [.2, 10, 6], '#4dd0e1', 1, .9, 1]].forEach((d, i) => { const me = new T.Mesh(geo(d[0], d[1]), mat(d[2])); me.scale.set(d[3], d[4], d[5]); me.position.y = i * .12; u.add(me); }); for (let i = 0; i < 6; i++) { const l = new T.Mesh(geo('sph', [.04, 4, 3]), gm('#ffeb3b')); l.position.set(Math.cos(i) * .42, -.02, Math.sin(i) * .42); u.add(l); } glow('cone', [.3, .6, 8], '#b2ff59', 0, .3, 0, 1, g).material = new T.MeshBasicMaterial({ color:'#b2ff59', transparent:true, opacity:.25 }); },
    montana:g => { for (let i = 0; i < 9; i++) { const t = i / 9 * Math.PI * 2, x = Math.cos(t) * .6, y = .35 + Math.sin(t * 2) * .25 + .25; m('cyl', [.02, .02, y, 3], '#9e9e9e', x, y / 2, Math.sin(t) * .35, 1, 1, 1, 0, 0, 0, g); m('box', [.25, .04, .12], '#e53935', x, y, Math.sin(t) * .35, 1, 1, 1, 0, -t, 0, g); } m('box', [.22, .14, .14], '#fdd835', .6, .72, 0, 1, 1, 1, 0, 0, 0, g); },
    planeta:g => { m('cyl', [.04, .06, .3, 6], '#9e9e9e', 0, .15, 0, 1, 1, 1, 0, 0, 0, g); m('sph', [.32, 12, 9], '#ffb74d', 0, .65, 0, 1, 1, 1, 0, 0, 0, g); m('tor', [.48, .04, 3, 20], '#ce93d8', 0, .65, 0, 1, 1, .2, .4, 0, 0, g); },
    fuegos:g => { m('cyl', [.08, .08, .3, 6], '#e53935', 0, .15, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.06, .06, .25, 6], '#1e88e5', .15, .12, .1, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 6; i++) glow('oct', [.05], ['#ffeb3b', '#ff4081', '#69f0ae'][i % 3], Math.cos(i) * .3, 1 + (i % 2) * .2, Math.sin(i) * .3, 1, g); },
    nieve:g => { m('sph', [.25, 9, 7], '#fafafa', 0, .22, 0, 1, 1, 1, 0, 0, 0, g); m('sph', [.18, 9, 7], '#fafafa', 0, .55, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [.04, .15, 5], '#ff9800', .2, .56, 0, 1, 1, 1, 0, 0, -1.57, g); eyes(g, .14, .62, .06, .03); m('cyl', [.13, .13, .15, 8], '#212121', 0, .76, 0, 1, 1, 1, 0, 0, 0, g); m('tor', [.15, .04, 4, 10], '#e53935', 0, .42, 0, 1, 1, 1, 1.57, 0, 0, g); },
    navidad:g => { TREE.pine(g, 1, false); for (let i = 0; i < 7; i++) glow('sph', [.04, 4, 3], ['#ff1744', '#ffd600', '#2979ff'][i % 3], Math.cos(i * 2) * .3, .5 + i * .07, Math.sin(i * 2) * .3, 1, g); m('oct', [.1], '#ffd600', 0, 1.3, 0, 1, 1, 1, 0, 0, 0, g); },
    cristal:g => { m('cyl', [.18, .22, .15, 8], '#5d4037', 0, .07, 0, 1, 1, 1, 0, 0, 0, g); glow('sph', [.25, 12, 9], '#b388ff', 0, .38, 0, 1, g); },
    s_flor:g => { m('cyl', [.03, .03, .5, 4], '#2e7d32', 0, .25, 0, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 5; i++) m('sph', [.18], '#ff1744', Math.cos(i * 1.26) * .2, .55, Math.sin(i * 1.26) * .2, 1, .3, 1, 0, 0, 0, g); m('sph', [.08], '#ffeb3b', 0, .6, 0, 1, 1, 1, 0, 0, 0, g); },
    s_hielo:g => { m('box', [.55, .55, .55], '#b3e5fc', 0, .3, 0, 1, 1, 1, 0, .4, 0, g); m('box', [.3, .3, .3], '#e1f5fe', .15, .7, .1, 1, 1, 1, .3, .2, .4, g); },
    s_sol:g => { m('cyl', [.04, .04, .4, 5], '#9e9e9e', 0, .2, 0, 1, 1, 1, 0, 0, 0, g); glow('sph', [.28, 10, 8], '#ffd600', 0, .7, 0, 1, g); for (let i = 0; i < 8; i++) m('cone', [.06, .18, 4], '#ffab00', Math.cos(i * .785) * .38, .7 + Math.sin(i * .785) * .38, 0, 1, 1, 1, 0, 0, i * .785 - 1.57, g); },
    s_concha:g => { for (let i = 0; i < 7; i++) m('sph', [.25], i % 2 ? '#ffccbc' : '#ffab91', Math.cos(i * .45) * .1, .2 + Math.sin(i * .45) * .1, 0, .3, 1, 1, 0, 0, i * .45 - 1.3, g); m('sph', [.1], '#fff', .1, .1, .1, 1, 1, 1, 0, 0, 0, g); },
    pionero:g => { m('box', [.4, .2, .4], '#5d4037', 0, .1, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.05, .08, .3, 6], '#ffd600', 0, .35, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.25, .1, .35, 10], '#ffd600', 0, .65, 0, 1, 1, 1, 0, 0, 0, g); for (const s of [-1, 1]) m('tor', [.1, .03, 4, 8, Math.PI], '#ffd600', 0, .7, s * .26, 1, 1, 1, 0, s * 1.57, 0, g); glow('oct', [.08], '#fff59d', 0, .95, 0, 1, g); },
    s_dulce:g => { ['#f8bbd0', '#fff', '#ce93d8'].forEach((c, i) => m('cyl', [.45 - i * .1, .45 - i * .1, .22, 12], c, 0, .11 + i * .22, 0, 1, 1, 1, 0, 0, 0, g)); m('sph', [.08], '#e53935', 0, .75, 0, 1, 1, 1, 0, 0, 0, g); },
    s_volcan:g => { m('cone', [.5, .7, 8], '#5d4037', 0, .35, 0, 1, 1, 1, 0, 0, 0, g); glow('cyl', [.12, .14, .06, 8], '#ff6d00', 0, .68, 0, 1, g); },
  };
  const deco = id => DM[id] ? make('d:' + id, g => { DM[id](g); }) : null;

  // ---------- monumentos de lugares (por mundo) ----------
  const LM = {
    piramide:g => { for (let i = 0; i < 4; i++) m('box', [1.6 - i * .35, .25, 1.6 - i * .35], i % 2 ? '#a1887f' : '#8d6e63', 0, .12 + i * .25, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.3, .3, .3], '#6d4c41', 0, 1.1, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.2, .9, .12], '#bcaaa4', .7, .25, 0, 1, 1, 1, 0, 0, -.62, g); bush(g, .7, .7, 1); bush(g, -.75, -.6, 1.2); },
    cascada:g => { rock(g, 0, 0, 3.2, '#78909c'); rock(g, .5, .4, 1.6, '#90a4ae'); const w = new T.Mesh(geo('box', [.12, 1, .4]), new T.MeshLambertMaterial({ color:'#4fc3f7', transparent:true, opacity:.8 })); w.position.set(.75, .5, 0); w.userData.keep = 1; g.add(w); m('cyl', [.5, .5, .05, 10], '#4fc3f7', 1, .03, 0, 1, 1, 1, 0, 0, 0, g); bush(g, -.5, .6, 1.2); },
    casaarbol:g => { m('cyl', [.18, .25, 1.4, 7], '#6d4c41', 0, .7, 0, 1, 1, 1, 0, 0, 0, g); m('ico', [.8, 1], '#43a047', 0, 1.6, 0, 1, .8, 1, 0, 0, 0, g); m('box', [.6, .4, .6], '#a1887f', .35, 1.15, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [.5, .35, 4], '#d84315', .35, 1.52, 0, 1, 1, 1, 0, .78, 0, g); m('box', [.04, 1.1, .2], '#8d6e63', .7, .55, 0, 1, 1, 1, 0, 0, .1, g); },
    iglu:g => { m('hemi', [.7, 12], '#fafafa', 0, 0, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.25, .25, .4, 8], '#fafafa', .65, .2, 0, 1, 1, 1, 0, 0, 1.57, g); m('cyl', [.18, .18, .42, 8], '#37474f', .7, .2, 0, 1, 1, 1, 0, 0, 1.57, g); for (let i = 1; i < 4; i++) m('tor', [.7 * Math.cos(i * .38), .015, 3, 16], '#cfd8dc', 0, .7 * Math.sin(i * .38), 0, 1, 1, 1, 1.57, 0, 0, g); },
    faro:g => { m('cyl', [.35, .45, .25, 10], '#9e9e9e', 0, .12, 0, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 4; i++) m('cyl', [.28 - i * .03, .3 - i * .03, .4, 10], i % 2 ? '#e53935' : '#fafafa', 0, .45 + i * .4, 0, 1, 1, 1, 0, 0, 0, g); glow('cyl', [.18, .18, .25, 8], '#fff59d', 0, 2.1, 0, 1, g); m('cone', [.25, .3, 8], '#e53935', 0, 2.38, 0, 1, 1, 1, 0, 0, 0, g); },
    trineo:g => { m('box', [.9, .15, .45], '#d32f2f', 0, .3, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.2, .4, .45], '#d32f2f', -.4, .45, 0, 1, 1, 1, 0, 0, 0, g); for (const z of [-.2, .2]) m('box', [1.1, .04, .04], '#ffd600', .05, .12, z, 1, 1, 1, 0, 0, 0, g); m('box', [.35, .3, .3], '#43a047', .1, .5, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.05, .32, .32], '#ffd600', .1, .5, 0, 1, 1, 1, 0, 0, 0, g); },
    baobab:g => { m('cyl', [.35, .5, 1.3, 9], '#a1887f', 0, .65, 0, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 5; i++) { const t = i * 1.26; m('cyl', [.05, .1, .6, 5], '#a1887f', Math.cos(t) * .3, 1.45, Math.sin(t) * .3, 1, 1, 1, Math.sin(t) * .6, 0, -Math.cos(t) * .6, g); m('ico', [.3, 0], '#7cb342', Math.cos(t) * .55, 1.75, Math.sin(t) * .55, 1, .6, 1, 0, 0, 0, g); } },
    globoaero:g => { m('box', [.35, .25, .35], '#8d6e63', 0, .14, 0, 1, 1, 1, 0, 0, 0, g); for (const [x, z] of [[.15, .15], [.15, -.15], [-.15, .15], [-.15, -.15]]) m('cyl', [.01, .01, .6, 3], '#5d4037', x, .55, z, 1, 1, 1, 0, 0, 0, g); m('sph', [.55, 12, 10], '#ff7043', 0, 1.3, 0, 1, 1.15, 1, 0, 0, 0, g); for (let i = 0; i < 4; i++) m('box', [.05, 1.15, 1.12], '#ffca28', 0, 1.3, 0, 1, 1, 1, 0, i * .785, 0, g); },
    safari:g => { m('cone', [.6, .7, 4], '#c8b273', 0, .35, 0, 1, 1, 1, 0, .78, 0, g); m('box', [.02, .4, .3], '#5d4037', .43, .2, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.7, .3, .45], '#558b2f', 1, .3, .3, 1, 1, 1, 0, 0, 0, g); m('box', [.35, .2, .43], '#7cb342', 1.1, .55, .3, 1, 1, 1, 0, 0, 0, g); for (const [x, z] of [[.75, .1], [.75, .5], [1.25, .1], [1.25, .5]]) m('cyl', [.1, .1, .08, 8], '#212121', x, .1, z, 1, 1, 1, 1.57, 0, 0, g); },
    barco:g => { m('box', [1.6, .4, .6], '#6d4c41', 0, .25, 0, 1, 1, 1, 0, 0, .1, g); m('box', [.4, .3, .6], '#5d4037', -.6, .55, 0, 1, 1, 1, 0, 0, .1, g); m('cyl', [.04, .04, 1.6, 5], '#4e342e', .1, 1.1, 0, 1, 1, 1, 0, 0, .1, g); m('box', [.05, .8, .9], '#fafafa', .2, 1.2, 0, 1, 1, 1, 0, 0, .1, g); m('box', [.25, .15, .01], '#212121', .15, 1.85, 0, 1, 1, 1, 0, 0, 0, g); },
    arena:g => { m('box', [1, .4, 1], '#f2d58a', 0, .2, 0, 1, 1, 1, 0, 0, 0, g); for (const [x, z] of [[.4, .4], [.4, -.4], [-.4, .4], [-.4, -.4]]) { m('cyl', [.14, .16, .7, 8], '#f2d58a', x, .35, z, 1, 1, 1, 0, 0, 0, g); m('cone', [.18, .25, 8], '#e6c26a', x, .82, z, 1, 1, 1, 0, 0, 0, g); } m('cyl', [.22, .25, .5, 8], '#f2d58a', 0, .65, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.15, .1, .01], '#e53935', .08, 1.1, 0, 1, 1, 1, 0, 0, 0, g); },
    castdulce:g => { m('box', [1, .6, 1], '#f8bbd0', 0, .3, 0, 1, 1, 1, 0, 0, 0, g); for (const [x, z] of [[.5, .5], [.5, -.5], [-.5, .5], [-.5, -.5]]) { m('cyl', [.17, .18, 1.1, 8], '#ce93d8', x, .55, z, 1, 1, 1, 0, 0, 0, g); m('sph', [.22], '#fff59d', x, 1.15, z, 1, 1, 1, 0, 0, 0, g); } m('box', [1.04, .1, 1.04], '#fff', 0, .62, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [.4, .6, 8], '#ec407a', 0, 1, 0, 1, 1, 1, 0, 0, 0, g); m('sph', [.1], '#e53935', 0, 1.35, 0, 1, 1, 1, 0, 0, 0, g); },
    jengibre:g => { m('box', [.8, .55, .7], '#a1683a', 0, .28, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.95, .06, .5], '#fafafa', 0, .7, .2, 1, 1, 1, .6, 0, 0, g); m('box', [.95, .06, .5], '#fafafa', 0, .7, -.2, 1, 1, 1, -.6, 0, 0, g); m('box', [.02, .3, .2], '#ec407a', .41, .15, 0, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 5; i++) m('sph', [.04], ['#e53935', '#43a047', '#fdd835'][i % 3], .41, .45, -.3 + i * .15, 1, 1, 1, 0, 0, 0, g); },
    molino:g => { m('cyl', [.25, .35, 1.1, 8], '#fff3e0', 0, .55, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [.32, .35, 8], '#8d6e63', 0, 1.27, 0, 1, 1, 1, 0, 0, 0, g); const w = new T.Group(); w.position.set(.32, 1, 0); w.userData.keep = 1; w.userData.spin = 1; w.userData.axis = 'x'; g.add(w); for (let i = 0; i < 4; i++) { const b = new T.Mesh(geo('box', [.02, .6, .15]), mat('#f48fb1')); b.position.set(0, Math.cos(i * 1.57) * .3, Math.sin(i * 1.57) * .3); b.rotation.x = -i * 1.57; w.add(b); } },
    templo:g => { m('box', [1.4, .2, 1.1], '#4e342e', 0, .1, 0, 1, 1, 1, 0, 0, 0, g); for (const [x, z] of [[.55, .4], [.55, -.4], [-.55, .4], [-.55, -.4], [0, .4], [0, -.4]]) m('cyl', [.07, .08, .7, 6], '#3e2723', x, .55, z, 1, 1, 1, 0, 0, 0, g); m('box', [1.5, .15, 1.2], '#3e2723', 0, .95, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [.9, .4, 4], '#b71c1c', 0, 1.22, 0, 1, 1, 1, 0, .78, 0, g); glow('cyl', [.15, .18, .1, 8], '#ff6d00', 0, .28, 0, 1, g); },
    geiser:g => { rock(g, 0, 0, 1.6, '#5d4037'); glow('cyl', [.06, .12, 1.2, 6], '#ffccbc', 0, .7, 0, 1, g).material = new T.MeshBasicMaterial({ color:'#ffe0b2', transparent:true, opacity:.6 }); },
    puente:g => { m('box', [1.6, .06, .4], '#795548', 0, .4, 0, 1, 1, 1, 0, 0, 0, g); for (const x of [-.8, .8]) for (const z of [-.2, .2]) m('cyl', [.04, .04, .7, 5], '#4e342e', x, .35, z, 1, 1, 1, 0, 0, 0, g); for (const z of [-.2, .2]) m('box', [1.6, .03, .03], '#a1887f', 0, .62, z, 1, 1, 1, 0, 0, 0, g); m('box', [1.2, .1, .7], '#ff6d00', 0, .02, 0, 1, 1, 1, 0, 0, 0, g); },
  };
  const landmark = id => make('l:' + id, g => { LM[id](g); });

  // ---------- edificios del parque ----------
  function kiosk(col, tier) {
    return make('k:' + col + tier, g => {
      m('box', [.8, .5, .7], tier >= 2 ? '#fff8e1' : '#fafafa', 0, .25, 0, 1, 1, 1, 0, 0, 0, g);
      m('box', [.86, .08, .76], col, 0, .52, 0, 1, 1, 1, 0, 0, 0, g);
      m('box', [.1, .3, .7], col, .41, .2, 0, 1, 1, 1, 0, 0, 0, g);
      for (let i = 0; i < 5; i++) m('box', [.5, .04, .17], i % 2 ? '#fafafa' : col, .25, .82 - .0, -.35 + i * .175, 1, 1, 1, 0, 0, -.35, g);
      for (const z of [-.33, .33]) m('cyl', [.02, .02, .45, 4], '#8d6e63', .45, .72, z, 1, 1, 1, 0, 0, 0, g);
      m('box', [.6, .25, .6], shadeC(col, -10), -.05, .7, 0, 1, 1, 1, 0, 0, 0, g);
      if (tier >= 1) for (let i = 0; i < 3; i++) glow('sph', [.03, 4, 3], '#ffeb3b', .5, .65, -.25 + i * .25, 1, g);
      if (tier >= 3) m('oct', [.1], '#ffd600', 0, 1.05, 0, 1, 1, 1, 0, 0, 0, g);
    });
  }
  const crate = () => make('crate', g => { m('box', [.5, .4, .5], '#a1887f', 0, .2, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.52, .05, .52], '#6d4c41', 0, .3, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.02, .02, .7, 4], '#795548', .3, .35, .3, 1, 1, 1, 0, 0, 0, g); m('box', [.03, .25, .4], '#fdd835', .32, .65, .3, 1, 1, 1, 0, 0, 0, g); });
  const sign = () => make('sign', g => { m('cyl', [.03, .03, .7, 5], '#795548', 0, .35, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.05, .35, .55], '#fff8e1', .03, .65, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.06, .08, .57], '#fdd835', .04, .85, 0, 1, 1, 1, 0, 0, 0, g); });
  const nest = () => make('nest', g => {
    m('cyl', [.85, .95, .5, 10], '#ffe0b2', 0, .25, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [1.1, .7, 10], '#8e24aa', 0, .85, 0, 1, 1, 1, 0, 0, 0, g);
    m('tor', [.9, .1, 4, 14], '#a1887f', 0, .5, 0, 1, 1, 1, 1.57, 0, 0, g); m('box', [.04, .35, .3], '#5d4037', .9, .18, 0, 1, 1, 1, 0, 0, 0, g);
    m('sph', [.3, 10, 8], '#fff9c4', 0, 1.45, 0, .85, 1.1, .85, 0, 0, 0, g); for (let i = 0; i < 5; i++) m('sph', [.06], ['#ec407a', '#42a5f5', '#66bb6a'][i % 3], Math.cos(i * 1.26) * .25, 1.45 + Math.sin(i * 2) * .15, Math.sin(i * 1.26) * .25, 1, 1, 1, 0, 0, 0, g);
    for (let i = 0; i < 4; i++) glow('sph', [.05, 5, 4], '#ffeb3b', Math.cos(i * 1.57 + .4) * .95, .55, Math.sin(i * 1.57 + .4) * .95, 1, g);
  });
  const bazaar = () => make('bazaar', g => { for (const [x, z] of [[.8, .35], [.8, -.35], [-.8, .35], [-.8, -.35]]) m('cyl', [.03, .03, .8, 5], '#5d4037', x, .4, z, 1, 1, 1, 0, 0, 0, g); m('box', [1.8, .4, .7], '#8d6e63', 0, .2, 0, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 6; i++) m('box', [.32, .05, .9], i % 2 ? '#fdd835' : '#7b1fa2', -.8 + i * .32, .9, 0, 1, 1, 1, .25, 0, 0, g); [['#e91e63', -.5], ['#29b6f6', 0], ['#66bb6a', .5]].forEach(([c, x]) => m('box', [.25, .2, .25], c, x, .5, 0, 1, 1, 1, 0, .3, 0, g)); m('sph', [.12], '#ffd600', -.2, .5, .1, 1, 1, 1, 0, 0, 0, g); });
  const wheel = () => make('wheel', g => { m('box', [.15, 1, .3], '#5d4037', -.05, .5, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.5, .1, .6], '#5d4037', 0, .05, 0, 1, 1, 1, 0, 0, 0, g); const w = new T.Group(); w.position.set(.1, 1.05, 0); w.userData.keep = 1; w.userData.spin = 1; w.userData.axis = 'x'; g.add(w); const cols = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00', '#ec407a', '#00acc1']; const disc = new T.Mesh(geo('cyl', [.58, .58, .05, 16]), mat('#fafafa')); disc.rotation.z = 1.57; w.add(disc); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, s = new T.Mesh(geo('box', [.07, .5, .2]), mat(cols[i])); s.position.set(.02, Math.cos(a) * .3, Math.sin(a) * .3); s.rotation.x = a; w.add(s); } const c = new T.Mesh(geo('cyl', [.1, .1, .1, 8]), mat('#ffd600')); c.rotation.z = 1.57; c.position.x = .05; w.add(c); m('cone', [.08, .15, 4], '#fafafa', .15, 1.65, 0, 1, 1, 1, 0, 0, Math.PI, g); });
  const gate = () => make('gate', g => { for (const x of [-.55, .55]) { m('cyl', [.1, .12, 1.4, 8], '#7b1fa2', 0, .7, x, 1, 1, 1, 0, 0, 0, g); m('sph', [.15], '#fdd835', 0, 1.48, x, 1, 1, 1, 0, 0, 0, g); } m('box', [.15, .35, 1.4], '#ab47bc', 0, 1.25, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.17, .2, 1.2], '#fdd835', 0, 1.25, 0, 1, 1, 1, 0, 0, 0, g); });
  const bench = () => make('bench', g => { m('box', [.15, .04, .5], '#a1887f', 0, .2, 0, 1, 1, 1, 0, 0, 0, g); m('box', [.04, .18, .5], '#a1887f', -.07, .32, 0, 1, 1, 1, 0, 0, 0, g); for (const z of [-.2, .2]) m('box', [.12, .2, .03], '#424242', 0, .1, z, 1, 1, 1, 0, 0, 0, g); });
  const lamp = () => make('lamp', g => { m('cyl', [.025, .04, .9, 5], '#37474f', 0, .45, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.02, .02, .2, 4], '#37474f', .08, .88, 0, 1, 1, 1, 0, 0, 1.2, g); glow('sph', [.07, 6, 5], '#fff59d', .17, .86, 0, 1, g); });
  const bin = () => make('bin', g => { m('cyl', [.09, .08, .25, 7], '#43a047', 0, .12, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.1, .1, .03, 7], '#2e7d32', 0, .26, 0, 1, 1, 1, 0, 0, 0, g); });
  const plaza = () => make('plaza', g => { m('cyl', [.95, 1, .2, 14], '#cfd8dc', 0, .1, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.82, .82, .05, 14], '#4fc3f7', 0, .2, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.1, .14, .7, 8], '#b0bec5', 0, .5, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.35, .2, .1, 10], '#b0bec5', 0, .85, 0, 1, 1, 1, 0, 0, 0, g); m('sph', [.18, 8, 6], '#fff', 0, 1.1, 0, 1, 1, 1, 0, 0, 0, g); m('sph', [.1, 8, 6], '#ffd54f', 0, 1.3, 0, 1, 1, 1, 0, 0, 0, g); });
  const coin = () => make('coin', g => { m('cyl', [.22, .22, .06, 14], '#ffca28', 0, 0, 0, 1, 1, 1, 1.57, 0, 0, g); m('cyl', [.15, .15, .07, 14], '#ffb300', 0, 0, 0, 1, 1, 1, 1.57, 0, 0, g); });
  const butterfly = () => make('bfly', g => { m('cyl', [.03, .02, .25, 5], '#5d4037', 0, 0, 0, 1, 1, 1, 0, 0, 1.57, g); for (const s of [-1, 1]) { const w = new T.Mesh(geo('sph', [.22, 8, 6]), gm('#ffd54f')); w.scale.set(1, .1, .9); w.position.set(.02, 0, s * .2); w.userData.keep = 1; w.userData.wing = s; g.add(w); } });
  const cloud = k => make('cloud' + k, g => { for (let i = 0; i < 4; i++) m('ico', [.9 - i * .12, 1], '#ffffff', i * .8 - 1.2, Math.sin(i) * .2, (i % 2) * .4, 1, .7, 1, 0, 0, 0, g); });
  const bird2 = () => make('gull', g => { for (const s of [-1, 1]) m('box', [.08, .02, .4], '#fafafa', 0, 0, s * .2, 1, 1, 1, s * .4, 0, 0, g); m('sph', [.06], '#fafafa', .03, 0, 0, 1.5, 1, 1, 0, 0, 0, g); });
  const arrow = () => make('arrow', g => { m('cone', [.25, .45, 4], '#ffd600', 0, 0, 0, 1, 1, 1, Math.PI, 0, 0, g); m('box', [.18, .35, .18], '#ffd600', 0, .35, 0, 1, 1, 1, 0, 0, 0, g); });

  return { m, grp, make, bakeGeo, VC, geo, mat, glow, animal, npc, pet, hat, person, tree, deco, landmark, kiosk, crate, sign, nest, bazaar, wheel, gate, bench, lamp, bin, plaza, coin, butterfly, cloud, bird2, arrow, rock, bush, flowers, TREE, SP, specFor, shadeC, LMKEYS:Object.keys(LM), DMKEYS:Object.keys(DM), PET3:PETS3 };
})();
