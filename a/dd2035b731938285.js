
// despachos-armar-y-buscar — funciones de despachos (origen: Despacho_Ingreso). Sin cambios de lógica.
function diCatalogoFisicoDespacho_(){
  var deposito=String(diDeposito_()||"CAMPANA").trim().toUpperCase();
  var salida={};

  try{
    if(typeof movRapidoMetaLocal_!=="function")return salida;

    var meta=movRapidoMetaLocal_(deposito);
    var catalogo=meta&&meta.catalogo;

    if(!catalogo||!Array.isArray(catalogo.naves))return salida;

    catalogo.naves.forEach(function(n){
      (n.pasillos||[]).forEach(function(p){
        (p.posiciones||[]).forEach(function(pos){
          var clave=[
            diUpperLocal_(n.nave),
            diUpperLocal_(p.pasillo),
            diUpperLocal_(pos.posicion)
          ].join("|");

          salida[clave]={
            estibaId:String(pos.estibaId||""),
            lado:String(pos.lado||""),
            pareja:String(pos.pareja||""),
            esDoble:pos.esDoble===true
          };
        });
      });
    });
  }catch(e){
    console.warn("No se pudo leer asociación física para Despacho:",e);
  }

  return salida;
}

function diPrepararPosicionesDespacho_(posiciones){
  var catalogo=diCatalogoFisicoDespacho_();
  return (Array.isArray(posiciones)?posiciones:[]).map(function(posicion){
    var clave=[diUpperLocal_(posicion.nave),diUpperLocal_(posicion.pasillo),diUpperLocal_(posicion.posicion)].join("|");
    var meta=catalogo[clave]||{};
    var lado=diUpperLocal_(posicion.lado||meta.lado);
    return Object.assign({},posicion,{
      estibaId:String(posicion.estibaId||meta.estibaId||"").trim(),
      lado:lado,
      pareja:diUpperLocal_(posicion.pareja||meta.pareja),
      esDoble:posicion.esDoble===true||meta.esDoble===true||lado==="A"||lado==="B",
      naveDespacho:diNaveDespacho_(posicion)
    });
  });
}

function diClaveUnidadDespacho_(p){
  var agrupable=DI_AGRUPAR_ESTIBAS_DOBLES===true&&p._diParejaValidada===true;
  var identidad=String(p.idLineaLayout||p.clave||(Number(p.fila)>0?"FILA|"+p.fila:"SIN_ID"));
  return [p.vencimientoClave||p.vencimiento||"SIN_VTO",p.naveDespacho||p.nave||"",p.pasillo||"",
    agrupable?"ESTIBA|"+String(p.estibaId):"POS|"+diUpperLocal_(p.posicion)+"|"+identidad].join("|");
}

function diAplicarCantidadUnidadDespacho_(uid,claveUnidad){
  var item=DI_ITEMS[uid],u=item?diConstruirUnidadesDespacho_(item).find(function(x){return String(x.clave)===String(claveUnidad);}):null;
  if(!item||!u||u.bloqueado)return;
  var t=document.querySelector('[data-di-uid="'+diEscSelector_(uid)+'"] [data-di-unidad-clave="'+diEscSelector_(claveUnidad)+'"]');
  var bpp=Number(item.bpp)||0;
  if(!t||bpp<=0)return;
  var p=Math.max(0,Math.floor(Number(t.querySelector(".di-unidad-pallets")?.value)||0));
  var b=Math.max(0,Math.floor(Number(t.querySelector(".di-unidad-bultos")?.value)||0));
  if(b>=bpp){p+=Math.floor(b/bpp);b=b%bpp;}
  var sacar=Math.min(Number(u.totalOriginal)||0,p*bpp+b);
  u.miembros.forEach(function(x){x.totalFinal=Number(x.totalOriginal)||0;x.totalAntesVaciar=null;});
  if(u.esDoble===true&&u.lados.length===2){
    var la=u.lados[0],lb=u.lados[1],sa=Math.round(la.totalOriginal),sb=Math.round(lb.totalOriginal);
    var unidad=sa%bpp===0&&sb%bpp===0&&sacar%bpp===0?bpp:1;
    var aU=sa/unidad,bU=sb/unidad,resto=(sa+sb-sacar)/unidad;
    var minimo=Math.max(0,resto-bU),maximo=Math.min(aU,resto);
    var ideal=aU>bU?Math.ceil(resto/2):Math.floor(resto/2);
    var finalA=Math.max(minimo,Math.min(maximo,ideal))*unidad;
    var finales=[finalA,sa+sb-sacar-finalA];
    [la,lb].forEach(function(lado,i){
      var pendiente=Math.round(lado.totalOriginal-finales[i]);
      lado.miembros.forEach(function(x){
        var original=Math.round(Number(x.totalOriginal)||0),quitar=Math.min(original,pendiente);
        x.totalFinal=original-quitar;pendiente-=quitar;
      });
    });
  }else{
    var pendiente=sacar;
    u.miembros.forEach(function(x){
      var original=Number(x.totalOriginal)||0,quitar=Math.min(original,pendiente);
      x.totalFinal=original-quitar;pendiente-=quitar;
    });
  }
  diActualizarUnidadDespachoVisual_(uid,claveUnidad);
  diActualizarBotones_();
}

