
var rdUiRespuesta = null;

function rdInicializarDerrame() {

    var deposito =

      typeof obtenerDepositoActivo === "function"

        ? obtenerDepositoActivo()

        : (

            (typeof usuarioActivo !== "undefined" && usuarioActivo) &&

            usuarioActivo.deposito

              ? usuarioActivo.deposito

              : "CAMPANA"

          );

    var lbl =

      document.getElementById(

        "rdUiDeposito"

      );

    if (lbl) {

      lbl.innerText =

        deposito;

    }

    var lunes =

      document.getElementById(

        "rdUiLunes"

      );

    if (

      lunes &&

      !lunes.value

    ) {

      lunes.value =

        rdLunesActualIso_();

    }

    rdConsultarDerrame(

      false

    );

  }

function rdLunesActualIso_() {

  var fecha =

    new Date();

  var dia =

    fecha.getDay();

  /*

   * Si hoy es lunes, usa hoy.

   * En cualquier otro día, busca el próximo lunes.

   */

  var diferencia =

    dia === 1

      ? 0

      : (8 - dia) % 7;

  fecha.setDate(

    fecha.getDate() +

    diferencia

  );

  var anio =

    fecha.getFullYear();

  var mes =

    String(

      fecha.getMonth() + 1

    ).padStart(

      2,

      "0"

    );

  var diaMes =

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

    diaMes

  );

}

function rdDepositoActivo_() {

    return (

      typeof obtenerDepositoActivo ===

      "function"

        ? obtenerDepositoActivo()

        : (

            (typeof usuarioActivo !== "undefined" && usuarioActivo) &&

            usuarioActivo.deposito

              ? usuarioActivo.deposito

              : "CAMPANA"

          )

    );

  }

function rdUsuarioActivo_() {

    return (

      usuarioActivo &&

      (

        usuarioActivo.usuario ||

        usuarioActivo.nombre ||

        usuarioActivo.clave

      )

        ? (

            usuarioActivo.usuario ||

            usuarioActivo.nombre ||

            usuarioActivo.clave

          )

        : ""

    );

  }

function rdLunesSeleccionado_() {

  var input =

    document.getElementById(

      "rdUiLunes"

    );

  var lunesActual =

    rdLunesActualIso_();

  if (

    input &&

    !input.value

  ) {

    input.value =

      lunesActual;

  }

  return (

    input &&

    input.value

      ? input.value

      : lunesActual

  );

}

function rdEstadoUi_(

    mensaje,

    tipo

  ) {

    var estado =

      document.getElementById(

        "rdUiEstado"

      );

    if (!estado) {

      return;

    }

    estado.className =

      "alert mt-3 mb-0 small alert-" +

      (

        tipo ||

        "light"

      );

    estado.innerText =

      mensaje ||

      "";

  }

function rdConsultarDerrame(

  actualizar,

  mensajeFinal,

  tipoFinal

) {

  var deposito =

    rdDepositoActivo_();

  var lunes =

    rdLunesSeleccionado_();

  var lbl =

    document.getElementById(

      "rdUiDeposito"

    );

  if (lbl) {

    lbl.innerText =

      deposito;

  }

  rdEstadoUi_(

    actualizar

      ? "Actualizando fuentes y consultando Derrame..."

      : "Consultando Derrame...",

    "warning"

  );

  google.script.run

    .withSuccessHandler(

      function(respuesta) {

        if (

          !respuesta ||

          respuesta.status !==

          "OK"

        ) {

          rdEstadoUi_(

            respuesta &&

            respuesta.message

              ? respuesta.message

              : "No se pudo consultar Derrame.",

            "danger"

          );

          return;

        }

        rdUiRespuesta =

          respuesta;

        rdRenderDerrame_(

          respuesta

        );

        rdEstadoUi_(

          mensajeFinal ||

          (

            actualizar

              ? "Derrame actualizado correctamente."

              : "Derrame consultado correctamente."

          ),

          tipoFinal ||

          "success"

        );

      }

    )

    .withFailureHandler(

      function(error) {

        rdEstadoUi_(

          "Error consultando Derrame: " +

          (

            error &&

            error.message

              ? error.message

              : error

          ),

          "danger"

        );

      }

    )

    .consultarDerrameApp({

      deposito:

        deposito,

      lunes:

        lunes,

      actualizar:

        actualizar === true

    });

}

