import os
import sys

# Ensure the backend directory is in the python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import engine, SessionLocal
from app.models import BuildingDetails, MoederlistAdresses, generate_uuid

def main():
    print("=== Importing Data from BuildingDetails to MoederlistAdresses ===")
    
    db = SessionLocal()
    try:
        # Fetch all building details
        all_details = db.query(BuildingDetails).all()
        print(f"Found {len(all_details)} records in building_details.")
        
        imported_count = 0
        
        for detail in all_details:
            # Check if this address/postcode combo already exists in moederlist
            exists = db.query(MoederlistAdresses).filter(
                MoederlistAdresses.postcode == detail.postcode,
                MoederlistAdresses.adres == detail.adres
            ).first()
            
            if not exists:
                new_entry = MoederlistAdresses(
                    id=generate_uuid(),
                    adres=detail.adres,
                    postcode=detail.postcode,
                    plaats=detail.plaats,
                    wijk=detail.wijk,
                    neighborhood=detail.neighborhood,
                    gemeent=detail.gemeent,
                    technisch_complex=detail.technisch_complex,
                    financieel_complex=detail.financieel_complex,
                    bouwfase=detail.bouwfase,
                    opname=detail.opname,
                    svb_status=detail.svb_status,
                    bron=detail.bron,
                    gebouwtype=detail.gebouwtype,
                    subtype=detail.subtype,
                    ligging=detail.ligging,
                    daktype=detail.daktype,
                    gebouwhoogte=detail.gebouwhoogte,
                    gbo_ts=detail.gbo_ts,
                    leitungdoorvoeren=detail.leitungdoorvoeren,
                    aantal=detail.aantal,
                    aantal_avr=detail.aantal_avr,
                    renovation_status=detail.renovation_status,
                    renovation_year=detail.renovation_year,
                    bouwjaar=detail.bouwjaar,
                    pand_id=detail.pand_id,
                    vbo_id=detail.vbo_id,
                    start_floor=detail.start_floor,
                    number_of_floors=detail.number_of_floors,
                    basement=detail.basement,
                    crawling_space=detail.crawling_space,
                    has_floor_plans=detail.has_floor_plans,
                    floorplan_questions=detail.floorplan_questions,
                    vloeren_type=detail.vloeren_type,
                    wanden_type=detail.wanden_type,
                    field_flags=detail.field_flags,
                    streetview_url=detail.streetview_url
                )
                db.add(new_entry)
                imported_count += 1
                
        db.commit()
        print(f"Successfully imported {imported_count} new unique records into moederlist_adresses.")
        
    except Exception as e:
        print(f"An error occurred: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    main()
