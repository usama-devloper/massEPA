/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ConstructionRow {
  id: string;
  type: 'Deur' | 'Raam' | 'Paneel' | 'Gevel' | 'Vloer' | 'Dak';
  naam: string;
  locatie?: string;
  invoer?: string;
  isolatie?: string;
  kozijn?: string;
  glas?: string;
  merk?: string;
  type_desc?: string;
  dakType?: string;
  orientation?: string;
  area?: string;
  dikte?: string;
  bouwjaar?: string;
  rc?: string;
  rcWw?: string;
  rcWb?: string;
  rcWbWater?: string;
  uNiet?: string;
  uGren?: string;
  g?: string;
  gInvoer?: string;
  code?: string;
  photoUrl?: string;
  photoTag?: string;
  uWaarde?: string;
  fieldFlags?: string;
}

export interface KozijnRow {
  id: string;
  gevel: string;
  naam: string;
  width: string;
  height: string;
  area: string;
  constructieId: string;
  fieldFlags?: string;
}

/**
 * Base interface for any installation (verwarming, ventilatie, tapwater, koeling, zonnepanelen).
 * Specific fields are dynamic; they will be present according to the installation type.
 */
export interface InstallationBase {
  id?: string;
  installation_id?: string;
  photo_url?: string;
  // allow any other fields specific to the installation type
  [key: string]: any;
}

export interface InspectionData {
  algemeen: {
    woning: {
      bouwfase: string;
      opname: string;
      adres: string;
      gebouwtype: string;
      subtype: string;
      ligging: string;
      daktype: string;
      gebouwhoogte: string;
      postcode: string;
      pandId: string;
      vboId: string;
      plaats: string;
      wijk: string;
      gemeent: string;
      technischComplex: string;
      financieelComplex: string;
      svbStatus: string;
      bron: string;
      bouwjaar?: string;
      start_floor?: number;
      number_of_floors?: number;
      basement?: string;
      crawling_space?: string;
      has_floor_plans?: string;
      floorplan_questions?: string;
    };
    bewoner: {
      nummer: string;
      persoon: string;
      adres: string;
      postcode: string;
      plaats: string;
      telefoon: string;
      email: string;
    };
    inspector: {
      adviseur: string;
      adres: string;
      postcode: string;
      plaats: string;
      telefoon: string;
      email: string;
      certificaathouder: string;
      gebruiker: string;
      opnamedatum: string;
      invoerdatum: string;
    };
    technical: {
      gboTs: string[];
      leidingdoorvoeren: string;
      aantal: string;
      avr: string;
    };
    bidIntern: {
      fullName: string;
      phoneNumber: string;
      email: string;
      contactAddress: string;
    };
  };
  constructies: ConstructionRow[];
  kozijnen: KozijnRow[];
  verwarming: InstallationBase[];
  ventilatie: InstallationBase[];
  tapwater: InstallationBase[];
  koeling: InstallationBase[];
  zonnepanelen: InstallationBase[];
  rooms?: {
    id: string;
    audit_id: string;
    floor_key: string;
    room_name: string;
    is_custom: number;
  }[];
}

export type ViewType =
  | 'login'
  | 'inventory'
  | 'dashboard'
  | 'identificatie'
  | 'algemeen'
  | 'constructie'
  | 'installatie'
  | 'geometry'
  | 'geometry-overstek'
  | 'geometry-bouwkundig'
  | 'geometry-kozijn'
  | 'bouwkundig-gevel'
  | 'bouwkundig-vloer'
  | 'bouwkundig-dak'
  | 'bewoner'
  | 'inspector'
  | 'bid-intern'
  | 'woningdossier'
  | 'invoersheet'
  | 'user-management'
  | 'client-management'
  | 'role-management'
  | 'building-details-management'
  | 'installation-library-management'
  | 'room-management'
  | 'photo-management';

export interface Role {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  email: string;
  full_name?: string;
  phone_number?: string;
  profile_picture?: string;
  role: string;
  active_role?: 'CLIENT' | 'BID_INTERN' | 'BACK_OFFICE' | 'INSPECTOR' | 'ADMIN';
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  user_id?: string;
  full_name: string;
  email?: string;
  phone?: string;
  address?: string;
  straatnaam?: string;
  house_number?: string;
  toev?: string;
  postcode?: string;
  woonplaats?: string;
  company_name?: string;
  advisor_name?: string;
  certificaathouder?: string;
  created_at: string;
  updated_at: string;
}

export interface BuildingDetailsLevel {
  audit_id: string;
  adres?: string;
  postcode?: string;
  plaats?: string;
  wijk?: string;
  neighborhood?: string;
  gemeent?: string;
  bouwfase?: string;
  opname?: string;
  svb_status?: string;
  bron?: string;
  gebouwtype?: string;
  subtype?: string;
  ligging?: string;
  daktype?: string;
  gebouwhoogte?: string;
  gbo_ts?: string;
  leitungdoorvoeren?: string;
  aantal_avr?: number;
  renovation_status?: string;
  renovation_year?: string;
  bouwjaar?: string;
  pand_id?: string;
  vbo_id?: string;
  start_floor?: number;
  number_of_floors?: number;
  basement?: string;
  crawling_space?: string;
  has_floor_plans?: string;
  floorplan_questions?: string;
  updated_at: string;
}

