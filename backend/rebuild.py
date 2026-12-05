import sys
import os

from app.database import SessionLocal
from app.routers.audits import rebuild_consolidated_building_details

db = SessionLocal()
try:
    rebuild_consolidated_building_details(db, 'audit-1111-2222-3333')
    db.commit()
    print("Rebuilt successfully!")
except Exception as e:
    print(f"Error: {e}")
finally:
    db.close()
