
// reporte-frescura-csv-fefo — Reporte Frescura › botón "CSV FEFO".
// Descarga el CSV con el mismo formato que FEFO, armado con el stock actual del layout
// (sin insumos, box, pallets ni POP). El servidor arma el texto (frescuraCsvFefoApp) y acá se descarga.
(function () {
  function depositoActivo_() {
    try {
      if (typeof fefoDepositoActivoIndex_ === "function") return fefoDepositoActivoIndex_();
      if (typeof window.obtenerDepositoActivo === "function") return window.obtenerDepositoActivo();
    } catch (e) {}
    const lbl = document.getElementById("repFresDepositoActivo");
    return lbl ? String(lbl.innerText || "").trim() : "";
  }

  function estado_(texto) {
    let el = document.getElementById("repFresCsvFefoEstado");
    const acciones = document.getElementById("accionesReporteFrescuraAdmin");
    if (!el && acciones && acciones.parentElement) {
      el = document.createElement("div");
      el.id = "repFresCsvFefoEstado";
      el.className = "small text-muted w-100 text-end";
      acciones.parentElement.appendChild(el);
    }
    if (el) el.innerText = texto || "";
  }

  function descargar_(contenido, nombre) {
    const blob = new Blob([contenido], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = nombre;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  window.repFresDescargarCsvFefo_ = function () {
    const btn = document.getElementById("btnRepFresCsvFefo");
    if (btn && btn.disabled) return;
    const deposito = depositoActivo_();
    if (!deposito || String(deposito).toUpperCase() === "TODOS") {
      alert("Elegí CAMPANA o ESCOBAR 2 para descargar el CSV FEFO.");
      return;
    }
    if (btn) { btn.disabled = true; btn.innerText = "⏳ Generando CSV..."; }
    estado_("");
    const fin = function () { if (btn) { btn.disabled = false; btn.innerText = "⬇️ CSV FEFO"; } };
    google.script.run
      .withSuccessHandler(function (res) {
        fin();
        if (!res || res.status !== "OK") { alert(res && res.message ? res.message : "No se pudo generar el CSV FEFO."); return; }
        descargar_(res.csv, res.nombreArchivo || "FRESCURA_FEFO.csv");
        estado_("✅ " + (res.message || "CSV descargado."));
      })
      .withFailureHandler(function (err) { fin(); alert("Error generando el CSV FEFO: " + (err && err.message ? err.message : err)); })
      .frescuraCsvFefoApp({ deposito: deposito });
  };

  function agregarBoton_() {
    if (document.getElementById("btnRepFresCsvFefo")) return;
    const acciones = document.getElementById("accionesReporteFrescuraAdmin");
    if (!acciones || acciones.classList.contains("d-none")) return;
    const btn = document.createElement("button");
    btn.id = "btnRepFresCsvFefo";
    btn.type = "button";
    btn.className = "btn btn-outline-success btn-sm fw-bold";
    btn.title = "Descarga el CSV con el formato de FEFO usando el stock actual del layout (sin insumos, box, pallets ni POP).";
    btn.innerText = "⬇️ CSV FEFO";
    btn.addEventListener("click", window.repFresDescargarCsvFefo_);
    acciones.insertBefore(btn, acciones.firstChild);
  }

  // 13/11/2026: al entrar, configurarReporteFrescuraSegunPerfil() rearma la fila de botones y dejaba solo
  // "Descargar Excel" (borraba este botón). Ahora se vuelve a agregar cada vez que se rearma la fila.
  if (typeof window.configurarReporteFrescuraSegunPerfil === "function" && !window.configurarReporteFrescuraSegunPerfil.__csvFefo) {
    const original = window.configurarReporteFrescuraSegunPerfil;
    const envuelta = function () {
      const r = original.apply(this, arguments);
      try { agregarBoton_(); } catch (e) {}
      return r;
    };
    envuelta.__csvFefo = true;
    window.configurarReporteFrescuraSegunPerfil = envuelta;
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", agregarBoton_);
  else agregarBoton_();
})();

