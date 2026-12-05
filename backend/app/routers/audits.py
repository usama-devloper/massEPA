from fastapi import APIRouter, Depends, HTTPException, status, File, UploadFile, Form
from fastapi.responses import FileResponse, Response
from sqlalchemy.orm import Session
from typing import List, Optional, Any, Dict
from pydantic import BaseModel
import uuid
import os
import glob
import re
import random
import shutil
from datetime import datetime

from app.database import get_db
from app import models, schemas, auth
import logging
logger = logging.getLogger(__name__)
router = APIRouter(tags=["Audits Lifecycle"])

allowed_admin_roles = ["BACK_OFFICE", "BID_INTERN", "ADMIN"]
allowed_all_roles = ["BACK_OFFICE", "BID_INTERN", "INSPECTOR", "CLIENT", "ADMIN"]
allowed_assign_roles = ["BACK_OFFICE", "ADMIN"]

check_admin = auth.RoleChecker(allowed_admin_roles)
check_all = auth.RoleChecker(allowed_all_roles)
check_assign = auth.RoleChecker(allowed_assign_roles)

# Helper to generate UUID
def generate_uuid():
    return str(uuid.uuid4())

def clean_str_id(val: Any) -> Optional[str]:
    if val is not None and isinstance(val, str) and val.strip():
        return val.strip()
    return None

def normalize_log_val(val):
    if val is None:
        return ""
    s = str(val).strip()
    if s in ("None", "null", "{}", "[]", ""):
        return ""
    return s

backend_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
UPLOAD_DIR = os.path.join(backend_dir, "uploads")
PHOTOS_DIR = os.path.join(UPLOAD_DIR, "photos")
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(PHOTOS_DIR, exist_ok=True)

def get_floorplan_file_details(audit_id: str, level: str):
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    pattern = os.path.join(UPLOAD_DIR, f"floorplan_{audit_id}_{level}_*")
    matching_files = glob.glob(pattern)
    if not matching_files:
        return None, None
    filepath = matching_files[0]
    filename = os.path.basename(filepath).replace(f"floorplan_{audit_id}_{level}_", "", 1)
    try:
        size_bytes = os.path.getsize(filepath)
        size_mb = f"{size_bytes / (1024 * 1024):.2f} MB"
    except Exception:
        size_mb = "0.00 MB"
    return filename, size_mb

def serialize_and_enrich_details(record: Optional[models.BuildingDetailsBaseMixin], audit_id: str, level: str):
    if not record:
        return None
    
    # Convert SQLAlchemy model to dict
    data = {}
    for col in record.__table__.columns.keys():
        data[col] = getattr(record, col)
        
    if hasattr(record, "updated_at"):
        data["updated_at"] = record.updated_at
        
    # Dynamic scan for floorplan file details
    filename, size_mb = get_floorplan_file_details(audit_id, level)
    if filename:
        data["has_floor_plans"] = "Ja"
        data["floor_plan_filename"] = filename
        data["floor_plan_size"] = size_mb
    else:
        # Keep database value
        pass
        
    return data

# --- Lists & General Queries ---

@router.get("/api/admin/audits", response_model=List[schemas.AuditResponse])
def get_admin_audits(
    status_filter: Optional[str] = None,
    inspector_id: Optional[str] = None,
    city: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    query = db.query(models.Audit)
    if status_filter:
        query = query.filter(models.Audit.status == status_filter)
    if inspector_id:
        query = query.filter(models.Audit.inspector_id == inspector_id)
    if city:
        query = query.join(models.BuildingDetails).filter(models.BuildingDetails.plaats.ilike(f"%{city}%"))
    return query.all()

@router.get("/api/audits", response_model=List[schemas.AuditResponse])
def get_audits(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_all)
):
    query = db.query(models.Audit)
    active_role = getattr(current_user, "active_role", current_user.role)
    if active_role == "CLIENT":
        client = db.query(models.Client).filter(models.Client.user_id == current_user.id).first()
        if not client:
            client = db.query(models.Client).filter(models.Client.email == current_user.email).first()
            if client:
                client.user_id = current_user.id
                db.commit()
                db.refresh(client)
            else:
                client = models.Client(
                    id=generate_uuid(),
                    user_id=current_user.id,
                    full_name=current_user.full_name or "Bewoner",
                    email=current_user.email,
                    address=""
                )
                db.add(client)
                db.commit()
                db.refresh(client)

        audits = db.query(models.Audit).filter(models.Audit.client_id == client.id).all()
        if not audits:
            new_audit = create_default_audit(db, client)
            new_audit.status = "IN_PROGRESS"
            db.commit()
            db.refresh(new_audit)
            audits = [new_audit]
        return audits
    elif active_role == "INSPECTOR":
        query = query.filter(models.Audit.inspector_id == current_user.id)
    elif active_role == "BID_INTERN":
        query = query.filter(models.Audit.bid_intern_id == current_user.id)
    # BACK_OFFICE sees all audits
    return query.all()

def generate_unique_short_id(db: Session) -> str:
    while True:
        short_id = f"{random.randint(100000, 999999)}"
        exists = db.query(models.Audit).filter(models.Audit.short_id == short_id).first()
        if not exists:
            return short_id

def create_default_audit(db: Session, client: models.Client) -> models.Audit:
    short_code = generate_unique_short_id(db)
    audit = models.Audit(
        id=generate_uuid(),
        client_id=client.id,
        inspector_id=None,
        bid_intern_id=None,
        status="DRAFT",
        inspection_date=datetime.utcnow(),
        short_id=short_code
    )
    db.add(audit)
    
    # Check if client address matches any entry in moederlist_adresses
    moederlist_match = None
    if client.postcode and client.house_number:
        moederlist_match = db.query(models.MoederlistAdresses).filter(
            models.MoederlistAdresses.postcode.ilike(client.postcode),
            models.MoederlistAdresses.adres.ilike(f"%{client.house_number}%")
        ).first()

    def get_val(field_name, default=""):
        return getattr(moederlist_match, field_name) if moederlist_match and getattr(moederlist_match, field_name) else default

    building_details = models.BuildingDetails(
        audit_id=audit.id,
        adres=client.address or get_val('adres'),
        postcode=client.postcode or get_val('postcode'),
        plaats=client.woonplaats or get_val('plaats'),
        bouwfase=get_val('bouwfase'),
        opname=get_val('opname'),
        bron=get_val('bron'),
        gebouwtype=get_val('gebouwtype'),
        subtype=get_val('subtype'),
        daktype=get_val('daktype'),
        wijk=get_val('wijk'),
        neighborhood=get_val('neighborhood'),
        gemeent=get_val('gemeent'),
        technisch_complex=get_val('technisch_complex'),
        financieel_complex=get_val('financieel_complex'),
        svb_status=get_val('svb_status'),
        ligging=get_val('ligging'),
        gebouwhoogte=get_val('gebouwhoogte'),
        gbo_ts=get_val('gbo_ts'),
        leitungdoorvoeren=get_val('leitungdoorvoeren'),
        aantal=get_val('aantal', None),
        aantal_avr=get_val('aantal_avr', None),
        renovation_status=get_val('renovation_status'),
        renovation_year=get_val('renovation_year'),
        bouwjaar=get_val('bouwjaar'),
        pand_id=get_val('pand_id'),
        vbo_id=get_val('vbo_id'),
        start_floor=get_val('start_floor', None),
        number_of_floors=get_val('number_of_floors', None),
        basement=get_val('basement', "Nee"),
        crawling_space=get_val('crawling_space', "Nee"),
        has_floor_plans=get_val('has_floor_plans', "Nee"),
        floorplan_questions=get_val('floorplan_questions'),
        vloeren_type=get_val('vloeren_type'),
        wanden_type=get_val('wanden_type'),
        field_flags=get_val('field_flags'),
        streetview_url=get_val('streetview_url')
    )
    db.add(building_details)
    
    # Initialize empty installations rows
    verwarming = models.Verwarming(audit_id=audit.id)
    ventilatie = models.Ventilatie(audit_id=audit.id)
    tapwater = models.Tapwater(audit_id=audit.id)
    db.add_all([verwarming, ventilatie, tapwater])
    
    # Initialize all building details tables
    def create_detail_table(ModelClass):
        return ModelClass(
            audit_id=audit.id,
            adres=client.address or get_val('adres'),
            postcode=client.postcode or get_val('postcode'),
            plaats=client.woonplaats or get_val('plaats'),
            bouwfase=get_val('bouwfase'),
            opname=get_val('opname'),
            bron=get_val('bron'),
            gebouwtype=get_val('gebouwtype'),
            subtype=get_val('subtype'),
            daktype=get_val('daktype'),
            wijk=get_val('wijk'),
            neighborhood=get_val('neighborhood'),
            gemeent=get_val('gemeent'),
            technisch_complex=get_val('technisch_complex'),
            financieel_complex=get_val('financieel_complex'),
            svb_status=get_val('svb_status'),
            ligging=get_val('ligging'),
            gebouwhoogte=get_val('gebouwhoogte'),
            gbo_ts=get_val('gbo_ts'),
            leitungdoorvoeren=get_val('leitungdoorvoeren'),
            aantal=get_val('aantal', None),
            aantal_avr=get_val('aantal_avr', None),
            renovation_status=get_val('renovation_status'),
            renovation_year=get_val('renovation_year'),
            bouwjaar=get_val('bouwjaar'),
            pand_id=get_val('pand_id'),
            vbo_id=get_val('vbo_id'),
            start_floor=get_val('start_floor', None),
            number_of_floors=get_val('number_of_floors', None),
            basement=get_val('basement'),
            crawling_space=get_val('crawling_space'),
            has_floor_plans=get_val('has_floor_plans'),
            floorplan_questions=get_val('floorplan_questions'),
            vloeren_type=get_val('vloeren_type'),
            wanden_type=get_val('wanden_type'),
            field_flags=get_val('field_flags'),
            streetview_url=get_val('streetview_url')
        )

    bd_owner = create_detail_table(models.BuildingDetailsOwner)
    bd_master = create_detail_table(models.BuildingDetailsMaster)
    bd_backoffice = create_detail_table(models.BuildingDetailsBackoffice)
    bd_inspector = create_detail_table(models.BuildingDetailsInspector)
    bd_intern = create_detail_table(models.BuildingDetailsIntern)

    db.add_all([bd_owner, bd_master, bd_backoffice, bd_inspector, bd_intern])
    
    db.commit()
    db.refresh(audit)
    return audit

