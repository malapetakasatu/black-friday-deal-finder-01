#!/usr/bin/env python3
"""
Playwright automated screenshot capture script for DealPulse Black Friday 2026.
Serves app/ via local HTTP server and captures 4 high-quality JPEG screenshots
strictly bounded below 256 KiB and conforming to makefun dossier dimensions.
"""

import os
import sys
import time
import socket
import threading
from http.server import SimpleHTTPRequestHandler
import socketserver
from playwright.sync_api import sync_playwright

BASE_DIR = "/root/black-friday-entry"
APP_DIR = os.path.join(BASE_DIR, "app")
SHOTS_DIR = os.path.join(BASE_DIR, "screenshots")
PORT = 8923

os.makedirs(SHOTS_DIR, exist_ok=True)

class StaticHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=APP_DIR, **kwargs)

    def log_message(self, format, *args):
        # Quiet logging
        pass

def start_server():
    server = socketserver.TCPServer(("127.0.0.1", PORT), StaticHandler)
    server.allow_reuse_address = True
    server_thread = threading.Thread(target=server.serve_forever, daemon=True)
    server_thread.start()
    return server

def capture_all():
    server = start_server()
    print(f"[*] Local HTTP server listening on http://127.0.0.1:{PORT}")
    time.sleep(0.5)

    with sync_playwright() as p:
        chrome_bin = "/usr/bin/google-chrome"
        launch_kwargs = {
            "headless": True,
            "args": [
                "--no-sandbox",
                "--disable-setuid-sandbox",
                "--disable-dev-shm-usage",
                "--disable-gpu"
            ]
        }
        if os.path.exists(chrome_bin):
            launch_kwargs["executable_path"] = chrome_bin

        browser = p.chromium.launch(**launch_kwargs)

        # 1. Desktop Overview (1280x800)
        print("[*] Capturing 1-deals-desktop.jpg (1280x800)...")
        page1 = browser.new_page(viewport={"width": 1280, "height": 800})
        page1.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="networkidle")
        page1.wait_for_selector(".deal-card")
        time.sleep(1.0)
        shot1_path = os.path.join(SHOTS_DIR, "1-deals-desktop.jpg")
        page1.screenshot(path=shot1_path, type="jpeg", quality=82)
        page1.close()

        # 2. Deal Analytics Modal Drawer (1280x800)
        print("[*] Capturing 2-deal-analytics.jpg (1280x800)...")
        page2 = browser.new_page(viewport={"width": 1280, "height": 800})
        page2.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="networkidle")
        page2.wait_for_selector(".btn-inspect")
        # Click the first deal's inspect button
        page2.click(".btn-inspect")
        page2.wait_for_selector(".modal-overlay.open")
        page2.wait_for_selector(".price-chart-svg")
        time.sleep(1.0)
        shot2_path = os.path.join(SHOTS_DIR, "2-deal-analytics.jpg")
        page2.screenshot(path=shot2_path, type="jpeg", quality=82)
        page2.close()

        # 3. Mobile View (390x844)
        print("[*] Capturing 3-deal-mobile.jpg (390x844)...")
        page3 = browser.new_page(viewport={"width": 390, "height": 844})
        page3.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="networkidle")
        page3.wait_for_selector(".deal-card")
        time.sleep(1.0)
        shot3_path = os.path.join(SHOTS_DIR, "3-deal-mobile.jpg")
        page3.screenshot(path=shot3_path, type="jpeg", quality=82)
        page3.close()

        # 4. Filtered Deals View (1280x800)
        print("[*] Capturing 4-deals-filtered.jpg (1280x800)...")
        page4 = browser.new_page(viewport={"width": 1280, "height": 800})
        page4.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="networkidle")
        page4.wait_for_selector(".category-pill")
        # Click Gaming category pill
        page4.click(".category-pill[data-category='Gaming']")
        # Filter by All-Time Low
        page4.click(".signal-pill[data-signal='ALL_TIME_LOW']")
        time.sleep(1.0)
        shot4_path = os.path.join(SHOTS_DIR, "4-deals-filtered.jpg")
        page4.screenshot(path=shot4_path, type="jpeg", quality=82)
        page4.close()

        browser.close()

    print("\n[*] Validating captured screenshots:")
    max_bytes = 262144 # 256 KiB
    all_valid = True
    for fname in ["1-deals-desktop.jpg", "2-deal-analytics.jpg", "3-deal-mobile.jpg", "4-deals-filtered.jpg"]:
        fpath = os.path.join(SHOTS_DIR, fname)
        if not os.path.exists(fpath):
            print(f"[!] Missing {fname}")
            all_valid = False
            continue
        size = os.path.getsize(fpath)
        print(f"  - {fname}: {size:,} bytes ({size/1024:.1f} KiB) {'[OK]' if size <= max_bytes else '[EXCEEDED]'}")
        if size > max_bytes:
            all_valid = False

    if not all_valid:
        print("[!] Validation failed: Some screenshots exceeded 256 KiB limit!")
        sys.exit(1)
    else:
        print("[✓] All 4 screenshots captured successfully and verified within caps!")

if __name__ == "__main__":
    capture_all()
