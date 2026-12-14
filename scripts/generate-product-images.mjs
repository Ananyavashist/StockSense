// Generate a square product photo from a catalog name or id.
//
// The OpenAI key is read from OPENAI_API_KEY. If that is unset, the script
// reads it from .env.local (gitignored). The key is never printed or written.
//
//   node scripts/generate-product-images.mjs "Sunny Vine Tomatoes, 1 lb"
//   node scripts/generate-product-images.mjs sunny-vine-tomatoes harbor-roma-tomatoes
//   node scripts/generate-product-images.mjs --all
//   node scripts/generate-product-images.mjs --all --force

import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "products");
const pauseMs = 1000;

const categoryShots = [
  {
    id: "books",
    prompt:
      "A plain product photo of a small stack of hardcover books with blank solid-color covers on a white background. No text, no logo, and no words.",
  },
  {
    id: "tech",
    prompt:
      "A plain product photo of wireless earbuds in an open case on a white background. No text, no logo, and no words.",
  },
  {
    id: "clothing",
    prompt:
      "A plain product photo of a folded cotton t-shirt on a white background. No text, no logo, and no words.",
  },
  {
    id: "mobile",
    prompt:
      "A plain product photo of a smartphone face down in a simple case on a white background. No text, no logo, and no words.",
  },
  {
    id: "healthcare",
    prompt:
      "A plain product photo of a digital thermometer and a plain white bandage box on a white background. No text, no logo, and no words.",
  },
];

const promoShots = [
  {
    id: "grocery-v2",
    prompt:
      "A realistic grocery photo of fresh tomatoes, oranges, leafy greens, and bread in a wicker basket. Bright natural light. No text, no logo, and no words.",
  },
  {
    id: "household-v2",
    prompt:
      "A realistic household essentials photo with paper towel rolls, a plain pump soap bottle, and folded white towels on a counter. No text, no logo, and no words.",
  },
];

const args = process.argv.slice(2);
const force = args.includes("--force");
const all = args.includes("--all");
const wantCategories = args.includes("--categories");
const wantPromos = args.includes("--promos");
const suffixFlag = args.indexOf("--suffix");
const suffix = suffixFlag === -1 ? "" : args[suffixFlag + 1] ?? "";
const departments = [];
for (let index = 0; index < args.length; index += 1) {
  if (args[index] === "--department" && args[index + 1]) departments.push(args[index + 1]);
}
const skipValues = new Set();
if (suffixFlag !== -1 && args[suffixFlag + 1]) skipValues.add(suffixFlag + 1);
args.forEach((arg, index) => {
  if (arg === "--department") skipValues.add(index + 1);
});
const queries = args.filter((arg, index) => !arg.startsWith("--") && !skipValues.has(index));

if (!all && !wantCategories && !wantPromos && departments.length === 0 && queries.length === 0) {
  console.log(`Usage: node scripts/generate-product-images.mjs [--all] [--force] [--categories] [name or id ...]

Reads OPENAI_API_KEY from the environment, or from .env.local when that variable is unset.`);
  process.exit(0);
}

const products = JSON.parse(await readFile(path.join(root, "lib", "products.json"), "utf8"));
const byId = new Map(products.map((product) => [product.id, product]));
const byName = new Map(products.map((product) => [product.name.toLowerCase(), product]));

const selected = [];
const seen = new Set();

function addProduct(product, label) {
  if (!product) {
    console.error(`No catalog product matches "${label}".`);
    return;
  }
  if (seen.has(product.id)) return;
  seen.add(product.id);
  selected.push(product);
}

const keepPhotos = new Set([
  "pantry-whole-milk",
  "harbor-white-bread",
  "russet-potato-bag",
  "lumen-table-lamp",
]);

if (all) {
  for (const product of products) addProduct(product, product.id);
} else if (departments.length > 0) {
  const wanted = new Set(departments);
  for (const product of products) {
    if (wanted.has(product.department) && !keepPhotos.has(product.id)) addProduct(product, product.id);
  }
} else {
  for (const query of queries) {
    addProduct(byId.get(query) ?? byName.get(query.toLowerCase()), query);
  }
}

if (selected.length === 0 && !wantCategories && !wantPromos) {
  process.exit(1);
}

await mkdir(outDir, { recursive: true });

const pending = [];
for (const product of selected) {
  const file = path.join(outDir, `${product.id}${suffix}.jpg`);
  if (!force && (await exists(file))) {
    console.log(`skip ${product.id} (already exists)`);
    continue;
  }
  pending.push({
    label: product.id,
    file,
    prompt: `A realistic product photo of ${product.name}. ${product.description} Centered on a white background. No text, no logo, and no words.`,
    logPath: `public/products/${product.id}${suffix}.jpg`,
  });
}

if (wantCategories) {
  const categoryDir = path.join(root, "public", "categories");
  await mkdir(categoryDir, { recursive: true });
  for (const shot of categoryShots) {
    const file = path.join(categoryDir, `${shot.id}.jpg`);
    if (!force && (await exists(file))) {
      console.log(`skip ${shot.id} (already exists)`);
      continue;
    }
    pending.push({
      label: shot.id,
      file,
      prompt: shot.prompt,
      logPath: `public/categories/${shot.id}.jpg`,
    });
  }
}

if (wantPromos) {
  const promoDir = path.join(root, "public", "promos");
  await mkdir(promoDir, { recursive: true });
  for (const shot of promoShots) {
    const file = path.join(promoDir, `${shot.id}.jpg`);
    if (!force && (await exists(file))) {
      console.log(`skip ${shot.id} (already exists)`);
      continue;
    }
    pending.push({
      label: shot.id,
      file,
      prompt: shot.prompt,
      logPath: `public/promos/${shot.id}.jpg`,
    });
  }
}

if (pending.length === 0) {
  process.exit(0);
}

const apiKey = await readApiKey();
if (!apiKey) {
  console.error("Set OPENAI_API_KEY in the environment or in .env.local.");
  process.exit(1);
}

let failed = 0;
for (let index = 0; index < pending.length; index += 1) {
  const { label, file, prompt, logPath } = pending[index];
  try {
    const bytes = await generateImage(apiKey, prompt);
    await writeFile(file, bytes);
    console.log(`wrote ${logPath}`);
  } catch (error) {
    failed += 1;
    console.error(`failed ${label}: ${error.message}`);
  }
  if (index < pending.length - 1) {
    await sleep(pauseMs);
  }
}

process.exit(failed > 0 ? 1 : 0);

async function exists(file) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

async function readApiKey() {
  if (process.env.OPENAI_API_KEY) return process.env.OPENAI_API_KEY.trim();
  let text;
  try {
    text = await readFile(path.join(root, ".env.local"), "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return "";
    throw error;
  }
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    if (key !== "OPENAI_API_KEY") continue;
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    return value.trim();
  }
  return "";
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateImage(apiKey, prompt) {
  const response = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-image-2",
      prompt,
      n: 1,
      size: "1024x1024",
      quality: "medium",
      output_format: "jpeg",
    }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = payload?.error?.message ?? `OpenAI returned ${response.status}`;
    throw new Error(message);
  }
  const encoded = payload?.data?.[0]?.b64_json;
  if (!encoded) throw new Error("OpenAI did not return an image.");
  return Buffer.from(encoded, "base64");
}
