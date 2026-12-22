
// app-sincronizacion-global-inventarios — funciones de Index (origen: Index). Sin cambios de lógica.
let INV_GLOBAL_ENVIO_=null,INV_GLOBAL_DIFERIDO_=null,INV_GLOBAL_RECUPERADA_=false;

const INV_GLOBAL_CAMPOS_=["stockCorregido","pendienteBultos","comentarioPendiente","excluirInventario"];

function invGlobalDep_(v){return typeof bwcDepositoCliente_==="function"?bwcDepositoCliente_(v):String(v||"").trim().toUpperCase();}

function invGlobalMod_(v){return typeof bwcModuloCliente_==="function"?bwcModuloCliente_(v):String(v||"").trim().toUpperCase();}

function invGlobalCola_(){return typeof BWC_COLA_CLIENTE_==="object"&&BWC_COLA_CLIENTE_?BWC_COLA_CLIENTE_:{};}

function invGlobalFirma_(){return "T24_INV_GLOBAL_COLA_V2|"+String(typeof bwcUsuarioCliente_==="function"?bwcUsuarioCliente_():"APP").toLowerCase();}

function invGlobalRespaldar_(){try{const m={};Object.keys(invGlobalCola_()).forEach(function(k){const x=invGlobalCola_()[k];if(x&&x.modulo==="INVENTARIOS")m[k]=x;});localStorage.setItem(invGlobalFirma_(),JSON.stringify(m));}catch(e){console.warn("No se respaldó la cola Inventarios:",e);}}

function invGlobalRecuperar_(){if(INV_GLOBAL_RECUPERADA_)return;try{Object.keys(invGlobalCola_()).forEach(function(k){const x=invGlobalCola_()[k];if(x&&x.modulo==="INVENTARIOS"&&x.bloqueadoConflicto===true)x.bloqueadoConflicto=false;});}catch(e0){}try{const raw=localStorage.getItem(invGlobalFirma_()),m=raw?JSON.parse(raw):{};if(!raw)Object.keys(invGlobalCola_()).forEach(function(k){const x=invGlobalCola_()[k];if(x&&x.modulo==="INVENTARIOS"&&x.bloqueadoConflicto===true)delete x.bloqueadoConflicto;});Object.keys(m||{}).forEach(function(k){const x=m[k],d=x&&invGlobalDep_(x.deposito),c=String(x&&x.clave||"").trim();if(x&&x.modulo==="INVENTARIOS"&&d&&c&&k==="INVENTARIOS|"+d+"|"+c&&!invGlobalCola_()[k])invGlobalCola_()[k]=x;});INV_GLOBAL_RECUPERADA_=true;}catch(e){console.warn("No se recuperó la cola; se conserva el respaldo:",e);}}

function invGlobalAdvertir_(msg){const e=document.getElementById("invEstado");if(e){e.className="alert alert-warning small mb-3";e.innerText=msg;}console.warn("Inventarios compartidos:",msg);}

function invGlobalEstado_(b,c){b=b||{};const v=c==="excluirInventario"?b.excluirInventario===true:String(b[c]==null?"":b[c]).trim();let activo=c==="excluirInventario"?v===true:v!=="";if(c==="pendienteBultos")activo=b.pendienteFueEditado===true||(b.pendienteFueEditado==null&&v!=="");if(c==="comentarioPendiente")activo=b.comentarioFueEditado===true||(b.comentarioFueEditado==null&&v!=="");return{activo:activo,valor:activo?v:(c==="excluirInventario"?false:"")};}

function invGlobalResolver_(dep,cod,res){const panel=document.getElementById("invEstado");if(!panel)return;const x=(res.items||[]).find(function(r){return invGlobalDep_(r.deposito)===dep&&String(r.clave||"").trim()===cod;});if(!x){invGlobalAdvertir_("Conflicto en "+cod+". No llegó el valor compartido para comparar; se conservó tu edición.");return;}const key="INVENTARIOS|"+dep+"|"+cod;const fila=document.createElement("div");fila.className="d-flex flex-wrap gap-2 mt-2";function boton_(texto,clase,fn){const b=document.createElement("button");b.type="button";b.className="btn btn-sm "+clase;b.textContent=texto;b.addEventListener("click",fn);fila.appendChild(b);}boton_("Conservar mi edición y sincronizar","btn-outline-primary",function(){const y=invGlobalCola_()[key];if(!y||!y.datos)return;invGlobalSalvarRescate_(dep,cod,x.datos,"VALOR_COMPARTIDO_ANTES_DE_RESOLVER");const base=Object.assign({},y.datos._bwcBase||{});(y.datos._bwcCambios||[]).forEach(function(c){base[c]=invGlobalEstado_(x.datos,c);});y.datos._bwcBase=base;y.bloqueadoConflicto=false;y.token=Date.now()+"_"+Math.random();invGlobalRespaldar_();invGlobalAdvertir_("Se enviará tu edición de "+cod+" en la próxima global. Guardé una copia del valor anterior.");if(typeof t24GlobalForzar_==="function")setTimeout(t24GlobalForzar_,0);});boton_("Aceptar el valor compartido","btn-outline-secondary",function(){const y=invGlobalCola_()[key];if(y)invGlobalSalvarRescate_(dep,cod,y.datos,"EDICION_LOCAL_DESCARTADA_POR_USUARIO");delete invGlobalCola_()[key];invGlobalRespaldar_();if(typeof bwcGuardarLocal_==="function")bwcGuardarLocal_("INVENTARIOS",dep,cod,x.datos,x.fecha);if(typeof bwcRefrescarVistaTrasCambioRemoto_==="function")bwcRefrescarVistaTrasCambioRemoto_("INVENTARIOS");invGlobalAdvertir_("Código "+cod+": aplicaste el valor compartido. Tu edición anterior quedó respaldada.");});panel.appendChild(fila);}

