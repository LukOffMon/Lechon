'use strict';
/* Pikiverso Tycoon — estado, economía, misiones, logros, pase, bazar, huevos, migración, guardado */
const SAVE_KEY = 'pikiverso_save_v1';
let S = null;
const EV = {}; const on = (e, f) => (EV[e] = EV[e] || []).push(f); const emit = (e, a) => (EV[e] || []).forEach(f => f(a));
const now = () => Date.now();
const DAY = 864e5;

// ---------- formato de números ----------
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'UDc', 'DDc', 'TDc', 'QaDc', 'QiDc', 'SxDc', 'SpDc', 'OcDc', 'NoDc', 'Vg', 'UVg', 'DVg', 'TVg'];
function fmt(n) {
  if (!isFinite(n)) return '∞'; if (n < 0) return '-' + fmt(-n);
  if (n < 1000) return n < 10 && n % 1 ? (Math.floor(n * 10) / 10).toString() : Math.floor(n).toString();
  const e = Math.floor(Math.log10(n) / 3);
  if (e >= SUF.length) return n.toExponential(2).replace('+', '');
  const v = n / Math.pow(1000, e);
  return (v < 10 ? Math.floor(v * 100) / 100 : v < 100 ? Math.floor(v * 10) / 10 : Math.floor(v)) + SUF[e];
}
function fmtTime(s) {
  s = Math.max(0, Math.floor(s)); const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
  if (d) return d + 'd ' + h + 'h'; if (h) return h + 'h ' + m + 'm'; if (m) return m + 'm ' + (s % 60) + 's'; return s + 's';
}
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const seasonId = () => Math.floor((now() - Date.UTC(2026, 0, 1)) / (28 * DAY));
const seasonEnds = () => Date.UTC(2026, 0, 1) + (seasonId() + 1) * 28 * DAY;

// ---------- estado ----------
const newWorld = () => ({ hab:Array.from({ length:8 }, () => ({ l:0, k:0, t:0, v:'n', h:'' })), st:[0, 0, 0, 0, 0, 0], deco:{}, theme:'clasico', piki:0 });
function newState(start, name) {
  return {
    v:1, name:name || 'Parque Pikitini', created:now(), last:now(),
    piki:25, brillos:15, seeds:0, life:0, run:0,
    order:[start, ...WORLDS.map(w => w.k).filter(k => k !== start)], unlocked:[start], cur:start,
    worlds:{ [start]:newWorld() }, up:{}, xp:0, lvl:1,
    pass:{ s:seasonId(), xp:0, fc:{}, gc:{}, m:0 },
    mis:{ story:0, list:[], daily:{ d:'', list:[], bonus:0 }, streak:0, lastDaily:'', nid:1 },
    stats:{ earned:0, collect:0, pet:0, stall:0, keeper:0, deco:0, egg:0, upgrade:0, vip:0, levels:0, missions:0, play:0, migrations:0, rainbow:0, breed:0 },
    ach:{}, dex:{}, eggs:1,
    inv:{ deco:{}, hats:['🎀'], themes:['clasico'], music:['clasica'], titles:['Novato del Parque'] },
    eq:{ music:'clasica', title:'Novato del Parque' },
    set:{ view:'iso', sfx:1, mus:1, q:'auto', yaw:.65, zoom:1 },
    baz:{ d:'', stock:[], bought:[] }, boost:0, frenzy:0, tut:0,
    pets:{}, pet:'', staff:[], sid:1, exps:[], pity:{ g:0, r:0 }, pets2:0, treats:0, treatsBought:0, nest:{ slots:1, eggs:[] }, hyb:{}, spin:0, spins:0, login:{ d:'', n:0 },
  };
}
function normalize(d) {
  const base = newState(d.order ? d.order[0] : 'selva', d.name);
  const merge = (a, b) => { for (const k in a) { if (b[k] === undefined) b[k] = a[k]; else if (a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) && typeof b[k] === 'object') merge(a[k], b[k]); } return b; };
  merge(base, d);
  WORLDS.forEach(w => { if (!d.order.includes(w.k)) d.order.push(w.k); });
  d.unlocked.forEach(k => { if (!d.worlds[k]) d.worlds[k] = newWorld(); merge(newWorld(), d.worlds[k]); });
  if (!d.unlocked.includes(d.cur)) d.cur = d.unlocked[0];
  // v2: mapa 20x20 — devolver al inventario la decoración que quedó fuera del pasto
  d.unlocked.forEach(k => { const D = d.worlds[k].deco; for (const t in D) { const [x, y] = t.split(',').map(Number); if (!(x >= 0 && y >= 0 && x < N && y < N && MAP[y][x] === 'G')) { d.inv.deco[D[t]] = (d.inv.deco[D[t]] || 0) + 1; delete D[t]; } } });
  // v3: personal con nombre para los cuidadores antiguos, caja por mundo
  d.vPrev = d.v || 1;
  if (d.vPrev < 3) {
    d.unlocked.forEach(k => { const W = d.worlds[k]; if (W.piki === undefined) W.piki = 0; W.hab.forEach((h, i) => { if (h.k && !d.staff.some(st => st.at === k + ':' + i)) { const st = newStaff(d); st.at = k + ':' + i; h.k = st.id; } if (h.hp === undefined) h.hp = 1; }); });
  }
  d.v = 3; return d;
}

// ---------- economía ----------
const wi = k => S.order.indexOf(k);
const U = id => S.up['u_' + id] || 0;
// Economía v3 — ritmo calibrado con un simulador de jugador (ver ROADMAP/IDEA): progreso real, no explosivo
const ECON = { wc:1, wi:1, hb:14, hr:1.12, hri:.006, hp0:.5, hp:6, sb:13, sr:1.13, sp0:.3, sp:5.5, unlock:[0, 2e9, 4e9, 8e9, 1.6e10, 3.2e10], reqLvl:[0, 20, 40, 55, 70, 85], seedDiv:1e9, seedPct:.01 };
const W_COST = w => Math.pow(ECON.wc, w), W_INC = w => Math.pow(ECON.wi, w);
const HC0 = (w, i) => 10 * Math.pow(ECON.hb, i) * W_COST(w);
const HR = i => ECON.hr + i * ECON.hri;
const HP0 = (w, i) => ECON.hp0 * Math.pow(ECON.hp, i) * W_INC(w);
const SC0 = (w, j) => 60 * Math.pow(ECON.sb, j) * W_COST(w);
const SR = () => ECON.sr;
const SP0 = (w, j) => ECON.sp0 * Math.pow(ECON.sp, j) * W_INC(w);
const WORLD_UNLOCK = ECON.unlock;
const MS = [10, 25, 50, 100, 150, 200, 300, 400, 500, 600, 800, 1000];
function msCount(l) { let c = 0; for (const m of MS) if (l >= m) c++; if (l > 1000) c += Math.floor((l - 1000) / 250); return c; }
const milestone = l => Math.pow(2, msCount(l));
function nextMs(l) { for (const m of MS) if (l < m) return m; return 1000 + (Math.floor((l - 1000) / 250) + 1) * 250; }
const sumCost = (c0, r, l, n) => c0 * Math.pow(r, l) * (Math.pow(r, n) - 1) / (r - 1);
const maxN = (c0, r, l, money) => Math.max(0, Math.floor(Math.log(money * (r - 1) / (c0 * Math.pow(r, l)) + 1) / Math.log(r)));
function buyN(c0, r, l, mult) { if (mult === 'max') return Math.max(1, maxN(c0, r, l, S.piki)); return mult; }

