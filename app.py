from flask import Flask, redirect, render_template, request
from student import Student
import stripe
import os

# This is your test secret API key.
stripe.api_key = os.getenv("STRIPE_KEY")

app = Flask(__name__)

YOUR_DOMAIN = 'https://english-tutor-t87w.onrender.com'

@app.route('/')
def homepage():
    return render_template('homepage.html')

@app.route('/new-student', methods=['GET'])
def new_student_page():
    return render_template('new_student.html')

@app.route('/new-student', methods=['POST'])
def new_student():
    Student(request.form["first_name"], request.form["email"], 0)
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
            success_url=YOUR_DOMAIN + '/success.html',
            cancel_url=YOUR_DOMAIN + '/cancel.html',
        )
    except Exception as e:
        return str(e)

    return redirect(checkout_session.url, code=303)

print(os.getenv("PORT"))

# if __name__ == '__main__':
#     app.run(port=os.getenv("PORT"))

