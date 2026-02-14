import random

import stripe
from flask import Blueprint, current_app, request

from backend.api.errors import register_api_error_handlers
from backend.api.responses import error_response, success_response
from backend.api.validation import parse_json_payload, read_required_string_fields
from backend.domain.order import get, order_exists, update
from backend.domain.session import book, booking_exists, complete_session
from backend.domain.tutor import Tutor, get_tutors, tutor_exists

from ..services.payments import create_checkout_session

api_bp = Blueprint("api", __name__, url_prefix="/api")
register_api_error_handlers(api_bp)


@api_bp.route("/health")
def api_health():
    return success_response({"status": "ok"})


@api_bp.route("/tutors")
def api_tutors():
    tutors = [
        {
            "name": tutor.name,
            "timezone": tutor.timezone,
            "email": tutor.email,
            "about": tutor.about,
            "content": tutor.content,
            "schedule": tutor.schedule,
            "id": tutor.id,
        }
        for tutor in get_tutors()
    ]
    return success_response({"tutors": tutors})


@api_bp.route("/tutors", methods=["POST"])
def api_new_tutor():
    payload, payload_error = parse_json_payload(request)
    if payload_error:
        return payload_error

    values, values_error = read_required_string_fields(
        payload,
        ["name", "timezone", "email", "about", "content", "schedule"],
    )
    if values_error:
        return values_error

    name = values["name"]
    timezone = values["timezone"]
    email = values["email"]
    about = values["about"]
    content = values["content"]
    schedule = values["schedule"]

    if timezone[0] != "-" and timezone[0] != "+":
        timezone = f"+{timezone}"

    tutor_id = random.randint(1000000, 9999999)

    Tutor(
        name,
        f"UTC{timezone}",
        email,
        about,
        content,
        0,
        schedule,
        tutor_id,
    ).store()

    return success_response(
        {
            "tutor_id": tutor_id,
        },
        message="Tutor profile submitted successfully.",
        code=201,
    )


@api_bp.route("/create-checkout-session", methods=["POST"])
def api_create_checkout_session():
    try:
        checkout_session = create_checkout_session(request.host_url, current_app.config.get("PRICE_ID"))
    except Exception as error:
        current_app.logger.exception("Checkout session creation failed")
        return error_response(str(error), code=500, error_code="CHECKOUT_SESSION_ERROR")

    return success_response({"checkout_url": checkout_session.url})


@api_bp.route("/redeem-session", methods=["POST"])
def api_redeem_session():
    payload, payload_error = parse_json_payload(request)
    if payload_error:
        return payload_error

    values, values_error = read_required_string_fields(payload, ["id", "tutor_id"])
    if values_error:
        return values_error

    id_ = values["id"]
    tutor_id = values["tutor_id"]
    notes = str(payload.get("notes") or "").strip()

    if not order_exists(id_):
        return error_response("Invalid Redeem ID", code=400, error_code="INVALID_REDEEM_ID")

    if not tutor_exists(tutor_id):
        return error_response("Invalid Tutor ID", code=400, error_code="INVALID_TUTOR_ID")

    order = get(id_)
    if order.redeemed == 1:
        return error_response("Already Redeemed", code=400, error_code="ALREADY_REDEEMED")

    try:
        tutor_email = book(id_, tutor_id, notes)
    except stripe.error.InvalidRequestError:
        return error_response("Invalid Purchase Code", code=400, error_code="INVALID_PURCHASE_CODE")
    except Exception as error:
        current_app.logger.exception("Redeem session failed")
        return error_response(str(error), code=500, error_code="REDEEM_SESSION_ERROR")

    order.redeemed = 1
    update(order)

    return success_response(
        {
            "tutor_email": tutor_email,
            "purchase_code": id_,
            "tutor_id": tutor_id,
        },
        message="Successfully redeemed",
    )


@api_bp.route("/complete-session", methods=["POST"])
def api_complete_session():
    payload, payload_error = parse_json_payload(request)
    if payload_error:
        return payload_error

    values, values_error = read_required_string_fields(payload, ["id"])
    if values_error:
        return values_error

    id_ = values["id"]

    if not booking_exists(id_):
        return error_response("Invalid Purchase Code", code=400, error_code="INVALID_PURCHASE_CODE")

    order = get(id_)
    if order.completed == 1:
        return error_response("Already Completed", code=400, error_code="ALREADY_COMPLETED")

    try:
        complete_session(id_)
    except stripe.error.InvalidRequestError:
        return error_response("Invalid Purchase Code", code=400, error_code="INVALID_PURCHASE_CODE")
    except Exception as error:
        current_app.logger.exception("Complete session failed")
        return error_response(str(error), code=500, error_code="COMPLETE_SESSION_ERROR")

    order.completed = 1
    update(order)

    return success_response(
        {
            "purchase_code": id_,
        },
        message="Successfully completed session",
    )
