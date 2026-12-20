



var dbLocal = window.dbLocal || null;





var promesaBaseLocal =
  window.promesaBaseLocal || null;

window.T24_LAYOUT_POS_LOCAL_ = window.T24_LAYOUT_POS_LOCAL_ || {};





window.addEventListener(
  "online",
  function() {
    actualizarEstadoOfflineVisual();

    programarSincronizacionAutomaticaOffline_(
      250
    );

    if (
      typeof bwcEnviarColaCompartida_ ===
        "function"
    ) {
      setTimeout(
        bwcEnviarColaCompartida_,
        150
      );
    }

    if (
      typeof bwcVerificarCambiosCompartidosActivos_ ===
        "function"
    ) {
      setTimeout(
        bwcVerificarCambiosCompartidosActivos_,
        500
      );
    }
  }
);

window.addEventListener(
  "offline",
  function() {
    actualizarEstadoOfflineVisual();
  }
);

document.addEventListener(
  "visibilitychange",
  function() {
    if (
      document.hidden ||
      !estaOperativoOnline()
    ) {
      return;
    }

    programarSincronizacionAutomaticaOffline_(
      300
    );

    if (
      typeof bwcEnviarColaCompartida_ ===
        "function"
    ) {
      setTimeout(
        bwcEnviarColaCompartida_,
        150
      );
    }

    if (
      typeof bwcVerificarCambiosCompartidosActivos_ ===
        "function"
    ) {
      setTimeout(
        bwcVerificarCambiosCompartidosActivos_,
        450
      );
    }
  }
);

document.addEventListener(
  "DOMContentLoaded",
  function() {
    if (
      typeof actualizarEstadoOfflineVisual ===
        "function"
    ) {
      actualizarEstadoOfflineVisual();
    }

    if (
      typeof bwcIniciarMonitorCompartido_ ===
        "function"
    ) {
      bwcIniciarMonitorCompartido_();
    }

    if (
      estaOperativoOnline()
    ) {
      programarSincronizacionAutomaticaOffline_(
        1200
      );
    }
  },
  {
    once: true
  }
);

