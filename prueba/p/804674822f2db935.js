
var BS_DATOS=[],BS_POR_CODIGO_={},BS_INICIALIZADO=false,BS_CARGANDO=false,BS_PAGINA=1,BS_POR_PAGINA=50,BS_GRUPOS_FILTRADOS=[],BS_EVENTOS_CONFIGURADOS=false,BS_ULTIMA_VERIFICACION_=0,BS_VERIFICACION_TTL_MS_=30000;

function busquedaStockReconstruirIndice_(){var idx={};BS_DATOS.forEach(function(r){var c=String(r&&r.codigo||"").trim();if(!c)return;(idx[c]||(idx[c]=[])).push(r);});BS_POR_CODIGO_=idx;return idx;}

function busquedaStockSolicitarSincronizacion_(){return;}

function busquedaStockInicializar(){busquedaStockConfigurarDepositos_();busquedaStockConfigurarEventos_();if(BS_DATOS.length){BS_INICIALIZADO=true;busquedaStockActualizarSelects_();busquedaStockAplicarFiltros();busquedaStockSolicitarSincronizacion_();return;}BS_INICIALIZADO=true;busquedaStockCargarDesdeLocal_().finally(function(){busquedaStockSolicitarSincronizacion_();});}

function busquedaStockConfigurarEventos_(){if(BS_EVENTOS_CONFIGURADOS)return;BS_EVENTOS_CONFIGURADOS=true;var inputCodigos=document.getElementById("bsFiltroCodigos");if(inputCodigos)inputCodigos.addEventListener("keydown",function(evento){if(evento.key==="Enter"&&!evento.shiftKey&&!evento.isComposing){evento.preventDefault();busquedaStockBuscarActualizado();}});var selectorSuperior=document.getElementById("cmbDepositoAdmin");if(selectorSuperior)selectorSuperior.addEventListener("change",function(){setTimeout(function(){busquedaStockConfigurarDepositos_();BS_PAGINA=1;BS_ULTIMA_VERIFICACION_=0;busquedaStockCargarDesdeLocal_().finally(function(){busquedaStockSolicitarSincronizacion_();});},0);});}

function busquedaStockEsAdmin_(){if(typeof usuarioEsAdmin_==="function")return usuarioEsAdmin_();var rol=String(window.usuarioActivo&&window.usuarioActivo.rol?window.usuarioActivo.rol:"").trim().toUpperCase();return rol==="ADMIN"||rol==="ADMINISTRADOR";}

function busquedaStockDepositoActivo_(){var usuario=window.usuarioActivo||{},depositoUsuario=String(usuario.deposito||"").trim().toUpperCase();if(!busquedaStockEsAdmin_())return depositoUsuario==="ESCOBAR 2"?"ESCOBAR 2":"CAMPANA";var selectorSuperior=document.getElementById("cmbDepositoAdmin"),depositoSuperior=String(selectorSuperior?selectorSuperior.value:depositoUsuario).trim().toUpperCase();return depositoSuperior==="CAMPANA"||depositoSuperior==="ESCOBAR 2"||depositoSuperior==="TODOS"?depositoSuperior:"CAMPANA";}

function busquedaStockConfigurarDepositos_(){var deposito=busquedaStockDepositoActivo_(),inputOculto=document.getElementById("bsFiltroDeposito"),depositoVisible=document.getElementById("bsDepositoVisible");if(inputOculto)inputOculto.value=deposito;if(depositoVisible)depositoVisible.innerText=deposito;}

function busquedaStockDepositosObjetivo_(){var dep=busquedaStockDepositoActivo_();return dep==="TODOS"?["CAMPANA","ESCOBAR 2"]:[dep];}

async function busquedaStockCargarDesdeLocal_(renderizar){if(typeof leerLayoutLocalDeposito!=="function")return[];var depositos=busquedaStockDepositosObjetivo_(),acumulado=[];for(var i=0;i<depositos.length;i++){try{var dep=depositos[i],layout=null;if(typeof dbLayout!=="undefined"&&typeof obtenerDepositoActivo==="function"&&String(obtenerDepositoActivo()||"").trim().toUpperCase()===String(dep).trim().toUpperCase()&&dbLayout&&typeof dbLayout==="object"&&Object.keys(dbLayout).length){layout=dbLayout;}else{layout=await leerLayoutLocalDeposito(dep);}if(layout&&typeof layout==="object")acumulado=acumulado.concat(busquedaStockAplanarLayout_(layout,dep));}catch(e){console.warn("No se pudo leer el layout local de "+depositos[i]+":",e);}}BS_DATOS=acumulado;busquedaStockReconstruirIndice_();if(renderizar!==false){busquedaStockActualizarSelects_();busquedaStockAplicarFiltros();if(acumulado.length)busquedaStockEstado_("Datos locales listos.","success",1200);}return acumulado;}

function busquedaStockOnline_(){return typeof google!=="undefined"&&google.script&&google.script.run&&!(typeof estaOperativoOnline==="function"&&!estaOperativoOnline());}

function busquedaStockEstadoRevisionRemota_(deposito){return new Promise(function(resolve){if(!busquedaStockOnline_()){resolve(null);return;}google.script.run.withSuccessHandler(function(res){resolve(res&&res.status==="OK"?res:null);}).withFailureHandler(function(){resolve(null);}).obtenerEstadoLayoutColaborativoApp({deposito:deposito});});}

function busquedaStockDescargarLayoutRemoto_(deposito){return new Promise(function(resolve,reject){google.script.run.withSuccessHandler(resolve).withFailureHandler(reject).obtenerEstructuraLayout(deposito);});}

async function busquedaStockSincronizarDeposito_(deposito,forzar){var local=null;try{if(typeof leerLayoutLocalDeposito==="function")local=await leerLayoutLocalDeposito(deposito);}catch(e){}var localValido=typeof t24LayoutEsValido_==="function"?t24LayoutEsValido_(local):!!(local&&typeof local==="object"&&Object.keys(local).length);if(!busquedaStockOnline_())return localValido?local:null;if(localValido&&typeof layoutTienePendientesLocales_==="function"){try{if(await layoutTienePendientesLocales_(deposito)){if(typeof programarSincronizacionAutomaticaOffline_==="function")programarSincronizacionAutomaticaOffline_(100);return local;}}catch(e){return local;}}var estado=await busquedaStockEstadoRevisionRemota_(deposito),revisionServidor=estado?Number(estado.revision)||0:0,revisionLocal=typeof layoutLeerRevisionLocal_==="function"?Number(layoutLeerRevisionLocal_(deposito))||0:0;if(!forzar&&localValido&&estado&&revisionServidor===revisionLocal)return local;if(!forzar&&localValido&&!estado)return local;try{var remoto=await busquedaStockDescargarLayoutRemoto_(deposito),valido=typeof t24LayoutEsValido_==="function"?t24LayoutEsValido_(remoto):!!(remoto&&typeof remoto==="object"&&Object.keys(remoto).length);if(!valido)return localValido?local:null;if(typeof guardarLayoutLocalDeposito==="function")await guardarLayoutLocalDeposito(remoto,deposito);if(revisionServidor&&typeof layoutGuardarRevisionLocal_==="function")layoutGuardarRevisionLocal_(deposito,revisionServidor);if(typeof obtenerDepositoActivo==="function"&&String(obtenerDepositoActivo()||"").trim().toUpperCase()===String(deposito).trim().toUpperCase()&&typeof dbLayout!=="undefined")dbLayout=remoto;return remoto;}catch(error){console.warn("No se pudo sincronizar Layout "+deposito+":",error);return localValido?local:null;}}

