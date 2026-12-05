import React, { useState } from 'react';
import { VerticalFieldGroup, FieldGroup } from '../components/UI';
import { InspectionData } from '../types';
import { 
  Check, AlertTriangle, Circle, Plus, Home, Layers, 
  Square, Compass, Maximize2, MoreHorizontal, Save, 
  CheckCircle2, Box, Info, Trash2, Copy, Edit3, Eye, ShieldCheck, Upload,
  Image, Camera, X
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface GeometryViewProps {
  data: InspectionData;
  onChange: (path: string, value: string) => void;
  forcedTab?: 'bouwkundig' | 'overstek' | 'library' | 'bouwkundig-gevel' | 'bouwkundig-vloer' | 'bouwkundig-dak';
  onTabChange?: (tab: 'bouwkundig' | 'overstek' | 'library' | 'bouwkundig-gevel' | 'bouwkundig-vloer' | 'bouwkundig-dak') => void;
  onConstructieChange?: (rows: any[]) => void;
  onKozijnChange?: (rows: any[]) => void;
}

const GeometryView: React.FC<GeometryViewProps> = ({ data, onChange, forcedTab, onTabChange, onConstructieChange, onKozijnChange }) => {
  const { t } = useLanguage();
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [lightboxTitle, setLightboxTitle] = useState<string>('');
  const [editingGevelRowIdx, setEditingGevelRowIdx] = useState<number | null>(null);
  const [editingVloerRowIdx, setEditingVloerRowIdx] = useState<number | null>(null);
  const [editingDakRowIdx, setEditingDakRowIdx] = useState<number | null>(null);
  const [editingOverstekRowIdx, setEditingOverstekRowIdx] = useState<number | null>(null);
  const [tempKozijnLinks, setTempKozijnLinks] = useState<Record<string, boolean>>({});

  const getBouwkundigFieldFlag = (row: any, fieldKey: string): 'critical' | 'moderate' | 'confirmed' | null => {
    try {
      const currentFlagsStr = row.fieldFlags || '{}';
      const parsedFlags = typeof currentFlagsStr === 'string' ? JSON.parse(currentFlagsStr) : currentFlagsStr;
      return parsedFlags[fieldKey] || null;
    } catch (err) {
      return null;
    }
  };

  const handleBouwkundigFieldFlagChange = (rowIdx: number, fieldKey: string, flag: 'critical' | 'moderate' | 'confirmed' | null) => {
    try {
      const row = bouwkundigRows[rowIdx];
      if (!row) return;
      const currentFlagsStr = row.fieldFlags || '{}';
      const parsedFlags = typeof currentFlagsStr === 'string' ? JSON.parse(currentFlagsStr) : currentFlagsStr;
      
      const newFlags = { ...parsedFlags };
      if (flag === null) {
        delete newFlags[fieldKey];
      } else {
        newFlags[fieldKey] = flag;
      }
      
      setBouwkundigRows(prev => prev.map((r, i) => i === rowIdx ? { ...r, fieldFlags: JSON.stringify(newFlags) } : r));
    } catch (err) {
      console.error('Error updating bouwkundig field flags:', err);
    }
  };

  const getBouwkundigInputClass = (row: any, fieldKey: string, baseClass: string = 'input-field') => {
    const flag = getBouwkundigFieldFlag(row, fieldKey);
    if (flag === 'critical') return `${baseClass} !border-red-500 focus:!border-red-600 focus:!ring-red-100`;
    if (flag === 'moderate') return `${baseClass} !border-amber-500 focus:!border-amber-600 focus:!ring-amber-100`;
    if (flag === 'confirmed') return `${baseClass} !border-green-500 focus:!border-green-600 focus:!ring-green-100`;
    return baseClass;
  };

  const getOverstekFieldFlag = (row: any, fieldKey: string): 'critical' | 'moderate' | 'confirmed' | null => {
    try {
      const currentFlagsStr = row.fieldFlags || '{}';
      const parsedFlags = typeof currentFlagsStr === 'string' ? JSON.parse(currentFlagsStr) : currentFlagsStr;
      return parsedFlags[fieldKey] || null;
    } catch (err) {
      return null;
    }
  };

  const handleOverstekFieldFlagChange = (rowIdx: number, fieldKey: string, flag: 'critical' | 'moderate' | 'confirmed' | null) => {
    try {
      const row = overstekRows[rowIdx];
      if (!row) return;
      const currentFlagsStr = row.fieldFlags || '{}';
      const parsedFlags = typeof currentFlagsStr === 'string' ? JSON.parse(currentFlagsStr) : currentFlagsStr;
      
      const newFlags = { ...parsedFlags };
      if (flag === null) {
        delete newFlags[fieldKey];
      } else {
        newFlags[fieldKey] = flag;
      }
      
      setOverstekRows(prev => prev.map((r, i) => i === rowIdx ? { ...r, fieldFlags: JSON.stringify(newFlags) } : r));
    } catch (err) {
      console.error('Error updating overstek field flags:', err);
    }
  };

  const handleDirectUpload = (rowType: string, constructieId: string, idxInTab: number, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (re) => {
        const dataUrl = re.target?.result as string;
        if (constructieId && onConstructieChange) {
          onConstructieChange(constructies.map(c => {
            if (c.id === constructieId) {
              return {
                ...c,
                photoUrl: dataUrl,
                photoTag: `[${c.type}] ${c.naam}`
              };
            }
            return c;
          }));
        } else if (onConstructieChange) {
          const newId = `c-photo-${Date.now()}`;
          const cleanType = rowType === 'Gevel' ? 'Gevel' : rowType === 'Vloer' ? 'Vloer' : 'Dak';
          const newConstructie = {
            id: newId,
            type: cleanType,
            naam: `Direct gekoppelde ${cleanType.toLowerCase()} foto`,
            isolatie: 'Ja',
            rc: '2.5',
            photoUrl: dataUrl,
            photoTag: `[${cleanType}] Direct gekoppelde ${cleanType.toLowerCase()} foto`
          };
          
          const currentTabRows = bouwkundigRows.filter(row => {
            if (activeTab === 'bouwkundig-gevel') return row.type === 'Gevel';
            if (activeTab === 'bouwkundig-vloer') return row.type === 'Vloer';
            if (activeTab === 'bouwkundig-dak') return row.type === 'Dak';
            return true;
          });
          const rowToUpdate = currentTabRows[idxInTab];
          const originalIdx = bouwkundigRows.indexOf(rowToUpdate);
          if (originalIdx !== -1) {
            updateBouwkundigCell(originalIdx, 'constructieId', newId);
          }
          onConstructieChange([...constructies, newConstructie]);
        }
      };
      reader.readAsDataURL(file);
    }
  };
  const [selectedId, setSelectedId] = useState('back-gevel');
  const [activeTabState, setActiveTabState] = useState<'bouwkundig' | 'overstek' | 'library' | 'bouwkundig-gevel' | 'bouwkundig-vloer' | 'bouwkundig-dak'>('bouwkundig');
  
  const activeTab = forcedTab || activeTabState;
  const setActiveTab = (tab: 'bouwkundig' | 'overstek' | 'library' | 'bouwkundig-gevel' | 'bouwkundig-vloer' | 'bouwkundig-dak') => {
    setActiveTabState(tab);
    if (onTabChange) onTabChange(tab);
  };

  const constructies = data.constructies || [];
  const kozijnen = data.kozijnen || [];

  const [elements, setElements] = useState([
    { 
      id: 'front-gevel', label: 'Front gevel', area: '28.5', status: 'completed', type: 'Gevel',
      vloer: 'Begane Grondvloer', perimeter: '23.4', vloerIsolatie: 'Ja', platDakIsolatie: 'Niet van toepassing', grenstAanPlatDak: 'Niet van toepassing', areaPlatDak: '0.0',
      isolatie: 'Geisoleerd', orientatie: 'Noord', grenstAan: 'Buitenlucht', hellingshoek: '90', kozijnstaat: 'Goed',
      gevel: 'Recht', kozijn: 'Ja', belemmering: 'Geen', zonwering: 'Geen', kozijnenCount: '2'
    },
    { 
      id: 'back-gevel', label: 'Back gevel', area: '32.1', status: 'warning', type: 'Gevel',
      vloer: 'Begane Grondvloer', perimeter: '26.8', vloerIsolatie: 'Ja', platDakIsolatie: 'Niet van toepassing', grenstAanPlatDak: 'Niet van toepassing', areaPlatDak: '0.0',
      isolatie: 'Geisoleerd', orientatie: 'Zuid', grenstAan: 'Buitenlucht', hellingshoek: '90', kozijnstaat: 'Goed',
      gevel: 'Recht', kozijn: 'Ja', belemmering: 'Geen', zonwering: 'Geen', kozijnenCount: '4'
    },
    { 
      id: 'left-gevel', label: 'Left gevel', area: '24.8', status: 'completed', type: 'Gevel',
      vloer: 'Begane Grondvloer', perimeter: '18.2', vloerIsolatie: 'Ja', platDakIsolatie: 'Niet van toepassing', grenstAanPlatDak: 'Niet van toepassing', areaPlatDak: '0.0',
      isolatie: 'Geisoleerd', orientatie: 'Oost', grenstAan: 'Buitenlucht', hellingshoek: '90', kozijnstaat: 'Goed',
      gevel: 'Recht', kozijn: 'Ja', belemmering: 'Geen', zonwering: 'Geen', kozijnenCount: '2'
    },
    { 
      id: 'right-gevel', label: 'Right gevel', area: '24.7', status: 'completed', type: 'Gevel',
      vloer: 'Begane Grondvloer', perimeter: '18.2', vloerIsolatie: 'Ja', platDakIsolatie: 'Niet van toepassing', grenstAanPlatDak: 'Niet van toepassing', areaPlatDak: '0.0',
      isolatie: 'Geisoleerd', orientatie: 'West', grenstAan: 'Buitenlucht', hellingshoek: '90', kozijnstaat: 'Goed',
      gevel: 'Recht', kozijn: 'Ja', belemmering: 'Geen', zonwering: 'Geen', kozijnenCount: '1'
    },
    { 
      id: 'plat-dak', label: 'Plat Dak', area: '70.2', status: 'warning', type: 'Dak',
      vloer: 'Niet van toepassing', perimeter: '0.0', vloerIsolatie: 'Nee', platDakIsolatie: 'Geisoleerd', grenstAanPlatDak: 'Buitenlucht', areaPlatDak: '70.2',
      isolatie: 'Geisoleerd', orientatie: 'Horizontaal', grenstAan: 'Buitenlucht', hellingshoek: '0', kozijnstaat: 'Niet van toepassing',
      gevel: 'Horizontaal', kozijn: 'Nee', belemmering: 'Geen', zonwering: 'Geen', kozijnenCount: '0'
    },
    { 
      id: 'hellend-dak', label: 'Hellend Dak', area: '58.4', status: 'todo', type: 'Dak',
      vloer: 'Niet van toepassing', perimeter: '0.0', vloerIsolatie: 'Nee', platDakIsolatie: 'Niet van toepassing', grenstAanPlatDak: 'Niet van toepassing', areaPlatDak: '0.0',
      isolatie: 'Niet geisoleerd', orientatie: 'Zuid', grenstAan: 'Buitenlucht', hellingshoek: '45', kozijnstaat: 'Goed',
      gevel: 'Schuin', kozijn: 'Nee', belemmering: 'Geen', zonwering: 'Geen', kozijnenCount: '0'
    },
    { 
      id: 'vloer', label: 'Begane Grondvloer', area: '70.2', status: 'completed', type: 'Vloer',
      vloer: 'Begane Grondvloer', perimeter: '32.4', vloerIsolatie: 'Ja', platDakIsolatie: 'Niet van toepassing', grenstAanPlatDak: 'Niet van toepassing', areaPlatDak: '0.0',
      isolatie: 'Geisoleerd', orientatie: 'Horizontaal', grenstAan: 'Grond', hellingshoek: '0', kozijnstaat: 'Niet van toepassing',
      gevel: 'Horizontaal', kozijn: 'Nee', belemmering: 'Geen', zonwering: 'Geen', kozijnenCount: '0'
    },
  ]);

  const [kozijnenLibrary, setKozijnenLibrary] = useState([
    { id: 'k1', naam: 'D1', width: '1.33', height: '2.46', area: '1.98', constructie: '1520 + 1920_Deur ongeïsoleerd (U = 3.40)' },
  ]);

  const handleAddKozijnRow = () => {
    const newId = `k${kozijnenLibrary.length + 1}-${Date.now()}`;
    setKozijnenLibrary([...kozijnenLibrary, { 
      id: newId, 
      naam: '', 
      width: '0', 
      height: '0', 
      area: '0.00', 
      constructie: '1520 + 1920_Raam HR++ glas (Hout, U = 1.80, g = 0.60)' 
    }]);
  };

  const handleCopyKozijnRow = (idx: number) => {
    const rowToCopy = kozijnenLibrary[idx];
    const newRows = [...kozijnenLibrary];
    const newId = `k${kozijnenLibrary.length + 1}-${Date.now()}`;
    newRows.splice(idx + 1, 0, { ...rowToCopy, id: newId });
    setKozijnenLibrary(newRows);
  };

  const handleDeleteKozijnRow = (idx: number) => {
    setKozijnenLibrary(prev => prev.filter((_, i) => i !== idx));
  };

  const [bouwkundigRows, setBouwkundigRows] = useState([
    { kozijnIds: [] as string[], constructieId: 'c1', type: 'Gevel', kozijnArea: '0.00', gevel: 'Achtergevel', gevelIsolatie: '...', orientation: 'Z', grenstAan: 'Buitenlucht', oppervlakte: '15.20', hellingshoek: '90', kozijn: '', naam: 'Achtergevel', invoer: 'Archiefonderzoek', rc: '2.5', perimeter: '' },
    { kozijnIds: [] as string[], constructieId: 'c2', type: 'Vloer', kozijnArea: '0.00', gevel: '', gevelIsolatie: 'Ja', orientation: '', grenstAan: 'Kruipruimte', oppervlakte: '70.20', hellingshoek: '0', kozijn: '', naam: 'Begane Grondvloer', invoer: 'Archiefonderzoek', rc: '5.71', perimeter: '32.4' }
  ]);

  const handleAddGevelRow = () => {
    const newIdx = bouwkundigRows.length;
    setBouwkundigRows([...bouwkundigRows, {
      kozijnIds: [],
      constructieId: '',
      type: 'Gevel',
      kozijnArea: '0.00',
      gevel: '',
      gevelIsolatie: '',
      orientation: '',
      grenstAan: 'Buitenlucht',
      oppervlakte: '',
      hellingshoek: '90',
      kozijn: '',
      naam: 'Nieuwe Gevel',
      invoer: 'Archiefonderzoek',
      rc: '',
      perimeter: ''
    }]);
    setTempKozijnLinks({});
    setEditingGevelRowIdx(newIdx);
  };

  const handleAddVloerRow = () => {
    const newIdx = bouwkundigRows.length;
    setBouwkundigRows([...bouwkundigRows, {
      kozijnIds: [],
      constructieId: '',
      type: 'Vloer',
      kozijnArea: '0.00',
      gevel: '',
      gevelIsolatie: 'Ja',
      orientation: '',
      grenstAan: 'Kruipruimte',
      oppervlakte: '',
      hellingshoek: '0',
      kozijn: '',
      naam: 'Nieuwe Vloer',
      invoer: 'Archiefonderzoek',
      rc: '',
      perimeter: ''
    }]);
    setEditingVloerRowIdx(newIdx);
  };

  const handleAddDakRow = () => {
    const newIdx = bouwkundigRows.length;
    setBouwkundigRows([...bouwkundigRows, {
      kozijnIds: [] as string[],
      constructieId: '',
      type: 'Dak',
      kozijnArea: '0.00',
      gevel: '',
      gevelIsolatie: 'Ja',
      orientation: '',
      grenstAan: 'Buitenlucht',
      oppervlakte: '',
      hellingshoek: '45',
      kozijn: '',
      naam: 'Nieuw Dak',
      invoer: 'Archiefonderzoek',
      rc: '',
      perimeter: ''
    }]);
    setEditingDakRowIdx(newIdx);
  };

  const handleEditGevelClick = (idx: number, rowGevel: string) => {
    const links: Record<string, boolean> = {};
    const currentKozijnen = data.kozijnen || [];
    currentKozijnen.forEach(k => {
      links[k.id] = !!(rowGevel && k.gevel === rowGevel);
    });
    setTempKozijnLinks(links);
    setEditingGevelRowIdx(idx);
  };

  const handleEditVloerClick = (idx: number) => {
    setEditingVloerRowIdx(idx);
  };

  const handleEditDakClick = (idx: number) => {
    setEditingDakRowIdx(idx);
  };

  const handleCopyBouwkundigRow = (idx: number) => {
    const rowToCopy = bouwkundigRows[idx];
    const newRows = [...bouwkundigRows];
    newRows.splice(idx + 1, 0, { ...rowToCopy });
    setBouwkundigRows(newRows);
  };

  const handleDeleteBouwkundigRow = (idx: number) => {
    setBouwkundigRows(prev => prev.filter((_, i) => i !== idx));
  };

  const updateBouwkundigCell = (idx: number, field: keyof typeof bouwkundigRows[0], value: string) => {
    setBouwkundigRows(prev => prev.map((row, i) => i === idx ? { ...row, [field]: value } : row));
  };

  const [overstekRows, setOverstekRows] = useState([
    { folder: '1520 + 1920', revit: '1520-1', type: 'NLS', kozijnId: 'k1', constructieId: 'c4', kozijnArea: '0.00', gevel: 'Achtergevel', hbdiff: '2.172', hbdist: '6.026', hb: '0.360', bbaf: '5.408', bbbr: '2.660', bb: '2.033', hodiff: '', hodist: '', ho: '', conclusion: 'Overige belemmering', zonwering: 'Geen zonwering' }
  ]);

  const handleAddOverstekRow = () => {
    const newIdx = overstekRows.length;
    setOverstekRows([...overstekRows, {
      folder: '', revit: '', type: '', kozijnId: '', constructieId: '', kozijnArea: '0.00', gevel: '', hbdiff: '', hbdist: '', hb: '', bbaf: '', bbbr: '', bb: '', hodiff: '', hodist: '', ho: '', conclusion: '', zonwering: ''
    }]);
    setEditingOverstekRowIdx(newIdx);
  };

  const handleCopyOverstekRow = (idx: number) => {
    const rowToCopy = overstekRows[idx];
    const newRows = [...overstekRows];
    newRows.splice(idx + 1, 0, { ...rowToCopy });
    setOverstekRows(newRows);
  };

  const handleDeleteOverstekRow = (idx: number) => {
    setOverstekRows(prev => prev.filter((_, i) => i !== idx));
  };

  const updateOverstekCell = (idx: number, field: keyof typeof overstekRows[0], value: string) => {
    setOverstekRows(prev => prev.map((row, i) => i === idx ? { ...row, [field]: value } : row));
  };

  const updateElement = (id: string, field: string, value: string) => {
    setElements(prev => prev.map(el => el.id === id ? { ...el, [field]: value } : el));
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle2 size={16} className="text-green-500" />;
      case 'warning': return <AlertTriangle size={16} className="text-amber-500" />;
      case 'todo': return <Circle size={16} className="text-gray-300" fill="currentColor" />;
      default: return null;
    }
  };

  const getElementIcon = (type: string) => {
    switch (type) {
      case 'Dak': return <Box size={24} className="text-gray-400" />;
      case 'Vloer': return <Layers size={24} className="text-gray-400" />;
      default: return <Home size={24} className="text-gray-400" />;
    }
  };

  const selectedElement = elements.find(e => e.id === selectedId) || elements[0];

  const isBouwkundigView = activeTab === 'bouwkundig' || activeTab === 'bouwkundig-gevel' || activeTab === 'bouwkundig-vloer' || activeTab === 'bouwkundig-dak';
  const currentBouwkundigRows = bouwkundigRows.filter(row => {
    if (activeTab === 'bouwkundig-gevel') return row.type === 'Gevel';
    if (activeTab === 'bouwkundig-vloer') return row.type === 'Vloer';
    if (activeTab === 'bouwkundig-dak') return row.type === 'Dak';
    return true;
  });

  const getConstructieOptions = (type: string) => {
    return constructies.filter(c => c.type === type);
  };

  return (
    <div className="flex gap-2 animate-in fade-in slide-in-from-bottom-4 duration-500 min-h-[calc(100vh-120px)]">
      {/* 1. Sidebar Navigator */}
      {!isBouwkundigView && activeTab !== 'overstek' && (
        <div className="w-52 shrink-0 flex flex-col bg-white border border-gray-200 rounded-sm shadow-sm overflow-hidden h-fit">
          <div className="p-3 border-b border-gray-200 flex items-center justify-between bg-gray-50/50">
            <span className="text-[11px] font-bold text-gray-500 uppercase tracking-widest">Bouwkundig Elements</span>
            <button className="flex items-center gap-1 text-[10px] font-bold text-primary hover:bg-primary/5 px-2 py-1 rounded transition-colors whitespace-nowrap">
              <Plus size={12} /> Add Element
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto py-2">
            {elements.map((el) => (
              <button
                key={el.id}
                onClick={() => setSelectedId(el.id)}
                className={`w-full group px-2 py-3 text-left transition-all border-l-4 flex items-center gap-3 ${
                  selectedId === el.id
                    ? 'bg-primary/5 border-primary'
                    : 'border-transparent hover:bg-gray-50'
                }`}
              >
                <div className={`p-1.5 rounded-sm border ${selectedId === el.id ? 'bg-white border-primary/20 shadow-sm' : 'bg-gray-50 border-gray-100'}`}>
                  {getElementIcon(el.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className={`text-sm ${selectedId === el.id ? 'font-bold text-gray-900' : 'font-semibold text-gray-600'}`}>{el.label}</span>
                    {getStatusIcon(el.status)}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-gray-400 font-medium">Area: {el.area} m²</span>
                    <span className={`text-[10px] font-bold uppercase tracking-tighter ${
                      el.status === 'completed' ? 'text-green-600' : el.status === 'warning' ? 'text-amber-600' : 'text-gray-400'
                    }`}>
                      {el.status === 'completed' ? 'Complete' : el.status === 'warning' ? 'In Progress' : 'Todo'}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </nav>
        </div>
      )}

      {/* 2. Main Area */}
      <div className="flex-1 flex flex-col gap-3 min-w-0">
        
        {/* Workspace Header */}
        {!isBouwkundigView && activeTab !== 'overstek' && (
          <div className="bg-white border border-gray-200 p-4 rounded-sm flex flex-col gap-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-50 border border-gray-100 rounded-sm">
                  {getElementIcon(selectedElement.type)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h1 className="text-lg font-bold text-gray-900 leading-tight">{selectedElement.label}</h1>
                    <span className="flex items-center gap-1 px-2 py-0.5 bg-blue-50 border border-blue-100 text-blue-700 text-[9px] font-bold rounded-full uppercase tracking-tighter">
                      <span className="w-1 h-1 rounded-full bg-blue-500 animate-pulse" />
                      In Progress
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-400 font-medium">Ref: GE-{selectedId.toUpperCase()}</p>
                </div>
              </div>

              {/* Tab Switcher */}
              <div className="flex bg-gray-100 p-1 rounded-sm border border-gray-200 overflow-x-auto no-scrollbar">
                <button 
                  onClick={() => setActiveTab('bouwkundig')}
                  className={`px-4 py-1.5 text-[10px] whitespace-nowrap font-bold uppercase tracking-tight rounded-sm transition-all ${
                    (activeTab as string) === 'bouwkundig' ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {t('geometry.bouwkundigData')}
                </button>
                <button 
                  onClick={() => setActiveTab('overstek')}
                  className={`px-4 py-1.5 text-[10px] whitespace-nowrap font-bold uppercase tracking-tight rounded-sm transition-all ${
                    (activeTab as string) === 'overstek' ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {t('nav.overstek')}
                </button>
                <div className="w-px h-4 bg-gray-200 mx-1 self-center" />
                <button 
                  onClick={() => setActiveTab('library')}
                  className={`px-4 py-1.5 text-[10px] whitespace-nowrap font-bold uppercase tracking-tight rounded-sm transition-all ${
                    activeTab === 'library' ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  {t('geometry.library')}
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button className="flex items-center gap-1.5 px-2.5 py-1.5 border border-gray-200 text-gray-600 text-[10px] font-bold hover:bg-gray-50 rounded-sm transition-colors">
                  <Eye size={12} /> Preview
                </button>
                <button className="flex items-center gap-1.5 px-2.5 py-1.5 border border-gray-200 text-gray-600 text-[10px] font-bold hover:bg-gray-50 rounded-sm transition-colors">
                  <ShieldCheck size={12} /> Validate
                </button>
                <button className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-[10px] font-bold hover:bg-primary/90 rounded-sm transition-all shadow-sm">
                  <Save size={12} /> Save
                </button>
                <button className="p-1.5 border border-gray-200 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-sm transition-colors">
                  <MoreHorizontal size={14} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 pt-3 border-t border-gray-50">
              <SummaryCard label="Perimeter" value={`${selectedElement.perimeter} m`} />
              <SummaryCard label="Grenst aan" value={selectedElement.grenstAan} />
              <SummaryCard label="Linked Kozijnen" value={selectedElement.kozijnenCount} />
              <SummaryCard label="Last Updated" value="14-05-2024" />
            </div>
          </div>
        )}

        {/* Workspace Content */}
        <div className={`flex-1 overflow-hidden flex gap-3 ${(activeTab === 'overstek' || isBouwkundigView) ? 'h-full' : 'h-[calc(100vh-320px)]'}`}>
          {/* Constant Panel: Geometry Data */}
          {!isBouwkundigView && activeTab !== 'overstek' && (
            <div className="w-64 bg-white border border-gray-200 rounded-sm flex flex-col shadow-sm shrink-0">
              <div className="p-3 border-b border-gray-50 flex items-center justify-between bg-gray-50/5">
                <div className="flex items-center gap-2">
                  <span className="text-primary font-bold text-xs font-mono">1.</span>
                  <span className="text-xs font-bold text-gray-700 uppercase tracking-tight">Bouwkundig Data</span>
                </div>
                <Copy size={12} className="text-gray-300 cursor-pointer hover:text-gray-500" />
              </div>
              <div className="p-4 space-y-4 overflow-y-auto">
                <VerticalFieldGroup label={selectedElement.label}>
                  <select 
                    className="input-field py-1 text-xs"
                    value={selectedElement.vloer || ''}
                    onChange={(e) => updateElement(selectedId, 'vloer', e.target.value)}
                  >
                    <option>Begane Grondvloer</option>
                    <option>Eerste Verdieping</option>
                    <option>Niet van toepassing</option>
                  </select>
                </VerticalFieldGroup>
                <VerticalFieldGroup label="Perimeter (m)">
                  <input 
                    className="input-field py-1 text-xs" 
                    value={selectedElement.perimeter || ''} 
                    onChange={(e) => updateElement(selectedId, 'perimeter', e.target.value)}
                  />
                </VerticalFieldGroup>
                <VerticalFieldGroup label="Vloer isolatie">
                  <select 
                    className="input-field py-1 text-xs"
                    value={selectedElement.vloerIsolatie || ''}
                    onChange={(e) => updateElement(selectedId, 'vloerIsolatie', e.target.value)}
                  >
                    <option>Ja</option>
                    <option>Nee</option>
                  </select>
                </VerticalFieldGroup>
                <VerticalFieldGroup label="PlatDak Isolatie">
                  <select 
                    className="input-field py-1 text-xs"
                    value={selectedElement.platDakIsolatie || ''}
                    onChange={(e) => updateElement(selectedId, 'platDakIsolatie', e.target.value)}
                  >
                    <option>Niet van toepassing</option>
                    <option>Geisoleerd</option>
                    <option>Niet geisoleerd</option>
                  </select>
                </VerticalFieldGroup>
                <VerticalFieldGroup label="Grenst aan - PlatDAK">
                  <select 
                    className="input-field py-1 text-xs"
                    value={selectedElement.grenstAanPlatDak || ''}
                    onChange={(e) => updateElement(selectedId, 'grenstAanPlatDak', e.target.value)}
                  >
                    <option>Niet van toepassing</option>
                    <option>Buitenlucht</option>
                    <option>Andere woning</option>
                  </select>
                </VerticalFieldGroup>
                <VerticalFieldGroup label="AREA - PlatDAK (m²)">
                  <input 
                    className="input-field py-1 text-right text-xs" 
                    value={selectedElement.areaPlatDak || ''}
                    onChange={(e) => updateElement(selectedId, 'areaPlatDak', e.target.value)}
                  />
                </VerticalFieldGroup>
              </div>
            </div>
          )}

          <div className="flex-1 bg-white border border-gray-200 rounded-sm shadow-sm flex flex-col overflow-hidden">
            {isBouwkundigView && (
              <div className="flex flex-col h-full overflow-hidden">
                <div className="p-3.5 border-b border-gray-200/60 flex items-center justify-between bg-gradient-to-r from-gray-50/80 to-white/90 shadow-2xs">
                  <div className="flex items-center gap-2">
                    <span className="text-primary font-bold text-xs font-mono bg-blue-50/80 px-1.5 py-0.5 rounded-sm border border-blue-100">2.</span>
                    <span className="text-xs font-bold text-gray-800 uppercase tracking-tight">
                      {activeTab === 'bouwkundig-gevel' ? t('geometry.gevelData') : 
                       activeTab === 'bouwkundig-vloer' ? t('geometry.vloerData') : 
                       activeTab === 'bouwkundig-dak' ? t('geometry.dakData') : t('geometry.bouwkundigData')}
                    </span>
                    {(() => {
                      const activeCategory = activeTab === 'bouwkundig-gevel' ? 'Gevel' : activeTab === 'bouwkundig-vloer' ? 'Vloer' : activeTab === 'bouwkundig-dak' ? 'Dak' : '';
                      if (!activeCategory) return null;
                      const count = constructies.filter(c => c.type === activeCategory && c.photoUrl).length;
                      if (count === 0) return null;
                      return (
                        <span className="flex items-center gap-1 text-[9px] font-bold bg-green-50 text-green-700 border border-green-100 px-2 py-0.5 rounded-full select-none">
                          <Camera size={10} />
                          <span>{count} {t('geometry.linked')}</span>
                        </span>
                      );
                    })()}
                  </div>
                  <button 
                    onClick={activeTab === 'bouwkundig-dak' ? handleAddDakRow : 
                             activeTab === 'bouwkundig-vloer' ? handleAddVloerRow :
                             handleAddGevelRow}
                    className="flex items-center gap-1.5 px-3 py-1 bg-white border border-blue-200 text-primary text-[10px] font-bold hover:bg-blue-50 rounded-sm transition-colors shadow-sm"
                  >
                    <Plus size={14} /> {t('geometry.add', { type: activeTab === 'bouwkundig-dak' ? t('structural.roof').toLowerCase() : activeTab === 'bouwkundig-vloer' ? t('structural.floor').toLowerCase() : t('structural.facade').toLowerCase() })}
                  </button>
                </div>
                
                <div className="flex-1 overflow-auto">
                  <table className="w-full text-left border-collapse border-spacing-0">
                    <thead className="sticky top-0 z-20">
                      <tr className="bg-gray-50 border-b border-gray-200">
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 sticky left-0 bg-gray-50 z-30">
                          {activeTab === 'bouwkundig-vloer' ? t('structural.floor') : activeTab === 'bouwkundig-dak' ? t('structural.roof') : t('kozijn.constructie')}
                        </th>
                        {(activeTab === 'bouwkundig-vloer' || activeTab === 'bouwkundig-dak') && (
                          <th className="px-3 py-2 text-[10px] font-bold text-gray-700">{t('kozijn.constructie')}</th>
                        )}
                        {(activeTab !== 'bouwkundig-vloer' && activeTab !== 'bouwkundig-dak') && (
                          <th className="px-3 py-2 text-[10px] font-bold text-gray-700">{t('structural.facade')}</th>
                        )}
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700">
                          {activeTab === 'bouwkundig-vloer' ? t('geometry.floorInsulation') : 
                           activeTab === 'bouwkundig-dak' ? t('geometry.roofInsulation') : t('geometry.facadeInsulation')}
                        </th>
                        {activeTab !== 'bouwkundig-vloer' && (
                          <th className="px-3 py-2 text-[10px] font-bold text-gray-700">{t('structural.orientation')}</th>
                        )}
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700">{t('geometry.adjacentTo')}</th>
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 text-right">{t('geometry.surfaceArea')}</th>
                        {activeTab === 'bouwkundig-vloer' && (
                          <th className="px-3 py-2 text-[10px] font-bold text-gray-700 text-right">{t('geometry.perimeter')}</th>
                        )}
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700">{t('geometry.slopeAngle')}</th>
                        {activeTab !== 'bouwkundig-vloer' && (
                          <th className="px-3 py-2 text-[10px] font-bold text-gray-700">{t('nav.kozijn')}</th>
                        )}
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 w-20 text-center">{t('structural.photo')}</th>
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 w-16 text-center">{t('structural.action')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {currentBouwkundigRows.map((row, idx) => {
                        const originalIdx = bouwkundigRows.indexOf(row);
                        const isGevel = activeTab === 'bouwkundig-gevel';
                        const isVloer = activeTab === 'bouwkundig-vloer';
                        const isDak = activeTab === 'bouwkundig-dak';
                        const isReadOnly = isGevel || isVloer || isDak;
                        return (
                        <tr 
                          key={idx} 
                          className={`group transition-colors ${
                            isReadOnly 
                              ? 'hover:bg-blue-50/40 cursor-pointer active:bg-blue-100/20' 
                              : 'hover:bg-gray-50/50'
                          }`}
                          onClick={
                            isGevel ? () => handleEditGevelClick(originalIdx, row.gevel) : 
                            isVloer ? () => handleEditVloerClick(originalIdx) : 
                            isDak ? () => handleEditDakClick(originalIdx) :
                            undefined
                          }
                        >
                          <td className="px-3 py-2 sticky left-0 bg-white z-10 group-hover:bg-gray-50/50">
                            {isReadOnly ? (
                              <span className="text-[11px] text-gray-800 font-bold block min-h-[1.5rem] py-1">
                                {isVloer ? (
                                  row.naam || 'Nieuwe Vloer'
                                ) : isDak ? (
                                  row.naam || 'Nieuw Dak'
                                ) : (
                                  constructies.find(c => c.id === row.constructieId)?.naam || (
                                    <span className="text-gray-400 italic font-medium">Geen constructie gekoppeld</span>
                                  )
                                )}
                              </span>
                            ) : (
                              <select 
                                className="w-full text-[10px] text-gray-600 border-none bg-transparent focus:ring-0 p-1 appearance-none" 
                                value={row.constructieId || ''} 
                                onChange={(e) => updateBouwkundigCell(originalIdx, 'constructieId', e.target.value)}
                              >
                                <option value="">Select constructie</option>
                                {getConstructieOptions(row.type).map(c => (
                                  <option key={c.id} value={c.id}>{c.naam}</option>
                                ))}
                              </select>
                            )}
                          </td>
                          {(isVloer || isDak) && (
                            <td className="px-3 py-2">
                              <span className="text-[11px] text-gray-800 font-bold block min-h-[1.5rem] py-1">
                                {constructies.find(c => c.id === row.constructieId)?.naam || (
                                  <span className="text-gray-400 italic font-medium">Geen constructie gekoppeld</span>
                                )}
                              </span>
                            </td>
                          )}
                          {(activeTab !== 'bouwkundig-vloer' && activeTab !== 'bouwkundig-dak') && (
                            <td className="px-3 py-2">
                              {isGevel ? (
                                <span className="text-[11px] font-bold text-primary block bg-primary/5 border border-primary/10 rounded px-2 py-0.5 w-fit">
                                  {row.gevel || <span className="text-gray-400 font-semibold italic">Niet opgegeven</span>}
                                </span>
                              ) : (
                                <select 
                                  className="w-full text-[10px] text-gray-900 border-none bg-transparent focus:ring-0 p-1 font-medium appearance-none cursor-pointer" 
                                  value={row.gevel || ''} 
                                  onChange={(e) => updateBouwkundigCell(originalIdx, 'gevel', e.target.value)}
                                >
                                  <option value="">Select Gevel</option>
                                  <option value="Voorgevel">Voorgevel</option>
                                  <option value="Achtergevel">Achtergevel</option>
                                  <option value="Linkergevel">Linkergevel</option>
                                  <option value="Rechtergevel">Rechtergevel</option>
                                </select>
                              )}
                            </td>
                          )}
                          <td className="px-3 py-2">
                            {isReadOnly ? (
                              <span className="text-[11px] font-mono text-gray-700 font-semibold">
                                {(() => {
                                  const linkedC = constructies.find(c => c.id === row.constructieId);
                                  const val = linkedC ? linkedC.isolatie || linkedC.dikte : row.gevelIsolatie;
                                  return val ? (val === 'Ja' ? 'Ja (Geïsoleerd)' : val) : <span className="text-gray-300 italic">—</span>;
                                })()}
                              </span>
                            ) : (
                              <input 
                                type="text" 
                                className="w-full text-[10px] text-gray-600 border-none bg-transparent focus:ring-0 p-1" 
                                value={row.constructieId 
                                  ? constructies.find(c => c.id === row.constructieId)?.dikte || (row.gevelIsolatie || '')
                                  : (row.gevelIsolatie || '')} 
                                readOnly={!!row.constructieId}
                                onChange={(e) => updateBouwkundigCell(originalIdx, 'gevelIsolatie', e.target.value)}
                              />
                            )}
                          </td>
                          {activeTab !== 'bouwkundig-vloer' && (
                            <td className="px-3 py-2 text-center text-xs">
                              {isGevel ? (
                                <span className="inline-flex items-center justify-center bg-gray-50 text-gray-900 border border-gray-100 rounded px-2 py-0.5 text-[11px] font-bold w-12 h-6">
                                  {row.orientation || <span className="text-gray-300 italic">-</span>}
                                </span>
                              ) : (
                                <input 
                                  type="text" 
                                  className="w-full text-[10px] text-gray-900 border-none bg-transparent focus:ring-0 p-1 text-center font-bold" 
                                  value={row.orientation || ''} 
                                  onChange={(e) => updateBouwkundigCell(originalIdx, 'orientation', e.target.value)}
                                />
                              )}
                            </td>
                          )}
                          <td className="px-3 py-2 text-xs">
                            {isReadOnly ? (
                              <span className="text-[11px] font-semibold text-gray-650">
                                {row.grenstAan || 'Gewone kruipruimte'}
                              </span>
                            ) : (
                              <input 
                                type="text" 
                                className="w-full text-[10px] text-gray-600 border-none bg-transparent focus:ring-0 p-1" 
                                value={row.grenstAan || ''} 
                                onChange={(e) => updateBouwkundigCell(originalIdx, 'grenstAan', e.target.value)}
                              />
                            )}
                          </td>
                          <td className="px-3 py-2 text-right">
                            {isReadOnly ? (
                              <span className="text-[11px] font-mono font-bold text-gray-950 bg-gray-50/60 border border-gray-100/40 rounded px-1.5 py-0.5">
                                {row.oppervlakte ? `${parseFloat(row.oppervlakte).toFixed(2)} m²` : <span className="text-gray-300 italic">0.00</span>}
                              </span>
                            ) : (
                              <input 
                                type="text" 
                                className="w-full text-[10px] text-gray-900 border-none bg-transparent focus:ring-0 p-1 text-right font-mono" 
                                value={row.oppervlakte || ''} 
                                onChange={(e) => updateBouwkundigCell(originalIdx, 'oppervlakte', e.target.value)}
                              />
                            )}
                          </td>
                          {activeTab === 'bouwkundig-vloer' && (
                            <td className="px-3 py-2 text-right">
                              <span className="text-[11px] font-mono text-gray-950 font-bold bg-blue-50/50 border border-blue-100/30 text-blue-800 rounded px-2 py-0.5 whitespace-nowrap">
                                {row.perimeter ? `${parseFloat(row.perimeter).toFixed(2)} m` : <span className="text-gray-300 italic">—</span>}
                              </span>
                            </td>
                          )}
                          <td className="px-3 py-2 text-center">
                            {isReadOnly ? (
                              <span className="text-[11px] font-mono text-gray-500">
                                {row.hellingshoek ? `${row.hellingshoek}°` : '0°'}
                              </span>
                            ) : (
                              <input 
                                type="text" 
                                className="w-full text-[10px] text-gray-600 border-none bg-transparent focus:ring-0 p-1 text-center font-mono" 
                                value={row.hellingshoek || ''} 
                                onChange={(e) => updateBouwkundigCell(originalIdx, 'hellingshoek', e.target.value)}
                              />
                            )}
                          </td>
                          {activeTab !== 'bouwkundig-vloer' && (
                            <td className="px-3 py-2">
                              {isGevel ? (
                                <span className="text-[11px] font-semibold text-gray-600 truncate max-w-[200px] block" title={row.gevel && kozijnen.filter(k => k.gevel === row.gevel).map(k => k.naam).join(', ')}>
                                  {row.gevel && kozijnen.filter(k => k.gevel === row.gevel).length > 0
                                    ? kozijnen.filter(k => k.gevel === row.gevel).map(k => k.naam).filter(Boolean).join(', ')
                                    : <span className="text-gray-300 italic">—</span>}
                                </span>
                              ) : (
                                <input 
                                  type="text" 
                                  className={`w-full text-[10px] text-gray-600 border-none bg-transparent focus:ring-0 p-1 ${row.type === 'Gevel' ? 'bg-gray-50/30 font-medium' : ''}`} 
                                  value={row.type === 'Gevel' && row.gevel
                                    ? kozijnen.filter(k => k.gevel === row.gevel).map(k => k.naam).filter(Boolean).join(', ')
                                    : (row.kozijn || '')} 
                                  readOnly={row.type === 'Gevel'}
                                  onChange={(e) => updateBouwkundigCell(originalIdx, 'kozijn', e.target.value)}
                                />
                              )}
                            </td>
                          )}
                          {/* Foto column cell */}
                          <td className="px-3 py-2 text-center sticky bg-white z-10 group-hover:bg-gray-50/50 w-20">
                            <div className="flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
                              {(() => {
                                const linkedConstructie = constructies.find(c => c.id === row.constructieId);
                                return linkedConstructie && linkedConstructie.photoUrl ? (
                                  <div className="relative group/pic cursor-pointer" onClick={() => { setSelectedPhoto(linkedConstructie.photoUrl || null); setLightboxTitle(linkedConstructie.naam); }}>
                                    <img 
                                      src={linkedConstructie.photoUrl} 
                                      alt={linkedConstructie.naam} 
                                      className="w-10 h-8 object-cover rounded-xs border border-gray-200 shadow-sm hover:scale-105 transition-transform" 
                                      referrerPolicy="no-referrer"
                                    />
                                    {!isReadOnly && (
                                      <button 
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (onConstructieChange) {
                                            onConstructieChange(constructies.map(c => c.id === linkedConstructie.id ? { ...c, photoUrl: undefined, photoTag: undefined } : c));
                                          }
                                        }}
                                        className="absolute -top-1.5 -right-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full p-0.5 opacity-0 group-hover/pic:opacity-100 transition-opacity whitespace-nowrap shadow-xs"
                                        title="Verwijder foto"
                                      >
                                        <X size={8} />
                                      </button>
                                    )}
                                  </div>
                                ) : isReadOnly ? (
                                  <span className="text-gray-300 italic text-[10px]">Geen foto</span>
                                ) : (
                                  <div>
                                    <input 
                                      type="file" 
                                      id={`geom-direct-upload-${originalIdx}`} 
                                      className="hidden" 
                                      accept="image/*"
                                      onChange={(e) => handleDirectUpload(row.type, row.constructieId || '', originalIdx, e)}
                                    />
                                    <button 
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        document.getElementById(`geom-direct-upload-${originalIdx}`)?.click();
                                      }} 
                                      className="p-1 px-1.5 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-xs transition-all flex items-center justify-center gap-1 border border-dashed border-gray-200"
                                      title="Koppel Foto"
                                    >
                                      <Camera size={12} />
                                    </button>
                                  </div>
                                );
                              })()}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-center sticky bg-white z-10 group-hover:bg-gray-50/50 w-16">
                            <div className="flex items-center justify-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                              {isReadOnly && (
                                <button 
                                  onClick={isGevel ? () => handleEditGevelClick(originalIdx, row.gevel) : isVloer ? () => handleEditVloerClick(originalIdx) : () => handleEditDakClick(originalIdx)}
                                  className="p-1 text-primary hover:text-primary/80 transition-colors inline-flex items-center justify-center hover:bg-primary/5 rounded"
                                  title={isGevel ? "Edit gevel details" : isVloer ? "Edit vloer details" : "Edit dak details"}
                                >
                                  <Edit3 size={12} />
                                </button>
                              )}
                              <button 
                                onClick={() => handleCopyBouwkundigRow(originalIdx)}
                                className="p-1 text-gray-400 hover:text-primary transition-colors inline-flex items-center justify-center hover:bg-primary/5 rounded"
                                title="Copy row"
                              >
                                <Copy size={12} />
                              </button>
                              <button 
                                onClick={() => handleDeleteBouwkundigRow(originalIdx)}
                                className="p-1 text-gray-400 hover:text-red-500 transition-colors inline-flex items-center justify-center hover:bg-red-50 rounded"
                                title="Delete row"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )})}
                    </tbody>
                  </table>
                </div>

                {/* Connected Photos Gallery section */}
                {(() => {
                  const activeCategory = activeTab === 'bouwkundig-gevel' ? 'Gevel' : activeTab === 'bouwkundig-vloer' ? 'Vloer' : activeTab === 'bouwkundig-dak' ? 'Dak' : '';
                  if (!activeCategory) return null;
                  const relevantPhotos = constructies.filter(c => c.type === activeCategory && c.photoUrl);
                  
                  return (
                    <div className="p-3 bg-gray-50/50 border-t border-gray-200/60 flex flex-col gap-2">
                       <div className="flex items-center justify-between">
                         <div className="flex items-center gap-1.5">
                           <span className="p-1 bg-primary/10 rounded-xs text-primary">
                             <Image size={12} />
                           </span>
                           <span className="text-[10px] font-bold text-gray-700 uppercase tracking-tight">
                             Gekoppelde Foto's ({activeCategory})
                           </span>
                         </div>
                         <span className="text-[9px] font-semibold text-gray-400 bg-gray-100 border border-gray-200/60 px-2 py-0.5 rounded-full select-none">
                           {relevantPhotos.length} foto's gekoppeld
                         </span>
                       </div>
                       <div className="flex gap-3 overflow-x-auto py-1 no-scrollbar min-h-[50px]">
                         {relevantPhotos.length === 0 ? (
                           <div className="text-[10px] text-gray-400 italic py-2 flex items-center gap-1.5">
                             <Camera size={12} strokeWidth={1.5} className="text-gray-300 animate-pulse" />
                             <span>Geen foto's gekoppeld in deze categorie. Gebruik de Camera knop in de kolom of upload direct.</span>
                           </div>
                         ) : (
                           relevantPhotos.map((c) => (
                             <div 
                               key={c.id} 
                               className="flex-shrink-0 relative group/gal font-sans bg-white border border-gray-200 p-1.5 rounded-xs flex items-center gap-2 hover:border-primary/50 hover:shadow-xs transition-colors cursor-pointer"
                               onClick={() => { setSelectedPhoto(c.photoUrl || null); setLightboxTitle(c.naam); }}
                             >
                               <img 
                                 src={c.photoUrl} 
                                 alt={c.naam} 
                                 className="w-10 h-8 object-cover rounded-sm border border-gray-100" 
                                 referrerPolicy="no-referrer"
                               />
                               <div className="flex flex-col min-w-[100px] max-w-[160px]">
                                 <span className="text-[9px] font-bold text-gray-800 tracking-tight truncate leading-tight">{c.naam}</span>
                                 <span className="text-[8px] text-gray-400 truncate font-semibold leading-tight">{c.photoTag || `[${c.type}]`}</span>
                               </div>
                               <button
                                 type="button"
                                 onClick={(e) => {
                                   e.stopPropagation();
                                   if (onConstructieChange) {
                                     onConstructieChange(constructies.map(r => r.id === c.id ? { ...r, photoUrl: undefined, photoTag: undefined } : r));
                                   }
                                 }}
                                 className="p-1 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-sm transition-colors"
                                 title="Verwijder link"
                                >
                                 <X size={10} />
                               </button>
                             </div>
                           ))
                         )}
                       </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {activeTab === 'overstek' && (
              <div className="flex flex-col h-full overflow-hidden">
                <div className="p-3 border-b border-gray-50 flex items-center justify-between bg-gray-50/5">
                  <div className="flex items-center gap-2">
                    <span className="text-primary font-bold text-xs font-mono">4.</span>
                    <span className="text-xs font-bold text-gray-700 uppercase tracking-tight">Overstek & belemmering</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-100 border border-green-200 rounded-full"></div>
                      <span className="text-[10px] text-gray-500 font-medium whitespace-nowrap">Woning details</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-purple-100 border border-purple-200 rounded-full"></div>
                      <span className="text-[10px] text-gray-500 font-medium whitespace-nowrap">Calculation</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-blue-100 border border-blue-200 rounded-full"></div>
                      <span className="text-[10px] text-gray-500 font-medium whitespace-nowrap">Conclusion</span>
                    </div>
                    <button 
                      onClick={handleAddOverstekRow}
                      className="flex items-center gap-1.5 px-3 py-1 bg-white border border-blue-200 text-primary text-[10px] font-bold hover:bg-blue-50 rounded-sm transition-colors shadow-sm ml-2"
                    >
                      <Plus size={14} /> Add detail
                    </button>
                  </div>
                </div>
                
                <div className="flex-1 overflow-auto">
                  <table className="w-full text-left border-collapse border-spacing-0">
                    <thead className="sticky top-0 z-10 font-sans">
                      <tr className="bg-gray-50 border-b border-gray-200">
                        {/* Woning details headers */}
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 bg-green-50/50">Select gevel</th>
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 bg-green-50/50">Kozijn</th>

                        
                        {/* Calculation headers */}
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 bg-gray-50">hb-diff</th>
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 bg-gray-50">hb-dist</th>
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 bg-purple-100">hb</th>
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 bg-gray-50">bb-afstand</th>
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 bg-gray-50">bb-breedte</th>
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 bg-purple-100">bb</th>
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 bg-gray-50">ho-diff</th>
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 bg-gray-50">ho-dist</th>
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 bg-purple-100">ho</th>
                        
                        {/* Conclusion headers */}
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 bg-blue-50">Belemmering of Overstek</th>
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 bg-blue-50">Zonwering</th>
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 bg-gray-50 text-center w-24">Status</th>
                        <th className="px-3 py-2 text-[10px] font-bold text-gray-700 bg-gray-50 w-16 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {overstekRows.map((row, idx) => (
                        <tr key={idx} className="hover:bg-gray-50/50 group cursor-pointer" onClick={() => setEditingOverstekRowIdx(idx)}>
                          <td className="px-3 py-2 text-xs font-semibold text-gray-700">
                            {row.gevel || '-'}
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-600">
                            {kozijnen.find(k => k.id === row.kozijnId)?.naam || '-'}
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-600 font-mono text-right">
                            {row.hbdiff || '-'}
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-600 font-mono text-right">
                            {row.hbdist || '-'}
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-900 font-mono font-bold text-right bg-purple-50/10">
                            {row.hb || '-'}
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-600 font-mono text-right">
                            {row.bbaf || '-'}
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-600 font-mono text-right">
                            {row.bbbr || '-'}
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-900 font-mono font-bold text-right bg-purple-50/10">
                            {row.bb || '-'}
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-600 font-mono text-right">
                            {row.hodiff || '-'}
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-600 font-mono text-right">
                            {row.hodist || '-'}
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-900 font-mono font-bold text-right bg-purple-50/10">
                            {row.ho || '-'}
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-700">
                            {row.conclusion || '-'}
                          </td>
                          <td className="px-3 py-2 text-xs text-gray-700">
                            {row.zonwering || '-'}
                          </td>
                          <td className="px-3 py-2 text-center" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-center">
                              {(() => {
                                const statusFlag = getOverstekFieldFlag(row, 'status');
                                if (statusFlag === 'critical') return <span className="w-3 h-3 rounded-full bg-red-500 border border-red-600 block shadow-xs" title="Critical" />;
                                if (statusFlag === 'moderate') return <span className="w-3 h-3 rounded-full bg-amber-500 border border-amber-600 block shadow-xs" title="Moderate" />;
                                if (statusFlag === 'confirmed') return <span className="w-3 h-3 rounded-full bg-green-500 border border-green-600 block shadow-xs" title="Confirmed" />;
                                return <span className="w-3 h-3 rounded-full bg-gray-200 border border-gray-300 block shadow-xs" title="No Flag" />;
                              })()}
                            </div>
                          </td>
                          <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-center gap-1.5">
                              <button 
                                onClick={() => setEditingOverstekRowIdx(idx)}
                                className="p-1 text-gray-400 hover:text-primary hover:bg-primary/10 rounded transition-colors cursor-pointer"
                                title="Edit"
                              >
                                <Edit3 size={12} />
                              </button>
                              <button 
                                onClick={() => handleCopyOverstekRow(idx)}
                                className="p-1 text-gray-400 hover:text-primary hover:bg-primary/10 rounded transition-colors cursor-pointer"
                                title="Copy row"
                              >
                                <Copy size={12} />
                              </button>
                              <button 
                                onClick={() => handleDeleteOverstekRow(idx)}
                                className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors cursor-pointer"
                                title="Delete row"
                              >
                                <Trash2 size={12} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'library' && (
              <div className="flex flex-col h-full">
                <div className="p-4 border-b border-gray-50 flex items-center justify-between bg-gray-50/10">
                  <div className="flex items-center gap-2">
                    <span className="text-primary font-bold text-xs font-mono">L.</span>
                    <span className="text-xs font-bold text-gray-700 uppercase tracking-tight">Kozijn Library</span>
                  </div>
                  <button 
                    onClick={() => setKozijnenLibrary([...kozijnenLibrary, { id: Date.now().toString(), naam: 'Nieuw Kozijn', width: '0', height: '0', area: '0.00', constructie: 'Onbekend' }])}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-white text-[10px] font-bold hover:bg-primary/90 rounded-sm transition-all shadow-sm"
                  >
                    <Plus size={14} /> Add Kozijn Definition
                  </button>
                </div>
                <div className="p-4 overflow-y-auto">
                  <div className="overflow-hidden border border-gray-100 rounded-sm">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-gray-50 border-b border-gray-100">
                        <tr>
                          <th className="px-4 py-3 text-gray-500 font-bold uppercase tracking-wider">Naam</th>
                          <th className="px-4 py-3 text-gray-500 font-bold uppercase tracking-wider">Width (mm)</th>
                          <th className="px-4 py-3 text-gray-500 font-bold uppercase tracking-wider">Height (mm)</th>
                          <th className="px-4 py-3 text-gray-500 font-bold uppercase tracking-wider text-right">Area (m²)</th>
                          <th className="px-4 py-3 text-gray-500 font-bold uppercase tracking-wider">Constructie</th>
                          <th className="px-4 py-3 text-gray-500 font-bold uppercase tracking-wider text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {kozijnenLibrary.map((kz) => (
                          <tr key={kz.id} className="hover:bg-gray-50/50 transition-colors">
                            <td className="px-4 py-3 min-w-[200px]">
                              <input 
                                className="w-full bg-transparent border-none focus:ring-0 font-bold text-gray-900 p-0"
                                value={kz.naam || ''}
                                onChange={(e) => setKozijnenLibrary(prev => prev.map(item => item.id === kz.id ? { ...item, naam: e.target.value } : item))}
                              />
                            </td>
                            <td className="px-4 py-3">
                              <input 
                                className="w-full bg-transparent border-none focus:ring-0 text-gray-600 p-0"
                                value={kz.width || ''}
                                onChange={(e) => {
                                  const newWidth = e.target.value;
                                  setKozijnenLibrary(prev => prev.map(item => {
                                    if (item.id === kz.id) {
                                      const w = parseFloat(newWidth) || 0;
                                      const h = parseFloat(item.height) || 0;
                                      return { ...item, width: newWidth, area: (w * h).toFixed(2) };
                                    }
                                    return item;
                                  }));
                                }}
                              />
                            </td>
                            <td className="px-4 py-3">
                              <input 
                                className="w-full bg-transparent border-none focus:ring-0 text-gray-600 p-0"
                                value={kz.height || ''}
                                onChange={(e) => {
                                  const newHeight = e.target.value;
                                  setKozijnenLibrary(prev => prev.map(item => {
                                    if (item.id === kz.id) {
                                      const w = parseFloat(item.width) || 0;
                                      const h = parseFloat(newHeight) || 0;
                                      return { ...item, height: newHeight, area: (w * h).toFixed(2) };
                                    }
                                    return item;
                                  }));
                                }}
                              />
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-primary">
                              <input 
                                className="w-full bg-transparent border-none focus:ring-0 text-right p-0"
                                value={kz.area || ''}
                                onChange={(e) => {
                                  const newArea = e.target.value;
                                  setKozijnenLibrary(prev => prev.map(item => item.id === kz.id ? { ...item, area: newArea } : item));
                                }}
                              />
                            </td>
                            <td className="px-4 py-3">
                              <select 
                                className="bg-transparent border-none focus:ring-0 text-gray-600 p-0 appearance-none"
                                value={kz.constructie || ''}
                                onChange={(e) => setKozijnenLibrary(prev => prev.map(item => item.id === kz.id ? { ...item, constructie: e.target.value } : item))}
                              >
                                <option>Kunststof</option>
                                <option>Hout</option>
                                <option>Aluminium</option>
                                <option>Staal</option>
                                <option>Onbekend</option>
                              </select>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button 
                                onClick={() => setKozijnenLibrary(prev => prev.filter(item => item.id !== kz.id))}
                                className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-all"
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Gevel Row Editing Modal */}
      {editingGevelRowIdx !== null && (() => {
        const editingRow = bouwkundigRows[editingGevelRowIdx];
        if (!editingRow) return null;

        const updateField = (field: keyof typeof editingRow, value: any) => {
          setBouwkundigRows(prev => prev.map((r, i) => i === editingGevelRowIdx ? { ...r, [field]: value } : r));
        };

        const handleSave = () => {
          // Commit linked kozijnen changes
          if (onKozijnChange) {
            const currentKozijnen = data.kozijnen || [];
            const updatedKozijnen = currentKozijnen.map(k => {
              const wasLinked = k.gevel === editingRow.gevel;
              const shouldBeLinked = tempKozijnLinks[k.id] !== undefined 
                ? tempKozijnLinks[k.id] 
                : wasLinked;
              
              if (shouldBeLinked) {
                return { ...k, gevel: editingRow.gevel };
              } else if (wasLinked && !shouldBeLinked) {
                return { ...k, gevel: '' };
              }
              return k;
            });
            onKozijnChange(updatedKozijnen);
          }
          setEditingGevelRowIdx(null);
        };

        return (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
            <div className="bg-white rounded-lg shadow-xl max-w-lg w-full border border-gray-100 flex flex-col relative animate-in zoom-in-95 duration-150">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                <div className="flex items-center gap-2 text-primary">
                  <Edit3 size={16} />
                  <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider font-sans">Gevel Vragenlijst</h3>
                </div>
                <button 
                  onClick={() => setEditingGevelRowIdx(null)}
                  className="p-1 hover:bg-gray-200 text-gray-400 hover:text-gray-600 rounded-full transition-colors"
                  title="Sluiten"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 max-h-[80vh] grid grid-cols-2 gap-x-4 gap-y-4">
                {/* 1. Naam (Gevel) */}
                <FieldGroup 
                  label="Naam / Gevel"
                  className="col-span-2 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'gevel')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingGevelRowIdx, 'gevel', flag)}
                >
                  <select
                    className={getBouwkundigInputClass(editingRow, 'gevel', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 bg-white")}
                    value={['Voorgevel', 'Achtergevel', 'Linkergevel', 'Rechtergevel', ''].includes(editingRow.gevel) ? editingRow.gevel : 'Custom'}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val !== 'Custom') {
                        updateField('gevel', val);
                      } else {
                        updateField('gevel', 'Aangepaste Gevel');
                      }
                    }}
                  >
                    <option value="">Kies gevelnaam...</option>
                    <option value="Voorgevel">Voorgevel</option>
                    <option value="Achtergevel">Achtergevel</option>
                    <option value="Linkergevel">Linkergevel</option>
                    <option value="Rechtergevel">Rechtergevel</option>
                    <option value="Custom">Aangepaste (type hieronder)</option>
                  </select>
                  
                  {!['Voorgevel', 'Achtergevel', 'Linkergevel', 'Rechtergevel', ''].includes(editingRow.gevel) && (
                    <input
                      type="text"
                      className={getBouwkundigInputClass(editingRow, 'gevel', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 mt-2")}
                      value={editingRow.gevel}
                      onChange={(e) => updateField('gevel', e.target.value)}
                      placeholder="Type een aangepaste gevelnaam"
                    />
                  )}
                </FieldGroup>

                {/* 2. Constructie */}
                <FieldGroup 
                  label="Constructie"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'constructieId')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingGevelRowIdx, 'constructieId', flag)}
                >
                  <select
                    className={getBouwkundigInputClass(editingRow, 'constructieId', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 bg-white")}
                    value={editingRow.constructieId || ''}
                    onChange={(e) => updateField('constructieId', e.target.value)}
                  >
                    <option value="">Koppel constructie...</option>
                    {constructies.filter(c => c.type === 'Gevel').map(c => (
                      <option key={c.id} value={c.id}>{c.naam}</option>
                    ))}
                  </select>
                </FieldGroup>

                {/* 3. Orientation */}
                <FieldGroup 
                  label="Orientation (Oriëntatie)"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'orientation')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingGevelRowIdx, 'orientation', flag)}
                >
                  <select
                    className={getBouwkundigInputClass(editingRow, 'orientation', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 bg-white")}
                    value={editingRow.orientation || ''}
                    onChange={(e) => updateField('orientation', e.target.value)}
                  >
                    <option value="">Selecteer oriëntatie...</option>
                    <option value="N">N (Noord)</option>
                    <option value="Z">Z (Zuid)</option>
                    <option value="O">O (Oost)</option>
                    <option value="W">W (West)</option>
                    <option value="NO">NO (Noordoost)</option>
                    <option value="ZO">ZO (Zuidoost)</option>
                    <option value="ZW">ZW (Zuidwest)</option>
                    <option value="NW">NW (Noordwest)</option>
                  </select>
                </FieldGroup>

                {/* 4. Oppervlakte */}
                <FieldGroup 
                  label="Oppervlakte (m²)"
                  className="col-span-2 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'oppervlakte')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingGevelRowIdx, 'oppervlakte', flag)}
                >
                  <input
                    type="number"
                    step="0.01"
                    className={getBouwkundigInputClass(editingRow, 'oppervlakte', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800")}
                    value={editingRow.oppervlakte || ''}
                    onChange={(e) => updateField('oppervlakte', e.target.value)}
                    placeholder="Bijv. 15.20"
                  />
                </FieldGroup>

                {/* 5. Kozijn links */}
                <FieldGroup 
                  label="Kozijn Koppelingen"
                  className="col-span-2 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'kozijnIds')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingGevelRowIdx, 'kozijnIds', flag)}
                >
                  <div className="border border-gray-200 rounded p-2 bg-gray-50/50 max-h-36 overflow-y-auto space-y-1.5 w-full">
                    {kozijnen.length === 0 ? (
                      <span className="text-[11px] text-gray-400 italic block py-2 text-center">
                        Er zijn geen kozijnen beschikbaar.
                      </span>
                    ) : (
                      kozijnen.map(k => {
                        const isInitiallyLinked = k.gevel === editingRow.gevel;
                        const isChecked = tempKozijnLinks[k.id] !== undefined ? tempKozijnLinks[k.id] : isInitiallyLinked;
                        return (
                          <label key={k.id} className="flex items-start gap-2 text-xs font-semibold text-gray-700 cursor-pointer hover:bg-white p-1 rounded border border-transparent hover:border-gray-100 transition-colors">
                            <input
                              type="checkbox"
                              className="mt-0.5 rounded text-primary focus:ring-primary border-gray-300 w-3.5 h-3.5"
                              checked={isChecked}
                              onChange={(e) => {
                                setTempKozijnLinks(prev => ({
                                  ...prev,
                                  [k.id]: e.target.checked
                                }));
                              }}
                            />
                            <div className="flex flex-col">
                              <span className="text-gray-900">{k.naam}</span>
                              <span className="text-[10px] text-gray-400">Dimensies: {k.width} mm x {k.height} mm (Area: {k.area} m²)</span>
                            </div>
                          </label>
                        );
                      })
                    )}
                  </div>
                </FieldGroup>

                {/* 6. Foto */}
                <FieldGroup 
                  label="Foto"
                  className="col-span-2 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'photo')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingGevelRowIdx, 'photo', flag)}
                >
                  {(() => {
                    const linkedC = constructies.find(c => c.id === editingRow.constructieId);
                    const photo = linkedC ? linkedC.photoUrl : undefined;
                    return (
                      <div className="flex gap-4 items-center w-full">
                        {photo ? (
                          <div className="relative border border-gray-200 rounded p-1 bg-white shrink-0">
                            <img src={photo} alt="Upload preview" className="w-24 h-16 object-cover rounded-xs" referrerPolicy="no-referrer" />
                            <button
                              type="button"
                              onClick={() => {
                                if (onConstructieChange && linkedC) {
                                  onConstructieChange(constructies.map(c => c.id === linkedC.id ? { ...c, photoUrl: undefined } : c));
                                }
                              }}
                              className="absolute -top-1.5 -right-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full p-0.5 shadow transition-colors"
                              title="Verwijder foto"
                            >
                              <X size={10} />
                            </button>
                          </div>
                        ) : (
                          <div className="flex-1">
                            <input
                              type="file"
                              id="modal-gevel-photo-upload"
                              className="hidden"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file && editingRow.constructieId && onConstructieChange) {
                                  const reader = new FileReader();
                                  reader.onload = (re) => {
                                    const dataUrl = re.target?.result as string;
                                    onConstructieChange(constructies.map(c => c.id === editingRow.constructieId ? { ...c, photoUrl: dataUrl } : c));
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                              disabled={!editingRow.constructieId}
                            />
                            <button
                              type="button"
                              onClick={() => document.getElementById('modal-gevel-photo-upload')?.click()}
                              disabled={!editingRow.constructieId}
                              className={`w-full py-4 border border-dashed rounded-sm flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                                editingRow.constructieId 
                                  ? 'border-gray-200 hover:border-primary hover:bg-primary/5 text-gray-400 hover:text-primary' 
                                  : 'border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed'
                              }`}
                            >
                              <Camera size={16} />
                              <span className="text-[10px] font-bold">
                                {editingRow.constructieId 
                                  ? 'Upload een foto' 
                                  : 'Koppel eerst een constructie om een foto toe te voegen'}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </FieldGroup>
              </div>

              <div className="p-4 border-t border-gray-100 bg-gray-50 flex items-center justify-end gap-2 rounded-b-lg">
                <button
                  type="button"
                  onClick={() => setEditingGevelRowIdx(null)}
                  className="px-4 py-2 hover:bg-gray-100 text-gray-700 text-[10px] font-bold uppercase tracking-wider rounded-sm transition-colors"
                >
                  Sluiten
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-4 py-2 bg-primary hover:bg-primary/95 text-white text-[10px] font-bold uppercase tracking-wider rounded-sm transition-colors shadow-sm"
                >
                  Opslaan
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Vloer Row Editing Modal */}
      {editingVloerRowIdx !== null && (() => {
        const editingRow = bouwkundigRows[editingVloerRowIdx];
        if (!editingRow) return null;

        const updateField = (field: keyof typeof editingRow, value: any) => {
          setBouwkundigRows(prev => prev.map((r, i) => i === editingVloerRowIdx ? { ...r, [field]: value } : r));
        };

        const handleSave = () => {
          setEditingVloerRowIdx(null);
        };

        return (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
            <div className="bg-white rounded-lg shadow-xl max-w-lg w-full border border-gray-100 flex flex-col relative animate-in zoom-in-95 duration-150">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                <div className="flex items-center gap-2 text-primary">
                  <Edit3 size={16} />
                  <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider font-sans">Vloer Vragenlijst</h3>
                </div>
                <button 
                  onClick={() => setEditingVloerRowIdx(null)}
                  className="p-1 hover:bg-gray-200 text-gray-400 hover:text-gray-600 rounded-full transition-colors"
                  title="Sluiten"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 max-h-[80vh] grid grid-cols-2 gap-x-4 gap-y-4">
                {/* 1. Naam */}
                <FieldGroup 
                  label="Naam"
                  className="col-span-2 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'naam')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingVloerRowIdx, 'naam', flag)}
                >
                  <input
                    type="text"
                    className={getBouwkundigInputClass(editingRow, 'naam', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800")}
                    value={editingRow.naam || ''}
                    onChange={(e) => updateField('naam', e.target.value)}
                    placeholder="bijv. Begane Grondvloer"
                  />
                </FieldGroup>

                {/* 2. Invoer (dropdown selection) */}
                <FieldGroup 
                  label="Invoer"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'invoer')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingVloerRowIdx, 'invoer', flag)}
                >
                  <select
                    className={getBouwkundigInputClass(editingRow, 'invoer', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 bg-white")}
                    value={editingRow.invoer || ''}
                    onChange={(e) => updateField('invoer', e.target.value)}
                  >
                    <option value="Archiefonderzoek">Archiefonderzoek</option>
                    <option value="Kwaliteitsverklaring">Kwaliteitsverklaring</option>
                    <option value="Bouwjaar">Bouwjaar</option>
                    <option value="Custom">Aangepaste waarde</option>
                  </select>
                </FieldGroup>

                {/* 3. Constructie linked */}
                <FieldGroup 
                  label="Constructie"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'constructieId')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingVloerRowIdx, 'constructieId', flag)}
                >
                  <select
                    className={getBouwkundigInputClass(editingRow, 'constructieId', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 bg-white")}
                    value={editingRow.constructieId || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateField('constructieId', val);
                      // Prepopulate RC if construction is chosen
                      const matchedC = constructies.find(c => c.id === val);
                      if (matchedC && matchedC.rc) {
                        updateField('rc', matchedC.rc);
                      }
                    }}
                  >
                    <option value="">Koppel constructie...</option>
                    {constructies.filter(c => c.type === 'Vloer').map(c => (
                      <option key={c.id} value={c.id}>{c.naam}</option>
                    ))}
                  </select>
                </FieldGroup>

                {/* 4. Rc value */}
                <FieldGroup 
                  label="Rc waarde (m²K/W)"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'rc')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingVloerRowIdx, 'rc', flag)}
                >
                  <input
                    type="number"
                    step="0.01"
                    className={getBouwkundigInputClass(editingRow, 'rc', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 font-mono")}
                    value={editingRow.rc || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateField('rc', val);
                      // If there is a linked construction, we can optionally synchronize the RC value too!
                      if (editingRow.constructieId && onConstructieChange) {
                        onConstructieChange(constructies.map(c => c.id === editingRow.constructieId ? { ...c, rc: val } : c));
                      }
                    }}
                    placeholder="Bijv. 3.50/5.71"
                  />
                </FieldGroup>

                {/* 5. Vloer isolatie yes/no (stored under gevelIsolatie for backwards compatibility or custom) */}
                <FieldGroup 
                  label="Vloer Isolatie"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'gevelIsolatie')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingVloerRowIdx, 'gevelIsolatie', flag)}
                >
                  <select
                    className={getBouwkundigInputClass(editingRow, 'gevelIsolatie', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 bg-white")}
                    value={editingRow.gevelIsolatie || 'Ja'}
                    onChange={(e) => updateField('gevelIsolatie', e.target.value)}
                  >
                    <option value="Ja">Ja (Geïsoleerd)</option>
                    <option value="Nee">Nee (Niet geïsoleerd)</option>
                  </select>
                </FieldGroup>

                {/* 6. Oppervlakte */}
                <FieldGroup 
                  label="Oppervlakte (m²)"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'oppervlakte')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingVloerRowIdx, 'oppervlakte', flag)}
                >
                  <input
                    type="number"
                    step="0.01"
                    className={getBouwkundigInputClass(editingRow, 'oppervlakte', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 font-mono")}
                    value={editingRow.oppervlakte || ''}
                    onChange={(e) => updateField('oppervlakte', e.target.value)}
                    placeholder="Bijv. 70.20"
                  />
                </FieldGroup>

                {/* 7. Perimeter */}
                <FieldGroup 
                  label="Perimeter (m)"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'perimeter')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingVloerRowIdx, 'perimeter', flag)}
                >
                  <input
                    type="number"
                    step="0.1"
                    className={getBouwkundigInputClass(editingRow, 'perimeter', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 font-mono")}
                    value={editingRow.perimeter || ''}
                    onChange={(e) => updateField('perimeter', e.target.value)}
                    placeholder="Bijv. 32.4"
                  />
                </FieldGroup>

                {/* 8. Foto */}
                <FieldGroup 
                  label="Foto"
                  className="col-span-2 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'photo')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingVloerRowIdx, 'photo', flag)}
                >
                  {(() => {
                    const linkedC = constructies.find(c => c.id === editingRow.constructieId);
                    const photo = linkedC ? linkedC.photoUrl : undefined;
                    return (
                      <div className="flex gap-4 items-center w-full">
                        {photo ? (
                          <div className="relative border border-gray-200 rounded p-1 bg-white shrink-0">
                            <img src={photo} alt="Upload preview" className="w-24 h-16 object-cover rounded-xs" referrerPolicy="no-referrer" />
                            <button
                              type="button"
                              onClick={() => {
                                if (onConstructieChange && linkedC) {
                                  onConstructieChange(constructies.map(c => c.id === linkedC.id ? { ...c, photoUrl: undefined } : c));
                                }
                              }}
                              className="absolute -top-1.5 -right-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full p-0.5 shadow transition-colors"
                              title="Verwijder photo"
                            >
                              <X size={10} />
                            </button>
                          </div>
                        ) : (
                          <div className="flex-1">
                            <input
                              type="file"
                              id="modal-vloer-photo-upload"
                              className="hidden"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file && editingRow.constructieId && onConstructieChange) {
                                  const reader = new FileReader();
                                  reader.onload = (re) => {
                                    const dataUrl = re.target?.result as string;
                                    onConstructieChange(constructies.map(c => c.id === editingRow.constructieId ? { ...c, photoUrl: dataUrl } : c));
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                              disabled={!editingRow.constructieId}
                            />
                            <button
                              type="button"
                              onClick={() => document.getElementById('modal-vloer-photo-upload')?.click()}
                              disabled={!editingRow.constructieId}
                              className={`w-full py-4 border border-dashed rounded-sm flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                                editingRow.constructieId 
                                  ? 'border-gray-200 hover:border-primary hover:bg-primary/5 text-gray-400 hover:text-primary' 
                                  : 'border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed'
                              }`}
                            >
                              <Camera size={16} />
                              <span className="text-[10px] font-bold">
                                {editingRow.constructieId 
                                  ? 'Upload een foto' 
                                  : 'Koppel eerst een constructie om een foto toe te voegen'}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </FieldGroup>
              </div>

              <div className="p-4 border-t border-gray-100 bg-gray-50 flex items-center justify-end gap-2 rounded-b-lg">
                <button
                  type="button"
                  onClick={() => setEditingVloerRowIdx(null)}
                  className="px-4 py-2 hover:bg-gray-100 text-gray-700 text-[10px] font-bold uppercase tracking-wider rounded-sm transition-colors"
                >
                  Sluiten
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-4 py-2 bg-primary hover:bg-primary/95 text-white text-[10px] font-bold uppercase tracking-wider rounded-sm transition-colors shadow-sm"
                >
                  Opslaan
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Dak Row Editing Modal */}
      {editingDakRowIdx !== null && (() => {
        const editingRow = bouwkundigRows[editingDakRowIdx];
        if (!editingRow) return null;

        const updateField = (field: keyof typeof editingRow, value: any) => {
          setBouwkundigRows(prev => prev.map((r, i) => i === editingDakRowIdx ? { ...r, [field]: value } : r));
        };

        const handleSave = () => {
          setEditingDakRowIdx(null);
        };

        return (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
            <div className="bg-white rounded-lg shadow-xl max-w-lg w-full border border-gray-100 flex flex-col relative animate-in zoom-in-95 duration-150">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                <div className="flex items-center gap-2 text-primary">
                  <Edit3 size={16} />
                  <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider font-sans">Dak Vragenlijst</h3>
                </div>
                <button 
                  onClick={() => setEditingDakRowIdx(null)}
                  className="p-1 hover:bg-gray-200 text-gray-400 hover:text-gray-600 rounded-full transition-colors"
                  title="Sluiten"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 max-h-[80vh] grid grid-cols-2 gap-x-4 gap-y-4">
                {/* 1. Naam */}
                <FieldGroup 
                  label="Naam"
                  className="col-span-2 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'naam')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingDakRowIdx, 'naam', flag)}
                >
                  <input
                    type="text"
                    className={getBouwkundigInputClass(editingRow, 'naam', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800")}
                    value={editingRow.naam || ''}
                    onChange={(e) => updateField('naam', e.target.value)}
                    placeholder="bijv. Hellend dak achter"
                  />
                </FieldGroup>

                {/* 2. Invoer (dropdown selection) */}
                <FieldGroup 
                  label="Invoer"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'invoer')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingDakRowIdx, 'invoer', flag)}
                >
                  <select
                    className={getBouwkundigInputClass(editingRow, 'invoer', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 bg-white")}
                    value={editingRow.invoer || ''}
                    onChange={(e) => updateField('invoer', e.target.value)}
                  >
                    <option value="Archiefonderzoek">Archiefonderzoek</option>
                    <option value="Kwaliteitsverklaring">Kwaliteitsverklaring</option>
                    <option value="Bouwjaar">Bouwjaar</option>
                    <option value="Custom">Aangepaste waarde</option>
                  </select>
                </FieldGroup>

                {/* 3. Constructie linked */}
                <FieldGroup 
                  label="Constructie"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'constructieId')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingDakRowIdx, 'constructieId', flag)}
                >
                  <select
                    className={getBouwkundigInputClass(editingRow, 'constructieId', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 bg-white")}
                    value={editingRow.constructieId || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateField('constructieId', val);
                      // Prepopulate RC if construction is chosen
                      const matchedC = constructies.find(c => c.id === val);
                      if (matchedC && matchedC.rc) {
                        updateField('rc', matchedC.rc);
                      }
                    }}
                  >
                    <option value="">Koppel constructie...</option>
                    {constructies.filter(c => c.type === 'Dak').map(c => (
                      <option key={c.id} value={c.id}>{c.naam}</option>
                    ))}
                  </select>
                </FieldGroup>

                {/* 4. Rc value */}
                <FieldGroup 
                  label="Rc waarde (m²K/W)"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'rc')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingDakRowIdx, 'rc', flag)}
                >
                  <input
                    type="number"
                    step="0.01"
                    className={getBouwkundigInputClass(editingRow, 'rc', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 font-mono")}
                    value={editingRow.rc || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateField('rc', val);
                      // If there is a linked construction, we can optionally synchronize the RC value too!
                      if (editingRow.constructieId && onConstructieChange) {
                        onConstructieChange(constructies.map(c => c.id === editingRow.constructieId ? { ...c, rc: val } : c));
                      }
                    }}
                    placeholder="Bijv. 2.50"
                  />
                </FieldGroup>

                {/* 5. Dak isolatie yes/no */}
                <FieldGroup 
                  label="Dak Isolatie"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'gevelIsolatie')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingDakRowIdx, 'gevelIsolatie', flag)}
                >
                  <select
                    className={getBouwkundigInputClass(editingRow, 'gevelIsolatie', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 bg-white")}
                    value={editingRow.gevelIsolatie || 'Ja'}
                    onChange={(e) => updateField('gevelIsolatie', e.target.value)}
                  >
                    <option value="Ja">Ja (Geïsoleerd)</option>
                    <option value="Nee">Nee (Niet geïsoleerd)</option>
                  </select>
                </FieldGroup>

                {/* 6. Oppervlakte */}
                <FieldGroup 
                  label="Oppervlakte (m²)"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'oppervlakte')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingDakRowIdx, 'oppervlakte', flag)}
                >
                  <input
                    type="number"
                    step="0.01"
                    className={getBouwkundigInputClass(editingRow, 'oppervlakte', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 font-mono")}
                    value={editingRow.oppervlakte || ''}
                    onChange={(e) => updateField('oppervlakte', e.target.value)}
                    placeholder="Bijv. 45.30"
                  />
                </FieldGroup>

                {/* 7. Perimeter */}
                <FieldGroup 
                  label="Perimeter (m)"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'perimeter')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingDakRowIdx, 'perimeter', flag)}
                >
                  <input
                    type="number"
                    step="0.1"
                    className={getBouwkundigInputClass(editingRow, 'perimeter', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 font-mono")}
                    value={editingRow.perimeter || ''}
                    onChange={(e) => updateField('perimeter', e.target.value)}
                    placeholder="Bijv. 12.5"
                  />
                </FieldGroup>

                {/* 8. Foto */}
                <FieldGroup 
                  label="Foto"
                  className="col-span-2 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getBouwkundigFieldFlag(editingRow, 'photo')}
                  onFlagChange={(flag) => handleBouwkundigFieldFlagChange(editingDakRowIdx, 'photo', flag)}
                >
                  {(() => {
                    const linkedC = constructies.find(c => c.id === editingRow.constructieId);
                    const photo = linkedC ? linkedC.photoUrl : undefined;
                    return (
                      <div className="flex gap-4 items-center w-full">
                        {photo ? (
                          <div className="relative border border-gray-200 rounded p-1 bg-white shrink-0">
                            <img src={photo} alt="Upload preview" className="w-24 h-16 object-cover rounded-xs" referrerPolicy="no-referrer" />
                            <button
                              type="button"
                              onClick={() => {
                                if (onConstructieChange && linkedC) {
                                  onConstructieChange(constructies.map(c => c.id === linkedC.id ? { ...c, photoUrl: undefined } : c));
                                }
                              }}
                              className="absolute -top-1.5 -right-1.5 bg-red-500 hover:bg-red-600 text-white rounded-full p-0.5 shadow transition-colors"
                              title="Verwijder photo"
                            >
                              <X size={10} />
                            </button>
                          </div>
                        ) : (
                          <div className="flex-1">
                            <input
                              type="file"
                              id="modal-dak-photo-upload"
                              className="hidden"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file && editingRow.constructieId && onConstructieChange) {
                                  const reader = new FileReader();
                                  reader.onload = (re) => {
                                    const dataUrl = re.target?.result as string;
                                    onConstructieChange(constructies.map(c => c.id === editingRow.constructieId ? { ...c, photoUrl: dataUrl } : c));
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                              disabled={!editingRow.constructieId}
                            />
                            <button
                              type="button"
                              onClick={() => document.getElementById('modal-dak-photo-upload')?.click()}
                              disabled={!editingRow.constructieId}
                              className={`w-full py-4 border border-dashed rounded-sm flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                                editingRow.constructieId 
                                  ? 'border-gray-200 hover:border-primary hover:bg-primary/5 text-gray-400 hover:text-primary' 
                                  : 'border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed'
                              }`}
                            >
                              <Camera size={16} />
                              <span className="text-[10px] font-bold">
                                {editingRow.constructieId 
                                  ? 'Upload een foto' 
                                  : 'Koppel eerst een constructie om een foto toe te voegen'}
                              </span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </FieldGroup>
              </div>

              <div className="p-4 border-t border-gray-100 bg-gray-50 flex items-center justify-end gap-2 rounded-b-lg">
                <button
                  type="button"
                  onClick={() => setEditingDakRowIdx(null)}
                  className="px-4 py-2 hover:bg-gray-100 text-gray-700 text-[10px] font-bold uppercase tracking-wider rounded-sm transition-colors"
                >
                  Sluiten
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-4 py-2 bg-primary hover:bg-primary/95 text-white text-[10px] font-bold uppercase tracking-wider rounded-sm transition-colors shadow-sm"
                >
                  Opslaan
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Overstek Row Editing Modal */}
      {editingOverstekRowIdx !== null && (() => {
        const editingRow = overstekRows[editingOverstekRowIdx];
        if (!editingRow) return null;

        const updateField = (field: keyof typeof editingRow, value: any) => {
          setOverstekRows(prev => prev.map((r, i) => i === editingOverstekRowIdx ? { ...r, [field]: value } : r));
        };

        const handleSave = () => {
          setEditingOverstekRowIdx(null);
        };

        return (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
            <div className="bg-white rounded-lg shadow-xl max-w-lg w-full border border-gray-100 flex flex-col relative animate-in zoom-in-95 duration-150">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                <div className="flex items-center gap-2 text-primary">
                  <Edit3 size={16} />
                  <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider font-sans">Overstek Vragenlijst</h3>
                </div>
                <button 
                  onClick={() => setEditingOverstekRowIdx(null)}
                  className="p-1 hover:bg-gray-200 text-gray-400 hover:text-gray-600 rounded-full transition-colors cursor-pointer"
                  title="Sluiten"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 max-h-[80vh] grid grid-cols-2 gap-x-4 gap-y-4">
                {/* 1. Gevel */}
                <FieldGroup 
                  label="Select Gevel"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getOverstekFieldFlag(editingRow, 'gevel')}
                  onFlagChange={(flag) => handleOverstekFieldFlagChange(editingOverstekRowIdx, 'gevel', flag)}
                >
                  <select
                    className={getBouwkundigInputClass(editingRow, 'gevel', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 bg-white")}
                    value={editingRow.gevel || ''}
                    onChange={(e) => updateField('gevel', e.target.value)}
                  >
                    <option value="">Select gevel</option>
                    <option value="Voorgevel">Voorgevel</option>
                    <option value="Achtergevel">Achtergevel</option>
                    <option value="Linkergevel">Linkergevel</option>
                    <option value="Rechtergevel">Rechtergevel</option>
                  </select>
                </FieldGroup>

                {/* 2. Kozijn */}
                <FieldGroup 
                  label="Kozijn"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getOverstekFieldFlag(editingRow, 'kozijnId')}
                  onFlagChange={(flag) => handleOverstekFieldFlagChange(editingOverstekRowIdx, 'kozijnId', flag)}
                >
                  <select
                    className={getBouwkundigInputClass(editingRow, 'kozijnId', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 bg-white")}
                    value={editingRow.kozijnId || ''}
                    onChange={(e) => updateField('kozijnId', e.target.value)}
                  >
                    <option value="">Select kozijn</option>
                    {kozijnen.map(k => (
                      <option key={k.id} value={k.id}>{k.naam} ({k.gevel})</option>
                    ))}
                  </select>
                </FieldGroup>

                {/* 3. hb-diff */}
                <FieldGroup 
                  label="hb-diff"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getOverstekFieldFlag(editingRow, 'hbdiff')}
                  onFlagChange={(flag) => handleOverstekFieldFlagChange(editingOverstekRowIdx, 'hbdiff', flag)}
                >
                  <input
                    type="text"
                    className={getBouwkundigInputClass(editingRow, 'hbdiff', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 font-mono text-right")}
                    value={editingRow.hbdiff || ''}
                    onChange={(e) => updateField('hbdiff', e.target.value)}
                  />
                </FieldGroup>

                {/* 4. hb-dist */}
                <FieldGroup 
                  label="hb-dist"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getOverstekFieldFlag(editingRow, 'hbdist')}
                  onFlagChange={(flag) => handleOverstekFieldFlagChange(editingOverstekRowIdx, 'hbdist', flag)}
                >
                  <input
                    type="text"
                    className={getBouwkundigInputClass(editingRow, 'hbdist', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 font-mono text-right")}
                    value={editingRow.hbdist || ''}
                    onChange={(e) => updateField('hbdist', e.target.value)}
                  />
                </FieldGroup>

                {/* 5. hb */}
                <FieldGroup 
                  label="hb"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getOverstekFieldFlag(editingRow, 'hb')}
                  onFlagChange={(flag) => handleOverstekFieldFlagChange(editingOverstekRowIdx, 'hb', flag)}
                >
                  <input
                    type="text"
                    className={getBouwkundigInputClass(editingRow, 'hb', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 font-mono text-right font-bold bg-purple-50/20")}
                    value={editingRow.hb || ''}
                    onChange={(e) => updateField('hb', e.target.value)}
                  />
                </FieldGroup>

                {/* 6. bb-afstand */}
                <FieldGroup 
                  label="bb-afstand"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getOverstekFieldFlag(editingRow, 'bbaf')}
                  onFlagChange={(flag) => handleOverstekFieldFlagChange(editingOverstekRowIdx, 'bbaf', flag)}
                >
                  <input
                    type="text"
                    className={getBouwkundigInputClass(editingRow, 'bbaf', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 font-mono text-right")}
                    value={editingRow.bbaf || ''}
                    onChange={(e) => updateField('bbaf', e.target.value)}
                  />
                </FieldGroup>

                {/* 7. bb-breedte */}
                <FieldGroup 
                  label="bb-breedte"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getOverstekFieldFlag(editingRow, 'bbbr')}
                  onFlagChange={(flag) => handleOverstekFieldFlagChange(editingOverstekRowIdx, 'bbbr', flag)}
                >
                  <input
                    type="text"
                    className={getBouwkundigInputClass(editingRow, 'bbbr', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 font-mono text-right")}
                    value={editingRow.bbbr || ''}
                    onChange={(e) => updateField('bbbr', e.target.value)}
                  />
                </FieldGroup>

                {/* 8. bb */}
                <FieldGroup 
                  label="bb"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getOverstekFieldFlag(editingRow, 'bb')}
                  onFlagChange={(flag) => handleOverstekFieldFlagChange(editingOverstekRowIdx, 'bb', flag)}
                >
                  <input
                    type="text"
                    className={getBouwkundigInputClass(editingRow, 'bb', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 font-mono text-right font-bold bg-purple-50/20")}
                    value={editingRow.bb || ''}
                    onChange={(e) => updateField('bb', e.target.value)}
                  />
                </FieldGroup>

                {/* 9. ho-diff */}
                <FieldGroup 
                  label="ho-diff"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getOverstekFieldFlag(editingRow, 'hodiff')}
                  onFlagChange={(flag) => handleOverstekFieldFlagChange(editingOverstekRowIdx, 'hodiff', flag)}
                >
                  <input
                    type="text"
                    className={getBouwkundigInputClass(editingRow, 'hodiff', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 font-mono text-right")}
                    value={editingRow.hodiff || ''}
                    onChange={(e) => updateField('hodiff', e.target.value)}
                  />
                </FieldGroup>

                {/* 10. ho-dist */}
                <FieldGroup 
                  label="ho-dist"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getOverstekFieldFlag(editingRow, 'hodist')}
                  onFlagChange={(flag) => handleOverstekFieldFlagChange(editingOverstekRowIdx, 'hodist', flag)}
                >
                  <input
                    type="text"
                    className={getBouwkundigInputClass(editingRow, 'hodist', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 font-mono text-right")}
                    value={editingRow.hodist || ''}
                    onChange={(e) => updateField('hodist', e.target.value)}
                  />
                </FieldGroup>

                {/* 11. ho */}
                <FieldGroup 
                  label="ho"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getOverstekFieldFlag(editingRow, 'ho')}
                  onFlagChange={(flag) => handleOverstekFieldFlagChange(editingOverstekRowIdx, 'ho', flag)}
                >
                  <input
                    type="text"
                    className={getBouwkundigInputClass(editingRow, 'ho', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 font-mono text-right font-bold bg-purple-50/20")}
                    value={editingRow.ho || ''}
                    onChange={(e) => updateField('ho', e.target.value)}
                  />
                </FieldGroup>

                {/* 12. conclusion */}
                <FieldGroup 
                  label="Belemmering/Overstek"
                  className="col-span-1 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getOverstekFieldFlag(editingRow, 'conclusion')}
                  onFlagChange={(flag) => handleOverstekFieldFlagChange(editingOverstekRowIdx, 'conclusion', flag)}
                >
                  <select
                    className={getBouwkundigInputClass(editingRow, 'conclusion', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 bg-white")}
                    value={editingRow.conclusion || ''}
                    onChange={(e) => updateField('conclusion', e.target.value)}
                  >
                    <option value="">Select belemmering</option>
                    <option value="Automatisch">Automatisch</option>
                    <option value="Minimale belemmering">Minimale belemmering</option>
                    <option value="Overstek">Overstek</option>
                    <option value="Volledige belemmering">Volledige belemmering</option>
                    <option value="Constante belemmering">Constante belemmering</option>
                    <option value="Zijbelemmering">Zijbelemmering</option>
                    <option value="Overstek + (Zij)belemmering">Overstek + (Zij)belemmering</option>
                  </select>
                </FieldGroup>

                {/* 13. zonwering */}
                <FieldGroup 
                  label="Zonwering"
                  className="col-span-2 !flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getOverstekFieldFlag(editingRow, 'zonwering')}
                  onFlagChange={(flag) => handleOverstekFieldFlagChange(editingOverstekRowIdx, 'zonwering', flag)}
                >
                  <select
                    className={getBouwkundigInputClass(editingRow, 'zonwering', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 bg-white")}
                    value={editingRow.zonwering || ''}
                    onChange={(e) => updateField('zonwering', e.target.value)}
                  >
                    <option value="">Select zonwering</option>
                    <option value="Geen zonwering">Geen zonwering</option>
                    <option value="Vaste zonwering">Vaste zonwering</option>
                    <option value="Uitvalscherm">Uitvalscherm</option>
                    <option value="Knikarmscherm">Knikarmscherm</option>
                    <option value="Screens (buiten)">Screens (buiten)</option>
                    <option value="Jaloezieen">Jaloezieen</option>
                    <option value="Gemetalliseerde weefsels">Gemetalliseerde weefsels</option>
                    <option value="Rolluiken">Rolluiken</option>
                  </select>
                </FieldGroup>
              </div>

              <div className="p-4 border-t border-gray-150 bg-gray-50 flex items-center justify-end gap-2 rounded-b-lg">
                <button
                  type="button"
                  onClick={() => setEditingOverstekRowIdx(null)}
                  className="px-4 py-2 hover:bg-gray-100 text-gray-700 text-[10px] font-bold uppercase tracking-wider rounded-sm transition-colors cursor-pointer"
                >
                  Sluiten
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="px-4 py-2 bg-primary hover:bg-primary/95 text-white text-[10px] font-bold uppercase tracking-wider rounded-sm transition-colors shadow-sm cursor-pointer"
                >
                  Opslaan
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Lightbox / Preview Modal */}
      {selectedPhoto && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-lg overflow-hidden shadow-2xl max-w-2xl w-full border border-gray-100 flex flex-col relative animate-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div className="flex items-center gap-2">
                <Image size={16} className="text-primary animate-pulse" />
                <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">{lightboxTitle || 'Foto Preview'}</h3>
              </div>
              <button 
                onClick={() => setSelectedPhoto(null)}
                className="p-1 hover:bg-gray-200 text-gray-400 hover:text-gray-600 rounded-full transition-colors"
                title="Sluiten"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-6 flex items-center justify-center bg-gray-900 max-h-[75vh]">
              <img 
                src={selectedPhoto} 
                alt="Preview" 
                className="max-w-full max-h-[60vh] object-contain rounded-xs border border-gray-800 shadow animate-in zoom-in-95" 
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="p-4 border-t border-gray-100 bg-gray-50 text-right">
              <button 
                onClick={() => setSelectedPhoto(null)}
                className="px-4 py-1.5 bg-gray-900 hover:bg-gray-800 text-white text-[11px] font-bold uppercase tracking-wider rounded-sm transition-colors"
              >
                Sluiten
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


const SummaryCard = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col">
    <span className="text-[10px] uppercase text-gray-400 font-bold tracking-tight mb-0.5 leading-none">{label}</span>
    <span className="text-[11px] font-bold text-gray-700 truncate">{value}</span>
  </div>
);

const KozijnCard = ({ id, type, dimensions, status, frame, glass, u, g, zonwering, overstek, belemmering }: any) => (
  <div className="bg-white border border-gray-200 rounded-sm p-4 space-y-5 shadow-sm hover:shadow-md transition-all">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <span className="font-bold text-gray-900 text-xs">Kozijn {id} - {type} ({dimensions})</span>
        <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
          status === 'completed' ? 'bg-green-50 text-green-600' : 
          status === 'warning' ? 'bg-amber-50 text-amber-600' : 'bg-gray-100 text-gray-400'
        }`}>
          <span className={`w-1 h-1 rounded-full ${status === 'completed' ? 'bg-green-500' : status === 'warning' ? 'bg-amber-500' : 'bg-gray-400'}`} />
          {status === 'completed' ? 'Complete' : status === 'warning' ? 'In Progress' : 'Not Started'}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <button className="p-1 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded transition-colors shadow-sm border border-transparent hover:border-blue-100"><Edit3 size={12} /></button>
        <button className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors shadow-sm border border-transparent hover:border-red-100"><Trash2 size={12} /></button>
      </div>
    </div>

    <div className="flex gap-6">
      <div className="w-14 h-14 bg-gray-50 border border-gray-100 rounded-sm flex items-center justify-center shrink-0">
        <Square className="text-gray-300" size={32} strokeWidth={1} />
      </div>
      <div className="flex-1 grid grid-cols-6 gap-2">
        <CardInfo label="Type" value={type} />
        <CardInfo label="Kozijn Type" value={frame} />
        <CardInfo label="Glas Type" value={glass} />
        <CardInfo label="U-waarde" value={u} />
        <CardInfo label="g-waarde" value={g} />
        <CardInfo label="Zonwering" value={zonwering} />
      </div>
    </div>

    <div className="grid grid-cols-3 gap-4">
      <VerticalFieldGroup label="Overstek">
        <select className="input-field py-1 text-[11px]" defaultValue={overstek}>
          <option>Geen overstek</option>
          <option>Overstek 600 mm</option>
        </select>
      </VerticalFieldGroup>
      <VerticalFieldGroup label="Belemmering">
        <select className="input-field py-1 text-[11px]" defaultValue={belemmering}>
          <option>Geen belemmering</option>
          <option>Balkonreling</option>
        </select>
      </VerticalFieldGroup>
      <VerticalFieldGroup label="Zonwering">
        <select className="input-field py-1 text-[11px]" defaultValue={zonwering}>
          <option>Geen</option>
          <option>Screens</option>
          <option>Rolluiken</option>
        </select>
      </VerticalFieldGroup>
    </div>
  </div>
);

const CardInfo = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col">
    <span className="text-[9px] text-gray-400 font-bold uppercase tracking-tight leading-none mb-1.5">{label}</span>
    <span className="text-[10px] font-bold text-gray-700 truncate">{value}</span>
  </div>
);

const InfoRow = ({ label, value, success }: { label: string; value: string; success?: boolean }) => (

  <div className="flex justify-between items-center text-xs">
    <span className="text-gray-400 font-medium">{label}</span>
    <span className={`font-bold ${success ? 'text-green-600 flex items-center gap-1' : 'text-gray-700'}`}>
      {value}
      {success && <CheckCircle2 size={12} />}
    </span>
  </div>
);

export default GeometryView;

