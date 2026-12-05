import os
import sys
import time
import json
import urllib.request
import urllib.parse

# Ensure the backend directory is in the python path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import engine, SessionLocal
from app.models import MoederlistAdresses, BuildingDetails

def geocode_address(address: str, postcode: str, city: str):
    """Fetch lat/long using free OpenStreetMap Nominatim API"""
    # Build query string
    query_parts = []
    if address:
        query_parts.append(address)
    if postcode:
        query_parts.append(postcode)
    if city:
        query_parts.append(city)
        
    query = ", ".join(query_parts)
    if not query:
        return None, None
        
    url = f"https://nominatim.openstreetmap.org/search?format=json&q={urllib.parse.quote(query)}"
    
    try:
        req = urllib.request.Request(
            url, 
            data=None, 
            headers={
                'User-Agent': 'mEPA-Admin-Backend/1.0'
            }
        )
        
        with urllib.request.urlopen(req) as response:
            if response.status == 200:
                data = json.loads(response.read().decode('utf-8'))
                if data and len(data) > 0:
                    return data[0]['lat'], data[0]['lon']
    except Exception as e:
        print(f"Error geocoding {query}: {e}")
        
    return None, None

def main():
    print("=== Populating Latitude and Longitude (Free OpenStreetMap API) ===")
    
    db = SessionLocal()
    try:
        # First let's do MoederlistAdresses
        moeder_records = db.query(MoederlistAdresses).filter(
            (MoederlistAdresses.latitude == None) | (MoederlistAdresses.latitude == "")
        ).all()
        
        print(f"Found {len(moeder_records)} records in MoederlistAdresses missing coordinates.")
        
        updated_count = 0
        for record in moeder_records:
            print(f"Geocoding: {record.adres}, {record.postcode}...")
            lat, lon = geocode_address(record.adres, record.postcode, record.plaats)
            
            if lat and lon:
                record.latitude = str(lat)
                record.longitude = str(lon)
                updated_count += 1
                print(f"  -> Found: {lat}, {lon}")
            else:
                print("  -> Not found")
                
            # Nominatim asks to respect 1 request per second
            time.sleep(1)
            
        db.commit()
        print(f"Successfully updated {updated_count} records in MoederlistAdresses.\n")
        
        # Now do main BuildingDetails
        building_records = db.query(BuildingDetails).filter(
            (BuildingDetails.latitude == None) | (BuildingDetails.latitude == "")
        ).all()
        
        print(f"Found {len(building_records)} records in BuildingDetails missing coordinates.")
        
        updated_b_count = 0
        for record in building_records:
            print(f"Geocoding: {record.adres}, {record.postcode}...")
            lat, lon = geocode_address(record.adres, record.postcode, record.plaats)
            
            if lat and lon:
                record.latitude = str(lat)
                record.longitude = str(lon)
                updated_b_count += 1
                print(f"  -> Found: {lat}, {lon}")
            else:
                print("  -> Not found")
                
            time.sleep(1)
            
        db.commit()
        print(f"Successfully updated {updated_b_count} records in BuildingDetails.")

    except Exception as e:
        print(f"An error occurred: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    main()
