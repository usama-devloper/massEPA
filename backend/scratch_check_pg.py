import psycopg2
import os

def get_env_db_url():
    env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env')
    if os.path.exists(env_path):
        with open(env_path, 'r') as f:
            for line in f:
                if line.startswith('DATABASE_URL='):
                    val = line.strip().split('=', 1)[1]
                    return val
    return None

def main():
    pg_url = get_env_db_url()
    if pg_url:
        print(f"Connecting to: {pg_url.split('@')[-1]}")
        conn = psycopg2.connect(pg_url)
        cur = conn.cursor()
        
        print("\n--- PostgreSQL Audits ---")
        cur.execute("SELECT id, client_id, short_id, status FROM audits")
        for row in cur.fetchall():
            print(f"Audit ID: {row[0]}, Client ID: {row[1]}, Short ID: {row[2]}, Status: {row[3]}")
            
        print("\n--- PostgreSQL Clients ---")
        cur.execute("SELECT id, user_id, full_name, email, address FROM clients")
        for row in cur.fetchall():
            print(f"Client ID: {row[0]}, User ID: {row[1]}, Name: {row[2]}, Email: {row[3]}, Address: {row[4]}")
            
        print("\n--- PostgreSQL Building Details ---")
        cur.execute("SELECT audit_id, adres, postcode, plaats FROM building_details")
        for row in cur.fetchall():
            print(f"Audit ID: {row[0]}, Adres: {row[1]}, Postcode: {row[2]}, Plaats: {row[3]}")

        cur.close()
        conn.close()
    else:
        print("No DATABASE_URL found.")

if __name__ == "__main__":
    main()