const UTIL = {
  tank:{ n:'Tanques gigantes', d:'+30 s de capacidad de los hábitats', e:'🛢️', c:l => 800 * Math.pow(12, l), max:40 },
  tap:{ n:'Manos mágicas', d:'+100% Pikitinis al acariciar', e:'🖐️', c:l => 1500 * Math.pow(14, l), max:60 },
  offline:{ n:'Siesta larga', d:'+1 h de ganancias sin conexión', e:'😴', c:l => 5e4 * Math.pow(25, l), max:22 },
  attract:{ n:'Carteles luminosos', d:'+20% visitantes en todos los mundos', e:'📣', c:l => 3000 * Math.pow(15, l), max:60 },
  lucky:{ n:'Trébol de la suerte', d:'+10% mariposas doradas', e:'🍀', c:l => 1e5 * Math.pow(30, l), max:20 },
};
let UPG = [];
function buildUpgrades() {
  UPG = [];
  const HT = [2e3, 2e6, 2e9, 2e12, 2e15, 2e18];
  S.order.forEach((wk, w) => {
    const W = WK[wk];
    for (let i = 0; i < 8; i++) HT.forEach((m, t) => UPG.push({ id:`${wk}_${i}_${t}`, wk, i, x:2, cost:HC0(w, i) * m, e:W.sp[i][2], n:`${W.sp[i][1]} ×2`, d:`Comida gourmet nivel ${t + 1}` }));
    [1e4, 1e9, 1e14].forEach((m, t) => UPG.push({ id:`${wk}_all_${t}`, wk, i:-1, x:2, cost:HC0(w, 7) * m, e:W.e, n:`${W.n} ×2`, d:'Todo el mundo produce el doble' }));
    [1e4, 1e8, 1e12].forEach((m, t) => UPG.push({ id:`${wk}_st_${t}`, wk, i:-2, x:2, cost:SC0(w, 5) * m, e:'🏪', n:`Puestos de ${W.n} ×2`, d:'Recetas secretas de Chef Koala' }));
  });
  [1e9, 1e16, 1e23, 1e30, 1e37, 1e44].forEach((c, t) => UPG.push({ id:`glob_${t}`, wk:null, i:-3, x:2, cost:c, e:'🌍', n:'Todo el Pikiverso ×2', d:'Bendición de Abuela Tortu' }));
  UPG.sort((a, b) => a.cost - b.cost);
}
let MULT = { hab:{}, st:{}, glob:1 };
function calcUpMult() {
  const hab = {}, st = {}; let glob = 1;
  for (const u of UPG) if (S.up[u.id]) {
    if (u.i >= 0) hab[u.wk + u.i] = (hab[u.wk + u.i] || 1) * u.x;
    else if (u.i === -1) for (let i = 0; i < 8; i++) hab[u.wk + i] = (hab[u.wk + i] || 1) * u.x;
    else if (u.i === -2) st[u.wk] = (st[u.wk] || 1) * u.x;
    else glob *= u.x;
  }
  MULT = { hab, st, glob };
}
function dexBest(sk) { const d = S.dex[sk]; if (!d) return null; for (let i = 3; i >= 0; i--) if (d[VORDER[i]]) return VORDER[i]; return null; }
const dexMult = sk => { const b = dexBest(sk); return b ? VARIANTS[b].m : 1; };
const charm = wk => { let c = 0; const D = S.worlds[wk].deco; for (const k in D) c += (DECO[D[k]] || { c:0 }).c; return c; };
const charmMult = wk => 1 + charm(wk) * .02;
const achCount = () => Object.keys(S.ach).length;
function globalMult() {
  const t = now();
  return (1 + S.seeds * ECON.seedPct) * MULT.glob * (S.boost > t ? 2 : 1) * (S.frenzy > t ? 3 : 1) * (1 + (S.lvl - 1) * .01) * (1 + achCount() * .005) * (1 + perk('inc') * .03) * (1 + hybCount() * .01);
}
function visitors(wk) {
  const W = S.worlds[wk]; let owned = 0, lv = 0;
  W.hab.forEach(h => { if (h.l) { owned++; lv += h.l; } });
  if (!owned) return 0;
  return Math.floor((2 + owned * 3 + Math.sqrt(lv) * 1.5 + charm(wk) / 4) * (1 + .2 * U('attract')));
}
let RATES = {};
function recalc() {
  calcUpMult(); const gm = globalMult(); RATES = { total:0 };
  for (const wk of S.unlocked) {
    const w = wi(wk), W = S.worlds[wk], ch = charmMult(wk), vis = visitors(wk), r = { hab:[], st:[], vis, tot:0 };
    const fm = fameMult(wk); r.fame = fm;
    W.hab.forEach((h, i) => { const v = h.l ? HP0(w, i) * h.l * milestone(h.l) * (MULT.hab[wk + i] || 1) * dexMult(WK[wk].sp[i][0]) * gm * ch * fm * hapMult(h) * staffMult(wk, i) : 0; r.hab.push(v); r.tot += v; });
    W.st.forEach((l, j) => { const v = l ? SP0(w, j) * l * milestone(l) * (1 + vis / 15) * (MULT.st[wk] || 1) * gm * ch * fm : 0; r.st.push(v); r.tot += v; });
    RATES[wk] = r; RATES.total += r.tot;
  }
}
const tankSec = () => 45 + 30 * U('tank');
const curRate = () => (RATES[S.cur] && RATES[S.cur].tot) || 0;
// Fama: lo que construiste en los OTROS mundos acelera este (cada mundo nuevo se siente más rápido, nunca explosivo)
function fameMult(wk) { let lv = 0; S.unlocked.forEach(k => { if (k !== wk) S.worlds[k].hab.forEach(h => lv += h.l); }); return 1 + lv / 400; }
const petValue = () => Math.max(1, curRate() * .5) * (1 + U('tap')) * (1 + perk('tap') * .25);

