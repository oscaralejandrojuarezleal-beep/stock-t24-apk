
(function(){
  function E(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function permitido(){return !!(window.t24PruebaDtPermitido_&&t24PruebaDtPermitido_());}
  function maestro(){try{return typeof diLeerMaestroLocal_==='function'?diLeerMaestroLocal_():JSON.parse(localStorage.getItem('baseDatosMaestro')||'{}');}catch(e){return {};}}
  function desc(cod){var m=maestro()[String(cod||'').trim()];return m?String(m.descripcion||m.DESCRIPCION||'').replace(/\s*\[[^\]]*\]\s*$/,''):'';}
  function fmtVto(el){var d=String(el.value||'').replace(/\D/g,'').slice(0,6),o=d;if(d.length>4)o=d.slice(0,2)+'/'+d.slice(2,4)+'/'+d.slice(4);else if(d.length>2)o=d.slice(0,2)+'/'+d.slice(2);el.value=o;}
  function vtoOk(v){var m=String(v||'').match(/^(\d{2})\/(\d{2})\/(\d{2})$/);if(!m)return false;var d=+m[1],mo=+m[2];return d>=1&&d<=31&&mo>=1&&mo<=12;}
  var R={dt:'',unidad:'PAL',grupos:[]};
  function linHtml(){return '<div class="t24ri-lin"><div><label>CANT.</label><input class="cant" inputmode="decimal" autocomplete="off"></div><div><label>VENCIMIENTO</label><input class="vto" inputmode="numeric" maxlength="8" placeholder="dd/mm/aa" autocomplete="off"></div><button type="button" class="t24ri-x quitarLin" title="Quitar este vencimiento">✕</button></div>';}
  function grupo(lista){
    var g=document.createElement('div');g.className='t24ri-grupo';
    g.innerHTML='<div class="cab"><div><label>CÓDIGO</label><input class="cod" inputmode="numeric" autocomplete="off"><div class="desc"></div></div><button type="button" class="t24ri-x quitarGrupo" title="Quitar este código">🗑</button></div><div class="lins">'+linHtml()+'</div><button type="button" class="t24ri-mas masVto">+ vto (mismo código)</button>';
    lista.appendChild(g);g.querySelector('.cod').focus();return g;
  }
  function validar(f){
    var dt=String(f.querySelector('#t24riDt').value||'').trim(),ok=!!dt,lineas=0,total=0,mal=0;
    f.querySelectorAll('.t24ri-grupo').forEach(function(g){
      var ci=g.querySelector('.cod'),c=String(ci.value||'').trim(),d=desc(c),de=g.querySelector('.desc');
      de.textContent=c?(d||'⚠ Código no encontrado en el maestro'):'';de.classList.toggle('mal',!!c&&!d);
      if(!c||!d)mal++;
      g.querySelectorAll('.t24ri-lin').forEach(function(l){var q=Number(String(l.querySelector('.cant').value||'').replace(',','.'))||0,vi=l.querySelector('.vto'),vv=vtoOk(vi.value);
        vi.classList.toggle('mal',!!vi.value&&!vv);if(q<=0||!vv)mal++;else{lineas++;total+=q;}});
    });
    var r=f.querySelector('.t24ri-res');r.textContent=(dt?'DT '+dt:'Falta la DT')+' · '+lineas+' línea'+(lineas===1?'':'s')+' · '+(Math.round(total*100)/100)+' '+(R.unidad==='PAL'?'pallets':'bultos')+(mal?' · completá código, cantidad y vencimiento en todas':'');
    var dtRep=(dt&&window.t24RotorDtExiste_)?t24RotorDtExiste_(dt):[];if(window.t24RotorDtAviso_)t24RotorDtAviso_(f.querySelector('#t24riDt'),'t24riDtAviso',dtRep);if(dtRep.length)r.textContent+=' · la DT ya está cargada';
    f.querySelector('#t24riSeguir').disabled=!ok||mal>0||!lineas||dtRep.length>0;
  }
  function abrir(){
    if(!permitido())return;
    var f=document.createElement('div');f.className='t24ri-fondo';
    f.innerHTML='<div class="t24ri-caja" role="dialog" aria-modal="true"><h3>🎯 Ingreso rotor · Paso 1</h3><div class="t24ri-cuerpo">'+
      '<div class="t24ri-dt"><label>DT (obligatoria)</label><input id="t24riDt" inputmode="numeric" autocomplete="off" placeholder="Número de DT"></div>'+
      '<div class="t24ri-dt"><label>PATENTE (opcional)</label><input id="t24riPat" autocomplete="off" autocapitalize="characters" style="text-transform:uppercase" placeholder="Si la sabés"></div>'+
      '<div><label>CANTIDAD EN</label><select id="t24riUni" style="max-width:180px"><option value="PAL">Pallets</option><option value="BUL">Bultos</option></select></div>'+
      '<div class="t24ri-lista"></div><button type="button" class="t24ri-mas" id="t24riMasCod">+ código</button>'+
      '<div style="font-size:.74rem;opacity:.75">Vencimiento con 2 dígitos: 150626 → 15/06/26. Mismo código con otro vencimiento: "+ vto". Otro producto: "+ código". OL y origen se completan después.</div>'+
      '</div><div class="t24ri-pie"><span class="t24ri-res"></span><span style="display:flex;gap:8px"><button type="button" class="sec" id="t24riNo">Cancelar</button><button type="button" class="pri" id="t24riSeguir" disabled>Seguir →</button></span></div></div>';
    document.body.appendChild(f);
    window.T24_RI_ACTIVO_=true;
    f.querySelector('#t24riDt').addEventListener('input',function(){if(window.t24DtEscribe_)t24DtEscribe_(this);});
    f.querySelector('#t24riDt').addEventListener('change',function(){if(window.t24DtAdelantar_)t24DtAdelantar_(this);});
    var lista=f.querySelector('.t24ri-lista');grupo(lista);f.querySelector('#t24riDt').focus();
    f.addEventListener('input',function(e){var t=e.target;if(t.id==='t24riDt'||t.classList.contains('cod'))t.value=String(t.value||'').replace(/\D/g,'');if(t.classList.contains('vto'))fmtVto(t);if(t.classList.contains('cant'))t.value=String(t.value||'').replace(/[^\d.,]/g,'');validar(f);});
    f.querySelector('#t24riUni').onchange=function(){R.unidad=this.value;validar(f);};
    f.addEventListener('click',function(e){var t=e.target;
      if(t.id==='t24riMasCod'){grupo(lista);validar(f);}
      else if(t.classList.contains('masVto')){var ls=t.parentNode.querySelector('.lins');ls.insertAdjacentHTML('beforeend',linHtml());ls.lastElementChild.querySelector('.cant').focus();validar(f);}
      else if(t.classList.contains('quitarLin')){var ls2=t.closest('.lins');if(ls2.children.length>1)t.closest('.t24ri-lin').remove();validar(f);}
      else if(t.classList.contains('quitarGrupo')){if(lista.children.length>1)t.closest('.t24ri-grupo').remove();validar(f);}
      else if(t.id==='t24riNo'||t===f){window.T24_RI_ACTIVO_=false;f.remove();if(window.t24DtSoltar_)t24DtSoltar_();}
      else if(t.id==='t24riSeguir'&&!t.disabled&&window.t24DtReservar_&&!t.dataset.dtOk){
        t24DtReservar_(f.querySelector('#t24riDt'),t).then(function(ok){if(!ok||!document.contains(t))return;t.dataset.dtOk='1';t.click();delete t.dataset.dtOk;});
      }
      else if(t.id==='t24riSeguir'&&!t.disabled){
        R.dt=String(f.querySelector('#t24riDt').value||'').trim();R.pat=String(f.querySelector('#t24riPat').value||'').trim().toUpperCase();R.unidad=f.querySelector('#t24riUni').value;R.grupos=[];
        f.querySelectorAll('.t24ri-grupo').forEach(function(g){var c=String(g.querySelector('.cod').value||'').trim();g.querySelectorAll('.t24ri-lin').forEach(function(l){R.grupos.push({codigo:c,cant:Number(String(l.querySelector('.cant').value||'').replace(',','.'))||0,vto:l.querySelector('.vto').value});});});
        f.remove();cargarEnPrecarga();
      }});
    validar(f);
  }
  function poner(el,v){if(!el)return;el.value=v;try{el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}catch(e){}}
  async function cargarEnPrecarga(){
    try{if(String((document.getElementById('cmbTipoMov')||{}).value||'')!=='INGRESO'&&typeof seleccionarTipoMovimientoLogistica_==='function')seleccionarTipoMovimientoLogistica_('INGRESO');}catch(e){}
    try{await movAbrirModalIngreso_('PRECARGA');}catch(e){}
    // Si cierra la precarga sin guardar, la DT vuelve a quedar libre (si la guardó, ya figura en los viajes y no se toca).
    var cer=window.movCerrarModalIngreso_;
    if(typeof cer==='function'&&!cer.__t24dt){var w=function(){var s=cer.apply(this,arguments);if(window.t24DtSoltar_)setTimeout(window.t24DtSoltar_,1500);return s;};w.__t24dt=true;window.movCerrarModalIngreso_=w;}
    var form=document.getElementById('movFormularioOperacionLog');if(!form||form.dataset.modoIngreso!=='PRECARGA')return;
    poner(document.getElementById('txtDt'),R.dt);
    poner(document.getElementById('txtPatente'),R.pat||'');
    var cont=document.getElementById('contenedorGridItems');
    R.grupos.forEach(function(l,i){
      var filas=cont.querySelectorAll('.card-item-logistica');var fila=filas[i];
      if(!fila){agregarFilaArticulo();filas=cont.querySelectorAll('.card-item-logistica');fila=filas[filas.length-1];}
      poner(fila.querySelector('.txtLogCodigoItem'),l.codigo);
      poner(fila.querySelector('.txtLogVtoItem'),l.vto);
      poner(fila.querySelector(R.unidad==='PAL'?'.txtLogPalletsItem':'.txtLogBultosItem'),String(l.cant));
    });
    montarControl();
  }
  // Control por código arriba de la precarga: remito (paso 1) contra lo cargado en las líneas
  function montarControl(){
    var form=document.getElementById('movFormularioOperacionLog'),cont=document.getElementById('contenedorGridItems');if(!form||!cont)return;
    var c=document.getElementById('t24riCtrl');if(!c){c=document.createElement('div');c.id='t24riCtrl';c.className='t24ri-ctrl';cont.parentNode.insertBefore(c,cont);}
    pintarControl();
  }
  function pintarControl(){
    var c=document.getElementById('t24riCtrl');if(!c||!R.grupos.length)return;
    var form=document.getElementById('movFormularioOperacionLog');if(!form||form.dataset.modoIngreso!=='PRECARGA'||!document.contains(c)){return;}
    var rem={},car={},sel=R.unidad==='PAL'?'.txtLogPalletsItem':'.txtLogBultosItem';
    R.grupos.forEach(function(l){var k=l.codigo+'|'+l.vto;rem[k]=(rem[k]||0)+l.cant;});
    document.querySelectorAll('#contenedorGridItems .card-item-logistica').forEach(function(fi){var cod=String((fi.querySelector('.txtLogCodigoItem')||{}).value||'').trim(),v=String((fi.querySelector('.txtLogVtoItem')||{}).value||'').trim(),q=Number(String((fi.querySelector(sel)||{}).value||'').replace(',','.'))||0;if(cod){var k=cod+'|'+v;car[k]=(car[k]||0)+q;}});
    var claves=Object.keys(rem).concat(Object.keys(car).filter(function(k){return !(k in rem);}));
    var u=R.unidad==='PAL'?'pal':'bul';
    c.innerHTML='<b>🎯 Control del remito · DT '+E(R.dt)+'</b>'+claves.map(function(k){var a=rem[k]||0,b=car[k]||0,p=k.split('|'),ok=Math.abs(a-b)<1e-9;
      return '<div class="f '+(ok?'ok':'na')+'"><span><b>'+E(p[0])+'</b> · '+E(desc(p[0])||'')+' · vto '+E(p[1]||'—')+'</span><span>'+(ok?'✅ '+b+' '+u:(b<a?'faltan '+(Math.round((a-b)*100)/100):'sobran '+(Math.round((b-a)*100)/100))+' '+u+' ('+b+' de '+a+')')+'</span></div>';}).join('');
  }
  setInterval(function(){try{pintarControl();}catch(e){}},1200);
  function boton(){
    var panel=document.getElementById('movPanelIngresoLog');if(!panel)return;
    var b=document.getElementById('t24riBoton');
    if(!permitido()){if(b)b.remove();return;}
    if(b)return;
    b=document.createElement('button');b.type='button';b.id='t24riBoton';b.className='btn btn-outline-primary w-100 py-3 fw-bold mt-2';
    b.innerHTML='🎯 INGRESO ROTOR · nuevo, a prueba';b.onclick=abrir;
    var grid=panel.querySelector('.d-grid')||panel;grid.appendChild(b);
  }
  setInterval(function(){try{boton();}catch(e){}},1500);
  window.t24RotorIngresoAbrir_=abrir;
})();

