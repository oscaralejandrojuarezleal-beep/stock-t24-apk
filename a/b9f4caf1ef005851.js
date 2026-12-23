
// frescura-layout-sincronizacion — funciones de frescura-layout (origen: Frescura). Sin cambios de lógica.
function layoutRevisionLocalKey_(
  deposito
) {
  return (
    "T24_LAYOUT_REVISION|" +
    String(
      deposito || ""
    ).trim()
  );
}

function layoutLeerRevisionLocal_(
  deposito
) {
  const dep =
    String(
      deposito || ""
    ).trim();

  try {
    const revisionSesion =
      Number(
        T24_LAYOUT_REVISION_SESION_[
          dep
        ]
      ) || 0;

    if (revisionSesion) {
      return revisionSesion;
    }

    return (
      Number(
        localStorage.getItem(
          layoutRevisionLocalKey_(
            dep
          )
        )
      ) || 0
    );

  } catch (e) {
    return 0;
  }
}

function layoutMarcarRevisionSesion_(
  deposito,
  revision
) {
  const dep =
    String(
      deposito || ""
    ).trim();

  if (!dep) {
    return;
  }

  T24_LAYOUT_REVISION_SESION_[
    dep
  ] =
    Number(revision) || 0;
}

function layoutGuardarRevisionLocal_(
  deposito,
  revision
) {
  const dep =
    String(
      deposito || ""
    ).trim();

  const rev =
    Number(revision) || 0;

  layoutMarcarRevisionSesion_(
    dep,
    rev
  );

  try {
    localStorage.setItem(
      layoutRevisionLocalKey_(
        dep
      ),
      String(rev)
    );

  } catch (e) {}
}

function layoutHayModalAbierto_() {
  return !!document.querySelector(
    "#modalFormPosicion.show, " +
    "#modalMoverEstiba.show"
  );
}

async function layoutTienePendientesLocales_(
  deposito
) {
  // Mantener el Layout provisional hasta que el JSON confirme el movimiento físico.
  // Los controles y ediciones (sin stock) no detienen las revisiones remotas.
  try {
    const depIE=String(deposito||'').trim().toUpperCase();
    const brutoIE=localStorage.getItem('T24_IE_OPERATIVO_V1_'+depIE);
    const dbIE=brutoIE?JSON.parse(brutoIE):null;
    if((dbIE?.eventos||[]).some(e=>e&&e.stock&&e.stockEstado==='PENDIENTE'&&(e.estado==='SOLO_LOCAL'||e.estado==='CONFIRMADO_JSON')))return true;
  } catch(e) { console.warn('Pendientes de stock T24: no se pudo leer el estado local',e);return true; }
  if (
    typeof leerPendientesLocales !==
      "function"
  ) {
    return false;
  }

  try {
    const lista =
      await leerPendientesLocales();

    const dep =
      String(
        deposito || ""
      )
        .trim()
        .toUpperCase();

    return (
      lista || []
    ).some(
      function(p) {
        const tipo =
          String(
            p &&
            p.tipo ||
            ""
          )
            .trim()
            .toUpperCase();

        const estado =
          String(
            p &&
            p.estado ||
            "PENDIENTE"
          )
            .trim()
            .toUpperCase();



        const depP =
          String(
            p &&
            p.datos &&
            p.datos.deposito ||
            ""
          )
            .trim()
            .toUpperCase();

        return (
          (
            tipo ===
              "GUARDAR_POSICION" ||
            tipo ===
              "MOVER_POSICION" ||
            tipo ===
              "ELIMINAR_POSICION"
          ) &&
          estado !== "ERROR_SYNC" &&
          depP === dep
        );
      }
    );

  } catch (e) {
    console.warn(
      "No se pudo comprobar pendientes locales del Layout:",
      e
    );
    return true;
  }
}

