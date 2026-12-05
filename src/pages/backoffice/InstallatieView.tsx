/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { CollapsibleSection, FieldGroup } from '../../components/ui/BackOfficeUI';
import { InspectionData } from './backofficeTypes';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Copy, Trash2, Edit3, ArrowLeft, ChevronDown, ChevronRight, Check, X, Camera, FileText } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { AppSelect, AppSelectWithOptions } from '../../components/common/AppSelect';
import { PhotoViewerModal } from '../../components/common/PhotoViewerModal';
import { slidesFromUrls } from '../../utils/photoViewer';
import { AppFlaggedLabel } from '../../components/common/AppFlaggedLabel';
import { GlobalPhotoSelectorModal } from '../../components/common/GlobalPhotoSelectorModal';
import { getPhotoDisplayUrl } from '../../utils/photoApiSync';
import { apiRequest } from '../../services/api';

interface LocalSelectProps {
  label?: string;
  validationStatus?: 'red' | 'yellow' | 'green' | null;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  className?: string;
  children: React.ReactNode;
}

const LocalSelect: React.FC<LocalSelectProps> = (props) => {
  return <AppSelectWithOptions {...props} />;
};

const isSameDetails = (obj1: any, obj2: any) => {
  if (!obj1 || !obj2) return obj1 === obj2;
  
  const keys = new Set([
    ...Object.keys(obj1),
    ...Object.keys(obj2)
  ]);
  
  for (const key of keys) {
    if (key.startsWith('files_') || key.startsWith('selectedPhotoIndex_') || key === 'field_flags') {
      continue;
    }
    const val1 = obj1[key];
    const val2 = obj2[key];
    
    const str1 = val1 === null || val1 === undefined ? '' : String(val1);
    const str2 = val2 === null || val2 === undefined ? '' : String(val2);
    
    if (str1 !== str2) {
      console.log(`[INSTALLATIONS] isSameDetails MISMATCH: key=${key}, val1="${str1}", val2="${str2}"`);
      return false;
    }
  }
  return true;
};

interface InstallatieViewProps {
  data: InspectionData;
  onChange: (path: string | Record<string, any>, value?: any) => void;
  isModal?: boolean;
  onFieldEdit?: (key: string) => void;
}

