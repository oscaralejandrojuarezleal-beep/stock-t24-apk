
var FE_LAYOUT_ITEMS = [];

var FE_PREVIEW_ITEMS = [];

var FE_LAYOUT_CARGANDO = false;

function inicializarFrentesEstiba() {
    feActualizarDeposito_();

    const body =
      document.getElementById(
        "feManualBody"
      );

    if (
      body &&
      body.children.length === 0
    ) {
      agregarLineaManualFrente();
    }

    cambiarModoFrentesEstiba();
  }

function feActualizarDeposito_() {
    const lbl =
      document.getElementById(
        "feLblDeposito"
      );

    if (lbl) {
      lbl.innerText =
        frentesObtenerDeposito_();
    }
  }

function frentesObtenerDeposito_() {
    if (
      typeof obtenerDepositoActivo ===
      "function"
    ) {
      return obtenerDepositoActivo();
    }

    const cmb =
      document.getElementById(
        "cmbDepositoAdmin"
      );

    if (
      cmb &&
      cmb.value
    ) {
      return cmb.value;
    }

    const lbl =
      document.getElementById(
        "lblDepositoActivo"
      );

    if (
      lbl &&
      lbl.innerText
    ) {
      return String(
        lbl.innerText || ""
      ).trim();
    }

    return "CAMPANA";
  }

async function cambiarModoFrentesEstiba() {
    feActualizarDeposito_();

    const modo =
      feGetValue_("feModo");

    feMostrarPanel_(
      "fePanelManual",
      modo === "MANUAL"
    );

    feMostrarPanel_(
      "fePanelLayout",
      modo === "LAYOUT" ||
      modo === "PENDIENTES"
    );

    feMostrarPanel_(
      "fePanelCompleto",
      modo === "COMPLETO"
    );

    feSetEstado_("", "");

    const panelLayout =
      document.getElementById(
        "fePanelLayout"
      );

    if (panelLayout) {
      const titulo =
        panelLayout.querySelector(
          ".fe-section-title"
        );

      const subtitulo =
        panelLayout.querySelector(
          ".fe-section-subtitle"
        );

      const filtros =
        panelLayout.querySelector(
          ".fe-grid-layout"
        );

      if (modo === "PENDIENTES") {
        if (titulo) {
          titulo.innerText =
            "Marcados en Layout";
        }

        if (subtitulo) {
          subtitulo.innerText =
            "Posiciones marcadas como falta de rótulo en el Layout del depósito activo.";
        }

        if (filtros) {
          filtros.classList.add(
            "d-none"
          );
        }
      }

      else {
        if (titulo) {
          titulo.innerText =
            "Selección desde layout";
        }

        if (subtitulo) {
          subtitulo.innerText =
            "Elegí posiciones cargadas en Frescura/Layout del depósito activo.";
        }

        if (filtros) {
          filtros.classList.remove(
            "d-none"
          );
        }
      }
    }

    if (
      modo === "LAYOUT" ||
      modo === "PENDIENTES"
    ) {
      await cargarLayoutFrentesEstiba();
    }
  }

function feMostrarPanel_(
    id,
    visible
  ) {
    const el =
      document.getElementById(id);

    if (!el) {
      return;
    }

    el.classList.toggle(
      "d-none",
      !visible
    );
  }

// =========================================================
  // CARGA MANUAL
  // =========================================================

  function agregarLineaManualFrente(item) {
    item = item || {};

    const body =
      document.getElementById(
        "feManualBody"
      );

    if (!body) {
      return;
    }

    const tr =
      document.createElement("tr");

    tr.innerHTML =

      '<td style="min-width:110px;">' +

        '<input ' +
          'type="text" ' +
          'class="form-control form-control-sm fe-codigo" ' +
          'inputmode="numeric" ' +
          'pattern="[0-9]*" ' +
          'placeholder="Código" ' +
          'value="' +
            feEsc_(
              item.codigo || ""
            ) +
          '" ' +
          'oninput="' +
            "feSoloNumeros_(this);" +
            "feBuscarSkuManual_(this)" +
          '">' +

      "</td>" +


      '<td style="min-width:240px;">' +

        '<div ' +
          'class="small fw-bold fe-descripcion text-muted" ' +
          'data-descripcion="">' +

          "Sin validar" +

        "</div>" +

      "</td>" +


      '<td style="min-width:120px;">' +

        '<input ' +
          'type="text" ' +
          'class="form-control form-control-sm fe-vto" ' +
          'inputmode="numeric" ' +
          'maxlength="8" ' +
          'placeholder="DD/MM/AA" ' +
          'value="' +
            feEsc_(
              item.vencimiento || ""
            ) +
          '" ' +
          'oninput="feFormatearFecha_(this)">' +

      "</td>" +


      '<td style="min-width:90px;">' +

        '<input ' +
          'type="number" ' +
          'class="form-control form-control-sm fe-cantidad" ' +
          'min="1" ' +
          'step="1" ' +
          'value="' +
            feEsc_(
              item.cantidadCarteles || 1
            ) +
          '">' +

      "</td>" +


      '<td style="min-width:80px;">' +

        '<input ' +
          'type="text" ' +
          'class="form-control form-control-sm fe-nave text-uppercase" ' +
          'placeholder="Nave" ' +
          'value="' +
            feEsc_(
              item.nave || ""
            ) +
          '">' +

      "</td>" +


      '<td style="min-width:90px;">' +

        '<input ' +
          'type="text" ' +
          'class="form-control form-control-sm fe-pasillo text-uppercase" ' +
          'placeholder="Pasillo" ' +
          'value="' +
            feEsc_(
              item.pasillo || ""
            ) +
          '">' +

      "</td>" +


      '<td style="min-width:100px;">' +

        '<input ' +
          'type="text" ' +
          'class="form-control form-control-sm fe-posicion text-uppercase" ' +
          'placeholder="Posición" ' +
          'value="' +
            feEsc_(
              item.posicion || ""
            ) +
          '">' +

      "</td>" +


      '<td class="text-center" style="width:50px;">' +

        '<button ' +
          'type="button" ' +
          'class="btn btn-outline-danger btn-sm" ' +
          'onclick="eliminarLineaManualFrente(this)">' +

          "✖" +

        "</button>" +

      "</td>";

    body.appendChild(tr);
  }

