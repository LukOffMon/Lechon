'use strict';
/* Micelia: el Clan de las Raíces — datos del juego (original) */
const COLS = 9, ROWS = 25, CW = 3, CH = 2.6, CD = 3;
const STATS = {
  mus:{ n:'Músculo', e:'', c:'#ef5350' }, vis:{ n:'Vista', e:'', c:'#42a5f5' }, ani:{ n:'Ánimo', e:'', c:'#ec407a' },
  ing:{ n:'Ingenio', e:'', c:'#ab47bc' }, agi:{ n:'Agilidad', e:'', c:'#66bb6a' }, suer:{ n:'Suerte', e:'', c:'#ffca28' },
};
const SK = Object.keys(STATS);
const RES = {
  luz:{ n:'Luz de esporas', e:'', c:'#ffd54f' }, miel:{ n:'Miel', e:'', c:'#ffa726' }, savia:{ n:'Savia', e:'', c:'#4fc3f7' },
  tonico:{ n:'Tónicos', e:'', c:'#ef5350' }, elixir:{ n:'Elixir antiplaga', e:'', c:'#7e57c2' },
};
// Capas del subsuelo (cada una con su bonificación y su riesgo)
const LAYERS = [
  { n:'Tierra blanda', from:0, c:'#6d4c41', c2:'#5d4037', bonus:0, risk:0, cost:1 },
  { n:'Arcilla roja', from:5, c:'#a1543a', c2:'#8d4630', bonus:0, risk:.1, cost:1.6 },
  { n:'Piedra antigua', from:10, c:'#78909c', c2:'#607d8b', bonus:.05, risk:.2, cost:2.5 },
  { n:'Cuevas de cristal', from:15, c:'#5e35b1', c2:'#4527a0', bonus:.15, risk:.3, cost:4, glow:'#b388ff' },
  { n:'Corazón de magma', from:20, c:'#8e2a1a', c2:'#6d1f12', bonus:.25, risk:.45, cost:6, glow:'#ff7043' },
];
const layerOf = r => { let L = LAYERS[0]; for (const l of LAYERS) if (r >= l.from) L = l; return L; };

// Salas. stat = talento que acelera la sala; res = recurso que produce; pop = población para desbloquear
const ROOMS = {
  puerta:{ n:'Puerta del Tronco', e:'', d:'La entrada del clan. Mejórala para resistir incursiones.', fixed:1, col:'#8d6e63' },
  raiz:{ n:'Raíz ascensor', e:'', d:'Conecta pisos. Solo se puede construir encima o debajo de otra raíz.', cost:80, pop:0, w:1, col:'#795548' },
  generador:{ n:'Generador de esporas', e:'', res:'luz', stat:'mus', base:10, cyc:55, cap:2, cost:100, pop:0, col:'#fbc02d', d:'Produce la Luz que mantiene encendidas las salas.' },
  panal:{ n:'Panal de miel', e:'', res:'miel', stat:'agi', base:10, cyc:55, cap:2, cost:100, pop:0, col:'#ff9800', d:'Comida para el clan. Sin miel, los Brotes pierden salud.' },
  savia:{ n:'Pozo de savia', e:'', res:'savia', stat:'vis', base:10, cyc:55, cap:2, cost:100, pop:0, col:'#29b6f6', d:'Bebida fresca. Sin savia, baja la felicidad.' },
  nido:{ n:'Nido de hojas', e:'', stat:'ani', cap:2, cost:100, pop:0, col:'#8bc34a', d:'Vivienda (+6 de población por casilla). Dos Brotes felices aquí pueden plantar una semilla.' },
  almacen:{ n:'Almacén de raíces', e:'', cost:250, pop:12, col:'#a1887f', d:'Aumenta la capacidad de todos los recursos y del inventario.' },
  enfermeria:{ n:'Enfermería', e:'', res:'tonico', stat:'ing', base:1, cyc:120, cap:2, cost:350, pop:14, col:'#e57373', d:'Fabrica Tónicos que curan.' },
  destileria:{ n:'Destilería', e:'', res:'elixir', stat:'ing', base:1, cyc:150, cap:2, cost:400, pop:16, col:'#9575cd', d:'Fabrica Elixir que elimina plagas y protege a los exploradores.' },
  vigia:{ n:'Torre vigía', e:'', stat:'vis', cap:2, cost:500, pop:18, col:'#90a4ae', d:'Sus guardias refuerzan la Puerta y avisan antes de las incursiones.' },
  faro:{ n:'Faro de luciérnagas', e:'', stat:'ani', cyc:3000, cap:2, cost:700, pop:20, col:'#ffb300', d:'Atrae Brotes errantes al clan.' },
  taller:{ n:'Taller de herramientas', e:'', stat:'mus', cap:2, cost:900, pop:22, col:'#8d6e63', d:'Fabrica herramientas de combate con Fragmentos.' },
  rocodromo:{ n:'Rocódromo', e:'', train:'mus', stat:'mus', cap:2, cost:1200, pop:24, col:'#ef5350', d:'Entrena Músculo.' },
  mirador:{ n:'Mirador', e:'', train:'vis', stat:'vis', cap:2, cost:1200, pop:26, col:'#42a5f5', d:'Entrena Vista.' },
  costurero:{ n:'Costurero', e:'', stat:'ani', cap:2, cost:1300, pop:27, col:'#f06292', d:'Cose capas que mejoran los talentos.' },
  teatro:{ n:'Teatrito', e:'', train:'ani', stat:'ani', cap:2, cost:1300, pop:28, col:'#ec407a', d:'Entrena Ánimo.' },
  biblioteca:{ n:'Biblioteca de corteza', e:'', train:'ing', stat:'ing', cap:2, cost:1400, pop:30, col:'#ab47bc', d:'Entrena Ingenio.' },
  pista:{ n:'Pista de saltos', e:'', train:'agi', stat:'agi', cap:2, cost:1400, pop:32, col:'#66bb6a', d:'Entrena Agilidad.' },
  ludoteca:{ n:'Ludoteca', e:'', train:'suer', stat:'suer', cap:2, cost:1600, pop:35, col:'#ffca28', d:'Entrena Suerte.' },
  invernadero:{ n:'Invernadero lunar', e:'', res:'miel', stat:'agi', base:22, cyc:70, cap:2, cost:2500, pop:40, col:'#26a69a', d:'Produce mucha miel y sube la felicidad del clan.' },
  santuario:{ n:'Santuario del micelio', e:'', stat:'suer', cap:2, cost:5000, pop:50, col:'#7e57c2', d:'Une al clan: +1% a toda la producción por cada Brote nivel 10+.' },
};
const BUILDABLE = Object.keys(ROOMS).filter(k => !ROOMS[k].fixed);

