# Unified Database Structure and Backend API Specification - massEPA Platform

This document defines the unified relational database structure and RESTful API specifications for the entire **massEPA Platform**. 

By utilizing single unified tables (e.g. `building_details` for general data, `installations` for HVAC/mechanical systems, and `constructies` for structural/bouwkundig layers), the database supports both the **Consumer Mobile/Frontend Application** (`massEPA`) and the **Backoffice Admin Application** (`mEpaAdmin`) on a single shared backend schema.

---

## 1. Unified Relational Database Schema (SQL/PostgreSQL)

```mermaid
erDiagram
    users {
        uuid id PK
        varchar email UK
        varchar hashed_password
        varchar full_name
        varchar phone_number
        varchar role
        text profile_picture
        timestamp created_at
        timestamp updated_at
    }
    clients {
        uuid id PK
        uuid user_id FK
        varchar full_name
        varchar email
        varchar phone
        varchar address
        varchar company_name
        varchar advisor_name
        varchar certificaathouder
        timestamp created_at
        timestamp updated_at
    }
    audits {
        uuid id PK
        uuid client_id FK
        uuid inspector_id FK
        uuid bid_intern_id FK
        varchar status
        date inspection_date
        timestamp created_at
        timestamp updated_at
    }
    audit_assignments {
        uuid id PK
        uuid audit_id FK
        uuid assigned_by FK
        uuid assigned_to FK
        varchar role_type
        timestamp assigned_at
    }
    building_details {
        uuid audit_id PK, FK
        varchar adres
        varchar postcode
        varchar plaats
        varchar wijk
        varchar neighborhood
        varchar gemeent
        varchar bouwfase
        varchar opname
        varchar svb_status
        varchar bron
        varchar gebouwtype
        varchar subtype
        varchar ligging
        varchar daktype
        decimal gebouwhoogte
        text gbo_ts
        varchar leitungdoorvoeren
        integer aantal_avr
        varchar renovation_status
        varchar renovation_year
        varchar bouwjaar
    }
    floor_plans {
        uuid id PK
        uuid audit_id FK
        varchar file_name
        varchar file_type
        integer file_size
        varchar file_url
        timestamp uploaded_at
    }
    audit_rooms {
        uuid id PK
        uuid audit_id FK
        varchar floor_key
        varchar room_name
        boolean is_custom
    }
    constructies {
        uuid id PK
        uuid audit_id FK
        varchar type
        varchar naam
        varchar invoer
        varchar isolatie
        varchar dikte
        varchar rc
        varchar u_waarde
        varchar dak_type
        varchar orientation
        varchar kozijn
        varchar glas
        varchar merk
        varchar bouwjaar
        decimal oppervlakte
        decimal perimeter
        integer hellingshoek
        varchar grenst_aan
        text photo_url
        varchar photo_tag
    }
    kozijnen {
        uuid id PK
        uuid audit_id FK
        varchar gevel
        varchar naam
        decimal width
        decimal height
        decimal area
        uuid constructie_id FK
    }
    master_ventilation_installations {
        uuid id PK
        varchar merk_type UK
        varchar vent_systeem
        varchar vent_ventilatiesysteem
        varchar vent_luchtdichtheid
        varchar vent_ventilatoren
        varchar vent_bypass
        decimal vent_hr_efficiency
        decimal vent_power
        varchar vent_fabricage
        timestamp created_at
        timestamp updated_at
    }
    audit_ventilation_installations {
        uuid id PK
        uuid audit_id FK
        uuid master_ventilation_id FK
        varchar ventilation_type
        boolean ventilation_co2
        text_array sensor_locations
        varchar other_sensor_location
        varchar custom_merk_type
        integer quantity
        integer installed_year
        timestamp created_at
        timestamp updated_at
    }
    master_heating_installations {
        uuid id PK
        varchar merk_type UK
        varchar verwarm_systeem
        varchar heating_system_type
        varchar verwarm_type_opwekker
        varchar verwarm_type_toestel
        varchar verwarm_distributiemedium
        varchar verwarm_water_temp
        varchar verwarm_afgiftesysteem
        varchar verwarm_regeling
        varchar verwarm_hydronisch_balans
        decimal verwarm_vermogen
        varchar emission_system_type
        varchar control_type
        timestamp created_at
        timestamp updated_at
    }
    audit_heating_installations {
        uuid id PK
        uuid audit_id FK
        uuid master_heating_id FK
        varchar verwarm_opstelplaats
        varchar heating_location
        varchar other_heating_location
        boolean heating_same_as_water
        varchar custom_merk_type
        integer quantity
        integer installed_year
        timestamp created_at
        timestamp updated_at
    }
    master_tapwater_installations {
        uuid id PK
        varchar merk_type UK
        varchar tap_systeem
        varchar tap_type_opwekker
        varchar tap_device_type
        varchar tap_water_generator
        varchar tap_water_device
        varchar tap_circulatieleiding
        varchar tap_dwtw
        timestamp created_at
        timestamp updated_at
    }
    audit_tapwater_installations {
        uuid id PK
        uuid audit_id FK
        uuid master_tapwater_id FK
        boolean heating_same_as_water
        varchar tap_water_location
        varchar tap_water_custom_location
        varchar tap_afgifte_keuken
        varchar tap_afgifte_badkamer
        varchar custom_merk_type
        integer quantity
        integer installed_year
        timestamp created_at
        timestamp updated_at
    }
    master_solar_installations {
        uuid id PK
        varchar merk_type UK
        varchar zon_systeem
        decimal zon_wattpiek
        varchar solar_integration
        timestamp created_at
        timestamp updated_at
    }
    audit_solar_installations {
        uuid id PK
        uuid audit_id FK
        uuid master_solar_id FK
        boolean solar_panels
        integer zon_aantal
        integer zon_hellingshoek
        varchar zon_orientatie
        varchar zon_beschaduwing
        integer solar_panel_count
        integer solar_tilt_angle
        varchar custom_merk_type
        timestamp created_at
        timestamp updated_at
    }
    master_cooling_installations {
        uuid id PK
        varchar merk_type UK
        varchar koel_systeem
        varchar koel_type_opwekker
        varchar koel_expansie
        varchar koel_medium
        varchar koel_water_temp
        decimal koel_pomp_vermogen
        varchar koel_afgiftesysteem
        varchar koel_regeling
        timestamp created_at
        timestamp updated_at
    }
    audit_cooling_installations {
        uuid id PK
        uuid audit_id FK
        uuid master_cooling_id FK
        boolean active_cooling
        text_array cooling_rooms
        integer koel_bouwlagen
        varchar custom_merk_type
        integer quantity
        integer installed_year
        timestamp created_at
        timestamp updated_at
    }
    audit_photos {
        uuid id PK
        uuid audit_id FK
        uuid constructie_id FK
        varchar scope
        varchar room_id
        varchar category
        varchar file_name
        varchar file_type
        integer file_size
        text file_url
        timestamp uploaded_at
    }
    audit_reviews {
        uuid id PK
        uuid audit_id FK
        uuid reviewer_id FK
        text comments
        varchar status
        timestamp reviewed_at
    }
    energy_index_results {
        uuid id PK
        uuid audit_id FK
        varchar energy_label
        decimal energy_index
        varchar certificate_id
        varchar pdf_report_url
        timestamp registered_at
        uuid registered_by FK
    }

    users ||--o| clients : "user_id"
    users ||--o{ audits : "inspector_id / bid_intern_id"
    users ||--o{ audit_assignments : "assigned_by / assigned_to"
    users ||--o{ audit_reviews : "reviewer_id"
    users ||--o{ energy_index_results : "registered_by"
    
    clients ||--o{ audits : "client_id"
    
    audits ||--o{ audit_assignments : "audit_id"
    audits ||--|| building_details : "audit_id"
    audits ||--o{ floor_plans : "audit_id"
    audits ||--o{ audit_rooms : "audit_id"
    audits ||--o{ constructies : "audit_id"
    audits ||--o{ kozijnen : "audit_id"
    audits ||--o{ audit_ventilation_installations : "audit_id"
    audits ||--o{ audit_heating_installations : "audit_id"
    audits ||--o{ audit_tapwater_installations : "audit_id"
    audits ||--o{ audit_solar_installations : "audit_id"
    audits ||--o{ audit_cooling_installations : "audit_id"
    audits ||--o{ audit_photos : "audit_id"
    audits ||--o{ audit_reviews : "audit_id"
    audits ||--o| energy_index_results : "audit_id"
    
    master_ventilation_installations ||--o{ audit_ventilation_installations : "master_ventilation_id"
    master_heating_installations ||--o{ audit_heating_installations : "master_heating_id"
    master_tapwater_installations ||--o{ audit_tapwater_installations : "master_tapwater_id"
    master_solar_installations ||--o{ audit_solar_installations : "master_solar_id"
    master_cooling_installations ||--o{ audit_cooling_installations : "master_cooling_id"
    
    constructies ||--o{ kozijnen : "constructie_id"
    constructies ||--o{ audit_photos : "constructie_id"
```


