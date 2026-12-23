
// control-sap-app — panel "📊 Control SAP vs App" en Movimientos de producto.
// Stock con punto 0 (fotos) y viajes SAP vs App. Servidor: control-sap-app-servidor.
var CSA_={stock:null,viajes:null,filtroS:'DIF',filtroV:'',busS:'',busV:'',fotos:[],fotoSel:''};
function csaCtx_(){return typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null;}
function csaAdmin_(){return String(typeof usuarioActivo!=='undefined'&&usuarioActivo&&usuarioActivo.clave||'').toUpperCase()==='ADMIN';}
function csaEsc_(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c];});}
function csaN_(n,d){return n===null||n===undefined||n===''?'—':Number(n).toLocaleString('es-AR',{maximumFractionDigits:d==null?2:d});}
function csaIsoHoy_(d){d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function csaVer_(iso){var m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})T?(\d{2})?:?(\d{2})?/);return m?m[3]+'/'+m[2]+(m[4]?' '+m[4]+':'+m[5]:''):String(iso||'');}
function csaRun_(fn,req){return new Promise(function(ok,mal){
 if(typeof google==='undefined'||!google.script||!google.script.run){mal(new Error('Necesitás conexión.'));return;}
 req=req||{};req.ctx=csaCtx_();
 google.script.run.withSuccessHandler(function(r){if(r&&r.status==='OK')ok(r);else mal(new Error(r&&r.message||'Error'));}).withFailureHandler(function(x){mal(x instanceof Error?x:new Error(String(x&&x.message||x)));})[fn](req);
});}
function csaAviso_(id,t,tipo){var e=document.getElementById(id);if(!e)return;e.className='small mt-2'+(t?' alert alert-'+(tipo||'light')+' border py-2 mb-0':'');e.textContent=t||'';}
function csaDep_(){return String(document.getElementById('csaDep')?.value||'CAMPANA');}
function csaLunes_(){var d=new Date();var k=(d.getDay()+6)%7;d.setDate(d.getDate()-k);return csaIsoHoy_(d);}

