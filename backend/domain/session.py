import os
from datetime import datetime, timedelta, timezone
from html import escape

import stripe

from backend.repos.booking_repo import (
    booking_exists as repo_booking_exists,
    get_bookings_for_reminders,
    mark_reminder_sent,
    get_tutor_id_by_redeem_id,
    insert_booking,
    get_booking_by_redeem_id,
    get_bookings_by_tutor_id,
)
from backend.repos.feedback_repo import upsert_session_feedback
from backend.domain.order import get as get_order
from backend.domain.tutor import get_tutor_by_id, increase_hours
from backend.integrations.email_tools import send_mail

stripe.api_key = os.getenv("STRIPE_KEY")
from backend.jobs import enqueue_email

def booking_exists(redeem_id):
    return repo_booking_exists(redeem_id)


def _parse_session_start_utc(session_start, timezone_offset_minutes=None):
    session_start = str(session_start or "").strip()
    if not session_start:
        raise ValueError("Session start time is required")

    normalized = session_start.replace("Z", "+00:00")
    parsed_dt = datetime.fromisoformat(normalized)

    if parsed_dt.tzinfo is None:
        if timezone_offset_minutes is None:
            return parsed_dt.replace(tzinfo=timezone.utc)
        return (parsed_dt + timedelta(minutes=int(timezone_offset_minutes))).replace(
            tzinfo=timezone.utc
        )

    return parsed_dt.astimezone(timezone.utc)


def _format_utc_for_email(session_start_utc):
    return session_start_utc.strftime("%Y-%m-%d %H:%M UTC")


def add_booking_to_db(redeem_id, tutor_id, session_start_utc):
    insert_booking(redeem_id, tutor_id, session_start_utc.isoformat())


def redeem_id_to_tutor_id(redeem_id):
    return get_tutor_id_by_redeem_id(redeem_id)


def book(redeem_id, tutor_id, notes, session_start, timezone_offset_minutes=None):
    checkout_session = stripe.checkout.Session.retrieve(redeem_id)
    email = checkout_session.get("customer_details", {}).get("email")
    tutor = get_tutor_by_id(tutor_id)
    session_start_utc = _parse_session_start_utc(session_start, timezone_offset_minutes)
    session_start_label = _format_utc_for_email(session_start_utc)
    safe_redeem_id = escape(str(redeem_id or ""))
    safe_session_start_label = escape(session_start_label)
    safe_notes = escape(str(notes or ""))
    safe_tutor_email = escape(str(tutor.email or ""))
    safe_student_email = escape(str(email or ""))

    enqueue_email(
        email,
        "Session booking confirmed",
        f"""
                <p>
                Your session is confirmed.
                <br>
                Purchase code: {safe_redeem_id}
                <br>
                Session start: {safe_session_start_label}
                <br>
                This is a copy of your notes: {safe_notes}.
                <br><br>
                The tutor's email is {safe_tutor_email}.
                <br>
                We have sent the tutor your details and notes.
                <br>
                Reminder emails will be sent 24 hours and 1 hour before your session.
                <br>
                After the lesson, please complete the 'Complete Session' form on the website.
                <br><br>
                For help, contact us at: ibdpenglishtutor@gmail.com.</p>""",
        html=True,
        metadata={"type": "booking_confirmation", "redeem_id": redeem_id},
    )
    enqueue_email(
        tutor.email,
        "New session booking confirmed",
        f"""
                <p>
                Tutee email: {safe_student_email}
                <br>
                Session start: {safe_session_start_label}
                <br>
                Notes: {safe_notes}.
                <br>
                <br>
                Reminder emails will be sent 24 hours and 1 hour before the session.
                <br>
                <br>
                For help, contact us at: ibdpenglishtutor@gmail.com.
                </p>
                """,
        html=True,
        metadata={"type": "booking_notification", "redeem_id": redeem_id, "tutor_id": tutor_id},
    )

    add_booking_to_db(redeem_id, tutor_id, session_start_utc)

    return tutor.email


