
// ingresos-egresos-sincronizacion — funciones de ingresos-egresos (origen: Camiones_Form). Sin cambios de lógica.
function t24IEVisualLayoutReflejar_(deposito){
 const normalizar=v=>String(v||'').trim().toUpperCase().replace(/\s+/g,' ');
 const dep=normalizar(deposito),activo=normalizar(typeof obtenerDepositoActivo==='function'?obtenerDepositoActivo():deposito);
 if(!dep||dep!==activo)return;
 try{if(typeof movUiLimpiarCacheSugerencias_==='function')movUiLimpiarCacheSugerencias_();}catch(e){console.warn('Caché de sugerencias:',e);}
 try{if(typeof t24InvalidarResumenDashboardLayout_==='function')t24InvalidarResumenDashboardLayout_(dep);}catch(e){console.warn('Caché dashboard:',e);}
 if(window.T24_IE_LAYOUT_REDIBUJO_PENDIENTE_===true)return;
 window.T24_IE_LAYOUT_REDIBUJO_PENDIENTE_=true;
 const actualizar=function(){
 window.T24_IE_LAYOUT_REDIBUJO_PENDIENTE_=false;
 if(dep!==normalizar(typeof obtenerDepositoActivo==='function'?obtenerDepositoActivo():dep))return;
 try{
 const sec=document.getElementById('sec-frescura');
 if(sec&&sec.offsetParent!==null&&typeof t24RenderizarLayoutActual_==='function'){
 const ruta=typeof obtenerRutaLayoutGuardada_==='function'?obtenerRutaLayoutGuardada_():typeof layoutRutaActual!=='undefined'?layoutRutaActual:null;
 t24RenderizarLayoutActual_(ruta||{nivel:'NAVES',nave:'',pasillo:''});
 }
 }catch(e){console.warn('Redibujado de Layout:',e);}
 try{
 const sec=document.getElementById('sec-dashboard');
 if(sec&&sec.offsetParent!==null&&typeof actualizarDashboardInicial==='function')actualizarDashboardInicial();
 }catch(e){console.warn('Redibujado de dashboard:',e);}
 try{
 const sec=document.getElementById('sec-busqueda-stock');
 if(sec&&sec.offsetParent!==null&&typeof busquedaStockCargarDesdeLocal_==='function')Promise.resolve(busquedaStockCargarDesdeLocal_(true)).catch(function(e){console.warn('Stock local visual:',e);});
 }catch(e){console.warn('Redibujado de búsqueda stock:',e);}
 };
 if(typeof requestAnimationFrame==='function')requestAnimationFrame(actualizar);else actualizar();
}

function t24ViajesFirmaDato_(x){const z=JSON.stringify(x),t=String(z===undefined?'':z);let a=2166136261,b=5381;for(let i=0;i<t.length;i++){const c=t.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b,33)^c;}return(a>>>0).toString(36)+'-'+(b>>>0).toString(36);}

function t24ViajesManifiesto_(viajes){const out={};(Array.isArray(viajes)?viajes:[]).forEach(v=>{const id=String(v&&v.viajeId||'').trim();if(!id||out[id])throw Error('VIAJE_ID ausente o repetido en fotografía JSON: '+id);const control=String(v.estadoControl||v.controlEstado||'').toUpperCase(),lineas=control==='CONTROLADO'&&Array.isArray(v.rows)&&v.rows.length?v.rows:(Array.isArray(v.plan)&&v.plan.length?v.plan:(Array.isArray(v.rows)?v.rows:[])),m={},sinId=[];lineas.forEach((r,i)=>{const k=String(r&&r.lineaId||'').trim();if(!k){sinId.push(i+1);return;}if(Object.prototype.hasOwnProperty.call(m,k))throw Error('LINEA_ID duplicado en foto: '+id+'/'+k);m[k]=t24ViajesFirmaDato_(r);});out[id]={dt:String(v.dt||''),estado:String(v.estado||'ABIERTO'),control:control,revision:Number(v.revision)||0,lineas:m,sinId:sinId};});return out;}

function t24ViajesDiferenciasLocal_(antes,despues){const tipos=['altasDT','bajasDT','cambiosDT','altasLinea','bajasLinea','cambiosLinea'],r={};tipos.forEach(k=>{r[k]=[];r[k+'Total']=0;});function meter(k,v){r[k+'Total']++;if(r[k].length<30)r[k].push(v);}Object.keys(antes||{}).forEach(id=>{if(!despues[id])meter('bajasDT',id);});Object.keys(despues||{}).forEach(id=>{const nuevo=despues[id],viejo=antes&&antes[id];if(!viejo){meter('altasDT',id);return;}if(viejo.dt!==nuevo.dt||viejo.estado!==nuevo.estado||viejo.control!==nuevo.control||viejo.revision!==nuevo.revision)meter('cambiosDT',id);Object.keys(viejo.lineas||{}).forEach(k=>{if(!Object.prototype.hasOwnProperty.call(nuevo.lineas||{},k))meter('bajasLinea',id+'|'+k);});Object.keys(nuevo.lineas||{}).forEach(k=>{if(!Object.prototype.hasOwnProperty.call(viejo.lineas||{},k))meter('altasLinea',id+'|'+k);else if(viejo.lineas[k]!==nuevo.lineas[k])meter('cambiosLinea',id+'|'+k);});});r.lineasSinId=Object.entries(despues||{}).filter(x=>x[1].sinId&&x[1].sinId.length).map(x=>({viajeId:x[0],cantidad:x[1].sinId.length})).slice(0,20);r.total=tipos.reduce((a,k)=>a+r[k+'Total'],0);return r;}

