
// Los pasos se marcan primero en la tablet y se mandan por detrás: si no hay internet quedan guardados y salen solos.
var AE_FB_={apiKey:"AIzaSyBfpIW1P03m004qhfGLaA4xewLKI5rfBNI",projectId:"app-stock-t24",messagingSenderId:"981505041106",appId:"1:981505041106:web:24de0bc9ff8eaa8392c30b"},AE_VAPID_="BBHnZxFfxG8kfBhfei12TCjF96zPxuDt9_kcKy7gHeVs1LIUC5MFKPVST3pd-HpyPQ_Hk3knnn8wnbNGpi2ZqO0";
var AE_={puede:null,enCurso:{},ult:{},enviando:false,abiertos:{},admin:null,F:{}};
function aeEsc_(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function aeDepAct_(){return String(typeof obtenerDepositoActivo==="function"?obtenerDepositoActivo():(usuarioActivo||{}).deposito||"CAMPANA").trim().toUpperCase()==="ESCOBAR 2"?"ESCOBAR 2":"CAMPANA";}
function aeUsu_(){return usuarioActivo?String(usuarioActivo.clave||usuarioActivo.nombre||"").trim().toUpperCase():"";}
function aeAdm_(){return typeof usuarioEsAdmin_==="function"&&usuarioEsAdmin_();}
/** Usuario que sólo tiene este menú: entra directo acá y no baja el resto de la app. */
function aeSoloPreparar_(){return!!(usuarioActivo&&!aeAdm_()&&Array.isArray(usuarioActivo.menus)&&usuarioActivo.menus.length===1&&usuarioActivo.menus[0]==="VIAJES_PREPARAR");}
function aeClave_(tipo,dt){return(/^ING/i.test(tipo)?"I":"E")+"|"+String(dt||"").trim().replace(/^0+(?=.)/,"").toUpperCase();}
function aePasos_(t){return/^ING/i.test(t)?["Camión descargado","Mercadería guardada"]:["Carga preparada","Camión cargado"];}
function aeHora_(t){var d=new Date(Number(t)||0),h=new Date();return(d.toDateString()===h.toDateString()?"":d.toLocaleDateString("es-AR",{day:"2-digit",month:"2-digit"})+" ")+d.toLocaleTimeString("es-AR",{hour:"2-digit",minute:"2-digit",hour12:false});}
function aeLS_(k,v){try{if(v===undefined)return JSON.parse(localStorage.getItem(k)||"null");localStorage.setItem(k,JSON.stringify(v));}catch(e){}return null;}
function aeAviso_(t,ms){var v=document.querySelector(".ae-avi");if(v)v.remove();v=document.createElement("div");v.className="ae-avi";v.setAttribute("role","status");v.textContent=t;document.body.appendChild(v);setTimeout(function(){v.remove();},ms||4500);}
function aePedir_(fn,req,bien,mal){req.ctx=t24ContextoSesionDispositivo_();if(!req.ctx||!req.ctx.sessionToken){if(mal)mal("Sin sesión");return;}google.script.run.withSuccessHandler(function(r){if(r&&r.status==="OK")bien(r);else if(mal)mal((r&&r.message)||"El servidor no pudo responder",true);}).withFailureHandler(function(e){if(mal)mal(String(e&&e.message||e));})[fn](req);}
function aeVisible_(s){var e=document.getElementById("sec-"+s);return!!e&&e.classList.contains("activa")&&!document.hidden;}
// ---------- Datos: la foto queda en el equipo; se pregunta con la revisión y casi siempre contesta "igual" ----------
function aeModo_(){return aeVisible_("preparar")?(aeAdm_()?"T":"M"):"A";}
function aeCacheK_(m){return"T24_AE|"+aeUsu_()+"|"+aeDepAct_()+"|"+m;}
function aeFoto_(m){var k=aeCacheK_(m);return AE_.F[k]||(AE_.F[k]=aeLS_(k)||{r:null,v:[]});}
function aeConsultar_(forzar){
  if(!usuarioActivo)return;var m=aeModo_(),k=aeCacheK_(m),ahora=Date.now(),cada=m==="A"?30000:AE_.push?45000:20000;
  if(m==="A"&&AE_.puede===false&&!aeAdm_())cada=600000;
  if(AE_.enCurso[k]||!forzar&&ahora-(AE_.ult[k]||0)<cada)return;AE_.enCurso[k]=1;AE_.ult[k]=ahora;var f=aeFoto_(m);
  aePedir_("aeViajesApp",{deposito:aeDepAct_(),mios:m!=="A",todos:m==="T",revision:f.r},function(r){
    delete AE_.enCurso[k];if(k!==aeCacheK_(aeModo_()))return;AE_.puede=r.puede===true;aeLS_("T24_AE_PUEDE|"+aeUsu_(),AE_.puede);AE_.mal="";aeBotones_();
    if(!r.igual){var antes={};f.v.forEach(function(x){antes[x.k]=x;});if(m!=="A"&&f.r!==null)r.viajes.forEach(function(x){var a=antes[x.k];if(x.e===0&&(!a||(x.camb||0)>(a.camb||0)))aeSuena_(x,a);});f.r=r.revision;f.v=r.viajes;aeLS_(k,f);}
    aePintar_();
  },function(e){delete AE_.enCurso[k];AE_.mal=e;if(m!=="A")aePintarNota_();});
}
function aeSuena_(x,a){
  aeAviso_((a?"Cambió la carga: DT ":"Viaje nuevo: DT ")+x.dt+" · "+x.pat,9000);try{navigator.vibrate&&navigator.vibrate([300,120,300]);}catch(e){}
  try{var C=AE_.ac||(AE_.ac=new(window.AudioContext||window.webkitAudioContext)());C.resume();[0,.28,.56].forEach(function(t,i){var o=C.createOscillator(),g=C.createGain();o.frequency.value=[784,988,1175][i];g.gain.setValueAtTime(.35,C.currentTime+t);g.gain.exponentialRampToValueAtTime(.001,C.currentTime+t+.25);o.connect(g);g.connect(C.destination);o.start(C.currentTime+t);o.stop(C.currentTime+t+.26);});}catch(e){}
}
document.addEventListener("pointerdown",function(){try{if(!AE_.ac&&aeVisible_("preparar"))AE_.ac=new(window.AudioContext||window.webkitAudioContext)();}catch(e){}},{passive:true});
// ---------- Cola de marcas ----------
function aeCola_(v){return v?aeLS_("T24_AE_COLA",v):aeLS_("T24_AE_COLA")||[];}
/** Viajes de la foto con lo que todavía no se mandó puesto encima. */
function aeVer_(m){var C=aeCola_(),u=aeUsu_();return aeFoto_(m).v.map(function(x){C.forEach(function(q){if(q.u!==u||q.k!==x.k||q.d!==aeDepAct_())return;x=Object.assign({},x);if(q.volver){x.e=q.paso===2&&x.p1?1:0;delete x["p"+q.paso];}else if(x.e>=0&&x.e<q.paso){x.e=q.paso;x["p"+q.paso]={u:"Vos",us:u,t:q.t,pend:1};}});return x;});}
function aeMandar_(){
  if(AE_.enviando||!usuarioActivo)return;var u=aeUsu_(),q=aeCola_().filter(function(x){return x.u===u;})[0];if(!q)return;AE_.enviando=true;
  var saca=function(){aeCola_(aeCola_().filter(function(x){return x.id!==q.id;}));AE_.enviando=false;};
  aePedir_("aeEstadoApp",{deposito:q.d,k:q.k,paso:q.paso,volver:q.volver===true},function(r){AE_.mal="";
    ["M","T","A"].forEach(function(m){var k="T24_AE|"+u+"|"+q.d+"|"+m,f=AE_.F[k]||aeLS_(k);if(!f)return;f.v=f.v.map(function(x){return x.k===q.k?Object.assign({},x,r.viaje,{l:x.l,h:x.h},r.viaje.p1?{}:{p1:undefined},r.viaje.p2?{}:{p2:undefined}):x;});aeLS_(k,f);});saca();
    if(r.anulado)aeAviso_("Ese pedido se anuló. No hay que prepararlo.",7000);else if(r.ya&&r.ya.us!==u)aeAviso_("Ya lo había marcado "+r.ya.u+" a las "+aeHora_(r.ya.t)+".",7000);
    aePintar_();aeMandar_();
  },function(e,rechazo){if(rechazo){saca();aeAviso_(e,8000);aeConsultar_(true);aeMandar_();}else{AE_.enviando=false;AE_.mal=e;aePintarNota_();}});
}
async function aeMarcar_(k,paso,volver){
  var x=aeVer_(aeModo_()).filter(function(y){return y.k===k;})[0];if(!x)return;var p=aePasos_(x.tipo)[paso-1];
  if(!(await t24Confirmar(volver?"¿Desmarcar «"+p+"» de la DT "+x.dt+"?":p+"\n\nDT "+x.dt+" · "+x.pat+"\n\n¿Confirmás?")))return;
  var C=aeCola_();C.push({id:Date.now()+"_"+Math.random().toString(36).slice(2,7),u:aeUsu_(),d:aeDepAct_(),k:k,paso:paso,volver:volver===true,t:Date.now()});aeCola_(C);aePintar_();aeMandar_();
}
// ---------- Pantalla del autoelevadorista ----------
function aeTilde_(k,i,on){var c="T24_AE_OK|"+k,o=aeLS_(c)||{};if(on)o[i]=1;else delete o[i];aeLS_(c,o);}
function aeFilas_(x){
  var ok=aeLS_("T24_AE_OK|"+x.k+"|"+(x.camb||x.ts))||{},G=[],por={};(x.l||[]).forEach(function(l,i){var g=por[l.c];if(!g){g=por[l.c]={c:l.c,d:l.d,L:[]};G.push(g);}g.L.push([l,i]);});
  return G.map(function(g){return'<h6>'+aeEsc_(g.c)+' · '+aeEsc_(g.d)+'</h6>'+g.L.map(function(z){var l=z[0],i=z[1],nv=/^\d/.test(l.n)?"Nave "+l.n:l.n;return'<label class="ae-p '+(ok[i]?"ok":"")+'"><input type="checkbox" '+(ok[i]?"checked":"")+' data-k="'+aeEsc_(x.k+"|"+(x.camb||x.ts))+'" data-i="'+i+'"><span><strong>'+aeEsc_((nv||"Sin nave")+" · "+(l.pa||"-")+" · "+(l.po||"-"))+'</strong><br><span class="small">Vence '+aeEsc_(l.v||"sin fecha")+(l.l?' · <b>Lote '+aeEsc_(l.l)+'</b>':'')+'</span></span><strong class="text-end">'+(l.p?l.p+" pallet"+(l.p===1?"":"s"):"")+(l.p&&l.b?"<br>":"")+(l.b?l.b+" bultos":"")+'</strong></label>';}).join("");}).join("");
}
function aeTarjeta_(x){
  var P=aePasos_(x.tipo),fin=x.e===2||x.e<0,ab=AE_.abiertos[x.k]===true,pl=0,bu=0;(x.l||[]).forEach(function(l){pl+=l.p;bu+=l.b;});
  var otros=x.a.filter(function(a){return a.u!==aeUsu_();}).map(function(a){return a.n;}),q=function(p,t){return p?'<span class="me-3">'+t+': <b>'+aeEsc_(p.u)+'</b> '+aeHora_(p.t)+(p.pend?' · se está enviando':'')+'</span>':'';},J=aeEsc_(JSON.stringify(x.k));
  var puedeV=x.e>0&&x["p"+x.e]&&(aeAdm_()||x["p"+x.e].us===aeUsu_());
  // 23/12/2026: cada viaje es una línea (DT, patente, pallets, a quién le toca y estado). Se toca para abrir el detalle y los botones.
  return'<div class="ae-t ae-'+x.e+(fin?" ae-fin":"")+'"><div class="ae-c" role="button" aria-expanded="'+ab+'" onclick=\'AE_.abiertos['+J+']='+(!ab)+';aePintar_()\'><b class="ae-dt">DT '+aeEsc_(x.dt)+'</b><span class="ae-pat">'+aeEsc_(x.pat||"Sin patente")+'</span><span><b>'+Math.round(pl*10)/10+'</b>'+(pl===1?' pallet':' pallets')+(bu?" + "+bu+" bultos":"")+'</span><span>'+aeEsc_(x.a.map(function(a){return a.n;}).join(", "))+'</span><span class="ae-e">'+(x.e<0?"Anulado":x.e===0?"Para "+(x.tipo==="INGRESO"?"descargar":"preparar"):P[x.e-1])+'</span><span aria-hidden="true">'+(ab?"▲":"▼")+'</span>'+(ab?'<span class="ae-sub">'+(x.tipo==="INGRESO"?"Ingreso":"Egreso")+(x.o?" · "+aeEsc_(x.o):"")+' · lo mandó '+aeEsc_(x.por)+' '+aeHora_(x.camb||x.ts)+(otros.length?' · también '+aeEsc_(otros.join(", ")):"")+'</span>'+(x.p1||x.p2?'<span class="ae-sub">'+q(x.p1,P[0])+q(x.p2,P[1])+'</span>':''):'')+(x.camb&&x.e===0?'<span class="ae-sub"><b>Cambió la carga</b></span>':'')+'</div>'+
    (ab&&x.l?'<div class="ae-l">'+aeFilas_(x)+'</div>':'')+
    (!ab||fin&&!puedeV?'':'<div class="ae-b">'+(x.e===0?'<button type="button" class="btn btn-success" onclick=\'aeMarcar_('+J+',1)\'>'+P[0]+'</button>':'')+(x.e<2&&x.e>=0?'<button type="button" class="btn btn-'+(x.e===1?"success":"outline-success")+'" onclick=\'aeMarcar_('+J+',2)\'>'+P[1]+'</button>':'')+(puedeV?'<button type="button" class="btn btn-light border" style="flex:0 1 auto;font-size:.95rem" onclick=\'aeMarcar_('+J+','+x.e+',true)\'>Me equivoqué</button>':'')+'</div>')+'</div>';
}
function aePintarNota_(){var n=document.getElementById("aeNota");if(!n)return;var c=aeCola_().filter(function(x){return x.u===aeUsu_();}).length;n.innerHTML=(c?'<span class="badge bg-warning text-dark">'+c+(c===1?" marca guardada en la tablet, se manda sola":" marcas guardadas en la tablet, se mandan solas")+'</span> ':'')+(AE_.mal?'<span class="text-danger">Sin conexión con el servidor. Se vuelve a intentar solo.</span>':'');}
function aePintar_(){
  if(document.getElementById("sec-preparar")&&document.getElementById("sec-preparar").classList.contains("activa")){
    var V=aeVer_(aeAdm_()?"T":"M"),L=V.filter(function(x){return x.e===0||x.e===1;}).sort(function(a,b){return a.ts-b.ts;}),F=V.filter(function(x){return x.e===2||x.e<0;}).sort(function(a,b){return b.act-a.act;});
    aeAdminPintar_();var h=(L.length?L.map(aeTarjeta_).join(""):'<div class="border rounded p-4 text-center mb-3">No tenés viajes para preparar. Cuando te asignen uno aparece acá.</div>')+(F.length?'<h5 class="fw-bold mt-4 mb-2">Terminados</h5>'+F.map(aeTarjeta_).join(""):"");
    var c=document.getElementById("aeLista");if(c.dataset.h!==h){c.innerHTML=h;c.dataset.h=h;c.onchange=function(e){var i=e.target;if(i.dataset&&i.dataset.i!==undefined){aeTilde_(i.dataset.k,i.dataset.i,i.checked);i.closest(".ae-p").classList.toggle("ok",i.checked);c.dataset.h="";}};}aePintarNota_();
  }
  aeChips_();
}
// ---------- Estados en la pantalla de Viajes ----------
function aeChipHtml_(tipo,dt){var k=aeClave_(tipo,dt),x=aeVer_("A").filter(function(y){return y.k===k;})[0];if(!x||x.e<0)return"";var P=aePasos_(x.tipo),p=x["p"+x.e];return'<span class="ae-chip e'+x.e+'" title="'+aeEsc_(x.a.map(function(a){return a.n;}).join(", "))+'">'+(x.e===0?"Enviado a "+aeEsc_(x.a.map(function(a){return a.n.split(" ")[0];}).join(", ")):P[x.e-1]+(p?" · "+aeEsc_(p.u)+" "+aeHora_(p.t):""))+'</span>';}
function aeChips_(){if(!usuarioActivo)return;document.querySelectorAll("[data-ae-chip]").forEach(function(e){var z=e.dataset.aeChip.split("|"),h=aeChipHtml_(z[0],z.slice(1).join("|"));if(e.innerHTML!==h)e.innerHTML=h;});}
function aePuede_(){if(aeAdm_())return true;if(AE_.puede===null)AE_.puede=aeLS_("T24_AE_PUEDE|"+aeUsu_())===true;return AE_.puede===true;}
function aeBotones_(){document.querySelectorAll("[data-ae-boton]").forEach(function(e){e.classList.toggle("d-none",!aePuede_());});}
// ---------- Enviar a preparar ----------
function aeLineasDe_(L){return(L||[]).map(function(r){r=r||{};var bpp=Number(r.bpp)||0,p=Number(r.pallets)||0,b=Number(r.bultos)||0;if(!p&&!b&&Number(r.totalBultos)){var t=Number(r.totalBultos);p=bpp?Math.floor(t/bpp):0;b=bpp?t%bpp:t;}return{c:r.codigo,d:r.descripcion,n:r.nave,pa:r.pasillo,po:r.posicion,v:r.vencimiento,l:r.lote,p:p,b:b};}).filter(function(x){return x.c&&(x.p||x.b);});}
function aeViajeDe_(v){var c=String(v.estadoControl||"").toUpperCase()==="CONTROLADO",R=v.rows||[],P=v.plan||[],L=/^ING/i.test(v.tipo)||c||!P.length?(R.length?R:P):P;return{viajeId:v.viajeId,tipo:v.tipo,dt:v.dt,patente:v.patente,ol:v.ol,destino:v.origenDestino,lineas:aeLineasDe_(L)};}
/** Se elige primero y se manda cuando el viaje quedó guardado. listo(ids) o listo(null) si se cancela. */
function aeElegir_(titulo,dt,tipo,listo){
  var dep=aeDepAct_(),x=aeFoto_("A").v.filter(function(y){return y.k===aeClave_(tipo,dt);})[0],ya={};if(x&&x.e>=0)x.a.forEach(function(a){ya[a.id]=1;});
  var v=document.createElement("div");v.className="ae-v";v.innerHTML='<div role="dialog" aria-modal="true" aria-label="Enviar a preparar"><h5 class="fw-bold mb-1">Enviar a preparar</h5><div class="mb-3">'+aeEsc_(titulo)+'</div><div data-l>Buscando autoelevadoristas…</div><div class="d-flex gap-2 mt-3"><button type="button" class="btn btn-light border flex-fill py-2" data-n>Cancelar</button><button type="button" class="btn btn-success fw-bold flex-fill py-2" data-s disabled>Enviar</button></div></div>';document.body.appendChild(v);
  var fin=function(r){v.remove();listo(r);},l=v.querySelector("[data-l]"),s=v.querySelector("[data-s]"),ck="T24_AE_LISTA|"+dep,pinta=function(L){var m={};l.querySelectorAll("input:checked").forEach(function(i){m[i.value]=1;});if(!l.querySelector("input"))m=ya;
    l.innerHTML=L.length?L.map(function(a){return'<label class="ae-o"><input type="checkbox" value="'+aeEsc_(a.id)+'" '+(m[a.id]?"checked":"")+'><span><b>'+aeEsc_(a.nombre)+'</b><small>'+(!a.usuario?"Sin usuario: no le va a llegar":a.conectado?"Conectado":"Tiene la app cerrada")+'</small></span><i class="ae-luz '+(a.conectado?"si":"")+'"></i></label>';}).join(""):'<div class="alert alert-warning mb-0">No hay autoelevadoristas activos en '+aeEsc_(dep)+'. Se cargan en Control &gt; Configuración.</div>';s.disabled=!l.querySelector("input:checked");};
  l.onchange=function(){s.disabled=!l.querySelector("input:checked");};v.querySelector("[data-n]").onclick=function(){fin(null);};s.onclick=function(){fin([].map.call(l.querySelectorAll("input:checked"),function(i){return i.value;}));};
  var g=aeLS_(ck);if(g)pinta(g);aePedir_("aeListaApp",{deposito:dep},function(r){if(!v.isConnected)return;aeLS_(ck,r.lista);pinta(r.lista);},function(e){if(v.isConnected&&!g)l.innerHTML='<div class="alert alert-danger mb-0">'+aeEsc_(e)+'</div>';});
}
function aeEnviar_(viaje,ids){
  var id="AE_"+Date.now().toString(36)+"_"+Math.random().toString(36).slice(2,8),n=0,va=function(){aePedir_("aeAsignarApp",{deposito:viaje.dep||aeDepAct_(),viaje:viaje,a:ids,idEnvio:id},function(r){aeAviso_("DT "+viaje.dt+" enviada a preparar."+(r.sinUsuario&&r.sinUsuario.length?" Sin usuario: "+r.sinUsuario.join(", ")+".":""),r.sinUsuario&&r.sinUsuario.length?9000:4500);var f=aeFoto_("A"),x=Object.assign({},r.viaje);delete x.l;delete x.h;f.v=f.v.filter(function(y){return y.k!==x.k;}).concat([x]);aeLS_(aeCacheK_("A"),f);aePintar_();},function(e,no){if(!no&&n++<4)return setTimeout(va,4000*n);aeAviso_("No se pudo enviar a preparar la DT "+viaje.dt+": "+e+". El viaje sí quedó guardado; mandalo desde Viajes.",12000);});};va();
}
/** Botón de la lista de viajes. */
function aeDesdeViaje_(ev,viajeId){if(ev){ev.preventDefault();ev.stopPropagation();}var dep=logViajeDepositoActual_(),v=t24IELocalDetalle_(dep,viajeId);if(!v)return aeAviso_("Este viaje no tiene detalle en el equipo.");var x=aeViajeDe_(v);if(!x.lineas.length)return aeAviso_("El viaje no tiene mercadería para preparar.");if(!x.dt||!x.patente)return aeAviso_("Faltan DT o patente.");x.dep=aeDepAct_();aeElegir_("DT "+x.dt+" · "+x.patente,x.dt,x.tipo,function(a){if(a)aeEnviar_(x,a);});}
/** Botón de Despachos: elige, guarda el despacho como siempre y recién ahí lo manda. */
function aeDesdeDespacho_(){diSincronizarVistaDespacho_();var c=diCabeceraPlan_();if(!diObtenerCambios_().length)return movT24AvisoIE_("No hay posiciones modificadas.");if(!c.dt||!c.patente)return diEstado_("Completá DT y patente.","warning");aeElegir_("DT "+c.dt+" · "+c.patente,c.dt,"EGRESO",function(a){if(a)diGuardarTodo({tipo:"PREPARAR",a:a});});}
/** Después de guardar una precarga de ingreso. */
function aeOfrecerIngreso_(viaje){if(!aePuede_())return;var x=aeViajeDe_(viaje);x.dep=aeDepAct_();if(!x.lineas.length)return;aeElegir_("Ingreso DT "+x.dt+" · "+x.patente+" (ya quedó guardado)",x.dt,"INGRESO",function(a){if(a)aeEnviar_(x,a);});}
/** Si se cambia o se anula un viaje que ya se mandó a preparar, la tablet se entera sola. */
function aeTrasGuardar_(dep,accion,v,id,dt){
  if(!aePuede_()||["EDICION","EGRESO","INGRESO","CORRECCION_DATOS","ANULAR"].indexOf(accion)<0)return;
  var F=aeFoto_("A").v,x=F.filter(function(y){return y.id&&y.id===String(id)||v&&y.k===aeClave_(v.tipo,v.dt);})[0];if(!x||x.e<0||x.e>=2)return;
  if(accion==="ANULAR")return aePedir_("aeQuitarApp",{deposito:dep,k:x.k},function(){aeConsultar_(true);});
  var n=aeViajeDe_(v);if(aeClave_(n.tipo,n.dt)!==x.k)return aePedir_("aeQuitarApp",{deposito:dep,k:x.k},function(){n.dep=dep;aeEnviar_(n,x.a.map(function(a){return a.id;}));});
  aePedir_("aeAsignarApp",{deposito:dep,viaje:n,a:[],soloCambio:true},function(){aeConsultar_(true);});
}
// ---------- ADMIN: usuarios y habilitación ----------
/** Al entrar al menú se vuelve a pedir la lista (usuarios creados, corregidos o desactivados), sin borrar lo que se ve. */
function aeAdminRefrescar_(){var A=AE_.admin,d=aeDepAct_();if(!A||!aeAdm_()||A.d!==d)return;aePedir_("aeListaApp",{deposito:d},function(r){if(aeDepAct_()!==d||!AE_.admin)return;AE_.admin={d:d,r:r};aeAdminPintar_();},function(){});}
function aeAdminPintar_(){
  var c=document.getElementById("aeAdmin");if(!c)return;if(!aeAdm_()){c.innerHTML="";return;}
  var A=AE_.admin;if(!A||A.d!==aeDepAct_()){if(AE_.adP!==aeDepAct_()){AE_.adP=aeDepAct_();c.innerHTML="";aePedir_("aeListaApp",{deposito:aeDepAct_()},function(r){AE_.admin={d:aeDepAct_(),r:r};AE_.adP="";aeAdminPintar_();},function(){AE_.adP="";});}return;}
  var r=A.r,ab=c.querySelector("details")&&c.querySelector("details").open;
  c.innerHTML='<details class="border rounded p-3 mb-3 bg-white text-dark" '+(ab?"open":"")+'><summary class="fw-bold">Autoelevadoristas de '+aeEsc_(A.d)+' · '+(r.habilitado?"habilitado para todos":"por ahora sólo lo ves vos")+'</summary><div class="mt-3">'+r.lista.filter(function(x){return x.id!=="ADMIN";}).map(function(x){return'<div class="d-flex align-items-center gap-2 border-bottom py-2"><i class="ae-luz m-0 '+(x.conectado?"si":"")+'"></i><b>'+aeEsc_(x.nombre)+'</b><span class="ms-auto small">'+(x.usuario?"Usuario "+aeEsc_(x.login||x.usuario)+(x.conectado?" · conectado":""):'<button type="button" class="btn btn-sm btn-outline-success" onclick=\'aeCrear_('+aeEsc_(JSON.stringify(x.id))+')\'>Crear usuario</button>')+'</span></div>';}).join("")+(r.lista.length<2?'<div class="small">No hay autoelevadoristas activos. Se cargan en Control &gt; Configuración.</div>':'')+'<div class="small my-2">Cada usuario nuevo entra con la clave 1234 y la cambia. Para sumarle menús: Configuraciones &gt; Usuarios.</div><button type="button" class="btn btn-sm btn-'+(r.habilitado?"outline-danger":"success")+' fw-bold" onclick="aeHabilitar_('+(!r.habilitado)+')">'+(r.habilitado?"Volver a dejarlo sólo para mí":"Habilitar para todos")+'</button></div></details>';
}
async function aeHabilitar_(si){if(!(await t24Confirmar(si?"Los verificadores y supervisores van a ver «Enviar a preparar» y los avisos les van a llegar a todos los que los activaron.\n\n¿Habilitar para todos?":"Sólo vos vas a ver «Enviar a preparar» y recibir los avisos.\n\n¿Continuar?")))return;aePedir_("aeHabilitarApp",{si:si},function(){AE_.admin=null;aeAdminPintar_();},function(e){aeAviso_(e);});}
async function aeCrear_(id){var x=AE_.admin.r.lista.filter(function(y){return y.id===id;})[0];if(!(await t24Confirmar("Crear el usuario de "+x.nombre+" para "+AE_.admin.d+".\n\nEntra con la clave 1234 y la cambia al ingresar.\n\n¿Crear?")))return;aePedir_("aeCrearUsuarioApp",{deposito:AE_.admin.d,id:id},function(r){aeAviso_(r.message||"Usuario creado.",8000);AE_.admin=null;aeAdminPintar_();},function(e){aeAviso_(e,8000);});}
// ---------- Avisos con la app cerrada ----------
function aeRegistrar_(token,plat,ok){aePedir_("aeEquipoApp",{token:token,plataforma:plat},function(){AE_.push=true;aeLS_("T24_AE_AVISOS",{u:aeUsu_(),t:Date.now(),k:token,p:plat});aeBtnAvisos_();if(ok)ok();},function(e){if(ok)aeAviso_("No se pudieron activar los avisos: "+e,8000);});}
async function aeTokenWeb_(){
  if(!("serviceWorker"in navigator)||!("Notification"in window)||!("PushManager"in window)||!/github\.io$/.test(location.hostname))throw new Error("Este navegador no permite avisos. Abrí la app desde el link de GitHub en Chrome.");
  if(await Notification.requestPermission()!=="granted")throw new Error("Falta dar permiso de notificaciones a esta página en el navegador.");
  var B="https://www.gstatic.com/firebasejs/10.12.2/",a=await import(B+"firebase-app.js"),m=await import(B+"firebase-messaging.js"),reg=await navigator.serviceWorker.ready;
  return m.getToken(m.getMessaging(a.getApps().length?a.getApp():a.initializeApp(AE_FB_)),{vapidKey:AE_VAPID_,serviceWorkerRegistration:reg});
}
async function aeActivarAvisos_(){
  try{var A=window.T24Android;if(A){if(typeof A.avisosToken!=="function")throw new Error("Hay que actualizar la app de Stock (la APK) para recibir avisos.");if(!A.notificacionesPermitidas())throw new Error("Falta permitir las notificaciones de Stock T24 en los ajustes de Android.");var t=A.avisosToken();if(!t)throw new Error("Todavía se está preparando. Probá de nuevo en unos segundos.");return aeRegistrar_(t,"APK",function(){aeAviso_("Avisos activados en este equipo.");});}
    aeAviso_("Activando avisos…");var w=await aeTokenWeb_();aeRegistrar_(w,"WEB",function(){aeAviso_("Avisos activados en este equipo.");});
  }catch(e){aeAviso_(String(e&&e.message||e),9000);}
}
/** Al entrar: si este equipo ya tenía los avisos activados, quedan para quien entró. */
async function aeReactivar_(){var g=aeLS_("T24_AE_AVISOS");if(!g||!usuarioActivo)return;var A=window.T24Android;try{var t=A&&A.avisosToken?A.avisosToken():window.Notification&&Notification.permission==="granted"?(Date.now()-g.t>6*864e5?await aeTokenWeb_():g.k):"";if(!t)return;AE_.push=true;aeBtnAvisos_();if(g.u!==aeUsu_()||g.k!==t||Date.now()-g.t>6*864e5)aeRegistrar_(t,A?"APK":"WEB");}catch(e){}}
function aeSalir_(){var g=aeLS_("T24_AE_AVISOS");AE_.push=false;AE_.puede=null;AE_.admin=null;AE_.F={};if(g&&g.k)aePedir_("aeEquipoApp",{token:g.k,quitar:true},function(){});}
function aeBtnAvisos_(){var b=document.getElementById("aeBtnAvisos");if(b){b.textContent=AE_.push?"🔔 Avisos activados":"🔔 Activar avisos";b.classList.toggle("btn-outline-success",!AE_.push);b.classList.toggle("btn-light",!!AE_.push);}}
/** Llegó un aviso con la app abierta, o la persona tocó la notificación. */
window.T24_AVISO=function(d,tocado){d=d||{};if(!usuarioActivo){if(tocado)AE_.tocado=d;return;}if(tocado&&d.dep&&d.dep!==aeDepAct_()&&!aeAdm_())return;if(tocado)cambiarSeccion(d.menu==="preparar"&&usuarioPuede("VIAJES_PREPARAR")?"preparar":"ingresos",{silencioso:true});else if(d.menu!=="preparar"||!aeVisible_("preparar"))aeAviso_((d.titulo||"")+(d.texto?" · "+d.texto:""),8000);aeConsultar_(true);};
if("serviceWorker"in navigator)navigator.serviceWorker.addEventListener("message",function(e){var m=e.data||{};if(m.t24Aviso)window.T24_AVISO(m.t24Aviso,m.tocado===true);});
function aeEntrar_(){aeBtnAvisos_();aePintar_();aeAdminRefrescar_();aeConsultar_(true);}
(function(){var u="";setInterval(function(){if(!window.usuarioActivo){u="";return;}if(u!==aeUsu_()){u=aeUsu_();AE_.puede=null;AE_.F={};aeBotones_();setTimeout(aeReactivar_,4000);try{var T=window.T24Android;if(T&&T.avisoTocado&&!AE_.tocado){var w=T.avisoTocado();if(w)AE_.tocado=JSON.parse(w);}}catch(e){}var z=AE_.tocado||/[?&]aviso=([^&]+)/.exec(location.search);if(z&&!AE_.abrio){AE_.abrio=1;try{var d=AE_.tocado||JSON.parse(decodeURIComponent(z[1]));setTimeout(function(){window.T24_AVISO(d,true);},1200);}catch(e){}}}aeMandar_();
  if(aeVisible_("preparar")||aeVisible_("ingresos")&&(aeAdm_()||usuarioPuede("INGRESOS_EGRESOS")))aeConsultar_(false);},3000);
  document.addEventListener("visibilitychange",function(){if(!document.hidden&&window.usuarioActivo&&aeVisible_("preparar"))aeConsultar_(true);});})();

