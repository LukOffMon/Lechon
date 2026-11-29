'use strict';
/* Micelia — interfaz móvil */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]);
const UI = {
  panel:null, tab:null, arg:null, busy:0, rT:0, hT:0, q:[],
  init() {
    document.querySelectorAll('#nav button').forEach(b => b.onclick = () => { AU.init(); AU.click(); this.open(b.dataset.p); });
    $('sh-x').onclick = () => this.close();
    $('clanbtn').onclick = () => this.open('clan');
    $('track').onclick = () => { AU.click(); this.objectives(); };
    $('collectAll').onclick = () => { AU.init(); let tot = 0, amb = 0; ['luz', 'miel', 'savia', 'tonico', 'elixir'].forEach(k => { const r = collectAllOf(k); tot += r.tot; amb += r.amb; }); const b = $('collectAll').getBoundingClientRect(); R.burst(b.left + 40, b.top, '🟠', 10); R.floater(b.left + 40, b.top - 20, `+${amb} 🟠`); this.flyAmber(b.left + 40, b.top); };
    $('b-obj').onclick = () => this.objectives(); $('b-bel').onclick = () => this.bellota();
    $('b-auto').onclick = () => { const n = autoAssign(); stat('autoUsed'); this.toast({ t:n ? `🧭 ${n} Brotes colocados según su mejor talento` : 'Todos tienen trabajo o no queda sitio' }); };
    $('b-zoom').onclick = () => { this.leaveRoom(); R.dist = 46; R.tx = COLS * CW / 2; R.ty = -Math.min(6, Math.max(...S.rooms.map(r => r.r)) / 2) * CH; };
    const sb = $('sh-b'); sb.addEventListener('pointerdown', () => this.busy = 1); addEventListener('pointerup', () => setTimeout(() => this.busy = 0, 300));
    sb.addEventListener('scroll', () => { this.busy = 1; clearTimeout(this.sT); this.sT = setTimeout(() => this.busy = 0, 400); }, { passive:true });
    document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el) return; AU.init(); const f = ACT[el.dataset.act]; if (f) f(el.dataset.a, el); });
    $('sh-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { AU.click(); this.tab = b.dataset.tab; this.render(); $('sh-b').scrollTop = 0; } });
    $('file').onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => this.importText(r.result); r.readAsText(f); e.target.value = ''; };
    on('toast', t => this.toast(t)); on('rooms', () => this.rT = 0); on('brotes', () => this.rT = 0); on('raid', () => this.rT = 0);
  },
  // ---------- HUD ----------
  hud() {
    const c = caps();
    const nr = netRates();
    ['luz', 'miel', 'savia'].forEach(k => { const g = $('g-' + k), v = S.res[k], p = v / c[k], n = nr[k].p - nr[k].c; const h = `<div class="lab"><span>${RES[k].e} ${Math.floor(v)}</span><span style="color:${n >= 0 ? '#a5d6a7' : '#ff8a80'}">${n >= 0 ? '+' : ''}${n.toFixed(1)}/min</span></div><div class="bar"><i style="width:${p * 100}%;background:${RES[k].c}"></i></div>`; if (g.innerHTML !== h) g.innerHTML = h; g.classList.toggle('low', p < .12); });
    $('amber').textContent = fmt(S.amber); $('popc').textContent = pop() + '/' + popCap(); const hp = Math.round(clanHap()); $('hapc').textContent = hp + '%'; $('hapc').previousElementSibling.textContent = hp >= 75 ? '😄' : hp >= 50 ? '🙂' : '😟';
    ['luz', 'miel', 'savia'].forEach(k => $('g-' + k).onclick = () => this.balance());
    if ($('clanname').textContent !== S.clan.name) { $('clanname').textContent = S.clan.name; this.drawEmb($('embmini'), S.clan.emb); }
    badge('bd-obj', S.obj.ready); badge('bd-bel', S.bellotas); badge('bd-exp', S.brotes.filter(b => b.exp && b.exp.ret && now() >= b.exp.ret - 1000).length);
    badge('bd-q', S.quests.filter(q => now() >= q.end).length); badge('bd-clan', S.brotes.filter(b => !b.kid && home(b) && !b.room).length);
    let a = '';
    // tarjeta de guía u objetivo
    const tr = $('track'); let th = '';
    if ((S.tut || 0) < TUT.length) th = `<span class="ic">🌱</span><span class="tx"><b>Guía de Lumi ${S.tut + 1}/${TUT.length}</b>${esc(TUT[S.tut].t)}</span>`;
    else { const o = S.obj.act.map(objById).filter(Boolean).sort((x, y) => objProg(y) / y.n - objProg(x) / x.n)[0]; if (o) { const pr = objProg(o); th = `<span class="ic">${pr >= o.n ? '✅' : '🎯'}</span><span class="tx"><b>Objetivo${pr >= o.n ? ' · ¡toca para cobrar!' : ''}</b>${esc(o.t)}<div class="bar"><i style="width:${pr / o.n * 100}%"></i></div></span><span>🟠${o.rw}</span>`; tr.classList.toggle('ok', pr >= o.n); } }
    tr.classList.toggle('hidden', !th || !!this.panel); if (tr.innerHTML !== th) tr.innerHTML = th;
    // recoger todo
    const ready = S.rooms.filter(r => r.ready).length, ca = $('collectAll'); ca.classList.toggle('hidden', ready < 2); const ct = `🧺 Recoger todo (${ready})`; if (ca.textContent !== ct) ca.textContent = ct;
    // ascensor rápido por capas
    const deep = this.maxRow(), lay = LAYERS.filter(L => L.from <= deep), lh = lay.map((L, i) => `<button style="background:${L.c}" data-act="layer" data-a="${L.from}" title="${L.n}">${['🟫', '🧱', '🪨', '💎', '🔥'][LAYERS.indexOf(L)]}</button>`).join('');
    if ($('layers').dataset.h !== lh) { $('layers').innerHTML = lh; $('layers').dataset.h = lh; }
    $('hud').classList.toggle('room', !!R.focus);
    if (S.raid) a += `<div class="alert">⚔️ ${esc(S.raid.name)} ${S.raid.door > 0 ? '· golpea la puerta' : '· en ' + (roomById(S.raid.at) ? ROOMS[roomById(S.raid.at).t].n : '')}<button data-act="defend">¡Defender!</button></div>`;
    if (raidWarn()) a += `<div class="alert warn">🛡️ La vigía avista una incursión en ~${fmtT(S.raidT)}<button data-act="prepDoor">Preparar</button></div>`;
    if (S.ev && S.ev.end > now()) { const E = EVENTS[S.ev.k]; a += `<div class="alert ev">${E.e} ${E.n} · ${fmtT((S.ev.end - now()) / 1000)}${S.ev.offer && !S.ev.offer.sold ? '<button data-act="merchant">Ver</button>' : ''}</div>`; }
    S.rooms.filter(r => r.inc).forEach(r => a += `<div class="alert">🚨 ${FOES[r.inc.foes[0].k].n} en ${ROOMS[r.t].n}<button data-act="goRoom" data-a="${r.id}">Ir</button></div>`);
    if (S.res.luz <= 0) a += '<div class="alert">⚡ ¡Sin luz! Las salas se apagan. Pon Brotes en el Generador.</div>';
    if ($('alerts').innerHTML !== a) $('alerts').innerHTML = a;
  },
  maxRow() { return Math.max(...S.rooms.map(r => r.r)); },
  frame(dt) {
    this.hT -= dt; if (this.hT <= 0) { this.hT = .25; this.hud(); if (R.focus) this.roomBar(); }
    this.rT -= dt; if (this.panel && this.rT <= 0 && !this.busy) { this.rT = 1; this.render(); }
  },
  toast(o) { const d = document.createElement('div'); d.className = 'toast ' + (o.c || ''); d.textContent = o.t; $('toasts').appendChild(d); setTimeout(() => d.remove(), 3300); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); },
  flyAmber(x, y) { const tg = $('amber').getBoundingClientRect(); for (let i = 0; i < 3; i++) { const c = document.createElement('div'); c.className = 'flyamb'; c.textContent = '🟠'; c.style.left = x + 'px'; c.style.top = y + 'px'; document.body.appendChild(c); setTimeout(() => { c.style.transform = `translate(${tg.left - x}px,${tg.top - y}px) scale(.5)`; c.style.opacity = '.3'; }, 30 + i * 80); setTimeout(() => c.remove(), 900); } },
  // ---------- emblema ----------
  drawEmb(cv, e) {
    const g = cv.getContext('2d'), s = cv.width, c = s / 2; g.clearRect(0, 0, s, s); g.save(); g.translate(c, c); g.beginPath();
    const r = s * .46;
    if (e.shape === 'circulo') g.arc(0, 0, r, 0, 7);
    else if (e.shape === 'escudo') { g.moveTo(-r * .85, -r * .85); g.lineTo(r * .85, -r * .85); g.lineTo(r * .85, 0); g.quadraticCurveTo(r * .8, r * .7, 0, r); g.quadraticCurveTo(-r * .8, r * .7, -r * .85, 0); g.closePath(); }
    else if (e.shape === 'estrella') for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * .5 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    else if (e.shape === 'hoja') { g.moveTo(0, -r); g.quadraticCurveTo(r, -r * .2, 0, r); g.quadraticCurveTo(-r, -r * .2, 0, -r); }
    else if (e.shape === 'hongo') { g.arc(0, -r * .1, r, Math.PI, 0); g.lineTo(r * .35, -r * .1); g.lineTo(r * .35, r * .9); g.lineTo(-r * .35, r * .9); g.lineTo(-r * .35, -r * .1); g.closePath(); }
    else { g.moveTo(0, -r); g.lineTo(r, 0); g.lineTo(0, r); g.lineTo(-r, 0); g.closePath(); }
    g.fillStyle = e.c1; g.fill(); g.lineWidth = s * .06; g.strokeStyle = e.c2; g.stroke();
    g.font = `${s * .42}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e.icon, 0, s * .03); g.restore();
  },
  emblemCanvas(e, s) { const c = document.createElement('canvas'); c.width = c.height = s; this.drawEmb(c, e); return c; },
  embImg(e, s = 40) { return `<img src="${this.emblemCanvas(e, 96).toDataURL()}" width="${s}" height="${s}" style="vertical-align:middle">`; },
  // ---------- salas ----------
  enterRoom(id) { const rm = roomById(id); if (!rm) return; R.focus = id; R.yaw = 0; R.fit = 1; this.close(); $('buildbar').classList.add('hidden'); R.build = null; R.buildGhost(); S.stats.visited = S.stats.visited || []; if (!S.stats.visited.includes(rm.t)) S.stats.visited.push(rm.t); this.roomBar(true); $('roombar').classList.remove('hidden'); },
  leaveRoom() { if (R.focus) { R.dist = Math.max(R.dist, 18); } R.focus = null; $('roombar').classList.add('hidden'); },
  roomBar(force) {
    const rm = roomById(R.focus); if (!rm) return this.leaveRoom(); const D = ROOMS[rm.t], ws = workers(rm), cap = rm.t === 'puerta' ? 4 : capOf(rm);
    let info = D.d;
    if (D.res) info = rm.ready ? `¡Listo! ${cycleAmount(rm)} ${RES[D.res].e} para recoger` : ws.length ? `Produce ${cycleAmount(rm)} ${RES[D.res].e} cada ${fmtT(cycleTime(rm))} · ${powerOn() || rm.t === 'generador' ? Math.round(rm.prog * 100) + '%' : 'sin luz'}` : `Necesita Brotes con ${STATS[D.stat].e} ${STATS[D.stat].n}`;
    if (D.train) info = `Entrena ${STATS[D.train].e} ${STATS[D.train].n} (máx. 10)`;
    if (rm.t === 'nido') { const ready = ws.filter(b => b.hap >= 55 && now() >= (b.seedCd || 0)).length, rest = ws.filter(b => now() < (b.seedCd || 0)); info = `Población +${rm.w * (6 + 2 * (rm.lv - 1))}. ` + (pop() >= popCap() ? 'Clan lleno: construye más Nidos.' : kidsGrowing() >= kidCap() ? `Ya crecen ${kidsGrowing()} brotecitos (máx. ${kidCap()}).` : ready >= 2 ? 'Semilla: ' + Math.round(rm.prog * 100) + '%' : rest.length ? `${rest[0].n.split(' ')[0]} descansa ${fmtT(((rest[0].seedCd) - now()) / 1000)} tras plantar.` : 'Pon 2 Brotes felices (55%+) para plantar una semilla.'); }
    if (rm.t === 'faro') info = pop() >= popCap() ? 'Sin espacio: construye más Nidos' : `Próximo visitante: ${Math.round(rm.prog * 100)}%`;
    if (rm.t === 'puerta') info = `Resistencia ${150 * rm.lv}. Hasta 4 guardias defienden aquí.`;
    if (rm.inc) info = `🚨 ${FOES[rm.inc.foes[0].k].n}: ${rm.inc.foes.length} · ${ws.filter(b => !b.ko).length ? '¡tus Brotes luchan!' : 'nadie lucha: ¡se extiende!'}`;
    const cards = ws.map(b => `<button class="wcard" data-act="brote" data-a="${b.id}"><span class="lvl">${b.lv}</span><span class="f" style="background:${b.look.skin}">${b.ko ? '😵' : faceE(b)}</span>${esc(b.n.split(' ')[0])}<div class="hpb"><i style="width:${b.hp / maxHp(b) * 100}%"></i></div>${D.stat ? `<b style="color:${STATS[D.stat].c}">${STATS[D.stat].e}${statOf(b, D.stat)}</b>` : ''}</button>`).join('') + (cap && ws.length < cap && rm.t !== 'raiz' ? `<button class="wcard add" data-act="pickFor" data-a="${rm.id}"><span class="f">➕</span>Asignar</button>` : '');
    let acts = '';
    if (rm.ready) acts += `<button class="btn gold" data-act="collect" data-a="${rm.id}">Recoger</button>`;
    if (D.res && !rm.ready && !rm.inc && ws.length) acts += `<button class="btn red" data-act="rush" data-a="${rm.id}">⚡ Apresurar<small>${Math.round(rushFail(rm) * 100)}% riesgo</small></button>`;
    if (rm.inc && S.res.elixir >= 1) acts += `<button class="btn alt" data-act="elixir" data-a="${rm.id}">🧪 Elixir</button>`;
    if (rm.inc || (S.raid && S.raid.at === rm.id)) acts += `<button class="btn red" data-act="defendHere" data-a="${rm.id}">⚔️ Refuerzos</button>`;
    if ((rm.t === 'taller' || rm.t === 'costurero')) acts += rm.craft ? (rm.craft.end <= now() ? `<button class="btn gold" data-act="craftGet" data-a="${rm.id}">🎁 Recoger</button>` : `<button class="btn no">🔨 ${fmtT((rm.craft.end - now()) / 1000)}</button>`) : `<button class="btn alt" data-act="craftMenu" data-a="${rm.id}">🔨 Fabricar</button>`;
    if (rm.lv < 3 && rm.t !== 'raiz') acts += `<button class="btn ${S.amber >= upCost(rm) ? '' : 'no'}" data-act="upgrade" data-a="${rm.id}">⬆️ Mejorar<small>🟠 ${fmt(upCost(rm))}</small></button>`;
    if (!D.fixed && !ws.length && !rm.inc) acts += `<button class="btn no sm" data-act="demolish" data-a="${rm.id}">🗑️</button>`;
    acts += `<button class="btn no sm" data-act="leave">✕</button>`;
    const ef = roomEff(rm); if (ef !== null && ws.length) info += ` · eficiencia ${ef}%`;
    const h = `<div class="rb-h"><span class="big">${D.e}</span><div class="grow"><div class="t">${D.n} ${'★'.repeat(rm.lv - 1)} <small style="color:#9575cd">${layerOf(rm.r).n}${layerOf(rm.r).bonus ? ' +' + Math.round(layerOf(rm.r).bonus * 100) + '%' : ''}</small></div><div class="s">${info}</div></div></div><div class="wk">${cards}</div><div class="rb-row">${acts}</div><div class="s" style="font-size:10.5px;color:#9a8ab0;text-align:center">Arrastra para girar · pellizca para acercar · doble toque o toca fuera para salir</div>`;
    if (force || $('roombar').dataset.h !== h) { $('roombar').innerHTML = h; $('roombar').dataset.h = h; }
  },
  afterBuild(rm) { this.toast({ t:`🔨 ${ROOMS[rm.t].n} construido`, c:'good' }); R.buildGhost(); if (S.amber < roomCost(R.build, rm.r)) this.endBuild(); },
  endBuild() { R.build = null; R.buildGhost(); $('buildbar').classList.add('hidden'); },
  startBuild(t) { this.close(); this.leaveRoom(); R.build = t; R.buildGhost(); R.dist = Math.max(R.dist, 32); const D = ROOMS[t]; $('buildbar').classList.remove('hidden'); $('buildbar').innerHTML = `<span style="font-size:30px">${D.e}</span><div style="flex:1">${D.n}<br><small>Toca una casilla verde · 🟠 ${fmt(roomCost(t, 0))}+ (más caro en capas profundas)</small></div><button class="btn no sm" data-act="endBuild">Listo</button>`; if (!R.valid.length) this.toast({ t:'No hay sitio: construye una Raíz ascensor para bajar', c:'bad' }); },
  // ---------- paneles ----------
  open(p, tab, arg) { this.panel = p; this.arg = arg; this.tab = tab || { clan:'miembros', explore:'activos', more:'guardar', items:'inv', brote:'ficha' }[p] || null; this.render(); $('sh-b').scrollTop = 0; $('sheet').classList.add('open'); },
  close() { $('sheet').classList.remove('open'); this.panel = null; },
  tabs(list) { $('sh-tabs').innerHTML = list.map(([k, n]) => `<button data-tab="${k}" class="${this.tab === k ? 'on' : ''}">${n}</button>`).join(''); },
  brote(id) { this.open('brote', 'ficha', id); },
  render() {
    const p = this.panel; if (!p) return; $('sh-tabs').innerHTML = ''; let t = '', h = '';
    if (p === 'build') { t = '🔨 Construir'; h = this.buildP(); }
    else if (p === 'clan') { t = '👥 ' + esc(S.clan.name); h = this.clanP(); }
    else if (p === 'brote') { const b = S.brotes.find(x => x.id === this.arg); if (!b) return this.close(); t = (b.leg ? '🌟 ' : '🌱 ') + esc(b.n); h = this.broteP(b); }
    else if (p === 'pick') { t = '➕ Asignar a ' + ROOMS[roomById(this.arg).t].n; h = this.pickP(roomById(this.arg)); }
    else if (p === 'explore') { t = '🌲 Bosque Gigante'; h = this.exploreP(); }
    else if (p === 'quests') { t = '🗺️ Misiones'; h = this.questsP(); }
    else if (p === 'items') { t = '🎒 Equipo'; h = this.itemsP(); }
    else if (p === 'more') { t = '⚙️ Más'; h = this.moreP(); }
    $('sh-t').innerHTML = t; $('sh-b').innerHTML = h;
  },
  buildP() {
    return `<div class="note">Las salas iguales y del mismo nivel se <b>fusionan</b> al construirlas juntas (hasta 3 de ancho): producen más y rinden mejor. Para bajar a otra capa, construye una 🪜 Raíz ascensor.</div><div class="grid">` + BUILDABLE.map(k => { const D = ROOMS[k], lock = pop() < (D.pop || 0), c = roomCost(k, 0); return `<button class="card ${lock ? 'lock' : ''}" data-act="${lock ? 'nope' : 'build'}" data-a="${k}"><span class="em">${D.e}</span>${D.n}<br>${lock ? `🔒 ${D.pop} Brotes` : `<b style="color:${S.amber >= c ? '#2e7d32' : '#90a4ae'}">🟠 ${fmt(c)}</b>`}<br><small style="color:#8a7aa0">${D.stat ? STATS[D.stat].e + ' ' + STATS[D.stat].n : ''}</small></button>`; }).join('') + '</div>';
  },
  pickP(rm) {
    const D = ROOMS[rm.t], k = D.stat || 'mus', list = adults().filter(b => home(b) && b.room !== rm.id).sort((a, b) => statOf(b, k) - statOf(a, k));
    return `<div class="note">Ordenados por ${STATS[k].e} ${STATS[k].n}. Un Brote rinde más y es más feliz en la sala de su mejor talento.</div>` + list.map(b => { const cur = b.room && roomById(b.room); return `<div class="row" data-act="assignTo" data-a="${b.id}|${rm.id}"><div class="em" style="background:${b.look.skin};border-radius:50%">${faceE(b)}</div><div class="mid"><div class="t">${esc(b.n)} · Nv ${b.lv}</div><div class="s">${STATS[k].e} ${statOf(b, k)} · ${cur ? 'ahora en ' + ROOMS[cur.t].n : 'sin trabajo'}</div></div><button class="btn sm">Elegir</button></div>`; }).join('');
  },
  statRows(b) { return SK.map(k => { const base = b.st[k], tot = statOf(b, k); return `<div class="statrow"><span class="n">${STATS[k].e} ${STATS[k].n}</span><div class="bar"><i style="width:${base / 17 * 100}%;background:${STATS[k].c}"></i>${tot > base ? `<b style="left:${base / 17 * 100}%;width:${(tot - base) / 17 * 100}%"></b>` : ''}</div><span class="v">${tot}</span></div>`; }).join(''); },
  broteP(b) {
    this.tabs([['ficha', '📋 Ficha'], ['equipo', '🗡️ Equipo'], ['estilo', '🎨 Estilo']]);
    const rm = b.room && roomById(b.room);
    if (this.tab === 'equipo') {
      const tool = b.tool && invItem(b.tool), cape = b.capeItem && invItem(b.capeItem);
      return `<h4>🗡️ Herramienta</h4>${tool ? this.itemRow(tool, `<button class="btn no sm" data-act="unequip" data-a="${b.id}|tool">Quitar</button>`) : '<p>Sin herramienta (pelea con las manos).</p>'}<h4>🧥 Capa</h4>${cape ? this.itemRow(cape, `<button class="btn no sm" data-act="unequip" data-a="${b.id}|cape">Quitar</button>`) : '<p>Sin capa.</p>'}
        <h4>🎒 Del inventario</h4>` + (S.inv.filter(i => !ownerOf(i)).map(i => this.itemRow(i, `<button class="btn sm" data-act="equip" data-a="${b.id}|${i.id}">Equipar</button>`)).join('') || '<p>No hay objetos libres. Explora, haz misiones o fabrica.</p>');
    }
    if (this.tab === 'estilo') {
      const L = b.look, sw = (key, arr) => `<div class="sw">${arr.map(c => `<button style="background:${c}" class="${L[key] === c ? 'on' : ''}" data-act="look" data-a="${b.id}|${key}|${c}"></button>`).join('')}</div>`;
      return `<h4>✏️ Nombre</h4><input type="text" id="bname" maxlength="24" value="${esc(b.n)}"><button class="btn alt wide" data-act="rename" data-a="${b.id}">Guardar nombre</button>
        <h4>🏷️ Título en el clan</h4><div class="grid">${ROLES.map(r => `<button class="card ${b.role === r ? 'on' : ''}" data-act="role" data-a="${b.id}|${esc(r)}">${esc(r)}</button>`).join('')}</div>
        <h4>🎩 Gorro</h4><div class="grid">${HATS.map(hh => `<button class="card ${L.hat === hh.k ? 'on' : ''}" data-act="look" data-a="${b.id}|hat|${hh.k}">${hh.n}</button>`).join('')}</div>
        <h4>🎨 Color del gorro</h4>${sw('hatC', PALETTE)}<h4>👕 Color de la ropa</h4>${sw('cape', PALETTE)}<h4>🌱 Piel</h4>${sw('skin', SKINS)}
        <h4>😊 Cara</h4><div class="grid">${FACES.map(f => `<button class="card ${L.face === f.k ? 'on' : ''}" data-act="look" data-a="${b.id}|face|${f.k}">${f.n}</button>`).join('')}</div>`;
    }
    const where = b.exp ? '🌲 Explorando el Bosque' : b.quest ? '🗺️ En una misión' : b.kid ? `🌱 Creciendo (${fmtT((b.kid - now()) / 1000)})` : rm ? `${ROOMS[rm.t].e} ${ROOMS[rm.t].n}` : '😴 Sin trabajo';
    return `<div class="hero"><span class="big" style="display:inline-block;width:76px;height:76px;line-height:76px;border-radius:50%;background:${b.look.skin}">${faceE(b)}</span><h3>${esc(b.n)}</h3><div class="s">«${esc(b.role)}» · Nivel ${b.lv} · ${where}</div></div>
      <div class="statrow"><span class="n">❤️ Salud</span><div class="bar"><i style="width:${b.hp / maxHp(b) * 100}%;background:#66bb6a"></i></div><span class="v">${Math.round(b.hp)}</span></div>
      <div class="statrow"><span class="n">😊 Felicidad</span><div class="bar"><i style="width:${b.hap}%;background:#ffca28"></i></div><span class="v">${Math.round(b.hap)}%</span></div>
      <div class="statrow"><span class="n">⭐ Exp.</span><div class="bar"><i style="width:${b.xp / xpNeed(b) * 100}%;background:#9575cd"></i></div><span class="v">${b.lv}</span></div>
      <h4>Talentos <small style="color:#9a8ab0">(rayado = bonus de la capa)</small></h4>${this.statRows(b)}
      <div class="rb-row" style="margin-top:10px">${home(b) && !b.kid ? `<button class="btn alt" data-act="assignMenu" data-a="${b.id}">📍 Cambiar de sala</button><button class="btn" data-act="sendExp" data-a="${b.id}">🌲 Explorar</button>` : ''}${b.hp < maxHp(b) && S.res.tonico >= 1 && home(b) ? `<button class="btn red" data-act="heal" data-a="${b.id}">🧃 Curar</button>` : ''}${b.room ? `<button class="btn no" data-act="unassign" data-a="${b.id}">Quitar de la sala</button>` : ''}</div>`;
  },
  itemRow(i, btn) { const d = itemDef(i); return `<div class="row"><div class="em">${i.kind === 'tool' ? '🗡️' : '🧥'}</div><div class="mid"><div class="t rar${d.r}">${d.n}</div><div class="s">${RARITY[d.r].n} · ${i.kind === 'tool' ? 'Daño +' + d.dmg : Object.entries(d.b).map(([k, v]) => STATS[k].e + '+' + v).join(' ')}${ownerOf(i) ? ' · lo usa ' + esc(ownerOf(i).n.split(' ')[0]) : ''}</div></div>${btn}</div>`; },
  clanP() {
    this.tabs([['miembros', '👥 Miembros'], ['emblema', '🛡️ Emblema'], ['info', '🏰 Clan']]);
    const C = S.clan;
    if (this.tab === 'emblema') return `<div class="hero">${this.embImg(C.emb, 120)}</div><h4>Forma</h4><div class="grid">${EMB_SHAPES.map(s => `<button class="card ${C.emb.shape === s.k ? 'on' : ''}" data-act="emb" data-a="shape|${s.k}">${this.embImg({ ...C.emb, shape:s.k }, 44)}<br>${s.n}</button>`).join('')}</div>
      <h4>Icono</h4><div class="grid">${EMB_ICONS.map((ic, i) => { const lk = i >= 6 + C.lv * 2; return `<button class="card ${C.emb.icon === ic ? 'on' : ''} ${lk ? 'lock' : ''}" data-act="${lk ? 'nope' : 'emb'}" data-a="icon|${ic}"><span class="em">${ic}</span>${lk ? '🔒 Nv ' + Math.ceil((i - 5) / 2) : ''}</button>`; }).join('')}</div>
      <h4>Color principal</h4><div class="sw">${PALETTE.map(c => `<button style="background:${c}" class="${C.emb.c1 === c ? 'on' : ''}" data-act="emb" data-a="c1|${c}"></button>`).join('')}</div><h4>Color del borde</h4><div class="sw">${PALETTE.map(c => `<button style="background:${c}" class="${C.emb.c2 === c ? 'on' : ''}" data-act="emb" data-a="c2|${c}"></button>`).join('')}</div>`;
    if (this.tab === 'info') {
      return `<div class="hero">${this.embImg(C.emb, 90)}<h3>${esc(C.name)}</h3><div class="s">«${esc(C.motto)}» · Nivel de clan ${C.lv}</div><div class="prog"><i style="width:${C.xp / clanNeed() * 100}%"></i></div></div>
        <h4>✏️ Nombre del clan</h4><input type="text" id="cname" maxlength="30" value="${esc(C.name)}"><h4>📜 Lema</h4><input type="text" id="cmotto" maxlength="50" value="${esc(C.motto)}"><button class="btn alt wide" data-act="clanSave">Guardar</button>
        <h4>📊 Hazañas</h4>` + [['Brotes', pop() + '/' + popCap()], ['Salas', S.rooms.length], ['Capa más profunda', layerOf(Math.max(...S.rooms.map(r => r.r))).n], ['Incursiones ganadas', S.stats.raidsWon || 0], ['Plagas vencidas', S.stats.incWon || 0], ['Misiones ganadas', S.stats.questsWon || 0], ['Minutos explorando', S.stats.expMin || 0], ['Objetivos cumplidos', S.stats.objDone || 0], ['Semillas brotadas', S.stats.brotados || 0]].map(r => `<div class="statrow" style="justify-content:space-between;border-bottom:1px dashed var(--line);padding:4px 0"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');
    }
    const sort = this.sort || 'lv', key = b => sort === 'lv' ? b.lv : statOf(b, sort);
    return `<div class="seg">${[['lv', '⭐'], ...SK.map(k => [k, STATS[k].e])].map(([k, e]) => `<button class="${sort === k ? 'on' : ''}" data-act="sort" data-a="${k}">${e}</button>`).join('')}</div>` + [...S.brotes].sort((a, b) => key(b) - key(a)).map(b => { const rm = b.room && roomById(b.room); return `<div class="row" data-act="brote" data-a="${b.id}"><div class="em" style="background:${b.look.skin};border-radius:50%;position:relative">${faceE(b)}</div><div class="mid"><div class="t">${b.leg ? '🌟 ' : ''}${esc(b.n)} <small style="color:#9575cd">${esc(b.role)}</small></div><div class="s">Nv ${b.lv} · ${SK.map(k => STATS[k].e + statOf(b, k)).join(' ')}</div><div class="s">${b.exp ? '🌲 Explorando' : b.quest ? '🗺️ Misión' : b.kid ? '🌱 Creciendo' : rm ? ROOMS[rm.t].e + ' ' + ROOMS[rm.t].n : '😴 Sin trabajo'}</div></div><span>›</span></div>`; }).join('');
  },
  exploreP() {
    const ex = S.brotes.filter(b => b.exp), free = adults().filter(home).sort((a, b) => (statOf(b, 'suer') + statOf(b, 'mus')) - (statOf(a, 'suer') + statOf(a, 'mus')));
    this.tabs([['activos', `🌲 En el bosque (${ex.length})`], ['enviar', '🎒 Enviar']]);
    if (this.tab === 'enviar') return `<div class="note">El Bosque Gigante esconde ámbar, fragmentos y objetos raros. 🍀 Suerte = más hallazgos · 💪 Músculo y 🗡️ herramienta = menos daño · 🍃 Agilidad = menos peleas. Lleva tónicos (🧃 ${S.res.tonico}). El tiempo corre aunque cierres el juego.</div>` + free.map(b => `<div class="row"><div class="em" style="background:${b.look.skin};border-radius:50%">${faceE(b)}</div><div class="mid"><div class="t">${esc(b.n)} · Nv ${b.lv}</div><div class="s">🍀${statOf(b, 'suer')} 💪${statOf(b, 'mus')} 🍃${statOf(b, 'agi')} · 🗡️${toolDmg(b)} · ❤️${Math.round(b.hp)}</div></div><button class="btn" data-act="sendExp" data-a="${b.id}">Enviar</button></div>`).join('');
    if (!ex.length) return '<div class="note">Nadie explora ahora. Pulsa «🎒 Enviar».</div>';
    return ex.map(b => { const E = b.exp, back = E.ret && now() >= E.ret, mins = Math.floor(((E.ret || now()) - E.st) / 60000); return `<div class="row ${back ? 'done' : ''}"><div class="em" style="background:${b.look.skin};border-radius:50%">${faceE(b)}</div><div class="mid"><div class="t">${esc(b.n)} · ${E.ret ? (back ? '¡En casa!' : 'Volviendo… ' + fmtT((E.ret - now()) / 1000)) : mins + ' min fuera'}</div><div class="s">❤️ ${Math.round(E.hp)}/${maxHp(b)} · 🧃${E.ton} · 🟠${E.loot.amber} · 🔩${E.loot.frag} · 🎁${E.loot.items.length}</div></div>${E.ret ? '' : `<button class="btn alt sm" data-act="recall" data-a="${b.id}">Volver</button>`}</div><div class="log">${E.log.slice(-12).reverse().map(l => `<div><small>${new Date(l.t).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</small>${esc(l.m)}</div>`).join('')}</div>`; }).join('');
  },
  questsP() {
    const act = S.quests.map(q => { const P = PLACES[q.p], left = q.end - now(); return `<div class="row ${left <= 0 ? 'done' : ''}"><div class="em">${P.e}</div><div class="mid"><div class="t">${P.n}</div><div class="s">${q.team.map(id => { const b = S.brotes.find(x => x.id === id); return b ? esc(b.n.split(' ')[0]) : ''; }).join(', ')} · ${Math.round(q.ch * 100)}% de éxito</div><div class="prog"><i style="width:${clamp(1 - left / (q.end - q.st), 0, 1) * 100}%"></i></div></div>${left <= 0 ? `<button class="btn gold" data-act="questEnd" data-a="${q.id}">Ver</button>` : `<b>${fmtT(left / 1000)}</b>`}</div>`; }).join('');
    const sel = this.qsel || [];
    return (act ? '<h4>⏳ En curso</h4>' + act : '') + '<h4>🗺️ Lugares</h4>' + PLACES.map((P, i) => { const open = placeOpen(i), team = sel.filter(id => S.brotes.find(b => b.id === id && home(b))).map(id => S.brotes.find(b => b.id === id)); return `<div class="row ${open ? '' : 'lock'}"><div class="em">${open ? P.e : '🔒'}</div><div class="mid"><div class="t">${P.n} ${S.cleared[P.k] ? '✅' : ''}</div><div class="s">${open ? P.d : 'Completa el lugar anterior'}</div><div class="s">👥 ${P.team} · ⏱️ ${P.min} min · Nv rec. ${P.lv} · ${FOES[P.foe[0]].e}×${P.foe[1]} · 🟠${P.rw.amber}${P.rw.item !== undefined ? ' + ' + RARITY[P.rw.item].n : ''}</div>${open && this.qplace === i ? `<div class="s">Equipo: ${team.map(b => esc(b.n.split(' ')[0])).join(', ') || '—'} ${team.length ? '· éxito ' + Math.round(winChance(team, P) * 100) + '%' : ''}</div>` : ''}</div>${open ? (this.qplace === i ? `<button class="btn" data-act="questGo" data-a="${i}">¡Partir!</button>` : `<button class="btn alt sm" data-act="questSel" data-a="${i}">Elegir</button>`) : ''}</div>` + (open && this.qplace === i ? `<div class="grid" style="margin-bottom:10px">${adults().filter(home).sort((a, b) => teamPower([b]) - teamPower([a])).map(b => `<button class="card ${sel.includes(b.id) ? 'on' : ''}" data-act="qpick" data-a="${b.id}|${P.team}"><span class="em" style="font-size:22px">${faceE(b)}</span>${esc(b.n.split(' ')[0])} ${b.lv}<br><small>⚔️${Math.round(teamPower([b]))}</small></button>`).join('')}</div>` : ''); }).join('');
  },
  itemsP() {
    this.tabs([['inv', `🎒 Inventario (${S.inv.length}/${caps().inv})`], ['recursos', '📦 Recursos']]);
    if (this.tab === 'recursos') { const c = caps(); return Object.keys(RES).map(k => `<div class="row"><div class="em">${RES[k].e}</div><div class="mid"><div class="t">${RES[k].n}</div><div class="prog"><i style="width:${S.res[k] / c[k] * 100}%;background:${RES[k].c}"></i></div></div><b>${Math.floor(S.res[k])}/${c[k]}</b></div>`).join('') + `<div class="row"><div class="em">🟠</div><div class="mid"><div class="t">Ámbar</div><div class="s">Para construir, mejorar y fabricar</div></div><b>${fmt(S.amber)}</b></div><div class="row"><div class="em">🔩</div><div class="mid"><div class="t">Fragmentos</div><div class="s">Para fabricar en el Taller y el Costurero</div></div><b>${fmt(S.frag)}</b></div>`; }
    return `<div class="note">Equipa objetos desde la ficha de cada Brote. Recicla lo que no uses para conseguir 🔩 fragmentos.</div>` + ([...S.inv].sort((a, b) => itemDef(b).r - itemDef(a).r).map(i => this.itemRow(i, ownerOf(i) ? '' : `<button class="btn no sm" data-act="scrap" data-a="${i.id}">♻️</button>`)).join('') || '<p>Vacío.</p>');
  },
  moreP() {
    this.tabs([['guardar', '💾 Guardar'], ['ajustes', '🎛️ Ajustes'], ['info', 'ℹ️ Cómo jugar']]);
    if (this.tab === 'ajustes') return `<div class="row"><div class="mid t">🔊 Efectos</div><button class="btn sm ${S.set.sfx ? '' : 'no'}" data-act="tog" data-a="sfx">${S.set.sfx ? 'Sí' : 'No'}</button></div><div class="row"><div class="mid t">🎵 Música</div><button class="btn sm ${S.set.mus ? '' : 'no'}" data-act="tog" data-a="mus">${S.set.mus ? 'Sí' : 'No'}</button></div><h4>📱 Calidad</h4><div class="seg">${[['auto', 'Auto'], ['low', 'Ligera'], ['high', 'Alta']].map(q => `<button data-act="qual" data-a="${q[0]}" class="${S.set.q === q[0] ? 'on' : ''}">${q[1]}</button>`).join('')}</div><button class="btn red wide" data-act="reset" style="margin-top:20px">🗑️ Borrar partida</button>`;
    if (this.tab === 'info') return `<div class="note"><b>🍄 Micelia</b> es un juego original y gratis: sin micropagos ni anuncios. Las bellotas sorpresa solo se ganan jugando.</div>
      <div class="note"><b>Cómo jugar</b><br>• Pon Brotes en las salas según su talento (💪 Generador, 🍃 Panal, 👁️ Savia, 🧠 Enfermería…).<br>• Toca los iconos que aparecen sobre las salas para recoger.<br>• Toca una sala para <b>entrar y verla en 3D</b>; arrastra para girarla.<br>• ⚡ Apresurar es instantáneo, pero puede desatar una plaga.<br>• Construye Nidos para tener más población; dos Brotes felices plantan semillas.<br>• Excava con 🪜 Raíces: las capas profundas rinden más, pero traen más peligros.<br>• Refuerza la 🚪 Puerta y pon guardias armados para las incursiones.<br>• Explora el 🌲 Bosque y cumple 🗺️ Misiones para conseguir objetos.<br>• Personaliza tu clan (emblema, nombre, lema) y a cada Brote (gorro, colores, cara, título).</div>`;
    return `<div class="note">💾 La partida se guarda sola en este navegador. Exporta una copia para no perderla o pasarla a otro dispositivo.</div><button class="btn wide" data-act="exportFile">📤 Descargar copia (.json)</button><button class="btn alt wide" data-act="exportCode">📋 Copiar código</button><button class="btn gold wide" data-act="importFile">📥 Importar archivo</button><textarea id="imp" placeholder="Pega aquí un código de copia"></textarea><button class="btn alt wide" data-act="importPaste">📥 Importar código</button>`;
  },
  // ---------- modales ----------
  modal(h) { $('mbox').innerHTML = h; $('modal').classList.remove('hidden'); },
  later(fn) { if ($('modal').classList.contains('hidden')) fn(); else this.q.push(fn); },
  closeModal() { $('modal').classList.add('hidden'); const n = this.q.shift(); if (n) setTimeout(n, 250); },
  balance() {
    const nr = netRates(), A = adults().filter(home).length;
    this.modal(`<h2>⚖️ Balance del clan</h2><p style="font-size:12.5px">Producción esperada con la gente actual frente a lo que consume el clan, por minuto. Sin conexión el clan consume la mitad y los recursos nunca bajan de 10.</p>` + ['luz', 'miel', 'savia'].map(k => { const n = nr[k].p - nr[k].c; return `<div class="row" style="text-align:left"><div class="em">${RES[k].e}</div><div class="mid"><div class="t">${RES[k].n}</div><div class="s">+${nr[k].p.toFixed(1)} producción · −${nr[k].c.toFixed(1)} consumo${k === 'luz' ? ' (salas encendidas)' : ` (${A} Brotes)`}</div></div><b style="color:${n >= 0 ? '#2e7d32' : '#c62828'}">${n >= 0 ? '+' : ''}${n.toFixed(1)}</b></div>`; }).join('') + `<div class="note" style="text-align:left">💡 Si un balance es negativo, pon más Brotes con el talento adecuado en esa sala, mejórala o constrúyela más ancha.<br>🛡️ Protección de principiante: no hay incursiones hasta tener 15 Brotes y 30 minutos de juego. Su tamaño depende de la fuerza de tus defensores.</div><button class="btn wide" data-act="closeModal">Entendido</button>`);
  },
  daily(i) {
    this.modal(`<div style="font-size:56px">🍄</div><h2>Regalo del Gran Hongo</h2><p>¡Vuelve cada día! Si faltas un día, no pierdes la racha.</p><div class="days">${DAILY.map((d, k) => `<div class="${k < i ? 'got' : k === i ? 'now' : ''}" style="${k === 6 ? 'grid-column:span 2;background:linear-gradient(135deg,#fff4d6,#f8bbd0)' : ''}">Día ${k + 1}<span>${d.e}</span>${d.t}</div>`).join('')}</div><p><b>Hoy: ${DAILY[i].e} ${DAILY[i].t}</b></p><button class="btn gold wide" data-act="closeModal">¡Gracias!</button>`); AU.fanfare();
  },
  objectives() {
    const list = S.obj.act.map(objById).filter(Boolean);
    this.modal(`<h2>🎯 Objetivos del clan</h2><p style="font-size:12px">${Object.keys(S.obj.done).length}/${OBJ.length} cumplidos · cada uno da ámbar, experiencia de clan y a veces una 🌰 bellota.</p>` + list.map(o => { const p = objProg(o), ok = p >= o.n; return `<div class="row ${ok ? 'done' : ''}" style="text-align:left"><div class="em">${ok ? '✅' : '🎯'}</div><div class="mid"><div class="t">${esc(o.t)}</div><div class="s">🟠 ${o.rw}${o.d >= 4 ? ' · 🌰 posible' : ''}</div><div class="prog"><i style="width:${p / o.n * 100}%"></i></div></div>${ok ? `<button class="btn gold sm" data-act="claimObj" data-a="${o.id}">Cobrar</button>` : `<div style="text-align:right"><b style="font-size:12px">${fmt(p)}/${fmt(o.n)}</b>${canSkip() ? `<br><button class="btn no sm" style="margin-top:4px" data-act="skipObj" data-a="${o.id}">🔄</button>` : ''}</div>`}</div>`; }).join('') + `<p style="font-size:11.5px">🔄 Puedes cambiar un objetivo cada 4 h${canSkip() ? ' (disponible)' : ' · próximo cambio en ' + fmtT((S.obj.skipAt - now()) / 1000)}.</p><button class="btn no wide" data-act="closeModal">Cerrar</button>`);
  },
  bellota() {
    if (S.bellotas < 1) { this.modal('<h2>🌰 Bellotas sorpresa</h2><p>No tienes bellotas. Se ganan cumpliendo objetivos, subiendo el nivel del clan y en misiones difíciles. <b>Nunca se venden.</b></p><button class="btn wide" data-act="closeModal">Vale</button>'); return; }
    this.modal('<h2>🌰 ¡Bellota sorpresa!</h2><div style="font-size:90px;animation:pulse .3s infinite">🌰</div>'); AU.crack && AU.crack();
    setTimeout(() => { const out = openBellota(); if (!out) return this.closeModal(); this.modal(`<h2>🌰 ¡Dentro había…!</h2><div class="cards4">${out.map((o, i) => `<div style="animation-delay:${i * .15}s;border-color:${o.r !== undefined ? RARITY[o.r].c : '#eadfce'}"><span>${o.e}</span>${esc(o.t)}</div>`).join('')}</div>${S.bellotas ? `<button class="btn gold wide" data-act="bellota">Abrir otra (${S.bellotas})</button>` : ''}<button class="btn wide" data-act="closeModal">¡Genial!</button>`); }, 900);
  },
  importText(t) { try { const r = importData(t); UI.pending = r.data; this.modal(`<h2>📥 Importar</h2><p>${esc(r.clan || '')}<br>${r.fecha ? new Date(r.fecha).toLocaleString() : ''}</p>${r.ok ? '' : '<p class="note">⚠️ La firma no coincide, pero puedes importarla.</p>'}<p>Reemplazará tu partida actual.</p><button class="btn gold wide" data-act="importOk">Importar</button><button class="btn no wide" data-act="closeModal">Cancelar</button>`); } catch (e) { this.toast({ t:'❌ ' + e.message, c:'bad' }); } },
};
const faceE = b => b.ko ? '😵' : b.kid ? '🌱' : ({ feliz:'😊', serio:'😐', guino:'😉', sorpresa:'😮', dormilon:'😴' })[b.look.face] || '😊';
function badge(id, n) { const b = $(id); if (!b) return; b.classList.toggle('hidden', !n); b.textContent = n; }
function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type:'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

