from services.bank_system import BankSystem

if __name__ == "__main__":
    bank = BankSystem()

    while True:
        print("\n🏦 Bankers Banking System")
        print("1️⃣  Create Account")
        print("2️⃣  Deposit")
        print("3️⃣  Withdraw")
        print("4️⃣  Transfer")
        print("5️⃣  Check Balance")
        print("6️⃣  Exit")

        choice = input("Enter your choice: ")

        if choice == "1":
            name = input("Enter name: ")
            email = input("Enter email: ")
            bank.create_account(name, email)
        elif choice == "2":
            email = input("Enter email: ")
            amount = float(input("Enter amount: "))
            bank.deposit(email, amount)
        elif choice == "3":
            email = input("Enter email: ")
            amount = float(input("Enter amount: "))
            bank.withdraw(email, amount)
        elif choice == "4":
            sender = input("Sender email: ")
            receiver = input("Receiver email: ")
            amount = float(input("Enter amount: "))
            bank.transfer(sender, receiver, amount)
        elif choice == "5":
            email = input("Enter email: ")
            bank.check_balance(email)
        elif choice == "6":
            print("👋 Exiting system. Goodbye!")
            break
        else:
            print("❌ Invalid choice. Try again.")