// Enemigos (originales)
const FOES = {
  termita:{ n:'Termitas', e:'', hp:30, atk:1.5, c:'#d7ccc8' },
  polilla:{ n:'Polilla de la plaga', e:'', hp:45, atk:2.5, c:'#9e9d24' },
  moho:{ n:'Moho brillante', e:'', hp:70, atk:1.2, c:'#c0ca33', fire:1 },
  topo:{ n:'Topo excavador', e:'', hp:90, atk:3.5, c:'#5d4037' },
  escarabajo:{ n:'Escarabajo saqueador', e:'', hp:80, atk:2.6, c:'#37474f', raider:1 },
  avispa:{ n:'Avispa mercenaria', e:'', hp:60, atk:3.2, c:'#fbc02d', raider:1 },
  sombra:{ n:'Sombra del Eclipse', e:'', hp:260, atk:6, c:'#311b92', boss:1 },
};
const RIVAL_A = ['Escarabajos', 'Avispas', 'Grillos', 'Topos', 'Ciempiés', 'Cuervos'];
const RIVAL_B = ['de Hierro', 'Grises', 'del Eclipse', 'Rojos', 'de la Ciénaga', 'del Humo'];

// Herramientas (armas) y capas (atuendos). r: 0 común, 1 raro, 2 legendario
const TOOLS = [
  { k:'palo', n:'Palito afilado', r:0, dmg:1 }, { k:'honda', n:'Honda de semillas', r:0, dmg:2 }, { k:'espina', n:'Lanza de espina', r:0, dmg:3 },
  { k:'bellota', n:'Mazo de bellota', r:0, dmg:4 }, { k:'arco', n:'Arco de ramita', r:1, dmg:5 }, { k:'pinza', n:'Pinza de cangrejo', r:1, dmg:6 },
  { k:'luciernaga', n:'Bastón luciérnaga', r:1, dmg:7 }, { k:'aguijon', n:'Aguijón de reina', r:2, dmg:9 }, { k:'ambar', n:'Cetro de ámbar', r:2, dmg:11 },
  { k:'raiz', n:'Látigo de raíz viva', r:2, dmg:13 },
];
const CAPES = [
  { k:'hoja', n:'Capa de hoja', r:0, b:{ mus:1 } }, { k:'petalo', n:'Vestido de pétalo', r:0, b:{ ani:1 } }, { k:'corteza', n:'Peto de corteza', r:0, b:{ mus:1, agi:1 } },
  { k:'musgo', n:'Abrigo de musgo', r:0, b:{ vis:2 } }, { k:'seda', n:'Túnica de seda de araña', r:1, b:{ ing:3 } }, { k:'pluma', n:'Capa de pluma', r:1, b:{ agi:3 } },
  { k:'trebol', n:'Bufanda de trébol', r:1, b:{ suer:3 } }, { k:'escamas', n:'Armadura de escamas', r:1, b:{ mus:2, vis:2 } },
  { k:'aurora', n:'Manto de aurora', r:2, b:{ ani:4, ing:2 } }, { k:'reina', n:'Traje de la reina', r:2, b:{ mus:3, agi:3, suer:1 } }, { k:'cristal', n:'Armadura de cristal', r:2, b:{ mus:5, vis:2 } },
];
const TOOL = {}; TOOLS.forEach(t => TOOL[t.k] = t); const CAPE = {}; CAPES.forEach(c => CAPE[c.k] = c);
const RARITY = [{ n:'Común', c:'#90a4ae' }, { n:'Raro', c:'#42a5f5' }, { n:'Legendario', c:'#ffb300' }];

