
function mostrarFormularioRotura(tipo) {
  document.getElementById("formRoturaIP").classList.add("d-none");
  document.getElementById("formRoturaOperativa").classList.add("d-none");

  if (tipo === "IP") {
    document.getElementById("formRoturaIP").classList.remove("d-none");
  }

  if (tipo === "OPERATIVA") {
    document.getElementById("formRoturaOperativa").classList.remove("d-none");
  }
}

function volverMenuRoturas() {
  document.getElementById("formRoturaIP").classList.add("d-none");
  document.getElementById("formRoturaOperativa").classList.add("d-none");
}

function mostrarEstadoRotura(id, mensaje, tipo) {
  const div = document.getElementById(id);
  if (!div) return;

  div.classList.remove("d-none", "alert-light", "alert-success", "alert-danger", "alert-warning");
  div.classList.add("alert-" + (tipo || "light"));
  div.innerText = mensaje;
}

// =====================================================
// EVIDENCIAS ROTURAS - CLIENTE
// Fotos + videos con protección de peso
// =====================================================

const ROT_MAX_VIDEO_CLIENTE_BYTES_ =
  12 * 1024 * 1024;

const ROT_MAX_TOTAL_CLIENTE_BYTES_ =
  18 * 1024 * 1024;

const ROT_COMPRIMIR_IMAGEN_DESDE_BYTES_ =
  1.5 * 1024 * 1024;

const ROT_MAX_LADO_IMAGEN_ =
  1800;

const ROT_CALIDAD_JPEG_ =
  0.78;

// -----------------------------------------------------
// FORMATEAR PESO
// -----------------------------------------------------

function rotFormatearBytesCliente_(bytes) {
  bytes =
    Number(bytes || 0);

  if (bytes < 1024) {
    return bytes + " B";
  }

  if (bytes < 1024 * 1024) {
    return (
      bytes / 1024
    ).toFixed(1) + " KB";
  }

  return (
    bytes /
    1024 /
    1024
  ).toFixed(2) + " MB";
}

// -----------------------------------------------------
// BLOB -> DATA URL
// -----------------------------------------------------
async function rotBlobADataUrl_(blob) {

  if (!blob) {
    throw new Error(
      "No se recibió el archivo."
    );
  }


  function leerConFileReader_() {
    return new Promise(
      function(resolve, reject) {

        const reader =
          new FileReader();


        reader.onload =
          function(e) {

            if (
              !e ||
              !e.target ||
              !e.target.result
            ) {
              reject(
                new Error(
                  "La lectura del archivo quedó vacía."
                )
              );

              return;
            }


            resolve(
              e.target.result
            );
          };


        reader.onerror =
          function() {

            const detalle =
              reader.error &&
              reader.error.name
                ? reader.error.name
                : "ERROR_LECTURA";

            reject(
              new Error(
                detalle
              )
            );
          };


        reader.onabort =
          function() {
            reject(
              new Error(
                "LECTURA_CANCELADA"
              )
            );
          };


        try {

          reader.readAsDataURL(
            blob
          );

        } catch (e) {

          reject(
            e
          );
        }
      }
    );
  }


  let ultimoError =
    null;


  /*
   * Primer intento normal.
   * Si el celular / navegador todavía
   * está preparando la foto, reintentamos.
   */
  for (
    let intento = 1;
    intento <= 3;
    intento++
  ) {

    try {

      return await leerConFileReader_();

    } catch (e) {

      ultimoError =
        e;


      if (
        intento < 3
      ) {

        await new Promise(
          function(resolve) {
            setTimeout(
              resolve,
              intento * 300
            );
          }
        );
      }
    }
  }


  /*
   * Método alternativo:
   * si FileReader falla las 3 veces,
   * intentamos leer directamente el Blob.
   */
  try {

    let buffer;


    if (
      typeof blob.arrayBuffer ===
      "function"
    ) {

      buffer =
        await blob.arrayBuffer();

    } else {

      buffer =
        await new Response(
          blob
        ).arrayBuffer();
    }


    const bytes =
      new Uint8Array(
        buffer
      );


    let binario =
      "";


    const bloque =
      32768;


    for (
      let i = 0;
      i < bytes.length;
      i += bloque
    ) {

      binario +=
        String.fromCharCode.apply(
          null,
          bytes.subarray(
            i,
            Math.min(
              i + bloque,
              bytes.length
            )
          )
        );
    }


    const mime =
      String(
        blob.type ||
        "application/octet-stream"
      );


    return (
      "data:" +
      mime +
      ";base64," +
      btoa(
        binario
      )
    );


  } catch (e) {

    ultimoError =
      e;
  }


  throw new Error(
    "No se pudo leer el archivo seleccionado. " +
    "Volvé a elegir la foto o video. " +
    (
      ultimoError &&
      ultimoError.message
        ? "Detalle: " +
          ultimoError.message
        : ""
    )
  );
}