function csaInstalar_(n){
 var ref=document.getElementById('t24bPanel')||document.getElementById('pmovPanel');
 if(!ref){if((n||0)<1200)setTimeout(function(){csaInstalar_((n||0)+1);},1000);return;}
 if(document.getElementById('csaPanel'))return;
 if(!csaAdmin_()){if((n||0)<1200)setTimeout(function(){csaInstalar_((n||0)+1);},3000);return;}
 var dep=String(typeof obtenerDepositoActivo==='function'?obtenerDepositoActivo():'').toUpperCase();
 var hoy=new Date(),hace7=new Date(hoy.getTime()-6*86400000);
 var p=document.createElement('details');p.id='csaPanel';p.className='border rounded bg-light p-2 mb-3';
 p.innerHTML='<summary class="small fw-bold" style="cursor:pointer;"> 📊 Control SAP vs App (stock con punto 0 y viajes) </summary>'+
 '<div class="csa-tabs"><button type="button" class="on" data-t="S" onclick="csaTab_(\'S\')">📦 Stock SAP vs App</button><button type="button" data-t="V" onclick="csaTab_(\'V\')">🚚 Viajes SAP vs App</button></div>'+
 '<div class="csa-filtros"><label>Depósito<select id="csaDep" class="form-select form-select-sm" onchange="csaFotos_()"><option value="CAMPANA">Campana</option><option value="ESCOBAR 2">Escobar 2</option></select></label></div>'+
 // ---- STOCK
 '<div id="csaTabS"><div class="csa-filtros mt-2">'+
  '<label>Día<input id="csaFecha" type="date" class="form-control form-control-sm" value="'+csaLunes_()+'"></label>'+
  '<label>Hora<input id="csaHora" type="time" class="form-control form-control-sm" value="06:00"></label>'+
  '<label>Stock app desde<select id="csaBase" class="form-select form-select-sm"><option value="">Última foto anterior</option></select></label></div>'+
  '<div class="csa-acc"><button type="button" class="btn btn-primary btn-sm" onclick="csaStock_(false)">🔎 Comparar ese momento</button>'+
  '<button type="button" class="btn btn-outline-primary btn-sm" onclick="csaStock_(true)">⏱️ Ahora (con Layout)</button>'+
  '<button type="button" class="btn btn-outline-success btn-sm" onclick="csaExcelStock_()">⬇️ Excel</button>'+
  '<button type="button" class="btn btn-outline-warning btn-sm" onclick="csaFoto_()">📸 Tomar foto / punto 0</button></div>'+
  '<div class="csa-mini mt-2">Fotos guardadas (⭐ = punto 0). Tocá una para usarla como base.</div><div id="csaFotos" class="csa-fotos"></div>'+
  '<div id="csaEstS" class="small mt-2"></div><div id="csaResS"></div></div>'+
 // ---- VIAJES
 '<div id="csaTabV" class="d-none"><div class="csa-filtros mt-2">'+
  '<label>Desde<input id="csaDesde" type="date" class="form-control form-control-sm" value="'+csaIsoHoy_(hace7)+'"></label>'+
  '<label>Hasta<input id="csaHasta" type="date" class="form-control form-control-sm" value="'+csaIsoHoy_(hoy)+'"></label></div>'+
  '<div class="csa-acc"><button type="button" class="btn btn-primary btn-sm" onclick="csaViajes_()">🔎 Comparar viajes</button>'+
  '<button type="button" class="btn btn-outline-success btn-sm" onclick="csaExcelViajes_()">⬇️ Excel</button></div>'+
  '<div class="form-text">Se unen por DT, carta de porte, referencia o documento (aunque haya varios números). Lo que no coincide por número se busca por depósito, tipo, fecha/hora cercana y contenido parecido.</div>'+
  '<div id="csaEstV" class="small mt-2"></div><div id="csaResV"></div></div>';
 ref.parentNode.insertBefore(p,ref.nextSibling);
 var sel=document.getElementById('csaDep');if(sel&&(dep==='CAMPANA'||dep==='ESCOBAR 2'))sel.value=dep;
 p.addEventListener('toggle',function(){if(p.open&&!CSA_.fotosCargadas)csaFotos_();});
}
function csaTab_(t){
 document.querySelectorAll('#csaPanel .csa-tabs button').forEach(function(b){b.classList.toggle('on',b.dataset.t===t);});
 document.getElementById('csaTabS').classList.toggle('d-none',t!=='S');document.getElementById('csaTabV').classList.toggle('d-none',t!=='V');
}

