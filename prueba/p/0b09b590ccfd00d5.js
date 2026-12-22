
(function () {
  "use strict";
  var MAX_DIAS = 31, VISTAS = ["CIRCUITO", "CONCILIACION", "PERMANENCIA"];
  var BLOQUES = { CIRCUITO: "ccReporteVistaCircuito", CONCILIACION: "ccReporteVistaConciliacion", PERMANENCIA: "ccReporteVistaPermanencia" };
  var PARTES = { COMPLETO: "Reporte completo (los 3 en uno)", CIRCUITO: "Circuito operativo", PROYECCION: "Proyección y conciliación", PERMANENCIA: "Tiempos de permanencia" };
  window.CC_REPORTE_VISTA_ACTIVA_ = window.CC_REPORTE_VISTA_ACTIVA_ || "CIRCUITO";

  function pad(n) { return ("0" + n).slice(-2); }
  function iso(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function fecha(s) { var p = String(s || "").split("-"); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
  function dias(a, b) { return Math.round((fecha(b) - fecha(a)) / 86400000) + 1; }
  function ultimoDia(d) { return new Date(d.getFullYear(), d.getMonth() + 1, 0); }
  function corta(s) { var p = String(s).split("-"); return p[2] + "/" + p[1] + "/" + p[0]; }
  function el(id) { return document.getElementById(id); }
  function msg(e) { return e && e.message ? e.message : String(e); }
  function visible() { var s = el("sec-circuito-camiones"); return !!(s && s.offsetParent !== null) && !document.hidden; }
  function ctx() { return typeof t24ContextoSesionDispositivo_ === "function" ? t24ContextoSesionDispositivo_() : null; }

  // ---------- Filtro ----------
  function rangoAtajo(tipo) {
    var h = new Date(); h = new Date(h.getFullYear(), h.getMonth(), h.getDate());
    if (tipo === "SEMANA") { var dw = (h.getDay() + 6) % 7, l = new Date(h); l.setDate(h.getDate() - dw); var dm = new Date(l); dm.setDate(l.getDate() + 6); return [iso(l), iso(dm)]; }
    if (tipo === "QUINCENA") { if (h.getDate() <= 15) return [iso(new Date(h.getFullYear(), h.getMonth(), 1)), iso(new Date(h.getFullYear(), h.getMonth(), 15))]; return [iso(new Date(h.getFullYear(), h.getMonth(), 16)), iso(ultimoDia(h))]; }
    if (tipo === "MES_ANT") { var m = new Date(h.getFullYear(), h.getMonth() - 1, 1); return [iso(m), iso(ultimoDia(m))]; }
    return [iso(new Date(h.getFullYear(), h.getMonth(), 1)), iso(ultimoDia(h))];
  }
  window.ccFiltroGeneral_ = function () {
    var d = el("ccfgDeposito"), a = el("ccfgDesde"), b = el("ccfgHasta");
    return d && a && b ? { deposito: d.value, desde: a.value, hasta: b.value } : { deposito: "CAMPANA", desde: rangoAtajo("MES")[0], hasta: rangoAtajo("MES")[1] };
  };
  // Semana, quincena y mes salen del resultado ya calculado; otro rango se arma con los meses ya calculados.
  window.ccFiltroGeneralTipo_ = function (desde, hasta) {
    var a = fecha(desde), b = fecha(hasta), fin = ultimoDia(a).getDate();
    if (dias(desde, hasta) === 7 && a.getDay() === 1) return { tipoPeriodo: "SEMANA", fechaReferencia: desde };
    if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) {
      if (a.getDate() === 1 && b.getDate() === 15) return { tipoPeriodo: "QUINCENA", fechaReferencia: desde };
      if (a.getDate() === 16 && b.getDate() === fin) return { tipoPeriodo: "QUINCENA", fechaReferencia: desde };
      if (a.getDate() === 1 && b.getDate() === fin) return { tipoPeriodo: "MES", fechaReferencia: desde };
    }
    return { tipoPeriodo: "RANGO", fechaReferencia: desde + "|" + hasta };
  };
  window.ccFiltroGeneralValidar_ = function () {
    var f = window.ccFiltroGeneral_();
    if (!f.desde || !f.hasta) return "Elegí la fecha desde y hasta.";
    if (f.desde > f.hasta) return "La fecha desde no puede ser posterior a la fecha hasta.";
    if (dias(f.desde, f.hasta) > MAX_DIAS) return "El período puede tener como máximo " + MAX_DIAS + " días.";
    return "";
  };
  function pedido() {
    var f = window.ccFiltroGeneral_(), t = window.ccFiltroGeneralTipo_(f.desde, f.hasta);
    return { deposito: f.deposito, desde: f.desde, hasta: f.hasta, tipoPeriodo: t.tipoPeriodo, fechaReferencia: t.fechaReferencia };
  }
  function clave(p) { return p.deposito + "|" + p.desde + "|" + p.hasta; }
  function pintarAtajos() {
    var f = window.ccFiltroGeneral_();
    document.querySelectorAll("#ccfgBarra [data-ccfg]").forEach(function (b) {
      var r = rangoAtajo(b.getAttribute("data-ccfg")), on = r[0] === f.desde && r[1] === f.hasta;
      b.classList.toggle("btn-primary", on); b.classList.toggle("btn-outline-primary", !on);
    });
    if (el("ccfgExcel")) el("ccfgExcel").innerText = "⬇️ Excel " + (f.deposito === "CAMPANA" ? "Campana" : "Escobar 2");
  }
  window.ccFiltroGeneralCambio_ = pintarAtajos;
  window.ccFiltroGeneralAtajo_ = function (tipo) {
    var r = rangoAtajo(tipo); el("ccfgDesde").value = r[0]; el("ccfgHasta").value = r[1];
    pintarAtajos(); ccVerTodo_();
  };

  // ---------- Mensajes ----------
  window.ccReporteSetEstadoGeneral_ = function (tipo, mensaje) {
    var x = el("ccReporteEstadoGeneral"); if (!x) return;
    x.classList.remove("d-none", "alert-light", "alert-success", "alert-warning", "alert-danger", "alert-info");
    x.classList.add(tipo === "OK" ? "alert-success" : tipo === "WARN" || tipo === "REVISAR" ? "alert-warning" : tipo === "ERROR" ? "alert-danger" : "alert-info");
    x.innerText = String(mensaje || "");
  };
  function proceso(tipo, texto) {
    var x = el("ccfgProceso"); if (!x) return;
    x.className = texto ? "small mt-2 fw-bold " + (tipo === "ERROR" ? "text-danger" : tipo === "OK" ? "text-success" : "text-primary") : "d-none";
    x.innerText = texto || "";
  }

  // ---------- Datos guardados en el equipo (memoria + IndexedDB) ----------
  var MEM = {}, S = null, pintado = {}, pidiendo = "", turno = 0;
  function base() {
    return new Promise(function (ok) {
      try {
        var r = indexedDB.open("t24-cache-local", 1);
        r.onupgradeneeded = function () { try { r.result.createObjectStore("kv"); } catch (e) {} };
        r.onsuccess = function () { ok(r.result); }; r.onerror = r.onblocked = function () { ok(null); };
      } catch (e) { ok(null); }
    });
  }
  function leerLocal(k) {
    return base().then(function (db) {
      return new Promise(function (ok) {
        if (!db) return ok(null);
        try { var q = db.transaction("kv").objectStore("kv").get("cctodo|" + k); q.onsuccess = function () { db.close(); ok(q.result || null); }; q.onerror = function () { db.close(); ok(null); }; } catch (e) { ok(null); }
      });
    });
  }
  function guardarLocal(k, v) {
    MEM[k] = v;
    base().then(function (db) {
      if (!db) return;
      try {
        var t = db.transaction("kv", "readwrite"), o = t.objectStore("kv");
        o.put(v, "cctodo|" + k);
        var q = o.get("cctodo|lista");
        q.onsuccess = function () { // quedan los últimos 10 períodos vistos
          var l = (q.result || []).filter(function (x) { return x !== k; }); l.push(k);
          while (l.length > 10) o.delete("cctodo|" + l.shift());
          o.put(l, "cctodo|lista");
        };
        t.oncomplete = t.onerror = t.onabort = function () { db.close(); };
      } catch (e) {}
    });
  }

  // ---------- Ver ----------
  function pintarVista(v) {
    if (!S || pintado[v] === S.n) return;
    pintado[v] = S.n;
    try {
      if (v === "CIRCUITO") ccAplicarInformeIndex_(S.d.circuito);
      else if (v === "CONCILIACION") ccpAplicarPanelIndex_(S.d.proyeccion);
      else window.ccpermAplicar_(S.d.permanencia);
    } catch (e) { pintado[v] = 0; window.ccReporteSetEstadoGeneral_("ERROR", "No se pudo mostrar este módulo: " + msg(e)); }
  }
  function mostrar(k, d) {
    S = { k: k, d: d, n: ++turno };
    pintarVista(window.CC_REPORTE_VISTA_ACTIVA_);
    var i = el("ccfgInfo"); if (i) i.innerText = "Mostrando " + d.deposito + " del " + corta(d.desde) + " al " + corta(d.hasta) + ".";
  }
  // Devuelve una promesa con los datos del período elegido. Primero muestra lo que ya hay en el equipo y después pregunta si cambió algo.
  window.ccVerTodo_ = function (op) {
    op = op || {};
    var err = window.ccFiltroGeneralValidar_();
    if (err) { if (!op.silencioso) window.ccReporteSetEstadoGeneral_("WARN", err); return Promise.resolve(null); }
    var p = pedido(), k = clave(p), btn = el("ccfgVer");
    if (pidiendo === k && op.silencioso) return Promise.resolve(null);
    pintarAtajos(); pidiendo = k;
    if (!op.silencioso) { if (btn) { btn.disabled = true; btn.innerText = "⏳ Cargando..."; } }
    var actual = function () { return clave(pedido()) === k; };
    var fin = function () { if (pidiendo === k) pidiendo = ""; if (!pidiendo && btn) { btn.disabled = false; btn.innerText = "🔍 Ver"; } };
    return (MEM[k] ? Promise.resolve(MEM[k]) : leerLocal(k)).then(function (g) {
      if (g) { MEM[k] = g; if (actual() && !(S && S.k === k)) mostrar(k, g); }
      if (!op.silencioso) { if (g) ocultarEstado(); else window.ccReporteSetEstadoGeneral_("INFO", "Cargando los 3 módulos..."); }
      p.rev = g ? g.rev : "";
      return new Promise(function (ok) {
        google.script.run.withSuccessHandler(function (r) {
          fin();
          if (!r || (r.status !== "OK" && r.status !== "SIN_CAMBIOS")) { if (!op.silencioso || !g) window.ccReporteSetEstadoGeneral_(g ? "WARN" : "ERROR", (g ? "Se muestra lo último guardado en este equipo. " : "") + (r && r.message ? r.message : "No se pudo cargar.")); return ok(g); }
          var d = g;
          if (r.status === "OK") { d = { rev: r.rev, deposito: r.deposito, desde: r.desde, hasta: r.hasta, circuito: r.circuito, proyeccion: r.proyeccion, permanencia: r.permanencia }; guardarLocal(k, d); if (actual()) mostrar(k, d); }
          if (actual()) { ocultarEstado(); pintarProceso(r.estado); }
          ok(d);
        }).withFailureHandler(function (e) {
          fin(); if (!op.silencioso || !g) window.ccReporteSetEstadoGeneral_(g ? "WARN" : "ERROR", g ? "Sin conexión con el servidor: se muestra lo último guardado en este equipo." : "No se pudo cargar: " + msg(e)); ok(g);
        }).ccVerTodoApp(p);
      });
    });
  };
  function ocultarEstado() { var x = el("ccReporteEstadoGeneral"); if (x && (/^Cargando los 3/.test(x.innerText) || x.classList.contains("alert-warning"))) x.classList.add("d-none"); }
  // Se marcó OK / No OK: cambia solo permanencia.
  window.ccVerCambioPermanencia_ = function (r) {
    var k = r.deposito + "|" + r.desde + "|" + r.hasta, g = MEM[k]; if (!g) return;
    g.permanencia = r; g.rev = ""; guardarLocal(k, g);
  };
  window.ccFiltroGeneralVer_ = function () { return window.ccVerTodo_(); };
  window.ccReporteRecargarVistaActiva_ = function () { if (armar()) window.ccVerTodo_({ silencioso: true }); };

  // ---------- Módulos ----------
  window.ccReporteCambiarVista_ = function (vista) {
    vista = String(vista || "CIRCUITO").toUpperCase(); if (VISTAS.indexOf(vista) < 0) vista = "CIRCUITO";
    window.CC_REPORTE_VISTA_ACTIVA_ = vista;
    VISTAS.forEach(function (v) {
      var b = el(BLOQUES[v]); if (b) b.classList.toggle("d-none", v !== vista);
      var t = el("btnCcReporteVista" + v.charAt(0) + v.slice(1).toLowerCase());
      if (t) { t.classList.toggle("btn-primary", v === vista); t.classList.toggle("btn-outline-primary", v !== vista); }
    });
    pintarVista(vista);
  };
  var depVisto = "";
  window.ccReporteInicializarIndex_ = function () {
    if (!armar()) return;
    var activo = depositoActivo();
    if (activo && activo !== depVisto) { depVisto = activo; if (!el("ccfgDeposito").disabled) el("ccfgDeposito").value = activo; }
    aplicarPermisos();
    window.ccReporteCambiarVista_(window.CC_REPORTE_VISTA_ACTIVA_);
    window.ccVerTodo_();
  };
  function depositoActivo() { var a = typeof obtenerDepositoActivo === "function" ? String(obtenerDepositoActivo() || "").toUpperCase().trim() : ""; return a === "CAMPANA" || a === "ESCOBAR 2" ? a : ""; }

  // ---------- Avance de la carga ----------
  var reloj = null, seguia = false, pendVista = "";
  // Guía: hasta cuándo está cargado cada depósito y qué días faltan.
  function pintarCobertura(c) {
    var x = el("ccfgCobertura"); if (!x || !c || !c.dep) return;
    var hoy = new Date(); hoy = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
    var ayer = new Date(hoy); do { ayer.setDate(ayer.getDate() - 1); } while (ayer.getDay() === 0); // último día de trabajo
    var lim = iso(ayer), faltan = "", n = 0;
    function celda(f) { return '<td class="' + (f && f >= lim ? "text-success" : "text-danger") + ' fw-bold">' + (f ? corta(f).slice(0, 5) : "—") + (f && f >= lim ? " ✅" : " ⚠️") + "</td>"; }
    var filas = ["CAMPANA", "ESCOBAR 2"].map(function (d) {
      var q = c.dep[d] || {};
      [["Circuito, sin viajes", q.fc], ["Circuito, incompleto", q.pc], ["Proyección", q.fp]].forEach(function (l) { if (l[1] && l[1].length) { n += l[1].length; faltan += "<div><b>" + d + " · " + l[0] + ":</b> " + l[1].join(", ") + "</div>"; } });
      return "<tr><td>" + d + "</td>" + celda(q.c) + celda(q.p) + "</tr>";
    }).join("");
    var abierto = x.querySelector("details") && x.querySelector("details").open;
    x.innerHTML = '<table class="table table-sm table-bordered mb-1 bg-white" style="max-width:420px"><thead><tr><th>Cargado hasta</th><th>Circuito (CSV)</th><th>Proyección</th></tr></thead><tbody>' + filas + "</tbody></table>" +
      (faltan ? "<details" + (abierto ? " open" : "") + '><summary class="fw-bold">Días que faltan en ' + c.anio + "</summary>" + faltan + '<div class="text-muted">Se comparan con los movimientos de SAP: ese día hubo camiones en SAP y no en el circuito (o hubo viajes y no hay proyección).</div></details>' : '<div class="text-success fw-bold">No faltan días en ' + c.anio + ".</div>");
  }
  function pintarProceso(e) {
    if (!e) return;
    pintarCobertura(e.cobertura);
    var activo = !!(e.etapa && e.etapa !== "TERMINADO" && e.etapa !== "ERROR"), v = e.viajes || {}, t = "", tipo = "INFO";
    var txtV = e.viajes ? Number(v.nuevos || 0) + " viajes nuevos, " + Number(v.corregidos || 0) + " corregidos" : "";
    if (e.etapa === "VIAJES") t = "⏳ Guardando los viajes del CSV...";
    else if (e.etapa === "SAP") t = "⏳ " + (txtV ? "CSV guardado: " + txtV + ". " : "") + "Leyendo movimientos SAP...";
    else if (activo) t = "⏳ " + (txtV ? "CSV guardado: " + txtV + ". " : "") + (e.pendientes && e.pendientes.length ? "Calculando " + e.pendientes.join(", ") + "..." : "Controlando...");
    else if (e.fallidos && e.fallidos.length) { tipo = "ERROR"; t = "❌ No se pudo calcular " + e.fallidos.join(", ") + " después de 3 intentos. Tocá Actualizar para probar otra vez."; }
    else if (e.etapa === "ERROR") { tipo = "ERROR"; t = "❌ " + (e.error || "No se pudo terminar la actualización.") + " Tocá Actualizar para probar otra vez."; }
    else if (e.pendientes && e.pendientes.length) t = "⏳ " + e.pendientes.join(", ") + " actualizándose...";
    else if (e.etapa === "TERMINADO" && e.fin) { tipo = "OK"; var f = new Date(e.fin); t = "✅ Actualizado " + pad(f.getDate()) + "/" + pad(f.getMonth() + 1) + " " + pad(f.getHours()) + ":" + pad(f.getMinutes()) + (txtV ? " · último CSV: " + txtV : "") + (e.aviso ? " · " + e.aviso : ""); }
    if (e.pendientesVista && e.pendientesVista.length && activo) t += " Lo que ves de " + e.pendientesVista.join(", ") + " todavía es lo anterior.";
    proceso(tipo, t);
    var sigue = activo || !!(e.pendientes && e.pendientes.length && !(e.fallidos && e.fallidos.length)), pv = (e.pendientes || []).join();
    if ((seguia && !sigue) || (pendVista && pv !== pendVista)) setTimeout(function () { window.ccVerTodo_({ silencioso: true }); }, 200); // terminó un mes: se refresca solo
    seguia = sigue; pendVista = sigue ? pv : "";
    clearTimeout(reloj); if (sigue) reloj = setTimeout(consultar, 20000);
  }
  function consultar() {
    clearTimeout(reloj);
    if (!visible()) { reloj = setTimeout(consultar, 20000); return; }
    google.script.run.withSuccessHandler(function (r) { if (r && r.status === "OK") pintarProceso(r.estado); else reloj = setTimeout(consultar, 40000); })
      .withFailureHandler(function () { reloj = setTimeout(consultar, 40000); }).ccResEstadoApp();
  }
  window.ccReporteSeguirProceso_ = function () { seguia = true; proceso("INFO", "⏳ En marcha: se actualiza solo en segundo plano. Podés seguir usando la app."); clearTimeout(reloj); reloj = setTimeout(consultar, 8000); };

  // ---------- Cargar CSV / Actualizar ----------
  function ocupado(id, texto) { var b = el(id), antes = b ? b.innerText : ""; if (b) { b.disabled = true; b.innerText = texto; } return function () { if (b) { b.disabled = false; b.innerText = antes; } }; }
  window.ccReporteSubirCsv_ = function () {
    var inp = document.createElement("input"); inp.type = "file"; inp.accept = ".csv"; inp.multiple = true; inp.style.display = "none";
    inp.onchange = function () {
      var l = Array.prototype.slice.call(inp.files || []); inp.remove(); if (!l.length) return;
      var listo = ocupado("ccfgCsv", "⏳ Subiendo...");
      Promise.all(l.map(function (f) {
        return new Promise(function (ok, mal) {
          var r = new FileReader();
          r.onload = function () { var s = String(r.result || ""); ok({ nombre: f.name, base64: s.slice(s.indexOf(",") + 1) }); };
          r.onerror = function () { mal(new Error("No se pudo leer " + f.name)); };
          r.readAsDataURL(f);
        });
      })).then(function (archivos) {
        google.script.run.withSuccessHandler(function (r) {
          listo();
          if (!r || r.status !== "OK") { window.ccReporteSetEstadoGeneral_("ERROR", r && r.message ? r.message : "No se pudo subir el CSV."); return; }
          if (!(r.creados || []).length) { window.ccReporteSetEstadoGeneral_("WARN", (r.message || "") + " No había nada nuevo."); return; }
          window.ccReporteSetEstadoGeneral_("OK", "✅ " + (r.message || "CSV subido.") + " Se procesa solo y el archivo se descarta al terminar.");
          window.ccReporteSeguirProceso_();
        }).withFailureHandler(function (e) { listo(); window.ccReporteSetEstadoGeneral_("ERROR", "No se pudo subir el CSV: " + msg(e)); }).ccSubirCsvCircuitoApp({ ctx: ctx(), archivos: archivos });
      }).catch(function (e) { listo(); window.ccReporteSetEstadoGeneral_("ERROR", msg(e)); });
    };
    document.body.appendChild(inp); inp.click();
  };
  window.ccReporteActualizarBaseGeneralIndex_ = function () {
    var listo = ocupado("ccfgActualizar", "⏳");
    google.script.run.withSuccessHandler(function (r) {
      listo(); if (!r || r.status !== "OK") { window.ccReporteSetEstadoGeneral_("ERROR", r && r.message ? r.message : "No se pudo actualizar."); return; }
      window.ccReporteSeguirProceso_();
    }).withFailureHandler(function (e) { listo(); window.ccReporteSetEstadoGeneral_("ERROR", "No se pudo actualizar: " + msg(e)); }).ccActualizarSoloComparacionesApp();
  };
  window.ccReporteAbrirProyecciones_ = function () { var c = el("ccpmCard"); if (c) { c.classList.toggle("d-none"); if (!c.classList.contains("d-none")) c.scrollIntoView({ behavior: "smooth", block: "nearest" }); } };

  // ---------- Mail y Excel ----------
  function parte() { var s = el("ccfgParte"); return s && PARTES[s.value] ? s.value : "COMPLETO"; }
  window.ccReporteEnviarIndex_ = async function (destino) {
    var err = window.ccFiltroGeneralValidar_(); if (err) { window.ccReporteSetEstadoGeneral_("WARN", err); return; }
    var p = pedido(), pa = parte(), nom = destino === "AMBOS" ? "Campana y Escobar 2" : destino;
    if (!(await t24Confirmar("¿Enviar \"" + PARTES[pa] + "\" de " + nom + "?\n\nPeríodo: " + corta(p.desde) + " al " + corta(p.hasta) + ".\nVa a los destinatarios de Configuraciones → Circuito de Camiones." + (pendVista ? "\n\n⚠️ " + pendVista.replace(/,/g, ", ") + " todavía se está actualizando: el reporte puede salir incompleto." : "")))) return;
    var bs = ["ccfgMailCampana", "ccfgMailEscobar", "ccfgMailAmbos"]; bs.forEach(function (i) { if (el(i)) el(i).disabled = true; });
    var listo = function () { bs.forEach(function (i) { if (el(i)) el(i).disabled = false; }); };
    window.ccReporteSetEstadoGeneral_("INFO", "Armando y enviando \"" + PARTES[pa] + "\" de " + nom + "...");
    google.script.run.withSuccessHandler(function (r) { listo(); window.ccReporteSetEstadoGeneral_(r && r.status === "OK" ? "OK" : r && r.status === "REVISAR" ? "WARN" : "ERROR", r && r.message ? r.message : "No se pudo enviar."); })
      .withFailureHandler(function (e) { listo(); window.ccReporteSetEstadoGeneral_("ERROR", "Error enviando: " + msg(e)); })
      .ccReporteEnviarSeleccionApp({ parte: pa, destino: destino, desde: p.desde, hasta: p.hasta, tipo: "AMBOS", tipoPeriodo: p.tipoPeriodo, fechaReferencia: p.fechaReferencia });
  };
  window.ccFiltroGeneralExcel_ = function () {
    var err = window.ccFiltroGeneralValidar_(); if (err) { window.ccReporteSetEstadoGeneral_("WARN", err); return; }
    var p = pedido(), pa = parte(), listo = ocupado("ccfgExcel", "⏳ Armando...");
    if (pa === "PROYECCION" || pa === "PERMANENCIA") { // se arman acá con los datos ya bajados
      var ir = function () { listo(); var v = pa === "PROYECCION" ? "CONCILIACION" : "PERMANENCIA"; pintarVista(v); if (pa === "PROYECCION") ccpDescargarExcelIndex(); else window.ccpermExcel_(); };
      if (S && S.k === clave(p)) ir(); else window.ccVerTodo_().then(function (d) { if (d) ir(); else listo(); });
      return;
    }
    google.script.run.withSuccessHandler(function (r) {
      listo(); if (!r || r.status !== "OK") { window.ccReporteSetEstadoGeneral_("ERROR", r && r.message ? r.message : "No se pudo armar el Excel."); return; }
      var bin = atob(r.base64), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      var url = URL.createObjectURL(new Blob([arr], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
      var a = document.createElement("a"); a.href = url; a.download = r.nombre || "Circuito_Camiones.xlsx"; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }).withFailureHandler(function (e) { listo(); window.ccReporteSetEstadoGeneral_("ERROR", "Error armando el Excel: " + msg(e)); })
      .ccDescargarExcelPeriodoApp({ deposito: p.deposito, tipoPeriodo: p.tipoPeriodo, fechaReferencia: p.fechaReferencia, parte: pa });
  };

  // ---------- Permisos ----------
  // Usuarios con depósito fijo ven solo su depósito; algunos no envían mails (solo descargan).
  var SIN_ENVIO = ["CAMILA_ESCOBAR"];
  function claveUsuario() { return typeof usuarioActivo !== "undefined" && usuarioActivo ? String(usuarioActivo.clave || usuarioActivo.usuario || usuarioActivo.nombre || "").toUpperCase() : ""; }
  function admin() { return typeof esAdmin === "function" && esAdmin(); }
  window.ccPuedeEnviarCircuito_ = function () { return SIN_ENVIO.indexOf(claveUsuario()) < 0; };
  window.ccPuedeSubirCsvCircuito_ = function () { return admin() || ["ANDRES", "MARCELO", "CAMILA_ESCOBAR"].indexOf(claveUsuario()) >= 0; };
  function aplicarPermisos() {
    var dep = el("ccfgDeposito"); if (!dep) return;
    dep.disabled = false;
    if (typeof usuarioActivo !== "undefined" && usuarioActivo && usuarioActivo.puedeCambiarDeposito === false && !admin()) {
      var propio = String(usuarioActivo.deposito || usuarioActivo.depositoOriginal || "").toUpperCase();
      if (propio === "CAMPANA" || propio === "ESCOBAR 2") { dep.value = propio; dep.disabled = true; }
    }
    var enviar = window.ccPuedeEnviarCircuito_(), subir = window.ccPuedeSubirCsvCircuito_();
    document.querySelectorAll("#ccfgBarra [data-ccmail]").forEach(function (b) { b.classList.toggle("d-none", !enviar); });
    ["ccfgCsv", "ccfgActualizar"].forEach(function (i) { el(i).classList.toggle("d-none", !subir); });
    if (typeof ccpmInstalar_ === "function") ccpmInstalar_();
    pintarAtajos();
  }
  window.ccFiltroGeneralAplicarPermisos_ = aplicarPermisos;

  // ---------- Barra ----------
  function armar() {
    var ref = el("ccReporteEstadoGeneral"); if (!ref) return false;
    if (el("ccfgBarra")) return true;
    // Botones viejos del encabezado: ahora están todos en la barra.
    var viejo = el("btnCcReporteActualizarGeneral"); if (viejo) { var txt = viejo.parentNode.querySelector(".text-muted"); if (txt) txt.innerText = "Los tres módulos usan la misma base y se actualizan juntos."; viejo.remove(); }
    var amb = el("btnCcReporteEnviarAmbos"), card = amb ? amb.closest(".card") : null; if (card) card.remove();
    var r = rangoAtajo("MES"), at = function (t, n) { return '<button type="button" class="btn btn-outline-primary btn-sm" data-ccfg="' + t + '" onclick="ccFiltroGeneralAtajo_(\'' + t + '\')">' + n + '</button>'; };
    var div = document.createElement("div");
    div.id = "ccfgBarra"; div.className = "border rounded p-2 mt-3 bg-light";
    div.innerHTML =
      '<div class="row g-2 align-items-end">' +
        '<div class="col-12 col-md-3"><label class="form-label small fw-bold mb-1" for="ccfgDeposito">Depósito</label><select id="ccfgDeposito" class="form-select" onchange="ccFiltroGeneralCambio_()"><option value="CAMPANA">CAMPANA</option><option value="ESCOBAR 2">ESCOBAR 2</option></select></div>' +
        '<div class="col-6 col-md-2"><label class="form-label small fw-bold mb-1" for="ccfgDesde">Desde</label><input id="ccfgDesde" type="date" class="form-control" onchange="ccFiltroGeneralCambio_()"></div>' +
        '<div class="col-6 col-md-2"><label class="form-label small fw-bold mb-1" for="ccfgHasta">Hasta</label><input id="ccfgHasta" type="date" class="form-control" onchange="ccFiltroGeneralCambio_()"></div>' +
        '<div class="col-12 col-md-5 d-flex gap-1 flex-wrap">' + at("SEMANA", "Esta semana") + at("QUINCENA", "Esta quincena") + at("MES", "Este mes") + at("MES_ANT", "Mes anterior") +
          '<button type="button" id="ccfgVer" class="btn btn-success fw-bold ms-auto" onclick="ccFiltroGeneralVer_()">🔍 Ver</button></div>' +
      '</div>' +
      '<div class="form-text mt-1">Trae los tres módulos juntos. Máximo 31 días. <span id="ccfgInfo"></span></div>' +
      '<hr class="my-2">' +
      '<div class="row g-2 align-items-end">' +
        '<div class="col-12 col-md-4"><label class="form-label small fw-bold mb-1" for="ccfgParte">Qué mandar o descargar</label><select id="ccfgParte" class="form-select"><option value="COMPLETO">Completo (los 3 en uno)</option><option value="CIRCUITO">Solo circuito</option><option value="PROYECCION">Solo proyección y conciliación</option><option value="PERMANENCIA">Solo permanencia</option></select></div>' +
        '<div class="col-12 col-md-8 d-flex gap-1 flex-wrap">' +
          '<button type="button" id="ccfgMailCampana" data-ccmail="1" class="btn btn-outline-success fw-bold btn-sm" onclick="ccReporteEnviarIndex_(\'CAMPANA\')">📧 Campana</button>' +
          '<button type="button" id="ccfgMailEscobar" data-ccmail="1" class="btn btn-outline-success fw-bold btn-sm" onclick="ccReporteEnviarIndex_(\'ESCOBAR 2\')">📧 Escobar 2</button>' +
          '<button type="button" id="ccfgMailAmbos" data-ccmail="1" class="btn btn-success fw-bold btn-sm" onclick="ccReporteEnviarIndex_(\'AMBOS\')">📧 Los dos</button>' +
          '<button type="button" id="ccfgExcel" class="btn btn-outline-dark fw-bold btn-sm" onclick="ccFiltroGeneralExcel_()">⬇️ Excel</button></div>' +
      '</div>' +
      '<hr class="my-2">' +
      '<div class="d-flex gap-1 flex-wrap align-items-center">' +
        '<button type="button" id="ccfgCsv" class="btn btn-primary fw-bold btn-sm" onclick="ccReporteSubirCsv_()">📄 Subir CSV de viajes</button>' +
        '<button type="button" id="ccfgProy" class="btn btn-primary fw-bold btn-sm d-none" onclick="ccReporteAbrirProyecciones_()">📈 Subir proyecciones</button>' +
        '<button type="button" id="ccfgActualizar" class="btn btn-outline-secondary btn-sm" title="Solo si hay movimientos SAP nuevos" onclick="ccReporteActualizarBaseGeneralIndex_()">🔄 Actualizar SAP</button>' +
      '</div><div id="ccfgProceso" class="d-none" role="status"></div><div id="ccfgCobertura" class="small mt-2"></div>';
    ref.parentNode.insertBefore(div, ref);
    var tabs = el("btnCcReporteVistaCircuito"); if (tabs) { ref.parentNode.appendChild(tabs.parentNode); } // los módulos, debajo de la barra
    var proy = el("ccpmCard"), caja = ref.closest(".card"); if (proy && caja) caja.parentNode.insertBefore(proy, caja.nextSibling);
    var activo = depositoActivo(); if (activo) { depVisto = activo; el("ccfgDeposito").value = activo; }
    el("ccfgDesde").value = r[0]; el("ccfgHasta").value = r[1];
    aplicarPermisos();
    return true;
  }
  var n = 0;
  (function esperar() { if (!armar() && n++ < 240) setTimeout(esperar, 500); })();
})();

