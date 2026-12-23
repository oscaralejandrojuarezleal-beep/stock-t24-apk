
(function(){
  var B='https://oscaralejandrojuarezleal-beep.github.io/stock-t24-apk/prueba/app/';
  // Preferencias de las vistas viejas: ya no se usan
  try{Object.keys(localStorage).forEach(function(k){if(k.indexOf('T24_TEMA_')===0)localStorage.removeItem(k);});}catch(e){}
  window.t24TemaActual_=function(){return 'clasica';};
  function soloAdmin(){try{var u=window.usuarioActivo||{};return typeof usuarioEsAdmin_==='function'&&usuarioEsAdmin_()&&String(u.clave||u.usuario||'').trim().toUpperCase()==='ADMIN';}catch(e){return false;}}
  // Lo que abre la app nueva está en GitHub: web/app/abrir.js
  window.t24AbrirNueva_=function(tema){if(!soloAdmin())return;var s=document.createElement('script');s.src=(window.T24_NUEVA_BASE||B)+'abrir.js?t='+Date.now();s.setAttribute('data-tema',tema);s.onload=function(){s.remove();};s.onerror=function(){s.remove();alert('No se pudo abrir la app nueva. Revisá la conexión.');};document.head.appendChild(s);};
  function pintar(){
    var si=soloAdmin();
    [document.querySelector('.app-sidebar-profile'),document.querySelector('#menuDropdownOriginal .t24-mobile-menu-context')].forEach(function(d){
      if(!d)return;var box=d.querySelector('.t24-tema-box');
      if(!si){if(box)box.remove();return;}
      if(box)return;
      box=document.createElement('div');box.className='t24-tema-box';box.style.width='100%';
      box.innerHTML='<div class="t24-tema-titulo">APP NUEVA</div><div class="t24-tema-selector" role="group" aria-label="App nueva"><button type="button">Oscura</button><button type="button">Clara</button></div>';
      Array.prototype.forEach.call(box.querySelectorAll('button'),function(b,i){b.onclick=function(e){e.stopPropagation();window.t24AbrirNueva_(i?'claro':'oscuro');};});
      d.appendChild(box);
    });
  }
  function envolver(nombre){var f=window[nombre];if(typeof f!=='function'||f.__t24Nueva)return;var n=function(){var r=f.apply(this,arguments);try{pintar();}catch(e){}return r;};n.__t24Nueva=true;window[nombre]=n;}
  function enganchar(){envolver('aplicarPerfilVisual');envolver('mostrarLogin');try{pintar();}catch(e){}}
  enganchar();document.addEventListener('DOMContentLoaded',enganchar);setTimeout(enganchar,1500);
})();

