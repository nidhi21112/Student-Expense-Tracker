# Personal Expense Tracker

## Project Overview

Personal Expense Tracker is a full-stack web application designed to help students manage their daily expenses and monthly spending budget. It allows users to record, categorize, search, edit and delete expenses, understand their spending patterns and receive a warning when they exceed their budget.

The application provides a responsive dashboard and stores expenses permanently in a local SQLite database.

## Technologies Used

| Technology | Purpose and reason for choosing it |
| --- | --- |
| React and TypeScript | To build reusable, interactive frontend components and improve code maintainability through type checking. |
| HTML and Tailwind CSS | To create a simple, responsive interface that works on desktop and mobile devices. |
| Python | To implement readable and maintainable backend logic. |
| Flask | To develop lightweight REST APIs and serve the frontend without unnecessary configuration. |
| SQLite | To store data persistently without installing a separate database server. |
| Vite | To build the frontend efficiently. |
| Python unittest and Vitest | To verify backend operations and frontend business rules. |

## Features Completed

### Expense Management

- Add, view, edit and delete expenses.
- Confirm a deletion before removing the expense.
- Display expenses in descending date order, with the newest first.
- Record a title, amount, category, date and optional description.

### Expense Categories

- Food
- Travel
- Shopping
- Bills
- Entertainment
- Others

### Expense Summary

- Total spending and number of expenses.
- Category-wise spending and visual breakdown.
- Category with the highest spending.
- Automatic summary updates after adding, editing or deleting an expense.

### Search and Filtering

- Search expenses by title.
- Filter expenses by category.
- Filter expenses by an inclusive date range.
- Clear filters to view all expenses.

### Monthly Budget

- Set and update a monthly spending budget.
- Display the amount spent, remaining budget and percentage of budget used.
- Show a warning and negative remaining amount when spending exceeds the budget.

### Validation and Data Storage

- Reject empty or whitespace-only titles.
- Accept only positive amounts with a maximum of two decimal places.
- Reject invalid dates and unsupported categories.
- Prevent editing from creating an additional record.
- Warn about possible duplicate expenses before saving.
- Show a meaningful message when no matching expenses exist.
- Store amounts as integer paise for accurate decimal calculations.
- Save expense records and budget settings in SQLite so they persist after restarting the application.

## Application Architecture

```text
React Frontend
      |
      | HTTP REST API (JSON)
      v
Flask Backend (app.py)
      |
      v
Business Logic (service.py)
      |
      v
Database Layer (database.py)
      |
      v
SQLite Database
```

The frontend handles presentation and user interactions. Flask handles API requests, validation and error responses. The service layer manages business logic, and the database layer initializes and connects to SQLite. Database queries use parameters rather than concatenating user input into SQL.

## Project Structure

```text
Personal-Expense-Tracker/
├── app.py              # Flask server and REST API routes
├── service.py          # Expense and budget business logic
├── database.py         # SQLite connection and schema
├── requirements.txt    # Python dependencies
├── start.bat           # Windows startup script
├── package.json        # Frontend dependencies and scripts
├── package-lock.json   # Locked frontend dependency versions
├── src/                # React source code and frontend tests
├── public/             # Public frontend assets
├── dist/               # Prebuilt frontend
├── tests/              # Backend and browser tests
├── screenshots/        # Application screenshots
├── licenses/           # Bundled font licenses
├── README.md           # Project documentation
└── TESTING.md          # Detailed test scenarios and results
```

The local database is created automatically in `instance/expenses.db` when the application starts.

## How to Run the Application

### Prerequisites

- Python 3.10 or newer.
- A web browser such as Chrome or Edge.

Node.js is only needed to modify or rebuild the frontend. The repository includes the prebuilt frontend, so it is not required for normal usage.

### Option 1: Windows (Automatic Startup)

1. Clone the GitHub repository or download and extract the ZIP file.
2. Ensure Python 3.10 or newer is installed.
3. Open the project folder.
4. Double-click `start.bat`.
5. The script automatically sets up the virtual environment,
   installs the required dependencies and starts the Flask server.
6. The application automatically opens in the default web browser.

If the browser does not open automatically, visit:
http://127.0.0.1:5000/

Keep the terminal window open while using the application.
Press Ctrl+C to stop the server.

### Option 2: Run Manually

Open a terminal in the project folder and execute:

```bash
python -m venv .venv
```

