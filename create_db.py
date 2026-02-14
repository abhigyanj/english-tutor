import os

import sqlitecloud


def create_tables(tutors=False, orders=False, bookings=False, feedback=False, disputes=False, waitlist=False):
    if not (tutors or orders or bookings or feedback or disputes or waitlist):
        return None

    conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))
    cursor = conn.cursor()

    if tutors:
        cursor.execute("DROP TABLE IF EXISTS tutors")
        cursor.execute(
            """
            CREATE TABLE tutors (
                name text,
                timezone real,
                email text,
                about text,
                content text,
                hours integer,
                schedule text,
                id integer,
                status text
            )
            """
        )

    if orders:
        cursor.execute("DROP TABLE IF EXISTS orders")
        cursor.execute(
            """
            CREATE TABLE orders (
                id text,
                email_sent integer,
                redeemed integer,
                completed integer
            )
            """
        )

    if bookings:
        cursor.execute("DROP TABLE IF EXISTS bookings")
        cursor.execute(
            """
            CREATE TABLE bookings (
                redeem_id text,
                tutor_id text,
                session_start_utc text,
                reminder_24_sent integer,
                reminder_1_sent integer
            )
            """
        )

    if feedback:
        cursor.execute("DROP TABLE IF EXISTS session_feedback")
        cursor.execute(
            """
            CREATE TABLE session_feedback (
                redeem_id text PRIMARY KEY,
                rating integer,
                note text
            )
            """
        )

    if disputes:
        cursor.execute("DROP TABLE IF EXISTS disputes")
        cursor.execute(
            """
            CREATE TABLE disputes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                purchase_code text,
                reporter_email text,
                description text,
                status text,
                created_at text,
                updated_at text,
                resolution_notes text
            )
            """
        )

    if waitlist:
        cursor.execute("DROP TABLE IF EXISTS waitlist_entries")
        cursor.execute(
            """
            CREATE TABLE waitlist_entries (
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

    conn.commit()
    conn.close()


if __name__ == "__main__":
    create_tables(bookings=True, orders=True, tutors=True, feedback=True, disputes=True, waitlist=True)
