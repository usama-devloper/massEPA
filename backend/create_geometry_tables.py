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
    print("=== Database Migration: Create Geometry & Overstek Tables ===")
    
    # 1. Update SQLite Database
    sqlite_paths = [
        os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'mass_epa.db')),
        os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'app.db')),
        os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'mass_epa.db'))
    ]
    
    for sqlite_db_path in sqlite_paths:
        if os.path.exists(sqlite_db_path):
            print(f"Updating local SQLite database: {sqlite_db_path}")
            conn = sqlite3.connect(sqlite_db_path)
            cur = conn.cursor()
            
            cur.execute("""
            CREATE TABLE IF NOT EXISTS bouwkundig_rows (
                id VARCHAR(36) PRIMARY KEY,
                audit_id VARCHAR(36) NOT NULL,
                constructie_id VARCHAR(36),
                type VARCHAR(50),
                naam VARCHAR(255),
                gevel VARCHAR(100),
                orientation VARCHAR(50),
                grenst_aan VARCHAR(100),
                breedte VARCHAR(50),
                hoogte VARCHAR(50),
                oppervlakte VARCHAR(50),
                hellingshoek VARCHAR(50),
                perimeter VARCHAR(50),
                invoer VARCHAR(100),
                rc VARCHAR(50),
                kozijn_area VARCHAR(50),
                kozijn_ids TEXT,
                field_flags TEXT,
                FOREIGN KEY(audit_id) REFERENCES audits(id)
            )
            """)
            
            cur.execute("""
            CREATE TABLE IF NOT EXISTS kozijnen_library (
                id VARCHAR(36) PRIMARY KEY,
                audit_id VARCHAR(36) NOT NULL,
                naam VARCHAR(100),
                width VARCHAR(50),
                height VARCHAR(50),
                area VARCHAR(50),
                constructie VARCHAR(255),
                FOREIGN KEY(audit_id) REFERENCES audits(id)
            )
            """)
            
            cur.execute("""
            CREATE TABLE IF NOT EXISTS overstek_rows (
                id VARCHAR(36) PRIMARY KEY,
                audit_id VARCHAR(36) NOT NULL,
                folder VARCHAR(100),
                revit VARCHAR(100),
                type VARCHAR(50),
                kozijn_id VARCHAR(36),
                constructie_id VARCHAR(36),
                kozijn_area VARCHAR(50),
                gevel VARCHAR(100),
                hbdiff VARCHAR(50),
                hbdist VARCHAR(50),
                hb VARCHAR(50),
                bbaf VARCHAR(50),
                bbbr VARCHAR(50),
                bb VARCHAR(50),
                hodiff VARCHAR(50),
                hodist VARCHAR(50),
                ho VARCHAR(50),
                conclusion VARCHAR(100),
                zonwering VARCHAR(100),
                FOREIGN KEY(audit_id) REFERENCES audits(id)
            )
            """)
            
            conn.commit()
            conn.close()
            print(" - Local SQLite tables created/verified successfully.")
            
    # 2. Update PostgreSQL Database (AWS RDS)
    pg_url = get_env_db_url()
    if pg_url and pg_url.startswith('postgresql'):
        print(f"Updating PostgreSQL database: {pg_url.split('@')[-1]}")
        try:
            conn = psycopg2.connect(pg_url)
            conn.autocommit = True
            cur = conn.cursor()
            
            cur.execute("""
            CREATE TABLE IF NOT EXISTS bouwkundig_rows (
                id VARCHAR(36) PRIMARY KEY,
                audit_id VARCHAR(36) NOT NULL,
                constructie_id VARCHAR(36),
                type VARCHAR(50),
                naam VARCHAR(255),
                gevel VARCHAR(100),
                orientation VARCHAR(50),
                grenst_aan VARCHAR(100),
                breedte VARCHAR(50),
                hoogte VARCHAR(50),
                oppervlakte VARCHAR(50),
                hellingshoek VARCHAR(50),
                perimeter VARCHAR(50),
                invoer VARCHAR(100),
                rc VARCHAR(50),
                kozijn_area VARCHAR(50),
                kozijn_ids TEXT,
                field_flags TEXT,
                FOREIGN KEY(audit_id) REFERENCES audits(id) ON DELETE CASCADE
            )
            """)
            print(" - Created/Verified table bouwkundig_rows")

            cur.execute("""
            CREATE TABLE IF NOT EXISTS kozijnen_library (
                id VARCHAR(36) PRIMARY KEY,
                audit_id VARCHAR(36) NOT NULL,
                naam VARCHAR(100),
                width VARCHAR(50),
                height VARCHAR(50),
                area VARCHAR(50),
                constructie VARCHAR(255),
                FOREIGN KEY(audit_id) REFERENCES audits(id) ON DELETE CASCADE
            )
            """)
            print(" - Created/Verified table kozijnen_library")

            cur.execute("""
            CREATE TABLE IF NOT EXISTS overstek_rows (
                id VARCHAR(36) PRIMARY KEY,
                audit_id VARCHAR(36) NOT NULL,
                folder VARCHAR(100),
                revit VARCHAR(100),
                type VARCHAR(50),
                kozijn_id VARCHAR(36),
                constructie_id VARCHAR(36),
                kozijn_area VARCHAR(50),
                gevel VARCHAR(100),
                hbdiff VARCHAR(50),
                hbdist VARCHAR(50),
                hb VARCHAR(50),
                bbaf VARCHAR(50),
                bbbr VARCHAR(50),
                bb VARCHAR(50),
                hodiff VARCHAR(50),
                hodist VARCHAR(50),
                ho VARCHAR(50),
                conclusion VARCHAR(100),
                zonwering VARCHAR(100),
                FOREIGN KEY(audit_id) REFERENCES audits(id) ON DELETE CASCADE
            )
            """)
            print(" - Created/Verified table overstek_rows")
            
            cur.close()
            conn.close()
            print(" - PostgreSQL tables created/verified successfully on RDS.")
        except Exception as e:
            print(f"Error connecting/migrating PostgreSQL: {e}")
    else:
        print("No PostgreSQL DATABASE_URL found in backend/.env.")

if __name__ == "__main__":
    main()
