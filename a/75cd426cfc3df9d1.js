
(function(){
  var VISTAS=['clasica','moderna','clara'],NOMBRES={clasica:'CLÁSICA',moderna:'MODERNA OSCURA',clara:'MODERNA CLARA'};
  function esAdmin(){try{return typeof usuarioEsAdmin_==='function'&&usuarioEsAdmin_();}catch(e){return false;}}
  function clave(){var u=window.usuarioActivo||{};return 'T24_VISTA_'+String(u.clave||u.usuario||u.nombre||'').trim().toUpperCase();}
  function leer(){try{var v=localStorage.getItem(clave());return VISTAS.indexOf(v)>=0?v:'clasica';}catch(e){return 'clasica';}}
  function guardar(v){try{localStorage.setItem(clave(),v);}catch(e){}}
  function actual(){return document.documentElement.getAttribute('data-t24-vista')||'clasica';}
  function moderna(){return actual()!=='clasica';}
  function oscura(){return moderna()&&actual()!=='clara';}

  function flash(titulo,sub,ok){
    if(!moderna())return;
    var ov=document.getElementById('t24VistaFlash');
    if(!ov){ov=document.createElement('div');ov.id='t24VistaFlash';ov.setAttribute('aria-hidden','true');ov.innerHTML='<div class="beam"><div class="t"></div><div class="s"></div></div>';document.body.appendChild(ov);}
    ov.querySelector('.t').textContent=String(titulo||'');ov.querySelector('.s').textContent=String(sub||'');
    ov.classList.toggle('ok',!!ok);ov.classList.remove('fire');void ov.offsetWidth;ov.classList.add('fire');
  }
  window.t24VistaFlash_=flash;
  try{var u0=localStorage.getItem('T24_VISTA_ULTIMA');if(u0==='moderna'||u0==='clara'){var h0=document.documentElement;h0.setAttribute('data-t24-vista',u0);h0.setAttribute('data-bs-theme',u0==='clara'?'light':'dark');h0.setAttribute('data-t24-estilo','moderna');}}catch(e){}

  function fuente(){if(document.getElementById('t24VistaFuente'))return;var l=document.createElement('link');l.id='t24VistaFuente';l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@700;800&display=swap';document.head.appendChild(l);}
  function aplicar(v,conFlash){
    if(!esAdmin())v='clasica';
    if(VISTAS.indexOf(v)<0)v='clasica';
    var html=document.documentElement;
    try{localStorage.setItem('T24_VISTA_ULTIMA',v);}catch(e){}
    if(v==='clasica'){html.removeAttribute('data-t24-vista');html.removeAttribute('data-bs-theme');html.removeAttribute('data-t24-estilo');}
    else{fuente();html.setAttribute('data-t24-vista',v);html.setAttribute('data-bs-theme',v==='clara'?'light':'dark');html.setAttribute('data-t24-estilo','moderna');}
    pintarSelector();
    try{restaurarContraste();if(v!=='clasica')programarContraste(120);}catch(e){}
    if(conFlash&&v!=='clasica')flash('VISTA // '+NOMBRES[v],'TEMA VISUAL APLICADO');
  }
  window.t24VistaElegir_=function(v){if(!esAdmin())return;guardar(v);aplicar(v,true);};

  function htmlSelector(){
    var a=actual();
    return '<div class="t24-vista-selector-titulo">VISTA</div><div class="t24-vista-selector" role="group" aria-label="Vista visual">'+
      VISTAS.map(function(v){return '<button type="button" data-t24-vista-opcion="'+v+'" class="'+(v===a?'on':'')+'" onclick="event.stopPropagation();t24VistaElegir_(\''+v+'\')">'+(v==='clasica'?'Clásica':v==='clara'?'Clara':'Oscura')+'</button>';}).join('')+'</div>';
  }
  function pintarSelector(){
    var destinos=[document.querySelector('.app-sidebar-profile'),document.querySelector('#menuDropdownOriginal .t24-mobile-menu-context')];
    destinos.forEach(function(d){
      if(!d)return;
      var box=d.querySelector('.t24-vista-box');
      if(!esAdmin()){if(box)box.remove();return;}
      if(!box){box=document.createElement('div');box.className='t24-vista-box';box.style.width='100%';d.appendChild(box);}
      box.innerHTML=htmlSelector();
    });
  }

  function nombreSeccion(sec){
    if(sec==='inicio')return 'Inicio';
    var b=document.querySelector('[onclick*="cambiarSeccion(\''+sec+'\')"]')||document.querySelector('[onclick*=\'cambiarSeccion("'+sec+'")\']');
    var t=b?String(b.textContent||'').replace(/\s+/g,' ').trim():'';
    return t||String(sec||'').replace(/-/g,' ');
  }
  function envolver(nombre,fabrica){var f=window[nombre];if(typeof f!=='function'||f.__t24Vista)return;var n=fabrica(f);n.__t24Vista=true;window[nombre]=n;}

  envolver('aplicarPerfilVisual',function(orig){return function(){var r=orig.apply(this,arguments);try{aplicar(leer(),false);}catch(e){console.warn('Vista admin:',e);}return r;};});
  envolver('mostrarLogin',function(orig){return function(){try{aplicar('clasica',false);}catch(e){}return orig.apply(this,arguments);};});
  envolver('cambiarSeccion',function(orig){return function(sec,op){var r=orig.apply(this,arguments);try{if(r===true&&moderna())programarContraste(200);if(r===true&&moderna()&&!(op&&op.silencioso))flash(nombreSeccion(sec).replace(/^[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9]+/,''),'ABRIENDO');}catch(e){}return r;};});
  envolver('t24IELocalGuardar_',function(orig){return function(dep,accion,viaje,referencia){var r=orig.apply(this,arguments);try{if(r&&moderna()){var dt=typeof t24IELocalDt_==='function'?t24IELocalDt_(viaje||referencia):'';var a=String(accion||'').toUpperCase();var txt={INGRESO:'INGRESO GUARDADO',EGRESO:'EGRESO GUARDADO',DESPACHO:'PRECARGA DE DESPACHO GUARDADA',CIERRE:'VIAJE CERRADO',ANULAR:'DT ANULADA',CORRECCION_DATOS:'DATOS CORREGIDOS'}[a]||'GUARDADO';flash('✔ GUARDADO',(dt?'DT '+dt+' · ':'')+txt.replace(/ GUARDADA?$/,''),true);}}catch(e){}return r;};});

  
  
  function textoBoton(b){
    var t=String(b.getAttribute('aria-label')||'').trim();
    if(!t)t=String(b.innerText||b.textContent||'').replace(/\s+/g,' ').trim();
    if(!t)t=String(b.getAttribute('title')||'').trim();
    return t.length>42?t.slice(0,40)+'…':t;
  }
  
  var ACCIONES=[
    [/sobre ?escrib|guardar|grabar|registrar|confirmar|aplicar|aprobar/i,'GUARDANDO',true],
    [/enviar|mandar|publicar|mail|correo/i,'ENVIANDO',true],
    [/whats|mensaje/i,'ARMANDO MENSAJE'],
    [/imprim|pdf/i,'IMPRIMIENDO'],
    [/descarg|excel|csv|bajar/i,'DESCARGANDO'],
    [/sincroniz|\bsync\b/i,'SINCRONIZANDO'],
    [/actualiz|recalcul|recargar|refrescar|regenerar|generar/i,'ACTUALIZANDO'],
    [/buscar|consultar|analizar|filtrar|\bok\b|🔍|🔎/i,'BUSCANDO'],
    [/limpiar|reset|reiniciar|🧹|♻/i,'LIMPIANDO'],
    [/eliminar|borrar|quitar|anular|descartar|✕|🗑/i,'QUITANDO'],
    [/agregar|añadir|nuevo|nueva|sumar|➕|＋/i,'AGREGANDO'],
    [/cerrar|salir|cancelar|volver|atr[aá]s|⬅|×/i,'CERRANDO'],
    [/editar|modificar|corregir|cambiar/i,'EDITANDO'],
    [/abrir|ver |^ver$|mostrar|detalle|herramientas|men[uú]|📍/i,'ABRIENDO']
  ];
  var RX_POS=/\b([A-Z]{1,2}\d{2,3})\b/;
  function accionSimple(t,b){
    var texto=String(t||''),ctx=String((b.closest('[id]')||{}).id||'')+' '+String(b.className||'');
    var enLayout=/layout|mapa|estiba|frescura|posici|celda|pos/i.test(ctx)||!!b.closest('#sec-frescura,#sec-mapa-estibas,[class*="mov-mapa"],[class*="layout"]');
    var pos=texto.match(RX_POS);
    if(pos&&enLayout&&!/guardar|grabar|sobre ?escrib/i.test(texto))return{t:'ABRIENDO POSICIÓN',s:pos[1]};
    if(/posici/i.test(texto)&&!/guardar|grabar/i.test(texto))return{t:'ABRIENDO POSICIÓN',s:''};
    for(var i=0;i<ACCIONES.length;i++){if(ACCIONES[i][0].test(texto))return{t:ACCIONES[i][1],s:'',ok:!!ACCIONES[i][2]};}
    return null; 
  }
  function seccionActual(){var s=document.querySelector('.seccion.activa');return s?nombreSeccion(String(s.id||'').replace(/^sec-/,'')).replace(/^[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9]+/,''):'';}
  var ultimoBoton=0;
  document.addEventListener('click',function(e){
    try{
      if(!moderna())return;
      var b=e.target&&e.target.closest&&e.target.closest('button,.btn,a.dropdown-item,[role="button"],input[type="submit"],input[type="button"]');
      if(!b||b.disabled||b.closest('.t24-vista-box,#t24VistaFlash'))return;
      var t=textoBoton(b)||String(b.value||'').trim();if(!t)return;
      var a=accionSimple(t,b);if(!a)return;
      
      
      
      var PERMITIDAS=['GUARDANDO','ABRIENDO','ABRIENDO POSICIÓN'];
      if(PERMITIDAS.indexOf(a.t)<0)return;
      var ahora=Date.now();if(ahora-ultimoBoton<250)return;ultimoBoton=ahora;
      flash(a.t,a.s||seccionActual()||'',a.ok);
    }catch(err){}
  },true);
  
  if(typeof window.alert==='function'&&!window.alert.__t24Vista){
    var alertOriginal=window.alert;
    var alertNuevo=function(msg){
      var r=alertOriginal.apply(window,arguments);
      try{var m=String(msg==null?'':msg);if(moderna()&&/guardad|registrad|actualizad|enviad|cerrad|aplicad|aprobad|publicad|correctamente|\bOK\b|✅|✔/i.test(m)&&!/error|no se pudo|fall/i.test(m)){flash('✔ LISTO','',true);}}catch(e){}
      return r;
    };
    alertNuevo.__t24Vista=true;window.alert=alertNuevo;
  }

  
  
  
  
  function rgbDe(c){var m=String(c||'').match(/rgba?\(([^)]+)\)/);if(!m)return null;var p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return{r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};}
  function lumRel(c){function f(v){v/=255;return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4);}return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b);}
  function ratio(a,b){var x=lumRel(a),y=lumRel(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05);}
  function fondoPropio(el,cs){
    var c=rgbDe(cs.backgroundColor);if(c&&c.a>0.5)return c;
    var sh=String(cs.boxShadow||'');if(/inset/.test(sh)&&/9999px/.test(sh)){var k=rgbDe(sh);if(k&&k.a>0.5)return k;}
    return null;
  }
  var claraCache=null; 
  var cacheFondo=null; 
  function fondoEfectivo(el){
    var camino=[],res=null;
    for(var n=el,i=0;n&&n.nodeType===1&&i<25;n=n.parentElement,i++){
      if(cacheFondo&&cacheFondo.has(n)){res=cacheFondo.get(n);break;}
      camino.push(n);var f=fondoPropio(n,getComputedStyle(n));if(f){res=f;break;}
    }
    if(!res)res=rgbDe(getComputedStyle(document.body).backgroundColor)||{r:10,g:7,b:32,a:1};
    if(cacheFondo)for(var k=0;k<camino.length;k++)cacheFondo.set(camino[k],res);
    return res;
  }
  var SALTAR='img,svg,canvas,iframe,video,picture,input[type=checkbox],input[type=radio],input[type=range],.r-tab,.cx-tab,.r-flecha,.r-punto,.badge,.progress-bar,.form-check-input,#t24VistaFlash,#t24VistaFlash *';
  function guardarEstilo(el,prop,clave){if(el.hasAttribute(clave))return;el.setAttribute(clave,(el.style.getPropertyValue(prop)||'')+'|'+(el.style.getPropertyPriority(prop)||''));}
  function corregirFondo(el){
    if(el.matches(SALTAR))return;
    var cs=getComputedStyle(el),f=fondoPropio(el,cs);
    if(f&&lumRel(f)>0.42){
      guardarEstilo(el,'background-color','data-t24v-bg');
      var sat=Math.max(f.r,f.g,f.b)-Math.min(f.r,f.g,f.b),pct=sat<18?0:sat<60?30:24;
      el.style.setProperty('background-color',pct?'color-mix(in srgb,rgb('+f.r+','+f.g+','+f.b+') '+pct+'%,var(--v-surface))':'var(--v-surface)','important');
      if(/inset/.test(cs.boxShadow)&&/9999px/.test(cs.boxShadow)){guardarEstilo(el,'box-shadow','data-t24v-sh');el.style.setProperty('box-shadow','none','important');}
    }
    if(/gradient/.test(cs.backgroundImage)){var g=rgbDe(cs.backgroundImage);if(g&&lumRel(g)>0.5){guardarEstilo(el,'background-image','data-t24v-bgimg');el.style.setProperty('background-image','none','important');if(!f){guardarEstilo(el,'background-color','data-t24v-bg');el.style.setProperty('background-color','var(--v-surface)','important');}}}
  }
  function tieneTexto(el){for(var n=el.firstChild;n;n=n.nextSibling){if(n.nodeType===3&&n.nodeValue.trim())return true;}return false;}
  function corregirTexto(el){
    if(!tieneTexto(el)||el.closest('#t24VistaFlash'))return;
    var c=rgbDe(getComputedStyle(el).color);if(!c)return;
    var bg=fondoEfectivo(el),r=ratio(c,bg);
    if(r>=3.6)return;
    guardarEstilo(el,'color','data-t24v-color');
    var clara=claraCache||(claraCache=rgbDe(getComputedStyle(document.documentElement).getPropertyValue('--v-text').trim().replace(/^#(..)(..)(..)$/,function(_,a,b2,c2){return 'rgb('+parseInt(a,16)+','+parseInt(b2,16)+','+parseInt(c2,16)+')';}))||{r:240,g:240,b:240});
    var nuevo=ratio(clara,bg)>=4.5?'var(--v-text)':'#14100a';
    el.style.setProperty('color',nuevo,'important');
  }
  
  
  var colaContraste=null,contrasteTimer=null,vistoFondo=new WeakSet(),vistoTexto=new WeakSet(),pendientes=[],pasadaCompleta=false;
  var SEL_RAICES='.seccion.activa,.modal.show,.dropdown-menu.show,.offcanvas.show,#movT24AvisoIE,.navbar,#iaPanel,#layoutNavFlotante';
  function raicesContraste(){return Array.prototype.slice.call(document.querySelectorAll(SEL_RAICES));}
  
  
  var ioDiferidos=null,sueltos=[];
  function diferir(arr){
    if(!arr.length)return true;
    if(typeof window.IntersectionObserver!=='function')return false;
    if(!ioDiferidos){ioDiferidos=new IntersectionObserver(function(ents){var hay=false;for(var i=0;i<ents.length;i++){if(ents[i].isIntersecting){ioDiferidos.unobserve(ents[i].target);sueltos.push(ents[i].target);hay=true;}}if(hay)programarParcial(60);},{rootMargin:'700px 0px 700px 0px'});}
    for(var i=0;i<arr.length;i++)ioDiferidos.observe(arr[i]);
    return true;
  }
  function pasarContraste(){
    if(!oscura())return;
    var completa=pasadaCompleta||(!pendientes.length&&!sueltos.length),raices,lista=[];
    if(completa){raices=raicesContraste();if(ioDiferidos){ioDiferidos.disconnect();ioDiferidos=null;}sueltos=[];}
    else{raices=pendientes.filter(function(n){return n.isConnected&&n.closest&&n.closest(SEL_RAICES);});}
    var solos=completa?[]:sueltos;
    pendientes=[];sueltos=[];pasadaCompleta=false;claraCache=null;
    raices.forEach(function(r){
      if(!vistoTexto.has(r))lista.push(r);
      var todos=r.querySelectorAll('*');
      for(var i=0;i<todos.length&&lista.length<25000;i++){if(!vistoTexto.has(todos[i]))lista.push(todos[i]);}
    });
    for(var k=0;k<solos.length;k++){if(solos[k].isConnected&&!vistoTexto.has(solos[k]))lista.push(solos[k]);}
    if(!lista.length)return;
    
    if(lista.length>300){
      var vh=window.innerHeight||800,ahora=[],luego=[];
      for(var j=0;j<lista.length;j++){
        var el=lista[j],rc=el.getBoundingClientRect();
        if((rc.width||rc.height)&&(rc.bottom<-vh||rc.top>vh*2))luego.push(el);else ahora.push(el);
      }
      if(diferir(luego))lista=ahora;
    }
    if(!lista.length)return;
    colaContraste={els:lista,i:0,fase2:false};trabajarContraste();
  }
  function programarTrozo(){setTimeout(trabajarContraste,0);}
  function trabajarContraste(){
    if(!colaContraste||!oscura())return;
    var q=colaContraste,fin,el;
    if(!q.fase2){
      fin=Math.min(q.els.length,q.i+900);
      for(;q.i<fin;q.i++){el=q.els[q.i];if(vistoFondo.has(el)||!el.isConnected)continue;if(el.offsetParent===null&&getComputedStyle(el).position!=='fixed')continue;vistoFondo.add(el);try{corregirFondo(el);}catch(e){}}
      if(q.i<q.els.length){programarTrozo();return;}
      
      q.fase2=true;q.i=0;
    }
    cacheFondo=new WeakMap();
    fin=Math.min(q.els.length,q.i+900);
    for(;q.i<fin;q.i++){el=q.els[q.i];if(vistoTexto.has(el)||!el.isConnected||!tieneTexto(el))continue;if(el.offsetParent===null)continue;vistoTexto.add(el);try{corregirTexto(el);}catch(e){}}
    cacheFondo=null;
    if(q.i<q.els.length){programarTrozo();return;}
    colaContraste=null;
  }
  function programarContraste(ms){if(!oscura())return;pasadaCompleta=true;clearTimeout(contrasteTimer);contrasteTimer=setTimeout(pasarContraste,ms==null?250:ms);}
  function programarParcial(ms){if(!oscura())return;clearTimeout(contrasteTimer);contrasteTimer=setTimeout(pasarContraste,ms==null?250:ms);}
  function restaurarContraste(){
    if(ioDiferidos){ioDiferidos.disconnect();ioDiferidos=null;}sueltos=[];pendientes=[];
    [['data-t24v-bg','background-color'],['data-t24v-bgimg','background-image'],['data-t24v-sh','box-shadow'],['data-t24v-color','color']].forEach(function(par){
      vistoFondo=new WeakSet();vistoTexto=new WeakSet();
      document.querySelectorAll('['+par[0]+']').forEach(function(el){var v=String(el.getAttribute(par[0])||'').split('|');if(v[0])el.style.setProperty(par[1],v[0],v[1]||'');else el.style.removeProperty(par[1]);el.removeAttribute(par[0]);});
    });
  }
  window.t24VistaContraste_=pasarContraste;
  try{
    new MutationObserver(function(muts){
      if(!oscura())return;var hay=false;
      for(var i=0;i<muts.length;i++){
        var m=muts[i],t=m.target;
        if(!t||t.nodeType!==1||t.id==='t24VistaFlash'||(t.closest&&t.closest('#t24VistaFlash')))continue;
        for(var j=0;j<m.addedNodes.length;j++){
          var n=m.addedNodes[j];
          if(n.nodeType===1){pendientes.push(n);hay=true;}
          else if(n.nodeType===3&&n.nodeValue&&n.nodeValue.trim()){vistoTexto.delete(t);pendientes.push(t);hay=true;}
        }
      }
      if(hay){if(pendientes.length>500){pendientes=[];pasadaCompleta=true;}programarParcial(300);}
    }).observe(document.body,{childList:true,subtree:true});
    document.addEventListener('shown.bs.modal',function(){programarContraste(60);});
    document.addEventListener('shown.bs.dropdown',function(){programarContraste(60);});
  }catch(e){}

  if(window.usuarioActivo)aplicar(leer(),false);
})();

