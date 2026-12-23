
// app-sincronizacion-global — funciones de Index (origen: Index). Sin cambios de lógica.
function t24EjecutarEnReposo_(funcion,espera){espera=Math.max(0,Number(espera||0));setTimeout(function(){if(typeof requestIdleCallback==="function"){requestIdleCallback(function(){try{funcion();}catch(error){console.error("Error ejecutando tarea diferida:",error);}},{timeout:1200});return;}try{funcion();}catch(error){console.error("Error ejecutando tarea diferida:",error);}},espera);}

function t24ValidarMapaGlobal_(v){return!!(v&&typeof v==="object"&&!Array.isArray(v));}

function t24AckSoloBorradorGlobal_(p){return p&&typeof p==="object"&&!Array.isArray(p)&&p.ackCambios===true?{status:"OK",ackCambios:true,versiones:{},revisiones:{},items:[],eliminados:[]}:null;}

function t24AplicarAcksSegurosGlobal_(res){if(!res||typeof res!=="object")return;const bf=t24AckSoloBorradorGlobal_(res.borradoresFrescura),bi=t24AckSoloBorradorGlobal_(res.borradoresInventario);try{if(bf&&typeof window.t24GlobalAplicarBorradoresFrescura_==="function")window.t24GlobalAplicarBorradoresFrescura_(bf);}catch(e){console.warn("T24 GLOBAL ACK Frescura:",e);}try{if(bi&&typeof window.t24GlobalAplicarBorradoresInventario_==="function")window.t24GlobalAplicarBorradoresInventario_(bi);}catch(e){console.warn("T24 GLOBAL ACK Inventarios:",e);}}

function t24SanearBorradorGlobal_(p,nombre){if(p===null||p===undefined)return{paquete:null,advertencias:[]};const adv=[];if(!p||typeof p!=="object"||Array.isArray(p))return{paquete:null,advertencias:[nombre+": paquete inválido"]};const ack=p.ackCambios===true,status=String(p.status||"").trim().toUpperCase(),mapasOk=t24ValidarMapaGlobal_(p.versiones)&&t24ValidarMapaGlobal_(p.revisiones),listasOk=Array.isArray(p.items)&&Array.isArray(p.eliminados),itemsOk=listasOk&&p.items.every(function(x){return!!(x&&typeof x==="object"&&!Array.isArray(x)&&String(x.deposito||"").trim()&&String(x.clave||"").trim());}),eliminadosOk=listasOk&&p.eliminados.every(function(x){return!!(x&&typeof x==="object"&&!Array.isArray(x)&&String(x.deposito||"").trim()&&String(x.clave||"").trim());});if(status!=="OK"||!mapasOk||!listasOk||!itemsOk||!eliminadosOk){if(status!=="OK")adv.push(nombre+": status "+(status||"VACIO"));if(!mapasOk)adv.push(nombre+": versiones/revisiones inválidas");if(!listasOk)adv.push(nombre+": listas inválidas");else if(!itemsOk||!eliminadosOk)adv.push(nombre+": elementos inválidos");if(ack){adv.push(nombre+": se conserva ACK y se omiten datos remotos");return{paquete:{status:"OK",ackCambios:true,versiones:{},revisiones:{},items:[],eliminados:[]},advertencias:adv};}return{paquete:null,advertencias:adv};}return{paquete:Object.assign({},p,{status:"OK",ackCambios:ack,versiones:p.versiones,revisiones:p.revisiones,items:p.items,eliminados:p.eliminados}),advertencias:adv};}

function t24ValidarPaqueteGlobal_(res,deposito){if(!res||typeof res!=="object"||Array.isArray(res))return{ok:false,motivo:"respuesta vacía o inválida",permitirAck:false,advertencias:[]};const dep=String(res.deposito||"").trim().toUpperCase(),esperado=String(deposito||"").trim().toUpperCase();if(dep&&esperado&&dep!==esperado)return{ok:false,motivo:"depósito no coincide",permitirAck:false,advertencias:[]};if(res.status!=="OK")return{ok:false,motivo:"status "+String(res.status||"VACIO"),permitirAck:true,advertencias:[]};const adv=[];if(res.ts!==undefined&&res.ts!==null&&res.ts!==""){const ts=Number(res.ts);if(!isFinite(ts)||ts<0)return{ok:false,motivo:"ts inválido",permitirAck:true,advertencias:[]};}const nums=["layoutRevision","viajesRevision","analisisFrescuraRevision","inventarioFotoRevision","inventarioDatosRevision","pendientesRevision","reporteFrescuraRevision","controlRevision"];for(let i=0;i<nums.length;i++){const k=nums[i];if(res[k]===undefined||res[k]===null||res[k]==="")continue;const n=Number(res[k]);if(!isFinite(n)||n<0){delete res[k];adv.push(k+" inválido: se ignoró sólo esa revisión");}}const bf=t24SanearBorradorGlobal_(res.borradoresFrescura,"Frescura"),bi=t24SanearBorradorGlobal_(res.borradoresInventario,"Inventarios");if(res.borradoresFrescura!==undefined){if(bf.paquete)res.borradoresFrescura=bf.paquete;else delete res.borradoresFrescura;}if(res.borradoresInventario!==undefined){if(bi.paquete)res.borradoresInventario=bi.paquete;else delete res.borradoresInventario;}adv.push.apply(adv,bf.advertencias||[]);adv.push.apply(adv,bi.advertencias||[]);return{ok:true,permitirAck:true,advertencias:adv};}

function t24GlobalPrepararAuditoria_(){const ahora=Date.now();if(ahora-T24_GLOBAL_AUD_ULTIMO_ENVIO_<60000)return null;T24_GLOBAL_AUD_ULTIMO_ENVIO_=ahora;try{return typeof window.t24AuditoriaPrepararLlamadasGlobal_==="function"?window.t24AuditoriaPrepararLlamadasGlobal_():null;}catch(e){return null;}}

function t24GlobalPrepararExtendido_(){const ahora=Date.now();if(ahora-T24_GLOBAL_EXT_ULTIMO_<60000)return false;T24_GLOBAL_EXT_ULTIMO_=ahora;return true;}

function t24GlobalDepositoActual_(){const dep=String(typeof obtenerDepositoActivo==="function"?obtenerDepositoActivo():(window.usuarioActivo&&usuarioActivo.deposito)||"").trim().toUpperCase();return dep==="CAMPANA"||dep==="ESCOBAR 2"?dep:"";}

function t24GlobalCoordDisponible_(){return T24_GLOBAL_COORD_OK_===true&&!!T24_GLOBAL_BC_;}

function t24GlobalLiderKey_(deposito){return"T24_GLOBAL_LEADER_V1|"+String(deposito||"").trim().toUpperCase();}

function t24GlobalLeerLider_(deposito){if(!T24_GLOBAL_COORD_OK_)return null;try{const raw=localStorage.getItem(t24GlobalLiderKey_(deposito));if(!raw)return null;const obj=JSON.parse(raw);if(!obj||!obj.id)return null;return{id:String(obj.id),exp:Number(obj.exp)||0};}catch(e){return null;}}

function t24GlobalPublicar_(msg){if(!t24GlobalCoordDisponible_())return false;try{T24_GLOBAL_BC_.postMessage(Object.assign({origen:T24_GLOBAL_TAB_ID_,tsCanal:Date.now()},msg||{}));return true;}catch(e){console.warn("T24 GLOBAL BroadcastChannel:",e);return false;}}

function t24GlobalLiberarLider_(depositoEntrada){if(!T24_GLOBAL_COORD_OK_)return;const dep=String(depositoEntrada||T24_GLOBAL_LIDER_DEP_||"").trim().toUpperCase();if(!dep)return;try{const actual=t24GlobalLeerLider_(dep);if(actual&&actual.id===T24_GLOBAL_TAB_ID_)localStorage.removeItem(t24GlobalLiderKey_(dep));}catch(e){}if(T24_GLOBAL_LIDER_DEP_===dep)T24_GLOBAL_LIDER_DEP_="";t24GlobalPublicar_({tipo:"LEADER_RELEASE",deposito:dep});}

