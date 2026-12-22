
// analisis-frescura-sincronizacion — funciones de Index (origen: Index). Sin cambios de lógica.
const AF_REV_LOCAL_KEY_="T24_AF_FOTO_GLOBAL_REV_V1";

let AF_SYNC_FOTO_EN_CURSO_=false;

function t24GlobalPrepararBorradoresFrescura_(){try{const deps=["CAMPANA","ESCOBAR 2"],versiones={},revisiones={};deps.forEach(function(dep){versiones[dep]=typeof bwcLeerVersionLocal_==="function"?Number(bwcLeerVersionLocal_("ANALISIS_FRESCURA",dep))||0:0;revisiones[dep]=typeof bwcLeerRevisionLocal_==="function"?Number(bwcLeerRevisionLocal_("ANALISIS_FRESCURA",dep))||0:0;});const cambios=typeof bwcPrepararCambiosGlobalFrescura_==="function"?bwcPrepararCambiosGlobalFrescura_():null;if(cambios&&cambios.versiones)Object.keys(cambios.versiones).forEach(function(dep){versiones[dep]=Number(cambios.versiones[dep])||versiones[dep]||0;});return{modulo:"ANALISIS_FRESCURA",versiones:versiones,revisiones:revisiones,usuario:typeof bwcUsuarioCliente_==="function"?bwcUsuarioCliente_():"APP",items:cambios&&Array.isArray(cambios.items)?cambios.items:[]};}catch(e){console.warn("No se pudo preparar sincronización global de Frescura:",e);return null;}}

function t24GlobalAplicarBorradoresFrescura_(res){if(!res)return;try{if(res.ackCambios===true&&typeof bwcConfirmarCambiosGlobalFrescura_==="function")bwcConfirmarCambiosGlobalFrescura_(res);if(res.status!=="OK")return;const modulo="ANALISIS_FRESCURA",versiones=res.versiones||{},revisiones=res.revisiones||{};let cambioVisible=false;Object.keys(versiones).forEach(function(depEntrada){const dep=bwcDepositoCliente_(depEntrada);if(!dep)return;const servidor=Number(versiones[depEntrada])||1,local=bwcLeerVersionLocal_(modulo,dep);if(local!==servidor){bwcLimpiarLocalModuloDeposito_(modulo,dep);if(typeof bwcDescartarColaFrescuraDeposito_==="function")bwcDescartarColaFrescuraDeposito_(dep);cambioVisible=true;}bwcGuardarVersionLocal_(modulo,dep,servidor);});(res.eliminados||[]).forEach(function(item){const dep=bwcDepositoCliente_(item.deposito),clave=String(item.clave||"").trim();if(!dep||!clave)return;const keyCola=bwcClaveColaCompartida_(modulo,dep,clave);if(BWC_COLA_CLIENTE_[keyCola])return;const local=bwcLeerLocal_(modulo,dep,clave,null),fechaLocal=local?bwcFechaMsCliente_(local.fecha):0,fechaServidor=bwcFechaMsCliente_(item.fecha);if(local&&fechaServidor>=fechaLocal){bwcEliminarLocal_(modulo,dep,clave,local);cambioVisible=true;}});(res.items||[]).forEach(function(item){const dep=bwcDepositoCliente_(item.deposito),clave=String(item.clave||"").trim();if(!dep||!clave)return;const keyCola=bwcClaveColaCompartida_(modulo,dep,clave);if(BWC_COLA_CLIENTE_[keyCola])return;const local=bwcLeerLocal_(modulo,dep,clave,item.datos),fechaLocal=local?bwcFechaMsCliente_(local.fecha):0,fechaServidor=bwcFechaMsCliente_(item.fecha);if(!local||fechaServidor>fechaLocal){bwcGuardarLocal_(modulo,dep,clave,item.datos,item.fecha);cambioVisible=true;}});Object.keys(revisiones).forEach(function(depEntrada){const dep=bwcDepositoCliente_(depEntrada);if(dep)bwcGuardarRevisionLocal_(modulo,dep,revisiones[depEntrada]);});if(cambioVisible&&typeof bwcRefrescarVistaTrasCambioRemoto_==="function")bwcRefrescarVistaTrasCambioRemoto_(modulo);}catch(e){console.warn("No se pudo aplicar sincronización global de borradores Frescura:",e);}}