function invGlobalComparar_(a,b){return INV_GLOBAL_CAMPOS_.every(function(c){return String(a&&a[c]===undefined?"":a&&a[c])===String(b&&b[c]===undefined?"":b&&b[c]);})&&String(a&&a.pendienteFueEditado)===String(b&&b.pendienteFueEditado)&&String(a&&a.comentarioFueEditado)===String(b&&b.comentarioFueEditado);}

function invGlobalSalvarRescate_(dep,cod,datos,origen){try{if(!datos)return;localStorage.setItem("T24_INV_RESCATE_SINCRONIZACION|"+dep+"|"+cod,JSON.stringify({fecha:new Date().toISOString(),origen:origen,datos:datos}));}catch(e){console.warn("Sin espacio para rescatar borrador:",e);}}

function invGlobalSinCambiosPendientes_(dep,cod){return !invGlobalCola_()["INVENTARIOS|"+dep+"|"+cod];}

function t24GlobalPrepararBorradoresInventario_(deposito){try{invGlobalRecuperar_();const dep=invGlobalDep_(deposito);if(!dep)return null;const versiones={},revisiones={};versiones[dep]=typeof bwcLeerVersionLocal_==="function"?Number(bwcLeerVersionLocal_("INVENTARIOS",dep))||1:1;revisiones[dep]=typeof bwcLeerRevisionLocal_==="function"?Number(bwcLeerRevisionLocal_("INVENTARIOS",dep))||0:0;const grupo=[];Object.keys(invGlobalCola_()).forEach(function(k){const x=invGlobalCola_()[k];if(x&&x.modulo==="INVENTARIOS"&&x.deposito===dep&&x.bloqueadoConflicto!==true)grupo.push({key:k,token:x.token,deposito:dep,clave:x.clave,datos:x.datos,eliminar:x.eliminar===true});});const envioId=grupo.length?Date.now().toString(36)+"_"+Math.random().toString(36).slice(2):"";INV_GLOBAL_ENVIO_=grupo.length?{envioId:envioId,items:grupo.map(function(x){return{key:x.key,token:x.token,datos:x.datos?JSON.parse(JSON.stringify(x.datos)):null};})}:null;return{modulo:"INVENTARIOS",depositos:[dep],versiones:versiones,revisiones:revisiones,usuario:typeof bwcUsuarioCliente_==="function"?bwcUsuarioCliente_():"APP",envioId:envioId,items:grupo.map(function(x){return{deposito:x.deposito,clave:x.clave,datos:x.datos,eliminar:x.eliminar};})};}catch(e){console.warn("No se pudo preparar Inventarios:",e);return null;}}

