
let kpiConfPanelActual = null;

let kpiConfGraficoAnualInstancia = null;

let kpiConfGraficoComparativoInstancia = null;

let kpiConfSelectAniosPreparado = false;

let kpiConfPluginRegistrado = false;

/*
 * Caché visual.
 * Solo recuerda la última consulta.
 * No procesa ni recalcula Confiabilidad.
 */
let kpiConfClavePanelActual_ = "";

let kpiConfCargandoClave_ = "";

// =========================================================================
// ETIQUETAS DE VALORES SOBRE LOS GRÁFICOS
// =========================================================================
const kpiConfEtiquetasPlugin = {
  id: "kpiConfEtiquetas",

  afterDatasetsDraw: function(chart, args, opciones) {

    // Solo ejecutar este plugin cuando el gráfico
    // lo habilite expresamente.
    if (
      !opciones ||
      opciones.enabled !== true
    ) {
      return;
    }

    const ctx =
      chart.ctx;

    ctx.save();

    chart.data.datasets.forEach(
      function(dataset, datasetIndex) {

        if (
          dataset.esObjetivo
        ) {
          return;
        }

        const meta =
          chart.getDatasetMeta(
            datasetIndex
          );

        if (
          !meta ||
          meta.hidden
        ) {
          return;
        }

        meta.data.forEach(
          function(elemento, indice) {

            const valor =
              dataset.data[indice];

            if (
              valor === null ||
              valor === undefined ||
              valor === "" ||
              isNaN(Number(valor))
            ) {
              return;
            }

            const posicion =
              elemento.tooltipPosition();

            const texto =
              Number(valor)
                .toFixed(2)
                .replace(".", ",") +
              "%";

            ctx.font =
              opciones.font ||
              "bold 10px Arial";

            ctx.textAlign =
              "center";

            ctx.textBaseline =
              "bottom";

            ctx.fillStyle =
              opciones.color ||
              "#212529";

            let desplazamiento =
              7;

            if (
              chart.config.type ===
              "line"
            ) {
              desplazamiento =
                8 +
                datasetIndex * 9;
            }

            ctx.fillText(
              texto,
              posicion.x,
              posicion.y -
                desplazamiento
            );
          }
        );
      }
    );

    ctx.restore();
  }
};

function kpiConfRegistrarPlugin() {
  if (
    typeof Chart === "undefined"
  ) {
    return;
  }

  if (
    kpiConfPluginRegistrado
  ) {
    return;
  }

  Chart.register(
    kpiConfEtiquetasPlugin
  );

  kpiConfPluginRegistrado =
    true;
}

// =========================================================================
// INICIALIZACIÓN
// =========================================================================

function kpiConfPrepararSelectAnios() {
  const select =
    document.getElementById(
      "kpiConfAnio"
    );

  if (!select) {
    return;
  }

  if (
    kpiConfSelectAniosPreparado &&
    select.options.length
  ) {
    return;
  }

  const anioActual =
    new Date().getFullYear();

  const valorAnterior =
    Number(
      select.value ||
      anioActual
    );

  let html = "";

  for (
    let anio =
      anioActual + 2;
    anio >= 2023;
    anio--
  ) {
    html +=
      '<option value="' +
      anio +
      '">' +
      anio +
      "</option>";
  }

  select.innerHTML =
    html;

  const existeAnterior =
    Array.from(
      select.options
    ).some(
      function(opcion) {
        return Number(
          opcion.value
        ) === valorAnterior;
      }
    );

  select.value =
    existeAnterior
      ? String(valorAnterior)
      : String(anioActual);

  kpiConfSelectAniosPreparado =
    true;
}

function kpiConfPrepararMesCarga() {
  const mesEl =
    document.getElementById(
      "kpiConfCargaMes"
    );

  const anioEl =
    document.getElementById(
      "kpiConfAnio"
    );

  if (
    !mesEl ||
    !anioEl
  ) {
    return;
  }

  if (
    !mesEl.value
  ) {
    const anioElegido =
      Number(
        anioEl.value ||
        0
      );

    mesEl.value =
      anioElegido ===
      new Date().getFullYear()
        ? String(
            new Date().getMonth() +
            1
          )
        : "1";
  }
}

// =========================================================================
// CARGA PRINCIPAL
// =========================================================================
// =========================================================================
// ÚLTIMOS INVENTARIOS (referencia rápida arriba del panel)
// Se pinta al instante con la copia guardada en el navegador y se
// actualiza en segundo plano con una consulta liviana (caché 10 min).
// =========================================================================
const KPI_CONF_ULT_INV_LS_ = "T24_KPI_ULTIMOS_INVENTARIOS";
let kpiConfUltInvConsultado_ = false;

