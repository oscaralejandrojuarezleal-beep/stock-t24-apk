/*
 * Service worker de Stock T24 (web).
 * - app.html: la app completa, guardada por t24-web.js (caché "t24-contenido").
 * - Archivos de esta página: se guardan para abrir sin internet.
 * - Librerías externas (Bootstrap, íconos, fuentes, jsPDF…): se guardan la primera vez que se usan.
 * - a/: partes de la app armada en GitHub (cada nombre es único y no cambia nunca): se guardan la primera vez.
 * Los pedidos al servidor (Apps Script) NUNCA se guardan: siempre van directo.
 */
var VERSION = 'v8';
var CASCARA = 't24-cascara-' + VERSION;
var EXTERNOS = 't24-externos';
var CONTENIDO = 't24-contenido';
var PARTES = 't24-partes';
var ARCHIVOS = ['./', 'index.html', 't24-web.js', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CASCARA).then(function (c) { return c.addAll(ARCHIVOS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (claves) {
      return Promise.all(claves.map(function (k) {
        if (k.indexOf('t24-cascara-') === 0 && k !== CASCARA) return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); }).then(function () {
      // 25/12/2026: hasta la v7 la app nueva quedaba clavada en una copia vieja. Las que estén abiertas se recargan una sola vez, al ponerse esta versión.
      // No se espera a que terminen: la recarga necesita que esta versión ya esté activa, y si se esperan entre sí se traba.
      self.clients.matchAll({ type: 'window' }).then(function (l) {
        l.filter(function (c) { return /\/prueba\/app\//.test(c.url); }).forEach(function (c) { c.navigate(c.url).catch(function () {}); });
      });
    })
  );
});

function esServidor(url) {
  return /(^|\.)script\.google(usercontent)?\.com$/.test(url.hostname);
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (esServidor(url)) return;

  // Qué versión hay publicada: siempre directo a internet, nunca lo guardado.
  if (url.origin === location.origin && /\/version\.json$/.test(url.pathname)) return;

  // App nueva (prueba/...): siempre lo publicado. Qué versión hay no se guarda nunca; lo demás queda guardado solo para abrir sin internet.
  if (url.origin === location.origin && /\/prueba\//.test(url.pathname)) {
    if (/\/version\.txt$/.test(url.pathname)) return;
    var fija = url.origin + url.pathname;
    var red = fetch(req.mode === 'navigate' ? new Request(req.url, { cache: 'no-store', credentials: 'same-origin' }) : req).then(function (res) {
      if (res && res.ok) { var copia = res.clone(); e.waitUntil(caches.open(CASCARA).then(function (c) { return c.put(fija, copia); }).catch(function () {})); }
      return res;
    });
    var guardada = function () { return caches.open(CASCARA).then(function (c) { return c.match(fija); }); };
    // 28/12/2026: con señal que no responde no se queda esperando: a los 4 segundos abre lo guardado (si hay) y sigue bajando por detrás.
    e.respondWith(new Promise(function (ok) {
      var t = setTimeout(function () { guardada().then(function (g) { if (g) ok(g); }).catch(function () {}); }, 4000);
      red.then(function (r) { clearTimeout(t); ok(r); }, function () { clearTimeout(t); guardada().then(function (g) { ok(g || Response.error()); }, function () { ok(Response.error()); }); });
    }));
    return;
  }

  // La app guardada.
  if (url.origin === location.origin && /\/app\.html$/.test(url.pathname)) {
    e.respondWith(
      caches.open(CONTENIDO).then(function (c) { return c.match('app.html'); }).then(function (r) {
        return r || Response.redirect('./', 302);
      })
    );
    return;
  }

  // Partes de la app (a/...): lo guardado primero; si falta, se baja y se guarda.
  if (url.origin === location.origin && /\/a\/[^/]+$/.test(url.pathname)) {
    e.respondWith(
      caches.open(PARTES).then(function (c) {
        return c.match(req, { ignoreSearch: true }).then(function (guardado) {
          return guardado || fetch(req).then(function (res) {
            if (res && res.ok) c.put(req, res.clone());
            return res;
          });
        });
      })
    );
    return;
  }

  // Formularios públicos y Portal: siempre la versión nueva (si no hay internet, la guardada).
  if (url.origin === location.origin && /\/(formulario\.html|portal\/(index\.html)?)$/.test(url.pathname)) {
    e.respondWith(
      caches.open(CASCARA).then(function (c) {
        return fetch(req, { cache: 'no-store' }).then(function (res) {
          if (res && res.ok) c.put(req, res.clone());
          return res;
        }).catch(function () { return c.match(req, { ignoreSearch: true }); });
      })
    );
    return;
  }

  // Formularios públicos (f/...): los guarda la misma página, versión por versión.
  if (url.origin === location.origin && /\/f\/[^/]+$/.test(url.pathname)) return;

  // Archivos de esta página: lo guardado primero, y se refresca por detrás.
  if (url.origin === location.origin) {
    e.respondWith(
      caches.open(CASCARA).then(function (c) {
        return c.match(req, { ignoreSearch: true }).then(function (guardado) {
          var red = fetch(req).then(function (res) {
            if (res && res.ok) c.put(req, res.clone());
            return res;
          }).catch(function () { return guardado; });
          return guardado || red;
        });
      })
    );
    return;
  }

  // Librerías externas conocidas: lo guardado primero (abre sin internet), y se refresca por detrás.
  // Cualquier otra cosa (imágenes de Drive, etc.) va directo, sin guardar.
  if (!/^(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|cdn\.sheetjs\.com|unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(url.hostname)) return;
  e.respondWith(
    caches.open(EXTERNOS).then(function (c) {
      return c.match(req).then(function (guardado) {
        var red = fetch(req).then(function (res) {
          if (res && (res.ok || res.type === 'opaque')) c.put(req, res.clone());
          return res;
        }).catch(function () { return guardado || Response.error(); });
        return guardado || red;
      });
    })
  );
});

// ---------- Avisos (Firebase): los muestra aunque la app esté cerrada. Sólo llegan a los equipos que los activaron ----------
self.addEventListener('push', function (e) {
  var d = {}; try { d = (e.data && e.data.json()) || {}; } catch (x) {}
  d = d.data || d; if (!d.titulo) return;
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.titulo, { body: d.texto || '', tag: d.k || d.id || 't24', renotify: true, icon: 'icono-192.png', badge: 'icono-192.png', vibrate: [300, 120, 300], data: d }),
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (l) { l.forEach(function (c) { c.postMessage({ t24Aviso: d }); }); })
  ]));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close(); var d = e.notification.data || {};
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (l) {
    var c = l.filter(function (x) { return x.url.indexOf(self.registration.scope) === 0 && x.url.indexOf('/prueba/') < 0; })[0] || l[0];
    if (!c) return self.clients.openWindow('./?aviso=' + encodeURIComponent(JSON.stringify({ menu: d.menu, dep: d.dep, k: d.k })));
    c.postMessage({ t24Aviso: d, tocado: true }); return c.focus();
  }));
});
