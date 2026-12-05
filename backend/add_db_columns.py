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
    print("=== Database Migration: Add field_flags columns ===")
    
    # Check local SQLite database
    sqlite_db_path = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'mass_epa.db'))
    if os.path.exists(sqlite_db_path):
        print(f"Updating local SQLite database: {sqlite_db_path}")
        conn = sqlite3.connect(sqlite_db_path)
        cur = conn.cursor()
        
        # Add column to installations
        try:
            cur.execute("ALTER TABLE installations ADD COLUMN field_flags TEXT")
            print(" - Added field_flags to installations")
        except sqlite3.OperationalError as e:
            if "duplicate column name" in str(e).lower() or "already exists" in str(e).lower():
                print(" - field_flags already exists in installations")
            else:
                print(f" - Error installations: {e}")
                
        # Add column to constructies
        try:
            cur.execute("ALTER TABLE constructies ADD COLUMN field_flags TEXT")
            print(" - Added field_flags to constructies")
        except sqlite3.OperationalError as e:
            if "duplicate column name" in str(e).lower() or "already exists" in str(e).lower():
                print(" - field_flags already exists in constructies")
            else:
                print(f" - Error constructies: {e}")
                
        conn.commit()
        conn.close()
    else:
        print("SQLite database not found locally.")

    # Check PostgreSQL database URL
    pg_url = get_env_db_url()
    if pg_url and pg_url.startswith('postgresql'):
        print(f"Updating PostgreSQL database: {pg_url.split('@')[-1]}")
        try:
            conn = psycopg2.connect(pg_url)
            conn.autocommit = True
            cur = conn.cursor()
            
            # Add column to installations
            try:
                cur.execute("ALTER TABLE installations ADD COLUMN IF NOT EXISTS field_flags TEXT")
                print(" - Added field_flags to installations (PostgreSQL)")
            except Exception as e:
                print(f" - Error installations (PostgreSQL): {e}")
                
            # Add column to constructies
            try:
                cur.execute("ALTER TABLE constructies ADD COLUMN IF NOT EXISTS field_flags TEXT")
                print(" - Added field_flags to constructies (PostgreSQL)")
            except Exception as e:
                print(f" - Error constructies (PostgreSQL): {e}")
                
            cur.close()
            conn.close()
        except Exception as e:
            print(f"Error connecting to PostgreSQL: {e}")
    else:
        print("No PostgreSQL DATABASE_URL found in backend/.env.")

if __name__ == "__main__":
    main()
