import os
import stripe
import sqlitecloud

from email_tools import send_mail
from tutor import get_tutor_by_id, increase_hours

stripe.api_key = os.getenv("STRIPE_KEY")

def booking_exists(redeem_id):
    conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))
    c = conn.cursor()

    booking = c.execute("SELECT * FROM bookings WHERE redeem_id=?", (redeem_id,)).fetchone()

    conn.commit()
    conn.close()

    if booking:
        return True
    else:
        return False

def add_booking_to_db(redeem_id, tutor_id):
    conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))
    c = conn.cursor()

    c.execute("INSERT INTO bookings VALUES (?, ?)", (redeem_id, tutor_id))

    conn.commit()
    conn.close()

def redeem_id_to_tutor_id(redeem_id):
    conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))
    c = conn.cursor()

    booking = c.execute("SELECT * FROM bookings WHERE redeem_id=?", (redeem_id,)).fetchone()

    conn.commit()
    conn.close()

    if booking:
        return booking[1] # ID of tutor is element 1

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

def complete_session(redeem_id):
    tutor_id = redeem_id_to_tutor_id(redeem_id)
    increase_hours(tutor_id, 1)

    session = stripe.checkout.Session.retrieve(redeem_id)
    email = session.get("customer_details", {}).get("email")
    tutor = get_tutor_by_id(tutor_id)

    send_mail(email, f"Completed session", f"""
                <p>
                Thanks for completing the session with your id of: {redeem_id} with {tutor.email}.
                <br><br>
                For any further help, contact us at: ibdpenglishtutor@gmail.com.</p>""", 
                html=True
    )
    send_mail(tutor.email, "Completed session", f"""
                <p>
                Your sesion with {email} was marked as completed. Thanks for helping tutor.
                <br>
                <br>
                For any further help, contact us at: ibdpenglishtutor@gmail.com.
                </p>
                """,
                html=True
    )
    

if __name__ == "__main__":
    # book("cs_test_a1dAdC9YO6UA3JOgZdVoOQx9Bhz2rxLio6iRAa1Et1AhFxmUyce8cEg6nL", "1", "Session notes 123")
    complete_session("cs_test_a1dAdC9YO6UA3JOgZdVoOQx9Bhz2rxLio6iRAa1Et1AhFxmUyce8cEg6nL")
