import uuid
import os
import glob
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Integer
from sqlalchemy.orm import relationship
from app.database import Base

def generate_uuid():
    return str(uuid.uuid4())

class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    phone_number = Column(String(50), nullable=True)
    role = Column(String(50), nullable=False, default="CLIENT")  # CLIENT, BID_INTERN, BACK_OFFICE, INSPECTOR
    profile_picture = Column(Text, nullable=True)
    company_name = Column(String(255), nullable=True)
    company_address = Column(String(255), nullable=True)
    company_postcode = Column(String(20), nullable=True)
    company_city = Column(String(100), nullable=True)
    reset_token = Column(String(255), nullable=True)
    reset_token_expires = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    profile_change_request = Column(Text, nullable=True)

    # Relationships
    clients = relationship("Client", back_populates="user")
    inspected_audits = relationship("Audit", foreign_keys="[Audit.inspector_id]", back_populates="inspector")
    reviewed_audits = relationship("Audit", foreign_keys="[Audit.bid_intern_id]", back_populates="bid_intern")

class Role(Base):
    __tablename__ = "roles"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(50), unique=True, index=True, nullable=False)
    description = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

class Client(Base):
    __tablename__ = "clients"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    full_name = Column(String(255), nullable=False)
    email = Column(String(255), nullable=True)
    phone = Column(String(50), nullable=True)
    address = Column(String(255), nullable=True)
    straatnaam = Column(String(255), nullable=True)
    house_number = Column(String(50), nullable=True)
    toev = Column(String(50), nullable=True)
    postcode = Column(String(20), nullable=True)
    woonplaats = Column(String(100), nullable=True)
    company_name = Column(String(255), nullable=True)
    advisor_name = Column(String(255), nullable=True)
    certificaathouder = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    profile_change_request = Column(Text, nullable=True)

    # Relationships
    user = relationship("User", back_populates="clients")
    audits = relationship("Audit", back_populates="client")

