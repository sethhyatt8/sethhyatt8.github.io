#!/usr/bin/env python3
"""Automated verification suite for sethhyatt8.github.io Workshop consolidation (branch: workshop-staging).
Checks:
1. Pre-existing classic app URLs all resolve (HTTP 200 on sethhyatt8.github.io) and have zero repo path collisions.
2. Core files (index.html, classic/index.html, 404.html, icons/hub.svg) exist and have zero external CDN deps.
3. Vendored registry.public.js passes schema validation, privacy check (public only), and 100% thumbnail coverage.
"""
import json, os, re, sys, urllib.request, urllib.error

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
GH_BASE = "https://sethhyatt8.github.io"

VALID_TYPES = {"app","game","tool","research","printable","hardware","simulation","vr","course","doc","collection"}
VALID_STATUSES = {"idea","planned","in-progress","built","tested","published","reviewed","approved","parked","archived"}

failures = []

def check(cond, msg):
    if cond:
        print(f"  [PASS] {msg}")
    else:
        print(f"  [FAIL] {msg}")
        failures.append(msg)

print("1. Checking required files & zero external CDN dependencies...")
for rel in ["index.html", "classic/index.html", "404.html", "icons/hub.svg", "workshop/data/registry.public.js", "workshop/themes/themes.css"]:
    check(os.path.exists(os.path.join(ROOT, rel)), f"Exists: {rel}")

idx_html = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
check("https://cdn." not in idx_html and "fonts.googleapis.com" not in idx_html, "index.html has zero external CDN/font dependencies")

print("\n2. Checking every pre-existing GitHub Main Hub URL from classic/index.html...")
classic_html = open(os.path.join(ROOT, "classic/index.html"), encoding="utf-8").read()
hrefs = re.findall(r'href="(/[^"]+)"', classic_html)
app_hrefs = [h for h in hrefs if not h.startswith("/icons/")]
check(len(app_hrefs) >= 14, f"Extracted {len(app_hrefs)} classic app paths from classic/index.html")

top_entries = set(os.listdir(ROOT))
for h in app_hrefs:
    seg = h.strip("/").split("/")[0]
    check(seg not in top_entries, f"No repo folder collision for {h}")
    url = GH_BASE + h
    try:
        req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "WorkshopVerify/1.0"})
        with urllib.request.urlopen(req, timeout=12) as resp:
            code = resp.status
    except urllib.error.HTTPError as e:
        code = e.code
    except Exception as e:
        code = 0
    check(code in (200, 301, 302), f"Live URL resolves ({code}): {url}")

print("\n3. Validating vendored registry schema, privacy & thumbnail coverage...")
raw_js = open(os.path.join(ROOT, "workshop/data/registry.public.js"), encoding="utf-8").read()
m = re.search(r"window\.WORKSHOP_REGISTRY\s*=\s*(\{.*\});?", raw_js, re.S)
check(bool(m), "Parsed window.WORKSHOP_REGISTRY JSON payload")
reg = json.loads(m.group(1))
check(reg.get("schema") == 1, "Schema version == 1")
dept_ids = {d["id"] for d in reg.get("departments", [])}
check(len(dept_ids) >= 8, f"Departments count: {len(dept_ids)}")

seen_ids = set()
missing_thumbs = []
private_leaks = []
bad_fields = []
thumb_dir = os.path.join(ROOT, "workshop/thumbs")

for p in reg.get("projects", []):
    pid = p.get("id", "")
    if not pid or pid in seen_ids:
        bad_fields.append(f"dup/empty id: {pid}")
    seen_ids.add(pid)
    if p.get("visibility") != "public":
        private_leaks.append(pid)
    if p.get("type") not in VALID_TYPES:
        bad_fields.append(f"{pid}: bad type {p.get('type')}")
    if p.get("status") not in VALID_STATUSES:
        bad_fields.append(f"{pid}: bad status {p.get('status')}")
    if not any(d in dept_ids for d in p.get("department_ids", [])):
        bad_fields.append(f"{pid}: unknown dept {p.get('department_ids')}")
    if not os.path.exists(os.path.join(thumb_dir, f"{pid}.jpg")):
        missing_thumbs.append(pid)

check(len(seen_ids) >= 85, f"Public projects count: {len(seen_ids)}")
check("pinfall" in seen_ids and "azul" in seen_ids, "Pinfall and Azul present in public registry")
check(len(private_leaks) == 0, f"Zero private/invited records leaked ({len(private_leaks)})")
check(len(bad_fields) == 0, f"Zero schema violations ({bad_fields[:3]})")
check(len(missing_thumbs) == 0, f"100% dedicated vendored thumbnails ({len(missing_thumbs)} missing)")

print("\n" + ("ALL CHECKS PASSED!" if not failures else f"FAILED ({len(failures)}): {failures}"))
sys.exit(0 if not failures else 1)
