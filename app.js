(() => {
  let catalog = [];
  let searchSteps = [];
  let flowCache = new Map();
  let currentFlow = null;
  let spotlightIdx = 0;
  let activeColId = null;
  let visitedIds = new Set();
  let activeNodeId = null;
  let homeFilter = "all";
  let creatorFilter = "all";
  let sortMode = "default";
  let savedFlowIds = new Set();
  let showingSavedLibrary = false;

  // Crisp 100% default scale
  let cam = { x: 48, y: 36, scale: 1 };
  let isDragging = false;
  let dragStart = { x: 0, y: 0 };

  const COL_GAP = 370;
  const ROW_GAP = 205;
  const NODE_W = 300;
  const START_X = 48;
  const START_Y = 78;

  const STOP_WORDS = new Set([
    "a", "an", "the", "is", "are", "was", "were", "be", "to", "of", "in", "on",
    "at", "for", "with", "and", "or", "we", "you", "i", "should", "can", "do",
    "does", "how", "what", "why", "when", "where", "which", "about", "it", "my"
  ]);

  // DOM: Top Nav & Views
  const brandHomeBtn = document.getElementById("brandHomeBtn");
  const backHomeBtn = document.getElementById("backHomeBtn");
  const libraryTabs = document.getElementById("libraryTabs");
  const shareStepBtn = document.getElementById("shareStepBtn");
  const exportBtn = document.getElementById("exportBtn");

  const homeView = document.getElementById("homeView");
  const flowView = document.getElementById("flowView");

  // DOM: Home Page
  const homeSearchInput = document.getElementById("homeSearchInput");
  const clearSearchBtn = document.getElementById("clearSearchBtn");
  const resetSearchBtn = document.getElementById("resetSearchBtn");
  const searchResultsSection = document.getElementById("searchResultsSection");
  const searchResultsTitle = document.getElementById("searchResultsTitle");
  const stepAnswersBlock = document.getElementById("stepAnswersBlock");
  const stepResultsGrid = document.getElementById("stepResultsGrid");
  const flowMatchesBlock = document.getElementById("flowMatchesBlock");
  const flowResultsGrid = document.getElementById("flowResultsGrid");
  const noResultsBox = document.getElementById("noResultsBox");
  const catalogSection = document.getElementById("catalogSection");
  const homeFilterPills = document.getElementById("homeFilterPills");
  const creatorFilterSelect = document.getElementById("creatorFilterSelect");
  const sortSelect = document.getElementById("sortSelect");
  const catalogGrid = document.getElementById("catalogGrid");
  const catalogTitle = document.getElementById("catalogTitle");
  const exploreLibraryBtn = document.getElementById("exploreLibraryBtn");
  const savedLibraryBtn = document.getElementById("savedLibraryBtn");
  const savedLibraryCount = document.getElementById("savedLibraryCount");
  const libraryControls = document.getElementById("libraryControls");
  const saveFlowBtn = document.getElementById("saveFlowBtn");

  // DOM: Flowchart View
  const ribbonBadge = document.getElementById("ribbonBadge");
  const ribbonTitle = document.getElementById("ribbonTitle");
  const ribbonCreator = document.getElementById("ribbonCreator");
  const ribbonYtLink = document.getElementById("ribbonYtLink");
  const revealProgress = document.getElementById("revealProgress");
  const canvasViewport = document.getElementById("canvasViewport");
  const flowWorld = document.getElementById("flowWorld");
  const edgesSvg = document.getElementById("edgesSvg");
  const columnsLayer = document.getElementById("columnsLayer");
  const nodesLayer = document.getElementById("nodesLayer");
  const zoomVal = document.getElementById("zoomVal");

  // DOM: Spotlight Bar
  const spotPrevBtn = document.getElementById("spotPrevBtn");
  const spotNextBtn = document.getElementById("spotNextBtn");
  const spotStepLabel = document.getElementById("spotStepLabel");
  const spotNodeTitle = document.getElementById("spotNodeTitle");

  // DOM: Inspector
  const inspectorBackdrop = document.getElementById("inspectorBackdrop");
  const inspector = document.getElementById("inspector");
  const closeInspectorBtn = document.getElementById("closeInspectorBtn");
  const inspCategory = document.getElementById("inspCategory");
  const inspTime = document.getElementById("inspTime");
  const inspTitle = document.getElementById("inspTitle");
  const ytPlayer = document.getElementById("ytPlayer");
  const tabVideoBtn = document.getElementById("tabVideoBtn");
  const tabTranscriptBtn = document.getElementById("tabTranscriptBtn");
  const mediaStage = document.getElementById("mediaStage");
  const videoPane = document.getElementById("videoPane");
  const transcriptPane = document.getElementById("transcriptPane");
  const transcriptRange = document.getElementById("transcriptRange");
  const transcriptBadge = document.getElementById("transcriptBadge");
  const transcriptBody = document.getElementById("transcriptBody");
  const inspDiagramWrap = document.getElementById("inspDiagramWrap");
  const inspDiagramImg = document.getElementById("inspDiagramImg");
  const inspDiagramCaption = document.getElementById("inspDiagramCaption");
  const inspDetail = document.getElementById("inspDetail");
  const inspPoints = document.getElementById("inspPoints");
  const inspRefs = document.getElementById("inspRefs");
  const prevNodeBtn = document.getElementById("prevNodeBtn");
  const nextNodeBtn = document.getElementById("nextNodeBtn");
  const copyNodeNotionBtn = document.getElementById("copyNodeNotionBtn");

  // DOM: Export / Implement Modal
  const exportModalBackdrop = document.getElementById("exportModalBackdrop");
  const closeExportBtn = document.getElementById("closeExportBtn");
  const implementTitle = document.getElementById("implementTitle");
  const implementSub = document.getElementById("implementSub");
  const implementCrux = document.getElementById("implementCrux");
  const implProgressText = document.getElementById("implProgressText");
  const implBarFill = document.getElementById("implBarFill");
  const implTabChecklist = document.getElementById("implTabChecklist");
  const implTabNotes = document.getElementById("implTabNotes");
  const implTabMarkdown = document.getElementById("implTabMarkdown");
  const implChecklist = document.getElementById("implChecklist");
  const implFullNotes = document.getElementById("implFullNotes");
  const exportCode = document.getElementById("exportCode");
  const copyExportBtn = document.getElementById("copyExportBtn");
  const downloadExportBtn = document.getElementById("downloadExportBtn");
  const downloadCsvBtn = document.getElementById("downloadCsvBtn");
  const toast = document.getElementById("toast");

  // ==========================================================
  // 1. THEME SWITCHER (LIGHT / DARK / DULL VIEW)
  // ==========================================================
  const savedTheme = localStorage.getItem("flowmind_theme") || "light";
  setTheme(savedTheme);

  function setTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("flowmind_theme", theme);
    document.querySelectorAll(".theme-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.theme === theme);
    });
  }

  document.querySelectorAll(".theme-btn").forEach((btn) => {
    btn.addEventListener("click", () => setTheme(btn.dataset.theme));
  });

  // ==========================================================
  // 2. INITIALIZATION & VIEW SWITCHING (HOME <-> FLOWCHART)
  // ==========================================================
  function getUrlParams() {
    const params = new URLSearchParams(window.location.search);
    return {
      flowId: params.get("flow"),
      step: parseInt(params.get("step"), 10),
      open: params.get("open") === "1"
    };
  }

  function showHomeView(pushUrl = true) {
    closeInspector();
    currentFlow = null;
    homeView.classList.remove("hidden");
    flowView.classList.add("hidden");
    libraryTabs.classList.add("hidden");
    backHomeBtn.classList.add("hidden");
    shareStepBtn.classList.add("hidden");
    exportBtn.classList.add("hidden");

    if (pushUrl) {
      const url = new URL(window.location.href);
      url.searchParams.delete("flow");
      url.searchParams.delete("step");
      url.searchParams.delete("open");
      window.history.replaceState({}, "", url.pathname + url.search);
    }
    renderCatalogGrid();
  }

  function showFlowView() {
    homeView.classList.add("hidden");
    flowView.classList.remove("hidden");
    libraryTabs.classList.remove("hidden");
    backHomeBtn.classList.remove("hidden");
    shareStepBtn.classList.remove("hidden");
    exportBtn.classList.remove("hidden");
    exportBtn.textContent = currentFlow?.mode === "education" ? "📚 Study Notes & Checklist" : "🚀 Implement";
    updateSavedLibraryUI();
  }

  function loadSavedFlowIds() {
    try {
      const saved = JSON.parse(localStorage.getItem("diby_saved_flows") || "[]");
      if (!Array.isArray(saved)) throw new TypeError("Saved flow list must be an array.");
      return new Set(saved.filter((id) => typeof id === "string"));
    } catch (err) {
      console.error("Failed to load saved flowcharts.", err);
      showToast("Your saved library couldn't be loaded.");
      return new Set();
    }
  }

  function updateSavedLibraryUI() {
    const count = catalog.filter((item) => savedFlowIds.has(item.id)).length;
    savedLibraryCount.textContent = String(count);
    exploreLibraryBtn.classList.toggle("active", !showingSavedLibrary);
    exploreLibraryBtn.setAttribute("aria-pressed", String(!showingSavedLibrary));
    savedLibraryBtn.classList.toggle("active", showingSavedLibrary);
    savedLibraryBtn.setAttribute("aria-pressed", String(showingSavedLibrary));
    catalogTitle.textContent = showingSavedLibrary ? "Your Saved Library" : "Explore Knowledge Library";
    libraryControls.classList.toggle("hidden", showingSavedLibrary);

    const isSaved = currentFlow && savedFlowIds.has(currentFlow.id);
    saveFlowBtn.textContent = isSaved ? "✓ Saved" : "☆ Save";
    saveFlowBtn.setAttribute("aria-pressed", String(Boolean(isSaved)));
    document.querySelectorAll(".save-card-btn").forEach((button) => {
      const saved = savedFlowIds.has(button.dataset.flowId);
      button.textContent = saved ? "✓ Saved" : "☆ Save";
      button.setAttribute("aria-pressed", String(saved));
    });
  }

  function toggleSavedFlow(flowId) {
    const wasSaved = savedFlowIds.has(flowId);
    if (wasSaved) savedFlowIds.delete(flowId);
    else savedFlowIds.add(flowId);

    try {
      localStorage.setItem("diby_saved_flows", JSON.stringify([...savedFlowIds]));
    } catch (err) {
      if (wasSaved) savedFlowIds.add(flowId);
      else savedFlowIds.delete(flowId);
      console.error("Failed to update saved flowcharts.", err);
      showToast("Could not update your saved library.");
      updateSavedLibraryUI();
      return;
    }

    updateSavedLibraryUI();
    renderCatalogGrid();
    showToast(wasSaved ? "Removed from your saved library." : "Added to your saved library.");
  }

  function syncUrl() {
    if (!currentFlow) return;
    const url = new URL(window.location.href);
    url.searchParams.set("flow", currentFlow.id);
    url.searchParams.set("step", String(spotlightIdx + 1));
    url.searchParams.delete("open");
    window.history.replaceState({}, "", url.toString());
  }

  async function initApp() {
    try {
      const res = await fetch("content/search-index.json");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = await res.json();
      catalog = (payload.flows || []).filter((item) => item.is_published !== false);
      searchSteps = payload.steps || [];
      savedFlowIds = loadSavedFlowIds();
      updateSavedLibraryUI();

      const heroKicker = document.getElementById("heroKicker");
      if (heroKicker) {
        heroKicker.textContent = `Step-Wise Knowledge Flowcharts • ${catalog.length} Videos • ${searchSteps.length} Answers`;
      }

      const { flowId, step, open } = getUrlParams();
      if (flowId && catalog.some((c) => c.id === flowId)) {
        await loadFlow(flowId, Number.isFinite(step) && step >= 1 ? step - 1 : 0, open);
      } else {
        showHomeView(false);
      }
    } catch (err) {
      showToast("Failed to load DIBY knowledge index.");
      console.error(err);
    }
  }

  // ==========================================================
  // 3. HOME PAGE: ANSWER-FIRST SEARCH, FILTERS & LINKED FOOTER
  // ==========================================================
  function createCatalogCard(item) {
    const card = document.createElement("article");
    card.className = "catalog-card";
    card.innerHTML = `
      <div class="cat-card-top">
        <span class="cat-badge">${escapeHtml(item.badge)}</span>
        <span class="cat-duration">⏱ ${escapeHtml(item.duration)} • ${item.nodeCount || ""} Steps</span>
      </div>
      <h3>${escapeHtml(item.title)}</h3>
      <div class="cat-creator">${escapeHtml(item.creator)}</div>
      <div class="cat-card-foot">
        <span>${escapeHtml(item.topicGroup || "Knowledge Map")}</span>
        <button class="save-card-btn" data-flow-id="${escapeHtml(item.id)}" type="button" aria-pressed="${savedFlowIds.has(item.id)}">${savedFlowIds.has(item.id) ? "✓ Saved" : "☆ Save"}</button>
        <span>Open →</span>
      </div>
    `;
    card.querySelector(".save-card-btn").addEventListener("click", (event) => {
      event.stopPropagation();
      toggleSavedFlow(item.id);
    });
    card.addEventListener("click", () => loadFlow(item.id, 0, false));
    return card;
  }

  function parseDurationSec(dur) {
    const parts = String(dur || "0:00").split(":").map(Number);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return 0;
  }

  function renderCatalogGrid() {
    catalogGrid.innerHTML = "";
    let filtered = showingSavedLibrary
      ? catalog.filter((item) => savedFlowIds.has(item.id))
      : catalog.filter((item) => {
      const matchesTopic = homeFilter === "all" || item.topicGroup === homeFilter;
      if (!matchesTopic) return false;
      if (creatorFilter === "all") return true;
      const hay = `${item.creator} ${item.badge}`.toLowerCase();
      return hay.includes(creatorFilter.toLowerCase());
    });

    if (sortMode === "short") {
      filtered = [...filtered].sort((a, b) => parseDurationSec(a.duration) - parseDurationSec(b.duration));
    } else if (sortMode === "long") {
      filtered = [...filtered].sort((a, b) => parseDurationSec(b.duration) - parseDurationSec(a.duration));
    }

    if (filtered.length === 0) {
      catalogGrid.innerHTML = showingSavedLibrary
        ? `<div class="no-results">Your saved library is empty. Open a flowchart and select “Save” to add it here.</div>`
        : `<div class="no-results">No flowcharts match this topic + creator combination.</div>`;
      return;
    }
    filtered.forEach((item) => catalogGrid.appendChild(createCatalogCard(item)));
  }

  function stemWord(w) {
    if (w.length <= 4) return w;
    return w.replace(/(ations?|ators?|ating|ings?|ers?|ors?|ies|ied|ed|es|s)$/, "");
  }

  function tokenizeQuery(q) {
    return q
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
      .map(stemWord)
      .filter((w) => w.length >= 2);
  }

  function runSearch(rawQuery) {
    const q = rawQuery.trim();
    clearSearchBtn.classList.toggle("hidden", !q);

    if (!q) {
      searchResultsSection.classList.add("hidden");
      catalogSection.classList.remove("hidden");
      return;
    }

    searchResultsSection.classList.remove("hidden");
    catalogSection.classList.add("hidden");

    const tokens = tokenizeQuery(q);
    const effectiveTokens = tokens.length > 0 ? tokens : [q.toLowerCase()];

    // Score Direct Step Answers (reward distinct token coverage + long specific terms)
    const scoredSteps = searchSteps
      .map((s) => {
        const title = s.title.toLowerCase();
        const kw = (s.keywords || "").toLowerCase();
        const flow = (s.flowTitle || "").toLowerCase();
        const body = `${s.short} ${(s.keyPoints || []).join(" ")} ${s.creator}`.toLowerCase();
        let score = 0;
        let matched = 0;
        for (const tok of effectiveTokens) {
          let hit = false;
          const weight = tok.length >= 6 ? 2 : 1;
          if (title.includes(tok)) { score += 6 * weight; hit = true; }
          if (kw.includes(tok)) { score += 5 * weight; hit = true; }
          if (flow.includes(tok)) { score += 4 * weight; hit = true; }
          if (body.includes(tok)) { score += 3 * weight; hit = true; }
          if (hit) matched++;
        }
        if (matched > 0) score += matched * 6;
        return { stepItem: s, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    // Score Matching Video Flowcharts
    const scoredFlows = catalog
      .map((f) => {
        const hay = `${f.title} ${f.creator} ${f.badge} ${f.topicGroup} ${f.summary}`.toLowerCase();
        let score = 0;
        for (const tok of effectiveTokens) {
          if (f.title.toLowerCase().includes(tok)) score += 6;
          if (f.creator.toLowerCase().includes(tok) || f.badge.toLowerCase().includes(tok)) score += 5;
          if (hay.includes(tok)) score += 2;
        }
        return { flow: f, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score);

    searchResultsTitle.textContent = `Results for "${q}"`;

    // Render Step Answers
    stepResultsGrid.innerHTML = "";
    if (scoredSteps.length > 0) {
      stepAnswersBlock.classList.remove("hidden");
      scoredSteps.forEach(({ stepItem }) => {
        const card = document.createElement("article");
        card.className = "step-answer-card";
        card.innerHTML = `
          <div class="step-ans-meta">
            <span>${escapeHtml(stepItem.flowTitle)}</span>
            <span class="step-ans-time">Step ${stepItem.step} • ⏱ ${escapeHtml(stepItem.timestamp)}</span>
          </div>
          <h4>${escapeHtml(stepItem.title)}</h4>
          <p>${escapeHtml(stepItem.short)}</p>
          <span class="step-ans-cta">Jump to Exact Answer &amp; Video →</span>
        `;
        card.addEventListener("click", () => loadFlow(stepItem.flowId, stepItem.step - 1, true));
        stepResultsGrid.appendChild(card);
      });
    } else {
      stepAnswersBlock.classList.add("hidden");
    }

    // Render Matching Videos
    flowResultsGrid.innerHTML = "";
    if (scoredFlows.length > 0) {
      flowMatchesBlock.classList.remove("hidden");
      scoredFlows.forEach(({ flow }) => flowResultsGrid.appendChild(createCatalogCard(flow)));
    } else {
      flowMatchesBlock.classList.add("hidden");
    }

    noResultsBox.classList.toggle("hidden", scoredSteps.length > 0 || scoredFlows.length > 0);
  }

  homeSearchInput.addEventListener("input", (e) => runSearch(e.target.value));

  function clearSearch() {
    homeSearchInput.value = "";
    runSearch("");
  }
  clearSearchBtn.addEventListener("click", clearSearch);
  resetSearchBtn.addEventListener("click", clearSearch);

  document.querySelectorAll(".q-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      homeSearchInput.value = chip.dataset.query;
      runSearch(chip.dataset.query);
    });
  });

  homeFilterPills.addEventListener("click", (e) => {
    const pill = e.target.closest(".f-pill");
    if (!pill) return;
    homeFilterPills.querySelectorAll(".f-pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    homeFilter = pill.dataset.filter;
    renderCatalogGrid();
  });

  creatorFilterSelect.addEventListener("change", (e) => {
    creatorFilter = e.target.value;
    renderCatalogGrid();
  });

  sortSelect.addEventListener("change", (e) => {
    sortMode = e.target.value;
    renderCatalogGrid();
  });

  exploreLibraryBtn.addEventListener("click", () => {
    showingSavedLibrary = false;
    updateSavedLibraryUI();
    renderCatalogGrid();
  });

  savedLibraryBtn.addEventListener("click", () => {
    showingSavedLibrary = true;
    updateSavedLibraryUI();
    renderCatalogGrid();
  });

  saveFlowBtn.addEventListener("click", () => {
    if (currentFlow) toggleSavedFlow(currentFlow.id);
  });

  document.getElementById("dibyFooter").addEventListener("click", (e) => {
    const link = e.target.closest("a[data-search]");
    if (!link) return;
    e.preventDefault();
    homeSearchInput.value = link.dataset.search;
    runSearch(link.dataset.search);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  brandHomeBtn.addEventListener("click", () => showHomeView(true));
  brandHomeBtn.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") showHomeView(true);
  });
  backHomeBtn.addEventListener("click", () => showHomeView(true));

  // ==========================================================
  // 4. FLOWCHART VIEW, SPOTLIGHT & COLUMN HIGHLIGHTING
  // ==========================================================
  async function loadFlow(flowId, initialStepIdx = 0, autoOpenInspector = false) {
    const entry = catalog.find((c) => c.id === flowId) || catalog[0];
    if (!entry) return;

    if (!flowCache.has(entry.id)) {
      const res = await fetch(entry.file);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      flowCache.set(entry.id, data);
    }

    currentFlow = flowCache.get(entry.id);
    spotlightIdx = Math.min(Math.max(0, initialStepIdx), currentFlow.nodes.length - 1);
    activeColId = null;
    visitedIds = new Set(currentFlow.nodes.slice(0, spotlightIdx + 1).map((n) => n.id));

    showFlowView();
    renderLibraryTabs();
    renderFlowchart();
    syncUrl();
    focusNode(currentFlow.nodes[spotlightIdx].id);

    if (autoOpenInspector) {
      openInspector(currentFlow.nodes[spotlightIdx].id);
    }
  }

  function renderLibraryTabs() {
    libraryTabs.innerHTML = "";
    catalog.forEach((item) => {
      const btn = document.createElement("button");
      btn.className = `lib-tab ${currentFlow && item.id === currentFlow.id ? "active" : ""}`;
      btn.textContent = item.title.split("—")[0].trim();
      btn.addEventListener("click", () => {
        closeInspector();
        loadFlow(item.id, 0, false);
      });
      libraryTabs.appendChild(btn);
    });
  }

  function getNodePos(node) {
    return {
      x: START_X + node.col * COL_GAP,
      y: START_Y + node.row * ROW_GAP
    };
  }

  function updateSpotlightUI() {
    const total = currentFlow.nodes.length;
    const spotNode = currentFlow.nodes[spotlightIdx];
    revealProgress.textContent = `Step ${spotlightIdx + 1} / ${total}`;
    spotStepLabel.textContent = `Step ${spotlightIdx + 1} of ${total} • ⏱ ${spotNode.timestamp}`;
    spotNodeTitle.textContent = spotNode.title;
    spotPrevBtn.disabled = spotlightIdx <= 0;
    spotNextBtn.disabled = spotlightIdx >= total - 1;
  }

  function goToSpotlight(index, openPanel = false) {
    if (!currentFlow || index < 0 || index >= currentFlow.nodes.length) return;
    activeColId = null;
    spotlightIdx = index;
    const node = currentFlow.nodes[spotlightIdx];
    visitedIds.add(node.id);
    syncUrl();
    renderFlowchart();
    focusNode(node.id);
    if (openPanel || activeNodeId) {
      openInspector(node.id);
    }
  }

  function focusColumn(colId) {
    if (!currentFlow) return;
    const vw = canvasViewport.clientWidth;
    const colX = START_X + colId * COL_GAP;
    cam.scale = 1;
    cam.x = Math.min(48, vw * 0.5 - (colX + NODE_W / 2));
    cam.y = 24;
    applyCamera(true);
  }

  function renderFlowchart() {
    if (!currentFlow) return;

    ribbonBadge.textContent = currentFlow.badge;
    ribbonTitle.textContent = currentFlow.title;
    ribbonCreator.textContent = `${currentFlow.creator} • ${currentFlow.duration}`;
    ribbonYtLink.href = currentFlow.youtubeUrl;

    updateSpotlightUI();

    const spotNode = currentFlow.nodes[spotlightIdx];
    const colActiveNodeIds = new Set(
      activeColId !== null
        ? currentFlow.nodes.filter((n) => n.col === activeColId).map((n) => n.id)
        : []
    );

    columnsLayer.innerHTML = "";
    nodesLayer.innerHTML = "";
    edgesSvg.innerHTML = "";

    currentFlow.columns.forEach((col) => {
      const h = document.createElement("button");
      h.type = "button";
      h.className = `col-header ${activeColId === col.id ? "is-active" : ""}`;
      h.style.left = `${START_X + col.id * COL_GAP}px`;
      h.textContent = col.label;
      h.title = "Click to highlight all steps in this section";
      h.addEventListener("click", (e) => {
        e.stopPropagation();
        activeColId = activeColId === col.id ? null : col.id;
        renderFlowchart();
        if (activeColId !== null) focusColumn(col.id);
      });
      columnsLayer.appendChild(h);
    });

    const nodeEls = {};
    currentFlow.nodes.forEach((node, idx) => {
      const pos = getNodePos(node);
      const isColMode = activeColId !== null;
      const isHighlighted = isColMode ? colActiveNodeIds.has(node.id) : idx === spotlightIdx;
      const isVisited = !isColMode && visitedIds.has(node.id);

      const el = document.createElement("article");
      el.className = `flow-node ${isHighlighted ? "is-spotlight" : isVisited ? "is-visited" : "is-dimmed"}`;
      el.dataset.nodeId = node.id;
      el.style.left = `${pos.x}px`;
      el.style.top = `${pos.y}px`;
      el.style.setProperty("--node-color", node.color);

      const statusLabel = isColMode
        ? isHighlighted
          ? "● In Section"
          : "Other Section"
        : isHighlighted
        ? "● Active Step"
        : isVisited
        ? "✓ Visited"
        : "Upcoming";

      el.innerHTML = `
        <div class="node-top">
          <span class="node-cat">${escapeHtml(node.category)}</span>
          <span class="node-time">⏱ ${escapeHtml(node.timestamp)}</span>
        </div>
        <h3>${escapeHtml(node.title)}</h3>
        <p>${escapeHtml(node.short)}</p>
        <div class="node-foot">
          <span class="node-inspect-link">${statusLabel}</span>
          <span class="node-inspect-link">Watch &amp; Refs (${node.references.length}) →</span>
        </div>
      `;

      el.addEventListener("click", (e) => {
        e.stopPropagation();
        activeColId = null;
        spotlightIdx = idx;
        visitedIds.add(node.id);
        syncUrl();
        openInspector(node.id);
      });

      nodesLayer.appendChild(el);
      nodeEls[node.id] = { node, el, pos };
    });

    requestAnimationFrame(() => {
      if (!currentFlow) return;
      currentFlow.edges.forEach(([fromId, toId]) => {
        const from = nodeEls[fromId];
        const to = nodeEls[toId];
        if (!from || !to) return;

        const fromH = from.el.offsetHeight || 165;
        const toH = to.el.offsetHeight || 165;

        const x1 = from.pos.x + NODE_W;
        const y1 = from.pos.y + fromH / 2;
        const x2 = to.pos.x;
        const y2 = to.pos.y + toH / 2;
        const cx = (x1 + x2) / 2;

        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`);
        const isEdgeActive =
          activeColId !== null
            ? colActiveNodeIds.has(fromId) || colActiveNodeIds.has(toId)
            : fromId === spotNode.id || toId === spotNode.id;
        path.setAttribute("class", `edge-line ${isEdgeActive ? "is-active" : ""}`);
        edgesSvg.appendChild(path);
      });
    });
  }

  spotPrevBtn.addEventListener("click", () => goToSpotlight(spotlightIdx - 1));
  spotNextBtn.addEventListener("click", () => goToSpotlight(spotlightIdx + 1));

  shareStepBtn.addEventListener("click", () => {
    syncUrl();
    copyText(window.location.href, `Copied link to Step ${spotlightIdx + 1}!`);
  });

  document.addEventListener("keydown", (e) => {
    if (!currentFlow) return;
    if (!exportModalBackdrop.classList.contains("hidden")) {
      if (e.key === "Escape") exportModalBackdrop.classList.add("hidden");
      return;
    }
    if (e.key === "ArrowRight") goToSpotlight(spotlightIdx + 1);
    else if (e.key === "ArrowLeft") goToSpotlight(spotlightIdx - 1);
    else if (e.key === "Escape") closeInspector();
  });

  // ==========================================================
  // 5. PAN, ZOOM & CAMERA
  // ==========================================================
  function applyCamera(smooth = false) {
    flowWorld.style.transition = smooth ? "transform 0.38s cubic-bezier(0.22, 1, 0.36, 1)" : "none";
    flowWorld.style.transform = `translate(${Math.round(cam.x)}px, ${Math.round(cam.y)}px) scale(${cam.scale})`;
    zoomVal.textContent = `${Math.round(cam.scale * 100)}%`;
  }

  function fitToScreen() {
    if (!currentFlow) return;
    const vw = canvasViewport.clientWidth;
    const vh = canvasViewport.clientHeight;
    const totalCols = currentFlow.columns.length;
    const maxRow = Math.max(...currentFlow.nodes.map((n) => n.row));
    const worldW = START_X * 2 + (totalCols - 1) * COL_GAP + NODE_W;
    const worldH = START_Y + (maxRow + 1) * ROW_GAP + 40;

    const scale = Math.min(1, Math.max(0.5, Math.min((vw - 40) / worldW, (vh - 80) / worldH)));
    cam.scale = Math.round(scale * 20) / 20;
    cam.x = Math.max(20, (vw - worldW * cam.scale) / 2);
    cam.y = Math.max(16, (vh - worldH * cam.scale) / 2);
    applyCamera(true);
  }

  function focusNode(nodeId) {
    if (!currentFlow) return;
    const node = currentFlow.nodes.find((n) => n.id === nodeId);
    if (!node) return;
    const pos = getNodePos(node);
    const vw = canvasViewport.clientWidth;
    const vh = canvasViewport.clientHeight;
    cam.scale = 1;
    const idealX = vw < 520 ? (vw - NODE_W) / 2 - pos.x : vw * 0.36 - (pos.x + NODE_W / 2);
    cam.x = Math.min(24, idealX);
    const targetY = vh * 0.32 - (pos.y + 80);
    cam.y = node.row === 0 ? 24 : Math.min(24, targetY);
    applyCamera(true);
  }

  canvasViewport.addEventListener("mousedown", (e) => {
    if (e.target.closest(".flow-node") || e.target.closest(".col-header")) return;
    isDragging = true;
    dragStart = { x: e.clientX - cam.x, y: e.clientY - cam.y };
  });

  window.addEventListener("mousemove", (e) => {
    if (!isDragging) return;
    cam.x = e.clientX - dragStart.x;
    cam.y = e.clientY - dragStart.y;
    applyCamera(false);
  });

  window.addEventListener("mouseup", () => {
    isDragging = false;
  });

  canvasViewport.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 1.08 : 0.92;
      const nextScale = Math.min(1.4, Math.max(0.5, cam.scale * delta));
      const rect = canvasViewport.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      cam.x = mx - ((mx - cam.x) / cam.scale) * nextScale;
      cam.y = my - ((my - cam.y) / cam.scale) * nextScale;
      cam.scale = nextScale;
      applyCamera(false);
    },
    { passive: false }
  );

  document.getElementById("zoomInBtn").addEventListener("click", () => {
    cam.scale = Math.min(1.4, +(cam.scale + 0.1).toFixed(2));
    applyCamera(true);
  });
  document.getElementById("zoomOutBtn").addEventListener("click", () => {
    cam.scale = Math.max(0.5, +(cam.scale - 0.1).toFixed(2));
    applyCamera(true);
  });
  document.getElementById("zoomFitBtn").addEventListener("click", fitToScreen);

  // ==========================================================
  // 6. INSPECTOR, VIDEO/TRANSCRIPT & REFERENCES
  // ==========================================================
  function setMediaTab(mode) {
    const isVideo = mode === "video";
    tabVideoBtn.classList.toggle("active", isVideo);
    tabTranscriptBtn.classList.toggle("active", !isVideo);
    videoPane.classList.toggle("hidden", !isVideo);
    transcriptPane.classList.toggle("hidden", isVideo);
  }

  tabVideoBtn.addEventListener("click", () => setMediaTab("video"));
  tabTranscriptBtn.addEventListener("click", () => setMediaTab("transcript"));

  let touchStartX = 0;
  mediaStage.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });
  mediaStage.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].screenX - touchStartX;
    if (dx < -45) setMediaTab("transcript");
    else if (dx > 45) setMediaTab("video");
  }, { passive: true });

  function renderStudyNotesHtml(notes, isEdu = true) {
    if (!Array.isArray(notes) || notes.length === 0) return "";
    const tipLabel = isEdu ? "🎯 Exam Tip:" : "💡 Key Insight:";
    return notes
      .map(
        (sec) => {
          const tipText = sec.keyInsight || sec.examTip;
          return `
        <div class="study-note-card">
          <div class="study-note-head">${escapeHtml(sec.heading)}</div>
          <ul class="study-note-bullets">
            ${(sec.bullets || []).map((b) => `<li>${escapeHtml(b)}</li>`).join("")}
          </ul>
          ${tipText ? `<div class="study-exam-tip"><strong>${tipLabel}</strong> ${escapeHtml(tipText)}</div>` : ""}
        </div>
      `;
        }
      )
      .join("");
  }

  function renderTranscript(rawText, studyNotes = null, node = null, isEdu = true) {
    if (Array.isArray(studyNotes) && studyNotes.length > 0) {
      const notesHtml = renderStudyNotesHtml(studyNotes, isEdu);
      const rawSection = rawText
        ? `
          <button class="study-raw-toggle" id="toggleRawTranscriptBtn" type="button">View Raw Transcript ▾</button>
          <div class="study-raw-box hidden" id="rawTranscriptBox"></div>
        `
        : "";
      transcriptBody.innerHTML = `<div class="study-notes-wrap">${notesHtml}${rawSection}</div>`;
      if (rawText) {
        const rawBox = document.getElementById("rawTranscriptBox");
        const toggleBtn = document.getElementById("toggleRawTranscriptBtn");
        rawBox.innerHTML = `<p class="transcript-para">${escapeHtml(rawText.slice(0, 3500))}${rawText.length > 3500 ? "…" : ""}</p>`;
        toggleBtn.addEventListener("click", () => {
          const hidden = rawBox.classList.toggle("hidden");
          toggleBtn.textContent = hidden ? "View Raw Transcript ▾" : "Hide Raw Transcript ▴";
        });
      }
      return;
    }

    if (!rawText) {
      transcriptBody.innerHTML = `<p class="transcript-para">Transcript segment not yet attached for this node.</p>`;
      return;
    }

    const cleaned = rawText
      .replace(/>>\s*/g, "")
      .replace(/\b(uh|um)\b,?\s*/gi, "")
      .replace(/\s{2,}/g, " ");

    let paras = cleaned
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (paras.length === 1 && paras[0].length > 260) {
      const sentences = paras[0].match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [paras[0]];
      if (sentences.length > 2) {
        paras = [];
        for (let i = 0; i < sentences.length; i += 2) {
          paras.push(sentences.slice(i, i + 2).join(" ").trim());
        }
      } else {
        const words = paras[0].split(/\s+/);
        paras = [];
        for (let i = 0; i < words.length; i += 45) {
          paras.push(words.slice(i, i + 45).join(" "));
        }
      }
    }

    // Group paragraphs into scannable reading cards (2 paragraphs per card)
    const cards = [];
    for (let i = 0; i < paras.length; i += 2) {
      cards.push(paras.slice(i, i + 2));
    }

    const formatPara = (p, isLead) => {
      const html = escapeHtml(p).replace(
        /^([A-Z][a-zA-Z.\s]{1,18}):\s/,
        '<span class="speaker-tag">$1</span>'
      );
      return `<p class="transcript-para ${isLead ? "is-lead" : ""}">${html}</p>`;
    };

    const renderCard = (group, idx) => {
      const body = group.map((p, pIdx) => formatPara(p, idx === 0 && pIdx === 0)).join("");
      const tipHtml = idx === 0 && node?.short
        ? `<div class="study-exam-tip"><strong>💡 Key Insight:</strong> ${escapeHtml(node.short)}</div>`
        : "";
      return `
        <div class="study-note-card">
          ${body}
          ${tipHtml}
        </div>
      `;
    };

    const visibleCards = cards.slice(0, 2).map((g, i) => renderCard(g, i)).join("");
    const extraCards = cards.slice(2);
    const extraHtml = extraCards.length > 0
      ? `
        <button class="study-raw-toggle" id="toggleMoreReadBtn" type="button">Read Full Segment (${extraCards.length} more ${extraCards.length === 1 ? "part" : "parts"}) ▾</button>
        <div class="study-notes-wrap hidden" id="moreReadBox">
          ${extraCards.map((g, i) => renderCard(g, i + 2)).join("")}
        </div>
      `
      : "";

    transcriptBody.innerHTML = `<div class="study-notes-wrap">${visibleCards}${extraHtml}</div>`;

    if (extraCards.length > 0) {
      const moreBtn = document.getElementById("toggleMoreReadBtn");
      const moreBox = document.getElementById("moreReadBox");
      moreBtn.addEventListener("click", () => {
        const hidden = moreBox.classList.toggle("hidden");
        moreBtn.textContent = hidden
          ? `Read Full Segment (${extraCards.length} more ${extraCards.length === 1 ? "part" : "parts"}) ▾`
          : "Collapse Full Segment ▴";
      });
    }
  }

  function openInspector(nodeId) {
    if (!currentFlow) return;
    activeNodeId = nodeId;
    const nodeIdx = currentFlow.nodes.findIndex((n) => n.id === nodeId);
    const node = currentFlow.nodes[nodeIdx];
    if (!node) return;
    const nextNode = currentFlow.nodes[nodeIdx + 1];

    inspCategory.textContent = node.category;
    inspTime.textContent = `⏱ ${node.timestamp}`;
    inspTitle.textContent = node.title;
    inspDetail.textContent = node.detail;

    const isEdu = currentFlow.mode === "education" || (Array.isArray(node.studyNotes) && node.studyNotes.length > 0);
    tabTranscriptBtn.textContent = isEdu ? "📝 Study Notes" : "📖 Read";
    if (transcriptBadge) {
      transcriptBadge.textContent = isEdu
        ? "Structured Study Notes"
        : (Array.isArray(node.studyNotes) && node.studyNotes.length > 0 ? "Structured Notes" : "Edited Transcript");
    }

    transcriptRange.textContent = nextNode
      ? `Segment: ${node.timestamp} – ${nextNode.timestamp}`
      : `Segment: ${node.timestamp} – End`;
    renderTranscript(node.transcript, node.studyNotes, node, currentFlow.mode === "education");

    if (node.diagram && node.diagram.src) {
      inspDiagramImg.src = node.diagram.src;
      inspDiagramImg.alt = node.diagram.caption || node.title;
      inspDiagramCaption.textContent = node.diagram.caption || "";
      inspDiagramWrap.classList.remove("hidden");
    } else {
      inspDiagramImg.src = "";
      inspDiagramWrap.classList.add("hidden");
    }

    inspPoints.innerHTML = node.keyPoints
      .map((pt) => `<li><span>${escapeHtml(pt)}</span></li>`)
      .join("");

    inspRefs.innerHTML = node.references
      .map(
        (r) => `
        <a class="ref-card" href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">
          <span>${escapeHtml(r.title)} ↗</span>
          <span class="ref-type">${escapeHtml(r.type)}</span>
        </a>
      `
      )
      .join("");

    const embedUrl = `https://www.youtube.com/embed/${currentFlow.youtubeId}?start=${node.startSec}&rel=0`;
    if (ytPlayer.dataset.currentUrl !== embedUrl) {
      ytPlayer.src = embedUrl;
      ytPlayer.dataset.currentUrl = embedUrl;
    }

    prevNodeBtn.disabled = nodeIdx <= 0;
    nextNodeBtn.disabled = nodeIdx >= currentFlow.nodes.length - 1;

    inspectorBackdrop.classList.remove("hidden");
    inspector.classList.remove("hidden");
    renderFlowchart();
    focusNode(nodeId);
  }

  function closeInspector() {
    inspectorBackdrop.classList.add("hidden");
    inspector.classList.add("hidden");
    activeNodeId = null;
    ytPlayer.src = "";
    ytPlayer.dataset.currentUrl = "";
    if (currentFlow) renderFlowchart();
  }

  closeInspectorBtn.addEventListener("click", closeInspector);
  inspectorBackdrop.addEventListener("click", closeInspector);

  prevNodeBtn.addEventListener("click", () => goToSpotlight(spotlightIdx - 1, true));
  nextNodeBtn.addEventListener("click", () => goToSpotlight(spotlightIdx + 1, true));

  // ==========================================================
  // 7. IMPLEMENT ACTION PLAYBOOK, NOTION & CSV EXPORT
  // ==========================================================
  const IMPL_STORAGE_KEY = "diby_implemented_items_v1";
  let implementedMap = loadImplemented();

  function loadImplemented() {
    try {
      return JSON.parse(localStorage.getItem(IMPL_STORAGE_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function saveImplemented() {
    localStorage.setItem(IMPL_STORAGE_KEY, JSON.stringify(implementedMap));
  }

  function itemKey(flowId, nodeId, ptIdx) {
    return `${flowId}::${nodeId}::${ptIdx}`;
  }

  function setImplTab(mode) {
    implTabChecklist.classList.toggle("active", mode === "checklist");
    implTabNotes?.classList.toggle("active", mode === "notes");
    implTabMarkdown.classList.toggle("active", mode === "markdown");
    implChecklist.classList.toggle("hidden", mode !== "checklist");
    implFullNotes?.classList.toggle("hidden", mode !== "notes");
    exportCode.classList.toggle("hidden", mode !== "markdown");
  }

  implTabChecklist.addEventListener("click", () => setImplTab("checklist"));
  implTabNotes?.addEventListener("click", () => setImplTab("notes"));
  implTabMarkdown.addEventListener("click", () => {
    exportCode.textContent = generateFullMarkdown();
    setImplTab("markdown");
  });

  function renderImplementModal() {
    if (!currentFlow) return;
    const isEdu = currentFlow.mode === "education";
    implementTitle.textContent = isEdu
      ? `📚 Study Notes & Checklist: ${currentFlow.title}`
      : `🚀 Implement: ${currentFlow.title}`;
    if (implementSub) {
      implementSub.textContent = isEdu
        ? "Complete timestamped lecture notes + revision checklist — check off topics or export to Notion & Markdown."
        : "Turn this video into concrete action—check off steps, review full notes, or export directly to Notion.";
    }
    implTabChecklist.textContent = isEdu ? "✅ Revision Checklist" : "✅ Action Checklist";
    if (implTabNotes) {
      implTabNotes.textContent = isEdu ? "📚 Full Study Notes" : "📚 Full Notes";
      implTabNotes.classList.remove("hidden");
    }
    implementCrux.textContent = currentFlow.summary;

    let total = 0;
    let done = 0;
    implChecklist.innerHTML = "";
    if (implFullNotes) implFullNotes.innerHTML = "";

    currentFlow.nodes.forEach((node, nIdx) => {
      if (implFullNotes) {
        const ch = document.createElement("section");
        ch.className = "impl-note-chapter";
        const diagramHtml = node.diagram?.src
          ? `<figure class="study-diagram-card"><img src="${escapeHtml(node.diagram.src)}" alt="${escapeHtml(node.diagram.caption || node.title)}" loading="lazy" /><figcaption>${escapeHtml(node.diagram.caption || "")}</figcaption></figure>`
          : "";
        const notesBodyHtml = Array.isArray(node.studyNotes) && node.studyNotes.length > 0
          ? renderStudyNotesHtml(node.studyNotes, isEdu)
          : (node.keyPoints && node.keyPoints.length > 0
              ? `<div class="study-note-card"><div class="study-note-head">Key Takeaways</div><ul class="study-note-bullets">${node.keyPoints.map((pt) => `<li>${escapeHtml(pt)}</li>`).join("")}</ul>${node.short ? `<div class="study-exam-tip"><strong>💡 Key Insight:</strong> ${escapeHtml(node.short)}</div>` : ""}</div>`
              : "");
        ch.innerHTML = `
          <div class="impl-note-chapter-head">
            <h4>${nIdx + 1}. ${escapeHtml(node.title)}</h4>
            <span class="impl-step-time">⏱ ${escapeHtml(node.timestamp)}</span>
          </div>
          <p class="insp-detail" style="margin:0;">${escapeHtml(node.detail)}</p>
          ${diagramHtml}
          <div class="study-notes-wrap">${notesBodyHtml}</div>
        `;
        implFullNotes.appendChild(ch);
      }
      const points = node.keyPoints || [];
      if (points.length === 0) return;

      const group = document.createElement("div");
      group.className = "impl-step-group";
      group.innerHTML = `
        <div class="impl-step-head">
          <span>${nIdx + 1}. ${escapeHtml(node.title)}</span>
          <span class="impl-step-time">⏱ ${escapeHtml(node.timestamp)}</span>
        </div>
      `;

      points.forEach((pt, ptIdx) => {
        total++;
        const k = itemKey(currentFlow.id, node.id, ptIdx);
        const checked = Boolean(implementedMap[k]);
        if (checked) done++;

        const label = document.createElement("label");
        label.className = `impl-item ${checked ? "is-done" : ""}`;
        label.innerHTML = `<input type="checkbox" ${checked ? "checked" : ""} /><span>${escapeHtml(pt)}</span>`;
        const cb = label.querySelector("input");
        cb.addEventListener("change", () => {
          if (cb.checked) implementedMap[k] = true;
          else delete implementedMap[k];
          saveImplemented();
          renderImplementModal();
        });
        group.appendChild(label);
      });

      implChecklist.appendChild(group);
    });

    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    implProgressText.textContent = isEdu ? `${done} / ${total} Revised` : `${done} / ${total} Implemented`;
    implBarFill.style.width = `${pct}%`;
    exportCode.textContent = generateFullMarkdown();
  }

  function formatNodeMd(node) {
    const notesMd = Array.isArray(node.studyNotes) && node.studyNotes.length > 0
      ? [
          `**Structured Study Notes:**`,
          ...node.studyNotes.flatMap((sec) => [
            `#### ${sec.heading}`,
            ...(sec.bullets || []).map((b) => `- ${b}`),
            ...(sec.examTip ? [`> 🎯 **Exam Tip:** ${sec.examTip}`] : []),
            ``
          ])
        ]
      : [];

    return [
      `### ${node.title} (\`⏱ ${node.timestamp}\`)`,
      `- **Stage:** ${node.category}`,
      `- **Summary:** ${node.short}`,
      ``,
      node.detail,
      ``,
      ...notesMd,
      `**${currentFlow?.mode === "education" ? "Revision Checklist" : "Action Checklist"}:**`,
      ...(node.keyPoints || []).map((p, idx) => {
        const checked = currentFlow && implementedMap[itemKey(currentFlow.id, node.id, idx)];
        return `- [${checked ? "x" : " "}] ${p}`;
      }),
      ``,
      `**References:**`,
      ...(node.references || []).map((r) => `- [${r.title}](${r.url}) (${r.type})`),
      ``
    ].join("\n");
  }

  function generateFullMarkdown() {
    if (!currentFlow) return "";
    return [
      `# 🚀 ${currentFlow.title}`,
      `> **Creator:** ${currentFlow.creator} | **Video:** ${currentFlow.youtubeUrl}`,
      ``,
      `> 💡 **Core Crux:** ${currentFlow.summary}`,
      ``,
      `---`,
      ``,
      ...currentFlow.nodes.map(formatNodeMd)
    ].join("\n");
  }

  function generateNotionCsv() {
    if (!currentFlow) return "";
    const esc = (v) => `"${String(v || "").replace(/"/g, '""')}"`;
    const rows = [["Step", "Section", "Timestamp", "Action Item", "Status", "Video Link"].map(esc).join(",")];
    currentFlow.nodes.forEach((node, nIdx) => {
      (node.keyPoints || []).forEach((pt, ptIdx) => {
        const checked = Boolean(implementedMap[itemKey(currentFlow.id, node.id, ptIdx)]);
        rows.push(
          [
            `Step ${nIdx + 1}: ${node.title}`,
            node.category,
            node.timestamp,
            pt,
            checked ? "Done" : "To Do",
            `${currentFlow.youtubeUrl}`
          ]
            .map(esc)
            .join(",")
        );
      });
    });
    return rows.join("\n");
  }

  copyNodeNotionBtn.addEventListener("click", () => {
    const node = currentFlow?.nodes.find((n) => n.id === activeNodeId);
    if (node) copyText(formatNodeMd(node), "Copied node for Notion!");
  });

  exportBtn.addEventListener("click", () => {
    setImplTab("checklist");
    renderImplementModal();
    exportModalBackdrop.classList.remove("hidden");
  });

  closeExportBtn.addEventListener("click", () => exportModalBackdrop.classList.add("hidden"));
  exportModalBackdrop.addEventListener("click", (e) => {
    if (e.target === exportModalBackdrop) exportModalBackdrop.classList.add("hidden");
  });

  copyExportBtn.addEventListener("click", () => {
    copyText(generateFullMarkdown(), "Copied Action Playbook for Notion!");
  });

  downloadExportBtn.addEventListener("click", () => {
    if (!currentFlow) return;
    const blob = new Blob([generateFullMarkdown()], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${currentFlow.id}-action-playbook.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${currentFlow.id}-action-playbook.md`);
  });

  downloadCsvBtn.addEventListener("click", () => {
    if (!currentFlow) return;
    const blob = new Blob([generateNotionCsv()], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${currentFlow.id}-notion-actions.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(`Downloaded ${currentFlow.id}-notion-actions.csv`);
  });

  function copyText(text, msg) {
    navigator.clipboard.writeText(text).then(
      () => showToast(msg),
      () => showToast("Copy failed — use Download .md")
    );
  }

  let toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add("hidden"), 2300);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Optional: paste your Google Form / Tally URL here to forward user video requests
  const REQUEST_FORM_URL = "";
  const requestModalBackdrop = document.getElementById("requestModalBackdrop");
  const closeRequestBtn = document.getElementById("closeRequestBtn");
  const requestForm = document.getElementById("requestForm");
  const reqUrlInput = document.getElementById("reqUrlInput");
  const reqNoteInput = document.getElementById("reqNoteInput");
  const footerRequestLink = document.getElementById("footerRequestLink");
  const emptyRequestBtn = document.getElementById("emptyRequestBtn");

  function openRequestModal(e) {
    if (e) e.preventDefault();
    if (REQUEST_FORM_URL) {
      window.open(REQUEST_FORM_URL, "_blank", "noopener,noreferrer");
      return;
    }
    requestModalBackdrop.classList.remove("hidden");
  }

  footerRequestLink?.addEventListener("click", openRequestModal);
  emptyRequestBtn?.addEventListener("click", openRequestModal);
  closeRequestBtn?.addEventListener("click", () => requestModalBackdrop.classList.add("hidden"));
  requestModalBackdrop?.addEventListener("click", (e) => {
    if (e.target === requestModalBackdrop) requestModalBackdrop.classList.add("hidden");
  });
  requestForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const list = JSON.parse(localStorage.getItem("diby_video_requests") || "[]");
    list.push({ url: reqUrlInput.value.trim(), note: reqNoteInput.value.trim(), at: new Date().toISOString() });
    localStorage.setItem("diby_video_requests", JSON.stringify(list));
    requestForm.reset();
    requestModalBackdrop.classList.add("hidden");
    showToast("Video request saved! Thanks for suggesting.");
  });

  initApp();
})();
