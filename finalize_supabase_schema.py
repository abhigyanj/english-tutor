from contextlib import closing
import os
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from dotenv import load_dotenv
import psycopg


load_dotenv()


def _direct_database_url():
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        raise RuntimeError("DATABASE_URL is not set.")

    parsed = urlsplit(database_url)
    query_params = dict(parse_qsl(parsed.query, keep_blank_values=True))
    query_params.setdefault("sslmode", "require")
    query_params.setdefault("connect_timeout", "10")

    return urlunsplit(
        (
            parsed.scheme,
            parsed.netloc,
            parsed.path,
            urlencode(query_params),
            parsed.fragment,
        )
    )


def finalize_schema():
    with closing(psycopg.connect(_direct_database_url(), autocommit=True)) as conn:
        with closing(conn.cursor()) as cursor:
            cursor.execute(
                """
                ALTER TABLE bookings
                ALTER COLUMN tutor_id TYPE INTEGER
                USING NULLIF(TRIM(tutor_id::text), '')::INTEGER
                """
            )

            cursor.execute(
                """
                ALTER TABLE tutors
                ALTER COLUMN id TYPE INTEGER
                USING NULLIF(TRIM(id::text), '')::INTEGER
                """
            )

            cursor.execute(
                """
                ALTER TABLE waitlist_entries
                ALTER COLUMN id TYPE INTEGER
                USING NULLIF(TRIM(id::text), '')::INTEGER
                """
            )

    print("Supabase schema finalized")


if __name__ == "__main__":
    finalize_schema()