
(function(){
  var hecho=false;
  function aplicar(){
    if(hecho||typeof window.usuarioPuede!=='function')return;
    var o=window.usuarioPuede;
    window.usuarioPuede=function(permiso){if(String(permiso||'').toUpperCase()==='CRITICOS'&&window.usuarioActivo)return true;return o.apply(this,arguments);};
    hecho=true;
    try{if(window.usuarioActivo&&typeof mostrarOcultarMenu==='function'){mostrarOcultarMenu('menuItemCriticos','CRITICOS');if(typeof construirSidebarDesdeMenuActual_==='function')construirSidebarDesdeMenuActual_();}}catch(e){}
  }
  aplicar();
  var iv=setInterval(function(){aplicar();if(hecho)clearInterval(iv);},300);
})();

