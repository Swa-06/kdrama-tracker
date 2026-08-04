/* ==========================================================================
   storage.js
   Local Storage persistence layer for KDrama Tracker.

   DRAMA_DB (data.js) is the read-only catalog. Everything user-specific —
   watch status, episodes watched, favorite flag — lives here, keyed by
   drama id, in a single localStorage record. No network, no accounts.
   ========================================================================== */

const Storage = (function () {
  const STORAGE_KEY = "kdrama-tracker:entries:v1";

  /** @returns {Object<string, {status:string|null, episodesWatched:number, favorite:boolean}>} */
  function loadAll() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (err) {
      console.warn("KDrama Tracker: could not read saved data, starting fresh.", err);
      return {};
    }
  }

  function saveAll(all) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch (err) {
      console.warn("KDrama Tracker: could not save data.", err);
    }
  }

  function defaultEntry() {
    return { status: null, episodesWatched: 0, favorite: false };
  }

  /**
   * Removes an id's record entirely once it has nothing worth keeping
   * (no status, no favorite, no progress).
   */
  function pruneIfEmpty(all, id) {
    const e = all[id];
    if (e && !e.status && !e.favorite && (!e.episodesWatched || e.episodesWatched <= 0)) {
      delete all[id];
    }
  }

  /**
   * @param {number} id - drama id from DRAMA_DB
   * @returns {{status:string|null, episodesWatched:number, favorite:boolean}}
   */
  function getEntry(id) {
    const all = loadAll();
    const entry = all[id];
    return entry ? { ...defaultEntry(), ...entry } : defaultEntry();
  }

  function getAllEntries() {
    return loadAll();
  }

  /** Sets (or changes) the watch status for a drama. Creates the record if needed. */
  function setStatus(id, statusKey) {
    const all = loadAll();
    const entry = { ...defaultEntry(), ...(all[id] || {}) };
    entry.status = statusKey;
    all[id] = entry;
    saveAll(all);
  }

  /** Clears the status only (used for "remove from watchlist"); keeps favorite/progress. */
  function removeStatus(id) {
    const all = loadAll();
    if (!all[id]) return;
    all[id] = { ...defaultEntry(), ...all[id], status: null };
    pruneIfEmpty(all, id);
    saveAll(all);
  }

  /** @param {number} id @param {number} count - caller is responsible for clamping to episode total */
  function setEpisodesWatched(id, count) {
    const all = loadAll();
    const entry = { ...defaultEntry(), ...(all[id] || {}) };
    entry.episodesWatched = Math.max(0, count);
    all[id] = entry;
    saveAll(all);
  }

  /** @returns {boolean} the new favorite state */
  function toggleFavorite(id) {
    const all = loadAll();
    const entry = { ...defaultEntry(), ...(all[id] || {}) };
    entry.favorite = !entry.favorite;
    all[id] = entry;
    pruneIfEmpty(all, id);
    saveAll(all);
    return entry.favorite;
  }

  function isFavorite(id) {
    return getEntry(id).favorite;
  }

  function getTrackedIds() {
    const all = loadAll();
    return Object.keys(all)
      .filter((id) => all[id] && all[id].status)
      .map(Number);
  }

  function getFavoriteIds() {
    const all = loadAll();
    return Object.keys(all)
      .filter((id) => all[id] && all[id].favorite)
      .map(Number);
  }

  function getTrackedCount() {
    return getTrackedIds().length;
  }

  function getCompletedCount() {
    const all = loadAll();
    return Object.values(all).filter((e) => e && e.status === STATUS.COMPLETED.key).length;
  }

  return {
    getEntry,
    getAllEntries,
    setStatus,
    removeStatus,
    setEpisodesWatched,
    toggleFavorite,
    isFavorite,
    getTrackedIds,
    getFavoriteIds,
    getTrackedCount,
    getCompletedCount
  };
})();
