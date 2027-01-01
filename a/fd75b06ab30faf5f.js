
(function(){
  var B='https://oscaralejandrojuarezleal-beep.github.io/stock-t24-apk/prueba/app/';
  // Preferencias de las vistas viejas: ya no se usan
  try{Object.keys(localStorage).forEach(function(k){if(k.indexOf('T24_TEMA_')===0)localStorage.removeItem(k);});}catch(e){}
  window.t24TemaActual_=function(){return 'clasica';};
  // 01/01/2027: la app nueva es para todos los usuarios. Cada uno ve en la nueva sus mismos menús (web/app/permisos.js en GitHub).
  function quien(u){return String(u&&(u.clave||u.usuario)||'').trim().toUpperCase();}
  function puedeNueva(){try{return !!quien(window.usuarioActivo);}catch(e){return false;}}
  // Lo que abre la app nueva está en GitHub: web/app/abrir.js
  var GA='T24_ABRIR_NUEVA';
  // 28/12/2026: si la app se recargó para actualizarse mientras ADMIN estaba en la nueva, se vuelve a abrir la nueva sola.
  // La marca la pone web/app/abrir.js cada 4 segundos mientras la nueva está abierta; vale 90 segundos y se borra al volver a la clásica.
  // Si ya se reabrió dos veces en 5 minutos no insiste, así siempre se puede llegar a la clásica.
  var VOLVER=null,KM='T24_NUEVA_ABIERTA',KV='T24_NUEVA_VUELTAS';
  function destapar(){var t=document.getElementById('t24NuevaTapa');if(t)t.remove();}
  try{var mk=JSON.parse(localStorage.getItem(KM)||'null'),us=JSON.parse(localStorage.getItem('T24_USUARIO_ACTIVO')||'null');localStorage.removeItem(KM);
    var vu=JSON.parse(localStorage.getItem(KV)||'[]').filter(function(t){return Date.now()-t<300000;});
    if(window.T24Android&&mk&&Date.now()-mk.t<90000&&us&&quien(us)&&vu.length<2){
      VOLVER=mk.tema==='claro'?'claro':'oscuro';vu.push(Date.now());localStorage.setItem(KV,JSON.stringify(vu));
      var ta=document.createElement('div');ta.id='t24NuevaTapa';ta.setAttribute('role','status');ta.textContent='Reiniciando la app…';
      ta.style.cssText='position:fixed;inset:0;z-index:2147483500;display:flex;align-items:center;justify-content:center;background:#06120d;color:#f2f9f6;font:600 17px system-ui,sans-serif';
      document.body.appendChild(ta);setTimeout(function(){VOLVER=null;destapar();},12000);
    }}catch(e){VOLVER=null;destapar();}
  function volver(){if(VOLVER&&puedeNueva()&&!volver.ya){volver.ya=1;window.t24AbrirNueva_(VOLVER);}}
  function correrTexto(tx,tema){var s=document.createElement('script');s.setAttribute('data-tema',tema);if(VOLVER)s.setAttribute('data-auto','1');VOLVER=null;s.textContent=tx;document.head.appendChild(s);s.remove();}
  window.t24AbrirNueva_=function(tema){if(!puedeNueva())return;var base=window.T24_NUEVA_BASE||B,ya=0;
    function guardado(){if(ya)return;ya=1;var g='';try{g=localStorage.getItem(GA)||'';}catch(e){}if(g)return correrTexto(g,tema);destapar();alert('No se pudo abrir la app nueva. Revisá la conexión.');}
    if(navigator.onLine===false)return guardado();var t=setTimeout(guardado,2000);
    fetch(base+'abrir.js?t='+Date.now(),{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.text();}).then(function(x){clearTimeout(t);if(x.indexOf('t24NuevaMarco')<0)throw 0;try{localStorage.setItem(GA,x);}catch(e){}if(ya)return;ya=1;correrTexto(x,tema);}).catch(function(){clearTimeout(t);guardado();});};
  // Saludo de año nuevo (01/01/2027): del 1 al 4 de enero, la primera vez que cada usuario entra en este equipo se abre la nueva con el saludo.
  // Al omitirlo vuelve a la clásica. No interrumpe: espera a que no haya ventanas abiertas ni nada escribiéndose, y prueba dos veces como mucho.
  var SAL_ESPERA=0;
  function saludar(){
    var D=Date.now();if(SAL_ESPERA||VOLVER||D<new Date(2027,0,1).getTime()||D>new Date(2027,0,4,23,59,59).getTime())return;
    if(!window.T24Android&&!window.T24_NUEVA_MARCO&&(window.T24_NUEVA_BASE||B).indexOf(location.origin+'/')!==0)return;
    SAL_ESPERA=1;var n=0,t=setInterval(function(){
      try{
        var u=quien(window.usuarioActivo),KI='T24_SAL_INTENTO|'+u;if(++n>150){clearInterval(t);return;}if(!u)return;
        if(localStorage.getItem('PRUEBA_RO|T24_SALUDO_2027|'+u)||Number(localStorage.getItem(KI)||0)>=2){clearInterval(t);SAL_ESPERA=0;return;}
        var a=document.activeElement;if(document.hidden||navigator.onLine===false||document.getElementById('t24NuevaMarco')||document.querySelector('.modal.show,.offcanvas.show,.swal2-container')||(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.value))return;
        clearInterval(t);localStorage.setItem(KI,String(Number(localStorage.getItem(KI)||0)+1));localStorage.setItem('PRUEBA_RO|T24_SAL_VINO',String(Date.now()));window.t24AbrirNueva_(localStorage.getItem('PRUEBA_RO|T24_MUESTRA_TEMA')==='claro'?'claro':'oscuro');
      }catch(e){clearInterval(t);}
    },2000);
  }
  // Arriba, pegado al botón de wifi: el mismo lugar que tiene en la app nueva
  function pintar(){
    var si=puedeNueva(),v=document.getElementById('t24VistaArriba'),ref=document.getElementById('btnModoOfflineManual');
    if(!si){if(v)v.remove();return;}
    saludar();
    if(v||!ref)return;
    v=document.createElement('div');v.id='t24VistaArriba';v.className='dropdown';
    v.innerHTML='<button class="btn btn-outline-light btn-sm btn-icon-sm" type="button" data-bs-toggle="dropdown" aria-expanded="false" title="Cambiar la vista" aria-label="Cambiar la vista: clásica, nueva oscura o nueva clara"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2.5"/><path d="M8 21h8M12 4v13"/><path d="M12 4h6.5A2.5 2.5 0 0 1 21 6.500v8a2.500 2.500 0 0 1-2.500 2.500H12z" fill="currentColor"/></svg></button><div class="dropdown-menu dropdown-menu-end"><button type="button" class="dropdown-item active" aria-current="true">Clásica</button><button type="button" class="dropdown-item" data-t="oscuro">Nueva oscura</button><button type="button" class="dropdown-item" data-t="claro">Nueva clara</button></div>';
    Array.prototype.forEach.call(v.querySelectorAll('[data-t]'),function(b){b.onclick=function(){window.t24AbrirNueva_(b.getAttribute('data-t'));};});
    ref.parentNode.insertBefore(v,ref);
  }
  function envolver(nombre){var f=window[nombre];if(typeof f!=='function'||f.__t24Nueva)return;var n=function(){var r=f.apply(this,arguments);try{pintar();}catch(e){}return r;};n.__t24Nueva=true;window[nombre]=n;}
  function enganchar(){envolver('aplicarPerfilVisual');envolver('mostrarLogin');try{pintar();}catch(e){}}
  enganchar();document.addEventListener('DOMContentLoaded',enganchar);setTimeout(enganchar,1500);
  if(VOLVER){if(document.readyState==='complete')volver();else window.addEventListener('load',function(){setTimeout(volver,50);});setTimeout(volver,2500);}
})();

