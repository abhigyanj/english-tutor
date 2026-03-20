import stripe
from urllib.parse import urlencode


def configure_stripe(api_key):
    stripe.api_key = api_key


def create_checkout_session(base_url, price_id, checkout_context=None):
    checkout_context = {key: value for key, value in (checkout_context or {}).items() if value}
    success_query = urlencode({"status": "success", **checkout_context})
    cancel_query = urlencode({"status": "cancel", **checkout_context})

    return stripe.checkout.Session.create(
        line_items=[
            {
                "price": price_id,
                "quantity": 1,
            }
        ],
        mode="payment",
        success_url=base_url + f"purchase-session?{success_query}&session_id={{CHECKOUT_SESSION_ID}}",
        cancel_url=base_url + f"purchase-session?{cancel_query}",
    )