function busquedaStockActualizar(forzar){if(BS_CARGANDO)return;if(!forzar&&BS_ULTIMA_VERIFICACION_&&Date.now()-BS_ULTIMA_VERIFICACION_<BS_VERIFICACION_TTL_MS_)return;BS_CARGANDO=true;var mostrarAviso=!BS_DATOS.length||!!forzar;if(mostrarAviso)busquedaStockEstado_(forzar?"Actualizando Layout...":"Verificando cambios del Layout...","warning");var depositos=busquedaStockDepositosObjetivo_();Promise.all(depositos.map(function(dep){return busquedaStockSincronizarDeposito_(dep,!!forzar).then(function(layout){return layout?busquedaStockAplanarLayout_(layout,dep):[];});})).then(function(partes){BS_DATOS=[].concat.apply([],partes);busquedaStockReconstruirIndice_();BS_ULTIMA_VERIFICACION_=Date.now();busquedaStockActualizarSelects_();busquedaStockAplicarFiltros();var lblFecha=document.getElementById("bsFechaActualizacion");if(lblFecha)lblFecha.innerText="Actualizado: "+new Date().toLocaleString("es-AR");if(mostrarAviso)busquedaStockEstado_("Búsqueda sincronizada con el Layout.","success",2200);}).catch(function(error){busquedaStockEstado_("Error actualizando la búsqueda: "+(error&&error.message?error.message:error),"danger");}).finally(function(){BS_CARGANDO=false;});}

function busquedaStockAplanarLayout_(layout, deposito) {
  var salida = [];

  Object.keys(layout || {}).forEach(function(nave) {
    if (!nave || nave === "_orden") return;

    var objNave = layout[nave];
    if (!objNave || typeof objNave !== "object") return;

    Object.keys(objNave).forEach(function(pasillo) {
      if (!pasillo || pasillo === "_orden") return;

      var objPasillo = objNave[pasillo];
      if (!objPasillo || typeof objPasillo !== "object") return;

      Object.keys(objPasillo).forEach(function(posicion) {
        if (!posicion || posicion === "_orden") return;

        var articulos = objPasillo[posicion];
        if (!Array.isArray(articulos)) articulos = [articulos];

        articulos.forEach(function(articulo) {
          articulo = articulo || {};

          var codigo = String(articulo.codigo || "").trim();
          if (!codigo) return;

          var fecha = busquedaStockNormalizarFecha_(
            articulo.vencimientoClave || articulo.vencimiento || ""
          );

          salida.push({
            deposito: deposito,
            nave: String(nave),
            pasillo: String(pasillo),
            posicion: String(posicion),
            codigo: codigo,
            descripcion: String(articulo.descripcion || ""),
            vencimiento: fecha.texto,
            vencimientoClave: fecha.clave,
            anio: fecha.anio,
            mes: fecha.mes,
            cantPorPallet: busquedaStockNumero_(articulo.cantPorPallet),
            pallets: busquedaStockNumero_(articulo.cantPallets),
            bultos: busquedaStockNumero_(articulo.bultos),
            totalBultos: busquedaStockNumero_(articulo.totalBultos),
            categoria: String(articulo.categoria || ""),
            rotulo: String(articulo.rotulo || ""),
            bloqueado: String(articulo.bloqueado || ""),
            lote: String(articulo.lote || "").trim()
          });
        });
      });
    });
  });

  return salida;
}

function busquedaStockNormalizarFecha_(valor) {
  var texto = String(valor || "").trim();
  var clave = "";
  var anio = "";
  var mes = "";

  var mIso = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (mIso) {
    clave = mIso[1] + "-" + mIso[2] + "-" + mIso[3];
    anio = Number(mIso[1]);
    mes = Number(mIso[2]);

    return {
      clave: clave,
      texto: mIso[3] + "/" + mIso[2] + "/" + mIso[1],
      anio: anio,
      mes: mes
    };
  }

  var mLat = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);

  if (mLat) {
    var anioTexto = mLat[3].length === 2
      ? "20" + mLat[3]
      : mLat[3];

    var diaTexto = String(Number(mLat[1])).padStart(2, "0");
    var mesTexto = String(Number(mLat[2])).padStart(2, "0");

    clave = anioTexto + "-" + mesTexto + "-" + diaTexto;
    anio = Number(anioTexto);
    mes = Number(mesTexto);

    return {
      clave: clave,
      texto: diaTexto + "/" + mesTexto + "/" + anioTexto,
      anio: anio,
      mes: mes
    };
  }

  return {
    clave: "",
    texto: texto,
    anio: "",
    mes: ""
  };
}

function busquedaStockCambiarNave() {
  BS_PAGINA = 1;
  busquedaStockActualizarPasillos_();
  busquedaStockAplicarFiltros();
}

function busquedaStockActualizarSelects_() {
  busquedaStockActualizarNaves_();
  busquedaStockActualizarPasillos_();
  busquedaStockActualizarAnios_();
  busquedaStockActualizarMeses();
}

function busquedaStockDatosPorDeposito_() {
  var deposito = busquedaStockValor_("bsFiltroDeposito") || "TODOS";

  return BS_DATOS.filter(function(registro) {
    return deposito === "TODOS" || registro.deposito === deposito;
  });
}

function busquedaStockActualizarNaves_() {
  var select = document.getElementById("bsFiltroNave");
  if (!select) return;

  var anterior = select.value || "TODAS";
  var valores = busquedaStockUnicosOrdenados_(
    busquedaStockDatosPorDeposito_().map(function(r) {
      return r.nave;
    })
  );

  select.innerHTML = '<option value="TODAS">Todas</option>' +
    valores.map(function(valor) {
      return '<option value="' + busquedaStockEscaparAtributo_(valor) + '">' +
        busquedaStockEscaparHtml_(valor) +
        '</option>';
    }).join("");

  select.value = valores.indexOf(anterior) >= 0 ? anterior : "TODAS";
}

function busquedaStockActualizarPasillos_() {
  var select = document.getElementById("bsFiltroPasillo");
  if (!select) return;

  var anterior = select.value || "TODOS";
  var nave = busquedaStockValor_("bsFiltroNave") || "TODAS";

  var valores = busquedaStockUnicosOrdenados_(
    busquedaStockDatosPorDeposito_()
      .filter(function(r) {
        return nave === "TODAS" || r.nave === nave;
      })
      .map(function(r) {
        return r.pasillo;
      })
  );

  select.innerHTML = '<option value="TODOS">Todos</option>' +
    valores.map(function(valor) {
      return '<option value="' + busquedaStockEscaparAtributo_(valor) + '">' +
        busquedaStockEscaparHtml_(valor) +
        '</option>';
    }).join("");

  select.value = valores.indexOf(anterior) >= 0 ? anterior : "TODOS";
}

