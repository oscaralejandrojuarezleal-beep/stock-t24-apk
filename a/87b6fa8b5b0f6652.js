
(function(){
  function E(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function aviso(t,ms){if(window.t24QrAviso_)t24QrAviso_(t,ms);else alert(t);}
  function depAct(){try{return String(obtenerDepositoActivo()||'').toUpperCase();}catch(e){return '';}}
  function fecha(v){var s=String(v||'').trim(),m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return new Date(+m[1],+m[2]-1,+m[3]);
    m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);if(m)return new Date(m[3].length===2?2000+ +m[3]:+m[3],+m[2]-1,+m[1]);return null;}
  function dd(d){return d?String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+String(d.getFullYear()).slice(-2):'';}
  function clave(d){return d?d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'):'';}
  function mas(d,n){var x=new Date(d.getTime());x.setDate(x.getDate()+n);return x;}
  function hoy(){var h=new Date();h.setHours(0,0,0,0);return h;}
  function dif(a,b){return Math.round((a.getTime()-b.getTime())/864e5);}
  function maestro(){try{return typeof busquedaStockLeerMaestroLocal_==='function'?busquedaStockLeerMaestroLocal_():JSON.parse(localStorage.getItem('baseDatosMaestro')||'{}');}catch(e){return {};}}
  // Mismo cálculo que Búsqueda de stock / Frescura: producción = vto − vida útil; bloqueo CD = producción + frescura CD; el waiver extiende.
  function evaluar(a){
    var cod=String(a.codigo||'').trim(),art=maestro()[cod]||{},vto=fecha(a.vencimientoClave||a.vencimiento),h=hoy();
    var r={codigo:cod,descripcion:String(art.descripcion||a.descripcion||'').replace(/\s*\[[^\]]*\]\s*$/,''),vto:vto,lote:a.lote||'',pallets:Number(a.cantPallets)||0};
    if(!vto){r.estado='SIN VENCIMIENTO';r.ok=false;return r;}
    r.diasVto=dif(vto,h);
    var vida=Number(art.vidaUtil)||0,dCD=Number(art.frescuraCD)||0,bloq=null;
    if(vida>0&&dCD>0)bloq=mas(mas(vto,-vida),dCD);
    var wIso=art.waivers&&art.waivers[clave(vto)],w=wIso?fecha(wIso):null;
    r.bloqueoCD=bloq;r.waiver=w;
    if(r.diasVto<0)r.estado='VENCIDO';
    else if(w&&h<=w)r.estado='WAIVER VIGENTE';
    else if(w&&h>w)r.estado='WAIVER VENCIDO';
    else if(bloq&&h>=bloq)r.estado='BLOQUEADO CD';
    else r.estado=vida>0?'APTO':'SIN DATOS DE FRESCURA';
    if(String(a.bloqueado||'').toUpperCase()==='SI')r.estado='BLOQUEADO EN LAYOUT';
    r.ok=r.estado==='APTO'||r.estado==='WAIVER VIGENTE';
    r.diasCD=bloq?dif(bloq,h):null;
    return r;
  }
  function tarjeta(r,p){
    var cls=r.ok?'ok':(r.estado==='SIN DATOS DE FRESCURA'?'info':'mal');
    var lineas=['<button type="button" class="x" title="Cerrar">✕</button>',
      '<b class="t">'+(r.ok?'✅ OK para despacho':'⛔ No sale a despacho')+' · '+E(r.estado)+'</b>',
      '<span><b>'+E(r.codigo)+'</b> · '+E(r.descripcion||'(sin descripción en el maestro)')+'</span>',
      '<span>Vence '+E(dd(r.vto)||'—')+(r.diasVto!=null?' · <b>'+(r.diasVto<0?'vencido hace '+(-r.diasVto)+' días':r.diasVto+' días')+'</b>':'')+(r.lote?' · lote '+E(r.lote):'')+'</span>'];
    if(r.bloqueoCD)lineas.push('<span>Bloqueo CD '+E(dd(r.bloqueoCD))+(r.diasCD!=null?' ('+(r.diasCD<0?'hace '+(-r.diasCD)+' días':'en '+r.diasCD+' días')+')':'')+(r.waiver?' · waiver hasta '+E(dd(r.waiver)):'')+'</span>');
    if(p)lineas.push('<span>Posición '+E(p.pos)+' · Nave '+E(p.nave)+' · '+E(p.pasillo)+(r.pallets?' · '+r.pallets+' pal':'')+'</span>');
    var c=document.createElement('div');c.className='t24qp-card '+cls;c.innerHTML=lineas.join('');
    c.querySelector('.x').onclick=function(){c.remove();};
    return c;
  }
  function articulos(p){
    var d=p.dep||depAct();
    if(typeof leerLayoutLocalDeposito!=='function')return Promise.resolve([]);
    return Promise.resolve(leerLayoutLocalDeposito(d)).then(function(L){
      L=L||{};var P=(L[p.nave]||L[String(p.nave)]||{})[p.pasillo]||{},lst=P[p.pos]||[];
      return (Array.isArray(lst)?lst:[]).filter(function(a){return a&&String(a.codigo||'').trim();});
    }).catch(function(){return [];});
  }
  function elegir(arts,lugar,cb){
    if(arts.length===1){cb(arts[0]);return;}
    var c=document.createElement('div');c.className='t24qp-card info';
    c.innerHTML='<b class="t">Esta posición tiene '+arts.length+' productos: elegí cuál</b><div class="t24qp-opc"></div>';
    arts.forEach(function(a){var b=document.createElement('button');b.type='button';var v=fecha(a.vencimientoClave||a.vencimiento);
      b.innerHTML='<b>'+E(a.codigo)+'</b> · '+E(String(a.descripcion||'').replace(/\s*\[[^\]]*\]\s*$/,''))+' · vence '+E(dd(v)||'—')+(a.cantPallets?' · '+E(a.cantPallets)+' pal':'');
      b.onclick=function(){c.remove();cb(a);};c.querySelector('.t24qp-opc').appendChild(b);});
    lugar(c);
  }
  function poner(el,v){if(!el)return;el.value=v;try{el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}catch(e){}}
  function escanearPara(cb){
    var i=document.createElement('input');i.type='file';i.accept='image/*';i.setAttribute('capture','environment');i.style.display='none';document.body.appendChild(i);
    i.onchange=function(){var f=i.files&&i.files[0];i.remove();if(!f)return;aviso('Leyendo el QR…',1500);
      (window.t24QrDecodificar_?t24QrDecodificar_(f):Promise.reject()).then(function(txt){var p=window.t24QrParsear_&&t24QrParsear_(txt);
        if(!p){aviso(txt?'Ese QR no es de un cartel de posición T24.':'No se pudo leer el QR. Probá más cerca y con luz.',4500);return;}
        var act=depAct();if(p.dep&&act&&act!=='TODOS'&&p.dep!==act){aviso('El cartel es de '+p.dep+' y estás en '+act+'.',5000);return;}
        cb(p);}).catch(function(){aviso('No se pudo leer el QR. Probá de nuevo.',4000);});};
    i.click();
  }
  function aplicar(p,lugar,llenar){
    articulos(p).then(function(arts){
      if(!arts.length){var c=document.createElement('div');c.className='t24qp-card info';c.innerHTML='<b class="t">Posición '+E(p.pos)+' · Nave '+E(p.nave)+' · '+E(p.pasillo)+'</b><span>Está libre en el layout de este equipo: no hay producto para cargar.</span>';lugar(c);return;}
      elegir(arts,lugar,function(a){var r=evaluar(a);llenar(r,p);lugar(tarjeta(r,p));});
    });
  }
  // --- Formulario de cargar posición (Frescura / Layout) ---
  function lugarPos(c){var z=document.getElementById('zonaBusquedaMaestroFrescura');if(!z)return;var v=z.parentNode.querySelector('.t24qp-card');if(v)v.remove();z.parentNode.insertBefore(c,z);}
  function llenarPos(r){poner(document.getElementById('txtCodigo'),r.codigo);if(r.vto)setTimeout(function(){poner(document.getElementById('txtVencimiento'),dd(r.vto));},350);}
  // --- Rotura operativa ---
  function lugarRot(c){var f=document.getElementById('frmRoturaOperativa')||document.getElementById('formRoturaOperativa');if(!f)return;var v=f.querySelector('.t24qp-card');if(v)v.remove();f.insertBefore(c,f.firstChild);}
  function llenarRot(r,p){poner(document.getElementById('rotOpCodigo'),r.codigo);if(r.vto)poner(document.getElementById('rotOpVencimiento'),dd(r.vto));var n=document.getElementById('rotOpNave');if(n&&!n.value)poner(n,String(p.nave));}
  function botones(){
    var cod=document.getElementById('txtCodigo');
    if(cod&&!document.getElementById('t24qpBtnPos')){var g=cod.closest('.input-group')||cod.parentNode;var b=document.createElement('button');b.type='button';b.id='t24qpBtnPos';b.className='t24qp-btn';b.title='Escanear el QR del cartel';b.textContent='📷 QR';
      b.onclick=function(){escanearPara(function(p){aplicar(p,lugarPos,llenarPos);});};g.appendChild(b);}
    var rc=document.getElementById('rotOpCodigo');
    if(rc&&!document.getElementById('t24qpBtnRot')){var lb=rc.parentNode.querySelector('label');var b2=document.createElement('button');b2.type='button';b2.id='t24qpBtnRot';b2.className='t24qp-btn t24qp-btn-sm';b2.textContent='📷 QR';b2.title='Escanear el QR del cartel';
      b2.onclick=function(){escanearPara(function(p){aplicar(p,lugarRot,llenarRot);});};(lb||rc.parentNode).appendChild(b2);}
  }
  // --- Ícono en la barra de arriba (solo celular): escanear y ver el estado, sin formulario ---
  function ventana(){
    var f=document.getElementById('t24qpVentana');if(f)f.remove();
    f=document.createElement('div');f.id='t24qpVentana';f.className='t24qp-fondo';
    f.innerHTML='<div class="t24qp-caja" role="dialog" aria-modal="true"><h3>📷 Estado del producto</h3><div class="cuerpo"></div><div class="pie"><button type="button" class="otra" style="background:#0f766e;color:#fff">Escanear otro</button><button type="button" class="cerrar" style="background:rgba(127,127,127,.2);color:inherit">Cerrar</button></div></div>';
    document.body.appendChild(f);
    f.addEventListener('click',function(e){if(e.target===f)f.remove();});
    f.querySelector('.cerrar').onclick=function(){f.remove();};
    f.querySelector('.otra').onclick=function(){f.remove();escanearVer();};
    return f.querySelector('.cuerpo');
  }
  function escanearVer(){escanearPara(function(p){var cuerpo=ventana();aplicar(p,function(c){var x=c.querySelector('.x');if(x)x.remove();cuerpo.appendChild(c);},function(){});});}
  window.t24QrVerEstado_=escanearVer;
  function botonBarra(){
    if(document.getElementById('t24qpBtnBarra'))return;
    var ref=document.getElementById('btnRecargarAppCompleta');if(!ref)return;
    var b=document.createElement('button');b.type='button';b.id='t24qpBtnBarra';b.className='btn btn-outline-light btn-sm btn-icon-sm';b.title='Escanear un cartel y ver el estado del producto';b.setAttribute('aria-label','Escanear QR y ver estado del producto');
    b.innerHTML='<i class="fas fa-qrcode"></i>';b.onclick=escanearVer;ref.parentNode.insertBefore(b,ref);
  }
  setInterval(function(){botones();botonBarra();},1500);
  // --- QR leído con la cámara común: abre Rotura operativa con el producto ---
  window.t24QrAbrirRotura_=function(p){
    var act=depAct();
    var seguir=function(){
      try{cambiarSeccion('roturas');}catch(e){}
      setTimeout(function(){try{mostrarFormularioRotura('OPERATIVA');}catch(e){}aplicar(p,lugarRot,llenarRot);},600);
    };
    if(p.dep&&act&&act!=='TODOS'&&p.dep!==act){
      if(typeof cambiarDepositoAdmin==='function'&&window.usuarioActivo&&usuarioActivo.puedeCambiarDeposito){cambiarDepositoAdmin(p.dep);setTimeout(seguir,1500);}
      else aviso('El cartel es de '+p.dep+' y estás en '+act+'.',5000);
    }else seguir();
  };
})();

