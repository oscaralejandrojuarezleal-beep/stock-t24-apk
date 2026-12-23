
// ==================================================
// DEPÓSITO SEGURO PARA FRESCURA/LAYOUT
// ==================================================
function depositoFrescuraActivo() {
  let dep = "";

  // 1) Intentar leer depósito global de la app
  if (typeof obtenerDepositoActivo === "function") {
    dep = String(obtenerDepositoActivo() || "").trim();
  }

  // 2) Si vino TODOS, buscar selector admin si existe
  if (!dep || dep.toUpperCase() === "TODOS") {
    const selAdmin = document.getElementById("cmbDepositoAdmin");

    if (selAdmin && selAdmin.value && String(selAdmin.value).toUpperCase() !== "TODOS") {
      dep = selAdmin.value;
    }
  }

  // 3) Si sigue TODOS, usar último depósito admin guardado
  if (!dep || dep.toUpperCase() === "TODOS") {
    const depGuardado = localStorage.getItem("T24_ADMIN_DEPOSITO");

    if (depGuardado && String(depGuardado).toUpperCase() !== "TODOS") {
      dep = depGuardado;
    }
  }

  // 4) Si sigue sin depósito válido, tomar usuario activo
  if (!dep || dep.toUpperCase() === "TODOS") {
    if (window.usuarioActivo && usuarioActivo.deposito) {
      dep = usuarioActivo.deposito;
    }
  }

  dep = String(dep || "")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  // Frescura/Layout nunca debe usar TODOS
  if (dep === "ESCOBAR 2" || dep === "ESCOBAR2" || dep === "ESCOBAR") {
    localStorage.setItem("T24_ADMIN_DEPOSITO", "ESCOBAR 2");
    return "ESCOBAR 2";
  }

  if (dep === "CAMPANA") {
    localStorage.setItem("T24_ADMIN_DEPOSITO", "CAMPANA");
    return "CAMPANA";
  }

  // Fallback seguro
  localStorage.setItem("T24_ADMIN_DEPOSITO", "CAMPANA");
  return "CAMPANA";
}

// ==================================================
// VALIDACIÓN DE LAYOUT
// ==================================================
function layoutTieneDatosValidos_(layout) {
  if (!layout || typeof layout !== "object") return false;

  const naves = Object.keys(layout).filter(function(k) {
    return k && k !== "_orden";
  });

  if (!naves.length) return false;

  for (let i = 0; i < naves.length; i++) {
    const nave = naves[i];
    const objNave = layout[nave];

    if (!objNave || typeof objNave !== "object") continue;

    const pasillos = Object.keys(objNave).filter(function(k) {
      return k && k !== "_orden";
    });

    if (pasillos.length > 0) {
      return true;
    }
  }

  return false;
}

function claveLayoutDeposito_(deposito) {
  return "layout_" + String(deposito || "CAMPANA")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_");
}

function abrirBaseLocal() {
  if (dbLocal) return Promise.resolve(dbLocal);
  if (promesaBaseLocal) return promesaBaseLocal;
  if (!window.indexedDB) return Promise.reject(new Error("IndexedDB no está disponible."));

  promesaBaseLocal = new Promise(function(resolve, reject) {
    let finalizada = false, temporizador = null, request;

    function terminar(error, base) {
      if (finalizada) {
        if (base && base !== dbLocal) try { base.close(); } catch (_) {}
        return;
      }
      finalizada = true;
      if (temporizador) clearTimeout(temporizador);

      if (error) {
        promesaBaseLocal = null;
        window.promesaBaseLocal = null;
        reject(error);
      } else {
        dbLocal = base;
        window.dbLocal = base;
        base.onversionchange = function() {
          try { base.close(); } catch (_) {}
          if (dbLocal === base) {
            dbLocal = null;
            window.dbLocal = null;
          }
          promesaBaseLocal = null;
          window.promesaBaseLocal = null;
        };
        resolve(base);
      }
    }

    try {
      request = indexedDB.open("T24_LOCAL", 3);
    } catch (e) {
      terminar(e);
      return;
    }

    temporizador = setTimeout(function() {
      terminar(new Error("La base local no respondió en 15 segundos. Revisá las otras pestañas abiertas; no se confirmó el guardado."));
    }, 15000);

    request.onupgradeneeded = function(event) {
      const base = event.target.result;
      ["maestro", "layout", "pendientes", "precargas"].forEach(function(nombre) {
        if (!base.objectStoreNames.contains(nombre)) {
          base.createObjectStore(nombre, {
            keyPath: nombre === "maestro" ? "codigo" : "id"
          });
        }
      });
    };

    request.onsuccess = function(event) {
      terminar(null, event.target.result);
    };

    request.onerror = function(event) {
      terminar(event.target.error || new Error("No se pudo abrir la base local."));
    };

    request.onblocked = function() {
      terminar(new Error("IndexedDB está bloqueada por otra pestaña. Cerrá otras ventanas de la app y volvé a intentar."));
    };
  });

  window.promesaBaseLocal = promesaBaseLocal;
  return promesaBaseLocal;
}