function busquedaStockActualizarAnios_() {
  var select = document.getElementById("bsFiltroAnio");
  if (!select) return;

  var anterior = select.value || "TODOS";
  var anios = busquedaStockDatosPorDeposito_()
    .map(function(r) {
      return Number(r.anio) || 0;
    })
    .filter(Boolean)
    .filter(function(valor, indice, lista) {
      return lista.indexOf(valor) === indice;
    })
    .sort(function(a, b) {
      return a - b;
    });

  select.innerHTML = '<option value="TODOS">Todos</option>' +
    anios.map(function(anio) {
      return '<option value="' + anio + '">' + anio + '</option>';
    }).join("");

  select.value = anios.indexOf(Number(anterior)) >= 0
    ? String(anterior)
    : "TODOS";
}

function busquedaStockActualizarMeses() {
  var select = document.getElementById("bsFiltroMes");
  if (!select) return;

  var anterior = select.value || "TODOS";
  var anio = busquedaStockValor_("bsFiltroAnio") || "TODOS";

  var meses = busquedaStockDatosPorDeposito_()
    .filter(function(r) {
      return anio === "TODOS" || Number(r.anio) === Number(anio);
    })
    .map(function(r) {
      return Number(r.mes) || 0;
    })
    .filter(Boolean)
    .filter(function(valor, indice, lista) {
      return lista.indexOf(valor) === indice;
    })
    .sort(function(a, b) {
      return a - b;
    });

  select.innerHTML = '<option value="TODOS">Todos</option>' +
    meses.map(function(mes) {
      return '<option value="' + mes + '">' +
        busquedaStockNombreMes_(mes) +
        '</option>';
    }).join("");

  select.value = meses.indexOf(Number(anterior)) >= 0
    ? String(anterior)
    : "TODOS";
}

function busquedaStockBuscarActualizado(){BS_PAGINA=1;busquedaStockFiltrarYRenderizar_();if(typeof busquedaStockDepositoActivo_==="function"&&busquedaStockDepositoActivo_()==="TODOS")busquedaStockSolicitarSincronizacion_();}

function busquedaStockAplicarFiltros() {
  BS_PAGINA = 1;
  busquedaStockFiltrarYRenderizar_();
}

function busquedaStockFiltrarYRenderizar_(){var filtros=busquedaStockLeerFiltros_(),base=BS_DATOS;if(filtros.codigos.length){base=[];filtros.codigos.forEach(function(codigo){var filas=BS_POR_CODIGO_[String(codigo)]||[];if(filas.length)base=base.concat(filas);});}var filtrados=base.filter(function(registro){if(filtros.deposito!=="TODOS"&&registro.deposito!==filtros.deposito)return false;if(filtros.nave!=="TODAS"&&registro.nave!==filtros.nave)return false;if(filtros.pasillo!=="TODOS"&&registro.pasillo!==filtros.pasillo)return false;if(filtros.anio!=="TODOS"&&Number(registro.anio)!==Number(filtros.anio))return false;if(filtros.mes!=="TODOS"&&Number(registro.mes)!==Number(filtros.mes))return false;if(filtros.vencimiento&&registro.vencimientoClave!==filtros.vencimiento)return false;return true;});busquedaStockRenderResumen_(filtrados);BS_GRUPOS_FILTRADOS=busquedaStockAgruparCodigos_(filtrados);busquedaStockRenderCodigos_();}

function busquedaStockLeerFiltros_() {
  var textoCodigos = busquedaStockValor_("bsFiltroCodigos");

  var codigos = String(textoCodigos || "")
    .split(/[\s,;]+/)
    .map(function(valor) {
      return String(valor || "").trim();
    })
    .filter(Boolean)
    .filter(function(valor, indice, lista) {
      return lista.indexOf(valor) === indice;
    });

  return {
    deposito: busquedaStockValor_("bsFiltroDeposito") || "TODOS",
    codigos: codigos,
    nave: busquedaStockValor_("bsFiltroNave") || "TODAS",
    pasillo: busquedaStockValor_("bsFiltroPasillo") || "TODOS",
    anio: busquedaStockValor_("bsFiltroAnio") || "TODOS",
    mes: busquedaStockValor_("bsFiltroMes") || "TODOS",
    vencimiento: busquedaStockValor_("bsFiltroVencimiento") || ""
  };
}

function busquedaStockRenderResumen_(registros) {
  var pallets = 0;
  var totalBultos = 0;
  var codigos = {};
  var posiciones = {};

  registros.forEach(function(r) {
    pallets += busquedaStockNumero_(r.pallets);
    totalBultos += busquedaStockNumero_(r.totalBultos);
    codigos[r.codigo] = true;
    posiciones[
      r.deposito + "|" + r.nave + "|" + r.pasillo + "|" + r.posicion
    ] = true;
  });

  busquedaStockTexto_("bsTotalPallets", busquedaStockFormatoNumero_(pallets, 2));
  busquedaStockTexto_("bsTotalBultos", busquedaStockFormatoNumero_(totalBultos, 0));
  busquedaStockTexto_("bsTotalCodigos", Object.keys(codigos).length);
  busquedaStockTexto_("bsTotalPosiciones", Object.keys(posiciones).length);

  var texto = registros.length
    ? registros.length + " registros de stock encontrados."
    : "No hay resultados para los filtros seleccionados.";

  busquedaStockTexto_("bsTextoResultado", texto);
  busquedaStockRenderTotalesUbicacion_(registros);
}

// 23/12/2026: totales por depósito, nave y pasillo de lo que se está viendo (respeta los filtros).
// Cada nave se toca para ver sus pasillos.
function busquedaStockSumar_(registros) {
  var t = { pallets: 0, bultos: 0, total: 0, posiciones: {} };
  (registros || []).forEach(function(r) {
    t.pallets += busquedaStockNumero_(r.pallets);
    t.bultos += busquedaStockNumero_(r.bultos);
    t.total += busquedaStockNumero_(r.totalBultos);
    t.posiciones[r.deposito + "|" + r.nave + "|" + r.pasillo + "|" + r.posicion] = true;
  });
  t.cantidad = Object.keys(t.posiciones).length;
  return t;
}

function busquedaStockPor_(registros, campo) {
  var mapa = {};
  (registros || []).forEach(function(r) { var k = String(r[campo] || ""); (mapa[k] || (mapa[k] = [])).push(r); });
  return Object.keys(mapa).sort(busquedaStockCompararNatural_).map(function(k) { return { clave: k, registros: mapa[k] }; });
}

function busquedaStockTotalTexto_(t) {
  return '<b class="text-success">' + busquedaStockFormatoNumero_(t.pallets, 2) + ' pallets</b>' +
    (t.bultos ? ' + ' + busquedaStockFormatoNumero_(t.bultos, 0) + ' sueltos' : '') +
    ' · ' + busquedaStockFormatoNumero_(t.total, 0) + ' bultos · ' + t.cantidad + ' pos.';
}