function t24GlobalIntentarLiderV0_(depositoEntrada){if(!T24_GLOBAL_COORD_OK_)return true;if(document.hidden||!window.usuarioActivo)return false;const dep=String(depositoEntrada||"").trim().toUpperCase();if(dep!=="CAMPANA"&&dep!=="ESCOBAR 2")return false;if(T24_GLOBAL_LIDER_DEP_&&T24_GLOBAL_LIDER_DEP_!==dep)t24GlobalLiberarLider_(T24_GLOBAL_LIDER_DEP_);const ahora=Date.now(),actual=t24GlobalLeerLider_(dep);if(actual&&actual.id===T24_GLOBAL_TAB_ID_){try{localStorage.setItem(t24GlobalLiderKey_(dep),JSON.stringify({id:T24_GLOBAL_TAB_ID_,exp:ahora+T24_GLOBAL_LIDER_TTL_MS_}));T24_GLOBAL_LIDER_DEP_=dep;return true;}catch(e){T24_GLOBAL_COORD_OK_=false;return true;}}if(actual&&actual.exp>ahora)return false;try{localStorage.setItem(t24GlobalLiderKey_(dep),JSON.stringify({id:T24_GLOBAL_TAB_ID_,exp:ahora+T24_GLOBAL_LIDER_TTL_MS_}));const confirmado=t24GlobalLeerLider_(dep);if(confirmado&&confirmado.id===T24_GLOBAL_TAB_ID_){T24_GLOBAL_LIDER_DEP_=dep;t24GlobalPublicar_({tipo:"LEADER",deposito:dep});return true;}}catch(e){T24_GLOBAL_COORD_OK_=false;return true;}return false;}

function t24GlobalIntentarLider_(dep){if(T24_GLOBAL_REPOSO_===true)return false;return t24GlobalIntentarLiderV0_(dep);}

function t24GlobalHayCambiosLocales_(borradoresFrescura,borradoresInventario){return!!((borradoresFrescura&&Array.isArray(borradoresFrescura.items)&&borradoresFrescura.items.length)||(borradoresInventario&&Array.isArray(borradoresInventario.items)&&borradoresInventario.items.length));}

function t24GlobalMetaBorradores_(res){const meta={};if(res&&res.borradoresFrescura)meta.frescura={versiones:res.borradoresFrescura.versiones||{},revisiones:res.borradoresFrescura.revisiones||{}};if(res&&res.borradoresInventario)meta.inventarios={versiones:res.borradoresInventario.versiones||{},revisiones:res.borradoresInventario.revisiones||{}};return meta;}

function t24GlobalFirmaMeta_(obj){try{return JSON.stringify(obj||{});}catch(e){return"";}}

function t24GlobalAplicarMetaBorradores_(meta){meta=meta||{};[["frescura","ANALISIS_FRESCURA"],["inventarios","INVENTARIOS"]].forEach(function(par){const k=par[0],modulo=par[1],dato=meta[k];if(!dato)return;const firma=t24GlobalFirmaMeta_(dato),anterior=T24_GLOBAL_BC_BWC_META_[modulo];T24_GLOBAL_BC_BWC_META_[modulo]=firma;if(anterior===firma)return;if(typeof bwcRefrescarVistaTrasCambioRemoto_==="function"&&!(typeof bwcVistaTieneEdicionActiva_==="function"&&bwcVistaTieneEdicionActiva_(modulo)))try{bwcRefrescarVistaTrasCambioRemoto_(modulo);}catch(e){console.warn("T24 GLOBAL refresco compartido "+modulo+":",e);}});}

function t24GlobalPaqueteBorradorCanal_(paquete,modulo){if(!paquete||paquete.status!=="OK")return null;const firma=t24GlobalFirmaMeta_({versiones:paquete.versiones||{},revisiones:paquete.revisiones||{}}),key="OUT_"+modulo;if(T24_GLOBAL_BC_BWC_META_[key]===firma)return null;T24_GLOBAL_BC_BWC_META_[key]=firma;const copia=Object.assign({},paquete);copia.ackCambios=false;return copia;}

function t24GlobalPrepararRespuestaBroadcast_(res){if(!res||res.status!=="OK")return null;const copia=Object.assign({},res),bf=t24GlobalPaqueteBorradorCanal_(res.borradoresFrescura,"ANALISIS_FRESCURA"),bi=t24GlobalPaqueteBorradorCanal_(res.borradoresInventario,"INVENTARIOS");delete copia.borradoresFrescura;delete copia.borradoresInventario;copia.auditoriaLlamadasConfirmadas=false;copia.auditoriaLlamadasBatchId="";return{tipo:"GLOBAL_RESULT",deposito:String(res.deposito||"").trim().toUpperCase(),res:copia,borradoresMeta:t24GlobalMetaBorradores_(res),borradoresFrescura:bf,borradoresInventario:bi};}

function t24GlobalBroadcastRespuesta_(deposito,res){if(!t24GlobalCoordDisponible_()||!res||res.status!=="OK")return;const msg=t24GlobalPrepararRespuestaBroadcast_(res);if(!msg)return;msg.deposito=deposito;t24GlobalPublicar_(msg);}

function t24GlobalCanalIniciar_(){if(T24_GLOBAL_COORD_OK_&&T24_GLOBAL_BC_)return true;if(typeof BroadcastChannel!=="function")return false;try{const k="T24_GLOBAL_COORD_TEST|"+T24_GLOBAL_TAB_ID_;localStorage.setItem(k,"1");localStorage.removeItem(k);T24_GLOBAL_BC_=new BroadcastChannel("T24_GLOBAL_SYNC_V1");T24_GLOBAL_BC_.onmessage=function(ev){const msg=ev&&ev.data?ev.data:null;if(!msg||msg.origen===T24_GLOBAL_TAB_ID_)return;const dep=t24GlobalDepositoActual_();if(!dep||String(msg.deposito||"").trim().toUpperCase()!==dep)return;if(msg.tipo==="GLOBAL_RESULT"){if(typeof t24DiagInc_==="function")t24DiagInc_("globalBroadcast");try{t24GlobalProcesarRespuesta_(msg.res,dep,true);if(msg.borradoresFrescura){const fF=window.t24GlobalAplicarBorradoresFrescura_;if(typeof fF==="function")fF(msg.borradoresFrescura);if(typeof bwcRefrescarVistaTrasCambioRemoto_==="function"&&!(typeof bwcVistaTieneEdicionActiva_==="function"&&bwcVistaTieneEdicionActiva_("ANALISIS_FRESCURA")))bwcRefrescarVistaTrasCambioRemoto_("ANALISIS_FRESCURA");}if(msg.borradoresInventario){const fI=window.t24GlobalAplicarBorradoresInventario_||window.t24GlobalAplicarBorradoresInventarios_;if(typeof fI==="function")fI(msg.borradoresInventario);if(typeof bwcRefrescarVistaTrasCambioRemoto_==="function"&&!(typeof bwcVistaTieneEdicionActiva_==="function"&&bwcVistaTieneEdicionActiva_("INVENTARIOS")))bwcRefrescarVistaTrasCambioRemoto_("INVENTARIOS");}t24GlobalAplicarMetaBorradores_(msg.borradoresMeta||{});}catch(e){console.warn("T24 GLOBAL respuesta compartida:",e);}return;}if(msg.tipo==="LAYOUT_LOCAL"){if(typeof layoutRecargarPorAvisoLocal_==="function")layoutRecargarPorAvisoLocal_(msg);return;}if(msg.tipo==="FORCE"){if(t24GlobalIntentarLider_(dep))setTimeout(t24GlobalForzar_,0);return;}if(msg.tipo==="LEADER_RELEASE"){setTimeout(function(){if(!document.hidden&&t24GlobalIntentarLider_(dep))t24GlobalForzar_();},60);}};T24_GLOBAL_COORD_OK_=true;return true;}catch(e){T24_GLOBAL_COORD_OK_=false;T24_GLOBAL_BC_=null;console.warn("T24 GLOBAL: BroadcastChannel no disponible, se mantiene sincronización normal.",e);return false;}}