function t24ViajesPendientesDiagnostico_(dep,viajes){const pref='T24_VIAJE_RESCATE_V1|'+String(dep||'').trim().toUpperCase()+'|',visibles={};(viajes||[]).forEach(v=>{visibles[String(v.viajeId||'')]=v;});const out={total:0,registros:[]};try{for(let i=0;i<localStorage.length;i++){const key=localStorage.key(i);if(!key||!key.startsWith(pref))continue;const r=JSON.parse(localStorage.getItem(key)||'null');if(!r||r.estado==='CONFIRMADO')continue;out.total++;if(out.registros.length>=30)continue;const id=String(r.viajeId||''),v=visibles[id],filas=(v&&(Array.isArray(v.rows)&&v.rows.length?v.rows:v.plan))||[],ids=new Set(filas.map(x=>String(x&&x.lineaId||'')).filter(Boolean)),pend=Array.isArray(r.rows)?r.rows:[],faltan=pend.filter(x=>x&&x.lineaId&&!ids.has(String(x.lineaId))).map(x=>String(x.lineaId)).slice(0,12);out.registros.push({viajeId:id,estado:String(r.estado||'PENDIENTE'),enListaAbiertos:!!v,idsNoVisiblesEnAbiertos:faltan,filasLocalesNuevasSinId:pend.filter(x=>x&&!x.lineaId).length,verificacion:!v?'NO_VERIFICABLE_EN_LISTA_ABIERTOS':faltan.length?'REVISAR_IDENTIDADES':'REVISION_DE_CONTENIDO_PENDIENTE'});}}catch(e){out.error=String(e&&e.message||e);}return out;}

function t24IELocalDt_(v){
 if(!v)return '';
 const c=v.cabecera;
 return String(v.dt||v.viaje?.dt||(!Array.isArray(c)?c?.dt:c?.[4])||'').replace(/\D/g,'');
}

function t24IELocalOculto_(db,v){
 if(!v)return true;
 const id=String(v.viajeId||(Array.isArray(v.cabecera)?v.cabecera[0]:'')||'').trim();
 if(!id)return false;
 if(db.eliminados?.[id])return true;
 const dt=t24IELocalDt_(v),marca=dt?db.eliminadosDt?.[dt]:null;
 return !!(marca&&String(marca.viajeId||'').trim()===id);
}

function t24IEGlobalPendientes_(dep){
 dep=String(dep||'').trim().toUpperCase();
 const db=t24IELocalBase_(dep),porId=new Map(),eventos=db.eventos||[];
 eventos.forEach(e=>{
 if(e&&e.estado==='SOLO_LOCAL'&&e.operacionId&&e.viajeId&&!db.eliminados?.[e.viajeId])
 porId.set(String(e.viajeId),e);
 });
 const meta=Array.from(porId.values())
 .filter(e=>!eventos.some(z=>String(z.viajeId||'')===String(e.viajeId)&&z.estado==='CONFLICTO'))
 .sort((a,b)=>Date.parse(a.fecha||'')-Date.parse(b.fecha||''))
 .slice(0,4).map(e=>{
 const id=String(e.viajeId),base=db.confirmaciones?.[id];
 const idsAgrupados=eventos.filter(z=>String(z.viajeId||'')===id&&z.estado==='SOLO_LOCAL').map(z=>String(z.operacionId||'')).filter(Boolean).slice(-100);
 return{
 operacionId:String(e.operacionId),
 idsAgrupados,
 viajeId:id,
 accion:String(e.accion||'').toUpperCase(),
 revisionBase:base?Number(base.revisionViaje)||0:Number(e.viaje?.revisionViaje||e.viaje?.revision||(Array.isArray(e.viaje?.cabecera)?e.viaje.cabecera[10]:0))||0,
 dt:String(e.referencia?.dt||e.viaje?.dt||''),
 viaje:e.viaje||null,
 stock:e.stock||null,
 stockEnGrupo:eventos.filter(z=>String(z.viajeId||'')===id&&z.estado==='SOLO_LOCAL'&&z.stock).map(z=>({operacionId:String(z.operacionId),accion:String(z.accion),stock:z.stock,stockListo:z.stockEstado==='PENDIENTE'})).slice(-100)
 };
 });
 const quedan=4-meta.length;
 const stock=quedan>0?eventos
 .filter(e=>e&&e.stock&&e.stockEstado==='PENDIENTE'&&e.estado==='CONFIRMADO_JSON'&&e.operacionId&&e.viajeId&&!db.eliminados?.[e.viajeId])
 .slice(0,quedan)
 .map(e=>({
 operacionId:'STOCK_'+String(e.operacionId),
 viajeId:String(e.viajeId),
 accion:'STOCK',
 stock:e.stock,
 dt:String(e.viaje?.dt||e.referencia?.cabecera?.dt||'')
 })):[];
 return meta.concat(stock);
}

// Incidencias de Ingresos/Egresos de ESTE dispositivo (movimientos que el JSON no aceptó o que quedaron a medias).
// Operario: una línea corta, sin detalle técnico. Administrador: detalle y acciones (descartar / reenviar stock).
function t24IEIncidenciasLista_(db){
 const map=new Map(),ahora=Date.now();
 (db.eventos||[]).forEach(e=>{
 if(!e||!e.viajeId)return;
 const conflicto=String(e.estado||'').toUpperCase()==='CONFLICTO',st=String(e.stockEstado||'').toUpperCase();
 // "Esperando Layout local" dura un instante mientras se guarda; solo es incidencia si quedó trabado (más de 2 minutos).
 const esperando=st==='ESPERANDO_LAYOUT_LOCAL'&&ahora-Date.parse(e.fecha||'')>120000;
 const stock=st==='REQUIERE_CONCILIACION'||esperando;
 if(!conflicto&&!stock)return;
 const clave=String(e.viajeId),dt=String(e.viaje?.dt||e.referencia?.cabecera?.dt||clave);
 const motivo=String(conflicto?e.detalle||'Revisar sincronización':e.stockMensaje||'Revisar Layout').slice(0,180);
 const previo=map.get(clave)||{viajeId:clave,dt:dt,conflicto:false,stock:false,reenviable:false,motivos:[]};
 previo.conflicto=previo.conflicto||conflicto;previo.stock=previo.stock||stock;
 // Solo se puede reenviar el stock que nunca llegó al servidor porque el Layout local no se confirmó.
 if(stock&&!conflicto&&/Layout local no confirmado|No se confirmó descuento en Layout local/i.test(String(e.stockMensaje||''))||esperando)previo.reenviable=true;
 if(previo.motivos.indexOf(motivo)<0)previo.motivos.push(motivo);
 map.set(clave,previo);
 });
 return Array.from(map.values());
}

