
let kxmilUltimaData = [];

let kxmilPanelActual = null;

let kxmilGraficoAnualInstancia = null;

let kxmilGraficoComparativoInstancia = null;

let kxmilPluginRegistrado = false;

/*
 * Caché visual de la sesión.
 * No recalcula KXMIL.
 * Solo evita volver a pedir lo mismo
 * si ya fue leído durante esta apertura.
 */
let kxmilClavePanelActual_ = "";

let kxmilCargandoClave_ = "";

let kxmilInternasCache_ = {};

let kxmilInternasCargando_ = {};

// =========================================================================
// ETIQUETAS DE VALORES SOBRE LAS BARRAS
// =========================================================================
const kxmilEtiquetasPlugin = {
  id: "kxmilEtiquetas",

  afterDatasetsDraw: function(chart, args, opciones) {

    // Solo ejecutar este plugin cuando el gráfico
    // lo habilite expresamente.
    if (
      !opciones ||
      opciones.enabled !== true
    ) {
      return;
    }

    const ctx = chart.ctx;

    ctx.save();

    chart.data.datasets.forEach(
      function(dataset, datasetIndex) {

        if (
          dataset.esLimite ||
          dataset.type === "line"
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
                .toFixed(4)
                .replace(".", ",") +
              "%";

            ctx.font =
              opciones.font ||
              "bold 9px Arial";

            ctx.textAlign =
              "center";

            ctx.textBaseline =
              "bottom";

            ctx.fillStyle =
              opciones.color ||
              "#212529";

            ctx.fillText(
              texto,
              posicion.x,
              posicion.y - 7
            );
          }
        );
      }
    );

    ctx.restore();
  }
};

function kxmilRegistrarPlugin() {
  if (
    typeof Chart === "undefined" ||
    kxmilPluginRegistrado
  ) {
    return;
  }

  Chart.register(
    kxmilEtiquetasPlugin
  );

  kxmilPluginRegistrado =
    true;
}

function kxmilPrepararSelectAnios() {
  const select =
    document.getElementById(
      "kxmilAnio"
    );

  if (
    !select ||
    select.options.length
  ) {
    return;
  }

  const anioActual =
    new Date()
      .getFullYear();

  for (
    let anio = anioActual;
    anio >= 2023;
    anio--
  ) {
    const opcion =
      document.createElement(
        "option"
      );

    opcion.value =
      String(anio);

    opcion.textContent =
      String(anio);

    select.appendChild(
      opcion
    );
  }

  select.value =
    String(anioActual);
}

