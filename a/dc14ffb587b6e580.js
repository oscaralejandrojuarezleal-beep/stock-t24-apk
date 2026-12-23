
// 15/12/2026 — 📋 PEGAR Stock / Movimientos / Waivers (sin archivo). Usa el mismo guardado que "Subir Excel SAP"
// (sapSubirExcelApp): mismos controles, mismas hojas. Solo se guarda lo que pegues; lo vacío no se toca.
(function () {
  var PEG = { tab: "stock", txt: { stock: "", movimientos: "", waivers: "" } };
  var NOM = { stock: "Stock", movimientos: "Movimientos", waivers: "Waivers" };
  var AYUDA = {
    stock: "Pegá el listado de stock de SAP completo, con la fila de títulos (la que dice «Libre utilización»). Se reemplaza todo el Stock.",
    movimientos: "Pegá el listado de movimientos de SAP. Se guardan solo las filas de datos; tus títulos quedan como están.",
    waivers: "Pegá la tabla de waivers con la fila de títulos (Material, Fecha vto, Fecha bloq…). Se SUMAN a los que ya hay."
  };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function lineas(t) { return String(t || "").replace(/\r\n?/g, "\n").split("\n"); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function fecha(v) {
    var s = String(v == null ? "" : v).trim(), m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/.exec(s);
    if (!m) return s;
    var a = Number(m[3]); if (a < 100) a += 2000;
    return "D:" + a + "-" + pad(m[2]) + "-" + pad(m[1]);
  }
  function armar(tipo) {
    var t = PEG.txt[tipo]; if (!String(t || "").trim()) return null;
    var ls = lineas(t);
    if (tipo === "stock") {
      var f = ls.filter(function (l) { return l.trim() !== ""; }).map(function (l) { return [l.replace(/\t+$/, "")]; });
      return { filas: f, cuenta: f.filter(function (x) { return /^\s*\|/.test(x[0]) && !/Libre utilizaci/i.test(x[0]); }).length,
        ok: f.some(function (x) { return /Libre utilizaci/i.test(x[0]); }), falta: "No encuentro la fila de títulos con «Libre utilización». Copiá el listado completo desde SAP." };
    }
    if (tipo === "movimientos") {
      var d = ls.map(function (l) { return l.replace(/\t+$/, ""); }).filter(function (l) { return /^\s*\|/.test(l) && !/Doc\.mat\./i.test(l) && !/^\s*\|\s*\*/.test(l); });
      return { filas: d, cuenta: d.length, ok: d.length > 0, falta: "No encuentro filas de movimientos (las que empiezan con «|»)." };
    }
    var w = ls.filter(function (l) { return l.trim() !== ""; }).map(function (l) { return l.split("\t").map(function (c) { return c.trim(); }); });
    var i0 = w.findIndex(function (f) { var j = f.join("|"); return /material/i.test(j) && /vto/i.test(j); });
    if (i0 < 0) return { filas: [], cuenta: 0, ok: false, falta: "No encuentro la fila de títulos (Material, Fecha vto). Copiala junto con los datos." };
    w = w.slice(i0);
    var colF = w[0].map(function (t) { return /fecha|vto|bloq/i.test(t); });
    w = w.map(function (f, i) { return i === 0 ? f : f.map(function (v, j) { return colF[j] ? fecha(v) : v; }); });
    return { filas: w, cuenta: w.length - 1, ok: w.length > 1, falta: "Pegaste los títulos pero ningún waiver." };
  }
  function resumen() {
    return ["stock", "movimientos", "waivers"].map(function (k) {
      var r = armar(k); if (!r) return { k: k, txt: NOM[k] + ": vacío (no se toca)", ok: null };
      return { k: k, txt: NOM[k] + ": " + (r.ok ? r.cuenta + " fila(s)" : "⚠ " + r.falta), ok: r.ok, r: r };
    });
  }
  function pintar() {
    var m = document.getElementById("t24PegarSapModal"); if (!m) return;
    ["stock", "movimientos", "waivers"].forEach(function (k) {
      var b = document.getElementById("t24PegTab_" + k);
      if (b) { b.className = "btn btn-sm fw-bold " + (PEG.tab === k ? "btn-primary" : "btn-outline-primary"); b.innerText = NOM[k] + (String(PEG.txt[k] || "").trim() ? " ✓" : ""); }
    });
    var ta = document.getElementById("t24PegTexto"); if (ta && ta.dataset.tab !== PEG.tab) { ta.value = PEG.txt[PEG.tab]; ta.dataset.tab = PEG.tab; }
    var ay = document.getElementById("t24PegAyuda"); if (ay) ay.innerText = AYUDA[PEG.tab];
    var rs = document.getElementById("t24PegResumen");
    var res = resumen();
    if (rs) rs.innerHTML = res.map(function (x) { return '<div class="' + (x.ok === false ? "text-danger" : x.ok ? "text-success" : "text-muted") + '">' + esc(x.txt) + "</div>"; }).join("");
    var g = document.getElementById("t24PegGuardar");
    if (g) g.disabled = !res.some(function (x) { return x.ok; }) || res.some(function (x) { return x.ok === false; });
  }
  window.t24PegarSapTab_ = function (k) { PEG.tab = k; pintar(); };
  window.t24PegarSapTexto_ = function (v) { PEG.txt[PEG.tab] = v; pintar(); };
  window.t24PegarSapCerrar_ = function () { var m = document.getElementById("t24PegarSapModal"); if (m) m.remove(); };
  window.t24PegarSapAbrir_ = function () {
    window.t24PegarSapCerrar_();
    document.body.insertAdjacentHTML("beforeend",
      '<div id="t24PegarSapModal" style="position:fixed;inset:0;z-index:30000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:10px;">' +
      '<div class="card shadow-lg border-0" style="width:min(760px,100%);max-height:94vh;overflow:auto;"><div class="card-body">' +
      '<div class="d-flex justify-content-between align-items-start mb-2"><h5 class="fw-bold mb-0">📋 Pegar datos de SAP</h5><button type="button" class="btn-close" onclick="t24PegarSapCerrar_()"></button></div>' +
      '<div class="d-flex gap-1 flex-wrap mb-2">' +
      '<button id="t24PegTab_stock" type="button" onclick="t24PegarSapTab_(\'stock\')">Stock</button>' +
      '<button id="t24PegTab_movimientos" type="button" onclick="t24PegarSapTab_(\'movimientos\')">Movimientos</button>' +
      '<button id="t24PegTab_waivers" type="button" onclick="t24PegarSapTab_(\'waivers\')">Waivers</button></div>' +
      '<div id="t24PegAyuda" class="small text-muted mb-1"></div>' +
      '<textarea id="t24PegTexto" class="form-control" rows="9" wrap="off" spellcheck="false" style="font-family:monospace;font-size:11px;" placeholder="Pegá acá..." oninput="t24PegarSapTexto_(this.value)"></textarea>' +
      '<div class="d-flex gap-2 mt-1"><button type="button" class="btn btn-link btn-sm p-0" onclick="var t=document.getElementById(\'t24PegTexto\');t.value=\'\';t24PegarSapTexto_(\'\')">Vaciar esta pestaña</button></div>' +
      '<div id="t24PegResumen" class="small border rounded p-2 mt-2 bg-light"></div>' +
      '<div id="t24PegEstado" class="small mt-2" style="white-space:pre-line"></div>' +
      '<div class="d-flex justify-content-end gap-2 mt-2"><button type="button" class="btn btn-outline-secondary" onclick="t24PegarSapCerrar_()">Cancelar</button>' +
      '<button id="t24PegGuardar" type="button" class="btn btn-success fw-bold" onclick="t24PegarSapGuardar_()">Guardar</button></div>' +
      '</div></div></div>');
    pintar();
  };
  window.t24PegarSapGuardar_ = async function () {
    var res = resumen(), usar = res.filter(function (x) { return x.ok; });
    if (!usar.length || res.some(function (x) { return x.ok === false; })) return;
    var si = await (typeof t24Confirmar === "function" ? t24Confirmar(usar.map(function (x) { return "• " + x.txt; }).join("\n") + "\n\nLo que está vacío no se toca.", { titulo: "Guardar lo pegado", si: "Guardar", no: "Volver" }) : Promise.resolve(confirm("¿Guardar?")));
    if (!si) return;
    var g = document.getElementById("t24PegGuardar"), est = document.getElementById("t24PegEstado");
    if (g) { g.disabled = true; g.innerText = "⏳ Guardando…"; }
    if (est) { est.className = "small mt-2 text-warning"; est.innerText = "⏳ Guardando. No cierres esta ventana."; }
    var req = { ctx: typeof t24ContextoSesionDispositivo_ === "function" ? t24ContextoSesionDispositivo_() : null, nombre: "Pegado en la app (" + usar.map(function (x) { return NOM[x.k]; }).join(", ") + ")" };
    usar.forEach(function (x) { req[x.k] = x.r.filas; });
    try {
      var r = await new Promise(function (ok, mal) { google.script.run.withSuccessHandler(ok).withFailureHandler(mal).sapSubirExcelApp(req); });
      if (!r || r.status !== "OK") throw new Error(r && r.message || "Sin respuesta del servidor.");
      PEG.txt = { stock: "", movimientos: "", waivers: "" };
      var e2 = document.getElementById("estadoSubirExcelSap");
      if (e2 && typeof window.t24TextoUltimoExcelSap_ === "function") { e2.className = "alert alert-success border small mt-2"; e2.classList.remove("d-none"); e2.innerText = window.t24TextoUltimoExcelSap_(r.ultimo, true) + (r.message && r.message !== "Archivo subido." ? "\n" + r.message : ""); }
      window.t24PegarSapCerrar_();
      if (typeof t24Avisar === "function") t24Avisar("✅ Guardado."); else alert("✅ Guardado.");
    } catch (e) {
      if (g) { g.disabled = false; g.innerText = "Guardar"; }
      if (est) { est.className = "small mt-2 text-danger"; est.innerText = "❌ " + (e && e.message ? e.message : e) + "\nNo se perdió lo pegado: podés corregir y volver a guardar."; }
    }
  };
  var n = 0;
  (function poner() {
    var s = document.getElementById("btnSubirExcelSap");
    if (!s) { if (n++ < 160) setTimeout(poner, 500); return; }
    if (document.getElementById("btnPegarSap")) return;
    var b = document.createElement("button");
    b.id = "btnPegarSap"; b.type = "button"; b.className = "btn btn-outline-success btn-sm fw-bold ms-1";
    b.innerText = "📋 Pegar Stock / Mov / Waivers"; b.title = "Pegá lo copiado de SAP, sin archivo";
    b.onclick = function () { window.t24PegarSapAbrir_(); };
    s.insertAdjacentElement("afterend", b);
  })();
})();