function t24IEIncidenciasVisuales_(dep,db){
 if(String(dep||'').toUpperCase()!==logViajeDepositoActual_())return;
 const cont=document.getElementById('contenedorViajesAbiertosLog');if(!cont)return;
 const base=db||t24IELocalBase_(dep),lista=t24IEIncidenciasLista_(base);
 let panel=document.getElementById('t24IEIncidenciasOperativas');
 if(!lista.length){if(panel)panel.remove();return;}
 if(!panel){panel=document.createElement('div');panel.id='t24IEIncidenciasOperativas';cont.parentNode.insertBefore(panel,cont);}
 const admin=String(window.usuarioActivo&&window.usuarioActivo.rol||'').toUpperCase()==='ADMIN';
 panel.className=admin?'alert alert-warning border my-2':'alert alert-light border my-2 py-2 small';
 panel.replaceChildren();
 if(!admin){
 panel.textContent='⏳ '+lista.length+' DT de este dispositivo en revisión por administración (DT '+lista.slice(0,5).map(x=>x.dt).join(', ')+(lista.length>5?'…':'')+'). No repitas el movimiento.';
 return;
 }
 const titulo=document.createElement('strong');titulo.textContent='⚠ '+lista.length+' DT con incidencias en este dispositivo';panel.appendChild(titulo);
 const ayuda=document.createElement('div');ayuda.className='small text-muted';ayuda.textContent='Descartar: deja la DT como está en el JSON y quita el aviso (no mueve stock). Reenviar stock: vuelve a mandar al JSON un movimiento que no llegó.';panel.appendChild(ayuda);
 lista.slice(0,15).forEach(x=>{
 const fila=document.createElement('div');fila.className='small border-top pt-2 mt-2 d-flex flex-wrap align-items-center gap-2';
 const txt=document.createElement('span');txt.className='flex-grow-1';txt.textContent='DT '+x.dt+' · '+(x.conflicto?'conflicto JSON':'stock pendiente')+': '+x.motivos.join(' | ');fila.appendChild(txt);
 if(x.reenviable){const b=document.createElement('button');b.type='button';b.className='btn btn-sm btn-outline-success';b.textContent='Reenviar stock';b.onclick=function(){t24IEIncidenciaResolver_(dep,x.viajeId,'REENVIAR');};fila.appendChild(b);}
 const d=document.createElement('button');d.type='button';d.className='btn btn-sm btn-outline-dark';d.textContent='Descartar';d.onclick=function(){t24IEIncidenciaResolver_(dep,x.viajeId,'DESCARTAR');};fila.appendChild(d);
 panel.appendChild(fila);
 });
 if(lista.length>15){const resto=document.createElement('div');resto.className='small mt-2';resto.textContent='Y '+(lista.length-15)+' más.';panel.appendChild(resto);}
}

// Acciones del administrador sobre una incidencia local. No modifican el JSON ni el stock del servidor.
async function t24IEIncidenciaResolver_(dep,viajeId,accion){
 dep=String(dep||'').trim().toUpperCase();viajeId=String(viajeId||'');
 if(String(window.usuarioActivo&&window.usuarioActivo.rol||'').toUpperCase()!=='ADMIN')return;
 const db=t24IELocalBase_(dep),eventos=(db.eventos||[]).filter(e=>String(e.viajeId||'')===viajeId);
 if(!eventos.length)return t24IEIncidenciasVisuales_(dep,db);
 const dt=String(eventos[0].viaje?.dt||eventos[0].referencia?.cabecera?.dt||viajeId);
 const texto=accion==='REENVIAR'
 ?'Reenviar al JSON el stock pendiente de la DT '+dt+'.\n\nEl servidor controla que no se aplique dos veces.'
 :'Descartar la incidencia de la DT '+dt+' en este dispositivo.\n\nLa DT queda como está en el JSON. Este dispositivo deja de intentar enviarla y el Layout local se vuelve a alinear con el JSON. No se mueve stock.';
 const ok=typeof movT24ConfirmarIE_==='function'?await movT24ConfirmarIE_(texto):await t24Confirmar(texto);
 if(!ok)return;
 let tocoStock=false;
 if(accion==='REENVIAR'){
 eventos.forEach(e=>{const st=String(e.stockEstado||'').toUpperCase();if(e.stock&&(st==='REQUIERE_CONCILIACION'||st==='ESPERANDO_LAYOUT_LOCAL')&&String(e.estado||'')!=='CONFLICTO'){e.stockEstado='PENDIENTE';e.stockMensaje='';}});
 }else{
 db.eventos=(db.eventos||[]).filter(e=>{
 if(String(e.viajeId||'')!==viajeId)return true;
 const st=String(e.stockEstado||'').toUpperCase();
 if(e.stock&&st!=='APLICADO')tocoStock=true;
 // Se quitan los envíos pendientes de esa DT; lo ya confirmado queda para la conciliación normal.
 return String(e.estado||'')==='CONFIRMADO_JSON'&&!(e.stock&&st!=='APLICADO');
 });
 if(db.viajes)delete db.viajes[viajeId];
 if(db.confirmaciones)delete db.confirmaciones[viajeId];
 }
 try{localStorage.setItem('T24_IE_OPERATIVO_V1_'+dep,JSON.stringify(db));}catch(e){return movT24AvisoIE_('No se pudo guardar el cambio en este dispositivo: '+String(e.message||e));}
 // Si se descartó stock, el Layout local se vuelve a bajar del JSON en el próximo ciclo.
 if(tocoStock&&typeof layoutGuardarRevisionLocal_==='function')layoutGuardarRevisionLocal_(dep,0);
 t24IEIncidenciasVisuales_(dep,db);
 if(typeof logViajesRenderAbiertos_==='function'&&typeof logViajesLeerLocal_==='function')try{logViajesRenderAbiertos_(logViajesLeerLocal_(dep)||[],'LOCAL');}catch(e){}
 if(typeof t24GlobalForzar_==='function')setTimeout(t24GlobalForzar_,300);
}

