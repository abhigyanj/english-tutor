import random
import re
from hmac import compare_digest

import stripe
from flask import Blueprint, current_app, request

from backend.api.errors import register_api_error_handlers
from backend.api.responses import error_response, success_response
from backend.api.validation import parse_json_payload, read_required_string_fields
from backend.domain.availability import parse_slots_from_payload, serialize_slots
from backend.domain.order import Order, email_sent, funnel_metrics, get, order_exists, store, update
from backend.domain.session import (
    book,
    booking_exists,
    complete_session_with_details,
    get_student_session_history,
    get_tutor_session_history,
)
from backend.domain.session_timeline import build_session_timeline
from backend.domain.tutor import Tutor, get_tutor_by_id, get_tutors, moderate_tutor_application, tutor_exists
from backend.domain.waitlist import build_waitlist_matches, create_waitlist_entry, get_waitlist_entry
from backend.integrations.email_tools import send_mail
from backend.repos.admin_repo import (
    ALLOWED_DISPUTE_STATUSES,
    get_admin_report_summary,
    get_all_disputes,
    get_dispute_by_id,
    update_dispute_status,
)
from backend.repos.consultation_repo import insert_consultation_request
from backend.repos.feedback_repo import get_public_testimonials
from backend.repos.tutor_repo import delete_tutor, update_tutor

from ..services.payments import create_checkout_session

api_bp = Blueprint("api", __name__, url_prefix="/api")
register_api_error_handlers(api_bp)
_EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def _require_admin_key():
    configured_api_key = str(current_app.config.get("ADMIN_API_KEY") or "").strip()
    if not configured_api_key:
        return error_response(
            "Admin access is disabled until ADMIN_API_KEY is configured.",
            code=503,
            error_code="ADMIN_ACCESS_DISABLED",
        )

    provided_api_key = str(request.headers.get("X-Admin-Key") or "").strip()
    if not compare_digest(provided_api_key, configured_api_key):
        return error_response("Unauthorized", code=401, error_code="UNAUTHORIZED")

    return None


def _normalize_email(value):
    return str(value or "").strip().lower()


def _read_email_field(payload, field_name="email", label="Email"):
    email = _normalize_email(payload.get(field_name))
    if not email:
        return None, error_response(
            "Missing required fields.",
            code=400,
            error_code="VALIDATION_ERROR",
            details={"missing": [field_name]},
        )
    if not _EMAIL_PATTERN.match(email):
        return None, error_response(f"{label} must be a valid email address.", code=400, error_code="INVALID_EMAIL")
    return email, None


def _require_purchase_code_owner(redeem_id, email):
    try:
        checkout_session = stripe.checkout.Session.retrieve(redeem_id)
    except stripe.error.InvalidRequestError:
        return None, error_response("Invalid Purchase Code", code=400, error_code="INVALID_PURCHASE_CODE")

    customer_email = _normalize_email((checkout_session.get("customer_details") or {}).get("email"))
    if not customer_email or not compare_digest(customer_email, _normalize_email(email)):
        return None, error_response(
            "Purchase Code and email do not match our records.",
            code=403,
            error_code="PURCHASE_CODE_EMAIL_MISMATCH",
        )

    return checkout_session, None


def _require_tutor_email_match(tutor_id, email):
    tutor = get_tutor_by_id(tutor_id, status=None)
    if not tutor:
        return None, error_response("Invalid Tutor ID", code=404, error_code="INVALID_TUTOR_ID")

    if not compare_digest(_normalize_email(tutor.email), _normalize_email(email)):
        return None, error_response(
            "Tutor ID and email do not match our records.",
            code=403,
            error_code="TUTOR_EMAIL_MISMATCH",
        )

    return tutor, None


def _serialize_dispute(row):
    return {
        "id": row[0],
        "purchase_code": row[1],
        "reporter_email": row[2],
        "description": row[3],
        "status": row[4],
        "created_at": row[5],
        "updated_at": row[6],
        "resolution_notes": row[7],
    }


@api_bp.route("/health")
def api_health():
    return success_response({"status": "ok"})


