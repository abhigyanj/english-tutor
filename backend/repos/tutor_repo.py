from contextlib import closing

from .db import get_connection


def insert_tutor(name, timezone, email, about, content, hours, schedule, tutor_id):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute(
            "INSERT INTO tutors VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            (name, timezone, email, about, content, hours, schedule, tutor_id),
        )


def get_all_tutors():
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        return cursor.execute("SELECT * FROM tutors").fetchall()


def get_tutor_row_by_id(tutor_id):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        return cursor.execute("SELECT * FROM tutors WHERE id=?", (tutor_id,)).fetchone()


def tutor_exists(tutor_id):
    return bool(get_tutor_row_by_id(tutor_id))


def increment_tutor_hours(tutor_id, hours):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute("UPDATE tutors SET hours = hours + ? WHERE id = ?", (hours, tutor_id))
