
var BWC_COLA_CLIENTE_={};

var BWC_TIMER_CLIENTE_=null;

var BWC_ENVIANDO_CLIENTE_={};

var BWC_SINCRONIZANDO_CLIENTE_={};

var BWC_VERIFICANDO_ESTADO_={};

var BWC_MONITOR_TIMER_=null;

var BWC_MONITOR_INICIADO_=false;

function bwcModuloCliente_(valor){const modulo=String(valor||"").trim().toUpperCase().replace(/\s+/g,"_");if(modulo==="INVENTARIO"||modulo==="INVENTARIOS")return"INVENTARIOS";if(modulo==="ANALISIS_FRESCURA")return"ANALISIS_FRESCURA";return"";}

function bwcDepositoCliente_(valor){const dep=String(valor||"").trim().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");if(dep==="CAMPANA"||dep==="F522")return"CAMPANA";if(dep==="ESCOBAR"||dep==="ESCOBAR2"||dep==="ESCOBAR 2"||dep==="F708")return"ESCOBAR 2";return"";}

function bwcVersionLocalKey_(modulo,deposito){return"T24_BWC_VERSION|"+modulo+"|"+deposito;}

function bwcLeerVersionLocal_(modulo,deposito){try{return Number(localStorage.getItem(bwcVersionLocalKey_(modulo,deposito)))||0;}catch(e){return 0;}}

function bwcGuardarVersionLocal_(modulo,deposito,version){try{localStorage.setItem(bwcVersionLocalKey_(modulo,deposito),String(Number(version)||1));}catch(e){}}

function bwcRevisionLocalKey_(modulo,deposito){return"T24_BWC_REVISION|"+modulo+"|"+deposito;}

function bwcLeerRevisionLocal_(modulo,deposito){try{return Number(localStorage.getItem(bwcRevisionLocalKey_(modulo,deposito)))||0;}catch(e){return 0;}}

function bwcGuardarRevisionLocal_(modulo,deposito,revision){try{localStorage.setItem(bwcRevisionLocalKey_(modulo,deposito),String(Number(revision)||0));}catch(e){}}

function bwcUsuarioCliente_(){if(window.usuarioActivo)return String(usuarioActivo.email||usuarioActivo.usuario||usuarioActivo.nombre||usuarioActivo.clave||"APP").trim();return"APP";}

function bwcFechaMsCliente_(valor){const ms=new Date(String(valor||"")).getTime();return isNaN(ms)?0:ms;}

function bwcClaveLocal_(modulo,deposito,clave,datos){if(modulo==="INVENTARIOS")return"T24_INV_BORRADOR_"+deposito+"_"+String(clave||"").trim();if(modulo==="ANALISIS_FRESCURA"){const obj=datos||{},codigo=String(obj.codigo||String(clave||"").split("|")[0]||"").trim(),vencimiento=String(obj.vencimiento||String(clave||"").split("|").slice(1).join("|")||"").trim();if(typeof afClaveBorradorFrescuraIndex_==="function")return afClaveBorradorFrescuraIndex_(deposito,codigo,vencimiento);return"T24_AF_BORRADOR_|"+deposito+"|"+codigo+"|"+vencimiento;}return"";}

function bwcLeerLocal_(modulo,deposito,clave,datos){try{const key=bwcClaveLocal_(modulo,deposito,clave,datos);if(!key)return null;const raw=localStorage.getItem(key);return raw?JSON.parse(raw):null;}catch(e){return null;}}

function bwcGuardarLocal_(modulo,deposito,clave,datos,fechaServidor){try{const key=bwcClaveLocal_(modulo,deposito,clave,datos);if(!key)return;const copia=Object.assign({},datos||{});copia.fecha=fechaServidor||copia.fecha||new Date().toISOString();localStorage.setItem(key,JSON.stringify(copia));}catch(e){console.warn("No se pudo guardar borrador compartido local:",e);}}

function bwcEliminarLocal_(modulo,deposito,clave,datos){try{const key=bwcClaveLocal_(modulo,deposito,clave,datos);if(key)localStorage.removeItem(key);}catch(e){}}

function bwcLimpiarLocalModuloDeposito_(modulo,deposito){const borrar=[];try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(!key)continue;if(modulo==="INVENTARIOS"&&key.indexOf("T24_INV_BORRADOR_"+deposito+"_")===0)borrar.push(key);if(modulo==="ANALISIS_FRESCURA"&&key.indexOf("T24_AF_BORRADOR_|"+deposito+"|")===0)borrar.push(key);}borrar.forEach(function(key){localStorage.removeItem(key);});}catch(e){console.warn("No se pudieron limpiar borradores locales:",e);}}

