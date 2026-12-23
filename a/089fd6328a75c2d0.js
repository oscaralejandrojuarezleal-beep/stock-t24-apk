
// circuito-camiones-proyeccion-conciliacion-tablas — funciones de circuito-camiones-proyeccion-conciliacion (origen: CircuitoConciliacion_). Sin cambios de lógica.
function ccpRenderTodoIndex() {
  if (!ccpPanelCacheIndex) return;

  ccpRenderFuentesIndex_();
  ccpRenderCoberturaIndex_();
  ccpRenderTarjetasIndex_();
  ccpRenderNarrativaIndex_();
  ccpRenderGraficosIndex_();
  ccpRenderDetallesIndex_();
}

function ccpFilasTipoIndex_() {
  if (!ccpPanelCacheIndex) return [];

  const tipo = document.getElementById("ccpFiltroTipo").value;

  return (ccpPanelCacheIndex.diario || [])
    .filter(function(d) {
      const fecha = ccpFechaLocalDesdeIsoIndex_(d.fecha);
      return !fecha || fecha.getDay() !== 0;
    })
    .map(function(d) {
      const pendienteEntrada =
        Number(d.entradasPendientesActualizacionSap || 0) +
        Number(d.entradasPendientesActualizacionCc || 0);

      const pendienteSalida =
        Number(d.salidasPendientesActualizacionSap || 0) +
        Number(d.salidasPendientesActualizacionCc || 0);

      const coincidenciasEntrada = pendienteEntrada
        ? 0
        : Number(d.entradasCoinciden || 0);

      const soloSapEntrada = pendienteEntrada
        ? 0
        : Number(d.entradasSoloSap || 0);

      const soloCcEntrada = pendienteEntrada
        ? 0
        : Number(d.entradasSoloCc || 0);

      const denominadorEntrada =
        coincidenciasEntrada + soloSapEntrada + soloCcEntrada;

      const coincidenciasSalida = pendienteSalida
        ? 0
        : Number(d.salidasCoinciden || 0) +
          Number(d.salidasCoincidenOtraFecha || 0);

      const soloSapSalida = pendienteSalida
        ? 0
        : Number(d.salidasSoloSap || 0);

      const soloCcSalida = pendienteSalida
        ? 0
        : Number(d.salidasSoloCc || 0);

      const anuladoSalida = pendienteSalida
        ? 0
        : Number(d.salidasSapAnuladasCc || 0);

      const denominadorSalida =
        coincidenciasSalida + soloSapSalida + soloCcSalida + anuladoSalida;

      let fila;

      if (tipo === "INGRESO") {
        fila = {
          fecha: d.fecha,
          proyectado: Number(d.entradasProyectadas || 0),
          sap: Number(d.sapEntrada || 0),
          cc: Number(d.ccEntrada || 0),
          coincidencias: coincidenciasEntrada,
          soloSap: soloSapEntrada,
          soloCc: soloCcEntrada,
          sapManuales: Number(d.sapEntradaManual || 0),
          sapAnuladoCc: 0,
          viajesAbiertos: Number(d.viajesAbiertos || 0),
          pendientesSap: Number(d.pendientesSapEntrada || 0),
          pendientesCc: Number(d.pendientesCcEntrada || 0),
          pendientesCobertura: pendienteEntrada,
          pendienteCobertura: pendienteEntrada > 0,
          fidelidadNumerador: coincidenciasEntrada,
          fidelidadDenominador: denominadorEntrada,
          estado: d.estadoEntradas || ""
        };

      } else if (tipo === "EGRESO") {
        fila = {
          fecha: d.fecha,
          proyectado: Number(d.salidasProyectadas || 0),
          sap: Number(d.sapSalida || 0),
          cc: Number(d.ccSalida || 0),
          coincidencias: coincidenciasSalida,
          soloSap: soloSapSalida,
          soloCc: soloCcSalida,
          sapManuales: 0,
          sapAnuladoCc: anuladoSalida,
          viajesAbiertos: Number(d.viajesAbiertos || 0),
          pendientesSap: Number(d.pendientesSapSalida || 0),
          pendientesCc: Number(d.pendientesCcSalida || 0),
          pendientesCobertura: pendienteSalida,
          pendienteCobertura: pendienteSalida > 0,
          fidelidadNumerador: coincidenciasSalida,
          fidelidadDenominador: denominadorSalida,
          estado: ""
        };

      } else {
        fila = {
          fecha: d.fecha,
          proyectado:
            Number(d.entradasProyectadas || 0) +
            Number(d.salidasProyectadas || 0),
          sap: Number(d.sapEntrada || 0) + Number(d.sapSalida || 0),
          cc:
            Number(
              d.ccViajesUnicos || 0
            ),
          coincidencias: coincidenciasEntrada + coincidenciasSalida,
          soloSap: soloSapEntrada + soloSapSalida,
          soloCc: soloCcEntrada + soloCcSalida,
          sapManuales: Number(d.sapEntradaManual || 0),
          sapAnuladoCc: anuladoSalida,
          viajesAbiertos: Number(d.viajesAbiertos || 0),
          pendientesSap:
            Number(d.pendientesSapEntrada || 0) +
            Number(d.pendientesSapSalida || 0),
          pendientesCc:
            Number(d.pendientesCcEntrada || 0) +
            Number(d.pendientesCcSalida || 0),
          pendientesCobertura: pendienteEntrada + pendienteSalida,
          pendienteCobertura: pendienteEntrada > 0 || pendienteSalida > 0,
          fidelidadNumerador: coincidenciasEntrada + coincidenciasSalida,
          fidelidadDenominador: denominadorEntrada + denominadorSalida,
          estado: d.estadoEntradas || ""
        };
      }

      if (fila.fidelidadDenominador > 0) {
        fila.fidelidad =
          (fila.fidelidadNumerador / fila.fidelidadDenominador) * 100;
      } else if (fila.pendienteCobertura) {
        fila.fidelidad = null;
      } else if (fila.sap === 0 && fila.cc === 0) {
        fila.fidelidad = null;
      } else {
        fila.fidelidad = 0;
      }

      return fila;
    });
}

