import os
import sqlitecloud
from contextlib import closing

class Order:
    def __init__(self, order_id, email_sent, redeemed, completed):
        self.order_id = order_id
        
        # 1 = True, 0 = False
        self.email_sent = email_sent
        self.redeemed = redeemed
        self.completed = completed

def store(order):
    conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))

    with closing(conn.cursor()) as c:
        c.execute("INSERT INTO orders VALUES (?, ?, ?, ?)", (order.order_id, order.email_sent, order.redeemed, order.completed))

# Based on order_id (meaning order_id will not be updated, it's based on the order it)
def update(order):
    conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))

    with closing(conn.cursor()) as c:
        c.execute(
            """UPDATE orders 
               SET email_sent=?, redeemed=?, completed=? 
               WHERE id=?""", 
            (order.email_sent, order.redeemed, order.completed, order.order_id)
        )

def get(id_):
    conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))

    with closing(conn.cursor()) as c:
        order = c.execute("SELECT * FROM orders WHERE id=?", (id_,)).fetchone()

    if order:
        return Order(*order)
    else:
        return None

def order_exists(id_):
    conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))
    exists = False

    with closing(conn.cursor()) as c:
        order = c.execute("SELECT * FROM orders WHERE id=?", (id_,)).fetchone()
        if order: 
            exists = True

    return exists

def email_sent(id_):
    conn = sqlitecloud.connect(os.getenv("SQLITE_CLOUD_STRING"))
    sent = False

    with closing(conn.cursor()) as c:
        order = c.execute("SELECT * FROM orders WHERE id=?", (id_,)).fetchone()
        if order and order[1] == 1: 
            sent = True

    return sent

if __name__ == "__main__":
    # print(email_sent("test_id"))
    # odr = Order("test_id2", 0, 0, 0)
    print(get("test_id2"))