class Audit(Base):
    __tablename__ = "audits"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    client_id = Column(String(36), ForeignKey("clients.id"), nullable=False)
    inspector_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    bid_intern_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    status = Column(String(50), nullable=False, default="DRAFT")  # UNASSIGNED, DRAFT, REVIEW_REQUESTED, REJECTED, COMPLETED
    inspection_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    client = relationship("Client", back_populates="audits")
    inspector = relationship("User", foreign_keys=[inspector_id], back_populates="inspected_audits")
    bid_intern = relationship("User", foreign_keys=[bid_intern_id], back_populates="reviewed_audits")
    building_details = relationship("BuildingDetails", back_populates="audit", uselist=False, cascade="all, delete-orphan")
    building_details_master = relationship("BuildingDetailsMaster", back_populates="audit", uselist=False, cascade="all, delete-orphan")
    building_details_owner = relationship("BuildingDetailsOwner", back_populates="audit", uselist=False, cascade="all, delete-orphan")
    building_details_inspector = relationship("BuildingDetailsInspector", back_populates="audit", uselist=False, cascade="all, delete-orphan")
    building_details_intern = relationship("BuildingDetailsIntern", back_populates="audit", uselist=False, cascade="all, delete-orphan")
    building_details_backoffice = relationship("BuildingDetailsBackoffice", back_populates="audit", uselist=False, cascade="all, delete-orphan")
    building_details_change_logs = relationship("BuildingDetailsChangeLog", back_populates="audit", cascade="all, delete-orphan")
    constructies = relationship("Constructie", back_populates="audit", cascade="all, delete-orphan")
    kozijnen = relationship("Kozijn", back_populates="audit", cascade="all, delete-orphan")
    verwarming = relationship("Verwarming", back_populates="audit", cascade="all, delete-orphan", order_by="Verwarming.id")
    ventilatie = relationship("Ventilatie", back_populates="audit", cascade="all, delete-orphan", order_by="Ventilatie.id")
    tapwater = relationship("Tapwater", back_populates="audit", cascade="all, delete-orphan", order_by="Tapwater.id")
    koeling = relationship("Koeling", back_populates="audit", cascade="all, delete-orphan", order_by="Koeling.id")
    zonnepanelen = relationship("Zonnepanelen", back_populates="audit", cascade="all, delete-orphan", order_by="Zonnepanelen.id")
    reviews = relationship("AuditReview", back_populates="audit", cascade="all, delete-orphan")
    energy_index_results = relationship("EnergyIndexResult", back_populates="audit", uselist=False, cascade="all, delete-orphan")
    floor_plans = relationship("FloorPlan", back_populates="audit", cascade="all, delete-orphan")
    rooms = relationship("AuditRoom", back_populates="audit", cascade="all, delete-orphan")
    photos = relationship("AuditPhoto", back_populates="audit", cascade="all, delete-orphan")
    bouwkundig_rows = relationship("BouwkundigRow", back_populates="audit", cascade="all, delete-orphan")
    kozijnen_library = relationship("KozijnenLibrary", back_populates="audit", cascade="all, delete-orphan")
    overstek_rows = relationship("OverstekRow", back_populates="audit", cascade="all, delete-orphan")

    short_id = Column(String(6), unique=True, index=True, nullable=True)
    owner_insulation = Column(Text, nullable=True)
    owner_installations = Column(Text, nullable=True)

    @property
    def insulation(self):
        if self.owner_insulation:
            try:
                import json
                data = json.loads(self.owner_insulation)
                if isinstance(data, dict):
                    # Ensure brandAndType is populated in insulationSpecs if missing
                    specs = data.get("insulationSpecs", {})
                    if isinstance(specs, dict):
                        for cat, spec in specs.items():
                            if isinstance(spec, dict) and "brandAndType" not in spec:
                                spec["brandAndType"] = spec.get("customMaterial") or ""
                    # If selectedCategories is empty, infer from constructies unless explicitly reset by owner
                    selected = data.get("selectedCategories")
                    if (not selected or len(selected) == 0) and not data.get("_reset"):
                        type_map = {
                            'Gevel': 'Gevel isolatie',
                            'Vloer': 'Vloer isolatie',
                            'Dak': 'Dak isolatie',
                            'Paneel': 'Panelen isolatie'
                        }
                        inferred = []
                        for c in self.constructies:
                            if c.type in type_map and (c.isolatie == "Ja" or (c.isolatie and c.isolatie != "Nee")):
                                cat_name = type_map[c.type]
                                if cat_name not in inferred:
                                    inferred.append(cat_name)
                        if inferred:
                            data["selectedCategories"] = inferred
                    return data
            except Exception:
                pass

        specs = {
            'Gevel isolatie': {"material": "", "customMaterial": "", "thickness": "", "yearBuilt": "", "brandAndType": ""},
            'Vloer isolatie': {"material": "", "customMaterial": "", "thickness": "", "yearBuilt": "", "brandAndType": ""},
            'Dak isolatie': {"material": "", "customMaterial": "", "thickness": "", "yearBuilt": "", "brandAndType": ""},
            'Panelen isolatie': {"material": "", "customMaterial": "", "thickness": "", "yearBuilt": "", "brandAndType": ""},
        }
        selected = []
        door_isolated = None
        has_new = None
        
        type_map = {
            'Gevel': 'Gevel isolatie',
            'Vloer': 'Vloer isolatie',
            'Dak': 'Dak isolatie',
            'Paneel': 'Panelen isolatie'
        }
        
        for c in self.constructies:
            if c.type in type_map:
                cat = type_map[c.type]
                mat_name = c.isolatie if c.isolatie and c.isolatie not in ["Ja", "Nee"] else (c.merk if c.merk else "")
                if c.isolatie == "Ja" or (c.isolatie and c.isolatie != "Nee"):
                    if cat not in selected:
                        selected.append(cat)
                    has_new = True
                    specs[cat] = {
                        "material": mat_name,
                        "brandAndType": c.merk if c.merk else "",
                        "customMaterial": c.merk if c.merk and c.merk != mat_name else "",
                        "thickness": c.dikte if c.dikte else "",
                        "yearBuilt": c.bouwjaar if c.bouwjaar else ""
                    }
                elif cat not in specs:
                    specs[cat] = {
                        "material": "",
                        "brandAndType": "",
                        "customMaterial": "",
                        "thickness": "",
                        "yearBuilt": ""
                    }
            elif c.type == 'Deur':
                if c.isolatie == "Ja":
                    door_isolated = True
                elif c.isolatie == "Nee":
                    door_isolated = False

        if has_new is None and len(self.constructies) > 0:
            relevant = [c for c in self.constructies if c.type in type_map]
            if relevant and all(c.isolatie == "Nee" for c in relevant):
                has_new = False
                    
        return {
            "insulationSpecs": specs,
            "doorIsolated": door_isolated,
            "hasNewInsulation": has_new,
            "selectedCategories": selected
        }

    @property
    def house_design(self):
        bd = self.building_details_owner
        has_kelder = False
        has_floor_plans = False
        num_floors = None
        start_floor_key = "BG"
        
        if bd:
            has_kelder = True if bd.basement == "Ja" else False
            has_floor_plans = True if bd.has_floor_plans == "Ja" else False
            num_floors = bd.number_of_floors
            if bd.start_floor == -1:
                start_floor_key = "kelder"
            elif bd.start_floor is not None:
                start_floor_key = "BG" if bd.start_floor == 0 else f"{bd.start_floor}e"
                
        selected_rooms = {}
        custom_rooms = {}
        selected_custom_rooms = {}
        
        for room in self.rooms:
            fk = room.floor_key
            if room.is_custom:
                if fk not in custom_rooms:
                    custom_rooms[fk] = []
                    selected_custom_rooms[fk] = []
                custom_rooms[fk].append(room.room_name)
                selected_custom_rooms[fk].append(room.room_name)
            else:
                if fk not in selected_rooms:
                    selected_rooms[fk] = []
                selected_rooms[fk].append(room.room_name)
                
        return {
            "selectedRooms": selected_rooms,
            "customRooms": custom_rooms,
            "selectedCustomRooms": selected_custom_rooms,
            "suppressedStandardRooms": {},
            "startFloorKey": start_floor_key,
            "numberOfFloors": num_floors,
            "hasKelder": has_kelder,
            "hasFloorPlans": has_floor_plans
        }

