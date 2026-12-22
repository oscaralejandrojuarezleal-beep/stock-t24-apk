
(function(){
  function moderna(){return document.documentElement.hasAttribute('data-t24-tema');}
  function E(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
  function $(id){return document.getElementById(id);}
  function lista(n){return Array.prototype.slice.call(n||[]);}
  function val(p,s){var e=p&&p.querySelector(s);return String(e&&e.value||'').trim();}
  function num(v){return Math.max(0,Number(String(v||0).replace(',','.'))||0);}
  function activa(id){var s=$(id);return !!(s&&s.classList.contains('activa'));}
  function poner(el,html){if(el.__h!==html){el.innerHTML=html;el.__h=html;return true;}return false;}

  // ---------- Motor ----------
  var ROT=[];
  function rotor(cfg){
    var R={cfg:cfg,clave:null,i:0,n:0,el:null,tapados:[],pausa:false,verLista:false};
    try{R.verLista=localStorage.getItem('T24_ROTOR_LISTA|'+cfg.id)==='1';}catch(e){}
    function destapar(){R.tapados.forEach(function(x){x.classList.remove('t24rt-oculto');});R.tapados=[];if(cfg.modo)cfg.modo(false);}
    function quitar(){if(!R.el&&!R.tapados.length)return;destapar();if(R.el)R.el.remove();R.el=null;R.clave=null;R.n=0;R.i=0;}
    function crear(l){
      var el=document.createElement('div');el.className='t24rt';el.setAttribute('role','group');el.setAttribute('aria-label',cfg.nombre);
      el.innerHTML='<div class="rt-cab"><span class="rt-tot"></span><button type="button" class="rt-ver"></button></div><div class="rt-escena"></div><div class="rt-nav"><button type="button" class="rt-ant" aria-label="Anterior">‹</button><span class="rt-pos" aria-live="polite"></span><button type="button" class="rt-sig" aria-label="Siguiente">›</button></div><div class="rt-extra"></div>';
      el.querySelector('.rt-ant').onclick=function(){R.ir(R.i-1);};
      el.querySelector('.rt-sig').onclick=function(){R.ir(R.i+1);};
      el.querySelector('.rt-ver').onclick=function(){R.verLista=!(R.verLista||R.pausa);R.pausa=false;try{localStorage.setItem('T24_ROTOR_LISTA|'+cfg.id,R.verLista?'1':'0');}catch(e){}R.pintar();};
      var x0=null,es=el.querySelector('.rt-escena');
      es.addEventListener('touchstart',function(e){x0=e.touches[0].clientX;},{passive:true});
      es.addEventListener('touchend',function(e){if(x0===null)return;var dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>40)R.ir(R.i+(dx<0?1:-1));},{passive:true});
      l.padre.insertBefore(el,l.antes);return el;
    }
    R.ir=function(i){var its=cfg.items(),n=its.length;if(!n)return;R.i=((i%n)+n)%n;R.clave=its[R.i].k;R.pausa=false;R.pintar();};
    R.soltar=function(){R.pausa=true;destapar();if(R.el)R.pintar();};
    R.pintar=function(){
      if(!moderna()||!cfg.activo()){R.pausa=false;return quitar();}
      var its=cfg.items(),n=its.length;if(n<2){quitar();R.n=n;return;}
      if(!R.el||!R.el.isConnected){var l=cfg.lugar();if(!l)return;R.el=crear(l);}
      var k=-1;its.forEach(function(x,j){if(x.k===R.clave)k=j;});
      if(cfg.nuevoAlFinal&&R.n&&n>R.n)k=n-1;       // se agregó uno: queda de frente
      if(k<0)k=Math.min(R.i,n-1);
      R.i=k;R.n=n;R.clave=its[k].k;
      var suelto=R.verLista||R.pausa,ok=its.filter(function(x){return x.ok;}).length;
      R.el.classList.toggle('lista',suelto);
      poner(R.el.querySelector('.rt-tot'),(ok===n?'✅ ':'')+ok+' de '+n+' '+E(cfg.listos));
      poner(R.el.querySelector('.rt-ver'),suelto?'🎯 Ver de a uno':'☰ Ver lista');
      if(suelto){destapar();return;}
      if(cfg.modo)cfg.modo(true);
      // sólo queda a la vista el de frente
      var tapar=[];its.forEach(function(x,j){if(j!==k)x.nodos.forEach(function(e){if(e)tapar.push(e);});});
      R.tapados.forEach(function(e){if(tapar.indexOf(e)<0)e.classList.remove('t24rt-oculto');});
      tapar.forEach(function(e){if(!e.classList.contains('t24rt-oculto'))e.classList.add('t24rt-oculto');});R.tapados=tapar;
      // rueda: se dibujan sólo el de frente y los de los costados (liviano aunque haya muchos)
      var es=R.el.querySelector('.rt-escena'),w=es.clientWidth||340,dx=Math.min(210,w*.42),ver=[k];
      if(n>1)ver.push((k+1)%n);if(n>2)ver.push((k-1+n)%n);
      lista(es.children).forEach(function(b){if(ver.indexOf(b.__j)<0||b.__k!==(its[b.__j]||{}).k)b.remove();});
      ver.forEach(function(j,o){var x=its[j],b=lista(es.children).filter(function(c){return c.__j===j;})[0],lado=o===0?0:o===1?1:-1;
        if(!b){b=document.createElement('button');b.type='button';b.__j=j;b.__k=x.k;b.onclick=function(){R.ir(b.__j);};b.style.transform='translate(-50%,-50%) translateX('+lado*dx*1.5+'px) scale(.6)';b.style.opacity='0';es.appendChild(b);void b.offsetWidth;}
        b.className='rt-mini'+(x.ok?' ok':'');b.setAttribute('aria-current',lado===0?'true':'false');
        poner(b,'<div class="c">'+E(x.tit)+'</div><div class="d">'+E(x.sub)+'</div><span class="e">'+E(x.txt)+'</span>');
        b.style.transform='translate(-50%,-50%) translateX('+lado*dx+'px) translateZ('+(lado?-90:0)+'px) rotateY('+(-lado*30)+'deg)';
        b.style.opacity=lado?'.6':'1';b.style.zIndex=lado?'1':'3';});
      R.el.querySelector('.rt-pos').textContent=(k+1)+' / '+n;
      if(cfg.extra)cfg.extra(its[k],R.el.querySelector('.rt-extra'),R);
      if(cfg.alFrente)cfg.alFrente(its[k]);
    };
    ROT.push(R);return R;
  }

  // ---------- 1) PRECARGA DE INGRESO: un código por vez, con sus datos y sus posiciones ----------
  var ids=new WeakMap(),sec=0;function idDe(f){if(!ids.has(f))ids.set(f,++sec);return ids.get(f);}
  function gruposPrecarga(){
    var box=$('contenedorGridItems'),m=new Map();if(!box)return [];
    lista(box.querySelectorAll('.card-item-logistica')).forEach(function(f,i){var c=val(f,'.txtLogCodigoItem'),k=c?'S'+c:'V'+i;if(!m.has(k))m.set(k,{cod:c,filas:[]});m.get(k).filas.push(f);});
    var bot=lista(box.querySelectorAll(':scope>.t24v2-grupo')),gs=Array.from(m.values());
    return gs.map(function(g,i){
      var p=0,b=0,sinV=false,sinC=false,sinU=false,nodos=[];
      g.filas.forEach(function(f){var x=num(val(f,'.txtLogPalletsItem')),y=num(val(f,'.txtLogBultosItem'));p+=x;b+=y;if(!val(f,'.txtLogVtoItem'))sinV=true;if(x+y<=0)sinC=true;if(!f.querySelector('.resumenDistribucionNueva .alert-success'))sinU=true;nodos.push(f.parentElement,f._t24v2Titulo);});
      var d=g.filas[0].querySelector('.lblDescripItem'),ok=!!g.cod&&!sinV&&!sinC&&!sinU;
      return {k:idDe(g.filas[0]),tit:g.cod||'NUEVO CÓDIGO',sub:String(d&&d.textContent||'').replace(/^\s*Descripción:\s*/i,'').trim(),ok:ok,
        txt:ok?'✓ '+p+' plt'+(b?' + '+b+' bul':''):!g.cod?'Falta el código':sinV?'Falta el vencimiento':sinC?'Falta la cantidad':'Falta la ubicación',
        nodos:nodos,boton:bot.length===gs.length?bot[i]:null};
    });
  }
  var rPre=rotor({id:'precarga',nombre:'Códigos de la precarga',listos:'códigos completos',nuevoAlFinal:true,
    activo:function(){var f=$('movFormularioOperacionLog'),m=$('modalIngresoPrecargaLog');return !!(f&&m&&m.classList.contains('show')&&f.classList.contains('mov-ingreso-precarga')&&m.contains(f));},
    lugar:function(){var b=$('contenedorGridItems');return b&&{padre:b.parentNode,antes:b};},
    items:gruposPrecarga,
    modo:function(on){var b=$('contenedorGridItems');if(b)b.classList.toggle('t24rt-on',on);},
    alFrente:function(x){// abre sus posiciones, como si se tocara el código (no mientras se escribe el código)
      var a=document.activeElement,b=$('contenedorGridItems');if(!b.dataset.v4modo||(a&&a.classList&&a.classList.contains('txtLogCodigoItem')))return;
      if(x.boton&&x.boton.getAttribute('aria-expanded')==='false')x.boton.click();}});
  // Al enviar se muestra todo: si falta algo en otro código, se ve y se puede corregir.
  document.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('#btnGuardarLog')&&rPre.el)rPre.soltar();},true);

  // ---------- 2) RETIROS MANUALES: pendientes de carga ----------
  function ret(){try{return typeof RET_ESTADO_!=='undefined'?RET_ESTADO_:null;}catch(e){return null;}}
  rotor({id:'retiros',nombre:'Retiros pendientes',listos:'listos para cerrar',
    activo:function(){var r=ret();return activa('sec-retiros')&&!!r&&r.filtro==='PENDIENTE';},
    lugar:function(){var b=$('retLista');return b&&{padre:b.parentNode,antes:b};},
    items:function(){return lista(document.querySelectorAll('#retLista>.ret-sol.PENDIENTE')).map(function(s){
      var c=s.querySelectorAll('.ret-sol-pie .ret-campo input'),rem=String(c[0]&&c[0].value||'').trim(),baja=String(c[1]&&c[1].value||'').trim(),q=s.querySelector('.ret-quien'),n=q&&q.querySelector('.ret-nueva'),nom=String(q&&q.textContent||''),m=lista(s.querySelectorAll('.text-end .ret-meta')).map(function(x){return x.textContent.trim();}),pr=s.querySelectorAll('.ret-linea').length;
      if(n)nom=nom.slice(0,nom.length-n.textContent.length);
      return {k:s.querySelector('.ret-sol-cab').textContent.replace('NUEVA',''),tit:nom.trim()||'Sin nombre',sub:(m[0]||'')+' · '+pr+(pr===1?' producto':' productos'),ok:!!rem,txt:!c.length?'Pendiente':rem?(baja?'✓ Remito y baja':'✓ Con remito · sin baja'):'Falta el remito',nodos:[s]};});}
  });

  // ---------- 3) REVISIONES: recuento código por código ----------
  var layoutRec={dep:'',ts:0,arts:null,pidiendo:false};
  function artsLocales(R){
    var P=window.T24Paneles,d='';try{d=String(invDepositoActivo()||'').trim().toUpperCase();}catch(e){}
    if(!P||!P.datos||!d)return null;
    if(layoutRec.dep===d&&layoutRec.arts&&Date.now()-layoutRec.ts<5000)return layoutRec.arts;
    if(!layoutRec.pidiendo){layoutRec.pidiendo=true;P.datos.layoutDe(d).then(function(l){layoutRec={dep:d,ts:Date.now(),arts:P.datos.plano(l,d).arts,pidiendo:false};R.pintar();},function(){layoutRec.pidiendo=false;});}
    return layoutRec.dep===d?layoutRec.arts:null;
  }
  function chk(c){return lista(document.querySelectorAll('#invRevTrabajo .inv-rev-check')).filter(function(x){return x.value===c;})[0];}
  rotor({id:'recuentos',nombre:'Códigos para recontar',listos:'códigos marcados',
    activo:function(){return activa('sec-revisiones-inventario')&&!!document.querySelector('#invRevTrabajo .inv-rev-check');},
    lugar:function(){var c=document.querySelector('#invRevTrabajo .inv-rev-check'),b=c&&c.closest('.border.rounded');return b&&{padre:b.parentNode,antes:b};},
    items:function(){return lista(document.querySelectorAll('#invRevTrabajo .inv-rev-check')).map(function(c){var l=c.closest('label'),t=String(l.textContent||'').trim();return {k:c.value,tit:c.value,sub:t.replace(/^[^·]*·\s*/,''),ok:c.checked,txt:c.checked?'✓ Marcado':'Falta contar',nodos:[l]};});},
    extra:function(x,box,R){
      var a=artsLocales(R),h='';
      if(a){var m=a.filter(function(y){return y.cod===x.k;}),p=m.reduce(function(s,y){return s+y.pallets;},0);
        h=m.length?'<b>En el layout: '+p.toLocaleString('es-AR')+' pallets en '+m.length+(m.length===1?' lugar':' lugares')+'</b><br>'+m.slice(0,8).map(function(y){return E(y.pos)+' ('+y.pallets.toLocaleString('es-AR')+' plt'+(y.vto?', '+E(y.vto):'')+')';}).join(' · ')+(m.length>8?' · y '+(m.length-8)+' más':''):'<b>No está en el layout guardado.</b>';}
      h+='<div class="rt-bot"><button type="button" data-a="rev">📌 Revisar este código</button><button type="button" class="pri" data-a="marcar">'+(x.ok?'↩ Desmarcar':'☑️ Marcar y seguir')+'</button></div>';
      if(!poner(box,h)&&box.__k===x.k)return;box.__k=x.k;
      box.querySelector('[data-a="marcar"]').onclick=function(){var c=chk(x.k);if(!c)return;c.checked=!c.checked;invRevisionActualizarSeleccion_();
        if(c.checked){var t=lista(document.querySelectorAll('#invRevTrabajo .inv-rev-check')),i=t.indexOf(c);for(var q=1;q<t.length;q++){var j=(i+q)%t.length;if(!t[j].checked)return R.ir(j);}}R.pintar();};
      // Usa el botón de siempre "Revisar seleccionados" con este código solo, y deja las marcas como estaban.
      box.querySelector('[data-a="rev"]').onclick=function(){var t=lista(document.querySelectorAll('#invRevTrabajo .inv-rev-check')),antes=t.map(function(c){return c.checked;});
        t.forEach(function(c){c.checked=c.value===x.k;});try{invRevisionRevisarSeleccionados_();}finally{t.forEach(function(c,i){c.checked=antes[i];});invRevisionActualizarSeleccion_();}};
    }});

  // ---------- Cuándo se dibuja ----------
  var pend=false;function pronto(){if(pend)return;pend=true;requestAnimationFrame(function(){pend=false;ROT.forEach(function(r){try{r.pintar();}catch(e){console.warn('Rotor '+r.cfg.id,e);}});});}
  ['input','change','click'].forEach(function(t){document.addEventListener(t,function(e){if(e.target.closest&&e.target.closest('#modalIngresoPrecargaLog,#sec-retiros,#sec-revisiones-inventario'))setTimeout(pronto,30);},true);});
  document.addEventListener('shown.bs.modal',pronto);document.addEventListener('hidden.bs.modal',pronto);
  setInterval(function(){if(!document.hidden&&(ROT.some(function(r){return r.el;})||(moderna()&&ROT.some(function(r){return r.cfg.activo();}))))pronto();},700);
  window.addEventListener('resize',pronto);
  window.T24Rotor={crear:rotor,pintar:pronto,lista:ROT};
})();

