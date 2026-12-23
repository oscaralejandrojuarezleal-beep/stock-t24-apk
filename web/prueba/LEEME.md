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

## App nueva (`web/nueva` → `/prueba/nueva/`)
Escrita de cero, sin las pantallas viejas. `datos.js` sesión, servidor y copia en el equipo · `movimiento.js` y `ubicaciones.js` reglas sin pantalla · `ingresos.js` pantalla · `estilo.css` diseño.
Guardar está cortado: arma el registro y no lo envía. Falta en Ingresos y Egresos: editar, anular y reabrir DT, control de precargas, fotos de rotura, impresión de carteles, alta de código nuevo, histórico de más de 7 días. Precargar despacho va con el menú Despachos.
Estilo fijo para todos los menús: vidrio verde sobre fondo casi negro (clara: misma pantalla en blanco), egresos menta, ingresos azul, títulos con "+". Los gráficos nacen abajo y ocupan toda la tarjeta. Texto con contraste 4,5 o más.

## Muestra de TODOS los menús (`web/muestra` → `/prueba/muestra/`)
Datos de ejemplo, sin servidor. `datos.js` base única · `motor.js` piezas (casillas que filtran y giran, ronda, rotor de a uno, tablas, formularios, plano) · `menus1/2/3.js` qué muestra cada menú · `arranque.js` marco, menús y novedades. KPI's, Resumen y Críticos están en `index.html`.
Para sumar un menú: `menu(id, grupo, nombre, depósito => ({big, bt, st, ga, acc, lado, bl:[...]}))`.

## App conectada (`web/app/real.js` → `/prueba/app/`)
Las mismas pantallas de `web/muestra` con datos reales. `real.js` pide, guarda copia en el equipo y deja los datos con la forma de `datos.js`. `X('clave')` es el dato propio de un menú. Sólo entra ADMIN.

**Guarda en la base** lo que figura en `web/app/guarda.js` (lista cerrada `GU`); lo que no está en esa lista no se manda. El resguardo `prueba.js` deja pasar esas llamadas sólo si llevan `guarda:1` y esa lista está cargada, así que ninguna otra pantalla de prueba puede escribir.

- `web/muestra/envio.js` · `arma(op)` traduce cada cambio a la función y los datos que espera el servidor. Un solo lugar.
- El servidor **reemplaza enteras** las configuraciones de Control, FEFO, retiros y la preparación de derrame: `envio.js` lee lo que hay y suma el cambio. No mandar nunca sólo lo nuevo.
- `noGuardo(r)` revisa la respuesta: «OK» no alcanza, hay que mirar cada confirmación.
- Desde el 22/12/2026 también manda mails, corre procesos, descarga lo que arma el servidor y carga los Excel. `GU` dice qué datos se vuelven a pedir después; `GI`, los pasos internos. En la app no quedan cambios de práctica.
- `manG` manda con número de llamada: si se corta la señal, busca la respuesta con `T24_apiResultado` en vez de repetir.
- `muestra/logica3.js` son copias literales de los lectores de Excel de la clásica (FEFO, proyecciones, T24, checklist, pegado de SAP): no se editan, se vuelven a copiar.
- `SIGUE` (acciones.js): respuestas que piden algo más (`DUPLICADO`, `NUEVOS_CODIGOS`).
No usar `ccVerTodoApp` ni `ccResEstadoApp`: ponen en marcha la actualización del circuito. Tampoco `vpsAnalisisApp`: guarda el análisis.
Clara y oscura: `web/muestra/tema.css`. Saludo de enero: `web/muestra/saludo.js`.
El saludo usa el año que termina (en enero y febrero, el anterior): `ANS()`. Los pallets se suman mes por mes (`pmv`) y los meses cerrados quedan guardados. La galaxia (`web/muestra/galaxia.js`) es un gráfico del layout: estrella = pallet, brazo = nave, distancia al centro = días para vencer; también abre desde Frescura / Layout.
El saludo sale solo al entrar, una vez por usuario, hasta el 3/1/2027 (`SAL_FIN`), y ya visto queda en Notificaciones (campana). En la prueba, que no guarda, el «visto» queda en el equipo; en la app real tiene que ir a la base.
### Trabajo en los menús (`web/muestra/trabajo.js` y `logica.js`)
Layout, Inventarios, Análisis, Reporte de Frescura y Críticos trabajan con operaciones (`OPS`) que llevan los mismos datos que la clásica manda al servidor (GUARDAR_POSICION, MOVER_ESTIBA, ELIMINAR_POSICION…). Hoy quedan sólo en el equipo («cambios de práctica»). Para habilitar el guardado hay que enviar esas operaciones, no reescribir pantallas.
`logica.js` es copia textual de funciones de la clásica (cómo debió quedar, calculadora, CSV de FEFO). No editar: volver a copiar.
No llamar `abrirRecuentoInventarioApp` ni `frescuraCsvFefoApp` desde la prueba: pueden escribir.