// Personalización
const HATS = [
  { k:'', n:'Solo su hoja' }, { k:'lana', n:'Gorro de lana' }, { k:'seta', n:'Sombrero de seta' }, { k:'flor', n:'Flor' }, { k:'casco', n:'Casco de bellota' },
  { k:'corona', n:'Corona de ramitas' }, { k:'copa', n:'Sombrero de copa' }, { k:'cuernos', n:'Cuernos de escarabajo' }, { k:'gafas', n:'Gafas de aviador' },
  { k:'orejas', n:'Orejitas de ratón' }, { k:'pirata', n:'Pañuelo pirata' }, { k:'estrella', n:'Antenas de estrella' },
];
const SKINS = ['#a5d6a7', '#81c784', '#c5e1a5', '#b2dfdb', '#ffe0b2', '#f8bbd0', '#d1c4e9', '#bcaaa4', '#fff59d', '#b3e5fc'];
const PALETTE = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#ec407a', '#00acc1', '#6d4c41', '#fafafa', '#212121', '#7cb342'];
const FACES = [{ k:'feliz', n:'Feliz' }, { k:'serio', n:'Serio' }, { k:'guino', n:'Guiño' }, { k:'sorpresa', n:'Sorpresa' }, { k:'dormilon', n:'Dormilón' }];
const ROLES = ['Brote', 'Líder', 'Guardiana', 'Exploradora', 'Cocinero', 'Sabia', 'Artesano', 'Bardo', 'Sanadora', 'Vigía', 'Jardinero', 'Inventora'];
const NAMES = ['Musgo', 'Chispa', 'Bellotín', 'Rocío', 'Trébol', 'Lumi', 'Pipa', 'Ramita', 'Nuez', 'Espora', 'Coral', 'Zarza', 'Brisa', 'Canela', 'Tilo', 'Malva', 'Junco', 'Ortiga', 'Lirio', 'Pino', 'Avena', 'Mora', 'Cardo', 'Salvia', 'Hiedra', 'Olmo', 'Clavel', 'Anís', 'Vera', 'Lino', 'Dalia', 'Romero'];
const SURN = ['de la Raíz', 'Hojaverde', 'Brillacueva', 'Pasofirme', 'Gotamiel', 'Ramalarga', 'Solsombra', 'Tierrahonda', 'Pétalo', 'Musgoso'];
// Emblema del clan
const EMB_SHAPES = [{ k:'escudo', n:'Escudo' }, { k:'circulo', n:'Círculo' }, { k:'hoja', n:'Hoja' }, { k:'estrella', n:'Estrella' }, { k:'hongo', n:'Hongo' }, { k:'diamante', n:'Diamante' }];
const EMB_ICONS = [];
// Brotes legendarios (únicos, solo en Bellotas sorpresa)
const LEGENDS = [
  { n:'Abuela Raíz', st:{ mus:6, vis:8, ani:9, ing:10, agi:5, suer:7 }, hat:'corona', role:'Sabia' },
  { n:'Capitán Espora', st:{ mus:10, vis:7, ani:6, ing:5, agi:8, suer:6 }, hat:'pirata', role:'Guardiana' },
  { n:'Luma Destello', st:{ mus:5, vis:9, ani:10, ing:7, agi:7, suer:9 }, hat:'estrella', role:'Bardo' },
  { n:'Doctor Musgo', st:{ mus:4, vis:6, ani:7, ing:10, agi:6, suer:5 }, hat:'gafas', role:'Sanadora' },
  { n:'Zarza la Veloz', st:{ mus:7, vis:8, ani:5, ing:6, agi:10, suer:8 }, hat:'cuernos', role:'Exploradora' },
];

// Expedición al Bosque Gigante: frases del diario
const EXP_LOG = {
  amber:['Encontró una gota de ámbar atrapada en la corteza', 'Cambió una canción por ámbar con un caracol', 'Halló un nido viejo con ámbar dentro'],
  frag:['Recogió fragmentos de concha brillante', 'Desarmó una trampa de cazador y guardó las piezas', 'Juntó astillas de cristal en un charco'],
  item:['¡Un objeto escondido bajo una hoja enorme!', 'Un grillo le regaló algo por ayudarle', 'Abrió un cofre de nuez olvidado'],
  fight:['Le salió al paso', 'Peleó contra', 'Lo emboscó'],
  calm:['Descansó bajo un diente de león', 'Siguió un camino de luciérnagas', 'Escuchó cantar a los grillos', 'Cruzó un puente de telaraña', 'Se mojó con el rocío de la mañana', 'Vio una luna enorme entre los helechos'],
};
const WILD = [{ n:'una araña de jardín', hp:25 }, { n:'un ciempiés gruñón', hp:35 }, { n:'una mantis aburrida', hp:50 }, { n:'un cuervo curioso', hp:70 }, { n:'un sapo gigante', hp:90 }];

