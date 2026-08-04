/* ==========================================================================
   shared-ui.js
   Shared UI plumbing for KDrama Tracker's secondary pages (Dashboard,
   Watchlist, Favorites). Home (index.html) keeps its own self-contained
   app.js — this file exists so the other pages don't have to duplicate the
   theme toggle, mobile nav, drama-card builder, modal, and toast logic.

   Depends on data.js (DRAMA_DB / STATUS / makePoster / getStatusByKey) and
   storage.js (Storage) being loaded first. Exposes a single global: UI.
   ========================================================================== */

const UI = (function () {
  "use strict";

  let activeDramaId = null;
  let onChange = function () {};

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
  /* Toasts                                                              */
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

  /* ------------------------------------------------------------------ */
  /* Progress ring                                                       */
  /* ------------------------------------------------------------------ */

  function setRingProgress(circleEl, pct) {
    if (!circleEl) return;
    const radius = circleEl.r && circleEl.r.baseVal ? circleEl.r.baseVal.value : 19;
    const circumference = 2 * Math.PI * radius;
    circleEl.style.strokeDasharray = `${circumference}`;
    circleEl.style.strokeDashoffset = `${circumference * (1 - pct / 100)}`;
  }

  /* ------------------------------------------------------------------ */
  /* Card building (uses #dramaCardTemplate)                              */
  /* ------------------------------------------------------------------ */

  function buildDramaCard(drama) {
    const template = document.getElementById("dramaCardTemplate");
    if (!template) return document.createElement("div");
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
        onChange();
      });
    }

    node.addEventListener("click", () => openModal(drama.id));

    return node;
  }

  /* ------------------------------------------------------------------ */
  /* Modal                                                                */
  /* ------------------------------------------------------------------ */

  /**
   * @param {Function} onChangeCallback - called after any state change
   *   (status set, episode update, favorite/watchlist toggle) so the host
   *   page can re-render whatever views it owns (stats, grids, rails...).
   */
  function initModal(onChangeCallback) {
    onChange = typeof onChangeCallback === "function" ? onChangeCallback : function () {};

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
        onChange();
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
        onChange();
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
        onChange();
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
        onChange();
      });
      wrap.appendChild(btn);
    });
  }

  return {
    initThemeToggle,
    initHamburger,
    initModal,
    buildDramaCard,
    showToast
  };
})();
