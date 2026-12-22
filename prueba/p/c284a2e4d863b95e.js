
let rmRowsActuales = [];

let rmCambiosPendientes = {};

let rmEdicionHabilitada = {};

let rmHistoricoInicializado = false;

let rmHistoricoCargando = false;

const RM_FILAS_POR_BLOQUE_ = 20;

// =====================================================
// OBTENER FILTROS
// =====================================================

function rmObtenerFiltrosHistorico_() {

  return {

    deposito:
      document
        .getElementById(
          "rmDeposito"
        )
        .value,

    desde:
      document
        .getElementById(
          "rmDesde"
        )
        .value
        .trim(),

    hasta:
      document
        .getElementById(
          "rmHasta"
        )
        .value
        .trim(),

    tipo:
      document
        .getElementById(
          "rmTipo"
        )
        .value,

    codigo:
      document
        .getElementById(
          "rmCodigo"
        )
        .value
        .trim()

  };
}

// =====================================================
// CONSULTAR HISTÓRICO
// =====================================================

function rmBuscarRoturasMenu() {

  if (rmHistoricoCargando) {
    return;
  }

  const estado =
    document.getElementById(
      "rmEstado"
    );

  const tabla =
    document.getElementById(
      "rmTabla"
    );

  const boton =
    document.getElementById(
      "rmBtnActualizar"
    );

  rmHistoricoCargando = true;

  rmSetBotonHistorico_(
    boton,
    true,
    "Consultando..."
  );

  estado.className =
    "alert alert-warning small mb-3";

  estado.innerText =
    "Leyendo históricos de Campana y Escobar 2...";

  tabla.innerHTML = `
    <div class="text-center my-4">
      <div
        class="spinner-border spinner-border-sm"
        role="status">
      </div>

      <span class="ms-2">
        Consultando roturas...
      </span>
    </div>`;

  google.script.run

    .withSuccessHandler(
      function(res) {

        rmHistoricoCargando = false;

        rmSetBotonHistorico_(
          boton,
          false,
          "🔄 Actualizar"
        );

        if (
          !res ||
          res.status !== "OK"
        ) {

          estado.className =
            "alert alert-danger small mb-3";

          estado.innerText =
            res && res.message
              ? res.message
              : "No se pudo consultar el histórico.";

          tabla.innerHTML = "";

          return;
        }

        rmRowsActuales =
  res.rows || [];

rmCantidadVisible_ =
  RM_FILAS_POR_BLOQUE_;

rmCambiosPendientes = {};

        rmEdicionHabilitada = {};

        rmHistoricoInicializado = true;

        rmRenderTablaHistorico_(
          rmRowsActuales
        );

        rmActualizarEstadoResumen_();
      }
    )

    .withFailureHandler(
      function(err) {

        rmHistoricoCargando = false;

        rmSetBotonHistorico_(
          boton,
          false,
          "🔄 Actualizar"
        );

        estado.className =
          "alert alert-danger small mb-3";

        estado.innerText =
          "Error consultando el histórico: " +
          (
            err && err.message
              ? err.message
              : err
          );

        tabla.innerHTML = "";
      }
    )

    .rmConsultarRoturasMenu(
      rmObtenerFiltrosHistorico_()
    );
}

