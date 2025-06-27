import os
import logging

import stripe
from flask import Flask, redirect, render_template, request

from tutor import Tutor, get_tutors
from email_tools import send_mail

stripe.api_key = os.getenv("STRIPE_KEY")
app = Flask(__name__)

logging.basicConfig(level=logging.INFO)
app.logger.setLevel(logging.DEBUG)

@app.route('/')
def homepage():
    return render_template('homepage.html')

@app.route('/tutors')
def tutors():
    return render_template('tutors.html', tutors=get_tutors())

@app.route('/new-tutor', methods=['GET'])
def new_tutor_page():
    return render_template('new_tutor.html')

@app.route('/new-tutor', methods=['POST'])
def new_tutor_db():
    Tutor(
        request.form["name"], 
        f"UTC+{request.form["timezone"]}", 
        request.form["email"],
        request.form["about"],
        request.form["content"],
        0,
        request.form["schedule"],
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
        
        if session and session.get("id") == session_id:
            valid = True
            email = session.get("customer_details", {}).get("email")
            app.logger.debug(f"Valid session ID: {session_id}")
            send_mail(email, "ID for 1 hour session", f"The id for the purchased session is: {session_id}")
    except stripe.error.InvalidRequestError:
        app.logger.debug("Invalid session ID, error")
    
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
                    'price': 'price_1RbgltRxXgvDIQYqzSjnXu49',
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

if __name__ == '__main__':
    app.run()