function rdRenderDerrame_(

    respuesta

  ) {

    var resumen =

      respuesta.resumen ||

      {};

    rdTexto_(

      "rdUiActivos",

      resumen.activos || 0

    );

    rdTexto_(

      "rdUiIncluidos",

      resumen.incluidosSemana || 0

    );

    rdTexto_(

      "rdUiExcluidos",

      resumen.excluidosSemana || 0

    );

    rdTexto_(

      "rdUiCerrados",

      resumen.cerrados || 0

    );

    rdTexto_(

      "rdUiBultos",

      rdFormatoNumero_(

        resumen.totalBultosIncluidos ||

        0

      )

    );

    var tipos = [];

    if (resumen.lata) {

      tipos.push(

        "Lata: " +

        rdFormatoNumero_(

          resumen.lata

        )

      );

    }

    if (resumen.botella) {

      tipos.push(

        "Botella: " +

        rdFormatoNumero_(

          resumen.botella

        )

      );

    }

    if (resumen.vino) {

      tipos.push(

        "Vino: " +

        rdFormatoNumero_(

          resumen.vino

        )

      );

    }

    if (resumen.barril) {

      tipos.push(

        "Barril: " +

        rdFormatoNumero_(

          resumen.barril

        )

      );

    }

    rdTexto_(

      "rdUiTipos",

      tipos.length

        ? tipos.join(

            " · "

          )

        : "-"

    );

    rdRenderReporte_(

      respuesta.reporte ||

      {}

    );

    rdRenderFilas_(

      respuesta.rows ||

      []

    );

  }

function rdRenderReporte_(

    reporte

  ) {

    var estado =

      document.getElementById(

        "rdUiEstadoReporte"

      );

    if (estado) {

      estado.innerText =

        reporte.estadoEnvio ||

        "PENDIENTE";

      estado.className =

        "badge ms-1 " +

        (

          reporte.estadoEnvio ===

          "ENVIADO"

            ? "bg-success"

            : "bg-secondary"

        );

    }

    var enlace =

      document.getElementById(

        "rdUiDescarga"

      );

    if (!enlace) {

      return;

    }

    if (

      reporte.urlDescarga

    ) {

      enlace.href =

        reporte.urlDescarga;

      enlace.classList.remove(

        "d-none"

      );

    } else {

      enlace.href =

        "#";

      enlace.classList.add(

        "d-none"

      );

    }

  }

