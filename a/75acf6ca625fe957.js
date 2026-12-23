
/* 14/12/2026 · Cuadro "Guardando… / ✓ Listo" para cualquier botón que guarde en el servidor.
   - Aparece solo si tocaste un botón hace menos de 3 s y esa acción llama al servidor para guardar,
     enviar, eliminar, etc. Las cargas y sincronizaciones automáticas no lo muestran.
   - Mientras guarda, el botón tocado queda bloqueado (no se registra dos veces).
   - Termina en "✓ Listo" o en "No se pudo …" con el motivo. Si tarda más de 30 s, avisa y libera el botón. */
(function () {
  if (window.__t24Guardando) return;
  window.__t24Guardando = true;
  var CFG = window.T24_GUARDANDO_CFG || {};
  var VERBOS = /(guardar|crear|registrar|enviar|eliminar|borrar|anular|marcar|subir|confirmar|cerrar|aprobar|mover|asignar|editar|corregir|agregar|modificar|reemplazar|bloquear|desbloquear|cambiar|responder|validar|devolver|desactivar|activar|publicar|reset|quitar|cargar)/i;
  var EXCLUIR = /(error|log|ping|latido|heartbeat|sincroniz|sync|global|borrador|revision|manifest|obtener|leer|listar|consultar|buscar|traer|descargar|precarga|estado|huella|session|sesion|login|boot)/i;
  var ultimoToque = 0, ultimoBoton = null, activos = 0, caja = null, timerOcultar = null;

  document.addEventListener('click', function (ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('button,[role="button"],a.btn,input[type="submit"],input[type="button"]') : null;
    if (!b) return;
    ultimoToque = Date.now();
    ultimoBoton = b;
  }, true);

  function texto(nombre) {
    if (/(eliminar|borrar|quitar)/i.test(nombre)) return 'Eliminando…';
    if (/anular/i.test(nombre)) return 'Anulando…';
    if (/enviar/i.test(nombre)) return 'Enviando…';
    if (/subir|cargar/i.test(nombre)) return 'Subiendo…';
    return 'Guardando…';
  }
  function asegurarCaja() {
    if (caja && document.body.contains(caja)) return caja;
    caja = document.createElement('div');
    caja.id = 't24Guardando';
    caja.setAttribute('role', 'status');
    caja.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:2147483000;min-width:200px;max-width:88vw;' +
      'background:#1f2937;color:#fff;border-radius:14px;padding:12px 16px;font:600 14px/1.3 system-ui,Arial,sans-serif;' +
      'box-shadow:0 8px 28px rgba(0,0,0,.28);display:none;align-items:center;gap:10px;transition:background .2s';
    caja.innerHTML = '<span class="t24gIcono" style="width:18px;height:18px;flex:0 0 18px;border-radius:50%;border:3px solid rgba(255,255,255,.35);border-top-color:#fff;animation:t24gGira .8s linear infinite;box-sizing:border-box"></span>' +
      '<span class="t24gTexto"></span>';
    var st = document.createElement('style');
    st.textContent = '@keyframes t24gGira{to{transform:rotate(360deg)}}';
    document.head.appendChild(st);
    document.body.appendChild(caja);
    return caja;
  }
  function mostrar(msg) {
    var c = asegurarCaja();
    clearTimeout(timerOcultar);
    c.style.background = '#1f2937';
    var ic = c.querySelector('.t24gIcono');
    ic.textContent = ''; ic.style.border = '3px solid rgba(255,255,255,.35)'; ic.style.borderTopColor = '#fff'; ic.style.animation = 't24gGira .8s linear infinite';
    c.querySelector('.t24gTexto').textContent = msg;
    c.style.display = 'flex';
  }
  function terminar(ok, msg, ms) {
    var c = asegurarCaja();
    clearTimeout(timerOcultar);
    c.style.background = ok ? '#15803d' : '#b42318';
    var ic = c.querySelector('.t24gIcono');
    ic.style.animation = 'none'; ic.style.border = 'none'; ic.textContent = ok ? '✓' : '!';
    ic.style.cssText += ';display:flex;align-items:center;justify-content:center;font-size:18px';
    c.querySelector('.t24gTexto').textContent = msg;
    c.style.display = 'flex';
    timerOcultar = setTimeout(function () { if (activos <= 0) c.style.display = 'none'; }, ms || (ok ? 1300 : 3500));
  }
  function nombreLlamada(fn, args) {
    if (typeof CFG.nombre === 'function') { try { return CFG.nombre(fn, args) || fn; } catch (e) {} }
    return fn;
  }
  function decidir(fn, args) {
    if (Date.now() - ultimoToque > 3000) return null;
    if (CFG.omitir && CFG.omitir.test(fn)) return null;
    var nombre = nombreLlamada(fn, args);
    if (!VERBOS.test(nombre) || EXCLUIR.test(nombre.replace(VERBOS, ''))) return null;
    var boton = ultimoBoton, bloqueado = false;
    ultimoToque = 0; // un toque = una indicación
    if (boton && !boton.disabled && 'disabled' in boton) { boton.disabled = true; bloqueado = true; }
    activos++;
    mostrar(texto(nombre));
    var cerrado = false;
    var liberar = function () { if (bloqueado && boton) { boton.disabled = false; bloqueado = false; } };
    var guardia = setTimeout(function () {
      if (cerrado) return;
      cerrado = true; activos = Math.max(0, activos - 1); liberar();
      terminar(true, 'Sigue en proceso, revisá en un momento.', 4000);
    }, 30000);
    return {
      fin: function (r) {
        if (cerrado) return; cerrado = true; clearTimeout(guardia); activos = Math.max(0, activos - 1); liberar();
        var mal = r && typeof r === 'object' && (String(r.status || '').toUpperCase() === 'ERROR' || r.ok === false || r.success === false);
        if (mal) terminar(false, 'No se pudo: ' + String(r.message || r.error || 'error').slice(0, 140));
        else terminar(true, 'Listo');
      },
      error: function (e) {
        if (cerrado) return; cerrado = true; clearTimeout(guardia); activos = Math.max(0, activos - 1); liberar();
        terminar(false, 'No se pudo: ' + String((e && e.message) || e || 'error').slice(0, 140));
      }
    };
  }
  function envolver(base) {
    function crear(s, f, u) {
      return new Proxy({}, {
        get: function (_t, prop) {
          if (prop === 'withSuccessHandler') return function (h) { return crear(h, f, u); };
          if (prop === 'withFailureHandler') return function (h) { return crear(s, h, u); };
          if (prop === 'withUserObject') return function (x) { return crear(s, f, x); };
          if (typeof prop !== 'string') return undefined;
          if (prop.indexOf('__') === 0) return base[prop];
          return function () {
            var args = Array.prototype.slice.call(arguments), ind = null;
            try { ind = decidir(prop, args); } catch (e) { ind = null; }
            var s2 = s, f2 = f;
            if (ind) {
              s2 = function (r, uo) { try { ind.fin(r); } catch (e) {} if (s) return s(r, uo); };
              f2 = function (e, uo) { try { ind.error(e); } catch (x) {} if (f) return f(e, uo); };
            }
            var o = base;
            if (s2) o = o.withSuccessHandler(s2);
            if (f2) o = o.withFailureHandler(f2);
            if (u !== undefined) o = o.withUserObject(u);
            return o[prop].apply(o, args);
          };
        }
      });
    }
    return crear(null, null, undefined);
  }
  var intentos = 0;
  (function instalar() {
    if (!window.google || !google.script || !google.script.run || typeof Proxy === 'undefined') { if (intentos++ < 300) setTimeout(instalar, 200); return; }
    if (window.__t24GuardandoInstalado) return;
    window.__t24GuardandoInstalado = true;
    var nuevo = envolver(google.script.run);
    try { Object.defineProperty(google.script, 'run', { configurable: true, get: function () { return nuevo; } }); }
    catch (e) { try { google.script.run = nuevo; } catch (e2) {} }
  })();
})();

