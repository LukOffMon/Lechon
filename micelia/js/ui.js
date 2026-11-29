'use strict';
/* Micelia — interfaz móvil con iconos propios (sin emojis) */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]);
const I = (n, s = 18, c) => IC(n, s, c);
const AMB = n => `<span class="cost">${I('ambar', 14)}${fmt(n)}</span>`;
const UI = {
  panel:null, tab:null, arg:null, busy:0, rT:0, hT:0, q:[], last:{},
  init() {
    document.querySelectorAll('[data-ic]').forEach(el => el.insertAdjacentHTML('afterbegin', I(el.dataset.ic, +el.dataset.s || 22)));
    document.querySelectorAll('#nav button').forEach(b => b.onclick = () => { AU.init(); AU.click(); this.open(b.dataset.p); });
    $('sh-x').onclick = () => this.close();
    $('clanbtn').onclick = () => this.open('clan');
    $('b-obj').onclick = () => this.objectives(); $('b-bel').onclick = () => this.bellota();
    $('b-auto').onclick = () => { const n = autoAssign(); stat('autoUsed'); this.toast({ i:'auto', t:n ? `${n} Brotes colocados según su mejor talento` : 'Todos tienen trabajo o no queda sitio' }); };
    $('b-ev').onclick = () => this.events();
    $('track').onclick = () => { AU.click(); this.objectives(); };
    $('collectAll').onclick = () => { AU.init(); let tot = 0, amb = 0; ['luz', 'miel', 'savia', 'tonico', 'elixir'].forEach(k => { const r = collectAllOf(k); tot += r.tot; amb += r.amb; }); const b = $('collectAll').getBoundingClientRect(); R.burst(b.left + 40, b.top, 'ambar', 10); R.floater(b.left + 40, b.top - 20, '+' + amb, 'ambar'); this.flyAmber(b.left + 40, b.top); };
    const sb = $('sh-b'); sb.addEventListener('pointerdown', () => this.busy = 1); addEventListener('pointerup', () => setTimeout(() => this.busy = 0, 300));
    sb.addEventListener('scroll', () => { this.busy = 1; clearTimeout(this.sT); this.sT = setTimeout(() => this.busy = 0, 400); }, { passive:true });
    document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el) return; AU.init(); el.classList.remove('tap'); void el.offsetWidth; el.classList.add('tap'); const f = ACT[el.dataset.act]; if (f) f(el.dataset.a, el); });
    $('sh-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { AU.click(); this.tab = b.dataset.tab; this.render(); $('sh-b').scrollTop = 0; } });
    $('file').onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => this.importText(r.result); r.readAsText(f); e.target.value = ''; };
    ['luz', 'miel', 'savia'].forEach(k => $('g-' + k).onclick = () => this.balance());
    on('toast', t => this.toast(t)); on('rooms', () => this.rT = 0); on('brotes', () => this.rT = 0); on('raid', () => this.rT = 0);
    on('chapter', C => this.later(() => this.modal(`<div class="big-ic pop">${I('scroll', 72)}</div><h2>${esc(C.n)}</h2><p>${esc(C.t)}</p><div class="loot">${I('ambar', 20)} ${fmt(C.rw)} ámbar · ${I('bellota', 20)} 1 bellota</div><button class="btn gold wide" data-act="closeModal">¡Adelante!</button>`)));
  },
  // ---------- HUD ----------
  tween(id, v) { const el = $(id), o = this.last[id]; if (o === undefined || Math.abs(o - v) < 1) { el.textContent = fmt(v); this.last[id] = v; return; } this.last[id] = o + (v - o) * .35; el.textContent = fmt(this.last[id]); if (v > o) { el.parentNode.classList.remove('bump'); void el.offsetWidth; el.parentNode.classList.add('bump'); } },
  hud() {
    const c = caps(), nr = netRates();
    ['luz', 'miel', 'savia'].forEach(k => { const g = $('g-' + k), v = S.res[k], p = v / c[k], n = nr[k].p - nr[k].c; const h = `<div class="lab">${I(k, 16)}<span>${Math.floor(v)}</span><span class="net ${n >= 0 ? 'up' : 'dn'}">${n >= 0 ? '+' : ''}${n.toFixed(1)}</span></div><div class="bar"><i style="width:${p * 100}%;background:${RES[k].c}"></i></div>`; if (g.innerHTML !== h) g.innerHTML = h; g.classList.toggle('low', p < .12); });
    this.tween('amber', S.amber); $('popc').textContent = pop() + '/' + popCap();
    const hp = Math.round(clanHap()), hi = hp >= 75 ? 'hap3' : hp >= 55 ? 'hap2' : hp >= 35 ? 'hap1' : 'hap0'; if ($('hapi').dataset.n !== hi) { $('hapi').innerHTML = I(hi, 16); $('hapi').dataset.n = hi; } $('hapc').textContent = hp + '%';
    if ($('clanname').textContent !== S.clan.name || this.embDirty) { this.embDirty = 0; $('clanname').textContent = S.clan.name; this.drawEmb($('embmini'), S.clan.emb); }
    badge('bd-obj', S.obj.ready); badge('bd-bel', S.bellotas); badge('bd-exp', S.brotes.filter(b => b.exp && b.exp.ret && now() >= b.exp.ret - 1000).length);
    badge('bd-q', S.quests.filter(q => now() >= q.end).length + contracts().filter(x => haveRes(x.res) >= x.n).length); badge('bd-clan', S.brotes.filter(b => !b.kid && home(b) && !b.room).length + skillPts());
    badge('bd-shop', S.shop && S.shop.k === shopKey() ? 0 : 1); badge('bd-ev', activeEvent() ? 1 : 0);
    // tarjeta de guía u objetivo
    const tr = $('track'); let th = '';
    if ((S.tut || 0) < TUT.length) th = `${I('seed', 22)}<span class="tx"><b>Guía de Lumi ${S.tut + 1}/${TUT.length}</b>${esc(TUT[S.tut].t)}</span>`;
    else { const o = S.obj.act.map(objById).filter(Boolean).sort((x, y) => objProg(y) / y.n - objProg(x) / x.n)[0]; if (o) { const pr = objProg(o); th = `${I(pr >= o.n ? 'check' : 'target', 22)}<span class="tx"><b>Objetivo${pr >= o.n ? ' · toca para cobrar' : ''}</b>${esc(o.t)}<div class="bar"><i style="width:${pr / o.n * 100}%"></i></div></span>${AMB(o.rw)}`; tr.classList.toggle('ok', pr >= o.n); } }
    tr.classList.toggle('hidden', !th || !!this.panel); if (tr.innerHTML !== th) tr.innerHTML = th;
    const ready = S.rooms.filter(r => r.ready).length, ca = $('collectAll'); ca.classList.toggle('hidden', ready < 2); const ct = `${I('gift', 18)} Recoger todo · ${ready}`; if (ca.dataset.h !== ct) { ca.innerHTML = ct; ca.dataset.h = ct; }
    const deep = this.maxRow(), lh = LAYERS.filter(L => L.from <= deep).map(L => `<button style="--c:${L.c}" data-act="layer" data-a="${L.from}" title="${L.n}">${I('layer', 22, L.c)}</button>`).join('');
    if ($('layers').dataset.h !== lh) { $('layers').innerHTML = lh; $('layers').dataset.h = lh; }
    $('hud').classList.toggle('room', !!R.focus);
    let a = '';
    if (S.raid) a += `<div class="alert">${I('sword', 18)}<span>${esc(S.raid.name)} ${S.raid.door > 0 ? '· golpea la puerta' : '· en ' + (roomById(S.raid.at) ? ROOMS[roomById(S.raid.at).t].n : '')}</span><button data-act="defend">Defender</button></div>`;
    if (raidWarn()) a += `<div class="alert warn">${I('r_vigia', 18)}<span>La vigía avista una incursión en ~${fmtT(S.raidT)}</span><button data-act="prepDoor">Preparar</button></div>`;
    const ev = activeEvent(); if (ev) a += `<div class="alert ev">${I(ev.ic, 18)}<span>${ev.n} · ${fmtT((ev.end - now()) / 1000)}</span><button data-act="events">Ver</button></div>`;
    S.rooms.filter(r => r.inc).forEach(r => a += `<div class="alert">${I(FOES[r.inc.foes[0].k].e, 18)}<span>${FOES[r.inc.foes[0].k].n} en ${ROOMS[r.t].n}</span><button data-act="goRoom" data-a="${r.id}">Ir</button></div>`);
    if (S.res.luz <= 0) a += `<div class="alert">${I('dark', 18)}<span>¡Sin luz! Pon Brotes en el Generador.</span></div>`;
    if ($('alerts').innerHTML !== a) $('alerts').innerHTML = a;
  },
  maxRow() { return Math.max(...S.rooms.map(r => r.r)); },
  frame(dt) {
    this.hT -= dt; if (this.hT <= 0) { this.hT = .2; this.hud(); if (R.focus) this.roomBar(); }
    this.rT -= dt; if (this.panel && this.rT <= 0 && !this.busy) { this.rT = 1; this.render(); }
  },
  toast(o) { const d = document.createElement('div'); d.className = 'toast ' + (o.c || ''); d.innerHTML = (o.i ? I(o.i, 20) : '') + `<span>${esc(o.t)}</span>`; $('toasts').appendChild(d); setTimeout(() => d.remove(), 3400); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); },
  flyAmber(x, y) { const tg = $('amber').getBoundingClientRect(); for (let i = 0; i < 4; i++) { const c = document.createElement('div'); c.className = 'flyamb'; c.innerHTML = I('ambar', 22); c.style.left = x + 'px'; c.style.top = y + 'px'; document.body.appendChild(c); setTimeout(() => { c.style.transform = `translate(${tg.left - x}px,${tg.top - y}px) scale(.5) rotate(200deg)`; c.style.opacity = '.4'; }, 30 + i * 70); setTimeout(() => c.remove(), 950); } },
  // ---------- emblema ----------
  drawEmb(cv, e) {
    const g = cv.getContext('2d'), s = cv.width, c = s / 2; g.clearRect(0, 0, s, s); g.save(); g.translate(c, c); g.beginPath();
    const r = s * .46;
    if (e.shape === 'circulo') g.arc(0, 0, r, 0, 7);
    else if (e.shape === 'escudo') { g.moveTo(-r * .85, -r * .85); g.lineTo(r * .85, -r * .85); g.lineTo(r * .85, 0); g.quadraticCurveTo(r * .8, r * .7, 0, r); g.quadraticCurveTo(-r * .8, r * .7, -r * .85, 0); g.closePath(); }
    else if (e.shape === 'estrella') for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * .55 : r; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    else if (e.shape === 'hoja') { g.moveTo(0, -r); g.quadraticCurveTo(r, -r * .2, 0, r); g.quadraticCurveTo(-r, -r * .2, 0, -r); }
    else if (e.shape === 'hongo') { g.arc(0, -r * .1, r, Math.PI, 0); g.lineTo(r * .35, -r * .1); g.lineTo(r * .35, r * .9); g.lineTo(-r * .35, r * .9); g.lineTo(-r * .35, -r * .1); g.closePath(); }
    else { g.moveTo(0, -r); g.lineTo(r, 0); g.lineTo(0, r); g.lineTo(-r, 0); g.closePath(); }
    g.fillStyle = e.c1; g.fill(); g.lineWidth = s * .06; g.strokeStyle = e.c2; g.stroke(); g.restore();
    ICO.draw(g, ICO.has(e.icon) ? e.icon : 'em_hongo', c, c + (e.shape === 'hongo' ? -s * .08 : s * .01), s * .48);
  },
  emblemCanvas(e, s) { const c = document.createElement('canvas'); c.width = c.height = s; this.drawEmb(c, e); return c; },
  embImg(e, s = 40) { return `<img class="emb" src="${this.emblemCanvas(e, 96).toDataURL()}" width="${s}" height="${s}">`; },
  // ---------- salas ----------
  enterRoom(id) { const rm = roomById(id); if (!rm) return; R.focus = id; R.yaw = 0; R.fit = 1; this.close(); $('buildbar').classList.add('hidden'); R.build = null; R.buildGhost(); S.stats.visited = S.stats.visited || []; if (!S.stats.visited.includes(rm.t)) S.stats.visited.push(rm.t); this.roomBar(true); $('roombar').classList.remove('hidden'); $('roombar').classList.add('in'); setTimeout(() => $('roombar').classList.remove('in'), 400); },
  leaveRoom() { if (R.focus) R.dist = Math.max(R.dist, 18); R.focus = null; $('roombar').classList.add('hidden'); },
  roomBar(force) {
    const rm = roomById(R.focus); if (!rm) return this.leaveRoom(); const D = ROOMS[rm.t], ws = workers(rm), cap = rm.t === 'puerta' ? 4 : capOf(rm);
    let info = D.d;
    if (D.res) info = rm.ready ? `Listo: ${cycleAmount(rm)} de ${RES[D.res].n.toLowerCase()} para recoger` : ws.length ? `Produce ${cycleAmount(rm)} cada ${fmtT(cycleTime(rm))} · ${powerOn() || rm.t === 'generador' ? Math.round(rm.prog * 100) + '%' : 'sin luz'}` : `Necesita Brotes con ${STATS[D.stat].n}`;
    if (D.train) info = `Entrena ${STATS[D.train].n} (máx. 10)`;
    if (rm.t === 'nido') { const rdy = ws.filter(b => b.hap >= 55 && now() >= (b.seedCd || 0)).length, rest = ws.filter(b => now() < (b.seedCd || 0)); info = `Población +${rm.w * (6 + 2 * (rm.lv - 1))}. ` + (pop() >= popCap() ? 'Clan lleno: construye más Nidos.' : kidsGrowing() >= kidCap() ? `Ya crecen ${kidsGrowing()} brotecitos (máx. ${kidCap()}).` : rdy >= 2 ? 'Semilla: ' + Math.round(rm.prog * 100) + '%' : rest.length ? `${rest[0].n.split(' ')[0]} descansa ${fmtT((rest[0].seedCd - now()) / 1000)} tras plantar.` : 'Pon 2 Brotes felices (55%+) para plantar una semilla.'); }
    if (rm.t === 'faro') info = pop() >= popCap() ? 'Sin espacio: construye más Nidos' : `Próximo visitante: ${Math.round(rm.prog * 100)}%`;
    if (rm.t === 'puerta') info = `Resistencia ${150 * rm.lv}. Hasta 4 guardias. Trampas: pinchos ${S.traps.pinchos || 0}/5, telaraña ${S.traps.red || 0}/5.`;
    if (rm.inc) info = `${FOES[rm.inc.foes[0].k].n}: ${rm.inc.foes.length} · ${ws.filter(b => !b.ko).length ? 'tus Brotes luchan' : 'nadie lucha: se extiende'}`;
    const ef = roomEff(rm); if (ef !== null && ws.length) info += ` · eficiencia ${ef}%`;
    const cards = ws.map(b => `<button class="wcard" data-act="brote" data-a="${b.id}"><span class="lvl">${b.lv}</span>${ICO.brote(b, 38)}<span class="nm">${esc(b.n.split(' ')[0])}</span><div class="hpb"><i style="width:${b.hp / maxHp(b) * 100}%"></i></div>${D.stat ? `<b class="st" style="color:${STATS[D.stat].c}">${I(STATS[D.stat].e, 12)}${statOf(b, D.stat)}</b>` : ''}</button>`).join('') + (cap && ws.length < cap && rm.t !== 'raiz' ? `<button class="wcard add" data-act="pickFor" data-a="${rm.id}">${I('plus', 34)}<span class="nm">Asignar</span></button>` : '');
    let acts = '';
    if (rm.ready) acts += `<button class="btn gold" data-act="collect" data-a="${rm.id}">${I(D.res, 16)} Recoger</button>`;
    if (D.res && !rm.ready && !rm.inc && ws.length) acts += `<button class="btn red" data-act="rush" data-a="${rm.id}">${I('luz', 16)} Apresurar<small>${Math.round(rushFail(rm) * 100)}% riesgo</small></button>`;
    if (D.res && !rm.ready && ws.length && S.cons.abono > 0) acts += `<button class="btn alt" data-act="useOn" data-a="abono|${rm.id}">${I('sack', 16, '#8bc34a')} Abono<small>×${S.cons.abono}</small></button>`;
    if (rm.inc && S.res.elixir >= 1) acts += `<button class="btn alt" data-act="elixir" data-a="${rm.id}">${I('elixir', 16)} Elixir</button>`;
    if ((rm.inc || (S.raid && S.raid.at === rm.id)) && S.cons.bomba > 0) acts += `<button class="btn alt" data-act="useOn" data-a="bomba|${rm.id}">${I('bomb', 16, '#7e57c2')} Bomba<small>×${S.cons.bomba}</small></button>`;
    if (rm.inc || (S.raid && S.raid.at === rm.id)) acts += `<button class="btn red" data-act="defendHere" data-a="${rm.id}">${I('sword', 16)} Refuerzos</button>`;
    if (rm.t === 'taller' || rm.t === 'costurero') acts += rm.craft ? (rm.craft.end <= now() ? `<button class="btn gold" data-act="craftGet" data-a="${rm.id}">${I('gift', 16)} Recoger</button>` : `<button class="btn no">${I('timer', 16)} ${fmtT((rm.craft.end - now()) / 1000)}</button>`) : `<button class="btn alt" data-act="craftMenu" data-a="${rm.id}">${I('hammer2', 16, '#90a4ae')} Fabricar</button>`;
    if (rm.lv < 3 && rm.t !== 'raiz') acts += `<button class="btn ${S.amber >= upCost(rm) ? '' : 'no'}" data-act="upgrade" data-a="${rm.id}">${I('up', 16)} Mejorar<small>${AMB(upCost(rm))}</small></button>`;
    if (!D.fixed && !ws.length && !rm.inc) acts += `<button class="btn no sm" data-act="demolish" data-a="${rm.id}">${I('trash', 16)}</button>`;
    acts += `<button class="btn no sm" data-act="leave">${I('close', 14)}</button>`;
    const L = layerOf(rm.r), h = `<div class="rb-h"><span class="big">${I(D.e, 40)}</span><div class="grow"><div class="t">${D.n} ${'<i class="stars">' + I('star', 13).repeat(rm.lv - 1) + '</i>'} <small style="color:#9575cd">${L.n}${L.bonus ? ' +' + Math.round(L.bonus * 100) + '%' : ''}</small></div><div class="s">${info}</div></div></div><div class="wk">${cards}</div><div class="rb-row">${acts}</div><div class="hint">Arrastra para girar · pellizca para acercar · doble toque o toca fuera para salir</div>`;
    if (force || $('roombar').dataset.h !== h) { $('roombar').innerHTML = h; $('roombar').dataset.h = h; }
  },
  afterBuild(rm) { this.toast({ i:ROOMS[rm.t].e, t:`${ROOMS[rm.t].n} construido`, c:'good' }); R.buildGhost(); if (S.amber < roomCost(R.build, rm.r)) this.endBuild(); },
  endBuild() { R.build = null; R.buildGhost(); $('buildbar').classList.add('hidden'); },
  startBuild(t) { this.close(); this.leaveRoom(); R.build = t; R.buildGhost(); R.dist = Math.max(R.dist, 32); const D = ROOMS[t]; $('buildbar').classList.remove('hidden'); $('buildbar').innerHTML = `${I(D.e, 36)}<div style="flex:1">${D.n}<br><small>Toca una casilla verde · ${AMB(roomCost(t, 0))} o más en capas profundas</small></div><button class="btn no sm" data-act="endBuild">Listo</button>`; if (!R.valid.length) this.toast({ i:'r_raiz', t:'No hay sitio: construye una Raíz ascensor para bajar', c:'bad' }); },
  // ---------- paneles ----------
  open(p, tab, arg) { this.panel = p; this.arg = arg; this.tab = tab || { clan:'miembros', explore:'activos', more:'guardar', items:'inv', brote:'ficha', build:'nuevo', quests:'mapa', shop:'rot' }[p] || null; this.render(); $('sh-b').scrollTop = 0; $('sheet').classList.add('open'); document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.p === p)); },
  close() { $('sheet').classList.remove('open'); this.panel = null; document.querySelectorAll('#nav button').forEach(b => b.classList.remove('on')); },
  tabs(list) { $('sh-tabs').innerHTML = list.map(([k, n, ic]) => `<button data-tab="${k}" class="${this.tab === k ? 'on' : ''}">${ic ? I(ic, 16) : ''}${n}</button>`).join(''); },
  brote(id) { this.open('brote', 'ficha', id); },
  render() {
    const p = this.panel; if (!p) return; $('sh-tabs').innerHTML = ''; let t = '', ic = '', h = '';
    if (p === 'build') { ic = 'build'; t = 'Construir'; h = this.buildP(); }
    else if (p === 'clan') { ic = 'clan'; t = esc(S.clan.name); h = this.clanP(); }
    else if (p === 'brote') { const b = S.brotes.find(x => x.id === this.arg); if (!b) return this.close(); t = (b.leg ? I('star', 18) + ' ' : '') + esc(b.n); h = this.broteP(b); }
    else if (p === 'pick') { ic = 'plus'; t = 'Asignar a ' + ROOMS[roomById(this.arg).t].n; h = this.pickP(roomById(this.arg)); }
    else if (p === 'explore') { ic = 'explore'; t = 'Bosque Gigante'; h = this.exploreP(); }
    else if (p === 'quests') { ic = 'quests'; t = 'Misiones y contratos'; h = this.questsP(); }
    else if (p === 'shop') { ic = 'shop'; t = 'Tiendas'; h = this.shopP(); }
    else if (p === 'items') { ic = 'items'; t = 'Equipo'; h = this.itemsP(); }
    else if (p === 'more') { ic = 'more'; t = 'Más'; h = this.moreP(); }
    $('sh-t').innerHTML = (ic ? I(ic, 22) + ' ' : '') + t; $('sh-b').innerHTML = h;
  },
  buildP() {
    this.tabs([['nuevo', 'Salas nuevas', 'build'], ['lista', 'Mis salas', 'list']]);
    if (this.tab === 'lista') {
      const f = this.rf || 'todas', list = S.rooms.filter(r => r.t !== 'raiz').filter(r => f === 'todas' || (f === 'ociosas' && ROOMS[r.t].stat && !workers(r).length && r.t !== 'puerta') || (f === 'listas' && r.ready) || (f === 'mejorables' && r.lv < 3 && S.amber >= upCost(r)));
      return `<div class="seg">${[['todas', 'Todas'], ['ociosas', 'Sin gente'], ['listas', 'Listas'], ['mejorables', 'Mejorables']].map(([k, n]) => `<button class="${f === k ? 'on' : ''}" data-act="rf" data-a="${k}">${n}</button>`).join('')}</div>` + list.map(r => { const D = ROOMS[r.t], ws = workers(r), ef = roomEff(r); return `<div class="row" data-act="goRoom" data-a="${r.id}"><div class="em">${I(D.e, 34)}</div><div class="mid"><div class="t">${D.n} ${I('star', 11).repeat(r.lv - 1)}</div><div class="s">${layerOf(r.r).n} · ${ws.length}/${r.t === 'puerta' ? 4 : capOf(r)} Brotes${ef !== null && ws.length ? ' · eficiencia ' + ef + '%' : ''}${r.ready ? ' · lista' : ''}${r.inc ? ' · ¡plaga!' : ''}</div></div>${I('pin', 20)}</div>`; }).join('') || '<p>Nada por aquí.</p>';
    }
    return `<div class="note">Las salas iguales y del mismo nivel se <b>fusionan</b> al construirlas juntas (hasta 3 de ancho). Para bajar de capa, construye una Raíz ascensor. Cada capa nueva despierta a su guardián.</div><div class="grid">` + BUILDABLE.map((k, i) => { const D = ROOMS[k], lock = pop() < (D.pop || 0), c = roomCost(k, 0); return `<button class="card ${lock ? 'lock' : ''}" style="--d:${i * 25}ms" data-act="${lock ? 'nope' : 'build'}" data-a="${k}"><span class="em">${I(D.e, 40)}</span>${D.n}<br>${lock ? `${I('lock', 13)} ${D.pop} Brotes` : `<b class="${S.amber >= c ? 'ok' : 'off'}">${AMB(c)}</b>`}<br><small>${D.stat ? I(STATS[D.stat].e, 12) + ' ' + STATS[D.stat].n : ''}</small></button>`; }).join('') + '</div>';
  },
  pickP(rm) {
    const D = ROOMS[rm.t], k = D.stat || 'mus', list = adults().filter(b => home(b) && b.room !== rm.id).sort((a, b) => statOf(b, k) - statOf(a, k));
    return `<div class="note">Ordenados por ${I(STATS[k].e, 14)} ${STATS[k].n}. Un Brote rinde más y es más feliz en la sala de su mejor talento.</div>` + list.map(b => { const cur = b.room && roomById(b.room); return `<div class="row" data-act="assignTo" data-a="${b.id}|${rm.id}"><div class="em">${ICO.brote(b, 40)}</div><div class="mid"><div class="t">${esc(b.n)} · Nv ${b.lv}</div><div class="s">${I(STATS[k].e, 12)} ${statOf(b, k)} · ${PERSONAS[b.per] ? PERSONAS[b.per].n : ''} · ${cur ? 'ahora en ' + ROOMS[cur.t].n : 'sin trabajo'}</div></div><button class="btn sm">Elegir</button></div>`; }).join('');
  },
  statRows(b) { return SK.map(k => { const base = b.st[k], tot = statOf(b, k); return `<div class="statrow"><span class="n">${I(STATS[k].e, 16)} ${STATS[k].n}</span><div class="bar"><i style="width:${base / 17 * 100}%;background:${STATS[k].c}"></i>${tot > base ? `<b style="left:${base / 17 * 100}%;width:${(tot - base) / 17 * 100}%"></b>` : ''}</div><span class="v">${tot}</span></div>`; }).join(''); },
  broteP(b) {
    this.tabs([['ficha', 'Ficha', 'scroll'], ['equipo', 'Equipo', 'tool'], ['estilo', 'Estilo', 'hatbox']]);
    const rm = b.room && roomById(b.room);
    if (this.tab === 'equipo') {
      const tool = b.tool && invItem(b.tool), cape = b.capeItem && invItem(b.capeItem), uses = ['te', 'libro'].filter(k => S.cons[k] > 0);
      return `<h4>${I('tool', 16, '#90a4ae')} Herramienta</h4>${tool ? this.itemRow(tool, `<button class="btn no sm" data-act="unequip" data-a="${b.id}|tool">Quitar</button>`) : '<p>Sin herramienta: pelea con las manos.</p>'}<h4>${I('cape', 16, '#9575cd')} Capa</h4>${cape ? this.itemRow(cape, `<button class="btn no sm" data-act="unequip" data-a="${b.id}|cape">Quitar</button>`) : '<p>Sin capa.</p>'}
        ${uses.length ? '<h4>' + I('cup', 16, '#a1887f') + ' Usar consumible</h4>' + uses.map(k => `<div class="row"><div class="em">${I(CONS[k].ic, 30, CONS[k].col)}</div><div class="mid"><div class="t">${CONS[k].n} ×${S.cons[k]}</div><div class="s">${CONS[k].d}</div></div><button class="btn alt sm" data-act="useB" data-a="${k}|${b.id}">Usar</button></div>`).join('') : ''}
        <h4>${I('items', 16)} Del inventario</h4>` + (S.inv.filter(i => !ownerOf(i)).map(i => this.itemRow(i, `<button class="btn sm" data-act="equip" data-a="${b.id}|${i.id}">Equipar</button>`)).join('') || '<p>No hay objetos libres. Explora, haz misiones, fabrica o visita las tiendas.</p>');
    }
    if (this.tab === 'estilo') {
      const L = b.look, sw = (key, arr) => `<div class="sw">${arr.map(c => `<button style="background:${c}" class="${L[key] === c ? 'on' : ''}" data-act="look" data-a="${b.id}|${key}|${c}"></button>`).join('')}</div>`, hats = HATS.concat(EXTRA_HATS.filter(h => S.hatsX.includes(h.k)));
      return `<div class="hero">${ICO.brote(b, 90)}</div><h4>Nombre</h4><input type="text" id="bname" maxlength="24" value="${esc(b.n)}"><button class="btn alt wide" data-act="rename" data-a="${b.id}">Guardar nombre</button>
        <h4>Título en el clan</h4><div class="grid">${ROLES.map(r => `<button class="card ${b.role === r ? 'on' : ''}" data-act="role" data-a="${b.id}|${esc(r)}">${esc(r)}</button>`).join('')}</div>
        <h4>Gorro</h4><div class="grid">${hats.map(hh => `<button class="card ${L.hat === hh.k ? 'on' : ''}" data-act="look" data-a="${b.id}|hat|${hh.k}">${hh.n}</button>`).join('')}</div>
        <h4>Color del gorro</h4>${sw('hatC', PALETTE)}<h4>Color de la ropa</h4>${sw('cape', PALETTE)}<h4>Piel</h4>${sw('skin', SKINS)}
        <h4>Cara</h4><div class="grid">${FACES.map(f => `<button class="card ${L.face === f.k ? 'on' : ''}" data-act="look" data-a="${b.id}|face|${f.k}">${ICO.brote({ look:{ ...L, face:f.k } }, 34)}<br>${f.n}</button>`).join('')}</div>`;
    }
    const where = b.exp ? 'Explorando el Bosque' : b.quest ? 'En una misión' : b.kid ? `Creciendo (${fmtT((b.kid - now()) / 1000)})` : rm ? ROOMS[rm.t].n : 'Sin trabajo', P = PERSONAS[b.per];
    return `<div class="hero">${ICO.brote(b, 96)}<h3>${esc(b.n)}</h3><div class="s">«${esc(b.role)}» · Nivel ${b.lv} · ${where}</div>${P ? `<div class="tagp">${I('skill', 14)} ${P.n}: ${P.d}</div>` : ''}</div>
      <div class="statrow"><span class="n">${I('heart', 16)} Salud</span><div class="bar"><i style="width:${b.hp / maxHp(b) * 100}%;background:#66bb6a"></i></div><span class="v">${Math.round(b.hp)}</span></div>
      <div class="statrow"><span class="n">${I('hap3', 16)} Felicidad</span><div class="bar"><i style="width:${b.hap}%;background:#ffca28"></i></div><span class="v">${Math.round(b.hap)}%</span></div>
      <div class="statrow"><span class="n">${I('star', 16)} Experiencia</span><div class="bar"><i style="width:${b.xp / xpNeed(b) * 100}%;background:#9575cd"></i></div><span class="v">${b.lv}</span></div>
      <h4>Talentos <small style="color:#9a8ab0">(rayado = bonus de la capa)</small></h4>${this.statRows(b)}
      <div class="rb-row" style="margin-top:10px">${home(b) && !b.kid ? `<button class="btn alt" data-act="assignMenu" data-a="${b.id}">${I('pin', 16)} Cambiar de sala</button><button class="btn" data-act="sendExp" data-a="${b.id}">${I('explore', 16)} Explorar</button>` : ''}${b.hp < maxHp(b) && S.res.tonico >= 1 && home(b) ? `<button class="btn red" data-act="heal" data-a="${b.id}">${I('tonico', 16)} Curar</button>` : ''}${b.room ? `<button class="btn no" data-act="unassign" data-a="${b.id}">Quitar de la sala</button>` : ''}</div>`;
  },
  itemRow(i, btn) { const d = itemDef(i); return `<div class="row"><div class="em">${I(i.kind === 'tool' ? 'tool' : 'cape', 32, RARITY[d.r].c)}</div><div class="mid"><div class="t rar${d.r}">${d.n}</div><div class="s">${RARITY[d.r].n} · ${i.kind === 'tool' ? 'Daño +' + d.dmg : Object.entries(d.b).map(([k, v]) => STATS[k].n + ' +' + v).join(', ')}${ownerOf(i) ? ' · lo usa ' + esc(ownerOf(i).n.split(' ')[0]) : ''}</div></div>${btn}</div>`; },
  clanP() {
    this.tabs([['miembros', 'Miembros', 'pop'], ['habil', 'Habilidades' + (skillPts() ? ' (' + skillPts() + ')' : ''), 'skill'], ['emblema', 'Emblema', 'clan'], ['info', 'Historia', 'scroll']]);
    const C = S.clan;
    if (this.tab === 'emblema') return `<div class="hero pop">${this.embImg(C.emb, 120)}</div><h4>Forma</h4><div class="grid">${EMB_SHAPES.map(s => `<button class="card ${C.emb.shape === s.k ? 'on' : ''}" data-act="emb" data-a="shape|${s.k}">${this.embImg({ ...C.emb, shape:s.k }, 44)}<br>${s.n}</button>`).join('')}</div>
      <h4>Dibujo</h4><div class="grid">${EMB_ICONS.map((ic, i) => { const lk = i >= 6 + C.lv * 2; return `<button class="card ${C.emb.icon === ic ? 'on' : ''} ${lk ? 'lock' : ''}" data-act="${lk ? 'nope' : 'emb'}" data-a="icon|${ic}"><span class="em">${I(ic, 34)}</span>${lk ? I('lock', 12) + ' Nv ' + Math.ceil((i - 5) / 2) : ''}</button>`; }).join('')}</div>
      <h4>Color principal</h4><div class="sw">${PALETTE.map(c => `<button style="background:${c}" class="${C.emb.c1 === c ? 'on' : ''}" data-act="emb" data-a="c1|${c}"></button>`).join('')}</div><h4>Color del borde</h4><div class="sw">${PALETTE.map(c => `<button style="background:${c}" class="${C.emb.c2 === c ? 'on' : ''}" data-act="emb" data-a="c2|${c}"></button>`).join('')}</div>`;
    if (this.tab === 'habil') return `<div class="note">Cada nivel de clan da 1 punto. Tienes <b>${skillPts()}</b>. Máximo 10 por habilidad.</div>` + Object.entries(SKILLS).map(([k, s]) => `<div class="row"><div class="em">${I(s.ic, 32)}</div><div class="mid"><div class="t">${s.n} · ${sk(k)}/10</div><div class="s">${s.d}</div><div class="pips">${'<i class="on"></i>'.repeat(sk(k))}${'<i></i>'.repeat(10 - sk(k))}</div></div><button class="btn ${skillPts() && sk(k) < 10 ? '' : 'no'} sm" data-act="learn" data-a="${k}">${I('plus', 16)}</button></div>`).join('');
    if (this.tab === 'info') {
      return `<div class="hero">${this.embImg(C.emb, 90)}<h3>${esc(C.name)}</h3><div class="s">«${esc(C.motto)}» · Nivel de clan ${C.lv} · +${Math.round((clanBonus() - 1) * 100)}% de producción</div><div class="prog"><i style="width:${C.xp / clanNeed() * 100}%"></i></div></div>
        <h4>${I('scroll', 16)} Capítulos</h4>` + CHAPTERS.map((ch, i) => `<div class="row ${i < S.chap ? 'done' : i > S.chap ? 'lock' : ''}"><div class="em">${I(i < S.chap ? 'check' : i === S.chap ? 'scroll' : 'lock', 28)}</div><div class="mid"><div class="t">${esc(ch.n)}</div><div class="s">${esc(ch.t)} · ${AMB(ch.rw)}</div></div></div>`).join('') +
        `<h4>${I('pop', 16)} Facciones del Bosque</h4>` + Object.entries(FACTIONS).map(([k, f]) => { const v = S.rep[k] || 0, lv = repLv(v), nx = Math.pow(lv + 1, 2) * 50, pv = Math.pow(lv, 2) * 50; return `<div class="row"><div class="em">${I(f.ic, 30)}</div><div class="mid"><div class="t">${f.n} · nivel ${lv}</div><div class="s">${f.perk}</div><div class="prog"><i style="width:${(v - pv) / (nx - pv) * 100}%"></i></div></div></div>`; }).join('') +
        `<h4>Nombre del clan</h4><input type="text" id="cname" maxlength="30" value="${esc(C.name)}"><h4>Lema</h4><input type="text" id="cmotto" maxlength="50" value="${esc(C.motto)}"><button class="btn alt wide" data-act="clanSave">Guardar</button>`;
    }
    const sort = this.sort || 'lv', key = b => sort === 'lv' ? b.lv : statOf(b, sort);
    return `<div class="seg">${[['lv', 'star'], ...SK.map(k => [k, STATS[k].e])].map(([k, e]) => `<button class="${sort === k ? 'on' : ''}" data-act="sort" data-a="${k}">${I(e, 18)}</button>`).join('')}</div>` + [...S.brotes].sort((a, b) => key(b) - key(a)).map(b => { const rm = b.room && roomById(b.room); return `<div class="row" data-act="brote" data-a="${b.id}"><div class="em">${ICO.brote(b, 42)}</div><div class="mid"><div class="t">${b.leg ? I('star', 13) + ' ' : ''}${esc(b.n)} <small style="color:#9575cd">${esc(b.role)}</small></div><div class="s stl">Nv ${b.lv} · ${SK.map(k => I(STATS[k].e, 11) + statOf(b, k)).join(' ')}</div><div class="s">${PERSONAS[b.per] ? PERSONAS[b.per].n + ' · ' : ''}${b.exp ? 'Explorando' : b.quest ? 'Misión' : b.kid ? 'Creciendo' : rm ? ROOMS[rm.t].n : 'Sin trabajo'}</div></div>${I('pin', 16)}</div>`; }).join('');
  },
  exploreP() {
    const ex = S.brotes.filter(b => b.exp), free = adults().filter(home).sort((a, b) => (statOf(b, 'suer') + statOf(b, 'mus')) - (statOf(a, 'suer') + statOf(a, 'mus')));
    this.tabs([['activos', `En el bosque (${ex.length})`, 'explore'], ['enviar', 'Enviar', 'items']]);
    if (this.tab === 'enviar') return `<div class="note">El Bosque esconde ámbar, fragmentos y objetos raros. ${I('st_suer', 14)} Suerte = más hallazgos · ${I('st_mus', 14)} Músculo y herramienta = menos daño · ${I('st_agi', 14)} Agilidad = menos peleas. Lleva tónicos (tienes ${S.res.tonico}).${S.flags.mapa ? ' <b>¡Llevas un mapa del tesoro!</b>' : ''}</div>` + free.map(b => `<div class="row"><div class="em">${ICO.brote(b, 40)}</div><div class="mid"><div class="t">${esc(b.n)} · Nv ${b.lv}</div><div class="s stl">${I('st_suer', 11)}${statOf(b, 'suer')} ${I('st_mus', 11)}${statOf(b, 'mus')} ${I('st_agi', 11)}${statOf(b, 'agi')} ${I('tool', 11, '#90a4ae')}${toolDmg(b)} ${I('heart', 11)}${Math.round(b.hp)}</div></div><button class="btn" data-act="sendExp" data-a="${b.id}">Enviar</button></div>`).join('');
    if (!ex.length) return `<div class="empty">${I('explore', 64)}<p>Nadie explora ahora.</p><button class="btn wide" data-act="tabTo" data-a="enviar">Enviar a alguien</button></div>`;
    return ex.map(b => { const E = b.exp, back = E.ret && now() >= E.ret, mins = Math.floor(((E.ret || now()) - E.st) / 60000); return `<div class="row ${back ? 'done' : ''}"><div class="em">${ICO.brote(b, 40)}</div><div class="mid"><div class="t">${esc(b.n)} · ${E.ret ? (back ? '¡En casa!' : 'Volviendo… ' + fmtT((E.ret - now()) / 1000)) : mins + ' min fuera'}</div><div class="s stl">${I('heart', 11)}${Math.round(E.hp)}/${Math.round(maxHp(b))} ${I('tonico', 11)}${E.ton} ${I('ambar', 11)}${E.loot.amber} ${I('frag', 11)}${E.loot.frag} ${I('gift', 11)}${E.loot.items.length}</div></div>${E.ret ? '' : `<button class="btn alt sm" data-act="recall" data-a="${b.id}">Volver</button>`}</div><div class="log">${E.log.slice(-12).reverse().map(l => `<div><small>${new Date(l.t).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}</small>${esc(l.m)}</div>`).join('')}</div>`; }).join('');
  },
  questsP() {
    const nc = contracts().filter(x => haveRes(x.res) >= x.n).length;
    this.tabs([['mapa', 'Misiones', 'quests'], ['contratos', 'Contratos' + (nc ? ' (' + nc + ')' : ''), 'scroll']]);
    if (this.tab === 'contratos') {
      const wait = (S.cslot || []).filter(t => t > now()).sort((a, b) => a - b)[0];
      return `<div class="note">Los vecinos del Bosque piden recursos. Entrégalos para ganar ámbar y la amistad de su facción, que da ventajas permanentes.</div>` + contracts().map(c => { const F = FACTIONS[c.f], ok = haveRes(c.res) >= c.n, ic = c.res === 'frag' ? 'frag' : c.res; return `<div class="row ${ok ? 'done' : ''}"><div class="em">${I(F.ic, 34)}</div><div class="mid"><div class="t">${F.n} piden ${c.n} de ${c.res === 'frag' ? 'fragmentos' : RES[c.res].n.toLowerCase()}</div><div class="s stl">${I(ic, 12)} tienes ${Math.floor(haveRes(c.res))} · ${AMB(c.amber)} · +${c.rep} amistad</div></div><div class="col2"><button class="btn ${ok ? 'gold' : 'no'} sm" data-act="deliver" data-a="${c.id}">Entregar</button><button class="btn no sm" data-act="dropC" data-a="${c.id}">${I('close', 12)}</button></div></div>`; }).join('') + (wait ? `<p class="s">Nuevo contrato en ${fmtT((wait - now()) / 1000)}</p>` : '');
    }
    const act = S.quests.map(q => { const P = PLACES[q.p], left = q.end - now(); return `<div class="row ${left <= 0 ? 'done' : ''}"><div class="em">${I(P.e, 34)}</div><div class="mid"><div class="t">${P.n}</div><div class="s">${q.team.map(id => { const b = S.brotes.find(x => x.id === id); return b ? esc(b.n.split(' ')[0]) : ''; }).join(', ')} · ${Math.round(q.ch * 100)}% de éxito</div><div class="prog"><i style="width:${clamp(1 - left / (q.end - q.st), 0, 1) * 100}%"></i></div></div>${left <= 0 ? `<button class="btn gold" data-act="questEnd" data-a="${q.id}">Ver</button>` : `<b>${fmtT(left / 1000)}</b>`}</div>`; }).join('');
    const sel = this.qsel || [];
    return (act ? `<h4>${I('timer', 16)} En curso</h4>` + act : '') + `<h4>${I('quests', 16)} Lugares</h4>` + PLACES.map((P, i) => { const open = placeOpen(i), team = sel.map(id => S.brotes.find(b => b.id === id && home(b))).filter(Boolean); return `<div class="row ${open ? '' : 'lock'}"><div class="em">${I(open ? P.e : 'lock', 34)}</div><div class="mid"><div class="t">${P.n} ${S.cleared[P.k] ? I('check', 14) : ''}</div><div class="s">${open ? P.d : 'Completa el lugar anterior'}</div><div class="s stl">${I('pop', 11)}${P.team} ${I('timer', 11)}${P.min} min · Nv rec. ${P.lv} · ${I(FOES[P.foe[0]].e, 12)}×${P.foe[1]} · ${AMB(P.rw.amber)}${P.rw.item !== undefined ? ' + ' + RARITY[P.rw.item].n : ''}</div>${open && this.qplace === i ? `<div class="s">Equipo: ${team.map(b => esc(b.n.split(' ')[0])).join(', ') || '—'} ${team.length ? '· éxito ' + Math.round(winChance(team, P) * 100) + '%' : ''}</div>` : ''}</div>${open ? (this.qplace === i ? `<button class="btn" data-act="questGo" data-a="${i}">Partir</button>` : `<button class="btn alt sm" data-act="questSel" data-a="${i}">Elegir</button>`) : ''}</div>` + (open && this.qplace === i ? `<div class="grid" style="margin-bottom:10px">${adults().filter(home).sort((a, b) => teamPower([b]) - teamPower([a])).map(b => `<button class="card ${sel.includes(b.id) ? 'on' : ''}" data-act="qpick" data-a="${b.id}|${P.team}">${ICO.brote(b, 34)}<br>${esc(b.n.split(' ')[0])} ${b.lv}<br><small>${I('sword', 11)}${Math.round(teamPower([b]))}</small></button>`).join('')}</div>` : ''); }).join('');
  },
  shopRow(it, rot) {
    const inf = itemInfo(it), p = priceOf(it, rot), sold = rot && S.shop.sold.includes(it.k), full = inf.d.includes('nivel 5/5');
    return `<div class="row ${sold ? 'lock' : ''}"><div class="em">${I(inf.ic, 34, inf.col)}</div><div class="mid"><div class="t ${inf.r !== undefined ? 'rar' + inf.r : ''}">${inf.n}</div><div class="s">${inf.d}</div></div>${sold ? `<b>${I('check', 18)}</b>` : full ? '<b>Máx.</b>' : `<button class="btn ${S.amber >= p ? 'gold' : 'no'} sm" data-act="buy" data-a="${rot ? 'r' : 'b'}|${it.k}">${p < it.price ? '<s>' + it.price + '</s> ' : ''}${AMB(p)}</button>`}</div>`;
  },
  shopP() {
    this.tabs([['rot', 'Puesto del día', 'shop'], ['base', 'Tienda base', 'r_almacen']]);
    if (this.tab === 'base') return `<div class="note">Lo esencial del clan. Esta tienda <b>nunca cambia</b>.</div>` + SHOP_BASE.map(it => this.shopRow(it, false)).join('');
    const st = rotStock(), sale = evOn('sale');
    return `<div class="note">Objetos únicos y útiles: cambian <b>cada día a las 6:00</b> (faltan ${fmtT((nextShop() - now()) / 1000)}). Cada uno se puede comprar una vez.${sale ? ' <b>¡Gran mercado: −30%!</b>' : ''}</div>` + st.map(it => this.shopRow(it, true)).join('');
  },
  itemsP() {
    const cn = Object.keys(S.cons).filter(k => S.cons[k] > 0);
    this.tabs([['inv', `Inventario (${S.inv.length}/${caps().inv})`, 'items'], ['cons', 'Consumibles (' + cn.reduce((a, k) => a + S.cons[k], 0) + ')', 'cup'], ['recursos', 'Recursos', 'r_almacen']]);
    if (this.tab === 'recursos') { const c = caps(); return Object.keys(RES).map(k => `<div class="row"><div class="em">${I(k, 32)}</div><div class="mid"><div class="t">${RES[k].n}</div><div class="prog"><i style="width:${S.res[k] / c[k] * 100}%;background:${RES[k].c}"></i></div></div><b>${Math.floor(S.res[k])}/${c[k]}</b></div>`).join('') + `<div class="row"><div class="em">${I('ambar', 32)}</div><div class="mid"><div class="t">Ámbar</div><div class="s">Para construir, mejorar, fabricar y comprar</div></div><b>${fmt(S.amber)}</b></div><div class="row"><div class="em">${I('frag', 32)}</div><div class="mid"><div class="t">Fragmentos</div><div class="s">Para fabricar y para contratos</div></div><b>${fmt(S.frag)}</b></div>`; }
    if (this.tab === 'cons') return (cn.map(k => { const C = CONS[k], need = C.on === 'room' ? 'Úsalo dentro de una sala' : C.on === 'brote' ? 'Úsalo desde la ficha de un Brote' : ''; return `<div class="row"><div class="em">${I(C.ic, 34, C.col)}</div><div class="mid"><div class="t">${C.n} ×${S.cons[k]}</div><div class="s">${C.d}${need ? ' · ' + need : ''}</div></div>${C.on === 'clan' ? `<button class="btn alt sm" data-act="use" data-a="${k}">Usar</button>` : ''}</div>`; }).join('') || `<div class="empty">${I('cup', 60, '#a1887f')}<p>No tienes consumibles. Cómpralos en las tiendas.</p></div>`) + `<h4>${I('spikes', 16, '#bcaaa4')} Trampas de la puerta</h4><div class="row"><div class="em">${I('spikes', 30, '#bcaaa4')}</div><div class="mid"><div class="t">Pinchos de espina · ${S.traps.pinchos || 0}/5</div><div class="s">${S.traps.pinchos ? S.traps.pinchos * 4 + ' de daño por segundo a quien golpea la puerta' : 'Cómpralos en la tienda base'}</div></div></div><div class="row"><div class="em">${I('web', 30)}</div><div class="mid"><div class="t">Red de telaraña · ${S.traps.red || 0}/5</div><div class="s">${S.traps.red ? 'Los invasores pegan un ' + Math.min(40, S.traps.red * 8) + '% menos' : 'Cómprala en la tienda base'}</div></div></div>`;
    return `<div class="note">Equipa objetos desde la ficha de cada Brote. Recicla lo que no uses para conseguir fragmentos.</div>` + ([...S.inv].sort((a, b) => itemDef(b).r - itemDef(a).r).map(i => this.itemRow(i, ownerOf(i) ? '' : `<button class="btn no sm" data-act="scrap" data-a="${i.id}">${I('recycle', 16)}</button>`)).join('') || '<p>Vacío.</p>');
  },
  moreP() {
    this.tabs([['guardar', 'Guardar', 'save'], ['ajustes', 'Ajustes', 'settings'], ['info', 'Cómo jugar', 'info']]);
    if (this.tab === 'ajustes') return `<div class="row"><div class="em">${I('sound', 28)}</div><div class="mid t">Efectos</div><button class="btn sm ${S.set.sfx ? '' : 'no'}" data-act="tog" data-a="sfx">${S.set.sfx ? 'Sí' : 'No'}</button></div><div class="row"><div class="em">${I('music', 28)}</div><div class="mid t">Música</div><button class="btn sm ${S.set.mus ? '' : 'no'}" data-act="tog" data-a="mus">${S.set.mus ? 'Sí' : 'No'}</button></div><h4>Calidad gráfica</h4><div class="seg">${[['auto', 'Auto'], ['low', 'Ligera'], ['high', 'Alta']].map(q => `<button data-act="qual" data-a="${q[0]}" class="${S.set.q === q[0] ? 'on' : ''}">${q[1]}</button>`).join('')}</div><button class="btn red wide" data-act="reset" style="margin-top:20px">${I('trash', 16)} Borrar partida</button>`;
    if (this.tab === 'info') return `<div class="note"><b>Micelia</b> es un juego original y gratis: sin micropagos ni anuncios. Las bellotas sorpresa y todos los objetos se ganan jugando.</div>
      <div class="note"><b>Cómo jugar</b><br>• Pon Brotes en las salas según su talento.<br>• Toca los iconos que aparecen sobre las salas para recoger.<br>• Toca una sala para entrar y verla en 3D; arrastra para girarla.<br>• Apresurar es instantáneo, pero puede desatar una plaga.<br>• Construye Nidos para tener más población.<br>• Excava con Raíces: cada capa tiene un guardián y rinde más.<br>• Refuerza la Puerta con guardias y trampas.<br>• Explora el Bosque, cumple misiones y contratos.<br>• Cada día hay dos eventos a horas al azar y el puesto de la tienda cambia a las 6:00.</div>`;
    return `<div class="note">La partida se guarda sola en este navegador. Exporta una copia para no perderla o pasarla a otro dispositivo.</div><button class="btn wide" data-act="exportFile">${I('download', 18)} Descargar copia (.json)</button><button class="btn alt wide" data-act="exportCode">${I('copy', 18)} Copiar código</button><button class="btn gold wide" data-act="importFile">${I('upload', 18)} Importar archivo</button><textarea id="imp" placeholder="Pega aquí un código de copia"></textarea><button class="btn alt wide" data-act="importPaste">${I('upload', 18)} Importar código</button>`;
  },
  // ---------- modales ----------
  modal(h) { $('mbox').innerHTML = h; $('modal').classList.remove('hidden'); $('mbox').classList.remove('popin'); void $('mbox').offsetWidth; $('mbox').classList.add('popin'); },
  later(fn) { if ($('modal').classList.contains('hidden')) fn(); else this.q.push(fn); },
  closeModal() { $('modal').classList.add('hidden'); const n = this.q.shift(); if (n) setTimeout(n, 250); },
  events() {
    const sch = daySchedule(), a = activeEvent(), h = new Date().getHours();
    this.modal(`<div class="big-ic">${I('calendar', 64)}</div><h2>Eventos de hoy</h2><p class="s">Cada día hay dos eventos de una hora, a horas distintas.</p>` + sch.map(e => { const E = DAY_EVENTS[e.k], st = a && a.h === e.h ? 'Ahora' : e.h > h ? 'A las ' + e.h + ':00' : 'Terminado'; return `<div class="row ${a && a.h === e.h ? 'done' : e.h < h ? 'lock' : ''}" style="text-align:left"><div class="em">${I(E.ic, 34)}</div><div class="mid"><div class="t">${E.n}</div><div class="s">${E.d}</div></div><b>${st}</b></div>`; }).join('') + (() => { const n = nextEvent(); return `<p class="s">Próximo: ${n.n} · ${new Date(n.at).toLocaleString([], { weekday:'short', hour:'2-digit', minute:'2-digit' })}</p>`; })() + `<button class="btn wide" data-act="closeModal">Entendido</button>`);
  },
  balance() {
    const nr = netRates(), A = adults().filter(home).length;
    this.modal(`<div class="big-ic">${I('r_almacen', 60)}</div><h2>Balance del clan</h2><p class="s">Producción esperada con la gente actual frente al consumo, por minuto. Sin conexión el clan consume la mitad y los recursos nunca bajan de 10.</p>` + ['luz', 'miel', 'savia'].map(k => { const n = nr[k].p - nr[k].c; return `<div class="row" style="text-align:left"><div class="em">${I(k, 32)}</div><div class="mid"><div class="t">${RES[k].n}</div><div class="s">+${nr[k].p.toFixed(1)} producción · −${nr[k].c.toFixed(1)} consumo${k === 'luz' ? ' (salas)' : ` (${A} Brotes)`}</div></div><b class="${n >= 0 ? 'ok' : 'bad'}">${n >= 0 ? '+' : ''}${n.toFixed(1)}</b></div>`; }).join('') + `<div class="note" style="text-align:left">Si un balance es negativo, pon más Brotes con el talento adecuado, mejora la sala o constrúyela más ancha.<br>Protección de principiante: no hay incursiones hasta tener 15 Brotes y 30 minutos de juego.</div><button class="btn wide" data-act="closeModal">Entendido</button>`);
  },
  daily(i) {
    this.modal(`<div class="big-ic pop">${I('gift', 64)}</div><h2>Regalo del Gran Hongo</h2><p class="s">Vuelve cada día. Si faltas un día, no pierdes la racha.</p><div class="days">${DAILY.map((d, k) => `<div class="${k < i ? 'got' : k === i ? 'now' : ''}" style="--d:${k * 60}ms${k === 6 ? ';grid-column:span 2' : ''}">Día ${k + 1}${I(d.e, 28)}${d.t}</div>`).join('')}</div><p><b>Hoy: ${DAILY[i].t}</b></p><button class="btn gold wide" data-act="closeModal">¡Gracias!</button>`); AU.fanfare();
  },
  objectives() {
    const list = S.obj.act.map(objById).filter(Boolean);
    this.modal(`<div class="big-ic">${I('target', 56)}</div><h2>Objetivos del clan</h2><p class="s">${Object.keys(S.obj.done).length}/${OBJ.length} cumplidos · dan ámbar, experiencia de clan y a veces una bellota.</p>` + list.map(o => { const p = objProg(o), ok = p >= o.n; return `<div class="row ${ok ? 'done' : ''}" style="text-align:left"><div class="em">${I(ok ? 'check' : 'target', 30)}</div><div class="mid"><div class="t">${esc(o.t)}</div><div class="s">${AMB(o.rw)}${o.d >= 4 ? ' · ' + I('bellota', 12) + ' posible' : ''}</div><div class="prog"><i style="width:${p / o.n * 100}%"></i></div></div>${ok ? `<button class="btn gold sm" data-act="claimObj" data-a="${o.id}">Cobrar</button>` : `<div class="col2"><b class="s">${fmt(p)}/${fmt(o.n)}</b>${canSkip() ? `<button class="btn no sm" data-act="skipObj" data-a="${o.id}">${I('recycle', 14)}</button>` : ''}</div>`}</div>`; }).join('') + `<p class="s">Puedes cambiar un objetivo cada 4 h${canSkip() ? ' (disponible)' : ' · próximo cambio en ' + fmtT((S.obj.skipAt - now()) / 1000)}.</p><button class="btn no wide" data-act="closeModal">Cerrar</button>`);
  },
  bellota() {
    if (S.bellotas < 1) { this.modal(`<div class="big-ic">${I('bellota', 70)}</div><h2>Bellotas sorpresa</h2><p>No tienes bellotas. Se ganan con objetivos, niveles de clan, capítulos y guardianes. <b>Nunca se venden.</b></p><button class="btn wide" data-act="closeModal">Vale</button>`); return; }
    this.modal(`<h2>¡Bellota sorpresa!</h2><div class="big-ic shake">${I('bellota', 110)}</div>`); AU.crack && AU.crack();
    setTimeout(() => { const out = openBellota(); if (!out) return this.closeModal(); this.modal(`<h2>¡Dentro había…!</h2><div class="cards4">${out.map((o, i) => `<div style="animation-delay:${i * .15}s;border-color:${o.r !== undefined ? RARITY[o.r].c : '#eadfce'}">${I(o.e === 'tool' || o.e === 'cape' ? o.e : o.e, 40, o.r !== undefined ? RARITY[o.r].c : undefined)}<span>${esc(o.t)}</span></div>`).join('')}</div>${S.bellotas ? `<button class="btn gold wide" data-act="bellota">Abrir otra (${S.bellotas})</button>` : ''}<button class="btn wide" data-act="closeModal">¡Genial!</button>`); }, 1000);
  },
  importText(t) { try { const r = importData(t); UI.pending = r.data; this.modal(`<div class="big-ic">${I('upload', 60)}</div><h2>Importar</h2><p>${esc(r.clan || '')}<br>${r.fecha ? new Date(r.fecha).toLocaleString() : ''}</p>${r.ok ? '' : '<p class="note">La firma no coincide, pero puedes importarla.</p>'}<p>Reemplazará tu partida actual.</p><button class="btn gold wide" data-act="importOk">Importar</button><button class="btn no wide" data-act="closeModal">Cancelar</button>`); } catch (e) { this.toast({ i:'alert', t:e.message, c:'bad' }); } },
};
function badge(id, n) { const b = $(id); if (!b) return; b.classList.toggle('hidden', !n); b.textContent = n; }
function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type:'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