export interface MultiLevelBuildingDetails {
  master?: BuildingDetailsLevel;
  owner?: BuildingDetailsLevel;
  inspector?: BuildingDetailsLevel;
  intern?: BuildingDetailsLevel;
  backoffice?: BuildingDetailsLevel;
}

export interface BuildingDetailsChangeLog {
  id: string;
  audit_id: string;
  level: string;
  field_name: string;
  old_value?: string;
  new_value?: string;
  changed_by_user_id?: string;
  changed_by_role?: string;
  timestamp: string;
  changed_by_name?: string;
}

 * SPDX-License-Identifier: Apache-2.0
 */

export interface ConstructionRow {
  id: string;
  type: 'Deur' | 'Raam' | 'Paneel' | 'Gevel' | 'Vloer' | 'Dak';
  naam: string;
  locatie?: string;
  invoer?: string;
  isolatie?: string;
  kozijn?: string;
  glas?: string;
  merk?: string;
  type_desc?: string;
  dakType?: string;
  orientation?: string;
  area?: string;
  dikte?: string;
  bouwjaar?: string;
  rc?: string;
  rcWw?: string;
  rcWb?: string;
  rcWbWater?: string;
  uNiet?: string;
  uGren?: string;
  g?: string;
  gInvoer?: string;
  code?: string;
  photoUrl?: string;
  photoTag?: string;
  uWaarde?: string;
  fieldFlags?: string;
}

export interface KozijnRow {
  id: string;
  gevel: string;
  naam: string;
  width: string;
  height: string;
  area: string;
  constructieId: string;
  fieldFlags?: string;
}

export interface InspectionData {
  algemeen: {
    woning: {
      bouwfase: string;
      opname: string;
      adres: string;
      gebouwtype: string;
      subtype: string;
      ligging: string;
      daktype: string;
      gebouwhoogte: string;
      postcode: string;
      pandId: string;
      vboId: string;
      plaats: string;
      wijk: string;
      gemeent: string;
      technischComplex: string;
      financieelComplex: string;
      svbStatus: string;
      bron: string;
      bouwjaar?: string;
      start_floor?: number;
      number_of_floors?: number;
      basement?: string;
      crawling_space?: string;
      has_floor_plans?: string;
      floorplan_questions?: string;
    };
    bewoner: {
      nummer: string;
      persoon: string;
      adres: string;
      postcode: string;
      plaats: string;
      telefoon: string;
      email: string;
    };
    inspector: {
      adviseur: string;
      adres: string;
      postcode: string;
      plaats: string;
      telefoon: string;
      email: string;
      certificaathouder: string;
      gebruiker: string;
      opnamedatum: string;
      invoerdatum: string;
    };
    technical: {
      gboTs: string[];
      leidingdoorvoeren: string;
      aantal: string;
      avr: string;
    };
    bidIntern: {
      fullName: string;
      phoneNumber: string;
      email: string;
      contactAddress: string;
    };
  };
  constructies: ConstructionRow[];
  kozijnen: KozijnRow[];

export interface InstallationBase {
  id?: string;
  installation_id?: string;
  photo_url?: string;
  // dynamic fields per installation type
  [key: string]: any;
}

  installation_id?: string;
  photo_url?: string;
  // other fields are dynamic per type
  [key: string]: any;
}

