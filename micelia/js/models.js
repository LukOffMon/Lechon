'use strict';
/* Micelia — modelos 3D low-poly originales, horneados a una malla por objeto (1 draw call) */
const MM = (() => {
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

  function eyes(g, x, y, z, r = .055) { for (const s of [-1, 1]) { m('sph', [r, 6, 5], '#ffffff', x, y, z * s, .8, 1, 1, 0, 0, 0, g); m('sph', [r * .58, 6, 5], '#1d1d2b', x + r * .55, y + r * .05, z * s, 1, 1, 1, 0, 0, 0, g); m('sph', [r * .2, 4, 3], '#ffffff', x + r * .95, y + r * .3, z * s - r * .1 * s, 1, 1, 1, 0, 0, 0, g); } }
  // ---------- Brote (personaje original): cuerpo de gota, hoja-brote en la cabeza, ojos grandes ----------
  const HATM = {
    lana:(g, c) => { m('hemi', [.2, 10], c, 0, 0, 0, 1, .8, 1, 0, 0, 0, g); m('sph', [.06], '#fafafa', 0, .17, 0, 1, 1, 1, 0, 0, 0, g); },
    seta:(g, c) => { m('hemi', [.3, 10], c, 0, .02, 0, 1, .55, 1, 0, 0, 0, g); [[.12, .08], [-.1, -.12], [.02, .18], [-.15, .1]].forEach(p => m('sph', [.035], '#fafafa', p[0], .12, p[1], 1, .4, 1, 0, 0, 0, g)); },
    flor:(g, c) => { for (let i = 0; i < 5; i++) { const t = i / 5 * Math.PI * 2; m('sph', [.07], c, Math.cos(t) * .08, .05, Math.sin(t) * .08, 1, .35, 1, 0, 0, 0, g); } m('sph', [.04], '#ffeb3b', 0, .07, 0, 1, 1, 1, 0, 0, 0, g); },
    casco:(g, c) => { m('hemi', [.21, 10], '#a1887f', 0, -.02, 0, 1, .8, 1, 0, 0, 0, g); m('cyl', [.22, .22, .03, 10], c, 0, -.02, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.02, .02, .08, 4], '#5d4037', 0, .17, 0, 1, 1, 1, 0, 0, 0, g); },
    corona:(g, c) => { m('cyl', [.15, .14, .07, 8], '#8d6e63', 0, .02, 0, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI * 2; m('cone', [.025, .12, 4], '#6d4c41', Math.cos(t) * .14, .1, Math.sin(t) * .14, 1, 1, 1, 0, 0, 0, g); m('sph', [.025], c, Math.cos(t) * .14, .16, Math.sin(t) * .14, 1, 1, 1, 0, 0, 0, g); } },
    copa:(g, c) => { m('cyl', [.22, .22, .02, 10], '#212121', 0, 0, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.13, .14, .22, 10], '#212121', 0, .12, 0, 1, 1, 1, 0, 0, 0, g); m('cyl', [.142, .142, .04, 10], c, 0, .04, 0, 1, 1, 1, 0, 0, 0, g); },
    cuernos:(g, c) => { for (const s of [-1, 1]) m('cone', [.04, .25, 5], c, 0, .1, s * .1, 1, 1, 1, s * .4, 0, -.2, g); },
    gafas:(g, c) => { for (const s of [-1, 1]) m('tor', [.055, .015, 4, 10], c, .2, -.12, s * .08, 1, 1, 1, 0, 1.57, 0, g); m('box', [.02, .02, .3], '#5d4037', .17, -.1, 0, 1, 1, 1, 0, 0, 0, g); },
    orejas:(g, c) => { for (const s of [-1, 1]) { m('sph', [.09], '#bdbdbd', -.02, .08, s * .15, .4, 1, 1, 0, 0, 0, g); m('sph', [.055], c, .01, .08, s * .15, .3, 1, 1, 0, 0, 0, g); } },
    pirata:(g, c) => { m('hemi', [.205, 10], c, 0, -.04, 0, 1, .7, 1, 0, 0, -.2, g); for (let i = 0; i < 4; i++) m('sph', [.025], '#fafafa', .1 - i * .06, .08, .1, 1, 1, 1, 0, 0, 0, g); m('cone', [.05, .15, 4], c, -.2, -.03, .06, 1, 1, 1, 0, 0, 1.4, g); },
    hongo2:(g, c) => { m('hemi', [.27, 10], '#42a5f5', 0, .02, 0, 1, .6, 1, 0, 0, 0, g); [[.1, .1], [-.12, -.05], [0, -.15]].forEach(p => m('sph', [.035], '#fafafa', p[0], .13, p[1], 1, .4, 1, 0, 0, 0, g)); },
    pluma:(g, c) => { m('cyl', [.18, .2, .06, 10], c, 0, 0, 0, 1, 1, 1, 0, 0, 0, g); m('sph', [.08], '#29b6f6', -.12, .2, .05, .4, 2.2, .3, 0, 0, .5, g); },
    campana:(g, c) => { m('cyl', [.2, .2, .05, 10], c, 0, 0, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [.07, .1, 8], '#ffca28', 0, .1, .16, 1, 1, 1, 0, 0, 0, g); m('sph', [.025], '#ffb300', 0, .05, .16, 1, 1, 1, 0, 0, 0, g); },
    hojas:(g, c) => { for (let i = 0; i < 7; i++) { const t = i / 7 * Math.PI * 2; m('sph', [.08], i % 2 ? '#7cb342' : '#9ccc65', Math.cos(t) * .16, .02, Math.sin(t) * .16, 1.4, .3, .7, 0, -t, .3, g); } },
    vikingo:(g, c) => { m('hemi', [.21, 10], '#90a4ae', 0, -.02, 0, 1, .85, 1, 0, 0, 0, g); m('cyl', [.215, .215, .04, 10], c, 0, -.02, 0, 1, 1, 1, 0, 0, 0, g); for (const s of [-1, 1]) m('cone', [.045, .22, 5], '#fff8e1', 0, .12, s * .2, 1, 1, 1, s * 1.1, 0, 0, g); },
    chef:(g, c) => { m('cyl', [.16, .17, .14, 10], '#fafafa', 0, .03, 0, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 5; i++) { const t = i / 5 * Math.PI * 2; m('sph', [.1], '#ffffff', Math.cos(t) * .09, .17, Math.sin(t) * .09, 1, 1, 1, 0, 0, 0, g); } m('cyl', [.172, .172, .03, 10], c, 0, -.02, 0, 1, 1, 1, 0, 0, 0, g); },
    mago:(g, c) => { m('cyl', [.26, .26, .025, 12], c, 0, -.02, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [.17, .45, 8], c, -.03, .22, 0, 1, 1, 1, 0, 0, .15, g); for (let i = 0; i < 3; i++) m('oct', [.03], '#ffeb3b', .1 - i * .05, .08 + i * .12, .1 - i * .04, 1, 1, .5, 0, 0, 0, g); },
    bufanda:(g, c) => { m('tor', [.2, .055, 6, 12], c, 0, -.38, 0, 1, 1, 1, 1.57, 0, 0, g); m('box', [.08, .22, .06], c, .12, -.5, .14, 1, 1, 1, 0, 0, .2, g); m('box', [.08, .02, .062], '#fafafa', .12, -.46, .14, 1, 1, 1, 0, 0, .2, g); },
    diadema:(g, c) => { m('tor', [.19, .018, 4, 14, Math.PI], '#ffd54f', 0, .02, 0, 1, 1, 1, 0, 1.57, 0, g); m('oct', [.055], c, .13, .1, 0, 1, 1.3, .6, 0, 0, 0, g); },
    girasolh:(g, c) => { for (let i = 0; i < 10; i++) { const t = i / 10 * Math.PI * 2; m('sph', [.07], '#fdd835', Math.cos(t) * .15, .06, Math.sin(t) * .15, 1.3, .25, .7, 0, -t, 0, g); } m('cyl', [.1, .1, .05, 10], '#5d4037', 0, .08, 0, 1, 1, 1, 0, 0, 0, g); },
    estrella:(g, c) => { for (const s of [-1, 1]) { m('cyl', [.008, .008, .22, 3], '#424242', 0, .1, s * .07, 1, 1, 1, s * .3, 0, 0, g); m('oct', [.05], c, 0, .21, s * .1, 1, 1, .5, 0, 0, 0, g); } },
  };
  function brote(look, kid) {
    const key = ['b', look.skin, look.hat, look.hatC, look.cape, look.face, kid ? 1 : 0].join(':');
    return make(key, g => {
      const sk = look.skin, body = M3s(sk, -12);
      for (const s of [-1, 1]) { m('cyl', [.04, .05, .14, 6], body, 0, .07, s * .09, 1, 1, 1, 0, 0, 0, g); m('sph', [.065, 6, 4], '#5d4037', .03, .02, s * .09, 1.3, .6, 1, 0, 0, 0, g); }
      m('sph', [.2, 10, 8], sk, 0, .3, 0, .95, 1.05, .95, 0, 0, 0, g);
      m('sph', [.19, 10, 8], look.cape, -.01, .25, 0, .98, .75, .98, 0, 0, 0, g); // ropa
      for (const s of [-1, 1]) m('cyl', [.03, .035, .18, 5], sk, .02, .3, s * .21, 1, 1, 1, s * .5, 0, 0, g);
      // cara
      eyes(g, .15, .37, .07, .05);
      if (look.face === 'serio') for (const s of [-1, 1]) m('box', [.01, .015, .06], '#3e2723', .19, .43, s * .07, 1, 1, 1, 0, 0, 0, g);
      if (look.face === 'guino') m('box', [.012, .012, .07], '#1d1d2b', .2, .38, .07, 1, 1, 1, 0, 0, 0, g);
      if (look.face === 'dormilon') for (const s of [-1, 1]) m('box', [.012, .03, .1], sk, .2, .4, s * .07, 1, 1, 1, 0, 0, 0, g);
      if (look.face === 'sorpresa') m('sph', [.03], '#3e2723', .19, .29, 0, 1, 1, 1, 0, 0, 0, g); else m('tor', [.035, .01, 3, 8, Math.PI], '#3e2723', .19, .3, 0, 1, 1, 1, 0, 1.57, Math.PI, g);
      for (const s of [-1, 1]) m('sph', [.025], '#ff8a80', .17, .32, s * .12, 1, .6, 1, 0, 0, 0, g);
      // brote en la cabeza (rasgo único de la especie)
      m('cyl', [.012, .016, .12, 4], '#558b2f', -.02, .55, 0, 1, 1, 1, 0, 0, .2, g);
      m('sph', [.07, 6, 4], '#7cb342', -.06, .63, .04, 1.4, .25, .8, .4, 0, .3, g); m('sph', [.06, 6, 4], '#9ccc65', .02, .62, -.04, 1.3, .25, .8, -.4, 0, -.3, g);
      if (look.hat && HATM[look.hat]) { const h = grp(g, 0, .48, 0); HATM[look.hat](h, look.hatC); }
      if (kid) g.scale.setScalar(.6);
      return { h:kid ? .42 : .7 };
    });
  }
  function M3s(hex, amt) { const c = new T.Color(hex); c.offsetHSL(0, 0, amt / 100); return '#' + c.getHexString(); }
  // herramientas en la mano
  const TOOLM = {
    palo:g => m('cyl', [.012, .015, .3, 4], '#8d6e63', 0, .1, 0, 1, 1, 1, 0, 0, 0, g),
    honda:g => { m('cyl', [.012, .012, .16, 4], '#6d4c41', 0, .05, 0, 1, 1, 1, 0, 0, 0, g); m('tor', [.05, .01, 3, 8, Math.PI], '#6d4c41', 0, .15, 0, 1, 1, 1, 0, 0, 0, g); },
    espina:g => { m('cyl', [.01, .012, .42, 4], '#a1887f', 0, .15, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [.03, .1, 4], '#cfd8dc', 0, .4, 0, 1, 1, 1, 0, 0, 0, g); },
    bellota:g => { m('cyl', [.012, .012, .25, 4], '#6d4c41', 0, .08, 0, 1, 1, 1, 0, 0, 0, g); m('sph', [.07], '#a1683a', 0, .24, 0, 1, 1.1, 1, 0, 0, 0, g); m('hemi', [.075], '#5d4037', 0, .27, 0, 1, .6, 1, 0, 0, 0, g); },
    arco:g => { m('tor', [.16, .012, 3, 10, Math.PI], '#8d6e63', 0, .1, 0, 1, 1, 1, 0, 1.57, 1.57, g); m('cyl', [.003, .003, .32, 3], '#eeeeee', 0, .1, 0, 1, 1, 1, 0, 0, 0, g); },
    pinza:g => { m('cyl', [.015, .015, .2, 4], '#e53935', 0, .06, 0, 1, 1, 1, 0, 0, 0, g); for (const s of [-1, 1]) m('cone', [.03, .15, 4], '#e53935', 0, .22, s * .03, 1, 1, 1, s * .3, 0, 0, g); },
    luciernaga:g => { m('cyl', [.012, .012, .4, 4], '#5d4037', 0, .12, 0, 1, 1, 1, 0, 0, 0, g); glow('sph', [.05, 6, 5], '#ffee58', 0, .35, 0, 1, g); },
    aguijon:g => { m('cyl', [.012, .012, .15, 4], '#212121', 0, .05, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [.03, .35, 5], '#fdd835', 0, .3, 0, 1, 1, 1, 0, 0, 0, g); },
    ambar:g => { m('cyl', [.012, .012, .38, 4], '#6d4c41', 0, .12, 0, 1, 1, 1, 0, 0, 0, g); glow('oct', [.07], '#ffb300', 0, .36, 0, 1, g); },
    raiz:g => { for (let i = 0; i < 5; i++) m('cyl', [.012 - i * .001, .014 - i * .001, .1, 4], '#558b2f', Math.sin(i) * .03, .05 + i * .09, 0, 1, 1, 1, 0, 0, Math.sin(i * 2) * .4, g); },
  };
  const tool = k => TOOLM[k] ? make('t:' + k, g => TOOLM[k](g)) : null;
  // ---------- enemigos originales ----------
  const FOEM = {
    termita:g => { for (let i = 0; i < 3; i++) m('sph', [.07 + (i === 0 ? .02 : 0)], '#d7ccc8', .12 - i * .11, .1, 0, 1, .8, 1, 0, 0, 0, g); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) m('cyl', [.006, .006, .12, 3], '#8d6e63', .05 - i * .07, .05, s * .07, 1, 1, 1, s * .9, 0, 0, g); m('cone', [.02, .08, 3], '#5d4037', .22, .1, s * .03, 1, 1, 1, 0, 0, -1.8, g); } eyes(g, .16, .14, .04, .022); },
    polilla:g => { m('cyl', [.04, .03, .25, 6], '#827717', 0, .45, 0, 1, 1, 1, 0, 0, 1.57, g); for (const s of [-1, 1]) { m('sph', [.22], '#9e9d24', 0, .5, s * .2, 1, .1, 1, s * .5, 0, 0, g); m('sph', [.06], '#33691e', 0, .52, s * .25, 1, .12, 1, s * .5, 0, 0, g); } eyes(g, .13, .48, .03, .03); return { fly:1 }; },
    moho:g => { for (let i = 0; i < 6; i++) m('ico', [.12 + (i % 3) * .04, 0], i % 2 ? '#c0ca33' : '#9e9d24', Math.cos(i) * .15, .1 + (i % 3) * .05, Math.sin(i * 1.7) * .15, 1, .7, 1, 0, 0, 0, g); for (let i = 0; i < 4; i++) glow('sph', [.03, 4, 3], '#eeff41', Math.cos(i * 1.6) * .2, .25, Math.sin(i * 1.6) * .2, 1, g); eyes(g, .2, .2, .06, .035); },
    topo:g => { m('sph', [.25, 9, 7], '#5d4037', 0, .25, 0, 1.3, .9, 1, 0, 0, 0, g); m('sph', [.08], '#f48fb1', .33, .22, 0, 1.3, 1, 1, 0, 0, 0, g); for (const s of [-1, 1]) m('box', [.12, .04, .14], '#f8bbd0', .2, .1, s * .2, 1, 1, 1, 0, s * .3, 0, g); m('tor', [.06, .015, 3, 8], '#ffd54f', .22, .3, .1, 1, 1, 1, 0, 0, 0, g); },
    escarabajo:g => { m('hemi', [.25, 10], '#37474f', 0, .12, 0, 1.2, .9, 1, 0, 0, 0, g); m('box', [.5, .02, .02], '#263238', 0, .3, 0, 1, 1, 1, 0, 0, 0, g); m('sph', [.11], '#263238', .3, .18, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [.04, .2, 4], '#90a4ae', .4, .3, 0, 1, 1, 1, 0, 0, -.6, g); eyes(g, .38, .2, .06, .03); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) m('cyl', [.012, .012, .2, 3], '#263238', .12 - i * .12, .08, s * .25, 1, 1, 1, s * .8, 0, 0, g); m('box', [.02, .1, .14], '#e53935', -.1, .38, 0, 1, 1, 1, 0, 0, 0, g); },
    avispa:g => { for (let i = 0; i < 3; i++) m('sph', [.08 + i * .015], i % 2 ? '#212121' : '#fbc02d', .1 - i * .12, .5, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [.03, .12, 4], '#212121', -.26, .48, 0, 1, 1, 1, 0, 0, 1.57, g); for (const s of [-1, 1]) m('sph', [.14], '#e1f5fe', 0, .62, s * .12, 1, .08, .6, s * .6, 0, 0, g); eyes(g, .16, .52, .04, .03); m('box', [.04, .02, .14], '#e53935', .14, .58, 0, 1, 1, 1, 0, 0, 0, g); return { fly:1 }; },
    guardian:g => { m('ico', [.45, 0], '#5d4037', 0, .5, 0, 1.1, 1, 1, 0, 0, 0, g); m('ico', [.3, 0], '#4e342e', .15, 1.05, 0, 1, 1, 1, 0, 0, 0, g); for (const s of [-1, 1]) { m('cone', [.08, .4, 5], '#8d6e63', .1, 1.35, s * .2, 1, 1, 1, s * .4, 0, -.2, g); glow('sph', [.06, 6, 5], '#ffca28', .38, 1.1, s * .1, 1, g); m('ico', [.18, 0], '#6d4c41', .1, .45, s * .45, 1, 1.6, 1, 0, 0, 0, g); m('cyl', [.12, .14, .35, 6], '#4e342e', 0, .15, s * .22, 1, 1, 1, 0, 0, 0, g); } },
    arana:g => { m('sph', [.16, 8, 6], '#4a148c', -.08, .22, 0, 1.2, .9, 1, 0, 0, 0, g); m('sph', [.1, 8, 6], '#6a1b9a', .14, .2, 0, 1, 1, 1, 0, 0, 0, g); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { m('cyl', [.012, .012, .26, 3], '#311b92', .12 - i * .08, .2, s * .14, 1, 1, 1, s * 1.1, 0, (i - 1.5) * .3, g); m('cyl', [.01, .01, .22, 3], '#311b92', .12 - i * .08 - (i - 1.5) * .04, .06, s * .3, 1, 1, 1, s * -.4, 0, 0, g); } for (let i = 0; i < 4; i++) glow('sph', [.018, 4, 3], '#ff1744', .22, .24 + (i % 2) * .04, (i < 2 ? -1 : 1) * (.03 + (i % 2) * .02), 1, g); },
    ciempies:g => { for (let i = 0; i < 7; i++) { m('sph', [.08, 7, 5], i % 2 ? '#bf360c' : '#e64a19', .3 - i * .1, .09 + Math.sin(i) * .02, Math.sin(i * .9) * .05, 1, .8, 1, 0, 0, 0, g); for (const s of [-1, 1]) m('cyl', [.008, .008, .1, 3], '#3e2723', .3 - i * .1, .04, s * .09 + Math.sin(i * .9) * .05, 1, 1, 1, s * 1, 0, 0, g); } for (const s of [-1, 1]) m('cyl', [.006, .006, .14, 3], '#3e2723', .4, .16, s * .04, 1, 1, 1, s * .5, 0, -1, g); eyes(g, .37, .12, .035, .022); },
    cuervo:g => { m('sph', [.18, 8, 6], '#212121', 0, .5, 0, 1.3, .9, .9, 0, 0, 0, g); m('sph', [.12, 8, 6], '#263238', .22, .62, 0, 1, 1, 1, 0, 0, 0, g); m('cone', [.04, .16, 4], '#ffb300', .38, .6, 0, 1, 1, 1, 0, 0, -1.57, g); for (const s of [-1, 1]) m('sph', [.2, 6, 4], '#37474f', -.02, .56, s * .2, 1.2, .12, .8, s * .5, 0, 0, g); m('cone', [.1, .25, 4], '#212121', -.3, .5, 0, 1, 1, 1, 0, 0, 1.8, g); eyes(g, .28, .66, .05, .025); return { fly:1 }; },
    babosa:g => { m('sph', [.18, 9, 6], '#9ccc65', 0, .1, 0, 1.8, .6, .9, 0, 0, 0, g); m('sph', [.12, 8, 6], '#aed581', .26, .16, 0, 1, 1, 1, 0, 0, 0, g); for (const s of [-1, 1]) { m('cyl', [.012, .012, .14, 3], '#7cb342', .32, .28, s * .04, 1, 1, 1, s * .3, 0, -.3, g); glow('sph', [.025, 4, 3], '#f1f8e9', .35, .35, s * .055, 1, g); } for (let i = 0; i < 4; i++) glow('sph', [.03, 4, 3], '#ccff90', -.25 - i * .08, .02, Math.sin(i) * .05, 1, g); },
    hormiga:g => { for (let i = 0; i < 3; i++) m('sph', [.07 + (i === 2 ? .03 : 0), 7, 5], '#b71c1c', .14 - i * .13, .14, 0, 1, .85, 1, 0, 0, 0, g); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) m('cyl', [.007, .007, .14, 3], '#3e2723', .06 - i * .05, .07, s * .07, 1, 1, 1, s * .9, 0, (i - 1) * .3, g); m('cone', [.015, .08, 3], '#3e2723', .23, .12, s * .03, 1, 1, 1, 0, 0, -1.8, g); m('cyl', [.005, .005, .14, 3], '#3e2723', .18, .25, s * .03, 1, 1, 1, s * .3, 0, -.6, g); } eyes(g, .18, .17, .035, .02); },
    mantis:g => { m('cyl', [.05, .04, .5, 6], '#689f38', 0, .4, 0, 1, 1, 1, 0, 0, .6, g); m('sph', [.1, 8, 6], '#7cb342', -.18, .2, 0, 1.6, .7, .8, 0, 0, 0, g); m('cone', [.1, .14, 3], '#8bc34a', .2, .72, 0, 1, 1, 1, 0, 0, -1.57, g); for (const s of [-1, 1]) { m('cyl', [.02, .015, .25, 4], '#558b2f', .2, .5, s * .08, 1, 1, 1, 0, 0, -.6, g); m('cone', [.025, .2, 4], '#33691e', .3, .38, s * .08, 1, 1, 1, 0, 0, 2.6, g); for (let i = 0; i < 2; i++) m('cyl', [.008, .008, .25, 3], '#33691e', -.1 - i * .15, .12, s * .12, 1, 1, 1, s * .9, 0, 0, g); glow('sph', [.03, 4, 3], '#ffee58', .24, .75, s * .05, 1, g); } },
    sombra:g => { m('cone', [.4, 1.1, 8], '#311b92', 0, .55, 0, 1, 1, 1, 0, 0, 0, g); m('sph', [.25, 10, 8], '#1a0f5e', 0, 1.1, 0, 1, 1, 1, 0, 0, 0, g); for (const s of [-1, 1]) glow('sph', [.05, 6, 5], '#ff1744', .2, 1.15, s * .09, 1, g); for (let i = 0; i < 5; i++) m('cone', [.05, .25, 4], '#4527a0', -.05, 1.25, -.2 + i * .1, 1, 1, 1, 0, 0, .3, g); },
  };
  const foe = k => make('f:' + k, g => FOEM[k](g) || {});
  // ---------- mobiliario de salas (por casilla, 3 de ancho × 2.6 de alto) ----------
  const FURN = {
    puerta:(g, lv) => { m('cyl', [1.05, 1.05, .25, 16], '#6d4c41', .35, 1.15, -1.2, 1, 1, 1, 0, 0, 1.57, g); m('cyl', [.85, .85, .28, 16], lv >= 2 ? '#78909c' : '#8d6e63', .37, 1.15, -1.2, 1, 1, 1, 0, 0, 1.57, g); for (let i = 0; i < 4; i++) m('box', [.3, .08, 1.5], lv >= 3 ? '#ffd54f' : '#5d4037', .5, .5 + i * .45, -1.2, 1, 1, 1, 0, 0, 0, g); m('sph', [.08], '#ffd54f', .55, 1.15, -.7, 1, 1, 1, 0, 0, 0, g); m('box', [.4, .7, .3], '#a1887f', 3.8, .35, -2.4, 1, 1, 1, 0, 0, 0, g); m('box', [.35, .04, .28], '#ffd54f', 3.8, .72, -2.4, 1, 1, 1, 0, 0, 0, g); },
    raiz:g => { for (let i = 0; i < 5; i++) m('cyl', [.12, .15, .6, 6], '#795548', 1.5 + Math.sin(i) * .15, .3 + i * .5, -1.5, 1, 1, 1, 0, 0, Math.sin(i * 1.3) * .2, g); m('box', [1.2, .08, 1.2], '#a1887f', 1.5, 1.3, -1.2, 1, 1, 1, 0, 0, 0, g); for (const z of [-.7, -2.1]) m('cyl', [.03, .03, 2.4, 4], '#5d4037', .9, 1.2, z, 1, 1, 1, 0, 0, 0, g); },
    generador:(g, lv) => { m('cyl', [.45, .5, 1.4, 10], '#5d4037', 1.5, .7, -2, 1, 1, 1, 0, 0, 0, g); glow('cyl', [.38, .38, 1.1, 10], '#ffd54f', 1.5, .8, -2, 1, g).material = new T.MeshBasicMaterial({ color:'#fff59d', transparent:true, opacity:.75 }); m('cyl', [.5, .5, .1, 10], '#8d6e63', 1.5, 1.45, -2, 1, 1, 1, 0, 0, 0, g); for (const x of [.5, 2.5]) { m('cyl', [.05, .05, 1.2, 5], '#795548', x, .6, -2.4, 1, 1, 1, 0, 0, 0, g); glow('sph', [.09, 6, 5], '#ffee58', x, 1.25, -2.4, 1, g); } m('box', [.6, .5, .4], '#6d4c41', .6, .25, -1, 1, 1, 1, 0, 0, 0, g); if (lv >= 2) for (let i = 0; i < 4; i++) glow('sph', [.05, 4, 3], '#ffeb3b', .6 + i * .6, 2.2, -2.6, 1, g); },
    panal:(g, lv) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) m('cyl', [.22, .22, .3, 6], (r + c) % 3 ? '#ffb300' : '#ffa000', .6 + c * .45 + (r % 2) * .22, .4 + r * .38, -2.45, 1, 1, 1, 1.57, 0, 0, g); m('box', [.9, .4, .6], '#8d6e63', 2.2, .2, -1, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 3; i++) m('cyl', [.1, .09, .16, 8], '#ffca28', 1.95 + i * .25, .48, -1, 1, 1, 1, 0, 0, 0, g); },
    savia:(g, lv) => { m('cyl', [.55, .6, .6, 12], '#78909c', 1.5, .3, -1.8, 1, 1, 1, 0, 0, 0, g); glow('cyl', [.48, .48, .05, 12], '#4fc3f7', 1.5, .6, -1.8, 1, g); for (const x of [.4, 2.6]) m('cyl', [.07, .07, 2.4, 6], '#607d8b', x, 1.2, -2.6, 1, 1, 1, 0, 0, 0, g); m('cyl', [.06, .06, 2.2, 6], '#607d8b', 1.5, 2.2, -2.6, 1, 1, 1, 0, 0, 1.57, g); m('box', [.5, .6, .5], '#4fc3f7', 2.6, .3, -1, 1, 1, 1, 0, 0, 0, g); },
    nido:(g, lv) => { for (const x of [.7, 2.3]) { m('cyl', [.5, .45, .25, 10], '#8d6e63', x, .2, -1.8, 1, 1, 1, 0, 0, 0, g); m('cyl', [.42, .42, .1, 10], '#aed581', x, .33, -1.8, 1, 1, 1, 0, 0, 0, g); m('sph', [.14], '#fff9c4', x - .25, .4, -1.8, 1, .5, 1.4, 0, 0, 0, g); } m('box', [.4, .5, .35], '#a1887f', 1.5, .25, -2.5, 1, 1, 1, 0, 0, 0, g); glow('sph', [.08, 6, 5], '#ffcc80', 1.5, .6, -2.5, 1, g); for (let i = 0; i < 3; i++) m('sph', [.18, 6, 4], '#7cb342', .3 + i * 1.2, 2.4, -2.7, 1.5, .4, 1, 0, 0, 0, g); },
    almacen:g => { for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) m('box', [.55, .45, .5], (i + j) % 2 ? '#a1887f' : '#8d6e63', .5 + i * .7, .23 + j * .46, -2.3, 1, 1, 1, 0, (i - 1) * .1, 0, g); m('cyl', [.25, .25, .5, 8], '#6d4c41', 2.5, .25, -1.2, 1, 1, 1, 0, 0, 0, g); },
    enfermeria:g => { m('box', [1.3, .35, .6], '#fafafa', 1, .45, -2, 1, 1, 1, 0, 0, 0, g); m('box', [1.3, .08, .62], '#ef9a9a', 1, .64, -2, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 4; i++) m('cyl', [.06, .06, .18, 6], ['#ef5350', '#66bb6a', '#42a5f5', '#ffca28'][i], 2.1 + (i % 2) * .2, 1 + Math.floor(i / 2) * .25, -2.5, 1, 1, 1, 0, 0, 0, g); m('box', [.6, .04, .3], '#8d6e63', 2.2, .9, -2.5, 1, 1, 1, 0, 0, 0, g); m('box', [.1, .5, .1], '#ef5350', 2.5, 1.9, -2.7, 1, 1, 1, 0, 0, 0, g); m('box', [.5, .1, .1], '#ef5350', 2.5, 1.9, -2.7, 1, 1, 1, 0, 0, 0, g); },
    destileria:g => { for (let i = 0; i < 3; i++) { m('sph', [.28, 10, 8], '#b39ddb', .7 + i * .8, .4, -2, 1, 1, 1, 0, 0, 0, g); glow('sph', [.2, 8, 6], '#7c4dff', .7 + i * .8, .4, -2, 1, g).material = new T.MeshBasicMaterial({ color:'#b388ff', transparent:true, opacity:.6 }); m('cyl', [.04, .04, .5, 5], '#9e9e9e', .7 + i * .8, .85, -2, 1, 1, 1, 0, 0, 0, g); } m('cyl', [.03, .03, 1.8, 5], '#9e9e9e', 1.5, 1.1, -2, 1, 1, 1, 0, 0, 1.57, g); },
    vigia:g => { m('box', [.3, 1.6, .3], '#78909c', .6, .8, -2.3, 1, 1, 1, 0, 0, 0, g); m('box', [.8, .1, .8], '#607d8b', .6, 1.65, -2.3, 1, 1, 1, 0, 0, 0, g); glow('sph', [.1, 6, 5], '#ff5252', .6, 1.8, -2.3, 1, g); for (let i = 0; i < 3; i++) m('cyl', [.02, .02, .7, 4], '#8d6e63', 1.6 + i * .35, .35, -2.5, 1, 1, 1, 0, 0, .2, g); m('box', [.7, .5, .1], '#a1887f', 2.3, 1.3, -2.85, 1, 1, 1, 0, 0, 0, g); },
    faro:g => { m('cyl', [.3, .4, .9, 8], '#8d6e63', 1.5, .45, -2, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 9; i++) glow('sph', [.06, 4, 3], '#fff176', 1.2 + Math.cos(i * 1.7) * .5, 1.3 + Math.sin(i * 2.3) * .4, -2 + Math.sin(i) * .4, 1, g); m('cyl', [.35, .3, .1, 8], '#ffb300', 1.5, .95, -2, 1, 1, 1, 0, 0, 0, g); },
    taller:g => { m('box', [1.4, .5, .6], '#795548', 1.4, .25, -2, 1, 1, 1, 0, 0, 0, g); m('cyl', [.25, .3, .35, 8], '#455a64', 1.1, .65, -2, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 4; i++) m('cyl', [.015, .015, .4, 4], '#9e9e9e', .5 + i * .3, 1.5, -2.8, 1, 1, 1, 0, 0, .3 * (i % 2 ? 1 : -1), g); glow('sph', [.12, 6, 5], '#ff6d00', 2.4, .3, -2.2, 1, g); },
    costurero:g => { m('box', [1, .5, .5], '#f8bbd0', 1, .25, -2, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 4; i++) m('cyl', [.1, .1, .14, 8], PALETTE_C[i], .7 + i * .22, .6, -2, 1, 1, 1, 0, 0, 0, g); m('cyl', [.05, .05, 1.4, 4], '#8d6e63', 2.4, .7, -2.3, 1, 1, 1, 0, 0, 0, g); m('cone', [.35, .9, 8], '#ce93d8', 2.4, .9, -2.3, 1, 1, 1, Math.PI, 0, 0, g); },
    rocodromo:g => { m('box', [2.6, 2.2, .1], '#a1887f', 1.5, 1.2, -2.85, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 12; i++) m('dod', [.07], PALETTE_C[i % 4], .4 + (i * .23) % 2.3, .4 + (i * .41) % 1.8, -2.75, 1, 1, 1, 0, 0, 0, g); m('box', [1, .15, .7], '#1e88e5', 1.5, .07, -1.6, 1, 1, 1, 0, 0, 0, g); },
    mirador:g => { m('cyl', [.05, .05, .8, 4], '#5d4037', 1.5, .4, -2, 1, 1, 1, 0, 0, 0, g); m('cyl', [.08, .11, .6, 8], '#ffb300', 1.6, .95, -2, 1, 1, 1, 0, 0, -.8, g); for (let i = 0; i < 6; i++) glow('oct', [.05], '#fff59d', .4 + i * .45, 2.1 + Math.sin(i) * .15, -2.85, 1, g); m('box', [2.6, 1.2, .05], '#1a237e', 1.5, 1.8, -2.9, 1, 1, 1, 0, 0, 0, g); },
    teatro:g => { m('box', [2.6, .25, 1.2], '#8d6e63', 1.5, .12, -2.2, 1, 1, 1, 0, 0, 0, g); for (const x of [.2, 2.8]) m('box', [.3, 2.2, .1], '#c62828', x, 1.2, -2.3, 1, 1, 1, 0, 0, 0, g); m('box', [2.8, .35, .1], '#c62828', 1.5, 2.2, -2.3, 1, 1, 1, 0, 0, 0, g); glow('cone', [.25, .3, 6], '#fff9c4', 1.5, 2.1, -1.8, 1, g); },
    biblioteca:g => { for (let r = 0; r < 3; r++) { m('box', [2.4, .05, .4], '#6d4c41', 1.5, .5 + r * .6, -2.6, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 10; i++) m('box', [.14, .4, .3], PALETTE_C[(i + r) % 4], .4 + i * .23, .73 + r * .6, -2.6, 1, 1, .9 + (i % 3) * .1, 0, 0, (i % 4 === 0) * .2, g); } m('box', [.6, .4, .5], '#8d6e63', 1.5, .2, -1.2, 1, 1, 1, 0, 0, 0, g); },
    pista:g => { for (let i = 0; i < 3; i++) m('box', [.5, .3 + i * .25, .5], '#66bb6a', .6 + i * .9, (.3 + i * .25) / 2, -2, 1, 1, 1, 0, 0, 0, g); m('tor', [.35, .04, 4, 14], '#ffca28', 2.4, 1.5, -2.3, 1, 1, 1, 0, 0, 0, g); },
    ludoteca:g => { m('box', [1, .5, .8], '#8d6e63', 1.4, .25, -2, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 3; i++) m('box', [.2, .2, .2], '#fafafa', 1.1 + i * .3, .6, -2, 1, 1, 1, i * .5, i, 0, g); m('cyl', [.4, .4, .05, 16], '#e53935', 2.5, 1.2, -2.85, 1, 1, 1, 1.57, 0, 0, g); m('tor', [.25, .03, 4, 12], '#ffca28', 2.5, 1.2, -2.8, 1, 1, 1, 0, 0, 0, g); },
    invernadero:g => { for (let i = 0; i < 4; i++) { m('box', [.5, .25, .4], '#6d4c41', .5 + i * .65, .12, -2.2, 1, 1, 1, 0, 0, 0, g); m('ico', [.22, 0], i % 2 ? '#26a69a' : '#66bb6a', .5 + i * .65, .45, -2.2, 1, 1, 1, 0, 0, 0, g); } glow('sph', [.25, 10, 8], '#e0f7fa', 1.5, 2, -2.5, 1, g); },
    forja:g => { m('box', [1, .9, .8], '#455a64', 1, .45, -2.1, 1, 1, 1, 0, 0, 0, g); glow('box', [.5, .3, .1], '#ff6d00', 1, .45, -1.68, 1, g); m('cyl', [.18, .25, 1.2, 6], '#37474f', 1, 1.5, -2.3, 1, 1, 1, 0, 0, 0, g); m('box', [.6, .2, .3], '#263238', 2.2, .55, -1.6, 1, 1, 1, 0, 0, 0, g); m('box', [.3, .35, .2], '#37474f', 2.2, .25, -1.6, 1, 1, 1, 0, 0, 0, g); for (let i = 0; i < 5; i++) glow('oct', [.08 + (i % 2) * .04], ['#80deea', '#b388ff', '#a7ffeb'][i % 3], .4 + i * .55, 2.1 + (i % 2) * .2, -2.8, 1, g); },
    termas:g => { m('cyl', [1.1, 1.2, .35, 14], '#5d4037', 1.5, .17, -1.7, 1, 1, 1, 0, 0, 0, g); glow('cyl', [.98, .98, .05, 14], '#ff8a65', 1.5, .34, -1.7, 1, g).material = new T.MeshBasicMaterial({ color:'#ffab91', transparent:true, opacity:.8 }); for (let i = 0; i < 6; i++) m('dod', [.14 + (i % 3) * .04], '#4e342e', 1.5 + Math.cos(i) * 1.15, .25, -1.7 + Math.sin(i) * 1.15 * .7, 1, .8, 1, 0, i, 0, g); for (let i = 0; i < 4; i++) glow('sph', [.08, 5, 4], '#fff3e0', 1.1 + i * .3, .7 + (i % 2) * .4, -1.7, 1, g); m('box', [.5, .4, .1], '#ff7043', 2.6, 1.4, -2.85, 1, 1, 1, 0, 0, 0, g); },
    santuario:g => { m('cyl', [.2, .3, 1.3, 8], '#ede7f6', 1.5, .65, -2.1, 1, 1, 1, 0, 0, 0, g); m('hemi', [.8, 12], '#7e57c2', 1.5, 1.25, -2.1, 1, .55, 1, 0, 0, 0, g); for (let i = 0; i < 6; i++) glow('sph', [.06, 5, 4], '#d1c4e9', 1.5 + Math.cos(i) * .6, 1.4, -2.1 + Math.sin(i) * .6, 1, g); },
  };
  const PALETTE_C = ['#e53935', '#1e88e5', '#43a047', '#fdd835'];
  function room(t, w, lv, wall) {
    return make(`r:${t}:${w}:${lv}:${wall}`, g => {
      const W = w * CW, D = CD, H = CH, trim = ['#5d4037', '#8d6e63', '#bcaaa4', '#ffd54f', '#80deea', '#e1bee7'][Math.min(5, lv)];
      m('box', [W, .18, D], '#4e342e', W / 2, .09, -D / 2, 1, 1, 1, 0, 0, 0, g); m('box', [W - .1, .04, D - .1], M3s(wall, -25), W / 2, .2, -D / 2, 1, 1, 1, 0, 0, 0, g);
      m('box', [W, .2, D], '#4e342e', W / 2, H - .1, -D / 2, 1, 1, 1, 0, 0, 0, g);
      m('box', [W, H, .1], wall, W / 2, H / 2, -D + .05, 1, 1, 1, 0, 0, 0, g);
      for (let x = .5; x < W; x += 1) m('box', [.06, H - .4, .05], M3s(wall, -8), x, H / 2, -D + .12, 1, 1, 1, 0, 0, 0, g);
      for (const x of [0, W]) m('box', [.12, H, D], '#4e342e', x, H / 2, -D / 2, 1, 1, 1, 0, 0, 0, g);
      m('box', [W, .08, .08], trim, W / 2, H - .22, -.05, 1, 1, 1, 0, 0, 0, g);
      for (let i = 0; i < w; i++) { glow('sph', [.08, 6, 5], '#fff3c4', i * CW + 1.5, H - .35, -1.5, 1, g); m('cyl', [.02, .02, .2, 3], '#3e2723', i * CW + 1.5, H - .2, -1.5, 1, 1, 1, 0, 0, 0, g); }
      const F = FURN[t]; if (F) for (let i = 0; i < Math.max(1, t === 'puerta' ? 1 : w); i++) { const sub = grp(g, i * CW, .2, 0); F(sub, lv); }
    });
  }
  function soil(cells, layerFn) {
    const tmp = new T.Group();
    for (const [r, c] of cells) { const L = layerFn(r), x = c * CW, y = -(r + 1) * CH; m('box', [CW, CH, CD + .4], (r + c) % 2 ? L.c : L.c2, x + CW / 2, y + CH / 2, -CD / 2 + .2, 1, 1, 1, 0, 0, 0, tmp);
      const s = (r * 31 + c * 17) % 7; if (s < 3) m('dod', [.25 + s * .08], M3s(L.c, -15), x + .6 + s * .5, y + .5 + s * .4, .45, 1, .7, .5, 0, s, 0, tmp);
      if (s === 4) m('cyl', [.05, .08, 1.6, 4], '#8d6e63', x + 1.5, y + 1.3, .42, 1, 1, 1, 0, 0, .8, tmp);
      if (L.glow && s === 5) m('oct', [.2], L.glow, x + 1.2, y + 1.2, .45, 1, 1.6, .5, 0, 0, .3, tmp); }
    return new T.Mesh(bakeGeo(tmp), VC);
  }
  function surface() {
    return make('surface', g => {
      m('box', [COLS * CW + 30, .5, 14], '#558b2f', COLS * CW / 2, .25, -4, 1, 1, 1, 0, 0, 0, g);
      // hongo gigante sobre la entrada
      m('cyl', [1.4, 1.9, 7, 12], '#efebe9', 3, 3.5, -3, 1, 1, 1, 0, 0, 0, g); m('hemi', [5, 16], '#d84315', 3, 6.8, -3, 1, .6, 1, 0, 0, 0, g);
      [[1.5, 8.6, -1], [4.6, 8.2, -.4], [3, 9.6, -3], [5.6, 7.4, -2.6], [.6, 7.6, -3.4]].forEach(p => m('sph', [.45], '#fff8e1', p[0], p[1], p[2], 1, .5, 1, 0, 0, 0, g));
      for (let i = 0; i < 10; i++) { const x = 8 + i * 2.2, h = 1.5 + (i * 37 % 10) / 3; m('cyl', [.15, .2, h, 6], '#6d4c41', x, h / 2, -5 - (i % 3), 1, 1, 1, 0, 0, 0, g); m('ico', [1.1, 0], i % 2 ? '#43a047' : '#2e7d32', x, h + .6, -5 - (i % 3), 1, 1, 1, 0, 0, 0, g); }
      for (let i = 0; i < 18; i++) m('cone', [.12, .5, 4], '#7cb342', -6 + i * 2.1, .7, -.5 - (i % 4) * .6, 1, 1, 1, 0, 0, 0, g);
      for (let i = 0; i < 6; i++) { const x = 9 + i * 3; m('cyl', [.06, .08, .5, 5], '#fff8e1', x, .7, -1.5, 1, 1, 1, 0, 0, 0, g); m('hemi', [.3, 8], ['#e53935', '#8e24aa', '#ffb300'][i % 3], x, .95, -1.5, 1, .6, 1, 0, 0, 0, g); }
    });
  }
  return { m, grp, make, bakeGeo, VC, brote, tool, foe, room, soil, surface, shade:M3s, HATM };
})();
