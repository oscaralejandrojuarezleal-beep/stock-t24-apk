
// t24-base-diferencias — panel "🔎 Diferencias de inventario (T24 · SAP · CC · App)" dentro de Movimientos de producto.
// Carga los Excel T24 (hoja 1 del registro Ingreso-Egreso) a la base por depósito y compara por DT y por código.
// Servidor: t24-base-diferencias-servidor. Se incluye desde movimientos-pallets-movidos.
var T24B_={res:null,filtro:''};

function t24bCtx_(){return typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null;}
function t24bAdmin_(){return String(typeof usuarioActivo!=='undefined'&&usuarioActivo&&usuarioActivo.clave||'').toUpperCase()==='ADMIN';}
function t24bEsc_(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c];});}
function t24bN_(n){return n===null||n===undefined||n===''?'-':Number(n).toLocaleString('es-AR',{maximumFractionDigits:2});}
function t24bDdmm_(iso){var m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1].slice(2):String(iso||'');}
function t24bAviso_(t,tipo){var e=document.getElementById('t24bEstado');if(!e)return;e.className='small mt-2'+(t?' alert alert-'+(tipo||'light')+' border py-2 mb-0':'');e.textContent=t||'';}
function t24bRun_(fn,req){return new Promise(function(ok,mal){
 if(typeof google==='undefined'||!google.script||!google.script.run){mal(new Error('Necesitás conexión.'));return;}
 google.script.run.withSuccessHandler(ok).withFailureHandler(function(x){mal(x instanceof Error?x:new Error(String(x&&x.message||x)));})[fn](req);
});}
function t24bUpper_(v){return String(v==null?'':v).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim();}

