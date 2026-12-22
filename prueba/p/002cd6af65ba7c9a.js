
// frescura-layout-calculadora-bultos — funciones de frescura-layout (origen: Frescura). Sin cambios de lógica.
// CÁLCULO DE BULTOS DINÁMICO
// ==========================
// CALCULADORA SEGURA FRESCURA
// Permite: + - * / x X × ÷ ( )
// Vacío sigue siendo válido.
// ==========================

function manejarEnterCalculadoraFrescura(e, input) {
  if (e.key === "Enter") {
    e.preventDefault();

    const res = resolverCampoCalculadoraFrescura_(input.value, true);

    if (!res.ok) {
      alert(res.message);
      input.focus();
      return false;
    }

    if (res.vacio) {
      input.value = "";
    } else {
      input.value = String(res.valor);
    }

    calcularBultosTotales();
    return false;
  }

  return true;
}

function resolverCampoCalculadoraFrescura_(valor, permitirVacio) {
  let txt = String(valor === null || valor === undefined ? "" : valor).trim();

  if (txt === "") {
    return permitirVacio
      ? { ok: true, vacio: true, valor: "" }
      : { ok: false, message: "El campo no puede quedar vacío." };
  }

  txt = txt
    .replace(/,/g, ".")
    .replace(/x/gi, "*")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/\s+/g, "");

  if (!/^[0-9+\-*/().]+$/.test(txt)) {
    return {
      ok: false,
      message: "Solo podés usar números y + - * / ( )."
    };
  }

  try {
    const valorCalculado = evaluarExpresionFrescura_(txt);

    if (!isFinite(valorCalculado) || isNaN(valorCalculado)) {
      return { ok: false, message: "La cuenta no dio un número válido." };
    }

    if (valorCalculado < 0) {
      return { ok: false, message: "No se permiten valores negativos." };
    }

    // Lo dejamos entero porque pallets y bultos son enteros.
    const entero = Math.round(valorCalculado);

    return {
      ok: true,
      vacio: false,
      valor: entero
    };

  } catch (e) {
    return {
      ok: false,
      message: "Cuenta inválida. Revisá paréntesis u operadores."
    };
  }
}

function evaluarExpresionFrescura_(expr) {
  let i = 0;

  function saltarEspacios() {
    while (expr[i] === " ") i++;
  }

  function parseNumero() {
    saltarEspacios();

    let inicio = i;

    while (i < expr.length && /[0-9.]/.test(expr[i])) {
      i++;
    }

    if (inicio === i) {
      throw new Error("Número esperado");
    }

    let n = Number(expr.slice(inicio, i));

    if (isNaN(n)) {
      throw new Error("Número inválido");
    }

    return n;
  }

  function parseFactor() {
    saltarEspacios();

    if (expr[i] === "+") {
      i++;
      return parseFactor();
    }

    if (expr[i] === "-") {
      i++;
      return -parseFactor();
    }

    if (expr[i] === "(") {
      i++;
      let val = parseSumaResta();
      saltarEspacios();

      if (expr[i] !== ")") {
        throw new Error("Falta cerrar paréntesis");
      }

      i++;
      return val;
    }

    return parseNumero();
  }

  function parseMultiplicaDivide() {
    let val = parseFactor();

    while (i < expr.length) {
      saltarEspacios();

      let op = expr[i];

      if (op !== "*" && op !== "/") break;

      i++;

      let der = parseFactor();

      if (op === "*") {
        val = val * der;
      } else {
        if (der === 0) throw new Error("División por cero");
        val = val / der;
      }
    }

    return val;
  }

  function parseSumaResta() {
    let val = parseMultiplicaDivide();

    while (i < expr.length) {
      saltarEspacios();

      let op = expr[i];

      if (op !== "+" && op !== "-") break;

      i++;

      let der = parseMultiplicaDivide();

      if (op === "+") {
        val = val + der;
      } else {
        val = val - der;
      }
    }

    return val;
  }

  let resultado = parseSumaResta();
  saltarEspacios();

  if (i !== expr.length) {
    throw new Error("Texto sobrante");
  }

  return resultado;
}

