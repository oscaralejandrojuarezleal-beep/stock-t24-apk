
// frescura-layout-mover-producto — funciones de frescura-layout (origen: Frescura). Sin cambios de lógica.
let modalMoverEstibaInstancia =
  null;

let articuloMoverEstiba_ =
  null;

let origenMoverEstiba_ =
  null;

function ordenarMovimientoEstiba_(
  a,
  b
) {
  return String(a || "")
    .localeCompare(
      String(b || ""),
      undefined,
      {
        numeric: true,
        sensitivity: "base"
      }
    );
}

function llenarSelectMovimientoEstiba_(
  id,
  valores,
  seleccionado,
  textoVacio
) {
  const select =
    document.getElementById(
      id
    );

  if (!select) {
    return;
  }

  select.innerHTML =
    "";

  const vacia =
    document.createElement(
      "option"
    );

  vacia.value =
    "";

  vacia.textContent =
    textoVacio ||
    "Seleccionar";

  select.appendChild(
    vacia
  );

  valores.forEach(
    function(valor) {
      const opcion =
        document.createElement(
          "option"
        );

      opcion.value =
        String(valor);

      opcion.textContent =
        String(valor);

      select.appendChild(
        opcion
      );
    }
  );

  if (
    seleccionado !== undefined &&
    seleccionado !== null
  ) {
    select.value =
      String(
        seleccionado
      );
  }
}

function abrirModalMoverEstiba(
  nave,
  pasillo,
  posicion,
  artJson
) {
  try {
    articuloMoverEstiba_ =
      typeof artJson ===
        "string"
        ? JSON.parse(
            artJson
          )
        : (
            artJson ||
            {}
          );

  } catch (e) {
    alert(
      "No pude leer los datos del producto para moverlo."
    );

    return;
  }

  origenMoverEstiba_ = {
    nave:
      String(
        nave ||
        ""
      ),

    pasillo:
      String(
        pasillo ||
        ""
      ),

    posicion:
      String(
        posicion ||
        ""
      )
  };

  const modalEl =
    document.getElementById(
      "modalMoverEstiba"
    );

  if (!modalEl) {
    alert(
      "No se encontró el modal de movimiento."
    );

    return;
  }

  if (
    !modalMoverEstibaInstancia
  ) {
    modalMoverEstibaInstancia =
      new bootstrap.Modal(
        modalEl
      );
  }

  const naves =
    Object.keys(
      dbLayout ||
      {}
    )
      .filter(
        function(clave) {
          return (
            clave &&
            clave !==
              "_orden"
          );
        }
      )
      .sort(
        ordenarMovimientoEstiba_
      );

  llenarSelectMovimientoEstiba_(
    "moverEstibaNave",
    naves,
    origenMoverEstiba_.nave,
    "Elegir nave"
  );

  actualizarPasillosMovimientoEstiba_(
    origenMoverEstiba_.pasillo,
    origenMoverEstiba_.posicion
  );

  const resumen =
    document.getElementById(
      "moverEstibaResumen"
    );

  if (resumen) {
    resumen.innerHTML = `
      <div>
        <strong>
          SKU ${escaparHtmlFrescura_(articuloMoverEstiba_.codigo || "")}
        </strong>
      </div>

      <div class="small">
        ${escaparHtmlFrescura_(articuloMoverEstiba_.descripcion || "")}
      </div>

      <div class="small text-muted mt-1">
        Actual:
        Nave ${escaparHtmlFrescura_(origenMoverEstiba_.nave)}
        · Pasillo ${escaparHtmlFrescura_(origenMoverEstiba_.pasillo)}
        · Posición ${escaparHtmlFrescura_(origenMoverEstiba_.posicion)}
      </div>`;
  }

  const chkMoverTodo =
    document.getElementById(
      "chkMoverEstibaTodo"
    );

  if (chkMoverTodo) {
    chkMoverTodo.checked = true;
  }

  const moverPallets =
    document.getElementById(
      "moverEstibaPallets"
    );

  const moverBultos =
    document.getElementById(
      "moverEstibaBultos"
    );

  if (moverPallets) {
    moverPallets.value = "";
  }

  if (moverBultos) {
    moverBultos.value = "";
  }

  alternarCantidadMovimientoEstiba_();
  actualizarDisponibleMovimientoEstiba_();

  resetearBotonMovimientoEstiba_();

  modalMoverEstibaInstancia
    .show();
}

