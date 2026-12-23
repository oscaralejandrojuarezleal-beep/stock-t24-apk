
// 14/11/2026 — Cambio de depósito (admin) en TODOS los menús, sin recargar la web.
// Antes solo se refrescaban algunos módulos; el resto quedaba mostrando el depósito anterior.
// Ahora, al elegir otro depósito arriba:
//  1) los selectores de depósito propios de cada módulo pasan al nuevo depósito (si lo tienen como opción),
//  2) los módulos que ya se refrescaban siguen igual,
//  3) el resto vuelve a abrirse como si se entrara de nuevo (misma rutina que al tocar el menú),
//  4) los menús que no están en pantalla se recargan con el depósito nuevo la próxima vez que se abran
//     (eso ya pasaba porque la apertura vuelve a correr su inicialización).
(function(){
 if(window.__T24_DEP_GLOBAL_V1__)return;window.__T24_DEP_GLOBAL_V1__=true;
 var YA_MANEJADAS={"inicio":1,"dashboard":1,"reporte-frescura":1,"busqueda-stock":1,"inventarios":1,"movimientos":1,"kxmil":1,"kpi-confiabilidad":1,"mapa-estibas":1};
 // Módulos que no deben recargarse solos (formularios de configuración / procesos manuales).
 var NO_RECARGAR={"config":1,"actualizar-base":1,"envios-reportes":1,"control-operativo":1,"portal-empleados":1};
 function depActual_(){try{return String(obtenerDepositoActivo()||"").trim().toUpperCase();}catch(e){return "";}}
 function sincronizarSelectsDeposito_(dep){
  var vistos=[];
  document.querySelectorAll('select').forEach(function(s){
   if(!s.id||s.id==="cmbDepositoAdmin")return;
   if(!/dep(osito)?/i.test(s.id))return;
   if(s.closest('.modal.show'))return; // no tocar un formulario abierto
   var idx=-1;for(var i=0;i<s.options.length;i++){if(String(s.options[i].value||s.options[i].text).trim().toUpperCase()===dep){idx=i;break;}}
   if(idx<0)return;
   if(s.selectedIndex!==idx){s.selectedIndex=idx;vistos.push(s.id);}
  });
  return vistos;
 }
 function refrescarGenerico_(activa,dep){
  if(NO_RECARGAR[activa])return;
  // Casos con recarga propia más liviana
  if(activa==="historico-roturas"&&typeof rmFiltrarLocal_==="function"&&typeof RM_BASE_!=="undefined"&&RM_BASE_){try{rmFiltrarLocal_();return;}catch(e){}}
  if(activa==="derrame"&&typeof rdInicializarDerrame==="function"){rdInicializarDerrame();return;}
  if(activa==="trazabilidad"){var res=document.querySelector('#sec-trazabilidad table tbody tr');if(res&&typeof trzUiBuscar==="function"){try{trzUiBuscar();}catch(e){}}return;}
  if(activa==="stock-menu"&&typeof stockMenuBuscar==="function"&&typeof STOCK_MENU_INICIALIZADO!=="undefined"){/* se reinicia abajo */}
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
 // Al abrir cualquier menú, los selectores de depósito del módulo arrancan en el depósito activo.
 // Se envuelve cuando ya cargó todo (app-navegacion-entre-menus se incluye después de este archivo).
 function envolverInit_(){
  var ini=window.t24InicializarSeccionDiferida_;
  if(typeof ini!=="function"||ini.__depSync)return;
  var envuelto=function(secId){try{var d=depActual_();if(d)sincronizarSelectsDeposito_(d);}catch(e){}return ini.apply(this,arguments);};
  envuelto.__depSync=true;window.t24InicializarSeccionDiferida_=envuelto;
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){setTimeout(envolverInit_,0);});else setTimeout(envolverInit_,0);
})();

