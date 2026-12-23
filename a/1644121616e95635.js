
// =============================================================================
// ESTADO GENERAL
// =============================================================================

const AUD_DB_NOMBRE_ =
  "T24_AUDITORIA_DB";

const AUD_DB_VERSION_ =
  1;

const AUD_DB_STORE_REGISTROS_ =
  "registros";

const AUD_DB_STORE_META_ =
  "meta";

let AUD_DB_ =
  null;

let AUD_INICIALIZADA_ =
  false;

let AUD_EVENTOS_CONFIGURADOS_ =
  false;

let AUD_SINCRONIZANDO_ =
  false;

let AUD_REGISTROS_ =
  [];

let AUD_FILTRADOS_ =
  [];

let AUD_PAGINA_ =
  1;

let AUD_POR_PAGINA_ =
  100;

let AUD_TIMER_FILTRO_ =
  null;

// =============================================================================
// INICIALIZACIÓN
// =============================================================================

async function auditoriaInicializar() {

  if (
    typeof pendOpUiInicializar ===
      "function"
  ) {
    pendOpUiInicializar(
      false
    );
  }

  if (
    AUD_INICIALIZADA_
  ) {

    auditoriaAplicarFiltros();

    auditoriaSincronizar(
      false
    );

    return;
  }

  AUD_INICIALIZADA_ =
    true;

  auditoriaConfigurarEventos_();

  auditoriaSetEstado_(
    "info",
    "Abriendo copia local de auditoría..."
  );

  try {

    AUD_DB_ =
      await auditoriaDbAbrir_();

    const locales =
      await auditoriaDbObtenerTodos_();

    AUD_REGISTROS_ =
      auditoriaPrepararRegistros_(
        locales || []
      );

    auditoriaOrdenarRegistros_();

    auditoriaActualizarOpcionesFiltros_();

    auditoriaAplicarFiltros();

    auditoriaActualizarResumen_();

    await auditoriaSincronizar(
      false
    );

  } catch (e) {

    console.error(
      "Error inicializando auditoría:",
      e
    );

    auditoriaSetEstado_(
      "danger",
      "No se pudo inicializar Registro de actividad: " +
      auditoriaErrorTexto_(
        e
      )
    );
  }
}

// =============================================================================
// EVENTOS
// =============================================================================

function auditoriaConfigurarEventos_() {

  if (
    AUD_EVENTOS_CONFIGURADOS_
  ) {
    return;
  }

  AUD_EVENTOS_CONFIGURADOS_ =
    true;

  const idsCambio = [
    "audFiltroDeposito",
    "audFiltroFecha",
    "audFiltroUsuario",
    "audFiltroTipo",
    "audFiltroAccion",
    "audFiltroResultado",
    "audFiltroOrigen",
    "audFechaDesde",
    "audFechaHasta",
    "audPorPagina"
  ];

  idsCambio.forEach(
    function(id) {

      const el =
        document.getElementById(
          id
        );

      if (!el) {
        return;
      }

      el.addEventListener(
        "change",
        function() {

          if (
            id ===
            "audFiltroFecha"
          ) {

            auditoriaMostrarOcultarRango_();
          }

          if (
            id ===
            "audPorPagina"
          ) {

            AUD_POR_PAGINA_ =
              Number(
                el.value ||
                100
              );

            AUD_PAGINA_ =
              1;

            auditoriaRenderTabla_();

            return;
          }

          AUD_PAGINA_ =
            1;

          auditoriaAplicarFiltros();
        }
      );
    }
  );


  [
    "audFiltroCodigo",
    "audFiltroTexto"
  ].forEach(
    function(id) {

      const el =
        document.getElementById(
          id
        );

      if (!el) {
        return;
      }

      el.addEventListener(
        "input",
        function() {

          clearTimeout(
            AUD_TIMER_FILTRO_
          );

          AUD_TIMER_FILTRO_ =
            setTimeout(
              function() {

                AUD_PAGINA_ =
                  1;

                auditoriaAplicarFiltros();

              },
              250
            );
        }
      );
    }
  );
}

function auditoriaPrepararRegistros_(
  registros
) {

  return (
    registros ||
    []
  ).map(
    auditoriaPrepararRegistro_
  );
}

