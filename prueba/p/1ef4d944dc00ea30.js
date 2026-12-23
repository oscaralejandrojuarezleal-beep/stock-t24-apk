
var DI_ITEMS = {};

var DI_SECUENCIA = 0;

var DI_TIPO_ACTUAL = "DESPACHO";

var DI_INICIALIZADO = false;

var DI_GUARDANDO = false;

function diNormLocal_(v){return String(v===null||v===undefined?"":v).trim();}

function diUpperLocal_(v){return diNormLocal_(v).toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");}

function diPosicionOperativaLocal_(posicion){var t=diUpperLocal_(posicion);return!!t&&t!=="-"&&t.indexOf("DERRAME")<0&&t.indexOf("BUFFER")<0&&t.indexOf("ZONA_X")<0;}

function diBloqueadoLocal_(v){return diUpperLocal_(v)==="SI";}

function diCompararNaturalLocal_(a,b){var A=String(a||"").toUpperCase().match(/\d+|\D+/g)||[],B=String(b||"").toUpperCase().match(/\d+|\D+/g)||[],n=Math.max(A.length,B.length);for(var i=0;i<n;i++){if(A[i]===undefined)return-1;if(B[i]===undefined)return 1;var na=/^\d+$/.test(A[i]),nb=/^\d+$/.test(B[i]);if(na&&nb){var d=Number(A[i])-Number(B[i]);if(d)return d;}else if(A[i]!==B[i])return A[i]<B[i]?-1:1;}return 0;}

/*
 * ============================================================
 * DESPACHO - AGRUPACIÓN TEMPORAL DE ESTIBAS DOBLES
 * ============================================================
 *
 * ACTUAL:
 * true = Despacho toma las asociaciones físicas ya existentes
 *        en CONFIG_POSICIONES_LAYOUT / Mapa de Estibas.
 *        Ejemplo: A1 + A2 pueden mostrarse como una sola unidad.
 *
 * FUTURO:
 * Cuando el layout físico cambie y A1+A2 pasen a ser una única
 * posición real A1 con su capacidad completa, cambiar SOLAMENTE:
 *
 * DI_AGRUPAR_ESTIBAS_DOBLES = false;
 *
 * Con false:
 * - deja de juntar parejas;
 * - cada posición vuelve a trabajar individualmente;
 * - NO modifica históricos;
 * - NO modifica Layout;
 * - NO hay que borrar estas funciones.
 *
 * Mantener estas funciones hasta comprobar completamente
 * el layout futuro.
 * ============================================================
 */
var DI_AGRUPAR_ESTIBAS_DOBLES = false; // 04/11: Escobar sin agrupar estibas (cada posición individual).

function diNumeroPosicionDespacho_(valor){
  var m=String(valor||"").match(/(\d+)(?!.*\d)/);
  return m?Number(m[1])||0:0;
}

function diNaveDespacho_(posicion){
  var deposito=diUpperLocal_(diDeposito_());

 if(deposito==="ESCOBAR 2"||deposito==="ESCOBAR2"){
    var numero=diNumeroPosicionDespacho_(posicion&&posicion.posicion);
    return numero>=96?"2":"1";
  }

  return String(posicion&&posicion.nave||"");
}

function diMostrarGrupo4_(boton,modo){
  var caja=boton.closest('[data-di-grupo4]');
  if(!caja)return;
  var uidCaja=caja.closest('[data-di-uid]'),item=uidCaja&&DI_ITEMS[uidCaja.getAttribute('data-di-uid')];
  if(item&&modo!==3){
    var noVisible=caja.querySelector('[data-di-parte4="'+(modo===1?2:1)+'"]');
    var t=noVisible&&noVisible.querySelector('[data-di-unidad-clave]');
    var k=t&&t.getAttribute('data-di-unidad-clave');
    var u=k&&diConstruirUnidadesDespacho_(item).find(function(x){return x.clave===k;});
    if(u&&u.totalFinal!==u.totalOriginal){
      modo=3;
      diEstado_("El otro grupo tiene mercadería preparada. Se mantienen ambos visibles para evitar un despacho oculto.","warning");
    }
  }
  caja.querySelectorAll('[data-di-parte4]').forEach(function(parte){
    parte.style.display=(modo===3||Number(parte.getAttribute('data-di-parte4'))===modo)?'':'none';
  });
  caja.querySelectorAll('.btn-group button').forEach(function(b,i){
    b.classList.toggle('btn-primary',i===modo-1);
    b.classList.toggle('btn-outline-primary',i!==modo-1);
  });
  diActualizarResumenGrupo4_(caja);
}

function diActualizarResumenGrupo4_(caja){
  if(!caja)return;
  var partes=caja.querySelectorAll('[data-di-parte4]');
  var uidCaja=caja.closest('[data-di-uid]');
  var uid=uidCaja?uidCaja.getAttribute('data-di-uid'):'';
  var item=DI_ITEMS[uid];
  if(!item)return;
  var unidades=diConstruirUnidadesDespacho_(item),sumas=[0,0];
  partes.forEach(function(parte,i){
    var tarjeta=parte.querySelector('[data-di-unidad-clave]');
    if(!tarjeta)return;
    var clave=tarjeta.getAttribute('data-di-unidad-clave');
    var u=unidades.find(function(x){return String(x.clave)===clave;});
    if(u)sumas[i]=Math.max(0,(Number(u.totalOriginal)||0)-(Number(u.totalFinal)||0));
  });
  var salida=caja.querySelector('[data-di-resumen4]');
  if(salida){
    salida.textContent='Preparado: Primera '+diCantidadTexto_(sumas[0],item.bpp)+
      ' · Segunda '+diCantidadTexto_(sumas[1],item.bpp)+
      ' · Total '+diCantidadTexto_(sumas[0]+sumas[1],item.bpp);
    salida.classList.toggle('text-danger',sumas[0]+sumas[1]>0);
  }
}

function diLeerMaestroLocal_(){try{var txt=localStorage.getItem("baseDatosMaestro")||"{}";if(diLeerMaestroLocal_._txt===txt&&diLeerMaestroLocal_._cache)return diLeerMaestroLocal_._cache;var x=JSON.parse(txt);if(!x||typeof x!=="object")x={};diLeerMaestroLocal_._txt=txt;diLeerMaestroLocal_._cache=x;return x;}catch(e){console.warn("No se pudo leer BASE DATOS local para Despacho:",e);return{};}}

/* =========================================================
   INICIALIZACIÓN
========================================================= */

function despachoIngresoInicializar() {
  diActualizarDepositoVisual_();
  diActualizarBotonesTipo_();

  const contenedor =
    document.getElementById(
      "diContenedorItems"
    );

  if (
    contenedor &&
    !contenedor.querySelector(
      "[data-di-item='1']"
    )
  ) {
    diAgregarItem();
  }

  DI_INICIALIZADO = true;
  diActualizarBotones_();
}

function diActualizarDepositoVisual_() {
  const visual =
    document.getElementById(
      "diDepositoVisual"
    );

  if (visual) {
    visual.textContent =
      diDeposito_() ||
      "SIN DEPÓSITO";
  }
}

function diActualizarBotonesTipo_() {
  DI_TIPO_ACTUAL =
    "DESPACHO";

  const ayuda =
    document.getElementById(
      "diAyudaTipo"
    );

  if (ayuda) {
    ayuda.className =
      "alert alert-danger small py-2 mt-3 mb-0";

    ayuda.textContent =
"Ingresá los pallets a despachar. La pantalla mostrará cuánto se carga y cuánto queda."
  }
}

/* =========================================================
   TARJETAS DE CÓDIGOS
========================================================= */

function diAgregarItem() {
  const contenedor =
    document.getElementById(
      "diContenedorItems"
    );

  const plantilla =
    document.getElementById(
      "diPlantillaItem"
    );

  if (
    !contenedor ||
    !plantilla
  ) {
    return;
  }

  DI_SECUENCIA++;

  const uid =
    "DI_" +
    Date.now() +
    "_" +
    DI_SECUENCIA;

  const envoltorio =
    document.createElement("div");

  envoltorio.innerHTML =
    plantilla.innerHTML;

  const tarjeta =
    envoltorio.querySelector(
      "[data-di-item='1']"
    );

  tarjeta.dataset.diUid =
    uid;

  contenedor.appendChild(
    tarjeta
  );

  DI_ITEMS[uid] = {
    uid: uid,
    codigo: "",
    descripcion: "",
    categoria: "",
    bpp: 0,
    posiciones: [],
    consultado: false,
    error: ""
  };

  diControlarEliminar_();
  diActualizarBotones_();

const input=tarjeta.querySelector(".di-codigo");if(input){try{input.focus({preventScroll:true});}catch(e){input.focus();}}
}

async function diEliminarItem(boton) {
  const tarjeta =
    boton.closest(
      "[data-di-item='1']"
    );

  if (!tarjeta) {
    return;
  }

  const uid =
    tarjeta.dataset.diUid;

  const item =
    DI_ITEMS[uid];

  if (
    item &&
    diItemTieneCambios_(item) &&
    !await movT24ConfirmarIE_(
      "Este código tiene posiciones modificadas. ¿Quitar igualmente?"
    )
  ) {
    return;
  }

  delete DI_ITEMS[uid];
  tarjeta.remove();

  if (
    !document.querySelector(
      "#diContenedorItems [data-di-item='1']"
    )
  ) {
    diAgregarItem();
  }

  diControlarEliminar_();
  diActualizarBotones_();
}

function diControlarEliminar_() {
  const tarjetas =
    document.querySelectorAll(
      "#diContenedorItems [data-di-item='1']"
    );

  tarjetas.forEach(
    function(tarjeta) {
      const boton =
        tarjeta.querySelector(
          ".di-btn-eliminar"
        );

      if (boton) {
        boton.classList.toggle(
          "d-none",
          tarjetas.length <= 1
        );
      }
    }
  );
}

function diRenderItem_(uid) {
  const item =
    DI_ITEMS[uid];

  const tarjeta =
    document.querySelector(
      '[data-di-uid="' +
      diEscSelector_(uid) +
      '"]'
    );

  if (
    !item ||
    !tarjeta
  ) {
    return;
  }

  const descripcion =
    tarjeta.querySelector(
      ".di-descripcion"
    );

  const contenedor =
    tarjeta.querySelector(
      ".di-posiciones"
    );

  if (
    !descripcion ||
    !contenedor
  ) {
    return;
  }

  if (item.error) {
    descripcion.innerHTML =
      '<span class="text-danger fw-bold">' +
      diEsc_(
        item.error
      ) +
      "</span>";

    contenedor.innerHTML =
      "";

    return;
  }

  if (!item.consultado) {
    descripcion.innerHTML =
      "Ingresá el código.";

    contenedor.innerHTML =
      "";

    return;
  }

  descripcion.innerHTML =
    '<div class="fw-bold text-dark">' +
      "📦 " +
      diEsc_(item.codigo) +
      " — " +
      diEsc_(item.descripcion) +
    "</div>" +

    '<div class="text-muted mt-1">' +
      "Bultos por pallet: " +
      diNumeroTexto_(
        item.bpp
      ) +
      (
        item.categoria
          ? " · " +
            diEsc_(
              item.categoria
            )
          : ""
      ) +
    "</div>";

  if (
    !item.posiciones.length
  ) {
    contenedor.innerHTML =
      '<div class="alert alert-warning small mb-0">' +
        "El código no tiene posiciones con stock en este depósito." +
      "</div>";

    return;
  }
  const unidades =
    diConstruirUnidadesDespacho_(
      item
    );

  const grupos = {};

  unidades.forEach(function(unidad){
    const claveMes =
      diClaveMes_(
        unidad.vencimientoClave,
        unidad.vencimiento
      );

    const clave =
      claveMes +
      "|NAVE|" +
      String(
        unidad.naveDespacho ||
        unidad.naveReal ||
        ""
      );

    if(!grupos[clave]){
      grupos[clave]={
        clave:clave,
        etiqueta:
          diEtiquetaMes_(
            unidad.vencimientoClave,
            unidad.vencimiento
          )+
          " · Nave "+
          (
            unidad.naveDespacho ||
            unidad.naveReal ||
            "-"
          ),
        unidades:[]
      };
    }

    grupos[clave].unidades.push(
      unidad
    );
  });

  const listaGrupos =
    Object.keys(grupos)
      .map(function(k){
        return grupos[k];
      });

  let html = "";

  listaGrupos.forEach(
    function(grupo,indiceGrupo){

      html +=
        '<details class="di-mes"' +
          (
            indiceGrupo===0
              ?" open"
              :""
          ) +
        ">" +

          "<summary>" +
            diEsc_(grupo.etiqueta) +
            " · " +
            grupo.unidades.length +
            (
              grupo.unidades.length===1
                ?" unidad"
                :" unidades"
            ) +
          "</summary>" +

          '<div class="di-mes-contenido">';

      html += diHtmlUnidadesEscobar4_(item,grupo.unidades);

      html +=
          "</div>" +
        "</details>";
    }
  );

  contenedor.innerHTML =
    html;

  unidades.forEach(
    function(unidad){
      diActualizarUnidadDespachoVisual_(
        uid,
        unidad.clave
      );
    }
  );
}

/* =========================================================
   CAMBIOS Y SOLICITUD
========================================================= */

function diItemTieneCambios_(
  item
) {
  return (
    item &&
    Array.isArray(
      item.posiciones
    ) &&
    item.posiciones.some(
      function(posicion) {
        return (
          Number(
            posicion.totalFinal
          ) !==
          Number(
            posicion.totalOriginal
          )
        );
      }
    )
  );
}

function diHayCambios_() {
  return Object.keys(
    DI_ITEMS
  ).some(
    function(uid) {
      return diItemTieneCambios_(
        DI_ITEMS[uid]
      );
    }
  );
}

function diObtenerCambios_() {
  const cambios = [];

  Object.keys(
    DI_ITEMS
  ).forEach(
    function(uid) {
      const item =
        DI_ITEMS[uid];

      (
        item.posiciones || []
      ).forEach(
        function(posicion) {
          const original =
            Number(
              posicion.totalOriginal
            ) || 0;

          const final =
            Number(
              posicion.totalFinal
            ) || 0;

          if (
            original === final
          ) {
            return;
          }

          cambios.push({
            codigo:
              item.codigo,

            descripcion:
              item.descripcion,

            bpp:
              item.bpp,

            fila:
              posicion.fila,

            idLineaLayout:
              posicion.idLineaLayout ||
              "",

            idPosicionLayout:
              posicion.idPosicionLayout ||
              "",

            nave:
              posicion.nave,

            pasillo:
              posicion.pasillo,

            posicion:
              posicion.posicion,

            vencimiento:
              posicion.vencimiento,

            vencimientoClave:
              posicion.vencimientoClave,

            // 23/12/2026: hay productos que se cargan por lote y no por fecha
            lote:
              posicion.lote || "",

            totalOriginal:
              original,

            totalFinal:
              final
          });
        }
      );
    }
  );
  return cambios;
}

function diSincronizarVistaDespacho_() {
  Object.keys(DI_ITEMS).forEach(function(uid) {
    const item = DI_ITEMS[uid];

    if (
      !item ||
      item.consultado !== true
    ) {
      return;
    }

    diConstruirUnidadesDespacho_(item).forEach(
      function(unidad) {
        diAplicarCantidadUnidadDespacho_(
          uid,
          unidad.clave
        );
      }
    );
  });
}

function diActualizarBotones_() {
  const habilitado =
    diHayCambios_() &&
    !DI_GUARDANDO;

  [
    "diBtnGuardar",
    "diBtnImprimir",
    "diBtnWhatsapp",
    "diBtnPreparar"
  ].forEach(
    function(id) {
      const boton =
        document.getElementById(
          id
        );

      if (boton) {
        boton.disabled =
          !habilitado;
      }
    }
  );

  const buscar =
    document.getElementById(
      "diBtnBuscarTodos"
    );

  if (buscar) {
    buscar.disabled =
      DI_GUARDANDO;
  }

  if (typeof diPortonActualizarVisibilidad_ === "function") {
    diPortonActualizarVisibilidad_();
  }
}

function diEsDispositivoMovil_() {
  const ua =
    String(
      navigator.userAgent ||
      navigator.vendor ||
      ""
    ).toLowerCase();

  return (
    /android|iphone|ipad|ipod|mobile/.test(ua) ||
    (
      navigator.platform === "MacIntel" &&
      navigator.maxTouchPoints > 1
    )
  );
}

function diDTRevisarDuplicada_(silencioso){
 const dep=diUpperLocal_(diDeposito_()),dt=String(document.getElementById('diPlanDt')?.value||'').replace(/\D/g,''),aviso=document.getElementById('diAvisoDT');
 const mapa=new Map();
 if(dt&&typeof t24DTEntradasLocales_==='function')t24DTEntradasLocales_(dt,dep).forEach(x=>mapa.set(String(x.viajeId),x));
 if(dt&&typeof T24_DT_RAPIDO_!=='undefined'&&T24_DT_RAPIDO_.listo===true&&T24_DT_RAPIDO_.deposito===dep)
  (T24_DT_RAPIDO_.indice[dt]||[]).forEach(x=>{if(x?.viajeId)mapa.set(String(x.viajeId),x);});
 const otros=Array.from(mapa.values());
 if(aviso){
  aviso.replaceChildren();aviso.style.color=otros.length?'#b02a37':'#198754';
  if(otros.length){
   aviso.appendChild(document.createTextNode('⚠️ DT ya registrada · '));
   if(otros.length===1&&typeof t24ViajeEditorAbrirViajeId_==='function'){
    const btn=document.createElement('button');btn.type='button';btn.className='btn btn-outline-primary btn-sm';btn.textContent='Abrir DT';
    btn.onclick=()=>t24ViajeEditorAbrirViajeId_(String(otros[0].viajeId),dep,true);
    aviso.appendChild(btn);
   }else aviso.appendChild(document.createTextNode('Revisar histórico'));
  }else if(dt)aviso.textContent='✓ Sin coincidencias locales · verificación final en JSON';
 }
 if(otros.length&&silencioso!==true)diEstado_('La DT '+dt+' ya está registrada. Abrí el viaje existente.','warning');
 return otros.length===0;
}

/* =========================================================
   LIMPIAR
========================================================= */

async function diLimpiarTodo() {
  if (
    (
      diHayCambios_() ||
      Object.keys(
        DI_ITEMS
      ).some(
        function(uid) {
          return (
            DI_ITEMS[uid]
              .codigo ||
            DI_ITEMS[uid]
              .consultado
          );
        }
      )
    ) &&
    !await movT24ConfirmarIE_(
      "¿Limpiar todos los códigos y cambios?"
    )
  ) {
    return;
  }

  DI_ITEMS = {};
  DI_SECUENCIA = 0;

  const contenedor =
    document.getElementById(
      "diContenedorItems"
    );

  if (contenedor) {
    contenedor.innerHTML =
      "";
  }

  diAgregarItem();

  const estado =
    document.getElementById(
      "diEstadoGeneral"
    );

  if (estado) {
    estado.classList.add(
      "d-none"
    );
  }
}

/* =========================================================
   UTILIDADES
========================================================= */

function diDeposito_() {
  return typeof obtenerDepositoActivo ===
    "function"
      ? obtenerDepositoActivo()
      : (
          usuarioActivo &&
          usuarioActivo.deposito
            ? usuarioActivo.deposito
            : "CAMPANA"
        );
}

function diEstado_(
  mensaje,
  tipo
) {
  const elemento =
    document.getElementById(
      "diEstadoGeneral"
    );

  if (!elemento) {
    return;
  }

  elemento.className =
    "alert alert-" +
    (
      tipo ||
      "light"
    ) +
    " border small";

  elemento.textContent =
    mensaje || "";

  elemento.classList.remove(
    "d-none"
  );
}

function diCantidadTexto_(
  total,
  bpp
) {
  total =
    Math.max(
      0,
      Math.round(
        Number(
          total
        ) || 0
      )
    );

  bpp =
    Math.round(
      Number(
        bpp
      ) || 0
    );

  if (bpp <= 0) {
    return (
      diNumeroTexto_(
        total
      ) +
      " bultos"
    );
  }

  const pallets =
    Math.floor(
      total / bpp
    );

  const bultos =
    total % bpp;

  if (
    pallets > 0 &&
    bultos > 0
  ) {
    return (
      pallets +
      (
        pallets === 1
          ? " pallet"
          : " pallets"
      ) +
      " + " +
      bultos +
      (
        bultos === 1
          ? " bulto"
          : " bultos"
      )
    );
  }

  if (pallets > 0) {
    return (
      pallets +
      (
        pallets === 1
          ? " pallet"
          : " pallets"
      )
    );
  }

  return (
    bultos +
    (
      bultos === 1
        ? " bulto"
        : " bultos"
    )
  );
}

function diNumeroTexto_(
  valor
) {
  return Number(
    valor || 0
  ).toLocaleString(
    "es-AR",
    {
      maximumFractionDigits:
        3
    }
  );
}

function diSoloNumeros(
  input
) {
  input.value =
    String(
      input.value || ""
    ).replace(
      /\D/g,
      ""
    );
}

function diEsc_(
  valor
) {
  return String(
    valor === null ||
    valor === undefined
      ? ""
      : valor
  )
    .replace(
      /&/g,
      "&amp;"
    )
    .replace(
      /</g,
      "&lt;"
    )
    .replace(
      />/g,
      "&gt;"
    )
    .replace(
      /"/g,
      "&quot;"
    )
    .replace(
      /'/g,
      "&#039;"
    );
}

function diEscAttr_(
  valor
) {
  return diEsc_(
    valor
  );
}

function diEscJs_(
  valor
) {
  return String(
    valor || ""
  )
    .replace(
      /\\/g,
      "\\\\"
    )
    .replace(
      /'/g,
      "\\'"
    );
}

function diEscSelector_(
  valor
) {
  if (
    window.CSS &&
    typeof CSS.escape ===
      "function"
  ) {
    return CSS.escape(
      String(
        valor || ""
      )
    );
  }

  return String(
    valor || ""
  ).replace(
    /["\\]/g,
    "\\$&"
  );
}