function kpiConfUltInvRender_(res) {
  const cont = document.getElementById("kpiConfUltInv");
  if (!cont || !res || !res.depositos) return;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  const html = ["CAMPANA", "ESCOBAR 2"].map(function(dep) {
    const lista = res.depositos[dep] || [];
    if (!lista.length) {
      return '<div class="border rounded px-3 py-2 bg-light small"><b>' + kpiConfEsc(dep) + '</b> · sin inventarios cargados</div>';
    }
    const ult = lista[0];
    const p = String(ult.key || "").split("-");
    const dias = p.length === 3 ? Math.round((hoy - new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]))) / 86400000) : null;
    const previos = lista.slice(1).map(function(x) { return kpiConfEsc(x.fecha); }).join(" · ");
    return '<div class="border rounded px-3 py-2 bg-white shadow-sm small">' +
      '<div class="text-muted">Último inventario · <b class="text-dark">' + kpiConfEsc(dep) + '</b></div>' +
      '<div class="fs-5 fw-bold">' + kpiConfEsc(ult.fecha) +
      (dias !== null ? ' <span class="badge ' + (dias > 35 ? 'bg-danger' : 'bg-secondary') + ' align-middle">hace ' + dias + ' d</span>' : '') +
      '</div>' +
      (previos ? '<div class="text-muted">Anteriores: ' + previos + '</div>' : '') +
      '</div>';
  }).join("");
  cont.innerHTML = html;
}

function kpiConfUltInvCargar_(forzar) {
  try {
    const guardado = JSON.parse(localStorage.getItem(KPI_CONF_ULT_INV_LS_) || "null");
    if (guardado) kpiConfUltInvRender_(guardado);
  } catch (e) {}

  if (kpiConfUltInvConsultado_ && forzar !== true) return;
  kpiConfUltInvConsultado_ = true;

  google.script.run
    .withSuccessHandler(function(res) {
      if (!res || res.status !== "OK") return;
      kpiConfUltInvRender_(res);
      try { localStorage.setItem(KPI_CONF_ULT_INV_LS_, JSON.stringify(res)); } catch (e) {}
    })
    .withFailureHandler(function(err) {
      kpiConfUltInvConsultado_ = false;
      console.warn("Últimos inventarios:", err);
    })
    .obtenerUltimosInventariosKpiWeb({ forzar: forzar === true });
}

function kpiConfCargar(forzar) {

  kpiConfUltInvCargar_(forzar === true);

  kpiConfPrepararSelectAnios();
  kpiConfPrepararMesCarga();
  kpiConfRegistrarPlugin();


  const depEl =
    document.getElementById(
      "kpiConfDeposito"
    );

  const anioEl =
    document.getElementById(
      "kpiConfAnio"
    );

  const cantidadEl =
    document.getElementById(
      "kpiConfCantidadAnios"
    );


  if (
    !depEl ||
    !anioEl ||
    !cantidadEl
  ) {

    alert(
      "No encuentro los filtros de Confiabilidad."
    );

    return;
  }


  const deposito =
    depEl.value ||
    "CAMPANA";

  const anio =
    Number(
      anioEl.value ||
      new Date().getFullYear()
    );

  const cantidadAnios =
    Number(
      cantidadEl.value ||
      2
    );


  const claveConsulta =
    [
      deposito,
      anio,
      cantidadAnios
    ].join("|");


  /*
   * Ya tenemos exactamente este panel
   * durante esta apertura.
   */
  if (
    forzar !== true &&
    kpiConfPanelActual &&
    kpiConfClavePanelActual_ ===
      claveConsulta
  ) {

    kpiConfRenderPanel(
      kpiConfPanelActual
    );


    kpiConfSetEstado(
      "Datos cargados.",
      "success"
    );

    return;
  }


  /*
   * Evita dos consultas simultáneas
   * exactamente iguales.
   */
  if (
    kpiConfCargandoClave_ ===
      claveConsulta
  ) {
    return;
  }


  kpiConfCargandoClave_ =
    claveConsulta;


  kpiConfSetEstado(
    "Consultando Confiabilidad de " +
    deposito +
    " / " +
    anio +
    "...",
    "info"
  );


  google.script.run

    .withSuccessHandler(
      function(res) {

        kpiConfCargandoClave_ =
          "";


        if (
          !res ||
          res.status !== "OK"
        ) {

          kpiConfSetEstado(
            res &&
            res.message
              ? res.message
              : "No se pudo consultar Confiabilidad.",
            "danger"
          );

          return;
        }


        /*
         * Guarda únicamente la respuesta
         * ya procesada que devuelve
         * consultarPanelConfiabilidadWeb.
         */
        kpiConfClavePanelActual_ =
          claveConsulta;

        kpiConfPanelActual =
          res;


        kpiConfRenderPanel(
          res
        );


        kpiConfSetEstado(
          "Consulta finalizada correctamente.",
          "success"
        );

      }
    )


    .withFailureHandler(
      function(err) {

        kpiConfCargandoClave_ =
          "";


        kpiConfSetEstado(
          "Error consultando Confiabilidad: " +
          (
            err &&
            err.message
              ? err.message
              : err
          ),
          "danger"
        );

      }
    )


    .consultarPanelConfiabilidadWeb({

      deposito:
        deposito,

      anio:
        anio,

      cantidadAnios:
        cantidadAnios

    });
}