function busquedaStockRenderTotalesUbicacion_(registros) {
  var caja = document.getElementById("bsTotalesUbicacion");
  if (!caja) return;
  var abiertas = {};
  caja.querySelectorAll("details[open][data-bs-total]").forEach(function(d) { abiertas[d.getAttribute("data-bs-total")] = true; });
  if (!registros || !registros.length) { caja.innerHTML = ""; return; }

  caja.innerHTML = busquedaStockPor_(registros, "deposito").map(function(dep) {
    return '<div class="card shadow-sm border-0 mb-2"><div class="card-body p-3">' +
      '<div class="fw-bold">🏭 Total ' + busquedaStockEscaparHtml_(dep.clave) + '</div>' +
      '<div class="mb-2">' + busquedaStockTotalTexto_(busquedaStockSumar_(dep.registros)) + '</div>' +
      busquedaStockPor_(dep.registros, "nave").map(function(nave) {
        var clave = dep.clave + "|" + nave.clave;
        return '<details class="border rounded p-2 mb-1" data-bs-total="' + busquedaStockEscaparAtributo_(clave) + '"' + (abiertas[clave] ? " open" : "") + '>' +
          '<summary style="cursor:pointer"><b>' + (/^\d+$/.test(nave.clave) ? "Nave " : "") + busquedaStockEscaparHtml_(nave.clave) + '</b> · ' +
          busquedaStockTotalTexto_(busquedaStockSumar_(nave.registros)) + '</summary>' +
          '<div class="mt-1 ps-3">' + busquedaStockPor_(nave.registros, "pasillo").map(function(pas) {
            return '<div class="border-top py-1">Pasillo <b>' + busquedaStockEscaparHtml_(pas.clave) + '</b> · ' + busquedaStockTotalTexto_(busquedaStockSumar_(pas.registros)) + '</div>';
          }).join("") + '</div></details>';
      }).join("") + '</div></div>';
  }).join("");
}

function busquedaStockAgruparCodigos_(registros) {
  var mapa = {};

  registros.forEach(function(r) {
    var clave = String(r.codigo || "");

    if (!mapa[clave]) {
      mapa[clave] = {
        codigo: clave,
        descripcion: r.descripcion || "",
        pallets: 0,
        totalBultos: 0,
        registros: [],
        posiciones: {},
        vencimientos: {}
      };
    }

    var grupo = mapa[clave];
    grupo.pallets += busquedaStockNumero_(r.pallets);
    grupo.totalBultos += busquedaStockNumero_(r.totalBultos);
    grupo.registros.push(r);

    grupo.posiciones[
      r.deposito + "|" + r.nave + "|" + r.pasillo + "|" + r.posicion
    ] = true;

    if (r.vencimientoClave) {
      grupo.vencimientos[r.vencimientoClave] = true;
    }
  });

  return Object.keys(mapa)
    .map(function(clave) {
      var grupo = mapa[clave];
      grupo.cantidadPosiciones = Object.keys(grupo.posiciones).length;

      var vencimientos = Object.keys(grupo.vencimientos).sort();
      grupo.proximoVencimiento = vencimientos.length
        ? busquedaStockFechaVista_(vencimientos[0])
        : "Sin vencimiento";

      return grupo;
    })
    .sort(function(a, b) {
      return String(a.codigo).localeCompare(
        String(b.codigo),
        "es",
        { numeric: true, sensitivity: "base" }
      );
    });
}

function busquedaStockRenderCodigos_() {
  var contenedor = document.getElementById("bsResultados");
  var paginacion = document.getElementById("bsPaginacion");

  if (!contenedor || !paginacion) return;

  var abiertos = {};
  contenedor.querySelectorAll("details[open][data-bs-clave]").forEach(function(det) {
    abiertos[det.getAttribute("data-bs-clave")] = true;
  });

  if (!BS_GRUPOS_FILTRADOS.length) {
    contenedor.innerHTML =
      '<div class="alert alert-light border text-center text-muted py-4">' +
      'No se encontraron productos.' +
      '</div>';
    paginacion.innerHTML = "";
    return;
  }

  var totalPaginas = Math.max(
    1,
    Math.ceil(BS_GRUPOS_FILTRADOS.length / BS_POR_PAGINA)
  );

  if (BS_PAGINA > totalPaginas) BS_PAGINA = totalPaginas;

  var inicio = (BS_PAGINA - 1) * BS_POR_PAGINA;
  var gruposPagina = BS_GRUPOS_FILTRADOS.slice(
    inicio,
    inicio + BS_POR_PAGINA
  );

  contenedor.innerHTML = gruposPagina.map(function(grupo) {
    return busquedaStockHtmlGrupoCodigo_(grupo);
  }).join("");

  contenedor.querySelectorAll("details[data-bs-clave]").forEach(function(det) {
    if (abiertos[det.getAttribute("data-bs-clave")]) det.open = true;
  });

  busquedaStockRenderPaginacion_(totalPaginas);
}

function busquedaStockHtmlGrupoCodigo_(grupo) {
  return `
<details class="card shadow-sm border-0 mb-2" data-bs-clave="codigo-${busquedaStockEscaparAtributo_(grupo.codigo)}">
      <summary class="bs-codigo-summary card-body p-3">
        <div class="d-flex justify-content-between align-items-start gap-2">
          <div class="min-w-0">
            <div class="d-flex align-items-center gap-2 flex-wrap">
              <span class="badge bg-dark font-monospace">
                ${busquedaStockEscaparHtml_(grupo.codigo)}
              </span>
              <span class="fw-bold text-dark">
                ${busquedaStockEscaparHtml_(grupo.descripcion || "Sin descripción")}
              </span>
            </div>
            <div class="small text-muted mt-1">
              Próximo vencimiento: <b>${busquedaStockEscaparHtml_(grupo.proximoVencimiento)}</b>
              · ${grupo.cantidadPosiciones} posiciones
            </div>
          </div>

          <div class="text-end flex-shrink-0">
            <div class="fw-bold text-success">
              ${busquedaStockFormatoNumero_(grupo.pallets, 2)} pallets
            </div>
            <div class="small text-muted">
              ${busquedaStockFormatoNumero_(grupo.totalBultos, 0)} bultos
            </div>
          </div>
        </div>
      </summary>

      <div class="card-body pt-3">
        ${busquedaStockHtmlVencimientos_(grupo.registros)}
        ${busquedaStockHtmlUbicaciones_(grupo.registros)}
        ${busquedaStockHtmlDetalle_(grupo.registros)}
      </div>
    </details>`;
}

function busquedaStockLeerMaestroLocal_() {
  try {
    var texto =
      localStorage.getItem(
        "baseDatosMaestro"
      ) || "{}";

    /*
     * No hacemos JSON.parse cada vez.
     * Sólo si realmente cambió el maestro.
     */
    if (
      busquedaStockLeerMaestroLocal_._texto ===
        texto &&
      busquedaStockLeerMaestroLocal_._cache
    ) {
      return busquedaStockLeerMaestroLocal_._cache;
    }

    var datos =
      JSON.parse(texto);

    if (
      !datos ||
      typeof datos !== "object"
    ) {
      datos = {};
    }

    busquedaStockLeerMaestroLocal_._texto =
      texto;

    busquedaStockLeerMaestroLocal_._cache =
      datos;

    return datos;

  } catch (e) {
    console.warn(
      "No se pudo leer maestro local para búsqueda stock:",
      e
    );

    return {};
  }
}