@router.post("/api/admin/audits", response_model=schemas.AuditResponse, status_code=status.HTTP_201_CREATED)
def create_audit(
    audit_data: schemas.AuditCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    # Verify client exists
    client = db.query(models.Client).filter(models.Client.id == audit_data.client_id).first()
    if not client:
        raise HTTPException(status_code=400, detail="Client not found")

    short_code = generate_unique_short_id(db)

    audit = models.Audit(
        id=generate_uuid(),
        client_id=audit_data.client_id,
        inspector_id=audit_data.inspector_id,
        bid_intern_id=audit_data.bid_intern_id,
        status=audit_data.status or "DRAFT",
        inspection_date=audit_data.inspection_date or datetime.utcnow(),
        short_id=short_code
    )
    db.add(audit)
    
    # Initialize blank building details
    building_details = models.BuildingDetails(
        audit_id=audit.id,
        adres=client.address or "Onbekend",
        postcode=client.postcode or "0000 AA",
        plaats=client.woonplaats or "Onbekend",
        bouwfase="Bestaande bouw",
        opname="Basisopname",
        bron="BAG",
        gebouwtype="Woonhuis",
        subtype="Eengezinswoning",
        daktype="Zadeldak"
    )
    db.add(building_details)
    
    # Initialize empty installations rows
    verwarming = models.Verwarming(audit_id=audit.id)
    ventilatie = models.Ventilatie(audit_id=audit.id)
    tapwater = models.Tapwater(audit_id=audit.id)
    db.add_all([verwarming, ventilatie, tapwater])
    
    # Initialize owner and master building details
    bd_owner = models.BuildingDetailsOwner(
        audit_id=audit.id,
        adres=client.address or "Onbekend",
        postcode=client.postcode or "0000 AA",
        plaats=client.woonplaats or "Onbekend"
    )
    bd_master = models.BuildingDetailsMaster(
        audit_id=audit.id,
        adres=client.address or "Onbekend",
        postcode=client.postcode or "0000 AA",
        plaats=client.woonplaats or "Onbekend"
    )
    db.add_all([bd_owner, bd_master])
    
    db.commit()
    db.refresh(audit)
    return audit

class CreateNewAddressAuditRequest(BaseModel):
    client_id: Optional[str] = None
    adres: str
    postcode: Optional[str] = "0000 AA"
    plaats: Optional[str] = "Onbekend"
    full_name: Optional[str] = "Naamloos"

@router.post("/api/audits/new-address-entry")
def create_new_address_audit(
    req: CreateNewAddressAuditRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_all)
):
    client_id = req.client_id
    if not client_id:
        client = models.Client(
            id=generate_uuid(),
            full_name=req.full_name or "Naamloos",
            address=req.adres,
            postcode=req.postcode,
            woonplaats=req.plaats
        )
        db.add(client)
        db.flush()
        client_id = client.id

    short_code = generate_unique_short_id(db)

    audit = models.Audit(
        id=generate_uuid(),
        client_id=client_id,
        status="DRAFT",
        inspection_date=datetime.utcnow(),
        short_id=short_code
    )
    db.add(audit)

    building_details = models.BuildingDetails(
        audit_id=audit.id,
        adres=req.adres,
        postcode=req.postcode or "0000 AA",
        plaats=req.plaats or "Onbekend",
        bouwfase="Bestaande bouw",
        opname="Basisopname",
        bron="BAG",
        gebouwtype="Woonhuis",
        subtype="Eengezinswoning",
        daktype="Zadeldak"
    )
    db.add(building_details)

    verwarming = models.Verwarming(audit_id=audit.id)
    ventilatie = models.Ventilatie(audit_id=audit.id)
    tapwater = models.Tapwater(audit_id=audit.id)
    db.add_all([verwarming, ventilatie, tapwater])

    bd_owner = models.BuildingDetailsOwner(audit_id=audit.id, adres=req.adres, postcode=req.postcode, plaats=req.plaats)
    bd_master = models.BuildingDetailsMaster(audit_id=audit.id, adres=req.adres, postcode=req.postcode, plaats=req.plaats)
    db.add_all([bd_owner, bd_master])

    db.commit()
    db.refresh(audit)
    return {"id": audit.id, "short_id": short_code, "adres": req.adres}

@router.get("/api/audits/{audit_id}", response_model=schemas.FullAuditResponse)
def get_audit_details(
    audit_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_all)
):
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit dossier not found")
        
    # Ensure client user is authorized
    active_role = getattr(current_user, "active_role", current_user.role)
    if active_role == "CLIENT":
        client = db.query(models.Client).filter(models.Client.user_id == current_user.id).first()
        if not client or audit.client_id != client.id:
            raise HTTPException(status_code=403, detail="Not authorized to access this audit")
            
    # Guarantee building_details exists
    if not audit.building_details:
        bd = models.BuildingDetails(audit_id=audit.id, adres="Hoofdstraat 123", postcode="1011 AB", plaats="Amsterdam")
        db.add(bd)
        db.commit()
        db.refresh(audit)

    return audit

