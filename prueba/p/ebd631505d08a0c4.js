
// kpi-kxmil-cmq — KXMIL según CMQ dentro del menú KXMIL.
// · Tarjeta propia debajo de los gráficos SAP: gráfico anual con el límite, comparativo por años y detalle por mes.
// · ADMIN carga / corrige el dato mensual que informa CMQ (valor vacío = borrar el mes).
// · Local-first: muestra lo guardado en el dispositivo y consulta al servidor solo al entrar si pasaron 20 min,
//   al cambiar filtros sin datos guardados, con el botón Actualizar del KXMIL o después de guardar.
// · El menú KPI's toma este mismo dato (consultarPanelKxmilCmqWeb) en lugar del KXMIL SAP.

const KCMQ_={panel:null,clave:"",charts:{},cargando:false};
const KCMQ_TTL_=20*60*1000;

function kcmqEsc_(s){return String(s===null||s===undefined?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function kcmqNum_(v,d){if(v===""||v===null||v===undefined||isNaN(Number(v)))return"-";return Number(v).toLocaleString("es-AR",{minimumFractionDigits:d===undefined?3:d,maximumFractionDigits:d===undefined?4:d});}
function kcmqFiltros_(){
 const g=function(id,def){const el=document.getElementById(id);return el&&el.value?el.value:def;};
 return{deposito:g("kxmilDeposito","CAMPANA"),anio:Number(g("kxmilAnio",new Date().getFullYear())),cantidadAnios:Number(g("kxmilCantidadAnios",2))};
}
function kcmqClave_(f){return[f.deposito,f.anio,f.cantidadAnios].join("|");}
function kcmqCacheLeer_(clave){try{const o=JSON.parse(localStorage.getItem("T24_KXMIL_CMQ_"+clave)||"null");return o&&o.panel?o:null;}catch(e){return null;}}
function kcmqCacheGuardar_(clave,panel){try{localStorage.setItem("T24_KXMIL_CMQ_"+clave,JSON.stringify({ts:Date.now(),panel:panel}));}catch(e){}}
function kcmqAdmin_(){return typeof kresAdmin_==="function"?kresAdmin_():false;}
function kcmqRun_(fn,req){
 if(typeof kresRun_==="function")return kresRun_(fn,req);
 return new Promise(function(ok,mal){if(typeof google==="undefined"||!google.script||!google.script.run){mal(new Error("Necesitás conexión."));return;}google.script.run.withSuccessHandler(ok).withFailureHandler(mal)[fn](req);});
}
function kcmqCtx_(){return typeof kresCtx_==="function"?kresCtx_():(typeof t24ContextoSesionDispositivo_==="function"?t24ContextoSesionDispositivo_():null);}
function kcmqEstado_(msg,tipo){const e=document.getElementById("kcmqEstado");if(!e)return;if(!msg){e.className="d-none";e.textContent="";return;}e.className="alert alert-"+(tipo||"light")+" border small py-2 mb-2";e.textContent=msg;}

function kcmqInstalar_(){
 if(document.getElementById("kcmqCard"))return document.getElementById("kcmqCard");
 const ref=document.getElementById("kxmilGraficoComparativo");
 const anclaje=ref?ref.closest(".card"):null;
 const modulo=document.getElementById("kxmilModulo")||document.getElementById("sec-kxmil");
 if(!modulo)return null;
 const card=document.createElement("div");
 card.id="kcmqCard";card.className="card shadow-sm border-0 mb-3";
 card.innerHTML=
  "<div class='card-header py-2 d-flex flex-wrap justify-content-between align-items-center gap-2' style='background:#7b1e3a;color:#fff'>"+
   "<strong>🍺 KXMIL según CMQ</strong><small id='kcmqTitulo'>-</small></div>"+
  "<div class='card-body'>"+
   "<div class='small text-muted mb-2'>Dato mensual informado por CMQ, comparado contra el límite del depósito. Es el KXMIL que muestra el menú KPI's.</div>"+
   "<div id='kcmqEstado' class='d-none'></div>"+
   "<div class='row g-2 mb-3'>"+
    "<div class='col-6 col-lg-3'><div class='border rounded p-2 bg-light h-100'><small class='text-muted'>Último mes</small><div class='fs-5 fw-bold' id='kcmqUltimo'>-</div><small class='text-muted' id='kcmqUltimoDet'></small></div></div>"+
    "<div class='col-6 col-lg-3'><div class='border rounded p-2 bg-light h-100'><small class='text-muted'>Promedio del año</small><div class='fs-5 fw-bold' id='kcmqPromedio'>-</div></div></div>"+
    "<div class='col-6 col-lg-3'><div class='border rounded p-2 bg-light h-100'><small class='text-muted'>Límite</small><div class='fs-5 fw-bold text-primary' id='kcmqLimite'>-</div><small class='text-muted' id='kcmqMargen'></small></div></div>"+
    "<div class='col-6 col-lg-3'><div class='border rounded p-2 bg-light h-100'><small class='text-muted'>Meses OK / excedidos</small><div class='fs-5 fw-bold'><span class='text-success' id='kcmqOk'>-</span> / <span class='text-danger' id='kcmqExc'>-</span></div></div></div>"+
   "</div>"+
   "<div id='kcmqForm' class='border rounded p-2 mb-3 d-none' style='background:#fdf3f6'>"+
    "<div class='fw-bold small mb-2'>✍️ Cargar dato CMQ (solo ADMIN)</div>"+
    "<div class='row g-2 align-items-end'>"+
     "<div class='col-6 col-md-2'><label class='form-label small fw-bold mb-0'>Año</label><input id='kcmqAnio' type='number' min='2023' max='2100' class='form-control form-control-sm'></div>"+
     "<div class='col-6 col-md-2'><label class='form-label small fw-bold mb-0'>Mes</label><select id='kcmqMes' class='form-select form-select-sm'></select></div>"+
     "<div class='col-6 col-md-2'><label class='form-label small fw-bold mb-0'>KXMIL CMQ (%)</label><input id='kcmqValor' type='text' inputmode='decimal' class='form-control form-control-sm' placeholder='Ej: 0,035'></div>"+
     "<div class='col-6 col-md-4'><label class='form-label small fw-bold mb-0'>Observación</label><input id='kcmqObs' type='text' maxlength='300' class='form-control form-control-sm' placeholder='Opcional'></div>"+
     "<div class='col-12 col-md-2'><button id='btnKcmqGuardar' type='button' class='btn btn-sm fw-bold w-100 text-white' style='background:#7b1e3a' onclick='kcmqGuardar_()'>💾 Guardar</button></div>"+
    "</div>"+
    "<div class='form-text'>Cargalo en porcentaje, igual que el límite (Campana 0,04% · Escobar 2 0,06%). Dejá el valor vacío y guardá para borrar ese mes.</div>"+
   "</div>"+
   "<div class='fw-bold small mb-1'>Gráfico anual</div>"+
   "<div style='position:relative;width:100%;height:340px' class='mb-3'><canvas id='kcmqGraficoAnual'></canvas></div>"+
   "<div class='fw-bold small mb-1'>Evolución comparativa</div>"+
   "<div style='position:relative;width:100%;height:340px' class='mb-3'><canvas id='kcmqGraficoComparativo'></canvas></div>"+
   "<div class='table-responsive'><table class='table table-sm table-hover align-middle mb-0'><thead class='table-light'><tr><th>Mes</th><th class='text-end'>KXMIL CMQ</th><th class='text-end'>Límite</th><th class='text-end' title='Puntos porcentuales que faltan para llegar al límite'>Margen al límite</th><th class='text-center'>Estado</th><th>Observación</th><th></th></tr></thead><tbody id='kcmqTabla'><tr><td colspan='7' class='text-center text-muted py-3'>Sin datos.</td></tr></tbody></table></div>"+
   "<div class='small text-muted mt-2'><b>pp = puntos porcentuales:</b> la diferencia directa entre dos porcentajes. Ej.: si el límite es 0,040% y el mes dio 0,023%, quedó <b>0,017 pp bajo el límite</b>.</div>"+
  "</div>";
 if(anclaje&&anclaje.parentNode)anclaje.parentNode.insertBefore(card,anclaje.nextSibling);else modulo.appendChild(card);
 const mes=document.getElementById("kcmqMes");
 ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"].forEach(function(n,i){const o=document.createElement("option");o.value=String(i+1);o.textContent=n;mes.appendChild(o);});
 const hoy=new Date(),prev=new Date(hoy.getFullYear(),hoy.getMonth()-1,1);
 document.getElementById("kcmqAnio").value=String(prev.getFullYear());mes.value=String(prev.getMonth()+1);
 ["kxmilDeposito","kxmilAnio","kxmilCantidadAnios"].forEach(function(id){const el=document.getElementById(id);if(el&&!el.__kcmq){el.__kcmq=true;el.addEventListener("change",function(){kcmqCargar_(false);});}});
 return card;
}

async function kcmqCargar_(forzar){
 if(!kcmqInstalar_())return;
 document.getElementById("kcmqForm").classList.toggle("d-none",!kcmqAdmin_());
 const f=kcmqFiltros_(),clave=kcmqClave_(f),cache=kcmqCacheLeer_(clave);
 if(cache){KCMQ_.panel=cache.panel;KCMQ_.clave=clave;kcmqRender_();}
 else{KCMQ_.panel=null;kcmqRender_();}
 const viejo=!cache||(Date.now()-Number(cache.ts||0))>KCMQ_TTL_;
 if(!forzar&&!viejo)return;
 if(KCMQ_.cargando)return;
 if(typeof navigator!=="undefined"&&navigator.onLine===false){if(!cache)kcmqEstado_("Sin conexión: no hay datos CMQ guardados en este dispositivo.","warning");return;}
 KCMQ_.cargando=true;if(!cache)kcmqEstado_("Consultando KXMIL CMQ...","light");
 try{
  const r=await kcmqRun_("kxmilCmqPanelApp",{ctx:kcmqCtx_(),deposito:f.deposito,anio:f.anio,cantidadAnios:f.cantidadAnios});
  if(!r||r.status!=="OK")throw new Error(r&&r.message||"No se pudo consultar.");
  kcmqCacheGuardar_(clave,r);
  if(kcmqClave_(kcmqFiltros_())===clave){KCMQ_.panel=r;KCMQ_.clave=clave;kcmqEstado_("");kcmqRender_();}
 }catch(e){kcmqEstado_("KXMIL CMQ: "+(e&&e.message||e),cache?"warning":"danger");}
 finally{KCMQ_.cargando=false;}
}

function kcmqRender_(){
 const p=KCMQ_.panel,f=kcmqFiltros_();
 const set=function(id,v){const e=document.getElementById(id);if(e)e.textContent=v;};
 set("kcmqTitulo",f.deposito+" · "+f.anio);
 if(!p){["kcmqUltimo","kcmqPromedio","kcmqLimite","kcmqOk","kcmqExc"].forEach(function(id){set(id,"-");});set("kcmqUltimoDet","");set("kcmqMargen","");kcmqChart_("anual",null);kcmqChart_("comp",null);const tb=document.getElementById("kcmqTabla");if(tb)tb.innerHTML="<tr><td colspan='7' class='text-center text-muted py-3'>Sin datos.</td></tr>";return;}
 const r=p.resumen||{},lim=Number(p.limitePorcentaje||0);
 set("kcmqUltimo",r.ultimoKxmilPorcentaje!==""&&r.ultimoKxmilPorcentaje!==undefined?kcmqNum_(r.ultimoKxmilPorcentaje)+"%":"SIN DATO");
 set("kcmqUltimoDet",r.ultimoMesNombre?String(r.ultimoMesNombre)+" · "+(r.ultimoEstado==="OK"?"dentro del límite":"supera el límite"):"");
 const ue=document.getElementById("kcmqUltimo");if(ue)ue.className="fs-5 fw-bold "+(r.ultimoEstado==="OK"?"text-success":r.ultimoEstado==="EXCEDE"?"text-danger":"");
 set("kcmqPromedio",r.promedioPorcentaje!==""&&r.promedioPorcentaje!==undefined?kcmqNum_(r.promedioPorcentaje)+"%":"-");
 set("kcmqLimite",kcmqNum_(lim,2)+"%");set("kcmqMargen",r.ultimoKxmilPorcentaje!==""&&r.ultimoKxmilPorcentaje!==undefined?"Último mes: "+kcmqNum_(Math.abs(lim-Number(r.ultimoKxmilPorcentaje)))+" pp "+(lim>=Number(r.ultimoKxmilPorcentaje)?"bajo":"sobre")+" el límite":"");set("kcmqOk",String(r.mesesOk||0));set("kcmqExc",String(r.mesesExcedidos||0));
 const serie=(p.series||{})[String(p.anio)]||[];
 const tb=document.getElementById("kcmqTabla"),adm=kcmqAdmin_();
 const filas=serie.filter(function(x){return x.kxmilPorcentaje!=="";});
 tb.innerHTML=filas.length?filas.map(function(x){
  const v=Number(x.kxmilPorcentaje),ok=v<=lim,m=lim-v;
  return "<tr class='"+(ok?"":"table-danger")+"'><td><b>"+kcmqEsc_(x.mesNombre)+"</b><br><small class='text-muted'>"+kcmqEsc_(x.fechaRegistro?("Cargado "+x.fechaRegistro+(x.usuario?" · "+x.usuario:"")):"")+"</small></td>"+
   "<td class='text-end fw-bold'>"+kcmqNum_(v)+"%</td><td class='text-end'>"+kcmqNum_(lim,2)+"%</td><td class='text-end "+(m>=0?"text-success":"text-danger")+"'>"+kcmqNum_(Math.abs(m))+" pp "+(m>=0?"bajo":"sobre")+" el límite</td>"+
   "<td class='text-center'><span class='badge "+(ok?"bg-success":"bg-danger")+"'>"+(ok?"OK":"EXCEDE")+"</span></td><td class='small'>"+kcmqEsc_(x.observacion||"")+"</td>"+
   "<td>"+(adm?"<button type='button' class='btn btn-outline-secondary btn-sm py-0' onclick='kcmqEditar_("+Number(x.anio)+","+Number(x.mes)+")'>✏️</button>":"")+"</td></tr>";
 }).join(""):"<tr><td colspan='7' class='text-center text-muted py-3'>Todavía no hay datos CMQ cargados para "+kcmqEsc_(p.deposito)+" "+kcmqEsc_(p.anio)+".</td></tr>";
 kcmqChart_("anual",p);kcmqChart_("comp",p);
}

function kcmqChart_(tipo,p){
 const id=tipo==="anual"?"kcmqGraficoAnual":"kcmqGraficoComparativo",cv=document.getElementById(id);
 if(KCMQ_.charts[tipo]){try{KCMQ_.charts[tipo].destroy();}catch(e){}KCMQ_.charts[tipo]=null;}
 if(!cv||!p||typeof Chart==="undefined")return;
 if(typeof kxmilRegistrarPlugin==="function")try{kxmilRegistrarPlugin();}catch(e){}
 const lim=Number(p.limitePorcentaje||0),labels=(p.meses||[]).map(function(m){return String(m).slice(0,3);});
 const val=function(x){return x&&x.kxmilPorcentaje!==""&&x.kxmilPorcentaje!==null&&x.kxmilPorcentaje!==undefined?Number(x.kxmilPorcentaje):null;};
 const todos=[];Object.keys(p.series||{}).forEach(function(a){(p.series[a]||[]).forEach(function(x){const v=val(x);if(v!==null)todos.push(v);});});
 const max=Math.max.apply(null,todos.concat([lim,0.01]))*1.3;
 const lineaLim={type:"line",label:"Límite "+kcmqNum_(lim,2)+"%",data:new Array(12).fill(lim),borderColor:"rgb(13,110,253)",borderDash:[6,4],borderWidth:2,pointRadius:0,fill:false,order:1,mostrarNumero:false};
 const opciones={responsive:true,maintainAspectRatio:false,plugins:{legend:{position:"bottom"},tooltip:{callbacks:{label:function(c){return c.dataset.label+": "+(c.raw===null?"sin dato":kcmqNum_(c.raw)+"%");}}}},scales:{y:{min:0,max:max,ticks:{callback:function(v){return kcmqNum_(v,2)+"%";}}}}};
 let cfg;
 if(tipo==="anual"){
  const vals=((p.series||{})[String(p.anio)]||[]).map(val);
  cfg={type:"bar",data:{labels:labels,datasets:[{label:"KXMIL CMQ "+p.anio,data:vals,backgroundColor:vals.map(function(v){return v===null?"rgba(108,117,125,.25)":v<=lim?"rgba(25,135,84,.75)":"rgba(220,53,69,.75)";}),borderColor:vals.map(function(v){return v===null?"rgba(108,117,125,.45)":v<=lim?"rgb(25,135,84)":"rgb(220,53,69)";}),borderWidth:1,borderRadius:5,order:2},lineaLim]},options:opciones};
 }else{
  const colores=["#9ca3af","#f59e0b","#7b1e3a"];
  const ds=(p.anios||[]).map(function(a,i){const c=colores[colores.length-(p.anios.length-i)]||"#7b1e3a";return{type:"line",label:String(a),data:((p.series||{})[String(a)]||[]).map(val),borderColor:c,backgroundColor:c,tension:.25,spanGaps:true,pointRadius:4,borderWidth:Number(a)===Number(p.anio)?3:2,fill:false,order:2};});
  ds.push(lineaLim);
  cfg={type:"line",data:{labels:labels,datasets:ds},options:opciones};
 }
 KCMQ_.charts[tipo]=new Chart(cv,cfg);
}

function kcmqEditar_(anio,mes){
 const p=KCMQ_.panel;if(!p)return;
 const x=((p.series||{})[String(anio)]||[]).find(function(r){return Number(r.mes)===Number(mes);})||{};
 document.getElementById("kcmqAnio").value=String(anio);document.getElementById("kcmqMes").value=String(mes);
 document.getElementById("kcmqValor").value=x.kxmilPorcentaje!==""&&x.kxmilPorcentaje!==undefined?String(x.kxmilPorcentaje).replace(".",","):"";
 document.getElementById("kcmqObs").value=x.observacion||"";
 document.getElementById("kcmqValor").focus();
}

async function kcmqGuardar_(){
 if(false&&!kcmqAdmin_()){alert("Solo ADMIN puede cargar el KXMIL de CMQ.");return;}
 const f=kcmqFiltros_(),anio=Number(document.getElementById("kcmqAnio").value),mes=Number(document.getElementById("kcmqMes").value);
 const valor=String(document.getElementById("kcmqValor").value||"").trim(),obs=String(document.getElementById("kcmqObs").value||"").trim();
 if(!anio||anio<2023){alert("Año inválido.");return;}
 if(!valor&&!await t24Conf_("El valor está vacío: se va a borrar el KXMIL CMQ de ese mes en "+f.deposito+". ¿Continuar?"))return;
 const n=Number(valor.replace(/%/g,"").replace(/\./g,"").replace(",","."));
 const nn=valor.indexOf(",")===-1?Number(valor.replace(/%/g,"")):n;
 if(valor&&(isNaN(nn)||nn<0||nn>5)){alert("Valor inválido. Cargalo en %, por ejemplo 0,035.");return;}
 if(valor&&nn>1&&!await t24Conf_("Cargaste "+valor+"%. El límite es "+(f.deposito==="CAMPANA"?"0,04%":"0,06%")+". ¿Seguro que el valor es correcto?"))return;
 const b=document.getElementById("btnKcmqGuardar");b.disabled=true;kcmqEstado_("Guardando...","light");
 try{
  const r=await kcmqRun_("kxmilCmqGuardarApp",{ctx:kcmqCtx_(),deposito:f.deposito,anio:anio,mes:mes,valor:valor,observacion:obs,anioVista:f.anio,cantidadAnios:f.cantidadAnios});
  if(!r||r.status!=="OK")throw new Error(r&&r.message||"No se pudo guardar.");
  // Los datos cambiaron: se borran las copias locales de ese depósito y se refresca la vista.
  try{Object.keys(localStorage).forEach(function(k){if(k.indexOf("T24_KXMIL_CMQ_"+f.deposito+"|")===0)localStorage.removeItem(k);});}catch(e){}
  if(r.panel&&r.panel.status==="OK"){const c=kcmqClave_(f);kcmqCacheGuardar_(c,r.panel);KCMQ_.panel=r.panel;KCMQ_.clave=c;kcmqRender_();}
  if(typeof T24_KPIS_CACHE_!=="undefined"&&T24_KPIS_CACHE_)try{T24_KPIS_CACHE_.kxmil=null;}catch(e){}
  document.getElementById("kcmqValor").value="";document.getElementById("kcmqObs").value="";
  kcmqEstado_(r.message,"success");
 }catch(e){kcmqEstado_(e&&e.message||String(e),"danger");}
 finally{b.disabled=false;}
}

(function(){
 function enganchar(){
  const sec=document.getElementById("sec-kxmil");
  if(sec&&!sec.__kcmq){
   sec.__kcmq=true;let activa=false;
   const al=function(){const ahora=sec.classList.contains("activa");if(ahora&&!activa)setTimeout(function(){kcmqCargar_(false);},200);activa=ahora;};
   new MutationObserver(al).observe(sec,{attributes:true,attributeFilter:["class"]});al();
  }
  // El botón Actualizar del KXMIL (kxmilCargar(true)) también trae el dato CMQ del servidor.
  if(typeof window.kxmilCargar==="function"&&!window.kxmilCargar.__kcmq){
   const o=window.kxmilCargar;const w=function(forzar){const s=o.apply(this,arguments);try{kcmqCargar_(forzar===true);}catch(e){}return s;};w.__kcmq=true;window.kxmilCargar=w;
  }
 }
 enganchar();
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",enganchar);
 window.addEventListener("load",enganchar);
})();