class BuildingDetailsBaseMixin:
    adres = Column(String(255), nullable=True)
    postcode = Column(String(20), nullable=True)
    plaats = Column(String(100), nullable=True)
    wijk = Column(String(100), nullable=True)
    neighborhood = Column(String(100), nullable=True)
    gemeent = Column(String(100), nullable=True)
    technisch_complex = Column(String(100), nullable=True)
    financieel_complex = Column(String(100), nullable=True)
    bouwfase = Column(String(50), nullable=True)
    opname = Column(String(50), nullable=True)
    svb_status = Column(String(50), nullable=True)
    bron = Column(String(50), nullable=True)
    gebouwtype = Column(String(100), nullable=True)
    subtype = Column(String(100), nullable=True)
    ligging = Column(String(100), nullable=True)
    daktype = Column(String(100), nullable=True)
    gebouwhoogte = Column(String(50), nullable=True)
    gbo_ts = Column(Text, nullable=True)
    leitungdoorvoeren = Column(String(50), nullable=True)
    aantal = Column(Integer, nullable=True)
    aantal_avr = Column(Integer, nullable=True)
    renovation_status = Column(String(50), nullable=True)
    renovation_year = Column(String(50), nullable=True)
    bouwjaar = Column(String(50), nullable=True)
    pand_id = Column(String(50), nullable=True)
    vbo_id = Column(String(50), nullable=True)
    start_floor = Column(Integer, nullable=True)
    number_of_floors = Column(Integer, nullable=True)
    basement = Column(String(50), nullable=True)
    crawling_space = Column(String(50), nullable=True)
    has_floor_plans = Column(String(50), nullable=True)
    floorplan_questions = Column(Text, nullable=True)
    vloeren_type = Column(String(50), nullable=True)
    wanden_type = Column(String(50), nullable=True)
    field_flags = Column(Text, nullable=True)
    streetview_url = Column(Text, nullable=True)
    latitude = Column(String(50), nullable=True)
    longitude = Column(String(50), nullable=True)
    sv_heading = Column(String(50), nullable=True)
    sv_pitch = Column(String(50), nullable=True)
    sv_zoom = Column(String(50), nullable=True)

    @property
    def floor_plan_filename(self):
        backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        upload_dir = os.path.join(backend_dir, "uploads")
        aid = getattr(self, "audit_id", None)
        if not aid:
            return None
        table_name = getattr(self, "__tablename__", "")
        lvl = table_name.replace("building_details_", "") if "building_details_" in table_name else None
        if lvl:
            matches = glob.glob(os.path.join(upload_dir, f"floorplan_{aid}_{lvl}_*"))
            if matches:
                return os.path.basename(matches[0]).replace(f"floorplan_{aid}_{lvl}_", "", 1)
            return None
        for l in ["owner", "master", "backoffice", "inspector", "intern"]:
            matches = glob.glob(os.path.join(upload_dir, f"floorplan_{aid}_{l}_*"))
            if matches:
                return os.path.basename(matches[0]).replace(f"floorplan_{aid}_{l}_", "", 1)
        return None

    @property
    def floor_plan_size(self):
        backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        upload_dir = os.path.join(backend_dir, "uploads")
        aid = getattr(self, "audit_id", None)
        if not aid:
            return None
        table_name = getattr(self, "__tablename__", "")
        lvl = table_name.replace("building_details_", "") if "building_details_" in table_name else None
        if lvl:
            matches = glob.glob(os.path.join(upload_dir, f"floorplan_{aid}_{lvl}_*"))
            if matches:
                try:
                    return f"{os.path.getsize(matches[0]) / (1024 * 1024):.2f} MB"
                except Exception:
                    return "0.00 MB"
            return None
        for l in ["owner", "master", "backoffice", "inspector", "intern"]:
            matches = glob.glob(os.path.join(upload_dir, f"floorplan_{aid}_{l}_*"))
            if matches:
                try:
                    return f"{os.path.getsize(matches[0]) / (1024 * 1024):.2f} MB"
                except Exception:
                    return "0.00 MB"
        return None

class MoederlistAdresses(Base, BuildingDetailsBaseMixin):
    __tablename__ = "moederlist_adresses"

    id = Column(String(36), primary_key=True, default=generate_uuid)

