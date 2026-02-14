import json
import time
import uuid

from flask import g, request


def register_request_observability(app):
    @app.before_request
    def assign_request_id():
        g.request_id = str(uuid.uuid4())
        g.request_started_at = time.perf_counter()

    @app.after_request
    def add_request_id_and_log(response):
        request_id = getattr(g, "request_id", None)
        started_at = getattr(g, "request_started_at", None)

        duration_ms = None
        if started_at is not None:
            duration_ms = round((time.perf_counter() - started_at) * 1000, 2)

        event = {
            "event": "http_request",
            "request_id": request_id,
            "method": request.method,
            "path": request.path,
            "status_code": response.status_code,
            "duration_ms": duration_ms,
            "remote_addr": request.remote_addr,
        }
        app.logger.info(json.dumps(event))

        if request_id:
            response.headers["X-Request-ID"] = request_id

        return response
