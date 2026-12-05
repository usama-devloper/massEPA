import React, { useState, useEffect } from 'react';
import { CollapsibleSection, FieldGroup } from '../components/UI';
import { InspectionData, BuildingDetailsLevel, MultiLevelBuildingDetails, BuildingDetailsChangeLog } from '../types';
import { Plus, Trash2, GitCompare, History, Edit, Check, ArrowRight, AlertTriangle, Info, Clock, Save, RefreshCw, ChevronDown, ChevronUp, Filter, X, FileText, Upload, ZoomIn, ZoomOut, RotateCw } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { auditService } from '../services/auditService';
import { motion, AnimatePresence } from 'motion/react';

interface AlgemeenViewProps {
  data: InspectionData;
  onChange: (path: string, value: string | string[]) => void;
  onAddGboT: () => void;
  onDeleteGboT: (index: number) => void;
  auditId?: string;
}

const FLOOR_COUNT_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => ({
  value: String(num),
  label: String(num),
}));

const levelColors: Record<string, string> = {
  master: 'bg-gray-100 text-gray-800 border-gray-200',
  owner: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  inspector: 'bg-blue-100 text-blue-800 border-blue-200',
  intern: 'bg-purple-100 text-purple-800 border-purple-200',
  backoffice: 'bg-indigo-100 text-indigo-800 border-indigo-200'
};

const getFieldVal = (obj: any, key: string) => {
  if (!obj) return undefined;
  const camelKey = key.replace(/_([a-z])/g, (g) => g[1].toUpperCase());
  return obj[camelKey] !== undefined ? obj[camelKey] : obj[key];
};

const setFieldVal = (obj: any, key: string, val: any) => {
  if (!obj) return obj;
  const camelKey = key.replace(/_([a-z])/g, (g) => g[1].toUpperCase());
  return {
    ...obj,
    [key]: val,
    [camelKey]: val
  };
};

const renderBlueprintSVG = (address: string, postcode: string, place: string) => {
  return (
    <svg viewBox="0 0 800 500" className="w-full h-full text-slate-700 dark:text-slate-300 select-none">
      {/* Blueprint grid background */}
      <defs>
        <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="0.5" opacity="0.1" />
          <path d="M 8 0 L 8 40 M 16 0 L 16 40 M 24 0 L 24 40 M 32 0 L 32 40 M 0 8 L 800 8 M 0 16 L 800 16 M 0 24 L 800 24 M 0 32 L 800 32" fill="none" stroke="currentColor" strokeWidth="0.25" opacity="0.05" />
        </pattern>
      </defs>
      
      {/* Background Fill */}
      <rect width="100%" height="100%" fill="currentColor" className="text-slate-900/5 dark:text-slate-900" />
      <rect width="100%" height="100%" fill="url(#grid)" />
      
      {/* Border line */}
      <rect x="20" y="20" width="760" height="460" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.2" />
      
      {/* Walls */}
      <rect x="50" y="50" width="700" height="320" fill="none" stroke="currentColor" strokeWidth="4" opacity="0.85" />
      <line x1="280" y1="50" x2="280" y2="370" stroke="currentColor" strokeWidth="3" opacity="0.85" />
      <line x1="500" y1="50" x2="500" y2="370" stroke="currentColor" strokeWidth="3" opacity="0.85" />
      <line x1="280" y1="210" x2="500" y2="210" stroke="currentColor" strokeWidth="3" opacity="0.85" />
      
      {/* Room Labels & Dimensions */}
      <text x="165" y="190" fontFamily="monospace" fontSize="16" fontWeight="bold" fill="currentColor" textAnchor="middle" opacity="0.8">WOONKAMER</text>
      <text x="165" y="215" fontFamily="monospace" fontSize="11" fill="currentColor" textAnchor="middle" opacity="0.5">5.75m x 8.00m</text>
      
      <text x="390" y="120" fontFamily="monospace" fontSize="14" fontWeight="bold" fill="currentColor" textAnchor="middle" opacity="0.8">KEUKEN</text>
      <text x="390" y="140" fontFamily="monospace" fontSize="10" fill="currentColor" textAnchor="middle" opacity="0.5">4.40m x 4.00m</text>
      
      <text x="390" y="280" fontFamily="monospace" fontSize="14" fontWeight="bold" fill="currentColor" textAnchor="middle" opacity="0.8">SLAAPKAMER</text>
      <text x="390" y="300" fontFamily="monospace" fontSize="10" fill="currentColor" textAnchor="middle" opacity="0.5">4.40m x 4.00m</text>
      
      <text x="625" y="190" fontFamily="monospace" fontSize="14" fontWeight="bold" fill="currentColor" textAnchor="middle" opacity="0.8">BADKAMER</text>
      <text x="625" y="215" fontFamily="monospace" fontSize="10" fill="currentColor" textAnchor="middle" opacity="0.5">6.25m x 8.00m</text>
      
      {/* Doors and symbols */}
      <path d="M 50 180 A 30 30 0 0 1 80 210" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3,3" opacity="0.6" />
      <line x1="50" y1="210" x2="50" y2="180" stroke="currentColor" strokeWidth="3" opacity="0.85" />
      
      <path d="M 280 150 A 25 25 0 0 1 305 175" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3,3" opacity="0.6" />
      <line x1="280" y1="175" x2="280" y2="150" stroke="currentColor" strokeWidth="3" opacity="0.85" />
      
      <path d="M 500 250 A 25 25 0 0 0 475 225" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3,3" opacity="0.6" />
      <line x1="500" y1="225" x2="500" y2="250" stroke="currentColor" strokeWidth="3" opacity="0.85" />
      
      {/* Windows */}
      <rect x="120" y="47" width="90" height="6" fill="currentColor" className="text-blue-500/30" stroke="currentColor" strokeWidth="1.5" />
      <rect x="610" y="47" width="60" height="6" fill="currentColor" className="text-blue-500/30" stroke="currentColor" strokeWidth="1.5" />
      <rect x="350" y="367" width="80" height="6" fill="currentColor" className="text-blue-500/30" stroke="currentColor" strokeWidth="1.5" />
      
      {/* North arrow symbol */}
      <g transform="translate(700, 100)" opacity="0.6">
        <circle cx="0" cy="0" r="25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <line x1="0" y1="20" x2="0" y2="-20" stroke="currentColor" strokeWidth="2" />
        <polygon points="0,-25 -7,-12 7,-12" fill="currentColor" />
        <text x="12" y="-12" fontFamily="sans-serif" fontSize="12" fontWeight="bold" fill="currentColor">N</text>
      </g>
      
      {/* Scale bar */}
      <g transform="translate(50, 440)" opacity="0.6" fontFamily="monospace" fontSize="9">
        <line x1="0" y1="0" x2="100" y2="0" stroke="currentColor" strokeWidth="2" />
        <line x1="0" y1="-3" x2="0" y2="3" stroke="currentColor" strokeWidth="1" />
        <line x1="50" y1="-3" x2="50" y2="3" stroke="currentColor" strokeWidth="1" />
        <line x1="100" y1="-3" x2="100" y2="3" stroke="currentColor" strokeWidth="1" />
        <text x="0" y="-8" textAnchor="middle">0</text>
        <text x="50" y="-8" textAnchor="middle">2.5m</text>
        <text x="100" y="-8" textAnchor="middle">5.0m</text>
        <text x="120" y="3">Schaal: 1:50</text>
      </g>
      
      {/* Stamp block */}
      <g transform="translate(480, 385)" opacity="0.8">
        <rect x="0" y="0" width="270" height="75" fill="currentColor" className="text-white dark:text-slate-900" stroke="currentColor" strokeWidth="1.5" />
        <line x1="0" y1="25" x2="270" y2="25" stroke="currentColor" strokeWidth="1" opacity="0.3" />
        <line x1="0" y1="50" x2="270" y2="50" stroke="currentColor" strokeWidth="1" opacity="0.3" />
        <line x1="180" y1="25" x2="180" y2="75" stroke="currentColor" strokeWidth="1" opacity="0.3" />
        
        <text x="10" y="16" fontFamily="monospace" fontSize="9" fontWeight="bold" fill="currentColor">PROJECT: MASSEPA BRAND-VEILIGHEID</text>
        
        <text x="10" y="38" fontFamily="monospace" fontSize="8" fill="currentColor" opacity="0.7">ADRES:</text>
        <text x="55" y="38" fontFamily="monospace" fontSize="9" fontWeight="bold" fill="currentColor">{address || 'Onbekend'}</text>
        
        <text x="10" y="63" fontFamily="monospace" fontSize="8" fill="currentColor" opacity="0.7">POSTCODE:</text>
        <text x="65" y="63" fontFamily="monospace" fontSize="8" fontWeight="bold" fill="currentColor">{postcode || '-'} {place || ''}</text>
        
        <text x="190" y="38" fontFamily="monospace" fontSize="7" fill="currentColor" opacity="0.7">DATUM:</text>
        <text x="190" y="45" fontFamily="monospace" fontSize="8" fontWeight="bold" fill="currentColor">{new Date().toLocaleDateString('nl-NL')}</text>
        
        <text x="190" y="63" fontFamily="monospace" fontSize="7" fill="currentColor" opacity="0.7">STATUS:</text>
        <text x="190" y="70" fontFamily="monospace" fontSize="8" fontWeight="bold" className="text-emerald-600" fill="currentColor">GEVERIFIEERD</text>
      </g>
    </svg>
  );
};

