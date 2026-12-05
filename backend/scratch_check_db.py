import sqlite3
import os

db_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "mass_epa.db"))
print(f"Connecting to: {db_path}")

conn = sqlite3.connect(db_path)
cur = conn.cursor()

print("\n--- Users Table ---")
cur.execute("SELECT id, email, full_name, role FROM users")
for row in cur.fetchall():
    print(f"User ID: {row[0]}, Email: {row[1]}, Name: {row[2]}, Role: {row[3]}")

print("\n--- Clients Table ---")
cur.execute("SELECT id, user_id, full_name, email, address FROM clients")
for row in cur.fetchall():
    print(f"Client ID: {row[0]}, User ID: {row[1]}, Name: {row[2]}, Email: {row[3]}, Address: {row[4]}")

print("\n--- Audits Table ---")
cur.execute("SELECT id, client_id, status FROM audits")
for row in cur.fetchall():
    print(f"Audit ID: {row[0]}, Client ID: {row[1]}, Status: {row[2]}")

conn.close()