// =========================================================================
// RENDER GENERAL
// =========================================================================

function kpiConfRenderPanel(panel) {
  kpiConfSetText(
    "kpiConfCargaDeposito",
    panel.deposito ||
    ""
  );

  const cargaAnio =
    document.getElementById(
      "kpiConfCargaAnio"
    );

  if (cargaAnio) {
    cargaAnio.value =
      panel.anio ||
      "";
  }

  kpiConfRenderResumen(
    panel
  );

  kpiConfRenderTabla(
    panel.actual || [],
    panel
  );

  kpiConfRenderGraficoAnual(
    panel
  );

  kpiConfRenderGraficoComparativo(
    panel
  );

  kpiConfCompletarFormularioMes(
    false
  );
}

// =========================================================================
// RESUMEN
// =========================================================================

function kpiConfRenderResumen(panel) {
  const resumen =
    panel.resumen ||
    {};

  kpiConfSetText(
    "kpiConfCardMeses",
    String(
      resumen.mesesConDato ||
      0
    )
  );

  kpiConfSetText(
    "kpiConfCardPromedio",
    kpiConfFormatoPorcentaje(
      resumen.promedio
    )
  );

  kpiConfSetText(
    "kpiConfCardUltimo",
    kpiConfFormatoPorcentaje(
      resumen.ultimaConfiabilidad
    )
  );

  kpiConfSetText(
    "kpiConfCardUltimoMes",
    resumen.ultimoMesNombre
      ? resumen.ultimoMesNombre +
        (
          resumen.ultimaFechaInventario
            ? " · " +
              resumen.ultimaFechaInventario
            : ""
        )
      : ""
  );

  kpiConfSetText(
    "kpiConfCardObjetivo",
    kpiConfFormatoPorcentaje(
      panel.objetivo
    )
  );

  kpiConfSetText(
    "kpiConfCardOk",
    String(
      resumen.mesesOk ||
      0
    )
  );

  kpiConfSetText(
    "kpiConfCardBajo",
    String(
      resumen.mesesBajos ||
      0
    )
  );
}

// =========================================================================
// TABLA
// =========================================================================

function kpiConfRenderTabla(
  data,
  panel
) {
  const tbody =
    document.getElementById(
      "kpiConfTablaBody"
    );

  if (!tbody) {
    return;
  }

  let html = "";

  (
    data ||
    []
  ).forEach(
    function(registro) {
      const tieneDato =
        registro.confiabilidad !== "" &&
        registro.confiabilidad !== null &&
        registro.confiabilidad !== undefined;

      let badge =
        '<span class="badge bg-secondary">SIN DATO</span>';

      let filaClase =
        "";

      if (
        registro.estado ===
        "OK"
      ) {
        badge =
          '<span class="badge bg-success">OK</span>';

      } else if (
        registro.estado ===
        "BAJO"
      ) {
        badge =
          '<span class="badge bg-danger">BAJO</span>';

        filaClase =
          "table-danger";
      }

      html +=
        '<tr class="' +
        filaClase +
        '" onclick="kpiConfSeleccionarMes(' +
        Number(
          registro.mes
        ) +
        ')">' +

          "<td>" +
            "<strong>" +
              kpiConfEsc(
                registro.mesNombre ||
                ""
              ) +
            "</strong>" +
          "</td>" +

          "<td>" +
            (
              registro.fechaInventario
                ? kpiConfEsc(
                    registro.fechaInventario
                  )
                : '<span class="kpi-conf-sin-dato">-</span>'
            ) +
          "</td>" +

          '<td class="text-end fw-bold">' +
            (
              tieneDato
                ? kpiConfFormatoPorcentaje(
                    registro.confiabilidad
                  )
                : '<span class="kpi-conf-sin-dato">-</span>'
            ) +
          "</td>" +

          '<td class="text-end">' +
            kpiConfFormatoPorcentaje(
              registro.objetivo
            ) +
          "</td>" +

          '<td class="text-center">' +
            badge +
          "</td>" +

          '<td class="text-center">' +
            '<button type="button" ' +
                    'class="btn btn-outline-primary btn-sm py-0 px-2" ' +
                    'onclick="event.stopPropagation(); kpiConfSeleccionarMes(' +
                    Number(
                      registro.mes
                    ) +
                    ')">' +
              "✏️" +
            "</button>" +
          "</td>" +

        "</tr>";
    }
  );

  tbody.innerHTML =
    html ||
    (
      '<tr>' +
        '<td colspan="6" class="text-center text-muted py-4">' +
          "Sin datos." +
        "</td>" +
      "</tr>"
    );

  kpiConfSetText(
    "kpiConfSubtituloTabla",
    (
      panel.deposito ||
      ""
    ) +
    " - " +
    (
      panel.anio ||
      ""
    )
  );
}

