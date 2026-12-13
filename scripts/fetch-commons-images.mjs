import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "products");
const products = JSON.parse(await readFile(path.join(root, "lib", "products.json"), "utf8"));
const usedUrls = new Set();
const credits = [];
const missing = [];
const blocked = /icon|logo|map\b|diagram|svg|flag|stamp|coat of arms|illustration|drawing|painting|cartoon|texture|postage|emblem|seal\b|microscope|cellar|tractor|field|farm|harvest|plantation|\bcrop\b|acre|barn|milky way|milkweed/i;

await mkdir(outDir, { recursive: true });

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function titleOk(title, must) {
  const text = title.toLowerCase();
  if (blocked.test(text)) return false;
  return must.every((word) => text.includes(word.toLowerCase()));
}

async function search(query) {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.searchParams.set("action", "query");
  url.searchParams.set("format", "json");
  url.searchParams.set("generator", "search");
  url.searchParams.set("gsrsearch", `${query} filetype:bitmap`);
  url.searchParams.set("gsrnamespace", "6");
  url.searchParams.set("gsrlimit", "20");
  url.searchParams.set("prop", "imageinfo");
  url.searchParams.set("iiprop", "url|mime|size|extmetadata");
  url.searchParams.set("iiurlwidth", "1000");

  let response;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    response = await fetch(url, {
      headers: {
        "User-Agent": "WalmartCloneDemo/1.0 (student hackathon storefront)",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(20000),
    });
    if (response.status === 429) {
      await sleep(8000 * (attempt + 1));
      continue;
    }
    break;
  }
  if (!response?.ok) throw new Error(`Commons ${response?.status} for ${query}`);
  const data = await response.json();
  return Object.values(data.query?.pages ?? {}).flatMap((page) => {
    const info = page.imageinfo?.[0];
    if (!info?.thumburl && !info?.url) return [];
    return [{ title: page.title ?? "", ...info }];
  });
}

async function download(result) {
  const source = result.thumburl || result.url;
  if (usedUrls.has(source)) return null;
  const response = await fetch(source, {
    headers: { "User-Agent": "WalmartCloneDemo/1.0 (student hackathon storefront)" },
    redirect: "follow",
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) return null;
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length < 8000) return null;
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
  const png = bytes[0] === 0x89 && bytes[1] === 0x50;
  if (!jpeg && !png) return null;
  usedUrls.add(source);
  return { bytes, jpeg, result, source };
}

async function findPhoto(query, must) {
  const results = (await search(query)).filter((result) => titleOk(result.title, must));
  for (const result of results) {
    const photo = await download(result);
    if (photo) return photo;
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

  let found = await findPhoto(product.query, product.must ?? []);
  await sleep(1200);
  if (!found && product.backup) {
    found = await findPhoto(product.backup, product.mustBackup ?? product.must ?? []);
    await sleep(1200);
  }

  if (!found) {
    missing.push(product.id);
    console.error(`missing ${product.id}`);
    continue;
  }

  if (found.jpeg) {
    await writeFile(dest, found.bytes);
  } else {
    const temp = `${dest}.png`;
    await writeFile(temp, found.bytes);
    await execFileAsync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "85", temp, "--out", dest]);
  }

  const meta = found.result.extmetadata ?? {};
  credits.push({
    id: product.id,
    title: found.result.title.replace(/^File:/, ""),
    creator: meta.Artist?.value?.replace(/<[^>]+>/g, "") ?? "",
    source: found.result.descriptionurl ?? found.source,
    license: meta.LicenseShortName?.value ?? "",
  });
  console.log(`saved ${product.id} <- ${found.result.title}`);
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
