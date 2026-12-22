
// kpis — funciones de Index (origen: Index). Sin cambios de lógica.
var T24_KPIS_CACHE_=null;

var T24_KPIS_CHARTS_={};

var T24_KPIS_LABELS_PLUGIN_={
  id:"t24KpisLabels",
  afterDatasetsDraw:function(chart,args,pluginOptions){
    const ctx=chart.ctx;
    const esPorcentajeGlobal=!!(pluginOptions&&pluginOptions.porcentaje===true);
    const ocupados={};

    ctx.save();
    ctx.font="bold 9px Arial";
    ctx.fillStyle="#111";
    ctx.strokeStyle="rgba(255,255,255,0.92)";
    ctx.lineWidth=3;
    ctx.textAlign="center";
    ctx.textBaseline="bottom";

    chart.data.datasets.forEach(function(ds,di){
      if(!ds||ds.mostrarNumero===false)return;

      const tipoDs=String(ds.type||chart.config.type||"bar").toLowerCase();
      if(tipoDs==="line"&&ds.mostrarNumero!==true)return;

      const meta=chart.getDatasetMeta(di);
      if(!meta||meta.hidden)return;

      meta.data.forEach(function(el,i){
        const raw=ds&&ds.data?ds.data[i]:null;
        const n=Number(raw);

        if(raw===null||raw===""||typeof raw==="undefined"||isNaN(n)||n===0)return;

        const pos=typeof el.tooltipPosition==="function"
          ? el.tooltipPosition()
          : {x:el.x,y:el.y};

        const texto=kpisTextoValorBarra_(
          n,
          esPorcentajeGlobal||!!(ds&&ds.esPorcentaje===true)
        );

        if(!texto)return;

        const bucket=Math.round(pos.x/22);
        const nivel=ocupados[bucket]||0;
        ocupados[bucket]=nivel+1;

        const yBase=pos.y-8-(nivel*11);
        const yTexto=Math.max(chart.chartArea.top+10,yBase);

        ctx.strokeText(texto,pos.x,yTexto);
        ctx.fillText(texto,pos.x,yTexto);
      });
    });

    ctx.restore();
  }
};

function kpisTextoValorBarra_(valor,esPorcentaje){
  const n=Number(valor);
  if(isNaN(n))return "";

  const decimales=n!==0&&Math.abs(n)<1?3:Math.abs(n-Math.round(n))>0.001?2:0;

  return n.toLocaleString("es-AR",{
    minimumFractionDigits:decimales,
    maximumFractionDigits:decimales
  })+(esPorcentaje?"%":"");
}

function kpisInicializarIndex_(){

  const dep=
    document.getElementById(
      "kpisDeposito"
    );

  const anio=
    document.getElementById(
      "kpisAnio"
    );

  const fecha=
    document.getElementById(
      "kpisFechaReferencia"
    );

  const clave=String(
    usuarioActivo &&
    usuarioActivo.clave ||
    ""
  ).toUpperCase();

  const activo=String(
    typeof obtenerDepositoActivo==="function"
      ? obtenerDepositoActivo()
      : "CAMPANA"
  ).toUpperCase();


  if(dep){

    if(clave==="ADMIN"){

      dep.disabled=false;

      if(
        activo==="CAMPANA" ||
        activo==="ESCOBAR 2"
      ){
        dep.value=activo;
      }

    }else{

      dep.disabled=true;

      dep.value=
        clave==="MARCELO"
          ? "ESCOBAR 2"
          : "CAMPANA";

    }

  }


  if(
    anio &&
    !anio.value
  ){
    anio.value=
      new Date().getFullYear();
  }


  if(
    fecha &&
    !fecha.value
  ){
    fecha.value=
      kpisFechaIsoCliente_(
        new Date()
      );
  }


  kpisCargarIndex_();
}

function kpisCargarIndex_(){

  const btn=
    document.getElementById(
      "btnKpisConsultar"
    );

  const ctx=
    typeof t24ContextoSesionDispositivo_==="function"
      ? t24ContextoSesionDispositivo_()
      : null;


  if(!ctx){

    kpisEstado_(
      "danger",
      "No se pudo validar la sesión."
    );

    return;
  }


  const req={

    ctx:ctx,

    deposito:
      document.getElementById(
        "kpisDeposito"
      ).value,

    anio:Number(
      document.getElementById(
        "kpisAnio"
      ).value ||
      new Date().getFullYear()
    ),

    cantidadAnios:Number(
      document.getElementById(
        "kpisCantidadAnios"
      ).value || 2
    ),

    tipoPeriodo:
      document.getElementById(
        "kpisTipoPeriodo"
      ).value,

    fechaReferencia:
      document.getElementById(
        "kpisFechaReferencia"
      ).value

  };


  if(btn){

    btn.disabled=true;

    btn.innerText=
      "Cargando...";

  }


  kpisEstado_(
    "info",
    "Leyendo KPI ya procesados..."
  );


  const kpisOk_=function(res){

      if(btn){

        btn.disabled=false;

        btn.innerText=
          "Consultar";

      }


      if(
        !res ||
        res.status!=="OK"
      ){

        kpisEstado_(
          "danger",
          res && res.message
            ? res.message
            : "No se pudo cargar KPI."
        );

        return;
      }


      T24_KPIS_CACHE_=res;


      document
        .getElementById(
          "kpisDeposito"
        )
        .value=res.deposito;


      kpisEstado_(
        (res.advertencias||[]).length
          ? "warning"
          : "success",

        (res.advertencias||[]).length
          ? res.advertencias.join(" | ")
          : "KPI cargados correctamente."
      );


      kpisRenderTodo_();

    };

  const kpisFalla_=function(err){

      if(btn){

        btn.disabled=false;

        btn.innerText=
          "Consultar";

      }

      kpisEstado_(
        "danger",
        "Error: "+
        (
          err && err.message
            ? err.message
            : err
        )
      );

    };

  // consultarPanelKpisV2App = panel + KXMIL CMQ + FEFO. Si el servidor todavía no la tiene, usa la de siempre.
  const kpisLlamar_=function(fn){
    const run=google.script.run
      .withSuccessHandler(kpisOk_)
      .withFailureHandler(function(err){
        if(fn!=="consultarPanelKpisApp"&&/is not a function|no es una funci|not found|no se encontr/i.test(String(err&&err.message||err))){kpisLlamar_("consultarPanelKpisApp");return;}
        kpisFalla_(err);
      });
    if(typeof run[fn]!=="function"){
      if(fn!=="consultarPanelKpisApp"){kpisLlamar_("consultarPanelKpisApp");return;}
      kpisFalla_(new Error("El servidor no tiene "+fn+". Volvé a importar los archivos."));
      return;
    }
    run[fn](req);
  };

  kpisLlamar_("consultarPanelKpisV2App");

}

function kpisRenderTodo_(){

  if(!T24_KPIS_CACHE_){
    return;
  }


  const p=
    T24_KPIS_CACHE_.periodo||{};


  const info=
    document.getElementById(
      "kpisPeriodoInfo"
    );


  if(info){

    info.innerText=
      (
        T24_KPIS_CACHE_.deposito||
        ""
      )+
      " · "+
      (
        p.nombre||
        T24_KPIS_CACHE_.tipoPeriodo||
        ""
      )+
      " · "+
      kpisFechaCorta_(p.desde)+
      " al "+
      kpisFechaCorta_(
        p.hastaConsulta||
        p.hasta
      );

  }


  kpisRenderKxmil_();
  kpisRenderFefo_();
kpisRenderConfiabilidad_();kpisRenderRoturas_();kpisRenderConciliacion_();
  kpisRenderCircuito_();

}

