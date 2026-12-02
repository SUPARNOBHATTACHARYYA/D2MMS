#!/usr/bin/env python3
"""
scripts/generate_pages.py
Pre-build check: every lecture listed in assets/js/course-map.js has a source page,
and reports which materials (slides.pdf, notebook.ipynb) each lecture ships with.
"""
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
course_map = (root / "assets" / "js" / "course-map.js").read_text(encoding="utf-8")
paths = re.findall(r"path:\s*'([^']+)'", course_map)

missing = 0
print(f"Course map lists {len(paths)} lectures:")
for p in paths:
    d = root / p
    qmd, pdf, nb = (d / "index.qmd").exists(), (d / "slides.pdf").exists(), (d / "notebook.ipynb").exists()
    missing += not qmd
    print(f"  {p:55s} QMD: {qmd!s:5} | PDF: {pdf!s:5} | NB: {nb}")

if missing:
    sys.exit(f"{missing} lecture page(s) listed in course-map.js are missing index.qmd")
print("Course modules integrity check complete.")
