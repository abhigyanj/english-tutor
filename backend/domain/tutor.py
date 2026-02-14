from backend.repos.tutor_repo import (
    get_all_tutors,
    get_tutor_row_by_id,
    increment_tutor_hours,
    insert_tutor,
    tutor_exists as repo_tutor_exists,
)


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
        insert_tutor(
            self.name,
            self.timezone,
            self.email,
            self.about,
            self.content,
            self.hours,
            self.schedule,
            self.id,
        )


def get_tutors():
    return get_all_tutors()


def get_tutor_by_id(tutor_id):
    tutor = get_tutor_row_by_id(tutor_id)

    if not tutor:
        return None

    return Tutor(*tutor)


def tutor_exists(tutor_id):
    return repo_tutor_exists(tutor_id)


def increase_hours(tutor_id, hours):
    increment_tutor_hours(tutor_id, hours)
