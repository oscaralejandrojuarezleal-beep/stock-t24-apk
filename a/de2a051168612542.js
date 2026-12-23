
(function(){
  // GitHub y la APK traen su propio transporte (T24_ENTORNO distinto de "WEB"): ahí no se muestra nunca.
  if(window.T24_ENTORNO&&window.T24_ENTORNO!=="WEB"||!/googleusercontent\.com$|script\.google\.com$/.test(location.hostname))return;
  var U="https://oscaralejandrojuarezleal-beep.github.io/stock-t24-apk/",K="T24_AVISO_DIRECCION",hoy=new Date().toDateString();
  function pone(){
    try{if(localStorage.getItem(K)===hoy)return;}catch(e){}
    var d=document.createElement("div");d.setAttribute("role","status");d.style.cssText="position:fixed;left:12px;right:12px;bottom:12px;z-index:20900;max-width:560px;margin:0 auto;background:#003d32;color:#fff;border-radius:14px;padding:13px 15px;box-shadow:0 8px 28px rgba(0,0,0,.35);display:flex;flex-wrap:wrap;gap:10px;align-items:center;font:500 15px system-ui,sans-serif";
    d.innerHTML='<span style="flex:1 1 260px;color:#fff"><b>La app tiene dirección nueva.</b> Abre más rápido y recibe los cambios antes. Vas a tener que ingresar de nuevo la primera vez.</span><button type="button" style="border:0;background:transparent;color:#d6efe5;font-weight:700;padding:10px">Hoy no</button><a href="'+U+'" target="_blank" rel="noopener" style="background:#fff;color:#003d32;font-weight:800;border-radius:10px;padding:11px 16px;text-decoration:none">Abrir la nueva</a>';
    d.querySelector("button").onclick=function(){try{localStorage.setItem(K,hoy);}catch(e){}d.remove();};document.body.appendChild(d);
  }
  if(document.body)setTimeout(pone,4000);else document.addEventListener("DOMContentLoaded",function(){setTimeout(pone,4000);});
})();

