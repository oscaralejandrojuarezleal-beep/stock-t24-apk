
// ingreso-precarga-rapida — funciones de ingresos-egresos (origen: Camiones_Form).
// 2026-10-26: "Incluir similares" se calcula en local (estibas del mismo SKU con vto ±7 días); ya no consulta al servidor.
function movRapidoDep_(v){const d=String(v||"").trim().toUpperCase().replace(/\s+/g," ");if(d==="CAMPANA"||d==="F522"){return"CAMPANA";}if(d==="ESCOBAR"||d==="ESCOBAR2"||d==="ESCOBAR 2"||d==="F708"){return"ESCOBAR 2";}return d;}

function movRapidoKey_(dep){return("T24_INGRESO_RAPIDO_V3_"+movRapidoDep_(dep).replace(/\s+/g,"_"));}

function movRapidoClavePos_(dep,nave,pasillo,posicion){return[movRapidoDep_(dep),String(nave||"").trim().toUpperCase(),String(pasillo||"").trim().toUpperCase(),String(posicion||"").trim().toUpperCase()].join("|");}

function movRapidoMetaLocal_(dep){dep=movRapidoDep_(dep);if(!MOV_RAPIDO_META_[dep]){try{const x=JSON.parse(localStorage.getItem(movRapidoKey_(dep))||"null");if(x&&x.meta){MOV_RAPIDO_META_[dep]=x.meta;}}catch(e){}}const meta=MOV_RAPIDO_META_[dep]||null;if(meta&&meta.catalogo)movRapidoNormalizarParejas_(meta.catalogo);return meta;}

function movRapidoGuardarMeta_(dep,meta){dep=movRapidoDep_(dep);meta._fechaLocal=Date.now();MOV_RAPIDO_META_[dep]=meta;try{localStorage.setItem(movRapidoKey_(dep),JSON.stringify({meta:meta}));}catch(e){console.warn("No se pudo guardar metadata rápida:",e);}}

function movRapidoCatalogoDb_(dep){if(typeof dbLayout==="undefined"||!dbLayout){return null;}dep=movRapidoDep_(dep);const naves=Object.keys(dbLayout).sort(function(a,b){return String(a).localeCompare(String(b),"es",{numeric:true});}).map(function(nave){const pasillos=Object.keys(dbLayout[nave]||{}).filter(function(p){return(p!=="_orden");}).sort(function(a,b){return String(a).localeCompare(String(b),"es",{numeric:true});}).map(function(pasillo){const bloque=dbLayout[nave][pasillo]||{};const orden=Array.isArray(bloque._orden)&&bloque._orden.length?bloque._orden.slice():Object.keys(bloque).filter(function(p){return(p!=="_orden");});return{pasillo:pasillo,posiciones:orden.map(function(posicion,i){return{clave:movRapidoClavePos_(dep,nave,pasillo,posicion),posicion:posicion,orden:i+1,tipo:"",estibaId:"",lado:"UNICO",pareja:"",esDoble:false,esIndividual:true};})};});return{nave:nave,pasillos:pasillos};});return{deposito:dep,navePredeterminada:"",naves:naves};}

function movRapidoCatalogo_(dep){const meta=movRapidoMetaLocal_(dep);return(meta&&meta.catalogo?meta.catalogo:movRapidoCatalogoDb_(dep));}

function movRapidoEsVacia_(nave,pasillo,posicion){if(typeof dbLayout==="undefined"||!dbLayout){return false;}const articulos=dbLayout[nave]&&dbLayout[nave][pasillo]?dbLayout[nave][pasillo][posicion]:null;return(Array.isArray(articulos)&&!articulos.some(function(x){return(String((x&&x.codigo)||"").trim()!=="");}));}

