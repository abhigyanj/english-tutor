import os
import sqlitecloud

def create_tables(tutor=False, orders=False):
	if not (tutor or orders):
		return None
	
	conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))
	c = conn.cursor()

	if tutor:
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

	if orders:
		c.execute("DROP TABLE IF EXISTS orders")
		c.execute("""CREATE TABLE orders (
					id text,
					email_sent integer
				)""")

	conn.commit()
	conn.close()

if __name__ == "__main__":
    create_tables(orderes=True)