function ccpRenderTarjetasIndex_() {
  const cont = document.getElementById("ccpTarjetas");
  const t = ccpTotalesIndex_();
  const fidelidad = ccpFidelidadPeriodoIndex_();
  const dias = ccpFilasTipoIndex_().length;
  const sinDt = (ccpPanelCacheIndex.detalleSalidasSinDt || []).filter(function(d) {
    const fecha = ccpFechaLocalDesdeIsoIndex_(d.fechaReferencia);
    return !fecha || fecha.getDay() !== 0;
  }).length;

  const fidelidadTexto = fidelidad === null
    ? "PENDIENTE"
    : ccpNumeroIndex_(fidelidad, 1) + "%";

  const claseFidelidad = fidelidad === null
    ? "ccp-kpi-warn"
    : fidelidad >= 95
      ? "ccp-kpi-ok"
      : "ccp-kpi-warn";

  const tarjetas = [
    ["Días evaluados", dias, "ccp-kpi-dark"],
    ["Viajes proyectados", t.proyectado, "ccp-kpi-info"],
    ["SAP interfaz", t.sap, "ccp-kpi-info"],
    [
      document.getElementById("ccpFiltroTipo").value === "AMBOS"
        ? "Viajes reales CC"
        : "Circuito CC",
      t.cc,
      "ccp-kpi-info"
    ],
    ["Fidelidad SAP / CC", fidelidadTexto, claseFidelidad],
    ["Solo en SAP", t.soloSap, t.soloSap ? "ccp-kpi-warn" : "ccp-kpi-ok"],
    ["Solo en Circuito", t.soloCc, t.soloCc ? "ccp-kpi-warn" : "ccp-kpi-ok"],
    ["Ingresos SAP manuales", t.sapManuales, t.sapManuales ? "ccp-kpi-info" : "ccp-kpi-ok"],
    ["Pendientes de actualización", t.pendientesCobertura, t.pendientesCobertura ? "ccp-kpi-warn" : "ccp-kpi-ok"],
    ["Salidas SAP sin DT", sinDt, sinDt ? "ccp-kpi-danger" : "ccp-kpi-ok"],
    ["Viajes abiertos", t.viajesAbiertos, t.viajesAbiertos ? "ccp-kpi-danger" : "ccp-kpi-ok"],
    ["Pendientes técnicos SAP", t.pendientesSap, t.pendientesSap ? "ccp-kpi-warn" : "ccp-kpi-ok"]
  ];

  cont.innerHTML = tarjetas.map(function(tarjeta) {
    return '<div class="col-6 col-md-4 col-xl">' +
      '<div class="ccp-kpi ' + tarjeta[2] + '">' +
        '<div class="ccp-kpi-label">' + ccpEscIndex_(tarjeta[0]) + '</div>' +
        '<div class="ccp-kpi-value">' + ccpEscIndex_(tarjeta[1]) + '</div>' +
      '</div>' +
    '</div>';
  }).join("");
}