function busquedaStockHtmlVencimientos_(registros) {

  var mapa = {};

  /*
   * Maestro ya descargado.
   * CERO consultas a Google.
   */
  var maestro =
    busquedaStockLeerMaestroLocal_();


  function fechaDesdeClave_(valor) {

    var texto =
      String(
        valor || ""
      ).trim();

    var m =
      texto.match(
        /^(\d{4})-(\d{2})-(\d{2})/
      );

    if (!m) {
      return null;
    }

    var fecha =
      new Date(
        Number(m[1]),
        Number(m[2]) - 1,
        Number(m[3])
      );

    fecha.setHours(
      0,
      0,
      0,
      0
    );

    return isNaN(
      fecha.getTime()
    )
      ? null
      : fecha;
  }


  function sumarDias_(
    fecha,
    dias
  ) {

    if (!fecha) {
      return null;
    }

    var copia =
      new Date(fecha);

    copia.setDate(
      copia.getDate() +
      Number(dias || 0)
    );

    copia.setHours(
      0,
      0,
      0,
      0
    );

    return copia;
  }


  function formatoFecha_(
    fecha
  ) {

    if (!fecha) {
      return "-";
    }

    return (
      String(
        fecha.getDate()
      ).padStart(2, "0") +
      "/" +
      String(
        fecha.getMonth() + 1
      ).padStart(2, "0") +
      "/" +
      fecha.getFullYear()
    );
  }


  function calcularFrescura_(
    codigo,
    vencimientoClave
  ) {

    codigo =
      String(
        codigo || ""
      ).trim();

    vencimientoClave =
      String(
        vencimientoClave || ""
      ).trim();

    if (
      !codigo ||
      !vencimientoClave ||
      vencimientoClave ===
        "SIN_VTO"
    ) {
      return null;
    }

    var art =
      maestro[codigo];

    if (!art) {
      return {
        error:
          "No hay datos de frescura guardados para este SKU."
      };
    }

    var vencimiento =
      fechaDesdeClave_(
        vencimientoClave
      );

    if (!vencimiento) {
      return null;
    }

    var vidaUtil =
      Number(
        art.vidaUtil
      ) || 0;

    var diasIP =
      Number(
        art.frescuraIP
      ) || 0;

    var diasCD =
      Number(
        art.frescuraCD
      ) || 0;

    var diasPDV =
      Number(
        art.frescuraPDV
      ) || 0;

    if (
      vidaUtil <= 0
    ) {
      return {
        error:
          "El SKU no tiene vida útil configurada."
      };
    }

    /*
     * Producción =
     * vencimiento - vida útil.
     */
    var produccion =
      sumarDias_(
        vencimiento,
        -vidaUtil
      );

    var bloqueoIP =
      diasIP > 0
        ? sumarDias_(
            produccion,
            diasIP
          )
        : null;

    var bloqueoCD =
      diasCD > 0
        ? sumarDias_(
            produccion,
            diasCD
          )
        : null;

    var bloqueoPDV =
      diasPDV > 0
        ? sumarDias_(
            produccion,
            diasPDV
          )
        : null;

    /*
     * Como el bloqueo comienza ese día,
     * "puede salir hasta" el día anterior.
     */
    var hastaIP =
      bloqueoIP
        ? sumarDias_(
            bloqueoIP,
            -1
          )
        : null;

    var hastaCD =
      bloqueoCD
        ? sumarDias_(
            bloqueoCD,
            -1
          )
        : null;

    var hastaPDV =
      bloqueoPDV
        ? sumarDias_(
            bloqueoPDV,
            -1
          )
        : null;


    /*
     * Waiver viene incluido en
     * baseDatosMaestro:
     *
     * waivers[codigo][yyyy-mm-dd]
     */
    var waiverIso =
      art.waivers &&
      art.waivers[
        vencimientoClave
      ]
        ? art.waivers[
            vencimientoClave
          ]
        : "";

    var waiver =
      waiverIso
        ? fechaDesdeClave_(
            waiverIso
          )
        : null;


    /*
     * El waiver extiende CD
     * hasta la fecha indicada inclusive.
     */
    var hastaCDEfectivo =
      waiver ||
      hastaCD;


    var hoy =
      new Date();

    hoy.setHours(
      0,
      0,
      0,
      0
    );


    var estado =
      "APTO";

    if (
      waiver &&
      hoy.getTime() <=
        waiver.getTime()
    ) {

      estado =
        "WAIVER VIGENTE";

    } else if (
      waiver &&
      hoy.getTime() >
        waiver.getTime()
    ) {

      estado =
        "WAIVER VENCIDO";

    } else if (
      bloqueoCD &&
      hoy.getTime() >=
        bloqueoCD.getTime()
    ) {

      estado =
        "BLOQUEADO CD";
    }


    return {
      produccion:
        formatoFecha_(
          produccion
        ),

      hastaIP:
        formatoFecha_(
          hastaIP
        ),

      hastaCD:
        formatoFecha_(
          hastaCDEfectivo
        ),

      hastaPDV:
        formatoFecha_(
          hastaPDV
        ),

      bloqueoIP:
        formatoFecha_(
          bloqueoIP
        ),

      bloqueoCD:
        formatoFecha_(
          bloqueoCD
        ),

      bloqueoPDV:
        formatoFecha_(
          bloqueoPDV
        ),

      waiver:
        formatoFecha_(
          waiver
        ),

      estado:
        estado
    };
  }


  registros.forEach(
    function(r) {

      var clave =
        r.vencimientoClave ||
        "SIN_VTO";

      if (!mapa[clave]) {

        mapa[clave] = {
          clave:
            clave,

          codigo:
            String(
              r.codigo || ""
            ),

          texto:
            r.vencimiento ||
            "Sin vencimiento",

          anio:
            r.anio ||
            "Sin año",

          mes:
            r.mes || 0,

          pallets:
            0,

          totalBultos:
            0,

          ubicaciones:
            {},

          bloqueadoLayout:
            false
        };
      }

      mapa[clave].pallets +=
        busquedaStockNumero_(
          r.pallets
        );

      mapa[clave].totalBultos +=
        busquedaStockNumero_(
          r.totalBultos
        );

      mapa[clave]
        .ubicaciones[
          r.deposito +
          " / Nave " +
          r.nave +
          " / Pasillo " +
          r.pasillo
        ] = true;

      if (
        String(
          r.bloqueado || ""
        ).toUpperCase() ===
          "SI"
      ) {
        mapa[clave]
          .bloqueadoLayout =
            true;
      }
    }
  );


  var items =
    Object.keys(mapa)
      .map(
        function(clave) {
          return mapa[
            clave
          ];
        }
      )
      .sort(
        function(a, b) {

          if (
            a.clave ===
            "SIN_VTO"
          ) {
            return 1;
          }

          if (
            b.clave ===
            "SIN_VTO"
          ) {
            return -1;
          }

          return String(
            a.clave
          ).localeCompare(
            String(
              b.clave
            )
          );
        }
      );


  var filas =
    items.map(
      function(item) {

        var periodo =
          item.clave ===
            "SIN_VTO"
            ? "Sin vencimiento"
            : (
                busquedaStockNombreMes_(
                  item.mes
                ) +
                " " +
                item.anio
              );


        var frescura =
          calcularFrescura_(
            item.codigo,
            item.clave
          );


        var detalleFrescura =
          "";


        if (
          item.clave ===
            "SIN_VTO"
        ) {

          detalleFrescura =
            `
            <div class="text-muted small">
              Sin vencimiento: no se puede calcular frescura.
            </div>
            `;

        } else if (
          !frescura
        ) {

          detalleFrescura =
            `
            <div class="text-muted small">
              No se pudo calcular la frescura.
            </div>
            `;

        } else if (
          frescura.error
        ) {

          detalleFrescura =
            `
            <div class="text-warning small">
              ${busquedaStockEscaparHtml_(frescura.error)}
            </div>
            `;

        } else {

          detalleFrescura =
            `
            <div class="row g-2 small">

              <div class="col-12 col-md-4">
                <strong>IP:</strong>
                puede salir hasta
                <span class="fw-bold">
                  ${busquedaStockEscaparHtml_(frescura.hastaIP)}
                </span>
              </div>

              <div class="col-12 col-md-4">
                <strong>CD:</strong>
                puede salir hasta
                <span class="fw-bold">
                  ${busquedaStockEscaparHtml_(frescura.hastaCD)}
                </span>
              </div>

              <div class="col-12 col-md-4">
                <strong>PDV:</strong>
                puede salir hasta
                <span class="fw-bold">
                  ${busquedaStockEscaparHtml_(frescura.hastaPDV)}
                </span>
              </div>

              <div class="col-12 mt-2">
                <span class="me-3">
                  <strong>Waiver:</strong>
                  ${busquedaStockEscaparHtml_(frescura.waiver)}
                </span>

                <span>
                  <strong>Estado:</strong>
                  ${busquedaStockEscaparHtml_(frescura.estado)}
                </span>

                ${
                  item.bloqueadoLayout
                    ? `
                      <span class="badge bg-danger ms-2">
                        🔒 BLOQUEADO EN LAYOUT
                      </span>
                    `
                    : ""
                }
              </div>

              <div class="col-12 text-muted mt-1">
                Bloqueo IP:
                ${busquedaStockEscaparHtml_(frescura.bloqueoIP)}
                ·
                Bloqueo CD:
                ${busquedaStockEscaparHtml_(frescura.bloqueoCD)}
                ·
                Bloqueo PDV:
                ${busquedaStockEscaparHtml_(frescura.bloqueoPDV)}
              </div>

            </div>
            `;
        }


        return `
          <tr>
            <td>
              ${busquedaStockEscaparHtml_(periodo)}
            </td>

            <td>
              ${busquedaStockEscaparHtml_(item.texto)}
            </td>

            <td class="text-end fw-bold">
              ${busquedaStockFormatoNumero_(item.pallets, 2)}
            </td>

            <td class="text-end">
              ${busquedaStockFormatoNumero_(item.totalBultos, 0)}
            </td>

            <td class="text-end">
              ${Object.keys(item.ubicaciones).length}
            </td>
          </tr>

          <tr>
            <td colspan="5" class="pt-0 border-top-0">

<details class="small" data-bs-clave="frescura-${busquedaStockEscaparAtributo_(item.codigo)}-${busquedaStockEscaparAtributo_(item.clave)}">
                <summary
                  class="text-primary fw-bold py-1"
                  style="cursor:pointer; user-select:none;">

                  Ver frescura / bloqueos

                </summary>

                <div class="border rounded bg-light p-2 mb-2">
                  ${detalleFrescura}
                </div>

              </details>

            </td>
          </tr>
        `;
      }
    )
    .join("");


  return `
    <h6 class="fw-bold mb-2">
      📅 Por vencimiento
    </h6>

    <div class="bs-tabla-scroll mb-3">

      <table
        class="table table-sm table-hover align-middle mb-0">

        <thead class="table-light">

          <tr>
            <th>Año / mes</th>
            <th>Fecha exacta</th>
            <th class="text-end">
              Pallets
            </th>
            <th class="text-end">
              Bultos
            </th>
            <th class="text-end">
              Ubicaciones
            </th>
          </tr>

        </thead>

        <tbody>
          ${filas}
        </tbody>

      </table>

    </div>
  `;
}