// Cada mundo tiene su propia caja de Pikitinis; S.piki es la caja del mundo actual
// ---------- Felicidad (como en Fallout Shelter: cuidar = producir más, sin castigos duros) ----------
const hapMult = h => .8 + .4 * (h.hp === undefined ? 1 : h.hp);
function hapTick(h, dt, off) {
  if (h.hp === undefined) h.hp = 1; const st = h.k && staffById(h.k);
  if (st && st.tr === 'carinoso') { h.hp = Math.min(1, h.hp + dt / 600); return; }
  const rate = (st ? .25 : 1) * .5 / 7200; h.hp = Math.max(off ? Math.min(h.hp, .5) : .2, h.hp - rate * dt);
}
const feedCost = (wk, i) => Math.max(20, ((RATES[wk] && RATES[wk].hab[i]) || 1) * 30);
function feedHab(i) { const h = S.worlds[S.cur].hab[i]; if (!h.l || h.hp >= .99) return; if (!spend(feedCost(S.cur, i))) return; h.hp = 1; addXP(2); passXP(5); AU.buy(); recalc(); emit('change'); }
// ---------- Personal con nombre, rasgos y niveles ----------
const NAMES = ['Lucía', 'Mateo', 'Valen', 'Sofi', 'Tomás', 'Abril', 'Nico', 'Emma', 'Bruno', 'Mía', 'Joaquín', 'Lola', 'Santi', 'Julia', 'Leo', 'Paz', 'Gael', 'Alma', 'Iker', 'Zoe', 'Dante', 'Vera', 'Hugo', 'Isa', 'Teo', 'Noa', 'Ciro', 'Lía'];
const FACES = ['🧑', '👩', '👨', '🧔', '👱', '👩‍🦱', '🧑‍🦰', '👵', '👴', '🧒'];
const TRAITS = { experto:{ n:'Experto', e:'🎓', d:'+10% y +3%/nivel extra en su hábitat' }, carinoso:{ n:'Cariñoso', e:'💗', d:'Su hábitat nunca pierde felicidad' }, veloz:{ n:'Veloz', e:'⚡', d:'Expediciones 40% más rápidas' }, explorador:{ n:'Explorador', e:'🧭', d:'+50% de botín en expediciones' }, suertudo:{ n:'Suertudo', e:'🍀', d:'Más huevos y objetos raros en expediciones' } };
function newStaff(d = S) { const r = Math.random, st = { id:d.sid++, n:NAMES[Math.floor(r() * NAMES.length)], e:FACES[Math.floor(r() * FACES.length)], tr:Object.keys(TRAITS)[Math.floor(r() * 5)], lv:1, xp:0, at:'' }; d.staff.push(st); return st; }
const staffById = id => S.staff.find(s => s.id === id);
const staffAt = (wk, i) => S.staff.find(s => s.at === wk + ':' + i && !s.away);
const staffNeed = st => st.lv * 60;
function staffMult(wk, i) { const st = staffAt(wk, i); if (!st) return 1; return 1 + .02 * st.lv + (st.tr === 'experto' ? .1 + .03 * st.lv : 0); }
function staffXP(st, min) { if (st.lv >= 20) return; st.xp += min; while (st.lv < 20 && st.xp >= staffNeed(st)) { st.xp -= staffNeed(st); st.lv++; emit('toast', { t:`${st.e} ¡${st.n} subió a nivel ${st.lv}!`, c:'good' }); } }
let staffT = 0;
function staffTick(dt) { staffT += dt; if (staffT < 60) return; const m = Math.floor(staffT / 60); staffT -= m * 60; S.staff.forEach(st => { if (st.at || st.away) staffXP(st, m); }); }
function assignStaff(sid, i) {
  const wk = S.cur, h = S.worlds[wk].hab[i], st = staffById(sid); if (!st || st.away || !h.l) return;
  const cur = staffAt(wk, i); if (cur) cur.at = '';
  if (st.at) { const [k, j] = st.at.split(':'); S.worlds[k].hab[+j].k = 0; }
  st.at = wk + ':' + i; h.k = st.id; AU.pop(); recalc(); emit('change');
}
function unassignStaff(i) { const h = S.worlds[S.cur].hab[i], st = staffAt(S.cur, i); if (st) st.at = ''; h.k = 0; recalc(); emit('change'); }
// ---------- Expediciones (tiempo real, siguen sin conexión) ----------
const ZONES = [{ k:'cerca', n:'Bosque cercano', e:'🌲', min:30 }, { k:'monte', n:'Montaña brumosa', e:'⛰️', min:120 }, { k:'lejos', n:'Tierras lejanas', e:'🗺️', min:480 }];
function startExp(sid, z) {
  const st = staffById(sid), Z = ZONES[z]; if (!st || st.away) return;
  if (S.exps.length >= 3) { emit('toast', { t:'Máximo 3 expediciones a la vez', c:'bad' }); return; }
  if (st.at) { const [k, j] = st.at.split(':'); S.worlds[k].hab[+j].k = 0; }
  const dur = Z.min * 60 * (st.tr === 'veloz' ? .6 : 1); st.away = 1; S.exps.push({ sid, z, st:now(), end:now() + dur * 1000 }); AU.whoosh(); recalc(); emit('change');
}
function expLoot(e) {
  const st = staffById(e.sid), Z = ZONES[e.z], rolls = Math.round(Z.min / 30 * (1 + .1 * st.lv) * (st.tr === 'explorador' ? 1.5 : 1)), luck = st.tr === 'suertudo' ? 2 : 1, out = { b:0, t:0, egg:0, p:0, deco:[] };
  for (let k = 0; k < rolls; k++) { const r = Math.random(); if (r < .06 * luck) out.egg++; else if (r < .1 + .02 * luck) { const xs = XDECOS.filter(d => !d.ex); out.deco.push(xs[Math.floor(Math.random() * xs.length)].id); } else if (r < .45) out.b += 2 + Math.floor(Math.random() * 4); else if (r < .7) out.t += 1 + Math.floor(Math.random() * 2); else out.p += 60; }
  return out;
}
function collectExp(idx) {
  const e = S.exps[idx]; if (!e || e.end > now()) return null; const st = staffById(e.sid), L = expLoot(e);
  S.exps.splice(idx, 1); st.away = 0; staffXP(st, Math.round(ZONES[e.z].min * 1.5));
  if (st.at) { const [k, j] = st.at.split(':'); if (S.worlds[k]) S.worlds[k].hab[+j].k = st.id; }
  S.brillos += L.b; S.treats += L.t; S.eggs += L.egg; L.deco.forEach(d => S.inv.deco[d] = (S.inv.deco[d] || 0) + 1); const pv = Math.max(100, curRate() * L.p); if (L.p) gain(pv); L.pv = pv;
  S.stats.exp = (S.stats.exp || 0) + 1; addXP(15); passXP(60); AU.fanfare(); recalc(); emit('change'); return { st, L, Z:ZONES[e.z] };
}
const expeditionsTick = () => S.exps.filter(e => e.end <= now()).length;
function gain(x, wk) { if (!(x > 0)) return; if (wk && wk !== S.cur) S.worlds[wk].piki += x; else S.piki += x; S.life += x; S.run += x; S.stats.earned += x; }
const wallet = wk => wk === S.cur ? S.piki : S.worlds[wk].piki;
let recalcT = 0, checkT = 0;
function tick(dt) {
  recalcT -= dt; if (recalcT <= 0) { recalc(); recalcT = .5; }
  for (const wk of S.unlocked) {
    const W = S.worlds[wk], r = RATES[wk]; if (!r) continue;
    W.hab.forEach((h, i) => { if (!h.l) return; const v = r.hab[i] * dt; if (h.k) gain(v, wk); else h.t = Math.min(h.t + v, r.hab[i] * tankSec()); hapTick(h, dt); });
    r.st.forEach(v => gain(v * dt, wk));
  }
  S.stats.play += dt; S.last = now(); staffTick(dt);
  checkT -= dt; if (checkT <= 0) { checkT = 1; checkAll(); }
}
function offline(sec) {
  recalc(); const cap = (2 + U('offline') + perk('offline') * .5) * 3600, real = sec; sec = Math.min(sec, cap); let got = 0; const per = {};
  for (const wk of S.unlocked) {
    const W = S.worlds[wk], r = RATES[wk]; let g = 0;
    W.hab.forEach((h, i) => { if (!h.l) return; if (h.k) g += r.hab[i] * sec; else h.t = Math.min(h.t + r.hab[i] * sec, r.hab[i] * tankSec()); hapTick(h, Math.min(real, 8 * 3600), true); });
    r.st.forEach(v => g += v * sec * .5);
    gain(g, wk); per[wk] = g; got += g;
  }
  const ex = expeditionsTick(); return { got, sec, real, per, ex };
}

// ---------- progreso del jugador ----------
const xpNeed = l => Math.floor(30 * Math.pow(l, 1.5));
const FEATURES = { deco:2, bazar:3, pets:3, eggs:4, nest:5, worlds:5, migrate:8 };
const has = f => S.lvl >= FEATURES[f];
function addXP(n) {
  S.xp += n;
  while (S.xp >= xpNeed(S.lvl)) {
    S.xp -= xpNeed(S.lvl); S.lvl++;
    const rw = { b:5 + S.lvl, egg:S.lvl % 5 === 0 ? 1 : 0 };
    S.brillos += rw.b; S.eggs += rw.egg;
    if (S.lvl === FEATURES.pets) grantPet('perrito');
    const unl = Object.keys(FEATURES).filter(k => FEATURES[k] === S.lvl);
    emit('levelup', { lvl:S.lvl, rw, unl });
  }
}
// Recuperación justa: si vas por detrás del ritmo de la temporada, ganas +50% de XP de pase
function passXP(n) { const day = (now() - (seasonEnds() - 28 * DAY)) / DAY, expected = day / 28 * PASS_TIERS * .85, behind = passTier().t < expected - 3; S.pass.xp += n * (1 + perk('xp') * .06) * (behind ? 1.5 : 1); }

