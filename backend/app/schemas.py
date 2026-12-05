from pydantic import BaseModel, EmailStr, ConfigDict
from typing import Optional, List, Dict, Any
from datetime import datetime

# --- Token Schemas ---
class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    email: str

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None


# --- User Schemas ---
class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None
    phone_number: Optional[str] = None
    role: str = "CLIENT"
    profile_picture: Optional[str] = None
    address: Optional[str] = None
    straatnaam: Optional[str] = None
    house_number: Optional[str] = None
    toev: Optional[str] = None
    postcode: Optional[str] = None
    woonplaats: Optional[str] = None
    company_name: Optional[str] = None
    company_address: Optional[str] = None
    company_postcode: Optional[str] = None
    company_city: Optional[str] = None
    profile_change_request: Optional[str] = None

class UserCreate(UserBase):
    password: str

class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    password: Optional[str] = None
    full_name: Optional[str] = None
    phone_number: Optional[str] = None
    role: Optional[str] = None
    profile_picture: Optional[str] = None
    address: Optional[str] = None
    straatnaam: Optional[str] = None
    house_number: Optional[str] = None
    toev: Optional[str] = None
    postcode: Optional[str] = None
    woonplaats: Optional[str] = None
    company_name: Optional[str] = None
    company_address: Optional[str] = None
    company_postcode: Optional[str] = None
    company_city: Optional[str] = None
    profile_change_request: Optional[str] = None

class UserResponse(UserBase):
    id: str
    created_at: datetime
    updated_at: datetime
    active_role: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

class SwitchRoleRequest(BaseModel):
    role: str

class ForgotPasswordRequest(BaseModel):
    email: EmailStr

class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str


class UserRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    phone_number: str
    address: str


# --- Client Schemas ---
class ClientBase(BaseModel):
    full_name: str
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    straatnaam: Optional[str] = None
    house_number: Optional[str] = None
    toev: Optional[str] = None
    postcode: Optional[str] = None
    woonplaats: Optional[str] = None
    company_name: Optional[str] = None
    advisor_name: Optional[str] = None
    certificaathouder: Optional[str] = None
    profile_change_request: Optional[str] = None

class ClientCreate(ClientBase):
    user_id: Optional[str] = None

class ClientUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    straatnaam: Optional[str] = None
    house_number: Optional[str] = None
    toev: Optional[str] = None
    postcode: Optional[str] = None
    woonplaats: Optional[str] = None
    company_name: Optional[str] = None
    advisor_name: Optional[str] = None
    certificaathouder: Optional[str] = None
    user_id: Optional[str] = None
    profile_change_request: Optional[str] = None

class ClientResponse(ClientBase):
    id: str
    user_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Building Details Schemas ---
class BuildingDetailsBase(BaseModel):
    adres: str
    postcode: str
    plaats: str
    wijk: Optional[str] = None
    neighborhood: Optional[str] = None
    gemeent: Optional[str] = None
    technisch_complex: Optional[str] = None
    financieel_complex: Optional[str] = None
    bouwfase: str = "Bestaande bouw"
    opname: str = "Basisopname"
    svb_status: Optional[str] = None
    bron: str = "BAG"
    gebouwtype: str = "Woonhuis"
    subtype: str = "Eengezinswoning"
    ligging: Optional[str] = None
    daktype: str = "Zadeldak"
    gebouwhoogte: Optional[str] = None
    gbo_ts: Optional[str] = None
    leitungdoorvoeren: Optional[str] = None
    aantal: Optional[int] = None
    aantal_avr: Optional[int] = None
    renovation_status: Optional[str] = None
    renovation_year: Optional[str] = None
    bouwjaar: Optional[str] = None
    pand_id: Optional[str] = None
    vbo_id: Optional[str] = None
    start_floor: Optional[int] = None
    number_of_floors: Optional[int] = None
    basement: Optional[str] = "Nee"
    crawling_space: Optional[str] = "Nee"
    has_floor_plans: Optional[str] = "Nee"
    floorplan_questions: Optional[str] = None
    vloeren_type: Optional[str] = "Light"
    wanden_type: Optional[str] = "Light"
    field_flags: Optional[str] = None
    streetview_url: Optional[str] = None
    latitude: Optional[str] = None
    longitude: Optional[str] = None
    sv_heading: Optional[str] = None
    sv_pitch: Optional[str] = None
    sv_zoom: Optional[str] = None

