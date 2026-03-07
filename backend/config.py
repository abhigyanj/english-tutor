import os
from pathlib import Path

from dotenv import load_dotenv


PROJECT_ROOT = Path(__file__).resolve().parent.parent
load_dotenv(PROJECT_ROOT / ".env")


def _env_bool(name, default=False):
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _env_int(name, default):
    value = os.getenv(name)
    if value is None:
        return default
    try:
        return int(value)
    except (TypeError, ValueError):
        return default


class BaseConfig:
    STRIPE_KEY = os.getenv("STRIPE_KEY")
    STRIPE_WEBHOOK_SECRET = os.getenv("STRIPE_WEBHOOK_SECRET", "")
    RESEND_API_KEY = os.getenv("RESEND_API_KEY")
    PRICE_ID = os.getenv("PRICE_ID")
    DATABASE_URL = os.getenv("DATABASE_URL") or os.getenv("SUPABASE_DB_URL")
    DEBUG = False
    TESTING = False
    PROJECT_ROOT = PROJECT_ROOT
    SPA_DIST_DIR = str(PROJECT_ROOT / "web" / "dist")
    SPA_ASSETS_DIR = str(PROJECT_ROOT / "web" / "dist" / "assets")
    JOB_SCHEDULER_ENABLED = _env_bool("JOB_SCHEDULER_ENABLED", default=True)
    JOB_REMINDER_POLL_SECONDS = _env_int("JOB_REMINDER_POLL_SECONDS", default=300)
    REMINDER_POLL_SECONDS = int(os.getenv("REMINDER_POLL_SECONDS", "60"))
    ADMIN_API_KEY = os.getenv("ADMIN_API_KEY", "")


class DevelopmentConfig(BaseConfig):
    DEBUG = True


class TestingConfig(BaseConfig):
    TESTING = True


class ProductionConfig(BaseConfig):
    DEBUG = False


def get_config_class():
    env = os.getenv("APP_ENV", os.getenv("FLASK_ENV", "development")).lower()
    if env == "production":
        return ProductionConfig
    if env == "testing":
        return TestingConfig
    return DevelopmentConfig
