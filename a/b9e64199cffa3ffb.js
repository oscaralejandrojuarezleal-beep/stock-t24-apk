
// app-asistente-ia — funciones de Index (origen: Index).
// 16/11/2026: manda la sesión (el servidor exige ADMIN) y la intención que detecta el modelo del equipo.
function iaActualizarVisibilidad_(){const btn=document.getElementById("iaBtnFlotante");const panel=document.getElementById("iaPanel");const permitido=typeof usuarioEsAdmin_==="function"&&usuarioEsAdmin_();if(btn){btn.style.display=permitido?"flex":"none";}if(panel&&!permitido){panel.classList.add("ia-oculto");}}

function iaTogglePanel(){if(typeof usuarioEsAdmin_!=="function"||!usuarioEsAdmin_()){iaActualizarVisibilidad_();return;}const panel=document.getElementById("iaPanel");if(!panel)return;panel.classList.toggle("ia-oculto");if(!panel.classList.contains("ia-oculto")){iaActualizarSubtitulo();iaModeloCargar_();setTimeout(function(){const input=document.getElementById("iaInput");if(input)input.focus();},150);}}

function iaActualizarSubtitulo(){const subtitulo=document.getElementById("iaSubtitulo");if(!subtitulo)return;const contexto=iaObtenerContextoPantalla();let texto="Menú: "+(contexto.menuActual||"-");if(contexto.depositoActivo){texto+=" | Depósito: "+contexto.depositoActivo;}subtitulo.textContent=texto;}

function iaUsarSugerencia(texto){const input=document.getElementById("iaInput");if(!input)return;input.value=texto;input.focus();}

function iaDetectarEnter(e){if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();iaEnviarPedido();}}

function iaEnviarPedido(){const input=document.getElementById("iaInput");const btn=document.querySelector("#iaPanel .ia-send");if(!input)return;const pedido=String(input.value||"").trim();if(!pedido)return;iaAgregarMensaje("user",pedido);input.value="";const contexto=iaObtenerContextoPantalla();if(btn){btn.disabled=true;btn.innerText="Consultando...";}iaAgregarMensaje("bot","Analizando pedido...");iaEnviarConIntencion_(pedido,contexto,function(){google.script.run.withSuccessHandler(function(res){iaEliminarUltimoMensajeSiEs("Analizando pedido...");if(btn){btn.disabled=false;btn.innerText="Enviar";}if(!res){iaAgregarMensaje("error","No recibí respuesta del servidor.");return;}if(res.status==="ERROR"){iaAgregarMensaje("error",res.message||"No se pudo completar la consulta.");return;}iaAgregarMensaje("bot",res.message||"Consulta finalizada.");if(Array.isArray(res.quickReplies)&&res.quickReplies.length){iaRenderizarSugerenciasRespuesta_(res.quickReplies);}}).withFailureHandler(function(err){iaEliminarUltimoMensajeSiEs("Analizando pedido...");if(btn){btn.disabled=false;btn.innerText="Enviar";}const mensaje=err&&err.message?err.message:String(err||"Error desconocido");iaAgregarMensaje("error","Error IA: "+mensaje);}).procesarPedidoIAWeb(pedido,contexto);});}

function iaAgregarMensaje(tipo,texto){const cont=document.getElementById("iaMensajes");if(!cont)return;const div=document.createElement("div");if(tipo==="user"){div.className="ia-msg ia-msg-user";}else if(tipo==="error"){div.className="ia-msg ia-msg-error";}else{div.className="ia-msg ia-msg-bot";}div.textContent=texto;cont.appendChild(div);cont.scrollTop=cont.scrollHeight;}

function iaRenderizarSugerenciasRespuesta_(sugerencias){const cont=document.getElementById("iaMensajes");if(!cont||!Array.isArray(sugerencias)){return;}const wrap=document.createElement("div");wrap.className="ia-sugerencias-respuesta";sugerencias.slice(0,4).forEach(function(item){const pedido=String(item&&(item.pedido||item.texto)||"").trim();const texto=String(item&&(item.texto||item.pedido)||"").trim();if(!pedido||!texto)return;const btn=document.createElement("button");btn.type="button";btn.textContent=texto;btn.onclick=function(){iaUsarSugerencia(pedido);};wrap.appendChild(btn);});if(wrap.children.length){cont.appendChild(wrap);cont.scrollTop=cont.scrollHeight;}}

