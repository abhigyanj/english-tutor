from datetime import datetime

from backend.api.responses import error_response
from backend.domain.availability import parse_slots_from_payload


class SchemaValidationError(Exception):
    def __init__(self, fields):
        self.fields = fields
        super().__init__("Validation failed")


def _as_string(payload, field, required=True):
    value = payload.get(field)
    if value is None:
        if required:
            return None, f"{field} is required"
        return "", None

    cleaned = str(value).strip()
    if required and not cleaned:
        return None, f"{field} is required"
    return cleaned, None


def _as_int(payload, field, required=True):
    raw = payload.get(field)
    if raw is None:
        if required:
            return None, f"{field} is required"
        return None, None

    try:
        return int(raw), None
    except (TypeError, ValueError):
        return None, f"{field} must be an integer"


def _as_iso_datetime(payload, field, required=True):
    raw, error = _as_string(payload, field, required=required)
    if error:
        return None, error
    if not raw:
        return None, None

    normalized = raw.replace("Z", "+00:00")
    try:
        datetime.fromisoformat(normalized)
        return raw, None
    except ValueError:
        return None, f"{field} must be a valid ISO datetime"


def validate_tutor_create_payload(payload):
    errors = {}
    values = {}

    for field in ["name", "timezone", "email", "about", "content"]:
        value, error = _as_string(payload, field, required=True)
        if error:
            errors[field] = error
        else:
            values[field] = value

    schedule, schedule_error = _as_string(payload, "schedule", required=False)
    if schedule_error:
        errors["schedule"] = schedule_error
    elif schedule:
        values["schedule"] = schedule

    try:
        availability_slots = parse_slots_from_payload(payload)
    except ValueError as error:
        errors["availability_slots"] = str(error)
        availability_slots = None

    if availability_slots is not None:
        values["availability_slots"] = availability_slots

    if not values.get("schedule") and values.get("availability_slots") is None:
        errors["schedule"] = "schedule or availability_slots is required"

    if errors:
        raise SchemaValidationError(errors)

    return values


def validate_redeem_payload(payload):
    errors = {}
    values = {}

    id_, id_error = _as_string(payload, "id", required=True)
    tutor_id, tutor_error = _as_string(payload, "tutor_id", required=True)
    notes, _ = _as_string(payload, "notes", required=False)
    session_start, start_error = _as_iso_datetime(payload, "session_start", required=True)
    timezone_offset_minutes, offset_error = _as_int(payload, "timezone_offset_minutes", required=False)

    if id_error:
        errors["id"] = id_error
    if tutor_error:
        errors["tutor_id"] = tutor_error
    if start_error:
        errors["session_start"] = start_error
    if offset_error:
        errors["timezone_offset_minutes"] = offset_error

    if errors:
        raise SchemaValidationError(errors)

    values["id"] = id_
    values["tutor_id"] = tutor_id
    values["notes"] = notes
    values["session_start"] = session_start
    values["timezone_offset_minutes"] = timezone_offset_minutes
    return values


def validate_complete_payload(payload):
    id_, error = _as_string(payload, "id", required=True)
    if error:
        raise SchemaValidationError({"id": error})
    return {"id": id_}


def schema_error_response(error):
    return error_response(
        "Schema validation failed.",
        code=400,
        error_code="SCHEMA_VALIDATION_ERROR",
        details={"fields": error.fields},
    )
