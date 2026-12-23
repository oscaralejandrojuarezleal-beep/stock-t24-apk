/*
 * Stock T24 — versión web (GitHub Pages).
 *
 * La app es la MISMA que usa la APK: se baja completa desde Apps Script (T24_apiAppApk)
 * y queda guardada en el navegador. Así abre al instante y no pasa por el link de Google.
 * Los datos siguen yendo y viniendo de Apps Script como siempre.
 *
 * 20/12/2026: si GitHub ya tiene armada esa misma versión (a/v-<huella>.json), se baja POR PARTES:
 * cada script y estilo es un archivo propio que queda guardado, y en cada actualización
 * se bajan solo los que cambiaron. Si GitHub todavía no la armó, se baja entera de Apps Script como siempre.
 *
 * Este archivo lo usan la página de carga (index.html) y la app guardada (app.html):
 *   - T24Web.bajar()   baja la app y la guarda.
 *   - Revisa cada 3 minutos si hay una versión nueva publicada y la deja lista.
 *   - La versión nueva queda bajada y se usa al próximo abrir (o con el botón Actualizar del aviso).
 */
(function () {
  'use strict';

  var API_URL = 'https://script.google.com/macros/s/AKfycbwqzbbx6GfSuEy-WbwyNfVb--T3Gnru87hpetct_S53qsCtn7QcMngn4mNoip8e4nS-/exec';
  var CACHE = 't24-contenido';
  var PARTES = 't24-partes';
  var CADA_MS = 3 * 60 * 1000;

  // La app usa esta dirección para hablar con el servidor (igual que la APK).
  window.T24_API_URL = API_URL;
  try { localStorage.setItem('T24_API_URL', API_URL); } catch (e) {}

  function leer(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function llamar(fn, ms) {
    var control = typeof AbortController === 'function' ? new AbortController() : null;
    var reloj = setTimeout(function () { if (control) control.abort(); }, ms || 5 * 60 * 1000);
    return fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn: fn, args: [] }),
      redirect: 'follow',
      cache: 'no-store',
      signal: control ? control.signal : undefined
    }).then(function (res) {
      if (!res.ok) throw new Error('El servidor respondió ' + res.status);
      return res.text();
    }).then(function (texto) {
      clearTimeout(reloj);
      var d;
      try { d = JSON.parse(texto); } catch (e) { throw new Error('Respuesta inválida del servidor'); }
      if (!d || d.ok !== true) throw new Error((d && d.error) || 'Error del servidor');
      if (!d.r || d.r.ok === false) throw new Error((d.r && d.r.error) || 'Error del servidor');
      return d.r;
    }, function (e) {
      clearTimeout(reloj);
      if (e && e.name === 'AbortError') throw new Error('El servidor tardó demasiado');
      throw e;
    });
  }

  // 23/12/2026: las pantallas salen directo de GitHub. La versión publicada se pregunta acá mismo (version.json) y no al servidor.
  // Solo se acepta si es más nueva que la que ya está en el equipo. Si GitHub no contesta, se pregunta al servidor como antes.
  function huellaPublicada(ms) {
    return fetch('version.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('sin version.json');
      return r.json();
    }).then(function (v) {
      if (!v || !v.build || !v.armado) throw new Error('version.json incompleto');
      if (v.armado < leer('T24_WEB_ARMADO')) return { huella: leer('T24_WEB_BUILD') };
      return { huella: v.build };
    }).catch(function () { return llamar('T24_apiHuellaApp', ms); });
  }

  // La app guardada lleva este mismo archivo, para revisar versiones nuevas sola.
  function prepararHtml(html) {
    var etiqueta = '<script src="t24-web.js"></script>';
    if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, function (m) { return m + etiqueta; });
    return etiqueta + html;
  }

  function guardarApp(html, build) {
    var listo = window.caches
      ? caches.open(CACHE).then(function (c) {
          return c.put('app.html', new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
        })
      : Promise.resolve();
    return listo.then(function () {
      guardar('T24_WEB_BUILD', build || '');
      return { build: build || '', html: html };
    });
  }

  // Baja de a 6 archivos a la vez los que todavía no están guardados en el equipo.
  function traerPartes(cache, lista) {
    var i = 0, nuevas = 0;
    function siguiente() {
      if (i >= lista.length) return Promise.resolve();
      var url = lista[i++];
      return cache.match(url).then(function (ya) {
        if (ya) return;
        return fetch(url).then(function (res) {
          if (!res.ok) throw new Error('Falta ' + url);
          nuevas++;
          return cache.put(url, res);
        });
      }).then(siguiente);
    }
    var hilos = [];
    for (var k = 0; k < 6; k++) hilos.push(siguiente());
    return Promise.all(hilos).then(function () { return nuevas; });
  }

  function bajarPorPartes(huella) {
    if (!window.caches || !huella) return Promise.reject(new Error('sin partes'));
    return fetch('a/v-' + huella + '.json').then(function (res) {
      if (!res.ok) throw new Error('GitHub todavía no armó esta versión');
      return res.json();
    }).then(function (v) {
      if (!v || v.build !== huella || !v.app || !Array.isArray(v.partes)) throw new Error('Versión incompleta');
      return caches.open(PARTES).then(function (c) {
        return traerPartes(c, v.partes).then(function () {
          return fetch(v.app).then(function (res) {
            if (!res.ok) throw new Error('Falta la página de la app');
            return res.text();
          });
        }).then(function (html) {
          if (!html || html.length < 1000) throw new Error('La app llegó vacía');
          return guardarApp(html, huella);
        }).then(function (r) {
          guardar('T24_WEB_ARMADO', v.armado || '');
          // Se borran las partes que ya no usa ninguna versión (la que está abierta ya las cargó).
          var vivas = {};
          v.partes.concat(['a/v-' + huella + '.json', v.app]).forEach(function (p) { vivas[new URL(p, location.href).href] = 1; });
          c.keys().then(function (ks) { ks.forEach(function (k) { if (!vivas[k.url]) c.delete(k); }); });
          return r;
        });
      });
    });
  }

  function bajarEntera() {
    return llamar('T24_apiAppApk', 7 * 60 * 1000).then(function (r) {
      if (!r.html || r.html.length < 1000) throw new Error('La app llegó vacía');
      return guardarApp(prepararHtml(r.html), r.build);
    });
  }

  var bajando = null;
  // huella: la versión publicada en Apps Script (si no se sabe, se pregunta).
  function bajar(huella) {
    if (bajando) return bajando;
    bajando = (huella
      ? Promise.resolve(huella)
      : huellaPublicada(60 * 1000).then(function (r) { return r.huella || ''; }, function () { return ''; })
    ).then(function (h) {
      return bajarPorPartes(h).catch(function () { return bajarEntera(); });
    });
    bajando.then(function () { bajando = null; }, function () { bajando = null; });
    return bajando;
  }

  function tieneApp() {
    if (!window.caches) return Promise.resolve(false);
    return caches.open(CACHE).then(function (c) { return c.match('app.html'); }).then(function (r) { return !!r; }, function () { return false; });
  }

  // ---------- Aviso de versión nueva (sólo dentro de la app) ----------
  function cartel() {
    if (document.getElementById('t24WebNueva')) return;
    var d = document.createElement('div');
    d.id = 't24WebNueva';
    d.setAttribute('role', 'status');
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483647;' +
      'max-width:520px;margin:0 auto;background:#003d32;color:#fff;border-radius:16px;padding:12px 14px;' +
      'box-shadow:0 10px 30px rgba(0,0,0,.35);display:flex;gap:10px;align-items:center;font:600 14px system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
    d.innerHTML = '<span style="flex:1">Hay una versión nueva de la app.</span>' +
      '<button type="button" id="t24WebDespues" style="border:0;background:transparent;color:#cfe;font-weight:700;padding:8px">Después</button>' +
      '<button type="button" id="t24WebAhora" style="border:0;border-radius:10px;background:#fff;color:#003d32;font-weight:800;padding:9px 14px">Actualizar</button>';
    document.body.appendChild(d);
    document.getElementById('t24WebDespues').onclick = function () { d.remove(); };
    document.getElementById('t24WebAhora').onclick = function () { location.reload(); };
  }

  // Versión nueva ya bajada: se aplica sola cuando el usuario vuelve a la pestaña
  // y no tiene ninguna ventana ni campo en uso (así no se pierde nada a medio cargar).
  var pendiente = false;
  function sePuedeRecargar() {
    if (document.querySelector('.modal.show, .swal2-container, [role="dialog"][aria-modal="true"]')) return false;
    var a = document.activeElement;
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
    return true;
  }
  function nuevaLista() {
    pendiente = true;
    if (document.hidden) return;
    cartel();
  }
  // 29/11/2026: NO se recarga sola (cortaba lo que se estaba haciendo, por ejemplo al cerrar un cartel en el celular).
  // La versión nueva ya quedó bajada: se usa al próximo abrir, o tocando "Actualizar" en el aviso.
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && pendiente) cartel();
  });

  var ultima = 0, revisando = false;
  function revisar(forzar) {
    if (revisando || navigator.onLine === false) return;
    var ahora = Date.now();
    if (!forzar && ahora - ultima < CADA_MS) return;
    ultima = ahora;
    revisando = true;
    huellaPublicada(2 * 60 * 1000).then(function (r) {
      var actual = leer('T24_WEB_BUILD');
      if (!r.huella || r.huella === actual) return;
      return bajar(r.huella).then(nuevaLista);
    }).catch(function () { /* sin internet o servidor ocupado: se reintenta más tarde */ })
      .then(function () { revisando = false; });
  }

  // Abre la copia guardada sin pasar por el service worker (por si todavía no tomó el control).
  function abrirGuardada() {
    return caches.open(CACHE).then(function (c) { return c.match('app.html'); }).then(function (r) { return r.text(); }).then(function (html) {
      document.open(); document.write(html); document.close();
    });
  }

  // Pedirle al navegador que no borre la app guardada cuando le falta espacio.
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}

  window.T24Web = { apiUrl: API_URL, bajar: bajar, tieneApp: tieneApp, revisar: revisar, abrirGuardada: abrirGuardada };

  // Dentro de la app guardada: revisar al rato de abrir, cada 10 min y al volver a la pestaña.
  if (/app\.html(\?|#|$)/.test(location.pathname + location.search + location.hash) || /app\.html$/.test(location.pathname)) {
    setTimeout(function () { revisar(true); }, 8000);
    setInterval(function () { revisar(false); }, CADA_MS);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) revisar(false); });
  }
})();
