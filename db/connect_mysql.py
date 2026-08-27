import mysql.connector

def get_connection():
    try:
        connection = mysql.connector.connect(
            host="localhost",
            user="root",
            password="shubhang",  # change this
            database="banking_system"
        )
        print("✅ Database connected successfully!")
        return connection
    except mysql.connector.Error as err:
        print(f"❌ Database connection error: {err}")

if __name__ == "__main__":
    get_connection()
