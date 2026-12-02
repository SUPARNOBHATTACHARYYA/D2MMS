"""Smoke test for the redesigned site (home + Unit 1) against the built docs/ folder.

    quarto render
    python -m pytest tests/test_unit1_pages.py -q

Needs: pytest, playwright (python) with Chromium installed (`playwright install chromium`).
Checks each page loads with no JS errors, every interactive figure mounts, every quiz is
built, all math is typeset by KaTeX, and all internal links resolve.
"""
import functools
import http.server
import re
import threading
from pathlib import Path

import pytest

playwright = pytest.importorskip("playwright.sync_api")

DOCS = Path(__file__).resolve().parent.parent / "docs"
COURSE_MAP = (DOCS.parent / "assets" / "js" / "course-map.js").read_text(encoding="utf-8")
UNIT1 = re.findall(r"path:\s*'(lectures/Unit-[123]/[^']+)'", COURSE_MAP)
PAGES = ["index.html"] + [p + "index.html" for p in UNIT1]


@pytest.fixture(scope="module")
def server():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(DOCS))
    httpd = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{httpd.server_port}/"
    httpd.shutdown()


@pytest.fixture(scope="module")
def browser():
    with playwright.sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


@pytest.mark.parametrize("page_path", PAGES)
def test_page(server, browser, page_path):
    assert (DOCS / page_path).exists(), f"{page_path} not built"
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("localStorage.setItem('course_auth','granted')")
    page.goto(server + page_path, wait_until="load")
    page.wait_for_timeout(400)

    assert not errors, errors
    # Unit-2 style shell (html.d2-vib) or the original sidebar shell
    vib = page.evaluate("document.documentElement.classList.contains('d2-vib')")
    if vib:
        assert page.locator(".topbar").count() == 1 and page.locator(".hero-band h1").count() == 1
        assert page.locator(".footer-band").count() == 1
    else:
        assert page.locator(".d2-top").count() == 1 and page.locator(".d2-side").count() == 1

    vizzes = page.locator("[data-viz]")
    for i in range(vizzes.count()):
        assert vizzes.nth(i).get_attribute("data-mounted") == "1", f"figure {i} did not mount"

    if page_path != "index.html":
        assert page.locator("h1").count() == 1
        quizzes = page.locator(".quiz")
        assert quizzes.count() >= 3 or page.locator("details.sol").count() >= 3
        for i in range(quizzes.count()):
            assert quizzes.nth(i).locator("ol.opts button").count() >= 2
        # every .math span was typeset by KaTeX (no raw TeX left behind)
        raw = page.evaluate("[...document.querySelectorAll('span.math')].filter(s => !s.querySelector('.katex')).length")
        assert raw == 0, f"{raw} math spans not rendered"

    # internal links resolve to built files
    hrefs = page.eval_on_selector_all("a[href]", "els => els.map(e => e.href)")
    for h in hrefs:
        if h.startswith(server) and "#" not in h:
            rel = h[len(server):]
            assert (DOCS / rel).exists(), f"broken link {rel} on {page_path}"
    page.close()


def test_quiz_marks_answers(server, browser):
    page = browser.new_page()
    page.add_init_script("localStorage.setItem('course_auth','granted')")
    page.goto(server + UNIT1[1] + "index.html")
    q = page.locator(".quiz").first          # Lecture 1.2, Q1: correct answer is B
    q.locator("ol.opts button").nth(0).click()
    assert "wrong" in q.locator("ol.opts button").nth(0).get_attribute("class")
    q.locator("ol.opts button").nth(1).click()
    assert "right" in q.locator("ol.opts button").nth(1).get_attribute("class")
    page.close()
