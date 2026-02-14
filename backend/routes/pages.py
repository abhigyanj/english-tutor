import random
from pathlib import Path

import stripe
from flask import Blueprint, abort, current_app, redirect, render_template, request, send_from_directory

from backend.domain.order import Order, email_sent, get, order_exists, store, update
from backend.domain.session import book, booking_exists, complete_session
from backend.domain.tutor import Tutor, get_tutors, tutor_exists
from backend.integrations.email_tools import send_mail

from ..services.payments import create_checkout_session

pages_bp = Blueprint("pages", __name__)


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


def _render_template_or_spa(template_name):
    if _spa_enabled():
        return _serve_spa_index()
    return render_template(template_name)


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


@pages_bp.route("/purchase-session")
def purchase_session():
    return _render_template_or_spa("purchase_session.html")


@pages_bp.route("/complete-session", methods=["GET"])
def complete_session_page():
    return _render_template_or_spa("complete_session.html")


@pages_bp.route("/complete-session", methods=["POST"])
def complete_session_db():
    if _cleanup_legacy_enabled():
        return redirect("/complete-session")

    id_ = request.form.get("id")

    if not booking_exists(id_):
        return redirect("/invalid-complete?reason=Invalid_Tutor_ID")

    order = get(id_)

    if order.completed == 1:
        return redirect("/invalid-complete?reason=Already_Redeemed")

    complete_session(id_)

    order.completed = 1
    update(order)

    return redirect("/success-complete")


@pages_bp.route("/success-complete")
def success_complete():
    if _cleanup_legacy_enabled() or _spa_enabled():
        return redirect("/complete-session?status=success")
    return render_template("success_complete.html")


@pages_bp.route("/invalid-complete")
def invalid_complete():
    reason = request.args.get("reason").replace("_", " ")
    if _cleanup_legacy_enabled() or _spa_enabled():
        return redirect(f"/complete-session?status=invalid&reason={reason}")
    return render_template("invalid_complete.html", reason=reason)


@pages_bp.route("/redeem-session", methods=["GET"])
def redeem_session_page():
    return _render_template_or_spa("redeem_session.html")


@pages_bp.route("/redeem-session", methods=["POST"])
def redeem_session_db():
    if _cleanup_legacy_enabled():
        return redirect("/redeem-session")

    id_ = request.form.get("id")
    tutor_id = request.form.get("tutor_id")
    notes = request.form.get("notes")

    if not order_exists(id_):
        return redirect("/invalid-redeem?reason=Invalid_Redeem_ID")

    if not tutor_exists(tutor_id):
        return redirect("/invalid-redeem?reason=Invalid_Tutor_ID")

    order = get(id_)

    if order.redeemed == 1:
        return redirect("/invalid-redeem?reason=Already_Redeemed")

    tutor_email = book(id_, tutor_id, notes)

    order.redeemed = 1
    update(order)

    return redirect(f"/success-redeem?tutor_email={tutor_email}")


@pages_bp.route("/success-redeem")
def success_redeem():
    tutor_email = request.args.get("tutor_email")
    if _cleanup_legacy_enabled() or _spa_enabled():
        return redirect(f"/redeem-session?status=success&tutor_email={tutor_email}")
    return render_template("success_redeem.html", tutor_email=tutor_email)


@pages_bp.route("/invalid-redeem")
def invalid_redeem():
    reason = request.args.get("reason").replace("_", " ")
    if _cleanup_legacy_enabled() or _spa_enabled():
        return redirect(f"/redeem-session?status=invalid&reason={reason}")
    return render_template("invalid_redeem.html", reason=reason)


@pages_bp.route("/tutors")
def tutors():
    if _spa_enabled():
        return _serve_spa_index()
    return render_template("tutors.html", tutors=get_tutors())


@pages_bp.route("/new-tutor", methods=["GET"])
def new_tutor_page():
    return _render_template_or_spa("new_tutor.html")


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
    if timezone[0] != "-":
        timezone = f"+{timezone}"

    Tutor(
        request.form["name"],
        f"UTC{timezone}",
        request.form["email"],
        request.form["about"],
        request.form["content"],
        0,
        request.form["schedule"],
        random.randint(1000000, 9999999),
    ).store()
    return redirect("/tutor-success")


@pages_bp.route("/tutor-success")
def success_tutor():
    if _cleanup_legacy_enabled() or _spa_enabled():
        return redirect("/new-tutor?status=success")
    return render_template("success_tutor.html")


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

    if valid and (_cleanup_legacy_enabled() or _spa_enabled()):
        return redirect(f"/purchase-session?status=success&session_id={session_id}")
    if valid:
        return render_template("success_order.html", session_id=session_id, email=email)
    return redirect("/cancel-order")


@pages_bp.route("/cancel-order")
def cancel_order():
    if _cleanup_legacy_enabled() or _spa_enabled():
        return redirect("/purchase-session?status=cancel")
    return render_template("cancel_order.html")


@pages_bp.route("/create-checkout-session", methods=["POST"])
def create_checkout_session_page():
    if _cleanup_legacy_enabled():
        return redirect("/purchase-session")

    try:
        checkout_session = create_checkout_session(request.host_url, current_app.config.get("PRICE_ID"))
    except Exception as error:
        return str(error)

    return redirect(checkout_session.url, code=303)


@pages_bp.route("/robots.txt")
def static_from_root():
    return send_from_directory(current_app.static_folder, request.path[1:])


@pages_bp.route("/sitemap.xml")
def sitemap():
    response = send_from_directory(current_app.static_folder, request.path[1:])
    response.headers["Content-Type"] = "application/xml"
    return response
