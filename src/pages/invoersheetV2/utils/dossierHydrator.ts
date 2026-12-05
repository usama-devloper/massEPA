export function harmonizeInstallationCardSpecs(cards: any[]): any[] {
  if (!Array.isArray(cards)) return cards;

  return cards.map(card => {
    if (!card || !card.category || !Array.isArray(card.specs)) return card;

    const specs = [...card.specs];

    if (card.category === 'heating') {
      let updated = specs.map(s => {
        if (s.label === 'Merk & Type') return { ...s, label: 'Brand & Type' };
        if (s.label === 'Watertemperatuur') return { ...s, label: 'Wateraanvoertemperatuur' };
        return s;
      });

      const hasBcrg = updated.some(s => s.label.toLowerCase() === 'bcrg');
      if (!hasBcrg) {
        const brandIdx = updated.findIndex(s => s.label.toLowerCase().includes('brand') || s.label.toLowerCase().includes('merk'));
        const insertIdx = brandIdx !== -1 ? brandIdx + 1 : 2;
        updated.splice(insertIdx, 0, { label: 'BCRG', value: card.bcrg || '-', bcrg: card.bcrg || undefined, highlight: true });
      }

      const order = [
        'systeem',
        'brand & type',
        'bcrg',
        'locatie (bewoner)',
        'type opwekker',
        'distributiemedium',
        'wateraanvoertemperatuur',
        'afgiftesysteem',
        'regeling'
      ];

      updated.sort((a, b) => {
        const aIdx = order.indexOf(a.label.toLowerCase());
        const bIdx = order.indexOf(b.label.toLowerCase());
        if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
        if (aIdx !== -1) return -1;
        if (bIdx !== -1) return 1;
        return 0;
      });

      return { ...card, specs: updated };
    }

    if (card.category === 'ventilation') {
      let updated = specs.map(s => {
        if (s.label === 'Merk & Type') return { ...s, label: 'Brand & Type' };
        if (s.label === 'Type ventilator') return { ...s, label: 'Type elektromotor' };
        return s;
      });

      const hasBcrg = updated.some(s => s.label.toLowerCase() === 'bcrg');
      if (!hasBcrg) {
        const brandIdx = updated.findIndex(s => s.label.toLowerCase().includes('brand') || s.label.toLowerCase().includes('merk'));
        const insertIdx = brandIdx !== -1 ? brandIdx + 1 : 2;
        updated.splice(insertIdx, 0, { label: 'BCRG', value: card.bcrg || '-', bcrg: card.bcrg || undefined, highlight: true });
      }

      if (!updated.some(s => s.label.toLowerCase() === 'opgave ventilatoren')) {
        updated.push({ label: 'Opgave ventilatoren', value: 'Onbekend' });
      }
      if (!updated.some(s => s.label.toLowerCase() === 'type elektromotor')) {
        updated.push({ label: 'Type elektromotor', value: 'Wisselstroom' });
      }
      if (!updated.some(s => s.label.toLowerCase() === 'natuurlijke ventilatie')) {
        updated.push({ label: 'Natuurlijke ventilatie', value: 'Nee' });
      }

      const order = [
        'systeem',
        'brand & type',
        'bcrg',
        'sensor ruimtes (bewoner)',
        'ventilatiesysteem',
        'subsysteem',
        'luchtdichtheidsklasse',
        'opgave ventilatoren',
        'type elektromotor',
        'natuurlijke ventilatie'
      ];

      updated.sort((a, b) => {
        const aIdx = order.indexOf(a.label.toLowerCase());
        const bIdx = order.indexOf(b.label.toLowerCase());
        if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
        if (aIdx !== -1) return -1;
        if (bIdx !== -1) return 1;
        return 0;
      });

      return { ...card, specs: updated };
    }

    if (card.category === 'cooling') {
      let updated = specs.map(s => {
        if (s.label === 'Merk & Type') return { ...s, label: 'Brand & Type' };
        return s;
      });

      if (!updated.some(s => s.label.toLowerCase() === 'totaal gebruiksoppervlakte systeem')) {
        const sysIdx = updated.findIndex(s => s.label.toLowerCase() === 'systeem');
        const insertIdx = sysIdx !== -1 ? sysIdx + 1 : 1;
        updated.splice(insertIdx, 0, { label: 'Totaal gebruiksoppervlakte systeem', value: '0 m2' });
      }

      const refDefaults: Record<string, string> = {
        'systeem': 'Individueel',
        'totaal gebruiksoppervlakte systeem': '0 m2',
        'aantal opwekkers': 'Een',
        'brand & type': '-',
        'installatiejaar': '0',
        'type opwekker': 'Compressiekoeling',
        'expansie': 'Directe koeling in de ruimte (airconditioning)',
        'totaal vermogen opwekker [kw]': '0',
        'kwaliteitsverklaring koude opwekker': 'Nee',
        'rendement / eer [-]': '0',
        'code': '-',
        'distributiemedium': 'Water',
        'wateraanvoertemperatuur': 'Onbekend',
        'hoofdcirculatiepomp': 'Onbekend',
        'vermogen hoofdcirculatiepomp [w]': '0',
        'aantal bouwlagen leidingen': '0',
        'gekoelde ruimtes (bewoner)': '-',
        'type afgiftesysteem': 'Vloerkoeling',
        'type regeling afgiftesysteem': 'Standalone regeling'
      };

      const order = Object.keys(refDefaults);

      for (const [key, defaultVal] of Object.entries(refDefaults)) {
        if (!updated.some(s => s.label.toLowerCase() === key)) {
          const title = key === 'totaal gebruiksoppervlakte systeem' ? 'Totaal gebruiksoppervlakte systeem'
            : key === 'totaal vermogen opwekker [kw]' ? 'Totaal vermogen opwekker [kW]'
            : key === 'rendement / eer [-]' ? 'Rendement / EER [-]'
            : key === 'vermogen hoofdcirculatiepomp [w]' ? 'Vermogen hoofdcirculatiepomp [W]'
            : key === 'type afgiftesysteem' ? 'Type Afgiftesysteem'
            : key.charAt(0).toUpperCase() + key.slice(1);
          updated.push({ label: title, value: defaultVal });
        }
      }

      updated.sort((a, b) => {
        const aIdx = order.indexOf(a.label.toLowerCase());
        const bIdx = order.indexOf(b.label.toLowerCase());
        if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
        if (aIdx !== -1) return -1;
        if (bIdx !== -1) return 1;
        return 0;
      });

      return { ...card, specs: updated };
    }

    if (card.category === 'tapwater') {
      let updated = specs.map(s => {
        if (s.label === 'Merk & Type') return { ...s, label: 'Brand & Type' };
        if (s.label === 'Type opwekker') return { ...s, label: 'Opwekker' };
        if (s.label === 'Afgifte keuken') return { ...s, label: 'Afgiftesysteem keuken' };
        if (s.label === 'Afgifte badkamer') return { ...s, label: 'Afgiftesysteem badkamer' };
        return s;
      });

      const hasBcrg = updated.some(s => s.label.toLowerCase() === 'bcrg');
      if (!hasBcrg) {
        const brandIdx = updated.findIndex(s => s.label.toLowerCase().includes('brand') || s.label.toLowerCase().includes('merk'));
        const insertIdx = brandIdx !== -1 ? brandIdx + 1 : 2;
        updated.splice(insertIdx, 0, { label: 'BCRG', value: card.bcrg || '-', bcrg: card.bcrg || undefined, highlight: true });
      }

      if (!updated.some(s => s.label.toLowerCase() === 'aflevertemperatuur')) {
        updated.push({ label: 'Aflevertemperatuur', value: 'Onbekend' });
      }
      if (!updated.some(s => s.label.toLowerCase() === 'circulatieleiding aanwezig')) {
        updated.push({ label: 'Circulatieleiding aanwezig', value: 'Nee' });
      }

      const order = [
        'systeem',
        'brand & type',
        'bcrg',
        'locatie (bewoner)',
        'opwekker',
        'aflevertemperatuur',
        'afgiftesysteem keuken',
        'afgiftesysteem badkamer',
        'circulatieleiding aanwezig'
      ];

      updated.sort((a, b) => {
        const aIdx = order.indexOf(a.label.toLowerCase());
        const bIdx = order.indexOf(b.label.toLowerCase());
        if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
        if (aIdx !== -1) return -1;
        if (bIdx !== -1) return 1;
        return 0;
      });

      return { ...card, specs: updated };
    }

    if (card.category === 'solar') {
      // 1. Remove 'Systeem' if present (reference does not have Systeem for solar)
      let updated = specs.filter(s => s.label.toLowerCase() !== 'systeem');

      // 2. Normalize labels: 'Merk & Type' -> 'Brand & Type', 'Oriëntatie' -> 'Orientatie'
      updated = updated.map(s => {
        if (s.label === 'Merk & Type' || s.label.toLowerCase() === 'merk & type') {
          return { ...s, label: 'Brand & Type', highlight: true };
        }
        if (s.label === 'Oriëntatie') {
          return { ...s, label: 'Orientatie' };
        }
        if (s.label.toLowerCase() === 'brand & type') {
          return { ...s, label: 'Brand & Type', highlight: true };
        }
        if (s.label.toLowerCase() === 'wattpiekvermogen') {
          return { ...s, highlight: true };
        }
        return s;
      });

      // 3. Ensure BCRG is present with highlight: true and bcrg code
      const bcrgSpec = updated.find(s => s.label.toLowerCase() === 'bcrg');
      if (!bcrgSpec) {
        updated.push({
          label: 'BCRG',
          value: card.bcrg || '-',
          bcrg: card.bcrg || undefined,
          highlight: true
        });
      } else {
        bcrgSpec.highlight = true;
        if (!bcrgSpec.bcrg && bcrgSpec.value && bcrgSpec.value !== '-') {
          bcrgSpec.bcrg = bcrgSpec.value;
        }
      }

      // 4. Ensure other reference fields exist if missing
      if (!updated.some(s => s.label.toLowerCase() === 'hellingshoek')) {
        updated.push({ label: 'Hellingshoek', value: '0' });
      }
      if (!updated.some(s => s.label.toLowerCase() === 'aantal')) {
        updated.push({ label: 'Aantal', value: '0' });
      }
      if (!updated.some(s => s.label.toLowerCase() === 'orientatie' || s.label.toLowerCase() === 'oriëntatie')) {
        updated.push({ label: 'Orientatie', value: 'Z' });
      }
      if (!updated.some(s => s.label.toLowerCase() === 'wattpiekvermogen')) {
        updated.push({ label: 'Wattpiekvermogen', value: '0', highlight: true });
      }
      if (!updated.some(s => s.label.toLowerCase() === 'bouwintegratie')) {
        updated.push({ label: 'Bouwintegratie', value: 'Niet geventileerd: zonder luchtspouw' });
      }

      // 5. Sort strictly according to reference order:
      // 1. Brand & Type
      // 2. BCRG
      // 3. Hellingshoek
      // 4. Aantal
      // 5. Orientatie
      // 6. Wattpiekvermogen
      // 7. Bouwintegratie
      const order = [
        'brand & type',
        'bcrg',
        'hellingshoek',
        'aantal',
        'orientatie',
        'wattpiekvermogen',
        'bouwintegratie'
      ];

      updated.sort((a, b) => {
        const aIdx = order.indexOf(a.label.toLowerCase().replace('oriëntatie', 'orientatie'));
        const bIdx = order.indexOf(b.label.toLowerCase().replace('oriëntatie', 'orientatie'));
        if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
        if (aIdx !== -1) return -1;
        if (bIdx !== -1) return 1;
        return 0;
      });

      return {
        ...card,
        sectionTitle: card.sectionTitle ? card.sectionTitle.replace('Zonne-energie', 'Zonne-Energie') : 'Zonne-Energie',
        specs: updated
      };
    }

    if (card.category === 'window') {
      // 1. Remove obsolete placeholder fields
      let updated = specs.filter(s => {
        const l = s.label.toLowerCase();
        return l !== 'grenst aan' && l !== 'natuurlijke ventilatie';
      });

      // 2. Normalize labels
      updated = updated.map(s => {
        const l = s.label.toLowerCase();
        if (l === 'merk & type' || l === 'merk en type') return { ...s, label: 'Brand & Type' };
        if (l === 'u waarde' || l === 'u-value' || l === 'uvalue') return { ...s, label: 'U-waarde' };
        if (l === 'g-waarde' || l === 'g-value' || l === 'gwaarde' || l === 'g [-] (g-waarde)') return { ...s, label: 'g [-]' };
        if (l === 'overstek' || l === 'belemmering' || l === 'overhang & obstruction') return { ...s, label: 'Overstek & Belemmering' };
        if (l === 'sun shading' || l === 'zonwering aanwezig') return { ...s, label: 'Zonwering' };
        if (l === 'insulation present') return { ...s, label: 'Isolatie aanwezig' };
        if (l === 'input method') return { ...s, label: 'Invoermethode' };
        return s;
      });

      // 3. Ensure all 8 reference fields exist with proper defaults matching reference
      const isWcOrToilet = Boolean(
        (card.spaceName && (card.spaceName.toLowerCase().includes('wc') || card.spaceName.toLowerCase().includes('toilet'))) ||
        (card.id && (card.id.toLowerCase().includes('wc') || card.id.toLowerCase().includes('toilet')))
      );

      if (!updated.some(s => s.label.toLowerCase() === 'brand & type')) {
        updated.unshift({ label: 'Brand & Type', value: card.brand || 'K-Vision HR++' });
      } else {
        const bt = updated.find(s => s.label.toLowerCase() === 'brand & type');
        if (bt && (!bt.value || bt.value === '-')) {
          bt.value = 'K-Vision HR++';
        }
      }
      
      const oppIndex = updated.findIndex(s => s.label.toLowerCase() === 'oppervlakte' || s.label.toLowerCase() === 'area');
      if (oppIndex === -1) {
        updated.push({
          label: 'Oppervlakte',
          value: isWcOrToilet ? '0.82 m2' : '2.58 m2',
          length: isWcOrToilet ? '0.63' : '1.83',
          width: isWcOrToilet ? '1.30' : '1.41'
        });
      } else {
        const opp = updated[oppIndex];
        if (!opp.length && !opp.width) {
          if (opp.value === '18.50 m2' || opp.value === '18.5 m2' || opp.value === '0 m2' || !opp.value) {
            opp.value = isWcOrToilet ? '0.82 m2' : '2.58 m2';
            opp.length = isWcOrToilet ? '0.63' : '1.83';
            opp.width = isWcOrToilet ? '1.30' : '1.41';
          }
        }
      }

      if (!updated.some(s => s.label.toLowerCase() === 'invoermethode')) {
        updated.push({ label: 'Invoermethode', value: 'Decision Tree' });
      }
      if (!updated.some(s => s.label.toLowerCase() === 'isolatie aanwezig')) {
        updated.push({ label: 'Isolatie aanwezig', value: 'Nee' });
      }
      if (!updated.some(s => s.label.toLowerCase() === 'u-waarde')) {
        updated.push({ label: 'U-waarde', value: '1.10' });
      }
      if (!updated.some(s => s.label.toLowerCase() === 'g [-]')) {
        updated.push({ label: 'g [-]', value: '0.46' });
      }
      if (!updated.some(s => s.label.toLowerCase() === 'overstek & belemmering')) {
        updated.push({ label: 'Overstek & Belemmering', value: 'Minimal obstruction' });
      }
      if (!updated.some(s => s.label.toLowerCase() === 'zonwering')) {
        updated.push({ label: 'Zonwering', value: 'Geen zonwering' });
      }

      // 4. Sort strictly according to reference order:
      const order = [
        'brand & type',
        'oppervlakte',
        'invoermethode',
        'isolatie aanwezig',
        'u-waarde',
        'g [-]',
        'overstek & belemmering',
        'zonwering'
      ];

      updated.sort((a, b) => {
        const aIdx = order.indexOf(a.label.toLowerCase());
        const bIdx = order.indexOf(b.label.toLowerCase());
        if (aIdx !== -1 && bIdx !== -1) return aIdx - bIdx;
        if (aIdx !== -1) return -1;
        if (bIdx !== -1) return 1;
        return 0;
      });

      return {
        ...card,
        sectionTitle: card.sectionTitle === 'Ruimte & Installaties' ? 'Kozijn' : (card.sectionTitle || 'Kozijn'),
        specs: updated
      };
    }

    return card;
  });
}