function iaEliminarUltimoMensajeSiEs(texto){const cont=document.getElementById("iaMensajes");if(!cont)return;const ult=cont.lastElementChild;if(!ult)return;if(ult.textContent===texto){cont.removeChild(ult);}}

function iaObtenerContextoPantalla(){let usr={};try{if(typeof usuarioActivo!=="undefined"&&usuarioActivo){usr=usuarioActivo;}}catch(e){}let deposito="";try{deposito=typeof obtenerDepositoActivo==="function"?obtenerDepositoActivo():iaDetectarDepositoActivo_();}catch(e){deposito=iaDetectarDepositoActivo_();}return{depositoActivo:deposito,deposito:deposito,menuActual:typeof iaDetectarMenuActual_==="function"?iaDetectarMenuActual_():"",codigoSeleccionado:typeof iaDetectarCodigoSeleccionado_==="function"?iaDetectarCodigoSeleccionado_():"",usuario:String(usr.nombre||usr.usuario||usr.clave||"").trim(),rol:String(usr.rol||usr.clave||"").trim().toUpperCase(),perfil:String(usr.clave||"").trim().toUpperCase(),permitirCambiosIA:false,modoSimulacion:true,filtros:typeof iaDetectarFiltrosBasicos_==="function"?iaDetectarFiltrosBasicos_():{},fechaHoraCliente:new Date().toISOString(),sesion:typeof t24ContextoSesionDispositivo_==="function"?t24ContextoSesionDispositivo_():null};}

function iaDetectarDepositoActivo_(){try{if(typeof depositoActivo!=="undefined"&&depositoActivo){return String(depositoActivo);}}catch(e){}try{if(typeof DEPOSITO_ACTIVO!=="undefined"&&DEPOSITO_ACTIVO){return String(DEPOSITO_ACTIVO);}}catch(e){}const posiblesIds=["cmbDepositoAdmin","lblDepositoActivo","depositoActivo","selectorDeposito","deposito","cmbDeposito","selectDeposito"];for(let i=0;i<posiblesIds.length;i++){const el=document.getElementById(posiblesIds[i]);if(!el)continue;if(el.value){return String(el.value).trim();}if(el.textContent){return String(el.textContent).trim();}}return"";}

function iaDetectarMenuActual_(){try{if(typeof seccionActiva!=="undefined"&&seccionActiva){return String(seccionActiva);}}catch(e){}try{if(typeof menuActual!=="undefined"&&menuActual){return String(menuActual);}}catch(e){}const secciones=document.querySelectorAll(".seccion");for(let i=0;i<secciones.length;i++){const el=secciones[i];if(el.classList.contains("activa")){return el.id||"INDEX";}}return"INDEX";}

function iaDetectarCodigoSeleccionado_(){const posiblesIds=["codigo","codigoSKU","inputCodigo","txtCodigo","filtroCodigo","codigoSeleccionado","afFiltroCodigo","repFresFiltroCodigo","movFiltroSku","rbFiltroCodigo"];for(let i=0;i<posiblesIds.length;i++){const el=document.getElementById(posiblesIds[i]);if(!el)continue;if(el.value){return String(el.value).trim();}if(el.textContent){return String(el.textContent).trim();}}return"";}

function iaDetectarFiltrosBasicos_(){const filtros={};const inputs=document.querySelectorAll("input, select, textarea");inputs.forEach(function(el){if(!el.id&&!el.name)return;const clave=el.id||el.name;const claveMin=clave.toLowerCase();if(claveMin.indexOf("password")!==-1||claveMin.indexOf("clave")!==-1||claveMin.indexOf("login")!==-1){return;}if(el.type==="hidden")return;if(el.value!==undefined&&String(el.value).trim()!==""){filtros[clave]=String(el.value).trim();}});return filtros;}