function kpisRenderKxmil_(){

  const r=
    T24_KPIS_CACHE_.kxmil||{};

  const ds=[];


  (r.anios||[])
  .forEach(
    function(a){

      const s=
        r.series &&
        r.series[String(a)] ||
        [];


      ds.push({

        label:String(a),

        data:
          s.map(
            function(x){
              return kpisNum_(
                x.kxmilPorcentaje
              );
            }
          ),

        tension:0.2,

        spanGaps:true

      });

    }
  );


  if(r.status==="OK"){

    ds.push({

label:"Límite",
type:"line",
borderWidth:2,
fill:false,
mostrarNumero:false,
      data:
        new Array(12)
        .fill(
          Number(
            r.limitePorcentaje||0
          )
        ),

      borderDash:[6,4],

      pointRadius:0

    });

  }


  kpisChart_(

    "kxmil",

    "kpisChartKxmil",

  "bar",

    (r.meses||[])
      .map(
        function(x){
          return String(x)
            .slice(0,3);
        }
      ),

    ds,

    "KXMIL %",

    false

  );

}

// FEFO · errores de rotación: barras = error de cada semana; línea = acumulado del año; punteada = límite (sobre el acumulado).
function kpisPrepararTarjetas_(){
  const conf=document.getElementById("kpisChartConfiabilidad"),h=conf&&conf.closest(".card-body")?conf.closest(".card-body").querySelector("h6"):null;
  if(h&&h.textContent.trim()==="Confiabilidad")h.textContent="Confiabilidad de inventario";
  if(document.getElementById("kpisChartFefo"))return;
  const kx=document.getElementById("kpisChartKxmil"),col=kx?kx.closest(".col-12"):null;
  if(!col||!col.parentNode)return;
  const n=document.createElement("div");n.className="col-12 col-xl-6";n.id="kpisColFefo";
  n.innerHTML="<div class='card border h-100'><div class='card-body'><h6 class='fw-bold'>FEFO · errores de rotación</h6><div class='kpis-chart'><canvas id='kpisChartFefo'></canvas></div><div id='kpisFefoNota' class='small text-muted mt-1'></div></div></div>";
  col.parentNode.insertBefore(n,col.nextSibling);
}

function kpisRenderFefo_(){
  kpisPrepararTarjetas_();
  const r=T24_KPIS_CACHE_&&T24_KPIS_CACHE_.fefo||{},sem=Array.isArray(r.semanas)?r.semanas:[],lim=Number(r.limite||2),x=r.resumen||{};
  const nota=document.getElementById("kpisFefoNota");
  if(nota)nota.innerHTML=r.status==="OK"&&x.ytd!==""?"Acumulado del año <b>"+kpisFmtPdf_(x.ytd,"%")+"</b> · límite "+kpisFmtPdf_(lim,"%")+" · "+(x.estado==="OK"?"<b class='text-success'>dentro del límite</b>":"<b class='text-danger'>supera el límite</b>")+" · "+(x.semanasConError||0)+" de "+(x.semanasConDato||0)+" semanas con error. El límite se mide sobre el acumulado, no por semana.":(r.status==="OK"?"Sin semanas cargadas para el año.":"");
  kpisChart_("fefo","kpisChartFefo","bar",sem.map(function(w){return "S"+w.semana;}),[
    {label:"Error de la semana %",data:sem.map(function(w){return kpisNum_(w.porcentaje);}),esPorcentaje:true},
    {label:"Acumulado del año %",type:"line",fill:false,mostrarNumero:false,data:sem.map(function(w){return kpisNum_(w.acumulado);}),spanGaps:true},
    {label:"Límite "+kpisFmtPdf_(lim,"%"),type:"line",fill:false,mostrarNumero:false,borderDash:[6,4],data:sem.map(function(){return lim;})}
  ],"%",false);
}

function kpisRenderConfiabilidad_(){

  const r=
    T24_KPIS_CACHE_
      .confiabilidad||{};

  const ds=[];


  (r.anios||[])
  .forEach(
    function(a){

      const s=
        r.series &&
        r.series[String(a)] ||
        [];


      ds.push({

        label:String(a),

        data:
          s.map(
            function(x){
              return kpisPct_(
                x.confiabilidad
              );
            }
          ),

        tension:0.2,

        spanGaps:true

      });

    }
  );


  if(r.status==="OK"){

    ds.push({

label:"Objetivo",
type:"line",
borderWidth:2,
fill:false,
mostrarNumero:false,
      data:
        new Array(12)
        .fill(
          kpisPct_(
            r.objetivo
          )
        ),

      borderDash:[6,4],

      pointRadius:0

    });

  }


  kpisChart_(

    "conf",

    "kpisChartConfiabilidad",

    "bar",

    (r.meses||[])
      .map(
        function(x){
          return String(x)
            .slice(0,3);
        }
      ),

    ds,

    "Confiabilidad %",

    true

  );

}

