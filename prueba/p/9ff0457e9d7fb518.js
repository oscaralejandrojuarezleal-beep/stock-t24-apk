
// app-trabajo-sin-conexion-pendientes-operativos — funciones de app-trabajo-sin-conexion (origen: Offline). Sin cambios de lógica.
function pendOpContextoLocal_() {
  let dispositivoId =
    "";

  try {
    if (
      typeof t24ContextoSesionDispositivo_ ===
        "function"
    ) {
      const ctx =
        t24ContextoSesionDispositivo_() ||
        {};

      dispositivoId =
        String(
          ctx.deviceId ||
          ""
        ).trim();
    }
  } catch (e) {}


  return {
    usuario:
      typeof usuarioActivo !==
        "undefined" &&
      usuarioActivo
        ? String(
            usuarioActivo.nombre ||
            usuarioActivo.clave ||
            ""
          ).trim()
        : "",

    rol:
      typeof usuarioActivo !==
        "undefined" &&
      usuarioActivo
        ? String(
            usuarioActivo.rol ||
            ""
          ).trim()
        : "",

    deposito:
      typeof usuarioActivo !==
        "undefined" &&
      usuarioActivo
        ? String(
            usuarioActivo.deposito ||
            ""
          ).trim()
        : "",

    dispositivoId:
      dispositivoId,

    modulo:
      "OFFLINE"
  };
}

