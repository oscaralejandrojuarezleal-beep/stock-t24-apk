
// frescura-layout-buscador-global — funciones de frescura-layout (origen: Frescura). Sin cambios de lógica.
let temporizadorBuscadorGlobalFrescura_ = null;

function manejarBuscadorGlobal(valor) {
  const texto = String(valor || "").trim();
  mostrarSugerenciasBuscadorGlobal_(texto);

  clearTimeout(temporizadorBuscadorGlobalFrescura_);

  if (!texto) {
    filtrarDepocitoGlobal("");
    return;
  }

  // Busca desde la primera tecla; las sugerencias visuales aparecen desde dos caracteres.
  temporizadorBuscadorGlobalFrescura_ = setTimeout(function() {
    filtrarDepocitoGlobal(texto);
  }, 90);
}

// 29/12/2026: Enter busca enseguida, cierra las sugerencias y el teclado, y deja el resultado a la vista.
document.addEventListener("keydown", function(e) {
  if (e.key !== "Enter" || e.isComposing || !e.target || e.target.id !== "txtBuscadorGlobal") return;
  e.preventDefault();
  const texto = String(e.target.value || "").trim();
  if (!texto) return;
  clearTimeout(temporizadorBuscadorGlobalFrescura_);
  ocultarSugerenciasBuscadorGlobal_();
  filtrarDepocitoGlobal(texto);
  e.target.blur();
  const zona = document.getElementById("contenedor-frescura");
  if (zona && zona.getBoundingClientRect().top > window.innerHeight * 0.5) zona.scrollIntoView({ block: "start", behavior: "smooth" });
});