function auditoriaPrepararRegistro_(
  r
) {

  r =
    r || {};


  let ts =
    0;


  if (
    r.fechaHora
  ) {

    const d =
      new Date(
        r.fechaHora
      );

    if (
      !isNaN(
        d.getTime()
      )
    ) {

      ts =
        d.getTime();
    }
  }


  r._audTs =
    ts;


  let detalleTexto =
    "";


  try {

    detalleTexto =
      JSON.stringify(
        r.detalle ||
        {}
      );

  } catch (e) {
  }


  r._audBusqueda =
    [
      r.id,
      r.deposito,
      r.usuario,
      r.rol,
      r.dispositivoId,
      r.modulo,
      r.tipo,
      r.accion,
      r.resultado,
      r.codigo,
      r.descripcion,
      r.vencimiento,
      r.naveOrigen,
      r.pasilloOrigen,
      r.posicionOrigen,
      r.naveDestino,
      r.pasilloDestino,
      r.posicionDestino,
      r.origenAccion,
      r.idOperacion,
      r.mensaje,
      detalleTexto
    ]
      .join(
        " "
      )
      .toUpperCase();


  return r;
}

function auditoriaValoresUnicos_(
  campo
) {

  const mapa =
    {};


  AUD_REGISTROS_.forEach(
    function(r) {

      const valor =
        auditoriaUpper_(
          r[
            campo
          ]
        );


      if (
        valor
      ) {

        mapa[
          valor
        ] =
          true;
      }
    }
  );


  /*
   * Para USUARIO no dependemos solamente
   * de que ya existan registros de auditoría.
   *
   * También tomamos los usuarios/perfiles
   * actualmente reconocidos por la app.
   */
  if (
    campo === "usuario" &&
    typeof perfilesApp === "object" &&
    perfilesApp
  ) {

    Object
      .keys(
        perfilesApp
      )
      .forEach(
        function(clave) {

          const perfil =
            perfilesApp[
              clave
            ] || {};

          const nombre =
            auditoriaUpper_(
              perfil.nombre ||
              clave
            );

          if (
            nombre
          ) {

            mapa[
              nombre
            ] =
              true;
          }
        }
      );
  }


  return Object
    .keys(
      mapa
    )
    .sort(
      function(
        a,
        b
      ) {

        return a.localeCompare(
          b,
          "es"
        );
      }
    );
}

// =============================================================================
// DETALLE
// =============================================================================

function auditoriaCambiarVista_(
  vista
) {
  vista =
    String(
      vista || "PENDIENTES"
    )
      .trim()
      .toUpperCase();

  const pendientes =
    document.getElementById(
      "audVistaPendientes"
    );

  const registro =
    document.getElementById(
      "audVistaRegistro"
    );

  const btnPendientes =
    document.getElementById(
      "audTabPendientes"
    );

  const btnRegistro =
    document.getElementById(
      "audTabRegistro"
    );

  if (
    vista ===
    "REGISTRO"
  ) {
    if (pendientes) {
      pendientes.classList.add(
        "d-none"
      );
    }

    if (registro) {
      registro.classList.remove(
        "d-none"
      );
    }

    if (btnPendientes) {
      btnPendientes.className =
        "btn btn-outline-success btn-sm fw-bold";
    }

    if (btnRegistro) {
      btnRegistro.className =
        "btn btn-success btn-sm fw-bold";
    }

    auditoriaAplicarFiltros();

  } else {
    if (registro) {
      registro.classList.add(
        "d-none"
      );
    }

    if (pendientes) {
      pendientes.classList.remove(
        "d-none"
      );
    }

    if (btnRegistro) {
      btnRegistro.className =
        "btn btn-outline-success btn-sm fw-bold";
    }

    if (btnPendientes) {
      btnPendientes.className =
        "btn btn-success btn-sm fw-bold";
    }

    if (
      typeof pendOpUiInicializar ===
        "function"
    ) {
      pendOpUiInicializar(
        false
      );
    }
  }
}

