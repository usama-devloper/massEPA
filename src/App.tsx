/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import { InspectionData, ViewType, User } from './types';
import LoginView from './views/LoginView';
import InventoryView from './views/InventoryView';
import AlgemeenView from './views/AlgemeenView';
import ConstructieView from './views/ConstructieView';
import InstallatieView from './views/InstallatieView';
import GeometryView from './views/GeometryView';
import BewonerView from './views/BewonerView';
import InspectorView from './views/InspectorView';
import BIDInternView from './views/BIDInternView';
import WoningDossierView from './views/WoningDossierView';
import KozijnView from './views/KozijnView';
import InvoersheetView from './views/InvoersheetView';
import UserManagementView from './views/UserManagementView';
import RoleManagementView from './views/RoleManagementView';
import ClientManagementView from './views/ClientManagementView';
import BuildingDetailsManagementView from './views/BuildingDetailsManagementView';
import { InstallationLibraryManagementView } from './views/InstallationLibraryManagementView';
import RoomManagementView from './views/RoomManagementView';
import PhotoManagementView from './views/PhotoManagementView';
import { userService } from './services/userService';
import { auditService } from './services/auditService';
import { LayoutDashboard, Save, Bell, User as UserIcon, Sparkles, LogOut, X, Check, Loader2, Flag } from 'lucide-react';
import AIAssist from './components/AIAssist';
import { Topbar } from './components/Topbar';
import { useLanguage } from './context/LanguageContext';

