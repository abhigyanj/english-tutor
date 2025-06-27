import os
import sqlitecloud

def create_tables(tutors=False, orders=False, bookings=False):
	if not (tutors or orders or bookings):
		return None
	
	conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))
	c = conn.cursor()

	if tutors:
		c.execute("DROP TABLE IF EXISTS tutors")
		# Timezone: UTC+[integer]
		c.execute("""CREATE TABLE tutors (
					name text,
					timezone real,
					email text,
					about text,
					content text,
					hours integer,
					schedule text,
					id integer
				)""")

	if orders:
		c.execute("DROP TABLE IF EXISTS orders")
		c.execute("""CREATE TABLE orders (
					id text,
					email_sent integer,
					redeemed integer,
					completed integer
				)""")
		
	if bookings:
		c.execute("DROP TABLE IF EXISTS bookings")
		c.execute("""CREATE TABLE bookings (
					redeem_id text,
					tutor_id text
				)""")

	conn.commit()
	conn.close()

if __name__ == "__main__":
    create_tables(bookings=True, orders=True, tutors=True)
