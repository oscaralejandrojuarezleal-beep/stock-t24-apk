



(function () {
  if (window.__t24EspejoBorradores) return; window.__t24EspejoBorradores = true;
  var tInv = null, tAf = null, invPend = false;
  function editandoInv() { try { return typeof bwcVistaTieneEdicionActiva_ === "function" && bwcVistaTieneEdicionActiva_("INVENTARIOS"); } catch (e) { return false; } }
  function refrescarInv() {
    tInv = null;
    if (editandoInv()) { invPend = true; return; }
    invPend = false;
    try { if (typeof bwcRefrescarVistaTrasCambioRemoto_ === "function") bwcRefrescarVistaTrasCambioRemoto_("INVENTARIOS"); } catch (e) { console.warn("Espejo Inventarios:", e); }
  }
  function refrescarAf() { tAf = null; try { if (typeof bwcRefrescarVistaTrasCambioRemoto_ === "function") bwcRefrescarVistaTrasCambioRemoto_("ANALISIS_FRESCURA"); } catch (e) { console.warn("Espejo Frescura:", e); } }
  window.addEventListener("storage", function (e) {
    var k = e && e.key; if (typeof k !== "string") return;
    if (k.indexOf("T24_INV_BORRADOR_") === 0) { if (!tInv) tInv = setTimeout(refrescarInv, 120); return; }
    if (k.indexOf("T24_AF_BORRADOR_") === 0) { if (!tAf) tAf = setTimeout(refrescarAf, 120); }
  });
  document.addEventListener("focusout", function () { setTimeout(function () { if (invPend && !editandoInv()) refrescarInv(); }, 40); }, true);
})();

