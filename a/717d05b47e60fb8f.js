
var STOCK_MENU_MAESTRO_MODAL_ =
  null;

var STOCK_MENU_MAESTRO_MODO_ =
  "CREAR";

function stockMenuEscJs_(
  valor
) {

  return String(
    valor === null ||
    valor === undefined
      ? ""
      : valor
  )
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/\r/g, " ")
    .replace(/\n/g, " ");
}

var STOCK_MENU_FILAS = [];

var STOCK_MENU_CATALOGO = [];

var STOCK_MENU_CAMBIOS = {};

var STOCK_MENU_SOLO_BLOQUEADOS = false;

var STOCK_MENU_FILTRO_STOCK = "TODOS";

var STOCK_MENU_INICIALIZADO = false;

var STOCK_MENU_MAESTRO_CACHE_ = {};

function stockMenuConfigurarDeposito_() {
  const select =
    document.getElementById(
      "stockMenuDeposito"
    );

  if (
    !select ||
    !usuarioActivo
  ) {
    return;
  }

  const esAdmin =
    String(
      usuarioActivo.clave || ""
    ).toUpperCase() === "ADMIN";

  if (esAdmin) {
    select.innerHTML =
      '<option value="TODOS">TODOS</option>' +
      '<option value="CAMPANA">CAMPANA</option>' +
      '<option value="ESCOBAR 2">ESCOBAR 2</option>';

    select.value = "TODOS";
    select.disabled = false;

    return;
  }

  const deposito =
    String(
      usuarioActivo.deposito ||
      ""
    ).toUpperCase();

  select.innerHTML =
    '<option value="' +
    stockMenuEsc_(deposito) +
    '">' +
    stockMenuEsc_(deposito) +
    "</option>";

  select.value =
    deposito;

  select.disabled =
    true;
}

// =============================================================================
// BUSCADOR LOCAL DE STOCK POR TEXTO
//
// NO llama Apps Script.
// NO abre Drive.
// NO lee JSON.
//
// Busca directamente sobre STOCK_MENU_CATALOGO,
// que ya fue descargado al entrar al menú.
// =============================================================================

