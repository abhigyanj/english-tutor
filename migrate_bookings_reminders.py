import os
from contextlib import closing

import sqlitecloud


REQUIRED_COLUMNS = {
    "session_start_utc": "text",
    "reminder_24_sent": "integer DEFAULT 0",
    "reminder_1_sent": "integer DEFAULT 0",
}


def _get_existing_columns(cursor):
    rows = cursor.execute("PRAGMA table_info(bookings)").fetchall()
    return {row[1] for row in rows}


def run_migration():
    sqlite_cloud_string = os.getenv("SQLITE_CLOUD_STRING")
    if not sqlite_cloud_string:
        raise RuntimeError("SQLITE_CLOUD_STRING is not set.")

    conn = sqlitecloud.connect(sqlite_cloud_string)

    with closing(conn.cursor()) as cursor:
        table_exists = cursor.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='bookings'"
        ).fetchone()

        if not table_exists:
            raise RuntimeError("Table 'bookings' does not exist. Run initial table setup first.")

        existing_columns = _get_existing_columns(cursor)

        applied = []
        skipped = []

        for column_name, column_type in REQUIRED_COLUMNS.items():
            if column_name in existing_columns:
                skipped.append(column_name)
                continue

            cursor.execute(f"ALTER TABLE bookings ADD COLUMN {column_name} {column_type}")
            applied.append(column_name)

        if "reminder_24_sent" in applied:
            cursor.execute(
                "UPDATE bookings SET reminder_24_sent=0 WHERE reminder_24_sent IS NULL"
            )
        if "reminder_1_sent" in applied:
            cursor.execute(
                "UPDATE bookings SET reminder_1_sent=0 WHERE reminder_1_sent IS NULL"
            )

        final_columns = sorted(_get_existing_columns(cursor))

    print("Bookings migration complete")
    print(f"Applied columns: {applied}")
    print(f"Skipped columns: {skipped}")
    print(f"Current bookings columns: {final_columns}")


if __name__ == "__main__":
    run_migration()
