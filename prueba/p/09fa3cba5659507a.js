
(function () {
  var HOY = function () { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  var CAMPOS = [ // columna del Excel (texto que contiene) -> campo de la app
    ["SELECCIONE CHOFER", "chofer"], ["AUTOELEVADOR", "equipo"], ["HOROMETRO", "horometro"], ["[BOCINA]", "bocina"], ["[FRENOS", "frenos"], ["[LUCES", "luces"], ["[GIROS]", "giros"],
    ["[ESPEJOS", "espejos"], ["[EXTINTOR", "extintor"], ["[ESTADO DE NEUMATICOS]", "neumaticos"], ["DESCRIPCION PUNTOS NO CONFORMES", "descripcionNoConformes"],
    ["[ALARMA DE RETROCESO", "alarmaRetroceso"], ["[BALIZA]", "baliza"], ["[MASTIL", "mastil"], ["[UNAS", "unas"], ["[TENSION DE MANGUERAS", "tensionMangueras"],
    ["[ESTADO DE LIMPIEZA", "limpieza"], ["EN FUNCIONAMIENTO", "enFuncionamiento"], ["[CINTURON", "cinturon"], ["[NIVEL ACEITE", "nivelAceite"], ["[FRENO DE MANO", "frenoMano"],
    ["VENCIMIENTO EXTINTOR", "vencimientoExtintor"], ["[ESTADO DE RUEDAS]", "estadoRuedas"], ["[FUGA DE FLUIDOS", "fugaFluidos"], ["[JOSTICK", "joystick"]
  ];
  function norm(s) { return String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/\s+/g, " ").trim(); }
  function serialAFecha(v) { if (v instanceof Date) return v; var n = Number(v); if (!isFinite(n) || n < 20000) return null; var dias = Math.floor(n), ms = Math.round((n - dias) * 86400000); var d = new Date(1899, 11, 30 + dias); d.setMilliseconds(ms); return { d: d, ms: ms }; }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function run(fn, args) { return new Promise(function (ok, mal) { google.script.run.withSuccessHandler(ok).withFailureHandler(function (e) { mal(new Error(e && e.message ? e.message : String(e))); })[fn].apply(null, args); }); }
  function el(id) { return document.getElementById(id); }
  function est(txt, tipo) { var e = el("coxEstado"); if (e) { e.className = "alert py-2 small mb-2 alert-" + (tipo || "info"); e.textContent = txt; e.classList.remove("d-none"); } }
  function barra(p) { var b = el("coxBarra"); if (b) { b.parentNode.classList.toggle("d-none", p === null); if (p !== null) b.style.width = Math.round(p) + "%"; } }
  // Depósito elegido en Control operativo (el mismo que muestra Configuración).
  function depActual() { try { var d = (window.CO_UI && CO_UI.ctrlBoot && CO_UI.ctrlBoot.deposito) || ""; if (!d) { var t = el("coCfgDepTitulo"); d = t ? t.textContent : ""; } d = norm(d); return d === "CAMPANA" || d === "ESCOBAR 2" ? d : ""; } catch (e) { return ""; } }
  function depTxt(d) { return d === "ESCOBAR 2" ? "Escobar 2" : "Campana"; }
  // Después de cargar o borrar, Cumplimiento e Histórico se vuelven a pedir con lo nuevo.
  function refrescarControl() { try { if (window.CO_UI) { CO_UI.cumplCache = {}; CO_UI.histCache = {}; CO_UI.detailCache = {}; CO_UI.autoGestionCache = {}; } } catch (e) {} }
  function esAdmin() { try { return !!(usuarioActivo && String(usuarioActivo.rol || "").toUpperCase() === "ADMIN"); } catch (e) { return false; } }

  // Lee el Excel y arma los registros. Las respuestas de 2026 con hora 12:00:00 exacta van como datos de la presentación (demo).
  function leerExcel(buf) {
    var wb = XLSX.read(buf, { type: "array", cellDates: false });
    var hoja = wb.Sheets["Form Responses 1"] || wb.Sheets[wb.SheetNames[0]];
    var filas = XLSX.utils.sheet_to_json(hoja, { header: 1, raw: true, defval: null });
    var cab = (filas[0] || []).map(norm), col = {};
    CAMPOS.forEach(function (c) { var i = cab.findIndex(function (h) { return h.indexOf(norm(c[0])) >= 0; }); if (i >= 0 && col[c[1]] === undefined) col[c[1]] = i; });
    if (col.chofer === undefined || col.equipo === undefined) throw new Error("El Excel no tiene las columnas del checklist (chofer / autoelevador).");
    var hoy = HOY(), reales = [], demo = [], claveReal = {}, futuros = 0;
    filas.slice(1).forEach(function (f) {
      var t = serialAFecha(f[0]); if (!t || !t.d || !f[col.equipo]) return;
      var d = t.d, esDemo = d.getFullYear() >= 2026 && t.ms === 43200000;
      if (iso(d) > hoy) { futuros++; return; }
      var r = {};
      Object.keys(col).forEach(function (k) {
        if (k === "chofer" || k === "equipo") return; var v = f[col[k]];
        if (v === null || v === undefined || v === "") return;
        if (k === "vencimientoExtintor") { var z = serialAFecha(v); v = z && z.d ? iso(z.d) : String(v); }
        else if (k === "horometro") v = String(v).replace(",", ".").trim();
        else v = String(v).trim();
        r[k] = v;
      });
      var reg = { fecha: iso(d), e: String(f[col.equipo]).trim(), c: String(f[col.chofer] || "").trim(), r: r, d: d, demo: esDemo };
      if (esDemo) demo.push(reg); else { reales.push(reg); claveReal[reg.fecha + "|" + norm(reg.e)] = true; }
    });
    // Demo: no se pisa un día/equipo que ya tiene control real. Hora de inicio de turno (06:00 a 07:59) en vez de 12:00 fijo.
    var semilla = 7;
    function azar() { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; }
    demo = demo.filter(function (x) { return !claveReal[x.fecha + "|" + norm(x.e)]; });
    demo.forEach(function (x) { x.d = new Date(x.d.getFullYear(), x.d.getMonth(), x.d.getDate(), 6 + Math.floor(azar() * 2), Math.floor(azar() * 60), Math.floor(azar() * 60), Math.floor(azar() * 1000)); });
    var todos = reales.concat(demo).map(function (x) { return { ts: x.d.toISOString(), e: x.e, c: x.c, r: x.r, demo: x.demo }; });
    todos.sort(function (a, b) { return a.ts.localeCompare(b.ts); });
    return { todos: todos, reales: reales.length, demo: demo.length, futuros: futuros };
  }

  window.coxCargarExcel_ = function () {
    if (typeof window.t24CargarSheetJs_ === "function") window.t24CargarSheetJs_().catch(function () {});
    var inp = document.createElement("input"); inp.type = "file"; inp.accept = ".xlsx,.xls";
    inp.onchange = async function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var dep = depActual();
      try {
        if (!dep) throw new Error("Elegí el depósito (Campana o Escobar 2) arriba en Control operativo.");
        est("⏳ Leyendo el Excel...", "info"); barra(0);
        if (typeof XLSX === "undefined" || !XLSX.read) { if (typeof window.t24CargarSheetJs_ === "function") await window.t24CargarSheetJs_(); else throw new Error("No se pudo abrir el lector de Excel."); }
        var datos = leerExcel(await f.arrayBuffer()), lote = 350, total = datos.todos.length, agregados = 0, repetidos = 0, creados = [];
        if (!total) { est("El Excel no tiene filas para cargar.", "warning"); barra(null); return; }
        var ok = typeof t24Confirmar === "function" ? await t24Confirmar("Se van a cargar " + total + " checklist de autoelevadores en " + depTxt(dep) + " (" + datos.reales + " del formulario + " + datos.demo + " de presentación, hasta hoy).\n\nSi alguno ya estaba cargado no se duplica.", { titulo: "Cargar checklist", si: "Cargar", no: "Cancelar" }) : confirm("¿Cargar " + total + " checklist?");
        if (!ok) { barra(null); el("coxEstado").classList.add("d-none"); return; }
        for (var i = 0; i < total; i += lote) {
          est("⏳ Cargando " + Math.min(i + lote, total) + " de " + total + "... no cierres la app.", "info"); barra(i / total * 100);
          var r = await run("coAutoImportarLoteApp", [{ deposito: dep, registros: datos.todos.slice(i, i + lote) }, window.usuarioActivo]);
          if (!r || r.status !== "OK") throw new Error(r && r.message ? r.message : "No se pudo guardar un lote.");
          agregados += r.agregados || 0; repetidos += r.repetidos || 0; creados = creados.concat(r.creados || []);
        }
        barra(100); refrescarControl();
        est("✅ Listo en " + depTxt(dep) + ": " + agregados + " checklist cargados" + (repetidos ? " (" + repetidos + " ya estaban)" : "") + (creados.length ? ". Equipos dados de baja agregados a la configuración: " + creados.join(", ") : "") + ".", "success");
        setTimeout(function () { barra(null); }, 1500);
      } catch (e) { barra(null); est("❌ " + e.message + " Lo que ya se cargó quedó guardado; podés volver a elegir el Excel y sigue sin duplicar.", "danger"); }
    };
    inp.click();
  };

  window.coxResumen_ = async function () {
    var dep = depActual();
    try { if (!dep) throw new Error("Elegí el depósito arriba en Control operativo."); est("⏳ Contando...", "info"); var r = await run("coAutoChecklistResumenApp", [{ deposito: dep }, window.usuarioActivo]); est(depTxt(dep) + ": " + r.reales + " del formulario · " + r.demo + " de presentación · " + r.qr + " cargados con el QR.", "info"); }
    catch (e) { est("❌ " + e.message, "danger"); }
  };

  window.coxBorrarDemo_ = async function () {
    var dep = depActual(); if (!dep) { est("❌ Elegí el depósito arriba en Control operativo.", "danger"); return; }
    var ok = typeof t24Confirmar === "function" ? await t24Confirmar("Se borran SOLO los checklist de presentación de " + depTxt(dep) + ". Los del formulario y los del QR quedan.", { titulo: "Borrar datos de presentación", si: "Borrar", no: "Cancelar", peligro: true }) : confirm("¿Borrar los datos de presentación?");
    if (!ok) return;
    try { est("⏳ Borrando datos de presentación...", "info"); var r = await run("coAutoBorrarDemoApp", [{ deposito: dep }, window.usuarioActivo]); refrescarControl(); est("✅ Borrados " + r.borrados + " checklist de presentación de " + depTxt(dep) + ".", "success"); }
    catch (e) { est("❌ " + e.message, "danger"); }
  };

  function montar() {
    // Va dentro de Control operativo › Configuración, justo después de "Autoelevadoristas".
    var cfg = document.getElementById("coVistaConfig");
    if (!cfg) return false;
    var viejo = document.getElementById("coxCaja");
    if (viejo && !cfg.contains(viejo)) viejo.remove(); // por si quedó la versión anterior arriba de la pantalla
    if (!document.getElementById("coxCaja")) {
      var ancla = document.getElementById("coCfgDriversList");
      var boton = ancla && ancla.nextElementSibling && /Agregar autoelevadorista/.test(ancla.nextElementSibling.textContent || "") ? ancla.nextElementSibling : ancla;
      if (!boton) return false;
      var div = document.createElement("div"); div.id = "coxCaja"; div.className = "d-none mt-3";
      div.innerHTML = '<div class="fw-bold mb-1">📥 Checklist de autoelevadores desde Excel · <span id="coxDep"></span></div>' +
        '<div class="small text-muted mb-2">Elegí el Excel del checklist diario: cada fila queda como un control de autoelevador del depósito elegido, igual que los del QR. No duplica si se vuelve a cargar. El Excel no se guarda en ningún lado.</div>' +
        '<div class="d-flex flex-wrap gap-2 mb-2"><button class="btn btn-success btn-sm" type="button" onclick="coxCargarExcel_()">Elegir Excel y cargar</button>' +
        '<button class="btn btn-outline-secondary btn-sm" type="button" onclick="coxResumen_()">Ver cuántos hay</button>' +
        '<button class="btn btn-outline-danger btn-sm" type="button" onclick="coxBorrarDemo_()">Borrar datos de presentación</button></div>' +
        '<div class="progress mb-2 d-none" style="height:8px"><div id="coxBarra" class="progress-bar progress-bar-striped progress-bar-animated bg-success" style="width:0%"></div></div>' +
        '<div id="coxEstado" class="alert py-2 small mb-0 d-none"></div>';
      boton.parentNode.insertBefore(div, boton.nextSibling);
    }
    var caja = document.getElementById("coxCaja"); caja.classList.toggle("d-none", !esAdmin());
    var d = depActual(), t = document.getElementById("coxDep"); if (t) t.textContent = d ? depTxt(d) : "elegí el depósito";
    return true;
  }
  var n = 0;
  (function esperar() { if (!montar() && n++ < 200) setTimeout(esperar, 300); })();
  setInterval(montar, 3000);
})();

