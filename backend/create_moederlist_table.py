import os
import sys
from sqlalchemy import inspect

# Ensure the backend directory is in the python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import engine
from app.models import Base, MoederlistAdresses

def main():
    print("=== Creating MoederlistAdresses Table ===")
    
    # Check if table already exists
    inspector = inspect(engine)
    if inspector.has_table("moederlist_adresses"):
        print("Table 'moederlist_adresses' already exists in the database.")
    else:
        print("Table 'moederlist_adresses' not found. Creating it now...")
        # Create only the MoederlistAdresses table
        MoederlistAdresses.__table__.create(bind=engine, checkfirst=True)
        print("Table 'moederlist_adresses' created successfully!")

if __name__ == "__main__":
    main()