function kpisRenderRoturas_(){

  const r=
    T24_KPIS_CACHE_&&
    T24_KPIS_CACHE_.roturasInternas
      ? T24_KPIS_CACHE_.roturasInternas
      : {};

  const filas=
    Array.isArray(r.data)
      ? r.data.slice()
      : [];

  const meses=[
    "ENE","FEB","MAR","ABR","MAY","JUN",
    "JUL","AGO","SEP","OCT","NOV","DIC"
  ];

  const serie=meses.map(function(){
    return{
      operativa:null,
      estiba:null,
      pctOperativa:null,
      pctEstiba:null,
      limite:null,
      periodo:""
    };
  });

  filas.forEach(function(x){
    const m=Number(x.mes||0);
    if(m<1||m>12)return;

    const sal=Number(x.salidasMesBultos||0);
    const op=Number(x.operativaBultos||0);
    const es=Number(x.estibaBultos||0);
    const sinDato=sal===0&&op===0&&es===0;

    serie[m-1]={
      operativa:sinDato?null:kpisNum_(op),
      estiba:sinDato?null:kpisNum_(es),
      pctOperativa:sal?(op/sal)*100:null,
      pctEstiba:sal?(es/sal)*100:null,
      limite:
        x.limiteValor!=="" &&
        x.limiteValor!==null &&
        typeof x.limiteValor!=="undefined"
          ? Number(x.limiteValor)*100
          : null,
      periodo:String(x.periodo||"")
    };
  });

  kpisChart_(
    "rotBultos",
    "kpisChartRoturasBultos",
    "bar",
    meses,
    [
      {
        label:"Operativa",
        data:serie.map(function(x){return x.operativa;})
      },
      {
        label:"Estiba",
        data:serie.map(function(x){return x.estiba;})
      }
    ],
    "Bultos",
    false
  );

  kpisChart_(
    "rotKxmil",
    "kpisChartRoturasKxmil",
    "bar",
    meses,
    [
      {
        label:"Operativa % KXMIL",
        data:serie.map(function(x){return x.pctOperativa;}),
        esPorcentaje:true
      },
      {
        label:"Estiba % KXMIL",
        data:serie.map(function(x){return x.pctEstiba;}),
        esPorcentaje:true
      },
      {
        label:"Límite",
        type:"line",
        borderWidth:2,
        fill:false,
        mostrarNumero:false,
        data:serie.map(function(x){return x.limite;}),
        borderDash:[6,4],
        pointRadius:0
      }
    ],
    "KXMIL roturas (%)",
    false
  );

  const resumen=
    document.getElementById(
      "kpisRoturasResumen"
    );

  if(!resumen)return;

  const validas=filas.filter(function(x){
    return (
      Number(x.salidasMesBultos||0)>0 ||
      Number(x.operativaBultos||0)!==0 ||
      Number(x.estibaBultos||0)!==0
    );
  });

  if(!validas.length){
    resumen.innerHTML=
      "<b>Sin datos de roturas para los períodos disponibles.</b>";
    return;
  }

  const u=validas[validas.length-1];
  const op=Number(u.operativaBultos||0);
  const es=Number(u.estibaBultos||0);
  const dif=Number(u.diferenciaInventarioBultos||0);
  const tot=op+es;
  const sal=Number(u.salidasMesBultos||0);
  const pct=sal?(tot/sal)*100:null;

  let lectura="";
  if(tot===0){
    lectura="Sin roturas internas registradas en el período.";
  }else if(op>es){
    lectura="La mayor incidencia estuvo en roturas operativas.";
  }else if(es>op){
    lectura="La mayor incidencia estuvo en estiba.";
  }else{
    lectura="Operativa y estiba tuvieron el mismo peso.";
  }

  resumen.innerHTML=
    "<b>"+(u.periodo||("Mes "+u.mes))+"</b>"+
    " · Roturas del período: <b>"+kpisTextoValorBarra_(tot,false)+" bultos</b>"+
    " · Operativa: <b>"+kpisTextoValorBarra_(op,false)+"</b>"+
    " · Estiba: <b>"+kpisTextoValorBarra_(es,false)+"</b>"+
    (dif!==0
      ? " · Dif. inventario: <b>"+kpisTextoValorBarra_(dif,false)+"</b>"
      : "")+
    (pct!==null
      ? " · Incidencia: <b>"+kpisTextoValorBarra_(pct,true)+"</b> sobre salidas"
      : "")+
    " · "+lectura;
}

function kpisFilasConciliacion_(){
  const tipo=
    document.getElementById(
      "kpisTipoMovimiento"
    ).value;


  const diario=
    (
      T24_KPIS_CACHE_
        .conciliacion &&

      T24_KPIS_CACHE_
        .conciliacion.diario
    ) || [];


  return diario

  .filter(
    function(d){

      const f=
        kpisFechaObj_(
          d.fecha
        );

      return (
        !f ||
        f.getDay()!==0
      );

    }
  )

  .map(
    function(d){


      const pe=

        Number(
          d.entradasPendientesActualizacionSap||
          0
        ) +

        Number(
          d.entradasPendientesActualizacionCc||
          0
        );


      const ps=

        Number(
          d.salidasPendientesActualizacionSap||
          0
        ) +

        Number(
          d.salidasPendientesActualizacionCc||
          0
        );


      const ce=
        pe
          ? 0
          : Number(
              d.entradasCoinciden||
              0
            );


      const se=
        pe
          ? 0
          : Number(
              d.entradasSoloSap||
              0
            );


      const cce=
        pe
          ? 0
          : Number(
              d.entradasSoloCc||
              0
            );


      const de=
        ce+
        se+
        cce;


      const cs=
        ps
          ? 0
          : Number(
              d.salidasCoinciden||
              0
            )+
            Number(
              d.salidasCoincidenOtraFecha||
              0
            );


      const ss=
        ps
          ? 0
          : Number(
              d.salidasSoloSap||
              0
            );


      const ccs=
        ps
          ? 0
          : Number(
              d.salidasSoloCc||
              0
            );


      const an=
        ps
          ? 0
          : Number(
              d.salidasSapAnuladasCc||
              0
            );


      const ds=
        cs+
        ss+
        ccs+
        an;


      let x;


      if(tipo==="INGRESO"){

        x={

          fecha:d.fecha,

          proyectado:
            Number(
              d.entradasProyectadas||
              0
            ),

          sap:
            Number(
              d.sapEntrada||
              0
            ),

          cc:
            Number(
              d.ccEntrada||
              0
            ),

          num:ce,

          den:de,

          pend:pe>0

        };


      }else if(
        tipo==="EGRESO"
      ){

        x={

          fecha:d.fecha,

          proyectado:
            Number(
              d.salidasProyectadas||
              0
            ),

          sap:
            Number(
              d.sapSalida||
              0
            ),

          cc:
            Number(
              d.ccSalida||
              0
            ),

          num:cs,

          den:ds,

          pend:ps>0

        };


      }else{

        x={

          fecha:d.fecha,

          proyectado:
            Number(
              d.entradasProyectadas||
              0
            )+
            Number(
              d.salidasProyectadas||
              0
            ),

          sap:
            Number(
              d.sapEntrada||
              0
            )+
            Number(
              d.sapSalida||
              0
            ),

          cc:
            Number(
              d.ccViajesUnicos||
              0
            ),

          num:
            ce+
            cs,

          den:
            de+
            ds,

          pend:
            pe>0||
            ps>0

        };

      }


      x.fidelidad=

        x.den>0

          ? (
              x.num/
              x.den
            )*100

          : (
              x.pend ||
              (
                !x.sap &&
                !x.cc
              )

                ? null

                : 0
            );


      return x;

    }
  );

}

function kpisRenderConciliacion_(){

  if(!T24_KPIS_CACHE_){
    return;
  }


  const f=
    kpisFilasConciliacion_();


  const labels=
    f.map(
      function(x){
        return kpisFechaCorta_(
          x.fecha
        );
      }
    );


  kpisChart_(

    "proy",

    "kpisChartProyeccion",

    "bar",

    labels,

    [

      {
        label:"Proyectado",
        data:
          f.map(
            function(x){
              return x.proyectado;
            }
          )
      },

      {
        label:"Real CC",
        data:
          f.map(
            function(x){
              return x.cc;
            }
          )
      }

    ],

    "Viajes",

    false

  );


  kpisChart_(

    "fid",

    "kpisChartFidelidad",

   "bar",

    labels,

    [

      {
        label:
          "Fidelidad SAP / CC",

        data:
          f.map(
            function(x){
              return x.fidelidad;
            }
          ),

        tension:0.2,

        spanGaps:false
      }

    ],

    "Fidelidad %",

    true

  );

}

