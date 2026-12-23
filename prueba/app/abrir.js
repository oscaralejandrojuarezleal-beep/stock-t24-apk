// Abre la app nueva desde la clásica (web o APK). Lo carga el botón «Nueva», que solo ve ADMIN.
// En la APK los links se van a Chrome: por eso se dibuja acá mismo, en un marco del mismo origen, con la sesión ya abierta.
(function () {
  'use strict';
  var BASE = 'https://oscaralejandrojuarezleal-beep.github.io/stock-t24-apk/prueba/app/', P = 'PRUEBA_RO|', yo = document.currentScript, ov = window.T24_NUEVA_BASE;
  if (ov) BASE = ov;
  var u = window.usuarioActivo || {};
  if (String(u.clave || u.usuario || '').trim().toUpperCase() !== 'ADMIN') return;
  var tema = yo && yo.getAttribute('data-tema') === 'claro' ? 'claro' : 'oscuro';
  function sesion() {
    try {
      localStorage.setItem(P + '__inicio', '1'); localStorage.setItem(P + 'T24_USUARIO_ACTIVO', JSON.stringify(u)); localStorage.removeItem(P + 'T24_APP_USUARIO');
      if (u._deviceId) localStorage.setItem(P + 'T24_DEVICE_ID', u._deviceId); localStorage.setItem(P + 'T24_MUESTRA_TEMA', tema);
    } catch (e) {}
  }
  function avisar(t) { if (typeof window.t24Toast === 'function') window.t24Toast(t); else alert(t); }
  sesion();
  var apk = !!window.T24Android || window.T24_NUEVA_MARCO;
  if (!apk) { if (BASE.indexOf(location.origin + '/') === 0) location.href = BASE; else window.open(BASE, '_blank'); return; }
  if (document.getElementById('t24NuevaMarco')) return;
  // Lo que en la APK hace Android: descargar, compartir e imprimir
  function puente(w) {
    w.history.pushState = function (a, b, h) { window.history.pushState({ t24n: h }, ''); };
    var A = w.T24Android, d = w.document; if (!A) return;
    function b64(url, ok) { w.fetch(url).then(function (r) { return r.blob(); }).then(function (b) { var f = new w.FileReader(); f.onload = function () { ok(String(f.result).split(',')[1] || '', b.type); }; f.readAsDataURL(b); }); }
    var ck = w.HTMLAnchorElement.prototype.click;
    w.HTMLAnchorElement.prototype.click = function () { var n = this.getAttribute('download'); if (n !== null && /^(blob|data):/.test(this.href)) return b64(this.href, function (x, t) { A.guardarArchivo(n || 'archivo', t || 'application/octet-stream', x); }); return ck.call(this); };
    if (!w.navigator.share && A.compartir) try { Object.defineProperty(w.navigator, 'share', { configurable: true, value: function (o) { A.compartir(JSON.stringify({ title: o.title || '', text: o.text || '', url: o.url || '' })); return Promise.resolve(); } }); } catch (e) {}
    if (A.imprimirHtml) w.print = function () {
      var L = [].slice.call(d.querySelectorAll('link[rel=stylesheet]')).map(function (l) { return w.fetch(l.href).then(function (r) { return r.text(); }); });
      Promise.all(L).then(function (C) {
        var css = [].slice.call(d.querySelectorAll('style')).map(function (s) { return s.textContent; }).concat(C).join('\n').replace(/url\(([\w-]+\.woff2)\)/g, 'url(' + BASE + '$1)'), h = d.querySelector('.ov') || d.querySelector('main');
        A.imprimirHtml('<!doctype html><html data-tema="' + d.documentElement.dataset.tema + '"><head><meta charset="utf-8"><style>' + css + '</style></head><body>' + h.outerHTML + '</body></html>', 'Stock T24');
      });
    };
  }
  // La app queda guardada en el equipo: se pregunta el número de versión (10 letras) y solo si cambió se baja de nuevo
  var LL = 'https://t24.nueva/app', CA = window.caches ? caches.open('t24-app-nueva').catch(function () { return null; }) : Promise.resolve(null);
  function tarde(p, ms) { return new Promise(function (a, b) { var t = setTimeout(function () { b(0); }, ms); p.then(function (x) { clearTimeout(t); a(x); }, function (e) { clearTimeout(t); b(e); }); }); }
  function texto(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.text(); }); }
  function bajar(c) { return texto(BASE + '?a=' + Date.now()).then(function (h) { if (h.indexOf('T24_REAL=1') < 0) throw 0; if (c) c.put(LL, new Response(h)).catch(function () {}); return h; }); }
  CA.then(function (c) {
    return (c ? c.match(LL).then(function (r) { return r ? r.text() : ''; }).catch(function () { return ''; }) : Promise.resolve('')).then(function (g) {
      if (!g) return bajar(c);
      var v = (g.match(/window\.MV="([^"]*)"/) || [])[1];
      // Si la señal es lenta se abre la guardada, pero la revisión sigue: cuando llega la nueva queda guardada y se ofrece actualizar.
      var pide = texto(BASE + 'version.txt?a=' + Date.now()).then(function (n) { return n.trim() === v ? g : bajar(c); }), yaVieja = 0;
      pide.then(function (h) { if (yaVieja && h !== g) window.T24_NUEVA_OTRA = (h.match(/window\.MV="([^"]*)"/) || [])[1]; }).catch(function () {});
      return tarde(pide, 3500).catch(function () { yaVieja = 1; return g; });
    });
  }).then(function (h) {
    h = h.replace(/(src|href)="([\w-]+\.(?:js|css|woff2|png|svg)[^"]*)"/g, '$1="' + BASE + '$2"').replace(/url\(([\w-]+\.woff2)\)/g, 'url(' + BASE + '$1)')
      .replace(/window\.MV="[^"]*"/, 'window.MV="";window.MVV="' + ((h.match(/window\.MV="([^"]*)"/) || [])[1] || '') + '";window.T24_EN_APP=1;parent.T24_NUEVA_PUENTE(window)')
      .replace(/window\.T24_PRUEBA_BASE=location[^<]*?(?=<\/script>)/, 'window.T24_PRUEBA_BASE=' + JSON.stringify(BASE.replace(/app\/$/, '')));
    var m = document.createElement('iframe'), so = document.body.style.overflow; m.id = 't24NuevaMarco'; m.title = 'Stock T24, app nueva'; m.allow = 'clipboard-write; web-share; fullscreen';
    m.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483600;background:#06120d';
    window.T24_NUEVA_PUENTE = puente;
    // «Atrás» de Android: vuelve dentro de la app nueva; desde el primer menú vuelve a la clásica
    var act = '#inicio', sid = Date.now();
    function atras(e) {
      e.stopImmediatePropagation(); var h = e.state && e.state.t24s === sid && e.state.t24n, w = m.contentWindow;
      if (w.T24_ATRAS && !w.T24_ATRAS(h || '#inicio')) return window.history.pushState({ t24n: act }, '');
      act = h || '#inicio'; if (!h) window.T24_NUEVA_CERRAR();
    }
    window.addEventListener('popstate', atras, true);
    var ps = window.history.pushState; window.history.pushState = function (s) { if (s && s.t24n) { act = s.t24n; s.t24s = sid; } return ps.apply(this, arguments); };
    window.history.pushState({ t24n: '#inicio' }, '');
    window.T24_NUEVA_CERRAR = function () { window.removeEventListener('popstate', atras, true); delete window.history.pushState; document.body.style.overflow = so; m.remove(); };
    window.T24_NUEVA_REABRIR = function () { window.T24_NUEVA_CERRAR(); var x = document.createElement('script'); x.src = BASE + 'abrir.js?a=' + Date.now(); x.setAttribute('data-tema', tema); document.head.appendChild(x); };
    document.body.appendChild(m); document.body.style.overflow = 'hidden';
    var d = m.contentDocument; d.open(); d.write(h); d.close();
  }).catch(function () { avisar('No se pudo abrir la app nueva. Revisá la señal y probá de nuevo.'); });
})();