// ==================================================
// PRECARGAS PERSISTENTES
// ==================================================

function t24PrecargaClaveLocal_(
  modulo,
  clave
) {
  return (
    String(
      modulo || ""
    )
      .trim()
      .toUpperCase() +
    "||" +
    String(
      clave || ""
    ).trim()
  );
}

async function t24PrecargaGuardarLocal_(
  modulo,
  clave,
  datos
) {
  if (
    datos === null ||
    datos === undefined
  ) {
    return false;
  }

  if (!dbLocal) {
    await abrirBaseLocal();
  }

  if (
    !dbLocal ||
    !dbLocal.objectStoreNames.contains(
      "precargas"
    )
  ) {
    return false;
  }

  return new Promise(
    function(resolve, reject) {
      try {
        const tx =
          dbLocal.transaction(
            "precargas",
            "readwrite"
          );

        const store =
          tx.objectStore(
            "precargas"
          );

        store.put({
          id:
            t24PrecargaClaveLocal_(
              modulo,
              clave
            ),

          modulo:
            String(
              modulo || ""
            )
              .trim()
              .toUpperCase(),

          clave:
            String(
              clave || ""
            ).trim(),

          datos:
            datos,

          fecha:
            new Date()
              .toISOString()
        });

        tx.oncomplete =
          function() {
            resolve(true);
          };

        tx.onerror =
          function(e) {
            reject(e);
          };

      } catch (e) {
        reject(e);
      }
    }
  );
}

async function t24PrecargaLeerLocal_(
  modulo,
  clave
) {
  if (!dbLocal) {
    await abrirBaseLocal();
  }

  if (
    !dbLocal ||
    !dbLocal.objectStoreNames.contains(
      "precargas"
    )
  ) {
    return null;
  }

  return new Promise(
    function(resolve, reject) {
      try {
        const tx =
          dbLocal.transaction(
            "precargas",
            "readonly"
          );

        const store =
          tx.objectStore(
            "precargas"
          );

        const req =
          store.get(
            t24PrecargaClaveLocal_(
              modulo,
              clave
            )
          );

        req.onsuccess =
          function() {
            resolve(
              req.result
                ? req.result.datos
                : null
            );
          };

        req.onerror =
          function(e) {
            reject(e);
          };

      } catch (e) {
        reject(e);
      }
    }
  );
}

// ==================================================
// GUARDAR / LEER LAYOUT LOCAL LEGACY
// Mantiene compatibilidad con llamadas viejas.
// ==================================================
async function guardarLayoutLocal(layout) {
  if (!layoutTieneDatosValidos_(layout)) {
    console.warn("No se guarda layout local legacy porque vino vacío o inválido:", layout);
    return false;
  }

  if (!dbLocal) {
    await abrirBaseLocal();
  }

  return new Promise(function(resolve, reject) {
    try {
      const tx = dbLocal.transaction("layout", "readwrite");
      const store = tx.objectStore("layout");

      store.put({
        id: "layout",
        datos: layout,
        fecha: new Date().toISOString()
      });

      tx.oncomplete = function() {
        resolve(true);
      };

      tx.onerror = function(e) {
        reject(e);
      };
    } catch (e) {
      reject(e);
    }
  });
}

// ==================================================
// GUARDAR / LEER LAYOUT LOCAL POR DEPÓSITO
// Esta es la que usa Frescura/Layout.
// ==================================================
function t24DepLayoutNorm_(valor) {
  const d = String(valor || "").trim().toUpperCase().replace(/\s+/g, " ");
  if (d === "ESCOBAR" || d === "ESCOBAR2" || d === "ESCOBAR 2" || d === "F708") return "ESCOBAR 2";
  if (d === "CAMPANA" || d === "F522") return "CAMPANA";
  return d;
}

// Cuenta posiciones físicas (nave/pasillo/posición) de un Layout local.
function t24ContarPosicionesLayout_(layout) {
  let total = 0;
  if (!layout || typeof layout !== "object") return 0;
  Object.keys(layout).forEach(function(nave) {
    const objNave = layout[nave];
    if (nave === "_orden" || !objNave || typeof objNave !== "object") return;
    Object.keys(objNave).forEach(function(pasillo) {
      const objPasillo = objNave[pasillo];
      if (pasillo === "_orden" || !objPasillo || typeof objPasillo !== "object") return;
      Object.keys(objPasillo).forEach(function(posicion) {
        if (posicion !== "_orden" && Array.isArray(objPasillo[posicion])) total++;
      });
    });
  });
  return total;
}

