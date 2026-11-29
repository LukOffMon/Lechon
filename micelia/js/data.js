'use strict';
/* Micelia: el Clan de las Raíces — datos del juego (original) */
const COLS = 9, ROWS = 25, CW = 3, CH = 2.6, CD = 3;
const STATS = {
  mus:{ n:'Músculo', e:'💪', c:'#ef5350' }, vis:{ n:'Vista', e:'👁️', c:'#42a5f5' }, ani:{ n:'Ánimo', e:'🎶', c:'#ec407a' },
  ing:{ n:'Ingenio', e:'🧠', c:'#ab47bc' }, agi:{ n:'Agilidad', e:'🍃', c:'#66bb6a' }, suer:{ n:'Suerte', e:'🍀', c:'#ffca28' },
};
const SK = Object.keys(STATS);
const RES = {
  luz:{ n:'Luz de esporas', e:'⚡', c:'#ffd54f' }, miel:{ n:'Miel', e:'🍯', c:'#ffa726' }, savia:{ n:'Savia', e:'💧', c:'#4fc3f7' },
  tonico:{ n:'Tónicos', e:'🧃', c:'#ef5350' }, elixir:{ n:'Elixir antiplaga', e:'🧪', c:'#7e57c2' },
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
  puerta:{ n:'Puerta del Tronco', e:'🚪', d:'La entrada del clan. Mejórala para resistir incursiones.', fixed:1, col:'#8d6e63' },
  raiz:{ n:'Raíz ascensor', e:'🪜', d:'Conecta pisos. Solo se puede construir encima o debajo de otra raíz.', cost:80, pop:0, w:1, col:'#795548' },
  generador:{ n:'Generador de esporas', e:'⚡', res:'luz', stat:'mus', base:10, cyc:55, cap:2, cost:100, pop:0, col:'#fbc02d', d:'Produce la Luz que mantiene encendidas las salas.' },
  panal:{ n:'Panal de miel', e:'🍯', res:'miel', stat:'agi', base:10, cyc:55, cap:2, cost:100, pop:0, col:'#ff9800', d:'Comida para el clan. Sin miel, los Brotes pierden salud.' },
  savia:{ n:'Pozo de savia', e:'💧', res:'savia', stat:'vis', base:10, cyc:55, cap:2, cost:100, pop:0, col:'#29b6f6', d:'Bebida fresca. Sin savia, baja la felicidad.' },
  nido:{ n:'Nido de hojas', e:'🛏️', stat:'ani', cap:2, cost:100, pop:0, col:'#8bc34a', d:'Vivienda (+6 de población por casilla). Dos Brotes felices aquí pueden plantar una semilla.' },
  almacen:{ n:'Almacén de raíces', e:'📦', cost:250, pop:12, col:'#a1887f', d:'Aumenta la capacidad de todos los recursos y del inventario.' },
  enfermeria:{ n:'Enfermería', e:'🧃', res:'tonico', stat:'ing', base:1, cyc:120, cap:2, cost:350, pop:14, col:'#e57373', d:'Fabrica Tónicos que curan.' },
  destileria:{ n:'Destilería', e:'🧪', res:'elixir', stat:'ing', base:1, cyc:150, cap:2, cost:400, pop:16, col:'#9575cd', d:'Fabrica Elixir que elimina plagas y protege a los exploradores.' },
  vigia:{ n:'Torre vigía', e:'🛡️', stat:'vis', cap:2, cost:500, pop:18, col:'#90a4ae', d:'Sus guardias refuerzan la Puerta y avisan antes de las incursiones.' },
  faro:{ n:'Faro de luciérnagas', e:'🏮', stat:'ani', cyc:3000, cap:2, cost:700, pop:20, col:'#ffb300', d:'Atrae Brotes errantes al clan.' },
  taller:{ n:'Taller de herramientas', e:'🔨', stat:'mus', cap:2, cost:900, pop:22, col:'#8d6e63', d:'Fabrica herramientas de combate con Fragmentos.' },
  rocodromo:{ n:'Rocódromo', e:'🧗', train:'mus', stat:'mus', cap:2, cost:1200, pop:24, col:'#ef5350', d:'Entrena Músculo.' },
  mirador:{ n:'Mirador', e:'🔭', train:'vis', stat:'vis', cap:2, cost:1200, pop:26, col:'#42a5f5', d:'Entrena Vista.' },
  costurero:{ n:'Costurero', e:'🧵', stat:'ani', cap:2, cost:1300, pop:27, col:'#f06292', d:'Cose capas que mejoran los talentos.' },
  teatro:{ n:'Teatrito', e:'🎭', train:'ani', stat:'ani', cap:2, cost:1300, pop:28, col:'#ec407a', d:'Entrena Ánimo.' },
  biblioteca:{ n:'Biblioteca de corteza', e:'📚', train:'ing', stat:'ing', cap:2, cost:1400, pop:30, col:'#ab47bc', d:'Entrena Ingenio.' },
  pista:{ n:'Pista de saltos', e:'🏃', train:'agi', stat:'agi', cap:2, cost:1400, pop:32, col:'#66bb6a', d:'Entrena Agilidad.' },
  ludoteca:{ n:'Ludoteca', e:'🎲', train:'suer', stat:'suer', cap:2, cost:1600, pop:35, col:'#ffca28', d:'Entrena Suerte.' },
  invernadero:{ n:'Invernadero lunar', e:'🌙', res:'miel', stat:'agi', base:22, cyc:70, cap:2, cost:2500, pop:40, col:'#26a69a', d:'Produce mucha miel y sube la felicidad del clan.' },
  santuario:{ n:'Santuario del micelio', e:'🍄', stat:'suer', cap:2, cost:5000, pop:50, col:'#7e57c2', d:'Une al clan: +1% a toda la producción por cada Brote nivel 10+.' },
};
const BUILDABLE = Object.keys(ROOMS).filter(k => !ROOMS[k].fixed);

