"""Exercise the public Gaming Passport interface with synthetic local evidence.

Requires Python Playwright and Chromium. Set BASE_URL to the deployed /gaming/
or a local static equivalent. Set CHROMIUM_PATH when using a system browser.
"""
import hashlib
import json
import os
import shutil
import struct
import tempfile
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

URL = os.getenv("BASE_URL", "http://127.0.0.1:8367/gaming/")
WIDTHS = [375, 768, 1440]


def file(page, selector, filename, data, mime):
    page.locator(selector).set_input_files({"name": filename, "mimeType": mime, "buffer": data})


def open_add(page, mode):
    page.locator("#add").click()
    page.locator('[data-mode="' + mode + '"]').click()


def accept(page, button):
    page.get_by_role("button", name=button, exact=True).click()
    expect(page.locator("#sheet")).not_to_be_visible()


def export(page):
    with page.expect_download() as dl:
        page.locator("#export").click()
    return json.loads(Path(dl.value.path()).read_bytes())


def restore(page, payload, expect_error=False):
    page.locator("#import").click()
    file(page, "#passport-file", "session.json", json.dumps(payload).encode(), "application/json")
    page.get_by_role("button", name="Merge entries").click()
    if expect_error:
        expect(page.locator("#sheet-status")).not_to_be_empty()
        page.locator("#close").click()
    else:
        expect(page.locator("#sheet")).not_to_be_visible()


def review(page, index, message):
    page.locator(".entry").filter(has_text="Replay moment " + str(index)).get_by_role("button", name="Review").click()
    page.locator("#lane").select_option("timing")
    page.locator("#action").fill(message)
    page.locator("#next").fill("Start at the first visible cue.")
    accept(page, "Save practice review")


