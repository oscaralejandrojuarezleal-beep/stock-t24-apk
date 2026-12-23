
let ccpPanelCacheIndex = null;

let ccpChartVolumenIndex = null;

let ccpChartFidelidadIndex = null;


const ccpEtiquetasPuntosPlugin_ = {
  id: "ccpEtiquetasPuntos",

  afterDatasetsDraw: function(chart) {
    const ctx = chart.ctx;

    ctx.save();
    ctx.font = "bold 10px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillStyle = "#29332d";

    chart.data.datasets.forEach(
      function(dataset, datasetIndex) {
        const meta =
          chart.getDatasetMeta(datasetIndex);

        if (!meta || meta.hidden) {
          return;
        }

        meta.data.forEach(
          function(element, index) {
            const valor =
              Number(dataset.data[index]);

            /*
             * No muestra:
             * - valores vacíos;
             * - valores inválidos;
             * - ceros.
             */
            if (
              !isFinite(valor) ||
              valor <= 0
            ) {
              return;
            }

            const pos =
              element.tooltipPosition();

            const texto =
              valor.toLocaleString(
                "es-AR",
                {
                  maximumFractionDigits:
                    dataset.ccpDecimales || 0,

                  minimumFractionDigits:
                    dataset.ccpDecimales || 0
                }
              ) +
              (
                dataset.ccpSufijo || ""
              );

            ctx.fillText(
              texto,
              pos.x,
              pos.y - 5
            );
          }
        );
      }
    );

    ctx.restore();
  }
};

function ccpParametrosIndex_() {
  // Depósito y fechas salen de la barra de arriba (los mismos para los tres reportes).
  const fg = window.ccFiltroGeneral_();
  return { deposito: fg.deposito, desde: fg.desde, hasta: fg.hasta, tipo: document.getElementById("ccpFiltroTipo").value };
}

// 17/12/2026: los datos los trae "Ver" una sola vez para los 3 módulos (circuito-camiones-menu). Acá solo se pinta lo recibido.
function ccpAplicarPanelIndex_(res) {
  ccpPanelCacheIndex = null;
  ccpLimpiarVistaIndex_();
  if (!res || res.status !== "OK") {
    ccpSetEstadoIndex_(
      res && res.status === "SIN_BASE" ? "WARN" : "ERROR",
      res && res.message ? res.message : "No se pudo cargar la comparación."
    );
    return;
  }
  ccpPanelCacheIndex = res;
  const estado = document.getElementById("ccpEstadoModulo");
  if (estado) estado.classList.add("d-none");
  ccpRenderFuentesIndex_();
  ccpRenderTodoIndex();
}

function ccpCargarPanelIndex() { if (typeof ccVerTodo_ === "function") ccVerTodo_(); }

function ccpTotalesIndex_() {
  return ccpFilasTipoIndex_().reduce(function(t, d) {
    t.proyectado += Number(d.proyectado || 0);
    t.sap += Number(d.sap || 0);
    t.cc += Number(d.cc || 0);
    t.coincidencias += Number(d.coincidencias || 0);
    t.soloSap += Number(d.soloSap || 0);
    t.soloCc += Number(d.soloCc || 0);
    t.sapManuales += Number(d.sapManuales || 0);
    t.sapAnuladoCc += Number(d.sapAnuladoCc || 0);
    t.viajesAbiertos += Number(d.viajesAbiertos || 0);
    t.pendientesSap += Number(d.pendientesSap || 0);
    t.pendientesCc += Number(d.pendientesCc || 0);
    t.pendientesCobertura += Number(d.pendientesCobertura || 0);
    t.fidelidadNumerador += Number(d.fidelidadNumerador || 0);
    t.fidelidadDenominador += Number(d.fidelidadDenominador || 0);
    return t;
  }, {
    proyectado: 0,
    sap: 0,
    cc: 0,
    coincidencias: 0,
    soloSap: 0,
    soloCc: 0,
    sapManuales: 0,
    sapAnuladoCc: 0,
    viajesAbiertos: 0,
    pendientesSap: 0,
    pendientesCc: 0,
    pendientesCobertura: 0,
    fidelidadNumerador: 0,
    fidelidadDenominador: 0
  });
}

function ccpFidelidadPeriodoIndex_() {
  const t = ccpTotalesIndex_();

  if (t.fidelidadDenominador > 0) {
    return (t.fidelidadNumerador / t.fidelidadDenominador) * 100;
  }

  if (t.pendientesCobertura > 0) return null;
  return t.sap === 0 && t.cc === 0 ? 100 : 0;
}

