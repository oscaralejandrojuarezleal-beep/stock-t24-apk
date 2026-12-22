
// roturas-derrame-salidas — Derrame: Excel histórico + salidas a derrame (viajes / box por mes) + tarjeta en KPIs.
// Servidor: roturas-derrame-salidas-servidor. Se incluye desde estilos-roturas-derrame.
var RDS_ESTADO_={respuesta:null,anio:new Date().getFullYear()};
var RDS_MESES_=['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

function rdsCtx_(){return typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null;}
function rdsEsAdmin_(){return String(typeof usuarioActivo!=='undefined'&&usuarioActivo&&usuarioActivo.clave||'').toUpperCase()==='ADMIN';}
function rdsDep_(){return typeof rdDepositoActivo_==='function'?rdDepositoActivo_():(typeof obtenerDepositoActivo==='function'?obtenerDepositoActivo():'CAMPANA');}
function rdsUsuario_(){return typeof rdUsuarioActivo_==='function'?rdUsuarioActivo_():'';}
function rdsEsc_(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c];});}
function rdsNum_(n){return Number(n||0).toLocaleString('es-AR',{maximumFractionDigits:2});}
function rdsDdmm_(iso){var m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:String(iso||'');}
function rdsAviso_(t,tipo){var e=document.getElementById('rdsEstado');if(!e)return;e.className='small mt-2'+(t?' alert alert-'+(tipo||'light')+' border py-2 mb-0':'');e.textContent=t||'';}
function rdsRun_(fn,req,ok,mal){
 if(typeof google==='undefined'||!google.script||!google.script.run){(mal||function(){})('Necesitás conexión.');return;}
 google.script.run.withSuccessHandler(ok).withFailureHandler(function(x){(mal||function(){})(String(x&&x.message||x));})[fn](req);
}
function rdsDescargar_(r){
 if(typeof movIeDescargarBase64_==='function'){movIeDescargarBase64_(r.base64,r.mimeType,r.nombreArchivo);return;}
 var bin=atob(r.base64),b=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);
 var url=URL.createObjectURL(new Blob([b],{type:r.mimeType})),a=document.createElement('a');a.href=url;a.download=r.nombreArchivo;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},4000);
}

/* ----------------------------------------------------------- panel dentro de Derrame */
function rdsInstalar_(n){
 var mod=document.getElementById('rdUiModulo');
 if(!mod){if((n||0)<80)setTimeout(function(){rdsInstalar_((n||0)+1);},500);return;}
 // "Marcar Derrame enviado" ahora guarda también la foto de lo que se ve en pantalla.
 if(window.rdMarcarEnviados!==rdsMarcarEnviados_)window.rdMarcarEnviados=rdsMarcarEnviados_;
 if(document.getElementById('rdsPanel'))return;
 var anio=new Date().getFullYear(),opts='';for(var a=anio;a>=2024;a--)opts+='<option value="'+a+'">'+a+'</option>';
 var p=document.createElement('details');p.id='rdsPanel';p.className='card shadow-sm border-0 mb-3';
 p.innerHTML='<summary class="card-body py-2 fw-bold" style="cursor:pointer;">📦 Histórico y salidas a derrame</summary>'+
  '<div class="card-body pt-0">'+
  '<div class="row g-2 align-items-end">'+
   '<div class="col-4 col-md-2"><label class="form-label small fw-bold">Año</label><select id="rdsAnio" class="form-select form-select-sm" onchange="rdsConsultar_(false)">'+opts+'</select></div>'+
   '<div class="col-8 col-md-4"><button id="rdsBtnExcel" type="button" class="btn btn-outline-success btn-sm fw-bold w-100" onclick="rdsExcel_()">⬇️ Excel del año (detalle + histórico)</button></div>'+
   '<div class="col-12 col-md-3"><button type="button" class="btn btn-outline-primary btn-sm w-100" onclick="rdsConsultar_(true)">🔄 Releer SAP</button></div>'+
  '</div>'+
  '<div class="form-text">Elegí el año. Tocá el <b>Box</b> para corregirlo y tocá cada salida para ver o cambiar destino, fecha y cantidades. El Excel trae lo del año elegido: hoja DETALLE (con la fecha de salida) y hoja HISTORICO (esta misma tabla).</div>'+
  '<div id="rdsEstado" class="small mt-2"></div>'+
  '<div id="rdsMeses" class="mt-2"></div>'+
  '<div id="rdsAdminForm"></div>'+
  '<div id="rdsViajes" class="mt-2"></div></div>';
 var primera=mod.querySelector('.card');
 if(primera&&primera.nextSibling)mod.insertBefore(p,primera.nextSibling);else mod.appendChild(p);
 p.addEventListener('toggle',function(){if(!p.open)return;rdsFormAdmin_();if(!RDS_ESTADO_.respuesta)rdsConsultar_(false);});
}

