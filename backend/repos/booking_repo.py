from contextlib import closing

from .db import get_connection


def _booking_tutor_id_param(tutor_id):
    return str(tutor_id)


def _normalize_tutor_id(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return value


def booking_exists(redeem_id):
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        row = cursor.execute("SELECT * FROM bookings WHERE redeem_id=%s", (redeem_id,)).fetchone()
        return bool(row)


def insert_booking(redeem_id, tutor_id, session_start_utc):
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        cursor.execute(
            """INSERT INTO bookings
               (redeem_id, tutor_id, session_start_utc, reminder_24_sent, reminder_1_sent)
               VALUES (%s, %s, %s, %s, %s)""",
            (redeem_id, _booking_tutor_id_param(tutor_id), session_start_utc, 0, 0),
        )


def get_tutor_id_by_redeem_id(redeem_id):
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        row = cursor.execute("SELECT * FROM bookings WHERE redeem_id=%s", (redeem_id,)).fetchone()

    if row:
        return _normalize_tutor_id(row[1])
    return None


def get_booking_by_redeem_id(redeem_id):
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        row = cursor.execute(
            "SELECT redeem_id, tutor_id, session_start_utc FROM bookings WHERE redeem_id=%s",
            (redeem_id,),
        ).fetchone()

    if row:
        return {
            "redeem_id": row[0],
            "tutor_id": _normalize_tutor_id(row[1]),
            "session_start_utc": row[2],
        }
    return None


def get_bookings_by_tutor_id(tutor_id):
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        rows = cursor.execute(
            "SELECT redeem_id, tutor_id, session_start_utc FROM bookings WHERE tutor_id=%s ORDER BY session_start_utc DESC",
            (_booking_tutor_id_param(tutor_id),),
        ).fetchall()

    return [
        {
            "redeem_id": row[0],
            "tutor_id": _normalize_tutor_id(row[1]),
            "session_start_utc": row[2],
        }
        for row in rows
    ]


def get_redeem_ids_by_tutor_id(tutor_id):
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        rows = cursor.execute(
            "SELECT redeem_id FROM bookings WHERE tutor_id=%s",
            (_booking_tutor_id_param(tutor_id),),
        ).fetchall()

    return [row[0] for row in rows]


def get_bookings_for_reminders():
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        return cursor.execute(
            "SELECT redeem_id, tutor_id, session_start_utc, reminder_24_sent, reminder_1_sent FROM bookings"
        ).fetchall()


def mark_reminder_sent(redeem_id, hours_before):
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        if hours_before == 24:
            cursor.execute(
                "UPDATE bookings SET reminder_24_sent=1 WHERE redeem_id=%s",
                (redeem_id,),
            )
        elif hours_before == 1:
            cursor.execute(
                "UPDATE bookings SET reminder_1_sent=1 WHERE redeem_id=%s",
                (redeem_id,),
            )
