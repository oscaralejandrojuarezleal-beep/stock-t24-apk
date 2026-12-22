
/* 14/12/2026 · Enviar Layout, destinatarios solo del JSON.
   16/12/2026 · Sale siempre el layout real: primero se envían los movimientos pendientes de este equipo y el servidor usa
   el Layout central del momento. Solo si no llegan a entrar se manda el layout de la pantalla, con aviso. */
(function () {
  if (window.__layoutEnvioLocal) return; window.__layoutEnvioLocal = true;
  function ordenClaves(obj) {
    var ks = Object.keys(obj || {}).filter(function (k) { return k !== '_orden'; });
    var ord = Array.isArray(obj && obj._orden) ? obj._orden.map(String) : [];
    return ks.sort(function (a, b) {
      var ia = ord.indexOf(a), ib = ord.indexOf(b);
      if (ia >= 0 || ib >= 0) return (ia < 0 ? 1e9 : ia) - (ib < 0 ? 1e9 : ib);
      return String(a).localeCompare(String(b), 'es', { numeric: true });
    });
  }
  async function layoutLocal(dep) {
    var activo = String(typeof obtenerDepositoActivo === 'function' ? obtenerDepositoActivo() : '').trim().toUpperCase();
    if (activo === dep && typeof dbLayout !== 'undefined' && dbLayout && typeof dbLayout === 'object' && Object.keys(dbLayout).length) return dbLayout;
    if (typeof leerLayoutLocalDeposito === 'function') return await leerLayoutLocalDeposito(dep);
    return null;
  }
  function filasDe(layout) {
    var out = [];
    ordenClaves(layout).forEach(function (nave) {
      var oN = layout[nave]; if (!oN || typeof oN !== 'object') return;
      ordenClaves(oN).forEach(function (pasillo) {
        var oP = oN[pasillo]; if (!oP || typeof oP !== 'object') return;
        ordenClaves(oP).forEach(function (posicion) {
          var lineas = (Array.isArray(oP[posicion]) ? oP[posicion] : []).filter(function (a) { return a && String(a.codigo || '').trim(); });
          // 16/12/2026: las posiciones vacías también van al PDF y al Excel.
          if (!lineas.length) { out.push({ nave: nave, pasillo: pasillo, posicion: posicion, codigo: '', vacia: true }); return; }
          lineas.forEach(function (a) {
            out.push({ nave: nave, pasillo: pasillo, posicion: posicion, codigo: String(a.codigo).trim(),
              descripcion: a.descripcion || '', vencimiento: a.vencimiento || a.vencimientoClave || '',
              bultosPorPallet: a.cantPorPallet || a.bultosPorPallet || '', lote: a.lote || '',
              pallets: a.cantPallets || a.pallets || 0, bultos: a.bultos || 0, totalBultos: a.totalBultos || 0, categoria: a.categoria || '' });
          });
        });
      });
    });
    return out;
  }
  async function quedanPendientes(dep, avisar) {
    avisar = avisar || function (m) { layoutAdminSetEstado_(m, ''); };
    var hay = async function () { return typeof layoutTienePendientesLocales_ === 'function' && await layoutTienePendientesLocales_(dep); };
    if (!(await hay())) return false;
    avisar('Enviando movimientos pendientes de este equipo...');
    if (typeof programarSincronizacionAutomaticaOffline_ === 'function') programarSincronizacionAutomaticaOffline_(100);
    var limite = Date.now() + 25000;
    while (Date.now() < limite) {
      await new Promise(function (ok) { setTimeout(ok, 1000); });
      if (!(await hay())) return false;
    }
    return true;
  }
  // Pedido para el servidor con el layout real: { deposito } o, si el equipo no pudo enviar lo suyo, también sus filas.
  window.layoutPedidoActual_ = async function (dep, avisar) {
    var sinEnviar = await quedanPendientes(dep, avisar), req = { deposito: dep };
    if (sinEnviar) {
      var layout = await layoutLocal(dep);
      req.filas = layout ? filasDe(layout) : [];
      if (!req.filas.some(function (f) { return f.codigo; })) throw new Error('hay movimientos sin enviar y no se pudo leer el layout de este equipo. Probá de nuevo en un minuto.');
    }
    return { req: req, sinEnviar: sinEnviar };
  };
  window.layoutAdminEnviarPdf_ = async function () {
    var dep = String((document.getElementById('laDeposito') || {}).value || '').trim().toUpperCase();
    var btn = document.getElementById('btnLayoutEnviarPdf');
    if (dep !== 'CAMPANA' && dep !== 'ESCOBAR 2') { layoutAdminSetEstado_('Elegí CAMPANA o ESCOBAR 2.', 'error'); return; }
    if (!(await t24Confirmar('¿Enviar el Layout actual de ' + dep + ' a los destinatarios configurados?'))) return;
    var fin = function () { if (btn) { btn.disabled = false; btn.innerText = '📧 Enviar Layout'; } };
    if (btn) { btn.disabled = true; btn.innerText = '⏳ Enviando...'; }
    try {
      var pedido = await layoutPedidoActual_(dep), req = pedido.req, sinEnviar = pedido.sinEnviar;
      layoutAdminSetEstado_('Generando y enviando Layout completo de ' + dep + '...', '');
      google.script.run.withSuccessHandler(function (res) {
        fin();
        if (!res || res.status !== 'OK') { layoutAdminSetEstado_(res && res.message ? res.message : 'No se pudo enviar el Layout.', 'error'); return; }
        layoutAdminSetEstado_((res.message || 'Layout enviado.') + (sinEnviar ? ' Atención: este equipo tiene movimientos sin enviar; pueden faltar cambios de otros equipos.' : ''), 'ok');
      }).withFailureHandler(function (err) { fin(); layoutAdminSetEstado_('Error enviando Layout: ' + (err && err.message ? err.message : err), 'error'); })
        .layoutPdfEnviarFilasApp(req);
    } catch (e) { fin(); layoutAdminSetEstado_('Error armando el Layout: ' + (e && e.message ? e.message : e), 'error'); }
  };
})();

