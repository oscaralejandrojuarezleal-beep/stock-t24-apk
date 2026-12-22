
let ccPanelCacheIndex = null;

let ccChartsIndex = {};

// 17/12/2026: los datos los trae "Ver" una sola vez para los 3 módulos (circuito-camiones-menu). Acá solo se pinta lo recibido.
function ccAplicarInformeIndex_(res) {
  if (!res || res.status !== "OK") {
    ccPanelCacheIndex = null;
    ccSetEstadoIndex_(
      res && res.status === "SIN_DATOS" ? "WARN" : "ERROR",
      res && res.message ? res.message : "No se pudo cargar el informe."
    );
    return;
  }

  ccPanelCacheIndex = res;
  const estado = document.getElementById("ccEstadoModulo");
  if (estado) estado.classList.add("d-none");

  const ultima = document.getElementById("ccUltimaActualizacion");
  if (ultima) {
    ultima.innerText = "Último procesamiento: " + ccFechaHoraIndex_(res.generadoEnUtc);
  }

  ccRenderTituloIndex_(res);
  ccRenderTarjetasIndex_(res);
  ccRenderNarrativaIndex_(res.textoResumen || "");
  ccRenderGraficosIndex_(res);
  ccRenderDiasIndex_(res.dias || []);
  ccRenderResumenHoraIndex_(res.resumenPorHora || []);
}

function ccCargarPanelIndex() { if (typeof ccVerTodo_ === "function") ccVerTodo_(); }

function ccRenderTituloIndex_(res) {
  const cont = document.getElementById("ccTituloPeriodo");
  if (!cont) return;

  const p = res.practico || {};

  const diasConViajes =
    Number(
      p.diasConViajes || 0
    );

  cont.innerHTML =
    '<div class="card shadow-sm border-0"><div class="card-body py-3">' +
      '<div class="d-flex justify-content-between align-items-center flex-wrap gap-2">' +
        '<div><div class="fw-bold fs-5">' +
          ccEscIndex_(res.deposito) +
        '</div>' +
        '<div class="small text-muted">' +
          ccEscIndex_(res.nombrePeriodo) +
          ': ' +
          ccFechaCortaIndex_(res.desde) +
          ' al ' +
          ccFechaCortaIndex_(res.hasta) +
        '</div></div>' +
        '<span class="badge bg-success">' +
          ccNumIndex_(diasConViajes) +
          ' días con viajes' +
        '</span>' +
      '</div>' +
    '</div></div>';
}