class BuildingDetailsUpdate(BaseModel):
    adres: Optional[str] = None
    postcode: Optional[str] = None
    plaats: Optional[str] = None
    wijk: Optional[str] = None
    neighborhood: Optional[str] = None
    gemeent: Optional[str] = None
    technisch_complex: Optional[str] = None
    financieel_complex: Optional[str] = None
    bouwfase: Optional[str] = None
    opname: Optional[str] = None
    svb_status: Optional[str] = None
    bron: Optional[str] = None
    gebouwtype: Optional[str] = None
    subtype: Optional[str] = None
    ligging: Optional[str] = None
    daktype: Optional[str] = None
    gebouwhoogte: Optional[str] = None
    gbo_ts: Optional[str] = None
    leitungdoorvoeren: Optional[str] = None
    aantal: Optional[int] = None
    aantal_avr: Optional[int] = None
    renovation_status: Optional[str] = None
    renovation_year: Optional[str] = None
    bouwjaar: Optional[str] = None
    pand_id: Optional[str] = None
    vbo_id: Optional[str] = None
    start_floor: Optional[int] = None
    number_of_floors: Optional[int] = None
    basement: Optional[str] = None
    crawling_space: Optional[str] = None
    has_floor_plans: Optional[str] = None
    floorplan_questions: Optional[str] = None
    floor_plan_filename: Optional[str] = None
    floor_plan_size: Optional[str] = None
    vloeren_type: Optional[str] = None
    wanden_type: Optional[str] = None
    field_flags: Optional[str] = None
    streetview_url: Optional[str] = None
    latitude: Optional[str] = None
    longitude: Optional[str] = None
    sv_heading: Optional[str] = None
    sv_pitch: Optional[str] = None
    sv_zoom: Optional[str] = None

class BuildingDetailsResponse(BuildingDetailsBase):
    audit_id: str
    model_config = ConfigDict(from_attributes=True)

class BuildingDetailsLevelResponse(BaseModel):
    audit_id: str
    adres: Optional[str] = None
    postcode: Optional[str] = None
    plaats: Optional[str] = None
    wijk: Optional[str] = None
    neighborhood: Optional[str] = None
    gemeent: Optional[str] = None
    technisch_complex: Optional[str] = None
    financieel_complex: Optional[str] = None
    bouwfase: Optional[str] = None
    opname: Optional[str] = None
    svb_status: Optional[str] = None
    bron: Optional[str] = None
    gebouwtype: Optional[str] = None
    subtype: Optional[str] = None
    ligging: Optional[str] = None
    daktype: Optional[str] = None
    gebouwhoogte: Optional[str] = None
    gbo_ts: Optional[str] = None
    leitungdoorvoeren: Optional[str] = None
    aantal: Optional[int] = None
    aantal_avr: Optional[int] = None
    renovation_status: Optional[str] = None
    renovation_year: Optional[str] = None
    bouwjaar: Optional[str] = None
    pand_id: Optional[str] = None
    vbo_id: Optional[str] = None
    start_floor: Optional[int] = None
    number_of_floors: Optional[int] = None
    basement: Optional[str] = None
    crawling_space: Optional[str] = None
    has_floor_plans: Optional[str] = None
    floorplan_questions: Optional[str] = None
    floor_plan_filename: Optional[str] = None
    floor_plan_size: Optional[str] = None
    vloeren_type: Optional[str] = None
    wanden_type: Optional[str] = None
    field_flags: Optional[str] = None
    streetview_url: Optional[str] = None
    latitude: Optional[str] = None
    longitude: Optional[str] = None
    sv_heading: Optional[str] = None
    sv_pitch: Optional[str] = None
    sv_zoom: Optional[str] = None
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class MultiLevelBuildingDetailsResponse(BaseModel):
    master: Optional[BuildingDetailsLevelResponse] = None
    owner: Optional[BuildingDetailsLevelResponse] = None
    inspector: Optional[BuildingDetailsLevelResponse] = None
    intern: Optional[BuildingDetailsLevelResponse] = None
    backoffice: Optional[BuildingDetailsLevelResponse] = None