function kpisRenderCircuito_(){

  const p=
    T24_KPIS_CACHE_
      .circuito &&
    T24_KPIS_CACHE_
      .circuito.practico ||
    {};

  const dia=
    p.viajesPorDia||[];

  const hora=
    p.flujoPorHora||[];


  kpisChart_(

    "dia",

    "kpisChartCircuitoDiario",

    "bar",

    dia.map(
      function(x){
        return kpisFechaCorta_(
          x.fecha
        );
      }
    ),

    [
      {
        label:"Viajes",

        data:
          dia.map(
            function(x){
              return Number(
                x.viajes||0
              );
            }
          )
      }
    ],

    "Viajes",

    false

  );


  kpisChart_(

    "hora",

    "kpisChartCircuitoHora",

    "bar",

    hora.map(
      function(x){
        return String(
          x.hora
        )
        .padStart(
          2,
          "0"
        )+
        "h";
      }
    ),

    [
      {
        label:"Viajes",

        data:
          hora.map(
            function(x){
              return Number(
                x.viajes||0
              );
            }
          )
      }
    ],

    "Viajes",

    false

  );

}

function kpisChart_(
  clave,
  id,
  tipo,
  labels,
  datasets,
  eje,
  porcentaje
){

  if(
    T24_KPIS_CHARTS_[clave]
  ){
    try{
      T24_KPIS_CHARTS_[clave].destroy();
    }catch(e){}
  }

  const c=
    document.getElementById(id);

  if(
    !c ||
    typeof Chart==="undefined"
  ){
    return;
  }

  const ds=(datasets||[])
    .map(function(x){
      const copia=Object.assign({},x);

      if(copia.type==="line"){
        copia.borderWidth=2;
        copia.borderRadius=0;
        copia.pointRadius=0;
        copia.tension=0.2;
      }else{
        copia.borderWidth=1;
        copia.borderRadius=6;
        copia.maxBarThickness=34;
        copia.categoryPercentage=0.72;
        copia.barPercentage=0.82;
      }

      return copia;
    });

  T24_KPIS_CHARTS_[clave]=
    new Chart(
      c.getContext("2d"),
      {
        type:tipo,

        data:{
          labels:labels,
          datasets:ds
        },

        plugins:[
          T24_KPIS_LABELS_PLUGIN_
        ],

        options:{
          responsive:true,
          maintainAspectRatio:false,

          layout:{
            padding:{
              top:44,
              right:10,
              left:10,
              bottom:4
            }
          },

          interaction:{
            mode:"index",
            intersect:false
          },

          plugins:{
            legend:{
              position:"bottom"
            },
            t24KpisLabels:{
              porcentaje:porcentaje===true
            }
          },

          scales:{
            x:{
              ticks:{
                autoSkip:false,
                maxRotation:0,
                minRotation:0
              }
            },
            y:{
              beginAtZero:!porcentaje,
              max:porcentaje?100:undefined,
              grace:porcentaje?"8%":"14%",
              ticks:{
                callback:function(v){
                  return porcentaje ? v+"%" : v;
                }
              },
              title:{
                display:true,
                text:eje
              }
            }
          }

        }

      }
    );
}

function kpisFmtPdf_(valor, sufijo){

  if(
    valor===null ||
    valor==="" ||
    typeof valor==="undefined" ||
    isNaN(Number(valor))
  ){
    return "-";
  }

  const n=Number(valor);
  // 01/12/2026: de 10 para arriba, hasta 2 decimales y sin redondear para arriba (99,99% no puede mostrarse como 100,0%).
  if(Math.abs(n)>=10){
    const piso=Math.floor(n*100+1e-9)/100;
    return piso.toLocaleString("es-AR",{minimumFractionDigits:1,maximumFractionDigits:2})+(sufijo||"");
  }
  let dec=0;

  if(Math.abs(n)<0.01){
    dec=4;
  }else if(Math.abs(n)<1){
    dec=3;
  }else if(Math.abs(n)<10){
    dec=2;
  }else{
    dec=1;
  }

  return n.toLocaleString("es-AR",{
    minimumFractionDigits:dec,
    maximumFractionDigits:dec
  })+(sufijo||"");
}

// Informe de KPI's: una portada con el resumen y una hoja por KPI (qué mide, lectura del período, gráfico entero y tabla).
// Cada hoja se arma como HTML tamaño A4, se pasa a imagen y se agrega al PDF; la portada además se baja como imagen para WhatsApp.
function kpisInformeDatos_(){
 const r=T24_KPIS_CACHE_||{},anio=String(r.anio||""),M=["ENE","FEB","MAR","ABR","MAY","JUN","JUL","AGO","SEP","OCT","NOV","DIC"];
 const ok=function(v){return v!==""&&v!==null&&typeof v!=="undefined"&&!isNaN(Number(v));};
 const confS=((r.confiabilidad&&r.confiabilidad.series&&r.confiabilidad.series[anio])||[]),kxS=((r.kxmil&&r.kxmil.series&&r.kxmil.series[anio])||[]);
 const conf=confS.filter(function(x){return x&&ok(x.confiabilidad);}),kxs=kxS.filter(function(x){return x&&ok(x.kxmilPorcentaje);});
 const cf=conf.length?conf[conf.length-1]:null,cfAnt=conf.length>1?conf[conf.length-2]:null,kx=kxs.length?kxs[kxs.length-1]:null,kxAnt=kxs.length>1?kxs[kxs.length-2]:null;
 const rots=(r.roturasInternas&&Array.isArray(r.roturasInternas.data)?r.roturasInternas.data:[]).filter(function(x){return Number(x.salidasMesBultos||0)>0||Number(x.operativaBultos||0)!==0||Number(x.estibaBultos||0)!==0;});
 const rot=rots.length?rots[rots.length-1]:null,rotAnt=rots.length>1?rots[rots.length-2]:null;
 const filas=typeof kpisFilasConciliacion_==="function"?kpisFilasConciliacion_():[];
 /* 01/12/2026: Proyectado / Real = viajes proyectados y viajes registrados en SAP, solo en los días con proyección cargada y con SAP disponible (igual que el mail del Circuito). */
 const tipoMov=String(((document.getElementById("kpisTipoMovimiento")||{}).value)||"AMBOS").toUpperCase();
 const conc=r.conciliacion||{},sapHastaC=String((((conc.cobertura||{})[r.deposito])||{}).sapHasta||"").slice(0,10);
 let totalProy=0,totalReal=0;
 (conc.diario||[]).forEach(function(x){const fe=String(x.fecha||"").slice(0,10);const f0=kpisFechaObj_(fe);if(f0&&f0.getDay()===0)return;if(sapHastaC&&fe>sapHastaC)return;const ing=Number(x.sapEntrada||0)+Number(x.sapEntradaManual||0),egr=Number(x.sapSalida||0);const pr=tipoMov==="INGRESO"?Number(x.entradasProyectadas||0):tipoMov==="EGRESO"?Number(x.salidasProyectadas||0):Number(x.entradasProyectadas||0)+Number(x.salidasProyectadas||0);if(!(pr>0))return;totalProy+=pr;totalReal+=tipoMov==="INGRESO"?ing:tipoMov==="EGRESO"?egr:ing+egr;});
 /* Fidelidad del período ponderada por viajes (un día con pocos viajes no pesa igual que uno con muchos). */
 const fids=filas.filter(function(x){return ok(x.fidelidad);}),numF=filas.reduce(function(a,x){return a+Number(x.num||0);},0),denF=filas.reduce(function(a,x){return a+Number(x.den||0);},0),fid=denF>0?numF/denF*100:(fids.length?fids.reduce(function(a,x){return a+Number(x.fidelidad);},0)/fids.length:null);
 const cp=(r.circuito&&r.circuito.practico)||{},dias=cp.viajesPorDia||[],horas=cp.flujoPorHora||[];
 const viajes=dias.reduce(function(a,x){return a+Number(x.viajes||0);},0);
 const pico=function(arr,campo){return arr.reduce(function(b,x){const v=Number(x&&x.viajes||0);return !b||v>b.v?{k:String(x&&x[campo]||"-"),v:v}:b;},null);};
 const picoDia=pico(dias,"fecha"),picoHora=pico(horas,"hora");
 const franja=r.franjaLlegada&&r.franjaLlegada.status==="OK"?r.franjaLlegada:null;
 const d={r:r,anio:anio,M:M,ok:ok,confS:confS,kxS:kxS,cf:cf,cfAnt:cfAnt,kx:kx,kxAnt:kxAnt,rots:rots,rot:rot,rotAnt:rotAnt,filas:filas,totalProy:totalProy,totalReal:totalReal,fid:fid,fids:fids,dias:dias,horas:horas,viajes:viajes,picoDia:picoDia,picoHora:picoHora,franja:franja};
 d.cfVal=cf?kpisPct_(cf.confiabilidad):null;d.cfObj=cf?kpisPct_(cf.objetivo||((r.confiabilidad||{}).objetivo)):kpisPct_((r.confiabilidad||{}).objetivo);d.cfPrev=cfAnt?kpisPct_(cfAnt.confiabilidad):null;
 d.kxVal=kx?Number(kx.kxmilPorcentaje):null;d.kxLim=kx?Number(kx.limitePorcentaje||((r.kxmil||{}).limitePorcentaje)):(ok((r.kxmil||{}).limitePorcentaje)?Number(r.kxmil.limitePorcentaje):null);d.kxPrev=kxAnt?Number(kxAnt.kxmilPorcentaje):null;
 d.rotOp=rot?Number(rot.operativaBultos||0):0;d.rotEst=rot?Number(rot.estibaBultos||0):0;d.rotTot=d.rotOp+d.rotEst;d.rotSal=rot?Number(rot.salidasMesBultos||0):0;d.rotPct=d.rotSal?(d.rotTot/d.rotSal)*100:null;
 d.rotOpAnt=rotAnt?Number(rotAnt.operativaBultos||0):null;d.rotEstAnt=rotAnt?Number(rotAnt.estibaBultos||0):null;
 const fe=r.fefo||{};d.fefo=fe.status==="OK"?fe:null;d.fefoRes=d.fefo?d.fefo.resumen||{}:{};d.fefoLim=d.fefo?Number(d.fefo.limite||2):2;d.fefoErr=d.fefo?(d.fefo.semanas||[]).filter(function(w){return Number(w.porcentaje)>0;}):[];
 return d;
}