function kpiConfSeleccionarMes(mes) {
  const mesEl =
    document.getElementById(
      "kpiConfCargaMes"
    );

  if (mesEl) {
    mesEl.value =
      String(mes);
  }

  kpiConfCompletarFormularioMes(
    true
  );

  const panelCarga =
    document.getElementById(
      "kpiConfPanelCarga"
    );

  if (panelCarga) {
    panelCarga.scrollIntoView({
      behavior:
        "smooth",

      block:
        "center"
    });
  }
}

// =========================================================================
// FORMULARIO DE CARGA
// =========================================================================

function kpiConfCompletarFormularioMes(
  limpiarSiNoExiste
) {
  const mesEl =
    document.getElementById(
      "kpiConfCargaMes"
    );

  const valorEl =
    document.getElementById(
      "kpiConfCargaValor"
    );

  const fechaEl =
    document.getElementById(
      "kpiConfCargaFecha"
    );

  if (
    !mesEl ||
    !valorEl ||
    !fechaEl
  ) {
    return;
  }

  const mes =
    Number(
      mesEl.value ||
      0
    );

  const registros =
    kpiConfPanelActual &&
    Array.isArray(
      kpiConfPanelActual.actual
    )
      ? kpiConfPanelActual.actual
      : [];

  const registro =
    registros.find(
      function(item) {
        return Number(
          item.mes
        ) === mes;
      }
    );

  if (
    registro &&
    registro.confiabilidad !== "" &&
    registro.confiabilidad !== null &&
    registro.confiabilidad !== undefined
  ) {
    valorEl.value =
      (
        Number(
          registro.confiabilidad
        ) *
        100
      )
        .toFixed(2)
        .replace(".", ",");

  } else if (
    limpiarSiNoExiste
  ) {
    valorEl.value =
      "";
  }

  if (
    registro &&
    registro.fechaInventario
  ) {
    fechaEl.value =
      kpiConfFechaInput(
        registro.fechaInventario
      );

  } else if (
    limpiarSiNoExiste
  ) {
    fechaEl.value =
      "";
  }
}

// =========================================================================
// GUARDAR
// =========================================================================