On Windows (Command Prompt):

```bat
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe app.py
```

On macOS or Linux:

```bash
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python app.py
```

Open `http://127.0.0.1:5000/`. The first run requires internet access to install Python dependencies; normal application use is local.

### Optional: Rebuild the Frontend

With Node.js 22.12+ or 24 LTS and npm installed:

```bash
npm ci
npm run build
```

Restart Flask and refresh the browser.

## REST API Endpoints

| HTTP method | Endpoint | Description |
| --- | --- | --- |
| GET | /api/expenses | Retrieve expenses and spending summary, with optional filters |
| POST | /api/expenses | Create an expense |
| GET | /api/expenses/:id | Retrieve a specific expense |
| PUT | /api/expenses/:id | Update an existing expense |
| DELETE | /api/expenses/:id | Delete an expense |
| GET | /api/budget?month=2026-12 | Retrieve budget and monthly spending |
| PUT | /api/budget | Update the monthly spending limit |

The backend returns appropriate validation and error responses for invalid requests, missing records and database failures.

## Problem-Solving Challenge

Monthly budget: ₹5,000

| Expense | Category | Amount |
| --- | --- | ---: |
| Lunch | Food | ₹250 |
| Bus Pass | Travel | ₹800 |
| Movie | Entertainment | ₹350 |
| Groceries | Food | ₹1,200 |
| Internet | Bills | ₹700 |
| **Total** | | **₹3,300** |

Initial remaining budget: ₹1,700. Initial highest spending category: Food (₹1,450). Other category totals are Travel ₹800, Entertainment ₹350, Bills ₹700, Shopping ₹0 and Others ₹0.

| Scenario | Total spending | Remaining budget | Number of expenses | Highest category |
| --- | ---: | ---: | ---: | --- |
| Add the five expenses | ₹3,300 | ₹1,700 | 5 | Food |
| Update Lunch to ₹300 | ₹3,350 | ₹1,650 | 5 | Food |
| Delete Movie | ₹3,000 | ₹2,000 | 4 | Food |
| Add a Shopping expense of ₹3,000 | ₹6,000 | -₹1,000 | 5 | Shopping |

The final scenario displays a budget exceeded warning of ₹1,000 and 120% budget usage. All four scenarios were verified in the running application.

## Assumptions Made

- The application is designed for a single user running it locally.
- All amounts are in Indian rupees and support up to two decimal places.
- Expenses must have a positive amount and a valid calendar date.
- The six predefined categories are sufficient for the initial version.
- The default monthly budget is ₹5,000 and the same configured limit applies to each calendar month.
- Monthly budget calculations use the current calendar month in Indian Standard Time. Expense summaries and category breakdowns reflect the active filters, while budget spending includes all expenses in the current month.
- A possible duplicate is not always an error because a user may make two identical purchases. The user can confirm a legitimate duplicate.

## Testing Evidence

The following are representative executed tests. See `TESTING.md` for the detailed evidence and automated test commands.

| Test | Input or action | Expected result | Actual result | Status |
| --- | --- | --- | --- | --- |
| 1. Add expenses | Add the five sample expenses | ₹3,300 spending, ₹1,700 remaining, 5 records | Correct totals and count | Pass |
| 2. Edit expense | Change Lunch from ₹250 to ₹300 | Update existing record; ₹3,350 spending and 5 records | Correct spending and count | Pass |
| 3. Delete expense | Delete Movie worth ₹350 | ₹3,000 spending and 4 records | Correct spending and count; Movie removed | Pass |
| 4. Budget exceeded | Add ₹3,000 Shopping expense | ₹6,000 spending; warning and -₹1,000 remaining | Warning shown and values correct | Pass |
| 5. Search | Search for Groceries | Only matching expense appears | Matching record returned | Pass (automated) |
| 6. Category filter | Select Food | Only Food expenses appear | Matching records returned | Pass (automated) |
| 7. Date filter | Filter 22 December 2026 on the local test data | Internet and Groceries, totaling ₹1,900 | Only these two records displayed | Pass |
| 8. Update budget | Change ₹5,000 to ₹7,000 with ₹6,000 spent | ₹1,000 remaining; exceeded warning disappears | Budget and remaining amount updated | Pass |
| 9. Input validation | Empty title, negative amount and no category | Form rejects invalid data | Validation errors displayed | Pass |
| 10. Decimal accuracy | Add ₹0.10 and ₹0.20 | Total ₹0.30 | Exact total of 30 paise | Pass (automated) |
| 11. Data persistence | Restart application with the same SQLite file | Stored expenses and budget retained | Automated restart test retained both | Pass (automated) |

