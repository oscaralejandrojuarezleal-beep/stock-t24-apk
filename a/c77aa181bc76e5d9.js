
// layout-rotulo-cola (30/11/2026) — Marcas de "falta rótulo" en Layout sin depender de la señal.
// - La marca se ve y queda guardada en el equipo al instante (cola en el celular).
// - Se envía sola al servidor, en grupo, y reintenta hasta que confirma (aunque se corte internet).
// - Si hay un error de red NO se destilda nada; sólo un error real del servidor (permiso, depósito) la deshace.
// - Mientras hay marcas sin confirmar (o estás marcando), la actualización automática del Layout no repinta
//   ni te mueve de pasillo; cuando se repinta, se respetan las marcas pendientes y la posición de la pantalla.
(function () {
  var CLAVE = "T24_ROTULO_COLA_V1", ultimoToque = 0, enviando = false, reintento = null, espera = 3000;
  function leer() { try { var x = JSON.parse(localStorage.getItem(CLAVE) || "[]"); return Array.isArray(x) ? x : []; } catch (e) { return []; } }
  function grabar(c) { try { localStorage.setItem(CLAVE, JSON.stringify(c)); } catch (e) {} pintarAviso(); }
  function vtoIso(v) { return typeof t24RotuloVtoIso_ === "function" ? t24RotuloVtoIso_(v) : String(v || "").trim(); }
  function claveDe(dep, x) { return [dep, x.idLineaLayout || "", x.nave, x.pasillo, x.posicion, String(x.codigo || "").replace(/\D/g, ""), vtoIso(x.vencimiento)].join("|"); }
  function online() { return !(typeof estaOperativoOnline === "function" && !estaOperativoOnline()) && navigator.onLine !== false; }
  function depActivo() { return typeof depositoFrescuraActivo === "function" ? depositoFrescuraActivo() : ""; }

  // ---------- aviso chico, no molesta ----------
  function pintarAviso(txt, tipo) {
    var c = leer(), el = document.getElementById("t24RotuloAviso");
    if (!el) { el = document.createElement("div"); el.id = "t24RotuloAviso"; el.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:2000;padding:6px 12px;border-radius:12px;font-size:13px;font-weight:600;box-shadow:0 2px 10px rgba(0,0,0,.15);display:none"; document.body.appendChild(el); }
    if (txt) { el.textContent = txt; el.style.background = tipo === "mal" ? "#f8d7da" : "#d1e7dd"; el.style.color = tipo === "mal" ? "#842029" : "#0f5132"; el.style.display = "block"; clearTimeout(el._t); el._t = setTimeout(function () { pintarAviso(); }, 4000); return; }
    if (c.length) { el.textContent = "🏷️ " + c.length + " marca(s) de rótulo por guardar" + (online() ? "..." : " · sin señal, se envían solas"); el.style.background = "#fff3cd"; el.style.color = "#664d03"; el.style.display = "block"; }
    else el.style.display = "none";
  }

  // ---------- aplicar las marcas pendientes sobre un layout ----------
  function aplicarPendientes(lay, dep) {
    var c = leer().filter(function (x) { return x.dep === dep; }); if (!c.length || !lay) return 0; var n = 0;
    c.forEach(function (x) {
      var pos = lay[x.nave] && lay[x.nave][x.pasillo] && lay[x.nave][x.pasillo][x.posicion]; if (!Array.isArray(pos)) return;
      pos.forEach(function (a) {
        if (!a) return; var mismo = x.idLineaLayout ? a.idLineaLayout === x.idLineaLayout : (String(a.codigo || "").replace(/\D/g, "") === String(x.codigo || "").replace(/\D/g, "") && vtoIso(a.vencimientoClave || a.vencimiento) === vtoIso(x.vencimiento));
        if (!mismo) return; var r = String(a.rotulo || "").trim().toUpperCase(); if (r !== "" && r !== "SI") return;
        if (r !== x.rotulo) { a.rotulo = x.rotulo; n++; }
      });
    });
    return n;
  }

  // ---------- envío al servidor ----------
  function programar(ms) { clearTimeout(reintento); reintento = setTimeout(enviar, ms); }
  function enviar() {
    if (enviando) return; var c = leer(); if (!c.length) { espera = 3000; pintarAviso(); return; }
    var ctx = typeof t24ContextoSesionDispositivo_ === "function" ? t24ContextoSesionDispositivo_() : null;
    if (!online() || !ctx || typeof google === "undefined" || !google.script || !google.script.run) { pintarAviso(); programar(5000); return; }
    var dep = c[0].dep, rot = c[0].rotulo, grupo = c.filter(function (x) { return x.dep === dep && x.rotulo === rot; }).slice(0, 400);
    enviando = true; pintarAviso();
    google.script.run.withSuccessHandler(function (r) {
      enviando = false;
      var hechas = {}; grupo.forEach(function (x) { hechas[x.k] = x; });
      var c2 = leer();
      if (!r || r.status !== "OK") {
        var msg = (r && r.message) || "sin respuesta";
        if (/sesi|permis|dep[oó]sito|no pod/i.test(msg)) { // error real: se deshace y se avisa
          grabar(c2.filter(function (x) { return !hechas[x.k] || hechas[x.k].ts !== x.ts; }));
          deshacer(grupo); pintarAviso("❌ No se guardó la marca de rótulo: " + msg, "mal");
        } else { espera = Math.min(espera * 2, 60000); programar(espera); }
        return;
      }
      if (!r.cambiadas && r.noEncontradas) { // la línea todavía no llegó al servidor: se reintenta más tarde
        c2.forEach(function (x) { if (hechas[x.k] && hechas[x.k].ts === x.ts) x.n = (x.n || 0) + 1; });
        var tiradas = c2.filter(function (x) { return (x.n || 0) > 30; });
        grabar(c2.filter(function (x) { return (x.n || 0) <= 30; }));
        if (tiradas.length) pintarAviso("⚠️ " + tiradas.length + " marca(s) no encontraron su línea en el servidor (se movió o se despachó).", "mal");
        programar(20000); return;
      }
      grabar(c2.filter(function (x) { return !hechas[x.k] || hechas[x.k].ts !== x.ts; })); // si la volvieron a tocar mientras se enviaba, queda la última
      espera = 3000;
      if (!leer().length) pintarAviso("✅ Marcas de rótulo guardadas.");
      programar(300);
    }).withFailureHandler(function () { enviando = false; espera = Math.min(espera * 2, 60000); pintarAviso(); programar(espera); })
      .layoutRotuloMarcarApp({ ctx: ctx, deposito: dep, rotulo: rot, lineas: grupo.map(function (x) { return { idLineaLayout: x.idLineaLayout, codigo: x.codigo, nave: x.nave, pasillo: x.pasillo, posicion: x.posicion, vencimiento: x.vencimiento }; }) });
  }
  function deshacer(grupo) {
    try { var dep = depActivo(); grupo.forEach(function (x) { if (x.dep !== dep) return; var pos = dbLayout[x.nave] && dbLayout[x.nave][x.pasillo] && dbLayout[x.nave][x.pasillo][x.posicion]; (pos || []).forEach(function (a) { if (a && (x.idLineaLayout ? a.idLineaLayout === x.idLineaLayout : String(a.codigo) === String(x.codigo))) a.rotulo = x.antes || ""; }); });
      if (typeof layoutProgramarPersistenciaLocal_ === "function") layoutProgramarPersistenciaLocal_(dep, dbLayout);
      var ruta = typeof layoutRutaActual !== "undefined" && layoutRutaActual; if (ruta && ruta.nivel === "POSICIONES" && typeof t24RotuloRepintar_ === "function") t24RotuloRepintar_(ruta.nave, ruta.pasillo);
    } catch (e) {}
  }

  // ---------- reemplazo del guardado de la marca ----------
  function instalar() {
    if (typeof window.t24RotuloAplicar_ !== "function") return false;
    if (window.t24RotuloAplicar_.__cola) return true;
    window.t24RotuloAplicar_ = function (nave, pasillo, posicion, arts, marcar, el) {
      ultimoToque = Date.now();
      var dep = depActivo(), val = marcar ? "SI" : "";
      var cambiar = (arts || []).filter(function (a) { return t24RotuloEditable_(a) && (String(a.rotulo || "").trim().toUpperCase() === "SI") !== marcar; });
      if (!cambiar.length) { t24RotuloRepintar_(nave, pasillo); return Promise.resolve(); }
      var c = leer(), ts = Date.now();
      cambiar.forEach(function (a) {
        var x = { dep: dep, idLineaLayout: a.idLineaLayout || "", codigo: a.codigo, nave: nave, pasillo: pasillo, posicion: posicion, vencimiento: a.vencimientoClave || a.vencimiento || "", rotulo: val, antes: a.rotulo || "", ts: ts, n: 0 };
        x.k = claveDe(dep, x);
        var i = c.findIndex(function (y) { return y.k === x.k; });
        if (i >= 0) { x.antes = c[i].antes; c[i] = x; } else c.push(x);
        a.rotulo = val;
      });
      grabar(c);
      t24RotuloRepintar_(nave, pasillo);
      if (typeof layoutProgramarPersistenciaLocal_ === "function") layoutProgramarPersistenciaLocal_(dep, dbLayout);
      programar(900); // se juntan los toques seguidos en un solo envío
      return Promise.resolve();
    };
    window.t24RotuloAplicar_.__cola = true;
    return true;
  }

  // ---------- que la actualización automática no pise ni mueva ----------
  function protegerSync() {
    if (typeof window.layoutTienePendientesLocales_ === "function" && !window.layoutTienePendientesLocales_.__rot) {
      var o = window.layoutTienePendientesLocales_;
      window.layoutTienePendientesLocales_ = function (dep) {
        if (leer().some(function (x) { return x.dep === String(dep || "").trim().toUpperCase() || x.dep === dep; })) return Promise.resolve(true);
        if (Date.now() - ultimoToque < 20000) return Promise.resolve(true);
        return o.apply(this, arguments);
      };
      window.layoutTienePendientesLocales_.__rot = true;
    }
    if (typeof window.layoutAplicarDatosGlobal_ === "function" && !window.layoutAplicarDatosGlobal_.__rot) {
      var o2 = window.layoutAplicarDatosGlobal_;
      window.layoutAplicarDatosGlobal_ = function (deposito, data) {
        try { aplicarPendientes(data, deposito); } catch (e) {}
        var y = window.scrollY, r = o2.apply(this, arguments);
        try { if (typeof seccionActiva !== "undefined" && String(seccionActiva) === "frescura") window.scrollTo(0, y); } catch (e) {}
        return r;
      };
      window.layoutAplicarDatosGlobal_.__rot = true;
    }
  }

  var n = 0;
  (function esperar() { var ok = instalar(); protegerSync(); if ((!ok || typeof window.layoutAplicarDatosGlobal_ !== "function") && n++ < 400) setTimeout(esperar, 300); })();
  setInterval(function () { instalar(); protegerSync(); }, 5000);
  window.addEventListener("online", function () { espera = 3000; programar(500); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) programar(1000); });
  setTimeout(function () { pintarAviso(); programar(4000); }, 3000); // lo que quedó pendiente de antes se envía solo
  window.t24RotuloCola_ = { leer: leer, enviar: enviar, aplicarPendientes: aplicarPendientes };
})();

