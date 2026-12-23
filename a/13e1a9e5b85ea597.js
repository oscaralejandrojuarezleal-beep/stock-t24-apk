
// ===== 13/11/2026: Histórico de roturas más ágil =====
// - El histórico se trae del servidor UNA vez (todos los depósitos, tipos y fechas) y queda en el equipo.
// - Depósito, tipo, fechas, código y el filtro "Pendientes" se aplican al instante, sin volver al servidor.
// - Al servidor solo se vuelve con "🔄 Actualizar" (o la recarga del módulo).
// - "⏳ Pendientes" = roturas que todavía no tienen los bultos rotos cargados.
// - En Código, Enter busca.
var RM_BASE_ = null, RM_BASE_TS_ = 0;

function rmFechaMsFiltro_(txt, finDia) {
  const m = String(txt || "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  if (finDia) d.setHours(23, 59, 59, 999); else d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function rmFiltrarLocal_() {
  if (!Array.isArray(RM_BASE_)) return;
  const f = rmObtenerFiltrosHistorico_();
  const estadoSel = document.getElementById("rmEstadoCarga");
  const estadoCarga = estadoSel ? estadoSel.value : "TODOS";
  const desde = rmFechaMsFiltro_(f.desde, false), hasta = rmFechaMsFiltro_(f.hasta, true);
  const dep = String(f.deposito || "TODOS").toUpperCase(), tipo = String(f.tipo || "TODOS").toUpperCase(), cod = String(f.codigo || "").trim();
  let pendientesTotal = 0;
  rmRowsActuales = RM_BASE_.filter(function (r) {
    if (dep !== "TODOS" && String(r.deposito || "").toUpperCase() !== dep) return false;
    if (tipo !== "TODOS" && tipo !== "TODAS" && String(r.tipo || "").toUpperCase() !== tipo) return false;
    if (cod && String(r.codigo || "").trim().indexOf(cod) !== 0) return false;
    if (desde !== null && r.fechaMs && Number(r.fechaMs) < desde) return false;
    if (hasta !== null && r.fechaMs && Number(r.fechaMs) > hasta) return false;
    if (r.bultosCargados !== true) pendientesTotal++;
    if (estadoCarga === "PENDIENTES" && r.bultosCargados === true) return false;
    if (estadoCarga === "COMPLETAS" && r.bultosCargados !== true) return false;
    return true;
  });
  rmCantidadVisible_ = RM_FILAS_POR_BLOQUE_;
  rmRenderTablaHistorico_(rmRowsActuales);
  const badge = document.getElementById("rmBadgePendientes");
  if (badge) {
    const soloPend = estadoCarga === "PENDIENTES";
    badge.textContent = soloPend ? "✖ Ver todas (" + pendientesTotal + " pendiente" + (pendientesTotal === 1 ? "" : "s") + ")" : (pendientesTotal ? "⏳ " + pendientesTotal + " pendiente(s) de cargar" : "✅ Sin pendientes");
    badge.className = soloPend ? "btn btn-dark btn-sm fw-bold" : "btn btn-warning btn-sm fw-bold";
    badge.title = soloPend ? "Volver a ver todas las roturas" : "Ver solo las roturas que falta cargar";
  }
  const pend = Object.keys(rmCambiosPendientes).length;
  rmSetEstadoHistorico_(pend ? "INFO" : "OK", rmRowsActuales.length + " registro(s) de " + RM_BASE_.length + (pend ? ". Cambios sin guardar: " + pend + "." : ".") +
    (RM_BASE_TS_ ? " Actualizado " + ("0" + new Date(RM_BASE_TS_).getHours()).slice(-2) + ":" + ("0" + new Date(RM_BASE_TS_).getMinutes()).slice(-2) + " hs." : ""));
}

// Trae TODO el histórico del servidor y después filtra en el equipo.
rmBuscarRoturasMenu = async function () {
  if (rmHistoricoCargando) return;
  if (Object.keys(rmCambiosPendientes).length && !(await t24Conf_("Tenés bultos sin guardar. Si actualizás se pierden. ¿Actualizar igual?",{titulo:"Cambios sin guardar",si:"Actualizar igual",no:"Cancelar"}))) return;
  const estado = document.getElementById("rmEstado"), tabla = document.getElementById("rmTabla"), boton = document.getElementById("rmBtnActualizar");
  rmHistoricoCargando = true;
  rmSetBotonHistorico_(boton, true, "Consultando...");
  estado.className = "alert alert-warning small mb-3";
  estado.innerText = "Leyendo históricos de Campana y Escobar 2...";
  if (!Array.isArray(RM_BASE_)) tabla.innerHTML = '<div class="text-center my-4"><div class="spinner-border spinner-border-sm" role="status"></div><span class="ms-2">Consultando roturas...</span></div>';
  google.script.run
    .withSuccessHandler(function (res) {
      rmHistoricoCargando = false;
      rmSetBotonHistorico_(boton, false, "🔄 Actualizar");
      if (!res || res.status !== "OK") {
        rmSetEstadoHistorico_("ERROR", res && res.message ? res.message : "No se pudo consultar el histórico.");
        if (!Array.isArray(RM_BASE_)) tabla.innerHTML = "";
        return;
      }
      RM_BASE_ = res.rows || [];
      RM_BASE_TS_ = Date.now();
      rmCambiosPendientes = {};
      rmEdicionHabilitada = {};
      rmHistoricoInicializado = true;
      rmFiltrarLocal_();
    })
    .withFailureHandler(function (err) {
      rmHistoricoCargando = false;
      rmSetBotonHistorico_(boton, false, "🔄 Actualizar");
      rmSetEstadoHistorico_("ERROR", "Error consultando el histórico: " + (err && err.message ? err.message : err));
      if (!Array.isArray(RM_BASE_)) tabla.innerHTML = "";
    })
    .rmConsultarRoturasMenu({ deposito: "TODOS", tipo: "TODOS", codigo: "", desde: "", hasta: "" });
};

// Después de guardar, recalcula pendientes y filtro con los datos ya actualizados.
(function () {
  const orig = rmGuardarCambiosHistorico_;
  rmGuardarCambiosHistorico_ = function () {
    const r = orig.apply(this, arguments);
    const t0 = Date.now();
    const esperar = setInterval(function () {
      const b = document.getElementById("rmBtnGuardar");
      if ((b && !b.disabled) || Date.now() - t0 > 60000) { clearInterval(esperar); if (!Object.keys(rmCambiosPendientes).length) rmFiltrarLocal_(); }
    }, 400);
    return r;
  };
})();

(function () {
  function armar_() {
    const cod = document.getElementById("rmCodigo");
    if (!cod || cod.dataset.rmAgil === "1") return;
    cod.dataset.rmAgil = "1";
    const filaFiltros = cod.closest(".row");
    // Filtro de estado de carga
    if (filaFiltros && !document.getElementById("rmEstadoCarga")) {
      const col = document.createElement("div");
      col.className = "col-6 col-md-2";
      col.innerHTML = '<label class="form-label small fw-bold">Bultos rotos</label>' +
        '<select id="rmEstadoCarga" class="form-select form-select-sm">' +
        '<option value="TODOS">Todas</option><option value="PENDIENTES">⏳ Pendientes</option><option value="COMPLETAS">✅ Cargadas</option></select>';
      filaFiltros.appendChild(col);
      cod.parentElement.className = "col-6 col-md-2";
      const dep = document.getElementById("rmDeposito");
      if (dep && dep.parentElement) dep.parentElement.className = "col-12 col-md-2";
    }
    // Contador de pendientes junto a los botones
    const btnAct = document.getElementById("rmBtnActualizar");
    if (btnAct && !document.getElementById("rmBadgePendientes")) {
      const b = document.createElement("button");
      b.type = "button";
      b.id = "rmBadgePendientes";
      b.className = "btn btn-warning btn-sm fw-bold";
      b.title = "Ver solo las roturas que falta cargar";
      b.textContent = "⏳ Pendientes";
      // 16/11/2026: interruptor — un toque muestra sólo pendientes, otro toque vuelve a todas.
      b.addEventListener("click", function () { const s = document.getElementById("rmEstadoCarga"); if (s) { s.value = s.value === "PENDIENTES" ? "TODOS" : "PENDIENTES"; rmFiltrarLocal_(); } });
      btnAct.parentElement.appendChild(b);
    }
    // Filtros al instante (sin servidor)
    ["rmDeposito", "rmTipo", "rmEstadoCarga"].forEach(function (id) { const e = document.getElementById(id); if (e) e.addEventListener("change", rmFiltrarLocal_); });
    ["rmDesde", "rmHasta"].forEach(function (id) {
      const e = document.getElementById(id);
      if (!e) return;
      e.addEventListener("input", function () { const v = e.value.trim(); if (!v || v.length === 10) rmFiltrarLocal_(); });
    });
    cod.setAttribute("enterkeyhint", "search");
    cod.addEventListener("keydown", function (ev) { if (ev.key === "Enter") { ev.preventDefault(); if (Array.isArray(RM_BASE_)) rmFiltrarLocal_(); else rmBuscarRoturasMenu(); cod.blur(); } });
    cod.addEventListener("input", function () { const v = cod.value.trim(); if (!v || v.length >= 4) rmFiltrarLocal_(); });
    const est = document.getElementById("rmEstado");
    if (est && !Array.isArray(RM_BASE_)) est.innerText = "Abrí el histórico: se carga una vez y después los filtros son al instante.";
  }
  // Al entrar a la sección: si ya está cargado se muestra al instante; si no, se trae del servidor.
  function engancharSeccion_() {
    if (typeof window.t24InicializarSeccionDiferida_ !== "function" || window.t24InicializarSeccionDiferida_.__rmAgil) return;
    const o = window.t24InicializarSeccionDiferida_;
    const n = function (secId) {
      const r = o.apply(this, arguments);
      try {
        if (secId === "historico-roturas") {
          armar_();
          if (Array.isArray(RM_BASE_)) rmFiltrarLocal_(); else if (!rmHistoricoCargando) rmBuscarRoturasMenu();
        }
      } catch (e) { console.warn("Histórico roturas:", e); }
      return r;
    };
    n.__rmAgil = true;
    window.t24InicializarSeccionDiferida_ = n;
  }
  function iniciar_() { armar_(); engancharSeccion_(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar_); else iniciar_();
})();

