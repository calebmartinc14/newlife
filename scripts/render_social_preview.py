"""Render the editable sharing SVG to PNG using the optional Playwright tooling."""

from pathlib import Path

from playwright.sync_api import sync_playwright


def main():
    assets = Path(__file__).resolve().parents[1] / "dist" / "assets"
    source = assets / "social-preview.svg"
    output = assets / "social-preview.png"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page(viewport={"width": 1200, "height": 630}, device_scale_factor=1)
        page.goto(source.as_uri())
        page.evaluate("document.fonts.ready")
        page.screenshot(path=str(output), animations="disabled")
        browser.close()
    print(f"Rendered {output.name}: 1200 x 630")


if __name__ == "__main__":
    main()
