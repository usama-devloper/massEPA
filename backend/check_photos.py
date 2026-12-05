import os
from sqlalchemy import create_engine, text

env_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env")
db_url = os.environ.get("DATABASE_URL")
if not db_url and os.path.exists(env_path):
    with open(env_path, "r", encoding="utf-8") as _f:
        for _line in _f:
            if _line.startswith("DATABASE_URL="):
                db_url = _line.strip().split("=", 1)[1].strip().strip('"').strip("'")
                break
if not db_url:
    raise RuntimeError("DATABASE_URL not configured in environment or backend/.env")
engine = create_engine(db_url)

with engine.connect() as conn:
    # 1. Get all audits
    print("--- AUDITS ---")
    audits = conn.execute(text("SELECT id, short_id FROM audits")).fetchall()
    for a in audits:
         # count photos for this audit
         p_count = conn.execute(text("SELECT COUNT(*) FROM audit_photos WHERE audit_id = :id"), {"id": a[0]}).scalar()
         print(f"Audit ID: {a[0]} | Short ID: {a[1]} | Photos Count: {p_count}")
         
         # print photo details if count > 0
         if p_count > 0:
             photos = conn.execute(text("SELECT id, scope, category, file_name, file_url FROM audit_photos WHERE audit_id = :id"), {"id": a[0]}).fetchall()
             for p in photos:
                 print(f"  Photo ID: {p[0]} | Scope: {p[1]} | Category: {p[2]} | Name: {p[3]} | URL: {p[4]}")
