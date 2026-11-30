'use strict';
/* Micelia — lógica: salas, Brotes, recursos, plagas, incursiones, exploración, misiones, objetivos, clan, guardado */
const SAVE = 'micelia_save_v1';
let S = null;
const EV = {}; const on = (e, f) => (EV[e] = EV[e] || []).push(f); const emit = (e, a) => (EV[e] || []).forEach(f => f(a));
const now = () => Date.now();
const rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function fmt(n) { n = Math.floor(n); if (n < 1e4) return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); if (n < 1e6) return (n / 1e3).toFixed(n < 1e5 ? 1 : 0) + 'K'; return (n / 1e6).toFixed(2) + 'M'; }
function fmtT(s) { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h ? `${h}h ${m}m` : m ? `${m}m ${x}s` : `${x}s`; }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

// ---------- creación ----------
function mkBrote(o = {}) {
  const st = {}; SK.forEach(k => st[k] = o.st ? o.st[k] : ri(1, 4));
  const b = { id:S.bid++, n:o.n || pick(NAMES) + ' ' + pick(SURN), lv:o.lv || 1, xp:0, hp:0, st, room:null, hap:70, role:o.role || 'Brote', leg:o.leg || 0,
    look:{ skin:o.skin || pick(SKINS), hat:o.hat !== undefined ? o.hat : pick(['', '', 'lana', 'seta', 'flor']), hatC:pick(PALETTE), cape:pick(PALETTE), face:o.face || pick(['feliz', 'feliz', 'serio', 'guino']) },
    per:o.per || pick(Object.keys(PERSONAS)), tool:null, capeItem:null, ko:0, exp:null, quest:null, kid:o.kid || 0, tp:{}, born:now() };
  if (!o.leg && !o.kid && Math.random() < .03) { b.shiny = 1; SK.forEach(k => b.st[k] = Math.min(10, b.st[k] + 1)); }
  b.med = {}; b.bday = new Date(now()).getDay(); b.hp = maxHp(b); S.brotes.push(b); return b;
}
function newGame(clanName) {
  S = window.S = { v:1, created:now(), last:now(), clan:{ name:clanName || 'Clan de las Raíces', motto:'¡Raíces fuertes, hojas felices!', emb:{ shape:'escudo', icon:'em_hongo', c1:'#7e57c2', c2:'#ffd54f' }, lv:1, xp:0 },
    res:{ luz:80, miel:80, savia:80, tonico:3, elixir:1 }, amber:600, frag:0, rooms:[], rid:1, brotes:[], bid:1, inv:[], iid:1,
    raid:null, raidT:2400, wanderT:300, cons:{ barril:1, abono:2, te:1 }, traps:{}, rep:{}, skills:{}, flags:{}, hatsX:[], chap:0, quests:[], qid:1, cleared:{}, obj:{ done:{}, act:[] }, bellotas:1, stats:{ kills:{}, col:{} }, set:{ sfx:1, mus:1, q:'auto' }, tut:0 };
  addRoom('puerta', 0, 0, 2); addRoom('raiz', 0, 2, 1); addRoom('generador', 0, 3, 1); addRoom('nido', 0, 4, 1);
  addRoom('raiz', 1, 2, 1); addRoom('panal', 1, 3, 1); addRoom('savia', 1, 4, 1);
  const lead = mkBrote({ n:'Lumi de la Raíz', role:'Líder', hat:'corona', st:{ mus:3, vis:3, ani:5, ing:3, agi:3, suer:3 } });
  for (let i = 0; i < 5; i++) mkBrote();
  const R = S.rooms; [[lead, 'generador'], [S.brotes[1], 'generador'], [S.brotes[2], 'panal'], [S.brotes[3], 'panal'], [S.brotes[4], 'savia'], [S.brotes[5], 'savia']].forEach(([b, t]) => b.room = R.find(r => r.t === t).id);
  S.inv.push({ id:S.iid++, kind:'tool', k:'palo' }, { id:S.iid++, kind:'cape', k:'hoja' });
  refreshObj(); return S;
}
function addRoom(t, r, c, w) { const rm = { id:S.rid++, t, r, c, w, lv:1, prog:0, ready:0, rush:0, inc:null, craft:null }; S.rooms.push(rm); return rm; }

// ---------- rejilla y conexiones ----------
function grid() { const g = {}; for (const rm of S.rooms) for (let k = 0; k < rm.w; k++) g[rm.r * COLS + rm.c + k] = rm; return g; }
const roomAt = (r, c) => grid()[r * COLS + c];
const roomById = id => S.rooms.find(r => r.id === id);
function canBuild(t, r, c) {
  if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return false;
  if (ROOMS[t] && ROOMS[t].minRow && (r < ROOMS[t].minRow || S.rooms.some(x => x.t === t))) return false;
  const g = grid(); if (g[r * COLS + c]) return false;
  if (t === 'raiz') { const up = g[(r - 1) * COLS + c], dn = g[(r + 1) * COLS + c]; if ((up && up.t === 'raiz') || (dn && dn.t === 'raiz')) return true; }
  const L = c > 0 && g[r * COLS + c - 1], Rr = c < COLS - 1 && g[r * COLS + c + 1];
  return !!(L || Rr);
}
const countType = t => S.rooms.filter(r => r.t === t).reduce((a, r) => a + r.w, 0);
const roomCost = (t, r) => Math.round((ROOMS[t].cost || 100) * Math.pow(1.35, countType(t)) * layerOf(r).cost / 5) * 5;
const maxLv = rm => rm.t === 'puerta' ? 5 : rm.t === 'raiz' ? 1 : 3;
const upCost = rm => rm.t === 'puerta' ? [0, 400, 1600, 5000, 15000][rm.lv] || Infinity : Math.round((ROOMS[rm.t].cost || 100) * rm.w * [0, 2.5, 6][rm.lv] / 5) * 5 || Infinity;
function build(t, r, c) {
  const D = ROOMS[t]; if (pop() < (D.pop || 0)) { emit('toast', { t:`Necesitas ${D.pop} Brotes`, c:'bad' }); return null; }
  if (!canBuild(t, r, c)) return null; const cost = roomCost(t, r);
  if (S.amber < cost) { emit('toast', { t:'Falta ámbar', c:'bad' }); AU.err(); return null; }
  S.amber -= cost; let rm = addRoom(t, r, c, 1); stat('built_' + t); mergeAround(rm); clanXP(8);
  if (Math.random() < layerOf(r).risk * .25 && t !== 'raiz') startIncident(rm, pick(LAYER_PESTS[LAYERS.indexOf(layerOf(r))] || ['termita']));
  guardianFor(rm); AU.build(); emit('rooms', { built:rm.id }); return rm;
}
function mergeAround(rm) {
  if (rm.t === 'raiz' || rm.t === 'puerta') return;
  for (let pass = 0; pass < 2; pass++) for (const o of S.rooms) {
    if (o === rm || o.t !== rm.t || o.lv !== rm.lv || o.r !== rm.r || o.w + rm.w > 3) continue;
    if (o.c + o.w === rm.c || rm.c + rm.w === o.c) { rm.c = Math.min(o.c, rm.c); rm.w += o.w; rm.prog = Math.max(rm.prog, o.prog); S.brotes.forEach(b => { if (b.room === o.id) b.room = rm.id; }); S.rooms.splice(S.rooms.indexOf(o), 1); stat('merged'); if (rm.w === 3) stat('merge3_' + rm.t); break; }
  }
}
function upgrade(rm) {
  if (rm.lv >= maxLv(rm)) return; const c = upCost(rm);
  if (S.amber < c) { emit('toast', { t:'Falta ámbar', c:'bad' }); AU.err(); return; }
  S.amber -= c; rm.lv++; stat('upgrades'); if (rm.lv === 3) stat('lv3_' + rm.t); mergeAround(rm); clanXP(10); AU.up(); emit('rooms');
}
function demolish(rm) {
  if (ROOMS[rm.t].fixed || workers(rm).length || rm.inc) return false;
  if (rm.t === 'raiz') { const g = grid(); const below = g[(rm.r + 1) * COLS + rm.c], beside = [g[rm.r * COLS + rm.c - 1], g[rm.r * COLS + rm.c + 1]].some(Boolean); if (below || beside) { emit('toast', { t:'Esta raíz sostiene otras salas', c:'bad' }); return false; } }
  S.rooms.splice(S.rooms.indexOf(rm), 1); S.amber += Math.round(roomCost(rm.t, rm.r) * .3); emit('rooms'); return true;
}
// orden en que avanzan los invasores: desde la puerta, sala por sala
function roomPath() {
  const g = grid(), start = S.rooms.find(r => r.t === 'puerta'), seen = new Set([start.id]), out = [start], q = [start];
  while (q.length) {
    const rm = q.shift(), nb = [];
    nb.push(g[rm.r * COLS + rm.c - 1], g[rm.r * COLS + rm.c + rm.w]);
    if (rm.t === 'raiz') nb.push(g[(rm.r + 1) * COLS + rm.c], g[(rm.r - 1) * COLS + rm.c]);
    for (const n of nb) if (n && !seen.has(n.id) && (rm.t !== 'raiz' || n.t === 'raiz' || n.r === rm.r)) { if (n.r !== rm.r && (n.t !== 'raiz' || rm.t !== 'raiz')) continue; seen.add(n.id); out.push(n); q.push(n); }
  }
  return out;
}

// ---------- Brotes ----------
const adults = () => S.brotes.filter(b => !b.kid);
const pop = () => S.brotes.length;
const POP_MAX = 200;
const kidsGrowing = () => S.brotes.filter(b => b.kid).length, kidCap = () => 2 + Math.floor(pop() / 40);
const popCap = () => Math.min(POP_MAX, S.rooms.filter(r => r.t === 'nido').reduce((a, r) => a + r.w * (6 + 2 * (r.lv - 1)), 0));
const gearB = b => { const c = b.capeItem && invItem(b.capeItem); return c ? CAPE[c.k].b : {}; };
const statOf = (b, k) => Math.min(17, b.st[k] + (gearB(b)[k] || 0));
const toolDmg = b => { const t = b.tool && invItem(b.tool); return t ? TOOL[t.k].dmg : 0; };
const maxHp = b => (80 + b.lv * 8 + statOf(b, 'mus') * 2) * (b.per === 'gloton' ? 1.3 : 1);
const xpNeed = b => b.lv * 40;
const home = b => !b.exp && !b.quest;
const workers = rm => S.brotes.filter(b => b.room === rm.id && home(b) && !b.kid);
const capOf = rm => (ROOMS[rm.t].cap || 0) * rm.w;
const invItem = id => S.inv.find(i => i.id === id);
function giveXP(b, n) {
  if (b.lv >= 50) return; b.xp += n * (evOn('xp') ? 2 : 1);
  while (b.lv < 50 && b.xp >= xpNeed(b)) { b.xp -= xpNeed(b); b.lv++; b.hp = maxHp(b); stat('lvups'); if (b.lv >= 20) medal(b, 'veterano'); emit('toast', { i:'up', t:`${b.n} subió a nivel ${b.lv}`, c:'good' }); }
}
function assign(b, rm) {
  if (!b || b.kid || !home(b)) return false;
  if (rm) { if (rm.t === 'raiz') return false; const w = workers(rm).filter(x => x !== b); if (rm.t !== 'puerta' && w.length >= capOf(rm)) { emit('toast', { t:'La sala está llena', c:'bad' }); return false; } if (rm.t === 'puerta' && w.length >= 4) { emit('toast', { t:'La puerta admite 4 guardias', c:'bad' }); return false; } }
  b.room = rm ? rm.id : null; stat('assigns'); AU.pop(); emit('brotes'); return true;
}
// el mejor sitio para cada Brote según su talento
function bestRoomFor(b) { let best = null, bv = -1; for (const rm of S.rooms) { const D = ROOMS[rm.t]; if (!D.stat || rm.t === 'raiz') continue; if (workers(rm).filter(x => x !== b).length >= capOf(rm)) continue; const v = statOf(b, D.stat) + (D.res ? 1 : 0); if (v > bv) { bv = v; best = rm; } } return best; }
function autoAssign() { let n = 0;
  if (pop() < popCap()) { const nid = S.rooms.find(r => r.t === 'nido' && workers(r).length < 2); if (nid) { const c = adults().filter(b => home(b) && !b.ko && (!b.room || !ROOMS[roomById(b.room).t].res || workers(roomById(b.room)).length > 1)).sort((a, b) => statOf(b, 'ani') - statOf(a, 'ani')).slice(0, 2 - workers(nid).length); c.forEach(b => { b.room = nid.id; n++; }); } } adults().filter(b => home(b) && !b.room).forEach(b => { const rm = bestRoomFor(b); if (rm) { b.room = rm.id; n++; } }); emit('brotes'); return n; }