// Misiones del mapa (lugares originales)
const PLACES = [
  { k:'charco', n:'El Charco de Plata', e:'', d:'Unas polillas de la plaga anidaron en el charco.', team:1, min:4, foe:['polilla', 3], lv:1, rw:{ amber:120, frag:10 } },
  { k:'colmena', n:'La Colmena Abandonada', e:'', d:'Recupera la jalea real antes que las avispas.', team:2, min:8, foe:['avispa', 3], lv:3, rw:{ amber:250, frag:20, item:0 } },
  { k:'tocon', n:'El Tocón Hueco', e:'', d:'Termitas gigantes roen la casa de un amigo.', team:2, min:10, foe:['termita', 6], lv:4, rw:{ amber:300, frag:25 } },
  { k:'buho', n:'La Torre del Búho', e:'', d:'El búho custodia un mapa antiguo.', team:3, min:15, foe:['topo', 3], lv:6, rw:{ amber:500, frag:40, item:1 } },
  { k:'cienaga', n:'La Ciénaga Susurrante', e:'', d:'Un clan rival acampa en la orilla.', team:3, min:20, foe:['escarabajo', 4], lv:8, rw:{ amber:700, frag:50, item:1 } },
  { k:'cristal', n:'La Gruta de los Cristales', e:'', d:'Los cristales cantan... y algo despierta.', team:3, min:25, foe:['moho', 5], lv:10, rw:{ amber:900, frag:80, item:1 } },
  { k:'eclipse', n:'El Claro del Eclipse', e:'', d:'La Sombra del Eclipse reúne a sus esbirros.', team:3, min:40, foe:['sombra', 1], lv:14, rw:{ amber:2000, frag:150, item:2 } },
  { k:'raizmadre', n:'La Raíz Madre', e:'', d:'El corazón del bosque necesita ayuda.', team:3, min:60, foe:['sombra', 2], lv:20, rw:{ amber:4000, frag:300, item:2 } },
];

// ===================== v4: iconos propios (sin emojis) y contenido nuevo =====================
Object.keys(STATS).forEach(k => STATS[k].e = 'st_' + k);
Object.keys(RES).forEach(k => RES[k].e = k);
Object.keys(ROOMS).forEach(k => ROOMS[k].e = 'r_' + k);
Object.keys(FOES).forEach(k => FOES[k].e = 'f_' + k);
LAYERS.forEach((L, i) => L.ic = 'layer');
EMB_ICONS.length = 0; EMB_ICONS.push('em_hongo', 'em_hoja', 'em_luna', 'em_estrella', 'em_llama', 'em_gota', 'em_abeja', 'em_buho', 'em_mariquita', 'em_girasol', 'em_espadas', 'em_escudo', 'em_corona', 'em_tarro', 'em_orbe', 'em_arcoiris');
const EMOJI_TO_EMB = { '\u{1f344}':'em_hongo', '\u{1f33f}':'em_hoja', '\u{1f319}':'em_luna', '\u{2b50}':'em_estrella', '\u{1f525}':'em_llama', '\u{1f4a7}':'em_gota', '\u{1f41d}':'em_abeja', '\u{1f989}':'em_buho', '\u{1f41e}':'em_mariquita', '\u{1f33b}':'em_girasol', '\u{2694}\u{fe0f}':'em_espadas', '\u{1f6e1}\u{fe0f}':'em_escudo', '\u{1f451}':'em_corona', '\u{1f36f}':'em_tarro', '\u{1f52e}':'em_orbe', '\u{1f308}':'em_arcoiris' };
const PLACE_IC = { charco:'savia', colmena:'f_avispa', tocon:'r_almacen', buho:'em_buho', cienaga:'f_escarabajo', cristal:'crystal', eclipse:'f_sombra', raizmadre:'explore' };
PLACES.forEach(P => P.e = PLACE_IC[P.k] || 'quests');
FOES.guardian = { n:'Guardián de la capa', e:'f_guardian', hp:320, atk:5, c:'#4e342e', boss:1 };
const GUARDIANS = ['', 'Golem de Arcilla', 'Coloso de Piedra', 'Sierpe de Cristal', 'Señor del Magma'];

// más herramientas y capas (las antiguas se conservan)
TOOLS.push(
  { k:'cuchara', n:'Cuchara de combate', r:0, dmg:2 }, { k:'tirachinas', n:'Tirachinas de horquilla', r:0, dmg:3 }, { k:'alfiler', n:'Florete de alfiler', r:1, dmg:6 },
  { k:'cuerno', n:'Cuerno de escarabajo', r:1, dmg:7 }, { k:'hacha', n:'Hacha de pedernal', r:1, dmg:8 }, { k:'tridente', n:'Tridente de espinas', r:2, dmg:12 },
  { k:'baston_cristal', n:'Bastón de cristal cantor', r:2, dmg:14 }, { k:'magma', n:'Maza de magma', r:2, dmg:16 });
