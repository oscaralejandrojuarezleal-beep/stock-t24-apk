
// 14/11/2026 · Histórico de derrame: Box editable y cada salida se abre para ver / cambiar destino, fecha y cantidades.
function rdsBoxCelda_(v,adm){
  var val=v.box===null||v.box===undefined?'<span class="text-warning fw-bold">?</span>':rdsNum_(v.box);
  var marca=v.boxEditadoPor?' <span title="Corregido por '+rdsEsc_(v.boxEditadoPor)+(v.boxOriginal!=null?' (antes '+rdsNum_(v.boxOriginal)+')':'')+'">✏️</span>':'';
  if(!adm||v.origen==='MANUAL')return val+marca;
  return '<button type="button" class="btn btn-outline-secondary btn-sm py-0 px-2" title="Tocá para corregir el box" onclick="rdsBoxEditar_(\''+rdsEsc_(v.clave)+'\')">'+val+marca+'</button>';
}
async function rdsBoxEditar_(clave){
  var v=((RDS_ESTADO_.respuesta&&RDS_ESTADO_.respuesta.viajes)||[]).find(function(x){return x.clave===clave;});if(!v)return;
  var actual=v.box===null||v.box===undefined?'':String(v.box);
  var msg='Box de la salida del '+rdsDdmm_(v.fecha)+' ('+v.origen+')'+(v.boxOriginal!=null?'\nOriginal: '+rdsNum_(v.boxOriginal):'')+'\nDejalo vacío para volver al valor original.';
  var t=typeof window.t24Pedir==='function'?await window.t24Pedir(msg,actual,{si:'Guardar',no:'Cancelar'}):window.prompt(msg,actual);
  if(t===null||t===undefined)return;t=String(t).trim();
  if(t!==''&&(isNaN(Number(t.replace(',','.')))||Number(t.replace(',','.'))<0)){rdsAviso_('El box tiene que ser un número.','warning');return;}
  rdsEditar_({accion:'box',clave:clave,box:t===''?'':Number(t.replace(',','.'))},t===''?'Box vuelto al original.':'Box corregido.');
}
function rdsDetLinea_(v,d){
  var dep=d.deposito||v.deposito,clave=dep+'|'+String(d.fecha).slice(0,10);
  var txt=rdsDdmm_(d.fecha)+': '+d.items+' ítems · '+rdsNum_(d.bultos)+' bultos'+(d.destino?' → <b>'+rdsEsc_(d.destino)+'</b>':' → <span class="text-danger">sin destino</span>')+(d.fechaSalida&&d.fechaSalida!==d.fecha?' · salió '+rdsDdmm_(d.fechaSalida):'');
  return '<div><button type="button" class="btn btn-link btn-sm p-0 text-start text-decoration-none" title="Ver / corregir destino, fecha y cantidades" onclick="rdsCorregirEnvioDetalle_(\''+rdsEsc_(dep)+'\',\''+rdsEsc_(clave)+'\')">'+txt+' ✏️</button></div>';
}

