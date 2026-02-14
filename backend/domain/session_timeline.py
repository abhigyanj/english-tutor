SESSION_STATES = (
    ("purchased", "Purchased"),
    ("redeemed", "Redeemed"),
    ("scheduled", "Scheduled"),
    ("completed", "Completed"),
)


def build_session_timeline(order, scheduled):
    purchased = bool(order)
    redeemed = bool(order and order.redeemed == 1)
    scheduled = bool(scheduled)
    completed = bool(order and order.completed == 1)

    if completed:
        scheduled = True
        redeemed = True
    elif scheduled:
        redeemed = True

    steps = [
        {"state": "purchased", "label": "Purchased", "complete": purchased},
        {"state": "redeemed", "label": "Redeemed", "complete": redeemed},
        {"state": "scheduled", "label": "Scheduled", "complete": scheduled},
        {"state": "completed", "label": "Completed", "complete": completed},
    ]

    if completed:
        current_state = "completed"
    elif scheduled:
        current_state = "scheduled"
    elif redeemed:
        current_state = "redeemed"
    else:
        current_state = "purchased"

    return {
        "current_state": current_state,
        "steps": steps,
    }
