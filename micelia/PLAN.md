# Micelia — Plan estratégico para que valga la pena jugar

## La promesa del juego
> «Construyo una ciudad viva bajo tierra, conozco a cada Brote por su nombre, y cada vez que vuelvo hay algo nuevo que decidir.»

Tres sensaciones que todo cambio debe reforzar:
1. **Cuidar** a mis Brotes: tienen nombre, talento, aspecto y una historia.
2. **Decidir** con información clara: qué construir, a quién poner dónde y cuándo arriesgar.
3. **Progresar** a un ritmo justo: siempre hay una meta cercana (minutos), una media (horas) y una lejana (semanas).

## Los cuatro bucles
| Bucle | Duración | Qué hace el jugador | Recompensa |
|---|---|---|---|
| **Momento** | 10–60 s | Recoger, asignar, apagar plagas, defender | Recursos, ámbar, XP |
| **Sesión** | 5–20 min | Construir y mejorar, enviar exploradores, misiones, objetivos | Salas nuevas, objetos, bellotas |
| **Día** | 1 día | Premio diario, expediciones largas, entrenamiento, semillas | Talentos, población, rachas |
| **Temporada** | Semanas | Bajar de capa, legendarios, nivel de clan, emblemas | Prestigio, colección, identidad |

## Reglas de diseño (para que sea justo)
- La información precede a la decisión: se muestran riesgo, balance, probabilidad y tiempos.
- No castigar la ausencia: sin conexión no hay amenazas y los recursos tienen un mínimo garantizado.
- Nada se compra con dinero real; todo se gana jugando.
- El ritmo se mide con `tools/sim.js` antes de cada cambio de economía.

---

## 50 ideas
**[hecho]** = ya está en el juego · **[siguiente]** = próxima actualización · **[más adelante]** = idea para el futuro

### Cámara, controles y HUD
1. **[hecho]** Zoom anclado a los dedos o al cursor: lo que miras se queda bajo tus dedos.
2. **[hecho]** Cámara suave que sigue un objetivo, sin saltos al entrar o salir de una sala.
3. **[hecho]** Arrastre pegado al dedo (el mundo se mueve exactamente lo que se mueve el dedo).
4. **[hecho]** Zoom libre dentro de una sala; al alejar mucho sales sin brincos. El doble toque sale o acerca, y tocar fuera de la sala también sale.
5. **[hecho]** Etiquetas que no se pisan entre sí y se adaptan al zoom.
6. **[hecho]** Avisos con icono en salas sin gente y en salas sin luz.
7. **[hecho]** Botón flotante «Recoger todo (n)».
8. **[hecho]** «Ascensor rápido»: barra lateral para saltar a cada capa excavada.
9. **[hecho]** Tarjeta de objetivo activo bajo el HUD, con progreso; al tocarla se abren los objetivos.
10. **[hecho]** Eficiencia de cada sala (%) según los talentos de su gente.
11. **[hecho]** Arrastrar un Brote de una sala a otra en la vista 3D.
12. **[hecho]** Vista de lista de salas (filtrar por tipo, ociosas, mejorables).
13. **[más adelante]** Modo zurdo y tamaño de interfaz.
14. **[hecho]** Captura de foto del clan con su emblema para compartir.

### Primeros pasos y retención
15. **[hecho]** Guía de Lumi: 8 pasos que enseñan jugando (recoger, entrar, asignar, construir, explorar, equipar, abrir bellota, misión), con ámbar en cada paso.
16. **[hecho]** Regalo diario del Gran Hongo: 7 días, con un día de gracia si fallas uno.
17. **[hecho]** Resumen de bienvenida con lo que pasó y qué conviene hacer al volver.
18. **[hecho]** Hitos de capítulo: «Capítulo 2: Bajo la arcilla» con escena y premio.
19. **[hecho]** Diario del clan: momentos memorables (primer legendario, primera victoria).

### Economía y decisiones
20. **[hecho]** Bonificación de clan: +2% de producción por nivel de clan, visible.
21. **[hecho]** Eventos de producción: Lluvia de esporas (+50% Luz) y Enjambre feliz (+50% Miel) durante 3 minutos.
22. **[hecho]** Mercader escarabajo: aparece de vez en cuando y ofrece un objeto raro por ámbar durante 3 minutos.
23. **[hecho]** Especialización de sala: al mejorar a nivel 2 eliges entre más producción o más almacén.
24. **[hecho]** Contratos del Bosque: pedidos de vecinos («50 de miel en 1 h») que dan ámbar y reputación.
25. **[hecho]** Reputación con 3 facciones (Grillos, Caracoles, Luciérnagas) que desbloquean tiendas distintas.
26. **[más adelante]** Comercio de recursos con tasa variable.
27. **[más adelante]** Recetas de cocina: combinar miel y savia para bonos temporales de felicidad.

