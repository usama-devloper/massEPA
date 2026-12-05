# Database Structure and Backend API Specification - Admin Backoffice

This document defines the relational database structure and RESTful backend API design for the **massEPA Backoffice Admin Application** (`mEpaAdmin`). It aligns with the user roles, project management directories, and inspection data structures required to sync with client-side devices and process official Energy Index certificates.

---

## 1. Relational Database Schema (SQL/PostgreSQL)

The admin side manages the platform directory, project allocations, quality-assurance reviews, and registry certification.

```mermaid
erDiagram
    users ||--o| clients : "manages profile"
    users ||--o{ audits : "assigns / reviews"
    clients ||--o{ audits : "owns property"
    
    audits ||--o{ audit_assignments : "tracks history"
    audits ||--|| building_details : "contains"
    audits ||--o{ constructies : "contains"
    audits ||--o{ kozijnen : "contains"
    audits ||--|| installations : "contains"
    
    audits ||--o{ audit_reviews : "receives QC"
    audits ||--o| energy_index_results : "registers"
    
    users ||--o{ audit_reviews : "submits reviews"
```

### Table Definitions

#### 1. `users`
Stores credentials, roles, and administrative contexts for back-office employees, inspectors, and clients.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `email` (VARCHAR(255), Unique, Indexed)
  * `hashed_password` (VARCHAR(255))
  * `full_name` (VARCHAR(255), Nullable)
  * `phone_number` (VARCHAR(50), Nullable)
  * `role` (VARCHAR(50)) — Enum: `BACK_OFFICE`, `INSPECTOR`, `BID_INTERN`, `CLIENT`
  * `profile_picture` (TEXT, Nullable) — Base64 string or image URL
  * `created_at` (TIMESTAMP)
  * `updated_at` (TIMESTAMP)

#### 2. `clients`
Resident profiles mapping owners to addresses and assigning corporate accounts.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `user_id` (UUID/String(36), Foreign Key → `users.id`, Nullable)
  * `full_name` (VARCHAR(255))
  * `email` (VARCHAR(255), Nullable)
  * `phone` (VARCHAR(50), Nullable)
  * `address` (VARCHAR(255), Nullable)
  * `company_name` (VARCHAR(255), Nullable) — Billing/Consultancy firm
  * `advisor_name` (VARCHAR(255), Nullable) — Default assigned advisor
  * `certificaathouder` (VARCHAR(255), Nullable) — Certified parent body
  * `created_at` (TIMESTAMP)
  * `updated_at` (TIMESTAMP)

#### 3. `audits` (Inspections & Projects)
Tracks the lifecycle of Energy Index dossiers.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `client_id` (UUID/String(36), Foreign Key → `clients.id`, Indexed)
  * `inspector_id` (UUID/String(36), Foreign Key → `users.id`, Indexed, Nullable) — Assigned inspector
  * `bid_intern_id` (UUID/String(36), Foreign Key → `users.id`, Nullable) — Assigned checker
  * `status` (VARCHAR(50)) — Enum: `UNASSIGNED`, `DRAFT` (undergoing inspection), `REVIEW_REQUESTED` (submitted by inspector), `REJECTED` (returned for modifications), `COMPLETED` (registered & closed)
  * `inspection_date` (DATE, Nullable)
  * `created_at` (TIMESTAMP)
  * `updated_at` (TIMESTAMP)

#### 4. `audit_assignments`
Audit assignment ledger to audit tracking changes.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `audit_id` (UUID/String(36), Foreign Key → `audits.id`, Indexed)
  * `assigned_by` (UUID/String(36), Foreign Key → `users.id`)
  * `assigned_to` (UUID/String(36), Foreign Key → `users.id`)
  * `role_type` (VARCHAR(50)) — Enum: `INSPECTOR`, `BID_INTERN`
  * `assigned_at` (TIMESTAMP)

