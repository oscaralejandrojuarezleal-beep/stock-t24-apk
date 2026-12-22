
// 08/12/2026: GUARDIÁN DEL ESPACIO CHICO (localStorage, 10 MB por dirección).
// Si se llena, el navegador rechaza lo que se guarda: borradores, foto de viajes y hasta el canal entre pestañas
// (por eso dejaban de espejarse). Este guardián:
//  · al abrir borra lo que se vuelve a bajar solo: el caché del diagnóstico y los históricos del día viejos (quedan los 3 últimos por depósito);
//  · si algún guardado igual choca con el límite, libera espacio y lo reintenta, así nada se cae.
(function () {
  if (window.__t24GuardianEspacio) return; window.__t24GuardianEspacio = true;
  var S = window.localStorage; if (!S) return;
  var setOriginal = Storage.prototype.setItem;
  function claves() { var k = []; try { for (var i = 0; i < S.length; i++) k.push(S.key(i)); } catch (e) {} return k; }
  function borrar(k) { try { S.removeItem(k); } catch (e) {} }
  function fechaHist(t) { var m = String(t).match(/(\d{2})\/(\d{2})\/(\d{2,4})$/); if (!m) return 0; var a = Number(m[3]); if (a < 100) a += 2000; return a * 10000 + Number(m[2]) * 100 + Number(m[1]); }
  function limpiarHistoricoDia() {
    var porDep = {};
    claves().forEach(function (k) { if (k && k.indexOf("T24_HIST_DIA_V2|") === 0) { var p = k.split("|"); (porDep[p[1]] = porDep[p[1]] || []).push(k); } });
    Object.keys(porDep).forEach(function (d) { porDep[d].sort(function (x, y) { return fechaHist(y) - fechaHist(x); }).slice(3).forEach(borrar); });
  }
  function limpiezaBasica() {
    borrar("T24_DIAGNOSTICO_CONFIG_CACHE");
    limpiarHistoricoDia();
    claves().forEach(function (k) { if (k && k.indexOf("T24_SWR_EN_CURSO|") === 0) { try { var x = JSON.parse(S.getItem(k) || "null"); if (!x || Date.now() - Number(x.t) > 3600000) borrar(k); } catch (e) { borrar(k); } } });
  }
  // Solo copias para arrancar rápido que la app vuelve a bajar sola.
  function limpiezaFuerte() {
    limpiezaBasica();
    claves().forEach(function (k) { if (k && /^(T24_INGRESO_RAPIDO_V3_|VPS_LISTA_|T24_CO_BOOT_V1_)/.test(k)) borrar(k); });
  }
  function esCupo(e) { return e && (e.name === "QuotaExceededError" || e.code === 22 || e.code === 1014 || /quota/i.test(String(e.message || ""))); }
  var reintentando = false;
  Storage.prototype.setItem = function (k, v) {
    try { return setOriginal.call(this, k, v); }
    catch (e) {
      if (this !== S || reintentando || !esCupo(e)) throw e;
      reintentando = true;
      try {
        limpiezaBasica();
        try { return setOriginal.call(this, k, v); } catch (e2) { if (!esCupo(e2)) throw e2; }
        limpiezaFuerte();
        console.warn("T24: el espacio local estaba lleno; se liberaron copias que se vuelven a bajar solas.");
        return setOriginal.call(this, k, v);
      } finally { reintentando = false; }
    }
  };
  try { limpiezaBasica(); } catch (e) {}
  // Para ver el uso desde Configuraciones o la consola: t24EspacioLocal()
  window.t24EspacioLocal = function () { var t = 0, a = []; claves().forEach(function (k) { var v = S.getItem(k) || ""; t += k.length + v.length; a.push([k, v.length]); }); a.sort(function (x, y) { return y[1] - x[1]; }); return { totalKB: Math.round(t * 2 / 1024), limiteKB: 10240, almacenGrandeKB: window.t24Almacen && window.t24Almacen.tamKB ? window.t24Almacen.tamKB() : 0, mayores: a.slice(0, 15).map(function (x) { return x[0] + " · " + Math.round(x[1] * 2 / 1024) + " KB"; }) }; };
})();

