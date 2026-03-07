from contextlib import closing

import os

from dotenv import load_dotenv
import sqlitecloud

from create_db import create_tables
from backend.repos.db import get_connection


load_dotenv()


TABLES = [
    ("tutors", ["name", "timezone", "email", "about", "content", "hours", "schedule", "id", "status"]),
    ("orders", ["id", "email_sent", "redeemed", "completed"]),
    (
        "bookings",
        ["redeem_id", "tutor_id", "session_start_utc", "reminder_24_sent", "reminder_1_sent"],
    ),
    ("session_feedback", ["redeem_id", "rating", "note"]),
    (
        "disputes",
        [
            "id",
            "purchase_code",
            "reporter_email",
            "description",
            "status",
            "created_at",
            "updated_at",
            "resolution_notes",
        ],
    ),
    (
        "waitlist_entries",
        ["id", "name", "email", "timezone", "availability", "notes", "status", "created_at"],
    ),
]


def _get_sqlite_connection():
    sqlite_cloud_string = os.getenv("SQLITE_CLOUD_STRING")
    if not sqlite_cloud_string:
        raise RuntimeError("SQLITE_CLOUD_STRING is not set.")
    return sqlitecloud.connect(sqlite_cloud_string)


def _truncate_target_tables(cursor):
    for table_name, _ in reversed(TABLES):
        cursor.execute(f"TRUNCATE TABLE {table_name} RESTART IDENTITY")


def _target_has_data(cursor):
    for table_name, _ in TABLES:
        row_count = cursor.execute(f"SELECT COUNT(*) FROM {table_name}").fetchone()[0]
        if row_count:
            return True, table_name, row_count
    return False, None, 0


def _source_table_exists(cursor, table_name):
    row = cursor.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name=?",
        (table_name,),
    ).fetchone()
    return bool(row)


def migrate_data(reset_target=False):
    create_tables(
        tutors=True,
        orders=True,
        bookings=True,
        feedback=True,
        disputes=True,
        waitlist=True,
        drop_existing=False,
    )

    with closing(_get_sqlite_connection()) as source_conn, closing(source_conn.cursor()) as source_cursor:
        with closing(get_connection()) as target_conn, closing(target_conn.cursor()) as target_cursor:
            has_data, table_name, row_count = _target_has_data(target_cursor)
            if has_data and not reset_target:
                raise RuntimeError(
                    f"Target database already has data in {table_name} ({row_count} rows). "
                    "Set RESET_TARGET_DB=true to allow truncation before migration."
                )

            if reset_target:
                _truncate_target_tables(target_cursor)

            for table_name, columns in TABLES:
                if not _source_table_exists(source_cursor, table_name):
                    print(f"Skipped {table_name}: source table missing")
                    continue

                column_list = ", ".join(columns)
                rows = source_cursor.execute(f"SELECT {column_list} FROM {table_name}").fetchall()
                if not rows:
                    print(f"Skipped {table_name}: no rows")
                    continue

                placeholders = ", ".join(["%s"] * len(columns))
                insert_sql = f"INSERT INTO {table_name} ({column_list}) VALUES ({placeholders})"
                target_cursor.executemany(insert_sql, rows)
                print(f"Migrated {table_name}: {len(rows)} rows")


if __name__ == "__main__":
    migrate_data(reset_target=os.getenv("RESET_TARGET_DB", "false").lower() == "true")