// Respuesta del servidor sobre las DT con incidencias de este dispositivo (se consulta cada 10 minutos como máximo,
// dentro del ciclo global). Si la DT fue anulada en el JSON, el aviso ya no tiene sentido y se limpia solo.
// Si el stock figura aplicado en el Layout JSON, se marca como aplicado.
function t24IEIncidenciasAplicarEstado_(dep,resultados){
 if(!Array.isArray(resultados)||!resultados.length)return;
 dep=String(dep||'').trim().toUpperCase();
 const db=t24IELocalBase_(dep);let cambio=false,tocoStock=false;
 resultados.forEach(r=>{
 if(!r||!r.viajeId)return;
 const id=String(r.viajeId);
 if(r.estado==='ANULADO'){
 const antes=(db.eventos||[]).length;
 (db.eventos||[]).forEach(e=>{if(String(e.viajeId||'')===id&&e.stock&&String(e.stockEstado||'')!=='APLICADO')tocoStock=true;});
 db.eventos=(db.eventos||[]).filter(e=>String(e.viajeId||'')!==id);
 if(db.viajes&&db.viajes[id]){delete db.viajes[id];cambio=true;}
 if(db.confirmaciones)delete db.confirmaciones[id];
 if(antes!==db.eventos.length)cambio=true;
 return;
 }
 (Array.isArray(r.stockAplicado)?r.stockAplicado:[]).forEach(op=>{
 const e=(db.eventos||[]).find(z=>'STOCK_'+String(z.operacionId||'')===String(op)&&String(z.viajeId||'')===id);
 if(e&&String(e.stockEstado||'')!=='APLICADO'){e.stockEstado='APLICADO';e.stockMensaje='';cambio=true;}
 });
 });
 if(!cambio)return;
 try{localStorage.setItem('T24_IE_OPERATIVO_V1_'+dep,JSON.stringify(db));}catch(e){console.warn('No se pudo limpiar incidencias locales:',e);return;}
 if(tocoStock&&typeof layoutGuardarRevisionLocal_==='function')layoutGuardarRevisionLocal_(dep,0);
 t24IEIncidenciasVisuales_(dep,db);
}

// Lista corta de DT con incidencias para preguntarle al servidor su estado. Como máximo cada 10 minutos.
var T24_IE_INCID_CONSULTA_={};
function t24IEIncidenciasParaConsultar_(dep){
 dep=String(dep||'').trim().toUpperCase();
 const ahora=Date.now();
 if(ahora-(Number(T24_IE_INCID_CONSULTA_[dep])||0)<600000)return [];
 const db=t24IELocalBase_(dep),lista=t24IEIncidenciasLista_(db);
 if(!lista.length)return [];
 T24_IE_INCID_CONSULTA_[dep]=ahora;
 return lista.slice(0,20).map(x=>({
 viajeId:x.viajeId,dt:x.dt,
 ops:(db.eventos||[]).filter(e=>String(e.viajeId||'')===x.viajeId&&e.stock&&String(e.stockEstado||'')==='REQUIERE_CONCILIACION').map(e=>'STOCK_'+String(e.operacionId||'')).slice(0,20)
 }));
}

function t24IEGlobalConfirmar_(dep,confirmaciones){
 if(!Array.isArray(confirmaciones)||!confirmaciones.length)return;
 dep=String(dep||'').trim().toUpperCase();
 const db=t24IELocalBase_(dep);
 db.confirmaciones=db.confirmaciones||{};
 let cambia=false;
 confirmaciones.forEach(r=>{
 if(!r||!r.operacionId||!r.viajeId)return;
 const id=String(r.viajeId);
 if(String(r.operacionId).startsWith('STOCK_')){
 const e=(db.eventos||[]).find(z=>
 String(z.operacionId)===String(r.operacionId).slice(6)&&
 String(z.viajeId)===id
 );
 if(e){
 e.stockEstado=r.estado==='STOCK_APLICADO'?'APLICADO':'REQUIERE_CONCILIACION';
 e.stockMensaje=String(r.message||'');
 e.stockRevision=Number(r.revisionLayout)||0;
 cambia=true;
 if(e.stockEstado!=='APLICADO')console.warn('T24 IE: DT '+String(e.viaje?.dt||id)+' requiere conciliación de stock: '+e.stockMensaje);
 }
 return;
 }
 const indice=(db.eventos||[]).findIndex(e=>String(e.operacionId||'')===String(r.operacionId)&&String(e.viajeId||'')===id);
 if(indice<0)return;
 const estado=String(r.estado||'').toUpperCase();
 if(estado==='CONFIRMADA'){
 for(let i=0;i<=indice;i++){
 const e=db.eventos[i];
 if(e&&String(e.viajeId||'')===id&&String(e.estado||'')==='SOLO_LOCAL'){
 e.estado='CONFIRMADO_JSON';
 e.revisionViajeJSON=Number(r.revisionViaje)||0;
 cambia=true;
 }
 }
 db.propias=db.propias||{};
 Object.keys(db.propias).forEach(k=>{if(Date.now()-Number(db.propias[k].fecha||0)>4*86400000)delete db.propias[k];});
 db.propias[id]={op:String(r.operacionId),rev:Number(r.revisionViaje)||0,fecha:Date.now()};
 db.confirmaciones[id]={
 operacionId:String(r.operacionId),
 revisionViaje:Number(r.revisionViaje)||0,
 revisionJSON:Number(r.revisionJSON)||0,
 borrado:r.borrado===true,
 lineaIds:r.lineaIds||[]
 };
 const ultimo=db.eventos.filter(e=>String(e.viajeId||'')===id).slice(-1)[0];
 if(ultimo&&String(ultimo.operacionId)===String(r.operacionId)){
 // La copia local quedó igual a lo que el JSON aceptó: se le pone la revisión nueva. Si no, al agregar otra
 // precarga o faltante después de que la foto concilió, la copia mandaba la revisión vieja y el JSON lo
 // rechazaba como "cambió en otro dispositivo" (la segunda agregada andaba, la tercera se rompía).
 const rev=Number(r.revisionViaje)||0;
 const sellar=v=>{
 if(!v)return;
 if(rev>0){v.revisionViaje=rev;v.revision=rev;}
 if(!Array.isArray(r.lineaIds))return;
 const rows=Array.isArray(v.rows)&&v.rows.length?v.rows:v.plan;
 if(Array.isArray(rows)&&rows.length===r.lineaIds.length)
 rows.forEach((x,i)=>{if(x&&!x.lineaId)x.lineaId=String(r.lineaIds[i]);});
 if(Array.isArray(v.plan)&&v.plan.length===r.lineaIds.length)
 v.plan.forEach((x,i)=>{if(x&&!x.lineaId)x.lineaId=String(r.lineaIds[i]);});
 };
 sellar(db.viajes?.[id]);
 const cache=typeof LOG_VIAJE_DETALLE_CACHE_!=='undefined'?LOG_VIAJE_DETALLE_CACHE_[dep+'|'+id]:null;
 if(cache&&cache.viaje)sellar(cache.viaje);
 }
 cambia=true;
 }else if(estado==='CONFLICTO'&&/anulad/i.test(String(r.message||''))){
 // El JSON dice que la DT está anulada: no hay nada que sincronizar; se limpia sin aviso.
 db.eventos=(db.eventos||[]).filter(e=>String(e.viajeId||'')!==id);
 if(db.viajes)delete db.viajes[id];
 if(db.confirmaciones)delete db.confirmaciones[id];
 cambia=true;
 }else if(estado==='CONFLICTO'){
 let nuevoConflicto=false;
 for(let i=0;i<=indice;i++){
 const e=db.eventos[i];
 if(e&&String(e.viajeId||'')===id&&String(e.estado||'')==='SOLO_LOCAL'){
 e.estado='CONFLICTO';
 e.detalle=String(r.message||'Cambio simultáneo');
 if(e.stock&&e.stockEstado==='PENDIENTE'){
 e.stockEstado='REQUIERE_CONCILIACION';
 e.stockMensaje=e.detalle;
 }
 cambia=true;
 nuevoConflicto=true;
 }
 }
 if(nuevoConflicto)console.warn('T24 IE: DT '+String(r.dt||id)+' con conflicto JSON: '+String(r.message||'Cambio simultáneo'));
 }
 });
 if(cambia)try{
 localStorage.setItem('T24_IE_OPERATIVO_V1_'+dep,JSON.stringify(db));
 t24IEIncidenciasVisuales_(dep,db);
 }catch(e){console.warn('No se pudo confirmar la sincronización local:',e);}
}