export interface InspectionData {
  algemeen: {
    woning: {
      bouwfase: string;
      opname: string;
      adres: string;
      gebouwtype: string;
      subtype: string;
      ligging: string;
      daktype: string;
      gebouwhoogte: string;
      postcode: string;
      pandId: string;
      vboId: string;
      plaats: string;
      wijk: string;
      gemeent: string;
      technischComplex: string;
      financieelComplex: string;
      svbStatus: string;
      bron: string;
      bouwjaar?: string;
      start_floor?: number;
      number_of_floors?: number;
      basement?: string;
      crawling_space?: string;
      has_floor_plans?: string;
      floorplan_questions?: string;
    };
    bewoner: {
      nummer: string;
      persoon: string;
      adres: string;
      postcode: string;
      plaats: string;
      telefoon: string;
      email: string;
    };
    inspector: {
      adviseur: string;
      adres: string;
      postcode: string;
      plaats: string;
      telefoon: string;
      email: string;
      certificaathouder: string;
      gebruiker: string;
      opnamedatum: string;
      invoerdatum: string;
    };
    technical: {
      gboTs: string[];
      leidingdoorvoeren: string;
      aantal: string;
      avr: string;
    };
    bidIntern: {
      fullName: string;
      phoneNumber: string;
      email: string;
      contactAddress: string;
    };
  };
  constructies: ConstructionRow[];
  kozijnen: KozijnRow[];
  verwarming: InstallationBase[];
  ventilatie: InstallationBase[];
  tapwater: InstallationBase[];
  koeling: InstallationBase[];
  zonnepanelen: InstallationBase[];
  rooms?: {
    id: string;
    audit_id: string;
    floor_key: string;
    room_name: string;
    is_custom: number;
  }[];
}

    systeem: string;
    merk_type: string;
    specs_bcrg: string;
    type_opwekker: string;
    type_toestel: string;
    photo_url?: string;
    installation_id?: string;
    distributiemedium: string;
    water_temp: string;
    afgiftesysteem: string;
    code: string;
    regeling: string;
    field_flags?: string;
  };
  ventilatie: {
    systeem: string;
    merk_type: string;
    specs_bcrg: string;
    ventilatiesysteem: string;
    subsysteem: string;
    luchtdichtheid: string;
    ventilatoren: string;
    type_ventilator: string;
    code: string;
    field_flags?: string;
  };
  tapwater: {
    systeem: string;
    merk_type: string;
    specs_bcrg: string;
    type_installatie: string;
    type_opwekker: string;
    photo_url?: string;
    installation_id?: string;
    code: string;
    afgiftde_keuken?: string;
    afgifte_keuken: string;
    afgifte_badkamer: string;
    circulatieleiding: string;
    dwtw: string;
    field_flags?: string;
  };
  koeling: {
    systeem: string;
    merk_type: string;
    specs_bcrg: string;
    type_installatie: string;
    expansie: string;
    code: string;
    distributiemedium: string;
    water_temp: string;
    afgiftesysteem: string;
    regeling: string;
    field_flags?: string;
  };
  zonnepanelen: {
    systeem: string;
    merk_type: string;
    specs_bcrg: string;
    aantal: string;
    hellingshook: string;
    code: string;
    opp_per_panelen: string;
    wattpiekvermogen: string;
    bouwintegratie: string;
    field_flags?: string;
  };
  rooms?: {
    id: string;
    audit_id: string;
    floor_key: string;
    room_name: string;
    is_custom: number;
  }[];
}

export type ViewType = 'login' | 'inventory' | 'dashboard' | 'identificatie' | 'algemeen' | 'constructie' | 'installatie' | 'geometry' | 'geometry-overstek' | 'geometry-bouwkundig' | 'geometry-kozijn' | 'bouwkundig-gevel' | 'bouwkundig-vloer' | 'bouwkundig-dak' | 'bewoner' | 'inspector' | 'bid-intern' | 'woningdossier' | 'invoersheet' | 'user-management' | 'client-management' | 'role-management' | 'building-details-management' | 'installation-library-management' | 'room-management' | 'photo-management';

export interface Role {
  id: string;
  name: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  email: string;
  full_name?: string;
  phone_number?: string;
  profile_picture?: string;
  role: string;
  active_role?: 'CLIENT' | 'BID_INTERN' | 'BACK_OFFICE' | 'INSPECTOR' | 'ADMIN';
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  user_id?: string;
  full_name: string;
  email?: string;
  phone?: string;
  address?: string;
  straatnaam?: string;
  house_number?: string;
  toev?: string;
  postcode?: string;
  woonplaats?: string;
  company_name?: string;
  advisor_name?: string;
  certificaathouder?: string;
  created_at: string;
  updated_at: string;
}

export interface BuildingDetailsLevel {
  audit_id: string;
  adres?: string;
  postcode?: string;
  plaats?: string;
  wijk?: string;
  neighborhood?: string;
  gemeent?: string;
  bouwfase?: string;
  opname?: string;
  svb_status?: string;
  bron?: string;
  gebouwtype?: string;
  subtype?: string;
  ligging?: string;
  daktype?: string;
  gebouwhoogte?: string;
  gbo_ts?: string;
  leitungdoorvoeren?: string;
  aantal_avr?: number;
  renovation_status?: string;
  renovation_year?: string;
  bouwjaar?: string;
  pand_id?: string;
  vbo_id?: string;
  start_floor?: number;
  number_of_floors?: number;
  basement?: string;
  crawling_space?: string;
  has_floor_plans?: string;
  floorplan_questions?: string;
  updated_at: string;
}

export interface MultiLevelBuildingDetails {
  master?: BuildingDetailsLevel;
  owner?: BuildingDetailsLevel;
  inspector?: BuildingDetailsLevel;
  intern?: BuildingDetailsLevel;
  backoffice?: BuildingDetailsLevel;
}

export interface BuildingDetailsChangeLog {
  id: string;
  audit_id: string;
  level: string;
  field_name: string;
  old_value?: string;
  new_value?: string;
  changed_by_user_id?: string;
  changed_by_role?: string;
  timestamp: string;
  changed_by_name?: string;
}



