
(function(){
  function dep(){try{return String(typeof obtenerDepositoActivo==='function'?obtenerDepositoActivo():'').trim().toUpperCase();}catch(e){return '';}}
  function despues(nombre,accion){var f0=window[nombre];if(typeof f0!=='function'||f0.__t24auto)return;var w=function(){var r=f0.apply(this,arguments);try{var d=dep();if(d==='CAMPANA'||d==='ESCOBAR 2')setTimeout(function(){try{accion(d);}catch(e){console.warn('Auto consulta',nombre,e);}},150);}catch(e){}return r;};w.__t24auto=true;window[nombre]=w;}
  function enganchar(){
    despues('t24LimpiarKpiConfCambioDeposito_',function(){if(typeof kpiConfCargar==='function')kpiConfCargar();});
    despues('t24LimpiarKxmilCambioDeposito_',function(){if(typeof kxmilCargar==='function')kxmilCargar();});
    despues('t24RefrescarModuloTrasCambioDeposito_',function(d){var s=document.getElementById('sec-kpis');if(!s||!s.classList.contains('activa'))return;var sel=document.getElementById('kpisDeposito');if(sel&&sel.value!==d){sel.value=d;if(typeof kpisCargarIndex_==='function')kpisCargarIndex_();}});
  }
  enganchar();document.addEventListener('DOMContentLoaded',enganchar);setTimeout(enganchar,1500);setTimeout(enganchar,5000);
})();