@api_bp.route("/tutors")
def api_tutors():
    tutors = [
        {
            "name": tutor.name,
            "timezone": tutor.timezone,
            "about": tutor.about,
            "content": tutor.content,
            "schedule": tutor.availability_text,
            "availability_slots": tutor.availability_slots,
            "id": tutor.id,
            "quality": tutor.quality,
        }
        for tutor in get_tutors()
    ]
    return success_response({"tutors": tutors})


@api_bp.route("/testimonials", methods=["GET"])
def api_testimonials():
    limit_raw = request.args.get("limit") or "6"
    try:
        limit = max(1, min(int(limit_raw), 12))
    except ValueError:
        limit = 6

    return success_response({"testimonials": get_public_testimonials(limit=limit)})


@api_bp.route("/consultations", methods=["POST"])
def api_consultations_create():
    payload, payload_error = parse_json_payload(request)
    if payload_error:
        return payload_error

    values, values_error = read_required_string_fields(
        payload,
        ["name", "email", "timezone", "current_level", "goal", "challenge", "preferred_focus"],
    )
    if values_error:
        return values_error

    notes = str(payload.get("notes") or "").strip()
    result = insert_consultation_request(
        values["name"],
        values["email"],
        values["timezone"],
        values["current_level"],
        values["goal"],
        values["challenge"],
        values["preferred_focus"],
        notes,
    )

    return success_response(
        {"consultation_request": result},
        message="Your free diagnostic request has been submitted.",
        code=201,
    )


@api_bp.route("/tutors/<tutor_id>", methods=["GET"])
def api_tutor_by_id(tutor_id):
    tutor = get_tutor_by_id(tutor_id)
    if not tutor:
        return error_response("Tutor not found", code=404, error_code="TUTOR_NOT_FOUND")

    return success_response(
        {
            "tutor": {
                "name": tutor.name,
                "timezone": tutor.timezone,
                "about": tutor.about,
                "content": tutor.content,
                "schedule": tutor.availability_text,
                "availability_slots": tutor.availability_slots,
                "id": tutor.id,
                "status": tutor.status,
                "quality": tutor.quality,
            }
        }
    )


@api_bp.route("/tutors", methods=["POST"])
def api_new_tutor():
    payload, payload_error = parse_json_payload(request)
    if payload_error:
        return payload_error

    values, values_error = read_required_string_fields(
        payload,
        ["name", "timezone", "email", "about", "content"],
    )
    if values_error:
        return values_error

    name = values["name"]
    timezone = values["timezone"]
    email = values["email"]
    about = values["about"]
    content = values["content"]

    try:
        availability_slots = parse_slots_from_payload(payload)
    except ValueError as error:
        return error_response(str(error), code=400, error_code="VALIDATION_ERROR")

    if availability_slots is None:
        schedule_fallback = str(payload.get("schedule") or "").strip()
        if not schedule_fallback:
            return error_response(
                "Missing required fields.",
                code=400,
                error_code="VALIDATION_ERROR",
                details={"missing": ["availability_slots"]},
            )
        schedule = schedule_fallback
    else:
        schedule = serialize_slots(availability_slots)

    if timezone[0] not in {"-", "+"}:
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
        "pending",
    ).store()

    return success_response(
        {
            "tutor_id": tutor_id,
            "status": "pending",
        },
        message="Tutor application submitted successfully and is pending review.",
        code=201,
    )