function t24GlobalLiderHeartbeatIniciar_(){if(T24_GLOBAL_LIDER_TIMER_)return;T24_GLOBAL_LIDER_TIMER_=setInterval(function(){if(!T24_GLOBAL_COORD_OK_)return;if(!window.usuarioActivo||document.hidden){t24GlobalLiberarLider_();return;}const dep=t24GlobalDepositoActual_();if(!dep){t24GlobalLiberarLider_();return;}const actual=t24GlobalLeerLider_(dep),ahora=Date.now();if(actual&&actual.id===T24_GLOBAL_TAB_ID_){t24GlobalIntentarLider_(dep);return;}if(!actual||actual.exp<=ahora){if(t24GlobalIntentarLider_(dep))setTimeout(t24GlobalForzar_,0);}},2000);}

function t24GlobalCoordEstadoV0_(){const dep=t24GlobalDepositoActual_(),lider=dep?t24GlobalLeerLider_(dep):null;return{broadcast:t24GlobalCoordDisponible_(),tab:T24_GLOBAL_TAB_ID_,deposito:dep,soyLider:!!(lider&&lider.id===T24_GLOBAL_TAB_ID_),lider:lider||null,enCurso:T24_GLOBAL_OBS_EN_CURSO_,pendiente:T24_GLOBAL_OBS_PENDIENTE_};}

function t24GlobalProgramarV0_(ms){
if(T24_GLOBAL_OBS_TIMER_){
clearTimeout(T24_GLOBAL_OBS_TIMER_);
T24_GLOBAL_OBS_TIMER_=null;
}
T24_GLOBAL_OBS_TIMER_=setTimeout(function(){
T24_GLOBAL_OBS_TIMER_=null;
t24GlobalConsultarObservacion_(false);
},Math.max(2500,Number(ms)||5000));
}

function t24GlobalProgramar_(ms){if(T24_GLOBAL_REPOSO_===true){if(T24_GLOBAL_OBS_TIMER_){clearTimeout(T24_GLOBAL_OBS_TIMER_);T24_GLOBAL_OBS_TIMER_=null;}return;}return t24GlobalProgramarV0_(ms);}

function t24GlobalForzar_(){
if(!T24_GLOBAL_HABILITADA_)return;
if(T24_GLOBAL_OBS_TIMER_){
clearTimeout(T24_GLOBAL_OBS_TIMER_);
T24_GLOBAL_OBS_TIMER_=null;
}
if(T24_GLOBAL_OBS_EN_CURSO_){
T24_GLOBAL_OBS_PENDIENTE_=true;
T24_GLOBAL_OBS_PENDIENTE_FORZADA_=true;
return;
}
t24GlobalConsultarObservacion_(true);
}

function t24GlobalLimpiarWatchdog_(){
if(T24_GLOBAL_OBS_WATCHDOG_){
clearTimeout(T24_GLOBAL_OBS_WATCHDOG_);
T24_GLOBAL_OBS_WATCHDOG_=null;
}
}

function t24GlobalFinalizarCiclo_(ms){
t24GlobalLimpiarWatchdog_();
T24_GLOBAL_OBS_EN_CURSO_=false;
if(T24_GLOBAL_OBS_PENDIENTE_){
const forzada=T24_GLOBAL_OBS_PENDIENTE_FORZADA_===true;
T24_GLOBAL_OBS_PENDIENTE_=false;
T24_GLOBAL_OBS_PENDIENTE_FORZADA_=false;
if(T24_GLOBAL_OBS_TIMER_){
clearTimeout(T24_GLOBAL_OBS_TIMER_);
T24_GLOBAL_OBS_TIMER_=null;
}
T24_GLOBAL_OBS_TIMER_=setTimeout(function(){
T24_GLOBAL_OBS_TIMER_=null;
t24GlobalConsultarObservacion_(forzada);
},100);
return;
}
t24GlobalProgramar_(ms);
}

function t24ViajesFotoLocalDisponible_(dep){try{if(typeof logViajesCacheKey_!=='function')return false;const x=JSON.parse(localStorage.getItem(logViajesCacheKey_(dep))||'null');return !!(x&&x.fotoCompleta===true&&Array.isArray(x.viajes)&&Array.isArray(x.recientes7Dias)&&Number.isFinite(Number(x.revision)));}catch(e){return false;}}

function t24ViajesFotoRevisionConfirmada_(dep){try{if(!t24ViajesFotoLocalDisponible_(dep))return undefined;const x=JSON.parse(localStorage.getItem(logViajesCacheKey_(dep))||'null');return Number(x.revision)||0;}catch(e){return undefined;}}

function t24ViajesGlobalValidarFoto_(dep,res){if(!res||!Array.isArray(res.viajes)||!Array.isArray(res.viajes7Dias))throw Error('Foto de viajes incompleta');const vistos=new Set(),completos=new Set();res.viajes7Dias.forEach(v=>{const id=String(v&&v.viajeId||'').trim(),c=v&&v.cabecera||[];if(!id||String(v.deposito||'').toUpperCase()!==dep||!Array.isArray(c)||String(c[0]||'')!==id||!Array.isArray(v.lineas)||completos.has(id))throw Error('Foto JSON de 7 días: identidad inválida o repetida');completos.add(id);});res.viajes.forEach(v=>{const id=String(v&&v.viajeId||'').trim();if(!id||String(v.deposito||'').toUpperCase()!==dep||String(v.estado||'').toUpperCase()!=='ABIERTO'||vistos.has(id)||!completos.has(id))throw Error('Listado de viajes abiertos inconsistente con la foto JSON');vistos.add(id);});return true;}

function t24ViajesGlobalPersistir_(dep,res){if(!res||!Array.isArray(res.viajes)||!Array.isArray(res.viajes7Dias)||typeof logViajesCacheKey_!=='function')return false;try{t24ViajesGlobalValidarFoto_(String(dep||'').toUpperCase(),res);const key=logViajesCacheKey_(dep),old=JSON.parse(localStorage.getItem(key)||'null'),rev=Number(res.viajesRevision)||0,prev=Number(old&&old.revision)||0;if(old&&old.fotoCompleta===true&&prev>rev)return false;const foto={ts:Date.now(),revision:rev,revisionJSON:Number(res.viajesRevisionJSON)||0,fotoCompleta:true,viajes:res.viajes,recientes7Dias:res.viajes7Dias,incidencias:res.viajesIncidencias||{total:0,registros:[]}};localStorage.setItem(key,JSON.stringify(foto));const check=JSON.parse(localStorage.getItem(key)||'null');if(!check||!Array.isArray(check.viajes)||!Array.isArray(check.recientes7Dias)||Number(check.revision)!==rev||check.fotoCompleta!==true)throw Error('No se verificó la foto local de viajes');return true;}catch(e){console.warn('T24 GLOBAL foto viajes sin guardar. Se preserva la anterior:',e);return false;}}