function mostrarSugerenciasBuscadorGlobal_(criterio) {
  const caja = document.getElementById("sugerenciasBuscadorGlobal");
  if (!caja) return;

  const q = normalizarTextoBusquedaFrescura_(criterio);
  if (q.length < 2) {
    caja.innerHTML = "";
    caja.classList.add("d-none");
    return;
  }

  const coincidencias = obtenerProductosUnicosLayoutFrescura_()
    .map(function(producto) {
      return { producto: producto, puntaje: puntuarProductoFrescura_(producto, q) };
    })
    .filter(function(x) { return x.puntaje >= 0; })
    .sort(function(a, b) {
      return b.puntaje - a.puntaje ||
        String(a.producto.descripcion).localeCompare(String(b.producto.descripcion));
    })
    .slice(0, 10);

  if (!coincidencias.length) {
    caja.innerHTML = '<div class="p-3 text-muted small">Sin coincidencias en el depósito actual.</div>';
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
                onclick="seleccionarSugerenciaBuscadorGlobal_(this.dataset.codigo)">
          <div class="d-flex justify-content-between gap-2">
            <span class="badge bg-dark font-monospace">${escaparHtmlFrescura_(p.codigo)}</span>
            <span class="badge bg-primary">${p.cantidadPosiciones} pos.</span>
          </div>
          <div class="descripcion-sugerencia small fw-bold mt-1">
            ${escaparHtmlFrescura_(p.descripcion)}
          </div>
        </button>`;
    }).join("") + '</div>';

  caja.classList.remove("d-none");
}

function seleccionarSugerenciaBuscadorGlobal_(codigo) {
  const input = document.getElementById("txtBuscadorGlobal");
  if (input) input.value = codigo;
  ocultarSugerenciasBuscadorGlobal_();
  filtrarDepocitoGlobal(codigo);
}

function ocultarSugerenciasBuscadorGlobal_() {
  const caja = document.getElementById("sugerenciasBuscadorGlobal");
  if (caja) caja.classList.add("d-none");
}

function filtrarDepocitoGlobal(criterio) {
  const input = document.getElementById("txtBuscadorGlobal");
  const textoOriginal = criterio !== undefined && criterio !== null
    ? String(criterio)
    : String(input ? input.value : "");

  const texto = normalizarTextoBusquedaFrescura_(textoOriginal);

  if (!texto) {
    const destino = layoutRutaAntesBuscador || obtenerRutaLayoutGuardada_() || layoutRutaActual || { nivel: "NAVES" };
    layoutRutaAntesBuscador = null;
    irRutaLayout_(destino);
    return;
  }

  if (!layoutRutaAntesBuscador || layoutRutaActual.nivel !== "BUSCADOR") {
    layoutRutaAntesBuscador = {
      nivel: layoutRutaActual.nivel,
      nave: layoutRutaActual.nave,
      pasillo: layoutRutaActual.pasillo
    };
  }

  layoutRutaActual = {
    nivel: "BUSCADOR",
    nave: "",
    pasillo: ""
  };

  renderNavLayoutFlotante_();

  const bread = document.getElementById("navegacion-bread");
  if (bread) bread.innerText = "🔍 Buscador Global / Resultados de coincidencia";

  let htmlResultados = '<div class="row row-cols-1 g-2">';
  let coincidencias = 0;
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
          const vencimiento = String(art.vencimiento || art.VENCIMIENTO || "").trim();
          const totalBultos = art.totalBultos !== undefined && art.totalBultos !== null
            ? art.totalBultos
            : (art.totalBultosCalculado || art.bultos || "");

          if (!codigo && !descripcion) return;

          const buscable = [codigo, descripcion, vencimiento, nave, pasillo, posicion].join(" ");
          if (!contieneTerminosBusquedaFrescura_(buscable, texto)) return;

          coincidencias++;
          let datosJson = "{}";
          try {
            datosJson = JSON.stringify(art).replace(/"/g, "&quot;");
          } catch (e) {}

          htmlResultados += `
            <div class="col">
              <div class="card p-2 shadow-2xs border-start border-primary border-3">
                <div class="d-flex justify-content-between align-items-center gap-2">
                  <span class="badge bg-primary">📍 N${escaparHtmlFrescura_(nave)}-P${escaparHtmlFrescura_(pasillo)}-Pos${escaparHtmlFrescura_(posicion)}</span>
                  <span class="badge bg-dark font-monospace">${escaparHtmlFrescura_(codigo)}</span>
                </div>
                <div class="fw-bold text-dark my-1 small">${escaparHtmlFrescura_(descripcion)}</div>
                <div class="d-flex justify-content-between font-monospace text-muted small" style="font-size:0.75rem;">
                  <span>📅 Vto: ${escaparHtmlFrescura_(vencimiento || "S/V")}</span>
                  <span class="text-dark fw-bold">Stock: ${escaparHtmlFrescura_(totalBultos)} bultos</span>
                </div>
                <div class="d-flex gap-2 mt-2">
                  <button class="btn btn-sm btn-outline-primary fw-bold"
                          type="button"
                          data-nave="${escaparAtributoFrescura_(nave)}"
                          data-pasillo="${escaparAtributoFrescura_(pasillo)}"
                          data-posicion="${escaparAtributoFrescura_(posicion)}"
                          onclick="irAPosicionLayout_(this.dataset.nave, this.dataset.pasillo, this.dataset.posicion)">
                    Ir a posición
                  </button>
                  <button class="btn btn-sm btn-outline-dark fw-bold"
                          type="button"
                          onclick="abrirModalEditar('${nave}','${pasillo}','${posicion}', '${datosJson}')">
                    Editar
                  </button>
                </div>
              </div>
            </div>`;
        });
      });
    });
  });

  htmlResultados += "</div>";

  if (coincidencias === 0) {
    htmlResultados = `
      <div class="alert alert-light text-center py-4 border text-muted">
        ❌ No se encontraron resultados para "${escaparHtmlFrescura_(textoOriginal)}" en el Layout
      </div>`;
  }

  const cont = document.getElementById("contenedor-frescura");
  if (cont) cont.innerHTML = htmlResultados;
}

function irAPosicionLayout_(nave, pasillo, posicion) {
  ocultarSugerenciasBuscadorGlobal_();
  mostrarPosiciones(nave, pasillo);

  setTimeout(function() {
    const tarjetas = document.querySelectorAll("[data-layout-posicion]");
    let destino = null;

    tarjetas.forEach(function(tarjeta) {
      if (String(tarjeta.dataset.layoutPosicion || "") === String(posicion || "")) {
        destino = tarjeta;
      }
    });

    if (!destino) return;
    destino.classList.add("layout-pos-destacada");
    destino.scrollIntoView({ behavior: "smooth", block: "center" });

    setTimeout(function() {
      destino.classList.remove("layout-pos-destacada");
    }, 2500);
  }, 60);
}

function limpiarBuscadorGlobal() {
  const input = document.getElementById("txtBuscadorGlobal");
  if (input) input.value = "";
  ocultarSugerenciasBuscadorGlobal_();

  const destino = layoutRutaAntesBuscador || obtenerRutaLayoutGuardada_() || layoutRutaActual || { nivel: "NAVES" };
  layoutRutaAntesBuscador = null;
  irRutaLayout_(destino);
}

