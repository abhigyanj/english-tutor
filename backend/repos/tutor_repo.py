from contextlib import closing

from .db import get_connection

_status_column_checked = False


def _ensure_status_column():
    global _status_column_checked
    if _status_column_checked:
        return

    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        try:
            cursor.execute("ALTER TABLE tutors ADD COLUMN status text")
            cursor.execute("UPDATE tutors SET status='approved' WHERE status IS NULL OR status='' ")
        except Exception:
            pass

    _status_column_checked = True


def insert_tutor(name, timezone, email, about, content, hours, schedule, tutor_id, status="pending"):
    _ensure_status_column()
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute(
            "INSERT INTO tutors (name, timezone, email, about, content, hours, schedule, id, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
            (name, timezone, email, about, content, hours, schedule, tutor_id, status),
        )


def get_all_tutors(status=None):
    _ensure_status_column()
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        if status is None:
            return cursor.execute(
                "SELECT name, timezone, email, about, content, hours, schedule, id, status FROM tutors"
            ).fetchall()
        return cursor.execute(
            "SELECT name, timezone, email, about, content, hours, schedule, id, status FROM tutors WHERE status=?",
            (status,),
        ).fetchall()


def get_tutor_row_by_id(tutor_id, status=None):
    _ensure_status_column()
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        if status is None:
            return cursor.execute(
                "SELECT name, timezone, email, about, content, hours, schedule, id, status FROM tutors WHERE id=?",
                (tutor_id,),
            ).fetchone()
        return cursor.execute(
            "SELECT name, timezone, email, about, content, hours, schedule, id, status FROM tutors WHERE id=? AND status=?",
            (tutor_id, status),
        ).fetchone()


def tutor_exists(tutor_id, status=None):
    return bool(get_tutor_row_by_id(tutor_id, status=status))


def increment_tutor_hours(tutor_id, hours):
    _ensure_status_column()
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute("UPDATE tutors SET hours = hours + ? WHERE id = ?", (hours, tutor_id))


def update_tutor_status(tutor_id, status):
    _ensure_status_column()
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute("UPDATE tutors SET status = ? WHERE id = ?", (status, tutor_id))


def update_tutor(tutor_id, name, timezone, email, about, content, schedule):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute(
            """UPDATE tutors
               SET name=?, timezone=?, email=?, about=?, content=?, schedule=?
               WHERE id=?""",
            (name, timezone, email, about, content, schedule, tutor_id),
        )


def delete_tutor(tutor_id):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute("DELETE FROM tutors WHERE id=?", (tutor_id,))
