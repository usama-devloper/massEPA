import React, { useState, useEffect, useMemo, useRef } from 'react';
import { BackOfficeSidebar, SidebarItem } from './BackOfficeSidebar';
import { TopBar } from '../../components/common/TopBar';
import { InspectionData, ViewType, User } from './backofficeTypes';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { 
  Check, Languages, Palette, Camera, X, Loader2, Save,
  LayoutDashboard, Info, Ruler, Wrench, Triangle, 
  ShieldCheck, Database, Layers, FileDigit, ClipboardList,
  User as UserIcon, Image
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
  constructies: [
    { id: 'c1', type: 'Gevel', naam: 'Gevel isolatiedikte onbekend (1992-2013, Rc = 2.50)', isolatie: 'Ja', dikte: 'Onbekend', bouwjaar: 'Van 1992 t/m 2013', rc: '2.5' },
    { id: 'c2', type: 'Vloer', naam: 'Vloer 250 mm isolatie (Rc = 5.71)', isolatie: 'Ja', dikte: '250', rc: '5.71' },
    { id: 'c3', type: 'Dak', naam: 'Dak hellend isolatiedikte onbekend (1992-2013, Rc = 2.50)', dakType: 'Hellend dak', isolatie: 'Ja', dikte: 'Onbekend', rc: '2.5' },
    { id: 'c4', type: 'Raam', naam: 'Raam HR++ glas (Hout, U = 1.80, g = 0.60)', kozijn: 'Hout', glas: 'HR++', area: '1.20', uGren: '1.8', g: '0.6' }
  ],
  kozijnen: [
    { id: 'k1', gevel: 'Achtergevel', naam: 'W1', width: '1.20', height: '1.50', area: '1.80', constructieId: 'c4' }
  ],
  overstekRows: [
    { id: 'or-1', folder: '1520 + 1920', revit: '1520-1', type: 'NLS', kozijnId: 'k1', constructieId: 'c4', kozijnArea: '0.00', gevel: 'Achtergevel', hbdiff: '2.172', hbdist: '6.026', hb: '0.360', bbaf: '5.408', bbbr: '2.660', bb: '2.033', hodiff: '', hodist: '', ho: '', conclusion: 'Overige belemmering', zonwering: 'Geen zonwering' }
  ],
  bouwkundigRows: [
    { kozijnIds: [] as string[], constructieId: 'c1', type: 'Gevel', kozijnArea: '0.00', gevel: 'Achtergevel', gevelIsolatie: '...', orientation: 'Z', grenstAan: 'Buitenlucht', breedte: '5.00', hoogte: '3.04', oppervlakte: '15.20', hellingshoek: '90', kozijn: '', naam: 'Achtergevel', invoer: 'Archiefonderzoek', rc: '2.5', perimeter: '' },
    { kozijnIds: [] as string[], constructieId: 'c2', type: 'Vloer', kozijnArea: '0.00', gevel: '', gevelIsolatie: 'Ja', orientation: '', grenstAan: 'Kruipruimte', breedte: '10.00', hoogte: '7.02', oppervlakte: '70.20', hellingshoek: '0', kozijn: '', naam: 'Begane Grondvloer', invoer: 'Archiefonderzoek', rc: '5.71', perimeter: '32.4' }
  ],
  kozijnenLibrary: [
    { id: 'k1', naam: 'D1', width: '1.33', height: '2.46', area: '1.98', constructie: '1520 + 1920_Deur ongeïsoleerd (U = 3.40)' }
  ],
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
  installations: {
    ventSysteem: 'Mechanische afvoer',
    ventMerkType: 'Itho Daalderop CVE-S',
    ventSpecsBcrg: '2020',
    ventVentilatiesysteem: 'Type C.4a',
    ventSubsysteem: 'Woonhuisventilator',
    ventLuchtdichtheid: 'LUKA A,B of C',
    ventVentilatoren: 'Nominaal vermogen',
    ventTypeVentilator: 'Centrifugaal',
    ventCode: 'V-01-IDCVE',
    ventBypass: 'Nee',

    verwarmSysteem: 'HR-Combiketel',
    verwarmMerkType: 'Nefit Trendline HRC30',
    verwarmSpecsBcrg: '2018',
    verwarmTypeopwekker: 'Gasgestookte ketel',
    verwarmTypeToestel: 'Individueel',
    verwarmDistributiemedium: 'Water',
    verwarmWatertemprater: '55/47 °C',
    verwarmAfgiftesysteem: 'Radiatoren / convectoren',
    verwarmCode: 'Attic',
    verwarmRegeling: 'Regeling in hoofdvertrek (kamerthermostaat)',
    verwarmWaterzijdigIngeeregeld: 'Nee / Onbekend',
    verwarmHrKlasse: 'Onbekend',
    verwarmDistributietype: 'Tweepijpsysteem',

    tapSysteem: 'Gecombineerd met CV',
    tapMerkType: 'Nefit Trendline (Interne)',
    tapSpecsBcrg: '2015',
    tapTypeInstallatie: 'Individueel',
    tapTypeOpwekker: 'Compleet toestel',
    tapTypeToestel: 'Gasgestookt combitoestel',
    tapCode: 'TW-01-COMBI',
    tapAfgifteKeuken: '2 m <= l < 4 m',
    tapAfgifteBadkamer: '< 2 m',
    tapCirculatieleiding: 'Nee',
    tapDwtw: 'Nee',

    koelSysteem: 'Compressiekoeling',
    koelMerkType: '-',
    koelSpecsBcrg: '2019',
    koelTypeInstallatie: 'Compressiekoeling',
    koelTypeToestel: 'Individueel',
    koelExpansie: 'Directe koeling in de ruimte (airconditioning)',
    koelCode: '-',
    koelDistributiemedium: 'Water',
    koelWatertemprater: '6/12 °C',
    koelAfgiftesysteem: 'Vloerkoeling',
    koelRegeling: 'Standalone regeling',

    zonSysteem: 'PV-panelen',
    zonMerkType: 'JA Solar Mono',
    zonSpecsBcrg: '-',
    zonAantal: '12',
    zonHellingshook: '35',
    zonCode: 'PV-01-JASOL',
    zonOppPerPanelen: '1.75',
    zonWattpiekvermogen: '410',
    zonBouwintegratie: 'Sterk geventileerd: open draagconstructie',
    zonOrientatie: 'Zuid-West'
  }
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

export const BackOfficePortal: React.FC<BackOfficePortalProps> = ({ onLogout, userName, userRole }) => {
  const { themeId, setThemeId } = useTheme();
  const { locale, setLocale, t } = useLanguage();
  const [currentView, setCurrentView] = useState<ViewType>('inventory');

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
      return backOfficeNavItems.filter(item => ['inventory', 'invoersheet'].includes(item.id));
    }
    return backOfficeNavItems;
  }, [isInspector, backOfficeNavItems]);

  useEffect(() => {
    if (isInspector && !['inventory', 'invoersheet', 'settings'].includes(currentView)) {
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
  const lastChildInstallationsUpdateRef = useRef<any>(null);


  useEffect(() => {
    const refetchData = async () => {
      if (data && data.id && !data.id.startsWith('cli_')) {
        setIsLoaded(false);
        try {
          const apiData = await apiRequest(`/api/audits/${data.id}`);
          const bd = apiData.building_details || {};
          const cl = apiData.client || {};
          const currentAddr = bd.adres || cl.address || '';
          initialAddressRef.current = currentAddr;
          
          setData((prev) => {
            const initialDossier = {
              ...prev,
              id: apiData.id,
              status: apiData.status,
              clientId: cl.id,
              algemeen: {
                field_flags: bd.field_flags || '',
                woning: {
                  bouwfase: bd.bouwfase || 'Bestaande bouw',
                  opname: bd.opname || 'Basisopname',
                  adres: bd.adres || cl.address || '',
                  gebouwtype: bd.gebouwtype || 'Woonhuis',
                  subtype: bd.subtype || 'Eengezinswoning',
                  ligging: bd.ligging || 'Tussenwoning',
                  daktype: bd.daktype || 'Zadeldek',
                  gebouwhoogte: bd.gebouwhoogte || '8.5',
                  postcode: bd.postcode || cl.postcode || '',
                  pandId: bd.pand_id || '',
                  vboId: bd.vbo_id || '',
                  plaats: bd.plaats || cl.woonplaats || '',
                  wijk: bd.wijk || '',
                  gemeent: bd.gemeent || '',
                  technischComplex: '',
                  financieelComplex: '',
                  svbStatus: bd.svb_status || '',
                  bron: bd.bron || 'BAG',
                  floorConstructieType: bd.vloeren_type || '',
                  wallConstructieType: bd.wanden_type || ''
                },
                bewoner: {
                  nummer: '1',
                  persoon: cl.full_name || '',
                  adres: cl.address || '',
                  postcode: cl.postcode || '',
                  plaats: cl.woonplaats || '',
                  telefoon: cl.phone || '',
                  email: cl.email || ''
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
              constructies: (apiData.constructies || []).map((c: any) => ({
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
              })),
              kozijnen: (apiData.kozijnen || []).map((k: any) => {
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
              }),
              verwarming: apiData.verwarming || null,
              ventilatie: apiData.ventilatie || null,
              tapwater: apiData.tapwater || null,
              koeling: apiData.koeling || null,
              zonnepanelen: apiData.zonnepanelen || null,
              photos: apiData.photos || []
            };

            const apiVerwarming = apiData.verwarming || [];
            const apiVentilatie = apiData.ventilatie || [];
            const apiTapwater = apiData.tapwater || [];
            const apiKoeling = apiData.koeling || [];
            const apiZonnepanelen = apiData.zonnepanelen || [];

            const maxLen = Math.max(
              apiVerwarming.length,
              apiVentilatie.length,
              apiTapwater.length,
              apiKoeling.length,
              apiZonnepanelen.length,
              1
            );

            const loadedInstallationsList = [];
            for (let i = 0; i < maxLen; i++) {
              const verw = apiVerwarming[i] || {};
              const vent = apiVentilatie[i] || {};
              const tap = apiTapwater[i] || {};
              const koel = apiKoeling[i] || {};
              const zon = apiZonnepanelen[i] || {};

              const activeCats: string[] = [];
              if (vent.id) activeCats.push('Ventilatie');
              if (verw.id) activeCats.push('Verwarming');
              if (tap.id) activeCats.push('Tapwater');
              if (koel.id) activeCats.push('Koeling');
              if (zon.id) activeCats.push('Zonne-panelen');
              if (activeCats.length === 0) {
                activeCats.push('Ventilatie', 'Verwarming', 'Tapwater', 'Koeling', 'Zonne-panelen');
              }

              const instId = String(i + 1);
              loadedInstallationsList.push({
                id: instId,
                dbVerwarmingId: verw.id,
                dbVentilatieId: vent.id,
                dbTapwaterId: tap.id,
                dbKoelingId: koel.id,
                dbZonnepanelenId: zon.id,
                field_flags: verw.field_flags || vent.field_flags || tap.field_flags || koel.field_flags || zon.field_flags || '',
                activeCategories: activeCats,
                ventilatieName: vent.merk_type || '',
                verwarmingName: verw.merk_type || '',
                tapwaterName: tap.merk_type || '',
                koelingName: koel.merk_type || '',
                zonneName: zon.merk_type || '',
                details: {
                  field_flags: verw.field_flags || vent.field_flags || tap.field_flags || koel.field_flags || zon.field_flags || '',
                  ventSysteem: vent.systeem || '',
                  ventMerkType: vent.merk_type || '',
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

                  verwarmSysteem: verw.systeem || '',
                  verwarmMerkType: verw.merk_type || '',
                  verwarmSpecsBcrg: verw.specs_bcrg || '',
                  verwarmTypeopwekker: verw.type_opwekker || '',
                  verwarmTypeToestel: verw.type_toestel || '',
                  verwarmDistributiemedium: verw.distributiemedium || '',
                  verwarmWatertemprater: verw.water_temp || '',
                  verwarmAfgiftesysteem: verw.afgiftesysteem || '',
                  verwarmCode: verw.code || '',
                  verwarmRegeling: verw.regeling || '',
                  verwarmIdentiekeSystemen: verw.identieke_systemen || '1',
                  verwarmDistributietype: verw.distributietype || '',
                  verwarmHrKlasse: verw.hr_klasse || '',
                  verwarmPower: verw.power || '',
                  verwarmWaterzijdigIngeeregeld: verw.waterzijdig_ingeregeld || '',
                  verwarmPhotoUrl: verw.photo_url || '',

                  tapSysteem: tap.systeem || '',
                  tapMerkType: tap.merk_type || '',
                  tapSpecsBcrg: tap.specs_bcrg || '',
                  tapTypeInstallatie: tap.type_installatie || '',
                  tapTypeOpwekker: tap.type_opwekker || '',
                  tapTypeToestel: tap.type_toestel || '',
                  tapCode: tap.code || '',
                  tapAfgifteKeuken: tap.afgifte_keuken || '',
                  tapAfgifteBadkamer: tap.afgifte_badkamer || '',
                  tapCirculatieleiding: tap.circulatieleiding || '',
                  tapDwtw: tap.dwtw || '',
                  tapIdentiekeSystemen: tap.identieke_systemen || '1',
                  tapPhotoUrl: tap.photo_url || '',

                  koelSysteem: koel.systeem || '',
                  koelMerkType: koel.merk_type || '',
                  koelSpecsBcrg: koel.specs_bcrg || '',
                  koelTypeInstallatie: koel.type_installatie || '',
                  koelExpansie: koel.expansie || '',
                  koelCode: koel.code || '',
                  koelDistributiemedium: koel.distributiemedium || '',
                  koelWatertemprater: koel.water_temp || '',
                  koelAfgiftesysteem: koel.afgiftesysteem || '',
                  koelRegeling: koel.regeling || '',
                  koelIdentiekeSystemen: koel.identieke_systemen || '1',
                  koelGeneratorsCount: koel.generators_count || '',
                  koelMainCirculationPump: koel.main_circulation_pump || '',
                  koelTypeToestel: koel.type_toestel || '',
                  koelPhotoUrl: koel.photo_url || '',

                  zonSysteem: zon.systeem || '',
                  zonMerkType: zon.merk_type || '',
                  zonSpecsBcrg: zon.specs_bcrg || '',
                  zonAantal: zon.aantal || '',
                  zonHellingshook: zon.hellingshook || '',
                  zonCode: zon.code || '',
                  zonOppPerPanelen: zon.opp_per_panelen || '',
                  zonWattpiekvermogen: zon.wattpiekvermogen || '',
                  zonBouwintegratie: zon.bouwintegratie || '',
                  zonIdentiekeSystemen: zon.identieke_systemen || '1',
                  zonTypeToestel: zon.type_toestel || '',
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

            initialDossier.bouwkundigRows = (apiData.bouwkundig_rows || []).map((b: any) => ({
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
                try {
                  return b.field_flags ? JSON.parse(b.field_flags) : {};
                } catch {
                  return {};
                }
              })()
            }));

            initialDossier.kozijnenLibrary = (apiData.kozijnen_library || []).map((kl: any) => ({
              id: kl.id,
              naam: kl.naam,
              width: kl.width,
              height: kl.height,
              area: kl.area,
              constructie: kl.constructie
            }));

            initialDossier.overstekRows = (apiData.overstek_rows || []).map((o: any) => ({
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
              zonwering: o.zonwering
            }));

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

  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem('mepa_inspection_data', JSON.stringify(data));
      
      const syncRegistry = async () => {
        try {
          const registry = await loadClientsRegistry();
          const idx = registry.clients.findIndex(c => 
            (data.clientId && c.id === data.clientId) ||
            (data.algemeen.bewoner.email && c.email === data.algemeen.bewoner.email) ||
            (data.algemeen.bewoner.persoon && c.fullName === data.algemeen.bewoner.persoon) ||
            (data.algemeen.bewoner.adres && c.address.includes(data.algemeen.bewoner.adres))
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
        let localInstList: any[] = [];
        try {
          const clientIdKey = data.id || 'default';
          const savedList = localStorage.getItem(`mepa_installations_list_${clientIdKey}`);
          if (savedList) {
            localInstList = JSON.parse(savedList);
          }
        } catch (e) {
          console.error(e);
        }

        const payload = {
          building_details: {
            adres: data.algemeen.woning.adres,
            postcode: data.algemeen.woning.postcode,
            plaats: data.algemeen.woning.plaats,
            wijk: data.algemeen.woning.wijk,
            gemeent: data.algemeen.woning.gemeent,
            bouwfase: data.algemeen.woning.bouwfase,
            opname: data.algemeen.woning.opname,
            svb_status: data.algemeen.woning.svbStatus,
            bron: data.algemeen.woning.bron,
            gebouwtype: data.algemeen.woning.gebouwtype,
            subtype: data.algemeen.woning.subtype,
            ligging: data.algemeen.woning.ligging,
            daktype: data.algemeen.woning.daktype,
            gebouwhoogte: data.algemeen.woning.gebouwhoogte,
            gbo_ts: JSON.stringify(data.algemeen.technical.gboTs),
            leitungdoorvoeren: data.algemeen.technical.leidingdoorvoeren,
            aantal: (data.algemeen.technical.aantal !== '' && !isNaN(Number(data.algemeen.technical.aantal))) ? Number(data.algemeen.technical.aantal) : null,
            aantal_avr: (data.algemeen.technical.avr !== '' && !isNaN(Number(data.algemeen.technical.avr))) ? Number(data.algemeen.technical.avr) : null,
            vloeren_type: data.algemeen.woning.floorConstructieType,
            wanden_type: data.algemeen.woning.wallConstructieType,
            field_flags: data.algemeen.field_flags,
            pand_id: data.algemeen.woning.pandId,
            vbo_id: data.algemeen.woning.vboId
          },
          client: {
            full_name: data.algemeen.bewoner.persoon,
            email: data.algemeen.bewoner.email || undefined,
            phone: data.algemeen.bewoner.telefoon,
            address: data.algemeen.bewoner.adres
          },
          inspector: {
            full_name: data.algemeen.inspector.adviseur || undefined,
            company_address: data.algemeen.inspector.adres || undefined,
            company_postcode: data.algemeen.inspector.postcode || undefined,
            company_city: data.algemeen.inspector.plaats || undefined,
            phone_number: data.algemeen.inspector.telefoon || undefined,
            email: (data.algemeen.inspector.email && data.algemeen.inspector.email.includes('@') && data.algemeen.inspector.email.split('@')[1].length > 0) ? data.algemeen.inspector.email : undefined
          },
          bid_intern: {
            full_name: data.algemeen.bidIntern.fullName || undefined,
            phone_number: data.algemeen.bidIntern.phoneNumber || undefined,
            email: (data.algemeen.bidIntern.email && data.algemeen.bidIntern.email.includes('@') && data.algemeen.bidIntern.email.split('@')[1].length > 0) ? data.algemeen.bidIntern.email : undefined,
            company_address: data.algemeen.bidIntern.contactAddress || undefined
          },
          inspection_date: data.algemeen.inspector.opnamedatum ? new Date(data.algemeen.inspector.opnamedatum).toISOString() : undefined,
          constructies: (data.constructies || []).map((c: any) => ({
            id: c.id,
            type: c.type,
            naam: c.naam,
            invoer: c.invoer,
            isolatie: (c.isolatie !== undefined && c.isolatie !== '') ? c.isolatie : null,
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
          kozijnen: (data.kozijnen || []).map((k: any) => ({
            id: k.id,
            gevel: k.gevel,
            naam: k.naam,
            width: k.width,
            height: k.height,
            area: k.area,
            constructie_id: k.constructieId,
            field_flags: k.field_flags,
            photo_url: k.photoUrl
          })),
          bouwkundig_rows: (data.bouwkundigRows || []).map((b: any) => ({
            id: b.id,
            constructie_id: b.constructieId,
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
            field_flags: typeof b.fieldFlags === 'object' ? JSON.stringify(b.fieldFlags) : b.fieldFlags
          })),
          kozijnen_library: (data.kozijnenLibrary || []).map((kl: any) => ({
            id: kl.id,
            naam: kl.naam,
            width: kl.width,
            height: kl.height,
            area: kl.area,
            constructie: kl.constructie
          })),
          overstek_rows: (data.overstekRows || []).map((o: any) => ({
            id: o.id,
            folder: o.folder,
            revit: o.revit,
            type: o.type,
            kozijn_id: o.kozijnId,
            constructie_id: o.constructieId,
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
            zonwering: o.zonwering
          })),
          ...(() => {
            let instList: any[] = [];
            if (Array.isArray(data.allInstallations) && data.allInstallations.length > 0) {
              instList = data.allInstallations;
            } else {
              try {
                const clientIdKey = data.id || 'default';
                const saved = localStorage.getItem(`mepa_installations_list_${clientIdKey}`);
                if (saved) {
                  const parsed = JSON.parse(saved);
                  if (Array.isArray(parsed) && parsed.length > 0) {
                    instList = parsed;
                  }
                }
              } catch (e) {}
            }

            if (instList.length === 0 && data.installations) {
              instList = [{ details: data.installations }];
            } else if (instList.length > 0 && data.installations) {
              // Detect if the incoming update explicitly targets an installation id
              let hasExplicitInstallIdLocal = false;
              try {
                if (typeof pathOrUpdates === 'string') {
                  const rest = pathOrUpdates.replace(/^installations\./, '');
                  hasExplicitInstallIdLocal = /^\d+(\.|$)/.test(rest);
                } else {
                  hasExplicitInstallIdLocal = Object.keys(pathOrUpdates).some(k => {
                    const r = k.replace(/^installations\./, '');
                    return /^\d+(\.|$)/.test(r);
                  });
                }
              } catch (e) {
                hasExplicitInstallIdLocal = false;
              }

              // Only merge parent `data.installations` into instList when the update
              // does not explicitly target a single installation id (avoids overwrites).
              if (!hasExplicitInstallIdLocal) {
                try {
                  const activeId = localStorage.getItem('installatie_active_id_current') || localStorage.getItem('installatie_active_id') || '1';
                  const idx = instList.findIndex((it: any) => String(it.id) === String(activeId));
                  if (idx !== -1) {
                    instList[idx].details = { ...(instList[idx].details || {}), ...data.installations };
                  } else {
                    // fallback to first item
                    instList[0].details = { ...(instList[0].details || {}), ...data.installations };
                  }
                } catch (e) {
                  instList[0].details = { ...(instList[0].details || {}), ...data.installations };
                }
              }
            }

            if (instList.length === 0) {
              return {
                verwarming: data.verwarming || [],
                ventilatie: data.ventilatie || [],
                tapwater: data.tapwater || [],
                koeling: data.koeling || [],
                zonnepanelen: data.zonnepanelen || []
              };
            }

            const getInstallationPhotoUrl = (installation: any, categories: string[], detailValue: any) => {
              if (detailValue) return detailValue;
              const installationId = String(installation.id);
              const linkedPhoto = (data.photos || []).find((photo: any) => {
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
                const activeCats = inst.activeCategories || ['Ventilatie', 'Verwarming', 'Tapwater', 'Koeling', 'Zonne-panelen'];
                return activeCats.includes('Verwarming');
              })
              .map((inst: any) => {
                const d = inst.details || {};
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
                photo_url: getInstallationPhotoUrl(inst, ['Verwarming'], d.verwarmPhotoUrl)
              };
            });

            const ventilatie = instList
              .filter((inst: any) => {
                const activeCats = inst.activeCategories || ['Ventilatie', 'Verwarming', 'Tapwater', 'Koeling', 'Zonne-panelen'];
                return activeCats.includes('Ventilatie');
              })
              .map((inst: any) => {
                const d = inst.details || {};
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
                photo_url: getInstallationPhotoUrl(inst, ['Ventilatie'], d.ventPhotoUrl)
              };
            });

            const tapwater = instList
              .filter((inst: any) => {
                const activeCats = inst.activeCategories || ['Ventilatie', 'Verwarming', 'Tapwater', 'Koeling', 'Zonne-panelen'];
                return activeCats.includes('Tapwater');
              })
              .map((inst: any) => {
                const d = inst.details || {};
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
                photo_url: getInstallationPhotoUrl(inst, ['Tapwater'], d.tapPhotoUrl)
              };
            });

            const koeling = instList
              .filter((inst: any) => {
                const activeCats = inst.activeCategories || ['Ventilatie', 'Verwarming', 'Tapwater', 'Koeling', 'Zonne-panelen'];
                return activeCats.includes('Koeling');
              })
              .map((inst: any) => {
                const d = inst.details || {};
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
                photo_url: getInstallationPhotoUrl(inst, ['Koeling'], d.koelPhotoUrl)
              };
            });

            const zonnepanelen = instList
              .filter((inst: any) => {
                const activeCats = inst.activeCategories || ['Ventilatie', 'Verwarming', 'Tapwater', 'Koeling', 'Zonne-panelen'];
                return activeCats.includes('Zonne-panelen') || activeCats.includes('Zonnepanelen');
              })
              .map((inst: any) => {
                const d = inst.details || {};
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
                photo_url: getInstallationPhotoUrl(inst, ['Zonnepanelen', 'Zonne-panelen'], d.zonPhotoUrl)
              };
            });

            if (instList.length === 0) {
              return {};
            }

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
              // Convert camelCase to snake_case. Handles bidIntern -> bid_intern
              const snakeKey = key === 'bidIntern' ? 'bid_intern' : key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
              return {
                ...result,
                [snakeKey]: keysToSnake(obj[key]),
              };
            }, {});
          }
          return obj;
        };

        const t = setTimeout(async () => {
          try {
            // Debug: read installations list from localStorage and log payload snippet before sending to server
            try {
              const clientIdKeyDbg = data.id || 'default';
              const activeIdDbg = localStorage.getItem('installatie_active_id_current') || localStorage.getItem('installatie_active_id') || null;
              let parsedList: any[] = [];
              try {
                const saved = localStorage.getItem(`mepa_installations_list_${clientIdKeyDbg}`);
                if (saved) {
                  const p = JSON.parse(saved);
                  if (Array.isArray(p)) parsedList = p;
                }
              } catch (e) {
                // ignore
              }
              console.log('[AUTO-SAVE] clientIdKey=', clientIdKeyDbg, 'activeInstallatieId=', activeIdDbg, 'savedListCount=', parsedList.length);
              if (parsedList.length > 0) console.log('[AUTO-SAVE] savedList ids=', parsedList.map((i: any) => i.id));
              console.log('[AUTO-SAVE] payload.koeling sample=', payload.koeling ? payload.koeling.slice(0,3) : undefined);
              try {
                console.log('[AUTO-SAVE] built ventilatie sample=', newData.ventilatie ? (newData.ventilatie.slice(0,3)) : undefined);
              } catch (e) {}
            } catch (dbgErr) {
              console.log('[AUTO-SAVE] failed to log debug info', dbgErr);
            }

            await apiRequest(`/api/audits/${data.id}`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(keysToSnake(payload)),
            });
            hasUnsavedChanges.current = false; // Reset changes flag after save
          } catch (apiErr) {
            console.error('Failed to sync changes to backend API:', apiErr);
          }
        }, 1000);

        return () => clearTimeout(t);
      }
    } catch (e) {
      console.error('Failed to save inspection data to localStorage:', e);
    }
  }, [data, isLoaded]);

  const handleDataChange = (pathOrUpdates: string | Record<string, string>, value?: string) => {
    console.log('[BACKOFFICE] handleDataChange received:', pathOrUpdates, value);
    if (pathOrUpdates === 'allInstallations' && Array.isArray(value)) {
      try {
        const clientIdKey = data.id || 'default';
        localStorage.setItem(`mepa_installations_list_${clientIdKey}`, JSON.stringify(value));
      } catch (e) {
        console.error('[BACKOFFICE] failed to save allInstallations to localStorage', e);
      }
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
      
      const applyUpdate = (path: string, val: string) => {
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
          applyUpdate(pathOrUpdates, value || '');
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
      }

      const isInstallationsUpdate = typeof pathOrUpdates === 'string'
        ? pathOrUpdates.startsWith('installations')
        : Object.keys(pathOrUpdates).some(k => k.startsWith('installations'));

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
          } catch (e) {}

          let savedList: any[] = [];
          try {
            const clientIdKey = data.id || 'default';
            const saved = localStorage.getItem(`mepa_installations_list_${clientIdKey}`);
            if (saved) {
              const parsed = JSON.parse(saved);
              if (Array.isArray(parsed) && parsed.length > 0) {
                savedList = parsed;
              }
            }
          } catch (e) {}

          if (deletedInstallationId) {
            savedList = savedList.filter((inst: any) => String(inst.id) !== deletedInstallationId);
          }

          const localInstList = [];
          const count = deletedInstallationId
            ? savedList.length
            : Math.max(savedList.length, maxLen);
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
            } catch (e) {}

            const activeCats: string[] = [];
            if (vent.id) activeCats.push('Ventilatie');
            if (verw.id) activeCats.push('Verwarming');
            if (tap.id) activeCats.push('Tapwater');
            if (koel.id) activeCats.push('Koeling');
            if (zon.id) activeCats.push('Zonne-panelen');
            if (activeCats.length === 0) {
              activeCats.push('Ventilatie', 'Verwarming', 'Tapwater', 'Koeling', 'Zonne-panelen');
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
                ventSysteem: savedItem.details?.ventSysteem || vent.systeem,
                ventMerkType: savedItem.details?.ventMerkType || vent.merk_type,
                ventSpecsBcrg: savedItem.details?.ventSpecsBcrg || vent.specs_bcrg,
                ventVentilatiesysteem: savedItem.details?.ventVentilatiesysteem || vent.ventilatiesysteem,
                ventSubsysteem: savedItem.details?.ventSubsysteem || vent.subsysteem,
                ventLuchtdichtheid: savedItem.details?.ventLuchtdichtheid || vent.luchtdichtheid,
                ventVentilatoren: savedItem.details?.ventVentilatoren || vent.ventilatoren,
                ventFlowRate: savedItem.details?.ventFlowRate || vent.flow_rate,
                ventTypeVentilator: savedItem.details?.ventTypeVentilator || vent.type_ventilator,
                ventCode: savedItem.details?.ventCode || vent.code,
                ventDemandControl: savedItem.details?.ventDemandControl || vent.demand_control,
                ventIdentiekeSystemen: savedItem.details?.ventIdentiekeSystemen || vent.identieke_systemen,
                ventHrEfficiency: savedItem.details?.ventHrEfficiency || vent.hr_efficiency,
                ventNomPower: savedItem.details?.ventNomPower || vent.nom_power,
                ventMotorType: savedItem.details?.ventMotorType || vent.motor_type,
                ventFabrication: savedItem.details?.ventFabrication || vent.fabrication,
                ventBypass: savedItem.details?.ventBypass || vent.bypass,
                ventTypeToestel: savedItem.details?.ventTypeToestel || vent.type_toestel,
                ventPhotoUrl: savedItem.details?.ventPhotoUrl || vent.photo_url,

                verwarmSysteem: savedItem.details?.verwarmSysteem || verw.systeem,
                verwarmMerkType: savedItem.details?.verwarmMerkType || verw.merk_type,
                verwarmSpecsBcrg: savedItem.details?.verwarmSpecsBcrg || verw.specs_bcrg,
                verwarmTypeopwekker: savedItem.details?.verwarmTypeopwekker || verw.type_opwekker,
                verwarmTypeToestel: savedItem.details?.verwarmTypeToestel || verw.type_toestel,
                verwarmDistributiemedium: savedItem.details?.verwarmDistributiemedium || verw.distributiemedium,
                verwarmWatertemprater: savedItem.details?.verwarmWatertemprater || verw.water_temp,
                verwarmAfgiftesysteem: savedItem.details?.verwarmAfgiftesysteem || verw.afgiftesysteem,
                verwarmCode: savedItem.details?.verwarmCode || verw.code,
                verwarmRegeling: savedItem.details?.verwarmRegeling || verw.regeling,
                verwarmIdentiekeSystemen: savedItem.details?.verwarmIdentiekeSystemen || verw.identieke_systemen,
                verwarmDistributietype: savedItem.details?.verwarmDistributietype || verw.distributietype,
                verwarmHrKlasse: savedItem.details?.verwarmHrKlasse || verw.hr_klasse,
                verwarmPower: savedItem.details?.verwarmPower || verw.power,
                verwarmWaterzijdigIngeeregeld: savedItem.details?.verwarmWaterzijdigIngeeregeld || verw.waterzijdig_ingeregeld,
                verwarmPhotoUrl: savedItem.details?.verwarmPhotoUrl || verw.photo_url,

                tapSysteem: savedItem.details?.tapSysteem || tap.systeem,
                tapMerkType: savedItem.details?.tapMerkType || tap.merk_type,
                tapSpecsBcrg: savedItem.details?.tapSpecsBcrg || tap.specs_bcrg,
                tapTypeInstallatie: savedItem.details?.tapTypeInstallatie || tap.type_installatie,
                tapTypeOpwekker: savedItem.details?.tapTypeOpwekker || tap.type_opwekker,
                tapTypeToestel: savedItem.details?.tapTypeToestel || tap.type_toestel,
                tapCode: savedItem.details?.tapCode || tap.code,
                tapAfgifteKeuken: savedItem.details?.tapAfgifteKeuken || tap.afgifte_keuken,
                tapAfgifteBadkamer: savedItem.details?.tapAfgifteBadkamer || tap.afgifte_badkamer,
                tapCirculatieleiding: savedItem.details?.tapCirculatieleiding || tap.circulatieleiding,
                tapDwtw: savedItem.details?.tapDwtw || tap.dwtw,
                tapIdentiekeSystemen: savedItem.details?.tapIdentiekeSystemen || tap.identieke_systemen,
                tapPhotoUrl: savedItem.details?.tapPhotoUrl || tap.photo_url,

                koelSysteem: savedItem.details?.koelSysteem || koel.systeem,
                koelMerkType: savedItem.details?.koelMerkType || koel.merk_type,
                koelSpecsBcrg: savedItem.details?.koelSpecsBcrg || koel.specs_bcrg,
                koelTypeInstallatie: savedItem.details?.koelTypeInstallatie || koel.type_installatie,
                koelExpansie: savedItem.details?.koelExpansie || koel.expansie,
                koelCode: savedItem.details?.koelCode || koel.code,
                koelDistributiemedium: savedItem.details?.koelDistributiemedium || koel.distributiemedium,
                koelWatertemprater: savedItem.details?.koelWatertemprater || koel.water_temp,
                koelAfgiftesysteem: savedItem.details?.koelAfgiftesysteem || koel.afgiftesysteem,
                koelRegeling: savedItem.details?.koelRegeling || koel.regeling,
                koelIdentiekeSystemen: savedItem.details?.koelIdentiekeSystemen || koel.identieke_systemen,
                koelGeneratorsCount: savedItem.details?.koelGeneratorsCount || koel.generators_count,
                koelMainCirculationPump: savedItem.details?.koelMainCirculationPump || koel.main_circulation_pump,
                koelTypeToestel: savedItem.details?.koelTypeToestel || koel.type_toestel,
                koelPhotoUrl: savedItem.details?.koelPhotoUrl || koel.photo_url,

                zonSysteem: savedItem.details?.zonSysteem || zon.systeem,
                zonMerkType: savedItem.details?.zonMerkType || zon.merk_type,
                zonSpecsBcrg: savedItem.details?.zonSpecsBcrg || zon.specs_bcrg,
                zonAantal: savedItem.details?.zonAantal || zon.aantal,
                zonHellingshook: savedItem.details?.zonHellingshook || zon.hellingshook,
                zonCode: savedItem.details?.zonCode || zon.code,
                zonOppPerPanelen: savedItem.details?.zonOppPerPanelen || zon.opp_per_panelen,
                zonWattpiekvermogen: savedItem.details?.zonWattpiekvermogen || zon.wattpiekvermogen,
                zonBouwintegratie: savedItem.details?.zonBouwintegratie || zon.bouwintegratie,
                zonIdentiekeSystemen: savedItem.details?.zonIdentiekeSystemen || zon.identieke_systemen,
                zonTypeToestel: savedItem.details?.zonTypeToestel || zon.type_toestel,
                zonOrientatie: savedItem.details?.zonOrientatie || zon.orientatie,
                zonPhotoUrl: savedItem.details?.zonPhotoUrl || zon.photo_url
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
            newData.verwarming = updatedInstList.map((inst: any) => {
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
            newData.ventilatie = updatedInstList.map((inst: any) => {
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
            newData.tapwater = updatedInstList.map((inst: any) => {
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
            newData.koeling = updatedInstList.map((inst: any) => {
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
            newData.zonnepanelen = updatedInstList.map((inst: any) => {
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

      return newData;
    });
    try {
      hasUnsavedChanges.current = true;
    } catch (e) {}
  };

  const handleAddGboT = () => {
    try {
      hasUnsavedChanges.current = true;
    } catch (e) {}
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
    } catch (e) {}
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
    } catch (e) {}
    setData((prev) => ({ ...prev, constructies }));
  };

  const handleKozijnChange = (kozijnen: any[]) => {
    try {
      hasUnsavedChanges.current = true;
    } catch (e) {}
    setData((prev) => ({ ...prev, kozijnen }));
  };

  const handleOverstekChange = (overstek: any) => {
    try {
      hasUnsavedChanges.current = true;
    } catch (e) {}
    setData((prev) => ({ ...prev, overstek }));
  };

  const handleBulkDataUpdate = (extractedData: Partial<InspectionData>) => {
    try {
      hasUnsavedChanges.current = true;
    } catch (e) {}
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
                  const cl = apiData.client || {};
                  
                  initialDossier = {
                    ...initialDossier,
                    id: apiData.id,
                    status: apiData.status,
                    clientId: cl.id,
                    algemeen: {
                      field_flags: bd.field_flags || '',
                      woning: {
                        bouwfase: bd.bouwfase || 'Bestaande bouw',
                        opname: bd.opname || 'Basisopname',
                        adres: bd.adres || cl.address || '',
                        gebouwtype: bd.gebouwtype || 'Woonhuis',
                        subtype: bd.subtype || 'Eengezinswoning',
                        ligging: bd.ligging || 'Tussenwoning',
                        daktype: bd.daktype || 'Zadeldek',
                        gebouwhoogte: bd.gebouwhoogte || '8.5',
                        postcode: bd.postcode || cl.postcode || '',
                        pandId: bd.pand_id || '',
                        vboId: bd.vbo_id || '',
                        plaats: bd.plaats || cl.woonplaats || '',
                        wijk: bd.wijk || '',
                        gemeent: bd.gemeent || '',
                        technischComplex: '',
                        financieelComplex: '',
                        svbStatus: bd.svb_status || '',
                        bron: bd.bron || 'BAG',
                        floorConstructieType: bd.vloeren_type || '',
                        wallConstructieType: bd.wanden_type || ''
                      },
                      bewoner: {
                        nummer: '1',
                        persoon: cl.full_name || '',
                        adres: cl.address || '',
                        postcode: cl.postcode || '',
                        plaats: cl.woonplaats || '',
                        telefoon: cl.phone || '',
                        email: cl.email || ''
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
                    constructies: (apiData.constructies || []).map((c: any) => ({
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
                    })),
                    kozijnen: (apiData.kozijnen || []).map((k: any) => {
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
                    }),
                    verwarming: apiData.verwarming || null,
                    ventilatie: apiData.ventilatie || null,
                    tapwater: apiData.tapwater || null,
                    koeling: apiData.koeling || null,
                    zonnepanelen: apiData.zonnepanelen || null,
                    photos: apiData.photos || [],
                    bouwkundigRows: (apiData.bouwkundig_rows || []).map((b: any) => ({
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
                        try {
                          return b.field_flags ? JSON.parse(b.field_flags) : {};
                        } catch {
                          return {};
                        }
                      })()
                    })),
                    kozijnenLibrary: (apiData.kozijnen_library || []).map((kl: any) => ({
                      id: kl.id,
                      naam: kl.naam,
                      width: kl.width,
                      height: kl.height,
                      area: kl.area,
                      constructie: kl.constructie
                    })),
                    overstekRows: (apiData.overstek_rows || []).map((o: any) => ({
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
                      zonwering: o.zonwering
                    })),
                    building_details_owner: apiData.building_details_owner || null,
                    building_details_inspector: apiData.building_details_inspector || null,
                    building_details_backoffice: apiData.building_details_backoffice || null
                  };

                  // Reconstruct installations list from API one-to-many arrays and save to localStorage
                  const maxLen = Math.max(
                    (apiData.verwarming || []).length,
                    (apiData.ventilatie || []).length,
                    (apiData.tapwater || []).length,
                    (apiData.koeling || []).length,
                    (apiData.zonnepanelen || []).length
                  );

                  const loadedInstallationsList = [];
                  for (let i = 0; i < maxLen; i++) {
                    const verw = (apiData.verwarming || [])[i] || {};
                    const vent = (apiData.ventilatie || [])[i] || {};
                    const tap = (apiData.tapwater || [])[i] || {};
                    const koel = (apiData.koeling || [])[i] || {};
                    const zon = (apiData.zonnepanelen || [])[i] || {};

                    const instId = String(i + 1);

                     const flagsObj = verw.field_flags || vent.field_flags || tap.field_flags || koel.field_flags || zon.field_flags || '';
                     loadedInstallationsList.push({
                      id: instId,
                      dbVerwarmingId: verw.id,
                      dbVentilatieId: vent.id,
                      dbTapwaterId: tap.id,
                      dbKoelingId: koel.id,
                      dbZonnepanelenId: zon.id,
                      field_flags: flagsObj,
                      ventilatieName: vent.merk_type || `Ventilatie Systeem ${i + 1}`,
                      verwarmingName: verw.merk_type || `Verwarming Systeem ${i + 1}`,
                      tapwaterName: tap.merk_type || `Tapwater Systeem ${i + 1}`,
                      koelingName: koel.merk_type || `Koeling Systeem ${i + 1}`,
                      zonneName: zon.merk_type || `Solar Systeem ${i + 1}`,
                      details: {
                        field_flags: flagsObj,
                        ventSysteem: vent.systeem,
                        ventMerkType: vent.merk_type,
                        ventSpecsBcrg: vent.specs_bcrg,
                        ventVentilatiesysteem: vent.ventilatiesysteem,
                        ventSubsysteem: vent.subsysteem,
                        ventLuchtdichtheid: vent.luchtdichtheid,
                        ventVentilatoren: vent.ventilatoren,
                        ventFlowRate: vent.flow_rate,
                        ventTypeVentilator: vent.type_ventilator,
                        ventCode: vent.code,
                        ventDemandControl: vent.demand_control,
                        ventIdentiekeSystemen: vent.identieke_systemen,
                        ventHrEfficiency: vent.hr_efficiency,
                        ventNomPower: vent.nom_power,
                        ventMotorType: vent.motor_type,
                        ventFabrication: vent.fabrication,
                        ventBypass: vent.bypass,
                        ventTypeToestel: vent.type_toestel,

                        verwarmSysteem: verw.systeem,
                        verwarmMerkType: verw.merk_type,
                        verwarmSpecsBcrg: verw.specs_bcrg,
                        verwarmTypeopwekker: verw.type_opwekker,
                        verwarmTypeToestel: verw.type_toestel,
                        verwarmDistributiemedium: verw.distributiemedium,
                        verwarmWatertemprater: verw.water_temp,
                        verwarmAfgiftesysteem: verw.afgiftesysteem,
                        verwarmCode: verw.code,
                        verwarmRegeling: verw.regeling,
                        verwarmIdentiekeSystemen: verw.identieke_systemen,
                        verwarmDistributietype: verw.distributietype,
                        verwarmHrKlasse: verw.hr_klasse,
                        verwarmPower: verw.power,
                        verwarmWaterzijdigIngeeregeld: verw.waterzijdig_ingeregeld,

                        tapSysteem: tap.systeem,
                        tapMerkType: tap.merk_type,
                        tapSpecsBcrg: tap.specs_bcrg,
                        tapTypeInstallatie: tap.type_installatie,
                        tapTypeOpwekker: tap.type_opwekker,
                        tapTypeToestel: tap.type_toestel,
                        tapCode: tap.code,
                        tapAfgifteKeuken: tap.afgifte_keuken,
                        tapAfgifteBadkamer: tap.afgifte_badkamer,
                        tapCirculatieleiding: tap.circulatieleiding,
                        tapDwtw: tap.dwtw,
                        tapIdentiekeSystemen: tap.identieke_systemen,

                        koelSysteem: koel.systeem,
                        koelMerkType: koel.merk_type,
                        koelSpecsBcrg: koel.specs_bcrg,
                        koelTypeInstallatie: koel.type_installatie,
                        koelExpansie: koel.expansie,
                        koelCode: koel.code,
                        koelDistributiemedium: koel.distributiemedium,
                        koelWatertemprater: koel.water_temp,
                        koelAfgiftesysteem: koel.afgiftesysteem,
                        koelRegeling: koel.regeling,
                        koelIdentiekeSystemen: koel.identieke_systemen,
                        koelGeneratorsCount: koel.generators_count,
                        koelMainCirculationPump: koel.main_circulation_pump,
                        koelTypeToestel: koel.type_toestel,

                        zonSysteem: zon.systeem,
                        zonMerkType: zon.merk_type,
                        zonSpecsBcrg: zon.specs_bcrg,
                        zonAantal: zon.aantal,
                        zonHellingshook: zon.hellingshook,
                        zonCode: zon.code,
                        zonOppPerPanelen: zon.opp_per_panelen,
                        zonWattpiekvermogen: zon.wattpiekvermogen,
                        zonBouwintegratie: zon.bouwintegratie,
                        zonIdentiekeSystemen: zon.identieke_systemen,
                        zonTypeToestel: zon.type_toestel,
                        zonOrientatie: zon.orientatie
                      }
                    });
                  }

                  if (Array.isArray(apiData.photos)) {
                    initialDossier.photos = apiData.photos;
                    if (loadedInstallationsList.length > 0) {
                      localStorage.setItem(`mepa_installations_list_${apiData.id}`, JSON.stringify(loadedInstallationsList));
                      initialDossier.installations = loadedInstallationsList[0].details || {};
                    }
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
                  clientId: clientRecord.id,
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
              if (isInspector) {
                setCurrentView('invoersheet');
              } else {
                setCurrentView('dashboard');
              }
            }}
          />
        );
      case 'dashboard':
        return (
          <BackOfficeDashboard 
            data={data}
            onViewChange={setCurrentView}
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
                      className={`text-left rounded-2xl border-2 p-4 transition-all hover:shadow-md cursor-pointer ${
                        selected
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
                      className={`text-left rounded-2xl border-2 p-4 transition-all hover:shadow-md cursor-pointer ${
                        selected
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
      <BackOfficeSidebar 
        currentView={currentView} 
        onViewChange={setCurrentView} 
        onLogout={onLogout}
        userName={userProfile?.full_name || userName}
        items={visibleNavItems}
      />
      
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <TopBar
          showMenu={false}
          showUserMenu={true}
          userName={userProfile?.full_name || userName}
          profilePhoto={userProfile?.profile_picture}
          onManageProfile={() => setIsEditProfileOpen(true)}
          onLogout={onLogout}
          onOpenSettings={() => setCurrentView('settings')}
          leftContent={
            currentView === 'settings' ? (
              <span className="text-sm font-black text-slate-800 tracking-tight font-display">
                {t('settings.title') || 'Instellingen'}
              </span>
            ) : currentView !== 'inventory' ? (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest font-display">Project:</span>
                  <span className="text-xs font-black text-slate-800 bg-slate-100 px-3 py-1.5 rounded-xl shadow-xs">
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
          style={{ paddingTop: 'var(--app-topbar-height)' }}
          className={`flex-1 overflow-y-auto ${currentView === 'geometry' || currentView.startsWith('bouwkundig') || currentView.startsWith('geometry-') ? 'p-3' : 'p-6'} bg-[#f4f7f5]`}
        >
          <div className="w-full h-full max-w-screen-2xl mx-auto">
            {renderView()}
          </div>
        </main>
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
