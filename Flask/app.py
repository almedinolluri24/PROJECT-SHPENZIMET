import os
import secrets
from datetime import date
from functools import wraps
import mysql.connector
from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash


app = Flask(__name__)
CORS(app)

TOKENS = {}

DEFAULT_CATEGORIES = [
    "Ushqim",
    "Transport",
    "Fatura",
    "Arsim",
    "Shëndet",
    "Argëtim",
    "Të tjera",
]


def db_config():
    return {
        "host": os.getenv("MYSQL_HOST", "localhost"),
        "user": os.getenv("MYSQL_USER", "root"),
        "password": os.getenv("MYSQL_PASSWORD", ""),
        "database": os.getenv("MYSQL_DATABASE", "shpenzimet_db"),
        "port": int(os.getenv("MYSQL_PORT", "3306")),
    }


def get_db():
    return mysql.connector.connect(**db_config())


def query(sql, params=None, fetchone=False, commit=False):
    conn = get_db()
    cursor = conn.cursor(dictionary=True)
    cursor.execute(sql, params or ())
    result = None
    if fetchone:
      result = cursor.fetchone()
    elif cursor.with_rows:
      result = cursor.fetchall()
    if commit:
        conn.commit()
        result = cursor.lastrowid
    cursor.close()
    conn.close()
    return result


