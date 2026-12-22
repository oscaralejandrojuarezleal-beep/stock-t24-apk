// LÓGICA DE LA CLÁSICA: copiada tal cual del código de Stock, para que las cuentas den igual. No cambiar acá: cambiar allá y volver a copiar.
const FEFO_CSV={SOCIEDAD:'AR11',ALMACEN:'AR1K',CENTRO:['F522','F708']};
// analisis-frescura.html
function afFechaOrdenAnalisisIndex_(v){const txt=String(v||"").trim();const m=txt.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);if(!m)return 0;let d=Number(m[1]);let mes=Number(m[2])-1;let y=Number(m[3]);if(y<100)y=2000+y;const fecha=new Date(y,mes,d);return isNaN(fecha.getTime())?0:fecha.getTime();}
// analisis-frescura-como-debio-quedar.html
function afNoDespachableFrescura_(r,actual){actual=Math.max(0,Number(actual)||0);if(!actual||!r)return 0;const ord=function(v){return Number(afFechaOrdenAnalisisIndex_(v))||0;};const h=new Date();h.setHours(0,0,0,0);const hoy=h.getTime();const vto=ord(r.vencimiento),cd=ord(r.bloqueoCD),wv=ord(r.waiver);if(vto&&vto<hoy)return actual;if(cd&&hoy>=cd&&!(wv&&hoy<=wv))return actual;return Math.min(actual,Math.max(0,Number(r.bloqueadoEstiba)||0));}
// analisis-frescura-como-debio-quedar.html
function afCalcularComoDebioQuedarFrescuraIndex_(rows){rows=Array.isArray(rows)?rows:[];const gruposCodigo={};const gruposRedBull={};function numero_(v){const n=Number(v);return isFinite(n)?n:0;}function fechaOrden_(v){return Number(afFechaOrdenAnalisisIndex_(v))||0;}function mesKey_(v){const t=fechaOrden_(v);if(!t){return"";}const f=new Date(t);return[f.getFullYear(),String(f.getMonth()+1).padStart(2,"0")].join("-");}function consumirEnFilas_(filas,codigo,vencimientoRb,cantidad,modo){let restante=Math.max(0,Math.round(numero_(cantidad)));if(!restante){return 0;}const fechaRb=fechaOrden_(vencimientoRb);const mesRb=mesKey_(vencimientoRb);const candidatas=(filas||[]).filter(function(r){if(String(r.codigo||"").trim()!==codigo||numero_(r.afNetoRedBull)<=0){return false;}const fechaFila=fechaOrden_(r.vencimiento);if(!fechaFila){return false;}if(modo==="EXACTA"){return fechaFila===fechaRb;}if(modo==="MES"){return(mesRb&&mesKey_(r.vencimiento)===mesRb&&fechaFila!==fechaRb);}if(modo==="CERCANA"){return fechaFila!==fechaRb;}return false;}).sort(function(a,b){const fa=fechaOrden_(a.vencimiento);const fb=fechaOrden_(b.vencimiento);/* 22/11/2026: lo que el stock de Red Bull no cubre con el mismo año-mes se saca de la fecha MÁS LARGA (no de la más cercana). */if(modo==="CERCANA"){return fb-fa;}const da=Math.abs(fa-fechaRb);const db=Math.abs(fb-fechaRb);if(da!==db){return da-db;}return fa-fb;});for(let i=0;i<candidatas.length&&restante>0;i++){const r=candidatas[i];const disponible=Math.max(0,Math.round(numero_(r.afNetoRedBull)));if(!disponible){continue;}const tomado=Math.min(restante,disponible);r.afNetoRedBull=disponible-tomado;r.afRbAplicado=numero_(r.afRbAplicado)+tomado;if(!Array.isArray(r.afRbCoincidencias)){r.afRbCoincidencias=[];}r.afRbCoincidencias.push({tipo:modo,vencimientoRb:String(vencimientoRb||"").trim(),cantidad:tomado});restante-=tomado;}return restante;}function consumirConPrioridad_(filas,codigo,vencimientoRb,cantidad){let restante=cantidad;restante=consumirEnFilas_(filas,codigo,vencimientoRb,restante,"EXACTA");restante=consumirEnFilas_(filas,codigo,vencimientoRb,restante,"MES");restante=consumirEnFilas_(filas,codigo,vencimientoRb,restante,"CERCANA");return restante;}rows.forEach(function(r){const actual=Math.max(0,numero_(r.bultosVto||0));r.afNoDespachable=afNoDespachableFrescura_(r,actual);const deposito=String(r.deposito||"").trim();const codigo=String(r.codigo||"").trim();const vencimiento=String(r.vencimiento||"").trim();const palletsFila=numero_(r.pallets||0);r.afRbAplicado=0;r.afRbCoincidencias=[];r.afNetoRedBull=actual;r.afDebioQuedar=actual;const noConsiderarAuto=actual>0&&palletsFila<1;const borrador=deposito&&codigo&&vencimiento?afDebioLeerRegistro_(deposito,codigo,vencimiento):null;r.afDebioNoConsiderarAuto=noConsiderarAuto;r.afDebioNoConsiderarManual=!!(borrador&&borrador.debioNoConsiderarDefinido===true&&borrador.debioNoConsiderar===true);r.afDebioNoConsiderar=borrador&&borrador.debioNoConsiderarDefinido===true?borrador.debioNoConsiderar===true:noConsiderarAuto;if(!deposito||!codigo||!vencimiento||vencimiento.toUpperCase()==="SIN VTO"){return;}const keyCodigo=deposito+"|"+codigo;if(!gruposCodigo[keyCodigo]){gruposCodigo[keyCodigo]=[];}gruposCodigo[keyCodigo].push(r);const grupoId=String(r.afGrupoEquiv||"").trim();if(!grupoId){return;}if(!gruposRedBull[grupoId]){gruposRedBull[grupoId]={grupoId:grupoId,deposito:deposito,codigos:[],filas:[],refs:[]};}const grupo=gruposRedBull[grupoId];if(grupo.codigos.indexOf(codigo)<0){grupo.codigos.push(codigo);}grupo.filas.push(r);if(Array.isArray(r.afRedBullRef)){r.afRedBullRef.forEach(function(ref){if(!ref)return;grupo.refs.push(ref);});}});Object.keys(gruposRedBull).forEach(function(grupoId){const grupo=gruposRedBull[grupoId];if(!grupo||!grupo.filas.length){return;}const codigosTxt=String(grupo.filas[0].afGrupoCodigos||"").trim();const codigosOrdenados=codigosTxt?codigosTxt.split("/").map(function(v){return String(v||"").trim();}).filter(Boolean):grupo.codigos.slice();const codigoBase=codigosOrdenados.length?codigosOrdenados[0]:"";const refs=(grupo.refs||[]).slice().sort(function(a,b){return(fechaOrden_(a&&a.vencimiento)-fechaOrden_(b&&b.vencimiento));});const codigosRb={};refs.forEach(function(ref){const codigoRb=String((ref&&ref.codigoRedBull)||"").trim();if(codigoRb){codigosRb[codigoRb]=true;}});const diferenciaDisponibleRb={};Object.keys(codigosRb).forEach(function(codigoRb){const filasRb=grupo.filas.filter(function(r){return(String(r.codigo||"").trim()===codigoRb);});const totalFisicoRb=filasRb.reduce(function(acc,r){return(acc+Math.max(0,numero_(r.bultosVto||0)));},0);const stockSapRb=filasRb.length?Math.max(0,numero_(filasRb[0].stockComparativo||0)):0;diferenciaDisponibleRb[codigoRb]=Math.max(0,Math.round(totalFisicoRb-stockSapRb));});grupo.rbSinUbicar=0;const refsPendientes=refs.map(function(ref){ref=ref||{};return{codigoRb:String(ref.codigoRedBull||"").trim(),vencimientoRb:String(ref.vencimiento||"").trim(),restante:Math.max(0,Math.round(numero_(ref.stockRedBull)))};});["EXACTA","MES","CERCANA"].forEach(function(modo){refsPendientes.forEach(function(itemRef){const codigoRb=itemRef.codigoRb;if(!codigoRb||!itemRef.vencimientoRb||itemRef.restante<=0){return;}const diferenciaRb=Math.max(0,Number(diferenciaDisponibleRb[codigoRb])||0);if(diferenciaRb<=0){return;}const objetivoRb=Math.min(itemRef.restante,diferenciaRb);const sinAplicarRb=consumirEnFilas_(grupo.filas,codigoRb,itemRef.vencimientoRb,objetivoRb,modo);const aplicadoRb=objetivoRb-sinAplicarRb;diferenciaDisponibleRb[codigoRb]=Math.max(0,diferenciaRb-aplicadoRb);itemRef.restante-=aplicadoRb;});});["EXACTA","MES","CERCANA"].forEach(function(modo){refsPendientes.forEach(function(itemRef){if(itemRef.restante<=0||!codigoBase||codigoBase===itemRef.codigoRb){return;}itemRef.restante=consumirEnFilas_(grupo.filas,codigoBase,itemRef.vencimientoRb,itemRef.restante,modo);});});refsPendientes.forEach(function(itemRef){if(itemRef.restante>0){grupo.rbSinUbicar+=itemRef.restante;}});grupo.filas.forEach(function(r){r.afRbSinUbicarGrupo=grupo.rbSinUbicar;});});Object.keys(gruposCodigo).forEach(function(key){const filas=gruposCodigo[key]||[];if(!filas.length){return;}const stockObjetivo=Math.max(0,numero_(filas[0].stockComparativo||0));filas.forEach(function(r){r.afDebioQuedar=Math.max(0,numero_(r.afNetoRedBull));});const totalNeto=filas.reduce(function(acc,r){return(acc+Math.max(0,numero_(r.afNetoRedBull)));},0);const diferenciaNeta=totalNeto-stockObjetivo;filas.forEach(function(r){r.afDiferenciaNetaRb=diferenciaNeta;r.diferencia=diferenciaNeta;if(String(r.estado||"").toUpperCase().trim()!=="SAP SIN FRESCURA"){r.estado=diferenciaNeta>0?"SOBRA EN FRESCURA":diferenciaNeta<0?"FALTA EN FRESCURA":"OK";}});if(diferenciaNeta>0){let aDescontar=diferenciaNeta;const normales=filas.filter(function(r){return(r.afDebioNoConsiderar!==true&&numero_(r.afDebioQuedar)>0);}).sort(function(a,b){return(fechaOrden_(a.vencimiento)-fechaOrden_(b.vencimiento));});const autoExcluidas=filas.filter(function(r){return(r.afDebioNoConsiderar===true&&r.afDebioNoConsiderarManual!==true&&numero_(r.afDebioQuedar)>0);}).sort(function(a,b){return(fechaOrden_(a.vencimiento)-fechaOrden_(b.vencimiento));});const elegibles=normales.concat(autoExcluidas);for(let i=0;i<elegibles.length&&aDescontar>0;i++){const r=elegibles[i];const disponible=Math.max(0,numero_(r.afDebioQuedar));const fijo=Math.min(disponible,Math.max(0,numero_(r.afNoDespachable)));const descuento=Math.min(disponible-fijo,aDescontar);r.afDebioQuedar=disponible-descuento;aDescontar-=descuento;}return;}if(diferenciaNeta<0){return;}});return rows;}
// frescura-layout-calculadora-bultos.html
function evaluarExpresionFrescura_(expr) {
let i = 0;
function saltarEspacios() {
while (expr[i] === " ") i++;
}
function parseNumero() {
saltarEspacios();
let inicio = i;
while (i < expr.length && /[0-9.]/.test(expr[i])) {
i++;
}
if (inicio === i) {
throw new Error("Número esperado");
}
let n = Number(expr.slice(inicio, i));
if (isNaN(n)) {
throw new Error("Número inválido");
}
return n;
}
function parseFactor() {
saltarEspacios();
if (expr[i] === "+") {
i++;
return parseFactor();
}
if (expr[i] === "-") {
i++;
return -parseFactor();
}
if (expr[i] === "(") {
i++;
let val = parseSumaResta();
saltarEspacios();
if (expr[i] !== ")") {
throw new Error("Falta cerrar paréntesis");
}
i++;
return val;
}
return parseNumero();
}
function parseMultiplicaDivide() {
let val = parseFactor();
while (i < expr.length) {
saltarEspacios();
let op = expr[i];
if (op !== "*" && op !== "/") break;
i++;
let der = parseFactor();
if (op === "*") {
val = val * der;
} else {
if (der === 0) throw new Error("División por cero");
val = val / der;
}
}
return val;
}
function parseSumaResta() {
let val = parseMultiplicaDivide();
while (i < expr.length) {
saltarEspacios();
let op = expr[i];
if (op !== "+" && op !== "-") break;
i++;
let der = parseMultiplicaDivide();
if (op === "+") {
val = val + der;
} else {
val = val - der;
}
}
return val;
}
let resultado = parseSumaResta();
saltarEspacios();
if (i !== expr.length) {
throw new Error("Texto sobrante");
}
return resultado;
}
// frescura-layout-calculadora-bultos.html
function resolverCampoCalculadoraFrescura_(valor, permitirVacio) {
let txt = String(valor === null || valor === undefined ? "" : valor).trim();
if (txt === "") {
return permitirVacio
? { ok: true, vacio: true, valor: "" }
: { ok: false, message: "El campo no puede quedar vacío." };
}
txt = txt
.replace(/,/g, ".")
.replace(/x/gi, "*")
.replace(/×/g, "*")
.replace(/÷/g, "/")
.replace(/\s+/g, "");
if (!/^[0-9+\-*/().]+$/.test(txt)) {
return {
ok: false,
message: "Solo podés usar números y + - * / ( )."
};
}
try {
const valorCalculado = evaluarExpresionFrescura_(txt);
if (!isFinite(valorCalculado) || isNaN(valorCalculado)) {
return { ok: false, message: "La cuenta no dio un número válido." };
}
if (valorCalculado < 0) {
return { ok: false, message: "No se permiten valores negativos." };
}
const entero = Math.round(valorCalculado);
return {
ok: true,
vacio: false,
valor: entero
};
} catch (e) {
return {
ok: false,
message: "Cuenta inválida. Revisá paréntesis u operadores."
};
}
}
// reporte-frescura-fefo-generar-servidor.gs
function fefoArmarPosicion_(nave,pasillo,posicion){const naveTexto=String(nave===null||nave===undefined?"":nave).toUpperCase().trim();const pasilloTexto=String(pasillo===null||pasillo===undefined?"":pasillo).toUpperCase().trim();const posicionTexto=String(posicion===null||posicion===undefined?"":posicion).toUpperCase().trim();if(!naveTexto&&!pasilloTexto&&!posicionTexto){return "SIN-POS";}const naveNumero=naveTexto.replace(/^NAVE\s*/i,"").replace(/^N\s*/i,"").replace(/[^\d]/g,"");const pasilloLimpio=pasilloTexto.replace(/^PASILLO\s*/i,"").replace(/^P\s*/i,"").replace(/[^A-D1-4]/g,"");const mapaPasillos={A:"1",B:"2",C:"3",D:"4","1":"1","2":"2","3":"3","4":"4"};const pasilloNumero=mapaPasillos[pasilloLimpio]||"";const posicionNumero=posicionTexto.replace(/^POSICION\s*/i,"").replace(/^POS\s*/i,"").replace(/[^\d]/g,"");if(!naveNumero||!pasilloNumero||!posicionNumero){return "SIN-POS";}return(naveNumero+pasilloNumero+posicionNumero);}
// reporte-frescura-fefo-generar-servidor.gs
function fefoLimpiarPosicionCsv_(posicion){let p=String(posicion===null||posicion===undefined?"":posicion).toUpperCase().trim().replace(/[\s\-–—_]+/g,"");if(!p){return "";}if(/^\d+$/.test(p)){return p;}const tecnicaAnterior=p.match(/^N9PZ(\d+)$/);if(tecnicaAnterior){const correlativo=String(Number(tecnicaAnterior[1])||1).padStart(3,"0");return "99"+correlativo;}let coincidencia=p.match(/^N?(\d+)P([ABCD1-4])(?:POS)?(\d+)$/);if(coincidencia){const mapaPasillos={A:"1",B:"2",C:"3",D:"4","1":"1","2":"2","3":"3","4":"4"};const naveNumero=coincidencia[1];const pasilloNumero=mapaPasillos[coincidencia[2]]||"";const posicionNumero=coincidencia[3];if(naveNumero&&pasilloNumero&&posicionNumero){return(naveNumero+pasilloNumero+posicionNumero);}}coincidencia=p.match(/^NAVE(\d+)PASILLO([ABCD1-4])(?:POSICION|POS)?(\d+)$/);if(coincidencia){const mapaPasillos={A:"1",B:"2",C:"3",D:"4","1":"1","2":"2","3":"3","4":"4"};return(coincidencia[1]+mapaPasillos[coincidencia[2]]+coincidencia[3]);}return p;}
// reporte-frescura-fefo-generar-servidor.gs
function fefoPosicionValidaCsv_(posicion){const p=String(posicion===null||posicion===undefined?"":posicion).toUpperCase().trim();if(!p){return false;}if(p==="SIN-POS"||p==="SIN POS"||p.indexOf("?")>=0){return false;}return /^\d+$/.test(p);}
// reporte-frescura-fefo-generar-servidor.gs
function fefoNombrePosicionTecnicaCsv_(correlativo){const numero=Math.max(1,Math.floor(Number(correlativo||1)));const correlativoTexto=String(numero).padStart(3,"0");return "99"+correlativoTexto;}
// reporte-frescura-fefo-generar-servidor.gs
function fefoNumerarPosicionesCompartidasCsv_(filasExport){if(!Array.isArray(filasExport)||!filasExport.length){return;}const candidatosPorBase={};filasExport.forEach(function(fila,index){if(!fila||fila.length<8){return;}const posicion=fefoLimpiarPosicionCsv_(fila[7]);fila[7]=posicion;const coincidencia=posicion.match(/^(\d{4,5})(\d{2})$/);if(!coincidencia){return;}const base=coincidencia[1];const sufijo=Number(coincidencia[2]);if(!sufijo||sufijo<1||sufijo>99){return;}if(!candidatosPorBase[base]){candidatosPorBase[base]=[];}candidatosPorBase[base].push({fila:fila,index:index,posicion:posicion,sufijo:sufijo});});Object.keys(candidatosPorBase).forEach(function(base){const grupo=candidatosPorBase[base];if(grupo.length<2){return;}const sufijos=grupo.map(function(item){return item.sufijo;}).filter(function(valor,index,lista){return lista.indexOf(valor)===index;}).sort(function(a,b){return a-b;});let secuenciaValida=sufijos.length>=2&&sufijos[0]===1;if(secuenciaValida){for(let i=0;i<sufijos.length;i++
){if(sufijos[i]!==i+1){secuenciaValida=false;break;}}}if(!secuenciaValida){return;}grupo.forEach(function(item){item.fila[7]=base;});});const posiciones={};filasExport.forEach(function(fila,index){if(!fila||fila.length<8){return;}const posicion=fefoLimpiarPosicionCsv_(fila[7]);const codigo=String(fila[3]||"").trim();if(!posicion||!codigo){return;}fila[7]=posicion;if(!posiciones[posicion]){posiciones[posicion]={codigos:[],filas:[]};}if(posiciones[posicion].codigos.indexOf(codigo)===-1){posiciones[posicion].codigos.push(codigo);}posiciones[posicion].filas.push({fila:fila,codigo:codigo,index:index});});Object.keys(posiciones).forEach(function(posicionBase){const grupo=posiciones[posicionBase];if(grupo.codigos.length<=1){return;}const codigos=grupo.codigos.slice().sort(function(a,b){return String(a).localeCompare(String(b),"es",{numeric:true});});const numeroPorCodigo={};codigos.forEach(function(codigo,index){numeroPorCodigo[codigo]=String(index+1);});grupo.filas.forEach(function(item){const numero=numeroPorCodigo[item.codigo];item.fila[7]=posicionBase+numero;});});}
// reporte-frescura-fefo-generar-servidor.gs
function fefoCrearCsv_(filas){return filas.map(function(fila){return fila.map(function(v){let s=String(v===null||v===undefined?"":v);if(s.indexOf(";")>=0||s.indexOf('"')>=0||s.indexOf("\n")>=0){s='"'+s.replace(/"/g,'""')+'"';}return s;}).join(";");}).join("\r\n");}
// reporte-frescura-csv-fefo-servidor.gs
function frescuraCsvCategoriaExcluida_(categoria) {
  const c = String(categoria || "").toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  if (!c) return false;
  return c.indexOf("INSUMO") >= 0 || c.indexOf("BOX") >= 0 || c.indexOf("PALLET") >= 0 || c.indexOf("PALET") >= 0;
}