// ---------- recursos ----------
function caps() {
  const c = { luz:100, miel:100, savia:100, tonico:5, elixir:3, inv:10 }, am = 1 + sk('alm') * .06;
  for (const rm of S.rooms) { const D = ROOMS[rm.t], m = rm.w * rm.lv * (rm.spec === 'alm' ? 2 : 1); if (D.res && c[D.res] !== undefined) c[D.res] += (D.res === 'tonico' || D.res === 'elixir') ? 4 * m : 60 * m; if (rm.t === 'almacen') { c.luz += 80 * m; c.miel += 80 * m; c.savia += 80 * m; c.tonico += 2 * m; c.elixir += 2 * m; c.inv += 6 * m; } }
  ['luz', 'miel', 'savia', 'tonico', 'elixir'].forEach(k => c[k] = Math.round(c[k] * am)); return c;
}
function addRes(k, n) { const c = caps(); S.res[k] = clamp(S.res[k] + n, 0, c[k]); }
const powerOn = () => S.res.luz > 0;
const legendBonus = () => { const s = S.rooms.find(r => r.t === 'santuario' && workers(r).length); return s ? Math.min(.5, S.brotes.filter(b => b.lv >= 10).length * .01) : 0; };
function cycleTime(rm) { const D = ROOMS[rm.t], sum = workers(rm).reduce((a, b) => a + statOf(b, D.stat), 0); return D.cyc / (1 + .06 * sum) / (1 + layerOf(rm.r).bonus) / (1 + legendBonus()) / clanBonus() / evBonus(D.res) / roomPerBonus(rm) / (1 + sk('prod') * .03) / (D.res === 'luz' ? 1 + repLv(S.rep.luciernagas) * .04 : 1) / (S.flags.focusEnd > now() ? 1.5 : 1) / (rm.spec === 'vel' ? 1.25 : 1) / frBonus(rm) / (evOn('leak') && LAYERS.indexOf(layerOf(rm.r)) === 1 && D.res !== 'savia' ? .85 : 1) / (1 + Math.min(.3, (S.sabios || 0) * .01) + museumBonus() + albumBonus()); }
function cycleAmount(rm) { const D = ROOMS[rm.t], w = workers(rm), hap = w.length ? w.reduce((a, b) => a + b.hap, 0) / w.length : 50; return Math.max(1, Math.round(D.base * rm.w * (1 + .5 * (rm.lv - 1)) * (.75 + hap / 200))); }
const clanHap = () => { const a = adults(); return a.length ? a.reduce((x, b) => x + b.hap, 0) / a.length : 0; };
function collect(rm) {
  if (!rm.ready) return 0; const D = ROOMS[rm.t]; let n = cycleAmount(rm); const n0 = n;
  if (rm.readyAt && now() - rm.readyAt < 30000) S.hstreak = (S.hstreak || 0) + 1; else S.hstreak = 0;
  n = Math.round(n * (1 + Math.min(.2, (S.hstreak || 0) * .01)) * (rm.bonus || 1)); rm.bonus = 0; if (Math.random() < .03) { n *= 3; stat('golden'); emit('golden', rm); emit('toast', { i:'star', t:`¡Cosecha dorada en ${D.n}! ×3`, c:'gold' }); } addRes(D.res, n); rm.ready = 0; rm.prog = 0; rm.rush = Math.max(0, rm.rush - 1);
  const amb = Math.ceil((n0 * .25 + rm.lv) * (evOn('amber') ? 1.5 : 1) * (S.flags.imanEnd > now() ? 1.5 : 1)); S.amber += amb; stat('amberEarned', amb); S.stats.col[D.res] = (S.stats.col[D.res] || 0) + n; stat('collects');
  workers(rm).forEach(b => { giveXP(b, 4 + n * .3); b.hap = Math.min(100, b.hap + 1); });
  return { n, amb, res:D.res };
}
function collectAllOf(res) { let tot = 0, amb = 0; S.rooms.filter(r => r.ready && ROOMS[r.t].res === res).forEach(r => { const c = collect(r); tot += c.n; amb += c.amb; }); AU.coin(); emit('rooms'); return { tot, amb }; }
function rush(rm) {
  const D = ROOMS[rm.t]; if (!D.res || rm.ready || rm.inc || !workers(rm).length) return null;
  const w = workers(rm), avg = w.reduce((a, b) => a + statOf(b, D.stat) + statOf(b, 'suer') * .5, 0) / w.length, fail = clamp(.55 - avg * .035 + rm.rush * .12, .05, .9);
  rm.rush++; stat('rush');
  if (Math.random() < fail) { startIncident(rm, pick(LAYER_PESTS[LAYERS.indexOf(layerOf(rm.r))] || ['termita'])); AU.alarm(); return { ok:false, fail }; }
  rm.prog = 1; rm.ready = 1; rm.readyAt = now(); rm.bonus = 1.5; stat('rushOk'); w.forEach(b => { giveXP(b, 10); b.hap = Math.min(100, b.hap + 3); }); S.amber += 10 * rm.lv; AU.up(); emit('rooms'); return { ok:true, fail };
}
const rushFail = rm => { const D = ROOMS[rm.t], w = workers(rm); if (!w.length) return 1; const avg = w.reduce((a, b) => a + statOf(b, D.stat) + statOf(b, 'suer') * .5, 0) / w.length; return clamp(.55 - avg * .035 + rm.rush * .12, .05, .9); };

// ---------- plagas e incursiones ----------
const foeMult = () => 1 + pop() / 60 + Math.max(0, S.clan.lv - 1) * .04;
function mkFoe(k) { const F = FOES[k], m = foeMult(); return { k, hp:F.hp * m, max:F.hp * m, atk:F.atk * Math.sqrt(m) }; }
function startIncident(rm, k) {
  if (rm.inc || rm.t === 'raiz') return; const n = k === 'termita' ? 3 : k === 'sombra' ? 1 : 2;
  rm.inc = { foes:Array.from({ length:n }, () => mkFoe(k)), spread:30, solo:0 }; stat('incidents'); emit('toast', { i:'alert', t:`¡${FOES[k].n} en ${ROOMS[rm.t].n}!`, c:'bad' }); emit('rooms');
}
function useElixir(rm) { if (!rm.inc || S.res.elixir < 1) return false; S.res.elixir--; rm.inc.foes.forEach(f => f.hp -= f.max * .6); AU.up(); stat('elixirs'); return true; }
function fightRoom(rm, foes, dt) {
  const ws = workers(rm).filter(b => !b.ko); if (!foes.length) return ws.length;
  if (ws.length) {
    const isRaid = !!(S.raid && S.raid.foes === foes), form = isRaid ? FORMS[S.form || 'eq'] : FORMS.eq, amb = isRaid && S.raid.ambush > 0 ? 1.5 : 1, bro = ws.some(x => ws.some(y => x !== y && frOf(x, y) >= 50)) ? 1.1 : 1;
    let dmg = ws.reduce((a, b) => a + (3 + toolDmg(b) * 1.2 + statOf(b, 'mus') * .4 + b.lv * .1) * (per(b, 'valiente') ? 1.25 : per(b, 'miedoso') ? .8 : 1), 0) * dt * (1 + sk('def') * .06) * form.dmg * amb * bro;
    if (foes[0] && FOES[foes[0].k].fire) dmg = (ws.length * 3.5 + ws.reduce((a, b) => a + statOf(b, 'agi') * .2, 0)) * dt;
    while (dmg > 0 && foes.length) { const f = foes[0], d = Math.min(dmg, f.hp); f.hp -= d; dmg -= d; if (f.hp <= .01) { foes.shift(); S.stats.kills[f.k] = (S.stats.kills[f.k] || 0) + 1; S.amber += ri(3, 9) * (evOn('eclipse') ? 3 : evOn('hunt') ? 2 : 1); ws.forEach(b => { b.kills = (b.kills || 0) + 1; if (b.kills >= 20) medal(b, 'guardian'); }); if (f.week) { stat('wboss'); S.amber += 3000; S.bellotas += 2; addItem(Math.random() < .5 ? 'tool' : 'cape', 2); diary('trophy', '¡El clan venció a la Sombra de la semana!'); emit('toast', { i:'trophy', t:'¡Venciste a la Sombra de la semana! Botín legendario', c:'gold' }); } if (f.k === 'guardian') { stat('guard' + f.layer); S.amber += 300 * f.layer; S.bellotas++; addItem(Math.random() < .5 ? 'tool' : 'cape', 2); emit('toast', { i:'trophy', t:`¡Venciste al ${GUARDIANS[f.layer]}! Botín legendario y bellota`, c:'gold' }); } ws.forEach(b => giveXP(b, 6)); AU.hit(); } }
    for (const f of foes) { const t = pick(ws), d = f.atk * dt * (isRaid ? form.take : 1) * (1 - Math.min(.5, statOf(t, 'agi') * .02 + (per(t, 'miedoso') ? .15 : 0))) * (S.raid && S.raid.foes === foes ? 1 - Math.min(.4, (S.traps.red || 0) * .08) : 1); emit('dmg', { rm:rm.id, n:d / dt, me:1 }); t.hp -= d; if (t.hp <= 0) { t.hp = 0; t.ko = 1; stat('ko'); emit('toast', { i:'hap0', t:`${t.n} se desmayó`, c:'bad' }); } }
  }
  return ws.length;
}
function endFight(rm) { workers(rm).filter(b => b.ko).forEach(b => { b.ko = 0; b.hp = Math.round(maxHp(b) * .3); }); }
function startRaid() {
  const a = pick(RIVAL_A), name = 'Clan de los ' + a + ' ' + pick(RIVAL_B), k = pop() >= 30 && Math.random() < .25 ? 'sombra' : a === 'Avispas' ? 'avispa' : 'escarabajo';
  const def = adults().map(b => 3 + toolDmg(b) * 1.2 + statOf(b, 'mus') * .4 + b.lv * .1).sort((a, b) => b - a).slice(0, 6).reduce((a, b) => a + b, 0);
  const n = k === 'sombra' ? 1 : clamp(Math.round(def / 14), 2, 6);
  const door = S.rooms.find(r => r.t === 'puerta'), vig = S.rooms.filter(r => r.t === 'vigia').reduce((x, r) => x + workers(r).length * r.lv, 0);
  const sh = S.flags.shield ? 1.5 : 1; S.flags.shield = 0;
  S.raid = { choice:1, ct:0, ambush:0, name, emb:{ shape:pick(EMB_SHAPES).k, icon:pick(['em_espadas', 'em_llama', 'em_luna', 'em_abeja', 'em_escudo', 'em_corona']), c1:pick(PALETTE), c2:pick(PALETTE) }, foes:Array.from({ length:n }, () => mkFoe(k)), door:(150 * door.lv) * (1 + vig * .25) * sh, doorMax:(150 * door.lv) * (1 + vig * .25) * sh, at:door.id, path:roomPath().map(r => r.id), step:0, stolen:0, t:0, ko0:stat('ko', 0) };
  stat('raids'); AU.alarm(); emit('toast', { i:'sword', t:`¡Incursión del ${name}!`, c:'bad' }); emit('raid');
}
function raidTick(dt) {
  const R = S.raid; if (!R) return; if (R.choice) { R.ct = (R.ct || 0) + dt; if (R.ct > 20) { R.choice = 0; emit('raid'); } else return; } R.t += dt; const rm = roomById(R.at);
  if (!rm) { R.step++; R.at = R.path[R.step]; if (!R.at) return raidEnd(false); return; }
  if (R.door > 0) { // golpean la puerta mientras los guardias pelean desde dentro
    if (R.ambush > 0) R.ambush -= dt; R.door -= R.foes.reduce((a, f) => a + f.atk, 0) * dt * .8 * FORMS[S.form || 'eq'].door * (1 - Math.min(.4, (S.traps.red || 0) * .08)); if (S.traps.pinchos && R.foes[0]) { R.foes[0].hp -= S.traps.pinchos * 4 * dt; if (R.foes[0].hp <= 0) R.foes.shift(); } fightRoom(rm, R.foes, dt); if (!R.foes.length) return raidEnd(true); return;
  }
  const alive = fightRoom(rm, R.foes, dt); if (!R.foes.length) { endFight(rm); return raidEnd(true); }
  R.stay = (R.stay || 0) + dt;
  if (!alive && R.stay > 3 || R.stay > 25) { const take = Math.round(S.amber * .03); S.amber -= take; R.stolen += take; endFight(rm); R.stay = 0; R.step++; R.at = R.path[R.step]; if (!R.at) return raidEnd(false); emit('raid'); }
}
function raidEnd(win) {
  const R = S.raid; S.raid = null; S.raidT = rnd(2400, 4200);
  if (win) { S.wstreak = (S.wstreak || 0) + 1; S.stats.bestStreak = Math.max(S.stats.bestStreak || 0, S.wstreak); const amb = Math.round((80 + pop() * 8 + R.stolen) * (1 + Math.min(.5, (S.wstreak - 1) * .1))); S.amber += amb; if (S.wstreak % 5 === 0) { addItem(Math.random() < .5 ? 'tool' : 'cape', 1); emit('toast', { i:'gift', t:`Racha de ${S.wstreak} victorias: objeto raro garantizado`, c:'gold' }); } if (S.wstreak >= 3) S.counter = 1; diary('trophy', `Victoria contra el ${R.name} (racha ${S.wstreak})`); S.frag += ri(5, 20); stat('raidsWon'); if (stat('ko', 0) === R.ko0) { stat('raidsPerfect'); S.bellotas++; emit('toast', { i:'shield', t:'¡Defensa perfecta! +1 bellota', c:'gold' }); } clanXP(40); if (Math.random() < .3) addItem(Math.random() < .5 ? 'tool' : 'cape', Math.random() < .2 ? 1 : 0); emit('toast', { i:'trophy', t:`¡Victoria contra el ${R.name}! +${amb} de ámbar`, c:'gold' }); AU.fanfare(); }
  else { S.wstreak = 0; emit('toast', { i:'alert', t:`El ${R.name} se fue con ${R.stolen} de ámbar`, c:'bad' }); }
  S.rooms.forEach(endFight); emit('raid'); emit('rooms');
}
function sendDefenders() {
  const R = S.raid; if (!R) return 0; const rm = roomById(R.at); if (!rm) return 0;
  const room = workers(rm).length, free = capOf(rm) - room + (rm.t === 'puerta' ? 4 : 0);
  const cands = adults().filter(b => home(b) && !b.ko && b.room !== rm.id).sort((a, b) => (toolDmg(b) * 3 + statOf(b, 'mus') + b.lv) - (toolDmg(a) * 3 + statOf(a, 'mus') + a.lv)).slice(0, Math.max(0, free));
  cands.forEach(b => b.room = rm.id); emit('brotes'); return cands.length;
}