function invGlobalAplicarDatos_(res){const modulo="INVENTARIOS";if(!res||res.status!=="OK")return;if(typeof bwcVistaTieneEdicionActiva_==="function"&&bwcVistaTieneEdicionActiva_(modulo)){if(res.completo===true)INV_GLOBAL_DIFERIDO_=Object.assign({},res,{ackCambios:false,envioId:"",conflicto:false});return;}let cambio=false;const versiones=res.versiones||{},revisiones=res.revisiones||{};Object.keys(versiones).forEach(function(x){const d=invGlobalDep_(x),v=Number(versiones[x])||1,local=typeof bwcLeerVersionLocal_==="function"?Number(bwcLeerVersionLocal_(modulo,d))||0:0;if(!d)return;if(local&&local!==v){Object.keys(invGlobalCola_()).forEach(function(k){const c=invGlobalCola_()[k];if(c&&c.modulo==="INVENTARIOS"&&c.deposito===d){invGlobalSalvarRescate_(d,c.clave,c.datos,"RESET_VERSION_DIFERENTE");delete invGlobalCola_()[k];}});invGlobalRespaldar_();if(typeof bwcLimpiarLocalModuloDeposito_==="function")bwcLimpiarLocalModuloDeposito_(modulo,d);cambio=true;}if(typeof bwcGuardarVersionLocal_==="function")bwcGuardarVersionLocal_(modulo,d,v);});(res.eliminados||[]).forEach(function(x){const d=invGlobalDep_(x.deposito),c=String(x.clave||"").trim();if(!d||!c||!invGlobalSinCambiosPendientes_(d,c))return;const loc=typeof bwcLeerLocal_==="function"?bwcLeerLocal_(modulo,d,c,null):null;if(loc)invGlobalSalvarRescate_(d,c,loc,"ELIMINACION_REMOTA");if(typeof bwcEliminarLocal_==="function")bwcEliminarLocal_(modulo,d,c,loc);cambio=true;});(res.items||[]).forEach(function(x){const d=invGlobalDep_(x.deposito),c=String(x.clave||"").trim();if(!d||!c||!invGlobalSinCambiosPendientes_(d,c))return;const loc=typeof bwcLeerLocal_==="function"?bwcLeerLocal_(modulo,d,c,x.datos):null;if(loc&&!invGlobalComparar_(loc,x.datos)){const fl=typeof bwcFechaMsCliente_==="function"?bwcFechaMsCliente_(loc.fecha):0,fs=typeof bwcFechaMsCliente_==="function"?bwcFechaMsCliente_(x.fecha):0;if(fl>fs)invGlobalSalvarRescate_(d,c,loc,"LOCAL_POSTERIOR_AL_SERVIDOR");}if(typeof bwcGuardarLocal_==="function")bwcGuardarLocal_(modulo,d,c,x.datos,x.fecha);cambio=true;});Object.keys(revisiones).forEach(function(x){const d=invGlobalDep_(x);if(d&&typeof bwcGuardarRevisionLocal_==="function")bwcGuardarRevisionLocal_(modulo,d,revisiones[x]);});if(cambio&&typeof bwcRefrescarVistaTrasCambioRemoto_==="function")bwcRefrescarVistaTrasCambioRemoto_(modulo);}

function t24GlobalAplicarBorradoresInventario_(res){
 if(!res)return;
 try{
  if(res.status==="OK"&&INV_GLOBAL_ENVIO_&&res.envioId&&res.envioId===INV_GLOBAL_ENVIO_.envioId){
   if(res.ackCambios===true){
    INV_GLOBAL_ENVIO_.items.forEach(function(x){
     const actual=invGlobalCola_()[x.key];
     if(actual&&actual.token===x.token)delete invGlobalCola_()[x.key];
     else if(actual&&actual.datos&&x.datos&&!actual.eliminar){
      // Se editó otra vez mientras este envío viajaba: lo que el servidor confirmó pasa a ser la base.
      const baseT24=Object.assign({},actual.datos._bwcBase||{});
      (Array.isArray(x.datos._bwcCambios)?x.datos._bwcCambios:[]).forEach(function(c){baseT24[c]=invGlobalEstado_(x.datos,c);});
      actual.datos._bwcBase=baseT24;
     }
    });
    INV_GLOBAL_ENVIO_=null;
    invGlobalRespaldar_();
   }else if(res.conflicto===true){
    const d=invGlobalDep_(res.depositoConflicto);
    const c=String(res.codigoConflicto||"").trim();
    if(d&&c){
     const k="INVENTARIOS|"+d+"|"+c;
     const actual=invGlobalCola_()[k];
     // 22/11/2026: sin aviso. Se toma el valor del servidor como base y se reenvía la edición propia (gana el último cambio).
     const xs=(res.items||[]).find(function(r){return invGlobalDep_(r.deposito)===d&&String(r.clave||"").trim()===c;});
     if(actual&&actual.datos){const base=Object.assign({},actual.datos._bwcBase||{});(actual.datos._bwcCambios||[]).forEach(function(cc){base[cc]=invGlobalEstado_(xs?xs.datos:{},cc);});actual.datos._bwcBase=base;actual.bloqueadoConflicto=false;actual.token=Date.now()+"_"+Math.random();if(typeof t24GlobalForzar_==="function")setTimeout(t24GlobalForzar_,300);}
    }
    INV_GLOBAL_ENVIO_=null;
    invGlobalRespaldar_();
   }else{
    INV_GLOBAL_ENVIO_=null;
   }
  }
  if(res.status==="OK")invGlobalAplicarDatos_(res);
 }catch(e){
  console.warn("Fallo al aplicar Inventarios compartidos:",e);
 }
}

