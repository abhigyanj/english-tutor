from contextlib import closing

from .db import get_connection


def booking_exists(redeem_id):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        row = cursor.execute("SELECT * FROM bookings WHERE redeem_id=?", (redeem_id,)).fetchone()
        return bool(row)


def insert_booking(redeem_id, tutor_id, session_start_utc):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute(
            "INSERT INTO bookings VALUES (?, ?, ?, ?, ?)",
            (redeem_id, tutor_id, session_start_utc, 0, 0),
        )


def get_tutor_id_by_redeem_id(redeem_id):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        row = cursor.execute("SELECT * FROM bookings WHERE redeem_id=?", (redeem_id,)).fetchone()

    if row:
        return row[1]
    return None


def get_booking_by_redeem_id(redeem_id):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        row = cursor.execute(
            "SELECT redeem_id, tutor_id, session_start_utc FROM bookings WHERE redeem_id=?",
            (redeem_id,),
        ).fetchone()

    if row:
        return {"redeem_id": row[0], "tutor_id": row[1], "session_start_utc": row[2]}
    return None


def get_bookings_by_tutor_id(tutor_id):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        rows = cursor.execute(
            "SELECT redeem_id, tutor_id, session_start_utc FROM bookings WHERE tutor_id=? ORDER BY session_start_utc DESC",
            (tutor_id,),
        ).fetchall()

    return [
        {"redeem_id": row[0], "tutor_id": row[1], "session_start_utc": row[2]}
        for row in rows
    ]


def get_redeem_ids_by_tutor_id(tutor_id):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        rows = cursor.execute("SELECT redeem_id FROM bookings WHERE tutor_id=?", (tutor_id,)).fetchall()

    return [row[0] for row in rows]


def get_bookings_for_reminders():
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        return cursor.execute(
            "SELECT redeem_id, tutor_id, session_start_utc, reminder_24_sent, reminder_1_sent FROM bookings"
        ).fetchall()


def mark_reminder_sent(redeem_id, hours_before):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        if hours_before == 24:
            cursor.execute(
                "UPDATE bookings SET reminder_24_sent=1 WHERE redeem_id=?",
                (redeem_id,),
            )
        elif hours_before == 1:
            cursor.execute(
                "UPDATE bookings SET reminder_1_sent=1 WHERE redeem_id=?",
                (redeem_id,),
            )