function bwcAplicarVersionesResetCliente_(moduloEntrada,versiones){const modulo=bwcModuloCliente_(moduloEntrada);versiones=versiones||{};Object.keys(versiones).forEach(function(depEntrada){const deposito=bwcDepositoCliente_(depEntrada);if(!deposito)return;bwcLimpiarLocalModuloDeposito_(modulo,deposito);bwcGuardarVersionLocal_(modulo,deposito,versiones[depEntrada]);bwcGuardarRevisionLocal_(modulo,deposito,0);});}

function bwcSincronizarModuloCompartidoV0_(moduloEntrada,depositosEntrada,alFinalizar){const modulo=bwcModuloCliente_(moduloEntrada);const depositos=(Array.isArray(depositosEntrada)?depositosEntrada:[depositosEntrada]).map(bwcDepositoCliente_).filter(function(dep,i,arr){return dep&&arr.indexOf(dep)===i;});if(!modulo||!depositos.length){if(typeof alFinalizar==="function")alFinalizar(null);return;}if(modulo==="ANALISIS_FRESCURA"||modulo==="INVENTARIOS"){if(typeof alFinalizar==="function")alFinalizar({status:"OK",modulo:modulo,depositos:depositos,sinLlamadaPropia:true});if(typeof t24GlobalForzar_==="function")setTimeout(t24GlobalForzar_,0);return;}if(typeof estaOperativoOnline==="function"&&!estaOperativoOnline()){if(typeof alFinalizar==="function")alFinalizar(null);return;}const firma=modulo+"|"+depositos.join("|");if(BWC_SINCRONIZANDO_CLIENTE_[firma])return;BWC_SINCRONIZANDO_CLIENTE_[firma]=true;google.script.run.withSuccessHandler(function(res){delete BWC_SINCRONIZANDO_CLIENTE_[firma];if(!res||res.status!=="OK"){if(typeof alFinalizar==="function")alFinalizar(res||null);return;}const versiones=res.versiones||{},revisiones=res.revisiones||{};Object.keys(versiones).forEach(function(depEntrada){const dep=bwcDepositoCliente_(depEntrada),servidor=Number(versiones[depEntrada])||1,local=bwcLeerVersionLocal_(modulo,dep);if(local&&local!==servidor)bwcLimpiarLocalModuloDeposito_(modulo,dep);bwcGuardarVersionLocal_(modulo,dep,servidor);});(res.eliminados||[]).forEach(function(item){const dep=bwcDepositoCliente_(item.deposito),local=bwcLeerLocal_(modulo,dep,item.clave,null),fechaLocal=local?bwcFechaMsCliente_(local.fecha):0,fechaServidor=bwcFechaMsCliente_(item.fecha);if(!local||fechaServidor>=fechaLocal)bwcEliminarLocal_(modulo,dep,item.clave,local||null);});(res.items||[]).forEach(function(item){const dep=bwcDepositoCliente_(item.deposito),local=bwcLeerLocal_(modulo,dep,item.clave,item.datos),fechaLocal=local?bwcFechaMsCliente_(local.fecha):0,fechaServidor=bwcFechaMsCliente_(item.fecha);if(local&&fechaLocal>fechaServidor){bwcProgramarCambioCompartido_(modulo,{deposito:dep,clave:item.clave,datos:local});return;}bwcGuardarLocal_(modulo,dep,item.clave,item.datos,item.fecha);});Object.keys(revisiones).forEach(function(depEntrada){const dep=bwcDepositoCliente_(depEntrada);if(dep)bwcGuardarRevisionLocal_(modulo,dep,revisiones[depEntrada]);});if(typeof alFinalizar==="function")alFinalizar(res);}).withFailureHandler(function(error){delete BWC_SINCRONIZANDO_CLIENTE_[firma];console.warn("No se pudieron leer borradores compartidos:",error);if(typeof alFinalizar==="function")alFinalizar(null);}).obtenerBorradoresCompartidosApp({modulo:modulo,depositos:depositos});}