class BuildingDetailsMaster(Base, BuildingDetailsBaseMixin):
    __tablename__ = "building_details_master"
    audit_id = Column(String(36), ForeignKey("audits.id"), primary_key=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    audit = relationship("Audit", back_populates="building_details_master")

class BuildingDetailsOwner(Base, BuildingDetailsBaseMixin):
    __tablename__ = "building_details_owner"
    audit_id = Column(String(36), ForeignKey("audits.id"), primary_key=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    audit = relationship("Audit", back_populates="building_details_owner")

class BuildingDetailsInspector(Base, BuildingDetailsBaseMixin):
    __tablename__ = "building_details_inspector"
    audit_id = Column(String(36), ForeignKey("audits.id"), primary_key=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    audit = relationship("Audit", back_populates="building_details_inspector")

class BuildingDetailsIntern(Base, BuildingDetailsBaseMixin):
    __tablename__ = "building_details_intern"
    audit_id = Column(String(36), ForeignKey("audits.id"), primary_key=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    audit = relationship("Audit", back_populates="building_details_intern")

class BuildingDetailsBackoffice(Base, BuildingDetailsBaseMixin):
    __tablename__ = "building_details_backoffice"
    audit_id = Column(String(36), ForeignKey("audits.id"), primary_key=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    audit = relationship("Audit", back_populates="building_details_backoffice")

class BuildingDetailsChangeLog(Base):
    __tablename__ = "building_details_change_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), nullable=False)
    level = Column(String(50), nullable=False)  # master, owner, inspector, intern, backoffice
    field_name = Column(String(100), nullable=False)
    old_value = Column(Text, nullable=True)
    new_value = Column(Text, nullable=True)
    changed_by_user_id = Column(String(36), ForeignKey("users.id"), nullable=True)
    changed_by_role = Column(String(50), nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, nullable=False)

    audit = relationship("Audit", back_populates="building_details_change_logs")
    user = relationship("User")

class BuildingDetails(Base):
    __tablename__ = "building_details"

    audit_id = Column(String(36), ForeignKey("audits.id"), primary_key=True)
    adres = Column(String(255), nullable=False)
    postcode = Column(String(20), nullable=False)
    plaats = Column(String(100), nullable=False)
    wijk = Column(String(100), nullable=True)
    neighborhood = Column(String(100), nullable=True)
    gemeent = Column(String(100), nullable=True)
    technisch_complex = Column(String(100), nullable=True)
    financieel_complex = Column(String(100), nullable=True)
    bouwfase = Column(String(50), nullable=False, default="Bestaande bouw")
    opname = Column(String(50), nullable=False, default="Basisopname")
    svb_status = Column(String(50), nullable=True)
    bron = Column(String(50), nullable=False, default="BAG")
    gebouwtype = Column(String(100), nullable=False, default="Woonhuis")
    subtype = Column(String(100), nullable=False, default="Eengezinswoning")
    ligging = Column(String(100), nullable=True)
    daktype = Column(String(100), nullable=False, default="Zadeldak")
    gebouwhoogte = Column(String(50), nullable=True)
    gbo_ts = Column(Text, nullable=True)  # JSON or comma-separated list of GBO-T areas
    leitungdoorvoeren = Column(String(50), nullable=True)
    aantal = Column(Integer, nullable=True)
    aantal_avr = Column(Integer, nullable=True)
    renovation_status = Column(String(50), nullable=True)
    renovation_year = Column(String(50), nullable=True)
    bouwjaar = Column(String(50), nullable=True)
    pand_id = Column(String(50), nullable=True)
    vbo_id = Column(String(50), nullable=True)
    start_floor = Column(Integer, nullable=True)
    number_of_floors = Column(Integer, nullable=True)
    basement = Column(String(50), nullable=True, default="Nee")
    crawling_space = Column(String(50), nullable=True, default="Nee")
    has_floor_plans = Column(String(50), nullable=True, default="Nee")
    floorplan_questions = Column(Text, nullable=True)
    vloeren_type = Column(String(50), nullable=True)
    wanden_type = Column(String(50), nullable=True)
    field_flags = Column(Text, nullable=True)
    streetview_url = Column(Text, nullable=True)
    latitude = Column(String(50), nullable=True)
    longitude = Column(String(50), nullable=True)
    sv_heading = Column(String(50), nullable=True)
    sv_pitch = Column(String(50), nullable=True)
    sv_zoom = Column(String(50), nullable=True)

    @property
    def floor_plan_filename(self):
        backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        upload_dir = os.path.join(backend_dir, "uploads")
        aid = getattr(self, "audit_id", None)
        if not aid:
            return None
        table_name = getattr(self, "__tablename__", "")
        lvl = table_name.replace("building_details_", "") if "building_details_" in table_name else None
        if lvl:
            matches = glob.glob(os.path.join(upload_dir, f"floorplan_{aid}_{lvl}_*"))
            if matches:
                return os.path.basename(matches[0]).replace(f"floorplan_{aid}_{lvl}_", "", 1)
            return None
        for l in ["owner", "master", "backoffice", "inspector", "intern"]:
            matches = glob.glob(os.path.join(upload_dir, f"floorplan_{aid}_{l}_*"))
            if matches:
                return os.path.basename(matches[0]).replace(f"floorplan_{aid}_{l}_", "", 1)
        return None

    @property
    def floor_plan_size(self):
        backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        upload_dir = os.path.join(backend_dir, "uploads")
        aid = getattr(self, "audit_id", None)
        if not aid:
            return None
        table_name = getattr(self, "__tablename__", "")
        lvl = table_name.replace("building_details_", "") if "building_details_" in table_name else None
        if lvl:
            matches = glob.glob(os.path.join(upload_dir, f"floorplan_{aid}_{lvl}_*"))
            if matches:
                try:
                    return f"{os.path.getsize(matches[0]) / (1024 * 1024):.2f} MB"
                except Exception:
                    return "0.00 MB"
            return None
        for l in ["owner", "master", "backoffice", "inspector", "intern"]:
            matches = glob.glob(os.path.join(upload_dir, f"floorplan_{aid}_{l}_*"))
            if matches:
                try:
                    return f"{os.path.getsize(matches[0]) / (1024 * 1024):.2f} MB"
                except Exception:
                    return "0.00 MB"
        return None









    # Relationships
    audit = relationship("Audit", back_populates="building_details")

class Constructie(Base):
    __tablename__ = "constructies"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), nullable=False)
    type = Column(String(50), nullable=False)  # Gevel, Vloer, Dak, Deur, Raam, Paneel
    naam = Column(String(255), nullable=False)
    invoer = Column(String(100), nullable=True)
    isolatie = Column(String(50), nullable=True)
    dikte = Column(String(50), nullable=True)
    rc = Column(String(50), nullable=True)
    u_waarde = Column(String(50), nullable=True)
    dak_type = Column(String(50), nullable=True)
    orientation = Column(String(50), nullable=True)
    kozijn = Column(String(100), nullable=True)
    glas = Column(String(100), nullable=True)
    merk = Column(String(255), nullable=True)
    bouwjaar = Column(String(100), nullable=True)
    oppervlakte = Column(String(50), nullable=True)
    perimeter = Column(String(50), nullable=True)
    hellingshoek = Column(Integer, nullable=True)
    grenst_aan = Column(String(100), nullable=True)
    photo_url = Column(Text, nullable=True)
    photo_tag = Column(String(255), nullable=True)
    u_niet = Column(String(50), nullable=True)
    u_gren = Column(String(50), nullable=True)
    g_value = Column(String(50), nullable=True)
    field_flags = Column(Text, nullable=True)

    # Relationships
    audit = relationship("Audit", back_populates="constructies")
    kozijnen = relationship("Kozijn", back_populates="constructie")

class Kozijn(Base):
    __tablename__ = "kozijnen"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), nullable=False)
    gevel = Column(String(100), nullable=False)
    naam = Column(String(100), nullable=False)
    width = Column(String(50), nullable=True)
    height = Column(String(50), nullable=True)
    area = Column(String(50), nullable=True)
    constructie_id = Column(String(36), ForeignKey("constructies.id"), nullable=True)
    field_flags = Column(Text, nullable=True)
    photo_url = Column(Text, nullable=True)

    # Relationships
    audit = relationship("Audit", back_populates="kozijnen")
    constructie = relationship("Constructie", back_populates="kozijnen")

class Verwarming(Base):
    __tablename__ = "verwarming"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), nullable=False)
    installation_id = Column(String(36), nullable=False, default=generate_uuid, index=True)
    systeem = Column(String(255), nullable=True)
    merk_type = Column(String(255), nullable=True)
    specs_bcrg = Column(String(255), nullable=True)
    type_opwekker = Column(String(255), nullable=True)
    type_toestel = Column(String(255), nullable=True)
    distributiemedium = Column(String(255), nullable=True)
    water_temp = Column(String(255), nullable=True)
    afgiftesysteem = Column(String(255), nullable=True)
    code = Column(String(255), nullable=True)
    regeling = Column(String(255), nullable=True)
    identieke_systemen = Column(String(255), nullable=True)
    distributietype = Column(String(255), nullable=True)
    hr_klasse = Column(String(255), nullable=True)
    power = Column(String(255), nullable=True)
    waterzijdig_ingeregeld = Column(String(255), nullable=True)
    field_flags = Column(Text, nullable=True)
    photo_url = Column(Text, nullable=True)

    # Bewoner app input fields
    heating_system_type = Column(String(255), nullable=True)
    heating_location = Column(String(255), nullable=True)
    other_heating_location = Column(String(255), nullable=True)

    # Relationships
    audit = relationship("Audit", back_populates="verwarming")