### Table Definitions

#### 1. `users`
Stores user credentials, contact details, and role classifications across both consumer and backoffice spaces.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `email` (VARCHAR(255), Unique, Indexed)
  * `hashed_password` (VARCHAR(255))
  * `full_name` (VARCHAR(255))
  * `phone_number` (VARCHAR(50), Nullable)
  * `role` (VARCHAR(50)) — Enum: `CLIENT` (resident/owner), `INSPECTOR` (field surveyor), `BID_INTERN` (internal checker), `BACK_OFFICE` (admin supervisor)
  * `profile_picture` (TEXT, Nullable) — Base64 string or public URL
  * `created_at` (TIMESTAMP)
  * `updated_at` (TIMESTAMP)

#### 2. `clients`
Resident and corporate client records.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `user_id` (UUID/String(36), Foreign Key → `users.id`, Nullable)
  * `full_name` (VARCHAR(255))
  * `email` (VARCHAR(255), Nullable)
  * `phone` (VARCHAR(50), Nullable)
  * `address` (VARCHAR(255), Nullable)
  * `company_name` (VARCHAR(255), Nullable) — Client consultancy or billing partner
  * `advisor_name` (VARCHAR(255), Nullable) — Default assigned advisor
  * `certificaathouder` (VARCHAR(255), Nullable) — Holding company certificates
  * `created_at` (TIMESTAMP)
  * `updated_at` (TIMESTAMP)