def process_due_reminders(now_utc=None):
    now_utc = now_utc or datetime.now(timezone.utc)
    bookings = get_bookings_for_reminders()
    reminder_count = 0

    for booking in bookings:
        try:
            redeem_id, tutor_id, session_start_utc_raw, reminder_24_sent, reminder_1_sent = booking
            if not session_start_utc_raw:
                continue

            session_start_utc = _parse_session_start_utc(session_start_utc_raw)
            if session_start_utc <= now_utc:
                continue

            checkout_session = stripe.checkout.Session.retrieve(redeem_id)
            tutee_email = checkout_session.get("customer_details", {}).get("email")
            tutor = get_tutor_by_id(tutor_id)
            session_start_label = _format_utc_for_email(session_start_utc)
            safe_redeem_id = escape(str(redeem_id or ""))
            safe_session_start_label = escape(session_start_label)
            safe_tutee_email = escape(str(tutee_email or ""))

            if int(reminder_24_sent or 0) == 0 and now_utc >= session_start_utc - timedelta(hours=24):
                enqueue_email(
                    tutee_email,
                    "Session reminder: 24 hours to go",
                    f"Your tutoring session (purchase code: {safe_redeem_id}) starts at {safe_session_start_label}.",
                    metadata={"type": "reminder_24", "redeem_id": redeem_id},
                )
                enqueue_email(
                    tutor.email,
                    "Session reminder: 24 hours to go",
                    f"Your tutoring session with {safe_tutee_email} starts at {safe_session_start_label}.",
                    metadata={"type": "reminder_24", "redeem_id": redeem_id, "tutor_id": tutor_id},
                )
                mark_reminder_sent(redeem_id, 24)
                reminder_count += 1

            if int(reminder_1_sent or 0) == 0 and now_utc >= session_start_utc - timedelta(hours=1):
                enqueue_email(
                    tutee_email,
                    "Session reminder: 1 hour to go",
                    f"Your tutoring session (purchase code: {safe_redeem_id}) starts at {safe_session_start_label}.",
                    metadata={"type": "reminder_1", "redeem_id": redeem_id},
                )
                enqueue_email(
                    tutor.email,
                    "Session reminder: 1 hour to go",
                    f"Your tutoring session with {safe_tutee_email} starts at {safe_session_start_label}.",
                    metadata={"type": "reminder_1", "redeem_id": redeem_id, "tutor_id": tutor_id},
                )
                mark_reminder_sent(redeem_id, 1)
                reminder_count += 1
        except Exception:
            continue

    return reminder_count


def complete_session_with_details(
    redeem_id,
    rating=5,
    note="",
    share_publicly=False,
    display_name="",
    public_quote="",
    referral_name="",
    referral_email="",
    referral_note="",
):
    tutor_id = redeem_id_to_tutor_id(redeem_id)
    increase_hours(tutor_id, 1)
    upsert_session_feedback(
        redeem_id,
        rating,
        note,
        1 if share_publicly else 0,
        display_name,
        public_quote,
        referral_name,
        referral_email,
        referral_note,
        datetime.now(timezone.utc).isoformat(),
    )

    checkout_session = stripe.checkout.Session.retrieve(redeem_id)
    email = checkout_session.get("customer_details", {}).get("email")
    tutor = get_tutor_by_id(tutor_id)
    safe_redeem_id = escape(str(redeem_id or ""))
    safe_student_email = escape(str(email or ""))
    safe_tutor_email = escape(str(tutor.email or ""))

    enqueue_email(
        email,
        "Completed session",
        f"""
                <p>
                Thanks for completing the session with your id of: {safe_redeem_id} with {safe_tutor_email}.
                <br><br>
                For any further help, contact us at: ibdpenglishtutor@gmail.com.</p>""",
        html=True,
        metadata={"type": "session_completed", "redeem_id": redeem_id},
    )
    enqueue_email(
        tutor.email,
        "Completed session",
        f"""
                <p>
                Your sesion with {safe_student_email} was marked as completed. Thanks for helping tutor.
                <br>
                <br>
                For any further help, contact us at: ibdpenglishtutor@gmail.com.
                </p>
                """,
        html=True,
        metadata={"type": "session_completed", "redeem_id": redeem_id, "tutor_id": tutor_id},
    )

    return {
        "tutor_id": tutor_id,
        "tutor_email": tutor.email,
        "testimonial_published": bool(share_publicly and public_quote.strip()),
        "referral_captured": bool(referral_name.strip() or referral_email.strip()),
    }


def complete_session(redeem_id, rating=5, note=""):
    return complete_session_with_details(redeem_id, rating=rating, note=note)


def get_student_session_history(redeem_id):
    order = get_order(redeem_id)
    if not order:
        return None

    booking = get_booking_by_redeem_id(redeem_id)
    tutor_id = booking["tutor_id"] if booking else None
    tutor = get_tutor_by_id(tutor_id) if tutor_id else None

    return {
        "purchase_code": redeem_id,
        "redeemed": bool(order.redeemed == 1),
        "scheduled": bool(booking),
        "completed": bool(order.completed == 1),
        "session_start_utc": booking["session_start_utc"] if booking else None,
        "tutor_id": tutor_id,
        "tutor_name": tutor.name if tutor else None,
        "tutor_email": tutor.email if tutor else None,
    }


def get_tutor_session_history(tutor_id):
    tutor = get_tutor_by_id(tutor_id)
    if not tutor:
        return None

    bookings = get_bookings_by_tutor_id(tutor_id)
    sessions = []

    for booking in bookings:
        redeem_id = booking["redeem_id"]
        order = get_order(redeem_id)

        sessions.append(
            {
                "purchase_code": redeem_id,
                "redeemed": bool(order and order.redeemed == 1),
                "scheduled": True,
                "completed": bool(order and order.completed == 1),
                "session_start_utc": booking.get("session_start_utc"),
            }
        )

    return {
        "tutor_id": tutor.id,
        "tutor_name": tutor.name,
        "tutor_email": tutor.email,
        "total_sessions": len(sessions),
        "completed_sessions": sum(1 for session in sessions if session["completed"]),
        "sessions": sessions,
    }
