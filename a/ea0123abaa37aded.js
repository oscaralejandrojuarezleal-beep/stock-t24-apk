
// control-operativo-configuracion — funciones de control-operativo (origen: Control_Operativo_UI / interno). Sin cambios de lógica.
/* ===== CONFIGURACIÓN PROFESIONAL ===== */
function CO_cfgEstado_(txt,cls){const e=document.getElementById('coCfgSaveState');if(e){e.textContent=txt||'';e.className='co-save-state'+(cls?' '+cls:'');}}

function CO_cfgProgress_(pct){const b=document.getElementById('coCfgSaveBar');if(b)b.style.width=Math.max(0,Math.min(100,Number(pct)||0))+'%';}

function CO_cfgDirty_(msg){CO_UI.cfgDirty=true;CO_cfgEstado_(msg||'Cambios sin guardar','dirty');}

function CO_cfgAutoAgregar_(){CO_cfgAutosSync_();const list=CO_UI.ctrlBoot.config.autoelevadores=CO_UI.ctrlBoot.config.autoelevadores||[],nums=list.map(function(a){return String(a.codigo||'');}).filter(function(x){return /^\d+$/.test(x);}).map(Number),n=(nums.length?Math.max.apply(null,nums):0)+1;list.push({id:'NEW-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),numero:0,codigo:String(n),marca:'',modelo:'',color:'',alias:'',detalle:'',activo:true,nombre:'',_nuevo:true});CO_cfgDirty_('Autoelevador '+n+' agregado · falta guardar');CO_cfgAutosRender_();}

async function CO_cfgAutoEliminar_(id){CO_cfgAutosSync_();const a=(CO_UI.ctrlBoot.config.autoelevadores||[]).find(function(x){return String(x.id)===String(id);});if(!a)return;if(!(await t24Confirmar('Quitar '+CO_autoLabelCliente_(a)+' de la configuración? El histórico guardado no se borra.')))return;a._eliminar=true;a.activo=false;CO_cfgDirty_('Autoelevador marcado para quitar · falta guardar');CO_cfgAutosRender_();}

function CO_cfgAutosSync_(){document.querySelectorAll('[data-co-auto-row]').forEach(function(row){const id=row.getAttribute('data-co-auto-row'),a=(CO_UI.ctrlBoot.config.autoelevadores||[]).find(function(x){return String(x.id)===String(id);});if(a){a.codigo=(row.querySelector('[data-a-codigo]')||{}).value?row.querySelector('[data-a-codigo]').value.trim().toUpperCase():'';a.marca=(row.querySelector('[data-a-marca]')||{}).value?row.querySelector('[data-a-marca]').value.trim():'';a.modelo=(row.querySelector('[data-a-modelo]')||{}).value?row.querySelector('[data-a-modelo]').value.trim():'';a.color=(row.querySelector('[data-a-color]')||{}).value?row.querySelector('[data-a-color]').value.trim().toUpperCase():'';a.alias=(row.querySelector('[data-a-alias]')||{}).value?row.querySelector('[data-a-alias]').value.trim():'';a.detalle=(row.querySelector('[data-a-detalle]')||{}).value?row.querySelector('[data-a-detalle]').value.trim():'';a.activo=row.querySelector('[data-a-active]').checked;a.nombre=CO_autoLabelCliente_(a);}});}

function CO_cfgAutosRender_(){const list=(CO_UI.ctrlBoot.config.autoelevadores||[]).filter(function(a){return a._eliminar!==true;}).slice().sort(function(a,b){const ca=String(a.codigo||a.numero||''),cb=String(b.codigo||b.numero||''),na=/^\d+$/.test(ca)?Number(ca):10000+(Number((ca.match(/^A(\d+)$/i)||[])[1])||Number(a.numero||0)),nb=/^\d+$/.test(cb)?Number(cb):10000+(Number((cb.match(/^A(\d+)$/i)||[])[1])||Number(b.numero||0));return na-nb;});document.getElementById('coCfgAutosList').innerHTML=list.length?'<div class="co-auto-row co-auto-row-head small fw-bold text-muted"><span>Código</span><span>Marca</span><span>Modelo</span><span>Color</span><span>Alias</span><span>Detalle</span><span>Estado</span></div>'+list.map(function(a){return '<div class="co-auto-row" data-co-auto-row="'+CO_esc_(a.id)+'"><input data-a-codigo class="form-control form-control-sm text-center fw-bold" value="'+CO_esc_(a.codigo||a.numero||'')+'" placeholder="1 / A1" oninput="CO_cfgDirty_()"><input data-a-marca class="form-control form-control-sm" value="'+CO_esc_(a.marca||'')+'" placeholder="Marca" oninput="CO_cfgDirty_()"><input data-a-modelo class="form-control form-control-sm" value="'+CO_esc_(a.modelo||'')+'" placeholder="Modelo" oninput="CO_cfgDirty_()"><input data-a-color class="form-control form-control-sm" value="'+CO_esc_(a.color||'')+'" placeholder="Color" oninput="CO_cfgDirty_()"><input data-a-alias class="form-control form-control-sm" value="'+CO_esc_(a.alias||'')+'" placeholder="Alias" oninput="CO_cfgDirty_()"><input data-a-detalle class="form-control form-control-sm" value="'+CO_esc_(a.detalle||'')+'" placeholder="Detalle / referencia histórica" oninput="CO_cfgDirty_()"><span class="d-flex gap-1 align-items-center"><label class="small d-flex align-items-center gap-1"><input data-a-active type="checkbox" '+(a.activo!==false?'checked':'')+' onchange="CO_cfgDirty_()"> Activo</label><button type="button" class="btn btn-outline-danger btn-sm" title="Quitar de configuración (el histórico se conserva)" onclick="CO_cfgAutoEliminar_(&quot;'+CO_esc_(a.id)+'&quot;)">×</button></span></div>';}).join(''):'<div class="small text-muted">Sin autoelevadores configurados.</div>';}

function CO_cfgDriversSync_(){document.querySelectorAll('[data-co-driver-row]').forEach(function(row){const id=row.getAttribute('data-co-driver-row'),x=(CO_UI.ctrlBoot.config.autoelevadoristas||[]).find(function(a){return String(a.id)===String(id);});if(x){x.nombre=row.querySelector('[data-p-name]').value.trim();x.activo=row.querySelector('[data-p-active]').checked;}});}

function CO_cfgDriverAgregar_(){CO_cfgDriversSync_();CO_UI.ctrlBoot.config.autoelevadoristas=CO_UI.ctrlBoot.config.autoelevadoristas||[];CO_UI.ctrlBoot.config.autoelevadoristas.push({id:'NEW-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),nombre:'',activo:true});CO_cfgDirty_('Autoelevadorista agregado · falta guardar');CO_cfgDriversRender_();}

function CO_cfgDriverEliminar_(id){CO_cfgDriversSync_();CO_UI.ctrlBoot.config.autoelevadoristas=(CO_UI.ctrlBoot.config.autoelevadoristas||[]).filter(function(x){return String(x.id)!==String(id);});CO_cfgDirty_('Autoelevadorista quitado · falta guardar');CO_cfgDriversRender_();}

function CO_cfgDriversRender_(){const list=CO_UI.ctrlBoot.config.autoelevadoristas||[];document.getElementById('coCfgDriversList').innerHTML=list.length?list.map(function(x){return '<div class="co-person-row" data-co-driver-row="'+CO_esc_(x.id)+'"><input data-p-name class="form-control form-control-sm" value="'+CO_esc_(x.nombre||'')+'" placeholder="Nombre y apellido" oninput="CO_cfgDirty_()"><label class="small d-flex align-items-center gap-1"><input data-p-active type="checkbox" '+(x.activo!==false?'checked':'')+' onchange="CO_cfgDirty_()"> Activo</label><button type="button" class="btn btn-outline-danger btn-sm" onclick="CO_cfgDriverEliminar_(&quot;'+CO_esc_(x.id)+'&quot;)">×</button></div>';}).join(''):'<div class="small text-muted">Sin autoelevadoristas configurados.</div>';}

function CO_cfgLimpPersonalSync_(){document.querySelectorAll('[data-co-limp-person-row]').forEach(function(row){const id=row.getAttribute('data-co-limp-person-row'),x=(CO_UI.ctrlBoot.config.personalLimpieza||[]).find(function(a){return String(a.id)===String(id);});if(x){x.nombre=row.querySelector('[data-p-name]').value.trim();x.activo=row.querySelector('[data-p-active]').checked;x.principal=row.querySelector('[data-p-principal]').checked;}});}

function CO_cfgLimpPrincipal_(id){document.querySelectorAll('[data-co-limp-person-row]').forEach(function(row){const c=row.querySelector('[data-p-principal]');if(c)c.checked=row.getAttribute('data-co-limp-person-row')===id;});CO_cfgDirty_('Responsable predeterminado modificado · falta guardar');}

function CO_cfgLimpPersonaAgregar_(){CO_cfgLimpPersonalSync_();CO_UI.ctrlBoot.config.personalLimpieza=CO_UI.ctrlBoot.config.personalLimpieza||[];CO_UI.ctrlBoot.config.personalLimpieza.push({id:'NEW-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),nombre:'',activo:true,principal:!(CO_UI.ctrlBoot.config.personalLimpieza||[]).some(function(x){return x.principal;})});CO_cfgDirty_('Personal de limpieza agregado · falta guardar');CO_cfgLimpPersonalRender_();}

function CO_cfgLimpPersonaEliminar_(id){CO_cfgLimpPersonalSync_();CO_UI.ctrlBoot.config.personalLimpieza=(CO_UI.ctrlBoot.config.personalLimpieza||[]).filter(function(x){return String(x.id)!==String(id);});if(!(CO_UI.ctrlBoot.config.personalLimpieza||[]).some(function(x){return x.principal;})){const p=(CO_UI.ctrlBoot.config.personalLimpieza||[]).find(function(x){return x.activo!==false;});if(p)p.principal=true;}CO_cfgDirty_('Personal de limpieza quitado · falta guardar');CO_cfgLimpPersonalRender_();}

function CO_cfgLimpPersonalRender_(){const list=CO_UI.ctrlBoot.config.personalLimpieza||[];document.getElementById('coCfgLimpPersonalList').innerHTML=list.length?list.map(function(x){return '<div class="co-person-row" data-co-limp-person-row="'+CO_esc_(x.id)+'"><input data-p-name class="form-control form-control-sm" value="'+CO_esc_(x.nombre||'')+'" placeholder="Nombre y apellido" oninput="CO_cfgDirty_()"><label class="small"><input data-p-principal type="radio" name="coLimpPrincipal" '+(x.principal?'checked':'')+' onchange="CO_cfgLimpPrincipal_(\''+CO_esc_(x.id)+'\')"> Predeterminado</label><label class="small"><input data-p-active type="checkbox" '+(x.activo!==false?'checked':'')+' onchange="CO_cfgDirty_()"> Activo</label><button type="button" class="btn btn-outline-danger btn-sm" onclick="CO_cfgLimpPersonaEliminar_(&quot;'+CO_esc_(x.id)+'&quot;)">×</button></div>';}).join(''):'<div class="small text-muted">Sin personal configurado.</div>';}

function CO_cfgTareas_(tipo){if(tipo==='BANO')return[['INODOROS','Inodoros'],['LAVAMANOS','Lavamanos'],['ESPEJOS','Espejos'],['PISOS','Pisos'],['PAREDES','Paredes'],['PUERTAS','Puertas'],['VENTANAS','Ventanas'],['PAPEL_SANITARIO','Papel sanitario'],['TOALLAS_MANO','Toallas de mano'],['JABON','Jabón'],['DESODORANTE','Desodorante']];if(tipo==='COMEDOR')return[['PISOS','Pisos'],['MESAS','Mesas'],['SILLAS','Sillas'],['MESADAS','Mesadas'],['ELECTRODOMESTICOS','Heladera / microondas / electrodomésticos'],['VENTANAS','Ventanas'],['RETIRO_BASURA','Retiro de basura']];return[['PISOS','Pisos'],['ESCRITORIOS','Escritorios'],['ESTANTES','Estantes'],['VENTANAS','Ventanas'],['RETIRO_BASURA','Retiro de basura'],['ESCALERAS','Escaleras']];}

function CO_cfgLugaresSync_(){document.querySelectorAll('[data-co-lugar-row]').forEach(function(row){const id=row.getAttribute('data-co-lugar-row'),x=(CO_UI.ctrlBoot.config.lugaresLimpieza||[]).find(function(a){return String(a.id)===String(id);});if(!x)return;x.tipo=row.querySelector('[data-l-tipo]').value;x.nave=row.querySelector('[data-l-nave]').value;x.nombre=row.querySelector('[data-l-name]').value.trim();x.activo=row.querySelector('[data-l-active]').checked;x.tareas=Array.from(row.querySelectorAll('[data-l-task]:checked')).map(function(c){return c.value;});});}

function CO_cfgLugarAgregar_(tipo){CO_cfgLugaresSync_();const dep=CO_UI.ctrlBoot.deposito,naves=CO_UI.ctrlBoot.config.naves||[],tareas=CO_cfgTareas_(tipo).map(function(x){return x[0];});CO_UI.ctrlBoot.config.lugaresLimpieza=CO_UI.ctrlBoot.config.lugaresLimpieza||[];CO_UI.ctrlBoot.config.lugaresLimpieza.push({id:'NEW-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),tipo:tipo,nave:dep==='ESCOBAR 2'?'NAVE ÚNICA':(naves[0]||''),nombre:tipo==='COMEDOR'?'COMEDOR':'',tareas:tareas,activo:true});CO_cfgDirty_((tipo==='BANO'?'Baño':(tipo==='COMEDOR'?'Comedor':'Oficina'))+' agregado · falta guardar');CO_cfgLugaresRender_();}

function CO_cfgLugarEliminar_(id){CO_cfgLugaresSync_();CO_UI.ctrlBoot.config.lugaresLimpieza=(CO_UI.ctrlBoot.config.lugaresLimpieza||[]).filter(function(x){return String(x.id)!==String(id);});CO_cfgDirty_('Lugar de limpieza quitado · falta guardar');CO_cfgLugaresRender_();}

function CO_cfgLugarTipo_(id,tipo){CO_cfgLugaresSync_();const x=(CO_UI.ctrlBoot.config.lugaresLimpieza||[]).find(function(a){return String(a.id)===String(id);});if(x){x.tipo=tipo;x.tareas=CO_cfgTareas_(tipo).map(function(t){return t[0];});if(tipo==='COMEDOR'&&!String(x.nombre||'').trim())x.nombre='COMEDOR';}CO_cfgDirty_('Tipo de lugar modificado · revisá tareas');CO_cfgLugaresRender_();}

function CO_cfgLugaresRender_(){const dep=CO_UI.ctrlBoot.deposito,naves=CO_UI.ctrlBoot.config.naves||[],list=CO_UI.ctrlBoot.config.lugaresLimpieza||[];document.getElementById('coCfgLugaresList').innerHTML=list.length?list.map(function(x){const tareas=CO_cfgTareas_(x.tipo),sel=x.tareas||[];return '<div class="co-clean-row" data-co-lugar-row="'+CO_esc_(x.id)+'"><select data-l-tipo class="form-select form-select-sm" onchange="CO_cfgLugarTipo_(\''+CO_esc_(x.id)+'\',this.value)"><option value="OFICINA" '+(x.tipo==='OFICINA'?'selected':'')+'>OFICINA</option><option value="BANO" '+(x.tipo==='BANO'?'selected':'')+'>BAÑO</option><option value="COMEDOR" '+(x.tipo==='COMEDOR'?'selected':'')+'>COMEDOR</option></select><select data-l-nave class="form-select form-select-sm" '+(dep==='ESCOBAR 2'?'disabled':'')+' onchange="CO_cfgDirty_()">'+naves.map(function(n){return '<option '+(n===x.nave?'selected':'')+'>'+CO_esc_(n)+'</option>';}).join('')+'</select><input data-l-name class="form-control form-control-sm" value="'+CO_esc_(x.nombre||'')+'" placeholder="Nombre del lugar" oninput="CO_cfgDirty_()"><span class="d-flex gap-1"><label class="small"><input data-l-active type="checkbox" '+(x.activo!==false?'checked':'')+' onchange="CO_cfgDirty_()"> Activo</label><button type="button" class="btn btn-outline-danger btn-sm" onclick="CO_cfgLugarEliminar_(&quot;'+CO_esc_(x.id)+'&quot;)">×</button></span><div class="co-clean-tasks">'+tareas.map(function(t){return '<label><input data-l-task type="checkbox" value="'+t[0]+'" '+(sel.indexOf(t[0])>=0?'checked':'')+' onchange="CO_cfgDirty_()"> '+CO_esc_(t[1])+'</label>';}).join('')+'</div></div>';}).join(''):'<div class="small text-muted">Sin oficinas, baños ni comedor configurados.</div>';}

function CO_cfgLimpDepTareasCatalog_(){return[['PISOS','Pisos'],['PASILLOS','Pasillos'],['RACKS_ESTIBAS','Racks / estibas'],['RESIDUOS','Residuos'],['DERRAMES','Derrames'],['TELARANAS','Telarañas']];}

function CO_cfgLimpDepTasksRender_(){const box=document.getElementById('coCfgLimpDepTasks');if(!box||!CO_UI.ctrlBoot)return;const all=CO_cfgLimpDepTareasCatalog_(),sel=Array.isArray(CO_UI.ctrlBoot.config.limpiezaDepositoTareas)?CO_UI.ctrlBoot.config.limpiezaDepositoTareas:all.map(function(x){return x[0];});box.innerHTML=all.map(function(t){return '<label><input data-co-limp-dep-task-cfg type="checkbox" value="'+t[0]+'" '+(sel.indexOf(t[0])>=0?'checked':'')+' onchange="CO_cfgDirty_()"> '+CO_esc_(t[1])+'</label>';}).join('');}

function CO_cfgLimpDepTasksSync_(){if(!CO_UI.ctrlBoot)return;CO_UI.ctrlBoot.config.limpiezaDepositoTareas=Array.from(document.querySelectorAll('[data-co-limp-dep-task-cfg]:checked')).map(function(x){return x.value;});}

function CO_cfgTempRender_(){const box=document.getElementById('coCfgTemp');if(!box||!CO_UI.ctrlBoot)return;const c=CO_UI.ctrlBoot.config,T=c.termometros||[],v=function(x){return CO_esc_(x===undefined||x===null?'':x);};box.innerHTML='<table class="table table-sm mb-0"><thead><tr><th>Nave</th><th>Equipo / termómetro</th><th>Mínima °C</th><th>Máxima °C</th></tr></thead><tbody>'+(c.naves||[]).map(function(n){const t=T.find(function(x){return x.nave===n;})||{};return '<tr data-co-temp-row="'+CO_esc_(n)+'"><td class="fw-bold text-nowrap">'+CO_esc_(n)+'</td><td><input data-tm-eq class="form-control form-control-sm" style="min-width:120px" maxlength="120" value="'+v(t.equipo)+'" placeholder="Equipo" aria-label="Equipo de '+CO_esc_(n)+'" oninput="CO_cfgDirty_()"></td><td><input data-tm-min type="number" step="0.1" class="form-control form-control-sm" style="min-width:74px" value="'+v(t.min)+'" aria-label="Mínima de '+CO_esc_(n)+'" oninput="CO_cfgDirty_()"></td><td><input data-tm-max type="number" step="0.1" class="form-control form-control-sm" style="min-width:74px" value="'+v(t.max)+'" aria-label="Máxima de '+CO_esc_(n)+'" oninput="CO_cfgDirty_()"></td></tr>';}).join('')+'</tbody></table>';}

function CO_cfgTempSync_(){const R=Array.from(document.querySelectorAll('[data-co-temp-row]'));if(!R.length||!CO_UI.ctrlBoot)return;CO_UI.ctrlBoot.config.termometros=R.map(function(r){const t={nave:r.getAttribute('data-co-temp-row'),equipo:r.querySelector('[data-tm-eq]').value.trim(),min:r.querySelector('[data-tm-min]').value.trim(),max:r.querySelector('[data-tm-max]').value.trim()};if(t.min!==''&&t.max!==''&&Number(t.min)>Number(t.max))throw new Error('En '+t.nave+' la temperatura mínima es mayor que la máxima.');return t;});}

function CO_cfgAutoUbicarTodos_(lista,nave,tipo){lista=Array.isArray(lista)?lista:[];const activos=lista.filter(function(x){return x&&x.nave===nave&&x.activo!==false;}),faltan=activos.filter(function(x){return x.ubicado!==true;}).slice().sort(function(a,b){return String(a.numero||'').localeCompare(String(b.numero||''),undefined,{numeric:true});});if(!faltan.length)return 0;const ocupados=activos.filter(function(x){return x.ubicado===true;}).map(function(x){return{x:Number(x.x)||50,y:Number(x.y)||50};}),puntos=[];for(let y=8;y<=92;y+=7){for(let x=5;x<=95;x+=5)puntos.push({x:x,y:y});}faltan.forEach(function(obj){let mejor=null,mejorScore=-Infinity;puntos.forEach(function(p){const usado=ocupados.some(function(o){return Math.abs(o.x-p.x)<2&&Math.abs(o.y-p.y)<2;});if(usado)return;let score;if(!ocupados.length){score=-((p.x-50)*(p.x-50)+(p.y-50)*(p.y-50));}else{let min=Infinity;ocupados.forEach(function(o){const d=(p.x-o.x)*(p.x-o.x)+(p.y-o.y)*(p.y-o.y);if(d<min)min=d;});const centro=(p.x-50)*(p.x-50)+(p.y-50)*(p.y-50);score=min-(centro*.015);}if(score>mejorScore){mejorScore=score;mejor=p;}});if(!mejor)mejor={x:50,y:50};obj.x=mejor.x;obj.y=mejor.y;obj.ubicado=true;ocupados.push({x:mejor.x,y:mejor.y});});CO_cfgDirty_((tipo==='EXTINTORES'?'Matafuegos':'Trampas')+' ubicados automáticamente · falta guardar');return faltan.length;}

function CO_cfgTrapSyncDom_(){document.querySelectorAll('[data-co-trap-row]').forEach(function(row){const id=row.getAttribute('data-co-trap-row'),x=(CO_UI.ctrlBoot.config.trampas||[]).find(function(a){return String(a.id)===String(id);});if(!x)return;x.numero=row.querySelector('[data-t-num]').value.trim();x.detalle=row.querySelector('[data-t-det]').value.trim();x.activo=row.querySelector('[data-t-active]').checked;});}

function CO_cfgTrapActivoCambio_(id,el){const x=(CO_UI.ctrlBoot.config.trampas||[]).find(function(a){return String(a.id)===String(id);});if(!x)return;x.activo=!!el.checked;if(!x.activo&&String(CO_UI.cfgTrapPlaceId)===String(id))CO_UI.cfgTrapPlaceId='';CO_cfgDirty_(x.activo?'Trampa activada · falta guardar':'Trampa desactivada · falta guardar');CO_cfgTrapRenderMap_();}

function CO_cfgTrapNave_(n){CO_cfgTrapSyncDom_();CO_UI.cfgTrapMoverTodos=false;CO_UI.cfgTrapPlaceId='';const mb=document.getElementById('coCfgTrapMoverTodos');if(mb){mb.textContent='↔ Mover todos';mb.className='btn btn-outline-secondary btn-sm fw-bold';}CO_UI.cfgTrapNave=n;document.querySelectorAll('[data-cfg-trap-nave]').forEach(function(b){b.classList.toggle('active',b.getAttribute('data-cfg-trap-nave')===n);});CO_cfgTrapRenderNave_();}

function CO_cfgTrapAgregar_(){CO_cfgTrapSyncDom_();const n=CO_UI.ctrlBoot.deposito==='ESCOBAR 2'?'NAVE ÚNICA':(CO_UI.cfgTrapNave||(CO_UI.ctrlBoot.config.naves||[])[0]||'NAVE 1');CO_UI.ctrlBoot.config.trampas=CO_UI.ctrlBoot.config.trampas||[];CO_UI.ctrlBoot.config.trampas.push({id:'NEW-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),nave:n,numero:'',detalle:'',x:50,y:50,ubicado:false,activo:true});CO_cfgDirty_('Trampa agregada · falta guardar');CO_cfgTrapRenderNave_();}

function CO_cfgTrapEliminar_(id){CO_cfgTrapSyncDom_();CO_UI.ctrlBoot.config.trampas=(CO_UI.ctrlBoot.config.trampas||[]).filter(function(x){return String(x.id)!==String(id);});CO_cfgDirty_('Trampa quitada · falta guardar');CO_cfgTrapRenderNave_();}

function CO_cfgTrapUbicarFaltantes_(){CO_cfgTrapSyncDom_();const n=CO_UI.cfgTrapNave,cant=CO_cfgAutoUbicarTodos_(CO_UI.ctrlBoot.config.trampas||[],n,'PLAGAS');CO_UI.cfgTrapPlaceId='';CO_cfgTrapRenderNave_();const st=document.getElementById('coCfgTrapMapState');if(st)st.textContent=cant?'✓ '+cant+' trampa'+(cant===1?'':'s')+' ubicada'+(cant===1?'':'s')+' automáticamente · falta GUARDAR CAMBIOS.':'✓ Todas las trampas activas ya están ubicadas.';}

function CO_cfgTrapMoverTodos_(){CO_UI.cfgTrapMoverTodos=CO_UI.cfgTrapMoverTodos!==true;CO_UI.cfgTrapPlaceId='';const b=document.getElementById('coCfgTrapMoverTodos'),st=document.getElementById('coCfgTrapMapState');if(b){b.textContent=CO_UI.cfgTrapMoverTodos?'✓ Terminar movimiento':'↔ Mover todos';b.className=CO_UI.cfgTrapMoverTodos?'btn btn-primary btn-sm fw-bold':'btn btn-outline-secondary btn-sm fw-bold';}if(st)st.textContent=CO_UI.cfgTrapMoverTodos?'Modo movimiento activo · arrastrá libremente todas las trampas activas.':'Movimiento finalizado · falta guardar los cambios realizados.';CO_cfgTrapRenderMap_();}

function CO_cfgTrapMapClick_(ev){if(!CO_UI.cfgTrapPlaceId)return;const map=document.getElementById('coCfgTrapMap'),r=map.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*100,y=(ev.clientY-r.top)/r.height*100,obj=(CO_UI.ctrlBoot.config.trampas||[]).find(function(a){return a.id===CO_UI.cfgTrapPlaceId;});if(obj){obj.x=Math.max(0,Math.min(100,x));obj.y=Math.max(0,Math.min(100,y));obj.ubicado=true;CO_cfgDirty_('Posición de trampa modificada · falta guardar');}CO_UI.cfgTrapPlaceId='';CO_cfgTrapRenderMap_();}

function CO_cfgTrapRenderNave_(){const n=CO_UI.cfgTrapNave,list=(CO_UI.ctrlBoot.config.trampas||[]).filter(function(x){return x.nave===n;});document.getElementById('coCfgTrapList').innerHTML=list.length?'<div class="co-trap-row small fw-bold text-muted"><span>N°</span><span>Detalle / ubicación</span><span>Acciones</span></div>'+list.map(function(x){return '<div class="co-trap-row" data-co-trap-row="'+CO_esc_(x.id)+'"><input data-t-num class="form-control form-control-sm" value="'+CO_esc_(x.numero||'')+'" placeholder="N°" oninput="CO_cfgDirty_()"><input data-t-det class="form-control form-control-sm" value="'+CO_esc_(x.detalle||'')+'" placeholder="Detalle / ubicación" oninput="CO_cfgDirty_()"><span class="d-flex gap-1 align-items-center"><label class="small"><input data-t-active type="checkbox" '+(x.activo!==false?'checked':'')+' onchange="CO_cfgTrapActivoCambio_(&quot;'+CO_esc_(x.id)+'&quot;,this)"> Activa</label> <button type="button" class="btn btn-outline-danger btn-sm" onclick="CO_cfgTrapEliminar_(&quot;'+CO_esc_(x.id)+'&quot;)">×</button></span></div>';}).join(''):'<div class="small text-muted">Sin trampas configuradas en esta nave.</div>';const st=document.getElementById('coCfgTrapMapState');if(st)st.textContent='Mapa de '+CO_extNaveVisual_(n)+' · '+CO_ctrlDepVisual_();CO_cfgTrapRenderMap_();}

function CO_cfgTrapRenderMap_(){const map=document.getElementById('coCfgTrapMap'),n=CO_UI.cfgTrapNave,mover=CO_UI.cfgTrapMoverTodos===true;map.innerHTML=(CO_UI.ctrlBoot.config.trampas||[]).filter(function(x){return x.nave===n&&x.activo!==false&&x.ubicado;}).map(function(x){const cls='co-marker co-cfg-marker co-cfg-marker-trap'+(mover?' co-cfg-selected':''),drag=mover?' onpointerdown="CO_cfgTrapDragStart_(event,&quot;'+CO_esc_(x.id)+'&quot;)"':'';return '<div class="'+cls+'" data-co-trap-marker="'+CO_esc_(x.id)+'" style="left:'+Number(x.x||50)+'%;top:'+Number(x.y||50)+'%" title="'+(mover?'Arrastrar · ':'')+'Trampa '+CO_esc_(x.numero||x.id)+'"'+drag+' onclick="event.stopPropagation()">'+CO_esc_(x.numero||'T')+'</div>';}).join('');if(mover)map.insertAdjacentHTML('beforeend','<div class="small fw-bold text-primary" style="position:absolute;right:10px;top:8px;background:#fff;padding:6px 10px;border-radius:9px;box-shadow:0 2px 8px rgba(0,0,0,.12)">↔ MODO MOVER TODOS ACTIVO</div>');}

function CO_cfgTrapDragStart_(ev,id){ev.preventDefault();ev.stopPropagation();const map=document.getElementById('coCfgTrapMap'),obj=(CO_UI.ctrlBoot.config.trampas||[]).find(function(a){return String(a.id)===String(id);});if(!map||!obj)return;const marker=ev.currentTarget;if(marker)marker.classList.add('co-dragging');function move(e){const r=map.getBoundingClientRect();obj.x=Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100));obj.y=Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100));obj.ubicado=true;if(marker){marker.style.left=obj.x+'%';marker.style.top=obj.y+'%';}}function up(){document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);if(marker)marker.classList.remove('co-dragging');CO_cfgDirty_('Posición de trampa modificada · falta guardar');CO_UI.cfgTrapPlaceId='';CO_cfgTrapRenderMap_();}document.addEventListener('pointermove',move);document.addEventListener('pointerup',up);}

function CO_cfgExtSyncDom_(){document.querySelectorAll('[data-co-ext-row]').forEach(function(row){const id=row.getAttribute('data-co-ext-row'),x=(CO_UI.ctrlBoot.config.extintores||[]).find(function(a){return String(a.id)===String(id);});if(!x)return;x.numero=row.querySelector('[data-e-num]').value.trim();x.serie=row.querySelector('[data-e-serie]').value.trim();x.vencimiento=row.querySelector('[data-e-vto]').value.trim(); x.vencimientoHidraulica=row.querySelector('[data-e-vto-hid]').value.trim();x.capacidad=row.querySelector('[data-e-cap]').value.trim();x.sector=row.querySelector('[data-e-sector]').value.trim();x.activo=row.querySelector('[data-e-active]').checked;});}

function CO_cfgExtActivoCambio_(id,el){const x=(CO_UI.ctrlBoot.config.extintores||[]).find(function(a){return String(a.id)===String(id);});if(!x)return;x.activo=!!el.checked;if(!x.activo&&String(CO_UI.cfgExtPlaceId)===String(id))CO_UI.cfgExtPlaceId='';CO_cfgDirty_(x.activo?'Matafuego activado · falta guardar':'Matafuego desactivado · falta guardar');CO_cfgExtRenderMap_();}

function CO_cfgExtNave_(n){CO_cfgExtSyncDom_();CO_UI.cfgExtMoverTodos=false;CO_UI.cfgExtPlaceId='';const mb=document.getElementById('coCfgExtMoverTodos');if(mb){mb.textContent='↔ Mover todos';mb.className='btn btn-outline-secondary btn-sm fw-bold';}CO_UI.cfgExtNave=n;document.querySelectorAll('[data-cfg-ext-nave]').forEach(function(b){b.classList.toggle('active',b.getAttribute('data-cfg-ext-nave')===n);});CO_cfgExtRenderNave_();}

function CO_cfgExtAgregar_(){
  CO_cfgExtSyncDom_();

  const n =
    CO_UI.cfgExtNave ||
    (CO_UI.ctrlBoot.config.naves || [])[0] ||
    'NAVE 1';

  CO_UI.ctrlBoot.config.extintores =
    CO_UI.ctrlBoot.config.extintores || [];

  CO_UI.ctrlBoot.config.extintores.push({
    id:'EXT-'+Date.now()+'-'+Math.random().toString(36).slice(2,6),
    nave:n,
    numero:'',
    serie:'',
    vencimiento:'',
    vencimientoHidraulica:'',
    capacidad:'5 Kg',
    sector:'',
    x:50,
    y:50,
    ubicado:false,
    activo:true
  });

  CO_cfgDirty_(
    'Matafuego agregado en '+n+' · falta guardar'
  );

  CO_cfgExtRenderNave_();
}

function CO_cfgExtMoverTodos_(){CO_UI.cfgExtMoverTodos=CO_UI.cfgExtMoverTodos!==true;CO_UI.cfgExtPlaceId='';const b=document.getElementById('coCfgExtMoverTodos'),st=document.getElementById('coCfgExtMapState');if(b){b.textContent=CO_UI.cfgExtMoverTodos?'✓ Terminar movimiento':'↔ Mover todos';b.className=CO_UI.cfgExtMoverTodos?'btn btn-primary btn-sm fw-bold':'btn btn-outline-secondary btn-sm fw-bold';}if(st)st.textContent=CO_UI.cfgExtMoverTodos?'Modo movimiento activo · arrastrá libremente todos los matafuegos activos.':'Movimiento finalizado · falta guardar los cambios realizados.';CO_cfgExtRenderMap_();}

function CO_cfgExtUbicarFaltantes_(){CO_cfgExtSyncDom_();const n=CO_UI.cfgExtNave,cant=CO_cfgAutoUbicarTodos_(CO_UI.ctrlBoot.config.extintores||[],n,'EXTINTORES');CO_UI.cfgExtPlaceId='';CO_cfgExtRenderNave_();const st=document.getElementById('coCfgExtMapState');if(st)st.textContent=cant?'✓ '+cant+' matafuego'+(cant===1?'':'s')+' ubicado'+(cant===1?'':'s')+' automáticamente · falta GUARDAR CAMBIOS.':'✓ Todos los matafuegos activos ya están ubicados.';}

function CO_cfgExtMapClick_(ev){if(!CO_UI.cfgExtPlaceId)return;const map=document.getElementById('coCfgExtMap'),r=map.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*100,y=(ev.clientY-r.top)/r.height*100,obj=(CO_UI.ctrlBoot.config.extintores||[]).find(function(a){return a.id===CO_UI.cfgExtPlaceId;});if(obj){obj.x=Math.max(0,Math.min(100,x));obj.y=Math.max(0,Math.min(100,y));obj.ubicado=true;CO_cfgDirty_('Posición de matafuego modificada · falta guardar');const st=document.getElementById('coCfgExtMapState');if(st)st.textContent='Posiciones modificadas en '+CO_UI.cfgExtNave+' · falta guardar.';}CO_UI.cfgExtPlaceId='';CO_cfgExtRenderMap_();}

function CO_cfgExtRenderNave_(){
  const n = CO_UI.cfgExtNave;

  const list =
    (CO_UI.ctrlBoot.config.extintores || [])
      .filter(function(x){
        return x.nave === n;
      });

  document.getElementById('coCfgExtList').innerHTML =
    list.length
      ?
      '<div class="co-config-row small fw-bold">'+
        '<span>N°</span>'+
        '<span>Serie</span>'+
        '<span>Vto. carga</span>'+
        '<span>Vto. hidráulica</span>'+
        '<span>Capacidad</span>'+
        '<span>Sector</span>'+
        '<span>Activo</span>'+
      '</div>'+

      list.map(function(x){
        return (
          '<div class="co-config-row" data-co-ext-row="'+CO_esc_(x.id)+'">'+

            '<input data-e-num '+
              'class="form-control form-control-sm" '+
              'value="'+CO_esc_(x.numero||'')+'" '+
              'placeholder="N°" '+
              'oninput="CO_cfgDirty_()">'+

            '<input data-e-serie '+
              'class="form-control form-control-sm" '+
              'value="'+CO_esc_(x.serie||'')+'" '+
              'placeholder="Serie" '+
              'oninput="CO_cfgDirty_()">'+

            '<input data-e-vto '+
              'class="form-control form-control-sm" '+
              'value="'+CO_esc_(x.vencimiento||'')+'" '+
              'placeholder="MM/AA" '+
              'oninput="CO_cfgDirty_()">'+

            '<input data-e-vto-hid '+
              'class="form-control form-control-sm" '+
              'value="'+CO_esc_(x.vencimientoHidraulica||'')+'" '+
              'placeholder="MM/AA" '+
              'oninput="CO_cfgDirty_()">'+

            '<input data-e-cap '+
              'class="form-control form-control-sm" '+
              'value="'+CO_esc_(x.capacidad||'')+'" '+
              'placeholder="Capacidad" '+
              'oninput="CO_cfgDirty_()">'+

            '<input data-e-sector '+
              'class="form-control form-control-sm" '+
              'value="'+CO_esc_(x.sector||'')+'" '+
              'placeholder="Sector" '+
              'oninput="CO_cfgDirty_()">'+

            '<span class="d-flex gap-1 align-items-center">'+
              '<input data-e-active type="checkbox" '+
                (x.activo!==false?'checked':'')+
                ' onchange="CO_cfgExtActivoCambio_(&quot;'+
                CO_esc_(x.id)+
                '&quot;,this)">'+
            '</span>'+

          '</div>'
        );
      }).join('')

      :
      '<div class="small text-muted">'+
        'Sin matafuegos configurados en esta nave.'+
      '</div>';

  const st =
    document.getElementById('coCfgExtMapState');

  if(st){
    st.textContent =
      'Mapa de '+n+' · '+CO_ctrlDepVisual_();
  }

  CO_cfgExtRenderMap_();
}

function CO_cfgExtRenderMap_(){const map=document.getElementById('coCfgExtMap'),n=CO_UI.cfgExtNave,mover=CO_UI.cfgExtMoverTodos===true;map.innerHTML=(CO_UI.ctrlBoot.config.extintores||[]).filter(function(x){return x.nave===n&&x.activo!==false&&x.ubicado;}).map(function(x){const cls='co-marker co-cfg-marker co-cfg-marker-ext'+(mover?' co-cfg-selected':''),drag=mover?' onpointerdown="CO_cfgExtDragStart_(event,&quot;'+CO_esc_(x.id)+'&quot;)"':'';return '<div class="'+cls+'" data-co-ext-marker="'+CO_esc_(x.id)+'" style="left:'+Number(x.x||50)+'%;top:'+Number(x.y||50)+'%" title="'+(mover?'Arrastrar · ':'')+'Matafuego '+CO_esc_(x.numero||x.id)+'"'+drag+' onclick="event.stopPropagation()">'+CO_esc_(x.numero||'E')+'</div>';}).join('');if(mover)map.insertAdjacentHTML('beforeend','<div class="small fw-bold text-primary" style="position:absolute;right:10px;top:8px;background:#fff;padding:6px 10px;border-radius:9px;box-shadow:0 2px 8px rgba(0,0,0,.12)">↔ MODO MOVER TODOS ACTIVO</div>');}

function CO_cfgExtDragStart_(ev,id){if(!CO_UI.ctrlBoot)return;ev.preventDefault();ev.stopPropagation();const map=document.getElementById('coCfgExtMap'),obj=(CO_UI.ctrlBoot.config.extintores||[]).find(function(a){return String(a.id)===String(id);});if(!map||!obj)return;const marker=ev.currentTarget;if(marker)marker.classList.add('co-dragging');function move(e){const r=map.getBoundingClientRect();obj.x=Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100));obj.y=Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100));obj.ubicado=true;if(marker){marker.style.left=obj.x+'%';marker.style.top=obj.y+'%';}}function up(){document.removeEventListener('pointermove',move);document.removeEventListener('pointerup',up);if(marker)marker.classList.remove('co-dragging');CO_cfgDirty_('Posición de matafuego modificada · falta guardar');const st=document.getElementById('coCfgExtMapState');if(st)st.textContent='Posición modificada en '+CO_UI.cfgExtNave+' · falta guardar.';CO_UI.cfgExtPlaceId='';CO_cfgExtRenderMap_();}document.addEventListener('pointermove',move);document.addEventListener('pointerup',up);}

