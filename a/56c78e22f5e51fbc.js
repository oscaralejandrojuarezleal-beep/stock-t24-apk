
// ===== 14/11/2026: TACO subido desde la app =====
// Antes "Actualizar TACO" leía el último .xlsb de la carpeta de Drive y Apps Script lo convertía:
// con TACO grandes daba "Error provocado por memoria insuficiente".
// Ahora: elegís el archivo, el navegador lo lee (SheetJS), manda al servidor solo las columnas que se usan
// y el archivo se descarta. No queda nada guardado en Drive.

// Lector de Excel en el navegador (xlsx / xlsb / xls / csv). Se carga una sola vez y lo pueden usar otros módulos.
window.t24CargarSheetJs_ = window.t24CargarSheetJs_ || function () {
  if (window.XLSX && window.XLSX.read) return Promise.resolve(window.XLSX);
  if (window.__t24SheetJsPromesa) return window.__t24SheetJsPromesa;
  window.__t24SheetJsPromesa = new Promise(function (ok, mal) {
    var s = document.createElement("script");
    s.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
    s.onload = function () { window.XLSX && window.XLSX.read ? ok(window.XLSX) : mal(new Error("No se pudo iniciar el lector de Excel.")); };
    s.onerror = function () { window.__t24SheetJsPromesa = null; mal(new Error("No se pudo descargar el lector de Excel (¿sin internet?).")); };
    document.head.appendChild(s);
  });
  return window.__t24SheetJsPromesa;
};
// Abre el selector de archivos y devuelve el File elegido (o null si se cancela).
window.t24ElegirArchivo_ = window.t24ElegirArchivo_ || function (accept) {
  return new Promise(function (ok) {
    var inp = document.createElement("input");
    inp.type = "file"; inp.accept = accept || ".xlsx,.xlsb,.xls,.csv"; inp.style.display = "none";
    inp.onchange = function () { var f = inp.files && inp.files[0]; inp.remove(); ok(f || null); };
    document.body.appendChild(inp); inp.click();
    setTimeout(function () { if (document.body.contains(inp)) { /* el usuario no eligió nada */ } }, 60000);
  });
};
// Lee una hoja de un archivo local y devuelve sus filas (matriz). opciones.hoja: nombre (sin acentos/mayúsculas).
window.t24LeerHojaArchivoLocal_ = window.t24LeerHojaArchivoLocal_ || async function (archivo, opciones) {
  opciones = opciones || {};
  var XLSX = await window.t24CargarSheetJs_();
  var buf = await archivo.arrayBuffer();
  var norm = function (t) { return String(t == null ? "" : t).trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " "); };
  var leer = { type: "array", cellDates: false };
  if (opciones.hoja) {
    // Primero solo los nombres de hojas (liviano) y después solo la hoja pedida.
    var nombres = XLSX.read(buf, { type: "array", bookSheets: true }).SheetNames || [];
    var elegida = nombres.find(function (n) { return norm(n) === norm(opciones.hoja); });
    if (!elegida) throw new Error("El archivo no tiene la hoja '" + opciones.hoja + "'. Hojas: " + nombres.join(", "));
    leer.sheets = [elegida];
    var libro = XLSX.read(buf, leer);
    buf = null;
    return { hoja: elegida, filas: XLSX.utils.sheet_to_json(libro.Sheets[elegida], { header: 1, raw: true, defval: "" }) };
  }
  var lib = XLSX.read(buf, leer); buf = null;
  var h = lib.SheetNames[0];
  return { hoja: h, filas: XLSX.utils.sheet_to_json(lib.Sheets[h], { header: 1, raw: true, defval: "" }), hojas: lib.SheetNames };
};

