// Shared localStorage state for Favorites, Recents, Want-to-Try, Theme, and Design Ratings

const KEYS = {
  favs: "workshop_v2_favorites",
  recents: "workshop_v2_recents",
  tryList: "workshop_v2_want_to_try",
  ratings: "workshop_v1_design_ratings",
  ownerDemo: "workshop_v1_owner_demo",
  widgets: "workshop_v1_os_widgets"
};

function readJson(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
}
function writeJson(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

export function getFavorites() {
  const f = readJson(KEYS.favs, null);
  if (Array.isArray(f)) return f;
  return ["workout", "darts-scorer", "mahjonggame", "recipes", "flashcards", "case-generator", "materials-lab", "scara-lab"];
}
export function isFavorite(id) { return getFavorites().includes(id); }
export function toggleFavorite(id) {
  const set = new Set(getFavorites());
  if (set.has(id)) set.delete(id); else set.add(id);
  const arr = [...set];
  writeJson(KEYS.favs, arr);
  window.dispatchEvent(new CustomEvent("workshop:state", { detail: { type: "favorites", favorites: arr } }));
  return set.has(id);
}

export function getRecents() {
  const r = readJson(KEYS.recents, null);
  if (Array.isArray(r) && r.length) return r;
  return [
    { id: "materials-lab", ts: Date.now() - 1800_000 },
    { id: "case-generator", ts: Date.now() - 5400_000 },
    { id: "scara-lab", ts: Date.now() - 10800_000 },
    { id: "workout", ts: Date.now() - 21600_000 },
    { id: "darts-scorer", ts: Date.now() - 43200_000 }
  ];
}
export function recordRecent(id) {
  const list = getRecents().filter(x => x.id !== id);
  list.unshift({ id, ts: Date.now() });
  const trimmed = list.slice(0, 16);
  writeJson(KEYS.recents, trimmed);
  window.dispatchEvent(new CustomEvent("workshop:state", { detail: { type: "recents", recents: trimmed } }));
}

export function getWantToTry() {
  const w = readJson(KEYS.tryList, null);
  if (Array.isArray(w)) return w;
  return ["exploded-museum", "clay-hands", "actuator-generator"];
}
export function toggleWantToTry(id) {
  const set = new Set(getWantToTry());
  if (set.has(id)) set.delete(id); else set.add(id);
  const arr = [...set];
  writeJson(KEYS.tryList, arr);
  window.dispatchEvent(new CustomEvent("workshop:state", { detail: { type: "tryList", tryList: arr } }));
  return set.has(id);
}

export function getOwnerDemoMode() { return readJson(KEYS.ownerDemo, false) === true; }
export function setOwnerDemoMode(on) {
  writeJson(KEYS.ownerDemo, !!on);
  window.dispatchEvent(new CustomEvent("workshop:state", { detail: { type: "ownerDemo", on: !!on } }));
}

export function getRatings() {
  return readJson(KEYS.ratings, {
    prototypes: {},
    mixMatch: { name: "", nav: "", home: "", palette: "", detail: "", discovery: "" },
    nameVotes: {},
    updatedAt: null
  });
}
export function saveRatings(data) {
  data.updatedAt = new Date().toISOString();
  writeJson(KEYS.ratings, data);
  return data;
}

export function getOsWidgets() {
  return readJson(KEYS.widgets, {
    pinned: true, recents: true, recentAi: true, doToday: true, stats: true, surprise: true, density: "comfortable"
  });
}
export function saveOsWidgets(cfg) { writeJson(KEYS.widgets, cfg); }
