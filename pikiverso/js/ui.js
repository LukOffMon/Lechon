'use strict';
/* Interfaz: HUD, paneles, diálogos, huevos, copia de seguridad */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]);
const UI = {
  panel:null, tab:null, arg:null, mult:1, busy:0, rT:0, hudT:0,
  init() {
    document.querySelectorAll('#nav button').forEach(b => b.onclick = () => { AU.init(); AU.click(); this.open(b.dataset.p); });
    $('sh-x').onclick = () => this.close();
    $('vbtn').onclick = () => { const o = ['3d', 'iso', '2d']; S.set.view = o[(o.indexOf(S.set.view) + 1) % 3]; AU.whoosh(); this.syncSide(); this.toast({ t:{ '2d':'Vista Plano (2D desde arriba)', iso:'Vista ISO (2.5D)', '3d':'Vista 3D — gira con ⟲ ⟳ o dos dedos' }[S.set.view] }); };
    $('zin').onclick = () => S.set.zoom = clamp(S.set.zoom * 1.2, .5, 3);
    $('zout').onclick = () => S.set.zoom = clamp(S.set.zoom / 1.2, .5, 3);
    $('rotl').onclick = () => this.spin3(-1); $('rotr').onclick = () => this.spin3(1);
    $('wbtn').onclick = () => this.open('shop', 'worlds');
    $('bwheel').onclick = () => { AU.init(); AU.click(); this.wheel(); };
    $('bnest').onclick = () => { AU.init(); AU.click(); this.open('nest'); };
    $('bpet').onclick = () => { AU.init(); AU.click(); this.open('shop', 'pets'); };
    $('bcal').onclick = () => { AU.init(); AU.click(); this.calendar(); };
    $('bexp').onclick = () => { AU.init(); AU.click(); this.open('staff'); };
    $('pf').onclick = () => this.open('more', 'perfil');
    $('quest').onclick = () => { const m = S.mis.list.find(x => x.story); if (m && isDone(m)) this.npc('lulu'); else this.open('mis'); };
    const sb = $('sh-b');
    sb.addEventListener('pointerdown', () => this.busy = 1); addEventListener('pointerup', () => setTimeout(() => this.busy = 0, 300));
    sb.addEventListener('scroll', () => { this.busy = 1; clearTimeout(this.sT); this.sT = setTimeout(() => this.busy = 0, 400); }, { passive:true });
    document.addEventListener('click', e => { const el = e.target.closest('[data-act]'); if (!el) return; AU.init(); const f = ACT[el.dataset.act]; if (f) f(el.dataset.a, el); });
    $('sh-tabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { AU.click(); this.tab = b.dataset.tab; this.render(); $('sh-b').scrollTop = 0; } });
    $('file').onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => this.importText(r.result); r.readAsText(f); e.target.value = ''; };
    on('toast', t => this.toast(t));
    on('change', () => { this.rT = 0; });
    on('world', () => { R.resetWorld(); AU.music(S.cur); this.hud(true); });
    on('built', () => R.confetti());
    on('milestone', e => { R.confetti(); this.toast({ t:`⭐ ¡Hito nivel ${e.l}! ${WK[S.cur].sp[e.i][1]} produce ×2`, c:'gold' }); });
    on('levelup', e => { R.confetti(); AU.fanfare(); const names = { deco:'🌷 Decoración', bazar:'🦝 Bazar de Don Pepe', eggs:'🥚 Huevos sorpresa', worlds:'🌍 Nuevos mundos', migrate:'🌱 Gran Migración' }; this.toast({ t:`🎉 ¡Nivel ${e.lvl}! +${e.rw.b} ✨${e.rw.egg ? ' +1 🥚' : ''}${e.unl.length ? ' · Desbloqueado: ' + e.unl.map(u => names[u]).join(', ') : ''}`, c:'gold' }); });
    this.syncSide();
  },
  spin3(d) { const t0 = S.set.yaw, t1 = t0 + d * Math.PI / 4, st = performance.now(); AU.whoosh(); const f = n => { const k = Math.min(1, (n - st) / 350); S.set.yaw = t0 + (t1 - t0) * (1 - Math.pow(1 - k, 3)); if (k < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); },
  syncSide() { $('vbtn').textContent = { '2d':'Plano', iso:'ISO', '3d':'3D' }[S.set.view]; },
  // ---------- HUD ----------
  hud(force) {
    $('piki').textContent = fmt(S.piki); $('pps').textContent = fmt(curRate()) + '/s';
    $('bri').textContent = fmt(S.brillos); $('seed').textContent = fmt(S.seeds); $('seedchip').classList.toggle('hidden', !S.seeds && !has('migrate'));
    $('plv').textContent = S.lvl; const W = WK[S.cur]; $('wbtn').textContent = `${W.e} ${W.n} ▾`;
    const t = now(); let b = '';
    if (S.boost > t) b += `<span class="boost">⚡ ×2 ${fmtTime((S.boost - t) / 1000)}</span> `;
    if (S.frenzy > t) b += `<span class="boost">🦋 ×3 ${fmtTime((S.frenzy - t) / 1000)}</span>`;
    if ($('boosts').innerHTML !== b) $('boosts').innerHTML = b;
    const m = S.mis.list.find(x => x.story), q = $('quest');
    if (m) { const p = Math.min(progress(m), m.n), d = isDone(m); q.classList.remove('hidden'); q.classList.toggle('done', d); const h = `<span style="font-size:20px">${d ? '✅' : '📜'}</span><span style="flex:1">${esc(m.txt)} ${d ? '— ¡toca para cobrar!' : `(${fmt(p)}/${fmt(m.n)})`}<div class="bar"><i style="width:${p / m.n * 100}%"></i></div></span>`; if (q.innerHTML !== h) q.innerHTML = h; }
    else q.classList.add('hidden');
    const misDone = S.mis.list.filter(isDone).length + S.mis.daily.list.filter(x => !x.claimed && isDone(x)).length;
    badge('b-mis', misDone);
    const pt = passTier(); let pc = 0; for (let i = 0; i < pt.t; i++) { if (!S.pass.fc[i]) pc++; if (S.pass.m >= GOLD_REQ && !S.pass.gc[i]) pc++; } badge('b-pass', pc);
    badge('b-dex', has('eggs') ? S.eggs : 0);
    badge('b-wheel', spinReady() ? '!' : 0); badge('b-exp', expeditionsTick()); badge('b-nest', has('nest') ? S.nest.eggs.filter(e => e.end <= now()).length : 0);
    $('bnest').style.display = has('nest') ? '' : 'none'; $('bpet').style.display = has('pets') ? '' : 'none';
  },
  frame(dt) {
    this.hudT -= dt; if (this.hudT <= 0) { this.hudT = .25; this.hud(); }
    this.rT -= dt; if (this.panel && this.rT <= 0 && !this.busy) { this.rT = 1; if (['shop', 'hab', 'stall', 'mis', 'more', 'bazar', 'nest', 'staff'].includes(this.panel)) this.render(); }
  },
  toast(o) { const d = document.createElement('div'); d.className = 'toast ' + (o.c || ''); d.textContent = o.t; $('toasts').appendChild(d); setTimeout(() => d.remove(), 3300); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); },
  flyCoins(x, y, n) {
    const tg = $('mchip').getBoundingClientRect();
    for (let i = 0; i < n; i++) { const c = document.createElement('div'); c.className = 'flycoin'; c.textContent = '🪙'; c.style.left = x + 'px'; c.style.top = y + 'px'; document.body.appendChild(c); setTimeout(() => { c.style.transform = `translate(${tg.left + 16 - x + Math.random() * 10}px,${tg.top + 4 - y}px) scale(.6)`; c.style.opacity = '.3'; }, 30 + i * 70); setTimeout(() => c.remove(), 900 + i * 70); }
    setTimeout(() => { $('mchip').classList.remove('bump'); void $('mchip').offsetWidth; $('mchip').classList.add('bump'); }, 650);
  },
  // ---------- paneles ----------
  open(p, tab, arg) {
    if (p === 'nest' && !has('nest')) { this.toast({ t:`🥚 El Criadero abre en nivel ${FEATURES.nest}`, c:'bad' }); return; }
    if (p === 'bazar' && !has('bazar')) { this.toast({ t:`🦝 El Bazar abre en nivel ${FEATURES.bazar}`, c:'bad' }); return; }
    this.panel = p; this.arg = arg; this.tab = tab || { shop:'hab', mis:'mis', more:'perfil', dex:S.cur, staff:'exp' }[p] || null;
    R.sel = p === 'hab' ? { k:'hab', i:arg } : null;
    this.render(); $('sh-b').scrollTop = 0; $('sheet').classList.add('open'); $('hud').classList.add('sheet-on');
  },
  openHab(i) { this.open('hab', null, i); },
  openStall(j) { this.open('stall', null, j); },
  close() { $('sheet').classList.remove('open'); $('hud').classList.remove('sheet-on'); this.panel = null; R.sel = null; },
  tabs(list) { $('sh-tabs').innerHTML = list.map(([k, n]) => `<button data-tab="${k}" class="${this.tab === k ? 'on' : ''}">${n}</button>`).join(''); },
  render() {
    const p = this.panel; if (!p) return; let t = '', h = '';
    $('sh-tabs').innerHTML = '';
    if (p === 'shop') { t = '🛒 Tienda del parque'; h = this.shop(); }
    else if (p === 'hab') { t = WK[S.cur].sp[this.arg][2] + ' ' + WK[S.cur].sp[this.arg][1]; h = this.habSheet(this.arg); }
    else if (p === 'stall') { const s = WK[S.cur].stl[this.arg]; t = s[0] + ' Puesto de ' + s[1]; h = this.stallSheet(this.arg); }
    else if (p === 'bazar') { t = '🦝 Bazar de Don Pepe'; h = this.bazar(); }
    else if (p === 'pass') { t = '🎟️ Pase Salvaje'; h = this.pass(); }
    else if (p === 'mis') { t = '📜 Misiones y logros'; h = this.mis(); }
    else if (p === 'dex') { t = '📖 Pikidex'; h = this.dex(); }
    else if (p === 'more') { t = '⚙️ Más'; h = this.more(); }
    else if (p === 'nest') { t = '🥚 Criadero de híbridos'; h = this.nest(); }
    else if (p === 'staff') { t = '🧭 Equipo y expediciones'; h = this.staffPanel(); }
    $('sh-t').textContent = t; $('sh-b').innerHTML = h;
  },
  multSeg() { return `<div class="seg">${[1, 10, 100, 'max'].map(m => `<button data-act="mult" data-a="${m}" class="${this.mult == m ? 'on' : ''}">${m === 'max' ? 'MÁX' : '×' + m}</button>`).join('')}</div>`; },
  costBtn(cost, act, a, label, cls = '') { const ok = S.piki >= cost; return `<button class="btn ${ok ? cls : 'no'}" data-act="${act}" data-a="${a}">${label}<small>🪙 ${fmt(cost)}</small></button>`; },
  habRow(i) {
    const wk = S.cur, w = wi(wk), h = S.worlds[wk].hab[i], sp = WK[wk].sp[i], c0 = HC0(w, i), r = HR(i);
    if (!h.l) {
      const lock = i > 0 && !S.worlds[wk].hab[i - 1].l;
      return `<div class="row ${lock ? 'lock' : ''}"><div class="em">${lock ? '🔒' : sp[2]}</div><div class="mid"><div class="t">${sp[1]}</div><div class="s">${lock ? 'Construye antes el hábitat anterior' : 'Produce ' + fmt(HP0(w, i) * globalMult() * charmMult(wk)) + '/s al construir'}</div></div>${lock ? '' : this.costBtn(c0, 'buyHab', i, 'Construir')}</div>`;
    }
    const n = buyN(c0, r, h.l, this.mult), nm = nextMs(h.l), pm = MS.filter(m => m <= h.l).pop() || 0;
    return `<div class="row"><div class="em" data-act="openHab" data-a="${i}">${sp[2]}</div><div class="mid" data-act="openHab" data-a="${i}"><div class="t">${sp[1]} · Nv ${h.l}</div><div class="s">${fmt(RATES[wk].hab[i])}/s ${h.k ? '· 👷 auto' : ''} · hito ${nm}</div><div class="prog"><i style="width:${(h.l - pm) / (nm - pm) * 100}%"></i></div></div>${this.costBtn(sumCost(c0, r, h.l, n), 'buyHab', i, '+' + n + ' Nv')}</div>`;
  },
  shop() {
    this.tabs([['hab', '🏞️ Hábitats'], ['stall', '🍦 Puestos'], ['upg', '⬆️ Mejoras'], ['deco', '🌷 Decoración'], ['lugares', '🏛️ Lugares'], ['pets', '🐾 Mascotas'], ['worlds', '🌍 Mundos']]);
    const wk = S.cur, w = wi(wk), W = S.worlds[wk];
    if (this.tab === 'hab') return `<div class="free">🎁 Todo se compra con Pikitinis ganados jugando · sin micropagos</div>` + this.multSeg() + [0, 1, 2, 3, 4, 5, 6, 7].map(i => this.habRow(i)).join('');
    if (this.tab === 'stall') {
      return this.multSeg() + `<div class="note">🐨 Chef Koala: los puestos venden solos y ganan más cuantos más visitantes hay (ahora ${fmt(visitors(wk))}).</div>` + WK[wk].stl.map((s, j) => {
        const l = W.st[j], c0 = SC0(w, j), lock = (j > 0 && !W.st[j - 1]) || !W.hab.some(h => h.l), n = l ? buyN(c0, SR(), l, this.mult) : 1;
        return `<div class="row ${lock ? 'lock' : ''}"><div class="em">${lock ? '🔒' : s[0]}</div><div class="mid"><div class="t">Puesto de ${s[1]}${l ? ' · Nv ' + l : ''}</div><div class="s">${l ? fmt(RATES[wk].st[j]) + '/s · hito ' + nextMs(l) : lock ? 'Bloqueado' : 'Nuevo puesto'}</div></div>${lock ? '' : this.costBtn(sumCost(c0, SR(), l, n), 'buyStall', j, l ? '+' + n + ' Nv' : 'Abrir')}</div>`;
      }).join('');
    }
    if (this.tab === 'upg') {
      const list = UPG.filter(u => !S.up[u.id] && (!u.wk || S.unlocked.includes(u.wk))).slice(0, 14);
      return `<h4>🔬 Investigación (permanente)</h4>` + Object.keys(UTIL).map(k => { const u = UTIL[k], l = U(k); return `<div class="row"><div class="em">${u.e}</div><div class="mid"><div class="t">${u.n} · ${l}/${u.max}</div><div class="s">${u.d}</div></div>${l >= u.max ? '<b>MÁX</b>' : this.costBtn(u.c(l), 'buyUtil', k, 'Mejorar', 'alt')}</div>`; }).join('')
        + `<h4>🍽️ Mejoras de producción</h4>` + (list.length ? list.map(u => `<div class="row"><div class="em">${u.e}</div><div class="mid"><div class="t">${esc(u.n)}</div><div class="s">${u.d}</div></div>${this.costBtn(u.cost, 'buyUpg', u.id, 'Comprar')}</div>`).join('') : '<p>¡Compraste todo! Desbloquea más mundos.</p>');
    }
    if (this.tab === 'deco') {
      if (!has('deco')) return `<div class="note">🐱 Mimí: la decoración se desbloquea en nivel ${FEATURES.deco}.</div>`;
      const inv = Object.keys(S.inv.deco).filter(k => S.inv.deco[k] > 0);
      return `<div class="note">✨ Encanto actual: <b>${charm(wk)}</b> → ingresos ×${charmMult(wk).toFixed(2)} y más visitantes. Toca una decoración y luego toca el pasto para colocarla.</div>`
        + (inv.length ? `<h4>🎒 Tu inventario</h4><div class="grid">${inv.map(k => `<button class="card" data-act="decoPick" data-a="${k}"><span class="tag">×${S.inv.deco[k]}</span><span class="em">${DECO[k].e}</span>${DECO[k].n}<br>+${DECO[k].c} ✨</button>`).join('')}</div>` : '')
        + `<h4>🏪 Catálogo</h4><div class="grid">${DECOS.map(d => { const lk = S.lvl < d.lv, c = decoCost(d.id); return `<button class="card ${lk ? 'sil' : ''}" data-act="decoPick" data-a="${d.id}"><span class="em">${d.e}</span>${d.n}<br>+${d.c} encanto<br>${lk ? '🔒 Nv ' + d.lv : `<b style="color:${S.piki >= c ? '#16a34a' : '#94a3b8'}">🪙 ${fmt(c)}</b>`}</button>`; }).join('')}</div>`
        + `<h4>🎨 Tema del parque</h4><div class="grid">${S.inv.themes.map(t => `<button class="card ${S.worlds[wk].theme === t ? 'on' : ''}" data-act="theme" data-a="${t}"><span class="em">🎨</span>${THEMES[t].n}</button>`).join('')}</div>`;
    }
    if (this.tab === 'lugares') {
      if (!has('deco')) return `<div class="note">🏛️ Los lugares se desbloquean en nivel ${FEATURES.deco}.</div>`;
      return `<div class="note">🏛️ Monumentos únicos de ${WK[wk].n}. Dan muchísimo encanto (multiplican todo el mundo) y hacen tu parque inconfundible.</div><div class="grid">` + LUGARES[wk].map(([id]) => { const d = DECO[id], lk = S.lvl < d.lv, c = decoCost(id), inv = S.inv.deco[id] || 0; return `<button class="card ${lk ? 'sil' : ''}" data-act="decoPick" data-a="${id}">${inv ? `<span class="tag">×${inv}</span>` : ''}<span class="em">${d.e}</span>${d.n}<br>+${d.c} encanto<br>${lk ? '🔒 Nv ' + d.lv : `<b style="color:${S.piki >= c ? '#16a34a' : '#94a3b8'}">🪙 ${fmt(c)}</b>`}</button>`; }).join('') + '</div><div class="note">🌍 Cada mundo tiene sus propios lugares: ¡viaja para coleccionarlos todos!</div>';
    }
    if (this.tab === 'pets') {
      if (!has('pets')) return `<div class="note">🐾 Las mascotas llegan en nivel ${FEATURES.pets}. ¡Te regalaremos un perrito!</div>`;
      const ap = PET[S.pet], tc = treatCost();
      return `<div class="note">🐾 Tu mascota pasea por el parque contigo (toca el suelo y te sigue). Cada una tiene una ventaja que crece al alimentarla con 🍪.</div>`
        + (ap ? `<div class="row"><div class="em">${ap.e}</div><div class="mid"><div class="t">${ap.n} · Nv ${petLvl(S.pet)}/10</div><div class="s">${PERKS[ap.perk]}${ap.perk === 'auto' ? ` (cada ${autoEvery()} s)` : ''}</div></div>${petLvl(S.pet) < 10 ? `<button class="btn ${S.treats >= treatNeed(S.pet) ? 'gold' : 'no'}" data-act="feed" data-a="${S.pet}">Alimentar<small>🍪 ${treatNeed(S.pet)}</small></button>` : '<b>MÁX</b>'}</div>` : '')
        + `<h4>🍪 Galletas de mascota <span style="float:right">Tienes ${S.treats}</span></h4><div style="display:flex;gap:6px">${[1, 5, 20].map(n => this.costBtn(tc * n, 'treats', n, '+' + n + ' 🍪', 'alt')).join('')}</div>`
        + `<h4>🏠 Colección de mascotas (${Object.keys(S.pets).length}/${PETS.length})</h4><div class="grid">` + PETS.map(p => { const own = S.pets[p.id]; return `<button class="card ${S.pet === p.id ? 'on' : ''}" data-act="petPick" data-a="${p.id}"><span class="em">${p.e}</span>${p.n}<br><small>${PERKS[p.perk]}</small><br>${own ? (S.pet === p.id ? '✅ Activa' : 'Nv ' + own + ' · Usar') : `<b style="color:${S.brillos >= p.b ? '#7c3aed' : '#94a3b8'}">✨ ${p.b}</b>`}</button>`; }).join('') + '</div>';
    }
    if (this.tab === 'worlds') {
      return `<div class="note">🐢 Abuela Tortu: cada mundo es un parque con <b>su propia caja de Pikitinis</b> que sigue produciendo mientras estás en otro. Para abrir uno nuevo hay que dominar el anterior. La <b>Fama</b> (todos los niveles de tus otros mundos) acelera cada parque.</div>` + S.order.map((k, w) => {
        const Wd = WK[k], un = S.unlocked.includes(k), next = S.unlocked.length === w;
        let right = '<b>🔒</b>', extra = '';
        if (un) right = S.cur === k ? '<b>📍</b>' : `<button class="btn alt" data-act="travel" data-a="${k}">Viajar</button>`;
        else if (next) { const rq = worldReq(w); extra = `<div class="s">${rq.habsOk ? '✅' : '⬜'} 8 hábitats de ${WK[S.order[w - 1]].n} en Nv ${rq.need}+ (mín. ${rq.low})<br>${rq.lvOk ? '✅' : '⬜'} Nivel de jugador ${rq.plv}</div>`; right = rq.ok && has('worlds') ? this.costBtn(WORLD_UNLOCK[w], 'unlockWorld', k, 'Desbloquear', 'gold') : '<b>🔒</b>'; }
        return `<div class="row" style="background:linear-gradient(90deg,${Wd.sky[0]}22,#fff)"><div class="em">${Wd.e}</div><div class="mid"><div class="t">${Wd.n}${S.cur === k ? ' · aquí' : ''}</div><div class="s">${Wd.sp.map(s => s[2]).join('')}</div><div class="s">${un ? `🪙 ${fmt(wallet(k))} · ${fmt(RATES[k] ? RATES[k].tot : 0)}/s · Fama ×${fameMult(k).toFixed(2)}` : Wd.d}</div>${extra}</div>${right}</div>`;
      }).join('');
    }
    return '';
  },
  habSheet(i) {
    const wk = S.cur, w = wi(wk), h = S.worlds[wk].hab[i], sp = WK[wk].sp[i], spk = sp[0], c0 = HC0(w, i), r = HR(i);
    if (!h.l) return `<div class="hero"><span class="big">${sp[2]}</span><h3>${sp[1]}</h3><p>Un hábitat nuevo atrae visitantes y produce Pikitinis.</p></div>` + this.habRow(i);
    const n = buyN(c0, r, h.l, this.mult), d = S.dex[spk] || {};
    const varOpts = VORDER.filter(v => v === 'n' || d[v]);
    return `<div class="hero"><span class="big ${h.v !== 'n' ? 'glow-' + h.v : ''}" data-act="petBig" data-a="${i}">${sp[2]}</span><h3>${sp[1]} · Nv ${h.l}</h3>
      <div class="s"><b>${fmt(RATES[wk].hab[i])}/s</b> · siguiente hito: Nv ${nextMs(h.l)} (×2) · Pikidex ×${dexMult(spk)}</div></div>`
      + this.multSeg() + `<div style="display:flex;gap:8px">${this.costBtn(sumCost(c0, r, h.l, n), 'buyHab', i, `Subir +${n} nivel${n > 1 ? 'es' : ''}`, 'wide')}</div>`
      + this.hapBlock(i) + this.staffBlock(i)
      + `<h4>🎩 Accesorio</h4><div class="grid">${['', ...S.inv.hats].map(x => `<button class="card ${h.h === x ? 'on' : ''}" data-act="hat" data-a="${i}|${x}"><span class="em">${x || '🚫'}</span>${x ? HAT[x].n : 'Nada'}</button>`).join('')}</div>`
      + `<h4>🌈 Variante visible</h4><div class="grid">${varOpts.map(v => `<button class="card ${h.v === v ? 'on' : ''}" data-act="variant" data-a="${i}|${v}"><span class="em ${v !== 'n' ? 'glow-' + v : ''}">${sp[2]}</span>${VARIANTS[v].n}</button>`).join('')}</div>`
      + `<div class="note">🥚 Consigue variantes Brillante, Dorada y Arcoíris abriendo huevos: dan bonus permanente a esta especie.</div>`;
  },
  hapBlock(i) {
    const h = S.worlds[S.cur].hab[i], hp = h.hp === undefined ? 1 : h.hp, face = hp > .8 ? '😄' : hp > .6 ? '🙂' : hp > .4 ? '😐' : '😢';
    return `<h4>${face} Felicidad ${Math.round(hp * 100)}% <span style="float:right;font-size:12px">producción ×${hapMult(h).toFixed(2)}</span></h4><div class="prog"><i style="width:${hp * 100}%;background:linear-gradient(90deg,#f59e0b,#22c55e)"></i></div>
      <div style="display:flex;gap:8px;margin-top:8px"><button class="btn alt" data-act="petBig" data-a="${i}">💖 Acariciar<small>+4%</small></button>${hp < .99 ? this.costBtn(feedCost(S.cur, i), 'feedHab', i, '🍖 Dar un festín', 'gold') : ''}</div>
      <div class="s" style="margin-top:4px;font-size:11.5px;color:#6b5a8a;font-weight:700">Baja muy despacio con el tiempo (nunca por debajo del 50% mientras no juegas). Un cuidador la frena; uno Cariñoso la mantiene llena.</div>`;
  },
  staffBlock(i) {
    const wk = S.cur, h = S.worlds[wk].hab[i], st = staffAt(wk, i), away = S.staff.find(x => x.at === wk + ':' + i && x.away);
    let out = '<h4>👥 Cuidador</h4>';
    if (st) out += `<div class="row"><div class="em">${st.e}</div><div class="mid"><div class="t">${esc(st.n)} · Nv ${st.lv} ${TRAITS[st.tr].e}</div><div class="s">${TRAITS[st.tr].n}: ${TRAITS[st.tr].d}</div><div class="prog"><i style="width:${st.lv >= 20 ? 100 : st.xp / staffNeed(st) * 100}%"></i></div><div class="s">Recoge solo · +${2 * st.lv}% producción · sube de nivel trabajando</div></div><button class="btn sm no" data-act="unassign" data-a="${i}">Retirar</button></div>`;
    else if (away) out += `<div class="note">${away.e} ${esc(away.n)} está de expedición. Vuelve pronto.</div>`;
    else if (h.t > 0) out += `<button class="btn gold wide" data-act="collect" data-a="${i}">Recoger<small>🪙 ${fmt(h.t)}</small></button>`;
    const free = S.staff.filter(x => !x.at && !x.away);
    if (!st) out += (free.length ? `<div class="grid">${free.map(x => `<button class="card" data-act="assign" data-a="${x.id}|${i}"><span class="em">${x.e}</span>${esc(x.n)} Nv ${x.lv}<br><small>${TRAITS[x.tr].e} ${TRAITS[x.tr].n}</small></button>`).join('')}</div>` : '') + this.costBtn(keeperCost(i), 'keeper', i, '👷 Contratar cuidador nuevo', 'alt wide');
    return out;
  },
  staffPanel() {
    this.tabs([['exp', '🧭 Expediciones'], ['staff', '👥 Personal']]);
    if (this.tab === 'staff') return `<div class="note">👥 Tu equipo (${S.staff.length}). Cada cuidador tiene un rasgo y sube de nivel trabajando o explorando (+2% de producción por nivel en su hábitat, hasta Nv 20).</div>` + (S.staff.map(st => `<div class="row"><div class="em">${st.e}</div><div class="mid"><div class="t">${esc(st.n)} · Nv ${st.lv} ${TRAITS[st.tr].e} ${TRAITS[st.tr].n}</div><div class="s">${st.away ? '🧭 De expedición' : st.at ? '📍 ' + (() => { const [k, j] = st.at.split(':'); return WK[k].sp[+j][2] + ' ' + WK[k].sp[+j][1] + ' (' + WK[k].n + ')'; })() : '😴 Libre'}</div><div class="prog"><i style="width:${st.lv >= 20 ? 100 : st.xp / staffNeed(st) * 100}%"></i></div></div></div>`).join('') || '<p>Contrata cuidadores desde cada hábitat.</p>');
    let h = `<div class="note">🧭 Envía a un cuidador a explorar. Vuelve con Brillitos, galletas, huevos, Pikitinis y a veces decoraciones raras. Mientras esté fuera, su hábitat no recoge solo. El tiempo corre aunque cierres el juego.</div>`;
    h += S.exps.map((e, i) => { const st = staffById(e.sid), Z = ZONES[e.z], left = Math.max(0, e.end - now()), tot = e.end - e.st; return `<div class="row"><div class="em">${Z.e}</div><div class="mid"><div class="t">${st.e} ${esc(st.n)} · ${Z.n}</div><div class="s">${left ? 'Vuelve en ' + fmtTime(left / 1000) : '¡Ha vuelto con botín!'}</div><div class="prog"><i style="width:${(1 - left / tot) * 100}%"></i></div></div>${left ? '' : `<button class="btn gold" data-act="expGet" data-a="${i}">Ver botín</button>`}</div>`; }).join('');
    if (S.exps.length < 3) {
      const cand = S.staff.filter(x => !x.away);
      h += `<h4>🎒 Nueva expedición</h4>` + (cand.length ? `<div class="seg">${ZONES.map((Z, z) => `<button data-act="zone" data-a="${z}" class="${(this.zone || 0) === z ? 'on' : ''}">${Z.e} ${Z.min >= 60 ? Z.min / 60 + ' h' : Z.min + ' min'}</button>`).join('')}</div><div class="grid">${cand.map(x => `<button class="card" data-act="expGo" data-a="${x.id}"><span class="em">${x.e}</span>${esc(x.n)} Nv ${x.lv}<br><small>${TRAITS[x.tr].e} ${TRAITS[x.tr].n}${x.at ? ' · deja su hábitat' : ''}</small></button>`).join('')}</div>` : '<div class="note">Contrata cuidadores para poder explorar.</div>');
    }
    return h;
  },
  expShow(i) {
    const r = collectExp(i); if (!r) return; this.render(); const L = r.L, items = [];
    if (L.b) items.push(`✨ ${L.b} Brillitos`); if (L.t) items.push(`🍪 ${L.t} galletas`); if (L.egg) items.push(`🥚 ${L.egg} huevo${L.egg > 1 ? 's' : ''}`); if (L.p) items.push(`🪙 ${fmt(L.pv)} Pikitinis`); L.deco.forEach(d => items.push(`${DECO[d].e} ${DECO[d].n}`));
    R.confetti(); this.modal(`<span class="portrait">${r.st.e}</span><h2>¡${esc(r.st.n)} volvió de ${r.Z.n}!</h2><div class="mis ok">${items.map(x => `<div class="t">${x}</div>`).join('') || 'Solo trajo buenas historias.'}</div><p style="font-size:12px">+XP para ${esc(r.st.n)} (Nv ${r.st.lv})</p><button class="btn wide" data-act="closeModal">¡Genial!</button>`);
  },
  stallSheet(j) {
    const wk = S.cur, w = wi(wk), l = S.worlds[wk].st[j], s = WK[wk].stl[j], c0 = SC0(w, j), n = l ? buyN(c0, SR(), l, this.mult) : 1;
    return `<div class="hero"><span class="big">${s[0]}</span><h3>Puesto de ${s[1]}${l ? ' · Nv ' + l : ''}</h3><div class="s">${l ? `<b>${fmt(RATES[wk].st[j])}/s</b> · hito Nv ${nextMs(l)}` : 'Vende automáticamente a los visitantes'}</div></div>`
      + this.multSeg() + this.costBtn(sumCost(c0, SR(), l, n), 'buyStall', j, l ? `Mejorar +${n}` : 'Abrir puesto', 'wide');
  },
  bazar() {
    const st = bazaarStock(), left = (new Date().setHours(24, 0, 0, 0) - now()) / 1000;
    return `<div class="hero"><span class="big">🦝</span><h3>«¡Pasa, pasa! Todo por Brillitos»</h3></div>
      <div class="free">✨ Los Brillitos SOLO se ganan jugando: misiones, logros, niveles y pase. No existe dinero real aquí.</div>
      <h4>🥚 Huevos y turbos <span style="float:right">Tienes ${S.eggs} 🥚 · ✨ ${fmt(S.brillos)}</span></h4>` + this.odds()
      + (has('eggs') && S.eggs ? `<button class="btn gold wide" data-act="hatch">🥚 Abrir huevo (${S.eggs})</button>` : '')
      + BAZ_FIXED.map(f => `<div class="row"><div class="em">${f.e}</div><div class="mid"><div class="t">${f.n}</div></div><button class="btn ${S.brillos >= f.b ? 'alt' : 'no'}" data-act="buyFixed" data-a="${f.k}">Comprar<small>✨ ${f.b}</small></button></div>`).join('')
      + `<h4>🛍️ Ofertas de hoy <span style="float:right;font-size:12px">cambian en ${fmtTime(left)}</span></h4><div class="grid">`
      + st.map((it, i) => { const inf = bazItemInfo(it), sold = S.baz.bought.includes(i) || inf.owned; return `<button class="card ${sold ? 'sil' : ''}" data-act="buyBaz" data-a="${i}"><span class="em">${inf.e}</span>${esc(inf.n)}<br><small>${inf.kind}</small><br>${sold ? '✔ Tuyo' : `<b style="color:${S.brillos >= it.b ? '#7c3aed' : '#94a3b8'}">✨ ${it.b}</b>`}</button>`; }).join('') + '</div>';
  },
  pass() {
    const pt = passTier(), se = season(), gold = S.pass.m >= GOLD_REQ;
    let h = `<div class="hero"><span class="big">🎟️</span><h3>${se.n}</h3><div class="s">Termina en ${fmtTime((seasonEnds() - now()) / 1000)} · Nivel ${pt.t}/${PASS_TIERS}</div><div class="prog"><i style="width:${pt.t >= PASS_TIERS ? 100 : pt.x / pt.need * 100}%"></i></div><div class="s">${pt.t < PASS_TIERS ? `${fmt(pt.x)}/${fmt(pt.need)} XP` : '¡Pase completo!'}</div></div>
      <div class="free">🆓 El Pase Salvaje es 100% GRATIS. El carril Dorado se desbloquea jugando: completa ${GOLD_REQ} misiones esta temporada (${Math.min(S.pass.m, GOLD_REQ)}/${GOLD_REQ}) ${gold ? '✅' : ''}</div>
      <div class="note">Gana XP de pase: misiones, construir, subir niveles, acariciar, huevos, mariposas, logros.</div>
      <button class="btn gold wide" data-act="passAll">🎁 Reclamar todo</button>
      <div class="tier"><div></div><b style="text-align:center">Gratis</b><b style="text-align:center">Dorado ${gold ? '🔓' : '🔒'}</b></div>`;
    for (let t = 0; t < PASS_TIERS; t++) {
      const f = passReward(t, 0), g = passReward(t, 1), ok = t < pt.t, fl = rwLabel(f), gl = rwLabel(g);
      const cell = (rw, lab, got, gld) => `<div class="rw ${gld ? 'g' : ''} ${got ? 'got' : ok && (!gld || gold) ? 'can' : ''}" data-act="passClaim" data-a="${t}|${gld ? 1 : 0}"><span class="e">${lab[0]}</span><span>${esc(lab[1])}</span><span class="x">${got ? '✔' : ok && (!gld || gold) ? '🎁' : '🔒'}</span></div>`;
      h += `<div class="tier"><div class="n ${ok ? 'ok' : ''}">${t + 1}</div>${cell(f, fl, S.pass.fc[t], 0)}${cell(g, gl, S.pass.gc[t], 1)}</div>`;
    }
    return h;
  },
  misCard(m) {
    const p = Math.min(progress(m), m.n), d = isDone(m), N = NPCS[m.npc];
    return `<div class="mis ${d ? 'ok' : ''}"><div style="display:flex;gap:8px;align-items:center"><span style="font-size:30px">${N.e}</span><div style="flex:1"><div class="t">${esc(m.txt)}</div><div class="s">${N.n} · 🎁 ${fmt(m.r.p)} 🪙 · ${m.r.b} ✨ · ${m.r.xp} XP pase</div><div class="prog"><i style="width:${p / m.n * 100}%"></i></div></div>${m.claimed ? '✔' : d ? `<button class="btn" data-act="claim" data-a="${m.id}">Cobrar</button>` : `<b style="font-size:12px">${fmt(p)}/${fmt(m.n)}</b>`}</div></div>`;
  },
  mis() {
    this.tabs([['mis', '📜 Misiones'], ['ach', '🏆 Logros']]);
    if (this.tab === 'ach') { const n = achCount(); return `<div class="note">🏆 ${n}/${ACH.length} logros · cada uno da +0,5% de ingresos para siempre (ahora ×${(1 + n * .005).toFixed(2)})</div>` + ACH.map(a => `<div class="row ${S.ach[a.id] ? '' : 'lock'}"><div class="em">${S.ach[a.id] ? '🏆' : '🔒'}</div><div class="mid"><div class="t">${a.n}</div><div class="s">${a.d} · +${a.b} ✨</div></div></div>`).join(''); }
    const M = S.mis;
    return `<h4>📅 Diarias <span style="float:right;font-size:12px">🔥 Racha ${M.streak} · se renuevan a medianoche</span></h4>` + M.daily.list.map(m => this.misCard(m)).join('')
      + (M.daily.bonus ? '<div class="note">🎉 Bonus diario cobrado. ¡Vuelve mañana para mantener la racha!</div>' : '<div class="note">Completa las 3 diarias: +1 🥚 y Brillitos extra según tu racha.</div>')
      + `<h4>🗺️ Misiones de los vecinos</h4>` + (M.list.length ? M.list.map(m => this.misCard(m)).join('') : '<p>Sigue la historia de Lulú para desbloquear más misiones.</p>')
      + `<div class="note">📖 Historia: capítulo ${Math.min(M.story + 1, STORY.length)}/${STORY.length}${M.story >= STORY.length ? ' — ¡completada! Las misiones de vecinos son infinitas.' : ''}</div>`;
  },
  dex() {
    const tabs = S.order.map(k => [k, WK[k].e]); tabs.push(['hyb', '🧬']); this.tabs(tabs);
    if (this.tab === 'hyb') { const ks = Object.keys(S.hyb); return `<div class="note">🧬 Híbridos descubiertos: <b>${ks.length}</b> · cada uno da +1% de ingresos para siempre (ahora ×${(1 + ks.length * .01).toFixed(2)}). Hay más de mil combinaciones: ¡cruza en el Criadero!</div>` + (has('nest') ? '<button class="btn gold wide" data-act="go" data-a="nest">🥚 Ir al Criadero</button>' : '') + `<div class="grid">${ks.map(k => `<div class="card"><span class="em" style="font-size:26px">${hybEmoji(k)}</span>${esc(hybName(k))}<br><small>×${S.hyb[k]}</small></div>`).join('') || '<p>Aún no tienes híbridos.</p>'}</div>`; }
    const wk = this.tab || S.cur, Wd = WK[wk], un = S.unlocked.includes(wk);
    const total = Object.keys(SPECIES).length * 4, got = Object.values(S.dex).reduce((a, d) => a + Object.keys(d).length, 0);
    return `<div class="note">📖 Colección: ${got}/${total} (${(got / total * 100).toFixed(1)}%) · Variantes: ⚪ Normal ×1.1 · 🔵 Brillante ×1.3 · 🟡 Dorado ×1.75 · 🌈 Arcoíris ×3</div>` + this.odds()
      + (has('eggs') ? `<button class="btn gold wide" data-act="hatch">🥚 Abrir huevo sorpresa (${S.eggs})</button>` : `<div class="note">🥚 Los huevos se desbloquean en nivel ${FEATURES.eggs}.</div>`)
      + `<h4>${Wd.e} ${Wd.n} ${un ? '' : '🔒'}</h4><div class="grid">` + Wd.sp.map(s => {
        const d = S.dex[s[0]] || {}, b = dexBest(s[0]);
        return `<div class="card ${b ? '' : 'sil'}"><span class="em ${b && b !== 'n' ? 'glow-' + b : ''}">${s[2]}</span>${b ? s[1] : '???'}<div class="vars">${['⚪', '🔵', '🟡', '🌈'].map((e, i) => `<span class="${d[VORDER[i]] ? 'y' : ''}">${e}${d[VORDER[i]] ? d[VORDER[i]] : ''}</span>`).join('')}</div></div>`;
      }).join('') + '</div>';
  },
  more() {
    this.tabs([['perfil', '🐾 Perfil'], ['save', '💾 Guardar'], ['mig', '🌱 Migración'], ['ajustes', '🎛️ Ajustes'], ['info', 'ℹ️ Info']]);
    if (this.tab === 'perfil') {
      const st = S.stats;
      return `<div class="hero"><span class="big">🐾</span><h3>${esc(S.name)}</h3><div class="s">«${esc(S.eq.title)}» · Nivel ${S.lvl}</div><div class="prog"><i style="width:${S.xp / xpNeed(S.lvl) * 100}%"></i></div><div class="s">${fmt(S.xp)}/${fmt(xpNeed(S.lvl))} XP</div></div>
        <h4>🏷️ Título</h4><div class="grid">${S.inv.titles.map(t => `<button class="card ${S.eq.title === t ? 'on' : ''}" data-act="title" data-a="${esc(t)}"><span class="em">🏷️</span>${esc(t)}</button>`).join('')}</div>
        <h4>📊 Estadísticas</h4>` + [['Pikitinis totales', fmt(S.life)], ['Ingresos', fmt(RATES.total) + '/s'], ['Multiplicador global', '×' + fmt(globalMult())], ['Niveles comprados', fmt(st.levels)], ['Caricias', fmt(st.pet)], ['Huevos abiertos', fmt(st.egg)], ['Misiones', fmt(st.missions)], ['Mariposas / VIP', fmt(st.vip)], ['Migraciones', st.migrations], ['Tiempo jugado', fmtTime(st.play)]].map(r => `<div class="stat"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');
    }
    if (this.tab === 'save') return `<div class="note">💾 Tu progreso se guarda automáticamente en este navegador cada pocos segundos. Exporta una copia de seguridad para no perder nunca tu parque o para pasarlo a otro celular.</div>
      <button class="btn wide" data-act="exportFile">📤 Descargar copia (.json)</button>
      <button class="btn alt wide" data-act="exportCode">📋 Copiar código de copia</button>
      <button class="btn gold wide" data-act="importFile">📥 Importar desde archivo</button>
      <h4>Pegar código</h4><textarea id="imp" placeholder="Pega aquí tu código o el contenido del .json"></textarea>
      <button class="btn alt wide" data-act="importPaste">📥 Importar código pegado</button>
      <button class="btn no wide" data-act="saveNow">💾 Guardar ahora</button>`;
    if (this.tab === 'mig') {
      const g = seedPotential();
      return `<div class="hero"><span class="big">🐢</span><h3>La Gran Migración</h3></div><div class="note">Reinicia hábitats, puestos, mejoras y Pikitinis de esta partida, pero conserva mundos, decoración, Pikidex, cosméticos, Brillitos, logros, investigación y el Pase. A cambio recibes <b>Semillas Doradas</b>: cada una da +1% de ingresos para siempre.</div>
        <div class="stat"><span>Semillas actuales</span><b>🌱 ${fmt(S.seeds)} (×${(1 + S.seeds * ECON.seedPct).toFixed(2)})</b></div><div class="stat"><span>Ganarías ahora</span><b>🌱 +${fmt(g)}</b></div><div class="stat"><span>Pikitinis de esta partida</span><b>${fmt(S.run)}</b></div>
        ${has('migrate') ? (g >= 1 ? '<button class="btn gold wide" data-act="migrate">🌱 ¡Migrar ahora!</button>' : `<div class="note">Necesitas al menos ${fmt(ECON.seedDiv)} Pikitinis en esta partida para ganar 1 semilla.</div>`) : `<div class="note">🔒 Disponible en nivel ${FEATURES.migrate}.</div>`}`;
    }
    if (this.tab === 'ajustes') return `<div class="opt">🔊 Efectos <button class="btn sm ${S.set.sfx ? '' : 'no'}" data-act="tog" data-a="sfx">${S.set.sfx ? 'Sí' : 'No'}</button></div>
      <div class="opt">🎵 Música <button class="btn sm ${S.set.mus ? '' : 'no'}" data-act="tog" data-a="mus">${S.set.mus ? 'Sí' : 'No'}</button></div>
      <div class="opt">📱 Calidad gráfica</div><div class="seg">${[['auto', 'Auto'], ['low', 'Ligera'], ['high', 'Alta']].map(q => `<button data-act="qual" data-a="${q[0]}" class="${S.set.q === q[0] ? 'on' : ''}">${q[1]}</button>`).join('')}</div>
      <div class="opt">👀 Vista</div><div class="seg">${[['3d', '3D'], ['iso', 'ISO 2.5D'], ['2d', 'Plano 2D']].map(q => `<button data-act="view" data-a="${q[0]}" class="${S.set.view === q[0] ? 'on' : ''}">${q[1]}</button>`).join('')}</div>
      <h4>🎶 Estilo musical</h4><div class="grid">${S.inv.music.map(m => `<button class="card ${S.eq.music === m ? 'on' : ''}" data-act="music" data-a="${m}"><span class="em">🎵</span>${MUSIC[m].n}</button>`).join('')}</div>
      <h4>✏️ Nombre del parque</h4><input type="text" id="pname" maxlength="28" value="${esc(S.name)}"><button class="btn alt wide" data-act="rename">Guardar nombre</button>
      <button class="btn no wide" style="margin-top:20px" data-act="reset">🗑️ Borrar partida</button>`;
    return `<div class="note"><b>⚖️ Juego justo, progreso real</b><br>• Sin pagos: nada se puede comprar con dinero.<br>• Probabilidades publicadas y garantía en los huevos.<br>• Nada se pierde por no entrar: sin conexión ganas (con límite), la felicidad no baja del 50% y el premio diario tiene un día de gracia.<br>• Pase con recuperación: si vas atrasado ganas +50% de XP.<br>• Ritmo calibrado con simulaciones: un mundo nuevo cada pocos días de juego normal, sin atajos rotos.</div><button class="btn alt wide" data-act="news">📰 Ver novedades</button>
      <div class="free">💚 Pikiverso es free-to-play de verdad: NO hay micropagos, ni anuncios, ni compras con dinero real. Todo —Pikitinis, Brillitos, huevos, el Pase Dorado y cada cosmético— se consigue jugando.</div>
      <div class="note"><b>Cómo jugar:</b> construye hábitats, toca las monedas 🪙 para recoger, sube niveles (hitos ×2), contrata cuidadores, abre puestos, decora para ganar encanto, cumple misiones de los vecinos, atrapa mariposas doradas 🦋 (×3 de ingresos 30 s), abre huevos para completar el Pikidex y haz la Gran Migración para crecer más rápido.</div>
      <div class="note">📱 3D real hecho para cualquier celular: modelos low-poly generados al vuelo, sin imágenes ni audios que descargar. Usa «Calidad: Ligera» si tu equipo es antiguo.</div>`;
  },
  // ---------- diálogos ----------
  modal(h) { $('mbox').innerHTML = h; $('modal').classList.remove('hidden'); },
  q:[], later(fn) { if ($('modal').classList.contains('hidden')) fn(); else this.q.push(fn); },
  closeModal() { $('modal').classList.add('hidden'); const n = this.q.shift(); if (n) setTimeout(n, 250); },
  nest() {
    const own = ownedSpecies(), N2 = S.nest, A = this.bA, Bk = this.bB;
    let h = `<div class="note">🐭 Dr. Ratón: cruza dos especies que tengas construidas. Puede nacer un <b>híbrido nuevo</b> (+1% de ingresos para siempre) o una variante rara de los padres. ¡Los huevos se incuban aunque cierres el juego!</div>`;
    h += `<h4>🪺 Nidos (${N2.eggs.length}/${N2.slots})</h4>`;
    N2.eggs.forEach((e, i) => { const tot = e.end - e.st, left = Math.max(0, e.end - now()), done = left <= 0; h += `<div class="row"><div class="em" style="${done ? '' : 'animation:eggw .4s infinite alternate'}">🥚</div><div class="mid"><div class="t">${SPECIES[e.a].e} × ${SPECIES[e.b].e} → ${S.hyb[hybKey(e.a, e.b)] ? esc(hybName(hybKey(e.a, e.b))) : '¿? misterio'}</div><div class="s">${done ? '¡Listo para eclosionar!' : 'Faltan ' + fmtTime(left / 1000)}</div><div class="prog"><i style="width:${(1 - left / tot) * 100}%"></i></div></div>${done ? `<button class="btn gold" data-act="bhatch" data-a="${i}">¡Abrir!</button>` : `<button class="btn ${S.brillos >= speedCost(e) ? 'alt' : 'no'}" data-act="speed" data-a="${i}">Acelerar<small>✨ ${speedCost(e)}</small></button>`}</div>`; });
    for (let i = N2.eggs.length; i < N2.slots; i++) h += `<div class="row lock"><div class="em">🪺</div><div class="mid"><div class="t">Nido libre</div><div class="s">Elige dos padres abajo</div></div></div>`;
    if (N2.slots < 4) h += `<button class="btn ${S.brillos >= nestSlotCost() ? 'alt' : 'no'} wide" data-act="nestSlot">➕ Nido extra<small>✨ ${nestSlotCost()}</small></button>`;
    h += `<h4>💞 Elige los padres ${A ? SPECIES[A].e : '❔'} + ${Bk ? SPECIES[Bk].e : '❔'}</h4>`;
    if (own.length < 2) h += '<div class="note">Necesitas al menos 2 hábitats construidos.</div>';
    if (A && Bk) { const k = hybKey(A, Bk), known = S.hyb[k]; h += `<div class="mis ok"><div class="t">${hybEmoji(k)} ${known ? esc(hybName(k)) + ' (ya descubierto, incuba más rápido)' : '¿Qué saldrá? Híbrido secreto'}</div><div class="s">⏱️ ${fmtTime(breedTime(A, Bk))} · 65% de híbrido si es nuevo</div></div>` + this.costBtn(breedCost(A, Bk), 'breed', '', '💞 ¡Criar!', 'gold wide'); }
    h += `<div class="grid">${own.map(k => `<button class="card ${k === A || k === Bk ? 'on' : ''}" data-act="bsel" data-a="${k}"><span class="em">${SPECIES[k].e}</span>${SPECIES[k].n}</button>`).join('')}</div>`;
    h += `<div class="note">🧬 Híbridos descubiertos: ${hybCount()} · míralos en el Pikidex › 🧬 y paseando por el parque.</div>`;
    return h;
  },
  breedShow(i) {
    const r = hatchBreed(i); if (!r) return; this.render();
    this.modal(`<h2>¡Eclosión!</h2><div style="padding:24px"><span class="egg">🥚</span></div>`); AU.crack(); setTimeout(() => AU.crack(), 400);
    setTimeout(() => {
      if (r.hyb) { AU.fanfare(); R.confetti(); this.modal(`<h2>${r.isNew ? '🧬 ¡Nuevo híbrido!' : 'Híbrido repetido'}</h2><div class="rays" style="padding:26px"><span class="reveal" style="font-size:80px">${hybEmoji(r.hyb)}</span></div><h2>${esc(hybName(r.hyb))}</h2><p>${r.isNew ? '+1% de ingresos para siempre. ¡Pasea por la plaza!' : '+5 ✨ Brillitos'}</p><button class="btn wide" data-act="closeModal">¡Genial!</button>`); }
      else { const sp = SPECIES[r.sk], V = VARIANTS[r.v]; AU.sparkle(); this.modal(`<h2>${r.isNew ? '¡Nueva variante!' : 'Bebé repetido'}</h2><div class="rays" style="padding:26px"><span class="reveal ${r.v !== 'n' ? 'glow-' + r.v : ''}">${sp.e}</span></div><h2>${sp.n}</h2><p><b>${V.n}</b>${r.isNew ? '' : ' · +' + V.dup + ' ✨'}</p><button class="btn wide" data-act="closeModal">¡Genial!</button>`); }
    }, 1200);
  },
  odds() { return `<div class="note">🎲 <b>Probabilidades claras:</b> Normal 80% · Brillante 15% · Dorado 4,5% · Arcoíris 0,5%.<br>🛡️ <b>Garantía:</b> Dorado como máximo cada ${PITY.g} huevos (llevas ${S.pity.g}) y Arcoíris cada ${PITY.r} (llevas ${S.pity.r}). Los repetidos se convierten en Brillitos.</div>`; },
  wrot:0,
  wheel() {
    const seg = 360 / WHEEL.length, grad = WHEEL.map((w, i) => `${w.c} ${i * seg}deg ${(i + 1) * seg}deg`).join(','), lab = w => w.t === 'piki' ? '🪙' : w.t === 'brillos' ? '✨' + w.n : w.t === 'treat' ? '🍪' : w.t === 'egg' ? '🥚' : '⚡';
    this.modal(`<h2>🎡 Ruleta de la suerte</h2><div class="wwrap"><div class="wheel" id="wh" style="background:conic-gradient(${grad});transform:rotate(${this.wrot}deg)">${WHEEL.map((w, i) => `<span style="transform:rotate(${i * seg + seg / 2}deg)"><b>${lab(w)}</b></span>`).join('')}</div><div class="wpin">▼</div><div class="whub">🐾</div></div>
      <p>${spinReady() ? '¡Tienes un giro GRATIS!' : 'Próximo giro gratis en ' + fmtTime((S.spin - now()) / 1000)}</p>
      ${spinReady() ? '<button class="btn gold wide" data-act="spin" data-a="0">🎡 ¡Girar gratis!</button>' : `<button class="btn ${S.brillos >= 10 ? 'alt' : 'no'} wide" data-act="spin" data-a="1">Girar otra vez<small>✨ 10</small></button>`}
      <button class="btn no wide" data-act="closeModal">Cerrar</button>`);
  },
  spin(paid) {
    if (this.spinning) return; const i = spinWheel(paid); if (i < 0) return; this.spinning = 1; AU.whoosh();
    const seg = 360 / WHEEL.length, target = 360 - (i * seg + seg / 2); this.wrot = this.wrot - (this.wrot % 360) + 360 * 5 + target;
    const el = $('wh'); el.style.transition = 'transform 3.2s cubic-bezier(.15,.8,.2,1)'; el.style.transform = `rotate(${this.wrot}deg)`;
    let k = 0; const tick = setInterval(() => { AU.click(); if (++k > 18) clearInterval(tick); }, 150);
    setTimeout(() => { this.spinning = 0; grantWheel(i); const w = WHEEL[i]; const t = w.t === 'piki' ? fmt(Math.max(100, curRate() * w.n)) + ' Pikitinis' : w.t === 'treat' ? w.n + ' galletas 🍪' : rwLabel(w)[1]; AU.fanfare(); R.confetti(); this.toast({ t:'🎡 ¡Ganaste ' + t + '!', c:'gold' }); this.wheel(); }, 3300);
  },
  news(g) {
    const gift = g ? `<div class="mis ok"><div class="t">🎁 Pack de agradecimiento por tus ${g.hours >= 1 ? g.hours.toFixed(1) + ' horas' : Math.round(g.hours * 60) + ' minutos'} de juego</div><div class="s">✨ ${g.b} Brillitos · 🥚 ${g.egg} huevos · 🍪 ${g.t} galletas · ⚡ Turbo ×2 por ${g.boost} h${g.pet ? ' · 🐱 Gatita Miau' : ''} · 🎖️ Medalla de Pionero (exclusiva) · 🏆 Trofeo del Pionero · 🏷️ título «Pionero del Pikiverso»</div></div>${g.capped || g.seedsCapped ? '<p style="font-size:12px">La economía se rebalanceó: conservas tus niveles, mundos, colección y cosméticos. La caja de Pikitinis se ajustó a 6 h del nuevo ritmo' + (g.seedsCapped ? ' y las Semillas a 300' : '') + '.</p>' : '<p style="font-size:12px">Conservas todo tu progreso: niveles, mundos, colección y cosméticos.</p>'}` : '';
    this.modal(`<span class="portrait">📰</span><h2>¡Gran actualización!</h2>${gift}<div class="note" style="text-align:left"><b>Novedades</b><br>⚖️ Economía nueva y justa: cada mundo tiene su propia caja, requisitos para avanzar y Fama compartida. Progreso real, sin explosiones.<br>👥 Cuidadores con nombre, rasgo y nivel.<br>🧭 Expediciones de 30 min a 8 h.<br>😄 Felicidad de los animales (cuídalos y producen más).<br>🚨 Incidentes: animales escapados y visitantes perdidos.<br>🛡️ Garantía en huevos y probabilidades visibles.<br>📅 Día de gracia en rachas y recuperación en el pase.</div><button class="btn gold wide" data-act="closeModal">¡A jugar!</button>`);
    if (g) { AU.fanfare(); R.confetti(); }
  },
  calendar(res) {
    const n = (S.login.n - 1) % 7;
    this.modal(`<h2>📅 Premio diario</h2><p>¡Entra cada día para mejores premios! Día ${S.login.n}</p><div class="cal">${LOGIN.map((rw, i) => { const [e, t] = rwText(rw); return `<div class="cday ${i < n ? 'got' : i === n ? 'now' : ''}"><small>Día ${i + 1}</small><span>${e}</span>${esc(t)}</div>`; }).join('')}</div>${res ? `<p><b>¡Hoy recibes: ${esc(rwText(res.rw).join(' '))}!</b></p>` : ''}<button class="btn gold wide" data-act="closeModal">¡Gracias!</button>`);
    if (res) { AU.fanfare(); R.confetti(); }
  },
  npcState(id) { const ms = S.mis.list.filter(m => m.npc === id); if (ms.some(isDone)) return '✅'; if (ms.some(m => m.story)) return '❗'; return null; },
  npc(id) {
    const N = NPCS[id], ms = S.mis.list.filter(m => m.npc === id), story = ms.find(m => m.story);
    const line = story && !isDone(story) ? STORY[S.mis.story].say : ms.some(isDone) ? '¡Lo lograste! Aquí tienes tu recompensa.' : N.l[Math.floor(Math.random() * N.l.length)];
    let extra = '';
    if (id === 'pepe') extra = `<button class="btn alt wide" data-act="go" data-a="bazar">🛍️ Ver el Bazar</button>`;
    if (id === 'tortu' && has('migrate')) extra = `<button class="btn gold wide" data-act="go" data-a="more|mig">🌱 Gran Migración</button>`;
    if (id === 'mimi' && has('deco')) extra = `<button class="btn alt wide" data-act="go" data-a="shop|deco">🌷 Decorar</button>`;
    if (id === 'raton' && has('eggs')) extra = `<button class="btn gold wide" data-act="hatch">🥚 Abrir huevo (${S.eggs})</button>`;
    this.modal(`<span class="portrait">${N.e}</span><br><span class="npcname" style="background:${N.c}">${N.n}</span><p>${esc(line)}</p>${ms.map(m => this.misCard(m)).join('')}${extra}<button class="btn no wide" data-act="closeModal">Cerrar</button>`);
    AU.voice({ k:'npc' + id, v:'chirp', p:700 + Object.keys(NPCS).indexOf(id) * 90 });
  },
  hatchShow() {
    if (!has('eggs')) { this.toast({ t:`Huevos en nivel ${FEATURES.eggs}`, c:'bad' }); return; }
    if (S.eggs <= 0) { this.toast({ t:'No tienes huevos. ¡Gánalos en misiones, pase o el bazar!', c:'bad' }); return; }
    this.modal(`<h2>¡Huevo sorpresa!</h2><div style="padding:30px"><span class="egg">🥚</span></div><p>¿Qué saldrá…?</p>`);
    AU.crack(); setTimeout(() => AU.crack(), 450);
    setTimeout(() => {
      const r = hatch(); if (!r) return this.closeModal(); const sp = SPECIES[r.sk], V = VARIANTS[r.v];
      if (r.v === 'r' || r.v === 'g') { AU.fanfare(); R.confetti(); } else AU.sparkle(); AU.voice(sp);
      this.modal(`<h2>${r.isNew ? '¡Nuevo!' : 'Repetido'}</h2><div class="rays" style="padding:26px"><span class="reveal ${r.v !== 'n' ? 'glow-' + r.v : ''}">${sp.e}</span></div><h2>${sp.n}</h2><p><b>${V.n}</b> · ${WK[sp.w].n}<br>${r.isNew ? `Bonus permanente de la especie: ×${dexMult(r.sk)}` : `+${r.dup} ✨ por repetido`}</p>
        ${S.eggs ? `<button class="btn gold wide" data-act="hatch">🥚 Abrir otro (${S.eggs})</button>` : ''}<button class="btn wide" data-act="closeModal">¡Genial!</button>`);
      this.render();
    }, 1300);
  },
  butterfly(sx, sy) {
    const r = Math.random(); let msg; S.stats.vip++; passXP(25);
    if (r < .3) { S.frenzy = now() + 30000; msg = '🦋 ¡FRENESÍ! Ingresos ×3 por 30 s'; }
    else if (r < .45) { S.brillos += 5; msg = '🦋 +5 ✨ Brillitos'; }
    else { const v = Math.max(100, curRate() * 120 + S.piki * .03); gain(v); msg = '🦋 +' + fmt(v) + ' Pikitinis'; }
    AU.fanfare(); R.burst(sx, sy, '✨', 14, 220); R.floater(sx, sy - 30, msg.replace('🦋 ', ''), '#fff59d'); this.toast({ t:msg, c:'gold' }); recalc();
  },
  offline(o) {
    if ((o.got < 1 && !o.ex) || o.sec < 60) return;
    const per = Object.keys(o.per || {}).filter(k => o.per[k] > 0).map(k => `<div class="stat"><span>${WK[k].e} ${WK[k].n}</span><b>🪙 ${fmt(o.per[k])}</b></div>`).join('');
    this.modal(`<span class="portrait">😴</span><h2>¡Bienvenido de vuelta!</h2><p>Estuviste fuera ${fmtTime(o.real || o.sec)}${o.real > o.sec ? ` (cuentan ${fmtTime(o.sec)})` : ''}.<br>Tus cuidadores y puestos ganaron:</p>${per}${o.ex ? `<p>🧭 ${o.ex} expedición${o.ex > 1 ? 'es' : ''} volvió con botín.</p>` : ''}<p style="font-size:12px">Contrata más cuidadores e investiga «Siesta larga» para ganar más mientras no estás.</p><button class="btn gold wide" data-act="closeModal">¡A jugar!</button>`);
  },
  // ---------- decoración ----------
  decoMode(id) {
    R.deco = { id }; R.setDeco(true); this.close(); const d = DECO[id], bar = $('decobar'); bar.classList.remove('hidden');
    const price = S.inv.deco[id] > 0 ? `Inventario ×${S.inv.deco[id]}` : d.p ? '🪙 ' + fmt(decoCost(id)) : 'Agotado';
    bar.innerHTML = `<span class="big">${d.e}</span><div class="grow">${d.n} · ${price}<br><small>Toca el pasto para colocar · toca una decoración para guardarla</small></div><button class="btn sm alt" data-act="go" data-a="shop|deco">Cambiar</button><button class="btn sm" data-act="decoEnd">Listo</button>`;
  },
  decoTap(x, y, sx, sy) {
    if (S.worlds[S.cur].deco[x + ',' + y]) { pickDeco(x, y); R.burst(sx, sy, '📦', 3, 60); }
    else if (canPlace(x, y)) { if (placeDeco(x, y, R.deco.id)) { R.burst(sx, sy, '✨', 6, 120); R.floater(sx, sy - 30, '+' + DECO[R.deco.id].c + ' encanto', '#bbf7d0'); } }
    else { AU.err(); }
    this.decoMode(R.deco.id); $('decobar').classList.remove('hidden');
  },
  importText(t) {
    try {
      const r = parseBackup(t);
      this.modal(`<span class="portrait">📥</span><h2>Importar parque</h2><p><b>${esc(r.parque || r.data.name)}</b><br>${r.fecha ? new Date(r.fecha).toLocaleString() : ''}<br>Nivel ${r.data.lvl} · ${fmt(r.data.life)} Pikitinis totales</p>${r.ok ? '' : '<div class="note">⚠️ La firma no coincide: el archivo pudo modificarse. Puedes importarlo igual.</div>'}<p>Esto reemplazará tu partida actual.</p><button class="btn gold wide" data-act="importOk">Sí, importar</button><button class="btn no wide" data-act="closeModal">Cancelar</button>`);
      UI.pending = r.data;
    } catch (e) { this.toast({ t:'❌ ' + e.message, c:'bad' }); }
  },
};
function badge(id, n) { const b = $(id); if (!b) return; b.classList.toggle('hidden', !n); b.textContent = n > 99 ? '99+' : n; }
function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type:'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

const ACT = {
  mult:a => { UI.mult = a === 'max' ? 'max' : +a; AU.click(); UI.render(); },
  buyHab:a => { buyHab(+a, UI.mult); UI.render(); },
  buyStall:a => { buyStall(+a, UI.mult); UI.render(); },
  openHab:a => UI.open('hab', null, +a),
  keeper:a => { hireKeeper(+a); UI.render(); },
  collect:a => { R.collectAt(+a); UI.render(); },
  petBig:a => { const sp = SPECIES[WK[S.cur].sp[+a][0]], v = pet(sp, +a); UI.toast({ t:`💖 +${fmt(v)}` }); UI.render(); },
  buyUpg:a => { buyUpgrade(a); UI.render(); },
  buyUtil:a => { buyUtil(a); UI.render(); },
  decoPick:a => { const d = DECO[a]; if (d.lv && S.lvl < d.lv && !(S.inv.deco[a] > 0)) { UI.toast({ t:`Se desbloquea en nivel ${d.lv}`, c:'bad' }); return; } AU.click(); UI.decoMode(a); },
  decoEnd:() => { R.deco = null; R.setDeco(false); $('decobar').classList.add('hidden'); AU.click(); },
  treats:a => { buyTreats(+a); UI.render(); },
  feed:a => { feedPet(a); UI.render(); },
  petPick:a => { buyPet(a); UI.render(); },
  bsel:a => { if (!UI.bA || (UI.bA && UI.bB)) { UI.bA = a; UI.bB = null; } else if (a !== UI.bA) UI.bB = a; AU.click(); UI.render(); },
  breed:() => { if (UI.bA && UI.bB && startBreed(UI.bA, UI.bB)) { UI.bA = UI.bB = null; R.confetti(); } UI.render(); },
  speed:a => { speedBreed(+a); UI.render(); },
  bhatch:a => UI.breedShow(+a),
  nestSlot:() => { buyNestSlot(); UI.render(); },
  wheel:() => UI.wheel(),
  feedHab:a => { feedHab(+a); UI.render(); },
  assign:a => { const [sid, i] = a.split('|'); assignStaff(+sid, +i); UI.render(); },
  unassign:a => { unassignStaff(+a); UI.render(); },
  zone:a => { UI.zone = +a; UI.render(); },
  expGo:a => { startExp(+a, UI.zone || 0); UI.render(); },
  expGet:a => UI.expShow(+a),
  spin:a => UI.spin(+a),
  loginShow:() => UI.calendar(),
  news:() => UI.news(),
  theme:a => { S.worlds[S.cur].theme = a; AU.pop(); UI.render(); },
  travel:a => { travel(a); UI.close(); },
  unlockWorld:a => { unlockWorld(a); UI.close(); },
  hat:a => { const [i, h] = a.split('|'); S.worlds[S.cur].hab[+i].h = h; AU.pop(); UI.render(); },
  variant:a => { const [i, v] = a.split('|'); S.worlds[S.cur].hab[+i].v = v; AU.sparkle(); UI.render(); },
  hatch:() => UI.hatchShow(),
  buyFixed:a => { buyFixed(a); UI.render(); },
  buyBaz:a => { buyBazaar(+a); UI.render(); },
  passClaim:a => { const [t, g] = a.split('|'); claimPass(+t, +g); UI.render(); },
  passAll:() => { claimAllPass(); UI.render(); },
  claim:a => { claimMission(+a); if (UI.panel) UI.render(); if (!$('modal').classList.contains('hidden')) UI.closeModal(); R.confetti(); },
  go:a => { const [p, t] = a.split('|'); UI.closeModal(); R.deco = null; R.setDeco(false); $('decobar').classList.add('hidden'); UI.open(p, t); },
  closeModal:() => UI.closeModal(),
  title:a => { S.eq.title = a; UI.render(); },
  tog:a => { S.set[a] = S.set[a] ? 0 : 1; AU.init(); AU.apply(); if (a === 'mus' && S.set.mus) AU.music(S.cur); UI.render(); },
  qual:a => { S.set.q = a; R.resize(); UI.render(); },
  view:a => { S.set.view = a; UI.syncSide(); UI.render(); },
  music:a => { S.eq.music = a; AU.music(S.cur); UI.render(); },
  rename:() => { const v = $('pname').value.trim(); if (v) { S.name = v.slice(0, 28); UI.toast({ t:'Nombre guardado', c:'good' }); } },
  saveNow:() => { save(); UI.toast({ t:'💾 Partida guardada', c:'good' }); },
  exportFile:() => { save(); const d = new Date(); download(`pikiverso-copia-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}.json`, exportData()); UI.toast({ t:'📤 Copia descargada', c:'good' }); },
  exportCode:() => { const c = exportCode(); const ok = () => UI.toast({ t:'📋 Código copiado. Guárdalo en un lugar seguro.', c:'good' }); if (navigator.clipboard) navigator.clipboard.writeText(c).then(ok, () => { $('imp').value = c; UI.toast({ t:'Código mostrado abajo: cópialo' }); }); else { $('imp').value = c; } },
  importFile:() => $('file').click(),
  importPaste:() => UI.importText($('imp').value),
  importOk:() => { if (!UI.pending) return; setState(UI.pending); UI.pending = null; save(); UI.closeModal(); UI.close(); emit('world'); UI.syncSide(); UI.toast({ t:'✅ Parque importado', c:'good' }); },
  migrate:() => { UI.modal(`<span class="portrait">🐢</span><h2>¿Migrar?</h2><p>Ganarás 🌱 ${fmt(seedPotential())} Semillas Doradas y reiniciarás hábitats, puestos y mejoras.</p><button class="btn gold wide" data-act="migrateOk">🌱 Sí, migrar</button><button class="btn no wide" data-act="closeModal">Todavía no</button>`); },
  migrateOk:() => { migrate(); UI.closeModal(); UI.close(); R.confetti(); },
  reset:() => UI.modal(`<h2>⚠️ ¿Borrar todo?</h2><p>Se perderá tu parque en este dispositivo. Te recomendamos exportar una copia primero.</p><button class="btn wide" data-act="exportFile">📤 Exportar copia</button><button class="btn no wide" data-act="resetOk">🗑️ Borrar definitivamente</button><button class="btn alt wide" data-act="closeModal">Cancelar</button>`),
  resetOk:() => { localStorage.removeItem(SAVE_KEY); location.reload(); },
};