// =====================================================
// MOSTRAR TABLA
// =====================================================
function rmRenderTablaHistorico_(rows) {

  const contenedor =
    document.getElementById(
      "rmTabla"
    );

  rows =
    Array.isArray(rows)
      ? rows
      : [];

  if (!rows.length) {

    contenedor.innerHTML = `
      <div class="alert alert-info small mb-0">
        No se encontraron roturas con esos filtros.
      </div>`;

    return;
  }

  const totalFilas =
    rows.length;

  const filasVisibles =
    rows.slice(
      0,
      rmCantidadVisible_
    );

  let html = `
    <div class="table-responsive">

      <table
        class="table table-sm table-bordered table-hover align-middle">

        <thead class="table-dark">

          <tr>
            <th>Fecha</th>
            <th>Depósito</th>
            <th>Tipo</th>
            <th>Nave</th>
            <th>Código</th>

            <th style="min-width:260px;">
              Descripción
            </th>

            <th class="text-end">
              Pallets
            </th>

            <th style="min-width:145px;">
              Bultos rotos
            </th>

            <th style="width:105px;">
              Acción
            </th>
          </tr>

        </thead>

        <tbody>`;

  filasVisibles.forEach(
    function(row, index) {

      const tieneValor =
        row.bultosCargados === true;

      const editando =
        rmEdicionHabilitada[
          row.id
        ] === true;

      const cambio =
        rmCambiosPendientes[
          row.id
        ];

      const valorMostrar =
        cambio
          ? cambio.bultosRotos
          : row.bultosRotos;

      const deshabilitado =
        tieneValor &&
        !editando;

      const claseInput =
        cambio
          ? "border-primary bg-primary-subtle"
          : tieneValor
            ? "bg-light"
            : "border-warning bg-warning-subtle";

      let accion = "";

      if (
        tieneValor &&
        !editando
      ) {

        accion = `
          <button
            class="btn btn-outline-primary btn-sm w-100"
            type="button"
            onclick="rmHabilitarEdicionHistorico_(${index})">

            ✏️ Editar

          </button>`;

      } else if (
        tieneValor &&
        editando
      ) {

        accion = `
          <button
            class="btn btn-outline-secondary btn-sm w-100"
            type="button"
            onclick="rmCancelarEdicionHistorico_(${index})">

            ↩️ Cancelar

          </button>`;

      } else {

        accion = `
          <span
            class="badge bg-warning text-dark w-100 py-2">

            Completar

          </span>`;
      }

      const badgeTipo =
        row.tipo === "IP"
          ? "bg-danger"
          : row.tipo === "ESTIBA"
            ? "bg-warning text-dark"
            : "bg-primary";

      html += `
        <tr>

          <td class="text-nowrap">
            ${rmEscHistorico_(row.fecha)}${row.fechaCarga && row.fechaCarga !== row.fecha ? `<div class="small text-muted">cargada ${rmEscHistorico_(String(row.fechaCarga).slice(0, 5))}</div>` : ""}
          </td>

          <td class="text-nowrap fw-bold">
            ${rmEscHistorico_(row.deposito)}
          </td>

          <td>
            <span class="badge ${badgeTipo}">
              ${rmEscHistorico_(row.tipo)}
            </span>
          </td>

          <td>
            ${rmEscHistorico_(
              row.nave ||
              "SIN NAVE"
            )}
          </td>

          <td class="fw-bold">
            ${rmEscHistorico_(row.codigo)}
          </td>

          <td>
            ${rmEscHistorico_(row.descripcion)}
          </td>

          <td class="text-end">
            ${rmEscHistorico_(row.pallets)}
          </td>

          <td>

            <input
              id="rmBultos_${index}"
              type="number"
              class="form-control form-control-sm text-end fw-bold ${claseInput}"
              min="0"
              step="1"
              inputmode="numeric"
              value="${rmEscAttrHistorico_(valorMostrar)}"
              ${deshabilitado ? "disabled" : ""}
              oninput="rmMarcarCambioHistorico_(${index}, this.value)">

          </td>

          <td>
            ${accion}
          </td>

        </tr>`;
    }
  );

  html += `
        </tbody>
      </table>
    </div>

    <div
      class="d-flex justify-content-between align-items-center flex-wrap gap-2 mt-2">

      <div class="small text-muted">

        Mostrando
        <b>${filasVisibles.length}</b>
        de
        <b>${totalFilas}</b>
        registros.

      </div>

      ${
        filasVisibles.length < totalFilas
          ? `
            <button
              class="btn btn-outline-dark btn-sm fw-bold"
              type="button"
              onclick="rmVerMasHistorico_()">

              Ver 20 más

            </button>
          `
          : ""
      }

    </div>`;

  contenedor.innerHTML =
    html;
}