**El saludo está apagado** (`SAL_ON=false`): ni automático ni en notificaciones, en la prueba y en la clásica. No prenderlo ni subirlo a la clásica sin el OK de Oscar con fecha.

`consultarRedBullStockDiarioWebHtml` no la usa la app conectada: cada consulta reescribe la hoja RB_STOCK_DIARIO con el mes pedido. Para conectar Histórico Red Bull y el análisis de FEFO hace falta una consulta nueva en el servidor que sólo lea.

## Acciones de todos los menús (22/12/2026)
- `muestra/viajes.js`: ingreso manual, precarga con ubicación sugerida, egreso, despacho, faltantes, editor, histórico. `logica2.js` y `catalogo.js` son copias literales de la clásica: no se editan, se vuelven a copiar.
- `muestra/acciones.js`: el mapa `AX['menú|botón']` dice qué función del servidor corresponde a cada botón y con qué datos. En la muestra queda como práctica; en la app lo manda `app/guarda.js`.
- `ovl()` aplica esos cambios sobre las tablas y los saca al deshacer.
- No conectado a propósito: `vpsAnalisisApp`, `consultarRedBullStockDiarioWebHtml`, `fefoGenerarAnalisisApp`, `rcoListaAdminApp` y el cumplimiento anual, porque al consultar también escriben. Avisos y notificaciones: apagados.

## Control completo y resto de la clásica (22/12)
- `muestra/control.js`: mapa de matafuegos y trampas (ubicaciones en % por nave, arrastrar, ubicar faltantes), calendario de cumplimiento por mes y año, historial de autoelevadores, histórico por fechas y configuración de todas las listas. La configuración se manda como cambios por id y `ENVI.CO_guardarConfigApp` los aplica sobre lo que dice la base en ese momento.
- Los números de matafuego se repiten entre naves: el recorrido va por nave y manda el id del equipo, nunca el número solo.
- `muestra/completo.js`: archivos que arma el servidor, consultas por período y resoluciones que faltaban en los demás menús.
- No incluido: asistente de IA, trabajo sin conexión, Portal de Empleados y las publicaciones de KPI que mandan avisos (apagadas a pedido).

## Bajar solo lo que cambió y cambios al instante
- `app/real.js` (`srv`, `cortaD`, `basesD`): manda las huellas de lo guardado y `t24BajarDiferenciasApp` (servidor, solo lectura) contesta los bloques que faltan. `cortaD` y `t24DifCortar_` tienen que ser iguales. Si la función no está, se pide entero.
- `fondo()`: baja todo de a cuatro pedidos, primero el menú a la vista. Se repite después de un reset o de actualizar la base, y cada hora.
- `app/cola.js`: los cambios del Layout se ven en el momento y se mandan por atrás, en orden y con número único.
- `muestra/sugerir.js`: lista propia de códigos y destinos en lugar de la del navegador.