function eliminarLineaManualFrente(btn) {
    const tr =
      btn.closest("tr");

    if (tr) {
      tr.remove();
    }

    const body =
      document.getElementById(
        "feManualBody"
      );

    if (
      body &&
      body.children.length === 0
    ) {
      agregarLineaManualFrente();
    }
  }

function feBuscarSkuManual_(input) {
    const codigoConsulta =
      String(
        input.value || ""
      ).trim();

    const tr =
      input.closest("tr");

    const lbl =
      tr
        ? tr.querySelector(
            ".fe-descripcion"
          )
        : null;

    if (!lbl) {
      return;
    }

    if (codigoConsulta.length < 3) {
      lbl.dataset.descripcion = "";

      lbl.className =
        "small fw-bold " +
        "fe-descripcion " +
        "text-muted";

      lbl.innerText =
        "Sin validar";

      return;
    }

    lbl.dataset.descripcion = "";

    lbl.className =
      "small fw-bold " +
      "fe-descripcion " +
      "fe-desc-warn";

    lbl.innerText =
      "Consultando...";

    if (
      typeof google === "undefined" ||
      !google.script ||
      !google.script.run
    ) {
      lbl.className =
        "small fw-bold " +
        "fe-descripcion " +
        "text-muted";

      lbl.innerText =
        "Se validará al conectar servidor";

      return;
    }

    google.script.run

      .withSuccessHandler(
        function(res) {
          // Ignora una respuesta vieja
          // si el usuario siguió escribiendo.
          if (
            String(
              input.value || ""
            ).trim() !==
            codigoConsulta
          ) {
            return;
          }

          if (
            !res ||
            res.status !== "OK"
          ) {
            lbl.dataset.descripcion = "";

            lbl.className =
              "small fw-bold " +
              "fe-descripcion " +
              "fe-desc-error";

            lbl.innerText =
              res && res.message
                ? res.message
                : "No encontrado";

            return;
          }

          lbl.dataset.descripcion =
            res.descripcion || "";

          lbl.className =
            "small fw-bold " +
            "fe-descripcion " +
            "fe-desc-ok";

          lbl.innerText =
            res.descripcion ||
            "SKU encontrado";
        }
      )

      .withFailureHandler(
        function(err) {
          if (
            String(
              input.value || ""
            ).trim() !==
            codigoConsulta
          ) {
            return;
          }

          lbl.dataset.descripcion = "";

          lbl.className =
            "small fw-bold " +
            "fe-descripcion " +
            "fe-desc-error";

          lbl.innerText =
            err && err.message
              ? err.message
              : "Error consultando SKU";
        }
      )

      .buscarSkuFrentesEstiba(
        codigoConsulta
      );
  }

