// Shared Type-Aware Project Detail Renderer & Modal (compatible with Worker 3 journeys/projects.html taxonomy)
import { getChildren, getRelated } from "./registry.js";
import { isFavorite, toggleFavorite, getWantToTry, toggleWantToTry, recordRecent, getOwnerDemoMode, setOwnerDemoMode } from "./state.js";
import { launchApp } from "./launcher.js";

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function getTypeProfile(type) {
  switch (type) {
    case "game":
      return { layout: "game", cta: "▶ Play Game", kicker: "INTERACTIVE GAME", badge: "🎮 Game", accent: "#8b5cf6" };
    case "vr":
      return { layout: "vr", cta: "🥽 Launch WebXR", kicker: "VIRTUAL & MIXED REALITY", badge: "🥽 Quest 3 / WebXR", accent: "#06b6d4" };
    case "printable":
      return { layout: "printable", cta: "⚙ Open Generator / STL", kicker: "3D PRINTABLE & FABRICATION", badge: "🖨 Printable", accent: "#f59e0b" };
    case "hardware":
      return { layout: "hardware", cta: "🔧 Open Hardware Lab", kicker: "HARDWARE & ROBOTICS", badge: "🤖 Hardware", accent: "#ef4444" };
    case "research":
    case "doc":
      return { layout: "research", cta: "📄 Read Full Report", kicker: "RESEARCH & REFERENCE", badge: "📚 Research", accent: "#10b981" };
    case "course":
    case "collection":
      return { layout: "course", cta: "🎓 Start Module", kicker: "LEARNING & COLLECTION", badge: "🎓 Curriculum", accent: "#3b82f6" };
    case "simulation":
      return { layout: "simulation", cta: "🧪 Run Simulation", kicker: "INTERACTIVE SIMULATION", badge: "🧪 Simulation", accent: "#14b8a6" };
    default:
      return { layout: "utility", cta: "⚡ Open App", kicker: "EVERYDAY APP / UTILITY", badge: "⚡ Utility", accent: "#2563eb" };
  }
}

