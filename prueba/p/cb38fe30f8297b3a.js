
// =========================================================
// ESTADO DEL MÓDULO
// =========================================================

var rsPaletasModuloInicializado = false;

var rsMenuReportesPreparado_ = false;

function rsPrepararMenuReportesSemanales(){if(typeof rsReIniciar_==="function")rsReIniciar_();rsMenuReportesPreparado_=true;if(!rsPaletasModuloInicializado)rsInicializarReportesSemanales();}

// =========================================================
// INICIALIZACIÓN
// =========================================================

function rsInicializarReportesSemanales() {
  const lunesInput =
    document.getElementById(
      "rsPaletasLunes"
    );

  if (!lunesInput) {
    return;
  }

  const deposito =
    rsDepositoActivo_();

  const badge =
    document.getElementById(
      "rsBadgeDepositoPaletas"
    );

  if (badge) {
    badge.innerText =
      deposito || "SIN DEPÓSITO";
  }

  if (!lunesInput.value) {
    lunesInput.value =
      rsLunesSugeridoIso_();
  }

  rsPaletasModuloInicializado = true;

  rsConsultarPaletasSemana();
}

// =========================================================
// DATOS DEL USUARIO
// =========================================================

function rsDatosUsuarioActivo_() {
  const usuario =
    typeof usuarioActivo !== "undefined" &&
    usuarioActivo
      ? usuarioActivo
      : {};

  return {
    rol:
      String(
        usuario.rol || ""
      ).trim(),

    perfil:
      String(
        usuario.clave || ""
      ).trim(),

    deposito:
      rsDepositoActivo_(),

    usuario:
      String(
        usuario.nombre ||
        usuario.usuario ||
        ""
      ).trim()
  };
}

function rsDepositoActivo_() {
  let deposito = "";

  if (
    typeof obtenerDepositoActivo ===
    "function"
  ) {
    deposito =
      obtenerDepositoActivo();
  }

  if (
    !deposito &&
    typeof usuarioActivo !==
      "undefined" &&
    usuarioActivo
  ) {
    deposito =
      usuarioActivo.deposito || "";
  }

  deposito =
    String(
      deposito || ""
    )
      .trim()
      .toUpperCase();

  if (
    deposito.indexOf("CAMPANA") >= 0 ||
    deposito.indexOf("F522") >= 0
  ) {
    return "CAMPANA";
  }

  if (
    deposito.indexOf("ESCOBAR") >= 0 ||
    deposito.indexOf("F708") >= 0 ||
    deposito.indexOf("F755") >= 0
  ) {
    return "ESCOBAR 2";
  }

  return deposito;
}

// =========================================================
// LUNES SUGERIDO
//
// Viernes, sábado o domingo:
// propone el lunes siguiente.
//
// Lunes:
// propone el mismo día.
//
// Martes a jueves:
// propone el lunes de esa semana.
// =========================================================

function rsLunesSugeridoIso_() {
  const hoy =
    new Date();

  hoy.setHours(
    0,
    0,
    0,
    0
  );

  const dia =
    hoy.getDay();

  const fecha =
    new Date(
      hoy
    );

  if (
    dia === 5 ||
    dia === 6 ||
    dia === 0
  ) {
    const diasHastaLunes =
      dia === 0
        ? 1
        : 8 - dia;

    fecha.setDate(
      fecha.getDate() +
      diasHastaLunes
    );

  } else {
    const diasDesdeLunes =
      (
        dia +
        6
      ) % 7;

    fecha.setDate(
      fecha.getDate() -
      diasDesdeLunes
    );
  }

  return rsFechaIsoLocal_(
    fecha
  );
}

function rsFechaIsoLocal_(
  fecha
) {
  const anio =
    fecha.getFullYear();

  const mes =
    String(
      fecha.getMonth() + 1
    ).padStart(
      2,
      "0"
    );

  const dia =
    String(
      fecha.getDate()
    ).padStart(
      2,
      "0"
    );

  return (
    anio +
    "-" +
    mes +
    "-" +
    dia
  );
}

// =========================================================
// CONSULTAR
// =========================================================

