
// registro-actividad-filtros-y-detalle — funciones de registro-actividad (origen: Auditoria_Usuarios). Sin cambios de lógica.
function auditoriaOrdenarRegistros_() {

  AUD_REGISTROS_.sort(
    function(
      a,
      b
    ) {

      const diferencia =
        Number(
          b._audTs ||
          0
        ) -
        Number(
          a._audTs ||
          0
        );


      if (
        diferencia !==
        0
      ) {

        return diferencia;
      }


      return (
        Number(
          b.filaServidor ||
          0
        ) -
        Number(
          a.filaServidor ||
          0
        )
      );
    }
  );
}

// =============================================================================
// FILTROS
// =============================================================================

function auditoriaAplicarFiltros() {

  const deposito =
    auditoriaValor_(
      "audFiltroDeposito",
      "TODOS"
    );

  const periodo =
    auditoriaValor_(
      "audFiltroFecha",
      "TODO"
    );

  const usuario =
    auditoriaValor_(
      "audFiltroUsuario",
      "TODOS"
    );

  const tipo =
    auditoriaValor_(
      "audFiltroTipo",
      "TODOS"
    );

  const accion =
    auditoriaValor_(
      "audFiltroAccion",
      "TODAS"
    );

  const resultado =
    auditoriaValor_(
      "audFiltroResultado",
      "TODOS"
    );

  const origen =
    auditoriaValor_(
      "audFiltroOrigen",
      "TODOS"
    );

  const codigo =
    auditoriaValor_(
      "audFiltroCodigo",
      ""
    )
      .trim()
      .toUpperCase();

  const texto =
    auditoriaValor_(
      "audFiltroTexto",
      ""
    )
      .trim()
      .toUpperCase();


  const rango =
    auditoriaResolverRangoFecha_(
      periodo
    );


  AUD_FILTRADOS_ =
    AUD_REGISTROS_.filter(
      function(r) {

        if (
          deposito !==
            "TODOS" &&
          auditoriaUpper_(
            r.deposito
          ) !==
            deposito
        ) {

          return false;
        }


        if (
          usuario !==
            "TODOS" &&
          auditoriaUpper_(
            r.usuario
          ) !==
            usuario
        ) {

          return false;
        }


        if (
          tipo !==
            "TODOS" &&
          auditoriaUpper_(
            r.tipo
          ) !==
            tipo
        ) {

          return false;
        }


        if (
          accion !==
            "TODAS" &&
          auditoriaUpper_(
            r.accion
          ) !==
            accion
        ) {

          return false;
        }


        if (
          resultado !==
            "TODOS" &&
          auditoriaUpper_(
            r.resultado
          ) !==
            resultado
        ) {

          return false;
        }


        if (
          origen !==
            "TODOS" &&
          auditoriaUpper_(
            r.origenAccion
          ) !==
            origen
        ) {

          return false;
        }


        if (
          codigo &&
          auditoriaUpper_(
            r.codigo
          ).indexOf(
            codigo
          ) ===
            -1
        ) {

          return false;
        }


        if (
          texto &&
          String(
            r._audBusqueda ||
            ""
          ).indexOf(
            texto
          ) ===
            -1
        ) {

          return false;
        }


        if (
          rango
        ) {

          const ts =
            Number(
              r._audTs ||
              0
            );


          if (
            !ts ||
            ts <
              rango.desde ||
            ts >
              rango.hasta
          ) {

            return false;
          }
        }


        return true;
      }
    );


  const paginas =
    auditoriaCantidadPaginas_();


  if (
    AUD_PAGINA_ >
    paginas
  ) {

    AUD_PAGINA_ =
      paginas;
  }


  if (
    AUD_PAGINA_ <
    1
  ) {

    AUD_PAGINA_ =
      1;
  }


  auditoriaRenderTabla_();

  auditoriaActualizarResumen_();
}

