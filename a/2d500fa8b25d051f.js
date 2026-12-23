
(function () {
  var GH = "https://oscaralejandrojuarezleal-beep.github.io/stock-t24-apk/formulario.html";
  var AS = "https://script.google.com/macros/s/AKfycbwqzbbx6GfSuEy-WbwyNfVb--T3Gnru87hpetct_S53qsCtn7QcMngn4mNoip8e4nS-/exec";
  var LINKS = [
    { g: "Roturas" },
    { t: "📦 Rotura en descarga de contenedores · CAMPANA", q: "form=contenedor&dep=CAMPANA" },
    { t: "📦 Rotura en descarga de contenedores · ESCOBAR 2", q: "form=contenedor&dep=ESCOBAR%202" },
    { t: "⚠️ Roturas · CAMPANA (Andrés)", q: "form=roturas&dep=CAMPANA" },
    { t: "⚠️ Roturas · ESCOBAR 2 (Marcelo)", q: "form=roturas&dep=ESCOBAR%202" },
    { g: "Retiros y novedades" },
    { t: "🚚 Solicitud de retiros (remitos manuales)", q: "form=retiros" },
    { t: "📝 Novedades · CAMPANA", q: "form=novedad&dep=CAMPANA" },
    { t: "📝 Novedades · ESCOBAR 2", q: "form=novedad&dep=ESCOBAR%202" }
  ];
  // Control operativo: un link por control y por depósito (los mismos que muestra el menú Control).
  var CONTROLES = [
    ["AUTOELEVADORES", "🚜 Check list autoelevadores"], ["LIMPIEZA_DEPOSITO", "🧹 Limpieza depósito"],
    ["LIMPIEZA_OFICINA", "🧽 Limpieza oficina / baños"], ["NOVEDADES", "📝 Novedades (control)"],
    ["TEMPERATURA", "🌡️ Temperatura"], ["PLAGAS", "🐀 Control de plagas"],
    ["EXTINTORES", "🧯 Matafuegos / Extintores"], ["PRE_INVENTARIO", "📋 OWD · Control de inventario"]
  ];
  ["CAMPANA", "ESCOBAR 2"].forEach(function (dep) {
    LINKS.push({ g: "Control operativo · " + dep });
    CONTROLES.forEach(function (c) {
      LINKS.push({ t: c[1] + " · " + dep, q: "form=control&tipo=" + c[0] + "&dep=" + encodeURIComponent(dep) });
    });
  });
  function esc(v) { return String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
  function boton(url, txt, clase) {
    return "<a class='btn btn-sm fw-bold " + clase + "' href='" + esc(url) + "' target='_blank' rel='noopener'>" + txt + "</a>" +
      "<button type='button' class='btn btn-sm btn-outline-secondary' data-url='" + esc(url) + "' title='Copiar link'>📋</button>";
  }
  var cont = document.getElementById("cfgLinksPublicos");
  if (!cont) return;
  cont.innerHTML = LINKS.map(function (l) {
    if (l.g) return "<div class='fw-bold small text-uppercase text-muted mt-2' style='letter-spacing:.06em'>" + esc(l.g) + "</div>";
    var gh = GH + "?" + l.q, as = AS + "?" + l.q;
    return "<div class='border rounded p-2 d-flex flex-wrap align-items-center gap-2'>" +
      "<div class='fw-bold small flex-grow-1' style='min-width:220px'>" + esc(l.t) + "</div>" +
      "<div class='d-flex flex-wrap gap-1'>" +
      boton(gh, "GitHub", "btn-success") + boton(as, "Apps Script", "btn-outline-success") +
      "</div></div>";
  }).join("");
  cont.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-url]");
    if (!b) return;
    var url = b.getAttribute("data-url"), aviso = document.getElementById("cfgLinksAviso");
    function ok() { if (aviso) { aviso.textContent = "Link copiado ✔"; setTimeout(function () { aviso.textContent = ""; }, 2200); } }
    function viejo() {
      var t = document.createElement("textarea"); t.value = url; t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select(); try { document.execCommand("copy"); ok(); } catch (x) { window.prompt("Copiá el link:", url); } t.remove();
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(ok, viejo); else viejo();
  });
})();