class BuildingDetailsChangeLogResponse(BaseModel):
    id: str
    audit_id: str
    level: str
    field_name: str
    old_value: Optional[str] = None
    new_value: Optional[str] = None
    changed_by_user_id: Optional[str] = None
    changed_by_role: Optional[str] = None
    timestamp: datetime
    changed_by_name: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)



# --- Constructie (Structural) Schemas ---
class ConstructieBase(BaseModel):
    type: str
    naam: str
    invoer: Optional[str] = None
    isolatie: Optional[str] = None
    dikte: Optional[str] = None
    rc: Optional[str] = None
    u_waarde: Optional[str] = None
    dak_type: Optional[str] = None
    orientation: Optional[str] = None
    kozijn: Optional[str] = None
    glas: Optional[str] = None
    merk: Optional[str] = None
    bouwjaar: Optional[str] = None
    oppervlakte: Optional[str] = None
    perimeter: Optional[str] = None
    hellingshoek: Optional[int] = None
    grenst_aan: Optional[str] = None
    photo_url: Optional[str] = None
    photo_tag: Optional[str] = None
    u_niet: Optional[str] = None
    u_gren: Optional[str] = None
    g_value: Optional[str] = None
    field_flags: Optional[str] = None

class ConstructieCreate(ConstructieBase):
    id: Optional[str] = None

class ConstructieUpdate(BaseModel):
    type: Optional[str] = None
    naam: Optional[str] = None
    invoer: Optional[str] = None
    isolatie: Optional[str] = None
    dikte: Optional[str] = None
    rc: Optional[str] = None
    u_waarde: Optional[str] = None
    dak_type: Optional[str] = None
    orientation: Optional[str] = None
    kozijn: Optional[str] = None
    glas: Optional[str] = None
    merk: Optional[str] = None
    bouwjaar: Optional[str] = None
    oppervlakte: Optional[str] = None
    perimeter: Optional[str] = None
    hellingshoek: Optional[int] = None
    grenst_aan: Optional[str] = None
    photo_url: Optional[str] = None
    photo_tag: Optional[str] = None
    u_niet: Optional[str] = None
    u_gren: Optional[str] = None
    g_value: Optional[str] = None

class ConstructieResponse(ConstructieBase):
    id: str
    audit_id: str
    model_config = ConfigDict(from_attributes=True)


# --- Kozijn (Windows/Doors Framing) Schemas ---
class KozijnBase(BaseModel):
    gevel: str
    naam: str
    width: Optional[str] = None
    height: Optional[str] = None
    area: Optional[str] = None
    constructie_id: Optional[str] = None
    field_flags: Optional[str] = None
    photo_url: Optional[str] = None

class KozijnCreate(KozijnBase):
    id: Optional[str] = None

class KozijnUpdate(BaseModel):
    gevel: Optional[str] = None
    naam: Optional[str] = None
    width: Optional[str] = None
    height: Optional[str] = None
    area: Optional[str] = None
    constructie_id: Optional[str] = None
    field_flags: Optional[str] = None
    photo_url: Optional[str] = None

class KozijnResponse(KozijnBase):
    id: str
    audit_id: str
    model_config = ConfigDict(from_attributes=True)


# --- Verwarming Schemas ---
class VerwarmingBase(BaseModel):
    id: Optional[str] = None
    systeem: Optional[str] = None
    merk_type: Optional[str] = None
    specs_bcrg: Optional[str] = None
    type_opwekker: Optional[str] = None
    type_toestel: Optional[str] = None
    distributiemedium: Optional[str] = None
    water_temp: Optional[str] = None
    afgiftesysteem: Optional[str] = None
    code: Optional[str] = None
    regeling: Optional[str] = None
    identieke_systemen: Optional[str] = None
    distributietype: Optional[str] = None
    hr_klasse: Optional[str] = None
    power: Optional[str] = None
    waterzijdig_ingeregeld: Optional[str] = None
    field_flags: Optional[str] = None
    photo_url: Optional[str] = None
    installation_id: Optional[str] = None
    
    # Bewoner app fields
    heating_system_type: Optional[str] = None
    heating_location: Optional[str] = None
    other_heating_location: Optional[str] = None

class VerwarmingCreate(VerwarmingBase):
    pass