CAPES.push(
  { k:'trapo', n:'Delantal remendado', r:0, b:{ ing:1, agi:1 } }, { k:'bellota_c', n:'Casco-capa de bellota', r:0, b:{ mus:2 } }, { k:'nube', n:'Poncho de algodón', r:0, b:{ ani:2 } },
  { k:'explorador', n:'Chaleco de explorador', r:1, b:{ vis:2, suer:2 } }, { k:'guardia', n:'Uniforme de guardia', r:1, b:{ mus:3, vis:1 } }, { k:'sabio', n:'Toga del sabio', r:1, b:{ ing:4 } },
  { k:'bardo', n:'Capa del bardo', r:1, b:{ ani:3, suer:1 } }, { k:'luciernaga_c', n:'Manto de luciérnagas', r:2, b:{ vis:4, ani:3 } }, { k:'magma_c', n:'Coraza de obsidiana', r:2, b:{ mus:6, agi:1 } });
TOOLS.forEach(t => TOOL[t.k] = t); CAPES.forEach(c => CAPE[c.k] = c);

// Consumibles: se usan sobre una sala, un Brote o el clan
const CONS = {
  barril:{ n:'Barril de miel', ic:'barrel', col:'#ffa726', d:'+150 de Miel', on:'clan' },
  linterna:{ n:'Linterna de reserva', ic:'lantern', col:'#ffd54f', d:'+150 de Luz', on:'clan' },
  cantimplora:{ n:'Cantimplora de savia', ic:'barrel', col:'#4fc3f7', d:'+150 de Savia', on:'clan' },
  abono:{ n:'Abono de hojas', ic:'sack', col:'#8bc34a', d:'Termina al instante la producción de una sala, sin riesgo', on:'room' },
  silbato:{ n:'Silbato de alarma', ic:'whistle', col:'#ffca28', d:'Envía 4 defensores a la sala atacada', on:'clan' },
  te:{ n:'Té de valentía', ic:'cup', col:'#a1887f', d:'Cura por completo a un Brote y le sube la felicidad', on:'brote' },
  libro:{ n:'Libro de talentos', ic:'book', col:'#ab47bc', d:'+1 al talento más bajo de un Brote (máx. 10)', on:'brote' },
  mapa:{ n:'Mapa del tesoro', ic:'quests', d:'El próximo explorador encuentra el doble de ámbar', on:'clan' },
  cebo:{ n:'Cebo de luciérnaga', ic:'lantern', col:'#fff176', d:'Atrae a un Brote nuevo al instante (si hay sitio)', on:'clan' },
  semilla:{ n:'Semilla dorada', ic:'seed', d:'Brota al instante un brotecito en un Nido', on:'clan' },
  bomba:{ n:'Bomba de esporas', ic:'bomb', col:'#7e57c2', d:'Daña mucho a todos los enemigos de una sala', on:'room' },
  reparador:{ n:'Kit de carpintero', ic:'hammer2', col:'#90a4ae', d:'Repara la Puerta durante una incursión', on:'clan' },
  festin:{ n:'Festín del clan', ic:'feast', col:'#ef5350', d:'+25 de felicidad a todos los Brotes', on:'clan' },
  cristal:{ n:'Cristal de enfoque', ic:'crystal', col:'#b388ff', d:'Las salas producen un 50% más rápido durante 10 min', on:'clan' },
  anillo:{ n:'Anillo de la suerte', ic:'ring', col:'#66bb6a', d:'La próxima bellota trae un objeto legendario seguro', on:'clan' },
  sombrerera:{ n:'Sombrerera sorpresa', ic:'hatbox', col:'#ec407a', d:'Desbloquea un gorro exclusivo para el clan', on:'clan' },
  estandarte:{ n:'Estandarte del clan', ic:'banner', col:'#7e57c2', d:'+50% de experiencia de clan durante 30 min', on:'clan' },
  red:{ n:'Red de telaraña', ic:'web', d:'Trampa de puerta: los invasores pegan un 25% menos (sube de nivel)', on:'trap' },
  pinchos:{ n:'Pinchos de espina', ic:'spikes', col:'#bcaaa4', d:'Trampa de puerta: daña a los invasores que la golpean (sube de nivel)', on:'trap' },
};
// Tienda base: siempre disponible, nunca se quita (lo esencial)
const SHOP_BASE = [
  { k:'c:tonico', n:'Tónico', ic:'tonico', price:60, give:{ res:'tonico', n:1 } }, { k:'c:elixir', n:'Elixir antiplaga', ic:'elixir', price:120, give:{ res:'elixir', n:1 } },
  { k:'c:frag', n:'Saco de 20 fragmentos', ic:'frag', price:150, give:{ frag:20 } }, { k:'barril', price:180 }, { k:'linterna', price:180 }, { k:'cantimplora', price:180 },
  { k:'abono', price:90 }, { k:'silbato', price:150 }, { k:'reparador', price:200 }, { k:'te', price:110 },
  { k:'g:palo', price:80 }, { k:'g:hoja', price:80 }, { k:'pinchos', price:600, trap:1 }, { k:'red', price:600, trap:1 },
];
// Puesto rotativo: cosas únicas y útiles, cambia cada día a las 6:00
const SHOP_POOL = [
  { k:'libro', price:450 }, { k:'mapa', price:300 }, { k:'cebo', price:500 }, { k:'semilla', price:650 }, { k:'bomba', price:280 }, { k:'festin', price:350 },
  { k:'cristal', price:520 }, { k:'anillo', price:900 }, { k:'sombrerera', price:400 }, { k:'estandarte', price:380 },
  ...['alfiler', 'cuerno', 'hacha', 'arco', 'pinza', 'luciernaga'].map(k => ({ k:'g:' + k, price:700 })), ...['tridente', 'baston_cristal', 'magma', 'aguijon', 'ambar', 'raiz'].map(k => ({ k:'g:' + k, price:2400 })),
  ...['explorador', 'guardia', 'sabio', 'bardo', 'seda', 'pluma', 'trebol', 'escamas'].map(k => ({ k:'g:' + k, price:750 })), ...['luciernaga_c', 'magma_c', 'aurora', 'reina', 'cristal'].map(k => ({ k:'g:' + k, price:2600 })),
];
const EXTRA_HATS = [{ k:'hongo2', n:'Gorro de hongo azul' }, { k:'pluma', n:'Pluma de arrendajo' }, { k:'campana', n:'Campanilla' }, { k:'hojas', n:'Corona de hojas' }];
// Eventos diarios: dos horas al azar cada día (iguales para todo el día)
const DAY_EVENTS = {
  lluvia:{ n:'Lluvia de esporas', ic:'rain', d:'Generadores +50% de velocidad', res:'luz' },
  enjambre:{ n:'Enjambre feliz', ic:'r_panal', d:'Panales e Invernaderos +50% de velocidad', res:'miel' },
  manantial:{ n:'Manantial dorado', ic:'savia', d:'Pozos de savia +50% de velocidad', res:'savia' },
  festival:{ n:'Festival de luciérnagas', ic:'r_faro', d:'Faro ×3 de rápido y +15 de felicidad', faro:1 },
  marea:{ n:'Marea de ámbar', ic:'ambar', d:'+50% de ámbar al recoger', amber:1 },
  mercado:{ n:'Gran mercado', ic:'shop', d:'Puesto rotativo con un 30% de descuento', sale:1 },
  cacería:{ n:'Noche de cacería', ic:'sword', d:'Los enemigos dan el doble de ámbar y botín', hunt:1 },
  expedicion:{ n:'Bosque generoso', ic:'explore', d:'Los exploradores encuentran el doble', exp:1 },
};
// Contratos de las facciones del Bosque
const FACTIONS = {
  grillos:{ n:'Grillos cantores', ic:'face_music', perk:'Faro y semillas +4% por nivel' },
  caracoles:{ n:'Caracoles mercaderes', ic:'shop', perk:'Precios de tienda −3% por nivel' },
  luciernagas:{ n:'Luciérnagas guardianas', ic:'r_faro', perk:'Producción de Luz +4% por nivel' },
};
// Personalidades (cambian el comportamiento)
const PERSONAS = {
  valiente:{ n:'Valiente', d:'+25% de daño en combate' }, trabajador:{ n:'Trabajador', d:'+10% de velocidad en su sala' },
  alegre:{ n:'Alegre', d:'Sube la felicidad de sus compañeros de sala' }, curioso:{ n:'Curioso', d:'+30% de botín explorando' },
  dormilon:{ n:'Dormilón', d:'−10% de velocidad, pero siempre está contento' }, gloton:{ n:'Glotón', d:'Come el doble, pero tiene +30% de salud' },
  miedoso:{ n:'Miedoso', d:'−20% de daño, pero esquiva más' }, lider:{ n:'Líder nato', d:'+5% de velocidad a toda su sala' },
};
// Árbol de habilidades del clan (1 punto por nivel de clan)
const SKILLS = {
  prod:{ n:'Cosecha', ic:'r_panal', d:'+3% de producción por punto' }, alm:{ n:'Despensa', ic:'r_almacen', d:'+6% de capacidad por punto' },
  def:{ n:'Coraje', ic:'shield', d:'+6% de daño de los Brotes por punto' }, exp:{ n:'Rastreo', ic:'explore', d:'+8% de botín explorando por punto' },
  crec:{ n:'Raíces', ic:'seed', d:'+5% de velocidad de semillas y Faro por punto' }, com:{ n:'Regateo', ic:'shop', d:'−3% de precios en tiendas por punto' },
};
// Capítulos de la historia del clan
const CHAPTERS = [
  { n:'Capítulo 1 · Bajo el hongo', t:'Funda tu clan y consigue 10 Brotes', f:() => pop() >= 10, rw:300 },
  { n:'Capítulo 2 · La arcilla roja', t:'Excava hasta la Arcilla roja y vence a su guardián', f:() => (S.stats.guard1 || 0) >= 1, rw:800 },
  { n:'Capítulo 3 · Un clan que crece', t:'Llega a 30 Brotes y gana 3 incursiones', f:() => pop() >= 30 && (S.stats.raidsWon || 0) >= 3, rw:1500 },
  { n:'Capítulo 4 · Piedra antigua', t:'Vence al Coloso de Piedra', f:() => (S.stats.guard2 || 0) >= 1, rw:2500 },
  { n:'Capítulo 5 · Amigos del Bosque', t:'Sube una facción a nivel 3', f:() => Object.values(S.rep || {}).some(v => repLv(v) >= 3), rw:3500 },
  { n:'Capítulo 6 · Cuevas de cristal', t:'Vence a la Sierpe de Cristal', f:() => (S.stats.guard3 || 0) >= 1, rw:5000 },
  { n:'Capítulo 7 · Leyendas', t:'Reúne 3 Brotes legendarios y 80 de población', f:() => S.brotes.filter(b => b.leg).length >= 3 && pop() >= 80, rw:8000 },
  { n:'Capítulo 8 · El corazón de magma', t:'Vence al Señor del Magma', f:() => (S.stats.guard4 || 0) >= 1, rw:15000 },
];
const repLv = v => Math.floor(Math.sqrt((v || 0) / 50));

