
let cfgDispLista_ = [];

let cfgDispLimites_ = [];

let cfgDispCargando_ = false;

let cfgDispFiltroUsuario_ = "TODOS";

let cfgDispBloqueoGeneral_ = null;

let cfgDispBloqueoCambioEnCurso_ = false;

// Temporizador de la actualización automática del panel (cada 30 s mientras Configuraciones está abierto).
let cfgDispTimer_ = null;

function iniciarAutoActualizacionDispositivos_() { if (cfgDispTimer_) { clearInterval( cfgDispTimer_ ); } cfgDispTimer_ = setInterval( function() { if ( seccionActiva !== "config" || ( typeof window.t24AppEstaEnReposo_ === "function" && window.t24AppEstaEnReposo_() ) ) { return; } /* 08/12/2026: solo si el panel está a la vista (queda plegado en "Otros ajustes") */ { const pd = document.getElementById( "panelControlDispositivos" ); if ( !pd || !pd.offsetParent ) { return; } } cargarPanelDispositivosAdmin( false ); }, 30000 ); }

function detenerAutoActualizacionDispositivos_() { if ( cfgDispTimer_ ) { clearInterval( cfgDispTimer_ ); } cfgDispTimer_ = null; }

function cargarPanelDispositivosAdmin( forzar ) { const estado = document.getElementById( "estadoControlDispositivos" ); if ( cfgDispCargando_ && forzar !== true ) { return; } const ctx = typeof t24ContextoSesionDispositivo_ === "function" ? t24ContextoSesionDispositivo_() : null; if ( !ctx || !ctx.sessionToken ) { if ( estado ) { estado.className = "alert alert-danger small"; estado.innerText = "La sesión ADMIN no tiene control de dispositivo activo."; } return; } cfgDispCargando_ = true; if ( estado ) { estado.className = "alert alert-info small"; estado.innerText = "Cargando dispositivos..."; } google.script.run .withSuccessHandler( function(res) { cfgDispCargando_ = false; if ( !res || res.status !== "OK" ) { if ( estado ) { estado.className = "alert alert-danger small"; estado.innerText = res && res.message ? res.message : "No se pudieron cargar los dispositivos."; } return; } cfgDispLista_ = res.dispositivos || []; cfgDispLimites_ = res.configs || [];

cfgDispBloqueoGeneral_ = Boolean(
  res.bloqueoGeneral &&
  res.bloqueoGeneral.activo === true
);

renderControlDispositivosAdmin_( res ); if ( estado ) { estado.className = "alert alert-success small"; estado.innerText = "Control actualizado."; } } ) .withFailureHandler( function(err) { cfgDispCargando_ = false; if ( estado ) { estado.className = "alert alert-danger small"; estado.innerText = "Error: " + ( err && err.message ? err.message : err ); } } ) .listarDispositivosAdminApp( ctx ); }

function renderControlDispositivosAdmin_( res ) { const r = res.resumen || {}; [ [ "dispKpiRegistrados", r.registrados ], [ "dispKpiActivos", r.activosAhora ], [ "dispKpiBloqueados", r.bloqueados ], [ "dispKpiRechazados", r.rechazados ] ].forEach( function(x) { const e = document.getElementById( x[0] ); if ( e ) { e.innerText = String( x[1] || 0 ); } } ); renderBloqueoGeneralAdmin_(); renderFiltroUsuariosDispositivos_(); renderLimitesDispositivosAdmin_(); renderTablaDispositivosAdmin_(); actualizarResumenFiltroUsuarioDispositivos_(); }

// ============================================================
// BLOQUEO GENERAL DE ACCESO - SOLO ADMIN
// ============================================================