function busquedaStockHtmlUbicaciones_(registros) {
  var mapa = {};

  registros.forEach(function(r) {
    var clave = r.deposito + "|" + r.nave + "|" + r.pasillo;

    if (!mapa[clave]) {
      mapa[clave] = {
        deposito: r.deposito,
        nave: r.nave,
        pasillo: r.pasillo,
        pallets: 0,
        totalBultos: 0,
        posiciones: {}
      };
    }

    mapa[clave].pallets += busquedaStockNumero_(r.pallets);
    mapa[clave].totalBultos += busquedaStockNumero_(r.totalBultos);
    mapa[clave].posiciones[r.posicion] = true;
  });

  var items = Object.keys(mapa)
    .map(function(clave) {
      return mapa[clave];
    })
    .sort(function(a, b) {
      return (
        busquedaStockCompararNatural_(a.deposito, b.deposito) ||
        busquedaStockCompararNatural_(a.nave, b.nave) ||
        busquedaStockCompararNatural_(a.pasillo, b.pasillo)
      );
    });

  // Después del último pasillo de cada nave va el total de la nave, y al cierre el del depósito.
  function filaTotal_(titulo, lista, clase) {
    var t = busquedaStockSumar_(lista);
    return `<tr class="${clase}"><td colspan="3" class="fw-bold">${busquedaStockEscaparHtml_(titulo)}</td><td class="text-end fw-bold">${busquedaStockFormatoNumero_(t.pallets, 2)}</td><td class="text-end fw-bold">${busquedaStockFormatoNumero_(t.total, 0)}</td><td class="text-end fw-bold">${t.cantidad}</td></tr>`;
  }
  function subtotal_(item, sig) {
    var html = "", otroDep = !sig || sig.deposito !== item.deposito;
    if (otroDep || sig.nave !== item.nave) html += filaTotal_("Total nave " + item.nave, registros.filter(function(r) { return r.deposito === item.deposito && r.nave === item.nave; }), "table-light");
    if (otroDep) html += filaTotal_("Total " + item.deposito, registros.filter(function(r) { return r.deposito === item.deposito; }), "table-success");
    return html;
  }

  var filas = items.map(function(item, i) {
    return `
      <tr>
        <td>${busquedaStockEscaparHtml_(item.deposito)}</td>
        <td>${busquedaStockEscaparHtml_(item.nave)}</td>
        <td>${busquedaStockEscaparHtml_(item.pasillo)}</td>
        <td class="text-end fw-bold">${busquedaStockFormatoNumero_(item.pallets, 2)}</td>
        <td class="text-end">${busquedaStockFormatoNumero_(item.totalBultos, 0)}</td>
        <td class="text-end">${Object.keys(item.posiciones).length}</td>
      </tr>` + subtotal_(item, items[i + 1]);
  }).join("");

  return `
    <h6 class="fw-bold mb-2">📍 Por ubicación</h6>
    <div class="bs-tabla-scroll mb-3">
      <table class="table table-sm table-hover align-middle mb-0">
        <thead class="table-light">
          <tr>
            <th>Depósito</th>
            <th>Nave</th>
            <th>Pasillo</th>
            <th class="text-end">Pallets</th>
            <th class="text-end">Bultos</th>
            <th class="text-end">Posiciones</th>
          </tr>
        </thead>
        <tbody>${filas}</tbody>
      </table>
    </div>`;
}

