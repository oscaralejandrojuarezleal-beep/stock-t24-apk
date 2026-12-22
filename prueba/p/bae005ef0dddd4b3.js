
// Se ejecuta al abrir la pantalla (después de definir las funciones de arriba).
document.addEventListener("focusout",function(){
 setTimeout(function(){
  if(!INV_GLOBAL_DIFERIDO_)return;
  if(typeof bwcVistaTieneEdicionActiva_==="function"&&
     bwcVistaTieneEdicionActiva_("INVENTARIOS"))return;
  const x=INV_GLOBAL_DIFERIDO_;
  INV_GLOBAL_DIFERIDO_=null;
  invGlobalAplicarDatos_(x);
 },10);
},true);

