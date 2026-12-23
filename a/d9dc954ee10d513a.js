
// 07/12/2026: si el usuario tiene perfil armado en Configuraciones > Usuarios, al entrar se trae ese perfil
// (menús, nombre y depósito) y se aplica sin volver a iniciar sesión.
(function(){
 function aplicar(p){
  if(!p||!usuarioActivo||usuarioActivo.clave==="ADMIN")return;
  const antes=JSON.stringify([usuarioActivo.menus,usuarioActivo.nombre,usuarioActivo.puedeCambiarDeposito,usuarioActivo.depositoOriginal]);
  usuarioActivo.menus=p.menus||[];usuarioActivo.nombre=p.nombre||usuarioActivo.nombre;usuarioActivo.rol=p.rol||usuarioActivo.rol;
  usuarioActivo.puedeCambiarDeposito=p.puedeCambiarDeposito===true;usuarioActivo.depositoOriginal=p.depositoOriginal;usuarioActivo._config=true;
  if(!usuarioActivo.puedeCambiarDeposito)usuarioActivo.deposito=p.deposito;
  try{const raw=JSON.parse(localStorage.getItem("T24_USUARIO_ACTIVO")||"null");if(raw){Object.assign(raw,{menus:usuarioActivo.menus,nombre:usuarioActivo.nombre,rol:usuarioActivo.rol,puedeCambiarDeposito:usuarioActivo.puedeCambiarDeposito,depositoOriginal:usuarioActivo.depositoOriginal,deposito:usuarioActivo.deposito,_config:true});localStorage.setItem("T24_USUARIO_ACTIVO",JSON.stringify(raw));}}catch(e){}
  const despues=JSON.stringify([usuarioActivo.menus,usuarioActivo.nombre,usuarioActivo.puedeCambiarDeposito,usuarioActivo.depositoOriginal]);
  if(antes!==despues&&typeof aplicarPerfilVisual==="function")try{aplicarPerfilVisual();}catch(e){}
 }
 function consultar(){
  if(!usuarioActivo||usuarioActivo.clave==="ADMIN"||typeof google==="undefined"||!google.script||!google.script.run)return;
  const ctx=typeof t24ContextoSesionDispositivo_==="function"?t24ContextoSesionDispositivo_():null;if(!ctx||!ctx.sessionToken)return;
  google.script.run.withSuccessHandler(function(r){if(r&&r.status==="OK"&&r.perfil)aplicar(r.perfil);}).withFailureHandler(function(){}).usuariosConfigMiPerfilApp(ctx);
 }
 let n=0;(function enganchar(){const f=window.entrarAppConUsuario;if(typeof f!=="function"){if(n++<100)setTimeout(enganchar,300);return;}if(f.__perfilCfg)return;const w=function(){const r=f.apply(this,arguments);setTimeout(consultar,1500);return r;};w.__perfilCfg=true;window.entrarAppConUsuario=w;})();
})();

