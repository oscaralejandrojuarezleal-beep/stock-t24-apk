
// frescura-layout-buscar-por-descripcion — funciones de frescura-layout (origen: Frescura). Sin cambios de lógica.
let temporizadorMaestroFormularioFrescura_ = null;

// ==================================================
  // AUTOCOMPLETADO DEL FORMULARIO POR CÓDIGO O DESCRIPCIÓN
  // ==================================================
function leerBaseMaestroLocalFrescura_() {
  try {
    const texto =
      localStorage.getItem(
        "baseDatosMaestro"
      ) || "{}";

    if (
      leerBaseMaestroLocalFrescura_._texto ===
        texto &&
      leerBaseMaestroLocalFrescura_._cache
    ) {
      return leerBaseMaestroLocalFrescura_._cache;
    }

    const base =
      JSON.parse(texto);

    leerBaseMaestroLocalFrescura_._texto =
      texto;

    leerBaseMaestroLocalFrescura_._cache =
      base &&
      typeof base === "object"
        ? base
        : {};

    return leerBaseMaestroLocalFrescura_._cache;

  } catch (e) {
    console.warn(
      "No se pudo leer BASE DATOS local:",
      e
    );

    leerBaseMaestroLocalFrescura_._texto =
      "";

    leerBaseMaestroLocalFrescura_._cache =
      {};

    return {};
  }
}

function solicitarCacheMaestroFrescura_() {
  if (
    typeof actualizarCacheMaestro !==
    "function"
  ) {
    return;
  }

  actualizarCacheMaestro(false)
    .then(function() {
      const buscador =
        document.getElementById(
          "txtBuscarDescripcionMaestro"
        );

      if (
        buscador &&
        document.activeElement ===
          buscador
      ) {
        buscarDescripcionMaestroFormulario_(
          buscador.value
        );
      }
    });
}

function abrirBuscadorDescripcionMaestro_() {
  const panel = document.getElementById("panelBusquedaDescripcionMaestro");
  const inputBusqueda = document.getElementById("txtBuscarDescripcionMaestro");

  if (!panel || !inputBusqueda) return;

  panel.classList.remove("d-none");

  const base = leerBaseMaestroLocalFrescura_();
  if (!Object.keys(base).length) {
    solicitarCacheMaestroFrescura_();
  }

  setTimeout(function() {
    inputBusqueda.focus();
    buscarDescripcionMaestroFormulario_(inputBusqueda.value);
  }, 30);
}

function cerrarBuscadorDescripcionMaestro_(limpiar) {
  const panel = document.getElementById("panelBusquedaDescripcionMaestro");
  const inputBusqueda = document.getElementById("txtBuscarDescripcionMaestro");

  ocultarSugerenciasMaestroFormulario_();

  if (limpiar && inputBusqueda) {
    inputBusqueda.value = "";
  }

  if (panel) {
    panel.classList.add("d-none");
  }
}

function buscarDescripcionMaestroFormulario_(valor) {
  const inputBusqueda = document.getElementById("txtBuscarDescripcionMaestro");
  const lblAviso = document.getElementById("lblAvisoMaestro");
  const texto = String(valor || "").trim();
  const q = normalizarTextoBusquedaFrescura_(texto);

  clearTimeout(temporizadorMaestroFormularioFrescura_);

  if (!texto) {
    ocultarSugerenciasMaestroFormulario_();
    if (lblAviso && !String(document.getElementById("txtCodigo")?.value || "").trim()) {
      lblAviso.innerHTML = "";
    }
    return;
  }

  const base = leerBaseMaestroLocalFrescura_();
  const codigos = Object.keys(base);

  if (!codigos.length) {
    const offline = typeof estaOperativoOnline === "function" && !estaOperativoOnline();

    if (!offline) {
      solicitarCacheMaestroFrescura_();
    }

    if (lblAviso) {
      lblAviso.innerHTML = offline
        ? '<span class="text-warning">⚠️ No hay maestro guardado en este dispositivo. Conectate una vez para descargarlo.</span>'
        : '<span class="text-muted">⏳ Cargando maestro de productos...</span>';
    }

    ocultarSugerenciasMaestroFormulario_();
    return;
  }

  if (q.length < 2) {
    ocultarSugerenciasMaestroFormulario_();
    if (lblAviso) {
      lblAviso.innerHTML = '<span class="text-muted">Escribí al menos 2 caracteres.</span>';
    }
    return;
  }

  mostrarSugerenciasMaestroFormulario_(q, base);

  if (lblAviso) {
    lblAviso.innerHTML = '<span class="text-primary">Elegí un producto de la lista.</span>';
  }

  // Mantiene el foco en el buscador auxiliar, nunca escribe texto en el SKU.
  if (inputBusqueda && document.activeElement !== inputBusqueda) {
    inputBusqueda.focus();
  }
}