@router.put("/api/audits/{audit_id}", response_model=schemas.FullAuditResponse)
def save_audit_details(
    audit_id: str,
    payload: schemas.FullAuditSaveRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_all)
):
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit dossier not found")
        
    active_role = getattr(current_user, "active_role", current_user.role)
    # Simplified permission: allow all roles (including INSPECTOR) to edit audits regardless of status.
    def is_editable_by_role(status: str, role: str) -> bool:
        return True

    if not is_editable_by_role(audit.status, active_role):
        raise HTTPException(
            status_code=400,
            detail=f"Dossier cannot be edited in its current '{audit.status}' status by role '{active_role}'"
        )

    try:
        active_role = getattr(current_user, "active_role", current_user.role)
        is_client_role = str(active_role).strip().upper() in ["CLIENT", "BEWONER"]
        role_to_level = {
            'CLIENT': 'owner',
            'BEWONER': 'owner',
            'INSPECTOR': 'inspector',
            'BID_INTERN': 'intern',
            'BACK_OFFICE': 'backoffice',
            'ADMIN': 'backoffice'
        }
        level = role_to_level.get(str(active_role).strip().upper(), 'backoffice')

        # 1. Update general info / building details
        if payload.building_details:
            if not audit.building_details:
                audit.building_details = models.BuildingDetails(audit_id=audit.id)
                
            update_dict = payload.building_details.model_dump(exclude_unset=True)
            
            # Get level record
            model_mapping = {
                "master": (models.BuildingDetailsMaster, "building_details_master"),
                "owner": (models.BuildingDetailsOwner, "building_details_owner"),
                "inspector": (models.BuildingDetailsInspector, "building_details_inspector"),
                "intern": (models.BuildingDetailsIntern, "building_details_intern"),
                "backoffice": (models.BuildingDetailsBackoffice, "building_details_backoffice"),
            }
            model_cls, rel_name = model_mapping[level]
            level_record = getattr(audit, rel_name)
            if not level_record:
                level_record = model_cls(audit_id=audit.id)
                setattr(audit, rel_name, level_record)
                db.add(level_record)
                db.flush()

            for key, val in update_dict.items():
                if hasattr(models.BuildingDetails, key):
                    # Check for changes for logging in this specific level record
                    old_val = getattr(level_record, key) if hasattr(level_record, key) else None
                    old_str = normalize_log_val(old_val)
                    new_str = normalize_log_val(val)
                    
                    if old_str != new_str:
                        log_entry = models.BuildingDetailsChangeLog(
                            id=str(uuid.uuid4()),
                            audit_id=audit.id,
                            level=level,
                            field_name=key,
                            old_value=old_str,
                            new_value=new_str,
                            changed_by_user_id=current_user.id,
                            changed_by_role=active_role,
                            timestamp=datetime.utcnow()
                        )
                        db.add(log_entry)
                    
                    if hasattr(level_record, key):
                        setattr(level_record, key, val)
                        
            level_record.updated_at = datetime.utcnow()
            db.flush()
            # Recalculate consolidated building details based on priority
            rebuild_consolidated_building_details(db, audit.id, commit=False)
            if "field_flags" in update_dict and audit.building_details:
                audit.building_details.field_flags = update_dict["field_flags"]
                if level in ["backoffice", "inspector"]:
                    try:
                        import json
                        active_f = json.loads(update_dict["field_flags"]) if update_dict["field_flags"] else {}
                        for lower_rec in [audit.building_details_owner, audit.building_details_intern, audit.building_details_master]:
                            if lower_rec and hasattr(lower_rec, "field_flags") and lower_rec.field_flags:
                                lower_f = json.loads(lower_rec.field_flags)
                                if isinstance(lower_f, dict):
                                    keys_to_remove = [k for k in lower_f.keys() if k not in active_f]
                                    if keys_to_remove:
                                        for k in keys_to_remove:
                                            del lower_f[k]
                                        lower_rec.field_flags = json.dumps(lower_f)
                    except Exception as e:
                        logger.warning("Warning syncing field_flags to lower levels: %s", e)
            if "floorplan_questions" in update_dict and audit.building_details:
                audit.building_details.floorplan_questions = update_dict["floorplan_questions"]
            db.flush()

    except Exception as e:
        logger.exception("Error updating audit %s", audit_id)
        raise HTTPException(status_code=500, detail=str(e))
    # 1.b. Update client details (bewoner)
    if payload.client and audit.client:
        update_dict = payload.client.model_dump(exclude_unset=True)
        for key, val in update_dict.items():
            setattr(audit.client, key, val)
        from app.routers.clients import format_address_string, sync_client_address_to_audits
        if audit.client.straatnaam and any(k in update_dict for k in ['straatnaam', 'house_number', 'toev', 'postcode', 'woonplaats']):
            audit.client.address = format_address_string(
                audit.client.straatnaam, audit.client.house_number, audit.client.toev, audit.client.postcode, audit.client.woonplaats
            )
        sync_client_address_to_audits(db, audit.client)

        if audit.client.user:
            # SAFEGUARD: Never overwrite client user login credentials with inspector details
            inspector_email = (payload.inspector.email or "").strip().lower() if payload.inspector else None
            inspector_name = (payload.inspector.full_name or "").strip().lower() if payload.inspector else None

            if "full_name" in update_dict:
                val = (update_dict["full_name"] or "").strip()
                val_lower = val.lower()
                if (inspector_name and val_lower == inspector_name) or ("inspector" in val_lower):
                    logger.warning("Safeguard: Blocked overwriting client user full_name with inspector name '%s'", val)
                else:
                    audit.client.user.full_name = update_dict["full_name"]

            if "phone" in update_dict:
                audit.client.user.phone_number = update_dict["phone"]

            if "email" in update_dict:
                val = (update_dict["email"] or "").strip()
                val_lower = val.lower()
                if (inspector_email and val_lower == inspector_email) or ("inspector" in val_lower):
                    logger.warning("Safeguard: Blocked overwriting client user email with inspector email '%s'", val)
                else:
                    existing_user = db.query(models.User).filter(models.User.email == val).first() if val else None
                    if existing_user and existing_user.id != audit.client.user.id:
                        if existing_user.role == "CLIENT":
                            audit.client.user_id = existing_user.id
                            audit.client.user = existing_user
                        else:
                            logger.warning("Safeguard: Blocked overwriting client user email with existing non-client user email '%s'", val)
                    else:
                        audit.client.user.email = update_dict["email"]
            # Also keep address fields synced to user if applicable
            audit.client.user.address = audit.client.address
            audit.client.user.straatnaam = audit.client.straatnaam
            audit.client.user.house_number = audit.client.house_number
            audit.client.user.toev = audit.client.toev
            audit.client.user.postcode = audit.client.postcode
            audit.client.user.woonplaats = audit.client.woonplaats
            if "profile_change_request" in update_dict:
                audit.client.user.profile_change_request = update_dict["profile_change_request"]

    # 1.c. Update inspector user profile if provided
    if payload.inspector:
        email = payload.inspector.email
        if email:
            inspector_user = db.query(models.User).filter(models.User.email == email).first()
            if not inspector_user:
                inspector_user = models.User(
                    id=generate_uuid(),
                    email=email,
                    hashed_password="not_set_placeholder",  # DB field is NOT NULL
                    role="INSPECTOR"
                )
                db.add(inspector_user)
                db.flush()
            audit.inspector_id = inspector_user.id
            update_dict = payload.inspector.model_dump(exclude_unset=True)
            for key, val in update_dict.items():
                if hasattr(inspector_user, key):
                    setattr(inspector_user, key, val)

    # 1.d. Update bid_intern user profile if provided
    print("DEBUG: payload.bid_intern =", payload.bid_intern)
    if payload.bid_intern:
        email = payload.bid_intern.email
        print("DEBUG: bid_intern email =", email)
        if email:
            bid_intern_user = db.query(models.User).filter(models.User.email == email).first()
            print("DEBUG: existing user =", bid_intern_user)
            if not bid_intern_user:
                print("DEBUG: Creating new BID_INTERN user...")
                bid_intern_user = models.User(
                    id=generate_uuid(),
                    email=email,
                    hashed_password="not_set_placeholder",  # DB field is NOT NULL
                    role="BID_INTERN"
                )
                db.add(bid_intern_user)
                db.flush()
            audit.bid_intern_id = bid_intern_user.id
            update_dict = payload.bid_intern.model_dump(exclude_unset=True)
            print("DEBUG: update_dict =", update_dict)
            for key, val in update_dict.items():
                if hasattr(bid_intern_user, key):
                    print(f"DEBUG: Setting {key} = {val}")
                    setattr(bid_intern_user, key, val)

    # 1.e. Update audit inspection date if provided
    if payload.inspection_date is not None:
        audit.inspection_date = payload.inspection_date

    # 2. Synchronize constructies (Upsert to prevent ForeignKeyViolations with linked photos and kozijnen)
    if payload.constructies is not None:
        existing_constructies = db.query(models.Constructie).filter(models.Constructie.audit_id == audit_id).all()
        existing_map = {c.id: c for c in existing_constructies}
        payload_ids = set()
        
        for c in payload.constructies:
            c_id = clean_str_id(c.id) or generate_uuid()
            payload_ids.add(c_id)
            c_data = c.model_dump(exclude={"id"}, exclude_unset=True)
            
            if c_id in existing_map:
                existing_c = existing_map[c_id]
                for key, val in c_data.items():
                    old_val = getattr(existing_c, key) if hasattr(existing_c, key) else None
                    old_str = normalize_log_val(old_val)
                    new_str = normalize_log_val(val)
                    if old_str != new_str:
                        log_entry = models.BuildingDetailsChangeLog(
                            id=str(uuid.uuid4()),
                            audit_id=audit.id,
                            level=level,
                            field_name=f"Constructie [{existing_c.naam or existing_c.id}]: {key}",
                            old_value=old_str,
                            new_value=new_str,
                            changed_by_user_id=current_user.id,
                            changed_by_role=active_role,
                            timestamp=datetime.utcnow()
                        )
                        db.add(log_entry)
                    setattr(existing_c, key, val)
            else:
                new_c = models.Constructie(
                    id=c_id,
                    audit_id=audit.id,
                    **c_data
                )
                db.add(new_c)
                
        for ec_id, ec in existing_map.items():
            if ec_id not in payload_ids:
                # Nullify photo links AND kozijn links before deleting the constructie
                db.query(models.AuditPhoto).filter(models.AuditPhoto.constructie_id == ec_id).update({models.AuditPhoto.constructie_id: None})
                db.query(models.Kozijn).filter(models.Kozijn.constructie_id == ec_id).update({models.Kozijn.constructie_id: None})
                db.delete(ec)
        db.flush()

    # 3. Synchronize kozijnen (Upsert to maintain integrity)
    if payload.kozijnen is not None:
        existing_kozijnen = db.query(models.Kozijn).filter(models.Kozijn.audit_id == audit_id).all()
        existing_k_map = {k.id: k for k in existing_kozijnen}
        payload_k_ids = set()
        
        # Valid constructie IDs for this audit currently in the database
        valid_constructie_ids = {c[0] for c in db.query(models.Constructie.id).filter(models.Constructie.audit_id == audit.id).all()}

        for k in payload.kozijnen:
            k_id = clean_str_id(k.id) or generate_uuid()
            payload_k_ids.add(k_id)
            k_data = k.model_dump(exclude={"id"}, exclude_unset=True)

            # Sanitize constructie_id to avoid ForeignKeyViolation in PostgreSQL
            raw_cid = clean_str_id(k_data.get("constructie_id"))
            if raw_cid and raw_cid in valid_constructie_ids:
                k_data["constructie_id"] = raw_cid
            else:
                k_data["constructie_id"] = None
            
            if k_id in existing_k_map:
                existing_k = existing_k_map[k_id]
                for key, val in k_data.items():
                    old_val = getattr(existing_k, key) if hasattr(existing_k, key) else None
                    old_str = normalize_log_val(old_val)
                    new_str = normalize_log_val(val)
                    if old_str != new_str:
                        log_entry = models.BuildingDetailsChangeLog(
                            id=str(uuid.uuid4()),
                            audit_id=audit.id,
                            level=level,
                            field_name=f"Kozijn [{existing_k.naam or existing_k.id}]: {key}",
                            old_value=old_str,
                            new_value=new_str,
                            changed_by_user_id=current_user.id,
                            changed_by_role=active_role,
                            timestamp=datetime.utcnow()
                        )
                        db.add(log_entry)
                    setattr(existing_k, key, val)
            else:
                new_k = models.Kozijn(
                    id=k_id,
                    audit_id=audit.id,
                    **k_data
                )
                db.add(new_k)
                
        for ek_id, ek in existing_k_map.items():
            if ek_id not in payload_k_ids:
                db.delete(ek)
        db.flush()

    # 4. Update installations (verwarming, ventilatie, tapwater, koeling, zonnepanelen)
    # Upsert installations based on installation_id to avoid overwriting
    def upsert_installations(model_cls, items, category_name=""):
        bewoner_fields = {
            "heating_system_type", "heating_location", "other_heating_location",
            "ventilation_type", "ventilation_co2", "ventilatie_sensor_locations", "other_ventilatie_text",
            "heating_same_as_water", "tap_water_generator", "tap_water_device", "tap_water_location", "tap_water_custom_location",
            "active_cooling", "cooling_locations", "other_cooling_room", "cooling_generator_type", "cooling_emission_system", "cooling_year_built",
            "solar_panels", "solar_panel_count", "solar_tilt_angle", "solar_integration", "merk_en_type", "merk_type"
        }

        payload_ids = []
        for item in items:
            raw_item_id = getattr(item, 'id', None)
            raw_inst_id = getattr(item, 'installation_id', None)
            item_id = clean_str_id(raw_item_id)
            item_inst_id = clean_str_id(raw_inst_id)
            
            existing = None
            # Check by primary key id first
            if item_id:
                existing = db.query(model_cls).filter(model_cls.id == item_id, model_cls.audit_id == audit.id).first()
            
            # Check by installation_id next
            if not existing and item_inst_id:
                existing = db.query(model_cls).filter(model_cls.installation_id == item_inst_id, model_cls.audit_id == audit.id).first()

            # If neither item_id nor installation_id is provided, match first existing record (client flow)
            if not existing and not item_id and not item_inst_id:
                existing = db.query(model_cls).filter(model_cls.audit_id == audit.id).first()
                
            if not existing:
                # Create a new installation record
                new_id = item_id or generate_uuid()
                new_inst_id = item_inst_id or generate_uuid()
                existing = model_cls(
                    id=new_id,
                    audit_id=audit.id,
                    installation_id=new_inst_id
                )
                db.add(existing)
            else:
                # If existing is found but installation_id is not set, set it
                if item_inst_id:
                    existing.installation_id = item_inst_id
            
            # Update fields from payload (exclude ids)
            update_data = item.model_dump(exclude={"id", "audit_id", "installation_id"}, exclude_unset=True)
            field_aliases = {
                "solar_panel_count": "aantal",
                "solar_tilt_angle": "hellingshook",
                "solar_integration": "bouwintegratie",
                "merk_en_type": "merk_type",
            }
            for field, value in update_data.items():
                old_val = getattr(existing, field) if hasattr(existing, field) else None
                # Protect resident fields from being wiped by backoffice saves
                if not is_client_role and field in bewoner_fields and (value is None or value == ""):
                    if old_val:
                        continue
                old_str = normalize_log_val(old_val)
                new_str = normalize_log_val(value)
                if old_str != new_str:
                    log_entry = models.BuildingDetailsChangeLog(
                        id=str(uuid.uuid4()),
                        audit_id=audit.id,
                        level=level,
                        field_name=f"Installation {category_name} [{existing.installation_id or existing.id}]: {field}",
                        old_value=old_str,
                        new_value=new_str,
                        changed_by_user_id=current_user.id,
                        changed_by_role=active_role,
                        timestamp=datetime.utcnow()
                    )
                    db.add(log_entry)
                if hasattr(existing, field):
                    setattr(existing, field, value)
                if field in field_aliases and hasattr(existing, field_aliases[field]) and value is not None:
                    setattr(existing, field_aliases[field], value)
            
            db.flush()
            payload_ids.append(existing.id)

        # Delete any records that are NOT in the payload IDs list
        if payload_ids:
            if not is_client_role:
                db.query(model_cls).filter(
                    model_cls.audit_id == audit.id,
                    ~model_cls.id.in_(payload_ids)
                ).delete(synchronize_session=False)
        elif not is_client_role:
            db.query(model_cls).filter(model_cls.audit_id == audit.id).delete(synchronize_session=False)

    if payload.verwarming is not None:
        upsert_installations(models.Verwarming, payload.verwarming, "Verwarming")

    if payload.ventilatie is not None:
        upsert_installations(models.Ventilatie, payload.ventilatie, "Ventilatie")

    if payload.tapwater is not None:
        upsert_installations(models.Tapwater, payload.tapwater, "Tapwater")

    if payload.koeling is not None:
        upsert_installations(models.Koeling, payload.koeling, "Koeling")

    if payload.zonnepanelen is not None:
        upsert_installations(models.Zonnepanelen, payload.zonnepanelen, "Zonnepanelen")

    if payload.bouwkundig_rows is not None:
        existing_brs = db.query(models.BouwkundigRow).filter(models.BouwkundigRow.audit_id == audit.id).all()
        existing_br_map = {br.id: br for br in existing_brs}
        payload_br_ids = set()
        for br in payload.bouwkundig_rows:
            br_id = clean_str_id(br.id) or generate_uuid()
            payload_br_ids.add(br_id)
            br_data = br.model_dump(exclude={"id", "audit_id"}, exclude_unset=True)
            if "constructie_id" in br_data:
                cid = br_data["constructie_id"]
                br_data["constructie_id"] = clean_str_id(cid)
            if br_id in existing_br_map:
                existing_br = existing_br_map[br_id]
                for key, val in br_data.items():
                    old_val = getattr(existing_br, key) if hasattr(existing_br, key) else None
                    old_str = normalize_log_val(old_val)
                    new_str = normalize_log_val(val)
                    if old_str != new_str:
                        log_entry = models.BuildingDetailsChangeLog(
                            id=str(uuid.uuid4()),
                            audit_id=audit.id,
                            level=level,
                            field_name=f"Bouwkundig [{existing_br.naam or existing_br.id}]: {key}",
                            old_value=old_str,
                            new_value=new_str,
                            changed_by_user_id=current_user.id,
                            changed_by_role=active_role,
                            timestamp=datetime.utcnow()
                        )
                        db.add(log_entry)
                    setattr(existing_br, key, val)
            else:
                new_br = models.BouwkundigRow(
                    id=br_id,
                    audit_id=audit.id,
                    **br_data
                )
                db.add(new_br)
        for ebr_id, ebr in existing_br_map.items():
            if ebr_id not in payload_br_ids:
                db.delete(ebr)
        db.flush()

    if payload.kozijnen_library is not None:
        existing_kls = db.query(models.KozijnenLibrary).filter(models.KozijnenLibrary.audit_id == audit.id).all()
        existing_kl_map = {kl.id: kl for kl in existing_kls}
        payload_kl_ids = set()
        for kl in payload.kozijnen_library:
            kl_id = clean_str_id(kl.id) or generate_uuid()
            payload_kl_ids.add(kl_id)
            kl_data = kl.model_dump(exclude={"id", "audit_id"}, exclude_unset=True)
            if kl_id in existing_kl_map:
                existing_kl = existing_kl_map[kl_id]
                for key, val in kl_data.items():
                    old_val = getattr(existing_kl, key) if hasattr(existing_kl, key) else None
                    old_str = normalize_log_val(old_val)
                    new_str = normalize_log_val(val)
                    if old_str != new_str:
                        log_entry = models.BuildingDetailsChangeLog(
                            id=str(uuid.uuid4()),
                            audit_id=audit.id,
                            level=level,
                            field_name=f"Kozijnen Library [{existing_kl.naam or existing_kl.id}]: {key}",
                            old_value=old_str,
                            new_value=new_str,
                            changed_by_user_id=current_user.id,
                            changed_by_role=active_role,
                            timestamp=datetime.utcnow()
                        )
                        db.add(log_entry)
                    setattr(existing_kl, key, val)
            else:
                new_kl = models.KozijnenLibrary(
                    id=kl_id,
                    audit_id=audit.id,
                    **kl_data
                )
                db.add(new_kl)
        for ekl_id, ekl in existing_kl_map.items():
            if ekl_id not in payload_kl_ids:
                db.delete(ekl)
        db.flush()

    if payload.overstek_rows is not None:
        existing_orows = db.query(models.OverstekRow).filter(models.OverstekRow.audit_id == audit.id).all()
        existing_orow_map = {orow.id: orow for orow in existing_orows}
        payload_orow_ids = set()
        for orow in payload.overstek_rows:
            orow_id = clean_str_id(orow.id) or generate_uuid()
            payload_orow_ids.add(orow_id)
            orow_data = orow.model_dump(exclude={"id", "audit_id"}, exclude_unset=True)
            if "kozijn_id" in orow_data:
                kid = orow_data["kozijn_id"]
                orow_data["kozijn_id"] = clean_str_id(kid)
            if "constructie_id" in orow_data:
                cid = orow_data["constructie_id"]
                orow_data["constructie_id"] = clean_str_id(cid)
            if orow_id in existing_orow_map:
                existing_orow = existing_orow_map[orow_id]
                for key, val in orow_data.items():
                    old_val = getattr(existing_orow, key) if hasattr(existing_orow, key) else None
                    old_str = normalize_log_val(old_val)
                    new_str = normalize_log_val(val)
                    if old_str != new_str:
                        log_entry = models.BuildingDetailsChangeLog(
                            id=str(uuid.uuid4()),
                            audit_id=audit.id,
                            level=level,
                            field_name=f"Overstek [{existing_orow.type or existing_orow.id}]: {key}",
                            old_value=old_str,
                            new_value=new_str,
                            changed_by_user_id=current_user.id,
                            changed_by_role=active_role,
                            timestamp=datetime.utcnow()
                        )
                        db.add(log_entry)
                    setattr(existing_orow, key, val)
            else:
                new_orow = models.OverstekRow(
                    id=orow_id,
                    audit_id=audit.id,
                    **orow_data
                )
                db.add(new_orow)
        for eorow_id, eorow in existing_orow_map.items():
            if eorow_id not in payload_orow_ids:
                db.delete(eorow)
        db.flush()

    # Handle direct owner_insulation & owner_installations (Protected: ONLY CLIENT role can update)
    if payload.owner_insulation is not None and is_client_role:
        if isinstance(payload.owner_insulation, (dict, list)):
            audit.owner_insulation = json.dumps(payload.owner_insulation)
        elif isinstance(payload.owner_insulation, str):
            audit.owner_insulation = payload.owner_insulation

    if payload.owner_installations is not None and is_client_role:
        if isinstance(payload.owner_installations, (dict, list)):
            audit.owner_installations = json.dumps(payload.owner_installations)
        elif isinstance(payload.owner_installations, str):
            audit.owner_installations = payload.owner_installations

    # Save bewoner app mapped inputs (Protected: ONLY CLIENT role)
    if payload.insulation and is_client_role:
        if not audit.owner_insulation:
            audit.owner_insulation = json.dumps(payload.insulation.model_dump())

        type_map = {
            'Gevel isolatie': 'Gevel',
            'Vloer isolatie': 'Vloer',
            'Dak isolatie': 'Dak',
            'Panelen isolatie': 'Paneel'
        }
        for cat, const_type in type_map.items():
            spec = payload.insulation.insulationSpecs.get(cat) if payload.insulation.insulationSpecs else None
            
            matching_constructies = db.query(models.Constructie).filter(
                models.Constructie.audit_id == audit.id,
                models.Constructie.type == const_type
            ).all()
            
            is_selected = cat in payload.insulation.selectedCategories if payload.insulation.selectedCategories else False
            
            mat = (spec.material or "").strip() if spec else ""
            custom_mat = (spec.customMaterial or "").strip() if spec else ""
            brand_and_type = (spec.brandAndType or "").strip() if spec else ""
            
            isolatie_val = "Ja" if is_selected else "Nee"
            effective_merk = brand_and_type or custom_mat or (mat if mat not in ["Anders", ""] else None) or None
            
            if not matching_constructies:
                c = models.Constructie(
                    id=generate_uuid(),
                    audit_id=audit.id,
                    type=const_type,
                    naam=cat,
                    isolatie=isolatie_val,
                    bouwjaar=(spec.yearBuilt or None) if (is_selected and spec) else None,
                    dikte=(spec.thickness or None) if (is_selected and spec) else None,
                    merk=effective_merk if is_selected else None
                )
                db.add(c)
            else:
                for c in matching_constructies:
                    if is_selected and spec:
                        c.isolatie = "Ja"
                        if spec.yearBuilt:
                            c.bouwjaar = spec.yearBuilt
                        if spec.thickness:
                            c.dikte = spec.thickness
                        if effective_merk:
                            c.merk = effective_merk
                    elif not is_selected and c.naam == cat:
                        c.isolatie = "Nee"
        if payload.insulation.doorIsolated is not None:
            doors = db.query(models.Constructie).filter(
                models.Constructie.audit_id == audit.id,
                models.Constructie.type == "Deur"
            ).all()
            door_val = "Ja" if payload.insulation.doorIsolated else "Nee"
            if not doors:
                c = models.Constructie(
                    id=generate_uuid(),
                    audit_id=audit.id,
                    type="Deur",
                    naam="Deur",
                    isolatie=door_val
                )
                db.add(c)
            else:
                for c in doors:
                    c.isolatie = door_val

    if payload.house_design:
        if not audit.building_details_owner:
            audit.building_details_owner = models.BuildingDetailsOwner(audit_id=audit.id)
            db.add(audit.building_details_owner)
        bd = audit.building_details_owner
        if payload.house_design.hasKelder is not None:
            bd.basement = "Ja" if payload.house_design.hasKelder else "Nee"
        if payload.house_design.hasFloorPlans is not None:
            bd.has_floor_plans = "Ja" if payload.house_design.hasFloorPlans else "Nee"
        if payload.house_design.numberOfFloors is not None:
            bd.number_of_floors = payload.house_design.numberOfFloors
        if payload.house_design.startFloorKey is not None:
            sfk = payload.house_design.startFloorKey
            if sfk == "kelder":
                bd.start_floor = -1
            elif sfk == "BG":
                bd.start_floor = 0
            else:
                try:
                    bd.start_floor = int(sfk.replace("e", ""))
                except ValueError:
                    bd.start_floor = 0
        bd.updated_at = datetime.utcnow()
        db.flush()
        rebuild_consolidated_building_details(db, audit.id)

        db.query(models.AuditRoom).filter(models.AuditRoom.audit_id == audit.id).delete()
        inserted_rooms = set()

        if payload.house_design.selectedCustomRooms:
            for floor, rooms in payload.house_design.selectedCustomRooms.items():
                if isinstance(rooms, list):
                    for room_name in rooms:
                        fk = str(floor).strip()
                        rn = str(room_name).strip()
                        if fk and rn and (fk, rn) not in inserted_rooms:
                            inserted_rooms.add((fk, rn))
                            r = models.AuditRoom(
                                id=generate_uuid(),
                                audit_id=audit.id,
                                floor_key=fk,
                                room_name=rn,
                                is_custom=1
                            )
                            db.add(r)

        if payload.house_design.selectedRooms:
            for floor, rooms in payload.house_design.selectedRooms.items():
                if isinstance(rooms, list):
                    for room_name in rooms:
                        fk = str(floor).strip()
                        rn = str(room_name).strip()
                        if fk and rn and (fk, rn) not in inserted_rooms:
                            inserted_rooms.add((fk, rn))
                            r = models.AuditRoom(
                                id=generate_uuid(),
                                audit_id=audit.id,
                                floor_key=fk,
                                room_name=rn,
                                is_custom=0
                            )
                            db.add(r)

    audit.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(audit)
    return audit