function rdsFormAdmin_(){
 var c=document.getElementById('rdsAdminForm');if(!c||c.dataset.listo==='1'||!rdsEsAdmin_())return;
 c.dataset.listo='1';
 c.innerHTML='<details class="border rounded bg-light p-2 mt-2"><summary class="small fw-bold" style="cursor:pointer">➕ Cargar salida a mano (lo de antes de la app o un viaje que no figure)</summary><div class="row g-2 align-items-end mt-1">'+
   '<div class="col-6 col-md-3"><label class="form-label small">Fecha</label><input id="rdsManFecha" type="date" class="form-control form-control-sm"></div>'+
   '<div class="col-3 col-md-2"><label class="form-label small">Viajes</label><input id="rdsManViajes" type="number" min="1" step="1" value="1" class="form-control form-control-sm"></div>'+
   '<div class="col-3 col-md-2"><label class="form-label small">Box</label><input id="rdsManBox" type="number" min="0" step="1" class="form-control form-control-sm"></div>'+
   '<div class="col-8 col-md-3"><label class="form-label small">Observación</label><input id="rdsManObs" class="form-control form-control-sm" maxlength="120"></div>'+
   '<div class="col-4 col-md-2"><button type="button" class="btn btn-primary btn-sm w-100" onclick="rdsManualGuardar_()">Guardar</button><input id="rdsManId" type="hidden"></div>'+
  '</div></details>';
}

function rdsExcel_(){
 var ctx=rdsCtx_();if(!ctx){rdsAviso_('Falta la sesión.','danger');return;}
 var b=document.getElementById('rdsBtnExcel');if(b){b.disabled=true;b.textContent='Armando...';}
 rdsAviso_('Armando el histórico de derrame...','info');
 var fin=function(){if(b){b.disabled=false;b.textContent='⬇️ Excel del año (detalle + histórico)';}};
 rdsRun_('rdsHistoricoExcelApp',{ctx:ctx,deposito:rdsDep_(),anio:Number(document.getElementById('rdsAnio')&&document.getElementById('rdsAnio').value)||new Date().getFullYear()},function(r){
  fin();if(!r||r.status!=='OK'||!r.base64){rdsAviso_(r&&r.message||'No se pudo generar.','warning');return;}
  try{rdsDescargar_(r);rdsAviso_(r.message+' Descargado: '+r.nombreArchivo,'success');}catch(x){rdsAviso_('No se pudo descargar: '+x.message,'danger');}
 },function(m){fin();rdsAviso_('Error: '+m,'danger');});
}

function rdsConsultar_(releerSap){
 var ctx=rdsCtx_();if(!ctx)return;
 var anio=Number(document.getElementById('rdsAnio')&&document.getElementById('rdsAnio').value)||new Date().getFullYear();
 rdsAviso_(releerSap?'Releyendo SAP (BOX DERRAME)...':'Consultando salidas a derrame...','info');
 rdsRun_('rdsSalidasApp',{ctx:ctx,deposito:rdsDep_(),anio:anio,actualizarSap:releerSap===true},function(r){
  if(!r||r.status!=='OK'){rdsAviso_(r&&r.message||'No se pudo consultar.','danger');return;}
  RDS_ESTADO_.respuesta=r;rdsAviso_((r.sapAviso?r.sapAviso+' · ':'')+'SAP leído '+(r.sapCalculado?new Date(r.sapCalculado).toLocaleString('es-AR'):'-')+'.','light');
  rdsRenderPanel_(r);
 },function(m){rdsAviso_('Error: '+m,'danger');});
}

