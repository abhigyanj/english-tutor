import sqlite3

conn = sqlite3.connect("db/students.db")
c = conn.cursor()

c.execute("SELECT * FROM students WHERE email='test@test.com'")
print(c.fetchall())

conn.commit()
conn.close()
