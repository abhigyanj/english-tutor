from contextlib import closing
from datetime import datetime, timezone

from .db import get_connection


DISPUTE_STATUS_OPEN = "open"
DISPUTE_STATUS_IN_REVIEW = "in_review"
DISPUTE_STATUS_RESOLVED = "resolved"
DISPUTE_STATUS_CLOSED = "closed"


ALLOWED_DISPUTE_STATUSES = {
    DISPUTE_STATUS_OPEN,
    DISPUTE_STATUS_IN_REVIEW,
    DISPUTE_STATUS_RESOLVED,
    DISPUTE_STATUS_CLOSED,
}


def _utc_now_iso():
    return datetime.now(timezone.utc).isoformat()


def ensure_disputes_table():
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS disputes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                purchase_code TEXT,
                reporter_email TEXT,
                description TEXT,
                status TEXT,
                created_at TEXT,
                updated_at TEXT,
                resolution_notes TEXT
            )
            """
        )


def insert_dispute(purchase_code, reporter_email, description):
    ensure_disputes_table()
    now = _utc_now_iso()
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute(
            """
            INSERT INTO disputes
            (purchase_code, reporter_email, description, status, created_at, updated_at, resolution_notes)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                purchase_code,
                reporter_email,
                description,
                DISPUTE_STATUS_OPEN,
                now,
                now,
                "",
            ),
        )
        return cursor.lastrowid


def get_all_disputes():
    ensure_disputes_table()
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        return cursor.execute(
            """
            SELECT id, purchase_code, reporter_email, description, status, created_at, updated_at, resolution_notes
            FROM disputes
            ORDER BY created_at DESC
            """
        ).fetchall()


def get_dispute_by_id(dispute_id):
    ensure_disputes_table()
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        return cursor.execute(
            """
            SELECT id, purchase_code, reporter_email, description, status, created_at, updated_at, resolution_notes
            FROM disputes
            WHERE id=?
            """,
            (dispute_id,),
        ).fetchone()


def update_dispute_status(dispute_id, status, resolution_notes):
    ensure_disputes_table()
    now = _utc_now_iso()
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        cursor.execute(
            """
            UPDATE disputes
            SET status=?, resolution_notes=?, updated_at=?
            WHERE id=?
            """,
            (status, resolution_notes, now, dispute_id),
        )


def get_admin_report_summary():
    ensure_disputes_table()
    conn = get_connection()
    with closing(conn.cursor()) as cursor:
        tutors_count = cursor.execute("SELECT COUNT(*) FROM tutors").fetchone()[0]
        orders_total = cursor.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
        orders_redeemed = cursor.execute("SELECT COUNT(*) FROM orders WHERE redeemed=1").fetchone()[0]
        orders_completed = cursor.execute("SELECT COUNT(*) FROM orders WHERE completed=1").fetchone()[0]
        bookings_total = cursor.execute("SELECT COUNT(*) FROM bookings").fetchone()[0]
        disputes_open = cursor.execute(
            "SELECT COUNT(*) FROM disputes WHERE status IN (?, ?)",
            (DISPUTE_STATUS_OPEN, DISPUTE_STATUS_IN_REVIEW),
        ).fetchone()[0]
        disputes_total = cursor.execute("SELECT COUNT(*) FROM disputes").fetchone()[0]

    redeem_rate = (orders_redeemed / orders_total) if orders_total else 0
    completion_rate = (orders_completed / orders_redeemed) if orders_redeemed else 0

    return {
        "tutors_count": tutors_count,
        "orders_total": orders_total,
        "orders_redeemed": orders_redeemed,
        "orders_completed": orders_completed,
        "bookings_total": bookings_total,
        "disputes_open": disputes_open,
        "disputes_total": disputes_total,
        "redeem_rate": round(redeem_rate, 4),
        "completion_rate": round(completion_rate, 4),
    }
