
var RBC_ITEMS = [], RBC_PENDIENTE = null;
function rbcCtx_() { return typeof t24ContextoSesionDispositivo_ === "function" ? t24ContextoSesionDispositivo_() : null; }
function rbcEsc_(v) { return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
function rbcMsg_(txt, tipo) {
  var el = document.getElementById("rbcEstado");
  if (el) { el.className = "alert alert-" + (tipo || "info") + " small py-2 mb-0"; el.innerHTML = txt; }
}
function rbcCargar(msgOk) {
  rbcMsg_("Cargando lista…", "info");
  google.script.run
    .withSuccessHandler(function (r) {
      if (!r || r.status !== "OK") { rbcMsg_(rbcEsc_(r && r.message || "No se pudo cargar la lista."), "danger"); return; }
      RBC_ITEMS = r.items || [];
      rbcPintar_();
      var sin = RBC_ITEMS.filter(function (x) { return !x.codigo; }).length;
      if (msgOk) { rbcMsg_("✔ " + rbcEsc_(msgOk), "success"); return; }
      rbcMsg_(RBC_ITEMS.length + " productos" + (sin ? " · " + sin + " sin código" : "") + ". Agregá los nuevos arriba, con o sin código.", "light border");
    })
    .withFailureHandler(function (e) { rbcMsg_("Error: " + rbcEsc_(e && e.message || e), "danger"); })
    .rcoListaAdminApp(rbcCtx_());
}
function rbcFila_(it, nueva) {
  var id = nueva ? "" : it.id;
  return "<div class='rbc-fila" + (nueva ? " nueva" : "") + (!nueva && !it.activo ? " inactiva" : "") + "' data-id='" + rbcEsc_(id) + "'>" +
    "<input class='form-control form-control-sm rbc-desc text-uppercase' maxlength='120' placeholder='" + (nueva ? "Red Bull nuevo: ej. RB SANDIA 250" : "Descripción") + "' value='" + rbcEsc_(nueva ? "" : it.descripcion) + "'>" +
    "<input class='form-control form-control-sm rbc-cod' inputmode='numeric' placeholder='Sin código' value='" + rbcEsc_(nueva ? "" : it.codigo) + "'" + (!nueva && it.codigo ? " readonly title='El código no se cambia: si está mal, desactivá este y cargá otro.'" : "") + ">" +
    "<input class='form-control form-control-sm rbc-bxp' inputmode='numeric' placeholder='Bultos/pallet' value='" + rbcEsc_(nueva || !it.bxp ? "" : it.bxp) + "'>" +
    "<div class='form-check form-switch m-0'><input class='form-check-input rbc-act' type='checkbox'" + (nueva || it.activo ? " checked" : "") + "><label class='form-check-label small'>Activo</label></div>" +
    "<button type='button' class='btn btn-sm fw-bold " + (nueva ? "btn-danger" : "btn-success") + "' onclick='rbcGuardar(this)'>" + (nueva ? "+ Agregar" : "💾 Guardar") + "</button>" +
    (!nueva && !it.codigo ? "<div class='rbc-aviso'>Sin código" + (it.sinCodigo ? " · " + it.sinCodigo + " rotura" + (it.sinCodigo === 1 ? "" : "s") + " esperando el código" : "") + "</div>" : "") +
    "</div>";
}
function rbcPintar_() {
  var cont = document.getElementById("rbcLista");
  if (!cont) return;
  var orden = RBC_ITEMS.slice().sort(function (a, b) { return (b.activo - a.activo) || String(a.descripcion).localeCompare(String(b.descripcion)); });
  cont.innerHTML = rbcFila_(null, true) +
    "<div class='rbc-cab'><span>Descripción</span><span>Código</span><span>Bultos/pallet</span><span></span><span></span></div>" +
    orden.map(function (it) { return rbcFila_(it, false); }).join("");
  cont.querySelectorAll(".rbc-cod,.rbc-bxp").forEach(function (i) { i.addEventListener("input", function () { this.value = this.value.replace(/\D+/g, ""); }); });
}
function rbcGuardar(btn, unificar) {
  var f = btn.closest(".rbc-fila");
  var item = {
    id: f.getAttribute("data-id") || "",
    descripcion: f.querySelector(".rbc-desc").value.trim(),
    codigo: f.querySelector(".rbc-cod").value.trim(),
    bxp: f.querySelector(".rbc-bxp").value.trim(),
    activo: f.querySelector(".rbc-act").checked
  };
  if (item.descripcion.length < 3) { rbcMsg_("Escribí la descripción.", "warning"); return; }
  btn.disabled = true;
  rbcMsg_("Guardando…", "info");
  google.script.run
    .withSuccessHandler(function (r) {
      btn.disabled = false;
      if (r && r.status === "CONFIRMAR") {
        RBC_PENDIENTE = btn;
        rbcMsg_(rbcEsc_(r.message) + "<div class='mt-2 d-flex gap-2'><button type='button' class='btn btn-sm btn-warning fw-bold' onclick='rbcGuardar(RBC_PENDIENTE,true)'>Sí, es el mismo: unificar</button><button type='button' class='btn btn-sm btn-outline-secondary' onclick='rbcCargar()'>Cancelar</button></div>", "warning");
        return;
      }
      if (!r || r.status !== "OK") { rbcMsg_(rbcEsc_(r && r.message || "No se pudo guardar."), "danger"); return; }
      rbcCargar(r.message);
    })
    .withFailureHandler(function (e) { btn.disabled = false; rbcMsg_("Error: " + rbcEsc_(e && e.message || e), "danger"); })
    .rcoListaGuardarApp({ ctx: rbcCtx_(), item: item, unificar: !!unificar });
}

