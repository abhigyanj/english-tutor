import os
import threading
import time

from backend.domain.session import process_due_reminders


def _should_start_worker(app):
    # Vercel serverless functions should not start background threads.
    if os.environ.get("VERCEL") == "1":
        return False

    if app.testing:
        return False

    if not app.debug:
        return True

    return os.environ.get("WERKZEUG_RUN_MAIN") == "true"


def start_reminder_worker(app):
    if not _should_start_worker(app):
        return

    poll_seconds = max(int(app.config.get("REMINDER_POLL_SECONDS", 60)), 15)

    def _run():
        while True:
            try:
                sent_count = process_due_reminders()
                if sent_count:
                    app.logger.info("Sent %s reminder emails", sent_count)
            except Exception:
                app.logger.exception("Reminder worker iteration failed")
            time.sleep(poll_seconds)

    thread = threading.Thread(target=_run, name="reminder-worker", daemon=True)
    thread.start()