// =========================================================
  // LAYOUT
  // =========================================================

  async function cargarLayoutFrentesEstiba() {
    FE_LAYOUT_CARGANDO = true;

    const deposito =
      frentesObtenerDeposito_();

    const modo =
      feGetValue_("feModo");

    const nave =
      modo === "PENDIENTES"
        ? "TODAS"
        : feGetValue_(
            "feFiltroNave"
          );

    const pasillo =
      modo === "PENDIENTES"
        ? ""
        : String(
            feGetValue_(
              "feFiltroPasillo"
            ) || ""
          ).trim().toUpperCase();

    feSetEstado_(
      "warning",
      "Cargando layout de " +
      deposito +
      "..."
    );
    let layoutLocal = null;

    /*
     * Primero buscamos la copia local
     * específica del depósito solicitado.
     *
     * Esto evita reutilizar accidentalmente
     * dbLayout si el administrador acaba
     * de cambiar de depósito.
     */
    if (
      typeof leerLayoutLocalDeposito === "function"
    ) {
      try {
        layoutLocal =
          await leerLayoutLocalDeposito(
            deposito
          );
      } catch (e) {
        console.warn(
          "Frentes de Estiba: no se pudo leer Layout local.",
          e
        );
      }
    }

    /*
     * dbLayout queda solamente como respaldo
     * si todavía no existe una copia local.
     */
    if (
      !layoutLocal &&
      typeof dbLayout !== "undefined" &&
      dbLayout &&
      typeof dbLayout === "object" &&
      Object.keys(dbLayout).length
    ) {
      layoutLocal =
        dbLayout;
    }

    if (
      layoutLocal &&
      typeof layoutLocal === "object" &&
      Object.keys(layoutLocal).length
    ) {
      FE_LAYOUT_ITEMS =
        feFrentesDesdeLayoutLocal_(
          layoutLocal,
          deposito,
          nave,
          pasillo,
          modo === "PENDIENTES"
        );

      renderLayoutFrentesEstiba(
        FE_LAYOUT_ITEMS
      );

      FE_LAYOUT_CARGANDO = false;

      feSetEstado_(
        "success",
        modo === "PENDIENTES"
          ? "Marcados en Layout: " +
            FE_LAYOUT_ITEMS.length +
            "."
          : "Layout local cargado. Frentes encontrados: " +
            FE_LAYOUT_ITEMS.length +
            "."
      );

      return;
    }

    /*
     * 3) Fallback seguro.
     * Si este dispositivo todavía no tiene
     * Layout local, usamos el backend actual.
     */
    if (
      typeof google === "undefined" ||
      !google.script ||
      !google.script.run
    ) {
      FE_LAYOUT_CARGANDO = false;

      feSetEstado_(
        "danger",
        "No hay Layout local disponible."
      );

      return;
    }

    google.script.run
      .withSuccessHandler(
        function(res) {
          FE_LAYOUT_CARGANDO = false;

          if (
            !res ||
            res.status !== "OK"
          ) {
            feSetEstado_(
              "danger",
              res && res.message
                ? res.message
                : "No se pudo cargar layout."
            );

            return;
          }

          let items =
            res.items || [];

          if (modo === "PENDIENTES") {
            items =
              items.filter(
                function(item) {
                  return (
                    String(
                      item.rotulo || ""
                    )
                    .trim()
                    .toUpperCase() ===
                    "SI"
                  );
                }
              );
          }

          FE_LAYOUT_ITEMS =
            items;

          renderLayoutFrentesEstiba(
            FE_LAYOUT_ITEMS
          );

          feSetEstado_(
            "success",
            modo === "PENDIENTES"
              ? "Marcados en Layout: " +
                FE_LAYOUT_ITEMS.length +
                "."
              : "Layout cargado. Frentes encontrados: " +
                FE_LAYOUT_ITEMS.length +
                "."
          );
        }
      )
      .withFailureHandler(
        function(err) {
          FE_LAYOUT_CARGANDO = false;

          feSetEstado_(
            "danger",
            "Error cargando layout: " +
            (
              err.message ||
              err
            )
          );
        }
      )
      .obtenerLayoutFrentesEstiba({
        deposito: deposito,
        nave: nave,
        pasillo: pasillo
      });
  }

