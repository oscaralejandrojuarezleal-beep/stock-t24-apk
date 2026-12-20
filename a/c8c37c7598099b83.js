
let PENDOP_UI_ITEMS_ = [];

let PENDOP_UI_INICIALIZADO_ = false;

let PENDOP_UI_CARGANDO_ = false;

let PENDOP_UI_TIMER_ = null;

const PENDOP_UI_BATCH_ = 20;

function pendOpUiInicializar(forzar) {
  if (!PENDOP_UI_INICIALIZADO_) {
    PENDOP_UI_INICIALIZADO_ = true;

    [
      "pendOpFiltroDeposito",
      "pendOpFiltroEstado",
      "pendOpFiltroTipo"
    ].forEach(function(id) {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener("change", pendOpUiRender_);
      }
    });

    const txt = document.getElementById("pendOpFiltroTexto");
    if (txt) {
      txt.addEventListener("input", function() {
        clearTimeout(PENDOP_UI_TIMER_);
        PENDOP_UI_TIMER_ = setTimeout(pendOpUiRender_, 220);
      });
    }
  }

  return pendOpUiCargar(forzar === true);
}

async function pendOpUiCargar(forzar) {
  if (PENDOP_UI_CARGANDO_) return;

  PENDOP_UI_CARGANDO_ = true;
  pendOpUiEstado_("info", "Actualizando pendientes...");

  try {
    const res = await pendOpUiRun_("pendOpListarApp", {});

    if (!res || res.status !== "OK") {
      throw new Error(res && res.message ? res.message : "No se pudo cargar Pendientes.");
    }

    PENDOP_UI_ITEMS_ = Array.isArray(res.items) ? res.items : [];
    pendOpUiRender_();
    pendOpUiEstado_(
      "success",
      PENDOP_UI_ITEMS_.length
        ? "Pendientes actualizados."
        : "No hay pendientes activos."
    );

  } catch (e) {
    pendOpUiEstado_("danger", "Error cargando pendientes: " + pendOpUiError_(e));
  } finally {
    PENDOP_UI_CARGANDO_ = false;
  }
}

function pendOpUiCoincideEstado_(item, filtro) {
  const estado =
    String(
      item && item.estado
        ? item.estado
        : ""
    ).toUpperCase();

  filtro =
    String(
      filtro || "TODOS"
    ).toUpperCase();

  if (
    !filtro ||
    filtro === "TODOS"
  ) {
    return true;
  }

  if (
    filtro === "REGISTRADO"
  ) {
    return (
      estado === "REGISTRADO" ||
      estado === "ANALIZANDO"
    );
  }

  return estado === filtro;
}

function pendOpUiItemsFiltrados_() {
  const dep =
    pendOpUiValor_(
      "pendOpFiltroDeposito",
      "TODOS"
    );

  const estado =
    pendOpUiValor_(
      "pendOpFiltroEstado",
      "TODOS"
    );

  const tipo =
    pendOpUiValor_(
      "pendOpFiltroTipo",
      "TODOS"
    );

  const texto =
    pendOpUiValor_(
      "pendOpFiltroTexto",
      ""
    ).toUpperCase();

  return (
    PENDOP_UI_ITEMS_ || []
  ).filter(function(item) {
    if (
      dep !== "TODOS" &&
      String(
        item.deposito || ""
      ).toUpperCase() !== dep
    ) {
      return false;
    }

    if (
      !pendOpUiCoincideEstado_(
        item,
        estado
      )
    ) {
      return false;
    }

    if (
      tipo !== "TODOS" &&
      String(
        item.tipo || ""
      ).toUpperCase() !== tipo
    ) {
      return false;
    }

    if (texto) {
      let bolsa = "";

      try {
        bolsa =
          JSON.stringify(item)
            .toUpperCase();
      } catch (e) {
        bolsa =
          String(
            item.id || ""
          ).toUpperCase();
      }

      if (
        bolsa.indexOf(texto) < 0
      ) {
        return false;
      }
    }

    return true;
  });
}

function pendOpUiFiltrarEstado_(estado) {
  const select =
    document.getElementById(
      "pendOpFiltroEstado"
    );

  if (select) {
    select.value =
      String(
        estado || "TODOS"
      ).toUpperCase();
  }

  pendOpUiRender_();
}