#### 5. `building_details` (Algemeen Data)
General metadata synced from inspection profiles.
* **Columns**:
  * `audit_id` (UUID/String(36), Primary Key, Foreign Key → `audits.id`)
  * `bouwfase` (VARCHAR(50)) — e.g. "Bestaande bouw", "Nieuwbouw"
  * `opname` (VARCHAR(50)) — e.g. "Basisopname", "Detailopname"
  * `adres` (VARCHAR(255))
  * `postcode` (VARCHAR(20))
  * `plaats` (VARCHAR(100))
  * `pand_id` (VARCHAR(50), Nullable) — BAG Building Identifier
  * `vbo_id` (VARCHAR(50), Nullable) — BAG Address Identifier
  * `wijk` (VARCHAR(100), Nullable)
  * `gemeent` (VARCHAR(100), Nullable)
  * `svb_status` (VARCHAR(50), Nullable) — e.g. "Definitief", "Concept"
  * `bron` (VARCHAR(50)) — e.g. "BAG", "Eigen opname"
  * `gebouwtype` (VARCHAR(100)) — e.g. "Woonhuis"
  * `subtype` (VARCHAR(100)) — e.g. "Tussenwoning"
  * `ligging` (VARCHAR(100), Nullable) — e.g. "Beschut", "Niet beschut"
  * `daktype` (VARCHAR(100)) — e.g. "Zadeldak"
  * `gebouwhoogte` (DECIMAL(5,2))
  * `gbo_ts` (TEXT) — JSON list of floats containing Technical Usable Area(s) (GBO-T)
  * `leidingdoorvoeren` (VARCHAR(50), Nullable)
  * `aantal_avr` (INTEGER, Nullable)

#### 6. `constructies` (Structural Elements)
Table storing structural components (Gevel, Vloer, Dak, Deur, Raam, Paneel) uploaded/synced from device.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `audit_id` (UUID/String(36), Foreign Key → `audits.id`, Indexed)
  * `type` (VARCHAR(50)) — e.g. `Gevel`, `Vloer`, `Dak`, `Deur`, `Raam`, `Paneel`
  * `naam` (VARCHAR(255))
  * `invoer` (VARCHAR(100)) — e.g. `Beslisschema`, `Kwaliteitsverklaring`
  * `isolatie` (VARCHAR(20)) — e.g. `Ja`, `Nee`, `Yes`, `No`
  * `dikte` (VARCHAR(50), Nullable) — Thickness in mm
  * `bouwjaar` (VARCHAR(100), Nullable)
  * `rc` (VARCHAR(50), Nullable) — Thermal resistance value (m²K/W)
  * `u_waarde` (VARCHAR(50), Nullable) — Thermal transmittance value (W/m²K)
  * `dak_type` (VARCHAR(50), Nullable) — e.g. `Hellend dak`, `Plat dak`
  * `orientation` (VARCHAR(10), Nullable) — e.g. `Zuid`, `Noord`
  * `kozijn` (VARCHAR(100), Nullable) — Frame material (Hout, Kunststof, etc.)
  * `glas` (VARCHAR(100), Nullable) — Glazing type (HR++, Single, etc.)
  * `merk` (VARCHAR(255), Nullable) — Brand and models
  * `oppervlakte` (DECIMAL(10,2), Nullable) — Area in m²
  * `perimeter` (DECIMAL(10,2), Nullable) — Floor perimeter (m)
  * `hellingshoek` (INTEGER, Nullable) — Tilt angle
  * `grenst_aan` (VARCHAR(100), Nullable) — Adjacent boundary (e.g. Buitenlucht, Kruipruimte)
  * `photo_url` (TEXT, Nullable) — base64 string or attachment link
  * `photo_tag` (VARCHAR(255), Nullable)

#### 7. `kozijnen` (Linked Framing Grid)
Grid measurements linking windows/doors to facades.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `audit_id` (UUID/String(36), Foreign Key → `audits.id`, Indexed)
  * `gevel` (VARCHAR(100)) — facade association
  * `naam` (VARCHAR(100)) — reference name (e.g. W1, D2)
  * `width` (DECIMAL(5,2))
  * `height` (DECIMAL(5,2))
  * `area` (DECIMAL(6,2))
  * `constructie_id` (UUID/String(36), ForeignKey → `constructies.id`, Nullable)

