import threading
import time
from concurrent.futures import ThreadPoolExecutor

from flask import Flask

from backend.integrations.email_tools import send_mail


_EXECUTOR = ThreadPoolExecutor(max_workers=4)
_SCHEDULER_THREAD = None
_STOP_EVENT = threading.Event()


def enqueue_email(email, subject, content, html=False, metadata=None):
    metadata = metadata or {}

    def _send():
        send_mail(email, subject, content, html=html)
        try:
            from backend.observability import log_action_event

            log_action_event(
                "email.sent",
                details={"to": email, "subject": subject, "metadata": metadata},
            )
        except Exception:
            pass

    return _EXECUTOR.submit(_send)


def run_due_reminders_once():
    from backend.domain.session import process_due_reminders
    from backend.observability import log_action_event

    reminder_count = process_due_reminders()
    log_action_event("jobs.reminders.processed", details={"reminders_sent": reminder_count})
    return reminder_count


def start_background_scheduler(app: Flask):
    global _SCHEDULER_THREAD

    if _SCHEDULER_THREAD is not None and _SCHEDULER_THREAD.is_alive():
        return

    if not app.config.get("JOB_SCHEDULER_ENABLED", True):
        return

    interval_seconds = max(30, int(app.config.get("JOB_REMINDER_POLL_SECONDS", 300)))

    def _runner():
        with app.app_context():
            while not _STOP_EVENT.is_set():
                try:
                    run_due_reminders_once()
                except Exception as error:
                    app.logger.exception("Reminder scheduler loop failed", exc_info=error)
                _STOP_EVENT.wait(interval_seconds)

    _STOP_EVENT.clear()
    _SCHEDULER_THREAD = threading.Thread(target=_runner, daemon=True, name="reminder-scheduler")
    _SCHEDULER_THREAD.start()


def stop_background_scheduler():
    _STOP_EVENT.set()
