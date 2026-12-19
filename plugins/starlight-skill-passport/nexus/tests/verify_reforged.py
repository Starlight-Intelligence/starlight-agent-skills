"""Exercise the deployed or locally exported Nexus experience without changing fixtures."""
import argparse
from pathlib import Path
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright
from expedition_journey import play

def profile_journey(page, url, artifacts):
    page.goto(url, wait_until="domcontentloaded")
    page.locator("#inspect img").evaluate("image => image.decode()")
    assert page.evaluate("document.documentElement.scrollWidth === innerWidth")
    assert page.locator(".launch").bounding_box()["y"] < page.viewport_size["height"]
    page.screenshot(path=artifacts / "character.png")
    detail = page.locator("dialog[open]")

    page.locator("#equipment").tap()
    detail.get_by_role("button", name="Survey cuff", exact=True).tap()
    detail.get_by_role("button", name="Equip Survey cuff", exact=True).tap()
    page.keyboard.press("Escape")
    assert page.locator("#equipment").evaluate("el => document.activeElement === el")
    page.reload()
    assert page.locator("#tool-name").inner_text() == "Survey cuff"

    page.locator("#guardian").tap()
    detail.get_by_role("button", name="Inspect Veloura").tap()
    assert detail.get_by_role("heading", name="Veloura", exact=True).is_visible()
    page.keyboard.press("Escape")

    page.locator('[data-panel="capabilities"]').tap()
    detail.get_by_role("combobox").select_option("engineering")
    detail.locator(".row").first.tap()
    assert "Prerequisite" in detail.inner_text()
    page.keyboard.press("Escape")

    page.locator('[data-panel="achievements"]').tap()
    assert "replay" in detail.inner_text().lower()
    page.keyboard.press("Escape")

    page.locator('[data-panel="swarm"]').tap()
    detail.locator("button.row").first.tap()
    assert detail.get_by_role("link", name="Open swarm source", exact=False).get_attribute("href").startswith("https://github.com/")
    page.keyboard.press("Escape")

    page.locator('[data-panel="gallery"]').tap()
    for _ in range(2):
        detail.get_by_role("button", name="Next", exact=False).tap()
    assert detail.get_by_role("link", name="Listen on Suno", exact=False).get_attribute("href").startswith("https://suno.com/song/")
    detail.get_by_role("button", name="Save song reference").tap()
    assert "saved" in detail.locator("#feedback").inner_text().lower()
    page.keyboard.press("Escape")
    page.locator(".launch").tap()
    page.wait_for_url(urljoin(url, "expedition/"))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", help="Profile URL ending in /nexus/reforged/")
    parser.add_argument("--chromium", help="Use a local Chromium executable; default uses Playwright Chromium.")
    parser.add_argument("--artifacts", type=Path, default=Path("reforged-evidence"))
    parser.add_argument("--recipe", choices=["fork","cuff"], default="fork")
    args = parser.parse_args()
    assert args.url.endswith("/")
    args.artifacts.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        context = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=1,
                                      has_touch=True, is_mobile=True, reduced_motion="reduce")
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda exc: errors.append(str(exc)))
        profile_journey(page, args.url, args.artifacts)
        play(page, context, args.url, args.recipe, args.artifacts)
        assert not errors, errors
        browser.close()

if __name__ == "__main__":
    main()
