
if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      inicializarFrentesEstiba
    );
  } else {
    setTimeout(
      inicializarFrentesEstiba,
      0
    );
  }

