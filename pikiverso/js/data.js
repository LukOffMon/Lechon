'use strict';
/* Pikiverso Tycoon — datos del juego (mundos, especies, decoración, NPCs, cosméticos) */

// especie: [clave, nombre, emoji, tipoDeVoz, tono]
const WORLDS = [
  { k:'selva', n:'Selva Esmeralda', e:'🌴', d:'Lianas, cascadas y monos traviesos bajo la lluvia tibia.',
    g1:'#5cb85c', g2:'#51a951', path:'#e2c28f', plot:'#7a9a3c', water:'#3fc1e8', fence:'#8d5a3b',
    sky:['#0f5132','#7ad17a'], wx:'rain', root:220, mode:[0,2,4,7,9], tempo:108,
    sp:[['rana','Rana Saltarina','🐸','chirp',900],['loro','Loro Parlanchín','🦜','chirp',1300],['mono','Mono Bananero','🐒','squeak',700],['perezoso','Perezoso Zen','🦥','honk',220],
        ['boa','Boa Bailarina','🐍','hiss',0],['tigre','Tigre Rayitas','🐅','growl',140],['gorila','Gorila Gruñón','🦍','growl',100],['jaguar','Jaguar Estelar','🐆','roar',170]],
    stl:[['🍌','Bananas'],['🥥','Cocos'],['🧃','Jugos'],['📸','Fotos'],['🧸','Peluches'],['🍦','Helados']] },
  { k:'polo', n:'Polo Glaseado', e:'❄️', d:'Auroras, iglús y pingüinos que patinan sin parar.',
    g1:'#dcebf5', g2:'#cfe3f0', path:'#9fb7c8', plot:'#bfe0f2', water:'#5aa9e6', fence:'#6d8fa6',
    sky:['#1b3a5c','#a8d8f0'], wx:'snow', root:247, mode:[0,3,5,7,10], tempo:96,
    sp:[['pinguino','Pingüino Patinador','🐧','chirp',1100],['foca','Foca Aplaudidora','🦭','honk',400],['liebre','Liebre Ártica','🐇','squeak',1500],['cisne','Cisne de Hielo','🦢','honk',600],
        ['reno','Reno Brillante','🦌','honk',300],['lobo','Lobo Aurora','🐺','howl',350],['mamut','Mamut Peludito','🦣','trumpet',150],['ballena','Ballena Cantora','🐋','howl',200]],
    stl:[['☕','Chocolate'],['🍪','Galletas'],['🧣','Bufandas'],['📸','Fotos'],['🧸','Peluches'],['🍲','Sopa']] },
  { k:'sabana', n:'Sabana Dorada', e:'🦁', d:'Atardeceres naranjas, acacias y rugidos lejanos.',
    g1:'#dcc46e', g2:'#cfb660', path:'#c79a5b', plot:'#b98d4a', water:'#4cb3d4', fence:'#7a5230',
    sky:['#7a3b10','#f6c56b'], wx:'dust', root:196, mode:[0,2,4,5,7,9,11], tempo:118,
    sp:[['jabali','Jabalí Risueño','🐗','growl',300],['cebra','Cebra Rayada','🦓','honk',500],['flamenco','Flamenco Bailarín','🦩','honk',800],['jirafa','Jirafa Altísima','🦒','squeak',600],
        ['hipo','Hipo Burbujas','🦛','honk',120],['rino','Rino Tanque','🦏','growl',110],['leon','León Melenudo','🦁','roar',120],['elefante','Elefante Memorioso','🐘','trumpet',300]],
    stl:[['🍉','Sandía'],['🥤','Refrescos'],['🧢','Gorras'],['📸','Fotos'],['🧸','Peluches'],['🍿','Palomitas']] },
  { k:'arrecife', n:'Arrecife Burbuja', e:'🐠', d:'Arena tibia, corales de colores y burbujas mágicas.',
    g1:'#f2e2b6', g2:'#ead7a3', path:'#d9c08a', plot:'#3fa7d6', water:'#1e88e5', fence:'#e57373',
    sky:['#01579b','#81d4fa'], wx:'bubbles', root:262, mode:[0,2,4,7,9], tempo:100,
    sp:[['gamba','Gamba Saltona','🦐','bubble',1200],['payaso','Pez Payaso','🐠','bubble',1000],['cangrejo','Cangrejo Pinzas','🦀','squeak',900],['globo','Pez Globo','🐡','bubble',700],
        ['pulpo','Pulpo Abrazos','🐙','bubble',500],['tortuga','Tortuga Sabia','🐢','honk',250],['delfin','Delfín Acróbata','🐬','chirp',1600],['tiburon','Tiburón Sonrisas','🦈','growl',130]],
    stl:[['🍧','Raspados'],['🐚','Conchas'],['🍹','Cócteles'],['📸','Fotos'],['🧸','Peluches'],['🤿','Snorkel']] },
  { k:'bosque', n:'Bosque Algodón', e:'🍭', d:'Caminos rosados, nubes de azúcar y criaturas mágicas.',
    g1:'#aee8a6', g2:'#a0db98', path:'#f7c6d9', plot:'#c5a3e0', water:'#9ad0f5', fence:'#d48fb8',
    sky:['#5e2b7e','#f8bbd0'], wx:'petals', root:294, mode:[0,4,7,9,11], tempo:104,
    sp:[['oruga','Oruga Glotona','🐛','squeak',1100],['mariposa','Mariposa Pastel','🦋','chirp',1800],['erizo','Erizo Pompón','🦔','squeak',1300],['ardilla','Ardilla Nuez','🐿️','squeak',1400],
        ['zorrillo','Zorrillo Perfume','🦨','hiss',0],['oso','Oso Algodón','🐻','growl',160],['panda','Panda Dormilón','🐼','honk',260],['unicornio','Unicornio Arcoíris','🦄','chirp',900]],
    stl:[['🍭','Piruletas'],['🧁','Cupcakes'],['🍩','Donas'],['📸','Fotos'],['🧸','Peluches'],['🍬','Caramelos']] },
  { k:'volcan', n:'Cumbre Volcán', e:'🌋', d:'Ríos de lava, géiseres y dragones legendarios.',
    g1:'#8d6e63', g2:'#82645a', path:'#b0968c', plot:'#4e342e', water:'#ff7043', fence:'#3e2723',
    sky:['#3b0a0a','#ff8a65'], wx:'embers', root:174, mode:[0,1,4,5,7,8,10], tempo:124,
    sp:[['lagarto','Lagarto Brasa','🦎','hiss',0],['cabra','Cabra Montés','🐐','honk',700],['aguila','Águila Real','🦅','chirp',1000],['llama','Llama Llamita','🦙','honk',500],
        ['coco','Cocodrilo Ceniza','🐊','growl',120],['camello','Camello Magma','🐫','honk',220],['trex','T-Rex Abrazable','🦖','roar',90],['dragon','Dragón Ancestral','🐉','roar',70]],
    stl:[['🌶️','Picantes'],['🍗','Asados'],['🍫','Chocolate'],['📸','Fotos'],['🧸','Peluches'],['💎','Gemas']] },
];
const WK = {}; WORLDS.forEach((w, i) => { WK[w.k] = w; w.di = i; });
const SPECIES = {}; WORLDS.forEach(w => w.sp.forEach((s, i) => { SPECIES[s[0]] = { k:s[0], n:s[1], e:s[2], v:s[3], p:s[4], w:w.k, i }; }));