function bwcProgramarCambioCompartidoV0_(moduloEntrada,item){const modulo=bwcModuloCliente_(moduloEntrada);item=item||{};const deposito=bwcDepositoCliente_(item.deposito),clave=String(item.clave||"").trim();if(!modulo||!deposito||!clave)return;const token=Date.now()+"_"+Math.random(),key=modulo+"|"+deposito+"|"+clave;BWC_COLA_CLIENTE_[key]={modulo:modulo,deposito:deposito,clave:clave,datos:item.eliminar===true?null:item.datos||{},eliminar:item.eliminar===true,token:token};if(modulo==="ANALISIS_FRESCURA"||modulo==="INVENTARIOS"){if(typeof t24GlobalForzar_==="function")setTimeout(t24GlobalForzar_,0);return;}clearTimeout(BWC_TIMER_CLIENTE_);BWC_TIMER_CLIENTE_=setTimeout(bwcEnviarColaCompartida_,500);}

function bwcEnviarColaCompartida_(){if(typeof estaOperativoOnline==="function"&&!estaOperativoOnline()){clearTimeout(BWC_TIMER_CLIENTE_);BWC_TIMER_CLIENTE_=setTimeout(bwcEnviarColaCompartida_,5000);return;}if(typeof google==="undefined"||!google.script||!google.script.run){clearTimeout(BWC_TIMER_CLIENTE_);BWC_TIMER_CLIENTE_=setTimeout(bwcEnviarColaCompartida_,5000);return;}const porModulo={};Object.keys(BWC_COLA_CLIENTE_).forEach(function(key){const item=BWC_COLA_CLIENTE_[key];if(!item)return;if(item.modulo==="ANALISIS_FRESCURA"||item.modulo==="INVENTARIOS")return;if(!porModulo[item.modulo])porModulo[item.modulo]=[];porModulo[item.modulo].push({key:key,item:item});});Object.keys(porModulo).forEach(function(modulo){if(BWC_ENVIANDO_CLIENTE_[modulo])return;const grupo=porModulo[modulo];if(!grupo.length)return;const versiones={};grupo.forEach(function(x){versiones[x.item.deposito]=bwcLeerVersionLocal_(modulo,x.item.deposito);});BWC_ENVIANDO_CLIENTE_[modulo]=true;google.script.run.withSuccessHandler(function(res){BWC_ENVIANDO_CLIENTE_[modulo]=false;if(res&&res.status==="VERSION_DESACTUALIZADA"){grupo.forEach(function(x){const actual=BWC_COLA_CLIENTE_[x.key];if(actual&&actual.token===x.item.token)delete BWC_COLA_CLIENTE_[x.key];});bwcSincronizarModuloCompartido_(modulo,res.depositos||Object.keys(res.versiones||{}),null);console.warn("Se descartaron borradores antiguos porque hubo un Reset en otro dispositivo.");return;}if(!res||res.status!=="OK"){clearTimeout(BWC_TIMER_CLIENTE_);BWC_TIMER_CLIENTE_=setTimeout(bwcEnviarColaCompartida_,5000);return;}Object.keys(res.versiones||{}).forEach(function(depEntrada){const dep=bwcDepositoCliente_(depEntrada);if(dep)bwcGuardarVersionLocal_(modulo,dep,res.versiones[depEntrada]);});Object.keys(res.revisiones||{}).forEach(function(depEntrada){const dep=bwcDepositoCliente_(depEntrada);if(dep)bwcGuardarRevisionLocal_(modulo,dep,res.revisiones[depEntrada]);});grupo.forEach(function(x){const actual=BWC_COLA_CLIENTE_[x.key];if(actual&&actual.token===x.item.token)delete BWC_COLA_CLIENTE_[x.key];});if(Object.keys(BWC_COLA_CLIENTE_).length){clearTimeout(BWC_TIMER_CLIENTE_);BWC_TIMER_CLIENTE_=setTimeout(bwcEnviarColaCompartida_,250);}}).withFailureHandler(function(error){BWC_ENVIANDO_CLIENTE_[modulo]=false;console.warn("No se pudieron sincronizar borradores compartidos:",error);clearTimeout(BWC_TIMER_CLIENTE_);BWC_TIMER_CLIENTE_=setTimeout(bwcEnviarColaCompartida_,5000);}).guardarBorradoresCompartidosApp({modulo:modulo,versiones:versiones,usuario:bwcUsuarioCliente_(),items:grupo.map(function(x){return{deposito:x.item.deposito,clave:x.item.clave,datos:x.item.datos,eliminar:x.item.eliminar};})});});}

