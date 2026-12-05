import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { ArrowUp, ArrowRight } from 'lucide-react';
import { initialProjectDossier, BCRG_DATABASE } from './data/mockDossier';
import { ProjectDossier, EnvelopeElement, InstallationSystem, BagIdentification, InspectionPin } from './types';
import { calculateNta8800, EMPTY_CALC_RESULT, NtaCalculationResult } from './utils/nta8800Calculator';
import { Header } from './components/Header';
import { ChapterNav, ChapterId } from './components/ChapterNav';
import { VisualsHouseInfo } from './components/chapters/VisualsHouseInfo';
import { DossierOverview } from './components/chapters/DossierOverview';
import { ThermalEnvelope } from './components/chapters/ThermalEnvelope';
import { Installations } from './components/chapters/Installations';
import { InteractiveDrawingViewer } from './components/drawing/InteractiveDrawingViewer';
import { BcrgLookupModal } from './components/modals/BcrgLookupModal';
import { OfficialLabelModal } from './components/modals/OfficialLabelModal';

import { InspectionData, User } from '../backoffice/backofficeTypes';
import { createInitialDossier, hydrateDossier } from './utils/dossierHydrator';
import { KEY_ALIASES, loadAllUnifiedFlags, loadAllUnifiedRoles, saveUnifiedFlag } from './utils/flagsSync';

interface InvoersheetV2ViewProps {
  inspectionData?: InspectionData;
  userProfile?: User | null;
  onGlobalDataChange?: (pathOrUpdates: string | Record<string, string>, value?: string) => void;
}

