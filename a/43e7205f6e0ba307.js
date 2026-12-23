
(function () {
  var D = null, charts = {};
  // 30/11/2026: filtros por rango para revisar los pendientes de análisis más rápido.
  var RANGO = "";
  function rangoDe(v) { var m = Number(v.minutos); if (!(m > 120)) return "OTRO"; return m > 240 ? "4+" : m > 180 ? "3-4" : "2-3"; }
  function enRango(v) { return !RANGO || rangoDe(v) === RANGO; }
  function pintarRangos() {
    var cont = document.getElementById("ccpermRangos"); if (!cont || !D) return;
    var c = { "": D.aConfirmar.length, "2-3": 0, "3-4": 0, "4+": 0, "OTRO": 0 };
    D.aConfirmar.forEach(function (v) { c[rangoDe(v)]++; });
    var ops = [["", "Todos"], ["2-3", "2 a 3 h"], ["3-4", "3 a 4 h"], ["4+", "Más de 4 h"], ["OTRO", "Cerraron otro día"]];
    cont.innerHTML = ops.filter(function (o) { return o[0] !== "OTRO" || c.OTRO; }).map(function (o) {
      return '<button type="button" class="btn btn-sm ' + (RANGO === o[0] ? "btn-warning" : "btn-outline-secondary") + '" onclick="ccpermFiltrarRango_(\'' + o[0] + '\')">' + o[1] + ' <span class="badge bg-light text-dark">' + c[o[0]] + '</span></button>';
    }).join("");
  }
  window.ccpermFiltrarRango_ = function (r) { RANGO = r; var t = document.getElementById("ccpermTodos"); if (t) t.checked = false; if (D) pintar(); };
  var NOMBRE_COND = { NORMAL: "Cuenta", A_CONFIRMAR: "Pendiente de análisis", CONFIRMADO_OK: "Confirmado OK", NO_RECONOCIDO: "No reconocido", SIN_TIEMPO: "Sin tiempo" };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function hm(s) { return String(s || "").replace("T", " ").slice(0, 16); }
  function usuario() { return String(typeof usuarioActivo !== "undefined" && usuarioActivo ? (usuarioActivo.clave || usuarioActivo.nombre || "") : "").toUpperCase(); }

  // ADMIN, Andrés (Campana) y Marcelo (Escobar 2) pueden subir archivos y confirmar viajes de su depósito.
  window.ccPuedeCargarCircuito_ = function (deposito) {
    var u = usuario();
    if (u === "ADMIN" || (typeof esAdmin === "function" && esAdmin())) return true;
    var propio = { ANDRES: "CAMPANA", MARCELO: "ESCOBAR 2" }[u];
    if (!propio) return false;
    return !deposito || String(deposito).toUpperCase() === propio;
  };

  function estado(tipo, txt) {
    var el = document.getElementById("ccpermEstado"); if (!el) return;
    el.className = "alert small mt-3 mb-0 " + ({ OK: "alert-success", WARN: "alert-warning", ERROR: "alert-danger" }[tipo] || "alert-info");
    el.textContent = txt || "";
    el.classList.toggle("d-none", !txt);
  }

  function params() {
    // Depósito y fechas salen de la barra de arriba (los mismos para los tres reportes).
    var fg = window.ccFiltroGeneral_(); return { deposito: fg.deposito, desde: fg.desde, hasta: fg.hasta };
  }

  // 17/12/2026: los datos los trae "Ver" una sola vez para los 3 módulos (circuito-camiones-menu). Acá solo se pinta lo recibido.
  window.ccpermAplicar_ = function (r) {
    if (!r || r.status !== "OK") { D = null; document.getElementById("ccpermCuerpo").classList.add("d-none"); estado("ERROR", r && r.message ? r.message : "No se pudo calcular."); return; }
    D = r; estado("", ""); pintar();
  };
  // Solo este módulo (después de marcar OK / No OK).
  window.ccpermCargar_ = function () {
    google.script.run.withSuccessHandler(function (r) {
      if (!r || r.status !== "OK") { estado("ERROR", r && r.message ? r.message : "No se pudo calcular."); return; }
      D = r; pintar(); if (typeof ccVerCambioPermanencia_ === "function") ccVerCambioPermanencia_(r);
    }).withFailureHandler(function (e) { estado("ERROR", "Error: " + (e && e.message ? e.message : e)); }).ccPermDatosApp(params());
  };

  function kpi(t, v, cls) { return '<div class="col-6 col-md-3 col-xl"><div class="ccperm-kpi ' + (cls || "") + '"><div class="t">' + esc(t) + '</div><div class="v">' + esc(v) + '</div></div></div>'; }

  function pintar() {
    document.getElementById("ccpermCuerpo").classList.remove("d-none");
    var r = D.resumen;
    document.getElementById("ccpermTitulo").textContent = "⏱️ " + D.deposito + " · " + D.desde.split("-").reverse().join("/") + " al " + D.hasta.split("-").reverse().join("/");
    document.getElementById("ccpermKpis").innerHTML =
      kpi("Viajes registrados", r.registrados) +
      kpi("Promedio permanencia", r.promedio || "—", r.promedioMin === null ? "" : (r.cumple ? "ok" : "mal")) +
      kpi("% dentro de 2 h", r.pctDentro + "%") +
      kpi("Camiones por hora", r.camionesPorHora === null ? "—" : r.camionesPorHora) +
      kpi("Camiones por día", r.camionesPorDia === null ? "—" : r.camionesPorDia) +
      kpi("Pendientes de análisis", r.aConfirmar, r.aConfirmar ? "aviso" : "") +
      kpi("No reconocidos", r.noReconocidos, r.noReconocidos ? "mal" : "") +
      kpi("Cerraron otro día", r.casosRevisar);
    var puede = window.ccPuedeCargarCircuito_(D.deposito);
    document.getElementById("ccpermAcciones").classList.toggle("d-none", !puede);
    document.getElementById("ccpermTodos").disabled = !puede;

    document.getElementById("ccpermCantConfirmar").textContent = D.aConfirmar.length;
    pintarRangos();
    var confVisibles = D.aConfirmar.filter(enRango);
    document.getElementById("ccpermTablaConfirmar").innerHTML = confVisibles.length ? confVisibles.map(function (v) {
      return '<tr><td><input type="checkbox" class="ccperm-chk" value="' + esc(v.key) + '"' + (puede ? "" : " disabled") + '></td><td>' + esc(v.fecha.split("-").reverse().join("/")) + '</td><td>' + esc(v.viaje) + '</td><td>' + esc(v.patente) +
        '</td><td>' + esc(v.transportista) + '</td><td>' + esc(hm(v.arribo)) + '</td><td>' + esc(hm(v.cierre)) + '</td><td class="fw-bold">' + esc(v.permanencia) + '</td><td>' + esc(v.motivoRevision) + '</td></tr>';
    }).join("") : '<tr><td colspan="9" class="text-center text-muted">' + (D.aConfirmar.length ? 'No hay pendientes en este filtro.' : 'No hay viajes pendientes de análisis.') + '</td></tr>';

    document.getElementById("ccpermCantNoRec").textContent = D.noReconocidos.length;
    document.getElementById("ccpermTablaNoRec").innerHTML = D.noReconocidos.length ? D.noReconocidos.map(function (v) {
      return '<tr><td>' + esc(v.fecha.split("-").reverse().join("/")) + '</td><td>' + esc(v.viaje) + '</td><td>' + esc(v.patente) + '</td><td>' + esc(v.permanencia) + '</td><td>' + esc(v.motivo) + '</td><td>' + esc(v.decididoPor) +
        '</td><td>' + (puede ? '<button class="btn btn-link btn-sm p-0" type="button" onclick="ccpermQuitar_(\'' + esc(v.key).replace(/'/g, "\\'") + '\')">Quitar marca</button>' : "") + '</td></tr>';
    }).join("") : '<tr><td colspan="7" class="text-center text-muted">Ninguno.</td></tr>';

    document.getElementById("ccpermCantRevisar").textContent = D.casosRevisar.length;
    document.getElementById("ccpermTablaRevisar").innerHTML = D.casosRevisar.length ? D.casosRevisar.map(function (v) {
      return '<tr><td>' + esc(v.fecha.split("-").reverse().join("/")) + '</td><td>' + esc(v.viaje) + '</td><td>' + esc(v.patente) + '</td><td>' + esc(hm(v.arribo)) + '</td><td>' + esc(hm(v.cierre)) + '</td><td>' + esc(NOMBRE_COND[v.condicion] || v.condicion) + '</td></tr>';
    }).join("") : '<tr><td colspan="6" class="text-center text-muted">Ninguno.</td></tr>';

    window.ccpermPintarDetalle_();
    graficos();
  }

  window.ccpermPintarDetalle_ = function () {
    if (!D) return;
    var cond = document.getElementById("ccpermFiltroCond").value, q = String(document.getElementById("ccpermBuscar").value || "").trim().toUpperCase();
    var lista = D.viajes.filter(function (v) {
      if (cond === "CUENTA" && !v.cuenta) return false;
      if (cond === "EXCEDIDOS" && !(v.cuenta && v.minutos > D.limiteMin)) return false;
      if (cond === "A_CONFIRMAR" && v.condicion !== "A_CONFIRMAR") return false;
      if (cond === "NO_RECONOCIDO" && v.condicion !== "NO_RECONOCIDO") return false;
      if (cond === "OTRO_DIA" && !v.cierreOtroDia) return false;
      if (cond === "FUERA" && !v.fueraHorario) return false;
      if (cond === "SIN_TIEMPO" && v.condicion !== "SIN_TIEMPO") return false;
      if (q && (v.patente + " " + v.viaje + " " + v.transportista).toUpperCase().indexOf(q) < 0) return false;
      return true;
    });
    document.getElementById("ccpermCantDetalle").textContent = lista.length;
    document.getElementById("ccpermTablaDetalle").innerHTML = lista.slice(0, 1500).map(function (v) {
      var rojo = v.cuenta && v.minutos > D.limiteMin;
      return '<tr><td>' + esc(v.fecha.split("-").reverse().join("/")) + '</td><td>' + esc(v.viaje) + '</td><td>' + esc(v.patente) + '</td><td>' + esc(v.transportista) + '</td><td>' + esc(hm(v.arribo)) + '</td><td>' + esc(hm(v.cierre)) +
        '</td><td class="fw-bold' + (rojo ? " text-danger" : "") + '">' + esc(v.permanencia) + '</td><td>' + esc(NOMBRE_COND[v.condicion] || v.condicion) + '</td><td>' + (v.fueraHorario ? "Sí" : "") + '</td></tr>';
    }).join("") || '<tr><td colspan="9" class="text-center text-muted">Sin viajes con ese filtro.</td></tr>';
  };

  function grafico(id, cfg) {
    if (typeof Chart === "undefined") return;
    if (charts[id]) { try { charts[id].destroy(); } catch (e) {} }
    var c = document.getElementById(id); if (!c) return;
    cfg.options = Object.assign({ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }, cfg.options || {});
    charts[id] = new Chart(c.getContext("2d"), cfg);
  }

  function graficos() {
    grafico("ccpermChartDia", { type: "bar", data: {
      labels: D.dias.map(function (d) { return d.fecha.slice(8, 10) + "/" + d.fecha.slice(5, 7); }),
      datasets: [
        { type: "line", label: "Límite 2 h (min)", data: D.dias.map(function () { return D.limiteMin; }), borderColor: "#dc3545", pointRadius: 0, borderWidth: 2 },
        { label: "Promedio (min)", data: D.dias.map(function (d) { return d.promedioMin; }), backgroundColor: D.dias.map(function (d) { return d.promedioMin > D.limiteMin ? "#dc3545" : "#0b6b57"; }) },
        { type: "line", label: "Camiones", data: D.dias.map(function (d) { return d.viajes; }), borderColor: "#6c757d", yAxisID: "y2", pointRadius: 2 }
      ] }, options: { scales: { y: { title: { display: true, text: "minutos" } }, y2: { position: "right", grid: { display: false }, title: { display: true, text: "camiones" } } } } });
    var rangos = [0, 0, 0, 0, 0, 0];
    D.viajes.forEach(function (v) { if (v.minutos === null) return; var m = v.minutos; rangos[m <= 60 ? 0 : m <= 120 ? 1 : m <= 180 ? 2 : m <= 240 ? 3 : 4]++; });
    rangos[5] = D.resumen.sinTiempo;
    grafico("ccpermChartRango", { type: "doughnut", data: { labels: ["Hasta 1 h", "1 a 2 h", "2 a 3 h", "3 a 4 h", "Más de 4 h", "Sin tiempo"],
      datasets: [{ data: rangos, backgroundColor: ["#198754", "#20c997", "#ffc107", "#fd7e14", "#dc3545", "#adb5bd"] }] } });
    grafico("ccpermChartHora", { type: "bar", data: { labels: D.horas.map(function (h) { return h.hora + ":00"; }),
      datasets: [{ label: "Camiones por día", data: D.horas.map(function (h) { return h.camionesPorDia; }), backgroundColor: "#0b6b57" },
        { type: "line", label: "Promedio permanencia (min)", data: D.horas.map(function (h) { return h.promedioMin; }), borderColor: "#dc3545", yAxisID: "y2" }] },
      options: { scales: { y2: { position: "right", grid: { display: false } } } } });
    var t = D.transportistas.slice(0, 10);
    grafico("ccpermChartTransp", { type: "bar", data: { labels: t.map(function (x) { return String(x.transportista).slice(0, 22); }),
      datasets: [{ label: "Promedio (min)", data: t.map(function (x) { return x.promedioMin; }), backgroundColor: t.map(function (x) { return x.promedioMin > D.limiteMin ? "#dc3545" : "#0b6b57"; }) }] },
      options: { indexAxis: "y" } });
  }

  window.ccpermMarcarTodos_ = function (v) { document.querySelectorAll(".ccperm-chk").forEach(function (c) { if (!c.disabled) c.checked = v; }); };

  // 30/11/2026: el cambio se ve al instante en pantalla y se guarda en segundo plano.
  // Si el servidor falla, se avisa y se vuelve a traer lo real (no se pierde nada).
  var ccpermPend_ = 0;
  function aplicarLocal(lista) {
    if (!D) return;
    var usr = (typeof usuarioActivo !== "undefined" && usuarioActivo && (usuarioActivo.nombre || usuarioActivo.usuario)) || "";
    lista.forEach(function (d) {
      var vi = (D.viajes || []).find(function (v) { return v.key === d.key; }) || {};
      var enConf = D.aConfirmar.find(function (v) { return v.key === d.key; });
      var enNo = D.noReconocidos.find(function (v) { return v.key === d.key; });
      D.aConfirmar = D.aConfirmar.filter(function (v) { return v.key !== d.key; });
      D.noReconocidos = D.noReconocidos.filter(function (v) { return v.key !== d.key; });
      var base = enConf || enNo || vi;
      if (d.estado === "NO_OK") {
        D.noReconocidos.unshift({ key: d.key, fecha: base.fecha || vi.fecha || "", viaje: base.viaje || vi.viaje || "", patente: base.patente || vi.patente || "", permanencia: base.permanencia || vi.permanencia || "", motivo: d.motivo, decididoPor: usr });
        vi.condicion = "NO_RECONOCIDO"; vi.cuenta = false;
      } else if (d.estado === "OK") {
        vi.condicion = "CUENTA"; vi.cuenta = true;
      } else {
        D.aConfirmar.unshift({ key: d.key, fecha: base.fecha || vi.fecha || "", viaje: base.viaje || vi.viaje || "", patente: base.patente || vi.patente || "", transportista: base.transportista || vi.transportista || "", arribo: base.arribo || vi.arribo || "", cierre: base.cierre || vi.cierre || "", permanencia: base.permanencia || vi.permanencia || "", motivoRevision: vi.motivoRevision || "Sin marca" });
        vi.condicion = "A_CONFIRMAR"; vi.cuenta = false;
      }
    });
    if (D.resumen) { D.resumen.aConfirmar = D.aConfirmar.length; D.resumen.noReconocidos = D.noReconocidos.length; }
    try { pintar(); } catch (e) {}
  }
  function recargarSilencioso() {
    google.script.run.withSuccessHandler(function (r) {
      if (r && r.status === "OK" && !ccpermPend_ && D && r.deposito === D.deposito && r.desde === D.desde && r.hasta === D.hasta) { D = r; try { pintar(); } catch (e) {} if (typeof ccVerCambioPermanencia_ === "function") ccVerCambioPermanencia_(r); }
    }).withFailureHandler(function () {}).ccPermDatosApp(params());
  }
  function enviarDecisiones(lista) {
    ccpermPend_++;
    aplicarLocal(lista);
    var mi = document.getElementById("ccpermMotivo"); if (mi && lista.some(function (d) { return d.estado === "NO_OK"; })) mi.value = "";
    estado("INFO", "⏳ Guardando " + lista.length + " cambio(s)... ya se ve en pantalla; no cierres la app hasta que diga Guardado.");
    google.script.run.withSuccessHandler(function (r) {
      ccpermPend_--;
      if (!r || r.status !== "OK") { estado("ERROR", "❌ No se guardó: " + (r && r.message ? r.message : "error") + ". Se volvió a lo real."); window.ccpermCargar_(); return; }
      if (!ccpermPend_) { estado("OK", "✅ Guardado. " + (r.message || "")); recargarSilencioso(); }
    }).withFailureHandler(function (e) {
      ccpermPend_--;
      estado("ERROR", "❌ No se guardó (" + (e && e.message ? e.message : e) + "). Se volvió a lo real; probá de nuevo.");
      window.ccpermCargar_();
    }).ccPermDecidirApp({ ctx: typeof t24ContextoSesionDispositivo_ === "function" ? t24ContextoSesionDispositivo_() : null, deposito: D.deposito, decisiones: lista });
  }

  window.ccpermDecidir_ = async function (est) {
    var keys = Array.prototype.slice.call(document.querySelectorAll(".ccperm-chk:checked")).map(function (c) { return c.value; });
    if (!keys.length) { alert("Marcá uno o más viajes (o todos con la casilla de arriba)."); return; }
    var motivo = "";
    if (est === "NO_OK") {
      motivo = String((document.getElementById("ccpermMotivo") || {}).value || "").trim();
      if (!motivo) { estado("WARN", "Escribí el motivo en el casillero de al lado de No OK."); var mi = document.getElementById("ccpermMotivo"); if (mi) mi.focus(); return; }
    } else {
      var ok = typeof t24Confirmar === "function" ? await t24Confirmar("¿Marcar " + keys.length + " viaje(s) como OK? Van a contar para el promedio.") : confirm("¿Marcar " + keys.length + " viaje(s) como OK?");
      if (!ok) return;
    }
    enviarDecisiones(keys.map(function (k) { return { key: k, estado: est, motivo: motivo }; }));
  };

  window.ccpermQuitar_ = function (key) { enviarDecisiones([{ key: key, estado: "" }]); };

  window.ccpermExcel_ = function () {
    if (!D) { alert("Primero tocá Ver."); return; }
    if (typeof XLSX === "undefined") { alert("La librería de Excel todavía no cargó. Probá en unos segundos."); return; }
    var r = D.resumen, wb = XLSX.utils.book_new();
    function hoja(nombre, filas) { XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(filas), nombre); }
    hoja("Permanencia", [["Tiempos de permanencia", D.deposito, D.desde + " al " + D.hasta], [],
      ["Viajes registrados", r.registrados], ["Contados", r.contados], ["Promedio (h:mm)", r.promedio], ["Cumple 2 h", r.promedioMin === null ? "Sin datos" : (r.cumple ? "SI" : "NO")],
      ["% dentro de 2 h", r.pctDentro], ["A confirmar", r.aConfirmar], ["No reconocidos", r.noReconocidos], ["Cerraron otro día", r.casosRevisar],
      ["Sin tiempo", r.sinTiempo], ["Fuera de horario", r.fueraHorario], ["Camiones por hora", r.camionesPorHora], ["Camiones por día", r.camionesPorDia], [],
      ["Fecha", "Viajes", "Contados", "Promedio (h:mm)", "Dentro 2 h", "Más de 2 h", "A confirmar", "Horas operativas", "Camiones por hora"]]
      .concat(D.dias.map(function (d) { return [d.fecha, d.viajes, d.contados, d.promedio, d.dentro, d.excedidos, d.aConfirmar, d.horasOperativas, d.camionesPorHora]; })));
    var cab = ["Fecha", "Viaje", "Patente", "Acoplado", "Transportista", "Estado", "Arribo", "Cierre", "Permanencia", "Minutos", "Fuera de horario", "Cerró otro día", "Motivo revisión", "Condición", "Decisión", "Motivo", "Confirmó"];
    function filas(l) { return [cab].concat(l.map(function (v) { return [v.fecha, v.viaje, v.patente, v.acoplado, v.transportista, v.estado, hm(v.arribo), hm(v.cierre), v.permanencia, v.minutos, v.fueraHorario ? "SI" : "", v.cierreOtroDia ? "SI" : "", v.motivoRevision, NOMBRE_COND[v.condicion] || v.condicion, v.decision, v.motivo, v.decididoPor]; })); }
    hoja("Viajes a confirmar", filas(D.aConfirmar));
    hoja("No reconocidos", filas(D.noReconocidos));
    hoja("Casos a revisar", filas(D.casosRevisar));
    hoja("Detalle", filas(D.viajes));
    hoja("Criterios", [["Tema", "Criterio"],
      ["Límite", "2 h por viaje, medido como promedio mensual."],
      ["Pendientes de análisis", "Más de 2 h o cerrados otro día. Sin revisar no cuentan; OK cuentan; No OK no cuentan y van a No reconocidos."],
      ["Horario Escobar 2", "Lunes a viernes 8:00 a 17:00."],
      ["Horario Campana", "Lunes a viernes 7:30 a 16:30 y sábados 7:30 a 11:30."],
      ["Camiones por hora", "Viajes ÷ horas operativas de los días con viajes."]]);
    XLSX.writeFile(wb, "Permanencia_" + D.deposito.replace(/\s+/g, "_") + "_" + D.desde + "_" + D.hasta + ".xlsx");
  };

  // El Reporte Circuito de Camiones lo ve todo el mundo (cada uno puede bajar cualquier período).
  var n3 = 0;
  (function todosVen() {
    if (typeof window.usuarioPuede !== "function") { if (n3++ < 400) setTimeout(todosVen, 300); return; }
    if (window.usuarioPuede.__cc) return;
    var orig = window.usuarioPuede;
    window.usuarioPuede = function (permiso) {
      if (permiso === "CIRCUITO_CAMIONES" && typeof usuarioActivo !== "undefined" && usuarioActivo) return true;
      return orig.apply(this, arguments);
    };
    window.usuarioPuede.__cc = true;
  })();
})();