class Ventilatie(Base):
    __tablename__ = "ventilatie"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), nullable=False)
    installation_id = Column(String(36), nullable=False, default=generate_uuid, index=True)
    systeem = Column(String(255), nullable=True)
    merk_type = Column(String(255), nullable=True)
    specs_bcrg = Column(String(255), nullable=True)
    ventilatiesysteem = Column(String(255), nullable=True)
    subsysteem = Column(String(255), nullable=True)
    luchtdichtheid = Column(String(255), nullable=True)
    ventilatoren = Column(String(255), nullable=True)
    flow_rate = Column(String(255), nullable=True)
    type_ventilator = Column(String(255), nullable=True)
    code = Column(String(255), nullable=True)
    demand_control = Column(String(255), nullable=True)
    identieke_systemen = Column(String(255), nullable=True)
    hr_efficiency = Column(String(255), nullable=True)
    nom_power = Column(String(255), nullable=True)
    motor_type = Column(String(255), nullable=True)
    fabrication = Column(String(255), nullable=True)
    bypass = Column(String(255), nullable=True)
    type_toestel = Column(String(255), nullable=True)
    field_flags = Column(Text, nullable=True)
    photo_url = Column(Text, nullable=True)

    # Bewoner app input fields
    ventilation_type = Column(String(255), nullable=True)
    ventilation_co2 = Column(String(255), nullable=True)
    ventilatie_sensor_locations = Column(Text, nullable=True)
    other_ventilatie_text = Column(String(255), nullable=True)

    # Relationships
    audit = relationship("Audit", back_populates="ventilatie")