var BWC_GLOBAL_FRESCURA_ENVIO_=null;

function bwcClaveColaCompartida_(modulo,deposito,clave){return String(modulo||"")+"|"+String(deposito||"")+"|"+String(clave||"");}

function bwcDescartarColaFrescuraDeposito_(deposito){deposito=bwcDepositoCliente_(deposito);if(!deposito)return;Object.keys(BWC_COLA_CLIENTE_).forEach(function(key){const item=BWC_COLA_CLIENTE_[key];if(item&&item.modulo==="ANALISIS_FRESCURA"&&item.deposito===deposito)delete BWC_COLA_CLIENTE_[key];});}

function bwcPrepararCambiosGlobalFrescura_(){const modulo="ANALISIS_FRESCURA",grupo=[];Object.keys(BWC_COLA_CLIENTE_).forEach(function(key){const item=BWC_COLA_CLIENTE_[key];if(!item||item.modulo!==modulo)return;grupo.push({key:key,token:item.token,deposito:item.deposito,clave:item.clave,datos:item.datos,eliminar:item.eliminar===true});});if(!grupo.length){BWC_GLOBAL_FRESCURA_ENVIO_=null;return null;}const versiones={};grupo.forEach(function(x){if(!Object.prototype.hasOwnProperty.call(versiones,x.deposito))versiones[x.deposito]=bwcLeerVersionLocal_(modulo,x.deposito);});BWC_GLOBAL_FRESCURA_ENVIO_={versiones:Object.assign({},versiones),items:grupo.map(function(x){return{key:x.key,token:x.token,deposito:x.deposito};})};return{modulo:modulo,versiones:versiones,usuario:bwcUsuarioCliente_(),items:grupo.map(function(x){return{deposito:x.deposito,clave:x.clave,datos:x.datos,eliminar:x.eliminar};})};}

function bwcConfirmarCambiosGlobalFrescura_(res){const modulo="ANALISIS_FRESCURA",envio=BWC_GLOBAL_FRESCURA_ENVIO_;BWC_GLOBAL_FRESCURA_ENVIO_=null;if(!envio||!res)return false;const versionesServidor=res.versiones||{},revisionesServidor=res.revisiones||{};Object.keys(versionesServidor).forEach(function(depEntrada){const dep=bwcDepositoCliente_(depEntrada);if(dep)bwcGuardarVersionLocal_(modulo,dep,versionesServidor[depEntrada]);});Object.keys(revisionesServidor).forEach(function(depEntrada){const dep=bwcDepositoCliente_(depEntrada);if(dep)bwcGuardarRevisionLocal_(modulo,dep,revisionesServidor[depEntrada]);});if(res.status==="VERSION_DESACTUALIZADA"){const afectados=Array.isArray(res.depositos)?res.depositos:Object.keys(versionesServidor);afectados.forEach(function(depEntrada){const dep=bwcDepositoCliente_(depEntrada);if(!dep)return;const versionEnviada=Number(envio.versiones[dep])||0;if(versionEnviada>0){bwcDescartarColaFrescuraDeposito_(dep);bwcLimpiarLocalModuloDeposito_(modulo,dep);}});return false;}if(res.status!=="OK")return false;
if(res.ackCambios!==true)return false;

envio.items.forEach(function(x){
  const actual=BWC_COLA_CLIENTE_[x.key];

  if(
    actual &&
    actual.token===x.token
  ){
    delete BWC_COLA_CLIENTE_[x.key];
  }
});

return true;}

