# Micelia — las 99 ideas ganadoras (actualización «Torneo»)

## Cómo se eligieron
1. **999 candidatas:** se cruzaron los 37 sistemas del juego con 27 giros de diseño. Algunos ejemplos de giros: «con elección del jugador», «con riesgo y recompensa», «cooperativo entre Brotes», «con colección» o «semanal».
2. **Puntuación:** cada candidata se puntuó con cinco criterios: diversión ×1,3, profundidad ×1,1, justicia ×1,2, facilidad ×1,0 y encaje ×0,8. Además se sumó la importancia de su sistema ×1,4.
3. **Combates:** se enfrentaron en grupos de 3 y pasó la mejor de cada grupo (999 → 333 → 111). Después se recortó a 99.
4. **Ideas concretas:** las combinaciones finalistas se convirtieron a mano en 99 ideas concretas. Las de más peso fueron:
   - incursiones y exploración con decisiones;
   - producción con riesgo y colección;
   - cooperación entre Brotes;
   - misiones con rareza y garantía.

El torneo completo, con las 999 candidatas y su puntuación, está en `IDEAS-999.md` y se genera con `node tools/ideas.js`.

Todas están implementadas. El ritmo se volvió a medir con `tools/sim.js`: un jugador activo gana unos 40–55 mil de ámbar en 20 h, igual que antes, así que nada acelera la progresión de golpe.

---

## A. Incursiones (1–10)
1. **Decisión al llegar el enemigo:** tienes 20 s para elegir. Si no eliges nada, tus Brotes resisten.
   - **Negociar:** pagas el 25% de tu ámbar y el enemigo se va.
   - **Resistir:** tus guardias defienden la Puerta.
   - **Emboscar:** requiere guardias en la Torre vigía y da +50% de daño durante los primeros 15 s.
2. **Formaciones** en la Puerta:
   - Defensiva: recibes −30% de daño.
   - Equilibrada: sin cambios.
   - Agresiva: haces +30% de daño.
3. **Racha de victorias:** cada victoria seguida da +10% de botín, hasta un máximo de +50%.
4. **Hermanos de armas:** si defienden juntos dos amigos (amistad de 50 o más), el equipo hace +10% de daño.
5. **Contraataque:** tras 3 victorias seguidas se desbloquea la misión «Asalto al campamento rival».
6. **Puerta de nivel 4 y 5**, con más resistencia.
7. **Escudo de corteza:** consumible que da +50% de resistencia a la Puerta en la siguiente incursión.
8. **Objeto raro garantizado** cada 5 victorias seguidas.
9. **Tambores de guerra** al empezar la incursión, con vibración del móvil.
10. **Defensa perfecta:** si nadie se desmaya, ganas una bellota.

## B. Exploración (11–22)
11. **Tres zonas:**
   - Bosque cercano.
   - Pantano Brumoso: se desbloquea con el clan en nivel 3; botín ×1,6.
   - Ruinas antiguas: se desbloquean con el clan en nivel 6; botín ×2,3.
12. **Decisiones en el camino** cada ~20 min (ayudar al caracol, entrar en la cueva, cambiar objetos…). Si no contestas en 10 min, el Brote elige la opción segura.
13. **Explorar en pareja:** +30% de botín y el daño se reparte. Al volver, los dos son más amigos.
14. **Álbum del Bosque:** 24 piezas de colección en 4 sets. Cada set completo da +3% de producción para siempre.
15. **Raciones:** consumible que da +60 de salud al salir a explorar.
16. **Grillos compañeros:** hasta 5. Se consiguen con una decisión y cada uno da +5% de botín.
17. **Brújula de regreso:** trae al instante a todos los exploradores.
18. **Hallazgos raros resaltados** en dorado en el registro.
19. **El mejor amigo se alegra** (+15 de felicidad) cuando vuelve el explorador.
20. **Objeto garantizado** si pasan 60 min sin encontrar ninguno.
21. **Medalla Trotamundos** a los 600 minutos de exploración.
22. **Peligro y botín de cada zona** a la vista antes de enviar a nadie.

## C. Producción (23–32)
23. **Especialización** al llegar a nivel 2. Se elige una sola vez, para siempre:
   - Rápida: +25% de velocidad.
   - Gran almacén: almacén ×2.
24. **Racha de cosecha:** recoger en los 30 s siguientes a que la producción esté lista suma +1% por cosecha seguida, hasta +20%.
25. **Cosecha dorada:** un 3% de probabilidad de ×3, con estrellas y sonido propio.
26. **Apresurar con éxito** da +50% en esa cosecha.
27. **Imán de ámbar:** consumible que da +50% de ámbar al recoger durante 15 min.
28. **Semilla de luz:** consumible que llena al instante todos los Generadores.
29. **Logros de colección:** nuevos objetivos de cosechas doradas y salas especializadas.
30. **Sala favorita:** se marca con un corazón en la barra de la sala.
31. **Sonido de «sala lista»**.
32. **Botón «Llenar»:** mete en la sala a los Brotes libres con más talento para ella.