function movRapidoReconstruirVacias_(dep){dep=movRapidoDep_(dep);const catalogo=movRapidoCatalogo_(dep);const vacias=[];if(!catalogo||!Array.isArray(catalogo.naves)){MOV_RAPIDO_VACIAS_[dep]=vacias;return vacias;}catalogo.naves.forEach(function(nave){(nave.pasillos||[]).forEach(function(pasillo){(pasillo.posiciones||[]).forEach(function(posicion){if(movRapidoEsVacia_(nave.nave,pasillo.pasillo,posicion.posicion)){vacias.push(Object.assign({nave:nave.nave,pasillo:pasillo.pasillo},posicion));}});});});MOV_RAPIDO_VACIAS_[dep]=vacias;return vacias;}

function movRapidoPrecargarIngreso_(forzar){
 const dep=movRapidoDep_(typeof obtenerDepositoActivo==='function'?obtenerDepositoActivo():'CAMPANA'),local=movRapidoMetaLocal_(dep);
 movRapidoReconstruirVacias_(dep);
 if(forzar!==true&&local?.catalogo&&local?.capacidades&&Date.now()-Number(local._fechaLocal||0)<MOV_RAPIDO_META_TTL_MS_)return Promise.resolve(local);
 // 29/11/2026: si ya hay estructura guardada se usa al instante y se refresca por detrás (no se hace esperar al usuario).
 if(forzar!==true&&local?.catalogo&&local?.capacidades){setTimeout(function(){movRapidoPrecargarIngreso_(true);},0);return Promise.resolve(local);}
 if(MOV_RAPIDO_META_PROMESA_[dep])return MOV_RAPIDO_META_PROMESA_[dep];
 if(typeof google==='undefined'||!google.script?.run||(typeof estaOperativoOnline==='function'&&!estaOperativoOnline()))return Promise.resolve(local||null);
 MOV_RAPIDO_META_PROMESA_[dep]=new Promise(resolve=>{
 google.script.run.withSuccessHandler(r=>{
 MOV_RAPIDO_META_PROMESA_[dep]=null;
 if(r?.status==='OK'&&r.catalogo&&r.capacidades){movRapidoGuardarMeta_(dep,r);movRapidoReconstruirVacias_(dep);resolve(r);}
 else resolve(local||null);
 }).withFailureHandler(e=>{MOV_RAPIDO_META_PROMESA_[dep]=null;console.warn('No se actualizó catálogo de ingreso:',e);resolve(local||null);}).obtenerDatosIngresoRapidoEstructura(dep);
 });
 return MOV_RAPIDO_META_PROMESA_[dep];
}

function movRapidoSku_(fila,codigo){const base=typeof movSkuLeerBaseLocal_==="function"?movSkuLeerBaseLocal_():{};return(base[codigo]||fila._movSkuLocal||null);}

function movRapidoPrepararManualFila_(fila){if(!fila){return false;}const dep=movRapidoDep_(typeof obtenerDepositoActivo==="function"?obtenerDepositoActivo():"CAMPANA");const codigo=String(fila.querySelector(".txtLogCodigoItem")?.value||"").replace(/\D/g,"");const articulo=movRapidoSku_(fila,codigo);const catalogo=movRapidoCatalogo_(dep);if(!catalogo){return false;}fila._movNuevoDatos=Object.assign({},fila._movNuevoDatos||{},{encontrado:!!articulo||!!fila._movNuevoDatos,descripcion:articulo?articulo.descripcion||"":(fila._movNuevoDatos?.descripcion||""),bpp:Number((articulo&&(articulo.bultosPorPallet||articulo.cantPorPallet))||fila._movNuevoDatos?.bpp||0),apilabilidad:Number((articulo&&articulo.apilabilidad)||fila._movNuevoDatos?.apilabilidad||0),catalogo:catalogo,validacionManual:[],modoRapido:true});return true;}