// ===== Asistente T24 — modelo que entiende el pedido (16/11/2026) =====
// Corre en el equipo del ADMIN (no manda nada afuera). Se descarga UNA sola vez (~120 MB) la primera vez
// que se abre el asistente y queda guardado. Detecta QUÉ se pide en cualquier idioma o forma; los datos
// exactos (códigos, depósito, fechas, posiciones) los saca el servidor. Si el modelo no está o falla,
// el asistente sigue funcionando con palabras clave, como antes.
var IA_MODELO_ = { estado: "NO", pipe: null, ejemplos: null, cargando: null };
var IA_MODELO_ID_ = "Xenova/multilingual-e5-small";
var IA_MODELO_LIB_ = "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.0.2";
var IA_MODELO_EJEMPLOS_ = {
  CRITICOS: ["mostrame los críticos", "qué hay crítico", "lista de críticos del depósito", "what is critical", "qué está mal de frescura", "qué problemas de frescura hay hoy", "cómo estamos de frescura"],
  WAIVER: ["qué códigos necesitan waiver", "cuáles requieren waiver", "códigos para pedir waiver", "which codes need a waiver"],
  POR_BLOQUEAR: ["qué códigos están por bloquearse", "qué se bloquea esta semana", "próximos a bloqueo CD", "what will be blocked soon", "qué se bloquea en los próximos 15 días"],
  BLOQUEADOS: ["qué está bloqueado", "códigos bloqueados en CD", "lo que ya bloqueó", "what is blocked now"],
  VENCIDOS: ["qué está vencido", "códigos vencidos", "productos que ya vencieron", "expired products", "lo que se venció"],
  DONDE_CODIGO: ["en qué posición está el código", "dónde está el 111197", "ubicación de un código", "where is product", "dónde tengo tal producto", "necesito saber dónde está ese artículo", "buscar un código en el layout"],
  QUE_HAY_POSICION: ["qué hay en la posición A035", "qué tiene la posición", "contenido de una posición", "what is in location"],
  REPORTE_FEFO: ["hacé y mandá el reporte fefo de la semana", "enviar reporte de rotación fefo", "generar el fefo semanal y mandarlo por mail", "send the weekly fefo report"],
  REPORTE_FRESCURA: ["generá el reporte de frescura y reserva y mandalo", "enviar revisión de frescura por mail", "reporte de frescura y reserva", "send freshness report"],
  CAMBIAR_VTO: ["andá a tal posición y reemplazá el vencimiento", "cambiá el vencimiento del código en la posición", "corregir vencimiento en el layout", "change the expiry date in location"],
  MOVER: ["mové el pallet de A01 a A03", "pasar mercadería de una posición a otra", "trasladar el código a otra posición", "move pallet to another location"]
};

function iaModeloEstadoTexto_(texto) {
  var sub = document.getElementById("iaSubtitulo");
  if (!sub || !sub.parentNode) return;
  var el = document.getElementById("iaModeloEstado");
  if (!el) {
    el = document.createElement("div");
    el.id = "iaModeloEstado";
    el.className = "ia-subtitle";
    el.style.opacity = "0.85";
    sub.parentNode.appendChild(el);
  }
  el.textContent = texto || "";
}

function iaModeloVector_(texto) {
  return IA_MODELO_.pipe("query: " + texto, { pooling: "mean", normalize: true }).then(function (o) { return o.data; });
}

// 09/12/2026: desactivado. Cargar el modelo (~120 MB) y calcular sus ejemplos trababa la pantalla al abrir el asistente
// (no dejaba cerrar ni escribir). Ahora entiende el servidor (palabras clave) y, si no entiende, Gemini.
var IA_MODELO_LOCAL_ACTIVO_ = false;