@api_bp.route("/waitlist", methods=["POST"])
def api_waitlist_create():
    payload, payload_error = parse_json_payload(request)
    if payload_error:
        return payload_error

    values, values_error = read_required_string_fields(payload, ["name", "email", "timezone"])
    if values_error:
        return values_error

    try:
        availability_slots = parse_slots_from_payload(payload)
    except ValueError as error:
        return error_response(str(error), code=400, error_code="VALIDATION_ERROR")

    if availability_slots is None:
        return error_response(
            "Missing required fields.",
            code=400,
            error_code="VALIDATION_ERROR",
            details={"missing": ["availability_slots"]},
        )

    notes = str(payload.get("notes") or "").strip()

    try:
        entry = create_waitlist_entry(
            values["name"],
            values["email"],
            values["timezone"],
            availability_slots,
            notes,
        )
        matches = build_waitlist_matches(entry)
    except ValueError as error:
        return error_response(str(error), code=400, error_code="VALIDATION_ERROR")

    return success_response(
        {
            "waitlist_entry": {
                "id": entry.id,
                "name": entry.name,
                "timezone": entry.timezone,
                "availability_slots": entry.availability_slots,
                "notes": entry.notes,
                "status": entry.status,
                "created_at": entry.created_at,
            },
            "matches": matches,
        },
        message="Added to waitlist and generated tutor matches.",
        code=201,
    )


@api_bp.route("/waitlist/<entry_id>/matches", methods=["GET"])
def api_waitlist_matches(entry_id):
    entry = get_waitlist_entry(entry_id)
    if not entry:
        return error_response("Waitlist entry not found.", code=404, error_code="WAITLIST_NOT_FOUND")

    try:
        matches = build_waitlist_matches(entry)
    except ValueError as error:
        return error_response(str(error), code=400, error_code="VALIDATION_ERROR")

    return success_response(
        {
            "waitlist_entry": {
                "id": entry.id,
                "name": entry.name,
                "timezone": entry.timezone,
                "availability_slots": entry.availability_slots,
                "notes": entry.notes,
                "status": entry.status,
                "created_at": entry.created_at,
            },
            "matches": matches,
        }
    )


@api_bp.route("/admin/tutor-applications", methods=["GET"])
def api_tutor_applications():
    admin_error = _require_admin_key()
    if admin_error:
        return admin_error

    status = (request.args.get("status") or "pending").strip().lower()
    allowed = {"pending", "approved", "rejected"}
    if status not in allowed:
        return error_response("Invalid status filter", code=400, error_code="INVALID_STATUS")

    tutors = [
        {
            "name": tutor.name,
            "timezone": tutor.timezone,
            "email": tutor.email,
            "about": tutor.about,
            "content": tutor.content,
            "schedule": tutor.availability_text,
            "availability_slots": tutor.availability_slots,
            "id": tutor.id,
            "status": tutor.status,
        }
        for tutor in get_tutors(status=status)
    ]

    return success_response({"status": status, "tutors": tutors})


@api_bp.route("/admin/reports", methods=["GET"])
def api_admin_reports():
    admin_error = _require_admin_key()
    if admin_error:
        return admin_error

    summary = get_admin_report_summary()
    return success_response({"summary": summary})


@api_bp.route("/admin/tutors", methods=["GET"])
def api_admin_tutors():
    admin_error = _require_admin_key()
    if admin_error:
        return admin_error

    tutors = [
        {
            "name": tutor.name,
            "timezone": tutor.timezone,
            "email": tutor.email,
            "about": tutor.about,
            "content": tutor.content,
            "schedule": tutor.availability_text,
            "availability_slots": tutor.availability_slots,
            "id": tutor.id,
            "status": tutor.status,
            "quality": tutor.quality,
        }
        for tutor in get_tutors(status=None)
    ]

    return success_response({"tutors": tutors})


@api_bp.route("/admin/tutors/<tutor_id>", methods=["PATCH"])
def api_admin_update_tutor(tutor_id):
    admin_error = _require_admin_key()
    if admin_error:
        return admin_error

    payload, payload_error = parse_json_payload(request)
    if payload_error:
        return payload_error

    values, values_error = read_required_string_fields(
        payload,
        ["name", "timezone", "email", "about", "content", "schedule"],
    )
    if values_error:
        return values_error

    if not tutor_exists(tutor_id, status=None):
        return error_response("Tutor not found", code=404, error_code="TUTOR_NOT_FOUND")

    update_tutor(
        tutor_id,
        values["name"],
        values["timezone"],
        values["email"],
        values["about"],
        values["content"],
        values["schedule"],
    )

    return success_response({"tutor_id": tutor_id}, message="Tutor updated")