#### 3. `audits` (Energy Audit Dossiers)
The core record representing a building's Energy Index audit project.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `client_id` (UUID/String(36), Foreign Key → `clients.id`, Indexed)
  * `inspector_id` (UUID/String(36), Foreign Key → `users.id`, Indexed, Nullable) — Surveyor assigned to conduct the site visit
  * `bid_intern_id` (UUID/String(36), Foreign Key → `users.id`, Nullable) — Reviewer assigned to verify inputs
  * `status` (VARCHAR(50)) — Enum: `UNASSIGNED`, `DRAFT`, `REVIEW_REQUESTED` (submitted for QA), `REJECTED` (returned to surveyor), `COMPLETED` (registered & closed)
  * `inspection_date` (DATE, Nullable)
  * `created_at` (TIMESTAMP)
  * `updated_at` (TIMESTAMP)

#### 4. `audit_assignments`
Assignment logs auditing who dispatched or reviewed dossiers.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `audit_id` (UUID/String(36), Foreign Key → `audits.id`, Indexed)
  * `assigned_by` (UUID/String(36), Foreign Key → `users.id`)
  * `assigned_to` (UUID/String(36), Foreign Key → `users.id`)
  * `role_type` (VARCHAR(50)) — Enum: `INSPECTOR`, `BID_INTERN`
  * `assigned_at` (TIMESTAMP)

#### 5. `building_details` (Unified General / Algemeen Data)
Stores general building characteristics. Contains simple frontend inputs and official backoffice register fields.
* **Columns**:
  * `audit_id` (UUID/String(36), Primary Key, Foreign Key → `audits.id`)
  * **General Information**:
    * `adres` (VARCHAR(255)) — Address line
    * `postcode` (VARCHAR(20)) — Postal code
    * `plaats` (VARCHAR(100)) — City
    * `wijk` (VARCHAR(100), Nullable) — District
    * `neighborhood` (VARCHAR(100), Nullable) — Neighborhood
    * `gemeent` (VARCHAR(100), Nullable) — Municipality
  * **Audit Classification**:
    * `bouwfase` (VARCHAR(50)) — Construction phase, e.g. "Bestaande bouw", "Nieuwbouw"
    * `opname` (VARCHAR(50)) — Inspection type, e.g. "Basisopname", "Detailopname"
    * `svb_status` (VARCHAR(50), Nullable) — SVB status, e.g. "Definitief", "Concept"
    * `bron` (VARCHAR(50)) — Source, e.g. "BAG", "Eigen opname"
  * **Building Specifications**:
    * `gebouwtype` (VARCHAR(100)) — Building type (ground-bound house / stacked building)
    * `subtype` (VARCHAR(100)) — Subtype (tussenwoning, hoekwoning, vrijstaand, etc.)
    * `ligging` (VARCHAR(100), Nullable) — Location/exposure (beschut, niet beschut)
    * `daktype` (VARCHAR(100)) — Roof type (zadeldak, plat dak, lessenaarsdak, etc.)
    * `gebouwhoogte` (DECIMAL(5,2)) — Building height in meters
    * `floor_area` (DECIMAL(7,2), Nullable) — Client-survey floor area in m²
    * `gbo_ts` (TEXT, Nullable) — JSON list of usable thermal floor areas (GBO-T) e.g. `[70.20]`
    * `number_of_floors` (INTEGER, Nullable) — Number of floors
    * `start_floor` (VARCHAR(20), Nullable) — Target floor key
    * `has_basement` (BOOLEAN, Nullable)
    * `has_crawl_space` (BOOLEAN, Nullable)
    * `has_floor_plans` (BOOLEAN, Nullable)
    * `leitungdoorvoeren` (VARCHAR(50), Nullable) — Pipe penetrations (Ja / Nee / Onbekend)
    * `aantal_avr` (INTEGER, Nullable) — Number of ventilation grilles
    * `renovation_status` (VARCHAR(50), Nullable)
    * `renovation_year` (VARCHAR(50), Nullable)
    * `bouwjaar` (VARCHAR(50), Nullable) — Year of construction

