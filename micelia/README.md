# Micelia: el Clan de las Raíces

Juego **original** de gestión de colonias en 3D para navegador. Diriges a los *Brotes*, unas criaturitas con una hoja en la cabeza que excavan su ciudad bajo un hongo gigante. **Gratis, sin micropagos ni anuncios.**

- Jugar: abre `index.html` (no necesita servidor).
- La partida se guarda en el navegador y se puede exportar o importar (Más → Guardar).

## Qué hay dentro
- **Colonia en corte 3D** con 20 tipos de sala. Las salas iguales se fusionan hasta 3 de ancho y suben 3 niveles. Se excava por 5 capas (tierra, arcilla, piedra, cristal y magma); las profundas rinden más, pero traen más peligros.
- **Entrar en cada sala:** tócala para ver su interior completo en 3D, con muebles y Brotes trabajando. Arrastra para girarla y pellizca para salir.
- **Brotes** con 6 talentos (Músculo, Vista, Ánimo, Ingenio, Agilidad y Suerte), nivel, salud y felicidad. Llevan herramientas y capas, y se personalizan: nombre, título, gorro (12), colores, piel y cara.
- **Recursos** (Luz de esporas, Miel, Savia, Tónicos, Elixir, Ámbar y Fragmentos) y producción por ciclos.
  - Se recoge tocando el icono que aparece sobre la sala.
  - **Apresurar** termina el ciclo al instante, pero puede desatar una plaga.
- **Plagas**: termitas, polillas, moho y topos. Se extienden a las salas vecinas si nadie lucha y se combaten con Brotes o con Elixir.
- **Incursiones de clanes rivales**:
  - Primero derriban la Puerta del Tronco y luego avanzan sala por sala, robando ámbar.
  - El botón «¡Defender!» manda refuerzos a la sala atacada.
  - De vez en cuando aparece un jefe, la Sombra del Eclipse.
- **Exploración del Bosque Gigante** en tiempo real, con un diario de aventuras, botín y uso de tónicos. Puedes llamar al explorador para que vuelva.
- **8 misiones** en el mapa, con equipos de hasta 3 Brotes y probabilidad de éxito visible. Cada lugar desbloquea el siguiente.
- **Población que crece**:
  - El Faro de luciérnagas atrae Brotes nuevos.
  - En los Nidos, dos Brotes felices plantan una semilla que crece hasta ser adulto.
  - Las salas de entrenamiento suben los talentos hasta 10.
- **Fabricación** en el Taller (herramientas) y el Costurero (capas), en 3 rarezas. Lo que no uses se recicla en fragmentos.
- **173 objetivos únicos** (3 activos a la vez) y **bellotas sorpresa** que solo se ganan jugando, con objetos, recursos y 5 Brotes legendarios.
- **Personalización del clan**: nombre, lema y emblema (6 formas, 16 iconos que se desbloquean con el nivel de clan y 12 colores). El emblema aparece en el hongo de la entrada.

## Novedades
- **Actualización «Torneo»:** se idearon 999 ideas, se enfrentaron por puntos y las 99 ganadoras ya están en el juego. El detalle está en `IDEAS-99.md` y el torneo completo en `IDEAS-999.md`. Algunas de ellas:
  - Incursiones: decides si negocias, resistes o emboscas, eliges formación y hay rachas de victorias, contraataques y Puerta de nivel 5.
  - Exploración: 3 zonas, decisiones en el camino, salir en pareja, un álbum de 24 piezas y grillos compañeros.
  - Brotes y clan: amistades, linaje, mentores, retiro como Sabio, medallas, cumpleaños y Brotes brillantes.
  - Contenido: 6 plagas y 6 gorros nuevos en 3D, Forja de cristal, Termas de magma, 6 eventos más, diarias, jefe semanal, museo, diario del clan y modo foto.
- Todo es visual: ~150 iconos vectoriales propios, **sin un solo emoji**.
- Dos eventos diarios a horas al azar (calendario en el botón lateral).
- Tienda base fija y puesto del día que cambia cada día a las 6:00.
- Consumibles, trampas de puerta, contratos y facciones, personalidades, habilidades de clan, capítulos y guardianes de capa.

## Técnica
HTML, CSS y JavaScript. El 3D usa Three.js r149 (en `vendor/`). Cada modelo se construye con primitivas low-poly y se une en una sola malla. El sonido se sintetiza con WebAudio. Los archivos llevan versión (`?v=`) para no mezclarse con copias viejas guardadas en la caché.

## Jugabilidad justa (calibrada con simulador)
El ritmo se midió con `node tools/sim.js <horas> activo|casual`. Es un jugador simulado que recoge, asigna, construye, mejora y defiende.

| Población | Jugador activo | Jugador casual (~2 h/día) |
|---|---|---|
| 20 Brotes | ~4 h jugadas | día 2 |
| 30 Brotes | ~11 h | día 4 |
| 50 Brotes | ~18 h | día 6 |
| 80 Brotes | ~29 h | día 8 |
| 200 (máximo) | ~60 h | 2–3 semanas |

Reglas que lo mantienen justo:
- **Balance visible:** cada barra de recurso muestra el neto por minuto (producción menos consumo). Si la tocas, ves el desglose.
- **Sin conexión, sin castigo:** se consume la mitad y los recursos nunca bajan de 10. No hay plagas ni incursiones mientras no juegas. Las salas terminan su ciclo y esperan a que las recojas, y la exploración y las misiones siguen avanzando.
- **Apresurar** muestra el riesgo exacto. El riesgo sube si apresuras seguido y baja solo con el tiempo (−1 cada 5 min).
- **Protección de principiante:** no hay incursiones hasta tener 15 Brotes y 30 minutos de juego. Su tamaño depende de la fuerza real de tus defensores.
- **Sin muertes permanentes:** quien se desmaya se recupera al terminar la pelea o con un tónico.
- **Crecimiento con límites:**
  - Errantes en la Puerta hasta que construyes el Faro.
  - Cada Brote descansa tras plantar una semilla, y el descanso aumenta con el tamaño del clan.
  - Solo crecen unos pocos brotecitos a la vez, durante 3 h.
  - Población máxima: 200.
- **Objetivos que nunca bloquean:** puedes cambiar uno cada 4 horas.
- **Nada se compra con dinero:** las bellotas sorpresa solo se ganan jugando.
