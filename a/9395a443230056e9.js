
// 08/12/2026: SELECCIÓN DE CÓDIGOS CENTRALIZADA. Antes quedaba sólo en el navegador (cada link y cada equipo
// tenía la suya). Ahora la guarda el servidor por depósito y todos los links, pestañas, PC y tablet muestran la misma:
//  · cada cambio (tildar, destildar, limpiar, preparar) se sube al servidor;
//  · cada 20 s (y al volver a la pestaña) se trae la del servidor si cambió;
//  · entre pestañas del mismo link se refleja al instante;
//  · la primera vez manda la del link de GitHub (es el que predomina); los otros links adoptan esa.
//  · cambiar filtros ya no borra la selección (si no, una pestaña con otros filtros la borraba para todos).
(function () {
  if (window.__invSelCentral) return; window.__invSelCentral = true;
  if (typeof invSelGuardar_ !== "function" || typeof invSelLeer_ !== "function") return;
  var esGithub = /github\.io$/i.test(location.hostname);
  var guardarOrig = invSelGuardar_, limpiarOrig = window.invLimpiarSeleccionInventario_;
  var timer = null, subiendo = false, otraVez = false, cambiosSinSubir = false, trayendo = false;
  function dep() { try { return String(invSelDep_() || "").trim().toUpperCase(); } catch (e) { return ""; } }
  function revKey(d) { return "T24_INV_SELECCION_REV_" + d; }
  function leerRev(d) { try { return Number(localStorage.getItem(revKey(d))) || 0; } catch (e) { return 0; } }
  function usuario() { try { var u = window.usuarioActivo || {}; return String(u.usuario || u.nombre || u.id || ""); } catch (e) { return ""; } }
  function run(fn, req) { return new Promise(function (ok, mal) { try { google.script.run.withSuccessHandler(ok).withFailureHandler(mal)[fn](req); } catch (e) { mal(e); } }); }
  function refrescarVista() {
    try { if (typeof invSelRestaurarChecks_ === "function") invSelRestaurarChecks_(); } catch (e) {}
    try { if (typeof invSelActualizarBotones_ === "function") invSelActualizarBotones_(); } catch (e) {}
  }
  function adoptar(d, r) {
    var arr = Array.isArray(r.codigos) ? r.codigos.map(String) : [];
    try { localStorage.setItem("T24_INV_SELECCION_" + d, JSON.stringify(arr)); localStorage.setItem(revKey(d), String(Number(r.rev) || 0)); } catch (e) {}
    if (dep() === d) refrescarVista();
  }
  function subir(inicial) {
    var d = dep(); if (!d) return;
    if (subiendo) { otraVez = true; return; }
    subiendo = true;
    run("invSelGuardarApp", { deposito: d, codigos: invSelLeer_(), usuario: usuario(), inicial: inicial === true }).then(function (r) {
      if (!r || r.status !== "OK") throw new Error(r && r.message || "sin respuesta");
      if (r.yaExistia) adoptar(d, r); else { try { localStorage.setItem(revKey(d), String(r.rev)); } catch (e) {} }
      if (!otraVez) cambiosSinSubir = false;
    }).catch(function (e) { console.warn("Selección de inventario: no se pudo guardar en el servidor, se reintenta.", e); setTimeout(function () { if (cambiosSinSubir) subir(false); }, 15000); })
      .then(function () { subiendo = false; if (otraVez) { otraVez = false; subir(false); } });
  }
  function programarSubida() { cambiosSinSubir = true; clearTimeout(timer); timer = setTimeout(function () { timer = null; subir(false); }, 400); }
  window.invSelGuardar_ = function (arr) { var r = guardarOrig.apply(this, arguments); programarSubida(); return r; };
  if (typeof limpiarOrig === "function") {
    window.invLimpiarSeleccionInventario_ = async function () { var antes = invSelLeer_().length; var r = await limpiarOrig.apply(this, arguments); if (antes && !invSelLeer_().length) programarSubida(); return r; };
  }
  window.invAsegurarSeleccionDeVistaActual_ = function (f) {
    var firmaNueva = invSelFirmaFiltro_(f), firmaVieja = localStorage.getItem(invSelKeyFiltro_()) || "";
    if (firmaVieja && firmaVieja !== firmaNueva) { try { invReportePreparadoVigente = false; invReportePreparadoFirmaFiltros = ""; } catch (e) {} }
    try { localStorage.setItem(invSelKeyFiltro_(), firmaNueva); } catch (e) {}
  };
  function traer() {
    var d = dep(); if (!d || trayendo || !window.usuarioActivo || cambiosSinSubir || subiendo) return;
    trayendo = true; var rev = leerRev(d);
    run("invSelObtenerApp", { deposito: d, rev: rev }).then(function (r) {
      if (!r || r.status !== "OK") return;
      if (!r.existe) { if (esGithub) subir(true); return; }
      if (r.sinCambios || cambiosSinSubir || subiendo) return;
      if ((Number(r.rev) || 0) !== rev) adoptar(d, r);
    }).catch(function () {}).then(function () { trayendo = false; });
  }
  window.addEventListener("storage", function (e) {
    if (e && typeof e.key === "string" && e.key.indexOf("T24_INV_SELECCION_") === 0 && e.key.indexOf("_FILTRO_") < 0 && e.key.indexOf("_REV_") < 0) refrescarVista();
  });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) traer(); });
  setTimeout(traer, 3000);
  setInterval(function () { if (!document.hidden) traer(); }, 20000);
  window.t24InvSelTraer = traer;
})();