@router.post("/api/audits/{audit_id}/reset-owner-data", response_model=schemas.FullAuditResponse)
def reset_owner_audit_data(
    audit_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_all)
):
    import json
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit dossier not found")

    active_role = getattr(current_user, "active_role", current_user.role)
    if active_role == "CLIENT":
        client = db.query(models.Client).filter(models.Client.user_id == current_user.id).first()
        if not client or audit.client_id != client.id:
            raise HTTPException(status_code=403, detail="Not authorized to reset this audit")

    if audit.status == "COMPLETED" and active_role not in ["BACK_OFFICE", "ADMIN"]:
        raise HTTPException(status_code=400, detail="Dossier is permanently locked")

    # 1. Reset building_details_owner back to building_details_master (CSV / DB prefill) with cleared confirmation flags
    master = audit.building_details_master
    owner = audit.building_details_owner
    if not owner:
        owner = models.BuildingDetailsOwner(audit_id=audit.id)
        db.add(owner)
        audit.building_details_owner = owner
        db.flush()

    if master:
        for col in models.BuildingDetailsOwner.__table__.columns.keys():
            if col in ("audit_id", "updated_at"):
                continue
            if col == "field_flags":
                setattr(owner, col, None)
            elif hasattr(master, col):
                setattr(owner, col, getattr(master, col))
    else:
        preserve_cols = {"audit_id", "updated_at", "adres", "postcode", "plaats"}
        for col in models.BuildingDetailsOwner.__table__.columns.keys():
            if col not in preserve_cols:
                setattr(owner, col, None)
    owner.field_flags = None
    owner.updated_at = datetime.utcnow()

    # Delete owner-uploaded floorplan file(s) from disk & fp_owner photo record
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    for old_fp in glob.glob(os.path.join(UPLOAD_DIR, f"floorplan_{audit.id}_owner_*")):
        try:
            os.remove(old_fp)
        except Exception as e:
            logger.warning("Failed to remove owner floorplan file %s: %s", old_fp, e)

    # 2. Delete all Bewoner-uploaded photos from disk & DB (exterior, interior, insulation, general, fp_owner)
    bewoner_scopes = {"exterior", "external", "interior", "insulation", "general"}
    owner_fp_photo_id = f"fp_{audit.id}_owner"
    for photo in list(audit.photos):
        scope_l = (photo.scope or "").strip().lower()
        cat_l = (photo.category or "").strip().lower()
        is_bewoner_photo = (
            photo.id == owner_fp_photo_id
            or scope_l in bewoner_scopes
            or (photo.room_id is not None and str(photo.room_id).strip() != "")
            or cat_l in {"voor", "achter", "links", "rechts"}
        )
        if is_bewoner_photo:
            if photo.file_url:
                filename = photo.file_url.split("/")[-1]
                for dirpath, _, filenames in os.walk(UPLOAD_DIR):
                    if filename in filenames:
                        try:
                            os.remove(os.path.join(dirpath, filename))
                        except Exception as e:
                            logger.warning("Failed to remove photo file %s: %s", filename, e)
                        break
            db.delete(photo)

    # 3. Delete Bewoner rooms
    db.query(models.AuditRoom).filter(models.AuditRoom.audit_id == audit.id).delete()

    # 4. Reset Bewoner insulation inputs & Bewoner-created placeholder constructies
    audit.owner_insulation = json.dumps({
        "_reset": True,
        "insulationSpecs": {
            "Gevel isolatie": {"material": "", "customMaterial": "", "thickness": "", "yearBuilt": "", "brandAndType": ""},
            "Vloer isolatie": {"material": "", "customMaterial": "", "thickness": "", "yearBuilt": "", "brandAndType": ""},
            "Dak isolatie": {"material": "", "customMaterial": "", "thickness": "", "yearBuilt": "", "brandAndType": ""},
            "Panelen isolatie": {"material": "", "customMaterial": "", "thickness": "", "yearBuilt": "", "brandAndType": ""}
        },
        "doorIsolated": None,
        "hasNewInsulation": None,
        "selectedCategories": []
    })
    bewoner_const_names = {"Gevel isolatie", "Vloer isolatie", "Dak isolatie", "Panelen isolatie", "Deur"}
    for c in list(audit.constructies):
        if (
            c.naam in bewoner_const_names
            and not c.rc
            and not c.u_waarde
            and not c.invoer
        ):
            db.query(models.AuditPhoto).filter(models.AuditPhoto.constructie_id == c.id).update({models.AuditPhoto.constructie_id: None})
            db.query(models.Kozijn).filter(models.Kozijn.constructie_id == c.id).update({models.Kozijn.constructie_id: None})
            db.delete(c)

    # 5. Reset Bewoner installations
    audit.owner_installations = json.dumps({
        "_reset": True,
        "selectedSections": []
    })
    for row in list(audit.verwarming):
        for attr in ("heating_system_type", "heating_location", "other_heating_location"):
            if hasattr(row, attr):
                setattr(row, attr, None)
        if not row.installation_id and not row.specs_bcrg and not row.code:
            for attr in ("systeem", "merk_type", "afgiftesysteem", "regeling"):
                if hasattr(row, attr):
                    setattr(row, attr, None)

    for row in list(audit.ventilatie):
        for attr in ("ventilation_type", "ventilation_co2", "ventilatie_sensor_locations", "other_ventilatie_text"):
            if hasattr(row, attr):
                setattr(row, attr, None)
        if not row.installation_id and not row.specs_bcrg and not row.code:
            for attr in ("systeem", "merk_type"):
                if hasattr(row, attr):
                    setattr(row, attr, None)

    for row in list(audit.tapwater):
        for attr in ("heating_same_as_water", "tap_water_generator", "tap_water_device", "tap_water_location", "tap_water_custom_location"):
            if hasattr(row, attr):
                setattr(row, attr, None)
        if not row.installation_id and not row.specs_bcrg and not row.code:
            for attr in ("systeem", "merk_type"):
                if hasattr(row, attr):
                    setattr(row, attr, None)

    for row in list(audit.koeling):
        for attr in ("active_cooling", "cooling_locations", "other_cooling_room", "cooling_generator_type", "cooling_emission_system", "cooling_year_built"):
            if hasattr(row, attr):
                setattr(row, attr, None)
        if not row.installation_id and not row.specs_bcrg and not row.code:
            for attr in ("systeem", "merk_type"):
                if hasattr(row, attr):
                    setattr(row, attr, None)

    for row in list(audit.zonnepanelen):
        for attr in ("solar_panels", "solar_panel_count", "solar_tilt_angle", "solar_integration"):
            if hasattr(row, attr):
                setattr(row, attr, None)
        if not row.installation_id and not row.specs_bcrg and not row.code:
            for attr in ("systeem", "merk_type", "merk_en_type", "aantal", "hellingshook", "bouwintegratie"):
                if hasattr(row, attr):
                    setattr(row, attr, None)

    db.flush()
    rebuild_consolidated_building_details(db, audit.id, commit=False)

    # Ensure confirmed_fields is stripped from consolidated field_flags too
    if audit.building_details and audit.building_details.field_flags:
        try:
            ff = json.loads(audit.building_details.field_flags)
            if isinstance(ff, dict) and "confirmed_fields" in ff:
                del ff["confirmed_fields"]
                audit.building_details.field_flags = json.dumps(ff) if ff else "{}"
        except Exception:
            pass

    audit.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(audit)
    return audit

