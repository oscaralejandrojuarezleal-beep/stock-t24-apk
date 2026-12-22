
// Se ejecuta al abrir la pantalla (en este punto de la carga).
(function(){var ua=navigator.userAgent||"",tp=navigator.maxTouchPoints||0,tipo="PC";if(/iPad|Tablet/i.test(ua)||(/Android/i.test(ua)&&!/Mobile/i.test(ua))||(/Macintosh/i.test(ua)&&tp>1)){tipo="TABLET"}else if(/iPhone|iPod/i.test(ua)||(/Android/i.test(ua)&&/Mobile/i.test(ua))){tipo="CELULAR"}document.documentElement.setAttribute("data-t24-dispositivo",tipo);window.T24_TIPO_VISUAL_=tipo;})();