function rsConsultarPaletasSemana() {
  const lunes =
    document.getElementById(
      "rsPaletasLunes"
    );

  if (
    !lunes ||
    !lunes.value
  ) {
    rsMostrarEstadoPaletas_(
      "ERROR",
      "Seleccioná el lunes correspondiente."
    );

    return;
  }

  const datos =
    rsDatosUsuarioActivo_();

  datos.lunes =
    lunes.value;

  rsBloquearPaletas_(
    true,
    "Consultando..."
  );

  google.script.run
    .withSuccessHandler(
      function(respuesta) {
        rsBloquearPaletas_(
          false
        );

        if (
          !respuesta ||
          respuesta.status !== "OK"
        ) {
          rsMostrarEstadoPaletas_(
            "ERROR",
            respuesta &&
            respuesta.message
              ? respuesta.message
              : "No se pudo consultar la semana."
          );

          return;
        }

        const badge =
          document.getElementById(
            "rsBadgeDepositoPaletas"
          );

        if (badge) {
          badge.innerText =
            respuesta.deposito || "";
        }

        const aptas =
          document.getElementById(
            "rsPaletasAptas"
          );

        const rotas =
          document.getElementById(
            "rsPaletasRotas"
          );

        if (aptas) {
          aptas.value =
            respuesta.aptas === "" ||
            respuesta.aptas === null ||
            respuesta.aptas === undefined
              ? ""
              : respuesta.aptas;
        }

        if (rotas) {
          rotas.value =
            respuesta.rotas === "" ||
            respuesta.rotas === null ||
            respuesta.rotas === undefined
              ? ""
              : respuesta.rotas;
        }

        if (
          respuesta.encontrado
        ) {
          rsMostrarEstadoPaletas_(
            respuesta.estadoEnvio ===
              "ENVIADO"
              ? "OK"
              : "INFO",

            "Semana encontrada. Estado: " +
            (
              respuesta.estadoEnvio ||
              "PENDIENTE"
            ) +
            (
              respuesta.fechaEnvio
                ? " · Enviado: " +
                  respuesta.fechaEnvio
                : ""
            )
          );

        } else {
          rsMostrarEstadoPaletas_(
            "INFO",
            respuesta.message ||
            "Semana nueva."
          );
        }

        rsRenderHistoricoPaletas_(
          respuesta.historial || []
        );
      }
    )
    .withFailureHandler(
      function(error) {
        rsBloquearPaletas_(
          false
        );

        rsMostrarEstadoPaletas_(
          "ERROR",
          "Error consultando: " +
          rsMensajeError_(
            error
          )
        );
      }
    )
    .consultarPaletasSemanaApp(
      datos
    );
}

// =========================================================
// GUARDAR SIN ENVIAR
// =========================================================

function rsGuardarPaletasSemana() {
  const datos =
    rsRecolectarCargaPaletas_();

  if (!datos) {
    return;
  }

  rsBloquearPaletas_(
    true,
    "Guardando..."
  );

  google.script.run
    .withSuccessHandler(
      function(respuesta) {
        rsBloquearPaletas_(
          false
        );

        if (
          !respuesta ||
          respuesta.status !== "OK"
        ) {
          rsMostrarEstadoPaletas_(
            "ERROR",
            respuesta &&
            respuesta.message
              ? respuesta.message
              : "No se pudo guardar la carga."
          );

          return;
        }

        rsMostrarEstadoPaletas_(
          "OK",
          respuesta.message +
          " Lunes " +
          respuesta.lunes +
          " · Aptas: " +
          respuesta.aptas +
          " · Rotas: " +
          respuesta.rotas
        );

        rsConsultarPaletasSemana();
      }
    )
    .withFailureHandler(
      function(error) {
        rsBloquearPaletas_(
          false
        );

        rsMostrarEstadoPaletas_(
          "ERROR",
          "Error guardando: " +
          rsMensajeError_(
            error
          )
        );
      }
    )
    .guardarPaletasSemanaApp(
      datos
    );
}

// =========================================================
// GUARDAR Y ENVIAR
// =========================================================

