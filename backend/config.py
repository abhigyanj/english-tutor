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


class BaseConfig:
    STRIPE_KEY = os.getenv("STRIPE_KEY")
    PRICE_ID = os.getenv("PRICE_ID")
    SQLITE_CLOUD_STRING = os.getenv("SQLITE_CLOUD_STRING")
    DEBUG = False
    TESTING = False
    PROJECT_ROOT = PROJECT_ROOT
    SPA_DIST_DIR = str(PROJECT_ROOT / "web" / "dist")
    SPA_ASSETS_DIR = str(PROJECT_ROOT / "web" / "dist" / "assets")
    USE_SPA_FRONTEND = _env_bool("USE_SPA_FRONTEND", default=True)
    CLEAN_LEGACY = _env_bool("CLEAN_LEGACY", default=False)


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
