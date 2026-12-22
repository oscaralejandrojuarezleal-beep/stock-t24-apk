
// ingresos-egresos-historico-del-dia — funciones de Index (origen: Index). Sin cambios de lógica.
function t24HistDiaDep_(){return String(typeof obtenerDepositoActivo==="function"?obtenerDepositoActivo():"CAMPANA").trim().toUpperCase();}

function t24HistDiaHoy_(){if(typeof movIeFechaHoyTexto_==="function")return movIeFechaHoyTexto_();const d=new Date();return String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0")+"/"+String(d.getFullYear()).slice(-2);}

function t24HistFechaNorm_(v){const s=String(v||"").trim(),m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);if(!m)return"";let y=Number(m[3]);if(y<100)y+=2000;const d=new Date(y,Number(m[2])-1,Number(m[1]));if(isNaN(d.getTime())||d.getDate()!==Number(m[1])||d.getMonth()!==Number(m[2])-1||d.getFullYear()!==y)return"";return String(d.getDate()).padStart(2,"0")+"/"+String(d.getMonth()+1).padStart(2,"0")+"/"+String(d.getFullYear()).slice(-2);}

function t24HistFechaTs_(v){const s=t24HistFechaNorm_(v);if(!s)return 0;const p=s.split("/");return new Date(2000+Number(p[2]),Number(p[1])-1,Number(p[0])).getTime();}

function t24HistFechaEn7_(v){const ts=t24HistFechaTs_(v);if(!ts)return false;const h=new Date();h.setHours(0,0,0,0);const min=new Date(h);min.setDate(min.getDate()-6);return ts>=min.getTime()&&ts<=h.getTime();}

function t24HistDiaKey_(dep,fecha){return"T24_HIST_DIA_V2|"+String(dep||"").trim().toUpperCase()+"|"+t24HistFechaNorm_(fecha||t24HistDiaHoy_());}

function t24HistDiaLeer_(dep,fecha){try{const x=JSON.parse(localStorage.getItem(t24HistDiaKey_(dep,fecha))||"null");return x&&Array.isArray(x.rows)?x:null;}catch(e){return null;}}

function t24HistLimpiar7_(dep){try{dep=String(dep||"").trim().toUpperCase();const pref="T24_HIST_DIA_V2|"+dep+"|",b=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.indexOf(pref)===0&&!t24HistFechaEn7_(k.slice(pref.length)))b.push(k);}b.forEach(function(k){localStorage.removeItem(k);});}catch(e){}}

function t24HistDiaGuardar_(dep,rows,revision,fecha){fecha=t24HistFechaNorm_(fecha||t24HistDiaHoy_());if(!fecha||!t24HistFechaEn7_(fecha))return;try{localStorage.setItem(t24HistDiaKey_(dep,fecha),JSON.stringify({fecha:fecha,revision:Number(revision)||0,rows:Array.isArray(rows)?rows:[],ts:Date.now()}));t24HistLimpiar7_(dep);}catch(e){}}

function t24HistVistaDiaCompleto_(){const f=document.getElementById("histMovFecha"),dt=document.getElementById("histMovDT"),cod=document.getElementById("histMovCodigo"),tipo=document.getElementById("histMovTipo");return!!f&&t24HistFechaEn7_(f.value)&&(!dt||!String(dt.value||"").trim())&&(!cod||!String(cod.value||"").trim())&&(!tipo||String(tipo.value||"TODOS")==="TODOS");}

function t24HistDiaAplicar_(dep,rows,revision,fecha){
 dep=String(dep||'').trim().toUpperCase();fecha=t24HistFechaNorm_(fecha||t24HistDiaHoy_());rows=Array.isArray(rows)?rows:[];
 t24HistDiaGuardar_(dep,rows,revision,fecha);T24_GLOBAL_MOVIMIENTOS_REV_LOCAL_[dep]=Number(revision)||0;
 const f=document.getElementById('histMovFecha');
 if(typeof seccionActiva!=='undefined'&&String(seccionActiva)==='ingresos'&&t24HistDiaDep_()===dep&&f&&t24HistFechaNorm_(f.value)===fecha&&t24HistVistaDiaCompleto_()){
  if(typeof buscarHistoricoIngresosEgresos==='function')buscarHistoricoIngresosEgresos();
  else if(typeof renderHistoricoIngresosEgresos==='function')renderHistoricoIngresosEgresos(rows);
 }
}

function t24Hist7Aplicar_(dep,foto){
 dep=String(dep||'').trim().toUpperCase();foto=foto||{};const rev=Number(foto.revision)||0;
 (Array.isArray(foto.fotos)?foto.fotos:[]).forEach(x=>{if(x&&Array.isArray(x.rows))t24HistDiaGuardar_(dep,x.rows,rev,x.fecha);});
 T24_GLOBAL_MOVIMIENTOS_REV_LOCAL_[dep]=rev;t24HistLimpiar7_(dep);
 const f=document.getElementById('histMovFecha'),fecha=f?t24HistFechaNorm_(f.value):'',cache=fecha?t24HistDiaLeer_(dep,fecha):null;
 if(cache&&typeof seccionActiva!=='undefined'&&String(seccionActiva)==='ingresos'&&t24HistDiaDep_()===dep&&t24HistVistaDiaCompleto_()){
  if(typeof buscarHistoricoIngresosEgresos==='function')buscarHistoricoIngresosEgresos();
  else if(typeof renderHistoricoIngresosEgresos==='function')renderHistoricoIngresosEgresos(cache.rows||[]);
 }
}

function t24HistDiaAgregar_(dep,rows,revision){dep=String(dep||"").trim().toUpperCase();rows=Array.isArray(rows)?rows:[];if(!rows.length)return;const fecha=t24HistDiaHoy_(),actual=t24HistDiaLeer_(dep,fecha),mapa={};rows.concat(actual&&Array.isArray(actual.rows)?actual.rows:[]).forEach(function(r){const k=String(r&&r.filaHistorico||"");if(k&&!mapa[k])mapa[k]=r;});const salida=Object.keys(mapa).map(function(k){return mapa[k];}).sort(function(a,b){return Number(b.fechaOrden||0)-Number(a.fechaOrden||0);});t24HistDiaAplicar_(dep,salida,revision,fecha);}

function t24HistDiaAbrirLocal_(){
 const dep=t24HistDiaDep_(),f=document.getElementById('histMovFecha'),fecha=t24HistFechaNorm_(f&&f.value?f.value:t24HistDiaHoy_()),cache=t24HistDiaLeer_(dep,fecha);
 if(!cache)return false;
 T24_GLOBAL_MOVIMIENTOS_REV_LOCAL_[dep]=Number(cache.revision)||0;
 if(typeof buscarHistoricoIngresosEgresos==='function')buscarHistoricoIngresosEgresos();
 else if(typeof renderHistoricoIngresosEgresos==='function')renderHistoricoIngresosEgresos(cache.rows||[]);
 return true;
}