export const InvoersheetV2View: React.FC<InvoersheetV2ViewProps> = ({ inspectionData, userProfile, onGlobalDataChange }) => {
  const clientId = inspectionData?.clientId || inspectionData?.id || 'default';

  const [dossier, setDossier] = useState<ProjectDossier>(() => {
    return createInitialDossier(inspectionData, userProfile);
  });

  const lastClientIdRef = useRef(clientId);
  const lastFlagsHashRef = useRef('');
  useEffect(() => {
    const flagsHash = `${clientId}_${inspectionData?.building_details?.field_flags || ''}_${inspectionData?.algemeen?.field_flags || ''}`;
    const cidChanged = clientId !== lastClientIdRef.current;
    const flagsChanged = flagsHash !== lastFlagsHashRef.current;

    if (cidChanged) {
      lastClientIdRef.current = clientId;
      setDossier(createInitialDossier(inspectionData, userProfile));
    }

    if (cidChanged || flagsChanged) {
      lastFlagsHashRef.current = flagsHash;
      setFlags(loadAllUnifiedFlags(clientId, inspectionData));
      setFieldRoles(loadAllUnifiedRoles(clientId, inspectionData));
    }
  }, [clientId, inspectionData?.building_details?.field_flags, inspectionData?.algemeen?.field_flags, inspectionData?.id, userProfile]);

  const [activeChapter, setActiveChapter] = useState<ChapterId>(() => {
    try {
      const saved = sessionStorage.getItem(`invoersheet_v2_active_chapter_${clientId}`);
      if (saved && (saved === 'visuals' || saved === 'identification' || saved === 'envelope' || saved === 'installations')) {
        return saved as ChapterId;
      }
    } catch (e) {}
    return 'visuals';
  });

  const handleSelectChapter = useCallback((chapter: ChapterId) => {
    setActiveChapter(chapter);
    try {
      sessionStorage.setItem(`invoersheet_v2_active_chapter_${clientId}`, chapter);
    } catch (e) {}
  }, [clientId]);

  const [isSplitView, setIsSplitView] = useState<boolean>(false);
  const [activeDrawingId, setActiveDrawingId] = useState<string>(initialProjectDossier.drawings[0]?.id || 'dwg-1');
  const [selectedElementId, setSelectedElementId] = useState<string>(initialProjectDossier.envelope[0]?.id || 'env-1');
  const [isBcrgOpen, setIsBcrgOpen] = useState<boolean>(false);
  const [bcrgTargetElementId, setBcrgTargetElementId] = useState<string | undefined>(undefined);
  const [isCertificateModalOpen, setIsCertificateModalOpen] = useState<boolean>(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [spacesCount, setSpacesCount] = useState(8);
  const [flags, setFlags] = useState<Record<string, 'red' | 'yellow' | 'green' | null>>(() => {
    return loadAllUnifiedFlags(clientId, inspectionData);
  });

  const [fieldRoles, setFieldRoles] = useState<Record<string, string>>(() => {
    return loadAllUnifiedRoles(clientId, inspectionData);
  });

  const flagsRef = useRef<Record<string, 'red' | 'yellow' | 'green' | null>>(flags);
  flagsRef.current = flags;
  const fieldRolesRef = useRef<Record<string, string>>(fieldRoles);
  fieldRolesRef.current = fieldRoles;

  const flagSyncTimerRef = useRef<any>(null);

  const syncFlagsToBackend = useCallback(async (updatedFlags: Record<string, 'red' | 'yellow' | 'green' | null>) => {
    try {
      let auditId = inspectionData?.id || localStorage.getItem('active_audit_id');
      if (!auditId || auditId === 'default' || auditId.startsWith('cli_')) {
        try {
          const raw = localStorage.getItem('mepa_inspection_data');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.id && !parsed.id.startsWith('cli_')) {
              auditId = parsed.id;
            }
          }
        } catch (e) {}
      }

      if (!auditId || auditId === 'default') {
        try {
          const { apiRequest } = await import('../../services/api');
          const audits = await apiRequest('/api/audits', { method: 'GET' });
          if (Array.isArray(audits)) {
            const currentD = dossierRef.current;
            const matchingAudit = audits.find((a: any) => {
              const aAddr = (a.building_details?.adres || a.client?.address || '').toLowerCase();
              const dAddr = (currentD.bag?.address || '').toLowerCase();
              return dAddr && (aAddr.includes(dAddr) || dAddr.includes(aAddr));
            });
            if (matchingAudit) {
              auditId = matchingAudit.id;
            } else if (audits.length > 0) {
              auditId = audits[0].id;
            }
          }
        } catch (e) {}
      }

      if (auditId && !auditId.startsWith('cli_') && auditId !== 'default') {
        const { apiRequest } = await import('../../services/api');
        const currentD = dossierRef.current;
        const currentRoles = fieldRolesRef.current;
        const v2Payload = {
          interiorSpacesData: (currentD.interiorSpacesData && currentD.interiorSpacesData.length > 0) ? currentD.interiorSpacesData : undefined,
          facadesData: (currentD.facadesData && currentD.facadesData.length > 0) ? currentD.facadesData : undefined,
          v2Dossier: {
            ...currentD,
            fieldFlags: updatedFlags,
            fieldRoles: currentRoles
          }
        };
        await apiRequest(`/api/audits/${auditId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            building_details: {
              field_flags: JSON.stringify(updatedFlags),
              floorplan_questions: JSON.stringify(v2Payload)
            }
          })
        });
      }
    } catch (e) {
      console.error('[FLAGS SYNC] Failed to sync flags to backend DB:', e);
    }
  }, [inspectionData]);

  const handleUpdateFlag = useCallback((fieldKey: string, flag: 'red' | 'yellow' | 'green' | null) => {
    if (flag === null) {
      setFieldRoles(prevRoles => {
        const nextRoles = { ...prevRoles };
        delete nextRoles[fieldKey];
        if (KEY_ALIASES[fieldKey]) {
          KEY_ALIASES[fieldKey].forEach(a => delete nextRoles[a]);
        }
        for (const [v2Key, aliases] of Object.entries(KEY_ALIASES)) {
          if (v2Key === fieldKey || aliases.includes(fieldKey)) {
            delete nextRoles[v2Key];
            aliases.forEach(a => delete nextRoles[a]);
          }
        }
        fieldRolesRef.current = nextRoles;
        return nextRoles;
      });
    }

    setFlags(prev => {
      const updated = saveUnifiedFlag(clientId, fieldKey, flag, prev, onGlobalDataChange, inspectionData);
      flagsRef.current = updated;

      // Keep inspectionData in memory updated in place so immediate re-renders never resurrect stale flags
      if (inspectionData) {
        if (inspectionData.building_details) {
          inspectionData.building_details.field_flags = JSON.stringify(updated);
          try {
            const fpq = inspectionData.building_details.floorplan_questions;
            if (fpq) {
              const parsed = typeof fpq === 'string' ? JSON.parse(fpq) : fpq;
              if (parsed?.v2Dossier) {
                parsed.v2Dossier.fieldFlags = updated;
                if (flag === null && parsed.v2Dossier.fieldRoles) {
                  delete parsed.v2Dossier.fieldRoles[fieldKey];
                  if (KEY_ALIASES[fieldKey]) {
                    KEY_ALIASES[fieldKey].forEach((a: string) => delete parsed.v2Dossier.fieldRoles[a]);
                  }
                  for (const [v2Key, aliases] of Object.entries(KEY_ALIASES)) {
                    if (v2Key === fieldKey || aliases.includes(fieldKey)) {
                      delete parsed.v2Dossier.fieldRoles[v2Key];
                      aliases.forEach((a: string) => delete parsed.v2Dossier.fieldRoles[a]);
                    }
                  }
                }
                inspectionData.building_details.floorplan_questions = JSON.stringify(parsed);
              }
            }
          } catch {}
        }
        if (inspectionData.algemeen) {
          inspectionData.algemeen.field_flags = JSON.stringify(updated);
        }
      }

      if (flagSyncTimerRef.current) clearTimeout(flagSyncTimerRef.current);
      // Sync immediately so quick page reload never loses state
      syncFlagsToBackend(updated);

      return updated;
    });
    setHasUnsavedChanges(true);
  }, [clientId, onGlobalDataChange, syncFlagsToBackend, inspectionData]);

  const handleUpdateFieldRole = useCallback((fieldKey: string, role: string) => {
    setFieldRoles(prev => {
      const updated: Record<string, string> = { ...prev, [fieldKey]: role };
      fieldRolesRef.current = updated;
      try {
        localStorage.setItem(`invoersheet_v2_field_roles_${clientId}`, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    setHasUnsavedChanges(true);
  }, [clientId]);

  const handleAutoInspectField = useCallback((fieldKey: string) => {
    setFieldRoles(prev => {
      if (prev[fieldKey] === 'INS') return prev;
      const updated: Record<string, string> = { ...prev, [fieldKey]: 'INS' };
      fieldRolesRef.current = updated;
      try {
        localStorage.setItem(`invoersheet_v2_field_roles_${clientId}`, JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });

    setFlags(prev => {
      if (prev[fieldKey] === 'green') return prev;
      const updated = saveUnifiedFlag(clientId, fieldKey, 'green', prev, onGlobalDataChange, inspectionData);
      flagsRef.current = updated;

      if (inspectionData) {
        if (inspectionData.building_details) {
          inspectionData.building_details.field_flags = JSON.stringify(updated);
          try {
            const fpq = inspectionData.building_details.floorplan_questions;
            if (fpq) {
              const parsed = typeof fpq === 'string' ? JSON.parse(fpq) : fpq;
              if (parsed?.v2Dossier) {
                parsed.v2Dossier.fieldFlags = updated;
                inspectionData.building_details.floorplan_questions = JSON.stringify(parsed);
              }
            }
          } catch {}
        }
        if (inspectionData.algemeen) {
          inspectionData.algemeen.field_flags = JSON.stringify(updated);
        }
      }

      if (flagSyncTimerRef.current) clearTimeout(flagSyncTimerRef.current);
      flagSyncTimerRef.current = setTimeout(() => {
        syncFlagsToBackend(flagsRef.current);
      }, 400);

      return updated;
    });

    setHasUnsavedChanges(true);
  }, [clientId, onGlobalDataChange, syncFlagsToBackend, inspectionData]);

  // Direct effect: reload authoritative flags & roles from DB whenever inspectionData or field_flags changes
  useEffect(() => {
    const loadedFlags = loadAllUnifiedFlags(clientId, inspectionData);
    const loadedRoles = loadAllUnifiedRoles(clientId, inspectionData);
    setFlags(loadedFlags);
    setFieldRoles(loadedRoles);
    flagsRef.current = loadedFlags;
    fieldRolesRef.current = loadedRoles;
  }, [clientId, (inspectionData as any)?.building_details?.field_flags, (inspectionData as any)?.algemeen?.field_flags, (inspectionData as any)?.building_details?.floorplan_questions, (inspectionData as any)?.id]);

  useEffect(() => {
    const handleStorageChange = () => {
      const loadedFlags = loadAllUnifiedFlags(clientId, inspectionData);
      const loadedRoles = loadAllUnifiedRoles(clientId, inspectionData);
      setFlags(loadedFlags);
      setFieldRoles(loadedRoles);
      flagsRef.current = loadedFlags;
      fieldRolesRef.current = loadedRoles;
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('focus', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('focus', handleStorageChange);
    };
  }, [clientId, inspectionData]);

  const CHAPTER_ORDER: ChapterId[] = ['visuals', 'identification', 'envelope', 'installations'];
  
  const getNextChapter = (): ChapterId | null => {
    const currentIndex = CHAPTER_ORDER.indexOf(activeChapter === 'dossier' ? 'identification' : activeChapter);
    if (currentIndex >= 0 && currentIndex < CHAPTER_ORDER.length - 1) {
      return CHAPTER_ORDER[currentIndex + 1];
    }
    return null;
  };

  const nextChapter = getNextChapter();
  
  const getNextChapterLabel = (chapter: ChapterId): string => {
    switch (chapter) {
      case 'identification': return 'CONTINUE TO IDENTIFICATION';
      case 'envelope': return 'CONTINUE TO EXTERIOR';
      case 'installations': return 'CONTINUE TO INTERIOR';
      default: return 'CONTINUE';
    }
  };

  const [calcOverrides, setCalcOverrides] = useState<Partial<NtaCalculationResult>>(() => {
    try {
      const cid = inspectionData?.clientId || inspectionData?.id || 'default';
      const stored = localStorage.getItem(`invoersheet_v2_calcoverrides_${cid}`);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {}
    return inspectionData?.calcOverrides || {};
  });

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (e.currentTarget.scrollTop > 300) {
      setShowScrollTop(true);
    } else {
      setShowScrollTop(false);
    }
  };

  const scrollToTop = () => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    }
  };

  // Full hydration from all active sources (IndexedDB, storage, inspection data)
  const lastSyncHashRef = useRef<string>('');
  useEffect(() => {
    let isMounted = true;
    const ownerInstSig = (() => {
      const oi = (inspectionData as any)?.owner_installations;
      if (!oi) return '';
      try { return typeof oi === 'string' ? String(oi.length) : String(JSON.stringify(oi).length); } catch { return ''; }
    })();
    const currentHash = `${clientId}_${inspectionData?.interiorSpacesData?.length || 0}_${(inspectionData as any)?.building_details?.floorplan_questions?.length || 0}_${(inspectionData as any)?.bouwkundigRows?.length || 0}_${(inspectionData as any)?.kozijnen?.length || 0}_${(inspectionData as any)?.constructies?.length || 0}_${(inspectionData as any)?.overstekRows?.length || 0}_${(inspectionData as any)?.rooms?.length || 0}_${ownerInstSig}`;
    if (lastSyncHashRef.current === currentHash) return;
    lastSyncHashRef.current = currentHash;

    hydrateDossier(inspectionData, userProfile, undefined).then((hydrated) => {
      if (isMounted) {
        setDossier(prev => {
          const nextSpaces = (hydrated.interiorSpacesData && hydrated.interiorSpacesData.length > 0)
            ? hydrated.interiorSpacesData
            : prev.interiorSpacesData;
          const nextFacades = (hydrated.facadesData && hydrated.facadesData.length > 0)
            ? hydrated.facadesData.map(hf => {
                const pf = prev.facadesData?.find(p => p.id === hf.id || p.title === hf.title);
                if (!pf) return hf;
                const pfPhotos = (pf.photoUrls && pf.photoUrls.length > 0) ? pf.photoUrls : (pf.photoUrl ? [pf.photoUrl] : []);
                const hfPhotos = (hf.photoUrls && hf.photoUrls.length > 0) ? hf.photoUrls : (hf.photoUrl ? [hf.photoUrl] : []);
                const merged = Array.from(new Set([...hfPhotos, ...pfPhotos]));
                return {
                  ...hf,
                  photoUrls: merged,
                  photoUrl: merged[0] || hf.photoUrl || ''
                };
              })
            : prev.facadesData;
          return {
            ...hydrated,
            facadesData: nextFacades,
            interiorSpacesData: nextSpaces
          };
        });
        if (hydrated.interiorSpacesData && hydrated.interiorSpacesData.length > 0) {
          setSpacesCount(hydrated.interiorSpacesData.length);
        }
      }
    });
    if (inspectionData?.calcOverrides) {
      setCalcOverrides(inspectionData.calcOverrides);
    }
    return () => { isMounted = false; };
  }, [
    clientId,
    inspectionData?.interiorSpacesData,
    (inspectionData as any)?.building_details?.floorplan_questions,
    (inspectionData as any)?.bouwkundigRows,
    (inspectionData as any)?.kozijnen,
    (inspectionData as any)?.constructies,
    (inspectionData as any)?.overstekRows,
    (inspectionData as any)?.rooms,
    (inspectionData as any)?.owner_installations
  ]);

  // Persist local edits to storage for current client
  useEffect(() => {
    if (hasUnsavedChanges) {
      try {
        localStorage.setItem(`invoersheet_v2_dossier_${clientId}`, JSON.stringify(dossier));
      } catch (e) {}
    }
  }, [dossier, hasUnsavedChanges, clientId]);

  // Live real-time NTA 8800 calculation (defaults to empty unless entered or overridden)
  const baseCalcResult = useMemo<NtaCalculationResult>(() => {
    return EMPTY_CALC_RESULT;
  }, []);

  const calcResult = useMemo<NtaCalculationResult>(() => {
    return { ...baseCalcResult, ...calcOverrides };
  }, [baseCalcResult, calcOverrides]);

  // Helper to persist current dossier to localStorage immediately
  const persistDossierLocal = useCallback((d: ProjectDossier) => {
    try {
      let storedInsp: any = null;
      try {
        const raw = localStorage.getItem('mepa_inspection_data');
        if (raw) storedInsp = JSON.parse(raw);
      } catch (e) {}

      const cid = inspectionData?.clientId || inspectionData?.id || storedInsp?.clientId || storedInsp?.id || 'default';
      if (cid && cid !== 'default') {
        localStorage.setItem(`invoersheet_v2_dossier_${cid}`, JSON.stringify(d));
      }
      if (clientId && clientId !== 'default' && clientId !== cid) {
        localStorage.setItem(`invoersheet_v2_dossier_${clientId}`, JSON.stringify(d));
      }
      try { localStorage.removeItem('invoersheet_v2_dossier_default'); } catch (e) {}

      // Also keep mepa_inspection_data in sync so reload & BackOffice have the updated values immediately
      if (storedInsp) {
        if (!storedInsp.algemeen) storedInsp.algemeen = {};
        if (!storedInsp.algemeen.bewoner) storedInsp.algemeen.bewoner = {};
        if (!storedInsp.algemeen.inspector) storedInsp.algemeen.inspector = {};
        if (d.interiorSpacesData) storedInsp.interiorSpacesData = d.interiorSpacesData;
        if (d.facadesData) storedInsp.facadesData = d.facadesData;

        if (d.bewoner) {
          storedInsp.algemeen.bewoner.persoon = d.bewoner.name || storedInsp.algemeen.bewoner.persoon;
          storedInsp.algemeen.bewoner.telefoon = d.bewoner.contact || storedInsp.algemeen.bewoner.telefoon;
          storedInsp.algemeen.bewoner.email = d.bewoner.email || storedInsp.algemeen.bewoner.email;
          storedInsp.algemeen.bewoner.adres = d.bewoner.address || storedInsp.algemeen.bewoner.adres;
          storedInsp.algemeen.bewoner.postcode = d.bewoner.postcode || storedInsp.algemeen.bewoner.postcode;
          storedInsp.algemeen.bewoner.plaats = d.bewoner.plaats || storedInsp.algemeen.bewoner.plaats;
        }

        if (d.inspector) {
          storedInsp.algemeen.inspector.adviseur = d.inspector.name || storedInsp.algemeen.inspector.adviseur;
          storedInsp.algemeen.inspector.telefoon = d.inspector.contact || storedInsp.algemeen.inspector.telefoon;
          storedInsp.algemeen.inspector.email = d.inspector.email || storedInsp.algemeen.inspector.email;
          storedInsp.algemeen.inspector.adres = d.inspector.address || storedInsp.algemeen.inspector.adres;
          storedInsp.algemeen.inspector.postcode = d.inspector.postcode || storedInsp.algemeen.inspector.postcode;
          storedInsp.algemeen.inspector.plaats = d.inspector.plaats || storedInsp.algemeen.inspector.plaats;
        }

        if (d.inspectionDate) storedInsp.algemeen.inspector.opnamedatum = d.inspectionDate;
        if (d.invoerdatum) storedInsp.algemeen.inspector.invoerdatum = d.invoerdatum;
        localStorage.setItem('mepa_inspection_data', JSON.stringify(storedInsp));
      }
    } catch (e) {}
  }, [inspectionData]);

  const [isSaving, setIsSaving] = useState<boolean>(false);
  const dossierRef = useRef<ProjectDossier>(initialProjectDossier);
  dossierRef.current = dossier;
  const calcOverridesRef = useRef<Partial<NtaCalculationResult>>({});
  calcOverridesRef.current = calcOverrides;

  // Direct backend save handler: persists 100% of V2 data into building_details.floorplan_questions.v2Dossier
  const handleSaveAudit = useCallback(async () => {
    setIsSaving(true);
    try {
      const currentD = dossierRef.current;
      const currentFlags = flagsRef.current;
      const currentRoles = fieldRolesRef.current;
      const currentCalcOverrides = calcOverridesRef.current;

      persistDossierLocal(currentD);

      let auditId = inspectionData?.id || localStorage.getItem('active_audit_id');
      if (!auditId || auditId === 'default' || auditId.startsWith('cli_')) {
        try {
          const raw = localStorage.getItem('mepa_inspection_data');
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed?.id && !parsed.id.startsWith('cli_')) {
              auditId = parsed.id;
            }
          }
        } catch (e) {}
      }

      if (!auditId || auditId === 'default') {
        try {
          const { apiRequest } = await import('../../services/api');
          const audits = await apiRequest('/api/audits', { method: 'GET' });
          if (Array.isArray(audits)) {
            const matchingAudit = audits.find((a: any) => {
              const aAddr = (a.building_details?.adres || a.client?.address || '').toLowerCase();
              const dAddr = (currentD.bag?.address || '').toLowerCase();
              return dAddr && (aAddr.includes(dAddr) || dAddr.includes(aAddr));
            });
            if (matchingAudit) {
              auditId = matchingAudit.id;
            } else if (audits.length > 0) {
              auditId = audits[0].id;
            }
          }
        } catch (e) {}
      }

      if (auditId && !auditId.startsWith('cli_') && auditId !== 'default') {
        const { apiRequest } = await import('../../services/api');
        const gboTsList = [
          currentD.technicalDetails?.gbo1?.a || '',
          currentD.technicalDetails?.gbo2?.a || '',
          currentD.technicalDetails?.gbo3?.a || ''
        ].filter(Boolean);

        const v2FullPayload = {
          interiorSpacesData: (currentD.interiorSpacesData && currentD.interiorSpacesData.length > 0) ? currentD.interiorSpacesData : undefined,
          facadesData: (currentD.facadesData && currentD.facadesData.length > 0) ? currentD.facadesData : undefined,
          v2Dossier: {
            bag: currentD.bag,
            bewoner: currentD.bewoner,
            inspector: currentD.inspector,
            bidIntern: currentD.bidIntern,
            generalDetails: currentD.generalDetails,
            technicalDetails: currentD.technicalDetails,
            envelope: currentD.envelope,
            installations: currentD.installations,
            facadesData: currentD.facadesData,
            interiorSpacesData: currentD.interiorSpacesData,
            calcOverrides: currentCalcOverrides,
            fieldRoles: currentRoles,
            fieldFlags: currentFlags,
            inspectorCertNumber: currentD.inspectorCertNumber,
            certificationInstitute: currentD.certificationInstitute,
            inspectionDate: currentD.inspectionDate,
            invoerdatum: currentD.invoerdatum,
            protocolVersion: currentD.protocolVersion
          }
        };

        await apiRequest(`/api/audits/${auditId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            building_details: {
              adres: currentD.bag?.address,
              postcode: currentD.bag?.postalCode,
              plaats: currentD.bag?.city,
              gemeent: currentD.bag?.municipality,
              pand_id: currentD.bag?.pandId,
              vbo_id: currentD.bag?.vboId,
              bouwfase: currentD.generalDetails?.bouwfase,
              opname: currentD.generalDetails?.opnametype,
              gebouwtype: currentD.generalDetails?.gebouwtype,
              subtype: currentD.generalDetails?.subtype,
              daktype: currentD.generalDetails?.daktype || currentD.generalDetails?.daktypeLigging,
              ligging: currentD.generalDetails?.ligging,
              gebouwhoogte: currentD.generalDetails?.gebouwhoogte,
              wijk: (currentD.generalDetails as any)?.wijk,
              svb_status: (currentD.generalDetails as any)?.svbStatus,
              bron: (currentD.generalDetails as any)?.bron,
              technisch_complex: (currentD.generalDetails as any)?.complex,
              financieel_complex: (currentD.generalDetails as any)?.financieelComplex,
              vloeren_type: currentD.technicalDetails?.vloerConstructie,
              wanden_type: currentD.technicalDetails?.wandConstructie,
              leitungdoorvoeren: currentD.technicalDetails?.leidingdoorvoeren,
              aantal: (currentD.technicalDetails?.aantal !== '' && !isNaN(Number(currentD.technicalDetails?.aantal))) ? Number(currentD.technicalDetails?.aantal) : null,
              aantal_avr: (currentD.technicalDetails?.avr !== '' && !isNaN(Number(currentD.technicalDetails?.avr))) ? Number(currentD.technicalDetails?.avr) : null,
              gbo_ts: JSON.stringify(gboTsList),
              field_flags: JSON.stringify(currentFlags),
              floorplan_questions: JSON.stringify(v2FullPayload)
            },
            client: {
              full_name: (() => {
                const name = currentD.bewoner?.name;
                const insp = currentD.inspector?.name;
                if (!name) return undefined;
                if (name.toLowerCase().includes('inspector') || (insp && name.toLowerCase() === insp.toLowerCase())) {
                  return undefined;
                }
                return name;
              })(),
              email: (() => {
                const em = currentD.bewoner?.email;
                const inspEm = currentD.inspector?.email;
                if (!em) return undefined;
                if (em.toLowerCase().includes('inspector') || (inspEm && em.toLowerCase() === inspEm.toLowerCase())) {
                  return undefined;
                }
                return em;
              })(),
              phone: currentD.bewoner?.contact,
              address: currentD.bewoner?.address,
              postcode: currentD.bewoner?.postcode,
              woonplaats: currentD.bewoner?.plaats
            },
            inspector: (currentD.inspector?.email && currentD.inspector.email.includes('@')) ? {
              full_name: currentD.inspector?.name,
              company_address: currentD.inspector?.address,
              company_postcode: currentD.inspector?.postcode,
              company_city: currentD.inspector?.plaats,
              phone_number: currentD.inspector?.contact,
              email: currentD.inspector?.email
            } : undefined,
            bid_intern: (currentD.bidIntern?.fullName && currentD.bidIntern?.fullName !== '-') ? {
              full_name: currentD.bidIntern?.fullName,
              phone_number: currentD.bidIntern?.phoneNumber !== '-' ? currentD.bidIntern?.phoneNumber : undefined,
              email: currentD.bidIntern?.email !== '-' ? currentD.bidIntern?.email : undefined,
              company_address: currentD.bidIntern?.contactAddress !== '-' ? currentD.bidIntern?.contactAddress : undefined
            } : undefined
          })
        });
      }

      setHasUnsavedChanges(false);
    } catch (e) {
      console.error('Failed to save audit:', e);
    } finally {
      setIsSaving(false);
    }
  }, [inspectionData, persistDossierLocal]);

  // Debounced auto-save
  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const timer = setTimeout(() => {
      handleSaveAudit();
    }, 1500);
    return () => clearTimeout(timer);
  }, [hasUnsavedChanges, handleSaveAudit]);

  // Flush unsaved changes immediately on window unmount or page navigation
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (hasUnsavedChanges) {
        handleSaveAudit();
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (hasUnsavedChanges) {
        handleSaveAudit();
      }
    };
  }, [hasUnsavedChanges, handleSaveAudit]);

  // Update handlers with full field mappings & local persistence
  const handleUpdateBag = (updated: Partial<BagIdentification>) => {
    setDossier((prev) => {
      const newD = {
        ...prev,
        bag: { ...prev.bag, ...updated }
      };
      persistDossierLocal(newD);
      return newD;
    });
    setHasUnsavedChanges(true);

    if (onGlobalDataChange) {
      if (updated.municipality !== undefined) onGlobalDataChange('algemeen.woning.gemeent', updated.municipality);
      if (updated.address !== undefined) onGlobalDataChange('algemeen.woning.adres', updated.address);
      if (updated.postalCode !== undefined) onGlobalDataChange('algemeen.woning.postcode', updated.postalCode);
      if (updated.city !== undefined) onGlobalDataChange('algemeen.woning.plaats', updated.city);
      if (updated.pandId !== undefined) onGlobalDataChange('algemeen.woning.pandId', updated.pandId);
      if (updated.vboId !== undefined) onGlobalDataChange('algemeen.woning.vboId', updated.vboId);
      if (updated.constructionYear !== undefined) onGlobalDataChange('algemeen.woning.bouwjaar', String(updated.constructionYear));
    }
  };

  const handleUpdateBewoner = (field: keyof NonNullable<ProjectDossier['bewoner']>, value: string) => {
    setDossier((prev) => {
      const newD = {
        ...prev,
        bewoner: prev.bewoner ? { ...prev.bewoner, [field]: value } : {
          name: '', contact: '', email: '', address: '', postcode: '', plaats: '', [field]: value
        }
      };
      persistDossierLocal(newD);
      return newD;
    });
    setHasUnsavedChanges(true);

    if (onGlobalDataChange) {
      const fieldMap: Record<string, string> = {
        name: 'algemeen.bewoner.persoon',
        contact: 'algemeen.bewoner.telefoon',
        email: 'algemeen.bewoner.email',
        address: 'algemeen.bewoner.adres',
        postcode: 'algemeen.bewoner.postcode',
        plaats: 'algemeen.bewoner.plaats',
      };
      if (fieldMap[field]) {
        onGlobalDataChange(fieldMap[field], value);
      }
    }
  };

  const handleUpdateInspector = (field: keyof NonNullable<ProjectDossier['inspector']>, value: string) => {
    setDossier((prev) => {
      const newD = {
        ...prev,
        inspector: prev.inspector ? { ...prev.inspector, [field]: value } : {
          name: '', contact: '', email: '', address: '', postcode: '', plaats: '', [field]: value
        }
      };
      persistDossierLocal(newD);
      return newD;
    });
    setHasUnsavedChanges(true);

    if (onGlobalDataChange) {
      const fieldMap: Record<string, string> = {
        name: 'algemeen.inspector.adviseur',
        contact: 'algemeen.inspector.telefoon',
        email: 'algemeen.inspector.email',
        address: 'algemeen.inspector.adres',
        postcode: 'algemeen.inspector.postcode',
        plaats: 'algemeen.inspector.plaats',
      };
      if (fieldMap[field]) {
        onGlobalDataChange(fieldMap[field], value);
      }
    }
  };

  const handleUpdateDossierField = (field: keyof ProjectDossier, value: string) => {
    setDossier(prev => {
      const newD = { ...prev, [field]: value };
      persistDossierLocal(newD);
      return newD;
    });
    setHasUnsavedChanges(true);
    
    if (onGlobalDataChange) {
      if (field === 'inspectionDate') {
        onGlobalDataChange('algemeen.inspector.opnamedatum', value);
      }
      if (field === 'invoerdatum') {
        onGlobalDataChange('algemeen.inspector.invoerdatum', value);
      }
      if (field === 'protocolVersion') {
        onGlobalDataChange('algemeen.inspector.opnameprotocol', value);
      }
      if (field === 'streetviewUrl') {
        onGlobalDataChange('building_details.streetview_url', value);
      }
    }
  };

  const handleUpdateGeneralDetails = (field: keyof NonNullable<ProjectDossier['generalDetails']>, value: string) => {
    setDossier((prev) => {
      const newD = {
        ...prev,
        generalDetails: prev.generalDetails ? { ...prev.generalDetails, [field]: value } : {
          bouwfase: '', opnametype: '', gebouwtype: '', subtype: '', daktype: '', ligging: '', gebouwhoogte: '', [field]: value
        }
      };
      persistDossierLocal(newD);
      return newD;
    });
    setHasUnsavedChanges(true);

    if (onGlobalDataChange) {
      const fieldMap: Record<string, string> = {
        complex: 'algemeen.woning.technischComplex',
        financieelComplex: 'algemeen.woning.financieelComplex',
        bouwfase: 'algemeen.woning.bouwfase',
        opnametype: 'algemeen.woning.opname',
        gebouwtype: 'algemeen.woning.gebouwtype',
        subtype: 'algemeen.woning.subtype',
        daktypeLigging: 'algemeen.woning.daktype',
        daktype: 'algemeen.woning.daktype',
        ligging: 'algemeen.woning.ligging',
        gebouwhoogte: 'algemeen.woning.gebouwhoogte',
        wijk: 'algemeen.woning.wijk',
        svbStatus: 'algemeen.woning.svbStatus',
        bron: 'algemeen.woning.bron',
      };
      if (fieldMap[field]) {
        onGlobalDataChange(fieldMap[field], value);
      }
    }
  };

  const handleUpdateTechnicalDetails = (field: keyof NonNullable<ProjectDossier['technicalDetails']>, value: any) => {
    setDossier((prev) => {
      const newD = {
        ...prev,
        technicalDetails: prev.technicalDetails ? { ...prev.technicalDetails, [field]: value } : { [field]: value }
      };
      persistDossierLocal(newD);
      return newD;
    });
    setHasUnsavedChanges(true);

    if (onGlobalDataChange) {
      if (field === 'gbo1' || field === 'gbo2' || field === 'gbo3') {
         const idx = field === 'gbo1' ? 0 : field === 'gbo2' ? 1 : 2;
         const valObj = value || { l: '', w: '', a: '' };
         onGlobalDataChange(`algemeen.technical.gboTs.${idx}`, valObj.a || '');
         onGlobalDataChange(`algemeen.technical.gboTsLength.${idx}`, valObj.l || '');
         onGlobalDataChange(`algemeen.technical.gboTsWidth.${idx}`, valObj.w || '');
      } else {
        const fieldMap: Record<string, string> = {
          vloerConstructie: 'algemeen.woning.floorConstructieType',
          wandConstructie: 'algemeen.woning.wallConstructieType',
          leidingdoorvoeren: 'algemeen.technical.leidingdoorvoeren',
          aantal: 'algemeen.technical.aantal',
          avr: 'algemeen.technical.avr',
        };
        
        if (fieldMap[field as string]) {
          onGlobalDataChange(fieldMap[field as string], value);
        }
      }
    }
  };

  const handleUpdateEnvelope = (newEnvelope: EnvelopeElement[]) => {
    setDossier((prev) => ({
      ...prev,
      envelope: newEnvelope
    }));
    setHasUnsavedChanges(true);
    
    if (onGlobalDataChange) {
      onGlobalDataChange('envelope', newEnvelope as any);
    }
  };

  const handleUpdateFacadesData = (newFacadesData: any[]) => {
    setDossier((prev) => {
      const newD = {
        ...prev,
        facadesData: newFacadesData
      };
      persistDossierLocal(newD);
      return newD;
    });
    setHasUnsavedChanges(true);
    
    if (onGlobalDataChange) {
      onGlobalDataChange('facadesData', newFacadesData as any);
    }
    // Fast sync to API immediately so photos and facade edits persist across page reloads & other devices
    setTimeout(() => {
      handleSaveAudit();
    }, 300);
  };

  const handleUpdateInstallations = (updated: Partial<InstallationSystem>) => {
    setDossier((prev) => {
      const newD = {
        ...prev,
        installations: { ...prev.installations, ...updated }
      };
      persistDossierLocal(newD);
      return newD;
    });
    setHasUnsavedChanges(true);
  };

  const handleUpdateInteriorSpacesData = useCallback((data: any[]) => {
    setDossier((prev) => {
      const newD = {
        ...prev,
        interiorSpacesData: data
      };
      persistDossierLocal(newD);
      return newD;
    });
    setHasUnsavedChanges(true);
    
    if (onGlobalDataChange) {
      onGlobalDataChange('interiorSpacesData', data as any);
    }
    // Fast sync to API immediately so other browsers see the update without waiting
    setTimeout(() => {
      handleSaveAudit();
    }, 300);
  }, [onGlobalDataChange, persistDossierLocal, handleSaveAudit]);

  const handleToggleResolveRule = (ruleId: string) => {
    setDossier((prev) => ({
      ...prev,
      validationRules: (prev.validationRules || []).map((r) =>
        r.id === ruleId ? { ...r, isResolved: !r.isResolved } : r
      )
    }));
    setHasUnsavedChanges(true);
  };

  const handleSignOffAudit = () => {
    setDossier((prev) => ({
      ...prev,
      status: 'Afgemeld EP-Online'
    }));
    setIsCertificateModalOpen(true);
    setHasUnsavedChanges(false);
  };

  const handleAddDrawingPin = (drawingId: string, pin: InspectionPin) => {
    setDossier((prev) => ({
      ...prev,
      drawings: (prev.drawings || []).map((d) =>
        d.id === drawingId ? { ...d, pins: [...d.pins, pin] } : d
      )
    }));
    setHasUnsavedChanges(true);
  };

  // BCRG Database linking
  const handleOpenBcrgForElement = (elementId?: string) => {
    setBcrgTargetElementId(elementId);
    setIsBcrgOpen(true);
  };

  const handleApplyBcrgProduct = (product: typeof BCRG_DATABASE[0], targetId?: string) => {
    const idToApply = targetId || bcrgTargetElementId || selectedElementId;
    if (!idToApply) return;

    if ('certifiedCOP' in product) {
      setDossier((prev) => ({
        ...prev,
        installations: {
          ...prev.installations,
          heatingEfficiencyCOP: product.certifiedCOP || 0
        }
      }));
    } else if ('efficiencyPct' in product) {
      setDossier((prev) => ({
        ...prev,
        installations: {
          ...prev.installations,
          wtwEfficiencyPct: product.efficiencyPct ? Math.round(product.efficiencyPct) : 0
        }
      }));
    } else {
      setDossier((prev) => ({
        ...prev,
        envelope: prev.envelope.map((el) => {
          if (el.id === idToApply) {
            return {
              ...el,
              qualityStatement: true,
              bcrgCode: product.code,
              rc: 'certifiedRc' in product ? product.certifiedRc : el.rc,
              uValue: 'certifiedU' in product ? product.certifiedU : el.uValue,
              insulationType: product.productName
            };
          }
          return el;
        })
      }));
    }
    setHasUnsavedChanges(true);
  };

  // Optimization simulator actions from Overview
  const handleApplyOptimization = (type: string) => {
    if (type === 'pv') {
      setDossier((prev) => ({
        ...prev,
        installations: {
          ...prev.installations,
          solarPvPanelsCount: prev.installations.solarPvPanelsCount + 4
        }
      }));
    } else if (type === 'glass') {
      setDossier((prev) => ({
        ...prev,
        envelope: prev.envelope.map((el) =>
          el.type === 'raam'
            ? { ...el, uValue: 0.7, glazingType: 'HR+++ Triple', qualityStatement: true }
            : el
        )
      }));
    } else if (type === 'scop') {
      setDossier((prev) => ({
        ...prev,
        installations: {
          ...prev.installations,
          heatingEfficiencyCOP: 4.8
        }
      }));
    }
    setHasUnsavedChanges(true);
  };

  const unresolvedValidationCount = (dossier.validationRules || []).filter(
    (r) => !r.isResolved && (r.severity === 'error' || r.severity === 'warning')
  ).length;

  return (
    <div className="invoersheet-v2 h-full bg-surface text-on-surface flex flex-col">



      <div className="pt-4 px-4 md:px-6 pb-2 border-b border-outline-variant/10 shrink-0 bg-surface z-20">
        {/* NTA 8800 Chapter Navigation Bar */}
        <ChapterNav
          activeChapter={activeChapter}
          onSelectChapter={handleSelectChapter}
          facadeCount={dossier.facadesData?.length || 4}
          spacesCount={8}
          unresolvedValidationCount={unresolvedValidationCount}
        />
      </div>

      {/* Main Workspace Canvas */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* Active Chapter View */}
        <div 
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className={`flex-1 p-4 md:p-6 pt-4 pb-28 overflow-y-auto ${isSplitView ? 'lg:max-w-[55%]' : 'w-full'}`}
        >
          <div className="mt-2">
          {activeChapter === 'visuals' && (
            <VisualsHouseInfo
              dossier={dossier}
              inspectionData={inspectionData}
              onNavigateToChapter={handleSelectChapter}
              onSaveStreetviewUrl={(url) => {
                handleUpdateDossierField('streetviewUrl', url);
                setDossier(prev => ({
                  ...prev,
                  streetviewUrl: url,
                  bag: {
                    ...prev.bag,
                    streetviewUrl: url
                  }
                }));
                const auditKey = inspectionData?.id || inspectionData?.clientId || dossier.bag?.address || 'default';
                try {
                  localStorage.setItem(`streetview_url_${auditKey}`, url);
                  if (dossier.bag?.address) {
                    localStorage.setItem(`streetview_url_${dossier.bag.address.toLowerCase().trim()}`, url);
                  }
                } catch (e) {}
              }}
              onUpdateFloorPlans={(files) => {
                setDossier(prev => {
                  const updated = { ...prev, floorplans: files };
                  persistDossierLocal(updated);
                  return updated;
                });
              }}
            />
          )}

          {(activeChapter === 'dossier' || activeChapter === 'identification') && (
            <DossierOverview
              dossier={dossier}
              calcResult={calcResult}
              onNavigateToChapter={handleSelectChapter}
              onApplyOptimization={handleApplyOptimization}
              onUpdateBag={handleUpdateBag}
              onUpdateBewoner={handleUpdateBewoner}
              onUpdateInspector={handleUpdateInspector}
              onUpdateDossierField={handleUpdateDossierField}
              onUpdateGeneralDetails={handleUpdateGeneralDetails}
              onUpdateTechnicalDetails={handleUpdateTechnicalDetails}
              onUpdateCalcOverride={(field, value) => {
                setCalcOverrides(prev => {
                  const updated = { ...prev, [field]: value };
                  if (onGlobalDataChange) {
                    onGlobalDataChange(`calcOverrides.${field}`, value);
                  }
                  try {
                    const cid = inspectionData?.clientId || inspectionData?.id || 'default';
                    localStorage.setItem(`invoersheet_v2_calcoverrides_${cid}`, JSON.stringify(updated));
                  } catch (e) {}
                  return updated;
                });
                setHasUnsavedChanges(true);
              }}
              flags={flags}
              onUpdateFlag={handleUpdateFlag}
              fieldRoles={fieldRoles}
              onUpdateFieldRole={handleUpdateFieldRole}
              onAutoInspectField={handleAutoInspectField}
            />
          )}

          {activeChapter === 'envelope' && (
            <ThermalEnvelope
              envelope={dossier.envelope}
              facadesData={dossier.facadesData}
              onUpdateEnvelope={handleUpdateEnvelope}
              onUpdateFacadesData={handleUpdateFacadesData}
              onOpenBcrgForElement={handleOpenBcrgForElement}
              selectedElementId={selectedElementId}
              onSelectElement={setSelectedElementId}
              onNavigateToChapter={handleSelectChapter}
              projectAddress={`${dossier.bag.address || ''}, ${dossier.bag.city || ''}`.trim().replace(/^,|,$/g, '')}
              projectNumber={dossier.dossierNumber}
              flags={flags}
              onUpdateFlag={handleUpdateFlag}
              fieldRoles={fieldRoles}
              onUpdateFieldRole={handleUpdateFieldRole}
              onAutoInspectField={handleAutoInspectField}
            />
          )}

          {activeChapter === 'installations' && (
            <Installations
              installations={dossier.installations}
              facadesData={dossier.facadesData}
              interiorSpacesData={dossier.interiorSpacesData}
              onUpdateInstallations={handleUpdateInstallations}
              onUpdateInteriorSpacesData={handleUpdateInteriorSpacesData}
              usableAreaAg={dossier.bag.usableAreaAg}
              onNavigateToChapter={handleSelectChapter}
              onUpdateSpacesCount={setSpacesCount}
              flags={flags}
              onUpdateFlag={handleUpdateFlag}
              fieldRoles={fieldRoles}
              onUpdateFieldRole={handleUpdateFieldRole}
              onAutoInspectField={handleAutoInspectField}
            />
          )}


          </div>
        </div>

        {/* Global Next Chapter Button - Hidden on Desktop */}
        {nextChapter && (
          <div className="fixed bottom-6 md:bottom-8 right-6 md:right-8 z-40 pointer-events-auto lg:hidden">
            <button
              onClick={() => {
                handleSelectChapter(nextChapter);
                scrollToTop();
              }}
              className="bg-[#162920] text-white px-5 md:px-8 py-2.5 md:py-3.5 rounded-full uppercase font-bold text-[10px] md:text-xs tracking-widest flex items-center space-x-2 shadow-[0_10px_25px_rgba(0,0,0,0.3)] hover:bg-[#1a3126] hover:shadow-[0_15px_35px_rgba(0,0,0,0.4)] transition-all duration-300 transform hover:-translate-y-0.5 whitespace-nowrap"
            >
              <span>{getNextChapterLabel(nextChapter)}</span>
              <ArrowRight className="w-4 h-4 md:w-5 md:h-5 ml-1.5 md:ml-2" />
            </button>
          </div>
        )}

        {/* Scroll to Top Button */}
        {showScrollTop && (
          <button
            onClick={scrollToTop}
            className="fixed bottom-20 right-6 md:bottom-24 md:right-8 lg:bottom-8 z-50 bg-[#162920] hover:bg-[#1a3126] text-white p-3.5 rounded-full shadow-xl transition-all duration-300 transform hover:scale-110 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-[#162920] focus:ring-offset-2"
            aria-label="Scroll to top"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
        )}

        {/* Persistent Split-Screen CAD & Inspection Photos Viewer (when split view is toggled) */}
        {isSplitView && (
          <aside className="hidden lg:block lg:w-[45%] h-[calc(100vh-140px)] sticky top-[140px] shadow-lg">
            <InteractiveDrawingViewer
              drawings={dossier.drawings || []}
              activeDrawingId={activeDrawingId}
              onSelectDrawing={setActiveDrawingId}
              selectedElementId={selectedElementId}
              onSelectElement={setSelectedElementId}
              onAddPin={handleAddDrawingPin}
            />
          </aside>
        )}
      </main>

      {/* BCRG Modal */}
      <BcrgLookupModal
        isOpen={isBcrgOpen}
        onClose={() => setIsBcrgOpen(false)}
        targetElementId={bcrgTargetElementId}
        onApplyBcrgProduct={handleApplyBcrgProduct}
      />

      {/* Official RVO Energielabel Certificate Modal */}
      <OfficialLabelModal
        isOpen={isCertificateModalOpen}
        onClose={() => setIsCertificateModalOpen(false)}
        dossier={dossier}
        calcResult={calcResult}
      />
    </div>
  );
}