#### 6. `floor_plans`
Stores paths to blueprint documents uploaded from either application.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `audit_id` (UUID/String(36), Foreign Key → `audits.id`, Indexed)
  * `file_name` (VARCHAR(255))
  * `file_type` (VARCHAR(100)) — e.g. PDF, PNG
  * `file_size` (INTEGER)
  * `file_url` (VARCHAR(500))
  * `uploaded_at` (TIMESTAMP)

#### 7. `audit_rooms`
Floor layout room items (from frontend house designer).
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `audit_id` (UUID/String(36), Foreign Key → `audits.id`, Indexed)
  * `floor_key` (VARCHAR(50)) — e.g. "ground", "first"
  * `room_name` (VARCHAR(100)) — e.g. "Woonkamer"
  * `is_custom` (BOOLEAN, Default: `false`)

#### 8. `constructies` (Unified Structural Details)
Consolidates all structural components (Gevel, Vloer, Dak, Deur, Raam, Paneel) including client material selections and detailed admin/inspector metrics (Rc-values, U-values, glass brands).
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `audit_id` (UUID/String(36), Foreign Key → `audits.id`, Indexed)
  * `type` (VARCHAR(50)) — Enum: `Gevel`, `Vloer`, `Dak`, `Deur`, `Raam`, `Paneel`
  * `naam` (VARCHAR(255)) — component description, e.g. "Raam HR++ glas"
  * `invoer` (VARCHAR(100), Nullable) — e.g. `Beslisschema`, `Kwaliteitsverklaring`
  * `isolatie` (VARCHAR(50)) — e.g. `Ja`, `Nee`, `Yes`, `No`
  * `dikte` (VARCHAR(50), Nullable) — Insulation material thickness (mm)
  * `rc` (VARCHAR(50), Nullable) — Calculated thermal resistance (Rc)
  * `u_waarde` (VARCHAR(50), Nullable) — Transmittance (U-value) for doors/glazing
  * `dak_type` (VARCHAR(50), Nullable) — flat or sloped roof (Hellend dak / Plat dak)
  * `orientation` (VARCHAR(50), Nullable) — orientation direction (Noord, Zuid, etc.)
  * `kozijn` (VARCHAR(100), Nullable) — frame structure (Hout, Kunststof, Metaal)
  * `glas` (VARCHAR(100), Nullable) — glass type (HR++, Enkel glas, etc.)
  * `merk` (VARCHAR(255), Nullable) — brand / model (e.g. Pilkington, Scheuten)
  * `bouwjaar` (VARCHAR(100), Nullable) — construction year or range
  * `oppervlakte` (DECIMAL(10,2), Nullable) — area in m²
  * `perimeter` (DECIMAL(10,2), Nullable) — perimeter distance (m)
  * `hellingshoek` (INTEGER, Nullable) — tilt degree (0 to 90)
  * `grenst_aan` (VARCHAR(100), Nullable) — boundary element (Buitenlucht, Kruipruimte)
  * `photo_url` (TEXT, Nullable) — base64 visual reference
  * `photo_tag` (VARCHAR(255), Nullable)

#### 9. `kozijnen` (Unified Frame Measurer)
Tracks individual framing profiles linked to gevels (facades) and constructies.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `audit_id` (UUID/String(36), Foreign Key → `audits.id`, Indexed)
  * `gevel` (VARCHAR(100)) — associated facade (Voorgevel, Achtergevel, etc.)
  * `naam` (VARCHAR(100)) — frame identifier code (e.g. W1, D3)
  * `width` (DECIMAL(5,2)) — width in meters
  * `height` (DECIMAL(5,2)) — height in meters
  * `area` (DECIMAL(6,2)) — computed area in m²
  * `constructie_id` (UUID/String(36), Foreign Key → `constructies.id`, Nullable)

