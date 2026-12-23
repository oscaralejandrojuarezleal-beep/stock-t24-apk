
setTimeout(

    function() {

      var modulo =

        document.getElementById(

          "rdUiModulo"

        );

      // 16/11/2026: sólo si ya se está en Derrame (al entrar al menú lo inicializa la navegación).
      // Antes corría al arrancar la app, antes de existir el usuario, y en la APK mostraba un error en rojo.
      if (modulo && typeof seccionActiva !== "undefined" && seccionActiva === "derrame") {

        rdInicializarDerrame();

      }

    },

    500

  );