class VerwarmingUpdate(VerwarmingBase):
    pass

class VerwarmingResponse(VerwarmingBase):
    id: str
    audit_id: str
    model_config = ConfigDict(from_attributes=True)


# --- Ventilatie Schemas ---
class VentilatieBase(BaseModel):
    id: Optional[str] = None
    systeem: Optional[str] = None
    merk_type: Optional[str] = None
    specs_bcrg: Optional[str] = None
    ventilatiesysteem: Optional[str] = None
    subsysteem: Optional[str] = None
    luchtdichtheid: Optional[str] = None
    ventilatoren: Optional[str] = None
    flow_rate: Optional[str] = None
    type_ventilator: Optional[str] = None
    code: Optional[str] = None
    demand_control: Optional[str] = None
    identieke_systemen: Optional[str] = None
    hr_efficiency: Optional[str] = None
    nom_power: Optional[str] = None
    motor_type: Optional[str] = None
    fabrication: Optional[str] = None
    bypass: Optional[str] = None
    type_toestel: Optional[str] = None
    field_flags: Optional[str] = None
    photo_url: Optional[str] = None
    installation_id: Optional[str] = None

    # Bewoner app fields
    ventilation_type: Optional[str] = None
    ventilation_co2: Optional[str] = None
    ventilatie_sensor_locations: Optional[str] = None
    other_ventilatie_text: Optional[str] = None

class VentilatieCreate(VentilatieBase):
    pass

class VentilatieUpdate(VentilatieBase):
    pass

class VentilatieResponse(VentilatieBase):
    id: str
    audit_id: str
    model_config = ConfigDict(from_attributes=True)


# --- Tapwater Schemas ---
class TapwaterBase(BaseModel):
    id: Optional[str] = None
    systeem: Optional[str] = None
    merk_type: Optional[str] = None
    specs_bcrg: Optional[str] = None
    type_installatie: Optional[str] = None
    type_opwekker: Optional[str] = None
    type_toestel: Optional[str] = None
    code: Optional[str] = None
    afgiftde_keuken: Optional[str] = None
    afgifte_keuken: Optional[str] = None
    afgifte_badkamer: Optional[str] = None
    circulatieleiding: Optional[str] = None
    dwtw: Optional[str] = None
    identieke_systemen: Optional[str] = None
    field_flags: Optional[str] = None
    photo_url: Optional[str] = None
    installation_id: Optional[str] = None

    # Bewoner app fields
    heating_same_as_water: Optional[str] = None
    tap_water_generator: Optional[str] = None
    tap_water_device: Optional[str] = None
    tap_water_location: Optional[str] = None
    tap_water_custom_location: Optional[str] = None

class TapwaterCreate(TapwaterBase):
    pass

class TapwaterUpdate(TapwaterBase):
    pass

class TapwaterResponse(TapwaterBase):
    id: str
    audit_id: str
    model_config = ConfigDict(from_attributes=True)


# --- Koeling Schemas ---
class KoelingBase(BaseModel):
    id: Optional[str] = None
    systeem: Optional[str] = None
    merk_type: Optional[str] = None
    specs_bcrg: Optional[str] = None
    type_installatie: Optional[str] = None
    expansie: Optional[str] = None
    code: Optional[str] = None
    distributiemedium: Optional[str] = None
    water_temp: Optional[str] = None
    afgiftesysteem: Optional[str] = None
    regeling: Optional[str] = None
    identieke_systemen: Optional[str] = None
    generators_count: Optional[str] = None
    main_circulation_pump: Optional[str] = None
    type_toestel: Optional[str] = None
    field_flags: Optional[str] = None
    photo_url: Optional[str] = None
    installation_id: Optional[str] = None

    # Bewoner app fields
    active_cooling: Optional[str] = None
    cooling_locations: Optional[str] = None
    other_cooling_room: Optional[str] = None
    cooling_generator_type: Optional[str] = None
    cooling_emission_system: Optional[str] = None

class KoelingCreate(KoelingBase):
    pass

class KoelingUpdate(KoelingBase):
    pass

class KoelingResponse(KoelingBase):
    id: str
    audit_id: str
    model_config = ConfigDict(from_attributes=True)


