"""Exercise an assembled Gaming Passport at the supplied base URL using Playwright and Chromium."""
import argparse
import json
import os
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import sync_playwright


def check(base_url):
    with TemporaryDirectory() as temp, sync_playwright() as driver:
        browser = driver.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or shutil.which("chromium"))
        page = browser.new_page(viewport={"width": 390, "height": 844})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.clock.install()
        page.goto(base_url.rstrip("/") + "/drill/")
        assert page.locator("#cue").inner_text() == "Ready to start"
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.clock.run_for(4000)
        assert page.locator("#cue").inner_text() == "Ready to start"
        page.get_by_role("button", name="Start quest").click()
        # Exercise the exact hide listener and assert no automatic resume or partial export.
        page.evaluate("""() => {
          Object.defineProperty(document,'hidden',{configurable:true,value:true});
          document.dispatchEvent(new Event('visibilitychange'));
        }""")
        page.clock.run_for(26000)
        assert page.locator("#cue").inner_text() == "Run interrupted"
        assert page.locator("#results").is_hidden()
        page.evaluate("""() => {
          delete document.hidden;
          document.dispatchEvent(new Event('visibilitychange'));
        }""")
        assert page.locator("#cue").inner_text() == "Run interrupted"
        page.get_by_role("button", name="Start a new run").click()
        page.get_by_role("button", name="Restart", exact=True).click()
        counts = {"go": 0, "hold": 0}
        for trial in range(6):
            assert page.locator("#position").text_content() == f"Signal {trial + 1} of 6"
            assert page.locator("#glyph").get_attribute("data-cue") == "waiting"
            for _ in range(20):
                page.clock.run_for(70)
                cue = page.locator("#glyph").get_attribute("data-cue")
                if cue != "waiting":
                    break
            assert cue in counts
            counts[cue] += 1
            # First two Go signals hit using both inputs; third omitted. First Hold false-starts.
            if cue == "go" and counts[cue] < 3:
                page.clock.run_for(90)
                if counts[cue] == 1:
                    page.keyboard.press("Space")
                else:
                    page.locator("#respond").click()
                assert "response recorded" in page.locator("#cue").inner_text()
                page.keyboard.press("Space")
            elif cue == "hold" and counts[cue] == 1:
                page.keyboard.press("Space")
            for _ in range(40):
                page.clock.run_for(70)
                if page.locator("#glyph").get_attribute("data-cue") != cue:
                    break
        assert counts == {"go": 3, "hold": 3}
        assert page.locator("#hits").inner_text() == "2 / 3"
        assert page.locator("#false-starts").inner_text() == "1 / 3"
        assert page.locator("#holds").inner_text() == "2 / 3"
        assert page.locator("#omissions").inner_text() == "1 / 3"
        assert page.locator("#latency").inner_text().endswith(" ms")
        with page.expect_download() as download:
            page.get_by_role("button", name="Export run JSON").click()
        output = Path(temp) / "result.json"
        download.value.save_as(output)
        contents = json.loads(output.read_text())
        [entry] = contents["observations"]
        assert entry["hits"] == 2 and entry["correctHolds"] == 2
        assert 0 <= entry["medianLatencyMs"] <= 2400
        assert entry["sourceKey"] == "starlight:signal-watch:1:" + entry["runId"]
        page.goto(base_url)
        for _ in range(2):
            page.get_by_role("button", name="Import passport").click()
            page.locator("#passport-file").set_input_files(output)
            page.get_by_role("button", name="Merge entries").click()
            page.locator("#sheet").wait_for(state="hidden")
            assert page.get_by_text("Signal Watch", exact=True).count() == 1
        assert not errors, errors
        browser.close()
        print("Passed mobile layout, no autoplay, interruption, explicit restart, six cues, keyboard and pointer scoring, download, import and duplicate-run checks.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("base_url", help="URL of the passport directory, including its final slash.")
    check(parser.parse_args().base_url)