function auditoriaNombreModuloHumano_(
  valor
) {
  const clave =
    String(
      valor || ""
    )
      .trim()
      .toUpperCase();

  const mapa = {
    "SEC-INGRESOS":
      "Ingresos / Egresos",
    "SEC-FRESCURA":
      "Frescura",
    "SEC-ROTURAS":
      "Roturas",
    "SEC-INVENTARIOS":
      "Inventarios",
    "SEC-MOVIMIENTOS":
      "Movimientos",
    "SEC-AUDITORIA":
      "Registro de actividad",
    "SEC-DESPACHO":
      "Despacho",
    "SEC-LAYOUT":
      "Layout",
    "LAYOUT":
      "Layout",
    "DESPACHO":
      "Despacho",
    "INGRESOS_EGRESOS":
      "Ingresos / Egresos",
    "PENDIENTES":
      "Pendientes",
    "LOGIN":
      "Inicio de sesión",
    "INDEX":
      "Aplicación"
  };

  if (
    mapa[clave]
  ) {
    return mapa[
      clave
    ];
  }

  return String(
    valor || ""
  )
    .replace(
      /^sec-/i,
      ""
    )
    .replace(
      /[_-]+/g,
      " "
    )
    .trim() ||
    "Aplicación";
}

function auditoriaEtiquetaHumana_(
  valor
) {
  let txt =
    String(
      valor === null ||
      valor === undefined
        ? ""
        : valor
    )
      .replace(
        /[_-]+/g,
        " "
      )
      .replace(
        /\s+/g,
        " "
      )
      .trim();

  if (!txt) {
    return "campo";
  }

  /*
   * Si todo vino en mayúsculas,
   * lo dejamos visualmente más natural.
   */
  if (
    txt ===
    txt.toUpperCase() &&
    /[A-ZÁÉÍÓÚÑ]/.test(
      txt
    )
  ) {
    txt =
      txt
        .toLowerCase()
        .replace(
          /^./,
          function(c) {
            return c.toUpperCase();
          }
        );
  }

  return txt;
}

function auditoriaValorHumano_(
  valor
) {
  if (
    valor === true ||
    String(
      valor
    ).toLowerCase() ===
      "true"
  ) {
    return "Sí";
  }

  if (
    valor === false ||
    String(
      valor
    ).toLowerCase() ===
      "false"
  ) {
    return "No";
  }

  if (
    valor === null ||
    valor === undefined ||
    String(
      valor
    ).trim() ===
      ""
  ) {
    return "vacío";
  }

  if (
    Array.isArray(
      valor
    )
  ) {
    return valor
      .map(
        function(x) {
          if (
            x &&
            typeof x ===
              "object"
          ) {
            if (
              x.nombre
            ) {
              return x.nombre;
            }

            try {
              return JSON.stringify(
                x
              );
            } catch (e) {
              return String(
                x
              );
            }
          }

          return String(
            x
          );
        }
      )
      .join(
        ", "
      );
  }

  if (
    typeof valor ===
      "object"
  ) {
    try {
      return JSON.stringify(
        valor
      );
    } catch (e) {
      return String(
        valor
      );
    }
  }

  return String(
    valor
  );
}

