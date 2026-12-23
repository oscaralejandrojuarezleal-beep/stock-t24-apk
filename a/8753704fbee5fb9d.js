
// despachos-guardar-imprimir-whatsapp — funciones de despachos (origen: Despacho_Ingreso). Sin cambios de lógica.
function diConstruirUnidadesDespacho_(item){
  var posiciones=item&&Array.isArray(item.posiciones)?item.posiciones:[];
  var candidatas={},validas={};
  if(DI_AGRUPAR_ESTIBAS_DOBLES===true&&["ESCOBAR 2","ESCOBAR2"].indexOf(diUpperLocal_(diDeposito_()))>=0){
    posiciones.forEach(function(p){
      var id=String(p.estibaId||"").trim();
      if(!id)return;
      var k=[diUpperLocal_(p.naveDespacho||p.nave),diUpperLocal_(p.pasillo),p.vencimientoClave||p.vencimiento||"SIN_VTO",id].join("|");
      (candidatas[k]||(candidatas[k]=[])).push(p);
    });
    Object.keys(candidatas).forEach(function(k){
      var porPos={},ps=candidatas[k];
      ps.forEach(function(p){
        var pos=diUpperLocal_(p.posicion);
        (porPos[pos]||(porPos[pos]=[])).push(p);
      });
      var nombres=Object.keys(porPos);
      if(nombres.length!==2)return;
      nombres.sort(diCompararNaturalLocal_);
      var pa=nombres[0],pb=nombres[1],na=diNumeroPosicionDespacho_(pa),nb=diNumeroPosicionDespacho_(pb);
      if(!pa||!pb||!na||nb!==na+1||pa.replace(/\d+$/,"")!==pb.replace(/\d+$/, ""))return;
      var a=porPos[pa],b=porPos[pb];
      if(a.some(function(p){return diUpperLocal_(p.pareja)&&diUpperLocal_(p.pareja)!==pb;})||
         b.some(function(p){return diUpperLocal_(p.pareja)&&diUpperLocal_(p.pareja)!==pa;}))return;
      var la=a.map(function(p){return diUpperLocal_(p.lado);}).filter(function(v){return v==="A"||v==="B";});
      var lb=b.map(function(p){return diUpperLocal_(p.lado);}).filter(function(v){return v==="A"||v==="B";});
      if(la.some(function(v){return v!==la[0];})||lb.some(function(v){return v!==lb[0];}))return;
      if(la.length&&lb.length&&la[0]===lb[0])return;
      if(!la.length&&!lb.length&&(!a.some(function(p){return p.esDoble===true;})||
         !b.some(function(p){return p.esDoble===true;})))return;
      validas[k]=true;
    });
  }
  var mapa={},orden=[];
  posiciones.forEach(function(posicion){
    var id=String(posicion.estibaId||"").trim(),k=[diUpperLocal_(posicion.naveDespacho||posicion.nave),
      diUpperLocal_(posicion.pasillo),posicion.vencimientoClave||posicion.vencimiento||"SIN_VTO",id].join("|");
    var p=Object.assign({},posicion,{_diParejaValidada:!!(id&&validas[k])});
    var clave=diClaveUnidadDespacho_(p);
    if(!mapa[clave]){
      mapa[clave]={clave:clave,naveDespacho:p.naveDespacho||p.nave||"",naveReal:p.nave||"",
        pasillo:p.pasillo||"",vencimiento:p.vencimiento||"",vencimientoClave:p.vencimientoClave||"",
        estibaId:p.estibaId||"",esDoble:p._diParejaValidada,miembros:[]};
      orden.push(clave);
    }
    mapa[clave].miembros.push(posicion);
  });
  return orden.map(function(clave){
    var u=mapa[clave],lados={};
    u.miembros.sort(function(a,b){
      var d=diCompararNaturalLocal_(a.posicion,b.posicion);
      return d||String(a.idLineaLayout||a.clave||"").localeCompare(String(b.idLineaLayout||b.clave||""));
    });
    u.miembros.forEach(function(p){
      var pos=diUpperLocal_(p.posicion);
      if(!lados[pos])lados[pos]={posicion:p.posicion,lado:diUpperLocal_(p.lado),miembros:[],totalOriginal:0,totalFinal:0};
      lados[pos].miembros.push(p);
      lados[pos].totalOriginal+=Number(p.totalOriginal)||0;
      lados[pos].totalFinal+=Number(p.totalFinal)||0;
    });
    u.lados=Object.keys(lados).sort(diCompararNaturalLocal_).map(function(k){return lados[k];});
    u.totalOriginal=u.miembros.reduce(function(t,p){return t+(Number(p.totalOriginal)||0);},0);
    u.totalFinal=u.miembros.reduce(function(t,p){return t+(Number(p.totalFinal)||0);},0);
    u.bloqueado=u.miembros.some(function(p){return p.bloqueado===true;});
    u.posicionVisual=u.lados.map(function(x){return String(x.posicion||"");}).filter(Boolean).join("/");
    return u;
  });
}