async function kpiConfGuardarPeriodo() {
  if(false&&typeof esAdmin === "function" &&
    !esAdmin()
  ) {
    alert(
      "Solo ADMIN puede cargar Confiabilidad."
    );

    return;
  }

  const deposito =
    document.getElementById(
      "kpiConfCargaDeposito"
    );

  const anio =
    document.getElementById(
      "kpiConfCargaAnio"
    );

  const mes =
    document.getElementById(
      "kpiConfCargaMes"
    );

  const confiabilidad =
    document.getElementById(
      "kpiConfCargaValor"
    );

  const fecha =
    document.getElementById(
      "kpiConfCargaFecha"
    );

  const boton =
    document.getElementById(
      "btnKpiConfGuardar"
    );

  if (
    !deposito ||
    !anio ||
    !mes ||
    !confiabilidad ||
    !fecha
  ) {
    alert(
      "No encuentro los campos de carga."
    );

    return;
  }

  const valorConf =
    String(
      confiabilidad.value ||
      ""
    ).trim();

  const valorFecha =
    String(
      fecha.value ||
      ""
    ).trim();

  if (
    !valorConf &&
    !valorFecha
  ) {
    alert(
      "Ingresá la confiabilidad, la fecha de inventario o ambas."
    );

    return;
  }

  const mesNombre =
    mes.options[
      mes.selectedIndex
    ]
      ? mes.options[
          mes.selectedIndex
        ].text
      : mes.value;

  const confirmar =
    (await t24Confirmar(
      "¿Guardar este período?\n\n" +
      "Depósito: " +
      deposito.value +
      "\n" +
      "Período: " +
      mesNombre +
      " " +
      anio.value +
      "\n" +
      "Confiabilidad: " +
      (
        valorConf ||
        "Sin modificar"
      ) +
      "\n" +
      "Fecha inventario: " +
      (
        valorFecha ||
        "Sin modificar"
      )
    ));

  if (!confirmar) {
    return;
  }

  if (boton) {
    boton.disabled =
      true;

    boton.innerText =
      "Guardando...";
  }

  kpiConfSetEstado(
    "Guardando período y actualizando la base...",
    "warning"
  );

  google.script.run
    .withSuccessHandler(
      function(res) {
        if (boton) {
          boton.disabled =
            false;

          boton.innerText =
            "💾 Guardar";
        }

        if (
          !res ||
          res.status !== "OK"
        ) {
          const mensaje =
            res &&
            res.message
              ? res.message
              : "No se pudo guardar el período.";

          kpiConfSetEstado(
            mensaje,
            "danger"
          );

          alert(
            "❌ " +
            mensaje
          );

          return;
        }

        kpiConfSetEstado(
          res.message ||
          "Período guardado correctamente.",
          res.advertencia
            ? "warning"
            : "success"
        );

        alert(
          (
            res.advertencia
              ? "⚠️ "
              : "✅ "
          ) +
          (
            res.message ||
            "Período guardado correctamente."
          )
        );

kpiConfCargar(true);
      }
    )
    .withFailureHandler(
      function(err) {
        if (boton) {
          boton.disabled =
            false;

          boton.innerText =
            "💾 Guardar";
        }

        const mensaje =
          err &&
          err.message
            ? err.message
            : String(err);

        kpiConfSetEstado(
          "Error guardando: " +
          mensaje,
          "danger"
        );

        alert(
          "❌ Error guardando: " +
          mensaje
        );
      }
    )
    .guardarConfiabilidadHistoricoWeb({
      deposito:
        deposito.value,

      anio:
        Number(
          anio.value
        ),

      mes:
        Number(
          mes.value
        ),

      confiabilidad:
        valorConf,

      fechaInventario:
        valorFecha
    });
}

// =========================================================================
// ENVIAR CONFIABILIDAD
// =========================================================================

async function kpiConfEnviarConfiabilidad() {
  if(false&&typeof esAdmin === "function" &&
    !esAdmin()
  ) {
    alert(
      "Solo ADMIN puede enviar Confiabilidad."
    );

    return;
  }

  const depositoEl =
    document.getElementById(
      "kpiConfDeposito"
    );

  const anioEl =
    document.getElementById(
      "kpiConfAnio"
    );

  const cantidadEl =
    document.getElementById(
      "kpiConfCantidadAnios"
    );

  const boton =
    document.getElementById(
      "btnEnviarKpiConfMail"
    );

  if (
    !depositoEl ||
    !anioEl ||
    !cantidadEl
  ) {
    alert(
      "No encuentro los filtros del reporte."
    );

    return;
  }

  const deposito =
    depositoEl.value ||
    "CAMPANA";

  const anio =
    Number(
      anioEl.value
    );

  const cantidadAnios =
    Number(
      cantidadEl.value ||
      2
    );

  const confirmar =
    (await t24Confirmar(
      "¿Enviar Confiabilidad por correo?\n\n" +
      "Depósito: " +
      deposito +
      "\n" +
      "Año principal: " +
      anio +
      "\n" +
      "Comparativo: " +
      cantidadAnios +
      " años\n\n" +
      "El correo incluirá el gráfico y la tabla, sin Excel adjunto."
    ));

  if (!confirmar) {
    return;
  }

  if (boton) {
    boton.disabled =
      true;

    boton.innerText =
      "Enviando...";
  }

  kpiConfSetEstado(
    "Generando gráfico grande y enviando correo...",
    "warning"
  );

  google.script.run
    .withSuccessHandler(
      function(res) {
        if (boton) {
          boton.disabled =
            false;

          boton.innerText =
            "📧 Enviar Confiabilidad";
        }

        if (
          !res ||
          res.status !== "OK"
        ) {
          const mensaje =
            res &&
            res.message
              ? res.message
              : "No se pudo enviar el correo.";

          kpiConfSetEstado(
            mensaje,
            "danger"
          );

          alert(
            "❌ " +
            mensaje
          );

          return;
        }

        kpiConfSetEstado(
          res.message ||
          "Correo enviado correctamente.",
          "success"
        );

        alert(
          "✅ " +
          (
            res.message ||
            "Correo enviado correctamente."
          )
        );
      }
    )
    .withFailureHandler(
      function(err) {
        if (boton) {
          boton.disabled =
            false;

          boton.innerText =
            "📧 Enviar Confiabilidad";
        }

        const mensaje =
          err &&
          err.message
            ? err.message
            : String(err);

        kpiConfSetEstado(
          "Error enviando correo: " +
          mensaje,
          "danger"
        );

        alert(
          "❌ Error enviando correo: " +
          mensaje
        );
      }
    )
    .enviarMailConfiabilidadGraficoWeb({
      deposito:
        deposito,

      anio:
        anio,

      cantidadAnios:
        cantidadAnios
    });
}

