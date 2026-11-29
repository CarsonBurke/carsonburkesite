"""Capture full-page screenshots of a URL at desktop and mobile widths, light and dark.

usage: shoot.py URL OUT_PREFIX [--full]
"""
import sys
from playwright.sync_api import sync_playwright

url, prefix = sys.argv[1], sys.argv[2]
full = "--full" in sys.argv
VIEWPORTS = {"desktop": (1440, 900, 1), "mobile": (390, 844, 2)}

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium")
    for name, (w, h, scale) in VIEWPORTS.items():
        for scheme in ("light", "dark"):
            page = browser.new_page(viewport={"width": w, "height": h}, device_scale_factor=scale, color_scheme=scheme, reduced_motion="reduce")
            page.goto(url, wait_until="networkidle")
            # Walk the page so lazy images load before a full-page capture.
            page.evaluate("""async () => {
                for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) {
                    scrollTo(0, y);
                    await new Promise((r) => setTimeout(r, 60));
                }
                scrollTo(0, 0);
            }""")
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(400)
            page.screenshot(path=f"{prefix}-{name}-{scheme}.png", full_page=full)
            page.close()
    browser.close()
