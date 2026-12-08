(() => {
  "use strict";

  document.documentElement.classList.add("js-ready");

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  const requestedView = new URLSearchParams(window.location.search).get("view");
  const validViews = ["main", "career", "rate", "influence"];
  const initialView = validViews.includes(requestedView) ? requestedView : "main";

  const state = {
    players: [],
    monthly: [],
    meta: null,
    decks: [],
    submissions: [],
    decksLoaded: false,
    decksLoading: false,
    submissionsLoaded: false,
    submissionsLoading: false,
    submissionsPromise: null,
    view: initialView,
    query: "",
    tier: "all",
    includeUnranked: false,
    sort: { key: "rank", dir: "asc" },
    page: 1,
    pageSize: 25,
    deckQuery: "",
    deckSort: "submissions",
    deckLimit: 25,
    shownDecks: [],
    selectedPlayer: null,
    drawerTimer: null,
    toastTimer: null,
    lastFocused: null,
    maxima: { score: 1, careerScore: 1, laterUses: 1 },
  };

  state.sort = { ...getViewDef(state.view).defaultSort };

  const idle = window.requestIdleCallback || ((callback) => setTimeout(callback, 1200));

  function escapeHTML(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
  }

  function monthParts(month) {
    const [year, monthNumber] = String(month).split("-").map(Number);
    return { year, monthNumber };
  }

  function formatMonth(month, short = false) {
    if (!month) return "—";
    const { year, monthNumber } = monthParts(month);
    if (!year || !monthNumber) return String(month);
    return `${MONTHS[monthNumber - 1]} ${short ? `'${String(year).slice(-2)}` : year}`;
  }

  function formatNumber(value, digits = 0) {
    if (value == null || Number.isNaN(Number(value))) return "—";
    return Number(value).toLocaleString("en-US", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  }

  function formatPct(value, digits = 1) {
    if (value == null || Number.isNaN(Number(value))) return "—";
    return `${(Number(value) * 100).toFixed(digits)}%`;
  }

  function displayDeck(decklist) {
    return String(decklist || "").split(" | ").join(" / ");
  }

  function debounce(fn, wait) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  }

  async function fetchJSON(path) {
    const response = await fetch(path, { cache: "no-cache" });
    if (!response.ok) {
      throw new Error(`${path}: ${response.status} ${response.statusText}`);
    }
    return response.json();
  }

  function getViewDef(key) {
    const maxima = state.maxima;
    const defs = {
      main: {
        rankMode: "official",
        rankKey: "rank",
        defaultSort: { key: "rank", dir: "asc" },
        columns: [
          { key: "rank", label: "#", type: "rank", value: (p) => p.rank, sortable: true, defaultDir: "asc", className: "col-rank" },
          { key: "name", label: "Player", type: "player", value: (p) => p.name, sortable: true, defaultDir: "asc", className: "col-player" },
          { key: "score", label: "12-month score", type: "score", value: (p) => p.score, format: 2, barMax: maxima.score, primary: true, sortable: true, defaultDir: "desc", className: "col-score" },
          { key: "careerScore", label: "Career", type: "number", value: (p) => p.careerScore, format: 2, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
          { key: "submissions", label: "Subs", type: "number", value: (p) => p.submissions, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "months", label: "Months", type: "number", value: (p) => p.months, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "missed", label: "Missed", type: "number", value: (p) => p.missedMonths, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
          { key: "debuts", label: "Debuts", type: "number", value: (p) => p.debuts, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "soloDebuts", label: "Solo", type: "number", value: (p) => p.soloDebuts, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "avgPrior", label: "Avg prior", type: "number", value: (p) => p.avgPrior, format: 2, sortable: true, defaultDir: "asc", className: "col-num col-optional" },
          { key: "avgNovelty", label: "Monthly avg", type: "number", value: (p) => p.avgNovelty, format: 3, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
        ],
      },
      career: {
        rankMode: "official",
        rankKey: "careerRank",
        defaultSort: { key: "rank", dir: "asc" },
        columns: [
          { key: "rank", label: "#", type: "rank", value: (p) => p.careerRank, sortable: true, defaultDir: "asc", className: "col-rank" },
          { key: "name", label: "Player", type: "player", value: (p) => p.name, sortable: true, defaultDir: "asc", className: "col-player" },
          { key: "score", label: "Career score", type: "score", value: (p) => p.careerScore, format: 2, barMax: maxima.careerScore, primary: true, sortable: true, defaultDir: "desc", className: "col-score" },
          { key: "mainScore", label: "12-month", type: "number", value: (p) => p.score, format: 2, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
          { key: "submissions", label: "Subs", type: "number", value: (p) => p.submissions, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "months", label: "Months", type: "number", value: (p) => p.months, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "missed", label: "Missed", type: "number", value: (p) => p.missedMonths, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
          { key: "debuts", label: "Debuts", type: "number", value: (p) => p.debuts, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "soloDebuts", label: "Solo", type: "number", value: (p) => p.soloDebuts, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "avgPrior", label: "Avg prior", type: "number", value: (p) => p.avgPrior, format: 2, sortable: true, defaultDir: "asc", className: "col-num col-optional" },
          { key: "avgNovelty", label: "Monthly avg", type: "number", value: (p) => p.avgNovelty, format: 3, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
        ],
      },
      rate: {
        rankMode: "official",
        rankKey: "rateRank",
        defaultSort: { key: "rank", dir: "asc" },
        columns: [
          { key: "rank", label: "#", type: "rank", value: (p) => p.rateRank, sortable: true, defaultDir: "asc", className: "col-rank" },
          { key: "name", label: "Player", type: "player", value: (p) => p.name, sortable: true, defaultDir: "asc", className: "col-player" },
          { key: "score", label: "Monthly avg", type: "score", value: (p) => p.avgNovelty, format: 3, barMax: 1, primary: true, sortable: true, defaultDir: "desc", className: "col-score" },
          { key: "months", label: "Months", type: "number", value: (p) => p.months, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "missed", label: "Missed", type: "number", value: (p) => p.missedMonths, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
          { key: "submissions", label: "Subs", type: "number", value: (p) => p.submissions, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "debuts", label: "Debuts", type: "number", value: (p) => p.debuts, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "soloDebuts", label: "Solo", type: "number", value: (p) => p.soloDebuts, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "avgPrior", label: "Avg prior", type: "number", value: (p) => p.avgPrior, format: 2, sortable: true, defaultDir: "asc", className: "col-num col-optional" },
          { key: "mainScore", label: "12-month score", type: "number", value: (p) => p.score, format: 2, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
        ],
      },
      influence: {
        rankMode: "position",
        rankKey: null,
        defaultSort: { key: "score", dir: "desc" },
        columns: [
          { key: "rank", label: "#", type: "rank", value: null, sortable: false, className: "col-rank" },
          { key: "name", label: "Player", type: "player", value: (p) => p.name, sortable: true, defaultDir: "asc", className: "col-player" },
          { key: "score", label: "Later uses", type: "score", value: (p) => p.laterUses, format: 0, barMax: maxima.laterUses, primary: true, sortable: true, defaultDir: "desc", className: "col-score" },
          { key: "pioneered", label: "Decks pioneered", type: "number", value: (p) => p.pioneered, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "submissions", label: "Subs", type: "number", value: (p) => p.submissions, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "months", label: "Months", type: "number", value: (p) => p.months, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "missed", label: "Missed", type: "number", value: (p) => p.missedMonths, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
          { key: "debuts", label: "Debuts", type: "number", value: (p) => p.debuts, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "soloDebuts", label: "Solo", type: "number", value: (p) => p.soloDebuts, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "mainScore", label: "12-month score", type: "number", value: (p) => p.score, format: 2, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
        ],
      },
    };
    return defs[key] || defs.main;
  }

  const VIEW_NOTES = {
    main: "12-month half-life with a 95% lower bound. Missed league months after a player's first submission count as 0.",
    career: "Unweighted monthly lower bound. Every month counts equally; missed months are 0.",
    rate: "Average monthly novelty including zero months. Short, dense records lead.",
    influence: "Total later uses of decks the player debuted. Measures reach, not just firsts.",
  };

  function formatCellValue(value, column) {
    if (value == null || Number.isNaN(Number(value))) return "—";
    if (column.type === "number" || column.type === "score") {
      return formatNumber(value, column.format ?? 0);
    }
    return String(value);
  }

  function rankMarkup(rank) {
    if (rank == null || Number.isNaN(Number(rank))) {
      return '<span class="rank-badge unranked">—</span>';
    }
    const number = Number(rank);
    const accent = number >= 1 && number <= 3 ? ` rank-${number}` : "";
    return `<span class="rank-badge${accent}">${number}</span>`;
  }

  function renderCell(player, column, rank) {
    const className = column.className || "";
    if (column.type === "rank") {
      return `<td class="${className}">${rankMarkup(rank)}</td>`;
    }
    if (column.type === "player") {
      return `<td class="player-cell ${className}"><button class="player-link" type="button" data-player-id="${player.id}">${escapeHTML(player.name)}</button></td>`;
    }
    if (column.type === "score") {
      const value = column.value(player);
      const numeric = value == null ? 0 : Number(value);
      const width = column.barMax > 0 ? Math.max(0, Math.min(100, (numeric / column.barMax) * 100)) : 0;
      return `<td class="${className}"><div class="score-cell${column.primary ? " is-primary" : ""}"><span class="score-num">${formatCellValue(value, column)}</span><span class="score-track"><span class="score-fill" style="width:${width}%"></span></span></div></td>`;
    }
    return `<td class="num ${className}">${formatCellValue(column.value(player), column)}</td>`;
  }

  function getFilteredPlayers() {
    let rows = state.players;
    if (!state.includeUnranked) {
      rows = rows.filter((player) => player.qualified);
    }
    if (state.tier !== "all") {
      rows = rows.filter((player) => player.tier === state.tier);
    }
    const query = state.query.trim().toLowerCase();
    if (query) {
      rows = rows.filter((player) => player.name.toLowerCase().includes(query));
    }
    return rows;
  }

  function sortPlayers(rows, viewDef) {
    const column = viewDef.columns.find((item) => item.key === state.sort.key)
      || viewDef.columns.find((item) => item.key === viewDef.defaultSort.key);
    if (!column) return [...rows];
    const direction = state.sort.dir === "asc" ? 1 : -1;
    const isText = column.type === "player";
    return [...rows].sort((a, b) => {
      const aValue = column.value(a);
      const bValue = column.value(b);
      const aMissing = aValue == null || Number.isNaN(Number(aValue));
      const bMissing = bValue == null || Number.isNaN(Number(bValue));
      if (aMissing && bMissing) return 0;
      if (aMissing) return 1;
      if (bMissing) return -1;
      if (isText) {
        return aValue.localeCompare(bValue) * direction;
      }
      return (Number(aValue) - Number(bValue)) * direction;
    });
  }

  function renderRankings() {
    const viewDef = getViewDef(state.view);
    const rows = sortPlayers(getFilteredPlayers(), viewDef);
    const total = rows.length;
    const pageCount = Math.max(1, Math.ceil(total / state.pageSize));
    state.page = Math.min(Math.max(1, state.page), pageCount);
    const start = (state.page - 1) * state.pageSize;
    const pageRows = rows.slice(start, start + state.pageSize);

    renderRankingHead(viewDef);
    renderRankingBody(viewDef, pageRows, start);
    updateRankingFooter(total, pageCount, start, pageRows.length);
    const note = $("#view-note");
    if (note) note.textContent = VIEW_NOTES[state.view] || VIEW_NOTES.main;
  }

  function renderRankingHead(viewDef) {
    const thead = $("#ranking-thead");
    thead.innerHTML = `<tr>${viewDef.columns.map((column) => {
      const active = state.sort.key === column.key;
      const ariaSort = active
        ? ` aria-sort="${state.sort.dir === "asc" ? "ascending" : "descending"}"`
        : "";
      if (column.sortable === false) {
        return `<th class="${column.className || ""}"${ariaSort}>${column.label}</th>`;
      }
      const icon = active ? (state.sort.dir === "asc" ? "↑" : "↓") : "↕";
      return `<th class="${column.className || ""}"${ariaSort}><button class="sort-btn" type="button" data-sort-key="${column.key}">${column.label}<span class="sort-icon" aria-hidden="true">${icon}</span></button></th>`;
    }).join("")}</tr>`;
  }

  function renderRankingBody(viewDef, rows, start) {
    const tbody = $("#ranking-tbody");
    if (!rows.length) {
      tbody.innerHTML = `<tr><td class="table-loading" colspan="${viewDef.columns.length}">No players match those filters.</td></tr>`;
      return;
    }
    tbody.innerHTML = rows.map((player, index) => {
      const rank = viewDef.rankMode === "position"
        ? start + index + 1
        : player[viewDef.rankKey];
      const cells = viewDef.columns.map((column) => renderCell(player, column, rank)).join("");
      return `<tr data-player-id="${player.id}" tabindex="0">${cells}</tr>`;
    }).join("");
  }

  function updateRankingFooter(total, pageCount, start, shown) {
    const count = $("#ranking-count");
    if (!total) {
      count.textContent = "No players match those filters.";
    } else {
      const noun = state.includeUnranked ? "players" : "ranked players";
      count.textContent = `Showing ${formatNumber(start + 1)}–${formatNumber(start + shown)} of ${formatNumber(total)} ${noun}`;
    }
    $("#page-label").textContent = `Page ${state.page} of ${pageCount}`;
    $("#page-prev").disabled = state.page <= 1;
    $("#page-next").disabled = state.page >= pageCount;
  }

  function renderLeader() {
    const leader = state.players.find((player) => Number(player.rank) === 1) || state.players[0];
    const container = $("#leader-card");
    if (!leader) return;
    container.innerHTML = `
      <div class="leader-top">
        <span class="leader-kicker">Innovation leader</span>
        <span class="leader-rank">01</span>
      </div>
      <h2 class="leader-name">${escapeHTML(leader.name)}</h2>
      <p class="leader-group">${escapeHTML(leader.group)} · ${formatNumber(leader.submissions)} submissions</p>
      <div class="leader-score">
        <span>${formatNumber(leader.score, 2)}</span>
        <small>innovation score</small>
      </div>
      <div class="leader-stats">
        <div><b>${formatNumber(leader.soloDebuts)}</b><span>solo debuts</span></div>
        <div><b>${formatNumber(leader.debuts)}</b><span>debut decks</span></div>
        <div><b>${formatNumber(leader.avgPrior, 2)}</b><span>avg prior uses</span></div>
      </div>
      <p class="leader-note">${formatNumber(leader.soloDebuts)} solo discoveries across ${formatNumber(leader.submissions)} submissions — first to ${formatNumber(leader.debuts)} decks. ${formatNumber(leader.months)} tracked months, ${formatNumber(leader.missedMonths)} missed.</p>
      <button class="text-link" type="button" data-player="${leader.id}">View player card →</button>
      <div class="leader-stamp" aria-hidden="true">#1<br>12-MONTH</div>
    `;
  }

  function renderStats() {
    const meta = state.meta;
    if (!meta) return;
    const values = {
      submissions: formatNumber(meta.submissions),
      players: formatNumber(meta.players),
      decks: formatNumber(meta.decks),
      qualified: formatNumber(meta.qualified),
      debutShare: formatPct(meta.debutShare),
    };
    Object.entries(values).forEach(([key, value]) => {
      const element = $(`[data-stat="${key}"]`);
      if (element) element.textContent = value;
    });
  }

  function niceCeil(value) {
    if (value <= 10) return 10;
    const power = 10 ** Math.floor(Math.log10(value));
    const fraction = value / power;
    let nice;
    if (fraction <= 1) nice = 1;
    else if (fraction <= 2) nice = 2;
    else if (fraction <= 5) nice = 5;
    else nice = 10;
    return nice * power;
  }

  function renderTimeline() {
    const container = $("#timeline-chart");
    const data = state.monthly;
    if (!container || !data.length) return;

    const width = Math.max(container.clientWidth || 0, 680);
    const height = 360;
    const margin = { top: 28, right: 56, bottom: 44, left: 56 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    const maxSubmissions = Math.max(...data.map((item) => item.submissions), 1);
    const niceMax = niceCeil(maxSubmissions);
    const slot = innerWidth / data.length;
    const barWidth = Math.max(2, Math.min(16, slot * 0.55));
    const x = (index) => margin.left + slot * (index + 0.5);
    const ySubmissions = (value) => margin.top + innerHeight - (value / niceMax) * innerHeight;
    const yShare = (value) => margin.top + innerHeight - value * innerHeight;

    let svg = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Monthly submissions and share of first-ever decks">`;

    for (let step = 0; step <= 4; step += 1) {
      const value = (niceMax * step) / 4;
      const y = ySubmissions(value);
      svg += `<line class="grid-line" x1="${margin.left}" x2="${width - margin.right}" y1="${y}" y2="${y}"/>`;
      svg += `<text class="axis-label" x="${margin.left - 10}" y="${y + 3}" text-anchor="end">${formatNumber(value)}</text>`;
    }

    [0, 0.5, 1].forEach((value) => {
      const y = yShare(value);
      svg += `<text class="axis-label" x="${width - margin.right + 10}" y="${y + 3}" text-anchor="start">${value * 100}%</text>`;
    });

    data.forEach((item, index) => {
      const y = ySubmissions(item.submissions);
      const barHeight = margin.top + innerHeight - y;
      svg += `<rect class="bar" x="${x(index) - barWidth / 2}" y="${y}" width="${barWidth}" height="${barHeight}" data-index="${index}"><title>${formatMonth(item.month)} — ${formatNumber(item.submissions)} submissions; ${formatPct(item.debutShare)} debuts</title></rect>`;
    });

    const points = data.map((item, index) => [x(index), yShare(item.debutShare)]);
    const path = points.map((point, index) => `${index ? "L" : "M"}${point[0].toFixed(2)},${point[1].toFixed(2)}`).join(" ");
    svg += `<path class="share-line" d="${path}"/>`;

    data.forEach((item, index) => {
      svg += `<circle class="share-point" cx="${x(index)}" cy="${yShare(item.debutShare)}" r="3"><title>${formatMonth(item.month)} — ${formatPct(item.debutShare)} debut share</title></circle>`;
    });

    data.forEach((item, index) => {
      if (index % 6 === 0) {
        svg += `<text class="axis-label" x="${x(index)}" y="${height - margin.bottom + 20}" text-anchor="middle">${formatMonth(item.month, true)}</text>`;
      }
    });

    let busiestIndex = 0;
    data.forEach((item, index) => {
      if (item.submissions > data[busiestIndex].submissions) busiestIndex = index;
    });
    const busiest = data[busiestIndex];
    svg += `<text class="chart-annotation" x="${x(busiestIndex)}" y="${ySubmissions(busiest.submissions) - 9}" text-anchor="middle">${formatNumber(busiest.submissions)}</text>`;
    svg += "</svg>";

    container.innerHTML = svg;
    $("#timeline-note").textContent = `Busiest month: ${formatMonth(busiest.month)} · ${formatNumber(busiest.submissions)} submissions`;
  }

  async function loadDecks() {
    if (state.decksLoaded || state.decksLoading) return;
    state.decksLoading = true;
    try {
      state.decks = await fetchJSON("data/decks.json");
      state.decksLoaded = true;
      renderDecks();
    } catch (error) {
      console.error(error);
      $("#deck-tbody").innerHTML = '<tr><td class="table-loading" colspan="6">Could not load deck data.</td></tr>';
      $("#deck-count").textContent = "Deck data unavailable.";
    } finally {
      state.decksLoading = false;
    }
  }

  function renderDecks() {
    if (!state.decksLoaded) return;
    const query = state.deckQuery.trim().toLowerCase();
    let rows = [...state.decks];
    if (query) {
      rows = rows.filter((deck) => {
        return deck.deck.toLowerCase().includes(query)
          || deck.firstSubmitters.toLowerCase().includes(query);
      });
    }
    switch (state.deckSort) {
      case "newest":
        rows.sort((a, b) => b.firstMonth.localeCompare(a.firstMonth) || b.submissions - a.submissions);
        break;
      case "novelty":
        rows.sort((a, b) => b.avgNovelty - a.avgNovelty || b.submissions - a.submissions);
        break;
      case "players":
        rows.sort((a, b) => b.players - a.players || b.submissions - a.submissions);
        break;
      default:
        rows.sort((a, b) => b.submissions - a.submissions || a.firstMonth.localeCompare(b.firstMonth));
    }

    const total = rows.length;
    state.shownDecks = rows.slice(0, state.deckLimit);
    const tbody = $("#deck-tbody");
    if (!state.shownDecks.length) {
      tbody.innerHTML = '<tr><td class="table-loading" colspan="6">No decks match that search.</td></tr>';
    } else {
      tbody.innerHTML = state.shownDecks.map((deck, index) => {
        const meter = Math.max(0, Math.min(100, Math.round(deck.avgNovelty * 100)));
        return `<tr>
          <td class="deck-name">${escapeHTML(deck.deck)} <button class="deck-copy" type="button" data-deck-index="${index}" title="Copy decklist" aria-label="Copy decklist">copy</button></td>
          <td class="num col-optional">${formatMonth(deck.firstMonth)}</td>
          <td class="num">${formatNumber(deck.submissions)}</td>
          <td class="num col-optional">${formatNumber(deck.players)}</td>
          <td><span class="novelty-meter" aria-hidden="true"><span style="width:${meter}%"></span></span><span class="num">${formatNumber(deck.avgNovelty, 3)}</span></td>
          <td class="col-optional deck-first" title="${escapeHTML(deck.firstSubmitters)}">${escapeHTML(deck.firstSubmitters)}</td>
        </tr>`;
      }).join("");
    }
    $("#deck-count").textContent = `Showing ${formatNumber(state.shownDecks.length)} of ${formatNumber(total)} decks`;
    $("#deck-more").hidden = state.shownDecks.length >= total;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      showToast("Decklist copied");
    } catch (error) {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
      showToast("Decklist copied");
    }
  }

  function showToast(message) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 1800);
  }

  function renderDrawerHeader(player) {
    const rankLabel = player.rank ? `#${player.rank} innovation` : "Unranked";
    $("#drawer-content").innerHTML = `
      <div class="drawer-header">
        <div class="drawer-rank">${escapeHTML(rankLabel)} · ${escapeHTML(player.tier)}</div>
        <h2 class="drawer-name" id="drawer-name">${escapeHTML(player.name)}</h2>
        <div class="drawer-sub">${escapeHTML(player.group)} · ${formatMonth(player.firstMonth)}–${formatMonth(player.lastMonth)}</div>
      </div>
      <div class="drawer-body">
        <div class="drawer-stats">
          <div class="drawer-stat"><b>${formatNumber(player.score, 2)}</b><span>12-month score</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.careerScore, 2)}</b><span>career score</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.submissions)}</b><span>submissions</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.months)}</b><span>months tracked</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.missedMonths)}</b><span>missed months</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.avgNovelty, 3)}</b><span>monthly avg</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.perSubmissionNovelty, 3)}</b><span>per-sub avg</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.debuts)}</b><span>debut decks</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.soloDebuts)}</b><span>solo debuts</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.avgPrior, 2)}</b><span>avg prior uses</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.pioneered)}</b><span>decks pioneered</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.laterUses)}</b><span>later uses</span></div>
        </div>
        <div class="drawer-section">
          <h3>Novelty profile</h3>
          <div class="novelty-strip" id="novelty-strip"><span class="drawer-empty">Loading submissions…</span></div>
          <p class="chart-caption">Each bar is one submission; height is its novelty weight. Light blue = debut, deep blue = solo debut. Missed months after the first submission count as 0 in the score.</p>
        </div>
        <div class="drawer-section">
          <h3>Submissions</h3>
          <ul class="sub-list" id="sub-list"><li class="drawer-empty">Loading submissions…</li></ul>
        </div>
      </div>
    `;
  }

  function renderPlayerSubmissions(player) {
    const submissions = state.submissions
      .filter((submission) => submission.playerId === player.id)
      .sort((a, b) => b.month.localeCompare(a.month));
    const strip = $("#novelty-strip");
    const list = $("#sub-list");
    if (!strip || !list) return;

    if (!submissions.length) {
      strip.innerHTML = '<span class="drawer-empty">No submission rows found.</span>';
      list.innerHTML = '<li class="drawer-empty">No submission rows found.</li>';
      return;
    }

    strip.innerHTML = [...submissions].reverse().map((submission) => {
      const height = Math.max(4, Math.round((submission.novelty || 0) * 76));
      const className = submission.solo ? "is-solo" : submission.debut ? "is-debut" : "";
      const label = `${formatMonth(submission.month)} — novelty ${formatNumber(submission.novelty, 2)}${submission.debut ? " · debut" : ""}${submission.solo ? " · solo" : ""}`;
      return `<span class="novelty-bar ${className}" style="height:${height}px" title="${escapeHTML(label)}"></span>`;
    }).join("");

    list.innerHTML = submissions.map((submission) => {
      const tags = [];
      if (submission.debut) tags.push('<span class="tag tag-debut">debut</span>');
      if (submission.solo) tags.push('<span class="tag tag-solo">solo</span>');
      if (!submission.debut) tags.push(`<span class="tag tag-copied">${formatNumber(submission.prior)} prior</span>`);
      if (submission.deckTotal > 1) tags.push(`<span class="tag">${formatNumber(submission.deckTotal)} total</span>`);
      const width = Math.max(0, Math.min(100, Math.round((submission.novelty || 0) * 100)));
      return `<li class="sub-item">
        <div class="sub-month">${formatMonth(submission.month, true)}</div>
        <div>
          <div class="sub-deck">${escapeHTML(displayDeck(submission.deck))}</div>
          <div class="sub-meta">${tags.join(" ")}</div>
        </div>
        <div class="sub-novelty"><b>${formatNumber(submission.novelty, 2)}</b><span class="mini-track"><span class="mini-fill" style="width:${width}%"></span></span></div>
      </li>`;
    }).join("");
  }

  async function loadSubmissions() {
    if (state.submissionsLoaded) return state.submissions;
    if (state.submissionsLoading) return state.submissionsPromise;
    state.submissionsLoading = true;
    state.submissionsPromise = fetchJSON("data/submissions.json")
      .then((data) => {
        state.submissions = data;
        state.submissionsLoaded = true;
        return data;
      })
      .finally(() => {
        state.submissionsLoading = false;
      });
    return state.submissionsPromise;
  }

  async function openPlayer(playerId) {
    const player = state.players.find((item) => item.id === playerId);
    if (!player) return;
    state.selectedPlayer = player;
    state.lastFocused = document.activeElement;
    renderDrawerHeader(player);
    showDrawer();
    try {
      await loadSubmissions();
      renderPlayerSubmissions(player);
    } catch (error) {
      console.error(error);
      const strip = $("#novelty-strip");
      const list = $("#sub-list");
      if (strip) strip.innerHTML = '<span class="drawer-empty">Could not load submissions.</span>';
      if (list) list.innerHTML = '<li class="drawer-empty">Could not load submissions.</li>';
    }
  }

  function showDrawer() {
    const drawer = $("#player-drawer");
    const scrim = $("#scrim");
    clearTimeout(state.drawerTimer);
    drawer.hidden = false;
    scrim.hidden = false;
    document.body.classList.add("drawer-open");
    requestAnimationFrame(() => {
      drawer.classList.add("is-open");
      scrim.classList.add("is-open");
    });
    $("#drawer-close").focus();
  }

  function hideDrawer() {
    const drawer = $("#player-drawer");
    const scrim = $("#scrim");
    drawer.classList.remove("is-open");
    scrim.classList.remove("is-open");
    document.body.classList.remove("drawer-open");
    clearTimeout(state.drawerTimer);
    state.drawerTimer = setTimeout(() => {
      drawer.hidden = true;
      scrim.hidden = true;
    }, 380);
    if (state.lastFocused && typeof state.lastFocused.focus === "function") {
      state.lastFocused.focus();
    }
  }

  function bindEvents() {
    $("#ranking-search").addEventListener("input", debounce((event) => {
      state.query = event.target.value;
      state.page = 1;
      renderRankings();
    }, 120));

    $("#view-select").addEventListener("change", (event) => {
      state.view = event.target.value;
      state.sort = { ...getViewDef(state.view).defaultSort };
      state.page = 1;
      const url = new URL(window.location.href);
      url.searchParams.set("view", state.view);
      history.replaceState(null, "", url);
      renderRankings();
    });

    $("#tier-select").addEventListener("change", (event) => {
      state.tier = event.target.value;
      state.page = 1;
      renderRankings();
    });

    $("#include-unranked").addEventListener("change", (event) => {
      state.includeUnranked = event.target.checked;
      state.page = 1;
      renderRankings();
    });

    $("#page-prev").addEventListener("click", () => {
      state.page -= 1;
      renderRankings();
    });

    $("#page-next").addEventListener("click", () => {
      state.page += 1;
      renderRankings();
    });

    $("#ranking-thead").addEventListener("click", (event) => {
      const button = event.target.closest("button[data-sort-key]");
      if (!button) return;
      const key = button.dataset.sortKey;
      const viewDef = getViewDef(state.view);
      const column = viewDef.columns.find((item) => item.key === key);
      if (!column || column.sortable === false) return;
      if (state.sort.key === key) {
        state.sort.dir = state.sort.dir === "asc" ? "desc" : "asc";
      } else {
        state.sort.key = key;
        state.sort.dir = column.defaultDir || "desc";
      }
      state.page = 1;
      renderRankings();
    });

    $("#ranking-tbody").addEventListener("click", (event) => {
      const row = event.target.closest("tr[data-player-id]");
      if (!row) return;
      openPlayer(Number(row.dataset.playerId));
    });

    $("#ranking-tbody").addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const row = event.target.closest("tr[data-player-id]");
      if (!row) return;
      event.preventDefault();
      openPlayer(Number(row.dataset.playerId));
    });

    document.addEventListener("click", (event) => {
      const trigger = event.target.closest("[data-player]");
      if (trigger) openPlayer(Number(trigger.dataset.player));
    });

    $("#deck-search").addEventListener("input", debounce((event) => {
      state.deckQuery = event.target.value;
      state.deckLimit = 50;
      renderDecks();
    }, 120));

    $("#deck-sort").addEventListener("change", (event) => {
      state.deckSort = event.target.value;
      state.deckLimit = 50;
      renderDecks();
    });

    $("#deck-more").addEventListener("click", () => {
      state.deckLimit += 25;
      renderDecks();
    });

    $("#deck-tbody").addEventListener("click", (event) => {
      const button = event.target.closest(".deck-copy");
      if (!button) return;
      event.stopPropagation();
      const deck = state.shownDecks[Number(button.dataset.deckIndex)];
      if (deck) copyText(deck.decklist || deck.deck.split(" / ").join(" | "));
    });

    $("#drawer-close").addEventListener("click", hideDrawer);
    $("#scrim").addEventListener("click", hideDrawer);
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && $("#player-drawer").classList.contains("is-open")) {
        hideDrawer();
      }
    });

    $("#player-drawer").addEventListener("keydown", (event) => {
      if (event.key !== "Tab") return;
      const focusable = $$("button, [href], input, select, textarea, [tabindex]:not([tabindex='-1'])", $("#player-drawer"))
        .filter((element) => !element.disabled && element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    $$(".site-nav a").forEach((link) => {
      link.addEventListener("click", () => {
        if (link.getAttribute("href") === "#decks") loadDecks();
      });
    });

    window.addEventListener("resize", debounce(() => {
      if (state.monthly.length) renderTimeline();
    }, 150));
  }

  function setupReveal() {
    const sections = $$(".section");
    if (!("IntersectionObserver" in window)) {
      sections.forEach((section) => section.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -60px 0px" });
    sections.forEach((section) => observer.observe(section));
  }

  function showLoadError(error) {
    console.error(error);
    const tbody = $("#ranking-tbody");
    if (tbody) {
      tbody.innerHTML = '<tr><td class="table-loading" colspan="9">Could not load the ranking data. If you opened this file directly, serve it through a local web server or GitHub Pages.</td></tr>';
    }
    const count = $("#ranking-count");
    if (count) count.textContent = "Data unavailable.";
  }

  async function init() {
    bindEvents();
    setupReveal();
    const viewSelect = $("#view-select");
    if (viewSelect) viewSelect.value = state.view;
    try {
      const [players, monthly, meta] = await Promise.all([
        fetchJSON("data/players.json"),
        fetchJSON("data/monthly.json"),
        fetchJSON("data/meta.json"),
      ]);
      state.players = players;
      state.monthly = monthly;
      state.meta = meta;
      state.maxima = {
        score: Math.max(1, ...players.map((player) => Number(player.score) || 0)),
        careerScore: Math.max(1, ...players.map((player) => Number(player.careerScore) || 0)),
        laterUses: Math.max(1, ...players.map((player) => Number(player.laterUses) || 0)),
      };
      renderLeader();
      renderStats();
      renderRankings();
      renderTimeline();
      idle(() => loadDecks());
      if (window.location.hash) {
        requestAnimationFrame(() => {
          const target = document.getElementById(window.location.hash.slice(1));
          if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
        });
      }
    } catch (error) {
      showLoadError(error);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