// 23/12/2026: cartel con el lote. Algunos productos se cargan por lote y no por fecha; si no hay lote cargado no muestra nada.
function diLoteCartel_(unidad){
  var vistos={},lotes=[];
  (unidad&&unidad.miembros||[]).forEach(function(p){var l=String(p&&p.lote||"").trim();if(l&&!vistos[l]){vistos[l]=true;lotes.push(l);}});
  return lotes.length?'<div class="mt-1"><span class="badge bg-warning text-dark" style="font-size:.9rem;white-space:normal;text-align:left">Lote: '+diEsc_(lotes.join(" / "))+'</span></div>':"";
}
// Dentro de cada mes: primero el vencimiento más corto (1/6 antes que 16/6), después nave, pasillo y posición.
// Las posiciones bloqueadas no llegan acá (se descartan al buscar). Cada estiba se muestra una sola vez, sin elegir grupos.
function diHtmlUnidadesEscobar4_(item,unidades){
  var fecha=function(u){
    var c=String(u.vencimientoClave||"").trim();
    if(/^\d{4}-\d{2}-\d{2}/.test(c))return c.slice(0,10);
    var m=String(u.vencimiento||"").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if(m)return(m[3].length===2?"20"+m[3]:m[3])+"-"+m[2].padStart(2,"0")+"-"+m[1].padStart(2,"0");
    return"9999-12-31";
  };
  var orden=unidades.slice().sort(function(a,b){
    var fa=fecha(a),fb=fecha(b);
    if(fa!==fb)return fa<fb?-1:1;
    var c=diCompararNaturalLocal_(a.naveDespacho||a.naveReal,b.naveDespacho||b.naveReal);if(c)return c;
    c=diCompararNaturalLocal_(a.pasillo,b.pasillo);if(c)return c;
    return diNumeroPosicionDespacho_(a.miembros&&a.miembros[0]&&a.miembros[0].posicion)-diNumeroPosicionDespacho_(b.miembros&&b.miembros[0]&&b.miembros[0].posicion);
  });
  return orden.map(function(u){return diHtmlUnidadDespacho_(item,u);}).join("");
}

function diHtmlUnidadDespacho_(item,unidad){
  var posiciones=unidad.posicionVisual||"";
  var titulo=
    "Nave "+diEsc_(unidad.naveDespacho||unidad.naveReal||"")+
    " · Pasillo "+diEsc_(unidad.pasillo||"")+
    " · "+(
      unidad.esDoble
        ?"Estiba "+diEsc_(posiciones)
        :"Posición "+diEsc_(posiciones)
    );

  return (
    '<div class="di-posicion'+
      (unidad.bloqueado?" di-posicion-bloqueada":"")+
      '" data-di-unidad-clave="'+
      diEscAttr_(unidad.clave)+
      '">'+

      '<div class="row g-2 align-items-center">'+

        '<div class="col-12 col-lg-3">'+
          '<div class="fw-bold">'+titulo+'</div>'+
          '<div class="small mt-1">Vto: <b>'+
            diEsc_(unidad.vencimiento||"SIN FECHA")+
          '</b></div>'+
          diLoteCartel_(unidad)+
          (
            unidad.esDoble
              ?'<span class="badge bg-primary mt-1">ESTIBA DOBLE · TOTAL AGRUPADO</span>'
              :""
          )+
        '</div>'+

        '<div class="col-6 col-lg-2">'+
          '<div class="small text-muted">Disponible</div>'+
          '<div class="fw-bold">'+
            diEsc_(diCantidadTexto_(unidad.totalOriginal,item.bpp))+
          '</div>'+
        '</div>'+

        '<div class="col-6 col-lg-2">'+
          '<div class="small text-muted">Quedan</div>'+
          '<div class="di-total-final" data-di-unidad-final="1"></div>'+
          '<div class="small" data-di-unidad-carga="1"></div>'+
          '<div class="small fw-bold text-primary mt-1" data-di-unidad-lados="1"></div>'+
        '</div>'+

'<div class="col-8 col-lg-3"><label class="form-label small fw-bold mb-1">Sacar</label><div class="d-flex gap-1"><div><small class="text-muted">Pallets</small><input type="number" class="form-control form-control-sm di-cantidad-paso di-unidad-pallets" min="0" step="1" inputmode="numeric" placeholder="0" oninput="diAplicarCantidadUnidadDespacho_(\''+diEscJs_(item.uid)+'\',\''+diEscJs_(unidad.clave)+'\')"'+(unidad.bloqueado?" disabled":"")+'></div><div><small class="text-muted">Bultos</small><input type="number" class="form-control form-control-sm di-cantidad-paso di-unidad-bultos" min="0" step="1" inputmode="numeric" placeholder="0" oninput="diAplicarCantidadUnidadDespacho_(\''+diEscJs_(item.uid)+'\',\''+diEscJs_(unidad.clave)+'\')"'+(unidad.bloqueado?" disabled":"")+'></div></div><div class="small text-muted mt-1" data-di-unidad-max="1"></div></div>'+

        '<div class="col-4 col-lg-2">'+
          '<div class="form-check">'+
            '<input type="checkbox" class="form-check-input di-unidad-vaciar" '+
              'onchange="diVaciarUnidadDespacho_(\''+
              diEscJs_(item.uid)+
              '\',\''+
              diEscJs_(unidad.clave)+
              '\',this)"'+
              (unidad.bloqueado?" disabled":"")+
            '>'+
            '<label class="form-check-label small fw-bold">Vaciar unidad</label>'+
          '</div>'+
        '</div>'+

      '</div>'+
    '</div>'
  );
}