@api_bp.route("/admin/tutors/<tutor_id>", methods=["DELETE"])
def api_admin_delete_tutor(tutor_id):
    admin_error = _require_admin_key()
    if admin_error:
        return admin_error

    if not tutor_exists(tutor_id, status=None):
        return error_response("Tutor not found", code=404, error_code="TUTOR_NOT_FOUND")

    delete_tutor(tutor_id)
    return success_response({"tutor_id": tutor_id}, message="Tutor deleted")


@api_bp.route("/admin/disputes", methods=["GET"])
def api_admin_disputes():
    admin_error = _require_admin_key()
    if admin_error:
        return admin_error

    disputes = [_serialize_dispute(dispute) for dispute in get_all_disputes()]
    return success_response({"disputes": disputes})


@api_bp.route("/admin/disputes/<int:dispute_id>", methods=["PATCH"])
def api_admin_update_dispute(dispute_id):
    admin_error = _require_admin_key()
    if admin_error:
        return admin_error

    payload, payload_error = parse_json_payload(request)
    if payload_error:
        return payload_error

    status = str(payload.get("status") or "").strip()
    resolution_notes = str(payload.get("resolution_notes") or "").strip()

    if status not in ALLOWED_DISPUTE_STATUSES:
        return error_response(
            "Invalid dispute status",
            code=400,
            error_code="VALIDATION_ERROR",
            details={"allowed": sorted(ALLOWED_DISPUTE_STATUSES)},
        )

    dispute = get_dispute_by_id(dispute_id)
    if not dispute:
        return error_response("Dispute not found", code=404, error_code="DISPUTE_NOT_FOUND")

    update_dispute_status(dispute_id, status, resolution_notes)
    return success_response({"dispute_id": dispute_id}, message="Dispute updated")


def _api_moderate_tutor(tutor_id, status):
    admin_error = _require_admin_key()
    if admin_error:
        return admin_error

    tutor = get_tutor_by_id(tutor_id, status=None)
    if not tutor:
        return error_response("Tutor not found", code=404, error_code="TUTOR_NOT_FOUND")

    moderate_tutor_application(tutor_id, status)
    return success_response(
        {
            "tutor_id": tutor_id,
            "status": status,
        },
        message=f"Tutor application {status}",
    )


@api_bp.route("/admin/tutor-applications/<tutor_id>/approve", methods=["POST"])
def api_approve_tutor(tutor_id):
    return _api_moderate_tutor(tutor_id, "approved")


@api_bp.route("/admin/tutor-applications/<tutor_id>/reject", methods=["POST"])
def api_reject_tutor(tutor_id):
    return _api_moderate_tutor(tutor_id, "rejected")


@api_bp.route("/create-checkout-session", methods=["POST"])
def api_create_checkout_session():
    payload = request.get_json(silent=True) or {}
    checkout_context = {}

    for key in ("tutor_id", "day", "time"):
        value = str(payload.get(key) or "").strip()
        if value:
            checkout_context[key] = value

    try:
        checkout_session = create_checkout_session(
            request.host_url,
            current_app.config.get("PRICE_ID"),
            checkout_context=checkout_context,
        )
    except Exception as error:
        current_app.logger.exception("Checkout session creation failed")
        return error_response(str(error), code=500, error_code="CHECKOUT_SESSION_ERROR")

    return success_response({"checkout_url": checkout_session.url})


@api_bp.route("/stripe/webhook", methods=["POST"])
def api_stripe_webhook():
    payload = request.get_data()
    signature = request.headers.get("Stripe-Signature", "")
    webhook_secret = current_app.config.get("STRIPE_WEBHOOK_SECRET")

    if not webhook_secret:
        current_app.logger.error("STRIPE_WEBHOOK_SECRET is not configured")
        return "Webhook secret is not configured", 500

    try:
        event = stripe.Webhook.construct_event(payload, signature, webhook_secret)
    except ValueError:
        return "Invalid payload", 400
    except stripe.error.SignatureVerificationError:
        return "Invalid signature", 400

    event_type = event.get("type")
    if event_type not in {"checkout.session.completed", "checkout.session.async_payment_succeeded"}:
        return "", 200

    session = event.get("data", {}).get("object", {})
    session_id = str(session.get("id") or "").strip()
    email = str((session.get("customer_details") or {}).get("email") or "").strip()

    if not session_id:
        return "Missing session id", 400

    if not order_exists(session_id):
        store(Order(session_id, 0, 0, 0))

    if email and not email_sent(session_id):
        send_mail(
            email,
            "Purchase Code for 1 hour session",
            f"The Purchase Code for the purchased session is: {session_id}",
        )
        order = get(session_id)
        if order:
            order.email_sent = 1
            update(order)

    return "", 200


