
// frescura-layout-modificar-posicion — funciones de frescura-layout (origen: Frescura). Sin cambios de lógica.
/**
 * NUEVA FUNCIÓN DE RUTA: Abre el modal rellenando los campos con la info actual para modificar
 */
function abrirModalEditar(nave, pasillo, posicion, artJson) {
  // Parseamos el string de vuelta a objeto de JavaScript
  let art = JSON.parse(artJson);
  
  // Limpiamos el formulario por las dudas
  document.getElementById('formNuevaCarga').reset();
  const botonGuardarLayoutEditar_ = document.querySelector('#formNuevaCarga button[type="submit"]');
  if (botonGuardarLayoutEditar_) { botonGuardarLayoutEditar_.disabled = false; botonGuardarLayoutEditar_.textContent = '💾 SOBREESCRIBIR UBICACIÓN'; }
document.getElementById("chkVencimientoLibre").checked = false;
  document.getElementById('lblAvisoMaestro').innerHTML = "";
  
  // Seteamos las coordenadas e índices ocultos
  document.getElementById('formNave').value = nave;
document.getElementById('formPasillo').value = pasillo;
document.getElementById('formPosicion').value = posicion;
document.getElementById('formFilaFrescura').value = art.filaFrescura || "";
document.getElementById('formIdLocalLayout').value = art.idLocalLayout || "";
document.getElementById('formIdLineaLayout').value = art.idLineaLayout || "";
document.getElementById('formModoLayout').value = "EDITAR";
document.getElementById('formCantPorPalletBase').value = art.cantPorPallet || 0;
document.getElementById('formCategoria').value = art.categoria || "LATAS";
  
  // Cargamos los datos reales del producto en los inputs del formulario
  document.getElementById('modalTitulo').innerText = `Modificar SKU ${art.codigo} en Pos. ${posicion}`;
  document.getElementById('txtCodigo').value = art.codigo;
  document.getElementById('txtCodigo').dataset.codigoSeleccionado = String(art.codigo || "");
  document.getElementById('txtDescripcion').value = art.descripcion;
  cerrarBuscadorDescripcionMaestro_(true);
  let vto = art.vencimiento || "";

if (vto) {

  vto = String(vto).trim();

  // Si viene guardado como yyyy-mm-dd
  if (vto.indexOf("-") > -1) {

    let partes = vto.split("-");

    if (partes.length === 3) {
      vto =
        partes[2].slice(-2) + "/" +
        partes[1] + "/" +
        partes[0].slice(-2);
    }
  }
}

document.getElementById('txtVencimiento').value = vto;
const loteActual =
  String(
    art.lote || ""
  ).trim();

document
  .getElementById(
    "chkTieneLote"
  )
  .checked =
    loteActual !== "";

document
  .getElementById(
    "txtLote"
  )
  .value =
    loteActual;

alternarCampoLoteLayout_();
document.getElementById('txtCantPallets').value =
  art.cantPallets === null || art.cantPallets === undefined ? "" : art.cantPallets;

document.getElementById('txtBultosSueltos').value =
  art.bultos === null || art.bultos === undefined ? "" : art.bultos;
  
  // Seteamos los switches de estado
  document.getElementById('chkRotulo').checked = (art.rotulo === "SI");
  document.getElementById('chkBloqueado').checked = (art.bloqueado === "SI");
  
  // Forzamos el recálculo visual de bultos totales en el cartel negro
  calcularBultosTotales();
  
  // Mostramos el modal en la pantalla del celular
  modalInstancia.show();
}

function formatearFechaManualFrescura(input) {
  let v =
    String(input.value || "")
      .replace(/\D/g, "")
      .slice(0, 6);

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
    v.slice(4, 6);
}

function alternarCampoLoteLayout_() {
  const chk =
    document.getElementById(
      "chkTieneLote"
    );

  const zona =
    document.getElementById(
      "zonaLoteLayout"
    );

  const input =
    document.getElementById(
      "txtLote"
    );

  const activo =
    !!(
      chk &&
      chk.checked
    );

  if (zona) {
    zona.classList.toggle(
      "d-none",
      !activo
    );
  }

  if (input) {
    input.disabled =
      !activo;

    if (!activo) {
      input.value = "";
    }
  }
}

