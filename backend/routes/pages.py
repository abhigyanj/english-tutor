import random
import re
from pathlib import Path
from urllib.parse import urlencode

import stripe
from flask import Blueprint, abort, current_app, redirect, render_template, request, send_from_directory

from backend.domain.availability import parse_slots_from_form, serialize_slots
from backend.domain.order import Order, email_sent, get, order_exists, store, update
from backend.domain.session import book, booking_exists, complete_session
from backend.domain.session_timeline import build_session_timeline
from backend.domain.tutor import Tutor, get_tutors, tutor_exists
from backend.integrations.email_tools import send_mail

from ..services.payments import create_checkout_session

pages_bp = Blueprint("pages", __name__)
REDEEM_CODE_PATTERN = re.compile(r"^cs_(test|live)_[A-Za-z0-9]+$")


def _spa_enabled():
    return bool(current_app.config.get("USE_SPA_FRONTEND"))


def _cleanup_legacy_enabled():
    return bool(current_app.config.get("CLEAN_LEGACY"))


def _serve_spa_index():
    dist_dir = current_app.config.get("SPA_DIST_DIR")
    index_path = Path(dist_dir) / "index.html"

    if not index_path.exists():
        current_app.logger.error("SPA dist not found: %s", index_path)
        abort(500)

    return send_from_directory(dist_dir, "index.html")


def _render_template_or_spa(template_name, **context):
    if _spa_enabled():
        return _serve_spa_index()
    return render_template(template_name, **context)


def _normalize_feedback_status(raw_status):
    if not raw_status:
        return None

    status = str(raw_status).strip().lower()
    if status in {"success", "ok"}:
        return "success"
    if status in {"invalid", "error", "failed", "failure"}:
        return "error"
    if status == "cancel":
        return "cancel"
    return None


def _form_feedback_from_query(default_messages=None):
    status = _normalize_feedback_status(request.args.get("status"))
    if not status:
        return None

    default_messages = default_messages or {}
    reason = str(request.args.get("reason") or "").strip().replace("_", " ")
    message = str(request.args.get("message") or "").strip() or reason or default_messages.get(status, "")

    titles = {
        "success": "Success",
        "error": "Something went wrong",
        "cancel": "Canceled",
    }
    alert_classes = {
        "success": "alert-success",
        "error": "alert-danger",
        "cancel": "alert-warning",
    }

    return {
        "status": status,
        "title": titles[status],
        "alert_class": alert_classes[status],
        "message": message,
        "tutor_email": str(request.args.get("tutor_email") or "").strip(),
        "session_id": str(request.args.get("session_id") or "").strip(),
    }


@pages_bp.route("/")
def home():
    return _render_template_or_spa("home.html")


@pages_bp.route("/about-us")
def about_us():
    return _render_template_or_spa("about.html")


@pages_bp.route("/disclosure")
def disclosure():
    return _render_template_or_spa("disclosure.html")


@pages_bp.route("/contact-us")
def contact_us():
    return _render_template_or_spa("contact_us.html")


@pages_bp.route("/analytics-dashboard")
def analytics_dashboard():
    return _render_template_or_spa("analytics_dashboard.html")


@pages_bp.route("/purchase-session")
def purchase_session():
    feedback = _form_feedback_from_query(
        {
            "success": "Purchase completed successfully.",
            "error": "Unable to complete your purchase.",
            "cancel": "Your checkout was canceled.",
        }
    )
    return _render_template_or_spa("purchase_session.html", form_feedback=feedback)


@pages_bp.route("/complete-session", methods=["GET"])
def complete_session_page():
    feedback = _form_feedback_from_query(
        {
            "success": "Session marked as complete.",
            "error": "Unable to complete the session.",
        }
    )
    return _render_template_or_spa("complete_session.html", form_feedback=feedback)


@pages_bp.route("/complete-session", methods=["POST"])
def complete_session_db():
    if _cleanup_legacy_enabled():
        return redirect("/complete-session")

    id_ = (request.form.get("id") or "").strip()
    rating_raw = (request.form.get("rating") or "").strip()
    note = (request.form.get("note") or request.form.get("notes") or "").strip()

    if not REDEEM_CODE_PATTERN.match(id_):
        return redirect("/complete-session?status=error&reason=Invalid_Redeem_ID")

    try:
        rating = int(rating_raw)
    except ValueError:
        return redirect("/complete-session?status=error&reason=Invalid_Rating")

    if rating < 1 or rating > 5:
        return redirect("/complete-session?status=error&reason=Invalid_Rating")

    if not booking_exists(id_):
        return redirect("/complete-session?status=error&reason=Invalid_Purchase_Code")

    order = get(id_)

    if order.completed == 1:
        return redirect("/complete-session?status=error&reason=Already_Completed")

    complete_session(id_, rating, note)

    order.completed = 1
    update(order)

    query = urlencode({"status": "success", "id": id_})
    return redirect(f"/complete-session?{query}")


@pages_bp.route("/session-status", methods=["GET"])
def session_status_page():
    id_ = (request.args.get("id") or "").strip()
    timeline = None
    error = None

    if request.args.get("error") == "missing":
        error = "Please enter a Purchase Code."
    elif request.args.get("error") == "format":
        error = "Invalid Purchase Code format"

    if id_:
        if not REDEEM_CODE_PATTERN.match(id_):
            error = "Invalid Purchase Code format"
        elif not order_exists(id_):
            error = "Invalid Purchase Code"
        else:
            order = get(id_)
            timeline = build_session_timeline(order, scheduled=booking_exists(id_))

    return render_template("session_status.html", purchase_code=id_, timeline=timeline, error=error)