# --- Zonnepanelen Schemas ---
class ZonnepanelenBase(BaseModel):
    id: Optional[str] = None
    installation_id: Optional[str] = None
    systeem: Optional[str] = None
    merk_type: Optional[str] = None
    specs_bcrg: Optional[str] = None
    aantal: Optional[str] = None
    hellingshook: Optional[str] = None
    code: Optional[str] = None
    opp_per_panelen: Optional[str] = None
    wattpiekvermogen: Optional[str] = None
    bouwintegratie: Optional[str] = None
    identieke_systemen: Optional[str] = None
    type_toestel: Optional[str] = None
    orientatie: Optional[str] = None
    field_flags: Optional[str] = None
    photo_url: Optional[str] = None

    # Bewoner app fields
    solar_panels: Optional[str] = None
    solar_panel_count: Optional[str] = None
    solar_tilt_angle: Optional[str] = None
    solar_integration: Optional[str] = None

class ZonnepanelenCreate(ZonnepanelenBase):
    pass

class ZonnepanelenUpdate(ZonnepanelenBase):
    pass

class ZonnepanelenResponse(ZonnepanelenBase):
    id: str
    audit_id: str
    model_config = ConfigDict(from_attributes=True)


# --- Audit Reviews Schemas ---
class AuditReviewBase(BaseModel):
    comments: Optional[str] = None
    status: str

class AuditReviewCreate(AuditReviewBase):
    pass

class AuditReviewResponse(AuditReviewBase):
    id: str
    audit_id: str
    reviewer_id: str
    reviewed_at: datetime
    model_config = ConfigDict(from_attributes=True)


# --- Energy Index Certification Schemas ---
class EnergyIndexResultResponse(BaseModel):
    id: str
    audit_id: str
    energy_label: str
    energy_index: str
    certificate_id: str
    pdf_report_url: Optional[str] = None
    registered_at: datetime
    registered_by: str
    model_config = ConfigDict(from_attributes=True)


# --- Audit Assignment Schemas ---
class AuditAssignmentResponse(BaseModel):
    id: str
    audit_id: str
    assigned_by: str
    assigned_to: str
    role_type: str
    assigned_at: datetime
    model_config = ConfigDict(from_attributes=True)


# --- Audit Schemas ---
class AuditBase(BaseModel):
    client_id: str
    inspector_id: Optional[str] = None
    bid_intern_id: Optional[str] = None
    status: str = "DRAFT"
    inspection_date: Optional[datetime] = None

class AuditCreate(AuditBase):
    pass

class AuditUpdate(BaseModel):
    client_id: Optional[str] = None
    inspector_id: Optional[str] = None
    bid_intern_id: Optional[str] = None
    status: Optional[str] = None
    inspection_date: Optional[datetime] = None

class AuditPhotoResponse(BaseModel):
    id: str
    audit_id: str
    audit_short_id: Optional[str] = None
    constructie_id: Optional[str] = None
    scope: Optional[str] = None
    room_id: Optional[str] = None
    category: Optional[str] = None
    subcategory: Optional[str] = None
    floor_key: Optional[str] = None
    file_name: Optional[str] = None
    file_type: Optional[str] = None
    file_size: Optional[int] = None
    file_url: str
    uploaded_at: datetime
    model_config = ConfigDict(from_attributes=True)

class AuditRoomResponse(BaseModel):
    id: str
    audit_id: str
    floor_key: str
    room_name: str
    is_custom: int

    model_config = ConfigDict(from_attributes=True)

class AuditResponse(AuditBase):
    id: str
    short_id: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    building_details: Optional[BuildingDetailsResponse] = None
    client: Optional[ClientResponse] = None
    inspector: Optional[UserResponse] = None
    rooms: List[AuditRoomResponse] = []
    model_config = ConfigDict(from_attributes=True)

# --- Bewoner app insulation & house design inputs ---
class InsulationSpecInput(BaseModel):
    material: Optional[str] = None
    customMaterial: Optional[str] = None
    thickness: Optional[str] = None
    yearBuilt: Optional[str] = None
    brandAndType: Optional[str] = None

class InsulationSaveRequest(BaseModel):
    insulationSpecs: Dict[str, InsulationSpecInput]
    doorIsolated: Optional[bool] = None
    hasNewInsulation: Optional[bool] = None
    selectedCategories: List[str] = []

