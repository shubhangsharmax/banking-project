from db.connect_mysql import get_connection
from models.customer import Customer
from models.transaction import Transaction

class BankSystem:
    """Core banking logic for account management and transactions."""

    def __init__(self):
        self.conn = get_connection()
        self.cursor = self.conn.cursor(dictionary=True)

    def create_account(self, name, email):
        self.cursor.execute("INSERT INTO customers (name, email) VALUES (%s, %s)", (name, email))
        self.conn.commit()
        print(f"✅ Account created for {name} ({email})")

    def deposit(self, email, amount):
        self.cursor.execute("UPDATE customers SET balance = balance + %s WHERE email = %s", (amount, email))
        self.conn.commit()
        print(f"💰 Deposited ₹{amount} to {email}")

    def withdraw(self, email, amount):
        self.cursor.execute("SELECT balance FROM customers WHERE email = %s", (email,))
        result = self.cursor.fetchone()
        if not result:
            print("❌ Account not found.")
            return
        if result["balance"] < amount:
            print("⚠️ Insufficient balance.")
            return
        self.cursor.execute("UPDATE customers SET balance = balance - %s WHERE email = %s", (amount, email))
        self.conn.commit()
        print(f"💸 Withdrawn ₹{amount} from {email}")

    def transfer(self, sender_email, receiver_email, amount):
        # Validate both accounts
        self.cursor.execute("SELECT id, balance FROM customers WHERE email = %s", (sender_email,))
        sender = self.cursor.fetchone()
        self.cursor.execute("SELECT id FROM customers WHERE email = %s", (receiver_email,))
        receiver = self.cursor.fetchone()

        if not sender or not receiver:
            print("❌ Sender or receiver not found.")
            return
        if sender["balance"] < amount:
            print("⚠️ Insufficient balance.")
            return

        # Perform transaction
        self.cursor.execute("UPDATE customers SET balance = balance - %s WHERE id = %s", (amount, sender["id"]))
        self.cursor.execute("UPDATE customers SET balance = balance + %s WHERE id = %s", (amount, receiver["id"]))
        self.cursor.execute("INSERT INTO transactions (sender_id, receiver_id, amount) VALUES (%s, %s, %s)",
                            (sender["id"], receiver["id"], amount))
        self.conn.commit()

        print(f"✅ ₹{amount} transferred from {sender_email} → {receiver_email}")

    def check_balance(self, email):
        self.cursor.execute("SELECT name, balance FROM customers WHERE email = %s", (email,))
        result = self.cursor.fetchone()
        if result:
            print(f"👤 {result['name']} | 💰 Balance: ₹{result['balance']:.2f}")
        else:
            print("❌ Account not found.")

    def __del__(self):
        if self.conn.is_connected():
            self.cursor.close()
            self.conn.close()
