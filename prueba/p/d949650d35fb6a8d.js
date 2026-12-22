
// 24/11/2026 — 📤 Subir Excel SAP (Stock / Waivers / Movimientos). Alternativa al copiar y pegar a mano:
// si subís el archivo, se cargan las hojas; si no, la base usa lo que ya tengan. Muestra el último archivo subido.
window.t24SubirExcelSap_ = async function () {
  if(false&&typeof esAdmin === "function" && !esAdmin()) { alert("Solo ADMIN."); return; }
  var estado = document.getElementById("estadoSubirExcelSap"), btn = document.getElementById("btnSubirExcelSap");
  var ctx = typeof t24ContextoSesionDispositivo_ === "function" ? t24ContextoSesionDispositivo_() : null;
  function ui(clase, t) { if (!estado) { alert(t); return; } estado.className = "alert " + clase + " border small mt-2"; estado.classList.remove("d-none"); estado.style.whiteSpace = "pre-line"; estado.innerText = t; }
  var archivo = await window.t24ElegirArchivo_(".xlsx,.xls,.xlsb");
  if (!archivo) return;
  if (btn) btn.disabled = true;
  try {
    ui("alert-warning", "⏳ Leyendo " + archivo.name + "...");
    var XLSX = await window.t24CargarSheetJs_();
    var libro = XLSX.read(await archivo.arrayBuffer(), { type: "array", cellDates: false });
    var pad = function (n) { return String(n).padStart(2, "0"); };
    // Fechas: el Excel guarda un número de serie; se pasa como día exacto (sin corrimiento por zona horaria).
    var celda = function (v, esFecha) { if (esFecha && typeof v === "number" && v > 20000 && v < 80000) { var p = XLSX.SSF.parse_date_code(v); if (p) return "D:" + p.y + "-" + pad(p.m) + "-" + pad(p.d); } return v == null ? "" : v; };
    var enc = {};
    libro.SheetNames.forEach(function (n) {
      var filas = XLSX.utils.sheet_to_json(libro.Sheets[n], { header: 1, raw: true, defval: "" });
      if (!filas.length) return;
      var arriba = filas.slice(0, 8).map(function (f) { return f.join("|"); }).join("\n");
      if (!enc.movimientos && /Doc\.mat\./i.test(arriba) && /CMv/i.test(arriba)) enc.movimientos = { hoja: n, filas: filas };
      else if (!enc.stock && /Libre utilizaci/i.test(arriba)) enc.stock = { hoja: n, filas: filas };
      else if (!enc.waivers && /material/i.test(filas[0].join("|")) && /vto/i.test(filas[0].join("|")) && /bloq/i.test(filas[0].join("|"))) enc.waivers = { hoja: n, filas: filas };
    });
    if (!enc.stock && !enc.waivers && !enc.movimientos) throw new Error("No reconocí ninguna hoja (Stock, Waivers o Movimientos) en " + archivo.name + ".");
    var lista = [];
    if (enc.stock) lista.push("• STOCK ← hoja «" + enc.stock.hoja + "» (" + enc.stock.filas.length + " filas, se reemplaza todo)");
    if (enc.waivers) lista.push("• WAIVERS ← hoja «" + enc.waivers.hoja + "» (" + (enc.waivers.filas.length - 1) + " waivers, se reemplaza todo)");
    if (enc.movimientos) lista.push("• MOVIMIENTOS ← hoja «" + enc.movimientos.hoja + "» (solo datos, se conservan tus títulos)");
    var si = await t24Confirmar("Archivo: " + archivo.name + "\n\n" + lista.join("\n") + "\n\nLas hojas que no vienen en el archivo no se tocan.", { titulo: "Subir Excel SAP", si: "Subir", no: "Cancelar" });
    if (!si) { ui("alert-light", "Cancelado. No se cambió nada."); if (btn) btn.disabled = false; return; }
    ui("alert-warning", "⏳ Subiendo y cargando las hojas...");
    var req = { ctx: ctx, nombre: archivo.name };
    if (enc.stock) req.stock = enc.stock.filas.map(function (f) { return f.map(function (v) { return v == null ? "" : String(v); }); });
    if (enc.waivers) { var colFecha = enc.waivers.filas[0].map(function (t) { return /fecha|vto|bloq/i.test(String(t)); }); req.waivers = enc.waivers.filas.map(function (f, i) { return f.map(function (v, j) { return celda(v, i > 0 && colFecha[j]); }); }); }
    if (enc.movimientos) req.movimientos = enc.movimientos.filas.map(function (f) { return String(f[0] == null ? "" : f[0]); })
      .filter(function (l) { return /^\s*\|/.test(l) && !/Doc\.mat\./i.test(l) && !/^\s*\|\s*\*/.test(l); });
    var r = await new Promise(function (ok, mal) { google.script.run.withSuccessHandler(ok).withFailureHandler(mal).sapSubirExcelApp(req); });
    if (!r || r.status !== "OK") throw new Error(r && r.message || "Sin respuesta del servidor.");
    ui("alert-success", window.t24TextoUltimoExcelSap_(r.ultimo, true));
  } catch (e) { ui("alert-danger", "❌ " + (e && e.message ? e.message : e)); }
  if (btn) btn.disabled = false;
};
window.t24TextoUltimoExcelSap_ = function (u, recien) {
  if (!u) return "Todavía no se subió ningún Excel de SAP desde la app.";
  var d = new Date(u.fecha), pad = function (n) { return String(n).padStart(2, "0"); };
  var f = pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear() + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  var h = Object.keys(u.hojas || {}).map(function (k) { return k + ": " + u.hojas[k] + " filas"; }).join(" · ");
  return (recien ? "✅ Archivo subido: " : "📄 Último Excel SAP subido: ") + u.nombre + " · " + f + (u.usuario ? " · " + u.usuario : "") + (h ? "\n" + h : "");
};
(function () {
  var n = 0;
  (function poner() {
    var t = document.getElementById("btnActualizarTaco");
    if (!t) { if (n++ < 120) setTimeout(poner, 500); return; }
    if (document.getElementById("btnSubirExcelSap")) return;
    var b = document.createElement("button");
    b.id = "btnSubirExcelSap"; b.type = "button"; b.className = "btn btn-outline-primary btn-sm fw-bold ms-1";
    b.innerText = "📤 Subir Excel SAP"; b.title = "Stock, Waivers y Movimientos desde el Excel de SAP (opcional: si no lo subís, queda lo pegado a mano)";
    b.onclick = function () { window.t24SubirExcelSap_(); };
    t.insertAdjacentElement("afterend", b);
    var est = document.createElement("div");
    est.id = "estadoSubirExcelSap"; est.className = "alert alert-light border small mt-2"; est.style.whiteSpace = "pre-line";
    est.innerText = "📄 Último Excel SAP subido: consultando...";
    var cont = t.parentElement; (cont && cont.parentElement ? cont.parentElement : document.body).insertBefore(est, cont ? cont.nextSibling : null);
    google.script.run.withSuccessHandler(function (r) { est.innerText = window.t24TextoUltimoExcelSap_(r && r.ultimo, false); })
      .withFailureHandler(function () { est.classList.add("d-none"); }).sapExcelUltimoApp();
  })();
})();

