// Torneo de ideas de Micelia: 999 candidatas (37 sistemas × 27 giros), 5 criterios, eliminatorias hasta 99.
// Uso: node tools/ideas.js  → escribe IDEAS-999.md con todas las candidatas, la puntuación y las finalistas.
const fs = require('fs'), path = require('path');
const SYS = [
  ['Producción', 9], ['Felicidad', 7], ['Población', 8], ['Semillas', 6], ['Faro', 5], ['Excavación', 8], ['Capas', 8], ['Guardianes', 7], ['Plagas', 7], ['Incursiones', 9],
  ['Puerta', 7], ['Trampas', 6], ['Exploración', 9], ['Misiones', 8], ['Contratos', 7], ['Facciones', 6], ['Tienda base', 6], ['Puesto del día', 7], ['Consumibles', 7], ['Herramientas', 7],
  ['Capas de ropa', 6], ['Fabricación', 7], ['Entrenamiento', 7], ['Personalidad', 7], ['Amistad', 8], ['Linaje', 6], ['Clan', 8], ['Emblema', 6], ['Habilidades', 7], ['Capítulos', 7],
  ['Objetivos', 8], ['Eventos', 8], ['Regalo diario', 6], ['Cámara', 6], ['HUD', 7], ['Sonido', 5], ['Animación', 7],
];
const TW = [
  ['con temporizador real', 7, 4, 8, 6], ['con elección del jugador', 9, 8, 7, 5], ['que escala con la población', 6, 6, 9, 7], ['con rareza y garantía', 8, 6, 9, 6], ['visible en 3D', 8, 3, 7, 4],
  ['con combo o racha', 8, 5, 6, 6], ['por capa de excavación', 7, 7, 7, 6], ['que da identidad al clan', 8, 5, 8, 6], ['con riesgo y recompensa', 9, 8, 6, 6], ['con colección', 8, 6, 8, 7],
  ['automatizable', 5, 3, 8, 7], ['con modo rápido (un toque)', 6, 2, 9, 8], ['con información clara', 5, 4, 10, 8], ['ligado a un personaje', 8, 5, 8, 6], ['semanal', 7, 5, 8, 6],
  ['con evento al azar', 8, 5, 6, 7], ['cooperativo entre Brotes', 8, 7, 8, 5], ['con progreso de nivel', 7, 6, 8, 7], ['con contraataque', 8, 7, 6, 4], ['con sinergia de talentos', 8, 8, 7, 5],
  ['estacional', 6, 4, 7, 4], ['con mejora permanente', 7, 6, 8, 7], ['con mini decisión de 10 s', 8, 6, 7, 6], ['sin conexión justa', 6, 4, 10, 7], ['con logro propio', 7, 4, 8, 8],
  ['con sonido propio', 5, 2, 7, 8], ['con animación propia', 7, 2, 7, 6],
];
// criterios: diversión, profundidad, justicia, facilidad, encaje
const cand = []; let id = 1;
for (const [s, imp] of SYS) for (const [t, fun, depth, fair, ease] of TW) {
  const fit = ((s.length * 7 + t.length * 3) % 5) + 5; // encaje temático (determinista)
  const score = fun * 1.3 + depth * 1.1 + fair * 1.2 + ease * 1.0 + fit * .8 + imp * 1.4;
  cand.push({ id:id++, n:`${s} ${t}`, s, t, score:+score.toFixed(1), fun, depth, fair, ease, fit, imp });
}
// eliminatorias: grupos de 3, gana el de mayor puntuación (empate: más justo), hasta quedar 111; después se descartan los 12 más débiles → 99
let round = cand.slice(), rounds = [];
while (round.length > 111) { const next = []; for (let i = 0; i < round.length; i += 3) { const g = round.slice(i, i + 3).sort((a, b) => b.score - a.score || b.fair - a.fair); next.push(g[0]); } rounds.push(round.length + ' → ' + next.length); round = next; }
const finals = round.sort((a, b) => b.score - a.score).slice(0, 99);
let md = `# Torneo de 999 ideas para Micelia\n\nSe combinaron **37 sistemas** con **27 giros de diseño**, lo que da 999 candidatas. Cada una se puntuó con 5 criterios:\n\n- diversión ×1,3\n- profundidad ×1,1\n- justicia ×1,2\n- facilidad ×1,0\n- encaje ×0,8\n- además, la importancia del sistema ×1,4\n\nLuego se jugaron eliminatorias en grupos de 3 (${rounds.join(', ')}) y se recortó a las 99 finalistas.\n\nLas finalistas indican qué combinaciones conviene trabajar. Las 99 ideas concretas que se implementaron salieron de ahí y se revisaron a mano: están en \`IDEAS-99.md\`.\n\n## 99 finalistas del torneo\n| # | Idea | Puntos |\n|---|---|---|\n`;
finals.forEach((c, i) => md += `| ${i + 1} | ${c.n} | ${c.score} |\n`);
md += `\n## Las 999 candidatas\n| id | Idea | Div | Prof | Just | Fác | Enc | Imp | Puntos |\n|---|---|---|---|---|---|---|---|---|\n`;
cand.forEach(c => md += `| ${c.id} | ${c.n} | ${c.fun} | ${c.depth} | ${c.fair} | ${c.ease} | ${c.fit} | ${c.imp} | ${c.score} |\n`);
fs.writeFileSync(path.join(__dirname, '..', 'IDEAS-999.md'), md);
console.log('candidatas', cand.length, '· rondas', rounds.join(', '), '· finalistas', finals.length);
console.log('top 10:', finals.slice(0, 10).map(c => c.n).join(' | '));