@pages_bp.route("/session-status", methods=["POST"])
def session_status_submit():
    id_ = (request.form.get("id") or "").strip()
    if not id_:
        return redirect("/session-status?error=missing")
    if not REDEEM_CODE_PATTERN.match(id_):
        return redirect("/session-status?error=format")
    return redirect(f"/session-status?id={id_}")


@pages_bp.route("/session-history", methods=["GET"])
def session_history_page():
    return _render_template_or_spa("session_history.html")


@pages_bp.route("/redeem-session", methods=["GET"])
def redeem_session_page():
    feedback = _form_feedback_from_query(
        {
            "success": "Session redeemed successfully.",
            "error": "Unable to redeem your session.",
        }
    )
    return _render_template_or_spa("redeem_session.html", form_feedback=feedback)


@pages_bp.route("/redeem-session", methods=["POST"])
def redeem_session_db():
    if _cleanup_legacy_enabled():
        return redirect("/redeem-session")

    id_ = (request.form.get("id") or "").strip()
    tutor_id = request.form.get("tutor_id")
    notes = request.form.get("notes")
    session_start = request.form.get("session_start")
    timezone_offset_minutes = request.form.get("timezone_offset_minutes")

    if not session_start:
        return redirect("/redeem-session?status=error&reason=Missing_Session_Time")

    if not REDEEM_CODE_PATTERN.match(id_):
        return redirect("/redeem-session?status=error&reason=Invalid_Redeem_ID")

    if not order_exists(id_):
        return redirect("/redeem-session?status=error&reason=Invalid_Redeem_ID")

    if not tutor_exists(tutor_id):
        return redirect("/redeem-session?status=error&reason=Invalid_Tutor_ID")

    order = get(id_)

    if order.redeemed == 1:
        return redirect("/redeem-session?status=error&reason=Already_Redeemed")

    tutor_email = book(id_, tutor_id, notes, session_start, timezone_offset_minutes)

    order.redeemed = 1
    update(order)

    query = urlencode({"status": "success", "tutor_email": tutor_email, "id": id_})
    return redirect(f"/redeem-session?{query}")


@pages_bp.route("/tutors")
def tutors():
    if _spa_enabled():
        return _serve_spa_index()
    return render_template("tutors.html", tutors=get_tutors())


@pages_bp.route("/new-tutor", methods=["GET"])
def new_tutor_page():
    feedback = _form_feedback_from_query(
        {
            "success": "Tutor application submitted successfully.",
            "error": "Unable to submit your application.",
        }
    )
    return _render_template_or_spa("new_tutor.html", form_feedback=feedback)


@pages_bp.route("/assets/<path:filename>")
def spa_assets(filename):
    if not _spa_enabled():
        abort(404)

    assets_dir = current_app.config.get("SPA_ASSETS_DIR")
    return send_from_directory(assets_dir, filename)


@pages_bp.route("/vite.svg")
def spa_vite_svg():
    if not _spa_enabled():
        abort(404)

    dist_dir = current_app.config.get("SPA_DIST_DIR")
    return send_from_directory(dist_dir, "vite.svg")


@pages_bp.route("/new-tutor", methods=["POST"])
def new_tutor_db():
    if _cleanup_legacy_enabled():
        return redirect("/new-tutor")

    timezone = request.form["timezone"]
    if timezone and timezone[0] not in {"-", "+"}:
        timezone = f"+{timezone}"

    try:
        availability_slots = parse_slots_from_form(request.form)
        schedule = serialize_slots(availability_slots)
    except ValueError:
        schedule = request.form.get("schedule", "")

    Tutor(
        request.form["name"],
        f"UTC{timezone}",
        request.form["email"],
        request.form["about"],
        request.form["content"],
        0,
        schedule,
        random.randint(1000000, 9999999),
        "pending",
    ).store()
    return redirect("/new-tutor?status=success")


@pages_bp.route("/success-order")
def success_order():
    session_id = request.args.get("session_id")
    valid = False

    try:
        session = stripe.checkout.Session.retrieve(session_id)
        email = session.get("customer_details", {}).get("email")

        if session and session.get("id") == session_id:
            valid = True

            exists = order_exists(session_id)
            if not exists:
                store(Order(session_id, 0, 0, 0))
                send_mail(
                    email,
                    "Purchase Code for 1 hour session",
                    f"The Purchase Code for the purchased session is: {session_id}",
                )
                odr = get(session_id)
                odr.email_sent = 1
                update(odr)

            sent = email_sent(session_id)
            if not sent:
                send_mail(
                    email,
                    "Purchase Code for 1 hour session",
                    f"The Purchase Code for the purchased session is: {session_id}",
                )
                odr = get(session_id)
                odr.email_sent = 1
                update(odr)

    except stripe.error.InvalidRequestError:
        current_app.logger.debug("Invalid Purchase Code, error")

    if valid:
        return redirect(f"/purchase-session?status=success&session_id={session_id}")
    return redirect("/purchase-session?status=error&reason=Invalid_Purchase_Code")


@pages_bp.route("/cancel-order")
def cancel_order():
    return redirect("/purchase-session?status=cancel")


@pages_bp.route("/create-checkout-session", methods=["POST"])
def create_checkout_session_page():
    if _cleanup_legacy_enabled():
        return redirect("/purchase-session")

    try:
        checkout_session = create_checkout_session(request.host_url, current_app.config.get("PRICE_ID"))
    except Exception as error:
        current_app.logger.exception("Checkout session creation failed")
        return redirect(f"/purchase-session?status=error&message={error}")

    return redirect(checkout_session.url, code=303)


@pages_bp.route("/robots.txt")
def static_from_root():
    return send_from_directory(current_app.static_folder, request.path[1:])


@pages_bp.route("/sitemap.xml")
def sitemap():
    response = send_from_directory(current_app.static_folder, request.path[1:])
    response.headers["Content-Type"] = "application/xml"
    return response
