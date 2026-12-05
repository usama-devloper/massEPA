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
    print("=== Database Migration: Add reset_token columns to users ===")
    
    # Check local SQLite database
    sqlite_db_path = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'mass_epa.db'))
    if os.path.exists(sqlite_db_path):
        print(f"Updating local SQLite database: {sqlite_db_path}")
        conn = sqlite3.connect(sqlite_db_path)
        cur = conn.cursor()
        
        # Add columns to users
        try:
            cur.execute("ALTER TABLE users ADD COLUMN reset_token TEXT")
            print(" - Added reset_token to users")
        except sqlite3.OperationalError as e:
            if "duplicate column name" in str(e).lower() or "already exists" in str(e).lower():
                print(" - reset_token already exists in users")
            else:
                print(f" - Error reset_token: {e}")
                
        try:
            cur.execute("ALTER TABLE users ADD COLUMN reset_token_expires DATETIME")
            print(" - Added reset_token_expires to users")
        except sqlite3.OperationalError as e:
            if "duplicate column name" in str(e).lower() or "already exists" in str(e).lower():
                print(" - reset_token_expires already exists in users")
            else:
                print(f" - Error reset_token_expires: {e}")
                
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
            
            try:
                cur.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token TEXT")
                print(" - Added reset_token to users (PostgreSQL)")
            except Exception as e:
                print(f" - Error reset_token (PostgreSQL): {e}")
                
            try:
                cur.execute("ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token_expires TIMESTAMP")
                print(" - Added reset_token_expires to users (PostgreSQL)")
            except Exception as e:
                print(f" - Error reset_token_expires (PostgreSQL): {e}")
                
            cur.close()
            conn.close()
        except Exception as e:
            print(f"Error connecting to PostgreSQL: {e}")
    else:
        print("No PostgreSQL DATABASE_URL found in backend/.env.")

if __name__ == "__main__":
    main()