// 30/12/2026: cuánto entra en una estiba. "piramidal" y el piso propio de cada posición son datos del Layout, no reglas del depósito.
function movEstibaCap_(base,apila,piramidal){base=Number(base)||0;apila=Number(apila)||0;if(base<=0||apila<=0)return null;const menos=piramidal?1:0;if(Math.abs(apila-2.5)<0.001){const baja=base*2,alta=base*3-menos;return{tipo:"DOS_Y_MEDIO",lado:alta,baja:baja,alta:alta,pareja:baja+alta};}const lado=Math.max(0,Math.floor(base*apila+0.000001)-(Math.abs(apila-3)<0.001?menos:0));return{tipo:"NORMAL",lado:lado,baja:lado,alta:lado,pareja:lado*2};}
// Cuántos pallets del producto entran en una posición, según lo que tenga la de al lado. A 2,5 la media altura de arriba apoya en las dos: recién se usa cuando la otra llegó a 2.
function movEstibaEntran_(cap,par){if(!cap)return null;if(cap.tipo!=="DOS_Y_MEDIO")return cap.lado;if(!par||par.otro||par.q<cap.baja-0.000001)return cap.baja;return Math.max(cap.baja,Math.floor(cap.pareja-par.q+0.000001));}
function movRapidoCapacidad_(dep,posicion,apilabilidad){const meta=movRapidoMetaLocal_(dep);const N=v=>String(v||"").trim().toUpperCase(),kp=N(posicion.nave)+"|"+N(posicion.pasillo);const capacidad=meta&&meta.capacidades?meta.capacidades[kp]:null;if(!capacidad){return null;}if(N(posicion.tipo)==="RACK"||N(capacidad.tipo)==="RACK"){return{tipo:"RACK",lado:1,baja:1,alta:1,pareja:2};}const propia=meta.pisoPos&&posicion.posicion!==undefined?meta.pisoPos[kp+"|"+N(posicion.posicion)]:undefined;return movEstibaCap_(propia===undefined?capacidad.capacidadPiso:propia,apilabilidad,meta.piramidal===true);}