function busquedaStockHtmlDetalle_(registros) {
  var ordenados = registros.slice().sort(function(a, b) {
    return (
      String(a.vencimientoClave || "9999").localeCompare(
        String(b.vencimientoClave || "9999")
      ) ||
      busquedaStockCompararNatural_(a.deposito, b.deposito) ||
      busquedaStockCompararNatural_(a.nave, b.nave) ||
      busquedaStockCompararNatural_(a.pasillo, b.pasillo) ||
      busquedaStockCompararNatural_(a.posicion, b.posicion)
    );
  });

  var conLote = ordenados.some(function(r) { return !!r.lote; });
  var filas = ordenados.map(function(r) {
    return `
      <tr>
        <td>${busquedaStockEscaparHtml_(r.vencimiento || "Sin vencimiento")}</td>
        <td>${busquedaStockEscaparHtml_(r.deposito)}</td>
        <td>${busquedaStockEscaparHtml_(r.nave)}</td>
        <td>${busquedaStockEscaparHtml_(r.pasillo)}</td>
        <td>${busquedaStockEscaparHtml_(r.posicion)}</td>${conLote ? `
        <td><b>${busquedaStockEscaparHtml_(r.lote || "-")}</b></td>` : ""}
        <td class="text-end fw-bold">${busquedaStockFormatoNumero_(r.pallets, 2)}</td>
        <td class="text-end">${busquedaStockFormatoNumero_(r.bultos, 0)}</td>
        <td class="text-end">${busquedaStockFormatoNumero_(r.totalBultos, 0)}</td>
      </tr>`;
  }).join("");

  return `
<details class="border rounded p-2 bg-light" data-bs-clave="posiciones-${busquedaStockEscaparAtributo_(registros.length?registros[0].codigo:'')}">
      <summary class="fw-bold" style="cursor:pointer;">
        Ver posiciones exactas (${ordenados.length})
      </summary>

      <div class="bs-tabla-scroll mt-2">
        <table class="table table-sm table-striped align-middle mb-0 bg-white">
          <thead>
            <tr>
              <th>Vencimiento</th>
              <th>Depósito</th>
              <th>Nave</th>
              <th>Pasillo</th>
              <th>Posición</th>${conLote ? "<th>Lote</th>" : ""}
              <th class="text-end">Pallets</th>
              <th class="text-end">Bultos sueltos</th>
              <th class="text-end">Bultos totales</th>
            </tr>
          </thead>
          <tbody>${filas}</tbody>
        </table>
      </div>
    </details>`;
}

function busquedaStockRenderPaginacion_(totalPaginas) {
  var contenedor = document.getElementById("bsPaginacion");
  if (!contenedor) return;

  if (totalPaginas <= 1) {
    contenedor.innerHTML = "";
    return;
  }

  contenedor.innerHTML = `
    <div class="btn-group" role="group">
      <button
        type="button"
        class="btn btn-outline-secondary btn-sm"
        ${BS_PAGINA <= 1 ? "disabled" : ""}
        onclick="busquedaStockIrPagina(${BS_PAGINA - 1})">
        Anterior
      </button>

      <button type="button" class="btn btn-outline-secondary btn-sm disabled">
        Página ${BS_PAGINA} de ${totalPaginas}
      </button>

      <button
        type="button"
        class="btn btn-outline-secondary btn-sm"
        ${BS_PAGINA >= totalPaginas ? "disabled" : ""}
        onclick="busquedaStockIrPagina(${BS_PAGINA + 1})">
        Siguiente
      </button>
    </div>`;
}

