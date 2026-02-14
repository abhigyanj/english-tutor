import os

import sqlitecloud


def get_connection():
    return sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))
