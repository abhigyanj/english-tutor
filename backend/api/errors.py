from flask import current_app, g
from werkzeug.exceptions import HTTPException

from .responses import error_response


def register_api_error_handlers(api_blueprint):
    @api_blueprint.errorhandler(HTTPException)
    def handle_http_exception(error):
        request_id = getattr(g, "request_id", None)
        return error_response(
            message=error.description or "HTTP error",
            code=error.code or 500,
            error_code="HTTP_ERROR",
            details={"request_id": request_id} if request_id else None,
        )

    @api_blueprint.errorhandler(Exception)
    def handle_unexpected_exception(error):
        request_id = getattr(g, "request_id", None)
        current_app.logger.exception("Unhandled API exception", exc_info=error)
        return error_response(
            message="Internal server error",
            code=500,
            error_code="INTERNAL_ERROR",
            details={"request_id": request_id} if request_id else None,
        )
