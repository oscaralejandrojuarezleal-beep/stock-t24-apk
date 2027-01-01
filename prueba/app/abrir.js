// Abre la app nueva desde la clásica (web o APK). Lo carga el botón «Nueva», que ven todos los usuarios (01/01/2027).
// En la APK los links se van a Chrome: por eso se dibuja acá mismo, en un marco del mismo origen, con la sesión ya abierta.
(function () {
  'use strict';
  var BASE = 'https://oscaralejandrojuarezleal-beep.github.io/stock-t24-apk/prueba/app/', P = 'PRUEBA_RO|', yo = document.currentScript, ov = window.T24_NUEVA_BASE;
  if (ov) BASE = ov;
  var u = window.usuarioActivo || {};
  var HAY = !!String(u.clave || u.usuario || '').trim();
  if (!HAY && !window.T24_ENTRA_NUEVA) return; // sin sesión solo la abre la entrada, para ingresar por el portón
  var tema = yo && yo.getAttribute('data-tema') === 'claro' ? 'claro' : 'oscuro';
  function sesion() {
    try {
      localStorage.setItem(P + '__inicio', '1'); var eq = u._deviceId || localStorage.getItem('T24_DEVICE_ID'); if (eq) localStorage.setItem(P + 'T24_DEVICE_ID', eq);
      if (HAY) {
        localStorage.removeItem(P + 'T24_SALIO'); localStorage.removeItem(P + 'T24_APP_USUARIO'); sessionStorage.removeItem(P + 'T24_APP_USUARIO');
        // Si en la clásica no marcó «recordar», en la nueva tampoco queda
        if (localStorage.getItem('T24_USUARIO_ACTIVO')) localStorage.setItem(P + 'T24_USUARIO_ACTIVO', JSON.stringify(u));
        else { localStorage.removeItem(P + 'T24_USUARIO_ACTIVO'); sessionStorage.setItem(P + 'T24_APP_USUARIO', JSON.stringify(Object.assign({}, u, { _sinRec: 1, _hasta: Date.now() + 864e5 }))); }
      }
      localStorage.setItem(P + 'T24_MUESTRA_TEMA', tema);
    } catch (e) {}
  }
  function avisar(t) { if (typeof window.t24Toast === 'function') window.t24Toast(t); else alert(t); }
  sesion();
  var apk = !!window.T24Android || window.T24_NUEVA_MARCO;
  if (!apk) { if (BASE.indexOf(location.origin + '/') === 0) location.href = BASE; else window.open(BASE, '_blank'); return; }
  if (document.getElementById('t24NuevaMarco')) return;
  // Marca de «la nueva está abierta»: si la app se recarga para actualizarse, la clásica la ve y vuelve a abrir la nueva sola.
  var KM = 'T24_NUEVA_ABIERTA', reinicio = window.T24_NUEVA_LISTA || '', auto = yo && yo.getAttribute('data-auto') === '1';
  window.T24_NUEVA_LISTA = '';
  function marca(si) { try { if (si) localStorage.setItem(KM, JSON.stringify({ t: Date.now(), tema: tema })); else localStorage.removeItem(KM); } catch (e) {} }
  function destapa() { var t = document.getElementById('t24NuevaTapa'); if (t) t.remove(); }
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
  function texto(u) { if (navigator.onLine === false) return Promise.reject(0); return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.text(); }); }
  function bajar(c) { return texto(BASE + '?a=' + Date.now()).then(function (h) { if (h.indexOf('T24_REAL=1') < 0) throw 0; if (c) c.put(LL, new Response(h)).catch(function () {}); return h; }); }
  (reinicio ? Promise.resolve(reinicio) : CA.then(function (c) {
    return (c ? c.match(LL).then(function (r) { return r ? r.text() : ''; }).catch(function () { return ''; }) : Promise.resolve('')).then(function (g) {
      if (!g) return bajar(c);
      var v = (g.match(/window\.MV="([^"]*)"/) || [])[1];
      // Si la señal es lenta se abre la guardada, pero la revisión sigue: cuando llega la nueva queda guardada y se ofrece actualizar.
      var pide = texto(BASE + 'version.txt?a=' + Date.now()).then(function (n) { return n.trim() === v ? g : bajar(c); }), yaVieja = 0;
      pide.then(function (h) { if (yaVieja && h !== g) window.T24_NUEVA_OTRA = (h.match(/window\.MV="([^"]*)"/) || [])[1]; }).catch(function () {});
      return tarde(pide, 2000).catch(function () { yaVieja = 1; return g; });
    });
  })).then(function (h) {
    h = h.replace(/(src|href)="([\w-]+\.(?:js|css|woff2|png|svg)[^"]*)"/g, '$1="' + BASE + '$2"').replace(/url\(([\w-]+\.woff2)\)/g, 'url(' + BASE + '$1)')
      .replace(/window\.MV="[^"]*"/, 'window.MV="";window.MVV="' + ((h.match(/window\.MV="([^"]*)"/) || [])[1] || '') + '";window.T24_EN_APP=1;' + (reinicio || auto ? 'window.T24_REINICIO=1;' : '') + 'parent.T24_NUEVA_PUENTE(window)')
      .replace(/window\.T24_PRUEBA_BASE=location[^<]*?(?=<\/script>)/, 'window.T24_PRUEBA_BASE=' + JSON.stringify(BASE.replace(/app\/$/, '')));
    var m = document.createElement('iframe'), so = document.body.style.overflow; m.id = 't24NuevaMarco'; m.title = 'Stock T24, app nueva'; m.allow = 'clipboard-write; web-share; fullscreen';
    m.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:2147483600;background:#06120d';
    window.T24_NUEVA_PUENTE = puente;
    // «Atrás» de Android: vuelve dentro de la app nueva; desde el primer menú vuelve a la clásica
    var act = '#inicio', sid = Date.now();
    function atras(e) {
      e.stopImmediatePropagation(); var h = e.state && e.state.t24s === sid && e.state.t24n, w = m.contentWindow;
      if (w.T24_ATRAS && !w.T24_ATRAS(h || '#inicio')) return window.history.pushState({ t24n: act }, '');
      act = h || '#inicio';
      // En el primer menú, «atrás» avisa; tocándolo otra vez enseguida, Android cierra la app
      if (!h) { if (w.avisar) w.avisar('Tocá atrás otra vez para salir'); setTimeout(function () { if (m.isConnected) window.history.pushState({ t24n: act }, ''); }, 2500); }
    }
    window.addEventListener('popstate', atras, true);
    var ps = window.history.pushState; window.history.pushState = function (s) { if (s && s.t24n) { act = s.t24n; s.t24s = sid; } return ps.apply(this, arguments); };
    window.history.pushState({ t24n: '#inicio' }, '');
    var late = setInterval(function () { marca(1); }, 4000), alIrse = function () { marca(1); }; marca(1); window.addEventListener('pagehide', alIrse);
    function sacar() { clearInterval(late); window.removeEventListener('pagehide', alIrse); window.removeEventListener('popstate', atras, true); delete window.history.pushState; document.body.style.overflow = so; m.remove(); }
    window.T24_NUEVA_CERRAR = function () { sacar(); marca(0); if (window.t24NuevaCerro_) setTimeout(window.t24NuevaCerro_, 0); };
    // Actualizar = reiniciar la nueva. Lo que está en pantalla no se saca hasta tener la versión nueva entera bajada; si no baja, se sigue como estaba.
    window.T24_NUEVA_REABRIR = function () {
      return CA.then(function (c) {
        return Promise.all([tarde(bajar(c), 60000), tarde(texto(BASE + 'abrir.js?a=' + Date.now()), 60000)]);
      }).then(function (r) {
        if (r[1].indexOf('t24NuevaMarco') < 0) throw 0;
        try { localStorage.setItem('T24_ABRIR_NUEVA', r[1]); } catch (e) {}
        sacar(); window.T24_NUEVA_OTRA = ''; window.T24_NUEVA_LISTA = r[0];
        var x = document.createElement('script'); x.setAttribute('data-tema', tema); x.textContent = r[1]; document.head.appendChild(x); x.remove(); return true;
      }).catch(function () { return false; });
    };
    document.body.appendChild(m); document.body.style.overflow = 'hidden';
    var d = m.contentDocument; d.open(); d.write(h); d.close(); destapa();
  }).catch(function () { destapa(); marca(0); if (window.t24NuevaFallo_) return window.t24NuevaFallo_(); avisar('No se pudo abrir la app nueva. Revisá la señal y probá de nuevo.'); });
})();
