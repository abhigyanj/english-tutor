import random
from datetime import datetime
from zoneinfo import ZoneInfo

from backend.domain.availability import deserialize_slots, serialize_slots
from backend.domain.tutor import get_tutors
from backend.repos.waitlist_repo import get_waitlist_row_by_id, insert_waitlist_entry


WEEK_MINUTES = 7 * 24 * 60
DAY_TO_INDEX = {
    "Monday": 0,
    "Tuesday": 1,
    "Wednesday": 2,
    "Thursday": 3,
    "Friday": 4,
    "Saturday": 5,
    "Sunday": 6,
}


class WaitlistEntry:
    def __init__(self, entry_id, name, email, timezone, availability, notes, status, created_at):
        self.id = entry_id
        self.name = name
        self.email = email
        self.timezone = timezone
        self.availability = availability
        self.notes = notes
        self.status = status
        self.created_at = created_at

    @property
    def availability_slots(self):
        return deserialize_slots(self.availability)


def _time_to_minutes(time_value):
    hh, mm = time_value.split(":")
    return int(hh) * 60 + int(mm)


def _parse_timezone_offset_hours(timezone_value):
    value = str(timezone_value or "").strip()
    if not value:
        raise ValueError("Timezone is required.")

    normalized = value
    if normalized.upper().startswith("UTC"):
        normalized = normalized[3:]

    if normalized and (normalized[0] == "+" or normalized[0] == "-"):
        try:
            return float(normalized)
        except ValueError as error:
            raise ValueError("Invalid timezone value.") from error

    try:
        offset = datetime.now(ZoneInfo(value)).utcoffset()
    except Exception as error:
        raise ValueError("Invalid timezone value.") from error

    if offset is None:
        raise ValueError("Invalid timezone value.")

    return offset.total_seconds() / 3600


def _slot_to_utc_intervals(slot, offset_minutes):
    day_index = DAY_TO_INDEX[slot["day"]]
    local_start = day_index * 1440 + _time_to_minutes(slot["start"])
    local_end = day_index * 1440 + _time_to_minutes(slot["end"])

    utc_start = local_start - offset_minutes
    duration = local_end - local_start

    normalized_start = utc_start % WEEK_MINUTES
    normalized_end = normalized_start + duration

    if normalized_end <= WEEK_MINUTES:
        return [(normalized_start, normalized_end)]

    return [
        (normalized_start, WEEK_MINUTES),
        (0, normalized_end - WEEK_MINUTES),
    ]


def _slots_to_week_intervals(slots, timezone_offset_hours):
    offset_minutes = int(round(timezone_offset_hours * 60))
    intervals = []
    for slot in slots:
        intervals.extend(_slot_to_utc_intervals(slot, offset_minutes))
    return intervals


def _overlap_minutes(interval_a, interval_b):
    start = max(interval_a[0], interval_b[0])
    end = min(interval_a[1], interval_b[1])
    return max(0, end - start)


def _score_match(waitlist_slots, waitlist_offset_hours, tutor_slots, tutor_offset_hours):
    waitlist_intervals = _slots_to_week_intervals(waitlist_slots, waitlist_offset_hours)
    tutor_intervals = _slots_to_week_intervals(tutor_slots, tutor_offset_hours)

    overlap_total = 0
    for waitlist_interval in waitlist_intervals:
        for tutor_interval in tutor_intervals:
            overlap_total += _overlap_minutes(waitlist_interval, tutor_interval)

    timezone_diff = abs(waitlist_offset_hours - tutor_offset_hours)
    return overlap_total, timezone_diff


def _row_to_waitlist_entry(row):
    if not row:
        return None
    return WaitlistEntry(*row)


def create_waitlist_entry(name, email, timezone, availability_slots, notes=""):
    entry_id = random.randint(1000000, 9999999)
    created_at = datetime.utcnow().isoformat() + "Z"

    insert_waitlist_entry(
        entry_id,
        name,
        email,
        timezone,
        serialize_slots(availability_slots),
        notes,
        "open",
        created_at,
    )
    return get_waitlist_entry(entry_id)


def get_waitlist_entry(entry_id):
    return _row_to_waitlist_entry(get_waitlist_row_by_id(entry_id))


def build_waitlist_matches(waitlist_entry, max_matches=5):
    if not waitlist_entry:
        return []

    waitlist_slots = waitlist_entry.availability_slots
    if not waitlist_slots:
        return []

    waitlist_offset = _parse_timezone_offset_hours(waitlist_entry.timezone)

    scored = []
    for tutor in get_tutors():
        tutor_slots = tutor.availability_slots
        if not tutor_slots:
            continue

        try:
            tutor_offset = _parse_timezone_offset_hours(tutor.timezone)
        except ValueError:
            continue

        overlap_minutes, timezone_diff_hours = _score_match(
            waitlist_slots,
            waitlist_offset,
            tutor_slots,
            tutor_offset,
        )

        if overlap_minutes <= 0:
            continue

        scored.append(
            {
                "tutor_id": tutor.id,
                "name": tutor.name,
                "email": tutor.email,
                "timezone": tutor.timezone,
                "timezone_diff_hours": round(timezone_diff_hours, 2),
                "overlap_minutes": overlap_minutes,
                "availability_text": tutor.availability_text,
            }
        )

    scored.sort(key=lambda item: (-item["overlap_minutes"], item["timezone_diff_hours"], item["name"]))
    return scored[:max_matches]