function kpisInformeTextos_(d){
 const f=kpisFmtPdf_,n=function(v){return kpisTextoValorBarra_(v,false);},pp=function(v,dec){return Math.abs(v).toFixed(dec).replace(".",",")+" p.p.";};
 const t={};
 if(d.cf){
  t.conf="La confiabilidad de inventario de "+(d.cf.mesNombre||"el último inventario").toLowerCase()+" fue "+f(d.cfVal,"%")+(d.cfObj!==null?" con un objetivo de "+f(d.cfObj,"%"):"")+". ";
  if(d.cfObj!==null)t.conf+=d.cfVal>=d.cfObj?"Cumple el objetivo. ":"Queda por debajo del objetivo; conviene revisar las diferencias del inventario. ";
  if(d.cfPrev!==null){const x=d.cfVal-d.cfPrev;t.conf+=x>0?"Mejora "+pp(x,2)+" frente a "+String(d.cfAnt.mesNombre||"el mes anterior").toLowerCase()+" ("+f(d.cfPrev,"%")+").":x<0?"Baja "+pp(x,2)+" frente a "+String(d.cfAnt.mesNombre||"el mes anterior").toLowerCase()+" ("+f(d.cfPrev,"%")+").":"Se mantiene igual que el mes anterior.";}
 }else t.conf="Todavía no hay confiabilidad de inventario cargada para el año consultado.";
 if(d.kx){
  t.kx="El KXMIL CMQ de "+String(d.kx.mesNombre||"el último período").toLowerCase()+" fue "+f(d.kxVal,"%")+(d.kxLim!==null?" frente a un límite de "+f(d.kxLim,"%"):"")+". ";
  if(d.kxLim!==null)t.kx+=d.kxVal<=d.kxLim?"Está dentro del límite. ":"Supera el límite: conviene revisar si lo explican las roturas o las diferencias de inventario. ";
  if(d.kxPrev!==null){const x=d.kxVal-d.kxPrev;t.kx+=x<0?"Mejora "+pp(x,4)+" frente al período anterior.":x>0?"Sube "+pp(x,4)+" frente al período anterior.":"Sin variación frente al período anterior.";}
 }else t.kx="Todavía no hay KXMIL CMQ cargado para el año consultado.";
 if(d.rot){
  t.rot="En "+String(d.rot.periodo||("el mes "+d.rot.mes))+" se registraron "+n(d.rotTot)+" bultos de rotura interna: "+n(d.rotOp)+" operativos y "+n(d.rotEst)+" de estiba"+(d.rotPct!==null?" ("+kpisTextoValorBarra_(d.rotPct,true)+" de las salidas)":"")+". ";
  if(d.rotOpAnt!==null){t.rot+="En el período anterior fueron "+n(d.rotOpAnt)+" operativos y "+n(d.rotEstAnt)+" de estiba. ";}
  t.rot+=d.rotTot===0?"No hubo roturas internas.":d.rotOp>d.rotEst?"El mayor peso está en las roturas operativas.":d.rotEst>d.rotOp?"El mayor peso está en estiba.":"Operativa y estiba pesan lo mismo.";
 }else t.rot="No hay roturas internas registradas para el año consultado.";
 if(d.filas.length){const x=d.totalReal-d.totalProy;t.proy="En los días con proyección cargada, SAP registró "+n(d.totalReal)+" viajes frente a "+n(d.totalProy)+" proyectados. "+(x===0?"El real coincidió con la proyección.":x<0?"El real quedó "+n(Math.abs(x))+" viajes por debajo de lo proyectado.":"El real superó la proyección en "+n(Math.abs(x))+" viajes.");}
 else t.proy="No hay datos de proyección para el período.";
 if(d.fid!==null){t.fid="La fidelidad del período fue "+f(d.fid,"%")+". "+(d.fid>=95?"SAP y el circuito coinciden en un nivel muy alto.":d.fid>=85?"Es razonable, aunque hay margen para reducir diferencias entre SAP y el circuito.":"Hay una brecha importante entre SAP y el circuito; conviene revisar los días con desvío.");}
 else t.fid="No hay datos de fidelidad para el período.";
 if(d.fefo&&d.fefoRes.ytd!==""){const z=d.fefoRes;t.fefo="El acumulado del año de errores de rotación es "+f(z.ytd,"%")+" frente a un límite de "+f(d.fefoLim,"%")+": "+(z.estado==="OK"?"dentro del límite. ":"supera el límite. ")+"Hubo error en "+n(z.semanasConError)+" de "+n(z.semanasConDato)+" semanas cargadas"+(z.peorSemana?"; la más alta fue la semana "+z.peorSemana+" ("+f(z.peorPorcentaje,"%")+")":"")+". La última semana cargada es la "+z.ultimaSemana+" con "+f(z.ultimoPorcentaje,"%")+".";}
 else t.fefo="Todavía no hay semanas de FEFO cargadas para el año consultado.";
 t.circ=d.viajes?"En el período hubo "+n(d.viajes)+" viajes en circuito"+(d.dias.length?", "+n(Math.round(d.viajes/d.dias.length*10)/10)+" por día en promedio":"")+"."+(d.picoDia&&d.picoDia.v?" El día con más viajes fue el "+kpisFechaCorta_(d.picoDia.k)+" ("+n(d.picoDia.v)+").":""):"No hay viajes de circuito en el período.";
 t.hora=d.franja?"La mayor llegada de camiones fue "+d.franja.texto+" ("+n(d.franja.viajes)+" camiones en el período). Sirve para organizar personal y muelles en las horas pico.":d.picoHora&&d.picoHora.v?"La mayor concentración fue a las "+String(d.picoHora.k).padStart(2,"0")+" h con "+n(d.picoHora.v)+" viajes. Sirve para organizar personal y muelles en las horas pico.":"No hay distribución horaria para el período.";
 const partes=[];if(d.cfVal!==null)partes.push("Confiabilidad de inventario "+f(d.cfVal,"%"));if(d.kxVal!==null)partes.push("KXMIL "+f(d.kxVal,"%"));if(d.rot)partes.push("Roturas "+n(d.rotTot)+" bultos");if(d.fid!==null)partes.push("Fidelidad "+f(d.fid,"%"));if(d.fefo&&d.fefoRes.ytd!=="")partes.push("FEFO acumulado "+f(d.fefoRes.ytd,"%"));
 t.resumen=partes.length?partes.join(" · ")+".":"Sin datos suficientes para resumir el período.";
 return t;
}

