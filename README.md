# Chispaformas

Juego web de combinar formas: 24 niveles, tres dificultades, música generada por código, instalable y jugable sin conexión.
JavaScript puro, sin dependencias, publicidad ni rastreo.

- `chispaformas/`: el juego, tal como se publica. Instrucciones en su [LEEME](chispaformas/LEEME.md).
- `tests/`: pruebas (`node --test tests/*.test.js`) y calibración de la dificultad (`node tests/calibrar.js`).
- `netlify.toml`: indica a Netlify qué carpeta publicar. No hay compilación.

Para jugar en local: `python3 -m http.server 8080 --directory chispaformas` y abrir http://localhost:8080.

Piezas gráficas: Puzzle Pack II de [Kenney](https://www.kenney.nl), licencia CC0.