window.ejecutarActualizacionTaco = async function () {
  if(false&&typeof esAdmin === "function" && !esAdmin()) { alert("Solo ADMIN puede actualizar el TACO."); return; }
  var btn = document.getElementById("btnActualizarTaco"), estado = document.getElementById("estadoActualizacionTaco");
  var norm = function (t) { return String(t == null ? "" : t).trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " "); };
  function ui(clase, texto) { if (!estado) return; estado.className = "alert " + clase + " border small"; estado.classList.remove("d-none"); estado.style.whiteSpace = "pre-line"; estado.innerText = texto; }
  function boton(trabajando, txt) { if (!btn) return; btn.disabled = !!trabajando; btn.innerText = txt || "🧾 Actualizar TACO"; }
  function error(msg) { boton(false); ui("alert-danger", "❌ " + String(msg || "No se pudo actualizar el TACO.")); }

  var archivo = await window.t24ElegirArchivo_(".xlsb,.xlsx,.xls");
  if (!archivo) return;
  var ok = await t24Confirmar("¿Actualizar BASE DATOS con este TACO?\n\n" + archivo.name + "\n\n" +
    "En productos existentes solamente se actualizan: vida útil y los 3 días de frescura.\n" +
    "Categorías, subcategorías y apilabilidad no se tocan.\n\nEl archivo no se guarda en Drive: se lee y se descarta.");
  if (!ok) return;
  boton(true, "⏳ Leyendo TACO...");
  ui("alert-warning", "⏳ Leyendo " + archivo.name + " en este equipo (puede tardar unos segundos). No cierres esta ventana.");
  var filas;
  try {
    var leido = await window.t24LeerHojaArchivoLocal_(archivo, { hoja: "Base" });
    var m = leido.filas, fe = -1, cols = null;
    var buscar = { sap: "codigo sap", desc: "descripcion", dest: "destino pri", vu: "vida util", inter: "frescura interplanta", ptacd: "frescura pta a cd-distri", pdv: "frescura pta-cd a pdv", cajas: "cajas x paleta", neg: "negocio", truck: "codigo truck" };
    for (var r = 0; r < Math.min(m.length, 60) && fe < 0; r++) {
      var mapa = {}; (m[r] || []).forEach(function (v, i) { var k = norm(v); if (k && mapa[k] === undefined) mapa[k] = i; });
      if (mapa[buscar.sap] !== undefined && mapa[buscar.vu] !== undefined) { fe = r; cols = {}; Object.keys(buscar).forEach(function (k) { cols[k] = mapa[buscar[k]]; }); }
    }
    if (fe < 0) throw new Error("No encontré la fila de encabezados (Código SAP / Vida Útil) en la hoja Base.");
    var faltan = ["desc", "dest", "inter", "ptacd", "pdv", "cajas", "neg"].filter(function (k) { return cols[k] === undefined; });
    if (faltan.length) throw new Error("Al TACO le faltan columnas: " + faltan.map(function (k) { return buscar[k]; }).join(", "));
    var v = function (f, k) { var i = cols[k]; return i === undefined ? "" : (f[i] === undefined ? "" : f[i]); };
    filas = [];
    for (var i = fe + 1; i < m.length; i++) {
      var f = m[i]; if (!f) continue;
      if (String(v(f, "sap")).trim() === "" && String(v(f, "truck")).trim() === "") continue;
      filas.push([v(f, "sap"), v(f, "desc"), v(f, "dest"), v(f, "vu"), v(f, "inter"), v(f, "ptacd"), v(f, "pdv"), v(f, "cajas"), v(f, "neg"), v(f, "truck")]);
    }
    m = null; leido = null;
  } catch (e) { error("No se pudo leer el archivo: " + (e && e.message ? e.message : e)); return; }

  boton(true, "⏳ Actualizando TACO...");
  ui("alert-warning", "⏳ " + filas.length + " filas leídas. Actualizando BASE DATOS...");
  google.script.run.withSuccessHandler(function (res) {
    if (!res || res.status !== "OK") { error(res && res.message ? res.message : "El servidor no devolvió una respuesta válida."); return; }
    var resumen = res.resumen || {};
    ui("alert-warning", "⏳ TACO aplicado.\nAhora sincronizando BASE DATOS operativa, maestro JSON y caché local...");
    google.script.run.withSuccessHandler(function (sync) {
      if (!sync || sync.status !== "OK") { error("El TACO se actualizó en la base madre, pero falló la propagación a la app: " + (sync && sync.message ? sync.message : "sin detalle")); return; }
      Promise.resolve(typeof actualizarCacheMaestro === "function" ? actualizarCacheMaestro(true) : null).then(function (baseAct) {
        boton(false);
        var cache = !!(baseAct && typeof baseAct === "object" && Object.keys(baseAct).length);
        var ct = res.codigosTruck && res.codigosTruck.resumen ? res.codigosTruck.resumen : null;
        var texto = "✅ TACO actualizado y propagado.\nArchivo: " + (res.archivoTaco || "-") + " (no se guardó en Drive)\n" +
          "Códigos actualizados: " + (resumen.codigosActualizados || 0) + "\nCódigos nuevos: " + (resumen.codigosNuevos || 0) +
          "\nCódigos iguales: " + (resumen.codigosIguales || 0) + "\nOmitidos por conflicto: " + (resumen.codigosOmitidosPorConflicto || 0) +
          "\nNuevos agregados al maestro JSON: " + Number(sync.maestroNuevos && sync.maestroNuevos.agregados || 0) +
          "\nProductos con días TACO actualizados en JSON: " + Number(sync.maestroTaco && sync.maestroTaco.productosActualizados || 0) +
          "\nPares SAP/Truck en el TACO: " + (resumen.paresTruck || 0) + (ct && ct.cambios !== undefined ? " (cambios: " + ct.cambios + ")" : "") +
          (cache ? "" : "\n\n⚠️ Este navegador no pudo renovar BASE DATOS local: recargá la app antes de seguir.");
        ui(cache ? "alert-success" : "alert-warning", texto);
        console.log("TACO subido:", res, sync);
      }).catch(function (e) { boton(false); ui("alert-warning", "⚠️ TACO y maestro actualizados, pero no pude renovar la caché de este navegador. Recargá la app."); console.warn(e); });
    }).withFailureHandler(function (e) { error("El TACO se actualizó en la base madre, pero falló la propagación a la app: " + (e && e.message ? e.message : e)); }).sincronizarBaseTrasTacoSubidoApp();
  }).withFailureHandler(function (e) { error("Error actualizando TACO: " + (e && e.message ? e.message : e)); }).actualizarTacoDesdeArchivoApp({ nombre: archivo.name, filas: filas });
};
(function () {
  function etiqueta() { var b = document.getElementById("btnActualizarTaco"); if (b && !b.dataset.t24Subir) { b.dataset.t24Subir = "1"; b.title = "Elegí el archivo TACO (.xlsb): se lee en este equipo y no se guarda en Drive"; } }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", etiqueta); else etiqueta();
})();