# --- Assignments ---

@router.post("/api/admin/audits/{audit_id}/assign", response_model=schemas.AuditResponse)
def assign_audit(
    audit_id: str,
    assign_payload: schemas.AuditUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_assign)
):
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit dossier not found")
        
    if assign_payload.inspector_id is not None:
        if assign_payload.inspector_id == "":
            audit.inspector_id = None
        else:
            inspector_exists = db.query(models.User).filter(models.User.id == assign_payload.inspector_id).first()
            if not inspector_exists or inspector_exists.role not in ["INSPECTOR", "BACK_OFFICE"]:
                raise HTTPException(status_code=400, detail="Invalid inspector ID or user role mapping")
            audit.inspector_id = assign_payload.inspector_id
            
            # log assignment only if actually assigned
            assignment = models.AuditAssignment(
                id=generate_uuid(),
                audit_id=audit.id,
                assigned_by=current_user.id,
                assigned_to=assign_payload.inspector_id,
                role_type="INSPECTOR"
            )
            db.add(assignment)

    if assign_payload.bid_intern_id is not None:
        if assign_payload.bid_intern_id == "":
            audit.bid_intern_id = None
        else:
            intern_exists = db.query(models.User).filter(models.User.id == assign_payload.bid_intern_id).first()
            if not intern_exists or intern_exists.role not in ["BID_INTERN", "BACK_OFFICE"]:
                raise HTTPException(status_code=400, detail="Invalid reviewer/intern checker ID")
            audit.bid_intern_id = assign_payload.bid_intern_id
            
            # log assignment
            assignment = models.AuditAssignment(
                id=generate_uuid(),
                audit_id=audit.id,
                assigned_by=current_user.id,
                assigned_to=assign_payload.bid_intern_id,
                role_type="BID_INTERN"
            )
            db.add(assignment)
        
    db.commit()
    db.refresh(audit)
    return audit

# --- Reviews & Rejections ---