// ---------- objetos ----------
function addItem(kind, r) { if (S.inv.length >= caps().inv) { S.amber += 50 * (r + 1); emit('toast', { t:'Inventario lleno: vendido por ámbar' }); return null; } const pool = (kind === 'tool' ? TOOLS : CAPES).filter(x => x.r === r); const it = { id:S.iid++, kind, k:pick(pool).k }; S.inv.push(it); if (r === 2) { S.museum = S.museum || []; if (!S.museum.includes(it.k)) { S.museum.push(it.k); diary('museum', `Nueva pieza en el museo: ${(kind === 'tool' ? TOOL : CAPE)[it.k].n}`); } } return it; }
const itemDef = it => it.kind === 'tool' ? TOOL[it.k] : CAPE[it.k];
const ownerOf = it => S.brotes.find(b => b.tool === it.id || b.capeItem === it.id);
function equip(b, it) { if (!it) return; const o = ownerOf(it); if (o) { if (it.kind === 'tool') o.tool = null; else o.capeItem = null; } if (it.kind === 'tool') b.tool = it.id; else b.capeItem = it.id; stat('equips'); AU.pop(); emit('brotes'); }
function unequip(b, kind) { if (kind === 'tool') b.tool = null; else b.capeItem = null; emit('brotes'); }
function scrap(it) { if (ownerOf(it)) return; S.inv.splice(S.inv.indexOf(it), 1); S.frag += [4, 12, 35][itemDef(it).r]; AU.pop(); emit('brotes'); }
const CRAFT = [{ frag:15, amber:40, t:120 }, { frag:50, amber:220, t:480 }, { frag:150, amber:900, t:1800 }];
function startCraft(rm, tier) { const C = CRAFT[tier]; if (!workers(rm).length) { emit('toast', { t:'Asigna un artesano', c:'bad' }); return; } if (S.frag < C.frag || S.amber < C.amber) { emit('toast', { t:'Faltan fragmentos o ámbar', c:'bad' }); AU.err(); return; } S.frag -= C.frag; S.amber -= C.amber; const sum = workers(rm).reduce((a, b) => a + statOf(b, ROOMS[rm.t].stat), 0); const fz = S.rooms.some(x => x.t === 'forja' && workers(x).length) ? 2 : 1; rm.craft = { tier, end:now() + C.t * 1000 / (1 + .05 * sum) / fz / (evOn('craft') ? 2 : 1), st:now(), up:fz > 1 && Math.random() < .25 }; AU.build(); emit('rooms'); }
function finishCraft(rm) { if (!rm.craft || rm.craft.end > now()) return null; const it = addItem(rm.t === 'taller' ? 'tool' : 'cape', Math.min(2, rm.craft.tier + (rm.craft.up ? 1 : 0))); workers(rm).forEach(b => { b.crafted = (b.crafted || 0) + 1; if (b.crafted >= 5) medal(b, 'artesano'); }); stat('craft' + rm.craft.tier); rm.craft = null; workers(rm).forEach(b => giveXP(b, 20)); AU.fanfare(); emit('rooms'); return it; }

// ---------- Exploración del Bosque Gigante ----------
function explore(b, ton, zone = 0, mate = null) { if (!home(b) || b.kid) return; if (!EXP_ZONES[zone] || S.clan.lv < EXP_ZONES[zone].lv) zone = 0; ton = Math.min(ton, S.res.tonico); S.res.tonico -= ton; b.room = null; const extra = S.flags.raciones ? 60 : 0; S.flags.raciones = 0; const m = mate && S.brotes.find(x => x.id === mate && home(x) && !x.kid && x !== b); if (m) { m.room = null; m.exp = { follow:b.id, st:now() }; stat('pairExp'); } stat('zone' + zone); b.exp = { z:zone, mate:m ? m.id : 0, nextQ:now() + 20 * 60000, noItem:0, st:now(), last:now(), hp:b.hp + extra + (m ? m.hp * .5 : 0), log:[{ t:now(), m:`${b.n}${m ? ' y ' + m.n.split(' ')[0] : ''} sale${m ? 'n' : ''} hacia ${EXP_ZONES[zone].n} con ${ton} tónicos.` }], loot:{ amber:0, frag:0, items:[] }, ton, ret:0, map:S.flags.mapa ? 1 : 0 }; S.flags.mapa = 0; stat('explores'); AU.whoosh(); emit('brotes'); }
function expStep(b) {
  const E = b.exp, mins = (E.last - E.st) / 60000, L = (m, x) => { E.log.push({ t:E.last, m, x }); if (E.log.length > 60) E.log.shift(); };
  const r = Math.random(), su = statOf(b, 'suer'), pf = 1 + mins / 120;
  const Z = EXP_ZONES[E.z || 0], lm = (per(b, 'curioso') ? 1.3 : 1) * (1 + sk('exp') * .08) * (evOn('exp') ? 2 : 1) * (E.map ? 2 : 1) * Z.loot * (E.mate ? 1.3 : 1) * (1 + Math.min(.25, (S.crickets || 0) * .05));
  E.noItem = (E.noItem || 0) + 1; const force = E.noItem >= 60;
  if (!E.q && E.last >= (E.nextQ || Infinity)) { E.q = { i:Math.floor(Math.random() * EXP_CHOICES.length), t:E.last }; E.nextQ = E.last + 20 * 60000; L('Algo en el camino: ' + EXP_CHOICES[E.q.i].q, 'q'); emit('expq', b); }
  if (E.q && E.last - E.q.t > 10 * 60000) expChoose(b, 'b');
  if (Math.random() < .05 * Z.item) { const it = pick(ALBUM); S.album = S.album || {}; const nw = !S.album[it.k]; S.album[it.k] = (S.album[it.k] || 0) + 1; L(`Pieza de colección: ${it.n}${nw ? ' (¡nueva!)' : ''}`, nw ? 'rare' : 0); if (nw) stat('albumNew'); }
  if (r < .2 + su * .01) { const a = Math.round(rnd(5, 18) * pf * lm); E.loot.amber += a; L(`${pick(EXP_LOG.amber)} (+${a} ámbar)`); }
  else if (r < .36 + su * .01) { const f = Math.round(ri(2, 6) * lm); E.loot.frag += f; L(`${pick(EXP_LOG.frag)} (+${f} fragmentos)`); }
  else if (force || r < .36 + (.025 + su * .004) * Z.item) { E.noItem = 0; const kind = Math.random() < .5 ? 'tool' : 'cape', rr = Math.random() < .04 + mins / 3000 ? 2 : Math.random() < .25 + su * .02 ? 1 : 0, pool = (kind === 'tool' ? TOOLS : CAPES).filter(x => x.r === rr), k = pick(pool).k; E.loot.items.push({ kind, k }); L(`${pick(EXP_LOG.item)}: ${(kind === 'tool' ? TOOL : CAPE)[k].n} (${RARITY[rr].n})`, rr >= 1 ? 'rare' : 0); stat('expItems'); }
  else if (r < .5 - statOf(b, 'agi') * .006) { const w = pick(WILD.slice(0, 2 + Math.min(3, Math.floor(mins / 60)))), d = Math.max(2, Math.round((w.hp * .3 * pf * Z.danger - statOf(b, 'mus') - toolDmg(b)) * (E.mate ? .6 : 1))); E.hp -= d; L(`${pick(EXP_LOG.fight)} ${w.n}. Ganó, pero perdió ${d} de salud.`); giveXP(b, 8); }
  else if (Math.random() < .3) L(pick(EXP_LOG.calm) + '.');
  if (E.hp < maxHp(b) * .35 && E.ton > 0) { E.ton--; E.hp = Math.min(maxHp(b), E.hp + maxHp(b) * .5); L('Se tomó un tónico.'); }
  if (E.hp <= 0) { E.hp = 1; L('¡Se desmayó! Unos grillos lo llevan de vuelta a casa.'); recall(b); }
  stat('expMin'); b.expMin = (b.expMin || 0) + 1; if (b.expMin >= 600) medal(b, 'trotamundos');
}
function recall(b) { const E = b.exp; if (!E || E.ret) return; E.ret = now() + Math.max(30000, (now() - E.st) / 2); E.log.push({ t:now(), m:'Emprende el regreso a casa.' }); emit('brotes'); }
function expArrive(b) {
  const E = b.exp, L = E.loot; S.amber += L.amber; S.frag += L.frag; S.res.tonico = Math.min(caps().tonico, S.res.tonico + E.ton);
  L.items.forEach(i => { if (S.inv.length < caps().inv) S.inv.push({ id:S.iid++, kind:i.kind, k:i.k }); else S.amber += 40; });
  b.hp = Math.max(1, Math.min(maxHp(b), E.hp)); giveXP(b, Math.round((E.ret - E.st) / 60000 * 2)); b.exp = null;
  if (E.mate) { const m = S.brotes.find(x => x.id === E.mate); if (m) { m.exp = null; m.hp = Math.max(1, Math.min(maxHp(m), m.hp)); giveXP(m, Math.round((E.ret - E.st) / 60000 * 1.5)); frAdd(b, m, 25); } }
  const bf = bestFriend(b); if (bf) bf.hap = Math.min(100, bf.hap + 15);
  emit('toast', { i:'explore', t:`${b.n} volvió: +${L.amber} ámbar, +${L.frag} fragmentos ${L.items.length ? '+' + L.items.length + ' objetos' : ''}`, c:'gold' }); emit('brotes');
  return L;
}
// ---------- Misiones ----------
const placeOpen = i => i === -1 ? !!S.counter : i === 0 || !!S.cleared[PLACES[i - 1].k];
const teamPower = team => team.reduce((a, b) => a + b.lv * 2 + statOf(b, 'mus') + statOf(b, 'agi') + statOf(b, 'vis') * .5 + toolDmg(b) * 3, 0);
const placePower = P => FOES[P.foe[0]].hp * P.foe[1] * .1 + P.lv * 7;
const winChance = (team, P) => clamp(.5 + (teamPower(team) - placePower(P)) / placePower(P) * .7, .08, .97);
function startQuest(pi, ids) {
  if (pi === -1 && !S.counter) return null; const P = pi === -1 ? ASALTO : PLACES[pi], team = ids.map(id => S.brotes.find(b => b.id === id)).filter(b => b && home(b) && !b.kid);
  if (!team.length || team.length > P.team) return null;
  if (pi === -1) S.counter = 0; const q = { id:S.qid++, p:pi, team:team.map(b => b.id), st:now(), end:now() + P.min * 60000, ch:winChance(team, P) }; team.forEach(b => { b.quest = q.id; b.room = null; }); S.quests.push(q); stat('quests'); AU.whoosh(); emit('brotes'); return q;
}
function finishQuest(q) {
  const P = q.p === -1 ? ASALTO : PLACES[q.p], team = q.team.map(id => S.brotes.find(b => b.id === id)).filter(Boolean), win = Math.random() < q.ch, first = !S.cleared[P.k];
  const m = win ? (first ? 1.5 : 1) : .3, out = { win, amber:Math.round(P.rw.amber * m), frag:Math.round(P.rw.frag * m), items:[], first:first && win };
  S.amber += out.amber; S.frag += out.frag;
  if (win && P.rw.item !== undefined) { const it = addItem(Math.random() < .5 ? 'tool' : 'cape', P.rw.item); if (it) out.items.push(it); }
  if (win) { S.cleared[P.k] = (S.cleared[P.k] || 0) + 1; stat('questsWon'); clanXP(30); if (first && pi_last(q.p)) S.bellotas++; }
  team.forEach(b => { b.quest = null; giveXP(b, win ? 40 + P.lv * 8 : 15); b.hp = win ? b.hp : Math.max(1, b.hp * .5); });
  S.quests.splice(S.quests.indexOf(q), 1); emit('brotes'); return { P, out, team };
}
const pi_last = i => i >= 3;