async function kpisDescargarInformePdf_(){
 if(!T24_KPIS_CACHE_){alert("Primero consultá KPI.");return;}
 if(!window.jspdf||!window.jspdf.jsPDF){alert("No se pudo cargar la librería PDF.");return;}
 const d=kpisInformeDatos_(),t=kpisInformeTextos_(d),r=d.r,p=r.periodo||{},f=kpisFmtPdf_,n=function(v){return kpisTextoValorBarra_(v,false);};
 /* 01/12/2026: si el último mes cargado no es el del período, se aclara ("Último cargado: OCTUBRE"). */
 const MESES_P=["ENERO","FEBRERO","MARZO","ABRIL","MAYO","JUNIO","JULIO","AGOSTO","SEPTIEMBRE","OCTUBRE","NOVIEMBRE","DICIEMBRE"],mesPer=MESES_P[Number(String(p.hastaConsulta||p.hasta||p.desde||"").slice(5,7))-1]||"";
 const mesCarga=function(m){m=String(m||"");return mesPer&&m.toUpperCase()!==mesPer?"Último cargado: "+m:m;};
 const esc=function(v){return String(v===null||typeof v==="undefined"?"":v).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");};
 const img=function(id){const c=document.getElementById(id);return c&&typeof c.toDataURL==="function"?c.toDataURL("image/png",1):"";};
 const flecha=function(act,ant,menorMejor){if(act===null||ant===null||isNaN(act)||isNaN(ant))return"";const x=act-ant;if(Math.abs(x)<1e-9)return"<span style='color:#6b7280'>= igual que el anterior</span>";const mejora=menorMejor?x<0:x>0;return"<span style='color:"+(mejora?"#15803d":"#b91c1c")+"'>"+(x>0?"▲":"▼")+" "+(mejora?"mejora":"empeora")+" vs anterior</span>";};
 const sub=esc((r.deposito||"-")+" · "+(p.nombre||r.tipoPeriodo||"-")+" · "+kpisFechaCorta_(p.desde)+" al "+kpisFechaCorta_(p.hastaConsulta||p.hasta)+" · Año "+d.anio);
 const cab=function(titulo){return"<div style='background:linear-gradient(135deg,#17324d,#244f78);color:#fff;border-radius:18px;padding:22px 26px;'><div style='font-size:13px;letter-spacing:1px;opacity:.85;font-weight:700'>T24 LOGÍSTICA · INFORME DE KPI'S</div><div style='font-size:30px;font-weight:900;margin-top:6px'>"+esc(titulo)+"</div><div style='font-size:15px;margin-top:6px;opacity:.95'>"+sub+"</div></div>";};
 const pie=function(i,tot){return"<div style='position:absolute;left:34px;right:34px;bottom:22px;display:flex;justify-content:space-between;font-size:11px;color:#6b7280'><span>Generado "+esc(new Date().toLocaleString("es-AR"))+"</span><span>Hoja "+i+" de "+tot+"</span></div>";};
 const tarjeta=function(tit,val,detalle,extra,color){return"<div style='background:#fff;border:1px solid #d7dee7;border-left:8px solid "+color+";border-radius:14px;padding:16px 18px;'><div style='font-size:13px;font-weight:800;color:#5b6777;letter-spacing:.5px'>"+esc(tit)+"</div><div style='font-size:32px;font-weight:900;color:#111827;margin-top:6px'>"+esc(val)+"</div><div style='font-size:13px;color:#4b5563;margin-top:6px'>"+esc(detalle)+"</div><div style='font-size:13px;font-weight:700;margin-top:6px'>"+(extra||"")+"</div></div>";};
 const tabla=function(enc,filas){if(!filas.length)return"<div style='font-size:13px;color:#6b7280'>Sin datos para la tabla.</div>";return"<table style='width:100%;border-collapse:collapse;font-size:13px'><thead><tr>"+enc.map(function(h,i){return"<th style='background:#eef2f7;border:1px solid #d7dee7;padding:6px 8px;text-align:"+(i?"right":"left")+"'>"+esc(h)+"</th>";}).join("")+"</tr></thead><tbody>"+filas.map(function(fl){return"<tr>"+fl.map(function(c,i){return"<td style='border:1px solid #e5e7eb;padding:5px 8px;text-align:"+(i?"right":"left")+"'>"+c+"</td>";}).join("")+"</tr>";}).join("")+"</tbody></table>";};
 const hojaKpi=function(titulo,queMide,lectura,imagen,tablaHtml){return cab(titulo)+"<div style='display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:16px'><div style='background:#fff;border:1px solid #dbe3ec;border-radius:14px;padding:14px 16px'><div style='font-size:12px;font-weight:800;color:#2563eb;letter-spacing:.5px'>QUÉ MIDE</div><div style='font-size:14px;line-height:1.5;color:#374151;margin-top:6px'>"+esc(queMide)+"</div></div><div style='background:#fff;border:1px solid #dbe3ec;border-radius:14px;padding:14px 16px'><div style='font-size:12px;font-weight:800;color:#15803d;letter-spacing:.5px'>LECTURA DEL PERÍODO</div><div style='font-size:14px;line-height:1.5;color:#374151;margin-top:6px'>"+esc(lectura)+"</div></div></div><div style='background:#fff;border:1px solid #dbe3ec;border-radius:14px;padding:12px;margin-top:14px'>"+(imagen?"<img src='"+imagen+"' style='width:100%;max-height:520px;object-fit:contain;display:block'>":"<div style='padding:40px;text-align:center;color:#6b7280'>Gráfico no disponible.</div>")+"</div><div style='background:#fff;border:1px solid #dbe3ec;border-radius:14px;padding:12px 14px;margin-top:14px'>"+tablaHtml+"</div>";};
 const estado=function(ok){return ok?"<b style='color:#15803d'>OK</b>":"<b style='color:#b91c1c'>Fuera</b>";};
 const tConf=tabla(["Mes","Confiabilidad de inventario","Objetivo","Estado"],d.confS.filter(function(x){return x&&d.ok(x.confiabilidad);}).map(function(x){const v=kpisPct_(x.confiabilidad),o=kpisPct_(x.objetivo);return[esc(x.mesNombre||""),f(v,"%"),f(o,"%"),estado(o===null||v>=o)];}));
 const tKx=tabla(["Mes","KXMIL CMQ","Límite","Margen","Estado","Observación"],d.kxS.filter(function(x){return x&&d.ok(x.kxmilPorcentaje);}).map(function(x){const v=Number(x.kxmilPorcentaje),l=Number(x.limitePorcentaje||0);return[esc(x.mesNombre||""),f(v,"%"),f(l,"%"),l?(f(Math.abs(l-v)," pp")+(l-v>=0?" bajo el límite":" sobre el límite")):"-",estado(!l||v<=l),esc(x.observacion||"")];}));
 const tRot=tabla(["Período","Operativa","Estiba","Total","% salidas"],d.rots.map(function(x){const o=Number(x.operativaBultos||0),e=Number(x.estibaBultos||0),s=Number(x.salidasMesBultos||0);return[esc(x.periodo||("Mes "+x.mes)),n(o),n(e),"<b>"+n(o+e)+"</b>",s?kpisTextoValorBarra_((o+e)/s*100,true):"-"];}));
 const tProy=tabla(["Concepto","Viajes"],[["Proyectados",n(d.totalProy)],["Reales (CC)",n(d.totalReal)],["Diferencia",n(d.totalReal-d.totalProy)],["Días con dato",n(d.filas.length)]]);
 const fv=d.fids.map(function(x){return Number(x.fidelidad);}),tFid=tabla(["Concepto","Valor"],fv.length?[["Promedio",f(d.fid,"%")],["Mejor día",f(Math.max.apply(null,fv),"%")],["Peor día",f(Math.min.apply(null,fv),"%")],["Días con dato",n(fv.length)]]:[]);
 const tCirc=tabla(["Concepto","Valor"],d.dias.length?[["Viajes del período",n(d.viajes)],["Promedio por día",n(Math.round(d.viajes/d.dias.length*10)/10)],["Día con más viajes",d.picoDia?kpisFechaCorta_(d.picoDia.k)+" ("+n(d.picoDia.v)+")":"-"]]:[]);
 const tHora=tabla(["Hora","Viajes"],d.horas.filter(function(x){return Number(x.viajes||0)>0;}).map(function(x){return[String(x.hora).padStart(2,"0")+" h",n(Number(x.viajes||0))];}));
 const tFefo=tabla(["Semana","Error","Acumulado","Detalle"],d.fefoErr.map(function(w){return["Semana "+w.semana,f(w.porcentaje,"%"),f(w.acumulado,"%"),(w.detalle||[]).length?w.detalle.map(function(x){return"<b>"+esc(x.codigo)+"</b> salió "+esc(x.vtoSalio)+", debió salir "+esc(x.vtoDebio);}).join("<br>"):"<span style='color:#b45309'>sin detalle</span>"];}));
 const notaPp="<div style='font-size:11px;color:#6b7280;margin-top:10px'><b>p.p. / pp (puntos porcentuales):</b> diferencia directa entre dos porcentajes. Ej.: de 0,040% a 0,023% hay 0,017 pp. En KXMIL, el margen es cuánto falta para llegar al límite.</div>";
 const hojas=[];
 hojas.push(cab("Resumen ejecutivo")+"<div style='background:#fff;border:1px solid #dbe3ec;border-radius:14px;padding:14px 18px;margin-top:16px;font-size:15px;line-height:1.55;color:#1f2937'><b>Resumen del período:</b> "+esc(t.resumen)+"</div><div style='display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-top:16px'>"+
  tarjeta("CONFIABILIDAD DE INVENTARIO",d.cfVal!==null?f(d.cfVal,"%"):"SIN DATO",(d.cf?mesCarga(d.cf.mesNombre)+" · ":"")+(d.cfObj!==null?"Objetivo "+f(d.cfObj,"%"):""),flecha(d.cfVal,d.cfPrev,false),"#2f855a")+
  tarjeta("KXMIL",d.kxVal!==null?f(d.kxVal,"%"):"SIN DATO",(d.kx?mesCarga(d.kx.mesNombre)+" · ":"")+(d.kxLim!==null?"Límite "+f(d.kxLim,"%"):""),flecha(d.kxVal,d.kxPrev,true),"#2b6cb0")+
  tarjeta("ROTURAS INTERNAS",d.rot?n(d.rotTot)+" bultos":"SIN DATO",d.rot?"Operativa "+n(d.rotOp)+" · Estiba "+n(d.rotEst):"",d.rotAnt?flecha(d.rotTot,d.rotOpAnt+d.rotEstAnt,true):"","#c05621")+
  tarjeta("PROYECCIÓN / REAL",n(d.totalProy)+" / "+n(d.totalReal),"Viajes proyectados / reales (SAP), días con proyección","","#6b46c1")+
  tarjeta("FIDELIDAD SAP / CC",d.fid!==null?f(d.fid,"%"):"SIN DATO","Del período (sobre el total de viajes)","","#2c7a7b")+
  tarjeta("CIRCUITO DE CAMIONES",n(d.viajes)+" viajes",d.franja?"Mayor llegada "+d.franja.desde+" a "+d.franja.hasta+" h":d.picoHora&&d.picoHora.v?"Hora pico "+String(d.picoHora.k).padStart(2,"0")+" h":"Total del período","","#b7791f")+
  tarjeta("FEFO · ROTACIÓN",d.fefo&&d.fefoRes.ytd!==""?f(d.fefoRes.ytd,"%"):"SIN DATO",d.fefo&&d.fefoRes.ytd!==""?"Acumulado del año · Límite "+f(d.fefoLim,"%"):"",d.fefo&&d.fefoRes.ytd!==""?(d.fefoRes.estado==="OK"?"<span style='color:#15803d'>dentro del límite</span>":"<span style='color:#b91c1c'>supera el límite</span>"):"","#7b1e3a")+
  "</div><div style='background:#fff;border:1px solid #dbe3ec;border-radius:14px;padding:14px 18px;margin-top:16px;font-size:14px;line-height:1.6;color:#374151'><div style='margin-bottom:6px'><b>Confiabilidad de inventario:</b> "+esc(t.conf)+"</div><div style='margin-bottom:6px'><b>KXMIL:</b> "+esc(t.kx)+"</div><div style='margin-bottom:6px'><b>FEFO:</b> "+esc(t.fefo)+"</div><div><b>Roturas:</b> "+esc(t.rot)+"</div></div>"+notaPp);
 hojas.push(hojaKpi("Confiabilidad de inventario","Porcentaje de coincidencia entre el stock contado en el inventario general del mes y el stock del sistema. Cuanto más cerca del 100%, más confiable es el stock. Objetivo: "+(d.cfObj!==null?f(d.cfObj,"%"):"99,50%")+".",t.conf,img("kpisChartConfiabilidad"),tConf));
 hojas.push(hojaKpi("KXMIL CMQ","KXMIL informado mensualmente por CMQ: pérdidas por roturas y diferencias sobre lo despachado, en porcentaje. Cuanto más bajo, mejor; tiene que quedar por debajo del límite del depósito (Campana 0,04% · Escobar 2 0,06%). Margen: cuántos puntos porcentuales (pp) faltan para llegar al límite.",t.kx,img("kpisChartKxmil"),tKx+notaPp));
 hojas.push(hojaKpi("FEFO · errores de rotación","Porcentaje de error de rotación (no se respetó el primer vencimiento en salir) informado por semana. El límite de "+f(d.fefoLim,"%")+" se mide sobre el acumulado del año, por eso una semana puede dar alta y el año seguir dentro del límite. Barras: error de cada semana; línea: acumulado del año; punteada: límite.",t.fefo,img("kpisChartFefo"),tFefo));
 hojas.push(hojaKpi("Roturas operativas y de estiba","Bultos rotos registrados internamente en cada período de inventario: operativa (manipulación, preparación y carga) y estiba (daños en la estiba o por caída). Permite ver dónde se concentran las roturas.",t.rot,img("kpisChartRoturasBultos"),tRot));
 hojas.push(hojaKpi("Proyección vs real","Compara los viajes que se proyectaron para cada día con los viajes reales registrados en el circuito de camiones. Muestra qué tan ajustada estuvo la planificación.",t.proy,img("kpisChartProyeccion"),tProy));
 hojas.push(hojaKpi("Fidelidad SAP / Circuito","Porcentaje de movimientos de SAP que coinciden con lo registrado en el circuito de camiones, día por día. Un valor alto indica que lo que pasa en el depósito queda bien cargado en el sistema.",t.fid,img("kpisChartFidelidad"),tFid));
 hojas.push(hojaKpi("Circuito de camiones · por día","Cantidad de viajes registrados en el circuito de camiones cada día del período.",t.circ,img("kpisChartCircuitoDiario"),tCirc));
 hojas.push(hojaKpi("Circuito de camiones · por hora","Distribución de los viajes según la hora de ingreso al circuito durante el período.",t.hora,img("kpisChartCircuitoHora"),tHora));
 const nombreBase="KPIS_"+String(r.deposito||"").replace(/\s+/g,"_")+"_"+kpisFechaIsoCliente_(new Date()).replace(/-/g,"");
 const cont=document.createElement("div");cont.style.cssText="position:fixed;left:-30000px;top:0;z-index:-1;pointer-events:none;";document.body.appendChild(cont);
 try{
  kpisEstado_("warning","Armando el informe ("+hojas.length+" hojas)...");
  await kpisAsegurarHtml2Canvas_();
  const pdf=new window.jspdf.jsPDF({orientation:"portrait",unit:"mm",format:"a4"});let portada="";
  for(let i=0;i<hojas.length;i++){
   const pg=document.createElement("div");pg.style.cssText="width:794px;height:1123px;box-sizing:border-box;padding:30px 34px 50px 34px;background:#eef3f8;font-family:Arial,Helvetica,sans-serif;color:#111827;position:relative;overflow:hidden;";
   pg.innerHTML=hojas[i]+pie(i+1,hojas.length);cont.innerHTML="";cont.appendChild(pg);
   const c=await html2canvas(pg,{backgroundColor:"#eef3f8",scale:2,useCORS:true,logging:false,width:794,height:1123,windowWidth:794});
   const url=c.toDataURL("image/jpeg",0.92);if(i===0)portada=c.toDataURL("image/png",1);
   if(i>0)pdf.addPage();pdf.addImage(url,"JPEG",0,0,210,297,undefined,"FAST");
  }
  pdf.save(nombreBase+".pdf");
  kpisDescargarDataUrl_(portada,nombreBase+"_RESUMEN.png");
  kpisEstado_("success","Listo: se descargó el PDF ("+hojas.length+" hojas) y la imagen del resumen para WhatsApp.");
 }catch(e){console.error("Error generando informe KPI:",e);kpisEstado_("danger","Error generando informe KPI: "+(e&&e.message?e.message:e));}
 finally{if(cont.parentNode)cont.parentNode.removeChild(cont);}
}

function kpisAsegurarHtml2Canvas_(){return new Promise(function(resolve,reject){if(window.html2canvas){resolve();return;}const ex=document.getElementById("kpisHtml2CanvasLib");if(ex){ex.addEventListener("load",resolve,{once:true});ex.addEventListener("error",function(){reject(new Error("No se pudo cargar html2canvas."));},{once:true});return;}const s=document.createElement("script");s.id="kpisHtml2CanvasLib";s.src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";s.onload=resolve;s.onerror=function(){reject(new Error("No se pudo cargar html2canvas."));};document.head.appendChild(s);});}

function kpisDescargarDataUrl_(dataUrl,nombre){if(!dataUrl)return;const partes=dataUrl.split(","),mime=(partes[0].match(/:(.*?);/)||[])[1]||"image/png",bin=atob(partes[1]||""),arr=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)arr[i]=bin.charCodeAt(i);const url=URL.createObjectURL(new Blob([arr],{type:mime})),a=document.createElement("a");a.href=url;a.download=nombre;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url);},3000);}