/* Mapa 20x20. T=bosque del borde, G=pasto (decorable), P=camino, E=entrada, W=estanque, F=plaza con fuente,
   N=Criadero, B=Bazar, R=Ruleta, 0-7=hábitats 3x3, a-f=puestos */
const MAP = [
  'TTTTTTTTTTTTTTTTTTTT',
  'TGGGGGGGGGGGGGGGGGGT',
  'TG000G111G222G333GGT',
  'TG000G111G222G333GGT',
  'TG000G111G222G333GGT',
  'TPPPPPPPPPPPPPPPPPPT',
  'TPaGGGGGGPGGGGGGGbPT',
  'TPGGGGGGGPGGGGGBBGPT',
  'TPGGGGGGGPGGGGGGGGPT',
  'TPGNNGGGPPPGGWWWGGPT',
  'TPGNNGGGPFPGGWWWGGPT',
  'TPGGGGGGPPPGGWWWGGPT',
  'TPGGGGRGGPGGGGGGGGPT',
  'TPcGdGGGGPGGGeGGfGPT',
  'TPPPPPPPPPPPPPPPPPPT',
  'TG444G555P666G777GGT',
  'TG444G555P666G777GGT',
  'TG444G555P666G777GGT',
  'TGGGGGGGGPGGGGGGGGGT',
  'TTTTTTTTTETTTTTTTTTT',
];
const N = 20, PS = 3;
const PLOTS = []; const STALLPOS = []; const PATHN = {};
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const c = MAP[y][x];
  if (c >= '0' && c <= '7' && !PLOTS[+c]) PLOTS[+c] = { x, y };
  if (c >= 'a' && c <= 'f') STALLPOS['abcdef'.indexOf(c)] = { x, y };
}
const isPath = (x, y) => x >= 0 && y >= 0 && x < N && y < N && (MAP[y][x] === 'P' || MAP[y][x] === 'E');
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (isPath(x, y)) {
  PATHN[x + ',' + y] = [[1,0],[-1,0],[0,1],[0,-1]].map(d => [x + d[0], y + d[1]]).filter(p => isPath(p[0], p[1]));
}
const ENTRANCE = { x:9, y:19 };
const BUILD = { N:{ x:3, y:9, w:2 }, B:{ x:15, y:7, w:2 }, R:{ x:6, y:12, w:1 } };

