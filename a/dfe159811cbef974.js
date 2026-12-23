
// ---------------------------------------------------------------- Frentes de estiba: marcas "falta rótulo"
// Al generar el PDF (o mandarlo por mail) desde Layout o Marcados, se quita sola la marca de lo que se imprimió.
// "Quitar todas las marcas" limpia todas las marcas del depósito para volver a marcar solo las válidas.
function feRotuloRun_(req) { return new Promise(function(ok, mal) { google.script.run.withSuccessHandler(ok).withFailureHandler(mal).layoutRotuloMarcarApp(req); }); }
function feRotuloCtx_() { return typeof t24ContextoSesionDispositivo_ === "function" ? t24ContextoSesionDispositivo_() : null; }
function feRotuloDep_(d) { d = String(d || "").trim().toUpperCase(); return d === "ESCOBAR 2" || d === "ESCOBAR2" || d === "ESCOBAR" ? "ESCOBAR 2" : d === "CAMPANA" ? "CAMPANA" : ""; }
function feRotuloVto_(v) { return typeof t24RotuloVtoIso_ === "function" ? t24RotuloVtoIso_(v) : String(v || "").trim(); }
function feRotuloClave_(nave, pasillo, posicion, codigo, vto) { return [nave, pasillo, posicion].map(function(x) { return String(x || "").trim().toUpperCase(); }).concat([String(codigo || "").trim(), feRotuloVto_(vto)]).join("|"); }
function feRotuloAviso_(texto) {
  const e = document.getElementById("feEstado"); if (!e || !texto) return;
  const d = document.createElement("div"); d.className = "mt-1 small"; d.textContent = texto; e.appendChild(d);
}
async function feQuitarRotulosImpresos_(solicitud) {
  try {
    if (!solicitud || solicitud.modo !== "LAYOUT") return;
    const items = (solicitud.items || []).filter(function(i) { return i && i.codigo && i.posicion; });
    const ctx = feRotuloCtx_(); if (!items.length || !ctx) return;
    const porDep = {};
    items.forEach(function(i) { const d = feRotuloDep_(i.deposito || solicitud.deposito); if (d) (porDep[d] = porDep[d] || []).push(i); });
    let total = 0; const impresas = new Set();
    for (const dep of Object.keys(porDep)) {
      const lineas = porDep[dep].map(function(i) { return { codigo: i.codigo, nave: i.nave, pasillo: i.pasillo, posicion: i.posicion, vencimiento: i.vencimiento }; });
      const r = await feRotuloRun_({ ctx: ctx, deposito: dep, rotulo: "", lineas: lineas });
      if (!r || r.status !== "OK") { feRotuloAviso_("⚠️ No se pudieron quitar las marcas de rótulo: " + ((r && r.message) || "sin respuesta")); continue; }
      total += Number(r.cambiadas) || 0;
      const claves = new Set(lineas.map(function(l) { return feRotuloClave_(l.nave, l.pasillo, l.posicion, l.codigo, l.vencimiento); }));
      claves.forEach(function(k) { impresas.add(dep + "#" + k); });
      if (typeof t24RotuloQuitarLocal_ === "function") await t24RotuloQuitarLocal_(dep, function(nv, pa, po, a) { return claves.has(feRotuloClave_(nv, pa, po, a.codigo, a.vencimientoClave || a.vencimiento)); });
    }
    const esImpresa = function(i) { return impresas.has(feRotuloDep_(i.deposito || solicitud.deposito) + "#" + feRotuloClave_(i.nave, i.pasillo, i.posicion, i.codigo, i.vencimiento)); };
    if (feGetValue_("feModo") === "PENDIENTES") {
      FE_LAYOUT_ITEMS = (FE_LAYOUT_ITEMS || []).filter(function(i) { return !esImpresa(i); });
      renderLayoutFrentesEstiba(FE_LAYOUT_ITEMS);
    } else {
      (FE_LAYOUT_ITEMS || []).forEach(function(i, idx) {
        if (!esImpresa(i) || String(i.rotulo || "").toUpperCase() !== "SI") return;
        i.rotulo = "";
        const chk = document.querySelector('.fe-layout-check[value="' + idx + '"]'), tr = chk && chk.closest("tr");
        if (tr && tr.lastElementChild) tr.lastElementChild.innerHTML = '<span class="text-muted">—</span>';
      });
    }
    if (total) feRotuloAviso_("🏷️ Se quitó la marca de falta de rótulo en " + total + (total === 1 ? " línea." : " líneas."));
  } catch (e) { feRotuloAviso_("⚠️ No se pudieron quitar las marcas de rótulo: " + (e && e.message ? e.message : e)); }
}
async function feQuitarTodasMarcasRotulo_() {
  const dep = feRotuloDep_(frentesObtenerDeposito_());
  if (!dep) { feSetEstado_("warning", "Elegí un depósito (Campana o Escobar 2) arriba."); return; }
  const ctx = feRotuloCtx_();
  if (!ctx || (typeof estaOperativoOnline === "function" && !estaOperativoOnline())) { feSetEstado_("danger", "Necesitás conexión para quitar las marcas."); return; }
  const txt = "Se van a quitar TODAS las marcas de \"falta rótulo\" del layout de " + dep + ".\n\nDespués marcás solo las que siguen faltando.";
  const ok = typeof t24Confirmar === "function" ? await t24Confirmar(txt, { titulo: "¿Quitar todas las marcas?", si: "Sí, quitar todas", no: "Cancelar", peligro: true }) : confirm(txt);
  if (!ok) return;
  feSetEstado_("warning", "Quitando marcas de rótulo de " + dep + "...");
  try {
    const r = await feRotuloRun_({ ctx: ctx, deposito: dep, todos: true });
    if (!r || r.status !== "OK") { feSetEstado_("danger", (r && r.message) || "No se pudieron quitar las marcas."); return; }
    if (typeof t24RotuloQuitarLocal_ === "function") await t24RotuloQuitarLocal_(dep);
    if (feGetValue_("feModo") === "PENDIENTES") { FE_LAYOUT_ITEMS = []; renderLayoutFrentesEstiba(FE_LAYOUT_ITEMS); }
    else { (FE_LAYOUT_ITEMS || []).forEach(function(i) { if (String(i.rotulo || "").toUpperCase() === "SI") i.rotulo = ""; }); renderLayoutFrentesEstiba(FE_LAYOUT_ITEMS); }
    feSetEstado_("success", "✅ Se quitaron " + (Number(r.cambiadas) || 0) + " marcas de falta de rótulo en " + dep + ".");
  } catch (e) { feSetEstado_("danger", "Error: " + (e && e.message ? e.message : e)); }
}