class HouseDesignSaveRequest(BaseModel):
    selectedRooms: Optional[Dict[str, List[str]]] = None
    customRooms: Optional[Dict[str, List[str]]] = None
    selectedCustomRooms: Optional[Dict[str, List[str]]] = None
    suppressedStandardRooms: Optional[Dict[str, List[str]]] = None
    startFloorKey: Optional[str] = None
    numberOfFloors: Optional[int] = None
    hasKelder: Optional[bool] = None
    hasFloorPlans: Optional[bool] = None

# --- Geometry/Overstek Schemas ---
class BouwkundigRowBase(BaseModel):
    id: Optional[str] = None
    constructie_id: Optional[str] = None
    type: Optional[str] = None
    naam: Optional[str] = None
    gevel: Optional[str] = None
    orientation: Optional[str] = None
    grenst_aan: Optional[str] = None
    breedte: Optional[str] = None
    hoogte: Optional[str] = None
    oppervlakte: Optional[str] = None
    hellingshoek: Optional[str] = None
    perimeter: Optional[str] = None
    invoer: Optional[str] = None
    rc: Optional[str] = None
    kozijn_area: Optional[str] = None
    kozijn_ids: Optional[str] = None
    field_flags: Optional[str] = None

class BouwkundigRowCreate(BouwkundigRowBase):
    pass

class BouwkundigRowResponse(BouwkundigRowBase):
    id: str
    audit_id: str
    model_config = ConfigDict(from_attributes=True)

class KozijnenLibraryBase(BaseModel):
    id: Optional[str] = None
    naam: Optional[str] = None
    width: Optional[str] = None
    height: Optional[str] = None
    area: Optional[str] = None
    constructie: Optional[str] = None

class KozijnenLibraryCreate(KozijnenLibraryBase):
    pass

class KozijnenLibraryResponse(KozijnenLibraryBase):
    id: str
    audit_id: str
    model_config = ConfigDict(from_attributes=True)

class OverstekRowBase(BaseModel):
    id: Optional[str] = None
    folder: Optional[str] = None
    revit: Optional[str] = None
    type: Optional[str] = None
    kozijn_id: Optional[str] = None
    constructie_id: Optional[str] = None
    kozijn_area: Optional[str] = None
    gevel: Optional[str] = None
    hbdiff: Optional[str] = None
    hbdist: Optional[str] = None
    hb: Optional[str] = None
    bbaf: Optional[str] = None
    bbbr: Optional[str] = None
    bb: Optional[str] = None
    hodiff: Optional[str] = None
    hodist: Optional[str] = None
    ho: Optional[str] = None
    conclusion: Optional[str] = None
    zonwering: Optional[str] = None
    field_flags: Optional[str] = None

class OverstekRowCreate(OverstekRowBase):
    pass

class OverstekRowResponse(OverstekRowBase):
    id: str
    audit_id: str
    model_config = ConfigDict(from_attributes=True)

# --- Full Audit Details Schemas ---
class FullAuditResponse(BaseModel):
    id: str
    short_id: Optional[str] = None
    client_id: str
    inspector_id: Optional[str] = None
    bid_intern_id: Optional[str] = None
    status: str
    inspection_date: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    building_details: Optional[BuildingDetailsResponse] = None
    building_details_master: Optional[BuildingDetailsLevelResponse] = None
    building_details_owner: Optional[BuildingDetailsLevelResponse] = None
    building_details_inspector: Optional[BuildingDetailsLevelResponse] = None
    building_details_backoffice: Optional[BuildingDetailsLevelResponse] = None
    client: Optional[ClientResponse] = None
    inspector: Optional[UserResponse] = None
    bid_intern: Optional[UserResponse] = None
    constructies: List[ConstructieResponse] = []
    kozijnen: List[KozijnResponse] = []
    verwarming: List[VerwarmingResponse] = []
    ventilatie: List[VentilatieResponse] = []
    tapwater: List[TapwaterResponse] = []
    koeling: List[KoelingResponse] = []
    zonnepanelen: List[ZonnepanelenResponse] = []
    rooms: List[AuditRoomResponse] = []
    photos: List[AuditPhotoResponse] = []
    bouwkundig_rows: List[BouwkundigRowResponse] = []
    kozijnen_library: List[KozijnenLibraryResponse] = []
    overstek_rows: List[OverstekRowResponse] = []
    
    # Bewoner inputs mapped back
    insulation: Optional[InsulationSaveRequest] = None
    house_design: Optional[HouseDesignSaveRequest] = None
    owner_insulation: Optional[Any] = None
    owner_installations: Optional[Any] = None

    model_config = ConfigDict(from_attributes=True)

