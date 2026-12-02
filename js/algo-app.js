/**
 * Moomoo Algo strategy flow — node tooltips and canvas chrome.
 */
(function () {
  if (!window.StocksAeroAuth?.requireAuth("../index.html")) return;

  const nodes = {
    start: {
      title: "Start",
      type: "start",
      label: "Securities Strategy",
      explain:
        "Entry point for a Moomoo visual Algo strategy on the Strategy tab. It defines the asset class (securities, not options/crypto) and starts the decision tree on each evaluation tick.",
    },
    positions: {
      title: "Positions Held",
      type: "condition",
      label: 'Holding Qty of <span class="algo-var">Trigger_Symbol1</span> = 0 share(s) ?',
      explain:
        "Branch on inventory: if you hold zero shares of the trigger symbol, look for a long entry (golden cross). If you already hold shares, look for an exit (death cross).",
    },
    golden: {
      title: "Golden Cross",
      type: "condition",
      label:
        'MACD · Technical Pattern (10m) of <span class="algo-var">Trigger_Symbol1</span> is Golden Cross ?',
      explain:
        "Entry signal: on the 10-minute chart, MACD line crosses above the signal line (golden cross). Only evaluated when flat.",
    },
    death: {
      title: "Deadth Cross",
      type: "condition",
      label:
        'MACD · Technical Pattern (10m) of <span class="algo-var">Trigger_Symbol1</span> is Death Cross ?',
      explain:
        "Exit signal: on the 10-minute chart, MACD line crosses below the signal line (death cross). Only evaluated when holding.",
    },
    buying: {
      title: "Buying_Power",
      type: "action",
      label: "Assign Max Qty to… to <span class=\"algo-var\">Buying_Power</span>",
      explain:
        "Compute how many shares cash can support (after strategy variables such as Allocation_Ratio). Stores the result in Buying_Power for the lot-size check.",
    },
    open: {
      title: "Open New Position",
      type: "condition",
      label:
        'Lot Size of <span class="algo-var">Trigger_Symbol1</span> ≤ <span class="algo-var">Buying_Power</span> ?',
      explain:
        "Risk gate: only buy if at least one round lot fits within Buying_Power. Prevents orders that exceed affordable size.",
    },
    buy: {
      title: "Buy Specified Shares",
      type: "action",
      label:
        'Buy <span class="algo-var">Allocation_Ratio</span> Max Qty to Buy (Cash) of <span class="algo-var">Trigger_Symbol1</span> with L…',
      explain:
        "Place a buy for the configured allocation of max affordable quantity, using a limit order (truncated in the screenshot).",
    },
    sell: {
      title: "Sell Available Holdings",
      type: "action",
      label:
        'Sell 100% Max Qty to Sell of <span class="algo-var">Trigger_Symbol1</span> with Lmt order at Lmt Price (Bar Clos…',
      explain:
        "Liquidate the full sellable position on death cross with a limit order priced at bar close (text truncated in screenshot).",
    },
  };

  const panel = document.getElementById("algo-node-detail");
  const titleEl = document.getElementById("algo-node-title");
  const typeEl = document.getElementById("algo-node-type");
  const explainEl = document.getElementById("algo-node-explain");

  function showNode(id) {
    const n = nodes[id];
    if (!n || !panel) return;
    titleEl.textContent = n.title;
    typeEl.textContent =
      n.type === "start"
        ? "Start"
        : n.type === "condition"
          ? "Condition"
          : "Action";
    typeEl.dataset.kind = n.type;
    explainEl.innerHTML = n.explain;
    panel.hidden = false;
    document.querySelectorAll(".algo-flow-node").forEach((el) => {
      el.classList.toggle("is-active", el.dataset.node === id);
    });
  }

  document.querySelectorAll(".algo-flow-node").forEach((el) => {
    const id = el.dataset.node;
    el.addEventListener("mouseenter", () => showNode(id));
    el.addEventListener("focus", () => showNode(id));
    el.addEventListener("click", (e) => {
      e.preventDefault();
      showNode(id);
    });
  });

  const canvas = document.getElementById("algo-flow-svg");
  if (canvas) {
    canvas.addEventListener("click", (e) => {
      if (e.target === canvas || e.target.classList.contains("algo-canvas-bg")) {
        panel.hidden = true;
        document.querySelectorAll(".algo-flow-node").forEach((el) => el.classList.remove("is-active"));
      }
    });
  }

  showNode("start");
})();