function rdRenderFilas_(

    filas

  ) {

    var tbody =

      document.getElementById(

        "rdUiTabla"

      );

    if (!tbody) {

      return;

    }

    if (

      !filas ||

      !filas.length

    ) {

      tbody.innerHTML =

        '<tr>' +

          '<td colspan="11" class="text-center text-muted py-4">' +

            "No hay registros de Derrame." +

          "</td>" +

        "</tr>";

      return;

    }

    tbody.innerHTML =

      filas.map(

        function(fila) {

          var cerrado =

            fila.estado ===

            "DERRAME ENVIADO";

          var clase = "";

          if (cerrado) {

            clase =

              "rd-cerrado";

          } else if (

            fila.excluirEstaSemana

          ) {

            clase =

              "rd-excluido";

          }

          return (

            '<tr class="' +

              clase +

              '" data-id="' +

              rdEscapeHtml_(

                fila.id

              ) +

              '" data-estado="' +

              rdEscapeHtml_(

                fila.estado

              ) +

              '">' +

              '<td class="text-center">' +

                '<input type="checkbox" class="form-check-input rd-seleccion">' +

              "</td>" +

              "<td><strong>" +

                rdEscapeHtml_(

                  fila.codigo

                ) +

              "</strong></td>" +

              '<td class="rd-descripcion">' +

                rdEscapeHtml_(

                  fila.descripcion

                ) +

              "</td>" +

              "<td>" +

                rdEscapeHtml_(

                  fila.origen

                ) +

              "</td>" +

              "<td>" +

                rdEscapeHtml_(

                  fila.fecha

                ) +

              "</td>" +

              "<td>" +

                rdEscapeHtml_(

                  fila.vencimiento

                ) +

              "</td>" +

              "<td>" +

                rdEscapeHtml_(

                  fila.motivo

                ) +

              "</td>" +

              "<td>" +

                '<input type="number"' +

                  ' min="0"' +

                  ' step="1"' +

                  ' class="form-control form-control-sm rd-bultos"' +

                  ' value="' +

                    Number(

                      fila.bultosReporte ||

                      0

                    ) +

                  '"' +

                  (

                    cerrado

                      ? " disabled"

                      : ""

                  ) +

                ">" +

              "</td>" +

              "<td>" +

                rdSelectTipo_(

                  fila.tipoReporte,

                  cerrado

                ) +

              "</td>" +

              '<td class="text-center">' +

                '<input type="checkbox"' +

                  ' class="form-check-input rd-excluir"' +

                  (

                    fila.excluirEstaSemana

                      ? " checked"

                      : ""

                  ) +

                  (

                    cerrado

                      ? " disabled"

                      : ""

                  ) +

                ">" +

              "</td>" +

              "<td>" +

                rdEscapeHtml_(

                  fila.estado

                ) +

              "</td>" +

            "</tr>"

          );

        }

      ).join(

        ""

      );

  }

function rdSelectTipo_(

    seleccionado,

    deshabilitado

  ) {

    var tipos = [

      "LATA",

      "BOTELLA",

      "VINO",

      "BARRIL"

    ];

    return (

      '<select class="form-select form-select-sm rd-tipo"' +

        (

          deshabilitado

            ? " disabled"

            : ""

        ) +

      ">" +

        tipos.map(

          function(tipo) {

            return (

              '<option value="' +

                tipo +

                '"' +

                (

                  tipo === seleccionado

                    ? " selected"

                    : ""

                ) +

              ">" +

                tipo +

              "</option>"

            );

          }

        ).join(

          ""

        ) +

      "</select>"

    );

  }

function rdRecolectarCambios_() {

    var cambios = [];

    document

      .querySelectorAll(

        "#rdUiTabla tr[data-id]"

      )

      .forEach(

        function(fila) {

          if (

            fila.dataset.estado ===

            "DERRAME ENVIADO"

          ) {

            return;

          }

          cambios.push({

            id:

              fila.dataset.id,

            excluirEstaSemana:

              fila.querySelector(

                ".rd-excluir"

              ).checked,

            bultosReporte:

              Number(

                fila.querySelector(

                  ".rd-bultos"

                ).value ||

                0

              ),

            tipoReporte:

              fila.querySelector(

                ".rd-tipo"

              ).value

          });

        }

      );

    return cambios;

  }

function rdBtnGuardarPreparacionSetEstado_(

  cargando

) {

  var btn =

    document.getElementById(

      "rdBtnGuardarPreparacion"

    );

  if (!btn) {

    return;

  }

  if (cargando) {

    if (!btn.dataset.htmlOriginal) {

      btn.dataset.htmlOriginal =

        btn.innerHTML;

    }

    btn.disabled = true;

    btn.classList.add(

      "disabled"

    );

    btn.innerHTML =

      '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Guardando...';

  } else {

    btn.disabled = false;

    btn.classList.remove(

      "disabled"

    );

    btn.innerHTML =

      btn.dataset.htmlOriginal ||

      "💾 Guardar";

  }

}

