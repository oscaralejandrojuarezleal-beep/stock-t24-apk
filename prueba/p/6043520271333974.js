
(function(){
  // Se aplica antes de que se vea la app: no hay parpadeo de la vista vieja.
  var TEMAS=['clasica','clara','oscura'];
  try{var t0=localStorage.getItem('T24_TEMA_ULTIMO');if(t0==='clara'||t0==='oscura'){document.documentElement.setAttribute('data-t24-tema',t0);if(t0==='oscura')document.documentElement.setAttribute('data-bs-theme','dark');}}catch(e){}
  function esAdmin(){try{return typeof usuarioEsAdmin_==='function'&&usuarioEsAdmin_();}catch(e){return false;}}
  function clave(){var u=window.usuarioActivo||{};return 'T24_TEMA_'+String(u.clave||u.usuario||u.nombre||'').trim().toUpperCase();}
  function leer(){try{var v=localStorage.getItem(clave());return TEMAS.indexOf(v)>=0?v:'clasica';}catch(e){return 'clasica';}}
  function actual(){return document.documentElement.getAttribute('data-t24-tema')||'clasica';}
  window.t24TemaActual_=actual;

  // ---------- Contraste en la oscura: corrige fondos claros y letras oscuras que vienen fijas en el código ----------
  // Corre antes de que el navegador pinte (MutationObserver), así no se ve el blanco ni un instante.
  var MARCA='data-t24c';
  function rgb(s){var m=String(s||'').match(/rgba?\(([^)]+)\)/);if(!m)return null;var p=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return {r:p[0],g:p[1],b:p[2],a:p.length>3?p[3]:1};}
  function lum(c){function f(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);}return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b);}
  function sat(c){var mx=Math.max(c.r,c.g,c.b),mn=Math.min(c.r,c.g,c.b);return mx?(mx-mn)/mx:0;}
  function hsl(c){var r=c.r/255,g=c.g/255,b=c.b/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),h=0,s=0,l=(mx+mn)/2,d=mx-mn;if(d){s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?((g-b)/d+(g<b?6:0)):mx===g?((b-r)/d+2):((r-g)/d+4);h*=60;}return {h:h,s:s,l:l};}
  function aclarar(c){// mismo tono, claro y legible sobre oscuro
    var x=hsl(c);if(x.s<.3)return '#eef4fa';return 'hsl('+Math.round(x.h)+','+Math.round(Math.min(x.s,.75)*100)+'%,76%)';}
  function oscurecerFondo(c){// fondo claro de color (ej. rosado de "bloqueado") -> mismo tono, oscuro y suave
    if(sat(c)<.08)return 'rgba(255,255,255,.04)';return 'rgba('+c.r+','+c.g+','+c.b+',.11)';}
  var BGC=null;
  function fondoDe(el){// luminancia del fondo que realmente tiene detrás
    var x=el,k=0;while(x&&x.nodeType===1&&k<12){if(BGC&&BGC.has(x))return BGC.get(x);var b=rgb(getComputedStyle(x).backgroundColor);if(b&&b.a>.35){var L=lum(b);if(BGC)BGC.set(x,L);return L;}x=x.parentElement;k++;}return 0;}
  var SALTAR={SCRIPT:1,STYLE:1,svg:1,SVG:1,CANVAS:1,IMG:1,PATH:1,LINK:1,META:1,BR:1,OPTION:1,HTML:1,BODY:1};
  function corregir(el){
    if(!el||el.nodeType!==1||SALTAR[el.tagName]||el.closest('#t24qrCarteles,.t24-sin-tema,.app-sidebar,#menuDropdownOriginal,.t24-viaje-linea'))return;
    var cs=getComputedStyle(el),b=rgb(cs.backgroundColor),t=rgb(cs.color);
    if(b&&b.a>.35&&lum(b)>.6){
      if((el.tagName==='TD'||el.tagName==='TR')&&sat(b)>=.08){// fila de tabla con color de estado: fondo limpio + franja de color
        el.style.setProperty('background-color','transparent','important');
        var cel=el.tagName==='TR'?el.firstElementChild:(el.parentElement&&el.parentElement.firstElementChild===el?el:null);
        if(cel)cel.style.setProperty('box-shadow','inset 4px 0 0 rgba('+b.r+','+b.g+','+b.b+',.95)','important');
      }else el.style.setProperty('background-color',oscurecerFondo(b),'important');
      el.setAttribute(MARCA,'1');}
    if(cs.backgroundImage&&cs.backgroundImage.indexOf('gradient')>=0&&/rgb\((2[2-5]\d),\s*(2[2-5]\d),\s*(2[2-5]\d)\)/.test(cs.backgroundImage)){el.style.setProperty('background-image','none','important');el.setAttribute(MARCA,'1');}
    if(t&&lum(t)<.32&&!(cs.backgroundImage&&cs.backgroundImage.indexOf('gradient')>=0)&&!el.closest('.btn-success,.btn-primary,.btn-warning,.btn-info,.btn-danger,.badge,.t24qr-boton')&&fondoDe(el)<.35){el.style.setProperty('color',aclarar(t),'important');el.setAttribute(MARCA,'1');}
    var bc=rgb(cs.borderTopColor);if(bc&&cs.borderTopWidth!=='0px'&&lum(bc)>.7){el.style.setProperty('border-color','rgba(120,170,210,.14)','important');el.setAttribute(MARCA,'1');}
  }
  var VISTOS=new WeakSet(),cola=[],programado=false;
  function procesar(){programado=false;BGC=new Map();if(actual()!=='oscura'){cola=[];return;}
    var n=0;while(cola.length&&n<6000){var r=cola.shift();if(!r.isConnected)continue;if(!VISTOS.has(r)){VISTOS.add(r);corregir(r);n++;}var all=r.getElementsByTagName('*');for(var i=0;i<all.length&&n<6000;i++){var x=all[i];if(VISTOS.has(x))continue;VISTOS.add(x);corregir(x);n++;}}
    if(cola.length){programado=true;setTimeout(procesar,0);}}
  function encolar(n){cola.push(n);if(!programado){programado=true;queueMicrotask?queueMicrotask(procesar):Promise.resolve().then(procesar);}}
  var obs=new MutationObserver(function(muts){if(actual()!=='oscura')return;for(var i=0;i<muts.length;i++){var m=muts[i];if(m.type==='childList'){for(var j=0;j<m.addedNodes.length;j++){var x=m.addedNodes[j];if(x.nodeType===1)encolar(x);}}else if(m.type==='attributes'&&m.target.nodeType===1&&m.target.classList.contains('seccion')&&m.target.classList.contains('activa')&&m.target.__t24act!==1){m.target.__t24act=1;VISTOS=new WeakSet();encolar(m.target);}else if(m.type==='attributes'&&m.target.nodeType===1&&m.target.classList.contains('seccion')&&!m.target.classList.contains('activa')){m.target.__t24act=0;}else if(m.type==='attributes'&&m.target.nodeType===1&&!m.target.hasAttribute(MARCA)&&!/^(DIV|SECTION|MAIN|BODY|FORM|NAV|ASIDE)$/.test(m.target.tagName)){VISTOS.delete(m.target);corregir(m.target);}}});
  function limpiar(){VISTOS=new WeakSet();document.querySelectorAll('[data-t24-guarda]').forEach(function(el){el.style.removeProperty('color');el.removeAttribute('data-t24-guarda');});document.querySelectorAll('['+MARCA+']').forEach(function(el){el.style.removeProperty('background-color');el.style.removeProperty('box-shadow');var c0=el.firstElementChild;if(c0&&c0.style)c0.style.removeProperty('box-shadow');el.style.removeProperty('background-image');el.style.removeProperty('color');el.style.removeProperty('border-color');el.removeAttribute(MARCA);});}
  function arrancarObs(){try{obs.disconnect();obs.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['style','class']});}catch(e){}}

  // ---- Guardián de contraste (Clara y Oscura): revisa lo que está en pantalla y corrige texto que no se lee ----
  var GUARDA='data-t24-guarda';
  function ratioC(a,b){var x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
  function fondoReal(el,cache){var capas=[],x=el,vis=1;
    while(x&&x.nodeType===1){if(cache.has(x)){var c0=cache.get(x);if(!c0)return null;capas.push({r:c0.r,g:c0.g,b:c0.b,a:1});break;}
      var cs=getComputedStyle(x);if(+cs.opacity<.3)return null;
      var bi=cs.backgroundImage;if(bi&&bi.indexOf('gradient')>=0){var m=bi.match(/rgba?\([^)]+\)/);var gc=m&&rgb(m[0]);if(gc&&gc.a>.5){capas.push(gc);break;}}
      var b=rgb(cs.backgroundColor);if(b&&b.a>0){capas.push(b);if(b.a>=.98)break;}x=x.parentElement;}
    var base=actual()==='oscura'?{r:8,g:17,b:30}:{r:242,g:246,b:244};
    for(var i=capas.length-1;i>=0;i--){var c=capas[i];base={r:base.r*(1-c.a)+c.r*c.a,g:base.g*(1-c.a)+c.g*c.a,b:base.b*(1-c.a)+c.b*c.a};}
    cache.set(el,base);return base;}
  function colorLegible(t,f){var claro=lum(f)>.35,x=hsl(t);
    if(x.s<.15)return claro?'#14241f':'#eef4fa';
    for(var l=claro?.34:.72;claro?l>=.12:l<=.95;l+=claro?-.04:.04){var c='hsl('+Math.round(x.h)+','+Math.round(Math.min(x.s,.8)*100)+'%,'+Math.round(l*100)+'%)';var p=document.createElement('i');p.style.color=c;var r=rgb((document.body.appendChild(p),getComputedStyle(p).color));p.remove();if(r&&ratioC(r,f)>=4.5)return c;}
    return claro?'#14241f':'#eef4fa';}
  function guardian(){
    if(actual()==='clasica')return;
    var raices=[document.querySelector('.seccion.activa'),document.querySelector('.app-sidebar'),document.querySelector('.navbar'),document.querySelector('.dropdown-menu.show'),document.querySelector('.modal.show')].filter(Boolean);
    var vh=window.innerHeight||800,cache=new Map(),n=0;
    raices.forEach(function(raiz){var all=raiz.getElementsByTagName('*');for(var i=0;i<all.length&&n<1500;i++){var el=all[i];if(SALTAR[el.tagName]||el.closest('.t24-sin-tema,#t24qrCarteles'))continue;
      var tx=false;for(var k=el.firstChild;k;k=k.nextSibling){if(k.nodeType===3&&k.nodeValue.trim()){tx=true;break;}}if(!tx)continue;
      var r=el.getBoundingClientRect();if(r.width<1||r.height<1||r.bottom<-vh||r.top>vh*2)continue;n++;
      var f=fondoReal(el,cache);if(!f)continue;var fk=Math.round(f.r)+','+Math.round(f.g)+','+Math.round(f.b);
      if(el.hasAttribute(GUARDA)){if(el.getAttribute(GUARDA)===fk)continue;el.style.removeProperty('color');el.removeAttribute(GUARDA);}
      var cs=getComputedStyle(el),t=rgb(cs.color);if(!t||t.a<.3)continue;
      if(ratioC(t,f)<3.2){el.style.setProperty('color',colorLegible(t,f),'important');el.setAttribute(GUARDA,fk);}}});
  }
  var gT=null;function guardianPronto(ms){clearTimeout(gT);gT=setTimeout(function(){try{guardian();}catch(e){}},ms||220);}
  window.T24Contraste={revisar:guardian};
  try{new MutationObserver(function(ms){if(actual()==='clasica')return;for(var i=0;i<ms.length;i++){var t=ms[i].target;if(ms[i].type==='childList'||(t&&t.nodeType===1&&!t.hasAttribute(GUARDA))){guardianPronto();return;}}}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class','data-t24-tema']});}catch(e){}
  window.addEventListener('scroll',function(){if(actual()!=='clasica')guardianPronto(260);},{passive:true,capture:true});
  window.addEventListener('resize',function(){guardianPronto(300);});
  function aplicar(v){
    if(!esAdmin())v='clasica';
    if(TEMAS.indexOf(v)<0)v='clasica';
    var h=document.documentElement;
    try{localStorage.setItem('T24_TEMA_ULTIMO',v);}catch(e){}
    if(v==='clasica'){h.removeAttribute('data-t24-tema');if(h.getAttribute('data-bs-theme')==='dark')h.removeAttribute('data-bs-theme');}
    else{h.setAttribute('data-t24-tema',v);if(v==='oscura')h.setAttribute('data-bs-theme','dark');else if(h.getAttribute('data-bs-theme')==='dark')h.removeAttribute('data-bs-theme');}
    limpiar();if(v==='oscura'){arrancarObs();encolar(document.body);}else obs.disconnect();
    pintarSelector();setTimeout(function(){try{guardian();}catch(e){}},400);
    try{(window.Chart&&Object.values(Chart.instances||{})||[]).forEach(function(c){c.update('none');});}catch(e){}
  }
  window.t24TemaElegir_=function(v){if(!esAdmin())return;try{localStorage.setItem(clave(),v);}catch(e){}aplicar(v);};

  function pintarSelector(){
    var a=actual();
    [document.querySelector('.app-sidebar-profile'),document.querySelector('#menuDropdownOriginal .t24-mobile-menu-context')].forEach(function(d){
      if(!d)return;var box=d.querySelector('.t24-tema-box');
      if(!esAdmin()){if(box)box.remove();return;}
      if(!box){box=document.createElement('div');box.className='t24-tema-box';box.style.width='100%';d.appendChild(box);}
      box.innerHTML='<div class="t24-tema-titulo">VISTA</div><div class="t24-tema-selector" role="group" aria-label="Vista">'+
        TEMAS.map(function(v){return '<button type="button" class="'+(v===a?'on':'')+'" onclick="event.stopPropagation();t24TemaElegir_(\''+v+'\')">'+(v==='clasica'?'Clásica':v==='clara'?'Clara':'Oscura')+'</button>';}).join('')+'</div>';
    });
  }
  function envolver(nombre,fab){var f=window[nombre];if(typeof f!=='function'||f.__t24Tema)return false;var n=fab(f);n.__t24Tema=true;window[nombre]=n;return true;}
  function enganchar(){
    envolver('aplicarPerfilVisual',function(o){return function(){var r=o.apply(this,arguments);try{aplicar(leer());}catch(e){}return r;};});
    envolver('mostrarLogin',function(o){return function(){try{aplicar('clasica');}catch(e){}return o.apply(this,arguments);};});
  }
  enganchar();document.addEventListener('DOMContentLoaded',enganchar);setTimeout(enganchar,1500);
  if(actual()==='oscura'){if(document.body){arrancarObs();encolar(document.body);}else document.addEventListener('DOMContentLoaded',function(){arrancarObs();encolar(document.body);});}

  // ---------- Gráficos con volumen: degradé, sombra, barras redondeadas, años que se distinguen ----------
  var ORIG=new WeakMap();
  var PAL={clara:['#0b8068','#2f6fdb','#e0a100','#7c3aed','#e2552d','#4d9a1f','#0ea5b7'],oscura:['#6ee7e0','#6ab4ff','#ffc94d','#c084fc','#ff8a5c','#9fe870','#5fe1ff']};
  function aRgb(c){if(typeof c!=='string')return null;c=c.trim();var m;
    if((m=c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i))){var x=m[1];if(x.length===3)x=x.split('').map(function(z){return z+z;}).join('');return {r:parseInt(x.slice(0,2),16),g:parseInt(x.slice(2,4),16),b:parseInt(x.slice(4,6),16),a:1};}
    return rgb(c);}
  function conA(c,a){return 'rgba('+c.r+','+c.g+','+c.b+','+a+')';}
  function esAnio(l){return /^(19|20)\d\d$/.test(String(l||'').trim());}
  function grad(chart,c,vert,a1,a2){var ar=chart.chartArea;if(!ar)return conA(c,a1);var ctx=chart.ctx;var g=vert?ctx.createLinearGradient(0,ar.top,0,ar.bottom):ctx.createLinearGradient(ar.left,0,ar.right,0);g.addColorStop(0,conA(c,a1));g.addColorStop(1,conA(c,a2));return g;}
  function tunear(ch){
    var tema=actual(),cfg=ch.config,tipo=cfg.type,ds=(ch.data&&ch.data.datasets)||[];
    if(!ORIG.has(ch))ORIG.set(ch,ds.map(function(d){return {bg:d.backgroundColor,bc:d.borderColor,br:d.borderRadius,bw:d.borderWidth,t:d.tension,f:d.fill,pr:d.pointRadius,pbg:d.pointBackgroundColor,mn:d.mostrarNumero,bd:d.borderDash}}));
    var orig=ORIG.get(ch);
    var o=cfg._config?cfg._config.options:cfg.options;
    if(tema==='clasica'){ds.forEach(function(d,i){var x=orig[i];if(!x)return;d.backgroundColor=x.bg;d.borderColor=x.bc;d.borderRadius=x.br;d.borderWidth=x.bw;d.tension=x.t;d.fill=x.f;d.pointRadius=x.pr;d.pointBackgroundColor=x.pbg;d.mostrarNumero=x.mn;d.borderDash=x.bd;});
      if(o&&o.__t24Orig){var G=o.__t24Orig;Object.keys(G.sc).forEach(function(k){var sc=o.scales&&o.scales[k];if(sc){sc.grid=G.sc[k].grid;sc.border=G.sc[k].border;sc.ticks=G.sc[k].ticks;}});if(o.plugins){o.plugins.legend=G.leg;o.plugins.tooltip=G.tt;}delete o.__t24Orig;}return;}
    var pal=PAL[tema],anios=ds.filter(function(d){return esAnio(d.label);}).map(function(d){return Number(d.label);}),max=anios.length?Math.max.apply(null,anios):null;
    var horizontal=o&&o.indexAxis==='y';
    ds.forEach(function(d,i){
      var x=orig[i]||{},base=aRgb(Array.isArray(x.bg)?null:x.bg)||aRgb(x.bc),
          dTipo=d.type||tipo,viejo=max!==null&&esAnio(d.label)&&Number(d.label)<max,esLimite=/l[ií]mite|meta|objetivo|objetivo/i.test(String(d.label||''));
      if(x.mn!==false)d.mostrarNumero=viejo?false:(((d.data||[]).length>26)?false:x.mn);
      var c=aRgb(pal[i%pal.length]);
      if(base&&!(lum(base)>.85||sat(base)<.05))c=base;// respeta los colores con significado (rojo de límite, etc.)
      if(viejo)c=tema==='oscura'?{r:120,g:150,b:142}:{r:150,g:170,b:163};
      if(esLimite){d.borderColor=tema==='oscura'?'#ff7b7b':'#d62f3d';d.backgroundColor='transparent';d.borderDash=d.borderDash||[6,5];d.pointRadius=0;return;}
      if(Array.isArray(x.bg)){// barras/tortas con un color por barra: degradé por cada una
        d.backgroundColor=function(ctx){var col=aRgb(x.bg[ctx.dataIndex%x.bg.length])||c;return (dTipo==='bar')?grad(ctx.chart,col,!horizontal,viejo?.35:.98,viejo?.2:.55):conA(col,.92);};
        if(dTipo==='bar'){d.borderRadius=8;d.borderWidth=0;}
        return;}
      if(dTipo==='bar'){d.backgroundColor=function(ctx){return grad(ctx.chart,c,!horizontal,viejo?.38:.98,viejo?.22:.5);};d.borderColor=conA(c,viejo?.4:1);d.borderWidth=0;d.borderRadius=8;d.borderSkipped=false;d.maxBarThickness=d.maxBarThickness||46;}
      else if(dTipo==='line'&&d.t24Ecg){d.borderColor=conA(c,1);d.backgroundColor=conA(c,1);d.tension=0;d.pointRadius=0;d.pointHoverRadius=4;d.fill=false;d.borderWidth=1.8;}
      else if(dTipo==='line'){d.borderColor=conA(c,viejo?.45:1);d.borderWidth=viejo?2:3;d.tension=.38;d.pointRadius=viejo?0:3;d.pointHoverRadius=6;d.pointBackgroundColor=conA(c,1);d.pointBorderColor=tema==='oscura'?'#08111e':'#fff';d.pointBorderWidth=2;
        if(!viejo&&(x.f||ds.length<=2)){d.fill='origin';d.backgroundColor=function(ctx){return grad(ctx.chart,c,true,.32,0);};}}
      else if(dTipo==='doughnut'||dTipo==='pie'){d.borderColor=tema==='oscura'?'#0f1c2c':'#fff';d.borderWidth=3;}
    });
    // 21/12/2026: confiabilidad, fidelidad y FEFO viven entre 99 y 100: la escala va de 99,50 a 100 para que se vean las diferencias.
    try{var cid=ch.canvas&&ch.canvas.id||'';if(/Conf|Fidelidad/i.test(cid)&&o&&o.scales&&o.scales.y&&!horizontal){var vals=[];ds.forEach(function(d){if(/l[ií]mite|meta|objetivo|m[ií]nimo/i.test(String(d.label||'')))return;(d.data||[]).forEach(function(x){var n=typeof x==='object'&&x?Number(x.y):Number(x);if(x!==null&&x!==''&&isFinite(n)&&n>0)vals.push(n);});});
      if(vals.length&&Math.min.apply(null,vals)>=98){var mn=Math.min.apply(null,vals);o.scales.y=Object.assign({},o.scales.y,{min:Math.min(99.5,Math.floor((mn-0.05)*10)/10),max:100,ticks:Object.assign({},o.scales.y.ticks||{},{stepSize:mn>=99.5?0.1:0.25})});ch.$t24Minimo=99.5;}else ch.$t24Minimo=null;}}catch(eM){}
    // Ejes, grilla y letras según el tema
    if(o&&!o.__t24Orig){var G={sc:{}};Object.keys(o.scales||{}).forEach(function(k){var sc=o.scales[k]||{};G.sc[k]={grid:sc.grid&&Object.assign({},sc.grid),border:sc.border&&Object.assign({},sc.border),ticks:sc.ticks&&Object.assign({},sc.ticks)};});G.leg=o.plugins&&o.plugins.legend&&JSON.parse(JSON.stringify(o.plugins.legend));G.tt=o.plugins&&o.plugins.tooltip&&Object.assign({},o.plugins.tooltip);Object.defineProperty(o,'__t24Orig',{value:G,configurable:true,enumerable:false});}
    if(o){var tx=tema==='oscura'?'#b8c9d9':'#3f554e',gr=tema==='oscura'?'rgba(120,170,210,.07)':'rgba(16,40,32,.06)';
      if(o.scales){Object.keys(o.scales).forEach(function(k){var s=o.scales[k];if(!s)return;s.grid=Object.assign({},s.grid||{});s.grid.color=gr;s.grid.drawBorder=false;s.border=Object.assign({},s.border||{});s.border.display=false;s.ticks=Object.assign({},s.ticks||{});s.ticks.color=tx;s.ticks.font=Object.assign({},s.ticks.font||{},{weight:'600'});if(k==='x'&&!horizontal&&((ch.data.labels||[]).length>20)){s.ticks.autoSkip=true;s.ticks.maxRotation=0;s.ticks.maxTicksLimit=13;}});}
      o.plugins=o.plugins||{};o.plugins.legend=Object.assign({},o.plugins.legend||{});o.plugins.legend.labels=Object.assign({},o.plugins.legend.labels||{});o.plugins.legend.labels.color=tx;o.plugins.legend.labels.usePointStyle=true;o.plugins.legend.labels.pointStyle='rectRounded';
      o.plugins.tooltip=Object.assign({},o.plugins.tooltip||{},{backgroundColor:tema==='oscura'?'rgba(8,20,17,.95)':'rgba(20,36,31,.92)',borderColor:'rgba(110,231,224,.4)',borderWidth:1,padding:12,cornerRadius:12,titleFont:{weight:'800'},bodyFont:{weight:'600'}});
    }
  }
  // Números arriba de las barras: legibles en cada tema, sin amontonarse.
  function etiquetas(){var P=window.T24_KPIS_LABELS_PLUGIN_;if(!P||P.__t24Tema)return;var orig=P.afterDatasetsDraw;P.__t24Tema=true;
    P.afterDatasetsDraw=function(chart,args,po){var tema=actual();if(tema==='clasica')return orig.apply(this,arguments);
      var ctx=chart.ctx,pct=!!(po&&po.porcentaje===true),ocup={};ctx.save();ctx.font="700 10.5px Inter,system-ui,sans-serif";ctx.textAlign='center';ctx.textBaseline='bottom';
      ctx.fillStyle=tema==='oscura'?'#eef4fa':'#14241f';ctx.strokeStyle=tema==='oscura'?'rgba(8,17,30,.9)':'rgba(255,255,255,.95)';ctx.lineWidth=3.5;ctx.lineJoin='round';
      chart.data.datasets.forEach(function(ds,di){if(!ds||ds.mostrarNumero===false)return;var tp=String(ds.type||chart.config.type||'bar').toLowerCase();if(tp==='line'&&ds.mostrarNumero!==true)return;
        var meta=chart.getDatasetMeta(di);if(!meta||meta.hidden)return;
        meta.data.forEach(function(el,i){var raw=ds.data?ds.data[i]:null,n=Number(raw);if(raw===null||raw===''||raw===undefined||isNaN(n)||n===0)return;
          var pos=typeof el.tooltipPosition==='function'?el.tooltipPosition():{x:el.x,y:el.y};var tx=typeof kpisTextoValorBarra_==='function'?kpisTextoValorBarra_(n,pct||ds.esPorcentaje===true):String(n);if(!tx)return;
          var bk=Math.round(pos.x/26),nv=ocup[bk]||0;ocup[bk]=nv+1;var y=Math.max(chart.chartArea.top+12,pos.y-7-nv*13);ctx.strokeText(tx,pos.x,y);ctx.fillText(tx,pos.x,y);});});
      ctx.restore();};}
  var plugin={id:'t24TemaGraficos',
    afterDraw:function(ch){if(actual()==='clasica'||!ch.$t24Minimo)return;var y=ch.scales&&ch.scales.y;if(!y)return;var py=y.getPixelForValue(ch.$t24Minimo),ar=ch.chartArea,ctx=ch.ctx;ctx.save();ctx.setLineDash([6,5]);ctx.strokeStyle=actual()==='oscura'?'rgba(255,173,156,.85)':'rgba(214,47,61,.8)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(ar.left,py);ctx.lineTo(ar.right,py);ctx.stroke();ctx.setLineDash([]);ctx.font='700 10px Inter,system-ui,sans-serif';ctx.fillStyle=actual()==='oscura'?'#ffad9c':'#b3412f';ctx.textAlign='right';ctx.textBaseline='bottom';ctx.fillText('Mínimo 99,50 %',ar.right-4,py-3);ctx.restore();},
    beforeUpdate:function(ch){try{if(actual()==='clasica'&&!ORIG.has(ch))return;tunear(ch);}catch(e){}},
    beforeDatasetDraw:function(ch,args){if(actual()==='clasica')return;var d=args.meta&&args.meta.type;if(d!=='bar'&&d!=='line')return;var ctx=ch.ctx;ctx.save();ctx.shadowColor=actual()==='oscura'?'rgba(110,231,224,.35)':'rgba(16,40,32,.22)';ctx.shadowBlur=actual()==='oscura'?16:10;ctx.shadowOffsetY=d==='bar'?6:4;},
    afterDatasetDraw:function(ch,args){if(actual()==='clasica')return;var d=args.meta&&args.meta.type;if(d!=='bar'&&d!=='line')return;ch.ctx.restore();}};
  function registrar(){etiquetas();if(window.Chart&&Chart.register&&!window.__t24TemaGraf){window.__t24TemaGraf=true;Chart.register(plugin);try{Object.values(Chart.instances||{}).forEach(function(c){c.update();});}catch(e){}}}
  registrar();var iv=setInterval(function(){registrar();if(window.__t24TemaGraf)clearInterval(iv);},700);
})();

