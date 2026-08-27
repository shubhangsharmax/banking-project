import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

from flask import Flask, render_template, request, redirect, session, flash, jsonify
from db.connect_mysql import get_connection
from werkzeug.security import generate_password_hash, check_password_hash

app = Flask(__name__)
app.secret_key = "supersecretkey"  # ⚠️ Change this before deploying


# 🏦 Home Route
@app.route("/")
def index():
    return render_template("index.html")


# 🧾 Register Route
@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        name = request.form["name"].strip()
        email = request.form["email"].strip().lower()
        password = request.form["password"]

        if not (name and email and password):
            flash("All fields are required!", "warning")
            return redirect("/register")

        hashed_pw = generate_password_hash(password)

        try:
            conn = get_connection()
            with conn.cursor() as cursor:
                cursor.execute("SELECT * FROM customers WHERE email = %s", (email,))
                if cursor.fetchone():
                    flash("Email already registered!", "danger")
                    return redirect("/register")

                cursor.execute(
                    "INSERT INTO customers (name, email, password, balance) VALUES (%s, %s, %s, %s)",
                    (name, email, hashed_pw, 10000)
                )
                conn.commit()

            flash("Account created successfully! Please login.", "success")
            return redirect("/login")

        except Exception as e:
            flash(f"Database error: {e}", "danger")
            return redirect("/register")

        finally:
            if conn:
                conn.close()

    return render_template("register.html")


# 🔑 Login Route
@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        email = request.form["email"].strip().lower()
        password = request.form["password"]

        try:
            conn = get_connection()
            with conn.cursor(dictionary=True) as cursor:
                cursor.execute("SELECT * FROM customers WHERE email = %s", (email,))
                user = cursor.fetchone()

            if user and check_password_hash(user["password"], password):
                session["user_id"] = user["id"]
                flash(f"Welcome back, {user['name']}!", "success")
                return redirect("/dashboard")
            else:
                flash("Invalid credentials!", "danger")

        except Exception as e:
            flash(f"Error: {e}", "danger")

        finally:
            if conn:
                conn.close()

    return render_template("login.html")


# 💼 Dashboard Route
@app.route("/dashboard")
def dashboard():
    if "user_id" not in session:
        return redirect("/login")

    try:
        conn = get_connection()
        with conn.cursor(dictionary=True) as cursor:
            cursor.execute("SELECT * FROM customers WHERE id = %s", (session["user_id"],))
            user = cursor.fetchone()

        return render_template("dashboard.html", user=user)

    finally:
        if conn:
            conn.close()


# 💸 Transfer Money Route
@app.route("/transfer", methods=["GET", "POST"])
def transfer():
    if "user_id" not in session:
        return redirect("/login")

    if request.method == "POST":
        receiver_email = request.form["receiver"].strip().lower()
        amount = float(request.form["amount"])

        try:
            conn = get_connection()
            with conn.cursor(dictionary=True) as cursor:
                # Get sender & receiver
                cursor.execute("SELECT id, balance, email FROM customers WHERE id = %s", (session["user_id"],))
                sender = cursor.fetchone()

                cursor.execute("SELECT id FROM customers WHERE email = %s", (receiver_email,))
                receiver = cursor.fetchone()

                if not receiver:
                    flash("Receiver not found!", "danger")
                    return redirect("/transfer")

                if sender["email"] == receiver_email:
                    flash("You cannot transfer money to yourself!", "warning")
                    return redirect("/transfer")

                if sender["balance"] < amount:
                    flash("Insufficient balance!", "warning")
                    return redirect("/transfer")

                # Perform transfer
                cursor.execute("UPDATE customers SET balance = balance - %s WHERE id = %s", (amount, sender["id"]))
                cursor.execute("UPDATE customers SET balance = balance + %s WHERE id = %s", (amount, receiver["id"]))
                cursor.execute(
                    "INSERT INTO transactions (sender_id, receiver_id, amount) VALUES (%s, %s, %s)",
                    (sender["id"], receiver["id"], amount)
                )
                conn.commit()

            flash(f"₹{amount:.2f} transferred successfully to {receiver_email}!", "success")
            return redirect("/dashboard")

        except Exception as e:
            flash(f"Transfer failed: {e}", "danger")

        finally:
            if conn:
                conn.close()

    return render_template("transfer.html")


