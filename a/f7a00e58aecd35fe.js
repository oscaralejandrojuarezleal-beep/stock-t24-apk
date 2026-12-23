
// kpi-resultados-notificaciones — Resultados del mes (Confiabilidad + roturas + KXMIL) y notificaciones.
// · Panel "📣 Resultados del mes" dentro de Confiabilidad y de KXMIL: muestra el mes, compara con el anterior
//   y deja bajar PDF / imagen o compartir por WhatsApp. ADMIN tiene "Publicar resultados".
// · Al publicar, la sincronización global avisa (solo un número de revisión) y cada dispositivo del depósito
//   muestra el aviso: Ver ahora / Ver después. Ver después deja la campanita 📣; al abrirla queda leída.
// · "📣 Notificaciones" (menú y panel) lista las anteriores para volver a verlas.
// · También muestra las notificaciones semanales de FEFO (errores de rotación): kfefoNotifHtml_.
var KRES_={cache:{},cargando:{}};
var KNOT_={rev:null,items:[],cargando:false,abierta:"",ultimaCarga:0};

function kresEsc_(v){return String(v===null||v===undefined?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");}
function kresNum_(v,d){if(v===null||v===undefined||v===""||isNaN(Number(v)))return"-";return Number(v).toLocaleString("es-AR",{minimumFractionDigits:d,maximumFractionDigits:d});}
function kresCap_(t){t=String(t||"").toLowerCase();return t.charAt(0).toUpperCase()+t.slice(1);}
function kresCtx_(){return typeof t24ContextoSesionDispositivo_==="function"?t24ContextoSesionDispositivo_():null;}
function kresAdmin_(){try{if(typeof usuarioEsAdmin_==="function")return !!usuarioEsAdmin_();}catch(e){}const u=window.usuarioActivo||{};return String(u.clave||u.usuario||"").toUpperCase()==="ADMIN"||String(u.rol||"").toUpperCase()==="ADMIN";}
function kresUsuario_(){const u=window.usuarioActivo||{};return String(u.usuario||u.clave||u.nombre||"").trim().toUpperCase();}
function kresDepActivo_(){const d=String(typeof obtenerDepositoActivo==="function"?obtenerDepositoActivo():"").trim().toUpperCase();return d==="ESCOBAR 2"?"ESCOBAR 2":"CAMPANA";}
function kresLS_(k,v){try{if(v===undefined){const x=localStorage.getItem(k);return x?JSON.parse(x):null;}localStorage.setItem(k,JSON.stringify(v));}catch(e){return null;}}
function kresRun_(fn,req){return new Promise(function(ok,mal){if(typeof google==="undefined"||!google.script||!google.script.run){mal(new Error("Necesitás conexión."));return;}google.script.run.withSuccessHandler(ok).withFailureHandler(mal)[fn](req);});}

// ---------------------------------------------------------------- tarjeta de resultados (pantalla, imagen y PDF)

function kresFlecha_(act,ant,menorMejor){
 if(act===null||ant===null||act===undefined||ant===undefined)return"<span style='color:#6b7280'>sin dato anterior</span>";
 const d=act-ant;if(Math.abs(d)<1e-9)return"<span style='color:#6b7280'>= igual que el mes anterior</span>";
 const mejora=menorMejor?d<0:d>0;return"<span style='color:"+(mejora?"#15803d":"#b91c1c")+";font-weight:800'>"+(d>0?"▲":"▼")+" "+(mejora?"mejora":"empeora")+"</span>";
}

function kresHtml_(x){
 if(!x)return"";
 if(x.tipo==="FEFO")return kfefoNotifHtml_(x);
 const c=x.confiabilidad||{},k=x.kxmil||{},r=x.roturas||{},t=x.textos||{},ant=kresCap_(x.mesAntNombre);
 const caja=function(titulo,color,valor,detalle,comp){return"<div style='background:#fff;border:1px solid #d7dee7;border-top:6px solid "+color+";border-radius:14px;padding:14px 16px;'><div style='font-size:12px;font-weight:800;letter-spacing:.5px;color:#5b6777'>"+titulo+"</div><div style='font-size:28px;font-weight:900;color:#111827;margin-top:4px;line-height:1.1'>"+valor+"</div><div style='font-size:13px;color:#4b5563;margin-top:6px'>"+detalle+"</div><div style='font-size:13px;margin-top:6px'>"+comp+"</div></div>";};
 const okConf=c.valor!==null&&c.objetivo!==null?(c.valor>=c.objetivo?"<b style='color:#15803d'>cumple objetivo</b>":"<b style='color:#b91c1c'>bajo objetivo</b>"):"";
 const inc=x.incluir||null,verC=!inc||!!inc.confiabilidad,verK=!inc||!!inc.kxmil,verR=!inc||!!inc.roturas;
 const okKx=k.valor!==null&&k.limite!==null?(k.valor<=k.limite?"<b style='color:#15803d'>dentro del límite</b>":"<b style='color:#b91c1c'>supera el límite</b>"):"";
 return"<div style='font-family:Arial,Helvetica,sans-serif;color:#111827'>"+
  "<div style='background:linear-gradient(135deg,#17324d,#244f78);color:#fff;border-radius:16px;padding:16px 20px;'><div style='font-size:12px;letter-spacing:1px;opacity:.85;font-weight:700'>T24 LOGÍSTICA · RESULTADOS DEL MES</div><div style='font-size:24px;font-weight:900;margin-top:4px'>"+kresEsc_(kresCap_(x.mesNombre)+" "+x.anio)+" · "+kresEsc_(x.deposito)+"</div><div style='font-size:13px;margin-top:4px;opacity:.95'>Comparado con "+kresEsc_(ant+" "+x.anioAnt)+(verC&&c.fechaInventario?" · Inventario "+kresEsc_(c.fechaInventario):"")+"</div></div>"+
  "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-top:12px'>"+
   (!verC?"":caja("CONFIABILIDAD DE INVENTARIO","#2f855a",c.valor!==null?kresNum_(c.valor,2)+"%":"SIN DATO",(c.objetivo!==null?"Objetivo "+kresNum_(c.objetivo,2)+"% · ":"")+okConf,(c.anterior!==null?ant+": "+kresNum_(c.anterior,2)+"% · ":"")+kresFlecha_(c.valor,c.anterior,false)))+
   (!verR?"":caja("ROTURAS OPERATIVAS","#c05621",r.operativa!==null?kresNum_(r.operativa,0)+" bultos":"SIN DATO",r.salidas?"Salidas "+kresNum_(r.salidas,0)+" bultos":"",(r.operativaAnt!==null?ant+": "+kresNum_(r.operativaAnt,0)+" · ":"")+kresFlecha_(r.operativa,r.operativaAnt,true)))+
   (!verR?"":caja("ROTURAS DE ESTIBA","#b7791f",r.estiba!==null?kresNum_(r.estiba,0)+" bultos":"SIN DATO",r.total!==null?"Total roturas "+kresNum_(r.total,0)+" bultos":"",(r.estibaAnt!==null?ant+": "+kresNum_(r.estibaAnt,0)+" · ":"")+kresFlecha_(r.estiba,r.estibaAnt,true)))+
   (!verK?"":caja("KXMIL","#2b6cb0",k.valor!==null?kresNum_(k.valor,4)+"%":"SIN DATO",(k.limite!==null?"Límite "+kresNum_(k.limite,4)+"% · ":"")+okKx,(k.anterior!==null?ant+": "+kresNum_(k.anterior,4)+"% · ":"")+kresFlecha_(k.valor,k.anterior,true)))+
  "</div>"+
  "<div style='background:#fff;border:1px solid #dbe3ec;border-radius:14px;padding:14px 16px;margin-top:12px;font-size:14px;line-height:1.55;color:#374151'>"+
   (verC?"<div style='margin-bottom:8px'><b>Confiabilidad de inventario.</b> "+kresEsc_(t.confiabilidad||"")+"</div>":"")+
   (verR?"<div style='margin-bottom:8px'><b>Roturas.</b> "+kresEsc_(t.roturas||"")+"</div>":"")+
   (verK?"<div><b>KXMIL.</b> "+kresEsc_(t.kxmil||"")+"</div>":"")+
  "</div>"+kresNotaPp_()+"</div>";
}

function kresNotaPp_(){return"<div style='font-size:11px;color:#6b7280;margin-top:8px'><b>p.p. (puntos porcentuales):</b> es la diferencia directa entre dos porcentajes. Ejemplo: pasar de 99,90% a 99,95% es una mejora de 0,05 p.p.</div>";}

// Notificación semanal de FEFO (errores de rotación). x viene de kfefoResumenSemana_ (servidor).
function kfefoNotifHtml_(x){
 const n=function(v,d){return kresNum_(v,d===undefined?2:d);},lim=Number(x.limite||2),ok=Number(x.acumulado)<=lim,err=Number(x.porcentaje)>0;
 const caja=function(titulo,color,valor,detalle){return"<div style='background:#fff;border:1px solid #d7dee7;border-top:6px solid "+color+";border-radius:14px;padding:14px 16px;'><div style='font-size:12px;font-weight:800;letter-spacing:.5px;color:#5b6777'>"+titulo+"</div><div style='font-size:28px;font-weight:900;color:#111827;margin-top:4px;line-height:1.1'>"+valor+"</div><div style='font-size:13px;color:#4b5563;margin-top:6px'>"+detalle+"</div></div>";};
 const serie=Array.isArray(x.serie)?x.serie:[],max=Math.max.apply(null,serie.map(function(p){return Number(p.v)||0;}).concat([lim,1]));
 const barras=serie.length?"<div style='background:#fff;border:1px solid #dbe3ec;border-radius:14px;padding:12px 14px;margin-top:12px'><div style='font-size:12px;font-weight:800;color:#5b6777;margin-bottom:6px'>ERROR POR SEMANA EN EL AÑO (la línea punteada es el límite "+n(lim)+"% del acumulado)</div><div style='position:relative;display:flex;align-items:flex-end;gap:2px;height:110px;border-bottom:1px solid #9ca3af'>"+
  "<div style='position:absolute;left:0;right:0;bottom:"+(lim/max*100)+"%;border-top:2px dashed #2563eb'></div>"+
  serie.map(function(p){const v=p.v===""||p.v===null?null:Number(p.v),h=v===null?0:Math.max(v/max*100,v>0?3:1),c=v===null?"#e5e7eb":v>0?(p.s===x.semana?"#b91c1c":"#f59e0b"):"#86efac";return"<div title='Semana "+p.s+"' style='flex:1;height:"+h+"%;background:"+c+";border-radius:2px 2px 0 0'></div>";}).join("")+
  "</div><div style='display:flex;justify-content:space-between;font-size:10px;color:#6b7280;margin-top:2px'><span>S1</span><span>S"+serie[serie.length-1].s+"</span></div></div>":"";
 const det=(x.detalle||[]).length?"<table style='width:100%;border-collapse:collapse;font-size:13px;margin-top:6px'><thead><tr>"+["Código","Descripción","Debió salir","Salió","Cant.","Observación"].map(function(h){return"<th style='background:#fdf3f6;border:1px solid #e5d3da;padding:5px 7px;text-align:left'>"+h+"</th>";}).join("")+"</tr></thead><tbody>"+x.detalle.map(function(d){return"<tr>"+[d.codigo,d.descripcion,d.vtoDebio,d.vtoSalio,d.cantidad===""?"":n(d.cantidad,0),d.observacion].map(function(c,i){return"<td style='border:1px solid #eee;padding:5px 7px"+(i===2?";color:#15803d;font-weight:700":i===3?";color:#b91c1c;font-weight:700":"")+"'>"+kresEsc_(c)+"</td>";}).join("")+"</tr>";}).join("")+"</tbody></table>":(err?"<div style='font-size:13px;color:#b45309'>Todavía no se cargó el detalle del error.</div>":"");
 return"<div style='font-family:Arial,Helvetica,sans-serif;color:#111827'>"+
  "<div style='background:linear-gradient(135deg,#5b1229,#7b1e3a);color:#fff;border-radius:16px;padding:16px 20px;'><div style='font-size:12px;letter-spacing:1px;opacity:.85;font-weight:700'>T24 LOGÍSTICA · FEFO · ERRORES DE ROTACIÓN</div><div style='font-size:24px;font-weight:900;margin-top:4px'>Semana "+kresEsc_(x.semana)+" "+kresEsc_(x.anio)+" · "+kresEsc_(x.deposito)+"</div><div style='font-size:13px;margin-top:4px;opacity:.95'>"+(err?"Hubo error de rotación esta semana":"Semana sin errores de rotación")+"</div></div>"+
  "<div style='display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-top:12px'>"+
   caja("ERROR DE LA SEMANA",err?"#b91c1c":"#15803d",n(x.porcentaje)+"%",x.anterior?"Semana "+kresEsc_(x.anterior.semana)+": "+n(x.anterior.porcentaje)+"%":"Sin semana anterior para comparar")+
   caja("ACUMULADO DEL AÑO",ok?"#15803d":"#b91c1c",n(x.acumulado)+"%","Límite "+n(lim)+"% · <b style='color:"+(ok?"#15803d":"#b91c1c")+"'>"+(ok?"dentro del límite":"supera el límite")+"</b>")+
   caja("SEMANAS CON ERROR","#b7791f",kresEsc_(x.semanasConError)+" de "+kresEsc_(x.semanasConDato),"Semanas cargadas en el año")+
  "</div>"+barras+
  "<div style='background:#fff;border:1px solid #dbe3ec;border-radius:14px;padding:14px 16px;margin-top:12px;font-size:14px;line-height:1.55;color:#374151'>"+kresEsc_((x.textos&&x.textos.texto)||"")+(err?"<div style='font-weight:800;margin-top:10px;font-size:13px'>Detalle del error</div>"+det:"")+"</div>"+
  "<div style='font-size:11px;color:#6b7280;margin-top:8px'>El límite de "+n(lim)+"% se mide sobre el acumulado del año (promedio de las semanas), no semana a semana: una semana puede dar alto y el año seguir dentro del límite.</div></div>";
}

function kresCargarH2c_(){if(typeof kpisAsegurarHtml2Canvas_==="function")return kpisAsegurarHtml2Canvas_();return new Promise(function(ok,mal){if(window.html2canvas){ok();return;}const s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";s.onload=ok;s.onerror=function(){mal(new Error("No se pudo cargar html2canvas."));};document.head.appendChild(s);});}

async function kresExportar_(x,modo){
 if(!x)return;
 const nombre=x.nombreArchivo||("RESULTADOS_"+String(x.deposito||"").replace(/\s+/g,"_")+"_"+x.anio+"_"+String(x.mes).padStart(2,"0"));
 const cont=document.createElement("div");cont.style.cssText="position:fixed;left:-30000px;top:0;z-index:-1;pointer-events:none;";
 const hoja=document.createElement("div");hoja.style.cssText="width:794px;box-sizing:border-box;padding:28px;background:#eef3f8;";
 hoja.innerHTML=kresHtml_(x)+"<div style='font-family:Arial;font-size:11px;color:#6b7280;margin-top:10px;text-align:right'>Generado "+kresEsc_(new Date().toLocaleString("es-AR"))+"</div>";
 cont.appendChild(hoja);document.body.appendChild(cont);
 try{
  await kresCargarH2c_();
  const canvas=await html2canvas(hoja,{backgroundColor:"#eef3f8",scale:2,useCORS:true,logging:false,width:794,windowWidth:794});
  if(modo==="PDF"){
   if(!window.jspdf||!window.jspdf.jsPDF)throw new Error("No se pudo cargar la librería PDF.");
   const pdf=new window.jspdf.jsPDF({orientation:"portrait",unit:"mm",format:"a4"}),ancho=194,alto=canvas.height*ancho/canvas.width,altoFinal=Math.min(alto,281),anchoFinal=altoFinal===alto?ancho:canvas.width*altoFinal/canvas.height;
   pdf.addImage(canvas.toDataURL("image/jpeg",0.95),"JPEG",(210-anchoFinal)/2,8,anchoFinal,altoFinal,undefined,"FAST");pdf.save(nombre+".pdf");return;
  }
  const blob=await new Promise(function(ok){canvas.toBlob(ok,"image/png");});
  if(modo==="COMPARTIR"){
   const archivo=new File([blob],nombre+".png",{type:"image/png"});
   if(navigator.canShare&&navigator.canShare({files:[archivo]})){try{await navigator.share({files:[archivo],title:x.titulo||"Resultados",text:x.titulo||""});return;}catch(e){if(e&&e.name==="AbortError")return;}}
  }
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=nombre+".png";document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},3000);
 }finally{if(cont.parentNode)cont.parentNode.removeChild(cont);}
}

function kresBotonesExport_(prefijo){return"<button type='button' class='btn btn-outline-danger btn-sm fw-bold' data-kres='PDF'>⬇️ PDF</button><button type='button' class='btn btn-outline-primary btn-sm fw-bold' data-kres='PNG'>🖼️ Imagen</button><button type='button' class='btn btn-outline-success btn-sm fw-bold' data-kres='COMPARTIR'>📲 WhatsApp</button>";}

function kresEngancharExport_(raiz,obtener){raiz.querySelectorAll("[data-kres]").forEach(function(b){b.onclick=async function(){const x=obtener();if(!x){alert("Primero cargá los resultados.");return;}const t=b.textContent;b.disabled=true;b.textContent="...";try{await kresExportar_(x,b.getAttribute("data-kres"));}catch(e){alert("No se pudo generar: "+(e&&e.message||e));}finally{b.disabled=false;b.textContent=t;}};});}

// ---------------------------------------------------------------- panel "Resultados del mes"

function kresPanelInstalar_(clave,destino,abierto,despues){
 if(!destino||document.getElementById("kresPanel_"+clave))return null;
 const p=document.createElement("details");p.id="kresPanel_"+clave;p.className="card shadow-sm border-0 mb-3";if(abierto)p.open=true;
 const admin=kresAdmin_(),dep=kresDepActivo_();
 p.innerHTML="<summary class='card-body py-2 fw-bold' style='cursor:pointer'>📣 Resultados del mes · Confiabilidad de inventario, roturas y KXMIL</summary><div class='card-body pt-0'>"+
  "<div class='row g-2 align-items-end'><div class='col-6 col-md-3'><label class='form-label small fw-bold mb-1'>Depósito</label><select class='form-select form-select-sm' data-k='dep'"+(admin?"":" disabled")+"><option value='CAMPANA'>Campana</option><option value='ESCOBAR 2'>Escobar 2</option></select></div>"+
  "<div class='col-6 col-md-3'><label class='form-label small fw-bold mb-1'>Mes</label><input type='month' class='form-control form-control-sm' data-k='mes'></div>"+
  "<div class='col-12 col-md-6 d-flex flex-wrap gap-1'><button type='button' class='btn btn-primary btn-sm fw-bold' data-k='ver'>🔎 Ver</button><button type='button' class='btn btn-outline-primary btn-sm fw-bold' data-k='recalc' title='Vuelve a calcular el mes con las bases actuales'>♻️ Recalcular</button>"+kresBotonesExport_()+
  "<button type='button' class='btn btn-outline-secondary btn-sm fw-bold' data-k='hist'>🔔 Notificaciones</button>"+(admin?"<button type='button' class='btn btn-warning btn-sm fw-bold' data-k='pubC' data-inc='CONF'>📣 Publicar solo confiabilidad</button><button type='button' class='btn btn-warning btn-sm fw-bold' data-k='pubK' data-inc='KXMIL'>📣 Publicar solo KXMIL</button><button type='button' class='btn btn-warning btn-sm fw-bold' data-k='pubA' data-inc='AMBOS'>📣 Publicar ambos</button>":"")+"</div></div>"+
  "<div class='small mt-2' data-k='estado'></div><div class='mt-2' data-k='cuerpo'></div></div>";
 const ref=despues&&destino.children.length>1?destino.children[1]:destino.firstChild;destino.insertBefore(p,ref);
 const q=function(k){return p.querySelector("[data-k='"+k+"']");};
 q("dep").value=dep;
 q("ver").onclick=function(){kresPanelCargar_(clave,false);};
 const qRec=q("recalc");if(qRec)qRec.onclick=function(){kresPanelCargar_(clave,true);};
 q("dep").onchange=function(){q("mes").value="";kresPanelCargar_(clave,false);};
 q("mes").onchange=function(){kresPanelCargar_(clave,false);};
 q("hist").onclick=function(){knotAbrirLista_();};
 ["pubC","pubK","pubA"].forEach(function(k){const b=q(k);if(b)b.onclick=function(){kresPublicar_(clave,b.getAttribute("data-inc"));};});
 kresEngancharExport_(p,function(){return p.__datos||null;});
 return p;
}

function kresPanelEstado_(p,t,tipo){const e=p&&p.querySelector("[data-k='estado']");if(e){e.className="small mt-2"+(t?" alert alert-"+(tipo||"light")+" border py-1 px-2 mb-0":"");e.textContent=t||"";}}

function kresPanelCargar_(clave,forzar){
 const p=document.getElementById("kresPanel_"+clave);if(!p)return;
 const q=function(k){return p.querySelector("[data-k='"+k+"']");},dep=q("dep").value||kresDepActivo_(),mesTxt=q("mes").value||"";
 const m=mesTxt.match(/^(\d{4})-(\d{2})$/),anio=m?Number(m[1]):new Date().getFullYear(),mes=m?Number(m[2]):0,key=dep+"|"+anio+"|"+mes;
 const pintar=function(x){p.__datos=x;q("cuerpo").innerHTML=kresHtml_(x);kresPubHabilitar_(p,x);if(!q("mes").value&&x.anio&&x.mes)q("mes").value=x.anio+"-"+String(x.mes).padStart(2,"0");KRES_.cache[x.deposito+"|"+x.anio+"|"+x.mes]=x;};
 if(!forzar&&KRES_.cache[key]){kresPanelEstado_(p,"");pintar(KRES_.cache[key]);return;}
 const ctx=kresCtx_();if(!ctx||!ctx.sessionToken){kresPanelEstado_(p,"Falta la sesión. Volvé a ingresar.","danger");return;}
 kresPanelEstado_(p,forzar?"Recalculando el mes con las bases actuales...":"Cargando resultados...","info");
 kresRun_(forzar?"kpiResumenMesRecalcularApp":"kpiResumenMesApp",{ctx:ctx,deposito:dep,anio:anio,mes:mes}).then(function(r){
  if(!r||r.status!=="OK"){kresPanelEstado_(p,r&&r.message||"No se pudieron cargar los resultados.","danger");return;}
  kresPanelEstado_(p,r.tieneDatos?"":"Todavía no hay datos cargados para ese mes.",r.tieneDatos?"light":"warning");pintar(r);
 }).catch(function(e){kresPanelEstado_(p,"Error: "+(e&&e.message||e),"danger");});
}

// Solo deja tocar lo que tiene dato: nunca se publica algo vacío.
function kresPubHabilitar_(p,x){
 const hayC=!!x&&x.confiabilidad&&x.confiabilidad.valor!==null,hayK=!!x&&x.kxmil&&x.kxmil.valor!==null;
 const set=function(k,ok,motivo){const b=p.querySelector("[data-k='"+k+"']");if(!b)return;b.disabled=!ok;b.title=ok?"":motivo;};
 set("pubC",hayC,"No está cargada la confiabilidad de este mes.");
 set("pubK",hayK,"No está cargado el KXMIL CMQ de este mes.");
 set("pubA",hayC&&hayK,"Falta confiabilidad o KXMIL CMQ de este mes.");
}

async function kresPublicar_(clave,incluir){
 const p=document.getElementById("kresPanel_"+clave);if(!p)return;const x=p.__datos;
 if(!x){alert("Primero cargá los resultados del mes.");return;}
 incluir=incluir||"AMBOS";
 const hayC=x.confiabilidad&&x.confiabilidad.valor!==null,hayK=x.kxmil&&x.kxmil.valor!==null,mesTxt=kresCap_(x.mesNombre)+" "+x.anio;
 if((incluir==="CONF"||incluir==="AMBOS")&&!hayC){kresPanelEstado_(p,"No está cargada la confiabilidad de "+mesTxt+". No se publicó nada.","warning");return;}
 if((incluir==="KXMIL"||incluir==="AMBOS")&&!hayK){kresPanelEstado_(p,"No está cargado el KXMIL CMQ de "+mesTxt+". No se publicó nada.","warning");return;}
 const queTxt=incluir==="CONF"?"solo la confiabilidad de inventario":incluir==="KXMIL"?"solo el KXMIL (con roturas)":"confiabilidad de inventario y KXMIL";
 const txt="Se va a publicar "+queTxt+" de "+mesTxt+" · "+x.deposito+". Les aparece a todos los dispositivos de "+x.deposito+" (y a ADMIN). ¿Publicar?";
 const ok=typeof t24Confirmar==="function"?await t24Confirmar(txt):confirm(txt);if(!ok)return;
 const b=p.querySelector("[data-inc='"+incluir+"']"),bTxt=b?b.textContent:"";if(b){b.disabled=true;b.textContent="Publicando...";}
 try{const r=await kresRun_("kpiNotifPublicarApp",{ctx:kresCtx_(),deposito:x.deposito,anio:x.anio,mes:x.mes,incluir:incluir});kresPanelEstado_(p,r&&r.message||"No se pudo publicar.",r&&r.status==="OK"?"success":"danger");if(r&&r.status==="OK"){KNOT_.rev=null;knotCargar_(true);}}
 catch(e){kresPanelEstado_(p,"Error: "+(e&&e.message||e),"danger");}
 finally{if(b){b.textContent=bTxt;}kresPubHabilitar_(p,x);}
}

function kresSeccionObservar_(idSec,clave,destinoFn,abierto,despues){
 const sec=document.getElementById(idSec);if(!sec||sec.__kres)return;sec.__kres=true;let activa=false;
 const al=function(){const ahora=sec.classList.contains("activa");if(ahora&&!activa){const d=destinoFn();if(d){const p=kresPanelInstalar_(clave,d,abierto,despues);if(p||document.getElementById("kresPanel_"+clave))setTimeout(function(){kresPanelCargar_(clave,false);},300);}}activa=ahora;};
 new MutationObserver(al).observe(sec,{attributes:true,attributeFilter:["class"]});al();
}

// ---------------------------------------------------------------- notificaciones

function knotClave_(s){return"T24_KNOT_"+s+"_"+kresUsuario_();}
function knotNoLeidas_(){return(KNOT_.items||[]).filter(function(x){return !x.leida;});}

function knotCampana_(){
 let b=document.getElementById("btnKpiNotif");
 if(!b){const ref=document.getElementById("btnRetirosCampana")||document.getElementById("btnSyncPendientes");if(!ref)return;b=document.createElement("button");b.id="btnKpiNotif";b.type="button";b.className="btn btn-outline-light btn-sm btn-icon-sm d-none";b.title="Resultados publicados";b.innerHTML="<i class='fas fa-bullhorn'></i><span class='ret-campana-n d-none'>0</span>";b.onclick=knotAbrirCampana_;ref.parentNode.insertBefore(b,ref);}
 const n=knotNoLeidas_().length,c=b.querySelector(".ret-campana-n");
 b.classList.toggle("d-none",!window.usuarioActivo||n===0);
 if(c){c.textContent=n>9?"9+":String(n);c.classList.toggle("d-none",n===0);}
 b.title=n?n+" resultado(s) sin leer":"Resultados publicados";
}

function knotMenu_(){
 if(document.getElementById("menuItemKpiNotif"))return;
 const ul=document.querySelector("#menuDropdownOriginal .dropdown-menu");if(!ul)return;
 const div=ul.querySelector(".dropdown-divider"),li=document.createElement("li");li.id="menuItemKpiNotif";
 li.innerHTML="<button class='dropdown-item' type='button'> 📣 Notificaciones </button>";li.querySelector("button").onclick=function(){if(typeof t24CerrarMenuMovil_==="function")t24CerrarMenuMovil_();knotAbrirLista_();};
 if(div&&div.parentNode)ul.insertBefore(li,div.parentNode);else ul.appendChild(li);
}

function knotGuardarCache_(){kresLS_(knotClave_("CACHE"),{rev:KNOT_.rev,ts:Date.now(),items:KNOT_.items});}

function knotCargar_(mostrarAviso){
 if(KNOT_.cargando||!window.usuarioActivo)return Promise.resolve();
 const ctx=kresCtx_();if(!ctx||!ctx.sessionToken)return Promise.resolve();
 KNOT_.cargando=true;
 const pend=kresLS_(knotClave_("PEND"))||[];
 const marcar=pend.length?kresRun_("kpiNotifMarcarApp",{ctx:ctx,ids:pend}).then(function(r){if(r&&r.status==="OK")kresLS_(knotClave_("PEND"),[]);}).catch(function(){}):Promise.resolve();
 return marcar.then(function(){return kresRun_("kpiNotifListarApp",{ctx:ctx,deposito:kresDepActivo_()});}).then(function(r){
  KNOT_.cargando=false;if(!r||r.status!=="OK")return;
  const pendNow={};(kresLS_(knotClave_("PEND"))||[]).forEach(function(i){pendNow[i]=true;});
  KNOT_.items=(r.items||[]).map(function(x){if(pendNow[x.id])x.leida=true;return x;});KNOT_.rev=Number(r.rev)||0;KNOT_.ultimaCarga=Date.now();knotGuardarCache_();
  knotCampana_();if(mostrarAviso)knotAvisoNuevas_();
 }).catch(function(){KNOT_.cargando=false;});
}

function knotAvisoNuevas_(){
 const ofrecidas=kresLS_(knotClave_("POP"))||[],ya={};ofrecidas.forEach(function(i){ya[i]=true;});
 const nuevas=knotNoLeidas_().filter(function(x){return !ya[x.id];});if(!nuevas.length)return;
 kresLS_(knotClave_("POP"),ofrecidas.concat(nuevas.map(function(x){return x.id;})).slice(-100));
 const x=nuevas[0],m=knotModal_("knotAviso");
 m.querySelector(".modal-title").textContent="📣 Nuevo resultado publicado";
 m.querySelector(".modal-body").innerHTML="<div class='fw-bold fs-5'>"+kresEsc_(x.titulo)+"</div><div class='small text-muted mt-1'>"+kresEsc_((x.resumen&&x.resumen.textos&&x.resumen.textos.resumen)||"")+"</div>"+(nuevas.length>1?"<div class='small mt-2'>Y "+(nuevas.length-1)+" más sin leer.</div>":"");
 m.querySelector(".modal-footer").innerHTML="<button type='button' class='btn btn-outline-secondary' data-bs-dismiss='modal'>Ver después</button><button type='button' class='btn btn-primary fw-bold' data-k='ahora'>Ver ahora</button>";
 m.querySelector("[data-k='ahora']").onclick=function(){bootstrap.Modal.getOrCreateInstance(m).hide();setTimeout(function(){knotAbrirDetalle_(x.id);},250);};
 bootstrap.Modal.getOrCreateInstance(m).show();
}

function knotModal_(id){
 let m=document.getElementById(id);if(m)return m;
 m=document.createElement("div");m.id=id;m.className="modal fade";m.tabIndex=-1;
 m.innerHTML="<div class='modal-dialog modal-dialog-centered "+(id==="knotAviso"?"":"modal-lg modal-dialog-scrollable")+"'><div class='modal-content'><div class='modal-header bg-dark text-white'><h5 class='modal-title fw-bold mb-0'></h5><button type='button' class='btn-close btn-close-white' data-bs-dismiss='modal'></button></div><div class='modal-body'></div><div class='modal-footer flex-wrap gap-1'></div></div></div>";
 document.body.appendChild(m);return m;
}

function knotMarcarLeida_(id){
 const x=(KNOT_.items||[]).find(function(i){return i.id===id;});if(!x||x.leida)return;x.leida=true;knotGuardarCache_();knotCampana_();
 const pend=(kresLS_(knotClave_("PEND"))||[]).concat([id]);kresLS_(knotClave_("PEND"),pend);
 const ctx=kresCtx_();kresRun_("kpiNotifMarcarApp",{ctx:ctx,ids:pend}).then(function(r){if(r&&r.status==="OK")kresLS_(knotClave_("PEND"),[]);}).catch(function(){});
}

function knotAbrirDetalle_(id){
 const x=(KNOT_.items||[]).find(function(i){return i.id===id;});if(!x)return;
 const m=knotModal_("knotDetalle");KNOT_.abierta=id;
 m.querySelector(".modal-title").textContent="📣 "+(x.titulo||"Resultados");
 m.querySelector(".modal-body").innerHTML=kresHtml_(x.resumen)+"<div class='small text-muted mt-2'>Publicado "+kresEsc_(new Date(Number(x.ts)||0).toLocaleString("es-AR"))+(x.publicadoPor?" por "+kresEsc_(x.publicadoPor):"")+"</div>";
 m.querySelector(".modal-footer").innerHTML=kresBotonesExport_()+"<button type='button' class='btn btn-outline-secondary btn-sm' data-k='lista'>🔔 Todas</button><button type='button' class='btn btn-secondary btn-sm' data-bs-dismiss='modal'>Cerrar</button>";
 kresEngancharExport_(m,function(){return x.resumen;});
 m.querySelector("[data-k='lista']").onclick=function(){bootstrap.Modal.getOrCreateInstance(m).hide();setTimeout(knotAbrirLista_,250);};
 bootstrap.Modal.getOrCreateInstance(m).show();knotMarcarLeida_(id);
}

function knotPintarLista_(m){
 const items=KNOT_.items||[];
 m.querySelector(".modal-body").innerHTML=items.length?"<div class='list-group'>"+items.map(function(x){return"<button type='button' class='list-group-item list-group-item-action d-flex justify-content-between align-items-start gap-2"+(x.leida?"":" fw-bold")+"' data-id='"+kresEsc_(x.id)+"'><span>"+(x.leida?"":"🟢 ")+kresEsc_(x.titulo)+"<br><span class='small text-muted fw-normal'>"+kresEsc_((x.resumen&&x.resumen.textos&&x.resumen.textos.resumen)||"")+"</span></span><span class='small text-muted text-nowrap fw-normal'>"+kresEsc_(new Date(Number(x.ts)||0).toLocaleDateString("es-AR"))+"</span></button>";}).join("")+"</div>":"<div class='text-muted'>Todavía no hay resultados publicados.</div>";
 m.querySelectorAll("[data-id]").forEach(function(b){b.onclick=function(){bootstrap.Modal.getOrCreateInstance(m).hide();const id=b.getAttribute("data-id");setTimeout(function(){knotAbrirDetalle_(id);},250);};});
}

function knotAbrirLista_(){
 const m=knotModal_("knotLista");m.querySelector(".modal-title").textContent="📣 Notificaciones · Resultados publicados";
 m.querySelector(".modal-footer").innerHTML="<button type='button' class='btn btn-secondary' data-bs-dismiss='modal'>Cerrar</button>";
 knotPintarLista_(m);bootstrap.Modal.getOrCreateInstance(m).show();
 knotCargar_(false).then(function(){if(m.classList.contains("show"))knotPintarLista_(m);});
}

function knotAbrirCampana_(){const n=knotNoLeidas_();if(n.length===1){knotAbrirDetalle_(n[0].id);return;}knotAbrirLista_();}

function knotGlobalAplicar_(res){
 if(!res||res.status!=="OK"||!res.kpiNotif||!window.usuarioActivo)return;
 const rev=Number(res.kpiNotif.rev)||0,u=kresUsuario_();
 if(KNOT_.usuario!==u){KNOT_.usuario=u;KNOT_.rev=null;KNOT_.items=[];}
 if(KNOT_.rev===null){
  const c=kresLS_(knotClave_("CACHE"));
  if(c&&Number(c.rev)===rev&&Array.isArray(c.items)&&Date.now()-(Number(c.ts)||0)<6*3600*1000){KNOT_.items=c.items;KNOT_.rev=rev;knotCampana_();knotAvisoNuevas_();return;}
  if(!rev){KNOT_.rev=0;KNOT_.items=[];knotCampana_();return;}
  KNOT_.rev=rev;knotCargar_(true);return;
 }
 if(rev!==KNOT_.rev){KNOT_.rev=rev;knotCargar_(true);}
}

(function(){
 function enganchar(){
  const g=window.t24GlobalProcesarRespuesta_;
  if(typeof g==="function"&&!g.__kpiNotif){const w=function(res,deposito){const salida=g.apply(this,arguments);try{knotGlobalAplicar_(res);}catch(e){console.warn("Notificaciones KPI:",e);}return salida;};Object.keys(g).forEach(function(x){w[x]=g[x];});w.__kpiNotif=true;/* 08/12/2026: conserva las marcas de los otros enganches (si no, se volvían a enganchar y cada novedad se procesaba dos veces) */window.t24GlobalProcesarRespuesta_=w;}
  knotMenu_();knotCampana_();
  kresSeccionObservar_("sec-kpi-confiabilidad","conf",function(){return document.getElementById("kpiConfModulo")||document.getElementById("sec-kpi-confiabilidad");},true,true);
  kresSeccionObservar_("sec-kxmil","kxmil",function(){return document.getElementById("sec-kxmil");},true);
 }
 enganchar();
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",enganchar);
 window.addEventListener("load",enganchar);
})();