function rmVerMasHistorico_() {

  rmCantidadVisible_ +=
    RM_FILAS_POR_BLOQUE_;

  rmRenderTablaHistorico_(
    rmRowsActuales
  );
}

// =====================================================
// HABILITAR EDICIÓN
// =====================================================

function rmHabilitarEdicionHistorico_(index) {

  const row =
    rmRowsActuales[index];

  if (!row) {
    return;
  }

  rmEdicionHabilitada[
    row.id
  ] = true;

  rmRenderTablaHistorico_(
    rmRowsActuales
  );

  const input =
    document.getElementById(
      "rmBultos_" + index
    );

  if (input) {

    input.focus();

    input.select();
  }
}

// =====================================================
// CANCELAR EDICIÓN
// =====================================================

function rmCancelarEdicionHistorico_(index) {

  const row =
    rmRowsActuales[index];

  if (!row) {
    return;
  }

  delete rmEdicionHabilitada[
    row.id
  ];

  delete rmCambiosPendientes[
    row.id
  ];

  rmRenderTablaHistorico_(
    rmRowsActuales
  );

  rmActualizarEstadoResumen_();
}

// =====================================================
// MARCAR CAMBIO
// =====================================================

function rmMarcarCambioHistorico_(
  index,
  valor
) {

  const row =
    rmRowsActuales[index];

  if (!row) {
    return;
  }

  const nuevoValor =
    String(
      valor === null ||
      valor === undefined
        ? ""
        : valor
    ).trim();

  const valorOriginal =
    row.bultosRotos === "" ||
    row.bultosRotos === null ||
    row.bultosRotos === undefined
      ? ""
      : String(
          row.bultosRotos
        );

  if (
    nuevoValor ===
    valorOriginal
  ) {

    delete rmCambiosPendientes[
      row.id
    ];

  } else {

    rmCambiosPendientes[
      row.id
    ] = {

      id:
        row.id,

      firma:
        row.firma,

      bultosRotos:
        nuevoValor
    };
  }

  rmActualizarEstadoResumen_();
}

// =====================================================
// GUARDAR CAMBIOS
// =====================================================

function rmGuardarCambiosHistorico_() {

  const cambios =
    Object
      .keys(
        rmCambiosPendientes
      )
      .map(
        function(id) {
          return rmCambiosPendientes[id];
        }
      );

  if (!cambios.length) {

    rmSetEstadoHistorico_(
      "INFO",
      "No hay cambios pendientes para guardar."
    );

    return;
  }

  for (
    let i = 0;
    i < cambios.length;
    i++
  ) {

    const valor =
      String(
        cambios[i].bultosRotos === null ||
        cambios[i].bultosRotos === undefined
          ? ""
          : cambios[i].bultosRotos
      ).trim();

    // 29/11/2026: vacío = sin cargar (se borra el valor del Excel).
    if (valor === "") {
      cambios[i].bultosRotos = "";
      continue;
    }

    if (
      !/^\d+$/.test(
        valor
      )
    ) {

      rmSetEstadoHistorico_(
        "ERROR",
        "Todos los bultos rotos deben ser números enteros mayores o iguales a 0, o vacío para dejarla sin cargar."
      );

      return;
    }

    cambios[i].bultosRotos =
      Number(
        valor
      );
  }

  const boton =
    document.getElementById(
      "rmBtnGuardar"
    );

  rmSetBotonHistorico_(
    boton,
    true,
    "Guardando..."
  );

  rmSetEstadoHistorico_(
    "INFO",
    "Guardando cambios en los históricos originales..."
  );

  google.script.run

    .withSuccessHandler(
      function(res) {

        rmSetBotonHistorico_(
          boton,
          false,
          "💾 Guardar cambios"
        );

        if (
          !res ||
          res.status !== "OK"
        ) {

          rmSetEstadoHistorico_(
            "ERROR",
            res && res.message
              ? res.message
              : "No se pudieron guardar los cambios."
          );

          return;
        }

        (
          res.guardados || []
        ).forEach(
          function(guardado) {

            const row =
              rmRowsActuales.find(
                function(item) {
                  return (
                    item.id ===
                    guardado.id
                  );
                }
              );

            if (row) {

              row.bultosRotos =
                guardado.bultosRotos;

              row.bultosCargados =
                guardado.bultosRotos !== "" && guardado.bultosRotos !== null && guardado.bultosRotos !== undefined;
            }

            delete rmCambiosPendientes[
              guardado.id
            ];

            delete rmEdicionHabilitada[
              guardado.id
            ];
          }
        );

        rmRenderTablaHistorico_(
          rmRowsActuales
        );

        rmSetEstadoHistorico_(
          "OK",
          res.message ||
          "Cambios guardados correctamente."
        );
      }
    )

    .withFailureHandler(
      function(err) {

        rmSetBotonHistorico_(
          boton,
          false,
          "💾 Guardar cambios"
        );

        rmSetEstadoHistorico_(
          "ERROR",
          "Error guardando cambios: " +
          (
            err && err.message
              ? err.message
              : err
          )
        );
      }
    )

    .rmGuardarBultosRotosMenu({
      cambios:
        cambios
    });
}