// DISPARADOR DE MODAL
  function abrirModalCarga(
  nave,
  pasillo,
  posicion
) {
  document
    .getElementById(
      "formNuevaCarga"
    )
    .reset();
  const botonGuardarLayoutAlta_ = document.querySelector('#formNuevaCarga button[type="submit"]');
  if (botonGuardarLayoutAlta_) { botonGuardarLayoutAlta_.disabled = false; botonGuardarLayoutAlta_.textContent = '💾 SOBREESCRIBIR UBICACIÓN'; }

  document
    .getElementById(
      "chkVencimientoLibre"
    )
    .checked = false;

  document
    .getElementById(
      "chkTieneLote"
    )
    .checked = false;

  document
    .getElementById(
      "txtLote"
    )
    .value = "";

  alternarCampoLoteLayout_();

  document
    .getElementById(
      "txtCodigo"
    )
    .dataset
    .codigoSeleccionado = "";

  cerrarBuscadorDescripcionMaestro_(
    true
  );

  document
    .getElementById(
      "formFilaFrescura"
    )
    .value = "";

  document
    .getElementById(
      "formIdLocalLayout"
    )
    .value = "";

  document
    .getElementById(
      "formIdLineaLayout"
    )
    .value = "";

  document
    .getElementById(
      "formModoLayout"
    )
    .value =
      "ALTA";

  document
    .getElementById(
      "txtCantPallets"
    )
    .value = "";

  document
    .getElementById(
      "txtBultosSueltos"
    )
    .value = "";

  document
    .getElementById(
      "formCantPorPalletBase"
    )
    .value = "0";

  document
    .getElementById(
      "lblAvisoMaestro"
    )
    .innerHTML = "";

  document
    .getElementById(
      "formNave"
    )
    .value = nave;

  document
    .getElementById(
      "formPasillo"
    )
    .value = pasillo;

  document
    .getElementById(
      "formPosicion"
    )
    .value = posicion;

  document
    .getElementById(
      "modalTitulo"
    )
    .innerText =
      "Cargar en Posición: " +
      posicion;

  document
    .getElementById(
      "lblCalculoBultos"
    )
    .innerText =
      "TOTAL BULTOS: 0";

  modalInstancia.show();
}

function crearIdLocalLayoutCliente_() {
  return "LOCAL_" + Date.now() + "_" + Math.random().toString(36).substring(2, 8);
}

function crearIdLineaLayoutCliente_() {
  try {
    if (
      window.crypto &&
      typeof window.crypto.randomUUID ===
        "function"
    ) {
      return (
        "LAY_" +
        window.crypto
          .randomUUID()
          .replace(
            /-/g,
            ""
          )
          .toUpperCase()
      );
    }


    if (
      window.crypto &&
      typeof window.crypto.getRandomValues ===
        "function"
    ) {
      const bytes =
        new Uint8Array(
          16
        );

      window.crypto
        .getRandomValues(
          bytes
        );

      return (
        "LAY_" +
        Array.from(
          bytes,
          function(b) {
            return b
              .toString(16)
              .padStart(
                2,
                "0"
              );
          }
        )
          .join("")
          .toUpperCase()
      );
    }

  } catch (e) {
  }


  return (
    "LAY_" +
    (
      Date.now()
        .toString(16) +
      Math.random()
        .toString(16)
        .slice(2) +
      Math.random()
        .toString(16)
        .slice(2)
    )
      .toUpperCase()
  );
}

function numeroFechaFrescuraCliente_(v) {
  if (
    v === null ||
    v === undefined ||
    v === ""
  ) {
    return 0;
  }

  if (typeof v === "number") {
    return isNaN(v)
      ? 0
      : v;
  }

  let txt =
    String(v).trim();

  if (!txt) {
    return 0;
  }

  if (
    txt.indexOf(",") >= 0 &&
    txt.indexOf(".") >= 0
  ) {
    txt =
      txt
        .replace(/\./g, "")
        .replace(",", ".");

  } else if (
    txt.indexOf(",") >= 0
  ) {
    txt =
      txt.replace(",", ".");
  }

  const n =
    Number(txt);

  return isNaN(n)
    ? 0
    : n;
}

