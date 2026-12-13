import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "products");
const products = JSON.parse(await readFile(path.join(root, "lib", "products.json"), "utf8"));
const usedUrls = new Set();
const credits = [];
const missing = [];

await mkdir(outDir, { recursive: true });

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isJpeg(bytes) {
  return bytes.length > 5000 && bytes[0] === 0xff && bytes[1] === 0xd8;
}

async function search(query) {
  const url = new URL("https://api.openverse.org/v1/images/");
  url.searchParams.set("q", query);
  url.searchParams.set("page_size", "20");
  url.searchParams.set("category", "photograph");

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const response = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "walmart-clone-demo/1.0",
      },
      signal: AbortSignal.timeout(20000),
    });
    if (response.status === 429) {
      await sleep(5000 * (attempt + 1));
      continue;
    }
    if (!response.ok) {
      throw new Error(`Openverse ${response.status} for ${query}`);
    }
    const data = await response.json();
    return (data.results ?? []).filter((result) => result && !result.mature && result.url && !usedUrls.has(result.url));
  }

  throw new Error(`Openverse rate limit for ${query}`);
}

async function downloadJpeg(results) {
  for (const result of results) {
    try {
      const response = await fetch(result.url, {
        headers: { "User-Agent": "walmart-clone-demo/1.0" },
        redirect: "follow",
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) continue;
      const bytes = Buffer.from(await response.arrayBuffer());
      if (!isJpeg(bytes)) continue;
      usedUrls.add(result.url);
      return { bytes, result };
    } catch {
      continue;
    }
  }
  return null;
}

for (const product of products) {
  const dest = path.join(outDir, `${product.id}.jpg`);
  try {
    await access(dest);
    console.log(`skip ${product.id}`);
    continue;
  } catch {
    // Download this product.
  }

  let found = await downloadJpeg((await search(product.query)).slice(0, 20));
  await sleep(700);
  if (!found && product.backup) {
    found = await downloadJpeg((await search(product.backup)).slice(0, 20));
    await sleep(700);
  }

  if (!found) {
    missing.push(product.id);
    console.error(`missing ${product.id}`);
    continue;
  }

  await writeFile(dest, found.bytes);
  credits.push({
    id: product.id,
    title: found.result.title,
    creator: found.result.creator,
    source: found.result.foreign_landing_url,
    license: found.result.license,
  });
  console.log(`saved ${product.id}`);
}

let previousCredits = [];
try {
  previousCredits = JSON.parse(await readFile(path.join(outDir, "credits.json"), "utf8"));
} catch {
  previousCredits = [];
}
const creditById = new Map(previousCredits.map((credit) => [credit.id, credit]));
for (const credit of credits) creditById.set(credit.id, credit);
await writeFile(path.join(outDir, "credits.json"), JSON.stringify([...creditById.values()], null, 2));

if (missing.length > 0) {
  console.error(`Missing ${missing.length}: ${missing.join(", ")}`);
  process.exitCode = 1;
} else {
  console.log(`Done. ${credits.length} new photos.`);
}