async function movRapidoAplicarResultadoV0_(resultado,tipoMovimiento){if(!resultado||resultado.status!=="OK"||typeof dbLayout==="undefined"||!dbLayout){return;}const dep=movRapidoDep_(resultado.deposito||(typeof obtenerDepositoActivo==="function"?obtenerDepositoActivo():"CAMPANA"));if(typeof t24LayoutMemoriaDeposito_==="function"){const completoT24=await t24LayoutMemoriaDeposito_(dep);if(!completoT24||completoT24!==dbLayout){console.warn("T24 Layout: el Layout en memoria no es el completo de "+dep+"; el movimiento queda para conciliar.");return false;}}const tipo=String(tipoMovimiento||resultado.tipoMov||"").toUpperCase();
const respaldo=JSON.stringify(dbLayout);
const restaurar=()=>{
 try{
 dbLayout=JSON.parse(respaldo);
 if(typeof movRapidoReconstruirVacias_==='function')movRapidoReconstruirVacias_(dep);
 if(typeof t24IEVisualLayoutReflejar_==='function')t24IEVisualLayoutReflejar_(dep);
 }catch(e){console.error('No se pudo restaurar Layout en memoria:',e);}
};
try{(resultado.planes||[]).forEach(function(plan){const codigo=String(plan.codigo||"").trim();(plan.pasos||[]).forEach(function(paso){const navePaso=String(paso.nave||"").trim();const pasilloPaso=String(paso.pasillo||"").trim();const posicionPaso=String(paso.posicion||"").trim();let articulos=dbLayout[navePaso]&&dbLayout[navePaso][pasilloPaso]?dbLayout[navePaso][pasilloPaso][posicionPaso]:null;if(!Array.isArray(articulos)){if(tipo!=="INGRESO")return;if(!navePaso||!pasilloPaso||!posicionPaso)throw Error("Ingreso sin nave/pasillo/posición en plan físico");if(!dbLayout[navePaso]){dbLayout[navePaso]={};}if(!dbLayout[navePaso][pasilloPaso]){dbLayout[navePaso][pasilloPaso]={_orden:[]};}if(!Array.isArray(dbLayout[navePaso][pasilloPaso]._orden)){dbLayout[navePaso][pasilloPaso]._orden=[];}dbLayout[navePaso][pasilloPaso][posicionPaso]=[];articulos=dbLayout[navePaso][pasilloPaso][posicionPaso];}if(!Array.isArray(dbLayout[navePaso][pasilloPaso]._orden)){dbLayout[navePaso][pasilloPaso]._orden=[];}if(dbLayout[navePaso][pasilloPaso]._orden.indexOf(posicionPaso)=== -1){dbLayout[navePaso][pasilloPaso]._orden.push(posicionPaso);}if(tipo==="INGRESO"){const idLineaPaso=String(paso.idLineaLayout||"").trim();if(!idLineaPaso)throw Error("Ingreso sin idLineaLayout en plan físico");const fechaPlan=String(plan.vencimiento||"").trim().replace(/^(\d{2})\/(\d{2})\/(\d{2})$/,"$1/$2/20$3");let articuloExistente=articulos.find(function(x){return(x&&String(x.idLineaLayout||"").trim()===idLineaPaso);});if(articuloExistente){const bpp=Number(articuloExistente.cantPorPallet)||0;const totalActual=Number(articuloExistente.totalBultos)||((Number(articuloExistente.cantPallets)||0)*bpp)+(Number(articuloExistente.bultos)||0);if(String(articuloExistente.codigo||'').trim()!==codigo||String(articuloExistente.vencimiento||'').trim()!==fechaPlan||totalActual!==Number(paso.total))throw Error('Ingreso local con ID_LINEA_LAYOUT ya usado y datos distintos: '+idLineaPaso);/* Mismo ID y misma cantidad: ya aplicado. No sumar nuevamente. */}else{const palletsPaso=Number(paso.pallets)||0;const bultosPaso=Number(paso.bultos)||0;const totalPaso=Number(paso.total)||0;let bppPaso=0;if(palletsPaso>0){bppPaso=Math.round((totalPaso-bultosPaso)/palletsPaso);}articulos.push({filaFrescura:"",idLocalLayout:"",idLineaLayout:idLineaPaso,codigo:codigo||"OCUPADO",descripcion:plan.descripcion||"",vencimiento:fechaPlan,lote:String(paso.lote||"").trim(),cantPorPallet:bppPaso,cantPallets:bppPaso>0?Math.floor(totalPaso/bppPaso):palletsPaso,bultos:bppPaso>0?totalPaso%bppPaso:bultosPaso,totalBultos:totalPaso,rotulo:String(paso.rotulo||""),bloqueado:String(paso.bloqueado||"")});}return;}if(tipo!=="EGRESO"){return;}let quitar=Math.max(0,Math.round(Number(paso.total)||0));for(let i=0;i<articulos.length&&quitar>0;i++){const articulo=articulos[i]||{};if(codigo&&String(articulo.codigo||"").trim()!==codigo){continue;}const bpp=Number(articulo.cantPorPallet)||0;const actual=Number(articulo.totalBultos)||((Number(articulo.cantPallets)||0)*bpp)+(Number(articulo.bultos)||0);const descontar=Math.min(quitar,Math.max(0,actual));const nuevo=Math.max(0,actual-descontar);quitar-=descontar;if(nuevo<=0){articulos.splice(i,1);i--;}else{articulo.totalBultos=nuevo;if(bpp>0){articulo.cantPallets=Math.floor(nuevo/bpp);articulo.bultos=nuevo%bpp;}}}});});if(typeof guardarLayoutLocalDeposito!=='function'){restaurar();return false;}
 const confirmado=await Promise.resolve(guardarLayoutLocalDeposito(dbLayout,dep))===true;
 if(!confirmado){restaurar();return false;}
 movRapidoReconstruirVacias_(dep);
 if(typeof t24IEVisualLayoutReflejar_==='function')t24IEVisualLayoutReflejar_(dep);
 return true;
 }catch(e){
 restaurar();
 console.warn('DT conservada; no se pudo confirmar el Layout local:',e);
 return false;
 }
 }