function renderTypePanel(project, prof) {
  const equip = project.equipment.length ? project.equipment : ["Standard Browser"];
  if (prof.layout === "game") {
    return `
      <div class="ws-dt-grid-2">
        <div class="ws-dt-callout ws-dt-play">
          <h4>🎮 Play Profile</h4>
          <div class="ws-spec-list">
            <div><span>Mode</span><strong>${project.tags.includes("multiplayer") ? "Multiplayer / Room" : "Solo / Local"}</strong></div>
            <div><span>Difficulty</span><strong>${esc(project.difficulty)}</strong></div>
            <div><span>Device</span><strong>${esc(equip.join(", "))}</strong></div>
            <div><span>Friend-Ready</span><strong>${project.tags.includes("friends") || project.visibility === "public" ? "Yes · Shareable" : "Owner Preview"}</strong></div>
          </div>
        </div>
        <div class="ws-dt-callout">
          <h4>Quick Start Tips</h4>
          <p class="ws-dt-muted">Launches with preserved URL and local scores. Use Fullscreen in the top Return Bar for distraction-free play on desktop or tablet.</p>
        </div>
      </div>
    `;
  }
  if (prof.layout === "vr") {
    return `
      <div class="ws-dt-grid-2">
        <div class="ws-dt-callout ws-dt-vr">
          <h4>🥽 WebXR &amp; Headset Specs</h4>
          <div class="ws-spec-list">
            <div><span>Primary Target</span><strong>Meta Quest 3 Browser (WebXR)</strong></div>
            <div><span>Desktop Fallback</span><strong>Interactive 3D Orbit / Mouse</strong></div>
            <div><span>Input</span><strong>${esc(equip.join(", "))}</strong></div>
            <div><span>Updated</span><strong>${esc(project.updated || "Recent")}</strong></div>
          </div>
        </div>
        <div class="ws-dt-callout">
          <h4>Headset Launch Tip</h4>
          <p class="ws-dt-muted">For full immersive VR on Quest 3, use <strong>Open Direct ↗</strong> so WebXR has unrestricted fullscreen permissions. Desktop preview works right inside the Workshop frame.</p>
        </div>
      </div>
    `;
  }
  if (prof.layout === "printable") {
    return `
      <div class="ws-dt-grid-2">
        <div class="ws-dt-callout ws-dt-build">
          <h4>🖨 Fabrication &amp; Slicer Specs</h4>
          <div class="ws-spec-list">
            <div><span>Target Printer</span><strong>${esc(equip.find(e => /bambu|h3c|printer/i.test(e)) || "Bambu Lab H3C + AMS 3H")}</strong></div>
            <div><span>Materials</span><strong>${esc(equip.filter(e => !/browser/i.test(e)).join(", ") || "PETG / PLA")}</strong></div>
            <div><span>Complexity</span><strong>${esc(project.difficulty)}</strong></div>
            <div><span>Verification</span><strong>${esc(project.verified)}</strong></div>
          </div>
        </div>
        <div class="ws-dt-callout">
          <h4>Print &amp; Test Checklist</h4>
          ${project.next_steps.length
            ? `<ul class="ws-check-list">${project.next_steps.map(s => `<li>${esc(s)}</li>`).join("")}</ul>`
            : '<p class="ws-dt-muted">Export STL/3MF from the parametric tool, verify clearance/wall thickness in Bambu Studio, and run a small test print before full batching.</p>'}
        </div>
      </div>
    `;
  }
  if (prof.layout === "hardware") {
    return `
      <div class="ws-dt-grid-2">
        <div class="ws-dt-callout ws-dt-hw">
          <h4>🔧 Hardware &amp; Bench Readiness</h4>
          <div class="ws-chip-row">
            ${equip.map(e => `<span class="ws-chip">⚙ ${esc(e)}</span>`).join("")}
            <span class="ws-chip">Status: ${esc(project.status)}</span>
            <span class="ws-chip">Level: ${esc(project.difficulty)}</span>
          </div>
          <p class="ws-dt-muted" style="margin-top:10px">Verify power supply ratings, wiring polarity, and dry-run kinematics before energizing motors or live hardware.</p>
        </div>
        <div class="ws-dt-callout">
          <h4>Next Bench Milestones</h4>
          ${project.next_steps.length
            ? `<ul class="ws-check-list">${project.next_steps.map(s => `<li>${esc(s)}</li>`).join("")}</ul>`
            : '<p class="ws-dt-muted">Open the hardware lab tool to inspect wiring diagrams, calibration steps, and simulation dry-runs.</p>'}
        </div>
      </div>
    `;
  }
  if (prof.layout === "research" || prof.layout === "course") {
    return `
      <div class="ws-dt-callout ws-dt-study">
        <h4>${prof.layout === "course" ? "🎓 Learning Path & Syllabus" : "📚 Research Brief & Reference"}</h4>
        <div class="ws-spec-list">
          <div><span>Format</span><strong>${esc(project.type.toUpperCase())}</strong></div>
          <div><span>Level</span><strong>${esc(project.difficulty)}</strong></div>
          <div><span>Source Hub</span><strong>${esc(project.source)}</strong></div>
          <div><span>Last Updated</span><strong>${esc(project.updated || "Recent")}</strong></div>
        </div>
        ${project.next_steps.length ? `<ul class="ws-check-list" style="margin-top:10px">${project.next_steps.map(s => `<li>${esc(s)}</li>`).join("")}</ul>` : ""}
      </div>
    `;
  }
  return `
    <div class="ws-dt-callout ws-dt-tool">
      <h4>${prof.layout === "simulation" ? "🧪 Simulation Parameters" : "⚡ Everyday Utility Specs"}</h4>
      <div class="ws-spec-list">
        <div><span>Platform</span><strong>${esc(equip.join(", "))}</strong></div>
        <div><span>Source</span><strong>${esc(project.source)}</strong></div>
        <div><span>Status</span><strong>${esc(project.status)} (${esc(project.verified)})</strong></div>
        <div><span>Updated</span><strong>${esc(project.updated || "Recent")}</strong></div>
      </div>
    </div>
  `;
}

