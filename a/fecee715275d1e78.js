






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