function t24bInstalar_(n){
 var ref=document.getElementById('pmovPanel')||(document.getElementById('movHistStockEstado')&&document.getElementById('movHistStockEstado').closest('details'));
 if(!ref){if((n||0)<1200)setTimeout(function(){t24bInstalar_((n||0)+1);},1000);return;}
 if(document.getElementById('t24bPanel'))return;
 if(!t24bAdmin_()){if((n||0)<1200)setTimeout(function(){t24bInstalar_((n||0)+1);},3000);return;} // solo ADMIN (espera el login)
 var hoy=new Date(),ini=new Date(hoy.getFullYear(),hoy.getMonth(),1),iso=function(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
 var dep=t24bUpper_(typeof obtenerDepositoActivo==='function'?obtenerDepositoActivo():'');
 var p=document.createElement('details');p.id='t24bPanel';p.className='border rounded bg-light p-2 mb-3';
 p.innerHTML='<summary class="small fw-bold" style="cursor:pointer;"> 🔎 Diferencias de inventario (T24 · SAP · CC · App) </summary>'+
 '<div class="border rounded bg-white p-2 mt-2"><div class="small fw-bold mb-1">1. Base T24 (registro interno Ingreso-Egreso, hoja 1)</div>'+
  '<div class="row g-2 align-items-end">'+
   '<div class="col-12 col-md-5"><input id="t24bArchivo" type="file" accept=".xlsx,.xls,.xlsm" multiple class="form-control form-control-sm"></div>'+
   '<div class="col-6 col-md-3"><button type="button" class="btn btn-primary btn-sm fw-bold w-100" onclick="t24bSubir_()">⬆️ Cargar Excel</button></div>'+
   '<div class="col-6 col-md-4"><button type="button" class="btn btn-outline-primary btn-sm w-100" onclick="t24bRevisarCarpeta_()">📂 Cargar lo nuevo de la carpeta</button></div>'+
  '</div><div class="form-text">El Excel no se guarda: la app lee la hoja 1 y la pasa a la base. Si dejás un Excel en la carpeta T24 de Drive, "Cargar lo nuevo" lo toma y después lo manda a la papelera. Cada archivo reemplaza solo su mes y depósito (no duplica, no borra otros meses). Entran las filas con N° de planilla; se ignoran REPROCESO RB y ajustes sin número.</div>'+
  '<div id="t24bBase" class="small mt-1"></div></div>'+
 '<div class="border rounded bg-white p-2 mt-2"><div class="small fw-bold mb-1">2. Buscar diferencias</div><div class="row g-2 align-items-end">'+
   '<div class="col-6 col-md-2"><label class="form-label small fw-bold">Depósito</label><select id="t24bDep" class="form-select form-select-sm"><option value="CAMPANA">Campana</option><option value="ESCOBAR 2">Escobar 2</option></select></div>'+
   '<div class="col-6 col-md-2"><label class="form-label small fw-bold">Desde</label><input id="t24bDesde" type="date" class="form-control form-control-sm" value="'+iso(ini)+'"></div>'+
   '<div class="col-6 col-md-2"><label class="form-label small fw-bold">Hasta</label><input id="t24bHasta" type="date" class="form-control form-control-sm" value="'+iso(hoy)+'"></div>'+
   '<div class="col-6 col-md-2"><label class="form-label small fw-bold">Código (opcional)</label><input id="t24bCodigo" class="form-control form-control-sm" inputmode="numeric" placeholder="Ej: 74844"></div>'+
   '<div class="col-6 col-md-2"><button id="t24bBtnComparar" type="button" class="btn btn-dark btn-sm fw-bold w-100" onclick="t24bComparar_()">🔎 Comparar</button></div>'+
   '<div class="col-6 col-md-2"><button type="button" class="btn btn-outline-success btn-sm w-100" onclick="t24bCsv_()">⬇️ CSV</button></div>'+
  '</div><div class="form-text">Compara por DT: T24 contra SAP (carta de porte), si pasó por Circuito de camiones y si está en el control interno de la app. Con código, muestra solo las DT de ese código y el neto del período.</div></div>'+
 '<div id="t24bEstado" class="small mt-2"></div><div id="t24bResultado" class="mt-2"></div>';
 ref.parentNode.insertBefore(p,ref.nextSibling);
 var sel=document.getElementById('t24bDep');if(sel&&(dep==='CAMPANA'||dep==='ESCOBAR 2'))sel.value=dep;
 p.addEventListener('toggle',function(){if(p.open)t24bEstadoBase_();});
}

/* --------------------------------------------------- lectura del Excel en el navegador */
function t24bLeerLibro_(buffer){
 if(typeof XLSX==='undefined')throw new Error('No se cargó el lector de Excel. Recargá la página.');
 var datos=new Uint8Array(buffer),nombres=XLSX.read(datos,{type:'array',bookSheets:true}).SheetNames||[];
 var hoja=nombres.indexOf('1')>=0?'1':nombres[0];
 var wb=XLSX.read(datos,{type:'array',sheets:[hoja]}),ws=wb.Sheets[hoja];
 if(!ws)throw new Error('No encontré la hoja 1.');
 var maxR=0,maxC=0;Object.keys(ws).forEach(function(k){if(k.charAt(0)==='!')return;var c=XLSX.utils.decode_cell(k);if(c.r>maxR)maxR=c.r;if(c.c>maxC)maxC=c.c;});
 ws['!ref']=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:maxR,c:Math.min(maxC,30)}});
 var filas=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:null,blankrows:false});
 var hi=-1,titulo='';
 for(var i=0;i<Math.min(filas.length,20);i++){var t=(filas[i]||[]).map(t24bUpper_);if(!titulo)t.forEach(function(x){if(/DEPOSITO|CAMPANA|ESCOBAR/.test(x)&&x.length>6)titulo=x;});if(t.some(function(x){return x.indexOf('PLANILLA')>=0;})){hi=i;break;}}
 var fechaIso=function(v){
  if(v instanceof Date)return v.getFullYear()+'-'+String(v.getMonth()+1).padStart(2,'0')+'-'+String(v.getDate()).padStart(2,'0');
  if(typeof v==='number'&&v>30000&&v<80000){var p=XLSX.SSF.parse_date_code(v);return p?p.y+'-'+String(p.m).padStart(2,'0')+'-'+String(p.d).padStart(2,'0'):'';}
  var m=String(v||'').match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);if(m){var y=Number(m[3]);if(y<100)y+=2000;return y+'-'+String(m[2]).padStart(2,'0')+'-'+String(m[1]).padStart(2,'0');}
  return '';
 };
 // Se toma por POSICIÓN de columna (los títulos cambian de archivo a archivo). Hay dos planillas:
 //  Campana / Escobar: A día · B fecha · C N° planilla · D ING/SAL · E depósito · F origen · G destino · H código · I descripción · J pallets.
 //  Con Observaciones: A día · B fecha · C N° planilla · D observ. · E ING/SAL · F depo · G origen · H destino · I código · J descripción · K pallets.
 var FIJOS=[{dia:0,fecha:1,plan:2,io:3,nave:4,ori:5,des:6,cod:7,desc:8,pal:9},{dia:0,fecha:1,plan:2,io:4,nave:5,ori:6,des:7,cod:8,desc:9,pal:10}];
 var pareceFila=function(f,ix){return !!fechaIso(f[ix.fecha])&&/^(ING|SAL|EGR)/.test(t24bUpper_(f[ix.io]))&&/^\d{3,}$/.test(String(f[ix.cod]==null?'':f[ix.cod]).trim().replace(/\.0+$/,''))&&!isNaN(Number(f[ix.pal]));};
 var desde=hi>=0?hi+1:0,prueba=[];
 for(var q=desde;q<filas.length&&prueba.length<40;q++){var fq=filas[q]||[];if(fq[2]!=null)prueba.push(fq);}
 var ix=null,mejor=0;
 FIJOS.forEach(function(F){var b=prueba.filter(function(f){return pareceFila(f,F);}).length;if(b>mejor){mejor=b;ix=F;}});
 if(!ix||!prueba.length||mejor<prueba.length*0.5){
  // Respaldo: si el archivo no respeta las posiciones, se buscan las columnas por el título.
  if(hi<0)throw new Error('La hoja '+hoja+' no tiene las columnas en la posición de siempre (A día, B fecha, C planilla…) ni la fila de títulos con N° PLANILLA.');
  var h=filas[hi].map(t24bUpper_),col=function(re){for(var j=0;j<h.length;j++)if(re.test(h[j]))return j;return -1;};
  ix={dia:col(/^DIA$/),fecha:col(/^FECH/),plan:col(/PLANILLA/),io:col(/ING|SAL/),nave:col(/^DEPO(SITO)?$/),ori:col(/ORIGEN/),des:col(/DESTINO/),cod:col(/^(COD|ARTIC|SKU|MATERIAL)/),desc:col(/^DESC/),pal:col(/^PALLET/)};
  ['fecha','plan','io','cod','pal'].forEach(function(k){if(ix[k]<0)throw new Error('La hoja '+hoja+' no tiene las columnas en la posición de siempre y falta la columna '+k.toUpperCase()+'.');});
 }
 if(hi<0){hi=desde-1;for(var z=0;z<filas.length&&z<30;z++){if(pareceFila(filas[z]||[],ix)){hi=z-1;break;}}}
 var g=function(r,k){return ix[k]>=0?r[ix[k]]:null;},out=[];
 for(var r=hi+1;r<filas.length;r++){
  var f=filas[r]||[];if(g(f,'plan')==null&&g(f,'cod')==null)continue;
  out.push([g(f,'dia'),fechaIso(g(f,'fecha')),g(f,'plan')==null?'':String(g(f,'plan')),g(f,'io')||'',g(f,'nave')==null?'':String(g(f,'nave')),g(f,'ori')||'',g(f,'des')||'',g(f,'cod')==null?'':String(g(f,'cod')),g(f,'desc')||'',g(f,'pal')]);
 }
 return{hoja:hoja,titulo:titulo,filas:out};
}
function t24bBase64_(buffer){var b=new Uint8Array(buffer),s='',paso=0x8000;for(var i=0;i<b.length;i+=paso)s+=String.fromCharCode.apply(null,b.subarray(i,i+paso));return btoa(s);}
function t24bLeerArchivoLocal_(f){return new Promise(function(ok,mal){var r=new FileReader();r.onload=function(e){ok(e.target.result);};r.onerror=function(){mal(new Error('No se pudo leer '+f.name));};r.readAsArrayBuffer(f);});}
function t24bBufferDeBase64_(b64){var bin=atob(b64),u=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u.buffer;}

