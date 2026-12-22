
(function () {
  var ultima = 0, depUlt = "";
  function aplicar(hay) {
    document.body.classList.toggle("t24-rev-visible", !!hay);
    try {
      if (typeof VPS_MENUS_OCULTOS_ !== "undefined") {
        if (hay) delete VPS_MENUS_OCULTOS_["revisiones-inventario"];
        else VPS_MENUS_OCULTOS_["revisiones-inventario"] = "menuItemRevisionesInventario";
      }
    } catch (e) {}
  }
  function revisar(forzar) {
    if (typeof usuarioActivo === "undefined" || !usuarioActivo || typeof google === "undefined" || !google.script || !google.script.run) return;
    if (typeof usuarioPuede === "function" && !usuarioPuede("INVENTARIOS")) { aplicar(false); return; }
    if (typeof estaOperativoOnline === "function" && !estaOperativoOnline()) return;
    var dep = typeof obtenerDepositoActivo === "function" ? String(obtenerDepositoActivo() || "") : "";
    if (!forzar && dep === depUlt && Date.now() - ultima < 5 * 60000) return;
    ultima = Date.now(); depUlt = dep;
    google.script.run.withSuccessHandler(function (r) {
      aplicar(!!(r && r.status === "OK" && Array.isArray(r.recuentos) && r.recuentos.length));
    }).withFailureHandler(function () {}).listarRecuentosInventarioApp({ deposito: dep });
  }
  setTimeout(function () { revisar(true); }, 15000);
  setInterval(function () { revisar(false); }, 60000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) revisar(false); });
  document.addEventListener("change", function (e) { if (e.target && e.target.id === "cmbDepositoAdmin") setTimeout(function () { revisar(true); }, 300); });
})();

