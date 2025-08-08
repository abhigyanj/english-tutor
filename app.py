import os
import random
import logging

import stripe
from flask import Flask, redirect, render_template, request, send_from_directory

from tutor import Tutor, get_tutors, tutor_exists
from order import Order, email_sent, order_exists, store, update, get

from email_tools import send_mail
from session import book, complete_session, booking_exists
from flask import Response

stripe.api_key = os.getenv("STRIPE_KEY")
app = Flask(__name__)

logging.basicConfig(level=logging.DEBUG)
app.logger.setLevel(logging.DEBUG)

@app.route('/')
def home():
    return render_template('home.html')

@app.route('/about-us')
def about_us():
    return render_template('about.html')

@app.route('/disclosure')
def disclosure():
    return render_template('disclosure.html')

@app.route('/contact-us')
def contact_us():
    return render_template('contact_us.html')

@app.route('/purchase-session')
def purchase_session():
    return render_template('purchase_session.html')

@app.route('/complete-session', methods=['GET'])
def complete_session_page():
    return render_template('complete_session.html')

@app.route('/complete-session', methods=['POST'])
def complete_session_db():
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
        

@app.route('/success-complete')
def success_complete():
    return render_template('success_complete.html')

@app.route('/invalid-complete')
def invalid_complete():
    reason = request.args.get("reason").replace("_", " ")
    return render_template('invalid_complete.html', reason=reason)

@app.route('/redeem-session', methods=['GET'])
def redeem_session_page():
    return render_template('redeem_session.html')

@app.route('/redeem-session', methods=['POST'])
def redeem_session_db():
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
        

@app.route('/success-redeem')
def success_redeem():
    tutor_email = request.args.get("tutor_email")
    return render_template('success_redeem.html', tutor_email=tutor_email)

@app.route('/invalid-redeem')
def invalid_redeem():
    reason = request.args.get("reason").replace("_", " ")
    return render_template('invalid_redeem.html', reason=reason)

@app.route('/tutors')
def tutors():
    return render_template('tutors.html', tutors=get_tutors())

@app.route('/new-tutor', methods=['GET'])
def new_tutor_page():
    return render_template('new_tutor.html')

@app.route('/new-tutor', methods=['POST'])
def new_tutor_db():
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

@app.route('/tutor-success')
def success_tutor():
    return render_template('success_tutor.html')

@app.route('/success-order')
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
                send_mail(email, "Purchase Code for 1 hour session", f"The Purchase Code for the purchased session is: {session_id}")
                odr = get(session_id)
                odr.email_sent = 1
                update(odr)

            sent = email_sent(session_id)
            if not sent:
                send_mail(email, "Purchase Code for 1 hour session", f"The Purchase Code for the purchased session is: {session_id}")
                odr = get(session_id)
                odr.email_sent = 1
                update(odr)

    except stripe.error.InvalidRequestError:
        app.logger.debug("Invalid Purchase Code, error")
    
    if valid:
        return render_template('success_order.html', session_id=session_id, email=email)
    else:
        return redirect("/cancel-order")

@app.route('/cancel-order')
def cancel_order():
    return render_template('cancel_order.html')


@app.route('/create-checkout-session', methods=['POST'])
def create_checkout_session():
    try:
        checkout_session = stripe.checkout.Session.create(
            line_items=[
                {
                    'price': os.environ.get("PRICE_ID"),
                    'quantity': 1,
                },
            ],
            mode='payment',
            success_url=request.host_url + 'success-order?session_id={CHECKOUT_SESSION_ID}',
            cancel_url=request.host_url + 'cancel-order',
        )
    except Exception as e:
        return str(e)

    return redirect(checkout_session.url, code=303)

@app.route('/robots.txt')
def static_from_root():
    return send_from_directory(app.static_folder, request.path[1:])

@app.route('/sitemap.xml')
def sitemap():
    response = send_from_directory(app.static_folder, request.path[1:])
    response.headers['Content-Type'] = 'application/xml'
    return response


if __name__ == '__main__':
    app.run(debug=True)

