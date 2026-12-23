
// app-trabajo-sin-conexion-rescate — funciones de app-trabajo-sin-conexion (origen: Offline). Sin cambios de lógica.
async function armarRescateOfflineLocal_() {
  if (!dbLocal) {
    await abrirBaseLocal();
  }

  const pendientes = await leerPendientesLocales();
  const layouts = await leerStoreCompletoOffline_("layout");
  const maestro = await leerStoreCompletoOffline_("maestro");
  const local = {};

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      local[k] = localStorage.getItem(k);
    }
  } catch (e) {}

  return {
    app: "T24_LOCAL",
    fechaRescate: new Date().toISOString(),
    userAgent: navigator.userAgent,
    url: location.href,
    depositoActivo: typeof depositoFrescuraActivo === "function" ? depositoFrescuraActivo() : "",
    pendientesCantidad: pendientes.length,
    pendientes: pendientes,
    layoutStore: layouts,
    maestroCantidad: maestro.length,
    localStorage: local
  };
}

async function descargarRescateOfflineLocal() {
  try {
    const rescate = await armarRescateOfflineLocal_();
    const nombre = "RESCATE_OFFLINE_T24_" +
      new Date().toISOString().replace(/[:.]/g, "-") +
      ".json";

    descargarArchivoTextoOffline_(nombre, JSON.stringify(rescate, null, 2));
    alert("✅ Rescate descargado. Pendientes incluidos: " + rescate.pendientesCantidad);
  } catch (e) {
    console.error("Error descargando rescate offline:", e);
    alert("❌ No pude descargar rescate: " + (e.message || e));
  }
}

async function guardarRescateOfflineEnDriveDesdeDispositivo() {
  try {
    if (!estaOperativoOnline()) {
      alert("Para guardar el rescate en Drive tenés que estar online. Igual podés descargarlo localmente.");
      return;
    }

    const rescate = await armarRescateOfflineLocal_();
    const json = JSON.stringify(rescate, null, 2);
    const res = await googleScriptRunPromise_("guardarRescateOfflineEnDrive", json);

    if (!res || res.status !== "OK") {
      alert("❌ No pude guardar rescate en Drive: " + (res ? res.message : "Sin respuesta"));
      return;
    }

    alert("✅ Rescate guardado en Drive.\nArchivo: " + res.nombre + "\nPendientes: " + rescate.pendientesCantidad);
  } catch (e) {
    console.error("Error guardando rescate en Drive:", e);
    alert("❌ Error guardando rescate en Drive: " + (e.message || e));
  }
}

async function importarRescateOfflineDesdeArchivo(input) {
  try {
    const archivo = input && input.files && input.files[0];
    if (!archivo) return;

    const txt = await archivo.text();
    const rescate = JSON.parse(txt);

    const pendientes = Array.isArray(rescate.pendientes) ? rescate.pendientes : [];
    const layouts = Array.isArray(rescate.layoutStore) ? rescate.layoutStore : [];

    if (!pendientes.length && !layouts.length) {
      alert("El archivo no parece tener pendientes ni layout local.");
      return;
    }

    const confirmar = (await t24Confirmar(
      "Voy a importar este rescate en este dispositivo.\n\n" +
      "Pendientes: " + pendientes.length + "\n" +
      "Layouts/cache: " + layouts.length + "\n\n" +
      "No borro lo existente; si el ID coincide, lo reemplazo.\n\n" +
      "¿Continuar?"
    ));

    if (!confirmar) return;

    await importarRescateOfflineEnIndexedDB_(rescate);

    await actualizarContadorPendientes();

    if (typeof cargarPendientesOffline === "function") {
      await cargarPendientesOffline();
    }

    alert("✅ Rescate importado. Pendientes importados: " + pendientes.length);
  } catch (e) {
    console.error("Error importando rescate:", e);
    alert("❌ No pude importar rescate: " + (e.message || e));
  } finally {
    try {
      input.value = "";
    } catch (e) {}
  }
}

async function importarRescateOfflineEnIndexedDB_(rescate) {
  if (!dbLocal) {
    await abrirBaseLocal();
  }

  const pendientes = Array.isArray(rescate.pendientes) ? rescate.pendientes : [];
  const layouts = Array.isArray(rescate.layoutStore) ? rescate.layoutStore : [];

  return new Promise(function(resolve, reject) {
    try {
      const tx = dbLocal.transaction(["pendientes", "layout"], "readwrite");
      const stPend = tx.objectStore("pendientes");
      const stLayout = tx.objectStore("layout");

      pendientes.forEach(function(p) {
        if (p && p.id) {
          stPend.put(p);
        }
      });

      layouts.forEach(function(l) {
        if (l && l.id) {
          stLayout.put(l);
        }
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