function ccpRenderNarrativaIndex_() {
  const box = document.getElementById("ccpResumenNarrativo");
  const t = ccpTotalesIndex_();
  const fidelidad = ccpFidelidadPeriodoIndex_();
  const tipo = document.getElementById("ccpFiltroTipo").value;

  const modo = tipo === "INGRESO"
    ? "Las entradas comparan por día documentos 101 únicos generados por INFOR_CIRC contra viajes CC con DT entrante. Los 101 manuales se muestran aparte y no se cuentan como diferencia."
    : tipo === "EGRESO"
      ? "Las salidas se comparan individualmente por DT/Carta de Porte."
      : "Las entradas usan documentos 101 de interfaz por día y las salidas coincidencia exacta de DT/Carta de Porte.";

  const fidelidadTexto = fidelidad === null
    ? "pendiente por falta de cobertura de una fuente"
    : ccpNumeroIndex_(fidelidad, 1) + "%";

  const pendiente = t.pendientesCobertura > 0
    ? " Hay <b>" + ccpNumeroIndex_(t.pendientesCobertura, 0) +
      "</b> operaciones pendientes de actualización; no se computan como diferencias ni reducen la fidelidad."
    : "";

  box.classList.remove("d-none");
  box.innerHTML =
    'Se proyectaron <b>' + ccpNumeroIndex_(t.proyectado, 0) + '</b> viajes. ' +
    'SAP interfaz informa <b>' + ccpNumeroIndex_(t.sap, 0) + '</b> (' +
      ccpDiferenciaTextoIndex_(t.sap - t.proyectado) + ') y ' +
    'Circuito de Camiones <b>' + ccpNumeroIndex_(t.cc, 0) + '</b> (' +
      ccpDiferenciaTextoIndex_(t.cc - t.proyectado) + '). ' +
    'La fidelidad SAP/Circuito es <b>' + fidelidadTexto + '</b>. ' +
    ccpEscIndex_(modo) + pendiente;
}

