export const ALGEMEEN_STORAGE_KEY = 'algemeenData';

export type AlgemeenStoredData = {
  buildingType: string;
  position: string;
  location: string;
  numberOfFloors: number | null;
  city: string;
  hasKelder: boolean | null;
  hasKruipruimte: boolean | null;
  whichFloor: string | null;
  hasFloorPlans: boolean | null;
  renovationStatus: string;
  renovationYear: string;
  bouwjaar: string;
  floorArea: string;
  buurt: string;
  wijk: string;
  gemeente: string;
  gebouwhoogte: string;
  confirmedFields?: string[];
  fieldFlags?: string;
};

export function loadAlgemeenFromStorage(): Partial<AlgemeenStoredData> {
  try {
    const raw = localStorage.getItem(ALGEMEEN_STORAGE_KEY);
    if (!raw) return {};
    const p = JSON.parse(raw) as Record<string, unknown>;
    const out: Partial<AlgemeenStoredData> = {};

    if (typeof p.buildingType === 'string') out.buildingType = p.buildingType;
    if (typeof p.position === 'string') out.position = p.position;
    if (typeof p.location === 'string') out.location = p.location;
    if (typeof p.numberOfFloors === 'number' && !Number.isNaN(p.numberOfFloors)) {
      out.numberOfFloors = Math.min(10, Math.max(1, p.numberOfFloors));
    } else if (p.numberOfFloors === null) {
      out.numberOfFloors = null;
    }
    if (typeof p.city === 'string') out.city = p.city;
    if (typeof p.hasKelder === 'boolean') out.hasKelder = p.hasKelder;
    if (typeof p.hasKruipruimte === 'boolean') out.hasKruipruimte = p.hasKruipruimte;
    if (typeof p.whichFloor === 'string') out.whichFloor = p.whichFloor;
    else if (p.whichFloor === null) out.whichFloor = null;
    if (p.hasFloorPlans === true || p.hasFloorPlans === false) out.hasFloorPlans = p.hasFloorPlans;
    if (typeof p.renovationStatus === 'string') out.renovationStatus = p.renovationStatus;
    if (typeof p.renovationYear === 'string') out.renovationYear = p.renovationYear;
    if (typeof p.bouwjaar === 'string') out.bouwjaar = p.bouwjaar;
    if (typeof p.floorArea === 'string') out.floorArea = p.floorArea;
    if (typeof p.buurt === 'string') out.buurt = p.buurt;
    if (typeof p.wijk === 'string') out.wijk = p.wijk;
    if (typeof p.gemeente === 'string') out.gemeente = p.gemeente;
    if (typeof p.gebouwhoogte === 'string') out.gebouwhoogte = p.gebouwhoogte;
    if (Array.isArray(p.confirmedFields)) out.confirmedFields = p.confirmedFields.map(String);
    if (typeof p.fieldFlags === 'string') out.fieldFlags = p.fieldFlags;

    return out;
  } catch {
    return {};
  }
}

