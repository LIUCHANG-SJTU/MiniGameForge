from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os
ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1)
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    def load(page, store=None):
        # Offline HTML rendering; sandbox navigation is blocked. Storage shim tests serialized state restoration, not native persistence.
        shim='<script>window.__store='+json.dumps(store or {})+';Object.defineProperty(window,"localStorage",{value:{getItem:k=>window.__store[k]??null,setItem:(k,v)=>window.__store[k]=String(v)}});</script>'
        page.set_content((ROOT/'index.html').read_text().replace('<head>','<head>'+shim,1))
    load(page)
    page.locator('#b0').tap();page.locator('#b1').tap()
    assert 'Lv.2' in page.locator('#b1').get_attribute('aria-label')
    page.locator('#b1').tap();page.locator('#f3').tap()
    assert 'Lv.2' in page.locator('#f3').get_attribute('aria-label')
    page.locator('#b2').tap();page.locator('#f4').tap()
    assert '奶牛猫' in page.locator('#f4').get_attribute('aria-label')
    page.locator('#summon').tap();assert page.locator('#coins').inner_text()=='65'
    page.locator('#prep').tap();page.get_by_text('模拟完整观看（2秒）',exact=True).tap();page.get_by_text('关闭，不领取奖励',exact=True).tap();assert page.locator('#coins').inner_text()=='65'
    page.locator('#prep').tap();page.get_by_text('模拟完整观看（2秒）',exact=True).tap();page.wait_for_timeout(2250);assert page.locator('#coins').inner_text()=='85';assert page.locator('#prep').is_disabled()
    store=page.evaluate('window.__store');page.close();page=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1);page.on('pageerror',lambda e:errors.append(str(e)));load(page,store);assert 'Lv.2' in page.locator('#f3').get_attribute('aria-label');assert page.locator('#coins').inner_text()=='85'
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    evidence=Path(os.getenv('CATGUARD_EVIDENCE',ROOT/'dist'/'evidence'))
    evidence.mkdir(parents=True,exist_ok=True)
    page.screenshot(path=str(evidence/'html-mobile.png'),full_page=True)
    page.locator('#speed').tap();page.locator('#action').tap();page.wait_for_timeout(500)
    assert '战斗进行中' in page.locator('#battleTag').inner_text()
    page.locator('#action').tap();assert page.get_by_text('战斗暂停').is_visible();page.get_by_text('继续战斗',exact=True).tap()
    page.get_by_text('第 1 波守护成功！',exact=True).wait_for(timeout=22000)
    page.get_by_text('继续下一波',exact=True).tap();assert page.locator('#wave').inner_text()=='2/10'
    assert not errors,errors
    print('PASS: mobile tap merge/deploy, summon, ad cancel/complete/one-per-wave, serialized-state restoration (storage shim), no overflow, pause, battle completion, next wave; no page errors')
    browser.close()