function actualizarPasillosMovimientoEstiba_(
  pasilloPreferido,
  posicionPreferida
) {
  const nave =
    String(
      (
        document.getElementById(
          "moverEstibaNave"
        ) ||
        {}
      ).value ||
      ""
    );

  const estructura =
    dbLayout &&
    dbLayout[nave]
      ? dbLayout[nave]
      : {};

  const pasillos =
    Object.keys(
      estructura
    )
      .filter(
        function(clave) {
          return (
            clave &&
            clave !==
              "_orden"
          );
        }
      )
      .sort(
        ordenarMovimientoEstiba_
      );

  const elegido =
    pasillos.includes(
      String(
        pasilloPreferido
      )
    )
      ? String(
          pasilloPreferido
        )
      : (
          pasillos[0] ||
          ""
        );

  llenarSelectMovimientoEstiba_(
    "moverEstibaPasillo",
    pasillos,
    elegido,
    "Elegir pasillo"
  );

  actualizarPosicionesMovimientoEstiba_(
    posicionPreferida
  );
}

function actualizarPosicionesMovimientoEstiba_(
  posicionPreferida
) {
  const nave =
    String(
      (
        document.getElementById(
          "moverEstibaNave"
        ) ||
        {}
      ).value ||
      ""
    );

  const pasillo =
    String(
      (
        document.getElementById(
          "moverEstibaPasillo"
        ) ||
        {}
      ).value ||
      ""
    );

  const estructura =
    dbLayout &&
    dbLayout[nave] &&
    dbLayout[nave][pasillo]
      ? dbLayout[nave][pasillo]
      : {};

  const posiciones =
    Array.isArray(
      estructura._orden
    )
      ? estructura
          ._orden
          .slice()
      : Object.keys(
          estructura
        )
          .filter(
            function(clave) {
              return (
                clave &&
                clave !==
                  "_orden"
              );
            }
          );

  posiciones.sort(
    ordenarMovimientoEstiba_
  );

  const elegida =
    posiciones.includes(
      String(
        posicionPreferida
      )
    )
      ? String(
          posicionPreferida
        )
      : (
          posiciones[0] ||
          ""
        );

  llenarSelectMovimientoEstiba_(
    "moverEstibaPosicion",
    posiciones,
    elegida,
    "Elegir posición"
  );
}

function resetearBotonMovimientoEstiba_() {
  const btn =
    document.getElementById(
      "btnMoverEstibaConfirmar"
    );

  if (!btn) {
    return;
  }

  btn.disabled =
    false;

  btn.innerHTML =
    "↔️ MOVER PRODUCTO";
}

function totalDisponibleMovimientoEstiba_() {
  if (!articuloMoverEstiba_) {
    return 0;
  }

  const bpp =
    Math.round(
      Number(
        articuloMoverEstiba_.cantPorPallet
      ) || 0
    );

  const totalGuardado =
    Math.round(
      Number(
        articuloMoverEstiba_.totalBultos
      ) || 0
    );

  if (totalGuardado > 0) {
    return totalGuardado;
  }

  return Math.round(
    (
      Number(
        articuloMoverEstiba_.cantPallets
      ) || 0
    ) *
      bpp +
    (
      Number(
        articuloMoverEstiba_.bultos
      ) || 0
    )
  );
}

function alternarCantidadMovimientoEstiba_() {
  const chk =
    document.getElementById(
      "chkMoverEstibaTodo"
    );

  const zona =
    document.getElementById(
      "zonaMoverEstibaParcial"
    );

  if (!chk || !zona) {
    return;
  }

  zona.classList.toggle(
    "d-none",
    chk.checked
  );

  if (chk.checked) {
    const pallets =
      document.getElementById(
        "moverEstibaPallets"
      );

    const bultos =
      document.getElementById(
        "moverEstibaBultos"
      );

    if (pallets) {
      pallets.value = "";
    }

    if (bultos) {
      bultos.value = "";
    }
  }
}

