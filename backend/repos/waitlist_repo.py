from contextlib import closing

from .db import get_connection


def ensure_waitlist_entries_table():
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS waitlist_entries (
                id integer,
                name text,
                email text,
                timezone text,
                availability text,
                notes text,
                status text,
                created_at text
            )
            """
        )


def insert_waitlist_entry(entry_id, name, email, timezone, availability, notes, status, created_at):
    ensure_waitlist_entries_table()
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        cursor.execute(
            """INSERT INTO waitlist_entries
               (id, name, email, timezone, availability, notes, status, created_at)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
            (entry_id, name, email, timezone, availability, notes, status, created_at),
        )


def get_waitlist_row_by_id(entry_id):
    ensure_waitlist_entries_table()
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        return cursor.execute("SELECT * FROM waitlist_entries WHERE id=%s", (entry_id,)).fetchone()


def waitlist_entry_exists(entry_id):
    return bool(get_waitlist_row_by_id(entry_id))