// ---------- acciones ----------
function spend(c) { if (S.piki + 1e-9 < c) { AU.err(); emit('toast', { t:'¡Faltan Pikitinis!', c:'bad' }); return false; } S.piki -= c; return true; }
function buyHab(i, mult) {
  const wk = S.cur, w = wi(wk), h = S.worlds[wk].hab[i], c0 = HC0(w, i), r = HR(i);
  if (i > 0 && !S.worlds[wk].hab[i - 1].l) { emit('toast', { t:'Construye primero el hábitat anterior', c:'bad' }); return; }
  const n = h.l ? buyN(c0, r, h.l, mult) : 1, cost = sumCost(c0, r, h.l, n);
  if (!spend(cost)) return;
  const before = msCount(h.l), was = h.l; h.l += n;
  S.stats.levels += n; addXP(was ? Math.min(n, 3) : 20); passXP(was ? 2 : 30);
  if (!was) { AU.fanfare(); emit('built', { i }); emit('toast', { t:`¡Nuevo hábitat: ${WK[wk].sp[i][1]}!`, c:'good' }); }
  else AU.buy();
  if (msCount(h.l) > before) { AU.up(); emit('milestone', { i, l:h.l }); }
  recalc(); emit('change');
}
function hireKeeper(i) {
  const wk = S.cur, h = S.worlds[wk].hab[i]; if (!h.l || h.k) return;
  if (!spend(keeperCost(i))) return;
  const st = newStaff(); st.at = wk + ':' + i; h.k = st.id; gain(h.t); h.t = 0; S.stats.keeper++; addXP(15); passXP(40); AU.fanfare();
  emit('toast', { t:`${st.e} ¡${st.n} se une al equipo! (${TRAITS[st.tr].e} ${TRAITS[st.tr].n})`, c:'good' }); recalc(); emit('change');
}
const keeperCost = i => HC0(wi(S.cur), i) * 60 * Math.pow(1.15, S.staff.length);
function buyStall(j, mult) {
  const wk = S.cur, w = wi(wk), W = S.worlds[wk], l = W.st[j], c0 = SC0(w, j);
  if (!W.hab.some(h => h.l)) { emit('toast', { t:'Primero construye un hábitat', c:'bad' }); return; }
  if (j > 0 && !W.st[j - 1]) { emit('toast', { t:'Abre primero el puesto anterior', c:'bad' }); return; }
  const n = l ? buyN(c0, SR(), l, mult) : 1; if (!spend(sumCost(c0, SR(), l, n))) return;
  const before = msCount(l); W.st[j] += n; S.stats.stall += n; addXP(Math.min(n, 2)); passXP(2);
  if (msCount(W.st[j]) > before) { AU.up(); emit('toast', { t:`¡Hito del puesto ${WK[wk].stl[j][1]}! ×2`, c:'good' }); } else AU.buy();
  recalc(); emit('change');
}
function collect(i, wk = S.cur) {
  const h = S.worlds[wk].hab[i]; if (!h.l || h.t <= 0) return 0;
  const v = h.t; gain(v); h.t = 0; S.stats.collect++; AU.coin(); passXP(2); if (S.stats.collect % 3 === 0) addXP(1); return v;
}
function pet(sp, i) { if (i !== undefined) { const h = S.worlds[S.cur].hab[i]; h.hp = Math.min(1, (h.hp === undefined ? 1 : h.hp) + .04); } const v = petValue(); gain(v); S.stats.pet++; passXP(1); if (S.stats.pet % 10 === 0) addXP(2); AU.voice(sp); return v; }
function buyUpgrade(id) {
  const u = UPG.find(x => x.id === id); if (!u || S.up[id]) return;
  if (!spend(u.cost)) return; S.up[id] = 1; S.stats.upgrade++; addXP(10); passXP(30); AU.buy(); recalc(); emit('change');
}
function buyUtil(k) {
  const u = UTIL[k], l = U(k); if (l >= u.max) return;
  if (!spend(u.c(l))) return; S.up['u_' + k] = l + 1; S.stats.upgrade++; addXP(10); passXP(30); AU.buy(); recalc(); emit('change');
}
const decoCost = id => { const d = DECO[id]; let cnt = 0; S.unlocked.forEach(k => { for (const t in S.worlds[k].deco) if (S.worlds[k].deco[t] === id) cnt++; }); return d.p * Math.pow(1.3, cnt) * Math.pow(60, wi(S.cur)); };
function canPlace(x, y) { return x >= 0 && y >= 0 && x < N && y < N && MAP[y][x] === 'G' && !S.worlds[S.cur].deco[x + ',' + y]; }
function placeDeco(x, y, id) {
  if (!canPlace(x, y)) return false;
  const d = DECO[id];
  if (S.inv.deco[id] > 0) S.inv.deco[id]--;
  else if (d.p) { if (!spend(decoCost(id))) return false; }
  else { emit('toast', { t:'No tienes más de esta decoración', c:'bad' }); return false; }
  S.worlds[S.cur].deco[x + ',' + y] = id; S.stats.deco++; addXP(5); passXP(8); AU.place(); recalc(); emit('change'); return true;
}
function pickDeco(x, y) {
  const D = S.worlds[S.cur].deco, k = x + ',' + y; if (!D[k]) return false;
  S.inv.deco[D[k]] = (S.inv.deco[D[k]] || 0) + 1; delete D[k]; AU.pop(); recalc(); emit('change'); return true;
}
// Para abrir un mundo hay que dominar el anterior: progreso real, no solo acumular monedas
function worldReq(w) {
  const prev = S.order[w - 1], W = S.worlds[prev], need = ECON.reqLvl[w], plv = 4 + w * 4;
  const habsOk = W ? W.hab.every(h => h.l >= need) : false, lvOk = S.lvl >= plv;
  const low = W ? Math.min(...W.hab.map(h => h.l)) : 0;
  return { ok:habsOk && lvOk, habsOk, lvOk, need, plv, low, txt:`los 8 hábitats de ${WK[prev].n} en nivel ${need}+ (el más bajo: ${low}) y nivel de jugador ${plv}` };
}
function unlockWorld(wk) {
  const w = wi(wk); if (S.unlocked.includes(wk)) return;
  if (!has('worlds')) { emit('toast', { t:`Disponible en nivel ${FEATURES.worlds}`, c:'bad' }); return; }
  if (S.unlocked.length < w) { emit('toast', { t:'Desbloquea primero el mundo anterior', c:'bad' }); return; }
  const rq = worldReq(w); if (!rq.ok) { AU.err(); emit('toast', { t:'Requisito: ' + rq.txt, c:'bad' }); return; }
  if (!spend(WORLD_UNLOCK[w])) return;
  S.unlocked.push(wk); S.worlds[wk] = S.worlds[wk] || newWorld(); S.worlds[wk].piki = Math.max(S.worlds[wk].piki, 50); S.eggs += 2; addXP(100); passXP(300); AU.fanfare();
  buildUpgrades(); recalc(); emit('toast', { t:`¡${WK[wk].n} desbloqueado! +2 🥚`, c:'good' }); travel(wk);
}
function travel(wk) { if (!S.unlocked.includes(wk) || wk === S.cur) return; S.worlds[S.cur].piki = S.piki; S.piki = S.worlds[wk].piki; S.worlds[wk].piki = 0; S.cur = wk; AU.whoosh(); recalc(); emit('world'); }
function hatch() {
  if (S.eggs <= 0) return null; S.eggs--;
  const pool = []; S.unlocked.forEach(k => WK[k].sp.forEach(s => pool.push(s[0])));
  const sk = pool[Math.floor(Math.random() * pool.length)];
  const r = Math.random(); let v = 'n';
  if (r < .005) v = 'r'; else if (r < .05) v = 'g'; else if (r < .2) v = 's';
  S.pity.g++; S.pity.r++;
  if (S.pity.r >= PITY.r) v = 'r'; else if (S.pity.g >= PITY.g && v !== 'r') v = 'g';
  if (v === 'r') { S.pity.r = 0; S.pity.g = 0; } else if (v === 'g') S.pity.g = 0;
  const d = S.dex[sk] = S.dex[sk] || {}; const isNew = !d[v]; const firstSp = !Object.keys(d).length;
  d[v] = (d[v] || 0) + 1; let dup = 0;
  if (!isNew) { dup = VARIANTS[v].dup; S.brillos += dup; }
  if (v === 'r') S.stats.rainbow++;
  const sp = SPECIES[sk], W = S.worlds[sp.w];
  if (W && isNew && VORDER.indexOf(v) > VORDER.indexOf(W.hab[sp.i].v)) W.hab[sp.i].v = v;
  S.stats.egg++; addXP(10); passXP(20); recalc(); emit('change');
  return { sk, v, isNew, firstSp, dup };
}
const PITY = { g:30, r:150 };
const seedPotential = () => Math.floor(Math.sqrt(S.run / ECON.seedDiv));
function migrate() {
  const g = seedPotential(); if (!has('migrate') || g < 1) return false;
  S.seeds += g; S.piki = 25; S.unlocked.forEach(k => S.worlds[k].piki = 0); S.run = 0; S.up = Object.fromEntries(Object.entries(S.up).filter(([k]) => k.startsWith('u_')));
  S.unlocked.forEach(k => { const W = S.worlds[k]; W.hab = newWorld().hab.map((h, i) => ({ ...h, v:W.hab[i].v, h:W.hab[i].h })); W.st = [0, 0, 0, 0, 0, 0]; });
  S.stats.migrations++; S.eggs += 3; S.brillos += 25; passXP(500); AU.fanfare(); recalc(); emit('world'); emit('change');
  emit('toast', { t:`🌱 ¡Gran Migración! +${fmt(g)} Semillas Doradas`, c:'good' }); return true;
}