function mostrarSugerenciasMaestroFormulario_(criterio, base) {
  const caja = document.getElementById("sugerenciasMaestroFormulario");
  if (!caja) return;

  const q = normalizarTextoBusquedaFrescura_(criterio);
  if (q.length < 2) {
    caja.innerHTML = "";
    caja.classList.add("d-none");
    return;
  }

  const coincidencias = Object.keys(base || {})
    .map(function(codigo) {
      const art = base[codigo] || {};
      const producto = {
        codigo: String(art.codigo || codigo),
        descripcion: String(art.descripcion || ""),
        bultosPorPallet: Number(art.bultosPorPallet || art.cantPorPallet) || 0,
        categoria: art.categoria || "LATAS"
      };
      return { producto: producto, puntaje: puntuarProductoFrescura_(producto, q) };
    })
    .filter(function(x) { return x.puntaje >= 0; })
    .sort(function(a, b) {
      return b.puntaje - a.puntaje ||
        String(a.producto.descripcion).localeCompare(String(b.producto.descripcion));
    })
    .slice(0, 10);

  if (!coincidencias.length) {
    caja.innerHTML = '<div class="p-3 text-muted small">No hay productos similares en BASE DATOS.</div>';
    caja.classList.remove("d-none");
    return;
  }

  caja.innerHTML = '<div class="list-group list-group-flush">' +
    coincidencias.map(function(x) {
      const p = x.producto;
      return `
        <button type="button"
                class="list-group-item list-group-item-action py-2"
                data-codigo="${escaparAtributoFrescura_(p.codigo)}"
                onclick="seleccionarProductoMaestroFormulario_(this.dataset.codigo)">
          <div class="d-flex justify-content-between gap-2">
            <span class="badge bg-dark font-monospace">${escaparHtmlFrescura_(p.codigo)}</span>
            <span class="small text-muted">${p.bultosPorPallet} b/plt</span>
          </div>
          <div class="descripcion-sugerencia small fw-bold mt-1">
            ${escaparHtmlFrescura_(p.descripcion)}
          </div>
        </button>`;
    }).join("") + '</div>';

  caja.classList.remove("d-none");
}

function seleccionarProductoMaestroFormulario_(codigo) {
  const base = leerBaseMaestroLocalFrescura_();
  const art = base[String(codigo || "").trim()];
  if (!art) return;

  const input = document.getElementById("txtCodigo");
  const txtDesc = document.getElementById("txtDescripcion");
  const inputPalletBase = document.getElementById("formCantPorPalletBase");
  const inputCategoria = document.getElementById("formCategoria");
  const lblAviso = document.getElementById("lblAvisoMaestro");

  input.value = String(art.codigo || codigo);
  input.dataset.codigoSeleccionado = input.value;
  input.dataset.validandoSku = input.value;

  txtDesc.value = art.descripcion || "";
  txtDesc.readOnly = true;

  inputPalletBase.value = Number(art.bultosPorPallet || art.cantPorPallet) || 0;
  inputPalletBase.readOnly = false;

  if (inputCategoria) inputCategoria.value = art.categoria || "LATAS";

  lblAviso.innerHTML = `
    <span class="text-success fw-bold">
      ✓ Producto seleccionado [${inputPalletBase.value} b/plt]
    </span>`;

  cerrarBuscadorDescripcionMaestro_(true);
  calcularBultosTotales();

  // El texto buscado nunca queda dentro del campo Código.
  // Después de seleccionar, el SKU numérico queda listo para guardar.
  const vencimiento = document.getElementById("txtVencimiento");
  if (vencimiento) vencimiento.focus();
}