function auditoriaActividadHumana_(
  r
) {
  r =
    r || {};

  const usuario =
    String(
      r.usuario ||
      ""
    ).trim() ||
    "El usuario";

  const tipo =
    String(
      r.tipo ||
      ""
    )
      .trim()
      .toUpperCase();

  const accion =
    String(
      r.accion ||
      ""
    )
      .trim()
      .toUpperCase();

  const detalle =
    r.detalle &&
    typeof r.detalle ===
      "object"
      ? r.detalle
      : {};

  const elemento =
    detalle.elemento &&
    typeof detalle.elemento ===
      "object"
      ? detalle.elemento
      : {};

  const etiqueta =
    auditoriaEtiquetaHumana_(
      elemento.etiqueta ||
      r.descripcion ||
      elemento.id ||
      elemento.name ||
      "campo"
    );

  const tipoCampo =
    String(
      elemento.tipoCampo ||
      ""
    )
      .trim()
      .toLowerCase();

  /*
   * PENDIENTES / RESOLUCIONES
   */
  if (
    tipo ===
      "RESOLUCION_PENDIENTE"
  ) {
    if (
      accion ===
        "DESCARTAR_PENDIENTE"
    ) {
      return (
        usuario +
        " descartó un pendiente" +
        (
          r.codigo
            ? " del SKU " +
              r.codigo
            : ""
        ) +
        (
          r.mensaje
            ? '. Motivo: "' +
              r.mensaje +
              '".'
            : "."
        )
      );
    }

    if (
      accion ===
        "APLICAR_PENDIENTE"
    ) {
      return (
        usuario +
        " aplicó una solución de pendiente" +
        (
          r.codigo
            ? " para el SKU " +
              r.codigo
            : ""
        ) +
        (
          r.mensaje
            ? ". " +
              r.mensaje
            : "."
        )
      );
    }

    return (
      usuario +
      " resolvió un pendiente" +
      (
        r.codigo
          ? " del SKU " +
            r.codigo
          : ""
      ) +
      (
        r.mensaje
          ? ". " +
            r.mensaje
          : "."
      )
    );
  }

  /*
   * CAMBIO DE CAMPO
   */
  if (
    tipo ===
      "CAMBIO_CAMPO" ||
    accion ===
      "CAMBIAR_VALOR"
  ) {
    const antes =
      detalle.antes;

    const despues =
      detalle.despues;

    if (
      tipoCampo ===
        "checkbox" ||
      tipoCampo ===
        "radio" ||
      typeof despues ===
        "boolean"
    ) {
      const activo =
        despues === true ||
        String(
          despues
        ).toLowerCase() ===
          "true";

      return (
        usuario +
        " " +
        (
          activo
            ? "activó"
            : "desactivó"
        ) +
        ' "' +
        etiqueta +
        '".'
      );
    }

    const antesVacio =
      antes === null ||
      antes === undefined ||
      String(
        antes
      ).trim() ===
        "";

    const despuesVacio =
      despues === null ||
      despues === undefined ||
      String(
        despues
      ).trim() ===
        "";

    if (
      antesVacio &&
      !despuesVacio
    ) {
      return (
        usuario +
        " completó " +
        etiqueta +
        ' con "' +
        auditoriaValorHumano_(
          despues
        ) +
        '".'
      );
    }

    if (
      !antesVacio &&
      despuesVacio
    ) {
      return (
        usuario +
        " borró el valor de " +
        etiqueta +
        "."
      );
    }

    return (
      usuario +
      " cambió " +
      etiqueta +
      ' de "' +
      auditoriaValorHumano_(
        antes
      ) +
      '" a "' +
      auditoriaValorHumano_(
        despues
      ) +
      '".'
    );
  }

  /*
   * CLICK
   */
  if (
    accion ===
      "CLICK"
  ) {
    return (
      usuario +
      ' tocó "' +
      etiqueta +
      '".'
    );
  }

  /*
   * FORMULARIO
   */
  if (
    tipo ===
      "FORMULARIO" ||
    accion ===
      "SUBMIT"
  ) {
    return (
      usuario +
      ' envió "' +
      etiqueta +
      '".'
    );
  }

  /*
   * CONFIRMACIÓN
   */
  if (
    tipo ===
      "CONFIRMACION" ||
    accion ===
      "CONFIRM"
  ) {
    const acepto =
      String(
        r.resultado ||
        ""
      )
        .trim()
        .toUpperCase() ===
        "OK";

    return (
      usuario +
      (
        acepto
          ? " confirmó"
          : " canceló"
      ) +
      (
        r.mensaje
          ? ': "' +
            r.mensaje +
            '".'
          : "."
      )
    );
  }

  /*
   * ALERTA / MENSAJE
   */
  if (
    tipo ===
      "MENSAJE_UI" ||
    accion ===
      "ALERT"
  ) {
    return (
      "La aplicación mostró a " +
      usuario +
      (
        r.mensaje
          ? ': "' +
            r.mensaje +
            '".'
          : " un aviso."
      )
    );
  }

  /*
   * SESIÓN
   */
  if (
    tipo ===
      "SESION"
  ) {
    if (
      accion ===
        "LOGIN"
    ) {
      return (
        usuario +
        " inició sesión."
      );
    }

    if (
      accion ===
        "LOGOUT"
    ) {
      return (
        usuario +
        " cerró sesión."
      );
    }

    if (
      accion ===
        "CAMBIO_USUARIO"
    ) {
      return (
        usuario +
        " cambió de usuario."
      );
    }
  }

  /*
   * NAVEGACIÓN
   */
  if (
    tipo ===
      "NAVEGACION" ||
    accion ===
      "CAMBIAR_SECCION"
  ) {
    const desde =
      auditoriaNombreModuloHumano_(
        detalle.desde
      );

    const hacia =
      auditoriaNombreModuloHumano_(
        detalle.hacia ||
        r.descripcion
      );

    return (
      usuario +
      " pasó de " +
      desde +
      " a " +
      hacia +
      "."
    );
  }

  /*
   * CONECTIVIDAD
   */
  if (
    tipo ===
      "CONECTIVIDAD"
  ) {
    if (
      accion ===
        "SIN_INTERNET"
    ) {
      return (
        "El dispositivo de " +
        usuario +
        " perdió conexión."
      );
    }

    if (
      accion ===
        "INTERNET_RESTAURADO"
    ) {
      return (
        "El dispositivo de " +
        usuario +
        " recuperó conexión."
      );
    }
  }

  /*
   * ERROR CLIENTE
   */
  if (
    tipo ===
      "ERROR_CLIENTE"
  ) {
    return (
      "La aplicación tuvo un error mientras " +
      usuario +
      " estaba en " +
      auditoriaNombreModuloHumano_(
        r.modulo
      ) +
      (
        r.mensaje
          ? ": " +
            r.mensaje
          : "."
      )
    );
  }

  /*
   * SI TENEMOS DATOS OPERATIVOS
   */
  const origen =
    auditoriaTextoPosicion_(
      r.naveOrigen,
      r.pasilloOrigen,
      r.posicionOrigen
    );

  const destino =
    auditoriaTextoPosicion_(
      r.naveDestino,
      r.pasilloDestino,
      r.posicionDestino
    );

  if (
    origen &&
    destino &&
    origen !==
      destino
  ) {
    return (
      usuario +
      " realizó " +
      auditoriaEtiquetaHumana_(
        r.accion ||
        r.tipo ||
        "una operación"
      ) +
      (
        r.codigo
          ? " del SKU " +
            r.codigo
          : ""
      ) +
      " de " +
      origen +
      " a " +
      destino +
      (
        r.mensaje
          ? ". " +
            r.mensaje
          : "."
      )
    );
  }

  if (
    r.mensaje
  ) {
    return (
      (
        usuario
          ? usuario + ": "
          : ""
      ) +
      r.mensaje
    );
  }

  if (
    r.descripcion
  ) {
    return (
      usuario +
      " realizó: " +
      auditoriaEtiquetaHumana_(
        r.descripcion
      ) +
      "."
    );
  }

  return (
    usuario +
    " realizó una acción en " +
    auditoriaNombreModuloHumano_(
      r.modulo
    ) +
    "."
  );
}

