
var PGN = { dep: "", tab: "roturas", datos: null, verCerrados: false, editId: "", cargando: false, maestro: {} };

function pgnEsc(v) { return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
function pgnFmt(n) { n = Number(n) || 0; return n.toLocaleString("es-AR"); }
function pgnCtx() { return typeof t24ContextoSesionDispositivo_ === "function" ? t24ContextoSesionDispositivo_() : null; }
function pgnRun(fn, req) {
  return new Promise(function (ok, mal) {
    try { google.script.run.withSuccessHandler(ok).withFailureHandler(mal)[fn](req); } catch (e) { mal(e); }
  });
}
function pgnAviso(txt, tipo) {
  var m = document.getElementById("pgnMsg");
  if (!m) return;
  m.className = "small pgn-msg " + (tipo === "error" ? "text-danger fw-bold" : tipo === "ok" ? "text-success fw-bold" : "text-muted");
  m.textContent = txt || "";
  if (tipo === "ok") setTimeout(function () { if (m.textContent === txt) m.textContent = ""; }, 3500);
}
function pgnDepActivo_() {
  var d = "";
  try { if (typeof obtenerDepositoActivo === "function") d = obtenerDepositoActivo(); } catch (e) {}
  d = String(d || "").toUpperCase().trim();
  return d;
}

// ---------------------------------------------------------------- navegación
// Desde otros módulos (Histórico de roturas, Inventarios): abre el menú en una pestaña.
function pgnAbrir(tab, buscar) {
  PGN.tabPedida = tab || "";
  PGN.buscarPedido = buscar || "";
  if (typeof cambiarSeccion === "function") cambiarSeccion("pendientes-baja");
}
// La llama la navegación al entrar a la sección.
function pgnInicializar() {
  var d = pgnDepActivo_();
  var sel = document.getElementById("pgnDepSel");
  var fijo = d === "CAMPANA" || d === "ESCOBAR 2";
  if (sel) sel.style.display = fijo ? "none" : "";
  var dep = fijo ? d : (PGN.dep || (sel && sel.value) || "CAMPANA");
  if (sel) sel.value = dep;
  var cambio = PGN.dep !== dep;
  PGN.dep = dep;
  document.getElementById("pgnDepTxt").textContent = dep;
  if (cambio) { PGN.datos = null; if (window.RPB) RPB.datos = null; }
  if (PGN.buscarPedido) {
    var q = PGN.buscarPedido; PGN.buscarPedido = "";
    var b1 = document.getElementById("pgnBuscar"), b2 = document.getElementById("rpbBuscar");
    if (b1) b1.value = q; if (b2) b2.value = q;
  }
  pgnTab(PGN.tabPedida || PGN.tab || "roturas");
  PGN.tabPedida = "";
  // Contador de la otra pestaña sin esperar a que la abran.
  if (!PGN.datos) pgnCargar(false, true);
  if (window.RPB && !RPB.datos && PGN.tab !== "roturas" && typeof rpbCargar === "function") rpbCargar(false);
}
function pgnCambiarDep(dep) {
  PGN.dep = dep; PGN.datos = null; if (window.RPB) RPB.datos = null;
  document.getElementById("pgnDepTxt").textContent = dep;
  pgnTab(PGN.tab);
  if (PGN.tab === "roturas") pgnCargar(false, true); else if (typeof rpbCargar === "function") rpbCargar(false);
}
function pgnTab(t) {
  PGN.tab = t === "manual" ? "manual" : "roturas";
  document.querySelectorAll("#sec-pendientes-baja [data-pgn-tab]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-pgn-tab") === PGN.tab); });
  document.querySelectorAll("#sec-pendientes-baja [data-pgn-panel]").forEach(function (p) { p.classList.toggle("on", p.getAttribute("data-pgn-panel") === PGN.tab); });
  if (PGN.tab === "roturas") { if (typeof rpbMostrar === "function") rpbMostrar(); }
  else if (!PGN.datos) pgnCargar(false); else pgnPintar();
}
function pgnRecargarTodo() {
  PGN.datos = null;
  if (PGN.tab === "roturas") { if (typeof rpbMostrar === "function") rpbMostrar(true); pgnCargar(false, true); }
  else { pgnCargar(false); if (typeof rpbCargar === "function") rpbCargar(false); }
}
function pgnContadores_() {
  var br = document.getElementById("pgnBadgeRoturas"), bm = document.getElementById("pgnBadgeManual");
  if (br) {
    var t = window.RPB && RPB.datos && RPB.datos.deposito === PGN.dep ? (RPB.datos.totales || {}) : null;
    br.textContent = t ? pgnFmt(t.pendienteTotal != null ? t.pendienteTotal : (t.pendienteOP || 0) + (t.pendienteIP || 0)) : "…";
    br.title = "Bultos sin baja en SAP";
  }
  if (bm) {
    bm.textContent = PGN.datos ? String(PGN.datos.abiertos.length) : "…";
    bm.title = "Pendientes abiertos";
  }
}