function stockMenuBuscarTextoLocal(
  valor
) {

  const contenedor =
    document.getElementById(
      "stockMenuResultadosTexto"
    );


  if (!contenedor) {
    return;
  }


  const texto =
    stockMenuNormalizarTexto_(
      valor
    );


  contenedor.innerHTML =
    "";


  if (
    texto.length <
    2
  ) {
    return;
  }


  if (
    !Array.isArray(
      STOCK_MENU_CATALOGO
    ) ||
    !STOCK_MENU_CATALOGO.length
  ) {

    contenedor.innerHTML =
      '<div class="list-group-item small text-muted">' +
      'Esperá a que termine de cargar Stock...' +
      '</div>';

    return;
  }


  const palabras =
    texto
      .split(/\s+/)
      .filter(
        function(p) {
          return !!p;
        }
      );


  // =============================================================
  // UN PRODUCTO POR CÓDIGO
  //
  // Si ADMIN ve el mismo código en dos depósitos,
  // no lo repetimos dos veces en las sugerencias.
  // =============================================================

  const mapa =
    {};


  STOCK_MENU_CATALOGO.forEach(
    function(fila) {

      const codigo =
        String(
          fila.codigo ||
          ""
        ).trim();


      if (!codigo) {
        return;
      }


      if (
        !mapa[
          codigo
        ]
      ) {

        mapa[
          codigo
        ] = {

          codigo:
            codigo,

          descripcion:
            String(
              fila.descripcion ||
              ""
            ).trim(),

          depositos:
            {}

        };
      }


      const deposito =
        String(
          fila.deposito ||
          ""
        ).trim();


      if (deposito) {

        mapa[
          codigo
        ].depositos[
          deposito
        ] = true;
      }

    }
  );


  const encontrados =
    [];


  Object.keys(
    mapa
  ).forEach(
    function(codigo) {

      const item =
        mapa[
          codigo
        ];


      const codigoNorm =
        stockMenuNormalizarTexto_(
          item.codigo
        );


      const descripcionNorm =
        stockMenuNormalizarTexto_(
          item.descripcion
        );


      const completo =
        codigoNorm +
        " " +
        descripcionNorm;


      // Todas las palabras deben aparecer.
      // Ej:
      // "brahma chop"
      // exige BRAHMA + CHOP.

      const coincide =
        palabras.every(
          function(palabra) {

            return (
              completo.indexOf(
                palabra
              ) >= 0
            );
          }
        );


      if (!coincide) {
        return;
      }


      let puntaje =
        0;


      if (
        codigoNorm ===
        texto
      ) {
        puntaje +=
          1000;
      }


      if (
        descripcionNorm ===
        texto
      ) {
        puntaje +=
          900;
      }


      if (
        descripcionNorm.indexOf(
          texto
        ) === 0
      ) {

        puntaje +=
          700;

      } else if (
        descripcionNorm.indexOf(
          texto
        ) >= 0
      ) {

        puntaje +=
          500;
      }


      palabras.forEach(
        function(palabra) {

          if (
            descripcionNorm.indexOf(
              palabra
            ) >= 0
          ) {
            puntaje +=
              20;
          }

        }
      );


      encontrados.push({

        codigo:
          item.codigo,

        descripcion:
          item.descripcion,

        depositos:
          Object.keys(
            item.depositos
          ),

        puntaje:
          puntaje

      });

    }
  );


  encontrados.sort(
    function(a, b) {

      if (
        b.puntaje !==
        a.puntaje
      ) {

        return (
          b.puntaje -
          a.puntaje
        );
      }


      return String(
        a.descripcion ||
        ""
      ).localeCompare(
        String(
          b.descripcion ||
          ""
        )
      );
    }
  );


  const mostrar =
    encontrados.slice(
      0,
      15
    );


  if (
    !mostrar.length
  ) {

    contenedor.innerHTML =
      '<div class="list-group-item small text-muted">' +
      'Sin coincidencias en el Stock actual.' +
      '</div>';

    return;
  }


  mostrar.forEach(
    function(item) {

      const boton =
        document.createElement(
          "button"
        );


      boton.type =
        "button";


      boton.className =
        "list-group-item " +
        "list-group-item-action " +
        "py-2 text-start";


      const titulo =
        document.createElement(
          "div"
        );


      titulo.className =
        "fw-bold";


      titulo.textContent =
        item.codigo +
        " · " +
        item.descripcion;


      boton.appendChild(
        titulo
      );


      if (
        item.depositos.length
      ) {

        const detalle =
          document.createElement(
            "div"
          );


        detalle.className =
          "small text-muted";


        detalle.textContent =
          item.depositos.join(
            " · "
          );


        boton.appendChild(
          detalle
        );
      }


      boton.onclick =
        function() {

          stockMenuAgregarCodigoDesdeTexto_(
            item.codigo
          );

        };


      contenedor.appendChild(
        boton
      );

    }
  );
}

// =============================================================================
// SELECCIONAR UNA SUGERENCIA
//
// Agrega el código al buscador existente.
// Si ya había otros códigos, LOS CONSERVA.
// =============================================================================

function stockMenuAgregarCodigoDesdeTexto_(
  codigo
) {

  const inputCodigos =
    document.getElementById(
      "stockMenuCodigos"
    );


  const inputTexto =
    document.getElementById(
      "stockMenuBuscarTexto"
    );


  const resultados =
    document.getElementById(
      "stockMenuResultadosTexto"
    );


  if (!inputCodigos) {
    return;
  }


  const actuales =
    String(
      inputCodigos.value ||
      ""
    )
      .split(/[\s,;]+/)
      .map(
        function(v) {
          return v.trim();
        }
      )
      .filter(
        function(v) {
          return !!v;
        }
      );


  if (
    actuales.indexOf(
      String(codigo)
    ) < 0
  ) {

    actuales.push(
      String(codigo)
    );
  }


  inputCodigos.value =
    actuales.join(
      ", "
    );


  if (inputTexto) {

    inputTexto.value =
      "";
  }


  if (resultados) {

    resultados.innerHTML =
      "";
  }


  // Ejecuta el buscador normal.
  // Conserva la capacidad de consultar varios códigos.

  stockMenuBuscar(
    false
  );
}

