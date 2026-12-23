
// FEFO · errores de rotación — menú propio "🔁 FEFO · Errores de rotación" (lo arma este script, sin tocar Index).
// · Dato semanal de CMQ por depósito. El límite (2%) se mide sobre el acumulado del año (promedio de las semanas),
//   por eso hay dos gráficos: el acumulado contra el límite y el error de cada semana.
// · ADMIN carga la semana (o pega la tabla de CMQ), agrega el detalle de cada error (código, vto que debió salir,
//   vto que salió) y publica la semana como notificación (misma campanita 📣).
// · Excel del año con el semanal y el detalle. Local-first: muestra lo guardado y consulta cada 20 min o con Actualizar.
const KFEFO_={datos:null,clave:"",charts:{},cargando:false,todas:false};
const KFEFO_TTL_=20*60*1000;

function kfefoEsc_(s){return typeof kcmqEsc_==="function"?kcmqEsc_(s):String(s==null?"":s);}
function kfefoNum_(v,d){if(v===""||v===null||v===undefined||isNaN(Number(v)))return"-";return Number(v).toLocaleString("es-AR",{minimumFractionDigits:d===undefined?2:d,maximumFractionDigits:d===undefined?2:d});}
function kfefoAdmin_(){return typeof kresAdmin_==="function"?kresAdmin_():false;}
function kfefoUsuario_(){return typeof kresUsuario_==="function"?kresUsuario_():"";}
function kfefoRun_(fn,req){return typeof kcmqRun_==="function"?kcmqRun_(fn,req):Promise.reject(new Error("Sin conexión."));}
function kfefoCtx_(){return typeof kcmqCtx_==="function"?kcmqCtx_():null;}
function kfefoEl_(id){return document.getElementById(id);}
function kfefoEstado_(msg,tipo){const e=kfefoEl_("kfefoEstado");if(!e)return;if(!msg){e.className="d-none";e.textContent="";return;}e.className="alert alert-"+(tipo||"light")+" border small py-2 mb-2";e.textContent=msg;}
function kfefoAnio_(){return Number((kfefoEl_("kfefoAnio")||{}).value)||new Date().getFullYear();}
function kfefoDep_(){const s=kfefoEl_("kfefoDeposito");if(s&&s.value)return s.value;return typeof kresDepActivo_==="function"?kresDepActivo_():"CAMPANA";}
function kfefoClave_(){return"T24_KFEFO_"+kfefoAnio_()+"_"+kfefoUsuario_();}
function kfefoCache_(v){try{if(v===undefined){const o=JSON.parse(localStorage.getItem(kfefoClave_())||"null");return o&&o.datos?o:null;}localStorage.setItem(kfefoClave_(),JSON.stringify({ts:Date.now(),datos:v}));}catch(e){return null;}}

function kfefoInstalarMenu_(){
 if(kfefoEl_("menuItemFefoRotacion"))return;
 const ref=kfefoEl_("menuItemKxmil");if(!ref||!ref.parentNode)return;
 const li=document.createElement("li");li.id="menuItemFefoRotacion";
 li.innerHTML="<button class=\"dropdown-item\" type=\"button\" onclick=\"cambiarSeccion('fefo-rotacion')\"> 🔁 FEFO · Errores de rotación </button>";
 ref.parentNode.insertBefore(li,ref.nextSibling);
 if(typeof window.aplicarPerfilVisual==="function"&&!window.aplicarPerfilVisual.__kfefo){
  const o=window.aplicarPerfilVisual;
  const w=function(){try{const l=kfefoEl_("menuItemFefoRotacion");if(l)l.style.display=kfefoAdmin_()?"":"none";}catch(e){}return o.apply(this,arguments);};
  w.__kfefo=true;window.aplicarPerfilVisual=w;
 }
 if(window.usuarioActivo&&typeof aplicarPerfilVisual==="function")try{aplicarPerfilVisual();}catch(e){}
}

