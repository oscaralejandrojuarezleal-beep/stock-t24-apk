// LECTURA DE ARCHIVOS: copiada tal cual de la clásica, para que cada Excel se entienda igual. No cambiar acá: cambiar allá y volver a copiar.
// kpi-kxmil-cmq.html
function kfefoValorCelda_(ws,XLSX,r,c){
  var cell=ws[XLSX.utils.encode_cell({r:r,c:c})];if(!cell)return null;
  if(cell.t==="n"){var z=String(cell.z||"");return {v:cell.v,pct:z.indexOf("%")>=0};}
  if(cell.t==="s"||cell.t==="str"){var s=String(cell.v||"").trim();if(!s||s==="-")return null;var p=s.indexOf("%")>=0;s=s.replace(/%/g,"").replace(/\s/g,"");if(s.indexOf(",")>=0)s=s.replace(/\./g,"").replace(",",".");var n=Number(s);return isNaN(n)?null:{v:n,pctTexto:p};}
  return null;
}
function kfefoLeerHoja_(ws,XLSX){
  var PL={CPN:"CAMPANA",ESC:"ESCOBAR 2"},out={filas:[],ytd:{}},vistos={};
  if(!ws||!ws["!ref"])return out;
  var R=XLSX.utils.decode_range(ws["!ref"]);
  for(var r=R.s.r;r<=R.e.r;r++){
    for(var c=R.s.c;c<=Math.min(R.e.c,R.s.c+40);c++){
      var cell=ws[XLSX.utils.encode_cell({r:r,c:c})];if(!cell)continue;
      var lab=String(cell.v==null?"":cell.v).trim().toUpperCase();if(!PL[lab]||vistos[lab])continue;
      var cols=null,ytdCol=-1;
      for(var h=r-1;h>=Math.max(R.s.r,r-15)&&!cols;h--){
        var mp={},n=0,ult=0;
        for(var k=c+1;k<=R.e.c;k++){var hc=ws[XLSX.utils.encode_cell({r:h,c:k})];var v=hc&&hc.t==="n"?hc.v:(hc&&/^\s*\d{1,2}\s*$/.test(String(hc.v))?Number(hc.v):null);if(v!==null&&Math.floor(v)===v&&v>=1&&v<=53&&v>ult){mp[k]=v;ult=v;n++;}}
        if(n){cols=mp;for(var k2=c+1;k2<=R.e.c;k2++){var yc=ws[XLSX.utils.encode_cell({r:h-1,c:k2})]||ws[XLSX.utils.encode_cell({r:h,c:k2})];if(yc&&String(yc.v).trim().toUpperCase()==="YTD")ytdCol=k2;}}
      }
      if(!cols)continue;
      var crudos=[];Object.keys(cols).forEach(function(k){var x=kfefoValorCelda_(ws,XLSX,r,Number(k));if(x)crudos.push({semana:cols[k],x:x});});
      if(!crudos.length)continue;
      vistos[lab]=true;
      // Fracción si la celda tiene formato % o si todos los valores son ≤ 1 (0,0072 = 0,72%).
      var fr=crudos.some(function(o){return o.x.pct;})||crudos.every(function(o){return !o.x.pctTexto&&Math.abs(o.x.v)<=1;});
      crudos.forEach(function(o){var v=o.x.pctTexto?o.x.v:(fr?o.x.v*100:o.x.v);out.filas.push({deposito:PL[lab],semana:o.semana,porcentaje:Math.round(v*10000)/10000});});
      if(ytdCol>=0){var y=kfefoValorCelda_(ws,XLSX,r,ytdCol);if(y)out.ytd[PL[lab]]=Math.round((y.pctTexto?y.v:(fr?y.v*100:y.v))*10000)/10000;}
    }
  }
  return out;
}
function kfefoBuscarHoja_(nombres,base){var b=base.toLowerCase();for(var i=0;i<nombres.length;i++){if(String(nombres[i]).trim().toLowerCase()===b)return nombres[i];}return "";}
function kfefoMesVto_(v){var n=Number(v);if(!n||n<190001)return v==null?"":String(v);var s=String(Math.round(n));return s.slice(4,6)+"/"+s.slice(0,4);}
function kfefoLeerDetalleSite_(ws,XLSX){
  var PL={CPN:"CAMPANA",ESC:"ESCOBAR 2"},out={};
  if(!ws||!ws["!ref"])return out;
  var m=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:null});
  var hr=-1,col={};
  for(var r=0;r<Math.min(m.length,30)&&hr<0;r++){var row=m[r]||[];var idx={};row.forEach(function(v,k){if(v!=null)idx[String(v).trim().toUpperCase()]=k;});if(idx["CENTRO"]!=null&&idx["PALLETS MR"]!=null&&(idx["CÓDIGO TRUCK"]!=null||idx["CODIGO TRUCK"]!=null)){hr=r;col={centro:idx["CENTRO"],codigo:idx["CÓDIGO TRUCK"]!=null?idx["CÓDIGO TRUCK"]:idx["CODIGO TRUCK"],desc:idx["DESCRIPCIÓN"]!=null?idx["DESCRIPCIÓN"]:idx["DESCRIPCION"],vto:idx["MES VTO"],c1:idx["CONTEO 1"],c2:idx["CONTEO 2"],pmr:idx["PALLETS MR"]};}}
  if(hr<0)return out;
  var grupos={},orden=[],cen=null,cod=null,des="";
  for(var i=hr+1;i<m.length;i++){var row=m[i]||[];
    if(row[col.centro]!=null&&String(row[col.centro]).trim()){cen=String(row[col.centro]).trim().toUpperCase();cod=null;}
    if(row[col.codigo]!=null&&String(row[col.codigo]).trim()){cod=String(row[col.codigo]).trim();des=col.desc!=null&&row[col.desc]!=null?String(row[col.desc]).trim():"";}
    if(!PL[cen]||!cod)continue;
    var vto=Number(row[col.vto]);if(!vto)continue;
    var k=cen+"|"+cod;if(!grupos[k]){grupos[k]={dep:PL[cen],codigo:cod,descripcion:des,filas:[]};orden.push(k);}
    grupos[k].filas.push({vto:vto,c1:Number(row[col.c1])||0,c2:Number(row[col.c2])||0,pmr:Number(row[col.pmr])||0});
  }
  orden.forEach(function(k){var g=grupos[k];
    g.filas.forEach(function(f){if(!(f.pmr<0))return;
      var viejas=g.filas.filter(function(x){return x.vto<f.vto;});
      var conStock=viejas.filter(function(x){return x.c2>0;});if(!conStock.length)conStock=viejas.filter(function(x){return x.c1>0;});
      var debio=conStock.length?Math.min.apply(null,conStock.map(function(x){return x.vto;})):null;
      (out[g.dep]=out[g.dep]||[]).push({codigo:g.codigo,descripcion:g.descripcion.split(" / ")[0].slice(0,200),vtoSalio:kfefoMesVto_(f.vto),vtoDebio:debio?kfefoMesVto_(debio):"",pallets:Math.round(Math.abs(f.pmr)*100)/100});
    });
  });
  return out;
}
function kfefoParesTruck_(ws,XLSX,det){
  var quiero={};Object.keys(det).forEach(function(d){det[d].forEach(function(x){String(x.codigo).split("/").forEach(function(t){t=t.trim();if(t)quiero[t]=1;});});});
  var m=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:null}),ct=-1,cs=-1,ca=-1,out={};
  for(var r=0;r<Math.min(m.length,20)&&ct<0;r++){(m[r]||[]).forEach(function(v,k){var s=String(v==null?"":v).trim().toUpperCase();if(s==="CÓDIGO TRUCK"||s==="CODIGO TRUCK")ct=k;if(s==="CÓDIGO SAP"||s==="CODIGO SAP")cs=k;if(s==="CÓDIGO AGRUPADO"||s==="CODIGO AGRUPADO")ca=k;});if(ct>=0&&cs<0)ct=-1;}
  if(ct<0)return out;
  var lim=function(v){return v==null?"":String(v).trim().replace(/\.0+$/,"");};
  for(var i=0;i<m.length;i++){var row=m[i]||[],t=row[ct],s=row[cs];if(t==null||s==null)continue;t=lim(t);if(quiero[t]&&!out[t])out[t]={sap:lim(s),agr:ca>=0?lim(row[ca]):""};}
  return out;
}
async function kfefoLeerArchivo_(archivo,XLSX){
  var buf=await archivo.arrayBuffer();
  var nombres=XLSX.read(buf,{type:"array",bookSheets:true}).SheetNames||[];
  var acum=kfefoBuscarHoja_(nombres,"Acumulado"),resu=kfefoBuscarHoja_(nombres,"Resumen"),site=kfefoBuscarHoja_(nombres,"Site"),base=kfefoBuscarHoja_(nombres,"Base");
  var orden=[acum,resu].concat(nombres.filter(function(n){return /acum|resum|rotaci/i.test(n)&&n!==acum&&n!==resu;})).filter(Boolean);
  if(!orden.length)return {filas:[],ytd:{},hojas:nombres,hoja:"",detalle:{}};
  var libro=XLSX.read(buf,{type:"array",sheets:orden.concat(site?[site]:[],site&&base?[base]:[]),cellNF:true});
  for(var i=0;i<orden.length;i++){var r=kfefoLeerHoja_(libro.Sheets[orden[i]],XLSX);if(r.filas.length){r.hoja=orden[i].trim();r.hojas=nombres;
    // El detalle de Site corresponde a la última semana del archivo de cada depósito.
    r.detalle={};var det=site?kfefoLeerDetalleSite_(libro.Sheets[site],XLSX):{};
    r.paresTruck=base&&Object.keys(det).length?kfefoParesTruck_(libro.Sheets[base],XLSX,det):{};
    Object.keys(det).forEach(function(d){var sem=r.filas.filter(function(f){return f.deposito===d;}).reduce(function(mx,f){return Math.max(mx,f.semana);},0);if(sem)r.detalle[d]={semana:sem,items:det[d]};});
    return r;}}
  return {filas:[],ytd:{},hojas:nombres,hoja:"",detalle:{}};
}
// circuito-camiones-proyeccion-masiva.html
function ccpmNorm_(v){return String(v==null?"":v).normalize("NFD").replace(/[̀-ͯ]/g,"").toUpperCase().replace(/\s+/g," ").trim();}
function ccpmDeposito_(v){
 const t=ccpmNorm_(v).replace(/[^A-Z0-9 ]/g,"");
 if(t==="CAMPANA"||t==="CPN"||t==="F522")return"CAMPANA";
 if(t==="ESCOBAR 2"||t==="ESCOBAR2"||t==="ESCOBAR II"||t==="ES2"||t==="ESC2"||t==="ESCOBAR"||t==="F708")return"ESCOBAR 2";
 return"";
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
// t24-base-diferencias.html
function t24bUpper_(v){return String(v==null?'':v).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim();}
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
// control-operativo-checklist-excel.html
const leerChecklist=(function(){
  var HOY = function () { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  var CAMPOS = [ // columna del Excel (texto que contiene) -> campo de la app
    ["SELECCIONE CHOFER", "chofer"], ["AUTOELEVADOR", "equipo"], ["HOROMETRO", "horometro"], ["[BOCINA]", "bocina"], ["[FRENOS", "frenos"], ["[LUCES", "luces"], ["[GIROS]", "giros"],
    ["[ESPEJOS", "espejos"], ["[EXTINTOR", "extintor"], ["[ESTADO DE NEUMATICOS]", "neumaticos"], ["DESCRIPCION PUNTOS NO CONFORMES", "descripcionNoConformes"],
    ["[ALARMA DE RETROCESO", "alarmaRetroceso"], ["[BALIZA]", "baliza"], ["[MASTIL", "mastil"], ["[UNAS", "unas"], ["[TENSION DE MANGUERAS", "tensionMangueras"],
    ["[ESTADO DE LIMPIEZA", "limpieza"], ["EN FUNCIONAMIENTO", "enFuncionamiento"], ["[CINTURON", "cinturon"], ["[NIVEL ACEITE", "nivelAceite"], ["[FRENO DE MANO", "frenoMano"],
    ["VENCIMIENTO EXTINTOR", "vencimientoExtintor"], ["[ESTADO DE RUEDAS]", "estadoRuedas"], ["[FUGA DE FLUIDOS", "fugaFluidos"], ["[JOSTICK", "joystick"]
  ];
  function norm(s) { return String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/\s+/g, " ").trim(); }
  function serialAFecha(v) { if (v instanceof Date) return v; var n = Number(v); if (!isFinite(n) || n < 20000) return null; var dias = Math.floor(n), ms = Math.round((n - dias) * 86400000); var d = new Date(1899, 11, 30 + dias); d.setMilliseconds(ms); return { d: d, ms: ms }; }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function leerExcel(buf) {
    var wb = XLSX.read(buf, { type: "array", cellDates: false });
    var hoja = wb.Sheets["Form Responses 1"] || wb.Sheets[wb.SheetNames[0]];
    var filas = XLSX.utils.sheet_to_json(hoja, { header: 1, raw: true, defval: null });
    var cab = (filas[0] || []).map(norm), col = {};
    CAMPOS.forEach(function (c) { var i = cab.findIndex(function (h) { return h.indexOf(norm(c[0])) >= 0; }); if (i >= 0 && col[c[1]] === undefined) col[c[1]] = i; });
    if (col.chofer === undefined || col.equipo === undefined) throw new Error("El Excel no tiene las columnas del checklist (chofer / autoelevador).");
    var hoy = HOY(), reales = [], demo = [], claveReal = {}, futuros = 0;
    filas.slice(1).forEach(function (f) {
      var t = serialAFecha(f[0]); if (!t || !t.d || !f[col.equipo]) return;
      var d = t.d, esDemo = d.getFullYear() >= 2026 && t.ms === 43200000;
      if (iso(d) > hoy) { futuros++; return; }
      var r = {};
      Object.keys(col).forEach(function (k) {
        if (k === "chofer" || k === "equipo") return; var v = f[col[k]];
        if (v === null || v === undefined || v === "") return;
        if (k === "vencimientoExtintor") { var z = serialAFecha(v); v = z && z.d ? iso(z.d) : String(v); }
        else if (k === "horometro") v = String(v).replace(",", ".").trim();
        else v = String(v).trim();
        r[k] = v;
      });
      var reg = { fecha: iso(d), e: String(f[col.equipo]).trim(), c: String(f[col.chofer] || "").trim(), r: r, d: d, demo: esDemo };
      if (esDemo) demo.push(reg); else { reales.push(reg); claveReal[reg.fecha + "|" + norm(reg.e)] = true; }
    });
    // Demo: no se pisa un día/equipo que ya tiene control real. Hora de inicio de turno (06:00 a 07:59) en vez de 12:00 fijo.
    var semilla = 7;
    function azar() { semilla = (semilla * 16807) % 2147483647; return semilla / 2147483647; }
    demo = demo.filter(function (x) { return !claveReal[x.fecha + "|" + norm(x.e)]; });
    demo.forEach(function (x) { x.d = new Date(x.d.getFullYear(), x.d.getMonth(), x.d.getDate(), 6 + Math.floor(azar() * 2), Math.floor(azar() * 60), Math.floor(azar() * 60), Math.floor(azar() * 1000)); });
    var todos = reales.concat(demo).map(function (x) { return { ts: x.d.toISOString(), e: x.e, c: x.c, r: x.r, demo: x.demo }; });
    todos.sort(function (a, b) { return a.ts.localeCompare(b.ts); });
    return { todos: todos, reales: reales.length, demo: demo.length, futuros: futuros };
  }


 return leerExcel})();
// base-operativa-actualizar.html
const armaPegado=(function(){const PEG={txt:{}};
  function lineas(t) { return String(t || "").replace(/\r\n?/g, "\n").split("\n"); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function fecha(v) {
    var s = String(v == null ? "" : v).trim(), m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/.exec(s);
    if (!m) return s;
    var a = Number(m[3]); if (a < 100) a += 2000;
    return "D:" + a + "-" + pad(m[2]) + "-" + pad(m[1]);
  }
  function armar(tipo) {
    var t = PEG.txt[tipo]; if (!String(t || "").trim()) return null;
    var ls = lineas(t);
    if (tipo === "stock") {
      var f = ls.filter(function (l) { return l.trim() !== ""; }).map(function (l) { return [l.replace(/\t+$/, "")]; });
      return { filas: f, cuenta: f.filter(function (x) { return /^\s*\|/.test(x[0]) && !/Libre utilizaci/i.test(x[0]); }).length,
        ok: f.some(function (x) { return /Libre utilizaci/i.test(x[0]); }), falta: "No encuentro la fila de títulos con «Libre utilización». Copiá el listado completo desde SAP." };
    }
    if (tipo === "movimientos") {
      var d = ls.map(function (l) { return l.replace(/\t+$/, ""); }).filter(function (l) { return /^\s*\|/.test(l) && !/Doc\.mat\./i.test(l) && !/^\s*\|\s*\*/.test(l); });
      return { filas: d, cuenta: d.length, ok: d.length > 0, falta: "No encuentro filas de movimientos (las que empiezan con «|»)." };
    }
    var w = ls.filter(function (l) { return l.trim() !== ""; }).map(function (l) { return l.split("\t").map(function (c) { return c.trim(); }); });
    var i0 = w.findIndex(function (f) { var j = f.join("|"); return /material/i.test(j) && /vto/i.test(j); });
    if (i0 < 0) return { filas: [], cuenta: 0, ok: false, falta: "No encuentro la fila de títulos (Material, Fecha vto). Copiala junto con los datos." };
    w = w.slice(i0);
    var colF = w[0].map(function (t) { return /fecha|vto|bloq/i.test(t); });
    w = w.map(function (f, i) { return i === 0 ? f : f.map(function (v, j) { return colF[j] ? fecha(v) : v; }); });
    return { filas: w, cuenta: w.length - 1, ok: w.length > 1, falta: "Pegaste los títulos pero ningún waiver." };
  }

 return(tipo,t)=>{PEG.txt[tipo]=t;return armar(tipo)}})();