function ocultarSugerenciasMaestroFormulario_() {
  const caja = document.getElementById("sugerenciasMaestroFormulario");
  if (caja) caja.classList.add("d-none");
}

// AUTOCOMPLETADO ESTRICTO ASOCIADO AL MAESTRO (BASE DATOS)
 function ejecutarAutocompletadoMaestro(sku) {

  let inputSku = String(sku || "").trim();

  let lblAviso = document.getElementById('lblAvisoMaestro');
  let txtDesc = document.getElementById('txtDescripcion');
  let inputPalletBase = document.getElementById('formCantPorPalletBase');
  let txtCodigo = document.getElementById('txtCodigo');

  if (inputSku.length < 3) {
    txtDesc.value = "";
    txtDesc.readOnly = true;

    inputPalletBase.value = "";
    inputPalletBase.readOnly = false;

    lblAviso.innerHTML = "";

    calcularBultosTotales();
    return;
  }

  // Guardamos cuál SKU estamos validando ahora
  txtCodigo.dataset.validandoSku = inputSku;

  // ==========================
  // 1) BUSCAR EN CACHE LOCAL
  // ==========================
  try {
    const baseLocal = JSON.parse(localStorage.getItem("baseDatosMaestro") || "{}");
    const art = baseLocal[inputSku];

    if (art) {
      txtDesc.value = art.descripcion || "";
      txtDesc.readOnly = true;

      inputPalletBase.value =
        Number(art.bultosPorPallet || art.cantPorPallet) || "";

      inputPalletBase.readOnly = false;

      lblAviso.innerHTML =
        `<span class='text-success fw-bold'>
          ✓ SKU encontrado en cache [${inputPalletBase.value} b/plt]
        </span>`;

      calcularBultosTotales();
      return;
    }
  } catch (e) {
    console.error("Error leyendo cache:", e);
  }

  // ==========================
  // 2) OFFLINE / MODO OFFLINE
  // ==========================
  if (typeof estaOperativoOnline === "function" && !estaOperativoOnline()) {
    txtDesc.readOnly = false;
    inputPalletBase.readOnly = false;

    lblAviso.innerHTML =
      "<span class='text-warning fw-bold'>" +
      "⚠️ SKU no encontrado en cache. Completá descripción y BPP." +
      "</span>";

    calcularBultosTotales();
    return;
  }

  // ==========================
  // 3) ONLINE
  // ==========================
  lblAviso.innerHTML =
    "<span class='text-muted'>⏳ Validando maestro...</span>";

  google.script.run
    .withSuccessHandler(function(res) {

      // Si el usuario ya cambió el código mientras llegaba la respuesta, no tocar nada
      if (txtCodigo.dataset.validandoSku !== inputSku) {
        return;
      }

      // Si el input ya no tiene ese valor, tampoco tocar nada
      if (String(txtCodigo.value || "").trim() !== inputSku) {
        return;
      }

      if (res && res.encontrado) {
        txtDesc.value = res.descripcion || "";
        txtDesc.readOnly = true;

        inputPalletBase.value = Number(res.bultosPorPallet) || "";
        inputPalletBase.readOnly = false;

        lblAviso.innerHTML =
          `<span class='text-success fw-bold'>
            ✓ SKU validado [${inputPalletBase.value} b/plt]
          </span>`;

      } else {

        // Solo mostrar inexistente si todavía no hay descripción cargada
        if (!String(txtDesc.value || "").trim()) {
          txtDesc.readOnly = false;
          inputPalletBase.readOnly = false;

          lblAviso.innerHTML =
            "<span class='text-warning fw-bold'>" +
            "⚠️ SKU inexistente. Completá descripción y BPP. Se creará al guardar." +
            "</span>";
        } else {
          lblAviso.innerHTML =
            "<span class='text-success fw-bold'>" +
            "✓ Descripción cargada. Se usará al guardar." +
            "</span>";
        }
      }

      calcularBultosTotales();

    })
    .withFailureHandler(function(err) {

      if (txtCodigo.dataset.validandoSku !== inputSku) {
        return;
      }

      console.error(err);

      txtDesc.readOnly = false;
      inputPalletBase.readOnly = false;

      lblAviso.innerHTML =
        "<span class='text-danger fw-bold'>" +
        "🔴 Error consultando servidor. Podés completar descripción y BPP manualmente." +
        "</span>";

      calcularBultosTotales();

    })
    .obtenerDatosArticuloMaestro(inputSku);
}