const ACT = {
  nope:() => { AU.err(); UI.toast({ i:'lock', t:'Aún está bloqueado', c:'bad' }); },
  build:a => UI.startBuild(a), endBuild:() => UI.endBuild(),
  goRoom:a => UI.enterRoom(+a), leave:() => UI.leaveRoom(), rf:a => { UI.rf = a; UI.render(); }, tabTo:a => { UI.tab = a; UI.render(); },
  collect:a => { const rm = roomById(+a), r = collectAllOf(ROOMS[rm.t].res); UI.toast({ i:ROOMS[rm.t].res, t:`+${r.tot} ${RES[ROOMS[rm.t].res].n} · +${r.amb} ámbar`, c:'good' }); UI.roomBar(true); },
  rush:a => { const r = rush(roomById(+a)); if (r) UI.toast(r.ok ? { i:'check', t:'¡Producción apresurada con éxito!', c:'good' } : { i:'alert', t:'¡Salió mal! Apareció una plaga', c:'bad' }); UI.roomBar(true); },
  elixir:a => { useElixir(roomById(+a)); UI.roomBar(true); },
  useOn:a => { const [k, id] = a.split('|'); if (useCons(k, roomById(+id))) UI.toast({ i:CONS[k].ic, t:CONS[k].n + ' usado', c:'good' }); UI.roomBar(true); },
  use:a => { if (useCons(a)) UI.toast({ i:CONS[a].ic, t:CONS[a].n + ' usado', c:'good' }); UI.render(); },
  useB:a => { const [k, id] = a.split('|'); if (useCons(k, S.brotes.find(b => b.id === +id))) UI.toast({ i:CONS[k].ic, t:CONS[k].n + ' usado', c:'good' }); UI.render(); },
  defend:() => { const n = sendDefenders(); const R0 = S.raid; if (R0) UI.enterRoom(R0.at); UI.toast({ i:'sword', t:n ? `${n} Brotes acuden a defender` : 'No hay más sitio en esa sala' }); },
  defendHere:a => { const rm = roomById(+a), cap = (rm.t === 'puerta' ? 4 : capOf(rm)) - workers(rm).length; const c = adults().filter(b => home(b) && !b.ko && b.room !== rm.id).sort((x, y) => (toolDmg(y) * 3 + statOf(y, 'mus') + y.lv) - (toolDmg(x) * 3 + statOf(x, 'mus') + x.lv)).slice(0, Math.max(0, cap)); c.forEach(b => b.room = rm.id); UI.toast({ i:'sword', t:c.length ? `${c.length} refuerzos llegan` : 'La sala está llena' }); UI.roomBar(true); },
  upgrade:a => { upgrade(roomById(+a)); R.pop(+a); UI.roomBar(true); },
  demolish:a => { if (demolish(roomById(+a))) { UI.leaveRoom(); UI.toast({ i:'trash', t:'Sala derribada: recuperas parte del ámbar' }); } },
  craftMenu:a => { const rm = roomById(+a); UI.modal(`<div class="big-ic">${I(ROOMS[rm.t].e, 60)}</div><h2>${ROOMS[rm.t].n}</h2><p>Fabrica ${rm.t === 'taller' ? 'una herramienta' : 'una capa'} al azar de la rareza elegida. Tienes ${I('frag', 14)} ${S.frag} · ${AMB(S.amber)}</p>` + CRAFT.map((C, i) => `<button class="btn ${S.frag >= C.frag && S.amber >= C.amber ? (i ? 'gold' : '') : 'no'} wide" data-act="craft" data-a="${rm.id}|${i}">${RARITY[i].n}<small>${I('frag', 12)} ${C.frag} · ${AMB(C.amber)} · ${fmtT(C.t)}</small></button>`).join('') + '<button class="btn no wide" data-act="closeModal">Cancelar</button>'); },
  craft:a => { const [id, t] = a.split('|'); startCraft(roomById(+id), +t); UI.closeModal(); UI.roomBar(true); },
  craftGet:a => { const it = finishCraft(roomById(+a)); if (it) UI.modal(`<h2>¡Fabricado!</h2><div class="big-ic pop">${I(it.kind === 'tool' ? 'tool' : 'cape', 90, RARITY[itemDef(it).r].c)}</div><h2 class="rar${itemDef(it).r}">${itemDef(it).n}</h2><p>${RARITY[itemDef(it).r].n}</p><button class="btn wide" data-act="closeModal">¡Genial!</button>`); UI.roomBar(true); },
  pickFor:a => UI.open('pick', null, +a),
  assignTo:a => { const [bid, rid] = a.split('|'); if (assign(S.brotes.find(b => b.id === +bid), roomById(+rid))) { UI.close(); UI.roomBar(true); } },
  brote:a => UI.brote(+a),
  assignMenu:a => { const b = S.brotes.find(x => x.id === +a); UI.modal(`<h2>¿A qué sala?</h2>` + S.rooms.filter(r => r.t !== 'raiz' && (ROOMS[r.t].cap || r.t === 'puerta')).map(r => { const D = ROOMS[r.t], cap = r.t === 'puerta' ? 4 : capOf(r), n = workers(r).length; return `<div class="row" data-act="assignTo2" data-a="${b.id}|${r.id}" style="text-align:left"><div class="em">${I(D.e, 30)}</div><div class="mid"><div class="t">${D.n} ${I('star', 11).repeat(r.lv - 1)}</div><div class="s">${n}/${cap}${D.stat ? ' · ' + STATS[D.stat].n + ' ' + statOf(b, D.stat) : ''}</div></div></div>`; }).join('') + '<button class="btn no wide" data-act="closeModal">Cancelar</button>'); },
  assignTo2:a => { const [bid, rid] = a.split('|'); if (assign(S.brotes.find(b => b.id === +bid), roomById(+rid))) { UI.closeModal(); UI.render(); } },
  unassign:a => { assign(S.brotes.find(b => b.id === +a), null); UI.render(); },
  heal:a => { const b = S.brotes.find(x => x.id === +a); if (S.res.tonico >= 1) { S.res.tonico--; b.ko = 0; b.hp = Math.min(maxHp(b), b.hp + maxHp(b) * .6); AU.up(); UI.render(); } },
  equip:a => { const [bid, iid] = a.split('|'); equip(S.brotes.find(b => b.id === +bid), invItem(+iid)); UI.render(); },
  unequip:a => { const [bid, k] = a.split('|'); unequip(S.brotes.find(b => b.id === +bid), k); UI.render(); },
  scrap:a => { scrap(invItem(+a)); stat('scrap'); UI.render(); },
  look:a => { const [bid, k, v] = a.split('|'); const b = S.brotes.find(x => x.id === +bid); b.look[k] = v; stat('looks'); AU.pop(); UI.render(); },
  role:a => { const [bid, r] = a.split('|'); S.brotes.find(x => x.id === +bid).role = r; AU.pop(); UI.render(); },
  rename:a => { const v = $('bname').value.trim(); if (v) { S.brotes.find(x => x.id === +a).n = v.slice(0, 24); UI.toast({ i:'check', t:'Nombre guardado', c:'good' }); UI.render(); } },
  sort:a => { UI.sort = a; UI.render(); },
  learn:a => { if (learn(a)) { UI.toast({ i:SKILLS[a].ic, t:`${SKILLS[a].n} nivel ${sk(a)}`, c:'good' }); UI.render(); } },
  emb:a => { const [k, v] = a.split('|'); S.clan.emb[k] = v; S.stats.embSet = [...new Set([...(S.stats.embSet || []), k])]; S.stats.emb = S.stats.embSet.length; AU.pop(); UI.embDirty = 1; UI.render(); },
  clanSave:() => { const n = $('cname').value.trim(), m = $('cmotto').value.trim(); if (n) S.clan.name = n.slice(0, 30); if (m) S.clan.motto = m.slice(0, 50); UI.embDirty = 1; UI.toast({ i:'clan', t:'Clan actualizado', c:'good' }); UI.render(); },
  sendExp:a => { const b = S.brotes.find(x => x.id === +a); UI.modal(`<div class="big-ic">${ICO.brote(b, 70)}</div><h2>Enviar a ${esc(b.n)}</h2><p>¿Cuántos tónicos lleva? (tienes ${S.res.tonico})</p>${[0, 1, 2, 3, 5].filter(n => n <= S.res.tonico).map(n => `<button class="btn ${n ? 'alt' : 'no'} wide" data-act="expGo" data-a="${b.id}|${n}">${I('tonico', 16)} ${n}</button>`).join('')}<button class="btn no wide" data-act="closeModal">Cancelar</button>`); },
  expGo:a => { const [bid, n] = a.split('|'); explore(S.brotes.find(x => x.id === +bid), +n); UI.closeModal(); UI.open('explore', 'activos'); },
  recall:a => { recall(S.brotes.find(x => x.id === +a)); UI.render(); },
  questSel:a => { UI.qplace = +a; UI.qsel = []; UI.render(); },
  qpick:a => { const [id, max] = a.split('|').map(Number); UI.qsel = UI.qsel || []; if (UI.qsel.includes(id)) UI.qsel = UI.qsel.filter(x => x !== id); else if (UI.qsel.length < max) UI.qsel.push(id); AU.click(); UI.render(); },
  questGo:a => { const q = startQuest(+a, UI.qsel || []); if (q) { UI.qsel = []; UI.qplace = null; UI.toast({ i:'quests', t:`¡El equipo parte hacia ${PLACES[+a].n}!`, c:'good' }); } else UI.toast({ i:'alert', t:'Elige el equipo', c:'bad' }); UI.render(); },
  questEnd:a => { const q = S.quests.find(x => x.id === +a); if (!q) return; const r = finishQuest(q); UI.modal(`<h2>${r.out.win ? '¡Victoria!' : 'Retirada'}</h2><div class="big-ic pop">${I(r.out.win ? 'trophy' : r.P.e, 80)}</div><p>${r.P.n}<br>${r.team.map(b => esc(b.n.split(' ')[0])).join(', ')}</p><div class="loot">${AMB(r.out.amber)} · ${I('frag', 16)} ${r.out.frag}${r.out.items.map(i => '<br>' + I(i.kind, 16, RARITY[itemDef(i).r].c) + ' ' + itemDef(i).n).join('')}${r.out.first ? '<br>¡Primera vez! Nuevo lugar desbloqueado' : ''}</div><button class="btn wide" data-act="closeModal">Seguir</button>`); if (r.out.win) AU.fanfare(); UI.render(); },
  deliver:a => { if (deliver(+a)) UI.toast({ i:'scroll', t:'¡Contrato entregado!', c:'gold' }); UI.render(); },
  dropC:a => { dropContract(+a); UI.render(); },
  buy:a => { const [w, k] = [a[0], a.slice(2)], it = (w === 'r' ? SHOP_POOL : SHOP_BASE).find(x => x.k === k); if (it && buyShop(it, w === 'r')) UI.toast({ i:itemInfo(it).ic, t:'Comprado: ' + itemInfo(it).n, c:'good' }); UI.render(); },
  claimObj:a => { const r = claimObj(a); if (r) { UI.toast({ i:'target', t:`${r.o.t}: +${r.o.rw} ámbar${r.bel ? ' y una bellota' : ''}`, c:'gold' }); UI.objectives(); } },
  skipObj:a => { if (skipObj(a)) { UI.toast({ i:'recycle', t:'Objetivo cambiado' }); UI.objectives(); } },
  bellota:() => UI.bellota(), events:() => UI.events(),
  layer:a => { UI.leaveRoom(); R.ty = -(+a + 1.5) * CH; R.dist = Math.min(R.dist, 34); AU.whoosh(); },
  prepDoor:() => { const d = S.rooms.find(r => r.t === 'puerta'); ACT.defendHere(d.id); UI.enterRoom(d.id); },
  closeModal:() => UI.closeModal(),
  tog:a => { S.set[a] = S.set[a] ? 0 : 1; AU.init(); AU.apply(); if (a === 'mus' && S.set.mus) AU.music(); UI.render(); },
  qual:a => { S.set.q = a; R.resize(); UI.render(); },
  exportFile:() => { save(); download(`micelia-${new Date().toISOString().slice(0, 10)}.json`, exportData()); UI.toast({ i:'download', t:'Copia descargada', c:'good' }); },
  exportCode:() => { const c = btoa(unescape(encodeURIComponent(exportData()))); if (navigator.clipboard) navigator.clipboard.writeText(c).then(() => UI.toast({ i:'copy', t:'Código copiado', c:'good' }), () => { $('imp').value = c; }); else $('imp').value = c; },
  importFile:() => $('file').click(), importPaste:() => UI.importText($('imp').value),
  importOk:() => { if (!UI.pending) return; S = window.S = UI.pending; UI.pending = null; save(); location.reload(); },
  reset:() => UI.modal(`<div class="big-ic">${I('alert', 60)}</div><h2>¿Borrar la partida?</h2><p>Exporta una copia antes si quieres conservarla.</p><button class="btn wide" data-act="exportFile">${I('download', 16)} Exportar</button><button class="btn red wide" data-act="resetOk">Borrar</button><button class="btn no wide" data-act="closeModal">Cancelar</button>`),
  resetOk:() => { localStorage.removeItem(SAVE); location.reload(); },
};
