
// Variables globales de persistencia de datos
  //let dbLayout = {}; 

let modalInstancia = null;

var T24_LAYOUT_MONITOR_TIMER_ =
  null;

var T24_LAYOUT_MONITOR_EN_CURSO_ =
  {};

var T24_LAYOUT_PERSIST_TIMER_ =
  {};

var T24_LAYOUT_REVISION_SESION_ =
  {};

let layoutRutaAntesBuscador = null;

let layoutRutaActual = {
  nivel: "NAVES",
  nave: "",
  pasillo: ""
};

function claveRutaLayoutGuardada_() {
  let dep = "CAMPANA";

  try {
    dep = typeof depositoFrescuraActivo === "function"
      ? depositoFrescuraActivo()
      : "CAMPANA";
  } catch (e) {
    dep = "CAMPANA";
  }

  return "T24_LAYOUT_RUTA_" + String(dep || "CAMPANA")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_");
}

function guardarRutaLayoutActual_() {
  try {
    if (!layoutRutaActual || layoutRutaActual.nivel === "BUSCADOR") return;

    localStorage.setItem(
      claveRutaLayoutGuardada_(),
      JSON.stringify(layoutRutaActual)
    );
  } catch (e) {
    console.warn("No se pudo guardar ruta layout:", e);
  }
}

function obtenerRutaLayoutGuardada_() {
  try {
    const raw = localStorage.getItem(claveRutaLayoutGuardada_());
    if (!raw) return null;

    const ruta = JSON.parse(raw);

    if (!ruta || !ruta.nivel) return null;

    return {
      nivel: ruta.nivel || "NAVES",
      nave: ruta.nave || "",
      pasillo: ruta.pasillo || ""
    };
  } catch (e) {
    return null;
  }
}

function fijarRutaLayout_(nivel, nave, pasillo) {
  layoutRutaActual = {
    nivel: nivel || "NAVES",
    nave: nave || "",
    pasillo: pasillo || ""
  };

  guardarRutaLayoutActual_();
  renderNavLayoutFlotante_();
}

function renderNavLayoutFlotante_() {
  let nav =
    document.getElementById(
      "layoutNavFlotante"
    );

  const seccionFrescura =
    document.getElementById(
      "sec-frescura"
    );

  /*
   * Esta navegación pertenece únicamente
   * a la pantalla Frescura / Layout.
   *
   * También impide que una carga atrasada
   * del layout vuelva a mostrarla después
   * de haber abierto otro módulo.
   */
  const estaEnFrescura =
    typeof seccionActiva !== "undefined" &&
    seccionActiva === "frescura" &&
    seccionFrescura &&
    seccionFrescura.classList.contains(
      "activa"
    );

  if (!estaEnFrescura) {
    if (nav) {
      nav.style.display = "none";
    }

    return;
  }

  if (!nav) {
    nav =
      document.createElement(
        "div"
      );

    nav.id =
      "layoutNavFlotante";

    document.body.appendChild(
      nav
    );
  }

  const nivel =
    layoutRutaActual &&
    layoutRutaActual.nivel
      ? layoutRutaActual.nivel
      : "NAVES";

  /*
   * En el nivel principal de Naves
   * no hace falta mostrar la barra.
   */
  if (nivel === "NAVES") {
    nav.style.display = "none";
    return;
  }

  let textoVolver =
    "⬅️ Volver";

  if (nivel === "POSICIONES") {
    textoVolver =
      "⬅️ Pasillos";
  }

  if (nivel === "PASILLOS") {
    textoVolver =
      "⬅️ Naves";
  }

  if (nivel === "BUSCADOR") {
    textoVolver =
      "⬅️ Volver";
  }

  nav.innerHTML = `
    <button
      type="button"
      class="btn btn-dark btn-sm"
      onclick="volverLayoutRuta_()">
      ${textoVolver}
    </button>

    <button
      type="button"
      class="btn btn-outline-primary btn-sm"
      onclick="irNavesLayout_()">
      🏠 Naves
    </button>

    <button
      type="button"
      class="btn btn-outline-secondary btn-sm"
      onclick="subirArribaLayout_()">
      ⬆️ Arriba
    </button>
  `;

  nav.style.display =
    "flex";
}

function ocultarNavLayoutFlotante_() {
  const nav = document.getElementById("layoutNavFlotante");
  if (nav) {
    nav.style.display = "none";
  }
}