function rdLoaderGuardarAsegurarBarras_() {

  var contenedor =

    document.getElementById(

      "rdLoaderGuardarStreaks"

    );

  if (

    !contenedor ||

    contenedor.dataset.iniciado ===

    "SI"

  ) {

    return;

  }

  var barras = [

    {

      left: "7%",

      top: "5%",

      height: 282,

      rot: 31,

      tipo: "is-light",

      dur: "5.6s",

      delay: "-0.3s",

      dx: 26,

      dy: 36,

      backX: -12,

      backY: 12,

      preX: 2,

      preY: -6

    },

    {

      left: "36%",

      top: "8%",

      height: 88,

      rot: 29,

      tipo: "is-green",

      dur: "4.9s",

      delay: "-1.4s",

      dx: 20,

      dy: 48,

      backX: -7,

      backY: 10,

      preX: 1,

      preY: -8

    },

    {

      left: "69%",

      top: "10%",

      height: 78,

      rot: 30,

      tipo: "is-green",

      dur: "5.1s",

      delay: "-2.1s",

      dx: 18,

      dy: 34,

      backX: -9,

      backY: 8,

      preX: 2,

      preY: -5

    },

    {

      left: "88%",

      top: "18%",

      height: 94,

      rot: 31,

      tipo: "is-green",

      dur: "5.3s",

      delay: "-0.9s",

      dx: 14,

      dy: 40,

      backX: -8,

      backY: 12,

      preX: 1,

      preY: -6

    },

    {

      left: "14%",

      top: "43%",

      height: 80,

      rot: 29,

      tipo: "is-light",

      dur: "4.8s",

      delay: "-2.6s",

      dx: 24,

      dy: 30,

      backX: -11,

      backY: 8,

      preX: 2,

      preY: -4

    },

    {

      left: "58%",

      top: "28%",

      height: 72,

      rot: 28,

      tipo: "is-light",

      dur: "5.7s",

      delay: "-1.2s",

      dx: 16,

      dy: 26,

      backX: -6,

      backY: 7,

      preX: 1,

      preY: -5

    },

    {

      left: "95%",

      top: "40%",

      height: 76,

      rot: 30,

      tipo: "is-green",

      dur: "5.0s",

      delay: "-3.1s",

      dx: 10,

      dy: 28,

      backX: -5,

      backY: 8,

      preX: 0,

      preY: -4

    },

    {

      left: "5%",

      top: "74%",

      height: 124,

      rot: 31,

      tipo: "is-green",

      dur: "5.8s",

      delay: "-1.8s",

      dx: 32,

      dy: 54,

      backX: -14,

      backY: 14,

      preX: 2,

      preY: -9

    },

    {

      left: "23%",

      top: "78%",

      height: 96,

      rot: 30,

      tipo: "is-green",

      dur: "4.7s",

      delay: "-0.7s",

      dx: 22,

      dy: 42,

      backX: -10,

      backY: 12,

      preX: 1,

      preY: -6

    },

    {

      left: "45%",

      top: "84%",

      height: 70,

      rot: 29,

      tipo: "is-green",

      dur: "4.6s",

      delay: "-2.3s",

      dx: 16,

      dy: 24,

      backX: -7,

      backY: 6,

      preX: 1,

      preY: -4

    },

    {

      left: "61%",

      top: "80%",

      height: 106,

      rot: 30,

      tipo: "is-green",

      dur: "5.4s",

      delay: "-1.6s",

      dx: 24,

      dy: 46,

      backX: -11,

      backY: 13,

      preX: 2,

      preY: -7

    },

    {

      left: "78%",

      top: "66%",

      height: 90,

      rot: 29,

      tipo: "is-light",

      dur: "5.2s",

      delay: "-2.8s",

      dx: 18,

      dy: 38,

      backX: -8,

      backY: 10,

      preX: 1,

      preY: -5

    }

  ];

  contenedor.innerHTML =

    barras.map(

      function(barra) {

        var largo = Math.max(barra.height, 220);

        return (

          '<span class="rd-loader-streak ' +

            barra.tipo +

            '" style="' +

              "left:" + barra.left + ";" +

              "top:" + barra.top + ";" +

              "height:" + largo + "px;" +

              "--rd-rot:" + barra.rot + "deg;" +

              "--rd-dx:" + Math.round(Math.sin(barra.rot * Math.PI / 180) * (barra.height * 1.35)) + "px;" + "--rd-dy:" + Math.round(-Math.cos(barra.rot * Math.PI / 180) * (barra.height * 1.35)) + "px;" +

              "--rd-back-x:" + barra.backX + "px;" +

              "--rd-back-y:" + barra.backY + "px;" +

              "--rd-pre-x:" + barra.preX + "px;" +

              "--rd-pre-y:" + barra.preY + "px;" +

              "animation-duration:" + barra.dur + ";" +

              "animation-delay:" + barra.delay + ";" +

            '">' +

          "</span>"

        );

      }

    ).join("");

  contenedor.dataset.iniciado =

    "SI";

}

