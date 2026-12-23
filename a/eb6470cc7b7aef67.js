
const T24_DEVICE_ID_KEY_ =
  "T24_DEVICE_ID";

let T24_DISP_TIMER_ =
  null;

let T24_DISP_EN_CURSO_ =
  false;

let T24_DISP_ULTIMO_OK_ =
  0;

let T24_DISP_EVENTOS_ =
  false;

function t24ObtenerDeviceId_() {
  let id = "";

  try {
    id =
      String(
        localStorage.getItem(
          T24_DEVICE_ID_KEY_
        ) || ""
      ).trim();

  } catch (
    e
  ) {}

  if (
    id
  ) {
    return id;
  }

  let base = "";

  try {
    if (
      window.crypto &&
      typeof window.crypto.randomUUID ===
        "function"
    ) {
      base =
        window.crypto.randomUUID();
    }

  } catch (
    e
  ) {}

  if (
    !base
  ) {
    base =
      Date.now()
        .toString(
          36
        ) +
      "-" +
      Math.random()
        .toString(
          36
        )
        .slice(
          2
        );
  }

  id =
    "DVC-" +
    base.toUpperCase();

  try {
    localStorage.setItem(
      T24_DEVICE_ID_KEY_,
      id
    );

  } catch (
    e
  ) {}

  return id;
}

function t24InfoDispositivo_() {
  const ua =
    String(
      navigator.userAgent ||
      ""
    );

  let tipo =
    "PC";

  let sistema =
    "DESCONOCIDO";

  let navegador =
    "OTRO";

  let zonaHoraria =
    "";

  if (
    /iPad|Tablet/i.test(
      ua
    )
  ) {
    tipo =
      "TABLET";

  } else if (
    /Android/i.test(
      ua
    )
  ) {
    tipo =
      /Mobile/i.test(
        ua
      )
        ? "CELULAR"
        : "TABLET";

  } else if (
    /iPhone|iPod/i.test(
      ua
    )
  ) {
    tipo =
      "CELULAR";
  }

  if (
    /Windows/i.test(
      ua
    )
  ) {
    sistema =
      "WINDOWS";

  } else if (
    /Android/i.test(
      ua
    )
  ) {
    sistema =
      "ANDROID";

  } else if (
    /iPhone|iPad|iPod/i.test(
      ua
    )
  ) {
    sistema =
      "IOS";

  } else if (
    /Macintosh|Mac OS X/i.test(
      ua
    )
  ) {
    sistema =
      "MACOS";

  } else if (
    /Linux/i.test(
      ua
    )
  ) {
    sistema =
      "LINUX";
  }

  if (
    /Edg\//i.test(
      ua
    )
  ) {
    navegador =
      "EDGE";

  } else if (
    /OPR\//i.test(
      ua
    )
  ) {
    navegador =
      "OPERA";

  } else if (
    /Firefox\//i.test(
      ua
    )
  ) {
    navegador =
      "FIREFOX";

  } else if (
    /Chrome\//i.test(
      ua
    )
  ) {
    navegador =
      "CHROME";

  } else if (
    /Safari\//i.test(
      ua
    )
  ) {
    navegador =
      "SAFARI";
  }

  try {
    zonaHoraria =
      Intl
        .DateTimeFormat()
        .resolvedOptions()
        .timeZone ||
      "";

  } catch (
    e
  ) {}

  return {
    deviceId:
      t24ObtenerDeviceId_(),

    tipo:
      tipo,

    sistema:
      sistema,

    navegador:
      navegador,

    pantalla:
      String(
        screen.width ||
        ""
      ) +
      "x" +
      String(
        screen.height ||
        ""
      ),

    zonaHoraria:
      zonaHoraria,

    userAgent:
      ua
  };
}

function t24ContextoSesionDispositivo_(){if(!usuarioActivo)return null;return{usuario:String(usuarioActivo.clave||usuarioActivo.nombre||"").trim().toUpperCase(),deviceId:String(usuarioActivo._deviceId||t24ObtenerDeviceId_()).trim(),sessionToken:String(usuarioActivo._deviceSessionToken||"").trim()};}