function t24IEGlobalConciliarFoto_(dep,recientes,revisionJSON){
 if(!Array.isArray(recientes))return;
 dep=String(dep||'').trim().toUpperCase();
 const db=t24IELocalBase_(dep);
 const porId=new Map(recientes.filter(v=>v&&v.viajeId).map(v=>[String(v.viajeId),v]));
 let cambio=false;
 const conciliados=new Set();
 Object.entries(db.confirmaciones||{}).forEach(([id,ack])=>{
 if(!ack||!ack.operacionId||Number(revisionJSON)<Number(ack.revisionJSON))return;
 if((db.eventos||[]).some(e=>String(e.viajeId||'')===id&&['SOLO_LOCAL','CONFLICTO'].includes(String(e.estado||''))))return;
 const v=porId.get(id),rev=Number(v?.cabecera?.[10])||0;
 if(ack.borrado===true){
 if(v)return;
 }else{
 if(!v||rev<Number(ack.revisionViaje))return;
 const ids=new Set((v.lineas||[]).map(x=>String(x.lineaId||'')));
 if(ack.lineaIds?.some(k=>!ids.has(String(k))))return;
 }
 if(db.viajes?.[id]){delete db.viajes[id];cambio=true;}
 if(db.eliminados?.[id]){delete db.eliminados[id];cambio=true;}
 delete db.confirmaciones[id];
 conciliados.add(id);
 cambio=true;
 });
 if(cambio){
 db.eventos=(db.eventos||[]).filter(e=>!conciliados.has(String(e.viajeId||''))||String(e.estado||'')!=='CONFIRMADO_JSON'||(e.stock&&e.stockEstado!=='APLICADO'));
 try{
 localStorage.setItem('T24_IE_OPERATIVO_V1_'+dep,JSON.stringify(db));
 }catch(e){console.warn('No se pudo cerrar la conciliación de la foto JSON:',e);}
 }
}

// Una edición que el JSON rechazó bloquea las siguientes. Si la DT no tiene stock pendiente,
// se ofrece descartar lo local y volver a la versión del JSON (no mueve stock).
async function t24IEConflictoOfrecerDescarte_(dep,id){
 dep=String(dep||'').trim().toUpperCase();id=String(id||'');
 const db=t24IELocalBase_(dep),propios=(db.eventos||[]).filter(e=>String(e.viajeId||'')===id);
 const conflicto=propios.find(e=>e.estado==='CONFLICTO'),motivo=String(conflicto&&conflicto.detalle||'Cambio simultáneo');
 if(propios.some(e=>e.stock&&String(e.stockEstado||'').toUpperCase()!=='APLICADO')){movT24AvisoIE_('La DT tiene un conflicto con el JSON ('+motivo+') y stock pendiente. Lo resuelve administración desde el aviso de incidencias; no repitas el movimiento.');return;}
 if(!await movT24ConfirmarIE_('La DT no se pudo sincronizar:\n'+motivo+'\n\n¿Descartar los cambios de este dispositivo y volver a la versión del JSON?\nNo se mueve stock. Después volvé a abrir el viaje y cargá la corrección.'))return;
 db.eventos=(db.eventos||[]).filter(e=>String(e.viajeId||'')!==id||String(e.estado||'')==='CONFIRMADO_JSON');
 if(db.viajes)delete db.viajes[id];
 if(db.confirmaciones)delete db.confirmaciones[id];
 try{localStorage.setItem('T24_IE_OPERATIVO_V1_'+dep,JSON.stringify(db));}catch(e){return movT24AvisoIE_('No se pudo guardar en este dispositivo: '+String(e.message||e));}
 delete LOG_VIAJE_DETALLE_CACHE_[dep+'|'+id];
 if(typeof t24ViajeRescateBorrar_==='function')t24ViajeRescateBorrar_(dep,id);
 const m=document.getElementById('modalViajeEditorUnico');
 if(m&&m.classList.contains('show')){T24_VIAJE_EDITOR_=null;window.T24_VIAJE_EDITOR_SOLO_EDICION_=false;bootstrap.Modal.getOrCreateInstance(m).hide();}
 t24IEIncidenciasVisuales_(dep,db);
 if(dep===logViajeDepositoActual_())logViajesRenderAbiertos_(logViajesLeerLocal_(dep)||[],'LOCAL');
 if(typeof t24GlobalForzar_==='function')setTimeout(t24GlobalForzar_,300);
 movT24AvisoIE_('Listo. Volvé a abrir el viaje: se carga la versión del JSON.');
}