function rdsRenderMesesHtml_(r){
 var h='<div class="table-responsive"><table class="table table-sm table-bordered small mb-1 bg-white text-center"><thead class="table-light"><tr><th class="text-start">'+r.anio+'</th>';
 RDS_MESES_.forEach(function(m){h+='<th>'+m+'</th>';});h+='<th>Total</th></tr></thead><tbody><tr><td class="text-start fw-bold">Viajes</td>';
 r.meses.forEach(function(m){h+='<td>'+(m.viajes?m.viajes:'<span class="text-muted">-</span>')+'</td>';});
 h+='<td class="fw-bold">'+r.total.viajes+'</td></tr><tr><td class="text-start fw-bold">Box</td>';
 r.meses.forEach(function(m){h+='<td>'+(m.box?rdsNum_(m.box):(m.viajes?'':'<span class="text-muted">-</span>'))+(m.sinBox?' <span class="badge bg-warning text-dark" title="Viajes sin box: falta SAP o carga manual">'+m.sinBox+'?</span>':'')+'</td>';});
 return h+'<td class="fw-bold">'+rdsNum_(r.total.box)+'</td></tr></tbody></table></div>';
}

function rdsRenderPanel_(r){
 var cm=document.getElementById('rdsMeses');if(cm)cm.innerHTML=rdsRenderMesesHtml_(r);
 var cv=document.getElementById('rdsViajes');if(!cv)return;
 var adm=rdsEsAdmin_(),col={'SAP':'bg-success','T24 SIN SAP':'bg-info text-dark','MANUAL':'bg-primary','APP SIN SAP':'bg-warning text-dark'};
 var lista=(r.viajes||[]).filter(function(v){return String(v.fecha).slice(0,4)===String(r.anio);});
 if(!lista.length){cv.innerHTML='<div class="small text-muted">Sin salidas a derrame en '+r.anio+'.</div>';return;}
 var h='<div class="table-responsive"><table class="table table-sm table-bordered small mb-0 bg-white"><thead class="table-light"><tr><th>Fecha</th><th>Origen</th><th class="text-end">Box</th><th>Referencia</th><th>Detalle de la app (hasta esa fecha)</th>'+(adm?'<th></th>':'')+'</tr></thead><tbody>';
 lista.forEach(function(v){
  var det=(v.detalle||[]).map(function(d){return rdsDetLinea_(v,d);}).join('');
  if(v.t24)det=(det?det+'<br>':'')+'<span class="text-muted">T24 '+rdsDdmm_(v.t24.fecha)+': '+rdsNum_(v.t24.box)+' box'+(v.t24.dt?' · DT '+rdsEsc_(v.t24.dt):'')+'</span>';
  var acc='';
  if(adm){
   if(v.origen==='MANUAL')acc='<button class="btn btn-link btn-sm p-0 me-2" onclick="rdsManualEditar_(\''+rdsEsc_(v.id)+'\')">Editar</button><button class="btn btn-link btn-sm p-0 text-danger" onclick="rdsManualBorrar_(\''+rdsEsc_(v.id)+'\')">Borrar</button>';
   else acc=v.ignorado?'<button class="btn btn-link btn-sm p-0" onclick="rdsIgnorar_(\''+rdsEsc_(v.clave)+'\',false)">Volver a contar</button>':'<button class="btn btn-link btn-sm p-0 text-danger" onclick="rdsIgnorar_(\''+rdsEsc_(v.clave)+'\',true)">No contar</button>';
  }
  h+='<tr'+(v.ignorado?' class="text-decoration-line-through text-muted"':'')+'><td>'+rdsDdmm_(v.fecha)+'</td><td><span class="badge '+(col[v.origen]||'bg-secondary')+'">'+rdsEsc_(v.origen)+'</span>'+(v.viajes>1?' ×'+v.viajes:'')+'</td><td class="text-end text-nowrap">'+rdsBoxCelda_(v,adm)+'</td><td>'+rdsEsc_(v.referencia||'')+'</td><td>'+(det||'<span class="text-muted">-</span>')+'</td>'+(adm?'<td class="text-nowrap">'+acc+'</td>':'')+'</tr>';
 });
 cv.innerHTML=h+'</tbody></table></div><div class="form-text">SAP manda. Lo marcado en la app se pega al viaje SAP anterior más cercano (hasta 7 días). "APP SIN SAP" = se marcó en la app pero todavía no aparece la salida de BOX DERRAME en SAP.</div>';
}

