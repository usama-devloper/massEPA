// src/App.tsx
import { useState, useEffect, useMemo, useRef } from 'react';
import { Step, UserRole, type FormData } from './types';
import { loadAppSnapshot, saveAppSnapshot, createDefaultSnapshot, type AppSnapshotV1 } from './storage/appSnapshot';
import { resetFilledUserData } from './storage/resetUserData';
import { loadBuildingAnswersDoc, mergeBuildingAnswersDoc, normalizeAddressKey } from './storage/buildingAnswers';
import { mergeAlgemeenInStorage } from './storage/algemeenData';
import { idbPut } from './storage/idbKv';
import { getDevTestUserByEmail } from './data/devTestUsers';
import { LoginPage } from './pages/LoginPage';
import { RegistrationPage } from './pages/RegistrationPage';
import { OtpPage } from './pages/OtpPage';
import { SetPasswordPage } from './pages/SetPasswordPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { UserProfilePage } from './pages/UserProfilePage';
import { HomePage } from './pages/HomePage';
import { DashboardPage } from './pages/DashboardPage';
import Algemeen from './pages/AlgemeenPage';
import { HouseDesignPage } from './pages/HouseDesignPage';
import { InsulationDetailsPage } from './pages/InsulationDetailsPage';
import { InstallatiePage } from './pages/InstallatiePage';
import { KozijnGlasPage } from './pages/KozijnGlasPage';
import { PhotoCapturePage } from './pages/PhotoCapturePage';
import { FinalReviewPage } from './pages/FinalReviewPage';
import { CompletePage } from './pages/CompletePage';
import { SettingsPage } from './pages/SettingsPage';
import { ClientsPage } from './pages/ClientsPage';
import BackOfficePortal from './pages/backoffice/BackOfficePortal';
import { apiRequest, getAuthToken, setAuthToken } from './services/api';
import { syncLocalDataToServer } from './utils/photoApiSync';
import { parseProfileAddress } from './utils/profileAddress';