function kfefoInstalarSeccion_(){
 if(kfefoEl_("sec-fefo-rotacion"))return kfefoEl_("sec-fefo-rotacion");
 const ref=kfefoEl_("sec-kxmil");if(!ref||!ref.parentNode)return null;
 const sec=document.createElement("div");sec.id="sec-fefo-rotacion";sec.className="seccion";
 sec.innerHTML=
 "<div class='card shadow-sm border-0 mb-3'><div class='card-body'>"+
  "<div class='d-flex justify-content-between align-items-start gap-2 flex-wrap mb-2'><div><h4 class='fw-bold mb-1'>🔁 FEFO · Errores de rotación</h4><div class='text-muted small'>Dato semanal que informa CMQ. El límite de 2% se mide sobre el <b>acumulado del año</b> (promedio de las semanas), no semana a semana: una semana puede dar 10% y el año seguir dentro del límite.</div></div>"+
  "<button class='btn btn-outline-secondary btn-sm' type='button' onclick='t24VolverNavegacion_()'>⬅ Volver</button></div>"+
  "<div class='border rounded bg-light p-2 mb-2'><div class='row g-2 align-items-end'>"+
   "<div class='col-6 col-md-3'><label class='form-label small fw-bold mb-0'>Depósito</label><select id='kfefoDeposito' class='form-select form-select-sm'><option value='CAMPANA'>Campana</option><option value='ESCOBAR 2'>Escobar 2</option></select></div>"+
   "<div class='col-6 col-md-2'><label class='form-label small fw-bold mb-0'>Año</label><input id='kfefoAnio' type='number' min='2023' max='2100' class='form-control form-control-sm'></div>"+
   "<div class='col-6 col-md-2'><button type='button' class='btn btn-primary btn-sm fw-bold w-100' onclick='kfefoCargar_(true)'>🔄 Actualizar</button></div>"+
   "<div class='col-6 col-md-3'><button id='btnKfefoExcel' type='button' class='btn btn-outline-success btn-sm fw-bold w-100' onclick='kfefoExcel_()'>⬇️ Excel del año</button></div>"+
  "</div></div>"+
  "<div id='kfefoEstado' class='d-none'></div>"+
  "<div class='row g-2 mb-3'>"+
   "<div class='col-6 col-lg-3'><div class='border rounded p-2 bg-light h-100'><small class='text-muted'>Acumulado del año</small><div class='fs-4 fw-bold' id='kfefoYtd'>-</div><small class='text-muted' id='kfefoYtdDet'></small></div></div>"+
   "<div class='col-6 col-lg-3'><div class='border rounded p-2 bg-light h-100'><small class='text-muted'>Última semana cargada</small><div class='fs-4 fw-bold' id='kfefoUlt'>-</div><small class='text-muted' id='kfefoUltDet'></small></div></div>"+
   "<div class='col-6 col-lg-3'><div class='border rounded p-2 bg-light h-100'><small class='text-muted'>Semanas con error</small><div class='fs-4 fw-bold text-warning' id='kfefoErr'>-</div><small class='text-muted' id='kfefoErrDet'></small></div></div>"+
   "<div class='col-6 col-lg-3'><div class='border rounded p-2 bg-light h-100'><small class='text-muted'>Semana más alta</small><div class='fs-4 fw-bold text-danger' id='kfefoPeor'>-</div><small class='text-muted' id='kfefoPeorDet'></small></div></div>"+
  "</div>"+
  "<div id='kfefoAdminBox' class='d-none mb-3'>"+
   "<div class='border rounded p-2 mb-2' style='background:#fdf3f6'><div class='fw-bold small mb-2'>✍️ Cargar semana (solo ADMIN)</div><div class='row g-2 align-items-end'>"+
    "<div class='col-4 col-md-2'><label class='form-label small fw-bold mb-0'>Semana</label><input id='kfefoSemana' type='number' min='1' max='53' class='form-control form-control-sm'></div>"+
    "<div class='col-4 col-md-2'><label class='form-label small fw-bold mb-0'>Error (%)</label><input id='kfefoPct' type='text' inputmode='decimal' class='form-control form-control-sm' placeholder='Ej: 0,26'></div>"+
    "<div class='col-4 col-md-2'><button id='btnKfefoGuardar' type='button' class='btn btn-sm fw-bold w-100 text-white' style='background:#7b1e3a' onclick='kfefoGuardarSemana_()'>💾 Guardar</button></div>"+
    "<div class='col-12 col-md-6 form-text mt-0'>Se carga en el depósito elegido arriba. 0 = semana sin error. Vacío = borrar la semana.</div>"+
   "</div></div>"+
   "<details class='border rounded p-2 bg-white'><summary class='small fw-bold' style='cursor:pointer'>📋 Pegar tabla de CMQ (carga varias semanas de una vez)</summary>"+
    "<div class='small text-muted mt-2'>Copiá desde la planilla la fila con los números de semana y las filas de las plantas. Se toman <b>CPN → Campana</b> y <b>ESC → Escobar 2</b>; las celdas vacías o con '-' no se cargan.</div>"+
    "<textarea id='kfefoPegar' class='form-control form-control-sm mt-2' rows='4' placeholder='Pegá acá la tabla...'></textarea>"+
    "<button id='btnKfefoImportar' type='button' class='btn btn-outline-dark btn-sm fw-bold mt-2' onclick='kfefoImportar_()'>📥 Importar al año elegido</button>"+
   "</details>"+
   "<div class='border rounded p-2 bg-white mt-2'><div class='small fw-bold'>📤 Subir el archivo de rotación (xlsx / xlsb)</div><div class='small text-muted'>Lee la hoja Acumulado (o Resumen) y toma <b>CPN → Campana</b> y <b>ESC → Escobar 2</b>. Actualiza solo las semanas que cambiaron. No hace falta el gráfico y el archivo no se guarda.</div><button id='btnKfefoArchivo' type='button' class='btn btn-sm fw-bold mt-2 text-white' style='background:#7b1e3a' onclick='kfefoSubirArchivo_()'>📤 Elegir archivo(s)</button><div class='form-text small'>Podés elegir varios a la vez (por ejemplo, todas las semanas que te faltan): se leen de a uno en el celular y se manda una sola actualización.</div></div>"+
  "</div>"+
  "<div class='row g-3 mb-3'>"+
   "<div class='col-12 col-xl-6'><div class='border rounded p-2 h-100'><div class='fw-bold small mb-1'>Acumulado del año vs límite</div><div style='position:relative;height:300px'><canvas id='kfefoChartAcum'></canvas></div></div></div>"+
   "<div class='col-12 col-xl-6'><div class='border rounded p-2 h-100'><div class='fw-bold small mb-1'>Error de cada semana</div><div style='position:relative;height:300px'><canvas id='kfefoChartSem'></canvas></div></div></div>"+
  "</div>"+
  "<div id='kfefoForm' class='border rounded p-2 mb-3 d-none' style='background:#fffbeb'></div>"+
  "<div class='d-flex justify-content-between align-items-center flex-wrap gap-2 mb-1'><div class='fw-bold'>Detalle por semana</div><div class='form-check form-switch small mb-0'><input class='form-check-input' type='checkbox' id='kfefoTodas' onchange='KFEFO_.todas=this.checked;kfefoRender_()'><label class='form-check-label' for='kfefoTodas'>Mostrar también semanas sin error</label></div></div>"+
  "<div class='table-responsive'><table class='table table-sm align-middle mb-0'><thead class='table-light'><tr><th>Semana</th><th class='text-end'>Error</th><th class='text-end'>Acumulado</th><th>Qué falló</th><th>Seguimiento de la semana</th><th></th></tr></thead><tbody id='kfefoTabla'><tr><td colspan='6' class='text-center text-muted py-3'>Sin datos.</td></tr></tbody></table></div>"+
 "</div></div>";
 ref.parentNode.insertBefore(sec,ref.nextSibling);
 kfefoEl_("kfefoAnio").value=String(new Date().getFullYear());
 kfefoEl_("kfefoDeposito").onchange=function(){kfefoCerrarForm_();kfefoRender_();};
 kfefoEl_("kfefoAnio").onchange=function(){kfefoCerrarForm_();kfefoCargar_(false);};
 return sec;
}

