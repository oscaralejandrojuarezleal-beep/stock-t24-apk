# Pantallas de Stock T24 en GitHub (prueba)

- `web/pantallas/`: TODAS las pantallas y estilos, tal cual están en Drive (un archivo por pantalla).
- `web/herramientas/armar-prueba.mjs`: las junta igual que `doGet()` + `include()` de Apps Script. Si falta una pantalla o una variable, o si sobra una que nadie usa, no publica.
- `web/prueba/`: lo propio de la prueba (resguardo, guardado en el equipo, formularios e imágenes).
- Se publica sola en `/stock-t24-apk/prueba/` al subir a la rama `prueba-pantallas`. No toca `main`, la app real ni las APK.

## Solo lectura
`prueba.js` frena en el equipo toda llamada que no esté en `leer.txt` y guarda todo con otro nombre (`PRUEBA_RO|`),
porque la prueba comparte dirección con la app real. **Nunca sacar la solo lectura dejando el mismo nombre de guardado:**
los movimientos hechos en la prueba quedarían en cola y se mandarían como reales.

## Para pasar a la app real (con el OK de Oscar)
1. Traer de Drive las pantallas que hayan cambiado.
2. Armar sin `prueba.js` y publicar en la dirección de siempre.
3. Apps Script queda sólo para los datos.