function auditoriaResolverRangoFecha_(
  periodo
) {

  periodo =
    String(
      periodo ||
      "TODO"
    );


  if (
    periodo ===
    "TODO"
  ) {

    return null;
  }


  const ahora =
    new Date();


  const inicioHoy =
    new Date(
      ahora.getFullYear(),
      ahora.getMonth(),
      ahora.getDate(),
      0,
      0,
      0,
      0
    );


  const finHoy =
    new Date(
      ahora.getFullYear(),
      ahora.getMonth(),
      ahora.getDate(),
      23,
      59,
      59,
      999
    );


  if (
    periodo ===
    "HOY"
  ) {

    return {
      desde:
        inicioHoy.getTime(),

      hasta:
        finHoy.getTime()
    };
  }


  if (
    periodo ===
    "AYER"
  ) {

    const desde =
      new Date(
        inicioHoy
      );

    desde.setDate(
      desde.getDate() -
      1
    );


    const hasta =
      new Date(
        desde
      );

    hasta.setHours(
      23,
      59,
      59,
      999
    );


    return {
      desde:
        desde.getTime(),

      hasta:
        hasta.getTime()
    };
  }


  if (
    periodo ===
    "7_DIAS" ||
    periodo ===
    "30_DIAS"
  ) {

    const dias =
      periodo ===
        "7_DIAS"
        ? 7
        : 30;


    const desde =
      new Date(
        inicioHoy
      );

    desde.setDate(
      desde.getDate() -
      (
        dias -
        1
      )
    );


    return {
      desde:
        desde.getTime(),

      hasta:
        finHoy.getTime()
    };
  }


  if (
    periodo ===
    "RANGO"
  ) {

    const desdeTxt =
      auditoriaValor_(
        "audFechaDesde",
        ""
      );

    const hastaTxt =
      auditoriaValor_(
        "audFechaHasta",
        ""
      );


    if (
      !desdeTxt &&
      !hastaTxt
    ) {

      return null;
    }


    let desde =
      -Infinity;

    let hasta =
      Infinity;


    if (
      desdeTxt
    ) {

      const d =
        new Date(
          desdeTxt +
          "T00:00:00"
        );

      if (
        !isNaN(
          d.getTime()
        )
      ) {

        desde =
          d.getTime();
      }
    }


    if (
      hastaTxt
    ) {

      const h =
        new Date(
          hastaTxt +
          "T23:59:59.999"
        );

      if (
        !isNaN(
          h.getTime()
        )
      ) {

        hasta =
          h.getTime();
      }
    }


    return {
      desde:
        desde,

      hasta:
        hasta
    };
  }


  return null;
}

function auditoriaMostrarOcultarRango_() {

  const box =
    document.getElementById(
      "audRangoFechas"
    );

  if (!box) {
    return;
  }

  const periodo =
    auditoriaValor_(
      "audFiltroFecha",
      "TODO"
    );


  box.classList.toggle(
    "d-none",
    periodo !==
      "RANGO"
  );
}

// =============================================================================
// SELECTS DINÁMICOS
// =============================================================================

function auditoriaActualizarOpcionesFiltros_() {

  auditoriaLlenarSelect_(
    "audFiltroUsuario",
    auditoriaValoresUnicos_(
      "usuario"
    ),
    "TODOS",
    "TODOS"
  );


  auditoriaLlenarSelect_(
    "audFiltroTipo",
    auditoriaValoresUnicos_(
      "tipo"
    ),
    "TODOS",
    "TODOS"
  );


  auditoriaLlenarSelect_(
    "audFiltroAccion",
    auditoriaValoresUnicos_(
      "accion"
    ),
    "TODAS",
    "TODAS"
  );


  auditoriaLlenarSelect_(
    "audFiltroOrigen",
    auditoriaValoresUnicos_(
      "origenAccion"
    ),
    "TODOS",
    "TODOS"
  );
}

