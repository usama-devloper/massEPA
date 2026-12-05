import sys
import os
from sqlalchemy import text
from app.database import engine

def main():
    tables = [
        "building_details",
        "building_details_master",
        "building_details_owner",
        "building_details_inspector",
        "building_details_intern",
        "building_details_backoffice"
    ]
    with engine.connect() as conn:
        for t in tables:
            try:
                print(f"Altering table {t} to add 'aantal' column...")
                conn.execute(text(f"ALTER TABLE {t} ADD COLUMN aantal INTEGER;"))
                conn.commit()
                print(f"Successfully added column 'aantal' to {t}")
            except Exception as e:
                print(f"Failed or already exists for {t}: {e}")

if __name__ == "__main__":
    main()
