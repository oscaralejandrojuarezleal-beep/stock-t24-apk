
window.CO_UI={novBoot:null,novBootKey:'',novInitPromise:null,novTipo:'',novSelector:null,novReqSeq:0,novPending:null,novHistLoaded:false,novHistItems:[],ctrlBoot:null,ctrlBootKey:'',ctrlDomKey:'',ctrlDepOverride:'',ctrlInitKey:'',ctrlInitPromise:null,ctrlInitSeq:0,ctrlView:'carga',ctrlSelector:null,histItems:[],histCache:{},histPending:{},histReqSeq:0,detalle:null,detailCache:{},detailPending:{},detailOpenPending:{},cumplCache:{},cumplPending:{},cumplReqSeq:0,cumplData:null,autoQuick:null,autoGestion:null,autoGestionCache:{},autoGestionPending:{},mapCache:{},mapPending:{},mapNave:'',extStateCache:{},extStatePending:{},cfgExtNave:'',cfgExtPlaceId:'',cfgTrapNave:'',cfgTrapPlaceId:'',menuFirma:'',intExt:{sessionId:'',nave:'',currentId:'',results:{},queue:[],sending:false}};

window.T24_CONTROL_REV_LOCAL_=window.T24_CONTROL_REV_LOCAL_||{};

window.T24_CONTROL_PRECARGA_PROMESA_=window.T24_CONTROL_PRECARGA_PROMESA_||{};

window.addEventListener('online',function(){if(CO_UI&&CO_UI.intExt)CO_intExtFlush_();});

CO_instalarMenus_();

const coShell=document.getElementById('appShell');

if(coShell)new MutationObserver(function(){CO_refrescarMenus_(true);}).observe(coShell,{attributes:true,attributeFilter:['class']});

setTimeout(function(){CO_refrescarMenus_(true);},500);

setTimeout(function(){CO_refrescarMenus_(true);},2000);