function pendOpUiRender_() {
  const cont =
    document.getElementById(
      "pendOpLista"
    );

  if (!cont) return;

  const filtrados =
    pendOpUiItemsFiltrados_();

  pendOpUiResumen_();
  pendOpUiActualizarMasivo_(
    filtrados
  );

  if (!filtrados.length) {
    cont.innerHTML =
      '<div class="alert alert-light border text-center text-muted">' +
        "No hay pendientes que coincidan con los filtros." +
      "</div>";

    return;
  }

  cont.innerHTML =
    filtrados
      .map(
        pendOpUiTarjetaHtml_
      )
      .join("");
}

function pendOpUiActualizarMasivo_(filtrados) {
  filtrados =
    Array.isArray(filtrados)
      ? filtrados
      : [];

  const estado =
    pendOpUiValor_(
      "pendOpFiltroEstado",
      "TODOS"
    );

  pendOpUiTexto_(
    "pendOpMasivoTitulo",
    filtrados.length +
    (
      filtrados.length === 1
        ? " pendiente visible"
        : " pendientes visibles"
    )
  );

  const detalle =
    document.getElementById(
      "pendOpMasivoDetalle"
    );

  if (detalle) {
    detalle.textContent =
      estado === "TODOS"
        ? "Elegí un estado para ejecutar o reintentar. Borrar siempre afecta sólo lo visible."
        : "Estado seleccionado: " +
          pendOpUiEstadoVisual_(
            estado
          ).texto +
          ". Las acciones respetan todos los filtros.";
  }

  const btnReintentar =
    document.getElementById(
      "pendOpBtnReintentarTodos"
    );

  const btnEjecutar =
    document.getElementById(
      "pendOpBtnEjecutarTodos"
    );

  const btnBorrar =
    document.getElementById(
      "pendOpBtnBorrarTodos"
    );

  [
    btnReintentar,
    btnEjecutar,
    btnBorrar
  ].forEach(function(btn) {
    if (!btn) return;

    btn.disabled =
      !filtrados.length;
  });

  if (btnBorrar) {
    btnBorrar.classList.toggle(
      "d-none",
      !filtrados.length
    );
  }

  if (btnEjecutar) {
    btnEjecutar.classList.toggle(
      "d-none",
      !filtrados.length ||
      estado !== "LISTO"
    );
  }

  if (btnReintentar) {
    const puedeReintentar =
      estado !== "TODOS" &&
      estado !== "LISTO";

    btnReintentar.classList.toggle(
      "d-none",
      !filtrados.length ||
      !puedeReintentar
    );
  }
}

