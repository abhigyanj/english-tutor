from backend.api.responses import error_response


def parse_json_payload(request):
    payload = request.get_json(silent=True)
    if payload is None:
        payload = {}

    if not isinstance(payload, dict):
        return None, error_response(
            "Request body must be a JSON object.",
            code=400,
            error_code="INVALID_JSON_BODY",
        )

    return payload, None


def read_required_string_fields(payload, fields):
    cleaned = {}
    missing = []

    for field in fields:
        value = payload.get(field)
        value = "" if value is None else str(value).strip()
        if not value:
            missing.append(field)
        cleaned[field] = value

    if missing:
        return None, error_response(
            "Missing required fields.",
            code=400,
            error_code="VALIDATION_ERROR",
            details={"missing": missing},
        )

    return cleaned, None