async function rsGuardarYEnviarPaletasSemana() {
  const datos =
    rsRecolectarCargaPaletas_();

  if (!datos) {
    return;
  }

  const confirmar =
    (await t24Confirmar(
      "Se guardará y enviará el reporte de Paletas CHEP.\n\n" +
      "Depósito: " +
      datos.deposito +
      "\n" +
      "Lunes: " +
      rsFechaPantalla_(
        datos.lunes
      ) +
      "\n" +
      "Aptas: " +
      datos.aptas +
      "\n" +
      "Rotas: " +
      (
        datos.rotas === ""
          ? "último valor guardado"
          : datos.rotas
      ) +
      "\n\n" +
      "¿Continuar?"
    ));

  if (!confirmar) {
    return;
  }

  rsBloquearPaletas_(
    true,
    "Generando archivo y enviando..."
  );

  google.script.run
    .withSuccessHandler(
      function(respuesta) {
        rsBloquearPaletas_(
          false
        );

        if (
          !respuesta ||
          respuesta.status !== "OK"
        ) {
          rsMostrarEstadoPaletas_(
            "ERROR",
            respuesta &&
            respuesta.message
              ? respuesta.message
              : "No se pudo enviar el reporte."
          );

          return;
        }

        rsMostrarEstadoPaletas_(
          "OK",
          respuesta.message
        );

        rsConsultarPaletasSemana();
      }
    )
    .withFailureHandler(
      function(error) {
        rsBloquearPaletas_(
          false
        );

        rsMostrarEstadoPaletas_(
          "ERROR",
          "Error enviando: " +
          rsMensajeError_(
            error
          )
        );
      }
    )
    .guardarYEnviarReportePaletasApp(
      datos
    );
}

// =========================================================
// RECOLECTAR Y VALIDAR
// =========================================================

function rsRecolectarCargaPaletas_() {
  const lunes =
    document.getElementById(
      "rsPaletasLunes"
    );

  const aptas =
    document.getElementById(
      "rsPaletasAptas"
    );

  const rotas =
    document.getElementById(
      "rsPaletasRotas"
    );

  if (
    !lunes ||
    !lunes.value
  ) {
    rsMostrarEstadoPaletas_(
      "ERROR",
      "Seleccioná el lunes correspondiente."
    );

    return null;
  }

  if (
    !aptas ||
    String(
      aptas.value
    ).trim() === ""
  ) {
    rsMostrarEstadoPaletas_(
      "ERROR",
      "Cargá la cantidad de Paletas CHEP aptas."
    );

    if (aptas) {
      aptas.focus();
    }

    return null;
  }

  const aptasNumero =
    Number(
      aptas.value
    );

  if (
    !Number.isInteger(
      aptasNumero
    ) ||
    aptasNumero < 0
  ) {
    rsMostrarEstadoPaletas_(
      "ERROR",
      "Paletas aptas debe ser un número entero mayor o igual a cero."
    );

    aptas.focus();

    return null;
  }

  if (
    rotas &&
    String(
      rotas.value
    ).trim() !== ""
  ) {
    const rotasNumero =
      Number(
        rotas.value
      );

    if (
      !Number.isInteger(
        rotasNumero
      ) ||
      rotasNumero < 0
    ) {
      rsMostrarEstadoPaletas_(
        "ERROR",
        "Paletas rotas debe ser un número entero mayor o igual a cero."
      );

      rotas.focus();

      return null;
    }
  }

  const datos =
    rsDatosUsuarioActivo_();

  datos.lunes =
    lunes.value;

  datos.aptas =
    aptasNumero;

  datos.rotas =
    rotas &&
    String(
      rotas.value
    ).trim() !== ""
      ? Number(
          rotas.value
        )
      : "";

  return datos;
}

// =========================================================
// HISTÓRICO
// =========================================================

