import os
import sqlitecloud

conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))
c = conn.cursor()

c.execute("DROP TABLE IF EXISTS tutor")

# Timezone: UTC+[integer]
c.execute("""CREATE TABLE tutor (
            name text,
            timezone real,
            email text,
            about text,
            content text,
            hours integer,
            schedule text
          )""")

conn.commit()
conn.close()