class FullAuditSaveRequest(BaseModel):
    building_details: Optional[BuildingDetailsUpdate] = None
    client: Optional[ClientUpdate] = None
    inspector: Optional[UserUpdate] = None
    bid_intern: Optional[UserUpdate] = None
    constructies: Optional[List[ConstructieCreate]] = None
    kozijnen: Optional[List[KozijnCreate]] = None
    verwarming: Optional[List[VerwarmingBase]] = None
    ventilatie: Optional[List[VentilatieBase]] = None
    tapwater: Optional[List[TapwaterBase]] = None
    koeling: Optional[List[KoelingBase]] = None
    zonnepanelen: Optional[List[ZonnepanelenBase]] = None
    bouwkundig_rows: Optional[List[BouwkundigRowCreate]] = None
    kozijnen_library: Optional[List[KozijnenLibraryCreate]] = None
    overstek_rows: Optional[List[OverstekRowCreate]] = None
    inspection_date: Optional[datetime] = None
    
    # Bewoner inputs
    insulation: Optional[InsulationSaveRequest] = None
    house_design: Optional[HouseDesignSaveRequest] = None
    owner_insulation: Optional[Any] = None
    owner_installations: Optional[Any] = None


# --- Role Schemas ---
class RoleBase(BaseModel):
    name: str
    description: Optional[str] = None

class RoleCreate(RoleBase):
    pass

class RoleUpdate(BaseModel):
    description: Optional[str] = None

class RoleResponse(RoleBase):
    id: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Verwarming Library Schemas ---
class VerwarmingLibraryBase(BaseModel):
    name: str
    systeem: Optional[str] = None
    merk: Optional[str] = None
    type: Optional[str] = None
    verwarm_specs_bcrg: Optional[str] = None
    verwarm_type_opwekker: Optional[str] = None
    verwarm_distributiemedium: Optional[str] = None
    verwarm_water_temp: Optional[str] = None
    verwarm_afgiftesysteem: Optional[str] = None
    verwarm_regeling: Optional[str] = None

class VerwarmingLibraryCreate(VerwarmingLibraryBase):
    pass

class VerwarmingLibraryUpdate(BaseModel):
    name: Optional[str] = None
    systeem: Optional[str] = None
    merk: Optional[str] = None
    type: Optional[str] = None
    verwarm_specs_bcrg: Optional[str] = None
    verwarm_type_opwekker: Optional[str] = None
    verwarm_distributiemedium: Optional[str] = None
    verwarm_water_temp: Optional[str] = None
    verwarm_afgiftesysteem: Optional[str] = None
    verwarm_regeling: Optional[str] = None

class VerwarmingLibraryResponse(VerwarmingLibraryBase):
    id: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Ventilatie Library Schemas ---
class VentilatieLibraryBase(BaseModel):
    name: str
    systeem: Optional[str] = None
    merk: Optional[str] = None
    type: Optional[str] = None
    vent_specs_bcrg: Optional[str] = None
    vent_ventilatiesysteem: Optional[str] = None
    vent_subsysteem: Optional[str] = None
    vent_luchtdichtheid: Optional[str] = None
    vent_ventilatoren: Optional[str] = None
    vent_type_ventilator: Optional[str] = None

class VentilatieLibraryCreate(VentilatieLibraryBase):
    pass

class VentilatieLibraryUpdate(BaseModel):
    name: Optional[str] = None
    systeem: Optional[str] = None
    merk: Optional[str] = None
    type: Optional[str] = None
    vent_specs_bcrg: Optional[str] = None
    vent_ventilatiesysteem: Optional[str] = None
    vent_subsysteem: Optional[str] = None
    vent_luchtdichtheid: Optional[str] = None
    vent_ventilatoren: Optional[str] = None
    vent_type_ventilator: Optional[str] = None

class VentilatieLibraryResponse(VentilatieLibraryBase):
    id: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Tapwater Library Schemas ---