// =============================================================================
// RESUMEN
// =============================================================================

function auditoriaActualizarResumen_() {

  const totalLocal =
    document.getElementById(
      "audTotalLocal"
    );


  const totalFiltrado =
    document.getElementById(
      "audTotalFiltrado"
    );


  const ultimo =
    document.getElementById(
      "audUltimoRegistro"
    );


  if (
    totalLocal
  ) {

    totalLocal.innerText =
      AUD_REGISTROS_.length
        .toLocaleString(
          "es-AR"
        );
  }


  if (
    totalFiltrado
  ) {

    totalFiltrado.innerText =
      AUD_FILTRADOS_.length
        .toLocaleString(
          "es-AR"
        );
  }


  if (
    ultimo
  ) {

    ultimo.innerText =
      AUD_REGISTROS_.length
        ? auditoriaFechaHoraTexto_(
            AUD_REGISTROS_[0]
              .fechaHora
          )
        : "-";
  }
}

// =============================================================================
// PROGRESO Y ESTADO
// =============================================================================

function auditoriaActualizarProgreso_(
  proximaFila,
  ultimaServidor
) {

  const total =
    Math.max(
      0,
      Number(
        ultimaServidor ||
        0
      ) -
      1
    );


  const hasta =
    Math.min(
      total,
      Math.max(
        0,
        Number(
          proximaFila ||
          2
        ) -
        2
      )
    );


  const porcentaje =
    total <=
      0
      ? 100
      : Math.min(
          100,
          Math.round(
            (
              hasta /
              total
            ) *
            100
          )
        );


  const barra =
    document.getElementById(
      "audProgresoBarra"
    );


  const texto =
    document.getElementById(
      "audProgresoTexto"
    );


  const porcentajeEl =
    document.getElementById(
      "audProgresoPorcentaje"
    );


  if (
    barra
  ) {

    barra.style.width =
      porcentaje +
      "%";

    barra.innerText =
      porcentaje +
      "%";
  }


  if (
    porcentajeEl
  ) {

    porcentajeEl.innerText =
      porcentaje +
      "%";
  }


  if (
    texto
  ) {

    texto.innerText =
      "Sincronizando " +
      hasta.toLocaleString(
        "es-AR"
      ) +
      " de " +
      total.toLocaleString(
        "es-AR"
      ) +
      " registros";
  }
}