class Tapwater(Base):
    __tablename__ = "tapwater"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), nullable=False)
    installation_id = Column(String(36), nullable=False, default=generate_uuid, index=True)
    systeem = Column(String(255), nullable=True)
    merk_type = Column(String(255), nullable=True)
    specs_bcrg = Column(String(255), nullable=True)
    type_installatie = Column(String(255), nullable=True)
    type_opwekker = Column(String(255), nullable=True)
    type_toestel = Column(String(255), nullable=True)
    code = Column(String(255), nullable=True)
    afgiftde_keuken = Column(String(255), nullable=True)
    afgifte_keuken = Column(String(255), nullable=True)
    afgifte_badkamer = Column(String(255), nullable=True)
    circulatieleiding = Column(String(255), nullable=True)
    dwtw = Column(String(255), nullable=True)
    identieke_systemen = Column(String(255), nullable=True)
    field_flags = Column(Text, nullable=True)
    photo_url = Column(Text, nullable=True)

    # Bewoner app input fields
    heating_same_as_water = Column(String(255), nullable=True)
    tap_water_generator = Column(String(255), nullable=True)
    tap_water_device = Column(String(255), nullable=True)
    tap_water_location = Column(String(255), nullable=True)
    tap_water_custom_location = Column(String(255), nullable=True)

    # Relationships
    audit = relationship("Audit", back_populates="tapwater")

class Koeling(Base):
    __tablename__ = "koeling"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), nullable=False)
    installation_id = Column(String(36), nullable=False, default=generate_uuid, index=True)
    systeem = Column(String(255), nullable=True)
    merk_type = Column(String(255), nullable=True)
    specs_bcrg = Column(String(255), nullable=True)
    type_installatie = Column(String(255), nullable=True)
    expansie = Column(String(255), nullable=True)
    code = Column(String(255), nullable=True)
    distributiemedium = Column(String(255), nullable=True)
    water_temp = Column(String(255), nullable=True)
    afgiftesysteem = Column(String(255), nullable=True)
    regeling = Column(String(255), nullable=True)
    identieke_systemen = Column(String(255), nullable=True)
    generators_count = Column(String(255), nullable=True)
    main_circulation_pump = Column(String(255), nullable=True)
    type_toestel = Column(String(255), nullable=True)
    field_flags = Column(Text, nullable=True)
    photo_url = Column(Text, nullable=True)

    # Bewoner app input fields
    active_cooling = Column(String(255), nullable=True)
    cooling_locations = Column(Text, nullable=True)
    other_cooling_room = Column(String(255), nullable=True)
    cooling_generator_type = Column(String(255), nullable=True)
    cooling_emission_system = Column(String(255), nullable=True)

    # Relationships
    audit = relationship("Audit", back_populates="koeling")

