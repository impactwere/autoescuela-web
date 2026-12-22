# Web de autoescuela · plantilla genérica de ImpactWere

La web de ejemplo que se enseña a las autoescuelas: **todas las tarifas**, **calculadora del carnet**, el **asistente de WhatsApp
funcionando dentro de la página** y el **panel de la oficina** en `panel/`. La autoescuela, «Autoescuela Rotonda», es inventada:
nombre, precios, profesores y alumnos salen de la ficha de la plantilla del bot (`../BOT_autoescuela-bot/negocio.json`).

Sale de la web de Autoescuela Trofeo (`Proyectos/Autoescuela_Trofeo/WEB_autoescuela-trofeo`) sin nada de Trofeo: ni nombre,
ni Marchamalo, ni la sección de permisos profesionales (la ficha de ejemplo no los ofrece y el asistente diría que no).
Arriba lleva el aviso «Web de ejemplo de ImpactWere».

Publicada en https://impactwere.github.io/autoescuela-web/ (repositorio público `impactwere/autoescuela-web`, GitHub Pages desde `main`).

## Qué hay
| Ruta | Qué es |
|---|---|
| `index.html`, `css/sitio.css`, `js/sitio.js` | La página. Tarifas, bonos, calculadora, horarios, flota y preguntas salen de `js/datos-autoescuela.js` |
| `js/chat.js`, `css/chat.css` | El chat de WhatsApp (visitante o «Probar como alumna») |
| `panel/`, `js/acceso.js` | El panel de la oficina (generado) y su entrada «¿Quién entra?» |
| `js/bot.js`, `js/datos-autoescuela.js` | **Generados** por `npm run construir` desde `../BOT_autoescuela-bot` (no se editan a mano) |
| `fuente/` | `construir.mjs` (esbuild), `entrada.js` (rutas `/api/...` en el navegador), adaptadores, `prueba-navegador.mjs` y `diseno/rotonda.js`, la rotonda en 3D de la portada (three.js) |
| `share.jpg` | Imagen al compartir el enlace (1200×630): una captura de la portada. `fuente/tarjeta.html` es la tarjeta anterior |

## Comandos
```bash
npm run construir   # si cambia el bot de autoescuela o su ficha
npm run probar      # Chrome sin ventana: tarifas, calculadora, matrícula por chat, reserva como alumna, panel, nada de Trofeo, consola limpia
npm run ver         # servidor local en http://localhost:8080
```

## Hacer la web de una autoescuela concreta
`BOT_DIR=<carpeta del bot de esa autoescuela> npm run construir` la rehace con su ficha; los textos fijos de `index.html`
(nombre en la cabecera, dirección, aviso de ejemplo) se cambian a mano, como se hizo en Trofeo.

## Vídeo para enseñarla
`video/` es la página https://impactwere.github.io/autoescuela-web/video/ con `web-y-asistente.mp4` (1:42, sin voz): la web,
el asistente matriculando y reservando una práctica y el panel. Se graba de nuevo con `node fuente/video.mjs` (Chrome de
hyperframes, música y sonidos de `../BOT_autoescuela-bot/scripts/video/audio4.py`, ffmpeg). Es el enlace que llevan los
mensajes de `Recursos_ImpactWere/Prospección/autoescuelas-mensajes.html`.
