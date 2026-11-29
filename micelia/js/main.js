'use strict';
/* Micelia — arranque */
const Main = {
  last:0, saveT:0, demo:true,
  boot() {
    try { this.boot3d(); window.__booted = true; }
    catch (e) { console.error(e); window.__bootFail(/WebGL/i.test(String(e && e.message)) ? 'Tu navegador no pudo activar los gráficos 3D (WebGL).' : null); }
  },
  boot3d() {
    R.init($('cv'));
    newGame('demo'); for (let i = 0; i < 6; i++) mkBrote(); autoAssign(); S.set.mus = 0; R.rebuild(); R.dist = 28; R.tx = 12; R.ty = -3;
    UI.init(); this.title(); requestAnimationFrame(t => this.loop(t));
    document.addEventListener('visibilitychange', () => { if (this.demo) return; if (document.hidden) save(); else this.catchUp(); });
    addEventListener('pagehide', () => { if (!this.demo) save(); });
  },
  loop(t) {
    requestAnimationFrame(n => this.loop(n));
    const dt = Math.min(.1, (t - (this.last || t)) / 1000); this.last = t; if (document.hidden) return;
    if (this.demo) { R.tx = 12 + Math.sin(t / 4000) * 6; }
    else { tick(dt); this.saveT -= dt; if (this.saveT <= 0) { this.saveT = 10; save(); } UI.frame(dt); }
    R.update(dt); R.draw();
  },
  catchUp() {
    const sec = (now() - S.last) / 1000; if (sec < 30) return;
    const o = offlineSim(sec), ready = S.rooms.filter(r => r.ready).length, back = S.brotes.filter(b => b.exp && b.exp.ret && now() >= b.exp.ret).length + S.quests.filter(q => now() >= q.end).length;
    UI.later(() => UI.modal(`<div style="font-size:60px">🌙</div><h2>¡Bienvenido de vuelta!</h2><p>Estuviste fuera ${fmtT(sec)}${sec > o.sec ? ' (cuentan 12 h)' : ''}.<br>Tus Brotes siguieron trabajando.</p><div class="note" style="text-align:left">🏭 ${ready} salas con producción lista para recoger<br>${back ? `🌲 ${back} expediciones/misiones esperan<br>` : ''}🍯 Mientras no estás, el clan consume la mitad y nunca se queda en cero.</div><button class="btn gold wide" data-act="closeModal">¡Al trabajo!</button>`));
  },
  title() {
    const saved = load(); $('title').classList.remove('hidden');
    $('title').innerHTML = `<div class="logo">🍄 Micelia<small>EL CLAN DE LAS RAÍCES</small></div>
      <div class="tbox">${saved ? `<button class="tbtn" id="tCont">▶ Continuar · ${esc(saved.clan.name)}<br><small style="font-size:12px">${saved.brotes.length} Brotes · nivel de clan ${saved.clan.lv}</small></button>` : ''}
      <button class="tbtn ${saved ? 'b2' : ''}" id="tNew">🌱 Fundar un clan nuevo</button><button class="tbtn b3" id="tImp">📥 Importar copia</button></div>
      <div class="f2p">💚 Juego original y gratis · sin micropagos · sin anuncios</div>`;
    if (saved) $('tCont').onclick = () => { AU.init(); this.start(saved); };
    $('tNew').onclick = () => { AU.init(); AU.click(); this.found(!!saved); };
    $('tImp').onclick = () => { AU.init(); UI.modal('<h2>📥 Importar copia</h2><button class="btn gold wide" data-act="importFile">📁 Elegir archivo</button><textarea id="imp" placeholder="…o pega tu código"></textarea><button class="btn alt wide" data-act="importPaste">Importar</button><button class="btn no wide" data-act="closeModal">Cancelar</button>'); };
  },
  found(hasSave) {
    const emb = { shape:'escudo', icon:'🍄', c1:'#7e57c2', c2:'#ffd54f' };
    const draw = () => { $('tEmb').src = UI.emblemCanvas(emb, 128).toDataURL(); };
    $('title').innerHTML = `<div class="logo" style="font-size:min(9vw,40px)">Funda tu clan</div><div class="tbox" style="background:rgba(255,255,255,.08);padding:14px;border-radius:20px">
      <div style="text-align:center"><img id="tEmb" width="110" height="110"></div>
      <input type="text" id="tName" maxlength="30" value="Clan de las Raíces" placeholder="Nombre del clan">
      <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center">${EMB_SHAPES.map(s => `<button class="tbtn b3" style="padding:8px 10px;font-size:12px" data-s="${s.k}">${s.n}</button>`).join('')}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;font-size:24px">${EMB_ICONS.slice(0, 8).map(i => `<button data-i="${i}" style="font-size:26px">${i}</button>`).join('')}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center">${PALETTE.map(c => `<button data-c="${c}" style="width:30px;height:30px;border-radius:50%;background:${c};border:2px solid #fff"></button>`).join('')}</div>
      ${hasSave ? '<div style="font-size:12px;color:#ffcc80;text-align:center">⚠️ Esto reemplaza tu clan guardado (exporta antes si quieres conservarlo).</div>' : ''}
      <button class="tbtn" id="tGo">🍄 ¡Fundar!</button><button class="tbtn b3" id="tBack">← Volver</button></div>`;
    draw();
    document.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { emb.shape = b.dataset.s; draw(); AU.pop(); });
    document.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { emb.icon = b.dataset.i; draw(); AU.pop(); });
    document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { emb.c1 = b.dataset.c; draw(); AU.pop(); });
    $('tBack').onclick = () => this.title();
    $('tGo').onclick = () => { const s = newGame($('tName').value.trim() || 'Clan de las Raíces'); s.clan.emb = emb; S.stats.emb = 3; this.start(s, true); };
  },
  start(st, fresh) {
    this.demo = false; S = window.S = st; $('title').classList.add('hidden'); $('hud').classList.remove('hidden');
    refreshObj(); R.rebuild(); R.tx = 10; R.ty = -2; R.dist = 26; AU.init(); AU.apply(); if (S.set.mus) AU.music(); UI.hud(); save();
    if (fresh) UI.later(() => UI.modal(`<div style="font-size:64px">🌱</div><h2>¡Bienvenido, líder!</h2><p>Bajo este hongo gigante vive tu clan de <b>Brotes</b>. Mantén la ⚡ Luz, la 🍯 Miel y la 💧 Savia, excava hacia lo profundo y protege la Puerta del Tronco.</p><div class="note" style="text-align:left">👆 Toca una sala para <b>entrar y verla en 3D</b><br>🟠 Toca los iconos sobre las salas para recoger<br>🔨 Construye nuevas salas<br>🎯 Mira tus objetivos (botón de la derecha)<br>🌰 ¡Tienes una bellota sorpresa de regalo!</div><button class="btn gold wide" data-act="closeModal">¡Empezar!</button>`));
    else this.catchUp();
    const di = dailyCheck(); if (di !== null && !fresh) UI.later(() => UI.daily(di));
  },
};
Main.boot();
