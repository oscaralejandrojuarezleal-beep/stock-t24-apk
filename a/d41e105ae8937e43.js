
/* 16/12/2026 · Descargar Excel + layout: resumen por código + layout real del momento (posición + código + lote, con vacías).
   No hace falta preparar ni resetear nada, y no toca el análisis de inventario. */
async function invDescargarLayoutAhora() {
  var dep = String(invLeerDepositoSeleccionado() || "").trim().toUpperCase();
  if (dep !== "CAMPANA" && dep !== "ESCOBAR 2") { alert("Elegí CAMPANA o ESCOBAR 2 arriba."); return; }
  var btn = document.getElementById("btnInvLayoutAhora"), txt = btn ? btn.innerHTML : "";
  var avisar = function (m) { if (btn) { btn.disabled = true; btn.innerHTML = "⏳ " + m; } };
  var fin = function () { if (btn) { btn.disabled = false; btn.innerHTML = txt; } };
  avisar("Armando layout de " + dep + "…");
  try {
    var pedido = await layoutPedidoActual_(dep, avisar);
    avisar("Armando layout de " + dep + "…");
    google.script.run.withSuccessHandler(function (r) {
      fin();
      if (!r || r.status !== "OK" || !r.base64) { alert((r && r.message) || "No se pudo armar el Excel."); return; }
      try {
        var bin = atob(r.base64), bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        var url = URL.createObjectURL(new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })), a = document.createElement("a");
        a.href = url; a.setAttribute("download", r.nombre);
        document.body.appendChild(a); a.click();
        setTimeout(function () { try { a.remove(); URL.revokeObjectURL(url); } catch (e) {} }, 60000);
        if (pedido.sinEnviar) alert("Layout descargado con lo que ves en este equipo: tiene movimientos sin enviar y pueden faltar cambios de otros equipos.");
        else if (typeof mostrarToast === "function") mostrarToast("✓ Layout actual de " + dep + ": " + r.conStock + " filas con stock y " + r.vacias + " vacías.");
      } catch (e) { alert("No se pudo descargar: " + (e && e.message || e)); }
    }).withFailureHandler(function (e) { fin(); alert("No se pudo armar el Excel: " + (e && e.message || e)); }).layoutDescargarAhoraApp(pedido.req);
  } catch (e) { fin(); alert("No se pudo armar el layout: " + (e && e.message || e)); }
}