function rdsEditar_(req,msg){
 var ctx=rdsCtx_();if(!ctx)return;req.ctx=ctx;req.usuario=rdsUsuario_();
 rdsRun_('rdsEditarSalidaApp',req,function(r){if(!r||r.status!=='OK'){rdsAviso_(r&&r.message||'No se pudo guardar.','danger');return;}rdsAviso_(msg||'Guardado.','success');RDS_KPI_.clave='';rdsConsultar_(false);},function(m){rdsAviso_('Error: '+m,'danger');});
}
function rdsManualGuardar_(){
 var id=document.getElementById('rdsManId').value,f=document.getElementById('rdsManFecha').value,box=document.getElementById('rdsManBox').value;
 if(!f||box===''){rdsAviso_('Completá fecha y box.','warning');return;}
 rdsEditar_({accion:id?'editar':'agregar',id:id,deposito:rdsDep_(),fecha:f,box:Number(box),viajes:Number(document.getElementById('rdsManViajes').value)||1,obs:document.getElementById('rdsManObs').value},'Salida guardada.');
 ['rdsManId','rdsManFecha','rdsManBox','rdsManObs'].forEach(function(k){document.getElementById(k).value='';});document.getElementById('rdsManViajes').value=1;
}
function rdsManualEditar_(id){
 var v=(RDS_ESTADO_.respuesta&&RDS_ESTADO_.respuesta.viajes||[]).find(function(x){return x.id===id;});if(!v)return;
 var dm=document.querySelector('#rdsAdminForm details');if(dm)dm.open=true;
 document.getElementById('rdsManId').value=v.id;document.getElementById('rdsManFecha').value=v.fecha;document.getElementById('rdsManBox').value=v.box;document.getElementById('rdsManViajes').value=v.viajes||1;document.getElementById('rdsManObs').value=v.referencia||'';
 rdsAviso_('Editando la carga del '+rdsDdmm_(v.fecha)+'. Cambiá y tocá Guardar.','info');
}
async function rdsManualBorrar_(id){
 if(typeof t24Confirmar==='function'&&!(await t24Confirmar('¿Borrar esta carga manual?')))return;
 rdsEditar_({accion:'borrar',id:id},'Carga borrada.');
}
function rdsIgnorar_(clave,ignorar){rdsEditar_({accion:ignorar?'ignorar':'restaurar',clave:clave},ignorar?'Ese viaje ya no se cuenta.':'Ese viaje vuelve a contarse.');}

/* ----------------------------------------------------------- Marcar Derrame enviado + foto */
function rdsFotoSeleccion_(){
 var porId={};((typeof rdUiRespuesta!=='undefined'&&rdUiRespuesta&&rdUiRespuesta.rows)||[]).forEach(function(f){porId[String(f.id)]=f;});
 var items=[];
 document.querySelectorAll('#rdUiTabla tr[data-id]').forEach(function(tr){
  var ch=tr.querySelector('.rd-seleccion');if(!ch||!ch.checked||tr.dataset.estado!=='ACTIVO')return;
  var f=porId[tr.dataset.id]||{},b=tr.querySelector('.rd-bultos'),t=tr.querySelector('.rd-tipo');
  items.push({id:tr.dataset.id,codigo:f.codigo,descripcion:f.descripcion,origen:f.origen,fecha:f.fecha,vencimiento:f.vencimiento,motivo:f.motivo,bultos:b?Number(b.value||0):Number(f.bultosReporte||0),tipo:t?t.value:f.tipoReporte,categoria:f.categoria||''});
 });
 return items;
}

