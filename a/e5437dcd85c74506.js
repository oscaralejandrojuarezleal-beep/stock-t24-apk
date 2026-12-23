
(function(){
  // ---------- QR de posiciones ----------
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
  window.t24QrDecodificar_=decodificar;window.t24QrParsear_=parsear;window.t24QrAviso_=aviso;
  function botonFrescura(){
    var sec=document.getElementById('sec-frescura');if(!sec)return;
    var b=document.getElementById('t24qrBtnFrescura');
    if(sec.classList.contains('activa')){if(!b){b=document.createElement('button');b.type='button';b.id='t24qrBtnFrescura';b.className='t24qr-boton t24qr-flotante';b.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M3 7V4h3M21 7V4h-3M3 17v3h3M21 17v3h-3M7 12h10"/></svg>Escanear QR';b.setAttribute('aria-label','Escanear el QR del cartel de la posición');b.onclick=escanear;document.body.appendChild(b);}b.style.display='';}
    else if(b)b.style.display='none';
  }
  // 22/12/2026: el botón suelto "Escanear QR" se sacó; el escáner está dentro de los formularios (ver qr-producto).
  (function(){var b=document.getElementById('t24qrBtnFrescura');if(b)b.remove();})();
  // Abrir desde un link con ?t24pos=… (el QR leído con la cámara común abre la web y va a la posición)
  try{var q=new URLSearchParams(location.search).get('t24pos');if(q)sessionStorage.setItem('T24_QR_PENDIENTE','T24POS|'+q);}catch(e){}
  var iv2=setInterval(function(){try{var pend=sessionStorage.getItem('T24_QR_PENDIENTE');if(!pend){clearInterval(iv2);return;}var shell=document.getElementById('appShell');if(window.usuarioActivo&&shell&&shell.classList.contains('activa')){sessionStorage.removeItem('T24_QR_PENDIENTE');clearInterval(iv2);var p=parsear(pend);if(p)setTimeout(function(){if(window.t24QrAbrirRotura_)t24QrAbrirRotura_(p);else irA(p);},1500);}}catch(e){clearInterval(iv2);}},1000);

  // ---------- Carteles QR para imprimir (desde Layout) ----------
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
    var h=Array.prototype.find.call(sec.querySelectorAll('h4,h5'),function(x){return !x.closest('.t24pl,.t24ctx,.t24r-caja');});if(!h)return;
    var b=document.createElement('button');b.type='button';b.id='t24qrBtnLayout';b.className='t24qr-boton';b.style.margin='8px 0 4px';b.textContent='🖨️ Carteles QR de un pasillo';b.onclick=carteles;
    h.parentNode.insertBefore(b,h.nextSibling);
  }
  setInterval(botonLayout,1500);
})();