class Zonnepanelen(Base):
    __tablename__ = "zonnepanelen"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), nullable=False)
    installation_id = Column(String(36), nullable=False, default=generate_uuid, index=True)
    systeem = Column(String(255), nullable=True)
    merk_type = Column(String(255), nullable=True)
    specs_bcrg = Column(String(255), nullable=True)
    aantal = Column(String(255), nullable=True)
    hellingshook = Column(String(255), nullable=True)
    code = Column(String(255), nullable=True)
    opp_per_panelen = Column(String(255), nullable=True)
    wattpiekvermogen = Column(String(255), nullable=True)
    bouwintegratie = Column(String(255), nullable=True)
    identieke_systemen = Column(String(255), nullable=True)
    type_toestel = Column(String(255), nullable=True)
    orientatie = Column(String(255), nullable=True)
    field_flags = Column(Text, nullable=True)
    photo_url = Column(Text, nullable=True)

    # Bewoner app input fields
    solar_panels = Column(String(255), nullable=True)
    solar_panel_count = Column(String(255), nullable=True)
    solar_tilt_angle = Column(String(255), nullable=True)
    solar_integration = Column(String(255), nullable=True)

    # Relationships
    audit = relationship("Audit", back_populates="zonnepanelen")

class AuditAssignment(Base):
    __tablename__ = "audit_assignments"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), nullable=False)
    assigned_by = Column(String(36), ForeignKey("users.id"), nullable=False)
    assigned_to = Column(String(36), ForeignKey("users.id"), nullable=False)
    role_type = Column(String(50), nullable=False)  # INSPECTOR, BID_INTERN
    assigned_at = Column(DateTime, default=datetime.utcnow, nullable=False)

class AuditReview(Base):
    __tablename__ = "audit_reviews"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), nullable=False)
    reviewer_id = Column(String(36), ForeignKey("users.id"), nullable=False)
    comments = Column(Text, nullable=True)
    status = Column(String(50), nullable=False)  # APPROVED, REJECTED
    reviewed_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    audit = relationship("Audit", back_populates="reviews")

class EnergyIndexResult(Base):
    __tablename__ = "energy_index_results"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), unique=True, nullable=False)
    energy_label = Column(String(10), nullable=False)
    energy_index = Column(String(50), nullable=False)
    certificate_id = Column(String(100), unique=True, nullable=False)
    pdf_report_url = Column(String(500), nullable=True)
    registered_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    registered_by = Column(String(36), ForeignKey("users.id"), nullable=False)

    # Relationships
    audit = relationship("Audit", back_populates="energy_index_results")

class FloorPlan(Base):
    __tablename__ = "floor_plans"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_type = Column(String(100), nullable=True)
    file_size = Column(Integer, nullable=True)
    file_url = Column(String(500), nullable=False)
    uploaded_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    audit = relationship("Audit", back_populates="floor_plans")

class AuditRoom(Base):
    __tablename__ = "audit_rooms"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), nullable=False)
    floor_key = Column(String(50), nullable=False)
    room_name = Column(String(100), nullable=False)
    is_custom = Column(Integer, default=0)

    # Relationships
    audit = relationship("Audit", back_populates="rooms")

class AuditPhoto(Base):
    __tablename__ = "audit_photos"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), nullable=False)
    constructie_id = Column(String(36), ForeignKey("constructies.id"), nullable=True)
    scope = Column(String(50), nullable=True)
    room_id = Column(String(50), nullable=True)
    category = Column(String(50), nullable=True)
    file_name = Column(String(255), nullable=True)
    file_type = Column(String(100), nullable=True)
    file_size = Column(Integer, nullable=True)
    file_url = Column(Text, nullable=False)
    uploaded_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Bewoner app photo columns
    audit_short_id = Column(String(6), nullable=True)
    subcategory = Column(String(100), nullable=True)
    floor_key = Column(String(50), nullable=True)

    # Relationships
    audit = relationship("Audit", back_populates="photos")


class RoomComponentLink(Base):
    __tablename__ = "room_component_links"

    room_type_id = Column(String(36), ForeignKey("room_types.id", ondelete="CASCADE"), primary_key=True)
    component_id = Column(String(36), ForeignKey("room_components.id", ondelete="CASCADE"), primary_key=True)


class RoomType(Base):
    __tablename__ = "room_types"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(100), nullable=False)
    code = Column(String(100), nullable=False, unique=True)

    components = relationship("RoomComponent", secondary="room_component_links", back_populates="rooms")


class RoomComponent(Base):
    __tablename__ = "room_components"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(100), nullable=False)
    code = Column(String(100), nullable=False, unique=True)

    rooms = relationship("RoomType", secondary="room_component_links", back_populates="components")


