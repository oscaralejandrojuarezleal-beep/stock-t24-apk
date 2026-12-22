
var TRZ_UI_ULTIMO_RESULTADO_ = null;

var TRZ_UI_ULTIMOS_FILTROS_ = null;

function trzUiInit(){
  const hoy=new Date();
  const desde=new Date(hoy.getFullYear(),0,1);
  const iDesde=document.getElementById('trzDesde');
  const iHasta=document.getElementById('trzHasta');
  if(iDesde&&!iDesde.value)iDesde.value=trzUiFechaInput_(desde);
  if(iHasta&&!iHasta.value)iHasta.value=trzUiFechaInput_(hoy);
}

function trzUiFechaInput_(d){const y=d.getFullYear();const m=String(d.getMonth()+1).padStart(2,'0');const dia=String(d.getDate()).padStart(2,'0');return y+'-'+m+'-'+dia;}

function trzUiEsc_(v){return String(v===null||v===undefined?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#039;');}

function trzUiNum_(v){const n=Number(v||0);return n.toLocaleString('es-AR',{maximumFractionDigits:3});}

function trzUiFiltros_(){return{codigos:document.getElementById('trzCodigos').value||'',desde:document.getElementById('trzDesde').value||'',hasta:document.getElementById('trzHasta').value||'',deposito:document.getElementById('trzDeposito').value||'TODOS'};}

function trzUiEstado_(mensaje,tipo){const e=document.getElementById('trzEstado');if(!e)return;e.className='alert alert-'+(tipo||'light')+' border small';e.textContent=mensaje||'';e.classList.toggle('d-none',!mensaje);}

function trzUiBusy_(busy){['trzBtnBuscar','trzBtnExcel','trzBtnSincronizar'].forEach(function(id){const b=document.getElementById(id);if(b)b.disabled=!!busy;});}

function trzUiValidar_(){const f=trzUiFiltros_();if(!String(f.codigos).trim()){trzUiEstado_('Ingresá al menos un código.','warning');return null;}if(!f.desde||!f.hasta){trzUiEstado_('Seleccioná Desde y Hasta.','warning');return null;}if(f.desde>f.hasta){trzUiEstado_('La fecha Desde no puede ser posterior a Hasta.','warning');return null;}return f;}

function trzUiDescargarExcel(){const actuales=trzUiValidar_();if(!actuales)return;if(!TRZ_UI_ULTIMO_RESULTADO_||!TRZ_UI_ULTIMOS_FILTROS_){trzUiEstado_('Primero tocá Buscar trazabilidad. La descarga se hará exactamente con esa búsqueda.','warning');return;}const a=JSON.stringify(actuales),b=JSON.stringify(TRZ_UI_ULTIMOS_FILTROS_);if(a!==b){trzUiEstado_('Cambiaste los filtros después de buscar. Tocá Buscar trazabilidad nuevamente antes de descargar.','warning');return;}const f=JSON.parse(JSON.stringify(TRZ_UI_ULTIMOS_FILTROS_));trzUiBusy_(true);trzUiEstado_('Generando Excel de '+f.deposito+'...','info');google.script.run.withSuccessHandler(function(res){trzUiBusy_(false);if(!res||res.status!=='OK'||!res.base64){trzUiEstado_(res&&res.message?res.message:'No se pudo generar el Excel.','danger');return;}trzUiDescargarBase64_(res.base64,res.mimeType,res.nombreArchivo);trzUiEstado_('Excel generado: '+res.nombreArchivo+'.','success');}).withFailureHandler(function(err){trzUiBusy_(false);trzUiEstado_('Error generando Excel: '+(err&&err.message?err.message:err),'danger');}).trazabilidadDescargarExcelApp(f);}

function trzUiRender_(res){const resumen=document.getElementById('trzResumen');const resumenCodigos=document.getElementById('trzResumenCodigos');const tabla=document.getElementById('trzTabla');if(!res||!res.resumen){resumen.classList.add('d-none');resumen.innerHTML='';resumenCodigos.classList.add('d-none');resumenCodigos.innerHTML='';tabla.innerHTML='';return;}const r=res.resumen;resumen.innerHTML=trzUiCard_('Registros',r.registros)+trzUiCard_('Códigos',r.codigos)+trzUiCard_('Ingreso pallets',trzUiNum_(r.ingresosPallets))+trzUiCard_('Egreso pallets',trzUiNum_(r.egresosPallets))+trzUiCard_('Ingreso bultos',trzUiNum_(r.ingresosBultos))+trzUiCard_('Egreso bultos',trzUiNum_(r.egresosBultos));resumen.classList.remove('d-none');
  let htmlCod='';(r.porCodigo||[]).forEach(function(x){htmlCod+='<div class="trz-codigo-resumen mb-2"><div class="d-flex justify-content-between flex-wrap gap-2"><div><strong>'+trzUiEsc_(x.codigo)+'</strong> <span class="text-muted">'+trzUiEsc_(x.descripcion||'')+'</span></div><div class="small"><b>Ing:</b> '+trzUiNum_(x.ingresosPallets)+' plt + '+trzUiNum_(x.ingresosBultos)+' bultos &nbsp; <b>Egr:</b> '+trzUiNum_(x.egresosPallets)+' plt + '+trzUiNum_(x.egresosBultos)+' bultos</div></div><div class="small text-muted mt-1"><b>Vencimientos:</b> '+trzUiEsc_((x.vencimientos||[]).join(' · ')||'Sin dato')+'</div></div>';});resumenCodigos.innerHTML=htmlCod;resumenCodigos.classList.toggle('d-none',!htmlCod);
  const rows=res.rows||[];if(!rows.length){tabla.innerHTML='<div class="alert alert-light border">No hay movimientos para mostrar.</div>';return;}
  let h='<div class="trz-tabla table-responsive"><table class="table table-sm table-bordered align-middle mb-0"><thead><tr><th>Fecha</th><th>Movimiento</th><th>Depósito</th><th>Código</th><th>Descripción</th><th>Vencimiento</th><th class="text-end">Pallets</th><th class="text-end">Bultos</th><th class="text-end">Total bultos</th><th>Origen</th><th>Destino</th><th>DT</th><th>OL</th><th>Patente</th><th>Lote</th><th>Nave</th><th>Pasillo</th><th>Posición</th><th>Usuario</th></tr></thead><tbody>';
  rows.forEach(function(x){const badge=x.tipo==='INGRESO'?'bg-success':'bg-primary';h+='<tr><td class="text-nowrap">'+trzUiEsc_(x.fecha)+'</td><td><span class="badge '+badge+'">'+trzUiEsc_(x.tipo)+'</span></td><td>'+trzUiEsc_(x.deposito)+'</td><td class="fw-bold">'+trzUiEsc_(x.codigo)+'</td><td>'+trzUiEsc_(x.descripcion)+'</td><td class="text-nowrap">'+trzUiEsc_(x.vencimiento)+'</td><td class="text-end">'+trzUiNum_(x.pallets)+'</td><td class="text-end">'+trzUiNum_(x.bultos)+'</td><td class="text-end">'+trzUiNum_(x.totalBultos)+'</td><td>'+trzUiEsc_(x.origen)+'</td><td>'+trzUiEsc_(x.destino)+'</td><td>'+trzUiEsc_(x.dt)+'</td><td>'+trzUiEsc_(x.ol)+'</td><td>'+trzUiEsc_(x.patente)+'</td><td>'+trzUiEsc_(x.lote)+'</td><td>'+trzUiEsc_(x.nave)+'</td><td>'+trzUiEsc_(x.pasillo)+'</td><td>'+trzUiEsc_(x.posicion)+'</td><td>'+trzUiEsc_(x.usuario)+'</td></tr>';});h+='</tbody></table></div>';tabla.innerHTML=h;}

function trzUiBuscar(){const f=trzUiValidar_();if(!f)return;trzUiBusy_(true);trzUiEstado_('Buscando en los históricos JSON...','info');google.script.run.withSuccessHandler(function(res){trzUiBusy_(false);if(!res||res.status!=='OK'){TRZ_UI_ULTIMO_RESULTADO_=null;TRZ_UI_ULTIMOS_FILTROS_=null;trzUiEstado_(res&&res.message?res.message:'No se pudo consultar trazabilidad.','danger');trzUiRender_(null);return;}TRZ_UI_ULTIMO_RESULTADO_=res;TRZ_UI_ULTIMOS_FILTROS_=JSON.parse(JSON.stringify(f));let msg=res.message||'Consulta terminada.';if(res.archivosFaltantes&&res.archivosFaltantes.length)msg+=' Faltan JSON: '+res.archivosFaltantes.join(', ')+'.';trzUiEstado_(msg,res.archivosFaltantes&&res.archivosFaltantes.length?'warning':'success');trzUiRender_(res);}).withFailureHandler(function(err){trzUiBusy_(false);TRZ_UI_ULTIMO_RESULTADO_=null;TRZ_UI_ULTIMOS_FILTROS_=null;trzUiEstado_('Error consultando trazabilidad: '+(err&&err.message?err.message:err),'danger');trzUiRender_(null);}).trazabilidadBuscarApp(f);}

function trzUiCard_(titulo,valor){return'<div class="trz-card"><small>'+trzUiEsc_(titulo)+'</small><strong>'+trzUiEsc_(valor)+'</strong></div>';}

function trzUiLimpiar(){document.getElementById('trzCodigos').value='';document.getElementById('trzDeposito').value='TODOS';TRZ_UI_ULTIMO_RESULTADO_=null;TRZ_UI_ULTIMOS_FILTROS_=null;trzUiEstado_('', 'light');trzUiRender_(null);trzUiInit();}

function trzUiDescargarBase64_(base64,mime,nombre){const bin=atob(base64);const bytes=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);const blob=new Blob([bytes],{type:mime||'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=nombre||'TRAZABILIDAD.xlsx';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},3000);}

async function trzUiSincronizar(){if(!(await t24Confirmar('Se leerán los históricos completos de Campana y Escobar 2 para actualizar los JSON anuales.\n\nLos años sin cambios no se reescriben.\n\n¿Continuar?')))return;trzUiBusy_(true);trzUiProgreso_(0,'Preparando sincronización...','');trzUiSincronizarPaso_(['CAMPANA','ESCOBAR 2'],0,[]);}

function trzUiSincronizarPaso_(depositos,indice,resultados){if(indice>=depositos.length){trzUiBusy_(false);trzUiProgreso_(100,'Base de trazabilidad actualizada',trzUiTextoResultadosSync_(resultados));trzUiEstado_('Sincronización terminada correctamente.','success');return;}const dep=depositos[indice];const pct=indice===0?10:55;trzUiProgreso_(pct,'Sincronizando '+dep+'...','Leyendo histórico y comparando JSON anuales.');google.script.run.withSuccessHandler(function(res){if(!res||res.status!=='OK'){trzUiBusy_(false);trzUiProgreso_(pct,'Sincronización detenida',res&&res.message?res.message:'Error desconocido.');trzUiEstado_('No se pudo sincronizar '+dep+'.','danger');return;}resultados.push(res);const siguientePct=indice===0?50:100;trzUiProgreso_(siguientePct,dep+' listo',res.message||'');trzUiSincronizarPaso_(depositos,indice+1,resultados);}).withFailureHandler(function(err){trzUiBusy_(false);trzUiProgreso_(pct,'Sincronización detenida',err&&err.message?err.message:String(err));trzUiEstado_('Error sincronizando '+dep+'.','danger');}).trazabilidadSincronizarDepositoApp(dep);}

function trzUiProgreso_(pct,titulo,detalle){const box=document.getElementById('trzProgreso');box.classList.remove('d-none');document.getElementById('trzProgresoPct').textContent=Number(pct||0)+'%';document.getElementById('trzProgresoBarra').style.width=Number(pct||0)+'%';document.getElementById('trzProgresoTitulo').textContent=titulo||'';document.getElementById('trzProgresoDetalle').textContent=detalle||'';}

function trzUiTextoResultadosSync_(resultados){return(resultados||[]).map(function(r){return r.deposito+': '+r.creados+' creado(s), '+r.actualizados+' actualizado(s), '+r.sinCambios+' sin cambios.';}).join(' | ');}

