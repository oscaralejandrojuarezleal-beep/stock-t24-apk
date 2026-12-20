








(function(){
 if(window.__T24_DEP_GLOBAL_V1__)return;window.__T24_DEP_GLOBAL_V1__=true;
 var YA_MANEJADAS={"inicio":1,"dashboard":1,"reporte-frescura":1,"busqueda-stock":1,"inventarios":1,"movimientos":1,"kxmil":1,"kpi-confiabilidad":1,"mapa-estibas":1};
 
 var NO_RECARGAR={"config":1,"actualizar-base":1,"envios-reportes":1,"control-operativo":1,"portal-empleados":1};
 function depActual_(){try{return String(obtenerDepositoActivo()||"").trim().toUpperCase();}catch(e){return "";}}
 function sincronizarSelectsDeposito_(dep){
  var vistos=[];
  document.querySelectorAll('select').forEach(function(s){
   if(!s.id||s.id==="cmbDepositoAdmin")return;
   if(!/dep(osito)?/i.test(s.id))return;
   if(s.closest('.modal.show'))return; 
   var idx=-1;for(var i=0;i<s.options.length;i++){if(String(s.options[i].value||s.options[i].text).trim().toUpperCase()===dep){idx=i;break;}}
   if(idx<0)return;
   if(s.selectedIndex!==idx){s.selectedIndex=idx;vistos.push(s.id);}
  });
  return vistos;
 }
 function refrescarGenerico_(activa,dep){
  if(NO_RECARGAR[activa])return;
  
  if(activa==="historico-roturas"&&typeof rmFiltrarLocal_==="function"&&typeof RM_BASE_!=="undefined"&&RM_BASE_){try{rmFiltrarLocal_();return;}catch(e){}}
  if(activa==="derrame"&&typeof rdInicializarDerrame==="function"){rdInicializarDerrame();return;}
  if(activa==="trazabilidad"){var res=document.querySelector('#sec-trazabilidad table tbody tr');if(res&&typeof trzUiBuscar==="function"){try{trzUiBuscar();}catch(e){}}return;}
  if(activa==="stock-menu"&&typeof stockMenuBuscar==="function"&&typeof STOCK_MENU_INICIALIZADO!=="undefined"){ }
  if(typeof t24InicializarSeccionDiferida_==="function"){t24InicializarSeccionDiferida_(activa);}
 }
 var original=window.t24RefrescarModuloTrasCambioDeposito_;
 window.t24RefrescarModuloTrasCambioDeposito_=function(){
  var dep=depActual_(),activa=String(typeof seccionActiva!=="undefined"?seccionActiva:"inicio");
  try{sincronizarSelectsDeposito_(dep);}catch(e){console.warn("Sincronizar depósito en módulos:",e);}
  if(YA_MANEJADAS[activa]&&typeof original==="function")return original.apply(this,arguments);
  try{refrescarGenerico_(activa,dep);}catch(e){console.warn("Refrescar módulo tras cambio de depósito:",e);}
  try{if(typeof t24Toast==="function")t24Toast("Depósito: "+dep,"info");}catch(e){}
 };
 
 
 function envolverInit_(){
  var ini=window.t24InicializarSeccionDiferida_;
  if(typeof ini!=="function"||ini.__depSync)return;
  var envuelto=function(secId){try{var d=depActual_();if(d)sincronizarSelectsDeposito_(d);}catch(e){}return ini.apply(this,arguments);};
  envuelto.__depSync=true;window.t24InicializarSeccionDiferida_=envuelto;
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){setTimeout(envolverInit_,0);});else setTimeout(envolverInit_,0);
})();