// Enemigos (originales)
const FOES = {
  termita:{ n:'Termitas', e:'🐜', hp:30, atk:1.5, c:'#d7ccc8' },
  polilla:{ n:'Polilla de la plaga', e:'🦋', hp:45, atk:2.5, c:'#9e9d24' },
  moho:{ n:'Moho brillante', e:'🦠', hp:70, atk:1.2, c:'#c0ca33', fire:1 },
  topo:{ n:'Topo excavador', e:'🦔', hp:90, atk:3.5, c:'#5d4037' },
  escarabajo:{ n:'Escarabajo saqueador', e:'🪲', hp:80, atk:2.6, c:'#37474f', raider:1 },
  avispa:{ n:'Avispa mercenaria', e:'🐝', hp:60, atk:3.2, c:'#fbc02d', raider:1 },
  sombra:{ n:'Sombra del Eclipse', e:'👤', hp:260, atk:6, c:'#311b92', boss:1 },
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
const EMB_ICONS = ['🍄', '🌿', '🌙', '⭐', '🔥', '💧', '🐝', '🦉', '🐞', '🌻', '⚔️', '🛡️', '👑', '🍯', '🔮', '🌈'];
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
  { k:'charco', n:'El Charco de Plata', e:'🫧', d:'Unas polillas de la plaga anidaron en el charco.', team:1, min:4, foe:['polilla', 3], lv:1, rw:{ amber:120, frag:10 } },
  { k:'colmena', n:'La Colmena Abandonada', e:'🐝', d:'Recupera la jalea real antes que las avispas.', team:2, min:8, foe:['avispa', 3], lv:3, rw:{ amber:250, frag:20, item:0 } },
  { k:'tocon', n:'El Tocón Hueco', e:'🪵', d:'Termitas gigantes roen la casa de un amigo.', team:2, min:10, foe:['termita', 6], lv:4, rw:{ amber:300, frag:25 } },
  { k:'buho', n:'La Torre del Búho', e:'🦉', d:'El búho custodia un mapa antiguo.', team:3, min:15, foe:['topo', 3], lv:6, rw:{ amber:500, frag:40, item:1 } },
  { k:'cienaga', n:'La Ciénaga Susurrante', e:'🐸', d:'Un clan rival acampa en la orilla.', team:3, min:20, foe:['escarabajo', 4], lv:8, rw:{ amber:700, frag:50, item:1 } },
  { k:'cristal', n:'La Gruta de los Cristales', e:'💎', d:'Los cristales cantan... y algo despierta.', team:3, min:25, foe:['moho', 5], lv:10, rw:{ amber:900, frag:80, item:1 } },
  { k:'eclipse', n:'El Claro del Eclipse', e:'🌑', d:'La Sombra del Eclipse reúne a sus esbirros.', team:3, min:40, foe:['sombra', 1], lv:14, rw:{ amber:2000, frag:150, item:2 } },
  { k:'raizmadre', n:'La Raíz Madre', e:'🌳', d:'El corazón del bosque necesita ayuda.', team:3, min:60, foe:['sombra', 2], lv:20, rw:{ amber:4000, frag:300, item:2 } },
];