function feFrentesDesdeLayoutLocal_(
    layout,
    deposito,
    naveFiltro,
    pasilloFiltro,
    soloPendientes
  ) {
    const mapa = {};

    const naveBuscada =
      String(
        naveFiltro || "TODAS"
      )
      .trim()
      .toUpperCase();

    const pasilloBuscado =
      String(
        pasilloFiltro || ""
      )
      .trim()
      .toUpperCase();

    function fechaVisible_(valor) {
      let txt =
        String(
          valor || ""
        ).trim();

      const m =
        txt.match(
          /^(\d{4})-(\d{2})-(\d{2})$/
        );

      if (m) {
        return (
          m[3] +
          "/" +
          m[2] +
          "/" +
          m[1]
        );
      }

      return txt;
    }


    Object.keys(
      layout || {}
    ).forEach(
      function(nave) {
        if (
          nave === "_orden"
        ) {
          return;
        }

        if (
          naveBuscada !== "TODAS" &&
          String(nave).toUpperCase() !==
            naveBuscada
        ) {
          return;
        }

        const pasillos =
          layout[nave];

        if (
          !pasillos ||
          typeof pasillos !== "object"
        ) {
          return;
        }

        Object.keys(
          pasillos
        ).forEach(
          function(pasillo) {
            if (
              pasillo === "_orden"
            ) {
              return;
            }

            if (
              pasilloBuscado &&
              String(pasillo).toUpperCase() !==
                pasilloBuscado
            ) {
              return;
            }

            const posiciones =
              pasillos[pasillo];

            if (
              !posiciones ||
              typeof posiciones !== "object"
            ) {
              return;
            }

            Object.keys(
              posiciones
            ).forEach(
              function(posicion) {
                if (
                  posicion === "_orden"
                ) {
                  return;
                }

                const articulos =
                  Array.isArray(
                    posiciones[posicion]
                  )
                    ? posiciones[posicion]
                    : [];

                articulos.forEach(
                  function(art) {
                    art =
                      art || {};

                    const codigo =
                      String(
                        art.codigo || ""
                      ).trim();

                    if (
                      !codigo ||
                      codigo === "null"
                    ) {
                      return;
                    }

                    const rotulo =
                      String(
                        art.rotulo || ""
                      )
                      .trim()
                      .toUpperCase();

                    if (
                      soloPendientes &&
                      rotulo !== "SI"
                    ) {
                      return;
                    }

                    const vencimiento =
                      fechaVisible_(
                        art.vencimiento
                      );

                    if (!vencimiento) {
                      return;
                    }

                    const clave = [
                      String(
                        deposito || ""
                      ).toUpperCase(),

                      codigo,

                      vencimiento,

                      String(
                        nave || ""
                      ).toUpperCase(),

                      String(
                        pasillo || ""
                      ).toUpperCase(),

                      String(
                        posicion || ""
                      ).toUpperCase()
                    ].join("|");

                    if (!mapa[clave]) {
                      mapa[clave] = {
                        deposito:
                          deposito,

                        codigo:
                          codigo,

                        descripcion:
                          String(
                            art.descripcion || ""
                          ),

                        vencimiento:
                          vencimiento,

                        pallets: 0,

                        bultosSueltos: 0,

                        totalBultos: 0,

                        nave:
                          String(
                            nave || ""
                          ).toUpperCase(),

                        pasillo:
                          String(
                            pasillo || ""
                          ).toUpperCase(),

                        posicion:
                          String(
                            posicion || ""
                          ).toUpperCase(),

                        estiba:
                          String(
                            posicion || ""
                          ).toUpperCase(),

                        rotulo:
                          rotulo,

                        bloqueado:
                          String(
                            art.bloqueado || ""
                          )
                      };
                    }

                    mapa[clave].pallets +=
                      Number(
                        art.cantPallets ||
                        art.pallets ||
                        0
                      ) || 0;

                    mapa[clave].bultosSueltos +=
                      Number(
                        art.bultos ||
                        art.bultosSueltos ||
                        0
                      ) || 0;

                    mapa[clave].totalBultos +=
                      Number(
                        art.totalBultos ||
                        art.total_bultos ||
                        0
                      ) || 0;
                  }
                );
              }
            );
          }
        );
      }
    );

    return Object.keys(
      mapa
    )
    .map(
      function(clave) {
        return mapa[clave];
      }
    )
    .sort(
      function(a, b) {
        return (
          String(
            a.nave
          ).localeCompare(
            String(
              b.nave
            ),
            "es",
            {
              numeric: true
            }
          ) ||

          String(
            a.pasillo
          ).localeCompare(
            String(
              b.pasillo
            ),
            "es",
            {
              numeric: true
            }
          ) ||

          String(
            a.posicion
          ).localeCompare(
            String(
              b.posicion
            ),
            "es",
            {
              numeric: true
            }
          )
        );
      }
    );
  }

function obtenerSolicitudFrentesEstiba_() {
    const modoPantalla =
      feGetValue_("feModo");

    /*
     * PENDIENTES utiliza internamente
     * la misma lógica segura de LAYOUT.
     *
     * El backend vuelve a resolver cada
     * posición contra el Layout JSON real
     * antes de armar el cartel.
     */
    const modoBackend =
      modoPantalla === "PENDIENTES"
        ? "LAYOUT"
        : modoPantalla;

    const solicitud = {
      deposito:
        frentesObtenerDeposito_(),

      modo:
        modoBackend,

      formato:
        feGetValue_(
          "feFormato"
        ),

      /*
       * Comportamientos automáticos.
       */
      modoArchivo:
        "REEMPLAZAR_DIA",

      incluirQr:
        true,

      incluirWaiver:
        true,

      items: []
    };

    if (
      modoPantalla === "MANUAL"
    ) {
      solicitud.items =
        feObtenerItemsManual_();
    }

    if (
      modoPantalla === "LAYOUT" ||
      modoPantalla === "PENDIENTES"
    ) {
      solicitud.items =
        feObtenerItemsLayoutSeleccionados_();
    }

    return solicitud;
  }

