"""SQLite connection and schema. Monetary values are integer paise."""
import sqlite3
from pathlib import Path

SCHEMA = """
CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 100),
    amount_paise INTEGER NOT NULL CHECK(amount_paise > 0),
    category TEXT NOT NULL CHECK(category IN ('Food','Travel','Shopping','Bills','Entertainment','Others')),
    expense_date TEXT NOT NULL,
    description TEXT,
    created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS expense_date_idx ON expenses(expense_date DESC, created_at DESC);
CREATE TABLE IF NOT EXISTS budget_settings (
    id INTEGER PRIMARY KEY CHECK(id = 1),
    amount_paise INTEGER NOT NULL CHECK(amount_paise > 0)
);
INSERT OR IGNORE INTO budget_settings (id, amount_paise) VALUES (1, 500000);
"""

def connect(path):
    db = sqlite3.connect(path, timeout=10)
    db.row_factory = sqlite3.Row
    return db

def init_db(path):
    Path(path).parent.mkdir(parents=True, exist_ok=True)
    with connect(path) as db:
        db.executescript(SCHEMA)
    db.close()