function movRapidoAplicarResultado_(resultado,tipo){
 const r=movRapidoAplicarResultadoV0_.apply(this,arguments);
 try{if(resultado&&Array.isArray(resultado.movimientosNuevos)&&resultado.movimientosNuevos.length){const dep=String(resultado.deposito||t24HistDiaDep_()).trim().toUpperCase();t24HistDiaAgregar_(dep,resultado.movimientosNuevos,Number(resultado.revisionMovimientos)||0);}}catch(e){console.warn('T24 historial inmediato:',e);}
 return r;
 }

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

// "Incluir similares" en local: estibas que solo tienen el mismo SKU con vencimiento a ±7 días y lugar libre.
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
 // Reparto: pallets enteros parejos entre los dos lados de cada estiba (29 → 15 y 14).
 // Corona (2,5): llena los dos lados hasta el nivel bajo y el resto va al segundo lado (28 y 41).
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
 // Con "Incluir similares": primero completa estibas del mismo SKU (vto ±7 días), después usa vacías.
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
 // Bultos sueltos: al lado con menos pallets de la última estiba usada; si no entran, en la primera que tenga lugar.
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
// Parejas físicas de estibas dobles. Si la configuración agrupa 4 posiciones seguidas (1-2-3-4) bajo un mismo ESTIBA_ID,
// se arman de a dos en orden: 1+2 y 3+4 (igual que el servidor). Nunca 2+3. Lo que no forma pareja válida queda individual.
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

// ¿Entra esta asignación (en pallets, puede tener fracción por bultos sueltos) en la estiba?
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

// Pallets enteros que van a cada lado. Prioriza que entre lo máximo posible y que los dos lados queden parejos
// (29 → 15 y 14). En corona (2,5) solo un lado puede pasar el nivel bajo: ese excedente va al segundo lado (28 y 41).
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

// ---------- Aviso de cuánto entra, mientras se carga la cantidad ----------
function movEstNum_(n){return(Math.round(n*100)/100).toLocaleString("es-AR",{maximumFractionDigits:2});}
function movEstPos_(dep,nave,pasillo,posicion){const c=movRapidoCatalogo_(dep),U=v=>String(v||"").trim().toUpperCase();const n=((c&&c.naves)||[]).find(x=>U(x.nave)===U(nave)),p=((n&&n.pasillos)||[]).find(x=>U(x.pasillo)===U(pasillo)),o=((p&&p.posiciones)||[]).find(x=>U(x.posicion)===U(posicion));return o?Object.assign({nave:n.nave,pasillo:p.pasillo},o):null;}
// Renglones de ubicación de todos los productos que se están cargando
function movEstRenglones_(){const L=[];document.querySelectorAll("#contenedorGridItems .card-item-logistica").forEach(function(fila){const modo=fila._movNuevoModo,bpp=Number(fila._movNuevoDatos&&fila._movNuevoDatos.bpp)||0,codigo=String(fila.querySelector(".txtLogCodigoItem")?.value||"").replace(/\D/g,"");if(!bpp||fila.querySelector(".chkUbicarLayoutNuevo")?.checked!==true)return;const n=(b,s)=>movNuevoUiNumero_(b.querySelector(s)?.value);
 if(modo==="MANUAL")fila.querySelectorAll(".filaManualNueva").forEach(b=>L.push({fila,b,codigo,bpp,manual:true,nave:b.querySelector(".cmbNaveManualNueva")?.value||"",pasillo:b.querySelector(".cmbPasilloManualNueva")?.value||"",posicion:b.querySelector(".cmbPosicionManualNueva")?.value||"",plt:n(b,".txtPalletsManualNueva")+n(b,".txtBultosManualNueva")/bpp}));
 if(modo==="SUGERIDO")fila.querySelectorAll(".movNuevoPasoSugerido").forEach(b=>L.push({fila,b,codigo,bpp,manual:false,nave:b.dataset.nave||"",pasillo:b.dataset.pasillo||"",posicion:b.dataset.posicion||"",plt:n(b,".txtPalletsPasoNuevo")+n(b,".txtBultosPasoNuevo")/bpp}));});return L;}
