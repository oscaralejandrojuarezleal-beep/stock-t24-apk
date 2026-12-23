
// 14/11/2026 · FEFO: subir uno o varios archivos de rotación y actualizar solo diferencias.
function kfefoElegirArchivos_(){return new Promise(function(res){var i=document.createElement("input");i.type="file";i.multiple=true;i.accept=".xlsx,.xlsb,.xlsm,.xls";i.style.display="none";i.onchange=function(){res(i.files?Array.prototype.slice.call(i.files):[]);setTimeout(function(){i.remove();},0);};document.body.appendChild(i);i.click();});}
function kfefoCargarXlsx_(){if(window.XLSX)return Promise.resolve(window.XLSX);if(typeof window.t24CargarSheetJs_==="function")return window.t24CargarSheetJs_();return new Promise(function(res,rej){var s=document.createElement("script");s.src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";s.onload=function(){res(window.XLSX);};s.onerror=function(){rej(new Error("No se pudo cargar el lector de Excel. Revisá la conexión."));};document.head.appendChild(s);});}
function kfefoEsperar_(){return new Promise(function(r){setTimeout(r,30);});}
// Valor de una celda → número en %. Celdas con formato % (o números ≤ 1 con formato %) vienen como fracción.
function kfefoValorCelda_(ws,XLSX,r,c){
  var cell=ws[XLSX.utils.encode_cell({r:r,c:c})];if(!cell)return null;
  if(cell.t==="n"){var z=String(cell.z||"");return {v:cell.v,pct:z.indexOf("%")>=0};}
  if(cell.t==="s"||cell.t==="str"){var s=String(cell.v||"").trim();if(!s||s==="-")return null;var p=s.indexOf("%")>=0;s=s.replace(/%/g,"").replace(/\s/g,"");if(s.indexOf(",")>=0)s=s.replace(/\./g,"").replace(",",".");var n=Number(s);return isNaN(n)?null:{v:n,pctTexto:p};}
  return null;
}
// Busca las celdas CPN / ESC y, arriba, la fila con los números de semana (1..53, crecientes).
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
// El nombre de la hoja puede venir con espacios ("Acumulado "). Acumulado manda: Resumen a veces trae las semanas corridas.
function kfefoBuscarHoja_(nombres,base){var b=base.toLowerCase();for(var i=0;i<nombres.length;i++){if(String(nombres[i]).trim().toLowerCase()===b)return nombres[i];}return "";}
function kfefoMesVto_(v){var n=Number(v);if(!n||n<190001)return v==null?"":String(v);var s=String(Math.round(n));return s.slice(4,6)+"/"+s.slice(0,4);}
// Detalle de la última semana: hoja Site, filas de CPN / ESC con "Pallets MR" negativo.
// Vto que salió = el de esa fila; vto que debió salir = el más viejo del mismo código que todavía tenía stock.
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
async function kfefoSubirArchivo_(){
  var b=document.getElementById("btnKfefoArchivo");
  try{
    var archivos=await kfefoElegirArchivos_();if(!archivos.length)return;
    if(b)b.disabled=true;
    var XLSX=await kfefoCargarXlsx_();
    // Más nuevo al final: si dos archivos traen la misma semana, gana el más nuevo.
    archivos.sort(function(x,y){return (x.lastModified||0)-(y.lastModified||0);});
    var mapa={},ytd={},leidos=[],sinDatos=[],detalles={},paresTruck={};
    for(var i=0;i<archivos.length;i++){
      kfefoEstado_("Leyendo "+(i+1)+" de "+archivos.length+": "+archivos[i].name+"...","light");await kfefoEsperar_();
      try{
        var r=await kfefoLeerArchivo_(archivos[i],XLSX);
        if(!r.filas.length){sinDatos.push(archivos[i].name+(r.hojas&&r.hojas.length?" (hojas: "+r.hojas.slice(0,8).join(", ")+")":""));continue;}
        r.filas.forEach(function(f){mapa[f.deposito+"|"+f.semana]=f;});Object.keys(r.ytd).forEach(function(d){ytd[d]=r.ytd[d];});Object.assign(paresTruck,r.paresTruck||{});Object.keys(r.detalle||{}).forEach(function(d){detalles[d+"|"+r.detalle[d].semana]={deposito:d,semana:r.detalle[d].semana,items:r.detalle[d].items};});
        leidos.push(archivos[i].name+" ("+r.hoja+")");
      }catch(eA){sinDatos.push(archivos[i].name+": "+(eA&&eA.message||eA));}
    }
    var filas=Object.keys(mapa).map(function(k){return mapa[k];}).sort(function(a,b){return a.deposito.localeCompare(b.deposito)||a.semana-b.semana;});
    if(!filas.length)throw new Error("No encontré las filas CPN / ESC con números de semana en: "+sinDatos.join(" · "));
    var resumen=["CAMPANA","ESCOBAR 2"].map(function(d){var s=filas.filter(function(f){return f.deposito===d;});return s.length?d+": "+s.length+" semana(s), de la "+s[0].semana+" a la "+s[s.length-1].semana+" (última "+String(s[s.length-1].porcentaje).replace(".",",")+"%)":"";}).filter(Boolean).join("\n");
    var anio=kfefoAnio_();
    var listaDet=Object.keys(detalles).map(function(k){return detalles[k];});
    var txtDet=listaDet.filter(function(d){return d.items.length;}).map(function(d){return d.deposito+" semana "+d.semana+": "+d.items.length+" error(es) con código y vencimientos";}).join("\n");
    var raros=filas.filter(function(f){return f.porcentaje>100;}).map(function(f){return f.deposito+" S"+f.semana+" = "+String(f.porcentaje).replace(".",",")+"%";});
    var txt="Leídos: "+leidos.length+" archivo(s)\n"+resumen+(txtDet?"\n\nDetalle que se precarga:\n"+txtDet:"")+(raros.length?"\n\n⚠️ Valores mayores a 100% en el archivo: "+raros.join(", ")+". Se cargan como vienen; revisalos con CMQ.":"")+(sinDatos.length?"\n\n⚠️ Sin datos: "+sinDatos.join(" · "):"")+"\n\nSe cargan en el año "+anio+" y se actualizan solo las semanas que cambiaron. ¿Continuar?";
    var ok=typeof t24Confirmar==="function"?await t24Confirmar(txt,{titulo:"FEFO · subir archivos",si:"Sí, actualizar",no:"Cancelar"}):await t24Conf_(txt);
    if(!ok){kfefoEstado_("Cancelado. No se cambió nada.","light");return;}
    kfefoEstado_("Actualizando "+filas.length+" semana(s)...","light");
    var res=await kfefoRun_("kpiFefoImportarArchivoApp",{ctx:kfefoCtx_(),anio:anio,nombre:leidos.join(", "),filas:filas,ytd:ytd,detalles:listaDet,paresTruck:paresTruck});
    kfefoAplicarRespuesta_(res);
  }catch(e){kfefoEstado_(e&&e.message||String(e),"danger");}
  finally{if(b)b.disabled=false;}
}