class VerwarmingLibrary(Base):
    __tablename__ = "verwarming_library"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False)
    systeem = Column(String(255), nullable=True)
    merk = Column(String(255), nullable=True)
    type = Column(String(255), nullable=True)
    
    # Specific attributes
    verwarm_specs_bcrg = Column(String(255), nullable=True)
    verwarm_type_opwekker = Column(String(255), nullable=True)
    verwarm_distributiemedium = Column(String(255), nullable=True)
    verwarm_water_temp = Column(String(255), nullable=True)
    verwarm_afgiftesysteem = Column(String(255), nullable=True)
    verwarm_regeling = Column(String(255), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class VentilatieLibrary(Base):
    __tablename__ = "ventilatie_library"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False)
    systeem = Column(String(255), nullable=True)
    merk = Column(String(255), nullable=True)
    type = Column(String(255), nullable=True)

    # Specific attributes
    vent_specs_bcrg = Column(String(255), nullable=True)
    vent_ventilatiesysteem = Column(String(255), nullable=True)
    vent_subsysteem = Column(String(255), nullable=True)
    vent_luchtdichtheid = Column(String(255), nullable=True)
    vent_ventilatoren = Column(String(255), nullable=True)
    vent_type_ventilator = Column(String(255), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class TapwaterLibrary(Base):
    __tablename__ = "tapwater_library"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False)
    systeem = Column(String(255), nullable=True)
    merk = Column(String(255), nullable=True)
    type = Column(String(255), nullable=True)

    # Specific attributes
    tap_specs_bcrg = Column(String(255), nullable=True)
    tap_type_installatie = Column(String(255), nullable=True)
    tap_type_opwekker = Column(String(255), nullable=True)
    tap_afgifte_keuken = Column(String(255), nullable=True)
    tap_afgifte_badkamer = Column(String(255), nullable=True)
    tap_circulatieleiding = Column(String(255), nullable=True)
    tap_dwtw = Column(String(255), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class KoelingLibrary(Base):
    __tablename__ = "koeling_library"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False)
    systeem = Column(String(255), nullable=True)
    merk = Column(String(255), nullable=True)
    type = Column(String(255), nullable=True)

    # Specific attributes
    koel_specs_bcrg = Column(String(255), nullable=True)
    koel_type_installatie = Column(String(255), nullable=True)
    koel_expansie = Column(String(255), nullable=True)
    koel_distributiemedium = Column(String(255), nullable=True)
    koel_water_temp = Column(String(255), nullable=True)
    koel_afgiftesysteem = Column(String(255), nullable=True)
    koel_regeling = Column(String(255), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)


class ZonnepanelenLibrary(Base):
    __tablename__ = "zonnepanelen_library"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    name = Column(String(255), nullable=False)
    systeem = Column(String(255), nullable=True)
    merk = Column(String(255), nullable=True)
    type = Column(String(255), nullable=True)

    # Specific attributes
    zon_specs_bcrg = Column(String(255), nullable=True)
    zon_opp_per_panelen = Column(String(255), nullable=True)
    zon_wattpiekvermogen = Column(String(255), nullable=True)
    zon_bouwintegratie = Column(String(255), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

class BouwkundigRow(Base):
    __tablename__ = "bouwkundig_rows"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), nullable=False)
    constructie_id = Column(String(36), nullable=True)
    type = Column(String(50), nullable=True)
    naam = Column(String(255), nullable=True)
    gevel = Column(String(100), nullable=True)
    orientation = Column(String(50), nullable=True)
    grenst_aan = Column(String(100), nullable=True)
    breedte = Column(String(50), nullable=True)
    hoogte = Column(String(50), nullable=True)
    oppervlakte = Column(String(50), nullable=True)
    hellingshoek = Column(String(50), nullable=True)
    perimeter = Column(String(50), nullable=True)
    invoer = Column(String(100), nullable=True)
    rc = Column(String(50), nullable=True)
    kozijn_area = Column(String(50), nullable=True)
    kozijn_ids = Column(Text, nullable=True)
    field_flags = Column(Text, nullable=True)

    audit = relationship("Audit", back_populates="bouwkundig_rows")

class KozijnenLibrary(Base):
    __tablename__ = "kozijnen_library"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), nullable=False)
    naam = Column(String(100), nullable=True)
    width = Column(String(50), nullable=True)
    height = Column(String(50), nullable=True)
    area = Column(String(50), nullable=True)
    constructie = Column(String(255), nullable=True)

    audit = relationship("Audit", back_populates="kozijnen_library")

class OverstekRow(Base):
    __tablename__ = "overstek_rows"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    audit_id = Column(String(36), ForeignKey("audits.id"), nullable=False)
    folder = Column(String(100), nullable=True)
    revit = Column(String(100), nullable=True)
    type = Column(String(50), nullable=True)
    kozijn_id = Column(String(36), nullable=True)
    constructie_id = Column(String(36), nullable=True)
    kozijn_area = Column(String(50), nullable=True)
    gevel = Column(String(100), nullable=True)
    hbdiff = Column(String(50), nullable=True)
    hbdist = Column(String(50), nullable=True)
    hb = Column(String(50), nullable=True)
    bbaf = Column(String(50), nullable=True)
    bbbr = Column(String(50), nullable=True)
    bb = Column(String(50), nullable=True)
    hodiff = Column(String(50), nullable=True)
    hodist = Column(String(50), nullable=True)
    ho = Column(String(50), nullable=True)
    conclusion = Column(String(100), nullable=True)
    zonwering = Column(String(100), nullable=True)
    field_flags = Column(Text, nullable=True)

    audit = relationship("Audit", back_populates="overstek_rows")