function auditoriaLlenarSelect_(
  id,
  valores,
  valorTodo,
  textoTodo
) {

  const select =
    document.getElementById(
      id
    );

  if (!select) {
    return;
  }


  const seleccionado =
    String(
      select.value ||
      valorTodo
    );


  let html =
    '<option value="' +
    auditoriaHtml_(
      valorTodo
    ) +
    '">' +
    auditoriaHtml_(
      textoTodo
    ) +
    "</option>";


  (
    valores ||
    []
  ).forEach(
    function(valor) {

      html +=
        '<option value="' +
        auditoriaHtml_(
          valor
        ) +
        '">' +
        auditoriaHtml_(
          valor
        ) +
        "</option>";
    }
  );


  select.innerHTML =
    html;


  const existe =
    Array.from(
      select.options
    ).some(
      function(op) {

        return op.value ===
          seleccionado;
      }
    );


  select.value =
    existe
      ? seleccionado
      : valorTodo;
}

// =============================================================================
// TABLA
// =============================================================================

function auditoriaRenderTabla_() {
  const tbody =
    document.getElementById(
      "audTablaBody"
    );

  if (!tbody) {
    return;
  }

  AUD_POR_PAGINA_ =
    Number(
      auditoriaValor_(
        "audPorPagina",
        AUD_POR_PAGINA_
      )
    ) ||
    100;

  const total =
    AUD_FILTRADOS_.length;

  const paginas =
    auditoriaCantidadPaginas_();

  if (
    AUD_PAGINA_ >
    paginas
  ) {
    AUD_PAGINA_ =
      paginas;
  }

  const inicio =
    (
      AUD_PAGINA_ -
      1
    ) *
    AUD_POR_PAGINA_;

  const fin =
    Math.min(
      inicio +
      AUD_POR_PAGINA_,
      total
    );

  const pagina =
    AUD_FILTRADOS_.slice(
      inicio,
      fin
    );

  if (
    !pagina.length
  ) {
    tbody.innerHTML =
      '<tr>' +
        '<td colspan="5" class="text-center text-muted py-4">' +
          "No hay registros que coincidan con los filtros." +
        "</td>" +
      "</tr>";

    auditoriaActualizarPaginacion_();
    return;
  }

  let html =
    "";

  pagina.forEach(
    function(r) {
      html +=
        "<tr>" +

          '<td class="aud-fecha">' +
            auditoriaHtml_(
              auditoriaFechaHoraTexto_(
                r.fechaHora
              )
            ) +
          "</td>" +

          "<td>" +
            auditoriaHtml_(
              r.deposito ||
              "-"
            ) +
          "</td>" +

          '<td class="aud-usuario">' +
            auditoriaHtml_(
              r.usuario ||
              "-"
            ) +
          "</td>" +

          '<td class="aud-detalle-resumen">' +

            '<div class="mb-1 fw-semibold">' +
              auditoriaHtml_(
                auditoriaActividadHumana_(
                  r
                )
              ) +
            "</div>" +

            '<div class="small text-muted mb-1">' +
              auditoriaHtml_(
                auditoriaNombreModuloHumano_(
                  r.modulo
                )
              ) +
              (
                r.codigo
                  ? " · SKU " +
                    auditoriaHtml_(
                      r.codigo
                    )
                  : ""
              ) +
            "</div>" +

            '<button ' +
              'type="button" ' +
              'class="btn btn-outline-secondary btn-sm py-0 px-2 aud-btn-detalle" ' +
              'data-aud-id="' +
              encodeURIComponent(
                String(
                  r.id ||
                  ""
                )
              ) +
              '">' +
              "Ver detalle" +
            "</button>" +

          "</td>" +

          "<td>" +
            auditoriaBadgeResultado_(
              r.resultado
            ) +
          "</td>" +

        "</tr>";
    }
  );

  tbody.innerHTML =
    html;

  tbody
    .querySelectorAll(
      ".aud-btn-detalle"
    )
    .forEach(
      function(btn) {
        btn.addEventListener(
          "click",
          function() {
            const id =
              decodeURIComponent(
                btn.getAttribute(
                  "data-aud-id"
                ) ||
                ""
              );

            auditoriaAbrirDetalle(
              id
            );
          }
        );
      }
    );

  auditoriaActualizarPaginacion_();
}

