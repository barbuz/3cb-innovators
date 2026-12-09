(() => {
  "use strict";

  document.documentElement.classList.add("js-ready");

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  const POD_TIER_ORDER = { Exemplar: 0, Contender: 1, Aspirant: 2, Novice: 3 };
  const ROMAN_VALUES = {
    I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10,
  };

  const requestedParams = new URLSearchParams(window.location.search);
  const requestedView = requestedParams.get("view");
  const requestedPlayer = requestedParams.get("player");
  const validViews = ["main", "career", "rate"];
  const initialView = validViews.includes(requestedView) ? requestedView : "main";

  const state = {
    players: [],
    meta: null,
    cardImages: {},
    submissions: [],
    submissionsLoaded: false,
    submissionsLoading: false,
    submissionsPromise: null,
    months: [],
    view: initialView,
    query: "",
    tier: "all",
    includeUnranked: false,
    sort: { key: "rank", dir: "asc" },
    page: 1,
    pageSize: 25,
    selectedPlayer: null,
    drawerTimer: null,
    toastTimer: null,
    lastFocused: null,
    maxima: { score: 1, careerScore: 1 },
  };

  state.sort = { ...getViewDef(state.view).defaultSort };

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

  function podSortKey(pod) {
    const [tier, numeral] = String(pod || "").split(/\s+/);
    return [POD_TIER_ORDER[tier] ?? 99, ROMAN_VALUES[numeral] ?? 0];
  }

  function winRateValue(submission) {
    if (submission.winRate == null) return -1;
    const value = Number(submission.winRate);
    return Number.isFinite(value) ? value : -1;
  }

  function bestWhimsySubmission(submissions) {
    return [...submissions].sort((a, b) => {
      const novelty = (Number(b.novelty) || 0) - (Number(a.novelty) || 0);
      if (novelty) return novelty;
      const winRate = winRateValue(b) - winRateValue(a);
      if (winRate) return winRate;
      const [aTier, aNumber] = podSortKey(a.pod);
      const [bTier, bNumber] = podSortKey(b.pod);
      if (aTier !== bTier) return aTier - bTier;
      if (aNumber !== bNumber) return aNumber - bNumber;
      return String(a.month).localeCompare(String(b.month));
    })[0];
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
          { key: "score", label: "Whimsy score", type: "score", value: (p) => p.score, format: 2, barMax: maxima.score, primary: true, sortable: true, defaultDir: "desc", className: "col-score" },
          { key: "careerScore", label: "Career", type: "number", value: (p) => p.careerScore, format: 2, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
          { key: "submissions", label: "Subs", type: "number", value: (p) => p.submissions, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "months", label: "Months", type: "number", value: (p) => p.months, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "missed", label: "Missed", type: "number", value: (p) => p.missedMonths, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
          { key: "debuts", label: "Novel", type: "number", value: (p) => p.debuts, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "soloDebuts", label: "Solo novel", type: "number", value: (p) => p.soloDebuts, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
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
          { key: "score", label: "Career whimsy", type: "score", value: (p) => p.careerScore, format: 2, barMax: maxima.careerScore, primary: true, sortable: true, defaultDir: "desc", className: "col-score" },
          { key: "mainScore", label: "12-month whimsy", type: "number", value: (p) => p.score, format: 2, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
          { key: "submissions", label: "Subs", type: "number", value: (p) => p.submissions, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "months", label: "Months", type: "number", value: (p) => p.months, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "missed", label: "Missed", type: "number", value: (p) => p.missedMonths, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
          { key: "debuts", label: "Novel", type: "number", value: (p) => p.debuts, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "soloDebuts", label: "Solo novel", type: "number", value: (p) => p.soloDebuts, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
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
          { key: "score", label: "Mean whimsy", type: "score", value: (p) => p.avgNovelty, format: 3, barMax: 1, primary: true, sortable: true, defaultDir: "desc", className: "col-score" },
          { key: "months", label: "Months", type: "number", value: (p) => p.months, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "missed", label: "Missed", type: "number", value: (p) => p.missedMonths, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
          { key: "submissions", label: "Subs", type: "number", value: (p) => p.submissions, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "debuts", label: "Novel", type: "number", value: (p) => p.debuts, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "soloDebuts", label: "Solo novel", type: "number", value: (p) => p.soloDebuts, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
          { key: "avgPrior", label: "Avg prior", type: "number", value: (p) => p.avgPrior, format: 2, sortable: true, defaultDir: "asc", className: "col-num col-optional" },
          { key: "mainScore", label: "12-month whimsy", type: "number", value: (p) => p.score, format: 2, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
        ],
      },
    };
    return defs[key] || defs.main;
  }

  const VIEW_NOTES = {
    main: "Conservative 12-month whimsy. Missed league months count as zero.",
    career: "Career-long whimsy with every month equal. Missed months are 0.",
    rate: "Mean monthly whimsy, zeros included. Short, dense records lead.",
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
      return `<td class="player-cell ${className}"><a class="player-link" href="?player=${player.id}" data-player-id="${player.id}">${escapeHTML(player.name)}</a></td>`;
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
        <span class="leader-kicker">Most Whimsical Player</span>
        <span class="leader-rank">01</span>
      </div>
      <h2 class="leader-name">${escapeHTML(leader.name)}</h2>
      <p class="leader-group">${escapeHTML(leader.group)} · ${formatNumber(leader.submissions)} submissions</p>
      <div class="leader-score">
        <span>${formatNumber(leader.score, 2)}</span>
        <small>whimsy score</small>
      </div>
      <div class="leader-stats">
        <div><b>${formatNumber(leader.soloDebuts)}</b><span>solo novel decks</span></div>
        <div><b>${formatNumber(leader.debuts)}</b><span>novel decks</span></div>
        <div><b>${formatNumber(leader.avgPrior, 2)}</b><span>avg prior uses</span></div>
      </div>
      <p class="leader-note">Peak whimsy: ${formatNumber(leader.soloDebuts)} solo discoveries across ${formatNumber(leader.submissions)} submissions — first to ${formatNumber(leader.debuts)} decks. ${formatNumber(leader.months)} tracked months, ${formatNumber(leader.missedMonths)} missed.</p>
      <a class="text-link" href="?player=${leader.id}" data-player="${leader.id}">View player card →</a>
      <div class="leader-stamp" role="img" aria-label="Most Whimsical Player"><span>M.W.P.</span></div>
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

  async function copyText(text, message = "Copied") {
    try {
      await navigator.clipboard.writeText(text);
      showToast(message);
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
      showToast(message);
    }
  }

  function showToast(message, duration = 1800) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => toast.classList.remove("is-visible"), duration);
  }

  function renderDrawerHeader(player) {
    const rankLabel = player.rank ? `#${player.rank} whimsy` : "Unranked";
    $("#drawer-content").innerHTML = `
      <div class="drawer-header">
        <div class="drawer-rank">${escapeHTML(rankLabel)} · ${escapeHTML(player.tier)}</div>
        <h2 class="drawer-name" id="drawer-name">${escapeHTML(player.name)}</h2>
        <div class="drawer-sub">${escapeHTML(player.group)} · ${formatMonth(player.firstMonth)}–${formatMonth(player.lastMonth)}</div>
        <button class="text-link drawer-share" type="button" data-copy-player-link>Copy player link</button>
      </div>
      <div class="drawer-body">
        <div class="drawer-stats">
          <div class="drawer-stat"><b>${formatNumber(player.score, 2)}</b><span>whimsy score</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.careerScore, 2)}</b><span>career whimsy</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.submissions)}</b><span>submissions</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.missedMonths)}</b><span>missed months</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.avgNovelty, 3)}</b><span>monthly avg</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.debuts)}</b><span>novel decks</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.soloDebuts)}</b><span>solo novel decks</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.avgPrior, 2)}</b><span>avg prior uses</span></div>
        </div>
        <div class="drawer-section">
          <h3>Best whimsy</h3>
          <div id="best-whimsy"><span class="drawer-empty">Loading submissions…</span></div>
        </div>
        <div class="drawer-section">
          <h3>Whimsy profile</h3>
          <div class="novelty-strip" id="novelty-strip"><span class="drawer-empty">Loading submissions…</span></div>
          <p class="chart-caption">Each bar is one league month; tap or hover for details. Height is its whimsy weight. Light blue = novel deck, <span class="whimsy-note">pink = solo novel deck</span>, dashed = missed month. Missed months after the first submission count as 0 in the score.</p>
        </div>
        <div class="drawer-section">
          <h3>Submissions</h3>
          <ul class="sub-list" id="sub-list"><li class="drawer-empty">Loading submissions…</li></ul>
          <p class="chart-caption sub-caption">Tap or hover the win rate for the W-T-L record. Win rate uses league score: wins count 1, ties 0.5, losses 0. The first value is the league group for that month.</p>
        </div>
      </div>
    `;
  }

  function renderBestWhimsy(submissions) {
    const target = $("#best-whimsy");
    if (!target) return;
    if (!submissions.length) {
      target.innerHTML = '<span class="drawer-empty">No submissions found.</span>';
      return;
    }
    const best = bestWhimsySubmission(submissions);
    const cards = String(best.deck || "").split(" | ").filter(Boolean).slice(0, 3);
    const images = state.cardImages || {};
    const cardsHTML = cards.map((name) => {
      const image = images[name.toLowerCase()];
      const visual = image
        ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(name)}" loading="lazy" decoding="async">`
        : `<span class="best-card-missing">${escapeHTML(name)}</span>`;
      return `<figure class="best-card">${visual}<figcaption>${escapeHTML(name)}</figcaption></figure>`;
    }).join("");
    const record = best.games != null
      ? `${formatNumber(best.wins)}-${formatNumber(best.ties)}-${formatNumber(best.losses)}`
      : "";
    target.innerHTML = `
      <div class="best-whimsy">
        <div class="best-whimsy-summary">
          <span class="best-whimsy-score">${formatNumber(best.novelty, 2)}</span>
          <span class="best-whimsy-label">whimsy</span>
          <span class="best-whimsy-meta">${escapeHTML(best.pod || "—")} · ${formatPct(best.winRate)} win rate${record ? ` · ${record}` : ""} · ${formatMonth(best.month)}</span>
        </div>
        <div class="best-cards">${cardsHTML}</div>
        <p class="chart-caption">Top deck by whimsy, then win rate, then pod.</p>
      </div>
    `;
  }

  function renderPlayerSubmissions(player) {
    const submissions = state.submissions
      .filter((submission) => submission.playerId === player.id)
      .sort((a, b) => a.month.localeCompare(b.month));
    renderBestWhimsy(submissions);
    const strip = $("#novelty-strip");
    const list = $("#sub-list");
    if (!strip || !list) return;

    if (!submissions.length) {
      strip.innerHTML = '<span class="drawer-empty">No submission rows found.</span>';
      list.innerHTML = '<li class="drawer-empty">No submission rows found.</li>';
      return;
    }

    const byMonth = new Map(submissions.map((submission) => [submission.month, submission]));
    const leagueMonths = [...new Set([
      ...state.months,
      ...submissions.map((submission) => submission.month),
    ])].sort();
    const timeline = leagueMonths
      .filter((month) => month >= player.firstMonth)
      .map((month) => byMonth.get(month) || { month, missed: true });

    strip.innerHTML = timeline.map((entry) => {
      if (entry.missed) {
        const label = `${formatMonth(entry.month, true)} — missed month · 0.00 novelty`;
        return `<span class="novelty-bar is-missed" role="img" aria-label="${escapeHTML(label)}" title="${escapeHTML(label)}" data-tip="${escapeHTML(label)}"></span>`;
      }
      const height = Math.max(4, Math.round((entry.novelty || 0) * 76));
      const className = entry.solo ? "is-solo" : entry.debut ? "is-debut" : "";
      const facts = [
        entry.debut ? "novel deck" : null,
        entry.solo ? "solo" : null,
        entry.pod || null,
        entry.winRate != null ? `${formatPct(entry.winRate)} win rate` : null,
      ].filter(Boolean).join(" · ");
      const label = `${formatMonth(entry.month)} — novelty ${formatNumber(entry.novelty, 2)}${facts ? ` · ${facts}` : ""}`;
      return `<span class="novelty-bar ${className}" style="height:${height}px" role="img" aria-label="${escapeHTML(label)}" title="${escapeHTML(label)}" data-tip="${escapeHTML(label)}"></span>`;
    }).join("");

    const listEntries = [...timeline].sort((a, b) => b.month.localeCompare(a.month));
    list.innerHTML = listEntries.map((entry) => {
      if (entry.missed) {
        return `<li class="sub-item is-missed">
          <div class="sub-month">${formatMonth(entry.month, true)}</div>
          <div>
            <div class="sub-deck">Missed month</div>
            <div class="sub-meta"><span class="tag tag-missed">missed</span></div>
          </div>
          <div class="sub-novelty"><b>0.00</b><span class="mini-track"><span class="mini-fill" style="width:0%"></span></span></div>
        </li>`;
      }
      const tags = [];
      if (entry.debut) tags.push('<span class="tag tag-debut">novel</span>');
      if (entry.solo) tags.push('<span class="tag tag-solo">solo</span>');
      if (!entry.debut) tags.push(`<span class="tag tag-copied">${formatNumber(entry.prior)} prior</span>`);
      if (entry.deckTotal > 1) tags.push(`<span class="tag">${formatNumber(entry.deckTotal)} total</span>`);
      const width = Math.max(0, Math.min(100, Math.round((entry.novelty || 0) * 100)));
      const recordTitle = entry.games != null
        ? `${formatNumber(entry.wins)} wins, ${formatNumber(entry.ties)} ties, ${formatNumber(entry.losses)} losses`
        : "";
      const winRateTitle = entry.winRate != null
        ? `${formatPct(entry.winRate)} win rate${recordTitle ? `. ${recordTitle}` : ""}`
        : "";
      const facts = [
        entry.pod ? `<span class="sub-fact">${escapeHTML(entry.pod)}</span>` : "",
        entry.winRate != null ? `<span class="sub-fact" role="button" tabindex="0" aria-label="${escapeHTML(winRateTitle)}" title="${escapeHTML(recordTitle)}" data-tip="${escapeHTML(recordTitle)}">${formatPct(entry.winRate)} win rate</span>` : "",
      ].filter(Boolean).join("");
      return `<li class="sub-item">
        <div class="sub-month">${formatMonth(entry.month, true)}</div>
        <div>
          <div class="sub-deck">${escapeHTML(displayDeck(entry.deck))}</div>
          <div class="sub-facts">${facts}</div>
          <div class="sub-meta">${tags.join(" ")}</div>
        </div>
        <div class="sub-novelty"><b>${formatNumber(entry.novelty, 2)}</b><span class="mini-track"><span class="mini-fill" style="width:${width}%"></span></span></div>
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

  function setPlayerParam(playerId) {
    const url = new URL(window.location.href);
    if (playerId == null) {
      url.searchParams.delete("player");
    } else {
      url.searchParams.set("player", String(playerId));
    }
    history.replaceState(null, "", url);
  }

  function playerShareUrl(playerId) {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("player", String(playerId));
    if (state.view !== "main") url.searchParams.set("view", state.view);
    return url.toString();
  }

  async function openPlayer(playerId) {
    const player = state.players.find((item) => item.id === playerId);
    if (!player) {
      setPlayerParam(null);
      return;
    }
    state.selectedPlayer = player;
    setPlayerParam(player.id);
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
    state.selectedPlayer = null;
    setPlayerParam(null);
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
      event.preventDefault();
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
      if (trigger) {
        event.preventDefault();
        openPlayer(Number(trigger.dataset.player));
      }
    });

    document.addEventListener("click", (event) => {
      const tip = event.target.closest("[data-tip]");
      if (tip && tip.dataset.tip) {
        event.preventDefault();
        showToast(tip.dataset.tip, 3200);
        return;
      }
      const strip = event.target.closest("#novelty-strip");
      if (!strip) return;
      const bars = [...strip.querySelectorAll(".novelty-bar[data-tip]")];
      if (!bars.length) return;
      let nearest = null;
      let nearestDistance = Infinity;
      for (const bar of bars) {
        const rect = bar.getBoundingClientRect();
        const distance = Math.abs(rect.left + rect.width / 2 - event.clientX);
        if (distance < nearestDistance) {
          nearest = bar;
          nearestDistance = distance;
        }
      }
      if (nearest) {
        event.preventDefault();
        showToast(nearest.dataset.tip, 3200);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const tip = event.target.closest("[data-tip][role='button']");
      if (!tip || !tip.dataset.tip) return;
      event.preventDefault();
      showToast(tip.dataset.tip, 3200);
    });

    document.addEventListener("error", (event) => {
      const image = event.target;
      if (!(image instanceof HTMLImageElement) || !image.closest(".best-card")) return;
      const fallback = document.createElement("span");
      fallback.className = "best-card-missing";
      fallback.textContent = image.alt;
      image.replaceWith(fallback);
    }, true);

    $("#drawer-content").addEventListener("click", (event) => {
      const trigger = event.target.closest("[data-copy-player-link]");
      if (!trigger || !state.selectedPlayer) return;
      copyText(playerShareUrl(state.selectedPlayer.id), "Player link copied");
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
      const [players, meta, monthly, cardImages] = await Promise.all([
        fetchJSON("data/players.json"),
        fetchJSON("data/meta.json"),
        fetchJSON("data/monthly.json"),
        fetchJSON("data/card-images.json").catch(() => ({})),
      ]);
      state.players = players;
      state.meta = meta;
      state.cardImages = cardImages;
      state.months = monthly.map((row) => row.month).sort();
      state.maxima = {
        score: Math.max(1, ...players.map((player) => Number(player.score) || 0)),
        careerScore: Math.max(1, ...players.map((player) => Number(player.careerScore) || 0)),
      };
      renderLeader();
      renderStats();
      renderRankings();
      const playerId = Number(requestedPlayer);
      if (Number.isInteger(playerId) && playerId > 0) openPlayer(playerId);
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
