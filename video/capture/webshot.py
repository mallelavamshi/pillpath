"""Two stills of the web app at 1920x1080: the landing view, and the Relate log open beside a Can-he answer."""
import time
from playwright.sync_api import sync_playwright

URL = "https://pillpath.m-vamshikrishna22.workers.dev/"
OUT = r"V:\pillpath\video\public\stills"

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome")
    ctx = b.new_context(viewport={"width": 1920, "height": 1080}, device_scale_factor=2)
    page = ctx.new_page()
    page.goto(URL)
    for _ in range(80):
        fr = next((f for f in page.frames if f != page.main_frame), None)
        if fr and fr.evaluate("(window.__pillpathLoad||[]).some(x => x.stage === 'ready')"):
            break
        time.sleep(0.5)
    time.sleep(2)
    page.screenshot(path=OUT + r"\web-home.png")
    fr.evaluate("location.hash = '#/check'"); time.sleep(1.5)
    fr.click("text=St. John's wort"); time.sleep(4)
    page.evaluate("""(() => {
      const a = [...document.querySelectorAll('aside')].find(x => x.querySelector('details'));
      const d = [...a.querySelectorAll('details')].find(x => /can he/i.test(x.textContent)) || a.querySelector('details');
      d.open = true;
      const h = [...a.querySelectorAll('*')].find(x => x.textContent.trim().startsWith('Relate, live in this tab') && x.children.length < 3);
      (h || d).scrollIntoView({block: 'start'});
      a.scrollBy(0, -24);
    })()""")
    time.sleep(1)
    page.screenshot(path=OUT + r"\web-relate.png")
    ctx.close(); b.close()