function t24IELocalBase_(dep){
 dep=String(dep||logViajeDepositoActual_()).trim().toUpperCase();
 try{
 const x=JSON.parse(localStorage.getItem('T24_IE_OPERATIVO_V1_'+dep)||'null');
 if(x&&x.viajes&&x.eliminados&&Array.isArray(x.eventos)){
 if(!x.eliminadosDt||typeof x.eliminadosDt!=='object')x.eliminadosDt={};
 return x;
 }
 }catch(e){console.warn('Base local de viajes:',e);}
 return {viajes:{},eliminados:{},eliminadosDt:{},eventos:[]};
}

function t24IELocalDetalle_(dep,id){
 dep=String(dep||logViajeDepositoActual_()).trim().toUpperCase();id=String(id||'').trim();
 if(!id)return null;
 const db=t24IELocalBase_(dep);
 if(db.eliminados[id])return null;
 const candidatos=[db.viajes[id],LOG_VIAJE_DETALLE_CACHE_[dep+'|'+id]?.viaje,...(LOG_VIAJES_LISTA_LOCAL_[dep]||logViajesLeerLocal_(dep)||[])];
 const coincide=x=>x&&String(x.viajeId||'').trim()===id;
 const completo=x=>coincide(x)&&((Array.isArray(x.rows)&&x.rows.length>0)||(Array.isArray(x.plan)&&x.plan.length>0));
 // Con cambios propios sin confirmar manda la copia local. Si no, la de revisión más alta (la del servidor si otro
 // dispositivo la cambió), así una nueva precarga o faltante parte de la versión vigente.
 const revDe=x=>Number(x?.revisionViaje||x?.revision||(Array.isArray(x?.cabecera)?x.cabecera[10]:0))||0;
 const pendienteLocal=(db.eventos||[]).some(e=>String(e?.viajeId||'')===id&&['SOLO_LOCAL','CONFLICTO'].includes(String(e?.estado||'')));
 let v=pendienteLocal&&completo(db.viajes[id])?db.viajes[id]:candidatos.filter(completo).reduce((a,b)=>!a||revDe(b)>revDe(a)?b:a,null);
 if(!v){const foto=logViajesLeerFoto7Dias_(dep)||[];v=foto.find(completo)||candidatos.find(coincide)||foto.find(coincide);}
 return v&&!t24IELocalOculto_(db,v)?JSON.parse(JSON.stringify(v)):null;
}

function t24IELocalLista_(dep,confirmados){
 dep=String(dep||logViajeDepositoActual_()).trim().toUpperCase();
 const db=t24IELocalBase_(dep),map=new Map();
 (Array.isArray(confirmados)?confirmados:[]).forEach(v=>{
 if(v&&v.viajeId&&!t24IELocalOculto_(db,v)&&String(v.estado||'ABIERTO').toUpperCase()==='ABIERTO')map.set(String(v.viajeId),v);
 });
 // Una copia local solo se muestra como abierta si tiene cambios propios sin confirmar, o si es más nueva que la última foto
 // del servidor. Si el JSON ya la confirmó y la foto del servidor no la trae abierta (la cerró otro dispositivo), no se muestra:
 // antes estas copias quedaban para siempre y cada dispositivo veía una cantidad distinta de viajes abiertos.
 let foto=null;try{foto=JSON.parse(localStorage.getItem(logViajesCacheKey_(dep))||'null');}catch(e){}
 const fotoTs=foto&&foto.fotoCompleta===true?Number(foto.ts)||0:0;
 const pendientes=new Set(),ultimo={};
 (db.eventos||[]).forEach(e=>{
 if(!e||!e.viajeId)return;
 const id=String(e.viajeId),est=String(e.estado||'');
 if(est==='SOLO_LOCAL'||est==='CONFLICTO')pendientes.add(id);
 const t=Date.parse(e.fecha||'')||0;if(t>(ultimo[id]||0))ultimo[id]=t;
 });
 Object.keys(db.viajes).forEach(k=>{
 const v=db.viajes[k];
 if(t24IELocalOculto_(db,v)||String(v.estado||'ABIERTO').toUpperCase()!=='ABIERTO'){map.delete(k);return;}
 if(pendientes.has(k)){map.set(k,v);return;}
 if(map.has(k))return; // confirmada: vale la versión del servidor
 if(fotoTs&&fotoTs>(ultimo[k]||0)+60000)return; // la foto del servidor es posterior y ya no la trae abierta
 map.set(k,v);
 });
 Object.keys(db.eliminados).forEach(k=>map.delete(k));
 return Array.from(map.values());
}