function rsRenderHistoricoPaletas_(
  historial
) {
  historial =
    Array.isArray(
      historial
    )
      ? historial
      : [];

  const tbody =
    document.getElementById(
      "rsTablaHistoricoPaletas"
    );

  const badge =
    document.getElementById(
      "rsCantidadHistoricoPaletas"
    );

  if (badge) {
    badge.innerText =
      historial.length +
      (
        historial.length === 1
          ? " semana"
          : " semanas"
      );
  }

  if (!tbody) {
    return;
  }

  if (!historial.length) {
    tbody.innerHTML =
      '<tr>' +
        '<td colspan="6" class="text-center text-muted py-4">' +
          "Sin información cargada." +
        "</td>" +
      "</tr>";

    return;
  }

  let html = "";

  historial.forEach(
    function(registro) {
      const enviado =
        String(
          registro.estadoEnvio || ""
        ).toUpperCase() ===
        "ENVIADO";

      const estadoHtml =
        enviado
          ? '<span class="badge bg-success">ENVIADO</span>'
          : (
              String(
                registro.estadoEnvio || ""
              ).toUpperCase() ===
              "HISTORICO"
                ? '<span class="badge bg-secondary">HISTÓRICO</span>'
                : '<span class="badge bg-warning text-dark">PENDIENTE</span>'
            );

      let archivoHtml =
        '<span class="text-muted">—</span>';

      if (
        registro.urlDescarga
      ) {
        archivoHtml =
          '<a ' +
            'href="' +
            rsEscaparHtmlPantalla_(
              registro.urlDescarga
            ) +
            '" ' +
            'target="_blank" ' +
            'class="btn btn-outline-primary btn-sm">' +
            "Descargar" +
          "</a>";
      }

      html +=
        "<tr>" +

          '<td class="text-nowrap">' +
            rsEscaparHtmlPantalla_(
              registro.lunes
            ) +
          "</td>" +

          '<td class="text-end fw-bold">' +
            rsValorHistorico_(
              registro.aptas
            ) +
          "</td>" +

          '<td class="text-end fw-bold">' +
            rsValorHistorico_(
              registro.rotas
            ) +
          "</td>" +

          "<td>" +
            estadoHtml +
          "</td>" +

          '<td class="text-nowrap small">' +
            rsEscaparHtmlPantalla_(
              registro.fechaEnvio || ""
            ) +
          "</td>" +

          '<td class="text-center">' +
            archivoHtml +
          "</td>" +

        "</tr>";
    }
  );

  tbody.innerHTML =
    html;
}

function rsValorHistorico_(
  valor
) {
  if (
    valor === "" ||
    valor === null ||
    valor === undefined
  ) {
    return "—";
  }

  return rsEscaparHtmlPantalla_(
    valor
  );
}

// =========================================================
// ESTADO Y BOTONES
// =========================================================

function rsBloquearPaletas_(
  bloquear,
  texto
) {
  [
    "rsBtnActualizarPaletas",
    "rsBtnGuardarPaletas",
    "rsBtnEnviarPaletas",
    "rsPaletasLunes",
    "rsPaletasAptas",
    "rsPaletasRotas"
  ].forEach(
    function(id) {
      const elemento =
        document.getElementById(
          id
        );

      if (elemento) {
        elemento.disabled =
          !!bloquear;
      }
    }
  );

  const progreso =
    document.getElementById(
      "rsPaletasProgreso"
    );

  const barra =
    document.getElementById(
      "rsPaletasBarra"
    );

  if (progreso) {
    progreso.classList.toggle(
      "d-none",
      !bloquear
    );
  }

  if (
    barra &&
    texto
  ) {
    barra.innerText =
      texto;
  }
}

function rsMostrarEstadoPaletas_(
  tipo,
  mensaje
) {
  const estado =
    document.getElementById(
      "rsPaletasEstadoSemana"
    );

  if (!estado) {
    return;
  }

  tipo =
    String(
      tipo || "INFO"
    ).toUpperCase();

  let clase =
    "alert-info";

  if (
    tipo === "OK"
  ) {
    clase =
      "alert-success";
  }

  if (
    tipo === "ERROR"
  ) {
    clase =
      "alert-danger";
  }

  if (
    tipo === "ADVERTENCIA"
  ) {
    clase =
      "alert-warning";
  }

  estado.className =
    "alert " +
    clase +
    " small mt-3 mb-0";

  estado.innerText =
    mensaje || "";
}

// =========================================================
// UTILIDADES
// =========================================================

function rsFechaPantalla_(
  fechaIso
) {
  const partes =
    String(
      fechaIso || ""
    ).split(
      "-"
    );

  if (
    partes.length !== 3
  ) {
    return fechaIso;
  }

  return (
    partes[2] +
    "/" +
    partes[1] +
    "/" +
    partes[0]
  );
}

function rsMensajeError_(
  error
) {
  if (!error) {
    return "Error desconocido.";
  }

  return (
    error.message ||
    String(
      error
    )
  );
}

function rsEscaparHtmlPantalla_(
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
      "&#39;"
    );
}