function ccpRenderGraficosIndex_() {
  const tipo = document.getElementById("ccpFiltroTipo").value;
  const filas = ccpFilasTipoIndex_();
  const labels = filas.map(function(d) {
    return ccpFechaCortaIndex_(d.fecha);
  });

  ccpChartVolumenIndex = ccpCrearChartIndex_(
    "ccpChartVolumen",
    ccpChartVolumenIndex,
    {
      type: "bar",
      plugins: [ccpEtiquetasPuntosPlugin_],
      data: {
        labels: labels,
         datasets:
          tipo === "AMBOS"
            ? [
                {
                  label:
                    "Proyectado",

                  data:
                    filas.map(
                      function(d) {
                        return Number(
                          d.proyectado || 0
                        );
                      }
                    ),

                  ccpDecimales:
                    0,

                  borderWidth:
                    1,

                  borderRadius:
                    4
                },

                {
                  label:
                    "Viajes reales CC",

                  data:
                    filas.map(
                      function(d) {
                        return Number(
                          d.cc || 0
                        );
                      }
                    ),

                  ccpDecimales:
                    0,

                  borderWidth:
                    1,

                  borderRadius:
                    4
                }
              ]
            : [
                {
                  label:
                    "SAP interfaz",

                  data:
                    filas.map(
                      function(d) {
                        return Number(
                          d.sap || 0
                        );
                      }
                    ),

                  ccpDecimales:
                    0,

                  borderWidth:
                    1,

                  borderRadius:
                    4
                },

                {
                  label:
                    "Proyectado",

                  data:
                    filas.map(
                      function(d) {
                        return Number(
                          d.proyectado || 0
                        );
                      }
                    ),

                  ccpDecimales:
                    0,

                  borderWidth:
                    1,

                  borderRadius:
                    4
                },

                {
                  label:
                    "Circuito CC",

                  data:
                    filas.map(
                      function(d) {
                        return Number(
                          d.cc || 0
                        );
                      }
                    ),

                  ccpDecimales:
                    0,

                  borderWidth:
                    1,

                  borderRadius:
                    4
                }
              ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {mode: "index", intersect: false},
        layout: {padding: {top: 24, bottom: 12, left: 6, right: 6}},
        plugins: {
          legend: {position: "bottom"},
          tooltip: {
            callbacks: {
              label: function(contexto) {
                return contexto.dataset.label + ": " + ccpNumeroIndex_(contexto.raw, 0);
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            title: {display: true, text: "Cantidad de viajes"},
            ticks: {precision: 0}
          },
          x: {title: {display: true, text: "Día"}}
        }
      }
    }
  );

  const textoFidelidad = document.getElementById("ccpTextoFidelidad");

  if (textoFidelidad) {
    textoFidelidad.innerText = tipo === "INGRESO"
      ? "Entradas: documentos 101 de INFOR_CIRC contra viajes CC con DT entrante, por día."
      : tipo === "EGRESO"
        ? "Salidas: coincidencia individual por DT/Carta de Porte."
        : "Combina entradas de interfaz por día y salidas por DT/Carta de Porte.";
  }

  ccpChartFidelidadIndex = ccpCrearChartIndex_(
    "ccpChartFidelidad",
    ccpChartFidelidadIndex,
    {
      type: "line",
      plugins: [ccpEtiquetasPuntosPlugin_],
      data: {
        labels: labels,
        datasets: [
          {
            label: "Fidelidad SAP / CC",
            data: filas.map(function(d) {
              return d.fidelidad === null || typeof d.fidelidad === "undefined"
                ? null
                : Number(d.fidelidad);
            }),
            ccpDecimales: 1,
            ccpSufijo: "%",
            tension: 0.25,
            fill: false,
            borderWidth: 3,
            pointRadius: 5,
            pointHoverRadius: 8,
            spanGaps: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {mode: "index", intersect: false},
        layout: {padding: {top: 24, bottom: 12, left: 6, right: 6}},
        plugins: {
          legend: {position: "bottom"},
          tooltip: {
            callbacks: {
              label: function(contexto) {
                if (contexto.raw === null || typeof contexto.raw === "undefined") {
                  return contexto.dataset.label + ": pendiente o sin actividad";
                }
                return contexto.dataset.label + ": " +
                  ccpNumeroIndex_(contexto.raw, 1) + "%";
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            max: 100,
            title: {display: true, text: "Fidelidad %"},
            ticks: {callback: function(valor) { return valor + "%"; }}
          },
          x: {title: {display: true, text: "Día"}}
        }
      }
    }
  );
}

function ccpAsegurarBloquesDetalleIndex_() {
  const bloqueSalidas = document.getElementById("ccpBloqueDiferencias");

  if (bloqueSalidas && !document.getElementById("ccpBloqueEntradas")) {
    bloqueSalidas.insertAdjacentHTML(
      "beforebegin",
      '<div id="ccpBloqueEntradas" class="mb-4">' +
        '<h6 class="fw-bold">Comparación de entradas</h6>' +
        '<div class="small text-muted mb-2">' +
          'Compara por día documentos 101 únicos de INFOR_CIRC contra viajes CC con DT entrante. ' +
          'Los movimientos SAP manuales se muestran aparte.' +
        '</div>' +
        '<div id="ccpTablaEntradas"></div>' +
      '</div>'
    );
  }

  if (bloqueSalidas && !document.getElementById("ccpBloqueSapSinDt")) {
    bloqueSalidas.insertAdjacentHTML(
      "afterend",
      '<div id="ccpBloqueSapSinDt" class="mb-4">' +
        '<h6 class="fw-bold">Salidas SAP sin DT / Carta de Porte</h6>' +
        '<div class="small text-muted mb-2">' +
          'Se informan para revisión, pero no se vinculan automáticamente con un viaje CC.' +
        '</div>' +
        '<div id="ccpTablaSapSinDt"></div>' +
      '</div>'
    );
  }
}

function ccpRenderDetallesIndex_() {
  ccpAsegurarBloquesDetalleIndex_();
  ccpRenderTablaDiariaIndex_();
  ccpRenderEntradasIndex_();
  ccpRenderDiferenciasIndex_();
  ccpRenderSalidasSinDtIndex_();
  ccpRenderPendientesIndex_();
  ccpRenderAdvertenciasIndex_();
  ccpRenderAbiertosIndex_();
  ccpRenderIngresosSinSalidaIndex_();
}

function ccpRenderTablaDiariaIndex_() {
  const cont = document.getElementById("ccpTablaDiaria");
  const filas = ccpFilasTipoIndex_();

  if (!filas.length) {
    cont.innerHTML = '<div class="text-muted small">Sin datos.</div>';
    return;
  }

  cont.innerHTML =
    '<div class="table-responsive"><table class="table table-sm table-bordered ccp-tabla-compacta">' +
      '<thead class="table-light"><tr>' +
        '<th>Fecha</th><th>Proyectado</th><th>SAP interfaz</th><th>SAP manual</th>' +
        '<th>CC</th><th>Coinciden</th><th>Solo SAP</th><th>Solo CC</th>' +
        '<th>Fidelidad</th><th>Pend. actualización</th><th>Pend. técnico</th>' +
      '</tr></thead><tbody>' +
      filas.map(function(d) {
        const fidelidad = d.fidelidad === null
          ? '<span class="badge bg-warning text-dark">Pendiente</span>'
          : ccpNumeroIndex_(d.fidelidad, 1) + "%";

        return '<tr>' +
          '<td class="text-nowrap">' + ccpEscIndex_(ccpFechaCortaIndex_(d.fecha)) + '</td>' +
          '<td>' + ccpNumeroIndex_(d.proyectado, 0) + '</td>' +
          '<td>' + ccpNumeroIndex_(d.sap, 0) + '</td>' +
          '<td>' + ccpNumeroIndex_(d.sapManuales, 0) + '</td>' +
          '<td>' + ccpNumeroIndex_(d.cc, 0) + '</td>' +
          '<td>' + ccpNumeroIndex_(d.coincidencias, 0) + '</td>' +
          '<td>' + ccpNumeroIndex_(d.soloSap, 0) + '</td>' +
          '<td>' + ccpNumeroIndex_(d.soloCc, 0) + '</td>' +
          '<td>' + fidelidad + '</td>' +
          '<td>' + ccpNumeroIndex_(d.pendientesCobertura, 0) + '</td>' +
          '<td>' + ccpNumeroIndex_(d.pendientesSap, 0) + '</td>' +
        '</tr>';
      }).join("") +
      '</tbody></table></div>';
}

function ccpRenderEntradasIndex_() {
  const bloque = document.getElementById("ccpBloqueEntradas");
  const cont = document.getElementById("ccpTablaEntradas");
  const tipo = document.getElementById("ccpFiltroTipo").value;

  if (!bloque || !cont) return;

  if (tipo === "EGRESO") {
    bloque.classList.add("d-none");
    return;
  }

  bloque.classList.remove("d-none");

  const lista = (ccpPanelCacheIndex.detalleEntradas || []).filter(function(d) {
    const fecha = ccpFechaLocalDesdeIsoIndex_(d.fechaReferencia);
    return !fecha || fecha.getDay() !== 0;
  });

  if (!lista.length) {
    cont.innerHTML = '<div class="text-muted small">No hay entradas para el período.</div>';
    return;
  }

  cont.innerHTML =
    '<div class="table-responsive"><table class="table table-sm table-bordered ccp-tabla-compacta">' +
      '<thead class="table-light"><tr>' +
        '<th>Fecha</th><th>Estado</th><th>SAP interfaz</th><th>CC</th>' +
        '<th>Coinciden</th><th>Solo SAP</th><th>Solo CC</th><th>SAP manual</th>' +
        '<th>Documentos SAP</th><th>Documentos manuales</th><th>Usuarios manuales</th>' +
        '<th>Viajes CC</th><th>Detalle</th>' +
      '</tr></thead><tbody>' +
      lista.map(function(d) {
        return '<tr>' +
          '<td class="text-nowrap">' + ccpEscIndex_(ccpFechaCortaIndex_(d.fechaReferencia)) + '</td>' +
          '<td>' + ccpBadgeEstadoIndex_(d.estado) + '</td>' +
          '<td>' + ccpNumeroIndex_(d.sap, 0) + '</td>' +
          '<td>' + ccpNumeroIndex_(d.cc, 0) + '</td>' +
          '<td>' + ccpNumeroIndex_(d.coincidencias, 0) + '</td>' +
          '<td>' + ccpNumeroIndex_(d.soloSap, 0) + '</td>' +
          '<td>' + ccpNumeroIndex_(d.soloCc, 0) + '</td>' +
          '<td>' + ccpNumeroIndex_(d.sapManuales, 0) + '</td>' +
          '<td>' + ccpEscIndex_((d.documentosSap || []).join(", ") || "-") + '</td>' +
          '<td>' + ccpEscIndex_((d.documentosSapManuales || []).join(", ") || "-") + '</td>' +
          '<td>' + ccpEscIndex_((d.usuariosSapManuales || []).join(", ") || "-") + '</td>' +
          '<td>' + ccpEscIndex_((d.viajesCc || []).join(", ") || "-") + '</td>' +
          '<td>' + ccpEscIndex_(d.detalle || "") + '</td>' +
        '</tr>';
      }).join("") +
      '</tbody></table></div>';
}

function ccpRenderDiferenciasIndex_() {
  const cont = document.getElementById("ccpTablaDiferencias");
  const bloque = document.getElementById("ccpBloqueDiferencias");
  const tipo = document.getElementById("ccpFiltroTipo").value;

  if (tipo === "INGRESO") {
    bloque.classList.add("d-none");
    return;
  }

  bloque.classList.remove("d-none");

  const lista = (ccpPanelCacheIndex.detalleSalidas || []).filter(function(d) {
    const fecha = ccpFechaLocalDesdeIsoIndex_(d.fechaReferencia);
    return !fecha || fecha.getDay() !== 0;
  });

  if (!lista.length) {
    cont.innerHTML = '<div class="text-muted small">No hay salidas para el período.</div>';
    return;
  }

  cont.innerHTML =
    '<div class="table-responsive"><table class="table table-sm table-bordered ccp-tabla-compacta">' +
      '<thead class="table-light"><tr>' +
        '<th>Fecha</th><th>Estado</th><th>DT / Carta</th><th>Fecha SAP</th><th>Fecha CC</th>' +
        '<th>Viaje</th><th>Patente</th><th>Documentos SAP</th><th>Usuario SAP</th>' +
        '<th>Hora SAP</th><th>Referencia</th><th>Pedido</th><th>Detalle</th>' +
      '</tr></thead><tbody>' +
      lista.map(function(d) {
        return '<tr>' +
          '<td class="text-nowrap">' + ccpEscIndex_(ccpFechaCortaIndex_(d.fechaReferencia)) + '</td>' +
          '<td>' + ccpBadgeEstadoIndex_(d.estado) + '</td>' +
          '<td class="text-nowrap">' + ccpEscIndex_(d.dt || "-") + '</td>' +
          '<td class="text-nowrap">' + ccpEscIndex_(ccpFechaCortaIndex_(d.fechaSap)) + '</td>' +
          '<td class="text-nowrap">' + ccpEscIndex_(ccpFechaCortaIndex_(d.fechaCc)) + '</td>' +
          '<td>' + ccpEscIndex_(d.viaje || "-") + '</td>' +
          '<td>' + ccpEscIndex_(d.patente || "-") + '</td>' +
          '<td>' + ccpEscIndex_((d.documentosSap || []).join(", ") || "-") + '</td>' +
          '<td>' + ccpEscIndex_((d.usuariosSap || []).join(", ") || "-") + '</td>' +
          '<td>' + ccpEscIndex_((d.horasSap || []).join(", ") || "-") + '</td>' +
          '<td>' + ccpEscIndex_((d.referenciasSap || []).join(", ") || "-") + '</td>' +
          '<td>' + ccpEscIndex_((d.pedidosSap || []).join(", ") || "-") + '</td>' +
          '<td>' + ccpEscIndex_(d.detalle || "") + '</td>' +
        '</tr>';
      }).join("") +
      '</tbody></table></div>';
}

function ccpRenderSalidasSinDtIndex_() {
  const bloque = document.getElementById("ccpBloqueSapSinDt");
  const cont = document.getElementById("ccpTablaSapSinDt");
  const tipo = document.getElementById("ccpFiltroTipo").value;

  if (!bloque || !cont) return;

  if (tipo === "INGRESO") {
    bloque.classList.add("d-none");
    return;
  }

  bloque.classList.remove("d-none");

  const lista = (ccpPanelCacheIndex.detalleSalidasSinDt || []).filter(function(d) {
    const fecha = ccpFechaLocalDesdeIsoIndex_(d.fechaReferencia);
    return !fecha || fecha.getDay() !== 0;
  });

  if (!lista.length) {
    cont.innerHTML = '<div class="text-success small fw-bold">No hay salidas SAP sin DT en el período.</div>';
    return;
  }

  cont.innerHTML =
    '<div class="table-responsive"><table class="table table-sm table-bordered ccp-tabla-compacta">' +
      '<thead class="table-light"><tr>' +
        '<th>Fecha</th><th>Documento</th><th>Movimiento</th><th>Hora</th>' +
        '<th>Usuario</th><th>Referencia</th><th>Pedido</th><th>Detalle</th>' +
      '</tr></thead><tbody>' +
      lista.map(function(d) {
        return '<tr>' +
          '<td>' + ccpEscIndex_(ccpFechaCortaIndex_(d.fechaReferencia)) + '</td>' +
          '<td>' + ccpEscIndex_(d.documento || "-") + '</td>' +
          '<td>' + ccpEscIndex_(d.movimiento || "-") + '</td>' +
          '<td>' + ccpEscIndex_(d.hora || "-") + '</td>' +
          '<td>' + ccpEscIndex_(d.usuario || "-") + '</td>' +
          '<td>' + ccpEscIndex_(d.referencia || "-") + '</td>' +
          '<td>' + ccpEscIndex_(d.pedido || "-") + '</td>' +
          '<td>' + ccpEscIndex_(d.detalle || "") + '</td>' +
        '</tr>';
      }).join("") +
      '</tbody></table></div>';
}

function ccpRenderPendientesIndex_() {
  const cont = document.getElementById("ccpTablaPendientes");
  const tipo = document.getElementById("ccpFiltroTipo").value;
  const lista = (ccpPanelCacheIndex.pendientesSap || []).filter(function(p) {
    const fecha = ccpFechaLocalDesdeIsoIndex_(p.fecha);
    const tipoOk = tipo === "AMBOS" || p.tipo === tipo;
    return tipoOk && (!fecha || fecha.getDay() !== 0);
  });

  if (!lista.length) {
    cont.innerHTML = '<div class="text-success small fw-bold">No hay pendientes técnicos SAP en el período.</div>';
    return;
  }

  cont.innerHTML =
    '<div class="table-responsive"><table class="table table-sm table-bordered ccp-tabla-compacta">' +
      '<thead class="table-light"><tr>' +
        '<th>Fecha</th><th>Tipo</th><th>Documento</th><th>Mov.</th><th>Carta</th>' +
        '<th>Estado</th><th>Códigos</th><th>Detalle</th>' +
      '</tr></thead><tbody>' +
      lista.map(function(p) {
        return '<tr>' +
          '<td class="text-nowrap">' + ccpEscIndex_(ccpFechaCortaIndex_(p.fecha)) + '</td>' +
          '<td>' + ccpEscIndex_(p.tipo) + '</td>' +
          '<td>' + ccpEscIndex_(p.documento) + '</td>' +
          '<td>' + ccpEscIndex_(p.movimiento) + '</td>' +
          '<td>' + ccpEscIndex_(p.carta || "-") + '</td>' +
          '<td>' + ccpBadgeEstadoIndex_(p.estado) + '</td>' +
          '<td>' + ccpEscIndex_((p.codigos || []).join(", ")) + '</td>' +
          '<td>' + ccpEscIndex_(p.detalle) + '</td>' +
        '</tr>';
      }).join("") +
      '</tbody></table></div>';
}

function ccpRenderAdvertenciasIndex_() {
  const cont = document.getElementById("ccpTablaAdvertencias");
  const tipo = document.getElementById("ccpFiltroTipo").value;
  const lista = (ccpPanelCacheIndex.advertenciasSap || []).filter(function(p) {
    const fecha = ccpFechaLocalDesdeIsoIndex_(p.fecha);
    const tipoOk = tipo === "AMBOS" ||
      (p.movimiento === "101" ? tipo === "INGRESO" : tipo === "EGRESO");
    return tipoOk && (!fecha || fecha.getDay() !== 0);
  });

  if (cont && cont.previousElementSibling) {
    cont.previousElementSibling.innerText =
      "Observaciones técnicas conservadas en el histórico SAP para auditoría.";
  }

  if (!lista.length) {
    cont.innerHTML = '<div class="text-success small fw-bold">No hay advertencias SAP en el período.</div>';
    return;
  }

  cont.innerHTML =
    '<div class="table-responsive"><table class="table table-sm table-bordered ccp-tabla-compacta">' +
      '<thead class="table-light"><tr>' +
        '<th>Fecha</th><th>Documento</th><th>Movimiento</th><th>Carta</th>' +
        '<th>Advertencia</th><th>Cuenta como viaje</th>' +
      '</tr></thead><tbody>' +
      lista.map(function(p) {
        return '<tr>' +
          '<td>' + ccpEscIndex_(ccpFechaCortaIndex_(p.fecha)) + '</td>' +
          '<td>' + ccpEscIndex_(p.documento) + '</td>' +
          '<td>' + ccpEscIndex_(p.movimiento) + '</td>' +
          '<td>' + ccpEscIndex_(p.carta || "-") + '</td>' +
          '<td>' + ccpEscIndex_(p.advertencia) + '</td>' +
          '<td>' + (p.cuentaComoViaje
            ? '<span class="badge bg-success">Sí</span>'
            : '<span class="badge bg-secondary">No</span>') + '</td>' +
        '</tr>';
      }).join("") +
      '</tbody></table></div>';
}

function ccpRenderAbiertosIndex_() {
  const cont = document.getElementById("ccpTablaAbiertos");
  const lista = (ccpPanelCacheIndex.viajesAbiertos || []).filter(function(v) {
    const fecha = ccpFechaLocalDesdeIsoIndex_(v.fechaCreacion);
    return !fecha || fecha.getDay() !== 0;
  });

  if (!lista.length) {
    cont.innerHTML = '<div class="text-success small fw-bold">No hay viajes abiertos en el período.</div>';
    return;
  }

  cont.innerHTML =
    '<div class="table-responsive"><table class="table table-sm table-bordered ccp-tabla-compacta">' +
      '<thead class="table-light"><tr>' +
        '<th>Fecha</th><th>Viaje</th><th>Patente</th><th>DT entrante</th><th>DT saliente</th><th>Estado</th>' +
      '</tr></thead><tbody>' +
      lista.map(function(v) {
        return '<tr>' +
          '<td>' + ccpEscIndex_(ccpFechaCortaIndex_(v.fechaCreacion)) + '</td>' +
          '<td>' + ccpEscIndex_(v.viaje) + '</td>' +
          '<td>' + ccpEscIndex_(v.patente) + '</td>' +
          '<td>' + ccpEscIndex_(v.dtEntrante || "-") + '</td>' +
          '<td>' + ccpEscIndex_(v.dtSaliente || "-") + '</td>' +
          '<td>' + ccpEscIndex_(v.estado || "-") + '</td>' +
        '</tr>';
      }).join("") +
      '</tbody></table></div>';
}

function ccpRenderIngresosSinSalidaIndex_() {
  const cont = document.getElementById("ccpTablaIngresosSinSalida");
  const lista = (ccpPanelCacheIndex.ingresosSinSalidaDocumental || []).filter(function(v) {
    const fecha = ccpFechaLocalDesdeIsoIndex_(v.fechaCreacion);
    return !fecha || fecha.getDay() !== 0;
  });

  if (!lista.length) {
    cont.innerHTML = '<div class="text-muted small">No hay casos en el período.</div>';
    return;
  }

  cont.innerHTML =
    '<div class="table-responsive"><table class="table table-sm table-bordered ccp-tabla-compacta">' +
      '<thead class="table-light"><tr>' +
        '<th>Creación</th><th>Cierre</th><th>Viaje</th><th>Patente</th><th>DT entrante</th><th>Detalle</th>' +
      '</tr></thead><tbody>' +
      lista.map(function(v) {
        return '<tr>' +
          '<td>' + ccpEscIndex_(ccpFechaCortaIndex_(v.fechaCreacion)) + '</td>' +
          '<td>' + ccpEscIndex_(ccpFechaCortaIndex_(v.fechaCierre)) + '</td>' +
          '<td>' + ccpEscIndex_(v.viaje) + '</td>' +
          '<td>' + ccpEscIndex_(v.patente) + '</td>' +
          '<td>' + ccpEscIndex_(v.dtEntrante || "-") + '</td>' +
          '<td>' + ccpEscIndex_(v.detalle || "") + '</td>' +
        '</tr>';
      }).join("") +
      '</tbody></table></div>';
}

function ccpRenderFuentesIndex_() {
  const cont = document.getElementById("ccpFuentes");

  if (!ccpPanelCacheIndex) {
    cont.innerText = "";
    return;
  }

  const control = ccpPanelCacheIndex.controlSap || {};
  const modo = control.modoLectura || "-";
  const ventana = control.ventanaDesde
    ? control.ventanaDesde + " al " + (control.fuenteFechaHasta || "-")
    : "reconstrucción completa";

  cont.innerHTML =
    'Fuente SAP: <b>hoja cruda del libro habitual</b> · ' +
    'Lectura: <b>' + ccpEscIndex_(modo) + '</b> (' + ccpEscIndex_(ventana) + ') · ' +
    'Filas leídas: <b>' + ccpNumeroIndex_(control.filasSapLeidas || 0, 0) + '</b> · ' +
    'Base SAP: <b>' + ccpEscIndex_(ccpFechaHoraIndex_(ccpPanelCacheIndex.sapGeneradoEnUtc)) + '</b> · ' +
    'Base CC: <b>' + ccpEscIndex_(ccpFechaHoraIndex_(ccpPanelCacheIndex.ccGeneradoEnUtc)) + '</b> · ' +
    'Reglas: <b>' + ccpEscIndex_(ccpPanelCacheIndex.reglasVersion || "-") + '</b> · ' +
    'Preservados fuera de ventana: <b>' + ccpNumeroIndex_(control.eventosPreservados || 0, 0) + '</b> · ' +
    'Reutilizados: <b>' + ccpNumeroIndex_(control.eventosReutilizados || 0, 0) + '</b> · ' +
    'Recalculados: <b>' + ccpNumeroIndex_(control.eventosRecalculados || 0, 0) + '</b> · ' +
    'Retirados de la ventana: <b>' + ccpNumeroIndex_(control.eventosRetiradosVentana || 0, 0) + '</b> · ' +
    'Ingresos manuales separados: <b>' + ccpNumeroIndex_(control.ingresosManuales || 0, 0) + '</b> · ' +
    'Salidas sin DT: <b>' + ccpNumeroIndex_(control.salidasSinCarta || 0, 0) + '</b>';
}

function ccpRenderCoberturaIndex_() {
  const box = document.getElementById("ccpAdvertenciaCobertura");
  const p = ccpParametrosIndex_();

  const cobertura =
    ccpPanelCacheIndex &&
    ccpPanelCacheIndex.cobertura &&
    ccpPanelCacheIndex.cobertura[p.deposito]
      ? ccpPanelCacheIndex.cobertura[p.deposito]
      : {};

  const diario =
    ccpPanelCacheIndex &&
    Array.isArray(ccpPanelCacheIndex.diario)
      ? ccpPanelCacheIndex.diario
      : [];

  const mensajes = [];

  if (
    cobertura.ccHasta &&
    p.hasta > cobertura.ccHasta
  ) {
    mensajes.push(
      "Circuito de Camiones tiene datos hasta " +
      ccpFechaCortaIndex_(cobertura.ccHasta) +
      "."
    );
  }

  if (
    cobertura.sapHasta &&
    p.hasta > cobertura.sapHasta
  ) {
    mensajes.push(
      "SAP tiene datos hasta " +
      ccpFechaCortaIndex_(cobertura.sapHasta) +
      "."
    );
  }

  /*
   * Cobertura de PROYECCIÓN.
   *
   * proyeccionVersion > 0 distingue:
   * - una proyección real de valor 0
   * - de un día sin información cargada.
   *
   * No modifica cálculos.
   * Sólo mejora el aviso visual.
   */
  let proyeccionHasta = "";

  diario.forEach(function(d) {
    if (
      Number(d.proyeccionVersion || 0) <= 0
    ) {
      return;
    }

    const fecha =
      String(d.fecha || "")
        .substring(0, 10);

    if (!fecha) {
      return;
    }

    if (
      !proyeccionHasta ||
      fecha > proyeccionHasta
    ) {
      proyeccionHasta = fecha;
    }
  });

  if (
    proyeccionHasta &&
    p.hasta > proyeccionHasta
  ) {
    mensajes.push(
      "La proyección tiene datos hasta " +
      ccpFechaCortaIndex_(proyeccionHasta) +
      "."
    );
  } else if (
    !proyeccionHasta &&
    diario.length
  ) {
    mensajes.push(
      "No hay proyección cargada para el período seleccionado."
    );
  }

  if (!mensajes.length) {
    box.classList.add("d-none");
    box.innerText = "";
    return;
  }

  box.classList.remove("d-none");

  box.innerHTML =
    '<b>⚠ Cobertura incompleta:</b> ' +
    ccpEscIndex_(mensajes.join(" ")) +
    ' Los ceros posteriores no deben interpretarse automáticamente como ausencia de viajes.';
}

function ccpCrearChartIndex_(id, anterior, config) {
  if (anterior && typeof anterior.destroy === "function") {
    anterior.destroy();
  }

  const canvas = document.getElementById(id);
  if (!canvas || typeof Chart === "undefined") return null;

  return new Chart(canvas.getContext("2d"), config);
}