function insertarBotonCalculadoraFrescura(idCampo, texto) {
  const input = document.getElementById(idCampo);
  if (!input) return;

  const valor = String(input.value || "");
  const inicio = input.selectionStart === null || input.selectionStart === undefined
    ? valor.length
    : input.selectionStart;

  const fin = input.selectionEnd === null || input.selectionEnd === undefined
    ? valor.length
    : input.selectionEnd;

  input.value = valor.slice(0, inicio) + texto + valor.slice(fin);

  const nuevaPos = inicio + texto.length;

  input.focus();

  try {
    input.setSelectionRange(nuevaPos, nuevaPos);
  } catch (e) {}

  calcularBultosTotales();
}

function borrarUltimoCalculadoraFrescura(idCampo) {
  const input = document.getElementById(idCampo);
  if (!input) return;

  const valor = String(input.value || "");

  if (!valor) {
    calcularBultosTotales();
    return;
  }

  const inicio = input.selectionStart === null || input.selectionStart === undefined
    ? valor.length
    : input.selectionStart;

  const fin = input.selectionEnd === null || input.selectionEnd === undefined
    ? valor.length
    : input.selectionEnd;

  if (inicio !== fin) {
    input.value = valor.slice(0, inicio) + valor.slice(fin);
    input.focus();

    try {
      input.setSelectionRange(inicio, inicio);
    } catch (e) {}

    calcularBultosTotales();
    return;
  }

  if (inicio > 0) {
    input.value = valor.slice(0, inicio - 1) + valor.slice(inicio);
    input.focus();

    try {
      input.setSelectionRange(inicio - 1, inicio - 1);
    } catch (e) {}
  }

  calcularBultosTotales();
}

function calcularBultosTotales() {
  const palletsRaw = String(document.getElementById('txtCantPallets').value || "").trim();
  const bultosRaw = String(document.getElementById('txtBultosSueltos').value || "").trim();

  const resPallets = resolverCampoCalculadoraFrescura_(palletsRaw, true);
  const resBultos = resolverCampoCalculadoraFrescura_(bultosRaw, true);

  const lbl = document.getElementById('lblCalculoBultos');

  if (!resPallets.ok || !resBultos.ok) {
    lbl.innerText = "TOTAL BULTOS: cuenta inválida";
    return;
  }

  if (resPallets.vacio && resBultos.vacio) {
    lbl.innerText = "TOTAL BULTOS: -";
    return;
  }

  const plts = resPallets.vacio ? 0 : Number(resPallets.valor);
  const sueltos = resBultos.vacio ? 0 : Number(resBultos.valor);
  const base = parseInt(document.getElementById('formCantPorPalletBase').value) || 0;

  const total = Math.round((plts * base) + sueltos);

  lbl.innerText = "TOTAL BULTOS: " + total;
}

function esModoCalculadoraTouchFrescura_() {
  const esPointerGrueso =
    window.matchMedia &&
    window.matchMedia("(pointer: coarse)").matches;

  const esPantallaChicaConTouch =
    navigator.maxTouchPoints > 0 &&
    window.innerWidth <= 1024;

  return esPointerGrueso || esPantallaChicaConTouch;
}

function aplicarModoInputsCalculadoraFrescura_() {
  const esTouch = esModoCalculadoraTouchFrescura_();

  ["txtCantPallets", "txtBultosSueltos"].forEach(function(idCampo) {
    const input = document.getElementById(idCampo);
    if (!input) return;

    if (esTouch) {
      input.readOnly = true;
      input.inputMode = "none";
      input.placeholder = "Tocar para calcular";
    } else {
      input.readOnly = false;
      input.inputMode = "decimal";
      input.placeholder = "Escribir o Enter";
    }
  });
}

function abrirCalculadoraFrescuraCampo(idCampo) {
  aplicarModoInputsCalculadoraFrescura_();

  // En PC no abrimos calculadora al hacer foco.
  // Deja escribir normal y usar Enter.
  if (!esModoCalculadoraTouchFrescura_()) {
    return;
  }

  const input = document.getElementById(idCampo);
  if (!input) return;

  calcFrescuraCampoActivo = idCampo;
  calcFrescuraValor = String(input.value || "").trim();

  crearCalculadoraFrescuraSiNoExiste_();
  actualizarPantallaCalculadoraFrescura_();

  const calc = document.getElementById("calcFrescuraFlotante");
  if (calc) {
    calc.style.display = "block";
  }
}

