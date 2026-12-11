(() => {
  "use strict";

  document.documentElement.classList.add("js-ready");

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const MONTHS_LONG = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];

  const POD_TIER_ORDER = { Exemplar: 0, Contender: 1, Aspirant: 2, Novice: 3 };
  const ROMAN_VALUES = {
    I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10,
  };

  const requestedParams = new URLSearchParams(window.location.search);
  const requestedView = requestedParams.get("view");
  const requestedPlayer = requestedParams.get("player");
  const requestedMwp = requestedParams.get("mwp");
  const mwpStyle = ["strip", "above", "tile", "inline", "cta", "cta-split"].includes(requestedMwp) ? requestedMwp : "cta";
  document.body.classList.add(`mwp-style-${mwpStyle}`);
  const legacyViewSort = {
    career: { key: "careerScore", dir: "desc" },
    rate: { key: "avgNovelty", dir: "desc" },
  }[requestedView] || null;

  const state = {
    players: [],
    meta: null,
    showcase: null,
    cardImages: {},
    submissions: [],
    submissionsLoaded: false,
    submissionsLoading: false,
    submissionsPromise: null,
    months: [],
    query: "",
    tier: "all",
    includeUnranked: false,
    sort: legacyViewSort || { key: "rank", dir: "asc" },
    page: 1,
    pageSize: 25,
    selectedPlayer: null,
    drawerTimer: null,
    toastTimer: null,
    lastFocused: null,
    maxima: { score: 1, careerScore: 1 },
  };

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

  function formatMonthLong(month) {
    if (!month) return "—";
    const { year, monthNumber } = monthParts(month);
    if (!year || !monthNumber) return String(month);
    return `${MONTHS_LONG[monthNumber - 1]} ${year}`;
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

  function getTableDef() {
    const maxima = state.maxima;
    return {
      defaultSort: { key: "rank", dir: "asc" },
      columns: [
        { key: "rank", label: "#", type: "rank", value: (p) => p.rank, sortable: false, defaultDir: "asc", className: "col-rank" },
        { key: "name", label: "Player", type: "player", value: (p) => p.name, sortable: false, defaultDir: "asc", className: "col-player" },
        { key: "score", label: "Whimsy score", type: "score", value: (p) => p.score, format: 2, barMax: maxima.score, primary: true, sortable: true, defaultDir: "desc", className: "col-score" },
        { key: "careerScore", label: "Career whimsy", type: "score", value: (p) => p.careerScore, format: 2, barMax: maxima.careerScore, sortable: true, defaultDir: "desc", className: "col-score" },
        { key: "avgNovelty", label: "Mean whimsy", type: "score", value: (p) => p.avgNovelty, format: 3, barMax: 1, sortable: true, defaultDir: "desc", className: "col-score" },
        { key: "submissions", label: "Subs", type: "number", value: (p) => p.submissions, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
        { key: "months", label: "Months", type: "number", value: (p) => p.months, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
        { key: "missed", label: "Missed", type: "number", value: (p) => p.missedMonths, sortable: true, defaultDir: "desc", className: "col-num col-optional" },
        { key: "debuts", label: "Novel", type: "number", value: (p) => p.debuts, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
        { key: "soloDebuts", label: "Solo novel", type: "number", value: (p) => p.soloDebuts, sortable: true, defaultDir: "desc", className: "col-num col-mobile-hide" },
        { key: "avgPrior", label: "Avg prior", type: "number", value: (p) => p.avgPrior, format: 2, sortable: true, defaultDir: "asc", className: "col-num col-optional" },
      ],
    };
  }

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
      const primary = column.primary || state.sort.key === column.key;
      return `<td class="${className}"><div class="score-cell${primary ? " is-primary" : ""}"><span class="score-num">${formatCellValue(value, column)}</span><span class="score-track"><span class="score-fill" style="width:${width}%"></span></span></div></td>`;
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
      const aMissing = aValue == null || (!isText && Number.isNaN(Number(aValue)));
      const bMissing = bValue == null || (!isText && Number.isNaN(Number(bValue)));
      if (aMissing && bMissing) return 0;
      if (aMissing) return 1;
      if (bMissing) return -1;
      if (isText) {
        return aValue.localeCompare(bValue, undefined, { sensitivity: "base" }) * direction;
      }
      return (Number(aValue) - Number(bValue)) * direction;
    });
  }

  function rankKeyForSort(key) {
    if (key === "careerScore") return "careerRank";
    if (key === "avgNovelty") return "rateRank";
    return "rank";
  }

  function renderRankings() {
    const viewDef = getTableDef();
    const rows = sortPlayers(getFilteredPlayers(), viewDef);
    const total = rows.length;
    const pageCount = Math.max(1, Math.ceil(total / state.pageSize));
    state.page = Math.min(Math.max(1, state.page), pageCount);
    const start = (state.page - 1) * state.pageSize;
    const pageRows = rows.slice(start, start + state.pageSize);

    renderRankingHead(viewDef);
    renderRankingBody(viewDef, pageRows, rankKeyForSort(state.sort.key));
    updateRankingFooter(total, pageCount, start, pageRows.length);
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

  function renderRankingBody(viewDef, rows, rankKey) {
    const tbody = $("#ranking-tbody");
    if (!rows.length) {
      tbody.innerHTML = `<tr><td class="table-loading" colspan="${viewDef.columns.length}">No players match those filters.</td></tr>`;
      return;
    }
    tbody.innerHTML = rows.map((player) => {
      const rank = player[rankKey];
      const cells = viewDef.columns.map((column) => renderCell(player, column, rank)).join("");
      return `<tr data-player-id="${player.id}" tabindex="0">${cells}</tr>`;
    }).join("");
  }

  function updateRankingFooter(total, pageCount, start, shown) {
    const count = $("#ranking-count");
    if (!total) {
      count.textContent = "No players match those filters.";
    } else {
      count.textContent = `Showing ${formatNumber(start + 1)}–${formatNumber(start + shown)} of ${formatNumber(total)} players`;
    }
    $("#page-label").textContent = `Page ${state.page} of ${pageCount}`;
    $("#page-prev").disabled = state.page <= 1;
    $("#page-next").disabled = state.page >= pageCount;
  }

  function showcaseCardMarkup(name, image) {
    const visual = image
      ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(name)}" loading="eager" decoding="async">`
      : `<span class="showcase-card-missing">${escapeHTML(name)}</span>`;
    return `<figure class="showcase-card-item">${visual}</figure>`;
  }

  function renderShowcase() {
    const showcase = state.showcase;
    const container = $("#showcase-card");
    if (!container) return;
    if (!showcase) {
      container.innerHTML = '<p class="showcase-empty">No deck showcase yet.</p>';
      return;
    }
    const cards = String(showcase.deck || "").split(" | ").filter(Boolean).slice(0, 3);
    const images = state.cardImages || {};
    const cardsHTML = cards
      .map((name) => showcaseCardMarkup(name, images[name.toLowerCase()]))
      .join("");
    const record = showcase.games != null
      ? `${formatNumber(showcase.wins)}–${formatNumber(showcase.ties)}–${formatNumber(showcase.losses)}`
      : "—";
    const badge = showcase.solo
      ? "Never seen before"
      : showcase.debut ? "First sighting" : "Rarely played";
    container.innerHTML = `
      <div class="showcase-top">
        <span class="showcase-kicker"><span class="showcase-kicker-mark" aria-hidden="true">◆</span> Whimsy of the month</span>
        <span class="showcase-month">${formatMonth(showcase.month, true)}</span>
      </div>
      <div class="showcase-cards">${cardsHTML}</div>
      <h2 class="showcase-title">${cards.map(escapeHTML).join('<span class="showcase-sep" aria-hidden="true"> / </span>')}</h2>
      <p class="showcase-byline">by <a href="?player=${showcase.playerId}" data-player="${showcase.playerId}">${escapeHTML(showcase.playerName)}</a> <span aria-hidden="true">·</span> ${escapeHTML(showcase.playerGroup)}</p>
      <div class="showcase-stats">
        <div><b>${formatNumber(showcase.novelty, 2)}</b><span>whimsy</span></div>
        <div><b>${formatPct(showcase.winRate)}</b><span>win rate</span></div>
        <div><b>${record}</b><span>record</span></div>
      </div>
      <div class="showcase-foot">
        <span class="showcase-tag">${badge}</span>
        <span class="showcase-context">from ${formatNumber(showcase.monthSubmissions)} submissions · ${formatNumber(showcase.monthDecks)} decks</span>
      </div>
    `;
  }

  function renderMostWhimsical() {
    const leader = state.players.find((player) => Number(player.rank) === 1) || state.players[0];
    if (!leader) {
      document.body.classList.add("mwp-no-leader");
      return;
    }
    const name = escapeHTML(leader.name);
    const score = formatNumber(leader.score, 2);
    const href = `?player=${leader.id}`;
    const link = (className, label, extra = "") =>
      `<a class="${className}" href="${href}" data-player="${leader.id}"${extra}>${label}</a>`;

    const strip = $("#mwp-strip");
    if (strip) {
      strip.innerHTML = `
        <span class="rank-badge rank-1" aria-hidden="true">01</span>
        <span class="mwp-strip-copy">
          <span class="mwp-strip-kicker">Most whimsical player</span>
          ${link("mwp-strip-name", name)}
        </span>
        <span class="mwp-strip-score"><b>${score}</b><small>whimsy</small></span>
        ${link("mwp-strip-arrow", "→", ` aria-label="View ${name}'s player card"`)}
      `;
    }

    const tile = $("#mwp-tile");
    if (tile) {
      tile.innerHTML = `
        <span class="stat-value">${score}</span>
        <span class="stat-label">most whimsical · ${link("", name)}</span>
      `;
    }

    const inline = $("#mwp-inline");
    if (inline) {
      inline.innerHTML = `
        <span class="hero-mwp-label">Most whimsical player</span>
        ${link("hero-mwp-name", name)}
        <span class="hero-mwp-score">${score}</span>
        <span class="hero-mwp-arrow" aria-hidden="true">→</span>
      `;
    }

    const cta = $("#mwp-cta");
    if (cta) {
      if (mwpStyle === "cta") {
        cta.innerHTML = `
          <a class="mwp-cta-button" href="#rankings" aria-label="See the full ranking. Current most whimsical player: ${name}, ${score} whimsy.">
            <span class="rank-badge rank-1" aria-hidden="true">01</span>
            <span class="mwp-cta-copy">
              <span class="mwp-cta-kicker">Most whimsical player</span>
              <span class="mwp-cta-name">${name} <span class="mwp-cta-score">${score}</span></span>
            </span>
            <span class="mwp-cta-invite">See ranking <span aria-hidden="true">↓</span></span>
          </a>
        `;
      } else if (mwpStyle === "cta-split") {
        cta.innerHTML = `
          <div class="mwp-cta-split">
            <a class="mwp-cta-leader" href="${href}" data-player="${leader.id}" aria-label="View ${name}'s player card">
              <span class="rank-badge rank-1" aria-hidden="true">01</span>
              <span class="mwp-cta-copy">
                <span class="mwp-cta-kicker">Most whimsical player</span>
                <span class="mwp-cta-name">${name} <span class="mwp-cta-score">${score}</span></span>
              </span>
            </a>
            <a class="mwp-cta-ranking" href="#rankings">Ranking <span aria-hidden="true">↓</span></a>
          </div>
        `;
      }
    }
  }

  function renderStats() {
    const meta = state.meta;
    if (!meta) return;
    const hasDateRange = Boolean(meta.firstMonth && meta.lastMonth);
    const firstYear = hasDateRange ? String(meta.firstMonth).slice(0, 4) : "—";
    const lastYear = hasDateRange ? String(meta.lastMonth).slice(0, 4) : "—";
    const dateRange = hasDateRange ? `${firstYear}—${lastYear}` : "—";
    const snapshot = hasDateRange
      ? `${formatMonthLong(meta.firstMonth)} – ${formatMonthLong(meta.lastMonth)}`
      : "—";
    const values = {
      submissions: formatNumber(meta.submissions),
      players: formatNumber(meta.players),
      decks: formatNumber(meta.decks),
      debutShare: formatPct(meta.debutShare),
      dateRange,
      snapshot,
      halfLifeMonths: formatNumber(meta.halfLifeMonths),
      minSubmissions: formatNumber(meta.minSubmissions),
      soloDebutCredit: formatNumber(meta.soloDebutCredit, 1),
      jointDebutCredit: formatNumber(meta.jointDebutCredit, 1),
    };
    Object.entries(values).forEach(([key, value]) => {
      $$(`[data-stat="${key}"]`).forEach((element) => {
        element.textContent = value;
      });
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

  const BADGE_WIDTH = 1200;
  const BADGE_HEIGHT = 630;

  function badgeFont(size, weight, family) {
    const stack = family === "mono"
      ? '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace'
      : '"Exo 2", system-ui, sans-serif';
    return `${weight} ${size}px ${stack}`;
  }

  function fitFontSize(ctx, text, maxWidth, startSize, minSize, weight, family) {
    let size = startSize;
    while (size > minSize) {
      ctx.font = badgeFont(size, weight, family);
      if (ctx.measureText(text).width <= maxWidth) return size;
      size -= 2;
    }
    return minSize;
  }

  function drawBadgeBackground(ctx) {
    ctx.fillStyle = "#0a0e17";
    ctx.fillRect(0, 0, BADGE_WIDTH, BADGE_HEIGHT);

    ctx.strokeStyle = "rgba(120, 150, 220, 0.055)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= BADGE_WIDTH; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, BADGE_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= BADGE_HEIGHT; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(BADGE_WIDTH, y + 0.5);
      ctx.stroke();
    }

    const glow = ctx.createRadialGradient(980, 20, 10, 980, 20, 560);
    glow.addColorStop(0, "rgba(61, 123, 255, 0.30)");
    glow.addColorStop(0.55, "rgba(61, 123, 255, 0.10)");
    glow.addColorStop(1, "rgba(61, 123, 255, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, BADGE_WIDTH, BADGE_HEIGHT);

    const pinkGlow = ctx.createRadialGradient(60, 650, 20, 60, 650, 430);
    pinkGlow.addColorStop(0, "rgba(255, 79, 163, 0.13)");
    pinkGlow.addColorStop(1, "rgba(255, 79, 163, 0)");
    ctx.fillStyle = pinkGlow;
    ctx.fillRect(0, 0, BADGE_WIDTH, BADGE_HEIGHT);

    ctx.save();
    ctx.translate(980, 310);
    ctx.lineWidth = 2;
    for (const [size, alpha] of [[250, 0.12], [205, 0.16], [160, 0.22]]) {
      ctx.strokeStyle = `rgba(143, 179, 255, ${alpha})`;
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.866, size * 0.5);
      ctx.lineTo(-size * 0.866, size * 0.5);
      ctx.closePath();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRankMedallion(ctx, player) {
    const cx = 970;
    const cy = 300;
    const radius = 142;
    const rank = player.rank ? `#${player.rank}` : "—";

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = "#111726";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#3d7bff";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, radius - 12, 0, Math.PI * 2);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(143, 179, 255, 0.34)";
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx, cy - radius + 20);
    ctx.lineTo(cx + 13, cy - radius + 42);
    ctx.lineTo(cx - 13, cy - radius + 42);
    ctx.closePath();
    ctx.fillStyle = "#ff4fa3";
    ctx.fill();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#e7eaf2";
    ctx.font = badgeFont(rank.length > 4 ? 76 : 92, 800, "display");
    ctx.fillText(rank, cx, cy - 4);

    ctx.fillStyle = "#8fb3ff";
    ctx.font = badgeFont(17, 600, "mono");
    ctx.fillText("WHIMSY RANK", cx, cy + 78);
    ctx.restore();
  }

  function drawBadgeStat(ctx, x, y, value, label) {
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#e7eaf2";
    ctx.font = badgeFont(34, 700, "mono");
    ctx.fillText(value, x, y);
    ctx.fillStyle = "#8a94aa";
    ctx.font = badgeFont(14, 500, "mono");
    ctx.fillText(label, x, y + 24);
  }

  async function renderPlayerBadge(player) {
    if (document.fonts?.ready) await document.fonts.ready;
    const canvas = document.createElement("canvas");
    canvas.width = BADGE_WIDTH;
    canvas.height = BADGE_HEIGHT;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is not available");

    drawBadgeBackground(ctx);
    drawRankMedallion(ctx, player);

    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = "#8fb3ff";
    ctx.font = badgeFont(17, 600, "mono");
    ctx.fillText("THE UNOFFICIAL 3CB WHIMSY RANKING", 80, 82);

    const nameSize = fitFontSize(ctx, player.name, 700, 78, 40, 800, "display");
    ctx.fillStyle = "#e7eaf2";
    ctx.font = badgeFont(nameSize, 800, "display");
    ctx.fillText(player.name, 80, 185);

    const rankLabel = player.rank ? `#${player.rank} whimsy` : "Unranked";
    const groupLabel = player.group || player.tier || "—";
    ctx.fillStyle = "#8a94aa";
    ctx.font = badgeFont(19, 500, "mono");
    ctx.fillText(`${rankLabel} · ${groupLabel}`, 80, 228);

    ctx.fillStyle = "#e7eaf2";
    ctx.font = badgeFont(84, 800, "mono");
    ctx.fillText(formatNumber(player.score, 2), 80, 340);

    ctx.fillStyle = "#8fb3ff";
    ctx.font = badgeFont(15, 600, "mono");
    ctx.fillText("12-MONTH WHIMSY SCORE", 82, 372);

    drawBadgeStat(ctx, 80, 468, formatNumber(player.submissions), "SUBMISSIONS");
    drawBadgeStat(ctx, 260, 468, formatNumber(player.debuts), "NOVEL DECKS");
    drawBadgeStat(ctx, 440, 468, formatNumber(player.soloDebuts), "SOLO NOVEL");
    drawBadgeStat(ctx, 620, 468, formatNumber(player.careerScore, 2), "CAREER WHIMSY");

    const url = new URL(playerShareUrl(player.id));
    const displayUrl = `${url.host}${url.pathname}${url.search}`;
    ctx.fillStyle = "#8a94aa";
    ctx.font = badgeFont(15, 500, "mono");
    ctx.fillText(displayUrl, 80, 574);

    ctx.fillStyle = "#ff4fa3";
    ctx.fillRect(80, 596, 8, 8);
    ctx.fillStyle = "#8a94aa";
    ctx.font = badgeFont(13, 500, "mono");
    ctx.fillText("3CB / WHIMSY", 100, 605);
    if (state.meta?.lastMonth) {
      ctx.textAlign = "right";
      ctx.fillText(`DATA THROUGH ${formatMonth(state.meta.lastMonth).toUpperCase()}`, BADGE_WIDTH - 80, 605);
      ctx.textAlign = "left";
    }

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("Could not render badge");
    return blob;
  }

  function badgeFilename(player) {
    const slug = String(player.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "player";
    return `3cb-whimsy-${slug}-${player.id}.png`;
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function downloadPlayerBadge(player) {
    showToast("Preparing badge…");
    try {
      const blob = await renderPlayerBadge(player);
      downloadBlob(blob, badgeFilename(player));
      showToast("Badge downloaded");
    } catch (error) {
      console.error(error);
      showToast("Could not create badge");
    }
  }

  function renderDrawerHeader(player) {
    const rankLabel = player.rank ? `#${player.rank} whimsy` : "Unranked";
    $("#drawer-content").innerHTML = `
      <div class="drawer-header">
        <div class="drawer-rank">${escapeHTML(rankLabel)} · ${escapeHTML(player.tier)}</div>
        <h2 class="drawer-name" id="drawer-name">${escapeHTML(player.name)}</h2>
        <div class="drawer-sub">${escapeHTML(player.group)} · ${formatMonth(player.firstMonth)}–${formatMonth(player.lastMonth)}</div>
        <div class="drawer-actions">
          <button class="text-link drawer-share" type="button" data-copy-player-link>Copy player link</button>
          <button class="text-link drawer-share" type="button" data-download-badge title="Download a 1200×630 PNG for Discord">Download badge</button>
        </div>
      </div>
      <div class="drawer-body">
        <div class="drawer-stats">
          <div class="drawer-stat"><b>${formatNumber(player.score, 2)}</b><span>whimsy score</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.careerScore, 2)}</b><span>career whimsy</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.avgNovelty, 3)}</b><span>mean whimsy</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.missedMonths)}</b><span>missed months</span></div>
          <div class="drawer-stat"><b>${formatNumber(player.submissions)}</b><span>submissions</span></div>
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
    // Firefox Android can use the history entry title in its tab switcher;
    // passing "" there blanks the tab title. Keep the current page title.
    history.replaceState(null, document.title, url);
  }

  function playerShareUrl(playerId) {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("player", String(playerId));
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
      const viewDef = getTableDef();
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
      if (!(image instanceof HTMLImageElement)) return;
      const card = image.closest(".best-card, .showcase-card-item");
      if (!card) return;
      const fallback = document.createElement("span");
      fallback.className = card.classList.contains("showcase-card-item")
        ? "showcase-card-missing"
        : "best-card-missing";
      fallback.textContent = image.alt;
      image.replaceWith(fallback);
    }, true);

    $("#drawer-content").addEventListener("click", (event) => {
      if (!state.selectedPlayer) return;
      const copyTrigger = event.target.closest("[data-copy-player-link]");
      if (copyTrigger) {
        copyText(playerShareUrl(state.selectedPlayer.id), "Player link copied");
        return;
      }
      const badgeTrigger = event.target.closest("[data-download-badge]");
      if (badgeTrigger) {
        badgeTrigger.disabled = true;
        downloadPlayerBadge(state.selectedPlayer).finally(() => {
          badgeTrigger.disabled = false;
        });
      }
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
      tbody.innerHTML = '<tr><td class="table-loading" colspan="11">Could not load the ranking data. If you opened this file directly, serve it through a local web server or GitHub Pages.</td></tr>';
    }
    const count = $("#ranking-count");
    if (count) count.textContent = "Data unavailable.";
  }

  async function init() {
    bindEvents();
    setupReveal();
    try {
      const [players, meta, monthly, cardImages, showcase] = await Promise.all([
        fetchJSON("data/players.json"),
        fetchJSON("data/meta.json"),
        fetchJSON("data/monthly.json"),
        fetchJSON("data/card-images.json").catch(() => ({})),
        fetchJSON("data/showcase.json").catch(() => null),
      ]);
      state.players = players;
      state.meta = meta;
      state.cardImages = cardImages;
      state.showcase = showcase;
      state.months = monthly.map((row) => row.month).sort();
      state.maxima = {
        score: Math.max(1, ...players.map((player) => Number(player.score) || 0)),
        careerScore: Math.max(1, ...players.map((player) => Number(player.careerScore) || 0)),
      };
      renderShowcase();
      renderMostWhimsical();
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