function renderLayoutFrentesEstiba(items) {
    const cont =
      document.getElementById(
        "feLayoutListado"
      );

    const resumen =
      document.getElementById(
        "feLayoutResumen"
      );

    const acciones =
      document.getElementById(
        "feLayoutAcciones"
      );

    if (!cont) {
      return;
    }

    items =
      items || [];

    const modo =
      feGetValue_("feModo");

    const esPendientes =
      modo === "PENDIENTES";

    if (resumen) {
      resumen.classList.remove(
        "d-none"
      );

      resumen.innerText =
        esPendientes
          ? "Marcados en Layout encontrados: " +
            items.length
          : "Frentes encontrados: " +
            items.length;
    }

    if (acciones) {
      acciones.classList.toggle(
        "d-none",
        !items.length
      );
    }

    if (!items.length) {
      cont.innerHTML =
        '<div class="alert alert-success small mb-0">' +
          (
            esPendientes
              ? "✅ No hay posiciones marcadas en el Layout."
              : "No hay posiciones cargadas para mostrar."
          ) +
        "</div>";

      return;
    }

    let html = "";

    html +=
      '<div class="table-responsive">';

    html +=
      '<table class="' +
        "table table-sm " +
        "table-bordered " +
        "align-middle " +
        "fe-layout-table" +
      '">';

    html +=
      "<thead><tr>";

    html +=
      '<th style="width:40px;"></th>';

    html += "<th>Nave</th>";
    html += "<th>Pasillo</th>";
    html += "<th>Estiba</th>";
    html += "<th>Código</th>";
    html += "<th>Descripción</th>";
    html += "<th>Vto</th>";
    html += "<th>Plts</th>";
    html += "<th>Rótulo</th>";

    html +=
      "</tr></thead><tbody>";

    items.forEach(
      function(item, idx) {
        const faltaRotulo =
          String(
            item.rotulo || ""
          )
          .trim()
          .toUpperCase() === "SI";

        html += "<tr>";

        html +=
          '<td class="text-center">' +

            '<input ' +
              'type="checkbox" ' +
              'class="form-check-input fe-layout-check" ' +
              'value="' +
                idx +
              '" ' +
              (
                esPendientes
                  ? "checked "
                  : ""
              ) +
            ">" +

          "</td>";

        html +=
          "<td>" +
            feEsc_(
              item.nave || ""
            ) +
          "</td>";

        html +=
          "<td>" +
            feEsc_(
              item.pasillo || ""
            ) +
          "</td>";

        html +=
          "<td>" +
            feEsc_(
              item.estiba ||
              item.posicion ||
              ""
            ) +
          "</td>";

        html +=
          '<td class="fw-bold">' +
            feEsc_(
              item.codigo || ""
            ) +
          "</td>";

        html +=
          "<td>" +
            feEsc_(
              item.descripcion || ""
            ) +
          "</td>";

        html +=
          "<td>" +
            feEsc_(
              item.vencimiento || ""
            ) +
          "</td>";

        html +=
          '<td class="text-end">' +
            feEsc_(
              item.pallets || ""
            ) +
          "</td>";

        html +=
          "<td>" +
            (
              faltaRotulo
                ? '<span class="badge bg-warning text-dark">🏷️ FALTA RÓTULO</span>'
                : '<span class="text-muted">—</span>'
            ) +
          "</td>";

        html += "</tr>";
      }
    );

    html +=
      "</tbody></table></div>";

    cont.innerHTML =
      html;
  }

function feMarcarLayout_(marcar) {
    document
      .querySelectorAll(
        ".fe-layout-check"
      )
      .forEach(
        function(chk) {
          chk.checked =
            marcar === true;
        }
      );
  }

// =========================================================
  // PREVISUALIZACIÓN
  // =========================================================

  function previsualizarFrentesEstiba() {
    if (FE_LAYOUT_CARGANDO) {
      feSetEstado_(
        "warning",
        "El Layout todavía se está cargando. Esperá un instante."
      );

      return;
    }

    const solicitud =
      obtenerSolicitudFrentesEstiba_();

    const error =
      validarSolicitudFrentesEstiba_(
        solicitud
      );

    if (error) {
      feSetEstado_(
        "danger",
        error
      );

      return;
    }

    solicitud.soloPreview = true;

    feSetEstado_(
      "warning",
      "Preparando previsualización..."
    );

    if (
      typeof google === "undefined" ||
      !google.script ||
      !google.script.run
    ) {
      feSetEstado_(
        "danger",
        "Falta conexión con backend para preparar datos."
      );

      return;
    }

    google.script.run

      .withSuccessHandler(
        function(res) {
          if (
            !res ||
            res.status !== "OK"
          ) {
            feSetEstado_(
              "danger",

              res && res.message
                ? res.message
                : "No se pudo preparar previsualización."
            );

            return;
          }

          FE_PREVIEW_ITEMS =
            res.items || [];

          const totalReal =
            res.totalReal ||
            FE_PREVIEW_ITEMS.length;

          renderPreviewFrentesEstiba(
            FE_PREVIEW_ITEMS,
            solicitud,
            totalReal
          );

          let msg =
            "Previsualización generada. " +
            "Total real: " +
            totalReal +
            ".";

          if (res.previewLimitado) {
            msg +=
              " Se muestran solamente los primeros " +
              FE_PREVIEW_ITEMS.length +
              ".";
          }

          feSetEstado_(
            "success",
            msg
          );
        }
      )

      .withFailureHandler(
        function(err) {
          feSetEstado_(
            "danger",

            "Error preparando previsualización: " +
            (
              err.message ||
              err
            )
          );
        }
      )

      .prepararDatosFrentesEstiba(
        solicitud
      );
  }

