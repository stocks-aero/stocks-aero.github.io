/** Exact GoatCounter embed — keep in sync with visitor tracking tests. */
export const GOATCOUNTER_SCRIPT =
  '<script data-goatcounter="https://stocksaero.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>';

/** Indented line inserted immediately before </body> in HTML templates. */
export const GOATCOUNTER_BODY_LINE = `  ${GOATCOUNTER_SCRIPT}\n`;