function bwcRefrescarVistaTrasCambioRemoto_(modulo){const sec=typeof seccionActiva!=="undefined"?String(seccionActiva||""):"";if(modulo==="INVENTARIOS"&&sec==="inventarios"&&Array.isArray(invDatosActuales)&&invDatosActuales.length&&typeof invRenderTabla==="function"){invRenderTabla(invDatosActuales);return;}if(modulo!=="ANALISIS_FRESCURA"||sec!=="analisis-frescura")return;if(typeof bwcVistaTieneEdicionActiva_==="function"&&bwcVistaTieneEdicionActiva_(modulo)){try{if(window.__T24_AF_REFRESCO_REMOTO_TIMER__)clearTimeout(window.__T24_AF_REFRESCO_REMOTO_TIMER__);}catch(e){}window.__T24_AF_REFRESCO_REMOTO_TIMER__=setTimeout(function esperarRefrescoFrescura_(){if(typeof bwcVistaTieneEdicionActiva_==="function"&&bwcVistaTieneEdicionActiva_("ANALISIS_FRESCURA")){window.__T24_AF_REFRESCO_REMOTO_TIMER__=setTimeout(esperarRefrescoFrescura_,300);return;}window.__T24_AF_REFRESCO_REMOTO_TIMER__=null;bwcRefrescarVistaTrasCambioRemoto_("ANALISIS_FRESCURA");},300);return;}try{if(window.__T24_AF_REFRESCO_REMOTO_TIMER__)clearTimeout(window.__T24_AF_REFRESCO_REMOTO_TIMER__);}catch(e){}window.__T24_AF_REFRESCO_REMOTO_TIMER__=null;const vista={x:window.scrollX||window.pageXOffset||0,y:window.scrollY||window.pageYOffset||0,clave:"",top:0,scrollLeft:0};try{const filas=document.querySelectorAll("#contenedorAnalisisFrescura [data-af-row='1']");for(let i=0;i<filas.length;i++){const rect=filas[i].getBoundingClientRect();if(rect.bottom>0&&rect.top<window.innerHeight){vista.clave=[filas[i].getAttribute("data-deposito")||"",filas[i].getAttribute("data-codigo")||"",filas[i].getAttribute("data-vencimiento")||""].join("|");vista.top=rect.top;break;}}const tabla=document.querySelector("#contenedorAnalisisFrescura .table-responsive");if(tabla)vista.scrollLeft=tabla.scrollLeft||0;}catch(e){}function restaurarVista_(){requestAnimationFrame(function(){requestAnimationFrame(function(){try{let restaurado=false;if(vista.clave){const partes=vista.clave.split("|"),filas=document.querySelectorAll("#contenedorAnalisisFrescura [data-af-row='1']");for(let i=0;i<filas.length;i++){if((filas[i].getAttribute("data-deposito")||"")===partes[0]&&(filas[i].getAttribute("data-codigo")||"")===partes[1]&&(filas[i].getAttribute("data-vencimiento")||"")===partes.slice(2).join("|")){const rect=filas[i].getBoundingClientRect(),yActual=window.scrollY||window.pageYOffset||0;window.scrollTo(vista.x,yActual+(rect.top-vista.top));restaurado=true;break;}}}if(!restaurado)window.scrollTo(vista.x,vista.y);const tabla=document.querySelector("#contenedorAnalisisFrescura .table-responsive");if(tabla)tabla.scrollLeft=vista.scrollLeft;}catch(e){}});});}if(typeof afUltimaRespuestaAnalisisFrescuraIndex!=="undefined"&&afUltimaRespuestaAnalisisFrescuraIndex&&typeof renderAnalisisFrescuraIndex==="function"){afUltimaRespuestaAnalisisFrescuraIndex.__mantenerLimite=true;try{renderAnalisisFrescuraIndex(afUltimaRespuestaAnalisisFrescuraIndex);}finally{delete afUltimaRespuestaAnalisisFrescuraIndex.__mantenerLimite;}restaurarVista_();return;}if(typeof afLeerSnapshotSelladoIndex_==="function"&&typeof afMostrarSnapshotSelladoIndex_==="function"){Promise.resolve(afLeerSnapshotSelladoIndex_()).then(function(snap){if(!snap)return;if(typeof seccionActiva==="undefined"||String(seccionActiva)!=="analisis-frescura")return;if(typeof bwcVistaTieneEdicionActiva_==="function"&&bwcVistaTieneEdicionActiva_(modulo))return;afMostrarSnapshotSelladoIndex_(snap);restaurarVista_();}).catch(function(e){console.warn("No se pudo refrescar Frescura tras cambio remoto:",e);});}}

function bwcTieneColaModulo_(modulo){
  return Object.keys(BWC_COLA_CLIENTE_).some(function(key){
    const item=BWC_COLA_CLIENTE_[key];
    return item&&item.modulo===modulo;
  });
}

function bwcContextoMonitorActivo_(){
  if(document.hidden)return null;

  if(
    typeof estaOperativoOnline==="function"&&
    !estaOperativoOnline()
  )return null;

  const sec=
    typeof seccionActiva!=="undefined"
      ?String(seccionActiva||"")
      :"";

  if(sec==="inventarios"){
    let deposito="";

    if(typeof invLeerDepositoSeleccionado==="function"){
      deposito=invLeerDepositoSeleccionado();
    }else if(typeof invDepositoActivo==="function"){
      deposito=invDepositoActivo();
    }

    deposito=bwcDepositoCliente_(deposito);

    if(!deposito)return null;

    return{
      modulo:"INVENTARIOS",
      depositos:[deposito]
    };
  }

  if(sec==="analisis-frescura"){
    return{
      modulo:"ANALISIS_FRESCURA",
      depositos:["CAMPANA","ESCOBAR 2"]
    };
  }

  return null;
}

