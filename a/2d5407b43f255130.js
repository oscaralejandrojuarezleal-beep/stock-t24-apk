
setTimeout(

    function() {

      var modulo =

        document.getElementById(

          "rdUiModulo"

        );

      
      
      if (modulo && typeof seccionActiva !== "undefined" && seccionActiva === "derrame") {

        rdInicializarDerrame();

      }

    },

    500

  );