function auditoriaAbrirDetalle(
  id
) {

  const r =
    AUD_REGISTROS_.find(
      function(item) {

        return String(
          item.id ||
          ""
        ) ===
          String(
            id ||
            ""
          );
      }
    );


  if (!r) {

    alert(
      "No encontré el registro solicitado."
    );

    return;
  }


  const subtitulo =
    document.getElementById(
      "audModalSubtitulo"
    );


  if (
    subtitulo
  ) {

    subtitulo.innerText =
      auditoriaFechaHoraTexto_(
        r.fechaHora
      ) +
      " · " +
      (
        r.usuario ||
        "SIN USUARIO"
      ) +
      " · " +
      (
        r.deposito ||
        "SIN DEPÓSITO"
      );
  }

  const humano =
    document.getElementById(
      "audDetalleHumano"
    );

  if (
    humano
  ) {
    humano.innerHTML =
      '<div class="fs-6 mb-1">' +
        auditoriaHtml_(
          auditoriaActividadHumana_(
            r
          )
        ) +
      "</div>" +

      '<div class="small text-muted fw-normal">' +
        auditoriaHtml_(
          auditoriaNombreModuloHumano_(
            r.modulo
          )
        ) +
        (
          r.codigo
            ? " · SKU " +
              auditoriaHtml_(
                r.codigo
              )
            : ""
        ) +
      "</div>";
  }

  const detalle =
    document.getElementById(
      "audDetalleGeneral"
    );



  if (
    detalle
  ) {

    detalle.innerHTML =
      auditoriaDetalleCampo_(
        "ID",
        r.id
      ) +

      auditoriaDetalleCampo_(
        "Fila servidor",
        r.filaServidor
      ) +

      auditoriaDetalleCampo_(
        "Fecha / Hora",
        auditoriaFechaHoraTexto_(
          r.fechaHora
        )
      ) +

      auditoriaDetalleCampo_(
        "Depósito",
        r.deposito
      ) +

      auditoriaDetalleCampo_(
        "Usuario",
        r.usuario
      ) +

      auditoriaDetalleCampo_(
        "Rol",
        r.rol
      ) +

      auditoriaDetalleCampo_(
        "Dispositivo",
        r.dispositivoId
      ) +

      auditoriaDetalleCampo_(
        "Módulo",
        r.modulo
      ) +

      auditoriaDetalleCampo_(
        "Tipo",
        r.tipo
      ) +

      auditoriaDetalleCampo_(
        "Acción",
        r.accion
      ) +

      auditoriaDetalleCampo_(
        "Resultado",
        r.resultado
      ) +

      auditoriaDetalleCampo_(
        "Código",
        r.codigo
      ) +

      auditoriaDetalleCampo_(
        "Descripción",
        r.descripcion
      ) +

      auditoriaDetalleCampo_(
        "Vencimiento",
        auditoriaFechaSoloTexto_(
          r.vencimiento
        )
      ) +

      auditoriaDetalleCampo_(
        "Origen",
        auditoriaTextoPosicion_(
          r.naveOrigen,
          r.pasilloOrigen,
          r.posicionOrigen
        )
      ) +

      auditoriaDetalleCampo_(
        "Destino",
        auditoriaTextoPosicion_(
          r.naveDestino,
          r.pasilloDestino,
          r.posicionDestino
        )
      ) +

      auditoriaDetalleCampo_(
        "Pallets antes",
        r.palletsAntes
      ) +

      auditoriaDetalleCampo_(
        "Pallets movimiento",
        r.palletsMovimiento
      ) +

      auditoriaDetalleCampo_(
        "Pallets después",
        r.palletsDespues
      ) +

      auditoriaDetalleCampo_(
        "Bultos antes",
        r.bultosAntes
      ) +

      auditoriaDetalleCampo_(
        "Bultos movimiento",
        r.bultosMovimiento
      ) +

      auditoriaDetalleCampo_(
        "Bultos después",
        r.bultosDespues
      ) +

      auditoriaDetalleCampo_(
        "Origen de la acción",
        r.origenAccion
      ) +

      auditoriaDetalleCampo_(
        "ID operación",
        r.idOperacion
      ) +

      auditoriaDetalleCampo_(
        "Mensaje",
        r.mensaje
      );
  }


  const json =
    document.getElementById(
      "audDetalleJson"
    );


  if (
    json
  ) {

    try {

      json.textContent =
        JSON.stringify(
          r.detalle ||
          {},
          null,
          2
        );

    } catch (e) {

      json.textContent =
        String(
          r.detalle ||
          ""
        );
    }
  }


  const modalEl =
    document.getElementById(
      "audModalDetalle"
    );


  if (
    modalEl &&
    window.bootstrap
  ) {

    bootstrap
      .Modal
      .getOrCreateInstance(
        modalEl
      )
      .show();
  }
}

