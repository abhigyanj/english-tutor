from contextlib import closing

from .db import get_connection


def ensure_session_feedback_table():
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS session_feedback (
                redeem_id text PRIMARY KEY,
                rating integer,
                note text
            )
            """
        )


def upsert_session_feedback(redeem_id, rating, note):
    ensure_session_feedback_table()
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute(
            """INSERT INTO session_feedback (redeem_id, rating, note)
               VALUES (?, ?, ?)
               ON CONFLICT(redeem_id) DO UPDATE SET rating=excluded.rating, note=excluded.note""",
            (redeem_id, rating, note),
        )