function ccpAlternarDetalleIndex() {
  const panel = document.getElementById("ccpDetallePanel");
  const mostrar = document.getElementById("ccpChkDetalle").checked;
  panel.classList.toggle("d-none", !mostrar);
}

function ccpDescargarExcelIndex() {
  if (!ccpPanelCacheIndex) {
    alert(
      "Primero cargá el análisis."
    );
    return;
  }

  if (
    typeof XLSX === "undefined"
  ) {
    alert(
      "No se pudo cargar la librería para generar Excel."
    );
    return;
  }

  const reportes =
    ccpPanelCacheIndex
      .reportesSimples;

  if (!reportes) {
    alert(
      "La comparación todavía no tiene los reportes simplificados. Recargá el período."
    );
    return;
  }

  const p =
    ccpParametrosIndex_();

  const wb =
    XLSX.utils.book_new();

  function fechaCorta_(iso) {
    const texto =
      String(iso || "");

    if (
      texto.indexOf("SAP ") === 0
    ) {
      return texto;
    }

    const partes =
      texto
        .substring(0, 10)
        .split("-");

    return partes.length === 3
      ? [
          partes[2],
          partes[1],
          partes[0]
        ].join("/")
      : texto;
  }

  function crearHoja_(
    nombre,
    cabeceras,
    filas,
    anchos
  ) {
    const hoja =
      XLSX.utils.aoa_to_sheet(
        [cabeceras].concat(
          filas || []
        )
      );

    hoja["!cols"] =
      (anchos || [])
        .map(
          function(ancho) {
            return {
              wch: ancho
            };
          }
        );

    if (hoja["!ref"]) {
      hoja["!autofilter"] = {
        ref: hoja["!ref"]
      };
    }

    XLSX.utils
      .book_append_sheet(
        wb,
        hoja,
        nombre
      );
  }

  /*
   * PROYECTADO VS REAL
   */

  crearHoja_(
    "PROYECTADO_VS_REAL",

    [
      "FECHA",
      "PROYECTADO",
      "REAL OPERATIVO",
      "DIFERENCIA",
      "DETALLE"
    ],

    (
      reportes.proyectadoVsReal ||
      []
    ).map(
      function(item) {
        return [
          fechaCorta_(
            item.fecha
          ),

          Number(
            item.proyectado || 0
          ),

            Number(
            item.realOperativo ||
            item.realSap ||
            0
          ),

          Number(
            item.diferencia || 0
          ),

          item.detalle || ""
        ];
      }
    ),

    [
      13,
      13,
      13,
      13,
      34
    ]
  );

  /*
   * VIAJES INCOMPLETOS
   */

  crearHoja_(
    "VIAJES_INCOMPLETOS",

    [
      "FECHA",
      "DATO",
      "PROBLEMA"
    ],

    (
      reportes.viajesIncompletos ||
      []
    ).map(
      function(item) {
        return [
          fechaCorta_(
            item.fecha
          ),

          item.dt || "",

          item.problema || ""
        ];
      }
    ),

    [
      13,
      20,
      38
    ]
  );

  /*
   * DIFERENCIAS SAP CC
   */

  crearHoja_(
    "DIFERENCIAS_SAP_CC",

    [
      "FECHA",
      "TIPO",
      "DATO",
      "RESULTADO"
    ],

    (
      reportes.diferenciasSapCc ||
      []
    ).map(
      function(item) {
        return [
          fechaCorta_(
            item.fecha
          ),

          item.tipo || "",

          item.dt || "",

          item.resultado || ""
        ];
      }
    ),

    [
      27,
      12,
      20,
      24
    ]
  );

  /*
   * CC SIN IMPACTO SAP
   */

  crearHoja_(
    "CC_SIN_IMPACTO_SAP",

    [
      "FECHA",
      "DT"
    ],

    (
      reportes.ccSinImpactoSap ||
      []
    ).map(
      function(item) {
        return [
          fechaCorta_(
            item.fecha
          ),

          item.dt || ""
        ];
      }
    ),

    [
      13,
      20
    ]
  );

  const nombre =
    "Conciliacion_" +
    p.deposito.replace(
      /\s+/g,
      "_"
    ) +
    "_" +
    p.desde.replace(
      /-/g,
      ""
    ) +
    "_" +
    p.hasta.replace(
      /-/g,
      ""
    ) +
    ".xlsx";

  XLSX.writeFile(
    wb,
    nombre
  );
}

