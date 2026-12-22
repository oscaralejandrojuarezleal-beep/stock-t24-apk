
// registro-actividad-copia-local — funciones de registro-actividad (origen: Auditoria_Usuarios). Sin cambios de lógica.
// =============================================================================
// INDEXEDDB
// =============================================================================

function auditoriaDbAbrir_() {

  return new Promise(
    function(
      resolve,
      reject
    ) {

      if (
        !window.indexedDB
      ) {

        reject(
          new Error(
            "Este navegador no permite IndexedDB."
          )
        );

        return;
      }

      const req =
        indexedDB.open(
          AUD_DB_NOMBRE_,
          AUD_DB_VERSION_
        );


      req.onupgradeneeded =
        function(event) {

          const db =
            event.target.result;

          let store;


          if (
            !db.objectStoreNames.contains(
              AUD_DB_STORE_REGISTROS_
            )
          ) {

            store =
              db.createObjectStore(
                AUD_DB_STORE_REGISTROS_,
                {
                  keyPath:
                    "id"
                }
              );

            store.createIndex(
              "fechaHora",
              "fechaHora",
              {
                unique:
                  false
              }
            );

            store.createIndex(
              "deposito",
              "deposito",
              {
                unique:
                  false
              }
            );

            store.createIndex(
              "usuario",
              "usuario",
              {
                unique:
                  false
              }
            );

            store.createIndex(
              "tipo",
              "tipo",
              {
                unique:
                  false
              }
            );

            store.createIndex(
              "codigo",
              "codigo",
              {
                unique:
                  false
              }
            );

            store.createIndex(
              "filaServidor",
              "filaServidor",
              {
                unique:
                  false
              }
            );
          }


          if (
            !db.objectStoreNames.contains(
              AUD_DB_STORE_META_
            )
          ) {

            db.createObjectStore(
              AUD_DB_STORE_META_,
              {
                keyPath:
                  "clave"
              }
            );
          }
        };


      req.onsuccess =
        function(event) {

          resolve(
            event.target.result
          );
        };


      req.onerror =
        function() {

          reject(
            req.error ||
            new Error(
              "No se pudo abrir IndexedDB."
            )
          );
        };

    }
  );
}

function auditoriaDbObtenerTodos_() {

  return new Promise(
    function(
      resolve,
      reject
    ) {

      if (!AUD_DB_) {

        resolve(
          []
        );

        return;
      }

      const tx =
        AUD_DB_.transaction(
          [
            AUD_DB_STORE_REGISTROS_
          ],
          "readonly"
        );

      const store =
        tx.objectStore(
          AUD_DB_STORE_REGISTROS_
        );

      const req =
        store.getAll();


      req.onsuccess =
        function() {

          resolve(
            req.result ||
            []
          );
        };


      req.onerror =
        function() {

          reject(
            req.error
          );
        };

    }
  );
}

function auditoriaDbGuardarLote_(
  registros
) {

  registros =
    Array.isArray(
      registros
    )
      ? registros
      : [];

  if (
    !registros.length
  ) {

    return Promise.resolve();
  }

  return new Promise(
    function(
      resolve,
      reject
    ) {

      const tx =
        AUD_DB_.transaction(
          [
            AUD_DB_STORE_REGISTROS_
          ],
          "readwrite"
        );

      const store =
        tx.objectStore(
          AUD_DB_STORE_REGISTROS_
        );


      registros.forEach(
        function(r) {

          if (
            r &&
            r.id
          ) {

            store.put(
              r
            );
          }
        }
      );


      tx.oncomplete =
        function() {

          resolve();
        };


      tx.onerror =
        function() {

          reject(
            tx.error
          );
        };


      tx.onabort =
        function() {

          reject(
            tx.error ||
            new Error(
              "La escritura local fue cancelada."
            )
          );
        };

    }
  );
}

