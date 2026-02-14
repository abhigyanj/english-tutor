import stripe


def configure_stripe(api_key):
    stripe.api_key = api_key


def create_checkout_session(base_url, price_id):
    return stripe.checkout.Session.create(
        line_items=[
            {
                "price": price_id,
                "quantity": 1,
            }
        ],
        mode="payment",
        success_url=base_url + "purchase-session?status=success&session_id={CHECKOUT_SESSION_ID}",
        cancel_url=base_url + "purchase-session?status=cancel",
    )