#### 10. `master_ventilation_installations` (Ventilation Product Catalog)
Central catalog of ventilation system brands, models, and specifications managed by the admin backoffice.
* **Columns**:
  * `id` (UUID, Primary Key)
  * `merk_type` (VARCHAR(255), Unique, Indexed) — Manufacturer brand and model (e.g. Zehnder ComfoAir Q350)
  * `vent_systeem` (VARCHAR(100)) — System type (A, B, C, D, E)
  * `vent_ventilatiesysteem` (VARCHAR(100)) — Specific ventilation system standard subcategory (e.g. Type C.4a, D2)
  * `vent_luchtdichtheid` (VARCHAR(50)) — Air tightness class (e.g., LUKA A/B/C, LUKA D, Geen kanaal)
  * `vent_ventilatoren` (VARCHAR(100)) — Fan motor type (e.g., DC/Gelijkstroom, AC/Wisselstroom)
  * `vent_bypass` (VARCHAR(100)) — Bypass type (e.g. Ja (100% bypass), Ja (gedeeltelijk), Nee)
  * `vent_hr_efficiency` (DECIMAL(5,2)) — Heat recovery efficiency rate (%)
  * `vent_power` (DECIMAL(6,2)) — Nominal fan power (W)
  * `vent_fabricage` (VARCHAR(50)) — Manufacturing year range / standard
  * `created_at` (TIMESTAMP)
  * `updated_at` (TIMESTAMP)

#### 11. `audit_ventilation_installations` (Audit Ventilation Selections)
Connects ventilation installation records to specific energy audits, recording site-specific counts and positions.
* **Columns**:
  * `id` (UUID, Primary Key)
  * `audit_id` (UUID, Foreign Key → `audits.id`, Indexed)
  * `master_ventilation_id` (UUID, Foreign Key → `master_ventilation_installations.id`, Nullable)
  * `ventilation_type` (VARCHAR(50)) — Client-side shortcut (`natural`, `mechanical`)
  * `ventilation_co2` (BOOLEAN) — Presence of demand control sensor
  * `sensor_locations` (TEXT[]) — Array of sensor rooms (e.g., Living Room, Bathroom)
  * `other_sensor_location` (VARCHAR(255), Nullable)
  * `custom_merk_type` (VARCHAR(255), Nullable) — Fallback brand/model details if not from the master list
  * `quantity` (INTEGER, Default: 1) — Count of units found in the building
  * `installed_year` (INTEGER, Nullable) — Year of installation for this property
  * `created_at` (TIMESTAMP)
  * `updated_at` (TIMESTAMP)

#### 12. `master_heating_installations` (Heating Product Catalog)
Central catalog of heating system generator brands, models, and specifications.
* **Columns**:
  * `id` (UUID, Primary Key)
  * `merk_type` (VARCHAR(255), Unique, Indexed) — Boiler/heat pump brand and model
  * `verwarm_systeem` (VARCHAR(100)) — System type (e.g. HR-Combiketel, Warmtepomp)
  * `heating_system_type` (VARCHAR(50)) — Client-side shortcut (`cvKetel`, `warmtepomp`, `stadsverwarming`)
  * `verwarm_type_opwekker` (VARCHAR(100)) — Gas boiler, electric heat pump, biomass stove, etc.
  * `verwarm_type_toestel` (VARCHAR(100)) — Individual, Collective
  * `verwarm_distributiemedium` (VARCHAR(100)) — Distribution medium (Water, Air, Local)
  * `verwarm_water_temp` (VARCHAR(50)) — Design water temp range (e.g., 55°C / 45°C)
  * `verwarm_afgiftesysteem` (VARCHAR(100)) — Emission type (Radiatoren, Vloerverwarming, etc.)
  * `verwarm_regeling` (VARCHAR(100)) — Thermostat/control mechanism
  * `verwarm_hydronisch_balans` (VARCHAR(100)) — Hydronic balance status (Yes/No/Likely)
  * `verwarm_vermogen` (DECIMAL(6,2)) — Nominal power in kW
  * `emission_system_type` (VARCHAR(100)) — Specific standard emission code/type
  * `control_type` (VARCHAR(100)) — Control system code/type
  * `created_at` (TIMESTAMP)
  * `updated_at` (TIMESTAMP)

#### 13. `audit_heating_installations` (Audit Heating Selections)
Details specific heating system allocations for audits, including installation spaces.
* **Columns**:
  * `id` (UUID, Primary Key)
  * `audit_id` (UUID, Foreign Key → `audits.id`, Indexed)
  * `master_heating_id` (UUID, Foreign Key → `master_heating_installations.id`, Nullable)
  * `verwarm_opstelplaats` (VARCHAR(255), Nullable) — Installation room location (inspector/admin entry)
  * `heating_location` (VARCHAR(100), Nullable) — Shortcut dropdown selection (client entry)
  * `other_heating_location` (VARCHAR(255), Nullable)
  * `heating_same_as_water` (BOOLEAN) — Boiler shared with hot tap water (default: true)
  * `custom_merk_type` (VARCHAR(255), Nullable) — Fallback brand/model details if not selected from master
  * `quantity` (INTEGER, Default: 1)
  * `installed_year` (INTEGER, Nullable)
  * `created_at` (TIMESTAMP)
  * `updated_at` (TIMESTAMP)

