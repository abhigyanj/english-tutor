import os
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

import psycopg


def _database_url():
    database_url = (
        os.getenv("SUPABASE_POOLER_URL")
        or os.getenv("DATABASE_URL")
        or os.getenv("SUPABASE_DB_URL")
    )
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


def get_connection():
    return psycopg.connect(_database_url(), autocommit=True)