@api_bp.route("/redeem-session", methods=["POST"])
def api_redeem_session():
    payload, payload_error = parse_json_payload(request)
    if payload_error:
        return payload_error

    values, values_error = read_required_string_fields(payload, ["id", "tutor_id", "session_start"])
    if values_error:
        return values_error
    email, email_error = _read_email_field(payload, "email", "Checkout email")
    if email_error:
        return email_error

    id_ = values["id"]
    tutor_id = values["tutor_id"]
    session_start = values["session_start"]
    notes = str(payload.get("notes") or "").strip()
    timezone_offset_minutes = payload.get("timezone_offset_minutes")

    if not order_exists(id_):
        return error_response("Invalid Redeem ID", code=400, error_code="INVALID_REDEEM_ID")

    if not tutor_exists(tutor_id):
        return error_response("Invalid Tutor ID", code=400, error_code="INVALID_TUTOR_ID")

    order = get(id_)
    if order.redeemed == 1:
        return error_response("Already Redeemed", code=400, error_code="ALREADY_REDEEMED")

    _, owner_error = _require_purchase_code_owner(id_, email)
    if owner_error:
        return owner_error

    try:
        tutor_email = book(id_, tutor_id, notes, session_start, timezone_offset_minutes)
    except stripe.error.InvalidRequestError:
        return error_response("Invalid Purchase Code", code=400, error_code="INVALID_PURCHASE_CODE")
    except Exception as error:
        current_app.logger.exception("Redeem session failed")
        return error_response(str(error), code=500, error_code="REDEEM_SESSION_ERROR")

    order.redeemed = 1
    update(order)

    timeline = build_session_timeline(order, scheduled=booking_exists(id_))

    return success_response(
        {
            "tutor_email": tutor_email,
            "purchase_code": id_,
            "tutor_id": tutor_id,
            "timeline": timeline,
        },
        message="Successfully redeemed",
    )


@api_bp.route("/complete-session", methods=["POST"])
def api_complete_session():
    payload, payload_error = parse_json_payload(request)
    if payload_error:
        return payload_error

    values, values_error = read_required_string_fields(payload, ["id", "rating"])
    if values_error:
        return values_error
    email, email_error = _read_email_field(payload, "email", "Checkout email")
    if email_error:
        return email_error

    id_ = values["id"]
    note = str(payload.get("note") or payload.get("notes") or "").strip()
    share_publicly = bool(payload.get("share_publicly"))
    display_name = str(payload.get("display_name") or "").strip()
    public_quote = str(payload.get("public_quote") or "").strip()
    referral_name = str(payload.get("referral_name") or "").strip()
    referral_email = str(payload.get("referral_email") or "").strip()
    referral_note = str(payload.get("referral_note") or "").strip()

    try:
        rating = int(values["rating"])
    except ValueError:
        return error_response("Rating must be an integer between 1 and 5", code=400, error_code="INVALID_RATING")

    if rating < 1 or rating > 5:
        return error_response("Rating must be between 1 and 5", code=400, error_code="INVALID_RATING")

    if not booking_exists(id_):
        return error_response("Invalid Purchase Code", code=400, error_code="INVALID_PURCHASE_CODE")

    order = get(id_)
    if order.completed == 1:
        return error_response("Already Completed", code=400, error_code="ALREADY_COMPLETED")

    _, owner_error = _require_purchase_code_owner(id_, email)
    if owner_error:
        return owner_error

    try:
        completion_result = complete_session_with_details(
            id_,
            rating,
            note,
            share_publicly,
            display_name,
            public_quote,
            referral_name,
            referral_email,
            referral_note,
        )
    except stripe.error.InvalidRequestError:
        return error_response("Invalid Purchase Code", code=400, error_code="INVALID_PURCHASE_CODE")
    except Exception as error:
        current_app.logger.exception("Complete session failed")
        return error_response(str(error), code=500, error_code="COMPLETE_SESSION_ERROR")

    order.completed = 1
    update(order)

    timeline = build_session_timeline(order, scheduled=booking_exists(id_))

    return success_response(
        {
            "purchase_code": id_,
            "timeline": timeline,
            **completion_result,
        },
        message="Successfully completed session",
    )


