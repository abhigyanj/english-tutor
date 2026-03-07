from contextlib import closing

from .db import get_connection

_status_column_checked = False


def _ensure_status_column():
    global _status_column_checked
    if _status_column_checked:
        return

    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        cursor.execute("ALTER TABLE tutors ADD COLUMN IF NOT EXISTS status TEXT")
        cursor.execute("UPDATE tutors SET status='approved' WHERE status IS NULL OR status='' ")

    _status_column_checked = True


def insert_tutor(name, timezone, email, about, content, hours, schedule, tutor_id, status="pending"):
    _ensure_status_column()
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        cursor.execute(
            "INSERT INTO tutors (name, timezone, email, about, content, hours, schedule, id, status) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)",
            (name, timezone, email, about, content, hours, schedule, tutor_id, status),
        )


def get_all_tutors(status=None):
    _ensure_status_column()
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        if status is None:
            return cursor.execute(
                "SELECT name, timezone, email, about, content, hours, schedule, id, status FROM tutors"
            ).fetchall()
        return cursor.execute(
            "SELECT name, timezone, email, about, content, hours, schedule, id, status FROM tutors WHERE status=%s",
            (status,),
        ).fetchall()


def get_tutor_row_by_id(tutor_id, status=None):
    _ensure_status_column()
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        if status is None:
            return cursor.execute(
                "SELECT name, timezone, email, about, content, hours, schedule, id, status FROM tutors WHERE id=%s",
                (tutor_id,),
            ).fetchone()
        return cursor.execute(
            "SELECT name, timezone, email, about, content, hours, schedule, id, status FROM tutors WHERE id=%s AND status=%s",
            (tutor_id, status),
        ).fetchone()


def tutor_exists(tutor_id, status=None):
    return bool(get_tutor_row_by_id(tutor_id, status=status))


def increment_tutor_hours(tutor_id, hours):
    _ensure_status_column()
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        cursor.execute("UPDATE tutors SET hours = hours + %s WHERE id = %s", (hours, tutor_id))


def update_tutor_status(tutor_id, status):
    _ensure_status_column()
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        cursor.execute("UPDATE tutors SET status = %s WHERE id = %s", (status, tutor_id))


def update_tutor(tutor_id, name, timezone, email, about, content, schedule):
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        cursor.execute(
            """UPDATE tutors
               SET name=%s, timezone=%s, email=%s, about=%s, content=%s, schedule=%s
               WHERE id=%s""",
            (name, timezone, email, about, content, schedule, tutor_id),
        )


def delete_tutor(tutor_id):
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        cursor.execute("DELETE FROM tutors WHERE id=%s", (tutor_id,))