// Lo que hay en una posición: del mismo producto y de otros (en parte del lugar que ocupan)
function movEstHay_(dep,p,codigo,L,menos){let q=0,otro=0;const base=typeof movSkuLeerBaseLocal_==="function"?movSkuLeerBaseLocal_():{},suma=(cod,plt)=>{if(!(plt>0))return;if(String(cod)===String(codigo)){q+=plt;return;}const c=movRapidoCapacidad_(dep,p,Number(base[cod]&&base[cod].apilabilidad)||2);otro+=c&&c.baja>0?plt/c.baja:0.01;};
 const A=typeof dbLayout!=="undefined"&&dbLayout&&dbLayout[p.nave]&&dbLayout[p.nave][p.pasillo]?dbLayout[p.nave][p.pasillo][p.posicion]:null;(Array.isArray(A)?A:[]).forEach(function(x){const cod=String(x&&x.codigo||"").trim();if(!cod)return;const bpp=Number(x.cantPorPallet)||Number(base[cod]&&(base[cod].bultosPorPallet||base[cod].cantPorPallet))||0,t=Number(x.totalBultos)||(Number(x.cantPallets)||0)*bpp+(Number(x.bultos)||0);suma(cod,bpp>0?t/bpp:Number(x.cantPallets)||0);});const hay=q;
 L.forEach(r=>{if(r!==menos&&r.nave===p.nave&&r.pasillo===p.pasillo&&r.posicion===p.posicion)suma(r.codigo,r.plt);});return{q:q,hay:hay,otro:otro};}
function movEstCalc_(dep,r,L){const p=movEstPos_(dep,r.nave,r.pasillo,r.posicion);if(!p)return null;const base=typeof movSkuLeerBaseLocal_==="function"?movSkuLeerBaseLocal_():{},ap=Number((base[r.codigo]&&base[r.codigo].apilabilidad)||(r.fila&&r.fila._movNuevoDatos&&r.fila._movNuevoDatos.apilabilidad))||0;if(!ap)return{sin:true};const cap=movRapidoCapacidad_(dep,p,ap);if(!cap)return null;
 const doble=p.esDoble===true&&p.pareja,p2=doble?movEstPos_(dep,p.nave,p.pasillo,p.pareja):null,par=p2?movEstHay_(dep,p2,r.codigo,L,null):null,yo=movEstHay_(dep,p,r.codigo,L,r);
 const tope=Math.floor(movEstibaEntran_(cap,par)*Math.max(0,1-yo.otro)+0.000001),libre=Math.max(0,Math.floor(tope-yo.q+0.000001));let lado=null;
 if(p2&&!par.otro){const c2=movRapidoCapacidad_(dep,p2,ap),t2=movEstibaEntran_(c2,{q:yo.q+Math.min(r.plt,libre),otro:yo.otro>0});lado={p:p2,ya:par.q>0,libre:Math.max(0,Math.floor(t2-par.q+0.000001))};}
 return{p:p,tope:tope,libre:libre,tiene:yo.q,otro:yo.otro>0,sobra:Math.max(0,Math.floor(r.plt+0.000001)-libre),lado:lado};}
