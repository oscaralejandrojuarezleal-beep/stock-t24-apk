// LÓGICA DE LA CLÁSICA (viajes y despachos): copiada tal cual del código de Stock. No cambiar acá: cambiar allá y volver a copiar.
// Lo único propio son los datos que lee: dbLayout, la capacidad de cada nave y el maestro salen de lo que ya tiene cargado la app nueva.
let dbLayout=null,MOV_RAPIDO_VACIAS_={},META_VJ=null,DI_PORTON='';
const movRapidoMetaLocal_=()=>META_VJ,movRapidoSku_=(f,c)=>{const p=PP[c];return p&&!p.d.startsWith('Código ')?{descripcion:p.d,bultosPorPallet:p.bpp,apilabilidad:p.ap||0}:null},diDeposito_=()=>DN0[dep],diPortonNave4Valor_=()=>DI_PORTON,obtenerDepositoActivo=diDeposito_;
// ingreso-precarga-rapida.html
function movRapidoDep_(v){const d=String(v||"").trim().toUpperCase().replace(/\s+/g," ");if(d==="CAMPANA"||d==="F522"){return"CAMPANA";}if(d==="ESCOBAR"||d==="ESCOBAR2"||d==="ESCOBAR 2"||d==="F708"){return"ESCOBAR 2";}return d;}
// ingreso-precarga-rapida.html
function movRapidoClavePos_(dep,nave,pasillo,posicion){return[movRapidoDep_(dep),String(nave||"").trim().toUpperCase(),String(pasillo||"").trim().toUpperCase(),String(posicion||"").trim().toUpperCase()].join("|");}
// ingreso-precarga-rapida.html
function movRapidoCatalogoDb_(dep){if(typeof dbLayout==="undefined"||!dbLayout){return null;}dep=movRapidoDep_(dep);const naves=Object.keys(dbLayout).sort(function(a,b){return String(a).localeCompare(String(b),"es",{numeric:true});}).map(function(nave){const pasillos=Object.keys(dbLayout[nave]||{}).filter(function(p){return(p!=="_orden");}).sort(function(a,b){return String(a).localeCompare(String(b),"es",{numeric:true});}).map(function(pasillo){const bloque=dbLayout[nave][pasillo]||{};const orden=Array.isArray(bloque._orden)&&bloque._orden.length?bloque._orden.slice():Object.keys(bloque).filter(function(p){return(p!=="_orden");});return{pasillo:pasillo,posiciones:orden.map(function(posicion,i){return{clave:movRapidoClavePos_(dep,nave,pasillo,posicion),posicion:posicion,orden:i+1,tipo:"",estibaId:"",lado:"UNICO",pareja:"",esDoble:false,esIndividual:true};})};});return{nave:nave,pasillos:pasillos};});return{deposito:dep,navePredeterminada:"",naves:naves};}
// ingreso-precarga-rapida.html
function movRapidoCatalogo_(dep){const meta=movRapidoMetaLocal_(dep);return(meta&&meta.catalogo?meta.catalogo:movRapidoCatalogoDb_(dep));}
// ingreso-precarga-rapida.html
function movRapidoEsVacia_(nave,pasillo,posicion){if(typeof dbLayout==="undefined"||!dbLayout){return false;}const articulos=dbLayout[nave]&&dbLayout[nave][pasillo]?dbLayout[nave][pasillo][posicion]:null;return(Array.isArray(articulos)&&!articulos.some(function(x){return(String((x&&x.codigo)||"").trim()!=="");}));}
// ingreso-precarga-rapida.html
function movRapidoReconstruirVacias_(dep){dep=movRapidoDep_(dep);const catalogo=movRapidoCatalogo_(dep);const vacias=[];if(!catalogo||!Array.isArray(catalogo.naves)){MOV_RAPIDO_VACIAS_[dep]=vacias;return vacias;}catalogo.naves.forEach(function(nave){(nave.pasillos||[]).forEach(function(pasillo){(pasillo.posiciones||[]).forEach(function(posicion){if(movRapidoEsVacia_(nave.nave,pasillo.pasillo,posicion.posicion)){vacias.push(Object.assign({nave:nave.nave,pasillo:pasillo.pasillo},posicion));}});});});MOV_RAPIDO_VACIAS_[dep]=vacias;return vacias;}
// ingreso-precarga-rapida.html
// 30/12/2026: cuánto entra en una estiba. "piramidal" y el piso propio de cada posición son datos del Layout, no reglas del depósito.
function movEstibaCap_(base,apila,piramidal){base=Number(base)||0;apila=Number(apila)||0;if(base<=0||apila<=0)return null;const menos=piramidal?1:0;if(Math.abs(apila-2.5)<0.001){const baja=base*2,alta=base*3-menos;return{tipo:"DOS_Y_MEDIO",lado:alta,baja:baja,alta:alta,pareja:baja+alta};}const lado=Math.max(0,Math.floor(base*apila+0.000001)-(Math.abs(apila-3)<0.001?menos:0));return{tipo:"NORMAL",lado:lado,baja:lado,alta:lado,pareja:lado*2};}
// Cuántos pallets del producto entran en una posición, según lo que tenga la de al lado. A 2,5 la media altura de arriba apoya en las dos: recién se usa cuando la otra llegó a 2.
function movEstibaEntran_(cap,par){if(!cap)return null;if(cap.tipo!=="DOS_Y_MEDIO")return cap.lado;if(!par||par.otro||par.q<cap.baja-0.000001)return cap.baja;return Math.max(cap.baja,Math.floor(cap.pareja-par.q+0.000001));}
function movRapidoCapacidad_(dep,posicion,apilabilidad){const meta=movRapidoMetaLocal_(dep);const N=v=>String(v||"").trim().toUpperCase(),kp=N(posicion.nave)+"|"+N(posicion.pasillo);const capacidad=meta&&meta.capacidades?meta.capacidades[kp]:null;if(!capacidad){return null;}if(N(posicion.tipo)==="RACK"||N(capacidad.tipo)==="RACK"){return{tipo:"RACK",lado:1,baja:1,alta:1,pareja:2};}const propia=meta.pisoPos&&posicion.posicion!==undefined?meta.pisoPos[kp+"|"+N(posicion.posicion)]:undefined;return movEstibaCap_(propia===undefined?capacidad.capacidadPiso:propia,apilabilidad,meta.piramidal===true);}
// ingreso-precarga-rapida.html
function movRapidoAlternativasLocales_(dep,disponibles,bpp,apilabilidad){
const opciones=[];
(disponibles||[]).forEach(grupo=>{
const posiciones=(grupo.posiciones||[]).slice();
if(!posiciones.length||posiciones.length>2)return;
const cap=movRapidoCapacidad_(dep,posiciones[0],apilabilidad);
if(!cap)return;
const doble=posiciones.length===2&&posiciones.every(p=>p.esDoble===true);
if(posiciones.length===2&&!doble)return;
const limites=cap.tipo==='DOS_Y_MEDIO'?(doble?[cap.baja,cap.alta]:[cap.baja]):posiciones.map(()=>cap.lado);
const pasosMaximos=posiciones.map((p,i)=>({accion:'GUARDAR',nave:p.nave,pasillo:p.pasillo,posicion:p.posicion,clave:p.clave,estibaId:p.estibaId||grupo.estibaId,lado:p.lado||'',pareja:p.pareja||'',tipoUnidad:doble?'DOBLE':'INDIVIDUAL',total:Math.max(0,Math.floor((Number(limites[i])||0)*bpp))}));
const disponible=pasosMaximos.reduce((t,p)=>t+p.total,0);
if(disponible<=0)return;
opciones.push({estibaId:grupo.estibaId,tipoUnidad:doble?'DOBLE':'INDIVIDUAL',motivo:doble?'DOBLE VACIA':String(posiciones[0].tipo||'').toUpperCase()==='RACK'?'RACK VACIO':'INDIVIDUAL VACIA',nave:posiciones[0].nave,pasillo:posiciones[0].pasillo,posiciones,capacidadDisponible:disponible,contieneCompatible:false,pasosMaximos,_cap:cap,_ocup:posiciones.map(()=>0),_doble:doble});
});
return{total:opciones.length,lista:opciones.slice(0,80)};
}
// ingreso-precarga-rapida.html
function movRapidoCompatiblesLocales_(dep,meta,codigo,vencimiento,bpp,apilabilidad,solicitud){
if(typeof dbLayout==='undefined'||!dbLayout||!meta||!meta.catalogo)return [];
const fecha=v=>{const s=String(v||'').trim();let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return new Date(Number(m[1]),Number(m[2])-1,Number(m[3])).getTime();m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);if(m){let y=Number(m[3]);if(y<100)y+=2000;return new Date(y,Number(m[2])-1,Number(m[1])).getTime();}return 0;};
const objetivo=fecha(vencimiento);if(!objetivo)return [];
const naveFiltro=solicitud.filtrarPorNave&&String(solicitud.navePreferida||'-')!=='-'?String(solicitud.navePreferida).toUpperCase():'';
const grupos={};
meta.catalogo.naves.forEach(n=>(n.pasillos||[]).forEach(pa=>(pa.posiciones||[]).forEach(po=>{
const item=Object.assign({nave:n.nave,pasillo:pa.pasillo},po);
if(String(item.nave||'').toUpperCase()==='ZONA_X')return;
if(naveFiltro&&String(item.nave).toUpperCase()!==naveFiltro)return;
const id=item.estibaId?'E|'+item.estibaId:'P|'+item.clave;
(grupos[id]=grupos[id]||{estibaId:item.estibaId||item.clave,posiciones:[],orden:Number(item.orden)||999999}).posiciones.push(item);
})));
const salida=[];
Object.keys(grupos).forEach(k=>{
const g=grupos[k];
if(g.posiciones.length>2)return;
let compatible=false,apta=true;
const ocupacion=g.posiciones.map(po=>{
const lista=dbLayout[po.nave]&&dbLayout[po.nave][po.pasillo]?dbLayout[po.nave][po.pasillo][po.posicion]:null;
if(!Array.isArray(lista)){apta=false;return 0;}
let pallets=0;
lista.forEach(x=>{
if(!x||!String(x.codigo||'').trim())return;
if(String(x.bloqueado||'').trim().toUpperCase()==='SI'||String(x.codigo).trim()!==codigo){apta=false;return;}
const d=fecha(x.vencimiento);
if(!d||Math.abs(d-objetivo)>7*86400000){apta=false;return;}
compatible=true;
const total=Number(x.totalBultos)||((Number(x.cantPallets)||0)*bpp+(Number(x.bultos)||0));
pallets+=total/bpp;
});
return pallets;
});
if(!apta||!compatible)return;
const cap=movRapidoCapacidad_(dep,g.posiciones[0],apilabilidad);if(!cap)return;
const doble=g.posiciones.length===2;
let limites=cap.tipo==='DOS_Y_MEDIO'?(doble?[cap.alta,cap.baja]:[cap.baja]):g.posiciones.map(()=>cap.lado);
if(cap.tipo==='DOS_Y_MEDIO'&&doble&&ocupacion[1]>ocupacion[0])limites=[cap.baja,cap.alta];
const pasosMaximos=g.posiciones.map((po,i)=>({accion:'GUARDAR',nave:po.nave,pasillo:po.pasillo,posicion:po.posicion,clave:po.clave,estibaId:po.estibaId||g.estibaId,lado:po.lado||'',pareja:po.pareja||'',tipoUnidad:doble?'DOBLE':'INDIVIDUAL',nivel:'COMPATIBLE',total:Math.max(0,Math.floor((Number(limites[i])-ocupacion[i])*bpp+0.000001))}));
const disponible=pasosMaximos.reduce((t,p)=>t+p.total,0);
if(disponible<=0)return;
salida.push({estibaId:g.estibaId,tipoUnidad:doble?'DOBLE':'INDIVIDUAL',motivo:'COMPLETAR COMPATIBLE',nave:g.posiciones[0].nave,pasillo:g.posiciones[0].pasillo,posiciones:g.posiciones,capacidadDisponible:disponible,contieneCompatible:true,pasosMaximos,orden:g.orden,_cap:cap,_ocup:ocupacion.slice(),_doble:doble});
});
return salida.sort((a,b)=>a.orden-b.orden);
}
// ingreso-precarga-rapida.html
function movRapidoRespuestaSugerida_(fila,solicitud){
const dep=movRapidoDep_(solicitud.deposito);
const meta=movRapidoMetaLocal_(dep);
if(!meta||!meta.catalogo||!meta.capacidades||typeof dbLayout==="undefined"||!dbLayout){return null;}
const codigo=String(solicitud.codigo||"").replace(/\D/g,"");
const articulo=movRapidoSku_(fila,codigo);
if(!articulo){return null;}
const bpp=Number(articulo.bultosPorPallet||articulo.cantPorPallet)||0;
const apilabilidad=Number(articulo.apilabilidad)||0;
const totalPedido=Math.round((Number(solicitud.pallets)||0)*bpp+(Number(solicitud.bultos)||0));
if(bpp<=0||apilabilidad<=0||totalPedido<=0){return null;}
const vacias=movRapidoReconstruirVacias_(dep);
const mapaVacias={};
vacias.forEach(function(posicion){mapaVacias[posicion.clave]=true;});
const grupos={};
meta.catalogo.naves.forEach(function(nave){(nave.pasillos||[]).forEach(function(pasillo){(pasillo.posiciones||[]).forEach(function(posicion){const item=Object.assign({nave:nave.nave,pasillo:pasillo.pasillo},posicion);if(String(item.nave||"").toUpperCase()==="ZONA_X"){return;}const id=item.estibaId?"E|"+item.estibaId:"P|"+item.clave;if(!grupos[id]){grupos[id]={estibaId:item.estibaId||item.clave,posiciones:[],orden:Number(item.orden)||999999};}grupos[id].posiciones.push(item);});});});
const disponibles=Object.keys(grupos).map(function(clave){return grupos[clave];}).filter(function(grupo){return(grupo.posiciones.length>0&&grupo.posiciones.every(function(posicion){return(mapaVacias[posicion.clave]===true)&&(!solicitud.filtrarPorNave||String(solicitud.navePreferida||"-")==="-"||String(posicion.nave).toUpperCase()===String(solicitud.navePreferida).toUpperCase());}));}).sort(function(a,b){return(a.orden-b.orden);});
let palletsPendientes=Math.floor(totalPedido/bpp),sueltosPendientes=totalPedido%bpp;
const pasos=[];
const usadas=[];
const unidades=[];
const cargarUnidad=function(u){
if(palletsPendientes<=0)return;
const r=movRapidoRepartirEstiba_(palletsPendientes,u.ocup,u.cap,u.doble);
const suma=r[0]+(r[1]||0);
if(suma<=0)return;
u.asig=r;palletsPendientes-=suma;unidades.push(u);
};
const compatibles=solicitud.incluirSimilares===true?movRapidoCompatiblesLocales_(dep,meta,codigo,solicitud.vencimiento,bpp,apilabilidad,solicitud):[];
compatibles.forEach(function(a){
cargarUnidad({estibaId:a.estibaId,posiciones:a.posiciones,pasosBase:a.pasosMaximos,cap:a._cap,ocup:a._ocup||a.posiciones.map(()=>0),doble:a._doble===true,nivel:'COMPATIBLE'});
});
const unidadVacia=function(grupo){
grupo.posiciones.sort(function(a,b){const ordenLado={A:1,B:2,UNICO:3};return((ordenLado[String(a.lado||"").toUpperCase()]||99)-(ordenLado[String(b.lado||"").toUpperCase()]||99))||String(a.posicion).localeCompare(String(b.posicion),"es",{numeric:true});});
const capacidad=movRapidoCapacidad_(dep,grupo.posiciones[0],apilabilidad);
if(!capacidad||grupo.posiciones.length>2)return null;
const esDoble=grupo.posiciones.length===2&&grupo.posiciones.some(function(posicion){return(posicion.esDoble===true);});
if(grupo.posiciones.length===2&&!esDoble)return null;
return{estibaId:grupo.estibaId,posiciones:grupo.posiciones,cap:capacidad,ocup:grupo.posiciones.map(()=>0),doble:esDoble,nivel:'VACIA'};
};
const vaciasUnidades=disponibles.map(unidadVacia).filter(Boolean);
vaciasUnidades.forEach(cargarUnidad);
if(sueltosPendientes>0){
const fraccion=sueltosPendientes/bpp;
const probar=function(u){
const asig=u.asig||u.posiciones.map(()=>0);
const orden=asig.map((v,i)=>i).sort((x,y)=>((u.ocup[x]||0)+asig[x])-((u.ocup[y]||0)+asig[y])||x-y);
for(const i of orden){const prueba=asig.slice();prueba[i]+=fraccion;if(movRapidoAdmiteEstiba_(u.ocup,prueba,u.cap,u.doble)){u.sueltos=u.sueltos||asig.map(()=>0);u.sueltos[i]+=sueltosPendientes;if(!u.asig){u.asig=asig;unidades.push(u);}sueltosPendientes=0;return true;}}
return false;
};
const candidatas=unidades.slice().reverse().concat(compatibles.map(a=>({estibaId:a.estibaId,posiciones:a.posiciones,pasosBase:a.pasosMaximos,cap:a._cap,ocup:a._ocup||a.posiciones.map(()=>0),doble:a._doble===true,nivel:'COMPATIBLE'})),vaciasUnidades.filter(u=>!u.asig));
candidatas.some(probar);
}
unidades.forEach(function(u){
let uso=false;
u.posiciones.forEach(function(posicion,i){
const total=Math.round((u.asig[i]||0)*bpp+((u.sueltos&&u.sueltos[i])||0));
if(total<=0)return;
const base=u.pasosBase&&u.pasosBase[i]?u.pasosBase[i]:{accion:"GUARDAR",nave:posicion.nave,pasillo:posicion.pasillo,posicion:posicion.posicion,clave:posicion.clave,estibaId:posicion.estibaId||u.estibaId,tipoUnidad:u.doble?"DOBLE":(posicion.tipo||u.cap.tipo),lado:posicion.lado||"",pareja:posicion.pareja||""};
pasos.push(Object.assign({},base,{nivel:u.nivel,total:total,pallets:Math.floor(total/bpp),bultos:total%bpp}));
uso=true;
});
if(uso&&usadas.indexOf(u.estibaId)<0)usadas.push(u.estibaId);
});
const pendiente=palletsPendientes*bpp+sueltosPendientes;
const completa=pendiente<=0,alternativasLocales=movRapidoAlternativasLocales_(dep,disponibles,bpp,apilabilidad);
const alternativas=compatibles.concat(alternativasLocales.lista).slice(0,80);
return{encontrado:true,descripcion:articulo.descripcion||"",bpp:bpp,apilabilidad:apilabilidad,totalPedido:totalPedido,modoRapido:true,catalogo:meta.catalogo,validacionManual:[],recomendadaIds:usadas,alternativas:alternativas,totalAlternativas:compatibles.length+alternativasLocales.total,resumen:completa?((compatibles.length?"Completa estibas del mismo SKU y usa vacías":"Sólo posiciones totalmente vacías")+" · "+vacias.length+" vacías en memoria."):"No alcanzan las posiciones disponibles.",plan:{status:completa?"OK":"ERROR",message:completa?"Propuesta rápida lista.":"No alcanzan las posiciones disponibles. Usá ELECCIÓN LIBRE.",totalPedido:totalPedido,disponible:totalPedido-Math.max(0,pendiente),faltante:Math.max(0,pendiente),pasos:completa?pasos:[]}};
}
// ingreso-precarga-rapida.html
function movRapidoNormalizarParejas_(catalogo){
if(!catalogo||!Array.isArray(catalogo.naves)||catalogo._t24ParejasV2)return catalogo;
const U=v=>String(v||"").trim().toUpperCase();
const partes=v=>{const m=String(v||"").trim().match(/^(.*?)(\d+)$/);return m?{pre:m[1].toUpperCase(),n:Number(m[2])}:null;};
const seguidas=(a,b)=>{const x=partes(a.posicion),y=partes(b.posicion);return!!(x&&y&&x.pre===y.pre&&y.n===x.n+1);};
catalogo.naves.forEach(function(nave){(nave.pasillos||[]).forEach(function(pasillo){
const grupos={};
(pasillo.posiciones||[]).forEach(function(p){
const id=String(p.estibaIdConfig||p.estibaId||"").trim();
if(!id||p.esDoble!==true)return;
(grupos[id]||(grupos[id]=[])).push(p);
});
Object.keys(grupos).forEach(function(id){
const lista=grupos[id].sort(function(a,b){return String(a.posicion||"").localeCompare(String(b.posicion||""),"es",{numeric:true})||(Number(a.orden)||0)-(Number(b.orden)||0);});
for(let i=0;i<lista.length;i+=2){
const a=lista[i],b=lista[i+1];
const valida=!!b&&seguidas(a,b)&&(!a.pareja||U(a.pareja)===U(b.posicion)||lista.length>2)&&(!b.pareja||U(b.pareja)===U(a.posicion)||lista.length>2)&&!(a.lado&&b.lado&&U(a.lado)===U(b.lado)&&U(a.lado)!=="UNICO");
if(valida){
const nuevo=id+"#"+a.posicion+"-"+b.posicion;
[a,b].forEach(function(p,k){p.estibaIdConfig=id;p.estibaId=nuevo;p.pareja=String((k?a:b).posicion);p.esDoble=true;p.esIndividual=false;if(!p.lado||U(p.lado)==="UNICO")p.lado=k?"B":"A";});
}else{
[a,b].filter(Boolean).forEach(function(p){p.estibaIdConfig=id;p.estibaId=id+"#"+p.posicion;p.pareja="";p.esDoble=false;p.esIndividual=true;p.lado="UNICO";});
if(b&&!valida)i--; // la segunda puede formar pareja con la siguiente
}
}
});
});});
catalogo._t24ParejasV2=true;
return catalogo;
}
// ingreso-precarga-rapida.html
function movRapidoAdmiteEstiba_(ocup,agregado,cap,doble){
const m=0.000001;ocup=ocup||[];
const fin=agregado.map((v,i)=>(Number(ocup[i])||0)+(Number(v)||0));
if(!cap)return false;
if(!doble){
const lim=cap.tipo==="DOS_Y_MEDIO"?Number(cap.baja):Number(cap.lado);
return fin[0]<=lim+m;
}
if(cap.tipo==="DOS_Y_MEDIO"){
const baja=Number(cap.baja)||0,alta=Number(cap.alta)||0,pareja=Number(cap.pareja)||baja+alta;
if(fin[0]>alta+m||fin[1]>alta+m)return false;
if(fin[0]>baja+m&&fin[1]>baja+m)return false;
return fin[0]+fin[1]<=pareja+m;
}
const lado=Number(cap.lado)||0;
return fin[0]<=lado+m&&fin[1]<=lado+m;
}
// ingreso-precarga-rapida.html
function movRapidoRepartirEstiba_(pallets,ocup,cap,doble){
pallets=Math.max(0,Math.floor(Number(pallets)||0));ocup=ocup||[0,0];
if(!cap||pallets<=0)return doble?[0,0]:[0];
if(!doble){
for(let n=pallets;n>0;n--)if(movRapidoAdmiteEstiba_(ocup,[n],cap,false))return[n];
return[0];
}
const baja=Number(cap.baja)||0,corona=cap.tipo==="DOS_Y_MEDIO";
for(let n=pallets;n>0;n--){
let mejor=null;
for(let a=n;a>=0;a--){
const b=n-a;
if(!movRapidoAdmiteEstiba_(ocup,[a,b],cap,true))continue;
const fa=(Number(ocup[0])||0)+a,fb=(Number(ocup[1])||0)+b;
const clave=[Math.abs(fa-fb),corona&&fa>baja+0.000001?1:0,fa<fb?1:0];
if(!mejor||clave[0]<mejor.k[0]-0.000001||(Math.abs(clave[0]-mejor.k[0])<0.000001&&(clave[1]<mejor.k[1]||(clave[1]===mejor.k[1]&&clave[2]<mejor.k[2]))))mejor={a:a,b:b,k:clave};
}
if(mejor)return[mejor.a,mejor.b];
}
return[0,0];
}
// despachos.html
function diNormLocal_(v){return String(v===null||v===undefined?"":v).trim();}
// despachos.html
function diUpperLocal_(v){return diNormLocal_(v).toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}
// despachos.html
function diNumeroTexto_(
valor
) {
return Number(
valor || 0
).toLocaleString(
"es-AR",
{
maximumFractionDigits:
3
}
);
}
// despachos.html
// Pallets y sueltos de una cantidad. Hay productos con pallet de 317,8 bultos: sin esto, 5 pallets salían como 4 pallets + 317
function ptB(t,b){t=Number(t)||0;b=Number(b)||0;if(b<=0)return[0,Math.round(t)];const p=Math.floor((t+.5)/b);return[p,Math.max(0,Math.round(t-p*b))]}
function diCantidadTexto_(
total,
bpp
) {
total =
Math.max(
0,
Math.round(
Number(
total
) || 0
)
);
bpp = Number(bpp) || 0;
if (bpp <= 0) {
return (
diNumeroTexto_(
total
) +
" bultos"
);
}
const pallets = ptB(total, bpp)[0];
const bultos = ptB(total, bpp)[1];
if (
pallets > 0 &&
bultos > 0
) {
return (
pallets +
(
pallets === 1
? " pallet"
: " pallets"
) +
" + " +
bultos +
(
bultos === 1
? " bulto"
: " bultos"
)
);
}
if (pallets > 0) {
return (
pallets +
(
pallets === 1
? " pallet"
: " pallets"
)
);
}
return (
bultos +
(
bultos === 1
? " bulto"
: " bultos"
)
);
}
// despachos.html
function diCompararNaturalLocal_(a,b){var A=String(a||"").toUpperCase().match(/\d+|\D+/g)||[],B=String(b||"").toUpperCase().match(/\d+|\D+/g)||[],n=Math.max(A.length,B.length);for(var i=0;i<n;i++){if(A[i]===undefined)return-1;if(B[i]===undefined)return 1;var na=/^\d+$/.test(A[i]),nb=/^\d+$/.test(B[i]);if(na&&nb){var d=Number(A[i])-Number(B[i]);if(d)return d;}else if(A[i]!==B[i])return A[i]<B[i]?-1:1;}return 0;}
// despachos.html
function diPosicionOperativaLocal_(posicion){var t=diUpperLocal_(posicion);return!!t&&t!=="-"&&t.indexOf("DERRAME")<0&&t.indexOf("BUFFER")<0&&t.indexOf("ZONA_X")<0;}
// despachos-guardar-imprimir-whatsapp.html
function diEsCampana_(){return diUpperLocal_(diDeposito_()).indexOf("CAMPANA")>=0;}
// despachos-guardar-imprimir-whatsapp.html
function diNaveNumero_(nave){var t=diUpperLocal_(nave),m=t.match(/\d+/);return m?String(Number(m[0])):(t||"-");}
// despachos-guardar-imprimir-whatsapp.html
function diPasilloLetra_(pasillo){var t=diUpperLocal_(pasillo).replace(/PASILLO/g,"").trim(),m=t.match(/[A-Z]/);return m?m[0]:t;}
// despachos-guardar-imprimir-whatsapp.html
function diMovimientoCambio_(c){return Math.max(0,Math.round((Number(c&&c.totalOriginal)||0)-(Number(c&&c.totalFinal)||0)));}
// despachos-guardar-imprimir-whatsapp.html
function diSectorCarga_(c){
var nave=diNaveNumero_(c&&c.nave);
if(!diEsCampana_())return{clave:"",nave:nave,porton:"",titulo:""};
var porton="";
if(nave==="3"){var p=diPasilloLetra_(c&&c.pasillo);porton=(p==="C"||p==="D")?"3":(p==="A"||p==="B")?"4":"A DEFINIR";}
else if(nave==="4"){porton=diPortonNave4Valor_()||"A DEFINIR";}
return{clave:nave+"|"+porton,nave:nave,porton:porton,titulo:"NAVE "+nave+(porton?" · PORTÓN "+porton:"")};
}
// despachos-guardar-imprimir-whatsapp.html
function diAgruparPorSector_(cambios){
var sectores={},orden=[];
(Array.isArray(cambios)?cambios:[]).forEach(function(c){
c=c||{};var codigo=String(c.codigo||"").trim(),mov=diMovimientoCambio_(c);
if(!codigo||mov<=0)return;
var s=diSectorCarga_(c);
if(!sectores[s.clave]){sectores[s.clave]={sector:s,codigos:{},ordenCodigos:[]};orden.push(s.clave);}
var sec=sectores[s.clave],bpp=Math.max(0,Number(c.bpp)||0);
if(!sec.codigos[codigo]){sec.codigos[codigo]={codigo:codigo,descripcion:String(c.descripcion||"").trim(),bpp:bpp,totalBultos:0,posiciones:[]};sec.ordenCodigos.push(codigo);}
var g=sec.codigos[codigo];if(g.bpp<=0&&bpp>0)g.bpp=bpp;
g.totalBultos+=mov;
g.posiciones.push({nave:String(c.nave||"-").trim()||"-",pasillo:String(c.pasillo||"-").trim()||"-",posicion:String(c.posicion||"-").trim()||"-",vencimiento:String(c.vencimiento||"SIN FECHA").trim()||"SIN FECHA",lote:String(c.lote||"").trim(),movimiento:mov});
});
orden.sort(function(a,b){var x=sectores[a].sector,y=sectores[b].sector;return diCompararNaturalLocal_(x.nave,y.nave)||diCompararNaturalLocal_(x.porton,y.porton);});
return orden.map(function(k){var sec=sectores[k];return{sector:sec.sector,codigos:sec.ordenCodigos.map(function(cod){return sec.codigos[cod];})};});
}
// despachos-guardar-imprimir-whatsapp.html
function diResumenNaves_(cambios){
var naves={},orden=[];
(Array.isArray(cambios)?cambios:[]).forEach(function(c){
c=c||{};var mov=diMovimientoCambio_(c),codigo=String(c.codigo||"").trim();if(!codigo||mov<=0)return;
var n=diNaveNumero_(c.nave);if(!naves[n]){naves[n]={};orden.push(n);}
var g=naves[n][codigo]||(naves[n][codigo]={bpp:0,bultos:0}),bpp=Math.max(0,Number(c.bpp)||0);
if(g.bpp<=0&&bpp>0)g.bpp=bpp;g.bultos+=mov;
});
orden.sort(diCompararNaturalLocal_);
return orden.map(function(n){var p=0,b=0;Object.keys(naves[n]).forEach(function(k){var g=naves[n][k];if(g.bpp>0){var q=ptB(g.bultos,g.bpp);p+=q[0];b+=q[1];}else b+=g.bultos;});return{nave:n,pallets:p,bultos:b};});
}
// despachos-guardar-imprimir-whatsapp.html
function diResumenNaveTexto_(r){return r.pallets+(r.pallets===1?" pallet":" pallets")+(r.bultos?" + "+r.bultos+(r.bultos===1?" bulto":" bultos"):"");}
// despachos-guardar-imprimir-whatsapp.html
function diConstruirDetalleTexto_(cambios,cabeceraOverride){
const cab=cabeceraOverride||diCabeceraPlan_();
const lista=Array.isArray(cambios)?cambios:[];
const porCodigo={},ordenCodigos=[];
lista.forEach(function(c){
c=c||{};const codigo=String(c.codigo||"").trim(),mov=diMovimientoCambio_(c);if(!codigo||mov<=0)return;
const bpp=Math.max(0,Number(c.bpp)||0);
if(!porCodigo[codigo]){porCodigo[codigo]={bpp:bpp,totalBultos:0};ordenCodigos.push(codigo);}
if(porCodigo[codigo].bpp<=0&&bpp>0)porCodigo[codigo].bpp=bpp;
porCodigo[codigo].totalBultos+=mov;
});
let totalPalletsViaje=0;
ordenCodigos.forEach(function(k){const g=porCodigo[k];if(g.bpp>0)totalPalletsViaje+=ptB(g.totalBultos,g.bpp)[0];});
const lineas=[];
lineas.push(window.DI_AGREGAR_VIAJE_?"🚛 *FALTANTE PARA COMPLETAR LA CARGA · VIAJE ABIERTO*":"🚛 *PRECARGA DE DESPACHO · PENDIENTE DE CONTROL*");
if(cab.origenDestino)lineas.push("Destino: "+cab.origenDestino);
lineas.push("DT: "+(cab.dt||"-")+" | PATENTE: "+(cab.patente||"-"));
if(cab.ol)lineas.push("OL: "+cab.ol);
lineas.push((window.DI_AGREGAR_VIAJE_?"TOTAL FALTANTE: ":"TOTAL VIAJE: ")+totalPalletsViaje+(totalPalletsViaje===1?" PALLET":" PALLETS"));
lineas.push("CÓDIGOS: "+ordenCodigos.length);
lineas.push("");
let numero=0;
diAgruparPorSector_(lista).forEach(function(sec){
if(sec.sector.titulo){lineas.push("🚪 *"+sec.sector.titulo+"*");lineas.push("");}
sec.codigos.forEach(function(grupo){
numero++;
lineas.push("*"+numero+") "+grupo.codigo+"*"+(grupo.descripcion?" - "+grupo.descripcion:""));
lineas.push("Cantidad código: "+diCantidadTexto_(grupo.totalBultos,grupo.bpp));
grupo.posiciones.forEach(function(pos,i){
lineas.push("  📍 "+(grupo.posiciones.length>1?(i+1)+". ":"")+"Nave "+pos.nave+" | Pasillo "+pos.pasillo+" | Posición "+pos.posicion);
lineas.push("     Vto: "+pos.vencimiento);
if(pos.lote)lineas.push("     *LOTE: "+pos.lote+"*");
lineas.push("     Retirar: "+diCantidadTexto_(pos.movimiento,grupo.bpp));
});
lineas.push("");
});
});
lineas.push("*RESUMEN*");
diResumenNaves_(lista).forEach(function(r){lineas.push("Total pallets nave "+r.nave+": "+diResumenNaveTexto_(r));});
lineas.push("Total códigos: "+ordenCodigos.length);
return lineas.join("\n");
}
// viajes-pendientes-sap.html
function vpsNorm_(v){return String(v==null?'':v).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/\s+/g,' ').trim();}
// viajes-pendientes-sap.html
function vpsDt_(v){var d=String(v==null?'':v).replace(/\.0+$/,'').replace(/\D/g,'').replace(/^0+/,'');return d.length>=5?d:'';}
// viajes-pendientes-sap.html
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
// Hojas impresas, iguales a las de la clásica: despachos-guardar-imprimir-whatsapp.html e ingreso-manual-y-precarga.html
function diConstruirHtmlImpresion_(cambios,cab){
  const accion="RETIRAR";
  const tituloHoja=window.DI_AGREGAR_VIAJE_
    ?"FALTANTE PARA COMPLETAR LA CARGA · DT "+String(window.DI_AGREGAR_VIAJE_.dt||"")+" · "+String(window.DI_AGREGAR_VIAJE_.patente||"")
    :"PREPARACIÓN DE DESPACHO · A CONTROLAR";

  // Datos de transporte arriba, para registro.
  let datos="<table class='transporte'><tr>"+
    "<td><b>DT:</b> "+esH(cab.dt||"-")+"</td>"+
    "<td><b>Patente:</b> "+esH(cab.patente||"-")+"</td>"+
    "<td><b>OL:</b> "+esH(cab.ol||"-")+"</td>"+
    "</tr><tr>"+
    "<td colspan='2'><b>Cliente / destino:</b> "+esH(cab.origenDestino||"-")+"</td>"+
    "<td><b>Fecha:</b> "+esH(new Date().toLocaleString("es-AR"))+"</td>"+
    "</tr></table>";

  let contenido="",numero=0;
  diAgruparPorSector_(cambios).forEach(function(sec){
    if(sec.sector.titulo)contenido+="<h2 class='sector'>🚪 "+esH(sec.sector.titulo)+"</h2>";
    sec.codigos.forEach(function(grupo){
      numero++;
      let filas="";
      const conLote=grupo.posiciones.some(function(p){return !!p.lote;});
      grupo.posiciones.forEach(function(pos){
        filas+="<tr>"+
          "<td class='check'>☐</td>"+
          "<td>"+esH(pos.nave)+"</td>"+
          "<td>"+esH(pos.pasillo)+"</td>"+
          "<td>"+esH(pos.posicion)+"</td>"+
          "<td>"+esH(pos.vencimiento)+"</td>"+
          (conLote?"<td><b>"+esH(pos.lote||"-")+"</b></td>":"")+
          "<td class='cantidad'>"+esH(diCantidadTexto_(pos.movimiento,grupo.bpp))+"</td>"+
        "</tr>";
      });
      contenido+="<section class='producto'>"+
        "<h3>"+numero+". "+esH(grupo.codigo)+" — "+esH(grupo.descripcion)+"</h3>"+
        "<table><thead><tr><th>OK</th><th>Nave</th><th>Pasillo</th><th>Posición</th><th>Vencimiento</th>"+(conLote?"<th>Lote</th>":"")+"<th>"+accion+"</th></tr></thead>"+
        "<tbody>"+filas+"</tbody></table>"+
      "</section>";
    });
  });

  // Resumen final: total por nave.
  const resumen=diResumenNaves_(cambios);
  const codigos={};(cambios||[]).forEach(function(c){if(c&&c.codigo&&diMovimientoCambio_(c)>0)codigos[String(c.codigo).trim()]=true;});
  let res="<section class='resumen'><h2>Resumen</h2><table><tbody>";
  resumen.forEach(function(r){res+="<tr><td>Total pallets nave "+esH(r.nave)+"</td><td class='cantidad'>"+esH(diResumenNaveTexto_(r))+"</td></tr>";});
  res+="<tr><td>Total códigos</td><td class='cantidad'>"+Object.keys(codigos).length+"</td></tr></tbody></table></section>";

  return(
    "<!DOCTYPE html><html><head><meta charset='UTF-8'>"+
    "<title>"+esH(tituloHoja)+"</title>"+
    "<style>"+
      "@page{size:A4;margin:15mm;}"+
      "body{font-family:Arial,sans-serif;color:#111;font-size:13px;}"+
      "h1{margin:0 0 8px;font-size:24px;}"+
      ".datos{margin-bottom:18px;padding-bottom:12px;border-bottom:2px solid #111;}"+
      ".transporte td{border:1px solid #333;padding:6px 8px;font-size:14px;}"+
      ".sector{font-size:19px;margin:22px 0 10px;padding:6px 10px;background:#111;color:#fff;page-break-after:avoid;}"+
      ".producto{margin-bottom:24px;page-break-inside:avoid;}"+
      "h3{font-size:16px;margin-bottom:8px;}"+
      "table{width:100%;border-collapse:collapse;}"+
      "th,td{border:1px solid #333;padding:8px;text-align:left;}"+
      "th{background:#eee;}"+
      ".check{font-size:20px;text-align:center;width:38px;}"+
      ".cantidad{font-weight:bold;}"+
      ".resumen{margin-top:26px;page-break-inside:avoid;}"+
      ".resumen h2{font-size:18px;margin-bottom:8px;}"+
    "</style></head><body>"+
      "<div class='datos'><h1>🚚 "+esH(tituloHoja)+"</h1>"+datos+"</div>"+
      contenido+res+
    "</body></html>"
  );
}
function movIngresoDetalleConfirmado_(cabecera,planes){const filas=[];(Array.isArray(planes)?planes:[]).forEach(function(plan){(Array.isArray(plan.pasos)?plan.pasos:[]).forEach(function(paso){filas.push({codigo:String(plan.codigo||''),descripcion:String(plan.descripcion||''),vencimiento:String(paso.vencimiento||plan.vencimiento||''),ubicacion:'N'+String(paso.nave||'-')+' · P'+String(paso.pasillo||'-')+' · '+String(paso.posicion||'-'),pallets:Number(paso.pallets)||0,bultos:Number(paso.bultos)||0,bloqueado:String(paso.bloqueado||'').toUpperCase()==='SI'});});});return filas;}
function movIngresoHtmlConfirmado_(cabecera,planes){const cab=cabecera||{},filas=movIngresoDetalleConfirmado_(cab,planes);const esc=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};const rows=filas.map(function(f){return '<tr><td>☐</td><td>'+esc(f.codigo)+'</td><td>'+esc(f.descripcion)+'</td><td>'+esc(f.vencimiento)+'</td><td>'+esc(f.ubicacion)+'</td><td>'+esc(f.pallets+' pl + '+f.bultos+' b')+'</td><td>'+esc(f.bloqueado?'ROTURA BLOQUEADA EN PRI':'APTO')+'</td></tr>';}).join('');return '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Ingreso registrado · '+esc(cab.dt)+'</title><style>body{font:13px Arial;padding:20px;color:#111}h1{font-size:23px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #444;padding:7px;text-align:left}th{background:#eee}@media print{body{padding:0}}</style></head><body><h1>INGRESO REGISTRADO · '+esc(cab.estadoViaje==='ABIERTO'?'VIAJE ABIERTO':'VIAJE CERRADO')+'</h1><p>DT '+esc(cab.dt)+' · Patente '+esc(cab.patente)+' · OL '+esc(cab.ol)+' · Viaje '+esc(cab.viajeId)+'</p><table><thead><tr><th>OK</th><th>SKU</th><th>Descripción</th><th>VTO</th><th>Ubicación</th><th>Cantidad</th><th>Estado</th></tr></thead><tbody>'+rows+'</tbody></table></body></html>';}