async function kfefoCargar_(forzar){
 if(!kfefoInstalarSeccion_())return;
 const adm=kfefoAdmin_(),sel=kfefoEl_("kfefoDeposito");
 kfefoEl_("kfefoAdminBox").classList.toggle("d-none",!adm);
 if(sel){sel.disabled=!adm;if(!adm&&typeof kresDepActivo_==="function")sel.value=kresDepActivo_();}
 const c=kfefoCache_();
 if(c){KFEFO_.datos=c.datos;kfefoRender_();}else{KFEFO_.datos=null;kfefoRender_();}
 if(!forzar&&c&&Date.now()-Number(c.ts||0)<KFEFO_TTL_)return;
 if(KFEFO_.cargando)return;
 if(navigator.onLine===false){if(!c)kfefoEstado_("Sin conexión y sin datos guardados en este dispositivo.","warning");return;}
 KFEFO_.cargando=true;if(!c)kfefoEstado_("Consultando FEFO...","light");
 const anio=kfefoAnio_();
 try{
  const r=await kfefoRun_("kpiFefoPanelApp",{ctx:kfefoCtx_(),anio:anio,deposito:kfefoDep_()});
  if(!r||r.status!=="OK")throw new Error(r&&r.message||"No se pudo consultar.");
  if(kfefoAnio_()===anio){KFEFO_.datos=r;kfefoCache_(r);kfefoEstado_("");kfefoRender_();}
 }catch(e){kfefoEstado_("FEFO: "+(e&&e.message||e),c?"warning":"danger");}
 finally{KFEFO_.cargando=false;}
}

