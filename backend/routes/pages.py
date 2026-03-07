from pathlib import Path

from flask import Blueprint, abort, current_app, request, send_from_directory

pages_bp = Blueprint("pages", __name__)


def _serve_spa_index():
    dist_dir = current_app.config.get("SPA_DIST_DIR")
    index_path = Path(dist_dir) / "index.html"

    if not index_path.exists():
        current_app.logger.error("SPA dist not found: %s", index_path)
        abort(500)

    return send_from_directory(dist_dir, "index.html")


@pages_bp.route("/")
def home():
    return _serve_spa_index()


@pages_bp.route("/about-us")
def about_us():
    return _serve_spa_index()


@pages_bp.route("/disclosure")
def disclosure():
    return _serve_spa_index()


@pages_bp.route("/contact-us")
def contact_us():
    return _serve_spa_index()


@pages_bp.route("/free-consultation")
def free_consultation():
    return _serve_spa_index()


@pages_bp.route("/analytics-dashboard")
def analytics_dashboard():
    return _serve_spa_index()


@pages_bp.route("/purchase-session")
def purchase_session():
    return _serve_spa_index()


@pages_bp.route("/complete-session", methods=["GET"])
def complete_session_page():
    return _serve_spa_index()


@pages_bp.route("/session-status", methods=["GET"])
def session_status_page():
    return _serve_spa_index()


@pages_bp.route("/session-history", methods=["GET"])
def session_history_page():
    return _serve_spa_index()


@pages_bp.route("/redeem-session", methods=["GET"])
def redeem_session_page():
    return _serve_spa_index()


@pages_bp.route("/tutors")
def tutors():
    return _serve_spa_index()


@pages_bp.route("/new-tutor", methods=["GET"])
def new_tutor_page():
    return _serve_spa_index()


@pages_bp.route("/waitlist")
def waitlist_page():
    return _serve_spa_index()


@pages_bp.route("/moderate-tutors")
def moderate_tutors_page():
    return _serve_spa_index()


@pages_bp.route("/admin")
def admin_page():
    return _serve_spa_index()


@pages_bp.route("/blog")
def blog_page():
    return _serve_spa_index()


@pages_bp.route("/blog/<path:slug>")
def blog_article_page(slug):
    return _serve_spa_index()


@pages_bp.route("/faq")
def faq_page():
    return _serve_spa_index()


@pages_bp.route("/og-image.png")
def og_image():
    dist_dir = current_app.config.get("SPA_DIST_DIR")
    return send_from_directory(dist_dir, "og-image.png")


@pages_bp.route("/assets/<path:filename>")
def spa_assets(filename):
    assets_dir = current_app.config.get("SPA_ASSETS_DIR")
    return send_from_directory(assets_dir, filename)


@pages_bp.route("/robots.txt")
def static_from_root():
    return send_from_directory(current_app.static_folder, request.path[1:])


@pages_bp.route("/sitemap.xml")
def sitemap():
    response = send_from_directory(current_app.static_folder, request.path[1:])
    response.headers["Content-Type"] = "application/xml"
    return response


@pages_bp.route("/<path:path>")
def spa_fallback(path):
    if path.startswith("api/"):
        abort(404)

    if "." in Path(path).name:
        abort(404)

    return _serve_spa_index()