// Decoración comprada con Pikitinis. c=encanto, p=precio base, lv=nivel de jugador, sz=tamaño
const DECOS = [
  { id:'tulipan', e:'🌷', n:'Tulipanes', c:1, p:60, lv:2 },
  { id:'girasol', e:'🌻', n:'Girasol', c:1, p:90, lv:2 },
  { id:'rosa', e:'🌹', n:'Rosal', c:2, p:350, lv:2 },
  { id:'roca', e:'🪨', n:'Roca bonita', c:2, p:500, lv:3 },
  { id:'hongo', e:'🍄', n:'Hongo gigante', c:3, p:1500, lv:3 },
  { id:'arbol', e:'🌳', n:'Árbol frondoso', c:3, p:4000, lv:4, sz:1.3 },
  { id:'pino', e:'🌲', n:'Pino', c:4, p:9000, lv:4, sz:1.3 },
  { id:'palma', e:'🌴', n:'Palmera', c:4, p:2e4, lv:5, sz:1.3 },
  { id:'cactus', e:'🌵', n:'Cactus', c:5, p:6e4, lv:5 },
  { id:'maceta', e:'🪴', n:'Maceta elegante', c:6, p:2.5e5, lv:6 },
  { id:'farol', e:'🏮', n:'Farolito', c:7, p:1e6, lv:7, light:1 },
  { id:'globos', e:'🎈', n:'Globos', c:8, p:5e6, lv:8 },
  { id:'carpa', e:'⛺', n:'Carpa', c:10, p:3e7, lv:9, sz:1.2 },
  { id:'cabana', e:'🛖', n:'Cabaña', c:12, p:2e8, lv:10, sz:1.3 },
  { id:'fuente', e:'⛲', n:'Fuente', c:16, p:2e9, lv:12, sz:1.3 },
  { id:'estatua', e:'🗿', n:'Estatua misteriosa', c:20, p:5e10, lv:14, sz:1.3 },
  { id:'circo', e:'🎪', n:'Circo', c:28, p:2e12, lv:16, sz:1.5 },
  { id:'carrusel', e:'🎠', n:'Carrusel', c:38, p:1e14, lv:18, sz:1.4 },
  { id:'noria', e:'🎡', n:'Noria', c:52, p:1e16, lv:21, sz:1.7 },
  { id:'castillo', e:'🏰', n:'Castillo', c:80, p:1e19, lv:25, sz:1.8 },
];
// Decoración especial (Bazar / Pase, se paga con Brillitos o se gana)
const XDECOS = [
  { id:'pinata', e:'🪅', n:'Piñata', c:10, b:30 }, { id:'arcoiris', e:'🌈', n:'Arcoíris', c:15, b:45, sz:1.5 },
  { id:'portal', e:'⛩️', n:'Portal zen', c:20, b:60, sz:1.5 }, { id:'ovni', e:'🛸', n:'Ovni amistoso', c:25, b:75, sz:1.3 },
  { id:'montana', e:'🎢', n:'Montaña rusa', c:40, b:120, sz:1.7 }, { id:'planeta', e:'🪐', n:'Mini planeta', c:30, b:90, sz:1.3 },
  { id:'fuegos', e:'🎆', n:'Fuegos artificiales', c:12, b:35 }, { id:'nieve', e:'☃️', n:'Muñeco de nieve', c:8, b:25 },
  { id:'navidad', e:'🎄', n:'Árbol festivo', c:12, b:35, sz:1.3 }, { id:'cristal', e:'🔮', n:'Bola de cristal', c:18, b:55 },
  // exclusivas de temporada (solo Pase Salvaje)
  { id:'s_flor', e:'🌺', n:'Hibisco de temporada', c:22, b:0, ex:1 }, { id:'s_hielo', e:'🧊', n:'Cubo de hielo eterno', c:22, b:0, ex:1 },
  { id:'s_sol', e:'🌞', n:'Sol sonriente', c:22, b:0, ex:1 }, { id:'s_concha', e:'🐚', n:'Concha gigante', c:22, b:0, ex:1 },
  { id:'pionero', e:'🏆', n:'Trofeo del Pionero', c:30, b:0, ex:1, sz:1.2 },
  { id:'s_dulce', e:'🍰', n:'Pastel monumental', c:22, b:0, ex:1 }, { id:'s_volcan', e:'🌋', n:'Mini volcán', c:22, b:0, ex:1, sz:1.3 },
];
// Monumentos de lugares: uno por mundo y nivel (se compran con Pikitinis en Tienda › Lugares)
const LUGARES = {
  selva:[['casaarbol','Casa del árbol',30,2e4,6],['cascada','Cascada secreta',45,4e5,9],['piramide','Pirámide perdida',65,8e6,12]],
  polo:[['trineo','Trineo de Papá Pingüino',30,2e4,6],['iglu','Iglú acogedor',45,4e5,9],['cascada','Cascada congelada',65,8e6,12]],
  sabana:[['safari','Campamento safari',30,2e4,6],['globoaero','Globo aerostático',45,4e5,9],['baobab','Baobab milenario',65,8e6,12]],
  arrecife:[['arena','Castillo de arena',30,2e4,6],['barco','Barco pirata',45,4e5,9],['faro','Faro del arrecife',65,8e6,12]],
  bosque:[['jengibre','Casita de jengibre',30,2e4,6],['molino','Molino de algodón',45,4e5,9],['castdulce','Castillo de caramelo',65,8e6,12]],
  volcan:[['puente','Puente de lava',30,2e4,6],['geiser','Géiser humeante',45,4e5,9],['templo','Templo del fuego',65,8e6,12]],
};
const LUGAR_E = { casaarbol:'🛖', cascada:'💧', piramide:'🛕', trineo:'🛷', iglu:'🧊', safari:'🏕️', globoaero:'🎈', baobab:'🌳', arena:'🏰', barco:'🏴‍☠️', faro:'🗼', jengibre:'🏠', molino:'🌀', castdulce:'🏰', puente:'🌉', geiser:'♨️', templo:'⛩️' };
const DECO = {}; DECOS.forEach(d => DECO[d.id] = d); XDECOS.forEach(d => DECO[d.id] = d);
Object.keys(LUGARES).forEach(w => LUGARES[w].forEach(([id, n, c, p, lv]) => { if (!DECO[id]) DECO[id] = { id, e:LUGAR_E[id], n, c, p, lv, lm:1, sz:1.6 }; }));

