
// 08/12/2026: "Guardar todos" en Posiciones también sin cambios. Si al entrar las estibas ya tienen cantidades
// nuevas (cargadas en otro lado), se puede guardar lo que se ve para que el inventario tome esa cantidad,
// sin pasar por "Actualizar base/stock". Las posiciones en 0 no se tocan (no se vacía nada).
(function () {
  if (window.__invPosGuardarSinCambios || typeof invGuardarCambiosPosicionesModal_ !== "function") return;
  window.__invPosGuardarSinCambios = true;
  var orig = invGuardarCambiosPosicionesModal_;
  function num(v) { return typeof invNumPos_ === "function" ? invNumPos_(v) : (Number(String(v || "").replace(",", ".")) || 0); }
  window.invGuardarCambiosPosicionesModal_ = async function () {
    var modal = document.getElementById("modalInvPosiciones");
    var hayCambios = modal && modal.querySelector('tr[data-inv-pos-editable="1"][data-modificada="1"]');
    if (hayCambios) return orig.apply(this, arguments);
    var filas = Array.from(modal ? modal.querySelectorAll('tr[data-inv-pos-editable="1"]') : []).filter(function (tr) {
      if (tr.getAttribute("data-nuevo") === "1") return false;
      var p = tr.querySelector(".inv-pos-pallets"), b = tr.querySelector(".inv-pos-bultos");
      return num(p ? p.value : 0) > 0 || num(b ? b.value : 0) > 0;
    });
    if (!filas.length) { alert("No hay posiciones con cantidad para guardar."); return; }
    if (!(await t24Confirmar("No cambiaste cantidades.\n\n¿Guardar igual las " + filas.length + " posición(es) con lo que se ve ahora?\nEl inventario toma esta cantidad. No toca base ni stock."))) return;
    filas.forEach(function (tr) { tr.setAttribute("data-modificada", "1"); });
    var confirmarOrig = window.t24Confirmar;
    window.t24Confirmar = function () { return Promise.resolve(true); };
    try { return await orig.apply(this, arguments); }
    finally { window.t24Confirmar = confirmarOrig; }
  };
})();