function t24ViajesGlobalMostrarAlertas_(res,dep){if(!res||typeof res!=='object')return;let avisos=Array.isArray(res.viajesAdvertencias)?res.viajesAdvertencias.map(String):[];if(res.incidenciasError)avisos.push(String(res.incidenciasError));if(res.viajesError)avisos.push(String(res.viajesError));if(res.viajesSync&&res.viajesSync.status!=='OK')avisos.push('Sincronización de viajes: '+String(res.viajesSync.message||res.viajesSync.status));if(res.viajesSync&&Number(res.viajesSync.pendientes)>0)avisos.push('Viajes pendientes de conciliación: '+Number(res.viajesSync.pendientes));const movimientos=(res.incidenciasViajes||((window.T24_INCIDENCIAS_DATOS_||{})[dep]))||null;if(movimientos&&Number(movimientos.total)>0)avisos.push('Movimientos con incidencia: '+Number(movimientos.total));let op=res.viajesIncidencias||null;if(!op)try{const x=JSON.parse(localStorage.getItem(logViajesCacheKey_(dep))||'null');op=x&&x.incidencias||null;}catch(e){}if(op&&Number(op.total)>0){avisos.push('Operaciones JSON pendientes o con error: '+Number(op.total));(Array.isArray(op.registros)?op.registros:[]).slice(0,15).forEach(x=>avisos.push('JSON '+String(x.tipo||'OPERACION')+' '+String(x.viajeId||x.idEnvio||'SIN ID')+' · '+String(x.estado||'REVISAR')+' · '+String(x.motivo||'Sin detalle')));}avisos=Array.from(new Set(avisos.filter(Boolean))).slice(0,30);try{const key='T24_VIAJES_ALERTAS_V1|'+dep;let previo=[];try{const x=JSON.parse(localStorage.getItem(key)||'null');if(x&&Array.isArray(x.avisos))previo=x.avisos;}catch(e){}if(res.incidenciasError||res.viajesError){avisos=Array.from(new Set(previo.concat(avisos))).slice(-30);}localStorage.setItem(key,JSON.stringify({ts:Date.now(),avisos:avisos}));}catch(e){}
const panel=document.getElementById('t24ViajesErroresGlobal');if(panel)panel.remove();}