function pendOpUiTarjetaHtml_(item) {
  const d = item.diagnostico || {};
  const estado = String(item.estado || d.estado || "REGISTRADO").toUpperCase();
  const estilo = pendOpUiEstadoVisual_(estado);
  const acciones = Array.isArray(d.acciones) ? d.acciones : [];

  let botones = acciones.map(function(a) {
    const accion = String(a.id || "");
    const label = String(a.label || accion);
    let clase = "btn-outline-secondary";

    if (accion === "APLICAR_ORIGINAL" ||
        accion === "USAR_UBICACION_ACTUAL" ||
        accion === "DESPACHO_MANTENER_SALIDA" ||
        accion === "DESPACHO_MANTENER_SALDO") {
      clase = "btn-success";
    } else if (accion === "DESCARTAR") {
      clase = "btn-outline-danger";
    } else if (accion === "CAMBIAR_DESTINO") {
      clase = "btn-outline-primary";
    }

    return (
      '<button type="button" class="btn ' + clase + ' btn-sm" ' +
      'onclick="pendOpUiAccion_(' +
      "'" + pendOpUiJs_(item.id) + "','" + pendOpUiJs_(accion) + "'" +
      ')">' +
      pendOpUiHtml_(label) +
      "</button>"
    );
  }).join("");

  if (!acciones.some(function(a) { return String(a.id || "") === "DESCARTAR"; })) {
    botones +=
      '<button type="button" class="btn btn-outline-danger btn-sm" ' +
      'onclick="pendOpUiAccion_(' +
      "'" + pendOpUiJs_(item.id) + "','DESCARTAR'" +
      ')">Descartar pendiente</button>';
  }

  const edad = pendOpUiAntiguedad_(item.fechaCreacion || item.fechaCentralizacion);

  return (
    '<div class="pendop-card">' +
      '<div class="pendop-card-head d-flex justify-content-between align-items-start gap-2 flex-wrap">' +
        '<div>' +
          '<span class="badge ' + estilo.badge + ' me-2">' + pendOpUiHtml_(estilo.texto) + "</span>" +
          '<strong>' + pendOpUiHtml_(pendOpUiTipoHumano_(item.tipo)) + "</strong>" +
          '<div class="small text-muted mt-1">' +
            pendOpUiHtml_(item.usuario || "SIN USUARIO") + " · " +
            pendOpUiHtml_(item.deposito || "SIN DEPÓSITO") + " · " +
            pendOpUiFecha_(item.fechaCreacion || item.fechaCentralizacion) +
          "</div>" +
        "</div>" +
        '<div class="pendop-antiguedad ' + edad.clase + '">' + pendOpUiHtml_(edad.texto) + "</div>" +
      "</div>" +

      '<div class="pendop-card-body">' +
        '<h6 class="fw-bold mb-3">' + pendOpUiHtml_(d.titulo || "Pendiente sin diagnosticar") + "</h6>" +

        pendOpUiBloque_("Qué quería hacer", d.queQueria || "-") +
        pendOpUiBloque_("Qué pasó", d.quePaso || "Todavía no fue analizado.") +
        pendOpUiBloque_("Qué encontramos ahora", d.encontrado || "-") +
        pendOpUiBloque_("Qué se modificó", d.impacto || "No hay información todavía.") +
        pendOpUiBloque_("Cómo resolverlo", d.recomendacion || "Volver a analizar.") +

        '<div class="pendop-acciones">' + botones + "</div>" +

        '<details class="mt-3">' +
          '<summary class="small text-muted" style="cursor:pointer;">Ver información técnica</summary>' +
          '<div class="mt-2 small"><strong>ID:</strong> ' + pendOpUiHtml_(item.id || "") + "</div>" +
          '<div class="small"><strong>Tipo:</strong> ' + pendOpUiHtml_(item.tipo || "") + "</div>" +
          '<pre class="pendop-json mt-2">' +
            pendOpUiHtml_(JSON.stringify(item.datosOriginales || {}, null, 2)) +
          "</pre>" +
        "</details>" +
      "</div>" +
    "</div>"
  );
}

