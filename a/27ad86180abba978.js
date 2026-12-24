
// viajes-pendientes-sap — menú "📋 Viajes pendientes" (debajo de Despachos en el menú lateral). Es un menú aparte:
// vive SOLO en su sección (sec-viajes-pendientes, sin permiso de Despachos: así la ven ADMIN, ANDRES y MARCELO aunque
// no tengan Despachos); no se muestra nada dentro de Despachos. Lo VEN TODOS; cargar el archivo solo ADMIN, ANDRES y MARCELO.
// También oculta el menú viejo "🔄 Revisiones".
// Vista: solo las DT del día (fecha de entrega del archivo = carga/descarga de hoy). Las de otras fechas siguen
// cambiando de estado pero quedan ocultas: se cuentan en los números y aparecen solo si se buscan por DT / OL.
// Carga del archivo de SAP: solo ADMIN, ANDRES y MARCELO (también lo controla el servidor). Eliminar directo y aprobar
// anulaciones: solo ADMIN. Sin consultas periódicas propias: la sincronización global trae la revisión de la lista
// (vpsRev) y solo cuando cambia se pide la lista; cuando cambian los viajes (viajesRevision) se recalcula local.
// La lista viene del servidor (se guarda local con su revisión); el estado de cada DT se calcula acá con los viajes locales:
//   PENDIENTE (sin viaje) · ATRASADA (pendiente con entrega vencida hace más de VPS_DIAS_ALERTA_ días) ·
//   PRECARGA (amarillo: precarga sin controlar) · PARA CERRAR (verde: controlado y abierto) · CERRADO (gris oscuro, va abajo) ·
//   ANULADA (tachada, con motivo; con "Ver anuladas").
// Servidor: viajes-pendientes-sap-servidor.
var VPS_DIAS_ALERTA_=2;
var VPS_={datos:null,dep:'',timerLocal:0,verAnuladas:false,abierto:{},revGlobal:{},viajesRev:{},trayendo:false,ultimoTraer:0,ultimoRenderFondo:0,renderPend:0,revPedida:{}};
var VPS_CARGADORES_=['ADMIN','ANDRES','MARCELO'];
var VPS_ORDEN_={ATRASADA:0,PENDIENTE:1,PRECARGA:2,PARA_CERRAR:3,CERRADO:4,ANULADA:5};
var VPS_ESTILO_={ATRASADA:{c:'#f8d7da',b:'bg-danger',t:'Atrasada'},PENDIENTE:{c:'#ffffff',b:'bg-secondary',t:'Pendiente'},PRECARGA:{c:'#fff3cd',b:'bg-warning text-dark',t:'Precarga'},PARA_CERRAR:{c:'#d1e7dd',b:'bg-success',t:'Para cerrar'},CERRADO:{c:'#ced4da',b:'bg-dark',t:'Cerrado'},ANULADA:{c:'#f1f3f5',b:'bg-light text-dark border',t:'Anulada'}};

function vpsCtx_(){return typeof t24ContextoSesionDispositivo_==='function'?t24ContextoSesionDispositivo_():null;}
function vpsAdmin_(){return String(typeof usuarioActivo!=='undefined'&&usuarioActivo&&usuarioActivo.clave||'').toUpperCase()==='ADMIN';}
function vpsPuedeCargar_(){return VPS_CARGADORES_.indexOf(String(typeof usuarioActivo!=='undefined'&&usuarioActivo&&usuarioActivo.clave||'').toUpperCase())>=0;}
function vpsDepAct_(){return String(typeof obtenerDepositoActivo==='function'?obtenerDepositoActivo():'CAMPANA').trim().toUpperCase();}
function vpsUsuario_(){return String(typeof usuarioActivo!=='undefined'&&usuarioActivo&&(usuarioActivo.usuario||usuarioActivo.nombre||usuarioActivo.clave)||'');}
function vpsEsc_(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c];});}
function vpsDt_(v){var d=String(v==null?'':v).replace(/\.0+$/,'').replace(/\D/g,'').replace(/^0+/,'');return d.length>=5?d:'';}
function vpsN_(n){return Number(n||0).toLocaleString('es-AR',{maximumFractionDigits:2});}
function vpsDdmm_(iso){var m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]:'-';}
function vpsAviso_(t,tipo){var e=document.getElementById('vpsEstado');if(!e)return;e.className='small mt-2'+(t?' alert alert-'+(tipo||'light')+' border py-2 mb-0':'');e.textContent=t||'';}
function vpsRun_(fn,req){return new Promise(function(ok,mal){if(typeof google==='undefined'||!google.script||!google.script.run){mal(new Error('Sin conexión.'));return;}google.script.run.withSuccessHandler(ok).withFailureHandler(function(x){mal(new Error(String(x&&x.message||x)));})[fn](req);});}
function vpsCacheKey_(dep){return 'VPS_LISTA_'+dep;}
function vpsCacheLeer_(dep){try{return JSON.parse(localStorage.getItem(vpsCacheKey_(dep))||'null');}catch(e){return null;}}
function vpsCacheGuardar_(dep,d){try{localStorage.setItem(vpsCacheKey_(dep),JSON.stringify(d));}catch(e){}}