// ---------- misiones ----------
const MT = {
  habLvl:{ npc:'castor', txt:m => `Sube ${WK[m.w].sp[m.i][1]} a nivel ${m.n}` },
  buyHab:{ npc:'castor', txt:m => `Construye el hábitat de ${WK[m.w].sp[m.i][1]}` },
  collect:{ npc:'lulu', txt:m => `Recoge Pikitinis de los hábitats ${m.n} veces` },
  pet:{ npc:'raton', txt:m => `Acaricia animales ${m.n} veces` },
  stall:{ npc:'koala', txt:m => `Mejora puestos de comida ${m.n} veces` },
  keeper:{ npc:'castor', txt:m => `Contrata ${m.n} cuidador${m.n > 1 ? 'es' : ''}` },
  deco:{ npc:'mimi', txt:m => `Coloca ${m.n} decoraciones` },
  egg:{ npc:'raton', txt:m => `Abre ${m.n} huevo${m.n > 1 ? 's' : ''} sorpresa` },
  upgrade:{ npc:'lulu', txt:m => `Compra ${m.n} mejora${m.n > 1 ? 's' : ''}` },
  vip:{ npc:'turbo', txt:m => `Atrapa ${m.n} mariposas doradas o visitantes 👑` },
  earned:{ npc:'turbo', txt:m => `Gana ${fmt(m.n)} Pikitinis` },
  levels:{ npc:'castor', txt:m => `Compra ${m.n} niveles de hábitat` },
  world:{ npc:'tortu', txt:m => `Desbloquea un mundo nuevo` },
  migrate:{ npc:'tortu', txt:m => `Haz una Gran Migración` },
  breed:{ npc:'raton', txt:m => `Cría ${m.n} huevo${m.n > 1 ? 's' : ''} en el Criadero` },
};
const COUNTERS = ['collect', 'pet', 'stall', 'keeper', 'deco', 'egg', 'upgrade', 'vip', 'earned', 'levels', 'breed'];
const STORY = [
  { type:'buyHab', i:0, say:'¡Bienvenido a Pikiverso! Soy la Profesora Lulú. Empecemos: toca el terreno con el cartel 🏗️ y construye tu primer hábitat.' },
  { type:'collect', n:3, say:'¡Mira esas monedas! Los hábitats llenan un tanque de Pikitinis. Tócalos para recogerlos.' },
  { type:'habLvl', i:0, n:5, say:'Sube de nivel tu hábitat para ganar más. ¡Cada nivel cuenta!' },
  { type:'pet', n:5, say:'A los animales les encanta el cariño. Tócalos para acariciarlos y ganar propinas.' },
  { type:'buyHab', i:1, say:'¡Un parque con un solo animal se siente solito! Construye el segundo hábitat.' },
  { type:'stall', n:1, say:'Chef Koala dice que los visitantes tienen hambre. Abre un puesto de comida.' },
  { type:'habLvl', i:0, n:10, say:'¡Llega a nivel 10! Los hitos de nivel DUPLICAN las ganancias.' },
  { type:'keeper', n:1, say:'Contrata un cuidador: recolecta solo, ¡incluso cuando no estás!' },
  { type:'deco', n:2, say:'Mimí quiere flores. La decoración da Encanto, que multiplica TODO el mundo.' },
  { type:'buyHab', i:2, say:'¡Vamos por el tercer hábitat! Los visitantes ya hacen fila.' },
  { type:'egg', n:1, say:'Dr. Ratón encontró un huevo sorpresa. Ábrelo en el Pikidex o en el Bazar.' },
  { type:'upgrade', n:1, say:'En la Tienda › Mejoras hay comida gourmet que triplica la producción.' },
  { type:'habLvl', i:1, n:25, say:'¡Otro hito! Sube el segundo hábitat a nivel 25.' },
  { type:'breed', n:1, say:'¡Abrí el Criadero (el edificio morado con el huevo)! Cruza dos especies y descubre un híbrido. Cada híbrido da +2% de ingresos para siempre.' },
  { type:'buyHab', i:4, say:'El parque crece. ¡Construye el quinto hábitat!' },
  { type:'world', n:1, say:'Abuela Tortu cuenta que existen otros mundos… Desbloquea uno en Tienda › Mundos.' },
  { type:'buyHab', i:7, say:'¡El hábitat legendario de tu primer mundo te espera!' },
  { type:'migrate', n:1, say:'Cuando el parque esté enorme, haz la Gran Migración: reinicias, pero ganas Semillas Doradas para siempre.' },
];
function mkMission(type, o) {
  const m = { id:S.mis.nid++, type, npc:o.npc || MT[type].npc, n:o.n || 1, w:o.w || S.cur, i:o.i || 0, story:o.story || 0, daily:o.daily || 0 };
  if (COUNTERS.includes(type)) m.base = S.stats[type];
  if (type === 'world') m.base = S.unlocked.length;
  if (type === 'migrate') m.base = S.stats.migrations;
  const inc = Math.max(curRate() || 1, 1);
  m.r = { b:o.b || (3 + Math.floor(Math.random() * 6)) * (m.daily ? 3 : 1), xp:m.daily ? 250 : 120, p:inc * (m.daily ? 300 : 90) + 50, egg:o.egg || 0 };
  m.say = o.say || ''; m.txt = MT[type].txt(m); return m;
}
function progress(m) {
  if (m.type === 'habLvl') { const W = S.worlds[m.w]; return W ? W.hab[m.i].l : 0; }
  if (m.type === 'buyHab') { const W = S.worlds[m.w]; return W && W.hab[m.i].l ? 1 : 0; }
  if (m.type === 'world') return S.unlocked.length - m.base;
  if (m.type === 'migrate') return S.stats.migrations - m.base;
  return S.stats[m.type] - m.base;
}
const isDone = m => progress(m) >= m.n;
function genMission(daily, extraAvoid = []) {
  const W = S.worlds[S.cur], owned = W.hab.map((h, i) => h.l ? i : -1).filter(i => i >= 0), inc = curRate() || 1, opts = [];
  const k = daily ? 3 : 1;
  if (owned.length) { const i = owned[Math.floor(Math.random() * owned.length)]; opts.push(['habLvl', { i, n:daily ? W.hab[i].l + 25 : nextMs(W.hab[i].l) }]); }
  const nextHab = W.hab.findIndex(h => !h.l); if (nextHab > 0) opts.push(['buyHab', { i:nextHab }]);
  opts.push(['collect', { n:(8 + Math.floor(Math.random() * 15)) * k }], ['pet', { n:(15 + Math.floor(Math.random() * 30)) * k }], ['earned', { n:inc * (120 + Math.random() * 300) * k + 100 }], ['levels', { n:(10 + Math.floor(Math.random() * 30)) * k }]);
  if (W.st.some(l => l) || owned.length) opts.push(['stall', { n:(5 + Math.floor(Math.random() * 15)) * k }]);
  if (has('deco')) opts.push(['deco', { n:(1 + Math.floor(Math.random() * 3)) * k }]);
  if (has('eggs') && S.eggs > 0) opts.push(['egg', { n:1 }]);
  if (has('nest') && ownedSpecies().length >= 2) opts.push(['breed', { n:daily ? 3 : 1 }]);
  opts.push(['vip', { n:(1 + Math.floor(Math.random() * 2)) * k }]);
  if (W.hab.some(h => h.l && !h.k)) opts.push(['keeper', { n:1 }]);
  const avoid = S.mis.list.map(m => m.type).concat(extraAvoid);
  const pool = opts.filter(o => !avoid.includes(o[0])); const pick = (pool.length ? pool : opts)[Math.floor(Math.random() * (pool.length || opts.length))];
  return mkMission(pick[0], { ...pick[1], daily });
}
function refreshMissions() {
  const M = S.mis;
  if (M.story < STORY.length && !M.list.some(m => m.story)) { const s = STORY[M.story]; M.list.unshift(mkMission(s.type, { ...s, w:s.type === 'habLvl' || s.type === 'buyHab' ? S.order[0] : S.cur, story:1, b:5, npc:'lulu' })); }
  const want = M.story >= 4 ? 3 : 0;
  while (M.list.filter(m => !m.story).length < want) M.list.push(genMission(0));
  if (M.daily.d !== today()) {
    const L = []; for (let i = 0; i < 3; i++) L.push(genMission(1, L.map(m => m.type))); M.daily = { d:today(), list:L, bonus:0 };
  }
}
function claimMission(id) {
  const M = S.mis; let m = M.list.find(x => x.id === id), daily = false;
  if (!m) { m = M.daily.list.find(x => x.id === id); daily = true; }
  if (!m || m.claimed || !isDone(m)) return;
  gain(m.r.p); S.brillos += m.r.b; S.eggs += m.r.egg; addXP(m.r.xp / 2); passXP(m.r.xp);
  S.stats.missions++; S.pass.m++; AU.fanfare();
  if (daily) {
    m.claimed = 1;
    if (!M.daily.bonus && M.daily.list.every(x => x.claimed)) {
      M.daily.bonus = 1; M.streak = [new Date(now() - DAY).toDateString(), new Date(now() - 2 * DAY).toDateString()].includes(M.lastDaily) ? M.streak + 1 : 1; M.lastDaily = new Date().toDateString();
      const b = 10 + Math.min(M.streak, 30) * 2; S.brillos += b; S.eggs += 1;
      emit('toast', { t:`🔥 ¡Diarias completas! Racha ${M.streak} · +${b} ✨ +1 🥚`, c:'good' });
    }
  } else {
    M.list = M.list.filter(x => x !== m); if (m.story) M.story++;
  }
  refreshMissions(); emit('toast', { t:`✅ Misión cumplida: +${fmt(m.r.p)} 🪙 +${m.r.b} ✨`, c:'good' }); emit('change');
}