const ACT = {
  nope:() => { AU.err(); UI.toast({ t:'Aún está bloqueado', c:'bad' }); },
  build:a => UI.startBuild(a), endBuild:() => UI.endBuild(),
  goRoom:a => UI.enterRoom(+a), leave:() => UI.leaveRoom(),
  collect:a => { const rm = roomById(+a), r = collectAllOf(ROOMS[rm.t].res); UI.toast({ t:`+${r.tot} ${RES[ROOMS[rm.t].res].e} · +${r.amb} 🟠`, c:'good' }); UI.roomBar(true); },
  rush:a => { const r = rush(roomById(+a)); if (r) UI.toast(r.ok ? { t:'⚡ ¡Producción apresurada con éxito!', c:'good' } : { t:'💥 ¡Salió mal! Apareció una plaga', c:'bad' }); UI.roomBar(true); },
  elixir:a => { useElixir(roomById(+a)); UI.roomBar(true); },
  defend:() => { const n = sendDefenders(); const R0 = S.raid; if (R0) UI.enterRoom(R0.at); UI.toast({ t:n ? `⚔️ ${n} Brotes acuden a defender` : 'No hay más sitio en esa sala' }); },
  defendHere:a => { const rm = roomById(+a), cap = (rm.t === 'puerta' ? 4 : capOf(rm)) - workers(rm).length; const c = adults().filter(b => home(b) && !b.ko && b.room !== rm.id).sort((x, y) => (toolDmg(y) * 3 + statOf(y, 'mus') + y.lv) - (toolDmg(x) * 3 + statOf(x, 'mus') + x.lv)).slice(0, Math.max(0, cap)); c.forEach(b => b.room = rm.id); UI.toast({ t:c.length ? `⚔️ ${c.length} refuerzos llegan` : 'La sala está llena' }); UI.roomBar(true); },
  upgrade:a => { upgrade(roomById(+a)); UI.roomBar(true); },
  demolish:a => { if (demolish(roomById(+a))) { UI.leaveRoom(); UI.toast({ t:'🗑️ Sala derribada (recuperas parte del ámbar)' }); } },
  craftMenu:a => { const rm = roomById(+a); UI.modal(`<h2>🔨 ${ROOMS[rm.t].n}</h2><p>Fabrica ${rm.t === 'taller' ? 'una herramienta' : 'una capa'} al azar de la rareza elegida. Tienes 🔩 ${S.frag} · 🟠 ${fmt(S.amber)}</p>` + CRAFT.map((C, i) => `<button class="btn ${S.frag >= C.frag && S.amber >= C.amber ? (i ? 'gold' : '') : 'no'} wide" data-act="craft" data-a="${rm.id}|${i}">${RARITY[i].n}<small>🔩 ${C.frag} · 🟠 ${C.amber} · ⏱️ ${fmtT(C.t)}</small></button>`).join('') + '<button class="btn no wide" data-act="closeModal">Cancelar</button>'); },
  craft:a => { const [id, t] = a.split('|'); startCraft(roomById(+id), +t); UI.closeModal(); UI.roomBar(true); },
  craftGet:a => { const it = finishCraft(roomById(+a)); if (it) UI.modal(`<h2>🎁 ¡Fabricado!</h2><div style="font-size:70px">${it.kind === 'tool' ? '🗡️' : '🧥'}</div><h2 class="rar${itemDef(it).r}">${itemDef(it).n}</h2><p>${RARITY[itemDef(it).r].n}</p><button class="btn wide" data-act="closeModal">¡Genial!</button>`); UI.roomBar(true); },
  pickFor:a => UI.open('pick', null, +a),
  assignTo:a => { const [bid, rid] = a.split('|'); if (assign(S.brotes.find(b => b.id === +bid), roomById(+rid))) { UI.close(); UI.roomBar(true); } },
  brote:a => UI.brote(+a),
  assignMenu:a => { const b = S.brotes.find(x => x.id === +a); UI.modal(`<h2>📍 ¿A qué sala?</h2>` + S.rooms.filter(r => r.t !== 'raiz' && (ROOMS[r.t].cap || r.t === 'puerta')).map(r => { const D = ROOMS[r.t], cap = r.t === 'puerta' ? 4 : capOf(r), n = workers(r).length; return `<div class="row" data-act="assignTo2" data-a="${b.id}|${r.id}" style="text-align:left"><div class="em">${D.e}</div><div class="mid"><div class="t">${D.n} ${'★'.repeat(r.lv - 1)}</div><div class="s">${n}/${cap}${D.stat ? ' · ' + STATS[D.stat].e + ' ' + statOf(b, D.stat) : ''}</div></div></div>`; }).join('') + '<button class="btn no wide" data-act="closeModal">Cancelar</button>'); },
  assignTo2:a => { const [bid, rid] = a.split('|'); if (assign(S.brotes.find(b => b.id === +bid), roomById(+rid))) { UI.closeModal(); UI.render(); } },
  unassign:a => { assign(S.brotes.find(b => b.id === +a), null); UI.render(); },
  heal:a => { const b = S.brotes.find(x => x.id === +a); if (S.res.tonico >= 1) { S.res.tonico--; b.ko = 0; b.hp = Math.min(maxHp(b), b.hp + maxHp(b) * .6); AU.up(); UI.render(); } },
  equip:a => { const [bid, iid] = a.split('|'); equip(S.brotes.find(b => b.id === +bid), invItem(+iid)); UI.render(); },
  unequip:a => { const [bid, k] = a.split('|'); unequip(S.brotes.find(b => b.id === +bid), k); UI.render(); },
  scrap:a => { scrap(invItem(+a)); stat('scrap'); UI.render(); },
  look:a => { const [bid, k, v] = a.split('|'); const b = S.brotes.find(x => x.id === +bid); b.look[k] = v; stat('looks'); AU.pop(); UI.render(); },
  role:a => { const [bid, r] = a.split('|'); S.brotes.find(x => x.id === +bid).role = r; AU.pop(); UI.render(); },
  rename:a => { const v = $('bname').value.trim(); if (v) { S.brotes.find(x => x.id === +a).n = v.slice(0, 24); UI.toast({ t:'Nombre guardado', c:'good' }); UI.render(); } },
  sort:a => { UI.sort = a; UI.render(); },
  emb:a => { const [k, v] = a.split('|'); S.clan.emb[k] = v; S.stats.emb = new Set([...(S.stats.embSet || []), k]).size; S.stats.embSet = [...new Set([...(S.stats.embSet || []), k])]; AU.pop(); $('clanname').textContent = ''; UI.render(); },
  clanSave:() => { const n = $('cname').value.trim(), m = $('cmotto').value.trim(); if (n) S.clan.name = n.slice(0, 30); if (m) S.clan.motto = m.slice(0, 50); $('clanname').textContent = ''; UI.toast({ t:'🏰 Clan actualizado', c:'good' }); UI.render(); },
  sendExp:a => { const b = S.brotes.find(x => x.id === +a); UI.modal(`<h2>🌲 Enviar a ${esc(b.n)}</h2><p>¿Cuántos tónicos lleva? (tienes ${S.res.tonico})</p>${[0, 1, 2, 3, 5].filter(n => n <= S.res.tonico).map(n => `<button class="btn ${n ? 'alt' : 'no'} wide" data-act="expGo" data-a="${b.id}|${n}">🧃 ${n}</button>`).join('')}<button class="btn no wide" data-act="closeModal">Cancelar</button>`); },
  expGo:a => { const [bid, n] = a.split('|'); explore(S.brotes.find(x => x.id === +bid), +n); UI.closeModal(); UI.open('explore', 'activos'); },
  recall:a => { recall(S.brotes.find(x => x.id === +a)); UI.render(); },
  questSel:a => { UI.qplace = +a; UI.qsel = []; UI.render(); },
  qpick:a => { const [id, max] = a.split('|').map(Number); UI.qsel = UI.qsel || []; if (UI.qsel.includes(id)) UI.qsel = UI.qsel.filter(x => x !== id); else if (UI.qsel.length < max) UI.qsel.push(id); AU.click(); UI.render(); },
  questGo:a => { const q = startQuest(+a, UI.qsel || []); if (q) { UI.qsel = []; UI.qplace = null; UI.toast({ t:`🗺️ ¡El equipo parte hacia ${PLACES[+a].n}!`, c:'good' }); } else UI.toast({ t:'Elige el equipo', c:'bad' }); UI.render(); },
  questEnd:a => { const q = S.quests.find(x => x.id === +a); if (!q) return; const r = finishQuest(q); UI.modal(`<h2>${r.out.win ? '🏆 ¡Victoria!' : '💢 Retirada'}</h2><div style="font-size:60px">${r.P.e}</div><p>${r.P.n}<br>${r.team.map(b => esc(b.n.split(' ')[0])).join(', ')}</p><p>+${r.out.amber} 🟠 · +${r.out.frag} 🔩 ${r.out.items.map(i => '<br>🎁 ' + itemDef(i).n).join('')}${r.out.first ? '<br>✨ ¡Primera vez! Nuevo lugar desbloqueado' : ''}</p><button class="btn wide" data-act="closeModal">Seguir</button>`); if (r.out.win) AU.fanfare(); UI.render(); },
  skipObj:a => { if (skipObj(a)) { UI.toast({ t:'🔄 Objetivo cambiado' }); UI.objectives(); } },
  claimObj:a => { const r = claimObj(a); if (r) { UI.toast({ t:`🎯 ${r.o.t}: +${r.o.rw} 🟠${r.bel ? ' +🌰' : ''}`, c:'gold' }); UI.objectives(); } },
  bellota:() => UI.bellota(),
  layer:a => { UI.leaveRoom(); R.ty = -(+a + 1.5) * CH; R.dist = Math.min(R.dist, 34); AU.whoosh(); },
  prepDoor:() => { const d = S.rooms.find(r => r.t === 'puerta'); ACT.defendHere(d.id); UI.enterRoom(d.id); },
  merchant:() => { const o = S.ev && S.ev.offer; if (!o) return; const d = o.kind === 'tool' ? TOOL[o.k] : CAPE[o.k]; UI.modal(`<div style="font-size:60px">🪲</div><h2>Mercader escarabajo</h2><p>«Tengo algo especial para tu clan…»</p><div class="row" style="text-align:left"><div class="em">${o.kind === 'tool' ? '🗡️' : '🧥'}</div><div class="mid"><div class="t rar${o.r}">${d.n}</div><div class="s">${RARITY[o.r].n} · ${o.kind === 'tool' ? 'Daño +' + d.dmg : Object.entries(d.b).map(([k, v]) => STATS[k].e + '+' + v).join(' ')}</div></div></div>${o.sold ? '<p>¡Vendido! Vuelve otro día.</p>' : `<button class="btn ${S.amber >= o.price ? 'gold' : 'no'} wide" data-act="buyOffer">Comprar<small>🟠 ${fmt(o.price)}</small></button>`}<button class="btn no wide" data-act="closeModal">Cerrar</button>`); },
  buyOffer:() => { if (buyOffer()) { UI.toast({ t:'🎁 ¡Objeto comprado! Equípalo desde la ficha de un Brote', c:'gold' }); UI.closeModal(); } },
  closeModal:() => UI.closeModal(),
  tog:a => { S.set[a] = S.set[a] ? 0 : 1; AU.init(); AU.apply(); if (a === 'mus' && S.set.mus) AU.music(); UI.render(); },
  qual:a => { S.set.q = a; R.resize(); UI.render(); },
  exportFile:() => { save(); download(`micelia-${new Date().toISOString().slice(0, 10)}.json`, exportData()); UI.toast({ t:'📤 Copia descargada', c:'good' }); },
  exportCode:() => { const c = btoa(unescape(encodeURIComponent(exportData()))); if (navigator.clipboard) navigator.clipboard.writeText(c).then(() => UI.toast({ t:'📋 Código copiado', c:'good' }), () => { $('imp').value = c; }); else $('imp').value = c; },
  importFile:() => $('file').click(), importPaste:() => UI.importText($('imp').value),
  importOk:() => { if (!UI.pending) return; S = window.S = UI.pending; UI.pending = null; save(); location.reload(); },
  reset:() => UI.modal('<h2>⚠️ ¿Borrar la partida?</h2><p>Exporta una copia antes si quieres conservarla.</p><button class="btn wide" data-act="exportFile">📤 Exportar</button><button class="btn red wide" data-act="resetOk">Borrar</button><button class="btn no wide" data-act="closeModal">Cancelar</button>'),
  resetOk:() => { localStorage.removeItem(SAVE); location.reload(); },
  newGame:() => Main.newGame(),
};
