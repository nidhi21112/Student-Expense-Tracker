# Testing evidence — Flask + SQLite conversion

Tests executed on 19 December 2026 in a Linux test environment (Python 3.12, Node 24, Chromium). Tests use temporary SQLite databases, never the user's cloud records or live local data.

## Assessment calculation scenario

All amounts in INR. The Flask API tests and the actual built React UI were exercised with dates in the same month.

| Step / input | Expected spending / remaining | Actual observed | Result |
|---|---|---|---|
| Default budget ₹5,000; add Lunch 250, Bus Pass 800, Movie 350, Groceries 1,200, Internet 700 | ₹3,300 / ₹1,700; 5 expenses | ₹3,300 / ₹1,700; 5 expenses | PASS |
| Category summary | Food ₹1,450, Travel ₹800, Entertainment ₹350, Bills ₹700; highest Food | Food ₹1,450, Travel ₹800, Entertainment ₹350, Bills ₹700; highest Food (frontend highest-category rule and dashboard) | PASS |
| Edit Lunch from 250 to 300 | ₹3,350 / ₹1,650; same ID, count stays 5 | ₹3,350 / ₹1,650; same ID, count 5 | PASS |
| Cancel Movie deletion then confirm | Cancel: unchanged. Confirm: ₹3,000 / ₹2,000; 4 expenses | Cancel unchanged; confirmed total ₹3,000, remaining ₹2,000, count 4 | PASS |
| Add Shopping expense ₹3,000 | ₹6,000 total; −₹1,000 remaining; budget exceeded, 5 expenses | ₹6,000, −₹1,000, exceeded warning, 5 expenses | PASS |

## Additional functional tests

| Input / operation | Expected | Actual observed | Result / test level |
|---|---|---|---|
| No records | Empty list, total 0, count 0 | Empty list and summary zeros; UI empty state | PASS API/UI |
| Search Lunch, Food and inclusive Dec 10–20 | Only Lunch special, ₹300 total | Correct row and 30,000 paise | PASS API |
| Search Groceries in UI | One matching transaction | One row, Groceries | PASS UI |
| Select Food filter | Only Lunch and Groceries | Two expense rows | PASS UI |
| Date filter From 2100-01-01 | No matching expenses | Empty UI, clearing restores list | PASS UI |
| Submit date range reversed | Reject with 400 | HTTP 400 | PASS API |
| Title whitespace only, zero/negative/three-decimal amounts, NaN, boolean amount, Feb 30, bad category | Reject all | All HTTP 400, no records created | PASS API |
| Same title (ignoring case/spaces), amount, date and category | Detect duplicate; explicit override succeeds | Duplicate response then deliberate second record | PASS API |
| Amounts 0.10 and 0.20 | Total 0.30 | 30 paise | PASS API/unit |
| Reduce budget to ₹500, ₹600 spent this month, ₹1,000 prior month | Budget saves; current spending ₹600, remaining −₹100 | Budget 50,000 paise, spent 60,000; budget-rule tests confirm negative remaining | PASS API/unit |
| Save budget ₹7,000 with ₹6,000 spent, refresh | ₹1,000 remaining; persistent data | ₹6,000 spent, ₹1,000 remaining after reload | PASS UI |
| Recreate Flask app with same SQLite file | Expense and ₹900 budget persist | Same record count and budget | PASS API |
| Missing ID / malformed JSON | 404 / 400 | 404 / 400 | PASS API |
| Desktop 1440 px and mobile 390 px | Responsive cards, no horizontal page overflow on mobile | Both render; mobile overflow assertion passes | PASS UI |

## Automated test execution

- Python: python -m unittest discover -s tests -v — 9 tests passed (including subtests).
- React: npm test — 16 tests passed across 2 files.
- TypeScript: npm run check — exited successfully, no diagnostics.
- Production build: npm run build — succeeded. Non-blocking Vite bundle-size warning (main minified JS approximately 630 KB).
- Browser: CHROMIUM_PATH=/tmp/chromium python tests/browser_check.py — passed end-to-end with built website and temporary SQLite backend. Chromium was supplied locally in the test environment; for Windows use Playwright's normal browser installation as described in README.

Screenshots in screenshots/ are from the automated browser test, not mockups. They use fictional assessment sample records.

## Remaining verification
- Windows-specific startup and other browsers have not been executed here. Run start.bat on your own machine, then repeat the scenario and confirm the repository's instructions work.
- No public deployment or multi-user security testing was performed, because the app is local-only.
- The original assessment PDF was not independently re-read during this conversion; the listed requirements and five questions come from the conversation and original archive's documentation.