// =============================================================================
// NORMALIZAR TEXTO
//
// Ignora:
// - mayúsculas/minúsculas
// - acentos
// - guiones
// - guiones bajos
// - signos
// =============================================================================

function stockMenuNormalizarTexto_(
  valor
) {

  return String(
    valor === null ||
    valor === undefined
      ? ""
      : valor
  )
    .trim()
    .toUpperCase()
    .normalize(
      "NFD"
    )
    .replace(
      /[̀-ͯ]/g,
      ""
    )
    .replace(
      /[^A-Z0-9]+/g,
      " "
    )
    .replace(
      /\s+/g,
      " "
    )
    .trim();
}

function stockMenuCategoriaFila_(fila){const codigo=String(fila&&fila.codigo||"").trim(),p=STOCK_MENU_MAESTRO_CACHE_&&STOCK_MENU_MAESTRO_CACHE_[codigo]?STOCK_MENU_MAESTRO_CACHE_[codigo]:{};return String(p.inventario||p.categoria||"").trim();}

function stockMenuCargarCategorias_(){const sel=document.getElementById("stockMenuCategoria");if(!sel)return;const actual=String(sel.value||"TODAS"),mapa={};let haySin=false;(STOCK_MENU_CATALOGO||[]).forEach(function(fila){const c=stockMenuCategoriaFila_(fila);if(c)mapa[c]=true;else haySin=true;});const categorias=Object.keys(mapa).sort(function(a,b){return a.localeCompare(b,"es",{numeric:true,sensitivity:"base"});});sel.innerHTML='<option value="TODAS">TODAS</option>'+categorias.map(function(c){return'<option value="'+stockMenuEsc_(c)+'">'+stockMenuEsc_(c)+'</option>';}).join("")+(haySin?'<option value="__SIN_CATEGORIA__">SIN CATEGORÍA</option>':"");if(Array.from(sel.options).some(function(o){return o.value===actual;}))sel.value=actual;else sel.value="TODAS";}

function stockMenuActualizarBotonesStock_(){const todos=document.getElementById("stockMenuFiltroTodos"),con=document.getElementById("stockMenuFiltroConStock"),sin=document.getElementById("stockMenuFiltroSinStock");if(todos)todos.className="btn "+(STOCK_MENU_FILTRO_STOCK==="TODOS"?"btn-dark":"btn-outline-dark");if(con)con.className="btn "+(STOCK_MENU_FILTRO_STOCK==="CON_STOCK"?"btn-success":"btn-outline-success");if(sin)sin.className="btn "+(STOCK_MENU_FILTRO_STOCK==="SIN_STOCK"?"btn-secondary":"btn-outline-secondary");}

function stockMenuSetFiltroStock_(modo){STOCK_MENU_FILTRO_STOCK=String(modo||"TODOS").toUpperCase();stockMenuActualizarBotonesStock_();stockMenuAplicarFiltrosLocales_();}

