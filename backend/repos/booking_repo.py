from contextlib import closing

from .db import get_connection


def booking_exists(redeem_id):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        row = cursor.execute("SELECT * FROM bookings WHERE redeem_id=?", (redeem_id,)).fetchone()
        return bool(row)


def insert_booking(redeem_id, tutor_id):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute("INSERT INTO bookings VALUES (?, ?)", (redeem_id, tutor_id))


def get_tutor_id_by_redeem_id(redeem_id):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        row = cursor.execute("SELECT * FROM bookings WHERE redeem_id=?", (redeem_id,)).fetchone()

    if row:
        return row[1]
    return None
