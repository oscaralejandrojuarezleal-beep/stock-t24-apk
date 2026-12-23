
var CCPM_FILAS_=[],CCPM_ARCHIVO_="";

function ccpmInstalar_(){
 const card=document.getElementById("ccpmCard");if(!card)return;
 const admin=typeof esAdmin==="function"?!!esAdmin():false; // 02/12/2026: las proyecciones las carga solo ADMIN.
 const btn=document.getElementById("ccfgProy");if(btn)btn.classList.toggle("d-none",!admin); // 17/12/2026: se abre desde la barra de arriba
 if(!admin)card.classList.add("d-none");
}

function ccpmNorm_(v){return String(v==null?"":v).normalize("NFD").replace(/[̀-ͯ]/g,"").toUpperCase().replace(/\s+/g," ").trim();}

function ccpmDeposito_(v){
 const t=ccpmNorm_(v).replace(/[^A-Z0-9 ]/g,"");
 if(t==="CAMPANA"||t==="CPN"||t==="F522")return"CAMPANA";
 if(t==="ESCOBAR 2"||t==="ESCOBAR2"||t==="ESCOBAR II"||t==="ES2"||t==="ESC2"||t==="ESCOBAR"||t==="F708")return"ESCOBAR 2";
 return"";
}

function ccpmFechaIso_(v){
 const t=String(v==null?"":v).trim();let y,m,d,x;
 if((x=t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))){y=+x[1];m=+x[2];d=+x[3];}
 else if((x=t.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/))){d=+x[1];m=+x[2];y=+x[3];if(y<100)y+=2000;}
 else return"";
 const f=new Date(y,m-1,d);
 if(f.getFullYear()!==y||f.getMonth()!==m-1||f.getDate()!==d)return"";
 return y+"-"+("0"+m).slice(-2)+"-"+("0"+d).slice(-2);
}

function ccpmEstado_(msg,tipo){const e=document.getElementById("ccpmEstado");if(!e)return;if(!msg){e.className="d-none";e.textContent="";return;}e.className="alert alert-"+(tipo||"light")+" border small py-2 mt-2 mb-0";e.textContent=msg;}

// ---------- Pegado de filas ----------
function ccpmDesdeTexto_(){
 const txt=String(document.getElementById("ccpmTexto").value||"");
 const archivo=document.getElementById("ccpmArchivo");if(archivo&&txt.trim())archivo.value="";
 CCPM_ARCHIVO_="";
 const filas=[],errores=[];
 txt.split(/\r?\n/).forEach(function(linea,i){
  if(!linea.trim())return;
  const c=linea.split(linea.indexOf("\t")>=0?"\t":(linea.indexOf(";")>=0?";":",")).map(function(x){return x.trim();});
  const dep=ccpmDeposito_(c[0]),fecha=ccpmFechaIso_(c[1]);
  if(!dep&&!fecha&&i===0)return; // encabezado
  const num=function(v){v=String(v==null?"":v).trim();if(!v)return 0;const n=Number(v.replace(",","."));return isFinite(n)&&n>=0?Math.round(n):null;};
  const e=num(c[2]),s=num(c[3]);
  if(!dep||!fecha||e===null||s===null){errores.push(i+1);return;}
  filas.push({deposito:dep,fecha:fecha,entradas:e,salidas:s});
 });
 ccpmMostrar_(filas,errores);
}