function stockMenuBuscar(soloBloqueados,forzarServidor){STOCK_MENU_SOLO_BLOQUEADOS=soloBloqueados===true;if(forzarServidor!==true&&Array.isArray(STOCK_MENU_CATALOGO)&&STOCK_MENU_CATALOGO.length){stockMenuCargarCategorias_();stockMenuAplicarFiltrosLocales_();return;}stockMenuEstado_(forzarServidor===true?"Actualizando base de stock...":"Cargando base de stock por primera vez...","info");stockMenuBloquear_(true);google.script.run.withSuccessHandler(function(res){stockMenuBloquear_(false);if(!res||res.status!=="OK"){stockMenuEstado_(res&&res.message?res.message:"No hubo respuesta.","danger");return;}STOCK_MENU_CATALOGO=Array.isArray(res.filas)?res.filas.slice():[];if(res.maestro&&typeof res.maestro==="object"){STOCK_MENU_MAESTRO_CACHE_=res.maestro;}stockMenuCargarCategorias_();stockMenuActualizarBotonesStock_();stockMenuAplicarFiltrosLocales_();}).withFailureHandler(function(error){stockMenuBloquear_(false);stockMenuEstado_("Error consultando stock: "+(error&&error.message?error.message:error),"danger");}).stockMenuConsultar({deposito:"TODOS",codigos:"",soloBloqueados:false,clavePerfil:usuarioActivo?usuarioActivo.clave:"",perfil:usuarioActivo||{}});}

function stockMenuAplicarFiltrosLocales_(){const depEl=document.getElementById("stockMenuDeposito"),codEl=document.getElementById("stockMenuCodigos"),catEl=document.getElementById("stockMenuCategoria");const deposito=depEl?String(depEl.value||"TODOS").trim().toUpperCase():"TODOS",categoria=catEl?String(catEl.value||"TODAS").trim():"TODAS",mapaCodigos={};String(codEl?codEl.value:"").split(/[\s,;]+/).forEach(function(codigo){codigo=String(codigo||"").trim().replace(/\.0+$/,"");if(codigo)mapaCodigos[codigo]=true;});const filtrarCodigos=Object.keys(mapaCodigos).length>0;STOCK_MENU_FILAS=(STOCK_MENU_CATALOGO||[]).filter(function(fila){if(deposito!=="TODOS"&&String(fila.deposito||"").trim().toUpperCase()!==deposito)return false;if(filtrarCodigos&&!mapaCodigos[String(fila.codigo||"").trim()])return false;const catFila=stockMenuCategoriaFila_(fila);if(categoria==="__SIN_CATEGORIA__"&&catFila)return false;if(categoria!=="TODAS"&&categoria!=="__SIN_CATEGORIA__"&&catFila!==categoria)return false;const stock=Number(fila.stock)||0;if(STOCK_MENU_FILTRO_STOCK==="CON_STOCK"&&stock<=0)return false;if(STOCK_MENU_FILTRO_STOCK==="SIN_STOCK"&&Math.abs(stock)>0.0000001)return false;if(STOCK_MENU_SOLO_BLOQUEADOS&&Math.abs(Number(fila.stockBloqueado)||0)<0.0000001&&Math.abs(Number(fila.stockCalidad)||0)<0.0000001)return false;return true;});stockMenuRenderResumen_(stockMenuResumenLocal_(STOCK_MENU_FILAS));stockMenuRenderTabla_();stockMenuEstado_(STOCK_MENU_FILAS.length?(STOCK_MENU_SOLO_BLOQUEADOS?"Mostrando códigos con stock SAP no libre.":"Stock cargado correctamente."):"No se encontraron registros.",STOCK_MENU_FILAS.length?"success":"warning");}

function stockMenuResumenLocal_(filas){let stock=0,stockSap=0,bloqueado=0;const sinMaestro={};(filas||[]).forEach(function(fila){stock+=Number(fila.stock)||0;stockSap+=Number(fila.stockSap)||0;bloqueado+=(Number(fila.stockBloqueado)||0)+(Number(fila.stockCalidad)||0);if(!fila.existeMaestro)sinMaestro[String(fila.codigo||"")]=true;});return{registros:(filas||[]).length,stock:stock,stockSap:stockSap,bloqueado:bloqueado,sinMaestro:Object.keys(sinMaestro).length};}

