from sqlalchemy.orm import Session
from app.database import SessionLocal
from app import models
from app.routers.clients import format_address_string, sync_client_address_to_audits

db = SessionLocal()
try:
    print("=== Testing Sync Address Logic ===")
    # 1. Fetch user & client
    user = db.query(models.User).filter(models.User.email == "j.jansen@example.com").first()
    client = user.clients[0] if user.clients else None
    
    if not client:
        print("Error: Client not found for j.jansen@example.com")
        exit(1)
        
    print(f"Original Client Address: {client.address}")
    
    # 2. Modify address fields
    client.straatnaam = "Nieuwe Straat"
    client.house_number = "99"
    client.toev = "B"
    client.postcode = "9999 XX"
    client.woonplaats = "Utrecht"
    
    client.address = format_address_string(
        client.straatnaam, client.house_number, client.toev, client.postcode, client.woonplaats
    )
    
    # 3. Trigger sync helper
    sync_client_address_to_audits(db, client)
    db.commit()
    
    print("\nAfter Update:")
    db.refresh(client)
    print(f"Client Address: {client.address}")
    print(f"Client straatnaam: {client.straatnaam}")
    
    # Check audits and building details
    for audit in client.audits:
        print(f"\nAudit ID: {audit.id}")
        db.refresh(audit.building_details)
        db.refresh(audit.building_details_owner)
        db.refresh(audit.building_details_master)
        print(f" - building_details.adres: {audit.building_details.adres}")
        print(f" - building_details.postcode: {audit.building_details.postcode}")
        print(f" - building_details.plaats: {audit.building_details.plaats}")
        print(f" - building_details_owner.adres: {audit.building_details_owner.adres}")
        print(f" - building_details_master.adres: {audit.building_details_master.adres}")

finally:
    db.close()