function diVaciarUnidadDespacho_(uid,claveUnidad,checkbox){
  var item=DI_ITEMS[uid];
  if(!item)return;

  var unidad=diConstruirUnidadesDespacho_(item).find(function(u){
    return String(u.clave)===String(claveUnidad);
  });

  if(!unidad)return;

  unidad.miembros.forEach(function(p){
    p.totalFinal=checkbox.checked?0:Number(p.totalOriginal)||0;
    p.totalAntesVaciar=checkbox.checked?Number(p.totalOriginal)||0:null;
  });

  diActualizarUnidadDespachoVisual_(uid,claveUnidad);
  diActualizarBotones_();
}

function diActualizarUnidadDespachoVisual_(uid,claveUnidad){
  var item=DI_ITEMS[uid];
  if(!item)return;

  var unidad=diConstruirUnidadesDespacho_(item).find(function(u){
    return String(u.clave)===String(claveUnidad);
  });

  var tarjeta=document.querySelector(
    '[data-di-uid="'+diEscSelector_(uid)+'"] [data-di-unidad-clave="'+diEscSelector_(claveUnidad)+'"]'
  );

  if(!unidad||!tarjeta)return;

  var original=Number(unidad.totalOriginal)||0;
  var final=Number(unidad.totalFinal)||0;
  var cargado=Math.max(0,original-final);
  var bpp=Number(item.bpp)||0;

  var txtFinal=tarjeta.querySelector("[data-di-unidad-final='1']");
  var txtCarga=tarjeta.querySelector("[data-di-unidad-carga='1']");
  var input=tarjeta.querySelector(".di-unidad-pallets"),inputB=tarjeta.querySelector(".di-unidad-bultos"),maximo=tarjeta.querySelector("[data-di-unidad-max='1']");
  var chk=tarjeta.querySelector(".di-unidad-vaciar");

  if(txtFinal){
    txtFinal.textContent=final===0
      ?"Unidad vacía"
      :diCantidadTexto_(final,bpp);
  }

  if(txtCarga){
    txtCarga.textContent="Se cargan: "+(
      cargado>0
        ?diCantidadTexto_(cargado,bpp)
        :"0 pallets"
    );

    txtCarga.className=
      "small fw-bold "+(cargado>0?"text-danger":"text-muted");
  }

if(input&&bpp>0){var pallets=Math.floor(cargado/bpp),bultos=cargado%bpp;input.max=String(Math.floor(original/bpp));input.value=pallets>0?String(pallets):"";if(inputB){inputB.max=String(bpp-1);inputB.value=bultos>0?String(bultos):"";}}

  var detalleLados=tarjeta.querySelector("[data-di-unidad-lados='1']");
  if(detalleLados){
    detalleLados.textContent=unidad.esDoble&&unidad.lados.length===2?
      unidad.lados.map(function(l){return String(l.posicion)+": "+diCantidadTexto_(l.totalFinal,bpp);}).join(" · "):"";
  }
  if(maximo){
    maximo.textContent=
      "Máximo: "+
      (bpp>0?Math.floor(original/bpp):0)+
      " pallets";
  }

  if(chk){
    chk.checked=final===0&&original>0;
  }

  tarjeta.classList.toggle(
    "di-posicion-cambiada",
    final!==original
  );
  diActualizarResumenGrupo4_(tarjeta.closest('[data-di-grupo4]'));
}

