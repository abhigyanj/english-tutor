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
