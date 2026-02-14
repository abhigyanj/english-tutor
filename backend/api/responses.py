from flask import jsonify


def success_response(data=None, message=None, code=200):
    payload = {
        "ok": True,
        "data": data or {},
    }
    if message:
        payload["message"] = message
    return jsonify(payload), code


def error_response(message, code=400, error_code="BAD_REQUEST", details=None):
    payload = {
        "ok": False,
        "error": {
            "code": error_code,
            "message": message,
        },
    }
    if details is not None:
        payload["error"]["details"] = details
    return jsonify(payload), code
