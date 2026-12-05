import { idbGet, idbPut } from './idbKv';
import { normalizeAddressKey } from './buildingAnswers';
import { InspectionData } from '../pages/backoffice/backofficeTypes';

const PREFIX = 'backofficeInspectionData:v1:';

export function createDefaultInspectionData(address: string, fullName = '', email = '', phone = ''): InspectionData {
  return {
    algemeen: {
      woning: {
        bouwfase: 'Bestaande bouw',
        opname: 'Basisopname',
        adres: address,
        gebouwtype: 'Woonhuis',
        subtype: 'Eengezinswoning',
        ligging: 'Tussenwoning',
        daktype: 'Zadeldek',
        gebouwhoogte: '8.5',
        postcode: '',
        pandId: '0363010012145564',
        vboId: '0363010012145564',
        plaats: 'Amsterdam',
        wijk: 'Centrum',
        gemeent: 'Amsterdam',
        technischComplex: '',
        financieelComplex: '',
        svbStatus: '',
        bron: 'BAG'
      },
      bewoner: {
        nummer: '1',
        persoon: fullName,
        adres: address,
        postcode: '',
        plaats: '',
        telefoon: phone,
        email: email
      },
      inspector: {
        adviseur: '',
        adres: '',
        postcode: '',
        plaats: '',
        telefoon: '',
        email: '',
        certificaathouder: '',
        gebruiker: '',
        opnamedatum: new Date().toISOString().split('T')[0],
        invoerdatum: new Date().toISOString().split('T')[0]
      },
      technical: {
        gboTs: [''],
        leidingdoorvoeren: '',
        aantal: '',
        avr: ''
      },
      bidIntern: {
        fullName: '',
        phoneNumber: '',
        email: '',
        contactAddress: ''
      }
    },
    constructies: [],
    kozijnen: [],
    installations: {} as any
  };
}

export function inspectionDataIdbKey(addressKey: string): string {
  return `${PREFIX}${addressKey}`;
}

export async function loadInspectionData(address: string, fallbackProfile?: { fullName?: string, email?: string, phone?: string }): Promise<InspectionData> {
  const addressKey = normalizeAddressKey(address);
  if (!addressKey) {
    return createDefaultInspectionData(address, fallbackProfile?.fullName, fallbackProfile?.email, fallbackProfile?.phone);
  }
  const raw = await idbGet<unknown>(inspectionDataIdbKey(addressKey));
  if (!raw || typeof raw !== 'object') {
    return createDefaultInspectionData(address, fallbackProfile?.fullName, fallbackProfile?.email, fallbackProfile?.phone);
  }
  return raw as InspectionData;
}

export async function saveInspectionData(address: string, data: InspectionData): Promise<void> {
  const addressKey = normalizeAddressKey(address);
  if (!addressKey) return;
  await idbPut(inspectionDataIdbKey(addressKey), data);
}
