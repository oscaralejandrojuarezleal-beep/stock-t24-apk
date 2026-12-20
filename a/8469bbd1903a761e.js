

function laCapRun_(fn,req){return new Promise(function(ok,mal){google.script.run.withSuccessHandler(function(r){if(r&&r.ok)ok(r);else mal(new Error(r&&r.mensaje||"Error"));}).withFailureHandler(function(e){mal(e instanceof Error?e:new Error(String(e&&e.message||e)));})[fn](req);});}
function laCapAbrir_(){const req=layoutAdminBaseReq_();if(!req.nave)return alert("Elegí la nave arriba.");const p=document.getElementById("laCapPanel");p.classList.remove("d-none");p.innerHTML='<div class="small text-muted">Cargando capacidad…</div>';
 laCapRun_("froCapLeerNaveApp",req).then(function(r){const cap=r.capacidad||{pasillos:{},fija:null};const nombres=Object.keys(r.pasillosLayout||{}).concat(Object.keys(cap.pasillos||{})).filter(function(x,i,a){return a.indexOf(x)===i;}).sort();
  if(r.esRack){p.innerHTML='<div class="small">Nave de racks: cuenta 1 pallet por posición (regla del depósito). No hace falta cargar nada.</div>';return;}
  let h='<div class="small fw-bold mb-1">Nave '+layoutAdminEsc_(r.nave)+' · '+layoutAdminEsc_(r.deposito)+(r.fuente!=="JSON"?' <span class="badge bg-warning text-dark">usando copia '+r.fuente+'</span>':'')+'</div><div class="row g-2">';
  nombres.forEach(function(k){const pos=(r.pasillosLayout||{})[k]||0;h+='<div class="col-6 col-md-3"><label class="small">Pasillo '+layoutAdminEsc_(k)+' · '+pos+' pos.</label><input type="number" min="0" max="200" class="form-control form-control-sm la-cap-pas" data-pas="'+layoutAdminEsc_(k)+'" value="'+(cap.pasillos&&cap.pasillos[k]!==undefined?cap.pasillos[k]:"")+'" placeholder="a piso"></div>';});
  h+='</div><div class="row g-2 mt-1"><div class="col-6 col-md-3"><label class="small">Capacidad fija a piso (opcional)</label><input id="laCapFijaPiso" type="number" min="0" class="form-control form-control-sm" value="'+(cap.fija?cap.fija.piso:"")+'"></div><div class="col-6 col-md-3"><label class="small">Capacidad fija total (opcional)</label><input id="laCapFijaTotal" type="number" min="0" class="form-control form-control-sm" value="'+(cap.fija?cap.fija.total:"")+'"></div></div>'+
   '<div class="small text-muted mt-1">Total del pasillo = posiciones habilitadas × a piso × '+r.apilado+'. Si cargás capacidad fija, la nave usa ese número.</div>'+
   '<div class="d-flex gap-2 mt-2"><button type="button" class="btn btn-primary btn-sm fw-bold" onclick="laCapGuardar_(this)">💾 Guardar capacidad</button></div>'+
   ((r.historial||[]).length?'<details class="mt-2"><summary class="small text-muted">Últimos cambios</summary><div class="small">'+r.historial.slice().reverse().map(function(x){return '<div>'+layoutAdminEsc_(x.fecha)+' · '+layoutAdminEsc_(x.por)+' · '+layoutAdminEsc_(x.cambio)+'</div>';}).join("")+'</div></details>':'');
  p.innerHTML=h;}).catch(function(e){p.innerHTML='<div class="small text-danger">'+layoutAdminEsc_(e.message)+'</div>';});}
async function laCapGuardar_(b){const req=layoutAdminBaseReq_();req.pasillos={};document.querySelectorAll("#laCapPanel .la-cap-pas").forEach(function(i){if(String(i.value).trim()!=="")req.pasillos[i.getAttribute("data-pas")]=Number(i.value);});
 const fp=document.getElementById("laCapFijaPiso").value,ft=document.getElementById("laCapFijaTotal").value;req.fija=Number(ft)>0?{piso:Number(fp)||0,total:Number(ft)}:null;
 if(!Object.keys(req.pasillos).length&&!req.fija)return alert("Cargá los pallets a piso de al menos un pasillo, o una capacidad fija.");
 if(!(await t24Confirmar("¿Guardar la capacidad de la nave "+req.nave+"? Cambia el índice de ocupación.")))return;
 b.disabled=true;laCapRun_("froCapGuardarNaveApp",req).then(function(r){layoutAdminSetEstado_(r.mensaje,"ok");laCapAbrir_();}).catch(function(e){layoutAdminSetEstado_(e.message,"error");b.disabled=false;});}