function kfefoPanel_(){const d=KFEFO_.datos;if(!d||!d.paneles)return null;return d.paneles[kfefoDep_()]||d.paneles[(d.depositos||[])[0]]||null;}

function kfefoRender_(){
 const p=kfefoPanel_(),set=function(id,v,cls){const e=kfefoEl_(id);if(e){e.innerHTML=v;if(cls!==undefined)e.className=cls;}};
 const tb=kfefoEl_("kfefoTabla");if(!tb)return;
 if(!p||p.status!=="OK"){["kfefoYtd","kfefoUlt","kfefoErr","kfefoPeor"].forEach(function(i){set(i,"-");});["kfefoYtdDet","kfefoUltDet","kfefoErrDet","kfefoPeorDet"].forEach(function(i){set(i,"");});tb.innerHTML="<tr><td colspan='6' class='text-center text-muted py-3'>"+(p&&p.message?kfefoEsc_(p.message):"Sin datos.")+"</td></tr>";kfefoChart_("acum",null);kfefoChart_("sem",null);return;}
 const r=p.resumen||{},lim=Number(p.limite||2),adm=kfefoAdmin_();
 set("kfefoYtd",r.ytd===""?"SIN DATO":kfefoNum_(r.ytd)+"%","fs-4 fw-bold "+(r.estado==="OK"?"text-success":r.estado==="EXCEDE"?"text-danger":""));
 set("kfefoYtdDet","Límite "+kfefoNum_(lim)+"% · "+(r.ytd===""?"":r.estado==="OK"?kfefoNum_(r.margen)+" pp de margen":"supera por "+kfefoNum_(-r.margen)+" pp"));
 set("kfefoUlt",r.ultimaSemana?"S"+r.ultimaSemana+" · "+kfefoNum_(r.ultimoPorcentaje)+"%":"-");
 set("kfefoUltDet",r.ultimaSemana?(Number(r.ultimoPorcentaje)>0?"con error":"sin error"):"");
 set("kfefoErr",String(r.semanasConError||0)+" de "+String(r.semanasConDato||0));
 set("kfefoErrDet",(r.semanasSinDetalle||[]).length?"⚠️ sin detalle: S"+r.semanasSinDetalle.join(", S"):(r.semanasConError?"todas con detalle":""));
 set("kfefoPeor",r.peorSemana?"S"+r.peorSemana+" · "+kfefoNum_(r.peorPorcentaje)+"%":"-");
 set("kfefoPeorDet",r.peorSemana?"una semana alta no rompe el límite si el acumulado queda bajo "+kfefoNum_(lim)+"%":"");
 const sem=(p.semanas||[]).filter(function(w){return KFEFO_.todas?w.porcentaje!=="":Number(w.porcentaje)>0||(w.detalle||[]).length;}).slice().reverse();
 tb.innerHTML=sem.length?sem.map(function(w){
  const err=Number(w.porcentaje)>0,det=(w.detalle||[]);
  const detHtml=det.length?kfefoDetalleHtml_(w,det,adm):(err?"<span class='badge bg-warning text-dark'>Sin detalle cargado</span>":"<span class='text-muted small'>Sin error</span>");
  return"<tr class='"+(err?"":"table-light")+"'><td class='fw-bold text-nowrap'>Semana "+w.semana+"</td><td class='text-end fw-bold "+(err?"text-danger":"text-success")+"'>"+kfefoNum_(w.porcentaje)+"%</td><td class='text-end "+(Number(w.acumulado)<=lim?"text-success":"text-danger")+"'>"+kfefoNum_(w.acumulado)+"%</td><td class='small'>"+detHtml+"</td><td class='small' style='min-width:220px'>"+kfefoSeguimientoHtml_(w,adm)+"</td>"+
   "<td class='text-nowrap'>"+(adm?(err?"<button type='button' class='btn btn-outline-dark btn-sm py-0' title='Cargar a mano un error que no vino en el archivo' onclick='kfefoAbrirForm_("+w.semana+")'>✍️ Cargar a mano</button> ":"")+"<button type='button' class='btn btn-warning btn-sm py-0' title='Publicar notificación de la semana' onclick='kfefoPublicar_("+w.semana+")'>📣</button>":"")+"</td></tr>";
 }).join(""):"<tr><td colspan='6' class='text-center text-muted py-3'>"+(KFEFO_.todas?"No hay semanas cargadas.":"No hubo semanas con error en el año.")+"</td></tr>";
 kfefoChart_("acum",p);kfefoChart_("sem",p);
}