function ccpBadgeEstadoIndex_(estado) {
  const e = String(estado || "");
  let clase = "bg-secondary";

  if (e === "COINCIDE") clase = "bg-success";
  if (e === "COINCIDE_FECHA_DISTINTA") clase = "bg-info text-dark";
  if (e === "SAP_SIN_CC" || e === "CC_SIN_SAP") clase = "bg-warning text-dark";
  if (e === "CC_CON_SAP_ANULADO" || e === "VIAJE_ABIERTO" || e === "SAP_SIN_DT") {
    clase = "bg-danger";
  }
  if (e.indexOf("PENDIENTE") >= 0 || e.indexOf("AMBIGUA") >= 0) {
    clase = "bg-warning text-dark";
  }
  if (e === "SOLO_MOVIMIENTOS_MANUALES_SAP") clase = "bg-info text-dark";

  return '<span class="badge ccp-badge ' + clase + '">' +
    ccpEscIndex_(ccpEstadoTextoIndex_(e)) +
    '</span>';
}

function ccpEstadoTextoIndex_(estado) {
  const mapa = {
    COINCIDE: "Coincide",
    COINCIDE_FECHA_DISTINTA: "Coincide, distinta fecha",
    SAP_SIN_CC: "Solo en SAP",
    CC_SIN_SAP: "Solo en Circuito",
    CC_CON_SAP_ANULADO: "SAP anulado / CC cerrado",
    ASOCIACION_AMBIGUA: "Asociación ambigua",
    PENDIENTE_ACTUALIZACION_SAP: "Pendiente de actualización SAP",
    PENDIENTE_ACTUALIZACION_CC: "Pendiente de actualización CC",
    SOLO_MOVIMIENTOS_MANUALES_SAP: "Solo movimientos SAP manuales",
    SAP_SIN_DT: "Salida SAP sin DT",
    VALIDO_INTERFAZ_CC: "Ingreso de interfaz válido",
    SAP_INGRESO_MANUAL_NO_CC: "Ingreso SAP manual separado",
    INGRESO_INTERFAZ_SIN_PRODUCTO_IDENTIFICADO: "Ingreso de interfaz sin producto identificado",
    PENDIENTE_SALIDA_SIN_CARTA: "Salida sin DT / Carta de Porte",
    REVERSION_AMBIGUA: "Reversión ambigua",
    REVERSION_SIN_ORIGINAL: "Reversión sin original"
  };

  return mapa[estado] || estado;
}

function ccpDiferenciaTextoIndex_(diferencia) {
  const n = Number(diferencia || 0);
  if (n > 0) return "+" + ccpNumeroIndex_(n, 0) + " sobre lo proyectado";
  if (n < 0) return ccpNumeroIndex_(Math.abs(n), 0) + " por debajo de lo proyectado";
  return "igual a lo proyectado";
}

function ccpSetEstadoIndex_(tipo, mensaje) {
  const box = document.getElementById("ccpEstadoModulo");
  if (!box) return;

  box.className = "alert small mt-3";
  box.classList.remove("d-none");

  if (tipo === "OK") box.classList.add("alert-success");
  else if (tipo === "WARN") box.classList.add("alert-warning");
  else if (tipo === "ERROR") box.classList.add("alert-danger");
  else box.classList.add("alert-info");

  box.innerText = mensaje;
}

function ccpLimpiarVistaIndex_() {
  document.getElementById("ccpTarjetas").innerHTML = "";
  document.getElementById("ccpResumenNarrativo").classList.add("d-none");
  document.getElementById("ccpFuentes").innerHTML = "";
}

function ccpFechaInputIndex_(d) {
  return [
    d.getFullYear(),
    ("0" + (d.getMonth() + 1)).slice(-2),
    ("0" + d.getDate()).slice(-2)
  ].join("-");
}

function ccpFechaLocalDesdeIsoIndex_(iso) {
  const p = String(iso || "").split("-");
  return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
}

function ccpFechaCortaIndex_(iso) {
  if (!iso) return "-";
  const p = String(iso).substring(0, 10).split("-");
  if (p.length !== 3) return String(iso);
  return p[2] + "/" + p[1] + "/" + p[0];
}

function ccpFechaHoraIndex_(iso) {
  if (!iso) return "Sin generar";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return String(iso);
  return d.toLocaleString("es-AR");
}

function ccpNumeroIndex_(valor, decimales) {
  const n = Number(valor || 0);
  return n.toLocaleString("es-AR", {
    minimumFractionDigits: decimales || 0,
    maximumFractionDigits: decimales || 0
  });
}

function ccpEscIndex_(valor) {
  return String(valor == null ? "" : valor)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