/* ------------------------------------------------------------- estado local por DT */
function vpsIndiceLocal_(dep){
 var idx={},ocultos=null,db=null;
 try{db=typeof t24IELocalBase_==='function'?t24IELocalBase_(dep):null;}catch(e){db=null;}
 var oculto=function(v){try{return db&&typeof t24IELocalOculto_==='function'&&t24IELocalOculto_(db,v);}catch(e){return false;}};
 var poner=function(dt,estado,control,origen,id,fecha){
  dt=vpsDt_(dt);if(!dt)return;estado=String(estado||'').toUpperCase();
  var e=estado==='CERRADO'?'CERRADO':(estado==='ABIERTO'?((String(origen||'').toUpperCase()==='PRE_DESPACHO'&&String(control||'').toUpperCase()!=='CONTROLADO')?'PRECARGA':'PARA_CERRAR'):'');
  if(!e)return;var p=idx[dt];
  if(!p||VPS_ORDEN_[e]>VPS_ORDEN_[p.estado])idx[dt]={estado:e,viajeId:id,fecha:vpsFechaMs_(fecha)};
 };
 try{(typeof logViajesLeerFoto7Dias_==='function'&&logViajesLeerFoto7Dias_(dep)||[]).forEach(function(v){var c=v&&v.cabecera||[];if(v&&!oculto({viajeId:v.viajeId||c[0],dt:c[4]}))poner(c[4]||v.dt,c[2]||v.estado,c[13],c[14],v.viajeId||c[0],c[9]||v.ultimaActualizacion);});}catch(e){}
 try{((typeof LOG_VIAJES_LISTA_LOCAL_!=='undefined'&&LOG_VIAJES_LISTA_LOCAL_[dep])||(typeof logViajesLeerLocal_==='function'&&logViajesLeerLocal_(dep))||[]).forEach(function(v){if(v&&!oculto(v))poner(v.dt,v.estado,v.estadoControl,v.origenViaje,v.viajeId,v.ultimaActualizacion);});}catch(e){}
 try{if(db&&db.viajes)Object.values(db.viajes).forEach(function(v){if(v&&!oculto(v))poner(v.dt,v.estado,v.estadoControl||v.control,v.origenViaje||v.origen,v.viajeId,v.ultimaActualizacion);});}catch(e){}
 try{if(db&&db.eliminados)Object.keys(db.eliminados).forEach(function(id){Object.keys(idx).forEach(function(k){if(idx[k].viajeId===id)delete idx[k];});});}catch(e){}
 return idx;
}
function vpsFechaMs_(v){if(!v)return 0;var s=String(v).trim(),m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);if(m){var y=Number(m[3]);if(y<100)y+=2000;return new Date(y,Number(m[2])-1,Number(m[1])).getTime();}var t=Date.parse(s);return isFinite(t)?t:0;}
function vpsDiasDesde_(iso){var m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})/);if(!m)return 0;var f=new Date(Number(m[1]),Number(m[2])-1,Number(m[3])),h=new Date();h.setHours(0,0,0,0);return Math.round((h-f)/86400000);}
function vpsEstado_(item,idx){
 var l=idx[item.k],e=l?l.estado:'';item._cierre=l&&l.estado==='CERRADO'?l.fecha:0;
 var s=item.srv;if(s){var es=s.estado==='CERRADO'?'CERRADO':(s.estado==='ABIERTO'?((s.origen==='PRE_DESPACHO'&&s.control!=='CONTROLADO')?'PRECARGA':'PARA_CERRAR'):'');if(es&&(!e||VPS_ORDEN_[es]>VPS_ORDEN_[e])){e=es;if(es==='CERRADO')item._cierre=vpsFechaMs_(s.actualizado);}}
 if(!e)e=vpsDiasDesde_(item.fechaEntrega)>VPS_DIAS_ALERTA_?'ATRASADA':'PENDIENTE';
 return e;
}