async function guardarLayoutLocalDeposito(layout, deposito, opciones) {
  deposito = deposito || depositoFrescuraActivo();
  opciones = opciones || {};

  // NUNCA guardar layout vacío, para no pisar cache bueno.
  if (!layoutTieneDatosValidos_(layout)) {
    console.warn("No se guarda layout local porque vino vacío o inválido:", deposito, layout);
    return false;
  }

  if (!dbLocal) {
    await abrirBaseLocal();
  }

  const nNuevo = t24ContarPosicionesLayout_(layout);
  const depClave = t24DepLayoutNorm_(deposito);

  return new Promise(function(resolve, reject) {
    let terminado = false, bloqueado = false, timer = null, tx = null;

    function finalizar(error, valor) {
      if (terminado) return;
      terminado = true;
      if (timer) clearTimeout(timer);
      if (error) reject(error);
      else resolve(valor);
    }

    try {
      tx = dbLocal.transaction("layout", "readwrite");
      const store = tx.objectStore("layout");
      const id = claveLayoutDeposito_(deposito);
      const previoReq = store.get(id);

      previoReq.onsuccess = function() {
        try {
          const previo = previoReq.result ? previoReq.result.datos : null;
          const nPrevio = t24ContarPosicionesLayout_(previo);

          // Protección: un Layout parcial (por ejemplo armado sobre memoria vacía)
          // nunca reemplaza a la copia local completa.
          if (opciones.reemplazoTotal !== true && nPrevio >= 20 && nNuevo < nPrevio * 0.5) {
            bloqueado = true;
            console.error("T24 Layout: se bloqueó pisar la copia local de " + deposito + " (" + nPrevio + " posiciones) con un Layout incompleto (" + nNuevo + " posiciones).");
            try { tx.abort(); } catch (_) {}
            return;
          }

          store.put({
            id: id,
            deposito: deposito,
            datos: layout,
            fecha: new Date().toISOString()
          });
        } catch (e) {
          try { tx.abort(); } catch (_) {}
          finalizar(e);
        }
      };

      tx.oncomplete = function() {
        window.T24_LAYOUT_POS_LOCAL_[depClave] = nNuevo;
        finalizar(null, true);
        // Avisar a las otras pestañas de este dispositivo para que relean el layout local (sin servidor).
        if (opciones.sinAviso !== true && typeof t24GlobalPublicar_ === "function") {
          try { t24GlobalPublicar_({ tipo: "LAYOUT_LOCAL", deposito: depClave }); } catch (_) {}
        }
      };

      tx.onerror = function(e) {
        if (bloqueado) return;
        finalizar(tx.error || (e && e.target && e.target.error) || new Error("Falló la escritura del Layout local."));
      };

      tx.onabort = function() {
        if (bloqueado) {
          finalizar(null, false);
          return;
        }
        finalizar(tx.error || new Error("Se canceló la escritura del Layout local (falta de espacio u otra pestaña abierta)."));
      };

      timer = setTimeout(function() {
        try { tx.abort(); } catch (_) {}
        finalizar(new Error("El Layout local no respondió en 15 segundos. Cerrá las otras pestañas de la app."));
      }, 15000);
    } catch (e) {
      finalizar(e);
    }
  });
}

async function leerLayoutLocalDeposito(deposito) {
  deposito = deposito || depositoFrescuraActivo();

  if (!dbLocal) {
    await abrirBaseLocal();
  }

  return new Promise(function(resolve, reject) {
    let terminado = false, timer = null;

    function finalizar(error, valor) {
      if (terminado) return;
      terminado = true;
      if (timer) clearTimeout(timer);
      if (error) reject(error);
      else resolve(valor);
    }

    try {
      const tx = dbLocal.transaction("layout", "readonly");
      const store = tx.objectStore("layout");
      const req = store.get(claveLayoutDeposito_(deposito));

      req.onsuccess = function() {
        const datos = req.result ? req.result.datos : null;

        if (!layoutTieneDatosValidos_(datos)) {
          finalizar(null, null);
          return;
        }

        window.T24_LAYOUT_POS_LOCAL_[t24DepLayoutNorm_(deposito)] = t24ContarPosicionesLayout_(datos);
        finalizar(null, datos);
      };

      req.onerror = function(e) {
        finalizar(req.error || e);
      };

      tx.onabort = function() {
        finalizar(tx.error || new Error("Se canceló la lectura del Layout local."));
      };

      timer = setTimeout(function() {
        finalizar(new Error("El Layout local no respondió en 15 segundos. Cerrá las otras pestañas de la app."));
      }, 15000);
    } catch (e) {
      finalizar(e);
    }
  });
}

// Devuelve el Layout COMPLETO del depósito. Si el de memoria quedó vacío o parcial
// (por ejemplo después de cambiar de depósito), lo repone desde la copia local.
async function t24LayoutMemoriaDeposito_(deposito) {
  const dep = t24DepLayoutNorm_(deposito);
  if (!dep || dep === "TODOS") return null;

  const activo = t24DepLayoutNorm_(typeof obtenerDepositoActivo === "function" ? obtenerDepositoActivo() : dep);
  const memoria = activo === dep && typeof dbLayout !== "undefined" && dbLayout && typeof dbLayout === "object" ? dbLayout : null;
  const nMemoria = t24ContarPosicionesLayout_(memoria);
  const nReferencia = Number(window.T24_LAYOUT_POS_LOCAL_[dep]) || 0;

  if (memoria && nMemoria > 0 && nReferencia > 0 && nMemoria >= nReferencia * 0.5) {
    return memoria;
  }

  let local = null;
  try {
    local = typeof leerLayoutLocalDeposito === "function" ? await leerLayoutLocalDeposito(dep) : null;
  } catch (e) {
    console.warn("T24 Layout: no se pudo leer la copia local completa de " + dep + ":", e);
  }

  const nLocal = t24ContarPosicionesLayout_(local);
  if (local && nLocal > nMemoria && (nMemoria === 0 || nMemoria < nLocal * 0.5)) {
    if (activo === dep) {
      dbLayout = local;
    }
    return local;
  }

  return memoria || local;
}