// ---------- clan y estadísticas ----------
function stat(k, add = 1) { S.stats[k] = (S.stats[k] || 0) + add; return S.stats[k]; }
const clanNeed = () => S.clan.lv * 150;
function clanXP(n) { n *= S.flags && S.flags.bannerEnd > now() ? 1.5 : 1; S.clan.xp += n; while (S.clan.xp >= clanNeed()) { S.clan.xp -= clanNeed(); S.clan.lv++; S.bellotas++; emit('toast', { i:'star', t:`¡El clan sube a nivel ${S.clan.lv}! +1 bellota sorpresa`, c:'gold' }); AU.fanfare(); } }
// Bellota sorpresa: SOLO se gana jugando (objetivos, niveles de clan, misiones)
function openBellota() {
  if (S.bellotas < 1) return null; S.bellotas--; const out = [];
  for (let i = 0; i < 4; i++) {
    const r = Math.random();
    if (r < .3) { const a = ri(80, 300) * (1 + S.clan.lv * .1); S.amber += Math.round(a); out.push({ e:'ambar', t:Math.round(a) + ' ámbar' }); }
    else if (r < .5) { const k = pick(['luz', 'miel', 'savia']); addRes(k, caps()[k]); out.push({ e:RES[k].e, t:RES[k].n + ' al máximo' }); }
    else if (r < .65) { const f = ri(15, 60); S.frag += f; out.push({ e:'frag', t:f + ' fragmentos' }); }
    else if (r < .9 || (S.flags.ring && i === 3)) { const rr = S.flags.ring ? (S.flags.ring = 0, 2) : Math.random() < .12 ? 2 : Math.random() < .4 ? 1 : 0, it = addItem(Math.random() < .5 ? 'tool' : 'cape', rr); if (it) out.push({ e:it.kind, t:itemDef(it).n, r:rr }); }
    else if (pop() < popCap()) { const L = LEGENDS.find(l => !S.brotes.some(b => b.n === l.n)); if (L && Math.random() < .35) { const b = mkBrote({ n:L.n, st:L.st, hat:L.hat, role:L.role, leg:1, lv:5 }); stat('legends'); out.push({ e:'star', t:'¡Brote legendario: ' + b.n + '!', r:2 }); } else { const b = mkBrote(); SK.forEach(k => b.st[k] += ri(0, 3)); out.push({ e:'seed', t:'Nuevo Brote: ' + b.n }); } }
    else { S.res.tonico = Math.min(caps().tonico, S.res.tonico + 3); out.push({ e:'tonico', t:'3 tónicos' }); }
  }
  stat('bellotas'); AU.fanfare(); emit('brotes'); return out;
}

// ---------- tick principal ----------
let objT = 0;
function tick(dt, offline) {
  const P = powerOn(), A = adults().filter(home);
  // consumo (sin conexión es más suave y nunca deja al clan en cero)
  const cm = offline ? .5 : 1, floor = offline ? 10 : 0;
  const luzUse = S.rooms.reduce((a, r) => a + (r.t === 'raiz' || r.t === 'puerta' || r.t === 'generador' ? 0 : .006 * r.w * r.lv), 0) * dt * cm;
  S.res.luz = Math.max(Math.min(S.res.luz, floor), S.res.luz - luzUse);
  S.res.miel = Math.max(Math.min(S.res.miel, floor), S.res.miel - (A.length + A.filter(b => b.per === 'gloton').length) * .008 * dt * cm);
  S.res.savia = Math.max(Math.min(S.res.savia, floor), S.res.savia - A.length * .008 * dt * cm);
  const inv = S.rooms.some(r => r.t === 'invernadero' && workers(r).length) ? 6 : 0;
  for (const rm of S.rooms) {
    const D = ROOMS[rm.t], ws = workers(rm);
    if (rm.inc) { if (offline) { rm.inc = null; continue; } fightRoom(rm, rm.inc.foes, dt); if (!rm.inc.foes.length) { rm.inc = null; endFight(rm); stat('incWon'); S.amber += 20; clanXP(5); emit('toast', { i:'check', t:`¡${D.n} a salvo!`, c:'good' }); emit('rooms'); continue; }
      if (FOES[rm.inc.foes[0].k].k !== 'moho' && rm.inc.foes[0].k === 'termita') { const k = pick(['luz', 'miel', 'savia']); S.res[k] = Math.max(0, S.res[k] - dt * .5); }
      rm.inc.spread -= dt * (ws.filter(b => !b.ko).length ? 1 : 2); if (rm.inc.spread <= 0) { rm.inc.spread = 30; const g = grid(), nb = [g[rm.r * COLS + rm.c - 1], g[rm.r * COLS + rm.c + rm.w]].filter(n => n && !n.inc && n.t !== 'raiz' && n.t !== 'puerta'); if (nb.length && S.rooms.filter(r => r.inc).length < 3) startIncident(pick(nb), rm.inc.foes[0].k); }
      continue; }
    if (D.res && ws.length && !rm.ready && (P || rm.t === 'generador')) { rm.prog += dt / cycleTime(rm); if (rm.prog >= 1) { rm.prog = 1; rm.ready = 1; rm.readyAt = now(); if (!offline) emit('ready', rm); } }
    if (rm.t === 'faro' && ws.length && P) { if (rm.prog === 0) rm.prog = 0.0001; if (pop() < popCap()) { if (!offline) rm.prog += dt * (1 + sk('crec') * .05 + repLv(S.rep.grillos) * .04) * (evOn('faro') ? 3 : 1) / cycleTime(rm); if (rm.prog >= 1) { rm.prog = 0; const b = mkBrote(); stat('faroArr'); emit('toast', { i:'r_faro', t:`${b.n} llegó atraído por el Faro`, c:'good' }); emit('brotes'); } } }
    if (rm.t === 'nido') { const ad = ws.filter(b => b.hap >= 55 && now() >= (b.seedCd || 0)); if (ad.length >= 2 && pop() < popCap() && kidsGrowing() < kidCap()) { const sum = ad.reduce((a, b) => a + statOf(b, 'ani'), 0); if (!offline) rm.prog += dt * (1 + sk('crec') * .05 + repLv(S.rep.grillos) * .04) * (evOn('seed') ? 2 : 1) / (1800 / (1 + .05 * sum)); if (rm.prog >= 1) { rm.prog = 0; const [p1, p2] = ad; frAdd(p1, p2, 15); p1.seedCd = p2.seedCd = now() + 3 * 3600000 * (1 + pop() / 25); const k = mkBrote({ kid:now() + 3 * 3600000, skin:pick([p1.look.skin, p2.look.skin]) }); SK.forEach(s => k.st[s] = clamp(Math.round((p1.st[s] + p2.st[s]) / 2 + rnd(-1, 2)), 1, 10)); k.room = rm.id; if (Math.random() < .03) { k.shiny = 1; SK.forEach(x => k.st[x] = Math.min(10, k.st[x] + 1)); } if (Math.random() < .6) k.per = pick([p1.per, p2.per]); k.n = k.n.split(' ')[0] + ' ' + (p1.n.split(' ').slice(1).join(' ') || pick(SURN)); k.parents = [p1.id, p2.id]; diary('seed', `${p1.n.split(' ')[0]} y ${p2.n.split(' ')[0]} plantaron a ${k.n}`); stat('brotados'); emit('toast', { i:'seed', t:`¡${p1.n.split(' ')[0]} y ${p2.n.split(' ')[0]} plantaron una semilla! Nació ${k.n}`, c:'gold' }); emit('brotes'); } } else rm.prog = Math.max(0, rm.prog - dt / 2000); }
    const mentor = ws.some(b => b.lv >= 15) ? 1.25 : 1;
    if (rm.t === 'termas') ws.forEach(b => { b.hp = Math.min(maxHp(b), b.hp + dt * 2); });
    if (D.train && P) for (const b of ws) { if (b.st[D.train] >= 10) continue; b.tp[D.train] = (b.tp[D.train] || 0) + dt * (1 + .3 * (rm.lv - 1)) * (b.lv >= 15 ? 1 : mentor) / (90 * (b.st[D.train] + 1)); if (b.tp[D.train] >= 1) { b.tp[D.train] = 0; b.st[D.train]++; stat('trained'); emit('toast', { t:`${b.n}: ${STATS[D.train].n} ${b.st[D.train]}`, c:'good' }); } }
  }
  // Brotes: salud, felicidad, crecimiento
  for (const b of S.brotes) {
    if (b.kid && now() >= b.kid) { b.kid = 0; b.room = null; emit('toast', { i:'leaf', t:`${b.n} ya es adulto`, c:'good' }); }
    if (b.exp) { continue; }
    const mh = maxHp(b); if (!b.ko && b.hp < mh && S.res.miel > 0) b.hp = Math.min(mh, b.hp + dt * .25);
    if (S.res.miel <= 0 && !offline) b.hp = Math.max(mh * .2, b.hp - dt * .15);
    const rm = b.room && roomById(b.room), D = rm && ROOMS[rm.t];
    let target = 50 + (S.res.miel > 0 ? 8 : -15) + (S.res.savia > 0 ? 8 : -20) + (P ? 4 : -10) + inv;
    if (D && D.stat) { const best = SK.reduce((a, k) => statOf(b, k) > statOf(b, a) ? k : a, 'mus'); target += D.stat === best ? 22 : statOf(b, D.stat) >= 5 ? 10 : 0; } else if (!b.kid) target -= 8;
    if (b.capeItem) target += 4; if (S.clan.uniform && (b.look.hatC === S.clan.uniform || b.look.cape === S.clan.uniform)) target += 5; if (evOn('breeze')) target += 10; if (rm && bestFriend(b) && bestFriend(b).room === b.room) target += 4; if (S.rooms.some(x => x.t === 'termas' && workers(x).length)) target += 4; if (b.leg) target += 5; if (b.per === 'dormilon') target += 10; if (rm && workers(rm).some(o => o !== b && o.per === 'alegre')) target += 6;
    b.hap += (clamp(target, 5, 100) - b.hap) * Math.min(1, dt / 120);
  }
  // exploración y misiones (tiempo real)
  for (const b of S.brotes) if (b.exp) { const E = b.exp; if (E.ret) { if (now() >= E.ret) expArrive(b); } else while (now() - E.last >= 60000) { E.last += 60000; expStep(b); if (!b.exp || b.exp.ret) break; } }
  // Brotes errantes llegan a la puerta mientras haya sitio (el Faro los atrae más rápido)
  S.wanderT = (S.wanderT === undefined ? 300 : S.wanderT) - (offline ? 0 : dt);
  if (S.wanderT <= 0) { S.wanderT = 600 + pop() * 70; if (pop() < popCap() && pop() < 25 && !S.rooms.some(r => r.t === 'faro')) { const b = mkBrote(); stat('wander'); if (!offline) emit('toast', { i:'door', t:`${b.n} llegó a la Puerta buscando un hogar`, c:'good' }); emit('brotes'); } }
  // el riesgo de apresurar se olvida con el tiempo
  S.rushT = (S.rushT || 0) + dt; if (S.rushT >= 300) { S.rushT = 0; S.rooms.forEach(r => { if (r.rush > 0) r.rush--; }); }
  if (!offline) { raidTick(dt); S.raidT -= dt; const protect = (S.stats.play || 0) < 1800 || pop() < 15; if (!S.raid && S.raidT <= 0 && !protect) startRaid(); else if (!S.raid && S.raidT <= 0) S.raidT = 600;
    if (Math.random() < dt / (evOn('eclipse') ? 900 : 2700) && pop() >= 12) { const cands = S.rooms.filter(r => !r.inc && ROOMS[r.t].res && r.r >= 3); if (cands.length) { const rm = pick(cands); startIncident(rm, pick(LAYER_PESTS[LAYERS.indexOf(layerOf(rm.r))] || ['termita'])); } } }
  if (!offline) { evTick(dt); v5Tick(dt); }
  S.stats.play = (S.stats.play || 0) + dt; S.last = now();
  objT -= dt; if (objT <= 0) { objT = 1; checkObj(); }
}
function offlineSim(sec) {
  sec = Math.min(sec, 12 * 3600); let t = 0; const before = { ...S.res, amber:S.amber };
  const savedNow = Date.now; let fake = now() - sec * 1000; Date.now = () => fake;
  try { while (t < sec) { const st = Math.min(20, sec - t); fake += st * 1000; tick(st, true); t += st; } } finally { Date.now = savedNow; }
  S.last = now(); return { sec, before };
}

