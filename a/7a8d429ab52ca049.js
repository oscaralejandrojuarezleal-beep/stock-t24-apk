
(function () {
  var USUARIOS = { ANDRES: true, MARCELO: true, ADMIN: true };
  var EST = window.T24_CO_PRECARGA_COMPLETA = window.T24_CO_PRECARGA_COMPLETA || { corriendo: false, pendiente: false, intentos: 0, hecho: "", ultimo: null, timer: 0 };

  function usuario_() { return window.usuarioActivo || {}; }
  function aplica_() {
    var u = usuario_(), n = String(u.clave || u.usuario || u.nombre || "").toUpperCase(), r = String(u.rol || "").toUpperCase();
    if (!(USUARIOS[n] || r === "ADMIN" || r === "ADMINISTRADOR")) return false;
    try { return typeof CO_puedeControlOperativoCliente_ === "function" && CO_puedeControlOperativoCliente_(); } catch (e) { return false; }
  }
  function esAdmin_() { var u = usuario_(); return String(u.rol || "").toUpperCase() === "ADMIN" || String(u.clave || "").toUpperCase() === "ADMIN"; }
  function hoy_() { return typeof CO_hoy_ === "function" ? CO_hoy_() : new Date().toISOString().slice(0, 10); }
  function mesAnterior_(mes) { var y = Number(mes.slice(0, 4)), m = Number(mes.slice(5, 7)) - 1; if (m < 1) { m = 12; y--; } return y + "-" + ("0" + m).slice(-2); }
  function run_(fn, args) { return Promise.resolve().then(function () { return CO_run_(fn, args); }); }
  // Misma clave de frecuencia que usa la pantalla de Cumplimiento (CO_ctrlCumplFrecuencia_).
  function frecKey_(boot, tipo) {
    if (tipo === "PRE_INVENTARIO") return "MENSUAL";
    var c = (boot.catalogo || []).filter(function (x) { return x.tipo === tipo; })[0], f = (boot.config && boot.config.formularios || {})[tipo];
    var real = String(f && f.frecuencia || c && c.frecuencia || "DIARIA").toUpperCase();
    return real === "MENSUAL" || real === "BIMENSUAL" ? "MES_" + real : real;
  }
  function guardar_(key, data, rev, corte) {
    data.__t24Revision = rev; data.__t24CacheCorte = corte;
    try { if (window.CO_UI && CO_UI.cumplCache) CO_UI.cumplCache[key] = data; } catch (e) {}
    if (rev && typeof t24PrecargaGuardarLocal_ === "function") return Promise.resolve(t24PrecargaGuardarLocal_("CONTROL_CALENDARIO", key, data)).catch(function () {});
    return Promise.resolve();
  }

  async function completa_() {
    if (!aplica_()) return;
    if (EST.corriendo) { EST.pendiente = true; return; }
    if (typeof navigator !== "undefined" && navigator.onLine === false) { programar_(60000); return; }
    var u = usuario_(), hoy = hoy_(), mes = hoy.slice(0, 7), anio = hoy.slice(0, 4), ant = mesAnterior_(mes);
    var depAct = String((typeof obtenerDepositoActivo === "function" ? obtenerDepositoActivo() : u.deposito) || "").toUpperCase().trim();
    var deps = esAdmin_() ? ["CAMPANA", "ESCOBAR 2"] : (depAct === "CAMPANA" || depAct === "ESCOBAR 2" ? [depAct] : []);
    if (!deps.length) return;
    var firma = deps.map(function (d) { return d + ":" + (Number((window.T24_CONTROL_REV_LOCAL_ || {})[d]) || 0); }).join(",") + "|" + hoy;
    if (EST.hecho === firma) return; // ya está todo descargado para esta revisión y este día
    EST.corriendo = true;
    var faltan = [];
    try {
      for (var i = 0; i < deps.length; i++) {
        var dep = deps[i];
        var boot = window.CO_UI && CO_UI.ctrlBoot && CO_UI.ctrlBoot.deposito === dep ? CO_UI.ctrlBoot : null;
        if (!boot) { try { boot = await run_("CO_bootControlApp", [u, dep]); } catch (e) { boot = null; } }
        if (!boot || !boot.catalogo) { faltan.push(dep + " configuración"); continue; }
        var rev = Number((window.T24_CONTROL_REV_LOCAL_ || {})[dep]) || Number(boot.revision) || 0;
        // 24/11/2026: solo se vuelve a bajar un depósito si cambió su revisión o el día; el mes anterior, una sola vez.
        var depFirma = dep + ":" + rev + "|" + hoy;
        EST.depHecho = EST.depHecho || {};
        if (EST.depHecho[dep] === depFirma) continue;
        var faltabanAntes = faltan.length;
        var antKey = "T24_CO_ANT_" + dep + "|" + ant, antListo = false;
        try { antListo = !!localStorage.getItem(antKey); } catch (eA) {}
        var meses = antListo ? [mes] : [mes, ant];
        for (var j = 0; j < meses.length; j++) {
          var m = meses[j];
          try {
            var data = await run_("CO_consultarCumplimientoRapidoApp", [{ mes: m, deposito: dep }, u]);
            if (!data || data.status === "ERROR") throw new Error("sin datos");
            var corte = m === mes ? hoy : "HIST", tareas = [];
            (boot.catalogo || []).forEach(function (x) { if (x.tipo !== "PRE_INVENTARIO") tareas.push(guardar_(dep + "|" + x.tipo + "|" + frecKey_(boot, x.tipo) + "|" + m, data, rev, corte)); });
            try { if (window.CO_UI && CO_UI.cumplCache) CO_UI.cumplCache[dep + "|" + m] = data; } catch (e) {}
            await Promise.all(tareas);
            if (m === ant) { try { localStorage.setItem(antKey, String(Date.now())); } catch (eA2) {} }
          } catch (e) { faltan.push(dep + " " + m); }
        }
        try {
          var anual = await run_("CO_consultarCumplimientoAnualRapidoApp", [{ anio: anio, tipo: "PRE_INVENTARIO", deposito: dep }, u]);
          if (!anual || anual.status === "ERROR") throw new Error("sin datos");
          await guardar_(dep + "|PRE_INVENTARIO|MENSUAL|" + anio, anual, rev, hoy.slice(0, 7));
        } catch (e) { faltan.push(dep + " OWD " + anio); }
        if (faltan.length === faltabanAntes) EST.depHecho[dep] = depFirma;
      }
    } finally {
      EST.corriendo = false;
    }
    EST.ultimo = { fecha: new Date().toISOString(), depositos: deps, faltan: faltan };
    if (faltan.length) { EST.intentos++; programar_(Math.min(300000, 20000 * EST.intentos)); }
    else { EST.intentos = 0; EST.hecho = firma; }
    if (EST.pendiente) { EST.pendiente = false; programar_(1500); }
  }
  function programar_(ms) {
    clearTimeout(EST.timer);
    EST.timer = setTimeout(function () { completa_().catch(function () {}); }, ms);
  }
  window.T24_CO_PRECARGA_COMPLETA_CORRER = function () { EST.hecho = ""; programar_(500); };

  // Se engancha a la precarga normal de Control (arranque y sincronización global la llaman).
  function enganchar_(n) {
    var orig = window.CO_precargarControlOperativoInicio_;
    if (typeof orig !== "function") { if ((n || 0) < 240) setTimeout(function () { enganchar_((n || 0) + 1); }, 500); return; }
    if (orig.__completa) return;
    var w = function (forzar) {
      if (forzar === true) EST.hecho = "";
      var p = orig.apply(this, arguments);
      Promise.resolve(p).then(function () { programar_(2500); }, function () { programar_(30000); });
      return p;
    };
    w.__completa = true;
    window.CO_precargarControlOperativoInicio_ = w;
    // Si la precarga ya había corrido antes de engancharse, arranca igual.
    programar_(8000);
  }
  enganchar_(0);
  window.addEventListener("online", function () { programar_(3000); });
})();

