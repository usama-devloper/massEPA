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

def alter_sqlite(cur, table_name, column_name):
    try:
        cur.execute(f"ALTER TABLE {table_name} ADD COLUMN {column_name} TEXT")
        print(f" - Added {column_name} to {table_name}")
    except sqlite3.OperationalError as e:
        if "duplicate column name" in str(e).lower() or "already exists" in str(e).lower():
            print(f" - {column_name} already exists in {table_name}")
        else:
            print(f" - Error {table_name}: {e}")

def alter_pg(cur, table_name, column_name):
    try:
        cur.execute(f"ALTER TABLE {table_name} ADD COLUMN IF NOT EXISTS {column_name} TEXT")
        print(f" - Added {column_name} to {table_name} (PostgreSQL)")
    except Exception as e:
        print(f" - Error {table_name} (PostgreSQL): {e}")

def main():
    print("=== Database Migration: Add complex columns ===")
    tables = [
        "building_details",
        "building_details_master",
        "building_details_owner",
        "building_details_inspector",
        "building_details_intern",
        "building_details_backoffice"
    ]
    columns = ["technisch_complex", "financieel_complex"]
    
    # Check local SQLite database
    sqlite_db_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mass_epa.db')
    if not os.path.exists(sqlite_db_path):
        sqlite_db_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'app.db')
        
    if os.path.exists(sqlite_db_path):
        print(f"Updating local SQLite database: {sqlite_db_path}")
        conn = sqlite3.connect(sqlite_db_path)
        cur = conn.cursor()
        for t in tables:
            for c in columns:
                alter_sqlite(cur, t, c)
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
            for t in tables:
                for c in columns:
                    alter_pg(cur, t, c)
            cur.close()
            conn.close()
        except Exception as e:
            print(f"Error connecting to PostgreSQL: {e}")
    else:
        print("No PostgreSQL DATABASE_URL found in backend/.env.")

if __name__ == "__main__":
    main()
