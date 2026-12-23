/* La copia de prueba de la clásica se sacó el 23/12/2026: esto borra lo que había guardado en los equipos y se da de baja solo. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(Promise.all(['prueba-app', 'prueba-externos'].map(function (n) { return caches.delete(n); })).then(function () { return self.registration.unregister(); })); });