function auditoriaDbLeerMeta_(
  clave
) {

  return new Promise(
    function(
      resolve,
      reject
    ) {

      if (!AUD_DB_) {

        resolve(
          null
        );

        return;
      }

      const tx =
        AUD_DB_.transaction(
          [
            AUD_DB_STORE_META_
          ],
          "readonly"
        );

      const store =
        tx.objectStore(
          AUD_DB_STORE_META_
        );

      const req =
        store.get(
          clave
        );


      req.onsuccess =
        function() {

          resolve(
            req.result
              ? req.result.valor
              : null
          );
        };


      req.onerror =
        function() {

          reject(
            req.error
          );
        };

    }
  );
}

function auditoriaDbGuardarMeta_(
  clave,
  valor
) {

  return new Promise(
    function(
      resolve,
      reject
    ) {

      const tx =
        AUD_DB_.transaction(
          [
            AUD_DB_STORE_META_
          ],
          "readwrite"
        );

      const store =
        tx.objectStore(
          AUD_DB_STORE_META_
        );

      store.put({
        clave:
          clave,

        valor:
          valor
      });


      tx.oncomplete =
        function() {

          resolve();
        };


      tx.onerror =
        function() {

          reject(
            tx.error
          );
        };

    }
  );
}

function auditoriaDbLimpiarTodo_() {

  return new Promise(
    function(
      resolve,
      reject
    ) {

      if (!AUD_DB_) {

        resolve();

        return;
      }

      const tx =
        AUD_DB_.transaction(
          [
            AUD_DB_STORE_REGISTROS_,
            AUD_DB_STORE_META_
          ],
          "readwrite"
        );


      tx
        .objectStore(
          AUD_DB_STORE_REGISTROS_
        )
        .clear();


      tx
        .objectStore(
          AUD_DB_STORE_META_
        )
        .clear();


      tx.oncomplete =
        function() {

          resolve();
        };


      tx.onerror =
        function() {

          reject(
            tx.error
          );
        };

    }
  );
}

// =============================================================================
// SINCRONIZACIÓN INCREMENTAL
// =============================================================================

async function auditoriaSincronizar(
  forzarCompleta
) {

  if (
    AUD_SINCRONIZANDO_
  ) {
    return;
  }

  AUD_SINCRONIZANDO_ =
    true;

  auditoriaBloquearBotonActualizar_(
    true
  );

  auditoriaMostrarProgreso_(
    true
  );

  try {

    if (!AUD_DB_) {

      AUD_DB_ =
        await auditoriaDbAbrir_();
    }


    if (
      forzarCompleta ===
      true
    ) {

      await auditoriaDbLimpiarTodo_();

      AUD_REGISTROS_ =
        [];

      AUD_FILTRADOS_ =
        [];

      auditoriaRenderTabla_();
    }


    let desdeFila =
      await auditoriaObtenerProximaFilaLocal_();


    let primeraRespuesta =
      true;

    let descargadosNuevos =
      0;


    while (true) {

      auditoriaSetEstado_(
        "info",
        "Consultando nuevos registros..."
      );


      const res =
        await auditoriaServidorCambios_(
          desdeFila,
          1500
        );


      if (
        !res ||
        res.status !==
        "OK"
      ) {

        throw new Error(
          res &&
          res.message
            ? res.message
            : "El servidor no devolvió una respuesta válida."
        );
      }


      const ultimaServidor =
        Number(
          res.ultimaFilaServidor ||
          0
        );


      /*
       * Si el histórico fue reconstruido o reducido en servidor,
       * la copia local ya no es confiable.
       */
      if (
        primeraRespuesta &&
        forzarCompleta !==
          true &&
        AUD_REGISTROS_.length &&
        ultimaServidor + 1 <
          desdeFila
      ) {

        await auditoriaDbLimpiarTodo_();

        AUD_REGISTROS_ =
          [];

        AUD_FILTRADOS_ =
          [];

        desdeFila =
          2;

        primeraRespuesta =
          false;

        continue;
      }


      primeraRespuesta =
        false;


      const nuevos =
        Array.isArray(
          res.registros
        )
          ? res.registros
          : [];


      if (
        nuevos.length
      ) {

        await auditoriaDbGuardarLote_(
          nuevos
        );

        auditoriaFusionarRegistros_(
          nuevos
        );

        descargadosNuevos +=
          nuevos.length;
      }


      const proximaFila =
        Number(
          res.proximaFila ||
          (
            ultimaServidor +
            1
          )
        );


      await auditoriaDbGuardarMeta_(
        "proximaFilaServidor",
        proximaFila
      );


      auditoriaActualizarProgreso_(
        proximaFila,
        ultimaServidor
      );


      if (
        res.hayMas !==
        true
      ) {

        break;
      }


      if (
        proximaFila <=
        desdeFila
      ) {

        throw new Error(
          "La sincronización no avanzó de fila."
        );
      }


      desdeFila =
        proximaFila;
    }


    auditoriaOrdenarRegistros_();

    auditoriaActualizarOpcionesFiltros_();

    auditoriaAplicarFiltros();

    auditoriaActualizarResumen_();


    if (
      descargadosNuevos >
      0
    ) {

      auditoriaSetEstado_(
        "success",
        "Actualización completa. Se descargaron " +
        descargadosNuevos.toLocaleString(
          "es-AR"
        ) +
        " registro(s) nuevo(s)."
      );

    } else {

      auditoriaSetEstado_(
        "success",
        "La copia local ya está actualizada. No hay registros nuevos."
      );
    }


  } catch (e) {

    console.error(
      "Error sincronizando auditoría:",
      e
    );

    auditoriaSetEstado_(
      "danger",
      "No se pudo actualizar la auditoría: " +
      auditoriaErrorTexto_(
        e
      )
    );

  } finally {

    AUD_SINCRONIZANDO_ =
      false;

    auditoriaBloquearBotonActualizar_(
      false
    );

    setTimeout(
      function() {

        auditoriaMostrarProgreso_(
          false
        );

      },
      450
    );
  }
}