// -----------------------------------------------------
// COMPRIMIR FOTO SI ES PESADA
// Si no se puede comprimir, conserva original.
// -----------------------------------------------------

function rotComprimirImagenCliente_(archivo) {
  return new Promise(
    function(resolve) {

      const mime =
        String(
          archivo.type || ""
        ).toLowerCase();

      const formatoComprimible =
        mime === "image/jpeg" ||
        mime === "image/jpg" ||
        mime === "image/webp" ||
        mime === "image/png";


      if (
        !formatoComprimible ||
        archivo.size <=
          ROT_COMPRIMIR_IMAGEN_DESDE_BYTES_
      ) {
        resolve(
          archivo
        );

        return;
      }


      const url =
        URL.createObjectURL(
          archivo
        );

      const img =
        new Image();


      img.onload =
        function() {
          try {

            let ancho =
              img.naturalWidth ||
              img.width;

            let alto =
              img.naturalHeight ||
              img.height;


            if (
              ancho >
                ROT_MAX_LADO_IMAGEN_ ||
              alto >
                ROT_MAX_LADO_IMAGEN_
            ) {

              const escala =
                Math.min(
                  ROT_MAX_LADO_IMAGEN_ /
                    ancho,

                  ROT_MAX_LADO_IMAGEN_ /
                    alto
                );

              ancho =
                Math.round(
                  ancho * escala
                );

              alto =
                Math.round(
                  alto * escala
                );
            }


            const canvas =
              document.createElement(
                "canvas"
              );

            canvas.width =
              ancho;

            canvas.height =
              alto;


            const ctx =
              canvas.getContext(
                "2d"
              );

            ctx.drawImage(
              img,
              0,
              0,
              ancho,
              alto
            );


            canvas.toBlob(
              function(blob) {

                URL.revokeObjectURL(
                  url
                );


                if (
                  !blob ||
                  blob.size >=
                    archivo.size
                ) {
                  resolve(
                    archivo
                  );

                  return;
                }


                resolve(
                  blob
                );

              },

              "image/jpeg",
              ROT_CALIDAD_JPEG_
            );


          } catch (e) {

            URL.revokeObjectURL(
              url
            );

            resolve(
              archivo
            );
          }
        };


      img.onerror =
        function() {

          URL.revokeObjectURL(
            url
          );

          // HEIC u otro formato que el navegador
          // no pueda dibujar: se conserva original.
          resolve(
            archivo
          );
        };


      img.src =
        url;
    }
  );
}

// -----------------------------------------------------
// ARCHIVO -> DATA URL
// -----------------------------------------------------