@api_bp.route("/session-status", methods=["POST"])
def api_session_status():
    payload, payload_error = parse_json_payload(request)
    if payload_error:
        return payload_error

    values, values_error = read_required_string_fields(payload, ["id"])
    if values_error:
        return values_error
    email, email_error = _read_email_field(payload, "email", "Checkout email")
    if email_error:
        return email_error

    id_ = values["id"]
    if not id_ or not order_exists(id_):
        return error_response("Invalid Purchase Code", code=404, error_code="INVALID_PURCHASE_CODE")

    _, owner_error = _require_purchase_code_owner(id_, email)
    if owner_error:
        return owner_error

    order = get(id_)
    timeline = build_session_timeline(order, scheduled=booking_exists(id_))

    return success_response(
        {
            "purchase_code": id_,
            "current_state": timeline["current_state"],
            "steps": timeline["steps"],
        }
    )


@api_bp.route("/analytics/funnel", methods=["GET"])
def api_analytics_funnel():
    admin_error = _require_admin_key()
    if admin_error:
        return admin_error

    metrics = funnel_metrics()

    purchased = metrics["purchased"]
    redeemed = metrics["redeemed"]
    completed = metrics["completed"]

    purchase_to_redeem = round((redeemed / purchased) * 100, 2) if purchased else 0.0
    redeem_to_complete = round((completed / redeemed) * 100, 2) if redeemed else 0.0
    purchase_to_complete = round((completed / purchased) * 100, 2) if purchased else 0.0

    return success_response(
        {
            "counts": metrics,
            "rates": {
                "purchase_to_redeem": purchase_to_redeem,
                "redeem_to_complete": redeem_to_complete,
                "purchase_to_complete": purchase_to_complete,
            },
            "drop_off": {
                "purchase_to_redeem": purchased - redeemed,
                "redeem_to_complete": redeemed - completed,
            },
        }
    )


@api_bp.route("/session-history/student", methods=["POST"])
def api_student_session_history():
    payload, payload_error = parse_json_payload(request)
    if payload_error:
        return payload_error

    values, values_error = read_required_string_fields(payload, ["purchase_code"])
    if values_error:
        return values_error
    email, email_error = _read_email_field(payload, "email", "Checkout email")
    if email_error:
        return email_error

    purchase_code = values["purchase_code"]
    _, owner_error = _require_purchase_code_owner(purchase_code, email)
    if owner_error:
        return owner_error

    history = get_student_session_history(purchase_code)

    if not history:
        return error_response("Invalid Purchase Code", code=404, error_code="INVALID_PURCHASE_CODE")

    return success_response(history)


@api_bp.route("/session-history/tutor", methods=["POST"])
def api_tutor_session_history():
    payload, payload_error = parse_json_payload(request)
    if payload_error:
        return payload_error

    values, values_error = read_required_string_fields(payload, ["tutor_id"])
    if values_error:
        return values_error
    email, email_error = _read_email_field(payload, "email", "Tutor email")
    if email_error:
        return email_error

    tutor_id = values["tutor_id"]
    _, owner_error = _require_tutor_email_match(tutor_id, email)
    if owner_error:
        return owner_error

    history = get_tutor_session_history(tutor_id)

    if not history:
        return error_response("Invalid Tutor ID", code=404, error_code="INVALID_TUTOR_ID")

    return success_response(history)