async function pendOpMigrarPendientesLocales_(
  opciones
) {
  opciones =
    opciones || {};

  if (
    T24_PENDOP_MIGRANDO_
  ) {
    return {
      status:
        "OCUPADO",

      centralizados:
        0,

      procesados:
        0
    };
  }


  if (
    !estaOperativoOnline()
  ) {
    return {
      status:
        "OFFLINE",

      centralizados:
        0,

      procesados:
        0
    };
  }


  if (
    typeof usuarioActivo ===
      "undefined" ||
    !usuarioActivo
  ) {
    return {
      status:
        "SIN_USUARIO",

      centralizados:
        0,

      procesados:
        0
    };
  }


  T24_PENDOP_MIGRANDO_ =
    true;


  let centralizados =
    0;

  let procesados =
    0;

  let ciclos =
    0;


  try {
    const contexto =
      pendOpContextoLocal_();

    try {
      await pendOpLayoutRecuperarErrores_(contexto);
    } catch (eRecuperar) {
      console.warn("Layout: no se pudieron recuperar pendientes con error:", eRecuperar);
    }

    const TAM_LOTE =
      30;

    const MAX_CICLOS =
      300;


    while (
      ciclos <
      MAX_CICLOS
    ) {
      ciclos++;


      const todos = (await leerPendientesLocales()).filter(function(p) {
        const tipo = String(p && p.tipo || "").trim().toUpperCase();
        const estado = String(p && p.estado || "").trim().toUpperCase();
        return estado !== "ERROR_SYNC" && estado !== "RESULTADO_INCIERTO";
      });


      if (
        !todos.length
      ) {
        break;
      }


      todos.sort(
        function(
          a,
          b
        ) {
          return String(
            a.fecha ||
            ""
          ).localeCompare(
            String(
              b.fecha ||
              ""
            )
          );
        }
      );


      const candidatos = todos.slice(0, TAM_LOTE);
      const esLayoutPendiente_ = function(p) {
        const tipo = String(p && p.tipo || "").trim().toUpperCase();
        return tipo === "GUARDAR_POSICION" || tipo === "MOVER_POSICION" || tipo === "ELIMINAR_POSICION";
      };
      const lote = [];
      const primerTipoEsLayout_ = esLayoutPendiente_(candidatos[0]);
      const primerDeposito_ = primerTipoEsLayout_ ? String(candidatos[0] && candidatos[0].datos && candidatos[0].datos.deposito || "CAMPANA").trim().toUpperCase() : "";
      for (let i = 0; i < candidatos.length; i++) {
        if (esLayoutPendiente_(candidatos[i]) !== primerTipoEsLayout_) break;
        if (primerTipoEsLayout_ && String(candidatos[i] && candidatos[i].datos && candidatos[i].datos.deposito || "CAMPANA").trim().toUpperCase() !== primerDeposito_) break;
        lote.push(candidatos[i]);
      }


      /*
       * =================================================
       * CAMINO RÁPIDO LAYOUT
       * =================================================
       *
       * GUARDAR / MOVER / ELIMINAR:
       * - hasta 30;
       * - orden cronológico;
       * - una llamada;
       * - una BASE DATOS;
       * - un JSON por depósito;
       * - una escritura por depósito.
       *
       * Otros módulos conservan el
       * Centro de Pendientes anterior.
       */
      const loteSoloLayout =
        lote.length > 0 &&
        lote.every(
          function(p) {

            const tipo =
              String(
                (
                  p &&
                  p.tipo
                ) ||
                ""
              )
                .trim()
                .toUpperCase();


            return (
              tipo ===
                "GUARDAR_POSICION" ||
              tipo ===
                "MOVER_POSICION" ||
              tipo ===
                "ELIMINAR_POSICION"
            );

          }
        );


      if (
        loteSoloLayout
      ) {

        let rapido;
        try {
          rapido = await googleScriptRunPromise_("layoutProcesarPendientesRapidoApp", lote, contexto);
        } catch(errorLote) {
          // La respuesta pudo perderse después de escribir el JSON. Es seguro reenviar: el servidor
          // reconoce cada ID ya aplicado (YA_APLICADO) y no lo vuelve a aplicar.
          await pendOpLayoutMarcarReintento_(lote, "Sin respuesta del servidor (se reintenta solo): " + String(errorLote && errorLote.message || errorLote));
          const eReintento = new Error("Layout: sin respuesta del servidor; se reintentará el lote.");
          eReintento.codigo = "T24_LAYOUT_REINTENTO";
          throw eReintento;
        }
        if (!rapido || rapido.status !== "OK") {
          const motivoLoteT24 = String(rapido && rapido.message || "");
          const culpableT24 = (motivoLoteT24.match(/^Lote cancelado(?:, sin guardar el JSON)?: ID (.+?)(?:: | ya existe)/) || [])[1] || "";
          const originalCulpableT24 = culpableT24 ? lote.find(function(p) { return String(p && p.id || "").trim() === culpableT24; }) : null;
          if (originalCulpableT24) {
            // El servidor canceló el lote SIN guardar nada: sólo el ID rechazado pasa al Centro de pendientes
            // y sale del dispositivo; el resto se reenvía en la próxima vuelta.
            const motivosT24 = {};
            motivosT24[culpableT24] = motivoLoteT24;
            const quitadosT24 = await pendOpLayoutCentralizarYQuitar_([originalCulpableT24], motivosT24, contexto);
            centralizados += quitadosT24;
            continue;
          }
          if (/lock|bloqueo|tiempo de espera|timeout/i.test(motivoLoteT24)) {
            // Servidor ocupado antes de empezar: no se guardó nada. Se reintenta sin marcar error.
            throw new Error("Servidor ocupado; se reintentará el lote de Layout: " + motivoLoteT24);
          }
          // Error general del servidor (nada confirmado). Reenviar es seguro: cada ID es idempotente.
          await pendOpLayoutMarcarReintento_(lote, "Lote sin confirmación (se reintenta solo): " + String(rapido && rapido.message || "Sin respuesta del servidor"));
          const eSinConfirmar = new Error(String(rapido && rapido.message || "Lote de Layout no confirmado; se reintentará."));
          eSinConfirmar.codigo = "T24_LAYOUT_REINTENTO";
          throw eSinConfirmar;
        }


        const resultadosRapidos =
          Array.isArray(
            rapido.resultados
          )
            ? rapido.resultados
            : [];


const idsTerminadosRapidos=[];const erroresRapidosCentralizar=[];let huboErrorRapido=false;


        for (
          let i = 0;
          i <
          resultadosRapidos.length;
          i++
        ) {

          const r =
            resultadosRapidos[
              i
            ] ||
            {};


          const id =
            String(
              r.id ||
              ""
            ).trim();


          if (!id || !lote.some(function(p){return String(p&&p.id||"").trim()===id;})) {
            huboErrorRapido=true;
            console.warn("Respuesta con ID vacío o fuera del lote:",r);
            continue;
          }


          const confirmadoJson_ = String(r.status || "").trim().toUpperCase() === "OK" &&
            r.confirmadoId === true && (r.yaAplicado === true || Number(r.revision || (rapido.revisiones || {})[r.deposito] || 0) > 0);

          if (confirmadoJson_) {
            idsTerminadosRapidos.push(id);
          } else {
            huboErrorRapido = true;
            const respondioOk_ = String(r.status || "").trim().toUpperCase() === "OK";
            const mensajeError = respondioOk_
              ? "El servidor respondió OK, pero no confirmó la revisión del JSON del depósito."
              : (r.message || "No se pudo aplicar la operación.");

            const original = lote.find(function(p) {
              return String(p && p.id || "").trim() === id;
            });

            if (original && respondioOk_) {
              // Sin confirmación de revisión: se reenvía (idempotente por ID).
              await pendOpLayoutMarcarReintento_([original], mensajeError);
            } else if (original) {
              erroresRapidosCentralizar.push(Object.assign({}, original, {
                estado: "ERROR_SYNC",
                ultimoError: mensajeError,
                fechaError: new Date().toISOString()
              }));
            }
          }
        }
        if (erroresRapidosCentralizar.length) {
          const motivosRapidos = {};
          erroresRapidosCentralizar.forEach(function(x) { motivosRapidos[x.id] = x.ultimoError; });
          centralizados += await pendOpLayoutCentralizarYQuitar_(erroresRapidosCentralizar, motivosRapidos, contexto);
        }

        if (
          idsTerminadosRapidos.length
        ) {
          await borrarPendientesLocalesPorIds(
            idsTerminadosRapidos
          );
        }


        procesados +=
          idsTerminadosRapidos.length;

        centralizados +=
          idsTerminadosRapidos.length;


        /*
         * Mantener la revisión de sesión
         * alineada con cada depósito.
         */
        const revisionesRapidas =
          rapido.revisiones ||
          {};


        Object.keys(
          revisionesRapidas
        ).forEach(
          function(dep) {

            const anteriorServidorT24 =
              rapido.revisionesAnteriores &&
              Object.prototype.hasOwnProperty.call(rapido.revisionesAnteriores, dep)
                ? Number(rapido.revisionesAnteriores[dep]) || 0
                : -1;

            const localT24 =
              typeof layoutLeerRevisionLocal_ === "function"
                ? Number(layoutLeerRevisionLocal_(dep)) || 0
                : -2;

            if (
              anteriorServidorT24 >= 0 &&
              anteriorServidorT24 === localT24 &&
              typeof layoutMarcarRevisionSesion_ ===
                "function"
            ) {

              layoutMarcarRevisionSesion_(
                dep,
                Number(
                  revisionesRapidas[
                    dep
                  ]
                ) || 0
              );

            }

          }
        );


        /*
         * Un error lógico queda visible
         * para revisar.
         *
         * No hacemos un loop infinito
         * pegándole a Google.
         */
        if (
          huboErrorRapido
        ) {
          break;
        }


        if (todos.length <= lote.length) {
          break;
        }


        await new Promise(
          function(resolve) {

            setTimeout(
              resolve,
              100
            );

          }
        );


        continue;
      }


      /*
       * Otros tipos de pendientes:
       * se mantiene el motor anterior.
       */
      const registro =
        await googleScriptRunPromise_(
          "pendOpRegistrarLoteApp",
          lote,
          contexto
        );

      if (
        !registro ||
        registro.status !==
          "OK"
      ) {
        throw new Error(
          registro &&
          registro.message
            ? registro.message
            : "No se pudo registrar el lote en el Centro de pendientes."
        );
      }


      const confirmados =
        Array.isArray(
          registro.confirmados
        )
          ? registro.confirmados
          : [];

      const procesables =
        Array.isArray(
          registro.procesables
        )
          ? registro.procesables
          : confirmados;


      if (
        !confirmados.length
      ) {
        throw new Error(
          "El servidor no confirmó ningún ID. Los pendientes continúan guardados en este dispositivo."
        );
      }
      /*
       * El ID ya quedó protegido en el servidor,
       * pero TODAVÍA NO borramos la copia local.
       *
       * Primero exigimos que el servidor termine
       * de diagnosticar/procesar el pendiente.
       */
      centralizados +=
        confirmados.length;


      const proceso =
        await googleScriptRunPromise_(
          "pendOpProcesarLoteApp",
          procesables,
          {
            automatico: true
          }
        );


      if (
        !proceso ||
        proceso.status !==
          "OK"
      ) {
        throw new Error(
          proceso &&
          proceso.message
            ? proceso.message
            : "El servidor centralizó el pendiente pero no confirmó su procesamiento."
        );
      }


      const resultadosProceso =
        Array.isArray(
          proceso.resultados
        )
          ? proceso.resultados
          : [];


      const idsRespondidos =
        {};

      const idsTerminados =
        [];

      let hayErrorTecnico =
        false;


      resultadosProceso.forEach(
        function(r) {
          if (
            !r ||
            !r.id
          ) {
            return;
          }


          const idRespuesta =
            String(
              r.id
            ).trim();

          idsRespondidos[
            idRespuesta
          ] = true;


          const status =
            String(
              r.status ||
              ""
            )
              .trim()
              .toUpperCase();


          const estado =
            String(
              r.estado ||
              ""
            )
              .trim()
              .toUpperCase();


          if (
            status ===
              "ERROR" ||
            estado ===
              "ERROR_TECNICO"
          ) {
            hayErrorTecnico =
              true;

            return;
          }

          /*
           * El servidor respondió y terminó
           * esta operación.
           *
           * Incluye:
           * - APLICADO
           * - YA_APLICADO
           * - ERROR_SEGURO
           * - cualquier otro diagnóstico
           *   terminado sin error técnico.
           */
          idsTerminados.push(
            idRespuesta
          );
        }
      );


      const faltantes =
        procesables.filter(
          function(id) {
            return !idsRespondidos[
              String(
                id ||
                ""
              ).trim()
            ];
          }
        );


      /*
       * Los IDs que el servidor terminó
       * se eliminan individualmente.
       *
       * Un ERROR_TECNICO de otra operación
       * ya no deja todo el lote pendiente.
       */
      if (
        idsTerminados.length
      ) {
        await borrarPendientesLocalesPorIds(
          idsTerminados
        );
      }


      /*
       * También pueden venir IDs confirmados
       * que ya estaban cerrados en el servidor
       * y por eso no entraron en procesables.
       */
      const idsCerradosPrevios =
        confirmados.filter(
          function(id) {
            return (
              procesables.indexOf(
                id
              ) ===
                -1
            );
          }
        );


      if (
        idsCerradosPrevios.length
      ) {
        await borrarPendientesLocalesPorIds(
          idsCerradosPrevios
        );
      }


      procesados +=
        resultadosProceso.length;


      if (
        hayErrorTecnico ||
        faltantes.length
      ) {
        throw new Error(
          "Algunas operaciones no terminaron de procesarse. Sólo esas copias locales se conservan para reintentar."
        );
      }


      if (todos.length <= lote.length) {
        break;
      }


      await new Promise(
        function(
          resolve
        ) {
          setTimeout(
            resolve,
            250
          );
        }
      );
    }


    if (
      typeof pendOpUiCargar ===
        "function"
    ) {
      try {
        await pendOpUiCargar(
          true
        );
      } catch (
        eUi
      ) {}
    }


    const pendientesFinales_ = await leerPendientesLocales();
    return {
      status:
        "OK",

      centralizados:
        centralizados,

      procesados:
        procesados,

      restantesLocales: pendientesFinales_.length,
      procesablesRestantes: pendientesFinales_.filter(function(p) {
        const estado = String(p && p.estado || "").trim().toUpperCase();
        return estado !== "ERROR_SYNC" && estado !== "RESULTADO_INCIERTO";
      }).length
    };


  } finally {
    T24_PENDOP_MIGRANDO_ =
      false;

    await actualizarContadorPendientes();

    actualizarEstadoOfflineVisual();
  }
}