function ccRenderTarjetasIndex_(res) {
  const cont = document.getElementById("ccTarjetas");
  if (!cont) return;

  const r =
    res.resumenGeneral || {};

  const p =
    res.practico || {};

  const diasConViajes =
    Number(
      p.diasConViajes || 0
    );

  const viajesPeriodo =
    Number(
      p.viajesPeriodo || 0
    );

  const conCierre =
    Number(
      p.conCierre || 0
    );

  const conArribo =
    Number(
      p.conArribo || 0
    );

  const sinCierre =
    Number(
      p.sinCierre || 0
    );

  const capacidadSuperada =
    Number(
      r.horasCapacidadSuperada || 0
    );

  const fueraHorario =
    Number(
      r.horasFueraHorario || 0
    );

  const cierresSinDisponibilidad =
    Number(
      r.horasCierresSinDisponibilidad || 0
    );

  const alertasTotales =
    capacidadSuperada +
    fueraHorario +
    cierresSinDisponibilidad +
    sinCierre;

  const tarjetas = [
    {
      titulo: "Días con viajes",
      valor: diasConViajes,
      detalle: "Días del período con movimiento real.",
      clase: "cc-kpi-ok"
    },
    {
      titulo: "Viajes del período",
      valor: viajesPeriodo,
      detalle: "Viajes únicos registrados en el período.",
      clase: "cc-kpi-ok"
    },
    {
      titulo: "Con cierre",
      valor: conCierre,
      detalle: "Viajes con Fecha Cierre registrada.",
      clase: "cc-kpi-ok"
    },
    {
      titulo: "Con Arribo",
      valor: conArribo,
      detalle: "Viajes que además tienen Arribo registrado.",
      clase:
        conArribo < viajesPeriodo
          ? "cc-kpi-revisar"
          : "cc-kpi-ok"
    },
    {
      titulo: "Sin cierre",
      valor: sinCierre,
      detalle: "Viajes del período que siguen abiertos.",
      clase:
        sinCierre > 0
          ? "cc-kpi-revisar"
          : "cc-kpi-ok"
    },
    {
      titulo: "Alertas técnicas",
      valor: alertasTotales,
      detalle: "Controles técnicos P / A / I / C / CUMCC.",
      clase:
        alertasTotales > 0
          ? "cc-kpi-alerta"
          : "cc-kpi-ok"
    }
  ];

  cont.innerHTML =
    tarjetas.map(
      function(t) {
        return (
          '<div class="col-6 col-md-4 col-xl">' +
            '<div class="cc-kpi ' +
              t.clase +
            '">' +
              '<div class="cc-kpi-label">' +
                ccEscIndex_(t.titulo) +
              '</div>' +
              '<div class="cc-kpi-value">' +
                ccEscIndex_(t.valor) +
              '</div>' +
              '<div class="cc-kpi-sub">' +
                ccEscIndex_(t.detalle) +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }
    ).join("");
}

function ccRenderNarrativaIndex_(texto) {
  const cont = document.getElementById("ccResumenNarrativo");
  if (!cont) return;

  if (!texto) {
    cont.classList.add("d-none");
    cont.innerHTML = "";
    return;
  }

  cont.classList.remove("d-none");
  cont.innerHTML = '<b>Qué pasó en el período:</b><br>' + ccEscIndex_(texto);
}

function ccRenderDiasIndex_(dias) {
  const cont = document.getElementById("ccDiasContenedor");
  const badge = document.getElementById("ccCantidadDias");
  if (!cont) return;

  if (badge) badge.innerText = dias.length + " días";

  if (!dias.length) {
    cont.innerHTML =
      '<div class="col-12 text-center text-muted py-4">' +
      'No hay datos para el período elegido.' +
      '</div>';
    return;
  }

  const mostrar = !!(
    document.getElementById("ccMostrarAnalisisDia") &&
    document.getElementById("ccMostrarAnalisisDia").checked
  );

  cont.innerHTML = dias.map(function(dia) {

    const filasMap = {};

    (dia.filas || []).forEach(function(r) {
      filasMap[Number(r.hora || 0)] = r;
    });

    const filas = [];

    for (let hora = 0; hora < 24; hora++) {
      const r = filasMap[hora] || {};
      const p = Number(r.playaInicialP || 0);
      const cum = Number(r.desvioCumCc || 0);

      filas.push(
        '<tr>' +
          '<td>' + hora + '</td>' +
          '<td class="' + (p < 0 ? "cc-p-negativa" : "") + '">' +
            ccNumIndex_(p) +
          '</td>' +
          '<td>' + ccNumIndex_(r.arribosAltasA) + '</td>' +
          '<td>' + ccNumIndex_(r.ingresosCierresI) + '</td>' +
          '<td>' + ccNumIndex_(r.contratoC) + '</td>' +
          '<td class="' + (cum > 0 ? "cc-cum-positivo" : "") + '">' +
            ccNumIndex_(cum) +
          '</td>' +
        '</tr>'
      );
    }

    const claseTabla = mostrar
      ? "col-12 col-xl-7 cc-dia-tabla-col"
      : "col-12 cc-dia-tabla-col";

    const claseAnalisis = mostrar
      ? "col-12 col-xl-5 cc-analisis-col"
      : "col-12 col-xl-5 cc-analisis-col d-none";

    return (
      '<div class="col-12">' +
        '<div class="cc-dia-card">' +
          '<div class="cc-dia-title">' +
            ccEscIndex_(dia.titulo || ccFechaCortaIndex_(dia.fecha)) +
          '</div>' +
          '<div class="p-3">' +
            '<div class="row g-3 align-items-stretch">' +
              '<div class="' + claseTabla + '">' +
                '<div class="table-responsive">' +
                  '<table class="table table-sm table-bordered cc-tabla-dia mb-0">' +
                    '<thead><tr>' +
  '<th>HORA</th>' +
  '<th>P</th>' +
  '<th>A</th>' +
  '<th>I</th>' +
  '<th>C</th>' +
  '<th>CUMCC</th>' +
'</tr></thead>' +
                    '<tbody>' + filas.join("") + '</tbody>' +
                  '</table>' +
                '</div>' +
              '</div>' +
              '<div class="' + claseAnalisis + '">' +
                ccHtmlAnalisisDiaIndex_(dia) +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }).join("");
}

function ccHtmlAnalisisDiaIndex_(dia) {
  const analisis = dia.analisis || {};
  const estado = analisis.estado || "OK";

  const clase = estado === "ALERTA"
    ? "bg-danger"
    : estado === "REVISAR"
      ? "bg-warning text-dark"
      : "bg-success";

  const observaciones = (analisis.observaciones || []).map(function(o) {
    const claseObs = o.nivel === "ALERTA"
      ? "cc-obs-alerta"
      : o.nivel === "REVISAR"
        ? "cc-obs-revisar"
        : "cc-obs-info";

    const hora = o.hora == null
      ? ""
      : ccPad2Index_(o.hora) + ":00 · ";

    return (
      '<div class="cc-obs-item ' + claseObs + '">' +
        '<div class="fw-bold">' +
          ccEscIndex_(hora + (o.titulo || "")) +
        '</div>' +
        '<div class="text-muted mt-1">' +
          ccEscIndex_(o.detalle || "") +
        '</div>' +
      '</div>'
    );
  }).join("");

  const todosViajes = analisis.viajesSinCierre || [];

  const viajes = todosViajes.slice(0, 20).map(function(v) {
    return (
      '<li class="mb-2">' +
        '<b>Viaje ' + ccEscIndex_(v.viaje || "-") + '</b>' +
        (v.patente ? ' · ' + ccEscIndex_(v.patente) : '') +
        (v.estado ? ' · ' + ccEscIndex_(v.estado) : '') +
        (v.fechaCreacion
          ? '<div class="text-muted">Creación: ' +
            ccEscIndex_(ccFechaHoraIndex_(v.fechaCreacion)) +
            '</div>'
          : '') +
        (v.arribo
          ? '<div class="text-muted">Arribo: ' +
            ccEscIndex_(ccFechaHoraIndex_(v.arribo)) +
            '</div>'
          : '') +
      '</li>'
    );
  }).join("");

  const avisoMas = todosViajes.length > 20
    ? '<div class="small text-muted">El listado completo está en el Excel enviado por mail.</div>'
    : '';

  return (
    '<div class="cc-analisis-dia">' +
      '<div class="d-flex justify-content-between align-items-center gap-2 mb-2">' +
        '<div class="fw-bold">Análisis del día</div>' +
        '<span class="badge ' + clase + '">' +
          ccEscIndex_(estado) +
        '</span>' +
      '</div>' +
      '<div class="small mb-3">' +
        ccEscIndex_(analisis.texto || "Sin análisis disponible.") +
      '</div>' +
      (observaciones ||
        '<div class="cc-obs-item cc-obs-ok">' +
          'Sin alertas operativas.' +
        '</div>') +
      (viajes
        ? '<div class="mt-3">' +
            '<div class="fw-bold small">Viajes sin cierre</div>' +
            '<ul class="small mb-0 ps-3">' + viajes + '</ul>' +
            avisoMas +
          '</div>'
        : '') +
    '</div>'
  );
}

function ccAlternarAnalisisDiaIndex() {
  const mostrar = !!(
    document.getElementById("ccMostrarAnalisisDia") &&
    document.getElementById("ccMostrarAnalisisDia").checked
  );

  document.querySelectorAll(".cc-analisis-col").forEach(function(el) {
    if (mostrar) {
      el.classList.remove("d-none");
    } else {
      el.classList.add("d-none");
    }
  });

  document.querySelectorAll(".cc-dia-tabla-col").forEach(function(el) {
    if (mostrar) {
      el.classList.add("col-xl-7");
    } else {
      el.classList.remove("col-xl-7");
    }
  });
}

function ccRenderResumenHoraIndex_(lista) {
  const tbody = document.getElementById("ccTablaResumenHora");
  if (!tbody) return;

  tbody.innerHTML = lista.map(function(r) {
    return '<tr>' +
      '<td class="text-center fw-bold">' + ccPad2Index_(r.hora) + ':00</td>' +
      '<td class="text-end">' + ccNumIndex_(r.desvioAcumuladoCc) + '</td>' +
      '<td class="text-end">' + ccNumIndex_(r.arribosAltasA) + '</td>' +
      '<td class="text-end">' + ccNumIndex_(r.ingresosCierresI) + '</td>' +
      '<td class="text-end">' + ccNumIndex_(r.contratoC) + '</td>' +
      '<td class="text-end">' + ccNumIndex_(r.diferenciaContratoMenosI) + '</td>' +
      '<td class="text-end">' + Number(r.playaPromedio || 0).toFixed(1) + '</td>' +
      '<td class="text-end">' + ccNumIndex_(r.maxPlaya) + '</td>' +
    '</tr>';
  }).join("");
}

const ccEtiquetasPuntosPlugin_ = {
  id: "ccEtiquetasPuntos",

  afterDatasetsDraw: function(chart) {
    const ctx = chart.ctx;

    ctx.save();
    ctx.font = "700 11px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    chart.data.datasets.forEach(
      function(dataset, datasetIndex) {

        if (
          dataset.ccOcultarEtiquetas ===
          true
        ) {
          return;
        }

        const meta =
          chart.getDatasetMeta(
            datasetIndex
          );

        if (!meta || meta.hidden) {
          return;
        }

        const valores =
          (dataset.data || []).map(
            function(valor) {
              return Number(valor || 0);
            }
          );

        /*
         * Para el gráfico horario identifica
         * únicamente el punto más alto.
         */
        let indicePicoMaximo = -1;

        if (
          dataset.ccSoloPicoMaximo === true
        ) {
          let maximo = -Infinity;

          valores.forEach(
            function(valor, indice) {
              if (
                isFinite(valor) &&
                valor > maximo
              ) {
                maximo = valor;
                indicePicoMaximo = indice;
              }
            }
          );
        }

        meta.data.forEach(
          function(punto, indice) {
            const valor =
              valores[indice];

            if (
              !isFinite(valor) ||
              valor <= 0
            ) {
              return;
            }

            /*
             * En el gráfico horario escribe
             * únicamente el máximo.
             */
            if (
              dataset.ccSoloPicoMaximo === true &&
              indice !== indicePicoMaximo
            ) {
              return;
            }

            const posicion =
              punto.tooltipPosition();

            const colorLinea =
              meta.dataset &&
              meta.dataset.options
                ? meta.dataset.options
                    .borderColor
                : "#212529";

            ctx.fillStyle =
              typeof colorLinea === "string"
                ? colorLinea
                : "#212529";

            let y = posicion.y - 15;

            y = Math.max(
              chart.chartArea.top + 9,
              Math.min(
                chart.chartArea.bottom - 9,
                y
              )
            );

            ctx.fillText(
              String(valor),
              posicion.x,
              y
            );
          }
        );
      }
    );

    ctx.restore();
  }
};

function ccRenderGraficosIndex_(res) {
  const p =
    res.practico || {};

  const horas =
    Array.isArray(
      p.flujoPorHora
    )
      ? p.flujoPorHora
      : [];

  const dias =
    Array.isArray(
      p.viajesPorDia
    )
      ? p.viajesPorDia
      : [];

  const desde =
    ccFechaCortaIndex_(
      res.desde
    );

  const hasta =
    ccFechaCortaIndex_(
      res.hasta
    );

  const deposito =
    String(
      res.deposito || ""
    );

  const nombrePeriodo =
    String(
      res.nombrePeriodo ||
      "Período seleccionado"
    );

  const descHorario =
    document.getElementById(
      "ccDescHorario"
    );

  if (descHorario) {
    descHorario.innerText =
      nombrePeriodo +
      " · " +
      deposito +
      " · " +
      desde +
      " al " +
      hasta +
      ". La altura de cada barra representa el flujo relativo de camiones de esa hora.";
  }

  const descDiario =
    document.getElementById(
      "ccDescDiario"
    );

  if (descDiario) {
    descDiario.innerText =
      nombrePeriodo +
      " · " +
      deposito +
      " · " +
      desde +
      " al " +
      hasta +
      ". Cada barra representa los viajes únicos registrados en ese día operativo.";
  }

  ccCrearChartIndex_(
    "ccChartHorario",
    {
      type: "bar",

      data: {
        labels:
          horas.map(
            function(r) {
              return (
                ccPad2Index_(
                  r.hora
                ) +
                ":00"
              );
            }
          ),

        datasets: [
          {
            label:
              "Flujo de camiones",

            data:
              horas.map(
                function(r) {
                  return Number(
                    r.viajes || 0
                  );
                }
              ),

            ccOcultarEtiquetas:
              true,

            borderWidth:
              1
          }
        ]
      },

      options: {
        responsive: true,
        maintainAspectRatio: false,

        interaction: {
          mode: "index",
          intersect: false
        },

        plugins: {
          legend: {
            position: "bottom"
          },

          tooltip: {
            callbacks: {
              label:
                function(contexto) {
                  return (
                    "Flujo: " +
                    Number(
                      contexto.raw || 0
                    )
                  );
                }
            }
          }
        },

        scales: {
          y: {
            beginAtZero: true,

            suggestedMax:
              ccMaximoGraficoIndex_(
                horas,
                [
                  "viajes"
                ]
              ),

            title: {
              display: true,
              text: "Flujo de camiones"
            },

            ticks: {
              precision: 0
            }
          },

          x: {
            title: {
              display: true,
              text: "Hora del día"
            }
          }
        }
      }
    }
  );

  ccCrearChartIndex_(
    "ccChartDiario",
    {
      type: "bar",

      data: {
        labels:
          dias.map(
            function(r) {
              return ccFechaCortaIndex_(
                r.fecha
              );
            }
          ),

        datasets: [
          {
            label:
              "Viajes por día",

            data:
              dias.map(
                function(r) {
                  return Number(
                    r.viajes || 0
                  );
                }
              ),

            ccOcultarEtiquetas:
              true,

            borderWidth:
              1
          }
        ]
      },

      options: {
        responsive: true,
        maintainAspectRatio: false,

        interaction: {
          mode: "index",
          intersect: false
        },

        plugins: {
          legend: {
            position: "bottom"
          },

          tooltip: {
            callbacks: {
              label:
                function(contexto) {
                  return (
                    "Viajes: " +
                    Number(
                      contexto.raw || 0
                    )
                  );
                }
            }
          }
        },

        scales: {
          y: {
            beginAtZero: true,

            suggestedMax:
              ccMaximoGraficoIndex_(
                dias,
                [
                  "viajes"
                ]
              ),

            title: {
              display: true,
              text: "Cantidad de viajes"
            },

            ticks: {
              precision: 0
            }
          },

          x: {
            title: {
              display: true,
              text: "Día"
            },

            ticks: {
              maxRotation: 45,
              minRotation: 0
            }
          }
        }
      }
    }
  );
}

function ccMaximoGraficoIndex_(
  lista,
  campos
) {
  let maximo = 0;

  (lista || []).forEach(
    function(item) {
      (campos || []).forEach(
        function(campo) {
          maximo = Math.max(
            maximo,
            Number(
              item[campo] || 0
            )
          );
        }
      );
    }
  );

  /*
   * Agrega espacio vertical para que
   * entren los números sobre los puntos.
   */
  return Math.max(
    5,
    Math.ceil(
      maximo * 1.2
    )
  );
}

function ccCrearChartIndex_(
  id,
  config
) {
  const canvas =
    document.getElementById(id);

  if (!canvas) {
    return;
  }

  if (typeof Chart === "undefined") {
    ccSetEstadoIndex_(
      "ERROR",
      "No se pudo cargar Chart.js. Recargá la página con Ctrl + F5."
    );
    return;
  }

  try {
    if (ccChartsIndex[id]) {
      ccChartsIndex[id].destroy();
      delete ccChartsIndex[id];
    }

    config.plugins =
      Array.isArray(config.plugins)
        ? config.plugins
        : [];

    if (
      typeof ccEtiquetasPuntosPlugin_ !== "undefined" &&
      config.plugins.indexOf(ccEtiquetasPuntosPlugin_) < 0
    ) {
      config.plugins.push(
        ccEtiquetasPuntosPlugin_
      );
    }

    ccChartsIndex[id] =
      new Chart(
        canvas,
        config
      );

  } catch (e) {
    console.error(
      "Error creando el gráfico " + id,
      e
    );

    ccSetEstadoIndex_(
      "ERROR",
      "No se pudo dibujar el gráfico: " +
      (e && e.message ? e.message : e)
    );
  }
}

function ccSetEstadoIndex_(tipo, mensaje) {
  const el = document.getElementById("ccEstadoModulo");
  if (!el) return;

  el.className = "alert border small mt-3";

  if (tipo === "OK") el.classList.add("alert-success");
  else if (tipo === "ERROR") el.classList.add("alert-danger");
  else if (tipo === "WARN") el.classList.add("alert-warning");
  else el.classList.add("alert-info");

  el.classList.remove("d-none");
  el.innerText = mensaje || "";
}

function ccBloquearBotonIndex_(btn, bloqueado, texto) {
  if (!btn) return;
  btn.disabled = !!bloqueado;
  btn.innerText = texto;
}

function ccFechaInputIndex_(d) {
  return d.getFullYear() + "-" + ccPad2Index_(d.getMonth() + 1) + "-" + ccPad2Index_(d.getDate());
}

function ccFechaCortaIndex_(iso) {
  const p = String(iso || "").substring(0, 10).split("-");
  return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : String(iso || "");
}

function ccFechaHoraIndex_(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? String(iso) : d.toLocaleString("es-AR");
}

function ccPad2Index_(v) {
  return ("0" + String(v == null ? 0 : v)).slice(-2);
}

function ccNumIndex_(v) {
  const n = Number(v || 0);
  return isNaN(n) ? "0" : n.toLocaleString("es-AR");
}

function ccEscIndex_(v) {
  return String(v == null ? "" : v)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