@router.post("/api/admin/audits/{audit_id}/reviews", response_model=schemas.AuditReviewResponse)
def post_review(
    audit_id: str,
    review_data: schemas.AuditReviewCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit dossier not found")
        
    # Create the review record
    review = models.AuditReview(
        id=generate_uuid(),
        audit_id=audit.id,
        reviewer_id=current_user.id,
        comments=review_data.comments,
        status=review_data.status
    )
    db.add(review)
    
    # Update audit status based on review
    if review_data.status == "APPROVED":
        audit.status = "REVIEW_REQUESTED"
    elif review_data.status == "REJECTED":
        audit.status = "REJECTED"
        
    db.commit()
    db.refresh(review)
    return review

@router.get("/api/admin/audits/{audit_id}/reviews", response_model=List[schemas.AuditReviewResponse])
def get_reviews(
    audit_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    return db.query(models.AuditReview).filter(models.AuditReview.audit_id == audit_id).order_by(models.AuditReview.reviewed_at.desc()).all()

# --- EP-Online Simulated Registry ---

@router.post("/api/admin/audits/{audit_id}/register", response_model=schemas.EnergyIndexResultResponse)
def register_audit(
    audit_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit dossier not found")
        
    # Calculate simulated label values
    label = "B"
    index = 1.15
    rcs = []
    
    for c in audit.constructies:
        if c.rc:
            try:
                rcs.append(float(c.rc))
            except ValueError:
                pass
                
    if rcs:
        avg_rc = sum(rcs) / len(rcs)
        if avg_rc >= 5.0:
            label, index = "A+++", 0.35
        elif avg_rc >= 4.0:
            label, index = "A++", 0.55
        elif avg_rc >= 2.5:
            label, index = "A", 0.75
        elif avg_rc >= 1.8:
            label, index = "B", 1.10
        elif avg_rc >= 1.2:
            label, index = "C", 1.35
        else:
            label, index = "D", 1.60

    # Lock audit status
    audit.status = "COMPLETED"
    
    # Store index results
    result = db.query(models.EnergyIndexResult).filter(models.EnergyIndexResult.audit_id == audit_id).first()
    cert_id = f"EP-2026-{uuid.uuid4().hex[:8].upper()}"
    
    if not result:
        result = models.EnergyIndexResult(
            id=generate_uuid(),
            audit_id=audit.id,
            energy_label=label,
            energy_index=str(index),
            certificate_id=cert_id,
            pdf_report_url=f"/api/certificates/{cert_id}/pdf",
            registered_by=current_user.id
        )
        db.add(result)
    else:
        result.energy_label = label
        result.energy_index = str(index)
        result.certificate_id = cert_id
        result.pdf_report_url = f"/api/certificates/{cert_id}/pdf"
        result.registered_by = current_user.id
        result.registered_at = datetime.utcnow()
        
    db.commit()
    db.refresh(result)
    return result

@router.get("/api/admin/audits/{audit_id}/certificate", response_model=schemas.EnergyIndexResultResponse)
def get_certificate(
    audit_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_admin)
):
    result = db.query(models.EnergyIndexResult).filter(models.EnergyIndexResult.audit_id == audit_id).first()
    if not result:
        raise HTTPException(status_code=404, detail="No registered certificate found for this audit")
    return result

# --- Multi-Level Building Details ---

def rebuild_consolidated_building_details(db: Session, audit_id: str, commit: bool = True):
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        return
        
    consolidated = audit.building_details
    if not consolidated:
        consolidated = models.BuildingDetails(audit_id=audit_id, adres="Onbekend", postcode="0000 AA", plaats="Onbekend")
        db.add(consolidated)
        db.flush()
        
    # Get level records
    master = audit.building_details_master
    owner = audit.building_details_owner
    inspector = audit.building_details_inspector
    intern = audit.building_details_intern
    backoffice = audit.building_details_backoffice
    
    # Priority: backoffice > inspector > owner > intern > master
    levels_priority = [backoffice, inspector, owner, intern, master]
    
    # List of fields in BuildingDetails
    fields = models.BuildingDetails.__table__.columns.keys()
    
    print(f"[REBUILD] Rebuilding consolidated building details for audit {audit_id}", flush=True)
    print(f"[REBUILD] Client postcode: {audit.client.postcode if audit.client else 'No Client'}", flush=True)
    
    for field in fields:
        if field == "audit_id":
            continue
        # Find the highest priority non-empty value
        if field == "field_flags":
            resolved_value = None
            import json
            for lvl_record in levels_priority:
                if lvl_record and hasattr(lvl_record, "field_flags"):
                    val = getattr(lvl_record, "field_flags")
                    if val is not None and str(val).strip() not in ["", "None", "null"]:
                        try:
                            parsed = json.loads(val)
                            if isinstance(parsed, dict):
                                resolved_value = json.dumps(parsed)
                                break
                        except Exception:
                            pass
            if resolved_value is None:
                resolved_value = "{}"
        elif field == "gbo_ts":
            merged_gbo = []
            import json
            for lvl_record in levels_priority:
                if lvl_record and hasattr(lvl_record, "gbo_ts"):
                    val = getattr(lvl_record, "gbo_ts")
                    if val and val not in ["", "None", "[]", "{}"]:
                        try:
                            arr = json.loads(val)
                            if isinstance(arr, list):
                                for i, item in enumerate(arr):
                                    if item and str(item).strip() != "":
                                        while len(merged_gbo) <= i:
                                            merged_gbo.append("")
                                        if merged_gbo[i] == "":
                                            merged_gbo[i] = str(item).strip()
                        except Exception:
                            pass
            resolved_value = json.dumps(merged_gbo) if any(item != "" for item in merged_gbo) else None
        else:
            resolved_value = None
            for lvl_record in levels_priority:
                if lvl_record and hasattr(lvl_record, field):
                    val = getattr(lvl_record, field)
                    is_empty = False
                    if val is None or val == "" or val == "None" or val == "[]" or val == "{}":
                        is_empty = True
                    elif isinstance(val, str) and val.startswith('[') and val.endswith(']'):
                        try:
                            import json
                            parsed_arr = json.loads(val)
                            if isinstance(parsed_arr, list):
                                if all(item == "" or item is None for item in parsed_arr):
                                    is_empty = True
                        except Exception:
                            pass
                            
                    if not is_empty:
                        resolved_value = val
                        break

        # Fallback for required columns (adres, postcode, plaats) to client data if empty
        if not resolved_value or resolved_value == "":
            if field == "adres":
                resolved_value = (audit.client.address if (audit.client and audit.client.address) else "Onbekend")
            elif field == "postcode":
                resolved_value = (audit.client.postcode if (audit.client and audit.client.postcode) else "0000 AA")
            elif field == "plaats":
                resolved_value = (audit.client.woonplaats if (audit.client and audit.client.woonplaats) else "Onbekend")

        if field in ["adres", "postcode", "plaats", "field_flags"]:
            print(f"[REBUILD] Field: {field} -> Resolved: {resolved_value}", flush=True)

        if resolved_value is not None:
            setattr(consolidated, field, resolved_value)
    
    if commit:
        db.commit()
        print("[REBUILD] Transaction committed successfully", flush=True)
    else:
        db.flush()
        print("[REBUILD] Consolidated building details flushed successfully", flush=True)


@router.get("/api/audits/{audit_id}/building-details", response_model=schemas.MultiLevelBuildingDetailsResponse)
def get_multi_level_building_details(
    audit_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_all)
):
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit dossier not found")
        
    # Check permissions
    active_role = getattr(current_user, "active_role", current_user.role)
    if active_role == "CLIENT":
        client = db.query(models.Client).filter(models.Client.user_id == current_user.id).first()
        if not client or audit.client_id != client.id:
            raise HTTPException(status_code=403, detail="Not authorized to access this audit details")

    # If any level does not exist, initialize it from consolidated building_details
    bd = audit.building_details
    
    model_mapping = {
        "master": (models.BuildingDetailsMaster, "building_details_master"),
        "owner": (models.BuildingDetailsOwner, "building_details_owner"),
        "inspector": (models.BuildingDetailsInspector, "building_details_inspector"),
        "intern": (models.BuildingDetailsIntern, "building_details_intern"),
        "backoffice": (models.BuildingDetailsBackoffice, "building_details_backoffice"),
    }
    
    for level_name, (model_cls, rel_name) in model_mapping.items():
        record = getattr(audit, rel_name)
        if not record:
            record = model_cls(audit_id=audit.id)
            db.add(record)
            db.flush()
            
    db.commit()
    db.refresh(audit)
    
    return {
        "master": serialize_and_enrich_details(audit.building_details_master, audit.id, "master"),
        "owner": serialize_and_enrich_details(audit.building_details_owner, audit.id, "owner"),
        "inspector": serialize_and_enrich_details(audit.building_details_inspector, audit.id, "inspector"),
        "intern": serialize_and_enrich_details(audit.building_details_intern, audit.id, "intern"),
        "backoffice": serialize_and_enrich_details(audit.building_details_backoffice, audit.id, "backoffice")
    }

@router.put("/api/audits/{audit_id}/building-details/{level}", response_model=schemas.BuildingDetailsLevelResponse)
def update_level_building_details(
    audit_id: str,
    level: str,
    payload: schemas.BuildingDetailsUpdate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_all)
):
    if level not in ["master", "owner", "inspector", "intern", "backoffice"]:
        raise HTTPException(status_code=400, detail="Invalid level name")
        
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit dossier not found")
        
    active_role = getattr(current_user, "active_role", current_user.role)
    if audit.status == "COMPLETED" and active_role not in ["BACK_OFFICE", "ADMIN"]:
        raise HTTPException(status_code=400, detail="Dossier is permanently locked")
    
    def authorize_level_update(role: str, lvl: str):
        if role in ["ADMIN", "BACK_OFFICE"]:
            return True
        if lvl == "owner" and role == "CLIENT":
            return True
        if lvl == "inspector" and role == "INSPECTOR":
            return True
        if lvl == "intern" and role == "BID_INTERN":
            return True
        return False
        
    if not authorize_level_update(active_role, level):
        raise HTTPException(status_code=403, detail=f"User role {active_role} is not authorized to edit level '{level}'")

    model_mapping = {
        "master": (models.BuildingDetailsMaster, "building_details_master"),
        "owner": (models.BuildingDetailsOwner, "building_details_owner"),
        "inspector": (models.BuildingDetailsInspector, "building_details_inspector"),
        "intern": (models.BuildingDetailsIntern, "building_details_intern"),
        "backoffice": (models.BuildingDetailsBackoffice, "building_details_backoffice"),
    }
    model_cls, rel_name = model_mapping[level]
    record = getattr(audit, rel_name)
    if not record:
        record = model_cls(audit_id=audit.id)
        db.add(record)
        db.flush()

    update_dict = payload.model_dump(exclude_unset=True)
    changes_detected = False
    
    consolidated = audit.building_details
    
    for key, val in update_dict.items():
        if hasattr(model_cls, key):
            old_val = getattr(record, key)
            
            old_str = normalize_log_val(old_val)
            new_str = normalize_log_val(val)
            
            # Prevent "claiming" ownership of fields if the current level's record is empty
            # and the incoming value just matches the consolidated value.
            if old_str is None or old_str == "":
                consolidated_val = getattr(consolidated, key) if consolidated and hasattr(consolidated, key) else None
                
                is_same = (consolidated_val == val)
                
                # For JSON fields, compare the parsed objects to avoid whitespace mismatch issues
                if not is_same and key in ["gbo_ts", "field_flags"]:
                    try:
                        import json
                        parsed_curr = json.loads(consolidated_val) if consolidated_val and consolidated_val not in ["None", "", "[]", "{}"] else None
                        parsed_v = json.loads(val) if val and val not in ["None", "", "[]", "{}"] else None
                        if parsed_curr == parsed_v:
                            is_same = True
                    except:
                        pass
                
                if is_same:
                    continue # Skip claiming ownership
            
            if old_str != new_str:
                log_entry = models.BuildingDetailsChangeLog(
                    id=str(uuid.uuid4()),
                    audit_id=audit_id,
                    level=level,
                    field_name=key,
                    old_value=old_str,
                    new_value=new_str,
                    changed_by_user_id=current_user.id,
                    changed_by_role=active_role,
                    timestamp=datetime.utcnow()
                )
                db.add(log_entry)
                setattr(record, key, val)
                changes_detected = True

    if changes_detected:
        record.updated_at = datetime.utcnow()
        audit.updated_at = datetime.utcnow()
        db.commit()
        # Recalculate consolidated building details based on priority
        rebuild_consolidated_building_details(db, audit_id)
        if "field_flags" in update_dict and audit.building_details:
            audit.building_details.field_flags = update_dict["field_flags"]
            if level in ["backoffice", "inspector"]:
                try:
                    import json
                    active_f = json.loads(update_dict["field_flags"]) if update_dict["field_flags"] else {}
                    for lower_rec in [audit.building_details_owner, audit.building_details_intern, audit.building_details_master]:
                        if lower_rec and hasattr(lower_rec, "field_flags") and lower_rec.field_flags:
                            lower_f = json.loads(lower_rec.field_flags)
                            if isinstance(lower_f, dict):
                                keys_to_remove = [k for k in lower_f.keys() if k not in active_f]
                                if keys_to_remove:
                                    for k in keys_to_remove:
                                        del lower_f[k]
                                    lower_rec.field_flags = json.dumps(lower_f)
                except Exception as e:
                    logger.warning("Warning syncing field_flags to lower levels: %s", e)
        db.refresh(record)
        
    return serialize_and_enrich_details(record, audit_id, level)

