
// 14/11/2026 — "Ver contraseña" en el login (PC, tablet y celular).
// El ojo dibujado en la imagen de ingreso no hacía nada. Ahora hay un botón real que se ubica
// SIEMPRE sobre el extremo derecho del campo Contraseña, tomando la posición del propio campo
// (no coordenadas fijas), así coincide con la imagen en cualquier pantalla y si cambian las coordenadas.
(function(){
  if(window.__T24_VER_CLAVE_V1__)return;window.__T24_VER_CLAVE_V1__=true;
  var css=document.createElement("style");
  css.id="t24-login-ver-clave";
  css.textContent=
    "#t24BtnVerClave{position:absolute;z-index:6;border:0;padding:0;margin:0;display:flex;align-items:center;justify-content:center;"+
    "background:#fff;color:#315e55;cursor:pointer;border-radius:999px;-webkit-tap-highlight-color:transparent;font-size:clamp(14px,1.2vw,19px)}"+
    "#t24BtnVerClave:hover,#t24BtnVerClave:focus-visible{color:#00856d;outline:0}"+
    "#t24BtnVerClave svg{width:52%;height:52%;max-width:22px;max-height:22px;pointer-events:none}";
  document.head.appendChild(css);
  var OJO='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var OJO_TACHADO='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-7 0-11-7-11-7a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 7 11 7a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
  function ubicar(){
    var inp=document.getElementById("txtLoginClave"),btn=document.getElementById("t24BtnVerClave");
    if(!inp||!btn)return;
    var w=inp.offsetWidth,h=inp.offsetHeight;
    if(!w||!h){btn.style.display="none";return;}
    var lado=Math.round(h*0.82),margen=Math.round((h-lado)/2);
    btn.style.display="flex";
    btn.style.width=lado+"px";btn.style.height=lado+"px";
    btn.style.left=(inp.offsetLeft+w-lado-Math.max(margen,6))+"px";
    btn.style.top=(inp.offsetTop+margen)+"px";
    // Que el texto no quede debajo del ojo.
    inp.style.setProperty("padding-right",(lado+Math.max(margen,6)*2)+"px","important");
  }
  function crear(){
    var inp=document.getElementById("txtLoginClave");
    if(!inp||document.getElementById("t24BtnVerClave"))return;
    var btn=document.createElement("button");
    btn.type="button";btn.id="t24BtnVerClave";
    btn.setAttribute("aria-label","Mostrar contraseña");btn.title="Mostrar contraseña";
    btn.innerHTML=OJO;
    btn.addEventListener("mousedown",function(e){e.preventDefault();}); // no saca el foco del campo
    btn.addEventListener("click",function(e){
      e.preventDefault();
      var ver=inp.type==="password";
      inp.type=ver?"text":"password";
      btn.innerHTML=ver?OJO_TACHADO:OJO;
      btn.setAttribute("aria-label",ver?"Ocultar contraseña":"Mostrar contraseña");
      btn.title=ver?"Ocultar contraseña":"Mostrar contraseña";
      try{inp.focus({preventScroll:true});var n=inp.value.length;inp.setSelectionRange(n,n);}catch(err){}
    });
    inp.insertAdjacentElement("afterend",btn);
    ubicar();
    // Al entrar, vuelve a ocultar la contraseña.
    var form=document.getElementById("formLoginApp");
    if(form)form.addEventListener("submit",function(){inp.type="password";btn.innerHTML=OJO;});
    window.addEventListener("resize",ubicar);
    window.addEventListener("orientationchange",function(){setTimeout(ubicar,250);});
    // El login se muestra/oculta y las imágenes cargan después: se reubica cuando cambia su tamaño.
    if(typeof ResizeObserver==="function"){try{new ResizeObserver(ubicar).observe(inp);}catch(err){}}
    var login=document.getElementById("pantallaLogin");
    if(login&&typeof MutationObserver==="function"){try{new MutationObserver(function(){setTimeout(ubicar,30);}).observe(login,{attributes:true,attributeFilter:["style","class"]});}catch(err){}}
    setTimeout(ubicar,300);setTimeout(ubicar,1200);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",crear);else crear();
})();

