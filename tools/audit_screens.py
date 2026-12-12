#!/usr/bin/env python3
"""V0.3 Task 1: real-game audit. Plays the HTML build headlessly, captures
screenshots at three phone viewports across game states, records FPS/heap.

Usage: CHROMIUM_PATH=/path/to/chrome python tools/audit_screens.py \
    [outdir]   (default docs/audit/v0.2-baseline)
"""
import json
import os
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "docs" / "audit" / "v0.2-baseline"
OUT.mkdir(parents=True, exist_ok=True)
HTML = (ROOT / "index.html").read_text()

VIEWPORTS = [(360, 640), (390, 844), (430, 932)]
FPS_PROBE = """
(() => {
  window.__frames = 0;
  window.__fpsDone = false;
  const tick = () => {
    if (window.__fpsDone) return;
    window.__frames++;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})()
"""


def load(page, store=None):
    shim = ('<script>window.__store=' + json.dumps(store or {})
            + ';Object.defineProperty(window,"localStorage",{value:{getItem:k=>window.__store[k]??null,'
              'setItem:(k,v)=>window.__store[k]=String(v)}});</script>')
    page.set_content(HTML.replace('<head>', '<head>' + shim, 1))


def main():
    errors, report = [], {"viewports": [], "console_errors": [], "states": []}
    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
        for w, h in VIEWPORTS:
            page = browser.new_page(viewport={'width': w, 'height': h}, is_mobile=True,
                                    has_touch=True, device_scale_factor=2)
            page.on('pageerror', lambda e: errors.append(str(e)))
            load(page)
            tag = f"{w}x{h}"
            page.screenshot(path=str(OUT / f"01-ready-{tag}.png"))
            # tutorial: merge b0+b1, deploy to f3
            page.locator('#b0').tap()
            page.locator('#b1').tap()
            page.wait_for_timeout(300)
            page.screenshot(path=str(OUT / f"02-after-merge-{tag}.png"))
            page.locator('#b1').tap()
            page.locator('#f3').tap()
            page.wait_for_timeout(300)
            # summon two more cats for a livelier bench
            page.locator('#summon').tap()
            page.locator('#summon').tap()
            page.wait_for_timeout(200)
            page.screenshot(path=str(OUT / f"03-prepared-{tag}.png"))
            # battle: 2x speed, capture mid-wave
            page.locator('#speed').tap()
            page.locator('#action').tap()
            page.wait_for_timeout(2600)
            page.screenshot(path=str(OUT / f"04-battle-mid-{tag}.png"))
            fps_frames = page.evaluate(
                FPS_PROBE + "new Promise(r=>setTimeout(()=>{window.__fpsDone=true;"
                "r(window.__frames)},2000))")
            metrics = {
                "viewport": tag,
                "fps_2s_probe": round(fps_frames / 2, 1),
                "heap_mb": page.evaluate(
                    "performance.memory ? Math.round(performance.memory.usedJSHeapSize/1048576) : null"),
            }
            # wait for wave 1 reward modal (max ~40s at 2x)
            try:
                page.get_by_text('第 1 波守护成功！', exact=True).wait_for(timeout=45000)
                page.screenshot(path=str(OUT / f"05-wave-reward-{tag}.png"))
                metrics["wave1_cleared"] = True
                page.get_by_text('继续下一波', exact=True).tap()
                page.wait_for_timeout(400)
                metrics["wave2_started"] = page.locator('#wave').inner_text() == '2/10'
            except Exception as exc:
                metrics["wave1_cleared"] = False
                metrics["error"] = str(exc)[:200]
            report["viewports"].append(metrics)
            page.close()
        # desktop quick look (information hierarchy audit)
        page = browser.new_page(viewport={'width': 1280, 'height': 800})
        page.on('pageerror', lambda e: errors.append(str(e)))
        load(page)
        page.wait_for_timeout(400)
        page.screenshot(path=str(OUT / "06-desktop-1280.png"))
        page.locator('#help').click()
        page.wait_for_timeout(300)
        page.screenshot(path=str(OUT / "07-help-modal.png"))
        page.get_by_text('继续守护', exact=True).click()
        page.locator('#menu').click()
        page.wait_for_timeout(300)
        page.screenshot(path=str(OUT / "08-menu-modal.png"))
        page.close()
        browser.close()
    report["console_errors"] = errors
    report["generated"] = time.strftime('%Y-%m-%d %H:%M:%S')
    report["chromium"] = os.environ.get('CHROMIUM_PATH', 'default')
    (OUT / "audit-report.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps(report["viewports"], ensure_ascii=False, indent=1))
    print("console errors:", errors or "none")
    print("evidence ->", OUT)


if __name__ == '__main__':
    main()