function t24GlobalProcesarRespuestaV0_(res,deposito,desdeBroadcast){
let proximoMs=5000;
try{
const validacion=typeof t24ValidarPaqueteGlobal_==="function"?t24ValidarPaqueteGlobal_(res,deposito):{ok:!!(res&&res.status==="OK"),advertencias:[]},cambioContexto=t24GlobalDepositoActual_()!==deposito;
if(!validacion.ok||cambioContexto){
if(res&&typeof res==="object")res.__t24NoBroadcast=true;
if(validacion.permitirAck===true&&typeof t24AplicarAcksSegurosGlobal_==="function")t24AplicarAcksSegurosGlobal_(res);
if(!validacion.ok&&typeof t24DiagInc_==="function"){t24DiagInc_("paquetesRechazados");console.warn("T24 GLOBAL paquete no aplicado:",validacion.motivo||"inválido");}
return proximoMs;
}
if(validacion.advertencias&&validacion.advertencias.length){
if(typeof t24DiagInc_==="function")t24DiagInc_("paquetesRechazados");
console.warn("T24 GLOBAL paquete saneado:",validacion.advertencias.join(" | "));
}
try{if(res.viajesCambiosLocales&&res.viajesCambiosLocales.status==='OK'&&String(res.viajesCambiosLocales.deposito||'').trim().toUpperCase()===deposito&&typeof t24IEGlobalConfirmar_==='function')t24IEGlobalConfirmar_(deposito,res.viajesCambiosLocales.confirmaciones||[]);}catch(e){console.warn('T24 GLOBAL confirmación IE local:',e);}try{if(res.viajesIncidenciasEstado&&res.viajesIncidenciasEstado.status==='OK'&&String(res.viajesIncidenciasEstado.deposito||'').trim().toUpperCase()===deposito&&typeof t24IEIncidenciasAplicarEstado_==='function')t24IEIncidenciasAplicarEstado_(deposito,res.viajesIncidenciasEstado.resultados||[]);}catch(e){console.warn('T24 GLOBAL confirmación IE local:',e);}try{if(res.viajesConciliacion&&res.viajesConciliacion.status==='OK'&&String(res.viajesConciliacion.deposito||'').trim().toUpperCase()===deposito&&Array.isArray(res.viajesConciliacion.operaciones)&&typeof t24ViajesLocalRecibirGlobal_==='function')t24ViajesLocalRecibirGlobal_(deposito,res.viajesConciliacion.operaciones);}catch(e){console.warn('T24 GLOBAL conciliación viajes:',e);}const tsRespuesta=Number(res.ts)||0,tsAnterior=Number(T24_GLOBAL_RESP_TS_[deposito])||0;
if(tsRespuesta&&tsAnterior&&tsRespuesta<tsAnterior)return proximoMs;
if(tsRespuesta)T24_GLOBAL_RESP_TS_[deposito]=Math.max(tsAnterior,tsRespuesta);try{if(res.incidenciasViajes&&Array.isArray(res.incidenciasViajes.registros)){window.T24_INCIDENCIAS_DATOS_=window.T24_INCIDENCIAS_DATOS_||{};window.T24_INCIDENCIAS_REV_LOCAL_=window.T24_INCIDENCIAS_REV_LOCAL_||{};window.T24_INCIDENCIAS_DATOS_[deposito]=res.incidenciasViajes;window.T24_INCIDENCIAS_REV_LOCAL_[deposito]=Number(res.incidenciasRevision)||0;}var destino=document.getElementById("contenedorViajesAbiertosLog")||document.getElementById("sec-ingresos");if(destino){var panel=document.getElementById("t24IncidenciasViajesGlobal");if(!panel){panel=document.createElement("div");panel.id="t24IncidenciasViajesGlobal";panel.className="mb-3";var sec=document.getElementById("sec-ingresos");if(sec){sec.insertBefore(panel,sec.firstChild);}else{destino.parentNode.insertBefore(panel,destino);}}var datos=(window.T24_INCIDENCIAS_DATOS_||{})[deposito];var esAdminPanel=String(window.usuarioActivo&&window.usuarioActivo.rol||'').toUpperCase()==='ADMIN';if(datos&&Number(datos.total)>0&&esAdminPanel){panel.replaceChildren();var alerta=document.createElement("div");alerta.className="alert alert-warning border-warning";var titulo=document.createElement("div");titulo.className="fw-bold mb-2";titulo.textContent="⚠ MOVIMIENTOS PARA VERIFICAR: "+datos.total;alerta.appendChild(titulo);(datos.registros||[]).forEach(function(x){var fila=document.createElement("div");fila.className="small border-top py-2";fila.textContent="DT "+(x.dt||"SIN DT")+" · "+(x.tipo||"MOVIMIENTO")+" · "+(x.estado||"REVISAR")+" · "+(x.motivo||"Sin detalle")+" · ID "+(x.idEnvio||"");if(typeof usuarioActivo!=="undefined"&&usuarioActivo&&String(usuarioActivo.rol||"").toUpperCase()==="ADMIN"){var btn=document.createElement("button");btn.type="button";btn.className="btn btn-sm btn-outline-dark ms-2";btn.textContent="Ver diagnóstico";btn.onclick=function(){const ctx=typeof t24ContextoSesionDispositivo_==="function"?t24ContextoSesionDispositivo_():null;if(!ctx){alert("Sesión no disponible.");return;}btn.disabled=true;google.script.run.withSuccessHandler(function(d){btn.disabled=false;if(!d||d.status!=="OK"){alert(d&&d.message?d.message:"No se pudo verificar la operación.");return;}const informe="DT: "+(d.dt||"SIN DT")+"\nViaje: "+(d.viajeId||"SIN ID")+"\nID_ENVIO: "+d.idEnvio+"\nEstado del movimiento: "+(d.estadoOperacion||"NO ENCONTRADO")+"\nRegistro JSON: "+(d.historicoJSON||"NO VERIFICADO")+"\nLayout actual: "+(d.jsonLayout||"NO VERIFICADO")+"\nResultado: "+(d.resultado||d.advertencia||"Sin conclusión")+(d.estadoActualizado?"\nIncidencia resuelta automáticamente sin repetir stock.":"");alert(informe);if(d.estadoActualizado){window.T24_INCIDENCIAS_REV_LOCAL_=window.T24_INCIDENCIAS_REV_LOCAL_||{};window.T24_INCIDENCIAS_REV_LOCAL_[deposito]=-1;btn.disabled=true;}}).withFailureHandler(function(e){btn.disabled=false;alert("Error de diagnóstico: "+(e&&e.message?e.message:e));}).t24IncidenciaDiagnosticarAdminApp({ctx:ctx,idEnvio:x.idEnvio});};fila.appendChild(btn);}alerta.appendChild(fila);});if(datos.hayMas){var resto=document.createElement("div");resto.className="small fw-bold";resto.textContent="Hay más incidencias pendientes de verificar.";alerta.appendChild(resto);}panel.appendChild(alerta);}else{panel.replaceChildren();}}}catch(e){console.warn("T24 GLOBAL incidencias visuales:",e);}
try{
if(
res.borradoresFrescura&&
typeof window.t24GlobalAplicarBorradoresFrescura_==="function"
){
window.t24GlobalAplicarBorradoresFrescura_(
res.borradoresFrescura
);
}
}catch(e){
console.warn(
"T24 GLOBAL Frescura:",
e
);
}
try{
if(
res.borradoresInventario&&
typeof window.t24GlobalAplicarBorradoresInventario_==="function"
){
window.t24GlobalAplicarBorradoresInventario_(
res.borradoresInventario
);
}
}catch(e){
console.warn(
"T24 GLOBAL Inventarios:",
e
);
}
try{
if(
desdeBroadcast!==true&&
res.auditoriaLlamadasConfirmadas===true&&
res.auditoriaLlamadasBatchId&&
typeof window.t24AuditoriaConfirmarLlamadasGlobal_==="function"
){
window.t24AuditoriaConfirmarLlamadasGlobal_(
res.auditoriaLlamadasBatchId
);
}
if(desdeBroadcast!==true&&Array.isArray(res.auditoriaEventosConfirmados)&&res.auditoriaEventosConfirmados.length&&typeof window.t24AuditoriaConfirmarEventosGlobal_==="function"){window.t24AuditoriaConfirmarEventosGlobal_(res.auditoriaEventosConfirmados);}
}catch(e){
console.warn(
"T24 GLOBAL auditoría:",
e
);
}
const anterior=
T24_GLOBAL_OBS_ULTIMO_&&
String(
T24_GLOBAL_OBS_ULTIMO_.deposito||""
)===deposito
?T24_GLOBAL_OBS_ULTIMO_
:{};
const reporteRecibido=
res.reporteFrescuraRevision!==undefined;
const controlRecibido=
res.controlRevision!==undefined;
const layoutRevision=
Number(res.layoutRevision)||0;
const viajesRevision=
Number(res.viajesRevision)||0;
const movimientosRevision=
Number(res.movimientosRevision)||0;
const analisisFrescuraRevision=
Number(res.analisisFrescuraRevision)||0;
const inventarioFotoRevision=
Number(res.inventarioFotoRevision)||0;
const inventarioDatosRevision=Number(res.inventarioDatosRevision)||0;const pendientesRevision=Number(res.pendientesRevision)||0;const teniaPendientesAnterior=Object.prototype.hasOwnProperty.call(anterior,"pendientesRevision"),cambioPendientes=teniaPendientesAnterior&&Number(anterior.pendientesRevision||0)!==pendientesRevision;
const reporteFrescuraRevision=
reporteRecibido
?Number(res.reporteFrescuraRevision)||0
:Number(
anterior.reporteFrescuraRevision
)||0;
const controlRevision=
controlRecibido
?Number(res.controlRevision)||0
:Number(
anterior.controlRevision
)||0;
const layoutLocal=
typeof layoutLeerRevisionLocal_==="function"
?Number(
layoutLeerRevisionLocal_(deposito)
)||0
:0;
const viajesLocal=typeof t24ViajesFotoRevisionConfirmada_==='function'?t24ViajesFotoRevisionConfirmada_(deposito):undefined;
const teniaInventarioAnterior=
Object.prototype.hasOwnProperty.call(
anterior,
"inventarioFotoRevision"
);
const cambioInventarioFoto=
teniaInventarioAnterior&&
Number(
anterior.inventarioFotoRevision||0
)!==inventarioFotoRevision;
const cambioInventarioDatos=
teniaInventarioAnterior&&
Number(
anterior.inventarioDatosRevision||0
)!==inventarioDatosRevision;
T24_GLOBAL_OBS_ULTIMO_={deposito:deposito,layoutRevision:layoutRevision,viajesRevision:viajesRevision,movimientosRevision:movimientosRevision,analisisFrescuraRevision:analisisFrescuraRevision,inventarioFotoRevision:inventarioFotoRevision,inventarioDatosRevision:inventarioDatosRevision,pendientesRevision:pendientesRevision,reporteFrescuraRevision:reporteFrescuraRevision,controlRevision:controlRevision,viajesSync:res.viajesSync||{status:"OK",procesados:0,pendientes:0,resultados:[]},ts:Number(res.ts)||Date.now()};try{if(cambioPendientes&&typeof usuarioEsAdmin_==="function"&&usuarioEsAdmin_()){const m=document.getElementById("pendOpModulo");if(m&&m.offsetParent!==null&&typeof pendOpUiCargar==="function")Promise.resolve(pendOpUiCargar(true)).catch(function(e){console.warn("T24 GLOBAL Pendientes:",e);});}}catch(e){console.warn("T24 GLOBAL Pendientes:",e);}try{
if(
analisisFrescuraRevision&&
typeof window.afSincronizarFotoGlobalRevision_==="function"
){
window.afSincronizarFotoGlobalRevision_(
analisisFrescuraRevision,
res.analisisFrescuraFoto||null
);
}
}catch(e){
console.warn(
"T24 GLOBAL foto Frescura:",
e
);
}
try{
const activo=
document.activeElement;
const enInventarios=
typeof seccionActiva!=="undefined"&&
String(seccionActiva)==="inventarios";
const editando=
!!(
enInventarios&&
activo&&
activo!==document.body&&
activo.closest&&
activo.closest("#sec-inventarios")&&
/^(INPUT|TEXTAREA|SELECT)$/.test(
activo.tagName
)
);
if(cambioInventarioFoto||window.T24_INV_REFRESCO_PENDIENTE_===true){
if(typeof invInvalidarBaseLocal_==="function"){
invInvalidarBaseLocal_(deposito);
}
if(enInventarios){
if(editando){
window.T24_INV_REFRESCO_PENDIENTE_=true;
}else if(typeof invActualizarVista==="function"){
window.T24_INV_REFRESCO_PENDIENTE_=false;
window.T24_INV_DELTA_PENDIENTE_=null;
invActualizarVista();
}
}else{
window.T24_INV_REFRESCO_PENDIENTE_=false;
}
}else if(cambioInventarioDatos||window.T24_INV_DELTA_PENDIENTE_){
const delta=
cambioInventarioDatos&&
res.inventarioDelta
?res.inventarioDelta
:window.T24_INV_DELTA_PENDIENTE_;
if(
delta&&
delta.completo!==false&&
Array.isArray(delta.items)&&
typeof invAplicarDeltaGlobal_==="function"
){
if(editando){
window.T24_INV_DELTA_PENDIENTE_=delta;
}else{
window.T24_INV_DELTA_PENDIENTE_=null;
invAplicarDeltaGlobal_(delta);
}
}else if(cambioInventarioDatos){
if(typeof invInvalidarBaseLocal_==="function"){
invInvalidarBaseLocal_(deposito);
}
if(enInventarios&&!editando&&typeof invActualizarVista==="function"){
invActualizarVista();
}else if(editando){
window.T24_INV_REFRESCO_PENDIENTE_=true;
}
}
}
}catch(e){
console.warn(
"T24 GLOBAL vista Inventarios:",
e
);
}
try{
if(
layoutRevision&&
layoutRevision!==layoutLocal&&
typeof layoutAplicarRevisionGlobal_==="function"
){
layoutAplicarRevisionGlobal_(
layoutRevision
);
}
}catch(e){
console.warn(
"T24 GLOBAL Layout:",
e
);
}
try{
 if(typeof t24ViajesGlobalMostrarAlertas_==='function')t24ViajesGlobalMostrarAlertas_(res,deposito);
 const nuevaFoto=Array.isArray(res.viajes)&&Array.isArray(res.viajes7Dias);
 if(nuevaFoto){
  const requiereGuardar=viajesLocal===undefined||Number(viajesLocal)!==viajesRevision||!t24ViajesFotoLocalDisponible_(deposito);
  const persistida=requiereGuardar?t24ViajesGlobalPersistir_(deposito,res):true;
  if(persistida){
   if(typeof t24IEGlobalConciliarFoto_==='function')t24IEGlobalConciliarFoto_(deposito,res.viajes7Dias,Number(res.viajesRevisionJSON)||0);
   if(typeof LOG_VIAJES_REVISION_LOCAL_!=='undefined')LOG_VIAJES_REVISION_LOCAL_[deposito]=viajesRevision;
   T24_GLOBAL_VIAJES_ABIERTOS_[deposito]=res.viajes.length;
   if(typeof logViajesRenderAbiertos_==='function'&&typeof logViajeDepositoActual_==='function'&&logViajeDepositoActual_()===deposito)logViajesRenderAbiertos_(res.viajes);
  }else{console.warn('T24 GLOBAL: no se avanzó la revisión porque la foto local no quedó confirmada.');t24ViajesGlobalMostrarAlertas_({viajesError:'La foto local de viajes no pudo verificarse o guardarse. Se conserva la anterior; no repetir operaciones.'},deposito);}
 }
 if(res.viajesError)console.warn('T24 GLOBAL viajes:',res.viajesError);
}catch(e){console.warn('T24 GLOBAL Viajes:',e);}
try{const movLocal=Object.prototype.hasOwnProperty.call(T24_GLOBAL_MOVIMIENTOS_REV_LOCAL_,deposito)?Number(T24_GLOBAL_MOVIMIENTOS_REV_LOCAL_[deposito])||0:undefined;if(res.movimientosFoto7Dias&&Array.isArray(res.movimientosFoto7Dias.fotos)){t24Hist7Aplicar_(deposito,res.movimientosFoto7Dias);}else if(res.movimientosFotoDia&&Array.isArray(res.movimientosFotoDia.rows)){t24HistDiaAplicar_(deposito,res.movimientosFotoDia.rows,Number(res.movimientosFotoDia.revision||movimientosRevision)||0);}else if(movLocal===undefined&&movimientosRevision===0)T24_GLOBAL_MOVIMIENTOS_REV_LOCAL_[deposito]=0;}catch(e){console.warn("T24 GLOBAL Movimientos:",e);}
try{
if(
reporteRecibido&&
reporteFrescuraRevision&&
typeof T24_REPORTE_FRESCURA_REV_LOCAL_!=="undefined"&&
Number(
T24_REPORTE_FRESCURA_REV_LOCAL_[deposito]||0
)!==reporteFrescuraRevision&&
typeof seccionActiva!=="undefined"&&
String(seccionActiva)==="reporte-frescura"&&
typeof buscarReporteFrescuraWeb==="function"
){
buscarReporteFrescuraWeb(true);
}
}catch(e){
console.warn(
"T24 GLOBAL reporte Frescura:",
e
);
}
try{
if(
controlRecibido&&
controlRevision&&
typeof T24_CONTROL_REV_LOCAL_!=="undefined"&&
Object.prototype.hasOwnProperty.call(
T24_CONTROL_REV_LOCAL_,
deposito
)&&
Number(
T24_CONTROL_REV_LOCAL_[deposito]||0
)!==controlRevision&&
typeof CO_precargarControlOperativoInicio_==="function"
){
const renovar=function(){
Promise.resolve(
CO_precargarControlOperativoInicio_(
true
)
)
.then(function(){
if(
typeof seccionActiva!=="undefined"&&
String(seccionActiva)==="control-operativo"&&
typeof CO_ctrlInit_==="function"
){
if(typeof CO_UI!=="undefined"){
CO_UI.ctrlDomKey="";
}
CO_ctrlInit_(false);
}
})
.catch(function(e){
console.warn(
"No se pudo renovar Control Operativo:",
e
);
});
};
if(
typeof t24EjecutarEnReposo_==="function"
){
t24EjecutarEnReposo_(
renovar,
1200
);
}else{
setTimeout(
renovar,
1200
);
}
}
}catch(e){
console.warn(
"T24 GLOBAL Control Operativo:",
e
);
}
proximoMs=
(Number(
T24_GLOBAL_VIAJES_ABIERTOS_[deposito]
)||0)>0
?3000
:5000;

}catch(e){
console.warn("T24 GLOBAL procesamiento:",e);
}
return proximoMs;
}