// ==================================================
// ESTADO ONLINE / OFFLINE
// ==================================================
function estaOnlineReal() {
  return navigator.onLine === true;
}

function modoOfflineForzado() {
  return localStorage.getItem("T24_MODO_OFFLINE") === "SI";
}

function estaOperativoOnline() {
  return estaOnlineReal() && !modoOfflineForzado();
}

function activarModoOffline() {
  localStorage.setItem("T24_MODO_OFFLINE", "SI");
  actualizarEstadoOfflineVisual();
}

function activarModoOnline() {
  localStorage.setItem(
    "T24_MODO_OFFLINE",
    "NO"
  );

  actualizarEstadoOfflineVisual();

  programarSincronizacionAutomaticaOffline_(
    250
  );

  if (
    typeof bwcEnviarColaCompartida_ ===
      "function"
  ) {
    setTimeout(
      bwcEnviarColaCompartida_,
      150
    );
  }

  if (
    typeof bwcVerificarCambiosCompartidosActivos_ ===
      "function"
  ) {
    setTimeout(
      bwcVerificarCambiosCompartidosActivos_,
      500
    );
  }
}

function alternarModoOffline() {
  if (modoOfflineForzado()) {
    activarModoOnline();
    alert("🟢 Modo online activado.");
  } else {
    activarModoOffline();
    alert("🔴 Modo offline activado. Los cambios se guardarán pendientes.");
  }
}

function actualizarEstadoOfflineVisual() {

  const el =
    document.getElementById(
      "estadoConexion"
    );


  const btnOffline =
    document.getElementById(
      "btnModoOfflineManual"
    );


  const deposito =
    String(
      usuarioActivo &&
      usuarioActivo.deposito
        ? usuarioActivo.deposito
        : ""
    )
      .trim()
      .toUpperCase();

  const esAdmin =
    !!(
      usuarioActivo &&
      String(
        usuarioActivo.rol || ""
      )
        .trim()
        .toUpperCase() === "ADMIN"
    );

  const ocultarOfflineManual =
    !esAdmin;

  if (btnOffline) {
    btnOffline.classList.toggle(
      "d-none",
      ocultarOfflineManual
    );
  }

  /*
   * Ningún usuario que no sea ADMIN
   * puede conservar offline manual activo.
   */
  if (
    ocultarOfflineManual &&
    modoOfflineForzado()
  ) {
    localStorage.setItem(
      "T24_MODO_OFFLINE",
      "NO"
    );
  }

  if (!el) {
    return;
  }


  if (modoOfflineForzado()) {

    el.className =
      "badge bg-danger";

    el.innerText =
      "🔴 Offline manual";

    return;

  }


  if (navigator.onLine) {

    el.className =
      "badge bg-success";

    el.innerText =
      "🟢 Online";

  } else {

    el.className =
      "badge bg-danger";

    el.innerText =
      "🔴 Sin conexión";

  }

}

// ==================================================
// PENDIENTES OFFLINE
// ==================================================
function crearIdPendiente() {
  return "PEND_" + new Date().getTime() + "_" + Math.random().toString(36).substring(2, 8);
}

function clavePendienteGuardarPosicion_(
  datos
) {
  datos =
    datos || {};

  const idLinea =
    String(
      datos.idLineaLayout || ""
    ).trim();

  if (idLinea) {
    return (
      "ID_LINEA|" +
      idLinea
    );
  }

  const idLocal =
    String(
      datos.idLocalLayout || ""
    ).trim();

  if (idLocal) {
    return (
      "ID_LOCAL|" +
      idLocal
    );
  }

  const fila =
    String(
      datos.filaFrescura || ""
    ).trim();

  if (fila) {
    return [
      "FILA",
      String(
        datos.deposito || ""
      )
        .trim()
        .toUpperCase(),
      String(
        datos.nave || ""
      ).trim(),
      String(
        datos.pasillo || ""
      ).trim(),
      String(
        datos.posicion || ""
      ).trim(),
      fila
    ].join("|");
  }

  return "";
}

async function leerPendientesLocales() {
  if (!dbLocal) {
    await abrirBaseLocal();
  }

  return new Promise(function(resolve, reject) {
    try {
      const tx = dbLocal.transaction("pendientes", "readonly");
      const store = tx.objectStore("pendientes");
      const req = store.getAll();

      req.onsuccess = function() {
        resolve(req.result || []);
      };

      req.onerror = function(e) {
        reject(e);
      };
    } catch (e) {
      reject(e);
    }
  });
}