function stockMenuRenderResumen_(resumen) {
  const cont =
    document.getElementById(
      "stockMenuResumen"
    );

  cont.classList.remove(
    "d-none"
  );

  cont.innerHTML =
    stockMenuCard_(
      STOCK_MENU_SOLO_BLOQUEADOS
        ? "Códigos bloqueados"
        : "Registros",
      resumen.registros || 0,
      ""
    ) +

    stockMenuCard_(
      "Stock operativo",
      resumen.stock || 0,
      ""
    ) +

    stockMenuCard_(
      "Stock SAP original",
      resumen.stockSap || 0,
      ""
    ) +

stockMenuCard_(
  "Total restringido SAP",
  resumen.bloqueado || 0,
  "text-danger"
) +

stockMenuCard_(
  "Sin maestro",
  resumen.sinMaestro || 0,
  Number(resumen.sinMaestro || 0) > 0
    ? "text-warning"
    : "text-success"
);
}

function stockMenuCard_(titulo, valor, clase) {
  return (
    '<div class="stock-card">' +
      "<small>" +
        stockMenuEsc_(titulo) +
      "</small>" +

      '<strong class="' +
        (clase || "") +
      '">' +
        stockMenuNumeroTexto_(valor) +
      "</strong>" +
    "</div>"
  );
}

function stockMenuRenderTabla_() {
  const cont =
    document.getElementById(
      "stockMenuTabla"
    );

  if (
    !STOCK_MENU_FILAS.length
  ) {
    cont.innerHTML = "";
    return;
  }

  let html =
    '<div class="stock-tabla border rounded">' +

    '<table class="table table-sm table-hover align-middle mb-0">' +

    "<thead><tr>" +

    "<th>Depósito</th>" +
    "<th>Código</th>" +
    "<th>Descripción</th>" +
    "<th>Producto</th>" +

    '<th class="text-end">Stock editable</th>' +

    '<th class="text-end">SAP original</th>' +
    '<th class="text-end">Libre</th>' +
    '<th class="text-end">Bloqueado</th>' +
    '<th class="text-end">Calidad</th>' +
    '<th class="text-end">Devoluciones</th>' +
    '<th class="text-end">Traslado</th>' +

    "<th>Almacenes SAP</th>" +
    "<th>Fecha proceso</th>" +

    "</tr></thead><tbody>";

  STOCK_MENU_FILAS.forEach(
    function(fila) {
      const cambio =
        STOCK_MENU_CAMBIOS[
          fila.clave
        ];

      const valor =
        cambio
          ? cambio.nuevoStock
          : fila.stock;

      html +=
        '<tr id="stockFila_' +
          stockMenuId_(
            fila.clave
          ) +
        '"' +

        (
          cambio
            ? ' class="stock-editado"'
            : ""
        ) +

        ">" +

        '<td class="fw-bold">' +
          stockMenuEsc_(
            fila.deposito
          ) +
        "</td>" +

        '<td class="fw-bold">' +
          stockMenuEsc_(
            fila.codigo
          ) +
        "</td>" +

        "<td>" +
          stockMenuEsc_(
            fila.descripcion
          ) +
        "</td>" +

        "<td>" +
          (
            fila.existeMaestro
              ? (
                  '<button type="button" ' +
                  'class="btn btn-outline-primary btn-sm text-nowrap" ' +
                  'onclick="stockMenuMaestroEditar(\'' +
                  stockMenuEsc_(fila.codigo) +
                  '\')">' +
                  "✏️ Modificar" +
                  "</button>"
                )
              : (
                  '<button type="button" ' +
                  'class="btn btn-warning btn-sm fw-bold text-nowrap" ' +
                  'onclick="stockMenuMaestroCrear(\'' +
                  stockMenuEsc_(fila.codigo) +
                  '\',\'' +
                  stockMenuEscJs_(fila.descripcion) +
                  '\')">' +
                  "➕ Crear producto" +
                  "</button>"
                )
          ) +
        "</td>" +

        '<td class="text-end">' +

          '<input type="number"' +
            ' min="0"' +
            ' step="any"' +
            ' class="form-control form-control-sm stock-input ms-auto"' +

            ' data-clave="' +
              stockMenuEsc_(
                fila.clave
              ) +
            '"' +

            ' data-codigo="' +
              stockMenuEsc_(
                fila.codigo
              ) +
            '"' +

            ' data-deposito="' +
              stockMenuEsc_(
                fila.deposito
              ) +
            '"' +

            ' data-original="' +
              stockMenuEsc_(
                fila.stock
              ) +
            '"' +

            ' value="' +
              stockMenuEsc_(
                valor
              ) +
            '"' +

            ' oninput="stockMenuCambiar(this)">' +

        "</td>" +

        '<td class="text-end">' +
          stockMenuNumeroTexto_(
            fila.stockSap
          ) +
        "</td>" +

        '<td class="text-end">' +
          stockMenuNumeroTexto_(
            fila.stockLibre
          ) +
        "</td>" +

        '<td class="text-end fw-bold ' +

          (
            Number(
              fila.stockBloqueado
            ) !== 0
              ? "text-danger"
              : ""
          ) +

        '">' +

          stockMenuNumeroTexto_(
            fila.stockBloqueado
          ) +

        "</td>" +

        '<td class="text-end">' +
          stockMenuNumeroTexto_(
            fila.stockCalidad
          ) +
        "</td>" +

        '<td class="text-end">' +
          stockMenuNumeroTexto_(
            fila.stockDevoluciones
          ) +
        "</td>" +

        '<td class="text-end">' +
          stockMenuNumeroTexto_(
            fila.stockTransTraslado
          ) +
        "</td>" +

        "<td>" +
          stockMenuEsc_(
            fila.almacenes
          ) +
        "</td>" +

        '<td class="text-nowrap">' +
          stockMenuEsc_(
            fila.fechaProceso
          ) +
        "</td>" +

        "</tr>";
    }
  );

  html +=
    "</tbody></table></div>";

  cont.innerHTML =
    html;
}

