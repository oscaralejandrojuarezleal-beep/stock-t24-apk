
var LA_CARGANDO_ = false;

var LA_DATOS_ = null;

// ============================================================
// SESIÓN
// ============================================================

function layoutAdminSesion_() {

  return (
    typeof t24ContextoSesionDispositivo_
    === "function"
  )
    ? t24ContextoSesionDispositivo_()
    : null;
}

// ============================================================
// INICIALIZAR
// ============================================================

function layoutAdminInicializar() {

  var dep =
    document.getElementById(
      "laDeposito"
    );

  if (
    dep &&
    typeof obtenerDepositoActivo
    === "function"
  ) {

    var actual =
      obtenerDepositoActivo();

    if (
      actual === "CAMPANA" ||
      actual === "ESCOBAR 2"
    ) {
      dep.value =
        actual;
    }
  }

  layoutAdminCargar_(
    "inicio"
  );
}

// ============================================================
// ESTADO
// ============================================================

function layoutAdminSetEstado_(
  msg,
  tipo
) {

  var el =
    document.getElementById(
      "laEstado"
    );

  if (!el) {
    return;
  }

  el.className =
    "small mb-3 " +
    (
      tipo === "error"
        ? "text-danger"
        :
      tipo === "ok"
        ? "text-success"
        :
        "text-muted"
    );

  el.textContent =
    msg || "";
}

function layoutAdminAplicarPasillo_() {
  LA_CARGANDO_ = false;
  layoutAdminCargar_("pasillo");
}

async function layoutAdminEnviarPdf_(){const dep=String((document.getElementById("laDeposito")||{}).value||"").trim();const btn=document.getElementById("btnLayoutEnviarPdf");if(dep!=="CAMPANA"&&dep!=="ESCOBAR 2"){layoutAdminSetEstado_("Elegí CAMPANA o ESCOBAR 2.","error");return;}if(!(await t24Confirmar("¿Enviar el Layout PDF de "+dep+" a los destinatarios configurados?")))return;if(btn){btn.disabled=true;btn.innerText="⏳ Enviando...";}layoutAdminSetEstado_("Generando y enviando Layout PDF...","");google.script.run.withSuccessHandler(function(res){if(btn){btn.disabled=false;btn.innerText="📧 Enviar Layout";}if(!res||res.status!=="OK"){layoutAdminSetEstado_(res&&res.message?res.message:"No se pudo enviar el Layout.","error");return;}layoutAdminSetEstado_(res.message||"Layout enviado correctamente.","ok");}).withFailureHandler(function(err){if(btn){btn.disabled=false;btn.innerText="📧 Enviar Layout";}layoutAdminSetEstado_("Error enviando Layout: "+(err&&err.message?err.message:err),"error");}).layoutPdfEnviarAutomaticoApp({deposito:dep});}

// ============================================================
// CARGAR JSON
// ============================================================

function layoutAdminCargar_(origen) {

  if (LA_CARGANDO_) {
    return;
  }

  var dep =
    document.getElementById(
      "laDeposito"
    );

  var nave =
    document.getElementById(
      "laNave"
    );

  var pas =
    document.getElementById(
      "laPasillo"
    );

  if (!dep) {
    return;
  }

  var req = {

    sesion:
      layoutAdminSesion_(),

    deposito:
      dep.value,

    nave:
      origen === "deposito"
        ? ""
        :
        (
          nave
            ? nave.value
            : ""
        ),

    pasillo:
      (
        origen === "deposito" ||
        origen === "nave"
      )
        ? ""
        :
        (
          pas
            ? pas.value
            : ""
        )
  };


  LA_CARGANDO_ =
    true;

  layoutAdminSetEstado_(
    "Cargando mapa JSON...",
    ""
  );


  google.script.run

    .withSuccessHandler(
      function(res) {

        LA_CARGANDO_ =
          false;

        if (
          !res ||
          !res.ok
        ) {

          layoutAdminSetEstado_(
            (
              res &&
              res.mensaje
            ) ||
            "No se pudo cargar.",
            "error"
          );

          return;
        }

        LA_DATOS_ =
          res;

        layoutAdminRender_(
          res
        );

        layoutAdminSetEstado_(
          "JSON cargado. Revisión " +
          (
            res.revision ||
            0
          ) +
          ".",
          "ok"
        );
      }
    )

    .withFailureHandler(
      function(err) {

        LA_CARGANDO_ =
          false;

        layoutAdminSetEstado_(
          err &&
          err.message
            ? err.message
            : String(err),
          "error"
        );
      }
    )

    .layoutAdminObtenerApp(
      req
    );
}

