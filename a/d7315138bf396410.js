
(function(){
  var FALTA='FALTA INFO';
  function permitido(){
    try{if(typeof usuarioEsAdmin_==='function'&&usuarioEsAdmin_())return true;}catch(e){}
    var u=window.usuarioActivo||{};return /JOEL/i.test([u.nombre,u.usuario,u.clave,u.user].join(' '));
  }
  window.t24PruebaDtPermitido_=permitido;
  function vacio(v){v=String(v==null?'':v).trim().toUpperCase();return !v||v===FALTA||v==='-';}
  function faltan(v){var l=[];if(!v)return l;if(vacio(v.patente))l.push('patente');if(vacio(v.ol))l.push('OL');if(vacio(v.origenDestino))l.push('origen/destino');return l;}
  function dep(){try{return String(logViajeDepositoActual_()).trim().toUpperCase();}catch(e){return '';}}

  // 1) Ingreso / egreso del formulario: con la DT alcanza
  function envolverValidacion(){
    var o=window.validarCabeceraLogisticaManual_;if(typeof o!=='function'||o.__t24fi)return;
    var w=function(){
      if(permitido()){var dt=document.getElementById('txtDt');
        if(dt&&String(dt.value||'').trim())['txtOrigenDestino','txtOL','txtPatente'].forEach(function(id){var el=document.getElementById(id);if(el&&!String(el.value||'').trim())el.value=FALTA;});}
      return o.apply(this,arguments);};
    w.__t24fi=true;window.validarCabeceraLogisticaManual_=w;
  }
  // 2) Despacho (precarga de egreso, también la del rotor): DT sin patente
  function envolverDespacho(){
    var o=window.diGuardarTodo;if(typeof o!=='function'||o.__t24fi)return;
    var w=function(){
      if(permitido()){var dt=document.getElementById('diPlanDt'),pa=document.getElementById('diPlanPatente');
        if(dt&&String(dt.value||'').trim()&&pa&&!String(pa.value||'').trim())pa.value=FALTA;}
      return o.apply(this,arguments);};
    w.__t24fi=true;window.diGuardarTodo=w;
  }
  // Aviso debajo de la DT
  function notas(){
    if(!permitido())return;
    [['txtDt','t24fiNotaForm'],['diPlanDt','t24fiNotaDesp']].forEach(function(p){var el=document.getElementById(p[0]);if(!el||document.getElementById(p[1]))return;
      var n=document.createElement('div');n.id=p[1];n.className='t24-falta-nota';n.textContent='Prueba: con la DT y los productos alcanza. Lo que falte queda marcado para completar después.';
      (el.parentNode||el).appendChild(n);});
  }
  // 3) Viajes pendientes: marcar y completar
  function marcar(){
    if(!permitido())return;
    var d=dep();if(!d||typeof t24IELocalDetalle_!=='function')return;
    document.querySelectorAll('.t24-viaje-linea[data-viaje-id]').forEach(function(row){
      var id=row.getAttribute('data-viaje-id'),v=null;try{v=t24IELocalDetalle_(d,id);}catch(e){}
      var l=faltan(v),clave=l.join(',');if(row.dataset.t24fi===clave)return;row.dataset.t24fi=clave;
      row.classList.toggle('t24-viaje-falta',!!l.length);
      var b=row.querySelector('.t24-falta-badge'),bt=row.querySelector('.t24-falta-btn');
      if(!l.length){if(b)b.remove();if(bt)bt.remove();return;}
      if(!b){b=document.createElement('span');b.className='t24-falta-badge';var info=row.querySelector('.t24-vj-info');if(info)info.insertBefore(b,info.children[1]||null);}
      b.textContent='FALTA INFO: '+l.join(', ');b.title='Falta '+l.join(', ');
      if(!bt){bt=document.createElement('button');bt.type='button';bt.className='btn btn-sm px-2 t24-falta-btn';bt.textContent='📝 COMPLETAR INFO';
        bt.onclick=function(e){e.stopPropagation();e.preventDefault();completar(row.getAttribute('data-viaje-id'));};
        var acc=row.querySelector('.t24-vj-acc');if(acc)acc.insertBefore(bt,acc.firstChild);}
    });
  }
  function completar(id){
    var d=dep(),v=null;try{v=t24IELocalDetalle_(d,id);}catch(e){}
    if(!v){alert('No encuentro el viaje en este equipo.');return;}
    var val=function(x){return vacio(x)?'':String(x);};
    var f=document.createElement('div');f.className='t24fi-fondo';
    f.innerHTML='<div class="t24fi-caja" role="dialog" aria-modal="true"><h3>📝 Completar info · DT '+String(v.dt||'-').replace(/</g,'&lt;')+'</h3><div class="t24fi-cuerpo">'+
      '<label>PATENTE<input id="t24fiPat" autocomplete="off" value="'+val(v.patente).replace(/"/g,'&quot;')+'"></label>'+
      '<label>OL<input id="t24fiOl" autocomplete="off" value="'+val(v.ol).replace(/"/g,'&quot;')+'"></label>'+
      '<label>'+(String(v.tipo||'').toUpperCase()==='INGRESO'?'ORIGEN':'DESTINO')+'<input id="t24fiOri" autocomplete="off" value="'+val(v.origenDestino).replace(/"/g,'&quot;')+'"></label>'+
      '<div style="font-size:.74rem;opacity:.75">Podés completar solo lo que tengas: lo que quede vacío sigue marcado.</div></div>'+
      '<div class="t24fi-pie"><button type="button" class="sec" id="t24fiNo">Cancelar</button><button type="button" class="pri" id="t24fiSi">💾 Guardar info pendiente</button></div></div>';
    document.body.appendChild(f);
    f.querySelector('#t24fiNo').onclick=function(){f.remove();};
    f.addEventListener('click',function(e){if(e.target===f)f.remove();});
    f.querySelector('#t24fiSi').onclick=function(){
      var g=function(i){var x=String(f.querySelector(i).value||'').trim().toUpperCase();return x||FALTA;};
      // 28/12/2026: se parte del viaje como está AHORA (pudo confirmarse mientras se escribía), no de cuando se abrió el cartel
      var act=null;try{act=t24IELocalDetalle_(d,id);}catch(e){}
      var nuevo=Object.assign({},act||v,{patente:g('#t24fiPat'),ol:g('#t24fiOl'),origenDestino:g('#t24fiOri'),ultimaActualizacion:new Date().toLocaleString('es-AR')});
      if(typeof t24IELocalGuardar_!=='function'||!t24IELocalGuardar_(d,'CORRECCION_DATOS',nuevo))return;
      f.remove();try{if(typeof logViajesRefrescarAbiertos_==='function')logViajesRefrescarAbiertos_();}catch(e){}
      setTimeout(marcar,200);
    };
    setTimeout(function(){var i=f.querySelector('input');if(i)i.focus();},50);
  }
  window.t24FaltaInfoCompletar_=completar;
  // 4) Excel de ingresos/egresos: las celdas "FALTA INFO" salen vacías (se edita el archivo sin tocar formato ni columnas)
  // Se carga como módulo propio: la app ya tiene un cargador de módulos y la librería no quedaba a la vista como JSZip.
  function cargarZip(){if(window.T24JSZip_)return Promise.resolve();return fetch('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js').then(function(r){if(!r.ok)throw Error('jszip');return r.text();}).then(function(t){var m={exports:{}};new Function('module','exports','define',t)(m,m.exports,undefined);window.T24JSZip_=m.exports&&m.exports.loadAsync?m.exports:window.JSZip;if(!window.T24JSZip_)throw Error('jszip');});}
  function limpiarExcel(b64){
    return cargarZip().then(function(){return T24JSZip_.loadAsync(b64,{base64:true});}).then(function(z){
      var nombres=Object.keys(z.files).filter(function(n){return /^xl\/(sharedStrings|worksheets\/[^/]+)\.xml$/.test(n);}),cambio=false;
      return Promise.all(nombres.map(function(n){return z.file(n).async('string').then(function(t){
        var u=t.replace(/(<t(?:\s[^>]*)?>)\s*FALTA INFO\s*(<\/t>)/g,'$1$2');if(u!==t){cambio=true;z.file(n,u);}});})).then(function(){
        return cambio?z.generateAsync({type:'base64',compression:'DEFLATE'}):b64;});
    });
  }
  function envolverExcel(){
    var o=window.movIeDescargarBase64_;if(typeof o!=='function'||o.__t24fi)return;
    var w=function(b64,mime,nombre){var self=this;
      limpiarExcel(b64).then(function(n){o.call(self,n,mime,nombre);}).catch(function(){o.call(self,b64,mime,nombre);});};
    w.__t24fi=true;window.movIeDescargarBase64_=w;
  }
  setInterval(function(){try{envolverValidacion();envolverDespacho();envolverExcel();notas();marcar();}catch(e){}},1500);
})();