function volverLayoutRuta_() {
  const ruta = layoutRutaActual || { nivel: "NAVES" };

  if (ruta.nivel === "BUSCADOR") {
    const destino = layoutRutaAntesBuscador || { nivel: "NAVES" };
    layoutRutaAntesBuscador = null;
    irRutaLayout_(destino);
    return;
  }

  if (ruta.nivel === "POSICIONES") {
    mostrarPasillos(ruta.nave);
    subirArribaLayout_();
    return;
  }

  if (ruta.nivel === "PASILLOS") {
    mostrarNaves();
    subirArribaLayout_();
    return;
  }

  mostrarNaves();
  subirArribaLayout_();
}

function irNavesLayout_() {
  layoutRutaAntesBuscador = null;
  mostrarNaves();
  subirArribaLayout_();
}

function irRutaLayout_(ruta) {
  ruta = ruta || { nivel: "NAVES" };

  if (ruta.nivel === "POSICIONES" && ruta.nave && ruta.pasillo) {
    mostrarPosiciones(ruta.nave, ruta.pasillo);
    subirArribaLayout_();
    return;
  }

  if (ruta.nivel === "PASILLOS" && ruta.nave) {
    mostrarPasillos(ruta.nave);
    subirArribaLayout_();
    return;
  }

  mostrarNaves();
  subirArribaLayout_();
}

function renderizarRutaLayoutActual_(rutaPreferida) {
  let ruta = rutaPreferida || layoutRutaActual || null;

  // Si la ruta actual está en inicio, intentamos recuperar la última ubicación real.
  if (!ruta || ruta.nivel === "NAVES") {
    ruta = obtenerRutaLayoutGuardada_() || ruta || { nivel: "NAVES" };
  }

  if (ruta.nivel === "POSICIONES" && ruta.nave && ruta.pasillo) {
    mostrarPosiciones(ruta.nave, ruta.pasillo);
    return;
  }

  if (ruta.nivel === "PASILLOS" && ruta.nave) {
    mostrarPasillos(ruta.nave);
    return;
  }

  mostrarNaves();
}

function subirArribaLayout_() {
  try {
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  } catch (e) {
    window.scrollTo(0, 0);
  }
}

// LLAMADA PILOTO AL SERVIDOR: Absorbe el árbol consolidado

var T24_LAYOUT_ACTUALIZANDO_ = {};

function t24LayoutEsValido_(layout) {
  if (
    typeof layoutTieneDatosValidos_ ===
    "function"
  ) {
    return layoutTieneDatosValidos_(layout);
  }

  return !!(
    layout &&
    typeof layout === "object" &&
    Object.keys(layout).length
  );
}

function t24RenderizarLayoutActual_(ruta) {
  if (
    typeof renderizarRutaLayoutActual_ ===
    "function"
  ) {
    renderizarRutaLayoutActual_(ruta);

  } else if (
    typeof mostrarNaves ===
    "function"
  ) {
    mostrarNaves();
  }

  if (
    typeof actualizarDashboardInicial ===
    "function"
  ) {
    actualizarDashboardInicial();
  }

  if (
    typeof actualizarEstadoOfflineVisual ===
    "function"
  ) {
    actualizarEstadoOfflineVisual();
  }
}