// ============================================================
// RENDER
// ============================================================

function layoutAdminRender_(res) {

  var nave =
    document.getElementById(
      "laNave"
    );

  var pas =
    document.getElementById(
      "laPasillo"
    );

  if (
    !nave ||
    !pas
  ) {
    return;
  }


  nave.innerHTML =
    (
      res.naves || []
    )
      .map(
        function(v) {

          return (
            '<option value="' +
            layoutAdminEsc_(v) +
            '">' +
            layoutAdminEsc_(v) +
            '</option>'
          );
        }
      )
      .join("");

  nave.value =
    String(
      res.nave || ""
    );


  pas.innerHTML =
    (
      res.pasillos || []
    )
      .map(
        function(v) {

          return (
            '<option value="' +
            layoutAdminEsc_(v) +
            '">' +
            layoutAdminEsc_(v) +
            '</option>'
          );
        }
      )
      .join("");

  pas.value =
    String(
      res.pasillo || ""
    );


  var pos =
    res.posiciones ||
    [];


  var refs =
    pos
      .map(
        function(p) {

          return (
            '<option value="' +
            layoutAdminEsc_(
              p.posicion
            ) +
            '">' +
            layoutAdminEsc_(
              p.posicion
            ) +
            '</option>'
          );
        }
      )
      .join("");


  [
    "laReferencia",
    "laReferenciaIntervalo"
  ]
    .forEach(
      function(id) {

        var el =
          document.getElementById(
            id
          );

        if (el) {
          el.innerHTML =
            refs;
        }
      }
    );


  var body =
    document.getElementById(
      "laBody"
    );


  if (body) {

    body.innerHTML =
      pos
        .map(
          function(p) {

            var estado =
              p.habilitada
                ?
                (
                  p.ocupada
                    ? "Ocupada"
                    : "Libre"
                )
                :
                "Deshabilitada";


            var cont =
              p.ocupada
                ?
                (
                  p.registros +
                  " reg." +
                  (
                    p.resumenContenido &&
                    p.resumenContenido[0]
                      ?
                      " · " +
                      layoutAdminEsc_(
                        p.resumenContenido[0]
                          .codigo
                      )
                      :
                      ""
                  )
                )
                :
                "—";


            var nom =
              layoutAdminEsc_(
                p.posicion
              );


            var borrarDisabled =
              p.ocupada
                ? " disabled"
                : "";


            var renDisabled =
              p.ocupada
                ? " disabled"
                : "";


            return (
              '<tr>' +

              '<td class="fw-bold">' +
              layoutAdminEsc_(
                p.orden
              ) +
              '</td>' +

              '<td>' +
              '<span class="fw-bold">' +
              nom +
              '</span>' +
              '</td>' +

              '<td>' +
              layoutAdminEsc_(
                estado
              ) +
              '</td>' +

              '<td class="small">' +
              cont +
              '</td>' +

              '<td class="text-nowrap">' +

              '<button class="btn btn-outline-secondary btn-sm me-1" title="Subir" onclick="layoutAdminMoverPaso_(\'' +
              nom +
              '\',\'ARRIBA\')">' +
              '↑' +
              '</button>' +

              '<button class="btn btn-outline-secondary btn-sm me-1" title="Bajar" onclick="layoutAdminMoverPaso_(\'' +
              nom +
              '\',\'ABAJO\')">' +
              '↓' +
              '</button>' +

              '<button class="btn btn-outline-primary btn-sm me-1" onclick="layoutAdminMover_(\'' +
              nom +
              '\')">' +
              'Mover' +
              '</button>' +

              '<button class="btn btn-outline-dark btn-sm me-1"' +
              renDisabled +
              ' onclick="layoutAdminRenombrar_(\'' +
              nom +
              '\')">' +
              'Renombrar' +
              '</button>' +

              '<button class="btn btn-outline-warning btn-sm me-1" onclick="layoutAdminHabilitar_(\'' +
              nom +
              '\',' +
              (!p.habilitada) +
              ')">' +
              (
                p.habilitada
                  ? "Deshab."
                  : "Habilitar"
              ) +
              '</button>' +

              '<button class="btn btn-outline-danger btn-sm"' +
              borrarDisabled +
              ' onclick="layoutAdminEliminar_(\'' +
              nom +
              '\')">' +
              'Eliminar' +
              '</button>' +

              '</td>' +

              '</tr>'
            );
          }
        )
        .join("");
  }


  var resumen =
    document.getElementById(
      "laResumen"
    );


  if (resumen) {

    var ocupadas =
      pos
        .filter(
          function(p) {
            return p.ocupada;
          }
        )
        .length;


    resumen.textContent =
      pos.length +
      " posiciones · " +
      ocupadas +
      " ocupadas · " +
      (
        pos.length -
        ocupadas
      ) +
      " libres";
  }
}

