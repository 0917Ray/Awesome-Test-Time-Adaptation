/* ==========================================================================
   Awesome TTA Papers · Multi-Select 3-Axis Editorial Explorer
   ========================================================================== */

(function () {
  "use strict";

  const REPOSITORY = "0917Ray/Awesome-Test-Time-Adaptation";
  const REPO_API_URL = "https://api.github.com/repos/" + REPOSITORY;
  const CACHE_TTL = 15 * 60 * 1000;
  const REQUEST_TIMEOUT = 8000;

  const rawPapers = Array.isArray(window.PAPERS_DATA) ? window.PAPERS_DATA : [];
  const topicTaxonomy = Array.isArray(window.TOPIC_TAXONOMY) ? window.TOPIC_TAXONOMY : [];
  const venueOrder = Array.isArray(window.VENUE_TAXONOMY) ? window.VENUE_TAXONOMY : [];

  const papers = rawPapers.map(function (p, idx) {
    const topics = Array.isArray(p.topics) ? p.topics : [];
    const yearStr = String(p.year || "");
    const haystack = [
      p.method,
      p.title,
      p.venue,
      p.venue_detail,
      yearStr,
      p.honor_en,
      p.honor_zh,
      p.authors_en,
      p.authors_zh,
      p.affiliations_en,
      p.affiliations_zh,
      p.mechanism_en,
      p.mechanism_zh,
      p.takeaway_en,
      p.takeaway_zh,
      p.arxiv_id,
      topics.join(" "),
      p.bibtex
    ]
      .filter(Boolean)
      .join(" ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .toLowerCase();

    return {
      ...p,
      _idx: idx,
      yearStr: yearStr,
      yearNum: parseInt(yearStr, 10) || 0,
      topics: topics,
      haystack: haystack
    };
  });

  const state = {
    lang: "en",
    years: new Set(),
    venues: new Set(),
    topics: new Set(),
    openAuthors: new Set(),
    openAffils: new Set(),
    manualCollapsedAuthors: new Set(),
    manualCollapsedAffils: new Set(),
    openSummaries: new Set(),
    sortBy: "chronological",
    query: ""
  };

  const htmlEl = document.documentElement;
  const brandTitleEl = document.getElementById("brand-title");
  const allPostsLinkEl = document.getElementById("all-posts-link");
  const homeLinkEl = document.getElementById("home-link");
  const heroTitleEl = document.getElementById("hero-title");
  const heroLeadEl = document.getElementById("hero-lead");
  const repoStarLinkEl = document.getElementById("repo-star-link");
  const repoStarLabelEl = document.getElementById("repo-star-label");
  const repoStarSepEl = document.getElementById("repo-star-sep");
  const repoStarCountEl = document.getElementById("repo-star-count");

  const yearAxisLabelEl = document.getElementById("year-axis-label");
  const venueAxisLabelEl = document.getElementById("venue-axis-label");
  const topicAxisLabelEl = document.getElementById("topic-axis-label");
  const yearFiltersEl = document.getElementById("year-filters");
  const venueFiltersEl = document.getElementById("venue-filters");
  const topicFiltersEl = document.getElementById("topic-filters");

  const searchInput = document.getElementById("search-input");
  const sortLabelEl = document.getElementById("sort-label");
  const btnSortTimelineEl = document.getElementById("btn-sort-timeline");
  const btnSortNewestEl = document.getElementById("btn-sort-newest");
  const btnSortMethodEl = document.getElementById("btn-sort-method");
  const resetBtn = document.getElementById("reset-filters-btn");
  const resultsCountEl = document.getElementById("results-count");
  const activeSummaryEl = document.getElementById("active-summary");
  const toggleAllSummariesBtn = document.getElementById("toggle-all-summaries-btn");

  const spineTocHeadingEl = document.getElementById("spine-toc-heading");
  const spineTocNavEl = document.getElementById("spine-toc-nav");
  const proseEl = document.getElementById("article-prose");

  const footerNoteEl = document.getElementById("footer-note");
  const footerHomeLinkEl = document.getElementById("footer-home-link");
  const footerPostsLinkEl = document.getElementById("footer-posts-link");
  const darkBtn = document.getElementById("dark-mode-btn");
  const langBtns = document.querySelectorAll("[data-lang-btn]");
  const sortBtns = document.querySelectorAll("[data-sort-btn]");

  let activeTocHeadings = [];
  let activeTocLinks = [];
  let metaCascadeTemplates = Object.create(null);
  let lastMeasuredProseWidth = 0;

  const AUTHOR_MARKER_CHARS = ["*", "†", "‡", "§", "#", "✉"];

  function extractAuthorMarkers(str) {
    const found = [];
    for (let i = 0; i < AUTHOR_MARKER_CHARS.length; i += 1) {
      const ch = AUTHOR_MARKER_CHARS[i];
      if (str.indexOf(ch) !== -1) found.push(ch);
    }
    return found;
  }

  function parseAuthorStructure(rawAuthors) {
    const full = String(rawAuthors || "").trim();
    if (!full) {
      return { full: "", authors: [], firstIndices: [], corrIndices: [], hasLegend: false };
    }

    let namesPart = full;
    let legendText = "";
    const trailingMatch = full.match(/\s*(?:\(([^()]+)\)|（([^（）]+)）)\s*$/);
    if (trailingMatch) {
      const candidate = (trailingMatch[1] || trailingMatch[2] || "").trim();
      const isLegend =
        extractAuthorMarkers(candidate).length > 0 ||
        /(?:equal|corresponding|advising|contribution|co-first|共同|通讯|一作|同等|指导)/i.test(candidate);
      if (isLegend) {
        legendText = candidate;
        namesPart = full.slice(0, trailingMatch.index).trim();
      }
    }

    const authors = namesPart
      .split(/\s*(?:,|，|、)\s*/)
      .map(function (s) {
        return s.replace(/^and\s+/i, "").trim();
      })
      .filter(Boolean);

    if (authors.length <= 1) {
      return {
        full: full,
        authors: authors,
        firstIndices: authors.length ? [0] : [],
        corrIndices: [],
        hasLegend: Boolean(legendText)
      };
    }

    const coFirstSymbols = new Set();
    const corrSymbols = new Set();

    if (legendText) {
      legendText.split(/[,，;；]/).forEach(function (clause) {
        const markers = extractAuthorMarkers(clause);
        if (!markers.length) return;
        if (/(?:equal\s+contribution|co-first|equal\s+first|共同一作|同等贡献|共同第一)/i.test(clause)) {
          markers.forEach(function (m) {
            coFirstSymbols.add(m);
          });
        }
        if (/(?:corresponding|advising|advisor|通讯|共同指导|指导)/i.test(clause)) {
          markers.forEach(function (m) {
            corrSymbols.add(m);
          });
        }
      });
    }

    const firstAuthorMarkers = extractAuthorMarkers(authors[0]);
    ["*", "#"].forEach(function (sym) {
      if (firstAuthorMarkers.includes(sym) && !corrSymbols.has(sym)) {
        coFirstSymbols.add(sym);
      }
    });
    ["†", "‡", "✉"].forEach(function (sym) {
      if (!coFirstSymbols.has(sym)) {
        corrSymbols.add(sym);
      }
    });
    if (
      !firstAuthorMarkers.includes("*") &&
      !coFirstSymbols.has("*") &&
      authors.slice(1).some(function (a) {
        return a.indexOf("*") !== -1;
      })
    ) {
      corrSymbols.add("*");
    }

    const firstIndices = [];
    const corrIndices = [];
    authors.forEach(function (name, idx) {
      const markers = extractAuthorMarkers(name);
      const isFirst =
        idx === 0 ||
        markers.some(function (m) {
          return coFirstSymbols.has(m);
        });
      const isCorr = markers.some(function (m) {
        return corrSymbols.has(m);
      });
      if (isFirst) firstIndices.push(idx);
      if (isCorr) corrIndices.push(idx);
    });

    return {
      full: full,
      authors: authors,
      firstIndices: firstIndices,
      corrIndices: corrIndices,
      hasLegend: Boolean(legendText)
    };
  }

  function buildAuthorCollapsedHtml(paperId, parsed, keptIndices, isZh) {
    const keptSet = new Set(keptIndices);
    const total = parsed.authors.length;
    const titleText = isZh
      ? "展开全部 " + total + " 位作者"
      : "Show all " + total + " authors";
    const ellipsisBtn =
      '<button type="button" class="meta-ellipsis-btn" data-toggle-authors="' +
      escapeHtml(paperId) +
      '" data-toggle-action="expand" aria-expanded="false" title="' +
      escapeHtml(titleText) +
      '" aria-label="' +
      escapeHtml(titleText) +
      '">...</button>';

    const segments = [];
    let inOmittedSpan = false;
    for (let i = 0; i < total; i += 1) {
      if (keptSet.has(i)) {
        inOmittedSpan = false;
        segments.push(escapeHtml(parsed.authors[i]));
      } else if (!inOmittedSpan) {
        inOmittedSpan = true;
        segments.push(ellipsisBtn);
      }
    }
    if (keptSet.size === total && parsed.hasLegend) {
      segments.push(ellipsisBtn);
    }

    return {
      html: segments.join(", "),
      plainText: parsed.authors
        .filter(function (_, idx) {
          return keptSet.has(idx);
        })
        .join(" ")
        .toLowerCase()
    };
  }

  function buildAuthorRenderInfo(p, authorsStr, isZh, dict) {
    const fullEscaped = escapeHtml(authorsStr);
    const collapseBtn =
      '<button type="button" class="meta-collapse-btn" data-toggle-authors="' +
      escapeHtml(p.id) +
      '" data-toggle-action="collapse" aria-expanded="true">' +
      escapeHtml(dict.collapseMeta || (isZh ? "收起" : "Less")) +
      "</button>";

    if (state.openAuthors.has(p.id)) {
      return { autoFitKey: "", isExpanded: true, html: fullEscaped + collapseBtn };
    }

    const parsed = parseAuthorStructure(authorsStr);
    const total = parsed.authors.length;
    const tiers = [
      {
        html: fullEscaped,
        plainLower: String(authorsStr || "").toLowerCase()
      }
    ];

    if (total > 1) {
      const tier1Indices = Array.from(new Set(parsed.firstIndices.concat(parsed.corrIndices))).sort(function (a, b) {
        return a - b;
      });
      const tier2Indices = Array.from(new Set(parsed.firstIndices)).sort(function (a, b) {
        return a - b;
      });

      const hasOmittedInTier1 = tier1Indices.length < total || parsed.hasLegend;
      const hasOmittedInTier2 = tier2Indices.length < total || parsed.hasLegend;

      let tier1Html = fullEscaped;
      if (hasOmittedInTier1) {
        const tier1 = buildAuthorCollapsedHtml(p.id, parsed, tier1Indices, isZh);
        tier1Html = tier1.html;
        tiers.push({ html: tier1.html, plainLower: tier1.plainText });
      }
      if (hasOmittedInTier2) {
        const tier2 = buildAuthorCollapsedHtml(p.id, parsed, tier2Indices, isZh);
        if (tier2.html !== tier1Html) {
          tiers.push({ html: tier2.html, plainLower: tier2.plainText });
        }
      }
    }

    const key = "authors:" + p.id;
    metaCascadeTemplates[key] = {
      kind: "authors",
      pid: p.id,
      tiers: tiers,
      expandedHtml: fullEscaped + collapseBtn
    };
    return { autoFitKey: key, isExpanded: false, html: fullEscaped };
  }

  function buildAffilRenderInfo(p, affilsStr, isZh, dict) {
    const full = String(affilsStr || "").trim();
    const fullEscaped = escapeHtml(affilsStr);
    const collapseBtn =
      '<button type="button" class="meta-collapse-btn" data-toggle-affils="' +
      escapeHtml(p.id) +
      '" data-toggle-action="collapse" aria-expanded="true">' +
      escapeHtml(dict.collapseMeta || (isZh ? "收起" : "Less")) +
      "</button>";

    if (state.openAffils.has(p.id)) {
      return { autoFitKey: "", isExpanded: true, html: fullEscaped + collapseBtn };
    }

    const items = full
      ? full
          .split(/\s*(?:·|;|；)\s*/)
          .map(function (s) {
            return s.trim();
          })
          .filter(Boolean)
      : [];
    const total = items.length;
    const tiers = [
      {
        html: fullEscaped,
        plainLower: full.toLowerCase()
      }
    ];

    if (total > 1) {
      const titleText = isZh
        ? "展开全部 " + total + " 个机构"
        : "Show all " + total + " affiliations";
      const ellipsisBtn =
        '<button type="button" class="meta-ellipsis-btn" data-toggle-affils="' +
        escapeHtml(p.id) +
        '" data-toggle-action="expand" aria-expanded="false" title="' +
        escapeHtml(titleText) +
        '" aria-label="' +
        escapeHtml(titleText) +
        '">...</button>';

      if (total > 2) {
        const firstTwo = items.slice(0, 2);
        tiers.push({
          html: firstTwo.map(escapeHtml).join(" · ") + " · " + ellipsisBtn,
          plainLower: firstTwo.join(" · ").toLowerCase()
        });
      }

      tiers.push({
        html: escapeHtml(items[0]) + " · " + ellipsisBtn,
        plainLower: items[0].toLowerCase()
      });
    }

    const key = "affils:" + p.id;
    metaCascadeTemplates[key] = {
      kind: "affils",
      pid: p.id,
      tiers: tiers,
      expandedHtml: fullEscaped + collapseBtn
    };
    return { autoFitKey: key, isExpanded: false, html: fullEscaped };
  }

  function fitCollapsibleMetaLines(force) {
    if (!proseEl) return;
    const currentWidth = proseEl.clientWidth;
    if (!currentWidth) return;
    if (!force && currentWidth === lastMeasuredProseWidth) return;
    lastMeasuredProseWidth = currentWidth;

    const q = state.query.trim().toLowerCase();
    const qTokens = q ? q.split(/\s+/).filter(Boolean) : [];

    proseEl.querySelectorAll("dd[data-autofit-meta]").forEach(function (ddEl) {
      const key = ddEl.getAttribute("data-autofit-meta");
      const tpl = metaCascadeTemplates[key];
      if (!tpl || !tpl.tiers || !tpl.tiers.length) return;

      ddEl.innerHTML = tpl.tiers[0].html;
      ddEl.classList.remove("is-expanded");

      const computed = window.getComputedStyle(ddEl);
      const lineH = parseFloat(computed.lineHeight) || (parseFloat(computed.fontSize) || 14) * 1.58;
      const maxSingleLineH = lineH * 1.45;

      if (ddEl.offsetHeight <= maxSingleLineH || tpl.tiers.length === 1) {
        ddEl.setAttribute("data-active-tier", "0");
        return;
      }

      let chosenTier = tpl.tiers[tpl.tiers.length - 1];
      let chosenIdx = tpl.tiers.length - 1;
      for (let i = 1; i < tpl.tiers.length; i += 1) {
        ddEl.innerHTML = tpl.tiers[i].html;
        if (ddEl.offsetHeight <= maxSingleLineH || i === tpl.tiers.length - 1) {
          chosenTier = tpl.tiers[i];
          chosenIdx = i;
          break;
        }
      }

      const isManualCollapsed =
        tpl.kind === "authors"
          ? state.manualCollapsedAuthors.has(tpl.pid)
          : state.manualCollapsedAffils.has(tpl.pid);
      if (qTokens.length > 0 && !isManualCollapsed) {
        const fullLower = tpl.tiers[0].plainLower;
        const matchesHidden = qTokens.some(function (tk) {
          return fullLower.includes(tk) && !chosenTier.plainLower.includes(tk);
        });
        if (matchesHidden) {
          ddEl.innerHTML = tpl.expandedHtml;
          ddEl.classList.add("is-expanded");
          ddEl.setAttribute("data-active-tier", "search-expanded");
          return;
        }
      }

      ddEl.setAttribute("data-active-tier", String(chosenIdx));
    });
  }

  function t() {
    return (window.SITE_I18N && window.SITE_I18N[state.lang]) || window.SITE_I18N.en;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getTopicLabel(topicId) {
    const found = topicTaxonomy.find(function (item) {
      return item.id === topicId;
    });
    return found ? found[state.lang] || found.en : topicId;
  }

  function toggleMultiSelect(selectedSet, clickedId) {
    if (!clickedId || clickedId === "all") {
      selectedSet.clear();
      return;
    }
    if (selectedSet.has(clickedId)) {
      selectedSet.delete(clickedId);
    } else {
      selectedSet.add(clickedId);
    }
  }

  function hasAnyActiveFilter() {
    return (
      state.years.size > 0 ||
      state.venues.size > 0 ||
      state.topics.size > 0 ||
      state.query.trim() !== ""
    );
  }

  function currentTheme() {
    return htmlEl.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(nextTheme) {
    const normalized = nextTheme === "dark" ? "dark" : "light";
    htmlEl.setAttribute("data-theme", normalized);
    try {
      localStorage.setItem("theme", normalized);
      localStorage.setItem("ray-theme-mode", normalized);
    } catch (e) {}
  }

  function updateDarkLabel() {
    const dict = t();
    darkBtn.textContent = currentTheme() === "dark" ? dict.darkOnLabel : dict.darkOffLabel;
  }

  function applyLangChrome() {
    const dict = t();
    htmlEl.setAttribute("lang", state.lang === "zh" ? "zh-CN" : "en");
    htmlEl.setAttribute("data-lang", state.lang);
    document.title = dict.pageTitle;
    brandTitleEl.textContent = dict.brandTitle;
    allPostsLinkEl.textContent = dict.allPostsLink;
    homeLinkEl.textContent = dict.homeLink;
    heroTitleEl.textContent = dict.heroTitle;
    heroLeadEl.textContent = dict.heroLead;
    if (repoStarLabelEl) repoStarLabelEl.textContent = dict.starLabel;
    if (repoStarLinkEl) repoStarLinkEl.title = dict.starTitle;

    yearAxisLabelEl.textContent = dict.yearAxis;
    venueAxisLabelEl.textContent = dict.venueAxis;
    topicAxisLabelEl.textContent = dict.topicAxis;
    searchInput.placeholder = dict.searchPlaceholder;
    sortLabelEl.textContent = dict.sortLabel;
    btnSortTimelineEl.textContent = dict.sortTimeline;
    btnSortNewestEl.textContent = dict.sortNewest;
    btnSortMethodEl.textContent = dict.sortMethod;
    resetBtn.textContent = dict.resetBtn;
    spineTocHeadingEl.textContent = dict.tocHeading;

    footerNoteEl.textContent = dict.footerNote;
    footerHomeLinkEl.textContent = dict.footerHomeLink;
    footerPostsLinkEl.textContent = dict.footerPostsLink;

    langBtns.forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-lang-btn") === state.lang);
    });

    updateDarkLabel();
  }

  function bindMultiAxisRow(containerEl, axisItems, selectedSet, attrName, onToggle) {
    if (!containerEl) return;
    containerEl.innerHTML = axisItems
      .map(function (item) {
        const isSelected = item.id === "all" ? selectedSet.size === 0 : selectedSet.has(item.id);
        return (
          '<button type="button" role="tab" class="axis-tab" ' +
          attrName +
          '="' +
          escapeHtml(item.id) +
          '" aria-selected="' +
          (isSelected ? "true" : "false") +
          '">' +
          escapeHtml(item.label) +
          '<span class="axis-count">(' +
          item.count +
          ")</span></button>"
        );
      })
      .join("");

    containerEl.querySelectorAll("[" + attrName + "]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        onToggle(btn.getAttribute(attrName));
      });
    });
  }

  function renderFilterAxes() {
    const dict = t();
    const total = papers.length;

    /* 1. Years (descending) */
    const presentYears = Array.from(new Set(papers.map((p) => p.yearStr).filter(Boolean))).sort((a, b) =>
      b.localeCompare(a)
    );
    const yearItems = [
      { id: "all", label: dict.allOption, count: total },
      ...presentYears.map((yr) => ({
        id: yr,
        label: yr,
        count: papers.filter((p) => p.yearStr === yr).length
      }))
    ];
    bindMultiAxisRow(yearFiltersEl, yearItems, state.years, "data-year", function (clicked) {
      toggleMultiSelect(state.years, clicked);
      renderFilterAxes();
      renderContent();
    });

    /* 2. Venues */
    const presentVenues = Array.from(new Set(papers.map((p) => p.venue).filter(Boolean)));
    presentVenues.sort(function (a, b) {
      const ia = venueOrder.indexOf(a);
      const ib = venueOrder.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
    const venueItems = [
      { id: "all", label: dict.allOption, count: total },
      ...presentVenues.map((v) => ({
        id: v,
        label: v,
        count: papers.filter((p) => p.venue === v).length
      }))
    ];
    bindMultiAxisRow(venueFiltersEl, venueItems, state.venues, "data-venue", function (clicked) {
      toggleMultiSelect(state.venues, clicked);
      renderFilterAxes();
      renderContent();
    });

    /* 3. Topics */
    const presentTopics = new Set();
    papers.forEach((p) => p.topics.forEach((tp) => presentTopics.add(tp)));
    const orderedTopicIds = [];
    topicTaxonomy.forEach((tp) => {
      if (presentTopics.has(tp.id)) orderedTopicIds.push(tp.id);
    });
    Array.from(presentTopics)
      .sort()
      .forEach((tp) => {
        if (!orderedTopicIds.includes(tp)) orderedTopicIds.push(tp);
      });

    const topicItems = [
      { id: "all", label: dict.allOption, count: total },
      ...orderedTopicIds.map((tp) => ({
        id: tp,
        label: getTopicLabel(tp),
        count: papers.filter((p) => p.topics.includes(tp)).length
      }))
    ];
    bindMultiAxisRow(topicFiltersEl, topicItems, state.topics, "data-topic", function (clicked) {
      toggleMultiSelect(state.topics, clicked);
      renderFilterAxes();
      renderContent();
    });

    resetBtn.hidden = !hasAnyActiveFilter();
  }

  function matchesPaper(p, qTokens) {
    if (state.years.size > 0 && !state.years.has(p.yearStr)) return false;
    if (state.venues.size > 0 && !state.venues.has(p.venue)) return false;
    if (state.topics.size > 0 && !p.topics.some((tp) => state.topics.has(tp))) return false;
    if (!qTokens.length) return true;
    for (let i = 0; i < qTokens.length; i += 1) {
      if (!p.haystack.includes(qTokens[i])) return false;
    }
    return true;
  }

  function writeClipboardText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.top = "-9999px";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (ok) resolve();
        else reject(new Error("execCommand copy failed"));
      } catch (err) {
        reject(err);
      }
    });
  }

  function syncActiveToc() {
    if (!activeTocHeadings.length || !activeTocLinks.length) return;
    let activeId = activeTocHeadings[0].id;
    const threshold = 115;
    for (let i = 0; i < activeTocHeadings.length; i += 1) {
      if (activeTocHeadings[i].getBoundingClientRect().top <= threshold) {
        activeId = activeTocHeadings[i].id;
      }
    }
    activeTocLinks.forEach(function (a) {
      a.classList.toggle("is-active", a.getAttribute("data-toc-target") === activeId);
    });
  }

  function rebuildToc() {
    activeTocHeadings = Array.prototype.slice.call(proseEl.querySelectorAll("h2"));
    spineTocNavEl.innerHTML = activeTocHeadings
      .map(function (h, idx) {
        return (
          '<a class="spine-toc-link' +
          (idx === 0 ? " is-active" : "") +
          '" href="#' +
          escapeHtml(h.id) +
          '" data-toc-target="' +
          escapeHtml(h.id) +
          '">' +
          escapeHtml(h.getAttribute("data-toc-label") || h.textContent.trim()) +
          "</a>"
        );
      })
      .join("");
    activeTocLinks = Array.prototype.slice.call(spineTocNavEl.querySelectorAll(".spine-toc-link"));
    syncActiveToc();
  }

  function renderContent() {
    const dict = t();
    const isZh = state.lang === "zh";
    const q = state.query.trim().toLowerCase();
    const qTokens = q ? q.split(/\s+/).filter(Boolean) : [];

    const filtered = papers.filter((p) => matchesPaper(p, qTokens)).slice();
    filtered.sort(function (a, b) {
      if (state.sortBy === "methodAsc") {
        return String(a.method || "").localeCompare(String(b.method || "")) || a._idx - b._idx;
      }
      if (state.sortBy === "newest") {
        return b.yearNum - a.yearNum || b._idx - a._idx;
      }
      return a._idx - b._idx;
    });

    resultsCountEl.textContent = dict.showingCount(filtered.length, papers.length);
    const summaryParts = [];
    if (state.years.size > 0) summaryParts.push(Array.from(state.years).join(" / "));
    if (state.venues.size > 0) summaryParts.push(Array.from(state.venues).join(" / "));
    if (state.topics.size > 0) {
      summaryParts.push(
        Array.from(state.topics)
          .map((tp) => "#" + getTopicLabel(tp))
          .join(" / ")
      );
    }
    if (state.query.trim()) summaryParts.push('"' + state.query.trim() + '"');
    activeSummaryEl.textContent = summaryParts.length ? dict.activeFilterPrefix + summaryParts.join(" · ") : "";
    resetBtn.hidden = !hasAnyActiveFilter();

    if (!filtered.length) {
      if (toggleAllSummariesBtn) toggleAllSummariesBtn.hidden = true;
      proseEl.innerHTML = '<p class="empty-state">' + escapeHtml(dict.emptyState) + "</p>";
      rebuildToc();
      return;
    }

    function updateToggleAllLabel() {
      if (!toggleAllSummariesBtn) return;
      toggleAllSummariesBtn.hidden = false;
      const allOpen = filtered.every(function (p) {
        return state.openSummaries.has(p.id);
      });
      toggleAllSummariesBtn.textContent = allOpen
        ? t().collapseAllSummaries
        : t().expandAllSummaries;
    }
    updateToggleAllLabel();

    const tableRowsHtml = filtered
      .map(function (p) {
        const mech = isZh ? p.mechanism_zh || p.mechanism_en : p.mechanism_en || p.mechanism_zh;
        const honorHtml = p.honor_short
          ? ' <span class="paper-venue-honor">(' + escapeHtml(p.honor_short) + ")</span>"
          : "";
        const projectShortHtml = p.project_url
          ? ' · <a href="' + escapeHtml(p.project_url) + '" target="_blank" rel="noopener">' + escapeHtml(dict.projectShort) + "</a>"
          : "";
        return (
          "<tr>" +
          '<td><a href="#' + escapeHtml(p.id) + '"><strong>' + escapeHtml(p.method) + "</strong></a></td>" +
          "<td>" + escapeHtml(p.venue + " " + p.yearStr) + honorHtml + "</td>" +
          "<td>" + escapeHtml(mech) + "</td>" +
          '<td><a href="' + escapeHtml(p.arxiv_url) + '" target="_blank" rel="noopener">arXiv</a> · <a href="' + escapeHtml(p.venue_url) + '" target="_blank" rel="noopener">' + escapeHtml(p.venue_short_label || p.venue) + "</a>" + projectShortHtml + "</td>" +
          "</tr>"
        );
      })
      .join("");

    const copyIconSvg =
      '<svg class="bib-copy-icon" width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true"><rect x="5.25" y="5.25" width="8.5" height="8.5" stroke="currentColor" stroke-width="1.4"/><path d="M10.75 5.25V2.25H2.25V10.75H5.25" stroke="currentColor" stroke-width="1.4"/></svg>';

    const chevronIconSvg =
      '<svg class="paper-summary-chevron" width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M4.25 2.5L8 6L4.25 9.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

    metaCascadeTemplates = Object.create(null);

    const entriesHtml = filtered
      .map(function (p) {
        const authors = isZh ? p.authors_zh || p.authors_en : p.authors_en || p.authors_zh;
        const affils = isZh ? p.affiliations_zh || p.affiliations_en : p.affiliations_en || p.affiliations_zh;
        const authorInfo = buildAuthorRenderInfo(p, authors, isZh, dict);
        const affilInfo = buildAffilRenderInfo(p, affils, isZh, dict);
        const authorsDdAttr = authorInfo.autoFitKey
          ? ' class="paper-authors" data-autofit-meta="' + escapeHtml(authorInfo.autoFitKey) + '"'
          : ' class="paper-authors is-expanded"';
        const affilsDdAttr = affilInfo.autoFitKey
          ? ' class="paper-affil" data-autofit-meta="' + escapeHtml(affilInfo.autoFitKey) + '"'
          : ' class="paper-affil is-expanded"';
        const honorFull = isZh ? p.honor_zh || p.honor_en : p.honor_en || p.honor_zh;
        const mech = isZh ? p.mechanism_zh || p.mechanism_en : p.mechanism_en || p.mechanism_zh;
        const takeawayHtml = isZh ? p.takeaway_zh || p.takeaway_en : p.takeaway_en || p.takeaway_zh;
        const isOpenAttr = state.openSummaries.has(p.id) ? " open" : "";

        const venueAct = state.venues.has(p.venue) ? " is-active" : "";
        const yearAct = state.years.has(p.yearStr) ? " is-active" : "";
        const detailHtml = p.venue_detail ? '<span class="paper-venue-detail">' + escapeHtml(p.venue_detail) + "</span>" : "";
        const honorBlockHtml = honorFull
          ? ' <span class="slash-sep" aria-hidden="true">·</span> <span class="paper-venue-honor">' + escapeHtml(honorFull) + "</span>"
          : "";

        const topicsBtnsHtml = p.topics
          .map(function (tp) {
            const act = state.topics.has(tp) ? " is-active" : "";
            return (
              '<button type="button" class="inline-filter-trigger' +
              act +
              '" data-inline-topic="' +
              escapeHtml(tp) +
              '">#' +
              escapeHtml(getTopicLabel(tp)) +
              "</button>"
            );
          })
          .join("");

        const projectLinkHtml = p.project_url
          ? '<span class="slash-sep" aria-hidden="true">·</span><a href="' +
            escapeHtml(p.project_url) +
            '" target="_blank" rel="noopener">' +
            escapeHtml(dict.projectLong) +
            "</a>"
          : "";

        return (
          '<section class="paper-entry">' +
          '<h2 id="' +
          escapeHtml(p.id) +
          '" data-toc-label="' +
          escapeHtml(p.method + " · " + p.venue + " " + p.yearStr) +
          '">' +
          escapeHtml(p.title) +
          "</h2>" +
          '<dl class="paper-meta">' +
          "<dt>" +
          escapeHtml(dict.metaVenue) +
          "</dt>" +
          "<dd>" +
          '<button type="button" class="inline-meta-filter' +
          venueAct +
          '" data-inline-venue="' +
          escapeHtml(p.venue) +
          '">' +
          escapeHtml(p.venue) +
          "</button>" +
          '<button type="button" class="inline-meta-filter' +
          yearAct +
          '" data-inline-year="' +
          escapeHtml(p.yearStr) +
          '">' +
          escapeHtml(p.yearStr) +
          "</button>" +
          detailHtml +
          honorBlockHtml +
          "</dd>" +
          "<dt>" +
          escapeHtml(dict.metaAuthors) +
          "</dt>" +
          "<dd" +
          authorsDdAttr +
          ">" +
          authorInfo.html +
          "</dd>" +
          "<dt>" +
          escapeHtml(dict.metaAffiliations) +
          "</dt>" +
          "<dd" +
          affilsDdAttr +
          ">" +
          affilInfo.html +
          "</dd>" +
          "<dt>" +
          escapeHtml(dict.metaTopics) +
          "</dt>" +
          '<dd class="paper-topics">' +
          topicsBtnsHtml +
          "</dd>" +
          "</dl>" +
          '<details class="paper-summary" data-summary-id="' +
          escapeHtml(p.id) +
          '"' +
          isOpenAttr +
          ">" +
          '<summary class="paper-summary-toggle">' +
          chevronIconSvg +
          '<span class="paper-summary-label">' +
          escapeHtml(dict.summaryLabel) +
          "</span>" +
          '<span class="slash-sep paper-summary-sep" aria-hidden="true">·</span>' +
          '<span class="paper-summary-teaser">' +
          escapeHtml(mech) +
          "</span>" +
          "</summary>" +
          '<div class="paper-summary-body">' +
          '<p class="paper-takeaway">' +
          takeawayHtml +
          "</p>" +
          "</div>" +
          "</details>" +
          '<div class="paper-actions">' +
          '<div class="paper-links">' +
          '<a href="' +
          escapeHtml(p.arxiv_url) +
          '" target="_blank" rel="noopener">arXiv:' +
          escapeHtml(p.arxiv_id) +
          "</a>" +
          '<span class="slash-sep" aria-hidden="true">·</span>' +
          '<a href="' +
          escapeHtml(p.venue_url) +
          '" target="_blank" rel="noopener">' +
          escapeHtml(p.venue_link_label || p.venue) +
          "</a>" +
          '<span class="slash-sep" aria-hidden="true">·</span>' +
          '<a href="' +
          escapeHtml(p.pdf_url) +
          '" target="_blank" rel="noopener">PDF</a>' +
          '<span class="slash-sep" aria-hidden="true">·</span>' +
          '<a href="' +
          escapeHtml(p.code_url) +
          '" target="_blank" rel="noopener">Code</a>' +
          projectLinkHtml +
          "</div>" +
          '<div class="paper-bib-controls">' +
          '<button type="button" class="bib-toggle-link" data-toggle-bib="bib-panel-' +
          escapeHtml(p.id) +
          '" aria-expanded="false">' +
          escapeHtml(dict.showBib) +
          "</button>" +
          '<button type="button" class="bib-copy-btn" data-copy-bib="bib-code-' +
          escapeHtml(p.id) +
          '">' +
          copyIconSvg +
          '<span class="bib-copy-label">' +
          escapeHtml(dict.copyBib) +
          "</span></button>" +
          "</div>" +
          "</div>" +
          '<div class="paper-bib-panel" id="bib-panel-' +
          escapeHtml(p.id) +
          '" hidden><pre><code id="bib-code-' +
          escapeHtml(p.id) +
          '">' +
          escapeHtml(p.bibtex) +
          "</code></pre></div>" +
          "</section>"
        );
      })
      .join("");

    proseEl.innerHTML =
      '<div class="paper-quick-index">' +
      '<h2 id="quick-index" data-toc-label="' +
      escapeHtml(dict.quickIndexHeading) +
      '">' +
      escapeHtml(dict.quickIndexHeading) +
      "</h2>" +
      '<div class="table-scroll"><table><thead><tr>' +
      "<th>" +
      escapeHtml(dict.colMethod) +
      "</th>" +
      "<th>" +
      escapeHtml(dict.colVenue) +
      "</th>" +
      "<th>" +
      escapeHtml(dict.colMechanism) +
      "</th>" +
      "<th>" +
      escapeHtml(dict.colLinks) +
      "</th>" +
      "</tr></thead><tbody>" +
      tableRowsHtml +
      "</tbody></table></div></div>" +
      entriesHtml;

    /* Bind inline filter buttons */
    proseEl.querySelectorAll("[data-inline-year]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        toggleMultiSelect(state.years, btn.getAttribute("data-inline-year"));
        renderFilterAxes();
        renderContent();
      });
    });
    proseEl.querySelectorAll("[data-inline-venue]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        toggleMultiSelect(state.venues, btn.getAttribute("data-inline-venue"));
        renderFilterAxes();
        renderContent();
      });
    });
    proseEl.querySelectorAll("[data-inline-topic]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        toggleMultiSelect(state.topics, btn.getAttribute("data-inline-topic"));
        renderFilterAxes();
        renderContent();
      });
    });

    /* Bind <details> summary toggle state tracking */
    proseEl.querySelectorAll("details[data-summary-id]").forEach(function (det) {
      det.addEventListener("toggle", function () {
        const pid = det.getAttribute("data-summary-id");
        if (!pid) return;
        if (det.open) state.openSummaries.add(pid);
        else state.openSummaries.delete(pid);
        updateToggleAllLabel();
      });
    });

    /* Bind BibTeX toggle & copy buttons */
    proseEl.querySelectorAll("[data-toggle-bib]").forEach(function (btn) {
      const panelEl = document.getElementById(btn.getAttribute("data-toggle-bib"));
      if (!panelEl) return;
      btn.addEventListener("click", function () {
        const willOpen = panelEl.hidden;
        panelEl.hidden = !willOpen;
        btn.setAttribute("aria-expanded", willOpen ? "true" : "false");
        btn.textContent = willOpen ? t().hideBib : t().showBib;
      });
    });

    proseEl.querySelectorAll("[data-copy-bib]").forEach(function (btn) {
      const codeEl = document.getElementById(btn.getAttribute("data-copy-bib"));
      if (!codeEl) return;
      const labelSpan = btn.querySelector(".bib-copy-label");
      btn.addEventListener("click", function () {
        writeClipboardText(codeEl.textContent.trim()).then(function () {
          if (labelSpan) labelSpan.textContent = t().copiedBib;
          btn.classList.add("is-copied");
          clearTimeout(btn._copyTimer);
          btn._copyTimer = setTimeout(function () {
            if (labelSpan) labelSpan.textContent = t().copyBib;
            btn.classList.remove("is-copied");
          }, 1800);
        });
      });
    });

    fitCollapsibleMetaLines(true);
    rebuildToc();
  }

  async function syncRepoStars() {
    if (!repoStarCountEl) return;
    const cacheKey = "awesome-tta:repo-stars";

    function showStars(n) {
      if (typeof n === "number") {
        repoStarCountEl.textContent = String(n);
        repoStarCountEl.hidden = false;
        if (repoStarSepEl) repoStarSepEl.hidden = false;
      }
    }

    try {
      const cached = JSON.parse(localStorage.getItem(cacheKey));
      if (cached && typeof cached.stars === "number") {
        showStars(cached.stars);
        if (cached.cachedAt && Date.now() - cached.cachedAt < CACHE_TTL) {
          return;
        }
      }
    } catch (e) {}

    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), REQUEST_TIMEOUT) : null;

    try {
      const res = await fetch(REPO_API_URL, {
        headers: {
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28"
        },
        cache: "no-store",
        signal: controller ? controller.signal : undefined
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const repoData = await res.json();
      if (repoData && typeof repoData.stargazers_count === "number") {
        showStars(repoData.stargazers_count);
        try {
          localStorage.setItem(
            cacheKey,
            JSON.stringify({ stars: repoData.stargazers_count, cachedAt: Date.now() })
          );
        } catch (e) {}
      }
    } catch (err) {
      // Silently ignore network/rate-limit errors
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function setLang(nextLang) {
    if (nextLang !== "en" && nextLang !== "zh") return;
    state.lang = nextLang;
    try {
      localStorage.setItem("ray-site-lang", nextLang);
    } catch (e) {}
    applyLangChrome();
    renderFilterAxes();
    renderContent();
  }

  function parseMultiParam(rawVal) {
    if (!rawVal) return [];
    return String(rawVal)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }

  /* Initialize preferences & URL params */
  try {
    const params = new URLSearchParams(window.location.search);
    const urlLang = params.get("lang");
    const savedLang = localStorage.getItem("ray-site-lang");
    if (urlLang === "en" || urlLang === "zh") {
      state.lang = urlLang;
      localStorage.setItem("ray-site-lang", urlLang);
    } else if (savedLang === "en" || savedLang === "zh") {
      state.lang = savedLang;
    }

    const savedTheme = localStorage.getItem("theme") || localStorage.getItem("ray-theme-mode");
    applyTheme(savedTheme === "dark" ? "dark" : "light");

    parseMultiParam(params.get("year")).forEach((yr) => {
      if (papers.some((p) => p.yearStr === yr)) state.years.add(yr);
    });
    parseMultiParam(params.get("venue")).forEach((vn) => {
      if (papers.some((p) => p.venue === vn)) state.venues.add(vn);
    });
    parseMultiParam(params.get("topic")).forEach((tp) => {
      if (papers.some((p) => p.topics.includes(tp))) state.topics.add(tp);
    });
    const qParam = params.get("q");
    if (qParam) {
      state.query = qParam;
      searchInput.value = qParam;
    }
    const expandParam = params.get("expand");
    if (expandParam === "all") {
      papers.forEach((p) => state.openSummaries.add(p.id));
    } else if (expandParam) {
      parseMultiParam(expandParam).forEach((pid) => state.openSummaries.add(pid));
    }
  } catch (e) {}

  langBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setLang(btn.getAttribute("data-lang-btn"));
    });
  });

  darkBtn.addEventListener("click", function () {
    applyTheme(currentTheme() === "dark" ? "light" : "dark");
    updateDarkLabel();
  });

  window.addEventListener("storage", function (e) {
    if ((e.key === "theme" || e.key === "ray-theme-mode") && (e.newValue === "dark" || e.newValue === "light")) {
      htmlEl.setAttribute("data-theme", e.newValue);
      updateDarkLabel();
    }
    if (e.key === "ray-site-lang" && (e.newValue === "en" || e.newValue === "zh")) {
      state.lang = e.newValue;
      applyLangChrome();
      renderFilterAxes();
      renderContent();
    }
  });

  sortBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      state.sortBy = btn.getAttribute("data-sort-btn");
      sortBtns.forEach(function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-sort-btn") === state.sortBy);
      });
      renderContent();
    });
  });

  searchInput.addEventListener("input", function (e) {
    state.query = e.target.value;
    state.manualCollapsedAuthors.clear();
    state.manualCollapsedAffils.clear();
    renderContent();
  });

  resetBtn.addEventListener("click", function () {
    state.years.clear();
    state.venues.clear();
    state.topics.clear();
    state.query = "";
    state.manualCollapsedAuthors.clear();
    state.manualCollapsedAffils.clear();
    searchInput.value = "";
    renderFilterAxes();
    renderContent();
  });

  proseEl.addEventListener("click", function (e) {
    const authorBtn = e.target.closest("[data-toggle-authors]");
    if (authorBtn) {
      const pid = authorBtn.getAttribute("data-toggle-authors");
      const action = authorBtn.getAttribute("data-toggle-action");
      if (pid) {
        if (action === "collapse") {
          state.openAuthors.delete(pid);
          if (state.query.trim()) state.manualCollapsedAuthors.add(pid);
        } else {
          state.openAuthors.add(pid);
          state.manualCollapsedAuthors.delete(pid);
        }
        renderContent();
      }
      return;
    }

    const affilBtn = e.target.closest("[data-toggle-affils]");
    if (affilBtn) {
      const pid = affilBtn.getAttribute("data-toggle-affils");
      const action = affilBtn.getAttribute("data-toggle-action");
      if (pid) {
        if (action === "collapse") {
          state.openAffils.delete(pid);
          if (state.query.trim()) state.manualCollapsedAffils.add(pid);
        } else {
          state.openAffils.add(pid);
          state.manualCollapsedAffils.delete(pid);
        }
        renderContent();
      }
    }
  });

  let resizeMetaRaf = 0;
  function scheduleFitMetaLines(force) {
    if (resizeMetaRaf) cancelAnimationFrame(resizeMetaRaf);
    resizeMetaRaf = requestAnimationFrame(function () {
      resizeMetaRaf = 0;
      fitCollapsibleMetaLines(Boolean(force));
    });
  }

  window.addEventListener(
    "resize",
    function () {
      scheduleFitMetaLines(false);
    },
    { passive: true }
  );

  if (typeof ResizeObserver === "function" && proseEl) {
    const ro = new ResizeObserver(function () {
      scheduleFitMetaLines(false);
    });
    ro.observe(proseEl);
  }

  if (document.fonts) {
    if (document.fonts.ready) {
      document.fonts.ready.then(function () {
        fitCollapsibleMetaLines(true);
      });
    }
    if (typeof document.fonts.addEventListener === "function") {
      document.fonts.addEventListener("loadingdone", function () {
        fitCollapsibleMetaLines(true);
      });
    }
  }

  window.addEventListener("load", function () {
    fitCollapsibleMetaLines(true);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        fitCollapsibleMetaLines(true);
      });
    }
  });

  if (toggleAllSummariesBtn) {
    toggleAllSummariesBtn.addEventListener("click", function () {
      const visibleDet = Array.prototype.slice.call(proseEl.querySelectorAll("details[data-summary-id]"));
      const allOpen = visibleDet.length > 0 && visibleDet.every(function (d) { return d.open; });
      visibleDet.forEach(function (d) {
        const pid = d.getAttribute("data-summary-id");
        d.open = !allOpen;
        if (pid) {
          if (!allOpen) state.openSummaries.add(pid);
          else state.openSummaries.delete(pid);
        }
      });
      toggleAllSummariesBtn.textContent = !allOpen ? t().collapseAllSummaries : t().expandAllSummaries;
    });
  }

  window.addEventListener("scroll", syncActiveToc, { passive: true });

  applyLangChrome();
  renderFilterAxes();
  renderContent();
  syncRepoStars();
})();