// "Marcar Derrame enviado": pide a dónde fue (texto libre) y cuántos bultos salen de cada línea (por defecto, todo).
// Si sale todo, la línea se cierra; si sale una parte, se descuenta y el resto sigue en derrame.
// Origen = depósito activo de la app. El resto de los datos (SKU, descripción, vto, pallets) los completa el servidor.
async function rdsMarcarEnviados_(){
 var ids=typeof rdIdsSeleccionados_==='function'?rdIdsSeleccionados_('ACTIVO'):[];
 if(!ids.length){alert('Seleccioná al menos un registro activo.');return;}
 var items=rdsFotoSeleccion_();
 if(!items.length){alert('Seleccioná al menos un registro activo.');return;}
 rdsSalidaAbrir_(items);
}
function rdsSalidaAbrir_(items){
 var prev=document.getElementById('rdsSalidaModal');if(prev)prev.remove();
 var dep=rdDepositoActivo_(),otro=String(dep).toUpperCase().indexOf('ESCOBAR')>=0?'CAMPANA':'ESCOBAR 2',destinoSel=null;
 var m=document.createElement('div');m.id='rdsSalidaModal';
 m.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:2000;display:flex;align-items:center;justify-content:center;padding:12px;';
 var filas=items.map(function(x,i){var d=Math.max(0,Math.round(Number(x.bultos)||0));return '<tr><td class="text-nowrap">'+rdsEsc_(x.codigo)+'</td><td>'+rdsEsc_(x.descripcion||'')+'<div class="text-muted" style="font-size:.75em">Vto '+rdsEsc_(x.vencimiento||'-')+'</div></td><td class="text-end">'+rdsNum_(d)+'</td><td style="width:110px"><input type="number" min="0" max="'+d+'" step="1" class="form-control form-control-sm text-end rds-sal-b" data-i="'+i+'" value="'+d+'"></td></tr>';}).join('');
 m.innerHTML='<div class="bg-white rounded shadow p-3" style="max-width:720px;width:100%;max-height:90vh;overflow:auto;">'+
  '<h6 class="fw-bold mb-1">Salida de derrame · '+rdsEsc_(dep)+'</h6>'+
  '<div class="small text-muted mb-2">Indicá a dónde fue y cuántos bultos salen de cada línea. Si sale una parte, el resto queda en derrame.</div>'+
  '<label class="form-label small fw-bold mb-1">Destino</label>'+
  '<div class="d-flex flex-wrap gap-2 mb-2" id="rdsSalOpc"><button type="button" class="btn btn-outline-primary btn-sm fw-bold" data-d="'+rdsEsc_(otro)+'">🏭 '+rdsEsc_(otro==='ESCOBAR 2'?'Escobar 2':'Campana')+'</button><button type="button" class="btn btn-outline-secondary btn-sm fw-bold" data-d="">✍️ Otro</button></div>'+
  '<div id="rdsSalNotaDep" class="small text-primary mb-2 d-none">Se descuenta de '+rdsEsc_(dep)+' y entra al derrame de '+rdsEsc_(otro)+' como "Recibido de '+rdsEsc_(dep)+'".</div>'+
  '<input id="rdsSalDestino" class="form-control form-control-sm mb-2 d-none" maxlength="120" placeholder="¿A dónde fue? (cualquier destino)">'+
  '<div class="table-responsive"><table class="table table-sm table-bordered small mb-2"><thead class="table-light"><tr><th>SKU</th><th>Descripción</th><th class="text-end">En derrame</th><th class="text-end">Sale</th></tr></thead><tbody>'+filas+'</tbody></table></div>'+
  '<div id="rdsSalAviso" class="small text-danger mb-2"></div>'+
  '<div class="d-flex justify-content-end gap-2"><button type="button" class="btn btn-outline-secondary btn-sm" id="rdsSalCancelar">Cancelar</button><button type="button" class="btn btn-danger btn-sm fw-bold" id="rdsSalOk">Registrar salida</button></div></div>';
 document.body.appendChild(m);
 var cerrar=function(){m.remove();};
 document.getElementById('rdsSalCancelar').onclick=cerrar;
 m.addEventListener('click',function(ev){if(ev.target===m)cerrar();});
 // Destino: el otro depósito (botón) u "Otro" con texto libre.
 m.querySelectorAll('#rdsSalOpc button').forEach(function(bt){bt.onclick=function(){
  destinoSel=bt.dataset.d;m.querySelectorAll('#rdsSalOpc button').forEach(function(x){x.classList.toggle('active',x===bt);});
  var inp=document.getElementById('rdsSalDestino');inp.classList.toggle('d-none',!!destinoSel);document.getElementById('rdsSalNotaDep').classList.toggle('d-none',!destinoSel);
  if(!destinoSel)setTimeout(function(){inp.focus();},30);
 };});
 document.getElementById('rdsSalOk').onclick=function(){
  var av=document.getElementById('rdsSalAviso');
  if(destinoSel===null){av.textContent='Elegí el destino: '+(otro==='ESCOBAR 2'?'Escobar 2':'Campana')+' u Otro.';return;}
  var destino=destinoSel||String(document.getElementById('rdsSalDestino').value||'').trim();
  if(destino.length<2){av.textContent='Escribí a dónde fue.';return;}
  var envio=[],mal='';
  m.querySelectorAll('.rds-sal-b').forEach(function(inp){var x=items[Number(inp.dataset.i)],d=Math.round(Number(x.bultos)||0),v=Math.round(Number(inp.value)||0);if(v<0||v>d)mal=x.codigo+': sale más de lo que hay ('+d+').';if(v>0)envio.push({id:x.id,bultos:v});});
  if(mal){av.textContent=mal;return;}
  if(!envio.length){av.textContent='Indicá cuántos bultos salen en al menos una línea.';return;}
  var ctx=rdsCtx_();if(!ctx){av.textContent='Falta la sesión. Volvé a ingresar.';return;}
  var btn=this;btn.disabled=true;btn.textContent='Registrando...';
  rdEstadoUi_('Registrando salida de derrame...','warning');
  rdsRun_('rdsRegistrarSalidaDerrameApp',{ctx:ctx,deposito:dep,destino:destino,usuario:rdUsuarioActivo_(),items:envio},function(r){
   if(!r||r.status!=='OK'){btn.disabled=false;btn.textContent='Registrar salida';av.textContent=(r&&r.message)||'No se pudo registrar.';return;}
   cerrar();rdEstadoUi_(r.message,'success');RDS_ESTADO_.respuesta=null;RDS_KPI_.clave='';rdConsultarDerrame(false);
  },function(msg){btn.disabled=false;btn.textContent='Registrar salida';av.textContent='Error: '+msg;});
 };
}

