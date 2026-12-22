
// ===== 12/11/2026: Layout — nada se borra en silencio =====
// 1) Antes de guardar/mover en el Layout se revisa si la posición está DESHABILITADA en el servidor
//    (habilitada = NO). Si lo está, se avisa y no se guarda (antes se guardaba en el equipo, el servidor
//    la rechazaba y al recargar el Layout "desaparecía").
// 2) Si el servidor rechaza una operación, se muestra un aviso fijo con qué no se guardó y por qué.
var T24_DESHAB_KEY_ = "T24_LAYOUT_DESHAB_V1", T24_DESHAB_TTL_ = 20 * 60000, T24_DESHAB_PIDIENDO_ = false;
function t24DeshabLeer_() { try { return JSON.parse(localStorage.getItem(T24_DESHAB_KEY_) || "null"); } catch (e) { return null; } }
function t24DeshabActualizar_(forzar) {
  const c = t24DeshabLeer_();
  if (!forzar && c && Date.now() - Number(c.ts || 0) < T24_DESHAB_TTL_) return;
  if (T24_DESHAB_PIDIENDO_ || typeof google === "undefined" || !google.script || !google.script.run) return;
  if (typeof estaOperativoOnline === "function" && !estaOperativoOnline()) return;
  T24_DESHAB_PIDIENDO_ = true;
  google.script.run
    .withSuccessHandler(function (r) {
      T24_DESHAB_PIDIENDO_ = false;
      if (r && r.status === "OK" && r.depositos) { try { localStorage.setItem(T24_DESHAB_KEY_, JSON.stringify({ ts: Date.now(), depositos: r.depositos })); } catch (e) {} }
    })
    .withFailureHandler(function () { T24_DESHAB_PIDIENDO_ = false; })
    .layoutPosicionesDeshabilitadasApp();
}
function t24LayoutPosDeshabilitada_(deposito, nave, pasillo, posicion) {
  const c = t24DeshabLeer_(); if (!c || !c.depositos) return false;
  const d = c.depositos[String(deposito || "CAMPANA").trim().toUpperCase()];
  if (!d || !Array.isArray(d.lista)) return false;
  return d.lista.indexOf([nave, pasillo, posicion].map(function (x) { return String(x == null ? "" : x).trim(); }).join("|").toUpperCase()) >= 0;
}
(function () {
  function envolver() {
    const orig = window.guardarPendienteLocal;
    if (typeof orig !== "function" || orig.__t24Deshab) return !!(orig && orig.__t24Deshab);
    const nuevo = async function (tipo, datos) {
      const t = String(tipo || "").trim().toUpperCase();
      if ((t === "GUARDAR_POSICION" || t === "MOVER_POSICION") && datos && t24LayoutPosDeshabilitada_(datos.deposito, datos.nave, datos.pasillo, datos.posicion)) {
        t24DeshabActualizar_(true);
        throw new Error("la posición " + datos.nave + " - " + datos.pasillo + " - " + datos.posicion + " está DESHABILITADA en el Layout del servidor, así que no se puede guardar ahí (se borraría al sincronizar). " +
          "Habilitala en Layout › Administrar o elegí otra posición.");
      }
      return orig.apply(this, arguments);
    };
    nuevo.__t24Deshab = true;
    window.guardarPendienteLocal = nuevo;
    return true;
  }
  let n = 0; (function intentar() { if (!envolver() && n++ < 40) setTimeout(intentar, 500); })();
  setTimeout(function () { t24DeshabActualizar_(false); }, 4000);
  setInterval(function () { t24DeshabActualizar_(false); }, 5 * 60000);
})();

// 18/11/2026: el aviso ya no es sólo "no se guardó". Cada operación se revisa sola contra el servidor:
// - si ya estaba guardada, se cierra sola;
// - si se puede aplicar, ofrece "✅ Aplicar igual" (forzar);
// - si no, dice POR QUÉ (diagnóstico) y ofrece la solución que corresponda o "Resolver en Centro".
// Siempre se puede "🗑 Descartar". Nada se pierde: todo queda en el Centro de pendientes.
var T24_AVISO_RECH_ = window.T24_AVISO_RECH_ || (window.T24_AVISO_RECH_ = { items: {}, orden: [], cola: [], corriendo: false });

