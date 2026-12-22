
// ===== 24/11/2026 · CONTROL OPERATIVO MÁS RÁPIDO =====
// 1) Calendario: muestra al instante lo último que hay en el equipo (memoria o almacenamiento local) y, si hay algo
//    nuevo, lo trae en segundo plano y repinta solo si cambió. Lo descargado queda para la próxima vez.
// 2) Arranque del menú (configuración del depósito): se guarda por depósito; abre al instante y se refresca atrás.
// 3) Depósito: si cambiás el depósito general de la app, el menú Control lo sigue (antes quedaba fijo en CAMPANA).
// 4) Barra "Cargando…" arriba del menú mientras haya algo pidiéndose al servidor (abrir checklist, histórico, etc.).
(function () {
  var LS_BOOT = "T24_CO_BOOT_V1_";
  function lsGet(k) { try { var s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  // ---------- 4) Barra de carga ----------
  var pendientes = 0, barTimer = 0;
  function barra_() {
    var b = document.getElementById("t24CoBarra");
    if (!b) {
      b = document.createElement("div");
      b.id = "t24CoBarra";
      b.style.cssText = "position:fixed;left:0;right:0;top:0;z-index:20000;height:22px;display:none;align-items:center;justify-content:center;font:600 12px system-ui,sans-serif;color:#fff;background:linear-gradient(90deg,#0b5d3b,#198754,#0b5d3b);background-size:200% 100%;animation:t24CoBar 1.2s linear infinite;box-shadow:0 1px 4px rgba(0,0,0,.25)";
      b.textContent = "⏳ Abriendo…";
      var st = document.createElement("style");
      st.textContent = "@keyframes t24CoBar{0%{background-position:0 0}100%{background-position:200% 0}}";
      document.head.appendChild(st);
      document.body.appendChild(b);
    }
    return b;
  }
  function mostrar_(txt) {
    clearTimeout(barTimer);
    barTimer = setTimeout(function () { var b = barra_(); b.textContent = txt || "⏳ Abriendo…"; b.style.display = "flex"; }, 150); // si responde rápido, ni aparece
  }
  function ocultar_() { clearTimeout(barTimer); var b = document.getElementById("t24CoBarra"); if (b) b.style.display = "none"; }
  var TEXTOS = {
    CO_detallesRegistrosApp: "⏳ Abriendo el control…", CO_gestionAutoDetalleApp: "⏳ Abriendo…", CO_consultarHistoricoApp: "⏳ Cargando histórico…",
    CO_bootControlApp: "⏳ Abriendo Control Operativo…", CO_guardarInternoApp: "⏳ Guardando…", CO_editarRegistroApp: "⏳ Guardando…",
    CO_exportarHistoricoExcelApp: "⏳ Armando Excel…", CO_exportarNovedadesExcelApp: "⏳ Armando Excel…", CO_estadoExtintoresApp: "⏳ Abriendo extintores…"
  };
  // Las del calendario van en segundo plano (ya se muestra lo guardado), no ponen barra.
  var SILENCIOSAS = { CO_consultarCumplimientoRapidoApp: true, CO_consultarCumplimientoAnualRapidoApp: true, CO_precargaControlApp: true };

  // ---------- 2) Arranque cacheado por depósito ----------
  var bootMem = {};
  function depReq_(args) { return String((args && args[1]) || "").toUpperCase().trim(); }

  function envolverRun_(n) {
    var orig = window.CO_run_;
    if (typeof orig !== "function") { if ((n || 0) < 240) setTimeout(function () { envolverRun_((n || 0) + 1); }, 500); return; }
    if (orig.__t24Rapido) return;
    var w = function (fn, args) {
      if (fn === "CO_bootControlApp") {
        var u = (args && args[0]) || window.usuarioActivo || {}, uk = String(u.clave || u.usuario || u.nombre || "").toUpperCase();
        var k = uk + "|" + (depReq_(args) || "DEF");
        var fresco = function () {
          return orig.apply(this, [fn, args]).then(function (r) {
            if (r && r.status === "OK") { bootMem[k] = r; lsSet(LS_BOOT + k, r); }
            return r;
          });
        };
        var guardado = bootMem[k] || lsGet(LS_BOOT + k);
        if (guardado && guardado.status === "OK") {
          // Abre al instante con lo guardado; la configuración se refresca atrás para la próxima.
          fresco().catch(function () {});
          return Promise.resolve(guardado);
        }
        return conBarra_(fn, fresco);
      }
      if (fn === "CO_detallesRegistrosApp" || fn === "CO_detalleRegistroApp" || fn === "CO_detalleNovedadApp") return detalleLocal_(orig, fn, args);
      if (fn === "CO_editarRegistroApp" || fn === "CO_guardarGestionAutoApp") olvidarDetalle_(args && args[0]);
      return conBarra_(fn, function () { return orig.apply(this, [fn, args]); });
    };
    w.__t24Rapido = true;
    window.CO_run_ = w;
  }
  // Solo se muestra la barra para lo que pidió el usuario (toque/tecla reciente), no para las precargas de fondo.
  var ultimoToque = 0;
  ["pointerdown", "keydown", "change"].forEach(function (ev) { document.addEventListener(ev, function () { ultimoToque = Date.now(); }, true); });
  function conBarra_(fn, llamar) {
    var silenciosa = !!SILENCIOSAS[fn] || Date.now() - ultimoToque > 1500;
    if (!silenciosa) { pendientes++; mostrar_(TEXTOS[fn]); }
    var fin = function () { if (!silenciosa) { pendientes = Math.max(0, pendientes - 1); if (!pendientes) ocultar_(); } };
    var p;
    try { p = Promise.resolve(llamar()); } catch (e) { fin(); return Promise.reject(e); }
    return p.then(function (r) { fin(); return r; }, function (e) { fin(); throw e; });
  }

  // ---------- 1) Calendario: lo guardado al instante, lo nuevo en segundo plano ----------
  function envolverCumpl_(n) {
    if (typeof window.CO_ctrlRenderCumpl_ !== "function" || typeof window.CO_ctrlPintarCumpl_ !== "function") {
      if ((n || 0) < 240) setTimeout(function () { envolverCumpl_((n || 0) + 1); }, 500); return;
    }
    if (window.CO_ctrlRenderCumpl_.__t24Rapido) return;
    var orig = window.CO_ctrlRenderCumpl_;
    var w = function (forzar) {
      try {
        if (forzar || !window.CO_UI || !CO_UI.ctrlBoot) return orig.apply(this, arguments);
        var tipo = (document.getElementById("coCumplTipo") || {}).value; if (!tipo) return orig.apply(this, arguments);
        var f = CO_ctrlCumplFrecuencia_(), anual = f === "MENSUAL" || f === "BIMENSUAL";
        var periodo = anual ? (document.getElementById("coCumplAnio").value || String(new Date().getFullYear())) : (document.getElementById("coCumplMes").value || CO_mesActual_());
        var key = CO_UI.ctrlBoot.deposito + "|" + tipo + "|" + f + "|" + periodo;
        var wrap = document.getElementById("coCumplCalendar");
        var pintado = false;
        var pintar = function (d) { if (d && CO_UI.ctrlView === "cumpl") { CO_ctrlPintarCumpl_(d); pintado = true; } };
        var viejo = CO_UI.cumplCache[key];
        if (viejo) pintar(viejo);
        var p = (viejo || typeof t24PrecargaLeerLocal_ !== "function") ? Promise.resolve(viejo)
          : Promise.resolve(t24PrecargaLeerLocal_("CONTROL_CALENDARIO", key)).catch(function () { return null; });
        p.then(function (loc) {
          if (!pintado && loc) { pintar(loc); }
          // Si no había nada guardado, el original muestra "Cargando calendario..." y lo trae; si había, lo
          // revalida atrás sin borrar la pantalla y repinta solo si llega algo distinto.
          if (!pintado) return orig.call(null, false);
          var antes = JSON.stringify(viejo || loc || null);
          var guardarWrap = wrap ? wrap.innerHTML : "";
          var r = orig.call(null, false);
          // El original pone "Cargando calendario..." si va al servidor: se vuelve a mostrar lo que había mientras tanto.
          if (wrap && /Cargando calendario/.test(wrap.innerHTML)) wrap.innerHTML = guardarWrap;
          Promise.resolve(r).then(function (nuevo) {
            if (nuevo && JSON.stringify(nuevo) === antes && wrap && /Cargando calendario/.test(wrap.innerHTML)) wrap.innerHTML = guardarWrap;
          }).catch(function () {});
          return r;
        });
        return p;
      } catch (e) { return orig.apply(this, arguments); }
    };
    w.__t24Rapido = true;
    window.CO_ctrlRenderCumpl_ = w;
  }

  // ---------- 3) Seguir el depósito general de la app ----------
  var ultimoGlobal = "";
  function depGlobal_() { try { return String((typeof obtenerDepositoActivo === "function" ? obtenerDepositoActivo() : "") || "").toUpperCase().trim(); } catch (e) { return ""; } }
  setInterval(function () {
    var g = depGlobal_();
    if (!g || (g !== "CAMPANA" && g !== "ESCOBAR 2")) return;
    if (!ultimoGlobal) { ultimoGlobal = g; try { if (window.CO_UI && !CO_UI.ctrlBoot && !CO_UI.ctrlDepOverride) CO_UI.ctrlDepOverride = g; } catch (e) {} return; }
    if (g === ultimoGlobal) return;
    ultimoGlobal = g;
    try {
      if (window.CO_UI && CO_UI.ctrlBoot && CO_UI.ctrlBoot.puedeCambiarDeposito && CO_UI.ctrlBoot.deposito !== g && typeof CO_ctrlCambiarDeposito_ === "function") {
        var sel = document.getElementById("coCtrlDepSelect"); if (sel) sel.value = g;
        CO_ctrlCambiarDeposito_(g);
      }
    } catch (e) {}
  }, 1000);


  // ---------- 5) Detalle de controles de meses cerrados: queda en el equipo (no se vuelve a bajar) ----------
  function mesActual_() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2); }
  function depDe_(req) { return String((req && req.deposito) || (window.CO_UI && CO_UI.ctrlBoot && CO_UI.ctrlBoot.deposito) || "").toUpperCase(); }
  function kDet_(dep, x) { return [dep, x.tipo, x.fecha, x.id].join("|"); }
  function cerrado_(x) { return x && x.fecha && String(x.fecha).slice(0, 7) < mesActual_(); }
  function leerDet_(k) { return typeof t24PrecargaLeerLocal_ === "function" ? Promise.resolve(t24PrecargaLeerLocal_("CONTROL_DETALLE", k)).catch(function () { return null; }) : Promise.resolve(null); }
  function guardarDet_(k, r) { if (typeof t24PrecargaGuardarLocal_ === "function") Promise.resolve(t24PrecargaGuardarLocal_("CONTROL_DETALLE", k, r)).catch(function () {}); }
  var olvidados = {};
  function olvidarDetalle_(req) { try { if (req && req.id) { var k = kDet_(depDe_(req), req); olvidados[k] = true; guardarDet_(k, null); } } catch (e) {} }
  function detalleLocal_(orig, fn, args) {
    var req = (args && args[0]) || {}, dep = depDe_(req);
    var llamar = function (a) { return conBarra_(fn, function () { return orig.apply(null, [fn, a]); }); };
    if (fn !== "CO_detallesRegistrosApp") {
      if (!cerrado_(req)) return llamar(args);
      var k = kDet_(dep, req);
      return leerDet_(k).then(function (loc) {
        if (loc && !olvidados[k]) return { status: "OK", registro: loc };
        return llamar(args).then(function (x) { if (x && x.registro) { delete olvidados[k]; guardarDet_(k, x.registro); } return x; });
      });
    }
    var items = Array.isArray(req.items) ? req.items : [];
    return Promise.all(items.map(function (x) { return cerrado_(x) && !olvidados[kDet_(dep, x)] ? leerDet_(kDet_(dep, x)) : Promise.resolve(null); })).then(function (locs) {
      var regs = {}, faltan = [];
      items.forEach(function (x, i) { if (locs[i]) regs[x.tipo + "|" + x.fecha + "|" + x.id] = locs[i]; else faltan.push(x); });
      if (!faltan.length) return { status: "OK", deposito: dep, registros: regs };
      var req2 = {}; Object.keys(req).forEach(function (kk) { req2[kk] = req[kk]; }); req2.items = faltan;
      return llamar([req2].concat(Array.prototype.slice.call(args, 1))).then(function (r) {
        var rr = (r && r.registros) || {};
        faltan.forEach(function (x) { var rec = rr[x.tipo + "|" + x.fecha + "|" + x.id]; if (rec) { regs[x.tipo + "|" + x.fecha + "|" + x.id] = rec; if (cerrado_(x)) guardarDet_(kDet_(dep, x), rec); } });
        var out = {}; Object.keys(r || {}).forEach(function (kk) { out[kk] = r[kk]; }); out.registros = regs; return out;
      });
    });
  }
  envolverRun_(0);
  envolverCumpl_(0);
})();