// =========================================================
  // GENERAR PDF
  // =========================================================

  function generarPdfFrentesEstiba() {
    const solicitud =
      obtenerSolicitudFrentesEstiba_();

    const error =
      validarSolicitudFrentesEstiba_(
        solicitud
      );

    if (error) {
      feSetEstado_(
        "danger",
        error
      );

      return;
    }

    feSetEstado_(
      "warning",

      "Calculando tanda, actualizando hoja y generando PDF..."
    );

    if (
      typeof google === "undefined" ||
      !google.script ||
      !google.script.run
    ) {
      feSetEstado_(
        "danger",
        "Falta conexión con backend para generar PDF."
      );

      return;
    }

    google.script.run

      .withSuccessHandler(
        function(res) {
          if (
            !res ||
            res.status !== "OK"
          ) {
            feSetEstado_(
              "danger",

              res && res.message
                ? res.message
                : "No se pudo generar PDF."
            );

            return;
          }

          feSetEstado_(
            "success",
            feArmarLinksPdf_(res),
            true
          );
          feQuitarRotulosImpresos_(solicitud);
        }
      )

      .withFailureHandler(
        function(err) {
          feSetEstado_(
            "danger",

            "Error generando PDF: " +
            (
              err.message ||
              err
            )
          );
        }
      )

      .generarPdfFrentesEstibaInterno(
        solicitud
      );
  }

// =========================================================
  // ENVIAR MAIL
  // =========================================================

  function enviarMailFrentesEstiba() {
    const solicitud =
      obtenerSolicitudFrentesEstiba_();

    const error =
      validarSolicitudFrentesEstiba_(
        solicitud
      );

    if (error) {
      feSetEstado_(
        "danger",
        error
      );

      return;
    }

    feSetEstado_(
      "warning",

      "Calculando tanda, generando PDF y enviando mail..."
    );

    if (
      typeof google === "undefined" ||
      !google.script ||
      !google.script.run
    ) {
      feSetEstado_(
        "danger",
        "Falta conexión con backend para enviar mail."
      );

      return;
    }

    google.script.run

      .withSuccessHandler(
        function(res) {
          if (
            !res ||
            res.status !== "OK"
          ) {
            feSetEstado_(
              "danger",

              res && res.message
                ? res.message
                : "No se pudo enviar mail."
            );

            return;
          }

          let html =
            "<div><b>" +
              feEsc_(
                res.message ||
                "Mail enviado correctamente."
              ) +
            "</b></div>";

          html +=
            feArmarLinksPdf_(
              res,
              true
            );

          feSetEstado_(
            "success",
            html,
            true
          );
          feQuitarRotulosImpresos_(solicitud);
        }
      )

      .withFailureHandler(
        function(err) {
          feSetEstado_(
            "danger",

            "Error enviando mail: " +
            (
              err.message ||
              err
            )
          );
        }
      )

      .enviarMailFrentesEstiba(
        solicitud
      );
  }

function feArmarLinksPdf_(
    res,
    soloLista
  ) {
    const files =
      res.files || [];

    let html = "";

    if (!soloLista) {
      html +=
        "<div><b>" +
          feEsc_(
            res.message ||
            "PDF generado correctamente."
          ) +
        "</b></div>";
    }

    if (files.length) {
      html +=
        '<ul class="fe-pdf-links">';

      files.forEach(
        function(info) {
          html +=
            "<li>" +

              '<a ' +
                'href="' +
                  feEsc_(
                    info.url || ""
                  ) +
                '" ' +
                'target="_blank" ' +
                'class="fw-bold">' +

                feEsc_(
                  info.nombre ||
                  (
                    "Abrir PDF parte " +
                    info.parte
                  )
                ) +

              "</a>" +

              " — " +

              feEsc_(
                info.carteles || 0
              ) +

              " carteles" +

            "</li>";
        }
      );

      html += "</ul>";
    }

    else if (res.url) {
      html +=
        '<div class="mt-1">' +

          '<a ' +
            'href="' +
              feEsc_(res.url) +
            '" ' +
            'target="_blank" ' +
            'class="fw-bold">' +

            "Abrir PDF" +

          "</a>" +

        "</div>";
    }

    return html;
  }