// Cuando cambia la revisión del layout en el servidor:
//  - si otra pestaña de este dispositivo ya la bajó, se lee de la base local (sin servidor);
//  - si no, una sola pestaña pide al servidor SOLO las posiciones que cambiaron (o el layout completo si hace falta).
// Mientras haya movimientos propios sin confirmar en el JSON no se refresca (se mantiene el layout provisional).
async function layoutAplicarRevisionGlobal_(revisionServidor){
 const deposito=typeof depositoFrescuraActivo==="function"?depositoFrescuraActivo():"";
 revisionServidor=Number(revisionServidor)||0;
 if(!deposito||!revisionServidor)return;
 const revisionLocal=typeof layoutLeerRevisionLocal_==="function"?Number(layoutLeerRevisionLocal_(deposito))||0:0;
 if(revisionLocal===revisionServidor)return;
 if(T24_LAYOUT_MONITOR_EN_CURSO_[deposito])return;
 if(typeof layoutHayModalAbierto_==="function"&&layoutHayModalAbierto_())return;
 if(typeof layoutTienePendientesLocales_==="function"&&await layoutTienePendientesLocales_(deposito))return;
 // 1) ¿Otra pestaña ya guardó esta revisión? Se toma de la base local.
 let revisionCompartida=0;
 try{revisionCompartida=Number(localStorage.getItem(layoutRevisionLocalKey_(deposito)))||0;}catch(e){}
 if(revisionCompartida===revisionServidor&&typeof leerLayoutLocalDeposito==="function"){
  T24_LAYOUT_MONITOR_EN_CURSO_[deposito]=true;
  try{
   const local=await leerLayoutLocalDeposito(deposito);
   if(local&&(typeof t24LayoutEsValido_!=="function"||t24LayoutEsValido_(local))){
    layoutAplicarDatosGlobal_(deposito,local,revisionServidor,false);
    return;
   }
  }catch(e){console.warn("Layout: no se pudo leer la copia local compartida:",e);}
  finally{delete T24_LAYOUT_MONITOR_EN_CURSO_[deposito];}
 }
 if(typeof estaOperativoOnline==="function"&&!estaOperativoOnline())return;
 // 2) Una sola pestaña descarga; las demás reciben el aviso por el canal y leen la base local.
 const llave="T24_LAYOUT_DESCARGA|"+deposito,ahora=Date.now(),tab=typeof T24_GLOBAL_TAB_ID_!=="undefined"?T24_GLOBAL_TAB_ID_:"";
 try{const otra=JSON.parse(localStorage.getItem(llave)||"null");if(otra&&otra.id!==tab&&Number(otra.exp)>ahora)return;localStorage.setItem(llave,JSON.stringify({id:tab,exp:ahora+30000}));}catch(e){}
 const soltar=function(){try{const x=JSON.parse(localStorage.getItem(llave)||"null");if(x&&x.id===tab)localStorage.removeItem(llave);}catch(e){}};
 // 3) Pedir solo cambios. Layout completo si: no hay base, hay incidencias de stock locales o pasaron 12 h del último completo.
 let desde=revisionLocal;
 try{
  const ultimoCompleto=Number(localStorage.getItem("T24_LAYOUT_ULTIMO_COMPLETO|"+deposito))||0;
  if(Date.now()-ultimoCompleto>12*3600000)desde=0;
  const ie=JSON.parse(localStorage.getItem("T24_IE_OPERATIVO_V1_"+deposito)||"null");
  if((ie&&ie.eventos||[]).some(function(e){const st=String(e&&e.stockEstado||"");return e&&e.stock&&(st==="REQUIERE_CONCILIACION"||st==="ESPERANDO_LAYOUT_LOCAL");}))desde=0;
 }catch(e){desde=0;}
 T24_LAYOUT_MONITOR_EN_CURSO_[deposito]=true;
 const terminar=function(){delete T24_LAYOUT_MONITOR_EN_CURSO_[deposito];soltar();};
 google.script.run.withSuccessHandler(async function(res){
  try{
   if(!res||res.status!=="OK")throw new Error(res&&res.message||"Respuesta inválida del layout.");
   if(typeof layoutHayModalAbierto_==="function"&&layoutHayModalAbierto_()){terminar();return;}
   if(typeof layoutTienePendientesLocales_==="function"&&await layoutTienePendientesLocales_(deposito)){terminar();return;}
   const hasta=Number(res.hasta)||revisionServidor;
   if(res.tipo==="SIN_CAMBIOS"){if(typeof layoutGuardarRevisionLocal_==="function")layoutGuardarRevisionLocal_(deposito,hasta);terminar();return;}
   let data=null;
   if(res.tipo==="CAMBIOS"){
    const base=typeof t24LayoutMemoriaDeposito_==="function"?await t24LayoutMemoriaDeposito_(deposito):null;
    if(!base||(typeof t24LayoutEsValido_==="function"&&!t24LayoutEsValido_(base))){
     // Sin base local completa no se pueden aplicar cambios sueltos: se pide el completo en la próxima revisión.
     if(typeof layoutGuardarRevisionLocal_==="function")layoutGuardarRevisionLocal_(deposito,0);terminar();return;
    }
    data=JSON.parse(JSON.stringify(base));
    let faltaEstructura=false;
    (res.cambios||[]).forEach(function(z){
     if(!z||!z.n||!z.p||!z.u)return;
     if(!data[z.n]||!data[z.n][z.p]){faltaEstructura=true;return;}
     if(!Array.isArray(data[z.n][z.p]._orden))data[z.n][z.p]._orden=[];
     if(data[z.n][z.p]._orden.indexOf(z.u)===-1)data[z.n][z.p]._orden.push(z.u);
     data[z.n][z.p][z.u]=Array.isArray(z.l)?z.l:[];
    });
    if(faltaEstructura){if(typeof layoutGuardarRevisionLocal_==="function")layoutGuardarRevisionLocal_(deposito,0);terminar();return;}
   }else{
    data=res.layout;
    if(typeof t24LayoutEsValido_==="function"&&!t24LayoutEsValido_(data))throw new Error("El servidor devolvió layout vacío.");
    try{localStorage.setItem("T24_LAYOUT_ULTIMO_COMPLETO|"+deposito,String(Date.now()));}catch(e){}
   }
   layoutAplicarDatosGlobal_(deposito,data,hasta,true,terminar);
  }catch(e){terminar();console.warn("No se pudo aplicar Layout global:",e);}
 }).withFailureHandler(function(err){terminar();console.warn("No se pudo descargar Layout global:",err);}).obtenerLayoutCambiosApp({deposito:deposito,desde:desde});
}

