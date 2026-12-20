


(function () {
  try {
    var rotComprimirOriginal_ = rotComprimirImagenCliente_;
    rotComprimirImagenCliente_ = function (archivo) {
      return Promise.race([
        Promise.resolve().then(function () { return rotComprimirOriginal_(archivo); }).catch(function () { return archivo; }),
        new Promise(function (r) { setTimeout(function () { r(archivo); }, 20000); })
      ]);
    };
  } catch (e) {}
  function pintar(inp) {
    if (!inp) return;
    var el = document.getElementById(inp.id + "Elegidas");
    if (!el) { el = document.createElement("div"); el.id = inp.id + "Elegidas"; el.className = "small fw-bold mt-1"; el.style.color = "#146c43"; inp.insertAdjacentElement("afterend", el); }
    var n = inp.files ? inp.files.length : 0;
    el.textContent = n ? ("📎 " + n + (n === 1 ? " archivo listo" : " archivos listos") + " para enviar") : "";
  }
  function esFotos(t) { return t && (t.id === "rotOpFotos" || t.id === "rotIpFotos"); }
  document.addEventListener("change", function (e) { if (esFotos(e.target)) pintar(e.target); }, true);
  document.addEventListener("reset", function () { setTimeout(function () { pintar(document.getElementById("rotOpFotos")); pintar(document.getElementById("rotIpFotos")); }, 0); }, true);
})();

