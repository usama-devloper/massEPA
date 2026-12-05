/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { CollapsibleSection, FieldGroup, AppInputField, AppTextAreaField } from '../../components/ui/BackOfficeUI';
import { InspectionData, ConstructionRow, KozijnRow as BaseKozijnRow } from './backofficeTypes';
import { Plus, Trash2, Copy, Image, Camera, X, ChevronLeft, ChevronRight } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { AppSelect, AppSelectWithOptions } from '../../components/common/AppSelect';
import { PhotoViewerModal } from '../../components/common/PhotoViewerModal';
import { slidesFromUrls } from '../../utils/photoViewer';
import { AppFlagPicker } from '../../components/common/AppFlagPicker';
import { AppModal } from '../../components/common/AppModal';
import { GlobalPhotoSelectorModal } from '../../components/common/GlobalPhotoSelectorModal';
import { KozijnEditModal } from '../../components/common/KozijnEditModal';
import { DataTable } from '../../components/common/DataTable';
import { apiRequest, getPhotoDisplayUrl } from '../../services/api';
import { uploadPhotoToAPI } from '../../utils/photoApiSync';

// Extend the imported KozijnRow type to safely include custom dynamic properties
interface KozijnRow extends BaseKozijnRow {
  photos?: string[];
  photoUrl?: string;
}

const stripMm = (val: string | undefined) => (val || '').replace(/\s*mm$/i, '').trim();

const LocalSelect: React.FC<any> = (props) => {
  return <AppSelectWithOptions {...props} placeholder={undefined} />;
};

interface ConstructieViewProps {
  data: InspectionData;
  onChange: (rows: ConstructionRow[]) => void;
  allowedTypes?: ('Deur' | 'Raam' | 'Paneel' | 'Gevel' | 'Vloer' | 'Dak')[];
  title?: string;
}