async function t24bImportar_(buffer,nombre,fileId,modificadoMs,borrar){
 var libro=t24bLeerLibro_(buffer);
 var r=await t24bRun_('t24bImportarFilasApp',{ctx:t24bCtx_(),filas:libro.filas,titulo:libro.titulo,nombre:nombre,fileId:fileId,modificadoMs:modificadoMs,borrarArchivo:borrar===true,usuario:''});
 if(!r||r.status!=='OK')throw new Error((r&&r.message)||'No se pudo importar '+nombre);
 return r;
}

async function t24bSubir_(){
 var inp=document.getElementById('t24bArchivo'),fs=inp&&inp.files?Array.from(inp.files):[];
 if(!fs.length){t24bAviso_('Elegí uno o más Excel.','warning');return;}
 var msgs=[];
 for(var i=0;i<fs.length;i++){
  var f=fs[i];
  try{
   t24bAviso_('Leyendo '+f.name+'... ('+(i+1)+'/'+fs.length+')','info');
   var buf=await t24bLeerArchivoLocal_(f);
   // Solo viajan las filas de la hoja 1: el Excel no se guarda en Drive (sin basura).
   var r=await t24bImportar_(buf,f.name,'',f.lastModified||Date.now(),false);
   msgs.push('✅ '+f.name+': '+r.message);
  }catch(e){msgs.push('❌ '+f.name+': '+e.message);}
 }
 inp.value='';t24bAviso_(msgs.join('  ·  '),msgs.some(function(m){return m.charAt(0)==='❌';})?'warning':'success');t24bEstadoBase_();
}