async function archivoADataUrl_(archivo) {

  if (!archivo) {
    throw new Error(
      "Archivo inválido."
    );
  }


  const tipoOriginal =
    String(
      archivo.type || ""
    ).toLowerCase();


  const esImagen =
    tipoOriginal.indexOf(
      "image/"
    ) === 0;


  const esVideo =
    tipoOriginal.indexOf(
      "video/"
    ) === 0;


  if (
    !esImagen &&
    !esVideo
  ) {
    throw new Error(
      "Formato no permitido: " +
      archivo.name +
      ". Solo se permiten fotos y videos."
    );
  }


  // Los videos NO se comprimen en navegador.
  if (
    esVideo &&
    archivo.size >
      ROT_MAX_VIDEO_CLIENTE_BYTES_
  ) {
    throw new Error(
      "El video \"" +
      archivo.name +
      "\" pesa " +
      rotFormatearBytesCliente_(
        archivo.size
      ) +
      ". El máximo seguro por video desde este formulario es " +
      rotFormatearBytesCliente_(
        ROT_MAX_VIDEO_CLIENTE_BYTES_
      ) +
      "."
    );
  }


  let archivoPreparado =
    archivo;


  if (esImagen) {
    archivoPreparado =
      await rotComprimirImagenCliente_(
        archivo
      );
  }


  const dataUrl =
    await rotBlobADataUrl_(
      archivoPreparado
    );


  const mimeFinal =
    String(
      archivoPreparado.type ||
      archivo.type ||
      (
        esImagen
          ? "image/jpeg"
          : "application/octet-stream"
      )
    );


  return {
    nombre:
      archivo.name,

    tipo:
      mimeFinal,

    dataUrl:
      dataUrl,

    bytesOriginal:
      archivo.size || 0,

    bytesEnviados:
      archivoPreparado.size ||
      archivo.size ||
      0,

    esImagen:
      esImagen,

    esVideo:
      esVideo
  };
}

// -----------------------------------------------------
// LEER TODAS LAS EVIDENCIAS
// -----------------------------------------------------

async function leerFotosInput_(
  idInput,
  maximo,
  idEstado,
  opciones
) {

  opciones =
    opciones || {};


  const input =
    document.getElementById(
      idInput
    );


  const archivos =
    Array.from(
      input && input.files
        ? input.files
        : []
    );


  if (
    archivos.length >
    maximo
  ) {
    throw new Error(
      "Máximo permitido: " +
      maximo +
      " evidencias."
    );
  }


  if (
    opciones.primeroDebeSerImagen === true &&
    archivos.length
  ) {

    const tipoPrimero =
      String(
        archivos[0].type || ""
      ).toLowerCase();


    if (
      tipoPrimero.indexOf(
        "image/"
      ) !== 0
    ) {
      throw new Error(
        "La primera evidencia del Incidente IP debe ser una FOTO del remito."
      );
    }
  }


  const pesoOriginal =
    archivos.reduce(
      function(total, archivo) {
        return (
          total +
          Number(
            archivo.size || 0
          )
        );
      },
      0
    );


  if (
    idEstado &&
    archivos.length
  ) {
    mostrarEstadoRotura(
      idEstado,

      "🟡 Procesando " +
      archivos.length +
      " evidencia(s) · " +
      rotFormatearBytesCliente_(
        pesoOriginal
      ) +
      " originales...",

      "warning"
    );
  }


  const evidencias = [];

  let pesoPreparado =
    0;


  for (
    let i = 0;
    i < archivos.length;
    i++
  ) {

    if (idEstado) {
      mostrarEstadoRotura(
        idEstado,

        "🟡 Procesando evidencia " +
        (i + 1) +
        "/" +
        archivos.length +
        ": " +
        archivos[i].name,

        "warning"
      );
    }


    const evidencia =
      await archivoADataUrl_(
        archivos[i]
      );


    evidencias.push(
      evidencia
    );


    pesoPreparado +=
      Number(
        evidencia.bytesEnviados ||
        0
      );


    if (
      pesoPreparado >
      ROT_MAX_TOTAL_CLIENTE_BYTES_
    ) {
      throw new Error(
        "Las evidencias preparadas pesan " +
        rotFormatearBytesCliente_(
          pesoPreparado
        ) +
        ". El máximo seguro para una sola carga desde este formulario es " +
        rotFormatearBytesCliente_(
          ROT_MAX_TOTAL_CLIENTE_BYTES_
        ) +
        "."
      );
    }
  }


  if (
    idEstado &&
    evidencias.length
  ) {

    const pesado =
      pesoPreparado >
      12 * 1024 * 1024;


    mostrarEstadoRotura(
      idEstado,

      pesado
        ? (
            "🟠 Evidencia pesada detectada · " +
            rotFormatearBytesCliente_(
              pesoPreparado
            ) +
            ". Se guardará en Drive y el sistema decidirá ZIP o enlace."
          )
        : (
            "🟡 " +
            evidencias.length +
            "/" +
            evidencias.length +
            " evidencias preparadas · " +
            rotFormatearBytesCliente_(
              pesoPreparado
            ) +
            ". Guardando en Drive y enviando correo..."
          ),

      "warning"
    );
  }


  return evidencias;
}

