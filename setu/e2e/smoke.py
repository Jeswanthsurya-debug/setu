"""End-to-end smoke test (real Chromium, fake Gemini). Run: pip install playwright && playwright install chromium && python e2e/smoke.py"""
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.abspath(__file__)); URL = 'http://localhost:3111/'

def serve(fail=False):
    p = subprocess.Popen(['node', os.path.join(ROOT, 'stub-server.js')], env=dict(os.environ, FAIL='1' if fail else ''), stdout=subprocess.DEVNULL)
    time.sleep(1.2); return p

def page(browser, errors):
    pg = browser.new_page(); pg.set_default_timeout(8000)
    pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())  # offline-safe
    pg.on('pageerror', lambda e: errors.append(str(e))); pg.goto(URL, wait_until='domcontentloaded'); return pg

def check(name, ok):
    print(('PASS ' if ok else 'FAIL ') + name); return ok

results, errors = [], []
with sync_playwright() as p:
    browser = p.chromium.launch(); srv = serve()
    try:
        pg = page(browser, errors)
        results.append(check('clock renders', len(pg.inner_text('#clock')) > 8))
        pg.click('#demo'); pg.wait_for_selector('#banner strong')
        results.append(check('demo builds a critical plan', 'Critical' in pg.inner_text('#banner')))
        results.append(check('3 actions, 3 facts, emergency links', pg.locator('#actions li').count() == 3 and pg.locator('#facts li').count() == 3 and pg.locator('#emerg a').count() >= 1))
        pg.check('#act0'); results.append(check('progress updates', pg.inner_text('#progTxt') == '1/3'))
        pg.click('[data-lang=ta]'); results.append(check('Tamil UI + keeps ticks', 'செயல்' in pg.inner_text('#go') and pg.is_checked('#act0')))
        pg.click('[data-lang=hi]'); results.append(check('Hindi UI', 'प्लान' in pg.inner_text('#go')))
        pg.click('#botBtn'); pg.fill('#chatIn', 'what first?'); pg.press('#chatIn', 'Enter'); pg.wait_for_selector('#log .msg:nth-child(3)')
        results.append(check('guide bot replies', 'Call 108' in pg.inner_text('#log')))
        pg.reload(wait_until='domcontentloaded'); pg.wait_for_timeout(400)
        results.append(check('history survives reload', pg.locator('#histList button').count() == 1))
        pg.click('#histList button >> nth=0'); results.append(check('history restores plan', 'Critical' in pg.inner_text('#banner')))
        results.append(check('no JavaScript errors', not errors))
    finally: srv.kill()
    srv = serve(fail=True)
    try:
        pg = page(browser, []); pg.click('#demo'); pg.wait_for_selector('#banner strong')
        results.append(check('API failure shows 112 and hides empty panels', 'call 112' in pg.inner_text('#banner') and not pg.locator('.grid').is_visible()))
    finally: srv.kill(); browser.close()
sys.exit(0 if all(results) else 1)