function renderBloqueoGeneralAdmin_() {

  const estado = document.getElementById(
    "dispBloqueoGeneralEstado"
  );

  const btn = document.getElementById(
    "dispBloqueoGeneralBtn"
  );

  if (!estado || !btn) return;

  const activo = cfgDispBloqueoGeneral_ === true;

  estado.className =
    "small fw-bold " +
    (activo ? "text-danger" : "text-success");

  estado.innerText =
    cfgDispBloqueoGeneral_ === null
      ? "Consultando estado..."
      : activo
        ? "ACCESO RESTRINGIDO · sólo ADMIN"
        : "ACCESO HABILITADO · usuarios autorizados";

  btn.disabled =
    cfgDispBloqueoGeneral_ === null ||
    cfgDispBloqueoCambioEnCurso_;

  btn.className =
    "btn btn-sm fw-bold " +
    (activo ? "btn-success" : "btn-danger");

  btn.innerText =
    cfgDispBloqueoCambioEnCurso_
      ? "Aplicando..."
      : activo
        ? "🔓 Habilitar a todos"
        : "🔒 Bloquear no ADMIN";
}


// ============================================================
// ACTIVAR / DESACTIVAR BLOQUEO
// ============================================================

async function cambiarBloqueoGeneralAdmin_() {

  if (
    cfgDispBloqueoCambioEnCurso_ ||
    cfgDispBloqueoGeneral_ === null
  ) {
    return;
  }

  const bloquear = cfgDispBloqueoGeneral_ !== true;

  const aviso = bloquear
    ? "¿Bloquear el acceso a TODOS los usuarios que no son ADMIN?\n\n" +
      "Afecta a Campana y Escobar 2.\n\n" +
      "Las sesiones abiertas serán rechazadas en su siguiente verificación.\n\n" +
      "Los dispositivos sin conexión pueden conservar acceso local hasta reconectarse.\n\n" +
      "Revisá los trabajos pendientes antes de confirmar.\n\n" +
      "Solo ADMIN podrá ingresar."
    : "¿Volver a habilitar el acceso general?\n\n" +
      "Todos los usuarios autorizados podrán volver a ingresar.\n\n" +
      "Los dispositivos bloqueados individualmente seguirán bloqueados.";

  if (!(await t24Confirmar(aviso))) return;

  cfgDispBloqueoCambioEnCurso_ = true;

  renderBloqueoGeneralAdmin_();

  google.script.run

    .withSuccessHandler(function(res) {

      cfgDispBloqueoCambioEnCurso_ = false;

      if (!res || res.status !== "OK") {

        renderBloqueoGeneralAdmin_();

        alert(
          res && res.message
            ? res.message
            : "No se pudo cambiar el acceso general."
        );

        return;
      }

      cfgDispBloqueoGeneral_ = Boolean(
        res.bloqueoGeneral &&
        res.bloqueoGeneral.activo === true
      );

      renderBloqueoGeneralAdmin_();

      cargarPanelDispositivosAdmin(true);

    })

    .withFailureHandler(function(err) {

      cfgDispBloqueoCambioEnCurso_ = false;

      renderBloqueoGeneralAdmin_();

      alert(
        "No se pudo cambiar el bloqueo: " +
        (err && err.message ? err.message : err)
      );

    })

    .guardarBloqueoGeneralAdminApp(
      t24ContextoSesionDispositivo_(),
      bloquear
    );
}

// Opciones del filtro "Todos los usuarios" (conserva la opción elegida si sigue existiendo).
function renderFiltroUsuariosDispositivos_() { const sel = document.getElementById("dispFiltroUsuario"); if (!sel) return; const usuarios = {}; cfgDispLista_.forEach(function (d) { const u = String(d.usuario || "").trim().toUpperCase(); if (u) usuarios[u] = true; }); const lista = Object.keys(usuarios).sort(); if (cfgDispFiltroUsuario_ !== "TODOS" && !usuarios[cfgDispFiltroUsuario_]) cfgDispFiltroUsuario_ = "TODOS"; sel.innerHTML = '<option value="TODOS">Todos los usuarios</option>' + lista.map(function (u) { return '<option value="' + cfgDispEsc_(u) + '">' + cfgDispEsc_(u) + "</option>"; }).join(""); sel.value = cfgDispFiltroUsuario_; }