class TapwaterLibraryBase(BaseModel):
    name: str
    systeem: Optional[str] = None
    merk: Optional[str] = None
    type: Optional[str] = None
    tap_specs_bcrg: Optional[str] = None
    tap_type_installatie: Optional[str] = None
    tap_type_opwekker: Optional[str] = None
    tap_afgifte_keuken: Optional[str] = None
    tap_afgifte_badkamer: Optional[str] = None
    tap_circulatieleiding: Optional[str] = None
    tap_dwtw: Optional[str] = None

class TapwaterLibraryCreate(TapwaterLibraryBase):
    pass

class TapwaterLibraryUpdate(BaseModel):
    name: Optional[str] = None
    systeem: Optional[str] = None
    merk: Optional[str] = None
    type: Optional[str] = None
    tap_specs_bcrg: Optional[str] = None
    tap_type_installatie: Optional[str] = None
    tap_type_opwekker: Optional[str] = None
    tap_afgifte_keuken: Optional[str] = None
    tap_afgifte_badkamer: Optional[str] = None
    tap_circulatieleiding: Optional[str] = None
    tap_dwtw: Optional[str] = None

class TapwaterLibraryResponse(TapwaterLibraryBase):
    id: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Koeling Library Schemas ---
class KoelingLibraryBase(BaseModel):
    name: str
    systeem: Optional[str] = None
    merk: Optional[str] = None
    type: Optional[str] = None
    koel_specs_bcrg: Optional[str] = None
    koel_type_installatie: Optional[str] = None
    koel_expansie: Optional[str] = None
    koel_distributiemedium: Optional[str] = None
    koel_water_temp: Optional[str] = None
    koel_afgiftesysteem: Optional[str] = None
    koel_regeling: Optional[str] = None

class KoelingLibraryCreate(KoelingLibraryBase):
    pass

class KoelingLibraryUpdate(BaseModel):
    name: Optional[str] = None
    systeem: Optional[str] = None
    merk: Optional[str] = None
    type: Optional[str] = None
    koel_specs_bcrg: Optional[str] = None
    koel_type_installatie: Optional[str] = None
    koel_expansie: Optional[str] = None
    koel_distributiemedium: Optional[str] = None
    koel_water_temp: Optional[str] = None
    koel_afgiftesysteem: Optional[str] = None
    koel_regeling: Optional[str] = None

class KoelingLibraryResponse(KoelingLibraryBase):
    id: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Zonnepanelen Library Schemas ---
class ZonnepanelenLibraryBase(BaseModel):
    name: str
    systeem: Optional[str] = None
    merk: Optional[str] = None
    type: Optional[str] = None
    zon_specs_bcrg: Optional[str] = None
    zon_opp_per_panelen: Optional[str] = None
    zon_wattpiekvermogen: Optional[str] = None
    zon_bouwintegratie: Optional[str] = None

class ZonnepanelenLibraryCreate(ZonnepanelenLibraryBase):
    pass

class ZonnepanelenLibraryUpdate(BaseModel):
    name: Optional[str] = None
    systeem: Optional[str] = None
    merk: Optional[str] = None
    type: Optional[str] = None
    zon_specs_bcrg: Optional[str] = None
    zon_opp_per_panelen: Optional[str] = None
    zon_wattpiekvermogen: Optional[str] = None
    zon_bouwintegratie: Optional[str] = None

class ZonnepanelenLibraryResponse(ZonnepanelenLibraryBase):
    id: str
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Room Components Catalog Schemas ---
class RoomComponentBase(BaseModel):
    name: str
    code: str

class RoomComponentCreate(RoomComponentBase):
    pass

class RoomComponentUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None

class RoomComponentResponse(RoomComponentBase):
    id: str
    model_config = ConfigDict(from_attributes=True)


# --- Room Types Catalog Schemas ---
class RoomTypeBase(BaseModel):
    name: str
    code: str

class RoomTypeCreate(RoomTypeBase):
    pass

class RoomTypeUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None

class RoomTypeResponse(RoomTypeBase):
    id: str
    components: List[RoomComponentResponse] = []
    model_config = ConfigDict(from_attributes=True)

class RoomComponentLinkRequest(BaseModel):
    component_id: str