/* ----------------------------------------------------------- tarjeta en KPIs */
var RDS_KPI_={clave:'',datos:null};
function rdsKpiPreparar_(){
 if(document.getElementById('kpisChartDerrame'))return true;
 var ref=document.getElementById('kpisColFefo')||(document.getElementById('kpisChartKxmil')&&document.getElementById('kpisChartKxmil').closest('.col-12'));
 if(!ref||!ref.parentNode)return false;
 var n=document.createElement('div');n.className='col-12 col-xl-6';n.id='kpisColDerrame';
 n.innerHTML="<div class='card border h-100'><div class='card-body'><h6 class='fw-bold'>Salidas a derrame · viajes y box por mes</h6><div class='kpis-chart'><canvas id='kpisChartDerrame'></canvas></div><div id='kpisDerrameNota' class='small text-muted mt-1'></div></div></div>";
 ref.parentNode.insertBefore(n,ref.nextSibling);return true;
}
function rdsKpiRender_(){
 if(!rdsKpiPreparar_())return;
 var dep=(document.getElementById('kpisDeposito')||{}).value||'CAMPANA',anio=Number((document.getElementById('kpisAnio')||{}).value)||new Date().getFullYear(),k=dep+'|'+anio;
 if(RDS_KPI_.clave===k&&RDS_KPI_.datos){rdsKpiDibujar_(RDS_KPI_.datos);return;}
 var ctx=rdsCtx_();if(!ctx)return;
 var nota=document.getElementById('kpisDerrameNota');if(nota)nota.textContent='Cargando salidas a derrame...';
 rdsRun_('rdsSalidasApp',{ctx:ctx,deposito:dep,anio:anio},function(r){if(!r||r.status!=='OK'){if(nota)nota.textContent=r&&r.message||'Sin datos de derrame.';return;}RDS_KPI_={clave:k,datos:r};rdsKpiDibujar_(r);},function(m){if(nota)nota.textContent='Derrame: '+m;});
}
function rdsKpiDibujar_(r){
 var c=document.getElementById('kpisChartDerrame');if(!c||typeof Chart==='undefined')return;
 if(typeof T24_KPIS_CHARTS_!=='undefined'&&T24_KPIS_CHARTS_.derrame){try{T24_KPIS_CHARTS_.derrame.destroy();}catch(e){}}
 var ch=new Chart(c.getContext('2d'),{type:'bar',data:{labels:RDS_MESES_,datasets:[
  {label:'Box',data:r.meses.map(function(m){return m.box||null;}),yAxisID:'y',borderRadius:6,maxBarThickness:30,backgroundColor:'rgba(13,110,253,0.75)'},
  {label:'Viajes',data:r.meses.map(function(m){return m.viajes||null;}),yAxisID:'y1',borderRadius:6,maxBarThickness:18,backgroundColor:'rgba(255,159,64,0.85)'}
 ]},plugins:typeof T24_KPIS_LABELS_PLUGIN_!=='undefined'?[T24_KPIS_LABELS_PLUGIN_]:[],options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom'},tooltip:{callbacks:{afterBody:function(it){var m=r.meses[it[0].dataIndex];return m&&m.sinBox?m.sinBox+' viaje(s) sin box (falta SAP)':'';}}}},scales:{y:{beginAtZero:true,title:{display:true,text:'Box'}},y1:{beginAtZero:true,position:'right',grid:{drawOnChartArea:false},ticks:{precision:0},title:{display:true,text:'Viajes'}}}}});
 if(typeof T24_KPIS_CHARTS_!=='undefined')T24_KPIS_CHARTS_.derrame=ch;
 var nota=document.getElementById('kpisDerrameNota'),sin=r.meses.reduce(function(s,m){return s+m.sinBox;},0);
 if(nota)nota.innerHTML='Año '+r.anio+': <b>'+r.total.viajes+'</b> viajes · <b>'+rdsNum_(r.total.box)+'</b> box'+(sin?' · <span class="text-warning">'+sin+' viaje(s) sin box</span>':'')+'. Los meses sin salida quedan vacíos. Se corrige desde Derrame → Histórico y salidas a derrame.';
}
function rdsKpiEnganchar_(n){
 if(typeof window.kpisRenderTodo_!=='function'){if((n||0)<80)setTimeout(function(){rdsKpiEnganchar_((n||0)+1);},500);return;}
 if(window.kpisRenderTodo_.__rds)return;
 var orig=window.kpisRenderTodo_;
 window.kpisRenderTodo_=function(){var x=orig.apply(this,arguments);try{rdsKpiRender_();}catch(e){console.warn('KPI derrame:',e);}return x;};
 window.kpisRenderTodo_.__rds=true;
}

(function(){var go=function(){rdsInstalar_(0);rdsKpiEnganchar_(0);};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else setTimeout(go,0);})();

