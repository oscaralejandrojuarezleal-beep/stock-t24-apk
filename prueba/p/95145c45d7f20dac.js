
/* 14/12/2026 · Inventario general (lo que hay HOY en el layout del depósito elegido) + movimientos de los
   últimos 30 días, en un Excel de 2 hojas. Función aparte: no toca el reporte preparado ni el mail. */
function invDescargarResumenLayout() {
  var dep = typeof obtenerDepositoActivo === "function" ? obtenerDepositoActivo() : "";
  if (!dep || dep === "TODOS") { alert("Elegí CAMPANA o ESCOBAR 2 arriba."); return; }
  var btn = document.getElementById("btnInvResumenLayout"), txt = btn ? btn.innerHTML : "";
  if (btn) { btn.disabled = true; btn.innerHTML = "⏳ Armando Excel de " + dep + "…"; }
  var fin = function () { if (btn) { btn.disabled = false; btn.innerHTML = txt; } };
  google.script.run.withSuccessHandler(function (r) {
    fin();
    if (!r || r.status !== "OK" || !r.base64) { alert((r && r.message) || "No se pudo armar el Excel."); return; }
    try {
      var bin = atob(r.base64), bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      var blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      var url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.setAttribute("download", r.nombre || "Inventario general.xlsx");
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { a.remove(); URL.revokeObjectURL(url); } catch (e) {} }, 60000);
      if (typeof mostrarToast === "function") mostrarToast("✓ Excel listo: " + r.lineasInventario + " líneas de inventario y " + r.movimientos + " movimientos (" + r.desde + " al " + r.hasta + ").");
    } catch (e) { alert("No se pudo descargar: " + (e && e.message || e)); }
  }).withFailureHandler(function (e) {
    fin(); alert("No se pudo armar el Excel: " + (e && e.message || e));
  }).invResumenLayoutMovimientosApp({ deposito: dep });
}