// ---------- Excel de proyección (hojas ES2 / CPN) ----------
function ccpmLeerArchivo_(input){
 const f=input&&input.files&&input.files[0];if(!f)return;
 if(typeof XLSX==="undefined"){ccpmEstado_("No se pudo cargar el lector de Excel. Recargá la página.","danger");return;}
 document.getElementById("ccpmTexto").value="";
 ccpmEstado_("Leyendo "+f.name+"...","info");
 const lector=new FileReader();
 lector.onload=function(ev){
  try{
   const wb=XLSX.read(new Uint8Array(ev.target.result),{type:"array",cellNF:true});
   const filas=ccpmFilasDesdeLibro_(wb);
   CCPM_ARCHIVO_=f.name;
   ccpmEstado_("");
   ccpmMostrar_(filas,[]);
   if(!filas.length)ccpmEstado_("No encontré días con datos en el Excel. ¿Es el archivo de proyección (hojas por depósito con Total entradas / Total despachos)?","warning");
  }catch(e){ccpmEstado_("No se pudo leer el Excel: "+(e&&e.message||e),"danger");}
 };
 lector.readAsArrayBuffer(f);
}

function ccpmFilasDesdeLibro_(wb){
 const salida=[];
 (wb.SheetNames||[]).forEach(function(nombre){
  const ws=wb.Sheets[nombre];if(!ws||!ws["!ref"])return;
  const rango=XLSX.utils.decode_range(ws["!ref"]);
  const celda=function(r,c){return ws[XLSX.utils.encode_cell({r:r-1,c:c-1})];};
  const val=function(r,c){const x=celda(r,c);return x?x.v:undefined;};
  // Etiquetas de las columnas B y C.
  const lab={};let dep="";
  for(let r=1;r<=rango.e.r+1;r++){
   const b=ccpmNorm_(val(r,2)),c=ccpmNorm_(val(r,3));
   if(b&&!lab[b+"|"+c])lab[b+"|"+c]=r;
   if(!dep&&b.indexOf("CAMPANA")>=0)dep="CAMPANA";
   if(!dep&&b.indexOf("ESCOBAR")>=0)dep="ESCOBAR 2";
  }
  if(!dep)dep=ccpmDeposito_(nombre);
  const pct=Object.keys(lab).filter(function(k){return k.split("|")[1]==="% OCUPACION";}).map(function(k){return lab[k];})[0];
  const rd=lab["TOTAL DESPACHOS|PLAN"],re=lab["TOTAL ENTRADAS|PLAN"];
  if(!dep||!pct||!rd||!re)return;
  const compD=[],compE=[];
  Object.keys(lab).forEach(function(k){const r=lab[k];if(k.split("|")[1]!=="PLAN")return;if(r>pct&&r<rd)compD.push(r);else if(r>rd&&r<re)compE.push(r);});
  for(let c=4;c<=rango.e.c+1;c++){
   // Fila de la fecha (puede correrse una fila según el tramo de la hoja).
   let rf=0,iso="";
   for(let r=2;r<=6&&!iso;r++){const x=celda(r,c);iso=ccpmFechaCelda_(x);if(iso)rf=r;}
   if(!iso)continue;
   const off=rf+1-pct;
   const num=function(r){const x=celda(r+off,c);return x&&typeof x.v==="number"&&isFinite(x.v)?x.v:null;};
   const comps=compD.concat(compE).map(num);
   if(comps.every(function(v){return v===null;}))continue; // día sin datos: no se toca
   const sal=num(rd),ent=num(re);
   if(sal===null||ent===null)continue;
   salida.push({deposito:dep,fecha:iso,entradas:Math.max(0,Math.round(ent)),salidas:Math.max(0,Math.round(sal))});
  }
 });
 return salida;
}

function ccpmFechaCelda_(x){
 if(!x)return"";
 if(x.t==="d"&&x.v instanceof Date){const d=x.v;return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2);}
 if(x.t==="n"&&typeof x.v==="number"&&x.v>40000&&x.v<60000&&Math.floor(x.v)===x.v&&(!x.z||XLSX.SSF.is_date(x.z))){
  const p=XLSX.SSF.parse_date_code(x.v);if(p)return p.y+"-"+("0"+p.m).slice(-2)+"-"+("0"+p.d).slice(-2);
 }
 return"";
}