async function diObtenerLayoutLocalRapido_(){var dep=String(diDeposito_()||"CAMPANA").trim().toUpperCase();if(typeof t24LayoutMemoriaDeposito_==="function"){try{var completoT24=await t24LayoutMemoriaDeposito_(dep);if(completoT24&&typeof completoT24==="object"&&Object.keys(completoT24).length)return completoT24;}catch(e){console.warn("No se pudo validar Layout completo para Despacho:",e);}}if(typeof dbLayout!=="undefined"&&dbLayout&&typeof dbLayout==="object"&&Object.keys(dbLayout).length&&typeof obtenerDepositoActivo==="function"&&String(obtenerDepositoActivo()||"").trim().toUpperCase()===dep)return dbLayout;if(typeof leerLayoutLocalDeposito==="function"){try{var local=await leerLayoutLocalDeposito(dep);if(local&&typeof local==="object"&&Object.keys(local).length)return local;}catch(e){console.warn("No se pudo leer Layout local para Despacho:",e);}}return null;}

async function diBuscarCodigosLocal_(codigos){var deposito=String(diDeposito_()||"CAMPANA").trim().toUpperCase(),layout=await diObtenerLayoutLocalRapido_();if(!layout)throw new Error("LAYOUT_LOCAL_NO_DISPONIBLE");var maestro=diLeerMaestroLocal_(),solicitados={},resultados=[],mapa={};(codigos||[]).forEach(function(v){var c=diNormLocal_(v);if(c)solicitados[c]=true;});if(Object.keys(solicitados).some(function(codigo){return !maestro[codigo];}))throw new Error("MAESTRO_LOCAL_INCOMPLETO");Object.keys(solicitados).forEach(function(codigo){var art=maestro[codigo],bpp=Math.round(Number(art.bpp||art.bultosPorPallet||art.cantPorPallet||art.cantP)||0);if(bpp<=0){mapa[codigo]={status:"ERROR",codigo:codigo,message:"El código "+codigo+" no tiene bultos por pallet válidos."};return;}mapa[codigo]={status:"OK",codigo:codigo,descripcion:String(art.descripcion||""),categoria:String(art.categoria||art.inventario||""),bpp:bpp,totalEncontrado:0,posiciones:[]};});Object.keys(layout||{}).forEach(function(nave){if(!nave||nave==="_orden")return;var objNave=layout[nave];if(!objNave||typeof objNave!=="object")return;Object.keys(objNave).forEach(function(pasillo){if(!pasillo||pasillo==="_orden")return;var objPasillo=objNave[pasillo];if(!objPasillo||typeof objPasillo!=="object")return;Object.keys(objPasillo).forEach(function(posicion){if(!posicion||posicion==="_orden"||!diPosicionOperativaLocal_(posicion))return;if(deposito==="CAMPANA"&&diUpperLocal_(nave)==="X"&&diUpperLocal_(pasillo)==="X"&&diUpperLocal_(posicion)==="X")return;var lineas=Array.isArray(objPasillo[posicion])?objPasillo[posicion]:[],bloqueada=false;lineas.forEach(function(linea){linea=linea||{};if(diBloqueadoLocal_(linea.bloqueado))return;var codigo=diNormLocal_(linea.codigo),r=mapa[codigo];if(!r||r.status!=="OK")return;var total=Number(linea.totalBultos);if(!isFinite(total))total=(Number(linea.cantPallets)||0)*r.bpp+(Number(linea.bultos)||0);total=Math.round(total);if(total<=0)return;var vtoClave=String(linea.vencimientoClave||"").trim(),fila=Number(linea.filaFrescura)||0,id=String(linea.idLineaLayout||"").trim();r.totalEncontrado+=total;r.posiciones.push({clave:id||("JSON_"+fila),idLineaLayout:id,idPosicionLayout:"",fila:fila,nave:String(nave),pasillo:String(pasillo),posicion:String(posicion),vencimiento:String(linea.vencimiento||""),vencimientoClave:vtoClave,lote:String(linea.lote||"").trim(),total:total,pallets:Math.floor(total/r.bpp),bultos:total%r.bpp,bloqueado:bloqueada,claveFisica:[deposito,nave,pasillo,posicion].join("|")});});});});});Object.keys(solicitados).forEach(function(codigo){var r=mapa[codigo];if(r&&r.status==="OK")r.posiciones.sort(function(a,b){var fa=a.vencimientoClave||"9999-12-31",fb=b.vencimientoClave||"9999-12-31";if(fa!==fb)return fa<fb?-1:1;var c=diCompararNaturalLocal_(a.nave,b.nave);if(c)return c;c=diCompararNaturalLocal_(a.pasillo,b.pasillo);if(c)return c;return diCompararNaturalLocal_(a.posicion,b.posicion);});resultados.push(r);});return{status:"OK",message:"Consulta local finalizada.",deposito:deposito,resultados:resultados};}