// ---------- logros ----------
const ACH = [];
(function () {
  const add = (id, n, d, f, b) => ACH.push({ id, n, d, f, b });
  const tier = (key, vals, name, desc, statFn, bb) => vals.forEach((v, t) => add(key + t, `${name} ${['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV'][t]}`, desc(v), () => statFn() >= v, bb + t * 5));
  tier('earn', [1e3, 1e6, 1e9, 1e12, 1e15, 1e18, 1e21, 1e24, 1e27, 1e30, 1e33, 1e36, 1e40, 1e45, 1e50], 'Magnate', v => `Gana ${fmt(v)} Pikitinis en total`, () => S.life, 5);
  tier('lv', [10, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000], 'Constructor', v => `Compra ${fmt(v)} niveles de hábitat`, () => S.stats.levels, 5);
  tier('pet', [10, 100, 500, 1000, 5000, 10000, 50000], 'Mimoso', v => `Acaricia animales ${fmt(v)} veces`, () => S.stats.pet, 5);
  tier('deco', [1, 10, 25, 50, 100, 200, 400], 'Decorador', v => `Coloca ${v} decoraciones`, () => S.stats.deco, 5);
  tier('egg', [1, 10, 50, 100, 250, 500, 1000], 'Incubador', v => `Abre ${v} huevos`, () => S.stats.egg, 5);
  tier('dex', [5, 10, 20, 30, 40, 48], 'Coleccionista', v => `Descubre ${v} especies`, () => Object.keys(S.dex).length, 10);
  tier('rain', [1, 5, 10, 25], 'Cazador de arcoíris', v => `Consigue ${v} animales arcoíris`, () => S.stats.rainbow, 20);
  tier('vip', [1, 10, 50, 100, 500, 1000], 'Atrapamariposas', v => `Atrapa ${v} mariposas/VIP`, () => S.stats.vip, 5);
  tier('world', [2, 3, 4, 5, 6], 'Explorador', v => `Desbloquea ${v} mundos`, () => S.unlocked.length, 15);
  tier('mig', [1, 3, 5, 10, 25, 50, 100], 'Migrante', v => `Haz ${v} Grandes Migraciones`, () => S.stats.migrations, 15);
  tier('mis', [10, 50, 100, 250, 500, 1000, 2500], 'Aventurero', v => `Completa ${v} misiones`, () => S.stats.missions, 5);
  tier('play', [1, 5, 10, 25, 50, 100, 200, 300], 'Veterano', v => `Juega ${v} horas`, () => S.stats.play / 3600, 10);
  tier('keep', [1, 8, 24, 48], 'Jefe de personal', v => `Contrata ${v} cuidadores`, () => S.stats.keeper, 5);
  tier('hyb', [1, 5, 10, 25, 50, 100, 250, 500], 'Genetista', v => `Descubre ${v} híbridos`, () => hybCount(), 10);
  tier('pets', [2, 4, 8, 12], 'Amigo de mascotas', v => `Ten ${v} mascotas`, () => Object.keys(S.pets).length, 15);
  tier('plv', [5, 10, 20, 30, 50, 75, 100], 'Leyenda', v => `Alcanza nivel de jugador ${v}`, () => S.lvl, 10);
})();
function checkAll() {
  const got = [];
  for (const a of ACH) if (!S.ach[a.id] && a.f()) { S.ach[a.id] = 1; S.brillos += a.b; passXP(50); got.push(a); }
  if (got.length) { AU.sparkle(); emit('toast', { t:got.length === 1 ? `🏆 Logro: ${got[0].n} (+${got[0].b} ✨, +0,5% ingresos)` : `🏆 ¡${got.length} logros nuevos! +${got.reduce((x, a) => x + a.b, 0)} ✨`, c:'gold' }); }
  if (S.pass.s !== seasonId()) S.pass = { s:seasonId(), xp:0, fc:{}, gc:{}, m:0 };
  if (S.mis.daily.d !== today()) refreshMissions();
  emit('check');
}