## D. Clan y Brotes (33–50)
33. **Amistades:** quienes trabajan juntos se hacen amigos. Cada pareja de amigos da +5% de velocidad en su sala, hasta +15%.
34. **Mejores amigos:** cuando la amistad llega a 100, se anuncia y queda en el diario. Si los dos trabajan en la misma sala, están más felices.
35. **Linaje:**
   - El 60% de los hijos hereda la personalidad de uno de los padres.
   - Los hijos heredan el apellido.
   - La ficha muestra a los padres.
36. **Mentor:** un Brote de nivel 15 o más en una sala de entrenamiento hace que los demás entrenen +25%.
37. **Retiro honorario:** a partir del nivel 25, un Brote puede pasar al Salón de los Sabios. Cada Sabio da +1% de producción, hasta 30.
38. **Medallas por Brote:** Guardián, Trotamundos, Artesano, Veterano y Buen amigo.
39. **Cumpleaños semanales:** ese día el Brote se pone al 100% de felicidad y sus amigos también se alegran.
40. **Brotes brillantes:** salen con un 3% de probabilidad, tienen +1 en todos los talentos y destellan en 3D.
41. **Color oficial del clan:** quien lo lleva tiene +5 de felicidad. Un botón viste a todos con él.
42. **Títulos del clan según el nivel:** de Campamento a Imperio del Micelio.
43. **Marcos del emblema:** bronce, plata y oro, que se desbloquean con los capítulos.
44. **Buscador de Brotes** por nombre.
45. **Filtros de Brotes:** sin trabajo, heridos, tristes y brillantes.
46. **Equipar lo mejor** con un toque.
47. **Comparador de objetos:** muestra +/− frente a lo que lleva puesto.
48. **«Mover tocando»:** eliges un Brote y luego tocas la sala a la que va.
49. **Aviso del Brote más triste** en el HUD.
50. **Pantalla de la Puerta** con la formación, la racha y el escudo.

## E. Contenido nuevo (51–80)
51–56. **6 plagas nuevas con modelo 3D:** araña, ciempiés, cuervo, babosa, hormiga roja y mantis. Cada capa tiene sus propias plagas.
57–62. **6 gorros nuevos con modelo 3D:** vikingo, chef, mago, bufanda, diadema y girasol.
63–66. **4 Brotes legendarios nuevos.**
67–70. **4 lugares de misión nuevos:** Pantano, Ruinas, Nido de cuervos y Jardín de cristal.
71. **Forja de cristal** (capa 15+):
   - Fabrica el doble de rápido.
   - Tiene un 25% de probabilidad de mejorar la rareza.
72. **Termas de magma** (capa 20+):
   - Curan a quien trabaja en ellas.
   - Dan +4 de felicidad a todo el clan.
73–78. **6 eventos diarios nuevos:**
   - Luna de semillas: semillas ×2.
   - Eclipse: más plagas, pero ×3 de ámbar al vencerlas.
   - Brisa feliz: +10 de felicidad.
   - Eco del taller: fabricación ×2.
   - Día del sabio: experiencia ×2.
   - Goteras: la capa de arcilla rinde menos y caen gotas.
79–80. **5 consumibles nuevos** en las tiendas, con otros 5 objetos de equipo en el puesto del día.

## F. Metas (81–88)
81. **3 diarias al día.** Completarlas todas da una bellota.
82. **Jefe semanal:** «La Sombra de la semana» tiene ×3 de vida y da un botín legendario.
83. **25 objetivos nuevos.**
84. **Diario del clan** con los grandes momentos.
85. **Museo:** guarda cada legendario distinto que consigues. Cada uno da +1% de producción, hasta +25%.
86. **Gráfica del ámbar ganado por hora** en las últimas 24 h.
87. **Dos pasos más en la guía de Lumi:** tienda y contratos.
88. **Clima de goteras:** se ve en 3D durante el evento.

## G. Cámara, HUD y sonido (89–99)
89. **Modo foto:** oculta la interfaz y guarda un PNG con el emblema y el título del clan.
90. **Vibración** en momentos clave. Se puede desactivar.
91. **El himno del clan cambia con la capa que miras:** tono y timbre distintos.
92. **Luciérnagas 3D** que flotan por los túneles.
93. **Polvo al construir.**
94. **Saltito de saludo** al entrar en una sala.
95. **Siesta en el Nido de noche:** de 22:00 a 7:00 los Brotes se tumban y salen «zzz».
96. **Sensibilidad de la cámara:** suave, normal o rápida.
97. **Indicador de felicidad del clan y aviso del Brote más triste.**
98. **Separador de miles** en los números (1.234).
99. **El himno crece con el nivel del clan:** más ritmo e instrumentos.