function movEstibaAvisos_(){const dep=movRapidoDep_(typeof obtenerDepositoActivo==="function"?obtenerDepositoActivo():""),L=movEstRenglones_();
 L.forEach(function(r){let e=r.b.querySelector(".movEstAviso");const c=r.plt>0?movEstCalc_(dep,r,L):null;if(!c){if(e)e.remove();return;}if(!e){e=document.createElement("div");e.className="movEstAviso small mt-2";r.b.appendChild(e);}
  const tn=c.tiene>0?"Ya tiene "+movEstNum_(c.tiene)+". ":c.otro?"Ya tiene otro producto. ":"";
  if(c.sin){e.innerHTML='<div class="alert alert-warning py-1 px-2 mb-0">Falta la apilabilidad de este producto: no se puede calcular cuántos entran.</div>';return;}
  if(!c.sobra){const llena=Math.floor(r.plt+0.000001)>=c.libre;e.innerHTML='<div class="'+(llena?'text-success fw-bold':'text-muted')+'">'+escaparHtmlLogistica_(tn+(llena?"Llena con "+movEstNum_(c.tiene+r.plt)+".":"Entran "+c.libre+(c.tiene?" más.":"."))+(llena&&c.lado&&c.lado.libre>0?" Al lado, en "+c.lado.p.posicion+", entran "+c.lado.libre+(c.lado.ya?" más.":"."):""))+'</div>';return;}
  e.innerHTML='<div class="alert alert-danger py-2 px-2 mb-0"><b>'+escaparHtmlLogistica_(tn+(c.libre?"Entran "+c.libre+(c.tiene?" más":"")+", sobran "+c.sobra+".":"No entra ninguno más."))+'</b><div class="d-flex flex-wrap gap-2 mt-1">'+(c.libre?'<button type="button" class="btn btn-sm btn-danger" data-est="deja">Dejar '+c.libre+'</button>':'')+(r.manual&&c.libre?'<button type="button" class="btn btn-sm btn-outline-danger" data-est="pasa">Dejar '+c.libre+' y pasar '+c.sobra+(c.lado&&c.lado.libre>0?' a '+escaparHtmlLogistica_(c.lado.p.posicion):' a la próxima libre')+'</button>':'')+'</div></div>';
  e.querySelectorAll("[data-est]").forEach(function(b){b.onclick=function(){const inp=r.b.querySelector(r.manual?".txtPalletsManualNueva":".txtPalletsPasoNuevo");inp.value=c.libre;if(b.dataset.est==="pasa")movEstPasar_(dep,r,c);movNuevoUiActualizarResumen_(r.fila);};});});}
function movEstPasar_(dep,r,c){let d=c.lado&&c.lado.libre>0?c.lado.p:null;if(!d){const usados=movEstRenglones_().map(x=>x.nave+"|"+x.pasillo+"|"+x.posicion),V=movRapidoReconstruirVacias_(dep).filter(p=>p.nave===r.nave&&usados.indexOf(p.nave+"|"+p.pasillo+"|"+p.posicion)<0&&movRapidoCapacidad_(dep,p,2));d=V.find(p=>p.pasillo===r.pasillo&&(Number(p.orden)||0)>(Number(c.p.orden)||0))||V.find(p=>p.pasillo===r.pasillo)||V[0];}if(!d){movT24AvisoIE_("No hay otra posición libre en esta nave. Elegila vos.");return;}
 const ya=Array.from(r.fila.querySelectorAll(".filaManualNueva")).find(b=>b.querySelector(".cmbNaveManualNueva").value===d.nave&&b.querySelector(".cmbPasilloManualNueva").value===d.pasillo&&b.querySelector(".cmbPosicionManualNueva").value===d.posicion);if(ya){const i=ya.querySelector(".txtPalletsManualNueva");i.value=(Number(i.value)||0)+c.sobra;return;}
 movNuevoUiAgregarFilaManual_(r.fila);const T=r.fila.querySelectorAll(".filaManualNueva"),b=T[T.length-1];b.querySelector(".cmbNaveManualNueva").value=d.nave;movNuevoUiCargarPasillosManual_(r.fila,b);b.querySelector(".cmbPasilloManualNueva").value=d.pasillo;movNuevoUiCargarPosicionesManual_(r.fila,b);b.querySelector(".cmbPosicionManualNueva").value=d.posicion;b.querySelector(".txtPalletsManualNueva").value=c.sobra;}
// Lo que se pasa de lo que entra, para confirmarlo antes de guardar
function movEstPasadas_(fila){const dep=movRapidoDep_(typeof obtenerDepositoActivo==="function"?obtenerDepositoActivo():""),L=movEstRenglones_();return L.filter(r=>r.fila===fila&&r.plt>0).map(r=>[r,movEstCalc_(dep,r,L)]).filter(z=>z[1]&&z[1].sobra>0).map(z=>z[0].codigo+" en "+z[0].posicion+": "+(z[1].libre?"entran "+z[1].libre+" y cargaste "+movEstNum_(z[0].plt):"no entra ninguno más y cargaste "+movEstNum_(z[0].plt)));}