async function cargarLayout(forzar) {

  forzar =
    forzar === true;

  const deposito =
    depositoFrescuraActivo();

  const contenedor =
    document.getElementById(
      "contenedor-frescura"
    );

  const rutaAntesDeActualizar =
    obtenerRutaLayoutGuardada_() ||
    layoutRutaActual ||
    {
      nivel: "NAVES",
      nave: "",
      pasillo: ""
    };

  let localDisponible =
    false;

  /*
   * 1. Mostrar inmediatamente lo guardado.
   */
  try {
    const local =
      await leerLayoutLocalDeposito(
        deposito
      );

    if (
      t24LayoutEsValido_(
        local
      )
    ) {
      localDisponible =
        true;

      dbLayout =
        local;

      t24RenderizarLayoutActual_(
        rutaAntesDeActualizar
      );
    }

  } catch (errorLocal) {
    console.warn(
      "No se pudo abrir el layout local:",
      errorLocal
    );
  }

  /*
   * Si este dispositivo tiene cambios de
   * Layout todavía pendientes, la copia
   * LOCAL es más nueva que Google.
   *
   * No debemos reemplazarla por un JSON
   * central todavía viejo.
   */
  let hayPendientesLayout =
    false;


  if (
    localDisponible &&
    typeof layoutTienePendientesLocales_ ===
      "function"
  ) {
    hayPendientesLayout =
      await layoutTienePendientesLocales_(
        deposito
      );
  }


  if (
    localDisponible &&
    hayPendientesLayout
  ) {
    /*
     * Actualizar significa:
     * intentar enviar primero los cambios.
     * NO pisar la pantalla.
     */
    if (
      typeof estaOperativoOnline ===
        "function" &&
      estaOperativoOnline() &&
      typeof programarSincronizacionAutomaticaOffline_ ===
        "function"
    ) {
      programarSincronizacionAutomaticaOffline_(
        100
      );
    }

    return;
  }


  /*
   * Si ya existe copia local válida, no
   * hacemos una lectura completa a Google
   * salvo que sea una recarga forzada.
   */
  if (
    localDisponible &&
    !forzar
  ) {
    return;
  }

  if (
    !localDisponible &&
    contenedor
  ) {
    contenedor.innerHTML = `
      <div class="text-center my-5">
        <div class="spinner-border text-primary" role="status"></div>
        <p class="mt-2 text-muted">
          Preparando layout ${deposito}...
        </p>
      </div>`;
  }

  if (
    typeof estaOperativoOnline ===
      "function" &&
    !estaOperativoOnline()
  ) {
    if (
      !localDisponible &&
      contenedor
    ) {
      contenedor.innerHTML = `
        <div class="alert alert-danger m-3">
          No hay una copia local disponible para ${deposito}.
          Abrí la app una vez con internet para descargarla.
        </div>`;
    }

    return;
  }

  if (
    T24_LAYOUT_ACTUALIZANDO_[
      deposito
    ]
  ) {
    return;
  }

  T24_LAYOUT_ACTUALIZANDO_[
    deposito
  ] = true;

  google.script.run
    .withSuccessHandler(
      function(data) {
        try {
          if (
            !t24LayoutEsValido_(
              data
            )
          ) {
            throw new Error(
              "El servidor devolvió un layout vacío."
            );
          }

          /*
           * PRIMERO mostrar.
           * La escritura grande de IndexedDB no
           * debe frenar la carga visual.
           */
          if (
            depositoFrescuraActivo() ===
              deposito
          ) {
            dbLayout =
              data;

            t24RenderizarLayoutActual_(
              rutaAntesDeActualizar
            );
          }

          /*
           * Después persistimos la copia completa
           * sin bloquear la pantalla.
           */
          setTimeout(
            function() {
              if (
                typeof guardarLayoutLocalDeposito !==
                  "function"
              ) {
                return;
              }

              Promise.resolve(
                guardarLayoutLocalDeposito(
                  data,
                  deposito
                )
              ).catch(
                function(errorCache) {
                  console.warn(
                    "Layout mostrado, pero no se pudo actualizar la copia local:",
                    errorCache
                  );
                }
              );
            },
            30
          );

        } catch (errorActualizacion) {
          console.warn(
            "No se pudo aplicar el layout actualizado:",
            errorActualizacion
          );

          if (
            !localDisponible &&
            contenedor
          ) {
            contenedor.innerHTML = `
              <div class="alert alert-danger m-3">
                No se pudo preparar el layout de ${deposito}.
              </div>`;
          }

        } finally {
          delete T24_LAYOUT_ACTUALIZANDO_[
            deposito
          ];
        }
      }
    )
    .withFailureHandler(
      function(errorServidor) {
        delete T24_LAYOUT_ACTUALIZANDO_[
          deposito
        ];

        console.warn(
          "No se pudo actualizar el layout desde Google:",
          errorServidor
        );

        if (
          !localDisponible &&
          contenedor
        ) {
          contenedor.innerHTML = `
            <div class="alert alert-danger m-3">
              No se pudo cargar ${deposito} desde Google
              y no hay una copia local disponible.
            </div>`;
        }
      }
    )
    .obtenerEstructuraLayout(
      deposito
    );
}

