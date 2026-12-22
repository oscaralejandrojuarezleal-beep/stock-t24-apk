// Reglas de ubicación de ingresos: capacidad por nave y apilabilidad, estibas dobles, corona (2,5), similares ±7 días.
// Son las MISMAS cuentas de siempre (ingreso-precarga-rapida), separadas de la pantalla: reciben datos y devuelven un plan.
export function sugerir({ layout, meta, articulo, solicitud }) {
  const dbLayout = layout, VACIAS = {};
  const metaLocal = () => { if (meta && meta.catalogo) normalizarParejas(meta.catalogo); return meta; };
  const sku = () => articulo || null;

function depositoDe(v){const d=String(v||"").trim().toUpperCase().replace(/\s+/g," ");if(d==="CAMPANA"||d==="F522"){return"CAMPANA";}if(d==="ESCOBAR"||d==="ESCOBAR2"||d==="ESCOBAR 2"||d==="F708"){return"ESCOBAR 2";}return d;}

function clavePos(dep,nave,pasillo,posicion){return[depositoDe(dep),String(nave||"").trim().toUpperCase(),String(pasillo||"").trim().toUpperCase(),String(posicion||"").trim().toUpperCase()].join("|");}

function esVacia(nave,pasillo,posicion){if(typeof dbLayout==="undefined"||!dbLayout){return false;}const articulos=dbLayout[nave]&&dbLayout[nave][pasillo]?dbLayout[nave][pasillo][posicion]:null;return(Array.isArray(articulos)&&!articulos.some(function(x){return(String((x&&x.codigo)||"").trim()!=="");}));}

function capacidadDe(dep,posicion,apilabilidad){const meta=metaLocal(dep);const capacidad=meta&&meta.capacidades?meta.capacidades[String(posicion.nave||"").toUpperCase()+"|"+String(posicion.pasillo||"").toUpperCase()]:null;if(!capacidad){return null;}if(String(posicion.tipo||"").toUpperCase()==="RACK"||String(capacidad.tipo||"").toUpperCase()==="RACK"){return{tipo:"RACK",lado:1,baja:1,alta:1,pareja:2};}const base=Number(capacidad.capacidadPiso)||0;const apila=Number(apilabilidad)||0;if(base<=0||apila<=0){return null;}if(Math.abs(apila-2.5)<0.001){const baja=base*2;const alta=base*3-(depositoDe(dep)==="CAMPANA"?1:0);return{tipo:"DOS_Y_MEDIO",lado:alta,baja:baja,alta:alta,pareja:baja+alta};}const lado=Math.floor(base*apila);return{tipo:"NORMAL",lado:lado,baja:lado,alta:lado,pareja:lado*2};}

function alternativasLocales(dep,disponibles,bpp,apilabilidad){
 const opciones=[];
 (disponibles||[]).forEach(grupo=>{
 const posiciones=(grupo.posiciones||[]).slice();
 if(!posiciones.length||posiciones.length>2)return;
 const cap=capacidadDe(dep,posiciones[0],apilabilidad);
 if(!cap)return;
 const doble=posiciones.length===2&&posiciones.every(p=>p.esDoble===true);
 if(posiciones.length===2&&!doble)return;
 const limites=cap.tipo==='DOS_Y_MEDIO'?(doble?[cap.alta,cap.baja]:[cap.baja]):posiciones.map(()=>cap.lado);
 const pasosMaximos=posiciones.map((p,i)=>({accion:'GUARDAR',nave:p.nave,pasillo:p.pasillo,posicion:p.posicion,clave:p.clave,estibaId:p.estibaId||grupo.estibaId,lado:p.lado||'',pareja:p.pareja||'',tipoUnidad:doble?'DOBLE':'INDIVIDUAL',total:Math.max(0,Math.floor((Number(limites[i])||0)*bpp))}));
 const disponible=pasosMaximos.reduce((t,p)=>t+p.total,0);
 if(disponible<=0)return;
 opciones.push({estibaId:grupo.estibaId,tipoUnidad:doble?'DOBLE':'INDIVIDUAL',motivo:doble?'DOBLE VACIA':String(posiciones[0].tipo||'').toUpperCase()==='RACK'?'RACK VACIO':'INDIVIDUAL VACIA',nave:posiciones[0].nave,pasillo:posiciones[0].pasillo,posiciones,capacidadDisponible:disponible,contieneCompatible:false,pasosMaximos,_cap:cap,_ocup:posiciones.map(()=>0),_doble:doble});
 });
 return{total:opciones.length,lista:opciones.slice(0,80)};
}

function compatiblesLocales(dep,meta,codigo,vencimiento,bpp,apilabilidad,solicitud){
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
 const cap=capacidadDe(dep,g.posiciones[0],apilabilidad);if(!cap)return;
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

function respuestaSugerida(fila,solicitud){
 const dep=depositoDe(solicitud.deposito);
 const meta=metaLocal(dep);
 if(!meta||!meta.catalogo||!meta.capacidades||typeof dbLayout==="undefined"||!dbLayout){return null;}
 const codigo=String(solicitud.codigo||"").replace(/\D/g,"");
 const articulo=sku(fila,codigo);
 if(!articulo){return null;}
 const bpp=Number(articulo.bultosPorPallet||articulo.cantPorPallet)||0;
 const apilabilidad=Number(articulo.apilabilidad)||0;
 const totalPedido=Math.round((Number(solicitud.pallets)||0)*bpp+(Number(solicitud.bultos)||0));
 if(bpp<=0||apilabilidad<=0||totalPedido<=0){return null;}
 const vacias=reconstruirVacias(dep);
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
  const r=repartirEstiba(palletsPendientes,u.ocup,u.cap,u.doble);
  const suma=r[0]+(r[1]||0);
  if(suma<=0)return;
  u.asig=r;palletsPendientes-=suma;unidades.push(u);
 };
 // Con "Incluir similares": primero completa estibas del mismo SKU (vto ±7 días), después usa vacías.
 const compatibles=solicitud.incluirSimilares===true?compatiblesLocales(dep,meta,codigo,solicitud.vencimiento,bpp,apilabilidad,solicitud):[];
 compatibles.forEach(function(a){
  cargarUnidad({estibaId:a.estibaId,posiciones:a.posiciones,pasosBase:a.pasosMaximos,cap:a._cap,ocup:a._ocup||a.posiciones.map(()=>0),doble:a._doble===true,nivel:'COMPATIBLE'});
 });
 const unidadVacia=function(grupo){
  grupo.posiciones.sort(function(a,b){const ordenLado={A:1,B:2,UNICO:3};return((ordenLado[String(a.lado||"").toUpperCase()]||99)-(ordenLado[String(b.lado||"").toUpperCase()]||99))||String(a.posicion).localeCompare(String(b.posicion),"es",{numeric:true});});
  const capacidad=capacidadDe(dep,grupo.posiciones[0],apilabilidad);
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
   for(const i of orden){const prueba=asig.slice();prueba[i]+=fraccion;if(admiteEstiba(u.ocup,prueba,u.cap,u.doble)){u.sueltos=u.sueltos||asig.map(()=>0);u.sueltos[i]+=sueltosPendientes;if(!u.asig){u.asig=asig;unidades.push(u);}sueltosPendientes=0;return true;}}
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
 const completa=pendiente<=0,altLocales=alternativasLocales(dep,disponibles,bpp,apilabilidad);
 const alternativas=compatibles.concat(altLocales.lista).slice(0,80);
 return{encontrado:true,descripcion:articulo.descripcion||"",bpp:bpp,apilabilidad:apilabilidad,totalPedido:totalPedido,modoRapido:true,catalogo:meta.catalogo,validacionManual:[],recomendadaIds:usadas,alternativas:alternativas,totalAlternativas:compatibles.length+altLocales.total,resumen:completa?((compatibles.length?"Completa estibas del mismo SKU y usa vacías":"Sólo posiciones totalmente vacías")+" · "+vacias.length+" vacías en memoria."):"No alcanzan las posiciones disponibles.",plan:{status:completa?"OK":"ERROR",message:completa?"Propuesta rápida lista.":"No alcanzan las posiciones disponibles. Usá ELECCIÓN LIBRE.",totalPedido:totalPedido,disponible:totalPedido-Math.max(0,pendiente),faltante:Math.max(0,pendiente),pasos:completa?pasos:[]}};
}

function normalizarParejas(catalogo){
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

function admiteEstiba(ocup,agregado,cap,doble){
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

function repartirEstiba(pallets,ocup,cap,doble){
 pallets=Math.max(0,Math.floor(Number(pallets)||0));ocup=ocup||[0,0];
 if(!cap||pallets<=0)return doble?[0,0]:[0];
 if(!doble){
  for(let n=pallets;n>0;n--)if(admiteEstiba(ocup,[n],cap,false))return[n];
  return[0];
 }
 const baja=Number(cap.baja)||0,corona=cap.tipo==="DOS_Y_MEDIO";
 for(let n=pallets;n>0;n--){
  let mejor=null;
  for(let a=n;a>=0;a--){
   const b=n-a;
   if(!admiteEstiba(ocup,[a,b],cap,true))continue;
   const fa=(Number(ocup[0])||0)+a,fb=(Number(ocup[1])||0)+b;
   const clave=[Math.abs(fa-fb),corona&&fa>baja+0.000001?1:0,fa<fb?1:0];
   if(!mejor||clave[0]<mejor.k[0]-0.000001||(Math.abs(clave[0]-mejor.k[0])<0.000001&&(clave[1]<mejor.k[1]||(clave[1]===mejor.k[1]&&clave[2]<mejor.k[2]))))mejor={a:a,b:b,k:clave};
  }
  if(mejor)return[mejor.a,mejor.b];
 }
 return[0,0];
}

function reconstruirVacias(dep){dep=depositoDe(dep);const catalogo=catalogoDe(dep);const vacias=[];if(!catalogo||!Array.isArray(catalogo.naves)){VACIAS[dep]=vacias;return vacias;}catalogo.naves.forEach(function(nave){(nave.pasillos||[]).forEach(function(pasillo){(pasillo.posiciones||[]).forEach(function(posicion){if(esVacia(nave.nave,pasillo.pasillo,posicion.posicion)){vacias.push(Object.assign({nave:nave.nave,pasillo:pasillo.pasillo},posicion));}});});});VACIAS[dep]=vacias;return vacias;}

function catalogoDe(dep){const meta=metaLocal(dep);return(meta&&meta.catalogo);}

  return respuestaSugerida(null, solicitud);
}
