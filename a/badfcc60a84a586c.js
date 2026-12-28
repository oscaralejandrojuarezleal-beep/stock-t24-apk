
(function(){
  var E=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
  var N=function(v){var n=Number(String(v==null?'':v).replace(',','.'));return isFinite(n)&&n>0?n:0;};
  function esAdmin(){try{return typeof usuarioEsAdmin_==='function'&&usuarioEsAdmin_();}catch(e){return false;}}
  function maestro(){try{return typeof diLeerMaestroLocal_==='function'?diLeerMaestroLocal_():JSON.parse(localStorage.getItem('baseDatosMaestro')||'{}');}catch(e){return {};}}
  function art(c){var m=maestro()[String(c||'').trim()];if(!m)return null;var bpp=Math.round(Number(m.bpp||m.bultosPorPallet||m.cantPorPallet||m.cantP)||0);return {descripcion:String(m.descripcion||''),bpp:bpp};}
  function cant(total,bpp){return typeof diCantidadTexto_==='function'?diCantidadTexto_(total,bpp):(Math.round(total)+' bultos');}
  var R=window.T24DR={activo:false,pedido:[],idx:0};

  // ---------------- PASO 1: código + cantidad, con validación de descripción ----------------
  // 22/12/2026: la DT del rotor se controla igual que en la carga de siempre (viajes locales + índice rápido de DT).
  var SRV={};
  function dtExiste(dt){
    dt=String(dt||'').replace(/\D/g,'');var l=dtLocal(dt);if(l.length)return l;
    var s=SRV[(typeof t24DTDepositoActual_==='function'?t24DTDepositoActual_():'')+'|'+dt];return s&&Date.now()-s.t<60000?[s.x]:[];
  }
  function dtLocal(dt){
    dt=String(dt||'').replace(/\D/g,'');if(!dt)return [];
    try{var dep=typeof t24DTDepositoActual_==='function'?t24DTDepositoActual_():'';var m=new Map();
      if(typeof t24DTEntradasLocales_==='function')t24DTEntradasLocales_(dt,dep).forEach(function(x){m.set(String(x.viajeId),x);});
      if(typeof T24_DT_RAPIDO_!=='undefined'){if(T24_DT_RAPIDO_.deposito!==dep&&!T24_DT_RAPIDO_.cargando&&typeof t24DTPrepararIndice_==='function'){try{t24DTPrepararIndice_(false);}catch(e){}}
        if(T24_DT_RAPIDO_.listo===true&&T24_DT_RAPIDO_.deposito===dep)(T24_DT_RAPIDO_.indice[dt]||[]).forEach(function(x){if(x&&x.viajeId)m.set(String(x.viajeId),x);});}
      return Array.from(m.values());}catch(e){return [];}
  }
  window.t24RotorDtExiste_=dtExiste;
  window.t24RotorDtAviso_=function(input,id,lista){
    var av=document.getElementById(id);if(!av){av=document.createElement('div');av.id=id;av.style.cssText='font-size:.8rem;font-weight:800;margin-top:4px';input.insertAdjacentElement('afterend',av);}
    av.replaceChildren();if(!lista.length){av.style.display='none';return;}
    av.style.display='';av.style.color='#b3412f';
    var v=lista[0];av.appendChild(document.createTextNode(v.enCurso?'⚠️ ESTA DT LA ESTÁ CARGANDO '+v.enCurso+(v.minutos?' (hace '+v.minutos+' min)':' ahora')+'. No la cargues de nuevo.':v.vieja?'⚠️ ESTA DT YA ESTÁ CARGADA — '+v.tipo+(v.estado?' / '+v.estado:'')+'. Buscala en el histórico.':lista.length>1?'⚠️ DT DUPLICADA: ya hay '+lista.length+' viajes con esta DT. ':'⚠️ ESTA DT YA ESTÁ CARGADA — '+String(v.tipo||'')+(v.estado?' / '+v.estado:'')+' '));
    if(lista.length===1&&v.viajeId&&typeof t24ViajeEditorAbrirViajeId_==='function'){var b=document.createElement('button');b.type='button';b.className='btn btn-outline-primary btn-sm ms-1';b.textContent='Abrir viaje';
      b.onclick=function(){var fo=input.closest('.t24dr-fondo,.t24ri-fondo');if(fo)fo.remove();t24ViajeEditorAbrirViajeId_(String(v.viajeId),typeof t24DTDepositoActual_==='function'?t24DTDepositoActual_():'',true);};av.appendChild(b);}
  };
  // 28/12/2026: apenas se deja el campo DT se le pregunta al servidor si está libre (mira también las viejas y las que otro
  // está cargando ahora) y queda reservada para este equipo; la respuesta llega mientras se cargan los códigos. Al continuar
  // solo se espera si todavía no contestó. Sin señal o si tarda más de 9 segundos se sigue con el control local de siempre:
  // al guardar, el servidor vuelve a controlar.
  var RES={dep:'',dt:'',t:0},PED={k:'',p:null};
  function depDt(){return typeof t24DTDepositoActual_==='function'?t24DTDepositoActual_():'';}
  function llamarDt(fn,dep,dt){return new Promise(function(ok,mal){
    if(navigator.onLine===false||typeof google==='undefined'||!google.script||!google.script.run)return mal(new Error('sin conexión'));
    google.script.run.withSuccessHandler(ok).withFailureHandler(mal)[fn]({ctx:typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null,deposito:dep,dt:dt});});}
  window.t24DtSoltar_=function(){PED={k:'',p:null};var a=RES;if(!a.dt)return;RES={dep:'',dt:'',t:0};if(dtLocal(a.dt).length)return;llamarDt('dtSoltarApp',a.dep,a.dt).catch(function(){});};
  // Devuelve true si se puede seguir con esa DT. Una sola consulta por DT aunque se pida dos veces.
  function pedirDt(input,dep,dt){
    var k=dep+'|'+dt;if(PED.k===k&&PED.p)return PED.p;
    var p=llamarDt('dtReservarApp',dep,dt).then(function(x){
      if(!x||x.status!=='OK'){if(PED.k===k)PED={k:'',p:null};return true;}
      if(x.libre){
        if(PED.k!==k||!document.contains(input)&&!R.activo&&!window.T24_RI_ACTIVO_){llamarDt('dtSoltarApp',dep,dt).catch(function(){});return true;}
        if(RES.dt&&RES.dt!==dt){var v=RES;RES={dep:'',dt:'',t:0};if(!dtLocal(v.dt).length)llamarDt('dtSoltarApp',v.dep,v.dt).catch(function(){});}
        RES={dep:dep,dt:dt,t:Date.now()};if(SRV[k]){delete SRV[k];if(document.contains(input))input.dispatchEvent(new Event('input',{bubbles:true}));}return true;}
      if(PED.k===k)PED={k:'',p:null};
      SRV[k]={t:Date.now(),x:x.motivo==='EN_CURSO'?{viajeId:'',enCurso:x.usuario==='ADMIN'?'OSCAR':x.usuario||'OTRO EQUIPO',minutos:x.minutos||0}:{viajeId:'',tipo:x.viaje&&x.viaje.tipo||'',estado:x.viaje&&x.viaje.estado||'',vieja:true}};
      if(document.contains(input))input.dispatchEvent(new Event('input',{bubbles:true}));
      // si el otro la suelta, se destraba sola
      if(x.motivo==='EN_CURSO')setTimeout(function(){if(document.contains(input)&&String(input.value||'').replace(/\D/g,'')===dt&&depDt()===dep)pedirDt(input,dep,dt);},15000);
      return false;
    },function(e){console.warn('Reserva de DT:',e&&e.message||e);if(PED.k===k)PED={k:'',p:null};return true;});
    PED={k:k,p:p};return p;
  }
  window.t24DtAdelantar_=function(input){var dt=String(input&&input.value||'').replace(/\D/g,''),dep=depDt();if(!dt||(RES.dt===dt&&RES.dep===dep)||dtLocal(dt).length)return;pedirDt(input,dep,dt);};
  // 28/12/2026: se pregunta mientras se escribe, apenas la DT parece completa (8 números o más y 0,7 s sin tocar), sin esperar a salir del campo.
  var ESC=0;
  window.t24DtEscribe_=function(input){clearTimeout(ESC);if(String(input.value||'').replace(/\D/g,'').length<8)return;ESC=setTimeout(function(){if(document.contains(input))window.t24DtAdelantar_(input);},700);};
  window.t24DtReservar_=function(input,boton){
    var dt=String(input&&input.value||'').replace(/\D/g,''),dep=depDt();
    if(!dt||(RES.dt===dt&&RES.dep===dep&&Date.now()-RES.t<1200000))return Promise.resolve(true);
    var txt=boton.textContent;boton.disabled=true;boton.textContent='Verificando DT…';input.readOnly=true;
    return Promise.race([pedirDt(input,dep,dt),new Promise(function(ok){setTimeout(function(){ok(true);},9000);})]).then(function(ok){
      boton.textContent=txt;input.readOnly=false;if(ok)boton.disabled=false;else input.focus();return ok&&document.contains(input);});
  };
  function abrirPaso1(){
    // 22/12/2026: abrir desde el botón empieza limpio (no trae la DT ni los códigos del despacho anterior). "Volver al paso 1" sí conserva.
    if(!R.volver){R.dt='';R.pat='';R.nCods='';R.pedido=[];}
    else{var pv=document.getElementById('diPlanPatente');if(pv)R.pat=/^FALTA/i.test(String(pv.value||'').trim())?'':String(pv.value||'').trim();}
    var tipo=String((document.getElementById('cmbTipoMov')||{}).value||'').trim().toUpperCase();
    if(tipo!=='EGRESO'){if(typeof movT24AvisoIE_==='function')movT24AvisoIE_('El despacho rotor está disponible solamente para EGRESO.');return;}
    cerrarPaso1();
    // 24/12/2026: al volver, el rotor ya está dentro de su ventana y esa ventana no deja escribir afuera de ella: el paso 1 se abre adentro.
    var ven=document.getElementById('modalSugerirDespachoLog'),dentro=!!(ven&&ven.classList.contains('show')),edita=!!(R.volver&&R.activo&&dentro);
    var f=document.createElement('div');f.className='t24dr-fondo';f.id='t24drPaso1';if(edita)f.dataset.edita='1';
    f.innerHTML='<div class="t24dr-caja" role="dialog" aria-modal="true" aria-labelledby="t24drTit"><div class="t24dr-cab"><h3 id="t24drTit">🎯 Despacho rotor · Paso 1</h3><p>Cargá el código y cuánto sale: pallets, bultos o ambos. La app te muestra la descripción para confirmar que es el producto correcto.</p></div>'+
      '<div class="t24dr-dt"><label for="t24drDt">DT <b>(obligatoria)</b></label><input id="t24drDt" inputmode="numeric" autocomplete="off" placeholder="Número de DT" value="'+E(R.dt||'')+'"><small>Con la DT y los productos alcanza. OL y destino se pueden completar después desde Viajes pendientes.</small></div>'+
      '<div class="t24dr-dt"><label for="t24drPat">PATENTE (opcional)</label><input id="t24drPat" autocomplete="off" autocapitalize="characters" style="text-transform:uppercase" placeholder="Si la sabés" value="'+E(R.pat||'')+'"></div>'+
      '<div class="t24dr-dt"><label for="t24drNCods">CANTIDAD DE CÓDIGOS</label><input id="t24drNCods" inputmode="numeric" autocomplete="off" maxlength="2" placeholder="Ej: 5" value="'+(R.nCods?E(R.nCods):'')+'"><small>Poné cuántos códigos tiene el pedido y se arman las líneas solas. Con ＋ Código o ✕ podés ajustar.</small></div>'+
      '<div class="t24dr-lista" id="t24drLista"></div><div class="t24dr-resumen" id="t24drRes"></div>'+
      '<div class="t24dr-pie"><button type="button" class="t24dr-b-sec" id="t24drMas">＋ Código</button><button type="button" class="t24dr-b-sec" id="t24drCancelar">Cancelar</button><button type="button" class="t24dr-b-pri" id="t24drSeguir">Continuar a la precarga ›</button></div></div>';
    (dentro?ven:document.body).appendChild(f);
    if(edita)f.querySelector('#t24drSeguir').textContent='Guardar los cambios ›';
    f.querySelector('#t24drMas').onclick=function(){fila();};
    f.querySelector('#t24drDt').addEventListener('input',function(){this.value=String(this.value||'').replace(/\D/g,'');validar();});
    f.querySelector('#t24drDt').addEventListener('input',function(){window.t24DtEscribe_(this);});
    f.querySelector('#t24drDt').addEventListener('change',function(){window.t24DtAdelantar_(this);});
    f.querySelector('#t24drDt').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();f.querySelector('#t24drPat').focus();}});
    f.querySelector('#t24drPat').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();f.querySelector('#t24drNCods').focus();}});
    var nIn=f.querySelector('#t24drNCods');
    nIn.addEventListener('input',function(){this.value=String(this.value||'').replace(/\D/g,'').slice(0,2);ajustarFilas(Number(this.value)||0);});
    nIn.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();var c=document.querySelector('#t24drLista .t24dr-cod');if(c)c.focus();}});
    f.querySelector('#t24drCancelar').onclick=function(){cerrarPaso1();if(!edita)window.t24DtSoltar_();};
    f.querySelector('#t24drSeguir').onclick=function(){var b=this;window.t24DtReservar_(document.getElementById('t24drDt'),b).then(function(ok){if(ok)continuar();});};
    (R.pedido.length&&R.volver?R.pedido:[{}]).forEach(function(p){fila(p);});
    if(edita){R.nCods='';nIn.value='';}
    R.volver=false;validar();
  }
  // 22/12/2026: la cantidad de códigos arma las líneas sola. Agrega las que faltan; si se baja el número, solo saca
  // líneas vacías del final (nunca borra lo ya cargado).
  function ajustarFilas(n){
    var l=document.getElementById('t24drLista');if(!l||!n)return validar();
    n=Math.min(n,60);R.nCods=n;
    while(l.children.length<n)fila({},true);
    for(var i=l.children.length-1;i>=0&&l.children.length>n;i--){var d=l.children[i];if(!String(d.querySelector('.t24dr-cod').value||'').trim()&&!String(d.querySelector('.t24dr-pal').value||'').trim()&&!String(d.querySelector('.t24dr-bul').value||'').trim())d.remove();}
    validar();
  }
  function cerrarPaso1(){var f=document.getElementById('t24drPaso1');if(f)f.remove();}
  function fila(p,sinFoco){
    p=p||{};var l=document.getElementById('t24drLista');if(!l)return;
    var d=document.createElement('div');d.className='t24dr-fila';
    d.innerHTML='<div><label>CÓDIGO</label><input class="t24dr-cod" inputmode="numeric" autocomplete="off" value="'+E(p.codigo||'')+'"></div><div><label>PALLETS</label><input class="t24dr-pal" inputmode="decimal" value="'+E(p.pal||'')+'"></div><div><label>BULTOS</label><input class="t24dr-bul" inputmode="numeric" value="'+E(p.bul||'')+'"></div><button type="button" class="t24dr-x" title="Quitar">✕</button><div class="t24dr-desc"></div>';
    l.appendChild(d);
    d.querySelector('.t24dr-cod').addEventListener('input',function(){this.value=this.value.replace(/\D/g,'');validar();});
    d.querySelectorAll('.t24dr-pal,.t24dr-bul').forEach(function(i){i.addEventListener('input',validar);});
    d.querySelector('.t24dr-cod').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();d.querySelector('.t24dr-pal').focus();}});
    d.querySelector('.t24dr-bul').addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();var sig=d.nextElementSibling;if(sig)sig.querySelector('.t24dr-cod').focus();else fila();}});
    d.querySelector('.t24dr-x').onclick=function(){d.remove();if(!l.children.length)fila();validar();};
    if(!p.codigo&&!sinFoco)setTimeout(function(){try{d.querySelector('.t24dr-cod').focus();}catch(e){}},30);
    validar();
  }
  function leerFilas(){
    var out=[];document.querySelectorAll('#t24drLista .t24dr-fila').forEach(function(d){
      var c=d.querySelector('.t24dr-cod').value.trim(),pal=N(d.querySelector('.t24dr-pal').value),bul=N(d.querySelector('.t24dr-bul').value);
      out.push({el:d,codigo:c,pal:pal,bul:bul});});return out;
  }
  function validar(){
    var filas=leerFilas(),ok=0,mal=0,vistos={},totPal=0;
    filas.forEach(function(f){
      var d=f.el,desc=d.querySelector('.t24dr-desc');d.classList.remove('ok','mal');
      if(!f.codigo){desc.textContent='';return;}
      var a=art(f.codigo);
      if(!a){d.classList.add('mal');desc.textContent='✖ No encontré el código '+f.codigo+' en el maestro.';mal++;return;}
      if(vistos[f.codigo]){d.classList.add('mal');desc.textContent='✖ El código '+f.codigo+' está repetido: sumá la cantidad en una sola línea.';mal++;return;}
      vistos[f.codigo]=true;
      var tot=Math.round(f.pal*(a.bpp||0)+f.bul);
      if(!tot){d.classList.add('mal');desc.textContent='✔ '+a.descripcion+' · falta la cantidad';mal++;return;}
      d.classList.add('ok');totPal+=a.bpp?tot/a.bpp:0;
      desc.textContent='✔ '+a.descripcion+' · '+cant(tot,a.bpp)+(a.bpp?' ('+a.bpp+' bultos por pallet)':'');ok++;
    });
    var r=document.getElementById('t24drRes');if(r)r.textContent=ok?ok+' código'+(ok>1?'s':'')+' listo'+(ok>1?'s':'')+' · ≈ '+(Math.round(totPal*10)/10).toLocaleString('es-AR')+' pallets en total'+(mal?' · '+mal+' con algo para revisar':''):'';
    var dtEl=document.getElementById('t24drDt'),dtOk=!!(dtEl&&String(dtEl.value||'').trim());if(dtEl)dtEl.classList.toggle('falta',!dtOk);
    if(r&&ok&&!dtOk)r.textContent+=' · falta la DT';var dtRep=dtOk?dtExiste(dtEl.value):[];if(dtEl){window.t24RotorDtAviso_(dtEl,'t24drDtAviso',dtRep);if(dtRep.length)dtEl.classList.add('falta');}if(r&&dtRep.length)r.textContent=(r.textContent?r.textContent+' · ':'')+'la DT ya está cargada';
    var nEl=document.getElementById('t24drNCods'),nEsp=Number(nEl&&nEl.value)||0,cargados=filas.filter(function(x){return x.codigo;}).length,difN=nEsp&&cargados!==nEsp;
    if(nEl)nEl.classList.toggle('falta',!!difN);
    if(r&&difN)r.textContent=(r.textContent?r.textContent+' · ':'')+'cargaste '+cargados+' de '+nEsp+' códigos';
    var b=document.getElementById('t24drSeguir');if(b)b.disabled=!ok||mal>0||!dtOk||!!difN||dtRep.length>0;
  }
  function continuar(){
    var ped=[];leerFilas().forEach(function(f){if(!f.codigo)return;var a=art(f.codigo);if(!a)return;ped.push({codigo:f.codigo,pal:f.pal,bul:f.bul,bpp:a.bpp,descripcion:a.descripcion,total:Math.round(f.pal*(a.bpp||0)+f.bul)});});
    if(!ped.length)return;
    var dtv=String((document.getElementById('t24drDt')||{}).value||'').trim();if(!dtv)return;R.dt=dtv;var patN=String((document.getElementById('t24drPat')||{}).value||'').trim().toUpperCase();
    var p1=document.getElementById('t24drPaso1');if(p1&&p1.dataset.edita&&R.activo)return editar(ped,patN);
    if(typeof diHayCambios_==='function'&&diHayCambios_()){if(!confirm('Hay una precarga de despacho sin guardar. Si seguís se reemplaza por esta. ¿Continuar?'))return;}
    cerrarPaso1();R.pat=patN;R.pedido=ped;R.idx=0;R.activo=true;
    if(typeof movAbrirSugerirDespacho_!=='function'){alert('No se encontró el menú Despachos.');return;}
    movAbrirSugerirDespacho_();
    setTimeout(cargarEnModulo,250);
  }
  // Volver del paso 1 con cambios: lo ya preparado se conserva. Solo se sacan los códigos quitados y se agregan los nuevos.
  async function editar(ped,patN){
    var quita=tarjetas().filter(function(t){var c=codigoDe(t);return !ped.some(function(p){return p.codigo===c;});});
    var conPrep=quita.filter(function(t){return estadoDe(t).prep>0;}).map(codigoDe);
    if(conPrep.length){var msj='Sacaste '+(conPrep.length>1?'los códigos ':'el código ')+conPrep.join(', ')+', que ya tenía'+(conPrep.length>1?'n':'')+' posiciones preparadas.\n\n¿Quitar igual?';
      var ok=typeof movT24ConfirmarIE_==='function'?await movT24ConfirmarIE_(msj):confirm(msj);if(!ok)return;}
    if(!R.activo)return;var act=tarjetas()[R.idx],cAct=act?codigoDe(act):'';
    cerrarPaso1();R.pat=patN;R.pedido=ped;R.todoOk=false;
    var cont=document.getElementById('diContenedorItems');
    quita.forEach(function(t){try{delete DI_ITEMS[t.dataset.diUid];}catch(e){}t.remove();});
    var hay=tarjetas().map(codigoDe),nuevos=ped.filter(function(p){return hay.indexOf(p.codigo)<0;}),ins=[];
    nuevos.forEach(function(p){diAgregarItem();var t=cont.lastElementChild,i=t&&t.querySelector('.di-codigo');if(i){i.value=p.codigo;ins.push(i);}if(t)t.dataset.t24drCodigo=p.codigo;});
    [['diPlanDt',R.dt],['diPlanPatente',R.pat||'']].forEach(function(x){var e=document.getElementById(x[0]);if(e&&e.value!==x[1]){e.value=x[1];try{e.dispatchEvent(new Event('input',{bubbles:true}));}catch(z){}}});
    try{diControlarEliminar_();diActualizarBotones_();}catch(e){}
    var ts=tarjetas(),j=nuevos.length?ts.length-nuevos.length:ts.findIndex(function(t){return codigoDe(t)===cAct;});R.idx=Math.max(0,j);R.prev={};refrescar(true,1);
    if(typeof diBuscarCodigoEnter_==='function')for(var k=0;k<ins.length;k++)try{await diBuscarCodigoEnter_(ins[k]);}catch(e){console.warn('rotor:',e);}
    if(R.activo)refrescar(true,0);
  }
  function cargarEnModulo(){
    var cont=document.getElementById('diContenedorItems');if(!cont)return;
    try{DI_ITEMS={};DI_SECUENCIA=0;}catch(e){}
    R.prev={};R.todoOk=false;
    cont.replaceChildren();
    R.pedido.forEach(function(p){diAgregarItem();var t=cont.lastElementChild,i=t&&t.querySelector('.di-codigo');if(i)i.value=p.codigo;if(t)t.dataset.t24drCodigo=p.codigo;});
    montarRotor();
    var pdt=document.getElementById('diPlanDt');if(pdt&&R.dt){pdt.value=R.dt;try{pdt.dispatchEvent(new Event('input',{bubbles:true}));}catch(e){}}
    var ppa=document.getElementById('diPlanPatente');if(ppa){ppa.value=R.pat||'';try{ppa.dispatchEvent(new Event('input',{bubbles:true}));}catch(e){}}
    if(typeof diBuscarTodos==='function')diBuscarTodos();
  }

  // ---------------- PASO 2: rotor ----------------
  function modulo(){return document.getElementById('despachoIngresoModulo');}
  function tarjetas(){var c=document.getElementById('diContenedorItems');return c?Array.prototype.slice.call(c.querySelectorAll(':scope>[data-di-item]')):[];}
  function codigoDe(t){var i=t.querySelector('.di-codigo');return String((i&&i.value)||t.dataset.t24drCodigo||'').trim();}
  function estadoDe(t){
    var uid=t.dataset.diUid,item=(typeof DI_ITEMS!=='undefined'&&DI_ITEMS[uid])||null,c=codigoDe(t);
    var p=R.pedido.find(function(x){return x.codigo===c;})||null,a=art(c),bpp=(item&&item.bpp)||(p&&p.bpp)||(a&&a.bpp)||0;
    var prep=0;((item&&item.posiciones)||[]).forEach(function(pos){var d=(Number(pos.totalOriginal)||0)-(Number(pos.totalFinal)||0);if(d>0)prep+=d;});
    var ped=p?p.total:0,dif=Math.round(prep-ped);
    var st=item&&item.error?'error':(!c?'error':(p&&dif===0&&ped>0?'ok':'falta'));
    var txt;if(item&&item.error)txt=item.error;else if(!p)txt=prep?'Sin pedido · preparado '+cant(prep,bpp):'Sin pedido';else if(dif===0)txt='✔ Completo';else if(dif<0)txt='Faltan '+cant(-dif,bpp);else txt='Sobran '+cant(dif,bpp);
    return {codigo:c,desc:(item&&item.descripcion)||(p&&p.descripcion)||(a&&a.descripcion)||'',st:st,txt:txt,ped:ped,prep:prep,dif:dif,bpp:bpp,p:p};
  }
  function montarRotor(){
    var m=modulo(),cont=document.getElementById('diContenedorItems');if(!m||!cont)return;
    m.classList.add('t24dr-on');
    var r=document.getElementById('t24drRotor');
    if(!r){r=document.createElement('div');r.id='t24drRotor';r.className='t24dr-rotor';cont.parentNode.insertBefore(r,cont);
      r.innerHTML='<div class="t24dr-escena" id="t24drEscena"><div class="t24dr-piso"></div></div><div class="t24dr-nav"><button type="button" id="t24drAnt" aria-label="Código anterior">‹</button><div class="t24dr-puntos" id="t24drPuntos"></div><button type="button" id="t24drSig" aria-label="Código siguiente">›</button></div>'+
        '<div class="t24dr-cartel" id="t24drCartel"></div><div class="t24dr-acc"><button type="button" id="t24drMasCod">＋ Agregar código</button><button type="button" id="t24drEditar">✎ Volver al paso 1</button></div>'+
        '<div class="t24dr-agregar" id="t24drAgregar"><input id="t24drNCod" placeholder="Código" inputmode="numeric"><input id="t24drNPal" placeholder="Pallets" inputmode="decimal"><input id="t24drNBul" placeholder="Bultos" inputmode="numeric"><button type="button" id="t24drNOk" class="t24dr-b-pri" style="flex:0;border:0;border-radius:10px;padding:6px 12px">Agregar</button><div id="t24drNDesc" class="small w-100 text-center"></div></div>';
      r.querySelector('#t24drAnt').onclick=function(){ir(R.idx-1,-1);};
      r.querySelector('#t24drSig').onclick=function(){ir(R.idx+1,1);};
      r.querySelector('#t24drMasCod').onclick=function(){r.querySelector('#t24drAgregar').classList.toggle('on');try{r.querySelector('#t24drNCod').focus();}catch(e){}};
      r.querySelector('#t24drEditar').onclick=function(){R.volver=true;sincronizarPedidoDesdeTarjetas();abrirPaso1();};
      var nc=r.querySelector('#t24drNCod');nc.addEventListener('input',function(){this.value=this.value.replace(/\D/g,'');var a=art(this.value);r.querySelector('#t24drNDesc').textContent=this.value?(a?'✔ '+a.descripcion:'✖ No está en el maestro'):'';});
      r.querySelector('#t24drNOk').onclick=agregarCodigo;
      var esc=r.querySelector('#t24drEscena'),sw=null;
      esc.addEventListener('pointerdown',function(e){sw={x:e.clientX,y:e.clientY};});
      esc.addEventListener('pointerup',function(e){if(!sw)return;var dx=e.clientX-sw.x,dy=e.clientY-sw.y;sw=null;if(Math.abs(dx)>35&&Math.abs(dx)>Math.abs(dy)*1.2){R.saltarClick=true;ir(R.idx+(dx<0?1:-1),dx<0?1:-1);setTimeout(function(){R.saltarClick=false;},250);}});
    }
    refrescar(true);
    setTimeout(function(){try{r.scrollIntoView({block:'start',behavior:'smooth'});}catch(e){}},400);
  }
  function agregarCodigo(){
    var r=document.getElementById('t24drRotor');var c=r.querySelector('#t24drNCod').value.trim(),pal=N(r.querySelector('#t24drNPal').value),bul=N(r.querySelector('#t24drNBul').value),a=art(c);
    if(!a){r.querySelector('#t24drNDesc').textContent='✖ No está en el maestro';return;}
    if(R.pedido.some(function(p){return p.codigo===c;})){r.querySelector('#t24drNDesc').textContent='✖ Ese código ya está: giralo y ajustá ahí';return;}
    var tot=Math.round(pal*(a.bpp||0)+bul);if(!tot){r.querySelector('#t24drNDesc').textContent='✖ Falta la cantidad';return;}
    R.pedido.push({codigo:c,pal:pal,bul:bul,bpp:a.bpp,descripcion:a.descripcion,total:tot});
    diAgregarItem();var cont=document.getElementById('diContenedorItems'),t=cont.lastElementChild,i=t&&t.querySelector('.di-codigo');
    if(i){i.value=c;t.dataset.t24drCodigo=c;if(typeof diBuscarCodigoEnter_==='function')diBuscarCodigoEnter_(i);}
    ['#t24drNCod','#t24drNPal','#t24drNBul'].forEach(function(s){r.querySelector(s).value='';});r.querySelector('#t24drNDesc').textContent='';r.querySelector('#t24drAgregar').classList.remove('on');
    R.idx=tarjetas().length-1;refrescar(true,1);
  }
  function sincronizarPedidoDesdeTarjetas(){
    // al volver al paso 1, conserva el pedido y suma códigos agregados a mano en las tarjetas
    tarjetas().forEach(function(t){var c=codigoDe(t);if(c&&!R.pedido.some(function(p){return p.codigo===c;})){var a=art(c);if(a)R.pedido.push({codigo:c,pal:0,bul:0,bpp:a.bpp,descripcion:a.descripcion,total:0});}});
  }
  function ir(i,dir){var n=tarjetas().length;if(!n)return;R.idx=((i%n)+n)%n;refrescar(true,dir||0);}
  function refrescar(forzarTarjeta,dir){
    var m=modulo();if(!R.activo||!m||!m.classList.contains('t24dr-on'))return;
    var ts=tarjetas(),n=ts.length,esc=document.getElementById('t24drEscena'),pts=document.getElementById('t24drPuntos');if(!esc||!pts)return;
    if(R.idx>=n)R.idx=Math.max(0,n-1);
    var est=ts.map(estadoDe);
    // mini tarjetas en círculo
    var minis=esc.querySelectorAll('.t24dr-mini');
    if(minis.length!==n){esc.querySelectorAll('.t24dr-mini').forEach(function(x){x.remove();});
      for(var k=0;k<n;k++){var b=document.createElement('button');b.type='button';b.className='t24dr-mini';(function(j){b.onclick=function(){if(!R.saltarClick)ir(j,j>R.idx?1:-1);};})(k);esc.appendChild(b);}minis=esc.querySelectorAll('.t24dr-mini');}
    var w=esc.clientWidth||360,chico=w<520,radio=chico?Math.min(w*.46,190):Math.min(w*.36,320),cw=chico?150:178;
    minis.forEach(function(b,i){var e=est[i],d=(i-R.idx+n)%n;if(d>n/2)d-=n;var frente=d===0,lado=Math.abs(d)===1,a=d*Math.PI/3,x=radio*Math.sin(a),z=-radio*(1-Math.cos(a)),xs=frente?0:lado?Math.sign(d)*Math.max(Math.abs(x),cw*.62):x;
      b.className='t24dr-mini '+e.st+(frente?' frente':'');
      b.style.transform='translate(-50%,-50%) translate3d('+xs.toFixed(1)+'px,'+(frente?0:8)+'px,'+z.toFixed(1)+'px) rotateY('+(-d*(chico?28:34))+'deg) scale('+(frente?1:lado?.84:.62)+')';
      b.style.opacity=frente?1:lado?.9:0;b.style.zIndex=frente?10:lado?5:1;b.style.pointerEvents=frente||lado?'auto':'none';
      var html='<div class="c">'+E(e.codigo||'—')+'</div><div class="d">'+E(e.desc)+'</div><div class="e">'+E(e.txt)+'</div>';if(b.innerHTML!==html)b.innerHTML=html;b.setAttribute('aria-label',(e.codigo||'')+' '+e.txt);});
    // puntos
    var ph=est.map(function(e,i){return '<i class="'+e.st+(i===R.idx?' on':'')+'" data-i="'+i+'" title="'+E(e.codigo+' · '+e.txt)+'"></i>';}).join('');
    if(pts.innerHTML!==ph){pts.innerHTML=ph;pts.querySelectorAll('i').forEach(function(x){x.onclick=function(){ir(Number(x.dataset.i),0);};});}
    // cartel central
    var ok=est.filter(function(e){return e.st==='ok';}).length,malos=est.filter(function(e){return e.st!=='ok';});
    var cartel=document.getElementById('t24drCartel'),ch;
    if(n&&!malos.length){cartel.className='t24dr-cartel ok';ch='✅ Todo OK · '+n+' de '+n+' códigos completos<small>Lo preparado coincide con lo pedido. Podés confirmar.</small>';}
    else{cartel.className='t24dr-cartel falta';ch='⚠️ '+ok+' de '+n+' códigos completos<small>'+malos.slice(0,4).map(function(e){return '<button type="button" data-ir="'+est.indexOf(e)+'">'+E(e.codigo||'?')+'</button>: '+E(e.txt);}).join(' · ')+(malos.length>4?' · y '+(malos.length-4)+' más':'')+'</small>';}
    if(cartel.innerHTML!==ch){cartel.innerHTML=ch;cartel.querySelectorAll('[data-ir]').forEach(function(x){x.onclick=function(){ir(Number(x.dataset.ir),0);};});}
    // tarjeta activa + franja pedido / preparado / diferencia
    ts.forEach(function(t,i){var on=i===R.idx;if(on&&forzarTarjeta&&!t.classList.contains('t24dr-activo')){t.style.setProperty('--t24dr-giro',(dir<0?-14:14)+'deg');t.style.setProperty('--t24dr-desde',(dir<0?-26:26)+'px');}
      t.classList.toggle('t24dr-activo',on);t.classList.remove('ok','falta','error');if(on)t.classList.add(est[i].st);
      var f=t.querySelector('.t24dr-franja');
      if(on){if(!f){f=document.createElement('div');f.className='t24dr-franja';var body=t.querySelector('.card-body')||t;body.insertBefore(f,body.firstChild);}
        var e=est[i],fh='<div><span>PEDIDO</span><b>'+(e.p?E(cant(e.ped,e.bpp)):'—')+'</b></div><div><span>PREPARADO</span><b>'+E(cant(e.prep,e.bpp))+'</b></div><div><span>'+(e.dif<0?'FALTA':e.dif>0?'SOBRA':'DIFERENCIA')+'</span><b class="dif '+e.st+'">'+(e.p?(e.dif===0?'✔ 0':E(cant(Math.abs(e.dif),e.bpp))):'sin pedido')+'</b></div>';
        f.className='t24dr-franja '+e.st;if(f.innerHTML!==fh)f.innerHTML=fh;}
      else if(f)f.remove();});
    try{despues(est,ts);}catch(e){console.warn('rotor:',e);}
  }
  // 22/12/2026 (pedido de Oscar): al completar un código gira solo al siguiente que falta; con todo en verde aparece
  // el cartel de despacho completo; al pie de la tarjeta hay Atrás / Siguiente por las dudas.
  function despues(est,ts){
    var n=ts.length;if(!n)return;R.prev=R.prev||{};
    var e=est[R.idx],k=e&&e.codigo,antes=k?R.prev[k]:null;
    if(e&&antes&&antes!=='ok'&&e.st==='ok'&&!R.giroPend){
      R.giroPend=setTimeout(function(){R.giroPend=null;var t2=tarjetas(),e2=t2.map(estadoDe),m=t2.length;if(!m||!R.activo)return;
        for(var s2=1;s2<m;s2++){var j=(R.idx+s2)%m;if(e2[j].st!=='ok'){var act=document.activeElement,vieja=t2[R.idx];if(act&&vieja&&vieja.contains(act))try{act.blur();}catch(x){}ir(j,1);return;}}},900);
    }
    est.forEach(function(x){if(x.codigo)R.prev[x.codigo]=x.st;});
    var todos=est.every(function(x){return x.st==='ok';});
    if(todos&&!R.todoOk){R.todoOk=true;setTimeout(function(){if(R.activo&&R.todoOk)cartelCompleto();},700);}
    if(!todos){R.todoOk=false;var c=document.getElementById('t24drFin');if(c)c.remove();}
    ts.forEach(function(t,i){var body=t.querySelector('.card-body')||t,nav=t.querySelector('.t24dr-pienav');
      if(i!==R.idx){if(nav)nav.remove();return;}
      if(!nav){nav=document.createElement('div');nav.className='t24dr-pienav';nav.innerHTML='<button type="button" data-d="-1">‹ Atrás</button><span></span><button type="button" data-d="1">Siguiente ›</button>';
        nav.querySelectorAll('button').forEach(function(b){b.onclick=function(){var d=Number(b.dataset.d);ir(R.idx+d,d);try{var r=document.getElementById('t24drRotor');if(r)r.scrollIntoView({block:'start',behavior:'smooth'});}catch(x){}};});}
      if(nav.parentNode!==body||nav!==body.lastElementChild)body.appendChild(nav);
      var sp=nav.querySelector('span'),tx=(i+1)+' de '+n;if(sp.textContent!==tx)sp.textContent=tx;});
  }
  function cartelCompleto(){
    if(document.getElementById('t24drFin'))return;
    var est=tarjetas().map(estadoDe),pal=0,bul=0;
    est.forEach(function(x){var b=Number(x.bpp)||0,p=Number(x.prep)||0;if(b>0){pal+=Math.floor(p/b);bul+=Math.round(p%b);}else bul+=p;});
    var f=document.createElement('div');f.className='t24dr-fondo';f.id='t24drFin';
    f.innerHTML='<div class="t24dr-caja" role="dialog" aria-modal="true"><div class="t24dr-cab" style="text-align:center"><div style="font-size:2.4rem;line-height:1">✅</div><h3>Despacho completo</h3><p>'+(R.dt?'DT '+E(R.dt)+' · ':'')+est.length+' código'+(est.length===1?'':'s')+' en verde</p></div>'+
      '<div style="text-align:center;padding:14px 16px 6px"><div style="font-size:2rem;font-weight:900;color:#0b6b56">'+(pal||!bul?pal.toLocaleString('es-AR')+' pallet'+(pal===1?'':'s'):bul.toLocaleString('es-AR')+' bultos')+'</div>'+(bul&&pal?'<div style="font-weight:800;color:#5f7284">+ '+bul.toLocaleString('es-AR')+' bultos sueltos</div>':'')+'</div>'+
      '<div class="t24dr-lista" style="max-height:30vh">'+est.map(function(x){return '<div style="display:flex;justify-content:space-between;gap:8px;font-size:.85rem;border-bottom:1px solid #e3ebf0;padding:4px 2px"><span><b>'+E(x.codigo)+'</b> · '+E(String(x.desc||'').slice(0,34))+'</span><b>'+E(cant(x.prep,x.bpp))+'</b></div>';}).join('')+'</div>'+
      '<div class="t24dr-pie"><button type="button" class="t24dr-b-pri" data-b="diBtnGuardar">💾 Guardar</button><button type="button" class="t24dr-b-sec" data-b="diBtnImprimir">💾🖨️ Guardar e imprimir</button><button type="button" class="t24dr-b-sec" data-b="diBtnWhatsapp">💾📲 Guardar y WhatsApp</button><button type="button" class="t24dr-b-sec" data-b="">Seguir revisando</button></div></div>';
    document.body.appendChild(f);
    f.querySelectorAll('[data-b]').forEach(function(b){b.onclick=function(){f.remove();var id=b.dataset.b;if(!id)return;var o=document.getElementById(id);if(o)o.click();};});
  }
  function salir(){var m=modulo();var dtFin=R.dt;setTimeout(function(){if(RES.dt&&RES.dt===String(dtFin||'').replace(/\D/g,''))window.t24DtSoltar_();},1500);R.activo=false;R.pedido=[];R.prev={};R.todoOk=false;if(R.giroPend){clearTimeout(R.giroPend);R.giroPend=null;}var fin=document.getElementById('t24drFin');if(fin)fin.remove();R.dt='';R.pat='';R.nCods='';R.volver=false;if(m)m.classList.remove('t24dr-on');var r=document.getElementById('t24drRotor');if(r)r.remove();tarjetas().forEach(function(t){t.classList.remove('t24dr-activo','ok','falta','error');var f=t.querySelector('.t24dr-franja');if(f)f.remove();});}
  setInterval(function(){if(R.activo)refrescar(false,0);},700);
  window.addEventListener('resize',function(){if(R.activo)refrescar(false,0);});
  document.addEventListener('hidden.bs.modal',function(e){if(e.target&&e.target.id==='modalSugerirDespachoLog'&&R.activo)salir();},true);

  // ---------------- Botón nuevo al lado de "PRECARGAR DESPACHO" (sólo admin, a prueba) ----------------
  function boton(){
    var orig=document.querySelector('button[onclick^="movAbrirSugerirDespacho_"]');if(!orig)return;
    var ya=document.getElementById('t24drBoton');
    // 22/12/2026: a prueba solo para administradores y Joel (pedido de Oscar).
    if(!(window.t24PruebaDtPermitido_&&t24PruebaDtPermitido_())){if(ya)ya.remove();return;}
    if(ya)return;
    var b=document.createElement('button');b.type='button';b.id='t24drBoton';b.className='btn w-100 py-3 fw-bold shadow-sm mt-2 t24dr-boton-nuevo';b.innerHTML='🎯 DESPACHO ROTOR <span style="font-weight:600;opacity:.85">· nuevo, a prueba</span>';
    b.onclick=abrirPaso1;orig.parentNode.insertBefore(b,orig.nextSibling);
  }
  window.t24DespachoRotorAbrir_=abrirPaso1;
  setInterval(boton,1500);
})();

