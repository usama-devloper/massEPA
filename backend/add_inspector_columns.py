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
    print("=== Database Migration: Add Inspector Company details to users table ===")
    
    # 1. Update local SQLite database
    sqlite_db_path = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'mass_epa.db'))
    if os.path.exists(sqlite_db_path):
        print(f"Updating local SQLite database: {sqlite_db_path}")
        conn = sqlite3.connect(sqlite_db_path)
        cur = conn.cursor()
        
        columns_to_add = [
            ("company_name", "TEXT"),
            ("company_address", "TEXT"),
            ("company_postcode", "TEXT"),
            ("company_city", "TEXT")
        ]
        
        for col_name, col_type in columns_to_add:
            try:
                cur.execute(f"ALTER TABLE users ADD COLUMN {col_name} {col_type}")
                print(f" - Added {col_name} to users table (SQLite)")
            except sqlite3.OperationalError as e:
                if "duplicate column name" in str(e).lower() or "already exists" in str(e).lower():
                    print(f" - {col_name} already exists in users table (SQLite)")
                else:
                    print(f" - Error adding {col_name} (SQLite): {e}")
                    
        conn.commit()
        conn.close()
    else:
        print("SQLite database not found locally.")
        
    # 2. Update PostgreSQL database
    db_url = get_env_db_url()
    if db_url and db_url.startswith('postgresql'):
        print(f"Updating PostgreSQL database: {db_url.split('@')[-1]}")
        try:
            conn = psycopg2.connect(db_url)
            cur = conn.cursor()
            
            columns_to_add = [
                ("company_name", "VARCHAR(255)"),
                ("company_address", "VARCHAR(255)"),
                ("company_postcode", "VARCHAR(20)"),
                ("company_city", "VARCHAR(100)")
            ]
            
            for col_name, col_type in columns_to_add:
                try:
                    cur.execute(f"ALTER TABLE users ADD COLUMN {col_name} {col_type}")
                    print(f" - Added {col_name} to users table (PostgreSQL)")
                except Exception as e:
                    if "duplicate column" in str(e).lower() or "already exists" in str(e).lower():
                        print(f" - {col_name} already exists in users table (PostgreSQL)")
                    else:
                        print(f" - Error adding {col_name} (PostgreSQL): {e}")
            
            conn.commit()
            cur.close()
            conn.close()
        except Exception as e:
            print(f"Failed to connect or migrate PostgreSQL: {e}")
    else:
        print("PostgreSQL DATABASE_URL not configured.")

if __name__ == "__main__":
    main()
