import os
import sqlite3

os.remove("db/students.db")

conn = sqlite3.connect("db/students.db")
c = conn.cursor()

c.execute("""CREATE TABLE students (
                first text,
                email text,
                hours integer
          )""")

conn.commit()
conn.close()
