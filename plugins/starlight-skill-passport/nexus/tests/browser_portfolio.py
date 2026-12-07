"""Keyboard, provenance and responsive acceptance for the public source shelf.

Run with Python Playwright and local Chromium. The GitHub success and failure
branches use explicit fixtures, keeping the check independent of live rate limits.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import shutil
from threading import Thread

from playwright.sync_api import expect, sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def luminance(rgb):
    channels = [x / 255 for x in map(int, re.findall(r'[0-9]+', rgb)[:3])]
    linear = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in channels]
    return sum(x * w for x, w in zip(linear, [0.2126, 0.7152, 0.0722]))


def run():
    web = Path(__file__).resolve().parents[1] / 'web'
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=str(web)))
    Thread(target=server.serve_forever, daemon=True).start()
    sha = 'a6231a92f834f84b9b941c6e16840d62fd5d561a'
    commit_url = 'https://github.com/frankxai/skills/commit/' + sha
    reply = {'sha':sha, 'html_url':commit_url, 'commit':{'message':'Merge pull request #19 from frankxai/agent/codex/skill-quality-evidence',
              'committer':{'date':'2026-11-26T09:54:31Z'}}}
    results = []
    try:
        with sync_playwright() as pw:
            browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or shutil.which('chromium'),
                                         args=['--no-sandbox'])
            for width in [320, 390, 768, 1440]:
                page = browser.new_page(viewport={'width':width, 'height':844}, reduced_motion='reduce')
                page.goto('http://127.0.0.1:' + str(server.server_port) + '/#inventory')
                shelf=page.locator('#portfolio-shelf')
                save=shelf.locator('#suno-example')
                expect(save).to_be_visible()
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
                assert page.evaluate('window.Nexus.open().view().artifacts.length') == 0
                count=shelf.locator('a,button').count()
                for i in range(count):
                    bb=shelf.locator('a,button').nth(i).bounding_box()
                    assert bb['height']>=44, bb
                ratios=[]
                for mode in ['starlight','arcanea']:
                    page.get_by_role('button',name=mode.capitalize(),exact=True).click()
                    for card in shelf.locator('article').all():
                        fg,bg=card.evaluate('(el)=>[getComputedStyle(el).color,getComputedStyle(el).backgroundColor]')
                        light,dark=sorted([luminance(fg),luminance(bg)],reverse=True)
                        ratios.append((light+0.05)/(dark+0.05))
                assert min(ratios) >= 4.5
                save.focus()
                page.keyboard.press('Tab')
                link=shelf.get_by_role('link',name='Open on Suno',exact=False)
                expect(link).to_be_focused()
                expect(link).to_have_attribute('rel','noopener noreferrer')
                page.keyboard.press('Shift+Tab');page.keyboard.press('Enter')
                expect(save).to_have_text('View saved track')
                save.press('Enter')
                expect(page.locator('#artifact-list details[open] summary').first).to_be_focused()
                live=shelf.locator('#portfolio-live-commit')
                endpoint='https://api.github.com/repos/frankxai/skills/commits/'+sha
                page.route(endpoint, lambda route: route.abort())
                live.press('Enter')
                expect(shelf.get_by_role('status')).to_contain_text('could not confirm')
                assert page.evaluate('window.Nexus.open().view().artifacts.length') == 1
                shelf.locator('#snapshot-import').press('Enter')
                expect(shelf.locator('#snapshot-import')).to_have_text('View saved revision')
                page.unroute(endpoint)
                page.route(endpoint,lambda route: route.fulfill(status=200,content_type='application/json',body=json.dumps(reply)))
                live.press('Enter')
                expect(shelf.get_by_role('status')).to_contain_text('GitHub confirmed')
                state=page.evaluate('window.Nexus.open().view()')
                assert len(state['artifacts'])==2
                assert {a['evidence'] for a in state['artifacts']}=={'provider-verified','connector-snapshot'}
                assert all(a['rights']['redistribute'] is False for a in state['artifacts'])
                assert state['progress']['creative']['xp']==state['progress']['engineering']['xp']==0
                page.reload()
                expect(save).to_have_text('View saved track')
                results.append({'viewport':width,'minimumCardContrast':round(min(ratios),2),'controls':count})
                page.close()
            browser.close()
    finally:
        server.shutdown()
    print(json.dumps(results))


if __name__=='__main__':
    run()