// ===================== v5: las 99 ideas ganadoras del torneo =====================
Object.assign(FOES, {
  arana:{ n:'Araña tejedora', e:'f_arana', hp:55, atk:2.8, c:'#424242' }, ciempies:{ n:'Ciempiés gruñón', e:'f_ciempies', hp:75, atk:2.4, c:'#e65100' },
  cuervo:{ n:'Cuervo ladrón', e:'f_cuervo', hp:70, atk:3.4, c:'#263238', raider:1 }, babosa:{ n:'Babosa ácida', e:'f_babosa', hp:95, atk:1.8, c:'#8bc34a' },
  hormiga:{ n:'Hormiga soldado', e:'f_hormiga', hp:65, atk:3.6, c:'#c62828', raider:1 }, mantis:{ n:'Mantis acechadora', e:'f_mantis', hp:85, atk:4.2, c:'#7cb342' },
});
// plagas que aparecen según la capa
const LAYER_PESTS = [['termita', 'polilla', 'arana'], ['termita', 'babosa', 'ciempies'], ['topo', 'arana', 'moho'], ['moho', 'mantis', 'ciempies'], ['moho', 'mantis', 'babosa']];
HATS.push({ k:'vikingo', n:'Casco de cuerno' }, { k:'chef', n:'Gorro de cocinero' }, { k:'mago', n:'Sombrero de mago' }, { k:'bufanda', n:'Bufanda tejida' }, { k:'diadema', n:'Diadema de pétalos' }, { k:'girasolh', n:'Girasol' });
LEGENDS.push(
  { n:'Tía Bellota', st:{ mus:8, vis:6, ani:8, ing:6, agi:6, suer:10 }, hat:'chef', role:'Cocinero' },
  { n:'Ortiga Puñoférreo', st:{ mus:10, vis:9, ani:4, ing:5, agi:9, suer:5 }, hat:'vikingo', role:'Guardiana' },
  { n:'Maese Hongolargo', st:{ mus:5, vis:7, ani:8, ing:10, agi:5, suer:8 }, hat:'mago', role:'Inventora' },
  { n:'Lirio Pasoligero', st:{ mus:6, vis:10, ani:7, ing:6, agi:10, suer:7 }, hat:'diadema', role:'Exploradora' });