def init_db():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(120) NOT NULL,
            email VARCHAR(160) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
        """
    )
    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS categories (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(80) NOT NULL UNIQUE
        )
        """
    )
    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS incomes (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            amount DECIMAL(10, 2) NOT NULL,
            description VARCHAR(255),
            date DATE NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
        """
    )
    cursor.execute(
        """
        CREATE TABLE IF NOT EXISTS expenses (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            category_id INT NOT NULL,
            amount DECIMAL(10, 2) NOT NULL,
            description VARCHAR(255),
            date DATE NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (category_id) REFERENCES categories(id)
        )
        """
    )
    for category in DEFAULT_CATEGORIES:
        cursor.execute("INSERT IGNORE INTO categories (name) VALUES (%s)", (category,))
    conn.commit()
    cursor.close()
    conn.close()


def current_user_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        token = auth_header.replace("Bearer ", "", 1).strip()
        user_id = TOKENS.get(token)
        if not user_id:
            return jsonify({"error": "Duhet të kyçesh përsëri."}), 401
        request.user_id = user_id
        request.token = token
        return fn(*args, **kwargs)

    return wrapper


def clean_transaction(row):
    if row and row.get("date"):
        row["date"] = row["date"].isoformat()
    if row and row.get("amount") is not None:
        row["amount"] = float(row["amount"])
    return row


def validate_transaction(data, needs_category=False):
    try:
        amount = float(data.get("amount", 0))
    except (TypeError, ValueError):
        amount = 0
    if amount <= 0:
        return None, "Shuma duhet të jetë më e madhe se 0."

    transaction_date = data.get("date") or date.today().isoformat()
    description = (data.get("description") or "").strip()
    payload = {
        "amount": amount,
        "description": description,
        "date": transaction_date,
    }
    if needs_category:
        category = (data.get("category") or "").strip()
        if not category:
            return None, "Zgjedh një kategori."
        category_row = query("SELECT id FROM categories WHERE name = %s", (category,), fetchone=True)
        if not category_row:
            category_id = query("INSERT INTO categories (name) VALUES (%s)", (category,), commit=True)
        else:
            category_id = category_row["id"]
        payload["category_id"] = category_id
    return payload, None


@app.before_request
def ensure_tables():
    if not getattr(app, "db_ready", False):
        init_db()
        app.db_ready = True


@app.get("/api/health")
def health():
    return jsonify({"status": "ok"})


@app.post("/api/register")
def register():
    data = request.get_json() or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not name or not email or len(password) < 6:
        return jsonify({"error": "Plotëso emrin, email-in dhe fjalëkalimin me së paku 6 karaktere."}), 400

    existing = query("SELECT id FROM users WHERE email = %s", (email,), fetchone=True)
    if existing:
        return jsonify({"error": "Ky email ekziston."}), 409

    user_id = query(
        "INSERT INTO users (name, email, password_hash) VALUES (%s, %s, %s)",
        (name, email, generate_password_hash(password)),
        commit=True,
    )
    token = secrets.token_urlsafe(32)
    TOKENS[token] = user_id
    return jsonify({"token": token, "user": {"id": user_id, "name": name, "email": email}}), 201


@app.post("/api/login")
def login():
    data = request.get_json() or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    user = query("SELECT * FROM users WHERE email = %s", (email,), fetchone=True)

    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Email ose fjalëkalim i pasaktë."}), 401

    token = secrets.token_urlsafe(32)
    TOKENS[token] = user["id"]
    return jsonify({"token": token, "user": {"id": user["id"], "name": user["name"], "email": user["email"]}})


@app.post("/api/logout")
@current_user_required
def logout():
    TOKENS.pop(request.token, None)
    return jsonify({"message": "Logout u krye."})


@app.get("/api/categories")
@current_user_required
def categories():
    rows = query("SELECT id, name FROM categories ORDER BY id")
    return jsonify({"categories": rows})


@app.get("/api/incomes")
@current_user_required
def list_incomes():
    rows = query(
        "SELECT id, amount, description, date FROM incomes WHERE user_id = %s ORDER BY date DESC, id DESC",
        (request.user_id,),
    )
    return jsonify({"incomes": [clean_transaction(row) for row in rows]})


@app.post("/api/incomes")
@current_user_required
def create_income():
    payload, error = validate_transaction(request.get_json() or {})
    if error:
        return jsonify({"error": error}), 400
    income_id = query(
        "INSERT INTO incomes (user_id, amount, description, date) VALUES (%s, %s, %s, %s)",
        (request.user_id, payload["amount"], payload["description"], payload["date"]),
        commit=True,
    )
    return jsonify({"id": income_id, **payload}), 201


@app.put("/api/incomes/<int:income_id>")
@current_user_required
def update_income(income_id):
    payload, error = validate_transaction(request.get_json() or {})
    if error:
        return jsonify({"error": error}), 400
    query(
        "UPDATE incomes SET amount = %s, description = %s, date = %s WHERE id = %s AND user_id = %s",
        (payload["amount"], payload["description"], payload["date"], income_id, request.user_id),
        commit=True,
    )
    return jsonify({"id": income_id, **payload})


@app.delete("/api/incomes/<int:income_id>")
@current_user_required
def delete_income(income_id):
    query("DELETE FROM incomes WHERE id = %s AND user_id = %s", (income_id, request.user_id), commit=True)
    return jsonify({"message": "E ardhura u fshi."})


@app.get("/api/expenses")
@current_user_required
def list_expenses():
    rows = query(
        """
        SELECT e.id, e.amount, e.description, e.date, c.name AS category
        FROM expenses e
        JOIN categories c ON c.id = e.category_id
        WHERE e.user_id = %s
        ORDER BY e.date DESC, e.id DESC
        """,
        (request.user_id,),
    )
    return jsonify({"expenses": [clean_transaction(row) for row in rows]})


@app.post("/api/expenses")
@current_user_required
def create_expense():
    payload, error = validate_transaction(request.get_json() or {}, needs_category=True)
    if error:
        return jsonify({"error": error}), 400
    expense_id = query(
        "INSERT INTO expenses (user_id, category_id, amount, description, date) VALUES (%s, %s, %s, %s, %s)",
        (request.user_id, payload["category_id"], payload["amount"], payload["description"], payload["date"]),
        commit=True,
    )
    return jsonify({"id": expense_id}), 201


@app.put("/api/expenses/<int:expense_id>")
@current_user_required
def update_expense(expense_id):
    payload, error = validate_transaction(request.get_json() or {}, needs_category=True)
    if error:
        return jsonify({"error": error}), 400
    query(
        """
        UPDATE expenses
        SET category_id = %s, amount = %s, description = %s, date = %s
        WHERE id = %s AND user_id = %s
        """,
        (
            payload["category_id"],
            payload["amount"],
            payload["description"],
            payload["date"],
            expense_id,
            request.user_id,
        ),
        commit=True,
    )
    return jsonify({"id": expense_id})


@app.delete("/api/expenses/<int:expense_id>")
@current_user_required
def delete_expense(expense_id):
    query("DELETE FROM expenses WHERE id = %s AND user_id = %s", (expense_id, request.user_id), commit=True)
    return jsonify({"message": "Shpenzimi u fshi."})


@app.get("/api/reports/monthly")
@current_user_required
def monthly_report():
    month = request.args.get("month") or date.today().strftime("%Y-%m")
    start = f"{month}-01"
    income_total = query(
        "SELECT COALESCE(SUM(amount), 0) AS total FROM incomes WHERE user_id = %s AND DATE_FORMAT(date, '%Y-%m') = %s",
        (request.user_id, month),
        fetchone=True,
    )["total"]
    expense_total = query(
        "SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE user_id = %s AND DATE_FORMAT(date, '%Y-%m') = %s",
        (request.user_id, month),
        fetchone=True,
    )["total"]
    by_category = query(
        """
        SELECT c.name AS category, SUM(e.amount) AS total
        FROM expenses e
        JOIN categories c ON c.id = e.category_id
        WHERE e.user_id = %s AND DATE_FORMAT(e.date, '%Y-%m') = %s
        GROUP BY c.name
        ORDER BY total DESC
        """,
        (request.user_id, month),
    )
    by_category = [{"category": row["category"], "total": float(row["total"])} for row in by_category]
    max_total = max([row["total"] for row in by_category], default=0)
    income_total = float(income_total or 0)
    expense_total = float(expense_total or 0)
    return jsonify(
        {
            "month": month,
            "start_date": start,
            "income_total": income_total,
            "expense_total": expense_total,
            "balance": income_total - expense_total,
            "by_category": by_category,
            "max_category_total": max_total,
        }
    )


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