@router.get("/api/audits/{audit_id}/building-details/logs", response_model=List[schemas.BuildingDetailsChangeLogResponse])
def get_building_details_change_logs(
    audit_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_all)
):
    logs = db.query(models.BuildingDetailsChangeLog).filter(
        models.BuildingDetailsChangeLog.audit_id == audit_id
    ).order_by(models.BuildingDetailsChangeLog.timestamp.desc()).all()
    
    response_logs = []
    for log in logs:
        changed_by_name = "Systeem"
        if log.changed_by_user_id:
            user = db.query(models.User).filter(models.User.id == log.changed_by_user_id).first()
            if user:
                changed_by_name = user.full_name or user.email
                
        response_logs.append(
            schemas.BuildingDetailsChangeLogResponse(
                id=log.id,
                audit_id=log.audit_id,
                level=log.level,
                field_name=log.field_name,
                old_value=log.old_value,
                new_value=log.new_value,
                changed_by_user_id=log.changed_by_user_id,
                changed_by_role=log.changed_by_role,
                timestamp=log.timestamp,
                changed_by_name=changed_by_name
            )
        )
    return response_logs


@router.post("/api/audits/{audit_id}/building-details/{level}/upload")
async def upload_floorplan(
    audit_id: str,
    level: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_all)
):
    if level not in ["master", "owner", "inspector", "intern", "backoffice"]:
        raise HTTPException(status_code=400, detail="Invalid level name")
        
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit dossier not found")
        
    active_role = getattr(current_user, "active_role", current_user.role)
    if audit.status == "COMPLETED" and active_role not in ["BACK_OFFICE", "ADMIN"]:
        raise HTTPException(status_code=400, detail="Dossier is permanently locked")
    if active_role not in ["ADMIN", "BACK_OFFICE"]:
        if level == "owner" and active_role != "CLIENT":
            raise HTTPException(status_code=403, detail="Unauthorized")
        if level == "inspector" and active_role != "INSPECTOR":
            raise HTTPException(status_code=403, detail="Unauthorized")
        if level == "intern" and active_role != "BID_INTERN":
            raise HTTPException(status_code=403, detail="Unauthorized")
            
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    
    # 1. Clean up existing files for this audit and level
    pattern = os.path.join(UPLOAD_DIR, f"floorplan_{audit_id}_{level}_*")
    for old_file in glob.glob(pattern):
        try:
            os.remove(old_file)
        except Exception:
            pass
            
    # 2. Save the uploaded file
    safe_filename = "".join(c for c in file.filename if c.isalnum() or c in "._- ")
    filepath = os.path.join(UPLOAD_DIR, f"floorplan_{audit_id}_{level}_{safe_filename}")
    with open(filepath, "wb") as buffer:
        content = await file.read()
        buffer.write(content)
        
    # 3. Update database table
    model_mapping = {
        "master": (models.BuildingDetailsMaster, "building_details_master"),
        "owner": (models.BuildingDetailsOwner, "building_details_owner"),
        "inspector": (models.BuildingDetailsInspector, "building_details_inspector"),
        "intern": (models.BuildingDetailsIntern, "building_details_intern"),
        "backoffice": (models.BuildingDetailsBackoffice, "building_details_backoffice"),
    }
    model_cls, rel_name = model_mapping[level]
    record = getattr(audit, rel_name)
    if not record:
        record = model_cls(audit_id=audit.id)
        db.add(record)
        db.flush()
        
    old_val = record.has_floor_plans
    record.has_floor_plans = "Ja"
    record.updated_at = datetime.utcnow()
    audit.updated_at = datetime.utcnow()
    
    # Log the change
    log_entry = models.BuildingDetailsChangeLog(
        id=str(uuid.uuid4()),
        audit_id=audit_id,
        level=level,
        field_name="has_floor_plans",
        old_value=str(old_val) if old_val is not None else None,
        new_value="Ja",
        changed_by_user_id=current_user.id,
        changed_by_role=active_role,
        timestamp=datetime.utcnow()
    )
    db.add(log_entry)
    db.commit()
    
    rebuild_consolidated_building_details(db, audit_id)
    
    # Register/Update in AuditPhoto table for universal photo querying
    try:
        photo_id = f"fp_{audit_id}_{level}"
        existing_photo = db.query(models.AuditPhoto).filter(models.AuditPhoto.id == photo_id).first()
        file_url = f"/api/audits/{audit_id}/building-details/{level}/file"
        if not existing_photo:
            existing_photo = models.AuditPhoto(
                id=photo_id,
                audit_id=audit.id,
                audit_short_id=audit.short_id,
                scope="floorplan",
                category="floorplan",
                subcategory=level,
                file_name=file.filename,
                file_type=file.content_type,
                file_size=len(content),
                file_url=file_url,
                uploaded_at=datetime.utcnow()
            )
            db.add(existing_photo)
        else:
            existing_photo.file_name = file.filename
            existing_photo.file_type = file.content_type
            existing_photo.file_size = len(content)
            existing_photo.file_url = file_url
            existing_photo.uploaded_at = datetime.utcnow()
        db.commit()
    except Exception as e:
        print(f"Warning: could not sync floorplan to audit_photo: {e}")

    return {"message": "File uploaded successfully"}

@router.get("/api/audits/{audit_id}/building-details/{level}/file")
def get_floorplan_file(
    audit_id: str,
    level: str,
    db: Session = Depends(get_db)
):
    if level not in ["master", "owner", "inspector", "intern", "backoffice"]:
        raise HTTPException(status_code=400, detail="Invalid level name")
        
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    pattern = os.path.join(UPLOAD_DIR, f"floorplan_{audit_id}_{level}_*")
    matching_files = glob.glob(pattern)
    if not matching_files:
        raise HTTPException(status_code=404, detail="Floor plan file not found on server")
        
    filepath = matching_files[0]
    filename = os.path.basename(filepath).replace(f"floorplan_{audit_id}_{level}_", "", 1)
    
    # Check content type based on extension
    content_type = "application/octet-stream"
    ext = os.path.splitext(filename)[1].lower()
    if ext == ".pdf":
        content_type = "application/pdf"
    elif ext in [".jpg", ".jpeg"]:
        content_type = "image/jpeg"
    elif ext == ".png":
        content_type = "image/png"
    elif ext == ".webp":
        content_type = "image/webp"
        
    response = FileResponse(filepath, media_type=content_type)
    response.headers["Content-Disposition"] = f'inline; filename="{filename}"'
    return response

@router.delete("/api/audits/{audit_id}/building-details/{level}/file")
def delete_floorplan_file(
    audit_id: str,
    level: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_all)
):
    if level not in ["master", "owner", "inspector", "intern", "backoffice"]:
        raise HTTPException(status_code=400, detail="Invalid level name")
        
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit dossier not found")
        
    active_role = getattr(current_user, "active_role", current_user.role)
    if audit.status == "COMPLETED" and active_role not in ["BACK_OFFICE", "ADMIN"]:
        raise HTTPException(status_code=400, detail="Dossier is permanently locked")
    if active_role not in ["ADMIN", "BACK_OFFICE"]:
        if level == "owner" and active_role != "CLIENT":
            raise HTTPException(status_code=403, detail="Unauthorized")
        if level == "inspector" and active_role != "INSPECTOR":
            raise HTTPException(status_code=403, detail="Unauthorized")
        if level == "intern" and active_role != "BID_INTERN":
            raise HTTPException(status_code=403, detail="Unauthorized")
        if level == "backoffice":
            raise HTTPException(status_code=403, detail="Unauthorized")
            
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    pattern = os.path.join(UPLOAD_DIR, f"floorplan_{audit_id}_{level}_*")
    deleted = False
    for old_file in glob.glob(pattern):
        try:
            os.remove(old_file)
            deleted = True
        except Exception:
            pass
            
    # Update DB record to "Nee" regardless of whether physical file existed
    model_mapping = {
        "master": (models.BuildingDetailsMaster, "building_details_master"),
        "owner": (models.BuildingDetailsOwner, "building_details_owner"),
        "inspector": (models.BuildingDetailsInspector, "building_details_inspector"),
        "intern": (models.BuildingDetailsIntern, "building_details_intern"),
        "backoffice": (models.BuildingDetailsBackoffice, "building_details_backoffice"),
    }
    model_cls, rel_name = model_mapping[level]
    record = getattr(audit, rel_name)
    if record:
        old_val = record.has_floor_plans
        record.has_floor_plans = "Nee"
        record.updated_at = datetime.utcnow()
        audit.updated_at = datetime.utcnow()
        
        log_entry = models.BuildingDetailsChangeLog(
            id=str(uuid.uuid4()),
            audit_id=audit_id,
            level=level,
            field_name="has_floor_plans",
            old_value=str(old_val) if old_val is not None else None,
            new_value="Nee",
            changed_by_user_id=current_user.id,
            changed_by_role=active_role,
            timestamp=datetime.utcnow()
        )
        db.add(log_entry)
        db.commit()
        rebuild_consolidated_building_details(db, audit_id)
        
    try:
        photo_id = f"fp_{audit_id}_{level}"
        existing_photo = db.query(models.AuditPhoto).filter(models.AuditPhoto.id == photo_id).first()
        if existing_photo:
            db.delete(existing_photo)
            db.commit()
    except Exception as e:
        print(f"Warning: could not delete audit_photo for floorplan: {e}")

    return {"message": "File deleted successfully"}


# --- Photos API ---