function t24IELocalGuardar_(dep,accion,viaje,referencia){
 dep=String(dep||logViajeDepositoActual_()).trim().toUpperCase();accion=String(accion||'EDICION').toUpperCase();
 const copia=viaje?JSON.parse(JSON.stringify(viaje)):null,dt=t24IELocalDt_(copia||referencia),id=String(copia?.viajeId||referencia?.viajeId||'').trim();
 if(!id){if(accion==='ANULAR')movT24AvisoIE_('No se puede anular una DT sin VIAJE_ID exacto.');return false;}
 const db=t24IELocalBase_(dep),ahora=Date.now(),operacionId='IE_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10);
 // 28/12/2026: si la pantalla se abrió antes de que el JSON confirmara el guardado anterior de ESTE equipo, la copia
 // traía la revisión vieja y se rechazaba como "cambió en otro dispositivo". Solo se actualiza si la copia parte
 // exactamente de ese guardado propio; si otro equipo la cambió después, se sigue rechazando.
 if(copia){
 const propia=db.propias?.[id];
 if(propia&&copia.opLocal&&copia.opLocal===propia.op&&(Number(copia.revisionViaje||copia.revision)||0)<propia.rev){copia.revisionViaje=propia.rev;copia.revision=propia.rev;}
 copia.opLocal=operacionId;
 }
 if(accion!=='ANULAR'&&(db.eventos||[]).some(e=>String(e.viajeId||'')===id&&e.estado==='CONFLICTO')){
 t24IEConflictoOfrecerDescarte_(dep,id);return false;
 }
 if(accion==='ANULAR'){
 delete db.viajes[id];
 db.eliminados[id]={fecha:ahora,dt:dt||''};
 if(dt)db.eliminadosDt[dt]={fecha:ahora,viajeId:id};
 }else if(copia){
 db.viajes[id]=copia;delete db.eliminados[id];
 if(dt&&db.eliminadosDt[dt]&&String(db.eliminadosDt[dt].viajeId||'').trim()===id)delete db.eliminadosDt[dt];
 }
 const stock=referencia&&referencia.stock&&['INGRESO','EGRESO','DESPACHO'].includes(accion)?JSON.parse(JSON.stringify(referencia.stock)):null;
db.eventos.push({operacionId,viajeId:id,accion,fecha:new Date().toISOString(),viaje:copia,referencia:referencia||null,estado:'SOLO_LOCAL',stock,stockEstado:stock?'ESPERANDO_LAYOUT_LOCAL':''});
 try{
 const json=JSON.stringify(db),key='T24_IE_OPERATIVO_V1_'+dep;
 localStorage.setItem(key,json);
 if(localStorage.getItem(key)!==json)throw Error('No se confirmó el almacenamiento.');
 window.T24_IE_EDITOR_ABRIR_SOLICITUD_=(Number(window.T24_IE_EDITOR_ABRIR_SOLICITUD_)||0)+1;
 }catch(e){movT24AvisoIE_('No se pudo guardar localmente: '+String(e.message||e));return false;}
 if(accion==='ANULAR'){
 delete LOG_VIAJE_DETALLE_CACHE_[dep+'|'+id];
 }else if(copia)LOG_VIAJE_DETALLE_CACHE_[dep+'|'+id]={viaje:copia,fecha:ahora};
 if(dep===logViajeDepositoActual_()){
 logViajesRenderAbiertos_(logViajesLeerLocal_(dep)||[],'LOCAL');
 if(document.getElementById('estadoHistoricoMovimientos')?.dataset.t24LocalVisible==='1')buscarHistoricoIngresosEgresos();
 if(typeof t24DTPrepararIndice_==='function')t24DTPrepararIndice_(true);
 }
 // Ediciones, controles y cierres (sin stock) se suben enseguida; los movimientos con stock se suben
 // cuando terminan de reflejarse en el Layout local (ver ejecutarEnvioMulticlave y el despacho).
 if(!stock&&typeof t24GlobalForzar_==='function')setTimeout(t24GlobalForzar_,300);
 if(typeof aeTrasGuardar_==='function')setTimeout(function(){aeTrasGuardar_(dep,accion,copia,id);},0);
 return stock?operacionId:true;
}

function t24IELocalNuevoId_(dep){return 'VJ_LOCAL_'+String(dep).replace(/\W/g,'')+'_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,11);}

function t24IEPrepararEgresoExacto_(dep,items){
 const fallo=motivo=>({tipo:'EGRESO',cambios:[],incidencia:String(motivo||'')});
 if(typeof dbLayout==='undefined'||!dbLayout)return fallo('Layout local no disponible');
 const fecha=v=>{const s=String(v||'').trim();let m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);if(m)return(m[3].length===2?'20'+m[3]:m[3])+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);return m?m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0'):'';};
 const usados=new Set(),cambios=[];
 for(const r of items){
 const codigo=String(r.codigo||'').trim(),vto=fecha(r.vencimiento),n=String(r.nave||'').trim(),p=String(r.pasillo||'').trim(),u=String(r.posicion||'').trim(),bpp=Number(r.bpp)||0;
 if(!codigo||!vto||!n||n==='-'||!p||p==='-'||!u||u==='-')return fallo('Código, vencimiento o ubicación incompletos: '+codigo);
 if(bpp<=0)return fallo('Sin bultos por pallet confirmado: '+codigo);
 const total=(Number(r.pallets)||0)*bpp+(Number(r.bultos)||0),lista=dbLayout[n]?.[p]?.[u];
 if(!Number.isSafeInteger(total)||total<=0||!Array.isArray(lista))return fallo('Cantidad o posición no verificable: '+codigo);
 const candidatas=lista.filter(z=>String(z.codigo||'').trim()===codigo&&fecha(z.vencimiento)===vto&&(!r.lote||String(z.lote||'').trim().toUpperCase()===String(r.lote).trim().toUpperCase()));
 if(candidatas.length!==1)return fallo('Línea de layout no inequívoca: '+codigo+' / '+vto);
 const z=candidatas[0],id=String(z.idLineaLayout||'').trim(),fila=Number(z.filaFrescura||z.fila_json)||0,clave=[n,p,u,id||fila].join('|');
 if((!id&&!fila)||usados.has(clave))return fallo('Identidad de línea ausente o duplicada: '+codigo);
 usados.add(clave);
 const original=Number(z.totalBultos)||((Number(z.cantPallets)||0)*(Number(z.cantPorPallet)||bpp)+(Number(z.bultos)||0));
 if(!Number.isSafeInteger(original)||original<total)return fallo('Stock insuficiente o distinto: '+codigo);
 cambios.push({nave:n,pasillo:p,posicion:u,idLineaLayout:id,fila,codigo,vencimiento:r.vencimiento,lote:r.lote||'',bpp:Number(z.cantPorPallet)||bpp,totalOriginal:original,totalFinal:original-total});
 }
 return{tipo:'EGRESO',cambios};
}

function t24IEFechaEn4Dias_(fecha){
 const raw=String(fecha||'').trim(),iso=raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
 const f=iso?String(iso[3]).padStart(2,'0')+'/'+String(iso[2]).padStart(2,'0')+'/'+String(iso[1]).slice(-2):(typeof t24HistFechaNorm_==='function'?t24HistFechaNorm_(raw):raw);
 const m=f.match(/^(\d{2})\/(\d{2})\/(\d{2})$/);if(!m)return false;
 const y=2000+Number(m[3]),d=new Date(y,Number(m[2])-1,Number(m[1]));
 if(d.getFullYear()!==y||d.getMonth()!==Number(m[2])-1||d.getDate()!==Number(m[1]))return false;
 const h=new Date();h.setHours(0,0,0,0);
 return d<=h&&d>=new Date(h.getFullYear(),h.getMonth(),h.getDate()-3);
}