function bwcVistaTieneEdicionActiva_(modulo){
  const activo=document.activeElement;

  if(!activo||activo===document.body)return false;

  if(modulo==="INVENTARIOS"){
    return!!(
      activo.closest&&
      activo.closest("#inventarioModulo")&&
      /^(INPUT|TEXTAREA|SELECT)$/.test(activo.tagName)
    );
  }

  if(modulo==="ANALISIS_FRESCURA"){
    return!!(
      activo.closest&&
      activo.closest("#sec-analisis-frescura")&&
      /^(INPUT|TEXTAREA|SELECT)$/.test(activo.tagName)
    );
  }

  return false;
}

function bwcVerificarCambiosCompartidosActivos_(){const contexto=bwcContextoMonitorActivo_();if(!contexto)return;const modulo=contexto.modulo,depositos=contexto.depositos;if(BWC_ENVIANDO_CLIENTE_[modulo]||bwcTieneColaModulo_(modulo)||bwcVistaTieneEdicionActiva_(modulo))return;if(typeof google==="undefined"||!google.script||!google.script.run)return;const firma=modulo+"|"+depositos.join("|");if(BWC_VERIFICANDO_ESTADO_[firma])return;BWC_VERIFICANDO_ESTADO_[firma]=true;google.script.run.withSuccessHandler(function(res){delete BWC_VERIFICANDO_ESTADO_[firma];if(!res||res.status!=="OK")return;const versiones=res.versiones||{},revisiones=res.revisiones||{};let cambio=false;depositos.forEach(function(dep){const versionServidor=Number(versiones[dep])||1,versionLocal=bwcLeerVersionLocal_(modulo,dep),revisionServidor=Number(revisiones[dep])||0,revisionLocal=bwcLeerRevisionLocal_(modulo,dep);if(versionLocal!==versionServidor||revisionLocal!==revisionServidor)cambio=true;});if(!cambio)return;bwcSincronizarModuloCompartido_(modulo,depositos,function(resSync){if(!resSync||resSync.status!=="OK")return;bwcRefrescarVistaTrasCambioRemoto_(modulo);});}).withFailureHandler(function(error){delete BWC_VERIFICANDO_ESTADO_[firma];console.warn("No se pudo verificar estado compartido:",error);}).obtenerEstadoBorradoresCompartidosApp({modulo:modulo,depositos:depositos});}

function bwcIniciarMonitorCompartido_(){if(BWC_MONITOR_TIMER_){try{clearInterval(BWC_MONITOR_TIMER_);}catch(e){}BWC_MONITOR_TIMER_=null;}BWC_MONITOR_INICIADO_=false;}

var BWC_GLOBAL_INVENTARIOS_ENVIO_=null;

function bwcDescartarColaInventariosDeposito_(deposito){deposito=bwcDepositoCliente_(deposito);if(!deposito)return;Object.keys(BWC_COLA_CLIENTE_).forEach(function(key){const item=BWC_COLA_CLIENTE_[key];if(item&&item.modulo==="INVENTARIOS"&&item.deposito===deposito)delete BWC_COLA_CLIENTE_[key];});}

function bwcPrepararCambiosGlobalInventarios_(depositosEntrada){const modulo="INVENTARIOS",permitidos={},grupo=[];(Array.isArray(depositosEntrada)?depositosEntrada:[]).map(bwcDepositoCliente_).filter(Boolean).forEach(function(dep){permitidos[dep]=true;});Object.keys(BWC_COLA_CLIENTE_).forEach(function(key){const item=BWC_COLA_CLIENTE_[key];if(!item||item.modulo!==modulo||!permitidos[item.deposito])return;grupo.push({key:key,token:item.token,deposito:item.deposito,clave:item.clave,datos:item.datos,eliminar:item.eliminar===true});});if(!grupo.length){BWC_GLOBAL_INVENTARIOS_ENVIO_=null;return null;}const versiones={};grupo.forEach(function(x){if(!Object.prototype.hasOwnProperty.call(versiones,x.deposito))versiones[x.deposito]=bwcLeerVersionLocal_(modulo,x.deposito);});BWC_GLOBAL_INVENTARIOS_ENVIO_={versiones:Object.assign({},versiones),items:grupo.map(function(x){return{key:x.key,token:x.token,deposito:x.deposito};})};return{modulo:modulo,versiones:versiones,usuario:bwcUsuarioCliente_(),items:grupo.map(function(x){return{deposito:x.deposito,clave:x.clave,datos:x.datos,eliminar:x.eliminar};})};}