// Mascotas (compañeros que pasean contigo y dan ventajas)
const PETS = [
  { id:'perrito', n:'Perrito Toby', e:'🐶', perk:'auto', b:0 }, { id:'gatito', n:'Gatita Miau', e:'🐱', perk:'inc', b:60 },
  { id:'hamster', n:'Hámster Bolita', e:'🐹', perk:'tap', b:40 }, { id:'pollito', n:'Pollito Pío', e:'🐥', perk:'xp', b:50 },
  { id:'conejito', n:'Conejita Saltos', e:'🐰', perk:'luck', b:70 }, { id:'fantasma', n:'Fantasmita Boo', e:'👻', perk:'offline', b:90 },
  { id:'slime', n:'Slime Gelatina', e:'🟢', perk:'tap', b:80 }, { id:'pulpito', n:'Pulpito Tinta', e:'🐙', perk:'xp', b:90 },
  { id:'pandarojo', n:'Panda Rojo Kiko', e:'🦊', perk:'luck', b:100 }, { id:'robot', n:'Robo-Piki', e:'🤖', perk:'auto', b:120 },
  { id:'dragoncito', n:'Dragoncito Chispa', e:'🐲', perk:'inc', b:150 }, { id:'unibebe', n:'Unicornio Bebé', e:'🦄', perk:'inc', b:250 },
];
const PET = {}; PETS.forEach(p => PET[p.id] = p);
const PERKS = { auto:'Recoge solo los tanques llenos', inc:'+5% de ingresos por nivel', tap:'+25% Pikitinis por caricia por nivel', xp:'+6% XP de pase por nivel', luck:'+10% mariposas doradas por nivel', offline:'+30 min de ganancia sin conexión por nivel' };
const WHEEL = [
  { t:'piki', n:300, w:20, c:'#e53935' }, { t:'brillos', n:5, w:20, c:'#fdd835' }, { t:'treat', n:3, w:15, c:'#43a047' }, { t:'piki', n:900, w:12, c:'#1e88e5' },
  { t:'egg', n:1, w:10, c:'#8e24aa' }, { t:'brillos', n:15, w:10, c:'#fb8c00' }, { t:'boost', n:20, w:10, c:'#ec407a' }, { t:'brillos', n:100, w:3, c:'#00acc1' },
];
const LOGIN = [{ t:'brillos', n:10 }, { t:'treat', n:5 }, { t:'egg', n:1 }, { t:'brillos', n:20 }, { t:'boost', n:30 }, { t:'egg', n:2 }, { t:'pet' }];