// Límites por usuario (hoja DISPOSITIVOS_CONFIG). Se editan acá: cantidad de equipos y si el límite se aplica
// (NO = solo se observa). El cambio rige desde el próximo ingreso del usuario. Mientras se edita, la actualización
// automática de cada 30 s no redibuja esta tabla (no borra lo que se está escribiendo).
function renderLimitesDispositivosAdmin_() { const tbody = document.getElementById("tablaLimitesDispositivos"); if (!tbody) return; if (tbody.dataset.sucio === "1" || tbody.contains(document.activeElement)) return; const conocidos = {}; cfgDispLimites_.forEach(function (c) { conocidos[String(c.usuario || "").toUpperCase()] = true; }); const sinLimite = {}; cfgDispLista_.forEach(function (d) { const u = String(d.usuario || "").trim().toUpperCase(); if (u && !conocidos[u]) sinLimite[u] = true; }); const filas = cfgDispLimites_.map(function (c, i) { return '<tr><td class="fw-bold">' + cfgDispEsc_(c.usuario) + '</td><td style="max-width:110px"><input id="dispLimN_' + i + '" type="number" min="1" max="50" step="1" class="form-control form-control-sm" value="' + cfgDispEsc_(c.limite) + '"></td><td><div class="form-check form-switch m-0"><input id="dispLimA_' + i + '" class="form-check-input" type="checkbox"' + (c.aplicar ? " checked" : "") + '><label class="form-check-label small" for="dispLimA_' + i + '">' + (c.aplicar ? "SÍ" : "NO · observar") + '</label></div></td><td><button type="button" class="btn btn-sm btn-outline-success" onclick="guardarLimiteDispositivosAdmin_(' + i + ')">💾</button></td></tr>'; }).join(""); const opciones = Object.keys(sinLimite).sort().map(function (u) { return '<option value="' + cfgDispEsc_(u) + '"></option>'; }).join(""); const nueva = '<tr class="table-light"><td><input id="dispLimNuevoU" list="dispLimNuevoLista" class="form-control form-control-sm text-uppercase" placeholder="Agregar usuario"><datalist id="dispLimNuevoLista">' + opciones + '</datalist></td><td style="max-width:110px"><input id="dispLimNuevoN" type="number" min="1" max="50" step="1" class="form-control form-control-sm" value="2"></td><td><div class="form-check form-switch m-0"><input id="dispLimNuevoA" class="form-check-input" type="checkbox" checked><label class="form-check-label small" for="dispLimNuevoA">Aplicar</label></div></td><td><button type="button" class="btn btn-sm btn-success" onclick="guardarLimiteDispositivosAdmin_(-1)">＋</button></td></tr>'; tbody.innerHTML = (filas || '<tr><td colspan="4" class="text-center text-muted">Sin límites configurados.</td></tr>') + nueva; tbody.querySelectorAll('input[type="checkbox"][id^="dispLimA_"]').forEach(function (chk) { chk.addEventListener("change", function () { const l = chk.parentNode.querySelector("label"); if (l) l.textContent = chk.checked ? "SÍ" : "NO · observar"; }); }); tbody.oninput = tbody.onchange = function () { tbody.dataset.sucio = "1"; }; }

function guardarLimiteDispositivosAdmin_(i) { const nuevo = i < 0, c = nuevo ? null : cfgDispLimites_[i]; const usuario = nuevo ? String(document.getElementById("dispLimNuevoU")?.value || "").trim().toUpperCase() : String(c && c.usuario || ""); const limite = Number(document.getElementById(nuevo ? "dispLimNuevoN" : "dispLimN_" + i)?.value); const aplicar = !!document.getElementById(nuevo ? "dispLimNuevoA" : "dispLimA_" + i)?.checked; if (!usuario) { alert("Escribí el usuario."); return; } if (!Number.isInteger(limite) || limite < 1 || limite > 50) { alert("El límite tiene que ser un número entero entre 1 y 50."); return; } google.script.run.withSuccessHandler(function (res) { if (!res || res.status !== "OK") { alert(res && res.message ? res.message : "No se pudo guardar el límite."); return; } const tb = document.getElementById("tablaLimitesDispositivos"); if (tb) { delete tb.dataset.sucio; if (tb.contains(document.activeElement)) document.activeElement.blur(); } if (typeof t24Toast === "function") t24Toast(res.message); else alert(res.message); cargarPanelDispositivosAdmin(true); }).withFailureHandler(function (err) { alert("Error: " + (err && err.message ? err.message : err)); }).guardarLimiteDispositivosAdminApp(t24ContextoSesionDispositivo_(), usuario, limite, aplicar); }

