import os
import sys
import sqlite3
import psycopg2
from urllib.parse import urlparse
from sqlalchemy import create_engine

# Add parent directory to path so app can be imported
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Import the database models to allow SQLAlchemy to create standard tables
from app.database import Base
from app import models

# SQL schema to create the ep-online table in PostgreSQL
CREATE_EP_ONLINE_SQL = '''
CREATE TABLE IF NOT EXISTS "ep-online" (
    provincie character varying(10),
    id_loc character varying(14),
    pand_id character varying(20),
    vbo_id character varying(20),
    nummer_id character varying(20),
    registratiedatum date,
    opnamedatum date,
    geldigtot date,
    certificaathouder character varying(255),
    soortopname character varying(255),
    status character varying(255),
    berekeningstype character varying(255),
    opbasisvanreferentiegebouw smallint,
    gebouwklasse character varying(2),
    gebouwtype character varying(255),
    gebouwsubtype character varying(255),
    sbicode text,
    projectnaam text,
    projectobject text,
    bouwjaar integer,
    gebruiksoppervlaktethermischezone numeric(7,2),
    compactheid numeric(5,2),
    energieklasse text,
    energieindex numeric(5,2),
    energieindexemgforfaitair numeric(5,2),
    energiebehoefte numeric(7,2),
    primairefossieleenergie numeric(7,2),
    primairefossieleenergieemgforfaitair numeric(7,2),
    aandeelhernieuwbareenergie numeric(4,1),
    aandeelhernieuwbareenergieemgforfaitair numeric(4,1),
    temperatuuroverschrijding numeric(5,2),
    warmtebehoefte numeric(7,2),
    eisenergiebehoefte text,
    eisprimairefossieleenergie text,
    eisaandeelhernieuwbareenergie text,
    eistemperatuuroverschrijding text,
    berekendeco2emissie numeric(8,2),
    berekendeenergieverbruik numeric(9,2)
);
'''

def get_env_db_url():
    """Tries to read the PostgreSQL DATABASE_URL from .env file."""
    env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env')
    if os.path.exists(env_path):
        with open(env_path, 'r') as f:
            for line in f:
                if line.startswith('DATABASE_URL='):
                    val = line.strip().split('=', 1)[1]
                    if val.startswith('postgresql'):
                        return val
    return None

def main():
    print("=== massEPA SQLite to PostgreSQL Migration ===")
    
    # 1. Connect to local SQLite Database
    sqlite_db_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'mass_epa.db')
    sqlite_db_path = os.path.abspath(sqlite_db_path)
    if not os.path.exists(sqlite_db_path):
        print(f"Error: SQLite database file not found at: {sqlite_db_path}")
        sys.exit(1)
        
    print(f"Connecting to SQLite: {sqlite_db_path}")
    sqlite_conn = sqlite3.connect(sqlite_db_path)
    
    # 2. Resolve target PostgreSQL URL
    pg_url = get_env_db_url()
    if not pg_url:
        print("\nCould not find a PostgreSQL DATABASE_URL in backend/.env.")
        print("Please enter the PostgreSQL URL manually.")
        print("Format: postgresql://username:password@hostname:5432/database_name")
        pg_url = input("DATABASE_URL: ").strip()
        
    if not pg_url.startswith('postgresql'):
        print("Error: Target database must be a PostgreSQL connection URL.")
        sys.exit(1)
        
    # 3. Create target standard tables using SQLAlchemy
    print("\nConnecting to PostgreSQL and creating schemas...")
    try:
        pg_engine = create_engine(pg_url)
        # Create standard tables defined in SQLAlchemy models
        Base.metadata.create_all(bind=pg_engine)
        print("Created standard tables successfully via SQLAlchemy.")
    except Exception as e:
        print(f"Error initializing standard schemas in PostgreSQL: {e}")
        sys.exit(1)

    # 4. Create custom ep-online table using psycopg2
    try:
        pg_conn = psycopg2.connect(pg_url)
        pg_cur = pg_conn.cursor()
        print("Creating custom 'ep-online' table...")
        pg_cur.execute(CREATE_EP_ONLINE_SQL)
        pg_conn.commit()
        print("Custom 'ep-online' table created or already exists.")
    except Exception as e:
        print(f"Error creating 'ep-online' table: {e}")
        sys.exit(1)

    # 5. Perform data migration
    try:
        # Disable all triggers/foreign keys checks temporarily in PostgreSQL for this session
        # This prevents constraint ordering errors
        pg_cur.execute("SET session_replication_role = 'replica';")
        pg_conn.commit()
        print("\nTemporarily disabled PostgreSQL foreign key triggers for migration.")
        
        # Get list of all tables from SQLite
        sqlite_cur = sqlite_conn.cursor()
        sqlite_cur.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
        tables = [row[0] for row in sqlite_cur.fetchall()]
        
        print(f"Found {len(tables)} tables to migrate from SQLite.")
        
        for table in tables:
            if table == 'ep-online':
                print(f"\nSkipping data migration for table '{table}' (will import later).")
                continue
                
            print(f"\nMigrating table '{table}'...")
            
            # Read columns and rows from SQLite
            sqlite_cur.execute(f'SELECT * FROM "{table}"')
            rows = sqlite_cur.fetchall()
            
            if not rows:
                print(f" - Table '{table}' is empty. Skipping data import.")
                continue
                
            columns = [desc[0] for desc in sqlite_cur.description]
            
            # Clean up target table data in PostgreSQL
            pg_cur.execute(f'TRUNCATE TABLE "{table}" CASCADE')
            
            col_str = ", ".join(f'"{col}"' for col in columns)
            placeholders = ", ".join(["%s"] * len(columns))
            insert_query = f'INSERT INTO "{table}" ({col_str}) VALUES ({placeholders})'
            
            # Bulk migration in chunks
            chunk_size = 2000
            total_migrated = 0
            for i in range(0, len(rows), chunk_size):
                chunk = rows[i:i+chunk_size]
                # Convert SQLite values or handle custom cleaning if needed
                # (SQLite datetime strings will auto-coerce in psycopg2 if formatted properly)
                pg_cur.executemany(insert_query, chunk)
                total_migrated += len(chunk)
                print(f" - Migrated {total_migrated}/{len(rows)} rows...")
                
            pg_conn.commit()
            print(f"Successfully migrated table '{table}'.")

    except Exception as e:
        print(f"\nError occurred during data migration: {e}")
        pg_conn.rollback()
        sys.exit(1)
        
    finally:
        # Re-enable triggers and foreign keys constraints
        try:
            pg_cur.execute("SET session_replication_role = 'origin';")
            pg_conn.commit()
            print("\nRe-enabled PostgreSQL foreign key triggers.")
            pg_cur.close()
            pg_conn.close()
        except:
            pass
        sqlite_conn.close()

    print("\n=== Data Migration Completed Successfully! ===")

if __name__ == "__main__":
    main()
