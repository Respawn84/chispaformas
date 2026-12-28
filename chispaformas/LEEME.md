# Chispaformas

Juego de combinar formas en JavaScript puro: sin compilar, sin dependencias, sin publicidad ni rastreo.
Piezas: Puzzle Pack II de Kenney (www.kenney.nl), licencia CC0.

- **Raspberry Pi:** copia esta carpeta y, dentro de ella, ejecuta `python3 -m http.server 8080`.
  Ábrelo desde la red de casa en `http://IP-DE-LA-RASPBERRY:8080`.
- **Netlify:** entra en https://app.netlify.com/drop y arrastra esta misma carpeta. No hay comando de compilación.
  Para actualizar, arrástrala otra vez en la sección Deploys del mismo sitio.
- **Instalar** (solo con HTTPS, como en Netlify; ábrelo una vez con conexión):
  - iPhone o iPad: en Safari, Compartir > Añadir a pantalla de inicio.
  - Android: en Chrome, menú > Instalar aplicación.
- **Si añades un archivo al juego,** ponlo también en la lista de `sw.js` para que funcione sin conexión.
- **Dificultad:** Tranquilo, Normal y Reto, cada uno con su propio progreso.
- **Niveles:** son 24 y se editan en `niveles.js`, que explica cómo poner rocas, nudos y nubes.

No funciona abriendo `index.html` con doble clic: necesita un servidor.
El progreso se guarda en el navegador de cada dispositivo.
