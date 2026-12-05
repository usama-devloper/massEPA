/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { InspectionData, KozijnRow } from '../types';
import { Plus, Trash2, Copy, Info, Edit3, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { FieldGroup } from '../components/UI';

interface KozijnViewProps {
  data: InspectionData;
  onChange: (rows: KozijnRow[]) => void;
}

const KozijnView: React.FC<KozijnViewProps> = ({ data, onChange }) => {
  const { t } = useLanguage();
  const kozijnen = data.kozijnen || [];
  const constructies = data.constructies || [];

  const [editingRow, setEditingRow] = useState<KozijnRow | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);

  const getKozijnFieldFlag = (row: KozijnRow, fieldKey: string): 'critical' | 'moderate' | 'confirmed' | null => {
    try {
      const currentFlagsStr = row.fieldFlags || '{}';
      const parsedFlags = typeof currentFlagsStr === 'string' ? JSON.parse(currentFlagsStr) : currentFlagsStr;
      return parsedFlags[fieldKey] || null;
    } catch (err) {
      return null;
    }
  };

  const getEditingKozijnFieldFlag = (fieldKey: string): 'critical' | 'moderate' | 'confirmed' | null => {
    if (!editingRow) return null;
    try {
      const currentFlagsStr = editingRow.fieldFlags || '{}';
      const parsedFlags = typeof currentFlagsStr === 'string' ? JSON.parse(currentFlagsStr) : currentFlagsStr;
      return parsedFlags[fieldKey] || null;
    } catch {
      return null;
    }
  };

  const handleEditingKozijnFieldFlagChange = (fieldKey: string, flag: 'critical' | 'moderate' | 'confirmed' | null) => {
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
      console.error('Error updating editing kozijn field flags:', err);
    }
  };

  const getEditingKozijnInputClass = (fieldKey: string, baseClass: string = 'input-field') => {
    const flag = getEditingKozijnFieldFlag(fieldKey);
    if (flag === 'critical') return `${baseClass} !border-red-500 focus:!border-red-600 focus:!ring-red-100`;
    if (flag === 'moderate') return `${baseClass} !border-amber-500 focus:!border-amber-600 focus:!ring-amber-100`;
    if (flag === 'confirmed') return `${baseClass} !border-green-500 focus:!border-green-600 focus:!ring-green-100`;
    return baseClass;
  };

  // Filter construction options to only show those relevant for kozijnen (Raam, Deur, Paneel)
  const constructieOptions = constructies.filter(c => ['Raam', 'Deur', 'Paneel'].includes(c.type));

  const handleAddRow = () => {
    const newId = Date.now().toString();
    const newRow: KozijnRow = { 
      id: newId, 
      gevel: 'Voorgevel', 
      naam: '', 
      width: '', 
      height: '', 
      area: '', 
      constructieId: constructieOptions[0]?.id || '' 
    };
    setEditingRow(newRow);
    setEditingIndex(-1);
  };

  const handleEditRow = (idx: number) => {
    setEditingRow({ ...kozijnen[idx] });
    setEditingIndex(idx);
  };

  const handleSave = () => {
    if (!editingRow) return;
    const newRows = [...kozijnen];
    if (editingIndex !== null && editingIndex >= 0) {
      newRows[editingIndex] = editingRow;
    } else {
      newRows.push(editingRow);
    }
    onChange(newRows);
    setEditingRow(null);
    setEditingIndex(null);
  };

  const handleCopyRow = (idx: number) => {
    const newRows = [...kozijnen];
    const copiedRow = { ...newRows[idx], id: Date.now().toString(), naam: `${newRows[idx].naam} (${t('kozijn.kopie')})` };
    newRows.splice(idx + 1, 0, copiedRow);
    onChange(newRows);
  };

  const handleDeleteRow = (idx: number) => {
    onChange(kozijnen.filter((_, i) => i !== idx));
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">{t('kozijn.title')}</h1>
          <p className="text-xs text-gray-500 mt-1">{t('kozijn.subtitle')}</p>
        </div>
        <button 
          onClick={handleAddRow}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-xs font-bold rounded-sm hover:bg-primary/90 transition-colors shadow-sm cursor-pointer"
        >
          <Plus size={14} /> {t('kozijn.newKozijn')}
        </button>
      </div>

      <div className="bg-white border border-gray-200 rounded-sm shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="px-4 py-3 text-[11px] font-bold text-gray-700 uppercase tracking-wider">{t('kozijn.selectGevel')}</th>
                <th className="px-4 py-3 text-[11px] font-bold text-gray-700 uppercase tracking-wider">{t('kozijn.naam')}</th>
                <th className="px-4 py-3 text-[11px] font-bold text-gray-700 uppercase tracking-wider">{t('kozijn.width')}</th>
                <th className="px-4 py-3 text-[11px] font-bold text-gray-700 uppercase tracking-wider">{t('kozijn.height')}</th>
                <th className="px-4 py-3 text-[11px] font-bold text-gray-700 uppercase tracking-wider text-center">{t('kozijn.area')}</th>
                <th className="px-4 py-3 text-[11px] font-bold text-gray-700 uppercase tracking-wider">{t('kozijn.constructie')}</th>
                <th className="px-4 py-3 text-[11px] font-bold text-gray-700 uppercase tracking-wider text-center w-24">Status</th>
                <th className="px-4 py-3 text-[11px] font-bold text-gray-700 uppercase tracking-wider text-center">{t('kozijn.action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {kozijnen.map((row, idx) => (
                <tr key={row.id} className="hover:bg-gray-50/50 transition-colors group cursor-pointer" onClick={() => handleEditRow(idx)}>
                  <td className="px-4 py-3 text-xs font-semibold text-gray-700">
                    {row.gevel}
                  </td>
                  <td className="px-4 py-3 text-xs font-semibold text-gray-700">
                    {row.naam || '-'}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600 font-mono">
                    {row.width || '0'}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600 font-mono">
                    {row.height || '0'}
                  </td>
                  <td className="px-4 py-3 text-center text-xs text-gray-900 font-mono font-bold">
                    {row.area || '0.00'}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-700">
                    {constructies.find(c => c.id === row.constructieId)?.naam || '-'}
                  </td>
                  <td className="px-4 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-center">
                      {(() => {
                        const statusFlag = getKozijnFieldFlag(row, 'status');
                        if (statusFlag === 'critical') return <span className="w-3 h-3 rounded-full bg-red-500 border border-red-600 block shadow-xs" title="Critical" />;
                        if (statusFlag === 'moderate') return <span className="w-3 h-3 rounded-full bg-amber-500 border border-amber-600 block shadow-xs" title="Moderate" />;
                        if (statusFlag === 'confirmed') return <span className="w-3 h-3 rounded-full bg-green-500 border border-green-600 block shadow-xs" title="Confirmed" />;
                        return <span className="w-3 h-3 rounded-full bg-gray-200 border border-gray-300 block shadow-xs" title="No Flag" />;
                      })()}
                    </div>
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-center gap-1.5">
                      <button 
                        onClick={() => handleEditRow(idx)}
                        className="p-1.5 text-gray-400 hover:text-primary hover:bg-primary/10 rounded transition-colors cursor-pointer"
                        title="Edit"
                      >
                        <Edit3 size={13} />
                      </button>
                      <button 
                        onClick={() => handleCopyRow(idx)}
                        className="p-1.5 text-gray-400 hover:text-primary hover:bg-primary/10 rounded transition-colors cursor-pointer"
                        title={t('common.copy')}
                      >
                        <Copy size={13} />
                      </button>
                      <button 
                        onClick={() => handleDeleteRow(idx)}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors cursor-pointer"
                        title={t('common.delete')}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      
      <div className="mt-4 p-4 bg-gray-50 border border-gray-200 rounded-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white rounded-sm border border-gray-200 shadow-xs">
            <Info size={16} className="text-primary" />
          </div>
          <p className="text-[11px] text-gray-600">
            {t('kozijn.infoText')}
          </p>
        </div>
      </div>

      {editingRow && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full border border-gray-100 flex flex-col relative animate-in zoom-in-95 duration-200">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div className="flex items-center gap-2 text-primary">
                <Edit3 size={16} />
                <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider font-sans">
                  {editingIndex !== null && editingIndex >= 0 ? 'Kozijn Aanpassen' : 'Nieuw Kozijn Toevoegen'}
                </h3>
              </div>
              <button 
                onClick={() => setEditingRow(null)}
                className="p-1 hover:bg-gray-200 text-gray-400 hover:text-gray-600 rounded-full transition-colors cursor-pointer"
                title="Sluiten"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 max-h-[75vh]">
              {/* 1. Gevel */}
              <FieldGroup
                label="Gevel"
                className="!flex !flex-col !items-start !gap-1.5 w-full"
                flagValue={getEditingKozijnFieldFlag('gevel')}
                onFlagChange={(flag) => handleEditingKozijnFieldFlagChange('gevel', flag)}
              >
                <select
                  className={getEditingKozijnInputClass('gevel', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 bg-white")}
                  value={editingRow.gevel || ''}
                  onChange={(e) => setEditingRow({ ...editingRow, gevel: e.target.value })}
                >
                  <option value="Voorgevel">{t('kozijn.voorgevel')}</option>
                  <option value="Achtergevel">{t('kozijn.achtergevel')}</option>
                  <option value="Linkergevel">{t('kozijn.linkergevel')}</option>
                  <option value="Rechtergevel">{t('kozijn.rechtergevel')}</option>
                </select>
              </FieldGroup>

              {/* 2. Naam */}
              <FieldGroup
                label="Naam"
                className="!flex !flex-col !items-start !gap-1.5 w-full"
                flagValue={getEditingKozijnFieldFlag('naam')}
                onFlagChange={(flag) => handleEditingKozijnFieldFlagChange('naam', flag)}
              >
                <input
                  type="text"
                  className={getEditingKozijnInputClass('naam', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800")}
                  value={editingRow.naam || ''}
                  onChange={(e) => setEditingRow({ ...editingRow, naam: e.target.value })}
                  placeholder={t('kozijn.namePlaceholder') || 'Kozijn naam'}
                />
              </FieldGroup>

              {/* 3. Width */}
              <FieldGroup
                label="Breedte (m)"
                className="!flex !flex-col !items-start !gap-1.5 w-full"
                flagValue={getEditingKozijnFieldFlag('width')}
                onFlagChange={(flag) => handleEditingKozijnFieldFlagChange('width', flag)}
              >
                <input
                  type="number"
                  step="0.01"
                  className={getEditingKozijnInputClass('width', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800")}
                  value={editingRow.width || ''}
                  onChange={(e) => {
                    const w = parseFloat(e.target.value);
                    const h = parseFloat(editingRow.height);
                    const area = (!isNaN(w) && !isNaN(h)) ? (w * h).toFixed(2) : editingRow.area;
                    setEditingRow({ ...editingRow, width: e.target.value, area });
                  }}
                  placeholder="0.00"
                />
              </FieldGroup>

              {/* 4. Height */}
              <FieldGroup
                label="Hoogte (m)"
                className="!flex !flex-col !items-start !gap-1.5 w-full"
                flagValue={getEditingKozijnFieldFlag('height')}
                onFlagChange={(flag) => handleEditingKozijnFieldFlagChange('height', flag)}
              >
                <input
                  type="number"
                  step="0.01"
                  className={getEditingKozijnInputClass('height', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800")}
                  value={editingRow.height || ''}
                  onChange={(e) => {
                    const w = parseFloat(editingRow.width);
                    const h = parseFloat(e.target.value);
                    const area = (!isNaN(w) && !isNaN(h)) ? (w * h).toFixed(2) : editingRow.area;
                    setEditingRow({ ...editingRow, height: e.target.value, area });
                  }}
                  placeholder="0.00"
                />
              </FieldGroup>

              {/* 5. Area */}
              <FieldGroup
                label="Oppervlakte (m²)"
                className="!flex !flex-col !items-start !gap-1.5 w-full"
                flagValue={getEditingKozijnFieldFlag('area')}
                onFlagChange={(flag) => handleEditingKozijnFieldFlagChange('area', flag)}
              >
                <input
                  type="number"
                  step="0.01"
                  className={getEditingKozijnInputClass('area', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 bg-gray-50")}
                  value={editingRow.area || ''}
                  onChange={(e) => setEditingRow({ ...editingRow, area: e.target.value })}
                  placeholder="0.00"
                />
              </FieldGroup>

              {/* 6. Constructie */}
              <FieldGroup
                label="Constructie"
                className="!flex !flex-col !items-start !gap-1.5 w-full"
                flagValue={getEditingKozijnFieldFlag('constructieId')}
                onFlagChange={(flag) => handleEditingKozijnFieldFlagChange('constructieId', flag)}
              >
                <select
                  className={getEditingKozijnInputClass('constructieId', "w-full border border-gray-200 focus:border-primary focus:ring-1 focus:ring-primary rounded px-3 py-2 text-xs text-gray-800 bg-white")}
                  value={editingRow.constructieId || ''}
                  onChange={(e) => setEditingRow({ ...editingRow, constructieId: e.target.value })}
                >
                  {constructieOptions.map(c => (
                    <option key={c.id} value={c.id}>{c.naam}</option>
                  ))}
                </select>
              </FieldGroup>

              {/* 7. Status Row Flag */}
              <FieldGroup
                label="Status (Vlag)"
                className="!flex !flex-col !items-start !gap-1.5 w-full"
                flagValue={getEditingKozijnFieldFlag('status')}
                onFlagChange={(flag) => handleEditingKozijnFieldFlagChange('status', flag)}
              >
                <span className="text-[10px] text-gray-400 italic">Kritiek (Rood), Matig (Oranje), Bevestigd (Groen)</span>
              </FieldGroup>
            </div>

            <div className="p-4 border-t border-gray-100 bg-gray-50 flex items-center justify-end gap-2 rounded-b-lg">
              <button
                type="button"
                onClick={() => setEditingRow(null)}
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
      )}
    </div>
  );
};

export default KozijnView;
