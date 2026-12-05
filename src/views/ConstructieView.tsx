import React, { useState } from 'react';
import { CollapsibleSection, FieldGroup } from '../components/UI';
import { InspectionData, ConstructionRow } from '../types';
import { Plus, Check, Circle, AlertTriangle, Trash2, Copy, Image, Camera, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface ConstructionType {
  id: string;
  label: string;
  status: 'todo' | 'warning' | 'completed';
}

interface ConstructieViewProps {
  data: InspectionData;
  onChange: (rows: ConstructionRow[]) => void;
}

const ConstructieView: React.FC<ConstructieViewProps> = ({ data, onChange }) => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'Deur' | 'Raam' | 'Paneel' | 'Gevel' | 'Vloer' | 'Dak'>('Deur');
  const tabs: ('Deur' | 'Raam' | 'Paneel' | 'Gevel' | 'Vloer' | 'Dak')[] = ['Deur', 'Raam', 'Paneel', 'Gevel', 'Vloer', 'Dak'];
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [lightboxTitle, setLightboxTitle] = useState<string>('');
  const [editingRow, setEditingRow] = useState<ConstructionRow | null>(null);

  const getConstructionFieldFlag = (row: ConstructionRow, fieldKey: string): 'critical' | 'moderate' | 'confirmed' | null => {
    try {
      const currentFlagsStr = row.fieldFlags || '{}';
      const parsedFlags = typeof currentFlagsStr === 'string' ? JSON.parse(currentFlagsStr) : currentFlagsStr;
      return parsedFlags[fieldKey] || null;
    } catch (err) {
      return null;
    }
  };

  const handleConstructionFieldFlagChange = (fieldKey: string, flag: 'critical' | 'moderate' | 'confirmed' | null) => {
    if (!editingRow) return;
    try {
      const currentFlagsStr = editingRow.fieldFlags || '{}';
      const parsedFlags = typeof currentFlagsStr === 'string' ? JSON.parse(currentFlagsStr) : currentFlagsStr;
      
      const newFlags = { ...parsedFlags };
      if (flag === null) {
        delete newFlags[fieldKey];
      } else {
        newFlags[fieldKey] = flag;
      }
      
      setEditingRow({
        ...editingRow,
        fieldFlags: JSON.stringify(newFlags)
      });
    } catch (err) {
      console.error('Error updating construction field flags:', err);
    }
  };

  const getConstructionInputClass = (row: ConstructionRow, fieldKey: string, baseClass: string = 'input-field') => {
    const flag = getConstructionFieldFlag(row, fieldKey);
    if (flag === 'critical') return `${baseClass} !border-red-500 focus:!border-red-600 focus:!ring-red-100`;
    if (flag === 'moderate') return `${baseClass} !border-amber-500 focus:!border-amber-600 focus:!ring-amber-100`;
    if (flag === 'confirmed') return `${baseClass} !border-green-500 focus:!border-green-600 focus:!ring-green-100`;
    return baseClass;
  };

  const getTabLabel = (tab: string) => {
    switch (tab) {
      case 'Deur': return t('structural.door');
      case 'Raam': return t('structural.window');
      case 'Paneel': return t('structural.panel');
      case 'Gevel': return t('structural.facade');
      case 'Vloer': return t('structural.floor');
      case 'Dak': return t('structural.roof');
      default: return tab;
    }
  };

  const handleDirectUpload = (rowId: string, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (re) => {
        const dataUrl = re.target?.result as string;
        onChange(constructies.map(r => {
          if (r.id === rowId) {
            return {
              ...r,
              photoUrl: dataUrl,
              photoTag: `[${r.type}] ${r.naam}`
            };
          }
          return r;
        }));
      };
      reader.readAsDataURL(file);
    }
  };
  
  const constructies = data.constructies || [];

  const handleAddRow = () => {
    const newId = `c-${Date.now()}`;
    const newRow: ConstructionRow = { 
      id: newId,
      type: activeTab,
      naam: t('structural.newElementPlaceholder', { type: getTabLabel(activeTab).toLowerCase() }), 
      locatie: 'voorgevel',
      invoer: 'Beslisschema', 
      isolatie: 'Yes', 
      area: '0.00',
      rc: '0.0',
      dakType: activeTab === 'Dak' ? 'Hellend dak' : undefined,
    };
    setEditingRow(newRow);
  };

  const handleSave = (updatedRow: ConstructionRow) => {
    const exists = constructies.some(r => r.id === updatedRow.id);
    if (exists) {
      onChange(constructies.map(r => r.id === updatedRow.id ? updatedRow : r));
    } else {
      onChange([...constructies, updatedRow]);
    }
    setEditingRow(null);
  };

  const handleCopyRow = (idx: number) => {
    const currentRows = constructies.filter(r => r.type === activeTab);
    const rowToCopy = currentRows[idx];
    const newId = `c-${Date.now()}`;
    onChange([...constructies, { ...rowToCopy, id: newId, naam: `${rowToCopy.naam} ${t('structural.copySuffix')}` }]);
  };

  const handleDeleteRow = (idx: number) => {
    const currentRows = constructies.filter(r => r.type === activeTab);
    const rowToDelete = currentRows[idx];
    onChange(constructies.filter(r => r.id !== rowToDelete.id));
  };

  const currentRows = constructies.filter(r => r.type === activeTab);

  return (
    <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-hidden h-full">
      <div className="flex items-center justify-between border-b border-gray-100 pb-2">
        <h1 className="text-sm font-bold text-gray-700 uppercase tracking-tight">
          {t('structural.title')} - {getTabLabel(activeTab)}
        </h1>
        <button 
          onClick={handleAddRow}
          className="flex items-center gap-1 text-[10px] font-bold text-primary hover:bg-primary/5 px-2 py-1 rounded transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus size={12} /> {t('structural.addRow', { type: getTabLabel(activeTab).toLowerCase() })}
        </button>
      </div>

      <div className="flex items-center gap-1 bg-gray-100/50 p-1 rounded-sm w-fit border border-gray-200" id="constructie-tabs-container">
        {tabs.map((tab) => (
          <button
            key={tab}
            id={`tab-${tab.toLowerCase().replace(/\s+/g, '-')}`}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1 text-[10px] font-bold rounded-sm transition-all cursor-pointer ${
              activeTab === tab
                ? 'bg-white text-primary shadow-sm ring-1 ring-gray-200/50'
                : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/30'
            }`}
          >
            {getTabLabel(tab)}
          </button>
        ))}
      </div>

      <div className="flex-1 bg-white border border-gray-200 rounded-sm shadow-sm overflow-hidden flex flex-col" id="constructie-table-container">
        <div className="flex-1 overflow-auto">
          <table className="w-full text-left border-collapse border-spacing-0" id="constructie-matrix-table">
            <thead className="sticky top-0 z-20">
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-3 py-2 text-[10px] font-bold text-gray-700 sticky left-0 bg-gray-50 z-40 min-w-[250px]" id="header-naam">
                  {t('structural.name')}
                </th>
                {activeTab === 'Dak' && (
                  <th className="px-3 py-2 text-[10px] font-bold text-gray-700 sticky left-[250px] bg-gray-50 z-35 min-w-[120px]" id="header-dak-type">
                    {t('structural.type')}
                  </th>
                )}

                <th className="px-3 py-2 text-[10px] font-bold text-gray-700 min-w-[100px]" id="header-invoer">
                  {t('structural.input')}
                </th>
                
                {activeTab === 'Deur' && (
                  <>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 min-w-[100px]">{t('structural.insulationPresent')}</th>
                  </>
                )}

                {activeTab === 'Raam' && (
                  <>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700">{t('structural.frame')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700">{t('structural.glass')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 min-w-[120px]">{t('structural.brandAndType')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 text-center">{t('structural.uNotAdjacent')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 text-center">{t('structural.uAdjacent')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 text-center">{t('structural.gValue')}</th>
                  </>
                )}

                {activeTab === 'Paneel' && (
                  <>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 min-w-[100px]">{t('structural.insulationPresent')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 text-center">{t('structural.thickness')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700">{t('structural.frame')}</th>
                  </>
                )}

                {activeTab === 'Gevel' && (
                  <>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 min-w-[100px]">{t('structural.insulationPresent')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 min-w-[120px]">{t('structural.brandAndType')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 text-center">{t('structural.thickness')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 min-w-[120px]">{t('structural.yearBuilt')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 text-center">{t('structural.orientation')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 text-center">{t('structural.rcValue')}</th>
                  </>
                )}

                {activeTab === 'Vloer' && (
                  <>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 min-w-[100px]">{t('structural.insulationPresent')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 min-w-[120px]">{t('structural.brandAndType')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 text-center">{t('structural.thickness')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 min-w-[120px]">{t('structural.yearBuilt')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 text-center">{t('structural.rcValue')}</th>
                  </>
                )}

                {activeTab === 'Dak' && (
                  <>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 min-w-[100px]">{t('structural.insulationPresent')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 min-w-[120px]">{t('structural.brandAndType')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 text-center">{t('structural.thickness')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 min-w-[120px]">{t('structural.yearBuilt')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 text-center">{t('structural.orientation')}</th>
                    <th className="px-3 py-2 text-[10px] font-bold text-gray-700 text-center">{t('structural.rcValue')}</th>
                  </>
                )}

                {activeTab !== 'Vloer' && activeTab !== 'Dak' && (
                  <th className="px-3 py-2 text-[10px] font-bold text-gray-700 w-20 text-center sticky right-36 bg-gray-50 z-30">{t('structural.uValue')}</th>
                )}
                <th className="px-3 py-2 text-[10px] font-bold text-gray-700 w-20 text-center sticky right-16 bg-gray-50 z-30">{t('structural.photo')}</th>
                <th className="px-3 py-2 text-[10px] font-bold text-gray-700 w-16 text-center sticky right-0 bg-gray-50 z-30">{t('structural.action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {currentRows.map((row, idx) => (
                <tr 
                  key={row.id || idx} 
                  className="hover:bg-primary/5 cursor-pointer group transition-colors select-none"
                  onClick={() => setEditingRow(row)}
                >
                  <td className="px-3 py-2.5 sticky left-0 bg-white z-20 group-hover:bg-primary/5 min-w-[250px] text-[10px] font-bold text-gray-900">
                    {row.naam || '-'}
                  </td>
                  {activeTab === 'Dak' && (
                    <td className="px-3 py-2.5 sticky left-[250px] bg-white z-10 group-hover:bg-primary/5 min-w-[120px] text-[10px] font-bold text-primary">
                      {row.dakType === 'Plat dak' ? t('structural.flatRoof') : t('structural.slopedRoof')}
                    </td>
                  )}

                  <td className="px-3 py-2.5 text-[10px] font-medium text-gray-700">
                    {row.invoer === 'Kwaliteitsverklaring' 
                      ? t('structural.qualityDeclaration') 
                      : (row.invoer === 'Beslisschema' ? t('structural.decisionTree') : (row.invoer || '-'))}
                  </td>
                  
                  {activeTab === 'Deur' && (
                    <td className="px-3 py-2.5 text-center text-[10px] font-bold text-gray-700">
                      {row.isolatie === 'Ja' || row.isolatie === 'Yes' ? t('common.yes') : t('common.no')}
                    </td>
                  )}

                  {activeTab === 'Raam' && (
                    <>
                      <td className="px-3 py-2.5 text-center text-[10px] font-medium text-gray-700">
                        {row.kozijn || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-center text-[10px] font-medium text-gray-700">
                        {row.glas || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-[10px] font-medium text-gray-500 italic">
                        {row.merk || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-center text-[10px] font-medium text-gray-700 font-mono">
                        {row.uNiet || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-center text-[10px] font-medium text-gray-700 font-mono">
                        {row.uGren || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-center text-[10px] font-medium text-gray-700 font-mono">
                        {row.g || '-'}
                      </td>
                    </>
                  )}

                  {activeTab === 'Paneel' && (
                    <>
                      <td className="px-3 py-2.5 text-center text-[10px] font-bold text-gray-700">
                        {row.isolatie === 'Ja' || row.isolatie === 'Yes' ? t('common.yes') : t('common.no')}
                      </td>
                      <td className="px-3 py-2.5 text-center text-[10px] font-medium text-gray-700 font-mono">
                        {row.dikte || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-center text-[10px] font-medium text-gray-700">
                        {row.kozijn || '-'}
                      </td>
                    </>
                  )}

                  {activeTab === 'Gevel' && (
                    <>
                      <td className="px-3 py-2.5 text-center text-[10px] font-bold text-gray-700">
                        {row.isolatie === 'Ja' || row.isolatie === 'Yes' ? t('common.yes') : t('common.no')}
                      </td>
                      <td className="px-3 py-2.5 text-[10px] font-medium text-gray-500 italic">
                        {row.merk || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-center text-[10px] font-medium text-gray-700 font-mono">
                        {row.dikte || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-[10px] font-medium text-gray-500 italic">
                        {row.bouwjaar || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-center text-[10px] font-medium text-gray-700">
                        {row.orientation || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-center text-[10px] font-medium text-gray-700 font-mono">
                        {row.rc || '-'}
                      </td>
                    </>
                  )}

                  {activeTab === 'Vloer' && (
                    <>
                      <td className="px-3 py-2.5 text-center text-[10px] font-bold text-gray-700">
                        {row.isolatie === 'Ja' || row.isolatie === 'Yes' ? t('common.yes') : t('common.no')}
                      </td>
                      <td className="px-3 py-2.5 text-[10px] font-medium text-gray-500 italic">
                        {row.merk || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-center text-[10px] font-medium text-gray-700 font-mono">
                        {row.dikte || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-[10px] font-medium text-gray-500 italic">
                        {row.bouwjaar || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-center text-[10px] font-medium text-gray-700 font-mono">
                        {row.rc || '-'}
                      </td>
                    </>
                  )}

                  {activeTab === 'Dak' && (
                    <>
                      <td className="px-3 py-2.5 text-center text-[10px] font-bold text-gray-700">
                        {row.isolatie === 'Ja' || row.isolatie === 'Yes' ? t('common.yes') : t('common.no')}
                      </td>
                      <td className="px-3 py-2.5 text-[10px] font-medium text-gray-500 italic">
                        {row.merk || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-center text-[10px] font-medium text-gray-700 font-mono">
                        {row.dikte || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-[10px] font-medium text-gray-500 italic">
                        {row.bouwjaar || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-center text-[10px] font-medium text-gray-700">
                        {row.orientation || '-'}
                      </td>
                      <td className="px-3 py-2.5 text-center text-[10px] font-medium text-gray-700 font-mono">
                        {row.rc || '-'}
                      </td>
                    </>
                  )}

                  {/* U-waarde column cell */}
                  {activeTab !== 'Vloer' && activeTab !== 'Dak' && (
                    <td className="px-3 py-2.5 text-center sticky right-36 bg-white z-10 group-hover:bg-primary/5 min-w-[80px] w-20 text-[10px] font-mono font-bold text-primary">
                      {row.uWaarde || '-'}
                    </td>
                  )}
                  {/* Foto column cell */}
                  <td className="px-3 py-2.5 text-center sticky right-16 bg-white z-10 group-hover:bg-primary/5 min-w-[80px] w-20">
                    <div className="flex items-center justify-center">
                      {row.photoUrl ? (
                        <div 
                          className="relative group/pic cursor-pointer" 
                          onClick={(e) => { 
                            e.stopPropagation(); 
                            setSelectedPhoto(row.photoUrl || null); 
                            setLightboxTitle(row.naam); 
                          }}
                        >
                          <img 
                            src={row.photoUrl} 
                            alt={row.naam} 
                            className="w-10 h-8 object-cover rounded shadow-sm hover:scale-105 transition-transform" 
                            referrerPolicy="no-referrer"
                          />
                        </div>
                      ) : (
                        <span className="text-[10px] text-gray-400 font-medium">
                          {t('structural.noPhoto')}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-center sticky right-0 bg-white z-10 group-hover:bg-primary/5" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-center gap-1.5">
                      <button 
                        onClick={() => handleCopyRow(idx)}
                        className="p-1 text-gray-400 hover:text-primary hover:bg-primary/10 rounded transition-colors inline-flex items-center justify-center cursor-pointer font-bold"
                        title="Copy row"
                      >
                        <Copy size={12} />
                      </button>
                      <button 
                        onClick={() => handleDeleteRow(idx)}
                        className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-55 rounded transition-colors inline-flex items-center justify-center cursor-pointer font-bold"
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

      {/* Detail Popup Modal (New edit/add screen) */}
      {editingRow && (
        <div 
          className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setEditingRow(null);
            }
          }}
        >
          <div 
            className="bg-white rounded-lg shadow-xl max-w-md w-full border border-gray-100 flex flex-col overflow-hidden animate-in zoom-in-95 duration-200" 
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-primary/10 flex items-center justify-center text-primary">
                  <span className="text-[10px] font-bold uppercase">{editingRow.type[0]}</span>
                </div>
                <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                  {constructies.some(r => r.id === editingRow.id) 
                    ? t('structural.editTitle', { type: getTabLabel(editingRow.type) }) 
                    : t('structural.newTitle', { type: getTabLabel(editingRow.type) })}
                </h3>
              </div>
              <button 
                onClick={() => setEditingRow(null)}
                className="p-1 hover:bg-gray-200 text-gray-400 hover:text-gray-600 rounded-full transition-colors cursor-pointer"
              >
                <X size={14} />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              
              {/* Naam */}
              <FieldGroup 
                label={t('structural.name')}
                className="!flex !flex-col !items-start !gap-1.5 w-full"
                flagValue={getConstructionFieldFlag(editingRow, 'naam')}
                onFlagChange={(flag) => handleConstructionFieldFlagChange('naam', flag)}
              >
                <input
                  type="text"
                  className={getConstructionInputClass(editingRow, 'naam', "w-full border border-gray-200 rounded px-2.5 py-1.5 text-xs text-gray-800 focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all font-semibold")}
                  value={editingRow.naam || ''}
                  onChange={(e) => setEditingRow({ ...editingRow, naam: e.target.value })}
                  placeholder="Bijv. Voordeur, Achterdeur..."
                />
              </FieldGroup>

              {/* Custom type-specific Dak details directly under Naam */}
              {editingRow.type === 'Dak' && (
                <FieldGroup 
                  label={t('structural.type')}
                  className="!flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getConstructionFieldFlag(editingRow, 'dakType')}
                  onFlagChange={(flag) => handleConstructionFieldFlagChange('dakType', flag)}
                >
                  <select
                    className={getConstructionInputClass(editingRow, 'dakType', "w-full border border-gray-200 rounded px-2.5 py-1.5 text-xs text-gray-800 focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all font-semibold bg-white cursor-pointer")}
                    value={editingRow.dakType || 'Hellend dak'}
                    onChange={(e) => setEditingRow({ ...editingRow, dakType: e.target.value })}
                  >
                    <option value="Hellend dak">{t('structural.slopedRoof')}</option>
                    <option value="Plat dak">{t('structural.flatRoof')}</option>
                  </select>
                </FieldGroup>
              )}

              {/* Invoer option dropdown */}
              <FieldGroup 
                label={t('structural.input')}
                className="!flex !flex-col !items-start !gap-1.5 w-full"
                flagValue={getConstructionFieldFlag(editingRow, 'invoer')}
                onFlagChange={(flag) => handleConstructionFieldFlagChange('invoer', flag)}
              >
                <select
                  className={getConstructionInputClass(editingRow, 'invoer', "w-full border border-gray-200 rounded px-2.5 py-1.5 text-xs text-gray-800 focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all font-semibold bg-white cursor-pointer")}
                  value={editingRow.invoer || 'Beslisschema'}
                  onChange={(e) => setEditingRow({ ...editingRow, invoer: e.target.value })}
                >
                  <option value="Beslisschema">{t('structural.decisionTree')}</option>
                  <option value="Kwaliteitsverklaring">{t('structural.qualityDeclaration')}</option>
                </select>
              </FieldGroup>

              {/* Isolatie aanwezig option dropdown */}
              <FieldGroup 
                label={t('structural.insulationPresent')}
                className="!flex !flex-col !items-start !gap-1.5 w-full"
                flagValue={getConstructionFieldFlag(editingRow, 'isolatie')}
                onFlagChange={(flag) => handleConstructionFieldFlagChange('isolatie', flag)}
              >
                <select
                  className={getConstructionInputClass(editingRow, 'isolatie', "w-full border border-gray-200 rounded px-2.5 py-1.5 text-xs text-gray-800 focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all font-semibold bg-white cursor-pointer")}
                  value={editingRow.isolatie === 'Ja' || editingRow.isolatie === 'Yes' ? 'Yes' : 'No'}
                  onChange={(e) => setEditingRow({ ...editingRow, isolatie: e.target.value })}
                >
                  <option value="Yes">{t('common.yes')}</option>
                  <option value="No">{t('common.no')}</option>
                </select>
              </FieldGroup>

              {/* U-waarde */}
              {editingRow.type !== 'Vloer' && editingRow.type !== 'Dak' && (
                <FieldGroup 
                  label={t('structural.uValue')}
                  className="!flex !flex-col !items-start !gap-1.5 w-full"
                  flagValue={getConstructionFieldFlag(editingRow, 'uWaarde')}
                  onFlagChange={(flag) => handleConstructionFieldFlagChange('uWaarde', flag)}
                >
                  <input
                    type="text"
                    className={getConstructionInputClass(editingRow, 'uWaarde', "w-full border border-gray-200 rounded px-2.5 py-1.5 text-xs text-gray-800 focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition-all font-mono font-bold")}
                    value={editingRow.uWaarde || ''}
                    onChange={(e) => setEditingRow({ ...editingRow, uWaarde: e.target.value })}
                    placeholder="e.g. 1.6"
                  />
                </FieldGroup>
              )}

              {/* Extra specifications for tabs outside Deur */}
              {editingRow.type !== 'Deur' && (
                <div className="border-t border-gray-100 pt-3 mt-3 grid grid-cols-2 gap-2.5">
                  {editingRow.rc !== undefined && (
                    <FieldGroup 
                      label={`${t('structural.rcValue')}-waarde`}
                      className="!flex !flex-col !items-start !gap-1.5 w-full"
                      flagValue={getConstructionFieldFlag(editingRow, 'rc')}
                      onFlagChange={(flag) => handleConstructionFieldFlagChange('rc', flag)}
                    >
                      <input
                        type="text"
                        className={getConstructionInputClass(editingRow, 'rc', "w-full border border-gray-200 rounded px-2 py-1 text-xs font-mono")}
                        value={editingRow.rc || ''}
                        onChange={(e) => setEditingRow({ ...editingRow, rc: e.target.value })}
                      />
                    </FieldGroup>
                  )}
                  {editingRow.dikte !== undefined && (
                    <FieldGroup 
                      label={t('structural.thickness')}
                      className="!flex !flex-col !items-start !gap-1.5 w-full"
                      flagValue={getConstructionFieldFlag(editingRow, 'dikte')}
                      onFlagChange={(flag) => handleConstructionFieldFlagChange('dikte', flag)}
                    >
                      <input
                        type="text"
                        className={getConstructionInputClass(editingRow, 'dikte', "w-full border border-gray-200 rounded px-2 py-1 text-xs font-mono")}
                        value={editingRow.dikte || ''}
                        onChange={(e) => setEditingRow({ ...editingRow, dikte: e.target.value })}
                      />
                    </FieldGroup>
                  )}
                  {editingRow.bouwjaar !== undefined && (
                    <FieldGroup 
                      label={t('structural.yearBuilt')}
                      className="!flex !flex-col !items-start !gap-1.5 w-full"
                      flagValue={getConstructionFieldFlag(editingRow, 'bouwjaar')}
                      onFlagChange={(flag) => handleConstructionFieldFlagChange('bouwjaar', flag)}
                    >
                      <input
                        type="text"
                        className={getConstructionInputClass(editingRow, 'bouwjaar', "w-full border border-gray-200 rounded px-2 py-1 text-xs font-mono")}
                        value={editingRow.bouwjaar || ''}
                        onChange={(e) => setEditingRow({ ...editingRow, bouwjaar: e.target.value })}
                      />
                    </FieldGroup>
                  )}
                  {editingRow.orientation !== undefined && (
                    <FieldGroup 
                      label={t('structural.orientation')}
                      className="!flex !flex-col !items-start !gap-1.5 w-full"
                      flagValue={getConstructionFieldFlag(editingRow, 'orientation')}
                      onFlagChange={(flag) => handleConstructionFieldFlagChange('orientation', flag)}
                    >
                      <input
                        type="text"
                        className={getConstructionInputClass(editingRow, 'orientation', "w-full border border-gray-200 rounded px-2 py-1 text-xs")}
                        value={editingRow.orientation || ''}
                        onChange={(e) => setEditingRow({ ...editingRow, orientation: e.target.value })}
                      />
                    </FieldGroup>
                  )}
                  {editingRow.kozijn !== undefined && (
                    <FieldGroup 
                      label={t('structural.frame')}
                      className="!flex !flex-col !items-start !gap-1.5 w-full"
                      flagValue={getConstructionFieldFlag(editingRow, 'kozijn')}
                      onFlagChange={(flag) => handleConstructionFieldFlagChange('kozijn', flag)}
                    >
                      <input
                        type="text"
                        className={getConstructionInputClass(editingRow, 'kozijn', "w-full border border-gray-200 rounded px-2 py-1 text-xs")}
                        value={editingRow.kozijn || ''}
                        onChange={(e) => setEditingRow({ ...editingRow, kozijn: e.target.value })}
                      />
                    </FieldGroup>
                  )}
                  {editingRow.glas !== undefined && (
                    <FieldGroup 
                      label={t('structural.glass')}
                      className="!flex !flex-col !items-start !gap-1.5 w-full"
                      flagValue={getConstructionFieldFlag(editingRow, 'glas')}
                      onFlagChange={(flag) => handleConstructionFieldFlagChange('glas', flag)}
                    >
                      <input
                        type="text"
                        className={getConstructionInputClass(editingRow, 'glas', "w-full border border-gray-200 rounded px-2 py-1 text-xs")}
                        value={editingRow.glas || ''}
                        onChange={(e) => setEditingRow({ ...editingRow, glas: e.target.value })}
                      />
                    </FieldGroup>
                  )}
                  {editingRow.merk !== undefined && (
                    <div className="col-span-2">
                      <FieldGroup 
                        label={t('structural.brandAndType')}
                        className="!flex !flex-col !items-start !gap-1.5 w-full"
                        flagValue={getConstructionFieldFlag(editingRow, 'merk')}
                        onFlagChange={(flag) => handleConstructionFieldFlagChange('merk', flag)}
                      >
                        <input
                          type="text"
                          className={getConstructionInputClass(editingRow, 'merk', "w-full border border-gray-200 rounded px-2 py-1 text-xs")}
                          value={editingRow.merk || ''}
                          onChange={(e) => setEditingRow({ ...editingRow, merk: e.target.value })}
                        />
                      </FieldGroup>
                    </div>
                  )}
                </div>
              )}

              {/* Foto uploaden & preview */}
              <FieldGroup 
                label={t('structural.photo')}
                className="!flex !flex-col !items-start !gap-1.5 w-full"
                flagValue={getConstructionFieldFlag(editingRow, 'photo')}
                onFlagChange={(flag) => handleConstructionFieldFlagChange('photo', flag)}
              >
                {editingRow.photoUrl ? (
                  <div className="relative group/editpic rounded-lg overflow-hidden border border-gray-200 w-full">
                    <img 
                      src={editingRow.photoUrl} 
                      alt={editingRow.naam} 
                      className="w-full h-36 object-cover" 
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity">
                      <button 
                        type="button"
                        onClick={() => setEditingRow({ ...editingRow, photoUrl: undefined, photoTag: undefined })}
                        className="px-2.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                      >
                        {t('structural.removeImage')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="border border-dashed border-gray-300 rounded p-4 flex flex-col items-center justify-center text-center bg-gray-50 hover:bg-gray-100/50 transition-colors w-full">
                    <Camera size={20} className="text-gray-400 mb-1" />
                    <p className="text-[10px] text-gray-500 mb-2 font-medium">
                      {t('structural.selectImageToLink')}
                    </p>
                    <input 
                      type="file" 
                      id="modal-photo-upload" 
                      className="hidden" 
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (re) => {
                            const dataUrl = re.target?.result as string;
                            setEditingRow({
                              ...editingRow,
                              photoUrl: dataUrl,
                              photoTag: `[${editingRow.type}] ${editingRow.naam}`
                            });
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="px-2.5 py-1 bg-white border border-gray-200 hover:border-gray-300 text-gray-700 text-[9px] font-bold uppercase tracking-wider rounded transition-colors cursor-pointer"
                      onClick={() => document.getElementById('modal-photo-upload')?.click()}
                    >
                      {t('structural.linkPhoto')}
                    </button>
                  </div>
                )}
              </FieldGroup>


            </div>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-gray-100 bg-gray-50 flex items-center justify-end gap-2 text-right">
              <button 
                onClick={() => setEditingRow(null)}
                className="px-3.5 py-1.5 bg-white border border-gray-200 hover:bg-gray-100 text-gray-700 text-xs font-bold rounded transition-colors cursor-pointer animate-none"
              >
                {t('common.cancel')}
              </button>
              <button 
                onClick={() => handleSave(editingRow)}
                className="px-3.5 py-1.5 bg-primary hover:bg-[#00838f] text-white text-xs font-bold rounded transition-colors cursor-pointer animate-none"
              >
                {t('common.save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox / Preview Modal */}
      {selectedPhoto && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-lg overflow-hidden shadow-2xl max-w-2xl w-full border border-gray-100 flex flex-col relative animate-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50">
              <div className="flex items-center gap-2">
                <Image size={16} className="text-primary animate-pulse" />
                <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                  {lightboxTitle || t('structural.photoPreview')}
                </h3>
              </div>
              <button 
                onClick={() => setSelectedPhoto(null)}
                className="p-1 hover:bg-gray-200 text-gray-400 hover:text-gray-600 rounded-full transition-colors cursor-pointer"
                title={t('common.close')}
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-6 flex items-center justify-center bg-gray-900 max-h-[75vh]">
              <img 
                src={selectedPhoto} 
                alt="Preview" 
                className="max-w-full max-h-[60vh] object-contain rounded-xs border border-gray-800 shadow" 
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="p-4 border-t border-gray-100 bg-gray-50 text-right">
              <button 
                onClick={() => setSelectedPhoto(null)}
                className="px-4 py-1.5 bg-gray-900 hover:bg-gray-800 text-white text-[11px] font-bold uppercase tracking-wider rounded-sm transition-colors cursor-pointer"
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConstructieView;