// ---------------- fotos
function csaFotos_(){
 CSA_.fotosCargadas=true;
 var cont=document.getElementById('csaFotos');if(cont)cont.innerHTML='<span class="csa-mini">Cargando…</span>';
 csaRun_('csaFotosApp',{deposito:csaDep_()}).then(function(r){
  CSA_.fotos=r.fotos||[];CSA_.fotoDiaria=r.fotoDiaria;csaPintarFotos_();
 }).catch(function(e){if(cont)cont.innerHTML='<span class="csa-mini">⚠️ '+csaEsc_(e.message)+'</span>';});
}
function csaPintarFotos_(){
 var cont=document.getElementById('csaFotos'),sel=document.getElementById('csaBase');
 if(sel)sel.innerHTML='<option value="">Última foto anterior</option>'+CSA_.fotos.map(function(f){return '<option value="'+f.id+'"'+(f.id===CSA_.fotoSel?' selected':'')+'>'+(f.punto0?'⭐ PUNTO 0 · ':'')+csaVer_(f.t)+' · '+f.tipo+'</option>';}).join('');
 if(!cont)return;
 if(!CSA_.fotos.length){cont.innerHTML='<span class="csa-mini">Sin fotos todavía. Tocá "📸 Tomar foto / punto 0" para fijar el punto 0.'+(CSA_.fotoDiaria?'':' Para que se tome sola todos los días, ejecutá una vez csaInstalarFotoDiaria() en el editor.')+'</span>';return;}
 cont.innerHTML=CSA_.fotos.slice(0,30).map(function(f){return '<button type="button" class="csa-foto'+(f.punto0?' p0':'')+(f.id===CSA_.fotoSel?' sel':'')+'" onclick="csaElegirFoto_(\''+f.id+'\')"><b>'+(f.punto0?'⭐ ':'')+csaVer_(f.t)+'</b><br>'+csaEsc_(f.tipo)+' · '+csaEsc_(f.usuario)+(f.ajustes&&f.ajustes.length?' · '+f.ajustes.length+' ajuste(s)':'')+'</button>';}).join('')+(CSA_.fotoSel?'<button type="button" class="csa-foto" onclick="csaFoto_(CSA_.fotoSel)">➕ Ajustar la foto elegida</button>':'')+
  (CSA_.fotoDiaria?'':'<span class="csa-mini align-self-center">Foto diaria automática: no programada.</span>');
}
function csaElegirFoto_(id){CSA_.fotoSel=CSA_.fotoSel===id?'':id;csaPintarFotos_();}
function csaHoraAhora_(){var d=new Date();return String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');}
// Ventana para tomar la foto (o ajustar una ya tomada): fecha/hora efectiva, punto 0 y ajustes por código.
function csaFoto_(fotoId){
 var aj=!!fotoId,f=aj?CSA_.fotos.find(function(x){return x.id===fotoId;}):null;
 var m=document.createElement('div');m.className='csa-mask';
 m.innerHTML='<div class="csa-dlg"><h3>'+(aj?'Ajustar foto del '+csaVer_(f.t):'📸 Foto de stock · '+csaEsc_(csaDep_()))+'</h3>'+
  (aj?'':'<div class="csa-filtros"><label>Día del corte<input id="csaFf" type="date" class="form-control form-control-sm" value="'+csaIsoHoy_()+'"></label><label>Hora<input id="csaFh" type="time" class="form-control form-control-sm" value="'+csaHoraAhora_()+'"></label></div>'+
  '<div class="csa-mini mt-1">Si el corte fue antes (ej. ayer al cerrar), poné ese día y hora: se toma el Layout de ahora y se descuentan los viajes cargados desde ese momento.</div>'+
  '<label class="d-flex gap-2 align-items-center mt-2 small fw-bold"><input id="csaFp0" type="checkbox" class="form-check-input m-0"'+(CSA_.fotos.length?'':' checked')+'> Es el PUNTO 0 (inicio del control)</label>'+
  '<input id="csaFn" class="form-control form-control-sm mt-2" placeholder="Nota (ej. cierre de inventario)">')+
  '<div class="small fw-bold mt-3">Ajustes (lo que faltó o sobró al relevar)</div><div class="csa-mini">Pallets o bultos a sumar. Para restar, en negativo.</div>'+
  '<div id="csaAj" class="csa-aj"></div><button type="button" class="btn btn-light btn-sm mt-1" onclick="csaAjFila_()">＋ Otro código</button>'+
  '<div class="csa-acc mt-3"><button type="button" class="btn btn-primary btn-sm" id="csaFok">'+(aj?'Guardar ajustes':'Tomar foto')+'</button><button type="button" class="btn btn-light btn-sm" onclick="this.closest(\'.csa-mask\').remove()">Cancelar</button></div></div>';
 document.body.appendChild(m);csaAjFila_();
 m.querySelector('#csaFok').onclick=function(){
  var ajustes=Array.from(m.querySelectorAll('.csa-aj-f')).map(function(r){var v=function(s){return r.querySelector(s).value;};return{codigo:v('.a-c').trim(),pallets:Number(v('.a-p')||0),bultos:Number(v('.a-b')||0),nota:v('.a-n')};}).filter(function(a){return a.codigo&&(a.pallets||a.bultos);});
  if(aj&&!ajustes.length){alert('Cargá al menos un código.');return;}
  var req=aj?{deposito:csaDep_(),fotoId:fotoId,ajustes:ajustes}:{deposito:csaDep_(),fecha:m.querySelector('#csaFf').value,hora:m.querySelector('#csaFh').value,punto0:m.querySelector('#csaFp0').checked,nota:m.querySelector('#csaFn').value,ajustes:ajustes};
  m.remove();csaAviso_('csaEstS',aj?'Guardando ajustes…':'Tomando la foto del Layout y de SAP…','info');
  csaRun_(aj?'csaAjustarFotoApp':'csaTomarFotoApp',req).then(function(r){csaAviso_('csaEstS','✅ '+r.message+(r.foto&&r.foto.aviso?' '+r.foto.aviso:''),'success');csaFotos_();})
  .catch(function(e){csaAviso_('csaEstS','⚠️ '+e.message,'danger');});
 };
}
function csaAjFila_(){var c=document.getElementById('csaAj');if(!c)return;var d=document.createElement('div');d.className='csa-aj-f';
 d.innerHTML='<input class="form-control form-control-sm a-c" placeholder="Código" inputmode="numeric"><input class="form-control form-control-sm a-p" type="number" step="1" placeholder="Pallets"><input class="form-control form-control-sm a-b" type="number" step="1" placeholder="Bultos"><input class="form-control form-control-sm a-n" placeholder="Nota (ej. pasillo B)">';c.appendChild(d);}

// ---------------- stock
function csaStock_(ahora){
 var req={deposito:csaDep_(),fecha:document.getElementById('csaFecha').value,hora:document.getElementById('csaHora').value,fotoId:document.getElementById('csaBase').value||CSA_.fotoSel||'',ahora:!!ahora};
 csaAviso_('csaEstS','Calculando stock SAP y App…','info');document.getElementById('csaResS').innerHTML='';
 csaRun_('csaCompararStockApp',req).then(function(r){CSA_.stock=r;CSA_.filtroS=r.resumen.conDiferencia?'DIF':'';csaAviso_('csaEstS',(r.avisos||[]).join(' · '),'warning');csaPintarStock_();})
 .catch(function(e){csaAviso_('csaEstS','⚠️ '+e.message,'danger');});
}
function csaPintarStock_(){
 var r=CSA_.stock,out=document.getElementById('csaResS');if(!r||!out)return;
 var bus=CSA_.busS.toUpperCase();
 var filas=r.filas.filter(function(f){
  if(CSA_.filtroS==='DIF'&&!f.diferencia)return false;
  if(CSA_.filtroS==='SAP'&&!(f.sap&&!f.app))return false;
  if(CSA_.filtroS==='APP'&&!(f.app&&!f.sap))return false;
  if(CSA_.filtroS==='LAY'&&!(f.difLayout&&Math.abs(f.difLayout)>=1))return false;
  return !bus||(f.codigo+' '+f.descripcion).toUpperCase().indexOf(bus)>=0;});
 var n=function(fn){return r.filas.filter(fn).length;};
 var h='<div class="csa-kpis">'+
  '<div class="csa-kpi"><span>Momento</span><b style="font-size:15px">'+csaEsc_(r.momentoVer)+'</b></div>'+
  '<div class="csa-kpi"><span>Base app</span><b style="font-size:15px">'+(r.base.punto0?'⭐ ':'')+csaVer_(r.base.t)+'</b><span>+ '+r.viajesApp+' viajes</span></div>'+
  '<div class="csa-kpi"><span>Códigos</span><b>'+r.resumen.codigos+'</b></div>'+
  '<div class="csa-kpi"><span>Con diferencia</span><b style="color:'+(r.resumen.conDiferencia?'#b91c1c':'#047857')+'">'+r.resumen.conDiferencia+'</b></div>'+
  '<div class="csa-kpi"><span>SAP cargado hasta</span><b style="font-size:15px">'+csaEsc_(r.sapCobertura)+'</b></div></div>';
 var chips=[['DIF','Con diferencia',n(function(f){return f.diferencia;})],['','Todos',r.filas.length],['SAP','Solo en SAP',n(function(f){return f.sap&&!f.app;})],['APP','Solo en App',n(function(f){return f.app&&!f.sap;})]];
 if(r.enVivo)chips.push(['LAY','App ≠ Layout',n(function(f){return f.difLayout&&Math.abs(f.difLayout)>=1;})]);
 h+='<div class="csa-chips">'+chips.map(function(c){return '<button type="button" class="csa-chip'+(CSA_.filtroS===c[0]?' on':'')+'" onclick="CSA_.filtroS=\''+c[0]+'\';csaPintarStock_()">'+c[1]+'<i>'+c[2]+'</i></button>';}).join('')+'</div>';
 h+='<input class="form-control form-control-sm csa-buscar" placeholder="Buscar código o descripción" value="'+csaEsc_(CSA_.busS)+'" oninput="CSA_.busS=this.value;clearTimeout(CSA_.tb);CSA_.tb=setTimeout(csaPintarStock_,250)">';
 h+='<div class="csa-tabla"><table><thead><tr><th>Código</th><th>Descripción</th><th class="n">SAP plt</th><th class="n">App plt</th><th class="n">Dif plt</th><th class="n csa-oc">SAP blt</th><th class="n csa-oc">App blt</th><th class="n">Dif blt</th>'+(r.enVivo?'<th class="n">Layout blt</th><th class="n">App−Layout</th>':'')+'<th class="n csa-oc">Base blt</th><th class="n csa-oc">Viajes blt</th></tr></thead><tbody>';
 filas.slice(0,1500).forEach(function(f){
  h+='<tr class="'+(f.diferencia?'dif':'')+'"><td><b>'+csaEsc_(f.codigo)+'</b></td><td>'+csaEsc_(f.descripcion)+'</td><td class="n">'+csaN_(f.sapP)+'</td><td class="n">'+csaN_(f.appP)+'</td><td class="n '+(f.diferencia?'mal':'bien')+'">'+csaN_(f.difP)+'</td>'+
   '<td class="n csa-oc">'+csaN_(f.sap,0)+'</td><td class="n csa-oc">'+csaN_(f.app,0)+'</td><td class="n '+(f.diferencia?'mal':'')+'">'+csaN_(f.dif,0)+'</td>'+
   (r.enVivo?'<td class="n">'+csaN_(f.layout,0)+'</td><td class="n '+(f.difLayout&&Math.abs(f.difLayout)>=1?'mal':'')+'">'+csaN_(f.difLayout,0)+'</td>':'')+
   '<td class="n csa-oc">'+csaN_(f.punto0,0)+'</td><td class="n csa-oc">'+csaN_(f.movApp,0)+'</td></tr>';
 });
 h+='</tbody></table></div><div class="csa-mini mt-1">Mostrando '+Math.min(filas.length,1500)+' de '+filas.length+'. App = foto base + ingresos − egresos registrados en viajes hasta ese momento. Dif = App − SAP.</div>';
 out.innerHTML=h;
}
// ---------------- viajes
function csaViajes_(){
 var req={deposito:csaDep_(),desde:document.getElementById('csaDesde').value,hasta:document.getElementById('csaHasta').value};
 csaAviso_('csaEstV','Cruzando viajes de SAP y de la app…','info');document.getElementById('csaResV').innerHTML='';
 csaRun_('csaViajesCompararApp',req).then(function(r){CSA_.viajes=r;CSA_.filtroV=(r.resumen['SOLO SAP']?'SOLO SAP':'');csaAviso_('csaEstV',r.recortado?'Se muestran los primeros 3000.':'','warning');csaPintarViajes_();})
 .catch(function(e){csaAviso_('csaEstV','⚠️ '+e.message,'danger');});
}
function csaPintarViajes_(){
 var r=CSA_.viajes,out=document.getElementById('csaResV');if(!r||!out)return;
 var bus=CSA_.busV.toUpperCase();
 var filas=r.filas.filter(function(f){if(CSA_.filtroV==='FECHA')return f.metodo.indexOf('FECHA')===0;if(CSA_.filtroV&&f.estado!==CSA_.filtroV)return false;
  return !bus||[f.docsSap,f.cartasSap,f.refsSap,f.dtApp,f.olApp,f.patente,f.origen].join(' ').toUpperCase().indexOf(bus)>=0||f.detalle.some(function(d){return d.codigo.indexOf(bus)===0;});});
 var R=r.resumen;
 var h='<div class="csa-kpis">'+[['Viajes',R.total||0,''],['OK',R.OK||0,'#047857'],['Diferencia',R.DIFERENCIA||0,'#92400e'],['Solo SAP',R['SOLO SAP']||0,'#b91c1c'],['Solo App',R['SOLO APP']||0,'#3730a3']].map(function(k){return '<div class="csa-kpi"><span>'+k[0]+'</span><b style="color:'+(k[2]||'')+'">'+k[1]+'</b></div>';}).join('')+'</div>';
 h+='<div class="csa-chips">'+[['','Todos',R.total||0],['SOLO SAP','En SAP y no en la app',R['SOLO SAP']||0],['SOLO APP','En la app y no en SAP',R['SOLO APP']||0],['DIFERENCIA','Con diferencia',R.DIFERENCIA||0],['OK','OK',R.OK||0],['FECHA','Unidos por fecha',R.porFecha||0]]
  .map(function(c){return '<button type="button" class="csa-chip'+(CSA_.filtroV===c[0]?' on':'')+'" onclick="CSA_.filtroV=\''+c[0]+'\';csaPintarViajes_()">'+c[1]+'<i>'+c[2]+'</i></button>';}).join('')+'</div>';
 h+='<input class="form-control form-control-sm csa-buscar" placeholder="Buscar DT, carta, documento, patente o código" value="'+csaEsc_(CSA_.busV)+'" oninput="CSA_.busV=this.value;clearTimeout(CSA_.tv);CSA_.tv=setTimeout(csaPintarViajes_,250)">';
 h+='<div class="csa-tabla"><table><thead><tr><th>Estado</th><th>Tipo</th><th>Fecha SAP</th><th>Fecha App</th><th>SAP (doc · carta · ref)</th><th>App (DT · patente)</th><th class="n">Plt SAP</th><th class="n">Plt App</th><th class="csa-oc">Unión</th></tr></thead><tbody>';
 filas.slice(0,1500).forEach(function(f,i){
  var cls=f.estado.replace(/\s+/g,'-');
  h+='<tr style="cursor:pointer" onclick="csaDetalleViaje_(this,'+r.filas.indexOf(f)+')"><td><span class="csa-est e-'+cls+'">'+csaEsc_(f.estado)+'</span>'+(f.codigosDif?' <span class="csa-mini">'+f.codigosDif+' cód.</span>':'')+'</td><td>'+(f.tipo==='INGRESO'?'⬇️ Ing.':'⬆️ Sal.')+'</td><td>'+csaEsc_(f.fechaSap||'—')+'</td><td>'+csaEsc_(f.fechaApp||'—')+'</td>'+
   '<td>'+csaEsc_([f.docsSap&&('DOC '+f.docsSap),f.cartasSap&&('CARTA '+f.cartasSap),f.refsSap&&('REF '+f.refsSap)].filter(Boolean).join(' · ')||'—')+'</td>'+
   '<td>'+csaEsc_([f.dtApp&&('DT '+f.dtApp),f.patente,f.origen].filter(Boolean).join(' · ')||'—')+'</td><td class="n">'+csaN_(f.palletsSap)+'</td><td class="n">'+csaN_(f.palletsApp)+'</td><td class="csa-oc csa-mini">'+csaEsc_(f.metodo)+'</td></tr>';
 });
 h+='</tbody></table></div><div class="csa-mini mt-1">Tocá una fila para ver el detalle por código. Mostrando '+Math.min(filas.length,1500)+' de '+filas.length+'.</div>';
 out.innerHTML=h;
}
function csaDetalleViaje_(tr,i){
 var sig=tr.nextElementSibling;if(sig&&sig.classList.contains('csa-det')){sig.remove();return;}
 var f=CSA_.viajes.filas[i];if(!f)return;
 var t='<tr class="csa-det"><td colspan="9"><div class="mb-1"><b>'+csaEsc_(f.estado)+'</b>'+(f.metodo?' · unido por '+csaEsc_(f.metodo):'')+(f.olApp?' · OL '+csaEsc_(f.olApp):'')+'</div><table><thead><tr><th>Código</th><th>Descripción</th><th class="n">SAP</th><th class="n">App</th><th class="n">Dif</th></tr></thead><tbody>'+
  f.detalle.map(function(d){var mal=d.dif!==null&&Math.abs(d.dif)>0.5;return '<tr><td>'+csaEsc_(d.codigo)+'</td><td>'+csaEsc_(d.descripcion)+'</td><td class="n">'+csaN_(d.sap)+'</td><td class="n">'+csaN_(d.app)+'</td><td class="n '+(mal?'mal':'')+'">'+csaN_(d.dif)+'</td></tr>';}).join('')+'</tbody></table></td></tr>';
 tr.insertAdjacentHTML('afterend',t);
}
// ---------------- Excel (se arma en el navegador)
function csaDescargar_(nombre,hojas){
 if(typeof XLSX!=='undefined'&&XLSX.utils&&XLSX.writeFile){
  var wb=XLSX.utils.book_new();
  hojas.forEach(function(h){var ws=XLSX.utils.aoa_to_sheet(h[1]);ws['!cols']=h[1][0].map(function(c,i){return{wch:Math.min(45,Math.max(8,String(c).length+2,...h[1].slice(1,200).map(function(r){return String(r[i]==null?'':r[i]).length+1;})))};});
   if(h[1].length>1)ws['!autofilter']={ref:XLSX.utils.encode_range({s:{r:0,c:0},e:{r:h[1].length-1,c:h[1][0].length-1}})};XLSX.utils.book_append_sheet(wb,ws,h[0]);});
  XLSX.writeFile(wb,nombre+'.xlsx');return;
 }
 var csv=hojas[0][1].map(function(r){return r.map(function(v){v=String(v==null?'':v);return /[;"\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;}).join(';');}).join('\n');
 var a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv'}));a.download=nombre+'.csv';document.body.appendChild(a);a.click();a.remove();
}
function csaExcelStock_(){
 var r=CSA_.stock;if(!r){csaAviso_('csaEstS','Primero tocá "Comparar".','warning');return;}
 var cab=['CODIGO','DESCRIPCION','CATEGORIA','BULTOS_X_PALLET','SAP_PALLETS','APP_PALLETS','DIF_PALLETS','SAP_BULTOS','APP_BULTOS','DIF_BULTOS','BASE_APP_BULTOS','VIAJES_APP_BULTOS'].concat(r.enVivo?['LAYOUT_BULTOS','APP_MENOS_LAYOUT']:[]).concat(['CON_DIFERENCIA']);
 var filas=[cab].concat(r.filas.map(function(f){return [f.codigo,f.descripcion,f.categoria,f.bpp||'',f.sapP,f.appP,f.difP,f.sap,f.app,f.dif,f.punto0,f.movApp].concat(r.enVivo?[f.layout,f.difLayout]:[]).concat([f.diferencia?'SI':'NO']);}));
 var info=[['DATO','VALOR'],['Depósito',r.deposito],['Momento',r.momentoVer],['Base app',(r.base.punto0?'PUNTO 0 · ':'')+csaVer_(r.base.t)+' · '+r.base.tipo],['Viajes app sumados',r.viajesApp],['Stock SAP (checkpoint)',r.sapCheckpoint],['SAP cargado hasta',r.sapCobertura],['Códigos',r.resumen.codigos],['Con diferencia',r.resumen.conDiferencia],['Avisos',(r.avisos||[]).join(' · ')]];
 csaDescargar_('CONTROL_STOCK_'+r.deposito.replace(/\s+/g,'_')+'_'+r.momento.replace(/[:T]/g,'-').slice(0,16),[['STOCK',filas],['INFO',info]]);
}
function csaExcelViajes_(){
 var r=CSA_.viajes;if(!r){csaAviso_('csaEstV','Primero tocá "Comparar viajes".','warning');return;}
 var res=[['ESTADO','TIPO','FECHA_SAP','FECHA_APP','DOC_SAP','CARTA_SAP','REF_SAP','DT_APP','OL_APP','PATENTE','ORIGEN_DESTINO','PALLETS_SAP','PALLETS_APP','CODIGOS_CON_DIF','UNION']].concat(r.filas.map(function(f){return [f.estado,f.tipo,f.fechaSap,f.fechaApp,f.docsSap,f.cartasSap,f.refsSap,f.dtApp,f.olApp,f.patente,f.origen,f.palletsSap,f.palletsApp,f.codigosDif,f.metodo];}));
 var det=[['ESTADO','TIPO','FECHA_SAP','FECHA_APP','DOC_SAP','CARTA_SAP','DT_APP','CODIGO','DESCRIPCION','SAP_PALLETS','APP_PALLETS','DIF']];
 r.filas.forEach(function(f){f.detalle.forEach(function(d){det.push([f.estado,f.tipo,f.fechaSap,f.fechaApp,f.docsSap,f.cartasSap,f.dtApp,d.codigo,d.descripcion,d.sap,d.app,d.dif]);});});
 csaDescargar_('CONTROL_VIAJES_'+r.deposito.replace(/\s+/g,'_')+'_'+r.desde+'_a_'+r.hasta,[['VIAJES',res],['DETALLE',det]]);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){csaInstalar_(0);});else csaInstalar_(0);