const INITIAL_DATA: InspectionData = {
  algemeen: {
    woning: {
      bouwfase: 'Bestaande bouw',
      opname: 'Basisopname',
      adres: 'Hoofdstraat 123',
      gebouwtype: 'Woonhuis',
      subtype: 'Eengezinswoning',
      ligging: 'Tussenwoning',
      daktype: 'Zadeldek',
      gebouwhoogte: '8.5',
      postcode: '1011 AB',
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
      persoon: 'J. de Vries',
      adres: 'Hoofdstraat 123',
      postcode: '1011 AB',
      plaats: 'Amsterdam',
      telefoon: '06-12345678',
      email: 'j.devries@email.com'
    },
    inspector: {
      adviseur: 'F. Inspector',
      adres: 'Keizersgracht 10',
      postcode: '1015 CJ',
      plaats: 'Amsterdam',
      telefoon: '020-9876543',
      email: 'f.inspector@ecoinspect.nl',
      certificaathouder: 'Sustainability Certs BV',
      gebruiker: 'admin_eco',
      opnamedatum: '2024-05-14',
      invoerdatum: '2024-05-14'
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
  constructies: [
    { id: 'c1', type: 'Gevel', naam: 'Gevel isolatiedikte onbekend (1992-2013, Rc = 2.50)', isolatie: 'Ja', dikte: 'Onbekend', bouwjaar: 'Van 1992 t/m 2013', rc: '2.5' },
    { id: 'c2', type: 'Vloer', naam: 'Vloer 250 mm isolatie (Rc = 5.71)', isolatie: 'Ja', dikte: '250', rc: '5.71' },
    { id: 'c3', type: 'Dak', naam: 'Dak hellend isolatiedikte onbekend (1992-2013, Rc = 2.50)', dakType: 'Hellend dak', isolatie: 'Ja', dikte: 'Onbekend', rc: '2.5' },
    { id: 'c4', type: 'Raam', naam: 'Raam HR++ glas (Hout, U = 1.80, g = 0.60)', kozijn: 'Hout', glas: 'HR++', area: '1.20', uGren: '1.8', g: '0.6' }
  ],
  kozijnen: [
    { id: 'k1', gevel: 'Achtergevel', naam: 'W1', width: '1.20', height: '1.50', area: '1.80', constructieId: 'c4' }
  ],
  verwarming: {
    systeem: 'HR-Combiketel',
    merk_type: 'Nefit Trendline HRC30',
    specs_bcrg: 'BCRG 2022.0911',
    type_opwekker: 'Gasgestookte ketel',
    type_toestel: 'Individueel',
    distributiemedium: 'Water',
    water_temp: '55°C / 45°C',
    afgiftesysteem: 'LT Radiatoren + Vloer',
    code: 'W-01-NEF-T',
    regeling: 'Weersafhankelijk'
  },
  ventilatie: {
    systeem: 'Mechanische afvoer',
    merk_type: 'Itho Daalderop CVE-S',
    specs_bcrg: 'BCRG 2023.0124',
    ventilatiesysteem: 'Type C.4a',
    subsysteem: 'Woonhuisventilator',
    luchtdichtheid: 'Klasse 2',
    ventilatoren: 'Gelijkstroom',
    type_ventilator: 'Centrifugaal',
    code: 'V-01-IDCVE'
  },
  tapwater: {
    systeem: 'Gecombineerd met CV',
    merk_type: 'Nefit Trendline (Interne)',
    specs_bcrg: '-',
    type_installatie: 'Individueel',
    type_opwekker: '-',
    type_toestel: '-',
    code: 'TW-01-COMBI',
    afgiftde_keuken: 'L <= 3m',
    afgifte_keuken: 'L <= 3m',
    afgifte_badkamer: 'L <= 1m',
    circulatieleiding: 'Niet aanwezig',
    dwtw: 'Niet aanwezig'
  },
  koeling: {
    systeem: 'Niet aanwezig',
    merk_type: '-',
    specs_bcrg: '-',
    type_installatie: '-',
    expansie: '-',
    code: '-',
    distributiemedium: '-',
    water_temp: '-',
    afgiftesysteem: '-',
    regeling: '-'
  },
  zonnepanelen: {
    systeem: 'PV-panelen',
    merk_type: 'JA Solar Mono',
    specs_bcrg: '-',
    aantal: '12 stuks',
    hellingshook: '35° (Zuid-West)',
    code: 'PV-01-JASOL',
    opp_per_panelen: '1.75 m²',
    wattpiekvermogen: '410 Wp / paneel',
    bouwintegratie: 'Op dakbedekking'
  }
};

export default function App() {
  const { t, locale } = useLanguage();
  const [currentView, setCurrentView] = useState<ViewType>('login');
  const [activeAuditId, setActiveAuditId] = useState<string | null>(() => {
    return localStorage.getItem('mepa_active_audit_id') || null;
  });
  const [data, setData] = useState<InspectionData>(() => {
    try {
      const stored = localStorage.getItem('mepa_inspection_data');
      return stored ? JSON.parse(stored) : INITIAL_DATA;
    } catch {
      return INITIAL_DATA;
    }
  });
  const [userProfile, setUserProfile] = useState<User | null>(null);
  const [resetToken, setResetToken] = useState<string | null>(null);


  useEffect(() => {
    if (activeAuditId) {
      localStorage.setItem('mepa_active_audit_id', activeAuditId);
    } else {
      localStorage.removeItem('mepa_active_audit_id');
    }
  }, [activeAuditId]);

  useEffect(() => {
    try {
      localStorage.setItem('mepa_inspection_data', JSON.stringify(data));
    } catch (e) {
      console.error('Failed to save inspection data to localStorage:', e);
    }
  }, [data]);

  const fetchUserProfile = async () => {
    try {
      const profile = await userService.getProfile();
      setUserProfile(profile);
      localStorage.setItem('user_email', profile.email);
      if (profile.full_name) {
        localStorage.setItem('user_name', profile.full_name);
      }
    } catch (error) {
      console.error("Failed to fetch user profile:", error);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get('token');
    if (tokenParam) {
      setResetToken(tokenParam);
      setCurrentView('login');
      // Clean up URL token parameter
      const newUrl = window.location.origin + window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
      return;
    }

    const token = localStorage.getItem('token');
    if (token) {
      setCurrentView('inventory');
      fetchUserProfile();
    } else {
      setCurrentView('login');
    }
  }, []);

  // Redirect to inventory if user role changes and they no longer have access to user-management or client-management
  useEffect(() => {
    if (!userProfile) return;
    const activeRole = userProfile.active_role || localStorage.getItem('user_role') || 'CLIENT';
    if (activeRole === 'BACK_OFFICE' && (currentView === 'user-management' || currentView === 'role-management')) {
      setCurrentView('inventory');
    } else if (activeRole !== 'BACK_OFFICE' && activeRole !== 'ADMIN' && (currentView === 'user-management' || currentView === 'role-management' || currentView === 'client-management')) {
      setCurrentView('inventory');
    }
  }, [userProfile, currentView]);

  // Sync inspector/bidIntern fields in the audit form with the logged-in user profile details
  useEffect(() => {
    if (!userProfile) return;
    
    setData(prev => {
      const updatedInspector = { ...prev.algemeen.inspector };
      const updatedBidIntern = { ...prev.algemeen.bidIntern };
      let changed = false;
      
      const rolesList = userProfile.role.split(',').map(r => r.trim()).filter(Boolean);
      if (rolesList.includes('INSPECTOR') || rolesList.includes('BACK_OFFICE') || rolesList.includes('ADMIN')) {
        if (updatedInspector.adviseur !== (userProfile.full_name || '') ||
            updatedInspector.email !== userProfile.email ||
            updatedInspector.telefoon !== (userProfile.phone_number || '') ||
            updatedInspector.gebruiker !== userProfile.email.split('@')[0]) {
          updatedInspector.adviseur = userProfile.full_name || '';
          updatedInspector.email = userProfile.email;
          updatedInspector.telefoon = userProfile.phone_number || '';
          updatedInspector.gebruiker = userProfile.email.split('@')[0];
          changed = true;
        }
      } else if (userProfile.role === 'BID_INTERN') {
        if (updatedBidIntern.fullName !== (userProfile.full_name || '') ||
            updatedBidIntern.email !== userProfile.email ||
            updatedBidIntern.phoneNumber !== (userProfile.phone_number || '') ||
            updatedBidIntern.contactAddress !== (userProfile.company_address || '')) {
          updatedBidIntern.fullName = userProfile.full_name || '';
          updatedBidIntern.email = userProfile.email;
          updatedBidIntern.phoneNumber = userProfile.phone_number || '';
          updatedBidIntern.contactAddress = userProfile.company_address || '';
          changed = true;
        }
      }
      
      if (changed) {
        return {
          ...prev,
          algemeen: {
            ...prev.algemeen,
            inspector: updatedInspector,
            bidIntern: updatedBidIntern
          }
        };
      }
      return prev;
    });
  }, [userProfile]);

  const handleLogout = () => {
    userService.logout();
    setUserProfile(null);
    setCurrentView('login');
    setData(INITIAL_DATA);
  };

  const handleDataChange = (path: string, value: string) => {
    const keys = path.split('.');
    const newData = { ...data };
    let current: any = newData;
    
    for (let i = 0; i < keys.length - 1; i++) {
      current = current[keys[i]];
    }
    
    current[keys[keys.length - 1]] = value;
    setData(newData);
  };

  const handleAddGboT = () => {
    setData((prev) => ({
      ...prev,
      algemeen: {
        ...prev.algemeen,
        technical: {
          ...prev.algemeen.technical,
          gboTs: [...prev.algemeen.technical.gboTs, '']
        }
      }
    }));
  };

  const handleDeleteGboT = (index: number) => {
    setData((prev) => ({
      ...prev,
      algemeen: {
        ...prev.algemeen,
        technical: {
          ...prev.algemeen.technical,
          gboTs: prev.algemeen.technical.gboTs.filter((_, i) => i !== index)
        }
      }
    }));
  };

  const handleConstructieChange = (constructies: any[]) => {
    setData((prev) => ({ ...prev, constructies }));
  };

  const handleKozijnChange = (kozijnen: any[]) => {
    setData((prev) => ({ ...prev, kozijnen }));
  };

  const handleBulkDataUpdate = (extractedData: Partial<InspectionData>) => {
    setData((prev) => {
      const merged = { ...prev };
      
      // Deep merge helper (simplified for this structure)
      if (extractedData.algemeen) {
        if (extractedData.algemeen.woning) {
          merged.algemeen.woning = { ...merged.algemeen.woning, ...extractedData.algemeen.woning };
        }
        if (extractedData.algemeen.bewoner) {
          merged.algemeen.bewoner = { ...merged.algemeen.bewoner, ...extractedData.algemeen.bewoner };
        }
        if (extractedData.algemeen.inspector) {
          merged.algemeen.inspector = { ...merged.algemeen.inspector, ...extractedData.algemeen.inspector };
        }
      }
      
      return merged;
    });
  };

  const renderView = () => {
    switch (currentView) {
      case 'login':
        return <LoginView onLoginSuccess={() => setCurrentView('inventory')} />;
      case 'inventory':
        return (
          <InventoryView 
            userProfile={userProfile}
            onStartAudit={async (id) => {
              try {
                const details = await auditService.getAuditDetails(id);
                setData(details);
                setActiveAuditId(id);
                setCurrentView('dashboard');
              } catch (err: any) {
                alert(err.message || 'Kon dossier details niet laden');
              }
            }}
          />
        );
      case 'algemeen':
        return <AlgemeenView data={data} onChange={handleDataChange} onAddGboT={handleAddGboT} onDeleteGboT={handleDeleteGboT} auditId={activeAuditId || undefined} />;
      case 'constructie':
        return <ConstructieView data={data} onChange={handleConstructieChange} />;
      case 'installatie':
        return <InstallatieView data={data} onChange={handleDataChange} />;
      case 'bewoner':
        return <BewonerView data={data} onChange={handleDataChange} />;
      case 'inspector':
        return <InspectorView data={data} onChange={handleDataChange} />;
      case 'bid-intern':
        return <BIDInternView data={data} onChange={handleDataChange} />;
      case 'woningdossier':
        return <WoningDossierView data={data} onChange={handleDataChange} onConstructieChange={handleConstructieChange} />;
      case 'invoersheet':
        return <InvoersheetView data={data} onChange={handleDataChange} onViewChange={setCurrentView} />;
      case 'geometry-kozijn':
        return <KozijnView data={data} onChange={handleKozijnChange} />;
      case 'geometry':
      case 'geometry-overstek':
      case 'geometry-bouwkundig':
      case 'bouwkundig-gevel':
      case 'bouwkundig-vloer':
      case 'bouwkundig-dak':
        let activeTab: 'overstek' | 'bouwkundig' | 'library' | 'bouwkundig-gevel' | 'bouwkundig-vloer' | 'bouwkundig-dak' = 'bouwkundig';
        if (currentView === 'geometry-overstek') activeTab = 'overstek';
        if (currentView === 'geometry-bouwkundig') activeTab = 'bouwkundig';
        if (currentView === 'bouwkundig-gevel') activeTab = 'bouwkundig-gevel';
        if (currentView === 'bouwkundig-vloer') activeTab = 'bouwkundig-vloer';
        if (currentView === 'bouwkundig-dak') activeTab = 'bouwkundig-dak';

        return <GeometryView 
          data={data} 
          onChange={handleDataChange} 
          onConstructieChange={handleConstructieChange} 
          onKozijnChange={handleKozijnChange}
          forcedTab={activeTab as any} 
          onTabChange={(tab: string) => {
            const viewMap: Record<string, ViewType> = {
              'overstek': 'geometry-overstek',
              'bouwkundig': 'geometry-bouwkundig',
              'bouwkundig-gevel': 'bouwkundig-gevel',
              'bouwkundig-vloer': 'bouwkundig-vloer',
              'bouwkundig-dak': 'bouwkundig-dak',
              'library': 'geometry'
            };
            setCurrentView(viewMap[tab]);
          }} 
        />;
      case 'dashboard':
        return (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white p-6 border border-gray-200 rounded-sm shadow-sm flex flex-col items-center">
                <div className="text-4xl font-bold text-[#039be5] mb-2">A++</div>
                <div className="text-xs text-gray-500 uppercase tracking-widest font-semibold">{t('dashboard.energyLabelPrelim')}</div>
              </div>
              <div className="bg-white p-6 border border-gray-200 rounded-sm shadow-sm flex flex-col items-center">
                <div className="text-4xl font-bold text-[#546e7a] mb-2">94.2</div>
                <div className="text-xs text-gray-500 uppercase tracking-widest font-semibold">{t('dashboard.kwhYear')}</div>
              </div>
              <div className="bg-white p-6 border border-gray-200 rounded-sm shadow-sm flex flex-col items-center">
                <div className="text-4xl font-bold text-green-600 mb-2">82%</div>
                <div className="text-xs text-gray-500 uppercase tracking-widest font-semibold">{t('dashboard.sustainabilityIndex')}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-4 border border-gray-200 rounded-sm">
                <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
                  <LayoutDashboard size={16} className="text-primary" />
                  {t('dashboard.recentFindings')}
                </h3>
                {(() => {
                  const fieldNames: Record<string, string> = {
                    adres: t('general.address') || 'Adres',
                    postcode: t('general.postcode') || 'Postcode',
                    plaats: t('general.city') || 'Plaats',
                    wijk: t('general.wijk') || 'Wijk',
                    neighborhood: t('general.neighborhood') || 'Buurt',
                    gemeent: t('general.gemeente') || 'Gemeente',
                    bouwjaar: t('general.bouwjaar') || 'Bouwjaar',
                    pand_id: t('general.pandId') || 'BAG Pand ID',
                    vbo_id: t('general.vboId') || 'BAG VBO ID',
                    bouwfase: t('general.bouwfase') || 'Bouwfase',
                    opname: t('general.opname') || 'Opname detail',
                    gebouwtype: t('general.gebouwtype') || 'Gebouwtype',
                    subtype: t('general.subtype') || 'Subtype',
                    daktype: t('general.daktype') || 'Daktype',
                    ligging: t('general.ligging') || 'Ligging',
                    gebouwhoogte: t('general.gebouwhoogte') || 'Gebouwhoogte',
                    renovation_status: t('general.renovationStatus') || 'Renovatie status',
                    renovation_year: t('general.renovationYear') || 'Renovatiejaar',
                    vloeren_type: t('general.vloerenType') || 'Vloer constructie type',
                    wanden_type: t('general.wandenType') || 'Wand constructie type',
                    leitungdoorvoeren: t('general.leidingdoorvoeren') || 'Leidingdoorvoeren',
                    aantal_avr: t('general.avr') || 'Aantal AVR',
                    start_floor: t('general.startFloor') || 'Start verdieping',
                    number_of_floors: t('general.numberOfFloors') || 'Aantal verdiepingen',
                    basement: t('general.basement') || 'Kelder',
                    crawling_space: t('general.crawlingSpace') || 'Kruipruimte',
                    has_floor_plans: t('general.hasFloorPlans') || 'Plattegronden aanwezig'
                  };

                  const getActiveFlags = () => {
                    const allFlags: { key: string; labelName: string; status: 'critical' | 'moderate' | 'confirmed' }[] = [];
                    
                    // 1. General/Woning flags
                    const flagsStr = data?.algemeen?.woning?.fieldFlags || data?.algemeen?.woning?.field_flags;
                    if (flagsStr) {
                      try {
                        const parsed = typeof flagsStr === 'string' ? JSON.parse(flagsStr) : flagsStr;
                        Object.entries(parsed).forEach(([key, val]) => {
                          const normalizedKey = key.replace(/[A-Z]/g, letter => "_" + letter.toLowerCase());
                          const labelName = fieldNames[normalizedKey] || fieldNames[key] || key;
                          allFlags.push({ key: `general-${key}`, labelName, status: val as any });
                        });
                      } catch {}
                    }

                    // 2. Constructie flags
                    const constructies = data.constructies || [];
                    constructies.forEach(c => {
                      if (c.fieldFlags) {
                        try {
                          const parsed = typeof c.fieldFlags === 'string' ? JSON.parse(c.fieldFlags) : c.fieldFlags;
                          Object.entries(parsed).forEach(([key, val]) => {
                            let labelName = `[${c.type}] ${c.naam} - ${key}`;
                            if (key === 'photo') {
                              labelName = `[Foto's] ${c.naam}`;
                            } else if (key === 'status') {
                              labelName = `[${c.type}] ${c.naam} - Status`;
                            }
                            allFlags.push({ key: `c-${c.id}-${key}`, labelName, status: val as any });
                          });
                        } catch {}
                      }
                    });

                    // 3. Kozijn flags
                    const kozijnen = data.kozijnen || [];
                    kozijnen.forEach(k => {
                      if (k.fieldFlags) {
                        try {
                          const parsed = typeof k.fieldFlags === 'string' ? JSON.parse(k.fieldFlags) : k.fieldFlags;
                          Object.entries(parsed).forEach(([key, val]) => {
                            let labelName = `[Kozijn] ${k.naam} - ${key}`;
                            if (key === 'status') {
                              labelName = `[Kozijn] ${k.naam} - Status`;
                            }
                            allFlags.push({ key: `k-${k.id}-${key}`, labelName, status: val as any });
                          });
                        } catch {}
                      }
                    });

                    return allFlags;
                  };

                  const activeFlags = getActiveFlags().sort((a, b) => {
                    const severity = { critical: 3, moderate: 2, confirmed: 1 };
                    return severity[b.status] - severity[a.status];
                  });

                  return (
                    <ul className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                      {activeFlags.length === 0 ? (
                        <li className="text-gray-400 text-xs text-center py-6">
                          {locale === 'en' ? "No active flags in this housing dossier" : "Geen actieve vlaggen in dit dossier"}
                        </li>
                      ) : (
                        activeFlags.map(item => {
                          let badgeClass = "bg-green-50 text-green-700 border border-green-100";
                          let badgeText = locale === 'en' ? "Confirmed" : "Bevestigd";
                          if (item.status === 'critical') {
                            badgeClass = "bg-red-50 text-red-700 border border-red-100";
                            badgeText = locale === 'en' ? "Critical" : "Kritiek";
                          } else if (item.status === 'moderate') {
                            badgeClass = "bg-amber-50 text-amber-700 border border-amber-100";
                            badgeText = locale === 'en' ? "Moderate" : "Matig";
                          }
                          return (
                            <li key={item.key} className="flex items-center justify-between text-sm py-2 border-b border-gray-50">
                              <span className="text-gray-700 font-medium text-xs">{item.labelName}</span>
                              <span className={`px-2 py-0.5 text-[10px] font-bold rounded-sm ${badgeClass}`}>
                                {badgeText}
                              </span>
                            </li>
                          );
                        })
                      )}
                    </ul>
                  );
                })()}
              </div>

              <div className="bg-white p-4 border border-gray-200 rounded-sm">
                <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
                  <Save size={16} className="text-primary" />
                  {t('dashboard.inspectionStatus')}
                </h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-gray-500 mb-1 uppercase">
                      <span>{t('dashboard.algemeenCompletion')}</span>
                      <span>100%</span>
                    </div>
                    <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-green-500 w-full" />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] font-bold text-gray-500 mb-1 uppercase">
                      <span>{t('dashboard.technicalSpecs')}</span>
                      <span>45%</span>
                    </div>
                    <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full bg-primary w-[45%]" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      case 'user-management':
        if (localStorage.getItem('user_role') !== 'ADMIN') {
          return (
            <div className="p-8 text-center bg-white border border-red-200 rounded-lg shadow-sm">
              <h2 className="text-lg font-bold text-red-600 mb-2">{t('userManagement.accessDenied')}</h2>
              <p className="text-sm text-gray-500">{t('userManagement.accessDeniedDesc')}</p>
            </div>
          );
        }
        return <UserManagementView />;
      case 'role-management':
        if (localStorage.getItem('user_role') !== 'ADMIN') {
          return (
            <div className="p-8 text-center bg-white border border-red-200 rounded-lg shadow-sm">
              <h2 className="text-lg font-bold text-red-600 mb-2">{t('userManagement.accessDenied')}</h2>
              <p className="text-sm text-gray-500">{t('userManagement.accessDeniedDesc')}</p>
            </div>
          );
        }
        return <RoleManagementView />;
      case 'client-management':
        const currentRole = localStorage.getItem('user_role');
        if (currentRole !== 'BACK_OFFICE' && currentRole !== 'ADMIN') {
          return (
            <div className="p-8 text-center bg-white border border-red-200 rounded-lg shadow-sm">
              <h2 className="text-lg font-bold text-red-600 mb-2">{t('userManagement.accessDenied')}</h2>
              <p className="text-sm text-gray-500">{t('userManagement.accessDeniedDesc')}</p>
            </div>
          );
        }
        return <ClientManagementView />;
      case 'building-details-management':
        const bdRole = localStorage.getItem('user_role');
        if (bdRole !== 'BACK_OFFICE' && bdRole !== 'ADMIN') {
          return (
            <div className="p-8 text-center bg-white border border-red-200 rounded-lg shadow-sm">
              <h2 className="text-lg font-bold text-red-600 mb-2">{t('userManagement.accessDenied')}</h2>
              <p className="text-sm text-gray-500">{t('userManagement.accessDeniedDesc')}</p>
            </div>
          );
        }
        return (
          <BuildingDetailsManagementView 
            onStartAudit={async (id) => {
              try {
                const details = await auditService.getAuditDetails(id);
                setData(details);
                setActiveAuditId(id);
                setCurrentView('algemeen');
              } catch (err: any) {
                alert(err.message || 'Kon dossier details niet laden');
              }
            }}
          />
        );
      case 'installation-library-management':
        const ilmRole = localStorage.getItem('user_role');
        if (ilmRole !== 'BACK_OFFICE' && ilmRole !== 'ADMIN') {
          return (
            <div className="p-8 text-center bg-white border border-red-200 rounded-lg shadow-sm">
              <h2 className="text-lg font-bold text-[#b71c1c] mb-2">{t('userManagement.accessDenied') || 'Toegang Geweigerd'}</h2>
              <p className="text-sm text-gray-500">{t('userManagement.accessDeniedDesc') || 'Je hebt geen rechten om deze pagina te bekijken.'}</p>
            </div>
          );
        }
        return <InstallationLibraryManagementView />;
      case 'room-management':
        const rmRole = localStorage.getItem('user_role');
        if (rmRole !== 'BACK_OFFICE' && rmRole !== 'ADMIN') {
          return (
            <div className="p-8 text-center bg-white border border-red-200 rounded-lg shadow-sm">
              <h2 className="text-lg font-bold text-[#b71c1c] mb-2">{t('userManagement.accessDenied') || 'Toegang Geweigerd'}</h2>
              <p className="text-sm text-gray-500">{t('userManagement.accessDeniedDesc') || 'Je hebt geen rechten om deze pagina te bekijken.'}</p>
            </div>
          );
        }
        return <RoomManagementView />;
      case 'photo-management':
        const pmRole = localStorage.getItem('user_role');
        if (pmRole !== 'BACK_OFFICE' && pmRole !== 'ADMIN') {
          return (
            <div className="p-8 text-center bg-white border border-red-200 rounded-lg shadow-sm">
              <h2 className="text-lg font-bold text-[#b71c1c] mb-2">{t('userManagement.accessDenied') || 'Toegang Geweigerd'}</h2>
              <p className="text-sm text-gray-500">{t('userManagement.accessDeniedDesc') || 'Je hebt geen rechten om deze pagina te bekijken.'}</p>
            </div>
          );
        }
        return <PhotoManagementView />;
      default:
        return (
          <div className="p-8 text-center bg-gray-50 border border-dashed border-gray-300 rounded-lg">
            <h2 className="text-lg font-medium text-gray-400">View "{currentView}" is under construction.</h2>
          </div>
        );
    }
  };

  if (currentView === 'login') {
    return <LoginView resetToken={resetToken} onLoginSuccess={() => { 
      setResetToken(null);
      setCurrentView('inventory'); 
      fetchUserProfile(); 
      try {
        const stored = localStorage.getItem('mepa_inspection_data');
        if (stored) {
          setData(JSON.parse(stored));
        }
      } catch (e) {
        console.error('Failed to restore inspection data on login:', e);
      }
    }} />;
  }

  const handleSaveDossier = async () => {
    if (!activeAuditId) return;
    await auditService.saveAuditDetails(activeAuditId, data);
  };

  const activeRole = userProfile?.active_role || localStorage.getItem('user_role') || 'CLIENT';

  return (
    <div className="flex h-screen overflow-hidden bg-surface relative">
      <Sidebar 
        currentView={currentView} 
        onViewChange={setCurrentView} 
        userRole={activeRole}
      />
      
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Top Header */}
        <Topbar 
          currentView={currentView}
          projectAddress={data.algemeen.woning.adres}
          projectCity={data.algemeen.woning.plaats}
          userProfile={userProfile}
          setUserProfile={setUserProfile}
          onLogout={handleLogout}
          onDataExtracted={handleBulkDataUpdate}
          onSave={handleSaveDossier}
        />

        {/* Main Content Area */}
        <main className={`flex-1 overflow-y-auto ${currentView === 'geometry' ? 'p-3' : 'p-6'} bg-[#f5f7f9]`}>
          <div className={`${currentView === 'geometry' ? 'w-full' : 'max-w-screen-xl mx-auto'}`}>
            {renderView()}
          </div>
        </main>
      </div>
    </div>
  );
}
