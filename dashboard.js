/* ==========================================================================
   dashboard.js
   Behavior for KDrama Tracker's Dashboard page (dashboard.html).
   Reads the catalog from DRAMA_DB (data.js) and per-user progress from
   Storage (storage.js). Header, drama cards, the details modal, and toasts
   are handled by shared-ui.js (see UI.*) — this file only renders the
   stat grid, status breakdown, and the two dashboard rails.
   ========================================================================== */

(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    UI.initThemeToggle();
    UI.initHamburger();
    UI.initModal(refreshDashboard);
    refreshDashboard();
  }

  function refreshDashboard() {
    renderStatGrid();
    renderStatusBreakdown();
    renderContinueWatching();
    renderRecentlyCompleted();
  }

  /* ------------------------------------------------------------------ */
  /* Stat grid                                                            */
  /* ------------------------------------------------------------------ */

  function renderStatGrid() {
    const entries = Object.values(Storage.getAllEntries());

    const watching = entries.filter((e) => e.status === STATUS.WATCHING.key).length;
    const planToWatch = entries.filter((e) => e.status === STATUS.PLAN_TO_WATCH.key).length;
    const onHold = entries.filter((e) => e.status === STATUS.ON_HOLD.key).length;
    const dropped = entries.filter((e) => e.status === STATUS.DROPPED.key).length;
    const totalEpisodes = entries.reduce((sum, e) => sum + (e.episodesWatched || 0), 0);

    setStat("statDashTracked", Storage.getTrackedCount());
    setStat("statDashWatching", watching);
    setStat("statDashCompleted", Storage.getCompletedCount());
    setStat("statDashPlan", planToWatch);
    setStat("statDashHold", onHold);
    setStat("statDashDropped", dropped);
    setStat("statDashFavorites", Storage.getFavoriteIds().length);
    setStat("statDashEpisodes", totalEpisodes);
  }

  function setStat(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = String(value);
  }

  /* ------------------------------------------------------------------ */
  /* Status breakdown bars                                                */
  /* ------------------------------------------------------------------ */

  function renderStatusBreakdown() {
    const wrap = document.getElementById("statusBreakdown");
    if (!wrap) return;

    const entries = Object.values(Storage.getAllEntries());
    const counts = {};
    Object.values(STATUS).forEach((s) => {
      counts[s.key] = entries.filter((e) => e.status === s.key).length;
    });
    const max = Math.max(1, ...Object.values(counts));

    wrap.innerHTML = "";
    Object.values(STATUS).forEach((s) => {
      const count = counts[s.key];
      const pct = count ? Math.round((count / max) * 100) : 0;

      const row = document.createElement("div");
      row.className = "status-bar-row";
      row.innerHTML = `
        <span class="status-bar-label">
          <span class="status-bar-dot" style="background:${s.color}"></span>
          ${s.label}
        </span>
        <div class="status-bar-track">
          <div class="status-bar-fill" style="width:${pct}%;background:${s.color}"></div>
        </div>
        <span class="status-bar-count">${count}</span>
      `;
      wrap.appendChild(row);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Continue watching                                                    */
  /* ------------------------------------------------------------------ */

  function renderContinueWatching() {
    const rail = document.getElementById("continueWatchingRail");
    const countEl = document.getElementById("continueWatchingCount");
    const emptyState = document.getElementById("continueWatchingEmpty");
    if (!rail) return;

    const watching = DRAMA_DB.filter((d) => Storage.getEntry(d.id).status === STATUS.WATCHING.key);

    rail.innerHTML = "";
    watching.forEach((d) => rail.appendChild(UI.buildDramaCard(d)));

    if (countEl) countEl.textContent = `${watching.length} title${watching.length === 1 ? "" : "s"}`;
    rail.hidden = watching.length === 0;
    if (emptyState) emptyState.hidden = watching.length !== 0;
  }

  /* ------------------------------------------------------------------ */
  /* Recently completed                                                   */
  /* ------------------------------------------------------------------ */

  function renderRecentlyCompleted() {
    const grid = document.getElementById("recentlyCompletedGrid");
    const countEl = document.getElementById("recentlyCompletedCount");
    const emptyState = document.getElementById("recentlyCompletedEmpty");
    if (!grid) return;

    const completed = DRAMA_DB.filter((d) => Storage.getEntry(d.id).status === STATUS.COMPLETED.key);

    grid.innerHTML = "";
    completed.forEach((d) => grid.appendChild(UI.buildDramaCard(d)));

    if (countEl) countEl.textContent = `${completed.length} title${completed.length === 1 ? "" : "s"}`;
    grid.hidden = completed.length === 0;
    if (emptyState) emptyState.hidden = completed.length !== 0;
  }
})();