function diAplicarRespuestaBusqueda_(res,boton){
  if(boton){
    boton.disabled=false;
    boton.innerText="🔎 Buscar todos";
  }

  if(!res||res.status!=="OK"){
    diEstado_(
      res&&res.message
        ?res.message
        :"No se pudieron buscar los códigos.",
      "danger"
    );
    return;
  }

  var mapa={};

  (Array.isArray(res.resultados)?res.resultados:[]).forEach(function(resultado){
    mapa[String(resultado.codigo||"")]=resultado;
  });

  Object.keys(DI_ITEMS).forEach(function(uid){
    var item=DI_ITEMS[uid];
    var resultado=mapa[item.codigo];

    if(!resultado){
      item.consultado=false;
      item.error="No se recibió respuesta para este código.";
      diRenderItem_(uid);
      return;
    }

    if(resultado.status!=="OK"){
      item.consultado=false;
      item.error=resultado.message||"No se pudo consultar el código.";
      diRenderItem_(uid);
      return;
    }

    item.descripcion=String(resultado.descripcion||"");
    item.categoria=String(resultado.categoria||"");
    item.bpp=Number(resultado.bpp)||0;

    item.posiciones=diPrepararPosicionesDespacho_(
      (Array.isArray(resultado.posiciones)?resultado.posiciones:[])
        .map(function(posicion){
          var total=Number(posicion.total)||0;

          return Object.assign({},posicion,{
            totalOriginal:total,
            totalFinal:total,
            totalAntesVaciar:null
          });
        })
    );

    item.consultado=true;
    item.error="";

    diRenderItem_(uid);
  });

  diEstado_(
    DI_AGRUPAR_ESTIBAS_DOBLES
      ?"Consulta finalizada. Las estibas dobles se muestran agrupadas."
      :"Consulta finalizada. Las posiciones se muestran individualmente.",
    "success"
  );

  diActualizarBotones_();
}

// Busca en el layout de este dispositivo (sin llamar al servidor). Al guardar, el JSON vuelve a controlar el stock.
async function diBuscarTodosRapido_(codigos,boton){
 try{const dep=diUpperLocal_(diDeposito_());if(['ESCOBAR 2','ESCOBAR2'].includes(dep)&&typeof movRapidoPrecargarIngreso_==='function')await movRapidoPrecargarIngreso_();
  const res=await diBuscarCodigosLocal_(codigos);diAplicarRespuestaBusqueda_(res,boton);
 }catch(e){if(boton){boton.disabled=false;boton.innerText='🔎 Buscar todos';}diEstado_('No hay información local suficiente: '+String(e.message||e),'warning');}
}