function stockMenuCambiar(
  input
) {
  const clave =
    input.dataset.clave;

  const original =
    Number(
      input.dataset.original
    );

  const nuevo =
    Number(input.value);

  const fila =
    input.closest("tr");

  if (
    input.value === "" ||
    !isFinite(nuevo) ||
    nuevo < 0
  ) {
    input.classList.add(
      "is-invalid"
    );

    return;
  }

  input.classList.remove(
    "is-invalid"
  );

  if (
    Math.abs(
      nuevo -
      original
    ) < 0.0000001
  ) {
    delete STOCK_MENU_CAMBIOS[
      clave
    ];

    if (fila) {
      fila.classList.remove(
        "stock-editado"
      );
    }

  } else {
    STOCK_MENU_CAMBIOS[
      clave
    ] = {
      clave:
        clave,

      codigo:
        input.dataset.codigo,

      deposito:
        input.dataset.deposito,

      stockAnterior:
        original,

      nuevoStock:
        nuevo
    };

    if (fila) {
      fila.classList.add(
        "stock-editado"
      );
    }
  }

  stockMenuActualizarGuardar_();
}

async function stockMenuGuardarTodo() {
  const cambios =
    Object.keys(
      STOCK_MENU_CAMBIOS
    ).map(function(clave) {
      return STOCK_MENU_CAMBIOS[
        clave
      ];
    });

  if (!cambios.length) {
    stockMenuEstado_(
      "No hay cambios para guardar.",
      "warning"
    );

    return;
  }

  const confirmar =
    (await t24Confirmar(
      "Se guardarán " +
      cambios.length +
      " modificación(es) directamente " +
      "en STOCK_PROCESADO.\n\n" +
      "¿Continuar?"
    ));

  if (!confirmar) {
    return;
  }

  stockMenuEstado_(
    "Guardando todos los cambios...",
    "info"
  );

  stockMenuBloquear_(true);

  google.script.run
    .withSuccessHandler(
      function(res) {
        stockMenuBloquear_(false);

        if (
          !res ||
          res.status === "ERROR"
        ) {
          stockMenuEstado_(
            res && res.message
              ? res.message
              : "No se pudieron guardar.",
            "danger"
          );

          return;
        }
        (res.guardados||[]).forEach(function(item){delete STOCK_MENU_CAMBIOS[item.clave];const fila=(STOCK_MENU_CATALOGO||[]).find(function(f){return String(f.clave||"")===String(item.clave||"");});if(fila){fila.stock=Number(item.stockNuevo)||0;}});
        stockMenuActualizarGuardar_();
        stockMenuAplicarFiltrosLocales_();
        stockMenuEstado_(res.message||"Cambios guardados.",res.status==="OK"?"success":"warning");
      }
    )
    .withFailureHandler(
      function(error) {
        stockMenuBloquear_(false);

        stockMenuEstado_(
          "Error guardando cambios: " +
          (
            error &&
            error.message
              ? error.message
              : error
          ),
          "danger"
        );
      }
    )
    .stockMenuGuardarCambios({
      cambios:
        cambios,

      usuario:
        usuarioActivo
          ? usuarioActivo.nombre
          : "SIN USUARIO",

      clavePerfil:
        usuarioActivo
          ? usuarioActivo.clave
          : "",

      perfil:
        usuarioActivo || {},

      deposito:
        document.getElementById(
          "stockMenuDeposito"
        ).value || "TODOS"
    });
}

