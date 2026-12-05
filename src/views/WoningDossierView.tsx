/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { CollapsibleSection } from '../components/UI';
import { InspectionData } from '../types';
import { 
  FileText, Image, PenTool, Database, FileDigit, HardDrive, 
  Upload, Trash2, X, AlertCircle, CheckCircle2 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useLanguage } from '../context/LanguageContext';

interface WoningDossierViewProps {
  data: InspectionData;
  onChange: (path: string, value: string) => void;
  onConstructieChange?: (constructies: any[]) => void;
}

const documentCategories = [
  { id: 'tekeningen', label: '1) Tekeningen', icon: PenTool, color: 'text-blue-600', bg: 'bg-blue-50' },
  { id: 'installatie', label: '2) Installatie', icon: HardDrive, color: 'text-cyan-600', bg: 'bg-cyan-50' },
  { id: 'constructie', label: '3) Constructie', icon: Database, color: 'text-orange-600', bg: 'bg-orange-50' },
  { id: 'invoersheet', label: '4) Invoersheet', icon: FileDigit, color: 'text-purple-600', bg: 'bg-purple-50' },
  { id: 'fotos', label: "5) Foto's", icon: Image, color: 'text-pink-600', bg: 'bg-pink-50' },
  { id: 'opnameformulier', label: '6) Opnameformulier', icon: FileText, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { id: 'energielabel', label: '7) Energielabel', icon: FileText, color: 'text-yellow-600', bg: 'bg-yellow-50' },
  { id: 'vabi-files', label: '8) Vabi files', icon: Database, color: 'text-indigo-600', bg: 'bg-indigo-50' },
];

const classifyFile = (fileName: string): string | null => {
  const name = fileName.toLowerCase();
  
  // 1) Tekeningen
  if (name.includes('epa') && (name.includes('gevel') || name.includes('facade') || name.includes('teken') || name.includes('draw'))) return 'epa';
  if (name.includes('thermisch') || name.includes('thermal') || name.includes('isolatie') || name.includes('schil')) return 'thermisch';
  if (name.includes('epa')) return 'epa';
  if (name.includes('tekening') || name.includes('drawing') || name.includes('plattegrond') || name.includes('floorplan')) return 'epa';
  
  // 2) Installatie
  if (name.includes('verwarming') || name.includes('heating') || name.includes('ketel') || name.includes('boiler') || name.includes('warmtepomp')) return 'verwarming';
  if (name.includes('koeling') || name.includes('cooling') || name.includes('airco') || name.includes('ac')) return 'koeling';
  if (name.includes('ventilatie') || name.includes('ventilation') || name.includes('wtw') || name.includes('mv') || name.includes('lucht')) return 'ventilatie';
  if (name.includes('zonne') || name.includes('pv') || name.includes('solar') || name.includes('zonnepaneel')) return 'zonne';
  
  // 3) Constructie
  if (name.includes('deur') || name.includes('door')) return 'deur';
  if (name.includes('glas') || name.includes('glass') || name.includes('paneel') || name.includes('spandrel') || name.includes('kozijn') || name.includes('frame')) return 'glas-paneel';
  if (name.includes('gevel') || name.includes('facade')) return 'gevel';
  if (name.includes('vloer') || name.includes('floor') || name.includes('kruipruimte')) return 'vloer';
  if (name.includes('dak') || name.includes('roof')) return 'dak';

  return null;
};

const WoningDossierView: React.FC<WoningDossierViewProps> = ({ data, onChange, onConstructieChange }) => {
  const { t } = useLanguage();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<typeof documentCategories[0] | null>(null);

  const getPhotoFlag = (item: any): 'critical' | 'moderate' | 'confirmed' | null => {
    try {
      const currentFlagsStr = item.fieldFlags || '{}';
      const parsedFlags = typeof currentFlagsStr === 'string' ? JSON.parse(currentFlagsStr) : currentFlagsStr;
      return parsedFlags['photo'] || null;
    } catch {
      return null;
    }
  };

  const handlePhotoFlagChange = (itemId: string, flag: 'critical' | 'moderate' | 'confirmed' | null) => {
    if (!onConstructieChange) return;
    try {
      const updated = (data.constructies || []).map(r => {
        if (r.id === itemId) {
          const currentFlagsStr = r.fieldFlags || '{}';
          const parsedFlags = typeof currentFlagsStr === 'string' ? JSON.parse(currentFlagsStr) : currentFlagsStr;
          
          const newFlags = { ...parsedFlags };
          if (flag === null) {
            delete newFlags['photo'];
          } else {
            newFlags['photo'] = flag;
          }
          
          return {
            ...r,
            fieldFlags: JSON.stringify(newFlags)
          };
        }
        return r;
      });
      onConstructieChange(updated);
    } catch (err) {
      console.error('Error updating photo flag:', err);
    }
  };
  const [isDragging, setIsDragging] = useState(false);

  const currentAddress = data.algemeen?.woning?.adres || 'default';

  // State to track mock uploaded files (persisted in localStorage, scoped by address)
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, { name: string; size: string }>>(() => {
    try {
      const stored = localStorage.getItem(`woningdossier_files_${currentAddress}`);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  });

  // Sync state whenever the active address changes
  useEffect(() => {
    try {
      const stored = localStorage.getItem(`woningdossier_files_${currentAddress}`);
      setUploadedFiles(stored ? JSON.parse(stored) : {});
    } catch {
      setUploadedFiles({});
    }
  }, [currentAddress]);

  // Save changes to the address-scoped localStorage key
  useEffect(() => {
    try {
      localStorage.setItem(`woningdossier_files_${currentAddress}`, JSON.stringify(uploadedFiles));
    } catch (e) {
      console.error(e);
    }
  }, [uploadedFiles, currentAddress]);

  const handleFileUpload = (itemId: string, file: File) => {
    const sizeInMB = (file.size / (1024 * 1024)).toFixed(2) + ' MB';
    setUploadedFiles(prev => ({
      ...prev,
      [itemId]: { name: file.name, size: sizeInMB }
    }));
  };

  const handleFileDelete = (itemId: string) => {
    setUploadedFiles(prev => {
      const newFiles = { ...prev };
      delete newFiles[itemId];
      return newFiles;
    });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const files = e.dataTransfer.files;
    if (!files || files.length === 0) return;
    
    processBatchFiles(files);
  };

  const processBatchFiles = (files: FileList) => {
    const newFiles = { ...uploadedFiles };
    let sortedCount = 0;
    let fallbackCount = 0;
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const sizeInMB = (file.size / (1024 * 1024)).toFixed(2) + ' MB';
      const slotId = classifyFile(file.name);
      
      if (slotId) {
        newFiles[slotId] = { name: file.name, size: sizeInMB };
        sortedCount++;
      } else {
        // Fallback to 'epa' drawing
        newFiles['epa'] = { name: file.name, size: sizeInMB };
        fallbackCount++;
      }
    }
    
    setUploadedFiles(newFiles);
    
    if (fallbackCount > 0) {
      alert(t('woningdossier.batchUploadSuccessMixed', {
        sorted: sortedCount,
        fallback: fallbackCount
      }));
    } else {
      alert(t('woningdossier.batchUploadSuccessAll', {
        count: sortedCount
      }));
    }
  };

  const eligibleConstructies = (data.constructies || []).filter(r => 
    ['Deur', 'Raam', 'Paneel', 'Gevel', 'Vloer', 'Dak'].includes(r.type)
  );

  const getCategoryFileCount = (catId: string) => {
    if (catId === 'fotos') {
      return eligibleConstructies.filter(r => r.photoUrl).length;
    }
    
    const categoryItemIds: Record<string, string[]> = {
      tekeningen: ['epa', 'thermisch'],
      installatie: ['verwarming', 'koeling', 'ventilatie', 'zonne'],
      constructie: ['deur', 'glas-paneel', 'gevel', 'vloer', 'dak'],
    };
    
    const ids = categoryItemIds[catId] || [];
    let count = ids.filter(id => !!uploadedFiles[id]).length;
    if (catId === 'tekeningen' && data.algemeen?.woning?.floorPlanFilename) {
      if (!uploadedFiles['epa']) {
        count += 1;
      }
    }
    return count;
  };

  const handleManageCategory = (category: typeof documentCategories[0]) => {
    setSelectedCategory(category);
    setIsDrawerOpen(true);
  };

  return (
    <div className="max-w-4xl animate-in fade-in slide-in-from-bottom-4 duration-500 relative">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{t('woningdossier.title')}</h1>
          <p className="text-sm text-gray-500 mt-1">{t('woningdossier.subtitle')}</p>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-sm shadow-sm overflow-hidden">
        <div className="divide-y divide-gray-100">
          {documentCategories.map((doc) => (
            <div 
              key={doc.id} 
              className="p-4 flex items-center justify-between hover:bg-gray-50/50 transition-colors cursor-pointer group"
              onClick={() => handleManageCategory(doc)}
            >
              <div className="flex items-center gap-4">
                <div className={`${doc.bg} ${doc.color} p-2.5 rounded-sm`}>
                  <doc.icon size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900 tracking-tight">{t(`woningdossier.categories.${doc.id}`)}</h3>
                  {doc.id === 'fotos' ? (
                    eligibleConstructies.filter(r => r.photoUrl).length > 0 ? (
                      <p className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                        <CheckCircle2 size={12} /> {t('woningdossier.photoUploadedTagged', { count: eligibleConstructies.filter(r => r.photoUrl).length })}
                      </p>
                    ) : (
                      <p className="text-[11px] text-gray-500">{t('woningdossier.noPhotosUploaded')}</p>
                    )
                  ) : (
                    getCategoryFileCount(doc.id) > 0 ? (
                      <p className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                        <CheckCircle2 size={12} /> {t(getCategoryFileCount(doc.id) === 1 ? 'woningdossier.fileUploaded' : 'woningdossier.filesUploaded', { count: getCategoryFileCount(doc.id) })}
                      </p>
                    ) : (
                      <p className="text-[11px] text-gray-500">{t('woningdossier.noFilesUploaded')}</p>
                    )
                  )}
                </div>
              </div>
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  handleManageCategory(doc);
                }}
                className="px-4 py-1.5 bg-white border border-gray-200 text-[11px] font-bold text-gray-600 hover:bg-gray-50 hover:border-primary/50 hover:text-primary transition-all rounded-sm shadow-xs uppercase tracking-wider"
              >
                {t('woningdossier.manage')}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Selected Rooms Section */}
      {data.rooms && data.rooms.length > 0 && (
        <div className="mt-6 bg-white border border-gray-200 rounded-sm shadow-sm p-6">
          <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-4">{t('woningdossier.selectedRooms') || 'Geselecteerde Ruimtes (Woningontwerp)'}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Object.entries(
              data.rooms.reduce((acc, room) => {
                const fk = room.floorKey || room.floor_key || 'Begane grond';
                const roomName = room.roomName || room.room_name || '';
                if (!acc[fk]) acc[fk] = [];
                acc[fk].push(roomName);
                return acc;
              }, {} as Record<string, string[]>)
            ).map(([floor, rooms]) => (
              <div key={floor} className="border border-gray-150 rounded-sm p-3 bg-gray-50/50">
                <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">{floor}</h4>
                <div className="flex flex-wrap gap-1.5">
                  {rooms.map((room, idx) => (
                    <span key={idx} className="px-2 py-1 bg-white border border-gray-200 text-[10px] font-bold text-gray-700 rounded-xs shadow-2xs">
                      {room}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div 
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`mt-8 p-6 rounded-sm flex items-start justify-between gap-4 transition-all duration-300 border ${
          isDragging 
            ? 'bg-blue-50 border-primary border-dashed scale-[1.01] shadow-md' 
            : 'bg-blue-50/30 border-blue-100'
        }`}
      >
        <div className="flex items-start gap-4">
          <div className="bg-white p-2 rounded-sm text-primary shadow-sm shrink-0">
            <FileText size={20} />
          </div>
          <div>
            <h4 className="text-sm font-bold text-gray-900">{t('woningdossier.batchUpload')}</h4>
            <p className="text-xs text-gray-600 mt-1">
              {t('woningdossier.batchUploadDesc')}
            </p>
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <label className="px-4 py-2 bg-white border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 hover:border-primary/50 hover:text-primary transition-all rounded-sm shadow-sm cursor-pointer flex items-center gap-2">
            <input 
              type="file" 
              className="hidden" 
              multiple 
              onChange={(e) => {
                const files = e.target.files;
                if (files && files.length > 0) {
                  processBatchFiles(files);
                }
                e.target.value = '';
              }}
            />
            <Upload size={14} />
            {t('woningdossier.files')}
          </label>
          <button 
            type="button"
            onClick={() => handleManageCategory(documentCategories.find(c => c.id === 'fotos')!)}
            className="px-4 py-2 bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all rounded-sm shadow-sm flex items-center gap-2"
          >
            <Image size={14} />
            {t('woningdossier.uploadPhotos')}
          </button>
        </div>
      </div>

      {/* Side Drawer Overlay */}
      <AnimatePresence>
        {isDrawerOpen && selectedCategory && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsDrawerOpen(false)}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 h-full w-1/2 bg-white shadow-2xl z-50 border-l border-gray-200 flex flex-col"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                <div className="flex items-center gap-3">
                  <div className={`${selectedCategory.bg} ${selectedCategory.color} p-2 rounded-sm`}>
                    <selectedCategory.icon size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 tracking-tight">{t(`woningdossier.categories.${selectedCategory.id}`)}</h2>
                    <p className="text-xs text-gray-500">{t('woningdossier.manageDocs')}</p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsDrawerOpen(false)}
                  className="p-2 hover:bg-gray-200 rounded-full transition-colors text-gray-400 hover:text-gray-600"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 bg-gray-50/30">
                 {selectedCategory.id === 'fotos' ? (
                  <div className="space-y-6">
                    <div className="bg-blue-50 border border-blue-200/65 rounded-sm p-4 flex gap-3">
                      <AlertCircle className="text-blue-600 shrink-0 mt-0.5" size={16} />
                      <div>
                        <h4 className="text-xs font-bold text-blue-900 uppercase tracking-wider">{t('woningdossier.constructionPhotos')}</h4>
                        <p className="text-[11px] text-blue-700 mt-1 leading-relaxed">
                          {t('woningdossier.constructionPhotosDesc')}
                        </p>
                      </div>
                    </div>
 
                    {/* Quick General Tagged Upload */}
                    <div className="bg-white border border-gray-250 p-4 rounded-sm shadow-xs">
                      <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                        <Upload size={13} className="text-primary" /> {t('woningdossier.uploadAndTag')}
                      </h3>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">
                            {t('woningdossier.selectDestination')}
                          </label>
                          <select 
                            id="quick-element-tagger"
                            className="w-full text-xs border border-gray-200 rounded-sm focus:ring-1 focus:ring-primary p-2 bg-gray-50"
                            defaultValue=""
                          >
                            <option value="" disabled>{t('woningdossier.chooseElement')}</option>
                            {eligibleConstructies.map((c) => (
                              <option key={c.id} value={c.id}>
                                [{c.type}] {c.naam}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">
                            {t('woningdossier.uploadPhotoFile')}
                          </label>
                          <input 
                            type="file"
                            id="drawer-bulk-img-uploader"
                            className="hidden"
                            accept="image/*"
                            onChange={(e) => {
                              const selectEl = document.getElementById('quick-element-tagger') as HTMLSelectElement;
                              const targetId = selectEl?.value;
                              if (!targetId) {
                                alert(t('woningdossier.selectElementFirstAlert'));
                                e.target.value = '';
                                return;
                              }
                              const file = e.target.files?.[0];
                              if (file && onConstructieChange) {
                                const reader = new FileReader();
                                reader.onload = (re) => {
                                  const dataUrl = re.target?.result as string;
                                  const selectedElem = eligibleConstructies.find(r => r.id === targetId);
                                  const updated = (data.constructies || []).map(r => {
                                    if (r.id === targetId) {
                                      return {
                                        ...r,
                                        photoUrl: dataUrl,
                                        photoTag: `[${r.type}] ${r.naam}`
                                      };
                                    }
                                    return r;
                                  });
                                  onConstructieChange(updated);
                                  selectEl.value = ''; // reset selection
                                  e.target.value = ''; // reset file picker
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                           <button 
                             type="button"
                             onClick={() => {
                               const selectEl = document.getElementById('quick-element-tagger') as HTMLSelectElement;
                               const targetId = selectEl?.value;
                               if (!targetId) {
                                 alert(t('woningdossier.selectElementFirstAlert'));
                                 return;
                               }
                               document.getElementById('drawer-bulk-img-uploader')?.click();
                             }}
                             className="w-full py-2.5 bg-gray-50 hover:bg-primary/5 hover:border-primary/50 text-gray-700 hover:text-primary font-bold border border-gray-300 border-dashed rounded-sm text-xs transition-all flex items-center justify-center gap-2"
                           >
                             <Image size={15} /> {t('woningdossier.selectAndUpload')}
                           </button>
                        </div>
                      </div>
                    </div>
 
                    {/* Interactive List */}
                    <div className="space-y-3">
                      <h3 className="text-xs font-bold text-gray-700 uppercase tracking-widest">
                        {t('woningdossier.photosPerElement', { count: eligibleConstructies.length })}
                      </h3>
                      <div className="space-y-3">
                        {eligibleConstructies.map((item) => (
                          <div key={item.id} className="bg-white border border-gray-200 rounded-sm p-4 hover:shadow-xs transition-shadow flex items-start gap-4">
                            {/* Left: Picture wrapper */}
                            <div className="w-20 h-20 bg-gray-100 border border-gray-200 flex-shrink-0 rounded-xs overflow-hidden relative flex items-center justify-center group/img">
                              {item.photoUrl ? (
                                <>
                                  <img src={item.photoUrl} alt={item.naam} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                                    <button 
                                      onClick={() => {
                                        if (onConstructieChange) {
                                          onConstructieChange((data.constructies || []).map(r => r.id === item.id ? { ...r, photoUrl: undefined, photoTag: undefined } : r));
                                        }
                                      }}
                                      className="p-1 bg-white hover:bg-red-50 text-red-500 rounded-full shadow-md"
                                      title={t('woningdossier.removePhoto')}
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </>
                              ) : (
                                <div className="text-center p-2 text-gray-400">
                                  <Image size={24} className="mx-auto mb-1 opacity-50" />
                                  <span className="text-[9px] block">{t('structural.noPhoto')}</span>
                                </div>
                              )}
                            </div>
 
                            {/* Center-right: Details */}
                            <div className="flex-1 flex flex-col justify-between h-auto min-h-[80px]">
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className={`px-1.5 py-0.5 rounded-sm text-[8px] font-bold uppercase tracking-wider border ${
                                    item.type === 'Deur' ? 'bg-orange-50 border-orange-200 text-orange-700' :
                                    item.type === 'Raam' ? 'bg-blue-50 border-blue-200 text-blue-700' :
                                    item.type === 'Paneel' ? 'bg-purple-50 border-purple-200 text-purple-700' :
                                    item.type === 'Gevel' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' :
                                    item.type === 'Vloer' ? 'bg-cyan-50 border-cyan-200 text-cyan-700' :
                                    'bg-pink-50 border-pink-200 text-pink-700'
                                  }`}>
                                    {item.type}
                                  </span>
                                  {item.photoUrl && (
                                    <span className="bg-emerald-50 text-emerald-700 text-[8px] font-bold border border-emerald-200 px-1.5 py-0.5 rounded-sm">
                                      {t('woningdossier.tagged')}
                                    </span>
                                  )}
                                </div>
                                <h4 className="text-xs font-bold text-gray-900 mt-1 leading-tight">{item.naam}</h4>
                                {item.photoTag && (
                                  <div className="mt-1.5 bg-gray-50 border border-gray-150 px-2 py-0.5 text-[9px] text-gray-600 font-serif italic rounded-sm w-fit">
                                    Tag: {item.photoTag}
                                  </div>
                                )}
                              </div>
 
                              <div className="mt-2 text-left">
                                <input 
                                  type="file" 
                                  id={`file-indirect-${item.id}`} 
                                  className="hidden" 
                                  accept="image/*"
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file && onConstructieChange) {
                                      const reader = new FileReader();
                                      reader.onload = (re) => {
                                        const dataUrl = re.target?.result as string;
                                        const updated = (data.constructies || []).map(r => {
                                          if (r.id === item.id) {
                                            return {
                                              ...r,
                                              photoUrl: dataUrl,
                                              photoTag: `[${r.type}] ${r.naam}`
                                            };
                                          }
                                          return r;
                                        });
                                        onConstructieChange(updated);
                                        e.target.value = '';
                                      };
                                      reader.readAsDataURL(file);
                                    }
                                  }}
                                />
                                <div className="flex items-center gap-2">
                                  <button 
                                    onClick={() => document.getElementById(`file-indirect-${item.id}`)?.click()}
                                    className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 border border-primary/20 text-primary hover:bg-primary/20 text-[9px] font-bold rounded-xs transition-colors cursor-pointer"
                                  >
                                    <Upload size={10} /> {item.photoUrl ? t('woningdossier.changePhoto') : t('woningdossier.linkPhoto')}
                                  </button>
                                  {item.photoUrl && (
                                    <div className="flex items-center gap-0.5 w-16 h-4 rounded overflow-hidden bg-gray-100 border border-gray-200 shadow-xs">
                                      <button
                                        type="button"
                                        onClick={() => handlePhotoFlagChange(item.id, getPhotoFlag(item) === 'critical' ? null : 'critical')}
                                        className={`flex-1 h-full cursor-pointer transition-all duration-150 ${getPhotoFlag(item) === 'critical' ? 'bg-red-600' : 'bg-red-200/30 hover:bg-red-200/60'}`}
                                        title="Critical (Red)"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handlePhotoFlagChange(item.id, getPhotoFlag(item) === 'moderate' ? null : 'moderate')}
                                        className={`flex-1 h-full cursor-pointer transition-all duration-150 ${getPhotoFlag(item) === 'moderate' ? 'bg-amber-500' : 'bg-amber-250/30 hover:bg-amber-250/60'}`}
                                        title="Moderate (Orange)"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handlePhotoFlagChange(item.id, getPhotoFlag(item) === 'confirmed' ? null : 'confirmed')}
                                        className={`flex-1 h-full cursor-pointer transition-all duration-150 ${getPhotoFlag(item) === 'confirmed' ? 'bg-green-600' : 'bg-green-200/30 hover:bg-green-200/60'}`}
                                        title="Confirmed (Green)"
                                      />
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : ['tekeningen', 'installatie', 'constructie'].includes(selectedCategory.id) ? (
                  <div className="space-y-4">
                    {(selectedCategory.id === 'tekeningen' ? [
                      { id: 'epa', title: t('woningdossier.epaGevels'), description: t('woningdossier.epaGevelsDesc') },
                      { id: 'thermisch', title: t('woningdossier.thermischDoc'), description: t('woningdossier.thermischDocDesc') }
                    ] : selectedCategory.id === 'installatie' ? [
                      { id: 'verwarming', title: t('woningdossier.verwarmingTapwater'), description: t('woningdossier.verwarmingTapwaterDesc') },
                      { id: 'koeling', title: t('woningdossier.koeling'), description: t('woningdossier.koelingDesc') },
                      { id: 'ventilatie', title: t('woningdossier.ventilatie'), description: t('woningdossier.ventilatieDesc') },
                      { id: 'zonne', title: t('woningdossier.zonnePanelen'), description: t('woningdossier.zonnePanelenDesc') }
                    ] : [
                      { id: 'deur', title: t('woningdossier.deur'), description: t('woningdossier.deurDesc') },
                      { id: 'glas-paneel', title: t('woningdossier.glasPaneel'), description: t('woningdossier.glasPaneelDesc') },
                      { id: 'gevel', title: t('woningdossier.gevel'), description: t('woningdossier.gevelDesc') },
                      { id: 'vloer', title: t('woningdossier.vloer'), description: t('woningdossier.vloerDesc') },
                      { id: 'dak', title: t('woningdossier.dak'), description: t('woningdossier.dakDesc') }
                    ]).map((item) => {
                      const isFileUploaded = item.id === 'epa' 
                        ? (!!data.algemeen?.woning?.floorPlanFilename || !!uploadedFiles[item.id])
                        : !!uploadedFiles[item.id];
                      
                      const fileInfo = item.id === 'epa' && data.algemeen?.woning?.floorPlanFilename
                        ? { name: data.algemeen.woning.floorPlanFilename, size: data.algemeen.woning.floorPlanSize || '1.0 MB' }
                        : uploadedFiles[item.id];
                        
                      return (
                        <div key={item.id} className="bg-white border border-gray-200 rounded-sm p-4 shadow-sm hover:border-primary/30 transition-colors group">
                          <div className="flex items-start justify-between gap-4">
                            <div className="flex gap-3">
                              <div className="mt-1 bg-gray-100 p-2 rounded-sm text-gray-400">
                                <FileText size={24} />
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-gray-900 group-hover:text-primary transition-colors leading-tight">{item.title}</h4>
                                <p className="text-[11px] text-gray-500 mt-1 leading-relaxed">{item.description}</p>
                                {isFileUploaded ? (
                                  <div className="mt-3.5 flex items-center gap-2 text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded-sm w-fit border border-emerald-100">
                                    <CheckCircle2 size={12} />
                                    <span className="truncate max-w-[140px]" title={fileInfo.name}>{fileInfo.name}</span>
                                    <span className="text-gray-400 font-normal">({fileInfo.size})</span>
                                  </div>
                                ) : (
                                  <div className="mt-3.5 flex items-center gap-2 text-[10px] text-orange-600 font-bold bg-orange-50 px-2 py-0.5 rounded-sm w-fit border border-orange-100">
                                    <AlertCircle size={12} /> {t('woningdossier.noFile')}
                                  </div>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-col gap-1.5 shrink-0">
                             <input
                               type="file"
                               id={`file-upload-${item.id}`}
                               className="hidden"
                               onChange={(e) => {
                                 const file = e.target.files?.[0];
                                 if (file) {
                                   handleFileUpload(item.id, file);
                                   e.target.value = '';
                                 }
                               }}
                             />
                             <button
                               type="button"
                               onClick={() => document.getElementById(`file-upload-${item.id}`)?.click()}
                               className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-primary text-white text-[10px] font-bold rounded-sm transition-all shadow-sm cursor-pointer uppercase tracking-wider"
                             >
                               <Upload size={12} /> {t('woningdossier.upload')}
                             </button>
                             {isFileUploaded && (
                               <button
                                 type="button"
                                 onClick={() => handleFileDelete(item.id)}
                                 className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 text-red-500 text-[10px] font-bold rounded-sm hover:bg-red-50 hover:border-red-200 transition-all shadow-xs cursor-pointer uppercase tracking-wider"
                               >
                                 <Trash2 size={12} /> {t('woningdossier.delete')}
                               </button>
                             )}
                           </div>
                         </div>
                       </div>
                     );
                   })}
                 </div>
               ) : (
                 <div className="h-full flex flex-col items-center justify-center text-center py-20 opacity-40">
                   <selectedCategory.icon size={48} className="text-gray-300 mb-4" />
                   <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">{t('woningdossier.noConfiguration')}</h3>
                   <p className="text-[11px] text-gray-500 mt-1 max-w-[200px] leading-relaxed">{t('woningdossier.noConfigurationDesc')}</p>
                 </div>
               )}
             </div>
             
             <div className="p-4 border-t border-gray-100 bg-white">
               <button 
                 type="button"
                 onClick={() => setIsDrawerOpen(false)}
                 className="w-full py-2.5 bg-primary hover:bg-primary/90 text-white text-xs font-bold uppercase tracking-wider rounded-sm transition-all cursor-pointer active:scale-[0.98]"
               >
                 {t('woningdossier.done')}
               </button>
             </div>
           </motion.div>
         </>
       )}
     </AnimatePresence>
    </div>
  );
};

export default WoningDossierView;

