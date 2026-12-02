#!/usr/bin/env node
/**
 * Replace legacy grok-header / inline dash headers on GrokBots guide pages with shared nav mount.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const GROK_HEADER_RE =
  /<header class="grok-header">[\s\S]*?<\/header>\n/;

const NAV_MOUNT = `  <header class="dash-header" id="zone-header"></header>\n`;

const NAV_SCRIPTS = (prefix) => `  <script src="${prefix}js/market-session.js"></script>
  <script src="${prefix}js/nav.js" data-active="grokbots"></script>
`;

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else if (name === "index.html") acc.push(p);
  }
  return acc;
}

function depthPrefix(filePath) {
  const rel = filePath.replace(ROOT + "/", "");
  const depth = rel.split("/").length - 1;
  return "../".repeat(depth);
}

function patchGrokGuide(filePath) {
  let html = readFileSync(filePath, "utf8");
  if (!html.includes("grok-header") && html.includes('id="zone-header"')) return false;

  const prefix = depthPrefix(filePath);
  html = html.replace(GROK_HEADER_RE, NAV_MOUNT);

  const navBlock = NAV_SCRIPTS(prefix);
  if (!html.includes("js/nav.js")) {
    const marker = `${prefix}js/auth.js"></script>\n  <script>window.StocksAeroAuth`;
    if (html.includes(marker)) {
      html = html.replace(
        marker,
        `${prefix}js/auth.js"></script>\n  <script>window.StocksAeroAuth`
      );
      html = html.replace(
        /<script>window\.StocksAeroAuth\?\.requireAuth\([^)]+\);<\/script>\n/,
        (m) => `${m}${navBlock}\n`
      );
    }
  }

  writeFileSync(filePath, html);
  return true;
}

const guidesRoot = join(ROOT, "GrokBots/bots");
let count = 0;
for (const file of walk(guidesRoot)) {
  if (patchGrokGuide(file)) count += 1;
}
console.log(`Patched ${count} GrokBots guide pages.`);