function busquedaStockIrPagina(pagina) {
  BS_PAGINA = Math.max(1, Number(pagina) || 1);
  busquedaStockRenderCodigos_();

  var seccion = document.getElementById("sec-busqueda-stock");
  if (seccion) {
    seccion.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function busquedaStockLimpiarFiltros() {
  busquedaStockConfigurarDepositos_();

  var codigos = document.getElementById("bsFiltroCodigos");
  var vencimiento = document.getElementById("bsFiltroVencimiento");

  if (codigos) codigos.value = "";
  if (vencimiento) vencimiento.value = "";

  busquedaStockActualizarSelects_();

  var nave = document.getElementById("bsFiltroNave");
  var pasillo = document.getElementById("bsFiltroPasillo");
  var anio = document.getElementById("bsFiltroAnio");
  var mes = document.getElementById("bsFiltroMes");

  if (nave) nave.value = "TODAS";
  if (pasillo) pasillo.value = "TODOS";
  if (anio) anio.value = "TODOS";
  if (mes) mes.value = "TODOS";

  BS_PAGINA = 1;
  busquedaStockFiltrarYRenderizar_();
}

// 15/12/2026: el Excel sale con lo que hay en realidad. Antes de bajarlo se envían los movimientos de este equipo que
// todavía no llegaron al Layout central y se espera a que entren; después el servidor lee el Layout central del momento.
// Solo si no llegan a entrar, ese depósito se arma con el Layout de la pantalla y se avisa.
async function busquedaStockEsperarPendientes_(depositos) {
  async function conPendientes() {
    var lista = [];
    for (var i = 0; i < depositos.length; i++) {
      if (typeof layoutTienePendientesLocales_ === "function" && await layoutTienePendientesLocales_(depositos[i])) lista.push(depositos[i]);
    }
    return lista;
  }
  var faltan = await conPendientes();
  if (!faltan.length) return faltan;
  busquedaStockEstado_("Enviando movimientos pendientes antes de bajar el layout...", "warning");
  if (typeof programarSincronizacionAutomaticaOffline_ === "function") programarSincronizacionAutomaticaOffline_(100);
  var limite = Date.now() + 25000;
  while (faltan.length && Date.now() < limite) {
    await new Promise(function(ok) { setTimeout(ok, 1000); });
    faltan = await conPendientes();
  }
  return faltan;
}

// Movimientos de este equipo que el Layout central rechazó: no están en el Excel y hay que revisarlos.
async function busquedaStockContarRechazados_(depositos) {
  var total = 0;
  try {
    if (typeof leerPendientesLocales === "function") total += (await leerPendientesLocales()).filter(function(p) {
      return p && /^(GUARDAR|MOVER|ELIMINAR)_POSICION$/i.test(String(p.tipo || "")) && String(p.estado || "").toUpperCase() === "ERROR_SYNC" &&
        depositos.indexOf(String(p.datos && p.datos.deposito || "CAMPANA").trim().toUpperCase()) >= 0;
    }).length;
  } catch (e) { console.warn("Búsqueda Stock: no se pudieron leer los rechazados:", e); }
  depositos.forEach(function(dep) {
    try {
      var db = JSON.parse(localStorage.getItem("T24_IE_OPERATIVO_V1_" + dep) || "null");
      total += (db && db.eventos || []).filter(function(e) { return e && e.stock && String(e.stockEstado || "") === "REQUIERE_CONCILIACION"; }).length;
    } catch (e) {}
  });
  return total;
}

async function busquedaStockDescargarLayoutCompleto() {
  var boton = document.getElementById("bsBtnExcel");
  var deposito = busquedaStockValor_("bsFiltroDeposito") || "";
  var usuario = window.usuarioActivo || {};

  if (
    deposito !== "CAMPANA" &&
    deposito !== "ESCOBAR 2" &&
    deposito !== "TODOS"
  ) {
    alert("Seleccioná un depósito válido.");
    return;
  }

  if (boton) {
    boton.disabled = true;
    boton.innerHTML =
      '<span class="spinner-border spinner-border-sm me-1"></span>' +
      "Preparando Excel...";
  }

  busquedaStockEstado_(
    "Preparando el layout completo de " + deposito + "...",
    "warning"
  );

  var depositos = deposito === "TODOS" ? ["CAMPANA", "ESCOBAR 2"] : [deposito];
  var layoutsEquipo = {}, sinEnviar = [], rechazados = 0;
  try {
    sinEnviar = await busquedaStockEsperarPendientes_(depositos);
    for (var i = 0; i < sinEnviar.length; i++) {
      var local = typeof t24LayoutMemoriaDeposito_ === "function"
        ? await t24LayoutMemoriaDeposito_(sinEnviar[i])
        : await leerLayoutLocalDeposito(sinEnviar[i]);
      if (!local || !Object.keys(local).length) throw new Error("no se pudo leer el layout de este equipo para " + sinEnviar[i] + ".");
      layoutsEquipo[sinEnviar[i]] = local;
    }
    rechazados = await busquedaStockContarRechazados_(depositos);
    busquedaStockEstado_("Preparando el layout completo de " + deposito + "...", "warning");
  } catch (error) {
    if (boton) {
      boton.disabled = false;
      boton.innerHTML = '<i class="fas fa-file-excel me-1"></i>Descargar layout completo';
    }
    busquedaStockEstado_("Error preparando el Excel: " + (error && error.message ? error.message : error), "danger");
    return;
  }

  google.script.run
    .withSuccessHandler(function(respuesta) {
      if (boton) {
        boton.disabled = false;
        boton.innerHTML =
          '<i class="fas fa-file-excel me-1"></i>' +
          "Descargar layout completo";
      }

      if (!respuesta || respuesta.status !== "OK") {
        busquedaStockEstado_(
          respuesta && respuesta.message
            ? respuesta.message
            : "No se pudo preparar el Excel.",
          "danger"
        );
        return;
      }

      busquedaStockDescargarBase64_(
        respuesta.base64 || "",
        respuesta.nombreArchivo || "Layout_Completo.xlsx",
        respuesta.mimeType ||
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );

      var avisos = [];
      if (sinEnviar.length) avisos.push("Hay movimientos de este equipo sin enviar en " + sinEnviar.join(" y ") + ": ahí se usó el layout de tu pantalla y pueden faltar cambios de otros equipos.");
      if (rechazados) avisos.push(rechazados + " movimiento(s) de este equipo fueron rechazados y hay que revisarlos: pueden no coincidir con el Excel.");
      if (avisos.length) busquedaStockEstado_("Excel descargado. " + avisos.join(" "), "warning");
      else busquedaStockEstado_("Excel descargado con el layout actual (" + new Date().toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" }) + "). También se guardó una copia en la carpeta de descartes.", "success", 5000);
    })
    .withFailureHandler(function(error) {
      if (boton) {
        boton.disabled = false;
        boton.innerHTML =
          '<i class="fas fa-file-excel me-1"></i>' +
          "Descargar layout completo";
      }

      busquedaStockEstado_(
        "Error preparando el Excel: " +
          (error && error.message ? error.message : error),
        "danger"
      );
    })
    .busquedaStockDescargarLayoutCompletoApp({
      deposito: deposito,
      rol: usuario.rol || "",
      depositoUsuario: usuario.deposito || "",
      puedeCambiarDeposito: !!usuario.puedeCambiarDeposito,
      layoutsEquipo: layoutsEquipo
    });
}

function busquedaStockDescargarBase64_(base64, nombreArchivo, mimeType) {
  if (!base64) {
    throw new Error("El servidor no devolvió el archivo Excel.");
  }

  var binario = atob(base64);
  var bytes = new Uint8Array(binario.length);

  for (var i = 0; i < binario.length; i++) {
    bytes[i] = binario.charCodeAt(i);
  }

  var blob = new Blob([bytes], { type: mimeType });
  var url = URL.createObjectURL(blob);
  var enlace = document.createElement("a");

  enlace.href = url;
  enlace.download = nombreArchivo;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();

  setTimeout(function() {
    URL.revokeObjectURL(url);
  }, 60000);
}

function busquedaStockEstado_(mensaje, tipo, ocultarEnMs) {
  var estado = document.getElementById("bsEstado");
  if (!estado) return;

  estado.className =
    "alert alert-" + (tipo || "info") + " small mb-3 bs-estado-sticky";
  estado.classList.remove("d-none");
  estado.innerText = mensaje || "";

  if (ocultarEnMs) {
    setTimeout(function() {
      if (estado.innerText === String(mensaje || "")) {
        estado.classList.add("d-none");
      }
    }, ocultarEnMs);
  }
}

function busquedaStockValor_(id) {
  /*
   * El depósito nunca se toma de un filtro
   * independiente. Siempre se resuelve desde
   * el selector superior o desde el usuario.
   */
  if (id === "bsFiltroDeposito") {
    var deposito =
      busquedaStockDepositoActivo_();

    var inputOculto =
      document.getElementById(
        "bsFiltroDeposito"
      );

    var depositoVisible =
      document.getElementById(
        "bsDepositoVisible"
      );

    if (inputOculto) {
      inputOculto.value =
        deposito;
    }

    if (depositoVisible) {
      depositoVisible.innerText =
        deposito;
    }

    return deposito;
  }

  var elemento =
    document.getElementById(
      id
    );

  return elemento
    ? String(
        elemento.value || ""
      ).trim()
    : "";
}

function busquedaStockTexto_(id, valor) {
  var elemento = document.getElementById(id);
  if (elemento) elemento.innerText = valor;
}

function busquedaStockNumero_(valor) {
  var numero = Number(valor);
  return isNaN(numero) ? 0 : numero;
}

function busquedaStockFormatoNumero_(valor, decimales) {
  var numero = busquedaStockNumero_(valor);
  var maxDecimales = Number(decimales) || 0;

  return numero.toLocaleString("es-AR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimales
  });
}

function busquedaStockFechaVista_(clave) {
  var partes = String(clave || "").split("-");
  if (partes.length !== 3) return clave || "";
  return partes[2] + "/" + partes[1] + "/" + partes[0];
}

function busquedaStockNombreMes_(mes) {
  var nombres = [
    "",
    "Enero",
    "Febrero",
    "Marzo",
    "Abril",
    "Mayo",
    "Junio",
    "Julio",
    "Agosto",
    "Septiembre",
    "Octubre",
    "Noviembre",
    "Diciembre"
  ];

  return nombres[Number(mes)] || "Sin mes";
}

function busquedaStockUnicosOrdenados_(valores) {
  return valores
    .map(function(valor) {
      return String(valor || "").trim();
    })
    .filter(Boolean)
    .filter(function(valor, indice, lista) {
      return lista.indexOf(valor) === indice;
    })
    .sort(busquedaStockCompararNatural_);
}

function busquedaStockCompararNatural_(a, b) {
  return String(a || "").localeCompare(
    String(b || ""),
    "es",
    { numeric: true, sensitivity: "base" }
  );
}

function busquedaStockEscaparHtml_(valor) {
  return String(valor === null || valor === undefined ? "" : valor)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function busquedaStockEscaparAtributo_(valor) {
  return busquedaStockEscaparHtml_(valor);
}

