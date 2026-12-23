
(function () {
  // Panel -> grupo. Cada grupo depende de una o más revisiones de la global.
  var LECTURAS = {
    layoutAdminObtenerApp: "layout", obtenerCategoriasStockPositivoInventarioApp: "inventario",
    obtenerDashboardCriticosPrincipal: "frescura", consultarRedBullVisual: "frescura", consultarRedBullStockDiarioWebHtml: "frescura",
    rbjPanelApp: "frescura", obtenerFechaCorteRoturaRedBullApp: "frescura",
    fefoEvolucionSemanalApp: "fefo", fefoObtenerConfigApp: "fefo", kpiFefoPanelApp: "fefo",
    consultarHistoricoIngresosEgresos: "viajes", consultarMovimientosProcesadosWeb: "movimientos", obtenerOpcionesFiltrosMovimientosWeb: "movimientos",
    listarPendientesPorCodigoApp: "pendientes", pendOpListarApp: "pendientes",
    obtenerUltimosInventariosKpiWeb: "inventario",
    consultarPanelConfiabilidadWeb: "kpi", consultarPanelKxmilWeb: "kpi", consultarKxmilInternasWebHtml: "kpi",
    kpiResumenMesApp: "kpi", kxmilCmqPanelApp: "kpi",
    consultarPaletasSemanaApp: "roturas", consultarDerrameApp: "roturas", rmEvidenciaConteosApp: "roturas",
    ccObtenerInformeOperativoApp: "circuito", ccpObtenerPanelApp: "circuito", ccPermDatosApp: "circuito", ccObtenerEmailSugeridoApp: "circuito",
    retirosConfigLeerApp: "retiros",
    listarConfigMailsReportes: "config", listarUsuariosAccesoApp: "config",
    listarEliminacionesHistoricoAdminApp: "viajes"
  };
  // Revisión de la global -> grupos que la usan.
  var REVISIONES = {
    layoutRevision: ["layout", "inventario", "frescura"],
    viajesRevision: ["viajes", "movimientos", "circuito", "roturas"],
    movimientosRevision: ["movimientos"],
    analisisFrescuraRevision: ["frescura", "fefo"],
    inventarioFotoRevision: ["inventario", "kpi"],
    inventarioDatosRevision: ["inventario"],
    pendientesRevision: ["pendientes"],
    maestroRev: ["inventario", "frescura", "roturas"],
    vpsRev: ["viajes"],
    kpiRev: ["kpi", "fefo"],
    retirosRev: ["retiros"]
  };
  // Grupos sin revisión propia en la global: se repasan cada 12 h como máximo.
  var SIN_REVISION = { circuito: 1, config: 1, roturas: 1, fefo: 1 };
  var TTL_SIN_REV = 12 * 3600000;
  // Llamadas que escriben -> grupo que dejan para refrescar. Las que no están acá no tocan lo guardado
  // (errores de pantalla, borradores, etc.).
  var ESCRITURAS = [
    [/^(cc|ccp|ccPerm)\w*(Guardar|Subir|Procesar|Actualizar|Descartar|Decidir)/i, "circuito"],
    [/^retiros(Accion|ConfigGuardar)/i, "retiros"],
    [/^(fefo|kpiFefo)\w*(Guardar|Cerrar|Generar|Enviar|Importar|Publicar|Comentario)/i, "fefo"],
    [/^(kpi|kxmil)\w*(Guardar|Publicar|Importar|Cargar|Recalcular)|^guardar\w*(Kpi|Kxmil|Confiabilidad)/i, "kpi"],
    [/^(rm|rotura|guardarRotura|rco)\w*(Guardar|Evidencia|Lista)/i, "roturas"],
    [/^layout\w*(Crear|Mover|Renombrar|Cambiar|Eliminar|Rotulo|Procesar)|^(guardarLayout|actualizarLayout)/i, "layout"],
    [/^(guardarConfigMails|guardar\w*Admin|actualizarAlias|accionDispositivo|restablecerPin|activarDesactivarUsuario)/i, "config"],
    [/^rbj\w*Marcar|^guardar\w*RedBull|CorteRotura\w*(Guardar|Quitar|Agregar)|^(guardar|actualizar|reiniciar)\w*Frescura/i, "frescura"]
  ];
  var DB = "t24-cache-local", ST = "kv", PREF = "swr|";
  var ultimoClickActualizar = 0;
  var TAB = Math.random().toString(36).slice(2);
  var canal = null; try { canal = new BroadcastChannel("t24-swr"); } catch (e) {}
  var esperas = {};
  if (canal) canal.onmessage = function (ev) { var d = ev && ev.data; if (d && d.clave && esperas[d.clave]) { esperas[d.clave].forEach(function (f) { try { f(); } catch (e) {} }); delete esperas[d.clave]; } };

  function ls(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function epocaGrupo(g) { return Number(ls("T24_SWR_EPOCA|" + g)) || 0; }
  function invalidarGrupo(g) { if (g) lsSet("T24_SWR_EPOCA|" + g, String(Date.now())); }
  // Lo guardado con la versión anterior (29/11) se descarta una sola vez.
  if (ls("T24_SWR_V") !== "2") {
    var todos = {}; Object.keys(LECTURAS).forEach(function (k) { todos[LECTURAS[k]] = 1; });
    Object.keys(todos).forEach(invalidarGrupo);
    lsSet("T24_SWR_V", "2");
  }

  function idb() {
    if (idb.p) return idb.p;
    idb.p = new Promise(function (ok, mal) {
      try { var r = indexedDB.open(DB, 1); r.onupgradeneeded = function () { r.result.createObjectStore(ST); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { mal(r.error); }; } catch (e) { mal(e); }
    });
    return idb.p;
  }
  function leer(k) { return idb().then(function (db) { return new Promise(function (ok) { var q = db.transaction(ST).objectStore(ST).get(k); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; }); }).catch(function () { return null; }); }
  function grabar(k, v) { return idb().then(function (db) { return new Promise(function (ok) { var tx = db.transaction(ST, "readwrite"); tx.objectStore(ST).put(v, k); tx.oncomplete = function () { ok(); }; tx.onerror = function () { ok(); }; }); }).catch(function () {}); }
  function clavesDe(prefijo) { return idb().then(function (db) { return new Promise(function (ok) { var out = []; var q = db.transaction(ST).objectStore(ST).openCursor(); q.onsuccess = function () { var c = q.result; if (!c) { ok(out); return; } if (String(c.key).indexOf(prefijo) === 0) out.push(c.key); c.continue(); }; q.onerror = function () { ok(out); }; }); }).catch(function () { return []; }); }

  function limpiarArgs(a) {
    return JSON.stringify(a, function (k, v) { return (k === "ctx" || k === "sessionToken" || k === "_deviceSessionToken") ? undefined : v; });
  }
  function fresco(c, grupo) {
    if (!c || !c.t) return false;
    if (c.t <= epocaGrupo(grupo)) return false;
    if (SIN_REVISION[grupo] && Date.now() - c.t > TTL_SIN_REV) return false;
    return true;
  }

  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("button,a") : null;
    if (b && /actualizar|recargar|refrescar|🔄/i.test(b.textContent || "")) ultimoClickActualizar = Date.now();
  }, true);

  var ORIGINAL = null;
  // Va al servidor una sola vez aunque lo pidan varias pestañas a la vez.
  function traer(prop, args, clave, grupo) {
    return new Promise(function (ok, mal) {
      var marca = "T24_SWR_EN_CURSO|" + clave;
      var otro = ls(marca);
      if (otro) { try { otro = JSON.parse(otro); } catch (e) { otro = null; } }
      if (otro && otro.tab !== TAB && Date.now() - otro.t < 45000 && canal) {
        var listo = false;
        (esperas[clave] = esperas[clave] || []).push(function () { if (listo) return; listo = true; leer(clave).then(function (c) { if (c) ok(c.v); else ir(); }); });
        setTimeout(function () { if (!listo) { listo = true; ir(); } }, 46000);
        return;
      }
      ir();
      function ir() {
        lsSet(marca, JSON.stringify({ tab: TAB, t: Date.now() }));
        var r = ORIGINAL.withSuccessHandler(function (v) {
          var txt = ""; try { txt = JSON.stringify(v); } catch (e) {}
          var bien = v !== undefined && v !== null && (v.status === undefined || v.status === "OK" || v.ok === true);
          var fin = function () { try { localStorage.removeItem(marca); } catch (e) {} if (canal) try { canal.postMessage({ clave: clave }); } catch (e) {} ok(v); };
          if (bien && txt && txt.length < 8000000) grabar(clave, { t: Date.now(), v: v, a: args, fn: prop, g: grupo }).then(fin); else fin();
        }).withFailureHandler(function (err) { try { localStorage.removeItem(marca); } catch (e) {} mal(err); });
        r[prop].apply(r, args);
      }
    });
  }

  function envolver(original) {
    function corredor(s, f, u) {
      var o = original;
      if (s) o = o.withSuccessHandler(s);
      if (f) o = o.withFailureHandler(f);
      if (u !== undefined) o = o.withUserObject(u);
      return o;
    }
    function crear(s, f, u) {
      return new Proxy({}, {
        get: function (_t, prop) {
          if (prop === "withSuccessHandler") return function (h) { return crear(h, f, u); };
          if (prop === "withFailureHandler") return function (h) { return crear(s, h, u); };
          if (prop === "withUserObject") return function (x) { return crear(s, f, x); };
          if (typeof prop !== "string") return undefined;
          return function () {
            var args = Array.prototype.slice.call(arguments);
            var grupo = LECTURAS[prop];
            if (!grupo) {
              for (var i = 0; i < ESCRITURAS.length; i++) if (ESCRITURAS[i][0].test(prop)) { invalidarGrupo(ESCRITURAS[i][1]); break; }
              var r = corredor(s, f, u); return r[prop].apply(r, args);
            }
            var clave = PREF + prop + "|" + limpiarArgs(args);
            var forzar = Date.now() - ultimoClickActualizar < 1500;
            leer(clave).then(function (c) {
              if (window.T24_MED) window.T24_MED.cache(prop, !!(c && !forzar && fresco(c, grupo)));
              if (c && !forzar && fresco(c, grupo)) { if (s) try { s(c.v, u); } catch (e) { console.warn("Caché " + prop + ":", e); } return; }
              traer(prop, args, clave, grupo).then(function (v) { if (s) s(v, u); }, function (err) {
                if (c && s) { try { s(c.v, u); } catch (e) {} return; }   // sin conexión: lo último guardado
                if (f) f(err, u);
              });
            });
          };
        }
      });
    }
    return crear(null, null, undefined);
  }

  // Pestaña líder: una sola vuelve a bajar por detrás lo guardado de los grupos que cambiaron.
  function soyLider() {
    var l = null; try { l = JSON.parse(ls("T24_SWR_LIDER") || "null"); } catch (e) {}
    if (!l || l.tab === TAB || Date.now() - l.t > 15000) { lsSet("T24_SWR_LIDER", JSON.stringify({ tab: TAB, t: Date.now() })); return true; }
    return false;
  }
  setInterval(function () { var l = null; try { l = JSON.parse(ls("T24_SWR_LIDER") || "null"); } catch (e) {} if (l && l.tab === TAB) lsSet("T24_SWR_LIDER", JSON.stringify({ tab: TAB, t: Date.now() })); }, 5000);
  var cola = [], corriendo = false;
  function recalentar(grupos) {
    if (!grupos.length || !ORIGINAL || !soyLider()) return;
    clavesDe(PREF).then(function (claves) {
      var pend = [];
      var hecho = 0;
      claves.forEach(function (k) { pend.push(k); });
      (function sig() {
        if (hecho >= pend.length) return;
        var k = pend[hecho++];
        leer(k).then(function (c) {
          if (!c || !c.fn || !c.a || grupos.indexOf(c.g || LECTURAS[c.fn]) < 0 || fresco(c, c.g || LECTURAS[c.fn])) { sig(); return; }
          traer(c.fn, c.a, k, c.g || LECTURAS[c.fn]).then(function () { setTimeout(sig, 400); }, function () { setTimeout(sig, 2000); });
        });
      })();
    });
  }

  var n = 0;
  (function instalar() {
    if (typeof google === "undefined" || !google.script || !google.script.run || typeof Proxy === "undefined") { if (n++ < 200) setTimeout(instalar, 200); return; }
    if (google.script.run.__t24Cache) return;
    var original = google.script.run;
    ORIGINAL = original;
    var nuevo = envolver(original);
    try {
      Object.defineProperty(google.script, "run", { configurable: true, get: function () { return nuevo; } });
    } catch (e) { try { google.script.run = nuevo; } catch (e2) { return; } }
    try { Object.defineProperty(nuevo, "__t24Cache", { value: true }); } catch (e) {}
  })();

  // Revisiones de la global: si cambia una, solo se marcan sus grupos y la líder los vuelve a bajar.
  function revisionar(res) {
    try {
      if (!res || res.status !== "OK") return;
      var actual = {
        layoutRevision: res.layoutRevision, viajesRevision: res.viajesRevision, movimientosRevision: res.movimientosRevision,
        analisisFrescuraRevision: res.analisisFrescuraRevision, inventarioFotoRevision: res.inventarioFotoRevision,
        inventarioDatosRevision: res.inventarioDatosRevision, pendientesRevision: res.pendientesRevision,
        maestroRev: res.maestroRev, vpsRev: res.vpsRev, kpiRev: res.kpiNotif && res.kpiNotif.rev, retirosRev: res.retiros && res.retiros.rev
      };
      var previo = null; try { previo = JSON.parse(ls("T24_SWR_REVS") || "null"); } catch (e) {}
      var grupos = [];
      if (previo) Object.keys(actual).forEach(function (k) {
        if (actual[k] === undefined || actual[k] === null || actual[k] === "") return;
        if (String(previo[k]) !== String(actual[k])) (REVISIONES[k] || []).forEach(function (g) { if (grupos.indexOf(g) < 0) grupos.push(g); });
      });
      var guardar = previo || {};
      Object.keys(actual).forEach(function (k) { if (actual[k] !== undefined && actual[k] !== null && actual[k] !== "") guardar[k] = actual[k]; });
      lsSet("T24_SWR_REVS", JSON.stringify(guardar));
      grupos.forEach(invalidarGrupo);
      if (grupos.length) setTimeout(function () { recalentar(grupos); }, 1500);
    } catch (e) {}
  }
  var n2 = 0;
  (function engancharGlobal() {
    var g = window.t24GlobalProcesarRespuesta_;
    if (typeof g !== "function") { if (n2++ < 300) setTimeout(engancharGlobal, 1000); return; }
    if (g.__swr) return;
    var w = function (res) {
      revisionar(res);
      return g.apply(this, arguments);
    };
    w.__swr = true;
    Object.keys(g).forEach(function (k) { w[k] = g[k]; });
    window.t24GlobalProcesarRespuesta_ = w;
  })();
  // Al abrir, repasa (líder) lo guardado que quedó viejo por cambios mientras la app estaba cerrada.
  setTimeout(function () { var gs = []; Object.keys(LECTURAS).forEach(function (k) { if (gs.indexOf(LECTURAS[k]) < 0) gs.push(LECTURAS[k]); }); recalentar(gs); }, 20000);
})();