function bwcConfirmarCambiosGlobalInventarios_(res){const modulo="INVENTARIOS",envio=BWC_GLOBAL_INVENTARIOS_ENVIO_;BWC_GLOBAL_INVENTARIOS_ENVIO_=null;if(!envio||!res)return false;const versionesServidor=res.versiones||{},revisionesServidor=res.revisiones||{};Object.keys(versionesServidor).forEach(function(depEntrada){const dep=bwcDepositoCliente_(depEntrada);if(dep)bwcGuardarVersionLocal_(modulo,dep,versionesServidor[depEntrada]);});Object.keys(revisionesServidor).forEach(function(depEntrada){const dep=bwcDepositoCliente_(depEntrada);if(dep)bwcGuardarRevisionLocal_(modulo,dep,revisionesServidor[depEntrada]);});if(res.status==="VERSION_DESACTUALIZADA"){const afectados=Array.isArray(res.depositos)?res.depositos:Object.keys(versionesServidor);afectados.forEach(function(depEntrada){const dep=bwcDepositoCliente_(depEntrada);if(!dep)return;bwcDescartarColaInventariosDeposito_(dep);bwcLimpiarLocalModuloDeposito_(modulo,dep);});return false;}if(res.status!=="OK")return false;if(res.ackCambios!==true)return false;envio.items.forEach(function(x){const actual=BWC_COLA_CLIENTE_[x.key];if(actual&&actual.token===x.token)delete BWC_COLA_CLIENTE_[x.key];});return true;}

function bwcAplicarPaqueteGlobalInventarios_(res){const modulo="INVENTARIOS";if(!res||res.status!=="OK")return false;const versiones=res.versiones||{},revisiones=res.revisiones||{};let cambioVisible=false;Object.keys(versiones).forEach(function(depEntrada){const dep=bwcDepositoCliente_(depEntrada);if(!dep)return;const servidor=Number(versiones[depEntrada])||1,local=bwcLeerVersionLocal_(modulo,dep);if(local&&local!==servidor){bwcLimpiarLocalModuloDeposito_(modulo,dep);bwcDescartarColaInventariosDeposito_(dep);cambioVisible=true;}bwcGuardarVersionLocal_(modulo,dep,servidor);});(res.eliminados||[]).forEach(function(item){const dep=bwcDepositoCliente_(item.deposito),clave=String(item.clave||"").trim();if(!dep||!clave)return;const keyCola=bwcClaveColaCompartida_(modulo,dep,clave);if(BWC_COLA_CLIENTE_[keyCola])return;const local=bwcLeerLocal_(modulo,dep,clave,null),fechaLocal=local?bwcFechaMsCliente_(local.fecha):0,fechaServidor=bwcFechaMsCliente_(item.fecha);if(!local||fechaServidor>=fechaLocal){bwcEliminarLocal_(modulo,dep,clave,local||null);cambioVisible=true;}});(res.items||[]).forEach(function(item){const dep=bwcDepositoCliente_(item.deposito),clave=String(item.clave||"").trim();if(!dep||!clave)return;const keyCola=bwcClaveColaCompartida_(modulo,dep,clave);if(BWC_COLA_CLIENTE_[keyCola])return;const local=bwcLeerLocal_(modulo,dep,clave,item.datos),fechaLocal=local?bwcFechaMsCliente_(local.fecha):0,fechaServidor=bwcFechaMsCliente_(item.fecha);if(!local||fechaServidor>=fechaLocal){bwcGuardarLocal_(modulo,dep,clave,item.datos,item.fecha);cambioVisible=true;}});Object.keys(revisiones).forEach(function(depEntrada){const dep=bwcDepositoCliente_(depEntrada);if(dep)bwcGuardarRevisionLocal_(modulo,dep,revisiones[depEntrada]);});if(cambioVisible&&!bwcVistaTieneEdicionActiva_(modulo))bwcRefrescarVistaTrasCambioRemoto_(modulo);return cambioVisible;}