async function diReflejarDespachoLocalExacto_(deposito,cambios){try{if(typeof t24LayoutMemoriaDeposito_==="function")await t24LayoutMemoriaDeposito_(deposito);}catch(eT24){console.warn("Despacho: no se pudo validar Layout completo:",eT24);}
  window.DI_LAYOUT_PENDIENTE_RECARGA=true;
  let respaldo=null;
  const restaurar=()=>{
    if(respaldo!==null){
      try{
        dbLayout=JSON.parse(respaldo);
        if(typeof movRapidoReconstruirVacias_==='function')movRapidoReconstruirVacias_(deposito);
        if(typeof t24IEVisualLayoutReflejar_==='function')t24IEVisualLayoutReflejar_(deposito);
      }catch(e){console.error('No se pudo restaurar Layout local de despacho:',e);}
    }
  };
  try{
    if(typeof dbLayout==="undefined"||!dbLayout||
       typeof obtenerDepositoActivo!=="function"||diUpperLocal_(obtenerDepositoActivo())!==diUpperLocal_(deposito))return false;
    if(typeof guardarLayoutLocalDeposito!=="function")throw new Error("Persistencia local no disponible");
    respaldo=JSON.stringify(dbLayout);
    var acciones=[],usados={};
    (cambios||[]).forEach(function(c){
      var lista=dbLayout[c.nave]&&dbLayout[c.nave][c.pasillo]&&dbLayout[c.nave][c.pasillo][c.posicion];
      if(!Array.isArray(lista))throw Error("Sin posición local para sincronizar");
      var id=String(c.idLineaLayout||"").trim(),fila=Number(c.fila)||0;
      if(!id&&fila<=0)throw Error("Línea sin identidad");
      var coinciden=[];
      lista.forEach(function(x,i){
        if((id&&String(x.idLineaLayout||"").trim()===id)||(!id&&fila>0&&Number(x.filaFrescura||x.fila_json||0)===fila))coinciden.push(i);
      });
      if(coinciden.length!==1)throw Error("Línea no identificada unívocamente");
      var indice=coinciden[0],x=lista[indice],identidad=[c.nave,c.pasillo,c.posicion,indice].join("|");
      if(usados[identidad])throw Error("Línea duplicada");
      usados[identidad]=true;
      if(String(x.codigo||"").trim()!==String(c.codigo||"").trim())throw Error("Código local distinto");
      var firmaFecha=function(v){var s=String(v||'').trim(),m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);if(m)return(m[3].length===2?'20'+m[3]:m[3])+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);return m?m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0'):s;};
      if(!c.vencimiento||firmaFecha(x.vencimiento)!==firmaFecha(c.vencimiento))throw Error('Vencimiento local distinto');
      var actual=Number(x.totalBultos);
      if(!isFinite(actual))actual=(Number(x.cantPallets)||0)*(Number(x.cantPorPallet)||Number(c.bpp)||0)+(Number(x.bultos)||0);
      // Se descuenta la diferencia preparada; alcanza con que la línea tenga stock suficiente.
      var quitar=Math.round(Number(c.totalOriginal))-Math.round(Number(c.totalFinal));
      if(!(quitar>0))throw Error("Cantidad a despachar inválida");
      if(Math.round(actual)<quitar)throw Error("Stock local insuficiente");
      acciones.push({lista:lista,indice:indice,linea:x,total:Math.round(actual)-quitar,bpp:Number(c.bpp)||0});
    });
    acciones.sort(function(a,b){return a.lista===b.lista?b.indice-a.indice:0;});
    acciones.forEach(function(a){
      if(a.total===0)a.lista.splice(a.indice,1);
      else{
        a.linea.totalBultos=a.total;
        if(a.bpp>0){a.linea.cantPallets=Math.floor(a.total/a.bpp);a.linea.bultos=a.total%a.bpp;}
      }
    });
    if(typeof movRapidoReconstruirVacias_==="function")movRapidoReconstruirVacias_(deposito);

    if(typeof guardarLayoutLocalDeposito!=="function")
      throw new Error("Persistencia local no disponible");
    let ok=false;
    for(let intento=0;intento<2&&!ok;intento++){
      try{
        ok=(await Promise.resolve(guardarLayoutLocalDeposito(dbLayout,deposito)))===true;
      }catch(e){
        console.warn('Despacho: intento '+(intento+1)+' de persistencia local fallido',e);
      }
    }
    window.DI_LAYOUT_PENDIENTE_RECARGA=!ok;
    if(!ok){
      restaurar();
      console.warn('DT preservada localmente. Layout pendiente de reconciliación con JSON; no repetir el descuento.');
    }else if(typeof t24IEVisualLayoutReflejar_==='function'){
      t24IEVisualLayoutReflejar_(deposito);
    }
    return ok;
  }catch(e){
    window.DI_LAYOUT_PENDIENTE_RECARGA=true;
    restaurar();
    console.warn('DT conservada localmente; layout pendiente de recuperar',e);
    return false;
  }
}

