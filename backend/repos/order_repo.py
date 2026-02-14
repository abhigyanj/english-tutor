from contextlib import closing

from .db import get_connection


def insert_order(order_id, email_sent, redeemed, completed):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute(
            "INSERT INTO orders VALUES (?, ?, ?, ?)",
            (order_id, email_sent, redeemed, completed),
        )


def update_order(order_id, email_sent, redeemed, completed):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute(
            """UPDATE orders
               SET email_sent=?, redeemed=?, completed=?
               WHERE id=?""",
            (email_sent, redeemed, completed, order_id),
        )


def get_order_row(order_id):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        return cursor.execute("SELECT * FROM orders WHERE id=?", (order_id,)).fetchone()


def order_exists(order_id):
    return bool(get_order_row(order_id))


def is_email_sent(order_id):
    row = get_order_row(order_id)
    return bool(row and row[1] == 1)


def get_funnel_metrics():
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        row = cursor.execute(
            """
            SELECT
                COUNT(*) AS purchased,
                SUM(CASE WHEN redeemed = 1 THEN 1 ELSE 0 END) AS redeemed,
                SUM(CASE WHEN completed = 1 THEN 1 ELSE 0 END) AS completed
            FROM orders
            """
        ).fetchone()

    if not row:
        return {"purchased": 0, "redeemed": 0, "completed": 0}

    purchased = int(row[0] or 0)
    redeemed = int(row[1] or 0)
    completed = int(row[2] or 0)

    return {
        "purchased": purchased,
        "redeemed": redeemed,
        "completed": completed,
    }


def get_orders_by_ids(order_ids):
    if not order_ids:
        return []

    conn = get_connection()
    placeholders = ", ".join(["?"] * len(order_ids))
    query = f"SELECT * FROM orders WHERE id IN ({placeholders})"

    with closing(conn.cursor()) as cursor:
        return cursor.execute(query, tuple(order_ids)).fetchall()
