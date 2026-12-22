
// 08/12/2026: ALMACÉN GRANDE (IndexedDB "t24-almacen").
// Lo pesado que antes iba al espacio chico (10 MB, se llenaba) ahora va acá, que tiene cientos de MB:
// foto de viajes, base de productos, histórico del día, ingreso rápido, viajes pendientes SAP, control operativo,
// FEFO y copia completa del layout. Para no tocar cada menú, se intercepta localStorage solo para esas claves:
//  · al abrir se carga todo a memoria (milisegundos) y la app arranca cuando está listo;
//  · cada cambio se guarda en IndexedDB y se avisa al instante a las otras pestañas (quedan espejadas);
//  · lo que estaba en el espacio chico se muda solo la primera vez (y se borra de ahí).
// Si el navegador no tuviera IndexedDB, todo sigue como antes.
(function () {
  if (window.t24Almacen) return;
  var PESADAS = /^(T24_VIAJES_ABIERTOS_V2\||baseDatosMaestro$|T24_HIST_DIA_V2\||T24_INGRESO_RAPIDO_V3_|VPS_LISTA_|T24_CO_BOOT_V1_|T24_KFEFO_|T24_LAYOUT_ULTIMO_COMPLETO\||T24_DIAGNOSTICO_CONFIG_CACHE$)/;
  var S = window.localStorage; if (!S || !window.indexedDB) { window.t24Almacen = { listo: Promise.resolve(false), activo: false }; return; }
  var proto = Storage.prototype, gO = proto.getItem, sO = proto.setItem, rO = proto.removeItem;
  var MEM = {}, listo = false, sinIDB = false, borrados = {}, pend = {}, timer = null, db = null;
  var canal = null; try { canal = new BroadcastChannel("t24-almacen"); } catch (e) {}
  function esPesada(self, k) { return self === S && !sinIDB && typeof k === "string" && PESADAS.test(k); }
  function abrir() {
    return new Promise(function (ok, mal) {
      try { var r = indexedDB.open("t24-almacen", 1); r.onupgradeneeded = function () { r.result.createObjectStore("kv"); }; r.onsuccess = function () { db = r.result; ok(db); }; r.onerror = function () { mal(r.error); }; } catch (e) { mal(e); }
    });
  }
  function vaciar() {
    timer = null; if (!db) return;
    var lote = pend; pend = {};
    try { var tx = db.transaction("kv", "readwrite"), st = tx.objectStore("kv"); Object.keys(lote).forEach(function (k) { if (lote[k] === null) st.delete(k); else st.put(lote[k], k); }); } catch (e) { console.warn("Almacén: no se pudo guardar", e); }
  }
  function persistir(k, v) { pend[k] = v; if (!timer) timer = setTimeout(vaciar, 250); }
  function avisar(k, v) { if (canal) try { canal.postMessage({ k: k, v: v }); } catch (e) {} }
  if (canal) canal.onmessage = function (ev) { var d = ev && ev.data; if (!d || typeof d.k !== "string") return; if (d.v === null) { delete MEM[d.k]; borrados[d.k] = 1; } else { MEM[d.k] = d.v; delete borrados[d.k]; } };
  // Histórico del día: quedan los 3 días más nuevos de cada depósito.
  function fechaHist(k) { var m = String(k).match(/(\d{2})\/(\d{2})\/(\d{2,4})$/); if (!m) return 0; var a = Number(m[3]); if (a < 100) a += 2000; return a * 10000 + Number(m[2]) * 100 + Number(m[1]); }
  function podarHistorico() {
    var porDep = {};
    Object.keys(MEM).forEach(function (k) { if (k.indexOf("T24_HIST_DIA_V2|") === 0) { var d = k.split("|")[1]; (porDep[d] = porDep[d] || []).push(k); } });
    Object.keys(porDep).forEach(function (d) { porDep[d].sort(function (x, y) { return fechaHist(y) - fechaHist(x); }).slice(3).forEach(function (k) { delete MEM[k]; persistir(k, null); avisar(k, null); }); });
  }
  proto.getItem = function (k) {
    if (esPesada(this, k)) { if (Object.prototype.hasOwnProperty.call(MEM, k)) return MEM[k]; if (!listo && !borrados[k]) return gO.call(this, k); return null; }
    return gO.call(this, k);
  };
  proto.setItem = function (k, v) {
    if (esPesada(this, k)) {
      v = String(v); MEM[k] = v; delete borrados[k]; persistir(k, v); avisar(k, v);
      try { rO.call(S, k); } catch (e) {}
      if (k.indexOf("T24_HIST_DIA_V2|") === 0) podarHistorico();
      return;
    }
    return sO.call(this, k, v);
  };
  proto.removeItem = function (k) {
    if (esPesada(this, k)) { delete MEM[k]; borrados[k] = 1; persistir(k, null); avisar(k, null); }
    return rO.call(this, k);
  };
  var listoProm = abrir().then(function () {
    return new Promise(function (ok) {
      var tx = db.transaction("kv"), st = tx.objectStore("kv"), q = st.openCursor();
      q.onsuccess = function () { var c = q.result; if (!c) { ok(); return; } if (!Object.prototype.hasOwnProperty.call(MEM, c.key) && !borrados[c.key]) MEM[c.key] = c.value; c.continue(); };
      q.onerror = function () { ok(); };
    });
  }).then(function () {
    // Mudanza: lo pesado que siga en el espacio chico pasa al almacén y se borra de ahí.
    var mover = []; try { for (var i = 0; i < S.length; i++) { var k = S.key(i); if (k && PESADAS.test(k)) mover.push(k); } } catch (e) {}
    mover.forEach(function (k) { var v = gO.call(S, k); if (v !== null && !Object.prototype.hasOwnProperty.call(MEM, k)) { MEM[k] = v; persistir(k, v); } try { rO.call(S, k); } catch (e) {} });
    podarHistorico(); listo = true;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    return true;
  }).catch(function (e) { console.warn("Almacén grande no disponible, se usa el espacio chico:", e); sinIDB = true; listo = true; return false; });
  window.addEventListener("pagehide", function () { if (timer) { clearTimeout(timer); vaciar(); } });
  window.t24Almacen = {
    activo: true,
    listo: Promise.race([listoProm, new Promise(function (ok) { setTimeout(function () { ok(false); }, 4000); })]),
    claves: function () { return Object.keys(MEM); },
    tamKB: function () { var t = 0; Object.keys(MEM).forEach(function (k) { t += (MEM[k] || "").length; }); return Math.round(t * 2 / 1024); }
  };
})();