function actualizarDisponibleMovimientoEstiba_() {
  const elemento =
    document.getElementById(
      "moverEstibaDisponible"
    );

  if (
    !elemento ||
    !articuloMoverEstiba_
  ) {
    return;
  }

  const pallets =
    Number(
      articuloMoverEstiba_.cantPallets
    ) || 0;

  const bultos =
    Number(
      articuloMoverEstiba_.bultos
    ) || 0;

  elemento.innerHTML =
    "Disponible: <strong>" +
    pallets +
    " pallets + " +
    bultos +
    " bultos</strong>";
}

function asegurarDestinoMovimientoLocal_(
  nave,
  pasillo,
  posicion
) {
  if (!dbLayout[nave]) {
    dbLayout[nave] =
      {};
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
    !Array.isArray(
      dbLayout[nave][pasillo][
        posicion
      ]
    )
  ) {
    dbLayout[nave][pasillo][
      posicion
    ] = [];
  }

  if (
    !dbLayout[nave][pasillo]
      ._orden
      .includes(
        posicion
      )
  ) {
    dbLayout[nave][pasillo]
      ._orden
      .push(
        posicion
      );

    dbLayout[nave][pasillo]
      ._orden
      .sort(
        ordenarMovimientoEstiba_
      );
  }
}

function aplicarMovimientoEstibaParcialLocal_(
  payload,
  respuesta
) {
  payload =
    payload || {};

  respuesta =
    respuesta || {};

  const origen =
    dbLayout &&
    dbLayout[
      payload.origenNave
    ] &&
    dbLayout[
      payload.origenNave
    ][
      payload.origenPasillo
    ] &&
    Array.isArray(
      dbLayout[
        payload.origenNave
      ][
        payload.origenPasillo
      ][
        payload.origenPosicion
      ]
    )
      ? dbLayout[
          payload.origenNave
        ][
          payload.origenPasillo
        ][
          payload.origenPosicion
        ]
      : null;

  if (!origen) {
    throw new Error(
      "No se encontró la posición origen en la copia local."
    );
  }

  let indiceOrigen = -1;

  for (
    let i = 0;
    i < origen.length;
    i++
  ) {
    if (
      esMismoItemLayoutCliente_(
        origen[i],
        payload
      )
    ) {
      indiceOrigen = i;
      break;
    }
  }

  if (indiceOrigen < 0) {

    /*
     * Puede tratarse de un reintento.
     */
    const destinoExistente =
      dbLayout &&
      dbLayout[
        payload.nave
      ] &&
      dbLayout[
        payload.nave
      ][
        payload.pasillo
      ] &&
      Array.isArray(
        dbLayout[
          payload.nave
        ][
          payload.pasillo
        ][
          payload.posicion
        ]
      )
        ? dbLayout[
            payload.nave
          ][
            payload.pasillo
          ][
            payload.posicion
          ]
        : [];

    const yaExiste =
      destinoExistente.some(
        function(art) {
          return (
            payload.idDestinoLocal &&
            String(
              art.idLocalLayout ||
              ""
            ) ===
              String(
                payload.idDestinoLocal
              )
          );
        }
      );

    if (yaExiste) {
      return;
    }

    throw new Error(
      "No se encontró el producto exacto en la posición origen."
    );
  }

  const original =
    origen[
      indiceOrigen
    ];

  const bpp =
    Math.round(
      Number(
        original.cantPorPallet
      ) || 0
    );

  if (bpp <= 0) {
    throw new Error(
      "No se puede dividir el producto porque no tiene bultos por pallet válidos."
    );
  }

  const totalActual =
    Math.round(
      Number(
        original.totalBultos
      ) ||
      (
        (
          Number(
            original.cantPallets
          ) || 0
        ) *
          bpp +
        (
          Number(
            original.bultos
          ) || 0
        )
      )
    );

  const cantidadMover =
    Math.round(
      Number(
        payload.cantidadBultos
      ) || 0
    );

  if (
    cantidadMover <= 0 ||
    cantidadMover >=
      totalActual
  ) {
    throw new Error(
      "Cantidad parcial inválida."
    );
  }

  const restante =
    totalActual -
    cantidadMover;

  /*
   * El origen conserva su identidad.
   */
  origen[
    indiceOrigen
  ] =
    Object.assign(
      {},
      original,
      {
        cantPallets:
          Math.floor(
            restante / bpp
          ),

        bultos:
          restante % bpp,

        totalBultos:
          restante
      }
    );

  asegurarDestinoMovimientoLocal_(
    payload.nave,
    payload.pasillo,
    payload.posicion
  );

  let destino =
    dbLayout[
      payload.nave
    ][
      payload.pasillo
    ][
      payload.posicion
    ];

  /*
   * Evita duplicar un parcial
   * si se procesa dos veces.
   */
  destino =
    destino.filter(
      function(art) {

        if (
          payload.idDestinoLocal &&
          String(
            art.idLocalLayout ||
            ""
          ) ===
            String(
              payload.idDestinoLocal
            )
        ) {
          return false;
        }

        if (
          respuesta.filaFrescura &&
          Number(
            art.filaFrescura
          ) ===
            Number(
              respuesta.filaFrescura
            )
        ) {
          return false;
        }

        return true;
      }
    );

  const movido =
    Object.assign(
      {},
      original,
      {
        filaFrescura:
          respuesta.filaFrescura ||
          "",

        idLocalLayout:
          payload.idDestinoLocal ||
          "",

        idLineaLayout:
          respuesta.idLineaLayout ||
          payload.idDestinoLineaLayout ||
          "",

        cantPallets:
          Math.floor(
            cantidadMover /
            bpp
          ),

        bultos:
          cantidadMover %
          bpp,

        totalBultos:
          cantidadMover
      }
    );

  destino.push(
    movido
  );

  dbLayout[
    payload.nave
  ][
    payload.pasillo
  ][
    payload.posicion
  ] =
    destino;
}

