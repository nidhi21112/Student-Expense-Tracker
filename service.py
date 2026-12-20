"""Expense validation, querying and budget business rules, independent of Flask."""
import calendar
import re
import time
import uuid
from datetime import date

CATEGORIES = ("Food", "Travel", "Shopping", "Bills", "Entertainment", "Others")
LIST_LIMIT = 200

class ValidationError(ValueError):
    pass

class MissingExpense(LookupError):
    pass

def valid_date(value):
    if not isinstance(value, str) or not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", value):
        raise ValidationError("Date must be a valid YYYY-MM-DD date.")
    try:
        parsed = date.fromisoformat(value)
        if not 1900 <= parsed.year <= 2100:
            raise ValueError()
    except ValueError:
        raise ValidationError("Date must be a valid date between 1900 and 2100.") from None
    return value

def parse_amount(value, label="Amount"):
    if isinstance(value, bool) or not isinstance(value, (str, int, float)):
        raise ValidationError(f"{label} must be a positive amount.")
    match = re.fullmatch(r"([0-9]{1,10})(?:\.([0-9]{1,2}))?", str(value).strip())
    if not match:
        raise ValidationError(f"{label} must be positive with at most two decimal places.")
    paise = int(match[1]) * 100 + int((match[2] or "").ljust(2, "0"))
    if paise <= 0:
        raise ValidationError(f"{label} must be greater than zero.")
    return paise

def validate_expense(data):
    title = data.get("title")
    if not isinstance(title, str) or not 1 <= len(title.strip()) <= 100:
        raise ValidationError("Title must contain 1–100 characters.")
    category = data.get("category")
    if category not in CATEGORIES:
        raise ValidationError("Choose a valid category.")
    desc = data.get("description", "")
    if not isinstance(desc, str) or len(desc.strip()) > 500:
        raise ValidationError("Description must contain at most 500 characters.")
    return (title.strip(), parse_amount(data.get("amount")), category,
            valid_date(data.get("date")), desc.strip() or None)

def conditions(filters):
    clauses, values = [], []
    q = filters.get("q", "").strip()
    if len(q) > 100:
        raise ValidationError("Search must contain at most 100 characters.")
    if q:
        # instr matches a literal substring, including % and _.
        clauses.append("instr(lower(title), lower(?)) > 0")
        values.append(q)
    category = filters.get("category")
    if category:
        if category not in CATEGORIES:
            raise ValidationError("Choose a valid category.")
        clauses.append("category = ?")
        values.append(category)
    start, end = filters.get("from"), filters.get("to")
    if start:
        clauses.append("expense_date >= ?")
        values.append(valid_date(start))
    if end:
        clauses.append("expense_date <= ?")
        values.append(valid_date(end))
    if start and end and start > end:
        raise ValidationError("From date must be on or before to date.")
    return (" WHERE " + " AND ".join(clauses) if clauses else ""), values

def serialize(row):
    return {"id": row["id"], "title": row["title"], "amountPaise": row["amount_paise"],
            "category": row["category"], "date": row["expense_date"], "description": row["description"]}

def summary(db, filters):
    where, args = conditions(filters)
    grouped = db.execute("SELECT category, SUM(amount_paise) total, COUNT(*) n FROM expenses" +
                         where + " GROUP BY category", args).fetchall()
    return {"totalPaise": sum(r["total"] for r in grouped), "count": sum(r["n"] for r in grouped),
            "byCategory": {r["category"]: r["total"] for r in grouped}}

def list_expenses(db, filters):
    where, args = conditions(filters)
    result = summary(db, filters)
    rows = db.execute("SELECT * FROM expenses" + where +
                      " ORDER BY expense_date DESC, created_at DESC, id DESC LIMIT ?", [*args, LIST_LIMIT]).fetchall()
    return {"expenses": [serialize(r) for r in rows], "summary": result,
            "truncated": result["count"] > len(rows)}

def create_expense(db, data):
    fields = validate_expense(data)
    allow = data.get("allowDuplicate", False)
    if not isinstance(allow, bool):
        raise ValidationError("allowDuplicate must be true or false.")
    title, amount, category, day, _ = fields
    db.execute("BEGIN IMMEDIATE")
    if not allow:
        twin = db.execute("""SELECT 1 FROM expenses WHERE lower(title)=lower(?)
            AND amount_paise=? AND category=? AND expense_date=? LIMIT 1""",
            (title, amount, category, day)).fetchone()
        if twin:
            return {"status": "duplicate"}
    identifier = str(uuid.uuid4())
    db.execute("""INSERT INTO expenses (id,title,amount_paise,category,expense_date,description,created_at)
        VALUES (?,?,?,?,?,?,?)""", (identifier, *fields, time.time_ns()))
    return {"status": "created", "expense": get_expense(db, identifier)}

def get_expense(db, identifier):
    row = db.execute("SELECT * FROM expenses WHERE id=?", (identifier,)).fetchone()
    if not row:
        raise MissingExpense("This expense no longer exists.")
    return serialize(row)

def update_expense(db, identifier, data):
    fields = validate_expense(data)
    updated = db.execute("""UPDATE expenses SET title=?,amount_paise=?,category=?,expense_date=?,description=?
        WHERE id=?""", (*fields, identifier))
    if not updated.rowcount:
        raise MissingExpense("This expense no longer exists.")
    return get_expense(db, identifier)

def delete_expense(db, identifier):
    if not db.execute("DELETE FROM expenses WHERE id=?", (identifier,)).rowcount:
        raise MissingExpense("This expense no longer exists.")
    return {"id": identifier}

def budget_overview(db, month):
    if not isinstance(month, str) or not re.fullmatch(r"[0-9]{4}-(0[1-9]|1[0-2])", month):
        raise ValidationError("Month must be YYYY-MM.")
    year, number = map(int, month.split("-"))
    if not 1900 <= year <= 2100:
        raise ValidationError("Month year must be between 1900 and 2100.")
    spend = summary(db, {"from": month+"-01", "to": f"{month}-{calendar.monthrange(year, number)[1]:02d}"})["totalPaise"]
    row = db.execute("SELECT amount_paise FROM budget_settings WHERE id=1").fetchone()
    return {"month": month, "budgetPaise": row["amount_paise"] if row else None, "spentPaise": spend}

def save_budget(db, data):
    amount = parse_amount(data.get("amount"), "Budget")
    db.execute("""INSERT INTO budget_settings (id,amount_paise) VALUES (1,?)
        ON CONFLICT(id) DO UPDATE SET amount_paise=excluded.amount_paise""", (amount,))
    return {"budgetPaise": amount}
