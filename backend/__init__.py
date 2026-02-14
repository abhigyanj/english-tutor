import logging
from pathlib import Path

from flask import Flask

from .config import get_config_class
from .observability import register_request_observability
from .routes.api_v2 import api_bp
from .routes.api_v1 import api_v1_bp
from .routes.pages import pages_bp
from .services.payments import configure_stripe
from .services.reminders import start_reminder_worker


def create_app():
    project_root = Path(__file__).resolve().parent.parent

    app = Flask(
        __name__,
        template_folder=str(project_root / "templates"),
        static_folder=str(project_root / "static"),
    )
    app.config.from_object(get_config_class())

    logging.basicConfig(level=logging.DEBUG)
    app.logger.setLevel(logging.DEBUG)

    configure_stripe(app.config.get("STRIPE_KEY"))
    register_request_observability(app)

    app.register_blueprint(pages_bp)
    app.register_blueprint(api_bp)
    app.register_blueprint(api_v1_bp)
    start_reminder_worker(app)

    return app
