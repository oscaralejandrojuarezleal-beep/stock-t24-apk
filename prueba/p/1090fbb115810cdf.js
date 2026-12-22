
// 09/12/2026 · Avisos con la app cerrada (APK de Stock): le pasa a Android la sesión del dispositivo
// y el depósito activo, para que avise retiros nuevos y críticos del día aunque la app esté cerrada.
(function () {
  if (window.__apkAvisosV1) return; window.__apkAvisosV1 = true;
  var A = window.T24Android;
  if (!A || typeof A.avisosRegistrar !== "function") return; // web o APK vieja: nada
  var ultimo = "", registrado = false;
  function tick() {
    try {
      var ctx = typeof t24ContextoSesionDispositivo_ === "function" ? t24ContextoSesionDispositivo_() : null;
      if (!ctx || !ctx.sessionToken) {
        if (registrado && !window.usuarioActivo) { A.avisosCerrar(); registrado = false; ultimo = ""; }
        return;
      }
      var dep = typeof retirosDepActivo_ === "function" ? retirosDepActivo_() : "";
      var datos = JSON.stringify({ ctx: ctx, depositos: dep ? [dep] : [] });
      if (datos !== ultimo) { A.avisosRegistrar(datos); ultimo = datos; registrado = true; }
    } catch (e) {}
  }
  setTimeout(tick, 3000);
  setInterval(tick, 20000);
})();