// ---------- Vista previa y guardado ----------
function ccpmMostrar_(filas,errores){
 const mapa={};filas.forEach(function(f){mapa[f.deposito+"|"+f.fecha]=f;});
 CCPM_FILAS_=Object.keys(mapa).sort().map(function(k){return mapa[k];});
 const repetidas=filas.length-CCPM_FILAS_.length;
 const vista=document.getElementById("ccpmVista"),btn=document.getElementById("ccpmBtnGuardar");
 btn.disabled=!CCPM_FILAS_.length||errores.length>0;
 if(!CCPM_FILAS_.length&&!errores.length){vista.innerHTML="";return;}
 const porDep={};
 CCPM_FILAS_.forEach(function(f){const d=porDep[f.deposito]||(porDep[f.deposito]={dias:0,e:0,s:0,desde:f.fecha,hasta:f.fecha});d.dias++;d.e+=f.entradas;d.s+=f.salidas;if(f.fecha<d.desde)d.desde=f.fecha;if(f.fecha>d.hasta)d.hasta=f.fecha;});
 const fc=function(iso){const p=iso.split("-");return p[2]+"/"+p[1]+"/"+p[0];};
 let h='<div class="border rounded bg-light p-2">';
 Object.keys(porDep).sort().forEach(function(k){const d=porDep[k];h+='<div><b>'+k+'</b>: '+d.dias+' día(s) · del '+fc(d.desde)+' al '+fc(d.hasta)+' · entradas '+d.e+' · salidas '+d.s+'</div>';});
 if(repetidas>0)h+='<div class="text-primary">'+repetidas+' línea(s) repetidas: queda la última de cada depósito + fecha.</div>';
 if(errores.length)h+='<div class="text-danger fw-bold">Revisá las líneas '+errores.slice(0,10).join(", ")+(errores.length>10?"…":"")+': falta depósito, fecha (DD/MM/AAAA) o algún número.</div>';
 h+='</div>';
 vista.innerHTML=h;
}

function ccpmGuardar_(){
 if(!CCPM_FILAS_.length)return;
 if(false&&!(typeof esAdmin==="function"&&esAdmin())){ccpmEstado_("Solo ADMIN puede cargar proyecciones.","danger");return;}
 const ctx=typeof t24ContextoSesionDispositivo_==="function"?t24ContextoSesionDispositivo_():null;
 if(!ctx){ccpmEstado_("Falta la sesión. Volvé a ingresar.","danger");return;}
 if(typeof google==="undefined"||!google.script||!google.script.run){ccpmEstado_("Necesitás conexión para guardar.","warning");return;}
 const btn=document.getElementById("ccpmBtnGuardar");
 btn.disabled=true;btn.textContent="Guardando...";
 ccpmEstado_("Guardando "+CCPM_FILAS_.length+" día(s) ...","info");
 const fin=function(){btn.disabled=!CCPM_FILAS_.length;btn.textContent="💾 Guardar y reemplazar";};
 google.script.run.withSuccessHandler(function(r){
  fin();
  if(!r||r.status!=="OK"){ccpmEstado_(r&&r.message||"No se pudo guardar.","danger");return;}
  ccpmEstado_(r.message,r.pendientes&&r.pendientes.length?"warning":"success");
  if(typeof ccReporteSeguirProceso_==="function")ccReporteSeguirProceso_();
 }).withFailureHandler(function(e){fin();ccpmEstado_("Error: "+(e&&e.message||e),"danger");})
 .ccGuardarProyeccionMasivaApp({ctx:ctx,filas:CCPM_FILAS_,archivo:CCPM_ARCHIVO_});
}

function ccpmLimpiar_(){
 CCPM_FILAS_=[];CCPM_ARCHIVO_="";
 const a=document.getElementById("ccpmArchivo");if(a)a.value="";
 const t=document.getElementById("ccpmTexto");if(t)t.value="";
 document.getElementById("ccpmVista").innerHTML="";
 document.getElementById("ccpmBtnGuardar").disabled=true;
 ccpmEstado_("");
}

if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",ccpmInstalar_);else ccpmInstalar_();