// ---------- objetivos (muchos y únicos) ----------
const OBJ = [];
(function () {
  const add = (id, t, d, f, n, rw) => OBJ.push({ id, t, d, f, n, rw });
  const has = t => S.rooms.some(r => r.t === t);
  add('nombre', 'Ponle nombre propio a tu clan', 1, () => S.clan.name !== 'Clan de las Raíces' ? 1 : 0, 1, 60);
  add('lema', 'Escribe un lema para el clan', 1, () => S.clan.motto !== '¡Raíces fuertes, hojas felices!' ? 1 : 0, 1, 60);
  add('emb', 'Diseña el emblema del clan (forma, icono y colores)', 1, () => S.stats.emb || 0, 3, 80);
  add('gorros', 'Pon gorro a 3 Brotes', 1, () => S.brotes.filter(b => b.look.hat).length, 3, 60);
  add('uniforme', 'Uniforme de clan: 5 Brotes con el mismo color de gorro', 4, () => { const c = {}; S.brotes.forEach(b => { if (b.look.hat) c[b.look.hatC] = (c[b.look.hatC] || 0) + 1; }); return Math.max(0, ...Object.values(c)); }, 5, 200);
  add('roles', 'Asigna 4 títulos distintos a tus Brotes', 2, () => new Set(S.brotes.map(b => b.role)).size, 4, 100);
  add('auto', 'Usa «Colocar a todos» para dar trabajo a cada Brote', 1, () => S.stats.autoUsed || 0, 1, 40);
  BUILDABLE.forEach((t, i) => add('b_' + t, `Construye ${ROOMS[t].n}`, 1 + Math.floor((ROOMS[t].pop || 0) / 8), () => countType(t) ? 1 : 0, 1, 50 + (ROOMS[t].pop || 0) * 6));
  ['generador', 'panal', 'savia', 'nido', 'almacen', 'enfermeria'].forEach(t => add('m3_' + t, `Fusiona una sala triple de ${ROOMS[t].n}`, 3, () => S.rooms.some(r => r.t === t && r.w === 3) ? 1 : 0, 1, 180));
  ['generador', 'panal', 'savia', 'nido'].forEach(t => add('lv3_' + t, `Mejora ${ROOMS[t].n} a nivel 3`, 4, () => S.rooms.some(r => r.t === t && r.lv === 3) ? 1 : 0, 1, 250));
  add('puerta2', 'Refuerza la Puerta del Tronco', 3, () => S.rooms.find(r => r.t === 'puerta').lv - 1, 1, 150);
  [10, 15, 20, 25, 30, 40, 50, 60, 80, 100].forEach((n, i) => add('pop' + n, `Llega a ${n} Brotes en el clan`, 1 + i, pop, n, 80 + n * 6));
  LAYERS.slice(1).forEach((L, i) => add('capa' + i, `Excava hasta la capa «${L.n}»`, 3 + i * 3, () => Math.max(0, ...S.rooms.map(r => r.r)) >= L.from ? 1 : 0, 1, 200 + i * 250));
  add('fila10', 'Construye 3 salas en la misma fila profunda (10+)', 7, () => { const c = {}; S.rooms.forEach(r => { if (r.r >= 10 && r.t !== 'raiz') c[r.r] = (c[r.r] || 0) + 1; }); return Math.max(0, ...Object.values(c)); }, 3, 300);
  Object.keys(FOES).forEach(k => [3, 15, 50].forEach((n, i) => add(`k_${k}${n}`, `Derrota a ${n} × ${FOES[k].n}`, 2 + i * 3 + (FOES[k].boss ? 4 : 0), () => S.stats.kills[k] || 0, FOES[k].boss ? Math.ceil(n / 3) : n, 60 + n * 8 + (FOES[k].boss ? 300 : 0))));
  ['luz', 'miel', 'savia'].forEach(k => [100, 1000, 10000].forEach((n, i) => add(`c_${k}${n}`, `Recoge ${fmt(n)} de ${RES[k].n}`, 1 + i * 3, () => S.stats.col[k] || 0, n, 40 + i * 120)));
  [1, 10, 30].forEach((n, i) => add('rush' + n, `Apresura con éxito ${n} producciones`, 2 + i * 2, () => S.stats.rushOk || 0, n, 50 + n * 6));
  [1, 5, 20].forEach((n, i) => add('raid' + n, `Gana ${n} incursiones`, 3 + i * 3, () => S.stats.raidsWon || 0, n, 120 + n * 20));
  add('perfecta', 'Gana una incursión sin que nadie se desmaye', 5, () => S.stats.raidsPerfect || 0, 1, 250);
  add('guardias', 'Pon 4 guardias armados en la Puerta', 3, () => { const d = S.rooms.find(r => r.t === 'puerta'); return workers(d).filter(b => b.tool).length; }, 4, 150);
  [1, 5].forEach(n => add('inc' + n, `Apaga ${n} plagas`, 2, () => S.stats.incWon || 0, n, 60 + n * 10));
  add('elixir', 'Usa Elixir antiplaga contra una plaga', 3, () => S.stats.elixirs || 0, 1, 90);
  [60, 600, 3000].forEach((n, i) => add('expm' + n, `Acumula ${n} minutos explorando el Bosque`, 2 + i * 3, () => S.stats.expMin || 0, n, 80 + i * 200));
  [1, 10].forEach((n, i) => add('expi' + n, `Encuentra ${n} objetos explorando`, 3 + i * 3, () => S.stats.expItems || 0, n, 100 + n * 15));
  add('trio', 'Ten 3 exploradores en el Bosque a la vez', 4, () => S.brotes.filter(b => b.exp && !b.exp.ret).length, 3, 180);
  add('suertudos', 'Envía a explorar a un Brote con Suerte 8 o más', 5, () => S.brotes.filter(b => b.exp && statOf(b, 'suer') >= 8).length, 1, 200);
  PLACES.forEach((P, i) => add('q_' + P.k, `Completa la misión «${P.n}»`, 2 + i * 2, () => S.cleared[P.k] ? 1 : 0, 1, 100 + i * 120));
  [5, 25].forEach((n, i) => add('qw' + n, `Gana ${n} misiones`, 4 + i * 4, () => S.stats.questsWon || 0, n, 150 + n * 15));
  [0, 1, 2].forEach(r => add('craft' + r, `Fabrica un objeto ${RARITY[r].n.toLowerCase()}`, 4 + r * 3, () => S.stats['craft' + r] || 0, 1, 100 + r * 250));
  [3, 10].forEach((n, i) => add('capas' + n, `Viste a ${n} Brotes con capa`, 2 + i * 3, () => S.brotes.filter(b => b.capeItem).length, n, 80 + n * 12));
  add('armados', 'Arma a 10 Brotes con herramientas', 5, () => S.brotes.filter(b => b.tool).length, 10, 200);
  add('legendario', 'Consigue un objeto legendario', 7, () => S.inv.filter(i => itemDef(i).r === 2).length, 1, 300);
  SK.forEach(k => add('t10_' + k, `Lleva a un Brote a ${STATS[k].n} 10 entrenando`, 6, () => Math.max(...S.brotes.map(b => b.st[k])), 10, 250));
  add('perfecto', 'Ten un Brote con 60 talentos en total', 9, () => Math.max(...S.brotes.map(b => SK.reduce((a, k) => a + b.st[k], 0))), 60, 500);
  [5, 10, 20, 30, 50].forEach((n, i) => add('lv' + n, `Ten un Brote de nivel ${n}`, 1 + i * 2, () => Math.max(...S.brotes.map(b => b.lv)), n, 60 + n * 10));
  [1, 5, 15].forEach((n, i) => add('semilla' + n, `Haz brotar ${n} semilla${n > 1 ? 's' : ''} en los Nidos`, 2 + i * 3, () => S.stats.brotados || 0, n, 80 + n * 15));
  [1, 3, 5].forEach((n, i) => add('leg' + n, `Reúne ${n} Brote${n > 1 ? 's' : ''} legendario${n > 1 ? 's' : ''}`, 6 + i * 3, () => S.brotes.filter(b => b.leg).length, n, 300 + n * 100));
  add('feliz', 'Clan muy feliz: 90% de felicidad con 15+ Brotes', 6, () => pop() >= 15 ? Math.round(clanHap()) : 0, 90, 300);
  add('lleno', 'Llena al máximo Luz, Miel y Savia a la vez', 3, () => { const c = caps(); return ['luz', 'miel', 'savia'].filter(k => S.res[k] >= c[k] - .5).length; }, 3, 120);
  add('cristalero', 'Pon 3 salas de producción en las Cuevas de cristal', 8, () => S.rooms.filter(r => r.r >= 15 && r.r < 20 && ROOMS[r.t].res).length, 3, 400);
  add('magma', 'Construye un Invernadero en el Corazón de magma', 10, () => S.rooms.some(r => r.t === 'invernadero' && r.r >= 20) ? 1 : 0, 1, 700);
  add('faro5', 'Recibe 5 Brotes gracias al Faro', 4, () => S.stats.faroArr || 0, 5, 160);
  add('bellota3', 'Abre 3 bellotas sorpresa', 3, () => S.stats.bellotas || 0, 3, 100);
  [5, 10, 20].forEach((n, i) => add('clan' + n, `Sube el clan a nivel ${n}`, 3 + i * 4, () => S.clan.lv, n, 200 + n * 20));
  add('chatarra', 'Recicla 5 objetos en fragmentos', 3, () => S.stats.scrap || 0, 5, 80);
  add('noche', 'Juega a la luz de la luna (entre las 21 y las 6 h)', 2, () => { const h = new Date().getHours(); return h >= 21 || h < 6 ? 1 : 0; }, 1, 70);
  add('dentro', 'Entra en 10 salas distintas para verlas en 3D', 1, () => (S.stats.visited || []).length || 0, 10, 60);
  OBJ.sort((a, b) => a.d - b.d);
})();
function refreshObj() { const O = S.obj; O.skipped = O.skipped || {}; O.act = O.act.filter(id => !O.done[id]); for (const o of OBJ) { if (O.act.length >= 3) break; if (!O.done[o.id] && !O.act.includes(o.id) && !(O.skipped[o.id] && now() - O.skipped[o.id] < 86400000)) O.act.push(o.id); } }
const objById = id => OBJ.find(o => o.id === id);
const objProg = o => { try { return Math.min(o.n, o.f()); } catch (e) { return 0; } };
function checkObj() { tutCheck(); chapterCheck(); contracts(); let ready = 0; S.obj.act.forEach(id => { const o = objById(id); if (o && objProg(o) >= o.n) ready++; }); S.obj.ready = ready; }
// Cambiar un objetivo que no te guste (una vez cada 4 horas), para que nunca se quede atascado
const SKIP_EVERY = 4 * 3600 * 1000;
const canSkip = () => now() >= (S.obj.skipAt || 0);
function skipObj(id) { if (!canSkip()) return false; const O = S.obj; O.skipped = O.skipped || {}; O.skipped[id] = now(); O.act = O.act.filter(x => x !== id); O.skipAt = now() + SKIP_EVERY; const nxt = OBJ.find(o => !O.done[o.id] && !O.act.includes(o.id) && !(O.skipped[o.id] && now() - O.skipped[o.id] < 86400000)); if (nxt) O.act.push(nxt.id); return true; }
function claimObj(id) { const o = objById(id); if (!o || objProg(o) < o.n) return null; S.obj.done[id] = 1; S.amber += o.rw; clanXP(50); const bel = o.d >= 4 && Math.random() < .45; if (bel) S.bellotas++; stat('objDone'); refreshObj(); AU.fanfare(); return { o, bel }; }

