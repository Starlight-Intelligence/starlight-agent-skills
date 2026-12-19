"""Drive discovery, play and the Nexus passport in Chromium. BASE_URL must end in /nexus/.

Requires Playwright for Python. CHROMIUM_PATH selects an installed Chromium.
Set SITE_ROOT to serve a local export in-process. Set SCREENSHOT_DIR for PNG captures. Output JSON contains local lab timings only.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
import re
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


def follow_hash(page, fragment):
    # Exercise the user-visible controls when changing contexts, including browser history.
    link = page.locator(f'a[href="#{fragment}"]:visible').first
    expect(link).to_be_visible()
    link.click()
    expect(page).to_have_url(re.compile(r'#' + re.escape(fragment) + r'$'))


def focused_heading(page):
    active = page.evaluate('''() => ({role:document.activeElement.getAttribute('role'),
        tag:document.activeElement.tagName, text:document.activeElement.textContent.trim().slice(0,100),
        id:document.activeElement.id})''')
    assert active['role'] == 'heading' or re.fullmatch(r'H[1-6]', active['tag']), active
    return active['text']


def inspect_media(page):
    return page.locator('img:visible').evaluate_all('''images => images.map(image => ({
        selected:new URL(image.currentSrc || image.src).pathname.split('/').pop(),
        variants: image.srcset,
        naturalWidth:image.naturalWidth,
        width:Math.round(image.getBoundingClientRect().width)
    }))''')


def check_discovery(page, width):
    primary = page.locator('#play-bellwater')
    expect(primary).to_be_visible()
    expect(page.locator('#open-passport')).to_be_visible()
    box = primary.bounding_box()
    assert box and box['y'] >= 0 and box['y'] + box['height'] <= 844, box
    assert box['height'] >= 40, box
    fit(page)
    capture(page, f'discovery-{width}')
    media = inspect_media(page)
    assert media and all(m['naturalWidth'] > 0 for m in media), media
    assert page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
    assert not page.evaluate('''document.getAnimations().some(a =>
        a.playState === 'running' && a.effect.getTiming().iterations === Infinity)''')
    assert any(m['variants'] for m in media), media
    page.keyboard.press('Tab')
    expect(page.get_by_role('link', name=re.compile('Skip', re.I))).to_be_focused()
    page.keyboard.press('Enter')
    # Reach the primary route with only the keyboard, then return with Back.
    for _ in range(15):
        if primary.evaluate('el => el === document.activeElement'):
            break
        page.keyboard.press('Tab')
    expect(primary).to_be_focused()
    page.keyboard.press('Enter')
    expect(page).to_have_url(re.compile('#expedition$'))
    expect(page.locator('#expedition-mount').get_by_role('button',name='Descend the stair')).to_be_visible()
    focused_heading(page)
    fit(page)
    capture(page, f'player-{width}')
    page.go_back()
    expect(primary).to_be_visible()
    expect(primary).to_be_focused()
    assert abs(primary.bounding_box()['y'] - box['y']) <= 2
    page.go_forward()
    expect(page.locator('#expedition-mount')).to_be_visible()
    page.go_back()
    expect(primary).to_be_visible()
    open_passport = page.locator('#open-passport')
    if width < 500:
        open_passport.tap()
    else:
        open_passport.click()
    expect(page).to_have_url(re.compile('#passport$'))
    expect(page.locator('#profile-name')).to_be_visible()
    focused_heading(page)
    return {'primaryActionTopPx':round(box['y']), 'primaryActionHeightPx':round(box['height']),
            'discoveryImages':media}


def check_offline(browser):
    ctx = browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce',is_mobile=True,has_touch=True)
    page = ctx.new_page()
    page.goto(BASE)
    assert not page.evaluate('navigator.serviceWorker.getRegistration().then(Boolean)')
    checkbox = page.locator('#keep-offline')
    expect(checkbox).to_be_visible()
    checkbox.tap()
    expect(checkbox).to_have_text('Remove offline download',timeout=15000)
    offline_files = page.evaluate('''async () => {const entries=[];
      for (const name of (await caches.keys()).filter(k=>k.startsWith('nexus-offline:'))) {
        const cache=await caches.open(name);
        for (const request of await cache.keys()) {
          const response=await cache.match(request);
          entries.push({path:new URL(request.url).pathname,bytes:(await response.arrayBuffer()).byteLength});
        }
      } return entries;}''')
    assert offline_files and not any('api.github.com' in x['path'] for x in offline_files)
    ctx.set_offline(True)
    page.reload()
    expect(page.locator('#play-bellwater')).to_be_visible()
    page.locator('#play-bellwater').tap()
    page.get_by_role('button',name='Descend the stair', exact=True).tap()
    expect(page.get_by_role('button',name='Read the silt', exact=True)).to_be_visible()
    ctx.set_offline(False)
    checkbox.tap()
    expect(checkbox).to_have_text('Save for offline play',timeout=15000)
    assert not page.evaluate("(async()=> (await caches.keys()).some(k=>k.startsWith('nexus-offline:')))()")
    ctx.close()
    return {'mode':'opt-in static assets','fileCount':len(offline_files),
            'cacheBytes':sum(r['bytes'] for r in offline_files),'offlinePlay':True,'offlineCacheRemoved':True}


def run():
    screenshots = os.getenv('SCREENSHOT_DIR')
    metrics = []
    journey = {}
    with sync_playwright() as p:
        binary = os.getenv('CHROMIUM_PATH') or shutil.which('chromium')
        browser = p.chromium.launch(executable_path=binary, args=['--no-sandbox'])
        version = browser.version
        for width in WIDTHS:
            ctx = browser.new_context(viewport={'width':width,'height':844},
                                      reduced_motion='reduce', has_touch=width < 500,
                                      is_mobile=width < 500)
            ctx.add_init_script('''window.__nexusPaintDelays = [];
              addEventListener('click', event => {
                if (!event.target.closest('#expedition-mount button')) return;
                const start = performance.now();
                requestAnimationFrame(() => requestAnimationFrame(() =>
                    window.__nexusPaintDelays.push(performance.now() - start)));
              }, {capture:true});''')
            page = ctx.new_page()
            errors, failed, requests = [], [], []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.on('response', lambda response: failed.append((response.status, response.url)) if response.status >= 400 else None)
            page.on('request', lambda req: requests.append(req.url))
            page.goto(BASE, wait_until='load')
            entry = page.evaluate('''() => {const n=performance.getEntriesByType('navigation')[0];
                return {width:innerWidth,dpr:devicePixelRatio,domContentLoadedMs:n.domContentLoadedEventEnd,
                      loadMs:n.loadEventEnd,responseBytes:performance.getEntriesByType('resource')
                        .reduce((a,r)=>a+r.encodedBodySize,n.encodedBodySize)};}''')
            entry.update(check_discovery(page, width))
            expect(page.locator('#count-artifacts')).to_have_text('0')
            fit(page)
            capture(page, f'starlight-{width}')
            mode = page.get_by_role('button', name='Arcanea', exact=True)
            mode.click()
            expect(mode).to_have_attribute('aria-pressed', 'true')
            expect(page.locator('html')).to_have_attribute('data-mode', 'arcanea')
            fit(page)
            capture(page, f'arcanea-{width}')
            if width == 390:
                page.reload()
                expect(page.locator('html')).to_have_attribute('data-mode','arcanea')
            page.get_by_role('button', name='Starlight', exact=True).click()
            expect(page.locator('#profile-name')).to_have_text('Frank Riemer')
            if width == 390:
                journey = complete_journey(page)
            assert not errors, errors
            assert not failed, failed
            assert not [r for r in requests if urlsplit(r).scheme in ('http','https') and urlsplit(r).netloc != urlsplit(BASE).netloc], requests
            metrics.append(entry)
            ctx.close()
        page = browser.new_page()
        page.goto(urljoin(BASE, '../'), wait_until='load')
        link = page.locator('a[href="/nexus/"]')
        expect(link).to_be_visible()
        link.click()
        expect(page.locator('#play-bellwater')).to_be_visible()
        # Fresh deep links render their own state, without a prior click in discovery.
        for fragment, selector in [('expedition','#expedition-mount'),('passport','#profile-name'),
                                   ('crew','#crew-edit'),('inventory','#import-toggle'),('mastery','#mastery-title')]:
            page.goto(BASE+'#'+fragment)
            expect(page.locator(selector)).to_be_visible()
        # Switching to Starlight from a field record must override a saved Arcanea view.
        page.goto(BASE + '#arcanea')
        expect(page.locator('#profile-name')).to_have_text('The Architect')
        page.get_by_role('link',name='Field profile',exact=True).click()
        page.get_by_role('button',name='Identity record').click()
        expect(page.locator('#sheet-body')).to_contain_text('human:frank-riemer')
        page.get_by_role('link',name='Open Starlight identity').click()
        expect(page.locator('#profile-name')).to_have_text('Frank Riemer')
        page.get_by_role('button',name='Arcanea',exact=True).click()
        page.reload()
        expect(page.locator('#profile-name')).to_have_text('The Architect')
        page.go_back()
        expect(page.locator('#profile-name')).to_have_text('Frank Riemer')
        retina = browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=2)
        retina.goto(BASE)
        retina_media = inspect_media(retina)
        phone_media = metrics[1]['discoveryImages']
        # A portrait art-directed source may be shared by both phone pixel ratios.
        assert retina_media[0]['selected'] and retina_media[0]['naturalWidth'] > 0
        assert phone_media[0]['selected'] != metrics[-1]['discoveryImages'][0]['selected']
        assert retina_media[0]['naturalWidth'] > 0
        compact = []
        for width,height in ((320,568),(844,390)):
            short = browser.new_page(viewport={'width':width,'height':height},is_mobile=True,has_touch=True)
            short.goto(BASE)
            box = short.locator('#play-bellwater').bounding_box()
            assert box and box['y'] + box['height'] <= height, [width, height, box]
            fit(short)
            compact.append({'width':width,'height':height,'actionBottomPx':round(box['y']+box['height'])})
            short.close()
        offline = check_offline(browser)
        browser.close()
    result = {'outcome':'passed','runner':'Python Playwright','browser':'Chromium '+version,
              'host':platform.system()+' '+platform.machine(),'method':'local HTTP, fresh Chromium context per width, no bandwidth or CPU throttling; one navigation sample per width',
              'localNavigation':metrics,'retina390Media':retina_media,'shortViewports':compact,'offline':offline,'journey':journey,'screenshotsCaptured':bool(screenshots),
              'syntheticQualityAssurance':True}
    print(json.dumps(result,indent=2))


def complete_journey(page):
    expect(page.get_by_role('article',name='Featured music source')).to_contain_text('Stay A Little')
    expect(page.get_by_role('link',name=re.compile('Open on Suno'))).to_have_attribute('href', SONG['record']['song_url'])
    expect(page.locator('#count-artifacts')).to_have_text('0')
    page.locator('#inventory').scroll_into_view_if_needed()
    capture(page,'portfolio-390')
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
    expect(page.locator('#notice')).to_contain_text('Already in your passport')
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
    follow_hash(page, 'expedition')
    journey = play_expedition(page)
    follow_hash(page, 'mastery')
    expect(page.locator('#mastery-title')).to_be_visible()
    expect(page.locator('#mastery-list')).to_contain_text('40 XP')
    capture(page, 'mastery-390')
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
            button = game.get_by_role('button', name=label, exact=True)
            if label == 'Brace':
                button.focus()
                button.press('Space')
            else:
                button.tap()

    expected_audio = page.evaluate('Boolean(window.AudioContext || window.webkitAudioContext)')
    notes = game.locator('details').get_by_text('Keeper’s field notes', exact=True)
    if expected_audio:
        notes.tap()
        sound = game.locator('#field-sound')
        expect(sound).to_have_attribute('aria-pressed', 'false')
        sound.tap()
        expect(sound).to_have_attribute('aria-pressed', 'true')
        sound.tap()
        expect(sound).to_have_attribute('aria-pressed', 'false')
        notes.tap()
    # The reward scene is a spoiler and should not consume bandwidth before reaching it.
    assert not page.evaluate("performance.getEntriesByType('resource').some(r=>r.name.includes('bellwater-landing-'))")
    baseline_count = int(page.locator('#count-achievements').inner_text())
    loss = ['Descend the stair', 'Gather Saltlight', 'Push', 'Brace', 'Brace', 'Push', 'Brace', 'Brace', 'Push']
    move(*loss)
    expect(game.get_by_role('heading', name='Back on the line')).to_be_visible()
    expect(page.locator('#count-achievements')).to_have_text(str(baseline_count))
    move('Try the stair again', 'Descend the stair', 'Read the silt')
    expect(game.get_by_role('heading', name='Silt pleat')).to_be_focused()
    follow_hash(page, 'discover')
    expect(game).to_be_hidden()
    expect(page.locator('#play-label')).not_to_have_text('Play Bellwater')
    page.locator('#play-bellwater').click()
    expect(game.get_by_role('heading', name='Silt pleat')).to_be_visible()
    page.reload()
    expect(game.get_by_role('heading', name='Silt pleat')).to_be_visible()
    capture(page, 'encounter-390')
    pressure = game.get_by_role('region', name='Pressure forecast')
    expect(pressure).to_contain_text('Beat 2')
    move('Push')
    expect(pressure).to_contain_text('Beat 3')
    move('Push', 'Brace', 'Push', 'Fit Sounding cuff')
    expect(game.get_by_role('heading',name='Bellmantle',exact=True)).to_be_visible()
    capture(page, 'bellmantle-390')
    move('Push','Brace','Brace','Push','Cross the passage')
    page.wait_for_function("performance.getEntriesByType('resource').some(r => r.name.includes('bellwater-landing-'))")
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
            'uniqueGamingAwards':1, 'midRunReload':True,'inputModes':['touch','keyboard'],'optInAudioToggle':expected_audio,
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