/* =========================================================
   BÚSQUEDA GENERAL
========================================================= */

async function diBuscarCodigoEnter_(input) {
  if (
    DI_GUARDANDO ||
    !input
  ) {
    return;
  }

  const tarjeta =
    input.closest(
      "[data-di-item='1']"
    );

  if (!tarjeta) {
    return;
  }

  const uid =
    tarjeta.dataset.diUid;

  const item =
    DI_ITEMS[uid];

  if (!item) {
    return;
  }

  const codigo =
    String(
      input.value || ""
    ).trim();

  if (!codigo) {
    movT24AvisoIE_(
      "Ingresá un código."
    );

    input.focus();
    return;
  }

  const tarjetas =
    Array.from(
      document.querySelectorAll(
        "#diContenedorItems [data-di-item='1']"
      )
    );

  for (
    let i = 0;
    i < tarjetas.length;
    i++
  ) {
    const otraTarjeta =
      tarjetas[i];

    if (
      otraTarjeta === tarjeta
    ) {
      continue;
    }

    const otroInput =
      otraTarjeta.querySelector(
        ".di-codigo"
      );

    const otroCodigo =
      String(
        otroInput
          ? otroInput.value
          : ""
      ).trim();

    if (
      otroCodigo &&
      otroCodigo === codigo
    ) {
      movT24AvisoIE_(
        "El código " +
        codigo +
        " está repetido."
      );

      input.focus();
      return;
    }
  }

  if (
    diItemTieneCambios_(item) &&
    String(
      item.codigo || ""
    ).trim() !== codigo
  ) {
    if (
      !await movT24ConfirmarIE_(
        "Este código tiene cantidades preparadas.\n\n" +
        "Cambiar el código descartará solamente esas cantidades.\n\n" +
        "¿Continuar?"
      )
    ) {
      input.value =
        item.codigo || "";

      return;
    }
  }

  item.codigo =
    codigo;

  item.consultado =
    false;

  item.error =
    "";

  item.posiciones =
    [];

  const descripcion =
    tarjeta.querySelector(
      ".di-descripcion"
    );

  const posiciones =
    tarjeta.querySelector(
      ".di-posiciones"
    );

  if (descripcion) {
    descripcion.innerHTML =
      "⏳ Consultando...";
  }

  if (posiciones) {
    posiciones.innerHTML =
      "";
  }

  try {
    let res =
      null;

    try {
      if(["ESCOBAR 2","ESCOBAR2"].indexOf(diUpperLocal_(diDeposito_()))>=0){

        if(typeof movRapidoPrecargarIngreso_==="function")
          await movRapidoPrecargarIngreso_(false);
        var metaEnter=typeof movRapidoMetaLocal_==="function"
          ?movRapidoMetaLocal_(diDeposito_()):null;
        if(!metaEnter||!metaEnter.catalogo||!Array.isArray(metaEnter.catalogo.naves))
          throw new Error("Falta el catálogo físico de Escobar II. No se preparó el despacho.");
      }
      res = await diBuscarCodigosLocal_([codigo]);

    } catch (errorLocal) {
      const motivo =
        String(
          errorLocal &&
          errorLocal.message
            ? errorLocal.message
            : errorLocal
        );

      if (
        motivo !==
          "LAYOUT_LOCAL_NO_DISPONIBLE" &&
        motivo !==
          "MAESTRO_LOCAL_INCOMPLETO"
      ) {
        throw errorLocal;
      }

      throw errorLocal;
    }

    if (
      !res ||
      res.status !== "OK"
    ) {
      item.consultado =
        false;

      item.error =
        res && res.message
          ? res.message
          : "No se pudo consultar el código.";

      diRenderItem_(
        uid
      );

      diActualizarBotones_();
      return;
    }

    const resultados =
      Array.isArray(
        res.resultados
      )
        ? res.resultados
        : [];

    const resultado =
      resultados.find(
        function(r) {
          return String(
            r &&
            r.codigo !== undefined
              ? r.codigo
              : ""
          ).trim() === codigo;
        }
      );

    if (!resultado) {
      item.consultado =
        false;

      item.error =
        "No se recibió respuesta para el código " +
        codigo +
        ".";

      diRenderItem_(
        uid
      );

      diActualizarBotones_();
      return;
    }

    if (
      resultado.status !== "OK"
    ) {
      item.consultado =
        false;

      item.error =
        resultado.message ||
        "No se pudo consultar el código.";

      diRenderItem_(
        uid
      );

      diActualizarBotones_();
      return;
    }

    item.descripcion =
      String(
        resultado.descripcion || ""
      );

    item.categoria =
      String(
        resultado.categoria || ""
      );

    item.bpp =
      Number(
        resultado.bpp
      ) || 0;

    item.posiciones =
      diPrepararPosicionesDespacho_(
        (
          Array.isArray(
            resultado.posiciones
          )
            ? resultado.posiciones
            : []
        ).map(
          function(posicion) {
            const total =
              Number(
                posicion.total
              ) || 0;

            return Object.assign(
              {},
              posicion,
              {
                totalOriginal:
                  total,

                totalFinal:
                  total,

                totalAntesVaciar:
                  null
              }
            );
          }
        )
      );

    item.consultado =
      true;

    item.error =
      "";

    diRenderItem_(
      uid
    );

    diEstado_(
      "Código " +
      codigo +
      " agregado sin modificar las cantidades ya preparadas.",
      "success"
    );

    diActualizarBotones_();

  } catch (error) {
    item.consultado =
      false;

    item.error =
      "Error buscando código: " +
      (
        error &&
        error.message
          ? error.message
          : error
      );

    diRenderItem_(
      uid
    );

    diActualizarBotones_();
  }
}

