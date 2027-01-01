// Self-contained Registry & Digest Loader for sethhyatt8.github.io Workshop Shell
// Reads vendored workshop/data/registry.public.js and workshop/data/digest-generated.js (zero external dependencies)

const DEDICATED_THUMBS = new Set(["actuator-generator","ai-math-proofs","ai-vision-lab","ams-farm-hub","ams-spool-guard","artists","aruco-pose-live","azul","breach-flood-mr","case-generator","claude-conjectures","clay-hands","country-of-the-day","darts-scorer","depth-aruco-pwa","evolution-bodies-from-nothing","evolution-copy-error","evolution-deep-time","evolution-laboratory","evolution-shoreline","evolution-sim","evolution-vivarium","exploded-museum","fab-studio-spec","first-layer-check","flashcards","flightlines-vr","games","gameshow-ev-lab","gh-main-hub","granny-square","hand-scara-teleop","hf-bot-swarm-research","house","icm-deal-desk","imu-fusion-lab","information-duel","lab-copilot","logic-vr-lab","mahjonggame","maker-mark-feedback","materials-lab","math-machines","math-museum-spec","mechanism-design-tools","mechanism-experiments","mechanisms","nfl-ev-lab","peak-quest3-mr","pen-plotter","pen-plotter-guide","pen-plotter-options","pen-plotter-reel-ideas","perfect-endgames","phone-cv-live","pinfall","plotter","pokemon","print-farm-hub","print-guard","print-qa-inspector","quest-scara-mr","quest-scara-teleop","quest-workshop-ar","quest3-launchpad","quest3-vrar","quest3-vrar-options","rating-proving-ground","recipes","riichi","robotics-course","scara-2m-control","scara-2m-day1","scara-lab","scara-twin-hd","scara-vision-ops","scara-vision-sim","scara-vr-cell","shows","slides","structured-light-3d","vision-hub-demo","vision-measure","vision-toolkit-pwa","voice-robot-cmd","vr","vr-mechanism-museum","workout"]);

export function resolveThumb(project) {
  const idKey = String(project.id || "").toLowerCase();
  if (DEDICATED_THUMBS.has(idKey)) return "./workshop/thumbs/" + idKey + ".jpg";
  if (project.urls?.live) {
    try {
      const parts = new URL(project.urls.live).pathname.split("/").filter(Boolean);
      const last = (parts[parts.length - 1] || "").toLowerCase();
      if (DEDICATED_THUMBS.has(last)) return "./workshop/thumbs/" + last + ".jpg";
    } catch {}
  }
  return "./workshop/thumbs/gh-main-hub.jpg";
}

function normalizeProject(p) {
  return {
    id: p.id || String(p.title || "item").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    title: p.title || p.id || "Untitled Project",
    aliases: Array.isArray(p.aliases) ? p.aliases : [],
    department_ids: Array.isArray(p.department_ids) && p.department_ids.length ? p.department_ids : ["everyday-tools"],
    parent_id: p.parent_id || null,
    type: p.type || "app",
    status: p.status || "published",
    visibility: p.visibility || "public",
    verified: p.verified || "verified",
    summary: p.summary || "",
    why: p.why || "",
    urls: {
      live: p.urls?.live || null,
      repo: p.urls?.repo || null,
      drive: p.urls?.drive || null,
      docs: Array.isArray(p.urls?.docs) ? p.urls.docs : []
    },
    thumbnail: resolveThumb(p),
    tags: Array.isArray(p.tags) ? p.tags : [],
    equipment: Array.isArray(p.equipment) ? p.equipment : [],
    difficulty: p.difficulty || "beginner",
    updated: p.updated || "",
    source: p.source || "Hub",
    related_ids: Array.isArray(p.related_ids) ? p.related_ids : [],
    next_steps: Array.isArray(p.next_steps) ? p.next_steps : []
  };
}

let _cache = null;

