import os

import stripe

from backend.repos.booking_repo import (
    booking_exists as repo_booking_exists,
    get_tutor_id_by_redeem_id,
    insert_booking,
)
from backend.domain.tutor import get_tutor_by_id, increase_hours
from backend.integrations.email_tools import send_mail

stripe.api_key = os.getenv("STRIPE_KEY")


def booking_exists(redeem_id):
    return repo_booking_exists(redeem_id)


def add_booking_to_db(redeem_id, tutor_id):
    insert_booking(redeem_id, tutor_id)


def redeem_id_to_tutor_id(redeem_id):
    return get_tutor_id_by_redeem_id(redeem_id)


def book(redeem_id, tutor_id, notes):
    checkout_session = stripe.checkout.Session.retrieve(redeem_id)
    email = checkout_session.get("customer_details", {}).get("email")
    tutor = get_tutor_by_id(tutor_id)

    send_mail(
        email,
        "New session",
        f"""
                <p>
                Thanks for redeeming with your id of: {redeem_id}.
                <br>
                This is a copy of your notes: {notes}.
                <br><br>
                The tutor's email is {tutor.email}.
                <br>
                We have sent the tutor and email with your email id and notes, please discuss and plan the 1 hour lesson with them.
                <br>
                After the lesson, please complete the 'Complete Session' form on the website.
                <br><br>
                For help, contact us at: ibdpenglishtutor@gmail.com.</p>""",
        html=True,
    )
    send_mail(
        tutor.email,
        "New session",
        f"""
                <p>
                Tutee email: {email}
                <br>
                Notes: {notes}.
                <br>
                <br>
                Please discuss with them to arrange the session.
                <br>
                <br>
                For help, contact us at: ibdpenglishtutor@gmail.com.
                </p>
                """,
        html=True,
    )

    add_booking_to_db(redeem_id, tutor_id)

    return tutor.email


def complete_session(redeem_id):
    tutor_id = redeem_id_to_tutor_id(redeem_id)
    increase_hours(tutor_id, 1)

    checkout_session = stripe.checkout.Session.retrieve(redeem_id)
    email = checkout_session.get("customer_details", {}).get("email")
    tutor = get_tutor_by_id(tutor_id)

    send_mail(
        email,
        "Completed session",
        f"""
                <p>
                Thanks for completing the session with your id of: {redeem_id} with {tutor.email}.
                <br><br>
                For any further help, contact us at: ibdpenglishtutor@gmail.com.</p>""",
        html=True,
    )
    send_mail(
        tutor.email,
        "Completed session",
        f"""
                <p>
                Your sesion with {email} was marked as completed. Thanks for helping tutor.
                <br>
                <br>
                For any further help, contact us at: ibdpenglishtutor@gmail.com.
                </p>
                """,
        html=True,
    )
