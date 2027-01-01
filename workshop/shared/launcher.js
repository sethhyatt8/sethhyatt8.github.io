// Shared App Launcher with Return Bar & Fullscreen Mode
import { isFavorite, toggleFavorite, recordRecent } from "./state.js";

let overlayEl = null;
let currentProject = null;

function ensureOverlay() {
  if (overlayEl) return overlayEl;
  overlayEl = document.createElement("div");
  overlayEl.className = "ws-launcher-overlay";
  overlayEl.setAttribute("role", "dialog");
  overlayEl.setAttribute("aria-modal", "true");
  overlayEl.innerHTML = `
    <div class="ws-return-bar">
      <div class="ws-rb-left">
        <button type="button" class="ws-rb-btn ws-rb-back" data-act="close">← Back to Workshop</button>
        <span class="ws-rb-title" data-el="title"></span>
        <span class="ws-rb-badge" data-el="type"></span>
      </div>
      <div class="ws-rb-right">
        <button type="button" class="ws-rb-btn" data-act="fav" title="Favorite">★</button>
        <button type="button" class="ws-rb-btn" data-act="reload" title="Reload app">↻ Reload</button>
        <button type="button" class="ws-rb-btn" data-act="fs" title="Fullscreen">⛶ Fullscreen</button>
        <a class="ws-rb-btn ws-rb-primary" data-el="ext" target="_blank" rel="noopener">Open Tab ↗</a>
      </div>
    </div>
    <div class="ws-launcher-stage">
      <iframe class="ws-launcher-frame" data-el="frame" allow="fullscreen; xr-spatial-tracking; camera; microphone; gamepad" allowfullscreen></iframe>
      <div class="ws-launcher-hint">
        <span>Running live app in Workshop frame · Existing URL & bookmarks preserved.</span>
        <a data-el="ext2" target="_blank" rel="noopener">If blank or VR headset mode, open directly ↗</a>
      </div>
    </div>
  `;
  document.body.appendChild(overlayEl);

  overlayEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-act]");
    if (!btn || !currentProject) return;
    const act = btn.dataset.act;
    if (act === "close") closeLauncher();
    else if (act === "fav") {
      const on = toggleFavorite(currentProject.id);
      btn.classList.toggle("is-on", on);
      btn.textContent = on ? "★ Favorited" : "☆ Favorite";
    } else if (act === "reload") {
      const f = overlayEl.querySelector('[data-el="frame"]');
      f.src = currentProject.urls.live;
    } else if (act === "fs") {
      const stage = overlayEl.querySelector(".ws-launcher-stage");
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
    }
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlayEl.classList.contains("is-open")) {
      closeLauncher();
    }
  });
  return overlayEl;
}

export function launchApp(project, { newTab = false } = {}) {
  if (!project) return;
  recordRecent(project.id);
  const url = project.urls?.live;
  if (!url) return;
  if (newTab) {
    window.open(url, "_blank", "noopener");
    return;
  }
  const el = ensureOverlay();
  currentProject = project;
  el.querySelector('[data-el="title"]').textContent = project.title;
  el.querySelector('[data-el="type"]').textContent = project.type.toUpperCase();
  const favBtn = el.querySelector('[data-act="fav"]');
  const fav = isFavorite(project.id);
  favBtn.classList.toggle("is-on", fav);
  favBtn.textContent = fav ? "★ Favorited" : "☆ Favorite";
  el.querySelector('[data-el="ext"]').href = url;
  el.querySelector('[data-el="ext2"]').href = url;
  el.querySelector('[data-el="frame"]').src = url;
  el.classList.add("is-open");
  document.documentElement.classList.add("ws-no-scroll");
}

export function closeLauncher() {
  if (!overlayEl) return;
  overlayEl.classList.remove("is-open");
  overlayEl.querySelector('[data-el="frame"]').src = "about:blank";
  document.documentElement.classList.remove("ws-no-scroll");
  currentProject = null;
}
