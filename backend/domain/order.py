from backend.repos.order_repo import (
    get_order_row,
    get_funnel_metrics,
    insert_order,
    is_email_sent,
    order_exists as repo_order_exists,
    update_order,
)


class Order:
    def __init__(self, order_id, email_sent, redeemed, completed):
        self.order_id = order_id
        self.email_sent = email_sent
        self.redeemed = redeemed
        self.completed = completed


def store(order):
    insert_order(order.order_id, order.email_sent, order.redeemed, order.completed)


def update(order):
    update_order(order.order_id, order.email_sent, order.redeemed, order.completed)


def get(id_):
    order = get_order_row(id_)

    if order:
        return Order(*order)
    return None


def order_exists(id_):
    return repo_order_exists(id_)


def email_sent(id_):
    return is_email_sent(id_)


def funnel_metrics():
    return get_funnel_metrics()