#### 8. `installations` (HVAC & Mechanical Systems)
Detailed technical options for installations.
* **Columns**:
  * `audit_id` (UUID/String(36), Primary Key, Foreign Key → `audits.id`)
  * `vent_systeem` (VARCHAR(100)) — Ventilation label
  * `vent_merk_type` (VARCHAR(255))
  * `vent_ventilatiesysteem` (VARCHAR(50)) — e.g. "Type C.4a", "Type D"
  * `vent_luchtdichtheid` (VARCHAR(50), Nullable)
  * `vent_ventilatoren` (VARCHAR(100), Nullable) — DC/AC motor type
  * `vent_bypass` (VARCHAR(100), Nullable)
  * `vent_hr_efficiency` (DECIMAL(5,2), Nullable)
  * `vent_power` (DECIMAL(6,2), Nullable)
  * `vent_fabricage` (VARCHAR(50), Nullable)
  * `verwarm_systeem` (VARCHAR(100))
  * `verwarm_merk_type` (VARCHAR(255))
  * `verwarm_type_opwekker` (VARCHAR(100)) — Gas boiler, heat pump, etc.
  * `verwarm_type_toestel` (VARCHAR(100)) — Individual, collective
  * `verwarm_distributiemedium` (VARCHAR(100)) — Water, Air, Local
  * `verwarm_water_temp` (VARCHAR(50), Nullable)
  * `verwarm_afgiftesysteem` (VARCHAR(100))
  * `verwarm_regeling` (VARCHAR(100))
  * `verwarm_hydronisch_balans` (VARCHAR(100), Nullable)
  * `verwarm_vermogen` (DECIMAL(6,2), Nullable)
  * `verwarm_opstelplaats` (VARCHAR(255), Nullable)
  * `tap_systeem` (VARCHAR(100))
  * `tap_merk_type` (VARCHAR(255))
  * `tap_type_opwekker` (VARCHAR(100), Nullable)
  * `tap_device_type` (VARCHAR(100), Nullable) — Gas combi, electric boiler
  * `tap_afgifte_keuken` (VARCHAR(50), Nullable)
  * `tap_afgifte_badkamer` (VARCHAR(50), Nullable)
  * `tap_circulatieleiding` (VARCHAR(50), Nullable)
  * `tap_dwtw` (VARCHAR(50), Nullable)
  * `koel_systeem` (VARCHAR(100))
  * `koel_merk_type` (VARCHAR(255), Nullable)
  * `koel_type_opwekker` (VARCHAR(100), Nullable)
  * `koel_expansie` (VARCHAR(100), Nullable)
  * `koel_medium` (VARCHAR(50), Nullable)
  * `koel_water_temp` (VARCHAR(50), Nullable)
  * `koel_pomp_vermogen` (DECIMAL(6,2), Nullable)
  * `koel_bouwlagen` (INTEGER, Nullable)
  * `koel_afgiftesysteem` (VARCHAR(100), Nullable)
  * `koel_regeling` (VARCHAR(100), Nullable)
  * `zon_systeem` (VARCHAR(100))
  * `zon_merk_type` (VARCHAR(255), Nullable)
  * `zon_aantal` (INTEGER, Nullable)
  * `zon_hellingshoek` (INTEGER, Nullable)
  * `zon_wattpiek` (DECIMAL(8,2), Nullable)
  * `zon_orientatie` (VARCHAR(50), Nullable)
  * `zon_beschaduwing` (VARCHAR(100), Nullable)

#### 9. `audit_reviews`
Platform comments and quality validation checkpoints logged by back-office auditors or internal reviewers.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `audit_id` (UUID/String(36), Foreign Key → `audits.id`, Indexed)
  * `reviewer_id` (UUID/String(36), Foreign Key → `users.id`) — Backoffice user who audited it
  * `comments` (TEXT) — List of remarks or rejection reasons
  * `status` (VARCHAR(50)) — `APPROVED`, `REJECTED`
  * `reviewed_at` (TIMESTAMP)