#### 14. `master_tapwater_installations` (Tap Water Generator Catalog)
Central catalog of water heaters, combi boilers, and cylinder catalog brands and models.
* **Columns**:
  * `id` (UUID, Primary Key)
  * `merk_type` (VARCHAR(255), Unique, Indexed) — Manufacturer brand and model
  * `tap_systeem` (VARCHAR(100)) — Tap system description/class
  * `tap_type_opwekker` (VARCHAR(100)) — Complete device, direct/indirect heated vessel, etc.
  * `tap_device_type` (VARCHAR(100)) — Kitchen geyser, bath geyser, combi boiler, etc.
  * `tap_water_generator` (VARCHAR(100)) — Energy source/generator type
  * `tap_water_device` (VARCHAR(100)) — Appliance description
  * `tap_circulatieleiding` (VARCHAR(50)) — Circulation loop insulation state
  * `tap_dwtw` (VARCHAR(50)) — Shower heat recovery system type
  * `created_at` (TIMESTAMP)
  * `updated_at` (TIMESTAMP)

#### 15. `audit_tapwater_installations` (Audit Tap Water Selections)
Details specific tap water system allocations for audits, including distances and locations.
* **Columns**:
  * `id` (UUID, Primary Key)
  * `audit_id` (UUID, Foreign Key → `audits.id`, Indexed)
  * `master_tapwater_id` (UUID, Foreign Key → `master_tapwater_installations.id`, Nullable)
  * `heating_same_as_water` (BOOLEAN) — Mapped hot water shared flag
  * `tap_water_location` (VARCHAR(100), Nullable)
  * `tap_water_custom_location` (VARCHAR(255), Nullable)
  * `tap_afgifte_keuken` (VARCHAR(50), Nullable) — Delivery distance to kitchen
  * `tap_afgifte_badkamer` (VARCHAR(50), Nullable) — Delivery distance to bathroom
  * `custom_merk_type` (VARCHAR(255), Nullable) — Fallback brand/model details if not selected from master
  * `quantity` (INTEGER, Default: 1)
  * `installed_year` (INTEGER, Nullable)
  * `created_at` (TIMESTAMP)
  * `updated_at` (TIMESTAMP)

#### 16. `master_solar_installations` (Solar Panels & Solar Thermal Catalog)
Catalog list of solar PV module and thermal collector brands, model lines, and ratings.
* **Columns**:
  * `id` (UUID, Primary Key)
  * `merk_type` (VARCHAR(255), Unique, Indexed) — Manufacturer brand and model line
  * `zon_systeem` (VARCHAR(100)) — PV panels, PVT panels, solar boiler
  * `zon_wattpiek` (DECIMAL(8,2)) — Peak power per module (Wp)
  * `solar_integration` (VARCHAR(100)) — Building integration type (in-roof, on-roof, flat-roof frames)
  * `created_at` (TIMESTAMP)
  * `updated_at` (TIMESTAMP)

#### 17. `audit_solar_installations` (Audit Solar Selections)
Tracks solar installation instances, panels count, tilt angle, and orientations in an audit.
* **Columns**:
  * `id` (UUID, Primary Key)
  * `audit_id` (UUID, Foreign Key → `audits.id`, Indexed)
  * `master_solar_id` (UUID, Foreign Key → `master_solar_installations.id`, Nullable)
  * `solar_panels` (BOOLEAN) — Present selection shortcut
  * `zon_aantal` (INTEGER) — Count of solar panels installed
  * `zon_hellingshoek` (INTEGER) — Tilt degree
  * `zon_orientatie` (VARCHAR(50)) — Orientation direction (Noord, Zuid, Zuid-West, etc.)
  * `zon_beschaduwing` (VARCHAR(100)) — Shading / ventilation type
  * `solar_panel_count` (INTEGER, Nullable) — Client-side alias count
  * `solar_tilt_angle` (INTEGER, Nullable) — Client-side alias tilt angle
  * `custom_merk_type` (VARCHAR(255), Nullable) — Fallback brand/model details if not selected from master
  * `created_at` (TIMESTAMP)
  * `updated_at` (TIMESTAMP)

#### 18. `master_cooling_installations` (Cooling Generator Catalog)
Central catalog of air conditioning and chilling systems.
* **Columns**:
  * `id` (UUID, Primary Key)
  * `merk_type` (VARCHAR(255), Unique, Indexed) — AC unit brand and model
  * `koel_systeem` (VARCHAR(100)) — Cooling system type (e.g., local multi-split, central air)
  * `koel_type_opwekker` (VARCHAR(100)) — Compression, absorption, passive cooling, etc.
  * `koel_expansie` (VARCHAR(100)) — Direct in room, AHU, indirect evaporation
  * `koel_medium` (VARCHAR(50)) — Cooling medium (water, air, refrigerant)
  * `koel_water_temp` (VARCHAR(50)) — Temperature specifications
  * `koel_pomp_vermogen` (DECIMAL(6,2)) — Pump electrical input (kW)
  * `koel_afgiftesysteem` (VARCHAR(100)) — Emission type (floor cooling, fan coils, air vents)
  * `koel_regeling` (VARCHAR(100)) — Control thermostat mechanism
  * `created_at` (TIMESTAMP)
  * `updated_at` (TIMESTAMP)

