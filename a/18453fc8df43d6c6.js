
// ingresos-egresos-enviar-registro — funciones de ingresos-egresos (origen: Camiones_Form). Sin cambios de lógica.
function movRespaldoEliminar_(){try{const r=movRespaldoLeer_();if(r&&r.resultadoIncierto)return false;localStorage.removeItem(MOV_RESPALDO_VIAJE_KEY_);return true;}catch(e){console.error("No se pudo eliminar respaldo:",e);return false;}}

function movRespaldoLeer_(){try{const txt=localStorage.getItem(MOV_RESPALDO_VIAJE_KEY_);if(!txt)return null;const r=JSON.parse(txt);return r&&typeof r==="object"&&r.cabecera&&Array.isArray(r.items)?r:{resultadoIncierto:true,cabecera:{idEnvio:"RESPALDO_INVALIDO"},items:[]};}catch(e){return{resultadoIncierto:true,cabecera:{idEnvio:"RESPALDO_NO_LEIBLE"},items:[]};}}

// Ingreso con plan de ubicación: una línea del viaje por cada posición (igual que el despacho).
// Así al editar se ve dónde quedó cada pallet, y el reenvío/impresión muestra la posición real.
function movIEFilasViajePorPosicion_(items,tipo,d){
 const salida=[];
 (Array.isArray(items)?items:[]).forEach(function(x){
  const pasos=String(tipo||'').toUpperCase()==='INGRESO'&&x&&x.planUbicacion&&Array.isArray(x.planUbicacion.pasos)?x.planUbicacion.pasos.filter(function(p){return Number(p&&p.total)>0;}):[];
  if(!pasos.length){salida.push(x);return;}
  const bpp=Number(x.bpp)||0,inicio=salida.length;let chepResto=Math.max(0,Number(x.chep)||0);
  pasos.forEach(function(p,i){
   const total=Number(p.total)||0,pal=bpp>0?Math.floor(total/bpp):Number(p.pallets)||0,bul=bpp>0?total%bpp:Number(p.bultos)||0;
   const rotura=String(p.bloqueado||'').toUpperCase()==='SI'||String(p.accion||'').toUpperCase().indexOf('ROTURA')>=0;
   const chep=rotura?0:Math.min(chepResto,pal);chepResto-=chep;
   const fila=Object.assign({},x,{lineaId:i===0?x.lineaId:t24IELocalNuevoId_(d),pallets:pal,bultos:bul,totalBultos:total,chep:chep,roturaPallets:rotura?pal:0,nave:String(p.nave||x.nave||''),pasillo:String(p.pasillo||'-'),posicion:String(p.posicion||'-'),idLineaLayout:String(p.idLineaLayout||''),bloqueado:rotura?'SI':'',accionLayout:rotura?'INGRESO_ROTURA_PRI_BLOQ':'',observaciones:rotura?'ROTURA INGRESO':String(x.observaciones||'')});
   delete fila.planUbicacion;
   salida.push(fila);
  });
  if(chepResto>0&&salida[inicio])salida[inicio].chep+=chepResto;
 });
 return salida;
}

