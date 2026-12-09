import { dirname, relative } from "path";

/** Exact GoatCounter embed — keep in sync with visitor tracking tests. */
export const GOATCOUNTER_SCRIPT =
  '<script data-goatcounter="https://stocksaero.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>';

/** Indented line inserted immediately before </body> in HTML templates. */
export const GOATCOUNTER_BODY_LINE = `  ${GOATCOUNTER_SCRIPT}\n`;

export const VISITOR_COUNTER_MARKER = "visitor-counter.js";

export function visitorCounterScriptSrc(htmlFile, root) {
  const relDir = relative(root, dirname(htmlFile));
  if (!relDir || relDir === ".") return "js/visitor-counter.js";
  const depth = relDir.split(/[/\\]/).filter(Boolean).length;
  return `${"../".repeat(depth)}js/visitor-counter.js`;
}

export function visitorCounterBodyLine(htmlFile, root) {
  const src = visitorCounterScriptSrc(htmlFile, root);
  return `  <script src="${src}" defer></script>\n`;
}