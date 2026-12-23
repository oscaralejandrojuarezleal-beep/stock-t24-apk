
// 14/11/2026 — Botón para juntar los archivos viejos ya usados en la carpeta BORRAR (Mi unidad). No borra nada.
window.t24LimpiezaArchivosViejos_ = async function () {
  if(false&&typeof esAdmin === "function" && !esAdmin()) { alert("Solo ADMIN."); return; }
  var estado = document.getElementById("estadoActualizacionTaco"), btn = document.getElementById("btnLimpiezaArchivosViejos");
  var ctx = typeof t24ContextoSesionDispositivo_ === "function" ? t24ContextoSesionDispositivo_() : null;
  function ui(clase, t) { if (!estado) { alert(t); return; } estado.className = "alert " + clase + " border small"; estado.classList.remove("d-none"); estado.style.whiteSpace = "pre-line"; estado.innerText = t; }
  function run(accion) { return new Promise(function (ok, mal) { google.script.run.withSuccessHandler(ok).withFailureHandler(mal).limpiezaArchivosViejosApp({ ctx: ctx, accion: accion }); }); }
  if (btn) btn.disabled = true;
  ui("alert-warning", "⏳ Buscando archivos viejos ya usados (TACO, exportaciones, CSV, respaldos)...");
  try {
    var v = await run("ver");
    if (!v || v.status !== "OK") throw new Error(v && v.message || "Sin respuesta.");
    if (!v.archivos) { ui("alert-success", "✅ No hay archivos viejos para mover."); if (btn) btn.disabled = false; return; }
    var det = Object.keys(v.porMotivo || {}).map(function (k) { return "• " + k + ": " + v.porMotivo[k].archivos + " (" + v.porMotivo[k].mb + " MB)"; }).join("\n");
    var si = await t24Confirmar("Encontré " + v.archivos + " archivo(s), " + v.mb + " MB:\n\n" + det + "\n\nSe mueven a la carpeta BORRAR de Mi unidad (no se borran). Lo de los últimos 7 días no se toca y quedan los 3 respaldos de importación más nuevos.", { titulo: "Archivos viejos", si: "Mover a BORRAR", no: "Cancelar" });
    if (!si) { ui("alert-light", "Cancelado. No se movió nada."); if (btn) btn.disabled = false; return; }
    var total = 0, r;
    do {
      ui("alert-warning", "⏳ Moviendo a BORRAR... (" + total + " listos)");
      r = await run("mover");
      if (!r || (r.status !== "OK" && r.status !== "SIGUE")) throw new Error(r && r.message || "Sin respuesta.");
      total += Number(r.movidos || 0);
    } while (r.status === "SIGUE" && Number(r.movidos || 0) > 0);
    ui("alert-success", "✅ " + total + " archivo(s) movidos a la carpeta BORRAR.\nEntrá a Mi unidad > BORRAR, revisalos y borralos." + (r.errores && r.errores.length ? "\n\nNo se pudieron mover: " + r.errores.join(" · ") : ""));
  } catch (e) { ui("alert-danger", "❌ " + (e && e.message ? e.message : e)); }
  if (btn) btn.disabled = false;
};
(function () {
  var n = 0;
  (function poner() {
    var t = document.getElementById("btnActualizarTaco");
    if (!t) { if (n++ < 120) setTimeout(poner, 500); return; }
    if (document.getElementById("btnLimpiezaArchivosViejos")) return;
    var b = document.createElement("button");
    b.id = "btnLimpiezaArchivosViejos"; b.type = "button"; b.className = "btn btn-outline-secondary btn-sm fw-bold ms-1";
    b.innerText = "🧹 Archivos viejos → BORRAR"; b.onclick = function () { window.t24LimpiezaArchivosViejos_(); };
    t.insertAdjacentElement("afterend", b);
  })();
})();