// Muestra y guarda un layout ya armado (bajado del servidor o leído de la base local por aviso de otra pestaña).
function layoutAplicarDatosGlobal_(deposito,data,revision,guardar,alTerminar){
 const fin=function(){if(typeof alTerminar==="function")alTerminar();};
 dbLayout=data;
 if(typeof seccionActiva!=="undefined"&&String(seccionActiva)==="frescura"&&typeof depositoFrescuraActivo==="function"&&depositoFrescuraActivo()===deposito&&typeof t24RenderizarLayoutActual_==="function"){const ruta=(typeof layoutRutaActual!=="undefined"&&layoutRutaActual)||(typeof obtenerRutaLayoutGuardada_==="function"&&obtenerRutaLayoutGuardada_())||{nivel:"NAVES",nave:"",pasillo:""};t24RenderizarLayoutActual_(ruta);}
 const despues=function(){
  if(typeof layoutGuardarRevisionLocal_==="function")layoutGuardarRevisionLocal_(deposito,revision);
  if(guardar&&typeof t24GlobalPublicar_==="function")try{t24GlobalPublicar_({tipo:"LAYOUT_LOCAL",deposito:deposito,revision:revision});}catch(e){}
  if(typeof seccionActiva!=="undefined"&&String(seccionActiva)==="busqueda-stock"&&typeof busquedaStockCargarDesdeLocal_==="function")Promise.resolve(busquedaStockCargarDesdeLocal_()).catch(function(e){console.warn("No se pudo refrescar Búsqueda Stock local:",e);});else{if(typeof BS_DATOS!=="undefined")BS_DATOS=[];if(typeof BS_POR_CODIGO_!=="undefined")BS_POR_CODIGO_={};if(typeof BS_INICIALIZADO!=="undefined")BS_INICIALIZADO=false;}
  if(typeof t24InvalidarReporteFrescuraLocal_==="function")t24InvalidarReporteFrescuraLocal_(deposito);
  const t24PostLayout_=function(){if(typeof window.movMapaAplicarLayoutGlobal_==="function")try{window.movMapaAplicarLayoutGlobal_(data,deposito);}catch(e){console.warn("No se pudo refrescar Mapa de Estibas con Layout global:",e);}if(typeof movRapidoReconstruirVacias_==="function")try{movRapidoReconstruirVacias_(deposito);}catch(e){console.warn("No se pudieron reconstruir posiciones vacías locales:",e);}if(typeof logisticaPrecargarEstructuraDesdeLayouts_==="function")Promise.resolve(logisticaPrecargarEstructuraDesdeLayouts_()).catch(function(e){console.warn("No se pudo renovar estructura local de Ingresos:",e);});};
  if(typeof t24EjecutarEnReposo_==="function")t24EjecutarEnReposo_(t24PostLayout_,700);else setTimeout(t24PostLayout_,700);
 };
 if(!guardar){despues();fin();return;}
 setTimeout(function(){
  if(typeof guardarLayoutLocalDeposito!=="function"){despues();fin();return;}
  Promise.resolve(guardarLayoutLocalDeposito(data,deposito,{sinAviso:true})).then(function(ok){if(ok===false)console.warn("Layout global mostrado; la copia local completa se protegió y no se reemplazó.");despues();}).catch(function(e){console.warn("Layout global mostrado pero no persistido:",e);}).finally(fin);
 },30);
}

