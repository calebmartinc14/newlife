"""Exercise progressive enhancement and deck interactions in Chromium.

Optional tooling: pip install playwright==1.65.2
Then: python -m playwright install chromium
Run: python scripts/check_browser.py [--screenshots EXISTING_DIRECTORY]
"""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
SLIDE_COUNT = 10


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def no_overflow(page):
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "Horizontal overflow"


def settle_layout(page):
    page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")


def check_photo_frame(figure, ratio=1.5):
    image = figure.locator("img")
    box = image.bounding_box()
    caption = figure.locator("figcaption").bounding_box()
    frame = figure.bounding_box()
    assert abs(box["width"] / box["height"] - ratio) < 0.015, "Photo aspect ratio changed"
    assert image.evaluate("image => getComputedStyle(image).objectFit === 'contain'"), "Photo is cropped"
    assert caption["y"] >= box["y"] + box["height"] - 1, "Caption overlaps its photo"
    assert caption["y"] + caption["height"] <= frame["y"] + frame["height"] + 1, "Caption is clipped"


def check_fallback(browser, url, *, javascript=True, blocked=None):
    context = browser.new_context(
        java_script_enabled=javascript, viewport={"width": 375, "height": 812}, reduced_motion="reduce",
    )
    context.route("https://fonts.**/*", lambda route: route.abort())
    if blocked:
        context.route(f"**/{blocked}", lambda route: route.abort())
    page = context.new_page()
    page.goto(url)
    expect(page.locator("h1")).to_be_visible()
    assert page.locator("[data-reveal]").evaluate_all(
        "elements => elements.every(el => getComputedStyle(el).opacity === '1')"
    )
    if not javascript or blocked == "presentation.js":
        assert page.locator("[data-present]:visible, [data-overview]:visible").count() == 0
    if not javascript or blocked == "site.js":
        expect(page.locator("#navlinks")).to_be_visible()
        expect(page.locator("#menu")).to_be_hidden()
        for link in page.locator("#navlinks a").all():
            expect(link).to_be_visible()
    no_overflow(page)
    context.close()
    print(f"PASS: fallback (JavaScript={javascript}, blocked={blocked})")


