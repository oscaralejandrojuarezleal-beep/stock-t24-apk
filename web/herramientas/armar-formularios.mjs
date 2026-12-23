// Arma los formularios públicos y el Portal de Empleados desde web/pantallas. Hace lo mismo que doGet(?form=…) + T24_apiFormPublico() en Apps Script,
// con las fotos aparte (web/publico/img) en vez de metidas adentro: pesan 10 veces menos.
// Deja <salida>/formulario.html (con la versión de cada uno) y <salida>/f/<formulario>-<versión>.html. Si falta algo, corta y no se publica.
// Uso: node armar-formularios.mjs <carpeta de salida>
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";
const WEB = join(dirname(fileURLToPath(import.meta.url)), ".."), ORI = join(WEB, "pantallas"), SAL = process.argv[2];
if (!SAL) { console.error("Falta la carpeta de salida"); process.exit(1); }
const PV = JSON.parse(readFileSync(join(WEB, "datos", "portal.json"), "utf8")).version; // GP_CFG.VERSION de portal-servidor
const foto = "%%BASE%%img/form-", J = (k) => `JSON.stringify(typeof ${k} !== 'undefined' ? ${k} : '')`;
const FORMS = {
  roturas: ["roturas-formulario-publico", { depositoQR: "%%dep%%", "(typeof roturasSplashImageDataUri !== 'undefined' ? roturasSplashImageDataUri : '')": foto + "roturas.webp" }],
  retiros: ["retiros-formulario-publico", { retDeposito: "%%dep%%", retImagenDataUri: foto + "retiros.webp" }],
  contenedor: ["roturas-contenedor-formulario-publico", { rcoDeposito: "%%dep%%", rcoImagenDataUri: foto + "contenedor.webp" }],
  control: ["control-operativo-formulario-publico", { "(typeof coSplashImageDataUri !== 'undefined' ? coSplashImageDataUri : '')": foto + "%%coFoto%%.webp", [J("coModo")]: "%%js:coModo%%", [J("coTipo")]: "%%js:coTipo%%", [J("coDeposito")]: "%%js:dep%%" }],
  portal: ["portal-index", { appVersion: PV, "JSON.stringify(appVersion)": JSON.stringify(PV), "JSON.stringify(publicMode)": "%%js:publicMode%%", "JSON.stringify(publicType)": "%%js:publicType%%", "JSON.stringify(publicId)": "%%js:publicId%%", "JSON.stringify(ssoToken)": "%%js:ssoToken%%" }],
};
function armar(nombre, vars, pila = []) {
  if (pila.includes(nombre)) throw new Error("Inclusión en círculo: " + [...pila, nombre].join(" > "));
  let t; try { t = readFileSync(join(ORI, nombre + ".html"), "utf8"); } catch { throw new Error(`Falta la pantalla "${nombre}" (la pide ${pila.at(-1) || "el formulario"})`); }
  return t.replace(/<\?(!?=)([\s\S]*?)\?>/g, (todo, tipo, exp) => {
    exp = exp.trim().replace(/;$/, "").trim();
    const inc = exp.match(/^include\(\s*['"]([^'"]+)['"]\s*\)$/); if (inc) return armar(inc[1], vars, [...pila, nombre]);
    if (exp in vars) return vars[exp];
    throw new Error(`Variable sin resolver en ${nombre}: ${exp}`);
  });
}
const cab = '<meta name="viewport" content="width=device-width, initial-scale=1">\n' + armar("cliente-transporte-apk", {}), V = {};
mkdirSync(join(SAL, "f"), { recursive: true });
for (const [n, [arch, vars]] of Object.entries(FORMS)) {
  let h = armar(arch, vars); if (!/<head(\s[^>]*)?>/i.test(h)) throw new Error(n + " no tiene <head>");
  h = h.replace(/<head(\s[^>]*)?>/i, (m) => m + "\n" + cab);
  for (const m of h.replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, (x) => x.startsWith("<!--") ? "" : x).matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    if (/\bsrc\s*=/i.test(m[1]) || (/\btype\s*=/i.test(m[1]) && !/javascript/i.test(m[1]))) continue;
    try { new Script(m[2].replace(/%%js:\w+%%/g, '""')); } catch (e) { throw new Error(`${n}: script con error: ${e.message} · ${m[2].trim().slice(0, 120)}`); }
  }
  for (const m of h.matchAll(/%%BASE%%img\/([\w.-]+\.webp)/g)) if (!existsSync(join(WEB, "publico", "img", m[1]))) throw new Error("Falta la foto " + m[1]);
  if (h.length < 20000 || !h.includes("T24_ENTORNO") || !/<\/(html|script)>\s*$/i.test(h)) throw new Error(n + " quedó incompleto");
  V[n] = createHash("sha256").update(h, "utf8").digest("base64url").replace(/[-_]/g, "").slice(0, 16);
  writeFileSync(join(SAL, "f", `${n}-${V[n]}.html`), h); console.log(`${n}: ${Math.round(h.length / 1024)} KB · ${V[n]}`);
}
const c = readFileSync(join(WEB, "publico", "formulario.html"), "utf8"), marca = "/*VERSIONES*/{}"; if (c.split(marca).length !== 2) throw new Error("formulario.html perdió la marca de versiones");
const { portal: VP, ...VF } = V; writeFileSync(join(SAL, "formulario.html"), c.replace(marca, () => JSON.stringify(VF)));
const cp = readFileSync(join(WEB, "publico", "portal", "index.html"), "utf8"), mp = "/*VERSION*/''"; if (cp.split(mp).length !== 2) throw new Error("portal/index.html perdió la marca de versión");
mkdirSync(join(SAL, "portal"), { recursive: true }); writeFileSync(join(SAL, "portal", "index.html"), cp.replace(mp, () => JSON.stringify(VP)));
writeFileSync(join(SAL, "f", "versiones.json"), JSON.stringify(V));
