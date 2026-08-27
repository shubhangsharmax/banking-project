class Customer:
    """Represents a bank customer."""
    def __init__(self, name: str, email: str, balance: float = 0.0):
        self.name = name
        self.email = email
        self.balance = balance

    def __repr__(self):
        return f"<Customer {self.name} | {self.email} | ₹{self.balance:.2f}>"
