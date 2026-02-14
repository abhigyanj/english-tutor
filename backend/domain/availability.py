import json


WEEKDAYS = {
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday",
    "sunday",
}

WEEKDAY_ORDER = {
    "Monday": 0,
    "Tuesday": 1,
    "Wednesday": 2,
    "Thursday": 3,
    "Friday": 4,
    "Saturday": 5,
    "Sunday": 6,
}


def _normalize_day(day):
    value = str(day or "").strip().lower()
    if value not in WEEKDAYS:
        raise ValueError("Invalid day in availability slots.")
    return value.capitalize()


def _normalize_time(time_value):
    value = str(time_value or "").strip()
    if len(value) != 5 or value[2] != ":":
        raise ValueError("Invalid time format in availability slots.")

    hh = value[:2]
    mm = value[3:]

    if not (hh.isdigit() and mm.isdigit()):
        raise ValueError("Invalid time format in availability slots.")

    hour = int(hh)
    minute = int(mm)
    if hour < 0 or hour > 23 or minute < 0 or minute > 59:
        raise ValueError("Invalid time format in availability slots.")

    return f"{hh}:{mm}"


def _time_sort_key(time_value):
    hh, mm = time_value.split(":")
    return int(hh) * 60 + int(mm)


def normalize_slots(slots):
    normalized = []

    for slot in slots or []:
        if not isinstance(slot, dict):
            raise ValueError("Each availability slot must be an object.")

        day = _normalize_day(slot.get("day"))
        start = _normalize_time(slot.get("start"))
        end = _normalize_time(slot.get("end"))

        if _time_sort_key(start) >= _time_sort_key(end):
            raise ValueError("Availability start time must be before end time.")

        normalized.append({"day": day, "start": start, "end": end})

    if not normalized:
        raise ValueError("At least one availability slot is required.")

    return sorted(normalized, key=lambda slot: (WEEKDAY_ORDER[slot["day"]], _time_sort_key(slot["start"])))


def parse_slots_from_form(form_data):
    days = form_data.getlist("availability_day[]")
    starts = form_data.getlist("availability_start[]")
    ends = form_data.getlist("availability_end[]")

    if not (len(days) == len(starts) == len(ends)):
        raise ValueError("Availability slot fields are inconsistent.")

    raw_slots = []
    for day, start, end in zip(days, starts, ends):
        if not str(day or "").strip() and not str(start or "").strip() and not str(end or "").strip():
            continue
        raw_slots.append({"day": day, "start": start, "end": end})

    return normalize_slots(raw_slots)


def parse_slots_from_payload(payload):
    slots = payload.get("availability_slots")
    if slots is None:
        return None

    if not isinstance(slots, list):
        raise ValueError("availability_slots must be an array.")

    return normalize_slots(slots)


def serialize_slots(slots):
    return json.dumps({"version": 1, "slots": slots})


def deserialize_slots(schedule_value):
    if schedule_value is None:
        return []

    raw = str(schedule_value).strip()
    if not raw:
        return []

    try:
        data = json.loads(raw)
    except (TypeError, ValueError):
        return []

    if isinstance(data, dict) and isinstance(data.get("slots"), list):
        try:
            return normalize_slots(data.get("slots"))
        except ValueError:
            return []

    if isinstance(data, list):
        try:
            return normalize_slots(data)
        except ValueError:
            return []

    return []


def slots_to_text(slots):
    if not slots:
        return ""
    return "\n".join([f"{slot['day']} {slot['start']}-{slot['end']}" for slot in slots])