function fechaFrescuraCliente_(v) {
  v =
    String(v || "")
      .trim();

  if (!v) {
    return null;
  }

  let m =
    v.match(
      /^(\d{4})-(\d{1,2})-(\d{1,2})$/
    );

  if (m) {
    const anio =
      Number(m[1]);

    const mes =
      Number(m[2]);

    const dia =
      Number(m[3]);

    const f =
      new Date(
        anio,
        mes - 1,
        dia
      );

    if (
      f.getFullYear() !== anio ||
      f.getMonth() !== mes - 1 ||
      f.getDate() !== dia
    ) {
      return null;
    }

    f.setHours(
      0,
      0,
      0,
      0
    );

    return f;
  }

  m =
    v.match(
      /^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/
    );

  if (m) {
    const dia =
      Number(m[1]);

    const mes =
      Number(m[2]);

    let anio =
      Number(m[3]);

    if (anio < 100) {
      anio += 2000;
    }

    const f =
      new Date(
        anio,
        mes - 1,
        dia
      );

    if (
      f.getFullYear() !== anio ||
      f.getMonth() !== mes - 1 ||
      f.getDate() !== dia
    ) {
      return null;
    }

    f.setHours(
      0,
      0,
      0,
      0
    );

    return f;
  }

  return null;
}

function formatoFechaFrescuraCliente_(
  fecha
) {
  if (
    !(fecha instanceof Date) ||
    isNaN(fecha.getTime())
  ) {
    return "";
  }

  return [
    String(
      fecha.getDate()
    ).padStart(
      2,
      "0"
    ),

    String(
      fecha.getMonth() + 1
    ).padStart(
      2,
      "0"
    ),

    fecha.getFullYear()
  ].join("/");
}