// ==================================================
// RESCATE / APOYO SYNC POR BLOQUES
// ==================================================
async function actualizarPendienteLocal(id, cambios) {
  id = String(id || "").trim();
  cambios = cambios || {};

  if (!id) return false;

  if (!dbLocal) {
    await abrirBaseLocal();
  }

  return new Promise(function(resolve, reject) {
    try {
      const tx = dbLocal.transaction("pendientes", "readwrite");
      const store = tx.objectStore("pendientes");
      const req = store.get(id);

      req.onsuccess = function() {
        const actual = req.result;

        if (!actual) {
          resolve(false);
          return;
        }

        Object.keys(cambios).forEach(function(k) {
          actual[k] = cambios[k];
        });

        store.put(actual);
      };

      tx.oncomplete = function() {
        resolve(true);
      };

      tx.onerror = function(e) {
        reject(e);
      };
    } catch (e) {
      reject(e);
    }
  });
}

async function borrarPendientesLocalesPorIds(ids) {
  ids =
    Array.isArray(ids)
      ? ids
      : [];

  ids =
    ids
      .map(
        function(id) {
          return String(
            id || ""
          ).trim();
        }
      )
      .filter(Boolean);

  if (!ids.length) {
    return 0;
  }

  if (!dbLocal) {
    await abrirBaseLocal();
  }

  return new Promise(function(resolve, reject) {
    try {
      const tx =
        dbLocal.transaction(
          "pendientes",
          "readwrite"
        );

      const store =
        tx.objectStore(
          "pendientes"
        );

      let borrados =
        0;

      ids.forEach(
        function(id) {
          store.delete(id);
          borrados++;
        }
      );

      tx.oncomplete = function() {
        resolve(borrados);

        if (typeof actualizarContadorPendientes === "function") {
          Promise.resolve().then(function() {
            return actualizarContadorPendientes();
          }).catch(function(e) {
            console.warn("Contador de pendientes:", e);
          });
        }

        if (typeof offlineModalPendientesAbierto_ === "function" &&
            offlineModalPendientesAbierto_() &&
            typeof cargarPendientesOffline === "function") {
          Promise.resolve().then(function() {
            return cargarPendientesOffline();
          }).catch(function(e) {
            console.warn("Listado de pendientes:", e);
          });
        }
      };

      tx.onerror =
        function(e) {
          reject(e);
        };

    } catch (e) {
      reject(e);
    }
  });
}

async function leerStoreCompletoOffline_(nombreStore) {
  if (!dbLocal) {
    await abrirBaseLocal();
  }

  return new Promise(function(resolve, reject) {
    try {
      const tx = dbLocal.transaction(nombreStore, "readonly");
      const store = tx.objectStore(nombreStore);
      const req = store.getAll();

      req.onsuccess = function() {
        resolve(req.result || []);
      };

      req.onerror = function(e) {
        reject(e);
      };
    } catch (e) {
      reject(e);
    }
  });
}

function descargarArchivoTextoOffline_(nombre, contenido) {
  const blob = new Blob([contenido], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function() {
    URL.revokeObjectURL(url);
  }, 1000);
}