function t24GlobalProcesarRespuesta_(res,deposito,desdeBroadcast){const salida=t24GlobalProcesarRespuestaV0_(res,deposito,desdeBroadcast);if(T24_GLOBAL_REANUDACION_PENDIENTE_&&res&&res.status==="OK"&&res.__t24NoBroadcast!==true)t24GlobalMarcarReanudacion_(true,desdeBroadcast===true?"BROADCAST":"SERVIDOR",null);return salida;}

function t24GlobalConsultarObservacionV0_(forzada){
if(
!window.usuarioActivo||
(document.hidden&&!t24GlobalIEPendientes_())
){
t24GlobalProgramar_(5000);
return;
}
if(
typeof estaOperativoOnline==="function"&&
!estaOperativoOnline()
){
t24GlobalProgramar_(5000);
return;
}
if(T24_GLOBAL_OBS_EN_CURSO_){
T24_GLOBAL_OBS_PENDIENTE_=true;
if(forzada===true)T24_GLOBAL_OBS_PENDIENTE_FORZADA_=true;
return;
}
const deposito=t24GlobalDepositoActual_();
if(!deposito){
t24GlobalProgramar_(5000);
return;
}
const borradoresFrescura=
typeof window.t24GlobalPrepararBorradoresFrescura_==="function"
?window.t24GlobalPrepararBorradoresFrescura_()
:null;
const borradoresInventario=
typeof window.t24GlobalPrepararBorradoresInventario_==="function"
?window.t24GlobalPrepararBorradoresInventario_(deposito)
:null;
const viajesOperacionesLocales=typeof t24ViajesLocalPendientesGlobal_==='function'?t24ViajesLocalPendientesGlobal_(deposito):[];const viajesCambiosLocales=typeof t24IEGlobalPendientes_==='function'?t24IEGlobalPendientes_(deposito):[];const cambiosLocales=t24GlobalHayCambiosLocales_(borradoresFrescura,borradoresInventario)||viajesOperacionesLocales.length>0||viajesCambiosLocales.length>0;
const soyLider=t24GlobalIntentarLider_(deposito);
if(!soyLider&&!cambiosLocales){
if(typeof t24DiagInc_==="function")t24DiagInc_("globalEvitadasFollower");
if(forzada===true)t24GlobalPublicar_({tipo:"FORCE",deposito:deposito});
t24GlobalProgramar_(5000);
return;
}
const extendido=soyLider?t24GlobalPrepararExtendido_():false;
const auditoriaLlamadas=soyLider?t24GlobalPrepararAuditoria_():null;const auditoriaEventos=soyLider&&typeof window.t24AuditoriaEventosParaGlobal_==="function"?window.t24AuditoriaEventosParaGlobal_():null;/* 08/12/2026: los registros de actividad viajan con la global */
const viajesIncidenciasLocales=typeof t24IEIncidenciasParaConsultar_==='function'?t24IEIncidenciasParaConsultar_(deposito):[];
const esAdminGlobal=String(window.usuarioActivo&&window.usuarioActivo.rol||'').toUpperCase()==='ADMIN';
const token=++T24_GLOBAL_OBS_TOKEN_;
T24_GLOBAL_OBS_EN_CURSO_=true;
t24GlobalLimpiarWatchdog_();
T24_GLOBAL_OBS_WATCHDOG_=setTimeout(function(){
if(token!==T24_GLOBAL_OBS_TOKEN_||!T24_GLOBAL_OBS_EN_CURSO_)return;
console.warn("T24 GLOBAL: watchdog liberó una llamada bloqueada.");
if(typeof t24DiagWatchdog_==="function")t24DiagWatchdog_(token);
++T24_GLOBAL_OBS_TOKEN_;
t24GlobalFinalizarCiclo_(5000);
},20000);
if(typeof t24DiagInicioGlobal_==="function")t24DiagInicioGlobal_(token);
google.script.run
.withSuccessHandler(function(res){
if(token!==T24_GLOBAL_OBS_TOKEN_)return;
if(typeof t24DiagFinGlobal_==="function")t24DiagFinGlobal_(token,!!(res&&res.status==="OK"));
if(T24_GLOBAL_REANUDACION_PENDIENTE_&&res&&res.status==="OK"&&String(res.deposito||deposito).trim().toUpperCase()===String(deposito).trim().toUpperCase()&&typeof t24GlobalMarcarReanudacion_==="function")t24GlobalMarcarReanudacion_(true,"SERVIDOR",null);
let proximoMs=5000;
try{
proximoMs=t24GlobalProcesarRespuesta_(res,deposito,false);
if(res&&res.status==="OK"&&res.__t24NoBroadcast!==true)t24GlobalBroadcastRespuesta_(deposito,res);
}catch(e){
console.warn("T24 GLOBAL procesamiento:",e);
}finally{
t24GlobalFinalizarCiclo_(proximoMs);
}
})
.withFailureHandler(function(err){
if(token!==T24_GLOBAL_OBS_TOKEN_)return;
if(typeof t24DiagFinGlobal_==="function")t24DiagFinGlobal_(token,false);
console.warn("T24 GLOBAL error:",err);
t24GlobalFinalizarCiclo_(5000);
})
.obtenerEstadoGlobalT24App({
deposito:deposito,
auditoriaLlamadas:auditoriaLlamadas, auditoriaEventos:auditoriaEventos,
extendido:extendido,
movimientosDiaActivo:
typeof seccionActiva!=="undefined"&&
String(seccionActiva)==="ingresos",
movimientosRevisionLocal:
Object.prototype.hasOwnProperty.call(
T24_GLOBAL_MOVIMIENTOS_REV_LOCAL_,
deposito
)
?Number(T24_GLOBAL_MOVIMIENTOS_REV_LOCAL_[deposito])||0
:0,
viajesRevisionLocal:typeof t24ViajesFotoRevisionConfirmada_==='function'?Number(t24ViajesFotoRevisionConfirmada_(deposito))||0:0,
viajesFotoLocal:typeof t24ViajesFotoLocalDisponible_==='function'?t24ViajesFotoLocalDisponible_(deposito):false,viajesOperacionesLocales:viajesOperacionesLocales,viajesCambiosLocales:viajesCambiosLocales,viajesIncidenciasLocales:viajesIncidenciasLocales,viajesCtx:(viajesOperacionesLocales.length||viajesCambiosLocales.length||viajesIncidenciasLocales.length)&&typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null,
incidenciasRevisionLocal:!esAdminGlobal?null:Object.prototype.hasOwnProperty.call(window.T24_INCIDENCIAS_REV_LOCAL_||{},deposito)?Number(window.T24_INCIDENCIAS_REV_LOCAL_[deposito]):-1,
analisisFrescuraRevisionLocal:
typeof window.afLeerRevisionFotoGlobalLocal_==="function"
?Number(window.afLeerRevisionFotoGlobalLocal_())||0
:0,
borradoresFrescura:borradoresFrescura,
borradoresInventario:borradoresInventario
});
}

