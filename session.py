import os
import stripe
import sqlitecloud

from email_tools import send_mail
from tutor import get_tutor_by_id

stripe.api_key = os.getenv("STRIPE_KEY")

def add_booking_to_db(redeem_id, tutor_id):
    conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))
    c = conn.cursor()

    c.execute("INSERT INTO bookings VALUES (?, ?)", (redeem_id, tutor_id))

    conn.commit()
    conn.close()

def book(redeem_id, tutor_id, notes):
    session = stripe.checkout.Session.retrieve(redeem_id)
    email = session.get("customer_details", {}).get("email")
    tutor = get_tutor_by_id(tutor_id)
    
    send_mail(email, f"New session", f"""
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
                html=True
    )
    send_mail(tutor.email, "New session", f"""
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
                html=True
    )

    add_booking_to_db(redeem_id, tutor_id)

    return tutor.email

if __name__ == "__main__":
    book("cs_test_a1dAdC9YO6UA3JOgZdVoOQx9Bhz2rxLio6iRAa1Et1AhFxmUyce8cEg6nL", "1", "Session notes 123")