function auditoriaServidorCambios_(
  desdeFila,
  limite
) {

  return new Promise(
    function(
      resolve,
      reject
    ) {

      google.script.run

        .withSuccessHandler(
          resolve
        )

        .withFailureHandler(
          function(error) {

            reject(
              error
            );
          }
        )

        .auditoriaObtenerCambiosApp({
          desdeFila:
            desdeFila,

          limite:
            limite
        });
    }
  );
}

async function auditoriaObtenerProximaFilaLocal_() {

  const meta =
    Number(
      await auditoriaDbLeerMeta_(
        "proximaFilaServidor"
      )
    );


  if (
    isFinite(
      meta
    ) &&
    meta >= 2
  ) {

    return meta;
  }


  let maxFila =
    1;


  AUD_REGISTROS_.forEach(
    function(r) {

      const fila =
        Number(
          r.filaServidor ||
          0
        );

      if (
        fila >
        maxFila
      ) {

        maxFila =
          fila;
      }
    }
  );


  return maxFila +
    1;
}

// =============================================================================
// FUSIÓN Y PREPARACIÓN EN MEMORIA
// =============================================================================

function auditoriaFusionarRegistros_(
  nuevos
) {

  const mapa =
    new Map();


  AUD_REGISTROS_.forEach(
    function(r) {

      if (
        r &&
        r.id
      ) {

        mapa.set(
          String(
            r.id
          ),
          r
        );
      }
    }
  );


  (
    nuevos ||
    []
  ).forEach(
    function(r) {

      if (
        !r ||
        !r.id
      ) {
        return;
      }

      mapa.set(
        String(
          r.id
        ),
        auditoriaPrepararRegistro_(
          r
        )
      );
    }
  );


  AUD_REGISTROS_ =
    Array.from(
      mapa.values()
    );
}

// =============================================================================
// RECONSTRUIR COPIA LOCAL
// =============================================================================

async function auditoriaReconstruirCopiaLocal() {

  if (
    AUD_SINCRONIZANDO_
  ) {

    return;
  }


  const confirmar =
    (await t24Confirmar(
      "Se eliminará únicamente la copia local de este dispositivo y se volverá a descargar la auditoría desde el servidor.\n\nLa hoja AUDITORIA_USUARIOS no se modifica.\n\n¿Continuar?"
    ));


  if (
    !confirmar
  ) {

    return;
  }


  await auditoriaSincronizar(
    true
  );
}

