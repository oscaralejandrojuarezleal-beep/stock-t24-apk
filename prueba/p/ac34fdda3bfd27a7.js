
window.COUP = (function(){
  const MAX_BYTES = 18 * 1024 * 1024;
  const CHUNK_CHARS = 1024 * 1024; // base64 chars, múltiplo de 4.

  function human(n){n=Number(n||0);if(n<1024)return n+' B';if(n<1024*1024)return (n/1024).toFixed(1)+' KB';return (n/(1024*1024)).toFixed(2)+' MB';}
function run(fn,args){args=args||[];return new Promise(function(resolve,reject){const fail=function(e){reject(e&&e.message?new Error(e.message):e);};const r=google.script.run.withSuccessHandler(resolve).withFailureHandler(fail);switch(fn){case 'CO_publicoBootApp':return r.CO_publicoBootApp(args[0]);case 'CO_guardarPublicoApp':return r.CO_guardarPublicoApp(args[0]);case 'CO_iniciarUploadPublicoApp':return r.CO_iniciarUploadPublicoApp(args[0]);case 'CO_iniciarUploadInternoApp':return r.CO_iniciarUploadInternoApp(args[0],args[1]);case 'CO_subirChunkApp':return r.CO_subirChunkApp(args[0]);case 'CO_finalizarArchivoUploadApp':return r.CO_finalizarArchivoUploadApp(args[0]);case 'CO_bootNovedadesApp':return r.CO_bootNovedadesApp(args[0]);case 'CO_consultarNovedadesApp':return r.CO_consultarNovedadesApp(args[0],args[1]);case 'CO_exportarNovedadesExcelApp':return r.CO_exportarNovedadesExcelApp(args[0],args[1]);case 'CO_detalleNovedadApp':return r.CO_detalleNovedadApp(args[0],args[1]);case 'CO_bootControlApp':return r.CO_bootControlApp(args[0],args[1]);case 'CO_precargaControlApp':return r.CO_precargaControlApp(args[0],args[1],args[2]);case 'CO_gestionAutoDetalleApp':return r.CO_gestionAutoDetalleApp(args[0],args[1]);case 'CO_guardarGestionAutoApp':return r.CO_guardarGestionAutoApp(args[0],args[1]);case 'CO_guardarMapaExtintoresApp':return r.CO_guardarMapaExtintoresApp(args[0],args[1]);case 'CO_guardarExtintoresBatchPublicoApp':return r.CO_guardarExtintoresBatchPublicoApp(args[0]);case 'CO_guardarExtintoresBatchInternoApp':return r.CO_guardarExtintoresBatchInternoApp(args[0],args[1]);case 'CO_finalizarExtintoresPublicoApp':return r.CO_finalizarExtintoresPublicoApp(args[0]);case 'CO_finalizarExtintoresInternoApp':return r.CO_finalizarExtintoresInternoApp(args[0],args[1]);case 'CO_mapaExtintoresApp':return r.CO_mapaExtintoresApp(args[0],args[1]);case 'CO_mapaPlagasApp':return r.CO_mapaPlagasApp(args[0],args[1]);case 'CO_estadoExtintoresApp':return r.CO_estadoExtintoresApp(args[0],args[1]);case 'CO_detallesRegistrosApp':return r.CO_detallesRegistrosApp(args[0],args[1]);case 'CO_detalleUltimoExtintorApp':return r.CO_detalleUltimoExtintorApp(args[0],args[1]);case 'CO_guardarInternoApp':return r.CO_guardarInternoApp(args[0],args[1]);case 'CO_consultarCumplimientoApp':return r.CO_consultarCumplimientoApp(args[0],args[1]);case 'CO_consultarCumplimientoAnualApp':return r.CO_consultarCumplimientoAnualApp(args[0],args[1]);case 'CO_consultarCumplimientoRapidoApp':return r.CO_consultarCumplimientoRapidoApp(args[0],args[1]);case 'CO_consultarCumplimientoAnualRapidoApp':return r.CO_consultarCumplimientoAnualRapidoApp(args[0],args[1]);case 'CO_consultarHistoricoApp':return r.CO_consultarHistoricoApp(args[0],args[1]);case 'CO_detalleRegistroApp':return r.CO_detalleRegistroApp(args[0],args[1]);case 'CO_editarRegistroApp':return r.CO_editarRegistroApp(args[0],args[1]);case 'CO_exportarHistoricoExcelApp':return r.CO_exportarHistoricoExcelApp(args[0],args[1]);case 'CO_guardarConfigApp':return r.CO_guardarConfigApp(args[0],args[1]);case 'CO_guardarMapaTrampasApp':return r.CO_guardarMapaTrampasApp(args[0],args[1]);default:return reject(new Error('Llamada no permitida: '+fn));}});}
  function selectedFiles(input){return Array.from((input&&input.files)||[]).filter(function(f){return /^image\//i.test(f.type)||/^video\//i.test(f.type);});}
  function validate(files){const total=files.reduce(function(a,f){return a+Number(f.size||0);},0);return {ok:total<=MAX_BYTES,total:total,max:MAX_BYTES};}
  function renderList(input,listEl,warnEl){
    const files=selectedFiles(input);const v=validate(files);
    if(listEl){listEl.innerHTML=files.length?files.map(function(f){return '<div class="d-flex justify-content-between gap-2 border rounded p-2 mb-1"><span class="small text-truncate">'+esc(f.name)+'</span><b class="small">'+human(f.size)+'</b></div>';}).join(''):'<div class="small text-muted">Sin fotos o videos seleccionados.</div>';}
    if(warnEl){warnEl.className=v.ok?'small text-muted mt-1':'alert alert-warning py-2 mt-2 mb-0';warnEl.innerHTML=v.ok?'Total: <b>'+human(v.total)+'</b> de 18 MB.':'Seleccionaste <b>'+human(v.total)+'</b>. El máximo es <b>18 MB</b>.';}
    return v;
  }
  function selector(input,listEl,warnEl,onChange){
    const state={items:[]};
    function chosen(){return state.items.filter(function(x){return x.include;}).map(function(x){return x.file;});}
    function paint(){
      if(listEl){listEl.innerHTML=state.items.length?state.items.map(function(x,i){return '<label class="d-flex align-items-center justify-content-between gap-2 border rounded p-2 mb-1"><span class="d-flex align-items-center gap-2 min-w-0"><input type="checkbox" data-co-file="'+i+'" '+(x.include?'checked':'')+'><span class="small text-truncate">'+esc(x.file.name)+'</span></span><b class="small text-nowrap">'+human(x.file.size)+'</b></label>';}).join(''):'<div class="small text-muted">Sin fotos o videos seleccionados.</div>';Array.from(listEl.querySelectorAll('[data-co-file]')).forEach(function(chk){chk.addEventListener('change',function(){const i=Number(chk.getAttribute('data-co-file'));if(state.items[i])state.items[i].include=chk.checked;paint();});});}
      const v=validate(chosen());if(warnEl){warnEl.className=v.ok?'small text-muted mt-1':'alert alert-warning py-2 mt-2 mb-0';warnEl.innerHTML=v.ok?'Seleccionados: <b>'+human(v.total)+'</b> de 18 MB.':'Los archivos marcados suman <b>'+human(v.total)+'</b>. El máximo es <b>18 MB</b>. Desmarcá alguno para continuar.';}if(onChange)onChange(v,chosen());return v;
    }
    if(input)input.addEventListener('change',function(){state.items=selectedFiles(input).map(function(f){return {file:f,include:true};});paint();});
    return {getFiles:chosen,validate:function(){return validate(chosen());},render:paint,clear:function(){state.items=[];if(input)input.value='';paint();}};
  }
  function readBase64(file,onRead){return new Promise(function(resolve,reject){const fr=new FileReader();fr.onerror=function(){reject(new Error('No se pudo leer '+file.name));};fr.onprogress=function(e){if(e.lengthComputable&&onRead)onRead(e.loaded/e.total);};fr.onload=function(){const s=String(fr.result||'');const pos=s.indexOf(',');resolve(pos>=0?s.slice(pos+1):s);};fr.readAsDataURL(file);});}
  function fileKey(i){return 'F'+String(i+1).padStart(3,'0')+'_'+Math.random().toString(36).slice(2,9);}
  async function upload(options){
    options=options||{};const files=Array.isArray(options.files)?options.files:[];const val=validate(files);if(!val.ok)throw new Error('La suma de fotos y videos supera 18 MB. Elegí cuáles dejar.');
    if(!files.length)return {uploadId:'',uploadToken:'',media:[]};
    const initFn=options.publico?'CO_iniciarUploadPublicoApp':'CO_iniciarUploadInternoApp';const initArgs=options.publico?[{tipo:options.tipo,deposito:options.deposito,modo:options.modo,totalBytes:val.total}]:[{tipo:options.tipo,deposito:options.deposito,modo:options.modo,totalBytes:val.total},options.usuario];
    const init=await run(initFn,initArgs);let sentBytes=0;const media=[];
    for(let i=0;i<files.length;i++){
      const f=files[i];if(options.onFile)options.onFile(f,i,files.length);const b64=await readBase64(f,function(p){if(options.onRead)options.onRead(p,f,i,files.length);});
      const key=fileKey(i);const chunks=[];for(let p=0;p<b64.length;p+=CHUNK_CHARS)chunks.push(b64.slice(p,p+CHUNK_CHARS));
      for(let c=0;c<chunks.length;c++){
        await run('CO_subirChunkApp',[{uploadId:init.uploadId,uploadToken:init.uploadToken,fileKey:key,name:f.name,mime:f.type,index:c,totalChunks:chunks.length,chunk:chunks[c]}]);
        const approx=f.size*((c+1)/chunks.length);const prev=f.size*(c/chunks.length);sentBytes+=Math.max(0,approx-prev);if(options.onSend)options.onSend(Math.min(1,sentBytes/val.total),f,i,files.length);
      }
      const fin=await run('CO_finalizarArchivoUploadApp',[{uploadId:init.uploadId,uploadToken:init.uploadToken,fileKey:key,name:f.name,mime:f.type,size:f.size,totalChunks:chunks.length}]);if(fin&&fin.media)media.push(fin.media);
    }
    if(options.onRead)options.onRead(1,null,files.length,files.length);if(options.onSend)options.onSend(1,null,files.length,files.length);
    return {uploadId:init.uploadId,uploadToken:init.uploadToken,registroId:init.registroId,media:media};
  }
  function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c];});}
  return {MAX_BYTES:MAX_BYTES,human:human,run:run,files:selectedFiles,validate:validate,renderList:renderList,selector:selector,upload:upload,esc:esc};
})();