function t24AplicarControlLogin_(
  res
) {
  if (
    !usuarioActivo ||
    !res ||
    !res.dispositivo
  ) {
    return;
  }

  usuarioActivo._deviceId =
    String(
      res.dispositivo.deviceId ||
      t24ObtenerDeviceId_()
    ).trim();

  usuarioActivo._deviceSessionToken =
    String(
      res.dispositivo.sessionToken ||
      ""
    ).trim();

  usuarioActivo._deviceAlias =
    String(
      res.dispositivo.alias ||
      ""
    ).trim();
}

function t24SesionClienteAutorizada_() {
  if (
    !usuarioActivo
  ) {
    return false;
  }

  return Boolean(
    usuarioActivo
      ._deviceSessionToken &&

    String(
      usuarioActivo._deviceId ||
      ""
    ) ===
      t24ObtenerDeviceId_()
  );
}

function t24DetenerControlDispositivo_() {
  if (
    T24_DISP_TIMER_
  ) {
    clearInterval(
      T24_DISP_TIMER_
    );
  }

  T24_DISP_TIMER_ =
    null;

  T24_DISP_EN_CURSO_ =
    false;
}

function t24ExpulsarSesionDispositivo_(
  mensaje
) {
  t24DetenerControlDispositivo_();

  try {
    localStorage.removeItem(
      "T24_USUARIO_ACTIVO"
    );

  } catch (
    e
  ) {}

  usuarioActivo =
    null;

  if (
    typeof dbLayout !==
    "undefined"
  ) {
    dbLayout = {};
  }

  const shell =
    document.getElementById(
      "appShell"
    );

  if (
    shell
  ) {
    shell.classList.remove(
      "activa"
    );
  }

  mostrarLogin();

  const lbl =
    document.getElementById(
      "lblLoginError"
    );

  if (
    lbl
  ) {
    lbl.innerText =
      mensaje ||
      "La sesión fue cerrada por un administrador.";
  }
}

function t24ValidarSesionRecordada_() {
  const ctx =
    t24ContextoSesionDispositivo_();

  /*
   * Una sesión antigua, creada antes
   * del control de dispositivos,
   * no tiene token.
   *
   * Esa sesión sí debe volver al login
   * una sola vez.
   */
  if (
    !ctx ||
    !ctx.usuario ||
    !ctx.deviceId ||
    !ctx.sessionToken
  ) {
    t24ExpulsarSesionDispositivo_(
      "Por seguridad, iniciá sesión nuevamente una sola vez en este dispositivo."
    );

    return;
  }

  /*
   * Si el navegador está realmente
   * sin conexión, conservamos la sesión
   * local autorizada.
   *
   * Esto mantiene funcionando el modo
   * offline que ya tenía la aplicación.
   */
  if (
    typeof navigator !== "undefined" &&
    navigator.onLine === false
  ) {
    entrarAppConUsuario();
    return;
  }

  /*
   * Protección adicional por si
   * google.script.run no está disponible
   * momentáneamente.
   */
  if (
    typeof google === "undefined" ||
    !google.script ||
    !google.script.run
  ) {
    entrarAppConUsuario();
    return;
  }

  google.script.run

    .withSuccessHandler(
      function(res) {

        /*
         * Si el servidor respondió,
         * su decisión sí es definitiva:
         *
         * - bloqueado
         * - sesión cerrada
         * - dispositivo no autorizado
         */
        if (!res) {

  /*
   * Sin respuesta del servidor:
   * conservamos la sesión ya autorizada.
   */
  if (t24SesionClienteAutorizada_()) {
    entrarAppConUsuario();
    return;
  }

  return;
}

if (res.status === "ERROR_TECNICO") {

  console.warn(
    "Validación temporalmente no disponible:",
    res.detalle || res.message || ""
  );

  /*
   * Ya estaba autorizado en este dispositivo.
   * No obligamos a iniciar sesión nuevamente.
   */
  if (t24SesionClienteAutorizada_()) {
    entrarAppConUsuario();
  }

  return;
}

if (res.status !== "OK") {

  /*
   * Acá sí es una decisión real del servidor:
   * bloqueado / cerrado / token inválido.
   */
  t24ExpulsarSesionDispositivo_(
    res.message ||
    "La sesión ya no está habilitada."
  );

  return;
}

        T24_DISP_ULTIMO_OK_ =
          Date.now();

        entrarAppConUsuario();
      }
    )

    .withFailureHandler(
      function(err) {

        console.warn(
          "No se pudo validar la sesión recordada:",
          err
        );

        /*
         * IMPORTANTE:
         *
         * Un error técnico de Google,
         * Internet o Apps Script
         * NO debe borrar una sesión
         * local que ya había sido
         * autorizada anteriormente.
         *
         * Entramos con la copia local.
         * Cuando vuelva la conexión,
         * el control periódico verificará
         * el dispositivo nuevamente.
         */
        if (
          t24SesionClienteAutorizada_()
        ) {
          entrarAppConUsuario();
          return;
        }

        t24ExpulsarSesionDispositivo_(
          "La sesión de este dispositivo no está autorizada."
        );
      }
    )

    .validarSesionDispositivoApp(
      ctx
    );
}

