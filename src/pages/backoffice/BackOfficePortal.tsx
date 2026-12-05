import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';

import { BackOfficeSidebar, SidebarItem } from './BackOfficeSidebar';

import { TopBar } from '../../components/common/TopBar';

import { InspectionData, ViewType, User } from './backofficeTypes';

import { useLanguage } from '../../context/LanguageContext';

import { useTheme } from '../../context/ThemeContext';

import {

  Check, Languages, Palette, Camera, X, Loader2, Save,

  LayoutDashboard, Info, Ruler, Wrench, Triangle,

  ShieldCheck, Database, Layers, FileDigit, ClipboardList,

  User as UserIcon, Image, ChevronLeft, ChevronRight, ArrowLeft, ArrowRight, ArrowUp

} from 'lucide-react';

import { LOCALES, type Locale } from '../../i18n/types';

import { THEME_ORDER, THEME_PRESETS, type ThemeId } from '../../theme/themePresets';

import { loadClientsRegistry } from '../../storage/clientsRegistry';

import { idbPut } from '../../storage/idbKv';

import { apiRequest, getPhotoDisplayUrl } from '../../services/api';



// Import all subviews

import InventoryView from './InventoryView';

import BackOfficeDashboard from './BackOfficeDashboard';

import { BewonerView, InspectorView, BIDInternView } from './IdentificatieView';

import AlgemeenView from './AlgemeenView';

import ConstructieView, { KozijnView, OverstekView } from './ConstructieView';

import InstallatieView from './InstallatieView';

import GeometryView from './GeometryView';

import WoningDossierView from './WoningDossierView';

import PhotosView from './PhotosView';

import InvoersheetView from './InvoersheetView';

import ThreeDBagViewPage from './ThreeDBagViewPage';

import GlbBuildingViewPage from './GlbBuildingViewPage';

import { InvoersheetV2View } from '../invoersheetV2/InvoersheetV2View';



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

      bron: 'BAG',

      floorConstructieType: '',

      wallConstructieType: ''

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

  constructies: [],

  kozijnen: [],

  overstekRows: [],

  bouwkundigRows: [],

  kozijnenLibrary: [],

  overstek: {

    overstekAanwezig: '',

    overstekDiepte: '',

    overstekBreedte: '',

    belemmeringAanwezig: '',

    belemmeringType: '',

    belemmeringHoogte: '',

    belemmeringAfstand: '',

    zonnehoekCorrectie: '',

    notities: ''

  },

  installations: {} as any

};



interface EditProfileFormProps {

  initialUser: User | null;

  onClose: () => void;

  onSaved: (user: User) => void;

}



const EditProfileForm: React.FC<EditProfileFormProps> = ({ initialUser, onClose, onSaved }) => {

  const { t } = useLanguage();

  const [fullName, setFullName] = useState(initialUser?.full_name || '');

  const [phoneNumber, setPhoneNumber] = useState(initialUser?.phone_number || '');

  const [email, setEmail] = useState(initialUser?.email || '');

  const [password, setPassword] = useState('');

  const [avatar, setAvatar] = useState<string>(initialUser?.profile_picture || '');

  const [error, setError] = useState('');

  const [success, setSuccess] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);



  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {

    const file = e.target.files?.[0];

    if (!file) return;



    if (file.size > 2 * 1024 * 1024) {

      setError(t('profile.avatarSizeError') || 'Avatar must be under 2MB');

      return;

    }



    const reader = new FileReader();

    reader.onload = (event) => {

      const base64 = event.target?.result as string;

      setAvatar(base64);

    };

    reader.readAsDataURL(file);

  };



  const handleSubmit = async (e: React.FormEvent) => {

    e.preventDefault();

    if (!email) {

      setError('Email is verplicht');

      return;

    }

    setError('');

    setIsSubmitting(true);



    try {

      await new Promise(resolve => setTimeout(resolve, 800));

      const updatedUser: User = {

        id: initialUser?.id || 'u1',

        email,

        full_name: fullName,

        phone_number: phoneNumber,

        role: initialUser?.role || 'BACK_OFFICE',

        profile_picture: avatar,

      };



      localStorage.setItem('user_name', fullName);

      localStorage.setItem('user_email', email);

      if (avatar) {

        localStorage.setItem('user_avatar', avatar);

      }



      setSuccess(true);

      setTimeout(() => {

        onSaved(updatedUser);

      }, 1000);

    } catch (err: any) {

      setError('Kon profiel niet bijwerken');

    } finally {

      setIsSubmitting(false);

    }

  };



  return (

    <form onSubmit={handleSubmit} className="space-y-4 text-left">

      {error && (

        <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-[11px] font-bold rounded-xl">

          {error}

        </div>

      )}

      {success && (

        <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-600 text-[11px] font-bold rounded-xl flex items-center gap-2">

          <Check size={14} className="text-emerald-600" />

          <span>Profiel succesvol bijgewerkt!</span>

        </div>

      )}



      {/* Avatar Upload */}

      <div className="flex flex-col items-center justify-center pb-2">

        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-wider mb-2">

          Profielfoto

        </label>

        <div className="relative group w-20 h-20 rounded-full border-2 border-slate-200 overflow-hidden cursor-pointer shadow-sm hover:border-primary transition-all">

          {avatar ? (

            <img src={avatar} alt="Profile Preview" className="w-full h-full object-cover" />

          ) : (

            <div className="w-full h-full bg-slate-50 text-slate-400 flex items-center justify-center text-2xl font-bold">

              {fullName ? fullName.substring(0, 1).toUpperCase() : 'U'}

            </div>

          )}



          <label className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-[10px] text-white opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">

            <Camera size={16} className="mb-0.5" />

            <span className="font-bold text-[8px] uppercase tracking-wide">Wijzigen</span>

            <input

              type="file"

              accept="image/*"

              onChange={handleAvatarChange}

              className="hidden"

            />

          </label>

        </div>

        {avatar && (

          <button

            type="button"

            onClick={() => setAvatar('')}

            className="text-[10px] font-bold text-red-500 hover:text-red-700 mt-1.5 transition-colors cursor-pointer"

          >

            Verwijderen

          </button>

        )}

      </div>



      <div>

        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-wider mb-1">

          Volledige naam

        </label>

        <input

          type="text"

          value={fullName}

          onChange={(e) => setFullName(e.target.value)}

          placeholder="Naam"

          className="w-full px-3 py-2.5 text-xs border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl bg-gray-50/50 focus:bg-white transition-all outline-none font-bold text-slate-800"

        />

      </div>



      <div>

        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-wider mb-1">

          Telefoonnummer

        </label>

        <input

          type="text"

          value={phoneNumber}

          onChange={(e) => setPhoneNumber(e.target.value)}

          placeholder="Telefoonnummer"

          className="w-full px-3 py-2.5 text-xs border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl bg-gray-50/50 focus:bg-white transition-all outline-none font-bold text-slate-800"

        />

      </div>



      <div>

        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-wider mb-1">

          E-mailadres

        </label>

        <input

          type="email"

          value={email}

          onChange={(e) => setEmail(e.target.value)}

          placeholder="E-mail"

          className="w-full px-3 py-2.5 text-xs border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl bg-gray-50/50 focus:bg-white transition-all outline-none font-bold text-slate-800"

        />

      </div>



      <div>

        <label className="block text-[10px] font-black text-gray-500 uppercase tracking-wider mb-1">

          Wachtwoord

        </label>

        <input

          type="password"

          value={password}

          onChange={(e) => setPassword(e.target.value)}

          placeholder="Nieuw wachtwoord (optioneel)"

          className="w-full px-3 py-2.5 text-xs border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl bg-gray-50/50 focus:bg-white transition-all outline-none font-bold text-slate-800"

        />

      </div>



      <div className="pt-3 flex justify-end gap-2">

        <button

          type="button"

          onClick={onClose}

          className="px-4 py-2 border border-gray-200 text-gray-600 rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-gray-50 transition-all cursor-pointer"

        >

          Annuleren

        </button>

        <button

          type="submit"

          disabled={isSubmitting}

          className="px-4 py-2 bg-primary text-white rounded-xl font-bold text-xs uppercase tracking-wider hover:bg-primary/95 transition-all cursor-pointer flex items-center justify-center gap-1.5"

        >

          {isSubmitting ? (

            <Loader2 size={13} className="animate-spin" />

          ) : (

            <span>Opslaan</span>

          )}

        </button>

      </div>

    </form>

  );

};



interface BackOfficePortalProps {

  onLogout: () => void;

  userName: string;

  userRole?: string;

}







