
// analisis-frescura-foto-sellada — funciones de Index (origen: Index). Sin cambios de lógica.
const AF_SNAPSHOT_MODULO_="ANALISIS_FRESCURA_SELLADO";

const AF_SNAPSHOT_CLAVE_="BASE_TODOS_V1";

let AF_SNAPSHOT_MEMORIA_=null;

let AF_SNAPSHOT_PROMESA_=null;

function afSnapshotClonar_(v){try{return JSON.parse(JSON.stringify(v));}catch(e){return v;}}

function afSnapshotFiltrosNeutros_(){const estado=document.getElementById("afFiltroEstado");const codigo=document.getElementById("afFiltroCodigo");return(!estado||String(estado.value||"TODOS").toUpperCase()==="TODOS")&&(!codigo||!String(codigo.value||"").trim());}

function afSnapshotEsCompleto_(res){if(!res||res.status!=="OK"||!Array.isArray(res.data))return false;const declaradas=Number(res.filas);if(isFinite(declaradas)&&declaradas>=0&&res.data.length<declaradas){console.warn("Análisis Frescura: no se sella porque la respuesta está recortada.",res.data.length,declaradas);return false;}return true;}

function afSnapshotRevisionLayout_(deposito){try{return typeof layoutLeerRevisionLocal_==="function"?Number(layoutLeerRevisionLocal_(deposito))||0:0;}catch(e){return 0;}}

const AF_SNAPSHOT_DB_="T24_ANALISIS_FRESCURA_FOTO_V1",AF_SNAPSHOT_STORE_="snapshots";

function afSnapshotAbrirDB_(){return new Promise(function(resolve,reject){if(!window.indexedDB){reject(new Error("IndexedDB no disponible."));return;}const r=indexedDB.open(AF_SNAPSHOT_DB_,1);r.onupgradeneeded=function(){const db=r.result;if(!db.objectStoreNames.contains(AF_SNAPSHOT_STORE_))db.createObjectStore(AF_SNAPSHOT_STORE_,{keyPath:"id"});};r.onsuccess=function(){resolve(r.result);};r.onerror=function(){reject(r.error||new Error("No se pudo abrir la base local de la foto."));};r.onblocked=function(){reject(new Error("La base local de la foto está bloqueada por otra pestaña."));};});}

async function afSnapshotGuardarDB_(valor){const db=await afSnapshotAbrirDB_();return new Promise(function(resolve,reject){const tx=db.transaction(AF_SNAPSHOT_STORE_,"readwrite");tx.objectStore(AF_SNAPSHOT_STORE_).put({id:AF_SNAPSHOT_MODULO_+"|"+AF_SNAPSHOT_CLAVE_,valor:valor,fecha:Date.now()});tx.oncomplete=function(){db.close();resolve(true);};tx.onerror=function(){const e=tx.error||new Error("No se pudo guardar la foto virtual.");db.close();reject(e);};tx.onabort=function(){const e=tx.error||new Error("Se abortó el guardado de la foto virtual.");db.close();reject(e);};});}

async function afSnapshotLeerDB_(){const db=await afSnapshotAbrirDB_();return new Promise(function(resolve,reject){const tx=db.transaction(AF_SNAPSHOT_STORE_,"readonly"),r=tx.objectStore(AF_SNAPSHOT_STORE_).get(AF_SNAPSHOT_MODULO_+"|"+AF_SNAPSHOT_CLAVE_);r.onsuccess=function(){const x=r.result;db.close();resolve(x?x.valor:null);};r.onerror=function(){const e=r.error||new Error("No se pudo leer la foto virtual.");db.close();reject(e);};});}

async function afSnapshotBorrarDB_(){const db=await afSnapshotAbrirDB_();return new Promise(function(resolve,reject){const tx=db.transaction(AF_SNAPSHOT_STORE_,"readwrite");tx.objectStore(AF_SNAPSHOT_STORE_).delete(AF_SNAPSHOT_MODULO_+"|"+AF_SNAPSHOT_CLAVE_);tx.oncomplete=function(){db.close();resolve(true);};tx.onerror=function(){const e=tx.error||new Error("No se pudo borrar la foto virtual.");db.close();reject(e);};});}

