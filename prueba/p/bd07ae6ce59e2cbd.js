
// 14/11/2026 · FEFO: detalle plegado (tocar para abrir), código SAP (+Truck), pallets y comentarios.
function kfefoParesTruck_(ws,XLSX,det){
  var quiero={};Object.keys(det).forEach(function(d){det[d].forEach(function(x){String(x.codigo).split("/").forEach(function(t){t=t.trim();if(t)quiero[t]=1;});});});
  var m=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:null}),ct=-1,cs=-1,ca=-1,out={};
  for(var r=0;r<Math.min(m.length,20)&&ct<0;r++){(m[r]||[]).forEach(function(v,k){var s=String(v==null?"":v).trim().toUpperCase();if(s==="CÓDIGO TRUCK"||s==="CODIGO TRUCK")ct=k;if(s==="CÓDIGO SAP"||s==="CODIGO SAP")cs=k;if(s==="CÓDIGO AGRUPADO"||s==="CODIGO AGRUPADO")ca=k;});if(ct>=0&&cs<0)ct=-1;}
  if(ct<0)return out;
  var lim=function(v){return v==null?"":String(v).trim().replace(/\.0+$/,"");};
  for(var i=0;i<m.length;i++){var row=m[i]||[],t=row[ct],s=row[cs];if(t==null||s==null)continue;t=lim(t);if(quiero[t]&&!out[t])out[t]={sap:lim(s),agr:ca>=0?lim(row[ca]):""};}
  return out;
}
function kfefoDetalleHtml_(w,det,adm){
  var pal=det.reduce(function(s,x){return s+(Number(x.pallets)||0);},0);
  var items=det.map(function(x){
    var codigo="<b>"+kfefoEsc_(x.codigo)+"</b>"+(x.codigoTruck&&x.codigoTruck!==x.codigo?" <span class='text-muted'>(Truck "+kfefoEsc_(x.codigoTruck)+")</span>":"");
    var datos=(x.descripcion?" "+kfefoEsc_(x.descripcion):"")+" · salió <b class='text-danger'>"+kfefoEsc_(x.vtoSalio)+"</b>, debió salir <b class='text-success'>"+kfefoEsc_(x.vtoDebio||"-")+"</b>"+
      (x.cantidad!==""&&x.cantidad!=null?" · "+kfefoNum_(x.cantidad,0)+" bultos":"")+(x.pallets!==""&&x.pallets!=null?" · "+kfefoNum_(x.pallets,0)+" pallets":"")+
      (x.origen==="ARCHIVO"?" <span class='badge bg-light text-secondary border'>archivo</span>":"");
    var coms=(x.comentarios||[]).map(function(c,i){return "<div class='ms-3 small'>💬 "+kfefoEsc_(c.texto)+(c.usuario?" <span class='text-muted'>· "+kfefoEsc_(c.usuario)+(c.fecha?" "+kfefoEsc_(c.fecha):"")+"</span>":"")+
      (adm?" <button type='button' class='btn btn-link btn-sm p-0 ms-1' title='Modificar comentario' onclick=\"kfefoComentario_('"+kfefoEsc_(x.id)+"','editar',"+i+")\">✏️</button><button type='button' class='btn btn-link btn-sm p-0 ms-1 text-danger' title='Borrar comentario' onclick=\"kfefoComentario_('"+kfefoEsc_(x.id)+"','borrar',"+i+")\">✖</button>":"")+"</div>";}).join("");
    var acc=adm?" <button type='button' class='btn btn-link btn-sm p-0 ms-1' title='Agregar comentario' onclick=\"kfefoComentario_('"+kfefoEsc_(x.id)+"','agregar')\">💬+</button><button type='button' class='btn btn-link btn-sm p-0 ms-1' title='Corregir' onclick=\"kfefoAbrirForm_("+w.semana+",'"+kfefoEsc_(x.id)+"')\">✏️</button><button type='button' class='btn btn-link btn-sm p-0 ms-1 text-danger' title='Borrar' onclick=\"kfefoBorrarDetalle_('"+kfefoEsc_(x.id)+"')\">🗑️</button>":"";
    return "<div class='border-top py-1'>"+codigo+datos+acc+coms+"</div>";
  }).join("");
  var abierto=KFEFO_.abiertos&&KFEFO_.abiertos[w.semana];
  return "<details class='kfefo-det'"+(abierto?" open":"")+" ontoggle=\"KFEFO_.abiertos=KFEFO_.abiertos||{};KFEFO_.abiertos["+w.semana+"]=this.open\"><summary style='cursor:pointer' class='fw-bold'>"+det.length+" error(es)"+(pal?" · "+kfefoNum_(pal,0)+" pallets":"")+" <span class='text-muted fw-normal'>— tocá para ver</span></summary>"+items+"</details>";
}
async function kfefoComentario_(id,accion,indice){
  var p=kfefoPanel_(),x=null;((p&&p.semanas)||[]).forEach(function(w){(w.detalle||[]).forEach(function(d){if(d.id===id)x=d;});});
  var actual=x&&indice!=null&&(x.comentarios||[])[indice]?x.comentarios[indice].texto:"";
  var texto="";
  if(accion==="borrar"){if(!(await t24Conf_("¿Borrar este comentario?",{titulo:"Borrar comentario",si:"Sí, borrar",no:"Cancelar"})))return;}
  else{
    var msg=(accion==="agregar"?"Nuevo comentario":"Modificar comentario")+(x?" · "+x.codigo+" (vto "+x.vtoSalio+")":"");
    texto=typeof window.t24Pedir==="function"?await window.t24Pedir(msg,actual,{si:"Guardar",no:"Cancelar"}):window.prompt(msg,actual);
    if(texto===null||texto===undefined)return;texto=String(texto).trim();if(!texto)return;
  }
  kfefoEstado_("Guardando comentario...","light");
  try{var r=await kfefoRun_("kpiFefoComentarioApp",{ctx:kfefoCtx_(),id:id,accion:accion,indice:indice,texto:texto});kfefoAplicarRespuesta_(r);}
  catch(e){kfefoEstado_(e&&e.message||String(e),"danger");}
}

