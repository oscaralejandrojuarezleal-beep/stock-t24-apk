
// ---------------------------------------------------------------- Layout: agrupado por posición + marca "falta rótulo" al costado
// - Posición con más de una línea: una fila con el total de pallets físicos (cada línea cuenta sus pallets
//   enteros + 1 si tiene bultos sueltos: 1 pallet y 50 bultos = 2). Se despliega para ver y editar cada línea.
// - Cuadradito 🏷️ al costado: marca/quita "falta rótulo". En el agrupado marca/quita todas; abierto, de a una.
// - Se guarda al instante en el equipo y en el servidor (solo cambia la marca, no toca cantidades).
var T24_POS_ABIERTAS_ = window.T24_POS_ABIERTAS_ || {};
function t24PalletsFisicos_(a) {
  a = a || {};
  const p = Number(String(a.cantPallets == null ? "" : a.cantPallets).replace(",", ".")) || 0;
  const b = Number(String(a.bultos == null ? "" : a.bultos).replace(",", ".")) || 0;
  let n = Math.ceil(Math.max(0, p)) + (b > 0 ? 1 : 0);
  if (!n && (Number(a.totalBultos) || 0) > 0) n = 1;
  return n;
}
function t24RotuloEditable_(a) { const r = String(a && a.rotulo || "").trim().toUpperCase(); return r === "" || r === "SI"; }
function t24RotuloEsc_(v) { return String(v == null ? "" : v).replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;"); }
function t24RotuloChkHtml_(nave, pasillo, posicion, art, idx) {
  const r = String(art && art.rotulo || "").trim().toUpperCase(), editable = t24RotuloEditable_(art);
  return '<label class="d-flex flex-column align-items-center justify-content-center rounded border m-0 px-1" style="min-width:34px;cursor:pointer;background:' + (r === "SI" ? "#fff3cd" : "#fff") + ';border-color:#f0c36d!important;" title="' + (editable ? "Falta rótulo" : "Marca: " + t24RotuloEsc_(r)) + '">' +
    '<input type="checkbox" style="width:18px;height:18px;margin:0;"' + (r === "SI" ? " checked" : "") + (editable ? "" : " disabled") +
    ' onclick="event.stopPropagation()" onchange="t24RotuloLinea_(\'' + t24RotuloEsc_(nave) + '\',\'' + t24RotuloEsc_(pasillo) + '\',\'' + t24RotuloEsc_(posicion) + '\',' + idx + ',this.checked,this)">' +
    '<span style="font-size:.65rem;line-height:1.1;">🏷️</span></label>';
}
function t24PosGrupoHtml_(nave, pasillo, posicion, arts, clave, abierto) {
  const total = arts.reduce(function(s, a) { return s + t24PalletsFisicos_(a); }, 0);
  const editables = arts.filter(t24RotuloEditable_), marcadas = editables.filter(function(a) { return String(a.rotulo || "").trim().toUpperCase() === "SI"; }).length;
  const codigos = new Set(arts.map(function(a) { return String(a.codigo); })).size;
  const todas = editables.length > 0 && marcadas === editables.length, parcial = marcadas > 0 && !todas;
  const chk = '<label class="d-flex flex-column align-items-center justify-content-center rounded border m-0 px-1" style="min-width:34px;cursor:pointer;background:' + (marcadas ? "#fff3cd" : "#fff") + ';border-color:#f0c36d!important;" title="Falta rótulo: marca o quita todas las líneas de la posición">' +
    '<input type="checkbox" style="width:18px;height:18px;margin:0;"' + (todas ? " checked" : "") + (parcial ? ' data-indet="1"' : "") + (editables.length ? "" : " disabled") +
    ' onclick="event.stopPropagation()" onchange="t24RotuloGrupo_(\'' + t24RotuloEsc_(nave) + '\',\'' + t24RotuloEsc_(pasillo) + '\',\'' + t24RotuloEsc_(posicion) + '\',this.checked,this)">' +
    '<span style="font-size:.65rem;line-height:1.1;">🏷️</span></label>';
  return '<div class="d-flex align-items-stretch gap-1 mb-1">' + chk +
    '<div class="p-2 border rounded flex-grow-1 d-flex justify-content-between align-items-center" style="cursor:pointer;background:#f1f5f9;min-width:0;" onclick="t24PosToggle_(\'' + clave + '\',this)">' +
    '<span class="small fw-bold text-dark">🧮 ' + arts.length + ' líneas · ' + codigos + (codigos === 1 ? ' código' : ' códigos') + (marcadas ? ' · <span class="text-warning-emphasis">🏷️ ' + marcadas + '</span>' : '') + '</span>' +
    '<span class="font-monospace fw-bold text-dark">' + total + ' pallets <span data-flecha>' + (abierto ? "▴" : "▾") + '</span></span></div></div>';
}
function t24PosToggle_(clave, el) {
  T24_POS_ABIERTAS_[clave] = !T24_POS_ABIERTAS_[clave];
  const det = document.querySelector('.t24-pos-detalle[data-pos-clave="' + clave + '"]');
  if (det) det.style.display = T24_POS_ABIERTAS_[clave] ? "" : "none";
  const f = el && el.querySelector("[data-flecha]");
  if (f) f.textContent = T24_POS_ABIERTAS_[clave] ? "▴" : "▾";
}
function t24RotuloArts_(nave, pasillo, posicion) {
  const l = (((typeof dbLayout !== "undefined" && dbLayout) || {})[nave] || {})[pasillo];
  const arts = l && Array.isArray(l[posicion]) ? l[posicion] : [];
  return arts.filter(function(a) { return a && a.codigo && String(a.codigo).trim() !== "" && String(a.codigo).trim() !== "null"; });
}
function t24RotuloLinea_(nave, pasillo, posicion, idx, marcar, el) {
  const a = t24RotuloArts_(nave, pasillo, posicion)[idx];
  if (!a) { mostrarPosiciones(nave, pasillo); return; }
  t24RotuloAplicar_(nave, pasillo, posicion, [a], marcar, el);
}
function t24RotuloGrupo_(nave, pasillo, posicion, marcar, el) {
  t24RotuloAplicar_(nave, pasillo, posicion, t24RotuloArts_(nave, pasillo, posicion).filter(t24RotuloEditable_), marcar, el);
}
function t24RotuloRepintar_(nave, pasillo) { const y = window.scrollY; try { mostrarPosiciones(nave, pasillo); } catch (e) {} window.scrollTo(0, y); }
async function t24RotuloAplicar_(nave, pasillo, posicion, arts, marcar, el) {
  const dep = typeof depositoFrescuraActivo === "function" ? depositoFrescuraActivo() : "";
  const cambiar = arts.filter(function(a) { return t24RotuloEditable_(a) && (String(a.rotulo || "").trim().toUpperCase() === "SI") !== marcar; });
  if (!cambiar.length) { t24RotuloRepintar_(nave, pasillo); return; }
  const ctx = typeof t24ContextoSesionDispositivo_ === "function" ? t24ContextoSesionDispositivo_() : null;
  if ((typeof estaOperativoOnline === "function" && !estaOperativoOnline()) || typeof google === "undefined" || !google.script || !google.script.run || !ctx) {
    if (el) el.checked = !marcar;
    alert("Para marcar o quitar la falta de rótulo necesitás conexión.");
    return;
  }
  const antes = cambiar.map(function(a) { return a.rotulo; });
  cambiar.forEach(function(a) { a.rotulo = marcar ? "SI" : ""; });
  t24RotuloRepintar_(nave, pasillo);
  if (typeof layoutProgramarPersistenciaLocal_ === "function") layoutProgramarPersistenciaLocal_(dep, dbLayout);
  const lineas = cambiar.map(function(a) { return { idLineaLayout: a.idLineaLayout || "", codigo: a.codigo, nave: nave, pasillo: pasillo, posicion: posicion, vencimiento: a.vencimientoClave || a.vencimiento || "" }; });
  const volver = function(msg) {
    cambiar.forEach(function(a, i) { a.rotulo = antes[i]; });
    if (typeof layoutProgramarPersistenciaLocal_ === "function") layoutProgramarPersistenciaLocal_(dep, dbLayout);
    t24RotuloRepintar_(nave, pasillo);
    alert("❌ No se guardó la marca de rótulo: " + msg);
  };
  try {
    const r = await new Promise(function(ok, mal) { google.script.run.withSuccessHandler(ok).withFailureHandler(mal).layoutRotuloMarcarApp({ ctx: ctx, deposito: dep, rotulo: marcar ? "SI" : "", lineas: lineas }); });
    if (!r || r.status !== "OK") return volver((r && r.message) || "sin respuesta del servidor.");
    if (!r.cambiadas && r.noEncontradas) return volver("esa línea todavía se está sincronizando. Probá de nuevo en unos segundos.");
  } catch (e) { volver(e && e.message ? e.message : String(e)); }
}
// Quita la marca "falta rótulo" en el layout guardado en el equipo (lo usa Frentes de estiba).
// coincide(nave, pasillo, posicion, art) decide qué líneas; sin función = todas.
async function t24RotuloQuitarLocal_(dep, coincide) {
  let n = 0;
  const aplicar = function(lay) {
    Object.keys(lay || {}).forEach(function(nv) { if (nv === "_orden") return; const ps = lay[nv] || {};
      Object.keys(ps).forEach(function(pa) { if (pa === "_orden") return; const pos = ps[pa] || {};
        Object.keys(pos).forEach(function(po) { if (po === "_orden" || !Array.isArray(pos[po])) return;
          pos[po].forEach(function(a) { if (a && String(a.rotulo || "").trim().toUpperCase() === "SI" && (!coincide || coincide(nv, pa, po, a))) { a.rotulo = ""; n++; } });
        });
      });
    });
  };
  const usaDb = typeof dbLayout !== "undefined" && dbLayout && typeof depositoFrescuraActivo === "function" && depositoFrescuraActivo() === dep;
  try {
    if (usaDb) { aplicar(dbLayout); if (typeof guardarLayoutLocalDeposito === "function") await guardarLayoutLocalDeposito(dbLayout, dep); }
    else if (typeof leerLayoutLocalDeposito === "function") { const l = await leerLayoutLocalDeposito(dep); if (l) { aplicar(l); if (typeof guardarLayoutLocalDeposito === "function") await guardarLayoutLocalDeposito(l, dep); } }
  } catch (e) { console.warn("Rótulos: no se pudo actualizar el layout local.", e); }
  return n;
}
function t24RotuloVtoIso_(v) {
  v = String(v || "").trim(); let m = v.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return m[1] + "-" + m[2] + "-" + m[3];
  m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/); if (m) { const y = m[3].length === 2 ? "20" + m[3] : m[3]; return y + "-" + ("0" + m[2]).slice(-2) + "-" + ("0" + m[1]).slice(-2); }
  return v;
}