async function validarFechaCargaFrescura_(
  codigo,
  vencimientoIso,
  permitirVencimientoLibre,
  opciones
) {
  opciones = opciones || {};
  if (!vencimientoIso) {
    return {
      ok: true,
      aceptaFechaCritica: false,
      forzarBloqueado: false
    };
  }

  const vto =
    fechaFrescuraCliente_(
      vencimientoIso
    );

  if (!vto) {
    alert(
      "Vencimiento inválido. Usá DD/MM/AA, por ejemplo 15/06/26."
    );

    return {
      ok: false
    };
  }

  const base =
    leerBaseMaestroLocalFrescura_();

  const art =
    base[
      String(
        codigo ||
        ""
      ).trim()
    ] ||
    null;

  /*
   * Para un SKU inexistente todavía
   * no existe vida útil.
   */
  if (!art) {
    return {
      ok: true,
      aceptaFechaCritica: false,
      forzarBloqueado: false
    };
  }

  const hoy =
    new Date();

  hoy.setHours(
    0,
    0,
    0,
    0
  );

  const vidaUtil =
    numeroFechaFrescuraCliente_(
      art.vidaUtil
    );

  const frescuraCD =
    numeroFechaFrescuraCliente_(
      art.frescuraCD
    );

  if (
  vidaUtil > 0 &&
  permitirVencimientoLibre !== true
) {
    const maximo =
      new Date(hoy);

    maximo.setDate(
      maximo.getDate() +
      vidaUtil
    );

    if (
      vto.getTime() >
      maximo.getTime()
    ) {
      alert(
        "❌ FECHA IMPOSIBLE PARA ESTE PRODUCTO\n\n" +
        "SKU: " +
        codigo +
        "\n" +
        "Vida útil: " +
        vidaUtil +
        " días\n" +
        "Fecha máxima admitida hoy: " +
        formatoFechaFrescuraCliente_(
          maximo
        ) +
        "\n" +
        "Fecha ingresada: " +
        formatoFechaFrescuraCliente_(
          vto
        ) +
        "\n\nNo se guardó la carga. Revisá el vencimiento."
      );

      return {
        ok: false
      };
    }
  }

  let motivo = "";
  let fechaBloqueo = null;
  let fechaWaiver = null;

  if (
    vto.getTime() <
    hoy.getTime()
  ) {
    motivo =
      "VENCIDO";

  } else if (
    vidaUtil > 0 &&
    frescuraCD > 0
  ) {
    const produccion =
      new Date(vto);

    produccion.setDate(
      produccion.getDate() -
      vidaUtil
    );

    fechaBloqueo =
      new Date(
        produccion
      );

    fechaBloqueo.setDate(
      fechaBloqueo.getDate() +
      frescuraCD
    );

    fechaBloqueo.setHours(
      0,
      0,
      0,
      0
    );

    const claveVto =
      normalizarVencimientoLayoutCliente_(
        vencimientoIso
      );

    const waiverIso =
      art.waivers &&
      art.waivers[
        claveVto
      ];

    fechaWaiver =
      fechaFrescuraCliente_(
        waiverIso
      );

    if (fechaWaiver) {
      if (
        hoy.getTime() >
        fechaWaiver.getTime()
      ) {
        motivo =
          "WAIVER VENCIDO";
      }

    } else if (
      hoy.getTime() >=
      fechaBloqueo.getTime()
    ) {
      motivo =
        "BLOQUEADO CD";
    }
  }

  if (!motivo) {
    return {
      ok: true,
      aceptaFechaCritica: false,
      forzarBloqueado: false
    };
  }

  let detalle =
    "⚠️ PRODUCTO " +
    motivo +
    "\n\n" +
    "SKU: " +
    codigo +
    "\n" +
    "Vencimiento: " +
    formatoFechaFrescuraCliente_(
      vto
    );

  if (fechaBloqueo) {
    detalle +=
      "\nBloqueo CD: " +
      formatoFechaFrescuraCliente_(
        fechaBloqueo
      );
  }

  if (fechaWaiver) {
    detalle +=
      "\nWaiver hasta: " +
      formatoFechaFrescuraCliente_(
        fechaWaiver
      );
  }

  if (opciones.quiereDesbloquear === true) {
    detalle +=
      "\n\n🔓 Desmarcaste BLOQUEADO. Si el waiver ya está aprobado o lo autorizaron, podés desbloquearlo igual." +
      "\nQueda registrado con tu usuario y el bloqueo automático no lo vuelve a bloquear." +
      "\n\n¿Desbloquear y guardar?";
    if (!(await t24Confirmar(detalle))) {
      return { ok: false };
    }
    return { ok: true, aceptaFechaCritica: true, forzarBloqueado: false, desbloqueoManual: true, motivo: motivo };
  }

  detalle +=
    "\n\nSi continuás, la posición quedará marcada automáticamente como BLOQUEADA." +
    "\n\n¿Guardar igualmente?";

  if (!(await t24Confirmar(detalle))) {
    return {
      ok: false
    };
  }

  return {
    ok: true,
    aceptaFechaCritica: true,
    forzarBloqueado: true,
    motivo: motivo
  };
}