// =========================================================================
// RECALCULAR BASE
// =========================================================================

async function kpiConfActualizarMotor() {
  if (
    !(await t24Confirmar(
      "Esto regenerará CONFIABILIDAD_PROCESADA desde CONFIABILIDAD_HISTORICO. ¿Continuar?"
    ))
  ) {
    return;
  }

  kpiConfSetEstado(
    "Recalculando Confiabilidad...",
    "warning"
  );

  google.script.run
    .withSuccessHandler(
      function(res) {
        if (
          !res ||
          res.status !== "OK"
        ) {
          kpiConfSetEstado(
            res &&
            res.message
              ? res.message
              : "No se pudo recalcular.",
            "danger"
          );

          return;
        }

        kpiConfSetEstado(
          res.message ||
          "Confiabilidad recalculada.",
          "success"
        );

kpiConfCargar(true);
      }
    )
    .withFailureHandler(
      function(err) {
        kpiConfSetEstado(
          "Error recalculando: " +
          (
            err &&
            err.message
              ? err.message
              : err
          ),
          "danger"
        );
      }
    )
    .procesarConfiabilidadKpi();
}

// =========================================================================
// GRÁFICO ANUAL
// =========================================================================

function kpiConfRenderGraficoAnual(
  panel
) {
  if (
    typeof Chart === "undefined"
  ) {
    kpiConfSetEstado(
      "No se pudo cargar la librería de gráficos.",
      "danger"
    );

    return;
  }

  const canvas =
    document.getElementById(
      "kpiConfGraficoAnual"
    );

  if (!canvas) {
    return;
  }

  if (
    kpiConfGraficoAnualInstancia
  ) {
    kpiConfGraficoAnualInstancia.destroy();
  }

  const actual =
    panel.actual ||
    [];

  const valores =
    actual.map(
      function(registro) {
        return registro.confiabilidad === ""
          ? null
          : Number(
              registro.confiabilidad
            ) *
            100;
      }
    );

  const objetivoPorcentaje =
    Number(
      panel.objetivo ||
      0.995
    ) *
    100;

  const colores =
    valores.map(
      function(valor) {
        if (
          valor === null
        ) {
          return "rgba(108,117,125,0.25)";
        }

        return valor >=
          objetivoPorcentaje
            ? "rgba(25,135,84,0.75)"
            : "rgba(220,53,69,0.75)";
      }
    );

  const bordes =
    valores.map(
      function(valor) {
        if (
          valor === null
        ) {
          return "rgba(108,117,125,0.45)";
        }

        return valor >=
          objetivoPorcentaje
            ? "rgb(25,135,84)"
            : "rgb(220,53,69)";
      }
    );

  const minY =
    kpiConfMinimoEscala(
      valores,
      objetivoPorcentaje
    );

  kpiConfGraficoAnualInstancia =
    new Chart(
      canvas,
      {
        type:
          "bar",

        data: {
          labels:
            panel.meses ||
            [],

          datasets: [
            {
              label:
                "Confiabilidad " +
                panel.anio,

              data:
                valores,

              backgroundColor:
                colores,

              borderColor:
                bordes,

              borderWidth:
                1,

              borderRadius:
                5,

              order:
                2
            },
            {
              type:
                "line",

              label:
                "Objetivo 99,50%",

              data:
                new Array(12).fill(
                  objetivoPorcentaje
                ),

              borderColor:
                "rgb(13,110,253)",

              backgroundColor:
                "rgb(13,110,253)",

              borderWidth:
                2,

              borderDash:
                [7, 5],

              pointRadius:
                0,

              tension:
                0,

              esObjetivo:
                true,

              order:
                1
            }
          ]
        },

        options: {
          responsive:
            true,

          maintainAspectRatio:
            false,

          layout: {
            padding: {
              top:
                28
            }
          },

          interaction: {
            mode:
              "index",

            intersect:
              false
          },

          scales: {
            y: {
              min:
                minY,

              max:
                100.05,

              ticks: {
                callback:
                  function(valor) {
                    return Number(valor)
                      .toFixed(2)
                      .replace(".", ",") +
                      "%";
                  }
              },

              title: {
                display:
                  true,

                text:
                  "Confiabilidad"
              }
            },

            x: {
              ticks: {
                maxRotation:
                  45,

                minRotation:
                  0
              }
            }
          },

          plugins: {
            legend: {
              position:
                "bottom"
            },

            tooltip: {
              callbacks: {
                label:
                  function(contexto) {
                    const valor =
                      contexto.raw;

                    if (
                      valor === null ||
                      valor === undefined
                    ) {
                      return "Sin dato";
                    }

                    return (
                      contexto.dataset.label +
                      ": " +
                      Number(valor)
                        .toFixed(2)
                        .replace(".", ",") +
                      "%"
                    );
                  }
              }
            },

            kpiConfEtiquetas: {
              enabled:
                true,

              font:
                "bold 10px Arial",

              color:
                "#212529"
            }
          }
        }
      }
    );

  kpiConfSetText(
    "kpiConfTituloAnual",
    panel.deposito +
    " - " +
    panel.anio
  );
}

