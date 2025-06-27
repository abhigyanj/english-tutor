import os
import sqlitecloud
from contextlib import closing

class Tutor:
    def __init__(self, name, timezone, email, about, content, hours, schedule, id_):
        self.name = name
        self.timezone = timezone
        self.email = email
        self.about = about
        self.content = content
        self.hours = hours
        self.schedule = schedule
        self.id = id_

    def store(self):
        conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))

        with closing(conn.cursor()) as c:
            c.execute("INSERT INTO tutors VALUES (?, ?, ?, ?, ?, ?, ?, ?)", (self.name, self.timezone, self.email, self.about, self.content, self.hours, self.schedule, self.id))

def get_tutors():
    conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))

    with closing(conn.cursor()) as c:
        tutors = c.execute("SELECT * FROM tutors").fetchall()

    return tutors

def get_tutor_by_id(tutor_id):
    conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))
    tutor = None

    with closing(conn.cursor()) as c:
        tutor = c.execute("SELECT * FROM tutors WHERE id=?", (tutor_id,)).fetchone()
        tutor = Tutor(*tutor)

    return tutor

def tutor_exists(tutor_id):
    conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))
    exists = False

    with closing(conn.cursor()) as c:
        tutor = c.execute("SELECT * FROM tutors WHERE id=?", (tutor_id,)).fetchone()
        if tutor: 
            exists = True

    return exists

def increase_hours(tutor_id, hours):
    conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))

    with closing(conn.cursor()) as c:
        c.execute("UPDATE tutors SET hours = hours + ? WHERE id = ?", (hours, tutor_id))

if __name__ == "__main__":
    # stud = Tutor("Jane Doe", "UTC+9", "abhigyanjj@gmail.com","English tutor for over 10 years", "Know all poems and books", 10, "Monday-Friday, 10AM-6PM", 1)
    # stud.store()
    increase_hours(1, 12)