#### 19. `audit_cooling_installations` (Audit Cooling Selections)
Active cooling instances and floor coverage recorded during energy assessments.
* **Columns**:
  * `id` (UUID, Primary Key)
  * `audit_id` (UUID, Foreign Key → `audits.id`, Indexed)
  * `master_cooling_id` (UUID, Foreign Key → `master_cooling_installations.id`, Nullable)
  * `active_cooling` (BOOLEAN) — Present indicator shortcut
  * `cooling_rooms` (TEXT[]) — Array of rooms equipped with active cooling
  * `koel_bouwlagen` (INTEGER) — Number of floors served by active cooling lines
  * `custom_merk_type` (VARCHAR(255), Nullable) — Fallback brand/model details if not selected from master
  * `quantity` (INTEGER, Default: 1)
  * `installed_year` (INTEGER, Nullable)
  * `created_at` (TIMESTAMP)
  * `updated_at` (TIMESTAMP)

#### 20. `audit_photos` (Photo Evidence Ledger)
Captures exterior and interior visual evidence with surveyor notes.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `audit_id` (UUID/String(36), Foreign Key → `audits.id`, Indexed)
  * `constructie_id` (UUID/String(36), Foreign Key → `constructies.id`, Nullable) — link to structural rows
  * `scope` (VARCHAR(50)) — Enum: `EXTERIOR`, `INTERIOR`, `BLUEPRINT`, `QA_PROOF`
  * `room_id` (VARCHAR(50), Nullable) — linked layout room identifier
  * `category` (VARCHAR(50)) — e.g. voor, achter, windows, heatingSystem
  * `file_name` (VARCHAR(255))
  * `file_type` (VARCHAR(100))
  * `file_size` (INTEGER)
  * `file_url` (TEXT) — Base64 string or stored file URL
  * `uploaded_at` (TIMESTAMP)

#### 21. `audit_reviews` (Quality Assurance Feedback)
Contains review comments from backoffice inspectors checking submitted files.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `audit_id` (UUID/String(36), Foreign Key → `audits.id`, Indexed)
  * `reviewer_id` (UUID/String(36), Foreign Key → `users.id`) — Backoffice user id
  * `comments` (TEXT) — Review log feedback (e.g. details of elements needing correction)
  * `status` (VARCHAR(50)) — Enum: `APPROVED`, `REJECTED`
  * `reviewed_at` (TIMESTAMP)

#### 22. `energy_index_results` (Registry Certification Results)
Stores simulated registry labels and generated certificates.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `audit_id` (UUID/String(36), Foreign Key → `audits.id`, Unique Constraint)
  * `energy_label` (VARCHAR(10)) — e.g. A+++, A++, A, B, C, D
  * `energy_index` (DECIMAL(4,2)) — Computed Energy Index rating (e.g. 0.62)
  * `certificate_id` (VARCHAR(100), Unique, Indexed) — Sim/EP-Online identifier (e.g. EP-2026-9921)
  * `pdf_report_url` (VARCHAR(500), Nullable) — Link to generated PDF report certificate
  * `registered_at` (TIMESTAMP)
  * `registered_by` (UUID/String(36), Foreign Key → `users.id`)

---

## 2. Relational API Endpoint Registry

All backend endpoints accept a bearer token: `Authorization: Bearer <JWT_TOKEN>`.

### 2.1 Identity and Session API
* **`POST /api/auth/login`** (All roles): Validates email/password credentials. Returns JWT access token, user role, and user email.
* **`GET /api/auth/profile`** (All roles): Retrieves details for the logged-in user session.
* **`PUT /api/auth/profile`** (All roles): Saves full name, phone number, and avatar base64 profile picture.
* **`POST /api/auth/profile/update-request`** (CLIENT role): Requests a profile correction (such as address) logged for backoffice review.

### 2.2 platform Management Directory (`BACK_OFFICE` only)
* **`GET /api/users`**: List all users across the platform directory (Inspectors, Interns, Clients).
* **`POST /api/users`**: Create a new user profile. Requires password.
* **`PUT /api/users/:id`**: Update user profile credentials, role, or picture details.
* **`DELETE /api/users/:id`**: Removes user profile from platform registry.