// ===== Envío único: evita roturas duplicadas si se corta la conexión =====
const ROT_ENVIO_PEND_ = {};

function rotEnvioId_(tipo, datos) {
  let fotos = 0;
  const firma = JSON.stringify(datos, function(k, v) {
    if (/^foto/i.test(k)) {
      fotos += Array.isArray(v) ? v.length : (v ? 1 : 0);
      return undefined;
    }
    return v;
  }) + "|" + fotos;
  const pend = ROT_ENVIO_PEND_[tipo];
  if (pend && pend.firma === firma) return pend.id;
  const id = "ROT_" + tipo + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 10);
  ROT_ENVIO_PEND_[tipo] = { id: id, firma: firma };
  return id;
}

function rotEnvioLimpiar_(tipo) {
  delete ROT_ENVIO_PEND_[tipo];
}

// Si google.script.run falla (celular sin señal, pantalla bloqueada), la rotura
// pudo haberse guardado igual. Se consulta al servidor sin volver a enviarla.
function rotEnvioVerificar_(tipo, envioId, idEstado, alConfirmar, alTerminarSinConfirmar, intento) {
  intento = intento || 0;
  const esperas = [3000, 8000, 15000, 30000];

  if (intento >= esperas.length) {
    mostrarEstadoRotura(
      idEstado,
      "⚠️ No se pudo confirmar si la rotura quedó registrada. " +
      "Podés tocar \"Guardar y enviar mail\" de nuevo SIN cambiar los datos: " +
      "el sistema la reconoce y no la duplica.",
      "warning"
    );
    alTerminarSinConfirmar();
    return;
  }

  setTimeout(function() {
    google.script.run
      .withSuccessHandler(function(r) {
        if (r && r.status === "OK" && r.registroGuardado === true) {
          alConfirmar(r);
          return;
        }
        if (r && r.status === "NO_ENCONTRADO" && intento >= 1) {
          mostrarEstadoRotura(
            idEstado,
            "❌ La rotura NO llegó a registrarse. Revisá la señal y volvé a tocar \"Guardar y enviar mail\".",
            "danger"
          );
          alTerminarSinConfirmar();
          return;
        }
        rotEnvioVerificar_(tipo, envioId, idEstado, alConfirmar, alTerminarSinConfirmar, intento + 1);
      })
      .withFailureHandler(function() {
        rotEnvioVerificar_(tipo, envioId, idEstado, alConfirmar, alTerminarSinConfirmar, intento + 1);
      })
      .consultarEnvioRotura(envioId);
  }, esperas[intento]);
}

