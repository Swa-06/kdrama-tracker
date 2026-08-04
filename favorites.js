/* ==========================================================================
   favorites.js
   Behavior for KDrama Tracker's Favorites page (favorites.html).
   Reads the catalog from DRAMA_DB (data.js) and per-user favorite flags
   from Storage (storage.js). Header, drama cards, the details modal, and
   toasts are handled by shared-ui.js (see UI.*) — this file only renders
   the genre filter chips and the favorites grid.
   ========================================================================== */

(function () {
  "use strict";

  let activeGenre = "All";

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    UI.initThemeToggle();
    UI.initHamburger();
    UI.initModal(refreshFavorites);
    refreshFavorites();
  }

  function refreshFavorites() {
    renderFilters();
    renderGrid();
    renderStat();
  }

  /* ------------------------------------------------------------------ */
  /* Helpers                                                              */
  /* ------------------------------------------------------------------ */

  function getFavoriteDramas() {
    const ids = new Set(Storage.getFavoriteIds());
    return DRAMA_DB.filter((d) => ids.has(d.id));
  }

  function renderStat() {
    const el = document.getElementById("statFavoritesTotal");
    if (el) el.textContent = String(Storage.getFavoriteIds().length);
  }

  /* ------------------------------------------------------------------ */
  /* Genre filter chips                                                   */
  /* ------------------------------------------------------------------ */

  function renderFilters() {
    const wrap = document.getElementById("favoritesFilters");
    if (!wrap) return;

    const genres = Array.from(new Set(getFavoriteDramas().flatMap((d) => d.genres))).sort();
    const options = ["All", ...genres];
    if (!options.includes(activeGenre)) activeGenre = "All";

    wrap.innerHTML = "";
    options.forEach((genre) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "genre-chip" + (genre === activeGenre ? " active" : "");
      chip.textContent = genre;
      chip.addEventListener("click", () => {
        if (activeGenre === genre) return;
        activeGenre = genre;
        renderFilters();
        renderGrid();
      });
      wrap.appendChild(chip);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Favorites grid                                                       */
  /* ------------------------------------------------------------------ */

  function renderGrid() {
    const grid = document.getElementById("favoritesGrid");
    const countEl = document.getElementById("favoritesCount");
    const emptyState = document.getElementById("favoritesEmpty");
    if (!grid) return;

    let favorites = getFavoriteDramas();
    if (activeGenre !== "All") {
      favorites = favorites.filter((d) => d.genres.includes(activeGenre));
    }

    grid.innerHTML = "";
    favorites.forEach((d) => grid.appendChild(UI.buildDramaCard(d)));

    if (countEl) countEl.textContent = `${favorites.length} title${favorites.length === 1 ? "" : "s"}`;
    grid.hidden = favorites.length === 0;
    if (emptyState) emptyState.hidden = favorites.length !== 0;
  }
})();
