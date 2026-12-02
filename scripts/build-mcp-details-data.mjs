#!/usr/bin/env node
/**
 * Builds MCP_details/tools-data.js from MCP_details/*-tools-schema.json
 * Merges Moomoo (107) + TradingView (38) with full parameter schemas.
 */
import { readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import vm from "vm";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");

const moomooSchema = JSON.parse(
  readFileSync(join(root, "MCP_details/moomoo-tools-schema.json"), "utf8")
);
const tvSchema = JSON.parse(
  readFileSync(join(root, "MCP_details/tradingview-tools-schema.json"), "utf8")
);

function runToolsBundle(jsRelPath, globalKey) {
  const code = readFileSync(join(root, jsRelPath), "utf8");
  const sandbox = { window: {} };
  sandbox.globalThis = sandbox.window;
  const ctx = vm.createContext(sandbox);
  vm.runInContext(code, ctx);
  return sandbox.window[globalKey];
}

const moomooMeta = runToolsBundle("js/moomoo-mcp-tools.js", "MOOMOO_MCP");
const tvMeta = runToolsBundle("js/tradingview-mcp-tools.js", "TRADINGVIEW_MCP");

if (!moomooMeta || moomooMeta.toolCount !== 107) {
  throw new Error("Moomoo metadata missing or wrong count — run build:moomoo-mcp first");
}
if (!tvMeta || tvMeta.toolCount !== 38) {
  throw new Error("TradingView metadata missing or wrong count — run build:mcp-tools first");
}

function formatType(prop) {
  if (prop.enum) return "string";
  if (Array.isArray(prop.type)) {
    return prop.type.filter((t) => t !== "null").join(" | ") || "any";
  }
  if (prop.type) return prop.type;
  if (prop.items) {
    const it = prop.items;
    if (it.type) return `array<${it.type}>`;
    if (it.properties) return "array<object>";
    return "array";
  }
  return "any";
}

function schemaParamsDetailed(inputSchema, prefix = "") {
  if (!inputSchema?.properties) return [];
  const required = new Set(inputSchema.required || []);
  const out = [];
  for (const [name, prop] of Object.entries(inputSchema.properties)) {
    const path = prefix ? `${prefix}.${name}` : name;
    const nestedObject =
      prop.type === "object" && prop.properties && !prop.enum;
    if (nestedObject) {
      out.push(...schemaParamsDetailed(prop, path));
      continue;
    }
  if (prop.type === "array" && prop.items?.properties) {
      for (const [subName, subProp] of Object.entries(prop.items.properties)) {
        const subPath = `${path}[].${subName}`;
        out.push({
          name: subPath,
          type: formatType(subProp),
          required: false,
          enum: subProp.enum ?? null,
          description: subProp.description || "",
        });
      }
      continue;
    }
    out.push({
      name: path,
      type: formatType(prop),
      required: required.has(name),
      enum: prop.enum ?? null,
      description: prop.description || "",
    });
  }
  return out;
}

function schemaById(schema) {
  /** @type {Record<string, {tool: string, description: string, inputSchema: object}>} */
  const map = {};
  for (const t of schema.tools) map[t.tool] = t;
  return map;
}

const moomooRaw = schemaById(moomooSchema);
const tvRaw = schemaById(tvSchema);

function moomooAccessKind(tool) {
  if (tool.accessClass === "read") return "read";
  return "write";
}

function tvAccessKind(id) {
  if (
    /^(mcp-tv-(create|update|delete)|mcp-watchlist-(create|update|delete|add-to|remove-from)|mcp-tv-stop|mcp-tv-restart)/.test(
      id
    )
  ) {
    return "write";
  }
  return "read";
}

function tvAccessLabel(kind) {
  return kind === "write" ? "Write" : "Read-only";
}

const moomooCategories = moomooMeta.categories;

const tvCategoryLabels = Object.fromEntries(
  tvMeta.categories.map((c) => [c.id, c])
);

const moomooTools = moomooMeta.tools.map((t) => {
  const raw = moomooRaw[t.id];
  if (!raw) throw new Error(`Missing raw schema for ${t.id}`);
  const catLabel = moomooCategories.find((c) => c.id === t.category)?.label || t.category;
  return {
    server: "moomoo",
    serverLabel: "Moomoo MCP",
    id: t.id,
    category: t.category,
    categoryLabel: catLabel,
    title: t.title,
    summary: t.summary,
    description: raw.description,
    params: schemaParamsDetailed(raw.inputSchema),
    notes: t.notes,
    example: t.example,
    accessKind: moomooAccessKind(t),
    accessLabel: t.accessLabel,
    accessClass: t.accessClass,
    scope: t.scope,
  };
});

const tvTools = tvMeta.tools.map((t) => {
  const raw = tvRaw[t.id];
  if (!raw) throw new Error(`Missing raw schema for ${t.id}`);
  const kind = tvAccessKind(t.id);
  const catMeta = tvCategoryLabels[t.category];
  return {
    server: "tradingview",
    serverLabel: "TradingView MCP",
    id: t.id,
    category: t.category,
    categoryLabel: catMeta?.label || t.category,
    title: t.title,
    summary: t.summary,
    description: raw.description,
    params: schemaParamsDetailed(raw.inputSchema),
    notes: t.notes,
    example: t.example,
    accessKind: kind,
    accessLabel: tvAccessLabel(kind),
    accessClass: kind === "write" ? "write" : "read",
    scope: kind === "write" ? "mutate" : "read",
  };
});

const tools = [...moomooTools, ...tvTools];
if (tools.length !== 145) {
  throw new Error(`Expected 145 tools, got ${tools.length}`);
}

const payload = {
  generatedAt: new Date().toISOString(),
  toolCount: tools.length,
  moomooCount: 107,
  tradingviewCount: 38,
  servers: {
    moomoo: {
      url: moomooMeta.serverUrl,
      count: 107,
      oauthScopes: moomooMeta.oauthScopes,
    },
    tradingview: {
      url: tvMeta.serverUrl,
      count: 38,
    },
  },
  moomooCategories,
  tradingviewCategories: tvMeta.categories,
  tools,
};

const outPath = join(root, "MCP_details/tools-data.js");
const body = `/* AUTO-GENERATED by scripts/build-mcp-details-data.mjs — do not edit by hand */
(function (global) {
  global.MCP_DETAILS = ${JSON.stringify(payload, null, 2)};
})(typeof window !== "undefined" ? window : globalThis);
`;

writeFileSync(outPath, body);
console.log(`Wrote ${tools.length} tools to ${outPath}`);