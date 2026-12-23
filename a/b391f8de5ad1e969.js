
// stock-base-completa-excel: botón "Base completa (Excel)" del módulo Stock.
// Arma el Excel en el navegador con maestro_productos.json (incluye Código Truck).
// La librería de Excel se carga recién al tocar el botón.
var T24_XLSX_CARGANDO_ = null;

function stockCargarLibExcel_() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (T24_XLSX_CARGANDO_) return T24_XLSX_CARGANDO_;
  T24_XLSX_CARGANDO_ = new Promise(function (ok, mal) {
    const s = document.createElement("script");
    s.src = "https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js";
    s.onload = function () { window.XLSX ? ok(window.XLSX) : mal(new Error("No cargó la librería de Excel.")); };
    s.onerror = function () { T24_XLSX_CARGANDO_ = null; mal(new Error("No se pudo descargar la librería de Excel.")); };
    document.head.appendChild(s);
  });
  return T24_XLSX_CARGANDO_;
}

function stockDescargarBaseCompletaExcel() {
  const btn = document.getElementById("stockMenuBtnBaseCompleta");
  const texto = btn ? btn.innerHTML : "";
  function fin_() { if (btn) { btn.disabled = false; btn.innerHTML = texto; } }
  if (btn) { btn.disabled = true; btn.innerHTML = "⏳ Armando Excel..."; }

  const lib = stockCargarLibExcel_();
  google.script.run
    .withSuccessHandler(function (res) {
      if (!res || res.status !== "OK") { fin_(); alert("❌ " + (res && res.message ? res.message : "No se pudo armar la base.")); return; }
      lib.then(function (XLSX) {
        const hoja = XLSX.utils.aoa_to_sheet([res.encabezados].concat(res.filas));
        hoja["!cols"] = res.encabezados.map(function (h, i) { return { wch: i === 3 ? 48 : Math.max(10, String(h).length + 2) }; });
        hoja["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: res.filas.length, c: res.encabezados.length - 1 } }) };
        const libro = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(libro, hoja, "BASE DATOS");
        XLSX.writeFile(libro, res.nombreArchivo || "BASE_DATOS_COMPLETA.xlsx");
        fin_();
      }).catch(function (e) { fin_(); alert("❌ " + (e && e.message ? e.message : e)); });
    })
    .withFailureHandler(function (e) { fin_(); alert("❌ " + (e && e.message ? e.message : e)); })
    .codigosTruckBaseCompletaApp();
}

