// Simulador de economía de Pikiverso: carga data.js + game.js con tiempo virtual
const fs = require('fs'), vm = require('vm');
const G = require('path').join(__dirname, '..', 'js') + '/';
function load() {
  let T = Date.UTC(2026, 10, 30, 12);
  const ctx = { console, Math, JSON, Object, Array, String, Number, isFinite, Infinity, Set, Map, setTimeout, btoa:s=>Buffer.from(s,'binary').toString('base64'), atob:s=>Buffer.from(s,'base64').toString('binary'), unescape, escape, encodeURIComponent, decodeURIComponent, localStorage:{ getItem:()=>null, setItem(){} }, window:{} };
  ctx.Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super(T); } static now() { return T; } static UTC(...a) { return Date.UTC(...a); } };
  ctx.AU = new Proxy({}, { get:() => () => {} });
  vm.createContext(ctx);
  const src = fs.readFileSync(G + 'audio.js', 'utf8').replace(/const AU = \{[\s\S]*?\n\};\n/, '');
  vm.runInContext(fs.readFileSync(G + 'data.js', 'utf8') + '\n' + src + '\n' + fs.readFileSync(G + 'game.js', 'utf8') + '\nthis.__ = { ECON, get S(){return S;}, setState, newState, tick, recalc, RATES:()=>RATES, buyHab, buyStall, hireKeeper, buyUpgrade, buyUtil, UPG:()=>UPG, UTIL, HC0, HR, sumCost, SC0, SR, wi, U, keeperCost, unlockWorld, WORLD_UNLOCK, worldReq, travel, HP0, SP0, has, seedPotential, migrate, offline, collect, globalMult, claimMission, isDone, checkAll, passTier, claimAllPass, hatch, startBreed, hatchBreed, ownedSpecies, loginCheck, spinWheel, grantWheel };', ctx);
  ctx.adv = s => { T += s * 1000; };
  return ctx;
}
function run(cfg) {
  const ctx = load(), g = ctx.__; g.setState(g.newState('selva', 'sim')); const S = () => g.S;
  const log = {}, mark = (k, t) => { if (log[k] === undefined) log[k] = t; };
  let t = 0, playT = 0;
  const income = () => g.RATES().total || 0;
  function bestBuy() {
    const s = S(), opts = [], wk = s.cur, w = g.wi(wk), W = s.worlds[wk], R = g.RATES();
    W.hab.forEach((h, i) => { if (i > 0 && !W.hab[i - 1].l) return; const c = h.l ? g.sumCost(g.HC0(w, i), g.HR(i), h.l, 1) : g.HC0(w, i); const inc = h.l ? R[wk].hab[i] / h.l : g.HP0(w, i) * g.globalMult(); opts.push({ c, v:inc * (h.l && [9,24,49,99,149,199,299,399].includes(h.l) ? 3 : 1), f:() => g.buyHab(i, 1) }); if (h.l && !h.k && cfg.keepers) opts.push({ c:g.keeperCost(i), v:R[wk].hab[i] * (cfg.keeperValue || .3), f:() => g.hireKeeper(i) }); });
    if (W.hab.some(h => h.l)) W.st.forEach((l, j) => { if (j > 0 && !W.st[j - 1]) return; const c = g.sumCost(g.SC0(w, j), g.SR(), l, 1); const v = l ? R[wk].st[j] / l : g.SP0(w, j) * g.globalMult(); opts.push({ c, v, f:() => g.buyStall(j, 1) }); });
    for (const u of g.UPG()) if (!s.up[u.id] && (u.wk === wk || !u.wk)) { let base = 0; if (u.i >= 0) base = R[u.wk].hab[u.i]; else if (u.i === -1) base = R[u.wk].hab.reduce((a, b) => a + b, 0); else if (u.i === -2) base = R[u.wk].st.reduce((a, b) => a + b, 0); else base = R.total; opts.push({ c:u.cost, v:base * (u.x - 1), f:() => g.buyUpgrade(u.id) }); }
    return opts.filter(o => o.v > 0).sort((a, b) => b.v / b.c - a.v / a.c)[0];
  }
  const H = 3600, until = cfg.hours * H;
  while (t < until) {
    // horario: sesiones activas y tiempo fuera
    const day = t % 86400, active = cfg.always || cfg.sessions.some(([a, b]) => day >= a * H && day < b * H);
    if (!active) { // saltar a la próxima sesión
      let next = cfg.sessions.map(([a]) => a * H).find(a => a > day); if (next === undefined) next = 86400 + cfg.sessions[0][0] * H;
      const dt = next - day; ctx.adv(dt); g.offline(dt); t += dt; continue;
    }
    const step = 5; for (let k = 0; k < step; k++) { ctx.adv(1); g.tick(1); }
    t += step; playT += step;
    if (playT % 20 === 0) S().worlds[S().cur].hab.forEach((h, i) => { if (h.t > 0) g.collect(i); });
    if (playT % 30 === 0) { S().stats.pet += 20; S().mis.list.concat(S().mis.daily.list).forEach(m => g.isDone(m) && g.claimMission(m.id)); g.claimAllPass(); }
    for (let n = 0; n < 40; n++) { const b = bestBuy(); if (!b || b.c > S().piki) break; b.f(); }
    // mundos
    const nw = S().order[S().unlocked.length]; if (nw && g.has('worlds') && g.worldReq(S().unlocked.length).ok && S().piki >= g.WORLD_UNLOCK[S().unlocked.length]) { g.unlockWorld(nw); g.travel(nw); mark('world' + S().unlocked.length, playT); }
    const W0 = S().worlds[S().order[0]]; W0.hab.forEach((h, i) => { if (h.l) mark('hab' + i, playT); }); [10, 25, 50, 100, 200].forEach(l => { if (W0.hab[0].l >= l) mark('h0L' + l, playT); if (W0.hab.every(h => h.l >= l)) mark('all' + l, playT); });
    [5, 10, 20, 30, 50].forEach(l => { if (S().lvl >= l) mark('lvl' + l, playT); });
    if (cfg.migrate && g.has('migrate') && g.seedPotential() >= Math.max(cfg.migMin || 20, S().seeds * 1.2)) { mark('mig' + (S().stats.migrations + 1), playT); g.migrate(); }
  }
  const s = S(); return { log, playH:(playT / H).toFixed(1), lvl:s.lvl, worlds:s.unlocked.length, income:income().toExponential(2), seeds:s.seeds, migr:s.stats.migrations, life:s.life.toExponential(2), pass:g.passTier().t, ach:Object.keys(s.ach).length };
}
const fmtT = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, (v / 3600).toFixed(2) + 'h']));
module.exports = { run, fmtT };
if (require.main === module) {
  const r = run({ hours:+process.argv[2] || 10, always:true, keepers:true, migrate:true });
  console.log(r.playH, 'h jugadas', JSON.stringify(fmtT(r.log)), r);
}
