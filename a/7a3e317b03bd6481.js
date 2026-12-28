
// ---------------------------------------------------------------- Layout: copiar y pegar estibas (28/12/2026)
// Celular: dejar apretada una posición. Computadora: botón Copiar o clic derecho. Después se tocan una o más y se pega.
// Pegar SUMA stock: cada línea pegada es un alta nueva por el mismo camino que «Agregar» (mismos controles de vencimiento,
// funciona sin conexión). Al pegar, cancelar o cambiar de depósito el portapapeles se vacía.
(function(){
  var C=null,DES=null,RUTA={n:'',p:''},ultimo=0;
  function dep(){return typeof depositoFrescuraActivo==='function'?depositoFrescuraActivo():'';}
  function esc(v){return String(v==null?'':v).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function num(v){return Number(String(v==null?'':v).replace(',','.'))||0;}
  function arts(k){return t24RotuloArts_(k[0],k[1],k[2]);}
  function pal(l){return l.reduce(function(s,a){return s+t24PalletsFisicos_(a);},0);}
  function cant(a){return num(a.cantPallets)+(num(a.cantPallets)===1?' pallet':' pallets')+(num(a.bultos)?' + '+num(a.bultos)+' sueltos':'');}
  function vto(a){var v=t24RotuloVtoIso_(a.vencimientoClave||a.vencimiento),m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v);return v?' · vence '+(m?m[3]+'/'+m[2]+'/'+m[1].slice(2):v):' · sin vencimiento';}
  function aviso(t){if(typeof window.t24Toast==='function')window.t24Toast(t);else alert(t);}
  function dialogo(html){var d=document.getElementById('t24cpDlg');if(d)d.remove();d=document.createElement('dialog');d.id='t24cpDlg';d.innerHTML='<div>'+html+'</div>';document.body.appendChild(d);d.addEventListener('close',function(){d.remove();});d.showModal();return d;}
  function quitarBarra(){var b=document.getElementById('t24cpBarra');if(b)b.remove();}
  window.t24CpMarcar_=function(n,p){if(n!==undefined)RUTA={n:String(n),p:String(p)};
    if(C&&(C.dep!==dep()||Date.now()-C.t>600000))C=null;
    var cont=document.getElementById('contenedor-frescura');if(cont)cont.classList.toggle('t24cp-on',!!C);
    Array.prototype.forEach.call(document.querySelectorAll('#contenedor-frescura [data-layout-posicion]'),function(e){var k=JSON.stringify([RUTA.n,RUTA.p,e.dataset.layoutPosicion]);e.classList.toggle('t24cp-sel',!!C&&!!C.sel[k]);e.classList.toggle('t24cp-ori',!!C&&C.k===k);});
    if(!C){if(!DES)quitarBarra();return;}
    var b=document.getElementById('t24cpBarra');
    if(!b||DES){if(DES)DES();quitarBarra();b=document.createElement('div');b.id='t24cpBarra';b.innerHTML='<p aria-live="polite"><b></b><span></span></p><button type="button" class="btn btn-outline-secondary" data-no>Cancelar</button><button type="button" class="btn btn-primary" data-si>Pegar</button>';document.body.appendChild(b);b.querySelector('[data-no]').onclick=soltar;b.querySelector('[data-si]').onclick=confirmar;}
    var c=Object.keys(C.sel).length;b.querySelector('b').textContent=c?c+(c===1?' elegida':' elegidas'):'Tocá dónde pegar';
    b.querySelector('span').textContent=C.l.length>1?C.l.length+' líneas de '+C.pos:C.l[0].codigo+' · '+cant(C.l[0]);b.querySelector('[data-si]').disabled=!c;};
  function soltar(){C=null;t24CpMarcar_();}
  function menu(pos){var k=[RUTA.n,RUTA.p,pos],l=arts(k);if(!l.length)return aviso('Está vacía: no hay nada para copiar');
    var d=dialogo('<h5>Posición '+esc(pos)+'</h5>'+l.map(function(a,i){return '<div class="t24cp-l"><div><b>'+esc(a.descripcion)+'</b><small>'+esc(a.codigo+vto(a))+(a.lote?' · lote '+esc(a.lote):'')+' · '+cant(a)+'</small></div>'+(l.length>1?'<button type="button" class="btn btn-outline-primary btn-sm" data-i="'+i+'">Copiar</button>':'')+'</div>';}).join('')+
      '<div class="t24cp-b"><button type="button" class="btn btn-primary" data-t>'+(l.length>1?'Copiar las '+l.length+' líneas':'Copiar')+'</button><button type="button" class="btn btn-outline-secondary" data-x>Cancelar</button></div>');
    function copiar(x){d.close();ultimo=0;C={dep:dep(),k:JSON.stringify(k),pos:pos,l:x.map(function(a){return Object.assign({},a);}),sel:{},t:Date.now()};t24CpMarcar_();}
    d.querySelector('[data-x]').onclick=function(){d.close();};d.querySelector('[data-t]').onclick=function(){copiar(l);};
    Array.prototype.forEach.call(d.querySelectorAll('[data-i]'),function(b){b.onclick=function(){copiar([l[+b.dataset.i]]);};});}
  function elegir(pos){var k=JSON.stringify([RUTA.n,RUTA.p,pos]);if(k===C.k)return aviso('Es la que copiaste: elegí otra');C.t=Date.now();if(C.sel[k])delete C.sel[k];else C.sel[k]=1;t24CpMarcar_();}
  function confirmar(){var c=C;if(!c)return;var P=Object.keys(c.sel).map(function(x){return JSON.parse(x);});if(!P.length)return;var una=c.l.length===1,a0=c.l[0],eran=P.map(function(k){return arts(k).length;});
    var d=dialogo('<h5>Pegar estiba</h5><b>'+(una?esc(a0.descripcion):c.l.length+' líneas de '+esc(c.pos))+'</b>'+(una?'<small class="d-block text-muted">'+esc(a0.codigo+vto(a0))+(a0.lote?' · lote '+esc(a0.lote):'')+'</small><div class="row g-2 my-1"><label class="col-6 small fw-bold">Pallets en cada una<input class="form-control" data-p inputmode="decimal" value="'+num(a0.cantPallets)+'"></label><label class="col-6 small fw-bold">Sueltos en cada una<input class="form-control" data-s inputmode="numeric" value="'+num(a0.bultos)+'"></label></div>':'')+
      '<div class="mt-2">'+P.map(function(k,i){var l=arts(k),q={};l.forEach(function(a){q[a.codigo]=1;});q=Object.keys(q);return '<div class="t24cp-l"><div><b>Nave '+esc(k[0])+' · '+esc(k[2])+'</b><small>'+(l.length?'Ya tiene '+pal(l)+(pal(l)===1?' pallet':' pallets')+' de '+(q.length===1?esc(q[0]):q.length+' códigos'):'Libre')+'</small></div>'+(l.length?'<label><input type="checkbox" data-o="'+i+'">Agregar igual</label>':'')+'</div>';}).join('')+'</div>'+
      '<p class="fw-bold mt-2 mb-0" data-r></p><small class="text-muted">Suma stock nuevo. No lo saca de '+esc(c.pos)+'.</small><div class="t24cp-b"><button type="button" class="btn btn-primary" data-t>Pegar</button><button type="button" class="btn btn-outline-secondary" data-x>Volver</button></div>');
    var si=d.querySelector('[data-t]'),ip=d.querySelector('[data-p]'),is=d.querySelector('[data-s]');
    function van(){return P.filter(function(k,i){var o=d.querySelector('[data-o="'+i+'"]');return !o||o.checked;});}
    function lin(){if(!una)return c.l;var p=resolverCampoCalculadoraFrescura_(ip.value,true),s=resolverCampoCalculadoraFrescura_(is.value,true);if(!p.ok||!s.ok)return null;return [Object.assign({},a0,{cantPallets:p.vacio?0:p.valor,bultos:s.vacio?0:s.valor})];}
    function hay(l){return !!l&&l.every(function(a){return num(a.cantPallets)>0||num(a.bultos)>0||(!una&&num(a.totalBultos)>0);});}
    function pinta(){var v=van(),l=lin(),r=d.querySelector('[data-r]');si.disabled=!v.length||!hay(l);si.textContent=v.length?'Pegar en '+v.length:'Pegar';
      r.textContent=!l?'Revisá la cantidad':(Math.round(l.reduce(function(s,a){return s+num(a.cantPallets);},0)*v.length*100)/100)+' pallets'+(l.some(function(a){return num(a.bultos);})?' + '+l.reduce(function(s,a){return s+num(a.bultos);},0)*v.length+' sueltos':'')+' en '+v.length+(v.length===1?' posición':' posiciones');}
    d.addEventListener('input',pinta);d.addEventListener('change',pinta);pinta();d.querySelector('[data-x]').onclick=function(){d.close();};
    si.onclick=async function(){var v=van(),l=lin();if(C!==c||c.dep!==dep()||!v.length||!hay(l))return;
      var oc=P.filter(function(k,i){return !eran[i]&&arts(k).length;});if(oc.length){d.close();aviso(oc.map(function(k){return k[2];}).join(', ')+': la ocuparon recién');return confirmar();}
      si.disabled=true;d.close();
      var base=typeof leerBaseMaestroLocalFrescura_==='function'?leerBaseMaestroLocalFrescura_():{},L=[];
      // mismo control de vencimiento que la carga a mano, una vez por producto (no por posición)
      for(var i=0;i<l.length;i++){var a=l[i],iso=t24RotuloVtoIso_(a.vencimientoClave||a.vencimiento),f=await validarFechaCargaFrescura_(String(a.codigo),iso,true,{});if(!f||f.ok!==true)return;
        var m=base[String(a.codigo)]||{};L.push({codigo:String(a.codigo),descripcion:a.descripcion||'',vencimiento:iso,tieneLote:!!a.lote,lote:a.lote||'',cantPorPallet:num(a.cantPorPallet)||num(m.cantPorPallet)||num(m.bultosPorPallet),cantPallets:num(a.cantPallets),bultos:num(a.bultos),categoria:a.categoria||m.categoria||'',rotulo:String(a.rotulo||'').trim().toUpperCase()==='SI'?'SI':'',bloqueado:f.forzarBloqueado===true||a.bloqueado==='SI'?'SI':'',permitirVencimientoLibre:true,aceptaFechaCritica:f.aceptaFechaCritica===true,_f:f.forzarBloqueado===true});}
      if(C!==c)return;C=null;var H=[],falla='';
      for(var j=0;j<v.length&&!falla;j++)for(var n=0;n<L.length;n++){var x=Object.assign({deposito:c.dep,nave:v[j][0],pasillo:v[j][1],posicion:v[j][2],filaFrescura:'',idLocalLayout:crearIdLocalLayoutCliente_(),idLineaLayout:crearIdLineaLayoutCliente_(),modoLayout:'ALTA'},L[n]);if(x._f)x.bloqueoPorFecha=true;delete x._f;
        try{await window.guardarPendienteLocal('GUARDAR_POSICION',x);layoutAplicarGuardadoLocalRapido_(x);H.push(x);}catch(e){falla=e&&e.message||String(e);break;}}
      repintar();if(H.length)sincronizar();if(falla)alert('❌ No se pudo pegar todo: '+falla);if(H.length)deshacer(H,v);};}
  function repintar(){var y=window.scrollY;if(RUTA.n&&tarjetaVisible())try{mostrarPosiciones(RUTA.n,RUTA.p);}catch(e){}else t24CpMarcar_();window.scrollTo(0,y);}
  function tarjetaVisible(){return !!document.querySelector('#contenedor-frescura [data-layout-posicion]');}
  function sincronizar(){if(typeof actualizarContadorPendientes==='function')Promise.resolve(actualizarContadorPendientes()).catch(function(){});if(typeof estaOperativoOnline==='function'&&estaOperativoOnline()&&typeof programarSincronizacionAutomaticaOffline_==='function')programarSincronizacionAutomaticaOffline_(150);}
  function deshacer(H,v){quitarBarra();var b=document.createElement('div');b.id='t24cpBarra';var U=v.filter(function(k){return H.some(function(x){return x.nave===k[0]&&x.pasillo===k[1]&&x.posicion===k[2];});});
    b.innerHTML='<p role="status"><b>Pegado en '+U.length+(U.length===1?' posición':' posiciones')+'</b><span>'+esc(U.map(function(k){return k[2];}).join(', '))+'</span></p><button type="button" class="btn btn-outline-primary">Deshacer</button>';document.body.appendChild(b);
    var t=setTimeout(function(){if(DES)DES();},12000);DES=function(){clearTimeout(t);DES=null;b.remove();};
    b.querySelector('button').onclick=async function(){DES();if(dep()!==H[0].deposito)return aviso('Volvé al depósito donde pegaste para deshacerlo');
      for(var i=0;i<H.length;i++){var x=H[i],q={deposito:x.deposito,nave:x.nave,pasillo:x.pasillo,posicion:x.posicion,codigo:x.codigo,filaFrescura:'',idLocalLayout:x.idLocalLayout,idLineaLayout:x.idLineaLayout,vencimiento:x.vencimiento};
        try{await window.guardarPendienteLocal('ELIMINAR_POSICION',q);}catch(e){alert('No se pudo deshacer todo: '+(e&&e.message||e));break;}
        var g=((dbLayout[x.nave]||{})[x.pasillo]||{});if(Array.isArray(g[x.posicion]))g[x.posicion]=g[x.posicion].filter(function(z){return !esMismoItemLayoutCliente_(z,q);});}
      if(typeof guardarLayoutLocalDeposito==='function')Promise.resolve(guardarLayoutLocalDeposito(dbLayout,H[0].deposito)).catch(function(){});
      repintar();sincronizar();};}
  // Dejar apretado, clic derecho, botón y toques
  var tm=0,x0=0,y0=0;function no(){clearTimeout(tm);tm=0;}
  function car(e){return e.target&&e.target.closest&&e.target.closest('#contenedor-frescura [data-layout-posicion]');}
  function abrir(c){no();if(C||Date.now()-ultimo<900||document.querySelector('#t24cpDlg,.modal.show'))return;ultimo=Date.now();try{if(navigator.vibrate)navigator.vibrate(18);}catch(e){}menu(c.dataset.layoutPosicion);}
  document.addEventListener('pointerdown',function(e){no();var c=car(e);if(!c||e.pointerType==='mouse'||e.target.closest('input,label'))return;x0=e.clientX;y0=e.clientY;tm=setTimeout(function(){abrir(c);},480);},true);
  document.addEventListener('pointermove',function(e){if(tm&&Math.abs(e.clientX-x0)+Math.abs(e.clientY-y0)>12)no();},true);
  ['pointerup','pointercancel','scroll'].forEach(function(v){document.addEventListener(v,no,{capture:true,passive:true});});
  document.addEventListener('contextmenu',function(e){var c=car(e);if(!c||e.target.closest('input,label'))return;e.preventDefault();if(!C)abrir(c);},true);
  document.addEventListener('click',function(e){var c=car(e);if(!c)return;var b=e.target.closest('.t24cp-btn');if(!C&&b){e.preventDefault();e.stopPropagation();ultimo=0;return abrir(c);}
    if(Date.now()-ultimo<900){e.preventDefault();e.stopPropagation();return;}if(!C)return;e.preventDefault();e.stopPropagation();elegir(c.dataset.layoutPosicion);},true);
  // si sale del layout, no queda nada copiado
  setInterval(function(){if(!C)return;var s=document.getElementById('contenedor-frescura');if(C.dep!==dep()||!s||!s.offsetParent)soltar();},1500);
})();