// Aviso de otra pestaña de este dispositivo: guardó el layout local (movimiento propio o revisión bajada).
// Se recarga desde la base local, sin llamar al servidor.
async function layoutRecargarPorAvisoLocal_(msg,intento){
 const deposito=typeof depositoFrescuraActivo==="function"?depositoFrescuraActivo():"";
 if(!deposito||String(msg&&msg.deposito||"").trim().toUpperCase()!==deposito)return;
 if(typeof layoutHayModalAbierto_==="function"&&layoutHayModalAbierto_()){if((intento||0)<20)setTimeout(function(){layoutRecargarPorAvisoLocal_(msg,(intento||0)+1);},3000);return;}
 if(typeof leerLayoutLocalDeposito!=="function")return;
 try{
  const local=await leerLayoutLocalDeposito(deposito);
  if(!local||(typeof t24LayoutEsValido_==="function"&&!t24LayoutEsValido_(local)))return;
  dbLayout=local;
  if(Number(msg.revision)>0&&typeof layoutMarcarRevisionSesion_==="function")layoutMarcarRevisionSesion_(deposito,Number(msg.revision));
  if(typeof movRapidoReconstruirVacias_==="function")try{movRapidoReconstruirVacias_(deposito);}catch(e){}
  if(typeof t24IEVisualLayoutReflejar_==="function")t24IEVisualLayoutReflejar_(deposito);
 }catch(e){console.warn("Layout: no se pudo recargar por aviso de otra pestaña:",e);}
}

function layoutIniciarMonitorColaborativo_(){if(T24_LAYOUT_MONITOR_TIMER_){try{clearInterval(T24_LAYOUT_MONITOR_TIMER_);}catch(e){}T24_LAYOUT_MONITOR_TIMER_=null;}if(typeof t24GlobalForzar_==="function")setTimeout(t24GlobalForzar_,100);}