// ---------- Pase Salvaje (100% gratis) ----------
const PASS_TIERS = 100, GOLD_REQ = 10;
const tierNeed = t => 400 + 7 * t;
function passTier() { let x = S.pass.xp, t = 0; while (t < PASS_TIERS && x >= tierNeed(t)) { x -= tierNeed(t); t++; } return { t, x, need:t < PASS_TIERS ? tierNeed(t) : 1 }; }
const season = () => SEASONS[seasonId() % SEASONS.length];
function passReward(t, gold) {
  const se = season(), r = rng(seasonId() * 1000 + t * 7 + (gold ? 3 : 0))();
  const tt = t + 1;
  if (!gold) {
    if (tt === 100) return { t:'hat', id:se.hatX };
    if (tt % 10 === 0) return { t:'egg', n:2 };
    if (tt % 5 === 0) return { t:'egg', n:1 };
    if (tt % 7 === 0) return { t:'boost', n:15 };
    if (tt % 4 === 0) return { t:'piki', n:300 };
    return { t:'brillos', n:4 + Math.floor(tt / 8) };
  }
  if (tt === 1) return { t:'title', id:se.title };
  if (tt === 25) return { t:'deco', id:se.deco, n:1 };
  if (tt === 50) return { t:'theme', id:se.theme };
  if (tt === 75) return { t:'music', id:se.music };
  if (tt === 100) return { t:'deco', id:se.deco, n:3 };
  if (tt % 10 === 0) { const hs = HATS.filter(h => !h.ex); return { t:'hat', id:hs[(seasonId() * 3 + tt / 10) % hs.length].id }; }
  if (tt % 6 === 0) return { t:'egg', n:2 };
  if (tt % 9 === 0) { const xs = XDECOS.filter(d => !d.ex); return { t:'deco', id:xs[Math.floor(r * xs.length)].id, n:1 }; }
  if (tt % 4 === 0) return { t:'boost', n:30 };
  return { t:'brillos', n:8 + Math.floor(tt / 5) };
}
function grant(rw) {
  switch (rw.t) {
    case 'brillos': S.brillos += rw.n; break;
    case 'egg': S.eggs += rw.n; break;
    case 'boost': S.boost = Math.max(S.boost, now()) + rw.n * 60000; break;
    case 'piki': gain(Math.max(100, curRate() * rw.n)); break;
    case 'hat': if (!S.inv.hats.includes(rw.id)) S.inv.hats.push(rw.id); else S.brillos += 20; break;
    case 'deco': S.inv.deco[rw.id] = (S.inv.deco[rw.id] || 0) + (rw.n || 1); break;
    case 'theme': if (!S.inv.themes.includes(rw.id)) S.inv.themes.push(rw.id); else S.brillos += 20; break;
    case 'music': if (!S.inv.music.includes(rw.id)) S.inv.music.push(rw.id); else S.brillos += 20; break;
    case 'title': if (!S.inv.titles.includes(rw.id)) S.inv.titles.push(rw.id); break;
  }
}
function rwLabel(rw) {
  switch (rw.t) {
    case 'brillos': return ['✨', rw.n + ' Brillitos'];
    case 'egg': return ['🥚', rw.n + ' huevo' + (rw.n > 1 ? 's' : '')];
    case 'boost': return ['⚡', '×2 por ' + rw.n + ' min'];
    case 'piki': return ['🪙', rw.n / 60 + ' min de ingresos'];
    case 'hat': return [rw.id, (HAT[rw.id] || { n:'Accesorio' }).n];
    case 'deco': return [DECO[rw.id].e, DECO[rw.id].n + (rw.n > 1 ? ' ×' + rw.n : '')];
    case 'theme': return ['🎨', 'Tema ' + THEMES[rw.id].n];
    case 'music': return ['🎵', MUSIC[rw.id].n];
    case 'title': return ['🏷️', 'Título «' + rw.id + '»'];
  }
  return ['?', ''];
}
function claimPass(t, gold) {
  const pt = passTier(); if (t >= pt.t) return;
  const store = gold ? S.pass.gc : S.pass.fc; if (store[t]) return;
  if (gold && S.pass.m < GOLD_REQ) { emit('toast', { t:`Completa ${GOLD_REQ} misiones esta temporada para el Pase Dorado (gratis)`, c:'bad' }); return; }
  store[t] = 1; grant(passReward(t, gold)); AU.sparkle(); emit('change');
}
function claimAllPass() {
  const pt = passTier(); let n = 0;
  for (let t = 0; t < pt.t; t++) { if (!S.pass.fc[t]) { S.pass.fc[t] = 1; grant(passReward(t, 0)); n++; } if (S.pass.m >= GOLD_REQ && !S.pass.gc[t]) { S.pass.gc[t] = 1; grant(passReward(t, 1)); n++; } }
  if (n) { AU.fanfare(); emit('toast', { t:`🎁 ${n} recompensas reclamadas`, c:'good' }); emit('change'); }
}

// ---------- Bazar de Don Pepe (cosméticos con Brillitos) ----------
const BAZ_FIXED = [
  { k:'egg1', e:'🥚', n:'Huevo sorpresa', b:25, f:() => S.eggs++ },
  { k:'egg3', e:'🥚', n:'Pack 3 huevos', b:65, f:() => S.eggs += 3 },
  { k:'boost', e:'⚡', n:'Turbo ×2 (1 hora)', b:40, f:() => S.boost = Math.max(S.boost, now()) + 3600000 },
];
function bazaarStock() {
  if (S.baz.d !== today()) {
    const r = rng(hashStr(today() + S.created)); const pool = [];
    HATS.filter(h => !h.ex && h.b).forEach(h => pool.push({ k:'hat:' + h.id, b:h.b }));
    XDECOS.filter(d => !d.ex).forEach(d => pool.push({ k:'deco:' + d.id, b:d.b }));
    Object.keys(THEMES).filter(t => THEMES[t].b).forEach(t => pool.push({ k:'theme:' + t, b:THEMES[t].b }));
    Object.keys(MUSIC).filter(t => MUSIC[t].b).forEach(t => pool.push({ k:'music:' + t, b:MUSIC[t].b }));
    const st = []; while (st.length < 6 && pool.length) st.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    S.baz = { d:today(), stock:st, bought:[] };
  }
  return S.baz.stock;
}
function bazItemInfo(it) {
  const [t, id] = it.k.split(':');
  if (t === 'hat') return { e:id, n:HAT[id].n, kind:'Sombrero', owned:S.inv.hats.includes(id) };
  if (t === 'deco') return { e:DECO[id].e, n:DECO[id].n, kind:`Decoración · +${DECO[id].c} encanto`, owned:false };
  if (t === 'theme') return { e:'🎨', n:THEMES[id].n, kind:'Tema del parque', owned:S.inv.themes.includes(id) };
  return { e:'🎵', n:MUSIC[id].n, kind:'Estilo musical', owned:S.inv.music.includes(id) };
}
function buyBazaar(idx) {
  const it = S.baz.stock[idx]; if (!it || S.baz.bought.includes(idx)) return;
  const info = bazItemInfo(it); if (info.owned) return;
  if (S.brillos < it.b) { AU.err(); emit('toast', { t:'Faltan Brillitos — ¡gánalos con misiones, logros y el pase!', c:'bad' }); return; }
  S.brillos -= it.b; const [t, id] = it.k.split(':');
  grant(t === 'hat' ? { t:'hat', id } : t === 'deco' ? { t:'deco', id, n:1 } : t === 'theme' ? { t:'theme', id } : { t:'music', id });
  if (t !== 'deco') S.baz.bought.push(idx); AU.buy(); emit('toast', { t:`¡Compraste ${info.n}!`, c:'good' }); emit('change');
}
function buyFixed(k) {
  const it = BAZ_FIXED.find(x => x.k === k); if (S.brillos < it.b) { AU.err(); emit('toast', { t:'Faltan Brillitos', c:'bad' }); return; }
  S.brillos -= it.b; it.f(); AU.buy(); emit('change');
}

// ---------- guardado / copia de seguridad ----------
function save() { try { S.last = now(); localStorage.setItem(SAVE_KEY, JSON.stringify(S)); return true; } catch (e) { return false; } }
function loadLocal() { try { const t = localStorage.getItem(SAVE_KEY); return t ? normalize(JSON.parse(t)) : null; } catch (e) { return null; } }
function exportData() {
  const data = JSON.stringify(S);
  return JSON.stringify({ app:'Pikiverso', v:1, fecha:new Date().toISOString(), parque:S.name, sum:hashStr(data).toString(16), data:S }, null, 0);
}
const exportCode = () => btoa(unescape(encodeURIComponent(exportData())));
function parseBackup(text) {
  text = (text || '').trim(); let obj;
  try { obj = JSON.parse(text); } catch (e) { try { obj = JSON.parse(decodeURIComponent(escape(atob(text)))); } catch (e2) { throw new Error('No es una copia válida de Pikiverso'); } }
  if (!obj || obj.app !== 'Pikiverso' || !obj.data || !obj.data.order) throw new Error('Este archivo no es de Pikiverso');
  const ok = hashStr(JSON.stringify(obj.data)).toString(16) === obj.sum;
  return { data:normalize(obj.data), ok, fecha:obj.fecha, parque:obj.parque };
}
function setState(s) { S = window.S = s; if (has('pets') && !Object.keys(S.pets).length) { S.pets.perrito = 1; S.pet = 'perrito'; } buildUpgrades(); recalc(); refreshMissions(); }