const AlgemeenView: React.FC<AlgemeenViewProps> = ({ data, onChange, onAddGboT, onDeleteGboT, auditId }) => {
  const { t } = useLanguage();
  const activeRole = localStorage.getItem('user_role') || 'CLIENT';

  const startFloorOptions = [
    { value: 0, label: t('general.options.groundFloor') || 'Begane grond' },
    { value: 1, label: t('general.options.firstFloor') || '1e verdieping' },
    { value: 2, label: t('general.options.secondFloor') || '2e verdieping' },
    { value: 3, label: t('general.options.thirdFloor') || '3e verdieping' },
    { value: 4, label: t('general.options.fourthFloor') || '4e verdieping' },
    { value: 5, label: t('general.options.fifthFloor') || '5e verdieping' },
    { value: 6, label: t('general.options.sixthFloor') || '6e verdieping' },
    { value: 7, label: t('general.options.seventhFloor') || '7e verdieping' },
    { value: 8, label: t('general.options.eighthFloor') || '8e verdieping' },
    { value: 9, label: t('general.options.ninthFloor') || '9e verdieping' }
  ];

  const numberOfFloorsOptions = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => ({
    value: n,
    label: String(n)
  }));
  
  const levelNames: Record<string, string> = {
    master: t('buildingDetails.levels.master') || 'Master (BAG)',
    owner: t('buildingDetails.levels.owner') || 'Bewoner',
    inspector: t('buildingDetails.levels.inspector') || 'Inspecteur',
    intern: t('buildingDetails.levels.intern') || 'Intern',
    backoffice: t('buildingDetails.levels.backoffice') || 'Backoffice (Definitief)'
  };
  
  // UI Tabs State
  const [activeTab, setActiveTab] = useState<'compare' | 'edit' | 'history'>('edit');
  const [levelsData, setLevelsData] = useState<MultiLevelBuildingDetails | null>(null);
  const [changeLogs, setChangeLogs] = useState<BuildingDetailsChangeLog[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  
  // Editing state
  const [editingLevel, setEditingLevel] = useState<string>(() => {
    if (activeRole === 'CLIENT') return 'owner';
    if (activeRole === 'INSPECTOR') return 'inspector';
    if (activeRole === 'BID_INTERN') return 'intern';
    return 'backoffice'; // Default for BACK_OFFICE, ADMIN
  });
  
  const [localLevelData, setLocalLevelData] = useState<Partial<BuildingDetailsLevel>>({});
  const [expandedFields, setExpandedFields] = useState<Record<string, boolean>>({});
  const [showOnlyConflicts, setShowOnlyConflicts] = useState<boolean>(false);

  // States & Refs for has_floor_plans file management
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [uploadingLevel, setUploadingLevel] = useState<string | null>(null);
  const [viewingFile, setViewingFile] = useState<{ name: string; size: string; level: string } | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotation, setRotation] = useState(0);

  useEffect(() => {
    if (viewingFile) {
      setZoomLevel(1);
      setRotation(0);
    }
  }, [viewingFile]);

  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [isLoadingFile, setIsLoadingFile] = useState<boolean>(false);

  useEffect(() => {
    if (!viewingFile || !auditId) {
      setObjectUrl(null);
      return;
    }
    
    let active = true;
    let createdUrl: string | null = null;
    setIsLoadingFile(true);
    
    const loadFile = async () => {
      try {
        const blob = await auditService.getFloorPlanFileBlob(auditId, viewingFile.level);
        if (active) {
          createdUrl = URL.createObjectURL(blob);
          setObjectUrl(createdUrl);
        }
      } catch (err) {
        console.error('Failed to load floorplan file:', err);
      } finally {
        if (active) {
          setIsLoadingFile(false);
        }
      }
    };
    
    loadFile();
    
    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [viewingFile, auditId]);

  const currentAddress = data.algemeen?.woning?.adres || 'default';

  const floorPlanFile = getFieldVal(localLevelData, 'floor_plan_filename') ? {
    name: getFieldVal(localLevelData, 'floor_plan_filename'),
    size: getFieldVal(localLevelData, 'floor_plan_size') || '0.00 MB'
  } : null;

  const triggerFileUpload = (level: string) => {
    setUploadingLevel(level);
    fileInputRef.current?.click();
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !uploadingLevel) return;
    const file = files[0];
    
    try {
      if (auditId) {
        await auditService.uploadFloorPlan(auditId, uploadingLevel, file);
        await loadMultiLevelData();
      } else {
        onChange('algemeen.woning.has_floor_plans', 'Ja');
      }
      alert(t('woningdossier.fileUploaded') || 'Bestand succesvol geüpload');
    } catch (err: any) {
      alert(err.message || 'Kon bestand niet opslaan');
    } finally {
      setUploadingLevel(null);
      e.target.value = '';
    }
  };

  const handleRemoveFile = async (level: string) => {
    if (!confirm(t('common.confirmDelete') || 'Weet u zeker dat u dit bestand wilt verwijderen?')) return;
    
    try {
      if (auditId) {
        await auditService.deleteFloorPlan(auditId, level);
        await loadMultiLevelData();
      } else {
        onChange('algemeen.woning.has_floor_plans', 'Nee');
      }
    } catch (err: any) {
      alert(err.message || 'Kon bestand niet verwijderen');
    }
  };

  const getFileViewer = () => {
    if (!viewingFile || !auditId) return null;
    
    if (isLoadingFile) {
      return (
        <div className="flex flex-col items-center justify-center gap-3 p-8 text-gray-400">
          <RefreshCw size={24} className="animate-spin text-primary" />
          <span className="text-xs font-medium">Laden van bestand...</span>
        </div>
      );
    }

    if (!objectUrl) {
      return (
        <div className="flex flex-col items-center justify-center gap-2 p-8 text-gray-400">
          <AlertTriangle size={24} className="text-red-500" />
          <span className="text-xs font-medium">Kon bestand niet inladen.</span>
        </div>
      );
    }
    
    const ext = viewingFile.name.split('.').pop()?.toLowerCase();
    
    if (ext === 'pdf') {
      return (
        <iframe 
          src={objectUrl} 
          className="w-full h-full border-0 bg-white" 
          title={viewingFile.name} 
        />
      );
    }
    
    if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext || '')) {
      return (
        <div className="w-full h-full flex items-center justify-center p-4 bg-slate-900/40">
          <img 
            src={objectUrl} 
            alt={viewingFile.name} 
            className="max-w-full max-h-full object-contain shadow-md rounded"
            referrerPolicy="no-referrer"
          />
        </div>
      );
    }
    
    // Fallback: render blueprint
    return (
      <div 
        style={{
          transform: `scale(${zoomLevel}) rotate(${rotation}deg)`,
          transition: 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
        }}
        className="w-full max-w-[800px] aspect-[800/500] p-4 flex items-center justify-center origin-center"
      >
        {renderBlueprintSVG(
          getFieldVal(localLevelData, 'adres') || data.algemeen?.bewoner?.adres || 'Jaagment 1',
          getFieldVal(localLevelData, 'postcode') || data.algemeen?.bewoner?.postcode || '1314 NL',
          getFieldVal(localLevelData, 'plaats') || data.algemeen?.bewoner?.plaats || 'Almere'
        )}
      </div>
    );
  };

  // Helper to resolve the value based on the specified priority: inspector > backoffice > owner (bewoner) > intern > master
  const getResolvedValue = (fieldKey: keyof BuildingDetailsLevel) => {
    if (!levelsData) return { val: '', source: '', levelKey: '' };
    
    const priorities = [
      { name: 'inspector', label: t('buildingDetails.levels.inspector') || 'Inspecteur', key: 'inspector' },
      { name: 'backoffice', label: t('buildingDetails.levels.backoffice') || 'Backoffice', key: 'backoffice' },
      { name: 'owner', label: t('buildingDetails.levels.owner') || 'Bewoner', key: 'owner' },
      { name: 'intern', label: t('buildingDetails.levels.intern') || 'Intern', key: 'intern' },
      { name: 'master', label: t('buildingDetails.levels.master') || 'Master (BAG)', key: 'master' }
    ];
    
    for (const prio of priorities) {
      const levelRecord = levelsData[prio.name as keyof MultiLevelBuildingDetails];
      if (levelRecord) {
        const val = getFieldVal(levelRecord, fieldKey);
        if (val !== null && val !== undefined && val !== '' && val !== 'None' && val !== '[]') {
          return { val, source: prio.label, levelKey: prio.name };
        }
      }
    }
    return { val: '', source: 'Geen', levelKey: '' };
  };

  const handleFlagChange = (fieldKey: string, flag: 'critical' | 'moderate' | 'confirmed' | null) => {
    try {
      const currentFlagsStr = getFieldVal(localLevelData, 'field_flags') || '{}';
      const parsedFlags = typeof currentFlagsStr === 'string' ? JSON.parse(currentFlagsStr) : currentFlagsStr;
      
      const newFlags = { ...parsedFlags };
      if (flag === null) {
        delete newFlags[fieldKey];
      } else {
        newFlags[fieldKey] = flag;
      }
      
      const jsonStr = JSON.stringify(newFlags);
      setLocalLevelData(prev => ({
        ...prev,
        field_flags: jsonStr,
        fieldFlags: jsonStr
      }));
    } catch (err) {
      console.error('Error updating field flags:', err);
    }
  };

  const getFieldFlag = (fieldKey: string): 'critical' | 'moderate' | 'confirmed' | null => {
    try {
      const currentFlagsStr = getFieldVal(localLevelData, 'field_flags') || '{}';
      const parsedFlags = typeof currentFlagsStr === 'string' ? JSON.parse(currentFlagsStr) : currentFlagsStr;
      return parsedFlags[fieldKey] || null;
    } catch (err) {
      return null;
    }
  };

  const getInputClass = (fieldKey: string, baseClass: string = 'input-field') => {
    const flag = getFieldFlag(fieldKey);
    if (flag === 'critical') return `${baseClass} !border-red-500 focus:!border-red-600 focus:!ring-red-100`;
    if (flag === 'moderate') return `${baseClass} !border-amber-500 focus:!border-amber-600 focus:!ring-amber-100`;
    if (flag === 'confirmed') return `${baseClass} !border-green-500 focus:!border-green-600 focus:!ring-green-100`;
    return baseClass;
  };

  const getGboTList = (): string[] => {
    try {
      const val = getFieldVal(localLevelData, 'gbo_ts');
      if (!val) return [''];
      const parsed = typeof val === 'string' ? JSON.parse(val) : val;
      if (Array.isArray(parsed)) return parsed.map(String);
      return [String(parsed)];
    } catch {
      return [''];
    }
  };

  const saveGboTList = (list: string[]) => {
    const jsonStr = JSON.stringify(list);
    setLocalLevelData(prev => ({
      ...prev,
      gbo_ts: jsonStr,
      gboTs: jsonStr
    }));
  };

  const handleAddGboT = () => {
    const list = getGboTList();
    const maxFloors = parseInt(String(getFieldVal(localLevelData, 'number_of_floors') || '1'), 10) || 1;
    if (list.length < maxFloors) {
      saveGboTList([...list, '']);
    } else {
      alert(`Maximum aantal GBO-T oppervlaktes bereikt gebaseerd op het aantal verdiepingen (${maxFloors})`);
    }
  };

  const handleRemoveGboT = (index: number) => {
    const list = getGboTList();
    if (list.length > 1) {
      const newList = list.filter((_, i) => i !== index);
      saveGboTList(newList);
    }
  };

  const handleGboTValueChange = (index: number, val: string) => {
    const list = getGboTList();
    const newList = [...list];
    newList[index] = val;
    saveGboTList(newList);
  };

  const toggleExpandField = (fieldKey: string) => {
    setExpandedFields(prev => ({
      ...prev,
      [fieldKey]: !prev[fieldKey]
    }));
  };

  // Map roles to editable levels
  const isBackOfficeOrAdmin = activeRole === 'BACK_OFFICE' || activeRole === 'ADMIN';
  
  const canEditLevel = (level: string) => {
    if (isBackOfficeOrAdmin) return true;
    if (level === 'owner' && activeRole === 'CLIENT') return true;
    if (level === 'inspector' && activeRole === 'INSPECTOR') return true;
    if (level === 'intern' && activeRole === 'BID_INTERN') return true;
    return false;
  };

  const enrichWithSnakeKeys = (obj: any) => {
    if (!obj) return obj;
    const enriched = { ...obj };
    for (const key of Object.keys(obj)) {
      const snakeKey = key.replace(/[A-Z]/g, letter => "_" + letter.toLowerCase());
      if (snakeKey !== key) {
        enriched[snakeKey] = obj[key];
      }
    }
    return enriched;
  };

  const loadMultiLevelData = async () => {
    if (!auditId) return;
    setIsLoading(true);
    try {
      const levels = await auditService.getMultiLevelBuildingDetails(auditId);
      setLevelsData(levels);
      
      const logs = await auditService.getBuildingDetailsLogs(auditId);
      setChangeLogs(logs);
      
      // Initialize local copy for editor
      if (levels[editingLevel]) {
        setLocalLevelData(enrichWithSnakeKeys(levels[editingLevel]));
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMultiLevelData();
  }, [auditId, editingLevel]);

  // Sync editor data copy when tab changes to edit
  useEffect(() => {
    if (activeTab === 'edit' && levelsData && levelsData[editingLevel]) {
      setLocalLevelData(enrichWithSnakeKeys(levelsData[editingLevel]));
    }
  }, [activeTab, editingLevel, levelsData]);

  const handleFieldChange = (field: keyof BuildingDetailsLevel, value: any) => {
    const camelKey = String(field).replace(/_([a-z])/g, (g) => g[1].toUpperCase());
    setLocalLevelData(prev => ({
      ...prev,
      [field]: value,
      [camelKey]: value
    }));
  };

  const handleSaveLevel = async () => {
    if (!auditId) return;
    setIsSaving(true);
    try {
      const updated = await auditService.updateLevelBuildingDetails(auditId, editingLevel, localLevelData);
      
      // Update levels view state
      setLevelsData(prev => prev ? {
        ...prev,
        [editingLevel]: updated
      } : null);

      // Refresh log list
      const logs = await auditService.getBuildingDetailsLogs(auditId);
      setChangeLogs(logs);
      
      // Propagate changes to baseline state if editing matching level
      const roleToLevel: Record<string, string> = {
        'CLIENT': 'owner',
        'INSPECTOR': 'inspector',
        'BID_INTERN': 'intern',
        'BACK_OFFICE': 'backoffice',
        'ADMIN': 'backoffice'
      };
      
      if (editingLevel === roleToLevel[activeRole]) {
        // Sync modified columns
        Object.keys(localLevelData).forEach(k => {
          const val = localLevelData[k as keyof BuildingDetailsLevel];
          const technicalFields = ['gboTs', 'gbo_ts', 'leitungdoorvoeren', 'aantal_avr', 'aantal', 'avr'];
          if (technicalFields.includes(k)) {
            if (k === 'gbo_ts' || k === 'gboTs') {
              const parsed = typeof val === 'string' ? JSON.parse(val) : val;
              onChange('algemeen.technical.gboTs', parsed);
            } else if (k === 'leitungdoorvoeren') {
              onChange('algemeen.technical.leitungdoorvoeren', val);
            } else if (k === 'aantal_avr') {
              onChange('algemeen.technical.avr', String(val || ''));
            }
          } else {
            const fieldMap: Record<string, string> = {
              adres: 'adres',
              postcode: 'postcode',
              plaats: 'plaats',
              wijk: 'wijk',
              neighborhood: 'neighborhood',
              gemeent: 'gemeent',
              bouwfase: 'bouwfase',
              opname: 'opname',
              svb_status: 'svbStatus',
              bron: 'bron',
              gebouwtype: 'gebouwtype',
              subtype: 'subtype',
              ligging: 'ligging',
              daktype: 'daktype',
              gebouwhoogte: 'gebouwhoogte',
              renovation_status: 'renovationStatus',
              renovation_year: 'renovationYear',
              bouwjaar: 'bouwjaar',
              pand_id: 'pandId',
              vbo_id: 'vboId',
              start_floor: 'start_floor',
              number_of_floors: 'number_of_floors',
              basement: 'basement',
              crawling_space: 'crawling_space',
              has_floor_plans: 'has_floor_plans',
              floorplan_questions: 'floorplan_questions',
              vloeren_type: 'vloerenType',
              wanden_type: 'wandenType'
            };
            const mappedKey = fieldMap[k] || k;
            onChange(`algemeen.woning.${mappedKey}`, val === null || val === undefined ? '' : String(val));
          }
        });
      }
      
      alert(t('general.saveSuccess') || 'Gegevens succesvol opgeslagen');
      setActiveTab('compare');
    } catch (err: any) {
      alert(err.message || 'Kon gegevens niet opslaan');
    } finally {
      setIsSaving(false);
    }
  };

  const handleApplyToBackoffice = async (field: keyof BuildingDetailsLevel, value: any) => {
    if (!auditId || !levelsData) return;
    
    const backofficeData = levelsData.backoffice ? { ...levelsData.backoffice } : {};
    backofficeData[field] = value as any;
    
    try {
      const updated = await auditService.updateLevelBuildingDetails(auditId, 'backoffice', {
        [field]: value
      });
      
      setLevelsData(prev => prev ? {
        ...prev,
        backoffice: updated
      } : null);
      
      const logs = await auditService.getBuildingDetailsLogs(auditId);
      setChangeLogs(logs);
      
      // Also propagate to parent baseline state if we are backoffice/admin active
      if (isBackOfficeOrAdmin) {
        const technicalFields = ['gboTs', 'gbo_ts', 'leitungdoorvoeren', 'aantal_avr', 'aantal', 'avr'];
        if (technicalFields.includes(field)) {
          if (field === 'gbo_ts' || field === 'gboTs') {
            const parsed = typeof value === 'string' ? JSON.parse(value) : value;
            onChange('algemeen.technical.gboTs', parsed);
          } else if (field === 'leitungdoorvoeren') {
            onChange('algemeen.technical.leitungdoorvoeren', value);
          } else if (field === 'aantal_avr') {
            onChange('algemeen.technical.avr', String(value || ''));
          }
        } else {
          const fieldMap: Record<string, string> = {
            adres: 'adres',
            postcode: 'postcode',
            plaats: 'plaats',
            wijk: 'wijk',
            neighborhood: 'neighborhood',
            gemeent: 'gemeent',
            bouwfase: 'bouwfase',
            opname: 'opname',
            svb_status: 'svbStatus',
            bron: 'bron',
            gebouwtype: 'gebouwtype',
            subtype: 'subtype',
            ligging: 'ligging',
            daktype: 'daktype',
            gebouwhoogte: 'gebouwhoogte',
            renovation_status: 'renovationStatus',
            renovation_year: 'renovationYear',
            bouwjaar: 'bouwjaar',
            pand_id: 'pandId',
            vbo_id: 'vboId',
            start_floor: 'start_floor',
            number_of_floors: 'number_of_floors',
            basement: 'basement',
            crawling_space: 'crawling_space',
            has_floor_plans: 'has_floor_plans',
            floorplan_questions: 'floorplan_questions',
            vloeren_type: 'vloerenType',
            wanden_type: 'wandenType'
          };
          const mappedKey = fieldMap[field] || field;
          onChange(`algemeen.woning.${mappedKey}`, value === null || value === undefined ? '' : String(value));
        }
      }
    } catch (err: any) {
      alert(err.message || 'Kon waarde niet overnemen');
    }
  };

  // Compare grid definition
  const fieldsToCompare: { key: keyof BuildingDetailsLevel; label: string }[] = [
    // Address Details
    { key: 'adres', label: t('general.adres') || 'Adres' },
    { key: 'postcode', label: t('general.postcode') || 'Postcode' },
    { key: 'plaats', label: t('general.plaats') || 'Plaats' },
    { key: 'wijk', label: t('general.wijk') || 'Wijk' },
    { key: 'neighborhood', label: t('general.neighborhood') || 'Buurt' },
    { key: 'gemeent', label: t('general.gemeent') || 'Gemeente' },
    { key: 'bouwjaar', label: t('general.bouwjaar') || 'Bouwjaar' },
    { key: 'pand_id', label: t('general.pandId') || 'BAG Pand ID' },
    { key: 'vbo_id', label: t('general.vboId') || 'BAG VBO ID' },

    // Classification & Bouwdetails
    { key: 'bouwfase', label: t('general.bouwfase') || 'Bouwfase' },
    { key: 'opname', label: t('general.opname') || 'Opnametype' },
    { key: 'gebouwtype', label: t('general.gebouwtype') || 'Gebouwtype' },
    { key: 'subtype', label: t('general.subtype') || 'Subtype' },
    { key: 'ligging', label: t('general.ligging') || 'Ligging' },
    { key: 'daktype', label: t('general.daktype') || 'Daktype' },
    { key: 'gebouwhoogte', label: t('general.gebouwhoogte') || 'Gebouwhoogte' },
    { key: 'renovation_status', label: t('general.renovationStatus') || 'Renovatie Status' },
    { key: 'renovation_year', label: t('general.renovationYear') || 'Renovatiejaar' },
    { key: 'svb_status', label: t('general.svbStatus') || 'SVB Status' },
    { key: 'bron', label: t('general.bron') || 'Bron' },
    { key: 'vloeren_type', label: t('general.vloerenType') || 'Floor constructie type' },
    { key: 'wanden_type', label: t('general.wandenType') || 'Wall constructie type' },

    // Technical Specifics
    { key: 'gbo_ts', label: t('general.gboTs') || 'GBO-T Oppervlaktes' },
    { key: 'leitungdoorvoeren', label: t('general.leidingdoorvoeren') || 'Leidingdoorvoeren' },
    { key: 'aantal_avr', label: t('general.aantalAvr') || 'Aantal AVR grilles' },
    { key: 'start_floor', label: t('general.startFloor') || 'Startverdieping' },
    { key: 'number_of_floors', label: t('general.numberOfFloors') || 'Aantal verdiepingen' },
    { key: 'basement', label: t('general.basement') || 'Kelder' },
    { key: 'crawling_space', label: t('general.crawlingSpace') || 'Kruipruimte' },
    { key: 'has_floor_plans', label: t('general.hasFloorPlans') || 'Plattegronden aanwezig' }
  ];

  // Helper to translate database values (which are saved in Dutch) dynamically to the active locale
  const translateDbValue = (val: any) => {
    if (val === null || val === undefined || val === '') return val;
    const strVal = String(val).trim();
    
    const mapping: Record<string, string> = {
      'Bestaande bouw': t('general.options.bestaandeBouw') || 'Bestaande bouw',
      'Nieuwbouw': t('general.options.nieuwbouw') || 'Nieuwbouw',
      'Renovatie': t('general.options.renovatie') || 'Renovatie',
      'Basisopname': t('general.options.basisopname') || 'Basisopname',
      'Detailopname': t('general.options.detailopname') || 'Detailopname',
      'Woonhuis': t('general.options.woonhuis') || 'Woonhuis',
      'Woongebouw': t('general.options.woongebouw') || 'Woongebouw',
      'Woonwagen': t('general.options.woonwagen') || 'Woonwagen',
      'Tussenwoning': t('general.options.tussenwoning') || 'Tussenwoning',
      'Hoekwoning': t('general.options.hoekwoning') || 'Hoekwoning',
      'Eindwoning': t('general.options.eindwoning') || 'Eindwoning',
      'Twee-onder-één-kap': t('general.options.tweeOnderEenKap') || 'Twee-onder-één-kap',
      'Vrijstaande woning': t('general.options.vrijstaand') || 'Vrijstaande woning',
      'Eengezinswoning': t('general.options.eengezinswoning') || 'Eengezinswoning',
      'Zadeldak': t('general.options.zadeldak') || 'Zadeldak',
      'Plat dak': t('general.options.platDak') || 'Plat dak',
      'Lessenaarsdak': t('general.options.lessenaarsdak') || 'Lessenaarsdak',
      'Schilddak': t('general.options.schilddak') || 'Schilddak',
      'Mansardedak': t('general.options.mansardedak') || 'Mansardedak',
      'Beschut': t('general.options.beschut') || 'Beschut',
      'Niet beschut': t('general.options.nietBeschut') || 'Niet beschut',
      'Onbekend': t('general.options.onbekend') || 'Onbekend',
      'Ja': t('common.yes') || t('general.options.ja') || 'Ja',
      'Nee': t('common.no') || t('general.options.nee') || 'Nee'
    };

    return mapping[strVal] !== undefined ? mapping[strVal] : val;
  };

  // Helper to format values for display in comparison grid
  const formatVal = (val: any, fieldKey: string, levelKey?: string) => {
    if (val === null || val === undefined || val === '') return <span className="text-gray-400 italic text-[11px]">{t('buildingDetails.empty') || '- Leeg -'}</span>;
    
    if (fieldKey === 'has_floor_plans') {
      const dbText = translateDbValue(val) || 'Nee';
      const cleanVal = String(val).trim();
      
      let hasFile = false;
      let fileName = '';
      let fileSize = '';
      if (levelKey && levelsData) {
        const record = levelsData[levelKey as keyof MultiLevelBuildingDetails];
        const fname = getFieldVal(record, 'floor_plan_filename');
        const fsize = getFieldVal(record, 'floor_plan_size');
        if (fname) {
          hasFile = true;
          fileName = fname;
          fileSize = fsize || '0.00 MB';
        }
      }

      if (cleanVal === 'Ja') {
        return (
          <div className="flex items-center gap-1.5">
            <span className="text-emerald-700 font-bold">{dbText}</span>
            {hasFile ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setViewingFile({
                    name: fileName,
                    size: fileSize,
                    level: levelKey || 'backoffice'
                  });
                }}
                className="p-1 text-emerald-600 hover:text-emerald-850 hover:bg-emerald-50 rounded transition-all flex items-center"
                title={`Bekijk plattegrond: ${fileName} (${fileSize})`}
              >
                <FileText size={13} />
              </button>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (levelKey && canEditLevel(levelKey)) {
                    triggerFileUpload(levelKey);
                  } else if (!levelKey) {
                    triggerFileUpload(editingLevel);
                  } else {
                    alert("U heeft geen rechten om dit niveau te bewerken");
                  }
                }}
                className="p-1 text-amber-500 hover:text-amber-700 hover:bg-amber-50 rounded transition-all flex items-center"
                title="Geen bestand geüpload. Klik om te uploaden."
              >
                <Upload size={13} />
              </button>
            )}
          </div>
        );
      } else {
        const isEditable = levelKey ? canEditLevel(levelKey) : true;
        return (
          <div className="flex items-center gap-1.5">
            <span className="text-gray-600">{dbText}</span>
            {isEditable && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (levelKey) {
                    triggerFileUpload(levelKey);
                  } else {
                    triggerFileUpload(editingLevel);
                  }
                }}
                className="p-1 text-gray-400 hover:text-primary hover:bg-gray-105 rounded transition-all flex items-center"
                title="Plattegrond uploaden"
              >
                <Upload size={13} />
              </button>
            )}
          </div>
        );
      }
    }

    if (fieldKey === 'gbo_ts') {
      try {
        const parsed = typeof val === 'string' ? JSON.parse(val) : val;
        if (Array.isArray(parsed)) return parsed.join(', ') + ' m²';
      } catch {
        return translateDbValue(val);
      }
    }
    return translateDbValue(val);
  };

  // Helper to check if values in a row differ
  const hasDifference = (field: keyof BuildingDetailsLevel) => {
    if (!levelsData) return false;
    const values = [
      getFieldVal(levelsData.master, field),
      getFieldVal(levelsData.owner, field),
      getFieldVal(levelsData.inspector, field),
      getFieldVal(levelsData.intern, field),
      getFieldVal(levelsData.backoffice, field)
    ].map(v => (v === null || v === undefined ? '' : String(v)));
    
    // Filter empty values and check if there are unique non-empty values
    const uniqueValues = Array.from(new Set(values));
    return uniqueValues.length > 1;
  };

  if (!auditId) {
    // Return standard baseline form if audit ID is not provided
    return (
      <div className="max-w-4xl space-y-6 animate-in fade-in">
        <CollapsibleSection title={t('general.addressDetails')}>
          <p className="text-sm text-gray-500 mb-4">Lokaal bewerkingsformulier voor de consolidated building details:</p>
          <div className="grid grid-cols-1 gap-y-3">
            <FieldGroup label={t('general.adres')}>
              <input className="input-field" value={data.algemeen.woning.adres || ''} onChange={(e) => onChange('algemeen.woning.adres', e.target.value)} />
            </FieldGroup>
          </div>
        </CollapsibleSection>
      </div>
    );
  }

  return (
    <div className="max-w-6xl space-y-6 animate-in fade-in">
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{t('buildingDetails.title') || 'Algemeen & Gebouwbeheer'}</h1>
          <p className="text-sm text-gray-500 mt-1">{t('buildingDetails.subtitle') || 'Beheer gebouwkenmerken op meerdere niveaus met een volledig wijzigingslog.'}</p>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={loadMultiLevelData}
            disabled={isLoading}
            className="p-2 border border-gray-200 text-gray-600 hover:text-primary hover:border-primary/30 rounded transition-all bg-white disabled:opacity-50"
            title={t('buildingDetails.refreshData') || 'Gegevens vernieuwen'}
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 bg-white p-1 rounded shadow-xs border">
        <button
          onClick={() => setActiveTab('edit')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider rounded transition-all ${
            activeTab === 'edit'
              ? 'bg-primary text-white shadow-sm'
              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
          }`}
        >
          <Edit size={14} /> {t('buildingDetails.fillData') || 'Gegevens Invullen'}
        </button>
        <button
          onClick={() => setActiveTab('compare')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider rounded transition-all ${
            activeTab === 'compare'
              ? 'bg-primary text-white shadow-sm'
              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
          }`}
        >
          <GitCompare size={14} /> {t('buildingDetails.compareLevels') || 'Niveaus Vergelijken'}
        </button>
        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider rounded transition-all ${
            activeTab === 'history'
              ? 'bg-primary text-white shadow-sm'
              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
          }`}
        >
          <History size={14} /> {(t('buildingDetails.changeHistory') || 'Wijzigingshistorie ({count})').replace('{count}', String(changeLogs.length))}
        </button>
      </div>
       {isLoading ? (
        <div className="bg-white border border-gray-100 rounded p-12 flex flex-col items-center justify-center">
          <RefreshCw size={24} className="animate-spin text-primary mb-2" />
          <span className="text-sm font-medium text-gray-500">{t('common.loading') || 'Laden van multi-level gegevens...'}</span>
        </div>
      ) : (
        <>
          {/* TAB 1: COMPARE */}
          {activeTab === 'compare' && levelsData && (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2">
              {/* Introduction & Filter Header */}
              <div className="bg-white rounded border border-gray-200 shadow-sm p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-gray-900">{t('buildingDetails.consolidatedTitle') || 'Geconsolideerde Gegevens (Master Tabel)'}</h3>
                  <p className="text-xs text-gray-500">
                    {t('buildingDetails.consolidatedSubtitle') || 'Dit overzicht toont de actieve geconsolideerde waarden op basis van prioriteit:'}
                    <span className="font-semibold text-primary ml-1">{t('buildingDetails.priorityExplanation') || 'Inspecteur > Backoffice > Bewoner > Intern > Master (BAG)'}</span>.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                  <button
                    onClick={() => {
                      const allKeys = fieldsToCompare.reduce((acc, f) => {
                        acc[f.key] = true;
                        return acc;
                      }, {} as Record<string, boolean>);
                      // If any are not expanded, expand all. Otherwise collapse all.
                      const anyCollapsed = fieldsToCompare.some(f => !expandedFields[f.key]);
                      if (anyCollapsed) {
                        setExpandedFields(allKeys);
                      } else {
                        setExpandedFields({});
                      }
                    }}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded text-gray-700 transition-colors"
                  >
                    <GitCompare size={14} />
                    {fieldsToCompare.some(f => !expandedFields[f.key]) ? (t('buildingDetails.expandAll') || 'Alles uitklappen') : (t('buildingDetails.collapseAll') || 'Alles inklappen')}
                  </button>
                  <button
                    onClick={() => setShowOnlyConflicts(prev => !prev)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border rounded transition-all ${
                      showOnlyConflicts
                        ? 'bg-amber-50 border-amber-300 text-amber-800 shadow-xs'
                        : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                    }`}
                  >
                    <Filter size={14} />
                    <span>{t('buildingDetails.showOnlyConflicts') || 'Toon alleen afwijkende velden'}</span>
                    <span className={`ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded-full ${
                      showOnlyConflicts ? 'bg-amber-200 text-amber-900' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {fieldsToCompare.filter(f => hasDifference(f.key)).length}
                    </span>
                  </button>
                </div>
              </div>

              {/* Master Table Grid */}
              <div className="bg-white rounded border border-gray-200 shadow-sm overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 font-bold uppercase tracking-wider">
                      <th className="p-3 w-1/4">{t('buildingDetails.field') || 'Veld'}</th>
                      <th className="p-3 w-5/12">{t('buildingDetails.consolidatedValue') || 'Geconsolideerde Waarde'}</th>
                      <th className="p-3 w-1/5">{t('buildingDetails.activeSource') || 'Actieve Bron'}</th>
                      <th className="p-3 w-1/8 text-right">{t('buildingDetails.statusAction') || 'Status / Actie'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {fieldsToCompare
                      .filter(field => !showOnlyConflicts || hasDifference(field.key))
                      .map((field) => {
                        const diff = hasDifference(field.key);
                        const { val: resolvedVal, source: resolvedSource, levelKey: resolvedLevelKey } = getResolvedValue(field.key);
                        const isExpanded = !!expandedFields[field.key];
                        
                        // Map key to level colors
                        const badgeColorClass = resolvedLevelKey ? levelColors[resolvedLevelKey] : 'bg-gray-100 text-gray-800';

                        return (
                          <React.Fragment key={field.key}>
                            {/* Main Row */}
                            <tr 
                              className={`hover:bg-gray-50/50 transition-colors cursor-pointer ${
                                diff ? 'bg-amber-50/10' : ''
                              } ${isExpanded ? 'bg-gray-50/30' : ''}`}
                              onClick={() => toggleExpandField(field.key)}
                            >
                              <td className="p-3 font-semibold text-gray-700">
                                <div className="flex items-center gap-2">
                                  {isExpanded ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
                                  <span>{field.label}</span>
                                </div>
                              </td>
                              <td className="p-3 text-gray-900 font-medium break-all">
                                {formatVal(resolvedVal, field.key, resolvedLevelKey)}
                              </td>
                              <td className="p-3">
                                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badgeColorClass}`}>
                                  {resolvedSource}
                                </span>
                              </td>
                              <td className="p-3 text-right" onClick={(e) => e.stopPropagation()}>
                                <div className="flex items-center justify-end gap-2">
                                  {diff ? (
                                    <span 
                                      className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded cursor-pointer hover:bg-amber-100 transition-colors"
                                      onClick={() => toggleExpandField(field.key)}
                                      title={t('buildingDetails.differentInputs') || 'Verschillen gedetecteerd tussen de invoerniveaus'}
                                    >
                                      <AlertTriangle size={11} className="text-amber-500 animate-pulse" />
                                      {t('buildingDetails.conflict') || 'Afwijking'}
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded">
                                      <Check size={11} className="text-emerald-500" />
                                      {t('buildingDetails.agreement') || 'Gelijk'}
                                    </span>
                                  )}
                                  <button
                                    onClick={() => toggleExpandField(field.key)}
                                    className="p-1 hover:bg-gray-100 text-gray-500 hover:text-gray-900 rounded transition-all"
                                    title={isExpanded ? (t('common.close') || 'Inklappen') : (t('buildingDetails.compareLevels') || 'Vergelijken / Details')}
                                  >
                                    <GitCompare size={14} className={isExpanded ? 'text-primary' : 'text-gray-400'} />
                                  </button>
                                </div>
                              </td>
                            </tr>

                            {/* Collapsible Comparison Details */}
                            {isExpanded && (
                              <tr>
                                <td colSpan={4} className="p-0 border-t border-b border-gray-100">
                                  <div className="bg-gray-50/50 p-4 border-l-2 border-primary space-y-3 animate-in slide-in-from-top-1 duration-150">
                                    <div className="flex items-center justify-between">
                                      <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                                        {(t('buildingDetails.levelComparison') || 'Niveau Vergelijking — {field}').replace('{field}', field.label)}
                                      </h4>
                                      {diff && (
                                        <span className="text-[10px] font-semibold text-amber-600 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded">
                                          {t('buildingDetails.differentInputs') || 'Verschillende invoer gedetecteerd'}
                                        </span>
                                      )}
                                    </div>
                                    
                                    <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                                      {[
                                        { key: 'master', label: t('buildingDetails.levels.master') || '1) Master (BAG)', data: levelsData.master },
                                        { key: 'owner', label: t('buildingDetails.levels.owner') || '2) Bewoner', data: levelsData.owner },
                                        { key: 'inspector', label: t('buildingDetails.levels.inspector') || '3) Inspecteur', data: levelsData.inspector },
                                        { key: 'intern', label: t('buildingDetails.levels.intern') || '4) Intern (Review)', data: levelsData.intern },
                                        { key: 'backoffice', label: t('buildingDetails.levels.backoffice') || '5) Backoffice', data: levelsData.backoffice }
                                      ].map((levelObj) => {
                                        const valueAtLevel = levelObj.data?.[field.key];
                                        const isWinning = resolvedLevelKey === levelObj.key;
                                        const valStr = valueAtLevel === null || valueAtLevel === undefined ? '' : String(valueAtLevel);
                                        const isEmpty = valStr === '' || valStr === 'None' || valStr === '[]';
                                        
                                        // Colors for border / backgrounds based on level
                                        const levelColorClass = levelColors[levelObj.key];

                                        return (
                                          <div 
                                            key={levelObj.key}
                                            className={`p-3 rounded border bg-white flex flex-col justify-between gap-2 shadow-xs transition-all ${
                                              isWinning 
                                                ? 'ring-2 ring-primary/20 border-primary' 
                                                : isEmpty 
                                                  ? 'border-gray-200 opacity-60 bg-gray-50/50' 
                                                  : 'border-gray-200'
                                            }`}
                                          >
                                            <div className="space-y-1">
                                              <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">{levelObj.label}</span>
                                                {isWinning && (
                                                  <span className="text-[9px] font-black uppercase text-primary bg-primary/10 px-1 rounded">{t('buildingDetails.active') || 'Actief'}</span>
                                                )}
                                              </div>
                                              <p className={`text-xs font-semibold ${isEmpty ? 'text-gray-400 italic font-normal' : 'text-gray-900 break-all'}`}>
                                                {formatVal(valueAtLevel, field.key, levelObj.key)}
                                              </p>
                                            </div>

                                            {/* Quick Actions (only show copy action if user is backoffice/admin, the value is not already the backoffice value, and value is not empty) */}
                                            {isBackOfficeOrAdmin && !isEmpty && levelObj.key !== 'backoffice' && valueAtLevel !== levelsData.backoffice?.[field.key] && (
                                              <button
                                                onClick={() => handleApplyToBackoffice(field.key, valueAtLevel)}
                                                className="mt-1 w-full py-1 px-2 border border-gray-200 text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 rounded text-[10px] font-bold transition-all flex items-center justify-center gap-1 bg-white"
                                                title={t('buildingDetails.promoteTooltip') || 'Promoot deze waarde naar Backoffice'}
                                              >
                                                <ArrowRight size={10} />
                                                Gebruiken
                                              </button>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: EDITOR */}
          {activeTab === 'edit' && (
            <div className="bg-white rounded border border-gray-200 shadow-sm p-6 space-y-6 animate-in fade-in slide-in-from-bottom-2">
              <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                <div>
                  <h3 className="text-sm font-bold text-gray-900">{t('buildingDetails.dataForm') || 'Gegevens Formulier'}</h3>
                  <p className="text-xs text-gray-500">{(t('buildingDetails.currentlyEditing') || 'U bewerkt momenteel het niveau: {level}').replace('{level}', levelNames[editingLevel])}</p>
                </div>
                
                {/* Level selector if Backoffice */}
                {isBackOfficeOrAdmin && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-500 font-bold uppercase">{t('buildingDetails.editingLevel') || 'Bewerkniveau:'}</span>
                    <select
                      className="input-field max-w-xs"
                      value={editingLevel}
                      onChange={(e) => setEditingLevel(e.target.value)}
                    >
                      <option value="master">{t('buildingDetails.levels.master') || '1) Master (BAG)'}</option>
                      <option value="owner">{t('buildingDetails.levels.owner') || '2) Bewoner'}</option>
                      <option value="inspector">{t('buildingDetails.levels.inspector') || '3) Inspecteur'}</option>
                      <option value="intern">{t('buildingDetails.levels.intern') || '4) Intern (Review)'}</option>
                      <option value="backoffice">{t('buildingDetails.levels.backoffice') || '5) Backoffice (Definitief)'}</option>
                    </select>
                  </div>
                )}
              </div>

              {!canEditLevel(editingLevel) ? (
                <div className="bg-red-50 border border-red-100 text-red-700 text-xs p-4 rounded flex items-center gap-3">
                  <AlertTriangle size={16} />
                  <span>{(t('buildingDetails.noPermission') || 'U heeft geen rechten om het niveau {level} te bewerken. Schakel over naar uw eigen niveau of vraag uw beheerder.').replace('{level}', levelNames[editingLevel])}</span>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-6">
                  {/* Address Section */}
                  <CollapsibleSection title={t('buildingDetails.addressDetails') || '1. Adresgegevens'}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldGroup label={t('general.adres') || 'Adres'} flagValue={getFieldFlag('adres')} onFlagChange={(flag) => handleFlagChange('adres', flag)}>
                        <input
                          type="text"
                          className={getInputClass('adres')}
                          value={localLevelData.adres || ''}
                          onChange={(e) => handleFieldChange('adres', e.target.value)}
                        />
                      </FieldGroup>
                      <div className="grid grid-cols-2 gap-4">
                        <FieldGroup label={t('general.postcode') || 'Postcode'} flagValue={getFieldFlag('postcode')} onFlagChange={(flag) => handleFlagChange('postcode', flag)}>
                          <input
                            type="text"
                            placeholder="1234 AB"
                            className={getInputClass('postcode', 'input-field font-mono')}
                            value={localLevelData.postcode || ''}
                            onChange={(e) => handleFieldChange('postcode', e.target.value)}
                          />
                        </FieldGroup>
                        <FieldGroup label={t('general.plaats') || 'Plaats'} flagValue={getFieldFlag('plaats')} onFlagChange={(flag) => handleFlagChange('plaats', flag)}>
                          <input
                            type="text"
                            className={getInputClass('plaats')}
                            value={localLevelData.plaats || ''}
                            onChange={(e) => handleFieldChange('plaats', e.target.value)}
                          />
                        </FieldGroup>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FieldGroup label={t('general.wijk') || 'Wijk'} flagValue={getFieldFlag('wijk')} onFlagChange={(flag) => handleFlagChange('wijk', flag)}>
                        <input
                          type="text"
                          className={getInputClass('wijk')}
                          value={localLevelData.wijk || ''}
                          onChange={(e) => handleFieldChange('wijk', e.target.value)}
                        />
                      </FieldGroup>
                      <FieldGroup label={t('general.neighborhood') || 'Buurt'} flagValue={getFieldFlag('neighborhood')} onFlagChange={(flag) => handleFlagChange('neighborhood', flag)}>
                        <input
                          type="text"
                          className={getInputClass('neighborhood')}
                          value={localLevelData.neighborhood || ''}
                          onChange={(e) => handleFieldChange('neighborhood', e.target.value)}
                        />
                      </FieldGroup>
                      <FieldGroup label={t('general.gemeent') || 'Gemeente'} flagValue={getFieldFlag('gemeent')} onFlagChange={(flag) => handleFlagChange('gemeent', flag)}>
                        <input
                          type="text"
                          className={getInputClass('gemeent')}
                          value={localLevelData.gemeent || ''}
                          onChange={(e) => handleFieldChange('gemeent', e.target.value)}
                        />
                      </FieldGroup>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <FieldGroup label={t('general.bouwjaar') || 'Bouwjaar'} flagValue={getFieldFlag('bouwjaar')} onFlagChange={(flag) => handleFlagChange('bouwjaar', flag)}>
                        <input
                          type="text"
                          className={getInputClass('bouwjaar')}
                          value={localLevelData.bouwjaar || ''}
                          onChange={(e) => handleFieldChange('bouwjaar', e.target.value)}
                        />
                      </FieldGroup>
                      <FieldGroup label={t('general.pandId') || 'BAG Pand ID'} flagValue={getFieldFlag('pand_id')} onFlagChange={(flag) => handleFlagChange('pand_id', flag)}>
                        <input
                          type="text"
                          className={getInputClass('pand_id', 'input-field font-mono')}
                          value={localLevelData.pand_id || ''}
                          onChange={(e) => handleFieldChange('pand_id', e.target.value)}
                        />
                      </FieldGroup>
                      <FieldGroup label={t('general.vboId') || 'BAG VBO ID'} flagValue={getFieldFlag('vbo_id')} onFlagChange={(flag) => handleFlagChange('vbo_id', flag)}>
                        <input
                          type="text"
                          className={getInputClass('vbo_id', 'input-field font-mono')}
                          value={localLevelData.vbo_id || ''}
                          onChange={(e) => handleFieldChange('vbo_id', e.target.value)}
                        />
                      </FieldGroup>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                      <FieldGroup label={t('general.bron') || 'Bron'} flagValue={getFieldFlag('bron')} onFlagChange={(flag) => handleFlagChange('bron', flag)}>
                        <select
                          className={getInputClass('bron')}
                          value={localLevelData.bron || 'BAG'}
                          onChange={(e) => handleFieldChange('bron', e.target.value)}
                        >
                          <option value="BAG">{t('general.options.bag') || 'BAG'}</option>
                          <option value="Bouwtekening">{t('general.options.bouwtekening') || 'Bouwtekening'}</option>
                          <option value="Eigen opname">{t('general.options.eigenOpname') || 'Eigen opname'}</option>
                        </select>
                      </FieldGroup>
                      <div />
                      <div />
                    </div>
                  </CollapsibleSection>

                  {/* Classification Section */}
                  <CollapsibleSection title={t('general.classification') || '2. Classificatie & Bouwdetails'}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="grid grid-cols-2 gap-4">
                        <FieldGroup label={t('general.bouwfase') || 'Bouwfase'} flagValue={getFieldFlag('bouwfase')} onFlagChange={(flag) => handleFlagChange('bouwfase', flag)}>
                          <select
                            className={getInputClass('bouwfase')}
                            value={localLevelData.bouwfase || 'Bestaande bouw'}
                            onChange={(e) => handleFieldChange('bouwfase', e.target.value)}
                          >
                            <option value="Bestaande bouw">{t('general.options.bestaandeBouw') || 'Bestaande bouw'}</option>
                            <option value="Nieuwbouw">{t('general.options.nieuwbouw') || 'Nieuwbouw'}</option>
                            <option value="Renovatie">{t('general.options.renovatie') || 'Renovatie'}</option>
                          </select>
                        </FieldGroup>
                        <FieldGroup label={t('general.opname') || 'Opnametype'} flagValue={getFieldFlag('opname')} onFlagChange={(flag) => handleFlagChange('opname', flag)}>
                          <select
                            className={getInputClass('opname')}
                            value={localLevelData.opname || 'Basisopname'}
                            onChange={(e) => handleFieldChange('opname', e.target.value)}
                          >
                            <option value="Basisopname">{t('general.options.basisopname') || 'Basisopname'}</option>
                            <option value="Detailopname">{t('general.options.detailopname') || 'Detailopname'}</option>
                          </select>
                        </FieldGroup>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <FieldGroup label="Building Type" flagValue={getFieldFlag('gebouwtype')} onFlagChange={(flag) => handleFlagChange('gebouwtype', flag)}>
                          <select
                            className={getInputClass('gebouwtype')}
                            value={localLevelData.gebouwtype || 'Eengezinswoning'}
                            onChange={(e) => handleFieldChange('gebouwtype', e.target.value)}
                          >
                            <option value="Eengezinswoning">Detached house</option>
                            <option value="Woning in een appartementencomplex">Apartment building unit</option>
                            <option value="Eengezinswoning met niet zelfstandig wooneenheden met eigen adressen">Detached house (non-self-contained units)</option>
                            <option value="Woning in een appartementencomplex met niet zelfstandige wooneenheden met eigen adressen">Apartment (non-self-contained units)</option>
                          </select>
                        </FieldGroup>
                        <FieldGroup label="Subtype" flagValue={getFieldFlag('ligging')} onFlagChange={(flag) => handleFlagChange('ligging', flag)}>
                          <select
                            className={getInputClass('ligging')}
                            value={localLevelData.ligging || 'Vrijstaand'}
                            onChange={(e) => handleFieldChange('ligging', e.target.value)}
                          >
                            <option value="Vrijstaand">Detached</option>
                            <option value="Kop-eind-of hoekligging">End-terrace / Corner</option>
                            <option value="Tussenligging">Mid-terrace</option>
                            <option value="Twee onder een kap">Semi-detached</option>
                          </select>
                        </FieldGroup>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {(() => {
                        const isHouse = localLevelData.gebouwtype === 'Eengezinswoning' || 
                                        localLevelData.gebouwtype === 'Eengezinswoning met niet zelfstandig wooneenheden met eigen adressen' ||
                                        !localLevelData.gebouwtype;
                        if (isHouse) {
                          return (
                            <FieldGroup label="Roof Type" flagValue={getFieldFlag('daktype')} onFlagChange={(flag) => handleFlagChange('daktype', flag)}>
                              <select
                                className={getInputClass('daktype')}
                                value={localLevelData.daktype || 'Hellend Dak'}
                                onChange={(e) => handleFieldChange('daktype', e.target.value)}
                              >
                                <option value="Hellend Dak">Pitched roof</option>
                                <option value="Deels plat dak">Partly flat roof</option>
                                <option value="Plat dak / zonder kap">Flat roof/no cap</option>
                              </select>
                            </FieldGroup>
                          );
                        } else {
                          return (
                            <FieldGroup label="Location" flagValue={getFieldFlag('daktype')} onFlagChange={(flag) => handleFlagChange('daktype', flag)}>
                              <select
                                className={getInputClass('daktype')}
                                value={localLevelData.daktype || 'Onderste verdieping'}
                                onChange={(e) => handleFieldChange('daktype', e.target.value)}
                              >
                                <option value="Onderste verdieping">Ground floor unit</option>
                                <option value="Tussenverdieping">Middle floor</option>
                                <option value="Bovenste verdieping">Top floor</option>
                                <option value="Onderste verdieping met dak">Ground floor with roof</option>
                              </select>
                            </FieldGroup>
                          );
                        }
                      })()}
                      <FieldGroup label={t('general.gebouwhoogte') || 'Building Height'} flagValue={getFieldFlag('gebouwhoogte')} onFlagChange={(flag) => handleFlagChange('gebouwhoogte', flag)}>
                        <input
                          type="number"
                          step="0.1"
                          className={getInputClass('gebouwhoogte')}
                          value={localLevelData.gebouwhoogte || ''}
                          onChange={(e) => handleFieldChange('gebouwhoogte', e.target.value)}
                        />
                      </FieldGroup>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldGroup label={t('general.renovationStatus') || 'Renovatie status'} flagValue={getFieldFlag('renovation_status')} onFlagChange={(flag) => handleFlagChange('renovation_status', flag)}>
                        <select
                          className={getInputClass('renovation_status')}
                          value={localLevelData.renovation_status || 'Nee'}
                          onChange={(e) => handleFieldChange('renovation_status', e.target.value)}
                        >
                          <option value="Nee">{t('common.no') || 'Nee'}</option>
                          <option value="Ja">{t('common.yes') || 'Ja'}</option>
                        </select>
                      </FieldGroup>
                      <FieldGroup label={t('general.renovationYear') || 'Renovatiejaar'} flagValue={getFieldFlag('renovation_year')} onFlagChange={(flag) => handleFlagChange('renovation_year', flag)}>
                        <input
                          type="text"
                          className={getInputClass('renovation_year')}
                          disabled={localLevelData.renovation_status !== 'Ja'}
                          value={localLevelData.renovation_year || ''}
                          onChange={(e) => handleFieldChange('renovation_year', e.target.value)}
                        />
                      </FieldGroup>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldGroup label={t('general.vloerenType') || 'Floor constructie type'} flagValue={getFieldFlag('vloeren_type')} onFlagChange={(flag) => handleFlagChange('vloeren_type', flag)}>
                        <select
                          className={getInputClass('vloeren_type')}
                          value={localLevelData.vloeren_type || 'Light'}
                          onChange={(e) => handleFieldChange('vloeren_type', e.target.value)}
                        >
                          <option value="Light">Light</option>
                          <option value="medium">medium</option>
                          <option value="Heavy">Heavy</option>
                        </select>
                      </FieldGroup>
                      <FieldGroup label={t('general.wandenType') || 'Wall constructie type'} flagValue={getFieldFlag('wanden_type')} onFlagChange={(flag) => handleFlagChange('wanden_type', flag)}>
                        <select
                          className={getInputClass('wanden_type')}
                          value={localLevelData.wanden_type || 'Light'}
                          onChange={(e) => handleFieldChange('wanden_type', e.target.value)}
                        >
                          <option value="Light">Light</option>
                          <option value="medium">medium</option>
                          <option value="Heavy">Heavy</option>
                        </select>
                      </FieldGroup>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldGroup label={t('general.leidingdoorvoeren') || 'Leidingdoorvoeren'} flagValue={getFieldFlag('leitungdoorvoeren')} onFlagChange={(flag) => handleFlagChange('leitungdoorvoeren', flag)}>
                        <select
                          className={getInputClass('leitungdoorvoeren')}
                          value={localLevelData.leitungdoorvoeren || 'Onbekend'}
                          onChange={(e) => handleFieldChange('leitungdoorvoeren', e.target.value)}
                        >
                          <option value="Onbekend">{t('general.options.onbekend') || 'Onbekend'}</option>
                          <option value="Ja">{t('common.yes') || 'Ja'}</option>
                          <option value="Nee">{t('common.no') || 'Nee'}</option>
                        </select>
                      </FieldGroup>
                      <FieldGroup label={t('general.aantalAvr') || 'Aantal AVR grilles'} flagValue={getFieldFlag('aantal_avr')} onFlagChange={(flag) => handleFlagChange('aantal_avr', flag)}>
                        <input
                          type="number"
                          className={getInputClass('aantal_avr')}
                          value={localLevelData.aantal_avr !== undefined && localLevelData.aantal_avr !== null ? localLevelData.aantal_avr : ''}
                          onChange={(e) => handleFieldChange('aantal_avr', e.target.value ? parseInt(e.target.value) : '')}
                        />
                      </FieldGroup>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                      <FieldGroup label={t('general.gboTs') || 'GBO-T'} flagValue={getFieldFlag('gbo_ts')} onFlagChange={(flag) => handleFlagChange('gbo_ts', flag)}>
                        <div className="flex flex-col gap-2 w-full">
                          {getGboTList().map((gboValue, index) => (
                            <div key={index} className="flex items-center gap-2">
                              <input
                                type="text"
                                className={getInputClass('gbo_ts')}
                                value={gboValue}
                                placeholder="GBO-T"
                                onChange={(e) => handleGboTValueChange(index, e.target.value)}
                              />
                              <span className="text-xs text-gray-500 font-bold font-sans">m²</span>
                              {index === 0 ? (
                                getGboTList().length < (parseInt(String(getFieldVal(localLevelData, 'number_of_floors') || '1'), 10) || 1) && (
                                  <button
                                    type="button"
                                    onClick={handleAddGboT}
                                    className="text-primary hover:text-primary-dark cursor-pointer font-bold flex items-center justify-center p-1 rounded hover:bg-slate-50 transition"
                                  >
                                    <Plus size={16} />
                                  </button>
                                )
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleRemoveGboT(index)}
                                  className="text-red-500 hover:text-red-700 cursor-pointer flex items-center justify-center p-1 rounded hover:bg-slate-50 transition"
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </FieldGroup>
                      <div />
                    </div>
                  </CollapsibleSection>

                  {/* Technical specifics */}
                  <CollapsibleSection title={t('buildingDetails.technicalDetails') || '3. Technische details'}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldGroup label={t('general.startFloor') || 'Startverdieping'} flagValue={getFieldFlag('start_floor')} onFlagChange={(flag) => handleFlagChange('start_floor', flag)}>
                        <select
                          className={getInputClass('start_floor')}
                          value={localLevelData.start_floor !== undefined && localLevelData.start_floor !== null ? String(localLevelData.start_floor) : ''}
                          onChange={(e) => handleFieldChange('start_floor', e.target.value !== '' ? parseInt(e.target.value, 10) : null)}
                        >
                          <option value="">{t('common.select') || 'Selecteer...'}</option>
                          {startFloorOptions.map(opt => (
                            <option key={opt.value} value={String(opt.value)}>{opt.label}</option>
                          ))}
                        </select>
                      </FieldGroup>
                      <FieldGroup label={t('general.numberOfFloors') || 'Aantal verdiepingen'} flagValue={getFieldFlag('number_of_floors')} onFlagChange={(flag) => handleFlagChange('number_of_floors', flag)}>
                        <select
                          className={getInputClass('number_of_floors')}
                          value={localLevelData.number_of_floors !== undefined && localLevelData.number_of_floors !== null ? String(localLevelData.number_of_floors) : ''}
                          onChange={(e) => handleFieldChange('number_of_floors', e.target.value !== '' ? parseInt(e.target.value, 10) : null)}
                        >
                          <option value="">{t('common.select') || 'Selecteer...'}</option>
                          {numberOfFloorsOptions.map(opt => (
                            <option key={opt.value} value={String(opt.value)}>{opt.label}</option>
                          ))}
                        </select>
                      </FieldGroup>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldGroup label={t('general.basement') || 'Kelder aanwezig'} flagValue={getFieldFlag('basement')} onFlagChange={(flag) => handleFlagChange('basement', flag)}>
                        <select
                          className={getInputClass('basement')}
                          value={localLevelData.basement || 'Nee'}
                          onChange={(e) => handleFieldChange('basement', e.target.value)}
                        >
                          <option value="Nee">{t('common.no') || 'Nee'}</option>
                          <option value="Ja">{t('common.yes') || 'Ja'}</option>
                          <option value="Onbekend">{t('general.options.onbekend') || 'Onbekend'}</option>
                        </select>
                      </FieldGroup>
                      <FieldGroup label={t('general.crawlingSpace') || 'Kruipruimte aanwezig'} flagValue={getFieldFlag('crawling_space')} onFlagChange={(flag) => handleFlagChange('crawling_space', flag)}>
                        <select
                          className={getInputClass('crawling_space')}
                          value={localLevelData.crawling_space || 'Nee'}
                          onChange={(e) => handleFieldChange('crawling_space', e.target.value)}
                        >
                          <option value="Nee">{t('common.no') || 'Nee'}</option>
                          <option value="Ja">{t('common.yes') || 'Ja'}</option>
                          <option value="Onbekend">{t('general.options.onbekend') || 'Onbekend'}</option>
                        </select>
                      </FieldGroup>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FieldGroup label={t('general.hasFloorPlans') || 'Plattegronden aanwezig'} flagValue={getFieldFlag('has_floor_plans')} onFlagChange={(flag) => handleFlagChange('has_floor_plans', flag)}>
                        <select
                          className={getInputClass('has_floor_plans')}
                          value={getFieldVal(localLevelData, 'has_floor_plans') || 'Nee'}
                          onChange={(e) => handleFieldChange('has_floor_plans', e.target.value)}
                        >
                          <option value="Nee">{t('common.no') || 'Nee'}</option>
                          <option value="Ja">{t('common.yes') || 'Ja'}</option>
                          <option value="Onbekend">{t('general.options.onbekend') || 'Onbekend'}</option>
                        </select>
                      </FieldGroup>
                      
                      <div className="flex flex-col justify-end">
                        {getFieldVal(localLevelData, 'has_floor_plans') === 'Ja' ? (
                          floorPlanFile ? (
                            <div 
                              onClick={() => setViewingFile({
                                name: floorPlanFile.name,
                                size: floorPlanFile.size,
                                level: editingLevel
                              })}
                              className="flex items-center gap-3 p-2.5 bg-emerald-50 border border-emerald-200 rounded text-xs cursor-pointer hover:bg-emerald-100/50 transition-colors"
                            >
                              <FileText size={16} className="text-emerald-600 shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-gray-900 truncate hover:underline">{floorPlanFile.name}</p>
                                <p className="text-gray-500 text-[10px]">{floorPlanFile.size}</p>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveFile(editingLevel);
                                }}
                                className="text-red-500 hover:text-red-700 font-bold uppercase text-[10px] shrink-0"
                              >
                                {t('common.delete') || 'Wissen'}
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-3 p-2.5 bg-amber-50 border border-amber-200 rounded text-xs">
                              <div className="flex items-center gap-2 text-amber-800">
                                <AlertTriangle size={15} className="text-amber-500 shrink-0" />
                                <span className="font-semibold">{t('woningdossier.noFilesUploaded') || 'Geen bestand'}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => triggerFileUpload(editingLevel)}
                                className="text-primary hover:text-primary/95 font-bold uppercase text-[10px] flex items-center gap-1 hover:underline"
                              >
                                <Upload size={12} />
                                {t('woningdossier.upload') || 'Uploaden'}
                              </button>
                            </div>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={() => triggerFileUpload(editingLevel)}
                            className="w-full flex items-center justify-center gap-2 py-2 px-3 border border-gray-250 hover:border-primary/50 text-gray-700 hover:text-primary hover:bg-gray-50/50 rounded text-xs font-bold transition-all"
                          >
                            <Upload size={14} />
                            {t('woningdossier.uploadFloorPlans') || 'Plattegrond uploaden'}
                          </button>
                        )}
                      </div>

                      {/* Multi-level floorplans listing */}
                      {(() => {
                        const allPlattegronden = [];
                        if (levelsData?.owner?.floorPlanFilename) {
                          allPlattegronden.push({ level: 'owner', name: levelsData.owner.floorPlanFilename, size: levelsData.owner.floorPlanSize });
                        }
                        if (levelsData?.inspector?.floorPlanFilename) {
                          allPlattegronden.push({ level: 'inspector', name: levelsData.inspector.floorPlanFilename, size: levelsData.inspector.floorPlanSize });
                        }
                        if (levelsData?.backoffice?.floorPlanFilename) {
                          allPlattegronden.push({ level: 'backoffice', name: levelsData.backoffice.floorPlanFilename, size: levelsData.backoffice.floorPlanSize });
                        }
                        if (allPlattegronden.length === 0) return null;
                        return (
                          <div className="col-span-1 md:col-span-2 mt-3 bg-blue-50/30 border border-blue-100 rounded-sm p-3">
                            <h5 className="text-[10px] font-bold text-blue-900 uppercase tracking-wider mb-2">Geüploade Plattegronden (Alle Niveaus):</h5>
                            <div className="space-y-2">
                              {allPlattegronden.map((fp) => (
                                <div 
                                  key={fp.level} 
                                  onClick={() => setViewingFile({ name: fp.name, size: fp.size || '1.0 MB', level: fp.level })}
                                  className="flex items-center justify-between p-2.5 bg-white border border-gray-200 rounded-sm text-xs cursor-pointer hover:bg-blue-50/20 hover:border-primary/30 transition-all"
                                >
                                  <div className="flex items-center gap-2">
                                    <FileText size={14} className="text-primary" />
                                    <span className="font-bold text-gray-800">{fp.name}</span>
                                    <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-sm bg-gray-50 text-gray-500 border border-gray-200">{levelNames[fp.level] || fp.level}</span>
                                  </div>
                                  <span className="text-gray-400 text-[10px] font-medium">{fp.size || '1.0 MB'}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })()}

                      {/* Selected Rooms Display */}
                      <div className="col-span-1 md:col-span-2 mt-4 pt-4 border-t border-gray-100">
                        <h5 className="text-[10px] font-bold text-gray-900 uppercase tracking-wider mb-2.5">Geselecteerde Ruimtes (Woningontwerp) per Verdieping:</h5>
                        {data.rooms && data.rooms.length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {Object.entries(
                              data.rooms.reduce((acc, room) => {
                                const fk = room.floorKey || room.floor_key || 'Begane grond';
                                const roomName = room.roomName || room.room_name || '';
                                if (!acc[fk]) acc[fk] = [];
                                acc[fk].push(roomName);
                                return acc;
                              }, {} as Record<string, string[]>)
                            ).map(([floor, rooms]) => (
                              <div key={floor} className="border border-gray-150 rounded-sm p-2.5 bg-gray-50/50">
                                <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider block mb-1.5">{floor}</span>
                                <div className="flex flex-wrap gap-1">
                                  {rooms.map((room, idx) => (
                                    <span key={idx} className="px-2 py-0.5 bg-white border border-gray-200 text-[10px] font-bold text-gray-700 rounded-xs shadow-2xs">
                                      {room}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-gray-400 italic">Geen geselecteerde ruimtes aanwezig in dit dossier.</p>
                        )}
                      </div>
                    </div>
                  </CollapsibleSection>

                  {/* Actions */}
                  <div className="flex items-center justify-end gap-3 border-t border-gray-100 pt-6">
                    <button
                      type="button"
                      onClick={() => setActiveTab('compare')}
                      className="px-4 py-2 border border-gray-200 text-gray-600 hover:bg-gray-50 rounded text-xs font-bold"
                    >
                      {t('common.cancel') || 'Annuleren'}
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveLevel}
                      disabled={isSaving}
                      className="px-5 py-2 bg-primary hover:bg-primary/95 text-white rounded text-xs font-bold flex items-center gap-2 disabled:opacity-50"
                    >
                      {isSaving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
                      {t('buildingDetails.saveOnLevel') || 'Opslaan op niveau'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: HISTORY */}
          {activeTab === 'history' && (
            <div className="bg-white rounded border border-gray-200 shadow-sm p-6 animate-in fade-in slide-in-from-bottom-2">
              <div className="border-b border-gray-100 pb-4 mb-6">
                <h3 className="text-sm font-bold text-gray-900">{t('buildingDetails.historyTimeline') || 'Wijzigingshistorie timeline'}</h3>
                <p className="text-xs text-gray-500">{t('buildingDetails.historySubtitle') || 'Volledig overzicht van handmatige updates op alle data-niveaus.'}</p>
              </div>

              {changeLogs.length === 0 ? (
                <div className="text-center py-12 text-gray-400">
                  <Clock size={36} className="mx-auto text-gray-300 mb-2" />
                  <p className="text-sm">{t('buildingDetails.noHistory') || 'Er zijn nog geen wijzigingen gelogd voor dit dossier.'}</p>
                </div>
              ) : (
                <div className="relative border-l border-gray-200 pl-6 ml-4 space-y-8 py-2">
                  {changeLogs.map((log) => (
                    <div key={log.id} className="relative">
                      {/* Timeline dot */}
                      <span className="absolute -left-[31px] top-1.5 w-4 h-4 rounded-full border-2 border-white bg-primary flex items-center justify-center shadow-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-white" />
                      </span>
                      
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold text-gray-900">{log.changedByName}</span>
                          <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase border ${levelColors[log.changedByRole?.toLowerCase() || 'master']}`}>
                            {log.changedByRole}
                          </span>
                          <span className="text-[10px] text-gray-400 ml-auto">
                            {new Date(log.timestamp).toLocaleString('nl-NL')}
                          </span>
                        </div>
                        
                        <p className="text-xs text-gray-700">
                          {(t('buildingDetails.fieldModifiedAtLevel') || 'Veld {field} aangepast op niveau {level}')
                            .split(/(\{field\}|\{level\})/g)
                            .map((part, idx) => {
                              if (part === '{field}') return <span key={idx} className="font-semibold text-gray-900">{log.fieldName}</span>;
                              if (part === '{level}') return <span key={idx} className="font-semibold text-primary">{levelNames[log.level] || log.level}</span>;
                              return part;
                            })}
                        </p>
                        
                        <div className="bg-gray-50 border border-gray-100 rounded p-2.5 flex items-center gap-4 text-xs font-mono">
                          <div className="flex-1">
                            <span className="text-gray-400 text-[10px] uppercase font-bold block">{t('buildingDetails.old') || 'Oud'}</span>
                            <span className="text-red-600 line-through truncate block">
                              {log.oldValue === null || log.oldValue === undefined || log.oldValue === '' ? (
                                <span className="italic text-gray-400 font-sans text-[11px]">{t('buildingDetails.empty') || '- Leeg -'}</span>
                              ) : (
                                translateDbValue(log.oldValue)
                              )}
                            </span>
                          </div>
                          <ArrowRight size={14} className="text-gray-400 flex-shrink-0" />
                          <div className="flex-1">
                            <span className="text-gray-400 text-[10px] uppercase font-bold block">{t('buildingDetails.new') || 'Nieuw'}</span>
                            <span className="text-emerald-600 font-bold block truncate">
                              {log.newValue === null || log.newValue === undefined || log.newValue === '' ? (
                                <span className="italic text-gray-400 font-sans text-[11px]">{t('buildingDetails.empty') || '- Leeg -'}</span>
                              ) : (
                                translateDbValue(log.newValue)
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
      {/* Hidden File Input for Floor Plans */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelected}
        className="hidden"
        accept=".pdf,image/*"
      />

      {/* File Details Preview Modal */}
      <AnimatePresence>
        {viewingFile && (
          <div 
            onClick={() => setViewingFile(null)}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs z-50 flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded border border-gray-200 shadow-xl max-w-4xl w-full h-[85vh] overflow-hidden flex flex-col"
            >
              {/* Header */}
              <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="bg-primary/10 text-primary p-2 rounded-sm shrink-0">
                    <FileText size={18} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-bold text-xs text-gray-900 tracking-tight flex items-center gap-1.5 uppercase">
                      {t('woningdossier.categories.tekeningen') || 'Plattegrond Tekening'}
                    </h3>
                    <p className="text-[10px] text-gray-500 font-mono mt-0.5 truncate max-w-[280px] sm:max-w-md" title={viewingFile.name}>
                      {viewingFile.name} ({viewingFile.size})
                    </p>
                  </div>
                </div>
                
                {/* Controls */}
                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="flex items-center border border-gray-200 rounded bg-white overflow-hidden shadow-xs">
                    <button
                      type="button"
                      onClick={() => setZoomLevel(z => Math.max(z - 0.25, 0.5))}
                      className="p-1.5 hover:bg-gray-50 text-gray-500 hover:text-gray-700 transition-colors border-r border-gray-200"
                      title="Zoom Uit"
                    >
                      <ZoomOut size={14} />
                    </button>
                    <span className="px-2 text-[10px] font-mono font-bold text-gray-600 select-none min-w-[40px] text-center">
                      {Math.round(zoomLevel * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoomLevel(z => Math.min(z + 0.25, 2))}
                      className="p-1.5 hover:bg-gray-50 text-gray-500 hover:text-gray-700 transition-colors"
                      title="Zoom In"
                    >
                      <ZoomIn size={14} />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setRotation(r => (r + 90) % 360)}
                    className="p-1.5 border border-gray-200 rounded hover:bg-gray-50 text-gray-500 hover:text-gray-700 transition-colors bg-white shadow-xs"
                    title="Draaien"
                  >
                    <RotateCw size={14} />
                  </button>

                  <button 
                    onClick={() => setViewingFile(null)}
                    className="p-1.5 hover:bg-gray-200 rounded-full transition-colors text-gray-400 hover:text-gray-600"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
              
              {/* Document Canvas */}
              <div className="flex-1 min-h-[300px] overflow-hidden bg-slate-950 flex items-center justify-center relative select-none">
                {getFileViewer()}
              </div>
              
              {/* Footer */}
              <div className="p-4 bg-gray-50 border-t border-gray-100 flex flex-col md:flex-row md:items-center md:justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2 text-[10px] text-blue-800 leading-relaxed max-w-lg">
                  <Info size={14} className="text-blue-500 shrink-0" />
                  <span>
                    <strong>{t('buildingDetails.level') || 'Niveau'}: {levelNames[viewingFile.level] || viewingFile.level}</strong> — {t('woningdossier.floorplanLocalInfo') || 'Dit bestand is lokaal in de browser opgeslagen voor dit specifieke dossieradres.'}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 self-end md:self-auto">
                  <button
                    type="button"
                    onClick={() => {
                      if (objectUrl && viewingFile) {
                        const a = document.createElement('a');
                        a.href = objectUrl;
                        a.download = viewingFile.name;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                      } else {
                        alert((t('woningdossier.mockDownloadStarted') || 'Mock download gestart voor: {name}').replace('{name}', viewingFile.name));
                      }
                    }}
                    className="px-4 py-2 bg-primary text-white text-xs font-bold hover:bg-primary/95 transition-all rounded shadow-sm"
                  >
                    {t('common.view') || 'Downloaden'}
                  </button>
                  {canEditLevel(viewingFile.level) && (
                    <button
                      type="button"
                      onClick={() => {
                        const lvl = viewingFile.level;
                        setViewingFile(null);
                        handleRemoveFile(lvl);
                      }}
                      className="px-4 py-2 bg-red-650 hover:bg-red-700 text-white text-xs font-bold transition-all rounded shadow-sm"
                    >
                      {t('common.delete') || 'Wissen'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setViewingFile(null)}
                    className="px-4 py-2 bg-white border border-gray-250 text-gray-700 hover:bg-gray-50 text-xs font-bold rounded shadow-sm"
                  >
                    {t('common.close') || 'Sluiten'}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AlgemeenView;