async function pendOpUiAccion_(id, accion) {
  const item = PENDOP_UI_ITEMS_.find(function(x) {
    return String(x.id || "") === String(id || "");
  });

  if (!item) {
    alert("No encontré el pendiente.");
    return;
  }

  try {
    if (accion === "DESCARTAR") {
      const motivo = (await t24Pedir(
        "Motivo para descartar este pendiente.\n\n" +
        "El pendiente NO se borrará del histórico."
      ));

      if (motivo === null) return;
      if (!String(motivo).trim()) {
        alert("Tenés que indicar un motivo.");
        return;
      }

      if (!(await t24Confirmar("¿Descartar este pendiente?\n\n" + motivo))) return;

      const resDesc = await pendOpUiRun_("pendOpDescartarApp", {
        id: id,
        usuario: pendOpUiUsuario_(),
        motivo: String(motivo).trim()
      });

      pendOpUiValidarRespuesta_(resDesc);
      await pendOpUiCargar(true);
      return;
    }

    if (accion === "CAMBIAR_DESTINO") {
      const nave = (await t24Pedir("Nueva NAVE:", ""));
      if (nave === null) return;

      const pasillo = (await t24Pedir("Nuevo PASILLO:", ""));
      if (pasillo === null) return;

      const posicion = (await t24Pedir("Nueva POSICIÓN:", ""));
      if (posicion === null) return;

      const resDestino = await pendOpUiRun_("pendOpAplicarSolucionApp", {
        id: id,
        accion: accion,
        usuario: pendOpUiUsuario_(),
        parametros: {
          nave: String(nave).trim(),
          pasillo: String(pasillo).trim(),
          posicion: String(posicion).trim()
        }
      });

      pendOpUiValidarRespuesta_(resDestino);
      await pendOpUiCargar(true);
      return;
    }
    if (
      accion ===
        "AJUSTAR_CANTIDAD_PARCIAL"
    ) {
      const diagnostico =
        item.diagnostico ||
        {};

      const contexto =
        diagnostico
          .contextoActual ||
        {};

      const actual =
        contexto.actual ||
        {};


      const disponible =
        Math.round(
          Number(
            actual.total
          ) || 0
        );


      const solicitada =
        Math.round(
          Number(
            contexto
              .cantidadSolicitada
          ) || 0
        );


      const nuevaCantidad =
        (await t24Pedir(
          "Cantidad de BULTOS a mover.\n\n" +
          (
            disponible > 0
              ? "Disponible ahora: " +
                disponible +
                " bultos.\n"
              : ""
          ) +
          (
            solicitada > 0
              ? "Pendiente original: " +
                solicitada +
                " bultos."
              : ""
          ),

          solicitada > 0
            ? String(
                solicitada
              )
            : ""
        ));


      if (
        nuevaCantidad ===
        null
      ) {
        return;
      }


      const numero =
        Math.round(
          Number(
            String(
              nuevaCantidad
            )
              .replace(
                ",",
                "."
              )
          ) || 0
        );


      if (
        numero <=
        0
      ) {
        alert(
          "La cantidad debe ser mayor a cero."
        );

        return;
      }


      if (
        disponible > 0 &&
        numero >= disponible
      ) {
        alert(
          "Para un movimiento parcial la cantidad debe ser menor a " +
          disponible +
          ".\n\nSi querés mover todo, usá el botón Mover todo lo disponible."
        );

        return;
      }


      if (
        !(await t24Confirmar(
          "¿Mover " +
          numero +
          " bultos?\n\n" +
          "El sistema volverá a validar el stock antes de ejecutar."
        ))
      ) {
        return;
      }


      const resCantidad =
        await pendOpUiRun_(
          "pendOpAplicarSolucionApp",
          {
            id:
              id,

            accion:
              accion,

            usuario:
              pendOpUiUsuario_(),

            parametros: {
              cantidadBultos:
                numero
            }
          }
        );


      pendOpUiValidarRespuesta_(
        resCantidad
      );

      await pendOpUiCargar(
        true
      );

      return;
    }


    if (accion === "CERRAR_SIN_APLICAR") {
      const motivoCerrar = (await t24Pedir(
        "Motivo del cierre sin aplicar:",
        "La ubicación actual es correcta y no corresponde ejecutar el pendiente."
      ));

      if (motivoCerrar === null) return;

      const resCerrar = await pendOpUiRun_("pendOpAplicarSolucionApp", {
        id: id,
        accion: accion,
        usuario: pendOpUiUsuario_(),
        parametros: {
          motivo: String(motivoCerrar).trim()
        }
      });

      pendOpUiValidarRespuesta_(resCerrar);
      await pendOpUiCargar(true);
      return;
    }

    if (
      accion === "APLICAR_ORIGINAL" ||
      accion === "USAR_UBICACION_ACTUAL" ||
      accion === "ELIMINAR_UBICACION_ACTUAL" ||
      accion === "DESPACHO_MANTENER_SALIDA" ||
      accion === "DESPACHO_MANTENER_SALDO" ||
      accion === "REINTENTAR_NUEVO_ID" ||
      accion === "MOVER_TODO_ACTUAL"
    ) {

      if (!(await t24Confirmar(
        "El sistema volverá a validar el estado actual ANTES de aplicar.\n\n" +
        "Si detecta un nuevo conflicto, no ejecutará la solución.\n\n" +
        "¿Continuar?"
      ))) return;
    }

    pendOpUiEstado_("warning", "Procesando acción...");

    const res = await pendOpUiRun_("pendOpAplicarSolucionApp", {
      id: id,
      accion: accion,
      usuario: pendOpUiUsuario_(),
      parametros: {}
    });

    pendOpUiValidarRespuesta_(res);
    await pendOpUiCargar(true);

  } catch (e) {
    alert("Error: " + pendOpUiError_(e));
    await pendOpUiCargar(true);
  }
}

