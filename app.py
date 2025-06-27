from flask import Flask, redirect, render_template, request
from tutor import Tutor, get_tutors
import stripe
import os

stripe.api_key = os.getenv("STRIPE_KEY")

app = Flask(__name__)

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
    return render_template('success_order.html')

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
            success_url=request.host_url + 'success-order',
            cancel_url=request.host_url + 'cancel-order',
        )
    except Exception as e:
        return str(e)

    return redirect(checkout_session.url, code=303)

if __name__ == '__main__':
    app.run()

