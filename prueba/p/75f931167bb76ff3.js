
(function () {
  // Resumen por depósito (5 minutos en memoria; el menú Pendientes lo vence al guardar algo).
  var EST = window.T24_PEND_INV = window.T24_PEND_INV || { porDep: {}, pidiendo: {}, vence: 0 };
  var VIDA = 5 * 60 * 1000;

  function esc(v) { return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
  function fmt(n) { n = Number(n) || 0; return n.toLocaleString("es-AR"); }
  function dep_(v) { v = String(v || "").toUpperCase().trim(); return v === "CAMPANA" || v === "ESCOBAR 2" ? v : ""; }
  function datos_() { try { return typeof invDatosActuales !== "undefined" && Array.isArray(invDatosActuales) ? invDatosActuales : []; } catch (e) { return []; } }

  function pedir_(dep) {
    if (!dep || EST.pidiendo[dep]) return;
    var ctx = typeof t24ContextoSesionDispositivo_ === "function" ? t24ContextoSesionDispositivo_() : null;
    if (!ctx || !ctx.sessionToken || !window.google || !google.script || !google.script.run) return;
    EST.pidiendo[dep] = true;
    google.script.run
      .withSuccessHandler(function (r) {
        EST.pidiendo[dep] = false;
        if (r && r.status === "OK") { EST.porDep[dep] = { codigos: r.codigos || {}, t: Date.now() }; decorar_(); }
      })
      .withFailureHandler(function () { EST.pidiendo[dep] = false; })
      .pgnResumenInventarioApp({ ctx: ctx, deposito: dep });
  }
  function resumen_(dep) {
    var x = EST.porDep[dep];
    // Se vuelve a pedir si pasó el tiempo o si en Pendientes se guardó algo después (EST.vence).
    if (!x || Date.now() - x.t > VIDA || x.t < EST.vence) pedir_(dep);
    return x ? x.codigos : null;
  }

  function textoComentario_(cod, info) {
    var partes = [];
    if (info.sinBaja > 0) {
      var c = info.cat || {}, det = [];
      [["OP", "op"], ["CAL", "calidad"], ["REP", "reproceso"], ["IP", "IP"]].forEach(function (k) { if (c[k[0]]) det.push(k[1] + " " + fmt(c[k[0]])); });
      partes.push("Roturas sin baja SAP: " + fmt(info.sinBaja) + (det.length ? " (" + det.join(", ") + ")" : ""));
    }
    (info.manuales || []).forEach(function (m) {
      partes.push(m.tipoTxt + (m.con ? " con " + m.con : "") + (m.bultos ? " (" + (m.bultos > 0 ? "+" : "") + fmt(m.bultos) + ")" : "") + ": " + m.comentario);
    });
    return partes.join(" | ");
  }

  // Columna propia "Roturas" al lado de "Pend." (no toca la columna de pendiente ni sus cuentas).
  function columna_(body) {
    var tabla = body.closest("table"), head = tabla && tabla.tHead && tabla.tHead.rows[0];
    if (head && !head.querySelector(".pgnc-th")) {
      var ths = Array.prototype.slice.call(head.cells), pend = ths.filter(function (th) { return /^pend/i.test(String(th.textContent || "").trim()); })[0];
      if (pend) {
        var th = document.createElement("th");
        th.className = "text-end pgnc-th"; th.textContent = "Roturas"; th.title = "Roturas sin baja en SAP y pendientes cargados a mano (menú Pendientes). Sólo informa.";
        pend.parentNode.insertBefore(th, pend.nextSibling);
      }
    }
    // Filas de ancho completo (sin resultados, referencias): una columna más.
    body.querySelectorAll("tr:not([data-inv-row]) > td[colspan]").forEach(function (td) {
      if (td.getAttribute("data-pgnc-cs")) return;
      td.setAttribute("data-pgnc-cs", "1");
      td.colSpan = (Number(td.colSpan) || 1) + 1;
    });
  }

  function decorar_() {
    var body = document.getElementById("invTablaBody");
    if (!body) return;
    columna_(body);
    var filas = datos_();
    var necesarios = {};
    body.querySelectorAll("tr[data-inv-row]").forEach(function (tr) {
      var inp = tr.querySelector(".inv-pendiente");
      if (!inp) return;
      var tdPend = inp.closest("td");
      var celda = tr.querySelector("td.pgnc-td");
      if (!celda) {
        celda = document.createElement("td");
        celda.className = "text-end pgnc-td";
        tdPend.parentNode.insertBefore(celda, tdPend.nextSibling);
      }
      var r = filas[Number(tr.getAttribute("data-inv-idx"))];
      if (!r) return;
      var dep = dep_(r.deposito) || dep_(typeof obtenerDepositoActivo === "function" ? obtenerDepositoActivo() : "");
      if (!dep) return;
      var mapa = resumen_(dep);
      if (!mapa) { necesarios[dep] = true; if (!celda.innerHTML) celda.innerHTML = "<span class='text-muted small'>…</span>"; return; }
      var cod = String(r.codigo || "").replace(/\D/g, "");
      var info = mapa[cod];
      var html = "";
      if (info) {
        if (info.sinBaja > 0) html += "<button type='button' class='pgnc-chip rot' title='Roturas sin baja en SAP'>🧱 " + fmt(info.sinBaja) + "</button>";
        var man = info.manuales || [];
        if (man.length === 1) html += "<button type='button' class='pgnc-chip man' title='" + esc(man[0].comentario) + "'>📌 " + esc(man[0].tipoTxt) + (man[0].con ? " c/ " + esc(man[0].con) : "") + (man[0].bultos ? " " + (man[0].bultos > 0 ? "+" : "") + fmt(man[0].bultos) : "") + "</button>";
        else if (man.length > 1) html += "<button type='button' class='pgnc-chip man'>📌 " + man.length + " pend.</button>";
      }
      var firma = dep + "|" + cod + "|" + html;
      if (celda.getAttribute("data-f") === firma) return;
      celda.setAttribute("data-f", firma);
      celda.innerHTML = html ? "<div class='pgnc-zona' data-dep='" + esc(dep) + "' data-cod='" + esc(cod) + "'>" + html + "</div>" : "";
    });
    Object.keys(necesarios).forEach(pedir_);
  }

  // Detalle al tocar un chip.
  function abrirPop_(z, x, y) {
    var dep = z.getAttribute("data-dep"), cod = z.getAttribute("data-cod");
    var mapa = (EST.porDep[dep] || {}).codigos || {}, info = mapa[cod];
    if (!info) return;
    var pop = document.getElementById("pgncPop");
    var c = info.cat || {}, filas = "";
    if (info.sinBaja > 0) {
      filas += "<div class='pgnc-item'><b>🧱 " + fmt(info.sinBaja) + " bultos sin baja en SAP</b><div class='small text-muted'>" +
        [["OP", "Operativa/estiba"], ["CAL", "Calidad"], ["REP", "Reproceso"], ["IP", "Incidente IP"]].filter(function (k) { return c[k[0]]; })
          .map(function (k) { return k[1] + ": " + fmt(c[k[0]]); }).join(" · ") + "</div></div>";
    }
    (info.manuales || []).forEach(function (m) {
      filas += "<div class='pgnc-item'><b>📌 " + esc(m.tipoTxt) + (m.con ? " con " + esc(m.con) : "") + (m.bultos ? " (" + (m.bultos > 0 ? "+" : "") + fmt(m.bultos) + ")" : "") + "</b>" +
        "<div>" + esc(m.comentario) + "</div><div class='small text-muted'>" + esc(m.creadoTxt) + " · " + esc(m.usuario) + "</div></div>";
    });
    pop.innerHTML = "<div class='pgnc-t'><span>" + esc(cod) + " · " + esc(dep) + "</span><button type='button' class='btn btn-sm btn-light py-0' data-pgnc='cerrar'>✕</button></div>" + filas +
      "<div class='small text-muted mt-1'>Sólo informa: no cambia el inventario.</div>" +
      "<div class='pgnc-acc'><button type='button' class='btn btn-sm btn-outline-primary fw-bold' data-pgnc='copiar'>📝 Copiar al comentario</button>" +
      "<button type='button' class='btn btn-sm btn-outline-success fw-bold' data-pgnc='ver'>Ver en Pendientes</button></div>";
    pop.__zona = z; pop.__texto = textoComentario_(cod, info); pop.__info = info; pop.__cod = cod;
    pop.classList.add("on");
    var w = pop.offsetWidth, h = pop.offsetHeight;
    pop.style.left = Math.max(10, Math.min(x - w / 2, window.innerWidth - w - 10)) + "px";
    pop.style.top = Math.max(10, Math.min(y + 12, window.innerHeight - h - 10)) + "px";
  }
  function cerrarPop_() { var p = document.getElementById("pgncPop"); if (p) p.classList.remove("on"); }

  document.addEventListener("click", function (e) {
    var t = e.target;
    var chip = t.closest && t.closest(".pgnc-chip");
    if (chip) { e.preventDefault(); e.stopPropagation(); abrirPop_(chip.parentNode, e.clientX, e.clientY); return; }
    var acc = t.closest && t.closest("[data-pgnc]");
    var pop = document.getElementById("pgncPop");
    if (acc && pop) {
      var a = acc.getAttribute("data-pgnc");
      if (a === "copiar") {
        var tr = pop.__zona && pop.__zona.closest("tr"), inp = tr && tr.querySelector(".inv-comentario");
        if (inp) {
          var actual = String(inp.value || "").trim(), nuevo = pop.__texto;
          if (actual.indexOf(nuevo) < 0) inp.value = actual ? actual + " | " + nuevo : nuevo;
          inp.dispatchEvent(new Event("input", { bubbles: true }));
          acc.textContent = "✔ Copiado";
        }
        setTimeout(cerrarPop_, 700);
        return;
      }
      if (a === "ver") {
        cerrarPop_();
        var info = pop.__info || {};
        if (typeof pgnAbrir === "function") pgnAbrir(info.sinBaja > 0 ? "roturas" : "manual", pop.__cod);
        return;
      }
      cerrarPop_();
      return;
    }
    if (pop && pop.classList.contains("on") && !(t.closest && t.closest("#pgncPop"))) cerrarPop_();
  }, true);
  window.addEventListener("scroll", cerrarPop_, { passive: true });

  // Se engancha a la tabla: cada vez que Inventarios la redibuja, se agregan los chips (liviano: un cuadro).
  var pedido = false;
  function pedirDecorar() { if (pedido) return; pedido = true; (window.requestAnimationFrame || setTimeout)(function () { pedido = false; try { decorar_(); } catch (e) {} }); }
  function enganchar(n) {
    var body = document.getElementById("invTablaBody");
    if (!body) { if ((n || 0) < 240) setTimeout(function () { enganchar((n || 0) + 1); }, 500); return; }
    if (body.__pgnc) return;
    body.__pgnc = true;
    try { new MutationObserver(function (muts) {
      // Ignora los cambios que hacen los propios chips.
      for (var i = 0; i < muts.length; i++) { if (muts[i].target === body) { pedirDecorar(); return; } }
    }).observe(body, { childList: true }); } catch (e) {}
    pedirDecorar();
  }
  enganchar(0);
  window.pgncRedibujar = pedirDecorar;
})();