// ---------- guardado ----------
function save() { try { S.last = now(); localStorage.setItem(SAVE, JSON.stringify(S)); return true; } catch (e) { return false; } }
function load() { try { const t = localStorage.getItem(SAVE); if (!t) return null; return fix(JSON.parse(t)); } catch (e) { return null; } }
function fix(d) { const base = { cons:{}, traps:{}, rep:{}, skills:{}, flags:{}, hatsX:[], chap:0, guard:{}, friends:{}, album:{}, museum:[], diary:[], hist:[], crickets:0, sabios:0, form:'eq', wstreak:0, stats:{ kills:{}, col:{} }, obj:{ done:{}, act:[] }, cleared:{}, quests:[], bellotas:0, set:{ sfx:1, mus:1, q:'auto' } }; for (const k in base) if (d[k] === undefined) d[k] = base[k]; d.stats.kills = d.stats.kills || {}; d.stats.col = d.stats.col || {}; if (d.clan && EMOJI_TO_EMB[d.clan.emb.icon]) d.clan.emb.icon = EMOJI_TO_EMB[d.clan.emb.icon]; if (d.clan && !ICO.has(d.clan.emb.icon)) d.clan.emb.icon = 'em_hongo'; (d.brotes || []).forEach(b => { if (!b.per) b.per = pick(Object.keys(PERSONAS)); }); if (d.raid) d.raid = null; (d.brotes || []).forEach(b => { if (b.exp && b.exp.follow && !d.brotes.some(o => o.id === b.exp.follow && o.exp && o.exp.mate === b.id)) b.exp = null; }); return d; }
const exportData = () => { const data = JSON.stringify(S); return JSON.stringify({ app:'Micelia', v:1, fecha:new Date().toISOString(), clan:S.clan.name, sum:hashStr(data).toString(16), data:S }); };
function importData(text) {
  text = (text || '').trim(); let o; try { o = JSON.parse(text); } catch (e) { try { o = JSON.parse(decodeURIComponent(escape(atob(text)))); } catch (e2) { throw new Error('No es una copia válida'); } }
  if (!o || o.app !== 'Micelia' || !o.data || !o.data.rooms) throw new Error('Este archivo no es de Micelia');
  return { data:fix(o.data), ok:hashStr(JSON.stringify(o.data)).toString(16) === o.sum, clan:o.clan, fecha:o.fecha };
}

// Balance por minuto de cada recurso: lo que producen las salas con su gente menos lo que consume el clan
function netRates() {
  const out = { luz:{ p:0, c:0 }, miel:{ p:0, c:0 }, savia:{ p:0, c:0 } }, A = adults().filter(home).length;
  for (const rm of S.rooms) { const D = ROOMS[rm.t]; if (D.res && out[D.res] && workers(rm).length) out[D.res].p += cycleAmount(rm) / cycleTime(rm) * 60; if (!(rm.t === 'raiz' || rm.t === 'puerta' || rm.t === 'generador')) out.luz.c += .006 * rm.w * rm.lv * 60; }
  out.miel.c = A * .008 * 60; out.savia.c = A * .008 * 60; return out;
}

