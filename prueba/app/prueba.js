/* Resguardo de la PRUEBA de Stock T24 en GitHub. Corre antes que todo lo demás.
 * 1) Guardado aparte: la prueba comparte dirección (github.io) con la app real, así que todo lo que guarda en el equipo
 *    lleva otro nombre. Nada de lo que se toque acá puede pasar a la app real, ni al revés.
 * 2) Solo lectura: al servidor pasan únicamente las consultas de la lista LEER. Todo lo demás se frena acá.
 */
(function () {
  'use strict';
  var P = 'PRUEBA_RO|', SP = Storage.prototype;
  window.T24_PRUEBA = true;

  // ---------- 1) Guardado aparte ----------
  var o = { get: SP.getItem, set: SP.setItem, del: SP.removeItem, key: SP.key, len: Object.getOwnPropertyDescriptor(SP, 'length').get };
  function mias(s) { var l = [], n = o.len.call(s); for (var i = 0; i < n; i++) { var k = o.key.call(s, i); if (k !== null && k.indexOf(P) === 0) l.push(k.slice(P.length)); } return l; }
  var LS = null; try { LS = window.localStorage; } catch (e) {}
  // La primera vez toma (solo copia) la sesión ya abierta en este equipo, para no pedir la clave ni sumar un dispositivo.
  if (LS && o.get.call(LS, P + '__inicio') === null) {
    ['T24_USUARIO_ACTIVO', 'T24_DEVICE_ID', 'T24_RELOGIN_VERSION', 'T24_ADMIN_DEPOSITO', 'T24_TEMA_ULTIMO'].forEach(function (k) { var v = o.get.call(LS, k); if (v !== null) o.set.call(LS, P + k, v); });
    for (var i = 0, ks = []; i < o.len.call(LS); i++) { var k0 = o.key.call(LS, i); if (/^T24_TEMA_/.test(k0)) ks.push(k0); }
    ks.forEach(function (k) { o.set.call(LS, P + k, o.get.call(LS, k)); });
    o.set.call(LS, P + '__inicio', '1');
  }
  SP.getItem = function (k) { return o.get.call(this, P + k); };
  SP.setItem = function (k, v) { return o.set.call(this, P + k, v); };
  SP.removeItem = function (k) { return o.del.call(this, P + k); };
  SP.key = function (n) { var l = mias(this); return n < l.length ? l[n] : null; };
  SP.clear = function () { var s = this; mias(s).forEach(function (k) { o.del.call(s, P + k); }); };
  Object.defineProperty(SP, 'length', { configurable: true, enumerable: true, get: function () { return mias(this).length; } });
  var claves = Object.keys; Object.keys = function (x) { return x instanceof Storage ? mias(x) : claves(x); };
  window.addEventListener('storage', function (e) { if (e.key !== null && e.key.indexOf(P) !== 0) e.stopImmediatePropagation(); else if (e.key) Object.defineProperty(e, 'key', { value: e.key.slice(P.length) }); }, true);
  if (window.IDBFactory) { var ab0 = IDBFactory.prototype.open; window.T24_BASE_CLASICA = function (n) { return ab0.call(indexedDB, n); }; var ab = IDBFactory.prototype.open, bo = IDBFactory.prototype.deleteDatabase; IDBFactory.prototype.open = function (n, v) { return v === undefined ? ab.call(this, P + n) : ab.call(this, P + n, v); }; IDBFactory.prototype.deleteDatabase = function (n) { return bo.call(this, P + n); }; }
  if (window.BroadcastChannel) { var BC = window.BroadcastChannel; window.BroadcastChannel = function (n) { return new BC(P + n); }; window.BroadcastChannel.prototype = BC.prototype; }

  // ---------- 2) Solo lectura ----------
  var LEER = {}; ('T24_apiResultado validarLoginApp validarSesionDispositivoApp usuariosConfigMiPerfilApp usuariosConfigListarApp listarUsuariosAccesoApp listarDispositivosAdminApp obtenerEstadoGlobalT24App obtenerPanelDiagnosticoConfigApp auditoriaObtenerCambiosApp buscarProductosMaestroJson obtenerProductoMaestroCompletoJson obtenerBaseDatosCompleta obtenerDatosArticuloMaestro codigosTruckBaseCompletaApp stockMenuConsultar obtenerEstadoLayoutColaborativoApp obtenerEstructuraLayout obtenerLayoutCambiosApp obtenerDatosIngresoRapidoEstructura layoutAdminObtenerApp layoutAdminDepositosApp layoutPosicionesDeshabilitadasApp froCapLeerNaveApp froCapDetalleApp buscarSkuFrentesEstiba obtenerLayoutFrentesEstiba prepararDatosFrentesEstiba consultarAnalisisFrescuraApp calcularResumenAjusteFrescuraApp consultarDetalleAjusteFrescuraApp obtenerEstadoBorradoresCompartidosApp obtenerBorradoresCompartidosApp obtenerDashboardCriticosPrincipal consultarRedBullVisual consultarRedBullStockDiarioWebHtml obtenerFechaCorteRoturaRedBullApp rbjPanelApp fefoObtenerConfigApp fefoObtenerCsvDescargaApp fefoEvolucionSemanalApp fefoCorreccionesApp kpiFefoPanelApp consultarHistoricoIngresosEgresos viajesObtenerDetalleApp listarEliminacionesHistoricoAdminApp consultarMovimientosProcesadosWeb obtenerOpcionesFiltrosMovimientosWeb movPalletsMovidosApp trazabilidadBuscarApp trazabilidadControlApp csaFotosApp csaCompararStockApp csaViajesCompararApp vpsListarApp vpsArchivosApp vpsAnalisisApp vpsDescargarArchivoApp obtenerInventarioFiltradoApp obtenerInventarioPreparadoDescargaApp obtenerCategoriasStockPositivoInventarioApp obtenerUltimosInventariosKpiWeb invSelObtenerApp listarRecuentosInventarioApp listarPendientesPorCodigoApp verPosicionesMultiplesInventarioApp validarCodigoInventarioApp pgnListarApp pgnHistoricoApp pgnResumenInventarioApp pendOpListarApp pendOpObtenerDetalleApp consultarPanelConfiabilidadWeb consultarPanelKpisApp consultarPanelKpisV2App consultarPanelKxmilWeb consultarKxmilInternasWebHtml kpiNotifListarApp kpiResumenMesApp kxmilCmqPanelApp ccObtenerEmailSugeridoApp ccObtenerInformeOperativoApp ccPermDatosApp ccpObtenerPanelApp ccVerTodoApp ccResEstadoApp consultarDerrameApp consultarEnvioRotura consultarPaletasSemanaApp rdsSalidasApp rmConsultarRoturasMenu rmEvidenciaConteosApp rmHistoricoFirmaApp rcoListaAdminApp rcoCatalogoPublico rcoEstadoEnvioPublico retirosConfigLeerApp retirosListarApp retirosCatalogoPublico retirosBuscarCodigoPublico listarConfigMailsReportes obtenerEstadoActualizacionApp sapExcelUltimoApp t24bEstadoApp t24bArchivosApp t24bCompararApp CO_bootControlApp CO_bootNovedadesApp CO_consultarCumplimientoAnualApp CO_consultarCumplimientoAnualRapidoApp CO_consultarCumplimientoApp CO_consultarCumplimientoRapidoApp CO_consultarHistoricoApp CO_consultarNovedadesApp CO_detalleNovedadApp CO_detalleRegistroApp CO_detalleUltimoExtintorApp CO_detallesRegistrosApp CO_estadoExtintoresApp CO_gestionAutoDetalleApp CO_mapaExtintoresApp CO_mapaPlagasApp CO_precargaControlApp CO_publicoBootApp coAutoChecklistResumenApp GP_obtenerUrlPortalApp authLoginPrecarga authLoginSsoPrecarga authRestaurarSesion portalInicioModulo portalCapacitacionesModulo portalDocumentosModulo portalEstadoCambios portalNotificacionesModulo portalSolicitudesModulo portalAdminDashboard portalBuscarHorarioHe adminDatos adminLegajos aprobacionesListar calendarioListar capAdminListar capAdminObtener capHistorico configNotificacionesObtener seguridadListar publicHeBuscar controlLlamadas fotoStockResumenApp resumenMesExtraApp resumenOcupacionApp resumenPdfApp resumenDestinatariosApp aeViajesApp aeListaApp medPanelApp critAccionListarApp revListarApp revGenteApp ccResEstadoApp cambiarClavePropiaApp').split(' ').forEach(function (f) { LEER[f] = 1; });
  // Avisos internos que la app manda sola: se descartan sin mostrar nada.
  var CALLAR = /^(auditoriaRegistrarLoteApp|T24_apiRegistrarErroresApk|registrarErrorCliente|portalMantenimientoLigero|portalNotificacionesAbrir|guardarBorradoresCompartidosApp|retirosVistoApp|kpiNotifMarcarApp|t24IncidenciaRegistrarApp|rbjArranqueApp|cerrarSesionDispositivoPropiaApp)$/;
  var MSJ = '🔒 Prueba en solo lectura: esta acción no se guardó ni se envió.';
  window.T24_PRUEBA_FRENADAS = [];
  function resp(x) { return Promise.resolve(new Response(JSON.stringify(x), { status: 200, headers: { 'Content-Type': 'application/json' } })); }
  var f0 = window.fetch;
  window.fetch = function (url, op) {
    var u = String((url && url.url) || url || '');
    if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(u)) return f0.apply(this, arguments);
    var q = null; try { q = JSON.parse(String((op && op.body) || '')); } catch (e) {}
    var fn = q && String(q.fn || ''), real = fn === 'portalRpc' ? String((q.args || [])[0] || '') : fn === 't24BajarDiferenciasApp' ? String(((q.args || [])[0] || {}).fn || '') : fn;
    // La app nueva puede guardar lo que figura en su lista (web/app/guarda.js). Ninguna otra pantalla de prueba la tiene.
    var guarda = !!(q && q.guarda === 1 && window.T24_GUARDA && window.T24_GUARDA[fn]);
    if (!guarda && (!fn || !LEER[real])) {
      window.T24_PRUEBA_FRENADAS.push(real);
      if (CALLAR.test(real)) return resp({ ok: true, r: fn === 'portalRpc' ? { __gpRpc: true, serverMs: 0, data: { status: 'OK' } } : { status: 'OK', confirmados: [] } });
      aviso(); return resp({ ok: false, error: MSJ });
    }
    if (!guarda && fn === 'obtenerEstadoGlobalT24App' && q.args && q.args[0]) {
      var r = q.args[0];
      ['auditoriaLlamadas', 'auditoriaEventos', 'viajesCambiosLocales', 'viajesOperacionesLocales', 'viajesIncidenciasLocales'].forEach(function (c) { delete r[c]; });
      ['borradoresFrescura', 'borradoresInventario'].forEach(function (c) { if (r[c] && Array.isArray(r[c].items)) r[c].items = []; });
      op = Object.assign({}, op, { body: JSON.stringify(q) });
    }
    var p = f0.call(this, url, op);
    // El Portal se abre en su pantalla de GitHub, con el pase después del # para que no viaje.
    if (fn === 'GP_obtenerUrlPortalApp') p = p.then(function (x) { return x.json(); }).then(function (d) {
      if (d && d.r && d.r.url) d.r.url = new URL('../portal/', window.T24_PRUEBA_BASE || location.href).href + '#sso=' + encodeURIComponent(new URL(d.r.url).searchParams.get('sso') || '');
      return new Response(JSON.stringify(d), { status: 200 });
    });
    return p;
  };
  if (navigator.sendBeacon) navigator.sendBeacon = function () { return false; };

  // ---------- Cartel ----------
  function chapa() {
    if (window.top !== window || window.T24_REAL || !document.body || document.getElementById('t24Prueba')) return;
    var d = document.createElement('div'); d.id = 't24Prueba'; d.textContent = '🧪 PRUEBA · solo lectura';
    d.style.cssText = 'position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:2147483000;background:#b45309;color:#fff;font:700 12px system-ui,sans-serif;padding:5px 12px;border-radius:999px;pointer-events:none;opacity:.93;white-space:nowrap';
    document.body.appendChild(d);
  }
  var ta; function aviso() { chapa(); var d = document.getElementById('t24Prueba'); if (!d) return; d.textContent = '🔒 No se guardó: es una prueba'; clearTimeout(ta); ta = setTimeout(function () { d.textContent = '🧪 PRUEBA · solo lectura'; }, 4000); }
  document.addEventListener('DOMContentLoaded', chapa); setTimeout(chapa, 1500);
})();