async function pendOpUiMasivo_(accion) {
  accion =
    String(
      accion || ""
    ).toUpperCase();

  const visibles =
    pendOpUiItemsFiltrados_();

  if (!visibles.length) {
    alert(
      "No hay pendientes visibles para procesar."
    );

    return;
  }

  const estadoFiltro =
    pendOpUiValor_(
      "pendOpFiltroEstado",
      "TODOS"
    );

  let objetivo =
    visibles.slice();

  if (
    accion === "EJECUTAR"
  ) {
    objetivo =
      objetivo.filter(function(item) {
        return (
          String(
            item.estado || ""
          ).toUpperCase() ===
          "LISTO"
        );
      });

    if (!objetivo.length) {
      alert(
        "No hay pendientes LISTO dentro del filtro actual."
      );

      return;
    }
  }


  if (
    accion === "REINTENTAR"
  ) {
    if (
      estadoFiltro === "TODOS"
    ) {
      alert(
        "Elegí primero un estado concreto para reintentar."
      );

      return;
    }
  }


  const ids =
    objetivo.map(function(item) {
      return item.id;
    });


  let motivo = "";


  if (
    accion === "BORRAR"
  ) {
    motivo =
      (await t24Pedir(
        "Motivo para borrar " +
        ids.length +
        " pendiente(s) visible(s).\n\n" +
        "Se quitarán del Centro activo, pero quedarán en el histórico como DESCARTADOS."
      ));

    if (
      motivo === null
    ) {
      return;
    }

    motivo =
      String(
        motivo || ""
      ).trim();

    if (!motivo) {
      alert(
        "Tenés que indicar un motivo."
      );

      return;
    }
  }


  let pregunta = "";

  if (
    accion === "EJECUTAR"
  ) {
    pregunta =
      "¿Ejecutar " +
      ids.length +
      " pendiente(s) LISTO?\n\n" +
      "Se validarán nuevamente uno por uno antes de aplicar.\n" +
      "El orden será del más antiguo al más nuevo.";
  } else if (
    accion === "REINTENTAR"
  ) {
    pregunta =
      "¿Reintentar el diagnóstico de " +
      ids.length +
      " pendiente(s)?\n\n" +
      "REINTENTAR NO ejecuta la operación.\n" +
      "Sólo vuelve a revisar el estado actual.";
  } else if (
    accion === "BORRAR"
  ) {
    pregunta =
      "¿Borrar " +
      ids.length +
      " pendiente(s) del Centro activo?\n\n" +
      "No se ejecutará ninguna operación.\n" +
      "Motivo: " +
      motivo;
  } else {
    alert(
      "Acción masiva no reconocida."
    );

    return;
  }


  if (
    !(await t24Confirmar(
      pregunta
    ))
  ) {
    return;
  }


  const botones = [
    document.getElementById(
      "pendOpBtnReintentarTodos"
    ),
    document.getElementById(
      "pendOpBtnEjecutarTodos"
    ),
    document.getElementById(
      "pendOpBtnBorrarTodos"
    )
  ];


  botones.forEach(function(btn) {
    if (btn) {
      btn.disabled = true;
    }
  });


  try {
    let completados = 0;

    for (
      let i = 0;
      i < ids.length;
      i += PENDOP_UI_BATCH_
    ) {
      const lote =
        ids.slice(
          i,
          i + PENDOP_UI_BATCH_
        );

      pendOpUiEstado_(
        "warning",
        (
          accion === "EJECUTAR"
            ? "Ejecutando"
            : accion === "REINTENTAR"
              ? "Reintentando"
              : "Borrando"
        ) +
        " " +
        Math.min(
          i + lote.length,
          ids.length
        ) +
        " de " +
        ids.length +
        "..."
      );


      let res;

      if (
        accion === "EJECUTAR"
      ) {
        res =
          await pendOpUiRun_(
            "pendOpEjecutarLoteManualApp",
            {
              ids: lote,
              usuario:
                pendOpUiUsuario_()
            }
          );

      } else if (
        accion === "REINTENTAR"
      ) {
        res =
          await pendOpUiRun_(
            "pendOpReintentarLoteApp",
            {
              ids: lote,
              usuario:
                pendOpUiUsuario_()
            }
          );

      } else {
        res =
          await pendOpUiRun_(
            "pendOpDescartarLoteApp",
            {
              ids: lote,
              usuario:
                pendOpUiUsuario_(),
              motivo: motivo
            }
          );
      }


      if (
        !res ||
        res.status !== "OK"
      ) {
        throw new Error(
          res && res.message
            ? res.message
            : "El lote no devolvió OK."
        );
      }


      completados +=
        Array.isArray(
          res.resultados
        )
          ? res.resultados.length
          : lote.length;
    }


    pendOpUiEstado_(
      "success",
      "Acción completada sobre " +
      completados +
      " pendiente(s)."
    );


    await pendOpUiCargar(
      true
    );

  } catch (e) {
    alert(
      "Error en acción masiva: " +
      pendOpUiError_(e)
    );

    await pendOpUiCargar(
      true
    );

  } finally {
    botones.forEach(function(btn) {
      if (btn) {
        btn.disabled = false;
      }
    });
  }
}