function rdLoaderGuardarMostrar_(

  titulo,

  subtitulo

) {

  rdLoaderGuardarAsegurarBarras_();

  var overlay =

    document.getElementById(

      "rdLoaderGuardar"

    );

  var tituloEl =

    document.getElementById(

      "rdLoaderGuardarTitulo"

    );

  var subtituloEl =

    document.getElementById(

      "rdLoaderGuardarSubtitulo"

    );

  if (tituloEl) {

    tituloEl.innerText =

      titulo ||

      "Guardando cambios...";

  }

  if (subtituloEl) {

    subtituloEl.innerText =

      subtitulo ||

      "Por favor esperá mientras se procesa la información.";

  }

  if (overlay) {

    overlay.classList.add(

      "is-active"

    );

    overlay.setAttribute(

      "aria-hidden",

      "false"

    );

  }

  document.body.classList.add(

    "rd-loader-open"

  );

}

function rdLoaderGuardarOcultar_() {

  var overlay =

    document.getElementById(

      "rdLoaderGuardar"

    );

  if (overlay) {

    overlay.classList.remove(

      "is-active"

    );

    overlay.setAttribute(

      "aria-hidden",

      "true"

    );

  }

  document.body.classList.remove(

    "rd-loader-open"

  );

}

function rdGuardarPreparacionBase_(

  onOk,

  onError

) {

  rdEstadoUi_(

    "Guardando preparación semanal...",

    "warning"

  );

  google.script.run

    .withSuccessHandler(

      function(respuesta) {

        if (

          !respuesta ||

          respuesta.status !==

          "OK"

        ) {

          var mensajeError =

            respuesta &&

            respuesta.message

              ? respuesta.message

              : "No se pudo guardar.";

          rdEstadoUi_(

            mensajeError,

            "danger"

          );

          if (

            typeof onError ===

            "function"

          ) {

            onError(

              mensajeError,

              respuesta

            );

          }

          return;

        }

        var mensaje =

          respuesta.message ||

          "Preparación guardada correctamente.";

        if (

          typeof onOk ===

          "function"

        ) {

          onOk(

            mensaje,

            respuesta

          );

        }

      }

    )

    .withFailureHandler(

      function(error) {

        var mensajeError =

          "Error guardando: " +

          (

            error &&

            error.message

              ? error.message

              : error

          );

        rdEstadoUi_(

          mensajeError,

          "danger"

        );

        if (

          typeof onError ===

          "function"

        ) {

          onError(

            mensajeError,

            error

          );

        }

      }

    )

    .guardarPreparacionDerrameApp({

      deposito:

        rdDepositoActivo_(),

      lunes:

        rdLunesSeleccionado_(),

      usuario:

        rdUsuarioActivo_(),

      cambios:

        rdRecolectarCambios_()

    });

}

function rdGuardarPreparacionConOverlay_() {

  rdBtnGuardarPreparacionSetEstado_(

    true

  );

  rdLoaderGuardarMostrar_(

    "Guardando cambios...",

    "Registrando la preparación semanal."

  );

  rdGuardarPreparacionBase_(

    function(

      mensaje

    ) {

      rdBtnGuardarPreparacionSetEstado_(

        false

      );

      rdLoaderGuardarOcultar_();

      rdConsultarDerrame(

        false,

        mensaje,

        "success"

      );

    },

    function() {

      rdBtnGuardarPreparacionSetEstado_(

        false

      );

      rdLoaderGuardarOcultar_();

    }

  );

}

