import os
import sys
import csv
import uuid
import random
from datetime import datetime
import shutil

# Ensure backend directory is in python path
backend_dir = os.path.dirname(os.path.abspath(__file__))
os.chdir(backend_dir)
sys.path.insert(0, backend_dir)

from app.database import SessionLocal
from app import models

def parse_int(val):
    if val is None:
        return None
    val = str(val).strip()
    if not val or val.upper() == 'NULL':
        return None
    try:
        return int(float(val))
    except (ValueError, TypeError):
        return None

def parse_str(val):
    if val is None:
        return None
    val = str(val).strip()
    if not val or val.upper() == 'NULL':
        return None
    return val

def generate_unique_short_id(db):
    while True:
        short_id = f"{random.randint(0, 999999):06d}"
        exists = db.query(models.Audit).filter(models.Audit.short_id == short_id).first()
        if not exists:
            return short_id

def import_csv(file_path: str):
    if not os.path.exists(file_path):
        print(f"Error: File not found at {file_path}")
        return False

    print(f"Reading CSV file: {file_path}")
    db = SessionLocal()

    try:
        with open(file_path, mode='r', encoding='utf-8') as f:
            reader = csv.DictReader(f)
            rows = [r for r in reader if any(r.values()) and r.get('adres') and r.get('adres').strip()]

        print(f"Found {len(rows)} valid address row(s) to import.")

        for row in rows:
            adres = parse_str(row.get('adres'))
            postcode = parse_str(row.get('postcode'))
            plaats = parse_str(row.get('plaats')) or "Almere"

            print(f"\nProcessing address: '{adres}', Postcode: '{postcode}', Plaats: '{plaats}'")

            # Prepare building details fields dict
            data_dict = {
                "adres": adres,
                "postcode": postcode,
                "plaats": plaats,
                "wijk": parse_str(row.get('wijk')),
                "neighborhood": parse_str(row.get('neighborhood')),
                "gemeent": parse_str(row.get('gemeent')),
                "technisch_complex": parse_str(row.get('technisch_complex')),
                "financieel_complex": parse_str(row.get('financieel_complex')),
                "bouwfase": parse_str(row.get('bouwfase')),
                "opname": parse_str(row.get('opname')),
                "svb_status": parse_str(row.get('svb_status')),
                "bron": parse_str(row.get('bron')),
                "gebouwtype": parse_str(row.get('gebouwtype')),
                "subtype": parse_str(row.get('subtype')),
                "ligging": parse_str(row.get('ligging')),
                "daktype": parse_str(row.get('daktype')),
                "gebouwhoogte": parse_str(row.get('gebouwhoogte')),
                "gbo_ts": parse_str(row.get('gbo_ts')),
                "leitungdoorvoeren": parse_str(row.get('leitungdoorvoeren')),
                "aantal": parse_int(row.get('aantal')),
                "aantal_avr": parse_int(row.get('aantal_avr')),
                "renovation_status": parse_str(row.get('renovation_status')),
                "renovation_year": parse_str(row.get('renovation_year')),
                "bouwjaar": parse_str(row.get('bouwjaar')),
                "pand_id": parse_str(row.get('pand_id')),
                "vbo_id": parse_str(row.get('vbo_id')),
                "start_floor": parse_int(row.get('start_floor')),
                "number_of_floors": parse_int(row.get('number_of_floors')),
                "basement": parse_str(row.get('basement')) or "Nee",
                "crawling_space": parse_str(row.get('crawling_space')) or "Nee",
                "has_floor_plans": parse_str(row.get('has_floor_plans')) or "Ja",
                "floorplan_questions": parse_str(row.get('floorplan_questions')) or "Ja",
                "vloeren_type": parse_str(row.get('vloeren_type')),
                "wanden_type": parse_str(row.get('wanden_type')),
                "field_flags": parse_str(row.get('field_flags')),
                "streetview_url": parse_str(row.get('streetview_url')),
                "latitude": parse_str(row.get('latitude')),
                "longitude": parse_str(row.get('longitude')),
                "sv_heading": parse_str(row.get('sv_heading')),
                "sv_pitch": parse_str(row.get('sv_pitch')),
                "sv_zoom": parse_str(row.get('sv_zoom'))
            }

            # 1. Upsert into MoederlistAdresses
            moeder_entry = db.query(models.MoederlistAdresses).filter(
                models.MoederlistAdresses.postcode == postcode,
                models.MoederlistAdresses.adres == adres
            ).first()

            if moeder_entry:
                print(f"  -> Updating existing moederlist_adresses record (ID: {moeder_entry.id})")
                for k, v in data_dict.items():
                    setattr(moeder_entry, k, v)
            else:
                print("  -> Creating new moederlist_adresses record")
                moeder_entry = models.MoederlistAdresses(
                    id=str(uuid.uuid4()),
                    **data_dict
                )
                db.add(moeder_entry)
            db.flush()

            # 2. Check or create Client & Audit dossier
            client = db.query(models.Client).filter(
                models.Client.address.ilike(f"%{adres}%")
            ).first()

            if not client:
                print("  -> Creating new client record")
                client = models.Client(
                    id=str(uuid.uuid4()),
                    full_name=f"Bewoner {adres}",
                    email=f"{adres.lower().replace(' ', '')}@test.com",
                    phone="0612345678",
                    address=adres,
                    straatnaam=adres.split()[0] if ' ' in adres else adres,
                    house_number=adres.split()[-1] if ' ' in adres else "",
                    postcode=postcode,
                    woonplaats=plaats
                )
                db.add(client)
                db.flush()
            else:
                print(f"  -> Using existing client record (ID: {client.id})")

            # Check if Audit exists for this client
            audit = db.query(models.Audit).filter(models.Audit.client_id == client.id).first()

            if not audit:
                short_code = generate_unique_short_id(db)
                print(f"  -> Creating new Audit dossier (short_id: {short_code})")
                audit = models.Audit(
                    id=str(uuid.uuid4()),
                    client_id=client.id,
                    inspector_id=None,
                    bid_intern_id=None,
                    status="DRAFT",
                    inspection_date=datetime.utcnow(),
                    short_id=short_code
                )
                db.add(audit)
                db.flush()

                # Create BuildingDetails
                bd = models.BuildingDetails(audit_id=audit.id, **data_dict)
                db.add(bd)

                # Create Role specific building details
                bd_owner = models.BuildingDetailsOwner(audit_id=audit.id, **data_dict)
                bd_master = models.BuildingDetailsMaster(audit_id=audit.id, **data_dict)
                bd_inspector = models.BuildingDetailsInspector(audit_id=audit.id, **data_dict)
                bd_intern = models.BuildingDetailsIntern(audit_id=audit.id, **data_dict)
                bd_backoffice = models.BuildingDetailsBackoffice(audit_id=audit.id, **data_dict)
                db.add_all([bd_owner, bd_master, bd_inspector, bd_intern, bd_backoffice])

                # Initialize installations
                verwarming = models.Verwarming(audit_id=audit.id)
                ventilatie = models.Ventilatie(audit_id=audit.id)
                tapwater = models.Tapwater(audit_id=audit.id)
                koeling = models.Koeling(audit_id=audit.id)
                zonnepanelen = models.Zonnepanelen(audit_id=audit.id)
                db.add_all([verwarming, ventilatie, tapwater, koeling, zonnepanelen])

            else:
                print(f"  -> Updating existing Audit dossier (ID: {audit.id})")
                # Update building details if exist
                for detail_model in [
                    models.BuildingDetails,
                    models.BuildingDetailsOwner,
                    models.BuildingDetailsMaster,
                    models.BuildingDetailsInspector,
                    models.BuildingDetailsIntern,
                    models.BuildingDetailsBackoffice
                ]:
                    rec = db.query(detail_model).filter(detail_model.audit_id == audit.id).first()
                    if rec:
                        for k, v in data_dict.items():
                            setattr(rec, k, v)
                    else:
                        db.add(detail_model(audit_id=audit.id, **data_dict))

        db.commit()
        print("\n=== Database Commit Successful ===")

        # 3. Synchronize CSV to public/data directory and dist/data
        public_data_dir = r"M:\mEPA\massEPA_live\public\data"
        dist_data_dir = r"M:\mEPA\massEPA_live\dist\data"
        os.makedirs(public_data_dir, exist_ok=True)
        os.makedirs(dist_data_dir, exist_ok=True)

        filename = os.path.basename(file_path)
        dest_public = os.path.join(public_data_dir, filename)
        if os.path.abspath(file_path) != os.path.abspath(dest_public):
            shutil.copy2(file_path, dest_public)
            print(f"Copied to public asset storage: {dest_public}")

        dest_dist = os.path.join(dist_data_dir, filename)
        if os.path.abspath(file_path) != os.path.abspath(dest_dist):
            shutil.copy2(file_path, dest_dist)
            print(f"Copied to dist asset storage: {dest_dist}")

        # Also copy sampledata-adresses.csv and sampledata-bewoner-adresses.csv to public/data if not there
        for sample_file in ["sampledata-adresses.csv", "sampledata-bewoner-adresses.csv"]:
            dist_sample = os.path.join(dist_data_dir, sample_file)
            public_sample = os.path.join(public_data_dir, sample_file)
            if os.path.exists(dist_sample) and not os.path.exists(public_sample):
                shutil.copy2(dist_sample, public_sample)
                print(f"Preserved {sample_file} in {public_data_dir}")

        return True

    except Exception as e:
        print(f"Error during import: {e}")
        db.rollback()
        import traceback
        traceback.print_exc()
        return False
    finally:
        db.close()

if __name__ == "__main__":
    target_csv = sys.argv[1] if len(sys.argv) > 1 else r"M:\mEPA\massEPA_live\dist\data\Bolacaciahof_1.csv"
    import_csv(target_csv)
