
// stock-maestro-productos — funciones de stock (origen: Stock_Menu). Sin cambios de lógica.
function stockMenuMaestroModal_(){const el=document.getElementById("stockMenuModalMaestro");if(!el)throw new Error("No existe stockMenuModalMaestro.");if(el.parentElement!==document.body)document.body.appendChild(el);if(!STOCK_MENU_MAESTRO_MODAL_)STOCK_MENU_MAESTRO_MODAL_=bootstrap.Modal.getOrCreateInstance(el,{backdrop:"static",keyboard:true});return STOCK_MENU_MAESTRO_MODAL_;}

function stockMenuMaestroNuevoManual() {

  STOCK_MENU_MAESTRO_MODO_ =
    "CREAR_MANUAL";

  stockMenuMaestroLimpiar_();


  const inputCodigo =
    document.getElementById(
      "stockMaestroCodigo"
    );


  inputCodigo.readOnly =
    false;

  inputCodigo.value =
    "";


  document.getElementById(
    "stockMenuMaestroTitulo"
  ).textContent =
    "➕ Nuevo producto";


  document.getElementById(
    "stockMenuMaestroSubtitulo"
  ).textContent =
    "Alta manual en Maestro de Productos";


  document.getElementById(
    "stockMenuMaestroSimilarBox"
  ).classList.remove(
    "d-none"
  );


  stockMenuMaestroModal_()
    .show();


  setTimeout(
    function() {

      inputCodigo.focus();

    },
    250
  );
}

function stockMenuMaestroCrear(
  codigo,
  descripcion
) {

  STOCK_MENU_MAESTRO_MODO_ =
    "CREAR";

  stockMenuMaestroLimpiar_();


  const inputCodigo =
    document.getElementById(
      "stockMaestroCodigo"
    );


  inputCodigo.value =
    codigo || "";

  inputCodigo.readOnly =
    true;


  document.getElementById(
    "stockMaestroDescripcion"
  ).value =
    descripcion || "";


  document.getElementById(
    "stockMenuMaestroTitulo"
  ).textContent =
    "➕ Crear producto";


  document.getElementById(
    "stockMenuMaestroSubtitulo"
  ).textContent =
    "Código detectado en STOCK pero inexistente en Maestro";


  document.getElementById(
    "stockMenuMaestroSimilarBox"
  ).classList.remove(
    "d-none"
  );


  stockMenuMaestroModal_()
    .show();
}

function stockMenuMaestroEditar(codigo){STOCK_MENU_MAESTRO_MODO_="EDITAR";stockMenuMaestroLimpiar_();codigo=String(codigo||"").trim();document.getElementById("stockMaestroCodigo").readOnly=true;document.getElementById("stockMenuMaestroTitulo").textContent="✏️ Modificar producto";document.getElementById("stockMenuMaestroSubtitulo").textContent="Código "+codigo;document.getElementById("stockMenuMaestroSimilarBox").classList.add("d-none");stockMenuMaestroModal_().show();const cache=STOCK_MENU_MAESTRO_CACHE_&&STOCK_MENU_MAESTRO_CACHE_[codigo];if(cache){stockMenuMaestroCargarProducto_(Object.assign({},cache,{codigo:codigo}));document.getElementById("stockMaestroCodigo").readOnly=true;stockMenuMaestroEstado_("Producto cargado.","success");return;}stockMenuMaestroEstado_("Cargando producto...","info");google.script.run.withSuccessHandler(function(res){if(!res||res.status!=="OK"||!res.encontrado){stockMenuMaestroEstado_(res&&res.message?res.message:"No se encontró el producto.","danger");return;}if(res.producto){STOCK_MENU_MAESTRO_CACHE_[codigo]=Object.assign({},res.producto,{codigo:codigo});}stockMenuMaestroCargarProducto_(res.producto);document.getElementById("stockMaestroCodigo").readOnly=true;stockMenuMaestroEstado_("Producto cargado.","success");}).withFailureHandler(function(error){stockMenuMaestroEstado_("Error cargando producto: "+(error&&error.message?error.message:error),"danger");}).obtenerProductoMaestroCompletoJson(codigo);}

