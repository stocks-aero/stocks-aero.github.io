#!/usr/bin/env node
/**
 * Inserts the GoatCounter count script immediately before </body> on every HTML page
 * and regenerates data/tracked-pages.json for the Visitors page table.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from "fs";
import { join, dirname, relative } from "path";
import { fileURLToPath } from "url";
import { GOATCOUNTER_BODY_LINE, GOATCOUNTER_SCRIPT } from "./goatcounter-snippet.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TRACKED_JSON = join(ROOT, "data/tracked-pages.json");

const EXISTING_RE = new RegExp(
  `\\n  <script data-goatcounter="https://stocksaero\\.goatcounter\\.com/count" async src="//gc\\.zgo\\.at/count\\.js"><\\/script>\\n`,
  "g"
);

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else if (name.endsWith(".html")) acc.push(p);
  }
  return acc;
}

function htmlFileToSitePath(filePath) {
  const rel = relative(ROOT, filePath).split("/").join("/");
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) return `/${rel.slice(0, -"index.html".length)}`;
  return `/${rel}`;
}

function patch(filePath) {
  let html = readFileSync(filePath, "utf8");
  html = html.replace(EXISTING_RE, "\n");
  if (html.includes(GOATCOUNTER_SCRIPT)) {
    writeFileSync(filePath, html);
    return false;
  }
  if (!html.includes("</body>")) {
    console.warn(`Skip (no </body>): ${relative(ROOT, filePath)}`);
    return false;
  }
  html = html.replace("</body>", `${GOATCOUNTER_BODY_LINE}</body>`);
  writeFileSync(filePath, html);
  return true;
}

function writeTrackedManifest(htmlFiles) {
  const paths = htmlFiles.map(htmlFileToSitePath).sort((a, b) => a.localeCompare(b));
  const payload = {
    generatedAt: new Date().toISOString(),
    description:
      "Site paths that include the GoatCounter page-view script (one row per HTML page in the repo).",
    paths,
  };
  writeFileSync(TRACKED_JSON, JSON.stringify(payload, null, 2) + "\n", "utf8");
}

const htmlFiles = walk(ROOT).sort();
let patched = 0;
for (const file of htmlFiles) {
  if (patch(file)) patched += 1;
}
writeTrackedManifest(htmlFiles);
console.log(`GoatCounter: inserted on ${patched} HTML page(s), ${htmlFiles.length} total tracked paths.`);