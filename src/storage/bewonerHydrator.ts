// src/storage/bewonerHydrator.ts
import { apiRequest } from '../services/api';
import { saveAlgemeenToStorage, AlgemeenStoredData } from './algemeenData';
import { saveHouseDesignPageMetaToStorage, HOUSE_DESIGN_PAGE_STORAGE_KEY } from './houseDesignPageData';
import { saveInstallatieToStorage, InstallatieData, loadInstallatieFromStorage, VENTILATION_OPWEKKER_OPTIONS } from './installatieData';
import {
  savePhotoCaptureToStorage,
  loadPhotoCaptureFromStorage,
  emptyExteriorPhotos,
  ExteriorPhotos,
  InteriorPhotos,
} from './photoCaptureData';
import {
  saveInsulationToStorage,
  defaultInsulationSpecs,
  InsulationStoredData,
  INSULATION_IMAGES_STORAGE_KEY,
  InsulationImageFile,
  saveInsulationImagesToStorage,
} from './insulationData';
import {
  saveKozijnGlasFormToStorage,
  createDefaultItem,
  FrameGlassItem,
} from './kozijnGlasData';
import { idbPut } from './idbKv';

export interface HydratedBewonerData {
  auditId: string;
  buildingDetails: Partial<AlgemeenStoredData>;
  roomsMeta: {
    selectedRooms: Record<string, string[]>;
    customRooms: Record<string, string[]>;
    selectedCustomRooms: Record<string, string[]>;
    suppressedStandardRooms: Record<string, string[]>;
    startFloorKey: string;
  };
  installations: InstallatieData;
  insulation: InsulationStoredData;
  exteriorPhotos: ExteriorPhotos;
  interiorPhotos: InteriorPhotos;
}

/**
 * Hydrates all client dossier answers and photos from PostgreSQL into local storage and IndexedDB.
 * Ensures data persists across logout, re-login, page refresh, and cross-step navigation.
 */