const HATS = [
  { id:'🎀', n:'Moño', b:0 }, { id:'🎩', n:'Chistera', b:30 }, { id:'👑', n:'Corona', b:80 }, { id:'🧢', n:'Gorra', b:20 },
  { id:'🎓', n:'Birrete', b:35 }, { id:'⛑️', n:'Casco', b:25 }, { id:'🌸', n:'Flor', b:20 }, { id:'🎉', n:'Gorro de fiesta', b:25 },
  { id:'🎃', n:'Calabaza', b:40 }, { id:'🍓', n:'Fresa', b:25 }, { id:'🌼', n:'Margarita', b:20 }, { id:'🕶️', n:'Gafas cool', b:45, face:1 },
  { id:'💎', n:'Diamante', b:90 }, { id:'🎧', n:'Audífonos', b:40 },
  // exclusivos de temporada
  { id:'🌟', n:'Estrella de temporada', ex:1 }, { id:'🍀', n:'Trébol de la suerte', ex:1 }, { id:'🔥', n:'Llamita', ex:1 },
  { id:'💫', n:'Aura mareo', ex:1 }, { id:'🎖️', n:'Medalla de Pionero', ex:1 }, { id:'🪸', n:'Coral', ex:1 }, { id:'🍬', n:'Caramelo', ex:1 },
];
const HAT = {}; HATS.forEach(h => HAT[h.id] = h);

const THEMES = {
  clasico:{ n:'Clásico del mundo' },
  atardecer:{ n:'Atardecer', g1:'#f4b183', g2:'#eea06f', path:'#f8dcb0', b:40 },
  neon:{ n:'Neón nocturno', g1:'#22223b', g2:'#2b2c4a', path:'#7b2cbf', b:60 },
  caramelo:{ n:'Caramelo', g1:'#ffc8dd', g2:'#ffbbd3', path:'#bde0fe', b:50 },
  otono:{ n:'Otoño', g1:'#d08c3a', g2:'#c27d2e', path:'#7f5539', b:45 },
  menta:{ n:'Menta fresca', g1:'#b7efc5', g2:'#a7e3b7', path:'#fff3b0', b:45 },
  // exclusivos de temporada
  oro:{ n:'Oro de temporada', g1:'#e9c46a', g2:'#e0b852', path:'#fff1c1', ex:1 },
  galaxia:{ n:'Galaxia', g1:'#3c096c', g2:'#47107f', path:'#c77dff', ex:1 },
};
const MUSIC = {
  clasica:{ n:'Clásica del mundo', w:'triangle', tf:1, dens:.55, drums:1 },
  chip:{ n:'Chiptune 8-bit', w:'square', tf:1.15, dens:.75, drums:1, b:30 },
  marimba:{ n:'Marimba tropical', w:'sine', tf:.95, dens:.6, drums:0, b:30 },
  lofi:{ n:'Lo-fi para siestas', w:'sine', tf:.7, dens:.35, drums:1, b:35 },
  fiesta:{ n:'Fiesta animal', w:'sawtooth', tf:1.3, dens:.8, drums:1, b:40 },
};

