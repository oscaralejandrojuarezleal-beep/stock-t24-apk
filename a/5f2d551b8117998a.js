
var RPB = { datos: null, tipo: "TODOS", est: "TODAS", abiertos: {}, cargando: false, sel: {} };
// 18/11/2026: lo tildado queda guardado aunque abras/cierres códigos o cambies filtros (antes se perdía al tocar otro código).

function rpbEsc(v) { return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function rpbCtx() { return typeof t24ContextoSesionDispositivo_ === "function" ? t24ContextoSesionDispositivo_() : null; }
function rpbDeposito() {
  if (window.PGN && PGN.dep) return PGN.dep;
  try { if (typeof obtenerDepositoActivo === "function") return obtenerDepositoActivo() || "CAMPANA"; } catch (e) {}
  try { if (window.usuarioActivo && usuarioActivo.deposito) return usuarioActivo.deposito; } catch (e) {}
  return "CAMPANA";
}
function rpbEsAdmin() {
  try { var u = window.usuarioActivo || {}; return String(u.rol || u.perfil || "").toUpperCase() === "ADMIN" || String(u.nombre || u.usuario || "").toUpperCase() === "ADMIN"; } catch (e) { return false; }
}
var RPB_CAT = { OP: "Operativa", CAL: "Calidad", REP: "Reproceso", IP: "IP" };
function rpbCatDe(d) { return d.cat || d.tipo; }
function rpbFmt(n) { n = Number(n) || 0; return n.toLocaleString("es-AR"); }

// Desde Histórico de roturas: lleva al menú Pendientes, pestaña Roturas.
function rpbAbrir() {
  if (typeof pgnAbrir === "function") { pgnAbrir("roturas"); return; }
  rpbMostrar();
}
// La llama el menú Pendientes cuando se ve la pestaña Roturas.
function rpbMostrar(forzar) {
  document.querySelectorAll(".rpb-solo-admin").forEach(function (x) { x.style.display = rpbEsAdmin() ? "" : "none"; });
  if (forzar || !RPB.datos || RPB.datos.deposito !== String(rpbDeposito()).toUpperCase()) rpbCargar(!!forzar && forzar !== "dep"); else rpbPintar();
}
function rpbCerrar() {}

function rpbCargar(forzar) {
  if (RPB.cargando) return;
  RPB.cargando = true;
  var est = document.getElementById("rpbEstado");
  est.textContent = forzar ? "Recalculando contra SAP…" : "Cargando…";
  google.script.run
    .withSuccessHandler(function (r) { RPB.cargando = false; rpbRecibir(r); })
    .withFailureHandler(function (e) { RPB.cargando = false; est.textContent = "Error: " + (e && e.message ? e.message : e); })
    .rbjPanelApp({ ctx: rpbCtx(), deposito: rpbDeposito(), forzar: !!forzar });
}
function rpbRecibir(r) {
  var est = document.getElementById("rpbEstado");
  if (!r || r.status !== "OK") { est.textContent = (r && r.message) || "No se pudo cargar."; return; }
  RPB.datos = r;
  var g = r.generado ? new Date(r.generado) : null;
  est.textContent = r.deposito + " · calculado " + (g ? g.toLocaleString("es-AR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "");
  var a = r.arranque || "";
  document.getElementById("rpbArranque").value = a;
  var desde = a ? a.split("-").reverse().join("/") : "-";
  document.getElementById("rpbArranqueTxt").textContent = r.arranqueOrigen === "INVENTARIO"
    ? "Desde el " + desde + ": día siguiente al último inventario (" + r.ultimoInventario + "). Lo anterior se cerró en ese inventario."
    : r.arranqueOrigen === "MANUAL" ? "Desde el " + desde + " (fecha fijada a mano). Dejá la fecha vacía y tocá «Cambiar desde» para volver al último inventario."
    : "Desde el " + desde + ".";
  rpbPintar();
  rpbAvisarInventario_();
  if (typeof pgnContadores_ === "function") pgnContadores_();
}

function rpbPintar() {
  var r = RPB.datos;
  if (!r) return;
  var t = r.totales || {};
  var total = t.pendienteTotal != null ? t.pendienteTotal : (t.pendienteOP || 0) + (t.pendienteIP || 0);
  document.getElementById("rpbKpis").innerHTML =
    "<div class='rpb-kpi' style='grid-column:1/-1;background:#fff1f1'><span>Faltante sin baja SAP (total)</span><b>" + rpbFmt(total) + " bultos</b></div>" +
    "<div class='rpb-kpi'><span>Operativa / estiba</span><b>" + rpbFmt(t.pendienteOP) + "</b></div>" +
    "<div class='rpb-kpi'><span>Incidente IP</span><b>" + rpbFmt(t.pendienteIP) + "</b></div>" +
    (t.pendienteCAL ? "<div class='rpb-kpi'><span>Calidad</span><b>" + rpbFmt(t.pendienteCAL) + "</b></div>" : "") +
    (t.pendienteREP ? "<div class='rpb-kpi'><span>Reproceso</span><b>" + rpbFmt(t.pendienteREP) + "</b></div>" : "") +
    "<div class='rpb-kpi'><span>Códigos con pendiente</span><b>" + rpbFmt(t.codigos) + "</b></div>";
  document.querySelectorAll("[data-rpb-tipo]").forEach(function (b) {
    var on = b.getAttribute("data-rpb-tipo") === RPB.tipo;
    b.className = "btn " + (on ? "btn-success" : "btn-outline-success");
  });
  var q = String(document.getElementById("rpbBuscar").value || "").toUpperCase().trim();
  var verAj = document.getElementById("rpbVerAjustadas").checked, admin = rpbEsAdmin();
  var lista = (r.codigos || []).map(function (x) {
    var op = x.OP ? x.OP.pendiente : 0, ip = x.IP ? x.IP.pendiente : 0;
    var pend = op + ip;
    if (RPB.tipo !== "TODOS") pend = (x.detalle || []).reduce(function (s, d) {
      return s + (rpbCatDe(d) === RPB.tipo && d.estado !== "AJUSTADA" ? (d.pendiente || 0) : 0);
    }, 0);
    var det = (x.detalle || []).filter(function (d) {
      if (RPB.tipo !== "TODOS" && rpbCatDe(d) !== RPB.tipo) return false;
      if (RPB.est !== "TODAS" && d.estado !== RPB.est) return false;
      return d.estado !== "AJUSTADA" || verAj;
    });
    return { x: x, op: op, ip: ip, pend: pend, det: det };
  }).filter(function (o) {
    if (!(o.pend > 0) && !o.det.length) return false;
    if (RPB.est !== "TODAS" && !o.det.length) return false;
    if (q && (o.x.codigo + " " + (o.x.descripcion || "")).toUpperCase().indexOf(q) < 0) return false;
    return true;
  });
  RPB.visibles = [];
  lista.forEach(function (o) { o.det.forEach(function (d) { if (d.estado !== "AJUSTADA") RPB.visibles.push(d.firma); }); });
  document.querySelectorAll("[data-rpb-est]").forEach(function (b) {
    var on = b.getAttribute("data-rpb-est") === RPB.est;
    b.className = "btn " + (on ? "btn-primary" : "btn-outline-primary");
  });
  rpbContar_();
  if (!lista.length) {
    document.getElementById("rpbLista").innerHTML = "<div class='alert alert-success small mb-0'>✔ No hay roturas sin baja" + (RPB.tipo !== "TODOS" ? " de este tipo" : "") + ".</div>";
    return;
  }
  document.getElementById("rpbLista").innerHTML = lista.map(function (o) {
    var x = o.x, abierto = RPB.abiertos[x.codigo] !== undefined ? !!RPB.abiertos[x.codigo] : (RPB.est !== "TODAS" || !!q);
    var firmasCod = o.det.filter(function (d) { return d.estado !== "AJUSTADA"; }).map(function (d) { return d.firma; });
    var todasCod = firmasCod.length && firmasCod.every(function (f) { return RPB.sel[f]; });
    return "<div class='rpb-cod" + (abierto ? " abierto" : "") + "' data-cod='" + rpbEsc(x.codigo) + "'>" +
      "<div class='rpb-cod-linea' onclick='rpbToggle(\"" + rpbEsc(x.codigo) + "\")'>" +
        "<b>" + (admin && firmasCod.length ? "<input type='checkbox' class='form-check-input rpb-chk-cod' data-cod='" + rpbEsc(x.codigo) + "'" + (todasCod ? " checked" : "") + " title='Tildar todas las de este código' onclick='event.stopPropagation()'>" : "") + rpbEsc(x.codigo) + "</b>" +
        "<span class='desc'>" + rpbEsc(x.descripcion || "Sin descripción") + "</span>" +
        "<span class='rpb-num'><small>Sin baja</small>" + rpbFmt(o.pend) + "</span>" +
        "<span class='rpb-num rpb-col-ip'><small>OP / IP</small>" + rpbFmt(o.op) + " / " + rpbFmt(o.ip) + "</span>" +
        "<span class='rpb-num rpb-col-fav'></span>" +
        "<span>" + (abierto ? "▾" : "▸") + "</span>" +
      "</div>" +
      "<div class='rpb-det'>" + (o.det.length ? o.det.map(function (d) {
        return "<div class='rpb-fila'>" +
          (admin ? "<input type='checkbox' class='form-check-input rpb-chk' value='" + rpbEsc(d.firma) + "' data-estado='" + d.estado + "'" + (RPB.sel[d.firma] ? " checked" : "") + ">" : "<span></span>") +
          "<span>" + rpbEsc(d.fecha) + "</span>" +
          "<span class='fw-bold'>" + rpbEsc(RPB_CAT[rpbCatDe(d)] || d.tipo) + "</span>" +
          "<span>" + rpbEsc(d.detalle || d.comentario || "") + (d.docs && d.docs.length ? "<div class='rpb-docs'>Baja: " + d.docs.map(rpbEsc).join(" · ") + "</div>" : "") +
            (d.cierre ? "<div class='rpb-docs'>" + rpbEsc(d.cierre) + "</div>" : "") + "</span>" +
          "<span class='rpb-num'>" + rpbFmt(d.bultos) + "<small>rotos</small></span>" +
          "<span class='rpb-num rpb-col-bajado'>" + rpbFmt(d.bajado) + "<small>con baja</small></span>" +
          "<span class='rpb-est " + d.estado + "'" + (d.estado === "AJUSTADA" && (Number(d.bajado) || 0) < (Number(d.bultos) || 0) ? " style='background:#fff4d6;color:#8a5a00' title='Se cerró a mano pero SAP no tiene (toda) la baja. Si la cerraste por error, tildala y tocá Reabrir.'" : "") + ">" + (d.estado === "BAJA_SAP" ? "CON BAJA" : d.estado === "AJUSTADA" ? ((Number(d.bajado) || 0) >= (Number(d.bultos) || 0) ? "CERRADA · CON BAJA" : "CERRADA · SIN BAJA SAP") : d.estado) + "</span>" +
        "</div>";
      }).join("") : "<div class='small text-muted'>Sin detalle para este filtro.</div>") + "</div>" +
    "</div>";
  }).join("");
}
function rpbToggle(cod) {
  var el = document.querySelector(".rpb-cod[data-cod='" + String(cod).replace(/'/g, "") + "']");
  RPB.abiertos[cod] = !(el && el.classList.contains("abierto"));
  rpbPintar();
}
function rpbEstadoDe_(firma) {
  var r = RPB.datos, e = "";
  ((r && r.codigos) || []).some(function (x) { return (x.detalle || []).some(function (d) { if (d.firma === firma) { e = d.estado; return true; } return false; }); });
  return e;
}
function rpbContar_() {
  var n = Object.keys(RPB.sel).filter(function (f) { return RPB.sel[f]; }).length;
  var c = document.getElementById("rpbCuenta"); if (c) c.textContent = n ? n + " tildada" + (n === 1 ? "" : "s") : "";
  var b = document.getElementById("rpbBtnCerrar"); if (b) b.textContent = "✔ Cerrar tildadas" + (n ? " (" + n + ")" : "");
}
function rpbSeleccionarVisibles(si) {
  if (!si) RPB.sel = {};
  else (RPB.visibles || []).forEach(function (f) { RPB.sel[f] = true; });
  rpbPintar();
}
// Un toque: tilda todas las que SAP ya dio de baja (respetando el filtro de tipo y la búsqueda) y pide confirmar el cierre.
function rpbCerrarConBaja() {
  var antes = RPB.est;
  RPB.est = "BAJA_SAP"; RPB.sel = {};
  rpbPintar();
  (RPB.visibles || []).forEach(function (f) { RPB.sel[f] = true; });
  rpbPintar();
  if (!(RPB.visibles || []).length) { document.getElementById("rpbEstado").textContent = "No hay roturas con baja SAP para cerrar" + (RPB.tipo !== "TODOS" ? " en este tipo" : "") + "."; RPB.est = antes; rpbPintar(); return; }
  rpbMarcar("CERRAR", function () { RPB.est = antes; });
}
document.addEventListener("change", function (e) {
  var t = e.target;
  if (!t || !t.classList) return;
  if (t.classList.contains("rpb-chk")) { RPB.sel[t.value] = t.checked; rpbPintar(); }
  else if (t.classList.contains("rpb-chk-cod")) {
    var cod = t.getAttribute("data-cod"), r = RPB.datos;
    ((r && r.codigos) || []).forEach(function (x) {
      if (String(x.codigo) !== cod) return;
      (x.detalle || []).forEach(function (d) {
        if (d.estado === "AJUSTADA") return;
        if (RPB.tipo !== "TODOS" && rpbCatDe(d) !== RPB.tipo) return;
        if (RPB.est !== "TODAS" && d.estado !== RPB.est) return;
        RPB.sel[d.firma] = t.checked;
      });
    });
    rpbPintar();
  }
});

function rpbMarcar(accion, alTerminar) {
  var firmas = Object.keys(RPB.sel).filter(function (f) {
    if (!RPB.sel[f]) return false;
    var e = rpbEstadoDe_(f);
    return accion === "REABRIR" ? e === "AJUSTADA" : (e && e !== "AJUSTADA");
  });
  if (!firmas.length) { document.getElementById("rpbEstado").textContent = accion === "REABRIR" ? "Tildá roturas cerradas para reabrir (activá \"Ver cerradas\")." : "Abrí el código y tildá las roturas que ya se dieron de baja o se ajustaron."; return; }
  var nota = String((document.getElementById("rpbNota") || {}).value || "").trim();
  var ok = function () {
    document.getElementById("rpbEstado").textContent = "Guardando…";
    google.script.run.withSuccessHandler(function (r) { if (r && r.status === "OK") { firmas.forEach(function (f) { delete RPB.sel[f]; }); if (alTerminar) alTerminar(); } rpbRecibir(r); })
      .withFailureHandler(function (e) { document.getElementById("rpbEstado").textContent = "Error: " + (e && e.message ? e.message : e); })
      .rbjMarcarApp({ ctx: rpbCtx(), deposito: rpbDeposito(), firmas: firmas, accion: accion, motivo: nota ? "Cerrada a mano: " + nota : "Cerrada a mano" });
    var n = document.getElementById("rpbNota"); if (n) n.value = "";
  };
  var txt = (accion === "REABRIR" ? "¿Reabrir " : "¿Cerrar (dada de baja / ajustada) ") + firmas.length + " rotura" + (firmas.length === 1 ? "" : "s") + "?" + (accion !== "REABRIR" && nota ? "\nNota: " + nota : "");
  if (typeof t24Confirmar === "function") t24Confirmar(txt).then(function (si) { if (si) ok(); else if (alTerminar) { alTerminar(); rpbPintar(); } }); else ok();
}
function rpbCambiarArranque() {
  var f = document.getElementById("rpbArranque").value || "";
  google.script.run.withSuccessHandler(rpbRecibir)
    .withFailureHandler(function (e) { document.getElementById("rpbEstado").textContent = "Error: " + (e && e.message ? e.message : e); })
    .rbjArranqueApp({ ctx: rpbCtx(), deposito: rpbDeposito(), fecha: f });
}
// Inventarios puede escuchar este evento para mostrar "🧱 N sin baja" por código sin otra llamada al servidor.
function rpbAvisarInventario_() {
  try {
    var mapa = {};
    (RPB.datos.codigos || []).forEach(function (x) { if (x.pendiente > 0) mapa[x.codigo] = x.pendiente; });
    window.T24_ROTURAS_SIN_BAJA = { deposito: RPB.datos.deposito, mapa: mapa, generado: RPB.datos.generado };
    document.dispatchEvent(new CustomEvent("t24-roturas-sin-baja", { detail: window.T24_ROTURAS_SIN_BAJA }));
    if (typeof pgnInventarioInvalidar_ === "function") pgnInventarioInvalidar_();
  } catch (e) {}
}

document.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest("[data-rpb-tipo]");
  if (b) { RPB.tipo = b.getAttribute("data-rpb-tipo"); rpbPintar(); return; }
  var be = e.target.closest && e.target.closest("[data-rpb-est]");
  if (be) { RPB.est = be.getAttribute("data-rpb-est"); RPB.abiertos = {}; rpbPintar(); }
});

// Botón en Histórico de roturas: aparece al lado del de pendientes del histórico, sin tocar esa pantalla.
(function rpbEnganchar() {
  function poner() {
    if (document.getElementById("rpbBtnAbrir")) return;
    var ancla = document.getElementById("rmBadgePendientes");
    if (!ancla || !ancla.parentNode) return;
    var b = document.createElement("button");
    b.type = "button";
    b.id = "rpbBtnAbrir";
    b.className = "btn btn-sm btn-outline-danger fw-bold rpb-boton ms-1";
    b.textContent = "🧾 Sin baja SAP · dar de baja";
    b.title = "Ver las roturas que todavía no tienen baja en SAP y marcarlas como dadas de baja (menú Pendientes)";
    b.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); rpbAbrir(); };
    ancla.parentNode.insertBefore(b, ancla.nextSibling);
  }
  // Liviano: como mucho una revisión por cuadro, sólo un getElementById.
  var pedido = false;
  function pedir() { if (pedido) return; pedido = true; (window.requestAnimationFrame || setTimeout)(function () { pedido = false; poner(); }); }
  try { new MutationObserver(pedir).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
  poner();
})();

