import os
import sqlitecloud

class Tutor:
    def __init__(self, name, timezone, email, about, content, hours, schedule):
        self.name = name
        self.timezone = timezone
        self.email = email
        self.about = about
        self.content = content
        self.hours = hours
        self.schedule = schedule

    def store(self):
        conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))
        c = conn.cursor()

        with conn:
            c.execute("INSERT INTO students VALUES (?, ?, ?, ?, ?, ?, ?)", (self.name, self.timezone, self.email, self.about, self.content, self.hours, self.schedule))

        conn.close()

if __name__ == "__main__":
    stud = Tutor("John Doe", "UTC+9", "test@test.com","English tutor for over 10 years", "Know all poems and books", 10, "Monday-Friday, 10AM-6PM")
    stud.store()