// =========================================================================
// GRÁFICO COMPARATIVO
// =========================================================================

// =========================================================================
// GRÁFICO COMPARATIVO CON BARRAS AGRUPADAS
// Un color diferente para cada año.
// Mantiene la línea del objetivo 99,50%.
// =========================================================================

function kpiConfRenderGraficoComparativo(
  panel
) {
  if (
    typeof Chart === "undefined"
  ) {
    return;
  }

  const canvas =
    document.getElementById(
      "kpiConfGraficoComparativo"
    );

  if (!canvas) {
    return;
  }

  if (
    kpiConfGraficoComparativoInstancia
  ) {
    kpiConfGraficoComparativoInstancia.destroy();
  }

  const coloresFondo = [
    "rgba(108,117,125,0.72)",
    "rgba(255,193,7,0.75)",
    "rgba(13,110,253,0.75)"
  ];

  const coloresBorde = [
    "rgb(108,117,125)",
    "rgb(204,153,0)",
    "rgb(13,110,253)"
  ];

  const datasets =
    (
      panel.anios ||
      []
    ).map(
      function(anio, indice) {
        const registros =
          panel.series &&
          panel.series[
            String(anio)
          ]
            ? panel.series[
                String(anio)
              ]
            : [];

        return {
          type:
            "bar",

          label:
            String(anio),

          data:
            registros.map(
              function(registro) {
                if (
                  registro.confiabilidad === "" ||
                  registro.confiabilidad === null ||
                  registro.confiabilidad === undefined
                ) {
                  return null;
                }

                return (
                  Number(
                    registro.confiabilidad
                  ) *
                  100
                );
              }
            ),

          backgroundColor:
            coloresFondo[
              indice %
              coloresFondo.length
            ],

          borderColor:
            coloresBorde[
              indice %
              coloresBorde.length
            ],

          borderWidth:
            anio === panel.anio
              ? 2
              : 1,

          borderRadius:
            4,

          borderSkipped:
            false,

          barPercentage:
            0.86,

          categoryPercentage:
            0.78,

          order:
            2
        };
      }
    );

  const objetivoPorcentaje =
    Number(
      panel.objetivo ||
      0.995
    ) *
    100;

  datasets.push({
    type:
      "line",

    label:
      "Objetivo 99,50%",

    data:
      new Array(12).fill(
        objetivoPorcentaje
      ),

    borderColor:
      "rgb(220,53,69)",

    backgroundColor:
      "rgb(220,53,69)",

    borderWidth:
      2,

    borderDash:
      [7, 5],

    pointRadius:
      0,

    pointHoverRadius:
      0,

    tension:
      0,

    fill:
      false,

    esObjetivo:
      true,

    order:
      1
  });

  const todosValores =
    [];

  datasets.forEach(
    function(dataset) {
      if (
        dataset.esObjetivo
      ) {
        return;
      }

      dataset.data.forEach(
        function(valor) {
          if (
            valor !== null &&
            valor !== undefined &&
            valor !== "" &&
            !isNaN(
              Number(valor)
            )
          ) {
            todosValores.push(
              Number(valor)
            );
          }
        }
      );
    }
  );

  const minY =
    kpiConfMinimoEscala(
      todosValores,
      objetivoPorcentaje
    );

  kpiConfGraficoComparativoInstancia =
    new Chart(
      canvas,
      {
        type:
          "bar",

        data: {
          labels:
            panel.meses ||
            [],

          datasets:
            datasets
        },

        options: {
          responsive:
            true,

          maintainAspectRatio:
            false,

          layout: {
            padding: {
              top:
                35
            }
          },

          interaction: {
            mode:
              "index",

            intersect:
              false
          },

          scales: {
            y: {
              min:
                minY,

              max:
                100.05,

              ticks: {
                callback:
                  function(valor) {
                    return Number(valor)
                      .toFixed(2)
                      .replace(".", ",") +
                      "%";
                  }
              },

              title: {
                display:
                  true,

                text:
                  "Confiabilidad"
              }
            },

            x: {
              stacked:
                false,

              ticks: {
                maxRotation:
                  45,

                minRotation:
                  0
              }
            }
          },

          plugins: {
            legend: {
              position:
                "bottom"
            },

            tooltip: {
              callbacks: {
                label:
                  function(contexto) {
                    const valor =
                      contexto.raw;

                    if (
                      valor === null ||
                      valor === undefined
                    ) {
                      return (
                        contexto.dataset.label +
                        ": Sin dato"
                      );
                    }

                    return (
                      contexto.dataset.label +
                      ": " +
                      Number(valor)
                        .toFixed(2)
                        .replace(".", ",") +
                      "%"
                    );
                  }
              }
            },

            kpiConfEtiquetas: {
              enabled:
                true,

              font:
                "bold 8px Arial",

              color:
                "#212529"
            }
          }
        }
      }
    );

  kpiConfSetText(
    "kpiConfTituloComparativo",
    panel.deposito +
    " · " +
    (
      panel.anios ||
      []
    ).join(
      " / "
    )
  );
}

