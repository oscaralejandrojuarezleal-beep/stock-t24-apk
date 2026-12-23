
(function () {
  var R = null;
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function n(v) { v = Number(v) || 0; return v.toLocaleString("es-AR", { maximumFractionDigits: 2 }); }
  function f(d) { return String(d || "").split("-").reverse().join("/"); }
  function estado(tipo, txt) {
    var el = document.getElementById("trzcEstado"); if (!el) return;
    el.className = "alert small mt-3 mb-0 " + ({ OK: "alert-success", ERROR: "alert-danger", WARN: "alert-warning" }[tipo] || "alert-info");
    el.textContent = txt || ""; el.classList.toggle("d-none", !txt);
  }
  function hoyMenos(dias) { var d = new Date(); d.setDate(d.getDate() - dias); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }

  var ini = 0;
  (function inicial() {
    var a = document.getElementById("trzcDesde"); if (!a) { if (ini++ < 200) setTimeout(inicial, 500); return; }
    if (!a.value) a.value = hoyMenos(30);
    var b = document.getElementById("trzcHasta"); if (b && !b.value) b.value = hoyMenos(0);
    var dep = document.getElementById("trzcDeposito");
    var act = typeof obtenerDepositoActivo === "function" ? String(obtenerDepositoActivo() || "").toUpperCase() : "";
    if (dep && (act === "CAMPANA" || act === "ESCOBAR 2")) dep.value = act;
  })();

  window.trzcAgregarVto_ = function () {
    var cont = document.getElementById("trzcVtos");
    var fila = document.createElement("div");
    fila.className = "d-flex gap-2 align-items-center trzc-vto";
    fila.innerHTML = '<input type="text" class="form-control form-control-sm trzc-vto-cod" style="max-width:140px" placeholder="Código">' +
      '<input type="date" class="form-control form-control-sm trzc-vto-fecha" style="max-width:170px">' +
      '<button class="btn btn-sm btn-outline-danger" type="button">✕</button>';
    fila.querySelector("button").onclick = function () { fila.remove(); };
    cont.appendChild(fila);
  };

  function filtros() {
    var vtos = {};
    document.querySelectorAll(".trzc-vto").forEach(function (fl) {
      var c = String(fl.querySelector(".trzc-vto-cod").value || "").trim(), d = fl.querySelector(".trzc-vto-fecha").value;
      if (!c || !d) return;
      (vtos[c] = vtos[c] || []).push(d.split("-").reverse().join("/"));
    });
    return { deposito: document.getElementById("trzcDeposito").value, desde: document.getElementById("trzcDesde").value, hasta: document.getElementById("trzcHasta").value,
      codigos: document.getElementById("trzcCodigos").value, vencimientos: vtos };
  }

  window.trzcCalcular_ = function () {
    var btn = document.getElementById("trzcBtn"); btn.disabled = true;
    estado("INFO", "Calculando (stock SAP día por día y movimientos T24)...");
    google.script.run.withSuccessHandler(function (r) {
      btn.disabled = false;
      if (!r || r.status !== "OK") { estado("ERROR", r && r.message ? r.message : "No se pudo calcular."); return; }
      R = r; estado("OK", "Listo. Stock SAP tomado al " + f(r.stockSapAl) + "."); pintar();
    }).withFailureHandler(function (e) { btn.disabled = false; estado("ERROR", "Error: " + (e && e.message ? e.message : e)); }).trazabilidadControlApp(filtros());
  };

  function pintar() {
    var t = R.totales;
    function card(titulo, v, cls, ayuda) { return '<div class="col-6 col-md"><div class="border rounded-3 p-2 text-center h-100 ' + (cls || "") + '"><div class="small text-muted">' + titulo + '</div><div class="fs-5 fw-bold">' + n(v) + '</div>' + (ayuda ? '<div class="text-muted" style="font-size:11px;line-height:1.25">' + ayuda + '</div>' : '') + '</div></div>'; }
    var h = '<div class="row g-2 mb-2">' + card("Inicio", t.inicio, "", "Stock SAP el día antes de Desde") + card("Entraron", t.entraron, "", "Ingresos registrados en T24") + card("Salieron", t.salieron, "", "Egresos registrados en T24") + card("Cierre", t.cierre, "", "Stock SAP al día Hasta") +
      card("Control", t.control, Math.abs(t.control) > 0.001 ? "border-danger text-danger" : "border-success text-success", "Inicio + Entraron − Salieron − Cierre. 0 = T24 y SAP coinciden") +
      card("Remito manual", t.remitoManual, "", "Movimientos T24 sin DT, todavía sin SAP") + card("Baja a destiempo", t.bajaDestiempo, "", "Se compensa con otro día (±3 días)") + card("Sin explicar", t.sinExplicar, Math.abs(t.sinExplicar) > 0.001 ? "border-danger" : "", "No se compensa: revisar en Movimientos SAP") + '</div>';
    h += '<details class="small mb-3"><summary class="fw-bold">¿Qué significa cada cosa?</summary><table class="table table-sm mt-2 mb-0">' +
      R.guia.slice(R.guia.findIndex(function (g) { return g[0] === "Concepto"; }) + 1).map(function (g) { return '<tr><td class="fw-bold" style="white-space:nowrap">' + esc(g[0]) + '</td><td>' + esc(g[1]) + '</td></tr>'; }).join("") + '</table></details>';
    h += '<div class="table-responsive"><table class="table table-sm table-bordered"><thead class="table-success"><tr><th>Código</th><th>Descripción</th><th>Inicio</th><th>Entraron</th><th>Salieron</th><th>Cierre</th><th>Control</th><th>Remito manual</th><th>Baja a destiempo</th><th>Sin explicar</th></tr></thead><tbody>' +
      R.resumen.map(function (r) {
        return '<tr><td>' + esc(r.codigo) + '</td><td>' + esc(r.descripcion) + '</td><td>' + n(r.inicio) + '</td><td>' + n(r.entraron) + '</td><td>' + n(r.salieron) + '</td><td>' + n(r.cierre) +
          '</td><td class="fw-bold ' + (Math.abs(r.control) > 0.001 ? "text-danger" : "text-success") + '">' + n(r.control) + '</td><td>' + n(r.remitoManual) + '</td><td>' + n(r.bajaDestiempo) + '</td><td>' + n(r.sinExplicar) + '</td></tr>';
      }).join("") + '</tbody></table></div>';
    if (R.diferencias.length) {
      h += '<h6 class="fw-bold mt-3 mb-0">Diferencias por día (' + R.diferencias.length + ')</h6><div class="small text-muted mb-1">Neto = entradas − salidas del día. Diferencia = Neto T24 − Neto SAP. Se reparte en Remito manual, Baja a destiempo y Sin explicar.</div><div class="table-responsive" style="max-height:360px;overflow:auto"><table class="table table-sm"><thead><tr><th>Fecha</th><th>Código</th><th>Neto T24</th><th>Neto SAP</th><th>Diferencia</th><th>Remito manual</th><th>Baja a destiempo</th><th>Sin explicar</th><th>Compensa con</th></tr></thead><tbody>' +
        R.diferencias.map(function (d) { return '<tr><td>' + f(d.fecha) + '</td><td>' + esc(d.codigo) + '</td><td>' + n(d.netoT24) + '</td><td>' + n(d.netoSap) + '</td><td class="fw-bold">' + n(d.diferencia) + '</td><td>' + n(d.remitoManual) + '</td><td>' + n(d.bajaDestiempo) + '</td><td class="' + (Math.abs(d.sinExplicar) > 0.001 ? "text-danger fw-bold" : "") + '">' + n(d.sinExplicar) + '</td><td>' + esc(String(d.compensaCon || "").split(", ").map(f).join(", ")) + '</td></tr>'; }).join("") + '</tbody></table></div>';
    }
    document.getElementById("trzcResultado").innerHTML = h;
  }

  // Stock actual por vencimiento según el layout guardado en el equipo (con posiciones).
  async function stockLayout(deposito, codigos) {
    var lay = null;
    try { lay = typeof leerLayoutLocalDeposito === "function" ? await leerLayoutLocalDeposito(deposito) : null; } catch (e) { lay = null; }
    var set = {}; codigos.forEach(function (c) { set[c] = true; });
    var out = [];
    Object.keys(lay || {}).forEach(function (nave) {
      if (nave === "_orden") return;
      Object.keys(lay[nave] || {}).forEach(function (pas) {
        if (pas === "_orden") return;
        Object.keys(lay[nave][pas] || {}).forEach(function (pos) {
          if (pos === "_orden") return;
          (Array.isArray(lay[nave][pas][pos]) ? lay[nave][pas][pos] : []).forEach(function (l) {
            var c = String(l && l.codigo || "").trim();
            if (!set[c]) return;
            out.push([c, String(l.descripcion || ""), String(l.vencimiento || ""), nave, pas, pos, Number(l.cantPallets) || 0, Number(l.bultos) || 0, Number(l.totalBultos) || 0, String(l.bloqueado || "")]);
          });
        });
      });
    });
    return out;
  }

  window.trzcExcel_ = async function () {
    if (!R) { alert("Primero tocá Calcular control."); return; }
    if (typeof XLSX === "undefined") { alert("La librería de Excel todavía no cargó. Probá en unos segundos."); return; }
    var wb = XLSX.utils.book_new();
    // Primera hoja: qué tiene cada hoja y qué significa cada concepto.
    var wsG = XLSX.utils.aoa_to_sheet([["Trazabilidad — " + R.deposito + " — " + f(R.desde) + " al " + f(R.hasta)], ["Stock SAP tomado al " + f(R.stockSapAl)], []].concat(R.guia));
    wsG["!cols"] = [{ wch: 30 }, { wch: 140 }];
    XLSX.utils.book_append_sheet(wb, wsG, "Guía");
    // Cada hoja: totales arriba y el detalle filtrable abajo.
    function hoja(nombre, totales, cab, filas) {
      var aoa = [[nombre + " — " + R.deposito + " — " + f(R.desde) + " al " + f(R.hasta)]].concat(totales || []).concat([[]]);
      var filaCab = aoa.length;
      aoa.push(cab); filas.forEach(function (x) { aoa.push(x); });
      var ws = XLSX.utils.aoa_to_sheet(aoa);
      ws["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: filaCab, c: 0 }, e: { r: filaCab + filas.length, c: cab.length - 1 } }) };
      ws["!cols"] = cab.map(function () { return { wch: 16 }; });
      XLSX.utils.book_append_sheet(wb, ws, nombre.slice(0, 31));
    }
    var t = R.totales;
    var tot = [["Inicio", t.inicio, "Entraron", t.entraron, "Salieron", t.salieron, "Cierre", t.cierre, "Control", t.control],
      ["Remito manual", t.remitoManual, "Baja a destiempo", t.bajaDestiempo, "Sin explicar", t.sinExplicar]];
    hoja("Resumen por código", tot, ["Código", "Descripción", "Inicio", "Entraron", "Salieron", "Cierre", "Control", "Entradas SAP", "Salidas SAP", "Remito manual", "Baja a destiempo", "Sin explicar"],
      R.resumen.map(function (r) { return [r.codigo, r.descripcion, r.inicio, r.entraron, r.salieron, r.cierre, r.control, r.entradasSap, r.salidasSap, r.remitoManual, r.bajaDestiempo, r.sinExplicar]; }));
    hoja("Por día", tot, ["Fecha", "Código", "Entraron T24", "Salieron T24", "Entradas SAP", "Salidas SAP", "Diferencia", "Stock SAP cierre"],
      R.porDia.map(function (d) { return [f(d.fecha), d.codigo, d.entraronT24, d.salieronT24, d.entradasSap, d.salidasSap, d.diferencia, d.stockSapCierre]; }));
    hoja("Resumen diario total", tot, ["Fecha", "Entraron T24", "Salieron T24", "Entradas SAP", "Salidas SAP", "Diferencia", "Stock SAP cierre"],
      R.resumenDiario.map(function (d) { return [f(d.fecha), d.entraronT24, d.salieronT24, d.entradasSap, d.salidasSap, d.diferencia, d.stockSapCierre]; }));
    hoja("Diferencias", [["Remito manual", t.remitoManual, "Baja a destiempo", t.bajaDestiempo, "Sin explicar", t.sinExplicar]], ["Fecha", "Código", "Descripción", "Neto T24", "Neto SAP", "Diferencia", "Remito manual", "Baja a destiempo", "Sin explicar", "Clasificación", "Compensa con"],
      R.diferencias.map(function (d) { return [f(d.fecha), d.codigo, d.descripcion, d.netoT24, d.netoSap, d.diferencia, d.remitoManual, d.bajaDestiempo, d.sinExplicar, d.clasificacion, String(d.compensaCon || "").split(", ").map(f).join(", ")]; }));
    var totVto = R.porVencimiento.reduce(function (a, x) { if (x.tipo === "INGRESO") a[0] += x.bultos; else a[1] += x.bultos; return a; }, [0, 0]);
    hoja("Por vencimiento", [["Ingresos (bultos)", totVto[0], "Egresos (bultos)", totVto[1]]], ["Código", "Descripción", "Vencimiento", "Año-mes", "Tipo", "Origen", "Destino", "Movimientos", "Pallets", "Bultos"],
      R.porVencimiento.map(function (x) { return [x.codigo, x.descripcion, x.vencimiento, x.anioMes, x.tipo, x.origen, x.destino, x.movimientos, x.pallets, x.bultos]; }));
    var lay = await stockLayout(R.deposito, R.codigos);
    var totLay = lay.reduce(function (a, x) { a[0] += x[6]; a[1] += x[8]; return a; }, [0, 0]);
    hoja("Stock actual por vto (layout)", [["Pallets", totLay[0], "Bultos", totLay[1], "Posiciones", lay.length]], ["Código", "Descripción", "Vencimiento", "Nave", "Pasillo", "Posición", "Pallets", "Bultos sueltos", "Total bultos", "Bloqueado"], lay);
    hoja("Movimientos", [["Movimientos", R.movimientos.length]], ["Fecha", "Tipo", "Código", "Descripción", "Vencimiento", "Pallets", "Bultos", "Total bultos", "Origen", "Destino", "DT", "OL", "Patente", "Usuario", "Nave", "Pasillo", "Posición"],
      R.movimientos.map(function (m) { return [m.fecha, m.tipo, m.codigo, m.descripcion, m.vencimiento, m.pallets, m.bultos, m.totalBultos, m.origen, m.destino, m.dt, m.ol, m.patente, m.usuario, m.nave, m.pasillo, m.posicion]; }));
    if (R.sapFilas && R.sapFilas.length) hoja("Movimientos SAP", [["Movimientos SAP", R.sapFilas.length]], R.sapCabecera, R.sapFilas.map(function (x) { return [f(x[0])].concat(x.slice(1)); }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["Tema", "Criterio"]].concat(R.criterios)), "Criterios");
    XLSX.writeFile(wb, "Trazabilidad_" + R.deposito.replace(/\s+/g, "_") + "_" + R.desde + "_" + R.hasta + ".xlsx");
  };
})();