function diClaveMes_(
  claveVto,
  visible
) {
  const match =
    String(
      claveVto || ""
    ).match(
      /^(\d{4})-(\d{2})/
    );

  if (match) {
    return (
      match[1] +
      "-" +
      match[2]
    );
  }

  return (
    "SIN_FECHA|" +
    String(
      visible || ""
    )
  );
}

function diEtiquetaMes_(
  claveVto,
  visible
) {
  const match =
    String(
      claveVto || ""
    ).match(
      /^(\d{4})-(\d{2})/
    );

  if (!match) {
    return (
      "Sin mes definido" +
      (
        visible
          ? " · " +
            visible
          : ""
      )
    );
  }

  const meses = [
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

  return (
    meses[
      Number(
        match[2]
      ) - 1
    ] +
    " " +
    match[1]
  );
}

function diCrearSnapshotDespacho_() {
  diSincronizarVistaDespacho_();

  const cabecera =
    diCabeceraPlan_();

  const cambios =
    diObtenerCambios_();

  const totalBultos =
    cambios.reduce(
      function(total, cambio) {
        return (
          total +
          Math.max(
            0,
            (Number(cambio.totalOriginal) || 0) -
            (Number(cambio.totalFinal) || 0)
          )
        );
      },
      0
    );

  return JSON.parse(
    JSON.stringify({
      deposito:
        diDeposito_(),

      cabecera:
        cabecera,

      cambios:
        cambios,

      totalBultos:
        totalBultos,

      creadoEn:
        Date.now()
    })
  );
}

/* ===============================================================
   PORTONES Y RESUMEN POR NAVE (solo para mensaje / impresión)
   CAMPANA: nave 3 → pasillos C y D = portón 3 · pasillos A y B = portón 4.
            nave 4 → portón elegido a mano (selector diPortonNave4: 1 / 2).
   Otros depósitos: sin portones (mismo listado de siempre).
   No modifica lo que se guarda del viaje ni el descuento de stock.
=============================================================== */
function diEsCampana_(){return diUpperLocal_(diDeposito_()).indexOf("CAMPANA")>=0;}

function diNaveNumero_(nave){var t=diUpperLocal_(nave),m=t.match(/\d+/);return m?String(Number(m[0])):(t||"-");}

function diPasilloLetra_(pasillo){var t=diUpperLocal_(pasillo).replace(/PASILLO/g,"").trim(),m=t.match(/[A-Z]/);return m?m[0]:t;}

function diPortonNave4Valor_(){var s=document.getElementById("diPortonNave4");return s?String(s.value||"").trim():"";}

function diMovimientoCambio_(c){return Math.max(0,Math.round((Number(c&&c.totalOriginal)||0)-(Number(c&&c.totalFinal)||0)));}

// Sector de carga de una línea: nave + portón (solo Campana).
function diSectorCarga_(c){
  var nave=diNaveNumero_(c&&c.nave);
  if(!diEsCampana_())return{clave:"",nave:nave,porton:"",titulo:""};
  var porton="";
  if(nave==="3"){var p=diPasilloLetra_(c&&c.pasillo);porton=(p==="C"||p==="D")?"3":(p==="A"||p==="B")?"4":"A DEFINIR";}
  else if(nave==="4"){porton=diPortonNave4Valor_()||"A DEFINIR";}
  return{clave:nave+"|"+porton,nave:nave,porton:porton,titulo:"NAVE "+nave+(porton?" · PORTÓN "+porton:"")};
}

// Agrupa las líneas con salida: sector → código → posiciones.
function diAgruparPorSector_(cambios){
  var sectores={},orden=[];
  (Array.isArray(cambios)?cambios:[]).forEach(function(c){
    c=c||{};var codigo=String(c.codigo||"").trim(),mov=diMovimientoCambio_(c);
    if(!codigo||mov<=0)return;
    var s=diSectorCarga_(c);
    if(!sectores[s.clave]){sectores[s.clave]={sector:s,codigos:{},ordenCodigos:[]};orden.push(s.clave);}
    var sec=sectores[s.clave],bpp=Math.max(0,Math.round(Number(c.bpp)||0));
    if(!sec.codigos[codigo]){sec.codigos[codigo]={codigo:codigo,descripcion:String(c.descripcion||"").trim(),bpp:bpp,totalBultos:0,posiciones:[]};sec.ordenCodigos.push(codigo);}
    var g=sec.codigos[codigo];if(g.bpp<=0&&bpp>0)g.bpp=bpp;
    g.totalBultos+=mov;
    g.posiciones.push({nave:String(c.nave||"-").trim()||"-",pasillo:String(c.pasillo||"-").trim()||"-",posicion:String(c.posicion||"-").trim()||"-",vencimiento:String(c.vencimiento||"SIN FECHA").trim()||"SIN FECHA",lote:String(c.lote||"").trim(),movimiento:mov});
  });
  orden.sort(function(a,b){var x=sectores[a].sector,y=sectores[b].sector;return diCompararNaturalLocal_(x.nave,y.nave)||diCompararNaturalLocal_(x.porton,y.porton);});
  return orden.map(function(k){var sec=sectores[k];return{sector:sec.sector,codigos:sec.ordenCodigos.map(function(cod){return sec.codigos[cod];})};});
}

// Total por nave: pallets enteros por código + bultos sueltos.
function diResumenNaves_(cambios){
  var naves={},orden=[];
  (Array.isArray(cambios)?cambios:[]).forEach(function(c){
    c=c||{};var mov=diMovimientoCambio_(c),codigo=String(c.codigo||"").trim();if(!codigo||mov<=0)return;
    var n=diNaveNumero_(c.nave);if(!naves[n]){naves[n]={};orden.push(n);}
    var g=naves[n][codigo]||(naves[n][codigo]={bpp:0,bultos:0}),bpp=Math.max(0,Math.round(Number(c.bpp)||0));
    if(g.bpp<=0&&bpp>0)g.bpp=bpp;g.bultos+=mov;
  });
  orden.sort(diCompararNaturalLocal_);
  return orden.map(function(n){var p=0,b=0;Object.keys(naves[n]).forEach(function(k){var g=naves[n][k];if(g.bpp>0){p+=Math.floor(g.bultos/g.bpp);b+=g.bultos%g.bpp;}else b+=g.bultos;});return{nave:n,pallets:p,bultos:b};});
}

function diResumenNaveTexto_(r){return r.pallets+(r.pallets===1?" pallet":" pallets")+(r.bultos?" + "+r.bultos+(r.bultos===1?" bulto":" bultos"):"");}

// Muestra el selector de portón de nave 4 solo en Campana y si hay carga en nave 4 (o ya se eligió uno).
function diPortonActualizarVisibilidad_(){
  var caja=document.getElementById("diPortonNave4Caja");if(!caja)return;
  var ver=false;
  try{ver=diEsCampana_()&&(!!diPortonNave4Valor_()||diObtenerCambios_().some(function(c){return diNaveNumero_(c.nave)==="4"&&diMovimientoCambio_(c)>0;}));}catch(e){ver=false;}
  caja.classList.toggle("d-none",!ver);
}

/* ===============================================================
   WHATSAPP E IMPRESIÓN
=============================================================== */
function diConstruirDetalleTexto_(cambios,cabeceraOverride){
  const cab=cabeceraOverride||diCabeceraPlan_();
  const lista=Array.isArray(cambios)?cambios:[];

  // Total de pallets del viaje: por código (como siempre), sin importar en qué nave esté.
  const porCodigo={},ordenCodigos=[];
  lista.forEach(function(c){
    c=c||{};const codigo=String(c.codigo||"").trim(),mov=diMovimientoCambio_(c);if(!codigo||mov<=0)return;
    const bpp=Math.max(0,Math.round(Number(c.bpp)||0));
    if(!porCodigo[codigo]){porCodigo[codigo]={bpp:bpp,totalBultos:0};ordenCodigos.push(codigo);}
    if(porCodigo[codigo].bpp<=0&&bpp>0)porCodigo[codigo].bpp=bpp;
    porCodigo[codigo].totalBultos+=mov;
  });
  let totalPalletsViaje=0;
  ordenCodigos.forEach(function(k){const g=porCodigo[k];if(g.bpp>0)totalPalletsViaje+=Math.floor(g.totalBultos/g.bpp);});

  const lineas=[];
  lineas.push(window.DI_AGREGAR_VIAJE_?"🚛 *FALTANTE PARA COMPLETAR LA CARGA · VIAJE ABIERTO*":"🚛 *PRECARGA DE DESPACHO · PENDIENTE DE CONTROL*");
  if(cab.origenDestino)lineas.push("Destino: "+cab.origenDestino);
  lineas.push("DT: "+(cab.dt||"-")+" | PATENTE: "+(cab.patente||"-"));
  if(cab.ol)lineas.push("OL: "+cab.ol);
  lineas.push((window.DI_AGREGAR_VIAJE_?"TOTAL FALTANTE: ":"TOTAL VIAJE: ")+totalPalletsViaje+(totalPalletsViaje===1?" PALLET":" PALLETS"));
  lineas.push("CÓDIGOS: "+ordenCodigos.length);
  lineas.push("");

  let numero=0;
  diAgruparPorSector_(lista).forEach(function(sec){
    if(sec.sector.titulo){lineas.push("🚪 *"+sec.sector.titulo+"*");lineas.push("");}
    sec.codigos.forEach(function(grupo){
      numero++;
      lineas.push("*"+numero+") "+grupo.codigo+"*"+(grupo.descripcion?" - "+grupo.descripcion:""));
      lineas.push("Cantidad código: "+diCantidadTexto_(grupo.totalBultos,grupo.bpp));
      grupo.posiciones.forEach(function(pos,i){
        lineas.push("  📍 "+(grupo.posiciones.length>1?(i+1)+". ":"")+"Nave "+pos.nave+" | Pasillo "+pos.pasillo+" | Posición "+pos.posicion);
        lineas.push("     Vto: "+pos.vencimiento);
        if(pos.lote)lineas.push("     *LOTE: "+pos.lote+"*");
        lineas.push("     Retirar: "+diCantidadTexto_(pos.movimiento,grupo.bpp));
      });
      lineas.push("");
    });
  });

  // Resumen final: total por nave (una línea por nave).
  lineas.push("*RESUMEN*");
  diResumenNaves_(lista).forEach(function(r){lineas.push("Total pallets nave "+r.nave+": "+diResumenNaveTexto_(r));});
  lineas.push("Total códigos: "+ordenCodigos.length);
  return lineas.join("\n");
}

function diEnviarWhatsapp() {
  diSincronizarVistaDespacho_();

  const cambios =
    diObtenerCambios_();

  if (!cambios.length) {
    movT24AvisoIE_(
      "No hay posiciones modificadas."
    );

    return;
  }

  const texto =
    diConstruirDetalleTexto_(
      cambios
    );

  const mensaje =
    encodeURIComponent(
      texto
    );

  const esMovil =
    diEsDispositivoMovil_();

  const urlWhatsapp =
    esMovil
      ? "whatsapp://send?text=" +
        mensaje
      : "https://web.whatsapp.com/send?text=" +
        mensaje;

  diGuardarTodo({
    tipo:
      "WHATSAPP",

    url:
      urlWhatsapp
  });
}

function diImprimirPreparacion() {
  diSincronizarVistaDespacho_();

  const cambios =
    diObtenerCambios_();

  if (!cambios.length) {
    movT24AvisoIE_(
      "No hay posiciones modificadas."
    );

    return;
  }

  diGuardarTodo({
    tipo:
      "IMPRIMIR",

    html:
      diConstruirHtmlImpresion_(
        cambios
      )
  });
}

function diConstruirHtmlImpresion_(cambios){
  const accion="RETIRAR";
  const cab=diCabeceraPlan_();
  const tituloHoja=window.DI_AGREGAR_VIAJE_
    ?"FALTANTE PARA COMPLETAR LA CARGA · DT "+String(window.DI_AGREGAR_VIAJE_.dt||"")+" · "+String(window.DI_AGREGAR_VIAJE_.patente||"")
    :"PREPARACIÓN DE DESPACHO · A CONTROLAR";

  // Datos de transporte arriba, para registro.
  let datos="<table class='transporte'><tr>"+
    "<td><b>DT:</b> "+diEsc_(cab.dt||"-")+"</td>"+
    "<td><b>Patente:</b> "+diEsc_(cab.patente||"-")+"</td>"+
    "<td><b>OL:</b> "+diEsc_(cab.ol||"-")+"</td>"+
    "</tr><tr>"+
    "<td colspan='2'><b>Cliente / destino:</b> "+diEsc_(cab.origenDestino||"-")+"</td>"+
    "<td><b>Fecha:</b> "+diEsc_(new Date().toLocaleString("es-AR"))+"</td>"+
    "</tr></table>";

  let contenido="",numero=0;
  diAgruparPorSector_(cambios).forEach(function(sec){
    if(sec.sector.titulo)contenido+="<h2 class='sector'>🚪 "+diEsc_(sec.sector.titulo)+"</h2>";
    sec.codigos.forEach(function(grupo){
      numero++;
      let filas="";
      const conLote=grupo.posiciones.some(function(p){return !!p.lote;});
      grupo.posiciones.forEach(function(pos){
        filas+="<tr>"+
          "<td class='check'>☐</td>"+
          "<td>"+diEsc_(pos.nave)+"</td>"+
          "<td>"+diEsc_(pos.pasillo)+"</td>"+
          "<td>"+diEsc_(pos.posicion)+"</td>"+
          "<td>"+diEsc_(pos.vencimiento)+"</td>"+
          (conLote?"<td><b>"+diEsc_(pos.lote||"-")+"</b></td>":"")+
          "<td class='cantidad'>"+diEsc_(diCantidadTexto_(pos.movimiento,grupo.bpp))+"</td>"+
        "</tr>";
      });
      contenido+="<section class='producto'>"+
        "<h3>"+numero+". "+diEsc_(grupo.codigo)+" — "+diEsc_(grupo.descripcion)+"</h3>"+
        "<table><thead><tr><th>OK</th><th>Nave</th><th>Pasillo</th><th>Posición</th><th>Vencimiento</th>"+(conLote?"<th>Lote</th>":"")+"<th>"+accion+"</th></tr></thead>"+
        "<tbody>"+filas+"</tbody></table>"+
      "</section>";
    });
  });

  // Resumen final: total por nave.
  const resumen=diResumenNaves_(cambios);
  const codigos={};(cambios||[]).forEach(function(c){if(c&&c.codigo&&diMovimientoCambio_(c)>0)codigos[String(c.codigo).trim()]=true;});
  let res="<section class='resumen'><h2>Resumen</h2><table><tbody>";
  resumen.forEach(function(r){res+="<tr><td>Total pallets nave "+diEsc_(r.nave)+"</td><td class='cantidad'>"+diEsc_(diResumenNaveTexto_(r))+"</td></tr>";});
  res+="<tr><td>Total códigos</td><td class='cantidad'>"+Object.keys(codigos).length+"</td></tr></tbody></table></section>";

  return(
    "<!DOCTYPE html><html><head><meta charset='UTF-8'>"+
    "<title>"+diEsc_(tituloHoja)+"</title>"+
    "<style>"+
      "@page{size:A4;margin:15mm;}"+
      "body{font-family:Arial,sans-serif;color:#111;font-size:13px;}"+
      "h1{margin:0 0 8px;font-size:24px;}"+
      ".datos{margin-bottom:18px;padding-bottom:12px;border-bottom:2px solid #111;}"+
      ".transporte td{border:1px solid #333;padding:6px 8px;font-size:14px;}"+
      ".sector{font-size:19px;margin:22px 0 10px;padding:6px 10px;background:#111;color:#fff;page-break-after:avoid;}"+
      ".producto{margin-bottom:24px;page-break-inside:avoid;}"+
      "h3{font-size:16px;margin-bottom:8px;}"+
      "table{width:100%;border-collapse:collapse;}"+
      "th,td{border:1px solid #333;padding:8px;text-align:left;}"+
      "th{background:#eee;}"+
      ".check{font-size:20px;text-align:center;width:38px;}"+
      ".cantidad{font-weight:bold;}"+
      ".resumen{margin-top:26px;page-break-inside:avoid;}"+
      ".resumen h2{font-size:18px;margin-bottom:8px;}"+
    "</style></head><body>"+
      "<div class='datos'><h1>🚚 "+diEsc_(tituloHoja)+"</h1>"+datos+"</div>"+
      contenido+res+
    "</body></html>"
  );
}

function diCabeceraPlan_() {
  const destino =
    document.getElementById("diPlanDestino");

  const dt =
    document.getElementById("diPlanDt");

  const ol =
    document.getElementById("diPlanOl");

  const patente =
    document.getElementById("diPlanPatente");

  return {
    origenDestino:
      destino
        ? String(destino.value || "").trim()
        : "",

    dt:
      dt
        ? String(dt.value || "")
            .replace(/\D/g, "")
            .trim()
        : "",

    ol:
      ol
        ? String(ol.value || "")
            .trim()
            .toUpperCase()
        : "",

    patente:
      patente
        ? String(patente.value || "")
            .trim()
            .toUpperCase()
        : "",

    usuario:
      (
        typeof usuarioActivo !== "undefined" &&
        usuarioActivo
      )
        ? (
            usuarioActivo.nombre ||
            usuarioActivo.clave ||
            "APP"
          )
        : "APP"
  };
}

// Faltante de un viaje abierto: las líneas nuevas se suman al final de las que ya tenía (y a su plan, si lo tiene).
function diViajeConFaltante_(v,nuevas,dep){
 const copia=x=>Object.assign({},x);
 const base=Array.isArray(v.rows)&&v.rows.length?v.rows:(Array.isArray(v.plan)?v.plan:[]);
 const salida=Object.assign({},v,{deposito:dep,rows:base.map(copia).concat(nuevas.map(copia)),ultimaActualizacion:new Date().toLocaleString('es-AR')});
 if(Array.isArray(v.plan)&&v.plan.length)salida.plan=v.plan.map(copia).concat(nuevas.map(copia));
 return salida;
}

async function diGuardarTodo(accionPosterior,confirmacionCentralHecha){
 if(DI_GUARDANDO)return;
 const snap=diCrearSnapshotDespacho_(),dep=String(snap.deposito||diDeposito_()).trim().toUpperCase(),cab=snap.cabecera||{},cambios=snap.cambios||[];
 // Faltante de un viaje abierto (ver movAbrirFaltanteViaje_): se suma a ese viaje, no se crea otro.
 const agregar=window.DI_AGREGAR_VIAJE_||null;
 if(!cambios.length)return diEstado_('No hay posiciones seleccionadas.','warning');
 if(!cab.dt||!cab.patente)return diEstado_('Completá DT y patente.','warning');
 let viajeBase=null;
 if(agregar){
  viajeBase=typeof t24IELocalDetalle_==='function'?t24IELocalDetalle_(dep,agregar.viajeId):null;
  if(String(agregar.deposito||'')!==dep||!viajeBase||String(viajeBase.estado||'ABIERTO').toUpperCase()!=='ABIERTO'||String(viajeBase.tipo||'').toUpperCase()!=='EGRESO')
   return diEstado_('El viaje ya no está abierto en este depósito. Cerrá esta ventana y volvé a abrirlo desde Viajes pendientes.','warning');
 }else if(!diDTRevisarDuplicada_())return;
 if(!confirmacionCentralHecha){
  // El índice local/global cargado se revisó con diDTRevisarDuplicada_().
  // No esperar JSON para descontar del Layout local.
  if(!agregar)window.DI_DT_JSON_AUTORIZADA_={dep,dt:String(cab.dt),validado:false};
  if(typeof movT24ConfirmarMovimiento_!=='function')return diEstado_('No se pudo abrir confirmación.','warning');
  movT24ConfirmarMovimiento_(agregar
   ?'DESPACHO\n\nFALTANTE PARA LA DT '+cab.dt+' · '+cab.patente+'\n'+cambios.length+' líneas nuevas\n\nSe descontará localmente y se sumará a este mismo viaje.\n\n¿Continuar?'
   :'DESPACHO\n\nDT '+cab.dt+' · '+cab.patente+'\n'+cambios.length+' líneas preparadas\n\nSe descontará localmente y quedará pendiente de control.\n\n¿Continuar?',function(){diGuardarTodo(accionPosterior,true);});return;
 }
 if(!agregar){
  if(!window.DI_DT_JSON_AUTORIZADA_||window.DI_DT_JSON_AUTORIZADA_.dep!==dep||window.DI_DT_JSON_AUTORIZADA_.dt!==String(cab.dt))return diEstado_('La DT no coincide con la validación previa. Volvé a guardar.','warning');
  window.DI_DT_JSON_AUTORIZADA_=null;
 }
 const id=agregar?String(agregar.viajeId):typeof t24IELocalNuevoId_==='function'?t24IELocalNuevoId_(dep):'VJ_LOCAL_'+Date.now(),plan=[];
 const prefijoLinea=agregar?id+'_F'+Date.now().toString(36)+'_':id+'_L';
 cambios.forEach((x,i)=>{const bpp=Number(x.bpp)||0,total=Math.max(0,Math.round((Number(x.totalOriginal)||0)-(Number(x.totalFinal)||0)));
  if(total<=0)return;
  const linea={lineaId:prefijoLinea+i,idLineaLayout:String(x.idLineaLayout||''),codigo:String(x.codigo||''),descripcion:String(x.descripcion||''),vencimiento:String(x.vencimiento||''),lote:String(x.lote||''),nave:x.nave,pasillo:x.pasillo,posicion:x.posicion,bpp,pallets:bpp>0?Math.floor(total/bpp):0,bultos:bpp>0?total%bpp:total,totalBultos:total};
  if(agregar)linea.accionLayout='EGRESO_FALTANTE_VIAJE';
  plan.push(linea);
 });
 if(!plan.length)return diEstado_('No se preparó ninguna cantidad para descontar.','warning');
 DI_GUARDANDO=true;
 try{
 const viaje=agregar?diViajeConFaltante_(viajeBase,plan,dep):{viajeId:id,deposito:dep,dt:String(cab.dt||''),ol:String(cab.ol||''),patente:String(cab.patente||'').toUpperCase(),origenDestino:String(cab.origenDestino||''),tipo:'EGRESO',origenViaje:'PRE_DESPACHO',estado:'ABIERTO',estadoControl:'PENDIENTE',fechaMovimiento:new Date().toLocaleDateString('es-AR'),ultimaActualizacion:new Date().toLocaleString('es-AR'),plan,rows:plan.map(x=>Object.assign({},x))};
 // El faltante se registra como EGRESO del mismo viaje: así las líneas que ya estaban conservan su origen.
 const operacionLocal=typeof t24IELocalGuardar_==='function'
 ?t24IELocalGuardar_(dep,agregar?'EGRESO':'DESPACHO',viaje,{
   snapshot:snap,
   stock:{tipo:'EGRESO',cambios:cambios.map(c=>Object.assign({},c))}
 }):false;
if(!operacionLocal)return diEstado_('No se pudo guardar el despacho localmente.','danger');
 let ventanaAccion=null;
 if(accionPosterior&&accionPosterior.tipo!=='PREPARAR'){try{ventanaAccion=window.open('about:blank','_blank');}catch(e){console.warn('No se pudo reservar ventana para WhatsApp o impresión:',e);}}
 let layoutAplicado=false;
try{
 layoutAplicado=await diReflejarDespachoLocalExacto_(dep,cambios)===true;
}catch(e){
 console.warn('No se pudo actualizar el Layout local:',e);
}

let stockHabilitadoJSON=false;
try{
 const baseEstado=t24IELocalBase_(dep);
 const evento=(baseEstado.eventos||[]).find(e=>
  String(e.operacionId||'')===String(operacionLocal)&&
  String(e.viajeId||'')===id
 );

 if(evento&&evento.stockEstado==='ESPERANDO_LAYOUT_LOCAL'){
  evento.stockEstado=layoutAplicado?'PENDIENTE':'REQUIERE_CONCILIACION';
  evento.stockMensaje=layoutAplicado
   ?''
   :'No se confirmó descuento en Layout local. No enviar stock a JSON.';

  const key='T24_IE_OPERATIVO_V1_'+dep;
  const texto=JSON.stringify(baseEstado);
  localStorage.setItem(key,texto);
  if(localStorage.getItem(key)!==texto)
   throw Error('No se confirmó estado de sincronización física');

  stockHabilitadoJSON=layoutAplicado;
  if(typeof t24IEIncidenciasVisuales_==='function')
   t24IEIncidenciasVisuales_(dep,baseEstado);
 }else{
  console.warn('Despacho: evento físico sin estado de espera; requiere conciliación: '+id);
 }
}catch(e){
 console.warn('Despacho: no se pudo confirmar estado físico local: '+id,e);
}
 if(accionPosterior&&accionPosterior.tipo==='PREPARAR'&&typeof aeEnviar_==='function')aeEnviar_(Object.assign(aeViajeDe_(viaje),{dep}),accionPosterior.a);
 if(typeof t24GlobalForzar_==='function')setTimeout(t24GlobalForzar_,300);
 const mismaDT=String(document.getElementById('diPlanDt')?.value||'').trim()===String(cab.dt)&&String(document.getElementById('diPlanPatente')?.value||'').trim().toUpperCase()===String(cab.patente).toUpperCase();
 if(ventanaAccion&&accionPosterior){
  try{
   if(accionPosterior.tipo==='WHATSAPP')ventanaAccion.location.replace(accionPosterior.url);
   else if(accionPosterior.tipo==='IMPRIMIR'){ventanaAccion.document.open();ventanaAccion.document.write(accionPosterior.html||'');ventanaAccion.document.close();ventanaAccion.print();}
  }catch(e){console.warn('No se pudo completar WhatsApp o impresión:',e);}
 }
 if(mismaDT){DI_ITEMS={};DI_SECUENCIA=0;const l=document.getElementById('diContenedorItems');if(l)l.replaceChildren();diAgregarItem();['diPlanDestino','diPlanDt','diPlanOl','diPlanPatente','diPortonNave4'].forEach(k=>{const el=document.getElementById(k);if(el)el.value='';});}
 diActualizarBotones_();
diEstado_(
 stockHabilitadoJSON
  ?(agregar?'Faltante agregado a la DT '+cab.dt+' · descuento local confirmado · pendiente de sincronización JSON.':'DT '+cab.dt+' guardada · descuento local confirmado · pendiente de control y sincronización JSON.')
  :layoutAplicado
   ?'DT '+cab.dt+' y descuento local guardados; sincronización JSON retenida por falta de confirmación. Requiere conciliación.'
   :'DT '+cab.dt+' guardada; no se confirmó el descuento local. Stock pendiente de conciliación.',
 stockHabilitadoJSON?'success':'warning'
);
 if(mismaDT&&window.MOV_DI_MODAL_EGRESO_ACTIVO_===true&&typeof movCerrarSugerirDespacho_==='function')movCerrarSugerirDespacho_(true);
 }finally{DI_GUARDANDO=false;}
}