export function renderDetailHTML(reg, project, { inline = false } = {}) {
  const prof = getTypeProfile(project.type);
  const fav = isFavorite(project.id);
  const want = getWantToTry().includes(project.id);
  const ownerDemo = getOwnerDemoMode();
  const children = getChildren(reg, project.id);
  const related = getRelated(reg, project);
  const parent = project.parent_id ? reg.projectMap[project.parent_id] : null;
  const depts = project.department_ids.map(id => reg.deptMap[id]?.name || id);

  const ownerPanel = ownerDemo ? `
    <div class="ws-dt-owner">
      <div class="ws-dt-owner-head">
        <strong>Owner View (Sanitized Demo)</strong>
        <span class="ws-chip">ID: ${esc(project.id)}</span>
      </div>
      <p>Demonstrates owner metadata (registry ID, verification, source hub, repo link) without exposing private Drive/BotWatch records on public staging.</p>
      <div class="ws-chip-row">
        <span class="ws-chip">Status: ${esc(project.status)}</span>
        <span class="ws-chip">Visibility: ${esc(project.visibility)}</span>
        <span class="ws-chip">Verified: ${esc(project.verified)}</span>
        ${project.urls.repo ? `<a class="ws-chip" href="${esc(project.urls.repo)}" target="_blank" rel="noopener">GitHub Repo ↗</a>` : ""}
      </div>
    </div>
  ` : "";

  return `
    <article class="ws-detail ws-detail-${prof.layout}" data-project-id="${esc(project.id)}" style="--type-accent:${prof.accent}">
      <div class="ws-dt-hero">
        <div class="ws-dt-media">
          <img src="${esc(project.thumbnail)}" alt="${esc(project.title)} preview" loading="lazy">
          <span class="ws-dt-status status-${esc(project.status)}">${esc(project.status)}</span>
          <span class="ws-dt-type-pill">${prof.badge}</span>
        </div>
        <div class="ws-dt-head">
          <div class="ws-dt-kicker">
            <span>${prof.kicker}</span>
            ${parent ? ` · <button type="button" class="ws-link-btn" data-open-id="${esc(parent.id)}">↑ ${esc(parent.title)}</button>` : ""}
          </div>
          <h2>${esc(project.title)}</h2>
          ${project.aliases.length ? `<div class="ws-dt-aliases">Also known as: ${esc(project.aliases.join(", "))}</div>` : ""}
          <p class="ws-dt-summary">${esc(project.summary)}</p>
          ${project.why ? `<p class="ws-dt-why"><strong>Why it's interesting:</strong> ${esc(project.why)}</p>` : ""}
          <div class="ws-dt-actions">
            ${project.urls.live ? `
              <button type="button" class="ws-btn ws-btn-primary" data-launch-embed="${esc(project.id)}">${prof.cta}</button>
              <a class="ws-btn" href="${esc(project.urls.live)}" target="_blank" rel="noopener">Open Direct ↗</a>
            ` : '<span class="ws-chip">No live URL yet</span>'}
            <button type="button" class="ws-btn ${fav ? "is-on" : ""}" data-toggle-fav="${esc(project.id)}">${fav ? "★ Favorited" : "☆ Favorite"}</button>
            <button type="button" class="ws-btn ${want ? "is-on" : ""}" data-toggle-try="${esc(project.id)}">${want ? "✓ Try List" : "+ Want to Try"}</button>
          </div>
          <div class="ws-dt-meta-row">
            ${depts.map(d => `<span class="ws-chip">${esc(d)}</span>`).join("")}
            ${project.tags.slice(0, 5).map(t => `<span class="ws-tag">#${esc(t)}</span>`).join("")}
          </div>
        </div>
      </div>

      ${renderTypePanel(project, prof)}

      ${children.length ? `
        <section class="ws-dt-section">
          <h3>Subprojects &amp; Modules (${children.length})</h3>
          <div class="ws-dt-mini-grid">
            ${children.map(c => `
              <button type="button" class="ws-dt-mini-card" data-open-id="${esc(c.id)}">
                <img src="${esc(c.thumbnail)}" alt="${esc(c.title)}" loading="lazy">
                <div><strong>${esc(c.title)}</strong><span>${esc(c.type)} · ${esc(c.status)}</span></div>
              </button>
            `).join("")}
          </div>
        </section>
      ` : ""}

      ${related.length ? `
        <section class="ws-dt-section">
          <h3>Related Projects</h3>
          <div class="ws-dt-mini-grid">
            ${related.map(r => `
              <button type="button" class="ws-dt-mini-card" data-open-id="${esc(r.id)}">
                <img src="${esc(r.thumbnail)}" alt="${esc(r.title)}" loading="lazy">
                <div><strong>${esc(r.title)}</strong><span>${esc(r.type)} · ${esc(r.source)}</span></div>
              </button>
            `).join("")}
          </div>
        </section>
      ` : ""}

      ${ownerPanel}

      <div class="ws-dt-footer">
        <label class="ws-owner-toggle">
          <input type="checkbox" data-toggle-owner ${ownerDemo ? "checked" : ""}>
          <span>Preview Owner Mode (sanitized demo metadata)</span>
        </label>
        <span class="ws-dt-muted">ID: <code>${esc(project.id)}</code> · ${esc(project.source)}</span>
      </div>
    </article>
  `;
}

let modalEl = null, modalReg = null, modalOnChange = null;

function ensureModal() {
  if (modalEl) return modalEl;
  modalEl = document.createElement("div");
  modalEl.className = "ws-modal-backdrop";
  modalEl.setAttribute("role", "dialog");
  modalEl.setAttribute("aria-modal", "true");
  modalEl.setAttribute("aria-label", "Project details");
  modalEl.innerHTML = `
    <div class="ws-modal-sheet">
      <button type="button" class="ws-modal-close" data-close-modal aria-label="Close project details">✕</button>
      <div class="ws-modal-body" data-modal-body></div>
    </div>
  `;
  document.body.appendChild(modalEl);

  modalEl.addEventListener("click", (e) => {
    if (e.target === modalEl || e.target.closest("[data-close-modal]")) { closeDetailModal(); return; }
    bindDetailEvents(e, modalReg, (nextProj) => openDetailModal(modalReg, nextProj, modalOnChange));
  });
  modalEl.addEventListener("change", (e) => {
    if (e.target.matches("[data-toggle-owner]")) {
      setOwnerDemoMode(e.target.checked);
      const id = modalEl.querySelector("[data-project-id]")?.dataset.projectId;
      if (id && modalReg?.projectMap[id]) {
        modalEl.querySelector("[data-modal-body]").innerHTML = renderDetailHTML(modalReg, modalReg.projectMap[id]);
      }
    }
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modalEl.classList.contains("is-open")) closeDetailModal();
  });
  return modalEl;
}

export function bindDetailEvents(e, reg, onOpenProject) {
  const launchBtn = e.target.closest("[data-launch-embed]");
  if (launchBtn) {
    const p = reg.projectMap[launchBtn.dataset.launchEmbed];
    if (p) launchApp(p);
    return true;
  }
  const favBtn = e.target.closest("[data-toggle-fav]");
  if (favBtn) {
    const on = toggleFavorite(favBtn.dataset.toggleFav);
    favBtn.classList.toggle("is-on", on);
    favBtn.textContent = on ? "★ Favorited" : "☆ Favorite";
    return true;
  }
  const tryBtn = e.target.closest("[data-toggle-try]");
  if (tryBtn) {
    const on = toggleWantToTry(tryBtn.dataset.toggleTry);
    tryBtn.classList.toggle("is-on", on);
    tryBtn.textContent = on ? "✓ Try List" : "+ Want to Try";
    return true;
  }
  const openBtn = e.target.closest("[data-open-id]");
  if (openBtn && onOpenProject) {
    const p = reg.projectMap[openBtn.dataset.openId];
    if (p) onOpenProject(p);
    return true;
  }
  return false;
}

export function openDetailModal(reg, project, onChange = null) {
  if (!project) return;
  recordRecent(project.id);
  modalReg = reg;
  modalOnChange = onChange;
  const el = ensureModal();
  el.querySelector("[data-modal-body]").innerHTML = renderDetailHTML(reg, project);
  el.classList.add("is-open");
  document.documentElement.classList.add("ws-no-scroll");
  el.querySelector("[data-close-modal]")?.focus();
  try {
    if (window.parent !== window) window.parent.postMessage({ type: "workshop:projectOpened", id: project.id }, "*");
  } catch {}
}

export function closeDetailModal() {
  if (!modalEl) return;
  modalEl.classList.remove("is-open");
  document.documentElement.classList.remove("ws-no-scroll");
}