const ConstructieView: React.FC<ConstructieViewProps> = ({ data, onChange, allowedTypes, title }) => {
  const { t, locale } = useLanguage();
  const tabs = allowedTypes || ['Deur', 'Raam', 'Paneel', 'Gevel', 'Vloer', 'Dak'];
  const [activeTab, setActiveTab] = useState<'Deur' | 'Raam' | 'Paneel' | 'Gevel' | 'Vloer' | 'Dak'>(() => {
    const saved = localStorage.getItem('constructie_active_tab');
    if (saved && (tabs as string[]).includes(saved)) {
      return saved as any;
    }
    return tabs[0];
  });
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [lightboxTitle, setLightboxTitle] = useState<string>('');
  const [lightboxPhotos, setLightboxPhotos] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number>(0);
  const [globalPhotoModalOpen, setGlobalPhotoModalOpen] = useState(false);
  const [globalUploadContext, setGlobalUploadContext] = useState<{ id: string, source: 'table' | 'modal' | 'editingRow', category?: string } | null>(null);
  const globalFileInputRef = useRef<HTMLInputElement>(null);
  const [editingRow, setEditingRow] = useState<ConstructionRow | null>(null);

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

  const openLightbox = (photos: string[], index: number, title: string) => {
    setLightboxPhotos(photos);
    setLightboxIndex(index);
    setSelectedPhoto(photos[index]);
    setLightboxTitle(title);
  };

  const allConstructies = data.constructies || [];
  const constructies = allConstructies.filter(c => tabs.includes(c.type));

  // Sync flags to localStorage for dashboard compatibility
  useEffect(() => {
    try {
      const constructieFlags: Record<string, string> = {};
      data.constructies?.forEach(c => {
        if (c.field_flags) {
          constructieFlags[c.id] = c.field_flags;
        }
      });
      localStorage.setItem(`constructie_flags_${data.clientId || 'default'}`, JSON.stringify(constructieFlags));
    } catch (e) {
      console.error(e);
    }
  }, [data.constructies, data.clientId]);

  useEffect(() => {
    localStorage.setItem('constructie_active_tab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    const saved = localStorage.getItem('constructie_active_tab');
    if (saved && (tabs as string[]).includes(saved)) {
      setActiveTab(saved as any);
    } else {
      setActiveTab(tabs[0]);
    }
  }, [allowedTypes]);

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
      dakType: activeTab === 'Dak' ? 'Hellend dak' : undefined,
    };

    // Pre-populate default values
    if (activeTab === 'Deur' || activeTab === 'Raam' || activeTab === 'Paneel') {
      newRow.uWaarde = getCalculatedUValue(newRow);
    } else {
      newRow.rc = getCalculatedRcValue(newRow);
    }

    setEditingRow(newRow);
  };

  const getCalculatedUValue = (row: ConstructionRow) => {
    if (row.type === 'Deur') {
      if (row.glas?.includes('super')) return '1.00';
      if (row.glas?.includes('geïsoleerd')) return '2.00';
      return '3.40';
    }
    if (row.type === 'Paneel') {
      if (row.isolatie === 'Nee') return '3.40';
      if (row.isolatie === 'Onbekend') return '2.00';
      return '1.20';
    }
    const glassVal = parseFloat(row.uGren) || 2.0;
    let frameU = 2.4;
    if (row.kozijn === 'Hout') frameU = 1.8;
    else if (row.kozijn === 'Kunststof') frameU = 1.5;
    else if (row.kozijn?.includes('niet thermisch')) frameU = 3.8;
    return ((glassVal + frameU) / 2).toFixed(2);
  };

  const getCalculatedRcValue = (row: ConstructionRow) => {
    if (row.isolatie === 'Nee') return '0.24';
    if (row.isolatie === 'Onbekend') return '0.40';
    const d = parseInt(stripMm(row.dikte), 10) || 0;
    if (d === 0) return '2.50';
    const lambda = 0.035;
    const rInsulation = (d / 1000) / lambda;
    return (rInsulation + 0.24).toFixed(2);
  };

  const handleSave = (updatedRow: ConstructionRow) => {
    let finalRow = { ...updatedRow };
    if (!finalRow.rc && (!finalRow.invoer || finalRow.invoer === 'Beslisschema')) {
      finalRow.rc = getCalculatedRcValue(finalRow);
    }
    if (!finalRow.uWaarde && (finalRow.type === 'Deur' || finalRow.type === 'Raam' || finalRow.type === 'Paneel')) {
      if (!finalRow.invoer || finalRow.invoer === 'Beslisschema') {
        finalRow.uWaarde = getCalculatedUValue(finalRow);
      }
    }
    const targetId = String(finalRow.id || '').trim();
    const exists = allConstructies.some(r => String(r.id || '').trim() === targetId);
    let nextConstructies: ConstructionRow[];
    if (exists && targetId) {
      nextConstructies = allConstructies.map(r => String(r.id || '').trim() === targetId ? finalRow : r);
    } else {
      nextConstructies = [...allConstructies, finalRow];
    }
    onChange(nextConstructies);
    setEditingRow(null);
  };

  const getUniqueCopyName = (originalName: string, existingNames: string[], suffixFormat?: string) => {
    if (!originalName) return '';
    const regex = new RegExp(`(.*)(?:\\s*(?:-|\\()\\s*(?:Kopie|Copy|kopie|copy)\\)?)\\s*(?:\\((\\d+)\\))?$`, 'i');

    let baseName = originalName;
    const match = originalName.match(regex);
    if (match) {
      baseName = match[1].trim().replace(/\s*\(\s*\)?$/, '').trim();
    }

    const defaultSuffix = ` ${t('structural.copySuffix') || 'Kopie'}`;
    const suffixBase = suffixFormat !== undefined ? suffixFormat : defaultSuffix;

    let index = 1;
    let nextName = `${baseName}${suffixBase}`;
    if (existingNames.includes(nextName)) {
      while (existingNames.includes(nextName)) {
        index++;
        nextName = `${baseName}${suffixBase} (${index})`;
      }
    }
    return nextName;
  };

  const handleCopyRow = (idx: number) => {
    const currentRows = constructies.filter(r => r.type === activeTab);
    const rowToCopy = currentRows[idx];
    const newId = `c-${Date.now()}`;
    const uniqueName = getUniqueCopyName(rowToCopy.naam, allConstructies.map(c => c.naam));
    onChange([...allConstructies, { ...rowToCopy, id: newId, naam: uniqueName }]);
  };

  const handleDeleteRow = (idx: number) => {
    const currentRows = constructies.filter(r => r.type === activeTab);
    const rowToDelete = currentRows[idx];
    onChange(allConstructies.filter(r => r.id !== rowToDelete.id));
  };

  const handleUpdateFlag = (row: ConstructionRow, val: 'red' | 'yellow' | 'green' | undefined) => {
    onChange(allConstructies.map(r => r.id === row.id ? { ...r, field_flags: val } : r));
  };

  const renderInsulationValue = (val?: string) => {
    if (!val) return '-';
    if (val === 'Ja' || val === 'Yes') return t('general.options.ja') || 'Ja';
    if (val === 'Onbekend' || val === 'Unknown') return t('general.options.onbekend') || 'Onbekend';
    if (val === 'Nee' || val === 'No') return t('general.options.nee') || 'Nee';
    return val;
  };

  const currentRows = constructies.filter(r => r.type === activeTab);

  return (
    <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-hidden h-full max-w-7xl">
      <div className="pb-2 flex items-center justify-between shrink-0">
        <h1 className="text-3xl font-black text-on-background tracking-tight">
          {title || t('structural.title')}
        </h1>
      </div>

      {tabs.length > 1 && (
        <div className="flex items-center gap-1 bg-gray-100 p-1.5 rounded-2xl w-full sm:w-fit overflow-x-auto flex-nowrap scrollbar-none border border-outline-variant/5">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer shrink-0 ${activeTab === tab
                ? 'bg-primary/10 text-primary font-black shadow-sm'
                : 'text-on-surface-variant/60 hover:bg-gray-250'
                }`}
            >
              {getTabLabel(tab)}
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 bg-white border border-outline-variant/10 rounded-2xl shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 border-b border-outline-variant/10 flex items-center justify-between bg-gray-50 shrink-0">
          <div className="flex items-center gap-2"></div>
          <button
            type="button"
            onClick={handleAddRow}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-primary hover:bg-primary-dark text-white text-[10px] font-black rounded-xl transition-all shadow-sm cursor-pointer uppercase tracking-wider"
          >
            <Plus size={14} /> {t('structural.newTitle', { type: getTabLabel(activeTab) })}
          </button>
        </div>
        <div className="flex-1 overflow-auto">
          <table className="w-full min-w-[1000px] text-left border-collapse border-spacing-0">
            <thead className="sticky top-0 z-20">
              <tr className="bg-gray-50 border-b border-outline-variant/10">
                <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 bg-gray-50 uppercase tracking-wider">{t('structural.name')}</th>
                {activeTab === 'Dak' && (
                  <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 bg-gray-50 uppercase tracking-wider">{t('structural.type')}</th>
                )}

                <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.input')}</th>

                {activeTab === 'Deur' && (
                  <>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.insulationPresent')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.brandAndType')}</th>
                  </>
                )}

                {activeTab === 'Raam' && (
                  <>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.frame')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.glass')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.brandAndType')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 text-center uppercase tracking-wider">{t('structural.uNotAdjacent')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 text-center uppercase tracking-wider">{t('structural.uAdjacent')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 text-center uppercase tracking-wider">{t('structural.gValue')}</th>
                  </>
                )}

                {activeTab === 'Paneel' && (
                  <>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.insulationPresent')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.brandAndType')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 text-center uppercase tracking-wider">Thickness (mm)</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.frame')}</th>
                  </>
                )}

                {activeTab === 'Gevel' && (
                  <>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.insulationPresent')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.brandAndType')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 text-center uppercase tracking-wider">Thickness (mm)</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.yearBuilt')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 text-center uppercase tracking-wider">{t('structural.rcValue')}</th>
                  </>
                )}

                {activeTab === 'Vloer' && (
                  <>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.insulationPresent')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.brandAndType')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 text-center uppercase tracking-wider">Thickness (mm)</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.yearBuilt')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 text-center uppercase tracking-wider">{t('structural.rcValue')}</th>
                  </>
                )}

                {activeTab === 'Dak' && (
                  <>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.insulationPresent')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.brandAndType')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 text-center uppercase tracking-wider">Thickness (mm)</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 uppercase tracking-wider">{t('structural.yearBuilt')}</th>
                    <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 text-center uppercase tracking-wider">{t('structural.rcValue')}</th>
                  </>
                )}

                {(activeTab === 'Deur' || activeTab === 'Raam' || activeTab === 'Paneel') && (
                  <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 w-20 text-center bg-gray-50 uppercase tracking-wider">{t('structural.uValue')}</th>
                )}
                <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 w-20 text-center bg-gray-50 uppercase tracking-wider">{t('structural.photo')}</th>
                <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 w-16 text-center bg-gray-50 uppercase tracking-wider">{t('structural.action')}</th>
                <th className="px-4 py-3 text-[10px] font-black text-on-surface-variant/60 w-24 text-center bg-gray-50 uppercase tracking-wider">{t('structural.flagStatus')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/5">
              {currentRows.map((row, idx) => (
                <tr
                  key={row.id || idx}
                  className="hover:bg-primary/5 cursor-pointer group transition-colors select-none text-xs"
                  onClick={() => setEditingRow({
                    ...row,
                    dikte: row.dikte ? stripMm(row.dikte) : row.dikte,
                  })}
                >
                  <td className="px-4 py-3.5 bg-white group-hover:bg-primary/5 text-on-surface-variant/80">
                    {row.naam || '-'}
                  </td>
                  {activeTab === 'Dak' && (
                    <td className="px-4 py-3.5 bg-white group-hover:bg-primary/5 font-semibold text-on-surface-variant">
                      {row.dakType === 'Plat dak' ? t('structural.flatRoof') : t('structural.slopedRoof')}
                    </td>
                  )}

                  <td className="px-4 py-3.5 font-semibold text-on-surface-variant">
                    {row.invoer === 'Kwaliteitsverklaring'
                      ? t('structural.qualityDeclaration')
                      : (row.invoer === 'Beslisschema' ? t('structural.decisionTree') : (row.invoer || '-'))}
                  </td>

                  {activeTab === 'Deur' && (
                    <>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant">
                        {renderInsulationValue(row.isolatie)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant/60 italic">
                        {row.merk || '-'}
                      </td>
                    </>
                  )}

                  {activeTab === 'Raam' && (
                    <>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant">{row.kozijn || '-'}</td>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant">{row.glas || '-'}</td>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant/60 italic">
                        {row.merk || '-'}
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-on-surface-variant font-mono">{row.uNiet || '-'}</td>
                      <td className="px-4 py-3.5 text-center font-semibold text-on-surface-variant font-mono">{row.uGren || '-'}</td>
                      <td className="px-4 py-3.5 text-center font-semibold text-on-surface-variant font-mono">{row.g || '-'}</td>
                    </>
                  )}

                  {activeTab === 'Paneel' && (
                    <>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant">
                        {renderInsulationValue(row.isolatie)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant/60 italic">
                        {row.merk || '-'}
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-on-surface-variant font-mono">{row.dikte || '-'}</td>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant">{row.kozijn || '-'}</td>
                    </>
                  )}

                  {activeTab === 'Gevel' && (
                    <>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant">
                        {renderInsulationValue(row.isolatie)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant/60 italic">
                        {row.merk || '-'}
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-on-surface-variant font-mono">{row.dikte || '-'}</td>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant/60 italic">{row.bouwjaar || '-'}</td>
                      <td className="px-4 py-3.5 text-center font-semibold text-on-surface-variant font-mono">{row.rc || (row.invoer !== 'Kwaliteitsverklaring' ? getCalculatedRcValue(row) : '-')}</td>
                    </>
                  )}

                  {activeTab === 'Vloer' && (
                    <>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant">
                        {renderInsulationValue(row.isolatie)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant/60 italic">
                        {row.merk || '-'}
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-on-surface-variant font-mono">{row.dikte || '-'}</td>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant/60 italic">{row.bouwjaar || '-'}</td>
                      <td className="px-4 py-3.5 text-center font-semibold text-on-surface-variant font-mono">{row.rc || (row.invoer !== 'Kwaliteitsverklaring' ? getCalculatedRcValue(row) : '-')}</td>
                    </>
                  )}

                  {activeTab === 'Dak' && (
                    <>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant">
                        {renderInsulationValue(row.isolatie)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant/60 italic">
                        {row.merk || '-'}
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-on-surface-variant font-mono">{row.dikte || '-'}</td>
                      <td className="px-4 py-3.5 font-semibold text-on-surface-variant/60 italic">{row.bouwjaar || '-'}</td>
                      <td className="px-4 py-3.5 text-center font-semibold text-on-surface-variant font-mono">{row.rc || (row.invoer !== 'Kwaliteitsverklaring' ? getCalculatedRcValue(row) : '-')}</td>
                    </>
                  )}

                  {(activeTab === 'Deur' || activeTab === 'Raam' || activeTab === 'Paneel') && (
                    <td className="px-4 py-3.5 text-center bg-white group-hover:bg-primary/5 min-w-[80px] w-20 font-mono font-semibold text-primary">
                      {row.uWaarde || '-'}
                    </td>
                  )}

                  <td className="px-4 py-3.5 text-center bg-white group-hover:bg-primary/5 min-w-[80px] w-20">
                    <div className="flex items-center justify-center">
                      {(() => {
                        const allPhotos = [
                          ...(row.photos || []),
                          ...(row.photoUrl ? [row.photoUrl] : [])
                        ].filter((p, i, arr) => arr.indexOf(p) === i);
                        if (allPhotos.length > 0) {
                          return (
                            <div
                              className="relative group/pic cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation();
                                openLightbox(allPhotos, 0, row.naam);
                              }}
                            >
                              <img
                                src={allPhotos[0]}
                                alt={row.naam}
                                className="w-10 h-8 object-cover rounded-md shadow-sm hover:scale-105 transition-transform"
                                referrerPolicy="no-referrer"
                              />
                              {allPhotos.length > 1 && (
                                <span className="absolute -top-1.5 -right-1.5 bg-primary text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center leading-none">
                                  {allPhotos.length}
                                </span>
                              )}
                            </div>
                          );
                        }
                        return (
                          <span className="text-[10px] text-on-surface-variant/40 font-bold uppercase tracking-wider">
                            {t('structural.noPhoto')}
                          </span>
                        );
                      })()}
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-center bg-white group-hover:bg-primary/5" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyRow(idx)}
                        className="p-1.5 text-on-surface-variant/40 hover:text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer"
                        title="Copy row"
                      >
                        <Copy size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(idx)}
                        className="p-1.5 text-on-surface-variant/40 hover:text-red-500 hover:bg-red-55 rounded-lg transition-colors cursor-pointer"
                        title="Delete row"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>

                  <td className="px-4 py-3.5 text-center bg-white group-hover:bg-primary/5 min-w-[96px] w-24" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-center w-full">
                      <AppFlagPicker
                        value={row.field_flags}
                        onChange={(val) => handleUpdateFlag(row, val)}
                        size="sm"
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Popup Modal */}


      <AppModal
        isOpen={editingRow !== null}
        onClose={() => setEditingRow(null)}
        onSave={() => handleSave(editingRow)}
        title={editingRow ? (constructies.some(r => r.id === editingRow.id)
          ? t('structural.editTitle', { type: getTabLabel(editingRow.type) })
          : t('structural.newTitle', { type: getTabLabel(editingRow.type) })) : ''}
        saveLabel={t('common.save')}
        cancelLabel={t('common.cancel')}
      >
        {editingRow && (
          <div className="space-y-4">
            {/* Naam */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">{t('structural.name')}</label>
              <AppInputField
                type="text"
                value={editingRow.naam || ''}
                onChange={(e) => setEditingRow({ ...editingRow, naam: e.target.value })}
                placeholder="Bijv. Voordeur, Achterdeur..."
              />
            </div>

            {/* Custom type-specific Dak details directly under Naam */}
            {editingRow.type === 'Dak' && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">{t('structural.type')}</label>
                <LocalSelect
                  value={editingRow.dakType || 'Hellend dak'}
                  onChange={(e: any) => setEditingRow({ ...editingRow, dakType: e.target.value })}
                >
                  <option value="Hellend dak">Hellend dak</option>
                  <option value="Plat dak">Plat dak</option>
                </LocalSelect>
              </div>
            )}

            {/* Invoer option dropdown */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">{t('structural.input')}</label>
              <LocalSelect
                value={editingRow.invoer || 'Beslisschema'}
                onChange={(e: any) => setEditingRow({ ...editingRow, invoer: e.target.value })}
              >
                <option value="Beslisschema">{t('structural.decisionTree')}</option>
                <option value="Kwaliteitsverklaring">{t('structural.qualityDeclaration')}</option>
              </LocalSelect>
            </div>

            {/* Merk & type */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">{t('structural.brandAndType')}</label>
              <AppInputField
                type="text"
                value={editingRow.merk || ''}
                onChange={(e) => setEditingRow({ ...editingRow, merk: e.target.value })}
                placeholder="Voer merk & type in..."
              />
            </div>

            {/* Kozijn type choice dropdown for Raam directly under Type */}
            {(editingRow.type === 'Raam' || editingRow.type === 'Paneel') && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">frameType</label>
                <LocalSelect
                  value={editingRow.kozijn || 'Hout'}
                  onChange={(e: any) => setEditingRow({ ...editingRow, kozijn: e.target.value })}
                >
                  <option value="Hout">Hout</option>
                  <option value="Kunststof">Kunststof</option>
                  <option value="Metaal thermisch onderbroken">Metaal thermisch onderbroken</option>
                  <option value="Metaal niet thermisch onderbroken">Metaal niet thermisch onderbroken</option>
                </LocalSelect>
              </div>
            )}

            {/* Custom Type choice dropdown for Raam directly under Kozijn */}
            {editingRow.type === 'Raam' && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">glassType</label>
                <LocalSelect
                  value={editingRow.glas || 'Enkel glas'}
                  onChange={(e: any) => setEditingRow({ ...editingRow, glas: e.target.value })}
                >
                  <option value="Enkel glas">Enkel glas (U = 5.20, g = 0.85)</option>
                  <option value="Dubbel glas">Dubbel glas (U = 3.00, g = 0.75)</option>
                  <option value="HR glas">HR glas (U = 2.00, g = 0.70)</option>
                  <option value="HR+ glas">HR+ glas (U = 1.60, g = 0.65)</option>
                  <option value="HR++ glas">HR++ glas (U = 1.20, g = 0.60)</option>
                  <option value="Triple (HR+++) glas">Triple (HR+++) glas (U = 0.80, g = 0.50)</option>
                </LocalSelect>
              </div>
            )}

            {/* Custom Raam specific properties directly under Glas choice */}
            {editingRow.type === 'Raam' && (
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[9px] font-bold uppercase text-on-surface-variant/50 mb-1">{t('structural.uNotAdjacent')}</label>
                  <AppInputField
                    type="text"
                    className="py-1.5 text-xs font-mono font-bold"
                    value={editingRow.uNiet || ''}
                    onChange={(e) => setEditingRow({ ...editingRow, uNiet: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold uppercase text-on-surface-variant/50 mb-1">{t('structural.uAdjacent')}</label>
                  <AppInputField
                    type="text"
                    className="py-1.5 text-xs font-mono font-bold"
                    value={editingRow.uGren || ''}
                    onChange={(e) => setEditingRow({ ...editingRow, uGren: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[9px] font-bold uppercase text-on-surface-variant/50 mb-1">{t('structural.gValue')}</label>
                  <AppInputField
                    type="text"
                    className="py-1.5 text-xs font-mono font-bold"
                    value={editingRow.g || ''}
                    onChange={(e) => setEditingRow({ ...editingRow, g: e.target.value })}
                  />
                </div>
              </div>
            )}

            {/* Isolatie keuze */}
            {editingRow.type !== 'Raam' && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">{t('structural.insulationPresent') || 'Insulation present'}</label>
                <LocalSelect
                  value={(() => {
                    const iso = editingRow.isolatie;
                    if (iso === 'Yes' || iso === 'Ja') return 'Ja';
                    if (iso === 'Unknown' || iso === 'Onbekend') return 'Onbekend';
                    return 'Nee';
                  })()}
                  onChange={(e: any) => {
                    const val = e.target.value;
                    const normalized = (val === 'Yes' || val === 'Ja') ? 'Ja' : ((val === 'Unknown' || val === 'Onbekend') ? 'Onbekend' : 'Nee');
                    const updated = { ...editingRow, isolatie: normalized };
                    if (!editingRow.rc && (!editingRow.invoer || editingRow.invoer === 'Beslisschema')) {
                      updated.rc = getCalculatedRcValue(updated);
                    }
                    setEditingRow(updated);
                  }}
                >
                  <option value="Ja">{t('general.options.ja', 'Ja')}</option>
                  <option value="Nee">{t('general.options.nee', 'Nee')}</option>
                  <option value="Onbekend">{t('general.options.onbekend', 'Onbekend')}</option>
                </LocalSelect>
              </div>
            )}

            {/* Dikte (conditional) */}
            {editingRow.isolatie === 'Ja' && editingRow.type !== 'Deur' && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">{t('structural.thickness')}</label>
                <AppInputField
                  type="number"
                  value={stripMm(editingRow.dikte)}
                  onChange={(e) => {
                    const newDikte = e.target.value;
                    const updated = { ...editingRow, dikte: newDikte };
                    if (!editingRow.rc && (!editingRow.invoer || editingRow.invoer === 'Beslisschema')) {
                      updated.rc = getCalculatedRcValue(updated);
                    }
                    setEditingRow(updated);
                  }}
                  placeholder="Dikte in mm, bijv. 80"
                />
              </div>
            )}

            {/* Bouwjaar */}
            {editingRow.type !== 'Deur' && editingRow.type !== 'Raam' && editingRow.type !== 'Paneel' && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">constructionYear</label>
                <AppInputField
                  type="text"
                  value={editingRow.bouwjaar || ''}
                  onChange={(e) => setEditingRow({ ...editingRow, bouwjaar: e.target.value })}
                  placeholder="Bijv. 1998, Tot 1965..."
                />
              </div>
            )}

            {/* Vlag / Status */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">{t('structural.flagStatus')}</label>
              <AppFlagPicker
                value={editingRow.field_flags}
                onChange={(val) => setEditingRow({ ...editingRow, field_flags: val || undefined })}
              />
            </div>

            {/* U-waarde */}
            {(editingRow.type === 'Deur' || editingRow.type === 'Raam' || editingRow.type === 'Paneel') && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">{t('structural.uValue')}</label>
                <AppInputField
                  type="number"
                  step="0.01"
                  className="font-mono font-bold text-center"
                  value={editingRow.uWaarde || ''}
                  onChange={(e) => setEditingRow({ ...editingRow, uWaarde: e.target.value })}
                  placeholder={editingRow.invoer === 'Beslisschema' ? getCalculatedUValue(editingRow) : "Bijv. 1.6"}
                />
              </div>
            )}

            {/* Rc-waarde */}
            {editingRow.type !== 'Deur' && editingRow.type !== 'Raam' && editingRow.type !== 'Paneel' && (
              <div>
                <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">{t('structural.rcValue')}</label>
                <AppInputField
                  type="number"
                  step="0.01"
                  className="font-mono font-bold text-center"
                  value={editingRow.rc || ''}
                  onChange={(e) => setEditingRow({ ...editingRow, rc: e.target.value })}
                  placeholder={editingRow.invoer === 'Beslisschema' ? getCalculatedRcValue(editingRow) : "Bijv. 2.5"}
                />
              </div>
            )}

            {/* Foto uploaden */}
            <div>
              {(() => {
                const allPhotos = [
                  ...(editingRow.photos || []),
                  ...(editingRow.photoUrl ? [editingRow.photoUrl] : [])
                ].filter((p, i, arr) => arr.indexOf(p) === i);

                return (
                  <div className="w-full space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider">
                        {t('structural.photo')} {allPhotos.length > 0 ? `(${allPhotos.length})` : ''}
                      </label>
                      <div>
                        <button
                          type="button"
                          className="flex items-center gap-1 px-2.5 py-1 bg-white border border-outline-variant/15 hover:border-primary/40 hover:bg-primary/5 text-on-surface-variant/70 hover:text-primary text-[10px] font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer shadow-xs active:scale-[0.98]"
                          onClick={() => {
                            setGlobalUploadContext({ id: editingRow.id, source: 'editingRow', category: editingRow.type });
                            setGlobalPhotoModalOpen(true);
                          }}
                        >
                          <Camera size={11} />
                          Voeg foto toe
                        </button>
                      </div>
                    </div>

                    {allPhotos.length === 0 ? (
                      <button
                        type="button"
                        className="w-full border border-dashed border-outline-variant/30 rounded-xl p-6 flex flex-col items-center justify-center text-center bg-gray-50 hover:bg-gray-100/50 transition-colors cursor-pointer"
                        onClick={() => {
                          setGlobalUploadContext({ id: editingRow.id, source: 'editingRow', category: editingRow.type });
                          setGlobalPhotoModalOpen(true);
                        }}
                      >
                        <Camera size={22} className="text-on-surface-variant/30 mb-2 pointer-events-none" />
                        <p className="text-[10px] text-on-surface-variant/50 font-medium pointer-events-none">Klik om foto's toe te voegen</p>
                        <p className="text-[9px] text-on-surface-variant/35 mt-0.5 pointer-events-none">Meerdere foto's tegelijk selecteren mogelijk</p>
                      </button>
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        {allPhotos.map((url, idx) => (
                          <div key={idx} className="relative group/photo rounded-lg overflow-hidden border border-outline-variant/10 aspect-square">
                            <img
                              src={url}
                              alt={`Foto ${idx + 1}`}
                              className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform duration-200"
                              referrerPolicy="no-referrer"
                              onClick={() => openLightbox(allPhotos, idx, editingRow.naam || 'Constructie')}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const next = allPhotos.filter((_, i) => i !== idx);
                                setEditingRow({
                                  ...editingRow,
                                  photos: next,
                                  photoUrl: next[0] || undefined,
                                  photoTag: next.length > 0 ? `[${editingRow.type}] ${editingRow.naam}` : undefined
                                });
                              }}
                              className="absolute top-1 right-1 p-1 bg-black/60 hover:bg-red-600 text-white rounded-md opacity-100 transition-all cursor-pointer"
                              title="Verwijder foto"
                            >
                              <Trash2 size={10} />
                            </button>
                            <div className="absolute bottom-1 left-1 bg-black/40 text-white text-[8px] font-bold px-1 py-0.5 rounded">
                              {idx + 1}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </AppModal>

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

      <GlobalPhotoSelectorModal
        isOpen={globalPhotoModalOpen}
        onClose={() => setGlobalPhotoModalOpen(false)}
        data={data!}
        title={`Media Bibliotheek (${globalUploadContext?.category || 'Constructie'})`}
        photoCategory={undefined}
        initialPhotoUrls={editingRow ? [...(editingRow.photos || []), ...(editingRow.photoUrl ? [editingRow.photoUrl] : [])].filter((p, i, arr) => p && arr.indexOf(p) === i) : []}
        onSelect={async (photoUrls) => {
          if (!globalUploadContext) return;
          const newPhotos = photoUrls || [];
          const newPhotoUrl = newPhotos.length > 0 ? newPhotos[0] : '';
          if (editingRow) {
            const currentPhotos = [...(editingRow.photos || []), ...(editingRow.photoUrl ? [editingRow.photoUrl] : [])].filter((p, i, arr) => p && arr.indexOf(p) === i);
            const selectedPhotoRecords = data.photos?.filter(photo => newPhotos.some(url => getPhotoDisplayUrl(photo.file_url || photo.url) === url)) || [];
            const removedPhotoRecords = data.photos?.filter(photo => currentPhotos.some(url => getPhotoDisplayUrl(photo.file_url || photo.url) === url) && !newPhotos.some(url => getPhotoDisplayUrl(photo.file_url || photo.url) === url)) || [];
            await Promise.all([
              ...selectedPhotoRecords.map(photo => apiRequest(`/api/photos/${photo.id}/link`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ scope: 'structural', category: editingRow.type, constructie_id: editingRow.id })
              })),
              ...removedPhotoRecords.map(photo => apiRequest(`/api/photos/${photo.id}/link`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ scope: '', category: '', constructie_id: '' })
              }))
            ]);
            setEditingRow({ ...editingRow, photos: newPhotos, photoUrl: newPhotoUrl, photoTag: newPhotoUrl ? `[${editingRow.type}] ${editingRow.naam}` : undefined });
          }
        }}
        onUpload={handleGlobalUploadAction}
      />
      <input
        type="file"
        ref={globalFileInputRef}
        multiple
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const files = Array.from(e.target.files || []);
          if (files.length === 0 || !globalUploadContext) return;
          const { id, source } = globalUploadContext;

          let targetPhotos: string[] = [];
          if (source === 'editingRow' && editingRow && editingRow.id === id) {
            targetPhotos = [...(editingRow.photos || []), ...(editingRow.photoUrl ? [editingRow.photoUrl] : [])].filter((p, i, arr) => p && arr.indexOf(p) === i);
          }

          const uploadPromises = files.map(async (file) => {
            try {
              const formData = new FormData();
              formData.append('file', file);
              formData.append('scope', 'structural');
              formData.append('category', editingRow?.type || 'Constructie');
              if (editingRow) {
                formData.append('constructie_id', editingRow.id);
              }
              const response = await apiRequest(`/api/audits/${data.id}/photos`, {
                method: 'POST',
                body: formData
              });
              return response?.file_url ? getPhotoDisplayUrl(response.file_url) : null;
            } catch (err) {
              console.error('Upload failed:', err);
              return null;
            }
          });

          const uploadedUrls = (await Promise.all(uploadPromises)).filter(Boolean) as string[];
          if (source === 'editingRow' && editingRow && editingRow.id === id) {
            const merged = [...targetPhotos, ...uploadedUrls];
            setEditingRow({
              ...editingRow,
              photos: merged,
              photoUrl: merged[0],
              photoTag: merged.length > 0 ? `[${editingRow.type}] ${editingRow.naam}` : undefined
            });
          }
          e.target.value = '';
        }}
      />
    </div>
  );
};

/* ─────────────────────────────────────────────────────────────
   Kozijn & Glas View (KozijnView)
   ───────────────────────────────────────────────────────────── */
interface KozijnViewProps {
  data?: InspectionData;
  kozijnen: KozijnRow[];
  constructies: ConstructionRow[];
  onChange: (rows: KozijnRow[]) => void;
}
export const KozijnView: React.FC<KozijnViewProps> = ({ data, kozijnen, constructies, onChange }) => {
  const { t } = useLanguage();
  const [editingKozijn, setEditingKozijn] = useState<KozijnRow | null>(null);

  const [globalPhotoModalOpen, setGlobalPhotoModalOpen] = useState(false);
  const [globalUploadContext, setGlobalUploadContext] = useState<{ id: string, source: 'table' | 'modal' } | null>(null);
  const globalFileInputRef = useRef<HTMLInputElement>(null);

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

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !globalUploadContext) return;

    try {
      const serverUrl = await uploadPhotoToAPI(file, 'constructie', 'Kozijn', undefined, undefined, data?.id);
      const { id, source } = globalUploadContext;
      if (source === 'table') {
        onChange(kozijnen.map(r => r.id === id ? { ...r, photos: [...(r.photos || []), serverUrl].filter((p, i, arr) => arr.indexOf(p) === i), photoUrl: serverUrl } : r));
      } else if (source === 'modal' && editingKozijn && editingKozijn.id === id) {
        setEditingKozijn({
          ...editingKozijn,
          photos: [...(editingKozijn.photos || []), serverUrl].filter((p, i, arr) => arr.indexOf(p) === i),
          photoUrl: serverUrl
        });
      }
    } catch (err: any) {
      console.error('Failed to upload kozijn photo to server, falling back to local canvas:', err);
      const reader = new FileReader();
      reader.onload = (event) => {
        const rawDataUrl = event.target?.result as string;
        const img = new window.Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          const MAX_SIZE = 1200;
          if (width > height && width > MAX_SIZE) {
            height *= MAX_SIZE / width;
            width = MAX_SIZE;
          } else if (height > MAX_SIZE) {
            width *= MAX_SIZE / height;
            height = MAX_SIZE;
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.6);

          const { id, source } = globalUploadContext;
          if (source === 'table') {
            onChange(kozijnen.map(r => r.id === id ? { ...r, photos: [...(r.photos || []), dataUrl].filter((p, i, arr) => arr.indexOf(p) === i), photoUrl: dataUrl } : r));
          } else if (source === 'modal' && editingKozijn && editingKozijn.id === id) {
            setEditingKozijn({
              ...editingKozijn,
              photos: [...(editingKozijn.photos || []), dataUrl].filter((p, i, arr) => arr.indexOf(p) === i),
              photoUrl: dataUrl
            });
          }
        };
        img.src = rawDataUrl;
      };
      reader.readAsDataURL(file);
    }
    reader.readAsDataURL(file);
    if (globalFileInputRef.current) {
      globalFileInputRef.current.value = '';
    }
  };

  // Lightbox state
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [lightboxTitle, setLightboxTitle] = useState<string>('');
  const [lightboxPhotos, setLightboxPhotos] = useState<string[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState<number>(0);

  const openLightbox = (photos: string[], index: number, title: string) => {
    setLightboxPhotos(photos);
    setLightboxIndex(index);
    setSelectedPhoto(photos[index]);
    setLightboxTitle(title);
  };

  const [flags, setFlags] = useState<Record<string, 'red' | 'yellow' | 'green' | null>>(() => {
    const initialFlags: Record<string, 'red' | 'yellow' | 'green' | null> = {};
    if (Array.isArray(data?.kozijnen)) {
      for (const k of data.kozijnen) {
        if (k.id && k.field_flags) {
          initialFlags[k.id] = k.field_flags as any;
        }
      }
    }
    try {
      const storageKey = `kozijn_flags_${data?.id || data?.clientId || 'default'}`;
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        Object.assign(initialFlags, JSON.parse(saved));
      }
    } catch {
    }
    return initialFlags;
  });

  useEffect(() => {
    try {
      const storageKey = `kozijn_flags_${data?.id || data?.clientId || 'default'}`;
      localStorage.setItem(storageKey, JSON.stringify(flags));
    } catch (e) {
      console.error(e);
    }
  }, [flags, data?.id, data?.clientId]);

  useEffect(() => {
    if (Array.isArray(data?.kozijnen)) {
      setFlags(prev => {
        let changed = false;
        const next = { ...prev };
        for (const k of data.kozijnen) {
          if (k.id && k.field_flags && next[k.id] !== k.field_flags) {
            next[k.id] = k.field_flags as any;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }
  }, [data?.kozijnen]);

  const toggleFlag = (fieldKey: string, status: 'red' | 'yellow' | 'green' | null) => {
    const targetRow = kozijnen.find(r => r.id === fieldKey);
    const current = (flags[fieldKey] !== undefined ? flags[fieldKey] : targetRow?.field_flags) || null;
    const nextStatus = current === status ? null : status;
    setFlags(prev => ({
      ...prev,
      [fieldKey]: nextStatus
    }));
    onChange(kozijnen.map(r => r.id === fieldKey ? { ...r, field_flags: nextStatus || undefined } : r));
  };

  const getUniqueCopyName = (originalName: string, existingNames: string[], suffixFormat?: string) => {
    if (!originalName) return '';
    const regex = new RegExp(`(.*)(?:\\s*(?:-|\\()\\s*(?:Kopie|Copy|kopie|copy)\\)?)\\s*(?:\\((\\d+)\\))?$`, 'i');

    let baseName = originalName;
    const match = originalName.match(regex);
    if (match) {
      baseName = match[1].trim().replace(/\s*\(\s*\)?$/, '').trim();
    }

    const defaultSuffix = ` ${t('structural.copySuffix') || 'Kopie'}`;
    const suffixBase = suffixFormat !== undefined ? suffixFormat : defaultSuffix;

    let index = 1;
    let nextName = `${baseName}${suffixBase}`;
    if (existingNames.includes(nextName)) {
      while (existingNames.includes(nextName)) {
        index++;
        nextName = `${baseName}${suffixBase} (${index})`;
      }
    }
    return nextName;
  };

  const gevelOptions = ['Voorgevel', 'Achtergevel', 'Linkergevel', 'Rechtergevel', 'Dak'];

  const handleAdd = () => {
    setEditingKozijn({ id: `k-${Date.now()}`, gevel: '', naam: 'Nieuw kozijn', width: '', height: '', area: '', constructieId: '' });
  };

  const calcArea = (w: string, h: string) => {
    const wv = parseFloat(w), hv = parseFloat(h);
    return (!isNaN(wv) && !isNaN(hv)) ? (wv * hv).toFixed(2) : '';
  };

  const handleSave = (row: KozijnRow) => {
    const saved = {
      ...row,
      field_flags: row.field_flags || (row as any).flag || undefined
    };
    const exists = kozijnen.some(r => r.id === saved.id);
    onChange(exists ? kozijnen.map(r => r.id === saved.id ? saved : r) : [...kozijnen, saved]);
    if (saved.field_flags !== undefined) {
      setFlags(prev => ({ ...prev, [saved.id]: (saved.field_flags as any) || null }));
    }
    setEditingKozijn(null);
  };

  const inputCls = 'bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border-none transition-all font-semibold';
  const selectCls = `${inputCls} cursor-pointer`;

  return (
    <div className="flex flex-col gap-4 animate-in fade-in slide-in-from-bottom-4 duration-500 overflow-hidden h-full max-w-7xl">
      <input
        type="file"
        ref={globalFileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        className="hidden"
      />
      <div className="pb-2 flex items-center justify-between shrink-0">
        <h1 className="text-3xl font-black text-on-background tracking-tight">{t('kozijn.title')}</h1>
      </div>
      <div className="flex-1 bg-white border border-outline-variant/10 rounded-2xl shadow-sm overflow-hidden flex flex-col">
        <div className="p-4 border-b border-outline-variant/10 flex items-center justify-between bg-gray-50 shrink-0">
          <div className="flex items-center gap-2"></div>
          <button type="button" onClick={handleAdd}
            className="flex items-center gap-1.5 bg-primary hover:bg-primary-dark text-white text-[10px] font-black px-3 py-1.5 rounded-xl transition-all shadow-sm cursor-pointer uppercase tracking-wider active:scale-[0.98]">
            <Plus size={14} /> {t('kozijn.addKozijn')}
          </button>
        </div>
        <div className="flex-1 overflow-auto">
          <DataTable minWidth="1000px">
            <DataTable.Head className="sticky top-0 z-20">
              <DataTable.Row className="bg-gray-50 border-b border-outline-variant/10">
                <DataTable.HeaderCell className="bg-gray-50 min-w-[180px]">{t('kozijn.naam')}</DataTable.HeaderCell>
                <DataTable.HeaderCell>{t('nav.gevel')}</DataTable.HeaderCell>
                <DataTable.HeaderCell className="text-center">{t('kozijn.width')}</DataTable.HeaderCell>
                <DataTable.HeaderCell className="text-center">{t('kozijn.height')}</DataTable.HeaderCell>
                <DataTable.HeaderCell className="text-center">{t('kozijn.area')}</DataTable.HeaderCell>
                <DataTable.HeaderCell>{t('kozijn.constructie')}</DataTable.HeaderCell>
                <DataTable.HeaderCell className="w-20 text-center">{t('structural.photo') || 'Photo'}</DataTable.HeaderCell>
                <DataTable.HeaderCell className="w-20 text-center">{t('structural.flagStatus')}</DataTable.HeaderCell>
                <DataTable.HeaderCell className="w-16 text-center bg-gray-50">{t('kozijn.action')}</DataTable.HeaderCell>
              </DataTable.Row>
            </DataTable.Head>
            <DataTable.Body>
              {kozijnen.length === 0 && (
                <DataTable.Row><DataTable.Cell colSpan={8} className="text-center font-bold uppercase tracking-wider text-on-surface-variant/40 py-12">{t('kozijn.emptyList')}</DataTable.Cell></DataTable.Row>
              )}
              {kozijnen.map((row) => {
                const linked = constructies.find(c => c.id === row.constructieId);
                return (
                  <DataTable.Row key={row.id} className="cursor-pointer" onClick={() => setEditingKozijn(row)}>
                    <DataTable.Cell>{row.naam}</DataTable.Cell>
                    <DataTable.Cell>{row.gevel}</DataTable.Cell>
                    <DataTable.Cell className="text-right">{row.width || '-'}</DataTable.Cell>
                    <DataTable.Cell className="text-right">{row.height || '-'}</DataTable.Cell>
                    <DataTable.Cell className="text-right font-mono">{row.area || '-'}</DataTable.Cell>
                    <DataTable.Cell>{linked ? linked.naam : <span className="text-on-surface-variant/40 italic font-bold">Geen constructie gekoppeld</span>}</DataTable.Cell>
                    <DataTable.Cell className="text-center w-20" onClick={e => e.stopPropagation()}>
                      {(() => {
                        const allPhotos = [
                          ...(row.photos || []),
                          ...(row.photoUrl ? [row.photoUrl] : [])
                        ].filter((p, i, arr) => arr.indexOf(p) === i);

                        if (allPhotos.length > 0) {
                          return (
                            <div
                              className="relative group/pic cursor-pointer inline-block"
                              onClick={() => openLightbox(allPhotos, 0, row.naam)}
                            >
                              <img
                                src={allPhotos[0]}
                                alt={row.naam}
                                className="w-10 h-8 object-cover rounded-md border border-outline-variant/10 shadow-xs hover:scale-105 transition-transform"
                                referrerPolicy="no-referrer"
                              />
                              {allPhotos.length > 1 && (
                                <span className="absolute -top-1.5 -right-1.5 bg-primary text-white text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center leading-none">
                                  {allPhotos.length}
                                </span>
                              )}
                            </div>
                          );
                        }
                        return (
                          <button
                            type="button"
                            className="flex flex-col items-center justify-center gap-1 cursor-pointer group/upload h-8 bg-transparent border-none w-full"
                            onClick={() => {
                              setGlobalUploadContext({ id: row.id, source: 'table' });
                              setGlobalPhotoModalOpen(true);
                            }}
                          >
                            <Camera size={14} className="text-on-surface-variant/40 group-hover/upload:text-primary transition-colors" />
                            <span className="text-[8px] font-black uppercase text-on-surface-variant/40 group-hover/upload:text-primary tracking-wider transition-colors">
                              Upload
                            </span>
                          </button>
                        );
                      })()}
                    </DataTable.Cell>
                    <DataTable.Cell className="text-center w-24" onClick={e => e.stopPropagation()}>
                      {(() => {
                        const currentFlag = (flags[row.id] !== undefined ? flags[row.id] : row.field_flags) || null;
                        return (
                          <div className="flex items-center gap-0.5 w-16 h-[12px] bg-slate-100 border border-slate-200 rounded-[4px] overflow-hidden p-[1px] gap-[1px] shadow-xs mx-auto">
                            <button
                              type="button"
                              onClick={() => toggleFlag(row.id, 'red')}
                              className={`h-full flex-1 rounded-[2.5px] transition-all duration-150 cursor-pointer ${currentFlag === 'red' ? 'bg-red-600 shadow-xs scale-y-110' : 'bg-red-100 hover:bg-red-200'}`}
                              title="Action required / Missing"
                            />
                            <div className="w-[1px] h-full bg-slate-200" />
                            <button
                              type="button"
                              onClick={() => toggleFlag(row.id, 'yellow')}
                              className={`h-full flex-1 rounded-[1px] transition-all duration-150 cursor-pointer ${currentFlag === 'yellow' ? 'bg-amber-450 bg-amber-400 shadow-xs scale-y-110' : 'bg-amber-100 hover:bg-amber-250'}`}
                              title="Under review / Warning"
                            />
                            <div className="w-[1px] h-full bg-slate-200" />
                            <button
                              type="button"
                              onClick={() => toggleFlag(row.id, 'green')}
                              className={`h-full flex-1 rounded-[2.5px] transition-all duration-150 cursor-pointer ${currentFlag === 'green' ? 'bg-green-600 shadow-xs scale-y-110' : 'bg-green-100 hover:bg-green-250'}`}
                              title="Verified / Correct"
                            />
                          </div>
                        );
                      })()}
                    </DataTable.Cell>
                    <DataTable.Cell className="text-center w-16" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-1.5">
                        <button type="button" onClick={() => {
                          const uniqueName = getUniqueCopyName(row.naam, kozijnen.map(k => k.naam), ` (${t('kozijn.kopie', { defaultValue: 'Kopie' })})`);
                          onChange([...kozijnen, { ...row, id: `k-${Date.now()}`, naam: uniqueName }]);
                        }} className="p-1.5 text-on-surface-variant/40 hover:text-primary hover:bg-primary/10 rounded-lg transition-colors cursor-pointer"><Copy size={13} /></button>
                        <button type="button" onClick={() => onChange(kozijnen.filter(r => r.id !== row.id))} className="p-1.5 text-on-surface-variant/40 hover:text-red-500 hover:bg-red-55 rounded-lg transition-colors cursor-pointer"><Trash2 size={13} /></button>
                      </div>
                    </DataTable.Cell>
                  </DataTable.Row>
                );
              })}
            </DataTable.Body>
          </DataTable>
        </div>
      </div>

      <KozijnEditModal
        isOpen={editingKozijn !== null}
        onClose={() => setEditingKozijn(null)}
        onSave={handleSave}
        initialRow={editingKozijn}
        data={data}
        flagKey={editingKozijn ? `library_${editingKozijn.id}` : undefined}
        onFlagChange={(key, val) => editingKozijn && toggleFlag(editingKozijn.id, val)}
      />

      {/* Global Photo Modal for KozijnView */}
      <GlobalPhotoSelectorModal
        isOpen={globalPhotoModalOpen}
        categoryName={(() => {
          if (globalUploadContext?.source === 'table') {
            return kozijnen.find(r => r.id === globalUploadContext.id)?.naam || 'Kozijnen';
          }
          return editingKozijn?.naam || 'Kozijnen';
        })()}
        onClose={() => setGlobalPhotoModalOpen(false)}
        data={data!}
        initialPhotoUrls={(() => {
          if (!globalUploadContext) return [];
          const { id, source } = globalUploadContext;
          if (source === 'table') {
            const row = kozijnen.find(r => r.id === id);
            return row ? [...(row.photos || []), ...(row.photoUrl ? [row.photoUrl] : [])].filter((p, i, arr) => p && arr.indexOf(p) === i) : [];
          } else if (source === 'modal' && editingKozijn && editingKozijn.id === id) {
            return [...(editingKozijn.photos || []), ...(editingKozijn.photoUrl ? [editingKozijn.photoUrl] : [])].filter((p, i, arr) => p && arr.indexOf(p) === i);
          }
          return [];
        })()}
        onSelect={(dataUrls) => {
          if (!globalUploadContext) return;
          const { id, source } = globalUploadContext;
          const newPhotos = dataUrls || [];
          const newPhotoUrl = newPhotos.length > 0 ? newPhotos[0] : '';

          if (source === 'table') {
            onChange(kozijnen.map(r => r.id === id ? { ...r, photos: newPhotos, photoUrl: newPhotoUrl } : r));
          } else if (source === 'modal' && editingKozijn && editingKozijn.id === id) {
            setEditingKozijn({
              ...editingKozijn,
              photos: newPhotos,
              photoUrl: newPhotoUrl
            });
          }
        }}
        onUpload={handleGlobalUploadAction}
      />

      {/* Lightbox for KozijnView */}
      <PhotoViewerModal
        open={!!selectedPhoto}
        onClose={() => setSelectedPhoto(null)}
        slides={slidesFromUrls(lightboxPhotos.length > 0 ? lightboxPhotos : (selectedPhoto ? [selectedPhoto] : []))}
        index={lightboxIndex}
        onPrev={() => setLightboxIndex(i => (i - 1 + lightboxPhotos.length) % lightboxPhotos.length)}
        onNext={() => setLightboxIndex(i => (i + 1) % lightboxPhotos.length)}
        zIndexClassName="z-[99999]"
      />
    </div>
  );
};


export const OverstekView: React.FC<OverstekViewProps> = ({ data, onChange }) => {
  const set = (field: keyof OverstekData, val: string) => onChange({ ...data, [field]: val });
  const inputCls = 'bg-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary w-full border-none transition-all font-semibold';
  const selectCls = `${inputCls} cursor-pointer`;
  const sectionCls = 'bg-white rounded-2xl border border-outline-variant/10 shadow-sm p-5 space-y-4';

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-7xl space-y-6">
      <div className="pb-2">
        <h1 className="text-3xl font-black text-on-background tracking-tight">Overstek &amp; Belemmering</h1>
      </div>

      <div className={sectionCls}>
        <h2 className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/70">Overstek</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">Overstek aanwezig</label>
            <LocalSelect className={selectCls} value={data.overstekAanwezig} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => set('overstekAanwezig', e.target.value)}>
              <option value="">— Kies —</option>
              <option value="Ja">Ja</option>
              <option value="Nee">Nee</option>
              <option value="Onbekend">Onbekend</option>
            </LocalSelect>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">Diepte overstek (m)</label>
            <AppInputField type="number" step="0.01" placeholder="0.00" value={data.overstekDiepte} onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('overstekDiepte', e.target.value)} />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">Breedte overstek (m)</label>
            <AppInputField type="number" step="0.01" placeholder="0.00" value={data.overstekBreedte} onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('overstekBreedte', e.target.value)} />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">Zonnehoek correctie (°)</label>
            <AppInputField type="number" step="0.1" placeholder="0.0" value={data.zonnehoekCorrectie} onChange={(e: React.ChangeEvent<HTMLInputElement>) => set('zonnehoekCorrectie', e.target.value)} />
          </div>
        </div>
      </div>

      <div className={sectionCls}>
        <h2 className="text-[10px] font-black uppercase tracking-widest text-on-surface-variant/70">Belemmering</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">Belemmering aanwezig</label>
            <LocalSelect className={selectCls} value={data.belemmeringAanwezig} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => set('belemmeringAanwezig', e.target.value)}>
              <option value="">— Kies —</option>
              <option value="Ja">Ja</option>
              <option value="Nee">Nee</option>
              <option value="Onbekend">Onbekend</option>
            </LocalSelect>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">Type belemmering</label>
            <LocalSelect className={selectCls} value={data.belemmeringType} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => set('belemmeringType', e.target.value)}>
              <option value="">— Kies —</option>
              <option value="Gebouw">Gebouw</option>
              <option value="Boom / begroeiing">Boom / begroeiing</option>
              <option value="Heuvel / berg">Heuvel / berg</option>
              <option value="Anders">Anders</option>
            </LocalSelect>
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">Hoogte belemmering (m)</label>
            <AppInputField type="number" step="0.1" placeholder="0.0" value={data.belemmeringHoogte} onChange={e => set('belemmeringHoogte', e.target.value)} />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">Afstand tot belemmering (m)</label>
            <AppInputField type="number" step="0.1" placeholder="0.0" value={data.belemmeringAfstand} onChange={e => set('belemmeringAfstand', e.target.value)} />
          </div>
        </div>
      </div>

      <div className={sectionCls}>
        <label className="block text-[10px] font-bold uppercase text-on-surface-variant/50 tracking-wider mb-1.5">Notities / opmerkingen</label>
        <AppTextAreaField
          rows={4}
          placeholder="Extra informatie over overstek of belemmering..."
          value={data.notities}
          onChange={e => set('notities', e.target.value)}
        />
      </div>
      {/* Lightbox for KozijnView */}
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
        data={data!}
        initialPhotoUrls={(() => {
          if (!globalUploadContext) return [];
          const { id, source } = globalUploadContext;
          if (source === 'table') {
            const row = kozijnen.find(r => r.id === id);
            return row ? [...(row.photos || []), ...(row.photoUrl ? [row.photoUrl] : [])].filter((p, i, arr) => p && arr.indexOf(p) === i) : [];
          } else if (source === 'modal' && editingKozijn && editingKozijn.id === id) {
            return [...(editingKozijn.photos || []), ...(editingKozijn.photoUrl ? [editingKozijn.photoUrl] : [])].filter((p, i, arr) => p && arr.indexOf(p) === i);
          }
          return [];
        })()}
        onSelect={async (photoUrls) => {
          if (!globalUploadContext) return;
          const { id, source } = globalUploadContext;
          const newPhotos = photoUrls || [];
          const newPhotoUrl = newPhotos.length > 0 ? newPhotos[0] : '';

          const activeKozijn = kozijnen.find(r => r.id === id);
          const targetConstructieId = source === 'modal' && editingKozijn ? editingKozijn.constructieId : (activeKozijn ? activeKozijn.constructieId : undefined);

          if (targetConstructieId) {
            const currentPhotosList = source === 'modal' && editingKozijn
              ? [...(editingKozijn.photos || []), ...(editingKozijn.photoUrl ? [editingKozijn.photoUrl] : [])].filter((p, i, arr) => p && arr.indexOf(p) === i)
              : (activeKozijn ? [...(activeKozijn.photos || []), ...(activeKozijn.photoUrl ? [activeKozijn.photoUrl] : [])].filter((p, i, arr) => p && arr.indexOf(p) === i) : []);

            const newlySelected = newPhotos.filter(url => !currentPhotosList.includes(url));
            const unselected = currentPhotosList.filter(url => !newPhotos.includes(url));

            // Link newly selected
            for (const url of newlySelected) {
              const photoObj = data.photos?.find(p => getPhotoDisplayUrl(p.file_url || p.url) === url);
              if (photoObj) {
                try {
                  await apiRequest(`/api/photos/${photoObj.id}/link`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ scope: 'structural', category: 'Kozijn', constructie_id: targetConstructieId })
                  });
                } catch (e) {
                  console.error(e);
                }
              }
            }

            // Unlink unselected
            for (const url of unselected) {
              const photoObj = data.photos?.find(p => getPhotoDisplayUrl(p.file_url || p.url) === url);
              if (photoObj) {
                try {
                  await apiRequest(`/api/photos/${photoObj.id}/link`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ scope: '', category: '', constructie_id: '' })
                  });
                } catch (e) {
                  console.error(e);
                }
              }
            }
          }

          if (source === 'table') {
            onChange(kozijnen.map(r => r.id === id ? { ...r, photos: newPhotos, photoUrl: newPhotoUrl } : r));
          } else if (source === 'modal' && editingKozijn && editingKozijn.id === id) {
            setEditingKozijn({
              ...editingKozijn,
              photos: newPhotos,
              photoUrl: newPhotoUrl
            });
          }
          setGlobalPhotoModalOpen(false);
        }}
        onUpload={handleGlobalUploadAction}
      />
      <input
        type="file"
        ref={globalFileInputRef}
        multiple
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const files = Array.from(e.target.files || []);
          if (files.length === 0 || !globalUploadContext) return;
          const { id, source } = globalUploadContext;

          let targetPhotos: string[] = [];
          const activeKozijn = kozijnen.find(r => r.id === id);
          if (source === 'table' && activeKozijn) {
            targetPhotos = [...(activeKozijn.photos || []), ...(activeKozijn.photoUrl ? [activeKozijn.photoUrl] : [])].filter((p, i, arr) => p && arr.indexOf(p) === i);
          } else if (source === 'modal' && editingKozijn && editingKozijn.id === id) {
            targetPhotos = [...(editingKozijn.photos || []), ...(editingKozijn.photoUrl ? [editingKozijn.photoUrl] : [])].filter((p, i, arr) => p && arr.indexOf(p) === i);
          }

          const uploadPromises = files.map(async (file) => {
            try {
              const formData = new FormData();
              formData.append('file', file);
              formData.append('scope', 'structural');
              formData.append('category', 'Kozijn');
              const targetConstructieId = source === 'modal' && editingKozijn ? editingKozijn.constructieId : (activeKozijn ? activeKozijn.constructieId : undefined);
              if (targetConstructieId) {
                formData.append('constructie_id', targetConstructieId);
              }
              const response = await apiRequest(`/api/audits/${data!.id}/photos`, {
                method: 'POST',
                body: formData
              });
              return response?.file_url ? getPhotoDisplayUrl(response.file_url) : null;
            } catch (err) {
              console.error('Upload failed:', err);
              return null;
            }
          });

          const uploadedUrls = (await Promise.all(uploadPromises)).filter(Boolean) as string[];
          const merged = [...targetPhotos, ...uploadedUrls];
          if (source === 'table') {
            onChange(kozijnen.map(r => r.id === id ? { ...r, photos: merged, photoUrl: merged[0] } : r));
          } else if (source === 'modal' && editingKozijn && editingKozijn.id === id) {
            setEditingKozijn({
              ...editingKozijn,
              photos: merged,
              photoUrl: merged[0]
            });
          }
          e.target.value = '';
        }}
      />
    </div>
  );
};

export default ConstructieView;
export { ConstructieView };