function crearCalculadoraFrescuraSiNoExiste_() {
  if (document.getElementById("calcFrescuraFlotante")) return;

  const calc = document.createElement("div");
  calc.id = "calcFrescuraFlotante";

  calc.innerHTML = `
    <div id="calcFrescuraPantalla">0</div>

    <div class="calc-frescura-grid">
      <button type="button" class="btn btn-outline-secondary" onclick="calcFrescuraAccion_('C')">C</button>
      <button type="button" class="btn btn-outline-secondary" onclick="calcFrescuraAccion_('BACK')">⌫</button>
      <button type="button" class="btn btn-outline-secondary" onclick="calcFrescuraAccion_('(')">(</button>
      <button type="button" class="btn btn-outline-secondary" onclick="calcFrescuraAccion_(')')">)</button>

      <button type="button" class="btn btn-light border" onclick="calcFrescuraAccion_('7')">7</button>
      <button type="button" class="btn btn-light border" onclick="calcFrescuraAccion_('8')">8</button>
      <button type="button" class="btn btn-light border" onclick="calcFrescuraAccion_('9')">9</button>
      <button type="button" class="btn btn-dark" onclick="calcFrescuraAccion_('/')">÷</button>

      <button type="button" class="btn btn-light border" onclick="calcFrescuraAccion_('4')">4</button>
      <button type="button" class="btn btn-light border" onclick="calcFrescuraAccion_('5')">5</button>
      <button type="button" class="btn btn-light border" onclick="calcFrescuraAccion_('6')">6</button>
      <button type="button" class="btn btn-dark" onclick="calcFrescuraAccion_('*')">×</button>

      <button type="button" class="btn btn-light border" onclick="calcFrescuraAccion_('1')">1</button>
      <button type="button" class="btn btn-light border" onclick="calcFrescuraAccion_('2')">2</button>
      <button type="button" class="btn btn-light border" onclick="calcFrescuraAccion_('3')">3</button>
      <button type="button" class="btn btn-dark" onclick="calcFrescuraAccion_('-')">−</button>

      <button type="button" class="btn btn-light border" onclick="calcFrescuraAccion_('0')">0</button>
      <button type="button" class="btn btn-light border" onclick="calcFrescuraAccion_(',')">,</button>
      <button type="button" class="btn btn-primary calc-frescura-enter" onclick="calcFrescuraAccion_('ENTER')">ENTER</button>
      <button type="button" class="btn btn-dark" onclick="calcFrescuraAccion_('+')">+</button>

      <button type="button" class="btn btn-outline-danger calc-frescura-enter" onclick="calcFrescuraAccion_('CERRAR')">Cerrar</button>
    </div>
  `;

  document.body.appendChild(calc);
}

function actualizarPantallaCalculadoraFrescura_() {
  const pantalla = document.getElementById("calcFrescuraPantalla");
  if (!pantalla) return;

  pantalla.innerText = calcFrescuraValor || "0";
}

function calcFrescuraAccion_(accion) {
  const input = document.getElementById(calcFrescuraCampoActivo);

  if (!input && accion !== "CERRAR") return;

  if (accion === "CERRAR") {
    cerrarCalculadoraFrescura_();
    return;
  }

  if (accion === "C") {
    calcFrescuraValor = "";
    actualizarPantallaCalculadoraFrescura_();
    return;
  }

  if (accion === "BACK") {
    calcFrescuraValor = calcFrescuraValor.slice(0, -1);
    actualizarPantallaCalculadoraFrescura_();
    return;
  }

  if (accion === "ENTER") {
    const res = resolverCampoCalculadoraFrescura_(calcFrescuraValor, true);

    if (!res.ok) {
      alert(res.message);
      return;
    }

    input.value = res.vacio ? "" : String(res.valor);

    calcularBultosTotales();
    cerrarCalculadoraFrescura_();

    return;
  }

  calcFrescuraValor += accion;
  actualizarPantallaCalculadoraFrescura_();
}

function cerrarCalculadoraFrescura_() {
  const calc = document.getElementById("calcFrescuraFlotante");
  if (calc) {
    calc.style.display = "none";
  }

  calcFrescuraCampoActivo = "";
  calcFrescuraValor = "";
}

