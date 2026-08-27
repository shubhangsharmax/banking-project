from datetime import datetime

class Transaction:
    """Represents a transaction record between two customers."""
    def __init__(self, sender_id: int, receiver_id: int, amount: float):
        self.sender_id = sender_id
        self.receiver_id = receiver_id
        self.amount = amount
        self.date = datetime.now()

    def __repr__(self):
        return f"<Transaction ₹{self.amount:.2f} | {self.date.strftime('%Y-%m-%d %H:%M:%S')}>"