@router.post("/api/audits/{audit_id}/photos", response_model=schemas.AuditPhotoResponse, status_code=status.HTTP_201_CREATED)
def upload_audit_photo(
    audit_id: str,
    file: UploadFile = File(...),
    scope: Optional[str] = Form(None),
    category: Optional[str] = Form(None),
    subcategory: Optional[str] = Form(None),
    room_id: Optional[str] = Form(None),
    floor_key: Optional[str] = Form(None),
    constructie_id: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_all)
):
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit dossier not found")

    # Generate unique 6-digit short_id if it doesn't exist
    if not audit.short_id:
        audit.short_id = generate_unique_short_id(db)
        db.commit()
        db.refresh(audit)

    # Retrieve address
    address = "unknown"
    if audit.building_details:
        address = audit.building_details.adres or "unknown"
    elif audit.client:
        address = audit.client.address or "unknown"

    # Sanitize address for filesystem folder name
    sanitized_address = re.sub(r'[^a-zA-Z0-9]', '_', address)
    sanitized_address = re.sub(r'_+', '_', sanitized_address).strip('_')
    
    folder_name = f"{sanitized_address}_{audit.short_id}"
    photo_folder = os.path.join(UPLOAD_DIR, "photos", folder_name)
    os.makedirs(photo_folder, exist_ok=True)

    # Save file
    file_id = generate_uuid()
    file_ext = os.path.splitext(file.filename)[1]
    saved_filename = f"{file_id}{file_ext}"
    filepath = os.path.join(photo_folder, saved_filename)

    try:
        with open(filepath, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Could not save file: {e}")

    try:
        file_size = os.path.getsize(filepath)
    except Exception:
        file_size = 0

    file_url = f"/uploads/photos/{folder_name}/{saved_filename}"

    photo = models.AuditPhoto(
        id=file_id,
        audit_id=audit.id,
        audit_short_id=audit.short_id,
        constructie_id=constructie_id,
        scope=scope,
        room_id=room_id,
        category=category,
        subcategory=subcategory,
        floor_key=floor_key,
        file_name=file.filename,
        file_type=file.content_type,
        file_size=file_size,
        file_url=file_url,
        uploaded_at=datetime.utcnow()
    )
    db.add(photo)
    db.commit()
    db.refresh(photo)
    return photo

@router.get("/api/audits/{audit_id}/photos", response_model=List[schemas.AuditPhotoResponse])
def get_audit_photos(
    audit_id: str,
    db: Session = Depends(get_db)
):
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit dossier not found")
    
    def normalize_address(addr: str) -> str:
        if not addr:
            return ""
        # e.g., "Fintstraat 1 1317 JA Almere" -> "fintstraat 1"
        addr = addr.lower().strip()
        words = addr.split()
        if len(words) >= 2:
            return f"{words[0]} {words[1]}"
        return addr

    if audit.client_id:
        current_client = db.query(models.Client).filter(models.Client.id == audit.client_id).first()
        if current_client and current_client.address:
            curr_norm = normalize_address(current_client.address)
            all_clients = db.query(models.Client).all()
            matching_client_ids = []
            for cl in all_clients:
                if cl.address and normalize_address(cl.address) == curr_norm:
                    matching_client_ids.append(cl.id)
            
            if matching_client_ids:
                all_client_audits = db.query(models.Audit).filter(models.Audit.client_id.in_(matching_client_ids)).all()
                audit_ids = [a.id for a in all_client_audits]
                photos = db.query(models.AuditPhoto).filter(models.AuditPhoto.audit_id.in_(audit_ids)).all()
                photos = list(photos)
            else:
                photos = list(audit.photos)
        else:
            photos = list(audit.photos)
    else:
        photos = list(audit.photos)

    # Dynamic check: include any level floorplan files on disk (from bewoner/backoffice/inspector)
    existing_urls = {p.file_url for p in photos if p.file_url}
    existing_ids = {p.id for p in photos if p.id}
    for lvl in ["owner", "backoffice", "inspector", "master", "intern"]:
        fn, sz = get_floorplan_file_details(audit.id, lvl)
        if fn:
            p_id = f"fp_{audit.id}_{lvl}"
            f_url = f"/api/audits/{audit.id}/building-details/{lvl}/file"
            if p_id not in existing_ids and f_url not in existing_urls:
                ext = os.path.splitext(fn)[1].lower()
                c_type = "application/pdf" if ext == ".pdf" else "image/jpeg"
                photos.append(models.AuditPhoto(
                    id=p_id,
                    audit_id=audit.id,
                    audit_short_id=audit.short_id,
                    scope="floorplan",
                    category="floorplan",
                    subcategory=lvl,
                    file_name=fn,
                    file_type=c_type,
                    file_size=0,
                    file_url=f_url,
                    uploaded_at=datetime.utcnow()
                ))

    return photos

@router.get("/api/photos/{photo_id}/file")
def get_audit_photo_file(
    photo_id: str,
    db: Session = Depends(get_db)
):
    photo = db.query(models.AuditPhoto).filter(models.AuditPhoto.id == photo_id).first()
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")

    rel_path = photo.file_url.replace("/uploads/", "", 1)
    filepath = os.path.join(UPLOAD_DIR, rel_path)

    if not os.path.exists(filepath):
        # 1. Fallback search across all photo folders on disk (if moved manually)
        filename = os.path.basename(rel_path)
        search_patterns = [
            os.path.join(UPLOAD_DIR, "photos", "*", filename),
            os.path.join(UPLOAD_DIR, "photos", "*", f"{photo_id}.*"),
            os.path.join(os.path.dirname(UPLOAD_DIR), "uploads", "photos", "*", filename),
            os.path.join(os.path.dirname(UPLOAD_DIR), "uploads", "photos", "*", f"{photo_id}.*"),
        ]
        for pattern in search_patterns:
            matches = glob.glob(pattern)
            if matches:
                filepath = matches[0]
                break

    if not os.path.exists(filepath):
        # Return a 1x1 transparent PNG image response to avoid breaking img tags with JSON 404
        transparent_png = b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15c4\x00\x00\x00\rIDATx\x9cc\xf8\x0f\x00\x01\x01\x01\x00\x1b\xb6\xee\x56\x00\x00\x00\x00IEND\xaeB`\x82'
        response = Response(content=transparent_png, media_type="image/png")
        response.headers["Access-Control-Allow-Origin"] = "*"
        response.headers["Access-Control-Allow-Methods"] = "GET, OPTIONS"
        response.headers["Cross-Origin-Resource-Policy"] = "cross-origin"
        return response

    content_type = photo.file_type or "image/jpeg"
    response = FileResponse(filepath, media_type=content_type)
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, OPTIONS"
    response.headers["Cross-Origin-Resource-Policy"] = "cross-origin"
    return response

@router.delete("/api/photos/{photo_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_audit_photo(
    photo_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_all)
):
    photo = db.query(models.AuditPhoto).filter(models.AuditPhoto.id == photo_id).first()
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")
        
    if photo.file_url:
        filename = photo.file_url.split('/')[-1]
        for dirpath, _, filenames in os.walk(UPLOAD_DIR):
            if filename in filenames:
                try:
                    os.remove(os.path.join(dirpath, filename))
                except Exception as e:
                    print(f"Failed to remove photo file: {e}")
                break

    db.delete(photo)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)

# DELETE installation endpoint for audit-specific installations
@router.delete(
    "/api/audits/{audit_id}/installations/{category}/{installation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_audit_installation(
    audit_id: str,
    category: str,
    installation_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_assign),
):
    # Verify audit exists
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit not found")

    # Map category to model
    category_map = {
        "verwarming": models.Verwarming,
        "ventilatie": models.Ventilatie,
        "tapwater": models.Tapwater,
        "koeling": models.Koeling,
        "zonnepanelen": models.Zonnepanelen,
    }
    model_cls = category_map.get(category.lower())
    if not model_cls:
        raise HTTPException(status_code=400, detail="Invalid installation category")

    installation = (
        db.query(model_cls)
        .filter(
            model_cls.audit_id == audit_id,
            model_cls.installation_id == installation_id,
        )
        .first()
    )
    if not installation:
        raise HTTPException(status_code=404, detail="Installation not found")

    db.delete(installation)
    db.commit()
    # Rebuild consolidated details to keep derived data consistent
    rebuild_consolidated_building_details(db, audit_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

def delete_audit_photo(
    photo_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_all)
):
    photo = db.query(models.AuditPhoto).filter(models.AuditPhoto.id == photo_id).first()
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")

    rel_path = photo.file_url.replace("/uploads/", "", 1)
    filepath = os.path.join(UPLOAD_DIR, rel_path)
    
    if os.path.exists(filepath):
        try:
            os.remove(filepath)
        except Exception:
            pass

    db.delete(photo)
    db.commit()
    return {"message": "Photo deleted successfully"}

@router.delete("/api/audits/{audit_id}", status_code=200)
def delete_audit(
    audit_id: str,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_all)
):
    # Only allow BackOffice or Inspector to delete, or you could allow anyone authorized.
    # For now we just verify the audit exists and the user is authorized.
    audit = db.query(models.Audit).filter(models.Audit.id == audit_id).first()
    if not audit:
        raise HTTPException(status_code=404, detail="Audit not found")
        
    # Optional: Delete associated photos from filesystem if necessary
    # Assuming SQLAlchemy cascade="all, delete-orphan" handles the database deletion.
    # Since photos have files, we might want to clean them up, but a simple db.delete(audit)
    # is the standard first step.
    for photo in audit.photos:
        rel_path = photo.file_url.replace("/uploads/", "", 1)
        filepath = os.path.join(UPLOAD_DIR, rel_path)
        if os.path.exists(filepath):
            try:
                os.remove(filepath)
            except Exception:
                pass

    db.delete(audit)
    db.commit()
    return {"message": "Audit deleted successfully"}

class PhotoLinkPayload(BaseModel):
    scope: Optional[str] = None
    category: Optional[str] = None
    constructie_id: Optional[str] = None
    room_id: Optional[str] = None

@router.put("/api/photos/{photo_id}/link", response_model=schemas.AuditPhotoResponse)
def link_audit_photo(
    photo_id: str,
    payload: PhotoLinkPayload,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(check_all)
):
    photo = db.query(models.AuditPhoto).filter(models.AuditPhoto.id == photo_id).first()
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")
    
    if payload.scope is not None:
        photo.scope = payload.scope
    if payload.category is not None:
        photo.category = payload.category
    if payload.constructie_id is not None:
        photo.constructie_id = payload.constructie_id if payload.constructie_id != "" else None
    if payload.room_id is not None:
        photo.room_id = payload.room_id if payload.room_id != "" else None
        
    db.commit()
    db.refresh(photo)
    return photo


@router.get("/api/migrate-db")
def migrate_database(db: Session = Depends(get_db)):
    from sqlalchemy import text
    try:
        db.execute(text("ALTER TABLE verwarming ADD COLUMN IF NOT EXISTS photo_url TEXT"))
        db.execute(text("ALTER TABLE ventilatie ADD COLUMN IF NOT EXISTS photo_url TEXT"))
        db.execute(text("ALTER TABLE tapwater ADD COLUMN IF NOT EXISTS photo_url TEXT"))
        db.execute(text("ALTER TABLE koeling ADD COLUMN IF NOT EXISTS photo_url TEXT"))
        db.execute(text("ALTER TABLE zonnepanelen ADD COLUMN IF NOT EXISTS photo_url TEXT"))
        db.commit()
        return {"status": "success", "message": "Database columns migrated successfully!"}
    except Exception as e:
        db.rollback()
        return {"status": "error", "message": str(e)}



