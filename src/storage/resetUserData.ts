import { ALGEMEEN_STORAGE_KEY } from './algemeenData';
import { HOUSE_DESIGN_PAGE_STORAGE_KEY } from './houseDesignPageData';
import {
  INSULATION_IMAGES_STORAGE_KEY,
  INSULATION_STORAGE_KEY,
} from './insulationData';
import { PHOTO_CAPTURE_STORAGE_KEY } from './photoCaptureData';
import { buildingAnswersIdbKey, normalizeAddressKey } from './buildingAnswers';
import { idbDelete, idbDeleteByPrefix } from './idbKv';

const LS_INSTALLATIE = 'massEPA_installatie_v1';
const LS_KOZIJN_GLAS = 'massEPA_kozijn_glas_v1';
const LS_INTERIOR = 'massEPA_photoInterior_v1';
const LS_INTERIOR_ROOMS = 'massEPA_photoInteriorRooms_v1';
const LS_HOUSE_DESIGN_META = 'houseDesignPageMeta';
const LS_CONFIRMED_FIELDS = 'algemeenConfirmedFields';
const IDB_HOUSE_DESIGN_FILES = 'massEPA_upload_files_v1';
const IDB_KOZIJN_IMAGES = 'massEPA_kozijn_images_v1';

const LOCAL_STORAGE_KEYS = [
  ALGEMEEN_STORAGE_KEY,
  HOUSE_DESIGN_PAGE_STORAGE_KEY,
  LS_HOUSE_DESIGN_META,
  LS_CONFIRMED_FIELDS,
  INSULATION_STORAGE_KEY,
  INSULATION_IMAGES_STORAGE_KEY,
  LS_INSTALLATIE,
  LS_KOZIJN_GLAS,
  PHOTO_CAPTURE_STORAGE_KEY,
  LS_INTERIOR,
  LS_INTERIOR_ROOMS,
] as const;

const INDEXED_DB_KEYS = [
  PHOTO_CAPTURE_STORAGE_KEY,
  IDB_HOUSE_DESIGN_FILES,
  INSULATION_IMAGES_STORAGE_KEY,
  IDB_KOZIJN_IMAGES,
] as const;

function removeLocalStorageKeys(): void {
  for (const key of LOCAL_STORAGE_KEYS) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* ignore private mode */
    }
  }
  // Thoroughly clean any audit-partitioned, address-partitioned, or legacy user keys
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (
        k &&
        (k.startsWith('massEPA_photos_') ||
          k.startsWith('massEPA_insulation_images_') ||
          k.startsWith('algemeenConfirmedFields_') ||
          k === 'massEPA_photos_v1')
      ) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}

async function clearIndexedDbKeys(): Promise<void> {
  await Promise.all([
    ...INDEXED_DB_KEYS.map((key) =>
      idbDelete(key).catch(() => {
        /* ignore */
      }),
    ),
    idbDeleteByPrefix([
      'massEPA_photos_',
      'massEPA_insulation_images_',
      'massEPA_building_answers_',
    ]).catch(() => {
      /* ignore */
    }),
  ]);
}

async function clearBuildingAnswers(address: string | undefined): Promise<void> {
  const addressKey = address?.trim() ? normalizeAddressKey(address) : '';
  if (!addressKey) return;
  try {
    await idbDelete(buildingAnswersIdbKey(addressKey));
  } catch {
    /* ignore */
  }
}

/** Clears audit/dossier data filled by the user. Keeps login, profile, theme, and language. */
export async function resetFilledUserData(address?: string, explicitAuditId?: string | null): Promise<void> {
  const activeId =
    explicitAuditId ||
    (typeof window !== 'undefined'
      ? localStorage.getItem('active_audit_id') || localStorage.getItem('mepa_active_audit_id')
      : null);
  removeLocalStorageKeys();
  await clearIndexedDbKeys();
  await clearBuildingAnswers(address);
  if (activeId) {
    try {
      localStorage.removeItem(`massEPA_photos_${activeId}`);
      localStorage.removeItem(`massEPA_insulation_images_${activeId}`);
      localStorage.removeItem(`algemeenConfirmedFields_${activeId}`);
      await idbDelete(`massEPA_photos_${activeId}`);
      await idbDelete(`massEPA_insulation_images_${activeId}`);
    } catch {
      /* ignore */
    }
  }
  window.dispatchEvent(new CustomEvent('massEPA:userDataReset'));
}