function rdGuardarPreparacion(

  callback

) {

  rdGuardarPreparacionBase_(

    function(

      mensaje

    ) {

      if (

        typeof callback ===

        "function"

      ) {

        callback(

          mensaje

        );

      } else {

        rdConsultarDerrame(

          false,

          mensaje,

          "success"

        );

      }

    }

  );

}

function rdGenerarExcel() {

  rdGuardarPreparacion(

    function() {

      rdEstadoUi_(

        "Generando Excel de Derrame...",

        "warning"

      );

      google.script.run

        .withSuccessHandler(

          function(respuesta) {

            if (

              !respuesta ||

              respuesta.status !==

              "OK"

            ) {

              rdEstadoUi_(

                respuesta &&

                respuesta.message

                  ? respuesta.message

                  : "No se pudo generar el Excel.",

                "danger"

              );

              return;

            }

            var mensaje =

              "Excel generado correctamente.";

            if (

              respuesta.archivoNombre

            ) {

              mensaje +=

                " Archivo: " +

                respuesta.archivoNombre +

                ".";

            }

            mensaje +=

              " " +

              Number(

                respuesta.cantidadItems ||

                0

              ) +

              " ítems, " +

              rdFormatoNumero_(

                respuesta.totalBultos ||

                0

              ) +

              " bultos.";

            mensaje +=

              " El correo todavía no fue enviado.";

            if (

              respuesta.urlDescarga

            ) {

              rdRenderReporte_({

                estadoEnvio:

                  respuesta.estadoEnvio ||

                  "PENDIENTE",

                urlDescarga:

                  respuesta.urlDescarga

              });

            }

            rdConsultarDerrame(

              false,

              mensaje,

              "success"

            );

          }

        )

        .withFailureHandler(

          function(error) {

            rdEstadoUi_(

              "Error generando Excel: " +

              (

                error &&

                error.message

                  ? error.message

                  : error

              ),

              "danger"

            );

          }

        )

        .generarDerrameApp({

          deposito:

            rdDepositoActivo_(),

          lunes:

            rdLunesSeleccionado_(),

          usuario:

            rdUsuarioActivo_()

        });

    }

  );

}

async function rdEnviarCorreo() {

  if (

    !(await t24Confirmar(

      "¿Guardar la preparación y enviar el reporte de Derrame por correo?\n\n" +

      "Este envío manual se realizará aunque la semana ya figure como ENVIADA."

    ))

  ) {

    return;

  }

  rdEstadoUi_(

    "Guardando, generando Excel y enviando correo...",

    "warning"

  );

  google.script.run

    .withSuccessHandler(

      function(respuesta) {

        if (

          !respuesta ||

          (

            respuesta.status !==

            "OK" &&

            respuesta.status !==

            "OMITIDO"

          )

        ) {

          rdEstadoUi_(

            respuesta &&

            respuesta.message

              ? respuesta.message

              : "No se pudo enviar el correo.",

            "danger"

          );

          return;

        }

        var tipo =

          respuesta.status ===

          "OMITIDO"

            ? "warning"

            : "success";

        var mensaje =

          respuesta.status ===

          "OMITIDO"

            ? (

                respuesta.message ||

                "El reporte ya había sido enviado."

              )

            : "Correo enviado correctamente.";

        if (

          respuesta.status ===

          "OK" &&

          respuesta.archivoNombre

        ) {

          mensaje +=

            " Excel: " +

            respuesta.archivoNombre +

            ".";

        }

        rdConsultarDerrame(

          false,

          mensaje,

          tipo

        );

      }

    )

    .withFailureHandler(

      function(error) {

        rdEstadoUi_(

          "Error enviando correo: " +

          (

            error &&

            error.message

              ? error.message

              : error

          ),

          "danger"

        );

      }

    )

    .guardarYEnviarDerrameApp({

      deposito:

        rdDepositoActivo_(),

      lunes:

        rdLunesSeleccionado_(),

      usuario:

        rdUsuarioActivo_(),

      cambios:

        rdRecolectarCambios_(),

      forzar:

        true

    });

}