# 💰 Deposit Money Route
@app.route("/deposit", methods=["GET", "POST"])
def deposit():
    if "user_id" not in session:
        return redirect("/login")

    if request.method == "POST":
        amount = float(request.form["amount"])

        if amount <= 0:
            flash("Deposit amount must be positive!", "warning")
            return redirect("/deposit")

        try:
            conn = get_connection()
            with conn.cursor() as cursor:
                cursor.execute("UPDATE customers SET balance = balance + %s WHERE id = %s", (amount, session["user_id"]))
                cursor.execute("INSERT INTO transactions (sender_id, receiver_id, amount) VALUES (%s, %s, %s)",
                               (session["user_id"], session["user_id"], amount))  # Self-transfer for deposit
                conn.commit()

            flash(f"₹{amount:.2f} deposited successfully!", "success")
            return redirect("/dashboard")

        except Exception as e:
            flash(f"Deposit failed: {e}", "danger")

        finally:
            if conn:
                conn.close()

    return render_template("deposit.html")


# 💸 Withdraw Money Route
@app.route("/withdraw", methods=["GET", "POST"])
def withdraw():
    if "user_id" not in session:
        return redirect("/login")

    if request.method == "POST":
        amount = float(request.form["amount"])

        if amount <= 0:
            flash("Withdrawal amount must be positive!", "warning")
            return redirect("/withdraw")

        try:
            conn = get_connection()
            with conn.cursor(dictionary=True) as cursor:
                cursor.execute("SELECT balance FROM customers WHERE id = %s", (session["user_id"],))
                user = cursor.fetchone()

                if user["balance"] < amount:
                    flash("Insufficient balance!", "warning")
                    return redirect("/withdraw")

                cursor.execute("UPDATE customers SET balance = balance - %s WHERE id = %s", (amount, session["user_id"]))
                cursor.execute("INSERT INTO transactions (sender_id, receiver_id, amount) VALUES (%s, %s, %s)",
                               (session["user_id"], session["user_id"], -amount))  # Negative for withdrawal
                conn.commit()

            flash(f"₹{amount:.2f} withdrawn successfully!", "success")
            return redirect("/dashboard")

        except Exception as e:
            flash(f"Withdrawal failed: {e}", "danger")

        finally:
            if conn:
                conn.close()

    return render_template("withdraw.html")


# 📜 View Transaction History
@app.route("/transactions")
def transactions():
    if "user_id" not in session:
        return redirect("/login")

    try:
        conn = get_connection()
        with conn.cursor(dictionary=True) as cursor:
            cursor.execute("""
                SELECT t.id, c1.email AS sender, c2.email AS receiver, t.amount, t.timestamp
                FROM transactions t
                JOIN customers c1 ON t.sender_id = c1.id
                JOIN customers c2 ON t.receiver_id = c2.id
                WHERE t.sender_id = %s OR t.receiver_id = %s
                ORDER BY t.timestamp DESC
            """, (session["user_id"], session["user_id"]))
            txns = cursor.fetchall()

        return render_template("transactions.html", txns=txns)

    finally:
        if conn:
            conn.close()


# 👤 Profile Route
@app.route("/profile")
def profile():
    if "user_id" not in session:
        return redirect("/login")

    try:
        conn = get_connection()
        with conn.cursor(dictionary=True) as cursor:
            cursor.execute("SELECT * FROM customers WHERE id = %s", (session["user_id"],))
            user = cursor.fetchone()

        return render_template("profile.html", user=user)

    finally:
        if conn:
            conn.close()


# 🚪 Logout Route
@app.route("/logout")
def logout():
    session.pop("user_id", None)
    flash("You’ve been logged out.", "info")
    return redirect("/")


if __name__ == "__main__":
    app.run(debug=True)