function aplicarMovimientoEstibaLocal_(
  payload,
  respuesta
) {

  if (
    payload &&
    payload.moverTodo ===
      false
  ) {
    aplicarMovimientoEstibaParcialLocal_(
      payload,
      respuesta
    );

    return;
  }
  const origen =
    dbLayout &&
    dbLayout[
      payload.origenNave
    ] &&
    dbLayout[
      payload.origenNave
    ][
      payload.origenPasillo
    ] &&
    Array.isArray(
      dbLayout[
        payload.origenNave
      ][
        payload.origenPasillo
      ][
        payload.origenPosicion
      ]
    )
      ? dbLayout[
          payload.origenNave
        ][
          payload.origenPasillo
        ][
          payload.origenPosicion
        ]
      : null;

  if (!origen) {
    throw new Error(
      "No se encontró la posición origen en la copia local."
    );
  }

  let movido =
    null;

  dbLayout[
    payload.origenNave
  ][
    payload.origenPasillo
  ][
    payload.origenPosicion
  ] =
    origen.filter(
      function(art) {
        if (
          !movido &&
          esMismoItemLayoutCliente_(
            art,
            payload
          )
        ) {
          movido =
            art;

          return false;
        }

        return true;
      }
    );

  if (!movido) {
    throw new Error(
      "No se encontró el producto exacto en la posición origen."
    );
  }

  asegurarDestinoMovimientoLocal_(
    payload.nave,
    payload.pasillo,
    payload.posicion
  );

  const destino =
    dbLayout[
      payload.nave
    ][
      payload.pasillo
    ][
      payload.posicion
    ]
      .filter(
        function(art) {
          return !esMismoItemLayoutCliente_(
            art,
            payload
          );
        }
      );

  destino.push(
    movido
  );

  dbLayout[
    payload.nave
  ][
    payload.pasillo
  ][
    payload.posicion
  ] =
    destino;
}