async function diBuscarTodos() {
  if (DI_GUARDANDO) {
    return;
  }

  if (
    diHayCambios_() &&
    !await movT24ConfirmarIE_(
      "Volver a buscar descartará las modificaciones preparadas.\n\n¿Continuar?"
    )
  ) {
    return;
  }

  const tarjetas =
    Array.from(
      document.querySelectorAll(
        "#diContenedorItems [data-di-item='1']"
      )
    );

  const codigos = [];
  const vistos = {};

  for (
    let i = 0;
    i < tarjetas.length;
    i++
  ) {
    const tarjeta =
      tarjetas[i];

    const uid =
      tarjeta.dataset.diUid;

    const input =
      tarjeta.querySelector(
        ".di-codigo"
      );

    const codigo =
      String(
        input ? input.value : ""
      ).trim();

    if (!codigo) {
      movT24AvisoIE_(
        "Completá todos los códigos o quitá las tarjetas vacías."
      );

      if (input) {
        input.focus();
      }

      return;
    }

    if (vistos[codigo]) {
      movT24AvisoIE_(
        "El código " +
        codigo +
        " está repetido."
      );

      if (input) {
        input.focus();
      }

      return;
    }

    vistos[codigo] =
      true;

    codigos.push(
      codigo
    );

    DI_ITEMS[uid].codigo =
      codigo;

    DI_ITEMS[uid].consultado =
      false;

    DI_ITEMS[uid].error =
      "";

    DI_ITEMS[uid].posiciones =
      [];

    const descripcion =
      tarjeta.querySelector(
        ".di-descripcion"
      );

    const posiciones =
      tarjeta.querySelector(
        ".di-posiciones"
      );

    if (descripcion) {
      descripcion.innerHTML =
        "⏳ Consultando...";
    }

    if (posiciones) {
      posiciones.innerHTML =
        "";
    }
  }

  if (!codigos.length) {
    movT24AvisoIE_(
      "Agregá al menos un código."
    );

    return;
  }

  const boton =
    document.getElementById(
      "diBtnBuscarTodos"
    );

  if (boton) {
    boton.disabled =
      true;

    boton.innerText =
      "⏳ Buscando...";
  }
  diBuscarTodosRapido_(codigos,boton);
}

