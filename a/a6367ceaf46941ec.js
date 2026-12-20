
document.addEventListener("DOMContentLoaded",function(){const modalEl=document.getElementById("modalFormPosicion"),modalMoverEl=document.getElementById("modalMoverEstiba");if(modalEl&&modalEl.parentElement!==document.body)document.body.appendChild(modalEl);if(modalMoverEl&&modalMoverEl.parentElement!==document.body)document.body.appendChild(modalMoverEl);modalInstancia=modalEl?bootstrap.Modal.getOrCreateInstance(modalEl):null;if(modalEl){modalEl.addEventListener("hidden.bs.modal",function(){cerrarCalculadoraFrescura_();cerrarBuscadorDescripcionMaestro_(true);if(typeof t24GlobalForzar_==="function")setTimeout(t24GlobalForzar_,150);});}if(modalMoverEl){modalMoverEl.addEventListener("hidden.bs.modal",function(){if(typeof t24GlobalForzar_==="function")setTimeout(t24GlobalForzar_,150);});}document.addEventListener("click",function(evento){const zonaGlobal=document.getElementById("zonaBuscadorGlobalFrescura");const zonaMaestro=document.getElementById("zonaBusquedaMaestroFrescura");if(zonaGlobal&&!zonaGlobal.contains(evento.target)){ocultarSugerenciasBuscadorGlobal_();}if(zonaMaestro&&!zonaMaestro.contains(evento.target)){ocultarSugerenciasMaestroFormulario_();}});});

document.addEventListener("DOMContentLoaded", function() {
  aplicarModoInputsCalculadoraFrescura_();
});

window.addEventListener("resize", function() {
  aplicarModoInputsCalculadoraFrescura_();
});

document.addEventListener("keydown", function(e) {
  const calc = document.getElementById("calcFrescuraFlotante");

  if (!calc || calc.style.display !== "block") return;

  const k = e.key;

  if (/^[0-9]$/.test(k)) {
    e.preventDefault();
    calcFrescuraAccion_(k);
    return;
  }

  if (["+", "-", "*", "/", "(", ")", ".", ","].indexOf(k) >= 0) {
    e.preventDefault();
    calcFrescuraAccion_(k === "." ? "," : k);
    return;
  }

  if (k === "Enter") {
    e.preventDefault();
    calcFrescuraAccion_("ENTER");
    return;
  }

  if (k === "Backspace") {
    e.preventDefault();
    calcFrescuraAccion_("BACK");
    return;
  }

  if (k === "Escape") {
    e.preventDefault();
    cerrarCalculadoraFrescura_();
  }
});

if (
  document.readyState ===
    "loading"
) {
  document.addEventListener(
    "DOMContentLoaded",
    layoutIniciarMonitorColaborativo_
  );

} else {
  layoutIniciarMonitorColaborativo_();
}

