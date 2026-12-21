
(function(){
  function moderna(){return document.documentElement.getAttribute('data-t24-estilo')==='moderna';}
  function clara(){return document.documentElement.getAttribute('data-t24-vista')==='clara';}

  
  var ORIG=new WeakMap();
  function paleta(){return clara()?['#08705c','#2563eb','#d99a00','#7c3aed','#e2552d','#4d9a1f']:['#31d7b1','#4da3ff','#f5c542','#c084fc','#ff8a5c','#9fe870'];}
  function esAnio(l){return /^\s*20\d\d\s*$/.test(String(l||''));}
  function aplicar(ch){
    try{
      if(!ch||!ch.canvas||!ch.canvas.closest||!ch.canvas.closest('.seccion'))return;
      var ds=ch.data&&ch.data.datasets||[];if(!ds.length)return;
      if(!moderna()){var o=ORIG.get(ch);if(o){ds.forEach(function(d,i){if(o[i]){d.backgroundColor=o[i].bg;d.borderColor=o[i].bc;d.mostrarNumero=o[i].mn;d.borderWidth=o[i].bw;}});ORIG.delete(ch);}return;}
      if(!ORIG.get(ch))ORIG.set(ch,ds.map(function(d){return {bg:d.backgroundColor,bc:d.borderColor,mn:d.mostrarNumero,bw:d.borderWidth};}));
      var P=paleta(),anios=ds.filter(function(d){return esAnio(d.label);}).map(function(d){return Number(d.label);}),act=anios.length?Math.max.apply(null,anios):null,k=0,tipo=ch.config.type;
      ds.forEach(function(d){
        var lab=String(d.label||''),linea=(d.type||tipo)==='line';
        if(/l[ií]mite|objetivo/i.test(lab)){d.borderColor='#ff6b6b';d.backgroundColor='rgba(255,107,107,.12)';d.mostrarNumero=false;return;}
        if(esAnio(lab)&&act!==null&&Number(lab)!==act){var g=clara()?'rgba(71,85,105,':'rgba(160,190,182,';d.backgroundColor=linea?g+'.10)':g+'.38)';d.borderColor=g+'.85)';d.mostrarNumero=false;d.borderWidth=linea?2:1;return;}
        var c=P[k++%P.length];d.backgroundColor=linea?c+'2e':c;d.borderColor=c;d.borderWidth=linea?3:0;
        if(d.mostrarNumero===undefined||d.mostrarNumero===true){var n=(d.data||[]).length*ds.filter(function(x){return (x.type||tipo)!=='line';}).length;d.mostrarNumero=n<=26||(esAnio(lab)&&Number(lab)===act);}
      });
    }catch(e){}
  }
  var plugin={id:'t24ModernaColores',beforeUpdate:function(ch){aplicar(ch);}};
  function registrar(){if(window.Chart&&Chart.register&&!registrar.ok){try{Chart.register(plugin);registrar.ok=true;}catch(e){}}return registrar.ok;}
  if(!registrar()){var iv=setInterval(function(){if(registrar())clearInterval(iv);},700);setTimeout(function(){clearInterval(iv);},60000);}
  function repintar(){try{if(window.Chart&&Chart.instances)Object.keys(Chart.instances).forEach(function(k){try{Chart.instances[k].update('none');}catch(e){}});}catch(e){}}
  try{new MutationObserver(function(){setTimeout(repintar,60);}).observe(document.documentElement,{attributes:true,attributeFilter:['data-t24-estilo','data-t24-vista']});}catch(e){}

  
  function recortar(){
    document.querySelectorAll('.t24ctx .cx-pag').forEach(function(p){
      if(p.__t24c===p.innerHTML.length)return;
      var filas=p.querySelectorAll(':scope > .cx-fila');
      if(filas.length>12&&!p.querySelector('.cx-mas')){for(var i=12;i<filas.length;i++)filas[i].style.display='none';var b=document.createElement('button');b.type='button';b.className='cx-mas';b.textContent='VER TODOS ('+filas.length+')';b.onclick=function(){filas.forEach(function(x){x.style.display='';});b.remove();};p.appendChild(b);}
      p.__t24c=p.innerHTML.length;
    });
  }
  try{new MutationObserver(function(ms){for(var k=0;k<ms.length;k++){var t=ms[k].target;if(t&&t.closest&&t.closest('.t24ctx')){clearTimeout(recortar.t);recortar.t=setTimeout(recortar,80);return;}}}).observe(document.body||document.documentElement,{childList:true,subtree:true});}catch(e){}

  
  function anioLista(){
    var inp=document.getElementById('kpisAnio');if(!inp||inp.__t24sel)return;
    var sel=document.createElement('select');sel.className='form-select form-select-sm t24-anio-lista';sel.setAttribute('aria-label','Año KPI');
    var hoy=new Date().getFullYear();for(var y=hoy+1;y>=2023;y--){var o=document.createElement('option');o.value=String(y);o.textContent=String(y);sel.appendChild(o);}
    function sync(){sel.value=String(inp.value||hoy);}sync();
    sel.onchange=function(){inp.value=sel.value;['input','change'].forEach(function(t){inp.dispatchEvent(new Event(t,{bubbles:true}));});};
    inp.addEventListener('change',sync);inp.addEventListener('input',sync);
    inp.parentNode.insertBefore(sel,inp.nextSibling);inp.__t24sel=sel;
    var st=document.getElementById('t24AnioCss');if(!st){st=document.createElement('style');st.id='t24AnioCss';st.textContent='.t24-anio-lista{display:none}html[data-t24-estilo="moderna"] .t24-anio-lista{display:block}html[data-t24-estilo="moderna"] #kpisAnio{display:none!important}';document.head.appendChild(st);}
  }
  setInterval(anioLista,2000);

  
  var WEB='https://oscaralejandrojuarezleal-beep.github.io/stock-t24-apk/';
  function aviso(t,ms){var a=document.createElement('div');a.className='t24qr-aviso';a.textContent=t;document.body.appendChild(a);setTimeout(function(){a.remove();},ms||3500);}
  function parsear(txt){
    txt=String(txt||'');var m=txt.match(/t24pos=([^&#\s]+)/i);if(m)txt='T24POS|'+decodeURIComponent(m[1]);
    m=txt.match(/T24POS[|:]([^|]+)\|([^|]+)\|([^|]+)\|([^|&#\s]+)/i);if(!m)return null;
    return {dep:m[1].trim().toUpperCase(),nave:m[2].trim(),pasillo:m[3].trim(),pos:m[4].trim()};
  }
  function irA(p){
    var act='';try{act=String(obtenerDepositoActivo()||'').toUpperCase();}catch(e){}
    var seguir=function(){
      try{if(typeof cambiarSeccion==='function')cambiarSeccion('frescura');}catch(e){}
      setTimeout(function(){
        try{irAPosicionLayout_(p.nave,p.pasillo,p.pos);}catch(e){aviso('No se pudo abrir la posición '+p.pos+'.');return;}
        setTimeout(function(){var d=null;document.querySelectorAll('[data-layout-posicion]').forEach(function(t){if(String(t.dataset.layoutPosicion)===p.pos)d=t;});if(d){aviso('Posición '+p.pos+' · Nave '+p.nave+' · '+p.pasillo+' · lista para cargar');var ag=Array.prototype.filter.call(d.querySelectorAll('button,a,.btn'),function(b){return /agregar/i.test(b.textContent||'');})[0];setTimeout(function(){try{if(ag)ag.click();}catch(e){}},900);}else aviso('La posición '+p.pos+' no está en el layout de '+(act||p.dep)+'.',5000);},700);
      },400);
    };
    if(p.dep&&act&&p.dep!==act&&act!=='TODOS'){
      if(typeof cambiarDepositoAdmin==='function'&&window.usuarioActivo&&usuarioActivo.puedeCambiarDeposito){cambiarDepositoAdmin(p.dep);setTimeout(seguir,1500);}
      else{aviso('El cartel es de '+p.dep+' y estás en '+act+'.',5000);}
    }else seguir();
  }
  function decodificar(file){
    return createImageBitmap(file).then(function(bmp){
      if('BarcodeDetector' in window){return new BarcodeDetector({formats:['qr_code']}).detect(bmp).then(function(r){if(r&&r[0])return r[0].rawValue;return conJsQR(bmp);}).catch(function(){return conJsQR(bmp);});}
      return conJsQR(bmp);
    });
  }
  function cargarJsQR(){if(window.jsQR)return Promise.resolve();return new Promise(function(ok,mal){var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';s.onload=ok;s.onerror=mal;document.head.appendChild(s);});}
  function conJsQR(bmp){return cargarJsQR().then(function(){var max=1400,k=Math.min(1,max/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);var x=c.getContext('2d');x.drawImage(bmp,0,0,c.width,c.height);var d=x.getImageData(0,0,c.width,c.height),r=window.jsQR(d.data,c.width,c.height);return r?r.data:null;});}
  var entrada=null;
  function escanear(){
    if(!entrada){entrada=document.createElement('input');entrada.type='file';entrada.accept='image/*';entrada.setAttribute('capture','environment');entrada.style.display='none';document.body.appendChild(entrada);
      entrada.onchange=function(){var f=entrada.files&&entrada.files[0];entrada.value='';if(!f)return;aviso('Leyendo el QR…',1800);
        decodificar(f).then(function(txt){var p=parsear(txt);if(!p){aviso(txt?'Ese QR no es de una posición T24.':'No se pudo leer el QR. Probá más cerca y con luz.',4500);return;}irA(p);}).catch(function(){aviso('No se pudo leer el QR. Probá de nuevo.',4000);});};}
    entrada.click();
  }
  window.t24EscanearQR=escanear;
  function botonFrescura(){
    var sec=document.getElementById('sec-frescura');if(!sec)return;
    var b=document.getElementById('t24qrBtnFrescura');
    if(sec.classList.contains('activa')){if(!b){b=document.createElement('button');b.type='button';b.id='t24qrBtnFrescura';b.className='t24qr-boton t24qr-flotante';b.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M3 7V4h3M21 7V4h-3M3 17v3h3M21 17v3h-3M7 12h10"/></svg>Escanear QR';b.setAttribute('aria-label','Escanear el QR del cartel de la posición');b.onclick=escanear;document.body.appendChild(b);}b.style.display='';}
    else if(b)b.style.display='none';
  }
  setInterval(botonFrescura,800);
  
  try{var q=new URLSearchParams(location.search).get('t24pos');if(q)sessionStorage.setItem('T24_QR_PENDIENTE','T24POS|'+q);}catch(e){}
  var iv2=setInterval(function(){try{var pend=sessionStorage.getItem('T24_QR_PENDIENTE');if(!pend){clearInterval(iv2);return;}var shell=document.getElementById('appShell');if(window.usuarioActivo&&shell&&shell.classList.contains('activa')){sessionStorage.removeItem('T24_QR_PENDIENTE');clearInterval(iv2);var p=parsear(pend);if(p)setTimeout(function(){irA(p);},1500);}}catch(e){clearInterval(iv2);}},1000);

  
  function cargarQrLib(){if(window.qrcode)return Promise.resolve();return new Promise(function(ok,mal){var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js';s.onload=ok;s.onerror=mal;document.head.appendChild(s);});}
  function carteles(){
    var dep='';try{dep=String(obtenerDepositoActivo()||'CAMPANA').toUpperCase();}catch(e){dep='CAMPANA';}
    if(dep==='TODOS'){aviso('Elegí un depósito (Campana o Escobar 2) para los carteles.',4000);return;}
    var L=typeof dbLayout!=='undefined'?dbLayout:{};var naves=Object.keys(L||{}).filter(function(n){return n!=='_orden'&&L[n]&&typeof L[n]==='object';});
    if(!naves.length){aviso('No hay layout cargado en este equipo. Abrí Frescura una vez y volvé a intentar.',5000);return;}
    var cap=document.createElement('div');cap.id='t24qrCarteles';
    cap.innerHTML='<div class="qc-barra"><b style="font-size:18px">Carteles QR · '+dep+'</b><label>Nave <select id="qcNave" class="form-select form-select-sm" style="display:inline-block;width:auto"></select></label><label>Pasillo <select id="qcPas" class="form-select form-select-sm" style="display:inline-block;width:auto"></select></label><button type="button" class="btn btn-success btn-sm" id="qcImp">Imprimir</button><button type="button" class="btn btn-outline-secondary btn-sm" id="qcCerrar">Cerrar</button><span style="font-size:12px;color:#555">El QR abre la posición en la app; con la cámara común abre la web.</span></div><div class="qc-grilla" id="qcGrilla"></div>';
    document.body.appendChild(cap);
    var sN=cap.querySelector('#qcNave'),sP=cap.querySelector('#qcPas'),gr=cap.querySelector('#qcGrilla');
    naves.forEach(function(n){var o=document.createElement('option');o.value=n;o.textContent=n;sN.appendChild(o);});
    function pasillos(){sP.innerHTML='';Object.keys(L[sN.value]||{}).filter(function(p){return p!=='_orden';}).forEach(function(p){var o=document.createElement('option');o.value=p;o.textContent=p;sP.appendChild(o);});dibujar();}
    function dibujar(){gr.innerHTML='Armando…';cargarQrLib().then(function(){var P=L[sN.value]&&L[sN.value][sP.value]||{};var pos=Object.keys(P).filter(function(x){return x!=='_orden';});
      if(Array.isArray(P._orden))pos=P._orden.filter(function(x){return pos.indexOf(x)>=0;}).concat(pos.filter(function(x){return P._orden.indexOf(x)<0;}));
      gr.innerHTML='';pos.forEach(function(po){var val=dep+'|'+sN.value+'|'+sP.value+'|'+po,url=WEB+'?t24pos='+encodeURIComponent(val);var q=window.qrcode(0,'M');q.addData(url);q.make();
        var d=document.createElement('div');d.className='qc-cartel';d.innerHTML=q.createSvgTag({cellSize:5,margin:2,scalable:true}).replace('<svg ','<svg style="width:100%;max-width:200px;height:auto" ')+'<b></b><small></small>';d.querySelector('b').textContent=po;d.querySelector('small').textContent=dep+' · Nave '+sN.value+' · Pasillo '+sP.value;gr.appendChild(d);});
      if(!pos.length)gr.textContent='Este pasillo no tiene posiciones.';}).catch(function(){gr.textContent='No se pudo cargar el generador de QR (sin internet).';});}
    sN.onchange=pasillos;sP.onchange=dibujar;cap.querySelector('#qcImp').onclick=function(){window.print();};cap.querySelector('#qcCerrar').onclick=function(){cap.remove();};
    pasillos();
  }
  window.t24CartelesQR=carteles;
  function botonLayout(){
    var sec=document.getElementById('sec-layout-admin');if(!sec||!sec.classList.contains('activa')||document.getElementById('t24qrBtnLayout'))return;
    var h=sec.querySelector('h4,h5');if(!h)return;
    var b=document.createElement('button');b.type='button';b.id='t24qrBtnLayout';b.className='t24qr-boton';b.style.margin='8px 0 4px';b.textContent='🖨️ Carteles QR de un pasillo';b.onclick=carteles;
    h.parentNode.insertBefore(b,h.nextSibling);
  }
  setInterval(botonLayout,1500);
})();

