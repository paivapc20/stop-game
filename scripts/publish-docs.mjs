// Copia la compilación (dist) a docs/ para poder publicar con
// GitHub Pages → Deploy from a branch → main → /docs
import fs from "node:fs";
import path from "node:path";

const src = "dist";
const out = "docs";

if (!fs.existsSync(path.join(src, "index.html"))) {
  console.error("No existe dist/index.html. Ejecuta primero: npm run build");
  process.exit(1);
}

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(src, out, { recursive: true });
// Evita que GitHub Pages procese los archivos con Jekyll.
fs.writeFileSync(path.join(out, ".nojekyll"), "");

const kb = Math.round(fs.statSync(path.join(out, "index.html")).size / 1024);
console.log(`docs/ listo (index.html ${kb} kB).`);
console.log("Ahora: git add docs && git commit -m \"publicar app\" && git push");
console.log("Luego en GitHub: Settings → Pages → Deploy from a branch → main → /docs");