function t24AvRun_(fn, arg) {
  return new Promise(function (ok, ko) {
    try {
      if (typeof google === "undefined" || !google.script || !google.script.run) { ko(new Error("Sin conexión con el servidor.")); return; }
      google.script.run.withSuccessHandler(ok).withFailureHandler(ko)[fn](arg);
    } catch (e) { ko(e); }
  });
}

function t24AvEsc_(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function t24AvUsuario_() {
  try { return String((usuarioActivo && (usuarioActivo.nombre || usuarioActivo.clave)) || "APP").trim(); } catch (e) { return "APP"; }
}

function t24AvCaja_() {
  let caja = document.getElementById("t24AvisoRechazos");
  if (!caja) {
    caja = document.createElement("div");
    caja.id = "t24AvisoRechazos";
    caja.setAttribute("role", "alert");
    caja.style.cssText = "position:fixed;left:8px;right:8px;bottom:8px;z-index:20000;max-width:600px;margin:0 auto;background:#fff4e5;color:#5a3200;border:1px solid #f0b46a;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.18);padding:12px 14px;font-size:14px;line-height:1.35;max-height:60vh;overflow:auto";
    document.body.appendChild(caja);
    caja.addEventListener("click", function (ev) {
      const b = ev.target && ev.target.closest ? ev.target.closest("[data-av]") : null;
      if (!b) return;
      ev.preventDefault();
      const acc = b.getAttribute("data-av"), id = b.getAttribute("data-id") || "";
      if (acc === "cerrar") { caja.remove(); return; }
      if (acc === "centro") { try { if (typeof cambiarSeccion === "function") cambiarSeccion("pendientes"); } catch (e) {} caja.remove(); return; }
      t24AvAccion_(id, acc, b);
    });
  }
  return caja;
}

function t24AvPintar_() {
  const st = T24_AVISO_RECH_, ids = st.orden.filter(function (id) { return st.items[id]; });
  if (!ids.length) { const c = document.getElementById("t24AvisoRechazos"); if (c) c.remove(); return; }
  const caja = t24AvCaja_();
  const pendientes = ids.filter(function (id) { return !st.items[id].final; }).length;
  const filas = ids.map(function (id) {
    const it = st.items[id], p = it.p, d = p.datos || {};
    const t = String(p.tipo || "").replace("_POSICION", "").replace("GUARDAR", "Guardar").replace("MOVER", "Mover").replace("ELIMINAR", "Eliminar");
    const motivo = String(p.ultimoError || "").replace(/^Lote cancelado(, sin guardar el JSON)?: ID \S+: /, "");
    const donde = [d.nave, d.pasillo, d.posicion].filter(function (x) { return x !== undefined && x !== null && String(x) !== ""; }).join(" - ");
    let estado = "";
    if (it.final) estado = "<div style='margin-top:4px;color:#146c43;font-weight:700'>" + t24AvEsc_(it.final) + "</div>";
    else if (it.error) estado = "<div style='margin-top:4px;color:#b42318'>" + t24AvEsc_(it.error) + "</div>";
    else if (!it.diag) estado = "<div style='margin-top:4px;opacity:.8'>🔎 Revisando en el servidor…</div>";
    else {
      const g = it.diag.diagnostico || {};
      estado = "<div style='margin-top:4px'><b>" + t24AvEsc_(g.titulo || it.diag.estado || "") + "</b>" +
        (g.quePaso ? "<br>" + t24AvEsc_(g.quePaso) : "") +
        (g.encontrado && it.diag.estado !== "LISTO" ? "<br><span style='opacity:.85'>" + t24AvEsc_(g.encontrado) + "</span>" : "") + "</div>";
    }
    let botones = "";
    if (!it.final && !it.ocupado && (it.diag || it.error)) {
      const est = it.diag ? String(it.diag.estado || "") : "";
      const b = [];
      const btn = function (acc, txt, clase) { return "<button type='button' data-av='" + acc + "' data-id='" + t24AvEsc_(id) + "' style='border:1px solid " + (clase === "ok" ? "#198754;background:#198754;color:#fff" : clase === "no" ? "#b42318;background:#fff;color:#b42318" : "#8a5a00;background:#fff;color:#5a3200") + ";border-radius:8px;padding:4px 10px;font-weight:700;font-size:13px;cursor:pointer'>" + txt + "</button>"; };
      if (est === "LISTO") b.push(btn("aplicar", "✅ Aplicar igual", "ok"));
      ((it.diag && it.diag.diagnostico && it.diag.diagnostico.acciones) || []).forEach(function (a) {
        const acc = String(a && a.id || "").toUpperCase();
        if (["USAR_UBICACION_ACTUAL", "ELIMINAR_UBICACION_ACTUAL", "MOVER_TODO_ACTUAL", "APLICAR_ORIGINAL", "REINTENTAR_NUEVO_ID"].indexOf(acc) >= 0) b.push(btn("sol:" + acc, "✅ " + t24AvEsc_(a.label || acc), "ok"));
      });
      if (est && est !== "LISTO") b.push(btn("centro", "📋 Resolver en Centro"));
      b.push(btn("revisar", "🔄 Revisar de nuevo"));
      b.push(btn("descartar", "🗑 Descartar", "no"));
      botones = "<div style='display:flex;flex-wrap:wrap;gap:6px;margin-top:6px'>" + b.join("") + "</div>";
    }
    if (it.ocupado) botones = "<div style='margin-top:6px;opacity:.8'>⏳ " + t24AvEsc_(it.ocupado) + "</div>";
    return "<li style='margin:0 0 10px 0'><b>" + t24AvEsc_(t) + " " + t24AvEsc_(d.codigo || "") + "</b>" + (donde ? " en " + t24AvEsc_(donde) : "") +
      (d.cantPallets ? " (" + t24AvEsc_(d.cantPallets) + " pall." + (Number(d.bultos) ? " + " + t24AvEsc_(d.bultos) : "") + ")" : "") +
      (motivo ? "<div style='font-size:12.5px;opacity:.85'>Error del servidor: " + t24AvEsc_(motivo) + "</div>" : "") +
      estado + botones + "</li>";
  });
  caja.innerHTML = "<div style='display:flex;justify-content:space-between;gap:8px;align-items:start'><b>" +
    (pendientes ? "⚠️ El servidor no pudo guardar " + (pendientes === 1 ? "1 operación" : pendientes + " operaciones") + " del Layout" : "✔ Pendientes del Layout resueltos") + "</b>" +
    "<button type='button' data-av='cerrar' aria-label='Cerrar' style='border:0;background:transparent;font-size:20px;line-height:1;cursor:pointer;color:inherit'>×</button></div>" +
    "<ul style='margin:8px 0 4px 18px;padding:0'>" + filas.join("") + "</ul>" +
    "<div style='font-size:12px;opacity:.85'>No se pierde nada: todo queda en el Centro de pendientes. Si cerrás este aviso lo podés seguir desde ahí.</div>";
}

async function t24AvDiagnosticar_(id) {
  const it = T24_AVISO_RECH_.items[id];
  if (!it) return;
  it.error = ""; it.diag = null; t24AvPintar_();
  try {
    const r = await t24AvRun_("pendOpDiagnosticarApp", id);
    if (!r || r.status !== "OK") throw new Error(r && r.message ? r.message : "No se pudo revisar.");
    it.diag = r;
    if (String(r.estado || "") === "YA_APLICADO") {
      // Ya estaba guardado (por ejemplo, el servidor lo aplicó pero no llegó la respuesta): se cierra solo.
      try { await t24AvRun_("pendOpEjecutarLoteManualApp", { ids: [id], usuario: t24AvUsuario_() }); } catch (eCerrar) {}
      it.final = "✔ Ya estaba guardado en el servidor. Se cerró solo.";
      t24AvRefrescar_(it);
    }
  } catch (e) {
    it.error = "No se pudo revisar ahora: " + String(e && e.message || e) + ". Probá \"Revisar de nuevo\".";
  }
  t24AvPintar_();
}

function t24AvRefrescar_(it) {
  try {
    const dep = String(it && it.p && it.p.datos && it.p.datos.deposito || "CAMPANA").trim().toUpperCase();
    if (typeof pendOpLayoutForzarRecarga_ === "function") pendOpLayoutForzarRecarga_([dep]);
  } catch (e) {}
  setTimeout(function () {
    const st = T24_AVISO_RECH_;
    Object.keys(st.items).forEach(function (k) { if (st.items[k].final && Date.now() - (st.items[k].finalEn || 0) > 5000) delete st.items[k]; });
    t24AvPintar_();
  }, 6000);
  it.finalEn = Date.now();
}

async function t24AvAccion_(id, acc, boton) {
  const it = T24_AVISO_RECH_.items[id];
  if (!it || it.ocupado) return;
  if (acc === "revisar") { t24AvDiagnosticar_(id); return; }
  if (acc === "descartar") {
    let ok = true;
    try { if (typeof t24Confirmar === "function") ok = await t24Confirmar("¿Descartar esta operación? No se aplica en el Layout (queda registrada como descartada en el Centro de pendientes)."); } catch (e) {}
    if (!ok) return;
  }
  it.ocupado = acc === "descartar" ? "Descartando…" : "Aplicando…";
  t24AvPintar_();
  try {
    let r;
    if (acc === "aplicar") {
      r = await t24AvRun_("pendOpEjecutarLoteManualApp", { ids: [id], usuario: t24AvUsuario_() });
      const x = r && Array.isArray(r.resultados) ? r.resultados[0] : r;
      if (!x || String(x.status || "").toUpperCase() !== "OK") throw new Error(x && x.message ? x.message : "No se pudo aplicar.");
      it.final = "✔ Aplicado en el Layout.";
    } else if (acc === "descartar") {
      r = await t24AvRun_("pendOpAplicarSolucionApp", { id: id, accion: "CERRAR_SIN_APLICAR", usuario: t24AvUsuario_(), parametros: { motivo: "Descartado desde el aviso del Layout." } });
      if (!r || String(r.status || "").toUpperCase() !== "OK") throw new Error(r && r.message ? r.message : "No se pudo descartar.");
      it.final = "🗑 Descartado.";
    } else if (acc.indexOf("sol:") === 0) {
      r = await t24AvRun_("pendOpAplicarSolucionApp", { id: id, accion: acc.slice(4), usuario: t24AvUsuario_(), parametros: {} });
      if (!r || String(r.status || "").toUpperCase() !== "OK") throw new Error(r && r.message ? r.message : "No se pudo aplicar.");
      it.final = "✔ Resuelto.";
    }
    it.ocupado = "";
    t24AvRefrescar_(it);
  } catch (e) {
    it.ocupado = "";
    it.error = String(e && e.message || e);
    // Se vuelve a revisar para mostrar el motivo actualizado.
    setTimeout(function () { t24AvDiagnosticar_(id); }, 300);
  }
  t24AvPintar_();
}

async function t24AvProcesarCola_() {
  const st = T24_AVISO_RECH_;
  if (st.corriendo) return;
  st.corriendo = true;
  try {
    while (st.cola.length) { await t24AvDiagnosticar_(st.cola.shift()); }
  } finally { st.corriendo = false; }
}

function t24LayoutAvisarRechazos_(items) {
  items = (items || []).filter(function (p) { return p && p.id && !/ya existe con datos distintos/i.test(String(p.ultimoError || "")); });
  if (!items.length) return;
  if (items.some(function (p) { return /deshabilitada/i.test(String(p.ultimoError || "")); })) { try { t24DeshabActualizar_(true); } catch (e) {} }
  const st = T24_AVISO_RECH_;
  items.forEach(function (p) {
    const id = String(p.id);
    if (!st.items[id]) st.orden.push(id);
    st.items[id] = { p: p, diag: null, error: "", final: "", ocupado: "" };
    st.cola.push(id);
  });
  t24AvPintar_();
  t24AvProcesarCola_();
}

