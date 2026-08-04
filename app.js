/* ==========================================================================
   app.js
   Behavior for KDrama Tracker's Home page (index.html).
   Reads the catalog from DRAMA_DB / STATUS / makePoster (data.js) and
   per-user progress from Storage (storage.js). Every selector below matches
   an id/class that already exists in index.html — nothing is invented
   except dynamically-created children (genre buttons, status buttons,
   toasts) that live inside existing containers.
   ========================================================================== */

(function () {
  "use strict";

  // Current UI state (module-scoped, not persisted).
  let currentGenreFilter = "All";
  let currentSearchQuery = "";
  let activeDramaId = null;

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    initThemeToggle();
    initHamburger();
    initSearch();
    initGenreFilters();
    initModal();
    renderHeroStats();
    renderTrending();
    renderPopular();
  }

  /* ------------------------------------------------------------------ */
  /* Theme toggle                                                        */
  /* ------------------------------------------------------------------ */

  function initThemeToggle() {
    const btn = document.getElementById("themeToggle");
    if (!btn) return;
    const moon = document.getElementById("iconMoon");
    const sun = document.getElementById("iconSun");

    const stored = localStorage.getItem("kdrama-tracker:theme");
    const initialTheme = stored || document.documentElement.getAttribute("data-theme") || "dark";
    applyTheme(initialTheme);

    btn.addEventListener("click", () => {
      const current = document.documentElement.getAttribute("data-theme");
      const next = current === "dark" ? "light" : "dark";
      applyTheme(next);
      localStorage.setItem("kdrama-tracker:theme", next);
    });

    function applyTheme(theme) {
      document.documentElement.setAttribute("data-theme", theme);
      if (moon) moon.style.display = theme === "dark" ? "" : "none";
      if (sun) sun.style.display = theme === "light" ? "" : "none";
    }
  }

  /* ------------------------------------------------------------------ */
  /* Mobile nav                                                          */
  /* ------------------------------------------------------------------ */

  function initHamburger() {
    const btn = document.getElementById("hamburgerBtn");
    const nav = document.getElementById("mainNav");
    if (!btn || !nav) return;

    btn.addEventListener("click", () => {
      const isOpen = nav.classList.toggle("open");
      btn.classList.toggle("active", isOpen);
      btn.setAttribute("aria-expanded", String(isOpen));
    });

    nav.querySelectorAll(".nav-link").forEach((link) => {
      link.addEventListener("click", () => {
        nav.classList.remove("open");
        btn.classList.remove("active");
      });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Search                                                               */
  /* ------------------------------------------------------------------ */

  function initSearch() {
    const form = document.getElementById("searchForm");
    const input = document.getElementById("searchInput");
    const clearBtn = document.getElementById("clearSearch");
    if (!form || !input) return;

    form.addEventListener("submit", (e) => e.preventDefault());

    input.addEventListener("input", () => {
      currentSearchQuery = input.value.trim();
      if (!currentSearchQuery) {
        exitSearchView();
      } else {
        runSearch(currentSearchQuery);
      }
    });

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        input.value = "";
        currentSearchQuery = "";
        input.focus();
        exitSearchView();
      });
    }
  }

  function exitSearchView() {
    const resultsSection = document.getElementById("searchResultsSection");
    const trendingSection = document.getElementById("trendingSection");
    const popularSection = document.getElementById("popularSection");
    if (resultsSection) resultsSection.hidden = true;
    if (trendingSection) trendingSection.hidden = false;
    if (popularSection) popularSection.hidden = false;
  }

  function runSearch(query) {
    const resultsSection = document.getElementById("searchResultsSection");
    const trendingSection = document.getElementById("trendingSection");
    const popularSection = document.getElementById("popularSection");
    const queryLabel = document.getElementById("searchQueryLabel");
    const countLabel = document.getElementById("searchResultsCount");
    const grid = document.getElementById("searchResultsGrid");
    const emptyState = document.getElementById("searchEmptyState");

    const lower = query.toLowerCase();
    const matches = DRAMA_DB.filter(
      (d) =>
        d.title.toLowerCase().includes(lower) ||
        d.genres.some((g) => g.toLowerCase().includes(lower)) ||
        String(d.year).includes(lower)
    );

    if (trendingSection) trendingSection.hidden = true;
    if (popularSection) popularSection.hidden = true;
    if (resultsSection) resultsSection.hidden = false;
    if (queryLabel) queryLabel.textContent = query;
    if (countLabel) countLabel.textContent = `${matches.length} result${matches.length === 1 ? "" : "s"}`;

    if (grid) {
      grid.innerHTML = "";
      matches.forEach((d) => grid.appendChild(buildDramaCard(d)));
    }
    if (emptyState) emptyState.hidden = matches.length !== 0;
  }

  function refreshSearchIfActive() {
    if (currentSearchQuery) runSearch(currentSearchQuery);
  }

  /* ------------------------------------------------------------------ */
  /* Hero stats                                                           */
  /* ------------------------------------------------------------------ */

  function renderHeroStats() {
    const catalogEl = document.getElementById("statCatalog");
    const trackedEl = document.getElementById("statTracked");
    const completedEl = document.getElementById("statCompleted");
    if (catalogEl) catalogEl.textContent = String(DRAMA_DB.length);
    if (trackedEl) trackedEl.textContent = String(Storage.getTrackedCount());
    if (completedEl) completedEl.textContent = String(Storage.getCompletedCount());
  }

  /* ------------------------------------------------------------------ */
  /* Trending rail                                                        */
  /* ------------------------------------------------------------------ */

  function renderTrending() {
    const rail = document.getElementById("trendingRail");
    const countEl = document.getElementById("trendingCount");
    if (!rail) return;

    const trending = DRAMA_DB.filter((d) => d.trending);
    rail.innerHTML = "";
    trending.forEach((d) => rail.appendChild(buildDramaCard(d)));
    if (countEl) countEl.textContent = `${trending.length} title${trending.length === 1 ? "" : "s"}`;
  }

  /* ------------------------------------------------------------------ */
  /* Genre filters + popular grid                                         */
  /* ------------------------------------------------------------------ */

  function initGenreFilters() {
    const container = document.getElementById("genreFilters");
    if (!container) return;

    const genreSet = new Set();
    DRAMA_DB.forEach((d) => d.genres.forEach((g) => genreSet.add(g)));
    const genres = ["All", ...Array.from(genreSet).sort()];

    container.innerHTML = "";
    genres.forEach((genre) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "genre-filter-btn" + (genre === currentGenreFilter ? " active" : "");
      btn.textContent = genre;
      btn.addEventListener("click", () => {
        currentGenreFilter = genre;
        container.querySelectorAll(".genre-filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderPopular();
      });
      container.appendChild(btn);
    });
  }

  function renderPopular() {
    const grid = document.getElementById("popularGrid");
    if (!grid) return;

    let list = DRAMA_DB.filter((d) => d.popular);
    if (currentGenreFilter !== "All") {
      list = list.filter((d) => d.genres.includes(currentGenreFilter));
    }
    grid.innerHTML = "";
    list.forEach((d) => grid.appendChild(buildDramaCard(d)));
  }

  /* ------------------------------------------------------------------ */
  /* Card building (uses #dramaCardTemplate)                              */
  /* ------------------------------------------------------------------ */

  function buildDramaCard(drama) {
    const template = document.getElementById("dramaCardTemplate");
    const node = template.content.firstElementChild.cloneNode(true);
    const entry = Storage.getEntry(drama.id);

    const img = node.querySelector(".card-poster-img");
    if (img) {
      img.src = makePoster(drama.id, drama.title);
      img.alt = drama.title;
    }

    const titleEl = node.querySelector(".card-title");
    if (titleEl) titleEl.textContent = drama.title;

    const genreEl = node.querySelector(".card-genre");
    if (genreEl) genreEl.textContent = drama.genres.join(" · ");

    const ratingEl = node.querySelector(".card-rating span");
    if (ratingEl) ratingEl.textContent = drama.rating.toFixed(1);

    const episodesEl = node.querySelector(".card-episodes");
    if (episodesEl) episodesEl.textContent = `${drama.episodes} eps`;

    const ringLabel = node.querySelector(".ring-label");
    const ringFill = node.querySelector(".ring-fill");
    const pct = drama.episodes > 0 ? Math.min(100, Math.round((entry.episodesWatched / drama.episodes) * 100)) : 0;
    if (entry.status) {
      if (ringLabel) ringLabel.textContent = `${pct}%`;
      setRingProgress(ringFill, pct);
    } else {
      if (ringLabel) ringLabel.textContent = "";
      setRingProgress(ringFill, 0);
    }

    const statusBadge = node.querySelector(".card-status-badge");
    if (statusBadge) {
      if (entry.status) {
        const s = getStatusByKey(entry.status);
        statusBadge.textContent = s.label;
        statusBadge.style.backgroundColor = s.color;
        statusBadge.hidden = false;
      } else {
        statusBadge.hidden = true;
      }
    }

    const favBtn = node.querySelector(".card-fav-btn");
    if (favBtn) {
      favBtn.classList.toggle("active", entry.favorite);
      favBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const fav = Storage.toggleFavorite(drama.id);
        favBtn.classList.toggle("active", fav);
        showToast(fav ? `Added "${drama.title}" to favorites` : `Removed "${drama.title}" from favorites`);
        renderHeroStats();
      });
    }

    node.addEventListener("click", () => openModal(drama.id));

    return node;
  }

  function setRingProgress(circleEl, pct) {
    if (!circleEl) return;
    const radius = circleEl.r && circleEl.r.baseVal ? circleEl.r.baseVal.value : 19;
    const circumference = 2 * Math.PI * radius;
    circleEl.style.strokeDasharray = `${circumference}`;
    circleEl.style.strokeDashoffset = `${circumference * (1 - pct / 100)}`;
  }

  /* ------------------------------------------------------------------ */
  /* Modal                                                                */
  /* ------------------------------------------------------------------ */

  function initModal() {
    const overlay = document.getElementById("modalOverlay");
    const closeBtn = document.getElementById("modalClose");
    if (!overlay) return;

    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeModal();
    });

    const episodeInput = document.getElementById("modalEpisodeInput");
    if (episodeInput) {
      episodeInput.addEventListener("change", () => {
        if (activeDramaId == null) return;
        const drama = DRAMA_DB.find((d) => d.id === activeDramaId);
        if (!drama) return;

        let val = parseInt(episodeInput.value, 10);
        if (Number.isNaN(val) || val < 0) val = 0;
        if (val > drama.episodes) val = drama.episodes;
        episodeInput.value = String(val);

        Storage.setEpisodesWatched(drama.id, val);

        const entry = Storage.getEntry(drama.id);
        if (val >= drama.episodes && val > 0) {
          Storage.setStatus(drama.id, STATUS.COMPLETED.key);
        } else if (val > 0 && (!entry.status || entry.status === STATUS.PLAN_TO_WATCH.key)) {
          Storage.setStatus(drama.id, STATUS.WATCHING.key);
        }

        refreshModal(drama.id);
        refreshAllViews();
      });
    }

    const watchlistBtn = document.getElementById("modalWatchlistBtn");
    if (watchlistBtn) {
      watchlistBtn.addEventListener("click", () => {
        if (activeDramaId == null) return;
        const drama = DRAMA_DB.find((d) => d.id === activeDramaId);
        const entry = Storage.getEntry(activeDramaId);
        if (entry.status) {
          Storage.removeStatus(activeDramaId);
          showToast(`Removed "${drama.title}" from watchlist`);
        } else {
          Storage.setStatus(activeDramaId, STATUS.PLAN_TO_WATCH.key);
          showToast(`Added "${drama.title}" to watchlist`);
        }
        refreshModal(activeDramaId);
        refreshAllViews();
      });
    }

    const favBtn = document.getElementById("modalFavoriteBtn");
    if (favBtn) {
      favBtn.addEventListener("click", () => {
        if (activeDramaId == null) return;
        const drama = DRAMA_DB.find((d) => d.id === activeDramaId);
        const fav = Storage.toggleFavorite(activeDramaId);
        showToast(fav ? `Added "${drama.title}" to favorites` : `Removed "${drama.title}" from favorites`);
        refreshModal(activeDramaId);
        refreshAllViews();
      });
    }
  }

  function openModal(id) {
    activeDramaId = id;
    refreshModal(id);
    const overlay = document.getElementById("modalOverlay");
    if (overlay) {
      overlay.classList.add("open");
      overlay.style.display = "flex";
    }
    document.body.classList.add("modal-open");
  }

  function closeModal() {
    const overlay = document.getElementById("modalOverlay");
    if (overlay) {
      overlay.classList.remove("open");
      overlay.style.display = "none";
    }
    document.body.classList.remove("modal-open");
    activeDramaId = null;
  }

  function refreshModal(id) {
    const drama = DRAMA_DB.find((d) => d.id === id);
    if (!drama) return;
    const entry = Storage.getEntry(id);

    const poster = document.getElementById("modalPoster");
    if (poster) {
      poster.src = makePoster(drama.id, drama.title);
      poster.alt = drama.title;
    }

    const ratingEl = document.getElementById("modalRating");
    if (ratingEl) ratingEl.textContent = drama.rating.toFixed(1);

    const statusBadge = document.getElementById("modalStatusBadge");
    if (statusBadge) {
      if (entry.status) {
        const s = getStatusByKey(entry.status);
        statusBadge.textContent = s.label;
        statusBadge.style.backgroundColor = s.color;
        statusBadge.hidden = false;
      } else {
        statusBadge.hidden = true;
      }
    }

    const titleEl = document.getElementById("modalTitle");
    if (titleEl) titleEl.textContent = drama.title;

    const yearEl = document.getElementById("modalYear");
    if (yearEl) yearEl.textContent = String(drama.year);

    const episodesEl = document.getElementById("modalEpisodes");
    if (episodesEl) episodesEl.textContent = `${drama.episodes} episodes`;

    const genresEl = document.getElementById("modalGenres");
    if (genresEl) genresEl.textContent = drama.genres.join(", ");

    const descEl = document.getElementById("modalDesc");
    if (descEl) descEl.textContent = drama.description;

    const epInput = document.getElementById("modalEpisodeInput");
    if (epInput) {
      epInput.value = String(entry.episodesWatched);
      epInput.max = String(drama.episodes);
    }

    const epTotal = document.getElementById("modalEpisodeTotal");
    if (epTotal) epTotal.textContent = `/ ${drama.episodes}`;

    const progressFill = document.getElementById("modalProgressFill");
    if (progressFill) {
      const pct = drama.episodes > 0 ? Math.min(100, Math.round((entry.episodesWatched / drama.episodes) * 100)) : 0;
      progressFill.style.width = `${pct}%`;
    }

    renderModalStatusButtons(drama, entry);

    const watchlistBtn = document.getElementById("modalWatchlistBtn");
    if (watchlistBtn) watchlistBtn.textContent = entry.status ? "✓ On Watchlist" : "+ Add to Watchlist";

    const favBtn = document.getElementById("modalFavoriteBtn");
    if (favBtn) favBtn.textContent = entry.favorite ? "♥ In Favorites" : "♥ Add to Favorites";
  }

  function renderModalStatusButtons(drama, entry) {
    const wrap = document.getElementById("modalStatusButtons");
    if (!wrap) return;

    wrap.innerHTML = "";
    Object.values(STATUS).forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "status-btn" + (entry.status === s.key ? " active" : "");
      btn.style.setProperty("--status-color", s.color);
      btn.textContent = s.label;
      btn.addEventListener("click", () => {
        Storage.setStatus(drama.id, s.key);
        showToast(`Marked "${drama.title}" as ${s.label}`);
        refreshModal(drama.id);
        refreshAllViews();
      });
      wrap.appendChild(btn);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Re-render everything that could be affected by a data change         */
  /* ------------------------------------------------------------------ */

  function refreshAllViews() {
    renderHeroStats();
    renderTrending();
    renderPopular();
    refreshSearchIfActive();
  }

  /* ------------------------------------------------------------------ */
  /* Toasts                                                               */
  /* ------------------------------------------------------------------ */

  function showToast(message) {
    const stack = document.getElementById("toastStack");
    if (!stack) return;

    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    stack.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add("show"));
    setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 300);
    }, 2600);
  }
})();