Automated results: **9 backend tests and 16 frontend tests passed.** The built application also passed the end-to-end browser workflow. The application was subsequently launched successfully with Python 3.14.1 on Windows and the main calculation sequence was checked manually.

Run backend tests on Windows:

```bat
.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Run frontend tests after installing Node dependencies:

```bash
npm test
npm run check
```

## Screenshots

The `screenshots/` directory contains visual evidence of the application, including the dashboard, expense entry form, budget warning. Additional screenshots can document editing, deletion, search, filtering, validation and local persistence.
## Application Screenshots
### 1. Initial Dashboard
![Dashboard](screenshots/01_Dashboard.png)

### 2. Adding Expenses
![Adding Expenses](screenshots/02_Adding_Expenses.png)

### 3. Expenses Added Successfully
![Expenses Added](screenshots/03_Expenses_added.png)

### 4. Editing Expenses
![Expenses Edited](screenshots/04_Expenses_Edited.png)

### 5. Deleting an Expense
![Delete Expense](screenshots/05_Delete_Expense.png)

### 6. Budget Exceeded Warning
![Budget Exceeded](screenshots/06_Budget_Exceeded.png)

### 7. Search by Expense Name
![Search by Name](screenshots/07_Search_By_name.png)

### 8. Filter by Category
![Category Filter](screenshots/08_Search_by_category.png)

### 9. Filter by Date
![Date Filter](screenshots/09_Search_By_Date.png)

### 10. Monthly Budget Updated
![Budget Updated](screenshots/10_Budget_Updated.png)

### 11. Input Validation
![Input Validation](screenshots/11_Input_Validation.png)

### 12. SQLite Database Persistence
![Database Persistence](screenshots/12_Database_Persistence.png)

## Independent Thinking Questions

### 1. What assumptions did you make while developing the application?

The application focuses on a student managing personal expenses with one local account-free workspace. All amounts are in INR, the default budget is ₹5,000, and the monthly budget uses the current calendar month. The six predefined categories keep the interface simple. Money is stored in integer paise to avoid inaccurate floating-point calculations.

### 2. How would you handle a user entering the same expense twice?

Not all duplicates are mistakes. For example, two bus tickets may have the same price and date. The application compares the title, amount, category and date before creating a record. It warns the user when a possible duplicate is detected and allows a legitimate repeat to be confirmed. Editing updates the original record using its unique ID.

### 3. What should happen when the monthly budget is reduced below the amount already spent?

The budget change should be allowed because the budget represents the user's spending plan. Existing expenses should not be deleted or changed. The remaining balance should become negative and a warning should show exactly how much the budget has been exceeded.

### 4. What would you improve if you had another two days?

I would prioritize individual user accounts and private data, separate budgets for different months, pagination for larger expense histories, CSV export, and more accessibility and browser checks. I would also consider idempotency protection for repeated requests.

### 5. What was the most challenging part of the assignment, and how did you resolve it?

A key technical challenge was keeping the expense list, dashboard summaries and budget calculations consistent after every CRUD operation. The solution uses unique expense IDs, a common set of filter conditions for listing and summaries, and integer paise for accurate money calculations. API results are refreshed after updates, and the sample assessment sequence was tested to verify that changes appear correctly.

## Known Issues and Limitations

- The application is intended for local, single-user use. Authentication and private multi-user accounts are not implemented.
- One recurring monthly budget amount is stored rather than separate historical budget settings for each month.
- The list shows up to the newest 200 matching records; summary totals include all matching records. Pagination would improve larger histories.
- Case-insensitive searches and duplicate matching use SQLite's default text handling, which is primarily ASCII case-insensitive.
- Optional features such as CSV export, recurring expense automation and dark mode are not implemented.
- Public production deployment is not included. Flask's development server should not be exposed to the internet.

## AI-Assisted Development

AI-assisted development tools were used for initial interface design, implementation guidance, frontend/backend integration, debugging, test creation and documentation. The application was run locally, and its main expense management, dashboard, date filtering, budget management and validation behavior were reviewed through manual testing. Automated checks were also executed to verify the implementation.

## Author

Indla Srinidhi