/* ------------------------------------------------------------- panel */
function vpsInstalar_(n){
 var sec=vpsSeccionAsegurar_(),cuerpo=document.getElementById('vpsVistaCuerpo');
 if(!sec||!cuerpo){if((n||0)<200)setTimeout(function(){vpsInstalar_((n||0)+1);},700);return;}
 if(document.getElementById('vpsPanel'))return;
 var p=document.createElement('div');p.id='vpsPanel';
 p.innerHTML='<div class="mb-2"><span id="vpsBadges"></span></div>'+
  '<div class="d-flex flex-wrap gap-2 align-items-center mb-2"><button type="button" class="btn btn-outline-primary btn-sm" onclick="vpsTraer_(true)">🔄 Actualizar</button>'+
  '<input id="vpsBuscar" class="form-control form-control-sm" style="max-width:170px" placeholder="Buscar DT / OL" oninput="vpsRender_()">'+
  '<div class="form-check form-switch small mb-0"><input class="form-check-input" type="checkbox" id="vpsVerAnuladas" onchange="VPS_.verAnuladas=this.checked;vpsRender_()"><label class="form-check-label" for="vpsVerAnuladas">Ver anuladas <span id="vpsCantAnuladas"></span></label></div></div>'+
  '<div id="vpsHoyTxt" class="fw-bold small mb-1"></div>'+
  '<div class="small text-muted mb-2">Se ven las DT de los últimos 3 días hábiles: hoy arriba, después el día hábil anterior y abajo el de hace 2. De días anteriores solo quedan las que faltan cargar. Amarillo precarga · verde controlado y abierto · gris oscuro cerrada · rojo atrasada más de '+VPS_DIAS_ALERTA_+' días.</div>'+
  '<div id="vpsSolicitudes"></div><div id="vpsLista"></div><div id="vpsEstado" class="small mt-2"></div>'+
  '<div id="vpsAdmin" class="mt-3"></div>';
 cuerpo.appendChild(p);
 vpsRenderDesdeCache_();
 vpsEngancharGlobal_();
 vpsMenuInstalar_(0);
}
// DT del día: fecha de entrega (carga/descarga según el archivo de SAP) igual a hoy.
function vpsEsHoy_(x){return !!x.fechaEntrega&&vpsDiasDesde_(x.fechaEntrega)===0;}
// 24/11/2026 · Ventana de 3 días hábiles: 0 = hoy, 1 = día hábil anterior, 2 = el anterior a ese; -1 = fuera.
function vpsDiasHabiles_(){var out=[],d=new Date();d.setHours(0,0,0,0);var iso=function(x){return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};out.push(iso(d));while(out.length<3){d.setDate(d.getDate()-1);var w=d.getDay();if(w!==0&&w!==6)out.push(iso(d));}return out;}
function vpsGrupoDia_(x){return x&&x.fechaEntrega?vpsDiasHabiles_().indexOf(String(x.fechaEntrega).slice(0,10)):-1;}
// Hoy se ve todo (cargadas en verde, cerradas en gris); de días anteriores solo lo que falta cargar.
function vpsVisibleVentana_(x){var g=vpsGrupoDia_(x);if(g<0)return false;if(g===0)return true;return x.estado!=='CERRADO'&&x.estado!=='PARA_CERRAR';}
// Solo se pide la lista si no hay copia local o si la global avisó una revisión distinta.
// Una misma revisión avisada por la global se pide una sola vez (si el servidor contesta otra cosa, no se insiste en cada vuelta).
function vpsNecesitaTraer_(dep){var c=vpsCacheLeer_(dep),g=VPS_.revGlobal[dep];if(g!==undefined&&VPS_.revPedida[dep]===g)return false;if(!c||c.deposito!==dep)return true;return g!==undefined&&Number(g)!==Number(c.revision);}
// Liviano a propósito: la global corre cada pocos segundos y, cuando un equipo está subiendo movimientos guardados,
// la revisión de viajes cambia en casi cada vuelta. Por eso:
//  - la lista se pide al servidor solo si cambió su revisión, como mucho una vez por minuto;
//  - el recálculo de colores (lee los viajes guardados en el equipo) se hace solo con la pantalla visible y la vista
//    abierta; con la vista cerrada solo se actualiza el número del menú, como mucho cada 2 minutos.
function vpsPanelVisible_(){var p=document.getElementById('vpsPanel');return !!(p&&p.offsetParent!==null&&!document.hidden);}
function vpsRenderLiviano_(){
 if(VPS_.renderPend)return;
 var abierto=vpsPanelVisible_(),ahora=Date.now();
 if(!abierto&&(document.hidden||ahora-VPS_.ultimoRenderFondo<120000))return;
 VPS_.renderPend=setTimeout(function(){VPS_.renderPend=0;if(!vpsPanelVisible_())VPS_.ultimoRenderFondo=Date.now();vpsRender_();},abierto?1500:4000);
}
function vpsGlobalAplicar_(res,deposito){
 if(typeof VPS_MENUS_OCULTOS_!=='undefined'&&VPS_MENUS_OCULTOS_['viajes-pendientes'])return;
 if(!res||res.status!=='OK'||!window.usuarioActivo)return;
 var dep=String(res.deposito||deposito||'').toUpperCase();if(!dep||dep!==vpsDepAct_())return;
 if(res.vpsRev!==undefined&&res.vpsRev!==null){VPS_.revGlobal[dep]=Number(res.vpsRev)||0;if(vpsNecesitaTraer_(dep)&&!VPS_.trayendo&&Date.now()-VPS_.ultimoTraer>60000)vpsTraer_(false);}
 var vr=Number(res.viajesRevision)||0;if(vr&&VPS_.viajesRev[dep]!==vr){VPS_.viajesRev[dep]=vr;vpsRenderLiviano_();}
}
function vpsEngancharGlobal_(n){
 var g=window.t24GlobalProcesarRespuesta_;
 if(typeof g!=='function'){if((n||0)<60)setTimeout(function(){vpsEngancharGlobal_((n||0)+1);},1000);return;}
 if(g.__vps)return;
 var w=function(res,deposito){var salida=g.apply(this,arguments);try{vpsGlobalAplicar_(res,deposito);}catch(e){console.warn('Viajes pendientes (global):',e);}return salida;};
 w.__vps=true;Object.keys(g).forEach(function(k){w[k]=g[k];});window.t24GlobalProcesarRespuesta_=w;
}
/* ------------------------------------------------------------- menú propio y vista */
// Menús ocultos a pedido (el módulo sigue en el código, solo no se muestra ni se puede abrir).
// 23/12/2026: 'viajes-pendientes' desactivado para todos, a pedido. Para volver a usarlo, sacarlo de esta lista.
var VPS_MENUS_OCULTOS_={'revisiones-inventario':'menuItemRevisionesInventario','viajes-pendientes':'menuItemViajesPendientes'};
function vpsMenuInstalar_(n){
 var ref=document.getElementById('menuItemDespachoIngreso');
 if(!ref||typeof window.cambiarSeccion!=='function'){if((n||0)<120)setTimeout(function(){vpsMenuInstalar_((n||0)+1);},500);return;}
 try{var st=document.createElement('style');st.textContent=Object.keys(VPS_MENUS_OCULTOS_).map(function(k){return '#'+VPS_MENUS_OCULTOS_[k];}).join(',')+'{display:none!important}';document.head.appendChild(st);}catch(e){}
 if(!document.getElementById('menuItemViajesPendientes')){
  var li=document.createElement('li');li.id='menuItemViajesPendientes';
  li.innerHTML='<button class="dropdown-item" type="button" onclick="if(typeof t24CerrarMenuMovil_===\'function\')t24CerrarMenuMovil_();vpsAbrirVista_()"> 📋 Viajes pendientes <span id="vpsMenuBadge"></span></button>';
  ref.parentNode.insertBefore(li,ref.nextSibling);
  // Lo ven todos (aunque no tengan Despachos). Cargar el archivo: solo ADMIN, ANDRES y MARCELO (dentro de la vista).
  li.className=String(ref.className||'').replace(/\bd-none\b/g,'').trim();
 }
 var orig=window.cambiarSeccion;
 if(!orig.__vps){
  var w=function(sec){if(VPS_MENUS_OCULTOS_[sec])return false;if(sec!=='viajes-pendientes')vpsSalirVista_();else vpsSeccionAsegurar_();var r=orig.apply(this,arguments);if(sec==='viajes-pendientes'&&r!==false)vpsEntrarVista_();return r;};
  w.__vps=true;Object.keys(orig).forEach(function(k){w[k]=orig[k];});window.cambiarSeccion=w;
 }
}
// Sección propia, al lado de la de Despachos (la navegación de la app la abre como cualquier otra).
function vpsSeccionAsegurar_(){
 var sec=document.getElementById('sec-viajes-pendientes');if(sec)return sec;
 var mod=document.getElementById('despachoIngresoModulo'),base=(mod&&mod.closest('.seccion'))||document.querySelector('.seccion');if(!base)return null;
 sec=document.createElement('div');sec.id='sec-viajes-pendientes';sec.className='seccion';
 sec.innerHTML='<div class="card shadow-sm border-0 mb-3"><div class="card-body"><h4 class="fw-bold mb-1">📋 Viajes pendientes</h4><div class="text-muted small mb-3">DT informadas por SAP y su estado en la app.</div><div id="vpsVistaCuerpo"></div></div></div>';
 base.parentNode.insertBefore(sec,base.nextSibling);return sec;
}
function vpsAbrirVista_(){vpsSeccionAsegurar_();window.cambiarSeccion('viajes-pendientes');}
function vpsEntrarVista_(){
 if(!document.getElementById('vpsPanel'))vpsInstalar_(0);
 document.documentElement.setAttribute('data-vps-vista','1');
 vpsAdminArmar_();vpsRenderDesdeCache_();
 var ca=document.querySelector('#vpsAdmin details');if(ca&&!ca.dataset.abierto){ca.open=true;ca.dataset.abierto='1';}
 if(vpsNecesitaTraer_(vpsDepAct_())&&!VPS_.trayendo)vpsTraer_(false);
 clearInterval(VPS_.timerLocal);VPS_.timerLocal=setInterval(function(){if(vpsPanelVisible_())vpsRender_();},30000);
}
function vpsSalirVista_(){
 if(!document.documentElement.hasAttribute('data-vps-vista'))return;
 document.documentElement.removeAttribute('data-vps-vista');
 clearInterval(VPS_.timerLocal);VPS_.timerLocal=0;
}
function vpsPuedeDespachar_(){try{return typeof usuarioPuede!=='function'||usuarioPuede('DESPACHO_INGRESO');}catch(e){return true;}}
function vpsRenderDesdeCache_(){var dep=vpsDepAct_(),c=vpsCacheLeer_(dep);if(c&&c.deposito===dep){VPS_.datos=c;VPS_.dep=dep;vpsRender_();}}