async function afGuardarSnapshotSelladoIndex_(res,origen){if(!afSnapshotFiltrosNeutros_()||!afSnapshotEsCompleto_(res))return false;const ahora=new Date();const snap={version:2,snapshotId:"AF-"+ahora.getTime(),fechaSellado:ahora.toISOString(),origen:String(origen||"ANALISIS_ACTUAL"),layoutRevision:{CAMPANA:afSnapshotRevisionLayout_("CAMPANA"),"ESCOBAR 2":afSnapshotRevisionLayout_("ESCOBAR 2")},respuesta:{status:"OK",message:"Foto sellada local de Análisis Frescura.",filas:res.data.length,data:afSnapshotClonar_(res.data)}};await afSnapshotGuardarDB_(snap);const ver=await afSnapshotLeerDB_();if(!ver||!ver.respuesta||!Array.isArray(ver.respuesta.data)||String(ver.snapshotId||"")!==String(snap.snapshotId||""))throw new Error("La foto virtual se escribió pero no pudo verificarse.");AF_SNAPSHOT_MEMORIA_=ver;window.AF_SNAPSHOT_FRESCURA_SELLADO_=ver;return true;}

async function afLeerSnapshotSelladoIndex_(){if(AF_SNAPSHOT_MEMORIA_)return AF_SNAPSHOT_MEMORIA_;if(AF_SNAPSHOT_PROMESA_)return AF_SNAPSHOT_PROMESA_;AF_SNAPSHOT_PROMESA_=afSnapshotLeerDB_().then(function(snap){if(!snap||!snap.respuesta||!Array.isArray(snap.respuesta.data))return null;AF_SNAPSHOT_MEMORIA_=snap;window.AF_SNAPSHOT_FRESCURA_SELLADO_=snap;return snap;}).catch(function(e){console.warn("No se pudo leer la foto sellada de Análisis Frescura:",e);return null;}).finally(function(){AF_SNAPSHOT_PROMESA_=null;});return AF_SNAPSHOT_PROMESA_;}

async function afBorrarSnapshotSelladoIndex_(){AF_SNAPSHOT_MEMORIA_=null;window.AF_SNAPSHOT_FRESCURA_SELLADO_=null;try{return await afSnapshotBorrarDB_();}catch(e){console.warn("No se pudo borrar la foto sellada de Análisis Frescura:",e);return false;}}

function afFiltrarSnapshotSelladoIndex_(snap){const base=snap&&snap.respuesta?snap.respuesta:null;const rows=base&&Array.isArray(base.data)?base.data:[];const estadoEl=document.getElementById("afFiltroEstado");const codigoEl=document.getElementById("afFiltroCodigo");const estadoFiltro=String(estadoEl?estadoEl.value:"TODOS").trim().toUpperCase();const codigoFiltro=String(codigoEl?codigoEl.value:"").trim();const grupos={};const orden=[];rows.forEach(function(item){const key=item&&item.afGrupoEquiv?"GRUPO|"+String(item.afGrupoEquiv):"SKU|"+String((item&&item.deposito)||"")+"|"+String((item&&item.codigo)||"")+"|"+String((item&&item.vencimiento)||"");if(!grupos[key]){grupos[key]=[];orden.push(key);}grupos[key].push(item);});const data=[];orden.forEach(function(key){const items=grupos[key]||[];const pasaEstado=estadoFiltro==="TODOS"||items.some(function(item){return String((item&&item.estado)||"").trim().toUpperCase()===estadoFiltro;});if(!pasaEstado)return;const pasaCodigo=!codigoFiltro||items.some(function(item){const codigo=String((item&&item.codigo)||"");const codigosGrupo=String((item&&item.afGrupoCodigos)||"");return codigo.indexOf(codigoFiltro)!==-1||codigosGrupo.indexOf(codigoFiltro)!==-1;});if(!pasaCodigo)return;items.forEach(function(item){data.push(afSnapshotClonar_(item));});});return{status:"OK",message:"Foto sellada local · "+String((snap&&snap.snapshotId)||""),filas:data.length,data:data,__desdeSnapshotSellado:true,__snapshotId:snap?snap.snapshotId:"",__fechaSellado:snap?snap.fechaSellado:""};}

function afMostrarSnapshotSelladoIndex_(snap){if(!snap||!snap.respuesta)return false;const res=afFiltrarSnapshotSelladoIndex_(snap);afUltimaRespuestaAnalisisFrescuraIndex=res;renderAnalisisFrescuraIndex(res);const estado=document.getElementById("estadoAnalisisFrescura");if(estado){const fecha=snap.fechaSellado?new Date(snap.fechaSellado):null;const fechaTxt=fecha&&!isNaN(fecha.getTime())?fecha.toLocaleString("es-AR"):"";estado.className="alert alert-success small";estado.classList.remove("d-none");estado.innerText="🔒 Foto sellada local"+(fechaTxt?" · "+fechaTxt:"")+" · Filas visibles: "+res.filas+". Stock/Layout no cambian hasta Actualizar según layout.";}return true;}

