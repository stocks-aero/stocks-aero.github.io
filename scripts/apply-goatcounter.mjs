#!/usr/bin/env node
/**
 * Inserts visitor-counter.js + GoatCounter count script before </body> on every HTML page
 * and regenerates data/tracked-pages.json for the Visitors page table.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from "fs";
import { join, dirname, relative } from "path";
import { fileURLToPath } from "url";
import {
  GOATCOUNTER_BODY_LINE,
  GOATCOUNTER_SCRIPT,
  VISITOR_COUNTER_MARKER,
  visitorCounterBodyLine,
  visitorCounterScriptSrc,
} from "./goatcounter-snippet.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TRACKED_JSON = join(ROOT, "data/tracked-pages.json");

const GOATCOUNTER_EXISTING_RE = new RegExp(
  `\\n  <script data-goatcounter="https://stocksaero\\.goatcounter\\.com/count" async src="//gc\\.zgo\\.at/count\\.js"><\\/script>\\n`,
  "g"
);

const VISITOR_COUNTER_RE =
  /\n  <script src="[^"]*visitor-counter\.js" defer><\/script>\n/g;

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
  let changed = false;

  html = html.replace(GOATCOUNTER_EXISTING_RE, "\n");
  html = html.replace(VISITOR_COUNTER_RE, "\n");

  const counterLine = visitorCounterBodyLine(filePath, ROOT);
  const hasGoat = html.includes(GOATCOUNTER_SCRIPT);
  const hasVisitor = html.includes(VISITOR_COUNTER_MARKER);

  if (html.includes("visitors-page.js") && hasVisitor) {
    const visitorsPageRe =
      /\n  <script src="([^"]*visitor-counter\.js)" defer><\/script>\n(?=\n  <script src="[^"]*visitors-page\.js")/;
    if (!visitorsPageRe.test(html)) {
      html = html.replace(
        /\n  <script src="([^"]*visitors-page\.js)" defer><\/script>\n/,
        `\n  <script src="${visitorCounterScriptSrc(filePath, ROOT)}" defer></script>\n  <script src="$1" defer></script>\n`
      );
      changed = true;
    }
  }

  if (!hasVisitor) {
    if (hasGoat) {
      html = html.replace(GOATCOUNTER_SCRIPT, counterLine + GOATCOUNTER_SCRIPT);
    } else if (html.includes("</body>")) {
      html = html.replace("</body>", `${counterLine}${GOATCOUNTER_BODY_LINE}</body>`);
    }
    changed = true;
  } else if (!hasGoat && html.includes("</body>")) {
    html = html.replace("</body>", `${GOATCOUNTER_BODY_LINE}</body>`);
    changed = true;
  }

  writeFileSync(filePath, html);
  return changed;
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
console.log(
  `Tracking: updated ${patched} HTML page(s); ${htmlFiles.length} paths in tracked-pages.json.`
);