function auditoriaMostrarProgreso_(
  mostrar
) {

  const box =
    document.getElementById(
      "audProgresoBox"
    );


  if (
    box
  ) {

    box.classList.toggle(
      "d-none",
      !mostrar
    );
  }
}

function auditoriaSetEstado_(
  tipo,
  mensaje
) {

  const el =
    document.getElementById(
      "audEstado"
    );


  if (!el) {
    return;
  }


  el.className =
    "alert alert-" +
    tipo +
    " small py-2 mb-3";


  el.innerText =
    mensaje ||
    "";
}

function auditoriaBloquearBotonActualizar_(
  bloquear
) {

  const btn =
    document.getElementById(
      "audBtnActualizar"
    );


  if (
    btn
  ) {

    btn.disabled =
      bloquear;

    btn.innerText =
      bloquear
        ? "⏳ Actualizando..."
        : "🔄 Actualizar";
  }
}

// =============================================================================
// FORMATO
// =============================================================================

function auditoriaBadgeResultado_(
  valor
) {

  const resultado =
    auditoriaUpper_(
      valor
    ) ||
    "-";


  let clase =
    "bg-secondary";


  if (
    resultado ===
    "OK"
  ) {

    clase =
      "bg-success";

  } else if (
    resultado ===
    "ERROR"
  ) {

    clase =
      "bg-danger";

  } else if (
    resultado ===
    "PENDIENTE"
  ) {

    clase =
      "bg-warning text-dark";
  }


  return (
    '<span class="badge ' +
    clase +
    '">' +
    auditoriaHtml_(
      resultado
    ) +
    "</span>"
  );
}

function auditoriaTextoPosicion_(
  nave,
  pasillo,
  posicion
) {

  const partes =
    [];


  if (
    auditoriaTieneValor_(
      nave
    )
  ) {

    partes.push(
      "Nave " +
      nave
    );
  }


  if (
    auditoriaTieneValor_(
      pasillo
    )
  ) {

    partes.push(
      "Pasillo " +
      pasillo
    );
  }


  if (
    auditoriaTieneValor_(
      posicion
    )
  ) {

    partes.push(
      "Pos. " +
      posicion
    );
  }


  return partes.join(
    " · "
  );
}

function auditoriaFechaHoraTexto_(
  valor
) {

  if (!valor) {
    return "-";
  }


  const d =
    new Date(
      valor
    );


  if (
    isNaN(
      d.getTime()
    )
  ) {

    return String(
      valor
    );
  }


  return d.toLocaleString(
    "es-AR",
    {
      day:
        "2-digit",

      month:
        "2-digit",

      year:
        "numeric",

      hour:
        "2-digit",

      minute:
        "2-digit",

      second:
        "2-digit",

      hour12:
        false
    }
  );
}

function auditoriaFechaSoloTexto_(
  valor
) {

  if (!valor) {
    return "-";
  }


  const d =
    new Date(
      valor
    );


  if (
    isNaN(
      d.getTime()
    )
  ) {

    return String(
      valor
    );
  }


  return d.toLocaleDateString(
    "es-AR"
  );
}

// =============================================================================
// HELPERS
// =============================================================================

function auditoriaValor_(
  id,
  defecto
) {

  const el =
    document.getElementById(
      id
    );


  if (!el) {

    return defecto;
  }


  return el.value !==
    undefined
      ? String(
          el.value
        )
      : defecto;
}

function auditoriaSetValor_(
  id,
  valor
) {

  const el =
    document.getElementById(
      id
    );


  if (
    el
  ) {

    el.value =
      valor;
  }
}

function auditoriaUpper_(
  valor
) {

  return String(
    valor ===
      null ||
    valor ===
      undefined
      ? ""
      : valor
  )
    .trim()
    .toUpperCase();
}

function auditoriaTieneValor_(
  valor
) {

  return !(
    valor ===
      "" ||
    valor ===
      null ||
    valor ===
      undefined
  );
}

function auditoriaHtml_(
  valor
) {

  return String(
    valor ===
      null ||
    valor ===
      undefined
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
      "&#39;"
    );
}

function auditoriaErrorTexto_(
  error
) {

  if (!error) {

    return "Error desconocido.";
  }


  if (
    error.message
  ) {

    return String(
      error.message
    );
  }


  return String(
    error
  );
}