async function t24bRevisarCarpeta_(){
 try{
  t24bAviso_('Revisando la carpeta T24...','info');
  var l=await t24bRun_('t24bArchivosApp',{ctx:t24bCtx_()});
  if(!l||l.status!=='OK')throw new Error(l&&l.message||'No se pudo leer la carpeta.');
  var pend=l.archivos.filter(function(a){return a.pendiente;});
  if(!pend.length){t24bAviso_('No hay archivos nuevos ni modificados en la carpeta ('+l.archivos.length+' ya cargados).','success');return;}
  var msgs=[];
  for(var i=0;i<pend.length;i++){
   var a=pend[i];
   try{
    t24bAviso_('Cargando '+a.nombre+' ('+(i+1)+'/'+pend.length+')...','info');
    var d=await t24bRun_('t24bDescargarArchivoApp',{ctx:t24bCtx_(),fileId:a.fileId});
    if(!d||d.status!=='OK')throw new Error(d&&d.message||'No se pudo abrir.');
    var r=await t24bImportar_(t24bBufferDeBase64_(d.base64),d.nombre,d.fileId,d.modificadoMs,true);
    msgs.push('✅ '+a.nombre+': '+r.message+(r.borrado?' Excel enviado a la papelera.':''));
   }catch(e){msgs.push('❌ '+a.nombre+': '+e.message);}
  }
  t24bAviso_(msgs.join('  ·  '),msgs.some(function(m){return m.charAt(0)==='❌';})?'warning':'success');t24bEstadoBase_();
 }catch(e){t24bAviso_('Error: '+e.message,'danger');}
}

async function t24bEstadoBase_(){
 var c=document.getElementById('t24bBase');if(!c)return;
 try{
  var r=await t24bRun_('t24bEstadoApp',{ctx:t24bCtx_()});if(!r||r.status!=='OK')throw new Error(r&&r.message||'');
  c.innerHTML=Object.keys(r.depositos).map(function(d){var x=r.depositos[d];return '<b>'+t24bEsc_(d)+'</b>: '+(x.archivos.length?x.archivos.map(function(a){return '<span class="badge bg-secondary me-1" title="'+t24bEsc_(a.nombre)+'">'+t24bEsc_(a.mes)+' · '+a.filas+'</span>';}).join(''):'<span class="text-muted">sin cargas</span>')+(x.correcciones?' <span class="badge bg-warning text-dark">'+x.correcciones+' corrección(es)</span>':'');}).join('<br>');
 }catch(e){c.textContent='Base T24: '+e.message;}
}