function t24GlobalConsultarObservacion_(forzada){if(T24_GLOBAL_REPOSO_===true&&!t24GlobalTienePendientesReposo_()){if(typeof t24DiagInc_==="function")t24DiagInc_("globalEvitadasReposo");return;}return t24GlobalConsultarObservacionV0_(forzada);}

function t24GlobalObservacionIniciarV0_(){T24_GLOBAL_HABILITADA_=true;t24GlobalCanalIniciar_();t24GlobalLiderHeartbeatIniciar_();if(!T24_GLOBAL_EVENTOS_INSTALADOS_){T24_GLOBAL_EVENTOS_INSTALADOS_=true;document.addEventListener("visibilitychange",function(){if(document.hidden){t24GlobalLiberarLider_();if(t24GlobalIEPendientes_())setTimeout(t24GlobalForzar_,0);return;}setTimeout(t24GlobalForzar_,250);});window.addEventListener("online",function(){setTimeout(t24GlobalForzar_,400);});window.addEventListener("pagehide",function(){t24GlobalLiberarLider_();});}if(T24_GLOBAL_OBS_TIMER_||T24_GLOBAL_OBS_EN_CURSO_)return;t24GlobalConsultarObservacion_(false);}

function t24GlobalObservacionIniciar_(){if(typeof aeSoloPreparar_==="function"&&aeSoloPreparar_())return;t24GlobalInstalarActividad_();return t24GlobalObservacionIniciarV0_();}

var T24_GLOBAL_INACTIVIDAD_MS_=60000,T24_GLOBAL_REPOSO_=false,T24_GLOBAL_REPOSO_DESDE_=0,T24_GLOBAL_REPOSO_INTERVALO_MS_=5000,T24_GLOBAL_ULTIMA_ACTIVIDAD_=Date.now(),T24_GLOBAL_ACTIVIDAD_TIMER_=null,T24_GLOBAL_ACTIVIDAD_ULTIMO_EVENTO_=0,T24_GLOBAL_REANUDACION_PENDIENTE_=false,T24_GLOBAL_REANUDACION_DESDE_=0,T24_GLOBAL_REANUDACION_MOTIVO_="",T24_GLOBAL_REANUDACION_ERROR_TIMER_=null,T24_GLOBAL_ACTIVIDAD_INSTALADA_=false;

function t24GlobalActividadModulo_(){return String(typeof seccionActiva!=="undefined"?seccionActiva:"inicio").trim().toLowerCase()||"inicio";}

function t24GlobalActividadDispositivo_(){try{const c=typeof t24ContextoSesionDispositivo_==="function"?t24ContextoSesionDispositivo_():null;return String(c&&c.deviceId||"").trim();}catch(e){return"";}}

function t24GlobalAuditarInactividad_(tipo,extra){try{if(typeof window.t24AuditoriaInactividadRegistrar_!=="function")return;window.t24AuditoriaInactividadRegistrar_(tipo,Object.assign({modulo:t24GlobalActividadModulo_(),dispositivoId:t24GlobalActividadDispositivo_()},extra||{}));}catch(e){console.warn("T24 reposo auditoría:",e);}}

// Movimientos de Ingresos/Egresos guardados en este dispositivo que todavía no llegaron al JSON.
function t24GlobalIEPendientes_(){try{const dep=typeof t24GlobalDepositoActual_==="function"?t24GlobalDepositoActual_():"";return!!dep&&typeof t24IEGlobalPendientes_==="function"&&t24IEGlobalPendientes_(dep).length>0;}catch(e){return false;}}

function t24GlobalTienePendientesReposo_(){try{if(T24_GLOBAL_OBS_EN_CURSO_)return true;if(t24GlobalIEPendientes_())return true;if(typeof pollingActualizacionBase!=="undefined"&&pollingActualizacionBase)return true;if(typeof BWC_COLA_CLIENTE_==="object"&&BWC_COLA_CLIENTE_&&Object.keys(BWC_COLA_CLIENTE_).length)return true;if(T24_GLOBAL_OBS_ULTIMO_&&T24_GLOBAL_OBS_ULTIMO_.viajesSync&&Number(T24_GLOBAL_OBS_ULTIMO_.viajesSync.pendientes||0)>0)return true;const dep=typeof t24GlobalDepositoActual_==="function"?t24GlobalDepositoActual_():"";if(dep&&typeof t24ViajesLocalOps_==="function"&&Object.values(t24ViajesLocalOps_(dep)||{}).some(x=>x&&["PENDIENTE","INCIERTA"].includes(String(x.estado||"").toUpperCase())))return true;}catch(e){console.warn("T24 reposo: lectura de viajes pendientes:",e);}return false;}