// ENVÍO DE FORMULARIO DE ALTA / REEMPLAZO
async function guardarFormulario() {

  let nave = document.getElementById('formNave').value;
  let pasillo = document.getElementById('formPasillo').value;
  let deposito = depositoFrescuraActivo();

  // ==========================
  // CÓDIGO SOLO NUMÉRICO
  // ==========================
  let codigoRaw = document.getElementById('txtCodigo').value || "";
  let codigo = String(codigoRaw).replace(/\D/g, "").trim();

  if (!codigo) {
    alert("Ingresá un código numérico o buscá el producto con la lupa.");
    document.getElementById('txtCodigo').focus();
    return;
  }

  // ==========================
  // FECHA VENCIMIENTO
  // Permite vacío
  // Permite dd/mm/aa o dd/mm/aaaa
  // ==========================
  let venc = String(document.getElementById('txtVencimiento').value || "").trim();

  if (venc) {
    let p = venc.split("/");

    if (p.length === 3) {
      let dd = p[0].padStart(2, "0");
      let mm = p[1].padStart(2, "0");
      let yy = String(p[2]).trim();

      if (yy.length === 2) {
        yy = "20" + yy;
      }

      venc = yy + "-" + mm + "-" + dd;
    }
  }
const tieneLote =
  document.getElementById(
    "chkTieneLote"
  ) &&
  document.getElementById(
    "chkTieneLote"
  ).checked === true;

const lote =
  tieneLote
    ? String(
        document.getElementById(
          "txtLote"
        )?.value ||
        ""
      ).trim()
    : "";

if (
  tieneLote &&
  !lote
) {
  alert(
    "Marcaste ¿Tiene lote? pero no escribiste el lote."
  );

  document.getElementById(
    "txtLote"
  )?.focus();

  return;
}
  // ==========================
  // ==========================
// CAMPOS NUMÉRICOS OPCIONALES CON CALCULADORA
// Si están vacíos, se mandan vacíos
// Permite + - * / ( )
// ==========================
let cantPorPalletRaw = String(document.getElementById('formCantPorPalletBase').value || "").trim();
let palletsRaw = String(document.getElementById('txtCantPallets').value || "").trim();
let bultosRaw = String(document.getElementById('txtBultosSueltos').value || "").trim();

cantPorPalletRaw = cantPorPalletRaw.replace(",", ".");

let cantPorPallet = cantPorPalletRaw === "" ? 0 : Number(cantPorPalletRaw);

if (isNaN(cantPorPallet)) {
  alert("Cant. por pallet debe ser numérico.");
  return;
}

let resPallets = resolverCampoCalculadoraFrescura_(palletsRaw, true);
let resBultos = resolverCampoCalculadoraFrescura_(bultosRaw, true);

if (!resPallets.ok) {
  alert("Pallets: " + resPallets.message);
  return;
}

if (!resBultos.ok) {
  alert("Bultos: " + resBultos.message);
  return;
}

let cantPallets = resPallets.vacio ? "" : resPallets.valor;
let bultos = resBultos.vacio ? "" : resBultos.valor;

// Dejo el resultado limpio en pantalla antes de guardar.
document.getElementById('txtCantPallets').value =
  cantPallets === "" ? "" : String(cantPallets);

document.getElementById('txtBultosSueltos').value =
  bultos === "" ? "" : String(bultos);

  // Para cálculo visual/local usamos 0 si vino vacío
  let palletsCalc = cantPallets === "" ? 0 : Number(cantPallets);
  let bultosCalc = bultos === "" ? 0 : Number(bultos);

  let datos = {
  deposito: deposito,
  nave: nave,
  pasillo: pasillo,
  posicion: document.getElementById('formPosicion').value,
  filaFrescura: document.getElementById('formFilaFrescura').value,
  idLocalLayout: document.getElementById('formIdLocalLayout').value,
  idLineaLayout: document.getElementById('formIdLineaLayout').value,
  modoLayout: document.getElementById('formModoLayout').value,
  codigo: codigo,
    descripcion: document.getElementById('txtDescripcion').value,
 vencimiento: venc,
 tieneLote: tieneLote,
 lote: lote,
    // numéricos
    cantPorPallet: cantPorPallet,
    cantPallets: cantPallets,
    bultos: bultos,

    categoria: document.getElementById('formCategoria').value,
    rotulo: document.getElementById('chkRotulo').checked ? "SI" : "",
    bloqueado: document.getElementById('chkBloqueado').checked ? "SI" : ""
  };
  const permitirVencimientoLibre =
  document.getElementById(
    "chkVencimientoLibre"
  ).checked === true;

datos.permitirVencimientoLibre =
  permitirVencimientoLibre;

const validacionFecha =
  await validarFechaCargaFrescura_(
    codigo,
    venc,
    permitirVencimientoLibre,
    { quiereDesbloquear: datos.bloqueado !== "SI" && datos.modoLayout === "EDITAR" }
  );

if (
  !validacionFecha ||
  validacionFecha.ok !==
    true
) {
  return;
}

datos.aceptaFechaCritica =
  validacionFecha
    .aceptaFechaCritica ===
  true;

if (validacionFecha.desbloqueoManual === true) {
  datos.desbloqueoManual = true;
  try {
    const u = window.usuarioActivo;
    datos.usuarioDesbloqueo = (u && typeof u === "object") ? String(u.usuario || u.nombre || u.login || "") : String(u || "");
  } catch (eU) {}
}

if (
  validacionFecha
    .forzarBloqueado ===
  true
) {
  document
    .getElementById(
      "chkBloqueado"
    )
    .checked = true;

  datos.bloqueado =
    "SI"; datos.bloqueoPorFecha = true; /* 30/11/2026: el servidor lo marca como bloqueo automático */
}

if (
  datos.modoLayout ===
    "EDITAR" &&
  !datos.idLineaLayout &&
  !datos.filaFrescura &&
  !datos.idLocalLayout
) {
  alert(
    "La línea perdió su identidad. Recargá el Layout antes de editarla."
  );
  return;
}

 let btn =
  document.querySelector(
    "#formNuevaCarga button[type='submit']"
  );

if (btn) {
  btn.innerHTML =
    "⏳ Guardando...";

  btn.disabled =
    true;
}


/*
 * IMPORTANTE:
 * Toda línea nueva nace con sus
 * identidades ANTES de hablar
 * con Google.
 *
 * idLineaLayout:
 * identidad definitiva del stock.
 *
 * idLocalLayout:
 * identidad de la operación offline.
 */
if (
  datos.modoLayout ===
    "ALTA" &&
  !datos.filaFrescura
) {

  if (
    !datos.idLocalLayout
  ) {
    datos.idLocalLayout =
      crearIdLocalLayoutCliente_();
  }


  if (
    !datos.idLineaLayout
  ) {
    datos.idLineaLayout =
      crearIdLineaLayoutCliente_();
  }


  const campoIdLocal =
    document.getElementById(
      "formIdLocalLayout"
    );

  if (campoIdLocal) {
    campoIdLocal.value =
      datos.idLocalLayout;
  }


  const campoIdLinea =
    document.getElementById(
      "formIdLineaLayout"
    );

  if (campoIdLinea) {
    campoIdLinea.value =
      datos.idLineaLayout;
  }
}

try {

  /*
   * 1. OPERACIÓN DURABLE LOCAL.
   * Desde acá ya no se pierde aunque
   * se corte Internet.
   */
  await window.guardarPendienteLocal(
    "GUARDAR_POSICION",
    datos
  );

  /*
   * 2. CAMBIO VISUAL INMEDIATO.
   */
layoutAplicarGuardadoLocalRapido_(
  datos
);

  if (btn) {
    btn.innerHTML =
      "💾 SOBREESCRIBIR UBICACIÓN";

    btn.disabled =
      false;
  }

  modalInstancia.hide();

  mostrarPosiciones(
    nave,
    pasillo
  );

  /*
   * 3. Google queda detrás.
   * El usuario ya terminó.
   */
  if (
    typeof estaOperativoOnline ===
      "function" &&
    estaOperativoOnline() &&
    typeof programarSincronizacionAutomaticaOffline_ ===
      "function"
  ) {
    programarSincronizacionAutomaticaOffline_(
      150
    );
  }

} catch (e) {

  console.error(
    "No se pudo guardar localmente el layout:",
    e
  );

  if (btn) {
    btn.innerHTML =
      "💾 SOBREESCRIBIR UBICACIÓN";

    btn.disabled =
      false;
  }

  alert(
    "❌ No pude guardar la operación localmente: " +
    (
      e &&
      e.message
        ? e.message
        : e
    )
  );
}
}