function kfefoChart_(tipo,p){
 const cv=kfefoEl_(tipo==="acum"?"kfefoChartAcum":"kfefoChartSem");
 if(KFEFO_.charts[tipo]){try{KFEFO_.charts[tipo].destroy();}catch(e){}KFEFO_.charts[tipo]=null;}
 if(!cv||!p||typeof Chart==="undefined")return;
 const sem=p.semanas||[],lim=Number(p.limite||2),labels=sem.map(function(w){return"S"+w.semana;});
 const v=function(x){return x===""||x===null||x===undefined?null:Number(x);};
 const tt={callbacks:{label:function(c){return c.dataset.label+": "+(c.raw===null?"sin dato":kfefoNum_(c.raw)+"%");}}};
 let cfg;
 if(tipo==="acum"){
  const ac=sem.map(function(w){return v(w.acumulado);}),max=Math.max.apply(null,ac.filter(function(x){return x!==null;}).concat([lim]))*1.35;
  cfg={type:"line",data:{labels:labels,datasets:[
   {label:"Acumulado del año",data:ac,borderColor:"#7b1e3a",backgroundColor:"rgba(123,30,58,.12)",fill:true,tension:.25,spanGaps:true,pointRadius:2,borderWidth:3,mostrarNumero:false},
   {label:"Límite "+kfefoNum_(lim)+"%",data:sem.map(function(){return lim;}),borderColor:"rgb(13,110,253)",borderDash:[6,4],pointRadius:0,borderWidth:2,fill:false,mostrarNumero:false}]},
   options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:"bottom"},tooltip:tt},scales:{y:{min:0,max:max,ticks:{callback:function(x){return kfefoNum_(x,1)+"%";}}}}}};
 }else{
  const vals=sem.map(function(w){return v(w.porcentaje);});
  cfg={type:"bar",data:{labels:labels,datasets:[{label:"Error de la semana",data:vals,backgroundColor:vals.map(function(x){return x===null?"rgba(108,117,125,.2)":x>0?"rgba(220,53,69,.75)":"rgba(25,135,84,.6)";}),borderRadius:3,minBarLength:2}]},
   options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:tt},scales:{y:{min:0,ticks:{callback:function(x){return kfefoNum_(x,0)+"%";}}}}}};
 }
 KFEFO_.charts[tipo]=new Chart(cv,cfg);
}