function t24GlobalProgramarReposo_(){if(T24_GLOBAL_ACTIVIDAD_TIMER_){clearTimeout(T24_GLOBAL_ACTIVIDAD_TIMER_);T24_GLOBAL_ACTIVIDAD_TIMER_=null;}if(!window.usuarioActivo||T24_GLOBAL_REPOSO_)return;const limite=Math.max(1000,Number(T24_GLOBAL_INACTIVIDAD_MS_)||60000),falta=Math.max(250,limite-(Date.now()-Number(T24_GLOBAL_ULTIMA_ACTIVIDAD_||Date.now())));T24_GLOBAL_ACTIVIDAD_TIMER_=setTimeout(function(){T24_GLOBAL_ACTIVIDAD_TIMER_=null;t24GlobalEntrarReposo_();},falta);}

function t24GlobalEntrarReposo_(){if(!window.usuarioActivo||T24_GLOBAL_REPOSO_)return;const ahora=Date.now(),transcurrido=ahora-Number(T24_GLOBAL_ULTIMA_ACTIVIDAD_||ahora);if(transcurrido<(Number(T24_GLOBAL_INACTIVIDAD_MS_)||60000)){t24GlobalProgramarReposo_();return;}if(t24GlobalTienePendientesReposo_()){T24_GLOBAL_ACTIVIDAD_TIMER_=setTimeout(function(){T24_GLOBAL_ACTIVIDAD_TIMER_=null;t24GlobalEntrarReposo_();},3000);return;}T24_GLOBAL_REPOSO_=true;T24_GLOBAL_REPOSO_DESDE_=ahora;const dep=typeof t24GlobalDepositoActual_==="function"?t24GlobalDepositoActual_():"";T24_GLOBAL_REPOSO_INTERVALO_MS_=(Number(T24_GLOBAL_VIAJES_ABIERTOS_&&T24_GLOBAL_VIAJES_ABIERTOS_[dep])||0)>0?3000:5000;if(T24_GLOBAL_OBS_TIMER_){clearTimeout(T24_GLOBAL_OBS_TIMER_);T24_GLOBAL_OBS_TIMER_=null;}if(typeof t24GlobalLiberarLider_==="function")try{t24GlobalLiberarLider_(dep);}catch(e){}if(typeof t24DiagInc_==="function")t24DiagInc_("globalReposoEntradas");t24GlobalAuditarInactividad_("REPOSO",{fecha:new Date(ahora).toISOString(),intervaloMs:T24_GLOBAL_REPOSO_INTERVALO_MS_});}

function t24GlobalMarcarReanudacion_(ok,origen,detalle){if(!T24_GLOBAL_REANUDACION_PENDIENTE_)return;const ahora=Date.now(),ms=Math.max(0,ahora-Number(T24_GLOBAL_REANUDACION_DESDE_||ahora));if(ok===true){T24_GLOBAL_REANUDACION_PENDIENTE_=false;if(T24_GLOBAL_REANUDACION_ERROR_TIMER_){clearTimeout(T24_GLOBAL_REANUDACION_ERROR_TIMER_);T24_GLOBAL_REANUDACION_ERROR_TIMER_=null;}if(typeof t24DiagInc_==="function")t24DiagInc_("globalReanudacionesOk");if(typeof T24_GLOBAL_AUD_ULTIMO_ENVIO_!=="undefined")T24_GLOBAL_AUD_ULTIMO_ENVIO_=0;t24GlobalAuditarInactividad_("REANUDACION_OK",{fecha:new Date(ahora).toISOString(),reanudacionMs:ms,origen:String(origen||"SERVIDOR"),motivo:T24_GLOBAL_REANUDACION_MOTIVO_});return;}if(typeof t24DiagInc_==="function")t24DiagInc_("globalReanudacionesError");if(typeof T24_GLOBAL_AUD_ULTIMO_ENVIO_!=="undefined")T24_GLOBAL_AUD_ULTIMO_ENVIO_=0;t24GlobalAuditarInactividad_("REANUDACION_ERROR",{fecha:new Date(ahora).toISOString(),reanudacionMs:ms,origen:String(origen||"SERVIDOR"),motivo:T24_GLOBAL_REANUDACION_MOTIVO_,error:String(detalle&&detalle.message?detalle.message:detalle||"Sin respuesta global").slice(0,180)});}

function t24GlobalSalirReposo_(motivo,disparar){const ahora=Date.now();T24_GLOBAL_ULTIMA_ACTIVIDAD_=ahora;T24_GLOBAL_ACTIVIDAD_ULTIMO_EVENTO_=ahora;if(!T24_GLOBAL_REPOSO_){t24GlobalProgramarReposo_();return false;}const ms=Math.max(0,ahora-Number(T24_GLOBAL_REPOSO_DESDE_||ahora)),intervalo=Math.max(2500,Number(T24_GLOBAL_REPOSO_INTERVALO_MS_)||5000),evitados=Math.max(0,Math.floor(ms/intervalo));T24_GLOBAL_REPOSO_=false;T24_GLOBAL_REPOSO_DESDE_=0;T24_GLOBAL_REANUDACION_PENDIENTE_=true;T24_GLOBAL_REANUDACION_DESDE_=ahora;T24_GLOBAL_REANUDACION_MOTIVO_=String(motivo||"actividad");if(typeof t24DiagInc_==="function"){t24DiagInc_("globalDespertares");t24DiagInc_("globalCiclosEvitadosEstimados",evitados);}t24GlobalAuditarInactividad_("DESPERTAR",{fecha:new Date(ahora).toISOString(),msReposo:ms,ciclosEvitadosEstimados:evitados,motivo:T24_GLOBAL_REANUDACION_MOTIVO_});if(typeof T24_GLOBAL_AUD_ULTIMO_ENVIO_!=="undefined")T24_GLOBAL_AUD_ULTIMO_ENVIO_=0;if(T24_GLOBAL_REANUDACION_ERROR_TIMER_)clearTimeout(T24_GLOBAL_REANUDACION_ERROR_TIMER_);T24_GLOBAL_REANUDACION_ERROR_TIMER_=setTimeout(function(){T24_GLOBAL_REANUDACION_ERROR_TIMER_=null;if(T24_GLOBAL_REANUDACION_PENDIENTE_)t24GlobalMarcarReanudacion_(false,"TIMEOUT","No llegó una sincronización global válida dentro de 25 s del despertar.");},25000);t24GlobalProgramarReposo_();if(typeof t24ControlarSesionDispositivo_==="function")try{t24ControlarSesionDispositivo_(true);}catch(e){}if(disparar!==false&&typeof t24GlobalForzar_==="function")setTimeout(t24GlobalForzar_,0);return true;}

function t24GlobalRegistrarActividad_(motivo,ev){if(ev&&ev.isTrusted===false)return;if(!window.usuarioActivo)return;const ahora=Date.now();if(T24_GLOBAL_REPOSO_){t24GlobalSalirReposo_(motivo,true);return;}if(ahora-Number(T24_GLOBAL_ACTIVIDAD_ULTIMO_EVENTO_||0)<750)return;T24_GLOBAL_ACTIVIDAD_ULTIMO_EVENTO_=ahora;T24_GLOBAL_ULTIMA_ACTIVIDAD_=ahora;t24GlobalProgramarReposo_();}

function t24GlobalInstalarActividad_(){if(T24_GLOBAL_ACTIVIDAD_INSTALADA_)return;T24_GLOBAL_ACTIVIDAD_INSTALADA_=true;const h=function(ev){t24GlobalRegistrarActividad_(ev&&ev.type?ev.type:"actividad",ev);};["pointerdown","pointermove","touchstart","wheel","keydown","input","change"].forEach(function(n){document.addEventListener(n,h,{capture:true,passive:true});});window.addEventListener("scroll",h,{capture:true,passive:true});window.addEventListener("focus",h,{passive:true});document.addEventListener("visibilitychange",function(ev){if(!document.hidden)t24GlobalRegistrarActividad_("visibilitychange",ev);});T24_GLOBAL_ULTIMA_ACTIVIDAD_=Date.now();t24GlobalProgramarReposo_();}

