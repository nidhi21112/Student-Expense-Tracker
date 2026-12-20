"""Local Flask REST API and production React build server."""
from datetime import datetime, timedelta, timezone
from pathlib import Path
import sqlite3

from flask import Flask, g, jsonify, request, send_from_directory
from werkzeug.exceptions import HTTPException
import database
import service

ROOT = Path(__file__).resolve().parent

def create_app(db_path=None):
    app = Flask(__name__, static_folder=None)
    app.config.update(DATABASE=str(db_path or ROOT / "instance" / "expenses.db"), MAX_CONTENT_LENGTH=64*1024)
    database.init_db(app.config["DATABASE"])

    def db():
        if "db" not in g:
            g.db = database.connect(app.config["DATABASE"])
        return g.db

    @app.teardown_appcontext
    def close_db(error=None):
        connection = g.pop("db", None)
        if connection is not None:
            connection.close()

    def body():
        value = request.get_json(silent=True)
        if not isinstance(value, dict):
            raise service.ValidationError("Send a JSON object.")
        return value

    @app.errorhandler(service.ValidationError)
    def invalid(error):
        return jsonify(error=str(error)), 400

    @app.errorhandler(service.MissingExpense)
    def missing(error):
        return jsonify(error=str(error)), 404

    @app.errorhandler(sqlite3.Error)
    def db_error(error):
        app.logger.exception("Database operation failed")
        return jsonify(error="Could not access the database. Please try again."), 500

    @app.errorhandler(HTTPException)
    def http_error(error):
        return jsonify(error=error.description), error.code

    @app.get("/api/expenses")
    def expenses():
        with db() as connection:
            connection.execute("BEGIN")
            return jsonify(service.list_expenses(connection, request.args))

    @app.post("/api/expenses")
    def add():
        with db() as connection:
            result = service.create_expense(connection, body())
        return jsonify(result), 201 if result["status"] == "created" else 200

    @app.get("/api/expenses/<identifier>")
    def one(identifier):
        return jsonify(service.get_expense(db(), identifier))

    @app.put("/api/expenses/<identifier>")
    def edit(identifier):
        with db() as connection:
            return jsonify(service.update_expense(connection, identifier, body()))

    @app.delete("/api/expenses/<identifier>")
    def remove(identifier):
        with db() as connection:
            return jsonify(service.delete_expense(connection, identifier))

    @app.get("/api/budget")
    def budget():
        month = request.args.get("month", datetime.now(timezone(timedelta(hours=5, minutes=30))).strftime("%Y-%m"))
        with db() as connection:
            connection.execute("BEGIN")
            return jsonify(service.budget_overview(connection, month))

    @app.put("/api/budget")
    def update_budget():
        with db() as connection:
            return jsonify(service.save_budget(connection, body()))

    @app.get("/")
    def index():
        if not (ROOT / "dist" / "index.html").is_file():
            return "Frontend not built yet. Run npm install and npm run build, or start npm run dev.", 503
        return send_from_directory(ROOT / "dist", "index.html")

    @app.get("/<path:filename>")
    def assets(filename):
        return send_from_directory(ROOT / "dist", filename)

    return app

if __name__ == "__main__":
    create_app().run(host="127.0.0.1", port=5000, debug=False)