// ---------- Bonificación de clan, eficiencia ----------
const clanBonus = () => 1 + (S.clan.lv - 1) * .02;
function roomEff(rm) { const D = ROOMS[rm.t]; if (!D.stat) return null; const ws = workers(rm), cap = capOf(rm); if (!cap) return null; return Math.round(ws.reduce((a, b) => a + Math.min(10, statOf(b, D.stat)), 0) / (cap * 10) * 100); }
// ---------- Eventos diarios: dos horas al azar cada día ----------
function rngSeed(str) { let a = hashStr(str); return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function daySchedule(t = now()) {
  const key = dayKey(t), r = rngSeed('ev' + key + (S.created || 0)), ks = Object.keys(DAY_EVENTS), a = ks[Math.floor(r() * ks.length)];
  let b = ks[Math.floor(r() * ks.length)]; if (b === a) b = ks[(ks.indexOf(a) + 3) % ks.length];
  return [{ k:a, h:10 + Math.floor(r() * 6) }, { k:b, h:17 + Math.floor(r() * 6) }];
}
function activeEvent() { const h = new Date(now()).getHours(); const e = daySchedule().find(x => x.h === h); return e ? Object.assign({ end:new Date(now()).setHours(h + 1, 0, 0, 0) }, e, DAY_EVENTS[e.k]) : null; }
function nextEvent() { const h = new Date(now()).getHours(), sch = daySchedule().filter(x => x.h > h); if (sch.length) return Object.assign({ at:new Date(now()).setHours(sch[0].h, 0, 0, 0) }, sch[0], DAY_EVENTS[sch[0].k]); const t = daySchedule(now() + 864e5)[0]; return Object.assign({ at:new Date(now() + 864e5).setHours(t.h, 0, 0, 0) }, t, DAY_EVENTS[t.k]); }
const evOn = f => { const e = activeEvent(); return e && e[f] ? e : null; };
const evBonus = res => { const e = activeEvent(); return e && e.res === res ? 1.5 : 1; };
let evLast = null;
function evTick() { const e = activeEvent(), k = e ? e.k + e.h : null; if (k !== evLast) { evLast = k; if (e) { emit('toast', { i:e.ic, t:`¡Empieza «${e.n}»! ${e.d} (1 hora)`, c:'gold' }); AU.sparkle(); emit('event'); } } if (e && e.faro) adults().forEach(b => b.hap = Math.min(100, b.hap + .004)); }
// ---------- Tiendas: base (siempre) y puesto rotativo (cambia a las 6:00) ----------
const shopKey = () => dayKey(now() - 6 * 3600000);
const nextShop = () => { const d = new Date(now()); d.setHours(6, 0, 0, 0); if (d.getTime() <= now()) d.setDate(d.getDate() + 1); return d.getTime(); };
function priceOf(it, rot) { const disc = Math.min(.45, (S.skills.com || 0) * .03 + repLv((S.rep || {}).caracoles) * .03 + (rot && evOn('sale') ? .3 : 0)); return Math.round(it.price * (1 - disc) / 5) * 5; }
function rotStock() {
  const k = shopKey(); if (!S.shop || S.shop.k !== k) { const r = rngSeed('shop' + k + S.created), pool = SHOP_POOL.slice(), out = []; while (out.length < 6 && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); S.shop = { k, items:out.map(x => x.k), sold:[] }; }
  return S.shop.items.map(k => SHOP_POOL.find(x => x.k === k)).filter(Boolean);
}
function itemInfo(it) {
  const k = it.k;
  if (k.startsWith('g:')) { const id = k.slice(2), t = TOOL[id], c = CAPE[id], d = t || c; return { n:d.n, ic:t ? 'tool' : 'cape', col:RARITY[d.r].c, d:(t ? 'Herramienta · daño +' + t.dmg : 'Capa · ' + Object.entries(c.b).map(([s, v]) => STATS[s].n + ' +' + v).join(', ')) + ' · ' + RARITY[d.r].n, r:d.r }; }
  if (k.startsWith('c:')) return { n:it.n, ic:it.ic, d:'Recurso esencial' };
  const C = CONS[k]; return { n:C.n, ic:C.ic, col:C.col, d:C.d + (C.on === 'trap' ? ` · nivel ${(S.traps || {})[k] || 0}/5` : '') };
}
function buyShop(it, rot) {
  const price = priceOf(it, rot); if (rot && S.shop.sold.includes(it.k)) return false;
  if (S.amber < price) { emit('toast', { i:'ambar', t:'Falta ámbar', c:'bad' }); AU.err(); return false; }
  const k = it.k;
  if (k.startsWith('g:')) { const id = k.slice(2); if (S.inv.length >= caps().inv) { emit('toast', { i:'items', t:'Inventario lleno', c:'bad' }); return false; } S.inv.push({ id:S.iid++, kind:TOOL[id] ? 'tool' : 'cape', k:id }); }
  else if (k.startsWith('c:')) { if (it.give.res) S.res[it.give.res] = Math.min(caps()[it.give.res], S.res[it.give.res] + it.give.n); if (it.give.frag) S.frag += it.give.frag; }
  else if (CONS[k].on === 'trap') { S.traps[k] = (S.traps[k] || 0); if (S.traps[k] >= 5) { emit('toast', { i:'check', t:'Trampa al máximo' }); return false; } S.traps[k]++; }
  else S.cons[k] = (S.cons[k] || 0) + 1;
  S.amber -= price; if (rot) S.shop.sold.push(k); stat('bought'); AU.buy(); emit('brotes'); return true;
}
// ---------- Consumibles ----------
function useCons(k, target) {
  if (!(S.cons[k] > 0)) return false; const C = CONS[k], cap = caps(); let ok = true;
  switch (k) {
    case 'barril': addRes('miel', 150); break; case 'linterna': addRes('luz', 150); break; case 'cantimplora': addRes('savia', 150); break;
    case 'abono': { const rm = target; if (!rm || !ROOMS[rm.t].res || rm.ready || !workers(rm).length) { ok = false; break; } rm.prog = 1; rm.ready = 1; break; }
    case 'silbato': ok = sendDefenders() > 0 || !!S.rooms.find(r => r.inc); if (!S.raid) { const rm = S.rooms.find(r => r.inc); if (rm) { adults().filter(b => home(b) && !b.ko && b.room !== rm.id).slice(0, 4).forEach(b => b.room = rm.id); ok = true; } } break;
    case 'te': { const b = target; if (!b) { ok = false; break; } b.ko = 0; b.hp = maxHp(b); b.hap = Math.min(100, b.hap + 25); break; }
    case 'libro': { const b = target; if (!b) { ok = false; break; } const lo = SK.reduce((a, x) => b.st[x] < b.st[a] ? x : a, 'mus'); if (b.st[lo] >= 10) { ok = false; break; } b.st[lo]++; break; }
    case 'mapa': S.flags.mapa = 1; break;
    case 'cebo': if (pop() >= popCap()) { ok = false; emit('toast', { i:'r_nido', t:'No hay sitio: construye más Nidos', c:'bad' }); break; } mkBrote(); stat('faroArr'); break;
    case 'semilla': { const nid = S.rooms.find(r => r.t === 'nido'); if (!nid || pop() >= popCap()) { ok = false; break; } const k2 = mkBrote({ kid:now() + 3600000 }); k2.room = nid.id; stat('brotados'); break; }
    case 'bomba': { const rm = target; const fs = rm && (rm.inc ? rm.inc.foes : S.raid && S.raid.at === rm.id ? S.raid.foes : null); if (!fs || !fs.length) { ok = false; break; } fs.forEach(f => f.hp -= f.max * .7); break; }
    case 'reparador': if (!S.raid || S.raid.door <= 0) { ok = false; break; } S.raid.door = Math.min(S.raid.doorMax, S.raid.door + S.raid.doorMax * .6); break;
    case 'festin': adults().forEach(b => b.hap = Math.min(100, b.hap + 25)); break;
    case 'cristal': S.flags.focusEnd = now() + 600000; break;
    case 'anillo': S.flags.ring = 1; break;
    case 'sombrerera': { const left = EXTRA_HATS.filter(h => !S.hatsX.includes(h.k)); if (!left.length) { S.amber += 300; break; } S.hatsX.push(pick(left).k); break; }
    case 'estandarte': S.flags.bannerEnd = now() + 1800000; break;
    case 'iman': S.flags.imanEnd = now() + 900000; break;
    case 'raciones': S.flags.raciones = 1; break;
    case 'brujula': { const ex = S.brotes.filter(b => b.exp && !b.exp.follow && !b.exp.ret); if (!ex.length) { ok = false; break; } ex.forEach(b => { recall(b); b.exp.ret = now(); }); break; }
    case 'escudo': S.flags.shield = 1; break;
    case 'semluz': { const gs = S.rooms.filter(r => r.t === 'generador' && !r.ready && workers(r).length); if (!gs.length) { ok = false; break; } gs.forEach(r => { r.prog = 1; r.ready = 1; r.readyAt = now(); }); break; }
    default: ok = false;
  }
  if (!ok) { AU.err(); return false; }
  S.cons[k]--; stat('used'); AU.up(); emit('brotes'); emit('rooms'); return true;
}
// ---------- Contratos de las facciones ----------
function mkContract() {
  const f = pick(Object.keys(FACTIONS)), r = Math.random(), sc = 1 + pop() / 15;
  const c = r < .7 ? { res:pick(['luz', 'miel', 'savia']), n:Math.round((40 + pop() * 3) / 5) * 5 } : r < .85 ? { res:'tonico', n:Math.max(2, Math.round(sc)) } : { res:'frag', n:Math.round(10 * sc) };
  return Object.assign(c, { id:(S.cid = (S.cid || 0) + 1), f, amber:Math.round((c.res === 'frag' ? 15 : c.res === 'tonico' ? 60 : 1.2) * c.n + 50), rep:10 + Math.round(sc * 2) });
}
function contracts() { S.contracts = S.contracts || []; S.cslot = S.cslot || []; while (S.contracts.length < 3 && !(S.cslot[0] > now())) { if (S.cslot.length) S.cslot.shift(); S.contracts.push(mkContract()); } return S.contracts; }
const haveRes = k => k === 'frag' ? S.frag : S.res[k];
function deliver(id) {
  const c = S.contracts.find(x => x.id === id); if (!c) return false; if (haveRes(c.res) < c.n) { emit('toast', { i:'alert', t:'Aún no tienes suficiente', c:'bad' }); AU.err(); return false; }
  if (c.res === 'frag') S.frag -= c.n; else S.res[c.res] -= c.n;
  const lv0 = repLv(S.rep[c.f]); S.amber += c.amber; S.rep[c.f] = (S.rep[c.f] || 0) + c.rep; clanXP(15); stat('contracts');
  if (repLv(S.rep[c.f]) > lv0) emit('toast', { i:FACTIONS[c.f].ic, t:`¡${FACTIONS[c.f].n} te aprecian más! Nivel ${repLv(S.rep[c.f])}: ${FACTIONS[c.f].perk}`, c:'gold' });
  S.contracts = S.contracts.filter(x => x !== c); S.cslot.push(now() + 20 * 60000); AU.fanfare(); return true;
}
function dropContract(id) { S.contracts = S.contracts.filter(x => x.id !== id); S.cslot.push(now() + 20 * 60000); }
// ---------- Habilidades del clan ----------
const skillPts = () => Math.max(0, S.clan.lv - 1 - Object.values(S.skills).reduce((a, b) => a + b, 0));
function learn(k) { if (skillPts() < 1 || (S.skills[k] || 0) >= 10) return false; S.skills[k] = (S.skills[k] || 0) + 1; AU.up(); return true; }
const sk = k => S.skills[k] || 0;
// ---------- Capítulos ----------
function chapterCheck() { S.chap = S.chap || 0; while (S.chap < CHAPTERS.length && CHAPTERS[S.chap].f()) { const C = CHAPTERS[S.chap]; S.amber += C.rw; S.bellotas++; S.chap++; stat('chapters'); emit('chapter', C); AU.fanfare(); } }
// ---------- Guardianes de capa ----------
function guardianFor(rm) { if (rm.t === 'raiz') return; const li = LAYERS.indexOf(layerOf(rm.r)); S.guard = S.guard || {}; if (li < 1 || S.guard[li]) return; S.guard[li] = 1; rm.inc = null; const f = mkFoe('guardian'); f.hp = f.max = f.hp * (1 + li * .9); f.atk *= 1 + li * .3; f.layer = li; rm.inc = { foes:[f], spread:9999 }; emit('toast', { i:'f_guardian', t:`¡Despertó el ${GUARDIANS[li]}! Defiende ${ROOMS[rm.t].n}`, c:'bad' }); AU.alarm(); emit('rooms'); }
// ---------- Personalidad ----------
const per = (b, k) => b.per === k;
function roomPerBonus(rm) { const ws = workers(rm); let m = 1; ws.forEach(b => { if (per(b, 'trabajador')) m += .1; if (per(b, 'dormilon')) m -= .1; if (per(b, 'lider')) m += .05 * ws.length; }); return Math.max(.5, m); }
// aviso anticipado de la Torre vigía
const raidWarn = () => !S.raid && S.raidT < 180 && S.rooms.some(r => r.t === 'vigia' && workers(r).length) && (S.stats.play || 0) >= 1800 && pop() >= 15;
// ---------- Guía de Lumi (aprende jugando) ----------
const TUT = [
  { t:'Toca el icono que aparece sobre una sala para recoger lo que produjo', f:() => (S.stats.collects || 0) >= 1 },
  { t:'Toca una sala para entrar y verla en 3D', f:() => (S.stats.visited || []).length >= 1 },
  { t:'Dentro de una sala, toca «Asignar» para poner a un Brote', f:() => (S.stats.assigns || 0) >= 1 },
  { t:'Construye un segundo Nido de hojas (Construir)', f:() => countType('nido') >= 2 },
  { t:'Envía a un Brote a explorar el Bosque (Explorar)', f:() => (S.stats.explores || 0) >= 1 },
  { t:'Equipa una herramienta a un Brote (ficha › Equipo)', f:() => (S.stats.equips || 0) >= 1 },
  { t:'Abre tu bellota sorpresa (botón de la bellota, a la derecha)', f:() => (S.stats.bellotas || 0) >= 1 },
  { t:'Completa tu primera misión (Misiones)', f:() => (S.stats.questsWon || 0) + (S.stats.quests || 0) >= 1 },
  { t:'Compra algo en la Tienda', f:() => (S.stats.bought || 0) >= 1 },
  { t:'Entrega un contrato a una facción (Misiones › Contratos)', f:() => (S.stats.contracts || 0) >= 1 },
];
function tutCheck() { S.tut = S.tut || 0; while (S.tut < TUT.length && TUT[S.tut].f()) { S.tut++; S.amber += 40; clanXP(10); emit('toast', { i:'seed', t:`Guía de Lumi: ¡paso ${S.tut}/${TUT.length}! +40 ámbar`, c:'good' }); AU.up(); if (S.tut === TUT.length) { S.bellotas++; emit('toast', { i:'trophy', t:'¡Guía completada! +1 bellota sorpresa', c:'gold' }); } } }
// ---------- Regalo diario del Gran Hongo (con un día de gracia) ----------
const DAILY = [{ e:'ambar', t:'150 ámbar', f:() => S.amber += 150 }, { e:'tonico', t:'2 tónicos', f:() => S.res.tonico = Math.min(caps().tonico, S.res.tonico + 2) }, { e:'frag', t:'25 fragmentos', f:() => S.frag += 25 }, { e:'ambar', t:'400 ámbar', f:() => S.amber += 400 }, { e:'elixir', t:'1 elixir', f:() => S.res.elixir = Math.min(caps().elixir, S.res.elixir + 1) }, { e:'frag', t:'60 fragmentos', f:() => S.frag += 60 }, { e:'bellota', t:'Bellota sorpresa', f:() => S.bellotas++ }];
const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function dailyCheck() {
  S.daily = S.daily || { d:'', n:0 }; const td = dayKey(now()); if (S.daily.d === td) return null;
  if (S.daily.d !== dayKey(now() - 864e5) && S.daily.d !== dayKey(now() - 2 * 864e5)) S.daily.n = 0;
  const i = S.daily.n % 7; DAILY[i].f(); S.daily.d = td; S.daily.n++; stat('dailies'); return i;
}

// ===================== v5: sistemas de las 99 ideas =====================
const FORMS = { def:{ n:'Defensiva', d:'Recibes −30% de daño y la Puerta aguanta más; golpeas −15%', dmg:.85, take:.7, door:.75 }, eq:{ n:'Equilibrada', d:'Sin ventajas ni desventajas', dmg:1, take:1, door:1 }, agr:{ n:'Agresiva', d:'Golpeas +30%; recibes +20% de daño', dmg:1.3, take:1.2, door:1.1 } };
const negCost = () => Math.max(100, Math.round(S.amber * .25));
const canAmbush = () => S.rooms.some(r => r.t === 'vigia' && workers(r).length);
// decisión al empezar una incursión: negociar, resistir o emboscar
function raidChoice(c) {
  const R = S.raid; if (!R || !R.choice) return false;
  if (c === 'neg') { const cost = negCost(); if (S.amber < cost) { emit('toast', { i:'ambar', t:'No te alcanza para negociar', c:'bad' }); return false; } S.amber -= cost; S.raid = null; S.raidT = rnd(2400, 4200); stat('negotiated'); emit('toast', { i:'scroll', t:`Pagaste ${cost} de ámbar: el clan rival se marcha`, c:'good' }); emit('raid'); emit('rooms'); return true; }
  if (c === 'amb') { if (!canAmbush()) { emit('toast', { i:'r_vigia', t:'Necesitas guardias en la Torre vigía', c:'bad' }); return false; } R.ambush = 15; stat('ambush'); }
  R.choice = 0; emit('raid'); return true;
}
// amistad entre Brotes que trabajan juntos
const frKey = (a, b) => a.id < b.id ? a.id + '-' + b.id : b.id + '-' + a.id;
const frOf = (a, b) => (S.friends || {})[frKey(a, b)] || 0;
function frAdd(a, b, n) { S.friends = S.friends || {}; const k = frKey(a, b), was = S.friends[k] || 0; S.friends[k] = Math.min(100, was + n); if (was < 100 && S.friends[k] >= 100) { medal(a, 'amigo'); medal(b, 'amigo'); diary('friends', `${a.n.split(' ')[0]} y ${b.n.split(' ')[0]} son mejores amigos`); emit('toast', { i:'friends', t:`${a.n.split(' ')[0]} y ${b.n.split(' ')[0]} ahora son mejores amigos`, c:'gold' }); stat('bestFriends'); } }
function bestFriend(b) { let best = null, bv = 49; for (const o of S.brotes) if (o !== b) { const v = frOf(b, o); if (v > bv) { bv = v; best = o; } } return best; }
function frBonus(rm) { const ws = workers(rm); let pairs = 0; for (let i = 0; i < ws.length; i++) for (let j = i + 1; j < ws.length; j++) if (frOf(ws[i], ws[j]) >= 50) pairs++; return 1 + Math.min(.15, pairs * .05); }
// medallas por Brote
function medal(b, k) { b.med = b.med || {}; if (b.med[k] || !MEDALS[k]) return; b.med[k] = 1; stat('medals'); emit('toast', { i:MEDALS[k].ic, t:`${b.n.split(' ')[0]} gana la medalla «${MEDALS[k].n}»`, c:'gold' }); }
// retiro honorario: un veterano pasa a Sabio del clan (+1% de producción cada uno, máx. 30)
function retire(b) { if (!b || b.lv < 25 || !home(b)) return false; S.sabios = (S.sabios || 0) + 1; S.honor = S.honor || []; S.honor.push({ n:b.n, lv:b.lv, t:now() }); S.brotes.splice(S.brotes.indexOf(b), 1); diary('star', `${b.n} se retira como Sabio del clan`); AU.fanfare(); emit('brotes'); emit('rooms'); return true; }
// museo y álbum
const museumBonus = () => Math.min(.25, (S.museum || []).length * .01);
const albumSets = () => SETS.map((_, i) => ALBUM.filter(a => a.set === i).every(a => (S.album || {})[a.k])).filter(Boolean).length;
const albumBonus = () => albumSets() * .03;
// diario del clan
function diary(ic, m) { S.diary = S.diary || []; S.diary.unshift({ t:now(), ic, m }); if (S.diary.length > 80) S.diary.pop(); }
// títulos del clan y marcos del emblema
const clanTitle = () => CLAN_TITLES[Math.min(CLAN_TITLES.length - 1, Math.floor((S.clan.lv - 1) / 3))];
const frameOk = f => !f.ch || (S.chap || 0) >= f.ch;
// especialización de sala al llegar a nivel 2
const canSpec = rm => ROOMS[rm.t].res && rm.lv >= 2 && !rm.spec;
function specRoom(rm, k) { if (!canSpec(rm) || !['vel', 'alm'].includes(k)) return false; rm.spec = k; AU.up(); emit('rooms'); return true; }
// decisiones del explorador
function expChoose(b, w) {
  const E = b.exp; if (!E || !E.q) return; const C = EXP_CHOICES[E.q.i], opt = (w === 'a' ? C.a : C.b)[1], L = m => { E.log.push({ t:E.last || now(), m }); };
  E.q = null; const lm = EXP_ZONES[E.z || 0].loot;
  if (opt === 'safe') L('Eligió el camino seguro.');
  else if (opt === 'slow') { L('Tardó un poco más, pero llegó sin problemas (+3 fragmentos).'); E.loot.frag += 3; }
  else if (opt === 'friend') { const a = Math.round(40 * lm); E.loot.amber += a; L(`Agradecido, le regaló ${a} de ámbar.`); S.rep.caracoles = (S.rep.caracoles || 0) + 6; }
  else if (opt === 'risk') { if (Math.random() < .55 + statOf(b, 'suer') * .03) { const kind = Math.random() < .5 ? 'tool' : 'cape', rr = Math.random() < .2 ? 2 : 1, k = pick((kind === 'tool' ? TOOLS : CAPES).filter(x => x.r === rr)).k; E.loot.items.push({ kind, k }); E.log.push({ t:E.last || now(), m:`¡Valió la pena! Encontró ${(kind === 'tool' ? TOOL : CAPE)[k].n} (${RARITY[rr].n}).`, x:'rare' }); } else { E.hp -= 25; L('Salió mal: perdió 25 de salud.'); } }
  else if (opt === 'trade') { if (E.loot.items.length) { E.loot.items.pop(); const a = Math.round(250 * lm); E.loot.amber += a; L(`Cambió un objeto por ${a} de ámbar.`); } else L('No tenía nada que cambiar.'); }
  else if (opt === 'honey') { if (Math.random() < .6) { addRes('miel', 60); L('Mandó 60 de miel fresca al clan.'); } else { E.hp -= 15; L('¡Picotazos! Perdió 15 de salud.'); } }
  else if (opt === 'pet') { if (Math.random() < .35 && (S.crickets || 0) < 5) { S.crickets = (S.crickets || 0) + 1; E.log.push({ t:E.last || now(), m:'¡El grillo se une al clan como compañero del Bosque!', x:'rare' }); diary('col_grillo', 'Un grillo compañero se unió al clan'); } else L('El grillo volvió con su familia, agradecido.'); }
  stat('expChoices'); emit('brotes');
}
// objetivos diarios: 3 al día, con premio extra al completarlos todos
const DQ = [
  { t:'Recoge producción 15 veces', k:'collects', n:15, ic:'luz' }, { t:'Gana 2 peleas contra plagas', k:'incWon', n:2, ic:'sword' }, { t:'Envía 2 exploradores', k:'explores', n:2, ic:'explore' },
  { t:'Entrega 1 contrato', k:'contracts', n:1, ic:'scroll' }, { t:'Apresura con éxito 2 veces', k:'rushOk', n:2, ic:'flame2' }, { t:'Usa 2 consumibles', k:'used', n:2, ic:'elixir' },
  { t:'Compra 1 objeto en la tienda', k:'bought', n:1, ic:'shop' }, { t:'Mejora 1 sala', k:'upgrades', n:1, ic:'up' }, { t:'Consigue 3 cosechas en racha', k:'hstreakHits', n:3, ic:'flame2' },
];
function dailyQ() { const k = dayKey(now()); if (!S.dq || S.dq.d !== k) { const r = rngSeed('dq' + k + S.created), pool = DQ.slice(), list = []; while (list.length < 3) list.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); S.dq = { d:k, list:list.map(q => ({ ...q, base:S.stats[q.k] || 0, got:0 })), all:0 }; } return S.dq; }
const dqProg = q => Math.max(0, Math.min(q.n, (S.stats[q.k] || 0) - q.base));
function claimDQ(i) { const D = dailyQ(), q = D.list[i]; if (!q || q.got || dqProg(q) < q.n) return false; q.got = 1; S.amber += 120 + pop() * 3; clanXP(20); if (!D.all && D.list.every(x => x.got)) { D.all = 1; S.bellotas++; stat('dqAll'); emit('toast', { i:'bellota', t:'¡Diarias completas! +1 bellota', c:'gold' }); } AU.fanfare(); return true; }
// jefe semanal: la Sombra de la semana aparece una vez cada lunes a domingo
const weekKey = () => { const d = new Date(now()); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dayKey(d.getTime()); };
// historial de ámbar ganado por hora (24 h)
function histTick() { S.hist = S.hist || []; const h = Math.floor(now() / 3600000), tot = S.stats.amberEarned || 0, last = S.hist[S.hist.length - 1]; if (!last || last.h !== h) { S.hist.push({ h, v:tot }); if (S.hist.length > 25) S.hist.shift(); } }
const histBars = () => { const H = S.hist || [], out = []; for (let i = 1; i < H.length; i++) out.push({ h:H[i].h, v:H[i].v - H[i - 1].v }); out.push({ h:Math.floor(now() / 3600000), v:(S.stats.amberEarned || 0) - (H.length ? H[H.length - 1].v : 0) }); return out.slice(-24); };
// el Brote más triste (para el indicador del HUD)
const saddest = () => adults().filter(b => !b.exp && !b.quest).sort((a, b) => a.hap - b.hap)[0];
let v5T = 0;
function v5Tick(dt) {
  v5T += dt; if (v5T < 10) return; const T = v5T; v5T = 0;
  for (const rm of S.rooms) { const ws = workers(rm).filter(b => !b.ko); for (let i = 0; i < ws.length; i++) for (let j = i + 1; j < ws.length; j++) frAdd(ws[i], ws[j], .05 * T); }
  const wd = new Date(now()).getDay(), dk = dayKey(now());
  for (const b of S.brotes) if (!b.kid && b.bday === wd && b.bdayDone !== dk && (now() - (b.born || now())) > 86400000) { b.bdayDone = dk; b.hap = 100; adults().forEach(o => { if (o !== b && frOf(o, b) >= 30) o.hap = Math.min(100, o.hap + 10); }); diary('cake', `¡Cumpleaños de ${b.n}!`); emit('toast', { i:'cake', t:`¡Hoy es el cumpleaños de ${b.n}! Todos lo celebran`, c:'gold' }); stat('bdays'); }
  if (S.wboss !== weekKey() && pop() >= 20 && (S.stats.play || 0) > 3600 && !S.raid) { const cands = S.rooms.filter(r => !r.inc && ROOMS[r.t].res); if (cands.length) { S.wboss = weekKey(); const rm = pick(cands), f = mkFoe('sombra'); f.hp = f.max = f.max * 3; f.week = 1; rm.inc = { foes:[f], spread:9999, solo:0 }; AU.alarm(); diary('f_sombra', 'La Sombra de la semana apareció en ' + ROOMS[rm.t].n); emit('toast', { i:'f_sombra', t:`¡La Sombra de la semana apareció en ${ROOMS[rm.t].n}!`, c:'bad' }); emit('rooms'); } }
  if ((S.hstreak || 0) >= 3 && S.hsLast !== S.stats.collects) { S.hsLast = S.stats.collects; stat('hstreakHits'); }
  histTick(); dailyQ();
}
// objetivos nuevos (v5)
(function () {
  const add = (id, t, d, f, n, rw) => OBJ.push({ id, t, d, f, n, rw });
  add('form', 'Elige una formación para la Puerta', 1, () => S.form && S.form !== 'eq' ? 1 : 0, 1, 60);
  add('neg', 'Resuelve una incursión negociando', 3, () => S.stats.negotiated || 0, 1, 100);
  add('emboscada', 'Tiende una emboscada desde la Torre vigía', 4, () => S.stats.ambush || 0, 1, 150);
  add('racha5', 'Consigue una racha de 5 victorias', 6, () => S.stats.bestStreak || 0, 5, 400);
  add('asalto', 'Asalta el campamento de un clan rival', 6, () => S.cleared.asalto ? 1 : 0, 1, 500);
  add('amigos3', 'Ten 3 parejas de mejores amigos', 5, () => S.stats.bestFriends || 0, 3, 300);
  add('pareja', 'Explora con un compañero', 3, () => S.stats.pairExp || 0, 1, 120);
  add('pantano', 'Explora el Pantano Brumoso', 4, () => S.stats.zone1 || 0, 1, 200);
  add('ruinas', 'Explora las Ruinas antiguas', 7, () => S.stats.zone2 || 0, 1, 350);
  add('decide10', 'Toma 10 decisiones en el Bosque', 4, () => S.stats.expChoices || 0, 10, 200);
  add('album', 'Completa un set del álbum del Bosque', 7, () => albumSets(), 1, 500);
  add('album24', 'Completa el álbum entero (24 piezas)', 12, () => Object.keys(S.album || {}).length, 24, 1500);
  add('grillos', 'Consigue 3 grillos compañeros', 8, () => S.crickets || 0, 3, 400);
  add('dorada', 'Consigue 5 cosechas doradas', 5, () => S.stats.golden || 0, 5, 250);
  add('spec', 'Especializa una sala', 3, () => S.rooms.filter(r => r.spec).length, 1, 120);
  add('puerta5', 'Mejora la Puerta del Tronco a nivel 5', 9, () => (S.rooms.find(r => r.t === 'puerta') || { lv:0 }).lv, 5, 800);
  add('sabio', 'Retira a un veterano como Sabio del clan', 8, () => S.sabios || 0, 1, 400);
  add('museo5', 'Reúne 5 piezas en el museo', 8, () => (S.museum || []).length, 5, 600);
  add('medallas', 'Consigue 10 medallas de Brote', 6, () => S.stats.medals || 0, 10, 300);
  add('brillante', 'Ten un Brote brillante', 5, () => S.brotes.filter(b => b.shiny).length, 1, 250);
  add('uniforme2', 'Elige el color oficial del clan', 1, () => S.clan.uniform ? 1 : 0, 1, 60);
  add('semanal', 'Vence a la Sombra de la semana', 10, () => S.stats.wboss || 0, 1, 1000);
  add('diarias', 'Completa todas las diarias de un día', 3, () => S.stats.dqAll || 0, 1, 150);
  add('forja', 'Construye la Forja de cristal', 9, () => countType('forja') ? 1 : 0, 1, 800);
  add('termas', 'Construye las Termas de magma', 11, () => countType('termas') ? 1 : 0, 1, 1200);
  OBJ.sort((a, b) => a.d - b.d);
})();