def check_interactions(browser, url, screenshots):
    context = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
    context.route("https://fonts.**/*", lambda route: route.abort())
    page = context.new_page()
    errors = []
    requests = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda response: errors.append(f"HTTP {response.status}: {response.url}")
            if response.url.startswith(url) and response.status >= 400 else None)
    page.on("request", lambda request: requests.append(request.url))
    page.goto(url)
    expect(page.locator("[data-present]").first).to_be_visible()
    assert page.locator("#deck-stage img").count() == 0, "Deck images loaded before opening"
    page.keyboard.press("Tab")
    expect(page.locator(".skip-link")).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.locator("main")).to_be_focused()

    for image in page.locator("main .photo-visual img").all():
        image.scroll_into_view_if_needed()
        expect(image).to_have_js_property("complete", True)
        assert image.evaluate("image => image.naturalWidth > 0 && image.currentSrc.endsWith('.webp')")
    preview_files = {"hand-preview.png", "hand-separated.png", "forearm-preview.png"}
    assert all(request.rsplit("/", 1)[-1] in preview_files
               for request in requests if request.endswith(".png")), "Unexpected PNG transfer"
    assert not any(request.endswith("-model.json") for request in requests), "3D mesh loaded before opening"
    for diagram in page.locator("#producto .concept-visual img").all():
        diagram.scroll_into_view_if_needed()
        expect(diagram).to_have_js_property("naturalWidth", 720)
    page.locator('.actions a[href="#guion"]').click()
    expect(page.locator("#guion-title")).to_be_in_viewport()
    question = page.locator("#guion summary").first
    question.focus()
    page.keyboard.press("Enter")
    expect(page.locator("#guion details[open] p")).to_be_visible()
    page.keyboard.press("Enter")
    expect(page.locator("#guion details[open]")).to_have_count(0)

    for width, height in ((1440, 900), (1280, 720), (1024, 768), (768, 1024), (375, 812), (320, 640)):
        page.set_viewport_size({"width": width, "height": height})
        settle_layout(page)
        page.evaluate("scrollTo(0, 0)")
        no_overflow(page)
        assert page.locator("header").bounding_box()["height"] <= 80, "Header controls wrapped"
        if width <= 1100:
            page.locator("#menu").click()
            for link in page.locator("#navlinks a").all():
                expect(link).to_be_visible()
            page.keyboard.press("Escape")
            expect(page.locator("#menu")).to_be_focused()
            expect(page.locator("#navlinks")).to_be_hidden()
            page.locator("#menu").click()
            page.locator('#navlinks a[href="#proceso"]').click()
            expect(page.locator('#navlinks a[href="#proceso"]')).to_have_attribute("aria-current", "location")
            expect(page.locator("#navlinks")).to_be_hidden()
        for i, figure in enumerate(page.locator("main .photo-visual").all()):
            figure.scroll_into_view_if_needed()
            check_photo_frame(figure)
            if screenshots and width in (1440, 375):
                figure.screenshot(path=str(screenshots / f"newlife-photo-{width}-{i}.png"))
        if screenshots and width in (1440, 375):
            page.evaluate("scrollTo(0, 0)")
            page.screenshot(path=str(screenshots / f"newlife-{width}.png"))
        print(f"PASS: page layout and navigation at {width}x{height}")

    page.set_viewport_size({"width": 1440, "height": 900})
    for launcher in page.locator("[data-present]").all():
        launcher.click()
        expect(page.locator("#presentation")).to_be_visible()
        expect(page.locator("#deck-exit")).to_be_focused()
        assert page.locator("main").evaluate("element => element.inert")
        page.keyboard.press("Escape")
        expect(page.locator("#presentation")).to_be_hidden()
        expect(launcher).to_be_focused()

    page.locator("[data-present]").first.click()
    page.locator("#deck-next").click()
    expect(page.locator("#deck-select")).to_have_value("1")
    page.keyboard.press("ArrowRight")
    expect(page.locator("#deck-select")).to_have_value("2")
    page.keyboard.press("End")
    expect(page.locator("#deck-select")).to_have_value(str(SLIDE_COUNT - 1))
    expect(page.locator("#deck-next")).to_be_disabled()
    page.locator("#deck-exit").focus()
    page.keyboard.press("Home")
    expect(page.locator("#deck-select")).to_have_value("0")
    expect(page.locator("#deck-prev")).to_be_disabled()
    page.locator("#deck-fullscreen").focus()
    page.keyboard.press("Shift+Tab")
    expect(page.locator("#deck-next")).to_be_focused()
    page.keyboard.press("Tab")
    expect(page.locator("#deck-fullscreen")).to_be_focused()

    page.locator("#deck-fullscreen").click()
    page.wait_for_function("document.fullscreenElement?.id === 'presentation'")
    page.locator("#deck-fullscreen").click()
    page.wait_for_function("document.fullscreenElement === null")

    page.locator("#deck-overview-toggle").click()
    expect(page.locator("#deck-overview")).to_be_visible()
    expect(page.locator("#overview-title")).to_be_focused()
    expect(page.locator("#deck-select")).to_be_disabled()
    expect(page.locator("#deck-navigation")).to_be_hidden()
    expect(page.locator(".overview-card")).to_have_count(SLIDE_COUNT)
    expect(page.locator(".overview-card img")).to_have_count(5)
    cards = page.locator(".overview-card")
    cards.first.focus()
    page.keyboard.press("ArrowRight")
    expect(cards.nth(1)).to_be_focused()
    page.keyboard.press("End")
    expect(cards.last).to_be_focused()
    page.keyboard.press("Home")
    expect(cards.first).to_be_focused()
    cards.nth(2).click()
    expect(page.locator("#deck-overview")).to_be_hidden()
    expect(page.locator("#deck-select")).to_have_value("2")
    expect(page.locator("#slide-3 h2")).to_be_focused()
    page.locator("#deck-overview-toggle").click()
    page.keyboard.press("Escape")
    expect(page.locator("#deck-overview")).to_be_hidden()
    expect(page.locator("#deck-overview-toggle")).to_be_focused()
    expect(page.locator("#deck-select")).to_have_value("2")
    print("PASS: overview thumbnails, card selection, keyboard navigation, and Escape return")

    for width, height in ((1440, 900), (1280, 720), (1024, 768), (844, 390), (375, 812), (320, 640)):
        page.set_viewport_size({"width": width, "height": height})
        settle_layout(page)
        for i in range(SLIDE_COUNT):
            page.locator("#deck-select").select_option(str(i))
            if i == 3:
                expect(page.locator("#slide-4 canvas")).to_be_visible()
            settle_layout(page)
            slide = page.locator(f"#slide-{i + 1}")
            expect(slide).to_be_visible()
            assert slide.evaluate("element => element.scrollWidth <= element.clientWidth"), f"Slide {i + 1} overflows"
            if width >= 1024:
                assert slide.evaluate("el => el.scrollHeight <= el.clientHeight + 1"), f"Slide {i + 1} requires scrolling at {width}x{height}"
            assert slide.locator(".slide-kicker").evaluate(
                "element => element.getBoundingClientRect().top >= element.closest('.deck-slide').getBoundingClientRect().top"
            ), f"Slide {i + 1} starts above its scroll area"
            expect(page.locator("#deck-source")).to_be_visible()
            if slide.locator(".slide-figure img").count():
                image = slide.locator(".slide-figure img")
                if width <= 800 and height >= 640:
                    image_box = image.bounding_box()
                    slide_box = slide.bounding_box()
                    title_box = slide.locator("h2").bounding_box()
                    intro_box = slide.locator(".slide-intro").bounding_box()
                    assert image_box["y"] >= title_box["y"] + title_box["height"], "Photo precedes its heading"
                    assert image_box["y"] + image_box["height"] <= slide_box["y"] + slide_box["height"], "Photo is below the initial viewport"
                    assert image_box["y"] < intro_box["y"], "Photo is buried below slide text"
                image.scroll_into_view_if_needed()
                expect(image).to_have_js_property("complete", True)
                extension = ".png" if i == 0 else ".webp"
                assert image.evaluate("(el, ext) => el.naturalWidth > 0 && el.currentSrc.endsWith(ext)", extension)
                check_photo_frame(slide.locator("figure"), ratio=4 / 3 if i == 0 else 1.5)
            if i == 4:
                for figure, (photo_width, photo_height) in zip(
                    slide.locator(".demo-photo-gallery figure").all(), ((980, 560), (1200, 1600)), strict=True,
                ):
                    expect(figure.locator("img")).to_have_js_property("naturalWidth", photo_width)
                    expect(figure.locator("img")).to_have_js_property("naturalHeight", photo_height)
                    check_photo_frame(figure, ratio=photo_width / photo_height)
        page.locator("#deck-overview-toggle").click()
        overview = page.locator("#deck-overview")
        assert overview.evaluate("element => element.scrollWidth <= element.clientWidth"), "Overview overflows"
        expect(page.locator('.overview-card[aria-current="step"]')).to_have_attribute("data-slide-index", str(SLIDE_COUNT - 1))
        for image in page.locator(".overview-card img").all():
            image.scroll_into_view_if_needed()
            expect(image).to_have_js_property("complete", True)
            assert image.evaluate("el => el.naturalWidth > 0")
            box = image.bounding_box()
            assert abs(box["width"] / box["height"] - 1.5) < 0.015, "Thumbnail is cropped"
        if screenshots and width in (1440, 375):
            overview.evaluate("element => element.scrollTop = 0")
            settle_layout(page)
            page.screenshot(path=str(screenshots / f"newlife-overview-{width}.png"))
        first_control = page.locator("#deck-fullscreen")
        first_control.focus()
        page.keyboard.press("Shift+Tab")
        expect(page.locator("#deck-overview-toggle")).to_be_focused()
        page.keyboard.press("Tab")
        expect(first_control).to_be_focused()
        page.locator("#deck-overview-toggle").click()
        no_overflow(page)
        print(f"PASS: all {SLIDE_COUNT} slides at {width}x{height}")

    if screenshots:
        page.locator("#deck-select").select_option("0")
        page.screenshot(path=str(screenshots / "newlife-slide-mobile.png"))
    page.locator("#deck-select").select_option("4")
    page.locator("#deck-source").click()
    expect(page.locator("#referencias-3d")).to_be_focused()
    page.locator("[data-present]").first.click()
    page.locator("#deck-select").select_option("5")
    page.locator("#deck-source").click()
    expect(page.locator("#presentation")).to_be_hidden()
    expect(page.locator("#proceso")).to_be_focused()
    assert not page.locator("main").evaluate("element => element.inert")

    # Touch-style gestures exercise the same handler as a horizontal swipe.
    page.locator("[data-present]").first.click()
    expect(page.locator("#deck-select")).to_have_value("0")
    page.locator("#deck-stage").evaluate("""element => {
        const touch = (x, y) => new Touch({ identifier: 1, target: element, clientX: x, clientY: y });
        element.dispatchEvent(new TouchEvent('touchstart', { changedTouches: [touch(250, 150)] }));
        element.dispatchEvent(new TouchEvent('touchend', { changedTouches: [touch(100, 155)] }));
    }""")
    expect(page.locator("#deck-select")).to_have_value("1")
    page.keyboard.press("Escape")
    page.locator("[data-overview]").click()
    expect(page.locator("#deck-overview")).to_be_visible()
    page.keyboard.press("Escape")
    expect(page.locator("#presentation")).to_be_visible()
    expect(page.locator("#deck-overview")).to_be_hidden()
    page.keyboard.press("Escape")
    expect(page.locator("[data-overview]")).to_be_focused()
    assert not errors, errors
    context.close()
    print("PASS: launchers, keyboard, focus trap/restoration, fullscreen, section return, and swipe handler")

    # With animations enabled, the page still reveals normally.
    context = browser.new_context(reduced_motion="no-preference")
    context.route("https://fonts.**/*", lambda route: route.abort())
    page = context.new_page()
    page.goto(url)
    page.wait_for_function("getComputedStyle(document.querySelector('[data-reveal]')).opacity === '1'")
    expect(page.locator("h1")).to_be_visible()
    context.close()
    print("PASS: normal-motion reveal")


