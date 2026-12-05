from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app import models, schemas, auth

router = APIRouter(prefix="/api/clients", tags=["Clients Directory"])

allowed_roles = ["BID_INTERN", "BACK_OFFICE", "INSPECTOR", "ADMIN"]
check_authorized = auth.RoleChecker(allowed_roles)

@router.get("", response_model=List[schemas.ClientResponse])
def get_clients(
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_authorized)
):
    query = db.query(models.Client)
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            models.Client.full_name.ilike(search_filter) |
            models.Client.email.ilike(search_filter) |
            models.Client.address.ilike(search_filter)
        )
    return query.all()

def format_address_string(straatnaam, house_number, toev, postcode, woonplaats):
    street = " ".join(filter(None, [straatnaam, house_number, toev])).strip()
    pc = (postcode or "").strip()
    city = (woonplaats or "").strip()
    if pc and city:
        return f"{street} {pc} {city}".strip()
    if pc:
        return f"{street} {pc}".strip()
    return street

def sync_client_address_to_audits(db: Session, client: models.Client):
    for audit in client.audits:
        # Update building_details
        if audit.building_details:
            if not audit.building_details.adres or audit.building_details.adres in ["", "Onbekend"]:
                if client.address:
                    audit.building_details.adres = client.address
            if not audit.building_details.postcode or audit.building_details.postcode in ["", "0000 AA"]:
                if client.postcode:
                    audit.building_details.postcode = client.postcode
            if not audit.building_details.plaats or audit.building_details.plaats in ["", "Onbekend"]:
                if client.woonplaats:
                    audit.building_details.plaats = client.woonplaats
        else:
            audit.building_details = models.BuildingDetails(
                audit_id=audit.id,
                adres=client.address or "Onbekend",
                postcode=client.postcode or "0000 AA",
                plaats=client.woonplaats or "Onbekend"
            )
            db.add(audit.building_details)

        # Update building_details_owner
        if audit.building_details_owner:
            if not audit.building_details_owner.adres or audit.building_details_owner.adres in ["", "Onbekend"]:
                if client.address:
                    audit.building_details_owner.adres = client.address
            if not audit.building_details_owner.postcode or audit.building_details_owner.postcode in ["", "0000 AA"]:
                if client.postcode:
                    audit.building_details_owner.postcode = client.postcode
            if not audit.building_details_owner.plaats or audit.building_details_owner.plaats in ["", "Onbekend"]:
                if client.woonplaats:
                    audit.building_details_owner.plaats = client.woonplaats
        else:
            audit.building_details_owner = models.BuildingDetailsOwner(
                audit_id=audit.id,
                adres=client.address or "Onbekend",
                postcode=client.postcode or "0000 AA",
                plaats=client.woonplaats or "Onbekend"
            )
            db.add(audit.building_details_owner)
            
        # Update building_details_master
        if audit.building_details_master:
            audit.building_details_master.adres = client.address
            audit.building_details_master.postcode = client.postcode
            audit.building_details_master.plaats = client.woonplaats
        else:
            audit.building_details_master = models.BuildingDetailsMaster(
                audit_id=audit.id,
                adres=client.address,
                postcode=client.postcode or "0000 AA",
                plaats=client.woonplaats or "Onbekend"
            )
            db.add(audit.building_details_master)

        # Update building_details_backoffice
        if audit.building_details_backoffice:
            audit.building_details_backoffice.adres = client.address
            audit.building_details_backoffice.postcode = client.postcode
            audit.building_details_backoffice.plaats = client.woonplaats
        else:
            audit.building_details_backoffice = models.BuildingDetailsBackoffice(
                audit_id=audit.id,
                adres=client.address,
                postcode=client.postcode or "0000 AA",
                plaats=client.woonplaats or "Onbekend"
            )
            db.add(audit.building_details_backoffice)

        # Update building_details_inspector
        if audit.building_details_inspector:
            audit.building_details_inspector.adres = client.address
            audit.building_details_inspector.postcode = client.postcode
            audit.building_details_inspector.plaats = client.woonplaats
        else:
            audit.building_details_inspector = models.BuildingDetailsInspector(
                audit_id=audit.id,
                adres=client.address,
                postcode=client.postcode or "0000 AA",
                plaats=client.woonplaats or "Onbekend"
            )
            db.add(audit.building_details_inspector)

        # Update building_details_intern
        if audit.building_details_intern:
            audit.building_details_intern.adres = client.address
            audit.building_details_intern.postcode = client.postcode
            audit.building_details_intern.plaats = client.woonplaats
        else:
            audit.building_details_intern = models.BuildingDetailsIntern(
                audit_id=audit.id,
                adres=client.address,
                postcode=client.postcode or "0000 AA",
                plaats=client.woonplaats or "Onbekend"
            )
            db.add(audit.building_details_intern)

@router.post("", response_model=schemas.ClientResponse, status_code=status.HTTP_201_CREATED)
def create_client(
    client_data: schemas.ClientCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_authorized)
):
    if client_data.user_id:
        user_exists = db.query(models.User).filter(models.User.id == client_data.user_id).first()
        if not user_exists:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="User profile mapping failed (invalid user_id)"
            )
            
    client = models.Client(**client_data.model_dump())
    if client.straatnaam or client.house_number or client.postcode or client.woonplaats:
        client.address = format_address_string(
            client.straatnaam, client.house_number, client.toev, client.postcode, client.woonplaats
        )
    db.add(client)
    db.commit()
    db.refresh(client)
    
    # We don't auto-create audit here, but we sync address if an audit gets created elsewhere
    sync_client_address_to_audits(db, client)
    db.commit()
    return client

@router.put("/{client_id}", response_model=schemas.ClientResponse)
def update_client(
    client_id: str,
    client_data: schemas.ClientUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_authorized)
):
    client = db.query(models.Client).filter(models.Client.id == client_id).first()
    if not client:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resident profile not found"
        )
        
    if client_data.user_id:
        user_exists = db.query(models.User).filter(models.User.id == client_data.user_id).first()
        if not user_exists:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="User profile mapping failed (invalid user_id)"
            )

    update_dict = client_data.model_dump(exclude_unset=True)
    for key, value in update_dict.items():
        setattr(client, key, value)
        
    if client.straatnaam or client.house_number or client.postcode or client.woonplaats:
        client.address = format_address_string(
            client.straatnaam, client.house_number, client.toev, client.postcode, client.woonplaats
        )
        
    sync_client_address_to_audits(db, client)
    db.commit()
    db.refresh(client)
    return client

@router.delete("/{client_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_client(
    client_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_authorized)
):
    client = db.query(models.Client).filter(models.Client.id == client_id).first()
    if not client:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resident profile not found"
        )
    db.delete(client)
    db.commit()
    return None
