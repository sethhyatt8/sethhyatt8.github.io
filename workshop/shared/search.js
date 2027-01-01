// Shared Global Search, Multi-Facet Filtering & Surprise Me

import { getFavorites } from "./state.js";

export function filterProjects(reg, opts = {}) {
  const q = String(opts.query || "").trim().toLowerCase();
  const dept = opts.department || "";
  const type = opts.type || "";
  const status = opts.status || "";
  const difficulty = opts.difficulty || "";
  const equipment = opts.equipment || "";
  const source = opts.source || "";
  const onlyFavs = !!opts.onlyFavorites;
  const favSet = onlyFavs ? new Set(getFavorites()) : null;

  const scored = [];
  for (const p of reg.projects) {
    if (onlyFavs && !favSet.has(p.id)) continue;
    if (dept && !p.department_ids.includes(dept)) continue;
    if (type && p.type !== type) continue;
    if (status && p.status !== status) continue;
    if (difficulty && p.difficulty !== difficulty) continue;
    if (equipment && !p.equipment.some(e => e.toLowerCase().includes(equipment.toLowerCase()))) continue;
    if (source && !(p.source || "").toLowerCase().includes(source.toLowerCase())) continue;

    let score = 1;
    if (q) {
      const hayTitle = p.title.toLowerCase();
      const hayAliases = p.aliases.join(" ").toLowerCase();
      const hayTags = p.tags.join(" ").toLowerCase();
      const hayDepts = p.department_ids.map(id => reg.deptMap[id]?.name || id).join(" ").toLowerCase();
      const hayBody = (p.summary + " " + p.why + " " + p.equipment.join(" ") + " " + p.source).toLowerCase();

      if (hayTitle === q) score = 100;
      else if (hayTitle.startsWith(q)) score = 80;
      else if (hayTitle.includes(q)) score = 60;
      else if (hayAliases.includes(q)) score = 45;
      else if (hayTags.includes(q) || hayDepts.includes(q)) score = 30;
      else if (hayBody.includes(q)) score = 15;
      else continue;
    }
    scored.push({ p, score });
  }

  if (q) {
    scored.sort((a, b) => b.score - a.score || a.p.title.localeCompare(b.p.title));
  }
  return scored.map(x => x.p);
}

export function getFacets(reg) {
  const types = new Set(), statuses = new Set(), diffs = new Set(), equip = new Set();
  for (const p of reg.projects) {
    if (p.type) types.add(p.type);
    if (p.status) statuses.add(p.status);
    if (p.difficulty) diffs.add(p.difficulty);
    for (const e of p.equipment) equip.add(e);
  }
  return {
    types: [...types].sort(),
    statuses: [...statuses].sort(),
    difficulties: ["easy", "medium", "hard"].filter(d => diffs.has(d)),
    equipment: [...equip].sort()
  };
}

let lastSurpriseId = null;
export function surpriseMe(reg, pool = null) {
  const list = (pool && pool.length ? pool : reg.projects).filter(p => p.id !== lastSurpriseId);
  const src = list.length ? list : reg.projects;
  // Slightly prefer interactive live items
  const weighted = [];
  for (const p of src) {
    weighted.push(p);
    if (p.urls?.live) weighted.push(p);
    if (p.tags.includes("featured") || p.tags.includes("friends")) weighted.push(p);
  }
  const pick = weighted[Math.floor(Math.random() * weighted.length)] || src[0];
  lastSurpriseId = pick?.id || null;
  return pick;
}
