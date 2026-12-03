"""Run optional axe-core audits and keyboard/reflow checks in Playwright browsers.

Requires Playwright and a local axe-core installation (see CONTRIBUTING.md).
This automation does not replace screen-reader or native-browser zoom testing.
"""

import argparse
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from check_browser import QuietHandler, ROOT, SLIDE_COUNT, no_overflow, settle_layout


def audit(page, axe, label, failures, reviews):
    if not page.evaluate("typeof window.axe !== 'undefined'"):
        page.add_script_tag(path=str(axe))
    settle_layout(page)
    result = page.evaluate("""async () => {
        const result = await axe.run(document, {
            runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']},
        });
        return {
            violations: result.violations.map(rule => ({
                id: rule.id, help: rule.help,
                nodes: rule.nodes.map(node => ({target: node.target, summary: node.failureSummary})),
            })),
            incomplete: result.incomplete.map(rule => ({
                id: rule.id,
                nodes: rule.nodes.map(node => ({target: node.target, summary: node.failureSummary})),
            })),
        };
    }""")
    for rule in result["violations"]:
        failure = f"{label}: {rule['id']} — {rule['help']}: {rule['nodes']}"
        failures.append(failure)
        print(f"FAIL: {failure}")
    for rule in result["incomplete"]:
        reviews.add(f"{label.split('/')[0]}: {rule['id']}")
        if label.endswith("desktop page"):
            print(f"REVIEW: {label}: {rule['id']} ({len(rule['nodes'])} nodes; see docs/ACCESSIBILITY_REVIEW.md)")
    print(f"{'FAIL' if result['violations'] else 'PASS'}: axe {label} "
          f"({len(result['violations'])} violations, {len(result['incomplete'])} manual-review rules)")


def check_browser(browser, url, axe, name, failures, reviews, screenshots):
    context = browser.new_context(viewport={"width": 1280, "height": 900}, reduced_motion="reduce")
    context.route("https://fonts.**/*", lambda route: route.abort())
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url)
    expect(page.locator("[data-present]").first).to_be_visible()
    audit(page, axe, f"{name}/desktop page", failures, reviews)
    page.locator("#demo .viewer-load").click()
    expect(page.locator("#demo canvas")).to_be_visible()
    audit(page, axe, f"{name}/page 3D viewer", failures, reviews)

    # Reflow equivalent to a 1280 CSS-pixel viewport at 400% browser zoom.
    page.set_viewport_size({"width": 320, "height": 640})
    settle_layout(page)
    no_overflow(page)
    page.locator("#menu").click()
    audit(page, axe, f"{name}/mobile menu", failures, reviews)
    page.locator('#navlinks a[href="#mercado"]').click()
    expect(page.locator("#navlinks")).to_be_hidden()
    # Navigation must not leave focus on a link that has just been hidden.
    expect(page.locator("#mercado")).to_be_focused()

    table = page.locator(".comparison-scroll")
    table.scroll_into_view_if_needed()
    table.focus()
    page.keyboard.press("ArrowRight")
    page.wait_for_function("document.querySelector('.comparison-scroll').scrollLeft > 0")
    audit(page, axe, f"{name}/mobile comparison", failures, reviews)
    if screenshots:
        table.evaluate("el => el.scrollLeft = 0")
        page.screenshot(path=str(screenshots / f"newlife-comparison-{name}.png"))

    # Text-only enlargement checks content and controls without changing device scale.
    page.add_style_tag(content="html { font-size: 200% !important; }")
    settle_layout(page)
    no_overflow(page)
    assert page.locator("main h1, main h2, main h3, main p, main .actions > *").evaluate_all("""elements =>
        elements.every(el => {
            const rect = el.getBoundingClientRect();
            return rect.left >= -1 && rect.right <= innerWidth + 1;
        })"""), "Enlarged content is clipped"
    if screenshots:
        page.evaluate("scrollTo(0, 0)")
        page.screenshot(path=str(screenshots / f"newlife-enlarged-{name}.png"))
    page.locator("#menu").click()
    settle_layout(page)
    assert page.locator("#navlinks").evaluate(
        "el => el.getBoundingClientRect().bottom <= innerHeight + 1"
    ), "Enlarged menu extends below the viewport"
    page.locator('#navlinks a[href="#cierre"]').focus()
    expect(page.locator('#navlinks a[href="#cierre"]')).to_be_in_viewport()
    page.keyboard.press("Escape")
    page.locator("[data-present]").first.click()
    for i in range(SLIDE_COUNT):
        page.locator("#deck-select").select_option(str(i))
        if i == 3:
            expect(page.locator("#slide-4 canvas")).to_be_visible()
        settle_layout(page)
        slide = page.locator(f"#slide-{i + 1}")
        assert slide.evaluate("el => el.scrollWidth <= el.clientWidth"), f"Enlarged slide {i + 1} overflows"
    page.keyboard.press("Escape")
    page.reload()
    expect(page.locator("[data-present]").first).to_be_visible()
    page.locator("[data-present]").first.click()
    audit(page, axe, f"{name}/mobile slide", failures, reviews)
    page.locator("#deck-select").select_option("3")
    expect(page.locator("#slide-4 canvas")).to_be_visible()
    audit(page, axe, f"{name}/mobile 3D slide", failures, reviews)
    page.keyboard.press("Escape")

    page.set_viewport_size({"width": 1280, "height": 900})
    settle_layout(page)
    page.locator("[data-present]").first.click()
    for i in range(SLIDE_COUNT):
        page.locator("#deck-select").select_option(str(i))
        if i == 3:
            expect(page.locator("#slide-4 canvas")).to_be_visible()
        settle_layout(page)
        audit(page, axe, f"{name}/slide {i + 1}", failures, reviews)
    page.locator("#deck-overview-toggle").click()
    expect(page.locator("#overview-title")).to_be_focused()
    audit(page, axe, f"{name}/overview", failures, reviews)
    for _ in range(24):
        page.keyboard.press("Tab")
        assert page.locator("#presentation").evaluate("el => el.contains(document.activeElement)")
    page.keyboard.press("Escape")
    page.keyboard.press("Escape")
    expect(page.locator("[data-present]").first).to_be_focused()
    assert not errors, errors
    context.close()
    print(f"PASS: {name} keyboard, comparison scrolling, reflow, and 200% text enlargement")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--axe", type=Path, required=True, help="Path to axe-core/axe.min.js")
    parser.add_argument("--browsers", nargs="+", choices=("chromium", "firefox", "webkit"), default=["chromium"])
    parser.add_argument("--screenshots", type=Path, help="Existing directory for comparison and enlarged-text captures")
    args = parser.parse_args()
    if not args.axe.is_file():
        parser.error("--axe must point to an existing axe.min.js")
    if args.screenshots and not args.screenshots.is_dir():
        parser.error("--screenshots must be an existing directory")
    failures = []
    reviews = set()
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with sync_playwright() as playwright:
            for name in args.browsers:
                options = {"args": ["--enable-unsafe-swiftshader"]} if name == "chromium" else {}
                browser = getattr(playwright, name).launch(**options)
                try:
                    check_browser(browser, f"http://127.0.0.1:{server.server_port}/dist/",
                                  args.axe.resolve(), name, failures, reviews, args.screenshots)
                finally:
                    browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join()
    for failure in failures:
        print(f"FAIL: {failure}")
    for review in sorted(reviews):
        print(f"REVIEW: {review}")
    return 1 if failures else 0


if __name__ == "__main__":
    raise SystemExit(main())