// =====================================================
// DESCARGAR EXCEL
// =====================================================

function rmDescargarExcelHistorico_() {

  if (!rmRowsActuales.length) {

    rmSetEstadoHistorico_(
      "ERROR",
      "No hay datos para descargar."
    );

    return;
  }

  if (
    Object.keys(
      rmCambiosPendientes
    ).length
  ) {

    rmSetEstadoHistorico_(
      "ERROR",
      "Guardá primero los cambios pendientes antes de descargar."
    );

    return;
  }

  let html = `
    <html>

      <head>
        <meta charset="UTF-8">
      </head>

      <body>

        <table border="1">

          <thead>

            <tr>
              <th>FECHA</th>
              <th>DEPOSITO</th>
              <th>TIPO</th>
              <th>NAVE</th>
              <th>CODIGO</th>
              <th>DESCRIPCION</th>
              <th>PALLETS</th>
              <th>BULTOS ROTOS</th>
            </tr>

          </thead>

          <tbody>`;

  rmRowsActuales.forEach(
    function(row) {

      html += `
        <tr>

          <td>
            ${rmEscHistorico_(row.fecha)}
          </td>

          <td>
            ${rmEscHistorico_(row.deposito)}
          </td>

          <td>
            ${rmEscHistorico_(row.tipo)}
          </td>

          <td>
            ${rmEscHistorico_(row.nave)}
          </td>

          <td>
            ${rmEscHistorico_(row.codigo)}
          </td>

          <td>
            ${rmEscHistorico_(row.descripcion)}
          </td>

          <td>
            ${rmEscHistorico_(row.pallets)}
          </td>

          <td>
            ${rmEscHistorico_(row.bultosRotos)}
          </td>

        </tr>`;
    }
  );

  html += `
          </tbody>

        </table>

      </body>

    </html>`;

  const blob =
    new Blob(
      [html],
      {
        type:
          "application/vnd.ms-excel;charset=utf-8"
      }
    );

  const url =
    URL.createObjectURL(
      blob
    );

  const enlace =
    document.createElement(
      "a"
    );

  const deposito =
    document
      .getElementById(
        "rmDeposito"
      )
      .value
      .replace(
        /\s+/g,
        "_"
      );

  enlace.href =
    url;

  enlace.download =
    "Historico_Roturas_" +
    deposito +
    ".xls";

  document.body.appendChild(
    enlace
  );

  enlace.click();

  document.body.removeChild(
    enlace
  );

  URL.revokeObjectURL(
    url
  );
}

// =====================================================
// ENVIAR POR MAIL
// =====================================================