function rdIdsSeleccionados_(

    estadoBuscado

  ) {

    var ids = [];

    document

      .querySelectorAll(

        "#rdUiTabla tr[data-id]"

      )

      .forEach(

        function(fila) {

          var check =

            fila.querySelector(

              ".rd-seleccion"

            );

          if (

            check &&

            check.checked &&

            (

              !estadoBuscado ||

              fila.dataset.estado ===

              estadoBuscado

            )

          ) {

            ids.push(

              fila.dataset.id

            );

          }

        }

      );

    return ids;

  }

async function rdMarcarEnviados() {

    var ids =

      rdIdsSeleccionados_(

        "ACTIVO"

      );

    if (!ids.length) {

      alert(

        "Seleccioná al menos un registro activo."

      );

      return;

    }

    if (

      !(await t24Confirmar(

        "¿Marcar " +

        ids.length +

        " registros como DERRAME ENVIADO?"

      ))

    ) {

      return;

    }

    rdEstadoUi_(

      "Marcando registros...",

      "warning"

    );

    google.script.run

      .withSuccessHandler(

        function(respuesta) {

          rdEstadoUi_(

            respuesta.message,

            respuesta.status ===

              "OK"

                ? "success"

                : "danger"

          );

          rdConsultarDerrame(

            false

          );

        }

      )

      .withFailureHandler(

        function(error) {

          rdEstadoUi_(

            "Error marcando registros: " +

            (

              error &&

              error.message

                ? error.message

                : error

            ),

            "danger"

          );

        }

      )

      .marcarDerrameFisicoEnviadoApp({

        deposito:

          rdDepositoActivo_(),

        ids:

          ids,

        usuario:

          rdUsuarioActivo_()

      });

  }

async function rdReactivarSeleccionados() {

    var ids =

      rdIdsSeleccionados_(

        "DERRAME ENVIADO"

      );

    if (!ids.length) {

      alert(

        "Seleccioná al menos un registro cerrado."

      );

      return;

    }

    if (

      !(await t24Confirmar(

        "¿Reactivar " +

        ids.length +

        " registros?"

      ))

    ) {

      return;

    }

    google.script.run

      .withSuccessHandler(

        function(respuesta) {

          rdEstadoUi_(

            respuesta.message,

            respuesta.status ===

              "OK"

                ? "success"

                : "danger"

          );

          rdConsultarDerrame(

            false

          );

        }

      )

      .withFailureHandler(

        function(error) {

          rdEstadoUi_(

            "Error reactivando registros: " +

            (

              error &&

              error.message

                ? error.message

                : error

            ),

            "danger"

          );

        }

      )

      .reactivarDerrameApp({

        deposito:

          rdDepositoActivo_(),

        ids:

          ids

      });

  }

function rdSeleccionarTodos(

    seleccionar

  ) {

    document

      .querySelectorAll(

        "#rdUiTabla .rd-seleccion"

      )

      .forEach(

        function(check) {

          check.checked =

            seleccionar === true;

        }

      );

  }

function rdTexto_(

    id,

    valor

  ) {

    var elemento =

      document.getElementById(

        id

      );

    if (elemento) {

      elemento.innerText =

        valor;

    }

  }

function rdFormatoNumero_(

    valor

  ) {

    return Number(

      valor ||

      0

    ).toLocaleString(

      "es-AR"

    );

  }

function rdEscapeHtml_(

    valor

  ) {

    return String(

      valor === null ||

      valor === undefined

        ? ""

        : valor

    ).replace(

      /[&<>"']/g,

      function(caracter) {

        return {

          "&": "&amp;",

          "<": "&lt;",

          ">": "&gt;",

          '"': "&quot;",

          "'": "&#039;"

        }[

          caracter

        ];

      }

    );

  }