function iaModeloCargar_() {
  if (!IA_MODELO_LOCAL_ACTIVO_) { IA_MODELO_.estado = "NO"; iaModeloEstadoTexto_(""); return Promise.resolve(false); }
  if (IA_MODELO_.estado === "OK") return Promise.resolve(true);
  if (IA_MODELO_.cargando) return IA_MODELO_.cargando;
  var primeraVez = true;
  try { primeraVez = localStorage.getItem("T24_IA_MODELO_OK") !== "1"; } catch (e) {}
  iaModeloEstadoTexto_(primeraVez ? "Descargando el asistente… (sólo la primera vez)" : "Preparando el asistente…");
  IA_MODELO_.cargando = import(IA_MODELO_LIB_).then(function (tr) {
    tr.env.allowLocalModels = false;
    var archivos = {};
    return tr.pipeline("feature-extraction", IA_MODELO_ID_, {
      dtype: "q8",
      progress_callback: function (p) {
        if (!p || p.status !== "progress" || !p.file) return;
        archivos[p.file] = { l: Number(p.loaded) || 0, t: Number(p.total) || 0 };
        var l = 0, t = 0;
        Object.keys(archivos).forEach(function (k) { l += archivos[k].l; t += archivos[k].t; });
        if (t > 0 && primeraVez) iaModeloEstadoTexto_("Descargando el asistente… " + Math.floor(l * 100 / t) + "% de " + Math.round(t / 1048576) + " MB (sólo la primera vez)");
      }
    });
  }).then(function (pipe) {
    IA_MODELO_.pipe = pipe;
    iaModeloEstadoTexto_("Preparando el asistente…");
    var lista = [];
    Object.keys(IA_MODELO_EJEMPLOS_).forEach(function (id) { IA_MODELO_EJEMPLOS_[id].forEach(function (f) { lista.push({ id: id, f: f }); }); });
    var ejemplos = [];
    return lista.reduce(function (p, x) {
      return p.then(function () { return iaModeloVector_(x.f).then(function (v) { ejemplos.push({ id: x.id, v: v }); }); });
    }, Promise.resolve()).then(function () {
      IA_MODELO_.ejemplos = ejemplos;
      IA_MODELO_.estado = "OK";
      try { localStorage.setItem("T24_IA_MODELO_OK", "1"); } catch (e) {}
      iaModeloEstadoTexto_("Listo · entiende cualquier idioma");
      return true;
    });
  }).catch(function (e) {
    IA_MODELO_.estado = "ERROR";
    IA_MODELO_.cargando = null;
    iaModeloEstadoTexto_("Modo básico (no se pudo cargar el modelo" + (navigator.onLine === false ? ": sin internet" : "") + ")");
    try { console.warn("[IA modelo]", e); } catch (x) {}
    return false;
  });
  return IA_MODELO_.cargando;
}

/** { id, confianza, margen } o null si el modelo no está listo. */
function iaModeloClasificar_(texto) {
  if (IA_MODELO_.estado !== "OK" || !IA_MODELO_.ejemplos) return Promise.resolve(null);
  return iaModeloVector_(texto).then(function (q) {
    var mejor = {};
    IA_MODELO_.ejemplos.forEach(function (e) {
      var s = 0;
      for (var i = 0; i < q.length; i++) s += q[i] * e.v[i];
      if (!(e.id in mejor) || s > mejor[e.id]) mejor[e.id] = s;
    });
    var tienePos = /\b[a-z]{1,2}\s?\d{2,3}\b/i.test(texto), donde = /(d[oó]nde|ubicaci|where|localiz)/i.test(texto);
    if (donde && !tienePos && mejor.DONDE_CODIGO != null) mejor.DONDE_CODIGO += 0.05;
    if (!tienePos && mejor.QUE_HAY_POSICION != null) mejor.QUE_HAY_POSICION -= 0.03;
    var r = Object.keys(mejor).map(function (k) { return [k, mejor[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
    if (!r.length) return null;
    return { id: r[0][0], confianza: Math.round(r[0][1] * 1000) / 1000, margen: Math.round((r[0][1] - (r[1] ? r[1][1] : 0)) * 1000) / 1000 };
  }).catch(function () { return null; });
}

/** Clasifica el pedido (como mucho 1,5 s) y después llama a enviar(); si el modelo no está, envía igual. */
function iaEnviarConIntencion_(pedido, contexto, enviar) {
  var listo = false;
  var seguir = function (r) { if (listo) return; listo = true; if (r) contexto.intencion = r; enviar(); };
  setTimeout(function () { seguir(null); }, 1500);
  iaModeloClasificar_(pedido).then(seguir, function () { seguir(null); });
}

