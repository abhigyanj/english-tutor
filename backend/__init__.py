from flask import Flask

from .config import get_config_class
from .observability import register_request_observability
from .routes.api_v2 import api_bp
from .routes.pages import pages_bp
from .services.payments import configure_stripe
from .services.reminders import start_reminder_worker


def create_app():
    app = Flask(__name__, static_folder=None)
    app.config.from_object(get_config_class())

    configure_stripe(app.config.get("STRIPE_KEY"))
    register_request_observability(app)

    app.register_blueprint(pages_bp)
    app.register_blueprint(api_bp)
    start_reminder_worker(app)

    return app
