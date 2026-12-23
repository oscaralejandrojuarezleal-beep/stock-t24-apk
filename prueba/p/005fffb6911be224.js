
/* MEDICIÓN DE VELOCIDAD Y CONSUMO (23/12/2026). El mismo archivo en la clásica y en la app nueva.
 * Mide en el equipo de cada persona: apertura de menús, llamadas al servidor, trabas, respuesta al toque y uso de lo guardado.
 * No guarda nada de lo que se carga: solo nombres de menús y funciones, tiempos y tamaños.
 * Junta todo en el equipo y manda UN resumen cada 10 minutos (medGuardarApp). Sin señal, queda guardado y sale después. */
(function () {
  if (window.T24_MED) return;
  var P = window.performance, S = window.localStorage, H = [50, 100, 200, 300, 500, 800, 1200, 2000, 3000, 5000, 8000, 15000, 30000];
  var FONDO = { obtenerEstadoGlobalT24App: 1, aeViajesApp: 1, T24_apiHuellaApp: 1, T24_apiAppApk: 1, medGuardarApp: 1, medPanelApp: 1, auditoriaRegistrarLoteApp: 1, T24_apiRegistrarErroresApk: 1, T24_apiResultado: 1 };
  var K = 'T24_MED|', KC = 'T24_MED_COLA', TAB = Math.random().toString(36).slice(2, 9), CADA = 600000;
  var M = null, menu = 'arranque', toque = 0, AB = null, vivas = {}, nId = 0, sucio = false, activa = true, enviando = false, cfg = {};
  try { activa = S.getItem('T24_MED_NO') !== '1'; } catch (e) {}
  function ahora() { return P.now(); }
  function dia() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function balde() { var d = new Date(); return Math.floor((d.getHours() * 60 + d.getMinutes()) / 5); }
  function nuevo() { return { v: 1, d: dia(), t: Date.now(), m: {}, f: {}, x: {}, q: {}, a: {}, g: [0, 0, 0], w: [0, 0], er: {}, i: null }; }
  function lote() { if (M && M.d !== dia()) sellar(); return M || (M = nuevo()); }
  function hist(h, ms) { var i = 0; while (i < H.length && ms > H[i]) i++; h[i] = (h[i] || 0) + 1; return h; }
  function r0(n) { return Math.round(n); }

  // ---------- Llamadas al servidor ----------
  /** Empieza una llamada. Devuelve el número para cerrarla con fin(). */
  function ini(fn) { var id = ++nId; vivas[id] = { fn: fn, t: ahora(), m: menu, ab: AB && !FONDO[fn] && ahora() - AB.t < 1500 ? AB : null }; if (vivas[id].ab) { AB.pend++; AB.ll++; } return id; }
  /** o: { env, rec: letras mandadas y recibidas, srv: ms adentro del servidor, ok, txt: respuesta para contar filas } */
  function fin(id, o) {
    var c = vivas[id]; if (!c) return; delete vivas[id]; if (c.ab) { c.ab.pend--; c.ab.ult = ahora(); }
    if (!activa) return; o = o || {};
    var L = lote(), ms = r0(ahora() - c.t), f = L.f[c.fn] || (L.f[c.fn] = { n: 0, e: 0, h: [], s: 0, sv: 0, ns: 0, mx: 0, en: 0, re: 0, fi: 0, b: 0, me: {} });
    f.n++; if (o.ok === false) f.e++; hist(f.h, ms); f.s += ms; f.mx = Math.max(f.mx, ms); f.en += o.env || 0; f.re += o.rec || 0; f.me[c.m] = (f.me[c.m] || 0) + 1;
    if (o.srv >= 0) { f.sv += r0(o.srv); f.ns++; }
    if (o.txt) { f.fi += filas(o.txt); f.b += Math.ceil(o.txt.length / 9e5); }
    if (c.fn === 'obtenerEstadoGlobalT24App' && o.ok !== false) { L.g[0]++; if ((o.rec || 0) < 4096) L.g[1]++; }
    var b = balde(), a = L.a[b] || (L.a[b] = [0, 0]); a[0]++; a[1] += r0(o.srv >= 0 ? o.srv : ms); sucio = true;
  }
  /** Cuántos registros trae una respuesta. En las muy grandes se cuenta el principio y se estima el resto. */
  function filas(t) { var n = 1, i = -1, T = t.length > 2e5 ? t.slice(0, 2e5) : t; while ((i = T.indexOf('},{', i + 1)) >= 0) n++; while ((i = T.indexOf('],[', i + 1)) >= 0) n++; return r0(n * t.length / T.length); }
  /** Un dato que se pudo mostrar con lo guardado (si) o que tuvo que ir al servidor (no). */
  function cache(fn, si) { if (!activa) return; var L = lote(), q = L.q[fn] || (L.q[fn] = [0, 0]); q[si ? 0 : 1]++; sucio = true; }

  // ---------- Menús ----------
  /** Se abrió un menú. raiz: la parte de la pantalla que se dibuja. t: cuándo se tocó. */
  function abre(m, raiz) {
    m = String(m || '').slice(0, 40); if (!m) return; cierraMenu(true); menu = m; if (!activa || document.hidden) return;
    var t = toque && ahora() - toque < 4000 ? toque : ahora(), A = AB = { m: m, t: t, v: 0, ult: ahora(), pend: 0, ll: 0 };
    toque = 0; requestAnimationFrame(function () { requestAnimationFrame(function () { A.v = ahora() - t; }); });
    if (window.MutationObserver && raiz) { A.o = new MutationObserver(function () { A.ult = ahora(); }); A.o.observe(raiz, { childList: true, subtree: true, characterData: true }); }
    A.r = setInterval(function () { var h = ahora(); if (A.pend <= 0 && A.v && h - A.ult > 700 && h - A.t > 900 || h - A.t > 30000) cierraMenu(false, A); }, 250);
  }
  function cierraMenu(cambio, X) {
    var A = X || AB; if (!A || A.fin) return; A.fin = 1; clearInterval(A.r); if (A.o) A.o.disconnect(); if (AB === A) AB = null;
    var L = lote(), x = L.m[A.m] || (L.m[A.m] = { n: 0, v: [], c: [], sv: 0, sc: 0, nc: 0, mv: 0, mc: 0, lo: 0, ll: 0, sa: 0 }); x.n++;
    if (A.v) { hist(x.v, A.v); x.sv += r0(A.v); x.mv = Math.max(x.mv, r0(A.v)); }
    if (cambio) x.sa++; else { var c = Math.max(A.v, A.ult - A.t); hist(x.c, c); x.sc += r0(c); x.nc++; x.mc = Math.max(x.mc, r0(c)); }
    if (!A.ll) x.lo++; x.ll += A.ll; sucio = true;
  }

  // ---------- Trabas y respuesta al toque ----------
  function tr() { var L = lote(); return L.x[menu] || (L.x[menu] = { n: 0, s: 0, mx: 0, l: 0, tq: 0, h: [], tm: 0 }); }
  function mira(tipo, op, f) { try { new PerformanceObserver(function (l) { if (activa) l.getEntries().forEach(f); }).observe(Object.assign({ type: tipo, buffered: true }, op)); } catch (e) {} }
  mira('longtask', {}, function (e) { if (e.duration < 100) return; var x = tr(); x.n++; x.s += r0(e.duration); x.mx = Math.max(x.mx, r0(e.duration)); if (e.duration > 500) x.l++; sucio = true; });
  var vistoI = {};
  mira('event', { durationThreshold: 104 }, function (e) { if (!e.interactionId || vistoI[e.interactionId] >= e.duration) return; if (!vistoI[e.interactionId]) hist(tr().h, e.duration); vistoI[e.interactionId] = e.duration; var x = tr(); x.tm = Math.max(x.tm, r0(e.duration)); });
  mira('resource', {}, function (e) { if (e.transferSize > 0 && e.name.indexOf(location.origin) === 0) { var L = lote(); L.w[0] += e.transferSize; L.w[1]++; } });
  ['pointerdown', 'keydown'].forEach(function (t) { document.addEventListener(t, function (e) { if (t === 'keydown' && e.key !== 'Enter') return; toque = ahora(); if (activa) { tr().tq++; sucio = true; } }, { capture: true, passive: true }); });
  document.addEventListener('click', function () { toque = ahora() - toque < 1500 ? toque : ahora(); }, true);
  window.addEventListener('error', function (e) { if (!activa || !e.message || /ResizeObserver/.test(e.message)) return; var L = lote(), k = String(e.message).slice(0, 90); if (Object.keys(L.er).length < 15 || L.er[k]) L.er[k] = (L.er[k] || 0) + 1; });
  window.addEventListener('load', function () { setTimeout(function () { try { var n = P.getEntriesByType('navigation')[0], p = P.getEntriesByName('first-contentful-paint')[0]; if (n && activa) lote().i = [r0(p ? p.startTime : 0), r0(n.domContentLoadedEventEnd), r0(n.loadEventEnd)]; } catch (e) {} }, 0); });

  // ---------- Guardado en el equipo y envío ----------
  function lee(k) { try { return JSON.parse(S.getItem(k) || 'null'); } catch (e) { return null; } }
  function pon(k, v) { try { if (v === null) S.removeItem(k); else S.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function guarda() { if (M && sucio) { M.u = Date.now(); pon(K + TAB, M); sucio = false; } }
  function hay(x) { return x && (Object.keys(x.m).length || Object.keys(x.f).length || Object.keys(x.x).length); }
  /** Cierra lo juntado y lo deja en la cola para mandar. */
  function sellar() { var x = M; M = null; pon(K + TAB, null); if (hay(x)) encola(x); }
  function encola(x) { x.id = x.id || 'M' + Date.now().toString(36) + TAB; x.e = entrada(); x.eq = equipo(); var C = lee(KC) || []; C.push(achica(x)); pon(KC, C.slice(-30)); }
  /** Una celda de la planilla admite 50 mil letras: si hiciera falta se sacan las funciones menos usadas. */
  function achica(x) { while (JSON.stringify(x).length > 44000) { var k = Object.keys(x.f).sort(function (a, b) { return x.f[a].s - x.f[b].s; }); if (!k.length) { x.er = {}; x.q = {}; break; } k.slice(0, 5).forEach(function (f) { delete x.f[f]; }); } return x; }
  function entrada() { return window.T24_MED_ENTRADA || (window.T24Android ? 'APK' : /googleusercontent|script\.google/.test(location.hostname) ? 'GOOGLE' : 'WEB'); }
  function equipo() { var n = navigator, u = n.userAgent, c = n.connection || {}, t = Math.min(screen.width, screen.height) < 600 ? 'Celular' : /Android|iPad/i.test(u) || n.maxTouchPoints > 1 && !/Windows/.test(u) ? 'Tablet' : 'PC'; return { t: t, m: n.deviceMemory || 0, n: n.hardwareConcurrency || 0, r: c.type || c.effectiveType || '', l: c.rtt || 0 }; }
  /** Lo que quedó de pestañas que ya se cerraron. */
  function rescata() { try { for (var i = S.length - 1; i >= 0; i--) { var k = S.key(i); if (k && k.indexOf(K) === 0 && k !== K + TAB) { var x = lee(k); if (!x || Date.now() - (x.u || 0) > 900000) { S.removeItem(k); if (hay(x)) encola(x); } } } } catch (e) {} }
  function manda() {
    if (enviando || !cfg.enviar || navigator.onLine === false) return; var C = lee(KC) || []; if (!C.length) return; enviando = true;
    cfg.enviar(C.slice(0, 5), function (r) {
      enviando = false; if (!r || r.status !== 'OK') return; var ya = {}; (r.ids || []).forEach(function (i) { ya[i] = 1; }); pon(KC, (lee(KC) || []).filter(function (x) { return !ya[x.id]; }));
      if (r.cada >= 120000) CADA = r.cada; if (r.activa === false) { activa = false; pon(K + TAB, null); M = null; } try { if (r.activa === false) S.setItem('T24_MED_NO', '1'); else S.removeItem('T24_MED_NO'); } catch (e) {}
    }, function () { enviando = false; });
  }
  setInterval(guarda, 20000);
  setInterval(function () { if (!cfg.enviar || document.hidden) return; if (M && Date.now() - M.t >= CADA) { rescata(); sellar(); } if (Date.now() - (T0 || 0) > 90000) { T0 = Date.now(); manda(); } }, 15000); var T0 = Date.now();
  setTimeout(rescata, 30000);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { cierraMenu(true); guarda(); } });
  window.addEventListener('pagehide', guarda);

  /** envuelve google.script.run (solo hace falta en el link viejo de Google, donde no pasa por nuestro transporte) */
  function envuelve(base) {
    function crea(s, f, u) { return new Proxy({}, { get: function (_, p) {
      if (p === 'withSuccessHandler') return function (h) { return crea(h, f, u); }; if (p === 'withFailureHandler') return function (h) { return crea(s, h, u); }; if (p === 'withUserObject') return function (x) { return crea(s, f, x); };
      if (typeof p !== 'string' || p === 'then') return undefined;
      return function () { var a = [].slice.call(arguments), id = ini(p), env = 0; try { env = JSON.stringify(a).length; } catch (e) {}
        var r = base.withSuccessHandler(function (v, x) { var t = ''; try { t = JSON.stringify(v) || ''; } catch (e) {} fin(id, { ok: true, env: env, rec: t.length, txt: t }); if (s) s(v, x); }).withFailureHandler(function (e, x) { fin(id, { ok: false, env: env }); if (f) f(e, x); else console.error(p, e); });
        if (u !== undefined) r = r.withUserObject(u); r[p].apply(r, a); }; } }); }
    return crea(null, null, undefined);
  }
  window.T24_MED = { ini: ini, fin: fin, cache: cache, abre: abre, envuelve: envuelve, conecta: function (f) { cfg.enviar = f; }, ahora: function () { guarda(); sellar(); manda(); }, ver: function () { return M; }, get menu() { return menu; } };
})();
/* Enganches de la clásica: qué menú se abre y por dónde se manda el resumen. */
(function () {
  var crudo = null;
  if (window.T24_ENTORNO === undefined || window.T24_ENTORNO === 'WEB') (function pone(n) {
    if (window.T24_llamarServidor) return;
    var g = window.google && google.script && google.script.run; if (!g) { if (n < 100) setTimeout(function () { pone(n + 1); }, 50); return; }
    crudo = g; var w = T24_MED.envuelve(g); try { google.script.run = w; } catch (e) {} if (google.script.run !== w) try { Object.defineProperty(google.script, 'run', { value: w, writable: true, configurable: true }); } catch (e) {}
  })(0);
  document.addEventListener('DOMContentLoaded', function () {
    var act = '', o = new MutationObserver(function () { var s = typeof seccionActiva === 'string' ? seccionActiva : '', e = document.getElementById('sec-' + s); if (!s || s === act || !e || !window.usuarioActivo || !e.classList.contains('activa')) return; act = s; T24_MED.abre(s, e); });
    document.querySelectorAll('.seccion').forEach(function (e) { o.observe(e, { attributes: true, attributeFilter: ['class'] }); });
    T24_MED.conecta(function (L, ok, mal) {
      var c = window.usuarioActivo && typeof t24ContextoSesionDispositivo_ === 'function' ? t24ContextoSesionDispositivo_() : null; if (!c || !c.sessionToken) return mal();
      var q = { ctx: c, lotes: L }; if (window.T24_llamarServidor) window.T24_llamarServidor('medGuardarApp', [q]).then(ok, mal); else if (crudo) crudo.withSuccessHandler(ok).withFailureHandler(mal).medGuardarApp(q); else mal();
    });
  });
})();

