#!/usr/bin/env node
/**
 * Adds auth-guard (head) + auth require (body) to MCP / GrokBots HTML pages.
 * Safe to re-run on section indexes and GrokBots/bots guide pages.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from "fs";
import { join } from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const HEAD_MARKERS = [
  /\n  <script src="[^"]*js\/auth-config\.js"><\/script>\n/g,
  /\n  <script src="[^"]*js\/auth\.js"><\/script>\n/g,
  /\n  <script>window\.StocksAeroAuth\?\.requireAuth\([^)]+\);<\/script>\n/g,
];

const BODY_AUTH = `  <script src="{{PREFIX}}js/auth-config.js"></script>
  <script src="{{PREFIX}}js/auth.js"></script>
  <script>window.StocksAeroAuth?.requireAuth("{{LOGIN}}");</script>
`;

function patchFile(filePath, prefix, login, beforeFirstScript) {
  let html = readFileSync(filePath, "utf8");
  for (const re of HEAD_MARKERS) {
    html = html.replace(re, "\n");
  }

  const bodyBlock = BODY_AUTH.replace(/\{\{PREFIX\}\}/g, prefix).replace(
    /\{\{LOGIN\}\}/g,
    login
  );
  const authPath = `${prefix}js/auth-config.js`;
  if (!html.includes(authPath)) {
    if (beforeFirstScript) {
      const firstBodyScript = html.search(/\n  <script src=/);
      if (firstBodyScript !== -1) {
        html =
          html.slice(0, firstBodyScript) +
          "\n" +
          bodyBlock +
          "\n" +
          html.slice(firstBodyScript);
      } else {
        html = html.replace("</body>", `${bodyBlock}\n</body>`);
      }
    } else {
      html = html.replace("</body>", `${bodyBlock}\n</body>`);
    }
  }

  const guardLine = `  <script src="${prefix}js/auth-guard.js" data-login="${login}"></script>\n`;
  html = html.replace(/\n  <script src="[^"]*auth-guard\.js"[^>]*><\/script>\n/g, "\n");
  html = html.replace("</head>", `${guardLine}</head>`);

  writeFileSync(filePath, html);
}

function walkGrokGuides(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      patchFile(join(p, "index.html"), "../../../", "../../../index.html", false);
    }
  }
}

const sections = [
  { file: join(ROOT, "MCP_details/index.html"), prefix: "../", login: "../index.html" },
  { file: join(ROOT, "MoomooMCP/index.html"), prefix: "../", login: "../index.html" },
  {
    file: join(ROOT, "TradingViewMCP/index.html"),
    prefix: "../",
    login: "../index.html",
  },
  { file: join(ROOT, "GrokBots/index.html"), prefix: "../", login: "../index.html" },
];

for (const { file, prefix, login } of sections) {
  patchFile(file, prefix, login, true);
}

walkGrokGuides(join(ROOT, "GrokBots/bots"));

console.log("Auth patches applied.");