async function vpsTraer_(forzar){
 var ctx=vpsCtx_();if(!ctx||!ctx.sessionToken)return;
 var dep=vpsDepAct_(),c=vpsCacheLeer_(dep);
 VPS_.trayendo=true;VPS_.ultimoTraer=Date.now();if(VPS_.revGlobal[dep]!==undefined)VPS_.revPedida[dep]=VPS_.revGlobal[dep];
 try{
  var r=await vpsRun_('vpsListarApp',{ctx:ctx,deposito:dep,revision:c&&c.deposito===dep&&!forzar?c.revision:-1,forzar:forzar===true});
  if(!r||r.status!=='OK')throw new Error(r&&r.message||'');
  if(!r.sinCambios){r.recibido=Date.now();vpsCacheGuardar_(dep,r);VPS_.datos=r;}else if(c){VPS_.datos=c;}
  VPS_.dep=dep;vpsRender_();
  if(forzar)vpsAviso_('Lista actualizada.','light');
 }catch(e){if(forzar)vpsAviso_('No se pudo actualizar: '+e.message+(c?' Se muestra lo último guardado.':''),'warning');}
 finally{VPS_.trayendo=false;}
}

function vpsRender_(){
 var d=VPS_.datos,cont=document.getElementById('vpsLista'),bad=document.getElementById('vpsBadges');
 if(!d||!cont){if(bad)bad.innerHTML='';return;}
 var idx=vpsIndiceLocal_(d.deposito),q=String((document.getElementById('vpsBuscar')||{}).value||'').trim().toUpperCase();
 var lista=(d.items||[]).map(function(it){var c=Object.assign({},it);c.estado=vpsEstado_(c,idx);c.pallets=(it.lineas||[]).reduce(function(s,l){return s+Number(l[2]||0);},0);return c;});
 var anul=(d.anuladas||[]);var ca=document.getElementById('vpsCantAnuladas');if(ca)ca.textContent=anul.length?'('+anul.length+')':'';
 if(VPS_.verAnuladas)anul.forEach(function(a){var c=Object.assign({},a);c.estado='ANULADA';c.pallets=(a.lineas||[]).reduce(function(s,l){return s+Number(l[2]||0);},0);lista.push(c);});
 var cnt={ATRASADA:0,PENDIENTE:0,PRECARGA:0,PARA_CERRAR:0,CERRADO:0,ANULADA:0};lista.forEach(function(x){cnt[x.estado]++;});
 var mb=document.getElementById('vpsMenuBadge');if(mb)mb.innerHTML=cnt.ATRASADA?'<span class="badge bg-danger">'+cnt.ATRASADA+'</span>':((cnt.PENDIENTE+cnt.PRECARGA+cnt.PARA_CERRAR)?'<span class="badge bg-secondary">'+(cnt.PENDIENTE+cnt.PRECARGA+cnt.PARA_CERRAR)+'</span>':'');
 if(bad)bad.innerHTML=(cnt.ATRASADA?'<span class="badge bg-danger ms-1">'+cnt.ATRASADA+' atrasadas</span>':'')+'<span class="badge bg-secondary ms-1">'+(cnt.PENDIENTE+cnt.ATRASADA)+' pendientes</span>'+(cnt.PRECARGA?'<span class="badge bg-warning text-dark ms-1">'+cnt.PRECARGA+' precarga</span>':'')+(cnt.PARA_CERRAR?'<span class="badge bg-success ms-1">'+cnt.PARA_CERRAR+' para cerrar</span>':'')+((d.solicitudes||[]).length?'<span class="badge bg-info text-dark ms-1">'+d.solicitudes.length+' anulación(es) a aprobar</span>':'');
 vpsRenderSolicitudes_(d);
 // Solo lo del día. Las demás se cuentan (arriba y en el menú) pero quedan ocultas; con búsqueda aparecen.
 var deHoy=lista.filter(vpsVisibleVentana_),ocultas=lista.length-deHoy.length,sinViajeHoy=deHoy.filter(function(x){return x.estado==='PENDIENTE'||x.estado==='ATRASADA';}).length;
 var ht=document.getElementById('vpsHoyTxt');if(ht)ht.innerHTML='Últimos 3 días hábiles: '+deHoy.length+' DT'+(sinViajeHoy?' · <span class="text-danger">'+sinViajeHoy+' sin viaje</span>':'')+(ocultas?' <span class="text-muted fw-normal">· '+ocultas+' de otras fechas ocultas (se encuentran buscando por DT / OL)</span>':'');
 lista=q?lista.filter(function(x){return String(x.dt).indexOf(q)>=0||String(x.ol||'').toUpperCase().indexOf(q)>=0;}):deHoy;
 lista.sort(function(a,b){var ga=vpsGrupoDia_(a),gb=vpsGrupoDia_(b);ga=ga<0?9:ga;gb=gb<0?9:gb;return ga-gb||VPS_ORDEN_[a.estado]-VPS_ORDEN_[b.estado]||String(a.fechaEntrega).localeCompare(String(b.fechaEntrega))||String(a.dt).localeCompare(String(b.dt));});
 if(!lista.length){cont.innerHTML='<div class="small text-muted">'+((d.items||[]).length||anul.length?(q?'Ninguna DT coincide con la búsqueda.':'No hay DT pendientes en los últimos 3 días hábiles. Las de otras fechas se encuentran buscando por DT / OL.'):'No hay viajes pendientes cargados para '+vpsEsc_(d.deposito)+'.')+'</div>';return;}
 var h='<div class="table-responsive" style="max-height:55vh;overflow:auto;"><table class="table table-sm table-bordered small mb-0"><thead class="table-light" style="position:sticky;top:0;"><tr><th>Entrega</th><th>DT</th><th>Tipo</th><th>OL</th><th class="text-end">Pallets</th><th>Estado</th><th></th></tr></thead><tbody>';
 var grupoPrev=null,NOMD_=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
 lista.slice(0,600).forEach(function(x){
  if(!q){var gg=vpsGrupoDia_(x);if(gg!==grupoPrev){grupoPrev=gg;var fe=String(x.fechaEntrega||'').slice(0,10),mm=fe.match(/^(\d{4})-(\d{2})-(\d{2})/),fd=mm?new Date(Number(mm[1]),Number(mm[2])-1,Number(mm[3])):null;h+='<tr><td colspan="7" class="fw-bold small" style="background:#e9ecef">'+(gg===0?'📅 Hoy ':'📅 '+(fd?NOMD_[fd.getDay()]+' ':''))+vpsDdmm_(fe)+(gg>0?' <span class="fw-normal text-muted">· solo las que faltan cargar</span>':'')+'</td></tr>';}}
  var st=VPS_ESTILO_[x.estado],dias=vpsDiasDesde_(x.fechaEntrega),k=vpsEsc_(x.k);
  var an=x.estado==='ANULADA';
  h+='<tr style="background:'+st.c+';cursor:pointer'+(an?';color:#6c757d':'')+'" onclick="vpsAlternar_(\''+k+'\')"><td>'+vpsDdmm_(x.fechaEntrega)+'</td><td class="fw-bold"'+(an?' style="text-decoration:line-through"':'')+'>'+vpsEsc_(x.dt)+'</td><td>'+(x.tipo==='I'?'⬇️ Ingreso':x.tipo==='S'?'⬆️ Salida':'-')+(x.contraparte?'<div class="text-muted" style="font-size:.75em">'+vpsEsc_(x.contraparte)+'</div>':'')+'</td><td>'+vpsEsc_(x.ol)+(x.status?'<div class="text-muted" style="font-size:.75em">SAP: '+vpsEsc_(x.status)+'</div>':'')+'</td><td class="text-end">'+vpsN_(x.pallets)+'</td><td><span class="badge '+st.b+'">'+st.t+(x.estado==='ATRASADA'?' '+dias+' d':'')+'</span>'+(an?'<div style="font-size:.75em">'+vpsEsc_(x.motivo||'Sin motivo')+'<br><span class="text-muted">'+vpsEsc_(x.anulo||x.solicito||'')+(x.fechaAnulacion?' · '+vpsDdmm_(String(x.fechaAnulacion).slice(0,10)):'')+'</span></div>':'')+'</td><td class="text-nowrap" onclick="event.stopPropagation()">'+
   (x.estado==='CERRADO'||an||x.tipo==='I'||!vpsPuedeDespachar_()?'':'<button class="btn btn-link btn-sm p-0 me-2" onclick="vpsUsar_(\''+k+'\')">Usar en despacho</button>')+
   ((x.estado==='PENDIENTE'||x.estado==='ATRASADA')?(vpsAdmin_()?'<button class="btn btn-link btn-sm p-0 text-danger" onclick="vpsEliminar_(\''+k+'\')">Anular</button>':'<button class="btn btn-link btn-sm p-0 text-danger" onclick="vpsSolicitar_(\''+k+'\')">Solicitar anular</button>'):'')+'</td></tr>';
  if(VPS_.abierto[x.k])h+='<tr><td colspan="7" class="bg-white">'+((x.lineas||[]).length?'<table class="table table-sm mb-0 small"><tbody>'+x.lineas.map(function(l){return '<tr><td>'+vpsEsc_(l[0])+'</td><td>'+vpsEsc_(l[1])+'</td><td class="text-end">'+vpsN_(l[2])+'</td></tr>';}).join('')+'</tbody></table>':'<span class="text-muted">Sin mercadería informada.</span>')+'</td></tr>';
 });
 cont.innerHTML=h+'</tbody></table></div>'+(lista.length>600?'<div class="small text-muted">Se muestran 600 de '+lista.length+'.</div>':'');
}
function vpsAlternar_(k){VPS_.abierto[k]=!VPS_.abierto[k];vpsRender_();}
function vpsItem_(k){return (VPS_.datos&&VPS_.datos.items||[]).find(function(x){return x.k===k;});}
function vpsUsar_(k){
 var x=vpsItem_(k);if(!x)return;
 if(!vpsPuedeDespachar_()||window.cambiarSeccion('despacho-ingreso')===false)return;
 var dt=document.getElementById('diPlanDt'),ol=document.getElementById('diPlanOl');
 if(dt){dt.value=String(x.dt).replace(/\D/g,'');dt.dispatchEvent(new Event('input',{bubbles:true}));}
 if(ol&&!ol.value&&x.ol){ol.value=String(x.ol).toUpperCase();}
 if(dt)try{dt.scrollIntoView({behavior:'smooth',block:'center'});}catch(e){}
 vpsAviso_('DT '+x.dt+' cargada en el despacho.','success');
}
async function vpsSolicitar_(k){
 var x=vpsItem_(k);if(!x)return;
 var motivo=vpsPedirMotivo_('¿Por qué se anula la DT '+x.dt+'? (la aprueba el ADMIN)');if(motivo===null)return;
 try{
  var r=await vpsRun_('vpsSolicitarAnulacionApp',{ctx:vpsCtx_(),deposito:VPS_.datos.deposito,dt:x.dt,motivo:motivo,usuario:vpsUsuario_()});
  if(!r||r.status!=='OK')throw new Error(r&&r.message||'');
  VPS_.datos.items=VPS_.datos.items.filter(function(i){return i.k!==k;});vpsCacheGuardar_(VPS_.datos.deposito,Object.assign({},VPS_.datos,{revision:-1}));
  vpsAviso_(r.message,'success');vpsRender_();vpsTraer_(true);
 }catch(e){vpsAviso_('Error: '+e.message,'danger');}
}
// Motivo obligatorio (mínimo 3 letras). null = cancelado.
function vpsPedirMotivo_(texto){var m='';while(true){m=prompt(texto+' (el motivo es obligatorio)',m);if(m===null)return null;m=String(m).trim();if(m.length>=3)return m;}}
async function vpsEliminar_(k){
 var x=vpsItem_(k);if(!x)return;
 var motivo=vpsPedirMotivo_('Anular la DT '+x.dt+'. ¿Cuál es el motivo? (queda en el informe)');if(motivo===null)return;
 try{var r=await vpsRun_('vpsEliminarApp',{ctx:vpsCtx_(),deposito:VPS_.datos.deposito,dt:x.dt,motivo:motivo,usuario:vpsUsuario_()});if(!r||r.status!=='OK')throw new Error(r&&r.message||'');
  VPS_.datos.items=VPS_.datos.items.filter(function(i){return i.k!==k;});vpsAviso_(r.message,'success');vpsRender_();vpsTraer_(true);}catch(e){vpsAviso_('Error: '+e.message,'danger');}
}
function vpsRenderSolicitudes_(d){
 var c=document.getElementById('vpsSolicitudes');if(!c)return;
 if(!vpsAdmin_()||!(d.solicitudes||[]).length){c.innerHTML='';return;}
 c.innerHTML='<div class="border border-info rounded p-2 mb-2 small"><b>Anulaciones a aprobar</b>'+d.solicitudes.map(function(s){var k=vpsEsc_(s.dt);return '<div class="d-flex flex-wrap gap-2 align-items-center mt-1"><span class="fw-bold">'+vpsEsc_(s.dt)+'</span><span>'+vpsEsc_(s.ol)+' · entrega '+vpsDdmm_(s.fechaEntrega)+'</span><span class="text-muted">'+vpsEsc_(s.solicitud&&s.solicitud.usuario||'')+': '+vpsEsc_(s.solicitud&&s.solicitud.motivo||'')+'</span><button class="btn btn-sm btn-danger py-0" onclick="vpsResolver_(\''+k+'\',true)">Aprobar anulación</button><button class="btn btn-sm btn-outline-secondary py-0" onclick="vpsResolver_(\''+k+'\',false)">Rechazar</button></div>';}).join('')+'</div>';
}
async function vpsResolver_(dt,aprobar){
 try{var r=await vpsRun_('vpsResolverAnulacionApp',{ctx:vpsCtx_(),deposito:VPS_.datos.deposito,dt:dt,aprobar:aprobar,usuario:vpsUsuario_()});if(!r||r.status!=='OK')throw new Error(r&&r.message||'');vpsAviso_(r.message,'success');vpsTraer_(true);}catch(e){vpsAviso_('Error: '+e.message,'danger');}
}

