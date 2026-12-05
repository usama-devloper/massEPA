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
    conn = psycopg2.connect(pg_url)
    cur = conn.cursor()
    for table in ['users', 'audits', 'clients']:
        cur.execute(f"select column_name from information_schema.columns where table_name = '{table}'")
        cols = [r[0] for r in cur.fetchall()]
        print(f"Columns in {table}:", cols)
    cur.close()
    conn.close()

if __name__ == '__main__':
    main()
