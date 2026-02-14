import logging
from pathlib import Path

from flask import Flask

from .config import get_config_class
from .observability import register_request_observability
from .routes.api import api_bp
from .routes.pages import pages_bp
from .services.payments import configure_stripe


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

    return app
