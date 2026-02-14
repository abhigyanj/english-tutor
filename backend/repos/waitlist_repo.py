from contextlib import closing

from .db import get_connection


def insert_waitlist_entry(entry_id, name, email, timezone, availability, notes, status, created_at):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute(
            """INSERT INTO waitlist_entries
               (id, name, email, timezone, availability, notes, status, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (entry_id, name, email, timezone, availability, notes, status, created_at),
        )


def get_waitlist_row_by_id(entry_id):
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        return cursor.execute("SELECT * FROM waitlist_entries WHERE id=?", (entry_id,)).fetchone()


def waitlist_entry_exists(entry_id):
    return bool(get_waitlist_row_by_id(entry_id))
