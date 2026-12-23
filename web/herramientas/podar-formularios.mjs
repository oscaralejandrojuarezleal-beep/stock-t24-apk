// Guarda las 4 últimas versiones de los formularios en f/ y borra las anteriores.
// Uso: node podar-formularios.mjs <sitio>
import { readdirSync, readFileSync, writeFileSync, unlinkSync, existsSync } from "node:fs";
import { join } from "node:path";
const dir = join(process.argv[2] || ".", "f"), hist = join(dir, "historial.json");
const V = JSON.parse(readFileSync(join(dir, "versiones.json"), "utf8"));
let H = existsSync(hist) ? JSON.parse(readFileSync(hist, "utf8")) : [];
H = [V, ...H.filter((x) => JSON.stringify(x) !== JSON.stringify(V))].slice(0, 4); writeFileSync(hist, JSON.stringify(H));
const vivos = new Set(H.flatMap((v) => Object.entries(v).map(([n, h]) => `${n}-${h}.html`)));
for (const n of readdirSync(dir)) if (n.endsWith(".html") && !vivos.has(n)) unlinkSync(join(dir, n));