// VISTA NIVEL 1: Selector de Naves (Diseño tipo lista limpia para celular)
function mostrarNaves() {
  fijarRutaLayout_("NAVES", "", "");

  document.getElementById('navegacion-bread').innerText =
    "📍 " + depositoFrescuraActivo() + " / Naves";

  let html = '<div class="list-group shadow-sm border-0">';
    
    let navesDisponibles = Object.keys(dbLayout).sort();
    if (navesDisponibles.length === 0) {
      html += '<div class="alert alert-warning text-center m-3">No hay datos mapeados en FRESCURA</div>';
    }

    navesDisponibles.forEach(nave => {
      let cantPasillos = Object.keys(dbLayout[nave]).length;
      html += `
        <button class="list-group-item list-group-item-action py-3 d-flex justify-content-between align-items-center border-bottom" onclick="mostrarPasillos('${nave}')">
          <span class="fs-6 text-dark">🏢 Nave: <strong class="text-primary">${nave}</strong></span>
          <span class="badge bg-secondary rounded-pill font-monospace">${cantPasillos} Pasillos</span>
        </button>`;
    });
    html += '</div>';
    document.getElementById('contenedor-frescura').innerHTML = html;
  }

// VISTA NIVEL 2: Selector de Pasillos dentro de la Nave seleccionada
function mostrarPasillos(nave) {
  fijarRutaLayout_("PASILLOS", nave, "");

  document.getElementById('navegacion-bread').innerHTML = `
    <span class="text-primary fw-bold" style="cursor:pointer;" onclick="mostrarNaves()">📍 Inicio</span> / Nave ${nave}`;
    
    let html = '<div class="list-group shadow-sm border-0">';
    let pasillosLogicos = Object.keys(dbLayout[nave]).sort();

    pasillosLogicos.forEach(pasillo => {
      let cantPos = Object.keys(dbLayout[nave][pasillo]).length;
      html += `
        <button class="list-group-item list-group-item-action py-3 d-flex justify-content-between align-items-center border-bottom" onclick="mostrarPosiciones('${nave}', '${pasillo}')">
          <span class="fs-6 text-dark">🛣️ Pasillo: <strong class="text-success">${pasillo}</strong></span>
          <span class="badge bg-primary rounded-pill font-monospace">${cantPos} Pos.</span>
        </button>`;
    });
    html += '</div>';
    document.getElementById('contenedor-frescura').innerHTML = html;
  }

// VISTA NIVEL 3: Desglose de posiciones físicas con diseño Mobile-First
  // VISTA NIVEL 3: Desglose de posiciones físicas con rutas de ALTA y MODIFICACIÓN habilitadas