function cfgDispEsc_(v) { if (typeof escaparHtmlConfig_ === "function") return escaparHtmlConfig_(v); return String(v === null || v === undefined ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

function cambiarFiltroUsuarioDispositivos_(){const sel=document.getElementById("dispFiltroUsuario");cfgDispFiltroUsuario_=String(sel?sel.value:"TODOS").trim().toUpperCase()||"TODOS";renderTablaDispositivosAdmin_();actualizarResumenFiltroUsuarioDispositivos_();}

function actualizarResumenFiltroUsuarioDispositivos_(){const e=document.getElementById("dispResumenFiltroUsuario");if(!e)return;const lista=cfgDispLista_.filter(function(d){return cfgDispFiltroUsuario_==="TODOS"||String(d.usuario||"").trim().toUpperCase()===cfgDispFiltroUsuario_;});const abiertas=lista.filter(function(d){return d.sesionAbierta===true;}).length;const ahora=lista.filter(function(d){return d.activoAhora===true;}).length;e.innerText=lista.length+" dispositivo(s) registrados · "+abiertas+" con sesión abierta · "+ahora+" activos ahora";}

function renderTablaDispositivosAdmin_() { const tbody = document.getElementById( "tablaControlDispositivos" ); if ( !tbody ) { return; } if ( !cfgDispLista_.length ) { tbody.innerHTML = '<tr>' + '<td colspan="9" class="text-center text-muted py-3">' + "Todavía no hay dispositivos registrados." + "</td>" + "</tr>"; return; } const ctx = t24ContextoSesionDispositivo_(); let html = ""; const listaFiltrada = cfgDispLista_ .map( function(d, i) { return { d: d, i: i }; } ) .filter( function(x) { return ( cfgDispFiltroUsuario_ === "TODOS" || String(x.d.usuario || "") .trim() .toUpperCase() === cfgDispFiltroUsuario_ ); } ) .sort( function(a, b) { if ( a.d.sesionAbierta !== b.d.sesionAbierta ) { return a.d.sesionAbierta ? -1 : 1; } if ( a.d.activoAhora !== b.d.activoAhora ) { return a.d.activoAhora ? -1 : 1; } return ( Number( b.d.ultimaActividadMs || 0 ) - Number( a.d.ultimaActividadMs || 0 ) ); } ); listaFiltrada .forEach( function(item) { const d = item.d; const i = item.i; const esEste = Boolean( ctx && ctx.deviceId === d.deviceId && ctx.usuario === d.usuario ); let badge = "bg-secondary"; let txt = d.estado || "DESCONOCIDO"; if ( d.estado === "BLOQUEADO" ) { badge = "bg-danger"; } else if ( d.estado === "RECHAZADO_LIMITE" ) { badge = "bg-warning text-dark"; } else if ( d.activoAhora ) { badge = "bg-success"; txt = "ACTIVO AHORA"; } else if ( d.sesionAbierta ) { badge = "bg-info text-dark"; txt = "SESIÓN ABIERTA"; } const equipo = [ d.tipo, d.sistema, d.navegador ] .filter( Boolean ) .join( " · " ); const alias = escaparHtmlConfig_( d.alias || "" ); let badgeIdentificacion = "bg-success"; let textoIdentificacion = d.identificacion || "CONOCIDO"; let detalleIdentificacion = ""; if ( textoIdentificacion === "NUEVO" ) { badgeIdentificacion = "bg-primary"; textoIdentificacion = "NUEVO · PRIMER INGRESO"; } else if ( textoIdentificacion === "MISMO EQUIPO / OTRO USUARIO" ) { badgeIdentificacion = "bg-warning text-dark"; detalleIdentificacion = ( d.otrosUsuarios || [] ).join( ", " ); } html += "<tr>" + "<td>" + '<div class="fw-bold">' + escaparHtmlConfig_( d.usuario || "" ) + "</div>" + '<div class="small text-muted">' + escaparHtmlConfig_( d.deposito || "" ) + "</div>" + "</td>" + "<td>" + "<div>" + escaparHtmlConfig_( equipo || "Equipo" ) + "</div>" + '<div class="small text-muted font-monospace">' + escaparHtmlConfig_( String( d.deviceId || "" ).slice( -8 ) ) + "</div>" + ( esEste ? '<span class="badge bg-dark mt-1">ESTE EQUIPO</span>' : "" ) + "</td>" + "<td>" + '<span class="badge ' + badgeIdentificacion + '">' + escaparHtmlConfig_( textoIdentificacion ) + "</span>" + ( detalleIdentificacion ? ( '<div class="small text-muted mt-1">' + "También usado por: " + escaparHtmlConfig_( detalleIdentificacion ) + "</div>" ) : "" ) + "</td>" + '<td style="min-width:180px">' + '<div class="input-group input-group-sm">' + '<input id="dispAlias_' + i + '" class="form-control" maxlength="80" value="' + alias + '" placeholder="">' + '<button class="btn btn-outline-success" type="button" ' + 'onclick="guardarAliasDispositivoAdmin_(' + i + ')">💾</button>' + "</div>" + "</td>" + '<td class="small text-nowrap">' + escaparHtmlConfig_( d.ultimaActividad || "-" ) + "</td>" + "<td>" + '<span class="badge ' + badge + '">' + escaparHtmlConfig_( txt ) + "</span>" + "</td>" + "<td>" + '<button type="button" class="btn btn-sm btn-outline-secondary" ' + ( esEste ? "disabled " : "" ) + 'onclick="accionDispositivoAdmin_(' + i + ", 'CERRAR')\">" + "Cerrar" + "</button>" + "</td>" + "<td>" + ( d.estado === "BLOQUEADO" ? ( '<button type="button" class="btn btn-sm btn-success" ' + ( esEste ? "disabled " : "" ) + 'onclick="accionDispositivoAdmin_(' + i + ", 'DESBLOQUEAR')\">" + "Desbloquear" + "</button>" ) : ( '<button type="button" class="btn btn-sm btn-danger" ' + ( esEste ? "disabled " : "" ) + 'onclick="accionDispositivoAdmin_(' + i + ", 'BLOQUEAR')\">" + "Bloquear" + "</button>" ) ) + "</td>" + '<td class="small text-muted text-nowrap">' + ( d.sesionAbierta ? "Con sesión" : "Sin sesión" ) + "</td>" + "</tr>"; } ); tbody.innerHTML = html; }

function guardarAliasDispositivoAdmin_( i ) { const d = cfgDispLista_[i]; if ( !d ) { return; } const alias = String( document.getElementById( "dispAlias_" + i )?.value || "" ).trim(); google.script.run .withSuccessHandler( function(res) { if ( !res || res.status !== "OK" ) { alert( res && res.message ? res.message : "No se pudo guardar." ); return; } cargarPanelDispositivosAdmin( true ); } ) .withFailureHandler( function(err) { alert( "Error: " + ( err && err.message ? err.message : err ) ); } ) .actualizarAliasDispositivoAdminApp( t24ContextoSesionDispositivo_(), d.registroId, alias ); }

async function accionDispositivoAdmin_( i, accion ) { const d = cfgDispLista_[i]; if ( !d ) { return; } const verbo = accion === "CERRAR" ? "cerrar la sesión de" : accion === "BLOQUEAR" ? "BLOQUEAR" : "desbloquear"; if ( !(await t24Confirmar( "¿" + verbo + " " + ( d.alias || d.usuario || d.deviceId ) + "?" )) ) { return; } google.script.run .withSuccessHandler( function(res) { if ( !res || res.status !== "OK" ) { alert( res && res.message ? res.message : "No se pudo ejecutar." ); return; } cargarPanelDispositivosAdmin( true ); } ) .withFailureHandler( function(err) { alert( "Error: " + ( err && err.message ? err.message : err ) ); } ) .accionDispositivoAdminApp( t24ContextoSesionDispositivo_(), d.registroId, accion ); }