function t24ViajesLocalOps_(dep){try{const o=JSON.parse(localStorage.getItem('T24_VIAJES_OP_LOCAL_V1_'+String(dep||'').toUpperCase())||'{}');return o&&typeof o==='object'&&!Array.isArray(o)?o:{};}catch(e){return {};}}

function t24ViajesLocalVista_(dep,base,revisionJSON){
 // Ingresos/Egresos opera en local: los recibos JSON heredados no son avisos operativos del formulario.
 const panel=document.getElementById('t24ViajesOperacionesLocales');
 if(panel)panel.remove();
 return (Array.isArray(base)?base:[]).map(v=>Object.assign({},v));
}

function t24ViajesLocalRedibujar_(dep){if(String(dep||'').toUpperCase()!==logViajeDepositoActual_())return;let f=null;try{f=JSON.parse(localStorage.getItem(logViajesCacheKey_(dep))||'null');}catch(e){}const base=Array.isArray(f&&f.viajes)?f.viajes:LOG_VIAJES_LISTA_LOCAL_[dep]||[];logViajesRenderAbiertos_(base,'LOCAL');}

function t24ViajesLocalPendientesGlobal_(dep){
 const ops=t24ViajesLocalOps_(dep);
 return Object.keys(ops).filter(k=>['PENDIENTE','INCIERTA','CONFLICTO'].includes(String((ops[k]||{}).estado||'').toUpperCase())).sort((a,b)=>Number(ops[a].creado||0)-Number(ops[b].creado||0)).slice(0,30).map(k=>({operacionId:String(ops[k].operacionId||k),viajeId:String(ops[k].viajeId||''),accion:String(ops[k].accionServidor||ops[k].accion||''),revisionAnterior:ops[k].revisionAnterior}));
}

function t24ViajesLocalRecibirGlobal_(dep,respuestas){
 dep=String(dep||'').trim().toUpperCase();if(!Array.isArray(respuestas)||!respuestas.length)return;
 const ops=t24ViajesLocalOps_(dep);let cambio=false;
 respuestas.forEach(r=>{
 if(!r||!r.operacionId)return;
 const k=Object.keys(ops).find(id=>String((ops[id]||{}).operacionId||id)===String(r.operacionId));if(!k)return;
 const op=ops[k],id=String(op.viajeId||''),estado=String(r.estado||'').toUpperCase();
 if(id&&r.viajeId&&String(r.viajeId)!==id){op.estado='CONFLICTO';op.detalle='Recibo pertenece a otro viaje';cambio=true;return;}
 if(estado==='CONFIRMADA'&&String(r.estadoJSON||'').toUpperCase()==='OK'){
 if(op.accionServidor&&r.accion&&String(op.accionServidor).toUpperCase()!==String(r.accion).toUpperCase()){
 op.estado='CONFLICTO';op.detalle='Recibo de otra acción';cambio=true;return;
 }
 op.estado='CONFIRMADA';op.viajeId=String(op.viajeId||r.viajeId||'');op.revisionJSON=Number(r.revisionJSON)||0;op.revisionViajeConfirmada=Number(r.revisionViaje)||0;op.actualizado=Date.now();cambio=true;
 if(op.accion==='CIERRE'&&window.T24_CIERRE_INCIERTO_)delete window.T24_CIERRE_INCIERTO_[dep+'|'+id];
 if(['EDICION','CONTROL','CONTROL_CIERRE'].includes(String(op.accionServidor||''))){
 if(window.T24_VIAJE_EDITOR_INCIERTO_)delete window.T24_VIAJE_EDITOR_INCIERTO_[dep+'|'+id];
 if(typeof t24ViajeRescateBorrar_==='function')t24ViajeRescateBorrar_(dep,id);
 }
 if(op.accion==='CORRECCION_DATOS'){
 const boton=document.getElementById('t24VeGuardarDatos');
 if(boton&&T24_VIAJE_EDITOR_&&String(T24_VIAJE_EDITOR_.viajeId||'')===id)delete boton.dataset.incierto;
 }
 if(['INGRESO','EGRESO'].includes(String(op.accion||''))){
 if(String(window.MOV_INGRESO_RESULTADO_INCIERTO_||'')===String(r.operacionId))window.MOV_INGRESO_RESULTADO_INCIERTO_='';
 try{if(typeof movRespaldoLeer_==='function'&&String(movRespaldoLeer_()?.cabecera?.idEnvio||'')===String(r.operacionId)&&typeof movRespaldoEliminar_==='function')movRespaldoEliminar_();}catch(e){}
 }
 if(String(op.accion||'').toUpperCase()==='DESPACHO')try{const cab=op.solicitud&&op.solicitud.cabecera||{},dt=String(op.dt||cab.dt||'').trim(),pat=String(cab.patente||'').trim().toUpperCase(),clave='T24_PRE_DESPACHO_PENDIENTE_'+dep+'_'+dt+'_'+pat,raw=dt&&pat?localStorage.getItem(clave):null,p=raw?JSON.parse(raw):null;if(p&&String(p.operacionId||'')===String(r.operacionId)&&String(p.snapshot?.deposito||'').toUpperCase()===dep&&String(p.snapshot?.cabecera?.dt||'').trim()===dt&&String(p.snapshot?.cabecera?.patente||'').trim().toUpperCase()===pat)localStorage.removeItem(clave);}catch(e){console.warn('T24 rescate despacho confirmado:',e);}
 }else if(estado==='CONFLICTO'){
 op.estado='CONFLICTO';op.detalle=String(r.message||'No coincide la identidad');op.actualizado=Date.now();cambio=true;
 }
 });
 if(cambio){try{localStorage.setItem('T24_VIAJES_OP_LOCAL_V1_'+dep,JSON.stringify(ops));}catch(e){console.warn('No se pudo guardar la conciliación de viajes:',e);return;}t24ViajesLocalRedibujar_(dep);}
}

