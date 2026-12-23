
// 08/12/2026: INVENTARIOS ENTRE PESTAÑAS. Si en una pestaña quedaba el cursor en un casillero (Pend., Stock corr.,
// comentario), esa pestaña "estaba editando" para siempre: los cambios que llegaban de la otra se descartaban
// (sólo se guardaban para después los paquetes completos) y nunca aparecían.
//  · una pestaña que no está al frente no está editando: aplica los cambios al instante;
//  · si de verdad estás escribiendo, los cambios esperan en una cola (no se pierden) y se aplican al salir del casillero;
//  · al volver a una pestaña se redibuja la tabla con lo último guardado.
(function () {
  if (window.__invGlobalColaFix) return; window.__invGlobalColaFix = true;
  var edOrig = window.bwcVistaTieneEdicionActiva_;
  if (typeof edOrig === "function") {
    window.bwcVistaTieneEdicionActiva_ = function () {
      try { if (typeof document.hasFocus === "function" && !document.hasFocus()) return false; } catch (e) {}
      return edOrig.apply(this, arguments);
    };
  }
  var apOrig = window.invGlobalAplicarDatos_;
  if (typeof apOrig !== "function") return;
  var cola = [];
  function editando() { try { return typeof bwcVistaTieneEdicionActiva_ === "function" && bwcVistaTieneEdicionActiva_("INVENTARIOS"); } catch (e) { return false; } }
  function aplicarCola() {
    if (!cola.length) return false;
    var lista = cola; cola = [];
    lista.forEach(function (x) { try { apOrig(x); } catch (e) { console.warn("Inventarios: no se pudo aplicar un cambio en espera", e); } });
    return true;
  }
  window.invGlobalAplicarDatos_ = function (res) {
    if (res && res.status === "OK" && editando()) {
      cola.push(Object.assign({}, res, { ackCambios: false, envioId: "", conflicto: false }));
      if (cola.length > 60) cola.shift();
      return;
    }
    aplicarCola();
    return apOrig.apply(this, arguments);
  };
  function redibujar() {
    try {
      var sec = typeof seccionActiva !== "undefined" ? String(seccionActiva || "") : "";
      if (sec === "inventarios" && Array.isArray(invDatosActuales) && invDatosActuales.length && typeof invRenderTabla === "function" && !editando()) invRenderTabla(invDatosActuales);
    } catch (e) {}
  }
  function alSalir() { setTimeout(function () { if (!editando()) aplicarCola(); }, 30); }
  function alVolver() { setTimeout(function () { if (document.hidden || editando()) return; if (!aplicarCola()) redibujar(); }, 60); }
  document.addEventListener("focusout", alSalir, true);
  window.addEventListener("blur", alSalir);
  window.addEventListener("focus", alVolver);
  document.addEventListener("visibilitychange", function () { if (document.hidden) alSalir(); else alVolver(); });
})();