async function enviarRoturaOperativa() {

  const btn =
    document.getElementById(
      "btnEnviarRoturaOperativa"
    );


  try {

    btn.disabled =
      true;

    btn.innerText =
      "Procesando...";


    mostrarEstadoRotura(
      "estadoRoturaOperativa",
      "🟡 Revisando evidencias...",
      "warning"
    );


    const clasificacionSeleccionada =
      document.querySelector(
        'input[name="rotOpClasificacion"]:checked'
      );


    if (!clasificacionSeleccionada) {
      throw new Error(
        "Seleccioná si la rotura es OPERATIVA o ESTIBA."
      );
    }


    const opEstiba =
      String(
        clasificacionSeleccionada.value ||
        ""
      )
        .trim()
        .toUpperCase();


    if (
      opEstiba !== "OPERATIVA" &&
      opEstiba !== "ESTIBA"
    ) {
      throw new Error(
        "La clasificación debe ser OPERATIVA o ESTIBA."
      );
    }


    const comentario =
      document
        .getElementById(
          "rotOpTipo"
        )
        .value
        .trim();


    if (!comentario) {
      throw new Error(
        "Completá el comentario de la rotura."
      );
    }


    const fotos =
      await leerFotosInput_(
        "rotOpFotos",
        6,
        "estadoRoturaOperativa"
      );


    mostrarEstadoRotura(
      "estadoRoturaOperativa",
      "🟡 Evidencias listas. Guardando registro en Drive e histórico...",
      "warning"
    );


    btn.innerText =
      "Guardando...";


    const datos = {

      deposito:
        typeof obtenerDepositoActivo ===
          "function"
          ? obtenerDepositoActivo()
          : "CAMPANA",

      opEstiba:
        opEstiba,

      comentario:
        comentario,

      // Compatibilidad anterior
      tipoRotura:
        comentario,

      codigo:
        document
          .getElementById(
            "rotOpCodigo"
          )
          .value
          .trim(),

      vencimiento:
        document
          .getElementById(
            "rotOpVencimiento"
          )
          .value,

      cantidadPallets:
        document
          .getElementById(
            "rotOpPallets"
          )
          .value,

      bultosRotos:
        document
          .getElementById(
            "rotOpBultos"
          )
          .value,

      nave:
        document
          .getElementById(
            "rotOpNave"
          )
          .value
          .trim()
          .toUpperCase(),

      usuario:
        window.usuarioActivo &&
        window.usuarioActivo.nombre
          ? window.usuarioActivo.nombre
          : "",

      observaciones:
        "",

      fotos:
        fotos
    };


    datos.envioId =
      rotEnvioId_("OP", datos);

    const envioId =
      datos.envioId;


    google.script.run

      .withSuccessHandler(
        function(res) {

          rotEnvioLimpiar_("OP");

          btn.disabled =
            false;

          btn.innerText =
            "Guardar y enviar mail";


          if (
            !res ||
            res.status !== "OK"
          ) {

            mostrarEstadoRotura(
              "estadoRoturaOperativa",

              res && res.message
                ? res.message
                : "Error desconocido.",

              "danger"
            );

            return;
          }


          let mensaje =
            res.message ||
            "Registro procesado.";


          // Si guardó el registro pero el mail falló,
          // NO sugerir volver a enviar porque duplicaría la rotura.
          if (
            res.registroGuardado === true &&
            res.mailEnviado !== true
          ) {

            mensaje +=
              "\n\n⚠️ NO vuelvas a enviar este formulario: " +
              "el registro ya quedó guardado en el histórico.";
          }


          mostrarEstadoRotura(
            "estadoRoturaOperativa",
            mensaje,
            res.tipoEstado ||
              (
                res.mailEnviado
                  ? "success"
                  : "danger"
              )
          );


          if (
            res.registroGuardado === true
          ) {

            document
              .getElementById(
                "frmRoturaOperativa"
              )
              .reset();
          }
        }
      )


      .withFailureHandler(
        function(err) {

          btn.innerText =
            "Verificando...";

          mostrarEstadoRotura(
            "estadoRoturaOperativa",
            "⏳ Se cortó la conexión. Verificando si quedó registrado, NO vuelvas a cargarlo..." +
            (
              err && err.message
                ? "\nDetalle: " +
                  err.message
                : ""
            ),
            "warning"
          );

          rotEnvioVerificar_(
            "OP",
            envioId,
            "estadoRoturaOperativa",
            function(r) {
              rotEnvioLimpiar_("OP");
              btn.disabled = false;
              btn.innerText = "Guardar y enviar mail";
              mostrarEstadoRotura(
                "estadoRoturaOperativa",
                "✅ Quedó registrado. " + String(r.message || ""),
                r.tipoEstado || "success"
              );
              document.getElementById("frmRoturaOperativa").reset();
            },
            function() {
              btn.disabled = false;
              btn.innerText = "Guardar y enviar mail";
            }
          );
        }
      )


      .guardarRoturaOperativaUnica(
        datos
      );


  } catch (e) {

    btn.disabled =
      false;

    btn.innerText =
      "Guardar y enviar mail";


    mostrarEstadoRotura(
      "estadoRoturaOperativa",
      e.message || e,
      "danger"
    );
  }
}

