import json
import os
import time

import psycopg2
import requests
from flask import Flask, jsonify, request
from flask_cors import CORS
from psycopg2.extras import RealDictCursor

app = Flask(__name__)

PORT = int(os.getenv("PORT", "5003"))
DB_HOST = os.getenv("DB_HOST", "order-db")
DB_PORT = int(os.getenv("DB_PORT", "5432"))
DB_NAME = os.getenv("DB_NAME", "orders_db")
DB_USER = os.getenv("DB_USER", "postgres")
DB_PASSWORD = os.getenv("DB_PASSWORD", "password")
USER_SERVICE_URL = os.getenv("USER_SERVICE_URL", "http://user-service:5001")
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:5173")

CORS(app, origins=[origin.strip() for origin in CORS_ORIGINS.split(",") if origin.strip()])

VALID_STATUSES = {"pending", "paid", "shipped", "delivered", "cancelled"}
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
            CREATE TABLE IF NOT EXISTS orders (
                id SERIAL PRIMARY KEY,
                user_id INT NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                total_amount NUMERIC(12,2) NOT NULL,
                shipping_address_json TEXT,
                created_at TIMESTAMPTZ DEFAULT NOW()
            );
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS order_items (
                id SERIAL PRIMARY KEY,
                order_id INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
                product_id TEXT NOT NULL,
                product_name TEXT NOT NULL,
                unit_price NUMERIC(12,2) NOT NULL,
                quantity INT NOT NULL,
                line_total NUMERIC(12,2) NOT NULL
            );
            """
        )


def get_current_user(authorization_header):
    if not authorization_header:
        return None

    try:
        response = requests.get(
            f"{USER_SERVICE_URL}/users/me",
            headers={"Authorization": authorization_header},
            timeout=4,
        )
    except requests.RequestException:
        return None

    if response.status_code != 200:
        return None

    return response.json()


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok", "service": "order-service"})


@app.route("/orders", methods=["POST"])
def create_order():
    auth_header = request.headers.get("Authorization")
    user = get_current_user(auth_header)
    if not user:
        return jsonify({"error": "Unauthorized"}), 401

    data = request.get_json(silent=True) or {}
    items = data.get("items") or []
    shipping_address = data.get("shipping_address") or {}

    if not items:
        return jsonify({"error": "At least one item is required"}), 400

    normalized_items = []
    total_amount = 0.0
    for item in items:
        try:
            product_id = str(item.get("product_id") or "").strip()
            product_name = str(item.get("product_name") or "").strip()
            unit_price = float(item.get("unit_price"))
            quantity = int(item.get("quantity"))
        except (TypeError, ValueError):
            return jsonify({"error": "Invalid item format"}), 400

        if not product_id or not product_name or unit_price <= 0 or quantity <= 0:
            return jsonify({"error": "Each item must have product_id, product_name, unit_price>0, quantity>0"}), 400

        line_total = round(unit_price * quantity, 2)
        total_amount += line_total
        normalized_items.append(
            {
                "product_id": product_id,
                "product_name": product_name,
                "unit_price": unit_price,
                "quantity": quantity,
                "line_total": line_total,
            }
        )

    with conn.cursor() as cursor:
        cursor.execute(
            """
            INSERT INTO orders (user_id, status, total_amount, shipping_address_json)
            VALUES (%s, %s, %s, %s)
            RETURNING id, user_id, status, total_amount, shipping_address_json, created_at;
            """,
            (user["id"], "pending", round(total_amount, 2), json.dumps(shipping_address)),
        )
        order = cursor.fetchone()

        for item in normalized_items:
            cursor.execute(
                """
                INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, line_total)
                VALUES (%s, %s, %s, %s, %s, %s);
                """,
                (
                    order["id"],
                    item["product_id"],
                    item["product_name"],
                    item["unit_price"],
                    item["quantity"],
                    item["line_total"],
                ),
            )

    order["shipping_address"] = shipping_address
    order["items"] = normalized_items
    order.pop("shipping_address_json", None)
    return jsonify(order), 201


@app.route("/orders/my", methods=["GET"])
def get_my_orders():
    auth_header = request.headers.get("Authorization")
    user = get_current_user(auth_header)
    if not user:
        return jsonify({"error": "Unauthorized"}), 401

    with conn.cursor() as cursor:
        cursor.execute(
            """
            SELECT id, user_id, status, total_amount, shipping_address_json, created_at
            FROM orders
            WHERE user_id = %s
            ORDER BY created_at DESC;
            """,
            (user["id"],),
        )
        orders = cursor.fetchall()

    return jsonify(orders)


@app.route("/orders/<int:order_id>", methods=["GET"])
def get_order_details(order_id):
    auth_header = request.headers.get("Authorization")
    user = get_current_user(auth_header)
    if not user:
        return jsonify({"error": "Unauthorized"}), 401

    with conn.cursor() as cursor:
        cursor.execute(
            """
            SELECT id, user_id, status, total_amount, shipping_address_json, created_at
            FROM orders
            WHERE id = %s AND user_id = %s;
            """,
            (order_id, user["id"]),
        )
        order = cursor.fetchone()

        if not order:
            return jsonify({"error": "Order not found"}), 404

        cursor.execute(
            """
            SELECT product_id, product_name, unit_price, quantity, line_total
            FROM order_items
            WHERE order_id = %s;
            """,
            (order_id,),
        )
        items = cursor.fetchall()

    order["shipping_address"] = json.loads(order["shipping_address_json"] or "{}")
    order.pop("shipping_address_json", None)
    order["items"] = items
    return jsonify(order)


@app.route("/orders/<int:order_id>/status", methods=["PATCH"])
def update_order_status(order_id):
    data = request.get_json(silent=True) or {}
    status = (data.get("status") or "").strip().lower()

    if status not in VALID_STATUSES:
        return jsonify({"error": f"Invalid status. Allowed: {', '.join(sorted(VALID_STATUSES))}"}), 400

    with conn.cursor() as cursor:
        cursor.execute(
            """
            UPDATE orders
            SET status = %s
            WHERE id = %s
            RETURNING id, user_id, status, total_amount, created_at;
            """,
            (status, order_id),
        )
        updated = cursor.fetchone()

    if not updated:
        return jsonify({"error": "Order not found"}), 404

    return jsonify(updated)


if __name__ == "__main__":
    connect_with_retry()
    init_db()
    app.run(host="0.0.0.0", port=PORT)