function auditoriaDetalleCampo_(
  nombre,
  valor
) {

  const texto =
    auditoriaTieneValor_(
      valor
    )
      ? valor
      : "-";


  return (
    '<div class="aud-k">' +
      auditoriaHtml_(
        nombre
      ) +
    "</div>" +

    '<div class="aud-v">' +
      auditoriaHtml_(
        texto
      ) +
    "</div>"
  );
}

// =============================================================================
// PAGINACIÓN
// =============================================================================

function auditoriaCantidadPaginas_() {

  return Math.max(
    1,
    Math.ceil(
      AUD_FILTRADOS_.length /
      Math.max(
        1,
        AUD_POR_PAGINA_
      )
    )
  );
}

function auditoriaPaginaAnterior() {

  if (
    AUD_PAGINA_ >
    1
  ) {

    AUD_PAGINA_--;

    auditoriaRenderTabla_();

    auditoriaScrollArriba_();
  }
}

function auditoriaPaginaSiguiente() {

  const paginas =
    auditoriaCantidadPaginas_();


  if (
    AUD_PAGINA_ <
    paginas
  ) {

    AUD_PAGINA_++;

    auditoriaRenderTabla_();

    auditoriaScrollArriba_();
  }
}

function auditoriaActualizarPaginacion_() {

  const paginas =
    auditoriaCantidadPaginas_();


  const info =
    document.getElementById(
      "audPaginaInfo"
    );


  if (
    info
  ) {

    info.innerText =
      "Página " +
      AUD_PAGINA_ +
      " de " +
      paginas;
  }


  const anterior =
    document.getElementById(
      "audBtnAnterior"
    );


  const siguiente =
    document.getElementById(
      "audBtnSiguiente"
    );


  if (
    anterior
  ) {

    anterior.disabled =
      AUD_PAGINA_ <=
      1;
  }


  if (
    siguiente
  ) {

    siguiente.disabled =
      AUD_PAGINA_ >=
      paginas;
  }
}

function auditoriaScrollArriba_() {

  const tabla =
    document.querySelector(
      "#audModulo .aud-tabla-wrap"
    );


  if (
    tabla
  ) {

    tabla.scrollTop =
      0;
  }
}

// =============================================================================
// LIMPIAR FILTROS
// =============================================================================

function auditoriaLimpiarFiltros() {

  auditoriaSetValor_(
    "audFiltroDeposito",
    "TODOS"
  );

  auditoriaSetValor_(
    "audFiltroFecha",
    "TODO"
  );

  auditoriaSetValor_(
    "audFiltroUsuario",
    "TODOS"
  );

  auditoriaSetValor_(
    "audFiltroTipo",
    "TODOS"
  );

  auditoriaSetValor_(
    "audFiltroAccion",
    "TODAS"
  );

  auditoriaSetValor_(
    "audFiltroResultado",
    "TODOS"
  );

  auditoriaSetValor_(
    "audFiltroOrigen",
    "TODOS"
  );

  auditoriaSetValor_(
    "audFiltroCodigo",
    ""
  );

  auditoriaSetValor_(
    "audFiltroTexto",
    ""
  );

  auditoriaSetValor_(
    "audFechaDesde",
    ""
  );

  auditoriaSetValor_(
    "audFechaHasta",
    ""
  );


  auditoriaMostrarOcultarRango_();


  AUD_PAGINA_ =
    1;


  auditoriaAplicarFiltros();
}