import { ProjectDossier, BagIdentification, EnvelopeElement, InstallationSystem } from '../types';
import { initialProjectDossier } from '../data/mockDossier';
import { FacadeGeometry, KozijnDetail, FACADE_GEOMETRY_DATA } from '../data/facadeGeometryData';
import { InteriorSpaceCard, SpacePhoto, INTERIOR_SPACES_DATA } from '../data/interiorSpacesData';
import { InspectionData, User } from '../../backoffice/backofficeTypes';
import { loadAppSnapshot } from '../../../storage/appSnapshot';
import { loadAlgemeenFromStorage } from '../../../storage/algemeenData';
import { loadPhotoCaptureFromStorage, PhotoCaptureStoredData } from '../../../storage/photoCaptureData';
import { loadInstallatieFromStorage } from '../../../storage/installatieData';
import { idbGet } from '../../../storage/idbKv';
import { getPhotoDisplayUrl } from '../../../services/api';
import { resolvePropertyMapPresentation } from '../../../utils/propertyMap';

function getStoredInspectionData(): InspectionData | null {
  try {
    const raw = localStorage.getItem('mepa_inspection_data');
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Failed to parse mepa_inspection_data from localStorage:', e);
  }
  return null;
}

function getStoredLegacyFormData(): any | null {
  try {
    const raw = localStorage.getItem('buildingID_formData');
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return null;
}

function normalizeRoomDisplayName(roomKey: string): { displayName: string; roomType: string; badge: string; icon: string } {
  const upper = roomKey.trim().toUpperCase();
  if (upper.includes('WOONKAMER') || upper.includes('LIVING')) {
    return { displayName: 'Woonkamer', roomType: 'Woonkamer', badge: '(WOON)', icon: 'Home' };
  }
  if (upper.includes('KEUKEN') || upper.includes('KITCHEN')) {
    return { displayName: 'Keuken', roomType: 'Keuken', badge: '(KEUK)', icon: 'Layers' };
  }
  if (upper.includes('SLAAPKAMER') || upper.includes('BEDROOM')) {
    const match = upper.match(/\d+/);
    const num = match ? ` ${match[0]}` : '';
    return { displayName: `Slaapkamer${num}`, roomType: 'Slaapkamer', badge: '(SLAAP)', icon: 'Layers' };
  }
  if (upper.includes('BADKAMER') || upper.includes('BATHROOM')) {
    return { displayName: 'Badkamer', roomType: 'Badkamer', badge: '(BAD)', icon: 'Droplets' };
  }
  if (upper.includes('HAL') || upper.includes('HALL') || upper.includes('ENTREE') || upper.includes('GANG')) {
    return { displayName: 'Hal', roomType: 'Hal', badge: '(HAL)', icon: 'DoorClosed' };
  }
  if (upper.includes('MK') || upper.includes('METER')) {
    return { displayName: 'Meterkast', roomType: 'Meterkast', badge: '(MK)', icon: 'Zap' };
  }
  if (upper.includes('WC') || upper.includes('TOILET')) {
    return { displayName: 'Toilet', roomType: 'Toilet', badge: '(WC)', icon: 'Droplets' };
  }
  if (upper.includes('ZOLDER') || upper.includes('ATTIC')) {
    return { displayName: 'Zolder', roomType: 'Zolder', badge: '(ZOL)', icon: 'Home' };
  }
  if (upper.includes('BERGING') || upper.includes('STORAGE')) {
    return { displayName: 'Berging', roomType: 'Berging', badge: '(BERG)', icon: 'Layers' };
  }
  if (upper.includes('WASRUIMTE') || upper.includes('LAUNDRY')) {
    return { displayName: 'Wasruimte', roomType: 'Wasruimte', badge: '(WAS)', icon: 'Droplets' };
  }
  if (upper.includes('EETKAMER') || upper.includes('DINING')) {
    return { displayName: 'Eetkamer', roomType: 'Eetkamer', badge: '(EET)', icon: 'Layers' };
  }
  if (upper.includes('AANBOUW')) {
    return { displayName: 'Aanbouw', roomType: 'Aanbouw', badge: '(AAN)', icon: 'Building2' };
  }
  if (upper.includes('DAKKAPEL')) {
    return { displayName: 'Dakkapel', roomType: 'Dakkapel', badge: '(DAK)', icon: 'Home' };
  }
  if (upper.includes('SERRE')) {
    return { displayName: 'Serre', roomType: 'Serre', badge: '(SER)', icon: 'Sun' };
  }
  if (upper.includes('TECHNICAL') || upper.includes('TECHNISCH')) {
    return { displayName: 'Technische Ruimte', roomType: 'Technische Ruimte', badge: '(TECH)', icon: 'Cpu' };
  }
  return { 
    displayName: roomKey.charAt(0).toUpperCase() + roomKey.slice(1), 
    roomType: roomKey, 
    badge: `(${roomKey.substring(0, 4).toUpperCase()})`, 
    icon: 'Layers' 
  };
}

export function hasValidBidData(obj: any): boolean {
  if (!obj || typeof obj !== 'object') return false;
  const isVal = (v: any) => Boolean(v && typeof v === 'string' && v.trim() !== '' && v.trim() !== '-');
  return isVal(obj.fullName || obj.full_name) ||
         isVal(obj.phoneNumber || obj.phone_number) ||
         isVal(obj.email) ||
         isVal(obj.contactAddress || obj.company_address);
}

export function parseDutchAddress(raw?: string | null): { street: string; houseNumber: string; postalCode: string; city: string } {
  if (!raw) return { street: '', houseNumber: '', postalCode: '', city: '' };
  let str = raw.trim();

  // Extract postal code if present (e.g. 1356 AA or 1356AA)
  let postalCode = '';
  const pcMatch = str.match(/\b(\d{4}\s?[A-Za-z]{2})\b/);
  if (pcMatch) {
    postalCode = pcMatch[1].replace(/(\d{4})([A-Za-z]{2})/, '$1 $2').toUpperCase();
    str = str.replace(pcMatch[0], ' ');
  }

  // Remove commas and normalize spaces
  str = str.replace(/,/g, ' ').replace(/\s+/g, ' ').trim();

  // Match street name and house number: e.g. "Jaagmeent 1 Almere" or "Jaagmeent 1"
  const m = str.match(/^([A-Za-zÀ-ÿ\s.\-]+?)\s+(\d+[A-Za-z0-9\-\/]*)(?:\s+(.*))?$/);
  if (m) {
    const street = m[1].trim();
    const houseNumber = m[2].trim();
    const city = (m[3] || '').trim();
    return { street, houseNumber, postalCode, city };
  }

  return { street: str, houseNumber: '', postalCode, city: '' };
}

/**
 * Synchronous initial state constructor to avoid mock flicker while IndexedDB loads.
 */
/**
 * Authoritatively builds facadesData from BackOffice inputs:
 * - insp.bouwkundigRows / insp.bouwkundig_rows (gevel entries)
 * - insp.kozijnen / insp.kozijnenLibrary
 * - insp.constructies
 * - insp.overstekRows / insp.overstek_rows
 * 
 * Accurately aligns all fields and subcategories (orientation, dimensions,
 * constructie, Rc, U-waarde, overstek/belemmering, zonwering, photos) with BackOffice.
 */
export function buildAuthoritativeFacadesData(
  insp: any,
  isRealAudit: boolean,
  existingFacades?: FacadeGeometry[],
  targetAddress?: string,
  inspectionPhotos: any[] = []
): FacadeGeometry[] {
  const rawBouwkundig: any[] = Array.isArray(insp?.bouwkundigRows) && insp.bouwkundigRows.length > 0
    ? insp.bouwkundigRows
    : (Array.isArray(insp?.bouwkundig_rows) ? insp.bouwkundig_rows : []);
  
  const rawConstructies: any[] = Array.isArray(insp?.constructies) ? insp.constructies : [];
  
  const rawKozijnen: any[] = Array.isArray(insp?.kozijnen) && insp.kozijnen.length > 0
    ? insp.kozijnen
    : (Array.isArray(insp?.kozijnenLibrary) ? insp.kozijnenLibrary : []);
  
  const rawOverstek: any[] = Array.isArray(insp?.overstekRows) && insp.overstekRows.length > 0
    ? insp.overstekRows
    : (Array.isArray(insp?.overstek_rows) ? insp.overstek_rows : []);

  const photosList: any[] = inspectionPhotos.length > 0
    ? inspectionPhotos
    : (Array.isArray(insp?.photos) ? insp.photos : []);

  const getSidePhotos = (sideKey: 'voor' | 'achter' | 'links' | 'rechts', dutchName: string): string[] => {
    const urls: string[] = [];
    photosList.forEach(p => {
      const cat = String(p.category || '').toLowerCase();
      const scope = String(p.scope || '').toLowerCase();
      const gevel = String(p.gevel || '').toLowerCase();
      const isSideMatch = cat.includes(sideKey) || 
                          cat.includes(dutchName.toLowerCase()) ||
                          gevel.includes(sideKey) ||
                          gevel.includes(dutchName.toLowerCase()) ||
                          (sideKey === 'voor' && (scope === 'exterior' || scope === 'exterieur') && !cat.includes('achter') && !cat.includes('links') && !cat.includes('rechts'));
      if (isSideMatch) {
        const u = getPhotoDisplayUrl(p.photo_url || p.file_url || p.url);
        if (u && !urls.includes(u)) {
          urls.push(u);
        }
      }
    });
    return Array.from(new Set(urls));
  };

  const formatConstructionString = (b: any): string => {
    const cId = b.constructieId || b.constructie_id || b.constructie;
    const c = rawConstructies.find((x: any) => 
      (cId && (x.id === cId || x.naam === cId)) ||
      (b.constructie && (x.id === b.constructie || x.naam === b.constructie))
    );
    if (c) {
      const baseName = String(c.naam || '').trim();
      const rc = c.rc || c.rcWaarde || b.rc;
      const dikte = c.dikte;
      const hasRcInName = /rc\s*=/i.test(baseName);
      const hasDikteInName = dikte ? baseName.toLowerCase().includes(String(dikte).toLowerCase()) : false;
      if (rc && !hasRcInName && dikte && !hasDikteInName) return `${baseName} (${dikte}, Rc=${rc})`;
      if (rc && !hasRcInName) return `${baseName} (Rc=${rc})`;
      if (dikte && !hasDikteInName) return `${baseName} (${dikte})`;
      return baseName;
    }
    return b.constructie || '';
  };

  const getCadType = (nameOrGevel: string): 'voorgevel' | 'linkergevel' | 'rechtergevel' | 'achtergevel' => {
    const s = (nameOrGevel || '').toLowerCase();
    if (s.includes('achter')) return 'achtergevel';
    if (s.includes('links')) return 'linkergevel';
    if (s.includes('rechts')) return 'rechtergevel';
    return 'voorgevel';
  };

  const mapOverstekConclusion = (rawVal?: string): string => {
    const s = String(rawVal || '').trim().toLowerCase();
    if (!s || s === 'automatisch' || s === 'automatic' || s === 'geen') return 'Automatic';
    if (s === 'overstek' || s === 'overhang') return 'Overhang';
    if ((s.includes('overstek') || s.includes('overhang')) && (s.includes('zij') || s.includes('side') || s.includes('belemmering') || s.includes('obstruction'))) {
      return 'Overhang + (side) obstruction';
    }
    if (s.includes('minimale') || s.includes('minimal')) return 'Minimal obstruction';
    if (s.includes('volledige') || s.includes('complete')) return 'Complete obstruction';
    if (s.includes('constante') || s.includes('constant')) return 'Constant hindrance';
    if (s.includes('zij') || s.includes('side')) return 'Side obstruction';
    if (s.includes('overige') || s.includes('other')) return 'Other obstacle';
    return rawVal || 'Automatic';
  };

  const mapInputMethod = (rawVal?: string): string => {
    const s = String(rawVal || '').trim().toLowerCase();
    if (s.includes('kwaliteit') || s.includes('quality')) return 'Quality Declaration';
    return 'Decision Tree';
  };

  const mapInsulationPresent = (rawVal?: any): 'yes' | 'no' => {
    if (rawVal === true) return 'yes';
    const s = String(rawVal || '').trim().toLowerCase();
    if (!s || s.includes('geen') || s.includes('onge') || s === 'nee' || s === 'no' || s === 'false') return 'no';
    return 'yes';
  };

  const gevelBouwkundig = rawBouwkundig.filter((r: any) => {
    const type = String(r.type || '').trim().toLowerCase();
    const gevel = String(r.gevel || '').trim().toLowerCase();
    const naam = String(r.naam || '').trim().toLowerCase();
    return type === 'gevel' || (!type && (gevel || naam.includes('gevel')));
  });

  const allGevelNaamLowers = new Set(gevelBouwkundig.map((g: any) => String(g.naam || '').trim().toLowerCase()).filter(Boolean));

  const buildKozijnDetail = (k: any, kIdx: number): KozijnDetail => {
    const kId = k.id || `kz-${kIdx + 1}`;
    const kName = k.naam || `Kozijn ${kIdx + 1}`;
    const kNameLower = kName.trim().toLowerCase();
    const kIdLower = String(kId).trim().toLowerCase();
    
    // Constructie lookup
    const cKoz = rawConstructies.find((c: any) => 
      (k.constructieId && c.id === k.constructieId) || 
      (k.constructie_id && c.id === k.constructie_id) ||
      (k.constructie && (c.id === k.constructie || c.naam === k.constructie))
    );

    // Overstek lookup: strictly match by kozijn id or kozijn name (never bleed across different kozijnen on same facade)
    const oKoz = rawOverstek.find((o: any) => {
      const oKozId = String(o.kozijnId || o.kozijn_id || '').trim().toLowerCase();
      const oKozName = String(o.kozijn || '').trim().toLowerCase();
      return (oKozId && (oKozId === kIdLower || oKozId === kNameLower)) ||
             (oKozName && (oKozName === kIdLower || oKozName === kNameLower));
    });

    const displayUrl = k.photoUrl || (Array.isArray(k.photos) && k.photos[0]) || '';
    const allPhotos = Array.isArray(k.photos) && k.photos.length > 0 
      ? k.photos.map(getPhotoDisplayUrl) 
      : (displayUrl ? [getPhotoDisplayUrl(displayUrl)] : []);

    const w = parseFloat(k.width) || 0;
    const h = parseFloat(k.height) || 0;
    const area = parseFloat(k.area) || (w > 0 && h > 0 ? Math.round(w * h * 100) / 100 : 0);
    const parsedU = parseFloat(cKoz?.u_waarde ?? cKoz?.uWaarde ?? cKoz?.uNiet ?? k.u_waarde ?? k.uWaarde);
    const uVal = !isNaN(parsedU) ? parsedU : 0;
    const parsedG = parseFloat(cKoz?.g_value ?? cKoz?.g ?? k.g_value ?? k.g);
    const gVal = !isNaN(parsedG) ? parsedG : undefined;

    const cTypeLower = String(cKoz?.type || k.type || '').trim().toLowerCase();
    let category = k.type;
    if (!category) {
      if (cTypeLower.includes('deur')) category = 'Buitendeur';
      else if (cTypeLower.includes('paneel') || cTypeLower.includes('borstwering')) category = 'Borstwering / Paneel';
      else if (cTypeLower.includes('raam') || cTypeLower.includes('glas')) category = 'Raam (draai-kiep)';
      else if (kNameLower.startsWith('p')) category = 'Borstwering / Paneel';
      else if (kNameLower.startsWith('d') && !kNameLower.endsWith('w')) category = 'Buitendeur';
      else category = 'Raam (draai-kiep)';
    }

    const insulPresent = mapInsulationPresent(cKoz?.isolatie ?? cKoz?.insulationPresent);
    const insulThickness = parseFloat(cKoz?.dikte ?? cKoz?.insulationThickness);
    const rawZon = oKoz?.zonwering && String(oKoz.zonwering).trim();

    return {
      id: kId,
      code: kName,
      name: kName,
      category: category,
      categories: [category],
      width: w,
      height: h,
      area: area,
      brandAndType: cKoz?.naam || k.constructie || '',
      inputMethod: mapInputMethod(cKoz?.invoer),
      insulationPresent: insulPresent,
      insulationThickness: !isNaN(insulThickness) && insulThickness > 0 ? insulThickness : undefined,
      uValue: uVal,
      gValue: gVal,
      overstekBelemmering: mapOverstekConclusion(oKoz?.conclusion || oKoz?.type || oKoz?.belemmering),
      zonwering: rawZon || 'Geen zonwering',
      photoUrl: allPhotos[0] || '',
      photoUrls: allPhotos,
      photoDescription: kName
    };
  };

  const matchKozijnenForGevel = (bGevel: string, bNaam: string, bId: string): KozijnDetail[] => {
    const bGevelLower = String(bGevel || '').trim().toLowerCase();
    const bNaamLower = String(bNaam || '').trim().toLowerCase();
    const bIdLower = String(bId || '').trim().toLowerCase();

    return rawKozijnen.filter((k: any) => {
      const kGevelRaw = String(k.gevel || '').trim().toLowerCase();
      if (!kGevelRaw) {
        return gevelBouwkundig.length <= 1;
      }
      const parts = kGevelRaw.split(',').map((s: string) => s.trim()).filter(Boolean);
      const hasSpecificGevelNaam = parts.some((p: string) => allGevelNaamLowers.has(p));
      if (hasSpecificGevelNaam && bNaamLower) {
        return parts.some((p: string) => p === bNaamLower || (bIdLower && p === bIdLower));
      }
      return parts.some((p: string) => 
        (bNaamLower && p === bNaamLower) || 
        (bGevelLower && p === bGevelLower) || 
        (bIdLower && p === bIdLower) ||
        (bGevelLower && (p.includes(bGevelLower) || bGevelLower.includes(p))) ||
        (bNaamLower && (p.includes(bNaamLower) || bNaamLower.includes(p)))
      );
    }).map((k: any, kIdx: number) => buildKozijnDetail(k, kIdx));
  };

  // Helper to check if a facade list is the hardcoded mock dataset
  const isMockList = (list?: FacadeGeometry[]): boolean => {
    if (!list || list.length === 0) return true;
    return list.some(f => 
      f.formula === '10.20 m * 2.7 m = 27.56 m2' || 
      f.kozijnListString === 'D1, D1W, W2, W4' ||
      f.construction === 'H2FOAM LITE (60 mm, Rc= 1.56)' ||
      f.areaTotal === 27.56
    );
  };

  const normalizeGevelType = (rawType?: string): string => {
    const s = String(rawType || '').trim().toLowerCase();
    if (s.includes('voor')) return 'Voorgevel';
    if (s.includes('achter')) return 'Achtergevel';
    if (s.includes('links')) return 'Linkergevel';
    if (s.includes('rechts')) return 'Rechtergevel';
    if (s.includes('aangepast') || s.includes('custom')) return 'Aangepaste Gevel';
    return rawType || 'Voorgevel';
  };

  const normalizeBoundary = (rawBoundary?: string): string => {
    const s = String(rawBoundary || '').trim().toLowerCase();
    if (!s || s === 'buitenlucht' || s === 'outdoor air') return 'Buitenlucht';
    if (s === 'grond' || s === 'ground') return 'Grond';
    if (s.includes('aangrenzend') || s.includes('adjacent')) return 'Aangrenzend pand';
    if (s.includes('kruip') || s.includes('crawl')) return 'Kruipruimte';
    return rawBoundary || 'Buitenlucht';
  };

  if (gevelBouwkundig.length > 0) {
    return gevelBouwkundig.map((b: any, idx: number): FacadeGeometry => {
      const fId = b.id ? (String(b.id).startsWith('facade-') ? String(b.id) : `facade-${b.id}`) : `facade-${idx + 1}`;
      const title = b.naam || b.gevel || `Gevel ${idx + 1}`;
      const code = b.naam || `GEV-0${idx + 1}`;
      const gevelType = normalizeGevelType(b.gevel || b.naam);
      const orientation = String(b.orientation || 'N').trim();
      const level = b.level || 'BG';
      const boundary = normalizeBoundary(b.grenstAan || b.grenst_aan);
      const length = b.breedte !== undefined && b.breedte !== null && b.breedte !== '' ? String(b.breedte) : '';
      const width = b.hoogte !== undefined && b.hoogte !== null && b.hoogte !== '' ? String(b.hoogte) : '';
      const lNum = parseFloat(length) || 0;
      const wNum = parseFloat(width) || 0;
      const areaTotal = parseFloat(b.oppervlakte) || (lNum > 0 && wNum > 0 ? parseFloat((lNum * wNum).toFixed(2)) : 0);
      const formula = (lNum > 0 && wNum > 0)
        ? `${length} m * ${width} m = ${areaTotal} m2`
        : (areaTotal > 0 ? `${areaTotal} m2` : '');

      const construction = formatConstructionString(b);
      const cadDrawingType = getCadType(b.gevel || b.naam || '');

      const bPhotos: string[] = Array.isArray(b.photos) ? b.photos.map(getPhotoDisplayUrl) : (b.photoUrl ? [getPhotoDisplayUrl(b.photoUrl)] : []);
      const sidePhotos = getSidePhotos(cadDrawingType === 'voorgevel' ? 'voor' : cadDrawingType === 'achtergevel' ? 'achter' : cadDrawingType === 'linkergevel' ? 'links' : 'rechts', title);
      const allPhotos = Array.from(new Set([...bPhotos, ...sidePhotos]));

      const koz = matchKozijnenForGevel(b.gevel, b.naam, b.id);
      const kozListString = koz.map(k => k.code).join(', ');

      const subTitle = isRealAudit && targetAddress
        ? `${title} straatbeeld (${targetAddress})`
        : `${title} specificaties`;

      const existing = (!isMockList(existingFacades) && existingFacades)
        ? existingFacades.find(f => f.id === fId || f.code === code || f.title === title)
        : undefined;

      const finalPhotos = existing?.photoUrls && existing.photoUrls.length > 0
        ? Array.from(new Set([...allPhotos, ...existing.photoUrls]))
        : allPhotos;

      return {
        id: fId,
        title,
        subTitle,
        code,
        gevelType,
        construction,
        orientation,
        level,
        boundary,
        formula,
        length,
        width,
        areaTotal,
        kozijnListString: kozListString,
        photoUrl: finalPhotos[0] || '',
        photoUrls: finalPhotos,
        cadDrawingType,
        kozijnen: koz,
        notes: existing?.notes || b.opmerkingen || b.notes || ''
      };
    });
  }

  // Fallback when no bouwkundig gevel rows exist yet
  if (isRealAudit) {
    const standardSides: Array<{ sideKey: 'voor' | 'achter' | 'links' | 'rechts'; title: string; code: string; cad: 'voorgevel' | 'achtergevel' | 'linkergevel' | 'rechtergevel'; orientation: string }> = [
      { sideKey: 'voor', title: 'Voorgevel', code: 'GEV-01', cad: 'voorgevel', orientation: 'NO' },
      { sideKey: 'achter', title: 'Achtergevel', code: 'GEV-02', cad: 'achtergevel', orientation: 'ZW' },
      { sideKey: 'links', title: 'Linkergevel', code: 'GEV-03', cad: 'linkergevel', orientation: 'NW' },
      { sideKey: 'rechts', title: 'Rechtergevel', code: 'GEV-04', cad: 'rechtergevel', orientation: 'ZO' }
    ];

    return standardSides.map(s => {
      const fId = `facade-${s.sideKey}`;
      const photos = getSidePhotos(s.sideKey, s.title);
      const koz = matchKozijnenForGevel(s.title, s.title, fId);
      return {
        id: fId,
        title: s.title,
        subTitle: targetAddress ? `${s.title} straatbeeld (${targetAddress})` : `${s.title} specificaties`,
        code: s.code,
        gevelType: s.title,
        construction: '',
        orientation: s.orientation,
        level: 'BG',
        boundary: 'Buitenlucht',
        formula: '',
        length: '',
        width: '',
        areaTotal: 0,
        kozijnListString: koz.map(k => k.code).join(', '),
        photoUrl: photos[0] || '',
        photoUrls: photos,
        cadDrawingType: s.cad,
        kozijnen: koz
      };
    });
  }

  return FACADE_GEOMETRY_DATA;
}


function mapFloorToUiLevel(rawFloor?: string | null, roomName?: string): string {
  const f = String(rawFloor || '').trim().toLowerCase();
  const r = String(roomName || '').trim().toLowerCase();
  if (f === 'bg' || f.includes('begane') || f.includes('ground') || f === '0') return 'Ground Floor';
  if (f === '1' || f === '1e' || f.includes('1e verdieping') || f.includes('1st') || f.includes('eerste')) return '1st Floor';
  if (f === '2' || f === '2e' || f.includes('2e verdieping') || f.includes('2nd') || f.includes('tweede')) return '2nd Floor';
  if (f.includes('zolder') || f.includes('attic') || f === '3e') return 'Attic';
  if (f.includes('kelder') || f.includes('basement')) return 'Basement';
  if (r.includes('zolder') || r.includes('attic')) return 'Attic';
  if (r.includes('kelder') || r.includes('basement')) return 'Basement';
  return 'Ground Floor';
}

function isMockInteriorSpacesList(cards?: any[]): boolean {
  if (!Array.isArray(cards) || cards.length === 0) return true;
  return cards.some(c =>
    (c?.id === 'space-hal' || c?.id === 'space-livingroom' || c?.id === 'space-keuken') &&
    Array.isArray(c?.specs) &&
    c.specs.some((s: any) => s?.value === 'K-Vision HR++')
  );
}

function parseJsonSafe(raw: any): any {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  if (typeof raw === 'string') {
    try { return JSON.parse(raw); } catch { return null; }
  }
  return null;
}

function formatFloorRoomMap(byFloor?: Record<string, string[]> | null, otherText?: string): string {
  if (!byFloor || typeof byFloor !== 'object') return '';
  const parts: string[] = [];
  Object.entries(byFloor).forEach(([floor, rooms]) => {
    if (!Array.isArray(rooms) || rooms.length === 0) return;
    const labels = rooms.map(r => (r === 'Anders' && otherText) ? otherText : r).filter(Boolean);
    if (labels.length > 0) {
      parts.push(floor ? `${floor.toUpperCase()}: ${labels.join(', ')}` : labels.join(', '));
    }
  });
  return parts.join(' • ');
}

function extractOwnerInstallationInfo(insp: any) {
  const ownerInst = parseJsonSafe(insp?.owner_installations) || {};
  const v0 = Array.isArray(insp?.verwarming) ? (insp.verwarming[0] || {}) : {};
  const vent0 = Array.isArray(insp?.ventilatie) ? (insp.ventilatie[0] || {}) : {};
  const tap0 = Array.isArray(insp?.tapwater) ? (insp.tapwater[0] || {}) : {};
  const koel0 = Array.isArray(insp?.koeling) ? (insp.koeling[0] || {}) : {};

  const rawHeatingLoc = ownerInst.heatingLocation || v0.heating_location || '';
  const otherHeatingLoc = ownerInst.otherHeatingLocation || v0.other_heating_location || '';
  const heatingLocation = (rawHeatingLoc === 'Anders' && otherHeatingLoc) ? otherHeatingLoc : rawHeatingLoc;

  const rawTapLoc = ownerInst.tapWaterLocation || tap0.tap_water_location || '';
  const customTapLoc = ownerInst.tapWaterCustomLocation || tap0.tap_water_custom_location || '';
  const tapWaterLocation = (rawTapLoc === 'Anders' && customTapLoc) ? customTapLoc : rawTapLoc;

  const ventByFloor = parseJsonSafe(vent0.ventilatie_sensor_locations) || ownerInst.ventilatieSensorsByFloor || {};
  const otherVentilatieText = ownerInst.otherVentilatieText || vent0.other_ventilatie_text || '';
  const ventRoomsSummary = formatFloorRoomMap(ventByFloor, otherVentilatieText);

  const coolingByFloor = parseJsonSafe(koel0.cooling_locations) || ownerInst.coolingRoomsByFloor || {};
  const otherCoolingRoom = ownerInst.otherCoolingRoom || koel0.other_cooling_room || '';
  const coolingRoomsSummary = formatFloorRoomMap(coolingByFloor, otherCoolingRoom);

  return {
    ownerInst,
    heatingLocation,
    tapWaterLocation,
    ventByFloor,
    otherVentilatieText,
    ventRoomsSummary,
    coolingByFloor,
    otherCoolingRoom,
    coolingRoomsSummary
  };
}

export function createInitialDossier(
  inspectionData?: InspectionData,
  userProfile?: User | null
): ProjectDossier {
  const d: ProjectDossier = JSON.parse(JSON.stringify(initialProjectDossier));
  const insp = inspectionData || getStoredInspectionData();

  if (insp && (!insp.interiorSpacesData || insp.interiorSpacesData.length === 0)) {
    const fpq = (insp as any)?.floorplan_questions || (insp as any)?.building_details?.floorplan_questions;
    if (fpq) {
      try {
        const parsedFpq = typeof fpq === 'string' ? JSON.parse(fpq) : fpq;
        if (Array.isArray(parsedFpq.interiorSpacesData) && parsedFpq.interiorSpacesData.length > 0) {
          insp.interiorSpacesData = parsedFpq.interiorSpacesData;
        }
        if (Array.isArray(parsedFpq.facadesData) && parsedFpq.facadesData.length > 0) {
          insp.facadesData = parsedFpq.facadesData;
        }
        if (parsedFpq.v2Dossier?.protocolVersion) {
          insp.protocolVersion = parsedFpq.v2Dossier.protocolVersion;
        }
      } catch (e) {}
    }
  }
  const legacyForm = getStoredLegacyFormData();
  const algemeen = loadAlgemeenFromStorage();

  const isRealAudit = Boolean(insp && (insp.id || insp.clientId || insp.algemeen?.woning?.adres));
  const clientId = insp?.clientId || (insp as any)?.id || (insp?.algemeen?.woning?.adres ? encodeURIComponent(insp.algemeen.woning.adres) : 'default');
  const targetAddress = insp?.algemeen?.woning?.adres || (isRealAudit ? '' : (legacyForm?.address || legacyForm?.straatnaam || ''));

  // Clean stale global streetview_url key
  try {
    localStorage.removeItem('streetview_url');
  } catch (e) {}

  // Authoritative Database source: prioritize server DB v2Dossier if available for cross-browser sync
  try {
    const fpq = (insp as any)?.floorplan_questions || (insp as any)?.building_details?.floorplan_questions;
    if (fpq) {
      const parsedFpq = typeof fpq === 'string' ? JSON.parse(fpq) : fpq;
      if (parsedFpq?.v2Dossier && typeof parsedFpq.v2Dossier === 'object' && parsedFpq.v2Dossier.bag) {
        const dbV2 = parsedFpq.v2Dossier;
        const ownerRoomsInit = extractOwnerInstallationInfo(insp);
        dbV2.installations = {
          ...(d.installations || {}),
          ...(dbV2.installations || {}),
          heatingLocation: ownerRoomsInit.heatingLocation || dbV2.installations?.heatingLocation || undefined,
          tapWaterLocation: ownerRoomsInit.tapWaterLocation || dbV2.installations?.tapWaterLocation || undefined,
          ventilationSensorsByFloor: (ownerRoomsInit.ventByFloor && Object.keys(ownerRoomsInit.ventByFloor).length > 0)
            ? ownerRoomsInit.ventByFloor
            : dbV2.installations?.ventilationSensorsByFloor,
          coolingRoomsByFloor: (ownerRoomsInit.coolingByFloor && Object.keys(ownerRoomsInit.coolingByFloor).length > 0)
            ? ownerRoomsInit.coolingByFloor
            : dbV2.installations?.coolingRoomsByFloor,
          otherCoolingRoom: ownerRoomsInit.otherCoolingRoom || dbV2.installations?.otherCoolingRoom,
          otherVentilatieText: ownerRoomsInit.otherVentilatieText || dbV2.installations?.otherVentilatieText
        };
        if (insp?.constructies && Array.isArray(insp.constructies) && insp.constructies.length > 0) {
          dbV2.envelope = insp.constructies.map((c: any, idx: number) => {
            const typeLower = (c.type || 'gevel').toLowerCase();
            const validTypes = ['gevel', 'dak', 'vloer', 'paneel', 'raam', 'deur'];
            return {
              id: c.id || `env-${idx + 1}`,
              code: c.code || c.naam || `EL-${idx + 1}`,
              name: c.naam || `Element ${idx + 1}`,
              type: (validTypes.includes(typeLower) ? typeLower : 'gevel') as any,
              orientation: c.orientation || 'Z',
              area: parseFloat(c.oppervlakte || c.area) || 0,
              rc: parseFloat(c.rc) || undefined,
              uValue: parseFloat(c.uWaarde || c.uNiet) || undefined,
              insulationType: c.isolatie || undefined,
              insulationThicknessMm: parseFloat(c.dikte) || undefined,
              inspectionPhotoUrl: c.photoUrl ? getPhotoDisplayUrl(c.photoUrl) : undefined,
              verified: true,
              notes: c.locatie || ''
            };
          });
        }
        dbV2.facadesData = buildAuthoritativeFacadesData(
          insp,
          isRealAudit,
          insp?.facadesData || dbV2.facadesData,
          dbV2.bag?.address || targetAddress,
          (insp as any)?.photos || []
        );
        if (insp?.interiorSpacesData && insp.interiorSpacesData.length > 0 && !isMockInteriorSpacesList(insp.interiorSpacesData)) {
          dbV2.interiorSpacesData = insp.interiorSpacesData;
        } else if (isMockInteriorSpacesList(dbV2.interiorSpacesData)) {
          delete dbV2.interiorSpacesData;
        }

        // Ensure bidIntern is populated if missing or placeholder in dbV2
        const bi = (insp as any)?.bid_intern || insp?.algemeen?.bidIntern;
        if (!hasValidBidData(dbV2.bidIntern) && hasValidBidData(bi)) {
          dbV2.bidIntern = {
            fullName: bi.full_name || bi.fullName || '',
            phoneNumber: bi.phone_number || bi.phoneNumber || '',
            email: bi.email || '',
            contactAddress: bi.company_address || bi.contactAddress || ''
          };
        } else if (!hasValidBidData(dbV2.bidIntern) && !hasValidBidData(bi) && dbV2.bidIntern) {
          delete dbV2.bidIntern;
        }

        // Ensure bewoner is populated and clean
        const cl = (insp as any)?.client || insp?.algemeen?.bewoner;
        const bdo = (insp as any)?.building_details_owner;
        if (!dbV2.bewoner && (cl || bdo)) {
          dbV2.bewoner = {
            name: cl?.full_name || cl?.persoon || cl?.name || bdo?.naam || '',
            contact: cl?.phone || cl?.phone_number || cl?.phoneNumber || cl?.telefoon || '',
            email: cl?.email || '',
            address: cl?.address || cl?.adres || bdo?.adres || '',
            postcode: cl?.postcode || bdo?.postcode || '',
            plaats: cl?.woonplaats || cl?.plaats || cl?.city || bdo?.plaats || ''
          };
        } else if (dbV2.bewoner) {
          if (!dbV2.bewoner.name || dbV2.bewoner.name.toLowerCase().includes('inspector')) {
            dbV2.bewoner.name = cl?.full_name || cl?.persoon || cl?.name || bdo?.naam || dbV2.bewoner.name || '';
          }
          if (!dbV2.bewoner.contact) {
            dbV2.bewoner.contact = cl?.phone || cl?.phone_number || cl?.phoneNumber || cl?.telefoon || '';
          }
          if (!dbV2.bewoner.email && cl?.email) {
            dbV2.bewoner.email = cl.email;
          }
          if (!dbV2.bewoner.address || dbV2.bewoner.address.endsWith('Almer')) {
            dbV2.bewoner.address = cl?.address || cl?.adres || bdo?.adres || dbV2.bewoner.address || '';
          }
          if (!dbV2.bewoner.postcode) {
            dbV2.bewoner.postcode = cl?.postcode || bdo?.postcode || dbV2.bewoner.postcode || '';
          }
          if (!dbV2.bewoner.plaats || dbV2.bewoner.plaats === 'Almer') {
            dbV2.bewoner.plaats = cl?.woonplaats || cl?.plaats || cl?.city || bdo?.plaats || dbV2.bewoner.plaats || '';
          }
        }

        // Ensure inspector is populated
        const inspObj = (insp as any)?.inspector || insp?.algemeen?.inspector;
        if (!dbV2.inspector && inspObj) {
          dbV2.inspector = {
            name: inspObj.full_name || inspObj.adviseur || '',
            contact: inspObj.phone_number || inspObj.telefoon || '',
            email: inspObj.email || '',
            address: inspObj.company_address || inspObj.adres || '',
            postcode: inspObj.company_postcode || inspObj.postcode || '',
            plaats: inspObj.company_city || inspObj.plaats || ''
          };
        }

        const fullDbV2: ProjectDossier = {
          ...d,
          ...dbV2,
          validationRules: (Array.isArray(dbV2.validationRules) && dbV2.validationRules.length > 0)
            ? dbV2.validationRules
            : (d.validationRules || initialProjectDossier.validationRules || []),
          drawings: (Array.isArray(dbV2.drawings) && dbV2.drawings.length > 0)
            ? dbV2.drawings
            : (d.drawings || initialProjectDossier.drawings || []),
        };

        try {
          localStorage.setItem(`invoersheet_v2_dossier_${clientId}`, JSON.stringify(fullDbV2));
        } catch (e) {}
        return fullDbV2;
      }
    }

    const savedCustomDossier = localStorage.getItem(`invoersheet_v2_dossier_${clientId}`);
    if (savedCustomDossier) {
      const parsed = JSON.parse(savedCustomDossier);
      if (parsed && parsed.bag && parsed.bag.address) {
        // Only use saved dossier if it belongs to this address or if scoped to specific audit
        const isMatchingAddress = !targetAddress || Boolean(
          parsed.bag?.address &&
          (parsed.bag.address.toLowerCase().includes(targetAddress.toLowerCase()) || 
           targetAddress.toLowerCase().includes(parsed.bag.address.toLowerCase()))
        );

        if (isMatchingAddress) {
          // Sanitize any previously duplicated/mangled address fields in cached dossier
          const clean = parseDutchAddress(`${parsed.bag.address} ${parsed.bag.houseNumber || ''}`);
          if (clean.street) {
            parsed.bag.address = clean.street;
            if (clean.houseNumber) parsed.bag.houseNumber = clean.houseNumber;
            if (clean.postalCode) parsed.bag.postalCode = clean.postalCode;
            if (clean.city) parsed.bag.city = clean.city;
          }
          if (parsed.streetviewUrl && parsed.streetviewUrl.includes('output=svembed') && !parsed.streetviewUrl.includes('cbll=')) {
            parsed.streetviewUrl = undefined;
            if (parsed.bag) parsed.bag.streetviewUrl = undefined;
          }
          if (insp?.interiorSpacesData && insp.interiorSpacesData.length > 0) {
            parsed.interiorSpacesData = insp.interiorSpacesData;
          }
          if (insp?.facadesData && insp.facadesData.length > 0) {
            parsed.facadesData = insp.facadesData;
          }

          // Ensure bidIntern is populated if missing in cached localStorage
          const bi = (insp as any)?.bid_intern || insp?.algemeen?.bidIntern;
          if (!hasValidBidData(parsed.bidIntern) && hasValidBidData(bi)) {
            parsed.bidIntern = {
              fullName: bi.full_name || bi.fullName || '',
              phoneNumber: bi.phone_number || bi.phoneNumber || '',
              email: bi.email || '',
              contactAddress: bi.company_address || bi.contactAddress || ''
            };
          } else if (!hasValidBidData(parsed.bidIntern) && !hasValidBidData(bi) && parsed.bidIntern) {
            delete parsed.bidIntern;
          }

          // Sanitize bewoner address if it has typo 'Almer' and ensure missing fields are populated
          const cl = (insp as any)?.client || insp?.algemeen?.bewoner;
          const bdo = (insp as any)?.building_details_owner;
          if (parsed.bewoner) {
            if (!parsed.bewoner.name && (cl?.full_name || cl?.name || cl?.persoon || bdo?.naam)) {
              parsed.bewoner.name = cl?.full_name || cl?.name || cl?.persoon || bdo?.naam || '';
            }
            if (!parsed.bewoner.contact && (cl?.phone || cl?.phone_number || cl?.telefoon)) {
              parsed.bewoner.contact = cl?.phone || cl?.phone_number || cl?.telefoon || '';
            }
            if (!parsed.bewoner.email && cl?.email) {
              parsed.bewoner.email = cl.email;
            }
            if (cl?.address && parsed.bewoner.address && parsed.bewoner.address.endsWith('Almer')) {
              parsed.bewoner.address = cl.address;
            }
            if (!parsed.bewoner.address && (cl?.address || bdo?.adres)) {
              parsed.bewoner.address = cl?.address || bdo?.adres || '';
            }
            if (!parsed.bewoner.postcode && (cl?.postcode || bdo?.postcode)) {
              parsed.bewoner.postcode = cl?.postcode || bdo?.postcode || '';
            }
            if (cl?.woonplaats && parsed.bewoner.plaats === 'Almer') {
              parsed.bewoner.plaats = cl.woonplaats;
            }
            if (!parsed.bewoner.plaats && (cl?.woonplaats || bdo?.plaats)) {
              parsed.bewoner.plaats = cl?.woonplaats || bdo?.plaats || '';
            }
          }

          const fullParsed: ProjectDossier = {
            ...d,
            ...parsed,
            validationRules: (Array.isArray(parsed.validationRules) && parsed.validationRules.length > 0)
              ? parsed.validationRules
              : (d.validationRules || initialProjectDossier.validationRules || []),
            drawings: (Array.isArray(parsed.drawings) && parsed.drawings.length > 0)
              ? parsed.drawings
              : (d.drawings || initialProjectDossier.drawings || []),
          };
          return fullParsed;
        }
      }
    }
  } catch (e) {}

  // 1. BAG / Address resolution
  const rawAdres = insp?.algemeen?.woning?.adres || (isRealAudit ? '' : (legacyForm?.address || legacyForm?.straatnaam || d.bag.address));
  const parsed = parseDutchAddress(rawAdres);

  const street = parsed.street || rawAdres || (isRealAudit ? '' : d.bag.address);
  const houseNum = parsed.houseNumber || (isRealAudit ? '' : (legacyForm?.houseNumber || d.bag.houseNumber));
  const city = parsed.city || insp?.algemeen?.woning?.plaats || (isRealAudit ? '' : (legacyForm?.woonplaats || algemeen.city || d.bag.city));
  const postcode = parsed.postalCode || insp?.algemeen?.woning?.postcode || (isRealAudit ? '' : (legacyForm?.postcode || d.bag.postalCode));
  const pandId = insp?.algemeen?.woning?.pandId || (isRealAudit ? '' : d.bag.pandId);
  const vboId = insp?.algemeen?.woning?.vboId || (isRealAudit ? '' : d.bag.vboId);
  const bouwjaar = Number((insp?.algemeen?.woning as any)?.bouwjaar || (insp as any)?.building_details_owner?.bouwjaar || (insp as any)?.building_details?.bouwjaar || (isRealAudit ? 0 : (algemeen.bouwjaar || d.bag.constructionYear))) || d.bag.constructionYear;
  const floorAreaVal = insp?.algemeen?.technical?.gboTs?.[0] || (isRealAudit ? '' : algemeen.floorArea) || `${d.bag.usableAreaAg}`;
  const floorArea = parseFloat(floorAreaVal) || d.bag.usableAreaAg;
  const buildingType = insp?.algemeen?.woning?.gebouwtype || (insp as any)?.building_details_owner?.gebouwtype || (isRealAudit ? '' : algemeen.buildingType) || d.bag.buildingType;

  const fullAddr = `${street} ${houseNum}, ${postcode} ${city}`.replace(/\s+/g, ' ').trim();
  const auditKey = insp?.id || insp?.clientId || '';
  const houseKey = (pandId && pandId !== '0034100000029155' ? pandId : fullAddr).toLowerCase().trim();
  const auditSpecificSv = fullAddr ? localStorage.getItem(`streetview_url_${fullAddr.toLowerCase().trim()}`) : null;

  let streetview = (insp as any)?.streetviewUrl || (insp as any)?.streetview_url || (insp as any)?.building_details?.streetview_url || auditSpecificSv || '';
  if (streetview && (!streetview.includes('cbll=') && (streetview.includes('output=svembed') || !streetview.includes('maps.google')))) {
    streetview = '';
  }

  d.bag = {
    ...d.bag,
    address: street,
    houseNumber: houseNum || (isRealAudit ? '' : d.bag.houseNumber),
    postalCode: postcode,
    city: city,
    pandId: pandId,
    vboId: vboId,
    constructionYear: bouwjaar,
    usableAreaAg: floorArea,
    buildingType: buildingType,
    floorsCount: (isRealAudit ? ((insp?.algemeen?.woning as any)?.number_of_floors || (insp as any)?.building_details_owner?.number_of_floors || (insp as any)?.building_details?.number_of_floors || 2) : (algemeen.numberOfFloors || d.bag.floorsCount)),
    streetviewUrl: streetview || undefined,
  };

  d.streetviewUrl = streetview || undefined;

  // 2. Bewoner
  const clientObj = (insp as any)?.client || insp?.algemeen?.bewoner;
  const bdOwnerObj = (insp as any)?.building_details_owner;
  d.bewoner = {
    name: clientObj?.full_name || clientObj?.persoon || clientObj?.name || bdOwnerObj?.naam || (isRealAudit ? '' : (legacyForm?.fullName || d.bewoner?.name || '')),
    contact: clientObj?.phone || clientObj?.phone_number || clientObj?.phoneNumber || clientObj?.telefoon || (isRealAudit ? '' : (legacyForm?.phoneNumber || d.bewoner?.contact || '')),
    email: clientObj?.email || (isRealAudit ? '' : (legacyForm?.email || d.bewoner?.email || '')),
    address: clientObj?.address || clientObj?.adres || bdOwnerObj?.adres || street || (isRealAudit ? '' : (d.bewoner?.address || '')),
    postcode: clientObj?.postcode || bdOwnerObj?.postcode || postcode || (isRealAudit ? '' : (d.bewoner?.postcode || '')),
    plaats: clientObj?.woonplaats || clientObj?.plaats || clientObj?.city || bdOwnerObj?.plaats || city || (isRealAudit ? '' : (d.bewoner?.plaats || '')),
  };

  // 2b. BID Intern
  const bidObj = (insp as any)?.bid_intern || insp?.algemeen?.bidIntern;
  if (hasValidBidData(bidObj)) {
    d.bidIntern = {
      fullName: bidObj.full_name || bidObj.fullName || '',
      phoneNumber: bidObj.phone_number || bidObj.phoneNumber || '',
      email: bidObj.email || '',
      contactAddress: bidObj.company_address || bidObj.contactAddress || '',
    };
  } else if (!isRealAudit) {
    d.bidIntern = initialProjectDossier.bidIntern;
  } else {
    d.bidIntern = undefined;
  }

  // 3. Inspector
  const inspDataObj = (insp as any)?.inspector || insp?.algemeen?.inspector;
  d.inspector = {
    name: inspDataObj?.full_name || inspDataObj?.adviseur || (insp as any)?.client?.advisor_name || userProfile?.full_name || localStorage.getItem('user_name') || d.inspector?.name || '',
    contact: inspDataObj?.phone_number || inspDataObj?.telefoon || d.inspector?.contact || '',
    email: inspDataObj?.email || userProfile?.email || localStorage.getItem('user_email') || d.inspector?.email || '',
    address: inspDataObj?.company_address || inspDataObj?.adres || d.inspector?.address || '',
    postcode: inspDataObj?.company_postcode || inspDataObj?.postcode || d.inspector?.postcode || '',
    plaats: inspDataObj?.company_city || inspDataObj?.plaats || d.inspector?.plaats || '',
  };

  d.inspectionDate = insp?.algemeen?.inspector?.opnamedatum || d.inspectionDate;
  d.invoerdatum = insp?.algemeen?.inspector?.invoerdatum || d.invoerdatum;
  d.protocolVersion = insp?.algemeen?.inspector?.opnameprotocol || insp?.protocolVersion || d.protocolVersion || 'NTA 8800:2024';

  // 4. General Details
  d.generalDetails = {
    bouwfase: insp?.algemeen?.woning?.bouwfase || 'Bestaande bouw',
    opnametype: insp?.algemeen?.woning?.opname || 'Basisopname',
    gebouwtype: insp?.algemeen?.woning?.gebouwtype || buildingType || 'Woonhuis',
    subtype: insp?.algemeen?.woning?.subtype || 'Eengezinswoning',
    daktypeLigging: insp?.algemeen?.woning?.daktype || 'Zadeldek',
    daktype: insp?.algemeen?.woning?.daktype || 'pitchedRoof',
    ligging: insp?.algemeen?.woning?.ligging || 'groundFloorUnit',
    gebouwhoogte: insp?.algemeen?.woning?.gebouwhoogte || (isRealAudit ? '8.5' : (algemeen.gebouwhoogte || '8.5')),
    complex: insp?.algemeen?.woning?.technischComplex || (insp?.algemeen?.woning as any)?.complex || '1690',
    financieelComplex: insp?.algemeen?.woning?.financieelComplex || '-',
    gemeente: insp?.algemeen?.woning?.gemeent || city || 'Almere',
    wijk: insp?.algemeen?.woning?.wijk || 'Waterwijk',
    svbStatus: insp?.algemeen?.woning?.svbStatus || 'Continue exploitation',
    bron: insp?.algemeen?.woning?.bron || 'BAG',
  };

  // 5. Technical Details
  d.technicalDetails = {
    vloerConstructie: insp?.algemeen?.woning?.floorConstructieType || 'Heavy',
    wandConstructie: insp?.algemeen?.woning?.wallConstructieType || 'Heavy',
    leidingdoorvoeren: insp?.algemeen?.technical?.leidingdoorvoeren || 'Aanwezig',
    aantal: insp?.algemeen?.technical?.aantal || '1',
    avr: insp?.algemeen?.technical?.avr || '1',
    gbo1: {
      l: insp?.algemeen?.technical?.gboTsLength?.[0] ?? '',
      w: insp?.algemeen?.technical?.gboTsWidth?.[0] ?? '',
      a: insp?.algemeen?.technical?.gboTs?.[0] ?? `${floorArea}`,
    },
    gbo2: {
      l: insp?.algemeen?.technical?.gboTsLength?.[1] ?? '',
      w: insp?.algemeen?.technical?.gboTsWidth?.[1] ?? '',
      a: insp?.algemeen?.technical?.gboTs?.[1] ?? '',
    },
    gbo3: {
      l: insp?.algemeen?.technical?.gboTsLength?.[2] ?? '',
      w: insp?.algemeen?.technical?.gboTsWidth?.[2] ?? '',
      a: insp?.algemeen?.technical?.gboTs?.[2] ?? '',
    }
  };

  // Rehydrate from Database floorplan_questions.v2Dossier first
  try {
    const fpq = (insp as any)?.floorplan_questions || (insp as any)?.building_details?.floorplan_questions;
    if (fpq) {
      const parsedFpq = typeof fpq === 'string' ? JSON.parse(fpq) : fpq;
      if (parsedFpq?.v2Dossier && typeof parsedFpq.v2Dossier === 'object') {
        const v2 = parsedFpq.v2Dossier;
        if (v2.bewoner) d.bewoner = { ...d.bewoner, ...v2.bewoner };
        if (v2.bag) d.bag = { ...d.bag, ...v2.bag };
        if (v2.generalDetails) d.generalDetails = { ...d.generalDetails, ...v2.generalDetails };
        if (v2.technicalDetails) d.technicalDetails = { ...d.technicalDetails, ...v2.technicalDetails };
        if (v2.inspector) d.inspector = { ...d.inspector, ...v2.inspector };
        if (hasValidBidData(v2.bidIntern)) d.bidIntern = { ...d.bidIntern, ...v2.bidIntern };
        if (Array.isArray(v2.envelope) && v2.envelope.length > 0) d.envelope = v2.envelope;
        if (v2.installations) d.installations = { ...d.installations, ...v2.installations };
        if (v2.inspectorCertNumber) d.inspectorCertNumber = v2.inspectorCertNumber;
        if (v2.certificationInstitute) d.certificationInstitute = v2.certificationInstitute;
        if (v2.inspectionDate) d.inspectionDate = v2.inspectionDate;
        if (v2.invoerdatum) d.invoerdatum = v2.invoerdatum;
        if (v2.protocolVersion) d.protocolVersion = v2.protocolVersion;
        if (Array.isArray(v2.facadesData) && v2.facadesData.length > 0) d.facadesData = v2.facadesData;
        if (Array.isArray(v2.interiorSpacesData) && v2.interiorSpacesData.length > 0) d.interiorSpacesData = v2.interiorSpacesData;
        if (Array.isArray(v2.floorplans) && v2.floorplans.length > 0) d.floorplans = v2.floorplans;
      }
    }
  } catch (e) {}

  // Rehydrate locally saved edits from localStorage if available
  const cid = insp?.clientId || insp?.id || 'default';
  if (typeof localStorage !== 'undefined') {
    try {
      const rawStored = (cid && cid !== 'default') ? localStorage.getItem(`invoersheet_v2_dossier_${cid}`) : null;
      if (rawStored) {
        const stored = JSON.parse(rawStored);
        if (stored && typeof stored === 'object') {
          if (stored.bewoner) {
            if (stored.bewoner.address && stored.bewoner.address.endsWith('Almer')) {
              stored.bewoner.address = d.bewoner?.address || 'Jaagmeent 1 1356 AA Almere';
            }
            d.bewoner = { ...d.bewoner, ...stored.bewoner };
          }
          if (stored.bag) d.bag = { ...d.bag, ...stored.bag };
          if (stored.generalDetails) d.generalDetails = { ...d.generalDetails, ...stored.generalDetails };
          if (stored.technicalDetails) d.technicalDetails = { ...d.technicalDetails, ...stored.technicalDetails };
          if (stored.inspector) d.inspector = { ...d.inspector, ...stored.inspector };
          if (hasValidBidData(stored.bidIntern)) {
            d.bidIntern = { ...d.bidIntern, ...stored.bidIntern };
          }
          if (stored.inspectorCertNumber) d.inspectorCertNumber = stored.inspectorCertNumber;
          if (stored.certificationInstitute) d.certificationInstitute = stored.certificationInstitute;
          if (stored.inspectionDate) d.inspectionDate = stored.inspectionDate;
          if (stored.invoerdatum) d.invoerdatum = stored.invoerdatum;
          if (Array.isArray(stored.envelope) && stored.envelope.length > 0) d.envelope = stored.envelope;
          if (stored.installations) d.installations = { ...d.installations, ...stored.installations };
          if (stored.protocolVersion) d.protocolVersion = stored.protocolVersion;
          if (Array.isArray(stored.facadesData) && stored.facadesData.length > 0) d.facadesData = stored.facadesData;
          if (Array.isArray(stored.interiorSpacesData) && stored.interiorSpacesData.length > 0) d.interiorSpacesData = stored.interiorSpacesData;
        }
      }
    } catch (e) {}
  }

  // Map constructions to envelope
  if (insp?.constructies && Array.isArray(insp.constructies) && insp.constructies.length > 0) {
    d.envelope = insp.constructies.map((c: any, idx: number) => {
      const typeLower = (c.type || 'gevel').toLowerCase();
      const validTypes = ['gevel', 'dak', 'vloer', 'paneel', 'raam', 'deur'];
      const mappedType = validTypes.includes(typeLower) ? typeLower : 'gevel';
      const displayPhoto = c.photoUrl ? getPhotoDisplayUrl(c.photoUrl) : undefined;
      return {
        id: c.id || `env-${idx + 1}`,
        code: c.code || c.naam || `EL-${idx + 1}`,
        name: c.naam || `Element ${idx + 1}`,
        type: mappedType as any,
        orientation: c.orientation || 'Z',
        area: parseFloat(c.oppervlakte || c.area) || 0,
        rc: parseFloat(c.rc) || undefined,
        uValue: parseFloat(c.uWaarde || c.uNiet) || undefined,
        insulationType: c.isolatie || undefined,
        insulationThicknessMm: parseFloat(c.dikte) || undefined,
        inspectionPhotoUrl: displayPhoto,
        verified: true,
        notes: c.locatie || ''
      };
    });
  } else if (isRealAudit) {
    // Clear mock photos from initial envelope for a real audit
    d.envelope = d.envelope.map(el => ({ ...el, inspectionPhotoUrl: undefined }));
  }

  const ownerRooms = extractOwnerInstallationInfo(insp);
  d.installations = {
    ...d.installations,
    heatingLocation: ownerRooms.heatingLocation || d.installations.heatingLocation,
    tapWaterLocation: ownerRooms.tapWaterLocation || d.installations.tapWaterLocation,
    ventilationSensorsByFloor: (ownerRooms.ventByFloor && Object.keys(ownerRooms.ventByFloor).length > 0)
      ? ownerRooms.ventByFloor
      : d.installations.ventilationSensorsByFloor,
    coolingRoomsByFloor: (ownerRooms.coolingByFloor && Object.keys(ownerRooms.coolingByFloor).length > 0)
      ? ownerRooms.coolingByFloor
      : d.installations.coolingRoomsByFloor,
    otherCoolingRoom: ownerRooms.otherCoolingRoom || d.installations.otherCoolingRoom,
    otherVentilatieText: ownerRooms.otherVentilatieText || d.installations.otherVentilatieText
  };

  d.facadesData = buildAuthoritativeFacadesData(
    insp,
    isRealAudit,
    insp?.facadesData || d.facadesData,
    d.bag?.address,
    (insp as any)?.photos || []
  );
  if (insp?.interiorSpacesData && insp.interiorSpacesData.length > 0 && !isMockInteriorSpacesList(insp.interiorSpacesData)) {
    d.interiorSpacesData = insp.interiorSpacesData;
  } else if (isMockInteriorSpacesList(d.interiorSpacesData)) {
    d.interiorSpacesData = [];
  }

  d.validationRules = (Array.isArray(d.validationRules) && d.validationRules.length > 0)
    ? d.validationRules
    : (initialProjectDossier.validationRules || []);
  d.drawings = (Array.isArray(d.drawings) && d.drawings.length > 0)
    ? d.drawings
    : (initialProjectDossier.drawings || []);

  return d;
}

/**
 * Full asynchronous hydrator that reads IndexedDB, active inspection photos,
 * exterior & interior photo state, uploaded floor plans, and resolves Street View.
 */
export async function hydrateDossier(
  inspectionData?: InspectionData,
  userProfile?: User | null,
  currentDossier?: ProjectDossier
): Promise<ProjectDossier> {
  const insp = inspectionData || getStoredInspectionData();

  if (insp && (!insp.interiorSpacesData || insp.interiorSpacesData.length === 0)) {
    const fpq = (insp as any)?.building_details?.floorplan_questions;
    if (fpq) {
      try {
        const parsedFpq = typeof fpq === 'string' ? JSON.parse(fpq) : fpq;
        if (Array.isArray(parsedFpq.interiorSpacesData) && parsedFpq.interiorSpacesData.length > 0) {
          insp.interiorSpacesData = parsedFpq.interiorSpacesData;
        }
        if (Array.isArray(parsedFpq.facadesData) && parsedFpq.facadesData.length > 0) {
          insp.facadesData = parsedFpq.facadesData;
        }
        if (parsedFpq.v2Dossier?.protocolVersion) {
          insp.protocolVersion = parsedFpq.v2Dossier.protocolVersion;
        }
      } catch (e) {}
    }
  }
  const initial = createInitialDossier(inspectionData, userProfile);
  const isRealAudit = Boolean(insp && (insp.id || insp.clientId || insp.algemeen?.woning?.adres));

  // If currentDossier matches initial address, preserve in-memory user edits; otherwise use fresh initial
  const base = currentDossier && initial.bag?.address && currentDossier.bag?.address &&
    (currentDossier.bag.address.toLowerCase().includes(initial.bag.address.toLowerCase()) ||
     initial.bag.address.toLowerCase().includes(currentDossier.bag.address.toLowerCase()))
      ? JSON.parse(JSON.stringify(currentDossier))
      : initial;

  const clientId = insp?.clientId || (insp as any)?.id || 'default';

  // Always remove stale global streetview_url key
  try {
    localStorage.removeItem('streetview_url');
  } catch (e) {}

  // Load from IndexedDB
  let appSnapshot: any = null;
  let photoCapture: PhotoCaptureStoredData | null = null;
  try {
    appSnapshot = await loadAppSnapshot();
  } catch (e) {}

  try {
    photoCapture = await loadPhotoCaptureFromStorage();
  } catch (e) {}

  const algemeen = loadAlgemeenFromStorage();
  const installatie = loadInstallatieFromStorage();

  // 1. Refine BAG / Address & Bewoner from AppSnapshot ONLY if appSnapshot matches this house
  const targetAddr = base.bag.address || insp?.algemeen?.woning?.adres || '';
  const appSnapshotAddr = appSnapshot?.profile?.address || appSnapshot?.profile?.straatnaam || '';
  const appSnapshotMatches = Boolean(
    !isRealAudit || (
      appSnapshotAddr && targetAddr &&
      (targetAddr.toLowerCase().includes(appSnapshotAddr.toLowerCase()) ||
       appSnapshotAddr.toLowerCase().includes(targetAddr.toLowerCase()))
    )
  );

  if (!isRealAudit && appSnapshot?.profile) {
    const prof = appSnapshot.profile;
    const bld = appSnapshot.building || {};

    const rawAddr = prof.address || prof.straatnaam || base.bag.address;
    const parsed = parseDutchAddress(rawAddr);

    base.bag.address = parsed.street || base.bag.address;
    base.bag.houseNumber = parsed.houseNumber || prof.houseNumber || base.bag.houseNumber;
    base.bag.postalCode = parsed.postalCode || prof.postcode || base.bag.postalCode;
    base.bag.city = parsed.city || prof.woonplaats || algemeen.city || base.bag.city;
    if (bld.bouwjaar) base.bag.constructionYear = parseInt(bld.bouwjaar, 10) || base.bag.constructionYear;
    if (bld.floorArea) base.bag.usableAreaAg = parseFloat(bld.floorArea) || base.bag.usableAreaAg;
    if (algemeen.buildingType) base.bag.buildingType = algemeen.buildingType;
    if (algemeen.numberOfFloors) base.bag.floorsCount = algemeen.numberOfFloors;

    if (base.bewoner) {
      base.bewoner.name = base.bewoner.name || prof.fullName;
      base.bewoner.contact = base.bewoner.contact || prof.phoneNumber;
      base.bewoner.email = base.bewoner.email || prof.email;
      base.bewoner.address = base.bewoner.address || base.bag.address;
      base.bewoner.postcode = base.bewoner.postcode || base.bag.postalCode;
      base.bewoner.plaats = base.bewoner.plaats || base.bag.city;
    }
  }

  // 2. Resolve Street View URL (Google Street View 360° Panorama)
  
function isJaagmeent1Address(addr?: string | null): boolean {
  if (!addr) return false;
  const l = addr.toLowerCase();
  return /\bjaagmeent\s+1\b/i.test(l) && !/\bjaagmeent\s+1\d+/i.test(l);
}

const isGoogleStreetViewUrl = (url?: string | null): boolean => {
    if (!url || typeof url !== 'string') return false;
    const lower = url.toLowerCase();
    if (
      lower.startsWith('data:') ||
      lower.startsWith('blob:') ||
      lower.includes('/uploads/') ||
      lower.includes('/images/') ||
      lower.endsWith('.jpg') ||
      lower.endsWith('.jpeg') ||
      lower.endsWith('.png') ||
      lower.endsWith('.webp')
    ) {
      return false;
    }
    return lower.includes('maps.google.') || lower.includes('google.com/maps') || lower.includes('output=svembed') || lower.includes('layer=c');
  };

  const fullAddr = `${base.bag.address || ''} ${base.bag.houseNumber || ''}, ${base.bag.postalCode || ''} ${base.bag.city || ''}`.replace(/\s+/g, ' ').trim();
  const auditKey = insp?.id || insp?.clientId || '';
  const houseKey = (base.bag?.pandId && base.bag.pandId !== '0034100000029155' 
    ? base.bag.pandId 
    : fullAddr).toLowerCase().trim();

  let candidateSv = (insp as any)?.streetviewUrl || (insp as any)?.streetview_url || (insp as any)?.building_details?.streetview_url || '';
  if (!candidateSv) {
    candidateSv = (fullAddr ? localStorage.getItem(`streetview_url_${fullAddr.toLowerCase().trim()}`) : null) || '';
  }

  const isJaagmeent1 = isJaagmeent1Address(fullAddr) || isJaagmeent1Address(base.bag?.address);
  if (isJaagmeent1) {
    // If candidateSv points to Jaagmeent 175 (HEMINK van coords), purge it
    if (candidateSv && (candidateSv.includes('52.3359') || candidateSv.includes('5.2361'))) {
      candidateSv = '';
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(`streetview_url_${fullAddr.toLowerCase().trim()}`);
        localStorage.removeItem('streetview_url_jaagmeent 1 1356 aa almere');
        localStorage.removeItem('streetview_url_jaagmeent 1, 1356 aa almere');
      }
    }
    if (!candidateSv) {
      candidateSv = 'https://maps.google.com/maps?layer=c&cbll=52.33702599569312,5.232569310471482&cbp=0,102,0,1,0';
    }
  }
  if (candidateSv && !isGoogleStreetViewUrl(candidateSv)) {
    candidateSv = '';
  }
  if (candidateSv && candidateSv.includes('output=svembed') && !candidateSv.includes('cbll=')) {
    candidateSv = '';
  }

  let resolvedStreetview = candidateSv;

  if (!resolvedStreetview && fullAddr) {
    try {
      const presentation = await resolvePropertyMapPresentation(fullAddr);
      if (presentation?.embedUrl) {
        resolvedStreetview = presentation.embedUrl;
      }
    } catch (e) {
      console.warn('Could not resolve Street View embed URL via presentation:', e);
    }
  }

  base.streetviewUrl = resolvedStreetview;
  base.bag.streetviewUrl = resolvedStreetview;

  // 3. Hydrate Chapter 3: Exterior (Facades, Gevels, Photos & Kozijnen)
  const inspectionPhotos: any[] = Array.isArray(insp?.photos) ? insp.photos : [];

  const getSidePhotos = (sideKey: 'voor' | 'achter' | 'links' | 'rechts', dutchName: string): string[] => {
    const urls: string[] = [];
    if (appSnapshotMatches && photoCapture?.exterior?.[sideKey] && Array.isArray(photoCapture.exterior[sideKey])) {
      photoCapture.exterior[sideKey].forEach(u => {
        if (u) urls.push(getPhotoDisplayUrl(u));
      });
    }

    // Also match photos from inspectionData.photos
    inspectionPhotos.forEach(p => {
      const cat = String(p.category || '').toLowerCase();
      const scope = String(p.scope || '').toLowerCase();
      const gevel = String(p.gevel || '').toLowerCase();
      const isSideMatch = cat.includes(sideKey) || 
                          cat.includes(dutchName.toLowerCase()) ||
                          gevel.includes(sideKey) ||
                          gevel.includes(dutchName.toLowerCase()) ||
                          (sideKey === 'voor' && (scope === 'exterior' || scope === 'exterieur') && !cat.includes('achter') && !cat.includes('links') && !cat.includes('rechts'));
      if (isSideMatch) {
        const u = getPhotoDisplayUrl(p.photo_url || p.file_url || p.url);
        if (u && !urls.includes(u)) {
          urls.push(u);
        }
      }
    });

    return Array.from(new Set(urls));
  };

  base.facadesData = buildAuthoritativeFacadesData(
    insp,
    isRealAudit,
    base.facadesData,
    base.bag?.address,
    inspectionPhotos
  );

  // 4. Hydrate Chapter 4: Interior (Spaces, Rooms, Floor, Installations & Captured Photos)
  const interiorCards: InteriorSpaceCard[] = [];
  const ownerRoomsInfo = extractOwnerInstallationInfo(insp);
  const dbRooms: any[] = Array.isArray((insp as any)?.rooms) ? (insp as any).rooms : [];
  const rawBouwkundigInterior: any[] = Array.isArray((insp as any)?.bouwkundigRows) && (insp as any).bouwkundigRows.length > 0
    ? (insp as any).bouwkundigRows
    : (Array.isArray((insp as any)?.bouwkundig_rows) ? (insp as any).bouwkundig_rows : []);
  const rawConstructiesInterior: any[] = Array.isArray((insp as any)?.constructies) ? (insp as any).constructies : [];

  const recordedRooms = (appSnapshotMatches && photoCapture?.interior) ? photoCapture.interior : {};
  const roomKeys = Object.keys(recordedRooms);

  const interiorInspPhotos = inspectionPhotos.filter(p => {
    const scope = String(p.scope || '').toLowerCase();
    return scope === 'interior' || scope === 'interieur' || Boolean(p.room_id);
  });

  const getRoomInstallationLabels = (roomNameRaw: string): string[] => {
    const target = roomNameRaw.trim().toLowerCase();
    const hits: string[] = [];
    if (ownerRoomsInfo.heatingLocation && ownerRoomsInfo.heatingLocation.trim().toLowerCase() === target) {
      hits.push('Verwarming');
    }
    if (ownerRoomsInfo.tapWaterLocation && ownerRoomsInfo.tapWaterLocation.trim().toLowerCase() === target) {
      hits.push('Tapwater');
    }
    const ventMatch = Object.values(ownerRoomsInfo.ventByFloor || {}).some((arr: any) =>
      Array.isArray(arr) && arr.some(r => String(r === 'Anders' && ownerRoomsInfo.otherVentilatieText ? ownerRoomsInfo.otherVentilatieText : r).trim().toLowerCase() === target)
    );
    if (ventMatch) hits.push('Ventilatie sensor');
    const coolMatch = Object.values(ownerRoomsInfo.coolingByFloor || {}).some((arr: any) =>
      Array.isArray(arr) && arr.some(r => String(r === 'Anders' && ownerRoomsInfo.otherCoolingRoom ? ownerRoomsInfo.otherCoolingRoom : r).trim().toLowerCase() === target)
    );
    if (coolMatch) hits.push('Koeling');
    return hits;
  };

  if (dbRooms.length > 0) {
    dbRooms.forEach((dbRoom: any, rIdx: number) => {
      const rawName = String(dbRoom.name || `Ruimte ${rIdx + 1}`).trim();
      const { displayName, badge, icon } = normalizeRoomDisplayName(rawName);
      const roomFloor = mapFloorToUiLevel(dbRoom.floor, rawName);
      const photos: SpacePhoto[] = [];

      // Match BackOffice / Inspector photos via room_id or room_name
      interiorInspPhotos.forEach((p, idx) => {
        const pRoomId = String(p.room_id || '').trim();
        const pRoomName = String(p.room_name || p.space || '').trim().toLowerCase();
        if ((dbRoom.id && pRoomId === dbRoom.id) || (pRoomName && (pRoomName === rawName.toLowerCase() || pRoomName === displayName.toLowerCase()))) {
          const u = getPhotoDisplayUrl(p.photo_url || p.file_url || p.url);
          if (u && !photos.some(existing => existing.url === u)) {
            photos.push({
              id: `db-room-${dbRoom.id || rIdx}-${idx}`,
              url: u,
              caption: `${rawName} - ${p.category || 'Inspectie'}`,
              tag: p.category || 'Inspectie'
            });
          }
        }
      });

      const recordedKey = roomKeys.find(k => k.trim().toLowerCase() === rawName.toLowerCase() || k.trim().toLowerCase() === displayName.toLowerCase());
      if (recordedKey) {
        Object.entries(recordedRooms[recordedKey] || {}).forEach(([categoryName, photoUrls]) => {
          (photoUrls || []).forEach((pUrl, pIdx) => {
            if (pUrl) {
              const u = getPhotoDisplayUrl(pUrl);
              if (u && !photos.some(existing => existing.url === u)) {
                photos.push({
                  id: `${recordedKey}-${categoryName}-${pIdx}`,
                  url: u,
                  caption: `${rawName} - ${categoryName}`,
                  tag: categoryName
                });
              }
            }
          });
        });
      }

      const instInRoom = getRoomInstallationLabels(rawName);
      const specs: InteriorSpaceCard['specs'] = [
        { label: 'Verdieping', value: dbRoom.floor || roomFloor },
        { label: 'Installaties (Bewoner)', value: instInRoom.length > 0 ? instInRoom.join(', ') : 'Geen', highlight: instInRoom.length > 0 }
      ];

      interiorCards.push({
        id: `space-db-${dbRoom.id || rIdx}`,
        spaceName: rawName,
        spaceType: rawName,
        floorLevel: roomFloor,
        sectionTitle: 'Ruimte',
        category: 'room' as any,
        icon: icon,
        badgeCode: badge,
        specs,
        photos
      });
    });

    // Add real BackOffice floor / roof rows from bouwkundig_rows
    const nonGevelBouwkundig = rawBouwkundigInterior.filter((r: any) => {
      const t = String(r.type || '').trim().toLowerCase();
      return t === 'vloer' || t === 'dak';
    });
    nonGevelBouwkundig.forEach((b: any, bIdx: number) => {
      const cMatch = rawConstructiesInterior.find((c: any) =>
        (b.constructieId && c.id === b.constructieId) ||
        (b.constructie_id && c.id === b.constructie_id) ||
        (b.constructie && (c.id === b.constructie || c.naam === b.constructie))
      );
      const areaVal = b.oppervlakte ? `${b.oppervlakte} m2` : '';
      const isFloor = String(b.type || '').toLowerCase() === 'vloer';
      interiorCards.push({
        id: `space-bouwkundig-${b.id || bIdx}`,
        spaceName: b.naam || (isFloor ? 'Vloer' : 'Dak'),
        spaceType: dbRooms[0]?.name || (isFloor ? 'Begane grond' : 'Dak'),
        floorLevel: isFloor ? 'Ground Floor' : 'Attic',
        sectionTitle: b.naam || (isFloor ? 'Vloer' : 'Dak'),
        category: isFloor ? 'floor' : ('room' as any),
        icon: isFloor ? 'Layers' : 'Home',
        badgeCode: isFloor ? '(VLOER)' : '(DAK)',
        specs: [
          { label: 'Isolatie', value: cMatch?.naam || b.constructie || 'Onbekend', highlight: true },
          { label: 'Grenst aan', value: b.grenstAan || b.grenst_aan || (isFloor ? 'Grond' : 'Buitenlucht') },
          { label: 'Area', value: areaVal || '0 m2', length: b.breedte || '', width: b.hoogte || '' },
          { label: 'Perimeter', value: b.perimeter || '-' },
          ...(cMatch?.rc || b.rc ? [{ label: 'Rc-waarde', value: String(cMatch?.rc || b.rc) }] : [])
        ],
        photos: []
      });
    });
  } else {
    const inspRoomNames = Array.from(new Set(
      interiorInspPhotos.map(p => p.room_id || p.room_name || p.space || '').filter(Boolean)
    ));
    const allRoomNames = Array.from(new Set([...roomKeys, ...inspRoomNames]));

    if (allRoomNames.length > 0) {
      allRoomNames.forEach((roomKey) => {
        const { displayName, roomType, badge, icon } = normalizeRoomDisplayName(roomKey);
        const categories = recordedRooms[roomKey] || {};
        const photos: SpacePhoto[] = [];

        Object.entries(categories).forEach(([categoryName, photoUrls]) => {
          (photoUrls || []).forEach((pUrl, pIdx) => {
            if (pUrl) {
              photos.push({
                id: `${roomKey}-${categoryName}-${pIdx}`,
                url: getPhotoDisplayUrl(pUrl),
                caption: `${displayName} - ${categoryName}`,
                tag: categoryName
              });
            }
          });
        });

        interiorInspPhotos.forEach((p, idx) => {
          const pRoom = String(p.room_id || p.room_name || p.space || '').toLowerCase();
          if (pRoom === roomKey.toLowerCase() || pRoom === displayName.toLowerCase()) {
            const u = getPhotoDisplayUrl(p.photo_url || p.file_url || p.url);
            if (u && !photos.some(existing => existing.url === u)) {
              photos.push({
                id: `insp-room-${roomKey}-${idx}`,
                url: u,
                caption: `${displayName} - ${p.category || 'Inspectie'}`,
                tag: p.category || 'Inspectie'
              });
            }
          }
        });

        const instInRoom = getRoomInstallationLabels(displayName);
        const specs: InteriorSpaceCard['specs'] = [
          { label: 'Installaties (Bewoner)', value: instInRoom.length > 0 ? instInRoom.join(', ') : 'Geen', highlight: instInRoom.length > 0 }
        ];

        interiorCards.push({
          id: `space-${roomKey.toLowerCase()}`,
          spaceName: displayName,
          spaceType: roomType,
          floorLevel: mapFloorToUiLevel(undefined, roomKey),
          sectionTitle: 'Ruimte',
          category: 'room' as any,
          icon: icon,
          badgeCode: badge,
          specs: specs,
          photos: photos
        });
      });
    }
  }

  // Add Core Installation Cards (Heating, Ventilation, Tapwater, Solar PV)
  const heatingPhotos: SpacePhoto[] = [];
  const ventPhotos: SpacePhoto[] = [];
  const tapPhotos: SpacePhoto[] = [];
  const solarPhotos: SpacePhoto[] = [];

  inspectionPhotos.forEach((p, idx) => {
    const cat = String(p.category || '').toLowerCase();
    const u = getPhotoDisplayUrl(p.photo_url || p.file_url || p.url);
    if (!u) return;

    if (cat.includes('verwarm') || cat.includes('heating')) {
      heatingPhotos.push({ id: `heat-${idx}`, url: u, caption: 'Verwarming inspectie', tag: 'Verwarming' });
    } else if (cat.includes('ventilat') || cat.includes('ventilation')) {
      ventPhotos.push({ id: `vent-${idx}`, url: u, caption: 'Ventilatie inspectie', tag: 'Ventilatie' });
    } else if (cat.includes('tapwater') || cat.includes('water')) {
      tapPhotos.push({ id: `tap-${idx}`, url: u, caption: 'Tapwater inspectie', tag: 'Tapwater' });
    } else if (cat.includes('pv') || cat.includes('zon') || cat.includes('solar')) {
      solarPhotos.push({ id: `solar-${idx}`, url: u, caption: 'Zonnepanelen inspectie', tag: 'Zonne-energie' });
    }
  });

  // Build list of all installations
  const allInstList: any[] = (Array.isArray(insp?.allInstallations) && insp.allInstallations.length > 0)
    ? insp.allInstallations
    : (() => {
        const vList = insp?.verwarming || [];
        const ventList = insp?.ventilatie || [];
        const tList = insp?.tapwater || [];
        const kList = insp?.koeling || [];
        const zList = insp?.zonnepanelen || [];
        const rawCount = Math.max(vList.length, ventList.length, tList.length, kList.length, zList.length, 1);
        let validCount = 1;
        for (let i = 1; i < rawCount; i++) {
          const hasData = Boolean(
            vList[i]?.merk_type || vList[i]?.systeem ||
            ventList[i]?.merk_type || ventList[i]?.systeem ||
            tList[i]?.merk_type || tList[i]?.systeem ||
            kList[i]?.merk_type || kList[i]?.systeem ||
            zList[i]?.merk_type || zList[i]?.systeem
          );
          if (hasData) validCount = i + 1;
        }
        const count = validCount;
        const list = [];
        for (let i = 0; i < count; i++) {
          list.push({
            id: String(i + 1),
            activeCategories: ['Ventilatie', 'Verwarming', 'Tapwater', 'Koeling', 'Zonne-panelen'],
            details: {
              verwarmSysteem: vList[i]?.systeem || insp?.installations?.verwarmSysteem || '',
              verwarmMerkType: vList[i]?.merk_type || vList[i]?.merk || insp?.installations?.verwarmMerkType || '',
              verwarmSpecsBcrg: vList[i]?.specs_bcrg || vList[i]?.bcrg || insp?.installations?.verwarmSpecsBcrg || insp?.installations?.bcrg || '',
              verwarmTypeopwekker: vList[i]?.type_opwekker || insp?.installations?.verwarmTypeopwekker || '',
              verwarmDistributiemedium: vList[i]?.distributiemedium || insp?.installations?.verwarmDistributiemedium || '',
              verwarmWatertemprater: vList[i]?.water_temp || vList[i]?.wateraanvoertemperatuur || insp?.installations?.verwarmWatertemprater || '',
              verwarmAfgiftesysteem: vList[i]?.afgiftesysteem || insp?.installations?.verwarmAfgiftesysteem || '',
              verwarmRegeling: vList[i]?.regeling || insp?.installations?.verwarmRegeling || '',
              verwarmPhotoUrl: vList[i]?.photo_url || '',

              ventSysteem: ventList[i]?.systeem || insp?.installations?.ventSysteem || '',
              ventMerkType: ventList[i]?.merk_type || ventList[i]?.merk || insp?.installations?.ventMerkType || '',
              ventSpecsBcrg: ventList[i]?.specs_bcrg || ventList[i]?.bcrg || insp?.installations?.ventSpecsBcrg || '',
              ventVentilatiesysteem: ventList[i]?.ventilatiesysteem || insp?.installations?.ventVentilatiesysteem || '',
              ventSubsysteem: ventList[i]?.subsysteem || insp?.installations?.ventSubsysteem || '',
              ventLuchtdichtheid: ventList[i]?.luchtdichtheid || insp?.installations?.ventLuchtdichtheid || '',
              ventOpgaveVentilatoren: ventList[i]?.opgave_ventilatoren || ventList[i]?.opgaveVentilatoren || insp?.installations?.ventOpgaveVentilatoren || '',
              ventTypeElektromotor: ventList[i]?.type_elektromotor || ventList[i]?.type_ventilator || ventList[i]?.typeElektromotor || insp?.installations?.ventTypeElektromotor || '',
              ventNatuurlijkeVentilatie: ventList[i]?.natuurlijke_ventilatie || ventList[i]?.natuurlijkeVentilatie || insp?.installations?.ventNatuurlijkeVentilatie || '',
              ventPhotoUrl: ventList[i]?.photo_url || '',

              tapSysteem: tList[i]?.systeem || insp?.installations?.tapSysteem || '',
              tapMerkType: tList[i]?.merk_type || tList[i]?.merk || insp?.installations?.tapMerkType || '',
              tapSpecsBcrg: tList[i]?.specs_bcrg || tList[i]?.bcrg || insp?.installations?.tapSpecsBcrg || '',
              tapTypeOpwekker: tList[i]?.type_opwekker || insp?.installations?.tapTypeOpwekker || '',
              tapAfgifteKeuken: tList[i]?.afgifte_keuken || insp?.installations?.tapAfgifteKeuken || '',
              tapAfgifteBadkamer: tList[i]?.afgifte_badkamer || insp?.installations?.tapAfgifteBadkamer || '',
              tapPhotoUrl: tList[i]?.photo_url || '',

              koelSysteem: kList[i]?.systeem || insp?.installations?.koelSysteem || '',
              koelTotaalOppervlakte: kList[i]?.totaal_oppervlakte || kList[i]?.oppervlakte || insp?.installations?.koelTotaalOppervlakte || '',
              koelAantalOpwekkers: kList[i]?.aantal_opwekkers || insp?.installations?.koelAantalOpwekkers || '',
              koelMerkType: kList[i]?.merk_type || kList[i]?.merk || insp?.installations?.koelMerkType || '',
              koelInstallatiejaar: kList[i]?.installatiejaar || insp?.installations?.koelInstallatiejaar || '',
              koelTypeOpwekker: kList[i]?.type_opwekker || kList[i]?.type_installatie || insp?.installations?.koelTypeOpwekker || '',
              koelExpansie: kList[i]?.expansie || insp?.installations?.koelExpansie || '',
              koelTotaalVermogen: kList[i]?.totaal_vermogen || insp?.installations?.koelTotaalVermogen || '',
              koelKwaliteitsverklaring: kList[i]?.kwaliteitsverklaring || insp?.installations?.koelKwaliteitsverklaring || '',
              koelRendement: kList[i]?.rendement || insp?.installations?.koelRendement || '',
              koelCode: kList[i]?.code || kList[i]?.specs_bcrg || insp?.installations?.koelCode || '',
              koelDistributiemedium: kList[i]?.distributiemedium || insp?.installations?.koelDistributiemedium || '',
              koelWateraanvoertemperatuur: kList[i]?.wateraanvoertemperatuur || insp?.installations?.koelWateraanvoertemperatuur || '',
              koelHoofdcirculatiepomp: kList[i]?.hoofdcirculatiepomp || insp?.installations?.koelHoofdcirculatiepomp || '',
              koelVermogenPomp: kList[i]?.vermogen_pomp || insp?.installations?.koelVermogenPomp || '',
              koelAantalBouwlagen: kList[i]?.aantal_bouwlagen || insp?.installations?.koelAantalBouwlagen || '',
              koelTypeAfgiftesysteem: kList[i]?.type_afgiftesysteem || kList[i]?.afgiftesysteem || insp?.installations?.koelTypeAfgiftesysteem || '',
              koelTypeRegeling: kList[i]?.type_regeling || kList[i]?.regeling || insp?.installations?.koelTypeRegeling || '',
              koelPhotoUrl: kList[i]?.photo_url || '',

              zonSysteem: zList[i]?.systeem || insp?.installations?.zonSysteem || '',
              zonMerkType: zList[i]?.merk_type || zList[i]?.merk || insp?.installations?.zonMerkType || '',
              zonSpecsBcrg: zList[i]?.specs_bcrg || zList[i]?.bcrg || zList[i]?.code || insp?.installations?.zonSpecsBcrg || insp?.installations?.zonCode || insp?.installations?.bcrg || '',
              zonAantal: zList[i]?.aantal || insp?.installations?.zonAantal || '',
              zonWattpiekvermogen: zList[i]?.wattpiekvermogen || insp?.installations?.zonWattpiekvermogen || '',
              zonHellingshook: zList[i]?.hellingshook || insp?.installations?.zonHellingshook || '',
              zonOrientatie: zList[i]?.orientatie || insp?.installations?.zonOrientatie || '',
              zonBouwintegratie: zList[i]?.bouwintegratie || insp?.installations?.zonBouwintegratie || '',
              zonPhotoUrl: zList[i]?.photo_url || ''
            }
          });
        }
        return list;
      })();

  allInstList.forEach((inst, instIdx) => {
    const d = inst.details || {};
    const suffix = instIdx === 0 ? '' : `-${instIdx + 1}`;
    const labelNum = allInstList.length > 1 ? ` ${instIdx + 1}` : '';

    // Verwarming Card
    const verwPhotos = heatingPhotos.filter(p => !p.tag.includes('-') || p.tag.includes(String(instIdx + 1)));
    interiorCards.push({
      id: `space-verwarming-sys${suffix}`,
      spaceName: `Verwarming${labelNum}`,
      spaceType: 'Installatie',
      floorLevel: 'Begane grond / Zolder',
      sectionTitle: `Verwarming${labelNum}`,
      category: 'heating',
      icon: 'Flame',
      badgeCode: `(VERW${labelNum.trim() ? ' ' + (instIdx + 1) : ''})`,
      specs: [
        { label: 'Systeem', value: d.verwarmSysteem || (isRealAudit ? 'Individueel' : installatie.heatingSystemType) || 'Individueel', highlight: true },
        { label: 'Brand & Type', value: d.verwarmMerkType || (isRealAudit ? '-' : 'Nefit Trendline HRC30'), highlight: true },
        { label: 'BCRG', value: d.verwarmSpecsBcrg || '-', bcrg: d.verwarmSpecsBcrg || undefined, highlight: true },
        ...(ownerRoomsInfo.heatingLocation ? [{ label: 'Locatie (Bewoner)', value: ownerRoomsInfo.heatingLocation, highlight: true }] : []),
        { label: 'Type opwekker', value: d.verwarmTypeopwekker || 'Gasgestookte ketel' },
        { label: 'Distributiemedium', value: d.verwarmDistributiemedium || 'Water' },
        { label: 'Wateraanvoertemperatuur', value: d.verwarmWatertemprater || '90/70 °C' },
        { label: 'Afgiftesysteem', value: d.verwarmAfgiftesysteem || 'Radiatoren / convectoren' },
        { label: 'Regeling', value: d.verwarmRegeling || 'Regeling in hoofdvertrek' }
      ],
      photos: isRealAudit ? verwPhotos : (verwPhotos.length > 0 ? verwPhotos : [
        { id: `mock-heat-${instIdx + 1}`, url: '/assets/v2/images/heating_boiler_nefit_1789462276510.jpg', caption: `Verwarmingstoestel installatie ${labelNum}`.trim(), tag: 'CV-Ketel' }
      ])
    });

    // Ventilatie Card
    const vPhotos = ventPhotos.filter(p => !p.tag.includes('-') || p.tag.includes(String(instIdx + 1)));
    interiorCards.push({
      id: `space-ventilatie-sys${suffix}`,
      spaceName: `Ventilatie${labelNum}`,
      spaceType: 'Installatie',
      floorLevel: 'Begane grond',
      sectionTitle: `Ventilatie${labelNum}`,
      category: 'ventilation',
      icon: 'Wind',
      badgeCode: `(VENT${labelNum.trim() ? ' ' + (instIdx + 1) : ''})`,
      specs: [
        { label: 'Systeem', value: d.ventSysteem || 'Individueel', highlight: true },
        { label: 'Brand & Type', value: d.ventMerkType || (isRealAudit ? '-' : ((installatie.ventilationOpwekker === 'Anders' ? installatie.otherVentilationOpwekker : installatie.ventilationOpwekker) || 'Itho Daalderop CVE-S')), highlight: true },
        { label: 'BCRG', value: d.ventSpecsBcrg || '-', bcrg: d.ventSpecsBcrg || undefined, highlight: true },
        ...(ownerRoomsInfo.ventRoomsSummary ? [{ label: 'Sensor ruimtes (Bewoner)', value: ownerRoomsInfo.ventRoomsSummary, highlight: true }] : []),
        { label: 'Ventilatiesysteem', value: d.ventVentilatiesysteem || 'C Mechanische afvoer' },
        { label: 'Subsysteem', value: d.ventSubsysteem || 'C1 Standaard', highlight: true },
        { label: 'Luchtdichtheidsklasse', value: d.ventLuchtdichtheid || 'Onbekend' },
        { label: 'Opgave ventilatoren', value: d.ventOpgaveVentilatoren || 'Onbekend' },
        { label: 'Type elektromotor', value: d.ventTypeElektromotor || 'Wisselstroom' },
        { label: 'Natuurlijke ventilatie', value: d.ventNatuurlijkeVentilatie || 'Nee' }
      ],
      photos: isRealAudit ? vPhotos : (vPhotos.length > 0 ? vPhotos : [
        { id: `mock-vent-${instIdx + 1}`, url: '/assets/v2/images/ventilation_unit_itho_1789462291580.jpg', caption: `Ventilatie unit type C ${labelNum}`.trim(), tag: 'Ventilatie' }
      ])
    });

    // Tapwater Card
    const tPhotos = tapPhotos.filter(p => !p.tag.includes('-') || p.tag.includes(String(instIdx + 1)));
    interiorCards.push({
      id: `space-tapwater-sys${suffix}`,
      spaceName: `Tapwater${labelNum}`,
      spaceType: 'Installatie',
      floorLevel: 'Zolder / Keuken',
      sectionTitle: `Tapwater${labelNum}`,
      category: 'tapwater',
      icon: 'Droplets',
      badgeCode: `(TAP${labelNum.trim() ? ' ' + (instIdx + 1) : ''})`,
      specs: [
        { label: 'Systeem', value: d.tapSysteem || 'Individueel', highlight: true },
        { label: 'Brand & Type', value: d.tapMerkType || (isRealAudit ? '-' : (installatie.tapWaterDevice || 'Nefit Trendline (Interne)')), highlight: true },
        { label: 'BCRG', value: d.tapSpecsBcrg || '-', bcrg: d.tapSpecsBcrg || undefined, highlight: true },
        ...(ownerRoomsInfo.tapWaterLocation ? [{ label: 'Locatie (Bewoner)', value: ownerRoomsInfo.tapWaterLocation, highlight: true }] : []),
        { label: 'Opwekker', value: d.tapTypeOpwekker || 'Compleet toestel' },
        { label: 'Aflevertemperatuur', value: 'Onbekend' },
        { label: 'Afgiftesysteem keuken', value: d.tapAfgifteKeuken || '< 2 m' },
        { label: 'Afgiftesysteem badkamer', value: d.tapAfgifteBadkamer || '< 2 m' },
        { label: 'Circulatieleiding aanwezig', value: 'Nee' }
      ],
      photos: isRealAudit ? tPhotos : (tPhotos.length > 0 ? tPhotos : [
        { id: `mock-tap-${instIdx + 1}`, url: '/assets/v2/images/heating_boiler_nefit_1789462276510.jpg', caption: `Combiketel tapwatervoorziening ${labelNum}`.trim(), tag: 'Tapwater' }
      ])
    });

    // Solar Card
    const hasSolar = isRealAudit ? Boolean(d.zonMerkType || d.zonAantal || d.zonSpecsBcrg || d.zonSysteem) : installatie.solarPanels !== false;
    if (hasSolar || instIdx === 0) {
      interiorCards.push({
        id: `space-solar-sys${suffix}`,
        spaceName: `Zonne-Energie${labelNum}`,
        spaceType: 'Installatie',
        floorLevel: 'Dak',
        sectionTitle: `Zonne-Energie${labelNum}`,
        category: 'solar',
        icon: 'Sun',
        badgeCode: `(PV${labelNum.trim() ? ' ' + (instIdx + 1) : ''})`,
        specs: [
          { label: 'Brand & Type', value: d.zonMerkType || (isRealAudit ? '-' : (installatie.solarBrandAndType || 'DMEGC – DM400M10/B54HBB')), highlight: true },
          { label: 'BCRG', value: d.zonSpecsBcrg || (isRealAudit ? '-' : '20201695GK'), bcrg: d.zonSpecsBcrg || (isRealAudit ? undefined : '20201695GK'), highlight: true },
          { label: 'Hellingshoek', value: d.zonHellingshook || (isRealAudit ? '0' : `${installatie.solarTiltAngle || 13}°`) },
          { label: 'Aantal', value: d.zonAantal || (isRealAudit ? '0' : `${installatie.solarPanelCount || 8} panelen`) },
          { label: 'Orientatie', value: d.zonOrientatie || (isRealAudit ? 'Z' : 'Zuidoost') },
          { label: 'Wattpiekvermogen', value: d.zonWattpiekvermogen || (isRealAudit ? '0' : '205.13 Wp/m² (Tot. ~3.200 Wp)'), highlight: true },
          { label: 'Bouwintegratie', value: d.zonBouwintegratie || 'Sterk geventileerd' }
        ],
        photos: isRealAudit ? solarPhotos : (solarPhotos.length > 0 ? solarPhotos : [
          { id: `mock-pv-${instIdx + 1}`, url: '/assets/v2/images/pv_inverter_solaredge_1789462284120.jpg', caption: `PV installatie omvormer ${labelNum}`.trim(), tag: 'Solar PV' }
        ])
      });
    }

    // Cooling Card (if cooling present or Bewoner selected cooling rooms)
    if (d.koelSysteem || d.koelMerkType || d.koelTotaalOppervlakte || (insp?.koeling && insp.koeling[instIdx]?.systeem) || (instIdx === 0 && (ownerRoomsInfo.coolingRoomsSummary || ownerRoomsInfo.ownerInst?.activeCooling))) {
      interiorCards.push({
        id: `space-koeling-sys${suffix}`,
        spaceName: `Koeling${labelNum}`,
        spaceType: 'Installatie',
        floorLevel: 'Begane grond',
        sectionTitle: `Koeling${labelNum}`,
        category: 'cooling',
        icon: 'Snowflake',
        badgeCode: `(KOEL${labelNum.trim() ? ' ' + (instIdx + 1) : ''})`,
        specs: [
          { label: 'Systeem', value: d.koelSysteem || 'Individueel', highlight: true },
          ...(ownerRoomsInfo.coolingRoomsSummary ? [{ label: 'Gekoelde ruimtes (Bewoner)', value: ownerRoomsInfo.coolingRoomsSummary, highlight: true }] : []),
          { label: 'Totaal gebruiksoppervlakte systeem', value: d.koelTotaalOppervlakte || '0 m2' },
          { label: 'Aantal opwekkers', value: d.koelAantalOpwekkers || 'Een' },
          { label: 'Brand & Type', value: d.koelMerkType || '-', highlight: true },
          { label: 'Installatiejaar', value: d.koelInstallatiejaar || '0' },
          { label: 'Type opwekker', value: d.koelTypeOpwekker || 'Compressiekoeling' },
          { label: 'Expansie', value: d.koelExpansie || 'Directe koeling in de ruimte (airconditioning)' },
          { label: 'Totaal vermogen opwekker [kW]', value: d.koelTotaalVermogen || '0' },
          { label: 'Kwaliteitsverklaring koude opwekker', value: d.koelKwaliteitsverklaring || 'Nee' },
          { label: 'Rendement / EER [-]', value: d.koelRendement || '0' },
          { label: 'Code', value: d.koelCode || '-' },
          { label: 'Distributiemedium', value: d.koelDistributiemedium || 'Water' },
          { label: 'Wateraanvoertemperatuur', value: d.koelWateraanvoertemperatuur || 'Onbekend' },
          { label: 'Hoofdcirculatiepomp', value: d.koelHoofdcirculatiepomp || 'Onbekend' },
          { label: 'Vermogen hoofdcirculatiepomp [W]', value: d.koelVermogenPomp || '0' },
          { label: 'Aantal bouwlagen leidingen', value: d.koelAantalBouwlagen || '0' },
          { label: 'Type Afgiftesysteem', value: d.koelTypeAfgiftesysteem || 'Vloerkoeling' },
          { label: 'Type regeling afgiftesysteem', value: d.koelTypeRegeling || 'Standalone regeling' }
        ],
        photos: []
      });
    }
  });

  const hasDbRooms = dbRooms.length > 0;
  const hasAuthoritativeBouwkundig = rawBouwkundigInterior.some((r: any) => {
    const t = String(r.type || '').trim().toLowerCase();
    return t === 'gevel' || (!t && (r.gevel || String(r.naam || '').toLowerCase().includes('gevel')));
  });

  // Always prefer authoritative DB rooms + installations + non-mock interiorCards when DB rooms exist
  if (hasDbRooms) {
    const nonMockInspSpaces = (insp?.interiorSpacesData && !isMockInteriorSpacesList(insp.interiorSpacesData)) ? insp.interiorSpacesData : [];
    const customSavedCards = nonMockInspSpaces.filter((c: any) =>
      !String(c.id || '').startsWith('space-db-') &&
      !String(c.id || '').startsWith('space-bouwkundig-') &&
      !String(c.id || '').startsWith('space-verwarming-') &&
      !String(c.id || '').startsWith('space-ventilatie-') &&
      !String(c.id || '').startsWith('space-tapwater-') &&
      !String(c.id || '').startsWith('space-solar-') &&
      !String(c.id || '').startsWith('space-koeling-') &&
      !interiorCards.some(ic => ic.id === c.id)
    );
    const mergedInterior = interiorCards.map(ic => {
      const prevMatch = nonMockInspSpaces.find((c: any) => c.id === ic.id);
      if (prevMatch && Array.isArray(prevMatch.photos) && prevMatch.photos.length > 0) {
        const mergedPhotos = Array.from(new Map([...ic.photos, ...prevMatch.photos].map((p: any) => [p.url, p])).values());
        return { ...ic, photos: mergedPhotos };
      }
      return ic;
    });
    base.interiorSpacesData = [...mergedInterior, ...customSavedCards];
  } else if (insp?.interiorSpacesData && insp.interiorSpacesData.length > 0 && !isMockInteriorSpacesList(insp.interiorSpacesData)) {
    base.interiorSpacesData = insp.interiorSpacesData;
  } else if (base.interiorSpacesData && base.interiorSpacesData.length > 0 && !isMockInteriorSpacesList(base.interiorSpacesData)) {
    base.interiorSpacesData = base.interiorSpacesData.map(card => {
      if (card.photos && card.photos.length > 0) return card;
      const matchingGenerated = interiorCards.find(c => c.id === card.id || c.spaceType === card.spaceType);
      if (matchingGenerated && matchingGenerated.photos && matchingGenerated.photos.length > 0) {
        return { ...card, photos: matchingGenerated.photos };
      }
      return card;
    });
  } else {
    base.interiorSpacesData = interiorCards;
  }

  // Rehydrate from Database floorplan_questions.v2Dossier first (without letting stale mock facades/spaces overwrite authoritative BackOffice data)
  try {
    const fpq = (insp as any)?.building_details?.floorplan_questions;
    if (fpq) {
      const parsedFpq = typeof fpq === 'string' ? JSON.parse(fpq) : fpq;
      if (parsedFpq?.v2Dossier && typeof parsedFpq.v2Dossier === 'object') {
        const v2 = parsedFpq.v2Dossier;
        if (v2.bewoner) base.bewoner = { ...base.bewoner, ...v2.bewoner };
        if (v2.bag) base.bag = { ...base.bag, ...v2.bag };
        if (v2.generalDetails) base.generalDetails = { ...base.generalDetails, ...v2.generalDetails };
        if (v2.technicalDetails) base.technicalDetails = { ...base.technicalDetails, ...v2.technicalDetails };
        if (v2.inspector) base.inspector = { ...base.inspector, ...v2.inspector };
        if (hasValidBidData(v2.bidIntern)) base.bidIntern = { ...base.bidIntern, ...v2.bidIntern };
        if (!rawConstructiesInterior.length && Array.isArray(v2.envelope) && v2.envelope.length > 0) base.envelope = v2.envelope;
        if (v2.installations) base.installations = { ...base.installations, ...v2.installations };
        if (v2.inspectorCertNumber) base.inspectorCertNumber = v2.inspectorCertNumber;
        if (v2.certificationInstitute) base.certificationInstitute = v2.certificationInstitute;
        if (v2.inspectionDate) base.inspectionDate = v2.inspectionDate;
        if (v2.invoerdatum) base.invoerdatum = v2.invoerdatum;
        if (v2.protocolVersion) base.protocolVersion = v2.protocolVersion;
        if (!hasAuthoritativeBouwkundig && Array.isArray(v2.facadesData) && v2.facadesData.length > 0) {
          base.facadesData = buildAuthoritativeFacadesData(insp, isRealAudit, v2.facadesData, base.bag?.address, inspectionPhotos);
        }
        if (!hasDbRooms && Array.isArray(v2.interiorSpacesData) && v2.interiorSpacesData.length > 0 && !isMockInteriorSpacesList(v2.interiorSpacesData)) {
          base.interiorSpacesData = v2.interiorSpacesData;
        }
        if (Array.isArray(v2.floorplans) && v2.floorplans.length > 0) base.floorplans = v2.floorplans;
      }
    }
  } catch (e) {}

  // Always enforce Bewoner installation room fields from DB / owner_installations onto base.installations
  base.installations = {
    ...base.installations,
    heatingLocation: ownerRoomsInfo.heatingLocation || base.installations?.heatingLocation,
    tapWaterLocation: ownerRoomsInfo.tapWaterLocation || base.installations?.tapWaterLocation,
    ventilationSensorsByFloor: (ownerRoomsInfo.ventByFloor && Object.keys(ownerRoomsInfo.ventByFloor).length > 0)
      ? ownerRoomsInfo.ventByFloor
      : base.installations?.ventilationSensorsByFloor,
    coolingRoomsByFloor: (ownerRoomsInfo.coolingByFloor && Object.keys(ownerRoomsInfo.coolingByFloor).length > 0)
      ? ownerRoomsInfo.coolingByFloor
      : base.installations?.coolingRoomsByFloor,
    otherCoolingRoom: ownerRoomsInfo.otherCoolingRoom || base.installations?.otherCoolingRoom,
    otherVentilatieText: ownerRoomsInfo.otherVentilatieText || base.installations?.otherVentilatieText
  };

  // Authoritative Database sync: only fall back to localStorage if DB doesn't have v2Dossier
  const hydrateAuditId = insp?.clientId || insp?.id || 'default';
  const fpqDb = (insp as any)?.floorplan_questions || (insp as any)?.building_details?.floorplan_questions;
  const hasDbV2 = Boolean(
    fpqDb &&
    (() => {
      try {
        const p = typeof fpqDb === 'string' ? JSON.parse(fpqDb) : fpqDb;
        return p?.v2Dossier && typeof p.v2Dossier === 'object' && p.v2Dossier.bag;
      } catch { return false; }
    })()
  );

  if (!hasDbV2 && typeof localStorage !== 'undefined') {
    try {
      const rawStored = (hydrateAuditId && hydrateAuditId !== 'default') ? localStorage.getItem(`invoersheet_v2_dossier_${hydrateAuditId}`) : null;
      if (rawStored) {
        const stored = JSON.parse(rawStored);
        if (stored && typeof stored === 'object') {
          if (stored.bewoner) base.bewoner = { ...base.bewoner, ...stored.bewoner };
          if (stored.bag) base.bag = { ...base.bag, ...stored.bag };
          if (stored.generalDetails) base.generalDetails = { ...base.generalDetails, ...stored.generalDetails };
          if (stored.technicalDetails) base.technicalDetails = { ...base.technicalDetails, ...stored.technicalDetails };
          if (stored.inspector) base.inspector = { ...base.inspector, ...stored.inspector };
          if (hasValidBidData(stored.bidIntern)) base.bidIntern = { ...base.bidIntern, ...stored.bidIntern };
          if (stored.inspectorCertNumber) base.inspectorCertNumber = stored.inspectorCertNumber;
          if (stored.certificationInstitute) base.certificationInstitute = stored.certificationInstitute;
          if (stored.inspectionDate) base.inspectionDate = stored.inspectionDate;
          if (stored.invoerdatum) base.invoerdatum = stored.invoerdatum;
          if (stored.protocolVersion) base.protocolVersion = stored.protocolVersion;
          if (!rawConstructiesInterior.length && Array.isArray(stored.envelope) && stored.envelope.length > 0) base.envelope = stored.envelope;
          if (stored.installations) {
            base.installations = {
              ...base.installations,
              ...stored.installations,
              heatingLocation: ownerRoomsInfo.heatingLocation || stored.installations?.heatingLocation || base.installations?.heatingLocation,
              tapWaterLocation: ownerRoomsInfo.tapWaterLocation || stored.installations?.tapWaterLocation || base.installations?.tapWaterLocation,
              ventilationSensorsByFloor: (ownerRoomsInfo.ventByFloor && Object.keys(ownerRoomsInfo.ventByFloor).length > 0)
                ? ownerRoomsInfo.ventByFloor
                : stored.installations?.ventilationSensorsByFloor,
              coolingRoomsByFloor: (ownerRoomsInfo.coolingByFloor && Object.keys(ownerRoomsInfo.coolingByFloor).length > 0)
                ? ownerRoomsInfo.coolingByFloor
                : stored.installations?.coolingRoomsByFloor
            };
          }
          if (Array.isArray(stored.facadesData) && stored.facadesData.length > 0) {
            base.facadesData = (base.facadesData && base.facadesData.length > 0)
              ? base.facadesData.map(bf => {
                  const sf = stored.facadesData.find((s: any) => s.id === bf.id || s.title === bf.title);
                  if (!sf) return bf;
                  const sfPhotos = (sf.photoUrls && sf.photoUrls.length > 0) ? sf.photoUrls : (sf.photoUrl ? [sf.photoUrl] : []);
                  const bfPhotos = (bf.photoUrls && bf.photoUrls.length > 0) ? bf.photoUrls : (bf.photoUrl ? [bf.photoUrl] : []);
                  const merged = Array.from(new Set([...bfPhotos, ...sfPhotos]));
                  return {
                    ...bf,
                    photoUrls: merged,
                    photoUrl: merged[0] || bf.photoUrl || ''
                  };
                })
              : stored.facadesData;
          }
          if (!hasDbRooms && stored.interiorSpacesData && stored.interiorSpacesData.length > 0 && !isMockInteriorSpacesList(stored.interiorSpacesData)) {
            if (!base.interiorSpacesData || base.interiorSpacesData.length === 0 || isMockInteriorSpacesList(base.interiorSpacesData)) {
              base.interiorSpacesData = stored.interiorSpacesData;
            }
          }
        }
      }
    } catch (e) {}
  } else if (hasDbV2 && typeof localStorage !== 'undefined') {
    try {
      if (hydrateAuditId && hydrateAuditId !== 'default') {
        localStorage.setItem(`invoersheet_v2_dossier_${hydrateAuditId}`, JSON.stringify(base));
      }
    } catch (e) {}
  }

  if (base.interiorSpacesData && Array.isArray(base.interiorSpacesData)) {
    base.interiorSpacesData = harmonizeInstallationCardSpecs(base.interiorSpacesData);
  }

  base.validationRules = (Array.isArray(base.validationRules) && base.validationRules.length > 0)
    ? base.validationRules
    : (initialProjectDossier.validationRules || []);
  base.drawings = (Array.isArray(base.drawings) && base.drawings.length > 0)
    ? base.drawings
    : (initialProjectDossier.drawings || []);

  return base;
}
