// Verifica que cada ruta /images/products/... y /models/... referenciada en
// src/data exista realmente dentro de public/. Falla con código 1 si hay rotas.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = process.cwd();
const dataDir = join(root, "src", "data");
const publicDir = join(root, "public");

function walk(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = join(directory, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const sources = walk(dataDir).filter((file) => file.endsWith(".ts"));
const pattern = /"(\/(?:images\/products|models)\/[^"]+)"/g;
const references = new Map();

for (const file of sources) {
  const text = readFileSync(file, "utf8");
  for (const match of text.matchAll(pattern)) {
    const asset = match[1];
    if (!references.has(asset)) references.set(asset, new Set());
    references.get(asset).add(relative(root, file));
  }
}

const broken = [];
for (const asset of [...references.keys()].sort()) {
  const relativePath = decodeURIComponent(asset).replace(/^\//, "");
  const target = join(publicDir, relativePath);
  let ok = true;
  try {
    ok = statSync(target).isFile();
  } catch {
    ok = false;
  }
  if (!ok) broken.push({ asset, files: [...references.get(asset)] });
}

const images = [...references.keys()].filter((asset) => asset.startsWith("/images/products/"));
const models = [...references.keys()].filter((asset) => asset.startsWith("/models/"));

console.log(`Referencias de assets: ${references.size}`);
console.log(`  · imágenes de producto: ${images.length}`);
console.log(`  · modelos 3D: ${models.length}`);

if (broken.length > 0) {
  console.error(`\n✗ ${broken.length} ruta(s) rota(s):`);
  for (const item of broken) {
    console.error(`  - ${item.asset} (${item.files.join(", ")})`);
  }
  process.exitCode = 1;
} else {
  console.log("\n✓ 0 rutas rotas. Todos los assets referenciados existen en public/.");
}
