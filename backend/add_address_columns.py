import os
import sqlite3
import psycopg2

def get_env_db_url():
    env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env')
    if os.path.exists(env_path):
        with open(env_path, 'r') as f:
            for line in f:
                if line.startswith('DATABASE_URL='):
                    val = line.strip().split('=', 1)[1]
                    if val.startswith('postgresql') or val.startswith('sqlite'):
                        return val
    return None

def main():
    print("=== Database Migration: Add Structured Address columns ===")
    
    # 1. Update local SQLite database
    sqlite_db_path = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'mass_epa.db'))
    if os.path.exists(sqlite_db_path):
        print(f"Updating local SQLite database: {sqlite_db_path}")
        conn = sqlite3.connect(sqlite_db_path)
        cur = conn.cursor()
        
        columns_to_add = [
            ("straatnaam", "TEXT"),
            ("house_number", "TEXT"),
            ("toev", "TEXT"),
            ("postcode", "TEXT"),
            ("woonplaats", "TEXT")
        ]
        
        for col_name, col_type in columns_to_add:
            try:
                cur.execute(f"ALTER TABLE clients ADD COLUMN {col_name} {col_type}")
                print(f" - Added {col_name} to clients table (SQLite)")
            except sqlite3.OperationalError as e:
                if "duplicate column name" in str(e).lower() or "already exists" in str(e).lower():
                    print(f" - {col_name} already exists in clients table (SQLite)")
                else:
                    print(f" - Error adding {col_name} (SQLite): {e}")
                    
        conn.commit()
        conn.close()
    else:
        print("SQLite database not found locally.")

    # 2. Update PostgreSQL database (AWS RDS)
    pg_url = get_env_db_url()
    if pg_url and pg_url.startswith('postgresql'):
        print(f"Updating PostgreSQL database: {pg_url.split('@')[-1]}")
        try:
            conn = psycopg2.connect(pg_url)
            conn.autocommit = True
            cur = conn.cursor()
            
            columns_to_add = [
                ("straatnaam", "VARCHAR(255)"),
                ("house_number", "VARCHAR(50)"),
                ("toev", "VARCHAR(50)"),
                ("postcode", "VARCHAR(20)"),
                ("woonplaats", "VARCHAR(100)")
            ]
            
            for col_name, col_type in columns_to_add:
                try:
                    cur.execute(f"ALTER TABLE clients ADD COLUMN IF NOT EXISTS {col_name} {col_type}")
                    print(f" - Added {col_name} to clients table (PostgreSQL)")
                except Exception as e:
                    print(f" - Error adding {col_name} (PostgreSQL): {e}")
                    
            cur.close()
            conn.close()
        except Exception as e:
            print(f"Error connecting to PostgreSQL: {e}")
    else:
        print("No PostgreSQL DATABASE_URL found in backend/.env.")

if __name__ == "__main__":
    main()
