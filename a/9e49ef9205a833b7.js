
// 14/11/2026 — Corregir envíos a derrame (solo admin): se elige el cierre de la lista, se le pone
// destino, fecha de salida, comentario y, si hace falta, la cantidad real de cada línea.
// Lo original no se pisa: la corrección se guarda aparte y se puede quitar.
function rdsCorrModal_(html){
 var prev=document.getElementById('rdsCorrModal');if(prev)prev.remove();
 var m=document.createElement('div');m.id='rdsCorrModal';
 m.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:2000;display:flex;align-items:center;justify-content:center;padding:10px;';
 m.innerHTML='<div class="bg-white rounded shadow p-3" style="max-width:640px;width:100%;max-height:92vh;overflow:auto;">'+html+'</div>';
 m.addEventListener('click',function(ev){if(ev.target===m)m.remove();});
 document.body.appendChild(m);return m;
}
function rdsFechaTxt_(iso){var p=String(iso||'').slice(0,10).split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:String(iso||'');}
function rdsCorregirEnviosAbrir_(){
 var dep=rdDepositoActivo_(),ctx=rdsCtx_();
 if(!ctx){alert('Falta la sesión. Volvé a ingresar.');return;}
 rdEstadoUi_('Buscando los envíos a derrame de '+dep+'...','warning');
 rdsRun_('rdsCorregirEnvioApp',{ctx:ctx,accion:'listar',deposito:dep},function(r){
  rdEstadoUi_('','light');
  if(!r||r.status!=='OK'){alert((r&&r.message)||'No se pudieron leer los envíos.');return;}
  var filas=(r.envios||[]).map(function(e){
   return '<button type="button" class="list-group-item list-group-item-action d-flex justify-content-between align-items-center" data-clave="'+rdsEsc_(e.clave)+'">'+
    '<span><b>'+rdsFechaTxt_(e.fecha)+'</b> · '+e.lineas+' línea(s) · '+Math.round(e.bultos)+' bultos</span>'+
    '<span class="small '+(e.destino?'text-success fw-bold':'text-danger')+'">'+(e.destino?rdsEsc_(e.destino)+(e.fechaSalida&&e.fechaSalida!==e.fecha?' · salió '+rdsFechaTxt_(e.fechaSalida):''):'SIN DESTINO')+(e.corregido?' ✏️':'')+'</span></button>';
  }).join('');
  var m=rdsCorrModal_('<div class="d-flex justify-content-between align-items-center mb-2"><h6 class="fw-bold mb-0">Corregir envíos · '+rdsEsc_(dep)+'</h6><button type="button" class="btn-close" id="rdsCorrX"></button></div>'+
   '<div class="small text-muted mb-2">Elegí la fecha de cierre que querés corregir. ✏️ = ya tiene corrección.</div>'+
   (filas?'<div class="list-group">'+filas+'</div>':'<div class="alert alert-light small">No hay envíos a derrame en '+rdsEsc_(dep)+'.</div>'));
  document.getElementById('rdsCorrX').onclick=function(){m.remove();};
  m.querySelectorAll('[data-clave]').forEach(function(b){b.onclick=function(){rdsCorregirEnvioDetalle_(dep,b.getAttribute('data-clave'));};});
 },function(msg){rdEstadoUi_('','light');alert('Error: '+msg);});
}
function rdsCorregirEnvioDetalle_(dep,clave){
 rdsRun_('rdsCorregirEnvioApp',{ctx:rdsCtx_(),accion:'detalle',deposito:dep,clave:clave},function(d){
  if(!d||d.status!=='OK'){alert((d&&d.message)||'No se pudo abrir el envío.');return;}
  var lin=(d.lineas||[]).map(function(l,i){
   var val=l.corregido!==null&&l.corregido!==undefined?l.corregido:l.bultos;
   return '<tr><td class="text-nowrap">'+rdsEsc_(l.codigo)+'</td><td>'+rdsEsc_(l.descripcion)+'<div class="text-muted" style="font-size:.75rem">'+rdsEsc_(l.vencimiento||'')+(l.motivo?' · '+rdsEsc_(l.motivo):'')+'</div></td>'+
    '<td class="text-end">'+Math.round(l.bultos)+'</td><td style="width:90px">'+(l.transferencia?'<span class="small text-muted">transferencia</span>':'<input type="number" min="0" step="1" class="form-control form-control-sm text-end rdsCorrB" data-k="'+rdsEsc_(l.clave)+'" value="'+val+'">')+'</td></tr>';
  }).join('');
  var m=rdsCorrModal_('<div class="d-flex justify-content-between align-items-center mb-1"><h6 class="fw-bold mb-0">Envío del '+rdsFechaTxt_(d.fecha)+' · '+rdsEsc_(dep)+'</h6><button type="button" class="btn-close" id="rdsCorrX"></button></div>'+
   (d.editadoPor?'<div class="small text-muted mb-2">Última corrección: '+rdsEsc_(d.editadoPor)+'</div>':'')+
   '<div class="row g-2 mb-2"><div class="col-12 col-md-5"><label class="form-label small fw-bold mb-1">Destino</label><input id="rdsCorrDest" class="form-control form-control-sm" maxlength="120" placeholder="Ej: ZARATE" value="'+rdsEsc_(d.destino||'')+'"></div>'+
   '<div class="col-6 col-md-3"><label class="form-label small fw-bold mb-1">Fecha que salió</label><input id="rdsCorrFecha" type="date" class="form-control form-control-sm" value="'+rdsEsc_(String(d.fechaSalida||d.fecha).slice(0,10))+'"></div>'+
   '<div class="col-6 col-md-4"><label class="form-label small fw-bold mb-1">Comentario</label><input id="rdsCorrCom" class="form-control form-control-sm" maxlength="200" value="'+rdsEsc_(d.comentario||'')+'"></div></div>'+
   '<div class="small text-muted mb-1">Bultos: si alguna cantidad está mal, corregila en la columna "Real". Solo cambia el reporte y el histórico, no la base de derrame.</div>'+
   '<div class="table-responsive mb-2"><table class="table table-sm align-middle small mb-0"><thead><tr><th>Código</th><th>Producto</th><th class="text-end">Original</th><th>Real</th></tr></thead><tbody>'+lin+'</tbody></table></div>'+
   '<div id="rdsCorrAviso" class="small text-danger mb-2"></div>'+
   '<div class="d-flex flex-wrap justify-content-between gap-2"><div>'+(d.editadoPor||d.editado?'<button type="button" class="btn btn-outline-danger btn-sm" id="rdsCorrQuitar">Quitar corrección</button>':'')+'</div>'+
   '<div class="d-flex gap-2"><button type="button" class="btn btn-outline-secondary btn-sm" id="rdsCorrVolver">Cerrar</button><button type="button" class="btn btn-primary btn-sm fw-bold" id="rdsCorrOk">Guardar</button></div></div>');
  document.getElementById('rdsCorrX').onclick=function(){m.remove();};
  document.getElementById('rdsCorrVolver').onclick=function(){m.remove();};
  var q=document.getElementById('rdsCorrQuitar');
  if(q)q.onclick=async function(){
   if(!(await t24Conf_('¿Quitar la corrección? El envío vuelve a quedar como estaba originalmente.',{titulo:'Quitar corrección',si:'Sí, quitar',no:'Cancelar'})))return;
   q.disabled=true;
   rdsRun_('rdsCorregirEnvioApp',{ctx:rdsCtx_(),accion:'quitar',deposito:dep,clave:clave,usuario:rdUsuarioActivo_()},function(x){
    if(!x||x.status!=='OK'){q.disabled=false;document.getElementById('rdsCorrAviso').textContent=(x&&x.message)||'No se pudo quitar.';return;}
    rdEstadoUi_(x.message,'success');m.remove();if(typeof rdsAviso_==='function')rdsAviso_(x.message,'success');RDS_KPI_.clave='';rdsConsultar_(false);
   },function(msg){q.disabled=false;document.getElementById('rdsCorrAviso').textContent='Error: '+msg;});
  };
  document.getElementById('rdsCorrOk').onclick=function(){
   var av=document.getElementById('rdsCorrAviso'),dest=String(document.getElementById('rdsCorrDest').value||'').trim(),f=document.getElementById('rdsCorrFecha').value;
   if(dest.length<2){av.textContent='Escribí el destino.';return;}
   if(!f){av.textContent='Elegí la fecha en que salió.';return;}
   var bultos={},mal=false;
   m.querySelectorAll('.rdsCorrB').forEach(function(inp){var v=String(inp.value).trim();if(v===''||isNaN(Number(v))||Number(v)<0){mal=true;return;}bultos[inp.getAttribute('data-k')]=Number(v);});
   if(mal){av.textContent='Revisá las cantidades: tienen que ser números, 0 o más.';return;}
   var btn=this;btn.disabled=true;btn.textContent='Guardando...';
   rdsRun_('rdsCorregirEnvioApp',{ctx:rdsCtx_(),accion:'guardar',deposito:dep,clave:clave,destino:dest,fechaSalida:f,comentario:document.getElementById('rdsCorrCom').value,bultos:bultos,usuario:rdUsuarioActivo_()},function(x){
    if(!x||x.status!=='OK'){btn.disabled=false;btn.textContent='Guardar';av.textContent=(x&&x.message)||'No se pudo guardar.';return;}
    rdEstadoUi_(x.message,'success');m.remove();if(typeof rdsAviso_==='function')rdsAviso_(x.message,'success');RDS_KPI_.clave='';rdsConsultar_(false);
   },function(msg){btn.disabled=false;btn.textContent='Guardar';av.textContent='Error: '+msg;});
  };
 },function(msg){alert('Error: '+msg);});
}
(function(){
 var n=0;(function poner(){
  var ex=document.getElementById('rdsBtnExcel');
  if(!ex){if(n++<120)setTimeout(poner,500);return;}
  return; // 14/11/2026: se corrige tocando cada salida en la tabla.
  var col=document.createElement('div');col.className='col-12 col-md-3';
  col.innerHTML='<button id="rdsBtnCorregirEnvios" type="button" class="btn btn-outline-primary btn-sm fw-bold w-100" onclick="rdsCorregirEnviosAbrir_()">✏️ Corregir envíos (destino, fecha, cantidades)</button>';
  var c=ex.closest('[class*="col-"]');if(c&&c.parentNode)c.parentNode.insertBefore(col,c.nextSibling);
 })();
})();