function mostrarPosiciones(nave, pasillo) {
  fijarRutaLayout_("POSICIONES", nave, pasillo);

  document.getElementById('navegacion-bread').innerHTML = `
    <span class="text-primary" style="cursor:pointer;" onclick="mostrarNaves()">📍 Inicio</span> / 
    <span class="text-primary" style="cursor:pointer;" onclick="mostrarPasillos('${nave}')">Nave ${nave}</span> / 
    Pasillo ${pasillo}`;
  
  let html = '';
let posiciones = dbLayout[nave][pasillo];

let keys = [];

if (Array.isArray(posiciones._orden) && posiciones._orden.length > 0) {
    keys = posiciones._orden;
} else {
    keys = Object.keys(posiciones)
        .filter(k => k !== "_orden")
        .sort((a, b) => Number(a) - Number(b));
}


  keys.forEach(posicion => {
    let articulos = posiciones[posicion];
    // Filtramos solo los registros que realmente tienen un SKU
    let articulosValidos = articulos.filter(a => a.codigo && String(a.codigo).trim() !== "" && String(a.codigo).trim() !== "null");
    let esBloqueada = articulosValidos.some(a => a.bloqueado === "SI");
    
    // Diseño de tarjeta con borde gris si está vacía, verde/rojo si tiene productos
    let claseBorde = articulosValidos.length === 0 ? 'border-secondary bg-light' : (esBloqueada ? 'border-danger bg-light' : 'border-success');
    
    html += `
      <div class="card mb-3 shadow-sm border-0 rounded-3 overflow-hidden border-start border-4 ${claseBorde}"
           data-layout-posicion="${escaparAtributoFrescura_(posicion)}">
        <div class="card-header bg-white d-flex justify-content-between align-items-center py-2 border-bottom-0">
          <h6 class="m-0 font-monospace text-dark fw-bold">📍 POSICIÓN: ${posicion}</h6>
          <div class="d-flex gap-1 align-items-center">
            ${esBloqueada ? '<span class="badge bg-danger text-white font-monospace" style="font-size:0.7rem;">🔒 BLQ</span>' : ''}
            ${
              typeof usuarioEsAdmin_ === "function" &&
              usuarioEsAdmin_() &&
              String(nave).toUpperCase() === "ZONA_X" &&
              String(posicion).toUpperCase() === "ZONA_X_DESCARGA" &&
              articulosValidos.length
                ? `<button class="btn btn-sm btn-danger py-0 px-2 fw-bold rounded-pill" onclick="vaciarZonaXAdmin_('${nave}','${pasillo}','${posicion}')">🗑 Vaciar X</button>`
                : ""
            }
            ${articulosValidos.length ? '<button type="button" class="btn btn-sm btn-outline-secondary py-0 px-2 fw-bold rounded-pill t24cp-btn">Copiar</button>' : ''}
            <button class="btn btn-sm btn-outline-primary py-0 px-2 fw-bold rounded-pill" onclick="abrirModalCarga('${nave}', '${pasillo}', '${posicion}')">＋ Agregar</button>
          </div>
        </div>
        <div class="card-body p-2 pt-0">`;
    
    if (articulosValidos.length === 0) {
      html += `<p class="text-muted text-center m-0 py-3 fst-italic small">📦 Celda Libre (Disponible para Carga)</p>`;
    } else {
      // Más de una línea: se ve agrupada con el total de pallets físicos; se despliega para ver cada línea.
      const t24Grupo = articulosValidos.length > 1;
      const t24Clave = encodeURIComponent([nave, pasillo, posicion].join("|"));
      const t24Abierto = !t24Grupo || !!(window.T24_POS_ABIERTAS_ && window.T24_POS_ABIERTAS_[t24Clave]);
      if (t24Grupo) {
        html += t24PosGrupoHtml_(nave, pasillo, posicion, articulosValidos, t24Clave, t24Abierto);
        html += `<div class="t24-pos-detalle ps-2 border-start border-2 ms-2" data-pos-clave="${t24Clave}"${t24Abierto ? "" : ' style="display:none"'}>`;
      }
      articulosValidos.forEach((art, t24Idx) => {
        let markRotulo = (art.rotulo === "SI") ? '<span class="badge bg-warning text-dark me-1">🏷️ ROT</span>' : '';
        let datosJson = JSON.stringify(art).replace(/"/g, '&quot;');

        html += `
            <div class="d-flex align-items-stretch gap-1 mb-1">${t24RotuloChkHtml_(nave, pasillo, posicion, art, t24Idx)}
            <div class="p-2 border rounded bg-white shadow-2xs flex-grow-1" style="min-width:0;">
    <div class="d-flex justify-content-between align-items-start">
      <span class="badge bg-dark font-monospace text-white">${art.codigo}</span>

<div class="d-flex gap-2">

  <button
    class="btn btn-sm text-primary p-0 border-0 fs-5"
    title="Editar producto"
    onclick="abrirModalEditar('${nave}','${pasillo}','${posicion}', '${datosJson}')">

    ✏️
  </button>

  <button
    class="btn btn-sm text-success p-0 border-0 fs-5"
    title="Mover de estiba"
    onclick="abrirModalMoverEstiba('${nave}','${pasillo}','${posicion}', '${datosJson}')">

    ↔️
  </button>

  <button
    class="btn btn-sm text-danger p-0 border-0 fs-5"
    title="Eliminar producto"
    onclick="eliminarRegistroUbicacion('${nave}','${pasillo}','${posicion}', '${datosJson}')">

    🗑️
  </button>


              </div>
            </div>
            <div class="text-dark fw-bold my-1 small text-truncate">${art.descripcion}</div>
            <div class="d-flex justify-content-between text-muted font-monospace mt-1" style="font-size:0.75rem;">
              <span>📅 Vto: <strong>${art.vencimiento || 'S/V'}</strong></span>
              <span>📋 ${art.cantPallets} Plts | ${art.bultos} Blts</span>
            </div>
          </div></div>`;
      });
      if (t24Grupo) html += '</div>';
    }
    html += '</div></div>';
  });
  
  const t24Cont = document.getElementById('contenedor-frescura');
  t24Cont.innerHTML = html;
  t24Cont.querySelectorAll('input[data-indet="1"]').forEach(i => { i.indeterminate = true; });
  if (typeof t24CpMarcar_ === 'function') t24CpMarcar_(nave, pasillo);
}

let calcFrescuraCampoActivo = "";

let calcFrescuraValor = "";