function rmEnviarHistoricoPorMail_() {

  if (!rmRowsActuales.length) {

    rmSetEstadoHistorico_(
      "ERROR",
      "No hay datos para enviar."
    );

    return;
  }

  if (
    Object.keys(
      rmCambiosPendientes
    ).length
  ) {

    rmSetEstadoHistorico_(
      "ERROR",
      "Guardá primero los cambios pendientes antes de enviar el mail."
    );

    return;
  }

  const boton =
    document.getElementById(
      "rmBtnMail"
    );

  rmSetBotonHistorico_(
    boton,
    true,
    "Enviando..."
  );

  rmSetEstadoHistorico_(
    "INFO",
    "Preparando Excel y enviando el histórico..."
  );

  google.script.run

    .withSuccessHandler(
      function(res) {

        rmSetBotonHistorico_(
          boton,
          false,
          "📧 Enviar por mail"
        );

        if (
          !res ||
          res.status !== "OK"
        ) {

          rmSetEstadoHistorico_(
            "ERROR",
            res && res.message
              ? res.message
              : "No se pudo enviar el histórico."
          );

          return;
        }

        rmSetEstadoHistorico_(
          "OK",
          res.message ||
          "Histórico enviado correctamente."
        );
      }
    )

    .withFailureHandler(
      function(err) {

        rmSetBotonHistorico_(
          boton,
          false,
          "📧 Enviar por mail"
        );

        rmSetEstadoHistorico_(
          "ERROR",
          "Error enviando histórico: " +
          (
            err && err.message
              ? err.message
              : err
          )
        );
      }
    )

    .rmEnviarHistoricoRoturasMail(
      rmObtenerFiltrosHistorico_()
    );
}

// =====================================================
// RESUMEN
// =====================================================

function rmActualizarEstadoResumen_() {

  const pendientes =
    Object.keys(
      rmCambiosPendientes
    ).length;

  if (pendientes) {

    rmSetEstadoHistorico_(
      "INFO",
      rmRowsActuales.length +
      " registro(s). Cambios pendientes: " +
      pendientes +
      "."
    );

    return;
  }

  rmSetEstadoHistorico_(
    "OK",
    rmRowsActuales.length +
    " registro(s) cargado(s)."
  );
}

// =====================================================
// ESTADO
// =====================================================

function rmSetEstadoHistorico_(
  tipo,
  mensaje
) {

  const estado =
    document.getElementById(
      "rmEstado"
    );

  if (!estado) {
    return;
  }

  let clase =
    "alert alert-info small mb-3";

  if (tipo === "OK") {

    clase =
      "alert alert-success small mb-3";
  }

  if (tipo === "ERROR") {

    clase =
      "alert alert-danger small mb-3";
  }

  estado.className =
    clase;

  estado.innerText =
    mensaje || "";
}

// =====================================================
// BOTONES
// =====================================================

function rmSetBotonHistorico_(
  boton,
  deshabilitado,
  texto
) {

  if (!boton) {
    return;
  }

  boton.disabled =
    deshabilitado === true;

  boton.innerText =
    texto || "";
}

// =====================================================
// FORMATEAR FECHA
// =====================================================

function rmFormatearFechaHistorico_(
  input
) {

  let valor =
    String(
      input.value || ""
    )
      .replace(
        /\D/g,
        ""
      )
      .slice(
        0,
        8
      );

  if (
    valor.length <= 2
  ) {

    input.value =
      valor;

    return;
  }

  if (
    valor.length <= 4
  ) {

    input.value =
      valor.slice(
        0,
        2
      ) +
      "/" +
      valor.slice(
        2
      );

    return;
  }

  input.value =
    valor.slice(
      0,
      2
    ) +
    "/" +
    valor.slice(
      2,
      4
    ) +
    "/" +
    valor.slice(
      4
    );
}

// =====================================================
// ESCAPAR HTML
// =====================================================

function rmEscHistorico_(valor) {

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
    );
}

function rmEscAttrHistorico_(valor) {

  return rmEscHistorico_(
    valor
  ).replace(
    /'/g,
    "&#039;"
  );
}

