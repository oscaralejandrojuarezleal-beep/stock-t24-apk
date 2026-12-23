
// 29/11/2026 (v2) — Histórico de roturas guardado en el equipo.
// - Al abrir la app se lee lo guardado (no espera al login).
// - Entrar al menú o tocar "Actualizar": primero se pregunta solo la "firma" (fecha de modificación de los Excel
//   de Campana y Escobar 2). Si no cambió, se muestra lo guardado al instante. Si cambió, se baja de nuevo.
// - Una vez cada 12 h se baja completo igual (por las operativas Red Bull que se suman solas).
// - Al guardar bultos rotos desde la app, se actualiza lo guardado sin volver a bajar todo.
(function () {
  var DB = "t24-cache-local", ST = "kv", CLAVE = "rm_historico_v1", REFRESCO_MS = 12 * 3600000;
  var firmaGuardada = "", ultimoChequeo = 0, chequeando = null;
  function abrir() { return new Promise(function (ok, mal) { var r = indexedDB.open(DB, 1); r.onupgradeneeded = function () { r.result.createObjectStore(ST); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { mal(r.error); }; }); }
  function leer() { return abrir().then(function (db) { return new Promise(function (ok) { var q = db.transaction(ST).objectStore(ST).get(CLAVE); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; }); }).catch(function () { return null; }); }
  function guardar(v) { return abrir().then(function (db) { return new Promise(function (ok) { var tx = db.transaction(ST, "readwrite"); tx.objectStore(ST).put(v, CLAVE); tx.oncomplete = function () { ok(true); }; tx.onerror = function () { ok(false); }; }); }).catch(function () { return false; }); }
  function firma() { return new Promise(function (ok) { try { google.script.run.withSuccessHandler(function (r) { ok(r && r.status === "OK" ? r.firma : ""); }).withFailureHandler(function () { ok(""); }).rmHistoricoFirmaApp(); } catch (e) { ok(""); } }); }
  function guardarActual() { if (Array.isArray(window.RM_BASE_)) return guardar({ rows: RM_BASE_, ts: RM_BASE_TS_ || Date.now(), firma: firmaGuardada }); return Promise.resolve(false); }
  function seccionVisible() { var s = document.getElementById("sec-historico-roturas"); return !!(s && s.classList.contains("activa")); }
  function mostrar() { try { if (seccionVisible() && typeof rmFiltrarLocal_ === "function") rmFiltrarLocal_(); } catch (e) {} }
  function estado(tipo, txt) { try { if (typeof rmSetEstadoHistorico_ === "function") rmSetEstadoHistorico_(tipo, txt); } catch (e) {} }

  // 1) Lectura de lo guardado apenas abre la app.
  var cargaLocal = new Promise(function (ok) {
    var n = 0;
    (function esperar() {
      if (typeof RM_BASE_ === "undefined") { if (n++ < 200) return setTimeout(esperar, 150); return ok(); }
      if (Array.isArray(RM_BASE_)) return ok();
      leer().then(function (c) {
        if (c && Array.isArray(c.rows) && !Array.isArray(RM_BASE_)) { RM_BASE_ = c.rows; RM_BASE_TS_ = c.ts || 0; firmaGuardada = c.firma || ""; mostrar(); }
        ok();
      });
    })();
  });

  // 2) La bajada completa pasa siempre por acá: si lo guardado sigue igual, no se baja nada.
  var n1 = 0;
  (function engancharBaja() {
    if (typeof window.rmBuscarRoturasMenu !== "function") { if (n1++ < 400) setTimeout(engancharBaja, 300); return; }
    if (window.rmBuscarRoturasMenu.__cache2) return;
    var orig = window.rmBuscarRoturasMenu;
    function bajarCompleto(self, args) {
      var antes = RM_BASE_TS_, r = orig.apply(self, args), k = 0;
      (function esperar() {
        if (RM_BASE_TS_ !== antes && Array.isArray(RM_BASE_)) { firma().then(function (f) { firmaGuardada = f || firmaGuardada; guardarActual(); }); return; }
        if (k++ < 400) setTimeout(esperar, 500);
      })();
      return r;
    }
    window.rmBuscarRoturasMenu = function () {
      var self = this, args = arguments;
      if (typeof rmHistoricoCargando !== "undefined" && rmHistoricoCargando) return;
      return cargaLocal.then(function () {
        if (!Array.isArray(RM_BASE_) || !firmaGuardada) return bajarCompleto(self, args);
        mostrar();
        estado("INFO", "Revisando si hay roturas nuevas...");
        return firma().then(function (f) {
          var viejo = Date.now() - Number(RM_BASE_TS_ || 0) > REFRESCO_MS;
          if (f && f === firmaGuardada && !viejo) { mostrar(); estado("OK", "Sin cambios en los Excel de roturas: se muestra lo guardado en este equipo."); return; }
          if (!f && !viejo) { mostrar(); estado("INFO", "No se pudo revisar si hay cambios. Se muestra lo guardado en este equipo."); return; }
          return bajarCompleto(self, args);
        });
      });
    };
    window.rmBuscarRoturasMenu.__cache2 = true;
    window.rmBuscarRoturasMenu.__cache = true;
  })();

  // 3) Al entrar al menú (venga de donde venga): se muestra lo guardado y se revisa la firma en segundo plano.
  function alEntrar() {
    cargaLocal.then(function () {
      if (!Array.isArray(RM_BASE_)) return;
      mostrar();
      if (Date.now() - ultimoChequeo < 60000 || chequeando) return;
      ultimoChequeo = Date.now();
      chequeando = firma().then(function (f) {
        chequeando = null;
        var viejo = Date.now() - Number(RM_BASE_TS_ || 0) > REFRESCO_MS;
        if (((f && f !== firmaGuardada) || viejo) && typeof rmHistoricoCargando !== "undefined" && !rmHistoricoCargando && !Object.keys(window.rmCambiosPendientes || {}).length) window.rmBuscarRoturasMenu();
      });
    });
  }
  var n2 = 0;
  (function observar() {
    var sec = document.getElementById("sec-historico-roturas");
    if (!sec) { if (n2++ < 200) setTimeout(observar, 300); return; }
    new MutationObserver(function () { if (sec.classList.contains("activa")) alEntrar(); }).observe(sec, { attributes: true, attributeFilter: ["class"] });
    if (sec.classList.contains("activa")) alEntrar();
  })();

  // 4) Guardar bultos rotos desde la app: lo guardado se actualiza con la firma nueva (no hace falta bajar todo).
  var n3 = 0;
  (function engancharGuardar() {
    if (typeof window.rmGuardarCambiosHistorico_ !== "function") { if (n3++ < 400) setTimeout(engancharGuardar, 300); return; }
    if (window.rmGuardarCambiosHistorico_.__cache2) return;
    var orig = window.rmGuardarCambiosHistorico_;
    window.rmGuardarCambiosHistorico_ = function () {
      var habia = Object.keys(window.rmCambiosPendientes || {}).length, r = orig.apply(this, arguments), k = 0;
      if (habia) (function esperar() {
        var quedan = Object.keys(window.rmCambiosPendientes || {}).length;
        if (quedan < habia) { firma().then(function (f) { if (f) firmaGuardada = f; guardarActual(); }); return; }
        if (k++ < 240) setTimeout(esperar, 500);
      })();
      return r;
    };
    window.rmGuardarCambiosHistorico_.__cache2 = true;
  })();

  document.addEventListener("visibilitychange", function () { if (document.hidden) guardarActual(); });
})();