### 2.3 Clients Directory (`BACK_OFFICE`, `BID_INTERN`, `INSPECTOR` roles)
* **`GET /api/clients`**: Search and retrieve clients contact profiles. Filterable by search string.
* **`POST /api/clients`**: Create a new client profile.
* **`PUT /api/clients/:id`**: Update client details and mapped user accounts.
* **`DELETE /api/clients/:id`**: Delete a client profile.

### 2.4 Audits Dossier & Project Allocation
* **`GET /api/admin/audits`** (`BACK_OFFICE`, `BID_INTERN` roles): Fetch audit project dossiers list. Supports filters: `status`, `assigned_inspector_id`, and `city`.
* **`GET /api/audits`** (`INSPECTOR`, `CLIENT` roles): List dossiers relevant to the surveyor or customer.
* **`POST /api/admin/audits`** (`BACK_OFFICE`, `BID_INTERN` roles): Pre-register a project, assign client properties, and default advisor allocations.
* **`POST /api/admin/audits/:id/assign`** (`BACK_OFFICE` only): Dispatch/update inspector allocations on a dossier.
* **`GET /api/audits/:id`** (All roles): Fetch unified audit details (Algemeen details, constructies, kozijnen, and installations).

### 2.5 Audit Form Entries Payload API

#### 2.5.1 General / Algemeen
* **`PUT /api/audits/:id/general`** (Inspectors/Backoffice): Update building parameters in `building_details` table.
* **`PUT /api/audits/:id/design`** (Clients): Save house dimensions and rooms list.
* **`POST /api/audits/:id/design/files`** (Clients): Upload blueprint floor plans to `floor_plans` table.
* **`DELETE /api/audits/:id/design/files/:fileId`** (Clients): Delete blueprint.

#### 2.5.2 Structural / Bouwkundig
* **`PUT /api/audits/:id/structural`** (Inspectors/Backoffice): Save list of constructies (Gevels, Vloeren, Daken, panels, doors, glazing details).
* **`PUT /api/audits/:id/insulation`** (Clients): Shortcut endpoint to save insulation category materials. Updates the corresponding `constructies` type (`Gevel`, `Vloer`, `Dak`).
* **`PUT /api/audits/:id/kozijnen`** (Inspectors/Backoffice): Update the measurements and facade mappings on `kozijnen` tables.
* **`PUT /api/audits/:id/frames-glass`** (Clients): Save glazing checklist grid options.
* **`POST /api/audits/:id/frames-glass/files`** (Clients): Attach glazing invoices or details.

#### 2.5.3 Installations / Techniek

##### Master Catalogs Management (Backoffice Admin only)
* **`GET /api/installations/:type/master`**: Fetch master catalog items for a given installation type (where `:type` is `ventilation`, `heating`, `tapwater`, `solar`, `cooling`). Can be filtered by search query (`merk_type`).
* **`POST /api/installations/:type/master`**: Add a new equipment model/brand to the master database.
* **`PUT /api/installations/:type/master/:id`**: Update specifications of an existing master catalog item.
* **`DELETE /api/installations/:type/master/:id`**: Remove an item from the master catalog.

##### Audit Specific Instances (All Roles)
* **`GET /api/audits/:id/installations/:type`**: Retrieve list of installation instances associated with the audit.
* **`POST /api/audits/:id/installations/:type`**: Add a new installation instance to the audit. Can link to a `master_id` or define a `custom_merk_type`.
* **`PUT /api/audits/:id/installations/:type/:instanceId`**: Update the details of a specific installation instance on this audit (e.g. sensor locations, room assignments, quantity, or specific location).
* **`DELETE /api/audits/:id/installations/:type/:instanceId`**: Remove an installation instance from the audit dossier.

#### 2.5.4 Visual Proofs / Photos
* **`POST /api/audits/:id/photos`** (All roles): Upload visual proof files (interior/exterior) with metadata tagging.
* **`DELETE /api/audits/:id/photos/:photoId`** (All roles): Delete photo record.

### 2.6 Dossier Workflow, Quality Auditing (QA) & Registry Submission
* **`POST /api/audits/:id/submit`** (`INSPECTOR`, `CLIENT` roles): Validate local file completion rules, lock inputs, and flag status to `REVIEW_REQUESTED`.
* **`POST /api/admin/audits/:id/reviews`** (`BACK_OFFICE`, `BID_INTERN` roles): Record QC evaluation findings.
  * Status `APPROVED`: Flags dossier as approved.
  * Status `REJECTED`: Flags status as `REJECTED` and sends reviewer comments to surveyor.
* **`POST /api/admin/audits/:id/register`** (`BACK_OFFICE` only): Submit audit dossier variables to simulated EP-Online registry server. Locks the dossier permanently (status `COMPLETED`), generates energy index results (labels, index numbers, registration IDs), and compiles PDF certificates.