function t24GlobalPrepararBorradoresInventarios_(){try{const deps=[];const agregar=function(dep){dep=bwcDepositoCliente_(dep);if(dep&&deps.indexOf(dep)<0)deps.push(dep);};if(typeof invLeerDepositoSeleccionado==="function")agregar(invLeerDepositoSeleccionado());Object.keys(BWC_COLA_CLIENTE_).forEach(function(key){const item=BWC_COLA_CLIENTE_[key];if(item&&item.modulo==="INVENTARIOS")agregar(item.deposito);});if(!deps.length)return null;const versiones={},revisiones={};deps.forEach(function(dep){versiones[dep]=Number(bwcLeerVersionLocal_("INVENTARIOS",dep))||0;revisiones[dep]=Number(bwcLeerRevisionLocal_("INVENTARIOS",dep))||0;});const cambios=bwcPrepararCambiosGlobalInventarios_(deps);if(cambios&&cambios.versiones)Object.keys(cambios.versiones).forEach(function(dep){versiones[dep]=Number(cambios.versiones[dep])||versiones[dep]||0;});return{modulo:"INVENTARIOS",depositos:deps,versiones:versiones,revisiones:revisiones,usuario:bwcUsuarioCliente_(),items:cambios&&Array.isArray(cambios.items)?cambios.items:[]};}catch(e){console.warn("No se pudo preparar Inventarios para global:",e);return null;}}

function t24GlobalAplicarBorradoresInventarios_(res){if(!res)return;try{if(res.ackCambios===true)bwcConfirmarCambiosGlobalInventarios_(res);bwcAplicarPaqueteGlobalInventarios_(res);}catch(e){console.warn("No se pudo aplicar Inventarios global:",e);}}

function bwcSincronizarModuloCompartido_(mod,depositos,cb){if(invGlobalMod_(mod)!=="INVENTARIOS")return typeof bwcSincronizarModuloCompartidoV0_==="function"?bwcSincronizarModuloCompartidoV0_.apply(this,arguments):undefined;if(typeof t24GlobalForzar_==="function")setTimeout(t24GlobalForzar_,50);if(typeof cb==="function")cb({status:"OK",modulo:"INVENTARIOS",sinLlamadaPropia:true});}

function bwcProgramarCambioCompartido_(mod,item){if(invGlobalMod_(mod)!=="INVENTARIOS")return typeof bwcProgramarCambioCompartidoV0_==="function"?bwcProgramarCambioCompartidoV0_.apply(this,arguments):undefined;item=item||{};const dep=invGlobalDep_(item.deposito),cod=String(item.clave||"").trim();if(!dep||!cod)return;invGlobalRecuperar_();const k="INVENTARIOS|"+dep+"|"+cod,prev=invGlobalCola_()[k],del=item.eliminar===true,datos=del?null:Object.assign({},item.datos||{});if(datos&&prev&&prev.datos&&!prev.eliminar){const viejos=Array.isArray(prev.datos._bwcCambios)?prev.datos._bwcCambios:[],nuevos=Array.isArray(datos._bwcCambios)?datos._bwcCambios:[];const todos=Array.from(new Set(viejos.concat(nuevos)));viejos.forEach(function(c){if(nuevos.indexOf(c)>=0)return;datos[c]=prev.datos[c];if(c==="pendienteBultos")datos.pendienteFueEditado=prev.datos.pendienteFueEditado;if(c==="comentarioPendiente")datos.comentarioFueEditado=prev.datos.comentarioFueEditado;});const base=Object.assign({},datos._bwcBase||{});viejos.forEach(function(c){if(prev.datos._bwcBase&&Object.prototype.hasOwnProperty.call(prev.datos._bwcBase,c))base[c]=prev.datos._bwcBase[c];});datos._bwcCambios=todos;datos._bwcBase=base;}invGlobalCola_()[k]={modulo:"INVENTARIOS",deposito:dep,clave:cod,datos:datos,eliminar:del,token:Date.now()+"_"+Math.random(),bloqueadoConflicto:!!(prev&&prev.bloqueadoConflicto)};invGlobalRespaldar_();if(typeof BWC_TIMER_CLIENTE_!=="undefined"&&BWC_TIMER_CLIENTE_){clearTimeout(BWC_TIMER_CLIENTE_);BWC_TIMER_CLIENTE_=null;}}

