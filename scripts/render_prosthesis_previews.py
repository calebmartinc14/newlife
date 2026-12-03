"""Render the static hand and forearm previews with the production WebGL viewer."""
import base64
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread

from playwright.sync_api import sync_playwright

from check_browser import QuietHandler, ROOT


def main():
    assets = ROOT / "dist" / "assets"
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(ROOT / "dist")))
    Thread(target=server.serve_forever, daemon=True).start()
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(args=["--enable-unsafe-swiftshader"])
            page = browser.new_page(viewport={"width": 1280, "height": 1080}, reduced_motion="reduce")
            # Keep GPU pixels available for PNG readback in this maintenance tool.
            page.add_init_script("""(() => {
              const getContext = HTMLCanvasElement.prototype.getContext;
              HTMLCanvasElement.prototype.getContext = function(type, options) {
                if (type === 'webgl') options = {...options, preserveDrawingBuffer: true};
                return getContext.call(this, type, options);
              };
            })()""")
            page.route("https://fonts.**/*", lambda route: route.abort())
            page.goto(f"http://127.0.0.1:{server.server_port}/")
            page.locator("[data-present]").first.click()
            page.locator("#deck-select").select_option("3")
            page.add_style_tag(content="""
                .demo-slide .viewer-frame { border: 0; width: 720px; height: 540px; flex: none; }
            """)
            for name, step, output in (
                ("hand", 0, "hand-preview"),
                ("hand", 1, "hand-separated"),
                ("forearm", 0, "forearm-preview"),
            ):
                page.locator(f"#slide-4 button[data-model={name}]").click()
                canvas = page.locator(f"#slide-4 canvas[data-model={name}]")
                canvas.wait_for(state="visible")
                page.wait_for_function("""() => {
                  const canvas = document.querySelector('#slide-4 canvas');
                  return canvas.width === 720 && canvas.height === 540;
                }""")
                page.locator(f'#slide-4 [data-step="{step}"]').click()
                data = canvas.evaluate("canvas => canvas.toDataURL('image/png').split(',')[1]")
                (assets / f"{output}.png").write_bytes(base64.b64decode(data))
            browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
