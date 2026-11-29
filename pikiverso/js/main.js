'use strict';
/* Arranque: pantalla de título, selección de mundo, bucle principal, autoguardado */
const Main = {
  pick:'selva', last:0, saveT:0,
  boot() {
    try { this.boot3d(); window.__booted = true; }
    catch (e) { console.error(e); window.__bootFail(e.noWebGL ? 'Tu celular o navegador no pudo activar los gráficos 3D (WebGL).' : null); }
  },
  boot3d() {
    R.init($('cv'));
    // estado temporal para dibujar el fondo del título
    setState(newState('selva', 'demo')); S.set.view = '3d'; S.set.zoom = 1.1;
    S.worlds.selva.hab.forEach((h, i) => { h.l = [120, 60, 30, 26, 12, 0, 0, 0][i]; h.k = i < 2 ? 1 : 0; }); S.worlds.selva.hab[1].h = '👑'; S.worlds.selva.hab[0].v = 'g'; S.worlds.selva.st = [55, 30, 26, 12, 0, 0];
    ['4,7', '6,8', '12,6', '3,11', '7,11', '16,11', '12,12', '5,6', '11,8', '17,9'].forEach((k, i) => S.worlds.selva.deco[k] = ['arbol', 'tulipan', 'fuente', 'girasol', 'farol', 'palma', 'noria', 'hongo', 'carrusel', 'casaarbol'][i]);
    S.hyb = { h_leon_mono:1, h_rana_tigre:1 }; S.pets = { perrito:3 }; S.pet = 'perrito';
    S.mis.story = 99; recalc(); R.resetWorld(); this.demo = true;
    UI.init(); this.title();
    requestAnimationFrame(t => this.loop(t));
    document.addEventListener('visibilitychange', () => { if (this.demo) return; if (document.hidden) save(); else this.catchUp(); });
    addEventListener('pagehide', () => { if (!this.demo) save(); });
  },
  loop(t) {
    requestAnimationFrame(n => this.loop(n));
    const dt = Math.min(.1, (t - (this.last || t)) / 1000); this.last = t;
    if (document.hidden) return;
    if (this.demo) { S.set.yaw += dt * .12; recalc(); }
    else { tick(dt); this.saveT -= dt; if (this.saveT <= 0) { this.saveT = 10; save(); } UI.frame(dt); }
    R.update(dt); R.draw();
  },
  catchUp() { const sec = (now() - S.last) / 1000; if (sec > 5) { const o = offline(sec); UI.later(() => UI.offline(o)); } },
  floaties() { let h = ''; const all = Object.values(SPECIES); for (let i = 0; i < 14; i++) { const s = all[Math.floor(Math.random() * all.length)]; h += `<span class="floaty" style="left:${Math.random() * 95}%;animation-duration:${9 + Math.random() * 10}s;animation-delay:-${Math.random() * 15}s;font-size:${26 + Math.random() * 26}px">${s.e}</span>`; } return h; },
  title() {
    const saved = loadLocal();
    $('title').innerHTML = this.floaties() + `<div class="logo">🐾 Pikiverso<small>TYCOON</small></div>
      <div class="tbox">
        ${saved ? `<button class="tbtn" id="tContinue">▶ Continuar «${esc(saved.name)}»<br><small style="font-size:12px">Nivel ${saved.lvl} · ${fmt(saved.life)} Pikitinis</small></button>` : ''}
        <button class="tbtn ${saved ? 'b2' : ''}" id="tNew">✨ Nueva partida</button>
        <button class="tbtn b3" id="tImp">📥 Importar copia de seguridad</button>
      </div>
      <div class="f2p">💚 100% gratis · sin micropagos · sin anuncios · todo se gana jugando</div>`;
    if (saved) $('tContinue').onclick = () => { AU.init(); this.start(saved); };
    $('tNew').onclick = () => { AU.init(); AU.click(); if (saved) { UI.modal(`<h2>¿Empezar de cero?</h2><p>Ya tienes un parque guardado. Si empiezas otro, se reemplazará. ¿Quieres exportar una copia antes?</p><button class="btn wide" data-act="exportTitle">📤 Exportar copia</button><button class="btn gold wide" id="mNew">Empezar nuevo</button><button class="btn no wide" data-act="closeModal">Cancelar</button>`); $('mNew').onclick = () => { UI.closeModal(); this.worldSelect(); }; ACT.exportTitle = () => download('pikiverso-copia.json', JSON.stringify({ app:'Pikiverso', v:1, fecha:new Date().toISOString(), parque:saved.name, sum:hashStr(JSON.stringify(saved)).toString(16), data:saved })); } else this.worldSelect(); };
    $('tImp').onclick = () => { AU.init(); UI.modal(`<span class="portrait">📥</span><h2>Importar copia</h2><button class="btn gold wide" data-act="importFile">📁 Elegir archivo .json</button><textarea id="imp" placeholder="…o pega aquí tu código"></textarea><button class="btn alt wide" data-act="importPaste">Importar código</button><button class="btn no wide" data-act="closeModal">Cancelar</button>`); };
    const origOk = ACT.importOk; ACT.importOk = () => { if (this.demo && UI.pending) { const d = UI.pending; UI.pending = null; UI.closeModal(); this.start(d); save(); return; } origOk(); };
  },
  worldSelect() {
    $('title').innerHTML = this.floaties() + `<div class="logo" style="font-size:min(9vw,40px)">Elige tu mundo inicial</div>
      <div class="tbox"><div class="wgrid">${WORLDS.map(w => `<button class="wcard ${w.k === this.pick ? 'on' : ''}" data-w="${w.k}" style="background:linear-gradient(160deg,${w.sky[1]},${w.sky[0]})"><span class="we">${w.e}</span><div class="wa">${w.n}</div><div style="font-size:18px;letter-spacing:-2px">${w.sp.slice(0, 4).map(s => s[2]).join('')}</div><div class="wd">${w.d}</div></button>`).join('')}</div>
      <input type="text" id="tName" maxlength="28" placeholder="Nombre de tu parque" value="Parque Pikitini">
      <button class="tbtn" id="tGo">🎉 ¡Abrir el parque!</button>
      <button class="tbtn b3" id="tBack">← Volver</button></div>
      <div class="f2p">Los otros 5 mundos se desbloquean jugando 🌍</div>`;
    document.querySelectorAll('.wcard').forEach(b => b.onclick = () => { this.pick = b.dataset.w; document.querySelectorAll('.wcard').forEach(c => c.classList.toggle('on', c === b)); AU.voice(SPECIES[WK[this.pick].sp[0][0]]); S.cur = this.pick; S.worlds[this.pick] = S.worlds[this.pick] || JSON.parse(JSON.stringify(S.worlds.selva)); S.unlocked = [this.pick]; recalc(); R.resetWorld(); });
    $('tBack').onclick = () => this.title();
    $('tGo').onclick = () => { const n = $('tName').value.trim() || 'Parque Pikitini'; const s = newState(this.pick, n); s.set.view = '3d'; this.start(s, true); };
  },
  start(state, fresh) {
    this.demo = false; setState(state); $('title').classList.add('hidden'); $('hud').classList.remove('hidden');
    R.cam = { x:10, y:10 }; R.resetWorld(); R.resize(); UI.syncSide(); AU.init(); AU.apply(); AU.music(S.cur); UI.hud();
    const lg = loginCheck();
    if (fresh) { save(); setTimeout(() => UI.npc('lulu'), 500); }
    else { const gift = veteranGift(); this.catchUp(); if (gift) { save(); UI.later(() => UI.news(gift)); } if (lg) UI.later(() => UI.calendar(lg)); }
  },
};
Main.boot();