function normalizarVencimientoLayoutCliente_(v) {
  v = String(v || "").trim();
  if (!v) return "";

  if (/^\d{4}-\d{1,2}-\d{1,2}/.test(v)) {
    const p = v.substring(0, 10).split("-");
    return p[0] + "-" + p[1].padStart(2, "0") + "-" + p[2].padStart(2, "0");
  }

  const m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
  if (m) {
    let anio = Number(m[3]);
    if (anio < 100) anio = 2000 + anio;

    return [
      anio,
      String(m[2]).padStart(2, "0"),
      String(m[1]).padStart(2, "0")
    ].join("-");
  }

  return v.toUpperCase();
}

function esMismoItemLayoutCliente_(art, datos) {
  art = art || {};
  
  const idLineaArt =
    String(
      art.idLineaLayout || ""
    ).trim();

  const idLineaDatos =
    String(
      datos.idLineaLayout || ""
    ).trim();

  if (
    idLineaArt &&
    idLineaDatos
  ) {
    return (
      idLineaArt ===
      idLineaDatos
    );
  }

  if (
    idLineaArt ||
    idLineaDatos
  ) {
    return false;
  }
  datos = datos || {};

  const idArt = String(art.idLocalLayout || "").trim();
  const idDatos = String(datos.idLocalLayout || "").trim();

  if (idArt && idDatos) {
    return idArt === idDatos;
  }

  const filaArt = String(art.filaFrescura || "").trim();
  const filaDatos = String(datos.filaFrescura || "").trim();

  if (filaArt && filaDatos) {
    return filaArt === filaDatos;
  }

  // Si uno tiene ID/fila y el otro no, NO usamos fallback,
  // para no borrar duplicados por error.
  if (idArt || idDatos || filaArt || filaDatos) {
    return false;
  }

  // Sin identidad no consideramos que sea la misma línea.
  // Código y vencimiento pueden repetirse legítimamente.
  return false;
}

