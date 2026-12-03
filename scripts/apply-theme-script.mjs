#!/usr/bin/env node
/**
 * Inserts synchronous js/theme.js before the first stylesheet on every HTML page.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from "fs";
import { join, dirname, relative } from "path";
import { fileURLToPath } from "url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else if (name.endsWith(".html")) acc.push(p);
  }
  return acc;
}

function themePrefix(filePath) {
  const rel = relative(ROOT, filePath);
  const depth = rel.split("/").length - 1;
  return depth ? `${"../".repeat(depth)}` : "";
}

function patch(filePath) {
  let html = readFileSync(filePath, "utf8");
  const prefix = themePrefix(filePath);
  const src = `${prefix}js/theme.js`;
  const tag = `  <script src="${src}"></script>\n`;

  const existingRe = new RegExp(
    `\\n  <script src="[^"]*js/theme\\.js"><\\/script>\\n`,
    "g"
  );
  html = html.replace(existingRe, "\n");

  if (html.includes(`src="${src}"`)) {
    writeFileSync(filePath, html);
    return false;
  }

  const sheetMatch = html.match(/\n  <link rel="stylesheet"/);
  if (!sheetMatch) {
    html = html.replace("</head>", `${tag}</head>`);
  } else {
    const idx = html.indexOf(sheetMatch[0]);
    html = html.slice(0, idx) + `\n${tag}` + html.slice(idx);
  }

  writeFileSync(filePath, html);
  return true;
}

let count = 0;
for (const file of walk(ROOT)) {
  if (patch(file)) count += 1;
}
console.log(`Inserted theme.js on ${count} HTML page(s).`);