const NPCS = {
  lulu:{ e:'🦉', n:'Profesora Lulú', c:'#7e57c2', l:['¡Un parque feliz es un parque rico!','Los hitos de nivel (10, 25, 50, 100…) duplican ganancias.','¿Ya revisaste el Pase Salvaje? ¡Es totalmente gratis!'] },
  castor:{ e:'🦫', n:'Capitán Castor', c:'#8d6e63', l:['¡A construir, marinero!','Más niveles, más Pikitinis.','Un hábitat nuevo siempre sube el ánimo.'] },
  koala:{ e:'🐨', n:'Chef Koala', c:'#ef6c00', l:['¡Los puestos alimentan al parque!','Más visitantes, más ventas.','Hoy toca helado de eucalipto.'] },
  mimi:{ e:'🐱', n:'Mimí Decoradora', c:'#ec407a', l:['¡Una flor aquí, un farol allá!','El encanto atrae visitantes y multiplica ganancias.','¡Qué parque tan bonito!'] },
  pepe:{ e:'🦝', n:'Don Pepe', c:'#546e7a', l:['Psst… mi bazar cambia cada día.','Aquí todo se paga con Brillitos ganados jugando. ¡Cero billeteras!','Ese sombrero te quedaría precioso.'] },
  raton:{ e:'🐭', n:'Dr. Ratón', c:'#26a69a', l:['¡Acaricia a los animales, les encanta!','Los huevos sorpresa esconden variantes raras.','Un animal arcoíris… ¡eso sí es ciencia!'] },
  turbo:{ e:'🦊', n:'Zorro Turbo', c:'#ff7043', l:['¡Atrapa las mariposas doradas!','¡Velocidad, velocidad!','Toca a los visitantes con corona 👑.'] },
  tortu:{ e:'🐢', n:'Abuela Tortu', c:'#66bb6a', l:['Las Semillas Doradas crecen con paciencia.','La Gran Migración hace al parque más fuerte.','Despacito se llega lejos, cariño.'] },
};
const VISITORS = ['🧒','👧','👦','👩','👨','🧓','👵','👴','🧑','👱','🧔','👩‍🦰'];
const BUBBLES = ['❤️','😍','🤩','🪙','📸','✨','🍦'];

const SEASONS = [
  { n:'Temporada Tropical', hat:'🌺', hatX:'🌟', deco:'s_flor', theme:'oro', title:'Rey de la Selva', music:'marimba' },
  { n:'Temporada Helada', hatX:'🍀', deco:'s_hielo', theme:'galaxia', title:'Reina del Hielo', music:'lofi' },
  { n:'Fiesta en la Sabana', hatX:'🔥', deco:'s_sol', theme:'oro', title:'Rugido Dorado', music:'fiesta' },
  { n:'Marea Mágica', hatX:'🪸', deco:'s_concha', theme:'galaxia', title:'Capitán Burbuja', music:'marimba' },
  { n:'Dulce Bosque', hatX:'🍬', deco:'s_dulce', theme:'oro', title:'Hada del Algodón', music:'chip' },
  { n:'Fuego y Lava', hatX:'💫', deco:'s_volcan', theme:'galaxia', title:'Domador de Dragones', music:'fiesta' },
];
const VARIANTS = { n:{ n:'Normal', m:1.1, col:null, dup:1 }, s:{ n:'Brillante', m:1.3, col:'#7fdbff', dup:3 }, g:{ n:'Dorado', m:1.75, col:'#ffd54f', dup:10 }, r:{ n:'Arcoíris', m:3, col:'rainbow', dup:50 } };
const VORDER = ['n','s','g','r'];
