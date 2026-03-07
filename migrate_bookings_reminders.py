from contextlib import closing

from dotenv import load_dotenv

from backend.repos.db import get_connection


REQUIRED_COLUMNS = {
    "session_start_utc": "TEXT",
    "reminder_24_sent": "INTEGER DEFAULT 0",
    "reminder_1_sent": "INTEGER DEFAULT 0",
}


load_dotenv()


def _get_existing_columns(cursor):
    rows = cursor.execute(
        """
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'bookings'
        """
    ).fetchall()
    return {row[0] for row in rows}


def run_migration():
    with closing(get_connection()) as conn, closing(conn.cursor()) as cursor:
        table_exists = cursor.execute(
            """
            SELECT EXISTS (
                SELECT 1
                FROM information_schema.tables
                WHERE table_schema = 'public' AND table_name = 'bookings'
            )
            """
        ).fetchone()

        if not table_exists or not table_exists[0]:
            raise RuntimeError("Table 'bookings' does not exist. Run initial table setup first.")

        existing_columns = _get_existing_columns(cursor)

        applied = []
        skipped = []

        for column_name, column_type in REQUIRED_COLUMNS.items():
            if column_name in existing_columns:
                skipped.append(column_name)
                continue

            cursor.execute(f"ALTER TABLE bookings ADD COLUMN IF NOT EXISTS {column_name} {column_type}")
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