// ---------------------------------------------------------------- pendientes a mano
function pgnCargar(conCerrados, silencioso) {
  if (PGN.cargando) return;
  PGN.cargando = true;
  if (!silencioso) pgnAviso("Cargando…");
  pgnRun("pgnListarApp", { ctx: pgnCtx(), deposito: PGN.dep, incluirCerrados: PGN.verCerrados })
    .then(function (r) { PGN.cargando = false; pgnRecibir(r, silencioso); })
    .catch(function (e) { PGN.cargando = false; pgnAviso("Error: " + (e && e.message ? e.message : e), "error"); });
}
function pgnRecibir(r, silencioso) {
  if (!r || r.status !== "OK") { pgnAviso((r && r.message) || "No se pudo cargar.", "error"); return false; }
  PGN.datos = r;
  if (!silencioso) pgnAviso(r.message || "", r.message ? "ok" : "");
  pgnContadores_();
  if (PGN.tab === "manual") pgnPintar();
  return true;
}
function pgnVerCerrados(v) { PGN.verCerrados = !!v; pgnCargar(); }

function pgnPintar() {
  var cont = document.getElementById("pgnLista");
  if (!cont) return;
  var d = PGN.datos;
  if (!d) { cont.innerHTML = "<div class='small text-muted'>Cargando…</div>"; return; }
  var q = String((document.getElementById("pgnBuscar") || {}).value || "").toUpperCase().trim();
  var lista = d.abiertos.concat(PGN.verCerrados ? d.cerrados : []).filter(function (p) {
    if (!q) return true;
    var t = (p.comentario + " " + p.tipoTxt + " " + p.lineas.map(function (l) { return l.codigo + " " + l.descripcion; }).join(" ")).toUpperCase();
    return t.indexOf(q) >= 0;
  });
  if (!lista.length) {
    cont.innerHTML = "<div class='alert alert-success small mb-0'>" + (q ? "Nada coincide con la búsqueda." : "✔ No hay pendientes cargados a mano en " + pgnEsc(PGN.dep) + ".") + "</div>";
    return;
  }
  cont.innerHTML = lista.map(function (p) {
    var abierto = p.estado === "ABIERTO";
    var cods = p.lineas.map(function (l) {
      var b = Number(l.bultos) || 0;
      return "<span class='pgn-cod'><b>" + pgnEsc(l.codigo) + "</b>" + (b ? "<span class='" + (b < 0 ? "neg" : "pos") + "'>" + (b > 0 ? "+" : "") + pgnFmt(b) + "</span> " : "") +
        "<span class='text-muted'>" + pgnEsc(l.descripcion || "") + "</span></span>";
    }).join("");
    var meta = "Cargado " + pgnEsc(p.creadoTxt) + " por " + pgnEsc(p.usuario || "-") +
      (p.modificadoTxt ? " · editado " + pgnEsc(p.modificadoTxt) + " por " + pgnEsc(p.usuarioMod) : "") +
      (!abierto ? " · " + (p.estado === "RESUELTO" ? "resuelto" : "eliminado") + " " + pgnEsc(p.cerradoTxt) + " por " + pgnEsc(p.usuarioCierre) + (p.notaCierre ? ": " + pgnEsc(p.notaCierre) : "") : "");
    var id = pgnEsc(p.id);
    return "<div class='pgn-card" + (abierto ? "" : " cerrado") + "' data-pgn-id='" + id + "'>" +
      "<div class='pgn-card-cab'><span class='pgn-tipo " + pgnEsc(p.tipo) + "'>" + pgnEsc(p.tipoTxt) + "</span>" +
      (abierto ? "" : "<span class='pgn-est " + pgnEsc(p.estado) + "'>" + pgnEsc(p.estado) + "</span>") + "</div>" +
      "<div class='pgn-cods'>" + cods + "</div>" +
      "<div class='pgn-coment'>" + pgnEsc(p.comentario) + "</div>" +
      "<div class='pgn-meta'>" + meta + "</div>" +
      (abierto
        ? "<div class='pgn-acc'>" +
            "<button type='button' class='btn btn-sm btn-success fw-bold' onclick='pgnPedirEstado(\"" + id + "\",\"RESUELTO\")'>✔ Resuelto</button>" +
            "<button type='button' class='btn btn-sm btn-outline-secondary' onclick='pgnEditar(\"" + id + "\")'>✏ Editar</button>" +
            "<button type='button' class='btn btn-sm btn-outline-danger' onclick='pgnPedirEstado(\"" + id + "\",\"ELIMINADO\")'>🗑 Eliminar</button>" +
          "</div>"
        : "<div class='pgn-acc'><button type='button' class='btn btn-sm btn-outline-primary' onclick='pgnCambiarEstado(\"" + id + "\",\"ABIERTO\")'>↺ Reabrir</button></div>") +
      "<div class='pgn-conf' id='pgnConf_" + id + "'></div>" +
    "</div>";
  }).join("");
}

