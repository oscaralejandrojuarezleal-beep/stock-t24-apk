
// retiros-manuales-funciones: módulo Retiros manuales + campanita de solicitudes nuevas.
// Local primero: la lista queda guardada en el dispositivo y solo se pide al servidor cuando la
// sincronización global avisa que cambió algo (res.retiros.rev) o al tocar Actualizar.
var RET_ESTADO_={dep:"",datos:null,filtro:"PENDIENTE",baja:"TODOS",mostrar:60,cargando:false,borradores:{},revGlobal:{},recientes:{},avisoInicial:{},hayCambios:false};

function retEsc_(v){return String(v===null||v===undefined?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");}

// 02/12/2026: el menú lo ven todos (cada uno su depósito). Gestionar sigue siendo según permisos del servidor.
function retirosPuedeVer_(){return !!window.usuarioActivo;}

function retirosUsuario_(){const u=window.usuarioActivo||{};return String(u.clave||u.usuario||u.nombre||"").trim().toUpperCase();}

function retirosDepActivo_(){const d=String(typeof obtenerDepositoActivo==="function"?obtenerDepositoActivo():"").trim().toUpperCase();return d==="CAMPANA"||d==="ESCOBAR 2"?d:"";}

function retirosLeerLS_(k){try{return JSON.parse(localStorage.getItem(k)||"null");}catch(e){return null;}}

function retirosGuardarLS_(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}

function retirosClaveLista_(dep){return"T24_RETIROS_LISTA_V1|"+dep;}

function retirosClaveVisto_(dep){return"T24_RETIROS_VISTO_V1|"+retirosUsuario_()+"|"+dep;}

function retirosVisto_(dep){return Number(retirosLeerLS_(retirosClaveVisto_(dep)))||0;}

function retirosEstado_(texto,tipo){const e=document.getElementById("retEstado");if(!e)return;e.className="alert alert-"+(tipo||"light")+" border small mt-3 mb-0";e.textContent=texto;}

function retirosOnline_(){return !(typeof estaOperativoOnline==="function"&&!estaOperativoOnline())&&typeof google!=="undefined"&&google.script&&google.script.run;}

function retirosCtx_(){return typeof t24ContextoSesionDispositivo_==="function"?t24ContextoSesionDispositivo_():null;}

// ---------------------------------------------------------------- abrir y cargar

function retirosAbrir_(){
 if(!retirosPuedeVer_()){retirosEstado_("Tu usuario no tiene acceso a Retiros manuales.","warning");return;}
 const sel=document.getElementById("retDeposito"),badge=document.getElementById("retDepositoBadge"),admin=typeof usuarioEsAdmin_==="function"&&usuarioEsAdmin_();
 let dep=retirosDepActivo_();
 if(!dep)dep=RET_ESTADO_.dep||"CAMPANA";
 if(sel){sel.classList.toggle("d-none",!admin);sel.value=dep;}
 if(badge){badge.classList.toggle("d-none",admin);badge.textContent=dep;}
 const cambio=RET_ESTADO_.dep!==dep;
 RET_ESTADO_.dep=dep;
 const cache=retirosLeerLS_(retirosClaveLista_(dep));
 if(cambio||!RET_ESTADO_.datos){RET_ESTADO_.datos=cache&&cache.datos?cache.datos:null;RET_ESTADO_.borradores={};}
 retirosRender_();
 /* 02/12/2026: se muestra lo guardado al instante y se piden solo las novedades (rápido). La lista completa se baja una sola vez. */
 if(cache&&cache.datos)retirosEstado_("Lista guardada en este dispositivo · buscando novedades…","light");
 retirosCargar_(false);
 retirosMarcarVisto_(dep);
}

function retirosCambiarDeposito_(dep){RET_ESTADO_.dep=dep;RET_ESTADO_.datos=null;RET_ESTADO_.borradores={};const cache=retirosLeerLS_(retirosClaveLista_(dep));RET_ESTADO_.datos=cache&&cache.datos?cache.datos:null;retirosRender_();retirosCargar_(false);}

function retirosCargar_(manual,completo){
 const dep=RET_ESTADO_.dep||retirosDepActivo_()||"CAMPANA";
 const cacheDep=retirosLeerLS_(retirosClaveLista_(dep));
 const desde=!completo&&cacheDep&&cacheDep.datos&&Number(cacheDep.sync)?Number(cacheDep.sync):0;
 if(RET_ESTADO_.cargando)return;
 if(!retirosOnline_()){retirosEstado_("Sin conexión: se muestra la última lista guardada en este dispositivo.","warning");return;}
 RET_ESTADO_.cargando=true;RET_ESTADO_.hayCambios=false;
 const btn=document.getElementById("retBtnActualizar");if(btn)btn.disabled=true;
 if(!desde)retirosEstado_("Bajando la lista de solicitudes de "+dep+" (solo la primera vez)…","info");
 google.script.run.withSuccessHandler(function(res){
  RET_ESTADO_.cargando=false;if(btn)btn.disabled=false;
  if(!res||res.status!=="OK"){retirosEstado_(res&&res.message?res.message:"No se pudo consultar.","danger");return;}
  retirosAplicarLista_(res);
  retirosEstado_("Actualizado · "+new Date().toLocaleString("es-AR")+(res.puedeGestionar?"":" · Solo lectura (tu usuario no gestiona retiros de "+res.deposito+")."),"light");
 }).withFailureHandler(function(e){
  RET_ESTADO_.cargando=false;if(btn)btn.disabled=false;
  retirosEstado_("Error: "+(e&&e.message?e.message:e),"danger");
 }).retirosListarApp({deposito:dep,ctx:retirosCtx_(),desde:desde});
}

function retirosAplicarLista_(res){
 const dep=res.deposito;
 // 02/12/2026: si vienen solo novedades, se suman a la lista guardada (misma solicitud = se reemplaza).
 if(res.incremental){
  const prev=retirosLeerLS_(retirosClaveLista_(dep)),base=prev&&prev.datos&&Array.isArray(prev.datos.solicitudes)?prev.datos.solicitudes:null;
  if(!base){setTimeout(function(){retirosCargar_(false,true);},0);return;}
  const porId={};base.forEach(function(s){porId[s.id]=s;});(res.solicitudes||[]).forEach(function(s){porId[s.id]=s;});
  const fila=function(s){return s&&s.lineas&&s.lineas.length?Number(s.lineas[0].fila)||0:0;};
  const lista=Object.keys(porId).map(function(k){return porId[k];}).sort(function(a,b){return fila(b)-fila(a);});
  res=Object.assign({},res,{solicitudes:lista,incremental:false});
  if(Number(res.total)&&lista.length!==Number(res.total))setTimeout(function(){retirosCargar_(false,true);},0);
 }
 retirosGuardarLS_(retirosClaveLista_(dep),{rev:Number(res.rev)||0,guardado:Date.now(),sync:Number(res.generado)||Date.now(),datos:res});
 if(Number(res.rev))RET_ESTADO_.revGlobal[dep]=Number(res.rev);
 if(dep!==RET_ESTADO_.dep)return;
 RET_ESTADO_.datos=res;
 retirosRender_();
}

// ---------------------------------------------------------------- vista

function retirosFiltrar_(f){RET_ESTADO_.filtro=f;RET_ESTADO_.mostrar=60;document.querySelectorAll("[data-ret-filtro]").forEach(function(b){b.classList.toggle("activo",b.getAttribute("data-ret-filtro")===f);});retirosRender_();}

// 30/11/2026: en Enviados se puede ver todos, los que ya tienen número de baja o los que todavía no.
function retirosFiltrarBaja_(b){RET_ESTADO_.baja=b;RET_ESTADO_.mostrar=60;document.querySelectorAll("[data-ret-baja]").forEach(function(x){x.classList.toggle("activo",x.getAttribute("data-ret-baja")===b);});retirosRender_();}

function retirosConBaja_(s){return String(s.baja||"").trim()!=="";}

function retirosRender_(){
 const cont=document.getElementById("retLista");if(!cont)return;
 const d=RET_ESTADO_.datos,lista=d&&Array.isArray(d.solicitudes)?d.solicitudes:[];
 const cnt={PENDIENTE:0,CARGADA:0,ANULADA:0,TODAS:lista.length},cntB={TODOS:0,CON:0,SIN:0};
 lista.forEach(function(s){cnt[s.estado]=(cnt[s.estado]||0)+1;if(s.estado==="CARGADA"){cntB.TODOS++;cntB[retirosConBaja_(s)?"CON":"SIN"]++;}});
 Object.keys(cnt).forEach(function(k){const e=document.getElementById("retCnt"+k);if(e)e.textContent=cnt[k];});
 Object.keys(cntB).forEach(function(k){const e=document.getElementById("retCntB"+k);if(e)e.textContent=cntB[k];});
 const sub=document.getElementById("retSubfiltro");if(sub)sub.classList.toggle("d-none",RET_ESTADO_.filtro!=="CARGADA");
 if(!d){cont.innerHTML='<div class="alert alert-light border small">Todavía no hay datos en este dispositivo.</div>';return;}
 const q=String((document.getElementById("retBuscar")||{}).value||"").trim().toLowerCase();
 const visibles=lista.filter(function(s){
  if(RET_ESTADO_.filtro!=="TODAS"&&s.estado!==RET_ESTADO_.filtro)return false;
  if(RET_ESTADO_.filtro==="CARGADA"&&RET_ESTADO_.baja!=="TODOS"&&retirosConBaja_(s)!==(RET_ESTADO_.baja==="CON"))return false;
  if(!q)return true;
  return[s.solicitante,s.email,s.cuenta,s.ceco,s.remito,s.baja,s.id,s.marca,s.fechaRetiro,s.observaciones].concat(s.lineas.map(function(l){return l.sap+" "+l.truck+" "+(l.skuTexto||"")+" "+l.descripcion;})).join(" ").toLowerCase().indexOf(q)>=0;
 });
 // Pendientes: primero la fecha de retiro más próxima. Resto: lo más nuevo primero.
 if(RET_ESTADO_.filtro==="PENDIENTE")visibles.sort(function(a,b){return retirosFechaOrden_(a.fechaRetiro)-retirosFechaOrden_(b.fechaRetiro)||a.ts-b.ts;});
 if(!visibles.length){cont.innerHTML='<div class="alert alert-light border small">'+(lista.length?"No hay solicitudes con este filtro.":"Todavía no hay solicitudes.")+'</div>';return;}
 const visto=retirosVisto_(d.deposito),gestiona=d.puedeGestionar===true,admin=typeof usuarioEsAdmin_==="function"&&usuarioEsAdmin_();
 // Con todo el historial se dibujan de a 60 para que la pantalla no se ponga lenta.
 const tope=Math.max(60,Number(RET_ESTADO_.mostrar)||60),resto=visibles.length-tope;
 cont.innerHTML=visibles.slice(0,tope).map(function(s){return retirosHtmlSolicitud_(s,gestiona,admin,visto);}).join("")+(resto>0?'<button type="button" class="btn btn-outline-secondary btn-sm w-100 mb-3 fw-bold" onclick="RET_ESTADO_.mostrar=(Number(RET_ESTADO_.mostrar)||60)+60;retirosRender_()">Ver más ('+resto+' más)</button>':"");
}

function retirosFechaOrden_(t){const m=String(t||"").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?new Date(Number(m[3]),Number(m[2])-1,Number(m[1])).getTime():9e15;}

function retirosHtmlSolicitud_(s,gestiona,admin,visto){
 const idJs=retEsc_(JSON.stringify(s.id));
 const badge=s.estado==="CARGADA"?'<span class="badge bg-success">ENVIADO</span> '+(retirosConBaja_(s)?'<span class="badge bg-info text-dark">CON BAJA</span>':'<span class="badge bg-light text-dark border">SIN BAJA</span>'):s.estado==="ANULADA"?'<span class="badge bg-secondary">ANULADA</span>':'<span class="badge bg-warning text-dark">PENDIENTE</span>';
 const nueva=s.estado==="PENDIENTE"&&s.ts&&s.ts>visto?'<span class="ret-nueva">NUEVA</span>':"";
 const pend=s.estado==="PENDIENTE"&&gestiona;
 const lineas=s.lineas.map(function(l){
  const antes=l.sapOriginal||l.cantOriginal!==""?'<div class="ret-antes">Antes: '+retEsc_(l.sapOriginal||l.sap)+(l.cantOriginal!==""?" · "+retEsc_(l.cantOriginal)+" bultos":"")+'</div>':"";
  const acc=pend&&l.estado==="PENDIENTE"?'<div class="ret-acc"><button type="button" class="btn btn-outline-primary" title="Corregir" onclick="retirosCorregir_('+idJs+','+l.fila+')">✏️</button><button type="button" class="btn btn-outline-danger" title="Anular esta línea" onclick="retirosAnular_('+idJs+','+l.fila+')">✖</button></div>':'<div class="ret-acc small text-muted">'+(l.estado!=="PENDIENTE"?retEsc_(l.estado):"")+'</div>';
  return'<div class="ret-linea '+retEsc_(l.estado)+'"><div class="ret-sap" style="white-space:pre-line">'+retEsc_(l.sap||l.skuTexto||"-")+(l.truck?'<small>Truck '+retEsc_(l.truck)+'</small>':"")+'</div><div>'+retEsc_(l.descripcion)+(l.aviso?'<div class="ret-aviso">⚠ '+retEsc_(l.aviso)+'</div>':"")+antes+'</div><div class="ret-cant">'+retEsc_(l.cantidad)+'<small class="d-block text-muted fw-normal">bultos</small></div>'+acc+'</div>';
 }).join("");
 const b=RET_ESTADO_.borradores[s.id]||{},remito=b.remito!==undefined?b.remito:s.remito,baja=b.baja!==undefined?b.baja:s.baja;
 let pie="";
 if(pend){
  pie='<div class="ret-sol-pie"><div class="ret-campo"><label>N° remito manual</label><input class="form-control form-control-sm" value="'+retEsc_(remito)+'" oninput="retirosBorrador_('+idJs+',\'remito\',this.value)"></div><div class="ret-campo"><label>Número de baja</label><input class="form-control form-control-sm" value="'+retEsc_(baja)+'" oninput="retirosBorrador_('+idJs+',\'baja\',this.value)"></div><div class="ret-botones"><button type="button" class="btn btn-outline-secondary btn-sm fw-bold" onclick="retirosGuardarDatos_('+idJs+')">💾 Guardar</button><button type="button" class="btn btn-success btn-sm fw-bold" onclick="retirosCargado_('+idJs+')">✅ Cerrar y cargar evidencia de despacho</button><button type="button" class="btn btn-outline-danger btn-sm fw-bold" onclick="retirosAnular_('+idJs+',0)">Anular solicitud</button></div></div>';
 }else{
  const info=[];
  if(s.remito)info.push("Remito <b>"+retEsc_(s.remito)+"</b>");
  if(s.baja)info.push("Baja <b>"+retEsc_(s.baja)+"</b>");
  if(s.cargadoPor)info.push("Cargado por <b>"+retEsc_(s.cargadoPor)+"</b>"+(s.fechaCargado?" el "+retEsc_(s.fechaCargado):""));
  const reabrir=admin&&s.estado!=="PENDIENTE"&&!s.legado?'<button type="button" class="btn btn-outline-secondary btn-sm" onclick="retirosReabrir_('+idJs+')">↩ Volver a pendiente</button>':"";
  // 30/11/2026: a los enviados sin baja se les puede poner el número de baja después.
  const ponerBaja=gestiona&&s.estado==="CARGADA"&&!retirosConBaja_(s)?'<div class="d-flex align-items-end gap-2 flex-wrap mt-2"><div class="ret-campo"><label>Número de baja</label><input class="form-control form-control-sm" value="'+retEsc_(b.baja!==undefined?b.baja:"")+'" oninput="retirosBorrador_('+idJs+',\'baja\',this.value)"></div><button type="button" class="btn btn-outline-primary btn-sm fw-bold" onclick="retirosGuardarBaja_('+idJs+')">💾 Guardar baja</button></div>':"";
  if(info.length||reabrir||ponerBaja)pie='<div class="ret-sol-pie"><div class="small">'+info.join(" · ")+ponerBaja+'</div><div class="ret-botones">'+reabrir+'</div></div>';
 }
 return'<div class="ret-sol '+retEsc_(s.estado)+'"><div class="ret-sol-cab"><div><div class="ret-quien">'+retEsc_(s.solicitante||"Sin nombre")+nueva+'</div><div class="ret-meta">'+retEsc_(s.email||"")+(s.cuenta?" · Cuenta "+retEsc_(s.cuenta):"")+(s.ceco?" · Ceco "+retEsc_(s.ceco):"")+'</div></div><div class="text-end">'+badge+'<div class="ret-meta mt-1">Retira: <b>'+retEsc_(s.fechaRetiro||"-")+'</b></div><div class="ret-meta">Pedido '+retEsc_(s.marca||"-")+'</div>'+(s.estado!=="ANULADA"?'<button type="button" class="btn btn-outline-dark btn-sm fw-bold mt-1" onclick="retirosPrepararPedido_('+idJs+')">🧾 Preparar pedido</button>':"")+'</div></div><div class="ret-lineas">'+lineas+'</div>'+pie+(s.observaciones?'<div class="ret-obs">'+retEsc_(s.observaciones)+'</div>':"")+'</div>';
}

function retirosBorrador_(id,campo,valor){(RET_ESTADO_.borradores[id]=RET_ESTADO_.borradores[id]||{})[campo]=valor;}

function retirosBuscarSol_(id){const d=RET_ESTADO_.datos;return d&&Array.isArray(d.solicitudes)?d.solicitudes.find(function(s){return s.id===id;})||null:null;}

// ---------------------------------------------------------------- acciones

function retirosLineasReq_(lineas){return lineas.map(function(l){return{fila:l.fila,idHoja:l.idHoja||"",sap:l.sap};});}

function retirosEnviarAccion_(s,extra,lineas,textoEspera){
 return new Promise(function(resolve){
  if(!retirosOnline_()){retirosEstado_("Sin conexión: la acción necesita internet.","warning");resolve(false);return;}
  const u=window.usuarioActivo||{};
  retirosEstado_(textoEspera||"Guardando…","info");
  google.script.run.withSuccessHandler(function(res){
   if(!res||res.status!=="OK"){retirosEstado_(res&&res.message?res.message:"No se pudo guardar.","danger");resolve(false);return;}
   delete RET_ESTADO_.borradores[s.id];
   retirosAplicarLista_(res);
   retirosEstado_((res.message||"Listo.")+(res.mail&&res.mail!=="OK"?" · "+res.mail:res.mail==="OK"?" · Mail enviado.":""),res.mail&&res.mail!=="OK"?"warning":"success");
   resolve(true);
  }).withFailureHandler(function(e){retirosEstado_("Error: "+(e&&e.message?e.message:e),"danger");resolve(false);})
  .retirosAccionApp(Object.assign({deposito:RET_ESTADO_.dep,ctx:retirosCtx_(),nombre:String(u.nombre||""),id:s.id,lineas:retirosLineasReq_(lineas),desde:(function(){const x=retirosLeerLS_(retirosClaveLista_(RET_ESTADO_.dep));return x&&x.datos&&Number(x.sync)?Number(x.sync):0;})()},extra));
 });
}

function retirosDatosActuales_(s){const b=RET_ESTADO_.borradores[s.id]||{};return{remito:String(b.remito!==undefined?b.remito:s.remito||"").trim(),baja:String(b.baja!==undefined?b.baja:s.baja||"").trim()};}

function retirosGuardarBaja_(id){const s=retirosBuscarSol_(id);if(!s)return;const b=RET_ESTADO_.borradores[id]||{},baja=String(b.baja||"").trim();if(!baja){alert("Escribí el número de baja.");return;}retirosEnviarAccion_(s,{accion:"DATOS",remito:String(s.remito||""),baja:baja},s.lineas,"Guardando número de baja…");}

function retirosGuardarDatos_(id){const s=retirosBuscarSol_(id);if(!s)return;retirosEnviarAccion_(s,Object.assign({accion:"DATOS"},retirosDatosActuales_(s)),s.lineas,"Guardando remito y número de baja…");}

// 29/11/2026: fotos del remito y de la carga (se achican en el equipo antes de subirlas).
function retirosFotosAchicar_(file){return new Promise(function(ok){const r=new FileReader();r.onload=function(){const img=new Image();img.onload=function(){const max=1600;let w=img.width,h=img.height;const k=Math.min(1,max/Math.max(w,h));w=Math.round(w*k);h=Math.round(h*k);const c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(img,0,0,w,h);const d=c.toDataURL("image/jpeg",0.72);ok({base64:d.slice(d.indexOf(",")+1),mime:"image/jpeg"});};img.onerror=function(){ok(null);};img.src=r.result;};r.onerror=function(){ok(null);};r.readAsDataURL(file);});}
function retirosFotosLeer_(){const lista=[];[["retMFotosRemito","REMITO"],["retMFotosCarga","CARGA"]].forEach(function(p){const inp=document.getElementById(p[0]);Array.prototype.slice.call((inp&&inp.files)||[]).forEach(function(f){lista.push({f:f,tipo:p[1]});});});return Promise.all(lista.slice(0,12).map(function(x){return retirosFotosAchicar_(x.f).then(function(r){return r?Object.assign(r,{tipo:x.tipo}):null;});})).then(function(a){return a.filter(Boolean);});}

function retirosCargado_(id){
 const s=retirosBuscarSol_(id);if(!s)return;
 const dat=retirosDatosActuales_(s);
 const vivas=s.lineas.filter(function(l){return l.estado!=="ANULADO";});
 retirosModal_("✅ Cerrar y cargar evidencia de despacho",'<div class="mb-2">Pedido de <b>'+retEsc_(s.solicitante)+'</b> · '+vivas.length+' producto(s).</div><label class="form-label small fw-bold mb-1">N° remito manual</label><input id="retMRemito" class="form-control mb-2" value="'+retEsc_(dat.remito)+'"><label class="form-label small fw-bold mb-1">Número de baja (opcional)</label><input id="retMBaja" class="form-control mb-2" value="'+retEsc_(dat.baja)+'"><label class="form-label small fw-bold mb-1">📷 Fotos del remito (una o varias)</label><input id="retMFotosRemito" type="file" accept="image/*" multiple class="form-control mb-2"><label class="form-label small fw-bold mb-1">📷 Fotos de la carga (opcional)</label><input id="retMFotosCarga" type="file" accept="image/*" multiple class="form-control mb-2"><div class="small text-muted">Se marca en el Excel y se manda un mail avisando que confirmaste la carga, con las fotos adjuntas.</div>',"Marcar cargado","btn-success",function(){
  const remito=String(document.getElementById("retMRemito").value||"").trim(),baja=String(document.getElementById("retMBaja").value||"").trim();
  if(!remito){alert("Completá el N° de remito manual.");return false;}
  return retirosFotosLeer_().then(function(fotos){return retirosEnviarAccion_(s,{accion:"CARGADO",remito:remito,baja:baja,fotos:fotos},s.lineas,fotos.length?"Subiendo "+fotos.length+" foto(s), marcando cargado y enviando mail…":"Marcando cargado y enviando mail…");});
 });
}

function retirosAnular_(id,fila){
 const s=retirosBuscarSol_(id);if(!s)return;
 const lineas=fila?s.lineas.filter(function(l){return l.fila===fila;}):s.lineas.filter(function(l){return l.estado==="PENDIENTE";});
 if(!lineas.length)return;
 const que=fila?"la línea "+retEsc_(lineas[0].sap)+" · "+retEsc_(lineas[0].descripcion):"toda la solicitud de "+retEsc_(s.solicitante)+" ("+lineas.length+" producto/s)";
 retirosModal_("Anular",'<div class="mb-2">Vas a anular '+que+'.</div><label class="form-label small fw-bold mb-1">Motivo</label><input id="retMMotivo" class="form-control" maxlength="200" placeholder="Ej.: sin stock, pedido duplicado…"><div class="small text-muted mt-2">Se avisa por mail a quien lo pidió.</div>',"Anular","btn-danger",function(){
  const motivo=String(document.getElementById("retMMotivo").value||"").trim();
  if(!motivo){alert("Escribí el motivo.");return false;}
  return retirosEnviarAccion_(s,{accion:"ANULAR",motivo:motivo},lineas,"Anulando…");
 });
}

function retirosCorregir_(id,fila){
 const s=retirosBuscarSol_(id);if(!s)return;
 const l=s.lineas.find(function(x){return x.fila===fila;});if(!l)return;
 retirosModal_("✏️ Corregir línea",'<div class="small text-muted mb-2">Actual: <b>'+retEsc_(l.sap)+'</b> · '+retEsc_(l.descripcion)+' · '+retEsc_(l.cantidad)+' bultos</div><label class="form-label small fw-bold mb-1">Código (SAP o Truck)</label><input id="retMSap" class="form-control mb-2" inputmode="numeric" value="'+retEsc_(l.sap)+'"><label class="form-label small fw-bold mb-1">Cantidad (bultos)</label><input id="retMCant" type="number" min="1" step="1" class="form-control" value="'+retEsc_(l.cantidad)+'"><div class="small text-muted mt-2">El valor original queda guardado en el Excel.</div>',"Guardar corrección","btn-primary",function(){
  const sap=String(document.getElementById("retMSap").value||"").replace(/\D/g,""),cant=Number(document.getElementById("retMCant").value);
  if(!sap){alert("Completá el código.");return false;}
  if(!(cant>0)||Math.round(cant)!==cant){alert("La cantidad tiene que ser un número entero de bultos.");return false;}
  return retirosEnviarAccion_(s,{accion:"CORREGIR",sap:sap,cantidad:cant},[l],"Guardando corrección…");
 });
}

async function retirosReabrir_(id){
 const s=retirosBuscarSol_(id);if(!s)return;
 const ok=typeof t24Confirmar==="function"?await t24Confirmar("¿Volver a pendiente la solicitud de "+s.solicitante+"?\n\n"+(s.estado==="ANULADA"?"Las líneas anuladas":"Las líneas cargadas")+" vuelven a quedar pendientes. No se manda mail.",{titulo:"Volver a pendiente",si:"Sí, volver a pendiente",no:"Cancelar"}):confirm("¿Volver a pendiente la solicitud?");
 if(ok)retirosEnviarAccion_(s,{accion:"REABRIR"},s.lineas,"Volviendo a pendiente…");
}

// Modal genérico: alAceptar devuelve false (no cerrar) o una promesa (cierra si resuelve true).
function retirosModal_(titulo,cuerpo,textoOk,claseOk,alAceptar){
 const m=document.getElementById("retModal");if(!m)return;
 document.getElementById("retModalTitulo").textContent=titulo;
 document.getElementById("retModalCuerpo").innerHTML=cuerpo;
 const ok=document.getElementById("retModalOk"),nuevo=ok.cloneNode(true);
 nuevo.textContent=textoOk;nuevo.className="btn btn-sm fw-bold "+claseOk;nuevo.disabled=false;
 ok.parentNode.replaceChild(nuevo,ok);
 const modal=bootstrap.Modal.getOrCreateInstance(m);
 nuevo.addEventListener("click",function(){
  const r=alAceptar();
  if(r===false)return;
  nuevo.disabled=true;
  Promise.resolve(r).then(function(listo){nuevo.disabled=false;if(listo!==false)modal.hide();});
 });
 m.addEventListener("shown.bs.modal",function f(){m.removeEventListener("shown.bs.modal",f);const i=m.querySelector(".modal-body input");if(i)i.focus();});
 modal.show();
}

// ---------------------------------------------------------------- campanita (sincronización global)

function retirosMarcarVisto_(dep){
 const r=RET_ESTADO_.recientes[dep]||[];
 const max=r.reduce(function(a,x){return Math.max(a,Number(x.ts)||0);},0);
 const datos=RET_ESTADO_.datos&&RET_ESTADO_.datos.deposito===dep?RET_ESTADO_.datos.solicitudes||[]:[];
 const maxLista=datos.reduce(function(a,s){return Math.max(a,Number(s.ts)||0);},0);
 const visto=Math.max(retirosVisto_(dep),max,maxLista);
 retirosGuardarLS_(retirosClaveVisto_(dep),visto);
 retirosActualizarCampana_();
}

function retirosActualizarCampana_(){
 const btn=document.getElementById("btnRetirosCampana");if(!btn)return;
 const puede=retirosPuedeVer_(),dep=retirosDepActivo_();
 btn.classList.toggle("d-none",!puede||!dep);
 if(!puede||!dep)return;
 const visto=retirosVisto_(dep),n=(RET_ESTADO_.recientes[dep]||[]).filter(function(x){return Number(x.ts)>visto;}).length;
 const cnt=btn.querySelector(".ret-campana-n");
 if(cnt){cnt.textContent=n>9?"9+":String(n);cnt.classList.toggle("d-none",n===0);}
 btn.title=n?n+" solicitud(es) de retiro nueva(s)":"Retiros manuales";
}

function retirosAvisoNueva_(dep,nuevas){
 if(!nuevas.length)return;
 const btn=document.getElementById("btnRetirosCampana");
 if(btn){btn.classList.remove("ret-sonando");void btn.offsetWidth;btn.classList.add("ret-sonando");}
 let a=document.getElementById("retAvisoNueva");if(a)a.remove();
 a=document.createElement("div");a.id="retAvisoNueva";
 a.innerHTML="🔔 <b>"+(nuevas.length===1?"Nueva solicitud de retiro":nuevas.length+" solicitudes de retiro nuevas")+"</b><br><span class='small'>"+retEsc_(nuevas.slice(0,3).map(function(x){return x.s||"Sin nombre";}).join(", "))+" · "+retEsc_(dep)+"</span>";
 a.onclick=function(){a.remove();if(typeof cambiarSeccion==="function")cambiarSeccion("retiros");};
 document.body.appendChild(a);
 setTimeout(function(){if(a.parentNode)a.remove();},8000);
}

function retirosGlobalAplicar_(res,deposito){
 if(!res||res.status!=="OK"||!res.retiros||!retirosPuedeVer_())return;
 const dep=String(res.deposito||deposito||"").trim().toUpperCase();if(dep!=="CAMPANA"&&dep!=="ESCOBAR 2")return;
 const r=res.retiros,rev=Number(r.rev)||0,recientes=Array.isArray(r.recientes)?r.recientes:[];
 const antes=RET_ESTADO_.recientes[dep],idsAntes={};(antes||[]).forEach(function(x){idsAntes[x.id]=true;});
 RET_ESTADO_.recientes[dep]=recientes;
 const visto=retirosVisto_(dep);
 // En la primera respuesta no se muestra el aviso flotante: solo la campanita.
 if(antes)retirosAvisoNueva_(dep,recientes.filter(function(x){return !idsAntes[x.id]&&Number(x.ts)>visto;}));
 const revPrevia=Number(RET_ESTADO_.revGlobal[dep])||0;
 RET_ESTADO_.revGlobal[dep]=rev;
 const activa=typeof seccionActiva!=="undefined"&&seccionActiva==="retiros"&&RET_ESTADO_.dep===dep;
 // 02/12/2026: aunque no esté abierto el menú, si cambió algo se traen solo las novedades en segundo plano,
 // así al entrar ya está todo (no hace falta bajar la lista entera).
 if(!activa&&rev&&rev!==revPrevia&&dep===retirosDepActivo_()){const cc=retirosLeerLS_(retirosClaveLista_(dep));if(cc&&cc.datos&&Number(cc.rev)!==rev&&retirosOnline_()){if(!RET_ESTADO_.dep)RET_ESTADO_.dep=dep;if(RET_ESTADO_.dep===dep)retirosCargar_(false);}}
 if(activa){
  retirosMarcarVisto_(dep);
  const cache=retirosLeerLS_(retirosClaveLista_(dep));
  if(rev&&rev!==revPrevia&&(!cache||Number(cache.rev)!==rev)){
   // Si alguien está escribiendo un remito no se le pisa la pantalla: se avisa.
   const foco=document.activeElement,escribiendo=foco&&foco.closest&&foco.closest("#sec-retiros")&&/^(INPUT|TEXTAREA)$/.test(foco.tagName)&&foco.id!=="retBuscar";
   const modalAbierto=document.getElementById("retModal")&&document.getElementById("retModal").classList.contains("show");
   if(escribiendo||modalAbierto||Object.keys(RET_ESTADO_.borradores).length){RET_ESTADO_.hayCambios=true;retirosEstado_("Hay novedades en las solicitudes. Tocá Actualizar cuando termines.","warning");}
   else retirosCargar_(false);
  }
 }
 retirosActualizarCampana_();
}

// ---------------------------------------------------------------- enganches con la app

(function(){
 function enganchar(){
  // Respuesta de la sincronización global (también la reciben las otras pestañas por broadcast).
  const g=window.t24GlobalProcesarRespuesta_;
  if(typeof g==="function"&&!g.__retiros){const w=function(res,deposito){const salida=g.apply(this,arguments);try{retirosGlobalAplicar_(res,deposito);}catch(e){console.warn("Retiros campanita:",e);}return salida;};Object.keys(g).forEach(function(x){w[x]=g[x];});w.__retiros=true;/* 08/12/2026: conserva las marcas de los otros enganches */window.t24GlobalProcesarRespuesta_=w;}
  // Visibilidad del menú y de la campanita según el usuario (se arma antes que el menú lateral).
  const s=window.construirSidebarDesdeMenuActual_;
  if(typeof s==="function"&&!s.__retiros){const w2=function(){const li=document.getElementById("menuItemRetiros");if(li)li.style.display=retirosPuedeVer_()?"":"none";retirosActualizarCampana_();return s.apply(this,arguments);};w2.__retiros=true;window.construirSidebarDesdeMenuActual_=w2;}
  // Al entrar a la sección.
  const sec=document.getElementById("sec-retiros");
  if(sec&&!sec.__retirosObs){sec.__retirosObs=true;let activa=false;new MutationObserver(function(){const ahora=sec.classList.contains("activa");if(ahora&&!activa)setTimeout(retirosAbrir_,0);activa=ahora;}).observe(sec,{attributes:true,attributeFilter:["class"]});}
 }
 enganchar();
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",enganchar);
 window.addEventListener("load",enganchar);
})();