// ============================================================
// REQ BASE
// ============================================================

function layoutAdminBaseReq_() {

  return {

    sesion:
      layoutAdminSesion_(),

    deposito:
      document
        .getElementById(
          "laDeposito"
        )
        .value,

    nave:
      document
        .getElementById(
          "laNave"
        )
        .value,

    pasillo:
      document
        .getElementById(
          "laPasillo"
        )
        .value
  };
}

// ============================================================
// CREAR POSICIÓN
// ============================================================

function layoutAdminCrearPosicion_() {

  var req =
    layoutAdminBaseReq_();

  req.posicion =
    String(
      document
        .getElementById(
          "laNuevaPos"
        )
        .value ||
      ""
    ).trim();

  req.relacion =
    document
      .getElementById(
        "laRelacion"
      )
      .value;

  req.referencia =
    document
      .getElementById(
        "laReferencia"
      )
      .value;


  if (!req.posicion) {

    return alert(
      "Escribí la nueva posición."
    );
  }


  layoutAdminEjecutar_(
    "layoutAdminCrearPosicionApp",
    req
  );
}

// ============================================================
// CREAR INTERVALO
// ============================================================

async function layoutAdminCrearIntervalo_() {

  var req =
    layoutAdminBaseReq_();


  req.desde =
    String(
      document
        .getElementById(
          "laDesde"
        )
        .value ||
      ""
    ).trim();


  req.hasta =
    String(
      document
        .getElementById(
          "laHasta"
        )
        .value ||
      ""
    ).trim();


  req.relacion =
    document
      .getElementById(
        "laRelacionIntervalo"
      )
      .value;


  req.referencia =
    document
      .getElementById(
        "laReferenciaIntervalo"
      )
      .value;


  if (
    !req.desde ||
    !req.hasta
  ) {

    return alert(
      "Completá desde y hasta."
    );
  }


  if (
    !(await t24Confirmar(
      "¿Crear el intervalo " +
      req.desde +
      " a " +
      req.hasta +
      "?"
    ))
  ) {
    return;
  }


  layoutAdminEjecutar_(
    "layoutAdminCrearIntervaloApp",
    req
  );
}

// ============================================================
// SUBIR / BAJAR
// ============================================================

function layoutAdminMoverPaso_(
  pos,
  direccion
) {

  var req =
    layoutAdminBaseReq_();

  req.posicion =
    pos;

  req.direccion =
    direccion;

  layoutAdminEjecutar_(
    "layoutAdminMoverUnPasoApp",
    req
  );
}

// ============================================================
// MOVER
// ============================================================