// =========================================================================
// HELPERS
// =========================================================================

function kpiConfMinimoEscala(
  valores,
  objetivo
) {
  const validos =
    (
      valores ||
      []
    ).filter(
      function(valor) {
        return valor !== null &&
          valor !== undefined &&
          valor !== "" &&
          !isNaN(
            Number(valor)
          );
      }
    );

  validos.push(
    Number(
      objetivo ||
      99.5
    )
  );

  const minimo =
    Math.min.apply(
      null,
      validos
    );

  let resultado =
    Math.floor(
      (
        minimo -
        0.12
      ) *
      100
    ) /
    100;

  if (
    resultado < 98
  ) {
    resultado =
      98;
  }

  if (
    resultado > 99.7
  ) {
    resultado =
      99.7;
  }

  return resultado;
}

function kpiConfFormatoPorcentaje(
  valor
) {
  if (
    valor === "" ||
    valor === null ||
    valor === undefined ||
    isNaN(
      Number(valor)
    )
  ) {
    return "-";
  }

  let numero =
    Number(valor);

  if (
    numero <= 1.01
  ) {
    numero =
      numero *
      100;
  }

  return numero
    .toFixed(2)
    .replace(".", ",") +
    "%";
}

function kpiConfFechaInput(
  valor
) {
  const texto =
    String(
      valor ||
      ""
    ).trim();

  if (!texto) {
    return "";
  }

  let match =
    texto.match(
      /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/
    );

  if (match) {
    return (
      match[3] +
      "-" +
      String(
        match[2]
      ).padStart(
        2,
        "0"
      ) +
      "-" +
      String(
        match[1]
      ).padStart(
        2,
        "0"
      )
    );
  }

  match =
    texto.match(
      /^(\d{4})-(\d{1,2})-(\d{1,2})/
    );

  if (match) {
    return (
      match[1] +
      "-" +
      String(
        match[2]
      ).padStart(
        2,
        "0"
      ) +
      "-" +
      String(
        match[3]
      ).padStart(
        2,
        "0"
      )
    );
  }

  return "";
}

function kpiConfSetEstado(
  mensaje,
  tipo
) {
  const estado =
    document.getElementById(
      "kpiConfEstado"
    );

  if (!estado) {
    return;
  }

  const clase =
    tipo === "success"
      ? "alert-success"
      : tipo === "danger"
        ? "alert-danger"
        : tipo === "warning"
          ? "alert-warning"
          : tipo === "info"
            ? "alert-info"
            : "alert-light";

  estado.className =
    "alert " +
    clase +
    " border small mb-3";

  estado.innerText =
    mensaje ||
    "";
}

function kpiConfSetText(
  id,
  texto
) {
  const elemento =
    document.getElementById(
      id
    );

  if (!elemento) {
    return;
  }

  if (
    elemento.tagName === "INPUT"
  ) {
    elemento.value =
      texto === null ||
      texto === undefined
        ? ""
        : texto;

    return;
  }

  elemento.innerText =
    texto === null ||
    texto === undefined
      ? ""
      : texto;
}

function kpiConfEsc(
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

