import random

import stripe
from flask import Blueprint, current_app, request

from backend.api.errors import register_api_error_handlers
from backend.api.openapi import build_openapi_v1_spec
from backend.api.responses import error_response, success_response
from backend.api.schemas import (
    SchemaValidationError,
    schema_error_response,
    validate_complete_payload,
    validate_redeem_payload,
    validate_tutor_create_payload,
)
from backend.api.validation import parse_json_payload
from backend.domain.availability import serialize_slots
from backend.domain.order import get, order_exists, update
from backend.domain.session import book, booking_exists, complete_session
from backend.domain.session_timeline import build_session_timeline
from backend.domain.tutor import Tutor, get_tutors, tutor_exists
from backend.jobs import run_due_reminders_once
from backend.observability import log_action_event

from ..services.payments import create_checkout_session

api_v1_bp = Blueprint("api_v1", __name__, url_prefix="/api/v1")
register_api_error_handlers(api_v1_bp)


@api_v1_bp.route("/health")
def api_health_v1():
    return success_response({"status": "ok", "version": "v1"})


@api_v1_bp.route("/openapi.json", methods=["GET"])
def api_openapi_v1():
    return success_response({"spec": build_openapi_v1_spec()})


@api_v1_bp.route("/tutors")
def api_tutors_v1():
    tutors = [
        {
            "name": tutor.name,
            "timezone": tutor.timezone,
            "email": tutor.email,
            "about": tutor.about,
            "content": tutor.content,
            "schedule": tutor.schedule,
            "id": tutor.id,
            "quality": tutor.quality,
        }
        for tutor in get_tutors()
    ]
    return success_response({"tutors": tutors})


@api_v1_bp.route("/tutors", methods=["POST"])
def api_new_tutor_v1():
    payload, payload_error = parse_json_payload(request)
    if payload_error:
        return payload_error

    try:
        values = validate_tutor_create_payload(payload)
    except SchemaValidationError as error:
        return schema_error_response(error)

    timezone = values["timezone"]
    if timezone and timezone[0] not in {"-", "+"}:
        timezone = f"+{timezone}"

    schedule = values.get("schedule")
    if values.get("availability_slots") is not None:
        schedule = serialize_slots(values["availability_slots"])

    tutor_id = random.randint(1000000, 9999999)

    Tutor(
        values["name"],
        f"UTC{timezone}",
        values["email"],
        values["about"],
        values["content"],
        0,
        schedule,
        tutor_id,
        "pending",
    ).store()

    log_action_event(
        "tutor.created",
        details={"tutor_id": tutor_id, "email": values["email"]},
    )

    return success_response(
        {
            "tutor_id": tutor_id,
            "status": "pending",
        },
        message="Tutor application submitted successfully and is pending review.",
        code=201,
    )


@api_v1_bp.route("/create-checkout-session", methods=["POST"])
def api_create_checkout_session_v1():
    try:
        checkout_session = create_checkout_session(request.host_url, current_app.config.get("PRICE_ID"))
    except Exception as error:
        current_app.logger.exception("Checkout session creation failed")
        log_action_event("checkout.session.create", status="error", details={"error": str(error)})
        return error_response(str(error), code=500, error_code="CHECKOUT_SESSION_ERROR")

    log_action_event("checkout.session.create", details={"checkout_url": checkout_session.url})
    return success_response({"checkout_url": checkout_session.url})


@api_v1_bp.route("/redeem-session", methods=["POST"])
def api_redeem_session_v1():
    payload, payload_error = parse_json_payload(request)
    if payload_error:
        return payload_error

    try:
        values = validate_redeem_payload(payload)
    except SchemaValidationError as error:
        return schema_error_response(error)

    id_ = values["id"]
    tutor_id = values["tutor_id"]
    notes = values["notes"]
    session_start = values["session_start"]
    timezone_offset_minutes = values["timezone_offset_minutes"]

    if not order_exists(id_):
        return error_response("Invalid Redeem ID", code=400, error_code="INVALID_REDEEM_ID")

    if not tutor_exists(tutor_id):
        return error_response("Invalid Tutor ID", code=400, error_code="INVALID_TUTOR_ID")

    order = get(id_)
    if order.redeemed == 1:
        return error_response("Already Redeemed", code=400, error_code="ALREADY_REDEEMED")

    try:
        tutor_email = book(id_, tutor_id, notes, session_start, timezone_offset_minutes)
    except stripe.error.InvalidRequestError:
        return error_response("Invalid Purchase Code", code=400, error_code="INVALID_PURCHASE_CODE")
    except Exception as error:
        current_app.logger.exception("Redeem session failed")
        log_action_event("session.redeem", status="error", details={"purchase_code": id_, "error": str(error)})
        return error_response(str(error), code=500, error_code="REDEEM_SESSION_ERROR")

    order.redeemed = 1
    update(order)

    timeline = build_session_timeline(order, scheduled=booking_exists(id_))
    log_action_event("session.redeem", details={"purchase_code": id_, "tutor_id": tutor_id})

    return success_response(
        {
            "tutor_email": tutor_email,
            "purchase_code": id_,
            "tutor_id": tutor_id,
            "timeline": timeline,
        },
        message="Successfully redeemed",
    )


@api_v1_bp.route("/complete-session", methods=["POST"])
def api_complete_session_v1():
    payload, payload_error = parse_json_payload(request)
    if payload_error:
        return payload_error

    try:
        values = validate_complete_payload(payload)
    except SchemaValidationError as error:
        return schema_error_response(error)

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
        log_action_event("session.complete", status="error", details={"purchase_code": id_, "error": str(error)})
        return error_response(str(error), code=500, error_code="COMPLETE_SESSION_ERROR")

    order.completed = 1
    update(order)

    timeline = build_session_timeline(order, scheduled=booking_exists(id_))
    log_action_event("session.complete", details={"purchase_code": id_})

    return success_response(
        {
            "purchase_code": id_,
            "timeline": timeline,
        },
        message="Successfully completed session",
    )


@api_v1_bp.route("/session-status/<id_>", methods=["GET"])
def api_session_status_v1(id_):
    if not id_ or not order_exists(id_):
        return error_response("Invalid Purchase Code", code=404, error_code="INVALID_PURCHASE_CODE")

    order = get(id_)
    timeline = build_session_timeline(order, scheduled=booking_exists(id_))

    return success_response(
        {
            "purchase_code": id_,
            "current_state": timeline["current_state"],
            "steps": timeline["steps"],
        }
    )


@api_v1_bp.route("/jobs/reminders/run", methods=["POST"])
def api_run_reminders_v1():
    configured_api_key = str(current_app.config.get("ADMIN_API_KEY") or "").strip()
    if configured_api_key:
        provided_api_key = str(request.headers.get("X-Admin-Key") or "").strip()
        if provided_api_key != configured_api_key:
            log_action_event("jobs.reminders.run", status="error", details={"reason": "unauthorized"})
            return error_response("Unauthorized", code=401, error_code="UNAUTHORIZED")

    reminder_count = run_due_reminders_once()
    return success_response({"reminders_sent": reminder_count}, message="Reminder job completed")