// =================== FIN MANUAL CON STOCK ===================
async function ejecutarEnvioMulticlave(){
 if(window.MOV_ENVIO_EN_CURSO_)return;
 window.MOV_ENVIO_EN_CURSO_=true;
 try{
 normalizarCamposTextoLogistica_();const err=validarCabeceraLogisticaManual_();if(err)return movT24AvisoIE_(err);
 const d=String(typeof obtenerDepositoActivo==='function'?obtenerDepositoActivo():'CAMPANA').trim().toUpperCase();
 const tipo=String(document.getElementById('cmbTipoMov')?.value||'INGRESO').toUpperCase();
const modoOperacion=String(document.getElementById('movFormularioOperacionLog')?.dataset.modoIngreso||'').toUpperCase();
const soloDatos=(modoOperacion==='MANUAL'||modoOperacion==='EGRESO_MANUAL')&&!(typeof movManualStockActivo_==='function'&&movManualStockActivo_());
const mueveStock=!soloDatos;
 const activo=document.getElementById('txtViajeIdLog'),idAnterior=String(activo?.value||'').trim();
 if(idAnterior&&activo.dataset.deposito&&String(activo.dataset.deposito).toUpperCase()!==d)return movT24AvisoIE_('Este viaje pertenece al depósito '+activo.dataset.deposito);
 const bloques=Array.from(document.querySelectorAll('#contenedorGridItems .card-item-logistica')),items=[],alertas=[],carteles=[],pasadas=[];
 for(let i=0;i<bloques.length;i++){
 const f=bloques[i],q=s=>String(f.querySelector(s)?.value||'').trim(),num=s=>normalizarNumeroMovimiento_(q(s));
 const codigo=q('.txtLogCodigoItem'),vto=q('.txtLogVtoItem'),pallets=num('.txtLogPalletsItem'),bultos=num('.txtLogBultosItem');
 const tieneLote=f.querySelector('.chkTieneLoteItem')?.checked===true,lote=tieneLote?q('.txtLogLoteItem'):'';
 if(!codigo&&idAnterior&&!vto&&!pallets&&!bultos&&!lote)continue;
 if(!codigo)return movT24AvisoIE_('Falta el código en el ítem '+(i+1));
 if(pallets<=0&&bultos<=0)return movT24AvisoIE_('Falta la cantidad del SKU '+codigo);
 if(tieneLote&&!lote)return movT24AvisoIE_('Falta el lote del SKU '+codigo);
 const bpp=Number(f._movNuevoDatos?.bpp||f._movSkuLocal?.bultosPorPallet||f._movSkuLocal?.cantPorPallet)||0;
 if(bpp>0&&bultos>=bpp)return movT24AvisoIE_('Bultos sueltos inválidos para '+codigo);
 if(tipo==='INGRESO'&&!vto)return movT24AvisoIE_('Falta el vencimiento de '+codigo);
 if(tipo==='INGRESO'&&pallets>0&&bpp<=0)return movT24AvisoIE_('No hay bultos por pallet para '+codigo+' en la base local.');
 if(tipo==='INGRESO'&&!(await movIngresoValidarVencimiento_(f,codigo,vto)))return;
 const roturaMarcada=f.querySelector('.t24v3-rot-check')?.checked===true,roturaPallets=roturaMarcada?Number(q('.t24v3-rot-plt')):0;
 if(roturaMarcada&&(!Number.isInteger(roturaPallets)||roturaPallets<1||roturaPallets>pallets))return movT24AvisoIE_('Rotura inválida para '+codigo);
 const modo=f.querySelector('.chkManual')?.checked?'MANUAL':f.querySelector('.chkSugerir')?.checked?'SUGERIDO':'DEFECTO';
 const nave=q('.cmbNaveMovimientoItem')||'-',naveManual=q('.cmbNaveItem')||'-',pasillo=q('.cmbPasilloItem')||'-',posicion=q('.cmbPosicionItem')||'-';
 // Ingreso/egreso manual sin stock: la nave no mueve stock pero tiene que quedar asentada.
 if(soloDatos&&(!nave||nave==='-')){const cmbNave=f.querySelector('.cmbNaveMovimientoItem');if(cmbNave)cmbNave.focus();return movT24AvisoIE_('Elegí en qué nave se hizo el movimiento del SKU '+codigo+'. Queda registrado como dato, no modifica el stock.');}
 const chep=tipo==='INGRESO'&&f.querySelector('.chkLogChepActivo')?.checked!==true?0:num('.txtLogChepItem');
 let plan=null;
 if(tipo==='INGRESO'&&mueveStock){
 const rp=movNuevoUiObtenerPlanFila_(f);if(!rp.ok)return movT24AvisoIE_('SKU '+codigo+': '+rp.error);plan=rp.plan;if(rp.pasadas)pasadas.push(...rp.pasadas);
 const alerta=movIngresoEvaluarAlertaFrescura_(f,codigo,vto,pallets,bultos);if(alerta)alertas.push(alerta);
 }
 const egStockT24=tipo!=='INGRESO'&&mueveStock&&modoOperacion==='EGRESO_MANUAL'&&typeof movEgresoStockSeleccion_==='function'?movEgresoStockSeleccion_(f):null;
 if(tipo!=='INGRESO'&&mueveStock&&modoOperacion==='EGRESO_MANUAL'){
 if(!egStockT24)return movT24AvisoIE_('Elegí la posición con stock para '+codigo+'.');
 if(bpp<=0)return movT24AvisoIE_('No hay bultos por pallet para '+codigo+' en la base local.');
 if(egStockT24.bloqueado)return movT24AvisoIE_('La posición elegida para '+codigo+' está BLOQUEADA.');
 const pedidoT24=pallets*bpp+bultos;
 if(pedidoT24>egStockT24.total)return movT24AvisoIE_('La posición elegida tiene '+egStockT24.total+' bultos de '+codigo+' y pediste '+pedidoT24+'.');
 }
 items.push({lineaId:t24IELocalNuevoId_(d),codigo,descripcion:String(f.querySelector('.lblDescripItem')?.textContent||f._movSkuLocal?.descripcion||'').replace(/^\s*(?:Descripción:|📦)\s*/i,'').trim(),vencimiento:egStockT24?egStockT24.vencimiento:vto,tieneLote:egStockT24?!!egStockT24.lote:tieneLote,lote:egStockT24?egStockT24.lote:lote,pallets,bultos,chep,bpp,roturaPallets,modoUbicacion:modo,naveMovimiento:nave,nave:egStockT24?egStockT24.nave:(modo==='MANUAL'?naveManual:nave),pasillo:egStockT24?egStockT24.pasillo:pasillo,posicion:egStockT24?egStockT24.posicion:posicion,posSugerida:q('.cmbSugeridasItem')||'ZONA_X_DESCARGA',fefoExacto:f.querySelector('.chkFefoExacto')?.checked!==false,planUbicacion:plan});
 if(tipo==='INGRESO'&&f.querySelector('.chkImprimirCartel')?.checked)carteles.push({indiceItem:i,cantidadCarteles:num('.txtCantidadCarteles')||1});
 }
 if(pasadas.length&&typeof t24Confirmar==='function'&&!(await t24Confirmar(pasadas.join('\n')+'\n\n¿Lo guardás igual?',{titulo:'Hay más de lo que entra',si:'Guardar igual',no:'Corregir'})))return;
 const continuar=document.getElementById('chkViajeContinuaLog')?.checked===true;
 if(idAnterior&&!items.length){if(continuar)return movT24AvisoIE_('No hay mercadería nueva para registrar.');return logViajeCerrar_(idAnterior);}
 if(!items.length)return movT24AvisoIE_('No hay productos para registrar.');
 const hoy=new Date().toLocaleDateString('es-AR');const cab={deposito:d,tipoMov:tipo,fechaEsHoy:document.getElementById('movFechaHoy')?.checked!==false,fechaMovimiento:document.getElementById('movFechaHoy')?.checked?hoy:String(document.getElementById('movFechaMovimiento')?.value||hoy),origenDestino:String(document.getElementById('txtOrigenDestino')?.value||'').trim(),dt:String(document.getElementById('txtDt')?.value||'').trim(),ol:String(document.getElementById('txtOL')?.value||'').trim().toUpperCase(),patente:String(document.getElementById('txtPatente')?.value||'').trim().toUpperCase(),usuario:typeof logViajeUsuarioActual_==='function'?logViajeUsuarioActual_():'',viajeAbierto:continuar?'SI':'NO'};
 if(typeof t24DTSePuedeGuardar_==='function'&&!idAnterior&&!t24DTSePuedeGuardar_())return;
 // Rotura con fotos → Incidente IP. Sin fotos se pregunta: cargar fotos o guardar sin mail.
 const rotIP=tipo==='INGRESO'&&typeof ingRotPreparar_==='function'?await ingRotPreparar_(bloques):[];
 if(rotIP===null)return;
 if(!(await movT24ConfirmarMovimiento_(movUiResumenConfirmacion_(cab,items))))return;
 // La identidad se valida con el índice local/global ya cargado; JSON confirma en segundo plano.
 if(mueveStock&&!idAnterior&&typeof t24DTSePuedeGuardar_==='function'&&!t24DTSePuedeGuardar_())return;
 const id=idAnterior||t24IELocalNuevoId_(d),anterior=idAnterior?t24IELocalDetalle_(d,idAnterior):null;
 if(idAnterior&&!anterior)return movT24AvisoIE_('No se encontró el detalle del viaje a continuar localmente.');
 const erroresPri=[];
 const planos=mueveStock?items.map(x=>{
 const pasos=(x.planUbicacion?.pasos||[]).map(p=>{
 const total=Number(p.total)||0,bpp=Number(x.bpp)||0;
 return Object.assign({},p,{
 idLineaLayout:p.idLineaLayout||t24IELocalNuevoId_(d),
 lote:x.lote||'',
 pallets:bpp>0?Math.floor(total/bpp):Number(p.pallets)||0,
 bultos:bpp>0?total%bpp:Number(p.bultos)||0
 });
 });
 if(tipo==='INGRESO'&&!pasos.length&&x.planUbicacion?.modo==='ZONA_X'){
 const bpp=Number(x.bpp)||0,total=(Math.max(0,Number(x.pallets||0)-Number(x.roturaPallets||0))*bpp)+(Number(x.bultos)||0);
 if(total>0)pasos.push({nave:d==='CAMPANA'?'X':'ZONA_X',pasillo:d==='CAMPANA'?'X':'-',posicion:d==='CAMPANA'?'X':'ZONA_X_DESCARGA',total,pallets:bpp>0?Math.floor(total/bpp):0,bultos:bpp>0?total%bpp:total,idLineaLayout:t24IELocalNuevoId_(d),lote:x.lote||''});
 }
 if(tipo==='INGRESO'&&Number(x.roturaPallets)>0){
 const mapaPri=new Map();
 const agregar=(n,p,pos)=>{
 if(String(pos||'').trim().toUpperCase()!=='PRI')return;
 const key=[n,p,'PRI'].join('|');
 mapaPri.set(key,{nave:String(n),pasillo:String(p),posicion:'PRI'});
 };
 const cat=typeof movRapidoCatalogo_==='function'?movRapidoCatalogo_(d):null;
 (cat?.naves||[]).forEach(n=>(n.pasillos||[]).forEach(p=>(p.posiciones||[]).forEach(z=>agregar(n.nave,p.pasillo,z.posicion))));
 if(typeof dbLayout==='object'&&dbLayout)Object.keys(dbLayout).forEach(n=>{
 const nave=dbLayout[n];if(!nave||typeof nave!=='object')return;
 Object.keys(nave).forEach(p=>{
 const pasillo=nave[p];if(!pasillo||typeof pasillo!=='object')return;
 Object.keys(pasillo).forEach(z=>agregar(n,p,z));
 });
 });
 const ubicaciones=Array.from(mapaPri.values());
 const nave=String(x.naveMovimiento||x.nave||'').trim().toUpperCase();
 const enNave=ubicaciones.filter(z=>String(z.nave).trim().toUpperCase()===nave);
 const destino=enNave.length===1?enNave:[];
 if(destino.length!==1)erroresPri.push('SKU '+x.codigo+': no existe un PRI único de la nave '+nave+'.');
 else{
 const total=Number(x.roturaPallets)*Number(x.bpp);
 pasos.push(Object.assign({},destino[0],{
 idLineaLayout:t24IELocalNuevoId_(d),
 total,
 pallets:Number(x.roturaPallets),
 bultos:0,
 lote:x.lote||'',
 bloqueado:'SI',
 rotulo:'ROTURA INGRESO',
 accion:'INGRESO_ROTURA_PRI_BLOQ'
 }));
 }
 }
 return {codigo:x.codigo,descripcion:x.descripcion,vencimiento:x.vencimiento,bpp:Number(x.bpp)||0,pasos};
 }):[];
 if(erroresPri.length)console.warn('DT con rotura pendiente de PRI; no se aplicará stock incompleto:',erroresPri.join(' | '));
 items.forEach((x,i)=>{if(x.planUbicacion&&planos[i])x.planUbicacion.pasos=planos[i].pasos;});
 const viaje=Object.assign({},anterior||{},{viajeId:id,deposito:d,tipo,origenViaje:anterior?.origenViaje||'FORMULARIO',fechaMovimiento:cab.fechaMovimiento,origenDestino:cab.origenDestino,dt:cab.dt,ol:cab.ol,patente:cab.patente,estado:continuar?'ABIERTO':'CERRADO',estadoControl:anterior?String(anterior.estadoControl||'CONTROLADO').toUpperCase():(mueveStock&&tipo==='INGRESO'?'PENDIENTE':'CONTROLADO'),ultimaActualizacion:new Date().toLocaleString('es-AR'),rows:[...(anterior?.rows||[]),...movIEFilasViajePorPosicion_(items,tipo,d)]});
 if(mueveStock&&tipo!=='INGRESO'&&typeof t24LayoutMemoriaDeposito_==='function')await t24LayoutMemoriaDeposito_(d);
 const stock=!mueveStock?null:tipo==='INGRESO'?{tipo:'INGRESO',planes:planos,...(erroresPri.length?{incidencia:erroresPri.join(' | ')}:{})}:t24IEPrepararEgresoExacto_(d,items);
 if(mueveStock&&tipo!=='INGRESO'&&modoOperacion==='EGRESO_MANUAL'&&stock&&stock.incidencia)return movT24AvisoIE_('No se guardó el egreso: '+stock.incidencia+'. Volvé a elegir la posición.');
 const operacionLocal=t24IELocalGuardar_(d,tipo,viaje,{cabecera:cab,items,alertas:movIngresoAgruparAlertasFrescura_(alertas),carteles,stock});
 if(!operacionLocal)return;
 try{if(rotIP&&rotIP.length&&typeof ingRotEncolar_==='function')ingRotEncolar_(cab,rotIP);}catch(e){console.warn('Rotura IP: no se pudo encolar',e);}
 // La DT ya está a salvo en local; comprobar también la persistencia de su reflejo físico.
 let stockLocalConfirmado=null;
 if(!mueveStock)stockLocalConfirmado=true;
 else if(erroresPri.length){
 stockLocalConfirmado=false;
 movT24AvisoIE_('DT guardada localmente. La rotura requiere conciliar PRI antes de aplicar stock: '+erroresPri.join(' | '));
 }
 else try{
 if(tipo==='INGRESO'&&typeof movRapidoAplicarResultado_==='function')stockLocalConfirmado=await movRapidoAplicarResultado_({status:'OK',deposito:d,planes:planos},'INGRESO');
 else if(tipo==='EGRESO'&&stock.cambios?.length&&typeof diReflejarDespachoLocalExacto_==='function')stockLocalConfirmado=await diReflejarDespachoLocalExacto_(d,stock.cambios);
 else if(tipo==='EGRESO')console.warn('DT guardada sin descuento automático:',stock.incidencia||'No se pudo comprobar línea exacta');
 }catch(e){stockLocalConfirmado=false;console.warn('DT guardada; layout pendiente de reflejar:',e);}
 if(mueveStock){
 const baseEstado=t24IELocalBase_(d);
 const evento=(baseEstado.eventos||[]).find(e=>String(e.operacionId||'')===String(operacionLocal)&&String(e.viajeId||'')===id);
 if(!evento||evento.stockEstado!=='ESPERANDO_LAYOUT_LOCAL'){
 console.error('T24 IE: no se pudo identificar el evento físico en espera para DT '+cab.dt);
 movT24AvisoIE_('DT guardada, pero falta la confirmación del evento físico. No repitas el movimiento; requiere conciliación.');
 }else{
 evento.stockEstado=stockLocalConfirmado===true?'PENDIENTE':'REQUIERE_CONCILIACION';
 evento.stockMensaje=stockLocalConfirmado===true?'':'Layout local no confirmado; no enviar stock a JSON.';
 try{
 const key='T24_IE_OPERATIVO_V1_'+d,texto=JSON.stringify(baseEstado);
 localStorage.setItem(key,texto);
 if(localStorage.getItem(key)!==texto)throw Error('Estado físico local no confirmado');
 t24IEIncidenciasVisuales_(d,baseEstado);
 }catch(e){
 console.error('T24 IE: no se guardó el estado físico de sincronización',e);
 movT24AvisoIE_('La DT y el Layout local pueden estar guardados, pero no se confirmó el estado del envío a JSON. No repitas la precarga: requiere conciliación.');
 }
 }
 }
 // Subir enseguida al JSON (adelanta el próximo ciclo global; no agrega consultas aparte).
 if(typeof t24GlobalForzar_==='function')setTimeout(t24GlobalForzar_,300);
 const modo=document.getElementById('movFormularioOperacionLog')?.dataset.modoIngreso||'';
 if(tipo==='INGRESO'&&modo==='PRECARGA'&&continuar&&!anterior&&typeof aeOfrecerIngreso_==='function')setTimeout(function(){aeOfrecerIngreso_(viaje);},700);
 if(typeof movUiLimpiarCacheSugerencias_==='function')movUiLimpiarCacheSugerencias_();
 resetearFormularioLogistica_();if(modo==='MANUAL'||modo==='PRECARGA')movCerrarModalIngreso_(modo);else if(tipo==='EGRESO'&&!continuar)movCerrarEgresoManual_();
 movUiEstadoGuardado_(stockLocalConfirmado===true?'success':'warning',!mueveStock?'DT guardada localmente · Solo datos, sin modificar stock':stockLocalConfirmado===true?'✓ DT y Layout local guardados · sincronización JSON pendiente':'DT guardada · stock local pendiente de conciliación',100,false);
 }finally{window.MOV_ENVIO_EN_CURSO_=false;}
}

