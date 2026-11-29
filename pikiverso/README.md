# 🐾 Pikiverso Tycoon

Tycoon de parques de animales para navegador. **Gratis, sin micropagos, sin anuncios.**

- 🎮 Jugar: abre `index.html` (no necesita servidor ni instalación).
- 📐 Diseño completo: [IDEA.md](IDEA.md)
- 🗺️ Actualizaciones futuras: [ROADMAP.md](ROADMAP.md)

## Controles
- Toca hábitats, monedas 🪙, animales, vecinos y la mariposa dorada 🦋.
- Arrastra para mover la cámara, pellizca o usa ＋/－ para zoom.
- Botón de vista: **3D → ISO (2.5D) → Plano (2D)**, todo con modelos 3D reales. Gira con ⟲ ⟳ o con dos dedos.
- Edificios del parque: 🥚 Criadero de híbridos, 🦝 Bazar y 🎡 Ruleta; botones laterales para ruleta, criadero, mascotas y premio diario.

## Copia de seguridad
Más → 💾 Guardar: descarga un `.json` o copia un código; impórtalo en cualquier dispositivo.

## Técnica
HTML + CSS + JavaScript. 3D con Three.js r149 (incluido en `vendor/`, ~150 KB comprimido): todos los modelos (48 animales, NPCs, mascotas, árboles, edificios, decoración, sombreros) se construyen con primitivas low-poly y se "hornean" en una sola malla por objeto. Sonido sintetizado con WebAudio. El progreso se guarda en el navegador (localStorage) y se puede exportar.

## Balance
`node tools/ritmo-activo.js 120` y `node tools/ritmo-casual.js 40` simulan a un jugador y muestran cuándo alcanza cada hito. Úsalos antes de cambiar `ECON` en `js/game.js`.