function App() {
  const [idbReady, setIdbReady] = useState(false);
  const [currentStep, setCurrentStep] = useState<Step>(Step.LOGIN);
  const [selectedRole, setSelectedRole] = useState<UserRole>(UserRole.CLIENT);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState('');
  const [lastLoginEmail, setLastLoginEmail] = useState('');

  // Global event listeners to prevent negative values in number inputs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'number') {
        if (e.key === '-' || e.key === 'e' || e.key === '+' || e.key === 'E') {
          e.preventDefault();
        }
      }
    };
    
    const handleInput = (e: Event) => {
      const target = e.target as HTMLInputElement;
      if (target && target.tagName === 'INPUT' && target.type === 'number') {
        if (target.value && parseFloat(target.value) < 0) {
          target.value = '0';
        }
      }
    };

    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLInputElement;
      if (target && target.tagName === 'INPUT' && target.type === 'number') {
        const text = e.clipboardData?.getData('text') || '';
        if (text.includes('-') || text.includes('e') || text.includes('+') || text.includes('E')) {
          e.preventDefault();
          // Filter out disallowed characters and paste positive value
          const cleanedText = text.replace(/[^0-9.]/g, '');
          if (cleanedText) {
            target.value = cleanedText;
            target.dispatchEvent(new Event('input', { bubbles: true }));
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('input', handleInput, true);
    window.addEventListener('paste', handlePaste, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('input', handleInput, true);
      window.removeEventListener('paste', handlePaste, true);
    };
  }, []);

  // Form Data State
  const [formData, setFormData] = useState<FormData>({
    fullName: '',
    phoneNumber: '',
    email: '',
    address: '',
    straatnaam: '',
    houseNumber: '',
    toev: '',
    postcode: '',
    woonplaats: '',
  });

  // Dashboard specific states
  const [renovationStatus, setRenovationStatus] = useState('Nee');
  const [renovationYear, setRenovationYear] = useState('');
  const [bouwjaar, setBouwjaar] = useState('');
  const [streetviewUrl, setStreetviewUrl] = useState('');
  const [floorArea, setFloorArea] = useState('');
  const [vloerenType, setVloerenType] = useState('Licht');
  const [wandenType, setWandenType] = useState('Licht');
  const [gboT, setGboT] = useState('');
  const [leidingdoorvoeren, setLeidingdoorvoeren] = useState('');
  const [avr, setAvr] = useState('');
  const [buurt, setBuurt] = useState('');
  const [wijk, setWijk] = useState('');
  const [gemeente, setGemeente] = useState('');
  const [gebouwhoogte, setGebouwhoogte] = useState('');
  const [hasFloorPlans, setHasFloorPlans] = useState<boolean | null>(true);

  const hydrateSeq = useRef(0);
  const isHydratedRef = useRef(false);

  // Keep floorArea and gboT in sync
  useEffect(() => {
    if (gboT && gboT !== floorArea) {
      setFloorArea(gboT);
    }
  }, [gboT, floorArea]);

  useEffect(() => {
    if (floorArea && floorArea !== gboT) {
      setGboT(floorArea);
    }
  }, [floorArea, gboT]);

  useEffect(() => {
    let cancelled = false;
    loadAppSnapshot()
      .then(async (snap) => {
        if (cancelled) return;
        
        let sessionLoggedIn = snap.session.isLoggedIn;
        let sessionUser = snap.session.loggedInUser;
        let sessionRole = snap.session.selectedRole;
        let profileData = snap.profile;

        const token = getAuthToken();
        if (token) {
          try {
            // Verify and refresh profile from backend
            const profile = await apiRequest('/api/auth/profile', { method: 'GET' });
            sessionLoggedIn = true;
            sessionUser = profile.full_name || profile.email || 'User';
            
            let mappedRole = UserRole.CLIENT;
            const backendRole = profile.role;
            if (backendRole === 'BID_INTERN') mappedRole = UserRole.BID_INTERN;
            else if (backendRole === 'BACK_OFFICE' || backendRole === 'ADMIN') mappedRole = UserRole.BACK_OFFICE;
            else if (backendRole === 'INSPECTOR') mappedRole = UserRole.INSPECTOR;
            sessionRole = mappedRole;

            localStorage.setItem('auth_role', mappedRole);
            localStorage.setItem('user_name', sessionUser);
            localStorage.setItem('user_email', profile.email || '');

            profileData = {
              ...snap.profile,
              fullName: profile.full_name || '',
              phoneNumber: profile.phone_number || '',
              email: profile.email || '',
              profilePhoto: profile.profile_picture || undefined,
              address: profile.address || '',
              straatnaam: profile.straatnaam || '',
              houseNumber: profile.house_number || '',
              toev: profile.toev || '',
              postcode: profile.postcode || '',
              woonplaats: profile.woonplaats || '',
            };

            // If the user has CLIENT role, load their building details from their active audit
            if (mappedRole === UserRole.CLIENT) {
              try {
                const audits = await apiRequest('/api/audits', { method: 'GET' });
                if (Array.isArray(audits) && audits.length > 0) {
                  const activeAudit = audits[0];
                  const fullAudit = await apiRequest(`/api/audits/${activeAudit.id}`, { method: 'GET' });
                  const bd = fullAudit.building_details || {};
                  
                  snap.building.renovationStatus = bd.renovation_status || 'Nee';
                  snap.building.renovationYear = bd.renovation_year || '';
                  snap.building.bouwjaar = bd.bouwjaar || '';
                  if (bd.adres) {
                    profileData.address = bd.adres;
                  }
                  
                  if (profileData.address && (!profileData.houseNumber || profileData.houseNumber === '-')) {
                    const parsedAddr = parseProfileAddress(profileData.address);
                    if (parsedAddr.houseNumber) {
                      profileData.straatnaam = parsedAddr.straatnaam;
                      profileData.houseNumber = parsedAddr.houseNumber;
                      profileData.toev = parsedAddr.toev;
                      profileData.postcode = parsedAddr.postcode;
                      profileData.woonplaats = parsedAddr.woonplaats;
                    }
                  }
                  if (bd.gbo_ts) {
                    try {
                      const parsed = JSON.parse(bd.gbo_ts);
                      if (Array.isArray(parsed) && parsed.length > 0) {
                        snap.building.gboT = parsed[0];
                        snap.building.floorArea = parsed[0];
                      }
                    } catch {}
                  }
                  snap.building.leidingdoorvoeren = bd.leitungdoorvoeren || '';
                  snap.building.avr = bd.aantal_avr ? String(bd.aantal_avr) : '';
                  snap.building.wijk = bd.wijk || '';
                  snap.building.buurt = bd.wijk || '';
                  snap.building.gemeente = bd.gemeent || '';
                  snap.building.gebouwhoogte = bd.gebouwhoogte || '';
                  snap.building.hasFloorPlans = bd.has_floor_plans === 'Ja';
                  snap.building.vloerenType = bd.vloeren_type || 'Licht';
                  snap.building.wandenType = bd.wanden_type || 'Licht';
                  isHydratedRef.current = true;

                  // Sync localStorage for AlgemeenPage.tsx
                  localStorage.setItem('algemeenData', JSON.stringify({
                    buildingType: bd.gebouwtype || 'Eengezinswoning',
                    position: bd.ligging || 'Vrijstaand',
                    location: bd.daktype || 'Hellend Dak',
                    numberOfFloors: bd.number_of_floors || null,
                    city: bd.plaats || '',
                    hasKelder: bd.basement === 'Ja',
                    hasKruipruimte: bd.crawling_space === 'Ja',
                    whichFloor: bd.start_floor !== null ? (bd.start_floor === 0 ? 'Begane grond' : `${bd.start_floor}e verdieping`) : null,
                    hasFloorPlans: bd.has_floor_plans === 'Ja',
                    renovationStatus: bd.renovation_status || 'Nee',
                    renovationYear: bd.renovation_year || '',
                    bouwjaar: bd.bouwjaar || '',
                    floorArea: bd.gbo_ts ? JSON.parse(bd.gbo_ts)[0] || '' : '',
                    buurt: bd.wijk || '',
                    wijk: bd.wijk || '',
                    gemeente: bd.gemeent || '',
                    gebouwhoogte: bd.gebouwhoogte || '',
                  }));

                  // Hydrate house design room selections
                  if (Array.isArray(fullAudit.rooms)) {
                    const selRooms: Record<string, string[]> = {};
                    const custRooms: Record<string, string[]> = {};
                    const selCustRooms: Record<string, string[]> = {};
                    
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

                    const bdOwner = fullAudit.building_details_owner || {};
                    let startFloorKeyStr = 'BG';
                    if (bdOwner.start_floor === -1) startFloorKeyStr = 'kelder';
                    else if (bdOwner.start_floor > 0) startFloorKeyStr = `${bdOwner.start_floor}e`;

                    localStorage.setItem('houseDesignPageMeta', JSON.stringify({
                      selectedRooms: selRooms,
                      customRooms: custRooms,
                      selectedCustomRooms: selCustRooms,
                      suppressedStandardRooms: {},
                      startFloorKey: startFloorKeyStr
                    }));

                    if (bd.floor_plan_filename) {
                      const fileUrl = `http://3.11.48.89:8000/api/audits/${activeAudit.id}/building-details/owner/file`;
                      await idbPut('massEPA_upload_files_v1', [{
                        url: fileUrl,
                        type: 'image/png',
                        name: bd.floor_plan_filename,
                        size: bd.floor_plan_size || '1.0 MB'
                      }]);
                    }
                  }
                }
              } catch (auditErr) {
                console.error('Failed to load active audit for client:', auditErr);
              }
            }
          } catch (e) {
            console.error('Session restore failed:', e);
            setAuthToken(null);
            sessionLoggedIn = false;
            sessionUser = '';
            sessionRole = UserRole.CLIENT;
          }
        } else {
          sessionLoggedIn = false;
        }

        setFormData(profileData);
        setIsLoggedIn(sessionLoggedIn);
        setLoggedInUser(sessionUser);
        setCurrentStep(sessionLoggedIn ? snap.session.currentStep : Step.LOGIN);
        setSelectedRole(sessionRole);
        setLastLoginEmail(snap.lastLoginEmail);
        setRenovationStatus(snap.building.renovationStatus);
        setRenovationYear(snap.building.renovationYear);
        setBouwjaar(snap.building.bouwjaar);
        setFloorArea(snap.building.floorArea);
        setVloerenType(snap.building.vloerenType);
        setWandenType(snap.building.wandenType);
        setGboT(snap.building.gboT);
        setLeidingdoorvoeren(snap.building.leidingdoorvoeren);
        setAvr(snap.building.avr);
        setBuurt(snap.building.buurt);
        setWijk(snap.building.wijk);
        setGemeente(snap.building.gemeente);
        setGebouwhoogte(snap.building.gebouwhoogte);
        setHasFloorPlans(snap.building.hasFloorPlans);
      })
      .catch(() => {
        /* IndexedDB may be unavailable in private mode with quota errors */
      })
      .finally(() => {
        if (!cancelled) setIdbReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const updateFormData = (newData: FormData) => {
    setFormData(newData);
  };

  const idbSnapshot = useMemo((): AppSnapshotV1 => {
    return {
      v: 1,
      updatedAt: Date.now(),
      session: {
        isLoggedIn,
        loggedInUser,
        currentStep,
        selectedRole,
      },
      lastLoginEmail,
      profile: formData,
      building: {
        renovationStatus,
        renovationYear,
        bouwjaar,
        floorArea,
        vloerenType,
        wandenType,
        gboT,
        leidingdoorvoeren,
        avr,
        buurt,
        wijk,
        gemeente,
        gebouwhoogte,
        hasFloorPlans,
      },
    };
  }, [
    isLoggedIn,
    loggedInUser,
    currentStep,
    selectedRole,
    lastLoginEmail,
    formData,
    renovationStatus,
    renovationYear,
    bouwjaar,
    floorArea,
    vloerenType,
    wandenType,
    gboT,
    leidingdoorvoeren,
    avr,
    buurt,
    wijk,
    gemeente,
    gebouwhoogte,
    hasFloorPlans,
  ]);

  useEffect(() => {
    if (!idbReady) return;
    const t = window.setTimeout(() => {
      void saveAppSnapshot(idbSnapshot);
    }, 450);
    return () => window.clearTimeout(t);
  }, [idbReady, idbSnapshot]);

  // Synchronize resident building details changes back to the API
  useEffect(() => {
    if (!idbReady || !isLoggedIn || !isHydratedRef.current) return;
    
    // Only auto-save if client, or if inspector is actively editing a dossier (not on dashboard/profile)
    if (selectedRole === UserRole.INSPECTOR && 
        [Step.LOGIN, Step.DASHBOARD, Step.USER_PROFILE, Step.ROLE_SELECTION, Step.INFORMATION].includes(currentStep)) {
      return;
    }
    
    const syncBuildingToAPI = async () => {
      try {
        void syncLocalDataToServer();
        const audits = await apiRequest('/api/audits', { method: 'GET' });
        if (Array.isArray(audits) && audits.length > 0) {
          const activeAudit = audits[0];
          
          // Get current algemeenData from localStorage
          let localAlgemeen: any = {};
          try {
            const raw = localStorage.getItem('algemeenData');
            if (raw) localAlgemeen = JSON.parse(raw);
          } catch {}

          // Map start floor string to integer
          let startFloorVal: number | null = null;
          if (localAlgemeen.whichFloor) {
            if (localAlgemeen.whichFloor.includes('Begane')) startFloorVal = 0;
            else {
              const matched = localAlgemeen.whichFloor.match(/\d+/);
              if (matched) startFloorVal = parseInt(matched[0]);
            }
          }

          let houseDesignMeta: any = null;
          try {
            const rawMeta = localStorage.getItem('houseDesignPageMeta');
            if (rawMeta) houseDesignMeta = JSON.parse(rawMeta);
          } catch {}

          const payload: any = {
            building_details: {
              renovation_status: renovationStatus,
              renovation_year: renovationYear,
              bouwjaar: bouwjaar,
              gebouwhoogte: gebouwhoogte,
              wijk: wijk,
              gemeent: gemeente,
              has_floor_plans: hasFloorPlans ? 'Ja' : 'Nee',
              gebouwtype: localAlgemeen.buildingType || undefined,
              ligging: localAlgemeen.position || undefined,
              daktype: localAlgemeen.location || undefined,
              number_of_floors: localAlgemeen.numberOfFloors ? parseInt(localAlgemeen.numberOfFloors) : undefined,
              plaats: localAlgemeen.city || undefined,
              basement: localAlgemeen.hasKelder ? 'Ja' : 'Nee',
              streetview_url: streetviewUrl || undefined,
              crawling_space: localAlgemeen.hasKruipruimte ? 'Ja' : 'Nee',
              start_floor: startFloorVal,
              gbo_ts: JSON.stringify([gboT || floorArea])
            }
          };

          if (houseDesignMeta) {
            payload.house_design = {
              selectedRooms: houseDesignMeta.selectedRooms || {},
              customRooms: houseDesignMeta.customRooms || {},
              selectedCustomRooms: houseDesignMeta.selectedCustomRooms || {},
              suppressedStandardRooms: houseDesignMeta.suppressedStandardRooms || {}
            };
          }

          await apiRequest(`/api/audits/${activeAudit.id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
          });
        }
      } catch (err) {
        console.error('Failed to sync building details to API:', err);
      }
    };

    const t = setTimeout(syncBuildingToAPI, 1200); // debounce slightly
    return () => clearTimeout(t);
  }, [
    idbReady,
    isLoggedIn,
    renovationStatus,
    renovationYear,
    bouwjaar,
    gebouwhoogte,
    wijk,
    gemeente,
    hasFloorPlans,
    floorArea
  ]);

  /** Load shared building fields for this address (other users / incomplete flows). */
  useEffect(() => {
    if (!idbReady || !isLoggedIn) return;
    const raw = formData.address?.trim();
    if (!raw || raw.length < 6) return;

    // Check if the address has changed since the last load
    const lastAddr = localStorage.getItem('last_loaded_address') || '';
    if (lastAddr && lastAddr.toLowerCase().trim() !== raw.toLowerCase().trim()) {
      console.log('Address changed from', lastAddr, 'to', raw, '- resetting local data');
      void resetFilledUserData(lastAddr);
    }
    localStorage.setItem('last_loaded_address', raw);

    let cancelled = false;
    const seq = ++hydrateSeq.current;
    const t = window.setTimeout(async () => {
      if (cancelled || seq !== hydrateSeq.current) return;
      
      let doc: any = null;
      try {
        doc = await loadBuildingAnswersDoc(raw);
      } catch (idbErr) {
        console.warn('Failed to load building answers from IndexedDB on hydration:', idbErr);
      }
      
      if (cancelled || seq !== hydrateSeq.current) return;
      
      let bd: any = doc?.building || {};
        
        // Fetch latest building details from API if online
        try {
          const audits = await apiRequest('/api/audits', { method: 'GET' });
          if (Array.isArray(audits)) {
            const activeAudit = audits.find(a => 
              (a.client?.address?.toLowerCase().trim() === raw.toLowerCase().trim()) || 
              (a.building_details?.adres?.toLowerCase().trim() === raw.toLowerCase().trim())
            );
            if (activeAudit) {
              const fullAudit = await apiRequest(`/api/audits/${activeAudit.id}`, { method: 'GET' });
              if (fullAudit.building_details) {
                bd = fullAudit.building_details;
              }
            }
          }
        } catch (apiErr) {
          console.warn('Failed to fetch latest building details from API on hydration, using local cache:', apiErr);
        }

        setRenovationStatus(bd.renovation_status || bd.renovationStatus || 'Nee');
        setRenovationYear(bd.renovation_year || bd.renovationYear || '');
        setBouwjaar(bd.bouwjaar || bd.bouwjaar || '');
        setStreetviewUrl(bd.streetview_url || bd.streetviewUrl || '');
        
        const apiGbo = bd.gbo_ts ? (() => {
          try {
            const parsed = JSON.parse(bd.gbo_ts);
            return Array.isArray(parsed) && parsed.length > 0 ? parsed[0] : '';
          } catch {
            return bd.gbo_ts;
          }
        })() : '';
        const resolvedGbo = apiGbo || bd.floorArea || bd.gboT || '';
        setFloorArea(resolvedGbo);
        setGboT(resolvedGbo);
        
        setVloerenType(bd.vloeren_type || bd.vloerenType || 'Licht');
        setWandenType(bd.wanden_type || bd.wandenType || 'Licht');
        setLeidingdoorvoeren(bd.leitungdoorvoeren || bd.leidingdoorvoeren || '');
        setAvr(bd.aantal_avr ? String(bd.aantal_avr) : (bd.avr || ''));
        setBuurt(bd.wijk || bd.buurt || '');
        setWijk(bd.wijk || bd.wijk || '');
        setGemeente(bd.gemeent || bd.gemeente || '');
        setGebouwhoogte(bd.gebouwhoogte || bd.gebouwhoogte || '');
        setHasFloorPlans(bd.has_floor_plans === 'Ja' || bd.hasFloorPlans || false);
        isHydratedRef.current = true;
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [idbReady, isLoggedIn, formData.address]);

  /** Persist building + profile hint per address for collaboration / resume. */
  useEffect(() => {
    if (!idbReady || !isLoggedIn) return;
    const raw = formData.address?.trim();
    if (!raw || !normalizeAddressKey(raw)) return;

    const t = window.setTimeout(() => {
      void mergeBuildingAnswersDoc(raw, {
        building: idbSnapshot.building,
        profileHint: {
          fullName: formData.fullName,
          email: formData.email,
          phoneNumber: formData.phoneNumber,
        },
        lastEditedByEmail: formData.email || lastLoginEmail || 'unknown',
        lastEditedByName: loggedInUser || formData.fullName || 'User',
      });
    }, 900);
    return () => clearTimeout(t);
  }, [
    idbReady,
    isLoggedIn,
    formData.address,
    formData.fullName,
    formData.email,
    formData.phoneNumber,
    lastLoginEmail,
    loggedInUser,
    idbSnapshot.building,
  ]);

  // Login handler — real auth linking to FastAPI backend
  const handleLogin = async (email: string, password?: string) => {
    const trimmed = email.trim();
    setLastLoginEmail(trimmed);

    const formDataBody = new URLSearchParams();
    formDataBody.append('username', trimmed);
    formDataBody.append('password', password || '');

    const loginData = await apiRequest('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formDataBody.toString(),
    });

    // Save token
    setAuthToken(loginData.access_token);

    // Fetch full profile info
    const profile = await apiRequest('/api/auth/profile', { method: 'GET' });

    // Map backend role to UserRole enum
    let mappedRole = UserRole.CLIENT;
    const backendRole = loginData.role || profile.role;
    if (backendRole === 'BID_INTERN') mappedRole = UserRole.BID_INTERN;
    else if (backendRole === 'BACK_OFFICE' || backendRole === 'ADMIN') mappedRole = UserRole.BACK_OFFICE;
    else if (backendRole === 'INSPECTOR') mappedRole = UserRole.INSPECTOR;

    const displayName = profile.full_name || profile.email || 'User';
    localStorage.setItem('auth_role', mappedRole);
    localStorage.setItem('user_name', displayName);
    localStorage.setItem('user_email', profile.email || '');
    if (profile.profile_picture) {
      localStorage.setItem('user_avatar', profile.profile_picture);
    } else {
      localStorage.removeItem('user_avatar');
    }

    setSelectedRole(mappedRole);
    setLoggedInUser(displayName);
    setFormData({
      fullName: profile.full_name || '',
      phoneNumber: profile.phone_number || '',
      email: profile.email || '',
      address: profile.address || formData.address,
      straatnaam: profile.straatnaam || '',
      houseNumber: profile.house_number || '',
      toev: profile.toev || '',
      postcode: profile.postcode || '',
      woonplaats: profile.woonplaats || '',
      profilePhoto: profile.profile_picture || undefined,
      profileChangeRequest: profile.profile_change_request || '',
    });

    setIsLoggedIn(true);
    setCurrentStep(Step.HOME);
  };

  // User Profile handlers
  const handleUpdateUser = async (newData: FormData) => {
    const updated = await apiRequest('/api/auth/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: newData.email,
        full_name: newData.fullName,
        phone_number: newData.phoneNumber,
        profile_picture: newData.profilePhoto,
        straatnaam: newData.straatnaam,
        house_number: newData.houseNumber,
        toev: newData.toev,
        postcode: newData.postcode,
        woonplaats: newData.woonplaats,
        address: newData.address,
      }),
    });

    const mergedData = {
      ...newData,
      fullName: updated.full_name || '',
      phoneNumber: updated.phone_number || '',
      email: updated.email || '',
      address: updated.address || '',
      straatnaam: updated.straatnaam || '',
      houseNumber: updated.house_number || '',
      toev: updated.toev || '',
      postcode: updated.postcode || '',
      woonplaats: updated.woonplaats || '',
      profilePhoto: updated.profile_picture || undefined,
      profileChangeRequest: updated.profile_change_request || '',
    };
    updateFormData(mergedData);
    setLoggedInUser(mergedData.fullName || 'User');
  };

  const handleProfileContinue = () => {
    setCurrentStep(Step.HOME);
  };

  const handleLogout = () => {
    setAuthToken(null);
    localStorage.removeItem('auth_role');
    localStorage.removeItem('user_name');
    localStorage.removeItem('user_email');
    localStorage.removeItem('user_avatar');
    setIsLoggedIn(false);
    setLoggedInUser('');
    setSelectedRole(UserRole.CLIENT);
    setCurrentStep(Step.LOGIN);
  };

  const handleManageProfile = () => {
    setCurrentStep(Step.USER_PROFILE);
  };

  const handleResetUserData = async () => {
    await resetFilledUserData(formData.address);
    const defaults = createDefaultSnapshot().building;
    setRenovationStatus(defaults.renovationStatus);
    setRenovationYear(defaults.renovationYear);
    setBouwjaar(defaults.bouwjaar);
    setFloorArea(defaults.floorArea);
    setVloerenType(defaults.vloerenType);
    setWandenType(defaults.wandenType);
    setGboT(defaults.gboT);
    setLeidingdoorvoeren(defaults.leidingdoorvoeren);
    setAvr(defaults.avr);
    setBuurt(defaults.buurt);
    setWijk(defaults.wijk);
    setGemeente(defaults.gemeente);
    setGebouwhoogte(defaults.gebouwhoogte);
    setHasFloorPlans(defaults.hasFloorPlans);
    hydrateSeq.current += 1;
  };

  const handleOpenClientDossier = (profile: FormData, building: AppSnapshotV1['building']) => {
    isHydratedRef.current = false;
    // Switch context to the selected client (only building + address fields are loaded via App state).
    setFormData(profile);

    setRenovationStatus(building.renovationStatus);
    setRenovationYear(building.renovationYear);
    setBouwjaar(building.bouwjaar);
    setFloorArea(building.floorArea);
    setVloerenType(building.vloerenType);
    setWandenType(building.wandenType);
    setGboT(building.gboT);
    setLeidingdoorvoeren(building.leidingdoorvoeren);
    setAvr(building.avr);
    setBuurt(building.buurt);
    setWijk(building.wijk);
    setGemeente(building.gemeente);
    setGebouwhoogte(building.gebouwhoogte);
    setHasFloorPlans(building.hasFloorPlans);

    mergeAlgemeenInStorage({
      hasFloorPlans: building.hasFloorPlans,
      renovationStatus: building.renovationStatus,
      renovationYear: building.renovationYear,
      bouwjaar: building.bouwjaar,
      floorArea: building.floorArea,
      buurt: building.buurt,
      wijk: building.wijk,
      gemeente: building.gemeente,
      gebouwhoogte: building.gebouwhoogte,
    });

    setCurrentStep(Step.ALGEMEEN);
  };

  const handleRegister = () => {
    setCurrentStep(Step.OTP);
  };

  const handleOtpVerify = () => {
    setCurrentStep(Step.SET_PASSWORD);
  };

  const handlePasswordComplete = () => {
    setCurrentStep(Step.LOGIN);
  };

  const handleStepChange = (step: Step) => {
    setCurrentStep(step);
  };

  const handleLogoNavigation = () => {
    if (!isLoggedIn) {
      setCurrentStep(Step.LOGIN);
      return;
    }
    setCurrentStep(Step.HOME);
  };

  // Common props for app pages
  const appPageProps = {
    currentStep,
    setCurrentStep,
    onLogout: handleLogout,
    onManageProfile: handleManageProfile,
    onOpenSettings: () => setCurrentStep(Step.SETTINGS),
    userName: loggedInUser || formData.fullName || 'User',
    selectedRole,
    onLogoClick: handleLogoNavigation,
    profilePhoto: formData.profilePhoto,
    streetviewUrl,
    onSaveStreetviewUrl: setStreetviewUrl,
  };

  if (!idbReady) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center text-on-background text-sm font-medium">
        Loading…
      </div>
    );
  }

  // Render appropriate page based on currentStep or user role
  if (isLoggedIn && (selectedRole === UserRole.BACK_OFFICE || selectedRole === UserRole.INSPECTOR || selectedRole === UserRole.BID_INTERN)) {
    return (
      <BackOfficePortal 
        onLogout={handleLogout}
        userName={loggedInUser}
        userRole={selectedRole}
      />
    );
  }

  switch (currentStep) {
    case Step.LOGIN:
      return (
        <LoginPage
          initialEmail={lastLoginEmail}
          onLogin={handleLogin}
          onRegisterClick={() => setCurrentStep(Step.INFORMATION)}
          onForgotPasswordClick={() => setCurrentStep(Step.FORGOT_PASSWORD)}
          onLogoClick={handleLogoNavigation}
        />
      );
    
    case Step.INFORMATION:
      return (
        <RegistrationPage
          formData={formData}
          onFormDataChange={updateFormData}
          onRegister={handleRegister}
          onLoginClick={() => setCurrentStep(Step.LOGIN)}
          onLogoClick={handleLogoNavigation}
        />
      );
    
    case Step.OTP:
      return (
        <OtpPage
          onVerify={handleOtpVerify}
          phoneNumber={formData.phoneNumber}
          onLogoClick={handleLogoNavigation}
        />
      );
    
    case Step.SET_PASSWORD:
      return (
        <SetPasswordPage onComplete={handlePasswordComplete} onLogoClick={handleLogoNavigation} />
      );
    
    case Step.FORGOT_PASSWORD:
      return (
        <ForgotPasswordPage
          onBackToLogin={() => setCurrentStep(Step.LOGIN)}
          onLogoClick={handleLogoNavigation}
        />
      );
    
    case Step.USER_PROFILE:
      return (
        <UserProfilePage
          userData={formData}
          onUpdateUser={handleUpdateUser}
          onContinue={handleProfileContinue}
          onLogout={handleLogout}
          userName={loggedInUser || formData.fullName || 'User'}
          readOnly={selectedRole === UserRole.CLIENT}
          onOpenSettings={() => setCurrentStep(Step.SETTINGS)}
          onLogoClick={handleLogoNavigation}
        />
      );
    
    case Step.HOME:
      return (
        <HomePage
          {...appPageProps}
          formData={formData}
        />
      );

    case Step.DASHBOARD:
      return <DashboardPage {...appPageProps} />;
    
    case Step.ALGEMEEN:
      return (
        <Algemeen 
          {...appPageProps}
          formData={formData}
          selectedRole={selectedRole}
          setHasFloorPlans={setHasFloorPlans}
          setCurrentStepHandler={handleStepChange}
          renovationStatus={renovationStatus}
          setRenovationStatus={setRenovationStatus}
          renovationYear={renovationYear}
          setRenovationYear={setRenovationYear}
          bouwjaar={bouwjaar}
          setBouwjaar={setBouwjaar}
          floorArea={floorArea}
          setFloorArea={setFloorArea}
          buurt={buurt}
          setBuurt={setBuurt}
          wijk={wijk}
          setWijk={setWijk}
          gemeente={gemeente}
          setGemeente={setGemeente}
          gebouwhoogte={gebouwhoogte}
          setGebouwhoogte={setGebouwhoogte}
          hasFloorPlans={hasFloorPlans}
        />
      );
    
    case Step.UPLOAD:
      return (
        <HouseDesignPage
          {...appPageProps}
          hasFloorPlans={hasFloorPlans}
          selectedRole={selectedRole}
          vloerenType={vloerenType}
          setVloerenType={setVloerenType}
          wandenType={wandenType}
          setWandenType={setWandenType}
          gboT={gboT}
          setGboT={setGboT}
          leidingdoorvoeren={leidingdoorvoeren}
          setLeidingdoorvoeren={setLeidingdoorvoeren}
          avr={avr}
          setAvr={setAvr}
        />
      );
    
    case Step.INSULATION_DETAILS:
      return <InsulationDetailsPage {...appPageProps} selectedRole={selectedRole} />;
    
    case Step.INSTALLATIE:
      return <InstallatiePage {...appPageProps} selectedRole={selectedRole} />;
    
    case Step.KOZIJN_GLAS:
      return <KozijnGlasPage {...appPageProps} />;

    case Step.PHOTO_CAPTURE:
      return <PhotoCapturePage {...appPageProps} />;



    case Step.FINAL_REVIEW:
      return (
        <FinalReviewPage
          {...appPageProps}
          selectedRole={selectedRole}
          bouwjaar={bouwjaar}
          buurt={buurt}
          wijk={wijk}
          gemeente={gemeente}
          hasFloorPlans={hasFloorPlans}
          vloerenType={vloerenType}
          wandenType={wandenType}
          gboT={gboT}
          leidingdoorvoeren={leidingdoorvoeren}
          avr={avr}
        />
      );

    case Step.COMPLETE:
      return <CompletePage {...appPageProps} />;

    case Step.SETTINGS:
      return <SettingsPage {...appPageProps} onResetUserData={handleResetUserData} />;

    case Step.CLIENTS:
      if (selectedRole === UserRole.CLIENT) {
        return <DashboardPage {...appPageProps} />;
      }
      return (
        <ClientsPage
          currentStep={currentStep}
          setCurrentStep={setCurrentStep}
          onLogout={handleLogout}
          onManageProfile={handleManageProfile}
          onOpenSettings={() => setCurrentStep(Step.SETTINGS)}
          onLogoClick={handleLogoNavigation}
          userName={loggedInUser || formData.fullName || 'User'}
          selectedRole={selectedRole}
          editorEmail={lastLoginEmail || formData.email || loggedInUser || 'editor'}
          onOpenClientDossier={handleOpenClientDossier}
          profilePhoto={formData.profilePhoto}
        />
      );
    
    default:
      return (
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold">{currentStep}</h1>
            <p className="text-gray-500 mt-2">Page under construction</p>
            <button 
              onClick={() => setCurrentStep(Step.DASHBOARD)}
              className="mt-4 px-4 py-2 bg-primary text-white rounded-xl"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      );
  }
}

export default App;