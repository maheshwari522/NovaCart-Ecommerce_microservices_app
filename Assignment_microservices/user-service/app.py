import os
import time
from datetime import datetime, timedelta, timezone
from functools import wraps

import jwt
import psycopg2
from flask import Flask, jsonify, request, g
from flask_cors import CORS
from psycopg2.extras import RealDictCursor
from werkzeug.security import check_password_hash, generate_password_hash

app = Flask(__name__)

PORT = int(os.getenv("PORT", "5001"))
DB_HOST = os.getenv("DB_HOST", "user-db")
DB_PORT = int(os.getenv("DB_PORT", "5432"))
DB_NAME = os.getenv("DB_NAME", "users_db")
DB_USER = os.getenv("DB_USER", "postgres")
DB_PASSWORD = os.getenv("DB_PASSWORD", "password")
JWT_SECRET = os.getenv("JWT_SECRET", "change-me")
JWT_EXPIRES_HOURS = int(os.getenv("JWT_EXPIRES_HOURS", "24"))
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173")

CORS(app, origins=[origin.strip() for origin in CORS_ORIGINS.split(",") if origin.strip()])

conn = None


def connect_with_retry(max_retries=20, delay_seconds=2):
    global conn
    for attempt in range(1, max_retries + 1):
        try:
            conn = psycopg2.connect(
                dbname=DB_NAME,
                user=DB_USER,
                password=DB_PASSWORD,
                host=DB_HOST,
                port=DB_PORT,
                cursor_factory=RealDictCursor,
            )
            conn.autocommit = True
            return
        except Exception:
            if attempt == max_retries:
                raise
            time.sleep(delay_seconds)


def init_db():
    with conn.cursor() as cursor:
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                phone TEXT,
                created_at TIMESTAMPTZ DEFAULT NOW()
            );
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS addresses (
                id SERIAL PRIMARY KEY,
                user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                line1 TEXT NOT NULL,
                line2 TEXT,
                city TEXT NOT NULL,
                state TEXT NOT NULL,
                postal_code TEXT NOT NULL,
                country TEXT NOT NULL,
                is_default BOOLEAN DEFAULT FALSE
            );
            """
        )


def generate_token(user_id, email):
    payload = {
        "sub": str(user_id),
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRES_HOURS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm="HS256")


def auth_required(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        auth_header = request.headers.get("Authorization", "")
        if not auth_header.startswith("Bearer "):
            return jsonify({"error": "Missing bearer token"}), 401

        token = auth_header.split(" ", 1)[1]
        try:
            payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
            g.user_id = int(payload["sub"])
            g.user_email = payload.get("email")
        except Exception:
            return jsonify({"error": "Invalid or expired token"}), 401

        return fn(*args, **kwargs)

    return wrapper


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "user-service"})


@app.route("/auth/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not name or not email or len(password) < 6:
        return jsonify({"error": "name, email and password(min 6) are required"}), 400

    password_hash = generate_password_hash(password)

    try:
        with conn.cursor() as cursor:
            cursor.execute(
                """
                INSERT INTO users (name, email, password_hash, phone)
                VALUES (%s, %s, %s, %s)
                RETURNING id, name, email, phone, created_at;
                """,
                (name, email, password_hash, data.get("phone")),
            )
            user = cursor.fetchone()
    except psycopg2.errors.UniqueViolation:
        return jsonify({"error": "Email already exists"}), 409

    token = generate_token(user["id"], user["email"])
    return jsonify({"token": token, "user": user}), 201


@app.route("/auth/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "email and password are required"}), 400

    with conn.cursor() as cursor:
        cursor.execute(
            "SELECT id, name, email, phone, password_hash, created_at FROM users WHERE email = %s;",
            (email,),
        )
        user = cursor.fetchone()

    if not user or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Invalid credentials"}), 401

    token = generate_token(user["id"], user["email"])
    user.pop("password_hash", None)
    return jsonify({"token": token, "user": user})


@app.route("/users/me", methods=["GET"])
@auth_required
def me():
    with conn.cursor() as cursor:
        cursor.execute(
            "SELECT id, name, email, phone, created_at FROM users WHERE id = %s;",
            (g.user_id,),
        )
        user = cursor.fetchone()

    if not user:
        return jsonify({"error": "User not found"}), 404

    return jsonify(user)


@app.route("/users/me/addresses", methods=["GET"])
@auth_required
def get_addresses():
    with conn.cursor() as cursor:
        cursor.execute(
            """
            SELECT id, user_id, line1, line2, city, state, postal_code, country, is_default
            FROM addresses
            WHERE user_id = %s
            ORDER BY id DESC;
            """,
            (g.user_id,),
        )
        rows = cursor.fetchall()

    return jsonify(rows)


@app.route("/users/me/addresses", methods=["POST"])
@auth_required
def add_address():
    data = request.get_json(silent=True) or {}
    required = ["line1", "city", "state", "postal_code", "country"]
    if any(not (data.get(field) or "").strip() for field in required):
        return jsonify({"error": f"Required fields: {', '.join(required)}"}), 400

    with conn.cursor() as cursor:
        if data.get("is_default"):
            cursor.execute("UPDATE addresses SET is_default = FALSE WHERE user_id = %s", (g.user_id,))

        cursor.execute(
            """
            INSERT INTO addresses (user_id, line1, line2, city, state, postal_code, country, is_default)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            RETURNING id, user_id, line1, line2, city, state, postal_code, country, is_default;
            """,
            (
                g.user_id,
                data["line1"].strip(),
                (data.get("line2") or "").strip() or None,
                data["city"].strip(),
                data["state"].strip(),
                data["postal_code"].strip(),
                data["country"].strip(),
                bool(data.get("is_default", False)),
            ),
        )
        address = cursor.fetchone()

    return jsonify(address), 201


if __name__ == "__main__":
    connect_with_retry()
    init_db()
    app.run(host="0.0.0.0", port=PORT)