async function guardarMovimientoEstibaOffline_(
  payload,
  mensaje
) {
  const pendiente =
    await window.guardarPendienteLocal(
      "MOVER_POSICION",
      payload
    );


  /*
   * Primero modificamos MEMORIA.
   */
  aplicarMovimientoEstibaLocal_(
    payload
  );


  /*
   * Cerramos el modal antes de esperar
   * cualquier escritura pesada.
   */
  if (
    modalMoverEstibaInstancia
  ) {
    modalMoverEstibaInstancia
      .hide();
  }


  /*
   * MOSTRAR YA.
   *
   * No dependemos de Google ni
   * de IndexedDB para que el operador
   * vea el movimiento.
   */
  const rutaActual =
    (
      typeof layoutRutaActual !==
        "undefined" &&
      layoutRutaActual
    ) ||
    (
      typeof obtenerRutaLayoutGuardada_ ===
        "function" &&
      obtenerRutaLayoutGuardada_()
    ) ||
    {
      nivel:
        "NAVES",

      nave:
        "",

      pasillo:
        ""
    };


  if (
    typeof t24RenderizarLayoutActual_ ===
      "function"
  ) {
    t24RenderizarLayoutActual_(
      rutaActual
    );
  }


  /*
   * El pendiente ya protege el cambio.
   * El snapshot grande puede escribirse
   * después sin frenar la pantalla.
   */
  if (
    typeof layoutProgramarPersistenciaLocal_ ===
      "function"
  ) {
    layoutProgramarPersistenciaLocal_(
      payload.deposito,
      dbLayout
    );

  } else if (
    typeof guardarLayoutLocalDeposito ===
      "function"
  ) {
    await guardarLayoutLocalDeposito(
      dbLayout,
      payload.deposito
    );

  } else if (
    typeof guardarLayoutLocal ===
      "function"
  ) {
    await guardarLayoutLocal(
      dbLayout
    );
  }


  if (mensaje) {
    alert(
      mensaje
    );
  }


  return pendiente;
}

