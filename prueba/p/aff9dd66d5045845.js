
/* 22/11/2026 · "Descargar Excel" del Reporte Frescura = lo que se ve en pantalla (layout actual del equipo),
   con los filtros puestos. Se arma en el equipo, al instante, sin depender del último análisis guardado en el servidor.
   Si todavía no hay base local, usa el Excel del servidor como antes. */
(function () {
  var servidor_ = null;
  function num_(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function filasPantalla_() {
    var base = window.T24_REPORTE_FRESCURA_LOCAL_BASE_ || (typeof T24_REPORTE_FRESCURA_LOCAL_BASE_ !== "undefined" ? T24_REPORTE_FRESCURA_LOCAL_BASE_ : null);
    if (!base || !Array.isArray(base.rows)) return null;
    var dep = String(typeof obtenerDepositoActivo === "function" ? obtenerDepositoActivo() : "").trim().toUpperCase();
    var v = function (id) { var e = document.getElementById(id); return e ? String(e.value || "").trim() : ""; };
    var filtros = { deposito: dep, codigo: v("repFresFiltroCodigo"), negocio: v("repFresFiltroNegocio").toUpperCase(), detalle: v("repFresFiltroDetalle"), waiver: v("repFresFiltroWaiver") };
    var res = typeof t24FiltrarReporteFrescuraLocal_ === "function" ? t24FiltrarReporteFrescuraLocal_(base, filtros) : base;
    return { dep: dep || String(base.deposito || ""), rows: res.rows || [] };
  }
  function instalar_() { if (window.descargarReporteFrescuraSupervisor && window.descargarReporteFrescuraSupervisor.__local) return; servidor_ = window.descargarReporteFrescuraSupervisor; window.descargarReporteFrescuraSupervisor = local_; }
  function local_() {
    var datos = filasPantalla_();
    if (!datos || !datos.rows.length || typeof stockCargarLibExcel_ !== "function") { if (typeof servidor_ === "function") return servidor_.apply(this, arguments); return; }
    var btn = document.getElementById("btnDescargarReporteFrescuraSupervisor"), txt = btn ? btn.innerText : "";
    if (btn) { btn.disabled = true; btn.innerText = "⏳ Armando Excel..."; }
    stockCargarLibExcel_().then(function (XLSX) {
      var enc = ["DEPÓSITO", "CÓDIGO", "DESCRIPCIÓN", "NEGOCIO", "VENCIMIENTO", "PALLETS", "BULTOS", "TOTAL BULTOS", "BLOQUEO IP", "BLOQUEO CD", "WAIVER", "ESTADO WAIVER", "DETALLE"];
      var palletsTot = 0;
      var filas = datos.rows.map(function (r) {
        var total = Math.round(num_(r.cantidad != null ? r.cantidad : r.totalBultos)), cp = num_(r.cantP || r.cantPorPallet);
        var pal = cp > 0 ? Math.floor(total / cp) : num_(r.pallets), bul = cp > 0 ? total - pal * cp : num_(r.bultos);
        palletsTot += cp > 0 ? total / cp : num_(r.pallets);
        return [r.deposito || datos.dep, String(r.codigo || ""), r.descripcion || "", r.negocio || "", r.vencimiento || "", pal, bul, total, r.bloqueoIP || "", r.bloqueoCD || "", r.waiver || "", r.estadoWaiver || r.necesitaWaiver || "", r.detalle || ""];
      });
      var hoja = XLSX.utils.aoa_to_sheet([["REPORTE FRESCURA · " + datos.dep + " · " + new Date().toLocaleString("es-AR")], ["PALLETS", Math.ceil(palletsTot)], [], enc].concat(filas));
      hoja["!cols"] = enc.map(function (h, i) { return { wch: i === 2 ? 44 : Math.max(10, h.length + 2) }; });
      hoja["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: 3, c: 0 }, e: { r: 3 + filas.length, c: enc.length - 1 } }) };
      var libro = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(libro, hoja, "REPORTE FRESCURA");
      var f = new Date(), sello = f.getFullYear() + String(f.getMonth() + 1).padStart(2, "0") + String(f.getDate()).padStart(2, "0") + "_" + String(f.getHours()).padStart(2, "0") + String(f.getMinutes()).padStart(2, "0");
      XLSX.writeFile(libro, "REPORTE_FRESCURA_" + datos.dep.replace(/\s+/g, "_") + "_" + sello + ".xlsx");
      var e = document.getElementById("estadoReporteFrescura");
      if (e) { e.className = "alert alert-success small"; e.classList.remove("d-none"); e.innerText = "Excel descargado: " + filas.length + " registro(s) · lo mismo que se ve en pantalla."; }
    }).catch(function (err) {
      if (typeof servidor_ === "function") servidor_(); else alert("No se pudo armar el Excel: " + (err && err.message ? err.message : err));
    }).then(function () { if (btn) { btn.disabled = false; btn.innerText = txt || "⬇️ Descargar Excel"; } });
  }
  local_.__local = true;
  // Se instala cuando ya cargaron todos los scripts (el original está en otro archivo).
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { setTimeout(instalar_, 0); }); else setTimeout(instalar_, 0);
})();