### Brotes y clan
28. **[hecho]** Rasgos de personalidad (Valiente, Dormilón, Glotón…) que cambian el comportamiento.
29. **[hecho]** Amistades: Brotes que trabajan juntos se hacen amigos y rinden más.
30. **[hecho]** Árbol de habilidades del clan con los puntos que da cada nivel.
31. **[hecho]** Uniformes de clan: el color oficial da +felicidad a quien lo lleve.
32. **[hecho]** Linajes: los hijos heredan rasgos visibles; árbol genealógico.
33. **[hecho]** Retiro honorario: Brotes veteranos pasan a Sabios y dan bonos pasivos.

### Combate y amenazas
34. **[hecho]** Aviso anticipado de incursión si la Torre vigía tiene guardias.
35. **[hecho]** Trampas en la Puerta (pinchos de espina, red de telaraña).
36. **[hecho]** Jefes de capa: cada capa nueva despierta un guardián único.
37. **[hecho]** Formaciones en la puerta: defensiva o agresiva.
38. **[hecho]** Contraataque: tras ganar 3 incursiones, asaltar el campamento rival.
39. **[hecho]** Clima subterráneo: inundaciones en la arcilla y calor en el magma.

### Exploración y misiones
40. **[hecho]** Mapa del Bosque con zonas que se desbloquean (pantano, colmena, ruinas).
41. **[hecho]** Eventos con decisiones en la exploración («¿ayudas al caracol?»).
42. **[siguiente]** Misiones en cadena con historia y personajes recurrentes.
43. **[hecho]** Coleccionables del Bosque (hojas raras, fósiles) con su álbum.
44. **[hecho]** Mascotas del bosque que acompañan a los exploradores.

### Contenido y metas largas
45. **[siguiente]** Logros de capa: completar cada capa con todas sus salas especiales.
46. **[hecho]** Salas únicas por capa (Forja de cristal, Baño termal de magma).
47. **[más adelante]** Temporadas de 4 semanas con un tema, un emblema exclusivo y objetivos especiales.
48. **[más adelante]** Modo desafío: colonia con reglas raras («sin Generador», «solo 10 Brotes»).
49. **[hecho]** Museo del clan: vitrinas para objetos legendarios.
50. **[más adelante]** Visitar clanes amigos mediante código de copia (solo lectura) y dejarles un regalo.

---

## Añadido en la actualización «Todo visual»
- **Cero emojis:** set propio de ~150 iconos vectoriales (recursos, salas, enemigos, talentos, objetos, emblemas, interfaz). El mismo dibujo sirve en SVG (interfaz) y en Canvas (juego), y los retratos de los Brotes son ilustraciones.
- **Animaciones:**
  - En la interfaz: rebote elástico al construir o mejorar salas, la Puerta tiembla en las incursiones, números de daño, iconos que giran al estallar, contadores animados y pulso en lo que está listo.
  - En las ventanas y botones: paneles con resorte, tarjetas en cascada y botones que se aplastan al tocarlos.
- **Eventos diarios** a dos horas al azar cada día, de una hora cada uno. Hay 8 tipos:
  - Lluvia de esporas, Enjambre feliz y Manantial dorado.
  - Festival de luciérnagas, Marea de ámbar y Gran mercado.
  - Noche de cacería y Bosque generoso.

  Se consultan en el calendario.
- **Dos tiendas:**
  - La **tienda base**, fija: tónicos, elixir, fragmentos, barriles, linternas, abono, silbato, kit de carpintero, té y trampas.
  - El **puesto del día**, que cambia a las 6:00: 6 objetos únicos de un catálogo de 38.
- **19 consumibles** y **8 herramientas y 9 capas nuevas**.

## Hoja de ruta
- **Esta actualización:** cámara y zoom sin fallos, HUD nuevo, guía de Lumi, regalo diario, eventos, mercader, aviso de incursión, eficiencia, recoger todo, ascensor rápido y bonificación de clan.
- **Actualización «Torneo» (hecha):** 99 ideas elegidas entre 999. La lista completa está en `IDEAS-99.md`.
- **Siguiente:** misiones en cadena con historia, logros de capa, comercio de recursos y recetas de cocina.
- **Después:** temporadas de 4 semanas, modo desafío, visitas entre clanes y modo zurdo.