function googleScriptRunPromise_(
  nombreFuncion,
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
              "google.script.run no está disponible. Abrí la app publicada."
            )
          );

          return;
        }


        let respondio = false;
        const relojRespuesta = setTimeout(function() {
          if (respondio) return;
          respondio = true;
          const error = new Error("No llegó confirmación del servidor en 90 segundos. El JSON podría haberse guardado; no reenviar sin verificar el ID.");
          error.codigo = "T24_RESULTADO_INCIERTO";
          if (/^(layoutProcesarPendientesRapidoApp|pendOpRegistrarLoteApp|pendOpProcesarLoteApp)$/.test(String(nombreFuncion||""))) {
            const ids = (Array.isArray(arg1)?arg1:[]).map(function(v){return String(typeof v==="string"?v:v&&v.id||"").trim();}).filter(Boolean);
            ids.forEach(function(id){Promise.resolve(actualizarPendienteLocal(id,{estado:"ERROR_SYNC",ultimoError:"Resultado de servidor incierto. Verificar el ID antes de reintentar.",fechaError:new Date().toISOString()})).catch(function(e){console.warn("No se pudo marcar pendiente incierto",id,e);});});
          }
          reject(error);
        }, 90000);
        const resolverSeguro = function(valor) { if (respondio) return; respondio = true; clearTimeout(relojRespuesta); resolve(valor); };
        const rechazarSeguro = function(error) { if (respondio) return; respondio = true; clearTimeout(relojRespuesta); reject(error); };
        const runner = google.script.run.withSuccessHandler(resolverSeguro).withFailureHandler(rechazarSeguro);


        switch (
          String(
            nombreFuncion ||
            ""
          )
        ) {

          case "guardarRescateOfflineEnDrive":

            runner
              .guardarRescateOfflineEnDrive(
                arg1
              );

            return;

          case "layoutProcesarPendientesRapidoApp":

            runner
              .layoutProcesarPendientesRapidoApp(
                arg1 || [],
                arg2 || {}
              );

            return;
          case "pendOpRegistrarLoteApp":

            runner
              .pendOpRegistrarLoteApp(
                arg1 || [],
                arg2 || {}
              );

            return;


          case "pendOpProcesarLoteApp":

            runner
              .pendOpProcesarLoteApp(
                arg1 || [],
                arg2 || {}
              );

            return;


          default:

            reject(
              new Error(
                "Función de servidor no habilitada: " +
                nombreFuncion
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

async function reintentarErroresPendientesOffline() {
  try {
    const pendientes = await leerPendientesLocales();
    const errores=pendientes.filter(function(p){return p&&p.estado==="ERROR_SYNC";});
    if(!errores.length){alert("No hay errores para reintentar.");return;}
    if(!(await t24Confirmar("ATENCIÓN: "+errores.length+" pendientes con error. Antes de reintentarlos comprobá su ID en el JSON o el Centro de Pendientes para evitar repetir un movimiento ya aplicado. ¿Confirmás que fueron revisados?")))return;
    let total = 0;

    for (let i = 0; i < pendientes.length; i++) {
      const p = pendientes[i] || {};

      if (p.estado === "ERROR_SYNC") {
        await actualizarPendienteLocal(p.id, {
          estado: "PENDIENTE",
          ultimoError: "",
          fechaReintento: new Date().toISOString()
        });
        total++;
      }
    }

    if (typeof cargarPendientesOffline === "function") {
      await cargarPendientesOffline();
    }

    alert("✅ Errores puestos para reintento: " + total);
  } catch (e) {
    console.error("Error reintentando pendientes:", e);
    alert("❌ No pude preparar reintento: " + (e.message || e));
  }
}

// ==================================================
// CONTADOR PENDIENTES
// ==================================================
async function actualizarContadorPendientes() {
  try {
    const pendientes = await leerPendientesLocales();

    const contador = document.getElementById("contadorPendientes");
    const contadorOffline = document.getElementById("contadorPendientesOffline");
    const dashPendientes = document.getElementById("dashPendientes");

    if (contador) contador.innerText = pendientes.length;
    if (contadorOffline) contadorOffline.innerText = pendientes.length;
    if (dashPendientes) dashPendientes.innerText = pendientes.length;

    return pendientes.length;
  } catch (e) {
    console.error("Error actualizando contador de pendientes", e);
    return 0;
  }
}

var T24_SYNC_AUTO_EN_CURSO_ =
  false;

var T24_SYNC_AUTO_TIMER_ =
  null;

function offlineModalPendientesAbierto_() {
  const modal =
    document.getElementById(
      "modalPendientesOffline"
    );

  return !!(
    modal &&
    modal.classList.contains(
      "show"
    )
  );
}

function programarSincronizacionAutomaticaOffline_(
  demoraMs
) {
  if (
    !estaOperativoOnline()
  ) {
    return;
  }

  clearTimeout(
    T24_SYNC_AUTO_TIMER_
  );

  T24_SYNC_AUTO_TIMER_ =
    setTimeout(
      function() {
        sincronizarPendientesAutomatico_();
      },
      Math.max(
        100,
        Number(
          demoraMs
        ) || 500
      )
    );
}

let T24_PENDOP_MIGRANDO_ =
  false;

async function sincronizarPendientesAutomatico_(){

  if (
    T24_SYNC_AUTO_EN_CURSO_ ||
    T24_PENDOP_MIGRANDO_
  ) {
    return;
  }


  if (
    !estaOperativoOnline()
  ) {
    return;
  }


  if (
    typeof usuarioActivo ===
      "undefined" ||
    !usuarioActivo
  ) {
    return;
  }


  T24_SYNC_AUTO_EN_CURSO_ =
    true;


  try {
    const res =
      await pendOpMigrarPendientesLocales_({
        silencioso:
          true
      });


    if (
      res &&
      res.status ===
        "OK" &&
      Number(
        res.procesablesRestantes ||
        0
      ) > 0 &&
      estaOperativoOnline()
    ) {
      programarSincronizacionAutomaticaOffline_(
        1200
      );
    }


  } catch (e) {
    console.warn(
      "Centralización automática pendiente; se reintentará:",
      e
    );


    if (estaOperativoOnline() && !(e && e.codigo === "T24_RESULTADO_INCIERTO")) {
      programarSincronizacionAutomaticaOffline_(6000);
    }


  } finally {
    T24_SYNC_AUTO_EN_CURSO_ =
      false;

    actualizarEstadoOfflineVisual();
  }
}

// ==================================================
// SINCRONIZAR PENDIENTES
// ==================================================

async function sincronizarPendientes() {
  if (
    !estaOperativoOnline()
  ) {
    alert(
      "🔴 No se puede enviar pendientes.\n\n" +
      "Estás offline o en modo offline manual."
    );

    return;
  }


  const pendientes =
    await leerPendientesLocales();


  if (
    !pendientes.length
  ) {
    alert(
      "✅ No hay pendientes locales en este dispositivo.\n\n" +
      "Los pendientes centralizados se consultan desde:\n" +
      "Registro de actividad → Pendientes."
    );

    return;
  }


  const confirmar =
    (await t24Confirmar(
      "Hay " +
      pendientes.length +
      " pendientes en este dispositivo.\n\n" +

      "Se copiarán primero al Centro de pendientes.\n" +

"La copia local sólo se eliminará cuando el servidor termine de procesar el ID sin error técnico.\n\n" +
      "IMPORTANTE:\n" +
      "Los casos seguros se resolverán automáticamente.\n" +
      "Los casos ya resueltos se cerrarán y desaparecerán del menú.\n" +
      "Sólo quedarán visibles los que realmente necesiten revisión humana.\n\n" +

      "¿Continuar?"
    ));


  if (
    !confirmar
  ) {
    return;
  }


  const btnSync =
    document.getElementById(
      "btnSyncPendientes"
    );


  const textoOriginal =
    btnSync
      ? btnSync.innerHTML
      : "";


  try {
    if (
      btnSync
    ) {
      btnSync.disabled =
        true;

      btnSync.innerHTML =
        "Centralizando...";
    }


    const res =
      await pendOpMigrarPendientesLocales_({
        silencioso:
          false
      });


    if (
      !res ||
      res.status !==
        "OK"
    ) {
      throw new Error(
        res &&
        res.message
          ? res.message
          : "No se pudo centralizar."
      );
    }


    alert(
      "✅ Envío al Centro de pendientes finalizado.\n\n" +

      "Centralizados: " +
      Number(
        res.centralizados ||
        0
      ) +
      "\n" +

      "Diagnosticados: " +
      Number(
        res.procesados ||
        0
      ) +
      "\n" +

      "Restantes en este dispositivo: " +
      Number(
        res.restantesLocales ||
        0
      ) +
      "\n\n" +

      "Ahora revisalos desde:\n" +
      "Registro de actividad → Pendientes."
    );


  } catch (e) {
    console.error(
      "Error centralizando pendientes:",
      e
    );


    alert(
      "❌ No se pudo completar el envío.\n\n" +

"Los pendientes que el servidor no pudo terminar de procesar continúan guardados en este dispositivo para reintentar.\n\n" +
      "Detalle: " +
      (
        e.message ||
        e
      )
    );


  } finally {
    if (
      btnSync
    ) {
      btnSync.disabled =
        false;

      btnSync.innerHTML =
        textoOriginal;
    }


    await actualizarContadorPendientes();


    if (
      typeof cargarPendientesOffline ===
        "function"
    ) {
      await cargarPendientesOffline();
    }
  }
}

// ==================================================
// MODAL / LISTA DE PENDIENTES OFFLINE
// ==================================================
async function cargarPendientesOffline() {
  try {
    if (!dbLocal) {
      await abrirBaseLocal();
    }

    const pendientes = await leerPendientesLocales();

    await actualizarContadorPendientes();

    const cont = document.getElementById("listaPendientesOffline");

    if (!cont) return;

    if (!pendientes.length) {
      cont.innerHTML = `
        <div class="alert alert-success small mb-0">
          ✅ No hay pendientes offline.
        </div>`;
      return;
    }

    pendientes.sort(function(a, b) {
      return String(b.fecha || "").localeCompare(String(a.fecha || ""));
    });

    cont.innerHTML = pendientes.map(function(p) {
      const datos = p.datos || {};

      return `
        <div class="border rounded p-2 mb-2 bg-light">
          <div class="d-flex justify-content-between align-items-start">
            <div>
              <div class="fw-bold">${escapeHtmlOffline_(p.tipo || "PENDIENTE")}</div>
              <div class="small text-muted">${escapeHtmlOffline_(p.fecha || "")}</div>
            </div>

            <span class="badge bg-warning text-dark">
              ${escapeHtmlOffline_(p.estado || "PENDIENTE")}
            </span>
          </div>

          <div class="small mt-2">
            <pre class="mb-0 bg-white border rounded p-2" style="white-space: pre-wrap;">${escapeHtmlOffline_(JSON.stringify(datos, null, 2))}</pre>
          </div>
        </div>`;
    }).join("");

  } catch (e) {
    console.error("Error cargando pendientes offline", e);

    const cont = document.getElementById("listaPendientesOffline");

    if (cont) {
      cont.innerHTML = `
        <div class="alert alert-danger small mb-0">
          ❌ Error cargando pendientes offline: ${escapeHtmlOffline_(e.message || e)}
        </div>`;
    }
  }
}

async function abrirModalPendientesOffline() {
  try {
    await cargarPendientesOffline();

    const modalEl = document.getElementById("modalPendientesOffline");

    if (!modalEl) {
      alert("No encontré la ventana de pendientes offline.");
      return;
    }

    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    modal.show();

  } catch (e) {
    console.error("Error abriendo pendientes offline:", e);
    alert("Error abriendo pendientes offline: " + (e.message || e));
  }
}

// PELIGRO: esta función sí borra pendientes.
// La dejamos como estaba, con doble confirmación, para uso extremo.
async function resetearPendientesOfflineLocal() {
  const confirmar1 = (await t24Confirmar(
    "⚠️ Esto va a borrar TODOS los pendientes offline de esta tablet.\n\n" +
    "No toca el Excel.\n" +
    "No borra stock ya sincronizado.\n" +
    "Solo limpia la cola local pendiente.\n\n" +
    "¿Continuar?"
  ));

  if (!confirmar1) return;

  const confirmar2 = (await t24Confirmar(
    "Confirmación final:\n\n" +
    "Si hay pendientes reales sin sincronizar, se perderán de esta tablet.\n\n" +
    "¿Borrar todos los pendientes locales?"
  ));

  if (!confirmar2) return;

  try {
    if (!dbLocal) {
      await abrirBaseLocal();
    }

    await new Promise(function(resolve, reject) {
      const tx = dbLocal.transaction("pendientes", "readwrite");
      const store = tx.objectStore("pendientes");

      store.clear();

      tx.oncomplete = function() {
        resolve();
      };

      tx.onerror = function(e) {
        reject(e);
      };
    });

    await actualizarContadorPendientes();

    if (typeof cargarPendientesOffline === "function") {
      await cargarPendientesOffline();
    }

    alert("✅ Pendientes offline reseteados correctamente.");

  } catch (e) {
    console.error("Error reseteando pendientes offline:", e);
    alert("❌ Error reseteando pendientes: " + (e.message || e));
  }
}

function escapeHtmlOffline_(txt) {
  return String(txt || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

async function guardarPendienteLocal(tipo, datos){
  if (!dbLocal) await abrirBaseLocal();

  datos = datos || {};
  const tipoNormal = String(tipo || "").trim().toUpperCase();
  const idEnvio = String(datos.idEnvio || (datos.cabecera && datos.cabecera.idEnvio) || "").trim();
  const pendiente = {
    id: idEnvio || crearIdPendiente(),
    tipo: tipo,
    datos: datos,
    fecha: new Date().toISOString(),
    estado: "PENDIENTE"
  };

  return new Promise(function(resolve, reject) {
    let terminado = false, tx = null, timer = null;

    function finalizar(error) {
      if (terminado) return;
      terminado = true;
      if (timer) clearTimeout(timer);

      if (error) {
        reject(error);
        return;
      }

      resolve(pendiente);

      if (typeof actualizarContadorPendientes === "function") {
        Promise.resolve().then(function() {
          return actualizarContadorPendientes();
        }).catch(function(e) {
          console.warn("Contador pendientes:", e);
        });
      }

      if (typeof offlineModalPendientesAbierto_ === "function" &&
          offlineModalPendientesAbierto_() &&
          typeof cargarPendientesOffline === "function") {
        Promise.resolve().then(function() {
          return cargarPendientesOffline();
        }).catch(function(e) {
          console.warn("Lista pendientes:", e);
        });
      }

      if (typeof estaOperativoOnline === "function" &&
          estaOperativoOnline() &&
          datos.noAutoSync !== true &&
          typeof programarSincronizacionAutomaticaOffline_ === "function") {
        programarSincronizacionAutomaticaOffline_(2500);
      }
    }

    try {
      tx = dbLocal.transaction("pendientes", "readwrite");
      const store = tx.objectStore("pendientes");
      const clave = tipoNormal === "GUARDAR_POSICION"
        ? clavePendienteGuardarPosicion_(datos)
        : "";

      if (clave) {
        const consulta = store.getAll();

        consulta.onsuccess = function() {
          try {
            (consulta.result || []).forEach(function(p) {
              if (p &&
                  String(p.tipo || "").trim().toUpperCase() === "GUARDAR_POSICION" &&
                  String(p.id || "") !== pendiente.id &&
                  clavePendienteGuardarPosicion_(p.datos || {}) === clave) {
                store.delete(p.id);
              }
            });
            store.put(pendiente);
          } catch (e) {
            try { tx.abort(); } catch (_) {}
            finalizar(e);
          }
        };
      } else {
        store.put(pendiente);
      }

      tx.oncomplete = function() {
        finalizar(null);
      };

      tx.onerror = function() {
        finalizar(tx.error || new Error("Falló la escritura de pendientes."));
      };

      tx.onabort = function() {
        finalizar(tx.error || new Error("Se canceló el guardado de pendientes."));
      };

      timer = setTimeout(function() {
        if (terminado) return;
        try { tx.abort(); } catch (_) {}
        finalizar(new Error("El guardado local no se confirmó en 15 segundos. Revisá Pendientes antes de repetir para evitar duplicados."));
      }, 15000);

    } catch (e) {
      finalizar(e);
    }
  });
}