/* --------------------------------------------------- comparación */
var T24B_COLOR_={'OK':'bg-success','DIFERENCIA':'bg-danger','T24 SIN SAP':'bg-warning text-dark','SAP SIN T24':'bg-info text-dark','CC SIN SAP':'bg-dark','APP SIN SAP':'bg-secondary','FALTA EN APP':'bg-warning text-dark border border-danger','DIFERENCIA APP':'bg-danger bg-opacity-75','DUPLICADO EN T24':'bg-warning text-dark border border-dark'};
async function t24bComparar_(){
 var b=document.getElementById('t24bBtnComparar');if(b){b.disabled=true;b.textContent='Comparando...';}
 t24bAviso_('Leyendo SAP, Circuito de camiones, viajes de la app y base T24...','info');
 try{
  var r=await t24bRun_('t24bCompararApp',{ctx:t24bCtx_(),deposito:document.getElementById('t24bDep').value,desde:document.getElementById('t24bDesde').value,hasta:document.getElementById('t24bHasta').value,codigo:document.getElementById('t24bCodigo').value.replace(/\D/g,'')});
  if(!r||r.status!=='OK')throw new Error(r&&r.message||'No se pudo comparar.');
  T24B_.res=r;T24B_.filtro=r.codigo?'':'NO_OK';
  t24bAviso_((r.avisos||[]).join(' · '),(r.avisos||[]).length?'warning':'light');
  t24bRender_();
 }catch(e){t24bAviso_('Error: '+e.message,'danger');}
 finally{if(b){b.disabled=false;b.textContent='🔎 Comparar';}}
}
function t24bFiltrar_(f){T24B_.filtro=f;t24bRender_();}
function t24bRender_(){
 var r=T24B_.res,c=document.getElementById('t24bResultado');if(!r||!c)return;
 var tipoTxt=function(t){return t==='I'?'Ingreso':t==='S'?'Salida':'-';};
 var h='';
 if(r.codigo){var t=r.totalesCodigo||{};h+='<div class="alert alert-light border py-2 small mb-2"><b>'+t24bEsc_(r.codigo)+'</b> '+t24bEsc_(r.descripcionCodigo)+' · neto del período (ingresos − salidas): T24 <b>'+t24bN_(t.t24)+'</b> · SAP <b>'+t24bN_(t.sap)+'</b> · App '+t24bN_(t.app)+' · diferencia T24−SAP <b class="'+(Math.abs(t.dif||0)>0.5?'text-danger':'text-success')+'">'+t24bN_(t.dif)+'</b> pallets</div>';}
 var total=r.filas.length,noOk=r.filas.filter(function(f){return f.estado!=='OK';}).length;
 h+='<div class="d-flex flex-wrap gap-1 mb-2"><button class="btn btn-sm '+(T24B_.filtro==='NO_OK'?'btn-dark':'btn-outline-dark')+'" onclick="t24bFiltrar_(\'NO_OK\')">Con algo para revisar ('+noOk+')</button><button class="btn btn-sm '+(T24B_.filtro===''?'btn-dark':'btn-outline-dark')+'" onclick="t24bFiltrar_(\'\')">Todas ('+total+')</button>';
 Object.keys(r.resumen).forEach(function(k){h+='<button class="btn btn-sm '+(T24B_.filtro===k?'btn-dark':'btn-outline-secondary')+'" onclick="t24bFiltrar_(\''+t24bEsc_(k)+'\')"><span class="badge '+(T24B_COLOR_[k]||'bg-secondary')+'">'+t24bEsc_(k)+'</span> '+r.resumen[k]+'</button>';});
 h+='</div>';
 if(r.ccSinSap&&r.ccSinSap.length&&!r.codigo){h+='<details class="mb-2"><summary class="small fw-bold text-danger">DT que pasaron por Circuito de camiones y no están en SAP ('+r.ccSinSap.length+')</summary><div class="small mt-1">'+r.ccSinSap.map(function(x){return '<span class="badge bg-light text-dark border me-1 mb-1">'+t24bEsc_(x.dt)+' · '+tipoTxt(x.tipo)+' · '+t24bDdmm_(x.fecha)+(x.enT24?' · en T24':'')+(x.enApp?' · en app':'')+'</span>';}).join('')+'</div></details>';}
 var lista=r.filas.filter(function(f){return T24B_.filtro==='NO_OK'?f.estado!=='OK':(!T24B_.filtro||f.estado===T24B_.filtro);});
 if(!lista.length){c.innerHTML=h+'<div class="small text-muted">Nada para mostrar con ese filtro.</div>';return;}
 h+='<div class="table-responsive" style="max-height:60vh;overflow:auto;"><table class="table table-sm table-bordered small mb-0 bg-white"><thead class="table-light" style="position:sticky;top:0;"><tr><th>Fecha</th><th>DT</th><th>Tipo</th><th>Estado</th><th class="text-end">T24</th><th class="text-end">SAP</th><th class="text-end">App</th><th>CC</th>'+(r.codigo?'<th class="text-end">'+t24bEsc_(r.codigo)+' T24/SAP</th>':'<th class="text-end">Cód. con dif.</th>')+'</tr></thead><tbody>';
 lista.slice(0,1500).forEach(function(f,i){
  var idx=r.filas.indexOf(f);
  h+='<tr style="cursor:pointer" onclick="t24bDetalle_('+idx+')"><td>'+t24bDdmm_(f.fecha)+'</td><td class="fw-bold">'+t24bEsc_(f.planilla)+'</td><td>'+tipoTxt(f.tipo)+'</td><td><span class="badge '+(T24B_COLOR_[f.estado]||'bg-secondary')+'">'+t24bEsc_(f.estado)+'</span></td><td class="text-end">'+t24bN_(f.t24)+'</td><td class="text-end">'+t24bN_(f.sap)+'</td><td class="text-end">'+t24bN_(f.app)+'</td><td>'+(f.cc?'✔':'')+'</td><td class="text-end">'+(r.codigo?t24bN_(f.codigoT24)+' / '+t24bN_(f.codigoSap):(f.codigosDif||''))+(f.sugerencia?' <span class="badge bg-primary" title="Coincide '+f.sugerencia.coincidencia+'% con la DT '+t24bEsc_(f.sugerencia.dt)+'">🔗 '+t24bEsc_(f.sugerencia.dt)+' '+f.sugerencia.coincidencia+'%</span>':'')+(f.conCruce?' <span class="badge bg-light text-dark border" title="Hay diferencias contrarias en DT cercanas">↔</span>':'')+(f.incidencias&&f.incidencias.length?' <span class="badge bg-light text-dark border" title="Hubo guardados no aplicados en esta DT">⚑ '+f.incidencias.length+'</span>':'')+(f.repetidasT24?' <span class="badge bg-warning text-dark" title="Filas repetidas en el Excel T24">⧉ '+f.repetidasT24+' repetida'+(f.repetidasT24>1?'s':'')+'</span>':'')+'</td></tr><tr id="t24bDet'+idx+'" class="d-none"><td colspan="9"></td></tr>';
 });
 h+='</tbody></table></div>'+(lista.length>1500?'<div class="small text-muted">Se muestran 1500 de '+lista.length+'. Bajá el CSV para ver todo.</div>':'')+(r.recortado?'<div class="small text-warning">El servidor recortó a 4000 DT: achicá el rango.</div>':'');
 c.innerHTML=h;
}
function t24bDetalle_(idx){
 var f=T24B_.res.filas[idx],tr=document.getElementById('t24bDet'+idx);if(!f||!tr)return;
 if(!tr.classList.contains('d-none')){tr.classList.add('d-none');return;}
 var sug='';if(f.sugerencia){sug='<div class="alert alert-primary py-1 px-2 small mb-1">🔗 Los códigos y pallets coinciden '+f.sugerencia.coincidencia+'% con la DT <b>'+t24bEsc_(f.sugerencia.dt)+'</b> ('+t24bDdmm_(f.sugerencia.fecha)+(f.sugerencia.tipo==='DT_SAP'?', en SAP sin T24':', en T24 sin SAP')+'). Puede ser la misma DT mal tipeada.'+(f.sugerencia.tipo==='DT_SAP'&&f.lineasT24.length?' <button class="btn btn-sm btn-primary py-0 ms-1" onclick="t24bUsarDt_('+idx+')">Usar '+t24bEsc_(f.sugerencia.dt)+' en las líneas T24</button>':'')+'</div>';}
 var rep='';if(f.repetidasT24){var pl=f.repetidasT24>1;rep='<div class="alert alert-warning py-1 px-2 small mb-1">⧉ El Excel T24 tiene <b>'+f.repetidasT24+'</b> fila'+(pl?'s':'')+' repetida'+(pl?'s':'')+' idéntica'+(pl?'s':'')+' (misma fecha, nave, código y pallets). T24 con repetidas: <b>'+t24bN_(f.t24)+'</b> · sin repetidas: <b>'+t24bN_(f.t24SinRepetidas)+'</b> · SAP: <b>'+t24bN_(f.sap)+'</b>.'+(f.estado==='DUPLICADO EN T24'?' Sin las repetidas coincide con SAP: es un error de carga del Excel.':'')+' <button class="btn btn-sm btn-warning py-0 ms-1" onclick="t24bExcluirRepetidas_('+idx+')">Excluir las repetidas</button></div>';}
 var inc=f.incidencias&&f.incidencias.length?'<details class="small mb-1"><summary class="fw-bold">⚑ Historial de sincronización ('+f.incidencias.length+')</summary><div class="text-muted">'+f.incidencias.map(function(x){return '<div class="border-top py-1">'+t24bEsc_(x)+'</div>';}).join('')+'</div><div class="text-muted fst-italic">Referencia: un celular intentó guardar sobre una versión vieja del viaje y no se aplicó. El viaje quedó como lo guardó el otro dispositivo.</div></details>':'';
 var h='<div class="p-1">'+sug+rep+inc+'<div class="small mb-1">'+(f.cc?'Circuito de camiones: '+t24bEsc_(f.cc):'No pasó por Circuito de camiones (en el rango ±5 días).')+'</div><table class="table table-sm table-bordered small mb-1"><thead><tr><th>Código</th><th>Descripción</th><th class="text-end">T24</th><th class="text-end">SAP</th><th class="text-end">App</th><th class="text-end">T24−SAP</th></tr></thead><tbody>';
 f.detalle.forEach(function(d){h+='<tr'+(d.dif!==null&&Math.abs(d.dif)>0.5?' class="table-danger"':'')+'><td>'+t24bEsc_(d.codigo)+'</td><td>'+t24bEsc_(d.descripcion)+'</td><td class="text-end">'+t24bN_(d.t24)+(d.t24SinRepetidas!==undefined&&d.t24SinRepetidas!==d.t24?'<div class="small text-warning">sin rep.: '+t24bN_(d.t24SinRepetidas)+'</div>':'')+'</td><td class="text-end">'+t24bN_(d.sap)+'</td><td class="text-end">'+t24bN_(d.app)+'</td><td class="text-end">'+t24bN_(d.dif)+(d.cruces?'<div class="small text-primary">↔ '+d.cruces.map(t24bEsc_).join(', ')+'</div>':'')+'</td></tr>';});
 h+='</tbody></table>';
 if(f.lineasT24.length){h+='<div class="small fw-bold">Líneas T24 (corregir un error de tipeo)</div><table class="table table-sm small mb-0"><tbody>'+f.lineasT24.map(function(l){var k=t24bEsc_(l.clave);return '<tr><td>'+t24bDdmm_(l.fecha)+'</td><td>Nave '+t24bEsc_(l.nave)+'</td><td>'+t24bEsc_(l.codigo)+'</td><td class="text-end">'+t24bN_(l.pallets)+(l.repetida?' <span class="badge bg-warning text-dark">repetida</span>':'')+'</td><td>'+(l.corregida?'<span class="badge bg-warning text-dark">corregida</span> <button class="btn btn-link btn-sm p-0" onclick="t24bCorregir_(\''+k+'\',\'quitar\')">Quitar corrección</button>':'<button class="btn btn-link btn-sm p-0" onclick="t24bCorregir_(\''+k+'\',\'editar\')">Corregir</button> · <button class="btn btn-link btn-sm p-0 text-danger" onclick="t24bCorregir_(\''+k+'\',\'excluir\')">Excluir</button>')+'</td></tr>';}).join('')+'</tbody></table>';}
 tr.firstChild.innerHTML=h+'</div>';tr.classList.remove('d-none');
}
async function t24bCorregir_(clave,modo){
 var req={ctx:t24bCtx_(),deposito:T24B_.res.deposito,clave:clave};
 if(modo==='quitar')req.borrar=true;
 else if(modo==='excluir'){if(typeof t24Confirmar==='function'&&!(await t24Confirmar('¿Excluir esta línea T24 de las comparaciones?')))return;req.excluir=true;}
 else{
  var dt=prompt('DT correcta (vacío = no cambia):','');if(dt===null)return;
  var cod=prompt('Código correcto (vacío = no cambia):','');if(cod===null)return;
  var pal=prompt('Pallets correctos (vacío = no cambia):','');if(pal===null)return;
  if(!dt&&!cod&&!pal)return;req.dt=dt;req.codigo=cod;req.pallets=pal;
 }
 try{var r=await t24bRun_('t24bCorregirApp',req);if(!r||r.status!=='OK')throw new Error(r&&r.message||'');t24bAviso_(r.message+' Volvé a comparar para ver el efecto.','success');}catch(e){t24bAviso_('Error: '+e.message,'danger');}
}
async function t24bExcluirRepetidas_(idx){
 var f=T24B_.res.filas[idx];if(!f)return;var rep=(f.lineasT24||[]).filter(function(l){return l.repetida&&!l.corregida;});
 if(!rep.length){t24bAviso_('No quedan filas repetidas sin corregir en esta DT.','info');return;}
 if(typeof t24Confirmar==='function'&&!(await t24Confirmar('¿Excluir '+rep.length+' fila'+(rep.length>1?'s':'')+' repetida'+(rep.length>1?'s':'')+' de la DT '+f.planilla+'? Queda una de cada una. Se puede deshacer con "Quitar corrección".')))return;
 try{for(var i=0;i<rep.length;i++){var r=await t24bRun_('t24bCorregirApp',{ctx:t24bCtx_(),deposito:T24B_.res.deposito,clave:rep[i].clave,excluir:true});if(!r||r.status!=='OK')throw new Error(r&&r.message||'');}
  t24bAviso_('Listo: '+rep.length+' repetida'+(rep.length>1?'s':'')+' excluida'+(rep.length>1?'s':'')+'.','success');t24bComparar_();}catch(e){t24bAviso_('Error: '+e.message,'danger');}
}
async function t24bUsarDt_(idx){
 var f=T24B_.res.filas[idx];if(!f||!f.sugerencia)return;
 if(typeof t24Confirmar==='function'&&!(await t24Confirmar('¿Pasar las líneas T24 de la DT '+f.planilla+' a la DT '+f.sugerencia.dt+'? Queda como corrección (se puede quitar).')))return;
 try{var r=await t24bRun_('t24bCorregirDtApp',{ctx:t24bCtx_(),deposito:T24B_.res.deposito,dtActual:f.dt,dtNuevo:f.sugerencia.dt,fecha:f.fecha});if(!r||r.status!=='OK')throw new Error(r&&r.message||'');t24bAviso_(r.message,'success');t24bComparar_();}catch(e){t24bAviso_('Error: '+e.message,'danger');}
}
function t24bCsv_(){
 var r=T24B_.res;if(!r){t24bAviso_('Primero compará.','warning');return;}
 var q=function(v){v=v==null?'':String(v);return /[";\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v;};
 var L=[['FECHA','DT','TIPO','ESTADO','CODIGO','DESCRIPCION','T24','SAP','APP','T24_MENOS_SAP','CC','DT_PARECIDA','CRUCES_CODIGO','T24_SIN_REPETIDAS','INCIDENCIAS_SINCRONIZACION'].join(';')];
 r.filas.forEach(function(f){f.detalle.forEach(function(d){L.push([f.fecha,f.planilla,f.tipo==='I'?'INGRESO':f.tipo==='S'?'SALIDA':'',f.estado,d.codigo,d.descripcion,d.t24,d.sap,d.app,d.dif,f.cc,f.sugerencia?f.sugerencia.dt+' '+f.sugerencia.coincidencia+'%':'',(d.cruces||[]).join(' '),d.t24SinRepetidas==null?'':d.t24SinRepetidas,(f.incidencias||[]).join(' | ')].map(function(v){return q(typeof v==='number'?String(v).replace('.',','):v);}).join(';'));});});
 var blob=new Blob(['﻿'+L.join('\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='DIFERENCIAS_T24_'+r.deposito.replace(/\s+/g,'')+'_'+r.desde+'_'+r.hasta+(r.codigo?'_'+r.codigo:'')+'.csv';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},3000);
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){t24bInstalar_(0);});else t24bInstalar_(0);