function stockMenuMaestroBuscarSimilar() {

  const texto =
    document.getElementById(
      "stockMenuMaestroCodigoSimilar"
    ).value.trim();


  const contenedor =
    document.getElementById(
      "stockMenuMaestroResultadosSimilar"
    );


  contenedor.innerHTML =
    "";


  if (
    !texto ||
    texto.length < 2
  ) {

    stockMenuMaestroEstado_(
      "Escribí al menos 2 caracteres para buscar.",
      "warning"
    );

    return;
  }


  stockMenuMaestroEstado_(
    "Buscando productos similares...",
    "info"
  );


  contenedor.innerHTML =
    '<div class="text-muted small">' +
    'Buscando...' +
    '</div>';


  google.script.run
    .withSuccessHandler(
      function(res) {

        contenedor.innerHTML =
          "";


        if (
          !res ||
          res.status !== "OK"
        ) {

          stockMenuMaestroEstado_(
            res && res.message
              ? res.message
              : "No se pudo buscar en el maestro.",
            "danger"
          );

          return;
        }


        const resultados =
          res.resultados ||
          [];


        if (
          resultados.length === 0
        ) {

          contenedor.innerHTML =
            '<div class="alert alert-warning py-2 mb-0">' +
            'No se encontraron productos similares.' +
            '</div>';


          stockMenuMaestroEstado_(
            "Sin coincidencias para: " +
            texto,
            "warning"
          );

          return;
        }


        stockMenuMaestroRenderResultadosSimilar_(
          resultados
        );


        stockMenuMaestroEstado_(
          resultados.length +
          " coincidencia(s) encontrada(s).",
          "success"
        );
      }
    )
    .withFailureHandler(
      function(error) {

        contenedor.innerHTML =
          "";


        stockMenuMaestroEstado_(
          "Error buscando productos: " +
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
    .buscarProductosMaestroJson(
      texto,
      20
    );
}

function stockMenuMaestroRenderResultadosSimilar_(
  resultados
) {

  const contenedor =
    document.getElementById(
      "stockMenuMaestroResultadosSimilar"
    );


  contenedor.innerHTML =
    "";


  const lista =
    document.createElement(
      "div"
    );


  lista.className =
    "list-group";


  resultados.forEach(
    function(item) {

      const fila =
        document.createElement(
          "div"
        );


      fila.className =
        "list-group-item " +
        "d-flex justify-content-between " +
        "align-items-center gap-3";


      const informacion =
        document.createElement(
          "div"
        );


      informacion.className =
        "flex-grow-1";


      const titulo =
        document.createElement(
          "div"
        );


      titulo.className =
        "fw-bold";


      titulo.textContent =
        item.codigo +
        " · " +
        (
          item.descripcion ||
          "SIN DESCRIPCIÓN"
        );


      informacion.appendChild(
        titulo
      );


      const detalle =
        document.createElement(
          "div"
        );


      detalle.className =
        "small text-muted";


      const partes =
        [];


      if (
        item.inventario
      ) {

        partes.push(
          item.inventario
        );
      }


      if (
        item.subCategoria
      ) {

        partes.push(
          item.subCategoria
        );
      }


      if (
        item.negocio
      ) {

        partes.push(
          item.negocio
        );
      }


      if (
        item.cantP !== null &&
        item.cantP !== undefined &&
        item.cantP !== ""
      ) {

        partes.push(
          "Cant/Pallet: " +
          item.cantP
        );
      }


      detalle.textContent =
        partes.join(
          " · "
        );


      informacion.appendChild(
        detalle
      );


      const boton =
        document.createElement(
          "button"
        );


      boton.type =
        "button";


      boton.className =
        "btn btn-sm btn-primary text-nowrap";


      boton.textContent =
        "Usar como base";


      boton.onclick =
        function() {

          stockMenuMaestroUsarSimilar(
            item.codigo
          );
        };


      fila.appendChild(
        informacion
      );


      fila.appendChild(
        boton
      );


      lista.appendChild(
        fila
      );
    }
  );


  contenedor.appendChild(
    lista
  );
}

function stockMenuMaestroUsarSimilar(
  codigoSimilar
) {

  const inputCodigoNuevo =
    document.getElementById(
      "stockMaestroCodigo"
    );


  const codigoNuevo =
    inputCodigoNuevo.value;


  const estabaBloqueado =
    inputCodigoNuevo.readOnly;


  stockMenuMaestroEstado_(
    "Cargando " +
    codigoSimilar +
    " como base...",
    "info"
  );


  google.script.run
    .withSuccessHandler(
      function(res) {

        if (
          !res ||
          res.status !== "OK" ||
          !res.encontrado
        ) {

          stockMenuMaestroEstado_(
            "No se pudo cargar el producto seleccionado.",
            "danger"
          );

          return;
        }


        stockMenuMaestroCargarProducto_(
          res.producto
        );


        // =========================================================
        // RESTAURAR EL CÓDIGO NUEVO.
        //
        // Copiamos todos los datos del producto elegido,
        // pero NUNCA reemplazamos el código que estamos creando.
        // =========================================================

        inputCodigoNuevo.value =
          codigoNuevo;


        inputCodigoNuevo.readOnly =
          estabaBloqueado;


        document.getElementById(
          "stockMenuMaestroCodigoSimilar"
        ).value =
          codigoSimilar +
          " - " +
          (
            res.producto.descripcion ||
            ""
          );


        stockMenuMaestroEstado_(
          "Base copiada desde " +
          codigoSimilar +
          ". Revisá los datos antes de guardar.",
          "success"
        );
      }
    )
    .withFailureHandler(
      function(error) {

        stockMenuMaestroEstado_(
          "Error cargando producto base: " +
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
    .obtenerProductoMaestroCompletoJson(
      codigoSimilar
    );
}

function stockMenuMaestroCargarProducto_(
  p
) {

  p =
    p || {};

  document.getElementById(
    "stockMaestroCodigo"
  ).value =
    p.codigo || "";

  document.getElementById(
    "stockMaestroDescripcion"
  ).value =
    p.descripcion || "";

  document.getElementById(
    "stockMaestroCantP"
  ).value =
    stockMenuMaestroValor_(
      p.cantP
    );

  document.getElementById(
    "stockMaestroInventario"
  ).value =
    p.inventario || "";

  document.getElementById(
    "stockMaestroSubCategoria"
  ).value =
    p.subCategoria || "";

  document.getElementById(
    "stockMaestroVidaUtil"
  ).value =
    stockMenuMaestroValor_(
      p.vidaUtil
    );

  document.getElementById(
    "stockMaestroFrescuraIP"
  ).value =
    stockMenuMaestroValor_(
      p.frescuraInterplanta
    );

  document.getElementById(
    "stockMaestroFrescuraCD"
  ).value =
    stockMenuMaestroValor_(
      p.frescuraPtaCd
    );

  document.getElementById(
    "stockMaestroFrescuraPDV"
  ).value =
    stockMenuMaestroValor_(
      p.frescuraCdPdv
    );

  document.getElementById(
    "stockMaestroNegocio"
  ).value =
    p.negocio || "";

  document.getElementById(
    "stockMaestroApilabilidad"
  ).value =
    stockMenuMaestroValor_(
      p.apilabilidad
    );

  document.getElementById(
    "stockMaestroFechaActual"
  ).value =
    p.fechaActual || "";

  document.getElementById(
    "stockMaestroBultosPiso"
  ).value =
    stockMenuMaestroValor_(
      p.bultosPiso
    );

  document.getElementById(
    "stockMaestroBultosPallet"
  ).value =
    stockMenuMaestroValor_(
      p.cantP
    );

  document.getElementById(
    "stockMaestroPisos"
  ).value =
    stockMenuMaestroValor_(
      p.pisos
    );

  document.getElementById(
    "stockMaestroKgPallet"
  ).value =
    stockMenuMaestroValor_(
      p.kgPallet
    );

  document.getElementById(
    "stockMaestroAlergeno"
  ).value =
    p.alergeno || "";
}

function stockMenuActualizarProductoCacheLocal_(
  producto
) {
  try {

    producto =
      producto || {};


    const codigo =
      String(
        producto.codigo ||
        ""
      ).trim();


    if (!codigo) {
      return;
    }


    let base = {};


    try {

      base =
        JSON.parse(
          localStorage.getItem(
            "baseDatosMaestro"
          ) ||
          "{}"
        );

    } catch (e) {

      base = {};

    }


    const anterior =
      base[
        codigo
      ] ||
      {};


    const cantP =
      Number(
        producto.cantP
      ) || 0;


    base[
      codigo
    ] =
      Object.assign(
        {},
        anterior,
        {
          codigo:
            codigo,

          descripcion:
            producto.descripcion ||
            "",

          bultosPorPallet:
            cantP,

          cantPorPallet:
            cantP,

          categoria:
            producto.inventario ||
            "",

          vidaUtil:
            Number(
              producto.vidaUtil
            ) || 0,

          frescuraIP:
            Number(
              producto
                .frescuraInterplanta
            ) || 0,

          frescuraCD:
            Number(
              producto
                .frescuraPtaCd
            ) || 0,

          frescuraPDV:
            Number(
              producto
                .frescuraCdPdv
            ) || 0,

          negocio:
            producto.negocio ||
            "",

          apilabilidad:
            Number(
              producto.apilabilidad
            ) || 0
        }
      );


    localStorage.setItem(
      "baseDatosMaestro",
      JSON.stringify(
        base
      )
    );


    localStorage.setItem(
      "T24_MAESTRO_FECHA",
      String(
        Date.now()
      )
    );


    /*
     * Cuando vuelva a entrar a Layout,
     * exige la copia actualizada del JSON.
     */
    window.DI_LAYOUT_PENDIENTE_RECARGA =
      true;


  } catch (e) {

    console.warn(
      "El producto se guardó, pero no se pudo renovar la copia local:",
      e
    );

  }
}

function stockMenuMaestroGuardar() {

  const btn =
    document.getElementById(
      "stockMenuMaestroBtnGuardar"
    );


  const codigo =
    document.getElementById(
      "stockMaestroCodigo"
    ).value.trim();


  const descripcion =
    document.getElementById(
      "stockMaestroDescripcion"
    ).value.trim();


  const cantP =
    document.getElementById(
      "stockMaestroCantP"
    ).value;


  // ===========================================================================
  // VALIDACIONES
  // ===========================================================================

  if (!codigo) {

    stockMenuMaestroEstado_(
      "Falta el código.",
      "danger"
    );

    return;
  }


  if (!descripcion) {

    stockMenuMaestroEstado_(
      "Falta la descripción.",
      "danger"
    );

    return;
  }


  if (
    !cantP ||
    Number(cantP) <= 0
  ) {

    stockMenuMaestroEstado_(
      "Cant. por pallet debe ser mayor a cero.",
      "danger"
    );

    return;
  }


  // ===========================================================================
  // DATOS
  // ===========================================================================

  const payload = {

    codigo:
      codigo,

    descripcion:
      descripcion,

    cantP:
      cantP,

    inventario:
      document.getElementById(
        "stockMaestroInventario"
      ).value,

    subCategoria:
      document.getElementById(
        "stockMaestroSubCategoria"
      ).value,

    vidaUtil:
      document.getElementById(
        "stockMaestroVidaUtil"
      ).value,

    frescuraInterplanta:
      document.getElementById(
        "stockMaestroFrescuraIP"
      ).value,

    frescuraPtaCd:
      document.getElementById(
        "stockMaestroFrescuraCD"
      ).value,

    frescuraCdPdv:
      document.getElementById(
        "stockMaestroFrescuraPDV"
      ).value,

    negocio:
      document.getElementById(
        "stockMaestroNegocio"
      ).value,

    apilabilidad:
      document.getElementById(
        "stockMaestroApilabilidad"
      ).value,

    fechaActual:
      document.getElementById(
        "stockMaestroFechaActual"
      ).value,

    bultosPiso:
      document.getElementById(
        "stockMaestroBultosPiso"
      ).value,

    bultosPallet:
      cantP,

    pisos:
      document.getElementById(
        "stockMaestroPisos"
      ).value,

    kgPallet:
      document.getElementById(
        "stockMaestroKgPallet"
      ).value,

    alergeno:
      document.getElementById(
        "stockMaestroAlergeno"
      ).value

  };


  // ===========================================================================
  // BLOQUEAR BOTÓN
  // ===========================================================================

  btn.disabled =
    true;

  btn.innerText =
    "⏳ Guardando...";


  stockMenuMaestroEstado_(
    "Guardando en maestro_productos.json...",
    "info"
  );


  // ===========================================================================
  // RUNNER
  // ===========================================================================

  const runner =
    google.script.run

      .withSuccessHandler(
        function(res) {

          btn.disabled =
            false;

          btn.innerText =
            "💾 Guardar producto";


          if (
            !res ||
            res.status !== "OK"
          ) {

            stockMenuMaestroEstado_(
              res && res.message
                ? res.message
                : "No se pudo guardar.",
              "danger"
            );

            return;
          }


                    /*
           * Renovar inmediatamente SOLO
           * el SKU que acabamos de guardar.
           */
          if(res.producto){stockMenuActualizarProductoCacheLocal_(res.producto);const codigoActualizado=String(res.producto.codigo||"").trim();if(codigoActualizado){STOCK_MENU_MAESTRO_CACHE_[codigoActualizado]=Object.assign({},res.producto,{codigo:codigoActualizado});(STOCK_MENU_CATALOGO||[]).forEach(function(fila){if(String(fila.codigo||"").trim()===codigoActualizado){fila.existeMaestro=true;}});}}
          btn.innerText =
            "✅ Guardado y actualizado";


          let mensaje =
            res.message ||
            "Producto guardado y actualizado.";


          if (
            res.layoutRecalculado &&
            Number(
              res
                .layoutRecalculado
                .lineasActualizadas
            ) > 0
          ) {

            mensaje +=
              " Se corrigieron " +
              Number(
                res
                  .layoutRecalculado
                  .lineasActualizadas
              ) +
              " ubicación(es) del Layout.";

          }


          stockMenuMaestroEstado_(
            mensaje,
            "success"
          );


          setTimeout(
            function() {

              stockMenuMaestroModal_()
                .hide();


              stockMenuBuscar(
                STOCK_MENU_SOLO_BLOQUEADOS
              );


              btn.innerText =
                "💾 Guardar producto";

            },
            900
          );
        }
      )

      .withFailureHandler(
        function(error) {

          btn.disabled =
            false;

          btn.innerText =
            "💾 Guardar producto";


          stockMenuMaestroEstado_(
            "Error guardando producto: " +
            (
              error &&
              error.message
                ? error.message
                : error
            ),
            "danger"
          );
        }
      );


  // ===========================================================================
  // CREAR O MODIFICAR
  // ===========================================================================

  if (
    STOCK_MENU_MAESTRO_MODO_ ===
    "EDITAR"
  ) {

    runner
      .guardarProductoMaestroJson(
        payload
      );

  } else {

    // Tanto CREAR_MANUAL como CREAR desde una fila faltante de STOCK
    // pasan por alta estricta.
    //
    // Si el código ya existe, el backend NO lo pisa.

    runner
      .crearProductoMaestroNuevoJson(
        payload
      );
  }
}

function stockMenuMaestroLimpiar_() {

  [
    "stockMenuMaestroCodigoSimilar",
    "stockMaestroCodigo",
    "stockMaestroDescripcion",
    "stockMaestroCantP",
    "stockMaestroInventario",
    "stockMaestroSubCategoria",
    "stockMaestroVidaUtil",
    "stockMaestroFrescuraIP",
    "stockMaestroFrescuraCD",
    "stockMaestroFrescuraPDV",
    "stockMaestroNegocio",
    "stockMaestroApilabilidad",
    "stockMaestroFechaActual",
    "stockMaestroBultosPiso",
    "stockMaestroBultosPallet",
    "stockMaestroPisos",
    "stockMaestroKgPallet",
    "stockMaestroAlergeno"
  ].forEach(
    function(id) {

      const el =
        document.getElementById(
          id
        );

      if (el) {
        el.value = "";
      }
    }
  );


  const resultados =
    document.getElementById(
      "stockMenuMaestroResultadosSimilar"
    );


  if (
    resultados
  ) {

    resultados.innerHTML =
      "";
  }


  const estado =
    document.getElementById(
      "stockMenuMaestroEstado"
    );


  if (estado) {

    estado.classList.add(
      "d-none"
    );
  }
}

function stockMenuMaestroEstado_(
  mensaje,
  tipo
) {

  const el =
    document.getElementById(
      "stockMenuMaestroEstado"
    );

  if (!el) {
    return;
  }

  el.className =
    "alert alert-" +
    (tipo || "light") +
    " border small";

  el.textContent =
    mensaje || "";

  el.classList.remove(
    "d-none"
  );
}

function stockMenuMaestroValor_(
  valor
) {

  return (
    valor === null ||
    valor === undefined
  )
    ? ""
    : valor;
}

