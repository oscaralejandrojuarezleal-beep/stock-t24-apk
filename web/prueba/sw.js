/* Guarda la prueba en el equipo: abre lo guardado al instante y deja lista por detrás la versión nueva.
   Sólo se ocupa de /prueba/ y sólo toca sus propios guardados. Los pedidos a Apps Script nunca se guardan. */
var C = 'prueba-app', X = 'prueba-externos', B = new URL('./', self.location).href, FIJOS = /^https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|cdn\.sheetjs\.com|unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
var enCurso = null;
function actualizar() {
  return enCurso || (enCurso = (async function () {
    var c = await caches.open(C), r = await fetch(B + 'version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
    var v = await r.json(), ya = await c.match(B + 'version.json'), antes = ya ? (await ya.json()).build : '';
    if (antes === v.build) return;
    var faltan = []; for (var p of v.partes) if (!(await c.match(B + p))) faltan.push(p);
    async function hilo() { while (faltan.length) { var p = faltan.pop(), x = await fetch(B + p); if (!x.ok) throw new Error('Falta ' + p); await c.put(B + p, x); } }
    await Promise.all([hilo(), hilo(), hilo(), hilo(), hilo(), hilo()]);
    var h = await fetch(B + 'index.html?b=' + v.build, { cache: 'no-store' }), t = await h.text();
    if (!h.ok || t.indexOf('T24_PRUEBA_BUILD="' + v.build + '"') < 0) return; // GitHub todavía reparte la anterior: queda para la próxima
    await c.put(B, new Response(t, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
    await c.put(B + 'version.json', new Response(JSON.stringify(v)));
    var vivas = {}; v.partes.forEach(function (p) { vivas[B + p] = 1; });
    for (var k of await c.keys()) if (k.url.indexOf(B + 'p/') === 0 && !vivas[k.url]) await c.delete(k);
    if (antes) (await self.clients.matchAll()).forEach(function (w) { w.postMessage({ t24: 'nueva', build: v.build }); });
  })().catch(function () {}).then(function () { enCurso = null; }));
}
async function nueva() {
  var c = await caches.open(C), r = await fetch(B + 'nueva/index.html?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw new Error('nueva ' + r.status);
  var t = await r.text(), l = Array.from(new Set(t.match(/v\/[0-9a-f]+\/[\w.\/-]+/g) || [])).map(function (p) { return B + 'nueva/' + p; });
  await Promise.all(l.map(async function (p) { if (await c.match(p)) return; var x = await fetch(p); if (!x.ok) throw new Error('Falta ' + p); await c.put(p, x); }));
  await c.put(B + 'nueva/', new Response(t, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
  return t;
}
self.addEventListener('message', function (e) { if (e.data === 'revisar') e.waitUntil(actualizar()); });
self.addEventListener('fetch', function (e) {
  var q = e.request; if (q.method !== 'GET') return; var u = q.url.split(/[?#]/)[0];
  if (u === B || u === B + 'index.html') { e.waitUntil(actualizar()); e.respondWith(caches.open(C).then(function (c) { return c.match(B); }).then(function (r) { return r || fetch(q); })); return; }
  if (u.indexOf(B + 'p/') === 0 || u.indexOf(B + 'img/') === 0) { e.respondWith(caches.open(C).then(function (c) { return c.match(u).then(function (r) { return r || fetch(q).then(function (x) { if (x.ok) c.put(u, x.clone()); return x; }); }); })); return; }
  // App nueva: abre lo guardado y trae la versión siguiente entera antes de cambiarla.
  if (u.indexOf(B + 'nueva/v/') === 0) { e.respondWith(caches.open(C).then(function (c) { return c.match(u).then(function (r) { return r || fetch(q).then(function (x) { if (x.ok) c.put(u, x.clone()); return x; }); }); })); return; }
  if (u === B + 'nueva/' || u === B + 'nueva/index.html') { var N = nueva(); e.waitUntil(N.catch(function () {})); e.respondWith(caches.open(C).then(function (c) { return c.match(B + 'nueva/'); }).then(function (r) { return r || N.then(function (t) { return new Response(t, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }); }).catch(function () { return fetch(q); }); })); return; }
  if (u.indexOf(B) === 0) { e.respondWith(fetch(q).then(function (x) { if (x.ok) { var y = x.clone(); caches.open(C).then(function (c) { c.put(u, y); }); } return x; }).catch(function () { return caches.open(C).then(function (c) { return c.match(u); }).then(function (r) { return r || Response.error(); }); })); return; }
  if (FIJOS.test(q.url)) e.respondWith(caches.open(X).then(function (c) { return c.match(q.url).then(function (r) { return r || fetch(q).then(function (x) { if (x.ok || x.type === 'opaque') c.put(q.url, x.clone()); return x; }); }); }));
});