async function enviarRoturaIP() {

  const btn =
    document.getElementById(
      "btnEnviarRoturaIP"
    );


  try {

    btn.disabled =
      true;

    btn.innerText =
      "Procesando...";


    mostrarEstadoRotura(
      "estadoRoturaIP",
      "🟡 Revisando evidencias...",
      "warning"
    );


    const tipoSeleccionado =
      document.querySelector(
        'input[name="rotIpTipoResponsabilidad"]:checked'
      );


    if (!tipoSeleccionado) {
      throw new Error(
        "Seleccioná si es Rotura Transporte, Origen o Frescura."
      );
    }


    const esHoy =
      document
        .getElementById(
          "rotIpFechaHoy"
        )
        .checked;


    const fechaManual =
      document
        .getElementById(
          "rotIpFechaIncidente"
        )
        .value
        .trim();


    if (
      !esHoy &&
      !fechaManual
    ) {
      throw new Error(
        "Si no es hoy, tenés que escribir la fecha del incidente."
      );
    }


    const fotosIncidente =
      await leerFotosInput_(
        "rotIpFotos",
        7,
        "estadoRoturaIP",
        {
          primeroDebeSerImagen:
            true
        }
      );


    const fotoRemito =
      fotosIncidente.length
        ? [
            fotosIncidente[0]
          ]
        : [];


    const fotosCamion =
      fotosIncidente.slice(
        1,
        7
      );


    mostrarEstadoRotura(
      "estadoRoturaIP",
      "🟡 Evidencias listas. Guardando registro en Drive e histórico...",
      "warning"
    );


    btn.innerText =
      "Guardando...";


    const datos = {

      deposito:
        typeof obtenerDepositoActivo ===
          "function"
          ? obtenerDepositoActivo()
          : "",

      tipoResponsabilidad:
        tipoSeleccionado.value,

      esHoy:
        esHoy,

      fechaIncidente:
        fechaManual,

      dt:
        document
          .getElementById(
            "rotIpDT"
          )
          .value
          .trim(),

      origen:
        document
          .getElementById(
            "rotIpOrigen"
          )
          .value
          .trim()
          .toUpperCase(),

      ol:
        String(
          document
            .getElementById(
              "rotIpOL"
            )
            .value || ""
        )
          .trim()
          .toUpperCase(),

      patente:
        document
          .getElementById(
            "rotIpPatente"
          )
          .value
          .trim()
          .toUpperCase(),

      codigo:
        document
          .getElementById(
            "rotIpCodigo"
          )
          .value
          .trim(),

      vencimiento:
        document
          .getElementById(
            "rotIpVencimiento"
          )
          .value
          .trim(),

      lote:
        document
          .getElementById(
            "rotIpLote"
          )
          .value
          .trim()
          .toUpperCase(),

      cantidadPallets:
        document
          .getElementById(
            "rotIpPallets"
          )
          .value,

      nave:
        document
          .getElementById(
            "rotIpNave"
          )
          .value
          .trim()
          .toUpperCase(),

      fotoRemito:
        fotoRemito.length
          ? fotoRemito[0]
          : null,

      fotosCamion:
        fotosCamion,

      usuario:
        window.usuarioActivo &&
        window.usuarioActivo.nombre
          ? window.usuarioActivo.nombre
          : "",

      observaciones:
        ""
    };


    datos.envioId =
      rotEnvioId_("IP", datos);

    const envioId =
      datos.envioId;


    google.script.run

      .withSuccessHandler(
        function(res) {

          rotEnvioLimpiar_("IP");

          btn.disabled =
            false;

          btn.innerText =
            "Guardar y enviar mail";


          if (
            !res ||
            res.status !== "OK"
          ) {

            mostrarEstadoRotura(
              "estadoRoturaIP",

              res && res.message
                ? res.message
                : "Error desconocido.",

              "danger"
            );

            return;
          }


          let mensaje =
            res.message ||
            "Registro procesado.";


          if (
            res.registroGuardado === true &&
            res.mailEnviado !== true
          ) {

            mensaje +=
              "\n\n⚠️ NO vuelvas a enviar este formulario: " +
              "el registro ya quedó guardado en el histórico.";
          }


          mostrarEstadoRotura(
            "estadoRoturaIP",
            mensaje,
            res.tipoEstado ||
              (
                res.mailEnviado
                  ? "success"
                  : "danger"
              )
          );


          if (
            res.registroGuardado === true
          ) {

            document
              .getElementById(
                "frmRoturaIP"
              )
              .reset();

            alternarFechaIncidenteIP();
          }
        }
      )


      .withFailureHandler(
        function(err) {

          btn.innerText =
            "Verificando...";

          mostrarEstadoRotura(
            "estadoRoturaIP",
            "⏳ Se cortó la conexión. Verificando si quedó registrado, NO vuelvas a cargarlo..." +
            (
              err && err.message
                ? "\nDetalle: " +
                  err.message
                : ""
            ),
            "warning"
          );

          rotEnvioVerificar_(
            "IP",
            envioId,
            "estadoRoturaIP",
            function(r) {
              rotEnvioLimpiar_("IP");
              btn.disabled = false;
              btn.innerText = "Guardar y enviar mail";
              mostrarEstadoRotura(
                "estadoRoturaIP",
                "✅ Quedó registrado. " + String(r.message || ""),
                r.tipoEstado || "success"
              );
              document.getElementById("frmRoturaIP").reset();
              alternarFechaIncidenteIP();
            },
            function() {
              btn.disabled = false;
              btn.innerText = "Guardar y enviar mail";
            }
          );
        }
      )


      .guardarRoturaIncidenteIPUnica(
        datos
      );


  } catch (e) {

    btn.disabled =
      false;

    btn.innerText =
      "Guardar y enviar mail";


    mostrarEstadoRotura(
      "estadoRoturaIP",
      e.message || e,
      "danger"
    );
  }
}

function soloNumerosRoturas(input) {
  input.value =
    String(input.value || "")
      .replace(/\D/g, "");
}

function alternarFechaIncidenteIP() {
  const chk =
    document.getElementById(
      "rotIpFechaHoy"
    );

  const input =
    document.getElementById(
      "rotIpFechaIncidente"
    );

  if (!chk || !input) return;

  if (chk.checked) {
    input.value = "";
    input.disabled = true;
    input.required = false;
  } else {
    input.disabled = false;
    input.required = true;
    input.focus();
  }
}

function formatearFechaManualRoturas(input) {
  let v = String(input.value || "").replace(/\D/g, "");

  // permite DD/MM/AA o DD/MM/AAAA
  v = v.slice(0, 8);

  if (v.length <= 2) {
    input.value = v;
    return;
  }

  if (v.length <= 4) {
    input.value = v.slice(0, 2) + "/" + v.slice(2);
    return;
  }

  input.value = v.slice(0, 2) + "/" + v.slice(2, 4) + "/" + v.slice(4);
}

