import sqlite3

class Student:
    def __init__(self, first, email, hours):
        self.first = first
        self.email = email
        self.hours = hours

        self._store()

    def _store(self):
        conn = sqlite3.connect("db/students.db")
        c = conn.cursor()

        with conn:
            c.execute("INSERT INTO students VALUES (?, ?, ?)", (self.first, self.email, self.hours))

        conn.close()

if __name__ == "__main__":
    stud = Student("a", "a@test.com", 10)