function kpisEstado_(
  tipo,
  texto
){

  const e=
    document.getElementById(
      "kpisEstado"
    );


  if(!e){
    return;
  }


  e.className=
    "alert alert-"+
    tipo+
    " small";


  e.classList.remove(
    "d-none"
  );


  e.innerText=
    texto||"";

}

function kpisNum_(v){

  return (
    v==="" ||
    v===null ||
    typeof v==="undefined" ||
    isNaN(Number(v))
  )

    ? null

    : Number(v);

}

function kpisPct_(v){

  const n=
    kpisNum_(v);


  return n===null

    ? null

    : (
        n<=1.5
          ? n*100
          : n
      );

}

function kpisFechaObj_(v){

  const m=
    String(v||"")
    .substring(0,10)
    .match(
      /^(\d{4})-(\d{2})-(\d{2})$/
    );


  return m

    ? new Date(
        Number(m[1]),
        Number(m[2])-1,
        Number(m[3])
      )

    : null;

}

function kpisFechaCorta_(v){

  const f=
    kpisFechaObj_(v);


  return f

    ? String(
        f.getDate()
      )
      .padStart(
        2,
        "0"
      )+
      "/"+
      String(
        f.getMonth()+1
      )
      .padStart(
        2,
        "0"
      )

    : String(
        v||"-"
      );

}

function kpisFechaIsoCliente_(f){

  return (
    f.getFullYear()+
    "-"+
    String(
      f.getMonth()+1
    )
    .padStart(
      2,
      "0"
    )+
    "-"+
    String(
      f.getDate()
    )
    .padStart(
      2,
      "0"
    )
  );

}

