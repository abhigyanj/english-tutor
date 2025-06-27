from flask import Flask, redirect, render_template, request
from tutor import Tutor
import stripe
import os

stripe.api_key = os.getenv("STRIPE_KEY")

app = Flask(__name__)

@app.route('/')
def homepage():
    return render_template('homepage.html')

@app.route('/new-tutor', methods=['GET'])
def new_student_page():
    return render_template('new_tutor.html')

@app.route('/new-tutor', methods=['POST'])
def new_tutor():
    Tutor(
        request.form["name"], 
        f"UTC+{request.form["timezone"]}", 
        request.form["email"],
        request.form["about"],
        request.form["content"],
        0,
        request.form["schedule"],
    ).store()
    return redirect("/")

@app.route('/success.html')
def success():
    return render_template('success.html')

@app.route('/cancel.html')
def cancel():
    return render_template('cancel.html')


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
            success_url=request.host_url + 'success.html',
            cancel_url=request.host_url + 'cancel.html',
        )
    except Exception as e:
        return str(e)

    return redirect(checkout_session.url, code=303)

if __name__ == '__main__':
    app.run()