#### 10. `energy_index_results`
Stores registry metadata generated once the audit undergoes final submission and EP-Online registry matching.
* **Columns**:
  * `id` (UUID/String(36), Primary Key)
  * `audit_id` (UUID/String(36), Foreign Key → `audits.id`, Unique Constraint)
  * `energy_label` (VARCHAR(10)) — e.g. `A+++`, `A++`, `A`, `B`, `C`
  * `energy_index` (DECIMAL(4,2)) — Official energy index rating, e.g. `0.64`
  * `certificate_id` (VARCHAR(100), Unique, Indexed) — EP-Online identifier (e.g. `EP-2026-9921`)
  * `pdf_report_url` (VARCHAR(500), Nullable) — Link to generated PDF certificate file
  * `registered_at` (TIMESTAMP)
  * `registered_by` (UUID/String(36), Foreign Key → `users.id`)

---

## 2. Backend REST API Endpoints Specification

Admin-scoped endpoints (requiring token and role validation: `BACK_OFFICE` or `BID_INTERN` role).

### Platform Authentication
* **`POST /api/auth/login`**: Performs user checks. Returns access token, role, and profile info.
* **`GET /api/auth/profile`**: Returns profile info for current authenticated user.
* **`PUT /api/auth/profile`**: Saves details (name, phone, profile avatar base64 strings).

### User Management (`BACK_OFFICE` only)
* **`GET /api/users`**: List all registered users (Inspectors, Admins, Clients) inside directories.
* **`POST /api/users`**: Create a new system user profile. Requires password.
* **`PUT /api/users/:id`**: Update user contact, role type, or avatar photo base64 payload.
* **`DELETE /api/users/:id`**: Remove a user from the system directory.

### Clients Directory (Administrators / Advisors directory)
* **`GET /api/clients`**: Search and retrieve clients list, filtering by search string or company.
* **`POST /api/clients`**: Create a new client profile.
* **`PUT /api/clients/:id`**: Update company metadata or linked user profiles.
* **`DELETE /api/clients/:id`**: Delete client profiles.

### Audits & Project Assignment Lifecycle
* **`GET /api/admin/audits`**: List all audits. Optional query parameters:
  * `status`: filter by draft, unassigned, completed
  * `inspector_id`: filter by assigned advisor
  * `city`: filter by city
* **`POST /api/admin/audits`**: Initialize an audit record pre-assigning client and general location details.
* **`GET /api/admin/audits/:id`**: Retrieve complete payload for an inspection dossier (General, Structural, Installations lists).
* **`PUT /api/admin/audits/:id`**: Directly edit values for any field in the audit dossier from the backoffice interface.
* **`POST /api/admin/audits/:id/assign`**: Assign or update inspectors/checkers on a dossier.
  * *Request Body*: `{ "inspector_id": "uuid", "bid_intern_id": "uuid" }`

### Review & Quality Control (QA Checklist)
* **`POST /api/admin/audits/:id/reviews`**: Register reviewer feedback. Rejecting sets status to `REJECTED` and sends logs to the inspector. Approving sets status to `REVIEW_REQUESTED` (ready for registration).
  * *Request Body*: `{ "status": "APPROVED" | "REJECTED", "comments": "Rc calculations look off on Floor 1" }`
* **`GET /api/admin/audits/:id/reviews`**: View review comments history logs.

### Energy Label Registry (EP-Online Integration)
* **`POST /api/admin/audits/:id/register`**: Submit locked audit data to registry simulator (EP-Online endpoint). Generates index score, registers certified ID, compiles PDF report and stores results in `energy_index_results` table. Sets status to `COMPLETED`.
  * *Request Body*: `{ "calculation_standard": "NTA8800" }`
  * *Response*: `{ "energy_label": "A++", "energy_index": 0.62, "certificate_id": "EP-2026-9921", "registered_at": "..." }`
* **`GET /api/admin/audits/:id/certificate`**: Fetch generated certificate metadata.