// =========================================================
  // ARMAR SOLICITUD
  // =========================================================

  function feObtenerItemsManual_() {
    const rows =
      document.querySelectorAll(
        "#feManualBody tr"
      );

    const items = [];

    rows.forEach(
      function(tr) {
        const codigo =
          feValor_(
            tr,
            ".fe-codigo"
          );

        const vencimiento =
          feValor_(
            tr,
            ".fe-vto"
          );

        if (
          !codigo &&
          !vencimiento
        ) {
          return;
        }

        const descripcionEl =
          tr.querySelector(
            ".fe-descripcion"
          );

        items.push({
          codigo: codigo,

          descripcion:
            descripcionEl
              ? String(
                  descripcionEl
                    .dataset
                    .descripcion ||
                  ""
                ).trim()
              : "",

          vencimiento:
            vencimiento,

          cantidadCarteles:
            Number(
              feValor_(
                tr,
                ".fe-cantidad"
              ) || 1
            ),

          nave:
            feValor_(
              tr,
              ".fe-nave"
            ),

          pasillo:
            feValor_(
              tr,
              ".fe-pasillo"
            ),

          posicion:
            feValor_(
              tr,
              ".fe-posicion"
            )
        });
      }
    );

    return items;
  }

function feObtenerItemsLayoutSeleccionados_() {
    const items = [];

    document
      .querySelectorAll(
        ".fe-layout-check:checked"
      )
      .forEach(
        function(chk) {
          const item =
            FE_LAYOUT_ITEMS[
              Number(chk.value)
            ];

          if (!item) {
            return;
          }

          items.push({
            deposito:
              item.deposito || "",

            codigo:
              item.codigo || "",

            descripcion:
              item.descripcion || "",

            vencimiento:
              item.vencimiento || "",

            cantidadCarteles: 1,

            nave:
              item.nave || "",

            pasillo:
              item.pasillo || "",

            posicion:
              item.posicion || "",

            pallets:
              item.pallets || "",

            bultosSueltos:
              item.bultosSueltos || "",

            totalBultos:
              item.totalBultos || ""
          });
        }
      );

    return items;
  }

function validarSolicitudFrentesEstiba_(solicitud) {
    if (!solicitud.deposito) {
      return "Falta depósito activo.";
    }

    if (!solicitud.modo) {
      return "Falta modo de generación.";
    }

    if (!solicitud.formato) {
      return "Falta formato PDF.";
    }

    if (
      solicitud.modo ===
      "MANUAL"
    ) {
      if (!solicitud.items.length) {
        return (
          "Agregá al menos una línea manual."
        );
      }

      for (
        let i = 0;
        i < solicitud.items.length;
        i++
      ) {
        const it =
          solicitud.items[i];

        if (!it.codigo) {
          return (
            "Falta código SAP en la línea " +
            (i + 1) +
            "."
          );
        }

        if (!it.vencimiento) {
          return (
            "Falta vencimiento en la línea " +
            (i + 1) +
            "."
          );
        }

        if (
          !it.cantidadCarteles ||
          it.cantidadCarteles < 1
        ) {
          return (
            "Cantidad inválida en la línea " +
            (i + 1) +
            "."
          );
        }
      }
    }

    if (
      solicitud.modo ===
        "LAYOUT" &&
      !solicitud.items.length
    ) {
      return (
        "Seleccioná al menos una posición del layout."
      );
    }

    return "";
  }

// =========================================================
  // PREVIEW
  // =========================================================

  function renderPreviewFrentesEstiba(
    items,
    solicitud,
    totalReal
  ) {
    const cont =
      document.getElementById(
        "fePreview"
      );

    const resumen =
      document.getElementById(
        "fePreviewResumen"
      );

    if (!cont) {
      return;
    }

    items = items || [];

    if (resumen) {
      resumen.innerText =
        "Total real: " +
        totalReal +

        " | Mostrados: " +
        items.length +

        " | Depósito: " +
        solicitud.deposito +

        " | Formato: " +
        solicitud.formato;
    }

    if (!items.length) {
      cont.innerHTML =
        '<div class="alert alert-info small mb-0">' +
          "No hay carteles para mostrar." +
        "</div>";

      return;
    }

    let html = "";

    items
      .slice(0, 6)
      .forEach(
        function(item) {
          html +=
            feCrearPreviewCorazon_(
              item
            );
        }
      );

    if (totalReal > 6) {
      html +=
        '<div class="alert alert-light border small mb-0">' +

          "Se muestran los primeros 6. " +
          "Total real: " +
          totalReal +
          "." +

        "</div>";
    }

    cont.innerHTML = html;
  }

