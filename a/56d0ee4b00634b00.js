
// 08/12/2026: COLA DE ENVÍO POR PESTAÑA. La copia de seguridad de lo que falta mandar al servidor era una sola para
// todas las pestañas. Al abrirse, una pestaña adoptaba como propios los cambios que la otra todavía no había mandado
// y los reenviaba más tarde con valores viejos: los números "cambiaban solos" y esa pestaña dejaba de recibir
// los valores nuevos de esos códigos. Ahora:
//  · cada pestaña guarda su propia copia y avisa cada 10 s que sigue abierta;
//  · sólo se adopta la copia de una pestaña que se cerró (sin aviso hace más de 45 s), y se borra al adoptarla;
//  · la copia vieja compartida (de antes de este cambio) no se reenvía: queda como rescate en el navegador.
(function () {
  if (window.__invColaPorPestana) return; window.__invColaPorPestana = true;
  if (typeof invGlobalFirma_ !== "function" || typeof invGlobalRecuperar_ !== "function") return;
  var firmaComun = invGlobalFirma_;
  var TAB = (typeof T24_GLOBAL_TAB_ID_ !== "undefined" && T24_GLOBAL_TAB_ID_) ? String(T24_GLOBAL_TAB_ID_) : ("T" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8));
  function vivoKey(f, tab) { return f.replace("T24_INV_GLOBAL_COLA_V2|", "T24_INV_COLA_VIVA|") + "|" + tab; }
  function latir() { try { localStorage.setItem(vivoKey(firmaComun(), TAB), String(Date.now())); } catch (e) {} }
  window.invGlobalFirma_ = function () { return firmaComun() + "|" + TAB; };
  window.invGlobalRecuperar_ = function () {
    if (INV_GLOBAL_RECUPERADA_) return;
    try {
      Object.keys(invGlobalCola_()).forEach(function (k) { var x = invGlobalCola_()[k]; if (x && x.modulo === "INVENTARIOS" && x.bloqueadoConflicto === true) x.bloqueadoConflicto = false; });
      var comun = firmaComun(), pref = comun + "|", ahora = Date.now(), claves = [], adopte = false;
      for (var i = 0; i < localStorage.length; i++) claves.push(localStorage.key(i));
      claves.forEach(function (key) {
        if (!key) return;
        if (key === comun) {
          try { var viejo = JSON.parse(localStorage.getItem(key) || "{}") || {}; Object.keys(viejo).forEach(function (k) { var x = viejo[k]; if (x && x.datos) invGlobalSalvarRescate_(invGlobalDep_(x.deposito), String(x.clave || ""), x.datos, "COLA_COMPARTIDA_VIEJA"); }); } catch (e) {}
          localStorage.removeItem(key); return;
        }
        if (key.indexOf(pref) !== 0) return;
        var tab = key.slice(pref.length); if (!tab || tab === TAB) return;
        var vivo = Number(localStorage.getItem(vivoKey(comun, tab))) || 0;
        if (ahora - vivo < 45000) return;
        try {
          var m = JSON.parse(localStorage.getItem(key) || "{}") || {};
          Object.keys(m).forEach(function (k) { var x = m[k], d = x && invGlobalDep_(x.deposito), c = String(x && x.clave || "").trim(); if (x && x.modulo === "INVENTARIOS" && d && c && k === "INVENTARIOS|" + d + "|" + c && !invGlobalCola_()[k]) { invGlobalCola_()[k] = x; adopte = true; } });
        } catch (e) {}
        localStorage.removeItem(key); localStorage.removeItem(vivoKey(comun, tab));
      });
      INV_GLOBAL_RECUPERADA_ = true;
      if (adopte) invGlobalRespaldar_();
    } catch (e) { console.warn("No se recuperó la cola de Inventarios:", e); }
  };
  latir(); setInterval(latir, 10000);
  window.addEventListener("pagehide", function () {
    try {
      var pend = Object.keys(invGlobalCola_()).some(function (k) { var x = invGlobalCola_()[k]; return x && x.modulo === "INVENTARIOS"; });
      if (!pend) { localStorage.removeItem(invGlobalFirma_()); localStorage.removeItem(vivoKey(firmaComun(), TAB)); }
      else localStorage.setItem(vivoKey(firmaComun(), TAB), "0");
    } catch (e) {}
  });
})();