function stockMenuLimpiar(){document.getElementById("stockMenuCodigos").value="";const texto=document.getElementById("stockMenuBuscarTexto"),resultados=document.getElementById("stockMenuResultadosTexto"),categoria=document.getElementById("stockMenuCategoria");if(texto)texto.value="";if(resultados)resultados.innerHTML="";if(categoria)categoria.value="TODAS";STOCK_MENU_FILTRO_STOCK="TODOS";STOCK_MENU_SOLO_BLOQUEADOS=false;stockMenuActualizarBotonesStock_();stockMenuConfigurarDeposito_();stockMenuBuscar(false);}

function stockMenuActualizarGuardar_() {
  const cantidad =
    Object.keys(
      STOCK_MENU_CAMBIOS
    ).length;

  const boton =
    document.getElementById(
      "stockMenuBtnGuardar"
    );

  const texto =
    document.getElementById(
      "stockMenuCantidadCambios"
    );

  if (texto) {
    texto.textContent =
      cantidad;
  }

  if (boton) {
    boton.disabled =
      cantidad === 0;
  }
}

function stockMenuBloquear_(
  bloquear
) {
  [
    "stockMenuBtnBuscar",
    "stockMenuBtnBloqueados"
  ].forEach(function(id) {
    const elemento =
      document.getElementById(id);

    if (elemento) {
      elemento.disabled =
        bloquear;
    }
  });

  const guardar =
    document.getElementById(
      "stockMenuBtnGuardar"
    );

  if (guardar) {
    guardar.disabled =
      bloquear ||
      Object.keys(
        STOCK_MENU_CAMBIOS
      ).length === 0;
  }
}

function stockMenuEstado_(
  mensaje,
  tipo
) {
  const elemento =
    document.getElementById(
      "stockMenuEstado"
    );

  elemento.className =
    "alert alert-" +
    (tipo || "light") +
    " border small";

  elemento.textContent =
    mensaje || "";

  elemento.classList.remove(
    "d-none"
  );
}

function stockMenuNumeroTexto_(
  valor
) {
  return Number(
    valor || 0
  ).toLocaleString(
    "es-AR",
    {
      maximumFractionDigits: 3
    }
  );
}

function stockMenuEsc_(valor) {
  return String(
    valor === null ||
    valor === undefined
      ? ""
      : valor
  )
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function stockMenuId_(valor) {
  return String(valor || "")
    .replace(
      /[^a-zA-Z0-9_-]/g,
      "_"
    );
}

