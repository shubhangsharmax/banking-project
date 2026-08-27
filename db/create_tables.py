from connect_mysql import get_connection

def create_tables():
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS customers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        balance DECIMAL(10,2) DEFAULT 0.00
    )
    """)

    cursor.execute("""
    CREATE TABLE IF NOT EXISTS transactions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        sender_id INT,
        receiver_id INT,
        amount DECIMAL(10,2),
        date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (sender_id) REFERENCES customers(id),
        FOREIGN KEY (receiver_id) REFERENCES customers(id)
    )
    """)

    conn.commit()
    conn.close()
    print("✅ Database tables are ready!")

if __name__ == "__main__":
    create_tables()
