# Web de Stock T24 (GitHub Pages)

- `publico/`: la página de carga y archivos fijos de la web (index.html, t24-web.js, sw.js, formulario, portal, imágenes).
  **Se editan acá** (rama main): al subir un cambio, "Publicar web" los copia a la rama `gh-pages`.
- `herramientas/armar.mjs`: toma la app tal cual la publica Apps Script y la separa en partes
  (cada script y estilo en su archivo `a/<hash>.js|css`), sin cambiar nada de su contenido ni su orden.
- `herramientas/podar.mjs`: borra de la web las partes que ya no usa ninguna de las últimas 6 versiones.

La app se sigue programando y publicando igual que siempre (Apps Script / Drive).
"Publicar web" pregunta cada 10 minutos la versión publicada; si cambió, arma la nueva.
Los equipos bajan solo las partes que cambiaron. Si GitHub todavía no la armó, la bajan entera de Apps Script, como antes.
Cambiar algo de `web/` NO compila una APK nueva.

Si GitHub tarda en armar una versión nueva, la app la baja entera de Apps Script (como antes): nunca se queda sin actualizar.