function pendOpUiValidarRespuesta_(res) {
  if (!res || res.status !== "OK") {
    throw new Error(res && res.message ? res.message : "La operación no devolvió OK.");
  }

  if (res.message) {
    alert(res.message);
  }
}

function pendOpUiResumen_() {
  const items =
    PENDOP_UI_ITEMS_ || [];

  function cantidadEstado_(estado) {
    return items.filter(function(x) {
      return pendOpUiCoincideEstado_(
        x,
        estado
      );
    }).length;
  }

  pendOpUiTexto_(
    "pendOpTotal",
    items.length
  );

  pendOpUiTexto_(
    "pendOpRegistrados",
    cantidadEstado_(
      "REGISTRADO"
    )
  );

  pendOpUiTexto_(
    "pendOpListos",
    cantidadEstado_(
      "LISTO"
    )
  );

  pendOpUiTexto_(
    "pendOpDecision",
    cantidadEstado_(
      "REQUIERE_DECISION"
    )
  );

  pendOpUiTexto_(
    "pendOpVerificar",
    cantidadEstado_(
      "VERIFICAR"
    )
  );

  pendOpUiTexto_(
    "pendOpErrorSeguro",
    cantidadEstado_(
      "ERROR_SEGURO"
    )
  );

  pendOpUiTexto_(
    "pendOpErrorTecnico",
    cantidadEstado_(
      "ERROR_TECNICO"
    )
  );

  pendOpUiTexto_(
    "pendOpCriticos",
    cantidadEstado_(
      "CRITICO"
    )
  );


  const estadoActivo =
    pendOpUiValor_(
      "pendOpFiltroEstado",
      "TODOS"
    );


  document
    .querySelectorAll(
      "#pendOpModulo [data-pendop-estado]"
    )
    .forEach(function(btn) {
      btn.classList.toggle(
        "active",
        String(
          btn.getAttribute(
            "data-pendop-estado"
          ) || ""
        ).toUpperCase() ===
          estadoActivo
      );
    });
}

function pendOpUiEstadoVisual_(estado) {
  const mapa = {
    REGISTRADO: { texto: "ANALIZANDO", badge: "bg-secondary" },
    ANALIZANDO: { texto: "ANALIZANDO", badge: "bg-secondary" },
    LISTO: { texto: "LISTO", badge: "bg-warning text-dark" },
    REQUIERE_DECISION: { texto: "REQUIERE DECISIÓN", badge: "bg-warning text-dark" },
    VERIFICAR: { texto: "VERIFICAR RESULTADO", badge: "bg-warning text-dark" },
    ERROR_SEGURO: { texto: "NO SE EJECUTÓ", badge: "bg-danger" },
    ERROR_TECNICO: { texto: "ERROR TÉCNICO", badge: "bg-primary" },
    CRITICO: { texto: "REVISIÓN OBLIGATORIA", badge: "bg-danger" }
  };

  return mapa[estado] || { texto: estado || "PENDIENTE", badge: "bg-secondary" };
}

function pendOpUiTipoHumano_(tipo) {
  const mapa = {
    GUARDAR_POSICION: "Guardar / modificar posición",
    MOVER_POSICION: "Mover estiba / posición",
    ELIMINAR_POSICION: "Liberar posición",
    DESPACHO_LAYOUT: "Despacho desde Layout",
    MOVIMIENTO_CAMION: "Movimiento de camión",
    REGISTRAR_MOVIMIENTO: "Movimiento de camión"
  };

  return mapa[String(tipo || "").toUpperCase()] || String(tipo || "Pendiente");
}