// ELIMINACIÓN SEGURA BASADA EN COORDENADAS COINCIDENTES
async function vaciarZonaXAdmin_(nave,pasillo,posicion){
  if(typeof usuarioEsAdmin_!=="function"||!usuarioEsAdmin_()){
    alert("⛔ Esta acción es exclusiva del ADMIN.");
    return;
  }

  if(
    String(nave||"").trim().toUpperCase()!=="ZONA_X"||
    String(posicion||"").trim().toUpperCase()!=="ZONA_X_DESCARGA"
  ){
    alert("⛔ Esta acción sólo puede utilizarse en Zona X.");
    return;
  }

  const articulos=
    dbLayout&&
    dbLayout[nave]&&
    dbLayout[nave][pasillo]&&
    Array.isArray(dbLayout[nave][pasillo][posicion])
      ? dbLayout[nave][pasillo][posicion].filter(function(a){
          return a&&String(a.codigo||"").trim();
        })
      : [];

  if(!articulos.length){
    alert("✅ Zona X ya está vacía.");
    return;
  }

  const totalBultos=articulos.reduce(function(t,a){
    return t+Number(
      a.totalBultos!==undefined
        ? a.totalBultos
        : a.total_bultos!==undefined
          ? a.total_bultos
          : 0
    );
  },0);

  if(!(await t24Confirmar(
    "⚠️ VACIAR ZONA X\n\n"+
    "Se eliminarán "+articulos.length+" líneas.\n"+
    "Total aproximado: "+totalBultos+" bultos.\n\n"+
    "La posición ZONA_X_DESCARGA seguirá existiendo.\n\n"+
    "¿Continuar?"
  ))){
    return;
  }

  const deposito=depositoFrescuraActivo();

  try{
    for(let i=0;i<articulos.length;i++){
      const art=articulos[i]||{};

      await window.guardarPendienteLocal(
        "ELIMINAR_POSICION",
        {
          deposito:deposito,
          nave:nave,
          pasillo:pasillo,
          posicion:posicion,
          codigo:String(art.codigo||"").trim(),
          filaFrescura:
  art.filaFrescura ||
  art.fila_json ||
  "",
          idLocalLayout:art.idLocalLayout||"",
          idLineaLayout:art.idLineaLayout||"",
          vencimiento:String(art.vencimiento||"").trim()
        }
      );
    }

    dbLayout[nave][pasillo][posicion]=[];

    if(typeof guardarLayoutLocalDeposito==="function"){
      await guardarLayoutLocalDeposito(
        dbLayout,
        deposito
      );
    }

    mostrarPosiciones(
      nave,
      pasillo
    );

    if(typeof actualizarContadorPendientes==="function"){
      await actualizarContadorPendientes();
    }

    if(typeof programarSincronizacionAutomaticaOffline_==="function"){
      programarSincronizacionAutomaticaOffline_(
        100
      );
    }

    alert(
      "✅ Zona X vaciada localmente.\n\n"+
      articulos.length+
      " líneas quedaron enviándose al servidor."
    );

  }catch(e){
    console.error(
      "Error vaciando Zona X:",
      e
    );

    alert(
      "❌ No pude vaciar Zona X: "+
      (e&&e.message?e.message:e)
    );
  }
}