async function layoutAdminMover_(pos) {

  if (!LA_DATOS_) {
    return;
  }


  var ref =
    (await t24Pedir(
      "Mover " +
      pos +
      " respecto de qué posición?",
      ""
    ));


  if (!ref) {
    return;
  }


  var rel =
    (await t24Pedir(
      "Escribí ANTES o DESPUES",
      "DESPUES"
    ));


  if (!rel) {
    return;
  }


  rel =
    String(rel)
      .trim()
      .toUpperCase();


  if (
    rel !== "ANTES" &&
    rel !== "DESPUES"
  ) {

    return alert(
      "Usá ANTES o DESPUES."
    );
  }


  var req =
    layoutAdminBaseReq_();

  req.posicion =
    pos;

  req.referencia =
    ref;

  req.relacion =
    rel;


  layoutAdminEjecutar_(
    "layoutAdminMoverPosicionApp",
    req
  );
}

// ============================================================
// RENOMBRAR
// ============================================================

async function layoutAdminRenombrar_(pos) {

  var nuevo =
    (await t24Pedir(
      "Nuevo nombre para " +
      pos +
      ":",
      pos
    ));


  if (
    !nuevo ||
    String(nuevo)
      .trim()
      .toUpperCase()
    ===
    String(pos)
      .toUpperCase()
  ) {
    return;
  }


  var req =
    layoutAdminBaseReq_();

  req.posicion =
    pos;

  req.nuevoNombre =
    nuevo;


  layoutAdminEjecutar_(
    "layoutAdminRenombrarPosicionApp",
    req
  );
}

// ============================================================
// HABILITAR
// ============================================================

function layoutAdminHabilitar_(
  pos,
  habilitar
) {

  var req =
    layoutAdminBaseReq_();

  req.posicion =
    pos;

  req.habilitada =
    habilitar;


  layoutAdminEjecutar_(
    "layoutAdminCambiarHabilitadaApp",
    req
  );
}

// ============================================================
// ELIMINAR POSICIÓN FÍSICA
// ============================================================

async function layoutAdminEliminar_(pos) {

  if (
    !(await t24Confirmar(
      "Eliminar " +
      pos +
      " del MAPA FÍSICO JSON?\n\n" +
      "Esto NO es vaciar Frescura. " +
      "Sólo se permite si la posición está libre."
    ))
  ) {
    return;
  }


  var req =
    layoutAdminBaseReq_();


  req.posicion =
    pos;


  layoutAdminEjecutar_(
    "layoutAdminEliminarPosicionApp",
    req
  );
}

// ============================================================
// EJECUTAR
// ============================================================

function layoutAdminEjecutar_(
  funcion,
  req
) {

  if (LA_CARGANDO_) {
    return;
  }


  LA_CARGANDO_ =
    true;


  layoutAdminSetEstado_(
    "Guardando cambio estructural...",
    ""
  );


  var runner =
    google.script.run

      .withSuccessHandler(
        function(res) {

          LA_CARGANDO_ =
            false;


          if (
            !res ||
            !res.ok
          ) {

            layoutAdminSetEstado_(
              (
                res &&
                res.mensaje
              ) ||
              "No se pudo guardar.",
              "error"
            );

            return;
          }


          layoutAdminSetEstado_(
            res.mensaje ||
            "Guardado.",
            "ok"
          );


          layoutAdminCargar_(
            "pasillo"
          );
        }
      )

      .withFailureHandler(
        function(err) {

          LA_CARGANDO_ =
            false;

          layoutAdminSetEstado_(
            err &&
            err.message
              ? err.message
              : String(err),
            "error"
          );
        }
      );


  runner[funcion](
    req
  );
}

// ============================================================
// ESCAPAR HTML
// ============================================================

function layoutAdminEsc_(v) {

  return String(
    v == null
      ? ""
      : v
  )
    .replace(
      /&/g,
      "&amp;"
    )
    .replace(
      /</g,
      "&lt;"
    )
    .replace(
      />/g,
      "&gt;"
    )
    .replace(
      /"/g,
      "&quot;"
    )
    .replace(
      /'/g,
      "&#39;"
    );
}