/* ------------------------------------------------------------- carga (ADMIN) */
function vpsAdminArmar_(){
 var c=document.getElementById('vpsAdmin');if(!c||c.dataset.listo==='1'||!vpsPuedeCargar_())return;c.dataset.listo='1';
 var hoy=new Date(),ini=new Date(hoy.getTime()-30*86400000),iso=function(x){return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
 c.innerHTML='<details class="border rounded bg-light p-2 mt-2"><summary class="small fw-bold" style="cursor:pointer;">⬆️ Cargar viajes de SAP (archivo o pegado)</summary>'+
  '<div class="row g-2 mt-1 align-items-end"><div class="col-12 col-md-6"><input id="vpsArchivo" type="file" accept=".xls,.xlsx,.xlsm,.csv,.txt,.tsv" class="form-control form-control-sm"></div><div class="col-6 col-md-3"><button class="btn btn-primary btn-sm w-100" onclick="vpsCargarExcel_()">Cargar archivo</button></div><div class="col-6 col-md-3"><button class="btn btn-outline-primary btn-sm w-100" onclick="vpsCargarCarpeta_()">📂 Cargar lo de la carpeta</button></div></div>'+
  '<textarea id="vpsPegar" class="form-control form-control-sm mt-2" rows="4" placeholder="O pegá acá desde SAP con el encabezado (DT · Almacen O · Almacen D · Desc OL · Material · Descripción Material · Fecha de Entrega · Pallet ...)"></textarea>'+
  '<button class="btn btn-outline-primary btn-sm mt-1" onclick="vpsCargarPegado_()">Cargar lo pegado</button>'+
  '<div class="form-text">Depósito y tipo salen de Almacén O / D (F522 Campana · F708, F449, F755 Escobar 2): destino nuestro = ingreso, origen nuestro = salida. Fecha = fecha de entrega. Si una DT ya estaba, se actualiza. Los archivos no se guardan: lo dejado en la carpeta se manda a la papelera al cargarlo. Después de cargar se sincronizan los viajes.</div></details>'+
  '<details class="border rounded bg-light p-2 mt-2"><summary class="small fw-bold" style="cursor:pointer;">📊 Plan SAP vs movimientos SAP vs viajes de la app</summary>'+
  '<div class="row g-2 mt-1 align-items-end"><div class="col-6 col-md-3"><label class="form-label small">Entrega desde</label><input id="vpsAnDesde" type="date" class="form-control form-control-sm" value="'+iso(ini)+'"></div><div class="col-6 col-md-3"><label class="form-label small">Hasta</label><input id="vpsAnHasta" type="date" class="form-control form-control-sm" value="'+iso(hoy)+'"></div><div class="col-6 col-md-3"><button class="btn btn-dark btn-sm w-100" onclick="vpsAnalisis_()">Analizar</button></div></div>'+
  '<div class="form-text">Por DT y por código: pallets del archivo de SAP (plan) contra los movimientos de SAP (CARTA = DT) y contra los viajes registrados en la app. Solo DT con mercadería planificada que ya aparecen en SAP o en la app. Verde = coincide todo · amarillo = algún código no coincide pero el total da (±1 pallet) · rojo = diferencia. Lo cerrado y ya informado por SAP queda guardado en la base.</div><div id="vpsAnalisis" class="mt-2"></div></details>';
}
function vpsNorm_(v){return String(v==null?'':v).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim();}
function vpsFilasDesdeTabla_(tabla){
 var hi=-1;for(var i=0;i<Math.min(tabla.length,15);i++){var t=(tabla[i]||[]).map(vpsNorm_);if(t.some(function(x){return x==='DT'||/^N.?\s?DT$/.test(x);})&&t.some(function(x){return /MATERIAL|COD/.test(x);})){hi=i;break;}}
 var ix={dt:0,ol:1,cod:2,des:3,fec:4,pal:5,almO:-1,almD:-1,st:-1,dO:-1,cli:-1},ini=0;
 if(hi>=0){var h=tabla[hi].map(vpsNorm_),col=function(re,no){for(var j=0;j<h.length;j++)if(re.test(h[j])&&!(no&&no.test(h[j])))return j;return -1;};
  ix={dt:col(/^DT$|^N.?\s?DT$/),ol:col(/\bOL\b|TRANSPORT/),cod:col(/^MATERIAL$|^COD/),des:col(/DESCRIP.*MATERIAL/),fec:col(/ENTREGA/,/CANT/),pal:col(/^PALLET/),
   almO:col(/^ALMACEN O$|ALM.*ORIGEN/),almD:col(/^ALMACEN D$|ALM.*DESTINO/),st:col(/STATUS|ESTADO/),dO:col(/^DESCRIPCION O$/),cli:col(/CLIENTE/)};
  if(ix.des<0)ix.des=col(/DESCRIP/,/^DESCRIPCION O$/);
  if(ix.fec<0)ix.fec=col(/FECHA/,/CREACI/);
  ini=hi+1;if(ix.dt<0)throw new Error('No encontré la columna DT.');}
 var out=[];
 for(var r=ini;r<tabla.length;r++){var f=tabla[r]||[],g=function(k){return ix[k]>=0&&f[ix[k]]!=null?f[ix[k]]:'';};
  var fe=g('fec');if(fe instanceof Date)fe=fe.getFullYear()+'-'+String(fe.getMonth()+1).padStart(2,'0')+'-'+String(fe.getDate()).padStart(2,'0');
  else if(typeof fe==='number'&&fe>30000&&fe<80000&&typeof XLSX!=='undefined'){var p=XLSX.SSF.parse_date_code(fe);fe=p?p.y+'-'+String(p.m).padStart(2,'0')+'-'+String(p.d).padStart(2,'0'):'';}
  if(!vpsDt_(g('dt')))continue;
  out.push([String(g('dt')),String(g('ol')),String(g('cod')),String(g('des')),String(fe||''),g('pal'),String(g('almO')).trim(),String(g('almD')).trim(),String(g('st')),String(g('dO')),String(g('cli'))]);}
 return out;
}
async function vpsEnviarCarga_(filas,extra){
 if(!filas.length){vpsAviso_('No encontré filas con DT.','warning');return null;}
 vpsAviso_('Cargando '+filas.length+' filas...','info');
 var r=await vpsRun_('vpsCargarApp',Object.assign({ctx:vpsCtx_(),deposito:vpsDepAct_(),filas:filas,usuario:vpsUsuario_()},extra||{}));
 if(!r||r.status!=='OK')throw new Error(r&&r.message||'No se pudo cargar.');
 return r;
}
// Después de cargar: sincronización global (viajes locales al día) y lista nueva.
function vpsDespuesDeCargar_(){try{if(typeof t24GlobalForzar_==='function')t24GlobalForzar_();}catch(e){}vpsTraer_(true);setTimeout(vpsRender_,8000);}
// El archivo de SAP "VIAJES_AL_xx.XLS" es texto con tabulaciones (Latin-1); los .xlsx reales se leen con SheetJS.
function vpsTablaDesdeBytes_(u){
 var zip=u.length>3&&u[0]===0x50&&u[1]===0x4B,ole=u.length>3&&u[0]===0xD0&&u[1]===0xCF;
 if(zip||ole){
  if(typeof XLSX==='undefined')throw new Error('No se cargó el lector de Excel. Recargá la página.');
  var wb=XLSX.read(u,{type:'array',cellDates:true});return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,raw:true,defval:'',blankrows:false});
 }
 var txt;try{txt=new TextDecoder('utf-8',{fatal:true}).decode(u);}catch(e){txt=new TextDecoder('windows-1252').decode(u);}
 return txt.split(/\r?\n/).filter(function(l){return l.trim();}).map(function(l){return l.indexOf('\t')>=0?l.split('\t'):l.split(';');});
}
async function vpsCargarPegado_(){
 var t=String((document.getElementById('vpsPegar')||{}).value||'');if(!t.trim()){vpsAviso_('Pegá las filas primero.','warning');return;}
 var tabla=t.split(/\r?\n/).filter(function(l){return l.trim();}).map(function(l){return l.indexOf('\t')>=0?l.split('\t'):l.split(/;|\s{2,}/);});
 try{var r=await vpsEnviarCarga_(vpsFilasDesdeTabla_(tabla));if(r){vpsAviso_(r.message,'success');document.getElementById('vpsPegar').value='';vpsDespuesDeCargar_();}}catch(e){vpsAviso_('Error: '+e.message,'danger');}
}
function vpsCargarExcel_(){
 var inp=document.getElementById('vpsArchivo'),f=inp&&inp.files&&inp.files[0];if(!f){vpsAviso_('Elegí el archivo.','warning');return;}
 var rd=new FileReader();
 rd.onload=async function(ev){
  try{var r=await vpsEnviarCarga_(vpsFilasDesdeTabla_(vpsTablaDesdeBytes_(new Uint8Array(ev.target.result))),{nombre:f.name});inp.value='';if(r){vpsAviso_(r.message,'success');vpsDespuesDeCargar_();}}
  catch(e){vpsAviso_('No se pudo cargar '+f.name+': '+e.message,'danger');}
 };
 rd.readAsArrayBuffer(f);
}
async function vpsCargarCarpeta_(){
 try{
  vpsAviso_('Revisando la carpeta...','info');
  var l=await vpsRun_('vpsArchivosApp',{ctx:vpsCtx_()});if(!l||l.status!=='OK')throw new Error(l&&l.message||'');
  if(!l.archivos.length){vpsAviso_('No hay archivos en la carpeta de viajes pendientes.','light');return;}
  var msgs=[];
  for(var i=0;i<l.archivos.length;i++){
   var a=l.archivos[i];
   try{
    vpsAviso_('Cargando '+a.nombre+' ('+(i+1)+'/'+l.archivos.length+')...','info');
    var d=await vpsRun_('vpsDescargarArchivoApp',{ctx:vpsCtx_(),fileId:a.fileId});if(!d||d.status!=='OK')throw new Error(d&&d.message||'');
    var bin=atob(d.base64),u=new Uint8Array(bin.length);for(var j=0;j<bin.length;j++)u[j]=bin.charCodeAt(j);
    var r=await vpsEnviarCarga_(vpsFilasDesdeTabla_(vpsTablaDesdeBytes_(u)),{nombre:a.nombre,fileId:a.fileId,borrarArchivo:true});
    if(r)msgs.push('✅ '+a.nombre+': '+r.message+(r.borrado?' (archivo a la papelera)':''));
   }catch(e){msgs.push('❌ '+a.nombre+': '+e.message);}
  }
  vpsAviso_(msgs.join('  ·  '),msgs.some(function(m){return m.charAt(0)==='❌';})?'warning':'success');vpsDespuesDeCargar_();
 }catch(e){vpsAviso_('Error: '+e.message,'danger');}
}
// Rango de fechas de entrega de lo cargado (para avisar cuando el rango elegido no lo cubre).
function vpsRangoCargado_(){var f=(VPS_.datos&&VPS_.datos.items||[]).map(function(x){return x.fechaEntrega;}).filter(Boolean).sort();return f.length?{desde:f[0],hasta:f[f.length-1]}:null;}
async function vpsAnalisis_(){
 var c=document.getElementById('vpsAnalisis');if(!c)return;c.innerHTML='<span class="small text-muted">Analizando...</span>';
 try{
  var r=await vpsRun_('vpsAnalisisApp',{ctx:vpsCtx_(),deposito:vpsDepAct_(),desde:document.getElementById('vpsAnDesde').value,hasta:document.getElementById('vpsAnHasta').value});
  if(!r||r.status!=='OK')throw new Error(r&&r.message||'');
  var x=r.resumen,av=(r.avisos||[]).length?'<div class="small text-warning mb-1">'+r.avisos.map(vpsEsc_).join(' · ')+'</div>':'';
  var anH=(r.anuladas||[]).length?'<details class="mt-2"'+(r.filas.length?'':' open')+'><summary class="small fw-bold">🚫 Anuladas en el rango ('+r.anuladas.length+')</summary><div class="table-responsive"><table class="table table-sm table-bordered small mb-0 bg-white"><thead class="table-light"><tr><th>Entrega</th><th>DT</th><th>Tipo</th><th class="text-end">Plan</th><th>Motivo</th><th>Pidió</th><th>Anuló</th><th>Fecha</th></tr></thead><tbody>'+r.anuladas.map(function(a){return '<tr><td>'+vpsDdmm_(a.fechaEntrega)+'</td><td class="fw-bold">'+vpsEsc_(a.dt)+'</td><td>'+(a.tipo==='I'?'Ingreso':a.tipo==='S'?'Salida':'-')+'</td><td class="text-end">'+vpsN_((a.lineas||[]).reduce(function(s,l){return s+Number(l[2]||0);},0))+'</td><td>'+vpsEsc_(a.motivo||'Sin motivo')+'</td><td>'+vpsEsc_(a.directa?'-':a.solicito)+'</td><td>'+vpsEsc_(a.anulo)+'</td><td>'+vpsDdmm_(String(a.fechaAnulacion||'').slice(0,10))+'</td></tr>';}).join('')+'</tbody></table></div></details>':'';
  if(!r.filas.length){var rg=vpsRangoCargado_(),fuera=rg&&(rg.hasta<r.desde||rg.desde>r.hasta);
   c.innerHTML=av+'<span class="small text-muted">'+(!x.conPlan?'No hay DT cargadas con entrega entre el '+vpsDdmm_(r.desde)+' y el '+vpsDdmm_(r.hasta)+'.'+(rg?' Lo cargado va del '+vpsDdmm_(rg.desde)+' al '+vpsDdmm_(rg.hasta)+(fuera?': cambiá las fechas.':'.'):''):'Hay '+x.conPlan+' DT cargadas en ese rango, pero ninguna aparece todavía en los movimientos de SAP ni en los viajes de la app.')+'</span>'+anH;return;}
  var num=function(v){return v===null||v===undefined?'<span class="text-muted">—</span>':vpsN_(v);};
  var h=av+'<div class="small mb-1"><b>'+x.analizadas+'</b> DT analizadas · <b>'+x.exactas+'</b> coinciden en todo · <b>'+(x.leves||0)+'</b> leves · <b>'+(x.diferencias||0)+'</b> con diferencia · <b>'+(x.sinSap||0)+'</b> sin SAP · <b>'+(x.sinApp||0)+'</b> sin viaje en la app · <b>'+(x.anuladas||0)+'</b> anuladas · coincidencia promedio <b>'+x.promedio+'%</b></div><div class="table-responsive" style="max-height:45vh;overflow:auto;"><table class="table table-sm table-bordered small mb-0 bg-white"><thead class="table-light"><tr><th>Entrega</th><th>DT</th><th>Tipo</th><th class="text-end">Plan</th><th class="text-end">SAP</th><th class="text-end">App</th><th class="text-end">Coincide</th><th>Códigos con diferencia (plan / SAP / app)</th></tr></thead><tbody>';
  r.filas.forEach(function(f){var dif=(f.detalle||[]).filter(function(d){return !d.igual;});
   h+='<tr class="'+(f.severidad==='OK'?'table-success':f.severidad==='LEVE'?'table-warning':'table-danger')+'"><td>'+vpsDdmm_(f.fechaEntrega)+'</td><td class="fw-bold">'+vpsEsc_(f.dt)+(f.viajeId&&!f.cerrado?' <span class="badge bg-success">abierto</span>':'')+(f.enSap===false?' <span class="badge bg-secondary">sin SAP</span>':'')+(f.enApp===false?' <span class="badge bg-secondary">sin viaje</span>':'')+'</td><td>'+(f.tipo==='I'?'Ingreso':f.tipo==='S'?'Salida':'-')+'</td><td class="text-end">'+num(f.palletsPlan)+'</td><td class="text-end">'+num(f.palletsSap)+'</td><td class="text-end">'+(f.enApp&&!f.conPallets?'<span class="text-muted">sin pallets</span>':num(f.palletsApp))+'</td><td class="text-end">'+f.coincidencia+'%</td><td>'+dif.map(function(d){return vpsEsc_(d.codigo)+' '+(d.plan==null?'0':vpsN_(d.plan))+' / '+(f.enSap?(d.sap==null?'0':vpsN_(d.sap)):'—')+' / '+(f.enApp?(d.app==null?'0':(d.app==='SI'?'sí':vpsN_(d.app))):'—');}).join(' · ')+'</td></tr>';});
  c.innerHTML=h+'</tbody></table></div>'+anH;
 }catch(e){c.innerHTML='<span class="small text-danger">Error: '+vpsEsc_(e.message)+'</span>';}
}

if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){vpsInstalar_(0);});else vpsInstalar_(0);

