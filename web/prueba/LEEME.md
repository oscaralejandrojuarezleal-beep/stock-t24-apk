# App nueva de Stock T24

- `web/muestra/`: pantallas (motor, menús, estilo). `web/app/`: datos reales, guardado y funciones. Se arman juntas en un solo archivo con `web/herramientas/armar-prueba.mjs`.
- Se publica sola en `/stock-t24-apk/prueba/app/` al subir a la rama `prueba-pantallas`. Solo entra ADMIN. No toca `main`, la clásica ni las APK.
- La clásica, los formularios públicos y el Portal viven en `main` (`web/pantallas`).

`real.js` pide, guarda copia en el equipo y deja los datos con la forma de `datos.js`. **Guarda en la base** solo lo que figura en `web/app/guarda.js` (lista cerrada `GU`).
`prueba.js` deja pasar las consultas de `leer.txt` y los guardados de esa lista, y guarda todo en el equipo con otro nombre (`PRUEBA_RO|`), porque comparte dirección con la clásica. No sacar ese nombre aparte.