// ---------- Mascotas ----------
const petLvl = id => S.pets[id] || 0;
function perk(t) { const p = PET[S.pet]; return p && p.perk === t ? petLvl(S.pet) : 0; }
const autoEvery = () => Math.max(3, 15 - petLvl(S.pet));
const treatCost = () => Math.max(60, (curRate() || 1) * 25);
const treatNeed = id => petLvl(id) * 3;
function grantPet(id) { if (!S.pets[id]) { S.pets[id] = 1; if (!S.pet) S.pet = id; emit('toast', { t:`🐾 ¡Nueva mascota: ${PET[id].n}!`, c:'gold' }); emit('pet'); return true; } return false; }
function buyPet(id) {
  const p = PET[id]; if (S.pets[id]) { S.pet = id; AU.pop(); emit('pet'); emit('change'); return; }
  if (S.brillos < p.b) { AU.err(); emit('toast', { t:'Faltan Brillitos — ¡gánalos jugando!', c:'bad' }); return; }
  S.brillos -= p.b; grantPet(id); S.pet = id; AU.fanfare(); emit('pet'); emit('change');
}
function buyTreats(n) { const c = treatCost() * n; if (!spend(c)) return; S.treats += n; S.treatsBought += n; AU.buy(); emit('change'); }
function feedPet(id) {
  const l = petLvl(id); if (!l || l >= 10) return;
  if (S.treats < treatNeed(id)) { AU.err(); emit('toast', { t:`Necesitas ${treatNeed(id)} 🍪 galletas`, c:'bad' }); return; }
  S.treats -= treatNeed(id); S.pets[id]++; addXP(15); passXP(40); AU.up(); emit('toast', { t:`🍪 ¡${PET[id].n} subió a nivel ${S.pets[id]}!`, c:'good' }); recalc(); emit('feed', id); emit('change');
}
// ---------- Criadero de híbridos (temporizadores reales, siguen sin conexión) ----------
const ownedSpecies = () => { const out = []; S.unlocked.forEach(k => WK[k].sp.forEach((sp, i) => { if (S.worlds[k].hab[i].l) out.push(sp[0]); })); return out; };
const hybKey = (a, b) => 'h_' + [a, b].sort().join('_');
const hybCount = () => Object.keys(S.hyb).length;
function hybName(k) {
  const [, a, b] = k.split('_'), A = SPECIES[a].n.split(' ')[0], Bn = SPECIES[b].n.split(' ')[0];
  return A.slice(0, Math.ceil(A.length / 2)) + Bn.slice(Math.floor(Bn.length / 2)).toLowerCase();
}
const hybEmoji = k => { const [, a, b] = k.split('_'); return SPECIES[a].e + SPECIES[b].e; };
function breedCost(a, b) { const A = SPECIES[a], Bs = SPECIES[b]; return Math.max(HC0(wi(A.w), A.i), HC0(wi(Bs.w), Bs.i)) * 15; }
function breedTime(a, b) { const A = SPECIES[a], Bs = SPECIES[b]; return Math.min(4 * 3600, (60 + (A.i + Bs.i) * 45 + (wi(A.w) + wi(Bs.w)) * 300) * (S.hyb[hybKey(a, b)] ? .5 : 1)); }
const nestSlotCost = () => [0, 150, 400, 900][S.nest.slots] || Infinity;
function startBreed(a, b) {
  if (a === b) { emit('toast', { t:'Elige dos especies distintas', c:'bad' }); return false; }
  if (S.nest.eggs.length >= S.nest.slots) { emit('toast', { t:'Todos los nidos están ocupados', c:'bad' }); return false; }
  if (!spend(breedCost(a, b))) return false;
  const t = breedTime(a, b); S.nest.eggs.push({ a, b, st:now(), end:now() + t * 1000 }); addXP(10); passXP(25); AU.buy(); emit('change'); return true;
}
const speedCost = e => Math.max(1, Math.ceil((e.end - now()) / 60000 / 3));
function speedBreed(i) { const e = S.nest.eggs[i]; if (!e) return; const c = speedCost(e); if (S.brillos < c) { AU.err(); emit('toast', { t:'Faltan Brillitos', c:'bad' }); return; } S.brillos -= c; e.end = now(); AU.sparkle(); emit('change'); }
function hatchBreed(i) {
  const e = S.nest.eggs[i]; if (!e || e.end > now()) return null;
  S.nest.eggs.splice(i, 1); const k = hybKey(e.a, e.b), isNew = !S.hyb[k];
  let res;
  if (Math.random() < (isNew ? .65 : .45)) { S.hyb[k] = (S.hyb[k] || 0) + 1; res = { hyb:k, isNew }; if (!isNew) S.brillos += 5; }
  else { const sk = Math.random() < .5 ? e.a : e.b, r = Math.random(), v = r < .03 ? 'r' : r < .15 ? 'g' : r < .45 ? 's' : 'n'; const d = S.dex[sk] = S.dex[sk] || {}; const nw = !d[v]; d[v] = (d[v] || 0) + 1; if (!nw) S.brillos += VARIANTS[v].dup; if (v === 'r') S.stats.rainbow++; res = { sk, v, isNew:nw }; }
  S.stats.breed = (S.stats.breed || 0) + 1; addXP(20); passXP(60); recalc(); emit('change'); return res;
}
function buyNestSlot() { const c = nestSlotCost(); if (S.brillos < c) { AU.err(); emit('toast', { t:'Faltan Brillitos', c:'bad' }); return; } S.brillos -= c; S.nest.slots++; AU.fanfare(); emit('change'); }
// ---------- Ruleta y recompensa diaria ----------
const SPIN_EVERY = 6 * 3600 * 1000;
const spinReady = () => now() >= S.spin;
function spinWheel(paid) {
  if (!paid && !spinReady()) return -1;
  if (paid) { if (S.brillos < 10) { AU.err(); emit('toast', { t:'Faltan Brillitos', c:'bad' }); return -1; } S.brillos -= 10; } else S.spin = now() + SPIN_EVERY;
  const tot = WHEEL.reduce((a, w) => a + w.w, 0); let r = Math.random() * tot, i = 0;
  for (; i < WHEEL.length; i++) { r -= WHEEL[i].w; if (r <= 0) break; }
  S.spins++; return Math.min(i, WHEEL.length - 1);
}
function grantWheel(i) { const w = WHEEL[i]; if (w.t === 'piki') gain(Math.max(100, curRate() * w.n)); else if (w.t === 'treat') S.treats += w.n; else grant(w); passXP(20); emit('change'); }
function loginCheck() {
  const t = today(); if (S.login.d === t) return null;
  const yest = (() => { const d = new Date(now() - DAY); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); })();
  const yest2 = (() => { const d = new Date(now() - 2 * DAY); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); })();
  if (S.login.d !== yest && S.login.d !== yest2) S.login.n = 0; // un día de gracia
  const day = S.login.n % 7, rw = LOGIN[day]; S.login.d = t; S.login.n++;
  if (rw.t === 'pet') { const left = PETS.filter(p => !S.pets[p.id]); if (left.length) grantPet(left[Math.floor(Math.random() * left.length)].id); else S.brillos += 80; S.eggs += 3; }
  else if (rw.t === 'treat') S.treats += rw.n; else grant(rw);
  return { day, rw };
}
function rwText(rw) { if (rw.t === 'treat') return ['🍪', rw.n + ' galletas']; if (rw.t === 'pet') return ['🐾', 'Mascota sorpresa + 3 🥚']; if (rw.t === 'piki') return ['🪙', rw.n / 60 + ' min de ingresos']; return rwLabel(rw); }

// ---------- Regalo de agradecimiento para quienes jugaron antes de la actualización ----------
function veteranGift() {
  if (!S.vPrev || S.vPrev >= 3 || S.gift3 || S.stats.play < 60) return null;
  S.gift3 = 1; const h = S.stats.play / 3600;
  const g = { hours:h, b:Math.round(Math.min(600, 40 + 30 * h)), egg:Math.min(15, 2 + Math.floor(h * 1.5)), t:Math.round(Math.min(80, 6 + 6 * h)), boost:2, pet:h >= 1 && !S.pets.gatito ? 'gatito' : null };
  S.brillos += g.b; S.eggs += g.egg; S.treats += g.t; S.boost = Math.max(S.boost, now()) + g.boost * 3600000;
  if (g.pet) S.pets.gatito = 1; if (!S.inv.hats.includes('🎖️')) S.inv.hats.push('🎖️'); if (!S.inv.titles.includes('Pionero del Pikiverso')) S.inv.titles.push('Pionero del Pikiverso');
  S.inv.deco.pionero = (S.inv.deco.pionero || 0) + 1;
  // economía v3 más justa: se conservan niveles, mundos y colección; la caja se ajusta a 6 h del nuevo ritmo
  recalc(); const cap = Math.max(1e4, curRate() * 6 * 3600); if (S.piki > cap) { g.capped = 1; S.piki = cap; }
  if (S.seeds > 300) { g.seedsCapped = S.seeds; S.seeds = 300; }
  return g;
}