async function eliminarRegistroUbicacion(
  nave,
  pasillo,
  posicion,
  artJson
) {

  let art = {};

  try {
    art =
      typeof artJson === "string"
        ? JSON.parse(artJson)
        : (artJson || {});
  } catch (e) {
    alert(
      "No pude leer los datos exactos de la línea a borrar."
    );
    return;
  }


  const codigoSKU =
    String(
      art.codigo || ""
    ).trim();

  const vencimiento =
    String(
      art.vencimiento || ""
    ).trim();


  if (!codigoSKU) {
    alert(
      "No se encontró el código de la línea."
    );
    return;
  }


  const textoVto =
    vencimiento
      ? " | Vto: " + vencimiento
      : "";


  if (
    !(await t24Confirmar(
      `⚠️ ¿Liberar ubicación del SKU ${codigoSKU}${textoVto}?`
    ))
  ) {
    return;
  }


  const deposito =
    depositoFrescuraActivo();


  const payload = {
    deposito: deposito,
    nave: nave,
    pasillo: pasillo,
    posicion: posicion,
    codigo: codigoSKU,
filaFrescura:
  art.filaFrescura ||
  art.fila_json ||
  "",
    idLocalLayout:
      art.idLocalLayout || "",
    idLineaLayout:
      art.idLineaLayout || "",
    vencimiento: vencimiento
  };


  /*
   * 1. GUARDAR COMO PENDIENTE LOCAL
   */
  try {

    await window.guardarPendienteLocal(
      "ELIMINAR_POSICION",
      payload
    );

  } catch (errorPendiente) {

    console.error(
      errorPendiente
    );

    alert(
      "No se pudo guardar la eliminación como pendiente."
    );

    return;
  }


  /*
   * 2. QUITAR SOLO EL SKU DE LA COPIA LOCAL.
   * LA POSICIÓN FÍSICA SE MANTIENE.
   */
  if (
    dbLayout[nave] &&
    dbLayout[nave][pasillo] &&
    Array.isArray(
      dbLayout[nave][pasillo][
        posicion
      ]
    )
  ) {

    dbLayout[nave][pasillo][
      posicion
    ] =
      dbLayout[nave][pasillo][
        posicion
      ].filter(
        function(item) {

          return !esMismoItemLayoutCliente_(
            item,
            payload
          );
        }
      );
  }


  /*
   * 3. GUARDAR FOTO LOCAL
   */
  try {

    if (
      typeof guardarLayoutLocalDeposito ===
      "function"
    ) {

      await guardarLayoutLocalDeposito(
        dbLayout,
        deposito
      );

    } else if (
      typeof guardarLayoutLocal ===
      "function"
    ) {

      await guardarLayoutLocal(
        dbLayout
      );
    }

  } catch (errorLocal) {

    console.warn(
      "La eliminación quedó pendiente, pero no se pudo guardar la copia local:",
      errorLocal
    );
  }


  /*
   * 4. REFRESCAR SOLO ESTA VISTA
   */
  mostrarPosiciones(
    nave,
    pasillo
  );


  /*
   * 5. ACTUALIZAR CONTADOR
   */
  if (
    typeof actualizarContadorPendientes ===
    "function"
  ) {

    Promise.resolve(
      actualizarContadorPendientes()
    ).catch(
      function() {}
    );
  }


  /*
   * 6. PROGRAMAR SINCRONIZACIÓN.
   * SI SE HACEN MÁS CAMBIOS,
   * EL TIMER SE VUELVE A CORRER.
   */
  if (
    typeof programarSincronizacionAutomaticaOffline_ ===
    "function"
  ) {

    programarSincronizacionAutomaticaOffline_(
      800
    );
  }
}