export const BackOfficePortal: React.FC<BackOfficePortalProps> = ({ onLogout, userName, userRole, initialView }) => {

  const { themeId, setThemeId } = useTheme();

  const { locale, setLocale, t } = useLanguage();

  const [currentView, setCurrentView] = useState<ViewType>(() => {

    const params = new URLSearchParams(window.location.search);

    const view = params.get('view') as ViewType;

    return view && ['3dbag', 'glbbuilding'].includes(view) ? view : 'inventory';

  });



  useEffect(() => {

    const handleLocationChange = () => {

      const params = new URLSearchParams(window.location.search);

      const view = params.get('view') as ViewType;

      if (view && ['3dbag', 'glbbuilding'].includes(view)) {

        setCurrentView(view);

      }

    };

    window.addEventListener('popstate', handleLocationChange);

    // Also run once on mount in case it was missed

    handleLocationChange();

    return () => window.removeEventListener('popstate', handleLocationChange);

  }, []);



  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const mainRef = React.useRef<HTMLElement>(null);

  const [showScrollTop, setShowScrollTop] = useState(false);



  const handleScroll = (e: React.UIEvent<HTMLElement>) => {

    if (e.currentTarget.scrollTop > 300) {

      setShowScrollTop(true);

    } else {

      setShowScrollTop(false);

    }

  };



  const backOfficeNavItems: SidebarItem[] = [

    { id: 'inventory', labelKey: 'nav.inventory', labelDefault: 'Inventory', icon: ClipboardList },

    { id: 'dashboard', labelKey: 'nav.dashboard', labelDefault: 'Dashboard', icon: LayoutDashboard },

    {

      id: 'identificatie',

      labelKey: 'nav.identificatie',

      labelDefault: 'Identificatie',

      icon: ShieldCheck,

      subItems: [

        { id: 'bewoner', labelKey: 'nav.bewoner', labelDefault: 'Bewoner', icon: UserIcon },

        { id: 'inspector', labelKey: 'nav.inspector', labelDefault: 'Inspector', icon: ShieldCheck },

        { id: 'bid-intern', labelKey: 'nav.bidIntern', labelDefault: 'BID intern', icon: Database },

      ]

    },

    { id: 'algemeen', labelKey: 'nav.algemeen', labelDefault: 'Algemeen', icon: Info },

    { id: 'installatie', labelKey: 'nav.installatie', labelDefault: 'Installatie', icon: Wrench },

    {

      id: 'geometry',

      labelKey: 'nav.bouwkundig',

      labelDefault: 'Bouwkundig',

      icon: Database,

      subItems: [

        { id: 'constructie', labelKey: 'nav.constructie', labelDefault: 'Constructie', icon: Ruler },

        { id: 'bouwkundig-gevel', labelKey: 'nav.gevel', labelDefault: 'Gevel', icon: Info },

        { id: 'bouwkundig-vloer', labelKey: 'nav.vloer', labelDefault: 'Vloer', icon: Info },

        { id: 'bouwkundig-dak', labelKey: 'nav.dak', labelDefault: 'Dak', icon: Info },

        { id: 'geometry-kozijn', labelKey: 'nav.kozijn', labelDefault: 'Kozijn & Glas', icon: Info },

        { id: 'geometry-overstek', labelKey: 'nav.overstek', labelDefault: 'Overstek', icon: Triangle },

      ]

    },

    { id: 'photos', labelKey: 'nav.photos', labelDefault: "Foto's", icon: Image },

    { id: 'woningdossier', labelKey: 'nav.woningdossier', labelDefault: 'WoningDossier', icon: Layers },

    { id: 'invoersheet', labelKey: 'nav.invoersheet', labelDefault: 'Invoersheet', icon: FileDigit },

    { id: 'invoersheet-v2', labelKey: 'nav.invoersheetV2', labelDefault: 'Invoersheet V2', icon: FileDigit },

  ];

  const [userProfile, setUserProfile] = useState<User | null>(null);

  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);



  // Load profile locally

  useEffect(() => {

    const savedName = localStorage.getItem('user_name') || userName;

    const savedEmail = localStorage.getItem('user_email') || 'backoffice@mepa.nl';

    const savedAvatar = localStorage.getItem('user_avatar') || '';

    const savedRole = userRole || localStorage.getItem('auth_role') || 'BACK_OFFICE';

    setUserProfile({

      id: 'u1',

      email: savedEmail,

      full_name: userName || savedName,

      role: savedRole,

      profile_picture: savedAvatar

    });

  }, [userName, userRole]);



  const activeRole = userRole || localStorage.getItem('auth_role') || userProfile?.role || 'BACK_OFFICE';

  const isInspector = String(activeRole).toUpperCase().includes('INSPECT');



  const visibleNavItems = useMemo(() => {

    if (isInspector) {

      return backOfficeNavItems.filter(item => ['inventory', 'dashboard', 'invoersheet', 'invoersheet-v2'].includes(item.id));

    }

    return backOfficeNavItems;

  }, [isInspector, backOfficeNavItems]);



  useEffect(() => {

    if (isInspector && !['inventory', 'dashboard', 'invoersheet', 'invoersheet-v2', 'settings', '3dbag', 'glbbuilding'].includes(currentView)) {

      setCurrentView('inventory');

    }

  }, [isInspector, currentView]);



  const [data, setData] = useState<InspectionData>(() => {

    try {

      const stored = localStorage.getItem('mepa_inspection_data');

      return stored ? JSON.parse(stored) : INITIAL_DATA;

    } catch {

      return INITIAL_DATA;

    }

  });



  const initialAddressRef = useRef<string>('');

  const [isLoaded, setIsLoaded] = useState(false);

  const hasUnsavedChanges = useRef<boolean>(false);
  const [hasUnsavedChangesState, setHasUnsavedChangesState] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const lastChildInstallationsUpdateRef = useRef<any>(null);



  // Mobile Bottom Navigation Sequence

  const mobileNavSequence: ViewType[] = isInspector

    ? ['inventory', 'dashboard', 'invoersheet']

    : [

      'inventory',

      'dashboard',

      'bewoner',

      'inspector',

      'bid-intern',

      'algemeen',

      'installatie',

      'constructie',

      'bouwkundig-gevel',

      'bouwkundig-vloer',

      'bouwkundig-dak',

      'geometry-kozijn',

      'geometry-overstek',

      'woningdossier',

      'invoersheet'

    ];



  const getNormalizedView = (view: ViewType): string => {

    if (view === 'identificatie') {

      return 'bewoner';

    }

    return view;

  };



  const normalizedCurrent = getNormalizedView(currentView);

  const currentIndex = mobileNavSequence.indexOf(normalizedCurrent as ViewType);

  const hasNext = currentIndex !== -1 && currentIndex < mobileNavSequence.length - 1;

  const hasPrev = currentIndex > 0;



  const handleNext = () => {

    if (hasNext) {

      setCurrentView(mobileNavSequence[currentIndex + 1]);

    }

  };



  const handlePrev = () => {

    if (hasPrev) {

      setCurrentView(mobileNavSequence[currentIndex - 1]);

    }

  };



  const getViewLabel = (viewId: ViewType): string => {

    switch (viewId) {

      case 'inventory': return t('nav.inventory') || 'Dossieroverzicht';

      case 'dashboard': return t('nav.dashboard') || 'Dashboard';

      case 'bewoner': return t('nav.identificatie') || 'Identificatie';

      case 'algemeen': return t('nav.algemeen') || 'Algemeen';

      case 'installatie': return t('nav.installatie') || 'Installaties & technical';

      case 'constructie': return t('nav.constructie') || 'Constructie';

      case 'bouwkundig-gevel': return t('nav.gevel') || 'Gevel';

      case 'bouwkundig-vloer': return t('nav.vloer') || 'Vloer';

      case 'bouwkundig-dak': return t('nav.dak') || 'Dak';

      case 'geometry-kozijn': return t('nav.kozijn') || 'Kozijn & Glas';

      case 'geometry-overstek': return t('nav.overstek') || 'Overstek';

      case 'woningdossier': return t('nav.woningdossier') || 'WoningDossier';

      case 'invoersheet': return t('nav.invoersheet') || 'Invoersheet';

      case 'invoersheet-v2': return t('nav.invoersheetV2') || 'Invoersheet V2';

      default: return String(viewId);

    }

  };



  useEffect(() => {

    const refetchData = async () => {

      if (data && data.id && !data.id.startsWith('cli_')) {

        setIsLoaded(false);

        try {

          const apiData = await apiRequest(`/api/audits/${data.id}`);
          const bd = apiData.building_details || {};
          const bdOwner = apiData.building_details_owner || {};
          const cl = apiData.client || {};
          const currentAddr = bd.adres || bdOwner.adres || cl.address || '';
          initialAddressRef.current = currentAddr;
          if (apiData.id) {
            try { localStorage.setItem('active_audit_id', apiData.id); } catch (e) { }
          }

          let v2InteriorSpaces: any[] | undefined = undefined;
          let v2FacadesData: any[] | undefined = undefined;
          let v2ProtocolVersion: string | undefined = undefined;
          if (bd.floorplan_questions) {
            try {
              const v2Parsed = typeof bd.floorplan_questions === 'string' ? JSON.parse(bd.floorplan_questions) : bd.floorplan_questions;
              if (Array.isArray(v2Parsed.interiorSpacesData) && v2Parsed.interiorSpacesData.length > 0) {
                v2InteriorSpaces = v2Parsed.interiorSpacesData;
              }
              if (Array.isArray(v2Parsed.facadesData) && v2Parsed.facadesData.length > 0) {
                v2FacadesData = v2Parsed.facadesData;
              }
              if (v2Parsed.v2Dossier?.protocolVersion) {
                v2ProtocolVersion = v2Parsed.v2Dossier.protocolVersion;
              }
            } catch (e) { }
          }

          setData((prev) => {
            const initialDossier = {
              ...prev,
              id: apiData.id,
              status: apiData.status,
              clientId: cl.id || apiData.client_id || apiData.id,
              streetviewUrl: bd.streetview_url || bd.streetviewUrl || undefined,
              streetview_url: bd.streetview_url || bd.streetviewUrl || undefined,
              building_details: bd,
              building_details_owner: apiData.building_details_owner || null,
              building_details_inspector: apiData.building_details_inspector || null,
              building_details_backoffice: apiData.building_details_backoffice || null,
              bid_intern: apiData.bid_intern || null,
              client: cl || null,
              inspector: apiData.inspector || null,
              floorplan_questions: bd?.floorplan_questions || null,
              algemeen: {
                field_flags: bd.field_flags || '',
                woning: {
                  bouwfase: bd.bouwfase || bdOwner.bouwfase || 'Bestaande bouw',
                  opname: bd.opname || bdOwner.opname || 'Basisopname',
                  adres: bd.adres || bdOwner.adres || cl.address || '',
                  gebouwtype: bdOwner.gebouwtype || bd.gebouwtype || 'Woonhuis',
                  subtype: bdOwner.subtype || bdOwner.ligging || bd.subtype || bd.ligging || 'Eengezinswoning',
                  ligging: bdOwner.ligging || bd.ligging || 'Tussenwoning',
                  daktype: bdOwner.daktype || bd.daktype || 'Zadeldek',
                  gebouwhoogte: bdOwner.gebouwhoogte || bd.gebouwhoogte || '8.5',
                  postcode: bd.postcode || bdOwner.postcode || cl.postcode || '',
                  pandId: bd.pand_id || bdOwner.pand_id || '',
                  vboId: bd.vbo_id || bdOwner.vbo_id || '',
                  plaats: bd.plaats || bdOwner.plaats || cl.woonplaats || '',
                  wijk: bdOwner.wijk || bd.wijk || '',
                  gemeent: bdOwner.gemeent || bd.gemeent || '',
                  technischComplex: bd.technisch_complex || bdOwner.technisch_complex || '',
                  financieelComplex: bd.financieel_complex || bdOwner.financieel_complex || '',
                  svbStatus: bd.svb_status || bdOwner.svb_status || '',
                  bron: bd.bron || bdOwner.bron || 'BAG',
                  floorConstructieType: bd.vloeren_type || bdOwner.vloeren_type || '',
                  wallConstructieType: bd.wanden_type || bdOwner.wanden_type || '',
                  bouwjaar: bdOwner.bouwjaar || bd.bouwjaar || '',
                  number_of_floors: bdOwner.number_of_floors !== undefined && bdOwner.number_of_floors !== null ? bdOwner.number_of_floors : (bd.number_of_floors !== undefined && bd.number_of_floors !== null ? bd.number_of_floors : 2),
                  basement: bdOwner.basement || bd.basement || '',
                  crawling_space: bdOwner.crawling_space || bd.crawling_space || '',
                  renovation_status: bdOwner.renovation_status || bd.renovation_status || '',
                  renovation_year: bdOwner.renovation_year || bd.renovation_year || '',
                  has_floor_plans: bdOwner.has_floor_plans || bd.has_floor_plans || ''
                },
                bewoner: {
                  nummer: '1',
                  persoon: cl.full_name || cl.name || bdOwner.naam || (cl.user ? cl.user.full_name : '') || '',
                  adres: cl.address || cl.adres || bdOwner.adres || bd.adres || '',
                  postcode: cl.postcode || bdOwner.postcode || bd.postcode || '',
                  plaats: cl.woonplaats || cl.city || cl.plaats || bdOwner.plaats || bd.plaats || '',
                  telefoon: cl.phone || cl.phone_number || cl.telefoon || (cl.user ? cl.user.phone_number : '') || '',
                  email: cl.email || (cl.user ? cl.user.email : '') || ''
                },

                inspector: {

                  adviseur: apiData.inspector?.full_name || '',

                  adres: apiData.inspector?.company_address || '',

                  postcode: apiData.inspector?.company_postcode || '',

                  plaats: apiData.inspector?.company_city || '',

                  telefoon: apiData.inspector?.phone_number || '',

                  email: apiData.inspector?.email || '',

                  certificaathouder: cl.certificaathouder || '',

                  gebruiker: apiData.inspector?.email ? apiData.inspector.email.split('@')[0] : '',

                  opnamedatum: apiData.inspection_date?.split('T')[0] || '',

                  invoerdatum: apiData.created_at?.split('T')[0] || ''

                },

                technical: {

                  gboTs: (() => {

                    if (!bd.gbo_ts) return [''];

                    if (Array.isArray(bd.gbo_ts)) return bd.gbo_ts;

                    try {

                      const parsed = JSON.parse(bd.gbo_ts);

                      return Array.isArray(parsed) ? parsed : [String(parsed)];

                    } catch {

                      return bd.gbo_ts.includes(',') ? bd.gbo_ts.split(',').map((s: string) => s.trim()) : [bd.gbo_ts];

                    }

                  })(),

                  leidingdoorvoeren: bd.leitungdoorvoeren || '',

                  aantal: bd.aantal !== null && bd.aantal !== undefined ? String(bd.aantal) : '',

                  avr: bd.aantal_avr || ''

                },

                bidIntern: {

                  fullName: apiData.bid_intern?.full_name || '',

                  phoneNumber: apiData.bid_intern?.phone_number || '',

                  email: apiData.bid_intern?.email || '',

                  contactAddress: apiData.bid_intern?.company_address || ''

                }

              },

              constructies: (apiData.constructies && apiData.constructies.length > 0)
                ? apiData.constructies.map((c: any) => ({
                  id: c.id,
                  type: c.type,
                  naam: c.naam,
                  invoer: c.invoer,
                  isolatie: c.isolatie,
                  dikte: c.dikte,
                  rc: c.rc,
                  uWaarde: c.u_waarde,
                  dakType: c.dak_type,
                  orientation: c.orientation,
                  kozijn: c.kozijn,
                  glas: c.glas,
                  merk: c.merk,
                  bouwjaar: c.bouwjaar,
                  oppervlakte: c.oppervlakte,
                  perimeter: c.perimeter,
                  hellingshoek: c.hellingshoek,
                  grenstAan: c.grenst_aan,
                  photoUrl: c.photo_url,
                  photoTag: c.photo_tag,
                  uNiet: c.u_niet,
                  uGren: c.u_gren,
                  g: c.g_value,
                  field_flags: c.field_flags
                }))
                : (prev.constructies && prev.constructies.length > 0 ? prev.constructies : []),

              kozijnen: (apiData.kozijnen && apiData.kozijnen.length > 0)
                ? apiData.kozijnen.map((k: any) => {
                  const linkedC = (apiData.constructies || []).find((c: any) => c.id === k.constructie_id);
                  const displayUrl = k.photo_url ? getPhotoDisplayUrl(k.photo_url) : (linkedC && linkedC.photo_url ? getPhotoDisplayUrl(linkedC.photo_url) : undefined);
                  return {
                    id: k.id,
                    gevel: k.gevel,
                    naam: k.naam,
                    width: k.width,
                    height: k.height,
                    area: k.area,
                    constructieId: k.constructie_id,
                    field_flags: k.field_flags,
                    photoUrl: displayUrl,
                    photos: displayUrl ? [displayUrl] : []
                  };
                })
                : (prev.kozijnen && prev.kozijnen.length > 0 ? prev.kozijnen : []),

              verwarming: apiData.verwarming || null,

              ventilatie: apiData.ventilatie || null,

              tapwater: apiData.tapwater || null,

              koeling: apiData.koeling || null,

              zonnepanelen: apiData.zonnepanelen || null,

              photos: apiData.photos || [],

              rooms: apiData.rooms || [],

              owner_installations: apiData.owner_installations || null

            };



            const apiVerwarming = apiData.verwarming || [];
            const apiVentilatie = apiData.ventilatie || [];
            const apiTapwater = apiData.tapwater || [];
            const apiKoeling = apiData.koeling || [];
            const apiZonnepanelen = apiData.zonnepanelen || [];

            let ownerInst: any = null;
            if (apiData.owner_installations) {
              if (typeof apiData.owner_installations === 'string') {
                try { ownerInst = JSON.parse(apiData.owner_installations); } catch { }
              } else if (typeof apiData.owner_installations === 'object') {
                ownerInst = apiData.owner_installations;
              }
            }

            let savedListFromStorage: any[] | null = null;
            try {
              const saved = localStorage.getItem(`mepa_installations_list_${apiData.id}`);
              if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed)) savedListFromStorage = parsed;
              }
            } catch (e) { }

            const rawMaxLen = Math.max(
              apiVerwarming.length,
              apiVentilatie.length,
              apiTapwater.length,
              apiKoeling.length,
              apiZonnepanelen.length,
              1
            );
            let validLen = 1;
            if (savedListFromStorage !== null) {
              validLen = Math.max(savedListFromStorage.length, 1);
            } else {
              validLen = rawMaxLen;
            }
            const maxLen = validLen;

            const loadedInstallationsList = [];
            for (let i = 0; i < maxLen; i++) {
              const savedItem = (savedListFromStorage || [])[i] || {};
              const instId = savedItem.id || String(i + 1);
              const isFirstInst = i === 0;

              const verw = apiVerwarming.find((x: any) => String(x.installation_id) === String(instId))
                || (savedItem.dbVerwarmingId ? apiVerwarming.find((x: any) => x.id === savedItem.dbVerwarmingId) : null)
                || apiVerwarming[i]
                || {};

              const vent = apiVentilatie.find((x: any) => String(x.installation_id) === String(instId))
                || (savedItem.dbVentilatieId ? apiVentilatie.find((x: any) => x.id === savedItem.dbVentilatieId) : null)
                || apiVentilatie[i]
                || {};

              const tap = apiTapwater.find((x: any) => String(x.installation_id) === String(instId))
                || (savedItem.dbTapwaterId ? apiTapwater.find((x: any) => x.id === savedItem.dbTapwaterId) : null)
                || apiTapwater[i]
                || {};

              const koel = apiKoeling.find((x: any) => String(x.installation_id) === String(instId))
                || (savedItem.dbKoelingId ? apiKoeling.find((x: any) => x.id === savedItem.dbKoelingId) : null)
                || apiKoeling[i]
                || {};

              const zon = apiZonnepanelen.find((x: any) => String(x.installation_id) === String(instId))
                || (savedItem.dbZonnepanelenId ? apiZonnepanelen.find((x: any) => x.id === savedItem.dbZonnepanelenId) : null)
                || apiZonnepanelen[i]
                || {};

              const resolvedVentBrand = vent.merk_type || (isFirstInst ? (ownerInst?.ventilationOpwekker || ownerInst?.otherVentilationOpwekker || '') : '');
              const resolvedVerwBrand = verw.merk_type || verw.heating_system_type || (isFirstInst ? (ownerInst?.heatingSystemType || '') : '');
              const resolvedTapBrand = tap.merk_type || tap.tap_water_device || tap.tap_water_generator || (isFirstInst ? (ownerInst?.tapWaterDevice || ownerInst?.tapWaterGenerator || '') : '');
              const resolvedKoelBrand = koel.merk_type || (isFirstInst ? (ownerInst?.coolingBrandAndType || '') : '');
              const resolvedZonBrand = zon.merk_type || zon.merk_en_type || (isFirstInst ? (ownerInst?.solarBrandAndType || '') : '');

              let activeCats: string[] = [];
              if (savedItem.activeCategories && Array.isArray(savedItem.activeCategories)) {
                activeCats = [...savedItem.activeCategories];
              } else {
                activeCats.push('Ventilatie', 'Verwarming', 'Tapwater');
              }
              const hasKoel = Boolean(
                koel.id || koel.merk_type || (koel.systeem && koel.systeem !== 'Niet aanwezig') ||
                koel.active_cooling === 'Ja' || koel.cooling_generator_type ||
                (isFirstInst && (ownerInst?.activeCooling || ownerInst?.coolingBrandAndType || ownerInst?.coolingGeneratorType ||
                  (ownerInst?.selectedSections && ownerInst.selectedSections.includes('cooling'))))
              );
              if (hasKoel && !activeCats.includes('Koeling')) {
                activeCats.push('Koeling');
              }
              const hasZon = Boolean(
                zon.id || zon.merk_type || (zon.systeem && zon.systeem !== 'Niet aanwezig') ||
                zon.solar_panels === 'Ja' || zon.aantal || zon.solar_panel_count ||
                (isFirstInst && (ownerInst?.solarPanels || ownerInst?.solarBrandAndType || ownerInst?.solarPanelCount ||
                  (ownerInst?.selectedSections && ownerInst.selectedSections.includes('solar'))))
              );
              if (hasZon && !activeCats.includes('Zonne-panelen')) {
                activeCats.push('Zonne-panelen');
              }

              loadedInstallationsList.push({
                id: instId,
                dbVerwarmingId: verw.id,
                dbVentilatieId: vent.id,
                dbTapwaterId: tap.id,
                dbKoelingId: koel.id,
                dbZonnepanelenId: zon.id,
                field_flags: verw.field_flags || vent.field_flags || tap.field_flags || koel.field_flags || zon.field_flags || '',
                activeCategories: activeCats,
                ventilatieName: resolvedVentBrand || (savedItem.ventilatieName || ''),
                verwarmingName: resolvedVerwBrand || (savedItem.verwarmingName || ''),
                tapwaterName: resolvedTapBrand || (savedItem.tapwaterName || ''),
                koelingName: resolvedKoelBrand || (savedItem.koelingName || ''),
                zonneName: resolvedZonBrand || (savedItem.zonneName || ''),
                details: {
                  field_flags: verw.field_flags || vent.field_flags || tap.field_flags || koel.field_flags || zon.field_flags || '',
                  ventSysteem: vent.systeem || (isFirstInst ? (ownerInst?.ventilationType === 'mechanical' ? 'Mechanische afzuiging' : (ownerInst?.ventilationType === 'natural' ? 'Natuurlijke ventilatie' : '')) : '') || '',
                  ventMerkType: resolvedVentBrand,
                  ventSpecsBcrg: vent.specs_bcrg || '',
                  ventVentilatiesysteem: vent.ventilatiesysteem || '',
                  ventSubsysteem: vent.subsysteem || '',
                  ventLuchtdichtheid: vent.luchtdichtheid || '',
                  ventVentilatoren: vent.ventilatoren || '',
                  ventFlowRate: vent.flow_rate || '',
                  ventTypeVentilator: vent.type_ventilator || '',
                  ventCode: vent.code || '',
                  ventDemandControl: vent.demand_control || '',
                  ventIdentiekeSystemen: vent.identieke_systemen || '1',
                  ventHrEfficiency: vent.hr_efficiency || '',
                  ventNomPower: vent.nom_power || '',
                  ventMotorType: vent.motor_type || '',
                  ventFabrication: vent.fabrication || '',
                  ventBypass: vent.bypass || '',
                  ventTypeToestel: vent.type_toestel || '',
                  ventPhotoUrl: vent.photo_url || '',

                  verwarmSysteem: verw.systeem || (isFirstInst && ownerInst?.heatingSystemType ? 'Individueel' : '') || '',
                  verwarmMerkType: resolvedVerwBrand,
                  verwarmSpecsBcrg: verw.specs_bcrg || '',
                  verwarmTypeopwekker: verw.type_opwekker || '',
                  verwarmTypeToestel: verw.type_toestel || '',
                  verwarmDistributiemedium: verw.distributiemedium || '',
                  verwarmWatertemprater: verw.water_temp || '',
                  verwarmAfgiftesysteem: verw.afgiftesysteem || (isFirstInst ? (ownerInst?.emissionSystemType || '') : ''),
                  verwarmCode: verw.code || '',
                  verwarmRegeling: verw.regeling || (isFirstInst ? (ownerInst?.controlType || '') : ''),
                  verwarmIdentiekeSystemen: verw.identieke_systemen || '1',
                  verwarmDistributietype: verw.distributietype || '',
                  verwarmHrKlasse: verw.hr_klasse || '',
                  verwarmPower: verw.power || '',
                  verwarmWaterzijdigIngeeregeld: verw.waterzijdig_ingeregeld || '',
                  verwarmPhotoUrl: verw.photo_url || '',

                  tapSysteem: tap.systeem || (isFirstInst ? (ownerInst?.heatingSameAsWater ? 'Gecombineerd met CV' : (ownerInst?.tapWaterGenerator || 'Individueel')) : '') || '',
                  tapMerkType: resolvedTapBrand,
                  tapSpecsBcrg: tap.specs_bcrg || '',
                  tapTypeInstallatie: tap.type_installatie || '',
                  tapTypeOpwekker: tap.type_opwekker || tap.tap_water_generator || (isFirstInst ? (ownerInst?.tapWaterGenerator || '') : ''),
                  tapTypeToestel: tap.type_toestel || tap.tap_water_device || (isFirstInst ? (ownerInst?.tapWaterDevice || '') : ''),
                  tapCode: tap.code || '',
                  tapAfgifteKeuken: tap.afgifte_keuken || '',
                  tapAfgifteBadkamer: tap.afgifte_badkamer || '',
                  tapCirculatieleiding: tap.circulatieleiding || '',
                  tapDwtw: tap.dwtw || '',
                  tapIdentiekeSystemen: tap.identieke_systemen || '1',
                  tapPhotoUrl: tap.photo_url || '',

                  koelSysteem: (koel.systeem && koel.systeem !== 'Niet aanwezig') ? koel.systeem : ((isFirstInst && (ownerInst?.activeCooling || koel.active_cooling === 'Ja')) ? (koel.cooling_generator_type || ownerInst?.coolingGeneratorType || 'Individueel') : (koel.systeem || 'Niet aanwezig')),
                  koelMerkType: resolvedKoelBrand,
                  koelSpecsBcrg: koel.specs_bcrg || '',
                  koelTypeInstallatie: koel.type_installatie || koel.cooling_generator_type || (isFirstInst ? (ownerInst?.coolingGeneratorType || '') : ''),
                  koelExpansie: koel.expansie || '',
                  koelCode: koel.code || '',
                  koelDistributiemedium: koel.distributiemedium || '',
                  koelWatertemprater: koel.water_temp || '',
                  koelAfgiftesysteem: koel.afgiftesysteem || koel.cooling_emission_system || (isFirstInst ? (ownerInst?.coolingEmissionSystem || '') : ''),
                  koelRegeling: koel.regeling || '',
                  koelIdentiekeSystemen: koel.identieke_systemen || '1',
                  koelGeneratorsCount: koel.generators_count || '',
                  koelMainCirculationPump: koel.main_circulation_pump || '',
                  koelTypeToestel: koel.type_toestel || koel.cooling_generator_type || (isFirstInst ? (ownerInst?.coolingGeneratorType || 'Individueel') : (koel.systeem || '')),
                  koelPhotoUrl: koel.photo_url || '',

                  zonSysteem: (zon.systeem && zon.systeem !== 'Niet aanwezig') ? zon.systeem : ((isFirstInst && (ownerInst?.solarPanels || zon.solar_panels === 'Ja')) ? 'PV-panelen' : (zon.systeem || 'PV-panelen')),
                  zonMerkType: resolvedZonBrand,
                  zonSpecsBcrg: zon.specs_bcrg || '',
                  zonAantal: zon.aantal || (zon.solar_panel_count ? String(zon.solar_panel_count) : '') || (isFirstInst && ownerInst?.solarPanelCount ? String(ownerInst.solarPanelCount) : '') || '',
                  zonHellingshook: zon.hellingshook || (zon.solar_tilt_angle ? String(zon.solar_tilt_angle) : '') || (isFirstInst && ownerInst?.solarTiltAngle ? String(ownerInst.solarTiltAngle) : '') || '',
                  zonCode: zon.code || '',
                  zonOppPerPanelen: zon.opp_per_panelen || '',
                  zonWattpiekvermogen: zon.wattpiekvermogen || '',
                  zonBouwintegratie: zon.bouwintegratie || zon.solar_integration || (isFirstInst ? (ownerInst?.solarIntegration || 'Hoog geventileerd') : (zon.bouwintegratie || '')),
                  zonIdentiekeSystemen: zon.identieke_systemen || '1',
                  zonTypeToestel: zon.type_toestel || 'Individueel',
                  zonOrientatie: zon.orientatie || '',
                  zonPhotoUrl: zon.photo_url || ''
                }
              });
            }



            if (loadedInstallationsList.length > 0) {

              try {

                localStorage.setItem(`mepa_installations_list_${apiData.id}`, JSON.stringify(loadedInstallationsList));

              } catch (e) { console.error(e); }

              initialDossier.installations = loadedInstallationsList[0].details || {};

              initialDossier.allInstallations = loadedInstallationsList;

            }



            initialDossier.bouwkundigRows = (apiData.bouwkundig_rows && apiData.bouwkundig_rows.length > 0)
              ? apiData.bouwkundig_rows.map((b: any) => ({
                id: b.id,
                constructieId: b.constructie_id,
                type: b.type,
                naam: b.naam,
                gevel: b.gevel,
                orientation: b.orientation,
                grenstAan: b.grenst_aan,
                breedte: b.breedte,
                hoogte: b.hoogte,
                oppervlakte: b.oppervlakte,
                hellingshoek: b.hellingshoek,
                perimeter: b.perimeter,
                invoer: b.invoer,
                rc: b.rc,
                kozijnArea: b.kozijn_area,
                kozijnIds: (() => {
                  try {
                    return b.kozijn_ids ? JSON.parse(b.kozijn_ids) : [];
                  } catch {
                    return [];
                  }
                })(),
                fieldFlags: (() => {
                  if (!b.field_flags) return undefined;
                  try {
                    const p = JSON.parse(b.field_flags);
                    return typeof p === 'object' ? p : b.field_flags;
                  } catch {
                    return b.field_flags;
                  }
                })(),
                field_flags: b.field_flags || undefined
              }))
              : (prev.bouwkundigRows && prev.bouwkundigRows.length > 0 ? prev.bouwkundigRows : []);

            initialDossier.kozijnenLibrary = (apiData.kozijnen_library && apiData.kozijnen_library.length > 0)
              ? apiData.kozijnen_library.map((kl: any) => ({
                id: kl.id,
                naam: kl.naam,
                width: kl.width,
                height: kl.height,
                area: kl.area,
                constructie: kl.constructie
              }))
              : (prev.kozijnenLibrary && prev.kozijnenLibrary.length > 0 ? prev.kozijnenLibrary : []);

            initialDossier.overstekRows = (apiData.overstek_rows && apiData.overstek_rows.length > 0)
              ? apiData.overstek_rows.map((o: any) => ({
                id: o.id,
                folder: o.folder,
                revit: o.revit,
                type: o.type,
                kozijnId: o.kozijn_id,
                constructieId: o.constructie_id,
                kozijnArea: o.kozijn_area,
                gevel: o.gevel,
                hbdiff: o.hbdiff,
                hbdist: o.hbdist,
                hb: o.hb,
                bbaf: o.bbaf,
                bbbr: o.bbbr,
                bb: o.bb,
                hodiff: o.hodiff,
                hodist: o.hodist,
                ho: o.ho,
                conclusion: o.conclusion,
                zonwering: o.zonwering,
                field_flags: o.field_flags,
                fieldFlags: o.field_flags
              }))
              : (prev.overstekRows && prev.overstekRows.length > 0 ? prev.overstekRows : []);



            if (v2InteriorSpaces) initialDossier.interiorSpacesData = v2InteriorSpaces;

            if (v2FacadesData) initialDossier.facadesData = v2FacadesData;

            if (v2ProtocolVersion) initialDossier.protocolVersion = v2ProtocolVersion;



            try {

              localStorage.setItem('mepa_inspection_data', JSON.stringify(initialDossier));

              if (v2InteriorSpaces) {

                localStorage.setItem(`mepa_interior_spaces_${apiData.id}`, JSON.stringify(v2InteriorSpaces));

              }

              if (bd.floorplan_questions) {

                try {

                  const fpq = typeof bd.floorplan_questions === 'string' ? JSON.parse(bd.floorplan_questions) : bd.floorplan_questions;

                  if (fpq.v2Dossier && typeof fpq.v2Dossier === 'object') {

                    localStorage.setItem(`invoersheet_v2_dossier_${apiData.id}`, JSON.stringify(fpq.v2Dossier));

                  }

                } catch (e) { }

              }

            } catch (e) { }



            return initialDossier;

          });

          setIsLoaded(true);

        } catch (err) {

          console.error('Failed to refetch audit data on load:', err);

          setIsLoaded(true);

        }

      } else {

        setIsLoaded(true);

      }

    };

    refetchData();

  }, [data.id]);

  const saveAuditDirectly = useCallback(async (customData?: any) => {
    const cur = customData || dataRef.current;
    if (!cur || !cur.id || cur.id.startsWith('cli_')) {
      return false;
    }
    setIsSaving(true);
    try {
      let localInstList: any[] = [];
      try {
        const clientIdKey = cur.id || 'default';
        const savedList = localStorage.getItem(`mepa_installations_list_${clientIdKey}`);
        if (savedList) {
          localInstList = JSON.parse(savedList);
        }
      } catch (e) {
        console.error(e);
      }

      const payload = {
        building_details: {
          adres: cur.algemeen?.woning?.adres,
          postcode: cur.algemeen?.woning?.postcode,
          plaats: cur.algemeen?.woning?.plaats,
          wijk: cur.algemeen?.woning?.wijk,
          gemeent: cur.algemeen?.woning?.gemeent,
          bouwfase: cur.algemeen?.woning?.bouwfase,
          opname: cur.algemeen?.woning?.opname,
          svb_status: cur.algemeen?.woning?.svbStatus,
          bron: cur.algemeen?.woning?.bron,
          gebouwtype: cur.algemeen?.woning?.gebouwtype,
          subtype: cur.algemeen?.woning?.subtype,
          ligging: cur.algemeen?.woning?.ligging,
          daktype: cur.algemeen?.woning?.daktype,
          gebouwhoogte: cur.algemeen?.woning?.gebouwhoogte,
          bouwjaar: cur.algemeen?.woning?.bouwjaar || undefined,
          number_of_floors: cur.algemeen?.woning?.number_of_floors !== undefined && cur.algemeen?.woning?.number_of_floors !== null
            ? Number(cur.algemeen.woning.number_of_floors)
            : undefined,
          basement: cur.algemeen?.woning?.basement || undefined,
          crawling_space: cur.algemeen?.woning?.crawling_space || undefined,
          renovation_status: cur.algemeen?.woning?.renovation_status || undefined,
          renovation_year: cur.algemeen?.woning?.renovation_year || undefined,
          gbo_ts: JSON.stringify(cur.algemeen?.technical?.gboTs || []),
          leitungdoorvoeren: cur.algemeen?.technical?.leidingdoorvoeren,
          aantal: (cur.algemeen?.technical?.aantal !== '' && !isNaN(Number(cur.algemeen?.technical?.aantal))) ? Number(cur.algemeen.technical.aantal) : null,
          aantal_avr: (cur.algemeen?.technical?.avr !== '' && !isNaN(Number(cur.algemeen?.technical?.avr))) ? Number(cur.algemeen.technical.avr) : null,
          vloeren_type: cur.algemeen?.woning?.floorConstructieType,
          wanden_type: cur.algemeen?.woning?.wallConstructieType,
          field_flags: typeof cur.building_details?.field_flags === 'object'
            ? JSON.stringify(cur.building_details.field_flags)
            : (cur.building_details?.field_flags || (typeof cur.algemeen?.field_flags === 'object' ? JSON.stringify(cur.algemeen.field_flags) : cur.algemeen?.field_flags) || null),
          floorplan_questions: (() => {
            let existingFpq: any = {};
            try {
              if (cur.building_details?.floorplan_questions) {
                existingFpq = typeof cur.building_details.floorplan_questions === 'string'
                  ? JSON.parse(cur.building_details.floorplan_questions)
                  : cur.building_details.floorplan_questions;
              }
            } catch (e) { }

            let v2DossierFromStorage: any = {};
            try {
              const v2s = localStorage.getItem(`invoersheet_v2_dossier_${cur.id}`);
              if (v2s) {
                v2DossierFromStorage = JSON.parse(v2s);
              }
            } catch (e) { }

            const mergedV2Dossier = {
              ...(existingFpq.v2Dossier || {}),
              ...(v2DossierFromStorage || {})
            };

            const isMockFacadeSnap = (arr: any) => !Array.isArray(arr) || arr.length === 0 || arr.some((f: any) =>
              f?.formula === '10.20 m * 2.7 m = 27.56 m2' ||
              f?.kozijnListString === 'D1, D1W, W2, W4' ||
              f?.construction === 'H2FOAM LITE (60 mm, Rc= 1.56)'
            );
            const isMockSpacesSnap = (arr: any) => !Array.isArray(arr) || arr.length === 0 || arr.some((c: any) =>
              (c?.id === 'space-hal' || c?.id === 'space-livingroom') &&
              Array.isArray(c?.specs) && c.specs.some((s: any) => s?.value === 'K-Vision HR++')
            );

            const cleanSpaces = (cur.interiorSpacesData && cur.interiorSpacesData.length > 0 && !isMockSpacesSnap(cur.interiorSpacesData))
              ? cur.interiorSpacesData
              : (mergedV2Dossier.interiorSpacesData && !isMockSpacesSnap(mergedV2Dossier.interiorSpacesData)
                ? mergedV2Dossier.interiorSpacesData
                : (existingFpq.interiorSpacesData && !isMockSpacesSnap(existingFpq.interiorSpacesData) ? existingFpq.interiorSpacesData : undefined));

            const cleanFacades = (cur.facadesData && cur.facadesData.length > 0 && !isMockFacadeSnap(cur.facadesData))
              ? cur.facadesData
              : (mergedV2Dossier.facadesData && !isMockFacadeSnap(mergedV2Dossier.facadesData)
                ? mergedV2Dossier.facadesData
                : (existingFpq.facadesData && !isMockFacadeSnap(existingFpq.facadesData) ? existingFpq.facadesData : undefined));

            const cleanedV2 = { ...mergedV2Dossier };
            if (isMockSpacesSnap(cleanedV2.interiorSpacesData)) delete cleanedV2.interiorSpacesData;
            if (isMockFacadeSnap(cleanedV2.facadesData)) delete cleanedV2.facadesData;

            if (cleanSpaces || cleanFacades || cur.protocolVersion || Object.keys(cleanedV2).length > 0) {
              return JSON.stringify({
                ...existingFpq,
                interiorSpacesData: cleanSpaces || undefined,
                facadesData: cleanFacades || undefined,
                v2Dossier: {
                  ...cleanedV2,
                  protocolVersion: cur.protocolVersion || cur.algemeen?.inspector?.opnameprotocol || cleanedV2.protocolVersion || undefined
                }
              });
            }
            return cur.building_details?.floorplan_questions || undefined;
          })(),
          pand_id: cur.algemeen?.woning?.pandId,
          vbo_id: cur.algemeen?.woning?.vboId,
          technisch_complex: cur.algemeen?.woning?.technischComplex || undefined,
          financieel_complex: cur.algemeen?.woning?.financieelComplex || undefined
        },
        client: {
          full_name: (() => {
            const name = cur.algemeen?.bewoner?.persoon;
            const insp = cur.algemeen?.inspector?.adviseur;
            if (!name) return undefined;
            if (name.toLowerCase().includes('inspector') || (insp && name.toLowerCase() === insp.toLowerCase())) {
              return undefined;
            }
            return name;
          })(),
          email: (() => {
            const em = cur.algemeen?.bewoner?.email;
            const inspEm = cur.algemeen?.inspector?.email;
            if (!em) return undefined;
            if (em.toLowerCase().includes('inspector') || (inspEm && em.toLowerCase() === inspEm.toLowerCase())) {
              return undefined;
            }
            return em;
          })(),
          phone: cur.algemeen?.bewoner?.telefoon,
          address: cur.algemeen?.bewoner?.adres,
          postcode: cur.algemeen?.bewoner?.postcode || undefined,
          woonplaats: cur.algemeen?.bewoner?.plaats || undefined
        },
        inspector: {
          full_name: cur.algemeen?.inspector?.adviseur || undefined,
          company_address: cur.algemeen?.inspector?.adres || undefined,
          company_postcode: cur.algemeen?.inspector?.postcode || undefined,
          company_city: cur.algemeen?.inspector?.plaats || undefined,
          phone_number: cur.algemeen?.inspector?.telefoon || undefined,
          email: (cur.algemeen?.inspector?.email && cur.algemeen.inspector.email.includes('@') && cur.algemeen.inspector.email.split('@')[1].length > 0) ? cur.algemeen.inspector.email : undefined
        },
        bid_intern: {
          full_name: cur.algemeen?.bidIntern?.fullName || undefined,
          phone_number: cur.algemeen?.bidIntern?.phoneNumber || undefined,
          email: (cur.algemeen?.bidIntern?.email && cur.algemeen.bidIntern.email.includes('@') && cur.algemeen.bidIntern.email.split('@')[1].length > 0) ? cur.algemeen.bidIntern.email : undefined,
          company_address: cur.algemeen?.bidIntern?.contactAddress || undefined
        },
        inspection_date: cur.algemeen?.inspector?.opnamedatum ? new Date(cur.algemeen.inspector.opnamedatum).toISOString() : undefined,
        constructies: (cur.constructies || []).map((c: any) => ({
          id: c.id,
          type: c.type,
          naam: c.naam,
          invoer: c.invoer,
          isolatie: (() => {
            const iso = c.isolatie;
            if (!iso) return null;
            if (iso === 'Yes' || iso === 'Ja') return 'Ja';
            if (iso === 'Unknown' || iso === 'Onbekend') return 'Onbekend';
            if (iso === 'No' || iso === 'Nee') return 'Nee';
            return iso;
          })(),
          dikte: (c.dikte !== undefined && c.dikte !== '') ? c.dikte : null,
          rc: (c.rc !== undefined && c.rc !== '') ? c.rc : null,
          u_waarde: (c.uWaarde !== undefined && c.uWaarde !== '') ? c.uWaarde : null,
          dak_type: c.dakType,
          orientation: c.orientation,
          kozijn: c.kozijn,
          glas: c.glas,
          merk: c.merk,
          bouwjaar: c.bouwjaar,
          oppervlakte: c.oppervlakte,
          perimeter: c.perimeter,
          hellingshoek: (c.hellingshoek !== undefined && c.hellingshoek !== null && c.hellingshoek !== '') ? parseInt(c.hellingshoek) : null,
          grenst_aan: c.grenstAan,
          photo_url: c.photoUrl,
          photo_tag: c.photoTag,
          u_niet: c.uNiet,
          u_gren: c.uGren,
          g_value: c.g,
          field_flags: c.field_flags
        })),
        kozijnen: (cur.kozijnen || []).map((k: any) => ({
          id: k.id,
          gevel: k.gevel,
          naam: k.naam,
          width: k.width,
          height: k.height,
          area: k.area,
          constructie_id: (k.constructieId && String(k.constructieId).trim()) ? String(k.constructieId).trim() : null,
          field_flags: k.field_flags || k.flag || null,
          photo_url: k.photoUrl
        })),
        bouwkundig_rows: (cur.bouwkundigRows || []).map((b: any) => ({
          id: b.id,
          constructie_id: (b.constructieId && String(b.constructieId).trim()) ? String(b.constructieId).trim() : null,
          type: b.type,
          naam: b.naam,
          gevel: b.gevel,
          orientation: b.orientation,
          grenst_aan: b.grenstAan,
          breedte: b.breedte,
          hoogte: b.hoogte,
          oppervlakte: b.oppervlakte,
          hellingshoek: b.hellingshoek,
          perimeter: b.perimeter,
          invoer: b.invoer,
          rc: b.rc,
          kozijn_area: b.kozijnArea,
          kozijn_ids: Array.isArray(b.kozijnIds) ? JSON.stringify(b.kozijnIds) : b.kozijnIds,
          field_flags: typeof b.fieldFlags === 'object' ? JSON.stringify(b.fieldFlags) : (b.fieldFlags || b.field_flags || null)
        })),
        kozijnen_library: (cur.kozijnenLibrary || []).map((kl: any) => ({
          id: kl.id,
          naam: kl.naam,
          width: kl.width,
          height: kl.height,
          area: kl.area,
          constructie: kl.constructie
        })),
        overstek_rows: (cur.overstekRows || []).map((o: any) => ({
          id: o.id,
          folder: o.folder,
          revit: o.revit,
          type: o.type,
          kozijn_id: (o.kozijnId && String(o.kozijnId).trim()) ? String(o.kozijnId).trim() : null,
          constructie_id: (o.constructieId && String(o.constructieId).trim()) ? String(o.constructieId).trim() : null,
          kozijn_area: o.kozijnArea,
          gevel: o.gevel,
          hbdiff: o.hbdiff,
          hbdist: o.hbdist,
          hb: o.hb,
          bbaf: o.bbaf,
          bbbr: o.bbbr,
          bb: o.bb,
          hodiff: o.hodiff,
          hodist: o.hodist,
          ho: o.ho,
          conclusion: o.conclusion,
          zonwering: o.zonwering,
          field_flags: o.field_flags || o.fieldFlags || null
        })),
        ...(() => {
          let instList: any[] = [];
          const clientIdKey = cur.id || 'default';
          let fromStorage: any[] = [];
          try {
            const saved = localStorage.getItem(`mepa_installations_list_${clientIdKey}`);
            if (saved) {
              const parsed = JSON.parse(saved);
              if (Array.isArray(parsed) && parsed.length > 0) fromStorage = parsed;
            }
          } catch (e) { }

          if (fromStorage.length > 0) {
            instList = fromStorage;
          } else if (Array.isArray(cur.allInstallations) && cur.allInstallations.length > 0) {
            instList = cur.allInstallations;
          }

          if (instList.length === 0 && cur.installations) {
            instList = [{ details: cur.installations }];
          }

          if (instList.length === 0) {
            return {
              verwarming: cur.verwarming || [],
              ventilatie: cur.ventilatie || [],
              tapwater: cur.tapwater || [],
              koeling: cur.koeling || [],
              zonnepanelen: cur.zonnepanelen || []
            };
          }

          instList = instList.map((inst: any, idx: number) => {
            const instId = String(inst.id || idx + 1);
            const parentVerw = (cur.verwarming || []).find((x: any) => String(x.installation_id) === instId) || (cur.verwarming || [])[idx];
            const parentVent = (cur.ventilatie || []).find((x: any) => String(x.installation_id) === instId) || (cur.ventilatie || [])[idx];
            const parentTap = (cur.tapwater || []).find((x: any) => String(x.installation_id) === instId) || (cur.tapwater || [])[idx];
            const parentKoel = (cur.koeling || []).find((x: any) => String(x.installation_id) === instId) || (cur.koeling || [])[idx];
            const parentZon = (cur.zonnepanelen || []).find((x: any) => String(x.installation_id) === instId) || (cur.zonnepanelen || [])[idx];

            return {
              ...inst,
              id: instId,
              dbVerwarmingId: inst.dbVerwarmingId || parentVerw?.id,
              dbVentilatieId: inst.dbVentilatieId || parentVent?.id,
              dbTapwaterId: inst.dbTapwaterId || parentTap?.id,
              dbKoelingId: inst.dbKoelingId || parentKoel?.id,
              dbZonnepanelenId: inst.dbZonnepanelenId || parentZon?.id,
            };
          });

          const getInstallationPhotoUrl = (installation: any, categories: string[], detailValue: any) => {
            if (detailValue) return detailValue;
            const installationId = String(installation.id);
            const linkedPhoto = (cur.photos || []).find((photo: any) => {
              const photoCategory = String(photo.category || '').replace(/-/g, '').toLowerCase();
              const matchesCategory = categories.some(category =>
                photoCategory === category.replace(/-/g, '').toLowerCase()
              );
              return photo.scope === 'installation' &&
                matchesCategory &&
                installationId === String(photo.room_id || '');
            });
            return linkedPhoto?.file_url || linkedPhoto?.url || null;
          };

          const verwarming = instList
            .filter((inst: any) => {
              const d = inst.details || {};
              const activeCats = inst.activeCategories || ['Ventilatie', 'Verwarming', 'Tapwater'];
              return activeCats.includes('Verwarming') || Boolean(d.verwarmSysteem || d.verwarmMerkType || inst.dbVerwarmingId);
            })
            .map((inst: any) => {
              const d = inst.details || {};
              const existingVerw = (cur.verwarming || []).find((x: any) => String(x.id) === String(inst.dbVerwarmingId) || String(x.installation_id) === String(inst.id));
              return {
                id: inst.dbVerwarmingId || undefined,
                installation_id: String(inst.id),
                systeem: d.verwarmSysteem || null,
                merk_type: d.verwarmMerkType || null,
                specs_bcrg: d.verwarmSpecsBcrg || null,
                type_opwekker: d.verwarmTypeopwekker || null,
                type_toestel: d.verwarmTypeToestel || null,
                distributiemedium: d.verwarmDistributiemedium || null,
                water_temp: d.verwarmWatertemprater || null,
                afgiftesysteem: d.verwarmAfgiftesysteem || null,
                code: d.verwarmCode || null,
                regeling: d.verwarmRegeling || null,
                identieke_systemen: d.verwarmIdentiekeSystemen || '1',
                distributietype: d.verwarmDistributietype || null,
                hr_klasse: d.verwarmHrKlasse || null,
                power: d.verwarmPower || null,
                waterzijdig_ingeregeld: d.verwarmWaterzijdigIngeeregeld || null,
                field_flags: typeof d.field_flags === 'object' ? JSON.stringify(d.field_flags) : (d.field_flags || null),
                photo_url: getInstallationPhotoUrl(inst, ['Verwarming'], d.verwarmPhotoUrl),
                heating_system_type: existingVerw?.heating_system_type || d.heating_system_type || undefined,
                heating_location: existingVerw?.heating_location || d.heating_location || undefined,
                other_heating_location: existingVerw?.other_heating_location || d.other_heating_location || undefined,
              };
            });

          const ventilatie = instList
            .filter((inst: any) => {
              const d = inst.details || {};
              const activeCats = inst.activeCategories || ['Ventilatie', 'Verwarming', 'Tapwater'];
              return activeCats.includes('Ventilatie') || Boolean(d.ventSysteem || d.ventMerkType || inst.dbVentilatieId);
            })
            .map((inst: any) => {
              const d = inst.details || {};
              const existingVent = (cur.ventilatie || []).find((x: any) => String(x.id) === String(inst.dbVentilatieId) || String(x.installation_id) === String(inst.id));
              return {
                id: inst.dbVentilatieId || undefined,
                installation_id: String(inst.id),
                systeem: d.ventSysteem || null,
                merk_type: d.ventMerkType || null,
                specs_bcrg: d.ventSpecsBcrg || null,
                ventilatiesysteem: d.ventVentilatiesysteem || null,
                subsysteem: d.ventSubsysteem || null,
                luchtdichtheid: d.ventLuchtdichtheid || null,
                ventilatoren: d.ventVentilatoren || null,
                flow_rate: d.ventFlowRate || null,
                type_ventilator: d.ventTypeVentilator || null,
                code: d.ventCode || null,
                demand_control: d.ventDemandControl || null,
                identieke_systemen: d.ventIdentiekeSystemen || '1',
                hr_efficiency: d.ventHrEfficiency || null,
                nom_power: d.ventNomPower || null,
                motor_type: d.ventMotorType || null,
                fabrication: d.ventFabrication || null,
                bypass: d.ventBypass || null,
                type_toestel: d.ventTypeToestel || null,
                field_flags: typeof d.field_flags === 'object' ? JSON.stringify(d.field_flags) : (d.field_flags || null),
                photo_url: getInstallationPhotoUrl(inst, ['Ventilatie'], d.ventPhotoUrl),
                ventilation_type: existingVent?.ventilation_type || d.ventilation_type || undefined,
                ventilation_co2: existingVent?.ventilation_co2 || d.ventilation_co2 || undefined,
                ventilatie_sensor_locations: existingVent?.ventilatie_sensor_locations || d.ventilatie_sensor_locations || undefined,
                other_ventilatie_text: existingVent?.other_ventilatie_text || d.other_ventilatie_text || undefined,
              };
            });

          const tapwater = instList
            .filter((inst: any) => {
              const d = inst.details || {};
              const activeCats = inst.activeCategories || ['Ventilatie', 'Verwarming', 'Tapwater'];
              return activeCats.includes('Tapwater') || Boolean(d.tapSysteem || d.tapMerkType || inst.dbTapwaterId);
            })
            .map((inst: any) => {
              const d = inst.details || {};
              const existingTap = (cur.tapwater || []).find((x: any) => String(x.id) === String(inst.dbTapwaterId) || String(x.installation_id) === String(inst.id));
              return {
                id: inst.dbTapwaterId || undefined,
                installation_id: String(inst.id),
                systeem: d.tapSysteem || null,
                merk_type: d.tapMerkType || null,
                specs_bcrg: d.tapSpecsBcrg || null,
                type_installatie: d.tapTypeInstallatie || null,
                type_opwekker: d.tapTypeOpwekker || null,
                type_toestel: d.tapTypeToestel || null,
                code: d.tapCode || null,
                afgifte_keuken: d.tapAfgifteKeuken || null,
                afgifte_badkamer: d.tapAfgifteBadkamer || null,
                circulatieleiding: d.tapCirculatieleiding || null,
                dwtw: d.tapDwtw || null,
                identieke_systemen: d.tapIdentiekeSystemen || '1',
                field_flags: typeof d.field_flags === 'object' ? JSON.stringify(d.field_flags) : (d.field_flags || null),
                photo_url: getInstallationPhotoUrl(inst, ['Tapwater'], d.tapPhotoUrl),
                heating_same_as_water: existingTap?.heating_same_as_water || d.heating_same_as_water || undefined,
                tap_water_generator: existingTap?.tap_water_generator || d.tap_water_generator || undefined,
                tap_water_device: existingTap?.tap_water_device || d.tap_water_device || undefined,
                tap_water_location: existingTap?.tap_water_location || d.tap_water_location || undefined,
                tap_water_custom_location: existingTap?.tap_water_custom_location || d.tap_water_custom_location || undefined,
              };
            });

          const koeling = instList
            .filter((inst: any) => {
              const d = inst.details || {};
              const activeCats = inst.activeCategories ?? [];
              return activeCats.includes('Koeling') || Boolean(d.koelSysteem || d.koelMerkType || inst.dbKoelingId);
            })
            .map((inst: any) => {
              const d = inst.details || {};
              const existingKoel = (cur.koeling || []).find((x: any) => String(x.id) === String(inst.dbKoelingId) || String(x.installation_id) === String(inst.id));
              return {
                id: inst.dbKoelingId || undefined,
                installation_id: String(inst.id),
                systeem: d.koelSysteem || null,
                merk_type: d.koelMerkType || null,
                specs_bcrg: d.koelSpecsBcrg || null,
                type_installatie: d.koelTypeInstallatie || null,
                expansie: d.koelExpansie || null,
                code: d.koelCode || null,
                distributiemedium: d.koelDistributiemedium || null,
                water_temp: d.koelWatertemprater || null,
                afgiftesysteem: d.koelAfgiftesysteem || null,
                regeling: d.koelRegeling || null,
                identieke_systemen: d.koelIdentiekeSystemen || '1',
                generators_count: d.koelGeneratorsCount || null,
                main_circulation_pump: d.koelMainCirculationPump || null,
                type_toestel: d.koelTypeToestel || null,
                field_flags: typeof d.field_flags === 'object' ? JSON.stringify(d.field_flags) : (d.field_flags || null),
                photo_url: getInstallationPhotoUrl(inst, ['Koeling'], d.koelPhotoUrl),
                active_cooling: existingKoel?.active_cooling || d.active_cooling || undefined,
                cooling_locations: existingKoel?.cooling_locations || d.cooling_locations || undefined,
                other_cooling_room: existingKoel?.other_cooling_room || d.other_cooling_room || undefined,
                cooling_generator_type: existingKoel?.cooling_generator_type || d.cooling_generator_type || undefined,
                cooling_emission_system: existingKoel?.cooling_emission_system || d.cooling_emission_system || undefined,
                cooling_year_built: existingKoel?.cooling_year_built || d.cooling_year_built || undefined,
              };
            });

          const zonnepanelen = instList
            .filter((inst: any) => {
              const d = inst.details || {};
              const activeCats = inst.activeCategories ?? [];
              return activeCats.includes('Zonne-panelen') || activeCats.includes('Zonnepanelen') || Boolean(d.zonSysteem || d.zonMerkType || d.zonAantal || inst.dbZonnepanelenId);
            })
            .map((inst: any) => {
              const d = inst.details || {};
              const existingZon = (cur.zonnepanelen || []).find((x: any) => String(x.id) === String(inst.dbZonnepanelenId) || String(x.installation_id) === String(inst.id));
              return {
                id: inst.dbZonnepanelenId || undefined,
                installation_id: String(inst.id),
                systeem: d.zonSysteem || null,
                merk_type: d.zonMerkType || null,
                specs_bcrg: d.zonSpecsBcrg || null,
                aantal: d.zonAantal || null,
                hellingshook: d.zonHellingshook || null,
                code: d.zonCode || null,
                opp_per_panelen: d.zonOppPerPanelen || null,
                wattpiekvermogen: d.zonWattpiekvermogen || null,
                bouwintegratie: d.zonBouwintegratie || null,
                identieke_systemen: d.zonIdentiekeSystemen || '1',
                type_toestel: d.zonTypeToestel || null,
                orientatie: d.zonOrientatie || null,
                field_flags: typeof d.field_flags === 'object' ? JSON.stringify(d.field_flags) : (d.field_flags || null),
                photo_url: getInstallationPhotoUrl(inst, ['Zonnepanelen', 'Zonne-panelen'], d.zonPhotoUrl),
                solar_panels: existingZon?.solar_panels || d.solar_panels || undefined,
                solar_panel_count: existingZon?.solar_panel_count || d.solar_panel_count || undefined,
                solar_tilt_angle: existingZon?.solar_tilt_angle || d.solar_tilt_angle || undefined,
                solar_integration: existingZon?.solar_integration || d.solar_integration || undefined,
                merk_en_type: existingZon?.merk_en_type || d.merk_en_type || undefined,
              };
            });

          return {
            verwarming,
            ventilatie,
            tapwater,
            koeling,
            zonnepanelen
          };
        })()
      };

      const keysToSnake = (obj: any): any => {
        if (Array.isArray(obj)) {
          return obj.map(v => keysToSnake(v));
        } else if (obj !== null && obj !== undefined && obj.constructor === Object) {
          return Object.keys(obj).reduce((result, key) => {
            const snakeKey = key === 'bidIntern' ? 'bid_intern' : key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
            return {
              ...result,
              [snakeKey]: keysToSnake(obj[key]),
            };
          }, {});
        }
        return obj;
      };

      const response = await apiRequest(`/api/audits/${cur.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(keysToSnake(payload)),
      });

      if (response) {
        setData(prev => {
          const next = { ...prev };
          if (Array.isArray(response.verwarming)) next.verwarming = response.verwarming;
          if (Array.isArray(response.ventilatie)) next.ventilatie = response.ventilatie;
          if (Array.isArray(response.tapwater)) next.tapwater = response.tapwater;
          if (Array.isArray(response.koeling)) next.koeling = response.koeling;
          if (Array.isArray(response.zonnepanelen)) next.zonnepanelen = response.zonnepanelen;

          if (Array.isArray(response.constructies)) {
            next.constructies = response.constructies.map((c: any) => ({
              id: c.id,
              type: c.type,
              naam: c.naam,
              invoer: c.invoer,
              isolatie: c.isolatie,
              dikte: c.dikte,
              rc: c.rc,
              uWaarde: c.u_waarde,
              dakType: c.dak_type,
              orientation: c.orientation,
              kozijn: c.kozijn,
              glas: c.glas,
              merk: c.merk,
              bouwjaar: c.bouwjaar,
              oppervlakte: c.oppervlakte,
              perimeter: c.perimeter,
              hellingshoek: c.hellingshoek,
              grenstAan: c.grenst_aan,
              photoUrl: c.photo_url,
              photoTag: c.photo_tag,
              uNiet: c.u_niet,
              uGren: c.u_gren,
              g: c.g_value,
              field_flags: c.field_flags
            }));
          }

          if (Array.isArray(next.allInstallations)) {
            next.allInstallations = next.allInstallations.map((inst: any, idx: number) => {
              const verw = (response.verwarming || []).find((x: any) => String(x.installation_id) === String(inst.id)) || (response.verwarming || [])[idx];
              const vent = (response.ventilatie || []).find((x: any) => String(x.installation_id) === String(inst.id)) || (response.ventilatie || [])[idx];
              const tap = (response.tapwater || []).find((x: any) => String(x.installation_id) === String(inst.id)) || (response.tapwater || [])[idx];
              const koel = (response.koeling || []).find((x: any) => String(x.installation_id) === String(inst.id)) || (response.koeling || [])[idx];
              const zon = (response.zonnepanelen || []).find((x: any) => String(x.installation_id) === String(inst.id)) || (response.zonnepanelen || [])[idx];
              return {
                ...inst,
                dbVerwarmingId: verw?.id || inst.dbVerwarmingId,
                dbVentilatieId: vent?.id || inst.dbVentilatieId,
                dbTapwaterId: tap?.id || inst.dbTapwaterId,
                dbKoelingId: koel?.id || inst.dbKoelingId,
                dbZonnepanelenId: zon?.id || inst.dbZonnepanelenId,
              };
            });
            try {
              const clientIdKey = cur.id || 'default';
              localStorage.setItem(`mepa_installations_list_${clientIdKey}`, JSON.stringify(next.allInstallations));
            } catch (e) { }
          }
          return next;
        });
      }

      hasUnsavedChanges.current = false;
      setHasUnsavedChangesState(false);
      setLastSaved(new Date());
      return true;
    } catch (apiErr) {
      console.error('Failed to sync changes to backend API:', apiErr);
      return false;
    } finally {
      setIsSaving(false);
    }
  }, []);

  const handleSafeLogout = useCallback(async () => {
    if (hasUnsavedChanges.current && dataRef.current.id && !dataRef.current.id.startsWith('cli_')) {
      try {
        await saveAuditDirectly(dataRef.current);
      } catch (e) {
        console.error('Failed to save pending changes before logout:', e);
      }
    }
    onLogout();
  }, [onLogout, saveAuditDirectly]);

  useEffect(() => {

    if (!isLoaded) return;

    try {

      localStorage.setItem('mepa_inspection_data', JSON.stringify(data));



      const syncRegistry = async () => {

        try {

          const registry = await loadClientsRegistry();

          // Safeguard: strictly match by clientId to avoid accidental client overwrites

          const idx = registry.clients.findIndex(c =>

            Boolean(data.clientId && c.id === data.clientId)

          );



          if (idx !== -1) {

            const client = registry.clients[idx];



            let updatedAddress = client.address;

            if (data.algemeen.bewoner.adres) {

              const parts = data.algemeen.bewoner.adres.trim().split(/\s+/);

              if (data.algemeen.bewoner.plaats) {

                const lastWord = parts[parts.length - 1];

                if (lastWord.toLowerCase() !== data.algemeen.bewoner.plaats.toLowerCase()) {

                  const oldCity = client.address.trim().split(/\s+/).pop() || '';

                  if (lastWord.toLowerCase() === oldCity.toLowerCase()) {

                    parts[parts.length - 1] = data.algemeen.bewoner.plaats;

                  } else {

                    parts.push(data.algemeen.bewoner.plaats);

                  }

                }

              }

              updatedAddress = parts.join(' ');

            }



            const updated = {

              ...client,

              fullName: data.algemeen.bewoner.persoon || client.fullName,

              email: data.algemeen.bewoner.email || client.email,

              phoneNumber: data.algemeen.bewoner.telefoon || client.phoneNumber,

              address: updatedAddress,

              updatedAt: Date.now()

            };

            registry.clients[idx] = updated;

            await idbPut('clientsRegistry:v1', registry);

          }

        } catch (dbErr) {

          console.error('Failed to sync data to IndexedDB clientsRegistry:', dbErr);

        }

      };

      syncRegistry();



      // Save changes to API if this is an API-backed audit and we have unsaved changes
      if (data.id && !data.id.startsWith('cli_') && hasUnsavedChanges.current) {
        const t = setTimeout(() => {
          saveAuditDirectly(data);
        }, 600);
        return () => clearTimeout(t);
      }
    } catch (e) {
      console.error('Failed to save inspection data to localStorage:', e);
    }
  }, [data, isLoaded, saveAuditDirectly]);



  const handleDataChange = (pathOrUpdates: string | Record<string, any>, value?: any) => {
    console.log('[BACKOFFICE] handleDataChange received:', pathOrUpdates, value);
    try {
      hasUnsavedChanges.current = true;
      setHasUnsavedChangesState(true);
    } catch (e) { }

    if (pathOrUpdates === 'allInstallations' && Array.isArray(value)) {

      try {

        const clientIdKey = data.id || 'default';

        localStorage.setItem(`mepa_installations_list_${clientIdKey}`, JSON.stringify(value));

      } catch (e) {

        console.error('[BACKOFFICE] failed to save allInstallations to localStorage', e);

      }

    }

    if (pathOrUpdates === 'interiorSpacesData' && Array.isArray(value)) {

      try {

        const clientIdKey = data.id || 'default';

        localStorage.setItem(`mepa_interior_spaces_${clientIdKey}`, JSON.stringify(value));

      } catch (e) { }

    }

    if (pathOrUpdates === 'facadesData' && Array.isArray(value)) {

      try {

        const clientIdKey = data.id || 'default';

        localStorage.setItem(`mepa_facades_data_${clientIdKey}`, JSON.stringify(value));

      } catch (e) { }

    }

    const deletedInstallationId = typeof pathOrUpdates === 'string' && pathOrUpdates === 'installations.__delete__'

      ? String(value && typeof value === 'object' ? (value as any).id : (value || ''))

      : '';

    // Record when an explicit installations.<id> or installations.<id>.<field> update comes from child

    try {

      if (typeof pathOrUpdates === 'string' && pathOrUpdates.startsWith('installations')) {

        const rest = pathOrUpdates.replace(/^installations\./, '');

        const m = rest.match(/^([^\.]+)\.(.+)$/);

        if (m) {

          lastChildInstallationsUpdateRef.current = { id: m[1], field: m[2], ts: Date.now() };

        } else {

          // installations.<field> targeting active

          lastChildInstallationsUpdateRef.current = { id: null, field: rest, ts: Date.now() };

        }

      } else if (typeof pathOrUpdates === 'object') {

        const keys = Object.keys(pathOrUpdates).filter(k => k.startsWith('installations'));

        if (keys.length > 0) {

          const k = keys[0].replace(/^installations\./, '');

          const m = k.match(/^([^\.]+)\.(.+)$/);

          if (m) lastChildInstallationsUpdateRef.current = { id: m[1], field: m[2], ts: Date.now() };

        }

      }

    } catch (e) {

      /* ignore */

    }

    setData((prev) => {

      const newData = JSON.parse(JSON.stringify(prev));



      const applyUpdate = (path: string, val: any) => {

        const keys = path.split('.');

        let current: any = newData;

        for (let i = 0; i < keys.length - 1; i++) {

          if (!current[keys[i]]) {

            current[keys[i]] = {};

          }

          current = current[keys[i]];

        }

        current[keys[keys.length - 1]] = val;

      };



      let newAddressEntered = '';

      if (typeof pathOrUpdates === 'string') {

        if (!deletedInstallationId && !pathOrUpdates.startsWith('installations.')) {
          applyUpdate(pathOrUpdates, value !== undefined ? value : '');
        }

        if (pathOrUpdates === 'building_details.field_flags' && value) {
          try {
            const fpq = newData.building_details?.floorplan_questions;
            if (fpq) {
              const parsed = typeof fpq === 'string' ? JSON.parse(fpq) : fpq;
              if (parsed?.v2Dossier) {
                parsed.v2Dossier.fieldFlags = typeof value === 'string' ? JSON.parse(value) : value;
                newData.building_details.floorplan_questions = JSON.stringify(parsed);
              }
            }
          } catch {}
        }

        // Auto-propagate between housing address (Woning) and resident address (Bewoner)

        if (pathOrUpdates === 'algemeen.woning.adres') {

          applyUpdate('algemeen.bewoner.adres', value || '');

          newAddressEntered = value || '';

        }

        if (pathOrUpdates === 'algemeen.woning.postcode') applyUpdate('algemeen.bewoner.postcode', value || '');

        if (pathOrUpdates === 'algemeen.woning.plaats') applyUpdate('algemeen.bewoner.plaats', value || '');

        if (pathOrUpdates === 'algemeen.bewoner.adres') {

          applyUpdate('algemeen.woning.adres', value || '');

          newAddressEntered = value || '';

        }

        if (pathOrUpdates === 'algemeen.bewoner.postcode') applyUpdate('algemeen.woning.postcode', value || '');

        if (pathOrUpdates === 'algemeen.bewoner.plaats') applyUpdate('algemeen.woning.plaats', value || '');

      } else {

        Object.entries(pathOrUpdates).forEach(([path, val]) => {

          if (!path.startsWith('installations.')) {

            applyUpdate(path, val);

          }

          if (path === 'algemeen.woning.adres') {

            applyUpdate('algemeen.bewoner.adres', val);

            newAddressEntered = val;

          }

          if (path === 'algemeen.woning.postcode') applyUpdate('algemeen.bewoner.postcode', val);

          if (path === 'algemeen.woning.plaats') applyUpdate('algemeen.bewoner.plaats', val);

          if (path === 'algemeen.bewoner.adres') {

            applyUpdate('algemeen.woning.adres', val);

            newAddressEntered = val;

          }

          if (path === 'algemeen.bewoner.postcode') applyUpdate('algemeen.woning.postcode', val);

          if (path === 'algemeen.bewoner.plaats') applyUpdate('algemeen.bewoner.plaats', val);

        });

      }



      if (

        newAddressEntered &&

        newAddressEntered.trim() !== '' &&

        initialAddressRef.current &&

        newAddressEntered.trim().toLowerCase() !== initialAddressRef.current.trim().toLowerCase()

      ) {

        const targetAdres = newAddressEntered.trim();

        initialAddressRef.current = targetAdres;

        // CRITICAL FIX: Only call new-address-entry if this is a brand-new unassigned audit with no real ID.

        // If we are editing an existing audit, DO NOT spawn a new audit in the database!

        if (!newData.id || newData.id === 'default' || String(newData.id).startsWith('cli_')) {

          (async () => {

            try {

              const res = await apiRequest('/api/audits/new-address-entry', {

                method: 'POST',

                headers: { 'Content-Type': 'application/json' },

                body: JSON.stringify({

                  client_id: newData.clientId || undefined,

                  adres: targetAdres,

                  postcode: newData.algemeen?.woning?.postcode || newData.algemeen?.bewoner?.postcode || '',

                  plaats: newData.algemeen?.woning?.plaats || newData.algemeen?.bewoner?.plaats || '',

                  full_name: newData.algemeen?.bewoner?.persoon || 'Naamloos'

                })

              });

              if (res && res.id) {

                setData((currPrev: any) => ({

                  ...currPrev,

                  id: res.id,

                  clientId: res.id

                }));

              }

            } catch (e) {

              console.error('Failed to create new audit dossier for address:', e);

            }

          })();

        } else {

          try {

            hasUnsavedChanges.current = true;

          } catch (e) { }

        }

      }



      const isInstallationsUpdate = typeof pathOrUpdates === 'string'

        ? (pathOrUpdates.startsWith('installations') || pathOrUpdates === 'allInstallations')

        : Object.keys(pathOrUpdates).some(k => k.startsWith('installations') || k === 'allInstallations');



      // Detect whether the update explicitly targets an installation id:

      // e.g. 'installations.<id>.<field>' or object keys like that.

      const hasExplicitInstallId = (() => {

        if (typeof pathOrUpdates === 'string') {

          const rest = pathOrUpdates.replace(/^installations\./, '');

          return /^([^\.]+)\./.test(rest);

        }

        return Object.keys(pathOrUpdates).some(k => {

          const r = k.replace(/^installations\./, '');

          return /^([^\.]+)\./.test(r);

        });

      })();



      if (isInstallationsUpdate) {

        try {

          const parentVerwarming = newData.verwarming || [];

          const parentVentilatie = newData.ventilatie || [];

          const parentTapwater = newData.tapwater || [];

          const parentKoeling = newData.koeling || [];

          const parentZonnepanelen = newData.zonnepanelen || [];



          const maxLen = Math.max(

            parentVerwarming.length,

            parentVentilatie.length,

            parentTapwater.length,

            parentKoeling.length,

            parentZonnepanelen.length,

            1

          );



          let activeIdForApply = '';

          try {

            if (typeof pathOrUpdates === 'string' && pathOrUpdates.startsWith('installations.')) {

              const rest = pathOrUpdates.replace(/^installations\./, '');

              const m = rest.match(/^([^\.]+)/);

              if (m && /^\d+$/.test(m[1])) {

                activeIdForApply = m[1];

              }

            }

            if (!activeIdForApply && typeof pathOrUpdates === 'object' && pathOrUpdates !== null) {

              Object.keys(pathOrUpdates).forEach(k => {

                if (k.startsWith('installations.')) {

                  const r = k.replace(/^installations\./, '');

                  const m = r.match(/^([^\.]+)/);

                  if (m && /^\d+$/.test(m[1])) {

                    activeIdForApply = m[1];

                  }

                }

              });

            }

            if (!activeIdForApply) {

              activeIdForApply = localStorage.getItem('installatie_active_id_current') || localStorage.getItem('installatie_active_id') || '1';

            }

          } catch (e) { }



          let savedList: any[] = [];

          if (pathOrUpdates === 'allInstallations' && Array.isArray(value)) {

            savedList = value;

          } else {

            try {

              const clientIdKey = data.id || 'default';

              const saved = localStorage.getItem(`mepa_installations_list_${clientIdKey}`);

              if (saved) {

                const parsed = JSON.parse(saved);

                if (Array.isArray(parsed) && parsed.length > 0) {

                  savedList = parsed;

                }

              }

            } catch (e) { }

            if (savedList.length === 0 && Array.isArray(newData.allInstallations) && newData.allInstallations.length > 0) {

              savedList = newData.allInstallations;

            }

          }



          if (deletedInstallationId) {

            savedList = savedList.filter((inst: any) => String(inst.id) !== deletedInstallationId);

          }



          const localInstList = [];

          const count = savedList.length > 0

            ? savedList.length

            : maxLen;

          for (let i = 0; i < count; i++) {

            const savedItem = savedList[i] || {};



            const instId = savedItem.id || String(i + 1);



            const verw = parentVerwarming.find((x: any) => String(x.installation_id) === String(instId))

              || (savedItem.dbVerwarmingId ? parentVerwarming.find((x: any) => x.id === savedItem.dbVerwarmingId) : null)

              || (parentVerwarming[i] && !parentVerwarming[i].installation_id ? parentVerwarming[i] : {});



            const vent = parentVentilatie.find((x: any) => String(x.installation_id) === String(instId))

              || (savedItem.dbVentilatieId ? parentVentilatie.find((x: any) => x.id === savedItem.dbVentilatieId) : null)

              || (parentVentilatie[i] && !parentVentilatie[i].installation_id ? parentVentilatie[i] : {});



            const tap = parentTapwater.find((x: any) => String(x.installation_id) === String(instId))

              || (savedItem.dbTapwaterId ? parentTapwater.find((x: any) => x.id === savedItem.dbTapwaterId) : null)

              || (parentTapwater[i] && !parentTapwater[i].installation_id ? parentTapwater[i] : {});



            const koel = parentKoeling.find((x: any) => String(x.installation_id) === String(instId))

              || (savedItem.dbKoelingId ? parentKoeling.find((x: any) => x.id === savedItem.dbKoelingId) : null)

              || (parentKoeling[i] && !parentKoeling[i].installation_id ? parentKoeling[i] : {});



            const zon = parentZonnepanelen.find((x: any) => String(x.installation_id) === String(instId))

              || (savedItem.dbZonnepanelenId ? parentZonnepanelen.find((x: any) => x.id === savedItem.dbZonnepanelenId) : null)

              || (parentZonnepanelen[i] && !parentZonnepanelen[i].installation_id ? parentZonnepanelen[i] : {});



            const fieldFlagsVal = typeof pathOrUpdates === 'string' && (

              pathOrUpdates === 'installations.field_flags' ||

              pathOrUpdates.endsWith('.field_flags')

            )

              ? value

              : (savedItem.field_flags || verw.field_flags || vent.field_flags || tap.field_flags || koel.field_flags || zon.field_flags);



            // Collect any photo arrays or selection index properties stored on the parent items

            const extraDetails = {};

            [verw, vent, tap, koel, zon].forEach(item => {

              Object.keys(item).forEach(key => {

                if (key.startsWith('files_') || key.toLowerCase().includes('photoindex')) {

                  extraDetails[key] = item[key];

                }

              });

            });



            try {

              const activeInst = localInstList.find((it: any) => String(it.id) === String(activeIdForApply));

              if (activeInst) {

                newData.installations = activeInst.details || {};

              }

            } catch (e) { }



            const activeCats: string[] = ['Ventilatie', 'Verwarming', 'Tapwater'];

            if (koel && (koel.id || koel.merk_type || (koel.systeem && koel.systeem !== 'Niet aanwezig') || koel.type_installatie)) {

              if (!activeCats.includes('Koeling')) activeCats.push('Koeling');

            }

            if (zon && (zon.id || zon.merk_type || zon.systeem || zon.aantal || zon.wattpiekvermogen)) {

              if (!activeCats.includes('Zonne-panelen')) activeCats.push('Zonne-panelen');

            }



            localInstList.push({

              id: instId,

              dbVerwarmingId: savedItem.dbVerwarmingId || verw.id,

              dbVentilatieId: savedItem.dbVentilatieId || vent.id,

              dbTapwaterId: savedItem.dbTapwaterId || tap.id,

              dbKoelingId: savedItem.dbKoelingId || koel.id,

              dbZonnepanelenId: savedItem.dbZonnepanelenId || zon.id,

              field_flags: fieldFlagsVal,

              activeCategories: savedItem.activeCategories || activeCats,

              ventilatieName: savedItem.ventilatieName || vent.merk_type || '',

              verwarmingName: savedItem.verwarmingName || verw.merk_type || '',

              tapwaterName: savedItem.tapwaterName || tap.merk_type || '',

              koelingName: savedItem.koelingName || koel.merk_type || '',

              zonneName: savedItem.zonneName || zon.merk_type || '',

              details: {

                ...extraDetails,

                ventSysteem: savedItem.details?.ventSysteem ?? vent.systeem,

                ventMerkType: savedItem.details?.ventMerkType ?? vent.merk_type,

                ventSpecsBcrg: savedItem.details?.ventSpecsBcrg ?? vent.specs_bcrg,

                ventVentilatiesysteem: savedItem.details?.ventVentilatiesysteem ?? vent.ventilatiesysteem,

                ventSubsysteem: savedItem.details?.ventSubsysteem ?? vent.subsysteem,

                ventLuchtdichtheid: savedItem.details?.ventLuchtdichtheid ?? vent.luchtdichtheid,

                ventVentilatoren: savedItem.details?.ventVentilatoren ?? vent.ventilatoren,

                ventFlowRate: savedItem.details?.ventFlowRate ?? vent.flow_rate,

                ventTypeVentilator: savedItem.details?.ventTypeVentilator ?? vent.type_ventilator,

                ventCode: savedItem.details?.ventCode ?? vent.code,

                ventDemandControl: savedItem.details?.ventDemandControl ?? vent.demand_control,

                ventIdentiekeSystemen: savedItem.details?.ventIdentiekeSystemen ?? vent.identieke_systemen,

                ventHrEfficiency: savedItem.details?.ventHrEfficiency ?? vent.hr_efficiency,

                ventNomPower: savedItem.details?.ventNomPower ?? vent.nom_power,

                ventMotorType: savedItem.details?.ventMotorType ?? vent.motor_type,

                ventFabrication: savedItem.details?.ventFabrication ?? vent.fabrication,

                ventBypass: savedItem.details?.ventBypass ?? vent.bypass,

                ventTypeToestel: savedItem.details?.ventTypeToestel ?? vent.type_toestel,

                ventPhotoUrl: savedItem.details?.ventPhotoUrl ?? vent.photo_url,



                verwarmSysteem: savedItem.details?.verwarmSysteem ?? verw.systeem,

                verwarmMerkType: savedItem.details?.verwarmMerkType ?? verw.merk_type,

                verwarmSpecsBcrg: savedItem.details?.verwarmSpecsBcrg ?? verw.specs_bcrg,

                verwarmTypeopwekker: savedItem.details?.verwarmTypeopwekker ?? verw.type_opwekker,

                verwarmTypeToestel: savedItem.details?.verwarmTypeToestel ?? verw.type_toestel,

                verwarmDistributiemedium: savedItem.details?.verwarmDistributiemedium ?? verw.distributiemedium,

                verwarmWatertemprater: savedItem.details?.verwarmWatertemprater ?? verw.water_temp,

                verwarmAfgiftesysteem: savedItem.details?.verwarmAfgiftesysteem ?? verw.afgiftesysteem,

                verwarmCode: savedItem.details?.verwarmCode ?? verw.code,

                verwarmRegeling: savedItem.details?.verwarmRegeling ?? verw.regeling,

                verwarmIdentiekeSystemen: savedItem.details?.verwarmIdentiekeSystemen ?? verw.identieke_systemen,

                verwarmDistributietype: savedItem.details?.verwarmDistributietype ?? verw.distributietype,

                verwarmHrKlasse: savedItem.details?.verwarmHrKlasse ?? verw.hr_klasse,

                verwarmPower: savedItem.details?.verwarmPower ?? verw.power,

                verwarmWaterzijdigIngeeregeld: savedItem.details?.verwarmWaterzijdigIngeeregeld ?? verw.waterzijdig_ingeregeld,

                verwarmPhotoUrl: savedItem.details?.verwarmPhotoUrl ?? verw.photo_url,



                tapSysteem: savedItem.details?.tapSysteem ?? tap.systeem,

                tapMerkType: savedItem.details?.tapMerkType ?? tap.merk_type,

                tapSpecsBcrg: savedItem.details?.tapSpecsBcrg ?? tap.specs_bcrg,

                tapTypeInstallatie: savedItem.details?.tapTypeInstallatie ?? tap.type_installatie,

                tapTypeOpwekker: savedItem.details?.tapTypeOpwekker ?? tap.type_opwekker,

                tapTypeToestel: savedItem.details?.tapTypeToestel ?? tap.type_toestel,

                tapCode: savedItem.details?.tapCode ?? tap.code,

                tapAfgifteKeuken: savedItem.details?.tapAfgifteKeuken ?? tap.afgifte_keuken,

                tapAfgifteBadkamer: savedItem.details?.tapAfgifteBadkamer ?? tap.afgifte_badkamer,

                tapCirculatieleiding: savedItem.details?.tapCirculatieleiding ?? tap.circulatieleiding,

                tapDwtw: savedItem.details?.tapDwtw ?? tap.dwtw,

                tapIdentiekeSystemen: savedItem.details?.tapIdentiekeSystemen ?? tap.identieke_systemen,

                tapPhotoUrl: savedItem.details?.tapPhotoUrl ?? tap.photo_url,



                koelSysteem: savedItem.details?.koelSysteem ?? koel.systeem,

                koelMerkType: savedItem.details?.koelMerkType ?? koel.merk_type,

                koelSpecsBcrg: savedItem.details?.koelSpecsBcrg ?? koel.specs_bcrg,

                koelTypeInstallatie: savedItem.details?.koelTypeInstallatie ?? koel.type_installatie,

                koelExpansie: savedItem.details?.koelExpansie ?? koel.expansie,

                koelCode: savedItem.details?.koelCode ?? koel.code,

                koelDistributiemedium: savedItem.details?.koelDistributiemedium ?? koel.distributiemedium,

                koelWatertemprater: savedItem.details?.koelWatertemprater ?? koel.water_temp,

                koelAfgiftesysteem: savedItem.details?.koelAfgiftesysteem ?? koel.afgiftesysteem,

                koelRegeling: savedItem.details?.koelRegeling ?? koel.regeling,

                koelIdentiekeSystemen: savedItem.details?.koelIdentiekeSystemen ?? koel.identieke_systemen,

                koelGeneratorsCount: savedItem.details?.koelGeneratorsCount ?? koel.generators_count,

                koelMainCirculationPump: savedItem.details?.koelMainCirculationPump ?? koel.main_circulation_pump,

                koelTypeToestel: savedItem.details?.koelTypeToestel ?? koel.type_toestel,

                koelPhotoUrl: savedItem.details?.koelPhotoUrl ?? koel.photo_url,



                zonSysteem: savedItem.details?.zonSysteem ?? zon.systeem,

                zonMerkType: savedItem.details?.zonMerkType ?? zon.merk_type,

                zonSpecsBcrg: savedItem.details?.zonSpecsBcrg ?? zon.specs_bcrg,

                zonAantal: savedItem.details?.zonAantal ?? zon.aantal,

                zonHellingshook: savedItem.details?.zonHellingshook ?? zon.hellingshook,

                zonCode: savedItem.details?.zonCode ?? zon.code,

                zonOppPerPanelen: savedItem.details?.zonOppPerPanelen ?? zon.opp_per_panelen,

                zonWattpiekvermogen: savedItem.details?.zonWattpiekvermogen ?? zon.wattpiekvermogen,

                zonBouwintegratie: savedItem.details?.zonBouwintegratie ?? zon.bouwintegratie,

                zonIdentiekeSystemen: savedItem.details?.zonIdentiekeSystemen ?? zon.identieke_systemen,

                zonTypeToestel: savedItem.details?.zonTypeToestel ?? zon.type_toestel,

                zonOrientatie: savedItem.details?.zonOrientatie ?? zon.orientatie,

                zonPhotoUrl: savedItem.details?.zonPhotoUrl ?? zon.photo_url

              }

            });

          }



          const explicitIds = localInstList.map((it: any) => String(it.id));

          const updatedInstList = localInstList.map((inst: any) => {

            // Compute detailsUpdate per installation. Support paths like

            // 'installations.<id>.<field>' or 'installations' or 'installations.<field>'

            let detailsUpdate: any = {};

            if (typeof pathOrUpdates === 'string') {

              if (pathOrUpdates === 'installations') {

                const activeIdForApply = localStorage.getItem('installatie_active_id_current') || localStorage.getItem('installatie_active_id') || '1';

                if (String(inst.id) === String(activeIdForApply)) {

                  detailsUpdate = value;

                }

              } else {

                const rest = pathOrUpdates.replace(/^installations\./, '');

                const m = rest.match(/^([^\.]+)\.(.+)$/);

                if (m) {

                  const targetId = m[1];

                  const field = m[2];

                  if (String(inst.id) === String(targetId)) {

                    detailsUpdate = { [field]: value };

                  } else {

                    detailsUpdate = {};

                  }

                } else {

                  // rest has no dot. It can be either a field name (installations.<field>)

                  // or an explicit installation id (installations.<id>). Detect by checking

                  // if `rest` matches any known installation id from localInstList.

                  if (explicitIds.includes(rest)) {

                    // treat as installations.<id> -> assign entire details object

                    if (String(inst.id) === String(rest)) {

                      detailsUpdate = value;

                    } else {

                      detailsUpdate = {};

                    }

                  } else {

                    // treat as field name, apply to active installation

                    const activeIdForApply = localStorage.getItem('installatie_active_id_current') || localStorage.getItem('installatie_active_id') || '1';

                    if (String(inst.id) === String(activeIdForApply)) {

                      detailsUpdate = { [rest]: value };

                    } else {

                      detailsUpdate = {};

                    }

                  }

                }

              }

            } else {

              // object updates: support keys like 'installations.<id>.<field>' and 'installations.<field>'

              const acc: any = {};

              Object.keys(pathOrUpdates).forEach(k => {

                if (k.startsWith('installations.')) {

                  const r = k.replace(/^installations\./, '');

                  const m = r.match(/^([^\.]+)\.(.+)$/);

                  if (m) {

                    const targetId = m[1];

                    const field = m[2];

                    if (String(inst.id) === String(targetId)) {

                      acc[field] = (pathOrUpdates as any)[k];

                    }

                  } else {

                    const activeIdForApply = localStorage.getItem('installatie_active_id_current') || localStorage.getItem('installatie_active_id') || '1';

                    if (String(inst.id) === String(activeIdForApply)) {

                      acc[r] = (pathOrUpdates as any)[k];

                    }

                  }

                }

              });

              detailsUpdate = acc;

            }



            return {

              ...inst,

              details: {

                ...(inst.details || {}),

                ...detailsUpdate

              }

            };

          });

          const activeIdAfterUpdate = activeIdForApply || localStorage.getItem('installatie_active_id_current') || localStorage.getItem('installatie_active_id') || '1';

          const activeInstallationAfterUpdate = updatedInstList.find((inst: any) =>

            String(inst.id) === String(activeIdAfterUpdate)

          );

          if (activeInstallationAfterUpdate) {

            newData.installations = activeInstallationAfterUpdate.details || {};

          }

          newData.verwarming = updatedInstList
            .filter((inst: any) => (inst.activeCategories || ['Ventilatie', 'Verwarming', 'Tapwater']).includes('Verwarming'))
            .map((inst: any) => {

              const extraFields = {};

              if (inst.details) {

                Object.keys(inst.details).forEach(key => {

                  if (key.startsWith('files_') || key.toLowerCase().includes('photoindex')) {

                    extraFields[key] = inst.details[key];

                  }

                });

              }

              return {

                id: inst.dbVerwarmingId || inst.id,

                installation_id: String(inst.id),

                systeem: inst.details?.verwarmSysteem,

                merk_type: inst.details?.verwarmMerkType,

                specs_bcrg: inst.details?.verwarmSpecsBcrg,

                type_opwekker: inst.details?.verwarmTypeopwekker,

                type_toestel: inst.details?.verwarmTypeToestel,

                distributiemedium: inst.details?.verwarmDistributiemedium,

                water_temp: inst.details?.verwarmWatertemprater,

                afgiftesysteem: inst.details?.verwarmAfgiftesysteem,

                code: inst.details?.verwarmCode,

                regeling: inst.details?.verwarmRegeling,

                identieke_systemen: inst.details?.verwarmIdentiekeSystemen,

                distributietype: inst.details?.verwarmDistributietype,

                hr_klasse: inst.details?.verwarmHrKlasse,

                power: inst.details?.verwarmPower,

                waterzijdig_ingeregeld: inst.details?.verwarmWaterzijdigIngeeregeld,

                field_flags: inst.field_flags || inst.details?.field_flags,

                photo_url: inst.details?.verwarmPhotoUrl,

                ...extraFields

              };

            });

          newData.ventilatie = updatedInstList
            .filter((inst: any) => (inst.activeCategories || ['Ventilatie', 'Verwarming', 'Tapwater']).includes('Ventilatie'))
            .map((inst: any) => {

              const extraFields = {};

              if (inst.details) {

                Object.keys(inst.details).forEach(key => {

                  if (key.startsWith('files_') || key.toLowerCase().includes('photoindex')) {

                    extraFields[key] = inst.details[key];

                  }

                });

              }

              return {

                id: inst.dbVentilatieId || inst.id,

                installation_id: String(inst.id),

                systeem: inst.details?.ventSysteem,

                merk_type: inst.details?.ventMerkType,

                specs_bcrg: inst.details?.ventSpecsBcrg,

                ventilatiesysteem: inst.details?.ventVentilatiesysteem,

                subsysteem: inst.details?.ventSubsysteem,

                luchtdichtheid: inst.details?.ventLuchtdichtheid,

                ventilatoren: inst.details?.ventVentilatoren,

                flow_rate: inst.details?.ventFlowRate,

                type_ventilator: inst.details?.ventTypeVentilator,

                code: inst.details?.ventCode,

                demand_control: inst.details?.ventDemandControl,

                identieke_systemen: inst.details?.ventIdentiekeSystemen,

                hr_efficiency: inst.details?.ventHrEfficiency,

                nom_power: inst.details?.ventNomPower,

                motor_type: inst.details?.ventMotorType,

                fabrication: inst.details?.ventFabrication,

                bypass: inst.details?.ventBypass,

                type_toestel: inst.details?.ventTypeToestel,

                field_flags: inst.field_flags || inst.details?.field_flags,

                photo_url: inst.details?.ventPhotoUrl,

                ...extraFields

              };

            });

          newData.tapwater = updatedInstList
            .filter((inst: any) => (inst.activeCategories || ['Ventilatie', 'Verwarming', 'Tapwater']).includes('Tapwater'))
            .map((inst: any) => {

              const extraFields = {};

              if (inst.details) {

                Object.keys(inst.details).forEach(key => {

                  if (key.startsWith('files_') || key.toLowerCase().includes('photoindex')) {

                    extraFields[key] = inst.details[key];

                  }

                });

              }

              return {

                id: inst.dbTapwaterId || inst.id,

                installation_id: String(inst.id),

                systeem: inst.details?.tapSysteem,

                merk_type: inst.details?.tapMerkType,

                specs_bcrg: inst.details?.tapSpecsBcrg,

                type_installatie: inst.details?.tapTypeInstallatie,

                type_opwekker: inst.details?.tapTypeOpwekker,

                type_toestel: inst.details?.tapTypeToestel,

                code: inst.details?.tapCode,

                afgifte_keuken: inst.details?.tapAfgifteKeuken,

                afgifte_badkamer: inst.details?.tapAfgifteBadkamer,

                circulatieleiding: inst.details?.tapCirculatieleiding,

                dwtw: inst.details?.tapDwtw,

                identieke_systemen: inst.details?.tapIdentiekeSystemen,

                field_flags: inst.field_flags || inst.details?.field_flags,

                photo_url: inst.details?.tapPhotoUrl,

                ...extraFields

              };

            });

          newData.koeling = updatedInstList
            .filter((inst: any) => (inst.activeCategories || []).includes('Koeling'))
            .map((inst: any) => {

              const extraFields = {};

              if (inst.details) {

                Object.keys(inst.details).forEach(key => {

                  if (key.startsWith('files_') || key.toLowerCase().includes('photoindex')) {

                    extraFields[key] = inst.details[key];

                  }

                });

              }

              return {

                id: inst.dbKoelingId || inst.id,

                installation_id: String(inst.id),

                systeem: inst.details?.koelSysteem,

                merk_type: inst.details?.koelMerkType,

                specs_bcrg: inst.details?.koelSpecsBcrg,

                type_installatie: inst.details?.koelTypeInstallatie,

                expansie: inst.details?.koelExpansie,

                code: inst.details?.koelCode,

                distributiemedium: inst.details?.koelDistributiemedium,

                water_temp: inst.details?.koelWatertemprater,

                afgiftesysteem: inst.details?.koelAfgiftesysteem,

                regeling: inst.details?.koelRegeling,

                identieke_systemen: inst.details?.koelIdentiekeSystemen,

                generators_count: inst.details?.koelGeneratorsCount,

                main_circulation_pump: inst.details?.koelMainCirculationPump,

                type_toestel: inst.details?.koelTypeToestel,

                field_flags: inst.field_flags || inst.details?.field_flags,

                photo_url: inst.details?.koelPhotoUrl,

                ...extraFields

              };

            });

          newData.zonnepanelen = updatedInstList
            .filter((inst: any) => (inst.activeCategories || []).includes('Zonne-panelen') || (inst.activeCategories || []).includes('Zonnepanelen'))
            .map((inst: any) => {

              const extraFields = {};

              if (inst.details) {

                Object.keys(inst.details).forEach(key => {

                  if (key.startsWith('files_') || key.toLowerCase().includes('photoindex')) {

                    extraFields[key] = inst.details[key];

                  }

                });

              }

              return {

                id: inst.dbZonnepanelenId || inst.id,

                installation_id: String(inst.id),

                systeem: inst.details?.zonSysteem,

                merk_type: inst.details?.zonMerkType,

                specs_bcrg: inst.details?.zonSpecsBcrg,

                aantal: inst.details?.zonAantal,

                hellingshook: inst.details?.zonHellingshook,

                code: inst.details?.zonCode,

                opp_per_panelen: inst.details?.zonOppPerPanelen,

                wattpiekvermogen: inst.details?.zonWattpiekvermogen,

                bouwintegratie: inst.details?.zonBouwintegratie,

                identieke_systemen: inst.details?.zonIdentiekeSystemen,

                type_toestel: inst.details?.zonTypeToestel,

                orientatie: inst.details?.zonOrientatie,

                field_flags: inst.field_flags || inst.details?.field_flags,

                photo_url: inst.details?.zonPhotoUrl,

                ...extraFields

              };

            });

          newData.allInstallations = updatedInstList;
          try {
            const clientIdKey = data.id || 'default';
            localStorage.setItem(`mepa_installations_list_${clientIdKey}`, JSON.stringify(updatedInstList));
          } catch (e) { }

        } catch (e) {

          console.error('Failed to sync installations arrays in handleDataChange:', e);

        }

      }



      // Normalize potential keyed installations object (e.g., { '1': {...} })

      try {

        if (newData.installations && typeof newData.installations === 'object') {

          const keys = Object.keys(newData.installations);

          const numericKeys = keys.filter(k => /^\d+$/.test(k));

          if (numericKeys.length > 0) {

            const activeId = localStorage.getItem('installatie_active_id_current') || localStorage.getItem('installatie_active_id') || numericKeys[0];

            if (newData.installations[activeId]) {

              console.log('[BACKOFFICE] normalizing newData.installations using activeId=', activeId);

              newData.installations = newData.installations[activeId];

            } else if (numericKeys.length === 1) {

              newData.installations = newData.installations[numericKeys[0]];

            } else {

              newData.installations = newData.installations[numericKeys[0]];

            }

          }

        }

      } catch (e) {

        console.error('[BACKOFFICE] failed to normalize installations', e);

      }

      if (Array.isArray(newData.allInstallations) && newData.allInstallations.length > 0) {
        const activeId = localStorage.getItem('installatie_active_id_current') || localStorage.getItem('installatie_active_id') || '1';
        const activeInst = newData.allInstallations.find((i: any) => String(i.id) === String(activeId)) || newData.allInstallations[0];
        if (activeInst && activeInst.details) {
          newData.installations = activeInst.details;
        }
      }



      return newData;

    });

    try {

      hasUnsavedChanges.current = true;

    } catch (e) { }

  };



  const handleAddGboT = () => {
    try {
      hasUnsavedChanges.current = true;
      setHasUnsavedChangesState(true);

    } catch (e) { }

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
    try {
      hasUnsavedChanges.current = true;
      setHasUnsavedChangesState(true);

    } catch (e) { }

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
    try {
      hasUnsavedChanges.current = true;
      setHasUnsavedChangesState(true);
    } catch (e) { }
    setData((prev) => ({ ...prev, constructies }));
  };

  const handleKozijnChange = (kozijnen: any[]) => {
    try {
      hasUnsavedChanges.current = true;
      setHasUnsavedChangesState(true);
    } catch (e) { }
    setData((prev) => ({ ...prev, kozijnen }));
  };

  const handleOverstekChange = (overstek: any) => {
    try {
      hasUnsavedChanges.current = true;
      setHasUnsavedChangesState(true);
    } catch (e) { }
    setData((prev) => ({ ...prev, overstek }));
  };



  const handleBulkDataUpdate = (extractedData: Partial<InspectionData>) => {
    try {
      hasUnsavedChanges.current = true;
      setHasUnsavedChangesState(true);

    } catch (e) { }

    setData((prev) => {

      const merged = { ...prev };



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

        if (extractedData.algemeen.technical) {

          merged.algemeen.technical = { ...merged.algemeen.technical, ...extractedData.algemeen.technical };

        }

      }



      return merged;

    });

  };



  const renderPlaceholder = (title: string, description: string) => {

    return (

      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-10rem)] p-6 bg-[#f4f7f5] text-center font-sans">

        <div className="bg-white border border-outline-variant/10 p-10 rounded-2xl shadow-sm max-w-lg flex flex-col items-center gap-5">

          <div className="p-4 bg-emerald-50 rounded-full text-primary animate-pulse">

            <span className="text-3xl">🚧</span>

          </div>

          <h2 className="text-2xl font-black text-on-surface tracking-tight">{title}</h2>

          <span className="px-3 py-1 bg-amber-50 text-amber-700 border border-amber-200/50 rounded-full text-[10px] font-black uppercase tracking-wider">

            Komt Binnenkort / In Ontwikkeling

          </span>

          <p className="text-xs text-on-surface-variant/60 font-bold leading-relaxed">

            {description}

          </p>

          <div className="h-px bg-outline-variant/10 w-full my-1" />

          <button

            type="button"

            onClick={() => setCurrentView('inventory')}

            className="px-5 py-2.5 bg-primary text-white text-xs font-black rounded-xl hover:bg-primary-dark transition-all cursor-pointer uppercase tracking-wider"

          >

            Terug naar Dossieroverzicht

          </button>

        </div>

      </div>

    );

  };



  const renderView = () => {

    switch (currentView) {

      case 'inventory':

        return (

          <InventoryView

            userName={userProfile?.full_name || userName}

            onStartAudit={async (clientRecord) => {

              let initialDossier = { ...INITIAL_DATA };

              if (clientRecord.id && !clientRecord.id.startsWith('cli_')) {

                try {

                  const apiData = await apiRequest(`/api/audits/${clientRecord.id}`);
                  const bd = apiData.building_details || {};
                  const bdOwner = apiData.building_details_owner || {};
                  const cl = apiData.client || {};



                  let v2InteriorSpaces: any[] | undefined = undefined;

                  let v2FacadesData: any[] | undefined = undefined;

                  let v2ProtocolVersion: string | undefined = undefined;

                  let v2DossierFromFpq: any = undefined;

                  if (bd.floorplan_questions) {

                    try {

                      const v2Parsed = typeof bd.floorplan_questions === 'string' ? JSON.parse(bd.floorplan_questions) : bd.floorplan_questions;

                      if (Array.isArray(v2Parsed.interiorSpacesData) && v2Parsed.interiorSpacesData.length > 0) {

                        v2InteriorSpaces = v2Parsed.interiorSpacesData;

                      }

                      if (Array.isArray(v2Parsed.facadesData) && v2Parsed.facadesData.length > 0) {

                        v2FacadesData = v2Parsed.facadesData;

                      }

                      if (v2Parsed.v2Dossier && typeof v2Parsed.v2Dossier === 'object') {

                        v2DossierFromFpq = v2Parsed.v2Dossier;

                        if (v2Parsed.v2Dossier.protocolVersion) {

                          v2ProtocolVersion = v2Parsed.v2Dossier.protocolVersion;

                        }

                      }

                    } catch (e) { }

                  }



                  initialDossier = {

                    ...initialDossier,

                    id: apiData.id,

                    status: apiData.status,

                    clientId: cl.id || apiData.client_id || apiData.id || clientRecord.id,

                    streetviewUrl: bd.streetview_url || bd.streetviewUrl || undefined,

                    streetview_url: bd.streetview_url || bd.streetviewUrl || undefined,

                    building_details: bd,

                    bid_intern: apiData.bid_intern || null,

                    client: cl || null,

                    inspector: apiData.inspector || null,

                    floorplan_questions: bd?.floorplan_questions || null,

                    algemeen: {

                      field_flags: bd.field_flags || '',

                      woning: {
                        bouwfase: bd.bouwfase || bdOwner.bouwfase || 'Bestaande bouw',
                        opname: bd.opname || bdOwner.opname || 'Basisopname',
                        adres: bd.adres || bdOwner.adres || cl.address || clientRecord.address || '',
                        gebouwtype: bdOwner.gebouwtype || bd.gebouwtype || 'Woonhuis',
                        subtype: bdOwner.subtype || bdOwner.ligging || bd.subtype || bd.ligging || 'Eengezinswoning',
                        ligging: bdOwner.ligging || bd.ligging || 'Tussenwoning',
                        daktype: bdOwner.daktype || bd.daktype || 'Zadeldek',
                        gebouwhoogte: bdOwner.gebouwhoogte || bd.gebouwhoogte || '8.5',
                        postcode: bd.postcode || bdOwner.postcode || cl.postcode || '',
                        pandId: bd.pand_id || bdOwner.pand_id || '',
                        vboId: bd.vbo_id || bdOwner.vbo_id || '',
                        plaats: bd.plaats || bdOwner.plaats || cl.woonplaats || '',
                        wijk: bdOwner.wijk || bd.wijk || '',
                        gemeent: bdOwner.gemeent || bd.gemeent || '',
                        technischComplex: bd.technisch_complex || bdOwner.technisch_complex || '',
                        financieelComplex: bd.financieel_complex || bdOwner.financieel_complex || '',
                        svbStatus: bd.svb_status || bdOwner.svb_status || '',
                        bron: bd.bron || bdOwner.bron || 'BAG',
                        floorConstructieType: bd.vloeren_type || bdOwner.vloeren_type || '',
                        wallConstructieType: bd.wanden_type || bdOwner.wanden_type || '',
                        bouwjaar: bdOwner.bouwjaar || bd.bouwjaar || '',
                        number_of_floors: bdOwner.number_of_floors !== undefined && bdOwner.number_of_floors !== null ? bdOwner.number_of_floors : (bd.number_of_floors !== undefined && bd.number_of_floors !== null ? bd.number_of_floors : 2),
                        basement: bdOwner.basement || bd.basement || '',
                        crawling_space: bdOwner.crawling_space || bd.crawling_space || '',
                        renovation_status: bdOwner.renovation_status || bd.renovation_status || '',
                        renovation_year: bdOwner.renovation_year || bd.renovation_year || '',
                        has_floor_plans: bdOwner.has_floor_plans || bd.has_floor_plans || ''
                      },
                      bewoner: {
                        nummer: '1',
                        persoon: cl.full_name || cl.name || clientRecord.fullName || bdOwner.naam || (cl.user ? cl.user.full_name : '') || '',
                        adres: cl.address || cl.adres || bdOwner.adres || bd.adres || clientRecord.address || '',
                        postcode: cl.postcode || bdOwner.postcode || bd.postcode || '',
                        plaats: cl.woonplaats || cl.city || cl.plaats || bdOwner.plaats || bd.plaats || '',
                        telefoon: cl.phone || cl.phone_number || cl.telefoon || clientRecord.phoneNumber || (cl.user ? cl.user.phone_number : '') || '',
                        email: cl.email || clientRecord.email || (cl.user ? cl.user.email : '') || ''
                      },

                      inspector: {

                        adviseur: apiData.inspector?.full_name || '',

                        adres: apiData.inspector?.company_address || '',

                        postcode: apiData.inspector?.company_postcode || '',

                        plaats: apiData.inspector?.company_city || '',

                        telefoon: apiData.inspector?.phone_number || '',

                        email: apiData.inspector?.email || '',

                        certificaathouder: cl.certificaathouder || '',

                        gebruiker: apiData.inspector?.email ? apiData.inspector.email.split('@')[0] : '',

                        opnamedatum: apiData.inspection_date?.split('T')[0] || '',

                        invoerdatum: apiData.created_at?.split('T')[0] || ''

                      },

                      technical: {

                        gboTs: (() => {

                          if (!bd.gbo_ts) return [''];

                          if (Array.isArray(bd.gbo_ts)) return bd.gbo_ts;

                          try {

                            const parsed = JSON.parse(bd.gbo_ts);

                            return Array.isArray(parsed) ? parsed : [String(parsed)];

                          } catch {

                            return bd.gbo_ts.includes(',') ? bd.gbo_ts.split(',').map((s: string) => s.trim()) : [bd.gbo_ts];

                          }

                        })(),

                        leidingdoorvoeren: bd.leitungdoorvoeren || '',

                        aantal: bd.aantal !== null && bd.aantal !== undefined ? String(bd.aantal) : '',

                        avr: bd.aantal_avr || ''

                      },

                      bidIntern: {

                        fullName: apiData.bid_intern?.full_name || '',

                        phoneNumber: apiData.bid_intern?.phone_number || '',

                        email: apiData.bid_intern?.email || '',

                        contactAddress: apiData.bid_intern?.company_address || ''

                      }

                    },

                    constructies: (apiData.constructies && apiData.constructies.length > 0)
                      ? apiData.constructies.map((c: any) => ({
                        id: c.id,
                        type: c.type,
                        naam: c.naam,
                        invoer: c.invoer,
                        isolatie: c.isolatie,
                        dikte: c.dikte,
                        rc: c.rc,
                        uWaarde: c.u_waarde,
                        dakType: c.dak_type,
                        orientation: c.orientation,
                        kozijn: c.kozijn,
                        glas: c.glas,
                        merk: c.merk,
                        bouwjaar: c.bouwjaar,
                        oppervlakte: c.oppervlakte,
                        perimeter: c.perimeter,
                        hellingshoek: c.hellingshoek,
                        grenstAan: c.grenst_aan,
                        photoUrl: c.photo_url,
                        photoTag: c.photo_tag,
                        uNiet: c.u_niet,
                        uGren: c.u_gren,
                        g: c.g_value,
                        field_flags: c.field_flags
                      }))
                      : [],

                    kozijnen: (apiData.kozijnen && apiData.kozijnen.length > 0)
                      ? apiData.kozijnen.map((k: any) => {
                        const linkedC = (apiData.constructies || []).find((c: any) => c.id === k.constructie_id);
                        const displayUrl = k.photo_url ? getPhotoDisplayUrl(k.photo_url) : (linkedC && linkedC.photo_url ? getPhotoDisplayUrl(linkedC.photo_url) : undefined);
                        return {
                          id: k.id,
                          gevel: k.gevel,
                          naam: k.naam,
                          width: k.width,
                          height: k.height,
                          area: k.area,
                          constructieId: k.constructie_id,
                          field_flags: k.field_flags,
                          photoUrl: displayUrl,
                          photos: displayUrl ? [displayUrl] : []
                        };
                      })
                      : [],

                    verwarming: apiData.verwarming || null,
                    ventilatie: apiData.ventilatie || null,
                    tapwater: apiData.tapwater || null,
                    koeling: apiData.koeling || null,
                    zonnepanelen: apiData.zonnepanelen || null,
                    photos: apiData.photos || [],

                    bouwkundigRows: (apiData.bouwkundig_rows && apiData.bouwkundig_rows.length > 0)
                      ? apiData.bouwkundig_rows.map((b: any) => ({
                        id: b.id,
                        constructieId: b.constructie_id,
                        type: b.type,
                        naam: b.naam,
                        gevel: b.gevel,
                        orientation: b.orientation,
                        grenstAan: b.grenst_aan,
                        breedte: b.breedte,
                        hoogte: b.hoogte,
                        oppervlakte: b.oppervlakte,
                        hellingshoek: b.hellingshoek,
                        perimeter: b.perimeter,
                        invoer: b.invoer,
                        rc: b.rc,
                        kozijnArea: b.kozijn_area,
                        kozijnIds: (() => {
                          try {
                            return b.kozijn_ids ? JSON.parse(b.kozijn_ids) : [];
                          } catch {
                            return b.kozijn_ids ? b.kozijn_ids.split(',').map((s: string) => s.trim()) : [];
                          }
                        })(),
                        fieldFlags: (() => {
                          if (!b.field_flags) return undefined;
                          try {
                            const p = JSON.parse(b.field_flags);
                            return typeof p === 'object' ? p : b.field_flags;
                          } catch {
                            return b.field_flags;
                          }
                        })(),
                        field_flags: b.field_flags || undefined
                      }))
                      : [],

                    kozijnenLibrary: (apiData.kozijnen_library && apiData.kozijnen_library.length > 0)
                      ? apiData.kozijnen_library.map((kl: any) => ({
                        id: kl.id,
                        naam: kl.naam,
                        width: kl.width,
                        height: kl.height,
                        area: kl.area,
                        constructie: kl.constructie
                      }))
                      : [],

                    overstekRows: (apiData.overstek_rows && apiData.overstek_rows.length > 0)
                      ? apiData.overstek_rows.map((o: any) => ({
                        id: o.id,
                        folder: o.folder,
                        revit: o.revit,
                        type: o.type,
                        kozijnId: o.kozijn_id,
                        constructieId: o.constructie_id,
                        kozijnArea: o.kozijn_area,
                        gevel: o.gevel,
                        hbdiff: o.hbdiff,
                        hbdist: o.hbdist,
                        hb: o.hb,
                        bbaf: o.bbaf,
                        bbbr: o.bbbr,
                        bb: o.bb,
                        hodiff: o.hodiff,
                        hodist: o.hodist,
                        ho: o.ho,
                        conclusion: o.conclusion,
                        zonwering: o.zonwering,
                        field_flags: o.field_flags,
                        fieldFlags: o.field_flags
                      }))
                      : [],

                    building_details_owner: apiData.building_details_owner || null,

                    building_details_inspector: apiData.building_details_inspector || null,

                    building_details_backoffice: apiData.building_details_backoffice || null,

                    rooms: apiData.rooms || [],

                    owner_installations: apiData.owner_installations || null

                  };



                  if (v2InteriorSpaces) initialDossier.interiorSpacesData = v2InteriorSpaces;

                  if (v2FacadesData) initialDossier.facadesData = v2FacadesData;

                  if (v2ProtocolVersion) initialDossier.protocolVersion = v2ProtocolVersion;



                  // Reconstruct installations list from API one-to-many arrays and save to localStorage

                  let savedListFromStorage: any[] | null = null;

                  try {

                    const saved = localStorage.getItem(`mepa_installations_list_${apiData.id}`);

                    if (saved) {

                      const parsed = JSON.parse(saved);

                      if (Array.isArray(parsed)) savedListFromStorage = parsed;

                    }

                  } catch (e) { }



                  const rawMaxLen = Math.max(

                    (apiData.verwarming || []).length,

                    (apiData.ventilatie || []).length,

                    (apiData.tapwater || []).length,

                    (apiData.koeling || []).length,

                    (apiData.zonnepanelen || []).length,

                    1

                  );

                  let validLen = 1;

                  if (savedListFromStorage !== null) {

                    validLen = Math.max(savedListFromStorage.length, 1);

                  } else {

                    validLen = rawMaxLen;

                  }

                  const maxLen = validLen;



                  let ownerInst: any = null;
                  if (apiData.owner_installations) {
                    if (typeof apiData.owner_installations === 'string') {
                      try { ownerInst = JSON.parse(apiData.owner_installations); } catch { }
                    } else if (typeof apiData.owner_installations === 'object') {
                      ownerInst = apiData.owner_installations;
                    }
                  }

                  const loadedInstallationsList = [];

                  for (let i = 0; i < maxLen; i++) {

                    const savedItem = (savedListFromStorage || [])[i] || {};

                    const instId = savedItem.id || String(i + 1);



                    const verw = (apiData.verwarming || []).find((x: any) => String(x.installation_id) === String(instId))
                      || (savedItem.dbVerwarmingId ? (apiData.verwarming || []).find((x: any) => x.id === savedItem.dbVerwarmingId) : null)
                      || (apiData.verwarming || [])[i]
                      || {};

                    const vent = (apiData.ventilatie || []).find((x: any) => String(x.installation_id) === String(instId))
                      || (savedItem.dbVentilatieId ? (apiData.ventilatie || []).find((x: any) => x.id === savedItem.dbVentilatieId) : null)
                      || (apiData.ventilatie || [])[i]
                      || {};

                    const tap = (apiData.tapwater || []).find((x: any) => String(x.installation_id) === String(instId))
                      || (savedItem.dbTapwaterId ? (apiData.tapwater || []).find((x: any) => x.id === savedItem.dbTapwaterId) : null)
                      || (apiData.tapwater || [])[i]
                      || {};

                    const koel = (apiData.koeling || []).find((x: any) => String(x.installation_id) === String(instId))
                      || (savedItem.dbKoelingId ? (apiData.koeling || []).find((x: any) => x.id === savedItem.dbKoelingId) : null)
                      || (apiData.koeling || [])[i]
                      || {};

                    const zon = (apiData.zonnepanelen || []).find((x: any) => String(x.installation_id) === String(instId))
                      || (savedItem.dbZonnepanelenId ? (apiData.zonnepanelen || []).find((x: any) => x.id === savedItem.dbZonnepanelenId) : null)
                      || (apiData.zonnepanelen || [])[i]
                      || {};

                    const isFirstInst = i === 0;
                    const resolvedVentBrand = vent.merk_type || (isFirstInst ? (ownerInst?.ventilationOpwekker || ownerInst?.otherVentilationOpwekker || '') : '');
                    const resolvedVerwBrand = verw.merk_type || verw.heating_system_type || (isFirstInst ? (ownerInst?.heatingSystemType || '') : '');
                    const resolvedTapBrand = tap.merk_type || tap.tap_water_device || tap.tap_water_generator || (isFirstInst ? (ownerInst?.tapWaterDevice || ownerInst?.tapWaterGenerator || '') : '');
                    const resolvedKoelBrand = koel.merk_type || (isFirstInst ? (ownerInst?.coolingBrandAndType || '') : '');
                    const resolvedZonBrand = zon.merk_type || zon.merk_en_type || (isFirstInst ? (ownerInst?.solarBrandAndType || '') : '');

                    let activeCats: string[] = [];
                    if (savedItem.activeCategories && Array.isArray(savedItem.activeCategories)) {
                      activeCats = [...savedItem.activeCategories];
                    } else {
                      activeCats.push('Ventilatie', 'Verwarming', 'Tapwater');
                    }
                    const hasKoel = Boolean(
                      koel.id || koel.merk_type || (koel.systeem && koel.systeem !== 'Niet aanwezig') ||
                      koel.active_cooling === 'Ja' || koel.cooling_generator_type ||
                      (isFirstInst && (ownerInst?.activeCooling || ownerInst?.coolingBrandAndType || ownerInst?.coolingGeneratorType ||
                        (ownerInst?.selectedSections && ownerInst.selectedSections.includes('cooling'))))
                    );
                    if (hasKoel && !activeCats.includes('Koeling')) {
                      activeCats.push('Koeling');
                    }
                    const hasZon = Boolean(
                      zon.id || zon.merk_type || (zon.systeem && zon.systeem !== 'Niet aanwezig') ||
                      zon.solar_panels === 'Ja' || zon.aantal || zon.solar_panel_count ||
                      (isFirstInst && (ownerInst?.solarPanels || ownerInst?.solarBrandAndType || ownerInst?.solarPanelCount ||
                        (ownerInst?.selectedSections && ownerInst.selectedSections.includes('solar'))))
                    );
                    if (hasZon && !activeCats.includes('Zonne-panelen')) {
                      activeCats.push('Zonne-panelen');
                    }

                    const flagsObj = verw.field_flags || vent.field_flags || tap.field_flags || koel.field_flags || zon.field_flags || '';

                    loadedInstallationsList.push({
                      id: instId,
                      dbVerwarmingId: verw.id,
                      dbVentilatieId: vent.id,
                      dbTapwaterId: tap.id,
                      dbKoelingId: koel.id,
                      dbZonnepanelenId: zon.id,
                      field_flags: flagsObj,
                      activeCategories: activeCats,
                      ventilatieName: resolvedVentBrand || (savedItem.ventilatieName || ''),
                      verwarmingName: resolvedVerwBrand || (savedItem.verwarmingName || ''),
                      tapwaterName: resolvedTapBrand || (savedItem.tapwaterName || ''),
                      koelingName: resolvedKoelBrand || (savedItem.koelingName || ''),
                      zonneName: resolvedZonBrand || (savedItem.zonneName || ''),
                      details: {
                        field_flags: flagsObj,
                        ventSysteem: vent.systeem || (isFirstInst ? (ownerInst?.ventilationType === 'mechanical' ? 'Mechanische afzuiging' : (ownerInst?.ventilationType === 'natural' ? 'Natuurlijke ventilatie' : '')) : '') || '',
                        ventMerkType: resolvedVentBrand,
                        ventSpecsBcrg: vent.specs_bcrg || '',
                        ventVentilatiesysteem: vent.ventilatiesysteem || '',
                        ventSubsysteem: vent.subsysteem || '',
                        ventLuchtdichtheid: vent.luchtdichtheid || '',
                        ventVentilatoren: vent.ventilatoren || '',
                        ventFlowRate: vent.flow_rate || '',
                        ventTypeVentilator: vent.type_ventilator || '',
                        ventCode: vent.code || '',
                        ventDemandControl: vent.demand_control || '',
                        ventIdentiekeSystemen: vent.identieke_systemen || '1',
                        ventHrEfficiency: vent.hr_efficiency || '',
                        ventNomPower: vent.nom_power || '',
                        ventMotorType: vent.motor_type || '',
                        ventFabrication: vent.fabrication || '',
                        ventBypass: vent.bypass || '',
                        ventTypeToestel: vent.type_toestel || '',
                        ventPhotoUrl: vent.photo_url || '',
                        verwarmSysteem: verw.systeem || (isFirstInst && ownerInst?.heatingSystemType ? 'Individueel' : '') || '',
                        verwarmMerkType: resolvedVerwBrand,
                        verwarmSpecsBcrg: verw.specs_bcrg || '',
                        verwarmTypeopwekker: verw.type_opwekker || '',
                        verwarmTypeToestel: verw.type_toestel || '',
                        verwarmDistributiemedium: verw.distributiemedium || '',
                        verwarmWatertemprater: verw.water_temp || '',
                        verwarmAfgiftesysteem: verw.afgiftesysteem || (isFirstInst ? (ownerInst?.emissionSystemType || '') : ''),
                        verwarmCode: verw.code || '',
                        verwarmRegeling: verw.regeling || (isFirstInst ? (ownerInst?.controlType || '') : ''),
                        verwarmIdentiekeSystemen: verw.identieke_systemen || '1',
                        verwarmDistributietype: verw.distributietype || '',
                        verwarmHrKlasse: verw.hr_klasse || '',
                        verwarmPower: verw.power || '',
                        verwarmWaterzijdigIngeeregeld: verw.waterzijdig_ingeregeld || '',
                        verwarmPhotoUrl: verw.photo_url || '',
                        tapSysteem: tap.systeem || (isFirstInst ? (ownerInst?.heatingSameAsWater ? 'Gecombineerd met CV' : (ownerInst?.tapWaterGenerator || 'Individueel')) : '') || '',
                        tapMerkType: resolvedTapBrand,
                        tapSpecsBcrg: tap.specs_bcrg || '',
                        tapTypeInstallatie: tap.type_installatie || '',
                        tapTypeOpwekker: tap.type_opwekker || tap.tap_water_generator || (isFirstInst ? (ownerInst?.tapWaterGenerator || '') : ''),
                        tapTypeToestel: tap.type_toestel || tap.tap_water_device || (isFirstInst ? (ownerInst?.tapWaterDevice || '') : ''),
                        tapCode: tap.code || '',
                        tapAfgifteKeuken: tap.afgifte_keuken || '',
                        tapAfgifteBadkamer: tap.afgifte_badkamer || '',
                        tapCirculatieleiding: tap.circulatieleiding || '',
                        tapDwtw: tap.dwtw || '',
                        tapIdentiekeSystemen: tap.identieke_systemen || '1',
                        tapPhotoUrl: tap.photo_url || '',
                        koelSysteem: (koel.systeem && koel.systeem !== 'Niet aanwezig') ? koel.systeem : ((isFirstInst && (ownerInst?.activeCooling || koel.active_cooling === 'Ja')) ? (koel.cooling_generator_type || ownerInst?.coolingGeneratorType || 'Individueel') : (koel.systeem || 'Niet aanwezig')),
                        koelMerkType: resolvedKoelBrand,
                        koelSpecsBcrg: koel.specs_bcrg || '',
                        koelTypeInstallatie: koel.type_installatie || koel.cooling_generator_type || (isFirstInst ? (ownerInst?.coolingGeneratorType || '') : ''),
                        koelExpansie: koel.expansie || '',
                        koelCode: koel.code || '',
                        koelDistributiemedium: koel.distributiemedium || '',
                        koelWatertemprater: koel.water_temp || '',
                        koelAfgiftesysteem: koel.afgiftesysteem || koel.cooling_emission_system || (isFirstInst ? (ownerInst?.coolingEmissionSystem || '') : ''),
                        koelRegeling: koel.regeling || '',
                        koelIdentiekeSystemen: koel.identieke_systemen || '1',
                        koelGeneratorsCount: koel.generators_count || '',
                        koelMainCirculationPump: koel.main_circulation_pump || '',
                        koelTypeToestel: koel.type_toestel || koel.cooling_generator_type || (isFirstInst ? (ownerInst?.coolingGeneratorType || 'Individueel') : (koel.type_toestel || 'Individueel')),
                        koelPhotoUrl: koel.photo_url || '',
                        zonSysteem: (zon.systeem && zon.systeem !== 'Niet aanwezig') ? zon.systeem : ((isFirstInst && (ownerInst?.solarPanels || zon.solar_panels === 'Ja')) ? 'PV-panelen' : (zon.systeem || 'PV-panelen')),
                        zonMerkType: resolvedZonBrand,
                        zonSpecsBcrg: zon.specs_bcrg || '',
                        zonAantal: zon.aantal || (zon.solar_panel_count ? String(zon.solar_panel_count) : '') || (isFirstInst && ownerInst?.solarPanelCount ? String(ownerInst.solarPanelCount) : '') || '',
                        zonHellingshook: zon.hellingshook || (zon.solar_tilt_angle ? String(zon.solar_tilt_angle) : '') || (isFirstInst && ownerInst?.solarTiltAngle ? String(ownerInst.solarTiltAngle) : '') || '',
                        zonCode: zon.code || '',
                        zonOppPerPanelen: zon.opp_per_panelen || '',
                        zonWattpiekvermogen: zon.wattpiekvermogen || '',
                        zonBouwintegratie: zon.bouwintegratie || zon.solar_integration || (isFirstInst ? (ownerInst?.solarIntegration || 'Hoog geventileerd') : (zon.bouwintegratie || 'Hoog geventileerd')),
                        zonIdentiekeSystemen: zon.identieke_systemen || '1',
                        zonTypeToestel: zon.type_toestel || 'Individueel',
                        zonOrientatie: zon.orientatie || '',
                        zonPhotoUrl: zon.photo_url || ''

                      }

                    });

                  }



                  if (Array.isArray(apiData.photos)) {
                    initialDossier.photos = apiData.photos;
                  }
                  if (loadedInstallationsList.length > 0) {
                    localStorage.setItem(`mepa_installations_list_${apiData.id}`, JSON.stringify(loadedInstallationsList));
                    initialDossier.installations = loadedInstallationsList[0].details || {};
                    initialDossier.allInstallations = loadedInstallationsList;
                  }

                } catch (err) {

                  console.error('Failed to fetch full audit details from API:', err);

                }

              } else {

                const addressParts = (clientRecord.address || '').trim().split(/\s+/);

                const city = addressParts.length > 1 ? addressParts[addressParts.length - 1] : '';

                const street = addressParts.length > 1 ? addressParts.slice(0, -1).join(' ') : clientRecord.address || '';

                initialDossier = {

                  ...initialDossier,

                  id: clientRecord.id,

                  clientId: clientRecord.id,

                  streetviewUrl: (clientRecord as any).streetview_url || (clientRecord as any).streetviewUrl || undefined,

                  streetview_url: (clientRecord as any).streetview_url || (clientRecord as any).streetviewUrl || undefined,

                  algemeen: {

                    ...initialDossier.algemeen,

                    woning: {

                      ...initialDossier.algemeen.woning,

                      adres: street,

                      plaats: city,

                    },

                    bewoner: {

                      ...initialDossier.algemeen.bewoner,

                      persoon: clientRecord.fullName || '',

                      adres: street,

                      plaats: city,

                      email: clientRecord.email || '',

                      telefoon: clientRecord.phoneNumber || '',

                    }

                  }

                };

              }

              setData(initialDossier);

              initialAddressRef.current = initialDossier.algemeen?.woning?.adres || initialDossier.algemeen?.bewoner?.adres || '';

              try {

                localStorage.removeItem('streetview_url');

                localStorage.removeItem('invoersheet_v2_dossier_default');

                localStorage.setItem('active_audit_id', clientRecord.id);

                localStorage.setItem('mepa_inspection_data', JSON.stringify(initialDossier));

                if (v2InteriorSpaces) {

                  localStorage.setItem(`mepa_interior_spaces_${clientRecord.id}`, JSON.stringify(v2InteriorSpaces));

                }

                if (v2DossierFromFpq) {

                  localStorage.setItem(`invoersheet_v2_dossier_${clientRecord.id}`, JSON.stringify(v2DossierFromFpq));

                }

              } catch (e) { }

              setCurrentView('dashboard');

            }}

          />

        );

      case 'dashboard':

        return (

          <BackOfficeDashboard

            data={data}

            onViewChange={(targetView) => {

              if (isInspector) {

                const backofficeViews = ['algemeen', 'installatie', 'constructie', 'bouwkundig-gevel', 'geometry', 'bewoner', 'inspector', 'bidIntern', 'identificatie'];

                if (backofficeViews.includes(targetView)) {

                  if (targetView === 'installatie') localStorage.setItem('invoersheet_initial_tab', 'p2');

                  else if (targetView === 'constructie') localStorage.setItem('invoersheet_initial_tab', 'p3');

                  else if (targetView === 'geometry' || targetView.startsWith('bouwkundig')) localStorage.setItem('invoersheet_initial_tab', 'p4');

                  else localStorage.setItem('invoersheet_initial_tab', 'p1');



                  setCurrentView('invoersheet');

                  return;

                }

              }

              setCurrentView(targetView);

            }}

          />

        );

      case 'identificatie':

      case 'bewoner':

        return (

          <BewonerView

            data={data}

            onChange={handleDataChange}

          />

        );

      case 'inspector':

        return (

          <InspectorView

            data={data}

            onChange={handleDataChange}

          />

        );

      case 'bid-intern':

        return (

          <BIDInternView

            data={data}

            onChange={handleDataChange}

          />

        );

      case 'algemeen':

        return (

          <AlgemeenView

            data={data}

            onChange={handleDataChange}

            onAddGboT={handleAddGboT}

            onDeleteGboT={handleDeleteGboT}

          />

        );

      case 'constructie':

        return (

          <ConstructieView

            data={data}

            title={t('nav.constructie', 'Constructie')}

            onChange={handleConstructieChange}

          />

        );

      case 'bouwkundig-gevel':

        return (

          <GeometryView

            data={data}

            forcedTab="bouwkundig-gevel"

            onChange={handleDataChange}

            onConstructieChange={handleConstructieChange}

            onKozijnChange={handleKozijnChange}

          />

        );

      case 'bouwkundig-vloer':

        return (

          <GeometryView

            data={data}

            forcedTab="bouwkundig-vloer"

            onChange={handleDataChange}

            onConstructieChange={handleConstructieChange}

            onKozijnChange={handleKozijnChange}

          />

        );

      case 'bouwkundig-dak':

        return (

          <GeometryView

            data={data}

            forcedTab="bouwkundig-dak"

            onChange={handleDataChange}

            onConstructieChange={handleConstructieChange}

            onKozijnChange={handleKozijnChange}

          />

        );

      case 'geometry-kozijn':

        return (

          <KozijnView

            data={data}

            kozijnen={data.kozijnen}

            constructies={data.constructies}

            onChange={handleKozijnChange}

          />

        );

      case 'geometry-overstek':

        return (

          <GeometryView

            data={data}

            forcedTab="overstek"

            onChange={handleDataChange}

            onConstructieChange={handleConstructieChange}

            onKozijnChange={handleKozijnChange}

          />

        );

      case 'geometry':

      case 'geometry-bouwkundig':

        return renderPlaceholder('Bouwkundig', 'Selecteer een sub-sectie in het menu aan de linkerkant.');

      case 'installatie':

        return (

          <InstallatieView

            data={data}

            onChange={handleDataChange}

          />

        );

      case 'photos':

        return (

          <PhotosView

            data={data}

            onChange={handleDataChange}

            onConstructieChange={handleConstructieChange}

          />

        );

      case 'woningdossier':

        return (

          <WoningDossierView

            data={data}

            onChange={handleDataChange}

            onConstructieChange={handleConstructieChange}

          />

        );

      case 'invoersheet':

        return (

          <InvoersheetView

            data={data}

            onChange={handleDataChange}

            onViewChange={setCurrentView}

          />

        );

      case 'invoersheet-v2':

        return (

          <InvoersheetV2View

            key={`v2-${data?.id || data?.clientId || 'default'}`}

            inspectionData={data}

            userProfile={userProfile}

            onGlobalDataChange={handleDataChange}

          />

        );

      case 'settings':

        return (

          <div className="max-w-4xl mx-auto space-y-6 font-sans py-4 animate-in fade-in slide-in-from-bottom-4 duration-500">

            <header className="mb-6 flex items-start gap-3">

              <div className="p-2.5 rounded-xl bg-primary/10 text-primary">

                <Palette size={22} />

              </div>

              <div className="text-left">

                <h1 className="font-display text-2xl sm:text-3xl font-black text-on-background tracking-tighter">

                  {t('settings.title') || 'Instellingen'}

                </h1>

                <p className="text-gray-600 text-sm mt-1">

                  {t('settings.subtitle') || 'Pas uiterlijk en taal aan. Uw keuzes worden opgeslagen op dit apparaat.'}

                </p>

              </div>

            </header>



            {/* Language Selector */}

            <section className="bg-white rounded-2xl p-6 shadow-sm border border-outline-variant/10 text-left">

              <h2 className="text-[11px] font-black uppercase tracking-widest text-primary mb-4 flex items-center gap-2">

                <Languages size={14} />

                {t('settings.language.title') || 'Taal'}

              </h2>

              <p className="text-xs text-gray-600 leading-relaxed mb-4">

                {t('settings.language.description') || 'Kies de taal voor menu\'s, labels en berichten in de app.'}

              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                {LOCALES.map((id: Locale) => {

                  const selected = locale === id;

                  return (

                    <button

                      key={id}

                      type="button"

                      onClick={() => setLocale(id)}

                      className={`text-left rounded-2xl border-2 p-4 transition-all hover:shadow-md cursor-pointer ${selected

                        ? 'border-primary ring-2 ring-primary/20 shadow-sm'

                        : 'border-gray-100 hover:border-gray-200'

                        }`}

                    >

                      <div className="flex items-center justify-between gap-2">

                        <span className="font-display font-black text-base text-on-background">

                          {t(`settings.language.${id}`)}

                        </span>

                        {selected && (

                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-white">

                            <Check size={14} strokeWidth={3} />

                          </span>

                        )}

                      </div>

                    </button>

                  );

                })}

              </div>

            </section>



            {/* Color Theme Selector */}

            <section className="bg-white rounded-2xl p-6 shadow-sm border border-outline-variant/10 text-left">

              <h2 className="text-[11px] font-black uppercase tracking-widest text-primary mb-4">

                {t('settings.colorScheme') || 'Kleurenschema'}

              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                {THEME_ORDER.map((id: ThemeId) => {

                  const preset = THEME_PRESETS[id];

                  const selected = themeId === id;

                  return (

                    <button

                      key={id}

                      type="button"

                      onClick={() => setThemeId(id)}

                      className={`text-left rounded-2xl border-2 p-4 transition-all hover:shadow-md cursor-pointer ${selected

                        ? 'border-primary ring-2 ring-primary/20 shadow-sm'

                        : 'border-gray-100 hover:border-gray-200'

                        }`}

                    >

                      <div className="flex items-center justify-between gap-2 mb-3">

                        <span className="font-display font-black text-base text-on-background">

                          {t(`themes.${id}.label`)}

                        </span>

                        {selected && (

                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-white">

                            <Check size={14} strokeWidth={3} />

                          </span>

                        )}

                      </div>

                      <p className="text-xs text-gray-600 leading-relaxed mb-3">{t(`themes.${id}.description`)}</p>

                      <div className="flex gap-1.5 rounded-lg overflow-hidden h-3 ring-1 ring-black/5">

                        <span className="flex-1" style={{ background: preset.primary }} title="Primary" />

                        <span className="flex-1" style={{ background: preset.surface }} title="Surface" />

                        <span className="flex-1" style={{ background: preset.sidebar }} title="Sidebar" />

                        <span className="flex-1" style={{ background: preset.background }} title="Background" />

                      </div>

                    </button>

                  );

                })}

              </div>

            </section>

          </div>

        );

      case '3dbag': {

        const fullAddr = `${data.algemeen?.woning?.adres || ''} ${data.algemeen?.woning?.postcode || ''} ${data.algemeen?.woning?.plaats || ''}`.trim() || 'Amsterdam';

        return (
          <ThreeDBagViewPage
            address={fullAddr}
            pandId={data.algemeen?.woning?.pandId}
            vboId={data.algemeen?.woning?.vboId}
          />
        );

      }

      case 'glbbuilding': {

        const fullAddr = `${data.algemeen?.woning?.adres || ''} ${data.algemeen?.woning?.postcode || ''} ${data.algemeen?.woning?.plaats || ''}`.trim() || 'Amsterdam';

        return <GlbBuildingViewPage address={fullAddr} />;

      }

      default:

        return (

          <div className="p-8 text-center bg-gray-50 border border-dashed border-gray-300 rounded-2xl">

            <h2 className="text-lg font-bold text-gray-400">View "{currentView}" is under construction.</h2>

          </div>

        );

    }

  };





  return (

    <div className="flex h-screen overflow-hidden bg-background relative font-sans text-on-background">

      {/* Mobile Sidebar Overlay */}

      {isMobileMenuOpen && (

        <div

          className="fixed inset-0 bg-black/50 z-[3800] md:hidden"

          onClick={() => setIsMobileMenuOpen(false)}

        />

      )}



      <div className={`${isMobileMenuOpen ? 'fixed inset-y-0 left-0 z-[3900] flex' : 'hidden md:flex'} h-full transition-transform duration-300`}>

        <BackOfficeSidebar

          currentView={currentView}

          onViewChange={(view) => {
            setCurrentView(view);
            setIsMobileMenuOpen(false);
          }}
          onLogout={handleSafeLogout}

          userName={userProfile?.full_name || userName}

          items={visibleNavItems}

        />

      </div>



      <div className="flex-1 flex flex-col h-full overflow-hidden">

        <TopBar

          showMenu={true}

          onMenuClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}

          showUserMenu={true}

          userName={userProfile?.full_name || userName}

          profilePhoto={userProfile?.profile_picture}

          onManageProfile={() => setIsEditProfileOpen(true)}
          onLogout={handleSafeLogout}
          onOpenSettings={() => setCurrentView('settings')}
          leftContent={

            currentView === 'settings' ? (

              <span className="text-sm font-black text-slate-800 tracking-tight font-display">

                {t('settings.title') || 'Instellingen'}

              </span>

            ) : currentView !== 'inventory' ? (

              <div className="flex items-center gap-3">

                <div className="flex items-center gap-2 min-w-0">

                  <span className="hidden sm:inline text-xs font-bold text-slate-400 uppercase tracking-widest font-display shrink-0">Project:</span>

                  <span className="text-[10px] sm:text-xs font-black text-slate-800 bg-slate-100 px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl shadow-xs truncate max-w-[140px] sm:max-w-xs">

                    #INS-2024-001 | {data.algemeen.woning.adres || 'Hoofdstraat 123'}, {data.algemeen.woning.plaats || 'Amsterdam'}

                  </span>

                </div>

              </div>

            ) : (

              <span className="text-sm font-black text-slate-800 tracking-tight font-display">

                {t('nav.inventory') || 'Dossieroverzicht'}

              </span>

            )

          }

        />



        <main

          ref={mainRef}

          onScroll={handleScroll}

          style={{ paddingTop: 'var(--app-topbar-height)' }}

          className={`flex-1 ${currentView === 'invoersheet' || currentView === 'invoersheet-v2' ? 'p-0 md:p-0' : 'p-4 md:p-6'} bg-[#f4f7f5] h-full ${currentView === 'geometry' || currentView.startsWith('bouwkundig') || currentView.startsWith('geometry-') || currentView === 'invoersheet-v2' ? 'overflow-hidden' : 'overflow-y-auto'}`}

        >

          <div className={`w-full ${currentView === 'invoersheet-v2' ? 'h-full' : 'min-h-full pt-2'} max-w-screen-2xl mx-auto flex flex-col ${hasNext && currentView !== 'invoersheet-v2' ? 'max-md:pb-20' : ''}`}>

            {hasPrev && !isInspector && (

              <div className="md:hidden pb-6 shrink-0">

                <button

                  onClick={handlePrev}

                  className="flex items-center gap-2 text-[10px] font-black text-gray-400 hover:text-gray-800 uppercase tracking-widest cursor-pointer"

                >

                  <ArrowLeft size={12} strokeWidth={3} /> BACK TO {getViewLabel(mobileNavSequence[currentIndex - 1])}

                </button>

              </div>

            )}



            {renderView()}

          </div>

        </main>



        {hasNext && (

          <div className="md:hidden fixed bottom-6 right-6 z-[90]">

            <button

              onClick={handleNext}

              className="bg-[#1e3c28] hover:bg-[#162d1e] text-white px-6 py-3 rounded-full font-black flex items-center justify-between gap-3 uppercase tracking-widest text-[10px] sm:text-xs shadow-xl shadow-[#1e3c28]/20 transition-all cursor-pointer"

            >

              <span>CONTINUE TO {getViewLabel(mobileNavSequence[currentIndex + 1])}</span>

              <ArrowRight size={16} strokeWidth={2.5} />

            </button>

          </div>

        )}



        {showScrollTop && (

          <button

            onClick={() => mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}

            className="md:hidden fixed bottom-[88px] right-6 w-12 h-12 bg-[#1e3c28] hover:bg-[#162d1e] text-white rounded-full flex items-center justify-center shadow-lg z-[100] cursor-pointer transition-all"

          >

            <ArrowUp size={20} strokeWidth={2.5} />

          </button>

        )}

      </div>



      {isEditProfileOpen && (

        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-200">

          <div

            className="absolute inset-0 bg-black/40 backdrop-blur-xs"

            onClick={() => setIsEditProfileOpen(false)}

          />

          <div className="relative bg-white rounded-2xl border border-slate-200/80 shadow-2xl w-full max-w-md p-6 z-10 animate-in zoom-in-95 duration-200">

            <div className="flex items-center justify-between pb-3 border-b border-gray-100 mb-4">

              <h3 className="font-black text-slate-800 text-xs uppercase tracking-wider">Profiel bewerken</h3>

              <button

                type="button"

                onClick={() => setIsEditProfileOpen(false)}

                className="p-1 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-all cursor-pointer"

              >

                <X size={16} />

              </button>

            </div>



            <EditProfileForm

              initialUser={userProfile}

              onClose={() => setIsEditProfileOpen(false)}

              onSaved={(updatedUser) => {

                setUserProfile(updatedUser);

                setIsEditProfileOpen(false);

              }}

            />

          </div>

        </div>

      )}

    </div>

  );

};



export default BackOfficePortal;