export async function hydrateBewonerAudit(targetAuditId?: string | null): Promise<HydratedBewonerData | null> {
  try {
    const audits = await apiRequest('/api/audits', { method: 'GET' });
    if (!Array.isArray(audits) || audits.length === 0) {
      console.warn('[hydrateBewonerAudit] No audits available to hydrate');
      return null;
    }

    // 1. Resolve active audit
    let activeAudit = null;
    if (targetAuditId) {
      activeAudit = audits.find((a: any) => a.id === targetAuditId);
    }

    const userEmail = localStorage.getItem('user_email')?.toLowerCase().trim();
    const userName = localStorage.getItem('user_name')?.toLowerCase().trim();

    if (!activeAudit && userEmail) {
      activeAudit = audits.find((a: any) =>
        a.client?.email?.toLowerCase().trim() === userEmail ||
        a.client?.user?.email?.toLowerCase().trim() === userEmail
      );
    }
    if (!activeAudit && userName) {
      activeAudit = audits.find((a: any) =>
        a.client?.full_name?.toLowerCase().trim() === userName ||
        a.client?.name?.toLowerCase().trim() === userName
      );
    }
    if (!activeAudit) {
      const preferredId = localStorage.getItem('active_audit_id') || localStorage.getItem('mepa_active_audit_id');
      if (preferredId) {
        activeAudit = audits.find((a: any) => a.id === preferredId);
      }
    }
    if (!activeAudit) {
      activeAudit = audits[0];
    }

    if (!activeAudit?.id) return null;

    // Persist active audit id across the app
    localStorage.setItem('active_audit_id', activeAudit.id);
    localStorage.setItem('mepa_active_audit_id', activeAudit.id);

    // 2. Fetch full audit details
    const fullAudit = await apiRequest('/api/audits/' + activeAudit.id, { method: 'GET' });
    if (!fullAudit) return null;

    const bd = fullAudit.building_details || {};
    const bdOwner = fullAudit.building_details_owner || {};

    // 3. Hydrate Algemeen / Building Details
    const rawGbo = bd.gbo_ts ? (() => {
      try {
        const parsed = JSON.parse(bd.gbo_ts);
        return Array.isArray(parsed) && parsed.length > 0 ? String(parsed[0]) : String(bd.gbo_ts);
      } catch {
        return String(bd.gbo_ts);
      }
    })() : '';

    let whichFloorVal: string | null = null;
    if (bd.start_floor !== null && bd.start_floor !== undefined) {
      if (bd.start_floor === -1) whichFloorVal = 'Kelder';
      else if (bd.start_floor === 0) whichFloorVal = 'Begane grond';
      else whichFloorVal = String(bd.start_floor) + 'e verdieping';
    }

    let confirmedFields: string[] = [];
    try {
      const flagsStr = bdOwner.field_flags || bd.field_flags;
      if (flagsStr) {
        const parsed = JSON.parse(flagsStr);
        if (Array.isArray(parsed.confirmed_fields)) {
          confirmedFields = parsed.confirmed_fields;
        }
      }
    } catch { }

    // If an existing audit dossier already has owner data or rooms, infer fields are confirmed
    if (confirmedFields.length === 0 && (bdOwner.gebouwtype || bd.has_floor_plans !== null || (fullAudit.rooms && fullAudit.rooms.length > 0))) {
      confirmedFields = ['buildingType', 'position', 'location', 'numberOfFloors', 'whichFloor'];
    }

    if (confirmedFields.length > 0) {
      try {
        localStorage.setItem('algemeenConfirmedFields', JSON.stringify(confirmedFields));
        localStorage.setItem(`algemeenConfirmedFields_${activeAudit.id}`, JSON.stringify(confirmedFields));
      } catch { }
    }

    const algemeenData: AlgemeenStoredData = {
      buildingType: bdOwner.gebouwtype || bd.gebouwtype || 'Eengezinswoning',
      position: bdOwner.ligging || bd.ligging || 'Vrijstaand',
      location: bdOwner.daktype || bd.daktype || 'Hellend Dak',
      numberOfFloors: (bdOwner.number_of_floors !== undefined && bdOwner.number_of_floors !== null && String(bdOwner.number_of_floors).trim() !== '')
        ? parseInt(String(bdOwner.number_of_floors), 10)
        : (bd.number_of_floors ? parseInt(String(bd.number_of_floors), 10) : 2),
      city: bdOwner.plaats || bd.plaats || '',
      hasKelder: bdOwner.basement ? (bdOwner.basement === 'Ja') : (bd.basement === 'Ja'),
      hasKruipruimte: bdOwner.crawling_space ? (bdOwner.crawling_space === 'Ja') : (bd.crawling_space === 'Ja'),
      whichFloor: whichFloorVal,
      hasFloorPlans: bdOwner.has_floor_plans ? (bdOwner.has_floor_plans === 'Ja') : (bd.has_floor_plans === 'Ja'),
      renovationStatus: bdOwner.renovation_status || bd.renovation_status || 'Nee',
      renovationYear: bdOwner.renovation_year || bd.renovation_year || '',
      bouwjaar: bdOwner.bouwjaar || bd.bouwjaar || '',
      floorArea: rawGbo,
      buurt: bdOwner.wijk || bdOwner.buurt || bd.wijk || bd.buurt || '',
      wijk: bdOwner.wijk || bd.wijk || '',
      gemeente: bdOwner.gemeent || bdOwner.gemeente || bd.gemeent || bd.gemeente || '',
      gebouwhoogte: bdOwner.gebouwhoogte || bd.gebouwhoogte || '',
      confirmedFields,
      fieldFlags: bdOwner.field_flags || bd.field_flags || '',
    };
    saveAlgemeenToStorage(algemeenData);

    // 4. Hydrate House Design / Rooms
    let startFloorKeyStr = 'BG';
    const sf = bdOwner.start_floor !== undefined && bdOwner.start_floor !== null ? bdOwner.start_floor : bd.start_floor;
    if (sf === -1) startFloorKeyStr = 'kelder';
    else if (sf > 0) startFloorKeyStr = String(sf) + 'e';

    const selRooms: Record<string, string[]> = {};
    const custRooms: Record<string, string[]> = {};
    const selCustRooms: Record<string, string[]> = {};

    if (Array.isArray(fullAudit.rooms) && fullAudit.rooms.length > 0) {
      for (const room of fullAudit.rooms) {
        const fk = String(room.floor_key || 'BG').trim();
        const rn = String(room.room_name || '').trim();
        const isCustom = room.is_custom === 1 || room.is_custom === true || room.is_custom === '1';
        if (!fk || !rn) continue;

        if (isCustom) {
          if (!custRooms[fk]) custRooms[fk] = [];
          if (!selCustRooms[fk]) selCustRooms[fk] = [];
          if (!custRooms[fk].includes(rn)) custRooms[fk].push(rn);
          if (!selCustRooms[fk].includes(rn)) selCustRooms[fk].push(rn);
        } else {
          if (!selRooms[fk]) selRooms[fk] = [];
          if (!selRooms[fk].includes(rn)) selRooms[fk].push(rn);
        }
      }
    }

    const roomsMeta = {
      selectedRooms: selRooms,
      customRooms: custRooms,
      selectedCustomRooms: selCustRooms,
      suppressedStandardRooms: {},
      startFloorKey: startFloorKeyStr,
    };

    // Save to BOTH keys used across components
    saveHouseDesignPageMetaToStorage(roomsMeta);
    try {
      localStorage.setItem('houseDesignPageMeta', JSON.stringify(roomsMeta));
      localStorage.setItem(HOUSE_DESIGN_PAGE_STORAGE_KEY, JSON.stringify(roomsMeta));
    } catch { }

    // Floor plan file if attached
    const ownerFp = bdOwner.floor_plan_filename || bd.floor_plan_filename;
    if (ownerFp) {
      const host = window.location.hostname ? `${window.location.protocol}//${window.location.hostname}:8000` : 'http://localhost:8000';
      const fileUrl = `${host}/api/audits/${activeAudit.id}/building-details/owner/file`;
      await idbPut('massEPA_upload_files_v1', [{
        url: fileUrl,
        type: ownerFp.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png',
        name: ownerFp,
        size: typeof bdOwner.floor_plan_size === 'number' ? bdOwner.floor_plan_size : 1024 * 1024,
      }]).catch(() => { });
    }

    // 5. Hydrate Installations
    const vArr = fullAudit.verwarming || [];
    const ventArr = fullAudit.ventilatie || [];
    const tapArr = fullAudit.tapwater || [];
    const coolArr = fullAudit.koeling || [];
    const solArr = fullAudit.zonnepanelen || [];

    const selectedSections: ('ventilation' | 'heating' | 'tapwater' | 'solar' | 'cooling')[] = [];
    if (vArr.length > 0 && (vArr[0].heating_system_type || vArr[0].merk_type)) selectedSections.push('heating');
    if (ventArr.length > 0 && (ventArr[0].ventilation_type || ventArr[0].systeem)) selectedSections.push('ventilation');
    if (tapArr.length > 0) selectedSections.push('tapwater');
    if (coolArr.length > 0 && (coolArr[0].active_cooling === 'Ja' || coolArr[0].active_cooling === true)) selectedSections.push('cooling');
    if (solArr.length > 0 && (solArr[0].solar_panels === 'Ja' || solArr[0].solar_panels === true)) selectedSections.push('solar');

    // Parse vent sensors
    let parsedVentSensors: Record<string, string[]> = {};
    if (ventArr[0]?.ventilatie_sensor_locations) {
      try {
        parsedVentSensors = JSON.parse(ventArr[0].ventilatie_sensor_locations);
      } catch { }
    }

    // Parse cooling locations
    let parsedCoolingLocations: Record<string, string[]> = {};
    if (coolArr[0]?.cooling_locations) {
      try {
        parsedCoolingLocations = JSON.parse(coolArr[0].cooling_locations);
      } catch { }
    }

    const currentInstall = loadInstallatieFromStorage();
    const installatieData: InstallatieData = {
      selectedSections: selectedSections.length > 0 ? selectedSections : currentInstall.selectedSections,
      // Ventilation
      ventilationType: ventArr[0]?.ventilation_type || (ventArr[0]?.systeem?.includes('Mechanisch') ? 'mechanical' : (ventArr[0]?.systeem ? 'natural' : currentInstall.ventilationType)),
      ventilationCo2: (ventArr[0]?.ventilation_co2 !== undefined && ventArr[0]?.ventilation_co2 !== null && ventArr[0]?.ventilation_co2 !== '') ? (ventArr[0].ventilation_co2 === 'Ja' || ventArr[0].ventilation_co2 === true) : currentInstall.ventilationCo2,
      ventilationOpwekker: (() => {
        const m = ventArr[0]?.merk_type;
        if (m && VENTILATION_OPWEKKER_OPTIONS.includes(m) && m !== 'Anders') return m;
        if (m || ventArr[0]?.other_ventilatie_text) return 'Anders';
        return currentInstall.ventilationOpwekker || '';
      })(),
      otherVentilationOpwekker: (() => {
        const o = ventArr[0]?.other_ventilatie_text;
        const m = ventArr[0]?.merk_type;
        if (o) return o;
        if (m && (!VENTILATION_OPWEKKER_OPTIONS.includes(m) || m === 'Anders')) {
          return m === 'Anders' ? (currentInstall.otherVentilationOpwekker || '') : m;
        }
        return currentInstall.otherVentilationOpwekker || '';
      })(),
      ventilatieSensors: currentInstall.ventilatieSensors || [],
      ventilatieSensorsByFloor: Object.keys(parsedVentSensors).length > 0 ? parsedVentSensors : currentInstall.ventilatieSensorsByFloor,
      otherVentilatieText: ventArr[0]?.other_ventilatie_text || currentInstall.otherVentilatieText || '',
      // Heating
      heatingSystemType: vArr[0]?.heating_system_type || vArr[0]?.merk_type || currentInstall.heatingSystemType || '',
      heatingLocation: vArr[0]?.heating_location || currentInstall.heatingLocation || '',
      otherHeatingLocation: vArr[0]?.other_heating_location || currentInstall.otherHeatingLocation || '',
      emissionSystemType: vArr[0]?.afgiftesysteem || currentInstall.emissionSystemType || 'Vloerverwarming',
      controlType: vArr[0]?.regeling || currentInstall.controlType || 'Regeling in hoofdvertrek',
      // Tapwater
      heatingSameAsWater: tapArr[0]?.heating_same_as_water ? (tapArr[0].heating_same_as_water === 'Ja' || tapArr[0].heating_same_as_water === true) : currentInstall.heatingSameAsWater,
      tapWaterGenerator: tapArr[0]?.tap_water_generator || currentInstall.tapWaterGenerator || '',
      tapWaterDevice: tapArr[0]?.tap_water_device || currentInstall.tapWaterDevice || '',
      tapWaterLocation: tapArr[0]?.tap_water_location || currentInstall.tapWaterLocation || '',
      tapWaterCustomLocation: tapArr[0]?.tap_water_custom_location || currentInstall.tapWaterCustomLocation || '',
      // Solar
      solarPanels: solArr[0]?.solar_panels ? (solArr[0].solar_panels === 'Ja' || solArr[0].solar_panels === true) : currentInstall.solarPanels,
      solarPanelCount: solArr[0]?.solar_panel_count || (solArr[0]?.aantal ? String(solArr[0].aantal) : (currentInstall.solarPanelCount || '')),
      solarTiltAngle: solArr[0]?.solar_tilt_angle || (solArr[0]?.hellingshook ? String(solArr[0].hellingshook) : (currentInstall.solarTiltAngle || '')),
      solarIntegration: solArr[0]?.solar_integration || solArr[0]?.bouwintegratie || currentInstall.solarIntegration || 'Hoog geventileerd',
      solarBrandAndType: solArr[0]?.merk_en_type || solArr[0]?.merk_type || currentInstall.solarBrandAndType || '',
      // Cooling
      activeCooling: coolArr[0]?.active_cooling ? (coolArr[0].active_cooling === 'Ja' || coolArr[0].active_cooling === true) : currentInstall.activeCooling,
      coolingRooms: currentInstall.coolingRooms || [],
      coolingRoomsByFloor: Object.keys(parsedCoolingLocations).length > 0 ? parsedCoolingLocations : currentInstall.coolingRoomsByFloor,
      otherCoolingRoom: coolArr[0]?.other_cooling_room || currentInstall.otherCoolingRoom || '',
      coolingGeneratorType: coolArr[0]?.cooling_generator_type || currentInstall.coolingGeneratorType || '',
      coolingEmissionSystem: coolArr[0]?.cooling_emission_system || currentInstall.coolingEmissionSystem || '',
      coolingBrandAndType: coolArr[0]?.merk_type || currentInstall.coolingBrandAndType || '',
      coolingYearBuilt: coolArr[0]?.cooling_year_built || currentInstall.coolingYearBuilt || '',
    };
    saveInstallatieToStorage(installatieData);

    // 6. Hydrate Insulation
    const defaultSpecs = defaultInsulationSpecs();
    let hasNewInsulation: boolean | null = null;
    let doorIsolated: boolean | null = null;
    const selectedInsCategories: string[] = [];

    if (fullAudit.insulation) {
      const ins = fullAudit.insulation;
      hasNewInsulation = ins.hasNewInsulation ?? null;
      doorIsolated = ins.doorIsolated ?? null;
      if (Array.isArray(ins.selectedCategories)) {
        selectedInsCategories.push(...ins.selectedCategories);
      }
      if (ins.insulationSpecs && typeof ins.insulationSpecs === 'object') {
        Object.assign(defaultSpecs, ins.insulationSpecs);
      }
    } else if (Array.isArray(fullAudit.constructies) && fullAudit.constructies.length > 0) {
      for (const c of fullAudit.constructies) {
        if (c.type === 'Deur') {
          doorIsolated = c.isolatie === 'Ja';
        } else {
          const catMap: Record<string, string> = {
            Gevel: 'Gevel isolatie',
            Vloer: 'Vloer isolatie',
            Dak: 'Dak isolatie',
            Paneel: 'Panelen isolatie',
          };
          const cat = catMap[c.type];
          if (cat) {
            if (c.isolatie === 'Ja' || (c.isolatie && c.isolatie !== 'Nee')) {
              hasNewInsulation = true;
              if (!selectedInsCategories.includes(cat)) selectedInsCategories.push(cat);
              const matVal = (c.isolatie && c.isolatie !== 'Ja' && c.isolatie !== 'Nee') ? c.isolatie : (c.merk || '');
              defaultSpecs[cat] = {
                material: matVal,
                customMaterial: c.merk && c.merk !== matVal ? c.merk : '',
                thickness: c.dikte || '',
                yearBuilt: c.bouwjaar || '',
                brandAndType: '',
              };
            }
          }
        }
      }
    }

    const insulationData: InsulationStoredData = {
      insulationSpecs: defaultSpecs,
      doorIsolated,
      hasNewInsulation,
      selectedCategories: selectedInsCategories,
    };
    saveInsulationToStorage(insulationData);

    // 7. Hydrate Kozijnen & Glas
    if (Array.isArray(fullAudit.kozijnen) && fullAudit.kozijnen.length > 0) {
      const kItems: FrameGlassItem[] = [];
      const gItems: FrameGlassItem[] = [];

      for (const k of fullAudit.kozijnen) {
        kItems.push({
          id: k.id || String(Date.now() + Math.random()),
          frameType: k.materiaal || '',
          glassType: k.beglazing || '',
          location: k.orientatie || '',
          floor: k.verdieping || '',
        });
        gItems.push({
          id: String(Date.now() + Math.random()),
          frameType: k.materiaal || '',
          glassType: k.beglazing || '',
          location: k.orientatie || '',
          floor: k.verdieping || '',
        });
      }

      saveKozijnGlasFormToStorage({
        allKozijnenSame: kItems.length <= 1,
        allGlasSame: gItems.length <= 1,
        kozijnItems: kItems.length > 0 ? kItems : [createDefaultItem()],
        glasItems: gItems.length > 0 ? gItems : [createDefaultItem()],
      });
    }

    // 8. Hydrate Photos from API and merge into storage
    const ext: ExteriorPhotos = emptyExteriorPhotos();
    const int: InteriorPhotos = {};
    const insImages: Record<string, InsulationImageFile[]> = {};

    try {
      const photos = await apiRequest('/api/audits/' + activeAudit.id + '/photos', { method: 'GET' });
      if (Array.isArray(photos)) {
        const currentAddr = (activeAudit?.building_details?.adres || activeAudit?.client?.address || '').toLowerCase();
        const isAlienPhoto = (url: string) => {
          if (!url) return false;
          const u = url.toLowerCase();
          if (u.includes('jaagmeent') && !currentAddr.includes('jaagmeent')) return true;
          if (u.includes('bolacacia') && !currentAddr.includes('bolacacia')) return true;
          return false;
        };

        photos.forEach((photo: any) => {
          if (!photo?.file_url || isAlienPhoto(photo.file_url)) return;
          const categoryLower = (photo.category || '').toLowerCase().trim();
          const isFacadeCategory = ['voor', 'achter', 'links', 'rechts'].includes(categoryLower);

          if (photo.scope === 'exterior' || photo.scope === 'external' || isFacadeCategory) {
            const key = categoryLower as keyof ExteriorPhotos;
            if (ext[key] && !ext[key].includes(photo.file_url)) {
              ext[key].push(photo.file_url);
            }
          } else if (photo.scope === 'insulation' || categoryLower.includes('isolatie')) {
            const cat = photo.category || 'Gevel isolatie';
            if (!insImages[cat]) insImages[cat] = [];
            insImages[cat].push({
              url: photo.file_url,
              type: 'image/jpeg',
              name: String(cat) + '.jpg',
              size: 1024 * 1024,
            });
          } else if (photo.room_id) {
            let roomId = photo.room_id.trim();

            // Match case-insensitively with room setup
            if (Array.isArray(fullAudit.rooms)) {
              const matchedRoom = fullAudit.rooms.find((r: any) => {
                const targetKey = (String(r.floor_key) + '_' + String(r.room_name)).toLowerCase();
                return targetKey === roomId.toLowerCase();
              });
              if (matchedRoom) {
                roomId = String(matchedRoom.floor_key) + '_' + String(matchedRoom.room_name);
              }
            }

            let cat = photo.category || 'General View';
            // Normalize Window vs Windows for rooms that use plural
            if (cat === 'Window' && (roomId.includes('WOONKAMER') || roomId.includes('DAKKAPEL'))) {
              cat = 'Windows';
            }

            if (!int[roomId]) int[roomId] = {};
            if (!int[roomId][cat]) int[roomId][cat] = [];
            if (!int[roomId][cat].includes(photo.file_url)) {
              int[roomId][cat].push(photo.file_url);
            }
          }
        });

        // Load existing local details strictly for this active audit
        const existingLocal = await loadPhotoCaptureFromStorage();

        // Store clean photo state partitioned by activeAudit.id
        await savePhotoCaptureToStorage({
          exterior: ext,
          interior: int,
          interiorDetails: existingLocal.interiorDetails ?? {},
          extraInteriorCategories: existingLocal.extraInteriorCategories ?? {},
        });

        await saveInsulationImagesToStorage(insImages);
      }
    } catch (photoErr) {
      console.warn('[hydrateBewonerAudit] Failed to load server photos on hydration:', photoErr);
    }

    console.log('[hydrateBewonerAudit] Successfully hydrated audit dossier for:', activeAudit.id);
    return {
      auditId: activeAudit.id,
      buildingDetails: algemeenData,
      roomsMeta,
      installations: installatieData,
      insulation: insulationData,
      exteriorPhotos: ext,
      interiorPhotos: int,
    };
  } catch (err) {
    console.error('[hydrateBewonerAudit] Error during audit hydration:', err);
    return null;
  }
}