function kfefoAplicarRespuesta_(r,okMsg){
 if(!r||r.status!=="OK")throw new Error(r&&r.message||"No se pudo guardar.");
 if(r.paneles){const prev=KFEFO_.datos&&KFEFO_.datos.paneles||{};const d=Object.assign({},r,{paneles:Object.assign({},prev,r.paneles)});if(Number(r.anio)===kfefoAnio_()){KFEFO_.datos=d;kfefoCache_(d);}}
 if(typeof T24_KPIS_CACHE_!=="undefined"&&T24_KPIS_CACHE_)try{T24_KPIS_CACHE_.fefo=null;}catch(e){}
 kfefoEstado_(r.message||okMsg||"Listo.","success");kfefoRender_();
}

async function kfefoGuardarSemana_(){
 const s=Number(kfefoEl_("kfefoSemana").value),pct=String(kfefoEl_("kfefoPct").value||"").trim(),dep=kfefoDep_();
 if(!s||s<1||s>53){alert("Semana inválida (1 a 53).");return;}
 if(!pct&&!await t24Conf_("El valor está vacío: se borra la semana "+s+" de "+dep+". ¿Continuar?"))return;
 const b=kfefoEl_("btnKfefoGuardar");b.disabled=true;kfefoEstado_("Guardando...","light");
 try{const r=await kfefoRun_("kpiFefoGuardarSemanaApp",{ctx:kfefoCtx_(),deposito:dep,anio:kfefoAnio_(),semana:s,porcentaje:pct,anioVista:kfefoAnio_()});kfefoAplicarRespuesta_(r);kfefoEl_("kfefoPct").value="";
  const n=Number(pct.replace(",","."));if(pct&&n>0)setTimeout(function(){kfefoAbrirForm_(s);},200);}
 catch(e){kfefoEstado_(e&&e.message||String(e),"danger");}
 finally{b.disabled=false;}
}

async function kfefoImportar_(){
 const t=String(kfefoEl_("kfefoPegar").value||"");if(!t.trim()){alert("Pegá la tabla primero.");return;}
 if(!await t24Conf_("Se van a cargar las semanas de CPN (Campana) y ESC (Escobar 2) en el año "+kfefoAnio_()+". Las que ya existan se corrigen con el valor pegado. ¿Continuar?"))return;
 const b=kfefoEl_("btnKfefoImportar");b.disabled=true;kfefoEstado_("Importando...","light");
 try{const r=await kfefoRun_("kpiFefoImportarApp",{ctx:kfefoCtx_(),anio:kfefoAnio_(),texto:t});kfefoAplicarRespuesta_(r);kfefoEl_("kfefoPegar").value="";}
 catch(e){kfefoEstado_(e&&e.message||String(e),"danger");}
 finally{b.disabled=false;}
}

function kfefoCerrarForm_(){const f=kfefoEl_("kfefoForm");if(f){f.classList.add("d-none");f.innerHTML="";}}

