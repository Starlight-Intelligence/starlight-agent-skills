"""Exercise the published practice arena with a clean Chromium profile."""
import argparse
import hashlib
import json
import os
import tempfile
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url")
    parser.add_argument("--screenshots", type=Path)
    parser.add_argument("--check-gaming", action="store_true", help="Test the legacy sibling /gaming/ journal.")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as driver:
        directory = Path(tmp)
        launch = {"args": ["--no-sandbox"]}
        if os.environ.get("CHROMIUM_PATH"):
            launch["executable_path"] = os.environ["CHROMIUM_PATH"]
        if os.environ.get("BROWSER_PROXY"):
            launch["proxy"] = {"server": os.environ["BROWSER_PROXY"]}
        browser = driver.chromium.launch(**launch)
        context = browser.new_context(viewport={"width": 1440, "height": 960},
                                      reduced_motion="reduce", accept_downloads=True,
                                      ignore_https_errors=bool(os.getenv("BROWSER_PROXY")))
        page = context.new_page()
        errors, requests = [], []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(args.url)
        expect(page.get_by_role("button", name="Enter dungeon")).to_be_enabled()
        for width in [375, 768, 1440]:
            page.set_viewport_size({"width": width, "height": 940})
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
            if args.screenshots:
                args.screenshots.mkdir(parents=True, exist_ok=True)
                page.screenshot(path=str(args.screenshots / f"lobby-{width}.png"), full_page=True)
        assert page.get_by_role("link", name="Download the host kit").get_attribute("href") == "./downloads/starlight-practice-arena-0.1.0.zip"
        page.on("request", lambda r: requests.append((r.method, r.url)))

        def choice(value):
            page.locator(f'label.answer:has(input[value="{value}"])').click()
            page.locator("#next").click()

        def run(options, note=""):
            page.locator("#start").click()
            for index, value in enumerate(options):
                if index == 2 and note:
                    page.locator("#run-note").fill(note)
                choice(value)
            expect(page.get_by_role("heading", name="Your run")).to_be_visible()

        def read_download(button):
            with page.expect_download() as action:
                page.get_by_role("button", name=button).click()
            f = directory / (action.value.suggested_filename)
            action.value.save_as(f)
            return json.loads(f.read_text())

        def import_json(button, file, error=False):
            page.get_by_role("button", name=button).click()
            page.locator("#local-file").set_input_files({
                "name": "fixture.json", "mimeType": "application/json",
                "buffer": json.dumps(file).encode()
            })
            page.get_by_role("button", name="Verify and add" if button == "Import receipt" else "Open challenge", exact=True).click()
            if error:
                expect(page.locator("#modal-error")).not_to_be_empty()
                page.get_by_role("button", name="Close dialog").click()
            else:
                expect(page.locator("#modal")).not_to_be_visible()

        page.locator('label.mode:has(input[value="team"])').click()
        run(["desk", "concierge", "matched-pilot"], "Reviewed by a player and an agent.")
        expect(page.locator(".score-total")).to_have_text("9 / 9")
        expect(page.get_by_text("€375", exact=True)).to_be_visible()
        if args.screenshots:
            page.screenshot(path=str(args.screenshots / "result-1440.png"), full_page=True)
        with page.expect_download() as action:
            page.get_by_role("button", name="Export pilot brief").click()
        markdown = directory / action.value.suggested_filename
        action.value.save_as(markdown)
        brief = markdown.read_text()
        for expected in ["The Repair Desk","Human + AI","9 / 9","€375","Next coaching cue","Independent buyer acceptance","refunds","license scope","Optional investor diligence","Reviewed by a player and an agent."]:
            assert expected in brief, expected
        first = read_download("Export receipt")
        journal = read_download("Export to Gaming Passport")
        assert journal["schema"] == "starlight.play.v1" and len(journal["observations"]) == 1
        assert first["recordDigest"] in journal["observations"][0]["title"]
        assert first["claim"] not in json.dumps(journal)
        assert first["mode"] == "team" and first["score"]["economics"]["forecastCents"] == 37500
        import_json("Import receipt", first)
        expect(page.locator("#board-count")).to_contain_text("1 distinct run")
        damaged = json.loads(json.dumps(first))
        damaged["score"]["points"] = 1
        import_json("Import receipt", damaged, error=True)
        cases = read_download("Download this challenge")
        page.get_by_role("button", name="Replay challenge").click()
        choice("desk"); choice("bespoke")
        page.get_by_role("button", name="Previous room").click()
        page.get_by_role("button", name="Previous room").click()
        choice("riders")
        expect(page.locator('input[value="bespoke"]')).to_have_count(0)
        choice("guide")
        expect(page.locator('input[value="matched-pilot"]')).to_have_count(0)
        choice("votes")
        expect(page.locator("#board-count")).to_contain_text("2 distinct runs")
        page.get_by_role("button", name="Choose challenge").click()
        page.locator("#challenge-select").select_option(label="The Model Switch")
        expect(page.locator("#board-count")).to_have_text("No runs in this tab")
        import_json("Import receipt", first, error=True)
        page.locator('label.mode:has(input[value="agent"])').click()
        page.set_viewport_size({"width":375,"height":850})
        run(["support","paired","gated"], "Same holdout for both models.")
        expect(page.locator(".score-total")).to_have_text("9 / 9")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        second = read_download("Export receipt")
        assert second["mode"] == "agent" and second["score"]["economics"]["forecastCents"] == 31000
        import_json("Open a community challenge", cases)
        expect(page.locator("#board-count")).to_contain_text("2 distinct runs")
        first_title = cases["title"]
        cases["title"] = "Community edition"
        import_json("Open a community challenge", cases)
        expect(page.locator("#stage-title")).to_have_text("Community edition")
        import_json("Import receipt", first, error=True)
        page.locator("#challenge-select").select_option(label=first_title)
        page.get_by_role("button", name="View run").first.click()
        expect(page.locator("#modal")).to_be_visible()
        page.keyboard.press("Escape")
        expect(page.locator("#modal")).not_to_be_visible()
        assert not errors, errors
        assert not requests, requests
        evidence_requests = len(requests)
        if args.check_gaming:
            from urllib.parse import urljoin
            page.goto(urljoin(args.url, "../gaming/"))
            for _ in range(2):
                page.get_by_role("button", name="Import passport").click()
                page.locator("#passport-file").set_input_files({"name":"reported.json", "mimeType":"application/json","buffer":json.dumps(journal).encode()})
                page.get_by_role("button", name="Merge entries").click()
                expect(page.locator("#sheet")).not_to_be_visible()
                expect(page.locator("#n-milestones")).to_have_text("1")
            assert not errors, errors
        print(json.dumps({"receipts": [first["recordDigest"], second["recordDigest"]],
                          "viewports": [375,768,1440], "evidenceProcessingRequests": evidence_requests, "legacyJournalTested":args.check_gaming,
                          "passed": ["local challenge switching", "three-room team and agent runs",
                                     "branch backtracking", "portable receipts and editable pilot briefs", "duplicate and altered receipts",
                                     "score comparison", "custom community pack separation", "keyboard modal dismissal"]}))
        browser.close()

if __name__ == "__main__":
    main()
