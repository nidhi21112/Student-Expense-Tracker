"""Optional browser test: pip install playwright; playwright install chromium.
Run from project root after npm run build: python tests/browser_check.py
Uses a fresh temporary database, never the actual project's data.
"""
import sys
import tempfile
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright, expect
from werkzeug.serving import make_server

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from app import create_app

def main():
    with tempfile.TemporaryDirectory() as temp:
        server = make_server("127.0.0.1", 0, create_app(Path(temp)/"browser.db"))
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            with sync_playwright() as p:
                import os
                executable = os.environ.get("CHROMIUM_PATH")
                browser = p.chromium.launch(headless=True, **({"executable_path": executable} if executable else {}))
                page = browser.new_page(viewport={"width":1440,"height":1000})
                errors=[]
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.goto(f"http://127.0.0.1:{server.server_port}/")
                expect(page.get_by_role("heading",name="Dashboard")).to_be_visible()
                expect(page.get_by_test_id("empty-state")).to_be_visible()
                def add(title, amount, category):
                    page.get_by_role("button",name="Add expense",exact=True).first.click()
                    page.locator("#expense-title").fill(title)
                    page.locator("#expense-amount").fill(amount)
                    page.locator("#expense-category").click()
                    page.get_by_role("option", name=category, exact=True).click()
                    page.get_by_role("dialog").get_by_role("button",name="Add expense",exact=True).click()
                    expect(page.get_by_role("dialog")).not_to_be_visible()
                for title,amount,category in [("Lunch","250","Food"),("Bus Pass","800","Travel"),
                    ("Movie","350","Entertainment"),("Groceries","1200","Food"),("Internet","700","Bills")]:
                    add(title,amount,category)
                expect(page.get_by_test_id("budget-spent")).to_have_text("₹3,300.00")
                expect(page.get_by_test_id("budget-remaining")).to_have_text("₹1,700.00")
                page.reload()
                expect(page.get_by_test_id("budget-spent")).to_have_text("₹3,300.00")
                page.screenshot(path="screenshots/dashboard.png",full_page=True)
                page.get_by_role("button",name="Add expense",exact=True).first.click()
                expect(page.get_by_role("dialog")).to_be_visible()
                page.screenshot(path="screenshots/add-form.png")
                page.get_by_role("dialog").get_by_role("button",name="Cancel").click()
                page.get_by_role("button",name="Edit Lunch",exact=True).last.click()
                page.locator("#expense-amount").fill("300")
                page.get_by_role("button",name="Save changes").click()
                expect(page.get_by_test_id("budget-spent")).to_have_text("₹3,350.00")
                page.get_by_role("button",name="Delete Movie",exact=True).last.click()
                dialog=page.get_by_role("alertdialog")
                expect(dialog).to_be_visible()
                dialog.get_by_role("button",name="Cancel").click()
                expect(page.get_by_test_id("budget-spent")).to_have_text("₹3,350.00")
                page.get_by_role("button",name="Delete Movie",exact=True).last.click()
                page.get_by_role("alertdialog").get_by_role("button",name="Delete",exact=True).click()
                expect(page.get_by_test_id("budget-spent")).to_have_text("₹3,000.00")
                add("Purchase","3000","Shopping")
                expect(page.get_by_test_id("budget-spent")).to_have_text("₹6,000.00")
                expect(page.get_by_text("Budget exceeded",exact=False).first).to_be_visible()
                page.reload()
                expect(page.get_by_test_id("budget-warning")).to_be_visible()
                page.screenshot(path="screenshots/budget-warning.png",full_page=True)
                page.locator("#filter-search").fill("Groceries")
                expect(page.get_by_test_id("expense-table").get_by_role("row")).to_have_count(2)
                expect(page.get_by_test_id("expense-table").get_by_text("Groceries",exact=True)).to_be_visible()
                page.get_by_role("button",name="Clear").click()
                expect(page.get_by_test_id("expense-table").get_by_role("row")).to_have_count(6)
                page.locator("#filter-category").click()
                page.get_by_role("option",name="Food",exact=True).click()
                expect(page.get_by_test_id("expense-table").get_by_role("row")).to_have_count(3)
                page.get_by_role("button",name="Clear").click()
                page.locator("#filter-from").fill("2100-01-01")
                expect(page.get_by_test_id("empty-state")).to_be_visible()
                page.get_by_role("button",name="Clear").click()
                expect(page.get_by_test_id("expense-table").get_by_role("row")).to_have_count(6)
                page.get_by_role("button",name="Change budget").click()
                page.locator("#budget-amount").fill("7000")
                page.get_by_role("button",name="Save budget").click()
                expect(page.get_by_test_id("budget-remaining")).to_have_text("₹1,000.00")
                page.reload()
                expect(page.get_by_test_id("budget-spent")).to_have_text("₹6,000.00")
                expect(page.get_by_test_id("budget-remaining")).to_have_text("₹1,000.00")
                page.set_viewport_size({"width":390,"height":844})
                expect(page.get_by_test_id("expense-cards")).to_be_visible()
                assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "Mobile horizontal overflow"
                page.screenshot(path="screenshots/mobile.png",full_page=True)
                assert not errors, errors
                browser.close()
                print("Browser UI workflow passed: add, edit, cancel/confirm delete, search, category and date filters, budget, reload, mobile.")
        finally:
            server.shutdown()

if __name__ == "__main__":
    main()