export async function loadRegistry() {
  if (_cache) return _cache;
  const raw = window.WORKSHOP_REGISTRY;
  if (!raw || !Array.isArray(raw.projects)) throw new Error("Vendored WORKSHOP_REGISTRY not loaded");
  const digest = window.WORKSHOP_GENERATED_DIGEST || null;

  const publicProjects = raw.projects
    .filter(p => (p.visibility || "public") === "public")
    .map(normalizeProject);
  const departments = Array.isArray(raw.departments) ? raw.departments : [];
  const deptMap = Object.fromEntries(departments.map(d => [d.id, d]));
  const projectMap = Object.fromEntries(publicProjects.map(p => [p.id, p]));

  _cache = { schema: raw.schema || 1, generated: raw.generated || "", departments, deptMap, projects: publicProjects, projectMap, digest };
  return _cache;
}

const EVERYDAY_PRIORITY = [
  "workout", "darts-scorer", "mahjonggame", "pinfall", "azul",
  "recipes", "flashcards", "shows", "riichi", "games", "granny-square",
  "pokemon", "country-of-the-day", "slides", "artists", "vr"
];

export function getEverydayApps(reg) {
  const out = [], seen = new Set();
  for (const id of EVERYDAY_PRIORITY) {
    const p = reg.projectMap[id];
    if (p && !seen.has(p.id)) { out.push(p); seen.add(p.id); }
  }
  return out;
}

export function getFeatured(reg) {
  const ids = ["case-generator", "materials-lab", "scara-lab", "pinfall", "azul", "mechanism-library", "evolution-sim"];
  return ids.map(id => reg.projectMap[id]).filter(Boolean).slice(0, 6);
}

export function getRecentAIDigest(reg) {
  if (reg.digest?.accomplishments?.length) {
    return reg.digest.accomplishments.slice(0, 8).map(a => {
      const firstSub = a.subItems?.[0];
      const linkedProj = (firstSub && reg.projectMap[firstSub.id]) ||
        reg.projects.find(p => p.urls.live && p.urls.live === a.liveUrl) || null;
      return {
        id: linkedProj?.id || a.id, project: linkedProj, title: a.title,
        category: a.category || "AI Build", priority: a.priority || "P2",
        summary: a.summary || "", estMin: a.estMin || 3, groupedCount: a.groupedCount || 1,
        latestDate: a.latestDate || "", liveUrl: a.liveUrl || linkedProj?.urls?.live || null,
        thumbnail: linkedProj?.thumbnail || "./workshop/thumbs/case-generator.jpg"
      };
    });
  }
  return reg.projects.slice(0, 6).map(p => ({
    id: p.id, project: p, title: p.title, category: p.type, priority: "P2",
    summary: p.summary, estMin: 3, groupedCount: 1, latestDate: p.updated,
    liveUrl: p.urls.live, thumbnail: p.thumbnail
  }));
}

export function getDoToday(reg) {
  const out = [], seen = new Set();
  if (reg.digest?.accomplishments?.length) {
    for (const a of reg.digest.accomplishments) {
      if (a.priority !== "P1" && a.priority !== "P2") continue;
      const firstSub = a.subItems?.[0];
      const p = (firstSub && reg.projectMap[firstSub.id]) ||
        reg.projects.find(x => x.urls.live && x.urls.live === a.liveUrl);
      if (p && !seen.has(p.id)) {
        out.push({ ...p, _actionHint: `${a.priority} · ${a.estMin || 4} min — ${a.title}` });
        seen.add(p.id);
      }
      if (out.length >= 6) break;
    }
  }
  return out;
}

export function getChildren(reg, projectId) { return reg.projects.filter(p => p.parent_id === projectId); }
export function getRelated(reg, project) {
  const ids = new Set(project.related_ids || []);
  const direct = [...ids].map(id => reg.projectMap[id]).filter(Boolean);
  if (direct.length >= 3) return direct.slice(0, 6);
  const sameDept = reg.projects.filter(p => p.id !== project.id && !ids.has(p.id) && p.department_ids.some(d => project.department_ids.includes(d)));
  return [...direct, ...sameDept].slice(0, 4);
}