function afLeerRevisionFotoGlobalLocal_(){try{const snap=window.AF_SNAPSHOT_FRESCURA_SELLADO_;if(!snap||!snap.respuesta||!Array.isArray(snap.respuesta.data))return 0;return Number(localStorage.getItem(AF_REV_LOCAL_KEY_))||0;}catch(e){return 0;}}

function afGuardarRevisionFotoGlobalLocal_(rev){rev=Number(rev)||0;if(!rev)return false;try{localStorage.setItem(AF_REV_LOCAL_KEY_,String(rev));return true;}catch(e){return false;}}

function afSyncFotoEdicionActiva_(){const a=document.activeElement;if(!a||a===document.body)return false;return!!(a.closest&&a.closest("#sec-analisis-frescura")&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));}

function afSyncFotoEstado_(txt,tipo){const e=document.getElementById("estadoAnalisisFrescura");if(!e)return;e.className="alert alert-"+(tipo||"info")+" small";e.classList.remove("d-none");e.innerText=txt;}

async function afSyncGuardarSnapshot_(res,rev){const fe=document.getElementById("afFiltroEstado"),fc=document.getElementById("afFiltroCodigo"),estadoViejo=fe?fe.value:null,codigoViejo=fc?fc.value:null;function consultarCompleta_(){return new Promise(function(resolve,reject){google.script.run.withSuccessHandler(resolve).withFailureHandler(function(e){reject(e instanceof Error?e:new Error(e&&e.message?e.message:String(e)));}).consultarAnalisisFrescuraApp({deposito:"TODOS",estado:"TODOS",codigo:""});});}try{if(fe)fe.value="TODOS";if(fc)fc.value="";let foto=res,ok=await afGuardarSnapshotSelladoIndex_(foto,"SYNC_GLOBAL_REV_"+rev);if(!ok){console.warn("Foto global incompleta; consultando análisis completo para sellar.",foto&&foto.data?foto.data.length:0,foto&&foto.filas);foto=await consultarCompleta_();if(!foto||foto.status!=="OK"||!Array.isArray(foto.data))throw new Error(foto&&foto.message?foto.message:"No se pudo obtener la foto completa.");ok=await afGuardarSnapshotSelladoIndex_(foto,"SYNC_GLOBAL_REV_"+rev+"_COMPLETA");}if(!ok)throw new Error("La foto completa no pudo guardarse localmente.");}finally{if(fe&&estadoViejo!==null)fe.value=estadoViejo;if(fc&&codigoViejo!==null)fc.value=codigoViejo;}afGuardarRevisionFotoGlobalLocal_(rev);const snap=await afLeerSnapshotSelladoIndex_();if(snap&&typeof seccionActiva!=="undefined"&&String(seccionActiva)==="analisis-frescura")afMostrarSnapshotSelladoIndex_(snap);return snap;}

function afSincronizarFotoGlobalRevision_(rev,foto){
if(window.__AF_RESET_FOTO_EN_CURSO__===true)return;
rev=Number(rev)||0;
if(
!rev||
rev===afLeerRevisionFotoGlobalLocal_()
){
return;
}
if(AF_SYNC_FOTO_EN_CURSO_){
return;
}
const activa=
typeof seccionActiva!=="undefined"&&
String(seccionActiva)==="analisis-frescura";
if(afSyncFotoEdicionActiva_()){
return;
}
if(
!foto||
foto.status!=="OK"||
!Array.isArray(foto.data)
){
return;
}
AF_SYNC_FOTO_EN_CURSO_=true;
if(activa){
afSyncFotoEstado_(
"🔄 Hay una foto de Frescura más nueva. Sincronizando...",
"info"
);
}
Promise.resolve()
.then(function(){
return afSyncGuardarSnapshot_(
foto,
rev
);
})
.then(function(){
if(activa){
afSyncFotoEstado_(
"🔒 Foto de Frescura sincronizada con la última versión global.",
"success"
);
}
})
.catch(function(e){
console.warn(
"No se pudo sincronizar la foto global de Frescura:",
e
);
if(activa){
afSyncFotoEstado_(
"No se pudo sincronizar la última foto: "+
(e&&e.message?e.message:e),
"danger"
);
}
})
.finally(function(){
AF_SYNC_FOTO_EN_CURSO_=false;
});
}