function layoutProgramarPersistenciaLocal_(
  deposito,
  layout
) {
  deposito =
    String(
      deposito || ""
    ).trim();

  if (!deposito) {
    return;
  }

  clearTimeout(
    T24_LAYOUT_PERSIST_TIMER_[
      deposito
    ]
  );

  /*
   * La operación ya quedó protegida en "pendientes".
   * El snapshot grande del layout se escribe después
   * para no frenar la pantalla del operario.
   *
   * Además, varios cambios seguidos se agrupan en
   * una sola escritura.
   */
  T24_LAYOUT_PERSIST_TIMER_[
    deposito
  ] =
    setTimeout(
      function() {

        if (
          typeof guardarLayoutLocalDeposito !==
            "function"
        ) {
          return;
        }

        Promise.resolve(
          guardarLayoutLocalDeposito(
            layout,
            deposito
          )
        ).catch(
          function(error) {
            console.warn(
              "No se pudo persistir snapshot local de Layout:",
              error
            );
          }
        );

      },
      1200
    );
}

function layoutAplicarGuardadoLocalRapido_(
  datos
) {
  datos =
    datos || {};

  const nave =
    String(
      datos.nave || ""
    );

  const pasillo =
    String(
      datos.pasillo || ""
    );

  const posicion =
    String(
      datos.posicion || ""
    );

  const deposito =
    String(
      datos.deposito || ""
    );

  const palletsCalc =
    datos.cantPallets === ""
      ? 0
      : Number(
          datos.cantPallets
        ) || 0;

  const bultosCalc =
    datos.bultos === ""
      ? 0
      : Number(
          datos.bultos
        ) || 0;

  const bpp =
    Number(
      datos.cantPorPallet
    ) || 0;

  if (!dbLayout[nave]) {
    dbLayout[nave] = {};
  }

  if (
    !dbLayout[nave][pasillo]
  ) {
    dbLayout[nave][pasillo] = {
      _orden: []
    };
  }

  if (
    !Array.isArray(
      dbLayout[nave][pasillo]
        ._orden
    )
  ) {
    dbLayout[nave][pasillo]
      ._orden = [];
  }

  if (
    !dbLayout[nave][pasillo][
      posicion
    ]
  ) {
    dbLayout[nave][pasillo][
      posicion
    ] = [];
  }

  if (
    !dbLayout[nave][pasillo]
      ._orden.includes(
        posicion
      )
  ) {
    dbLayout[nave][pasillo]
      ._orden.push(
        posicion
      );
  }

  dbLayout[nave][pasillo][
    posicion
  ] =
    dbLayout[nave][pasillo][
      posicion
    ].filter(
      function(art) {
        return !esMismoItemLayoutCliente_(
          art,
          datos
        );
      }
    );

  dbLayout[nave][pasillo][
    posicion
  ].push({
        filaFrescura:
      datos.filaFrescura || "",

    idLocalLayout:
      datos.idLocalLayout || "",

    idLineaLayout:
      datos.idLineaLayout || "",

    codigo:
      datos.codigo,

    descripcion:
      datos.descripcion,

    vencimiento:
      datos.vencimiento,

    vencimientoClave:
      normalizarVencimientoLayoutCliente_(
        datos.vencimiento
      ),

    lote:
      String(
        datos.lote || ""
      ).trim(),

    cantPorPallet:
      datos.cantPorPallet,

    cantPallets:
      datos.cantPallets,

    bultos:
      datos.bultos,

    totalBultos:
      Math.round(
        palletsCalc *
        bpp +
        bultosCalc
      ),

    categoria:
      datos.categoria,

    rotulo:
      datos.rotulo,

    bloqueado:
      datos.bloqueado
  });

  layoutProgramarPersistenciaLocal_(
    deposito,
    dbLayout
  );
}

