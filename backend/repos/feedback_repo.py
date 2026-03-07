from contextlib import closing

from .db import get_connection


def _ensure_feedback_columns(cursor):
    cursor.execute("ALTER TABLE session_feedback ADD COLUMN IF NOT EXISTS share_publicly INTEGER DEFAULT 0")
    cursor.execute("ALTER TABLE session_feedback ADD COLUMN IF NOT EXISTS display_name TEXT")
    cursor.execute("ALTER TABLE session_feedback ADD COLUMN IF NOT EXISTS public_quote TEXT")
    cursor.execute("ALTER TABLE session_feedback ADD COLUMN IF NOT EXISTS referral_name TEXT")
    cursor.execute("ALTER TABLE session_feedback ADD COLUMN IF NOT EXISTS referral_email TEXT")
    cursor.execute("ALTER TABLE session_feedback ADD COLUMN IF NOT EXISTS referral_note TEXT")
    cursor.execute("ALTER TABLE session_feedback ADD COLUMN IF NOT EXISTS created_at TEXT")


def ensure_session_feedback_table():
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS session_feedback (
                redeem_id text PRIMARY KEY,
                rating integer,
                note text,
                share_publicly INTEGER DEFAULT 0,
                display_name TEXT,
                public_quote TEXT,
                referral_name TEXT,
                referral_email TEXT,
                referral_note TEXT,
                created_at TEXT
            )
            """
        )
        _ensure_feedback_columns(cursor)


def upsert_session_feedback(
    redeem_id,
    rating,
    note,
    share_publicly=0,
    display_name="",
    public_quote="",
    referral_name="",
    referral_email="",
    referral_note="",
    created_at="",
):
    ensure_session_feedback_table()
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        cursor.execute(
            """INSERT INTO session_feedback
               (redeem_id, rating, note, share_publicly, display_name, public_quote, referral_name, referral_email, referral_note, created_at)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
               ON CONFLICT(redeem_id) DO UPDATE SET
                 rating=excluded.rating,
                 note=excluded.note,
                 share_publicly=excluded.share_publicly,
                 display_name=excluded.display_name,
                 public_quote=excluded.public_quote,
                 referral_name=excluded.referral_name,
                 referral_email=excluded.referral_email,
                 referral_note=excluded.referral_note,
                 created_at=COALESCE(session_feedback.created_at, excluded.created_at)""",
            (
                redeem_id,
                rating,
                note,
                share_publicly,
                display_name,
                public_quote,
                referral_name,
                referral_email,
                referral_note,
                created_at,
            ),
        )


def get_public_testimonials(limit=6):
    ensure_session_feedback_table()
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        rows = cursor.execute(
            """
            SELECT
                sf.display_name,
                sf.public_quote,
                sf.rating,
                t.name,
                t.timezone,
                sf.created_at
            FROM session_feedback sf
            LEFT JOIN bookings b ON b.redeem_id = sf.redeem_id
            LEFT JOIN tutors t ON t.id = b.tutor_id
            WHERE sf.share_publicly = 1
              AND COALESCE(sf.public_quote, '') <> ''
            ORDER BY COALESCE(sf.created_at, '') DESC
            LIMIT %s
            """,
            (limit,),
        ).fetchall()

    return [
        {
            "display_name": row[0] or "Anonymous student",
            "quote": row[1],
            "rating": int(row[2] or 0),
            "tutor_name": row[3],
            "tutor_timezone": row[4],
            "created_at": row[5],
        }
        for row in rows
    ]