async function confirmarMovimientoEstiba_() {
  if (
    !articuloMoverEstiba_ ||
    !origenMoverEstiba_
  ) {
    alert(
      "No hay un producto seleccionado para mover."
    );

    return;
  }

  const nave =
    String(
      (
        document.getElementById(
          "moverEstibaNave"
        ) ||
        {}
      ).value ||
      ""
    );

  const pasillo =
    String(
      (
        document.getElementById(
          "moverEstibaPasillo"
        ) ||
        {}
      ).value ||
      ""
    );

  const posicion =
    String(
      (
        document.getElementById(
          "moverEstibaPosicion"
        ) ||
        {}
      ).value ||
      ""
    );

  if (
    !nave ||
    !pasillo ||
    !posicion
  ) {
    alert(
      "Elegí nave, pasillo y posición destino."
    );

    return;
  }

  if (
    nave ===
      origenMoverEstiba_.nave &&
    pasillo ===
      origenMoverEstiba_.pasillo &&
    posicion ===
      origenMoverEstiba_.posicion
  ) {
    alert(
      "La posición destino es igual a la actual."
    );

    return;
  }
let moverTodo =
  (
    document.getElementById(
      "chkMoverEstibaTodo"
    ) || {}
  ).checked !== false;

const bpp =
  Math.round(
    Number(
      articuloMoverEstiba_
        .cantPorPallet
    ) || 0
  );

const totalDisponible =
  totalDisponibleMovimientoEstiba_();

let cantidadBultosMover =
  totalDisponible;

let idDestinoLocal =
  "";

let idDestinoLineaLayout =
  "";

if (!moverTodo) {

  if (bpp <= 0) {
    alert(
      "No se puede mover una cantidad parcial porque el producto no tiene bultos por pallet válidos."
    );

    return;
  }

  const palletsMover =
    Math.max(
      0,
      Math.floor(
        Number(
          (
            document.getElementById(
              "moverEstibaPallets"
            ) || {}
          ).value
        ) || 0
      )
    );

  const bultosMover =
    Math.max(
      0,
      Math.floor(
        Number(
          (
            document.getElementById(
              "moverEstibaBultos"
            ) || {}
          ).value
        ) || 0
      )
    );

  cantidadBultosMover =
    Math.round(
      palletsMover *
        bpp +
      bultosMover
    );

  if (
    cantidadBultosMover <= 0
  ) {
    alert(
      "Indicá cuántos pallets o bultos querés mover."
    );

    return;
  }

  if (
    cantidadBultosMover >
    totalDisponible
  ) {
    alert(
      "La cantidad a mover supera el stock disponible."
    );

    return;
  }

  /*
   * Si ingresó exactamente todo,
   * usamos la lógica completa que
   * ya funciona.
   */
  if (
    cantidadBultosMover ===
    totalDisponible
  ) {
    moverTodo = true;

  } else {
    idDestinoLocal =
      typeof crearIdLocalLayoutCliente_ ===
        "function"
        ? crearIdLocalLayoutCliente_()
        : (
            "MOV_" +
            Date.now()
          );


    idDestinoLineaLayout =
      typeof crearIdLineaLayoutCliente_ ===
        "function"
        ? crearIdLineaLayoutCliente_()
        : "";
  }
}
  const destino =
    dbLayout &&
    dbLayout[nave] &&
    dbLayout[nave][pasillo] &&
    Array.isArray(
      dbLayout[nave][pasillo][
        posicion
      ]
    )
      ? dbLayout[nave][pasillo][
          posicion
        ]
      : [];

  const destinoBloqueado =
    destino.some(
      function(art) {
        return (
          String(
            (
              art &&
              art.bloqueado
            ) ||
            ""
          ).toUpperCase() ===
          "SI"
        );
      }
    );

  if (
    destinoBloqueado &&
    !(await t24Confirmar(
      "⚠️ La posición destino está bloqueada. ¿Mover igualmente?"
    ))
  ) {
    return;
  }

  const payload = {
    deposito:
      depositoFrescuraActivo(),

    codigo:
      articuloMoverEstiba_
        .codigo ||
      "",

    vencimiento:
      articuloMoverEstiba_
        .vencimiento ||
      "",

    filaFrescura:
      articuloMoverEstiba_
        .filaFrescura ||
      "",

    idLocalLayout:
      articuloMoverEstiba_
        .idLocalLayout ||
      "",

    idLineaLayout:
      articuloMoverEstiba_
        .idLineaLayout ||
      "",

    origenNave:
      origenMoverEstiba_.nave,

    origenPasillo:
      origenMoverEstiba_.pasillo,

    origenPosicion:
      origenMoverEstiba_.posicion,

    nave:
      nave,

    pasillo:
      pasillo,

    posicion:
      posicion,
      
    moverTodo:
      moverTodo,

    cantidadBultos:
      cantidadBultosMover,

    totalOrigenEsperado:
      totalDisponible,

    idDestinoLocal:
      idDestinoLocal,

    idDestinoLineaLayout:
      idDestinoLineaLayout
  };

  const btn =
    document.getElementById(
      "btnMoverEstibaConfirmar"
    );

  if (btn) {
    btn.disabled =
      true;

    btn.innerHTML =
      "⏳ Moviendo...";
  }
  /*
   * MISMO CAMINO ONLINE / OFFLINE.
   *
   * Primero:
   * - guardar operación durable;
   * - modificar dbLayout;
   * - mostrar al usuario.
   *
   * Después, si existe Internet,
   * Google procesa la cola.
   */
  /*
   * MISMO CAMINO ONLINE / OFFLINE.
   *
   * Primero:
   * - guardar operación durable;
   * - modificar dbLayout;
   * - mostrar al usuario.
   *
   * Después, si existe Internet,
   * Google procesa la cola.
   */
  const operativoOnline =
    typeof estaOperativoOnline ===
      "function" &&
    estaOperativoOnline();


  try {

    await guardarMovimientoEstibaOffline_(
      payload,
      operativoOnline
        ? ""
        : "🔴 Movimiento guardado offline. Quedó pendiente de sincronización."
    );


    resetearBotonMovimientoEstiba_();


    /*
     * Si estamos online, no esperamos.
     * El movimiento YA ocurrió para
     * el usuario y ahora enviamos
     * inmediatamente la cola.
     */
    if (
      operativoOnline &&
      typeof programarSincronizacionAutomaticaOffline_ ===
        "function"
    ) {

      programarSincronizacionAutomaticaOffline_(
        100
      );

    }


  } catch (e) {

    console.error(
      "No se pudo guardar el movimiento local:",
      e
    );


    resetearBotonMovimientoEstiba_();


    alert(
      "❌ No se pudo guardar el movimiento: " +
      (
        e &&
        e.message
          ? e.message
          : e
      )
    );

  }

}