export function saveAlgemeenToStorage(data: AlgemeenStoredData): void {
  try {
    localStorage.setItem(ALGEMEEN_STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* ignore quota / private mode */
  }
}

export function isApartmentBuildingType(buildingType: string | null | undefined): boolean {
  return (
    buildingType === 'Woning in een appartementencomplex' ||
    buildingType ===
      'Woning in een appartementencomplex met niet zelfstandige wooneenheden met eigen adressen'
  );
}

export function mergeAlgemeenInStorage(patch: Partial<AlgemeenStoredData>): void {
  const existing = loadAlgemeenFromStorage();
  saveAlgemeenToStorage({
    buildingType: existing.buildingType ?? 'Eengezinswoning',
    position: existing.position ?? 'Vrijstaand',
    location: existing.location ?? 'Hellend Dak',
    numberOfFloors: existing.numberOfFloors ?? null,
    city: existing.city ?? '',
    hasKelder: existing.hasKelder ?? null,
    hasKruipruimte: existing.hasKruipruimte ?? null,
    whichFloor: existing.whichFloor ?? null,
    hasFloorPlans: existing.hasFloorPlans ?? null,
    renovationStatus: existing.renovationStatus ?? 'Nee',
    renovationYear: existing.renovationYear ?? '',
    bouwjaar: existing.bouwjaar ?? '',
    floorArea: existing.floorArea ?? '',
    buurt: existing.buurt ?? '',
    wijk: existing.wijk ?? '',
    gemeente: existing.gemeente ?? '',
    gebouwhoogte: existing.gebouwhoogte ?? '',
    confirmedFields: existing.confirmedFields ?? [],
    fieldFlags: existing.fieldFlags ?? '',
    ...patch,
  });
}

export type MappedAlgemeenExtras = {
  vloerenType?: string;
  wandenType?: string;
  leidingdoorvoeren?: string;
  avr?: string;
  streetviewUrl?: string;
  latitude?: string | null;
  longitude?: string | null;
  sv_heading?: string | null;
  sv_pitch?: string | null;
  sv_zoom?: string | null;
};

const VALID_ALGEMEEN_BUILDING_TYPES = [
  'Eengezinswoning',
  'Woning in een appartementencomplex',
  'Eengezinswoning met niet zelfstandig wooneenheden met eigen adressen',
  'Woning in een appartementencomplex met niet zelfstandige wooneenheden met eigen adressen',
];

function pickNonEmpty(...sources: any[]): string {
  for (const s of sources) {
    if (s !== undefined && s !== null) {
      const str = String(s).trim();
      if (str !== '' && str !== 'NULL' && str !== 'null' && str !== 'Onbekend') {
        return str;
      }
    }
  }
  return '';
}

function parseGboString(raw: any): string {
  if (raw === undefined || raw === null) return '';
  const str = String(raw).trim();
  if (!str || str === '[]' || str === '[""]') return '';
  try {
    const parsed = JSON.parse(str);
    if (Array.isArray(parsed)) {
      const first = parsed.find((x) => x !== undefined && x !== null && String(x).trim() !== '');
      return first !== undefined ? String(first).trim() : '';
    }
  } catch {
    /* raw string */
  }
  return str;
}

export function normalizeCsvBuildingType(rawType: string): string {
  const s = (rawType || '').trim();
  if (!s) return '';
  if (VALID_ALGEMEEN_BUILDING_TYPES.includes(s)) return s;
  const low = s.toLowerCase();
  if (low === 'appartementsrecht' || low.includes('appartement')) {
    return low.includes('niet zelfstandig')
      ? 'Woning in een appartementencomplex met niet zelfstandige wooneenheden met eigen adressen'
      : 'Woning in een appartementencomplex';
  }
  if (low === 'woonhuis' || low.includes('eengezins')) {
    return low.includes('niet zelfstandig')
      ? 'Eengezinswoning met niet zelfstandig wooneenheden met eigen adressen'
      : 'Eengezinswoning';
  }
  return s;
}

export function normalizeCsvPosition(rawLigging: string, rawSubtype: string, buildingType: string): string {
  const isApt = isApartmentBuildingType(buildingType);
  const validPositions = isApt
    ? ['Kop-eind-of hoekligging', 'Tussenligging']
    : ['Vrijstaand', 'Kop-eind-of hoekligging', 'Tussenligging', 'Twee onder een kap'];

  for (const cand of [rawLigging, rawSubtype]) {
    const c = (cand || '').trim();
    if (!c) continue;
    if (validPositions.includes(c)) return c;
    const low = c.toLowerCase();
    if (!isApt && low.includes('vrijstaand')) return 'Vrijstaand';
    if (!isApt && (low.includes('twee') || low.includes('2 onder 1'))) return 'Twee onder een kap';
    if (low.includes('hoek') || low.includes('eind') || low.includes('kop')) return 'Kop-eind-of hoekligging';
    if (low.includes('tussenwoning') || low === 'tussenligging') return 'Tussenligging';
  }
  return '';
}

export function normalizeCsvLocation(rawDaktype: string, rawLigging: string, buildingType: string): string {
  const isApt = isApartmentBuildingType(buildingType);
  const validLocations = isApt
    ? ['Onderste verdieping', 'Tussenverdieping', 'Bovenste verdieping', 'Onderste verdieping met dak']
    : ['Hellend Dak', 'Deels plat dak', 'Plat dak / zonder kap'];

  for (const cand of [rawDaktype, isApt ? rawLigging : '']) {
    const c = (cand || '').trim();
    if (!c) continue;
    if (validLocations.includes(c)) return c;
    const low = c.toLowerCase();
    if (isApt) {
      if ((low.includes('onderste') && low.includes('dak')) || (low.includes('beneden') && low.includes('kap'))) {
        return 'Onderste verdieping met dak';
      }
      if (low.includes('onderste') || low.includes('beneden')) return 'Onderste verdieping';
      if (low.includes('tussenverdieping')) return 'Tussenverdieping';
      if (low.includes('bovenste') || low.includes('dakappartement') || low.includes('(dak)')) {
        return 'Bovenste verdieping';
      }
    } else {
      if (low.includes('deels') && low.includes('plat')) return 'Deels plat dak';
      if (low.includes('plat')) return 'Plat dak / zonder kap';
      if (low.includes('hellend') || low.includes('zadel')) return 'Hellend Dak';
    }
  }
  return '';
}

/**
 * Maps PostgreSQL / CSV building_details rows (owner > master > consolidated)
 * into Bewoner AlgemeenStoredData while preserving CSV master fields.
 */
export function mapBuildingDetailsToAlgemeen(
  primary: any = {},
  master: any = {},
  consolidated: any = {},
): Partial<AlgemeenStoredData> & MappedAlgemeenExtras {
  const rawType = pickNonEmpty(primary?.gebouwtype, master?.gebouwtype, consolidated?.gebouwtype);
  const buildingType = normalizeCsvBuildingType(rawType) || 'Eengezinswoning';

  const rawLigging = pickNonEmpty(primary?.ligging, master?.ligging, consolidated?.ligging);
  const rawSubtype = pickNonEmpty(primary?.subtype, master?.subtype, consolidated?.subtype);
  const rawDaktype = pickNonEmpty(primary?.daktype, master?.daktype, consolidated?.daktype);

  const position =
    normalizeCsvPosition(rawLigging, rawSubtype, buildingType) ||
    (isApartmentBuildingType(buildingType) ? 'Tussenligging' : 'Vrijstaand');
  const location =
    normalizeCsvLocation(rawDaktype, rawLigging, buildingType) ||
    (isApartmentBuildingType(buildingType) ? 'Tussenverdieping' : 'Hellend Dak');

  const rawFloors = [primary?.number_of_floors, master?.number_of_floors, consolidated?.number_of_floors].find(
    (v) => v !== undefined && v !== null && String(v).trim() !== '',
  );
  const numberOfFloors =
    rawFloors !== undefined && !Number.isNaN(Number(rawFloors)) ? parseInt(String(rawFloors), 10) : 2;

  const rawStartFloor = [primary?.start_floor, master?.start_floor, consolidated?.start_floor].find(
    (v) => v !== undefined && v !== null && String(v).trim() !== '',
  );
  let whichFloor: string | null = null;
  if (rawStartFloor !== undefined) {
    const sf = Number(rawStartFloor);
    if (sf === -1) whichFloor = 'Kelder';
    else if (sf === 0) whichFloor = 'Begane grond';
    else if (!Number.isNaN(sf)) whichFloor = `${sf}e verdieping`;
  }

  const rawBasement = pickNonEmpty(primary?.basement, master?.basement, consolidated?.basement);
  const rawCrawl = pickNonEmpty(primary?.crawling_space, master?.crawling_space, consolidated?.crawling_space);
  const rawFp = pickNonEmpty(primary?.has_floor_plans, master?.has_floor_plans, consolidated?.has_floor_plans);

  const gbo =
    parseGboString(primary?.gbo_ts) ||
    parseGboString(master?.gbo_ts) ||
    parseGboString(consolidated?.gbo_ts) ||
    '';

  const wijk = pickNonEmpty(primary?.wijk, master?.wijk, consolidated?.wijk);
  const neighborhood = pickNonEmpty(primary?.neighborhood, master?.neighborhood, consolidated?.neighborhood);
  const gemeente = pickNonEmpty(
    primary?.gemeent,
    primary?.gemeente,
    master?.gemeent,
    master?.gemeente,
    consolidated?.gemeent,
    consolidated?.gemeente,
  );
  const rawAvr = [primary?.aantal_avr, master?.aantal_avr, consolidated?.aantal_avr].find(
    (v) => v !== undefined && v !== null && String(v).trim() !== '',
  );

  return {
    buildingType,
    position,
    location,
    numberOfFloors,
    city: pickNonEmpty(primary?.plaats, master?.plaats, consolidated?.plaats),
    hasKelder: rawBasement ? rawBasement === 'Ja' : null,
    hasKruipruimte: rawCrawl ? rawCrawl === 'Ja' : null,
    whichFloor,
    hasFloorPlans: rawFp ? rawFp === 'Ja' : null,
    renovationStatus: pickNonEmpty(primary?.renovation_status, master?.renovation_status, consolidated?.renovation_status) || 'Nee',
    renovationYear: pickNonEmpty(primary?.renovation_year, master?.renovation_year, consolidated?.renovation_year),
    bouwjaar: pickNonEmpty(primary?.bouwjaar, master?.bouwjaar, consolidated?.bouwjaar),
    floorArea: gbo,
    buurt: neighborhood || wijk,
    wijk,
    gemeente,
    gebouwhoogte: pickNonEmpty(primary?.gebouwhoogte, master?.gebouwhoogte, consolidated?.gebouwhoogte),
    vloerenType: pickNonEmpty(primary?.vloeren_type, master?.vloeren_type, consolidated?.vloeren_type) || 'Licht',
    wandenType: pickNonEmpty(primary?.wanden_type, master?.wanden_type, consolidated?.wanden_type) || 'Licht',
    leidingdoorvoeren: pickNonEmpty(primary?.leitungdoorvoeren, master?.leitungdoorvoeren, consolidated?.leitungdoorvoeren),
    avr: rawAvr !== undefined ? String(rawAvr) : '',
    streetviewUrl: pickNonEmpty(primary?.streetview_url, master?.streetview_url, consolidated?.streetview_url),
    latitude: primary?.latitude || master?.latitude || consolidated?.latitude || null,
    longitude: primary?.longitude || master?.longitude || consolidated?.longitude || null,
    sv_heading: primary?.sv_heading || master?.sv_heading || consolidated?.sv_heading || null,
    sv_pitch: primary?.sv_pitch || master?.sv_pitch || consolidated?.sv_pitch || null,
    sv_zoom: primary?.sv_zoom || master?.sv_zoom || consolidated?.sv_zoom || null,
  };
}
