"""Drive the built Nexus profile in real Chromium. BASE_URL must end in /nexus/.

Requires Playwright for Python. CHROMIUM_PATH selects an installed Chromium.
Set SITE_ROOT to serve a local export in-process. Set SCREENSHOT_DIR for PNG captures. Output JSON contains local lab timings only.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import platform
import shutil
from threading import Thread
from urllib.parse import urljoin, urlsplit

from playwright.sync_api import expect, sync_playwright


BASE = os.environ.get('BASE_URL', 'http://127.0.0.1:8388/nexus/')
WIDTHS = (320, 390, 1366)
SONG_ID = '1346ee88-26d9-4d48-9178-60d604576b27'
SONG = {'provider': 'suno', 'record': {'id': SONG_ID, 'title': 'Stay A Little',
        'status': 'complete', 'visibility': 'public', 'handle': 'frankx',
        'song_url': 'https://suno.com/song/' + SONG_ID}}


def capture(page, name):
    folder = os.getenv('SCREENSHOT_DIR')
    if folder:
        Path(folder).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(Path(folder) / (name + '.png')), animations='disabled')


def fit(page):
    actual = page.evaluate('''() => ({view: innerWidth, body: document.body.scrollWidth,
        html: document.documentElement.scrollWidth})''')
    assert max(actual['body'], actual['html']) <= actual['view'], actual


def upload(page, value):
    page.locator('#file-import').set_input_files({'name': 'selected.json',
        'mimeType': 'application/json', 'buffer': json.dumps(value).encode()})


def run():
    screenshots = os.getenv('SCREENSHOT_DIR')
    metrics = []
    journey = {}
    with sync_playwright() as p:
        binary = os.getenv('CHROMIUM_PATH') or shutil.which('chromium')
        browser = p.chromium.launch(executable_path=binary, args=['--no-sandbox'])
        version = browser.version
        for width in WIDTHS:
            ctx = browser.new_context(viewport={'width': width, 'height': 844},
                                      reduced_motion='reduce', has_touch=width < 500)
            ctx.add_init_script('''window.__nexusPaintDelays = [];
              addEventListener('click', event => {
                if (!event.target.closest('#expedition-mount button')) return;
                const start = performance.now();
                requestAnimationFrame(() => requestAnimationFrame(() =>
                    window.__nexusPaintDelays.push(performance.now() - start)));
              }, {capture:true});''')
            page = ctx.new_page()
            errors = []
            bad = []
            requests = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.on('response', lambda response: bad.append((response.status, response.url)) if response.status >= 400 else None)
            page.on('request', lambda req: requests.append(req.url))
            page.goto(BASE, wait_until='load')
            expect(page.locator('#count-artifacts')).to_have_text('0')
            fit(page)
            page.keyboard.press('Tab')
            expect(page.get_by_role('link', name='Skip to passport')).to_be_focused()
            page.keyboard.press('Enter')
            page.evaluate('scrollTo(0,0)')
            capture(page, f'starlight-{width}')
            entry = page.evaluate('''() => {const n=performance.getEntriesByType('navigation')[0];
                return {width: innerWidth, domContentLoadedMs:n.domContentLoadedEventEnd,
                      loadMs:n.loadEventEnd, responseBytes:performance.getEntriesByType('resource')
                        .reduce((a,r)=>a+r.encodedBodySize, n.encodedBodySize)};}''')
            metrics.append(entry)
            mode = page.get_by_role('button', name='Arcanea', exact=True)
            mode.click()
            expect(mode).to_have_attribute('aria-pressed', 'true')
            expect(page.locator('html')).to_have_attribute('data-mode', 'arcanea')
            fit(page)
            page.evaluate('scrollTo(0,0)')
            capture(page, f'arcanea-{width}')
            if width == 390:
                page.reload()
                expect(page.locator('html')).to_have_attribute('data-mode', 'arcanea')
            page.get_by_role('button', name='Starlight', exact=True).click()
            expect(page.locator('#profile-name')).to_have_text('Frank Riemer')
            if width == 390:
                journey = complete_journey(page)
            assert not errors, errors
            assert not bad, bad
            assert not [r for r in requests if urlsplit(r).scheme in ('http','https') and urlsplit(r).netloc != urlsplit(BASE).netloc], requests
            ctx.close()
        page = browser.new_page()
        page.goto(urljoin(BASE, '../'), wait_until='load')
        link = page.locator('a[href="/nexus/"]')
        expect(link).to_be_visible()
        link.click()
        expect(page.locator('#profile-name')).to_be_visible()
        browser.close()
    result = {'outcome': 'passed', 'runner': 'Python Playwright', 'browser': 'Chromium ' + version,
              'host': platform.system() + ' ' + platform.machine(), 'method': 'local HTTP, fresh Chromium context per width, no bandwidth or CPU throttling; one navigation sample per width',
              'localNavigation': metrics, 'journey':journey, 'screenshotsCaptured': bool(screenshots),
              'syntheticQualityAssurance': True}
    print(json.dumps(result, indent=2))


def complete_journey(page):
    page.locator('#crew-edit').click()
    page.locator('#swarm-name').fill('Bellwater field crew')
    page.get_by_role('button', name='Save swarm', exact=True).click()
    expect(page.locator('#crew-title')).to_have_text('Bellwater field crew')
    page.reload()
    expect(page.locator('#crew-title')).to_have_text('Bellwater field crew')
    page.locator('#import-toggle').click()
    page.locator('#snapshot-import').click()
    expect(page.locator('#artifact-list')).to_contain_text('skill-quality-evidence')
    expect(page.locator('#count-artifacts')).to_have_text('1')
    upload(page, SONG)
    expect(page.locator('#artifact-list')).to_contain_text('Stay A Little')
    expect(page.locator('#count-artifacts')).to_have_text('2')
    initial = page.locator('#count-artifacts').inner_text()
    upload(page, SONG)
    expect(page.locator('#count-artifacts')).to_have_text(initial)
    page.wait_for_timeout(80)
    upload(page, {'provider': 'suno', 'record': {'id': SONG_ID, 'title':'Invalid', 'status': 'pending'}})
    expect(page.locator('#count-artifacts')).to_have_text(initial)
    expect(page.locator('#notice')).to_contain_text('completed Suno song')
    page.locator('#suno-example').click()
    expect(page.locator('#count-artifacts')).to_have_text(initial)
    song = page.locator('#artifact-list > details').filter(has_text='Stay A Little')
    expect(song).to_be_visible()
    song.get_by_text('Export reference', exact=True).click()
    for label in ('Memory handoff', 'Atlas note'):
        with page.expect_download() as handoff:
            song.get_by_role('button', name=label, exact=True).click()
        text = Path(handoff.value.path()).read_text()
        assert 'suno' in text.lower()
        assert all(private not in text for private in (SONG_ID, 'Stay A Little', 'frankx', 'https://'))
    page.reload()
    expect(page.locator('#artifact-list')).to_contain_text('Stay A Little')
    journey = play_expedition(page)
    page.locator('#export-scope').select_option('measurements')
    with page.expect_download() as download:
        page.locator('#export-form').get_by_role('button',name='Download').click()
    raw = Path(download.value.path()).read_text()
    report = json.loads(raw)
    assert report['scope'] == 'this-device' and report['profileExposure']['openEvents'] >= 1
    assert report['adoption'] == {'independentHumans':None,'independentAgents':None}
    assert report['modelExpenditure'] is None and report['commercialConversion'] is None
    assert report['acceptedOutcomes']['total'] == 1
    assert report['acceptedOutcomes']['byDomainAndEvidence']['gaming']['local-replay'] == 1
    assert report['currentArtifacts']['distinct'] == 2
    assert all(private not in raw for private in (SONG_ID, 'Stay A Little', 'frankx', 'https://', 'human:'))
    journey.update({'aggregateExportPassed':True,'redactedMemoryAndAtlasDownloads':2})
    return journey


def play_expedition(page):
    game = page.locator('#expedition-mount')
    def move(*labels):
        for label in labels:
            game.get_by_role('button', name=label, exact=True).click()

    baseline_count = int(page.locator('#count-achievements').inner_text())
    loss = ['Descend the stair', 'Gather Saltlight', 'Push', 'Brace', 'Brace', 'Push', 'Brace', 'Brace', 'Push']
    move(*loss)
    expect(game.get_by_role('heading', name='Back on the line')).to_be_visible()
    expect(page.locator('#count-achievements')).to_have_text(str(baseline_count))
    move('Try the stair again', 'Descend the stair', 'Read the silt')
    page.reload()
    expect(game.get_by_role('heading', name='Silt pleat')).to_be_visible()
    move('Push', 'Push', 'Brace', 'Push', 'Fit Sounding cuff', 'Push', 'Brace', 'Brace', 'Push',
         'Cross the passage')
    expect(game.get_by_role('heading', name='Lantern Landing')).to_be_visible()
    expect(game.get_by_role('status')).to_contain_text('gaming XP')
    expect(page.locator('#count-achievements')).to_have_text(str(baseline_count + 1))
    first_mastery = page.locator('#mastery-list').inner_text()
    fit(page)
    capture(page, 'expedition-complete-390')
    move('Walk the stair again', 'Descend the stair', 'Read the silt', 'Push', 'Push', 'Brace', 'Push',
         'Forge Tide fork', 'Ring the fork', 'Brace', 'Brace', 'Ring the fork', 'Cross the passage')
    expect(game.get_by_role('heading', name='Lantern Landing')).to_be_visible()
    expect(page.locator('#count-achievements')).to_have_text(str(baseline_count + 1))
    assert page.locator('#mastery-list').inner_text() == first_mastery
    page.evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
    delays = sorted(page.evaluate('window.__nexusPaintDelays'))
    assert delays
    page.reload()
    expect(game.get_by_role('heading', name='Lantern Landing')).to_be_attached()
    expect(page.locator('#count-achievements')).to_have_text(str(baseline_count + 1))
    expect(page.locator('#crew-title')).to_have_text('Bellwater field crew')
    return {'fixture':'public Suno metadata copied from connector, private on-device import',
            'swarmRevisionSurvivedReload':True, 'expeditionLosses':1, 'expeditionWins':2,
            'uniqueGamingAwards':1, 'midRunReload':True,
            'expeditionUiReaction':{'method':'captured click to second animation frame, local host',
                                     'samples':len(delays),'medianMs':round(delays[len(delays)//2],1),
                                     'maxMs':round(max(delays),1)}}


if __name__ == '__main__':
    directory = os.getenv('SITE_ROOT')
    if directory:
        class QuietStaticHandler(SimpleHTTPRequestHandler):
            def log_message(self, format, *args):
                pass
        handler = partial(QuietStaticHandler, directory=directory)
        with ThreadingHTTPServer(('127.0.0.1', 0), handler) as server:
            thread = Thread(target=server.serve_forever, daemon=True)
            thread.start()
            BASE = f'http://127.0.0.1:{server.server_port}/nexus/'
            try:
                run()
            finally:
                server.shutdown()
    else:
        run()
