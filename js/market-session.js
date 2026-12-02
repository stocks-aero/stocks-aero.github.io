/**
 * US market session logic & tri-clock (NY, Melbourne, Singapore)
 */
(function (global) {
  const TZ = {
    ny: "America/New_York",
    mel: "Australia/Melbourne",
    sg: "Asia/Singapore",
  };

  const fmtTime = (date, tz) =>
    new Intl.DateTimeFormat("en-AU", {
      timeZone: tz,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(date);

  const fmtDateTime = (date, tz) =>
    new Intl.DateTimeFormat("en-AU", {
      timeZone: tz,
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date);

  /** NY wall-clock parts for a given instant */
  function getNYParts(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: TZ.ny,
      weekday: "short",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hour12: false,
    }).formatToParts(date);
    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(map.weekday);
    return {
      weekday: wd,
      hour: parseInt(map.hour, 10),
      minute: parseInt(map.minute, 10),
      second: parseInt(map.second, 10),
    };
  }

  function minutesSinceMidnight(h, m) {
    return h * 60 + m;
  }

  const PRE_START = 4 * 60;
  const REG_START = 9 * 60 + 30;
  const REG_END = 16 * 60;
  const AH_END = 20 * 60;

  function getSession(date = new Date()) {
    const { weekday, hour, minute } = getNYParts(date);
    const mins = minutesSinceMidnight(hour, minute);
    const isWeekday = weekday >= 1 && weekday <= 5;

    if (!isWeekday) {
      return { id: "closed", label: "Closed", reason: "weekend" };
    }
    if (mins >= PRE_START && mins < REG_START) {
      return { id: "premarket", label: "Pre-Market" };
    }
    if (mins >= REG_START && mins < REG_END) {
      return { id: "regular", label: "Regular Open" };
    }
    if (mins >= REG_END && mins < AH_END) {
      return { id: "afterhours", label: "After-Hours" };
    }
    return { id: "closed", label: "Closed", reason: "off-hours" };
  }

  /** Find next transition instant (approx via search from now) */
  function getNextTransition(from = new Date()) {
    const session = getSession(from);
    const transitions = [];
    const step = 60 * 1000;
    let t = from.getTime();
    const horizon = 8 * 24 * 60 * 60 * 1000;
    let cur = session.id;
    for (let i = 0; i < horizon / step; i++) {
      const d = new Date(t);
      const next = getSession(d).id;
      if (next !== cur) {
        transitions.push({ at: d, toSession: next, fromSession: cur });
        cur = next;
        if (transitions.length >= 1) break;
      }
      t += step;
    }
    if (!transitions.length) {
      const d = new Date(t);
      return { at: d, toSession: "regular", fromSession: "closed" };
    }
    return transitions[0];
  }

  function sessionLabel(id) {
    const map = {
      premarket: "Pre-Market",
      regular: "Regular Open",
      afterhours: "After-Hours",
      closed: "Closed",
    };
    return map[id] || id;
  }

  function formatCountdown(ms) {
    if (ms < 0) ms = 0;
    const s = Math.floor(ms / 1000);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h}h ${m}m ${sec}s`;
    if (m > 0) return `${m}m ${sec}s`;
    return `${sec}s`;
  }

  function renderClocks() {
    const now = new Date();
    const elNy = document.getElementById("clock-ny");
    const elMel = document.getElementById("clock-mel");
    const elSg = document.getElementById("clock-sg");
    if (elNy) elNy.textContent = fmtTime(now, TZ.ny);
    if (elMel) elMel.textContent = fmtTime(now, TZ.mel);
    if (elSg) elSg.textContent = fmtTime(now, TZ.sg);

    const pill = document.getElementById("market-pill");
    const countdown = document.getElementById("session-countdown");
    const session = getSession(now);
    if (pill) {
      pill.dataset.session = session.id;
      pill.textContent = session.label;
    }
    if (countdown) {
      const next = getNextTransition(now);
      const ms = next.at.getTime() - now.getTime();
      const toLabel = sessionLabel(next.toSession);
      const mel = fmtDateTime(next.at, TZ.mel);
      const sg = fmtDateTime(next.at, TZ.sg);
      countdown.innerHTML = `Next: <strong>${toLabel}</strong> in ${formatCountdown(ms)}<br>
        <span class="tabular-nums">MEL ${mel} · SGT ${sg}</span>`;
    }
  }

  /** Timeline: map US sessions on 24h axis per timezone */
  function drawTimeline(svgEl) {
    if (!svgEl) return;
    const w = 900;
    const h = 120;
    svgEl.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svgEl.innerHTML = "";

    const rows = [
      { label: "New York", tz: TZ.ny },
      { label: "Melbourne", tz: TZ.mel },
      { label: "Singapore", tz: TZ.sg },
    ];

    const usBlocks = [
      { id: "premarket", label: "Pre", startET: 4, endET: 9.5, color: "#6366f1" },
      { id: "regular", label: "Regular", startET: 9.5, endET: 16, color: "#22c55e" },
      { id: "afterhours", label: "AH", startET: 16, endET: 20, color: "#a855f7" },
    ];

    function etHourToUtcDate(etHour, baseDate) {
      const nyDate = new Intl.DateTimeFormat("en-CA", {
        timeZone: TZ.ny,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(baseDate);
      const h = Math.floor(etHour);
      const m = Math.round((etHour - h) * 60);
      const isoGuess = `${nyDate}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
      let candidate = new Date(isoGuess + "Z");
      for (let offset = -16; offset <= 16; offset++) {
        const test = new Date(candidate.getTime() + offset * 3600000);
        const parts = getNYParts(test);
        if (parts.hour === h && parts.minute === m) return test;
      }
      return baseDate;
    }

    function localHourFraction(date, tz) {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        hour: "numeric",
        minute: "numeric",
        hour12: false,
      }).formatToParts(date);
      const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
      return parseInt(map.hour, 10) + parseInt(map.minute, 10) / 60;
    }

    const now = new Date();
    const ns = "http://www.w3.org/2000/svg";

    rows.forEach((row, ri) => {
      const y = 28 + ri * 32;
      const label = document.createElementNS(ns, "text");
      label.setAttribute("x", "8");
      label.setAttribute("y", y + 4);
      label.setAttribute("fill", "#8b95a5");
      label.setAttribute("font-size", "11");
      label.textContent = row.label;
      svgEl.appendChild(label);

      const track = document.createElementNS(ns, "rect");
      track.setAttribute("x", "100");
      track.setAttribute("y", y - 8);
      track.setAttribute("width", w - 110);
      track.setAttribute("height", "14");
      track.setAttribute("fill", "#1a1f27");
      track.setAttribute("rx", "4");
      svgEl.appendChild(track);

      if (row.label === "New York") {
        usBlocks.forEach((b) => {
          const x1 = 100 + ((b.startET / 24) * (w - 110));
          const x2 = 100 + ((b.endET / 24) * (w - 110));
          const rect = document.createElementNS(ns, "rect");
          rect.setAttribute("x", x1);
          rect.setAttribute("y", y - 8);
          rect.setAttribute("width", Math.max(2, x2 - x1));
          rect.setAttribute("height", "14");
          rect.setAttribute("fill", b.color);
          rect.setAttribute("opacity", "0.75");
          rect.setAttribute("rx", "3");
          svgEl.appendChild(rect);
        });
      } else {
        usBlocks.forEach((b) => {
          const s = etHourToUtcDate(b.startET, now);
          const e = etHourToUtcDate(b.endET, now);
          const h1 = localHourFraction(s, row.tz);
          const h2 = localHourFraction(e, row.tz);
          const x1 = 100 + ((h1 / 24) * (w - 110));
          let x2 = 100 + ((h2 / 24) * (w - 110));
          if (x2 < x1) x2 = 100 + (w - 110);
          const rect = document.createElementNS(ns, "rect");
          rect.setAttribute("x", x1);
          rect.setAttribute("y", y - 8);
          rect.setAttribute("width", Math.max(2, x2 - x1));
          rect.setAttribute("height", "14");
          rect.setAttribute("fill", b.color);
          rect.setAttribute("opacity", "0.55");
          rect.setAttribute("rx", "3");
          svgEl.appendChild(rect);
        });
      }

      const nowH = localHourFraction(now, row.tz);
      const nx = 100 + ((nowH / 24) * (w - 110));
      const marker = document.createElementNS(ns, "line");
      marker.setAttribute("x1", nx);
      marker.setAttribute("x2", nx);
      marker.setAttribute("y1", y - 14);
      marker.setAttribute("y2", y + 10);
      marker.setAttribute("stroke", "#e8ecf1");
      marker.setAttribute("stroke-width", "2");
      svgEl.appendChild(marker);
    });

    const legend = document.createElementNS(ns, "text");
    legend.setAttribute("x", "100");
    legend.setAttribute("y", "112");
    legend.setAttribute("fill", "#8b95a5");
    legend.setAttribute("font-size", "10");
    legend.textContent = "US Pre-Market (04:00–09:30 ET) · Regular (09:30–16:00) · After-Hours (16:00–20:00) — Now marker per zone";
    svgEl.appendChild(legend);
  }

  let clockTimer = null;

  function startClockLoop() {
    renderClocks();
    const svg = document.getElementById("timeline-svg");
    if (svg) drawTimeline(svg);
    if (clockTimer) return;
    clockTimer = setInterval(() => {
      renderClocks();
      if (svg) drawTimeline(svg);
    }, 1000);
  }

  global.StocksAeroMarket = {
    TZ,
    fmtTime,
    fmtDateTime,
    getSession,
    getNextTransition,
    startClockLoop,
    drawTimeline,
  };
})(window);