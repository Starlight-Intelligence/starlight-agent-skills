"""Exercise Bellwater's two recipes with touch input. Saved coordinates are read-only observations."""
import math

SAVE = "nexus.bellwater.field-run.v1"

def observe(page):
    return page.evaluate("(key) => JSON.parse(localStorage.getItem(key) || '{}')", SAVE)

def hold(page, context, direction, milliseconds):
    button = page.get_by_role("button", name=f"Move {direction}", exact=True)
    button.scroll_into_view_if_needed()
    box = button.bounding_box()
    pointer = {"x": box["x"] + box["width"] / 2, "y": box["y"] + box["height"] / 2, "id": 0}
    protocol = context.new_cdp_session(page)
    try:
        protocol.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [pointer]})
        page.wait_for_timeout(milliseconds)
        protocol.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    finally:
        protocol.detach()

def move_to(page, context, target_x, target_y):
    # The simulation moves at 88 map units/sec and flushes its user-held checkpoint every 0.6s.
    for axis, target, positive, negative in [("x", target_x, "east", "west"), ("y", target_y, "south", "north")]:
        for _ in range(8):
            hero = observe(page).get("hero", {"x": 78, "y": 323})
            delta = target - hero[axis]
            if abs(delta) < 4:
                break
            duration = max(45, min(1500, round(abs(delta) * 1000 / 88)))
            hold(page, context, positive if delta > 0 else negative, duration)
            page.wait_for_timeout(750)
        else:
            raise AssertionError(f"Could not reach {axis}={target}. Saved position: {hero}")

def act(page, name):
    page.locator("#" + name).tap()
    page.wait_for_timeout(400)

def encounter(page, until, use_tool):
    for _ in range(24):
        if until in page.locator("#objective").inner_text().lower():
            return
        cue = page.locator("#threat").inner_text().lower()
        if "open" in cue:
            charged = use_tool and page.locator("#interact").is_enabled()
            act(page, "interact" if charged else "pulse")
        else:
            act(page, "brace")
    raise AssertionError(f"Encounter stalled: {page.locator('#status').inner_text()}")

def play(page, context, profile_url, recipe, artifacts):
    game_url = profile_url + "expedition/"
    page.goto(game_url, wait_until="domcontentloaded")
    page.locator("#world").wait_for()
    move_to(page, context, 142, 293)
    act(page, "interact")
    encounter(page, "core", False)
    move_to(page, context, 142, 277)
    act(page, "interact")
    assert observe(page)["collected"]
    move_to(page, context, 190, 301)
    act(page, "interact")
    page.locator(f'button[data-craft="{recipe}"]').tap()
    expected = "Tide fork" if recipe == "fork" else "Sounding cuff"
    page.locator("#cargo").get_by_text(expected, exact=True).wait_for()
    page.reload(wait_until="domcontentloaded")
    page.locator("#cargo").get_by_text(expected, exact=True).wait_for()
    move_to(page, context, 200, 258)
    page.locator("#threat").get_by_text("Bill lifted", exact=False).wait_for()
    page.screenshot(path=artifacts / f"{recipe}-heron.png")
    act(page, "brace")
    page.locator("#objective").get_by_text("ribbon skate", exact=False).wait_for()
    page.reload(wait_until="domcontentloaded")
    page.locator("#objective").get_by_text("ribbon skate", exact=False).wait_for()
    move_to(page, context, 140, 188)
    page.screenshot(path=artifacts / f"{recipe}-skate.png")
    act(page, "pulse")
    page.locator("#objective").get_by_text("Bellmantle", exact=False).wait_for()
    move_to(page, context, 158, 143)
    page.screenshot(path=artifacts / f"{recipe}-bellmantle.png")
    encounter(page, "sluice wheel", recipe == "fork")
    move_to(page, context, 158, 60)
    act(page, "interact")
    assert "recorded" in page.locator("#objective").inner_text().lower()
    for _ in range(2):
        page.goto(game_url, wait_until="domcontentloaded")
        page.locator("#interact").get_by_text("Open field passport", exact=True).wait_for()
        act(page, "interact")
        page.wait_for_url(profile_url)
        page.locator('[data-panel="achievements"]').tap()
        receipt = page.locator("#detail").get_by_role("button", name="Bellwater expedition complete", exact=False)
        assert receipt.count() == 1
        receipt.tap()
        assert "local" in page.locator("#detail").inner_text().lower() or "device" in page.locator("#detail").inner_text().lower()
        page.keyboard.press("Escape")
