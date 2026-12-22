
// 09/12/2026: CAMPANITA DE RETIROS. Antes, tocarla te llevaba al menú Retiros (perdías lo que estabas haciendo) y el
// número salía de lo "visto" guardado sólo en ese navegador: en uno nuevo o en el link de GitHub contaba solicitudes
// viejas o ya cargadas. Ahora:
//  · la campanita abre un cuadro con las solicitudes nuevas; cada una se puede dar por vista (✕) o abrir;
//    "Marcar todas como vistas" las limpia; al menú sólo vas si tocás "Abrir" o "Ir a Retiros";
//  · no cuenta las solicitudes que ya están cargadas o anuladas;
//  · lo visto queda en el servidor por usuario: es igual en todos los navegadores, la PC y la tablet.
(function () {
  if (window.__retCampanaV2) return; window.__retCampanaV2 = true;
  var sincronizado = {};
  function claveDesc(dep) { return "T24_RETIROS_DESCARTADOS_V1|" + retirosUsuario_() + "|" + dep; }
  function descartados(dep) { var a = retirosLeerLS_(claveDesc(dep)); return Array.isArray(a) ? a : []; }
  function run(fn, req) { return new Promise(function (ok, mal) { try { google.script.run.withSuccessHandler(ok).withFailureHandler(mal)[fn](req); } catch (e) { mal(e); } }); }
  function estadoDe(dep, id) {
    var listas = [];
    if (RET_ESTADO_.datos && RET_ESTADO_.datos.deposito === dep) listas.push(RET_ESTADO_.datos.solicitudes || []);
    var cc = retirosLeerLS_(retirosClaveLista_(dep)); if (cc && cc.datos && Array.isArray(cc.datos.solicitudes)) listas.push(cc.datos.solicitudes);
    for (var i = 0; i < listas.length; i++) { var s = listas[i].find(function (x) { return x && x.id === id; }); if (s) return String(s.estado || ""); }
    return "";
  }
  function nuevas(dep) {
    var visto = retirosVisto_(dep), desc = {}; descartados(dep).forEach(function (i) { desc[i] = true; });
    return (RET_ESTADO_.recientes[dep] || []).filter(function (x) {
      if (!x || Number(x.ts) <= visto || desc[x.id]) return false;
      var e = estadoDe(dep, x.id); return !e || e === "PENDIENTE";
    });
  }
  function subir(dep, datos) {
    var u = retirosUsuario_(); if (!u || !dep) return Promise.resolve(null);
    return run("retirosVistoApp", Object.assign({ deposito: dep, usuario: u }, datos || {})).then(function (r) {
      if (!r || r.status !== "OK") return null;
      if (Number(r.ts) > retirosVisto_(dep)) retirosGuardarLS_(retirosClaveVisto_(dep), Number(r.ts));
      var junt = {}; descartados(dep).concat(r.ids || []).forEach(function (i) { junt[i] = true; });
      retirosGuardarLS_(claveDesc(dep), Object.keys(junt).slice(-100));
      retirosActualizarCampana_(); return r;
    }).catch(function () { return null; });
  }
  function sincronizarUnaVez(dep) { if (!dep || sincronizado[dep] || !window.usuarioActivo) return; sincronizado[dep] = true; subir(dep, { ts: retirosVisto_(dep), ids: descartados(dep) }); }
  window.retirosActualizarCampana_ = function () {
    var btn = document.getElementById("btnRetirosCampana"); if (!btn) return;
    var puede = retirosPuedeVer_(), dep = retirosDepActivo_();
    btn.classList.toggle("d-none", !puede || !dep); if (!puede || !dep) return;
    sincronizarUnaVez(dep);
    var n = nuevas(dep).length, cnt = btn.querySelector(".ret-campana-n");
    if (cnt) { cnt.textContent = n > 9 ? "9+" : String(n); cnt.classList.toggle("d-none", n === 0); }
    btn.title = n ? n + " solicitud(es) de retiro nueva(s)" : "Retiros manuales";
  };
  var marcarOrig = window.retirosMarcarVisto_;
  if (typeof marcarOrig === "function") window.retirosMarcarVisto_ = function (dep) { var r = marcarOrig.apply(this, arguments); subir(dep, { ts: retirosVisto_(dep) }); return r; };
  function modal() {
    var m = document.getElementById("retCampanaModal"); if (m) return m;
    m = document.createElement("div"); m.id = "retCampanaModal"; m.className = "modal fade"; m.tabIndex = -1;
    m.innerHTML = "<div class='modal-dialog modal-dialog-centered modal-dialog-scrollable'><div class='modal-content'><div class='modal-header bg-dark text-white'><h5 class='modal-title fw-bold mb-0'>🔔 Solicitudes de retiro nuevas</h5><button type='button' class='btn-close btn-close-white' data-bs-dismiss='modal'></button></div><div class='modal-body'></div><div class='modal-footer flex-wrap gap-1'></div></div></div>";
    document.body.appendChild(m); return m;
  }
  function irARetiros(m) { bootstrap.Modal.getOrCreateInstance(m).hide(); setTimeout(function () { if (typeof cambiarSeccion === "function") cambiarSeccion("retiros"); }, 250); }
  function pintar(m, dep) {
    var lista = nuevas(dep), body = m.querySelector(".modal-body"), pie = m.querySelector(".modal-footer");
    body.innerHTML = lista.length ? "<div class='list-group'>" + lista.map(function (x) {
      return "<div class='list-group-item d-flex justify-content-between align-items-center gap-2'><div><b>" + retEsc_(x.s || "Sin nombre") + "</b><div class='small text-muted'>" + retEsc_(new Date(Number(x.ts) || 0).toLocaleString("es-AR")) + (x.n ? " · " + x.n + " línea(s)" : "") + " · " + retEsc_(dep) + "</div></div><div class='d-flex gap-1'><button type='button' class='btn btn-outline-primary btn-sm' data-abrir='" + retEsc_(x.id) + "'>Abrir</button><button type='button' class='btn btn-outline-secondary btn-sm' title='Dar por vista' data-vista='" + retEsc_(x.id) + "'>✕</button></div></div>";
    }).join("") + "</div>" : "<div class='text-muted'>No hay solicitudes de retiro nuevas.</div>";
    pie.innerHTML = (lista.length ? "<button type='button' class='btn btn-outline-success btn-sm' data-k='todas'>✓ Marcar todas como vistas</button>" : "") + "<button type='button' class='btn btn-outline-primary btn-sm' data-k='ir'>Ir a Retiros</button><button type='button' class='btn btn-secondary btn-sm' data-bs-dismiss='modal'>Cerrar</button>";
    body.querySelectorAll("[data-vista]").forEach(function (b) { b.onclick = function () { var id = b.getAttribute("data-vista"), d = descartados(dep); if (d.indexOf(id) < 0) d.push(id); retirosGuardarLS_(claveDesc(dep), d.slice(-100)); retirosActualizarCampana_(); pintar(m, dep); subir(dep, { ids: [id] }); }; });
    body.querySelectorAll("[data-abrir]").forEach(function (b) { b.onclick = function () { irARetiros(m); }; });
    var t = pie.querySelector("[data-k='todas']"); if (t) t.onclick = function () { var max = lista.reduce(function (a, x) { return Math.max(a, Number(x.ts) || 0); }, retirosVisto_(dep)); retirosGuardarLS_(retirosClaveVisto_(dep), max); retirosActualizarCampana_(); pintar(m, dep); subir(dep, { ts: max }); };
    pie.querySelector("[data-k='ir']").onclick = function () { irARetiros(m); };
  }
  window.retirosAbrirCampana_ = function () {
    var dep = retirosDepActivo_(); if (!dep) return;
    var m = modal(); pintar(m, dep); bootstrap.Modal.getOrCreateInstance(m).show();
  };
  function engancharBoton() { var b = document.getElementById("btnRetirosCampana"); if (!b) return false; b.removeAttribute("onclick"); b.onclick = function (e) { if (e) e.preventDefault(); window.retirosAbrirCampana_(); }; return true; }
  if (!engancharBoton()) { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", engancharBoton); window.addEventListener("load", engancharBoton); }
  var avisoOrig = window.retirosAvisoNueva_;
  if (typeof avisoOrig === "function") window.retirosAvisoNueva_ = function (dep, lista) {
    var r = avisoOrig.apply(this, arguments);
    var a = document.getElementById("retAvisoNueva"); if (a) a.onclick = function () { a.remove(); window.retirosAbrirCampana_(); };
    return r;
  };
})();