def check_viewer(browser, url, screenshots):
    retain_pixels = """(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, options) {
        if (type === 'webgl') options = {...options, preserveDrawingBuffer: true};
        return getContext.call(this, type, options);
      };
    })()"""
    context = browser.new_context(viewport={"width": 1280, "height": 720}, reduced_motion="reduce")
    context.add_init_script(retain_pixels)
    context.route("https://fonts.**/*", lambda route: route.abort())
    page = context.new_page()
    page.goto(url)
    page.locator("#demo .viewer-load").click()
    expect(page.locator("#demo canvas")).to_be_focused()
    page.locator("[data-present]").first.click()
    page.locator("#deck-select").select_option("3")
    demo = page.locator("#slide-4")
    canvas = demo.locator("canvas")
    expect(canvas).to_be_visible()
    expect(demo.locator(".viewer-preview")).to_be_hidden()
    settle_layout(page)
    if screenshots:
        page.screenshot(path=str(screenshots / "newlife-demo-desktop.png"))
    pixels = lambda: canvas.evaluate("el => el.toDataURL()")
    start = pixels()
    settle_layout(page)
    assert pixels() == start, "Demo rotates without being started"
    assert canvas.evaluate("""el => {
      const gl = el.getContext('webgl');
      const pixels = new Uint8Array(el.width * el.height * 4);
      gl.readPixels(0, 0, el.width, el.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      return pixels.some((channel, i) => i % 4 === 3 && channel > 0);
    }"""), "WebGL rendered an empty model"
    box = canvas.bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + 140, y + 42, steps=5)
    page.mouse.up()
    rotated = pixels()
    assert rotated != start, "Dragging did not rotate the mesh"
    page.mouse.wheel(0, -220)
    page.wait_for_function("previous => document.querySelector('#slide-4 canvas').toDataURL() !== previous", arg=rotated)
    zoomed = pixels()
    page.keyboard.press("ArrowDown")
    assert pixels() != zoomed, "Focused canvas did not tilt"
    expect(page.locator("#deck-select")).to_have_value("3")
    demo.get_by_role("button", name="Restablecer vista").click()
    assert pixels() == start, "Reset did not restore the initial view"
    spin = demo.get_by_role("button", name="Girar automáticamente")
    spin.click()
    expect(spin).to_have_attribute("aria-pressed", "true")
    page.wait_for_function("previous => document.querySelector('#slide-4 canvas').toDataURL() !== previous", arg=start)
    demo.get_by_role("button", name="Pausar").click()
    stopped = pixels()
    settle_layout(page)
    assert pixels() == stopped, "Pause did not stop rotation"
    spin.click()
    expect(spin).to_have_attribute("aria-pressed", "true")
    spin.click()
    expect(spin).to_have_attribute("aria-pressed", "false")
    spin.click()
    page.locator("#deck-next").click()
    page.locator("#deck-prev").click()
    expect(spin).to_have_attribute("aria-pressed", "false")
    hand = pixels()
    demo.get_by_role("button", name="Separar soporte").click()
    separated = pixels()
    assert separated != hand, "Cuff did not separate from the hand"
    demo.get_by_role("button", name="v02 · Más holgura").click()
    expect(demo.get_by_role("button", name="v02 · Más holgura")).to_have_attribute("aria-pressed", "true")
    assert pixels() not in (hand, separated), "Cuff revision did not render"
    demo.get_by_role("button", name="B · Antebrazo AF-01").click()
    expect(canvas).to_be_visible()
    expect(canvas).to_have_attribute("aria-label", "Modelo 3D: Antebrazo AF-01")
    forearm = pixels()
    assert forearm != hand, "Catalog selector did not load the forearm"
    demo.get_by_role("button", name="Separar módulo").click()
    exploded = pixels()
    assert exploded != forearm, "Forearm module did not separate"
    demo.get_by_role("button", name="Colocar recambio").click()
    assert pixels() not in (forearm, exploded), "Forearm replacement did not render"
    demo.get_by_role("button", name="AF-01 · Montado").click()
    assert pixels() == forearm, "Returning to the assembled forearm did not restore the mesh"
    if screenshots:
        page.screenshot(path=str(screenshots / "newlife-forearm-desktop.png"))
    canvas.focus()
    page.keyboard.press("Escape")
    expect(page.locator("#presentation")).to_be_hidden()
    context.close()

    context = browser.new_context(viewport={"width": 375, "height": 812}, is_mobile=True, has_touch=True, reduced_motion="reduce")
    context.add_init_script(retain_pixels)
    context.route("https://fonts.**/*", lambda route: route.abort())
    page = context.new_page()
    page.goto(url)
    page.locator("[data-present]").first.tap()
    page.locator("#deck-select").select_option("3")
    canvas = page.locator("#slide-4 canvas")
    expect(canvas).to_be_visible()
    expect(page.get_by_role("button", name="v02 · Más holgura")).to_be_in_viewport(ratio=1)
    settle_layout(page)
    if screenshots:
        page.screenshot(path=str(screenshots / "newlife-demo-mobile.png"))
    box = canvas.bounding_box()
    x, y = int(box["x"] + box["width"] / 2), int(box["y"] + box["height"] / 2)
    cdp = context.new_cdp_session(page)
    touch = lambda kind, points: cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})
    start = pixels()
    touch("touchStart", [{"x": x - 55, "y": y, "id": 1}])
    touch("touchMove", [{"x": x + 55, "y": y + 16, "id": 1}])
    touch("touchEnd", [])
    rotated = pixels()
    assert rotated != start, "Touch drag did not rotate the mesh"
    touch("touchStart", [{"x": x - 20, "y": y, "id": 1}, {"x": x + 20, "y": y, "id": 2}])
    touch("touchMove", [{"x": x - 52, "y": y, "id": 1}, {"x": x + 52, "y": y, "id": 2}])
    touch("touchEnd", [])
    assert pixels() != rotated, "Pinch did not zoom the mesh"
    expect(page.locator("#deck-select")).to_have_value("3")
    no_overflow(page)
    context.close()
    print("PASS: both 3D workflows, mouse, touch drag, pinch, keyboard, rotation, pause, reset, and deck isolation")

    for blocked in ("hand-model.json", "forearm-model.json", "hand-viewer.js", "webgl"):
        context = browser.new_context()
        if blocked == "webgl":
            context.add_init_script("HTMLCanvasElement.prototype.getContext = () => null")
        else:
            context.route(f"**/{blocked}", lambda route: route.abort())
        page = context.new_page()
        page.goto(url)
        page.locator("[data-present]").first.click()
        page.locator("#deck-select").select_option("3")
        if blocked == "forearm-model.json":
            page.get_by_role("button", name="B · Antebrazo AF-01").click()
        fallback = page.locator("#slide-4 .viewer-preview img").first
        expect(fallback).to_be_visible()
        expect(fallback).to_have_js_property("naturalWidth", 720)
        expect(page.locator("#slide-4 .viewer-status")).to_contain_text("Usa la imagen")
        page.locator("#deck-next").click()
        expect(page.locator("#deck-select")).to_have_value("4")
        context.close()
    print("PASS: 3D slide fallbacks for both meshes, the viewer script, and WebGL")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    if args.screenshots and not args.screenshots.is_dir():
        parser.error("--screenshots must be an existing directory")
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT)))
    thread = Thread(target=server.serve_forever, daemon=True)
    thread.start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(args=["--enable-unsafe-swiftshader"])
            url = f"http://127.0.0.1:{server.server_port}/dist/"
            check_fallback(browser, url, javascript=False)
            check_fallback(browser, url, blocked="presentation.js")
            check_fallback(browser, url, blocked="site.js")
            check_interactions(browser, url, args.screenshots)
            check_viewer(browser, url, args.screenshots)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        thread.join()


if __name__ == "__main__":
    main()