function pendOpUiBloque_(titulo, texto) {
  return (
    '<div class="pendop-bloque">' +
      "<strong>" + pendOpUiHtml_(titulo) + "</strong>" +
      "<div>" + pendOpUiHtml_(texto || "-") + "</div>" +
    "</div>"
  );
}

function pendOpUiAntiguedad_(fecha) {
  const d = new Date(fecha || "");
  if (isNaN(d.getTime())) return { texto: "", clase: "text-muted" };

  const horas = Math.max(0, (Date.now() - d.getTime()) / 3600000);

  if (horas >= 168) {
    return {
      texto: "🚨 " + Math.floor(horas / 24) + " días sin resolver",
      clase: "text-danger"
    };
  }

  if (horas >= 24) {
    return {
      texto: "⚠️ " + Math.floor(horas / 24) + " días sin resolver",
      clase: "text-warning"
    };
  }

  return {
    texto: Math.floor(horas) + " h",
    clase: "text-muted"
  };
}

function pendOpUiUsuario_() {
  try {
    if (typeof usuarioActivo !== "undefined" && usuarioActivo) {
      return String(usuarioActivo.nombre || usuarioActivo.clave || "ADMIN").trim();
    }
  } catch (e) {}

  return "ADMIN";
}

function pendOpUiRun_(
  nombre,
  arg1,
  arg2
) {
  return new Promise(
    function(
      resolve,
      reject
    ) {
      try {
        if (
          typeof google ===
            "undefined" ||
          !google.script ||
          !google.script.run
        ) {
          reject(
            new Error(
              "google.script.run no está disponible."
            )
          );

          return;
        }


        const runner =
          google.script.run
            .withSuccessHandler(
              resolve
            )
            .withFailureHandler(
              reject
            );


        switch (
          String(
            nombre ||
            ""
          )
        ) {

          case "pendOpListarApp":

            runner
              .pendOpListarApp(
                arg1 || {}
              );

            return;


          case "pendOpDescartarApp":

            runner
              .pendOpDescartarApp(
                arg1 || {}
              );

            return;


          case "pendOpAplicarSolucionApp":

            runner
              .pendOpAplicarSolucionApp(
                arg1 || {}
              );

            return;


          case "pendOpObtenerDetalleApp":

            runner
              .pendOpObtenerDetalleApp(
                arg1
              );

            return;


          case "pendOpDiagnosticarApp":

            runner
              .pendOpDiagnosticarApp(
                arg1
              );

            return;


          case "pendOpProcesarLoteApp":

            runner
              .pendOpProcesarLoteApp(
                arg1 || [],
                arg2 || {}
              );

            return;


          case "pendOpReintentarLoteApp":

            runner
              .pendOpReintentarLoteApp(
                arg1 || {}
              );

            return;


          case "pendOpEjecutarLoteManualApp":

            runner
              .pendOpEjecutarLoteManualApp(
                arg1 || {}
              );

            return;


          case "pendOpDescartarLoteApp":

            runner
              .pendOpDescartarLoteApp(
                arg1 || {}
              );

            return;


          default:

            reject(
              new Error(
                "Función del Centro de pendientes no habilitada: " +
                nombre
              )
            );

            return;
        }

      } catch (
        e
      ) {
        reject(
          e
        );
      }
    }
  );
}

function pendOpUiEstado_(tipo, mensaje) {
  const el = document.getElementById("pendOpEstado");
  if (!el) return;

  el.className = "alert alert-" + tipo + " border small py-2";
  el.innerText = mensaje || "";
}

function pendOpUiValor_(id, defecto) {
  const el = document.getElementById(id);
  return el ? String(el.value || defecto || "") : String(defecto || "");
}

function pendOpUiTexto_(id, valor) {
  const el = document.getElementById(id);
  if (el) el.innerText = valor;
}

function pendOpUiFecha_(valor) {
  if (!valor) return "-";

  const d = new Date(valor);
  if (isNaN(d.getTime())) return String(valor);

  return d.toLocaleString("es-AR");
}

function pendOpUiHtml_(valor) {
  return String(valor === null || valor === undefined ? "" : valor)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function pendOpUiJs_(valor) {
  return String(valor === null || valor === undefined ? "" : valor)
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'");
}

function pendOpUiError_(e) {
  return e && e.message ? e.message : String(e || "Error desconocido");
}