function pgnLineaHtml_(l) {
  l = l || {};
  return "<div class='pgn-linea'>" +
    "<input type='text' inputmode='numeric' class='form-control form-control-sm pgn-l-cod' placeholder='Código' maxlength='12' value='" + pgnEsc(l.codigo || "") + "' oninput='this.value=this.value.replace(/\\D/g,\"\");pgnDescLinea(this)'>" +
    "<input type='text' inputmode='decimal' class='form-control form-control-sm pgn-l-bul' placeholder='Bultos ±' maxlength='9' value='" + pgnEsc(l.bultos ? String(l.bultos) : "") + "' oninput='this.value=this.value.replace(/[^0-9,.+-]/g,\"\")'>" +
    "<span class='pgn-desc'>" + pgnEsc(l.descripcion || "") + "</span>" +
    "<button type='button' class='btn btn-sm btn-outline-danger' title='Quitar' onclick='pgnQuitarLinea(this)'>✕</button>" +
  "</div>";
}
// Descripción al toque si la app ya tiene el maestro en memoria (si no, la completa el servidor al guardar).
function pgnDescLinea(inp) {
  var span = inp.parentNode.querySelector(".pgn-desc");
  if (!span) return;
  var c = inp.value, txt = "";
  try {
    var fuentes = [PGN.maestro, window.BS_POR_CODIGO_, window.MAESTRO_PRODUCTOS, window.maestroProductos];
    for (var i = 0; i < fuentes.length && !txt; i++) {
      var f = fuentes[i]; if (!f || !f[c]) continue;
      var v = f[c]; txt = typeof v === "string" ? v : (v.descripcion || v.DESCRIPCION || v.desc || "");
    }
  } catch (e) {}
  span.textContent = txt || "";
}
function pgnAgregarLinea(l) {
  var cont = document.getElementById("pgnLineas");
  cont.insertAdjacentHTML("beforeend", pgnLineaHtml_(l));
  var ins = cont.querySelectorAll(".pgn-l-cod");
  if (!l && ins.length) ins[ins.length - 1].focus();
}
function pgnQuitarLinea(btn) {
  var cont = document.getElementById("pgnLineas");
  if (cont.querySelectorAll(".pgn-linea").length <= 1) { btn.parentNode.querySelectorAll("input").forEach(function (i) { i.value = ""; }); return; }
  btn.parentNode.remove();
}
function pgnAbrirForm_(titulo, p) {
  PGN.editId = p ? p.id : "";
  document.getElementById("pgnFormTitulo").textContent = titulo;
  document.getElementById("pgnTipo").value = p ? p.tipo : "CRUCE";
  document.getElementById("pgnComentario").value = p ? p.comentario : "";
  var cont = document.getElementById("pgnLineas");
  cont.innerHTML = "";
  (p && p.lineas.length ? p.lineas : [{}, {}]).forEach(function (l) { pgnAgregarLinea(l); });
  var f = document.getElementById("pgnForm");
  f.classList.add("on");
  try { f.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {}
}
function pgnNuevo() { pgnAbrirForm_("Nuevo pendiente", null); var c = document.querySelector("#pgnLineas .pgn-l-cod"); if (c) c.focus(); }
function pgnEditar(id) {
  var p = PGN.datos && PGN.datos.abiertos.filter(function (x) { return x.id === id; })[0];
  if (p) pgnAbrirForm_("Editar pendiente", p);
}
function pgnCancelar() { PGN.editId = ""; document.getElementById("pgnForm").classList.remove("on"); }
function pgnGuardar() {
  var lineas = [];
  document.querySelectorAll("#pgnLineas .pgn-linea").forEach(function (f) {
    var c = f.querySelector(".pgn-l-cod").value.trim(), b = f.querySelector(".pgn-l-bul").value.trim();
    if (c) lineas.push({ codigo: c, bultos: b });
  });
  var comentario = document.getElementById("pgnComentario").value.trim();
  if (!lineas.length) { pgnAviso("Poné al menos un código.", "error"); return; }
  if (!comentario) { pgnAviso("Escribí un comentario (qué pasó).", "error"); return; }
  var btn = document.getElementById("pgnBtnGuardar");
  btn.disabled = true; btn.textContent = "Guardando…";
  pgnRun("pgnGuardarApp", { ctx: pgnCtx(), deposito: PGN.dep, incluirCerrados: PGN.verCerrados, item: { id: PGN.editId, tipo: document.getElementById("pgnTipo").value, lineas: lineas, comentario: comentario } })
    .then(function (r) { if (pgnRecibir(r)) { pgnCancelar(); pgnInventarioInvalidar_(); } })
    .catch(function (e) { pgnAviso("Error: " + (e && e.message ? e.message : e), "error"); })
    .then(function () { btn.disabled = false; btn.textContent = "Guardar"; });
}
// Resolver / eliminar: pide una nota opcional en la misma tarjeta (sin ventanas del navegador).
function pgnPedirEstado(id, estado) {
  var box = document.getElementById("pgnConf_" + id);
  if (!box) return;
  if (box.classList.contains("on") && box.getAttribute("data-estado") === estado) { box.classList.remove("on"); return; }
  box.setAttribute("data-estado", estado);
  box.innerHTML = "<input type='text' class='form-control form-control-sm' maxlength='300' placeholder='" + (estado === "RESUELTO" ? "Cómo se resolvió (opcional)" : "Motivo (opcional)") + "'>" +
    "<button type='button' class='btn btn-sm " + (estado === "RESUELTO" ? "btn-success" : "btn-danger") + " fw-bold'>" + (estado === "RESUELTO" ? "Confirmar resuelto" : "Confirmar eliminar") + "</button>" +
    "<button type='button' class='btn btn-sm btn-outline-secondary'>Cancelar</button>";
  var bs = box.querySelectorAll("button");
  bs[0].onclick = function () { bs[0].disabled = true; pgnCambiarEstado(id, estado, box.querySelector("input").value); };
  bs[1].onclick = function () { box.classList.remove("on"); };
  box.classList.add("on");
  box.querySelector("input").focus();
}
function pgnCambiarEstado(id, estado, nota) {
  pgnAviso("Guardando…");
  pgnRun("pgnEstadoApp", { ctx: pgnCtx(), deposito: PGN.dep, id: id, estado: estado, nota: nota || "", incluirCerrados: PGN.verCerrados })
    .then(function (r) { if (pgnRecibir(r)) pgnInventarioInvalidar_(); })
    .catch(function (e) { pgnAviso("Error: " + (e && e.message ? e.message : e), "error"); });
}
// Inventarios vuelve a pedir el resumen la próxima vez que se dibuje.
function pgnInventarioInvalidar_() { try { if (window.T24_PEND_INV) window.T24_PEND_INV.vence = Date.now(); } catch (e) {} }

// ---------------------------------------------------------------- histórico (Excel / CSV)
function pgnDescargar() {
  var btn = document.getElementById("pgnBtnDescargar");
  if (btn.disabled) return;
  btn.disabled = true; var txt0 = btn.textContent; btn.textContent = "⏳ Armando…";
  pgnRun("pgnHistoricoApp", { ctx: pgnCtx(), deposito: PGN.dep })
    .then(function (r) {
      if (!r || r.status !== "OK") throw new Error((r && r.message) || "No se pudo armar el histórico.");
      if (!r.filas.length) { pgnAviso("Todavía no hay nada para descargar en " + PGN.dep + ".", ""); return; }
      var cols = [["origen", "Origen"], ["tipo", "Tipo"], ["codigo", "Código"], ["descripcion", "Descripción"], ["bultos", "Bultos"],
        ["pendiente", "Sin baja"], ["relacionados", "Códigos relacionados"], ["comentario", "Comentario"], ["estado", "Estado"],
        ["creado", "Fecha"], ["usuario", "Cargó"], ["cierre", "Fecha cierre"], ["usuarioCierre", "Cerró"], ["notaCierre", "Nota cierre"],
        ["bajaSap", "Baja SAP (doc · fecha · bultos)"], ["id", "ID"]];
      var celda = function (v, num) {
        if (v == null) v = "";
        if (num && v !== "") return String(v).replace(".", ",");
        v = String(v);
        if (/^[=+\-@]/.test(v)) v = "'" + v;
        return '"' + v.replace(/"/g, '""') + '"';
      };
      var lineas = [cols.map(function (c) { return celda(c[1]); }).join(";")];
      r.filas.forEach(function (f) {
        lineas.push(cols.map(function (c) { return celda(f[c[0]], c[0] === "bultos" || c[0] === "pendiente"); }).join(";"));
      });
      var hoy = new Date(), p2 = function (n) { return ("0" + n).slice(-2); };
      var nombre = "PENDIENTES_" + PGN.dep.replace(/\s+/g, "_") + "_" + hoy.getFullYear() + p2(hoy.getMonth() + 1) + p2(hoy.getDate()) + "_" + p2(hoy.getHours()) + p2(hoy.getMinutes()) + ".csv";
      var blob = new Blob(["﻿" + lineas.join("\r\n")], { type: "text/csv;charset=utf-8" });
      var url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      pgnAviso("Descargado " + nombre + " (" + r.filas.length + " filas). Se abre con Excel.", "ok");
    })
    .catch(function (e) { pgnAviso("Error: " + (e && e.message ? e.message : e), "error"); })
    .then(function () { btn.disabled = false; btn.textContent = txt0; });
}