function t24ControlarSesionDispositivo_(
  forzar
) {
  if (
    !usuarioActivo ||
    T24_DISP_EN_CURSO_
  ) {
    return;
  }
  if (
    !forzar &&
    (
      document.hidden ||
      (
        typeof window.t24AppEstaEnReposo_ === "function" &&
        window.t24AppEstaEnReposo_()
      )
    )
  ) {
    return;
  }
  if (
    !forzar &&
    Date.now() -
      T24_DISP_ULTIMO_OK_ <
      45000
  ) {
    return;
  }

  const ctx =
    t24ContextoSesionDispositivo_();

  if (
    !ctx ||
    !ctx.sessionToken
  ) {
    t24ExpulsarSesionDispositivo_(
      "La sesión de este dispositivo no está autorizada."
    );

    return;
  }

  T24_DISP_EN_CURSO_ =
    true;

  google.script.run

    .withSuccessHandler(
      function(res) {

        T24_DISP_EN_CURSO_ =
          false;

       if (!res) {
  console.warn(
    "La validación de sesión no devolvió respuesta."
  );
  return;
}

/*
 * Un error técnico NO cierra sesión.
 * Conservamos la sesión local y volveremos
 * a comprobarla en el próximo control.
 */
if (res.status === "ERROR_TECNICO") {
  console.warn(
    "No se pudo comprobar la sesión temporalmente:",
    res.detalle || res.message || ""
  );
  return;
}

/*
 * Sólo una respuesta real de seguridad
 * puede expulsar al usuario.
 */
if (res.status !== "OK") {
  t24ExpulsarSesionDispositivo_(
    res.message ||
    "La sesión fue cerrada por un administrador."
  );

  return;
}

        T24_DISP_ULTIMO_OK_ =
          Date.now();
      }
    )

    .withFailureHandler(
      function(err) {

        T24_DISP_EN_CURSO_ =
          false;

        /*
         * Una caída de internet NO
         * expulsa al usuario.
         */
        console.warn(
          "No se pudo comprobar el dispositivo:",
          err
        );
      }
    )

    .validarSesionDispositivoApp(
      ctx
    );
}

function t24IniciarControlDispositivo_() {
  t24DetenerControlDispositivo_();

  T24_DISP_ULTIMO_OK_ =
    Date.now();

  T24_DISP_TIMER_ =
    setInterval(
      function() {
        t24ControlarSesionDispositivo_(
          false
        );
      },
      60000
    );

  if (
    !T24_DISP_EVENTOS_
  ) {
    T24_DISP_EVENTOS_ =
      true;

    window.addEventListener(
      "focus",
      function() {
        t24ControlarSesionDispositivo_(
          true
        );
      }
    );

    document.addEventListener(
      "visibilitychange",
      function() {
        if (
          !document.hidden
        ) {
          t24ControlarSesionDispositivo_(
            true
          );
        }
      }
    );
  }
}

function t24CerrarSesionServidor_() {
  const ctx =
    t24ContextoSesionDispositivo_();

  if (
    !ctx ||
    !ctx.sessionToken
  ) {
    return;
  }

  try {
    google.script.run
      .cerrarSesionDispositivoPropiaApp(
        ctx
      );

  } catch (
    e
  ) {}
}