function feCrearPreviewCorazon_(item) {
    item = item || {};

    let html =
      '<div class="fe-preview-corazon">';

    html +=
      fePreviewRow_(
        "Depósito / Nave",

        (item.deposito || "") +
        " / NAVE " +
        (item.nave || "")
      );

    html +=
      fePreviewRow_(
        "Prioridad",

        '<span class="fe-preview-prioridad">' +
          feEsc_(
            item.prioridadTexto || ""
          ) +
        "</span>",

        true
      );

    html +=
      fePreviewRow_(
        "Código SAP",

        '<span class="fe-preview-code">' +
          feEsc_(
            item.codigo || ""
          ) +
        "</span>",

        true
      );

    html +=
      fePreviewRow_(
        "Producto",
        item.descripcion || ""
      );

    html +=
      fePreviewRow_(
        "Estiba",
        item.estiba || ""
      );

    html +=
      fePreviewRow_(
        "Vencimiento",
        item.vencimiento || ""
      );

    html +=
      fePreviewRow_(
        "Bloqueo IP",
        item.bloqueoIp || ""
      );

    html +=
      fePreviewRow_(
        "Bloqueo CD",
        item.bloqueoCd || ""
      );

    html +=
      fePreviewRow_(
        "Waiver exacto",
        item.waiver || ""
      );

    html +=
      fePreviewRow_(
        "Estado",
        item.alertaPrincipal || ""
      );

    html +=
      fePreviewRow_(
        item.fefoTexto1 ||
        "FEFO 1",

        item.fefoValor1 || ""
      );

    html +=
      fePreviewRow_(
        item.fefoTexto2 ||
        "FEFO 2",

        item.fefoValor2 || ""
      );

    html +=
      fePreviewRow_(
        item.fefoTexto3 ||
        "FEFO 3",

        item.fefoValor3 || ""
      );

    html += "</div>";

    return html;
  }

function fePreviewRow_(
    label,
    value,
    htmlValue
  ) {
    return (
      '<div class="fe-preview-row">' +

        '<div class="fe-preview-label">' +
          feEsc_(label) +
        "</div>" +

        '<div class="fe-preview-value">' +

          (
            htmlValue
              ? value
              : feEsc_(
                  value || ""
                )
          ) +

        "</div>" +

      "</div>"
    );
  }

// =========================================================
  // LIMPIAR
  // =========================================================

  function limpiarFrentesEstiba() {
    FE_LAYOUT_ITEMS = [];
    FE_PREVIEW_ITEMS = [];

    const body =
      document.getElementById(
        "feManualBody"
      );

    if (body) {
      body.innerHTML = "";
      agregarLineaManualFrente();
    }

    const layout =
      document.getElementById(
        "feLayoutListado"
      );

    if (layout) {
      layout.innerHTML = "";
    }

    const acciones =
      document.getElementById(
        "feLayoutAcciones"
      );

    if (acciones) {
      acciones.classList.add(
        "d-none"
      );
    }

    const resumenLayout =
      document.getElementById(
        "feLayoutResumen"
      );

    if (resumenLayout) {
      resumenLayout.classList.add(
        "d-none"
      );

      resumenLayout.innerText = "";
    }

    const preview =
      document.getElementById(
        "fePreview"
      );

    if (preview) {
      preview.innerHTML =
        '<div class="alert alert-light border small mb-0">' +
          "Cargá datos y tocá <b>Previsualizar</b>." +
        "</div>";
    }

    const resumen =
      document.getElementById(
        "fePreviewResumen"
      );

    if (resumen) {
      resumen.innerText =
        "Sin carteles generados.";
    }

    feSetEstado_(
      "success",
      "Módulo limpio."
    );
  }

// =========================================================
  // ESTADO
  // =========================================================

  function feSetEstado_(
    tipo,
    mensaje,
    html
  ) {
    const estado =
      document.getElementById(
        "feEstado"
      );

    if (!estado) {
      return;
    }

    if (!mensaje) {
      estado.classList.add(
        "d-none"
      );

      estado.innerHTML = "";

      return;
    }

    estado.className =
      "alert small mt-3 mb-0 alert-" +
      (tipo || "light");

    if (tipo === "light") {
      estado.className +=
        " border";
    }

    estado.classList.remove(
      "d-none"
    );

    if (html) {
      estado.innerHTML =
        mensaje;
    } else {
      estado.innerText =
        mensaje;
    }
  }

// =========================================================
  // HELPERS CLIENTE
  // =========================================================

  function feValor_(
    padre,
    selector
  ) {
    const el =
      padre.querySelector(
        selector
      );

    return el
      ? String(
          el.value || ""
        )
        .trim()
        .toUpperCase()
      : "";
  }

function feGetValue_(id) {
    const el =
      document.getElementById(id);

    return el
      ? String(
          el.value || ""
        ).trim()
      : "";
  }

function feSoloNumeros_(input) {
    input.value =
      String(
        input.value || ""
      ).replace(/\D/g, "");
  }

function feFormatearFecha_(input) {
    let v =
      String(
        input.value || ""
      )
      .replace(/\D/g, "")
      .slice(0, 8);

    if (v.length <= 2) {
      input.value = v;
      return;
    }

    if (v.length <= 4) {
      input.value =
        v.slice(0, 2) +
        "/" +
        v.slice(2);

      return;
    }

    input.value =
      v.slice(0, 2) +
      "/" +
      v.slice(2, 4) +
      "/" +
      v.slice(4);
  }

function feEsc_(v) {
    return String(
      v === null ||
      v === undefined
        ? ""
        : v
    )
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

