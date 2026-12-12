from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = Path(os.getenv('CATGUARD_EVIDENCE', ROOT / 'dist' / 'evidence'))
EVIDENCE.mkdir(parents=True, exist_ok=True)


class QuietServer(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def save_state(page):
    return page.evaluate("JSON.parse(localStorage.getItem('catguard-v1'))")


def play_surface(page, cdp):
    # 390×844 with a centered 390×752 design area.
    for x, y in [(58, 617), (148, 617)]:
        page.touchscreen.tap(x, y)
    page.wait_for_function("JSON.parse(localStorage.getItem('catguard-v1')).state.stats.merges === 1")
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 148, 'y': 617}]})
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': 71, 'y': 549}]})
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    assert save_state(page)['state']['field'][3]['tier'] == 2
    page.touchscreen.tap(189, 724)
    assert save_state(page)['state']['coins'] == 65
    page.touchscreen.tap(313, 768)
    page.touchscreen.tap(195, 387)
    assert save_state(page)['state']['coins'] == 65
    page.touchscreen.tap(313, 768)
    page.wait_for_function("JSON.parse(localStorage.getItem('catguard-v1')).state.coins === 85")
    page.touchscreen.tap(313, 768)
    assert save_state(page)['state']['stats']['ads'] == 1
    page.touchscreen.tap(69, 724)
    page.touchscreen.tap(313, 724)
    page.wait_for_function("JSON.parse(localStorage.getItem('catguard-v1')).state.phase === 'battle'")


NATIVE_PAGE = """<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0}canvas{width:100vw;height:100vh;display:block;touch-action:none}</style>
<canvas></canvas>
<script>
const node = document.querySelector('canvas');
const hides = [], shows = [];
let canvases = 0;
const asTouch = e => ({changedTouches:[{identifier:e.pointerId,clientX:e.clientX,clientY:e.clientY}]});
window.tt = {
  createCanvas: () => canvases++ === 0 ? node : document.createElement('canvas'),
  getSystemInfoSync: () => ({
    windowWidth: document.documentElement.clientWidth, windowHeight: document.documentElement.clientHeight,
    screenWidth: document.documentElement.clientWidth, screenHeight: document.documentElement.clientHeight,
    pixelRatio: devicePixelRatio, platform: 'devtools', system: 'devtools',
    safeArea: {left: 0, top: 24, right: innerWidth, bottom: innerHeight - 24}
  }),
  getFileSystemManager: () => ({}),
  getStorageSync: key => localStorage.getItem(key),
  setStorageSync: (key, value) => localStorage.setItem(key, value),
  onTouchStart: cb => node.addEventListener('pointerdown', e => cb(asTouch(e))),
  onTouchEnd: cb => node.addEventListener('pointerup', e => cb(asTouch(e))),
  onTouchCancel: cb => node.addEventListener('pointercancel', cb),
  onShow: cb => shows.push(cb), onHide: cb => hides.push(cb),
  onWindowResize: cb => window.addEventListener('resize', () => cb({
    windowWidth: document.documentElement.clientWidth, windowHeight: document.documentElement.clientHeight
  }))
};
window.qaHide = () => hides.forEach(cb => cb());
window.qaShow = () => shows.forEach(cb => cb());
</script><script src="game.js"></script>"""


httpd = ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietServer, directory=ROOT))
Thread(target=httpd.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{httpd.server_port}'
try:
    with sync_playwright() as playwright:
        browser_path = os.getenv('CHROMIUM_PATH')
        browser = playwright.chromium.launch(executable_path=browser_path, args=[
            '--no-sandbox', '--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
        ])
        for client in os.getenv('CATGUARD_QA_CLIENTS', 'native,laya,laya-douyin').split(','):
            page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
            # The synthetic harness pages have no favicon; browsers still request
            # one and the 404 console error would fail the run.
            page.route('**/favicon.ico', lambda route: route.fulfill(status=200, body='', content_type='image/x-icon'))
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            def console(message):
                if message.type == 'error':
                    location = message.location or {}
                    detail = f" ({location.get('url')}" + (f":{location.get('lineNumber')}" if location.get('lineNumber') is not None else '') + ')'
                    errors.append(message.text + detail)
                    print(client, 'console:', message.text, detail, flush=True)
            page.on('console', console)
            if client == 'native':
                page.route('**/dist/douyin-qa/harness.html', lambda route: route.fulfill(content_type='text/html', body=NATIVE_PAGE))
                url = base + '/dist/douyin-qa/harness.html'
            elif client == 'laya-douyin':
                loader = '''
const GameGlobal = window;
function require(path) {
  const xhr = new XMLHttpRequest();
  xhr.open('GET', path, false);
  xhr.send();
  if (xhr.status !== 200) throw Error(path + ': ' + xhr.status);
  const module = {exports: {}};
  new Function('module', 'exports', xhr.responseText)(module, module.exports);
  if (module.exports.start) {
    const start = module.exports.start;
    return {...module.exports, start: () => start().then(() => document.body.dataset.ready = 'true')};
  }
  return module.exports;
}
'''
                body = NATIVE_PAGE.replace('</script><script src=', loader + '</script><script src=')
                page.route('**/dist/laya-douyin/harness.html', lambda route: route.fulfill(content_type='text/html', body=body))
                url = base + '/dist/laya-douyin/harness.html'
            else:
                url = base + '/dist/laya-preview/index.html'
            page.goto(url)
            page.wait_for_function("document.querySelector('canvas')?.width > 0 && localStorage.getItem('catguard-v1')")
            if client != 'native':
                page.wait_for_function("document.body.dataset.ready === 'true'", timeout=15000)
            page.screenshot(path=str(EVIDENCE / f'{client}-mobile.png'))
            cdp = page.context.new_cdp_session(page)
            cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4 if client == 'laya-douyin' else 1})
            play_surface(page, cdp)
            if client != 'laya':
                page.evaluate('qaHide()')
                elapsed = save_state(page)['state']['elapsed']
                page.wait_for_timeout(200)
                assert save_state(page)['state']['elapsed'] == elapsed
                page.evaluate('qaShow()')
                page.touchscreen.tap(197, 383)
            page.reload()
            if client != 'native':
                page.wait_for_function("document.body.dataset.ready === 'true'", timeout=15000)
            assert save_state(page)['state']['field'][3]['tier'] == 2
            assert save_state(page)['state']['phase'] == 'battle'
            page.set_viewport_size({'width': 844, 'height': 390})
            page.screenshot(path=str(EVIDENCE / f'{client}-landscape.png'))
            page.set_viewport_size({'width': 320, 'height': 568})
            page.wait_for_function("document.querySelector('canvas').width > 0 && innerWidth === 320")
            # Laya resizes its canvas asynchronously: one frame can transiently
            # exceed the viewport before the engine settles. Assert the settled
            # layout, not the transition frame.
            page.wait_for_function("document.documentElement.scrollWidth <= innerWidth", timeout=3000)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            assert not errors, errors
            page.close()
            print(f'PASS {client}: touch merge/drag deploy, summon, mock cancel/full/one-per-wave, persisted battle, landscape, 320px portrait'
                  + (', 4× simulated CPU slowdown' if client == 'laya-douyin' else ''))
        browser.close()
finally:
    httpd.shutdown()
