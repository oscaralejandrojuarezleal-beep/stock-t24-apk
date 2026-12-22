
// 14/11/2026 · Seguimiento general de la semana (ej.: "se pidió revisión", "sin respuesta").
function kfefoSeguimientoHtml_(w,adm){
  var l=w.comentariosSemana||[];
  var items=l.map(function(c,i){return "<div class='mb-1'>📝 "+kfefoEsc_(c.texto)+(c.usuario?" <span class='text-muted'>· "+kfefoEsc_(c.usuario)+(c.fecha?" "+kfefoEsc_(c.fecha):"")+"</span>":"")+
    (adm?" <button type='button' class='btn btn-link btn-sm p-0 ms-1' title='Modificar' onclick='kfefoSeguimiento_("+w.semana+",\"editar\","+i+")'>✏️</button><button type='button' class='btn btn-link btn-sm p-0 ms-1 text-danger' title='Borrar' onclick='kfefoSeguimiento_("+w.semana+",\"borrar\","+i+")'>✖</button>":"")+"</div>";}).join("");
  return (items||"<span class='text-muted'>—</span>")+(adm?"<div><button type='button' class='btn btn-outline-secondary btn-sm py-0 mt-1' onclick='kfefoSeguimiento_("+w.semana+",\"agregar\")'>📝 Agregar</button></div>":"");
}
async function kfefoSeguimiento_(semana,accion,indice){
  var p=kfefoPanel_(),w=p&&(p.semanas||[])[semana-1],actual=w&&indice!=null&&(w.comentariosSemana||[])[indice]?w.comentariosSemana[indice].texto:"",texto="";
  if(accion==="borrar"){if(!(await t24Conf_("¿Borrar este comentario de seguimiento?",{titulo:"Borrar comentario",si:"Sí, borrar",no:"Cancelar"})))return;}
  else{
    var msg=(accion==="agregar"?"Seguimiento de la semana ":"Modificar seguimiento · semana ")+semana+" · "+kfefoDep_()+"\n(ej.: se pidió revisión, no hubo respuesta)";
    texto=typeof window.t24Pedir==="function"?await window.t24Pedir(msg,actual,{si:"Guardar",no:"Cancelar"}):window.prompt(msg,actual);
    if(texto===null||texto===undefined)return;texto=String(texto).trim();if(!texto)return;
  }
  kfefoEstado_("Guardando seguimiento...","light");
  try{var r=await kfefoRun_("kpiFefoComentarioSemanaApp",{ctx:kfefoCtx_(),deposito:kfefoDep_(),anio:kfefoAnio_(),semana:semana,accion:accion,indice:indice,texto:texto});kfefoAplicarRespuesta_(r);}
  catch(e){kfefoEstado_(e&&e.message||String(e),"danger");}
}