PLACES.push(
  { k:'pantano', n:'El Pantano Brumoso', e:'f_babosa', d:'Babosas ácidas cubren el camino de los caracoles.', team:3, min:45, foe:['babosa', 5], lv:22, rw:{ amber:5000, frag:320, item:2 } },
  { k:'ruinas', n:'Las Ruinas del Escarabajo', e:'museum', d:'Un templo olvidado lleno de trampas y tesoros.', team:3, min:60, foe:['mantis', 4], lv:26, rw:{ amber:7000, frag:420, item:2 } },
  { k:'nidocuervos', n:'El Nido de Cuervos', e:'f_cuervo', d:'Los cuervos ladrones guardan su botín en lo alto.', team:3, min:75, foe:['cuervo', 6], lv:30, rw:{ amber:9000, frag:520, item:2 } },
  { k:'jardin', n:'El Jardín de Cristal', e:'crystal', d:'El final del Bosque Gigante: la Sombra nace aquí.', team:3, min:90, foe:['sombra', 3], lv:36, rw:{ amber:14000, frag:800, item:2 } });
const ASALTO = { k:'asalto', n:'Asalto al campamento rival', e:'em_espadas', d:'Tras 3 victorias seguidas puedes devolver el golpe.', team:3, min:20, foe:['escarabajo', 5], lv:8, rw:{ amber:1800, frag:120, item:1 } };
Object.assign(ROOMS, {
  forja:{ n:'Forja de cristal', e:'r_forja', stat:'ing', cap:2, cost:6000, pop:45, minRow:15, col:'#7e57c2', d:'Solo en las Cuevas de cristal o más abajo. Taller y Costurero fabrican el doble de rápido y con más rarezas.' },
  termas:{ n:'Termas de magma', e:'r_termas', stat:'ani', cap:3, cost:8000, pop:55, minRow:20, col:'#ff7043', d:'Solo en el Corazón de magma. Curan a quien descansa aquí y suben la felicidad de todo el clan.' },
});
BUILDABLE.push('forja', 'termas');
Object.assign(DAY_EVENTS, {
  luna:{ n:'Luna llena', ic:'moonfull', d:'Las semillas brotan el doble de rápido', seed:1 },
  eclipse:{ n:'Eclipse', ic:'eclipse', d:'Más plagas, pero dan el triple de ámbar', hunt:1, eclipse:1 },
  brisa:{ n:'Brisa fresca', ic:'wind', d:'Todos los Brotes están más felices', breeze:1 },
  eco:{ n:'Eco del cristal', ic:'crystal', d:'La fabricación va el doble de rápido', craft:1 },
  sabio:{ n:'Visita del sabio', ic:'em_buho', d:'Los Brotes ganan el doble de experiencia', xp:1 },
  goteras:{ n:'Goteras en la arcilla', ic:'leak', d:'Los Pozos de savia rinden +40%, pero la Arcilla roja está incómoda', res:'savia', leak:1 },
});
Object.assign(CONS, {
  iman:{ n:'Imán de ámbar', ic:'magnet', d:'+50% de ámbar al recoger durante 15 min', on:'clan' },
  raciones:{ n:'Raciones de viaje', ic:'sack', col:'#ffcc80', d:'El próximo explorador sale con +60 de salud extra', on:'clan' },
  brujula:{ n:'Brújula de vuelta', ic:'auto', d:'Todos los exploradores vuelven a casa al instante', on:'clan' },
  escudo:{ n:'Escudo de corteza', ic:'shield2', d:'La Puerta resiste un 50% más en la próxima incursión', on:'clan' },
  semluz:{ n:'Semillas de luz', ic:'luz', d:'Todos los Generadores terminan su producción al instante', on:'clan' },
});
SHOP_BASE.push({ k:'raciones', price:120 }, { k:'escudo', price:350 });
SHOP_POOL.push({ k:'iman', price:420 }, { k:'brujula', price:260 }, { k:'semluz', price:380 }, ...['cuchara', 'tirachinas', 'trapo', 'bellota_c', 'nube'].map(k => ({ k:'g:' + k, price:260 })));
// zonas del Bosque (riesgo y recompensa)
const EXP_ZONES = [
  { k:'cerca', n:'Bosque cercano', ic:'explore', danger:1, loot:1, item:1, lv:1, d:'Seguro y tranquilo' },
  { k:'pantano', n:'Pantano Brumoso', ic:'f_babosa', danger:1.5, loot:1.6, item:1.3, lv:3, d:'Más fragmentos, más peligro' },
  { k:'ruinas', n:'Ruinas antiguas', ic:'museum', danger:2.1, loot:2.3, item:2, lv:6, d:'Objetos raros, muy peligroso' },
];
// coleccionables del Bosque: 24 en 4 sets de 6
const COLS4 = ['#e53935', '#42a5f5', '#ffca28', '#ab47bc'], SETS = ['Primavera', 'Lluvia', 'Sol', 'Noche'];
const ALBUM = [];
['col_hoja', 'col_pluma', 'col_concha', 'col_piedra', 'col_cristal', 'col_flor'].forEach((ic, j) => SETS.forEach((st, i) => ALBUM.push({ k:ic + '_' + i, ic, col:COLS4[i], set:i, n:['Hoja', 'Pluma', 'Concha', 'Piedra', 'Cristal', 'Flor'][j] + ' de ' + st })));
// decisiones durante la exploración (el jugador elige; si no responde en 10 min, se elige la opción segura)
const EXP_CHOICES = [
  { q:'Un caracol perdió su casa en el barro.', a:['Ayudarlo', 'friend'], b:['Seguir el camino', 'safe'] },
  { q:'Una cueva oscura brilla por dentro.', a:['Entrar', 'risk'], b:['Rodearla', 'safe'] },
  { q:'Un cuervo ofrece cambiar un objeto por ámbar.', a:['Aceptar el trato', 'trade'], b:['No fiarse', 'safe'] },
  { q:'Un puente de telaraña cruza el barranco.', a:['Cruzarlo', 'risk'], b:['Buscar otro paso', 'slow'] },
  { q:'Hay una colmena salvaje a la vista.', a:['Coger miel', 'honey'], b:['Dejarla en paz', 'safe'] },
  { q:'Un grillo canta perdido en la hierba.', a:['Acompañarlo', 'pet'], b:['Despedirse', 'safe'] },
];
const CLAN_TITLES = ['Campamento', 'Aldea', 'Pueblo', 'Villa', 'Ciudad', 'Gran Ciudad', 'Reino', 'Imperio del Micelio'];
const FRAMES = [{ k:'', n:'Sin marco' }, { k:'bronce', n:'Marco de bronce', c:'#cd7f32', ch:2 }, { k:'plata', n:'Marco de plata', c:'#cfd8dc', ch:4 }, { k:'oro', n:'Marco de oro', c:'#ffd54f', ch:6 }];
const MEDALS = { guardian:{ n:'Guardián', d:'20 enemigos vencidos', ic:'shield' }, trotamundos:{ n:'Trotamundos', d:'600 min explorando', ic:'explore' }, artesano:{ n:'Artesano', d:'5 objetos fabricados', ic:'hammer2' }, veterano:{ n:'Veterano', d:'Nivel 20', ic:'star' }, amigo:{ n:'Buen amigo', d:'Un mejor amigo', ic:'friends' } };
