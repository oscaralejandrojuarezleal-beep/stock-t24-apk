


(function () {
  'use strict';
  if (window.google && window.google.script && window.google.script.run) {
    window.T24_ENTORNO = 'WEB';
    return;
  }
  window.T24_ENTORNO = window.T24Android ? 'APK' : 'EXTERNO';

  
  
  var TIEMPO_MAXIMO_MS = 7 * 60 * 1000;
  var android = window.T24Android || null;

  function urlApi() {
    var u = window.T24_API_URL || '';
    if (!u && android) {
      try {
        u = android.apiUrl() || '';
      } catch (e) {}
    }
    if (!u) {
      try {
        u = localStorage.getItem('T24_API_URL') || '';
      } catch (e) {}
    }
    return u;
  }

   

  var CADA_MS = 10 * 60 * 1000;
  var ultimaConsulta = 0;

  function hoy() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  }

  function descartadaHoy(huella) {
    try {
      return localStorage.getItem('T24_APK_DESCARTE') === huella + '|' + hoy();
    } catch (e) {
      return false;
    }
  }

  function buscarVersionNueva(forzar) {
    if (!android || typeof android.buildLocal !== 'function') return;
    
    if (typeof android.revisaSolo === 'function' && android.revisaSolo()) return;
    if (navigator.onLine === false) return;
    var ahora = Date.now();
    if (!forzar && ahora - ultimaConsulta < CADA_MS) return;
    ultimaConsulta = ahora;
    llamar('T24_apiHuellaApp', [], true)
      .then(function (r) {
        if (!r || r.ok !== true || !r.huella) return;
        var local = '';
        try {
          local = android.buildLocal() || '';
        } catch (e) {}
        if (String(r.huella) !== String(local) && !descartadaHoy(String(r.huella))) mostrarBotonActualizar(String(r.huella));
      })
      .catch(function () {});
  }

   

  var botonDescartado = false;

  function mostrarBotonActualizar(build) {
    if (botonDescartado || document.getElementById('preApkActualizar')) return;
    if (!document.body) {
      document.addEventListener('DOMContentLoaded', function () {
        mostrarBotonActualizar(build);
      });
      return;
    }
    var caja = document.createElement('div');
    caja.id = 'preApkActualizar';
    caja.setAttribute('role', 'dialog');
    caja.style.cssText =
      'position:fixed;left:12px;right:12px;bottom:16px;z-index:99999;max-width:460px;margin:0 auto;' +
      'background:#fff;color:#14213d;border-radius:18px;box-shadow:0 18px 50px rgba(12,25,68,.35);' +
      'padding:14px 14px 12px;font-family:inherit;display:grid;gap:10px;border:1px solid #dbe2ef';
    caja.innerHTML =
      '<div style="display:flex;gap:10px;align-items:flex-start">' +
      '<span style="font-size:24px;line-height:1">⬆️</span>' +
      '<div><strong style="display:block;font-size:15px">Hay una versión nueva de la app</strong>' +
      '<small id="preApkActualizarTxt" style="color:#5f6e89">Mejoras y novedades. Tarda unos segundos.</small></div></div>' +
      '<div style="display:flex;gap:8px;justify-content:flex-end">' +
      '<button type="button" id="preApkDespues" style="border:1px solid #dbe2ef;background:#fff;color:#003d32;border-radius:12px;padding:10px 14px;font-weight:800">Después</button>' +
      '<button type="button" id="preApkAhora" style="border:0;background:#003d32;color:#fff;border-radius:12px;padding:10px 16px;font-weight:800">Actualizar</button>' +
      '</div>';
    document.body.appendChild(caja);
    document.getElementById('preApkDespues').onclick = function () {
      botonDescartado = true;
      try {
        localStorage.setItem('T24_APK_DESCARTE', build + '|' + hoy());
      } catch (e) {}
      caja.remove();
    };
    document.getElementById('preApkAhora').onclick = function () {
      this.disabled = true;
      this.textContent = 'Descargando…';
      document.getElementById('preApkActualizarTxt').textContent = 'No cierres la app, se reinicia sola.';
      try {
        android.actualizarApp();
      } catch (e) {
        window.T24_APK_error(e && e.message);
      }
    };
  }

  window.T24_APK_error = function (mensaje) {
    var t = document.getElementById('preApkActualizarTxt');
    var b = document.getElementById('preApkAhora');
    if (t) t.textContent = 'No se pudo actualizar: ' + (mensaje || 'error') + '. Probá más tarde.';
    if (b) {
      b.disabled = false;
      b.textContent = 'Reintentar';
    }
  };

   

  function llamarUnaVez(fn, args, silencioso, idLlamada) {
    var url = urlApi();
    if (!url) return Promise.reject(new Error('La app no tiene configurada la dirección del servidor.'));
    if (typeof navigator !== 'undefined' && navigator.onLine === false)
      return Promise.reject(new Error('Sin conexión a internet.'));

    var control = typeof AbortController === 'function' ? new AbortController() : null;
    var reloj = setTimeout(function () {
      if (control) control.abort();
    }, TIEMPO_MAXIMO_MS);

    var med = window.T24_MED, idMed = med ? med.ini(fn) : 0, medido = { ok: false };
    var cuerpo = JSON.stringify(idLlamada ? { fn: fn, args: args, id: idLlamada } : { fn: fn, args: args });
    medido.env = cuerpo.length;
    return fetch(url, {
      method: 'POST',
      
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: cuerpo,
      redirect: 'follow',
      signal: control ? control.signal : undefined
    })
      .then(function (res) {
        if (!res.ok) throw new Error('Servidor respondió ' + res.status);
        return res.text();
      })
      .then(function (texto) {
        var data;
        medido.rec = texto.length; medido.txt = texto;
        try {
          data = JSON.parse(texto);
        } catch (e) {
          throw new Error('Respuesta inválida del servidor.');
        }
        if (data && data.ms >= 0) medido.srv = data.ms;
        if (!data || data.ok !== true) throw new Error((data && data.error) || 'Error del servidor.');
        medido.ok = true;
        return data.r;
      })
      .catch(function (err) {
        if (err && err.name === 'AbortError') { var ab = new Error('El servidor tardó demasiado en responder.'); ab.t24Abortado = true; throw ab; }
        throw err instanceof Error ? err : new Error(String(err));
      })
      .then(
        function (r) {
          clearTimeout(reloj);
          if (med) med.fin(idMed, medido);
          return r;
        },
        function (e) {
          clearTimeout(reloj);
          if (med) med.fin(idMed, medido);
          throw e;
        }
      );
  }

  

  var SIN_RECUPERO_ = { T24_apiResultado: 1, T24_apiHuellaApp: 1, T24_apiAppApk: 1, T24_apiRegistrarErroresApk: 1, obtenerEstadoGlobalT24App: 1, aeViajesApp: 1, aeEstadoApp: 1, aeListaApp: 1, aeAsignarApp: 1, aeEquipoApp: 1 }; 
  function esCorteDeRed_(e) {
    if (!e || e.t24Abortado) return false;
    var m = String(e.message || e);
    return e.name === 'TypeError' || /failed to fetch|networkerror|network request failed|load failed/i.test(m);
  }
  function recuperarResultado_(id, errorOriginal, inicio) {
    var limite = inicio + TIEMPO_MAXIMO_MS, desconocidos = 0;
    return new Promise(function (resolver, rechazar) {
      function intentar() {
        if (Date.now() > limite) return rechazar(errorOriginal);
        llamarUnaVez('T24_apiResultado', [id], true).then(function (r) {
          r = r || {};
          if (r.estado === 'LISTO') {
            var s = r.salida || {};
            if (s.ok === true) return resolver(s.r === undefined ? null : s.r);
            return rechazar(new Error(s.error || 'Error del servidor.'));
          }
          if (r.estado === 'GRANDE') return rechazar(new Error('Se cortó la conexión, pero el servidor terminó. Actualizá la pantalla para ver el resultado.'));
          if (r.estado === 'DESCONOCIDO' && ++desconocidos >= 4) return rechazar(errorOriginal);
          setTimeout(intentar, 4000);
        }, function () { setTimeout(intentar, 5000); });
      }
      setTimeout(intentar, 2500);
    });
  }
  function llamar(fn, args, silencioso) {
    if (SIN_RECUPERO_[fn]) return llamarUnaVez(fn, args, silencioso, '');
    var id = Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
    var inicio = Date.now();
    return llamarUnaVez(fn, args, silencioso, id).catch(function (e) {
      if (!esCorteDeRed_(e)) throw e;
      return recuperarResultado_(id, e, inicio);
    });
  }

  
  function corredor(ok, falla, usuario) {
    return new Proxy(
      {},
      {
        get: function (_, nombre) {
          if (nombre === 'withSuccessHandler')
            return function (f) {
              return corredor(f, falla, usuario);
            };
          if (nombre === 'withFailureHandler')
            return function (f) {
              return corredor(ok, f, usuario);
            };
          if (nombre === 'withUserObject')
            return function (u) {
              return corredor(ok, falla, u);
            };
          if (typeof nombre !== 'string' || nombre === 'then') return undefined;
          return function () {
            var args = Array.prototype.slice.call(arguments);
            llamar(nombre, args).then(
              function (r) {
                if (typeof ok !== 'function') return;
                try {
                  ok(r, usuario);
                } catch (e) {
                  avisarErrorApk('Al procesar ' + nombre, e);
                }
              },
              function (e) {
                if (typeof falla === 'function') {
                  try {
                    falla(e, usuario);
                  } catch (e2) {
                    avisarErrorApk('Al manejar el error de ' + nombre, e2);
                  }
                } else {
                  console.error('[APK ' + nombre + ']', e);
                  avisarErrorApk('Servidor (' + nombre + ')', e);
                }
              }
            );
          };
        }
      }
    );
  }

  window.google = window.google || {};
  window.google.script = window.google.script || {};
  Object.defineProperty(window.google.script, 'run', {
    configurable: true,
    get: function () {
      return corredor(null, null, undefined);
    }
  });

  
  window.T24_llamarServidor = function (fn, args) {
    return llamar(fn, args);
  };

  

  var erroresMostrados = 0;
  var erroresPorEnviar = [];
  var envioProgramado = null;
  
  function enviarErrores() {
    envioProgramado = null;
    if (!erroresPorEnviar.length) return;
    var lote = erroresPorEnviar.splice(0, 20);
    llamar('T24_apiRegistrarErroresApk', [lote], true).catch(function () {});
  }
  function avisarErrorApk(donde, e) {
    var msg = String((e && (e.message || e.reason)) || e || 'error');
    try {
      console.error('[APK] ' + donde + ': ' + msg, e);
    } catch (x) {}
    if (String(donde).indexOf('T24_apiRegistrarErroresApk') === -1 && erroresPorEnviar.length < 40) {
      var quien = '';
      try {
        quien = (JSON.parse(localStorage.getItem('T24_USUARIO_ACTIVO') || '{}').clave || '') + '';
      } catch (x) {}
      erroresPorEnviar.push({
        cuando: new Date().toISOString(),
        donde: String(donde).slice(0, 120),
        error: msg.slice(0, 400),
        pila: String((e && e.stack) || '').slice(0, 600),
        usuario: quien.slice(0, 30),
        seccion: String(location.hash || '').slice(0, 60),
        equipo: (navigator.userAgent || '').slice(0, 120)
      });
      if (!envioProgramado) envioProgramado = setTimeout(enviarErrores, 4000);
    }
    if (erroresMostrados >= 3 || !document.body) return;
    erroresMostrados++;
    var d = document.createElement('div');
    d.style.cssText =
      'position:fixed;left:10px;right:10px;bottom:' + (10 + (erroresMostrados - 1) * 64) + 'px;z-index:100000;' +
      'background:#b42318;color:#fff;border-radius:12px;padding:10px 12px;font:13px/1.35 system-ui,sans-serif;' +
      'box-shadow:0 8px 24px rgba(0,0,0,.3);max-width:520px;margin:0 auto;word-break:break-word';
    d.textContent = 'Error en la app · ' + donde + ': ' + msg.slice(0, 220);
    d.onclick = function () {
      d.remove();
    };
    document.body.appendChild(d);
  }
  window.T24_APK_avisarError = avisarErrorApk;
  window.addEventListener('error', function (ev) {
    if (!ev || !ev.message) return; 
    
    if (/ResizeObserver loop|^Script error\.?$/i.test(String(ev.message))) return;
    avisarErrorApk((ev.filename ? 'línea ' + ev.lineno : 'script'), ev.error || ev.message);
  });
  window.addEventListener('unhandledrejection', function (ev) {
    avisarErrorApk('promesa', ev && ev.reason);
  });

  

  var manejadorHistorial = null;
  function ubicacion() {
    var hash = String(location.hash || '').replace(/^#/, '');
    return { hash: hash, parameter: {}, parameters: {} };
  }
  window.google.script.history = {
    push: function (estado, params, hash) {
      try {
        history.pushState(estado, '', hash ? '#' + hash : location.href);
      } catch (e) {}
    },
    replace: function (estado, params, hash) {
      try {
        history.replaceState(estado, '', hash ? '#' + hash : location.href);
      } catch (e) {}
    },
    setChangeHandler: function (f) {
      manejadorHistorial = typeof f === 'function' ? f : null;
    }
  };
  window.addEventListener('popstate', function (ev) {
    if (!manejadorHistorial) return;
    try {
      manejadorHistorial({ state: ev.state, location: ubicacion() });
    } catch (e) {
      avisarErrorApk('al volver atrás', e);
    }
  });
  window.google.script.url = {
    getLocation: function (cb) {
      if (typeof cb === 'function') setTimeout(function () { cb(ubicacion()); }, 0);
    }
  };

  


  function blobABase64(blob) {
    return new Promise(function (resolve, reject) {
      var lector = new FileReader();
      lector.onload = function () {
        resolve(String(lector.result || '').split(',')[1] || '');
      };
      lector.onerror = function () {
        reject(lector.error || new Error('No se pudo leer el archivo.'));
      };
      lector.readAsDataURL(blob);
    });
  }

  function definir(obj, nombre, valor) {
    try {
      Object.defineProperty(obj, nombre, { configurable: true, writable: true, value: valor });
    } catch (e) {
      try {
        obj[nombre] = valor;
      } catch (e2) {}
    }
  }

  if (android && typeof android.compartir === 'function') {
    definir(navigator, 'canShare', function (datos) {
      return !!datos;
    });
    definir(navigator, 'share', function (datos) {
      datos = datos || {};
      var archivos = Array.prototype.slice.call(datos.files || []);
      return Promise.all(
        archivos.map(function (f) {
          return blobABase64(f).then(function (b64) {
            return { name: f.name || 'imagen.png', type: f.type || 'application/octet-stream', b64: b64 };
          });
        })
      ).then(function (lista) {
        android.compartir(
          JSON.stringify({ title: datos.title || '', text: datos.text || '', url: datos.url || '', files: lista })
        );
      });
    });
  }

  
  function descargarEnlace(a) {
    var href = a.getAttribute('href') || '';
    if (!/^(blob:|data:)/i.test(href) || !android || typeof android.guardarArchivo !== 'function') return false;
    var nombre = a.getAttribute('download') || 'archivo';
    fetch(href)
      .then(function (r) {
        return r.blob();
      })
      .then(function (blob) {
        return blobABase64(blob).then(function (b64) {
          android.guardarArchivo(nombre, blob.type || 'application/octet-stream', b64);
        });
      })
      .catch(function (e) {
        console.error('[APK descarga]', e);
      });
    return true;
  }
  var clickOriginal = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.hasAttribute('download') && descargarEnlace(this)) return;
    return clickOriginal.apply(this, arguments);
  };
  
  var despacharOriginal = HTMLAnchorElement.prototype.dispatchEvent;
  HTMLAnchorElement.prototype.dispatchEvent = function (ev) {
    if (ev && ev.type === 'click' && this.hasAttribute('download') && descargarEnlace(this)) return false;
    return despacharOriginal.apply(this, arguments);
  };
  document.addEventListener(
    'click',
    function (ev) {
      var a = ev.target && ev.target.closest ? ev.target.closest('a[download]') : null;
      if (a && descargarEnlace(a)) ev.preventDefault();
    },
    true
  );

  
  if (android && typeof android.imprimir === 'function') {
    window.print = function () {
      android.imprimir(document.title || 'Stock T24');
    };
    
    var abrirOriginal = window.open;
    window.open = function (url) {
      
      if (url && /^(blob:|data:)/i.test(String(url))) {
        var a = document.createElement('a');
        a.href = String(url);
        a.setAttribute('download', 'T24-' + Date.now() + (/pdf/i.test(String(url)) ? '.pdf' : ''));
        descargarEnlace(a);
        return null;
      }
      if (url && url !== 'about:blank') return abrirOriginal.apply(window, arguments);
      var partes = [];
      var doc = {
        title: '',
        open: function () {
          partes = [];
          return doc;
        },
        write: function () {
          partes.push(Array.prototype.join.call(arguments, ''));
        },
        writeln: function () {
          partes.push(Array.prototype.join.call(arguments, '') + '\n');
        },
        close: function () {}
      };
      var ventana = {
        document: doc,
        closed: false,
        focus: function () {},
        blur: function () {},
        addEventListener: function () {},
        removeEventListener: function () {},
        close: function () {
          ventana.closed = true;
        },
        print: function () {
          android.imprimirHtml(partes.join(''), doc.title || document.title || 'Stock T24');
        }
      };
      return ventana;
    };
  }

  

  var ultimoReintentoPrecarga = 0;
  function retomarPrecarga() {
    try {
      if (navigator.onLine === false || document.visibilityState === 'hidden') return;
      if (typeof window.t24PrecargarVisualesInicio_ !== 'function' || !window.usuarioActivo) return;
      var r = window.T24_PRECARGA_COMUN_RESULTADO_ || {};
      var fallo = Object.keys(r).some(function (k) {
        return r[k] && r[k].ok === false;
      });
      if (!fallo || Date.now() - ultimoReintentoPrecarga < 60000) return;
      ultimoReintentoPrecarga = Date.now();
      window.T24_PRECARGA_INICIO_CLAVE_ = '';
      Promise.resolve(window.t24PrecargarVisualesInicio_(false)).catch(function () {});
    } catch (e) {}
  }
  window.addEventListener('online', function () {
    setTimeout(retomarPrecarga, 4000);
  });
  setInterval(retomarPrecarga, 3 * 60 * 1000);

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      buscarVersionNueva(false);
      setTimeout(retomarPrecarga, 3000);
    }
  });
  
  setTimeout(function () {
    buscarVersionNueva(true);
  }, 8000);
  setInterval(function () {
    if (document.visibilityState === 'visible') buscarVersionNueva(false);
  }, CADA_MS);
})();