// =========================================================================
// CARGA PRINCIPAL
// =========================================================================
function kxmilCargar(forzar) {

  kxmilPrepararSelectAnios();
  kxmilRegistrarPlugin();

  const depEl =
    document.getElementById(
      "kxmilDeposito"
    );

  const anioEl =
    document.getElementById(
      "kxmilAnio"
    );

  const cantidadEl =
    document.getElementById(
      "kxmilCantidadAnios"
    );

  if (
    !depEl ||
    !anioEl ||
    !cantidadEl
  ) {
    alert(
      "No encuentro los filtros KXMIL en pantalla."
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


  /*
   * Identifica exactamente qué vista
   * tenemos cargada.
   */
  const claveConsulta =
    [
      deposito,
      anio,
      cantidadAnios
    ].join("|");


  /*
   * =====================================================
   * YA ESTÁ PRECARGADO
   * =====================================================
   *
   * No consulta Google.
   * Simplemente vuelve a mostrar
   * exactamente la respuesta que ya
   * habíamos recibido.
   */
  if (
    forzar !== true &&
    kxmilPanelActual &&
    kxmilClavePanelActual_ ===
      claveConsulta
  ) {

    kxmilUltimaData =
      kxmilPanelActual.actual ||
      [];

    kxmilRender(
      kxmilUltimaData,
      deposito,
      anio
    );

    kxmilRenderGraficoAnual(
      kxmilPanelActual
    );

    kxmilRenderGraficoComparativo(
      kxmilPanelActual
    );


    /*
     * Roturas internas tiene su propia
     * consulta y su propia caché.
     */
    kxmilCargarInternas(
      deposito,
      anio,
      false
    );


    kxmilSetEstado(
      "Datos cargados.",
      "success"
    );

    return;
  }


  /*
   * Si la misma consulta ya está viajando,
   * no mandamos otra igual.
   */
  if (
    kxmilCargandoClave_ ===
      claveConsulta
  ) {
    return;
  }


  kxmilCargandoClave_ =
    claveConsulta;


  kxmilSetEstado(
    "Consultando KXMIL para " +
    deposito +
    " / " +
    anio +
    "...",
    "info"
  );


  google.script.run

    .withSuccessHandler(
      function(res) {

        /*
         * Libera la consulta en curso.
         */
        kxmilCargandoClave_ =
          "";


        console.log(
          "RESPUESTA consultarPanelKxmilWeb:",
          res
        );


        if (!res) {

          kxmilSetEstado(
            "consultarPanelKxmilWeb devolvió una respuesta vacía.",
            "danger"
          );

          return;
        }


        if (
          res.status !== "OK"
        ) {

          kxmilSetEstado(
            res.message ||
            "No se pudo consultar KXMIL.",
            "danger"
          );

          return;
        }


        /*
         * Guarda únicamente la respuesta
         * visual ya procesada.
         *
         * No genera ni modifica KXMIL.
         */
        kxmilClavePanelActual_ =
          claveConsulta;

        kxmilPanelActual =
          res;

        kxmilUltimaData =
          res.actual ||
          [];


        kxmilRender(
          kxmilUltimaData,
          deposito,
          anio
        );


        kxmilRenderGraficoAnual(
          res
        );


        kxmilRenderGraficoComparativo(
          res
        );


        /*
         * En una consulta manual forzada,
         * también renovamos internas.
         *
         * En una precarga automática,
         * reutiliza su caché si ya existe.
         */
        kxmilCargarInternas(
          deposito,
          anio,
          forzar === true
        );

      }
    )


    .withFailureHandler(
      function(err) {

        kxmilCargandoClave_ =
          "";

        console.error(
          "ERROR consultarPanelKxmilWeb:",
          err
        );


        kxmilSetEstado(
          "Error consultando KXMIL: " +
          (
            err &&
            err.message
              ? err.message
              : JSON.stringify(err)
          ),
          "danger"
        );

      }
    )


    .consultarPanelKxmilWeb({

      deposito:
        deposito,

      anio:
        anio,

      cantidadAnios:
        cantidadAnios

    });
}

// =========================================================================
// ACTUALIZAR MOTOR KPI
// =========================================================================

async function kxmilActualizarMotor() {
  if (
    !(await t24Confirmar(
      "Esto actualiza movimientos, roturas, confiabilidad y KXMIL. " +
      "Los históricos de roturas se revisan una sola vez y se actualiza roturas_kxmil.json. ¿Continuar?"
    ))
  ) {
    return;
  }

  kxmilSetEstado(
    "Actualizando KPI y base JSON de roturas...",
    "warning"
  );

  google.script.run
    .withSuccessHandler(
      function(res) {
        if (
          !res ||
          res.status !==
            "OK"
        ) {
          kxmilSetEstado(
            res &&
            res.message
              ? res.message
              : "No se pudo actualizar KPI.",
            "danger"
          );

          return;
        }

        kxmilSetEstado(
          "KPI y base de roturas actualizados. Consultando datos...",
          "success"
        );

        kxmilCargar(
          true
        );
      }
    )
    .withFailureHandler(
      function(err) {
        kxmilSetEstado(
          "Error actualizando KPI: " +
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
    .actualizarKpiOperativosWeb();
}

// =========================================================================
// ENVIAR MAIL KXMIL
// =========================================================================
async function kxmilEnviarMail() {
  if(false&&typeof esAdmin === "function" &&
    !esAdmin()
  ) {
    alert(
      "Solo ADMIN puede enviar KXMIL."
    );

    return;
  }

  const depEl =
    document.getElementById(
      "kxmilDeposito"
    );

  const anioEl =
    document.getElementById(
      "kxmilAnio"
    );

  const cantidadEl =
    document.getElementById(
      "kxmilCantidadAnios"
    );

  const btn =
    document.getElementById(
      "btnEnviarKxmilMail"
    );

  if (
    !depEl ||
    !anioEl ||
    !cantidadEl
  ) {
    alert(
      "No encuentro los filtros KXMIL."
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

  if (
    !deposito ||
    !anio
  ) {
    alert(
      "Elegí depósito y año para enviar KXMIL."
    );

    return;
  }

  const ok =
    (await t24Confirmar(
      "¿Enviar KXMIL por correo?\n\n" +
      "Depósito: " +
      deposito +
      "\n" +
      "Año principal: " +
      anio +
      "\n" +
      "Comparativo: " +
      cantidadAnios +
      " años\n\n" +
      "El correo incluirá el resumen, el gráfico y las tablas dentro del mensaje, sin Excel ni link de descarga."
    ));

  if (!ok) {
    return;
  }

  if (btn) {
    btn.disabled =
      true;

    btn.innerText =
      "Enviando...";
  }

  kxmilSetEstado(
    "Generando gráfico y enviando KXMIL...",
    "warning"
  );

  google.script.run
    .withSuccessHandler(
      function(res) {
        if (btn) {
          btn.disabled =
            false;

          btn.innerText =
            "📧 Enviar KXMIL";
        }

        if (
          !res ||
          res.status !== "OK"
        ) {
          const mensaje =
            res &&
            res.message
              ? res.message
              : "No se pudo enviar KXMIL.";

          kxmilSetEstado(
            mensaje,
            "danger"
          );

          alert(
            "❌ " +
            mensaje
          );

          return;
        }

        kxmilSetEstado(
          res.message ||
          "KXMIL enviado correctamente.",
          "success"
        );

        alert(
          "✅ " +
          (
            res.message ||
            "KXMIL enviado correctamente."
          )
        );
      }
    )
    .withFailureHandler(
      function(err) {
        if (btn) {
          btn.disabled =
            false;

          btn.innerText =
            "📧 Enviar KXMIL";
        }

        const mensaje =
          err &&
          err.message
            ? err.message
            : String(err);

        kxmilSetEstado(
          "Error enviando KXMIL: " +
          mensaje,
          "danger"
        );

        alert(
          "❌ Error enviando KXMIL: " +
          mensaje
        );
      }
    )
    .enviarMailKxmilWeb({
      deposito:
        deposito,

      anio:
        anio,

      cantidadAnios:
        cantidadAnios
    });
}

// =========================================================================
// RENDER PRINCIPAL
// =========================================================================

function kxmilRender(data, deposito, anio) {
  const tbody = document.getElementById("kxmilTablaBody");

  if (!tbody) return;

  if (!data.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="9" class="text-center text-muted py-4">
          No hay datos para ${deposito} ${anio}.
        </td>
      </tr>
    `;

    kxmilSetEstado("Consulta finalizada sin datos.", "warning");
    kxmilRenderCards(kxmilPanelActual);
    return;
  }

  data.sort(function(a, b) {
    return Number(a.mes || 0) - Number(b.mes || 0);
  });

  let html = "";

  data.forEach(function(r) {
    const estado = String(r.estado || "").toUpperCase();

    let badge = `<span class="badge bg-secondary">${estado || "-"}</span>`;

    if (estado === "OK") {
      badge = `<span class="badge bg-success">OK</span>`;
    }

    if (estado === "EXCEDE") {
      badge = `<span class="badge bg-danger">EXCEDE</span>`;
    }

    if (estado === "SIN SALIDAS") {
      badge = `<span class="badge bg-warning text-dark">SIN SALIDAS</span>`;
    }

    const filaClase = estado === "EXCEDE" ? "table-danger" : "";

    html += `
      <tr class="${filaClase}">
        <td>
          <strong>${kxmilLimpiarPeriodo(r.periodo)}</strong>
          ${r.periodoAbierto ? `<span class="badge bg-info text-dark ms-1">ABIERTO</span>` : ""}
          <br>
          <small class="text-muted">
            ${kxmilFechaCorta(r.fechaInvAnterior)} → ${r.fechaInvActual ? kxmilFechaCorta(r.fechaInvActual) : "abierto"}
          </small>
        </td>

        <td class="text-end">${kxmilNum(r.salidasMesBultos)}</td>
        <td class="text-end">${kxmilNum(r.limiteBultos)}</td>
        <td class="text-end">${kxmilNum(r.roturas1004Bultos)}</td>
        <td class="text-end">${kxmilNum(r.diferencias4003Bultos)}</td>
        <td class="text-end fw-bold">${kxmilNum(r.totalKxmilBultos)}</td>
        <td class="text-end fw-bold">${kxmilPorcentaje(r.kxmilPorcentaje)}</td>
        <td class="text-end">${kxmilNum(r.margenBultos)}</td>
        <td class="text-center">${badge}</td>
      </tr>
    `;
  });

  tbody.innerHTML = html;

  const sub = document.getElementById("kxmilSubtituloTabla");

  if (sub) {
    sub.innerText = deposito + " - " + anio;
  }

  kxmilRenderCards(kxmilPanelActual);

  kxmilSetEstado("KXMIL cargado correctamente. Registros: " + data.length, "success");
}

// =========================================================================
// CARDS SUPERIORES
// =========================================================================
function kxmilRenderCards(panel) {
  panel =
    panel ||
    {};

  const resumen =
    panel.resumen ||
    {};

  const ultimo =
    document.getElementById(
      "kxmilCardUltimo"
    );

  const ultimoDetalle =
    document.getElementById(
      "kxmilCardUltimoDetalle"
    );

  const acumulado =
    document.getElementById(
      "kxmilCardAcumulado"
    );

  const acumuladoDetalle =
    document.getElementById(
      "kxmilCardAcumuladoDetalle"
    );

  const limite =
    document.getElementById(
      "kxmilCardLimite"
    );

  const estado =
    document.getElementById(
      "kxmilCardEstado"
    );

  const estadoAcumulado =
    document.getElementById(
      "kxmilCardEstadoAcumulado"
    );

  const cardOk =
    document.getElementById(
      "kxmilCardOk"
    );

  const cardExcede =
    document.getElementById(
      "kxmilCardExcede"
    );

  if (ultimo) {
    ultimo.innerText =
      kxmilPorcentaje(
        resumen.ultimoKxmilPorcentaje
      );
  }

  if (ultimoDetalle) {
    ultimoDetalle.innerText =
      resumen.ultimoMesNombre
        ? resumen.ultimoMesNombre +
          " · " +
          kxmilNum(
            resumen.ultimoTotalKxmilBultos
          ) +
          " ÷ " +
          kxmilNum(
            resumen.ultimasSalidas
          )
        : "";
  }

  if (acumulado) {
    acumulado.innerText =
      kxmilPorcentaje(
        resumen.acumuladoPorcentaje
      );
  }

  if (acumuladoDetalle) {
    acumuladoDetalle.innerText =
      resumen.acumuladoPorcentaje === "" ||
      resumen.acumuladoPorcentaje === null ||
      resumen.acumuladoPorcentaje === undefined
        ? ""
        : kxmilNum(
            resumen.totalNumerador
          ) +
          " ÷ " +
          kxmilNum(
            resumen.totalSalidas
          );
  }

  if (limite) {
    limite.innerText =
      kxmilPorcentaje(
        panel.limitePorcentaje
      );
  }

  const estadoActual =
    String(
      resumen.ultimoEstado ||
      "SIN DATO"
    ).toUpperCase();

  if (estado) {
    estado.innerText =
      estadoActual;

    estado.className =
      "mb-0";

    if (estadoActual === "OK") {
      estado.classList.add(
        "text-success"
      );
    } else if (
      estadoActual === "EXCEDE"
    ) {
      estado.classList.add(
        "text-danger"
      );
    } else if (
      estadoActual === "SIN SALIDAS"
    ) {
      estado.classList.add(
        "text-warning"
      );
    } else {
      estado.classList.add(
        "text-secondary"
      );
    }
  }

  if (estadoAcumulado) {
    estadoAcumulado.innerText =
      "Acumulado: " +
      String(
        resumen.estadoAcumulado ||
        "SIN DATO"
      );
  }

  if (cardOk) {
    cardOk.innerText =
      String(
        resumen.mesesOk ||
        0
      );
  }

  if (cardExcede) {
    cardExcede.innerText =
      String(
        resumen.mesesExcedidos ||
        0
      );
  }
}

// =========================================================================
// GRÁFICO ANUAL KXMIL
// =========================================================================

function kxmilRenderGraficoAnual(
  panel
) {
  if (
    typeof Chart === "undefined"
  ) {
    kxmilSetEstado(
      "No se pudo cargar la librería de gráficos.",
      "danger"
    );

    return;
  }

  const canvas =
    document.getElementById(
      "kxmilGraficoAnual"
    );

  if (!canvas) {
    return;
  }

  if (
    kxmilGraficoAnualInstancia
  ) {
    kxmilGraficoAnualInstancia
      .destroy();
  }

  const registros =
    panel.series &&
    panel.series[
      String(panel.anio)
    ]
      ? panel.series[
          String(panel.anio)
        ]
      : [];

  const limite =
    Number(
      panel.limitePorcentaje ||
      0
    );

  const valores =
    registros.map(
      function(registro) {
        if (
          registro.kxmilPorcentaje === "" ||
          registro.kxmilPorcentaje === null ||
          registro.kxmilPorcentaje === undefined
        ) {
          return null;
        }

        return Number(
          registro.kxmilPorcentaje
        );
      }
    );

  const colores =
    valores.map(
      function(valor) {
        if (
          valor === null
        ) {
          return "rgba(108,117,125,0.25)";
        }

        return valor <= limite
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

        return valor <= limite
          ? "rgb(25,135,84)"
          : "rgb(220,53,69)";
      }
    );

  const escala =
    kxmilEscalaGrafico(
      valores,
      limite
    );

  kxmilGraficoAnualInstancia =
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
                "KXMIL " +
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
                "Límite " +
                kxmilPorcentaje(
                  limite
                ),

              data:
                new Array(12)
                  .fill(
                    limite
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

              esLimite:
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
                32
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
                escala.min,

              max:
                escala.max,

              ticks: {
                callback:
                  function(valor) {
                    return Number(valor)
                      .toFixed(4)
                      .replace(".", ",") +
                      "%";
                  }
              },

              title: {
                display:
                  true,

                text:
                  "KXMIL %"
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
                      return (
                        contexto.dataset.label +
                        ": Sin dato"
                      );
                    }

                    return (
                      contexto.dataset.label +
                      ": " +
                      Number(valor)
                        .toFixed(4)
                        .replace(".", ",") +
                      "%"
                    );
                  }
              }
            },

            kxmilEtiquetas: {
              enabled:
                true,

              font:
                "bold 9px Arial",

              color:
                "#212529"
            }
          }
        }
      }
    );

  const titulo =
    document.getElementById(
      "kxmilTituloAnual"
    );

  if (titulo) {
    titulo.innerText =
      panel.deposito +
      " - " +
      panel.anio;
  }
}

// =========================================================================
// GRÁFICO COMPARATIVO KXMIL
// =========================================================================

function kxmilRenderGraficoComparativo(
  panel
) {
  if (
    typeof Chart === "undefined"
  ) {
    return;
  }

  const canvas =
    document.getElementById(
      "kxmilGraficoComparativo"
    );

  if (!canvas) {
    return;
  }

  if (
    kxmilGraficoComparativoInstancia
  ) {
    kxmilGraficoComparativoInstancia
      .destroy();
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
                  registro.kxmilPorcentaje === "" ||
                  registro.kxmilPorcentaje === null ||
                  registro.kxmilPorcentaje === undefined
                ) {
                  return null;
                }

                return Number(
                  registro.kxmilPorcentaje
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

  const limite =
    Number(
      panel.limitePorcentaje ||
      0
    );

  datasets.push({
    type:
      "line",

    label:
      "Límite " +
      kxmilPorcentaje(
        limite
      ),

    data:
      new Array(12)
        .fill(
          limite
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

    esLimite:
      true,

    order:
      1
  });

  const todosValores = [];

  datasets.forEach(
    function(dataset) {
      if (
        dataset.type === "line"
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

  const escala =
    kxmilEscalaGrafico(
      todosValores,
      limite
    );

  kxmilGraficoComparativoInstancia =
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
                38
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
                escala.min,

              max:
                escala.max,

              ticks: {
                callback:
                  function(valor) {
                    return Number(valor)
                      .toFixed(4)
                      .replace(".", ",") +
                      "%";
                  }
              },

              title: {
                display:
                  true,

                text:
                  "KXMIL %"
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
                        .toFixed(4)
                        .replace(".", ",") +
                      "%"
                    );
                  }
              }
            },

            kxmilEtiquetas: {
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

  const titulo =
    document.getElementById(
      "kxmilTituloComparativo"
    );

  if (titulo) {
    titulo.innerText =
      panel.deposito +
      " · " +
      (
        panel.anios ||
        []
      ).join(
        " / "
      );
  }
}

// =========================================================================
// ESCALA AUTOMÁTICA PARA KXMIL
// =========================================================================

function kxmilEscalaGrafico(
  valores,
  limite
) {
  const validos =
    (
      valores ||
      []
    )
      .filter(
        function(valor) {
          return (
            valor !== null &&
            valor !== undefined &&
            valor !== "" &&
            !isNaN(
              Number(valor)
            )
          );
        }
      )
      .map(
        Number
      );

  validos.push(
    Number(
      limite ||
      0
    )
  );

  const minimoDato =
    Math.min.apply(
      null,
      validos.concat([0])
    );

  const maximoDato =
    Math.max.apply(
      null,
      validos.concat([0.01])
    );

  return {
    min:
      minimoDato < 0
        ? minimoDato * 1.20
        : 0,

    max:
      maximoDato > 0
        ? maximoDato * 1.30
        : 0.01
  };
}

// =========================================================================
// HELPERS VISUALES
// =========================================================================

function kxmilSetEstado(msg, tipo) {
  const div = document.getElementById("kxmilEstado");

  if (!div) return;

  div.className = "alert alert-" + tipo + " py-2 mb-3";
  div.innerText = msg;
}

function kxmilLimpiarPeriodo(v) {
  return String(v || "").replace("PERIODO ", "");
}

function kxmilNum(v) {
  if (v === "" || v === null || v === undefined) return "-";

  const n = Number(v);

  if (isNaN(n)) return v;

  return n.toLocaleString("es-AR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
}

function kxmilPorcentaje(v) {
  if (v === "" || v === null || v === undefined) return "-";

  const n = Number(v);

  if (isNaN(n)) return v;

  return n.toLocaleString("es-AR", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4
  }) + "%";
}

function kxmilFechaCorta(v) {
  if (!v) return "-";

  const d = new Date(v);

  if (isNaN(d.getTime())) return String(v);

  return d.toLocaleDateString("es-AR");
}

// =========================================================================
// KXMIL INTERNA
// =========================================================================
function kxmilCargarInternas(
  deposito,
  anio,
  forzar
) {

  const clave =
    String(deposito || "") +
    "|" +
    String(anio || "");


  /*
   * Ya tenemos esta tabla en memoria.
   */
  if (
    forzar !== true &&
    Object.prototype.hasOwnProperty.call(
      kxmilInternasCache_,
      clave
    )
  ) {

    kxmilRenderInternas(
      kxmilInternasCache_[clave],
      deposito,
      anio
    );

    return;
  }


  /*
   * La misma consulta ya está viajando.
   */
  if (
    kxmilInternasCargando_[clave]
  ) {
    return;
  }


  kxmilInternasCargando_[clave] =
    true;


  const tbody =
    document.getElementById(
      "kxmilInternaTablaBody"
    );


  if (tbody) {

    tbody.innerHTML = `
      <tr>
        <td colspan="11"
            class="text-center text-muted py-4">
          Consultando roturas internas...
        </td>
      </tr>
    `;
  }


  google.script.run

    .withSuccessHandler(
      function(res) {

        delete kxmilInternasCargando_[
          clave
        ];


        console.log(
          "RESPUESTA consultarKxmilInternasWebHtml:",
          res
        );


        if (!res) {

          kxmilRenderInternasError(
            "consultarKxmilInternasWebHtml devolvió vacío."
          );

          return;
        }


        if (
          res.status !== "OK"
        ) {

          kxmilRenderInternasError(
            "Error internas: " +
            JSON.stringify(res)
          );

          return;
        }


        const data =
          res.data ||
          [];


        /*
         * Guarda únicamente el resultado
         * que ya devolvió el servidor.
         */
        kxmilInternasCache_[clave] =
          data;


        kxmilRenderInternas(
          data,
          deposito,
          anio
        );

      }
    )


    .withFailureHandler(
      function(err) {

        delete kxmilInternasCargando_[
          clave
        ];


        console.error(
          "ERROR consultarKxmilInternasWebHtml:",
          err
        );


        kxmilRenderInternasError(
          "Error consultando internas: " +
          (
            err &&
            err.message
              ? err.message
              : JSON.stringify(err)
          )
        );

      }
    )


    .consultarKxmilInternasWebHtml({

      deposito:
        deposito,

      anio:
        anio

    });
}

function kxmilRenderInternas(data, deposito, anio) {
  const tbody = document.getElementById("kxmilInternaTablaBody");

  if (!tbody) return;

  if (!data.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="11" class="text-center text-muted py-4">
          No hay datos internos para ${deposito} ${anio}.
        </td>
      </tr>
    `;
    return;
  }

  data.sort(function(a, b) {
    return Number(a.mes || 0) - Number(b.mes || 0);
  });

  let html = "";

  data.forEach(function(r) {
    const estadoGlobal = String(r.estadoGlobal || "").toUpperCase();

    let badge = `<span class="badge bg-secondary">${estadoGlobal || "-"}</span>`;

    if (estadoGlobal === "OK") {
      badge = `<span class="badge bg-success">OK</span>`;
    }

    if (estadoGlobal === "EXCEDE") {
      badge = `<span class="badge bg-danger">EXCEDE</span>`;
    }

    if (estadoGlobal === "SIN SALIDAS") {
      badge = `<span class="badge bg-warning text-dark">SIN SALIDAS</span>`;
    }

    const filaClase = estadoGlobal === "EXCEDE" ? "table-danger" : "";

    html += `
      <tr class="${filaClase}">
        <td>
          <strong>${kxmilLimpiarPeriodo(r.periodo)}</strong>
          ${r.periodoAbierto ? `<span class="badge bg-info text-dark ms-1">ABIERTO</span>` : ""}
          <br>
          <small class="text-muted">
            ${kxmilFechaCorta(r.fechaInvAnterior)} → ${r.fechaInvActual ? kxmilFechaCorta(r.fechaInvActual) : "abierto"}
          </small>
        </td>

        <td class="text-end">${kxmilNum(r.salidasMesBultos)}</td>
        <td class="text-end">${kxmilNum(r.limiteBultos)}</td>
        <td class="text-end">${kxmilNum(r.operativaBultos)}</td>
        <td class="text-end">${kxmilNum(r.estibaBultos)}</td>
        <td class="text-end">${kxmilNum(r.diferenciaInventarioBultos)}</td>
        <td class="text-end fw-bold">${kxmilNum(r.totalGlobalBultos)}</td>
        <td class="text-end fw-bold">${kxmilPorcentaje(r.kxmilOperativaPorcentaje)}</td>
        <td class="text-end fw-bold">${kxmilPorcentaje(r.kxmilGlobalPorcentaje)}</td>
        <td class="text-end">${kxmilNum(r.disponibleGlobal)}</td>
        <td class="text-center">${badge}</td>
      </tr>
    `;
  });

  tbody.innerHTML = html;

  const sub = document.getElementById("kxmilInternaSubtituloTabla");

  if (sub) {
    sub.innerText = deposito + " - " + anio + " | Global = Operativa + Estiba + Dif. Inv.";
  }
}

function kxmilRenderInternasError(msg) {
  const tbody = document.getElementById("kxmilInternaTablaBody");

  if (!tbody) return;

  tbody.innerHTML = `
    <tr>
      <td colspan="11" class="text-center text-danger fw-bold py-4">
        ${msg}
      </td>
    </tr>
  `;
}

async function kxmilEnviarConfiabilidadMail() {
  if(false&&typeof esAdmin === "function" &&
    !esAdmin()
  ) {
    alert(
      "Solo ADMIN puede enviar KPI Confiabilidad."
    );

    return;
  }

  const depEl =
    document.getElementById(
      "kxmilDeposito"
    );

  const anioEl =
    document.getElementById(
      "kxmilAnio"
    );

  const cantidadEl =
    document.getElementById(
      "kxmilCantidadAnios"
    );

  const btn =
    document.getElementById(
      "btnEnviarKpiConfMailDesdeKxmil"
    );

  if (
    !depEl ||
    !anioEl ||
    !cantidadEl
  ) {
    alert(
      "No encuentro los filtros de depósito, año y comparación."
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

  const ok =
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
      "El correo incluirá el gráfico y la tabla dentro del mensaje, sin Excel adjunto."
    ));

  if (!ok) {
    return;
  }

  if (btn) {
    btn.disabled =
      true;

    btn.innerText =
      "Enviando...";
  }

  kxmilSetEstado(
    "Generando gráfico y enviando Confiabilidad...",
    "warning"
  );

  google.script.run
    .withSuccessHandler(
      function(res) {
        if (btn) {
          btn.disabled =
            false;

          btn.innerText =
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
              : "No se pudo enviar Confiabilidad.";

          kxmilSetEstado(
            mensaje,
            "danger"
          );

          alert(
            "❌ " +
            mensaje
          );

          return;
        }

        kxmilSetEstado(
          res.message ||
          "Confiabilidad enviada correctamente.",
          "success"
        );

        alert(
          "✅ " +
          (
            res.message ||
            "Confiabilidad enviada correctamente."
          )
        );
      }
    )
    .withFailureHandler(
      function(err) {
        if (btn) {
          btn.disabled =
            false;

          btn.innerText =
            "📧 Enviar Confiabilidad";
        }

        const mensaje =
          err &&
          err.message
            ? err.message
            : String(err);

        kxmilSetEstado(
          "Error enviando Confiabilidad: " +
          mensaje,
          "danger"
        );

        alert(
          "❌ Error enviando Confiabilidad: " +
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