def main():
    with sync_playwright() as p, tempfile.TemporaryDirectory() as temp:
        args = {"args": ["--no-sandbox"]}
        exe = os.getenv("CHROMIUM_PATH") or shutil.which("chromium")
        if exe:
            args["executable_path"] = exe
        if os.getenv("BROWSER_PROXY"):
            args["proxy"] = {"server": os.environ["BROWSER_PROXY"]}
        browser = p.chromium.launch(**args)
        ctx = browser.new_context(accept_downloads=True, ignore_https_errors=bool(os.getenv("BROWSER_PROXY")))
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        screenshots = os.getenv("SCREENSHOT_DIR")
        for width in WIDTHS:
            page.set_viewport_size({"width": width, "height": 960})
            page.goto(URL)
            expect(page.locator("#tree-root")).to_be_visible()
            expect(page.locator("#export")).to_be_disabled()
            expect(page.get_by_role("link", name="Play a practice quest", exact=False)).to_have_attribute("target", "_blank")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
            if screenshots:
                Path(screenshots).mkdir(parents=True, exist_ok=True)
                page.screenshot(path=str(Path(screenshots) / f"gaming-passport-{width}.png"), full_page=True)
        requests = []
        page.on("request", lambda req: requests.append(req.url))
        body = struct.pack("<IIH", 12, 1, 0) + struct.pack("<IHHH", 27, 0, 0, 0) + bytes(28)
        save = b"TESV_SAVEGAME" + struct.pack("<I", len(body)) + body
        open_add(page, "file")
        file(page, "#file", "synthetic.ess", save, "application/octet-stream")
        accept(page, "Import evidence")
        expect(page.locator("#n-milestones")).to_have_text("1")
        steam = {"playerstats": {"steamID": "private-fixture-id", "success": True, "gameName": "Synthetic game", "achievements": [{"apiname": "FIRST", "name": "First climb", "achieved": 1, "unlocktime": 1}, {"apiname": "LOCKED", "achieved": 0}]}}
        for _ in range(2):
            open_add(page, "file")
            page.locator("#format").select_option("steam")
            file(page, "#file", "achievements.json", json.dumps(steam).encode(), "application/json")
            accept(page, "Import evidence")
        expect(page.locator("#n-milestones")).to_have_text("2")
        open_add(page, "file")
        page.locator("#format").select_option("log")
        file(page, "#file", "game.log", b"STARLIGHT_SKILL_V1|smithing|42.000000\n", "text/plain")
        accept(page, "Import evidence")
        open_add(page, "manual")
        page.locator("#platform").select_option("quest")
        page.locator("#game").fill("Test court")
        page.locator("#summary").fill("Completed an arena")
        accept(page, "Record milestone")
        cap = b"owned synthetic screenshot"
        open_add(page, "clip")
        page.locator("#media").select_option("image")
        page.locator("#platform").select_option("playstation")
        page.locator("#game").fill("Test court")
        page.locator("#summary").fill("Trophy screen")
        file(page, "#media-file", "private-screenshot.png", cap, "image/png")
        page.locator(".confirm input").check()
        accept(page, "Add capture")
        page.get_by_role("button", name="Check file").click()
        file(page, "#verify-file", "alternate.png", cap+b"edited", "image/png")
        page.get_by_role("button", name="Check fingerprint").click()
        expect(page.locator("#sheet-status")).to_contain_text("does not match")
        file(page, "#verify-file", "renamed.png", cap, "image/png")
        accept(page, "Check fingerprint")
        for index in (1, 2):
            open_add(page, "clip")
            page.locator("#media").select_option("video" if index==2 else "link")
            page.locator("#platform").select_option("xbox")
            page.locator("#game").fill("Test court")
            page.locator("#summary").fill("Replay moment "+str(index))
            if index==1:
                page.locator("#url").fill("https://clips.twitch.tv/example")
            else:
                file(page, "#media-file", "private-video.mp4", b"synthetic video bytes", "video/mp4")
            page.locator("#start").fill("0:01")
            page.locator("#end").fill("0:03")
            page.locator(".confirm input").check()
            accept(page, "Add capture")
            review(page,index, "Pressed after cue " +str(index))
        page.locator("#tree-timing").click()
        page.locator("#compare").click()
        expect(page.locator("#comparison")).to_contain_text("Pressed after cue 1")
        expect(page.locator("#comparison")).to_contain_text("Pressed after cue 2")
        page.locator("#close").click()
        packet = export(page)
        assert len(packet["observations"]) == 7 and len(packet["reviews"]) == 2
        payload=json.dumps(packet)
        assert hashlib.sha256(cap).hexdigest() in payload
        assert all(token not in payload for token in ("private-fixture-id","private-screenshot","private-video","owned synthetic screenshot","LOCKED"))
        restore(page, packet)
        conflicting=json.loads(payload)
        conflicting["reviews"][0]["action"]="Different observation"
        restore(page, conflicting, expect_error=True)
        assert export(page)==packet
        assert not page.evaluate("localStorage.getItem('starlight.play.journal.v1')")
        assert not requests, requests
        page.locator("#save").click()
        page.reload()
        expect(page.locator("#n-milestones")).to_have_text("5")
        expect(page.locator("#n-clips")).to_have_text("2")
        expect(page.locator("#n-reviews")).to_have_text("2")
        page.locator("#erase").click()
        accept(page, "Clear all local entries")
        page.reload()
        expect(page.locator("#n-milestones")).to_have_text("0")
        restore(page,packet)
        assert export(page)==packet
        assert not errors, errors
        browser.close()
        print(json.dumps({"result":"passed","widths":WIDTHS,"observations":7,"reviews":2,"fileProcessingRequests":0,"tested":["native save header","Steam unlocked-only import and replay","marked Papyrus import","manual quest milestone","private screenshot and video hashes","changed file rejection","clip link and timecodes","two-review comparison","conflict rollback","portable JSON round-trip","explicit save, reload and erase"]}))


if __name__ == "__main__":
    main()
