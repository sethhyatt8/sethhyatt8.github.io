# The Workshop — GitHub Main Hub Consolidation (`workshop-staging`)

This branch (`workshop-staging`) stages the unified **Workshop Front Door** for `https://sethhyatt8.github.io/` while keeping every pre-existing app URL and the original hub completely intact.

## Repository Structure

```
/
├── index.html                  # New design-neutral Workshop front door (theme-swappable)
├── classic/index.html          # Original GitHub Main Hub index, preserved untouched
├── 404.html                    # Existing 404 handler (untouched)
├── icons/                      # Existing icons (untouched)
├── workshop/
│   ├── data/
│   │   ├── registry.public.js  # Vendored public project registry (87 projects, 13 depts)
│   │   └── digest-generated.js # Vendored grouped AI accomplishments digest
│   ├── shared/                 # Vendored zero-dependency ES modules (registry, state, search, detail, launcher)
│   ├── themes/
│   │   └── themes.css          # Pluggable CSS token layer (Neutral + Presets A–G)
│   ├── thumbs/                 # Vendored dedicated real screenshots for every public project
│   └── tests/
│       └── verify_hub.py       # Automated link, collision, schema & privacy test suite
└── README.md
```

## Preserved App Paths

GitHub Pages serves each project repository at `https://sethhyatt8.github.io/<repo>/` (`/Workout/`, `/darts-scorer`, `/MahJongGame`, `/pinfall/`, `/azul/`, `/granny-square`, `/slides`, `/flashcards/`, `/shows/`, `/riichi/`, `/games`, `/artists`, `/recipes`, `/pokemon/`, `/VR/`, etc.). No folders in this repository collide with those paths, so **zero existing URLs or bookmarks break**.

## How to Swap the Design Theme (Once Seth Picks A–G)

1. For an instant token swap, change `data-theme="neutral-light"` on `<html>` in `index.html` to any preset in `workshop/themes/themes.css`:
   - `a-minimalist`, `b-engineering`, `c-workbench`, `d-museum`, `e-cinematic`, `f-os`, `g-blueprint`, or `neutral-dark`.
2. To drop in a full bespoke layout from the winning prototype (A–G), replace `index.html` with that prototype's HTML pointing at `./workshop/shared/` and `./workshop/data/`.

## How to Add or Update a Project

1. Add or update the entry in the master registry generator (`registry/build_registry.py`), run `validate.py --run-tests`, and copy the regenerated `registry.public.js` into `workshop/data/registry.public.js`.
2. Add a 640×400 screenshot at `workshop/thumbs/<project-id>.jpg`.
3. Run the verification suite:
   ```bash
   python3 workshop/tests/verify_hub.py
   ```

## What Merging `workshop-staging` into `main` Would Change

- Replaces the root `index.html` with the unified Workshop front door (linking all 87 public projects across both hubs, with Everyday Apps 1-click at the top).
- Keeps the original index available at `https://sethhyatt8.github.io/classic/`.
- Adds the self-contained `workshop/` folder (~2.9 MB total, zero external dependencies).
- Leaves `404.html`, `icons/`, GitHub Pages settings, and all sub-app URLs completely unchanged.