const InstallatieView: React.FC<InstallatieViewProps> = ({ data, onChange, isModal, onFieldEdit }) => {
  const { t, locale } = useLanguage();
  const [view, setView] = useState<'overview' | 'detail' | 'table'>(() => {
    return (localStorage.getItem('installatie_view_state') as any) || 'overview';
  });
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [lightboxPhotos, setLightboxPhotos] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number>(0);
  const openLightbox = (photos: string[], index: number, _title: string) => {
    setLightboxPhotos(photos);
    setLightboxIndex(index);
    setSelectedPhoto(photos[index]);
  };
  const [activeInstallatieId, setActiveInstallatieId] = useState<string | null>(() => {
    return localStorage.getItem('installatie_active_id_current') || localStorage.getItem('installatie_active_id') || null;
  });

  const [globalPhotoModalOpen, setGlobalPhotoModalOpen] = useState(false);
  const globalFileInputRef = useRef<HTMLInputElement>(null);
  const isInitializedRef = useRef(false);
  const lastClientIdRef = useRef(data.clientId);
  // Track which installation ID data.installations currently represents
  // so we don't blindly apply it to whichever installation is active
  const dataInstallationsOwnerIdRef = useRef<string>(localStorage.getItem('installatie_active_id_current') || localStorage.getItem('installatie_active_id') || '1');

  if (lastClientIdRef.current !== data.clientId) {
    isInitializedRef.current = false;
    lastClientIdRef.current = data.clientId;
  }

  const handleGlobalUploadAction = (capture: boolean) => {
    if (globalFileInputRef.current) {
      if (capture) {
        globalFileInputRef.current.setAttribute('capture', 'environment');
      } else {
        globalFileInputRef.current.removeAttribute('capture');
      }
      globalFileInputRef.current.click();
    }
  };

  useEffect(() => {
    if (activeInstallatieId) {
      localStorage.setItem('installatie_active_id_current', activeInstallatieId);
    } else {
      localStorage.removeItem('installatie_active_id_current');
    }
  }, [activeInstallatieId]);

  const [flags, setFlags] = useState<Record<string, 'red' | 'yellow' | 'green' | null>>({});
  const isSyncingFromParentRef = useRef(false);
  const lastChildUpdateRef = useRef<number>(0);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteSuccess, setShowDeleteSuccess] = useState(false);

  useEffect(() => {
    // Collect flags from all installations rows in data
    const backendFlags: Record<string, 'red' | 'yellow' | 'green' | null> = {};
    const categories = ['verwarming', 'ventilatie', 'tapwater', 'koeling', 'zonnepanelen'];
    categories.forEach(cat => {
      const rows = (data as any)[cat];
      if (Array.isArray(rows)) {
        rows.forEach((row: any) => {
          if (row.field_flags) {
            try {
              const parsed = JSON.parse(row.field_flags);
              Object.assign(backendFlags, parsed);
            } catch (e) {
              console.error(e);
            }
          }
        });
      }
    });

    setFlags(backendFlags);
  }, [data.verwarming, data.ventilatie, data.tapwater, data.koeling, data.zonnepanelen]);

  // Helper helper to sanitize file property paths (e.g., removes dashes from Zonne-panelen)
  const getSanitizedFileKey = (category: string) => {
    return `files_${category.replace(/[^a-zA-Z0-9_]/g, '')}`;
  };

  // Safe localStorage helper to save installations configurations to localStorage
  const safeSaveInstallations = (list: any[]) => {
    try {
      const clientIdKey = data.id || 'default';
      localStorage.setItem(`mepa_installations_list_${clientIdKey}`, JSON.stringify(list));
      console.log('[INSTALLATIONS] saved to localStorage key=', `mepa_installations_list_${clientIdKey}`, 'count=', list.length);
    } catch (e) {
      console.error("Failed to save configurations to localStorage:", e);
    }
  };

  const getCategoryFiles = (categoryName: string) => {
    // 1. Get database-backed files from data.photos
    const activeId = activeInstallatieId || '1';
    const dbPhotos = (data.photos || [])
      .filter(p => p.scope === 'installation' && p.category === categoryName && String(p.room_id) === String(activeId))
      .map(p => ({
        id: p.id,
        name: p.file_name || 'unnamed_file',
        type: p.file_type || 'image/jpeg',
        size: p.file_size ? `${(p.file_size / 1024).toFixed(0)} KB` : 'Gekoppeld',
        dataUrl: getPhotoDisplayUrl(p.file_url),
        isDb: true
      }));

    const inst = installations.find(i => String(i.id) === String(activeInstallatieId));
    const details = inst?.details || {};
    const photoUrlFieldMap: Record<string, string> = {
      'Ventilatie': 'ventPhotoUrl',
      'Verwarming': 'verwarmPhotoUrl',
      'Tapwater': 'tapPhotoUrl',
      'Koeling': 'koelPhotoUrl',
      'Zonne-panelen': 'zonPhotoUrl'
    };
    const dbField = photoUrlFieldMap[categoryName];
    const dbPhotoUrl = dbField ? details[dbField] : '';
    if (dbPhotoUrl) {
      const displayUrl = getPhotoDisplayUrl(dbPhotoUrl);
      if (!dbPhotos.some(p => p.dataUrl === displayUrl)) {
        dbPhotos.push({
          id: `db_col_${categoryName}`,
          name: 'Geselecteerde foto',
          type: 'image/jpeg',
          size: 'Gekoppeld',
          dataUrl: displayUrl,
          isDb: true
        });
      }
    }

    // 2. Local fallback files
    const currentFilesKey = getSanitizedFileKey(categoryName);
    const localFiles = details?.[currentFilesKey] || [];
    const merged = [...dbPhotos];
    
    localFiles.forEach((lf: any) => {
      const lfId = lf.dataUrl ? lf.dataUrl.split('/').pop()?.split('.')[0] : '';
      if (!merged.some(df => {
        if (df.dataUrl === lf.dataUrl) return true;
        const dfId = df.dataUrl ? df.dataUrl.split('/').pop()?.split('.')[0] : '';
        return lfId && dfId && lfId === dfId;
      })) {
        merged.push(lf);
      }
    });

    return merged;
  };

  const upsertActiveInstallationStorageEntry = (detailsPatch: Record<string, any>) => {
    const clientIdKey = data.id || 'default';
    const activeId = activeInstallatieId || '1';

    let list: any[] = [];
    try {
      const savedList = localStorage.getItem(`mepa_installations_list_${clientIdKey}`);
      if (savedList) {
        const parsed = JSON.parse(savedList);
        if (Array.isArray(parsed)) {
          list = parsed;
        }
      }
    } catch (e) {
      console.error('Failed to read installation list from localStorage:', e);
    }

    if (list.length === 0 && installations.length > 0) {
      list = installations.map((inst: any) => ({ ...inst, details: inst.details || {} }));
    }

    const currentEntry = list.find((inst: any) => String(inst.id) === String(activeId));
    const nextList = currentEntry
      ? list.map((inst: any) => String(inst.id) === String(activeId)
          ? { ...inst, details: { ...(inst.details || {}), ...detailsPatch } }
          : inst)
      : [...list, { id: activeId, details: detailsPatch }];

    localStorage.setItem(`mepa_installations_list_${clientIdKey}`, JSON.stringify(nextList));
    return nextList;
  };

  const updateActiveInstallationDetails = (detailsPatch: Record<string, any>) => {
    const activeId = activeInstallatieId || '1';
    setInstallations(prev => {
      const next = prev.some(inst => String(inst.id) === String(activeId))
        ? prev.map(inst => String(inst.id) === String(activeId)
          ? { ...inst, details: { ...(inst.details || {}), ...detailsPatch } }
          : inst)
        : [...prev, { id: activeId, details: detailsPatch }];
      safeSaveInstallations(next);
      return next;
    });
    upsertActiveInstallationStorageEntry(detailsPatch);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const uploadPromises = Array.from(files).map(async (file) => {
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('scope', 'installation');
        formData.append('category', selectedCategory);
        formData.append('room_id', activeInstallatieId || '1');

        const response = await apiRequest(`/api/audits/${data.id}/photos`, {
          method: 'POST',
          body: formData,
        });

        if (response && response.file_url) {
          const newPhoto = {
            id: response.id,
            audit_id: data.id,
            scope: 'installation',
            category: selectedCategory,
            room_id: activeInstallatieId || '1',
            file_name: file.name,
            file_type: file.type,
            file_size: file.size,
            file_url: response.file_url,
            uploaded_at: new Date().toISOString()
          };
          
          const currentPhotos = data.photos || [];
          const photoUrlFieldMap: Record<string, string> = {
            'Ventilatie': activeInstallatieId ? `installations.${activeInstallatieId}.ventPhotoUrl` : 'installations.ventPhotoUrl',
            'Verwarming': activeInstallatieId ? `installations.${activeInstallatieId}.verwarmPhotoUrl` : 'installations.verwarmPhotoUrl',
            'Tapwater': activeInstallatieId ? `installations.${activeInstallatieId}.tapPhotoUrl` : 'installations.tapPhotoUrl',
            'Koeling': activeInstallatieId ? `installations.${activeInstallatieId}.koelPhotoUrl` : 'installations.koelPhotoUrl',
            'Zonne-panelen': activeInstallatieId ? `installations.${activeInstallatieId}.zonPhotoUrl` : 'installations.zonPhotoUrl'
          };
          const photoUrlField = photoUrlFieldMap[selectedCategory];

          const updates: Record<string, any> = {
            'photos': [...currentPhotos, newPhoto]
          };
          if (photoUrlField) {
            updates[photoUrlField] = response.file_url;
            const detailKey = photoUrlField.split('.').pop();
            upsertActiveInstallationStorageEntry({ [detailKey]: response.file_url });
          }
          onChange('photos', updates.photos);
          // Also notify parent about the photo URL so auto-save picks it up
          if (photoUrlField) {
            onChange(photoUrlField, response.file_url);
          }
        }
      } catch (err) {
        console.error('Failed to upload installation file:', err);
      }
    });

    try {
      await Promise.all(uploadPromises);
    } catch (e) {
      console.error(e);
    } finally {
      event.target.value = '';
    }
  };

  const handleFileDelete = async (indexToDelete: number) => {
    const files = getCategoryFiles(selectedCategory);
    const targetFile = files[indexToDelete];
    if (!targetFile) return;

    const photoUrlFieldMap: Record<string, string> = {
      Ventilatie: 'ventPhotoUrl',
      Verwarming: 'verwarmPhotoUrl',
      Tapwater: 'tapPhotoUrl',
      Koeling: 'koelPhotoUrl',
      'Zonne-panelen': 'zonPhotoUrl'
    };
    const photoUrlField = photoUrlFieldMap[selectedCategory];
    const linkedPhoto = (data.photos || []).find((photo: any) =>
      getPhotoDisplayUrl(photo.file_url || photo.url) === targetFile.dataUrl ||
      photo.file_url === targetFile.dataUrl ||
      photo.url === targetFile.dataUrl
    );

    if (targetFile.isDb) {
      if (!window.confirm('Weet u zeker dat u dit bestand wilt verwijderen?')) return;
      try {
        if (linkedPhoto?.id && !String(linkedPhoto.id).startsWith('ph_')) {
          await apiRequest(`/api/photos/${linkedPhoto.id}/link`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ scope: '', category: '', room_id: '' })
          });
        }
        // Keep the photo in the media library; only remove its installation link.
        const updatedPhotos = linkedPhoto
          ? (data.photos || []).map(photo => photo.id === linkedPhoto.id
            ? { ...photo, scope: null, category: null, room_id: null }
            : photo)
          : (data.photos || []);
        onChange('photos', updatedPhotos);
        if (photoUrlField) {
          updateActiveInstallationDetails({ [photoUrlField]: '' });
          onChange(`installations.${activeInstallatieId || '1'}.${photoUrlField}`, '');
        }
      } catch (err) {
        console.error('Failed to delete file:', err);
        alert('Verwijderen mislukt');
      }
    } else {
      const currentFilesKey = getSanitizedFileKey(selectedCategory);
      const activeDetails = installations.find(i => String(i.id) === String(activeInstallatieId))?.details || {};
      const localFiles: any[] = Array.isArray(activeDetails[currentFilesKey])
        ? activeDetails[currentFilesKey]
        : [];
      const updated = localFiles.filter((lf: any) => lf.name !== targetFile.name);
      updateActiveInstallationDetails({ [currentFilesKey]: updated });
      onChange(`installations.${currentFilesKey}`, updated);
    }
  };

  const toggleFlag = (fieldKey: string, status: 'red' | 'yellow' | 'green' | null) => {
    const prefixedKey = activeInstallatieId ? `${activeInstallatieId}_${fieldKey}` : fieldKey;
    const current = flags[prefixedKey];
    const nextFlags = {
      ...flags,
      [prefixedKey]: current === status ? null : status
    };
    
    setFlags(nextFlags);

    setInstallations(prev => {
      return prev.map(inst => {
        if (String(inst.id) === String(activeInstallatieId)) {
          return {
            ...inst,
            field_flags: JSON.stringify(nextFlags),
            details: {
              ...(inst.details || {}),
              field_flags: JSON.stringify(nextFlags)
            }
          };
        }
        return inst;
      });
    });

    try {
      const activeId = activeInstallatieId || '1';
      const clientIdKey = data.id || 'default';
      const savedList = localStorage.getItem(`mepa_installations_list_${clientIdKey}`);
      const list = savedList ? JSON.parse(savedList) : (installations.length > 0 ? installations : [{ id: activeId, details: {} }]);
      const updatedList = Array.isArray(list)
        ? list.map((inst: any) => inst.id === activeId
            ? {
                ...inst,
                field_flags: JSON.stringify(nextFlags),
                details: {
                  ...(inst.details || {}),
                  field_flags: JSON.stringify(nextFlags)
                }
              }
            : inst)
        : [{ id: activeId, details: { field_flags: JSON.stringify(nextFlags) } }];

      if (!updatedList.some((inst: any) => String(inst.id) === String(activeId))) {
        updatedList.push({ id: activeId, details: { field_flags: JSON.stringify(nextFlags) } });
      }

      localStorage.setItem(`mepa_installations_list_${clientIdKey}`, JSON.stringify(updatedList));
      safeSaveInstallations(updatedList);

      const storageKey = `installatie_flags_${data.clientId || data.id || 'default'}`;
      const existingFlagStore = localStorage.getItem(storageKey);
      const parsedFlagStore = existingFlagStore ? JSON.parse(existingFlagStore) : {};
      const mergedFlagStore = {
        ...parsedFlagStore,
        ...nextFlags,
      };
      localStorage.setItem(storageKey, JSON.stringify(mergedFlagStore));
    } catch (e) {
      console.error(e);
    }
    
    if (activeInstallatieId) {
      onChange(`installations.${activeInstallatieId}.field_flags`, JSON.stringify(nextFlags));
    } else {
      onChange('installations.field_flags', JSON.stringify(nextFlags));
    }
  };

  const getFieldBorder = (fieldKey: string) => {
    const prefixedKey = activeInstallatieId ? `${activeInstallatieId}_${fieldKey}` : fieldKey;
    const status = flags[prefixedKey];
    if (status === 'red') return '!border-red-500 ring-2 ring-red-100 bg-red-50/20';
    if (status === 'yellow') return '!border-amber-500 ring-2 ring-amber-100 bg-amber-50/20';
    if (status === 'green') return '!border-green-500 ring-2 ring-green-100 bg-green-50/20';
    return '';
  };

  const getSelectValidationStatus = (fieldKey: string) => {
    const prefixedKey = activeInstallatieId ? `${activeInstallatieId}_${fieldKey}` : fieldKey;
    return flags[prefixedKey] || null;
  };

  const renderLabelWithFlags = (fieldKey: string, label: string) => {
    const prefixedKey = activeInstallatieId ? `${activeInstallatieId}_${fieldKey}` : fieldKey;
    return (
      <AppFlaggedLabel
        label={label}
        value={flags[prefixedKey]}
        onChange={(val) => toggleFlag(fieldKey, val)}
      />
    );
  };
  const [selectedCategory, setSelectedCategory] = useState(() => {
    return localStorage.getItem('installatie_selected_category') || 'Verwarming';
  });

  useEffect(() => {
    localStorage.setItem('installatie_selected_category', selectedCategory);
  }, [selectedCategory]);
  
  useEffect(() => {
    localStorage.setItem('installatie_view_state', view);
  }, [view]);
  const [installations, setInstallations] = useState<any[]>(() => {
    if (Array.isArray(data.allInstallations) && data.allInstallations.length > 0) {
      return data.allInstallations;
    }
    const clientIdKey = data.id || 'default';
    try {
      const saved = localStorage.getItem(`mepa_installations_list_${clientIdKey}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    if (Array.isArray(data.allInstallations) && data.allInstallations.length > 0) {
      return data.allInstallations;
    }
    return [
      {
        id: '1',
        activeCategories: ['Ventilatie', 'Verwarming', 'Tapwater'],
        ventilatieName: data.installations?.ventMerkType || '',
        verwarmingName: data.installations?.verwarmMerkType || '',
        tapwaterName: data.installations?.tapMerkType || '',
        koelingName: data.installations?.koelMerkType || '',
        zonneName: data.installations?.zonMerkType || '',
        details: { ...data.installations }
      }
    ];
  });

  const activeInst = installations.find(i => String(i.id) === String(activeInstallatieId)) || null;
  const activeInstDetails = activeInst ? (activeInst.details || {}) : {};

  // Synchronize state with parent data arrays (loaded from API)
  const lastSerializedData = useRef('');

  useEffect(() => {
    const parentVerwarming = Array.isArray(data.verwarming) ? data.verwarming : [];
    const parentVentilatie = Array.isArray(data.ventilatie) ? data.ventilatie : [];
    const parentTapwater = Array.isArray(data.tapwater) ? data.tapwater : [];
    const parentKoeling = Array.isArray(data.koeling) ? data.koeling : [];
    const parentZonnepanelen = Array.isArray(data.zonnepanelen) ? data.zonnepanelen : [];

    const serialized = JSON.stringify({
      parentVerwarming,
      parentVentilatie,
      parentTapwater,
      parentKoeling,
      parentZonnepanelen,
      allInstallations: data.allInstallations
    });

    if (serialized === lastSerializedData.current) {
      return;
    }
    lastSerializedData.current = serialized;

    if (
      parentVerwarming.length === 0 &&
      parentVentilatie.length === 0 &&
      parentTapwater.length === 0 &&
      parentKoeling.length === 0 &&
      parentZonnepanelen.length === 0
    ) {
      return; // Do not overwrite if parent arrays are all empty (e.g. local offline audit)
    }

    const apiMaxLen = Math.max(
      parentVerwarming.length,
      parentVentilatie.length,
      parentTapwater.length,
      parentKoeling.length,
      parentZonnepanelen.length
    );

    // Try to preserve any locally-saved installations (with custom ids) from localStorage
    let savedListFromStorage: any[] | null = null;
    try {
      const clientIdKey = data.id || 'default';
      const saved = localStorage.getItem(`mepa_installations_list_${clientIdKey}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) savedListFromStorage = parsed;
      }
    } catch (e) {
      // ignore
    }

    const maxLen = savedListFromStorage !== null ? Math.max(savedListFromStorage.length, 1) : Math.max(apiMaxLen, 1);

    const loadedInstallationsList = [];
    for (let i = 0; i < maxLen; i++) {
      // Prefer preserving id from savedListFromStorage if available at same index
      const savedAtIndex = (savedListFromStorage || [])[i] || (Array.isArray(data.allInstallations) ? data.allInstallations[i] : undefined);
      const instId = savedAtIndex && savedAtIndex.id ? savedAtIndex.id : String(i + 1);

      const verw = parentVerwarming.find(x => String(x.installation_id) === String(instId))
        || (savedAtIndex?.dbVerwarmingId ? parentVerwarming.find(x => x.id === savedAtIndex.dbVerwarmingId) : null)
        || parentVerwarming[i]
        || {};
        
      const vent = parentVentilatie.find(x => String(x.installation_id) === String(instId))
        || (savedAtIndex?.dbVentilatieId ? parentVentilatie.find(x => x.id === savedAtIndex.dbVentilatieId) : null)
        || parentVentilatie[i]
        || {};
        
      const tap = parentTapwater.find(x => String(x.installation_id) === String(instId))
        || (savedAtIndex?.dbTapwaterId ? parentTapwater.find(x => x.id === savedAtIndex.dbTapwaterId) : null)
        || parentTapwater[i]
        || {};
        
      const koel = parentKoeling.find(x => String(x.installation_id) === String(instId))
        || (savedAtIndex?.dbKoelingId ? parentKoeling.find(x => x.id === savedAtIndex.dbKoelingId) : null)
        || parentKoeling[i]
        || {};
        
      const zon = parentZonnepanelen.find(x => String(x.installation_id) === String(instId))
        || (savedAtIndex?.dbZonnepanelenId ? parentZonnepanelen.find(x => x.id === savedAtIndex.dbZonnepanelenId) : null)
        || parentZonnepanelen[i]
        || {};

      const existingInst = installations.find(item => item.id === instId) || savedAtIndex;
      const existingDetails = existingInst ? existingInst.details : {};
      const filesObj: Record<string, any> = {};
      if (existingDetails) {
        Object.keys(existingDetails).forEach(key => {
          if (key.startsWith('files_') || key.startsWith('selectedPhotoIndex_')) {
            filesObj[key] = existingDetails[key];
          }
        });
      }

      loadedInstallationsList.push({
        id: instId,
        dbVerwarmingId: verw.id,
        dbVentilatieId: vent.id,
        dbTapwaterId: tap.id,
        dbKoelingId: koel.id,
        dbZonnepanelenId: zon.id,
        activeCategories: (savedAtIndex && Array.isArray(savedAtIndex.activeCategories)) ? savedAtIndex.activeCategories : (() => {
          const cats = ['Ventilatie', 'Verwarming', 'Tapwater'];
          if (koel && (koel.id || koel.merk_type || (koel.systeem && koel.systeem !== 'Niet aanwezig') || koel.type_installatie || koel.type_toestel)) {
            if (!cats.includes('Koeling')) cats.push('Koeling');
          }
          if (zon && (zon.id || zon.merk_type || zon.systeem || zon.aantal || zon.wattpiekvermogen || zon.type_toestel)) {
            if (!cats.includes('Zonne-panelen')) cats.push('Zonne-panelen');
          }
          return cats;
        })(),
        ventilatieName: vent.merk_type || '',
        verwarmingName: verw.merk_type || '',
        tapwaterName: tap.merk_type || '',
        koelingName: koel.merk_type || '',
        zonneName: zon.merk_type || '',
        details: {
          ...filesObj,
          field_flags: verw.field_flags || vent.field_flags || tap.field_flags || koel.field_flags || zon.field_flags,
          ventSysteem: (existingDetails?.ventSysteem || vent.systeem) ?? '',
          ventMerkType: (existingDetails?.ventMerkType || vent.merk_type) ?? '',
          ventSpecsBcrg: (existingDetails?.ventSpecsBcrg || vent.specs_bcrg) ?? '',
          ventVentilatiesysteem: (existingDetails?.ventVentilatiesysteem || vent.ventilatiesysteem) ?? '',
          ventSubsysteem: (existingDetails?.ventSubsysteem || vent.subsysteem) ?? '',
          ventLuchtdichtheid: (existingDetails?.ventLuchtdichtheid || vent.luchtdichtheid) ?? '',
          ventVentilatoren: (existingDetails?.ventVentilatoren || vent.ventilatoren) ?? '',
          ventFlowRate: (existingDetails?.ventFlowRate || vent.flow_rate) ?? '',
          ventTypeVentilator: (existingDetails?.ventTypeVentilator || vent.type_ventilator) ?? '',
          ventCode: (existingDetails?.ventCode || vent.code) ?? '',
          ventDemandControl: (existingDetails?.ventDemandControl || vent.demand_control) ?? '',
          ventIdentiekeSystemen: (existingDetails?.ventIdentiekeSystemen || vent.identieke_systemen) ?? '1',
          ventHrEfficiency: (existingDetails?.ventHrEfficiency || vent.hr_efficiency) ?? '',
          ventNomPower: (existingDetails?.ventNomPower || vent.nom_power) ?? '',
          ventMotorType: (existingDetails?.ventMotorType || vent.motor_type) ?? '',
          ventFabrication: (existingDetails?.ventFabrication || vent.fabrication) ?? '',
          ventBypass: (existingDetails?.ventBypass || vent.bypass) ?? '',
          ventTypeToestel: (existingDetails?.ventTypeToestel || vent.type_toestel) ?? '',

          verwarmSysteem: (existingDetails?.verwarmSysteem || verw.systeem) ?? '',
          verwarmMerkType: (existingDetails?.verwarmMerkType || verw.merk_type) ?? '',
          verwarmSpecsBcrg: (existingDetails?.verwarmSpecsBcrg || verw.specs_bcrg) ?? '',
          verwarmTypeopwekker: (existingDetails?.verwarmTypeopwekker || verw.type_opwekker) ?? '',
          verwarmTypeToestel: (existingDetails?.verwarmTypeToestel || verw.type_toestel) ?? '',
          verwarmDistributiemedium: (existingDetails?.verwarmDistributiemedium || verw.distributiemedium) ?? '',
          verwarmWatertemprater: (existingDetails?.verwarmWatertemprater || verw.water_temp) ?? '',
          verwarmAfgiftesysteem: (existingDetails?.verwarmAfgiftesysteem || verw.afgiftesysteem) ?? '',
          verwarmCode: (existingDetails?.verwarmCode || verw.code) ?? '',
          verwarmRegeling: (existingDetails?.verwarmRegeling || verw.regeling) ?? '',
          verwarmIdentiekeSystemen: (existingDetails?.verwarmIdentiekeSystemen || verw.identieke_systemen) ?? '1',
          verwarmDistributietype: (existingDetails?.verwarmDistributietype || verw.distributietype) ?? '',
          verwarmHrKlasse: (existingDetails?.verwarmHrKlasse || verw.hr_klasse) ?? '',
          verwarmPower: (existingDetails?.verwarmPower || verw.power) ?? '',
          verwarmWaterzijdigIngeeregeld: (existingDetails?.verwarmWaterzijdigIngeeregeld || verw.waterzijdig_ingeregeld) ?? '',

          tapSysteem: (existingDetails?.tapSysteem || tap.systeem) ?? '',
          tapMerkType: (existingDetails?.tapMerkType || tap.merk_type) ?? '',
          tapSpecsBcrg: (existingDetails?.tapSpecsBcrg || tap.specs_bcrg) ?? '',
          tapTypeInstallatie: (existingDetails?.tapTypeInstallatie || tap.type_installatie) ?? '',
          tapTypeOpwekker: (existingDetails?.tapTypeOpwekker || tap.type_opwekker) ?? '',
          tapTypeToestel: (existingDetails?.tapTypeToestel || tap.type_toestel) ?? '',
          tapCode: (existingDetails?.tapCode || tap.code) ?? '',
          tapAfgifteKeuken: (existingDetails?.tapAfgifteKeuken || tap.afgifte_keuken) ?? '',
          tapAfgifteBadkamer: (existingDetails?.tapAfgifteBadkamer || tap.afgifte_badkamer) ?? '',
          tapCirculatieleiding: (existingDetails?.tapCirculatieleiding || tap.circulatieleiding) ?? '',
          tapDwtw: (existingDetails?.tapDwtw || tap.dwtw) ?? '',
          tapIdentiekeSystemen: (existingDetails?.tapIdentiekeSystemen || tap.identieke_systemen) ?? '1',

          koelSysteem: (existingDetails?.koelSysteem || koel.systeem) ?? '',
          koelMerkType: (existingDetails?.koelMerkType || koel.merk_type) ?? '',
          koelSpecsBcrg: (existingDetails?.koelSpecsBcrg || koel.specs_bcrg) ?? '',
          koelTypeInstallatie: (existingDetails?.koelTypeInstallatie || koel.type_installatie) ?? '',
          koelExpansie: (existingDetails?.koelExpansie || koel.expansie) ?? '',
          koelCode: (existingDetails?.koelCode || koel.code) ?? '',
          koelDistributiemedium: (existingDetails?.koelDistributiemedium || koel.distributiemedium) ?? '',
          koelWatertemprater: (existingDetails?.koelWatertemprater || koel.water_temp) ?? '',
          koelAfgiftesysteem: (existingDetails?.koelAfgiftesysteem || koel.afgiftesysteem) ?? '',
          koelRegeling: (existingDetails?.koelRegeling || koel.regeling) ?? '',
          koelIdentiekeSystemen: (existingDetails?.koelIdentiekeSystemen || koel.identieke_systemen) ?? '1',
          koelGeneratorsCount: (existingDetails?.koelGeneratorsCount || koel.generators_count) ?? '',
          koelMainCirculationPump: (existingDetails?.koelMainCirculationPump || koel.main_circulation_pump) ?? '',
          koelTypeToestel: (existingDetails?.koelTypeToestel || koel.type_toestel) ?? '',

          zonSysteem: (existingDetails?.zonSysteem || zon.systeem) ?? '',
          zonMerkType: (existingDetails?.zonMerkType || zon.merk_type) ?? '',
          zonSpecsBcrg: (existingDetails?.zonSpecsBcrg || zon.specs_bcrg) ?? '',
          zonAantal: (existingDetails?.zonAantal || (zon.aantal ? String(zon.aantal) : '')) ?? '',
          zonHellingshook: (existingDetails?.zonHellingshook || (zon.hellingshook ? String(zon.hellingshook) : '')) ?? '',
          zonCode: (existingDetails?.zonCode || zon.code) ?? '',
          zonOppPerPanelen: (existingDetails?.zonOppPerPanelen || zon.opp_per_panelen) ?? '',
          zonWattpiekvermogen: (existingDetails?.zonWattpiekvermogen || zon.wattpiekvermogen) ?? '',
          zonBouwintegratie: (existingDetails?.zonBouwintegratie || zon.bouwintegratie) ?? '',
          zonIdentiekeSystemen: (existingDetails?.zonIdentiekeSystemen || zon.identieke_systemen) ?? '1',
          zonTypeToestel: (existingDetails?.zonTypeToestel || zon.type_toestel) ?? '',
          zonOrientatie: (existingDetails?.zonOrientatie || zon.orientatie) ?? ''
        }
      });
    }

    if (Date.now() - lastChildUpdateRef.current < 3000) {
      console.log('[INSTALLATIONS] skipping parent sync - child update in flight');
      return;
    }

    if (loadedInstallationsList.length > 0) {
      const differingKeys: any[] = [];
      const isIdentical = loadedInstallationsList.length === installations.length &&
        loadedInstallationsList.every((inst, idx) => {
          const cur = installations[idx];
          if (!cur) return false;
          if (String(cur.id) !== String(inst.id)) return false;
          
          const keys = new Set([...Object.keys(cur.details || {}), ...Object.keys(inst.details || {})]);
          for (const key of keys) {
            if (key.startsWith('files_') || key.startsWith('selectedPhotoIndex_') || key === 'field_flags') {
              continue;
            }
            const val1 = cur.details?.[key];
            const val2 = inst.details?.[key];
            const str1 = val1 === null || val1 === undefined ? '' : String(val1);
            const str2 = val2 === null || val2 === undefined ? '' : String(val2);
            if (str1 !== str2) {
              differingKeys.push({ key, str1, str2 });
            }
          }
          return differingKeys.length === 0;
        });

      if (differingKeys.length > 0) {
        console.log('[INSTALLATIONS] differing keys preventing identical sync:', differingKeys);
      }

      if (isIdentical) {
        return;
      }

      console.log('[INSTALLATIONS] sync from parent arrays, loaded ids=', loadedInstallationsList.map(i=>i.id));
      isSyncingFromParentRef.current = true;
      setInstallations(loadedInstallationsList);
      const clientIdKey = data.id || 'default';
      localStorage.setItem(`mepa_installations_list_${clientIdKey}`, JSON.stringify(loadedInstallationsList));
      
      const savedActiveId = localStorage.getItem('installatie_active_id');
      const targetId = savedActiveId || activeInstallatieId || '1';
      const activeInst = loadedInstallationsList.find(i => i.id === targetId) || loadedInstallationsList[0];
      if (activeInst && activeInst.details) {
        // originalOnChange(`installations.${targetId}`, activeInst.details); // REMOVED TO PREVENT INFINITE LOOPS
      }
    }
  }, [
    data.clientId,
    data.verwarming,
    data.ventilatie,
    data.tapwater,
    data.koeling,
    data.zonnepanelen
  ]);

  useEffect(() => {
    const savedActiveId = localStorage.getItem('installatie_active_id_current') || localStorage.getItem('installatie_active_id');
    let currentActiveId = activeInstallatieId;
    if (savedActiveId && installations.length > 0) {
      const targetInst = installations.find(i => String(i.id) === String(savedActiveId));
      if (targetInst) {
        currentActiveId = savedActiveId;
        if (String(activeInstallatieId) !== String(savedActiveId)) {
          setActiveInstallatieId(savedActiveId);
          setView('detail');
        }
      }
    }

    if (isSyncingFromParentRef.current) {
      // Skip notifying parent for the initial sync from parent arrays to avoid feedback loop
      isSyncingFromParentRef.current = false;
      return;
    }

    if (installations.length > 0 && currentActiveId) {
      const activeInst = installations.find(i => String(i.id) === String(currentActiveId));
      if (activeInst && activeInst.details && Object.keys(activeInst.details).length > 0) {
        // Track which installation id owns data.installations
        dataInstallationsOwnerIdRef.current = String(currentActiveId);
        // Only notify parent if details differ from currently received parent data to avoid loops
        try {
          const same = isSameDetails(activeInst.details, data.installations);
          console.log('[INSTALLATIONS] activeInst.details vs data.installations same=', same);
          if (!same) {
            console.log('[INSTALLATIONS] notifying parent with installations', currentActiveId);
            // originalOnChange(`installations.${currentActiveId}`, activeInst.details); // REMOVED TO PREVENT INFINITE LOOPS
          }
        } catch (e) {
          // originalOnChange(`installations.${currentActiveId}`, activeInst.details); // REMOVED TO PREVENT INFINITE LOOPS
        }
      }
    }
  }, [installations, activeInstallatieId]);

  const [ventilatorSelection, setVentilatorSelection] = useState<string>(
    activeInstDetails?.ventVentilatoren || data.installations?.ventVentilatoren || 'Nominaal vermogen'
  );
  const getVentSysteemType = (val?: string) => {
    if (!val) return 'C';
    const str = String(val).trim();
    if (str.startsWith('Type ')) {
      const letter = str.substring(5, 6).toUpperCase();
      if (['A', 'B', 'C', 'D', 'E'].includes(letter)) return letter;
    }
    const match = str.match(/\b([A-E])\b/i) || str.match(/^([A-E])/i);
    if (match) return match[1].toUpperCase();
    if (str.toLowerCase().includes('natuurlijk')) return 'A';
    if (str.toLowerCase().includes('mechanisch')) return 'C';
    if (str.toLowerCase().includes('wtw') || str.toLowerCase().includes('balans')) return 'D';
    return 'C';
  };

  const [ventSysteemType, setVentSysteemType] = useState<string>(
    getVentSysteemType(data.installations?.ventVentilatiesysteem)
  );
  const [tapwaterSource, setTapwaterSource] = useState<string>(
    data.installations?.tapSysteem || 'Gecombineerd met CV'
  );
  const [pvType, setPvType] = useState<string>('PV-panelen');
  const [heatingSystemType, setHeatingSystemType] = useState<string>(
    data.installations?.verwarmTypeToestel || 'Individueel'
  );
  const [distributieMedium, setDistributieMedium] = useState<string>(
    data.installations?.verwarmDistributiemedium || 'Water'
  );
  const [expandedInstIds, setExpandedInstIds] = useState<Record<string, boolean>>({ '1': true });

  React.useEffect(() => {
    if (data.installations) {
      setVentSysteemType(getVentSysteemType(data.installations.ventVentilatiesysteem));
      setTapwaterSource(data.installations.tapSysteem || 'Gecombineerd met CV');
      setPvType(data.installations.zonSysteem || 'PV-panelen');
      setHeatingSystemType(data.installations.verwarmTypeToestel || 'Individueel');
      setDistributieMedium(data.installations.verwarmDistributiemedium || 'Water');
    }
  }, [data.installations]);

  useEffect(() => {
    const selection =
      activeInstDetails?.ventVentilatoren ||
      data.installations?.ventVentilatoren ||
      'Nominaal vermogen';
    setVentilatorSelection(selection);
  }, [activeInstallatieId, activeInstDetails?.ventVentilatoren, data.installations?.ventVentilatoren]);

  const effectiveVentilatorSelection =
    ventilatorSelection ||
    activeInstDetails?.ventVentilatoren ||
    data.installations?.ventVentilatoren ||
    'Nominaal vermogen';



  const categories = [
    { id: 'Ventilatie', label: t('installations.ventilatie') },
    { id: 'Verwarming', label: t('installations.verwarming') },
    { id: 'Tapwater', label: t('installations.tapwater.title') },
    { id: 'Koeling', label: t('installations.koeling') },
    { id: 'Zonne-panelen', label: t('installations.zonneEnergie') },
  ];

  const activeCats = activeInst?.activeCategories ?? ['Ventilatie', 'Verwarming', 'Tapwater'];
  const activeCategoriesList = categories.filter(c => activeCats.includes(c.id));
  const availableCategoriesList = categories.filter(c => !activeCats.includes(c.id));

  const handleAddCategory = (catId: string) => {
    if (!activeInst) return;
    const currentCats = activeInst.activeCategories ?? ['Ventilatie', 'Verwarming', 'Tapwater'];
    if (!currentCats.includes(catId)) {
      const defaultCatDetails: any = {
        'Ventilatie': { ventSysteem: 'Mechanische afvoer', ventMerkType: '', ventSpecsBcrg: '', ventVentilatiesysteem: '', ventSubsysteem: '', ventLuchtdichtheid: '', ventVentilatoren: '', ventTypeVentilator: '', ventCode: '', ventIdentiekeSystemen: '1' },
        'Verwarming': { verwarmSysteem: 'HR-Combiketel', verwarmMerkType: '', verwarmSpecsBcrg: '', verwarmTypeopwekker: '', verwarmTypeToestel: '', verwarmDistributiemedium: '', verwarmWatertemprater: '', verwarmAfgiftesysteem: '', verwarmCode: '', verwarmRegeling: '', verwarmIdentiekeSystemen: '1' },
        'Tapwater': { tapSysteem: 'Gecombineerd met CV', tapMerkType: '', tapSpecsBcrg: '', tapTypeInstallatie: '', tapTypeOpwekker: '', tapTypeToestel: '', tapCode: '', tapAfgifteKeuken: '', tapAfgifteBadkamer: '', tapCirculatieleiding: '', tapDwtw: '', tapIdentiekeSystemen: '1' },
        'Koeling': { koelSysteem: 'Niet aanwezig', koelMerkType: '', koelSpecsBcrg: '', koelTypeInstallatie: '', koelExpansie: '', koelCode: '', koelDistributiemedium: '', koelWatertemprater: '', koelAfgiftesysteem: '', koelRegeling: '', koelIdentiekeSystemen: '1' },
        'Zonne-panelen': { zonSysteem: 'PV-panelen', zonMerkType: '', zonSpecsBcrg: '', zonAantal: '', zonHellingshook: '', zonCode: '', zonOppPerPanelen: '', zonWattpiekvermogen: '', zonBouwintegratie: '', zonTypeToestel: 'Individueel', zonIdentiekeSystemen: '1' }
      };

      const next = installations.map(i => {
        if (String(i.id) === String(activeInstallatieId)) {
          return {
            ...i,
            activeCategories: [...currentCats, catId],
            details: { ...(i.details || {}), ...defaultCatDetails[catId] }
          };
        }
        return i;
      });
      setInstallations(next);
      safeSaveInstallations(next);
      originalOnChange('allInstallations', next);

      Object.keys(defaultCatDetails[catId]).forEach(k => {
        originalOnChange(`installations.${activeInstallatieId}.${k}`, defaultCatDetails[catId][k]);
      });
    }
    setSelectedCategory(catId);
  };

  const handleRemoveCategory = (catId: string) => {
    const defaultBase = ['Ventilatie', 'Verwarming', 'Tapwater'];
    const newList = installations.map(i => {
      if (String(i.id) === String(activeInstallatieId)) {
        const currentCats = i.activeCategories ?? defaultBase;
        const filteredCats = currentCats.filter((c: string) => c !== catId);
        const updatedDetails = { ...(i.details || {}) };
        const updatedItem: any = {
          ...i,
          activeCategories: filteredCats,
          details: updatedDetails
        };

        if (catId === 'Koeling') {
          delete updatedItem.dbKoelingId;
          updatedItem.koelingName = '';
          Object.keys(updatedDetails).forEach(k => {
            if (k.startsWith('koel') || k.toLowerCase().includes('koeling')) {
              delete updatedDetails[k];
            }
          });
        } else if (catId === 'Zonne-panelen' || catId === 'Zonnepanelen') {
          delete updatedItem.dbZonnepanelenId;
          updatedItem.zonneName = '';
          Object.keys(updatedDetails).forEach(k => {
            if (k.startsWith('zon') || k.toLowerCase().includes('zonne')) {
              delete updatedDetails[k];
            }
          });
        } else if (catId === 'Verwarming') {
          delete updatedItem.dbVerwarmingId;
          updatedItem.verwarmingName = '';
          Object.keys(updatedDetails).forEach(k => {
            if (k.startsWith('verwarm')) delete updatedDetails[k];
          });
        } else if (catId === 'Ventilatie') {
          delete updatedItem.dbVentilatieId;
          updatedItem.ventilatieName = '';
          Object.keys(updatedDetails).forEach(k => {
            if (k.startsWith('vent')) delete updatedDetails[k];
          });
        } else if (catId === 'Tapwater') {
          delete updatedItem.dbTapwaterId;
          updatedItem.tapwaterName = '';
          Object.keys(updatedDetails).forEach(k => {
            if (k.startsWith('tap')) delete updatedDetails[k];
          });
        }

        return updatedItem;
      }
      return i;
    });
    
    safeSaveInstallations(newList);
    originalOnChange('allInstallations', newList);
    originalOnChange('installations', newList);
    setInstallations(newList);

    if (selectedCategory === catId) {
      const currentCats = activeInst?.activeCategories ?? defaultBase;
      const remainingCats = currentCats.filter((c: string) => c !== catId);
      setSelectedCategory(remainingCats.length > 0 ? remainingCats[0] : '');
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedInstIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddInstallatie = () => {
    const newId = Date.now().toString();
    const newInst = {
      id: newId,
      activeCategories: ['Ventilatie', 'Verwarming', 'Tapwater'],
      ventilatieName: '',
      verwarmingName: '',
      tapwaterName: '',
      koelingName: '',
      zonneName: '',
      details: {
        ventSysteem: 'Mechanische afvoer',
        ventMerkType: '',
        ventSpecsBcrg: '',
        ventVentilatiesysteem: '',
        ventSubsysteem: '',
        ventLuchtdichtheid: '',
        ventVentilatoren: '',
        ventTypeVentilator: '',
        ventCode: '',

        verwarmSysteem: 'HR-Combiketel',
        verwarmMerkType: '',
        verwarmSpecsBcrg: '',
        verwarmTypeopwekker: '',
        verwarmTypeToestel: '',
        verwarmDistributiemedium: '',
        verwarmWatertemprater: '',
        verwarmAfgiftesysteem: '',
        verwarmCode: '',
        verwarmRegeling: '',

        tapSysteem: 'Gecombineerd met CV',
        tapMerkType: '',
        tapSpecsBcrg: '',
        tapTypeInstallatie: '',
        tapTypeOpwekker: '',
        tapTypeToestel: '',
        tapCode: '',
        tapAfgifteKeuken: '',
        tapAfgifteBadkamer: '',
        tapCirculatieleiding: '',
        tapDwtw: '',

        koelSysteem: 'Niet aanwezig',
        koelMerkType: '',
        koelSpecsBcrg: '',
        koelTypeInstallatie: '',
        koelExpansie: '',
        koelCode: '',
        koelDistributiemedium: '',
        koelWatertemprater: '',
        koelAfgiftesysteem: '',
        koelRegeling: '',

        zonSysteem: 'PV-panelen',
        zonMerkType: '',
        zonSpecsBcrg: '',
        zonAantal: '',
        zonHellingshook: '',
        zonCode: '',
        zonOppPerPanelen: '',
        zonWattpiekvermogen: '',
        zonBouwintegratie: '',
        zonTypeToestel: 'Individueel',
        ventIdentiekeSystemen: '1',
        tapIdentiekeSystemen: '1',
        koelIdentiekeSystemen: '1',
        verwarmIdentiekeSystemen: '1',
        zonIdentiekeSystemen: '1',
        _isNewDefaultPlaceholder: true
      }
    };
    lastChildUpdateRef.current = Date.now();
    setInstallations(prev => {
      const next = [...prev, newInst];
      safeSaveInstallations(next);
      originalOnChange('allInstallations', next);
      return next;
    });
    // Make the new installation active and propagate its details to parent data
    dataInstallationsOwnerIdRef.current = newId;
    setActiveInstallatieId(newId);
    localStorage.setItem('installatie_active_id_current', newId);
    setExpandedInstIds(prev => ({ ...prev, [newId]: true }));
    console.log('[INSTALLATIONS] handleAddInstallatie: Creating newId=', newId);
    try {
      // propagate to parent with explicit installation id so BackOfficePortal applies to this id
      console.log('[INSTALLATIONS] handleAddInstallatie: Triggering originalOnChange installations.', newId);
      originalOnChange(`installations.${newId}`, newInst.details);
    } catch (e) {
      console.error('[INSTALLATIONS] handleAddInstallatie Error:', e);
      // originalOnChange may be initialized later in render cycle; ignore if not yet available
    }
    setView('detail');
  };

  const getUniqueCopyName = (originalName: string, existingNames: string[]) => {
    if (!originalName) return '';
    const isEn = locale === 'en';
    const suffixBase = isEn ? ' - Copy' : ' - Kopie';
    const regex = new RegExp(`(.*)(?:\\s*-\\s*(?:Kopie|Copy))\\s*(?:\\((\\d+)\\))?$`, 'i');

    let baseName = originalName;
    const match = originalName.match(regex);
    if (match) {
      baseName = match[1].trim();
    }

    let index = 1;
    let nextName = `${baseName}${suffixBase}`;
    while (existingNames.includes(nextName)) {
      index++;
      nextName = `${baseName}${suffixBase} (${index})`;
    }
    return nextName;
  };

  const handleCopyInstallatie = (id: string) => {
    const instToCopy = installations.find(inst => inst.id === id);
    if (instToCopy) {
      const newId = Date.now().toString();

      const getUniqueName = (val: string, field: string) => {
        if (!val) return '';
        const existingValues = installations.map(inst => inst[field] || '');
        return getUniqueCopyName(val, existingValues);
      };

      const getUniqueDetailName = (val: string, detailKey: string) => {
        if (!val) return '';
        const existingValues = installations.map(inst => inst.details?.[detailKey] || '');
        return getUniqueCopyName(val, existingValues);
      };

      const newDetails = {
        ...(instToCopy.details || {}),
        ventMerkType: getUniqueDetailName(instToCopy.details?.ventMerkType, 'ventMerkType'),
        verwarmMerkType: getUniqueDetailName(instToCopy.details?.verwarmMerkType, 'verwarmMerkType'),
        tapwaterName: getUniqueDetailName(instToCopy.details?.tapMerkType, 'tapMerkType'),
        koelMerkType: getUniqueDetailName(instToCopy.details?.koelMerkType, 'koelMerkType'),
        zonMerkType: getUniqueDetailName(instToCopy.details?.zonMerkType, 'zonMerkType'),
      };

      const newInst = {
        ...instToCopy,
        id: newId,
        ventilatieName: getUniqueName(instToCopy.ventilatieName, 'ventilatieName'),
        verwarmingName: getUniqueName(instToCopy.verwarmingName, 'verwarmingName'),
        tapwaterName: getUniqueName(instToCopy.tapwaterName, 'tapwaterName'),
        koelingName: getUniqueName(instToCopy.koelingName, 'koelingName'),
        zonneName: getUniqueName(instToCopy.zonneName, 'zonneName'),
        details: newDetails
      };

      lastChildUpdateRef.current = Date.now();
      setInstallations(prev => {
        const next = [...prev, newInst];
        safeSaveInstallations(next);
        originalOnChange('allInstallations', next);
        return next;
      });
    }
  };

  const handleDeleteInstallatie = (id: string) => {
    setDeleteConfirmId(id);
  };

  const handleClearCategory = (category: string) => {
    if (!activeInstallatieId) return;
    
    let prefix = '';
    if (category === 'Ventilatie') prefix = 'vent';
    else if (category === 'Verwarming') prefix = 'verwarm';
    else if (category === 'Tapwater') prefix = 'tap';
    else if (category === 'Koeling') prefix = 'koel';
    else if (category === 'Zonne-panelen') prefix = 'zon';

    if (!prefix) return;

    const clearedFields: Record<string, any> = {};
    const currentInst = installations.find(i => String(i.id) === String(activeInstallatieId));
    // Merge keys from both local details and parent data so we clear EVERYTHING
    const allKeys = new Set([
      ...(currentInst?.details ? Object.keys(currentInst.details) : []),
      ...(data?.installations ? Object.keys(data.installations) : [])
    ]);
    
    allKeys.forEach(k => {
       if (k.startsWith(prefix)) {
         clearedFields[k] = '';
       }
    });

    if (category === 'Ventilatie') {
      clearedFields.ventSysteem = 'Mechanische afvoer';
      clearedFields.ventTypeToestel = 'Individueel';
      clearedFields.ventIdentiekeSystemen = '1';
    } else if (category === 'Verwarming') {
      clearedFields.verwarmSysteem = 'HR-Combiketel';
      clearedFields.verwarmTypeopwekker = 'Gasgestookte ketel';
      clearedFields.verwarmTypeToestel = 'Individueel';
      clearedFields.verwarmIdentiekeSystemen = '1';
    } else if (category === 'Tapwater') {
      clearedFields.tapSysteem = 'Gecombineerd met CV';
      clearedFields.tapTypeInstallatie = 'Individueel';
      clearedFields.tapTypeOpwekker = 'Compleet toestel';
      clearedFields.tapIdentiekeSystemen = '1';
    } else if (category === 'Koeling') {
      clearedFields.koelSysteem = 'Geen';
      clearedFields.koelTypeInstallatie = 'Individueel';
      clearedFields.koelIdentiekeSystemen = '1';
    } else if (category === 'Zonne-panelen') {
      clearedFields.zonSysteem = 'PV-panelen';
      clearedFields.zonTypeToestel = 'Individueel';
      clearedFields.zonIdentiekeSystemen = '1';
    }

    setInstallations(prev => {
      const updatedList = prev.map(inst => {
        if (String(inst.id) === String(activeInstallatieId)) {
          return {
            ...inst,
            details: {
              ...(inst.details || {}),
              ...clearedFields
            }
          };
        }
        return inst;
      });
      safeSaveInstallations(updatedList);
      return updatedList;
    });

    Object.entries(clearedFields).forEach(([key, val]) => {
      originalOnChange(`installations.${activeInstallatieId}.${key}`, val);
    });
  };

  const executeDelete = (id: string) => {
    lastChildUpdateRef.current = Date.now();
    setDeleteConfirmId(null);
    setIsDeleting(true);
    
    setTimeout(() => {
      const next = installations.filter(inst => String(inst.id) !== String(id));
      safeSaveInstallations(next);
      originalOnChange('allInstallations', next);
      
      const nextActiveId = String(activeInstallatieId) === String(id) ? next[0]?.id : activeInstallatieId;
      if (nextActiveId) {
        setActiveInstallatieId(String(nextActiveId));
        localStorage.setItem('installatie_active_id_current', String(nextActiveId));
      }
      
      setInstallations(next);
      setFlags(prev => {
        const nextFlags = { ...prev };
        Object.keys(nextFlags).forEach(key => {
          if (key.startsWith(`${id}_`)) {
            delete nextFlags[key];
          }
        });
        return nextFlags;
      });
      // If we just deleted the last one, go back to overview
      if (installations.length <= 1) {
        setView('overview');
      }
      // Send detailed delete payload with category info
      originalOnChange('installations.__delete__', { id, category: selectedCategory });
      setIsDeleting(false);
      setShowDeleteSuccess(true);
      setTimeout(() => {
        setShowDeleteSuccess(false);
      }, 3000);
    }, 1200);
  };


  const getFullName = (inst: any) => {
    const activeCats = inst.activeCategories || ['Ventilatie', 'Verwarming', 'Tapwater'];
    const parts: string[] = [];
    if (activeCats.includes('Ventilatie')) parts.push(inst.ventilatieName || t('installations.ventilatie'));
    if (activeCats.includes('Verwarming')) parts.push(inst.verwarmingName || t('installations.verwarming'));
    if (activeCats.includes('Tapwater')) parts.push(inst.tapwaterName || t('installations.tapwaterLabel'));
    if (activeCats.includes('Koeling')) parts.push(inst.koelingName || t('installations.koeling'));
    if (activeCats.includes('Zonne-panelen')) parts.push(inst.zonneName || t('installations.zonneEnergie'));
    return parts.length > 0 ? parts.join('_') : 'Empty_Installation';
  };

  const handleFieldChange = (path: string, val: any) => {
    // Expected path: installations.{id}.{field}
    const match = path.match(/^installations\.([^\.]+)\.(.+)$/);
    if (!match) {
      // Fallback for non-installation paths
      originalOnChange(path, val);
      return;
    }
    const [, id, key] = match;

    const updatedList = installations.map(inst => {
      if (String(inst.id) === String(id)) {
        const updatedDetails = {
          ...(inst.details || {}),
          [key]: val,
        };
        let extra = {};
        if (key === 'ventMerkType') extra = { ventilatieName: val };
        else if (key === 'verwarmMerkType') extra = { verwarmingName: val };
        else if (key === 'tapMerkType') extra = { tapwaterName: val };
        else if (key === 'koelMerkType') extra = { koelingName: val };
        else if (key === 'zonMerkType') extra = { zonneName: val };
        return { ...inst, ...extra, details: updatedDetails };
      }
      return inst;
    });

    lastChildUpdateRef.current = Date.now();
    // Track that data.installations will now represent this installation's data
    dataInstallationsOwnerIdRef.current = String(id);
    safeSaveInstallations(updatedList);
    setInstallations(updatedList);

    // Notify parent with the exact path
    originalOnChange(path, val);
  };

  const updateComponentName = (id: string, field: string, value: string) => {
    const fieldToDetailKeyMap: Record<string, string> = {
      ventilatieName: 'ventMerkType',
      verwarmingName: 'verwarmMerkType',
      tapwaterName: 'tapMerkType',
      koelingName: 'koelMerkType',
      zonneName: 'zonMerkType',
    };
    const detailKey = fieldToDetailKeyMap[field];

    setInstallations(prev => {
      const next = prev.map(inst => {
        if (String(inst.id) === String(id)) {
          const updatedDetails = detailKey ? {
            ...(inst.details || {}),
            [detailKey]: value
          } : (inst.details || {});

          return {
            ...inst,
            [field]: value,
            details: updatedDetails
          };
        }
        return inst;
      });
      safeSaveInstallations(next);
      return next;
    });

    const fieldToPathMap: Record<string, string> = {
      ventilatieName: `installations.${id}.ventMerkType`,
      verwarmingName: `installations.${id}.verwarmMerkType`,
      tapwaterName: `installations.${id}.tapMerkType`,
      koelingName: `installations.${id}.koelMerkType`,
      zonneName: `installations.${id}.zonMerkType`,
    };
    if (fieldToPathMap[field]) {
      originalOnChange(fieldToPathMap[field], value);
    }
  };

  // Shadow the prop onChange to intercept edits locally
  const shadowedOnChange = (path: string | Record<string, any>, val?: any) => {
    if (typeof path === 'object' || path === 'photos') {
      originalOnChange(path as any, val);
      return;
    }
    let targetPath = path;
    if (typeof path === 'string' && path.startsWith('installations.')) {
      const parts = path.split('.');
      if (parts.length === 2) {
        // e.g. installations.ventMerkType -> installations.1.ventMerkType
        targetPath = `installations.${activeInstallatieId || '1'}.${parts[1]}`;
      }
    }
    
    if (onFieldEdit && typeof targetPath === 'string') {
      const fieldKey = targetPath.startsWith('installations.') 
        ? targetPath.replace('installations.', 'inst_').replace(/\./g, '_')
        : targetPath;
      onFieldEdit(fieldKey);
    }

    handleFieldChange(targetPath, val);
  };
  const originalOnChange = onChange;
  onChange = shadowedOnChange;

  const getActiveInstallatieName = () => {
    const inst = installations.find(i => String(i.id) === String(activeInstallatieId));
    return inst ? getFullName(inst) : 'Ventilatie_Verwarming_Tapwater_Koeling_Zonne-panelen';
  };

  const renderDeleteModals = () => {
    return (
      <>
        {deleteConfirmId && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-white rounded-3xl p-6 max-w-md w-full mx-4 shadow-xl border border-outline-variant/10 animate-in zoom-in-95 duration-200">
              <h3 className="text-lg font-black text-on-background uppercase tracking-wider mb-2">
                {t('installations.confirmDeleteTitle') || 'Delete Installation'}
              </h3>
              <p className="text-sm text-on-surface-variant/80 font-medium mb-6 leading-relaxed">
                {t('installations.confirmDeleteMessage') || 'Are you sure you want to delete this installation? This will permanently remove it from the audit dossier. This action cannot be undone.'}
              </p>
              <div className="flex gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmId(null)}
                  className="px-4 py-2 text-xs font-bold text-on-surface-variant/85 hover:bg-black/5 rounded-xl transition-all uppercase tracking-wider cursor-pointer"
                >
                  {t('common.cancel') || 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => executeDelete(deleteConfirmId)}
                  className="px-5 py-2.5 text-xs font-black bg-red-500 hover:bg-red-600 text-white rounded-xl shadow-sm hover:shadow transition-all uppercase tracking-wider active:scale-[0.98] cursor-pointer"
                >
                  {t('installations.delete') || 'Delete'}
                </button>
              </div>
            </div>
          </div>
        )}

        {isDeleting && (
          <div className="fixed inset-0 z-[10000] flex flex-col items-center justify-center bg-black/65 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="flex flex-col items-center gap-4 bg-white/10 p-8 rounded-3xl border border-white/10 shadow-lg">
              <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
              <p className="text-xs font-black text-white uppercase tracking-wider animate-pulse">
                Deleting Installation...
              </p>
            </div>
          </div>
        )}

        {showDeleteSuccess && (
          <div className="fixed bottom-6 right-6 z-[9999] bg-green-500 text-white rounded-2xl px-5 py-4 shadow-lg flex items-center gap-3 animate-in slide-in-from-bottom-5 fade-in duration-300">
            <div className="bg-white/20 p-1.5 rounded-lg">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider">Success</h4>
              <p className="text-xs font-semibold text-white/90">Installation deleted successfully!</p>
            </div>
          </div>
        )}
      </>
    );
  };

  if (view === 'overview') {
    return (
      <>
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-7xl space-y-6">
        {/* Title Header */}
        <div className="pb-2">
          <h1 className="text-3xl font-black text-on-background tracking-tight">
            {t('installations.title')}
          </h1>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleAddInstallatie}
            className="flex-1 py-3 px-5 bg-primary hover:bg-primary-dark text-xs font-black text-white transition-all rounded-xl shadow-sm flex items-center justify-center gap-2 uppercase tracking-wider active:scale-[0.98]"
          >
            <Plus size={14} /> {t('installations.addNew')}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {installations.map((inst) => (
            <div key={inst.id} className="w-full flex flex-col gap-2">
              {/* Installation Summary Card */}
              <div className="bg-white border border-outline-variant/15 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all">
                <div className="p-4">
                  <div className="flex items-center justify-between border-b border-outline-variant/10 pb-2 mb-3">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => toggleExpand(inst.id)}
                        className="p-1 hover:bg-primary/10 rounded-lg text-primary transition-colors cursor-pointer"
                      >
                        {expandedInstIds[inst.id] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      </button>
                      <span
                        className="text-xs font-black text-on-background truncate cursor-pointer hover:text-primary transition-colors"
                        title={getFullName(inst)}
                        onClick={() => toggleExpand(inst.id)}
                      >
                        {getFullName(inst)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 ml-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          dataInstallationsOwnerIdRef.current = String(inst.id);
                          setActiveInstallatieId(inst.id);
                          originalOnChange(`installations.${inst.id}`, inst.details || {});
                          setView('detail');
                        }}
                        className="p-2 text-primary hover:bg-primary/10 rounded-xl transition-colors cursor-pointer"
                        title={t('installations.edit')}
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyInstallatie(inst.id)}
                        className="p-2 text-primary hover:bg-primary/10 rounded-xl transition-colors cursor-pointer"
                        title={t('installations.copy')}
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteInstallatie(inst.id)}
                        className="p-2 text-red-500 hover:bg-red-55 rounded-xl transition-colors cursor-pointer"
                        title={t('installations.delete')}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {expandedInstIds[inst.id] && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: 'easeInOut' }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-2 mt-1">
                          {(() => {
                            const rawCats = inst.activeCategories ?? ['Ventilatie', 'Verwarming', 'Tapwater'];
                            const overviewCats = [...rawCats];
                            const hasKoelData = Boolean(
                              inst.details?.koelMerkType ||
                              (inst.details?.koelSysteem && inst.details.koelSysteem !== 'Niet aanwezig') ||
                              inst.details?.koelTypeInstallatie ||
                              (inst.koelingName && !inst.koelingName.toLowerCase().startsWith('koeling systeem'))
                            );
                            if (hasKoelData && !overviewCats.includes('Koeling')) {
                              overviewCats.push('Koeling');
                            }
                            const hasZonData = Boolean(
                              inst.details?.zonMerkType ||
                              inst.details?.zonAantal ||
                              (inst.details?.zonSysteem && inst.details.zonSysteem !== 'Niet aanwezig') ||
                              (inst.zonneName && !inst.zonneName.toLowerCase().startsWith('solar systeem'))
                            );
                            if (hasZonData && !overviewCats.includes('Zonne-panelen')) {
                              overviewCats.push('Zonne-panelen');
                            }
                            return (
                              <>
                                {/* Ventilation */}
                                {overviewCats.includes('Ventilatie') && (
                                <div className="p-2 bg-gray-50 rounded-xl">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-[11px] text-on-surface-variant font-black uppercase tracking-wider">{t('installations.ventilatie')}</span>
                              <span className="text-[10px] text-on-surface-variant/50 font-bold bg-white px-2 py-0.5 rounded-md border border-outline-variant/10">{inst.details?.ventSysteem || 'Mechanische afvoer'}</span>
                            </div>
                            <div className="pl-1 text-[11px] text-on-surface-variant/70 font-semibold">
                              <div>{t('installations.brand')}: <span className="ml-1 font-bold text-on-surface-variant">{inst.details?.ventMerkType || inst.ventilatieName || t('general.options.onbekend')}</span></div>
                            </div>
                          </div>
                          )}
                          {/* Heating */}
                          {overviewCats.includes('Verwarming') && (
                          <div className="p-2 bg-gray-50 rounded-xl">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-[11px] text-on-surface-variant font-black uppercase tracking-wider">{t('installations.verwarming')}</span>
                              <span className="text-[10px] text-on-surface-variant/50 font-bold bg-white px-2 py-0.5 rounded-md border border-outline-variant/10">{inst.details?.verwarmSysteem || inst.details?.verwarmTypeToestel || 'HR-Combiketel'}</span>
                            </div>
                            <div className="pl-1 text-[11px] text-on-surface-variant/70 font-semibold">
                              <div>{t('installations.heating.generator1')}: <span className="ml-1 font-bold text-on-surface-variant">{inst.details?.verwarmMerkType || inst.verwarmingName || t('general.options.onbekend')}</span></div>
                            </div>
                          </div>
                          )}
                          {/* Tapwater */}
                          {overviewCats.includes('Tapwater') && (
                          <div className="p-2 bg-gray-50 rounded-xl">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-[11px] text-on-surface-variant font-black uppercase tracking-wider">{t('installations.tapwater.title')}</span>
                              <span className="text-[10px] text-on-surface-variant/50 font-bold bg-white px-2 py-0.5 rounded-md border border-outline-variant/10">{inst.details?.tapTypeInstallatie || inst.details?.tapSysteem || 'Individueel'}</span>
                            </div>
                            <div className="pl-1 text-[11px] text-on-surface-variant/70 font-semibold">
                              <div>{t('installations.tapwater.generatorType')}: <span className="ml-1 font-bold text-on-surface-variant">{(() => {
                                const typeOpwekker = inst.details?.tapTypeOpwekker;
                                const typeToestel = inst.details?.tapTypeToestel;
                                const merkType = inst.details?.tapMerkType;
                                const tapName = inst.tapwaterName;
                                if (merkType && typeOpwekker && merkType !== typeOpwekker) {
                                  return `${merkType} (${typeOpwekker})`;
                                }
                                if (merkType) return merkType;
                                if (typeOpwekker && typeToestel && typeOpwekker !== typeToestel) {
                                  return `${typeOpwekker} (${typeToestel})`;
                                }
                                return typeOpwekker || typeToestel || (tapName && !tapName.toLowerCase().startsWith('tapwater systeem') ? tapName : '') || t('general.options.onbekend');
                              })()}</span></div>
                            </div>
                          </div>
                          )}
                          {/* Cooling */}
                          {overviewCats.includes('Koeling') && (
                          <div className="p-2 bg-gray-50 rounded-xl">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-[11px] text-on-surface-variant font-black uppercase tracking-wider">{t('installations.koeling')}</span>
                              <span className="text-[10px] text-on-surface-variant/50 font-bold bg-white px-2 py-0.5 rounded-md border border-outline-variant/10">{(() => {
                                if (inst.details?.koelSysteem && inst.details.koelSysteem !== 'Niet aanwezig') {
                                  return inst.details.koelSysteem;
                                }
                                return inst.details?.koelTypeToestel || (inst.details?.koelMerkType ? 'Individueel' : 'Niet aanwezig');
                              })()}</span>
                            </div>
                            <div className="pl-1 text-[11px] text-on-surface-variant/70 font-semibold">
                              <div>{t('installations.cooling.generatorType') || t('structural.brandAndType')}: <span className="ml-1 font-bold text-on-surface-variant">{(() => {
                                const typeInst = inst.details?.koelTypeInstallatie;
                                const expansie = inst.details?.koelExpansie;
                                const merkType = inst.details?.koelMerkType;
                                const koelName = inst.koelingName;
                                if (merkType && typeInst && merkType !== typeInst) {
                                  return `${merkType} (${typeInst})`;
                                }
                                if (merkType) return merkType;
                                if (typeInst && expansie) {
                                  return `${typeInst} (${expansie})`;
                                }
                                return typeInst || expansie || (koelName && !koelName.toLowerCase().startsWith('koeling systeem') ? koelName : '') || '-';
                              })()}</span></div>
                            </div>
                          </div>
                          )}
                          {/* Solar Panels */}
                          {overviewCats.includes('Zonne-panelen') && (
                          <div className="p-2 bg-gray-50 rounded-xl">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-[11px] text-on-surface-variant font-black uppercase tracking-wider">{t('installations.zonneEnergie')}</span>
                              <span className="text-[10px] text-on-surface-variant/50 font-bold bg-white px-2 py-0.5 rounded-md border border-outline-variant/10">{inst.details?.zonSysteem || 'PV-panelen'}</span>
                            </div>
                            <div className="pl-1 text-[11px] text-on-surface-variant/70 font-semibold">
                              <div>{t('installations.solar.configuration') || t('structural.brandAndType')}: <span className="ml-1 font-bold text-on-surface-variant">{(() => {
                                const parts: string[] = [];
                                if (inst.details?.zonMerkType) {
                                  parts.push(inst.details.zonMerkType);
                                } else if (inst.zonneName && !inst.zonneName.toLowerCase().startsWith('solar systeem')) {
                                  parts.push(inst.zonneName);
                                }
                                if (inst.details?.zonAantal) {
                                  parts.push(`${inst.details.zonAantal} ${t('installations.solar.count') || 'panelen'}`);
                                }
                                if (inst.details?.zonWattpiekvermogen) {
                                  parts.push(`${inst.details.zonWattpiekvermogen} Wp`);
                                }
                                if (parts.length > 0) {
                                  return parts.join(' • ');
                                }
                                return inst.details?.zonSysteem ? `${inst.details.zonSysteem} aanwezig` : '-';
                              })()}</span></div>
                            </div>
                          </div>
                          )}
                              </>
                            );
                          })()}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      {renderDeleteModals()}
      </>
    );
  }

  if (view === 'table') {
    return (
      <>
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-7xl space-y-6">
        <div className="flex items-center gap-4 mb-2">
          <button
            type="button"
            onClick={() => setView('overview')}
            className="text-primary hover:underline text-xs font-black flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft size={14} /> {t('installations.backToOverview')}
          </button>
          <h2 className="text-sm font-black text-on-background uppercase tracking-tight">{t('installations.editAllInstallations')}</h2>
        </div>

        <div className="bg-white border border-outline-variant/10 rounded-2xl overflow-x-auto shadow-sm">
          <table className="w-full min-w-[800px] border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-outline-variant/10">
                <th className="px-4 py-3 text-left text-[11px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('installations.name')}</th>
                <th className="px-4 py-3 text-left text-[11px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('installations.system')}</th>
                <th className="px-4 py-3 text-left text-[11px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('installations.deviceCount')}</th>
                <th className="px-4 py-3 text-center text-[11px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('installations.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/5">
              {installations.map((inst) => (
                <tr key={inst.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-4 py-3">
                    <div className="text-xs font-bold text-on-background">
                      {getFullName(inst)}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <LocalSelect className="w-full px-3 py-1.5 text-xs bg-gray-50 border border-outline-variant/15 rounded-lg focus:ring-2 focus:ring-primary outline-none font-semibold cursor-pointer">
                      <option value="Individueel">{t('installations.systemTypes.individual')}</option>
                      <option value="Collectief">{t('installations.systemTypes.collective')}</option>
                      <option value="Stadsverwarming">{t('installations.generatorTypes.thirdPartyHeat')}</option>
                    </LocalSelect>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="number"
                      className="w-24 px-3 py-1.5 text-xs bg-gray-50 border border-outline-variant/15 rounded-lg focus:ring-2 focus:ring-primary outline-none font-bold"
                      defaultValue="1"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyInstallatie(inst.id)}
                        className="p-1.5 text-on-surface-variant/50 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors cursor-pointer"
                        title={t('installations.copy')}
                      >
                        <Copy size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteInstallatie(inst.id)}
                        className="p-1.5 text-on-surface-variant/50 hover:text-red-500 hover:bg-red-55 rounded-lg transition-colors cursor-pointer"
                        title={t('installations.delete')}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-4 bg-gray-50 border-t border-outline-variant/10 flex justify-end">
            <button
              type="button"
              onClick={handleAddInstallatie}
              className="px-4 py-2 bg-primary hover:bg-primary-dark text-white text-[11px] font-black rounded-xl shadow-sm flex items-center gap-1.5 transition-all cursor-pointer uppercase tracking-wider active:scale-[0.98]"
            >
              <Plus size={14} /> {t('installations.addAnother')}
            </button>
          </div>
        </div>
      </div>
      {renderDeleteModals()}
      </>
    );
  }

  return (
    <>
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-7xl space-y-6">
      <div className="space-y-3 mb-2">
        <button
          type="button"
          onClick={() => setView('overview')}
          className="flex items-center gap-1.5 text-xs font-black text-on-surface-variant/70 hover:text-primary hover:bg-primary/5 px-3 py-2 rounded-xl transition-all cursor-pointer border border-outline-variant/10 bg-white shadow-sm w-fit"
        >
          <ArrowLeft size={14} /> {t('installations.backToOverview')}
        </button>
        <h2 className="text-xs font-black text-on-surface-variant/70 uppercase tracking-widest leading-none block pt-1">
          {getActiveInstallatieName()} &gt; {categories.find(c => c.id === selectedCategory)?.label || selectedCategory}
        </h2>
      </div>

      {/* Category Tabs Switcher (Horizontal scrollable navbar) */}
      <div className="flex items-center flex-wrap gap-2 w-full">
        <div className="relative w-full sm:w-auto flex-1 min-w-0">
          <div className="flex items-center gap-1 bg-gray-100 p-1.5 rounded-2xl overflow-x-auto flex-nowrap scrollbar-none border border-outline-variant/5 pr-8 w-full">
            {activeCategoriesList.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={(e) => {
                  setSelectedCategory(prev => prev === cat.id ? '' : cat.id);
                  e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                }}
                className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 whitespace-nowrap ${
                  selectedCategory === cat.id
                    ? 'bg-white text-primary font-black shadow-xs'
                    : 'text-on-surface-variant/60 hover:text-on-surface hover:bg-white/50'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
          {/* Gradient fade indicator for scrollability */}
          <div className="absolute top-0 right-0 bottom-0 w-12 bg-gradient-to-l from-gray-100 to-transparent pointer-events-none rounded-r-2xl border-r border-y border-transparent" />
        </div>

        {availableCategoriesList.length > 0 && (
          <div className="relative group/addmenu">
            <button
              type="button"
              className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-primary bg-primary/10 hover:bg-primary/20 px-3 py-2.5 rounded-xl transition-colors cursor-pointer"
            >
              <Plus size={14} className="stroke-[3]" /> Add System
            </button>
            <div className="absolute left-0 top-full mt-2 w-48 bg-white rounded-xl shadow-lg border border-outline-variant/10 overflow-hidden opacity-0 invisible group-hover/addmenu:opacity-100 group-hover/addmenu:visible group-focus-within/addmenu:opacity-100 group-focus-within/addmenu:visible transition-all z-[100]">
              {availableCategoriesList.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => handleAddCategory(cat.id)}
                  className="w-full text-left px-4 py-3 text-xs font-bold text-on-surface-variant hover:text-primary hover:bg-primary/5 transition-colors cursor-pointer border-b border-outline-variant/5 last:border-0"
                >
                  + {cat.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      {selectedCategory && (
      <div className="w-full space-y-4">
          <div className="bg-white p-5 border border-outline-variant/10 rounded-2xl shadow-sm space-y-4">
            
            {/* Form Inner Header */}
            <div className="flex items-center justify-between border-b border-outline-variant/10 pb-4 mb-2">
              <h3 className="text-sm font-black text-on-background uppercase tracking-widest">
                {categories.find(c => c.id === selectedCategory)?.label || selectedCategory}
              </h3>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm(`Are you sure you want to remove ${categories.find(c => c.id === selectedCategory)?.label || selectedCategory}?`)) {
                    handleRemoveCategory(selectedCategory);
                    handleClearCategory(selectedCategory);
                  }
                }}
                className="p-2 text-red-500 hover:bg-red-50 hover:text-red-600 rounded-xl transition-colors bg-red-50/50 cursor-pointer"
                title={t('installations.delete')}
              >
                <Trash2 size={16} />
              </button>
            </div>

            <FieldGroup label={renderLabelWithFlags('system_' + selectedCategory, t('installations.system'))}>
              <LocalSelect
                label={t('installations.system')}
                validationStatus={getSelectValidationStatus('system_' + selectedCategory)}
                value={
                  selectedCategory === 'Ventilatie' ? (data.installations?.ventTypeToestel || 'Individueel') :
                    selectedCategory === 'Tapwater' ? (data.installations?.tapTypeInstallatie || 'Individueel') :
                      selectedCategory === 'Koeling' ? (data.installations?.koelTypeToestel || 'Individueel') :
                        selectedCategory === 'Zonne-panelen' ? (data.installations?.zonTypeToestel || 'Individueel') :
                          heatingSystemType
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (selectedCategory === 'Ventilatie') {
                    onChange('installations.ventTypeToestel', val);
                  } else if (selectedCategory === 'Tapwater') {
                    onChange('installations.tapTypeInstallatie', val);

                    // Auto-reset dependent tapwater generator type
                    const isExternal = val.includes('derden') || val.includes('afleverset');
                    if (isExternal) {
                      onChange('installations.tapTypeOpwekker', 'Externe warmtelevering via een afleverset');
                    } else {
                      if (data.installations?.tapTypeOpwekker === 'Externe warmtelevering via een afleverset') {
                        onChange('installations.tapTypeOpwekker', 'Compleet toestel');
                      }
                    }
                  } else if (selectedCategory === 'Koeling') {
                    onChange('installations.koelTypeToestel', val);
                  } else if (selectedCategory === 'Zonne-panelen') {
                    onChange('installations.zonTypeToestel', val);
                  } else {
                    setHeatingSystemType(val);
                    onChange('installations.verwarmTypeToestel', val);

                    // Auto-reset dependent generator values to a valid option of the new system type
                    const isExternal = val.includes('derden') || val.includes('afleverset');
                    if (isExternal) {
                      onChange('installations.verwarmTypeopwekker', 'Warmtelevering derden');
                      onChange('installations.tapTypeOpwekker', 'Externe warmtelevering via een afleverset');
                    } else {
                      if (data.installations?.verwarmTypeopwekker === 'Warmtelevering derden') {
                        onChange('installations.verwarmTypeopwekker', 'Gasgestookte ketel');
                      }
                      if (data.installations?.tapTypeOpwekker === 'Externe warmtelevering via een afleverset') {
                        onChange('installations.tapTypeOpwekker', 'Compleet toestel');
                      }
                    }
                  }
                }}
              >
                {selectedCategory === 'Ventilatie' ? (
                  <>
                    <option value="Individueel">{t('installations.systemTypes.individual')}</option>
                    <option value="Gemeenschappelijk/collectief">{t('installations.systemTypes.collective')}</option>
                  </>
                ) : selectedCategory === 'Tapwater' ? (
                  <>
                    <option value="Individueel">{t('installations.systemTypes.individual')}</option>
                    <option value="Gemeenschappelijk/collectief">{t('installations.systemTypes.collective')}</option>
                    <option value="Externe warmtelevering via een afleverset individueel">{t('installations.systemTypes.externalIndividual')}</option>
                    <option value="Externe warmtelevering via een afleverset gemeenschappelijk (centraal)">{t('installations.systemTypes.externalCollective')}</option>
                  </>
                ) : selectedCategory === 'Koeling' ? (
                  <>
                    <option value="Individueel">{t('installations.systemTypes.individual')}</option>
                    <option value="Ge/collectief">{t('installations.systemTypes.coolingCollective')}</option>
                    <option value="Koudelevering derden">{t('installations.systemTypes.coolingThirdParty')}</option>
                    <option value="Koudelevering derden ge">{t('installations.systemTypes.coolingThirdPartyCollective')}</option>
                  </>
                ) : selectedCategory === 'Zonne-panelen' ? (
                  <>
                    <option value="Individueel">{t('installations.systemTypes.individual')}</option>
                    <option value="Gemeenschappelijk/collectief">{t('installations.systemTypes.collective')}</option>
                  </>
                ) : (
                  <>
                    <option value="Individueel">{t('installations.systemTypes.individual')}</option>
                    <option value="Gemeenschappelijk/collectief">{t('installations.systemTypes.collective')}</option>
                    <option value="Warmtelevering derden individueel">{t('installations.systemTypes.heatingThirdPartyIndividual')}</option>
                    <option value="Warmtelevering derden gemeenschappelijk">{t('installations.systemTypes.heatingThirdPartyCollective')}</option>
                  </>
                )}
              </LocalSelect>
            </FieldGroup>
            <FieldGroup label={renderLabelWithFlags('count_' + selectedCategory, t('installations.identicalSystemsCount'))}>
              <input
                type="number"
                className={`input-field font-bold ${getFieldBorder('count_' + selectedCategory)}`}
                value={
                  selectedCategory === 'Ventilatie' ? (data.installations?.ventIdentiekeSystemen || '1') :
                    selectedCategory === 'Tapwater' ? (data.installations?.tapIdentiekeSystemen || '1') :
                      selectedCategory === 'Koeling' ? (data.installations?.koelIdentiekeSystemen || '1') :
                        selectedCategory === 'Zonne-panelen' ? (data.installations?.zonIdentiekeSystemen || '1') :
                          (data.installations?.verwarmIdentiekeSystemen || '1')
                }
                onChange={(e) => {
                  const val = e.target.value;
                  const keyMap: Record<string, string> = {
                    'Ventilatie': 'installations.ventIdentiekeSystemen',
                    'Tapwater': 'installations.tapIdentiekeSystemen',
                    'Koeling': 'installations.koelIdentiekeSystemen',
                    'Zonne-panelen': 'installations.zonIdentiekeSystemen',
                    'Verwarming': 'installations.verwarmIdentiekeSystemen'
                  };
                  onChange(keyMap[selectedCategory], val);
                }}
                placeholder={t('installations.devicePlaceholder')}
              />
            </FieldGroup>
            <FieldGroup label={renderLabelWithFlags('brand_' + selectedCategory, t('structural.brandAndType'))}>
              <input
                className={`input-field ${getFieldBorder('brand_' + selectedCategory)}`}
                placeholder={
                  selectedCategory === 'Ventilatie' ? t('installations.placeholderZehnder') :
                    selectedCategory === 'Verwarming' ? t('installations.placeholderNefit') :
                      selectedCategory === 'Tapwater' ? t('installations.placeholderItho') :
                        selectedCategory === 'Koeling' ? t('installations.placeholderDaikin') :
                          selectedCategory === 'Zonne-panelen' ? t('installations.placeholderJinko') :
                            t('structural.brandAndType')
                }
                value={
                  activeInstallatieId ? (
                    selectedCategory === 'Ventilatie' ? (installations.find(i => String(i.id) === String(activeInstallatieId))?.ventilatieName || '') :
                      selectedCategory === 'Verwarming' ? (installations.find(i => String(i.id) === String(activeInstallatieId))?.verwarmingName || '') :
                        selectedCategory === 'Tapwater' ? (installations.find(i => String(i.id) === String(activeInstallatieId))?.tapwaterName || '') :
                          selectedCategory === 'Koeling' ? (installations.find(i => String(i.id) === String(activeInstallatieId))?.koelingName || '') :
                            selectedCategory === 'Zonne-panelen' ? (installations.find(i => String(i.id) === String(activeInstallatieId))?.zonneName || '') :
                              ''
                  ) : ''
                }
                onChange={(e) => {
                  if (!activeInstallatieId) return;
                  const fieldMap: Record<string, string> = {
                    'Ventilatie': 'ventilatieName',
                    'Verwarming': 'verwarmingName',
                    'Tapwater': 'tapwaterName',
                    'Koeling': 'koelingName',
                    'Zonne-panelen': 'zonneName'
                  };
                  updateComponentName(activeInstallatieId, fieldMap[selectedCategory], e.target.value);
                }}
              />
            </FieldGroup>
          </div>

          {selectedCategory === 'Verwarming' && (
            <CollapsibleSection title={t('installations.verwarming')} showHeader={false}>
              <div className="space-y-6">
                {/* Opwekkers Section */}
                <div className="bg-white p-5 rounded-2xl border border-outline-variant/10 shadow-sm">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xs font-black text-on-surface-variant/50 uppercase tracking-widest">{t('installations.heating.generatorDetails')}</h3>
                    <span className="text-[9px] bg-primary/10 text-primary px-2 py-0.5 rounded-md font-black uppercase tracking-wide">{t('installations.heating.generator1')}</span>
                  </div>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldGroup label={renderLabelWithFlags('verwarmSpecsBcrg', t('installations.heating.installationYear'))}>
                        <input
                          type="number"
                          className={`input-field font-bold ${getFieldBorder('verwarmSpecsBcrg')}`}
                          placeholder="2018"
                          value={data.installations?.verwarmSpecsBcrg || ''}
                          onChange={(e) => onChange('installations.verwarmSpecsBcrg', e.target.value)}
                        />
                      </FieldGroup>
                      <FieldGroup label={renderLabelWithFlags('verwarmTypeopwekker', t('installations.heating.generatorType'))}>
                        <LocalSelect
                          label={t('installations.heating.generatorType')}
                          validationStatus={getSelectValidationStatus('verwarmTypeopwekker')}
                          value={data.installations?.verwarmTypeopwekker || 'Gasgestookte ketel'}
                          onChange={(e) => onChange('installations.verwarmTypeopwekker', e.target.value)}
                        >
                          {(heatingSystemType === 'Individueel' || heatingSystemType === 'Gemeenschappelijk/collectief') ? (
                            <>
                              <option value="Lokale gaskachel">{t('installations.generatorTypes.localGasStove')}</option>
                              <option value="Lokale oliekachel">{t('installations.generatorTypes.localOilStove')}</option>
                              <option value="Elektrische verwarming">{t('installations.generatorTypes.electricHeating')}</option>
                              <option value="Moederhaard">{t('installations.generatorTypes.motherFireplace')}</option>
                              <option value="Gasgestookte ketel">{t('installations.generatorTypes.gasBoiler')}</option>
                              <option value="Oliegestookte ketel">{t('installations.generatorTypes.oilBoiler')}</option>
                              <option value="WKK">{t('installations.generatorTypes.chp')}</option>
                              <option value="Warmtepomp gasinjectie">{t('installations.generatorTypes.gasInjectionHP')}</option>
                              <option value="Warmtepomp gasmotor">{t('installations.generatorTypes.gasmotorHP') || t('installations.generatorTypes.gasEngineHP')}</option>
                              <option value="Warmtepomp elektrisch">{t('installations.generatorTypes.electricHP')}</option>
                              <option value="Biomassakachel">{t('installations.generatorTypes.biomassStove')}</option>
                              <option value="Biomassaketel handmatig gestookt">{t('installations.generatorTypes.biomassBoilerManual')}</option>
                              <option value="Biomassaketel automatisch gestookt">{t('installations.generatorTypes.biomassBoilerAuto')}</option>
                            </>
                          ) : (
                            <>
                              <option value="Warmtelevering derden">{t('installations.generatorTypes.thirdPartyHeat')}</option>
                            </>
                          )}
                        </LocalSelect>
                      </FieldGroup>
                    </div>
                    {(heatingSystemType === 'Warmtelevering derden individueel' || heatingSystemType === 'Warmtelevering derden gemeenschappelijk') && (
                      <>
                        <FieldGroup label={renderLabelWithFlags('verwarmDistributiemedium', t('installations.heating.distributionMedium'))}>
                          <LocalSelect
                            label={t('installations.heating.distributionMedium')}
                            validationStatus={getSelectValidationStatus('verwarmDistributiemedium')}
                            value={distributieMedium}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDistributieMedium(val);
                              onChange('installations.verwarmDistributiemedium', val);
                            }}
                          >
                            <option value="Water">{t('installations.heating.mediumWater')}</option>
                            <option value="Local">{t('installations.heating.mediumLocal')}</option>
                          </LocalSelect>
                        </FieldGroup>
                        {distributieMedium === 'Water' && (
                          <>
                            <FieldGroup label={renderLabelWithFlags('verwarmWatertemprater', t('installations.heating.waterFlowTemp'))}>
                              <LocalSelect
                                label={t('installations.heating.waterFlowTemp')}
                                validationStatus={getSelectValidationStatus('verwarmWatertemprater')}
                                value={data.installations?.verwarmWatertemprater || ''}
                                onChange={(e) => onChange('installations.verwarmWatertemprater', e.target.value)}
                              >
                                <option>30/27 °C</option>
                                <option>35/30 °C</option>
                                <option>40/35 °C</option>
                                <option>45/40 °C</option>
                                <option>50/42 °C</option>
                                <option>55/47 °C</option>
                                <option>60/50 °C</option>
                                <option>65/55 °C</option>
                                <option>70/60 °C</option>
                                <option>75/65 °C</option>
                                <option>80/60 °C</option>
                                <option>90/70 °C</option>
                              </LocalSelect>
                            </FieldGroup>
                            <FieldGroup label={renderLabelWithFlags('verwarmDistributietype', t('installations.heating.distributionType'))}>
                              <LocalSelect
                                label={t('installations.heating.distributionType')}
                                validationStatus={getSelectValidationStatus('verwarmDistributietype')}
                                value={data.installations?.verwarmDistributietype || 'Tweepijpsysteem'}
                                onChange={(e) => onChange('installations.verwarmDistributietype', e.target.value)}
                              >
                                <option value="Tweepijpsysteem">{t('installations.heating.twoPipe')}</option>
                                <option value="Eenpijpsysteem">{t('installations.heating.onePipe')}</option>
                              </LocalSelect>
                            </FieldGroup>
                          </>
                        )}
                      </>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldGroup label={renderLabelWithFlags('verwarmHrKlasse', t('installations.heating.hrClass'))}>
                        <LocalSelect
                          label={t('installations.heating.hrClass')}
                          validationStatus={getSelectValidationStatus('verwarmHrKlasse')}
                          value={data.installations?.verwarmHrKlasse || 'Onbekend'}
                          onChange={(e) => onChange('installations.verwarmHrKlasse', e.target.value)}
                        >
                          <option value="Onbekend">{t('general.options.onbekend')}</option>
                          <option value="HR-107">HR-107</option>
                          <option value="HR-104">HR-104</option>
                          <option value="VR-ketel">{t('installations.heating.vrBoiler')}</option>
                          <option value="Verbeterd rendement">{t('installations.heating.improvedEfficiency')}</option>
                          <option value="Niet-condenserend">{t('installations.heating.nonCondensing')}</option>
                        </LocalSelect>
                      </FieldGroup>
                      <FieldGroup label={renderLabelWithFlags('verwarmPower', t('installations.heating.nominalPower'))}>
                        <div className="flex items-center gap-2 w-full">
                          <input
                            type="number"
                            className={`input-field font-bold ${getFieldBorder('verwarmPower')}`}
                            placeholder="24"
                            value={data.installations?.verwarmPower || ''}
                            onChange={(e) => onChange('installations.verwarmPower', e.target.value)}
                          />
                          <span className="text-xs text-on-surface-variant/60 font-bold">kW</span>
                        </div>
                      </FieldGroup>
                    </div>
                    <FieldGroup label={renderLabelWithFlags('verwarmCode', t('installations.heating.installationLocation'))}>
                      <input
                        className={`input-field ${getFieldBorder('verwarmCode')}`}
                        placeholder={t('installations.heating.locationPlaceholder')}
                        value={data.installations?.verwarmCode || ''}
                        onChange={(e) => onChange('installations.verwarmCode', e.target.value)}
                      />
                    </FieldGroup>
                  </div>
                </div>

                {/* Afgifte & Regeling Section */}
                <div className="bg-gray-50/50 p-5 rounded-2xl border border-outline-variant/10 space-y-4">
                  <div className="flex flex-col mb-1">
                    <h3 className="text-xs font-black text-on-surface-variant/50 uppercase tracking-widest">{t('installations.heating.deliveryControl')}</h3>
                  </div>
                  <div className="space-y-4">
                    <FieldGroup label={renderLabelWithFlags('verwarmAfgiftesysteem', t('installations.heating.deliverySystem'))}>
                      <LocalSelect
                        label={t('installations.heating.deliverySystem')}
                        validationStatus={getSelectValidationStatus('verwarmAfgiftesysteem')}
                        value={data.installations?.verwarmAfgiftesysteem || 'Radiatoren / convectoren'}
                        onChange={(e) => onChange('installations.verwarmAfgiftesysteem', e.target.value)}
                      >
                        <option value="Radiatoren / convectoren">{t('installations.heating.radiatorsConvectors')}</option>
                        <option value="Ventilatorgestuurde radiatoren en/of convectoren">{t('installations.heating.fanRadiatorsConvectors')}</option>
                        <option value="Vloerverwarming">{t('installations.heating.underfloorHeating')}</option>
                        <option value="Luchtverwarming">{t('installations.heating.warmAirHeating')}</option>
                        <option value="Overig van">{t('installations.heating.other')}</option>
                      </LocalSelect>
                    </FieldGroup>
                    <FieldGroup label={renderLabelWithFlags('verwarmRegeling', t('installations.heating.control'))}>
                      <LocalSelect
                        label={t('installations.heating.control')}
                        validationStatus={getSelectValidationStatus('verwarmRegeling')}
                        value={data.installations?.verwarmRegeling || 'Regeling in hoofdvertrek (kamerthermostaat)'}
                        onChange={(e) => onChange('installations.verwarmRegeling', e.target.value)}
                      >
                        <option value="Regeling in hoofdvertrek (kamerthermostaat)">{t('installations.heating.controlRoomThermostat')}</option>
                        <option value="Centrale regeling met individuele regeling per ruimte">{t('installations.heating.controlCentralIndividual')}</option>
                        <option value="Individuele regeling per ruimte">{t('installations.heating.controlIndividual')}</option>
                        <option value="Overig of onbekend">{t('installations.heating.controlOtherUnknown')}</option>
                      </LocalSelect>
                    </FieldGroup>
                    <FieldGroup label={renderLabelWithFlags('verwarmWaterzijdigIngeeregeld', t('installations.heating.hydronicallyBalanced'))}>
                      <LocalSelect
                        label={t('installations.heating.hydronicallyBalanced')}
                        validationStatus={getSelectValidationStatus('verwarmWaterzijdigIngeeregeld')}
                        value={data.installations?.verwarmWaterzijdigIngeeregeld || 'Nee / Onbekend'}
                        onChange={(e) => onChange('installations.verwarmWaterzijdigIngeeregeld', e.target.value)}
                      >
                        <option value="Nee / Onbekend">{t('installations.heating.balanceNoUnknown')}</option>
                        <option value="Ja, aangetoond (Label A)">{t('installations.heating.balanceYesLabelA')}</option>
                        <option value="Ja, waarschijnlijk">{t('installations.heating.balanceYesLikely')}</option>
                      </LocalSelect>
                    </FieldGroup>
                  </div>
                </div>

                {/* Foto's & Documenten - Verwarming */}
                <div className="bg-gray-50 p-5 rounded-2xl border border-outline-variant/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-on-surface-variant/70 uppercase tracking-widest flex items-center gap-2">
                      <Camera size={14} className="text-on-surface-variant/50" />
                      Foto's &amp; Documenten (Verwarming)
                    </h3>
                    <button type="button" onClick={() => { setSelectedCategory('Verwarming'); setGlobalPhotoModalOpen(true); }} className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary-dark text-white text-xs font-bold rounded-lg transition-all shadow-sm">
                      <Plus size={12} />
                      Upload / Selecteer
                    </button>
                  </div>
                  {(() => {
                    const files = getCategoryFiles('Verwarming');
                    if (files.length === 0) {
                      return (
                        <button type="button" onClick={() => { setSelectedCategory('Verwarming'); setGlobalPhotoModalOpen(true); }} className="w-full cursor-pointer flex flex-col items-center justify-center gap-2 py-8 border-2 border-dashed border-outline-variant/20 rounded-xl text-on-surface-variant/40 hover:border-outline-variant/40 hover:bg-gray-100/50 transition-all">
                          <Camera size={24} />
                          <span className="text-xs font-semibold">Klik om foto's of documenten toe te voegen</span>
                        </button>
                      );
                    }
                    const photos = files.filter(f => f.type?.startsWith('image/'));
                    const docs = files.filter(f => !f.type?.startsWith('image/'));
                    return (
                      <div className="space-y-3">
                        {photos.length > 0 && (
                          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                            {photos.map((f, i) => (
                              <div key={i} className="relative group/photo rounded-xl overflow-hidden border border-outline-variant/10 aspect-square bg-gray-100">
                                <img src={f.dataUrl} alt={f.name} className="w-full h-full object-cover cursor-pointer" onClick={() => openLightbox(photos.map((p: any) => p.dataUrl), photos.indexOf(f), f.name)} />
                                <div className="absolute top-1 right-1 flex gap-1 opacity-100 transition-all">
                                  <button type="button" title="Foto vervangen" onClick={() => { setSelectedCategory('Verwarming'); setGlobalPhotoModalOpen(true); }} className="p-1 bg-black/60 hover:bg-primary text-white rounded-md cursor-pointer"><Edit3 size={10} /></button>
                                  <button type="button" title="Foto verwijderen" onClick={() => handleFileDelete(files.indexOf(f))} className="p-1 bg-black/60 hover:bg-red-600 text-white rounded-md cursor-pointer"><Trash2 size={10} /></button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {docs.length > 0 && (
                          <div className="space-y-1.5">
                            {docs.map((f, i) => (
                              <div key={i} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-outline-variant/10 hover:border-outline-variant/30 transition-all group/doc">
                                <div className="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                                  <FileText size={14} className="text-on-surface-variant/70" />
                                </div>
                                <div className="flex-1 min-w-0 cursor-pointer" onClick={() => window.open(f.dataUrl, '_blank')}>
                                  <p className="text-xs font-bold text-on-surface truncate">{f.name}</p>
                                  <p className="text-[10px] text-on-surface-variant/50">{f.size}</p>
                                </div>
                                <button type="button" onClick={() => handleFileDelete(files.indexOf(f))} className="opacity-100 p-1.5 hover:bg-red-100 text-red-500 rounded-lg transition-all"><Trash2 size={12} /></button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </CollapsibleSection>
          )}

          {selectedCategory === 'Tapwater' && (
            <CollapsibleSection title={t('installations.tapwater.title')} showHeader={false}>
              <div className="space-y-6">
                <div className="bg-gray-50/50 p-5 rounded-2xl border border-outline-variant/10 space-y-4">
                  <h3 className="text-xs font-black text-on-surface-variant/50 uppercase tracking-widest">{t('installations.tapwater.systemGenerator')}</h3>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldGroup label={renderLabelWithFlags('tapTypeOpwekker', t('installations.tapwater.generatorType'))}>
                        <LocalSelect
                          label={t('installations.tapwater.generatorType')}
                          validationStatus={getSelectValidationStatus('tapTypeOpwekker')}
                          value={data.installations?.tapTypeOpwekker || 'Compleet toestel'}
                          onChange={(e) => onChange('installations.tapTypeOpwekker', e.target.value)}
                        >
                          {(heatingSystemType === 'Individueel' || heatingSystemType === 'Gemeenschappelijk/collectief') ? (
                            <>
                              <option value="Compleet toestel">{t('installations.tapwater.completeDevice')}</option>
                              <option value="Direct verwarmd vat">{t('installations.tapwater.directlyHeatedVessel')}</option>
                              <option value="Indirect verwarmd vat">{t('installations.tapwater.indirectlyHeatedVessel')}</option>
                            </>
                          ) : (
                            <>
                              <option value="Externe warmtelevering via een afleverset">{t('installations.tapwater.externalDelivery')}</option>
                            </>
                          )}
                        </LocalSelect>
                      </FieldGroup>
                      {heatingSystemType === 'Individueel' && (
                        <FieldGroup label={renderLabelWithFlags('tapTypeToestel', t('installations.tapwater.deviceType'))}>
                          <LocalSelect
                            label={t('installations.tapwater.deviceType')}
                            validationStatus={getSelectValidationStatus('tapTypeToestel')}
                            value={data.installations?.tapTypeToestel || 'Keukengeiser'}
                            onChange={(e) => onChange('installations.tapTypeToestel', e.target.value)}
                          >
                            <option value="Keukengeiser">{t('installations.tapwater.kitchenGeyser') || 'Keukengeiser'}</option>
                            <option value="Gasgestookt warmwatertoestel (Badgeiser)">{t('installations.tapwater.bathGeyser')}</option>
                            <option value="Gasgestookt combitoestel">{t('installations.tapwater.gasCombi')}</option>
                            <option value="(micro) WKK">{t('installations.tapwater.microChp')}</option>
                            <option value="Elektrisch">{t('installations.tapwater.electric')}</option>
                            <option value="Boosterwarmtepomp">{t('installations.tapwater.boosterHP')}</option>
                            <option value="Elektrische doorstroomverwarmer">{t('installations.tapwater.electricInstantaneous')}</option>
                            <option value="Vast biobrandstoftoestel">{t('installations.tapwater.solidBiofuel')}</option>
                            <option value="Elektrische boiler">{t('installations.tapwater.electricBoiler')}</option>
                            <option value="Warmwaterboiler">{t('installations.tapwater.hotWaterBoiler')}</option>
                          </LocalSelect>
                        </FieldGroup>
                      )}
                      <FieldGroup label={renderLabelWithFlags('tapSpecsBcrg', t('installations.heating.installationYear'))}>
                        <input
                          type="number"
                          className={`input-field font-bold ${getFieldBorder('tapSpecsBcrg')}`}
                          placeholder="2015"
                          value={data.installations?.tapSpecsBcrg || ''}
                          onChange={(e) => onChange('installations.tapSpecsBcrg', e.target.value)}
                        />
                      </FieldGroup>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50/50 p-5 rounded-2xl border border-outline-variant/10 space-y-4">
                  <h3 className="text-xs font-black text-on-surface-variant/50 uppercase tracking-widest">{t('installations.tapwater.distribution')}</h3>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldGroup label={renderLabelWithFlags('tapAfgifteKeuken', t('installations.tapwater.kitchenDelivery'))}>
                        <LocalSelect
                          label={t('installations.tapwater.kitchenDelivery')}
                          validationStatus={getSelectValidationStatus('tapAfgifteKeuken')}
                          value={data.installations?.tapAfgifteKeuken || '< 2 m'}
                          onChange={(e) => onChange('installations.tapAfgifteKeuken', e.target.value)}
                        >
                          <option>&lt; 2 m</option>
                          <option>2 m &lt;= l &lt; 4 m</option>
                          <option>4 m &lt;= l &lt; 6 m</option>
                          <option>6 m &lt;= l &lt; 8 m</option>
                          <option>8 m &lt;= l &lt; 10 m</option>
                          <option>10 m &lt;= l &lt; 12 m</option>
                          <option>12 m &lt;= l &lt; 14 m</option>
                          <option>&gt;= 14 m</option>
                        </LocalSelect>
                      </FieldGroup>
                      <FieldGroup label={renderLabelWithFlags('tapAfgifteBadkamer', t('installations.tapwater.bathroomDelivery'))}>
                        <LocalSelect
                          label={t('installations.tapwater.bathroomDelivery')}
                          validationStatus={getSelectValidationStatus('tapAfgifteBadkamer')}
                          value={data.installations?.tapAfgifteBadkamer || '< 2 m'}
                          onChange={(e) => onChange('installations.tapAfgifteBadkamer', e.target.value)}
                        >
                          <option>&lt; 2 m</option>
                          <option>2 m &lt;= l &lt; 4 m</option>
                          <option>4 m &lt;= l &lt; 6 m</option>
                          <option>6 m &lt;= l &lt; 8 m</option>
                          <option>8 m &lt;= l &lt; 10 m</option>
                          <option>10 m &lt;= l &lt; 12 m</option>
                          <option>12 m &lt;= l &lt; 14 m</option>
                          <option>&gt;= 14 m</option>
                        </LocalSelect>
                      </FieldGroup>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldGroup label={renderLabelWithFlags('tapCirculatieleiding', t('installations.tapwater.circulationPipe'))}>
                        <LocalSelect
                          label={t('installations.tapwater.circulationPipe')}
                          validationStatus={getSelectValidationStatus('tapCirculatieleiding')}
                          value={data.installations?.tapCirculatieleiding || 'Nee'}
                          onChange={(e) => onChange('installations.tapCirculatieleiding', e.target.value)}
                        >
                          <option value="Nee">{t('common.no')}</option>
                          <option value="Ja, geïsoleerd">{t('installations.tapwater.yesInsulated')}</option>
                          <option value="Ja, ongeïsoleerd">{t('installations.tapwater.yesUninsulated')}</option>
                        </LocalSelect>
                      </FieldGroup>
                      <FieldGroup label={renderLabelWithFlags('tapDwtw', t('installations.tapwater.showerHeatRecovery'))}>
                        <LocalSelect
                          label={t('installations.tapwater.showerHeatRecovery')}
                          validationStatus={getSelectValidationStatus('tapDwtw')}
                          value={data.installations?.tapDwtw || 'Nee'}
                          onChange={(e) => onChange('installations.tapDwtw', e.target.value)}
                        >
                          <option value="Nee">{t('common.no')}</option>
                          <option value="Ja, douchepijp-WTW">{t('installations.tapwater.yesShowerPipe')}</option>
                          <option value="Ja, douchebak-WTW">{t('installations.tapwater.yesShowerTray')}</option>
                        </LocalSelect>
                      </FieldGroup>
                    </div>
                  </div>
                </div>

                {/* Foto's & Documenten - Tapwater */}
                <div className="bg-gray-50 p-5 rounded-2xl border border-outline-variant/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-on-surface-variant/70 uppercase tracking-widest flex items-center gap-2">
                      <Camera size={14} className="text-on-surface-variant/50" />
                      Foto's &amp; Documenten (Tapwater)
                    </h3>
                    <button type="button" onClick={() => { setSelectedCategory('Tapwater'); setGlobalPhotoModalOpen(true); }} className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary-dark text-white text-xs font-bold rounded-lg transition-all shadow-sm">
                      <Plus size={12} />
                      Upload / Selecteer
                    </button>
                  </div>
                  {(() => {
                    const files = getCategoryFiles('Tapwater');
                    if (files.length === 0) {
                      return (
                        <button type="button" onClick={() => { setSelectedCategory('Tapwater'); setGlobalPhotoModalOpen(true); }} className="w-full cursor-pointer flex flex-col items-center justify-center gap-2 py-8 border-2 border-dashed border-outline-variant/20 rounded-xl text-on-surface-variant/40 hover:border-outline-variant/40 hover:bg-gray-100/50 transition-all">
                          <Camera size={24} />
                          <span className="text-xs font-semibold">Klik om foto's of documenten toe te voegen</span>
                        </button>
                      );
                    }
                    const photos = files.filter(f => f.type?.startsWith('image/'));
                    const docs = files.filter(f => !f.type?.startsWith('image/'));
                    return (
                      <div className="space-y-3">
                        {photos.length > 0 && (
                          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                            {photos.map((f, i) => (
                              <div key={i} className="relative group/photo rounded-xl overflow-hidden border border-outline-variant/10 aspect-square bg-gray-100">
                                <img src={f.dataUrl} alt={f.name} className="w-full h-full object-cover cursor-pointer" onClick={() => openLightbox(photos.map((p: any) => p.dataUrl), photos.indexOf(f), f.name)} />
                                <div className="absolute top-1 right-1 flex gap-1 opacity-100 transition-all">
                                  <button type="button" title="Foto vervangen" onClick={() => { setSelectedCategory('Tapwater'); setGlobalPhotoModalOpen(true); }} className="p-1 bg-black/60 hover:bg-primary text-white rounded-md cursor-pointer"><Edit3 size={10} /></button>
                                  <button type="button" title="Foto verwijderen" onClick={() => handleFileDelete(files.indexOf(f))} className="p-1 bg-black/60 hover:bg-red-600 text-white rounded-md cursor-pointer"><Trash2 size={10} /></button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {docs.length > 0 && (
                          <div className="space-y-1.5">
                            {docs.map((f, i) => (
                              <div key={i} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-outline-variant/10 hover:border-outline-variant/30 transition-all group/doc">
                                <div className="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                                  <FileText size={14} className="text-on-surface-variant/70" />
                                </div>
                                <div className="flex-1 min-w-0 cursor-pointer" onClick={() => window.open(f.dataUrl, '_blank')}>
                                  <p className="text-xs font-bold text-on-surface truncate">{f.name}</p>
                                  <p className="text-[10px] text-on-surface-variant/50">{f.size}</p>
                                </div>
                                <button type="button" onClick={() => handleFileDelete(files.indexOf(f))} className="opacity-100 p-1.5 hover:bg-red-100 text-red-500 rounded-lg transition-all"><Trash2 size={12} /></button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </CollapsibleSection>
          )}

          {selectedCategory === 'Ventilatie' && (
            <CollapsibleSection title={t('installations.ventilatie')} showHeader={false}>
              <div className="space-y-6">
                <div className="bg-gray-50/50 p-5 rounded-2xl border border-outline-variant/10 space-y-4">
                  <h3 className="text-xs font-black text-on-surface-variant/50 uppercase tracking-widest">{t('installations.ventilation.basicSystem')}</h3>
                  <div className="space-y-4">
                    <FieldGroup label={renderLabelWithFlags('ventSysteemType', t('installations.ventilation.system'))}>
                      <LocalSelect
                        label={t('installations.ventilation.system')}
                        validationStatus={getSelectValidationStatus('ventSysteemType')}
                        value={ventSysteemType}
                        onChange={(e) => {
                          const val = e.target.value;
                          setVentSysteemType(val);
                          onChange('installations.ventVentilatiesysteem', `Type ${val}`);
                          onChange('installations.ventSysteem', val === 'A' ? 'Natuurlijke ventilatie' : 'Mechanische afvoer');

                          let defaultControl = '';
                          if (val === 'A') defaultControl = 'A1 Standaard (toevoer niet luchtdruk gestuurd)';
                          else if (val === 'B') defaultControl = 'B1 Standaard';
                          else if (val === 'C') defaultControl = 'C1 Standaard';
                          else if (val === 'D') defaultControl = 'D1 Standaard';
                          else if (val === 'E') defaultControl = 'E1 Systeemdeel D: decentrale WTW (Systeem D.5b)';

                          if (defaultControl) {
                            onChange('installations.ventDemandControl', defaultControl);
                          }
                        }}
                      >
                        <option value="A">{t('installations.ventilation.sysA')}</option>
                        <option value="B">{t('installations.ventilation.sysB')}</option>
                        <option value="C">{t('installations.ventilation.sysC')}</option>
                        <option value="D">{t('installations.ventilation.sysD')}</option>
                        <option value="E">{t('installations.ventilation.sysE')}</option>
                      </LocalSelect>
                    </FieldGroup>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldGroup label={renderLabelWithFlags('ventSpecsBcrg', t('installations.heating.installationYear'))}>
                        <input
                          type="number"
                          className={`input-field font-bold ${getFieldBorder('ventSpecsBcrg')}`}
                          placeholder="2020"
                          value={data.installations?.ventSpecsBcrg || ''}
                          onChange={(e) => onChange('installations.ventSpecsBcrg', e.target.value)}
                        />
                      </FieldGroup>
                      <FieldGroup label={renderLabelWithFlags('ventLuchtdichtheid', t('installations.ventilation.airTightness'))}>
                        <LocalSelect
                          label={t('installations.ventilation.airTightness')}
                          validationStatus={getSelectValidationStatus('ventLuchtdichtheid')}
                          value={activeInstDetails?.ventLuchtdichtheid || data.installations?.ventLuchtdichtheid || 'LUKA A,B of C'}
                          onChange={(e) => onChange('installations.ventLuchtdichtheid', e.target.value)}
                        >
                          <option value="Klasse 1">Klasse 1</option>
                          <option value="Klasse 2">Klasse 2</option>
                          <option value="Klasse 3">Klasse 3</option>
                          <option value="LUKA A,B of C">LUKA A, B of C</option>
                          <option value="LUKA D">LUKA D</option>
                          <option value="Geen kanaal">{t('installations.ventilation.noDuct')}</option>
                          <option value="Onbekend">{t('general.options.onbekend')}</option>
                        </LocalSelect>
                      </FieldGroup>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-outline-variant/10">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary cursor-pointer"
                        id="lintverwarmde"
                        checked={data.installations?.ventSubsysteem === 'Ja'}
                        onChange={(e) => onChange('installations.ventSubsysteem', e.target.checked ? 'Ja' : 'Nee')}
                      />
                      <label htmlFor="lintverwarmde" className="text-xs font-bold text-on-surface-variant/60 cursor-pointer">{t('installations.ventilation.ribbonHeatingPresent')}</label>
                    </div>
                  </div>
                </div>

                {(ventSysteemType === 'A' || ventSysteemType === 'B' || ventSysteemType === 'C' || ventSysteemType === 'D' || ventSysteemType === 'E') && (
                  <div className="bg-white p-5 rounded-2xl border border-outline-variant/10 shadow-sm">
                    <h3 className="text-xs font-black text-on-surface-variant/50 uppercase tracking-widest mb-3">{t('installations.ventilation.demandControlDetails')}</h3>
                    <div className="space-y-4">
                      <FieldGroup label={renderLabelWithFlags('ventDemandControl', t('installations.ventilation.demandControlSystem'))}>
                        <LocalSelect
                          label={t('installations.ventilation.demandControlSystem')}
                          validationStatus={getSelectValidationStatus('ventDemandControl')}
                          value={data.installations?.ventDemandControl || ''}
                          onChange={(e) => onChange('installations.ventDemandControl', e.target.value)}
                        >
                          {ventSysteemType === 'A' && (
                            <>
                              <option>A1 Standaard (toevoer niet luchtdruk gestuurd)</option>
                              <option>A2a Luchtdrukgestuurde toevoer delta p &lt;= 1 Pa</option>
                              <option>A2b Luchtdrukgestuurde toevoer 1 Pa &lt; delta p &lt;= 5 Pa</option>
                              <option>A2c Luchtdrukgestuurde toevoer 5 Pa &lt; delta p &lt;= 10</option>
                              <option>Type onbekend, zelfregelende klep aanwezig, bouwjaar rekenzone</option>
                              <option>Type onbekend, zelfregelende klep aanwezig, geplaatst &gt; 2003</option>
                            </>
                          )}
                          {ventSysteemType === 'B' && (
                            <>
                              <option>B1 Standaard</option>
                              <option>B2 Tijdssturing op installaties, zonder zonering</option>
                              <option>B3 CO2-meting per verblijfsruimte, CO2-sturing op installaties, met zonering</option>
                            </>
                          )}
                          {ventSysteemType === 'C' && (
                            <>
                              <option>C1 Standaard</option>
                              <option>C2a Luchtdrukgestuurde toevoer delta p &lt;= 1 Pa</option>
                              <option>C2b Luchtdrukgestuurde toevoer 1 Pa &lt; delta p &lt;= 5 Pa</option>
                              <option>C2c Luchtdrukgestuurde toevoer 5 Pa &lt; delta p &lt;= 10 Pa</option>
                              <option>Type onbekend, zelfregelende klep aanwezig, bouwjaar rekenzone</option>
                              <option>Type onbekend, zelfregelende klep aanwezig, geplaatst &gt; 2003</option>
                              <option>C3a Tijdsturing afvoer, zonder zonering</option>
                              <option>C3b Luchtdrukgestuurde toevoer delta p &lt;= 1 PA, tijdsturing afvoer, zonder zonering</option>
                              <option>C3c Tijdsturing toevoer, afvoer zonder zonering</option>
                              <option>C4a Luchtdrukgestuurde toevoer delta p &lt;= 1 Pa, sturing op afvoer door CO2-meting</option>
                              <option>C4b CO2-sturing op de toevoer in ten minste de woonkamer en de hoofdslaapkamer</option>
                              <option>C4c Luchtdrukgestuurde toevoer delta p &lt;= 1 Pa, sturing op afvoer door CO2-meting</option>
                              <option>C5a Luchtdrukgestuurde toevoer delta p &lt;= 1 Pa, sturing op afvoer door CO2-meting</option>
                              <option>C5b Luchtdrukgestuurde toevoer delta p &lt;= 1 Pa, sturing op afvoer door CO2-meting</option>
                            </>
                          )}
                          {ventSysteemType === 'D' && (
                            <>
                              <option>D1 Standaard</option>
                              <option>D2 Centrale WTW-installatie zonder zoneringen en zonder sturing</option>
                              <option>D3 Centrale WTW, sturing van afvoer CO2-meting in de WTW, geen zonering</option>
                              <option>D4a Tijdsturing zonder zonering</option>
                              <option>D4b Tijdsturing met zonering</option>
                              <option>D5a Centrale WTW. CO2-metingen in ten minste de woonkamer en de hoofdslaapkamer</option>
                              <option>D5b Decentrale WTW. CO2-metingen in ten minste de woonkamer en de hoofdslaapkamer</option>
                              <option>D5c Centrale WTW. CO2-metingen in ten minste de woon- en hoofdslaapkamer</option>
                            </>
                          )}
                          {ventSysteemType === 'E' && (
                            <>
                              <option>E1 Systeemdeel D: decentrale WTW (Systeem D.5b)</option>
                            </>
                          )}
                        </LocalSelect>
                      </FieldGroup>

                      {ventSysteemType === 'D' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FieldGroup label={renderLabelWithFlags('ventBypass', t('installations.ventilation.bypassPresent'))}>
                            <LocalSelect
                              label={t('installations.ventilation.bypassPresent')}
                              validationStatus={getSelectValidationStatus('ventBypass')}
                              value={data.installations?.ventBypass || 'Nee'}
                              onChange={(e) => onChange('installations.ventBypass', e.target.value)}
                            >
                              <option value="Ja, 100% bypass">{t('installations.ventilation.bypass100')}</option>
                              <option value="Ja, gedeeltelijk">{t('installations.ventilation.bypassPartial')}</option>
                              <option value="Nee">{t('common.no')}</option>
                            </LocalSelect>
                          </FieldGroup>
                          <FieldGroup label={renderLabelWithFlags('ventHrEfficiency', t('installations.ventilation.hrEfficiency'))}>
                            <div className="flex items-center gap-2 w-full">
                              <input
                                type="number"
                                className={`input-field font-bold ${getFieldBorder('ventHrEfficiency')}`}
                                value={data.installations?.ventHrEfficiency || '90'}
                                onChange={(e) => onChange('installations.ventHrEfficiency', e.target.value)}
                              />
                              <span className="text-xs text-on-surface-variant/60 font-bold">%</span>
                            </div>
                          </FieldGroup>
                        </div>
                      )}

                      <FieldGroup label={renderLabelWithFlags('ventVentilatoren', t('installations.ventilation.fans'))}>
                        <LocalSelect
                          label={t('installations.ventilation.fans')}
                          validationStatus={getSelectValidationStatus('ventVentilatoren')}
                          value={effectiveVentilatorSelection}
                          onChange={(e) => {
                            const nextSelection = e.target.value;
                            setVentilatorSelection(nextSelection);
                            onChange('installations.ventVentilatoren', nextSelection);
                            if (nextSelection === 'Kwaliteitsverklaring') {
                              onChange('installations.ventNomPower', '');
                            }
                            if (nextSelection === 'Nominaal vermogen') {
                              onChange('installations.ventFlowRate', '');
                            }
                            if (nextSelection === 'Onbekend') {
                              onChange('installations.ventNomPower', '');
                              onChange('installations.ventFlowRate', '');
                            }
                          }}
                        >
                          <option value="Nominaal vermogen">{t('installations.ventilation.fansNominal')}</option>
                          <option value="Nominaal vermogen onbekend">{t('installations.ventilation.fansNominalUnknown')}</option>
                          <option value="Kwaliteitsverklaring">{t('installations.ventilation.fansQuality')}</option>
                          <option value="Onbekend">{t('general.options.onbekend')}</option>
                        </LocalSelect>
                      </FieldGroup>

                      {effectiveVentilatorSelection === 'Kwaliteitsverklaring' && (
                        <FieldGroup label={renderLabelWithFlags('ventFlowRate', t('installations.ventilation.flowRateKnown'))}>
                          <input
                            type="number"
                            className={`input-field font-bold ${getFieldBorder('ventFlowRate')}`}
                            placeholder="Debiet"
                            value={activeInstDetails?.ventFlowRate ?? data.installations?.ventFlowRate ?? ''}
                            onChange={(e) => onChange('installations.ventFlowRate', e.target.value)}
                          />
                        </FieldGroup>
                      )}

                      {(effectiveVentilatorSelection === 'Nominaal vermogen' || effectiveVentilatorSelection === 'Nominaal vermogen onbekend') && (
                        <FieldGroup label={renderLabelWithFlags('ventNomPower', t('installations.ventilation.power'))}>
                          <input
                            type="number"
                            className={`input-field font-bold ${getFieldBorder('ventNomPower')}`}
                            placeholder="35"
                            value={activeInstDetails?.ventNomPower ?? data.installations?.ventNomPower ?? ''}
                            onChange={(e) => onChange('installations.ventNomPower', e.target.value)}
                          />
                        </FieldGroup>
                      )}

                      {effectiveVentilatorSelection === 'Onbekend' && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FieldGroup label={renderLabelWithFlags('ventMotorType', t('installations.ventilation.motorType'))}>
                            <LocalSelect
                              label={t('installations.ventilation.motorType')}
                              validationStatus={getSelectValidationStatus('ventMotorType')}
                              value={data.installations?.ventMotorType || 'Gelijkstroom'}
                              onChange={(e) => onChange('installations.ventMotorType', e.target.value)}
                            >
                              <option value="Gelijkstroom">{t('installations.ventilation.motorDC')}</option>
                              <option value="Wisselstroom">{t('installations.ventilation.motorAC')}</option>
                              <option value="Draaistroom">{t('installations.ventilation.motorThreePhase')}</option>
                            </LocalSelect>
                          </FieldGroup>
                          <FieldGroup label={renderLabelWithFlags('ventFabrication', t('installations.ventilation.fabrication'))}>
                            <LocalSelect
                              label={t('installations.ventilation.fabrication')}
                              validationStatus={getSelectValidationStatus('ventFabrication')}
                              value={data.installations?.ventFabrication || ''}
                              onChange={(e) => onChange('installations.ventFabrication', e.target.value)}
                            >
                              <option value="tot 1980">{t('installations.ventilation.fabTo1980')}</option>
                              <option>1980 - 1990</option>
                              <option>1990 - 2000</option>
                              <option>&gt;2006</option>
                            </LocalSelect>
                          </FieldGroup>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Foto's & Documenten - Ventilatie */}
                <div className="bg-gray-50 p-5 rounded-2xl border border-outline-variant/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-on-surface-variant/70 uppercase tracking-widest flex items-center gap-2">
                      <Camera size={14} className="text-on-surface-variant/50" />
                      Foto's &amp; Documenten (Ventilatie)
                    </h3>
                    <button type="button" onClick={() => { setSelectedCategory('Ventilatie'); setGlobalPhotoModalOpen(true); }} className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary-dark text-white text-xs font-bold rounded-lg transition-all shadow-sm">
                      <Plus size={12} />
                      Upload / Selecteer
                    </button>
                  </div>
                  {(() => {
                    const files = getCategoryFiles('Ventilatie');
                    if (files.length === 0) {
                      return (
                        <button type="button" onClick={() => { setSelectedCategory('Ventilatie'); setGlobalPhotoModalOpen(true); }} className="w-full cursor-pointer flex flex-col items-center justify-center gap-2 py-8 border-2 border-dashed border-outline-variant/20 rounded-xl text-on-surface-variant/40 hover:border-outline-variant/40 hover:bg-gray-100/50 transition-all">
                          <Camera size={24} />
                          <span className="text-xs font-semibold">Klik om foto's of documenten toe te voegen</span>
                        </button>
                      );
                    }
                    const photos = files.filter(f => f.type?.startsWith('image/'));
                    const docs = files.filter(f => !f.type?.startsWith('image/'));
                    return (
                      <div className="space-y-3">
                        {photos.length > 0 && (
                          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                            {photos.map((f, i) => (
                              <div key={i} className="relative group/photo rounded-xl overflow-hidden border border-outline-variant/10 aspect-square bg-gray-100">
                                <img src={f.dataUrl} alt={f.name} className="w-full h-full object-cover cursor-pointer" onClick={() => openLightbox(photos.map((p: any) => p.dataUrl), photos.indexOf(f), f.name)} />
                                <div className="absolute top-1 right-1 flex gap-1 opacity-100 transition-all">
                                  <button type="button" title="Foto vervangen" onClick={() => { setSelectedCategory('Ventilatie'); setGlobalPhotoModalOpen(true); }} className="p-1 bg-black/60 hover:bg-primary text-white rounded-md cursor-pointer"><Edit3 size={10} /></button>
                                  <button type="button" title="Foto verwijderen" onClick={() => handleFileDelete(files.indexOf(f))} className="p-1 bg-black/60 hover:bg-red-600 text-white rounded-md cursor-pointer"><Trash2 size={10} /></button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {docs.length > 0 && (
                          <div className="space-y-1.5">
                            {docs.map((f, i) => (
                              <div key={i} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-outline-variant/10 hover:border-outline-variant/30 transition-all group/doc">
                                <div className="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                                  <FileText size={14} className="text-on-surface-variant/70" />
                                </div>
                                <div className="flex-1 min-w-0 cursor-pointer" onClick={() => window.open(f.dataUrl, '_blank')}>
                                  <p className="text-xs font-bold text-on-surface truncate">{f.name}</p>
                                  <p className="text-[10px] text-on-surface-variant/50">{f.size}</p>
                                </div>
                                <button type="button" onClick={() => handleFileDelete(files.indexOf(f))} className="opacity-100 p-1.5 hover:bg-red-100 text-red-500 rounded-lg transition-all"><Trash2 size={12} /></button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </CollapsibleSection>
          )}

          {selectedCategory === 'Koeling' && (
            <CollapsibleSection title={t('installations.koeling')} showHeader={false}>
              <div className="space-y-6">
                <div className="bg-gray-50/50 p-5 rounded-2xl border border-outline-variant/10 space-y-4">
                  <h3 className="text-xs font-black text-on-surface-variant/50 uppercase tracking-widest">{t('installations.cooling.generatorSystem')}</h3>
                  <div className="space-y-4">
                    <FieldGroup label={renderLabelWithFlags('koelTypeInstallatie', t('installations.cooling.generatorType'))}>
                      <LocalSelect
                        label={t('installations.cooling.generatorType')}
                        validationStatus={getSelectValidationStatus('koelTypeInstallatie')}
                        value={data.installations?.koelTypeInstallatie || 'Compressiekoeling'}
                        onChange={(e) => onChange('installations.koelTypeInstallatie', e.target.value)}
                      >
                        <option value="Compressiekoeling">{t('installations.cooling.comp')}</option>
                        <option value="Absorptiekoeling">{t('installations.cooling.abs')}</option>
                        <option value="Passieve vrije koeling">{t('installations.cooling.passive')}</option>
                      </LocalSelect>
                    </FieldGroup>
                    <FieldGroup label={renderLabelWithFlags('koelExpansie', t('installations.cooling.expansion'))}>
                      <LocalSelect
                        label={t('installations.cooling.expansion')}
                        validationStatus={getSelectValidationStatus('koelExpansie')}
                        value={data.installations?.koelExpansie || 'Directe koeling in de ruimte (airconditioning)'}
                        onChange={(e) => onChange('installations.koelExpansie', e.target.value)}
                      >
                        <option value="Directe koeling in de ruimte (airconditioning)">{t('installations.cooling.expDirect')}</option>
                        <option value="Directe koeling in het LBK (DX-systeem)">{t('installations.cooling.expLbk')}</option>
                        <option value="Met indirecte verdamping">{t('installations.cooling.expIndirect')}</option>
                      </LocalSelect>
                    </FieldGroup>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldGroup label={renderLabelWithFlags('koelDistributiemedium', t('installations.cooling.medium'))}>
                        <LocalSelect
                          label={t('installations.cooling.medium')}
                          validationStatus={getSelectValidationStatus('koelDistributiemedium')}
                          value={data.installations?.koelDistributiemedium || 'Water'}
                          onChange={(e) => onChange('installations.koelDistributiemedium', e.target.value)}
                        >
                          <option value="Water">{t('installations.cooling.medWater')}</option>
                          <option value="Lucht">{t('installations.cooling.medAir')}</option>
                          <option value="Koudemiddel">{t('installations.cooling.medRefrig')}</option>
                        </LocalSelect>
                      </FieldGroup>
                      <FieldGroup label={renderLabelWithFlags('koelGeneratorsCount', t('installations.cooling.generatorsCount'))}>
                        <input
                          type="number"
                          className={`input-field font-bold ${getFieldBorder('koelGeneratorsCount')}`}
                          value={data.installations?.koelGeneratorsCount || '1'}
                          onChange={(e) => onChange('installations.koelGeneratorsCount', e.target.value)}
                        />
                      </FieldGroup>
                    </div>
                    <FieldGroup label={renderLabelWithFlags('koelWatertemprater', t('installations.cooling.waterFlowTemp'))}>
                      <LocalSelect
                        label={t('installations.cooling.waterFlowTemp')}
                        validationStatus={getSelectValidationStatus('koelWatertemprater')}
                        value={data.installations?.koelWatertemprater || '6/12 °C'}
                        onChange={(e) => onChange('installations.koelWatertemprater', e.target.value)}
                      >
                        <option>6/12 °C</option>
                        <option>12/16 °C</option>
                        <option>12/18 °C</option>
                        <option>17/21 °C</option>
                        <option value="Onbekend">{t('general.options.onbekend')}</option>
                      </LocalSelect>
                    </FieldGroup>
                    <FieldGroup label={renderLabelWithFlags('koelMainCirculationPump', t('installations.cooling.mainCirculationPump'))}>
                      <LocalSelect
                        label={t('installations.cooling.mainCirculationPump')}
                        validationStatus={getSelectValidationStatus('koelMainCirculationPump')}
                        value={data.installations?.koelMainCirculationPump || 'Werkelijk vermogen en EI'}
                        onChange={(e) => onChange('installations.koelMainCirculationPump', e.target.value)}
                      >
                        <option value="Werkelijk vermogen en EI">{t('installations.cooling.pumpActualEi')}</option>
                        <option value="Werkelijk vermogen">{t('installations.cooling.pumpActual')}</option>
                        <option value="Onbekend">{t('general.options.onbekend')}</option>
                      </LocalSelect>
                    </FieldGroup>
                  </div>
                </div>

                <div className="bg-gray-50/50 p-5 rounded-2xl border border-outline-variant/10 space-y-4">
                  <h3 className="text-xs font-black text-on-surface-variant/50 uppercase tracking-widest">{t('installations.cooling.delivery')}</h3>
                  <div className="space-y-4">
                    <FieldGroup label={renderLabelWithFlags('koelAfgiftesysteem', t('installations.cooling.deliverySystem'))}>
                      <LocalSelect
                        label={t('installations.cooling.deliverySystem')}
                        validationStatus={getSelectValidationStatus('koelAfgiftesysteem')}
                        value={data.installations?.koelAfgiftesysteem || 'Vloerkoeling'}
                        onChange={(e) => onChange('installations.koelAfgiftesysteem', e.target.value)}
                      >
                        <option value="Vloerkoeling">{t('installations.cooling.delFloor')}</option>
                        <option value="Wandkoeling">{t('installations.cooling.delWall')}</option>
                        <option value="Plafondkoeling">{t('installations.cooling.delCeiling')}</option>
                        <option value="Ventilatorconvectoren (aan plafond)">{t('installations.cooling.delFanCeiling')}</option>
                        <option value="Ventilatorconvectoren (aan buitenmuur)">{t('installations.cooling.delFanWall')}</option>
                        <option value="Overig of onbekend">{t('installations.cooling.delOther')}</option>
                      </LocalSelect>
                    </FieldGroup>
                    <FieldGroup label={renderLabelWithFlags('koelRegeling', t('installations.cooling.control'))}>
                      <LocalSelect
                        label={t('installations.cooling.control')}
                        validationStatus={getSelectValidationStatus('koelRegeling')}
                        value={data.installations?.koelRegeling || 'Standalone regeling'}
                        onChange={(e) => onChange('installations.koelRegeling', e.target.value)}
                      >
                        <option value="Standalone regeling">{t('installations.cooling.ctrlStandalone')}</option>
                        <option value="Centrale regeling">{t('installations.cooling.ctrlCentral')}</option>
                        <option value="Overig of onbekend">{t('installations.cooling.ctrlOther')}</option>
                      </LocalSelect>
                    </FieldGroup>
                  </div>
                </div>

                {/* Foto's & Documenten - Koeling */}
                <div className="bg-gray-50 p-5 rounded-2xl border border-outline-variant/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-on-surface-variant/70 uppercase tracking-widest flex items-center gap-2">
                      <Camera size={14} className="text-on-surface-variant/50" />
                      Foto's &amp; Documenten (Koeling)
                    </h3>
                    <button type="button" onClick={() => { setSelectedCategory('Koeling'); setGlobalPhotoModalOpen(true); }} className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary-dark text-white text-xs font-bold rounded-lg transition-all shadow-sm">
                      <Plus size={12} />
                      Upload / Selecteer
                    </button>
                  </div>
                  {(() => {
                    const files = getCategoryFiles('Koeling');
                    if (files.length === 0) {
                      return (
                        <button type="button" onClick={() => { setSelectedCategory('Koeling'); setGlobalPhotoModalOpen(true); }} className="w-full cursor-pointer flex flex-col items-center justify-center gap-2 py-8 border-2 border-dashed border-outline-variant/20 rounded-xl text-on-surface-variant/40 hover:border-outline-variant/40 hover:bg-gray-100/50 transition-all">
                          <Camera size={24} />
                          <span className="text-xs font-semibold">Klik om foto's of documenten toe te voegen</span>
                        </button>
                      );
                    }
                    const photos = files.filter(f => f.type?.startsWith('image/'));
                    const docs = files.filter(f => !f.type?.startsWith('image/'));
                    return (
                      <div className="space-y-3">
                        {photos.length > 0 && (
                          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                            {photos.map((f, i) => (
                              <div key={i} className="relative group/photo rounded-xl overflow-hidden border border-outline-variant/10 aspect-square bg-gray-100">
                                <img src={f.dataUrl} alt={f.name} className="w-full h-full object-cover cursor-pointer" onClick={() => openLightbox(photos.map((p: any) => p.dataUrl), photos.indexOf(f), f.name)} />
                                <div className="absolute top-1 right-1 flex gap-1 opacity-100 transition-all">
                                  <button type="button" title="Foto vervangen" onClick={() => { setSelectedCategory('Koeling'); setGlobalPhotoModalOpen(true); }} className="p-1 bg-black/60 hover:bg-primary text-white rounded-md cursor-pointer"><Edit3 size={10} /></button>
                                  <button type="button" title="Foto verwijderen" onClick={() => handleFileDelete(files.indexOf(f))} className="p-1 bg-black/60 hover:bg-red-600 text-white rounded-md cursor-pointer"><Trash2 size={10} /></button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {docs.length > 0 && (
                          <div className="space-y-1.5">
                            {docs.map((f, i) => (
                              <div key={i} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-outline-variant/10 hover:border-outline-variant/30 transition-all group/doc">
                                <div className="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                                  <FileText size={14} className="text-on-surface-variant/70" />
                                </div>
                                <div className="flex-1 min-w-0 cursor-pointer" onClick={() => window.open(f.dataUrl, '_blank')}>
                                  <p className="text-xs font-bold text-on-surface truncate">{f.name}</p>
                                  <p className="text-[10px] text-on-surface-variant/50">{f.size}</p>
                                </div>
                                <button type="button" onClick={() => handleFileDelete(files.indexOf(f))} className="opacity-100 p-1.5 hover:bg-red-100 text-red-500 rounded-lg transition-all"><Trash2 size={12} /></button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </CollapsibleSection>
          )}

          {selectedCategory === 'Zonne-panelen' && (
            <CollapsibleSection title={t('installations.zonneEnergie')} showHeader={false}>
              <div className="space-y-6">
                <div className="bg-gray-50/50 p-5 rounded-2xl border border-outline-variant/10 space-y-4">
                  <h3 className="text-xs font-black text-on-surface-variant/50 uppercase tracking-widest">{t('installations.solar.installationType')}</h3>
                  <div className="space-y-4">
                    <FieldGroup label={renderLabelWithFlags('zonSysteem', t('installations.solar.system'))}>
                      <LocalSelect
                        label={t('installations.solar.system')}
                        validationStatus={getSelectValidationStatus('zonSysteem')}
                        value={data.installations?.zonSysteem || 'PV-panelen'}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPvType(val);
                          onChange('installations.zonSysteem', val);
                        }}
                      >
                        <option value="PV-panelen">{t('installations.solar.sysPv')}</option>
                        <option value="PVT-panelen">{t('installations.solar.sysPvt')}</option>
                        <option value="Zonneboiler">{t('installations.solar.sysBoiler')}</option>
                      </LocalSelect>
                    </FieldGroup>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-outline-variant/10 shadow-sm">
                  <h3 className="text-xs font-black text-on-surface-variant/50 uppercase tracking-widest mb-3">{t('installations.solar.configuration')}</h3>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldGroup label={renderLabelWithFlags('zonWattpiekvermogen', pvType.includes('PV') ? t('installations.solar.power') : t('installations.solar.area'))}>
                        <input
                          type="number"
                          className={`input-field font-bold ${getFieldBorder('zonWattpiekvermogen')}`}
                          value={data.installations?.zonWattpiekvermogen || '400'}
                          onChange={(e) => onChange('installations.zonWattpiekvermogen', e.target.value)}
                        />
                      </FieldGroup>
                      <FieldGroup label={renderLabelWithFlags('zonAantal', t('installations.solar.count'))}>
                        <input
                          type="number"
                          className={`input-field font-bold ${getFieldBorder('zonAantal')}`}
                          value={data.installations?.zonAantal || '10'}
                          onChange={(e) => onChange('installations.zonAantal', e.target.value)}
                        />
                      </FieldGroup>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldGroup label={renderLabelWithFlags('zonOrientatie', t('installations.solar.orientation'))}>
                        <LocalSelect
                          label={t('installations.solar.orientation')}
                          validationStatus={getSelectValidationStatus('zonOrientatie')}
                          value={data.installations?.zonOrientatie || 'Zuid'}
                          onChange={(e) => onChange('installations.zonOrientatie', e.target.value)}
                        >
                          <option value="Zuid">{t('installations.solar.orientSouth')}</option>
                          <option value="Zuid-West">{t('installations.solar.orientSouthWest')}</option>
                          <option value="West">{t('installations.solar.orientWest')}</option>
                          <option value="Oost">{t('installations.solar.orientEast')}</option>
                          <option value="Noord">{t('installations.solar.orientNorth')}</option>
                        </LocalSelect>
                      </FieldGroup>
                      <FieldGroup label={renderLabelWithFlags('zonHellingshook', t('installations.solar.tiltAngle'))}>
                        <div className="flex items-center gap-2 w-full">
                          <input
                            type="number"
                            className={`input-field font-bold ${getFieldBorder('zonHellingshook')}`}
                            value={data.installations?.zonHellingshook || '35'}
                            onChange={(e) => onChange('installations.zonHellingshook', e.target.value)}
                          />
                          <span className="text-xs text-on-surface-variant/60 font-bold">°</span>
                        </div>
                      </FieldGroup>
                    </div>
                    <FieldGroup label={renderLabelWithFlags('zonBouwintegratie', t('installations.solar.shading'))}>
                      <LocalSelect
                        label={t('installations.solar.shading')}
                        validationStatus={getSelectValidationStatus('zonBouwintegratie')}
                        value={data.installations?.zonBouwintegratie || 'Onbekend'}
                        onChange={(e) => onChange('installations.zonBouwintegratie', e.target.value)}
                      >
                        <option value="Niet geventileerd: zonder luchtspouw">{t('installations.solar.shadeUnventilated')}</option>
                        <option value="Matig geventileerd: met luchtspouw">{t('installations.solar.shadeModerate')}</option>
                        <option value="Sterk geventileerd: open draagconstructie">{t('installations.solar.shadeStrong')}</option>
                        <option value="Op dakbedekking">{t('installations.solar.shadeStrong')}</option>
                        <option value="Onbekend">{t('general.options.onbekend')}</option>
                      </LocalSelect>
                    </FieldGroup>
                  </div>
                </div>

                {/* Foto's & Documenten - Zonne-panelen */}
                <div className="bg-gray-50 p-5 rounded-2xl border border-outline-variant/10 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-on-surface-variant/70 uppercase tracking-widest flex items-center gap-2">
                      <Camera size={14} className="text-on-surface-variant/50" />
                      Foto's &amp; Documenten (Zonne-panelen)
                    </h3>
                    <button type="button" onClick={() => { setSelectedCategory('Zonne-panelen'); setGlobalPhotoModalOpen(true); }} className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary-dark text-white text-xs font-bold rounded-lg transition-all shadow-sm">
                      <Plus size={12} />
                      Upload / Selecteer
                    </button>
                  </div>
                  {(() => {
                    const files = getCategoryFiles('Zonne-panelen');
                    if (files.length === 0) {
                      return (
                        <button type="button" onClick={() => { setSelectedCategory('Zonne-panelen'); setGlobalPhotoModalOpen(true); }} className="w-full cursor-pointer flex flex-col items-center justify-center gap-2 py-8 border-2 border-dashed border-outline-variant/20 rounded-xl text-on-surface-variant/40 hover:border-outline-variant/40 hover:bg-gray-100/50 transition-all">
                          <Camera size={24} />
                          <span className="text-xs font-semibold">Klik om foto's of documenten toe te voegen</span>
                        </button>
                      );
                    }
                    const photos = files.filter(f => f.type?.startsWith('image/'));
                    const docs = files.filter(f => !f.type?.startsWith('image/'));
                    return (
                      <div className="space-y-3">
                        {photos.length > 0 && (
                          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                            {photos.map((f, i) => (
                              <div key={i} className="relative group/photo rounded-xl overflow-hidden border border-outline-variant/10 aspect-square bg-gray-100">
                                <img src={f.dataUrl} alt={f.name} className="w-full h-full object-cover cursor-pointer" onClick={() => openLightbox(photos.map((p: any) => p.dataUrl), photos.indexOf(f), f.name)} />
                                <div className="absolute top-1 right-1 flex gap-1 opacity-100 transition-all">
                                  <button type="button" title="Foto vervangen" onClick={() => { setSelectedCategory('Zonne-panelen'); setGlobalPhotoModalOpen(true); }} className="p-1 bg-black/60 hover:bg-primary text-white rounded-md cursor-pointer"><Edit3 size={10} /></button>
                                  <button type="button" title="Foto verwijderen" onClick={() => handleFileDelete(files.indexOf(f))} className="p-1 bg-black/60 hover:bg-red-600 text-white rounded-md cursor-pointer"><Trash2 size={10} /></button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        {docs.length > 0 && (
                          <div className="space-y-1.5">
                            {docs.map((f, i) => (
                              <div key={i} className="flex items-center gap-3 p-3 bg-white rounded-xl border border-outline-variant/10 hover:border-outline-variant/30 transition-all group/doc">
                                <div className="flex-shrink-0 w-8 h-8 bg-gray-100 rounded-lg flex items-center justify-center">
                                  <FileText size={14} className="text-on-surface-variant/70" />
                                </div>
                                <div className="flex-1 min-w-0 cursor-pointer" onClick={() => window.open(f.dataUrl, '_blank')}>
                                  <p className="text-xs font-bold text-on-surface truncate">{f.name}</p>
                                  <p className="text-[10px] text-on-surface-variant/50">{f.size}</p>
                                </div>
                                <button type="button" onClick={() => handleFileDelete(files.indexOf(f))} className="opacity-100 p-1.5 hover:bg-red-100 text-red-500 rounded-lg transition-all"><Trash2 size={12} /></button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </CollapsibleSection>
          )}

        </div>
      )}
      </div>

      {/* Lightbox */}
      <PhotoViewerModal
        open={!!selectedPhoto}
        onClose={() => setSelectedPhoto(null)}
        slides={slidesFromUrls(lightboxPhotos.length > 0 ? lightboxPhotos : (selectedPhoto ? [selectedPhoto] : []))}
        index={lightboxIndex}
        onPrev={() => setLightboxIndex(i => (i - 1 + lightboxPhotos.length) % lightboxPhotos.length)}
        onNext={() => setLightboxIndex(i => (i + 1) % lightboxPhotos.length)}
        zIndexClassName="z-[99999]"
      />

      {/* Global Photo Selector Modal */}
      <GlobalPhotoSelectorModal
        isOpen={globalPhotoModalOpen}
        onClose={() => setGlobalPhotoModalOpen(false)}
        data={data}
        title={`Media Bibliotheek (${selectedCategory})`}
        photoCategory={undefined}
        initialPhotoUrls={getCategoryFiles(selectedCategory).filter(f => f.type?.startsWith('image/')).map(f => f.dataUrl)}
        onSelect={(photoUrls) => {
          if (!selectedCategory) return;
          const currentFilesKey = getSanitizedFileKey(selectedCategory);
          const newLocalFiles = photoUrls.map((url, idx) => ({
            name: `Foto ${idx + 1}`,
            type: 'image/jpeg',
            dataUrl: url,
            isDb: false
          }));

          let updatedPhotos = [...(data.photos || [])];
          for (const url of photoUrls) {
            const existingIdx = updatedPhotos.findIndex(p => getPhotoDisplayUrl(p.file_url || p.url) === url || p.file_url === url || p.url === url);
            if (existingIdx !== -1) {
              updatedPhotos[existingIdx] = {
                ...updatedPhotos[existingIdx],
                scope: 'installation',
                category: selectedCategory,
                room_id: activeInstallatieId || '1'
              };
            } else {
              updatedPhotos.push({
                id: `ph_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
                file_url: url,
                file_name: `${selectedCategory} foto`,
                scope: 'installation',
                category: selectedCategory,
                room_id: activeInstallatieId || '1'
              });
            }
          }

          const photoUrlFieldMap: Record<string, string> = {
            'Ventilatie': activeInstallatieId ? `installations.${activeInstallatieId}.ventPhotoUrl` : 'installations.ventPhotoUrl',
            'Verwarming': activeInstallatieId ? `installations.${activeInstallatieId}.verwarmPhotoUrl` : 'installations.verwarmPhotoUrl',
            'Tapwater': activeInstallatieId ? `installations.${activeInstallatieId}.tapPhotoUrl` : 'installations.tapPhotoUrl',
            'Koeling': activeInstallatieId ? `installations.${activeInstallatieId}.koelPhotoUrl` : 'installations.koelPhotoUrl',
            'Zonne-panelen': activeInstallatieId ? `installations.${activeInstallatieId}.zonPhotoUrl` : 'installations.zonPhotoUrl'
          };
          const photoUrlField = photoUrlFieldMap[selectedCategory];
          const selectedPhotoUrl = photoUrls[0] || '';
          const selectedPhotoRecord = data.photos?.find((photo: any) =>
            getPhotoDisplayUrl(photo.file_url || photo.url) === selectedPhotoUrl ||
            photo.file_url === selectedPhotoUrl ||
            photo.url === selectedPhotoUrl
          );
          const newPhotoUrl = selectedPhotoRecord?.file_url || selectedPhotoUrl;

          const updates: Record<string, any> = {
            [activeInstallatieId ? `installations.${activeInstallatieId}.${currentFilesKey}` : `installations.${currentFilesKey}`]: newLocalFiles as any,
            'photos': updatedPhotos as any
          };
          if (photoUrlField) {
            updates[photoUrlField] = newPhotoUrl;
          }

          // Write to local storage list immediately so it matches
          try {
            const clientIdKey = data.id || 'default';
            const savedList = localStorage.getItem(`mepa_installations_list_${clientIdKey}`);
            const currentInsts = savedList ? JSON.parse(savedList) : [];
            const activeId = activeInstallatieId || '1';
            const detailKey = photoUrlField.replace(/^installations\.(?:[^\.]+\.)?/, '');
            const updatedList = Array.isArray(currentInsts)
              ? currentInsts.map((item: any) => String(item.id) === String(activeId)
                ? {
                    ...item,
                    details: {
                      ...(item.details || {}),
                      [detailKey]: newPhotoUrl
                    }
                  }
                : item)
              : [];

            if (!updatedList.some((item: any) => String(item.id) === String(activeId))) {
              updatedList.push({ id: activeId, details: { [detailKey]: newPhotoUrl } });
            }
            localStorage.setItem(`mepa_installations_list_${clientIdKey}`, JSON.stringify(updatedList));
          } catch (e) {
            console.error(e);
          }

          onChange(updates);

          // Asynchronous API syncing in background
          void (async () => {
            const currentCategoryFiles = getCategoryFiles(selectedCategory);
            const currentImageFiles = currentCategoryFiles.filter(f => f.type?.startsWith('image/'));
            const newlySelectedUrls = photoUrls.filter(url => !currentImageFiles.some(f => f.dataUrl === url));
            const unselected = currentImageFiles.filter(f => !photoUrls.includes(f.dataUrl));

            // Link newly selected
            for (const url of newlySelectedUrls) {
              const photoObj = data.photos?.find(p => getPhotoDisplayUrl(p.file_url || p.url) === url || p.file_url === url);
              if (photoObj && photoObj.id && !photoObj.id.startsWith('ph_')) {
                try {
                  await apiRequest(`/api/photos/${photoObj.id}/link`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ scope: 'installation', category: selectedCategory, room_id: activeInstallatieId || '1' })
                  });
                } catch (err) {
                  console.error('Failed to link photo via API:', err);
                }
              }
            }

            // Unlink unselected
            for (const f of unselected) {
              if (f.id && !f.id.startsWith('ph_')) {
                try {
                  await apiRequest(`/api/photos/${f.id}/link`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ scope: '', category: '', room_id: '' })
                  });
                } catch (err) {
                  console.error('Failed to unlink photo via API:', err);
                }
              }
            }
          })();
        }}
        onUpload={handleGlobalUploadAction}
      />
      <input type="file" ref={globalFileInputRef} multiple accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" className="hidden" onChange={handleFileUpload} />
      
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full mx-4 shadow-xl border border-outline-variant/10 animate-in zoom-in-95 duration-200">
            <h3 className="text-lg font-black text-on-background uppercase tracking-wider mb-2">
              {t('installations.confirmDeleteTitle') || 'Delete Installation'}
            </h3>
            <p className="text-sm text-on-surface-variant/80 font-medium mb-6 leading-relaxed">
              Are you sure you want to delete this installation? This will permanently remove it from the audit dossier. This action cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 text-xs font-bold text-on-surface-variant/85 hover:bg-black/5 rounded-xl transition-all uppercase tracking-wider cursor-pointer"
              >
                {t('common.cancel') || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => executeDelete(deleteConfirmId)}
                className="px-5 py-2.5 text-xs font-black bg-red-500 hover:bg-red-600 text-white rounded-xl shadow-sm hover:shadow transition-all uppercase tracking-wider active:scale-[0.98] cursor-pointer"
              >
                {t('installations.delete') || 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isDeleting && (
        <div className="fixed inset-0 z-[10000] flex flex-col items-center justify-center bg-black/65 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="flex flex-col items-center gap-4 bg-white/10 p-8 rounded-3xl border border-white/10 shadow-lg">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-black text-white uppercase tracking-wider animate-pulse">
              Deleting Installation...
            </p>
          </div>
        </div>
      )}

      {showDeleteSuccess && (
        <div className="fixed bottom-6 right-6 z-[9999] bg-green-500 text-white rounded-2xl px-5 py-4 shadow-lg flex items-center gap-3 animate-in slide-in-from-bottom-5 fade-in duration-300">
          <div className="bg-white/20 p-1.5 rounded-lg">
            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-wider">Success</h4>
            <p className="text-xs font-semibold text-white/90">Installation deleted successfully!</p>
          </div>
        </div>
      )}
    </>
  );
};

export default InstallatieView;
export { InstallatieView };