function kfefoAbrirForm_(semana,id){
 const f=kfefoEl_("kfefoForm"),p=kfefoPanel_();if(!f||!p)return;
 const w=(p.semanas||[])[semana-1]||{},x=id?(w.detalle||[]).find(function(d){return d.id===id;})||{}:{};
 const inp=function(k,l,v,ph,col,extra){return"<div class='"+col+"'><label class='form-label small fw-bold mb-0'>"+l+"</label><input data-f='"+k+"' class='form-control form-control-sm' value='"+kfefoEsc_(v||"")+"' placeholder='"+(ph||"")+"'"+(extra||"")+"></div>";};
 f.innerHTML="<div class='fw-bold small mb-2'>"+(id?"✏️ Corregir error de rotación":"✍️ Cargar a mano un error que no vino en el archivo")+" · Semana "+semana+" · "+kfefoEsc_(kfefoDep_())+" ("+kfefoNum_(w.porcentaje)+"%)</div><div class='row g-2 align-items-end'>"+
  inp("codigo","Código SAP",x.codigo,"Ej: 40517","col-6 col-md-2"," inputmode='numeric'")+inp("descripcion","Descripción",x.descripcion,"Opcional","col-6 col-md-3")+
  inp("vtoDebio","Vto que debió salir",x.vtoDebio,"DD/MM/AA","col-6 col-md-2"," maxlength='10'")+inp("vtoSalio","Vto que salió",x.vtoSalio,"DD/MM/AA","col-6 col-md-2"," maxlength='10'")+
  inp("cantidad","Bultos",x.cantidad,"Opcional","col-4 col-md-1"," inputmode='numeric'")+(id?"":inp("observacion","Comentario","","Opcional","col-8 col-md-2"))+
  "</div><div class='d-flex gap-2 mt-2'><button type='button' class='btn btn-sm fw-bold text-white' style='background:#7b1e3a' data-f='ok'>💾 Guardar</button><button type='button' class='btn btn-outline-secondary btn-sm' data-f='no'>Cancelar</button></div>";
 f.classList.remove("d-none");
 const q=function(k){return f.querySelector("[data-f='"+k+"']");};
 ["vtoDebio","vtoSalio"].forEach(function(k){q(k).oninput=function(){let d=this.value.replace(/\D/g,"").slice(0,8);if(d.length>4)d=d.slice(0,2)+"/"+d.slice(2,4)+"/"+d.slice(4);else if(d.length>2)d=d.slice(0,2)+"/"+d.slice(2);this.value=d;};});
 q("no").onclick=kfefoCerrarForm_;
 q("ok").onclick=async function(){
  const req={ctx:kfefoCtx_(),id:id||"",deposito:kfefoDep_(),anio:kfefoAnio_(),semana:semana};
  ["codigo","descripcion","vtoDebio","vtoSalio","cantidad","observacion"].forEach(function(k){req[k]=String((q(k)||{}).value||"").trim();});
  if(!req.codigo||!req.vtoDebio||!req.vtoSalio){alert("Completá código, vencimiento que debió salir y vencimiento que salió.");return;}
  this.disabled=true;kfefoEstado_("Guardando detalle...","light");
  try{const r=await kfefoRun_("kpiFefoGuardarDetalleApp",req);kfefoAplicarRespuesta_(r);kfefoCerrarForm_();}
  catch(e){kfefoEstado_(e&&e.message||String(e),"danger");this.disabled=false;}
 };
 f.scrollIntoView({behavior:"smooth",block:"center"});q("codigo").focus();
}

async function kfefoBorrarDetalle_(id){
 if(!await t24Conf_("¿Borrar este error del detalle?"))return;
 kfefoEstado_("Borrando...","light");
 try{const r=await kfefoRun_("kpiFefoGuardarDetalleApp",{ctx:kfefoCtx_(),id:id,borrar:true});kfefoAplicarRespuesta_(r);}
 catch(e){kfefoEstado_(e&&e.message||String(e),"danger");}
}

