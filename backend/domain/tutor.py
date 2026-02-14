from backend.domain.availability import deserialize_slots, slots_to_text
from backend.repos.booking_repo import get_redeem_ids_by_tutor_id
from backend.repos.order_repo import get_orders_by_ids
from backend.repos.tutor_repo import (
    get_all_tutors,
    get_tutor_row_by_id,
    increment_tutor_hours,
    insert_tutor,
    tutor_exists as repo_tutor_exists,
    update_tutor_status,
)


PROFILE_COMPLETENESS_WEIGHTS = {
    "name": 10,
    "timezone": 10,
    "email": 10,
    "about": 25,
    "content": 25,
    "schedule": 20,
}

NEW_TUTOR_RESPONSE_RATE_BASELINE = 50
COMPLETION_HISTORY_CAP = 10


def _has_value(value):
    return bool(str(value or "").strip())


def _profile_completeness_score(tutor):
    score = 0
    for field, weight in PROFILE_COMPLETENESS_WEIGHTS.items():
        if _has_value(getattr(tutor, field, None)):
            score += weight
    return int(score)


def _get_tutor_session_stats(tutor_id):
    redeem_ids = get_redeem_ids_by_tutor_id(tutor_id)
    booked_sessions = len(redeem_ids)
    if booked_sessions == 0:
        return {
            "booked_sessions": 0,
            "completed_sessions": 0,
        }

    orders = get_orders_by_ids(redeem_ids)
    completed_sessions = sum(1 for order in orders if order and order[3] == 1)

    return {
        "booked_sessions": booked_sessions,
        "completed_sessions": completed_sessions,
    }


def build_tutor_quality(tutor):
    completeness = _profile_completeness_score(tutor)
    stats = _get_tutor_session_stats(tutor.id)

    booked_sessions = stats["booked_sessions"]
    completed_sessions = stats["completed_sessions"]

    if booked_sessions == 0:
        response_rate = NEW_TUTOR_RESPONSE_RATE_BASELINE
    else:
        response_rate = round((completed_sessions / booked_sessions) * 100)

    completion_history = round((min(completed_sessions, COMPLETION_HISTORY_CAP) / COMPLETION_HISTORY_CAP) * 100)
    quality_score = round((0.4 * completeness) + (0.3 * response_rate) + (0.3 * completion_history))

    return {
        "score": int(quality_score),
        "completeness": int(completeness),
        "response_rate": int(response_rate),
        "completion_history": int(completion_history),
        "booked_sessions": int(booked_sessions),
        "completed_sessions": int(completed_sessions),
    }


class Tutor:
    def __init__(self, name, timezone, email, about, content, hours, schedule, id_, status="approved"):
        self.name = name
        self.timezone = timezone
        self.email = email
        self.about = about
        self.content = content
        self.hours = hours
        self.schedule = schedule
        self.id = id_
        self.status = status
        self._quality = None

    @property
    def availability_slots(self):
        return deserialize_slots(self.schedule)

    @property
    def availability_text(self):
        slots = self.availability_slots
        if slots:
            return slots_to_text(slots)
        return self.schedule

    @property
    def quality(self):
        if self._quality is None:
            self._quality = build_tutor_quality(self)
        return self._quality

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
            self.status,
        )


def _row_to_tutor(row):
    if not row:
        return None
    if len(row) == 8:
        return Tutor(*row, "approved")
    return Tutor(*row)


def get_tutors(status="approved"):
    return [_row_to_tutor(row) for row in get_all_tutors(status=status) if row]


def get_tutor_by_id(tutor_id, status=None):
    return _row_to_tutor(get_tutor_row_by_id(tutor_id, status=status))


def tutor_exists(tutor_id, status="approved"):
    return repo_tutor_exists(tutor_id, status=status)


def moderate_tutor_application(tutor_id, status):
    update_tutor_status(tutor_id, status)


def increase_hours(tutor_id, hours):
    increment_tutor_hours(tutor_id, hours)