// ==================================================
  // BUSCADOR GLOBAL + AUTOCOMPLETADO
  // ==================================================
function normalizarTextoBusquedaFrescura_(valor) {
  return String(valor === null || valor === undefined ? "" : valor)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function escaparHtmlFrescura_(valor) {
  return String(valor === null || valor === undefined ? "" : valor)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function escaparAtributoFrescura_(valor) {
  return escaparHtmlFrescura_(valor);
}

function contieneTerminosBusquedaFrescura_(textoBuscable, criterioNormalizado) {
  const buscable = normalizarTextoBusquedaFrescura_(textoBuscable);
  const terminos = normalizarTextoBusquedaFrescura_(criterioNormalizado)
    .split(" ")
    .filter(Boolean);

  if (!terminos.length) return true;
  return terminos.every(function(termino) {
    return buscable.indexOf(termino) !== -1;
  });
}

function obtenerProductosUnicosLayoutFrescura_() {
  const mapa = {};
  const layout = dbLayout || {};

  Object.keys(layout).forEach(function(nave) {
    if (!nave || nave === "_orden") return;
    const objNave = layout[nave];
    if (!objNave || typeof objNave !== "object") return;

    Object.keys(objNave).forEach(function(pasillo) {
      if (!pasillo || pasillo === "_orden") return;
      const objPasillo = objNave[pasillo];
      if (!objPasillo || typeof objPasillo !== "object") return;

      Object.keys(objPasillo).forEach(function(posicion) {
        if (!posicion || posicion === "_orden") return;
        let articulos = objPasillo[posicion];
        if (!Array.isArray(articulos)) articulos = [articulos];

        articulos.forEach(function(art) {
          art = art || {};
          const codigo = String(art.codigo || "").trim();
          const descripcion = String(art.descripcion || art.DESCRIPCION || "").trim();
          if (!codigo && !descripcion) return;

          const clave = codigo || normalizarTextoBusquedaFrescura_(descripcion);
          if (!mapa[clave]) {
            mapa[clave] = {
              codigo: codigo,
              descripcion: descripcion,
              ubicaciones: {}
            };
          }

          mapa[clave].ubicaciones[nave + "|" + pasillo + "|" + posicion] = true;
        });
      });
    });
  });

  return Object.keys(mapa).map(function(clave) {
    const item = mapa[clave];
    item.cantidadPosiciones = Object.keys(item.ubicaciones).length;
    return item;
  });
}

function puntuarProductoFrescura_(producto, criterio) {
  const q = normalizarTextoBusquedaFrescura_(criterio);
  const codigo = normalizarTextoBusquedaFrescura_(producto.codigo);
  const descripcion = normalizarTextoBusquedaFrescura_(producto.descripcion);
  const combinado = codigo + " " + descripcion;

  if (!q || !contieneTerminosBusquedaFrescura_(combinado, q)) return -1;
  if (codigo === q) return 1000;
  if (codigo.indexOf(q) === 0) return 900;
  if (descripcion.indexOf(q) === 0) return 800;
  if (descripcion.split(" ").some(function(p) { return p.indexOf(q) === 0; })) return 700;
  return 500;
}

