// Simulador de jugador para calibrar Micelia (ritmo y justicia). Uso: node tools/sim.js [horas] [perfil activo|casual]
const fs = require('fs'), vm = require('vm'), path = require('path');
const J = path.join(__dirname, '..', 'js') + '/';
function load() {
  let T = Date.UTC(2026, 11, 1, 10);
  const ctx = { console, Math, JSON, Object, Array, String, Number, isFinite, Infinity, Set, Map, setTimeout, btoa:s => s, atob:s => s, unescape, escape, encodeURIComponent, decodeURIComponent, localStorage:{ getItem:() => null, setItem() {} }, window:{} };
  ctx.Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } static UTC(...a) { return Date.UTC(...a); } };
  ctx.AU = new Proxy({}, { get:() => () => {} });
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(J + 'data.js', 'utf8') + '\n' + fs.readFileSync(J + 'game.js', 'utf8') + '\nthis.G = { get S() { return S; }, newGame, tick, offlineSim, collectAllOf, autoAssign, build, canBuild, roomCost, upgrade, upCost, sendDefenders, pop, popCap, caps, ROOMS, BUILDABLE, COLS, ROWS, rush, explore, recall, adults, home, claimObj, OBJ, objProg, startQuest, finishQuest, placeOpen, PLACES, openBellota, skip:skipObj, net:typeof netRates === "function" ? netRates : null };', ctx);
  ctx.adv = s => { T += s * 1000; }; return ctx;
}
function run(hours, profile) {
  const c = load(), g = c.G; g.newGame('sim'); const S = () => g.S, log = {}, mark = (k, t) => { if (log[k] === undefined) log[k] = t; };
  let t = 0, play = 0, short = { luz:0, miel:0, savia:0 }, raids = { win:0, lose:0 }, lastRaid = 0;
  const sessions = profile === 'casual' ? [[8, 8.5], [13, 13.4], [20, 21]] : null, H = 3600;
  const want = ['nido', 'generador', 'panal', 'savia', 'almacen', 'enfermeria', 'destileria', 'vigia', 'faro', 'taller', 'rocodromo', 'mirador', 'costurero', 'teatro', 'biblioteca', 'pista', 'ludoteca', 'invernadero', 'santuario'];
  function tryBuild(type) {
    const s = S(); for (let r = 0; r < g.ROWS; r++) for (let col = 0; col < g.COLS; col++) if (g.canBuild(type, r, col) && s.amber >= g.roomCost(type, r)) { if (g.build(type, r, col)) return true; } return false;
  }
  function policy() {
    const s = S(); ['luz', 'miel', 'savia', 'tonico', 'elixir'].forEach(k => g.collectAllOf(k));
    s.obj.act.slice().forEach(id => g.claimObj(id)); if (g.skip && s.obj.act.length) { const stuck = s.obj.act.find(id => /^(nombre|lema|emb|gorros|uniforme|roles|noche|dentro)$/.test(id)); if (stuck) g.skip(stuck); } while (s.bellotas > 0) g.openBellota();
    g.autoAssign(); if (s.raid) g.sendDefenders();
    const cap = g.caps(), low = ['luz', 'miel', 'savia'].sort((a, b) => s.res[a] / cap[a] - s.res[b] / cap[b])[0];
    if (g.pop() >= g.popCap() - 1) tryBuild('nido');
    if (s.res[low] / cap[low] < .4) tryBuild({ luz:'generador', miel:'panal', savia:'savia' }[low]);
    for (const k of want) if (!s.rooms.some(r => r.t === k) && g.pop() >= (g.ROOMS[k].pop || 0)) { tryBuild(k); break; }
    // si sobra ámbar, mejorar salas de producción
    for (const rm of s.rooms) if (rm.lv < 3 && ['generador', 'panal', 'savia', 'nido'].includes(rm.t) && s.amber > g.upCost(rm) * 3) g.upgrade(rm);
    // bajar si no hay sitio
    if (!s.rooms.some(r => g.canBuild('panal', r.r, r.c - 1) || g.canBuild('panal', r.r, r.c + r.w))) tryBuild('raiz');
  }
  while (t < hours * H) {
    const day = t % 86400, active = !sessions || sessions.some(([a, b]) => day >= a * H && day < b * H);
    if (!active) { let next = sessions.map(([a]) => a * H).find(a => a > day); if (next === undefined) next = 86400 + sessions[0][0] * H; const dt = next - day; c.adv(dt); g.offlineSim(dt); t += dt; continue; }
    for (let k = 0; k < 10; k++) { c.adv(1); g.tick(1); }
    t += 10; play += 10;
    if (play % 30 === 0) policy();
    const s = S(); ['luz', 'miel', 'savia'].forEach(k => { if (s.res[k] <= 0) short[k] += 10; });
    if (s.raid && !lastRaid) lastRaid = 1; if (!s.raid && lastRaid) { lastRaid = 0; (s.stats.raidsWon || 0) > raids.win ? raids.win++ : raids.lose++; }
    [10, 15, 20, 30, 40, 50, 60, 80].forEach(n => { if (g.pop() >= n) mark('pop' + n, play); });
    [5, 10, 15, 20].forEach(r => { if (Math.max(...s.rooms.map(x => x.r)) >= r) mark('fila' + r, play); });
    [3, 5, 10].forEach(n => { if (s.clan.lv >= n) mark('clan' + n, play); });
  }
  const s = S();
  return { dbg:{ faro:s.rooms.filter(r=>r.t==='faro').map(r=>[r.r,r.c,g.G?0:0, s.brotes.filter(b=>b.room===r.id).length, r.prog.toFixed(2)]), inc:s.rooms.filter(r=>r.inc).map(r=>r.t+':'+r.inc.foes.map(f=>f.k+Math.round(f.hp)).join('|')), maxr:Math.max(...s.rooms.map(r=>r.r)) }, src:{ wander:s.stats.wander||0, seeds:s.stats.brotados||0, faro:s.stats.faroArr||0, bel:s.stats.legends||0 }, log, playH:(play / H).toFixed(1), pop:g.pop(), cap:g.popCap(), rooms:s.rooms.length, amber:Math.round(s.amber), clan:s.clan.lv, raids, short:Object.fromEntries(Object.entries(short).map(([k, v]) => [k, (v / play * 100).toFixed(1) + '%'])), ko:s.stats.ko || 0, incidents:s.stats.incidents || 0, obj:Object.keys(s.obj.done).length };
}
module.exports = { run };
if (require.main === module) {
  const h = +process.argv[2] || 10, prof = process.argv[3] || 'activo', r = run(h, prof);
  console.log(`${prof.toUpperCase()} · ${h} h reales · ${r.playH} h jugadas`);
  console.log(Object.entries(r.log).map(([k, v]) => `${k}=${(v / 3600).toFixed(1)}h`).join('  '));
  console.log('origen', JSON.stringify(r.src), JSON.stringify(r.dbg)); console.log('final', JSON.stringify({ pop:r.pop + '/' + r.cap, salas:r.rooms, ambar:r.amber, clan:r.clan, raids:r.raids, sin_recurso:r.short, desmayos:r.ko, plagas:r.incidents, objetivos:r.obj }));
}