async function kfefoPublicar_(semana){
 const dep=kfefoDep_(),p=kfefoPanel_(),w=p&&(p.semanas||[])[semana-1];
 if(w&&Number(w.porcentaje)>0&&!(w.detalle||[]).length&&!await t24Conf_("La semana "+semana+" tiene error pero no tiene detalle cargado. ¿Publicar igual?"))return;
 const txt="Se va a publicar FEFO semana "+semana+" de "+dep+". Les aparece a todos los dispositivos de "+dep+" (y a ADMIN). ¿Publicar?";
 const ok=typeof t24Confirmar==="function"?await t24Confirmar(txt):await t24Conf_(txt);if(!ok)return;
 kfefoEstado_("Publicando...","light");
 try{const r=await kfefoRun_("kpiFefoPublicarApp",{ctx:kfefoCtx_(),deposito:dep,anio:kfefoAnio_(),semana:semana});if(!r||r.status!=="OK")throw new Error(r&&r.message||"No se pudo publicar.");kfefoEstado_(r.message,"success");if(typeof KNOT_!=="undefined"){KNOT_.rev=null;if(typeof knotCargar_==="function")knotCargar_(true);}}
 catch(e){kfefoEstado_(e&&e.message||String(e),"danger");}
}

async function kfefoExcel_(){
 const b=kfefoEl_("btnKfefoExcel");b.disabled=true;kfefoEstado_("Armando el Excel del año...","light");
 try{
  const r=await kfefoRun_("kpiFefoExcelApp",{ctx:kfefoCtx_(),anio:kfefoAnio_(),deposito:kfefoDep_()});
  if(!r||r.status!=="OK")throw new Error(r&&r.message||"No se pudo generar.");
  const bin=atob(r.base64),arr=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);
  const url=URL.createObjectURL(new Blob([arr],{type:r.mimeType})),a=document.createElement("a");a.href=url;a.download=r.nombreArchivo;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},3000);
  kfefoEstado_("Excel descargado: "+r.nombreArchivo,"success");
 }catch(e){kfefoEstado_(e&&e.message||String(e),"danger");}
 finally{b.disabled=false;}
}

// Accesos: KXMIL, KPI Confiabilidad y FEFO (carga) solo ADMIN. KPI's (gráficos) ADMIN + MARCELO + ANDRES.
// Se aplica sobre usuarioPuede, así vale para el menú, la barra lateral y la navegación.
function kpermNorm_(s){return String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").trim().toUpperCase();}
function kpermVeKpis_(){if(kfefoAdmin_())return true;const u=window.usuarioActivo||{};return[u.clave,u.usuario,u.nombre].map(kpermNorm_).some(function(x){return x.indexOf("MARCELO")===0||x.indexOf("ANDRES")===0;});}
function kpermInstalar_(){
 if(typeof window.usuarioPuede!=="function"||window.usuarioPuede.__kperm)return;
 const o=window.usuarioPuede;
 const w=function(permiso){const p=String(permiso||"").toUpperCase();if(p==="KXMIL"||p==="KPI_CONFIABILIDAD")return kfefoAdmin_();if(p==="KPIS")return kpermVeKpis_();return o.apply(this,arguments);};
 w.__kperm=true;window.usuarioPuede=w;
}
(function(){
 const o=window.cambiarSeccion;
 if(typeof o==="function"&&!o.__kperm){const w=function(sec,op){if(false&&String(sec||"")==="fefo-rotacion"&&!kfefoAdmin_()){if(!(op&&op.silencioso))alert("No tenés permiso para abrir este módulo.");return false;}return o.apply(this,arguments);};w.__kperm=true;window.cambiarSeccion=w;}
})();
(function(){
 function enganchar(){
  kpermInstalar_();
  kfefoInstalarMenu_();
  const sec=kfefoInstalarSeccion_();
  if(sec&&!sec.__kfefo){
   sec.__kfefo=true;let activa=false;
   const al=function(){const ahora=sec.classList.contains("activa");if(ahora&&!activa)setTimeout(function(){kfefoCargar_(false);},150);activa=ahora;};
   new MutationObserver(al).observe(sec,{attributes:true,attributeFilter:["class"]});al();
  }
 }
 enganchar();
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",enganchar);
 window.addEventListener("load",enganchar);
})();

