/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useState, useEffect } from 'react';
import { CollapsibleSection, FieldGroup } from '../components/UI';
import { InspectionData, InstallationBase } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Copy, Trash2, Edit3, ChevronDown, ChevronRight, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { installationLibraryService } from '../services/installationLibraryService';

interface InstallatieGroup {
  groupId: string; // UI identifier
  ventilatieId?: string;
  verwarmingId?: string;
  tapwaterId?: string;
  koelingId?: string;
  zonneId?: string;
}

interface InstallatieViewProps {
  data: InspectionData;
  onChange: (path: string, value: any) => void;
}

/** Generate UUID (fallback to timestamp) */
const generateUuid = () => (typeof crypto !== 'undefined' && (crypto as any).randomUUID ? (crypto as any).randomUUID() : Date.now().toString());

/*
  const { t } = useLanguage();

  // ----- Initialise groups based on longest installation list -----
  const createInitialGroups = (): InstallatieGroup[] => {
    const groups: InstallatieGroup[] = [];
    const maxLength = Math.max(
      data.verwarming?.length ?? 0,
      data.ventilatie?.length ?? 0,
      data.tapwater?.length ?? 0,
      data.koeling?.length ?? 0,
      data.zonnepanelen?.length ?? 0,
    );
    for (let i = 0; i < maxLength; i++) {
      groups.push({
        groupId: generateUuid(),
        verwarmingId: data.verwarming?.[i]?.installation_id,
        ventilatieId: data.ventilatie?.[i]?.installation_id,
        tapwaterId: data.tapwater?.[i]?.installation_id,
        koelingId: data.koeling?.[i]?.installation_id,
        zonneId: data.zonnepanelen?.[i]?.installation_id,
      });
    }
    if (groups.length === 0) groups.push({ groupId: generateUuid() });
    return groups;
  };

  const [installGroups, setInstallGroups] = useState<InstallatieGroup[]>(createInitialGroups);
  const [activeGroupId, setActiveGroupId] = useState<string>(installGroups[0].groupId);
  const [expandedGroupIds, setExpandedGroupIds] = useState<Record<string, boolean>>({});
  const [selectedCategory, setSelectedCategory] = useState<'Ventilatie' | 'Verwarming' | 'Tapwater' | 'Koeling' | 'Zonne-panelen'>('Verwarming');

  // ----- Helper to fetch installation by category & group -----
  const getInstallation = (cat: keyof InspectionData, group: InstallatieGroup): InstallationBase | undefined => {
    const id = (
      cat === 'verwarming' ? group.verwarmingId :
      cat === 'ventilatie' ? group.ventilatieId :
      cat === 'tapwater' ? group.tapwaterId :
      cat === 'koeling' ? group.koelingId :
      cat === 'zonnepanelen' ? group.zonneId :
      undefined
    ) as string | undefined;
    if (!id) return undefined;
    const arr = (data[cat] as InstallationBase[]) ?? [];
    return arr.find(inst => inst.installation_id === id);
  };

  // ----- Group actions -----
  const handleAddGroup = () => {
    setInstallGroups(prev => [...prev, { groupId: generateUuid() }]);
  };

  const handleCopyGroup = (groupId: string) => {
    const src = installGroups.find(g => g.groupId === groupId);
    if (!src) return;
    const copy: InstallatieGroup = {
      groupId: generateUuid(),
      ventilatieId: src.ventilatieId,
      verwarmingId: src.verwarmingId,
      tapwaterId: src.tapwaterId,
      koelingId: src.koelingId,
      zonneId: src.zonneId,
    };
    setInstallGroups(prev => [...prev, copy]);
  };

  // Helper to delete an installation via backend API
  const deleteInstallation = async (category: string, installationId: string): Promise<void> => {
    const token = localStorage.getItem('token');
    const headers: Record<string, string> = token ? { 'Authorization': `Bearer ${token}` } : {};
    const url = `/api/audits/${data.id}/installations/${category}/${installationId}`;
    const response = await fetch(url, { method: 'DELETE', headers });
    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to delete installation');
    }
  };
  const handleDeleteGroup = (groupId: string) => {
    if (installGroups.length <= 1) return;
    const group = installGroups.find(g => g.groupId === groupId);
    const deletions: Promise<void>[] = [];
    if (group) {
      if (group.verwarmingId) deletions.push(deleteInstallation('verwarming', group.verwarmingId));
      if (group.ventilatieId) deletions.push(deleteInstallation('ventilatie', group.ventilatieId));
      if (group.tapwaterId) deletions.push(deleteInstallation('tapwater', group.tapwaterId));
      if (group.koelingId) deletions.push(deleteInstallation('koeling', group.koelingId));
      if (group.zonneId) deletions.push(deleteInstallation('zonnepanelen', group.zonneId));
    }
    Promise.allSettled(deletions).then(() => {
      setInstallGroups(prev => {
        const newArr = prev.filter(g => g.groupId !== groupId);
        if (activeGroupId === groupId) {
          const remaining = newArr[0];
          setActiveGroupId(remaining?.groupId ?? '');
        }
        return newArr;
      });
    });
  };

  const toggleExpand = (groupId: string) => {
    setExpandedGroupIds(prev => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  // ----- Library lookup -----
  const [isLookupOpen, setIsLookupOpen] = useState(false);
  const [lookupItems, setLookupItems] = useState<any[]>([]);
  const [lookupLoading, setLookupLoading] = useState(false);

  const getLibraryCategory = (): 'verwarming' | 'ventilatie' | 'tapwater' | 'koeling' | 'zonnepanelen' => {
    const c = selectedCategory.toLowerCase();
    return c === 'zonne-panelen' ? 'zonnepanelen' : (c as any);
  };

  const handleOpenLookup = async () => {
    setIsLookupOpen(true);
    setLookupLoading(true);
    try {
      const cat = getLibraryCategory();
      const items = await installationLibraryService.getLibraryItems(cat);
      setLookupItems(items);
    } catch (e: any) {
      alert(e.message || 'Failed to fetch library');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSelectLibraryItem = (item: any) => {
    const cat = getLibraryCategory();
    const displayName = `${item.merk} ${item.type}`;
    const activeGroup = installGroups.find(g => g.groupId === activeGroupId);
    if (!activeGroup) return;
    const setIdAndPath = (field: keyof InstallatieGroup, backendField: string) => {
      const id = activeGroup[field] ?? generateUuid();
      setInstallGroups(prev => prev.map(g => g.groupId === activeGroupId ? { ...g, [field]: id } : g));
      const arr = (data[cat] as InstallationBase[]) ?? [];
      const idx = arr.findIndex(i => i.installation_id === id);
      const path = idx >= 0 ? `${cat}[${idx}].${backendField}` : `${cat}.${backendField}`;
      onChange(path, item[backendField] ?? '');
    };

    // Update friendly name for display (optional)
    // No explicit UI field for name; label generated from backend data.

    if (cat === 'verwarming') {
      setIdAndPath('verwarmingId', 'merk_type');
      onChange('verwarming.systeem', item.systeem || '');
      onChange('verwarming.specs_bcrg', item.verwarm_specs_bcrg || '');
      onChange('verwarming.type_opwekker', item.verwarm_type_opwekker || '');
      onChange('verwarming.distributiemedium', item.verwarm_distributiemedium || '');
      onChange('verwarming.water_temp', item.verwarm_water_temp || '');
      onChange('verwarming.afgiftesysteem', item.verwarm_afgiftesysteem || '');
      onChange('verwarming.regeling', item.verwarm_regeling || '');
    } else if (cat === 'ventilatie') {
      setIdAndPath('ventilatieId', 'merk_type');
      onChange('ventilatie.systeem', item.systeem || '');
      onChange('ventilatie.specs_bcrg', item.vent_specs_bcrg || '');
      onChange('ventilatie.ventilatiesysteem', item.vent_ventilatiesysteem || '');
      onChange('ventilatie.subsysteem', item.vent_subsysteem || '');
      onChange('ventilatie.luchtdichtheid', item.vent_luchtdichtheid || '');
      onChange('ventilatie.ventilatoren', item.vent_ventilatoren || '');
      onChange('ventilatie.type_ventilator', item.vent_type_ventilator || '');
    } else if (cat === 'tapwater') {
      setIdAndPath('tapwaterId', 'merk_type');
      onChange('tapwater.systeem', item.systeem || '');
      onChange('tapwater.specs_bcrg', item.tap_specs_bcrg || '');
      onChange('tapwater.type_installatie', item.tap_type_installatie || '');
      onChange('tapwater.type_opwekker', item.tap_type_opwekker || '');
      onChange('tapwater.afgifte_keuken', item.tap_afgifte_keuken || '');
      onChange('tapwater.afgifte_badkamer', item.tap_afgifte_badkamer || '');
      onChange('tapwater.circulatieleiding', item.tap_circulatieleiding || '');
      onChange('tapwater.dwtw', item.tap_dwtw || '');
    } else if (cat === 'koeling') {
      setIdAndPath('koelingId', 'merk_type');
      onChange('koeling.systeem', item.systeem || '');
      onChange('koeling.specs_bcrg', item.koel_specs_bcrg || '');
      onChange('koeling.type_installatie', item.koel_type_installatie || '');
      onChange('koeling.expansie', item.koel_expansie || '');
      onChange('koeling.distributiemedium', item.koel_distributiemedium || '');
      onChange('koeling.water_temp', item.koel_water_temp || '');
      onChange('koeling.afgiftesysteem', item.koel_afgiftesysteem || '');
      onChange('koeling.regeling', item.koel_regeling || '');
    } else if (cat === 'zonnepanelen') {
      setIdAndPath('zonneId', 'merk_type');
      onChange('zonnepanelen.systeem', item.systeem || '');
      onChange('zonnepanelen.specs_bcrg', item.zon_specs_bcrg || '');
      onChange('zonnepanelen.opp_per_panelen', item.zon_opp_per_panelen || '');
      onChange('zonnepanelen.wattpiekvermogen', item.zon_wattpiekvermogen || '');
      onChange('zonnepanelen.bouwintegratie', item.zon_bouwintegratie || '');
    }
    setIsLookupOpen(false);
  };

  // ----- Card label generation -----
  const getGroupLabel = (group: InstallatieGroup) => {
    const getName = (cat: keyof InspectionData, id?: string) => {
      if (!id) return t(`installations.${cat}` as any);
      const inst = (data[cat] as InstallationBase[])?.find(i => i.installation_id === id);
      return inst?.merk_type || t(`installations.${cat}` as any);
    };
    return `${getName('ventilatie', group.ventilatieId)} | ${getName('verwarming', group.verwarmingId)} | ${getName('tapwater', group.tapwaterId)} | ${getName('koeling', group.koelingId)} | ${getName('zonnepanelen', group.zonneId)}`;
  };

  // ----- Render -----
  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-[#0097a7] text-white p-2 mb-2 flex items-center gap-2 rounded-t-[2px] shadow-sm">
        <div className="w-5 h-5 bg-white/20 rounded-full flex items-center justify-center">
          <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
        </div>
        <h2 className="text-[14px] font-bold tracking-tight">{t('installations.title')}</h2>
      </div>

      <div className="flex gap-1 mb-4">
        <button
          onClick={handleAddGroup}
          className="flex-1 py-1.5 px-4 bg-[#0097a7] hover:bg-[#00838f] text-[12px] font-bold text-white transition-colors rounded-[2px] border-b-2 border-[#006064] flex items-center justify-center gap-2"
        >
          <Plus size={14} /> {t('installations.addNew')}
        </button>
      </div>

      <div className="flex flex-wrap gap-6">
        {installGroups.map(group => (
          <div key={group.groupId} className="w-full max-w-[400px] flex flex-col gap-2">
            <div className="bg-[#e8eaf6] border border-[#c5cae9] rounded-[2px] overflow-hidden shadow-sm">
              <div className="p-3">
                <div className="flex items-center justify-between border-b border-[#c5cae9]/50 pb-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <button
                      onClick={() => toggleExpand(group.groupId)}
                      className="p-0.5 hover:bg-[#0288d1]/10 rounded text-[#0288d1] transition-colors"
                    >
                      {expandedGroupIds[group.groupId] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                    <div className="text-[#0288d1] shrink-0">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C12 2 7 6.5 7 12C7 14.8 9.2 17 12 17C14.8 17 17 14.8 17 12C17 6.5 12 2 12 2ZM12 15C10.3 15 9 13.7 9 12C9 10.3 10.3 9 12 9C13.7 9 15 10.3 15 12C15 13.7 13.7 15 12 15Z" /></svg>
                    </div>
                    <span
                      className="text-[13px] font-bold text-gray-900 truncate cursor-pointer hover:text-[#0288d1] transition-colors"
                      title={getGroupLabel(group)}
                      onClick={() => toggleExpand(group.groupId)}
                    >
                      {getGroupLabel(group)}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 ml-2 shrink-0">
                    <button
                      onClick={() => { setActiveGroupId(group.groupId); setSelectedCategory('Verwarming'); }}
                      className="p-1 text-[#0288d1] hover:bg-[#0288d1]/10 rounded transition-colors"
                      title={t('installations.edit')}
                    >
                      <Edit3 size={12} />
                    </button>
                    <button
                      onClick={() => handleCopyGroup(group.groupId)}
                      className="p-1 text-[#0288d1] hover:bg-[#0288d1]/10 rounded transition-colors"
                      title={t('installations.copy')}
                    >
                      <Copy size={12} />
                    </button>
                    <button
                      onClick={() => handleDeleteGroup(group.groupId)}
                      className="p-1 text-red-500 hover:bg-red-50 rounded transition-colors"
                      title={t('installations.delete')}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
                <AnimatePresence>
                  {expandedGroupIds[group.groupId] && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <div className="space-y-0.5 ml-2">
                        <div className="p-1 rounded">
                          <div className="flex justify-between items-center">
                            <span className="text-[12px] text-gray-800 italic font-medium">{t('installations.ventilatie')}</span>
                            <span className="text-[12px] text-gray-700">{t('installations.systemTypes.individual')}</span>
                          </div>
                        </div>

                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>

*/
const InstallatieView: React.FC<InstallatieViewProps> = ({ data, onChange }) => {
  const { t } = useLanguage();
  const [view, setView] = useState<'overview' | 'detail' | 'table'>('overview');
  const [selectedCategory, setSelectedCategory] = useState('Verwarming');
  const [installations, setInstallations] = useState([
    { 
      id: '1', 
      ventilatieName: data.ventilatie?.[0]?.merk_type || 'Itho Daalderop CVE-S',
      verwarmingName: data.verwarming?.[0]?.merk_type || 'Nefit Trendline HRC30',
      tapwaterName: data.tapwater?.[0]?.merk_type || 'Nefit Trendline (Interne)',
      koelingName: data.koeling?.[0]?.merk_type || 'Niet aanwezig',
      zonneName: data.zonnepanelen?.[0]?.merk_type || 'JA Solar Mono'
    }
  ]);
  const [activeInstallatieId, setActiveInstallatieId] = useState<string | null>('1');
  const [ventilatorSelection, setVentilatorSelection] = useState<string>('Nominaal vermogen');
  const [ventSysteemType, setVentSysteemType] = useState<string>(
    data.ventilatie?.ventilatiesysteem && data.ventilatie.ventilatiesysteem.toUpperCase().includes('D') ? 'D' : 'C'
  );
  const [tapwaterSource, setTapwaterSource] = useState<string>(
    data.tapwater?.systeem || 'Gecombineerd met CV'
  );
  const [pvType, setPvType] = useState<string>('PV-panelen');
  const [ventilationSystemType, setVentilationSystemType] = useState<string>(data.ventilatie?.systeem || '');
  // Adjust select value and change handling for ventilation category
  const systemValue = selectedCategory === 'Ventilatie' ? ventilationSystemType : heatingSystemType;
  const handleSystemChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (selectedCategory === 'Ventilatie') {
      setVentilationSystemType(val);
      onChange('ventilatie.systeem', val);
    } else {
      setHeatingSystemType(val);
      const path = selectedCategory === 'Tapwater' ? 'tapwater.type_toestel' : selectedCategory === 'Koeling' ? 'koeling.type_installatie' : 'verwarming.type_toestel';
      onChange(path, val);
    }
  };

  const [heatingSystemType, setHeatingSystemType] = useState<string>(
    data.verwarming?.type_toestel || 'Individueel'
  );
  const [distributieMedium, setDistributieMedium] = useState<string>(
    data.verwarming?.distributiemedium || 'Water'
  );
  const [expandedInstIds, setExpandedInstIds] = useState<Record<string, boolean>>({ '1': true });

  const [isLookupOpen, setIsLookupOpen] = useState(false);
  const [lookupItems, setLookupItems] = useState<any[]>([]);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupSearch, setLookupSearch] = useState('');

  const getLibraryCategory = (): 'verwarming' | 'ventilatie' | 'tapwater' | 'koeling' | 'zonnepanelen' => {
    const cat = selectedCategory.toLowerCase();
    if (cat === 'zonne-panelen') return 'zonnepanelen';
    return cat as any;
  };

  const handleOpenLookup = async () => {
    setIsLookupOpen(true);
    setLookupLoading(true);
    setLookupSearch('');
    try {
      const cat = getLibraryCategory();
      const items = await installationLibraryService.getLibraryItems(cat);
      setLookupItems(items);
    } catch (err: any) {
      alert(err.message || 'Fout bij het ophalen van bibliotheekgegevens');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleSelectLibraryItem = (item: any) => {
    const cat = getLibraryCategory();
    const displayName = `${item.merk} ${item.type}`;
    
    if (!activeInstallatieId) return;

    if (cat === 'verwarming') {
      updateComponentName(activeInstallatieId, 'verwarmingName', displayName);
      onChange('verwarming.merk_type', displayName);
      onChange('verwarming.systeem', item.systeem || '');
      onChange('verwarming.specs_bcrg', item.verwarm_specs_bcrg || '');
      onChange('verwarming.type_opwekker', item.verwarm_type_opwekker || '');
      onChange('verwarming.distributiemedium', item.verwarm_distributiemedium || '');
      onChange('verwarming.water_temp', item.verwarm_water_temp || '');
      onChange('verwarming.afgiftesysteem', item.verwarm_afgiftesysteem || '');
      onChange('verwarming.regeling', item.verwarm_regeling || '');
    } else if (cat === 'ventilatie') {
      updateComponentName(activeInstallatieId, 'ventilatieName', displayName);
      onChange('ventilatie.merk_type', displayName);
      onChange('ventilatie.systeem', item.systeem || '');
      onChange('ventilatie.specs_bcrg', item.vent_specs_bcrg || '');
      onChange('ventilatie.ventilatiesysteem', item.vent_ventilatiesysteem || '');
      onChange('ventilatie.subsysteem', item.vent_subsysteem || '');
      onChange('ventilatie.luchtdichtheid', item.vent_luchtdichtheid || '');
      onChange('ventilatie.ventilatoren', item.vent_ventilatoren || '');
      onChange('ventilatie.type_ventilator', item.vent_type_ventilator || '');
    } else if (cat === 'tapwater') {
      updateComponentName(activeInstallatieId, 'tapwaterName', displayName);
      onChange('tapwater.merk_type', displayName);
      onChange('tapwater.systeem', item.systeem || '');
      onChange('tapwater.specs_bcrg', item.tap_specs_bcrg || '');
      onChange('tapwater.type_installatie', item.tap_type_installatie || '');
      onChange('tapwater.type_opwekker', item.tap_type_opwekker || '');
      onChange('tapwater.afgifte_keuken', item.tap_afgifte_keuken || '');
      onChange('tapwater.afgifte_badkamer', item.tap_afgifte_badkamer || '');
      onChange('tapwater.circulatieleiding', item.tap_circulatieleiding || '');
      onChange('tapwater.dwtw', item.tap_dwtw || '');
    } else if (cat === 'koeling') {
      updateComponentName(activeInstallatieId, 'koelingName', displayName);
      onChange('koeling.merk_type', displayName);
      onChange('koeling.systeem', item.systeem || '');
      onChange('koeling.specs_bcrg', item.koel_specs_bcrg || '');
      onChange('koeling.type_installatie', item.koel_type_installatie || '');
      onChange('koeling.expansie', item.koel_expansie || '');
      onChange('koeling.distributiemedium', item.koel_distributiemedium || '');
      onChange('koeling.water_temp', item.koel_water_temp || '');
      onChange('koeling.afgiftesysteem', item.koel_afgiftesysteem || '');
      onChange('koeling.regeling', item.koel_regeling || '');
    } else if (cat === 'zonnepanelen') {
      updateComponentName(activeInstallatieId, 'zonneName', displayName);
      onChange('zonnepanelen.merk_type', displayName);
      onChange('zonnepanelen.systeem', item.systeem || '');
      onChange('zonnepanelen.specs_bcrg', item.zon_specs_bcrg || '');
      onChange('zonnepanelen.opp_per_panelen', item.zon_opp_per_panelen || '');
      onChange('zonnepanelen.wattpiekvermogen', item.zon_wattpiekvermogen || '');
      onChange('zonnepanelen.bouwintegratie', item.zon_bouwintegratie || '');
    }
    setIsLookupOpen(false);
  };

  const categories = [
    { id: 'Ventilatie', label: t('installations.ventilatie') },
    { id: 'Verwarming', label: t('installations.verwarming') },
    { id: 'Tapwater', label: t('installations.tapwater.title') },
    { id: 'Koeling', label: t('installations.koeling') },
    { id: 'Zonne-panelen', label: t('installations.zonneEnergie') },
  ];

  const toggleExpand = (id: string) => {
    setExpandedInstIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddInstallatie = () => {
    const newId = Date.now().toString();
    setInstallations([...installations, { 
      id: newId, 
      ventilatieName: 'Ventilatie',
      verwarmingName: 'Verwarming',
      tapwaterName: 'Tapwater',
      koelingName: 'Koeling',
      zonneName: 'Zonne-panelen'
    }]);
  };

  const handleCopyInstallatie = (id: string) => {
    const instToCopy = installations.find(inst => inst.id === id);
    if (instToCopy) {
      const newId = Date.now().toString();
      setInstallations([...installations, { ...instToCopy, id: newId }]);
    }
  };

  const handleDeleteInstallatie = (id: string) => {
    if (installations.length > 1) {
      setInstallations(installations.filter(inst => inst.id !== id));
    }
  };

  const getFullName = (inst: any) => {
    const vent = inst.ventilatieName === 'Ventilatie' ? t('installations.ventilatie') : (inst.ventilatieName || t('installations.ventilatie'));
    const verw = inst.verwarmingName === 'Verwarming' ? t('installations.verwarming') : (inst.verwarmingName || t('installations.verwarming'));
    const tap = inst.tapwaterName === 'Tapwater' ? t('installations.tapwaterLabel') : (inst.tapwaterName || t('installations.tapwaterLabel'));
    const koel = inst.koelingName === 'Koeling' ? t('installations.koeling') : (inst.koelingName || t('installations.koeling'));
    const zon = inst.zonneName === 'Zonne-panelen' ? t('installations.zonneEnergie') : (inst.zonneName || t('installations.zonneEnergie'));
    return `${vent}_${verw}_${tap}_${koel}_${zon}`;
  };

  const updateComponentName = (id: string, field: string, value: string) => {
    setInstallations(prev => prev.map(inst => inst.id === id ? { ...inst, [field]: value || field.replace('Name', '').charAt(0).toUpperCase() + field.replace('Name', '').slice(1) } : inst));
    
    const fieldToPathMap: Record<string, string> = {
      ventilatieName: 'ventilatie.merk_type',
      verwarmingName: 'verwarming.merk_type',
      tapwaterName: 'tapwater.merk_type',
      koelingName: 'koeling.merk_type',
      zonneName: 'zonnepanelen.merk_type',
    };
    if (fieldToPathMap[field]) {
      onChange(fieldToPathMap[field], value);
    }
  };

  const getActiveInstallatieName = () => {
    const inst = installations.find(i => i.id === activeInstallatieId);
    return inst ? getFullName(inst) : 'Ventilatie_Verwarming_Tapwater_Koeling_Zonne-panelen';
  };

  const getFieldFlag = (fieldKey: string): 'critical' | 'moderate' | 'confirmed' | null => {
    try {
      let currentFlagsStr = '{}';
      if (selectedCategory === 'Verwarming') {
        currentFlagsStr = data.verwarming?.field_flags || '{}';
      } else if (selectedCategory === 'Ventilatie') {
        currentFlagsStr = data.ventilatie?.field_flags || '{}';
      } else if (selectedCategory === 'Tapwater') {
        currentFlagsStr = data.tapwater?.field_flags || '{}';
      } else if (selectedCategory === 'Koeling') {
        currentFlagsStr = data.koeling?.field_flags || '{}';
      } else if (selectedCategory === 'Zonne-panelen') {
        currentFlagsStr = data.zonnepanelen?.field_flags || '{}';
      }
      const parsedFlags = typeof currentFlagsStr === 'string' ? JSON.parse(currentFlagsStr) : currentFlagsStr;
      return parsedFlags[fieldKey] || null;
    } catch (err) {
      return null;
    }
  };

  const handleFlagChange = (fieldKey: string, flag: 'critical' | 'moderate' | 'confirmed' | null) => {
    try {
      let currentFlagsStr = '{}';
      let pathPrefix = '';
      if (selectedCategory === 'Verwarming') {
        currentFlagsStr = data.verwarming?.field_flags || '{}';
        pathPrefix = 'verwarming';
      } else if (selectedCategory === 'Ventilatie') {
        currentFlagsStr = data.ventilatie?.field_flags || '{}';
        pathPrefix = 'ventilatie';
      } else if (selectedCategory === 'Tapwater') {
        currentFlagsStr = data.tapwater?.field_flags || '{}';
        pathPrefix = 'tapwater';
      } else if (selectedCategory === 'Koeling') {
        currentFlagsStr = data.koeling?.field_flags || '{}';
        pathPrefix = 'koeling';
      } else if (selectedCategory === 'Zonne-panelen') {
        currentFlagsStr = data.zonnepanelen?.field_flags || '{}';
        pathPrefix = 'zonnepanelen';
      }
      
      const parsedFlags = typeof currentFlagsStr === 'string' ? JSON.parse(currentFlagsStr) : currentFlagsStr;
      const newFlags = { ...parsedFlags };
      if (flag === null) {
        delete newFlags[fieldKey];
      } else {
        newFlags[fieldKey] = flag;
      }
      
      const jsonStr = JSON.stringify(newFlags);
      onChange(`${pathPrefix}.field_flags`, jsonStr);
    } catch (err) {
      console.error('Error updating field flags:', err);
    }
  };

  const getInputClass = (fieldKey: string, baseClass: string = 'input-field') => {
    const flag = getFieldFlag(fieldKey);
    if (flag === 'critical') return `${baseClass} !border-red-500 focus:!border-red-600 focus:!ring-red-100`;
    if (flag === 'moderate') return `${baseClass} !border-amber-500 focus:!border-amber-600 focus:!ring-amber-100`;
    if (flag === 'confirmed') return `${baseClass} !border-green-500 focus:!border-green-600 focus:!ring-green-100`;
    return baseClass;
  };

  if (view === 'overview') {
    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
        {/* Header Bar */}
        <div className="bg-[#0097a7] text-white p-2 mb-2 flex items-center gap-2 rounded-t-[2px] shadow-sm">
          <div className="w-5 h-5 bg-white/20 rounded-full flex items-center justify-center">
            <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
          </div>
          <h2 className="text-[14px] font-bold tracking-tight">{t('installations.title')}</h2>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-1 mb-4">
          <button 
            onClick={handleAddInstallatie}
            className="flex-1 py-1.5 px-4 bg-[#0097a7] hover:bg-[#00838f] text-[12px] font-bold text-white transition-colors rounded-[2px] border-b-2 border-[#006064] flex items-center justify-center gap-2"
          >
            <Plus size={14} /> {t('installations.addNew')}
          </button>
        </div>

        <div className="flex flex-wrap gap-6">
          {installations.map((inst) => (
            <div key={inst.id} className="w-full max-w-[400px] flex flex-col gap-2">
              {/* Installation Summary Card */}
              <div className="bg-[#e8eaf6] border border-[#c5cae9] rounded-[2px] overflow-hidden shadow-sm">
                <div className="p-3">
                  <div className="flex items-center justify-between border-b border-[#c5cae9]/50 pb-2 mb-3">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <button 
                        onClick={() => toggleExpand(inst.id)}
                        className="p-0.5 hover:bg-[#0288d1]/10 rounded text-[#0288d1] transition-colors"
                      >
                        {expandedInstIds[inst.id] ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>
                      <div className="text-[#0288d1] shrink-0">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 2C12 2 7 6.5 7 12C7 14.8 9.2 17 12 17C14.8 17 17 14.8 17 12C17 6.5 12 2 12 2ZM12 15C10.3 15 9 13.7 9 12C9 10.3 10.3 9 12 9C13.7 9 15 10.3 15 12C15 13.7 13.7 15 12 15Z" />
                        </svg>
                      </div>
                      <span 
                        className="text-[13px] font-bold text-gray-900 truncate cursor-pointer hover:text-[#0288d1] transition-colors" 
                        title={getFullName(inst)}
                        onClick={() => toggleExpand(inst.id)}
                      >
                        {getFullName(inst)}
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 ml-2 shrink-0">
                      <button 
                        onClick={() => { setActiveInstallatieId(inst.id); setView('detail'); }}
                        className="p-1 text-[#0288d1] hover:bg-[#0288d1]/10 rounded transition-colors"
                        title={t('installations.edit')}
                      >
                        <Edit3 size={12} />
                      </button>
                      <button 
                        onClick={() => handleCopyInstallatie(inst.id)}
                        className="p-1 text-[#0288d1] hover:bg-[#0288d1]/10 rounded transition-colors"
                        title={t('installations.copy')}
                      >
                        <Copy size={12} />
                      </button>
                      <button 
                        onClick={() => handleDeleteInstallatie(inst.id)}
                        className="p-1 text-red-500 hover:bg-red-50 rounded transition-colors"
                        title={t('installations.delete')}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>

                  <AnimatePresence>
                    {expandedInstIds[inst.id] && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: 'easeInOut' }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-0.5 ml-2">
                          <div 
                            className="p-1 rounded"
                          >
                            <div className="flex justify-between items-center">
                              <span className="text-[12px] text-gray-800 italic font-medium">{t('installations.ventilatie')}</span>
                              <span className="text-[12px] text-gray-700">{t('installations.systemTypes.individual')}</span>
                            </div>
                            <div className="pl-4 text-[11px] text-gray-600">
                              <div>{t('installations.brand')} <span className="ml-12">Orcon</span></div>
                            </div>
                          </div>

                          <div 
                            className="p-1 rounded"
                          >
                            <div className="flex justify-between items-center">
                              <span className="text-[12px] text-gray-800 italic font-medium">{t('installations.verwarming')}</span>
                              <span className="text-[12px] text-gray-700">{t('installations.systemTypes.individual')}</span>
                            </div>
                            <div className="pl-4 text-[11px] text-gray-600">
                              <div>{t('installations.heating.generator1')} <span className="ml-8">{t('installations.generatorTypes.gasBoiler')}</span></div>
                              <div>{t('installations.heating.distributionType')} <span className="ml-10">{t('installations.heating.mediumWater')}</span></div>
                            </div>
                          </div>

                          <div 
                            className="p-1 rounded"
                          >
                            <div className="flex justify-between items-center">
                              <span className="text-[12px] text-gray-800 italic font-medium">{t('installations.tapwater.title')}</span>
                              <span className="text-[12px] text-gray-700">{t('installations.systemTypes.individual')}</span>
                            </div>
                            <div className="pl-4 text-[11px] text-gray-600">
                              <div>{t('installations.tapwater.generatorType')} <span className="ml-16">{t('installations.tapwater.completeDevice')}</span></div>
                              <div>{t('installations.tapwater.generatorTypeAbbr')} <span className="ml-14">{t('installations.generatorTypes.electricHP')}</span></div>
                              <div>{t('installations.tapwater.circulationPipePresent')} <span className="ml-2">{t('common.no')}</span></div>
                            </div>
                          </div>

                          <div 
                            className="p-1 rounded"
                          >
                            <div className="flex justify-between items-center">
                              <span className="text-[12px] text-gray-800 italic font-medium">{t('installations.koeling')}</span>
                              <span className="text-[12px] text-gray-700">{t('installations.systemTypes.individual')}</span>
                            </div>
                            <div className="pl-4 text-[11px] text-gray-600">
                              <div>{t('installations.heating.generator1')}</div>
                              <div>{t('installations.heating.distributionType')} <span className="ml-10">{t('installations.heating.mediumWater')}</span></div>
                            </div>
                          </div>

                          <div 
                            className="p-1 rounded"
                          >
                            <div className="flex justify-between items-center">
                              <span className="text-[12px] text-gray-800 italic font-medium">{t('installations.solar.title1')}</span>
                              <span className="text-[12px] text-gray-700">{t('installations.solar.sysPv')}</span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (view === 'table') {
    return (
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center gap-4 mb-4">
          <button 
            onClick={() => setView('overview')}
            className="text-primary hover:underline text-sm font-medium flex items-center gap-1"
          >
            <ArrowLeft size={14} /> {t('installations.backToOverview')}
          </button>
          <h2 className="text-[14px] font-bold text-gray-800">{t('installations.editAllInstallations')}</h2>
        </div>

        <div className="bg-white border border-gray-200 rounded-sm overflow-hidden shadow-sm">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-4 py-3 text-left text-[11px] font-bold text-gray-500 uppercase tracking-wider">{t('installations.name')}</th>
                <th className="px-4 py-3 text-left text-[11px] font-bold text-gray-500 uppercase tracking-wider">{t('installations.system')}</th>
                <th className="px-4 py-3 text-left text-[11px] font-bold text-gray-500 uppercase tracking-wider">{t('installations.deviceCount')}</th>
                <th className="px-4 py-3 text-center text-[11px] font-bold text-gray-500 uppercase tracking-wider">{t('installations.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {installations.map((inst) => (
                <tr key={inst.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-4 py-2">
                    <div className="text-[13px] font-bold text-gray-900">
                      {getFullName(inst)}
                    </div>
                  </td>
                  <td className="px-4 py-2">
                    <select className="w-full px-2 py-1 text-[13px] border border-gray-200 rounded focus:ring-1 focus:ring-primary focus:border-primary outline-none bg-transparent">
                      <option value="Individueel">{t('installations.systemTypes.individual')}</option>
                      <option value="Collectief">{t('installations.systemTypes.collective')}</option>
                      <option value="Stadsverwarming">{t('installations.generatorTypes.thirdPartyHeat')}</option>
                    </select>
                  </td>
                  <td className="px-4 py-2">
                    <input 
                      type="number" 
                      className="w-40 px-2 py-1 text-[13px] border border-gray-200 rounded focus:ring-1 focus:ring-primary focus:border-primary outline-none" 
                      defaultValue="1" 
                    />
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex items-center justify-center gap-2">
                      <button 
                        onClick={() => handleCopyInstallatie(inst.id)}
                        className="p-1.5 text-gray-400 hover:text-primary hover:bg-primary/5 rounded transition-colors"
                        title={t('installations.copy')}
                      >
                        <Copy size={14} />
                      </button>
                      <button 
                        onClick={() => handleDeleteInstallatie(inst.id)}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-55 rounded transition-colors"
                        title={t('installations.delete')}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end">
             <button 
              onClick={handleAddInstallatie}
              className="px-4 py-2 bg-primary text-white text-[12px] font-bold rounded shadow-sm hover:bg-primary/90 flex items-center gap-2 trasition-all"
            >
              <Plus size={16} /> {t('installations.addAnother')}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-4 mb-4">
        <button 
          onClick={() => setView('overview')}
          className="text-primary hover:underline text-sm font-medium flex items-center gap-1"
        >
          &larr; {t('installations.backToOverview')}
        </button>
        <h2 className="text-[14px] font-bold text-gray-800">{getActiveInstallatieName()} &gt; {selectedCategory}</h2>
      </div>

      <div className="flex gap-6">
        {/* Sidebar Navigation */}
        <div className="w-40 shrink-0 bg-white border border-gray-200 rounded-sm overflow-hidden h-fit shadow-sm sticky top-4">
          <div className="bg-gray-50 px-4 py-2 border-b border-gray-200">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{t('installations.parts')}</span>
          </div>
          <nav className="flex flex-col">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-3 text-left text-sm transition-colors border-l-4 ${
                  selectedCategory === cat.id
                    ? 'bg-primary/5 text-primary border-primary font-bold'
                    : 'text-gray-600 border-transparent hover:bg-gray-50 hover:text-gray-900 font-medium'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Main Content Area */}
        <div className="flex-1 max-w-2xl">
          <div className="bg-white p-4 border border-gray-200 mb-4 rounded-sm space-y-3">
            <FieldGroup 
              label={t('installations.system')}
              flagValue={getFieldFlag(
                selectedCategory === 'Tapwater' ? 'systeem' :
                selectedCategory === 'Koeling' ? 'systeem' :
                selectedCategory === 'Verwarming' ? 'systeem' :
                'systeem'
              )}
              onFlagChange={(flag) => handleFlagChange(
                selectedCategory === 'Tapwater' ? 'systeem' :
                selectedCategory === 'Koeling' ? 'systeem' :
                selectedCategory === 'Verwarming' ? 'systeem' :
                'systeem',
                flag
              )}
            >
              <select 
                className={getInputClass(
                  selectedCategory === 'Tapwater' ? 'systeem' :
                  selectedCategory === 'Koeling' ? 'systeem' :
                  selectedCategory === 'Verwarming' ? 'systeem' :
                  'systeem'
                )}
                value={heatingSystemType}
                onChange={(e) => {
                  const val = e.target.value;
                  setHeatingSystemType(val);
                  const path = selectedCategory === 'Tapwater' ? 'tapwater.type_toestel' : selectedCategory === 'Koeling' ? 'koeling.type_installatie' : 'verwarming.type_toestel';
                  onChange(path, val);
                }}
              >
                {selectedCategory === 'Tapwater' ? (
                  <>
                    <option value="Individueel">{t('installations.systemTypes.individual')}</option>
                    <option value="Gemeenschappelijk/collectief">{t('installations.systemTypes.collective')}</option>
                    <option value="Externe warmtelevering via een afleverset individueel">{t('installations.systemTypes.externalIndividual')}</option>
                    <option value="Externe warmtelevering via een afleverset gemeenschappelijk (centraal)">{t('installations.systemTypes.externalCollective')}</option>
                  </>
                ) : selectedCategory === 'Koeling' ? (
                  <>
                    <option value="Individueel">{t('installations.systemTypes.individual')}</option>
                    <option value="Ge/collectief">{t('installations.systemTypes.coolingCollective')}</option>
                    <option value="Koudelevering derden">{t('installations.systemTypes.coolingThirdParty')}</option>
                    <option value="Koudelevering derden ge">{t('installations.systemTypes.coolingThirdPartyCollective')}</option>
                  </>
                ) : (
                  <>
                    <option value="Individueel">{t('installations.systemTypes.individual')}</option>
                    <option value="Gemeenschappelijk/collectief">{t('installations.systemTypes.collective')}</option>
                    <option value="Warmtelevering derden individueel">{t('installations.systemTypes.heatingThirdPartyIndividual')}</option>
                    <option value="Warmtelevering derden gemeenschappelijk">{t('installations.systemTypes.heatingThirdPartyCollective')}</option>
                  </>
                )}
              </select>
            </FieldGroup>
            <FieldGroup 
              label={t('installations.identicalSystemsCount')}
              flagValue={getFieldFlag('identicalSystemsCount')}
              onFlagChange={(flag) => handleFlagChange('identicalSystemsCount', flag)}
            >
              <input type="text" className={getInputClass('identicalSystemsCount')} placeholder={t('installations.devicePlaceholder')} />
            </FieldGroup>
            <FieldGroup 
              label={t('structural.brandAndType')}
              flagValue={getFieldFlag(
                selectedCategory === 'Verwarming' ? 'verwarmMerkType' :
                selectedCategory === 'Ventilatie' ? 'ventMerkType' :
                selectedCategory === 'Tapwater' ? 'tapMerkType' :
                selectedCategory === 'Koeling' ? 'koelMerkType' :
                'zonMerkType'
              )}
              onFlagChange={(flag) => handleFlagChange(
                selectedCategory === 'Verwarming' ? 'verwarmMerkType' :
                selectedCategory === 'Ventilatie' ? 'ventMerkType' :
                selectedCategory === 'Tapwater' ? 'tapMerkType' :
                selectedCategory === 'Koeling' ? 'koelMerkType' :
                'zonMerkType',
                flag
              )}
            >
                <div className="flex gap-1 items-center">
                  <input 
                    className={getInputClass(
                      selectedCategory === 'Verwarming' ? 'verwarmMerkType' :
                      selectedCategory === 'Ventilatie' ? 'ventMerkType' :
                      selectedCategory === 'Tapwater' ? 'tapMerkType' :
                      selectedCategory === 'Koeling' ? 'koelMerkType' :
                      'zonMerkType',
                      'input-field flex-1'
                    )} 
                    placeholder={
                      selectedCategory === 'Verwarming' ? t('installations.placeholderNefit') :
                      selectedCategory === 'Ventilatie' ? t('installations.placeholderZehnder') :
                      selectedCategory === 'Tapwater' ? t('installations.placeholderItho') :
                      selectedCategory === 'Koeling' ? t('installations.placeholderDaikin') :
                      selectedCategory === 'Zonne-panelen' ? t('installations.placeholderJinko') :
                      t('structural.brandAndType')
                    }
                    value={
                      activeInstallatieId ? (
                        selectedCategory === 'Verwarming' ? (installations.find(i => i.id === activeInstallatieId)?.verwarmingName || '') :
                        selectedCategory === 'Ventilatie' ? (installations.find(i => i.id === activeInstallatieId)?.ventilatieName || '') :
                        selectedCategory === 'Tapwater' ? (installations.find(i => i.id === activeInstallatieId)?.tapwaterName || '') :
                        selectedCategory === 'Koeling' ? (installations.find(i => i.id === activeInstallatieId)?.koelingName || '') :
                        selectedCategory === 'Zonne-panelen' ? (installations.find(i => i.id === activeInstallatieId)?.zonneName || '') :
                        ''
                      ) : ''
                    }
                    onChange={(e) => {
                      if (!activeInstallatieId) return;
                      const fieldMap: Record<string, string> = {
                        'Verwarming': 'verwarmingName',
                        'Ventilatie': 'ventilatieName',
                        'Tapwater': 'tapwaterName',
                        'Koeling': 'koelingName',
                        'Zonne-panelen': 'zonneName'
                      };
                      updateComponentName(activeInstallatieId, fieldMap[selectedCategory], e.target.value);
                    }}
                  />
                  <button 
                    type="button"
                    onClick={handleOpenLookup}
                    className="h-full px-3 py-2 bg-[#0097a7] text-white text-[10px] font-bold rounded-sm hover:bg-[#00838f] transition-colors flex items-center gap-1 shadow-xs"
                    title={t('installations.lookup') || 'Zoeken'}
                  >
                    <Edit3 size={12} /> {t('installations.lookup') || 'Zoeken'}
                  </button>
                </div>
            </FieldGroup>
          </div>

        {selectedCategory === 'Verwarming' && (
          <CollapsibleSection title={t('installations.verwarming')} showHeader={false}>
            <div className="space-y-6">
              {/* Basis Gegevens */}
              <div className="bg-gray-50/50 p-3 rounded-sm border border-gray-100">
                <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">{t('installations.heating.basicData')}</h3>
                <div className="grid grid-cols-2 gap-4">
                  {/* Questions removed from here to avoid duplication with top-level questions */}
                </div>
              </div>

              {/* Opwekkers Section */}
              <div className="bg-white p-3 rounded-sm border border-blue-100 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-[#0097a7]"></div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-[11px] font-bold text-[#0097a7] uppercase tracking-wider">{t('installations.heating.generatorDetails')}</h3>
                  <span className="text-[9px] bg-[#0097a7]/10 text-[#0097a7] px-1.5 py-0.5 rounded font-bold">{t('installations.heating.generator1')}</span>
                </div>
                <div className="space-y-3">
                  {/* Merk & Type moved to top-level division */}
                  <div className="grid grid-cols-2 gap-4">
                    <FieldGroup 
                      label={t('installations.heating.installationYear')}
                      flagValue={getFieldFlag('verwarmInstallationYear')}
                      onFlagChange={(flag) => handleFlagChange('verwarmInstallationYear', flag)}
                    >
                      <input type="number" className={getInputClass('verwarmInstallationYear')} placeholder="2018" />
                    </FieldGroup>
                    <FieldGroup 
                      label={t('installations.heating.generatorType')}
                      flagValue={getFieldFlag('verwarmTypeopwekker')}
                      onFlagChange={(flag) => handleFlagChange('verwarmTypeopwekker', flag)}
                    >
                      <select className={getInputClass('verwarmTypeopwekker')} defaultValue="Gasgestookte ketel">
                        {(heatingSystemType === 'Individueel' || heatingSystemType === 'Gemeenschappelijk/collectief') ? (
                          <>
                            <option value="Lokale gaskachel">{t('installations.generatorTypes.localGasStove')}</option>
                            <option value="Lokale oliekachel">{t('installations.generatorTypes.localOilStove')}</option>
                            <option value="Elektrische verwarming">{t('installations.generatorTypes.electricHeating')}</option>
                            <option value="Moederhaard">{t('installations.generatorTypes.motherFireplace')}</option>
                            <option value="Gasgestookte ketel">{t('installations.generatorTypes.gasBoiler')}</option>
                            <option value="Oliegestookte ketel">{t('installations.generatorTypes.oilBoiler')}</option>
                            <option value="WKK">{t('installations.generatorTypes.chp')}</option>
                            <option value="Warmtepomp gasinjectie">{t('installations.generatorTypes.gasInjectionHP')}</option>
                            <option value="Warmtepomp gasmotor">{t('installations.generatorTypes.gasEngineHP')}</option>
                            <option value="Warmtepomp elektrisch">{t('installations.generatorTypes.electricHP')}</option>
                            <option value="Biomassakachel">{t('installations.generatorTypes.biomassStove')}</option>
                            <option value="Biomassaketel handmatig gestookt">{t('installations.generatorTypes.biomassBoilerManual')}</option>
                            <option value="Biomassaketel automatisch gestookt">{t('installations.generatorTypes.biomassBoilerAuto')}</option>
                          </>
                        ) : (
                          <>
                            <option value="Warmtelevering derden">{t('installations.generatorTypes.thirdPartyHeat')}</option>
                          </>
                        )}
                      </select>
                    </FieldGroup>
                  </div>
                  {(heatingSystemType === 'Warmtelevering derden individueel' || heatingSystemType === 'Warmtelevering derden gemeenschappelijk') && (
                    <>
                      <FieldGroup 
                        label={t('installations.heating.distributionMedium')}
                        flagValue={getFieldFlag('verwarmDistributiemedium')}
                        onFlagChange={(flag) => handleFlagChange('verwarmDistributiemedium', flag)}
                      >
                        <select 
                          className={getInputClass('verwarmDistributiemedium')}
                          value={distributieMedium}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDistributieMedium(val);
                            onChange('installations.verwarmDistributiemedium', val);
                          }}
                        >
                          <option value="Water">{t('installations.heating.mediumWater')}</option>
                          <option value="Local">{t('installations.heating.mediumLocal')}</option>
                        </select>
                      </FieldGroup>
                      {distributieMedium === 'Water' && (
                        <>
                          <FieldGroup 
                            label={t('installations.heating.waterFlowTemp')}
                            flagValue={getFieldFlag('verwarmWatertemperatuur')}
                            onFlagChange={(flag) => handleFlagChange('verwarmWatertemperatuur', flag)}
                          >
                            <select className={getInputClass('verwarmWatertemperatuur')}>
                              <option>30/27 °C</option>
                              <option>35/30 °C</option>
                              <option>40/35 °C</option>
                              <option>45/40 °C</option>
                              <option>50/42 °C</option>
                              <option>55/47 °C</option>
                              <option>60/50 °C</option>
                              <option>65/55 °C</option>
                              <option>70/60 °C</option>
                              <option>75/65 °C</option>
                              <option>80/60 °C</option>
                              <option>90/70 °C</option>
                            </select>
                          </FieldGroup>
                          <FieldGroup 
                            label={t('installations.heating.distributionType')}
                            flagValue={getFieldFlag('verwarmDistributietype')}
                            onFlagChange={(flag) => handleFlagChange('verwarmDistributietype', flag)}
                          >
                            <select className={getInputClass('verwarmDistributietype')}>
                              <option value="Tweepijpsysteem">{t('installations.heating.twoPipe')}</option>
                              <option value="Eenpijpsysteem">{t('installations.heating.onePipe')}</option>
                            </select>
                          </FieldGroup>
                        </>
                      )}
                    </>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    <FieldGroup 
                      label={t('installations.heating.hrClass')}
                      flagValue={getFieldFlag('verwarmHrClass')}
                      onFlagChange={(flag) => handleFlagChange('verwarmHrClass', flag)}
                    >
                      <select className={getInputClass('verwarmHrClass')}>
                        <option value="Onbekend">{t('general.options.onbekend')}</option>
                        <option value="HR-107">HR-107</option>
                        <option value="HR-104">HR-104</option>
                        <option value="VR-ketel">{t('installations.heating.vrBoiler')}</option>
                        <option value="Verbeterd rendement">{t('installations.heating.improvedEfficiency')}</option>
                        <option value="Niet-condenserend">{t('installations.heating.nonCondensing')}</option>
                      </select>
                    </FieldGroup>
                    <FieldGroup 
                      label={t('installations.heating.nominalPower')}
                      flagValue={getFieldFlag('verwarmNominalPower')}
                      onFlagChange={(flag) => handleFlagChange('verwarmNominalPower', flag)}
                    >
                      <div className="flex items-center gap-2">
                        <input type="number" className={getInputClass('verwarmNominalPower')} placeholder="24" />
                        <span className="text-[11px] text-gray-400 font-bold">kW</span>
                      </div>
                    </FieldGroup>
                  </div>
                  <FieldGroup 
                    label={t('installations.heating.installationLocation')}
                    flagValue={getFieldFlag('verwarmInstallationLocation')}
                    onFlagChange={(flag) => handleFlagChange('verwarmInstallationLocation', flag)}
                  >
                    <input className={getInputClass('verwarmInstallationLocation')} placeholder={t('installations.heating.locationPlaceholder')} />
                  </FieldGroup>
                </div>
              </div>



              {/* Afgifte & Regeling Section */}
              <div className="bg-gray-50/50 p-3 rounded-sm border border-gray-100">
                <div className="flex flex-col mb-3">
                    <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">{t('installations.heating.deliveryControl')}</h3>
                    <div className="h-0.5 w-8 bg-gray-200 mt-1"></div>
                </div>
                <div className="space-y-3">
                  <FieldGroup 
                    label={t('installations.heating.deliverySystem')}
                    flagValue={getFieldFlag('verwarmDeliverySystem')}
                    onFlagChange={(flag) => handleFlagChange('verwarmDeliverySystem', flag)}
                  >
                    <select className={getInputClass('verwarmDeliverySystem')}>
                      <option value="Radiatoren / convectoren">{t('installations.heating.radiatorsConvectors')}</option>
                      <option value="Ventilatorgestuurde radiatoren en/of convectoren">{t('installations.heating.fanRadiatorsConvectors')}</option>
                      <option value="Vloerverwarming">{t('installations.heating.underfloorHeating')}</option>
                      <option value="Luchtverwarming">{t('installations.heating.warmAirHeating')}</option>
                      <option value="Overig van">{t('installations.heating.other')}</option>
                    </select>
                  </FieldGroup>
                  <FieldGroup 
                    label={t('installations.heating.control')}
                    flagValue={getFieldFlag('verwarmControl')}
                    onFlagChange={(flag) => handleFlagChange('verwarmControl', flag)}
                  >
                    <select className={getInputClass('verwarmControl')}>
                      <option value="Regeling in hoofdvertrek (kamerthermostaat)">{t('installations.heating.controlRoomThermostat')}</option>
                      <option value="Centrale regeling met individuele regeling per ruimte">{t('installations.heating.controlCentralIndividual')}</option>
                      <option value="Individuele regeling per ruimte">{t('installations.heating.controlIndividual')}</option>
                      <option value="Overig of onbekend">{t('installations.heating.controlOtherUnknown')}</option>
                    </select>
                  </FieldGroup>
                  <FieldGroup 
                    label={t('installations.heating.hydronicallyBalanced')}
                    flagValue={getFieldFlag('verwarmHydronicallyBalanced')}
                    onFlagChange={(flag) => handleFlagChange('verwarmHydronicallyBalanced', flag)}
                  >
                    <select className={getInputClass('verwarmHydronicallyBalanced')}>
                      <option value="Nee / Onbekend">{t('installations.heating.balanceNoUnknown')}</option>
                      <option value="Ja, aangetoond (Label A)">{t('installations.heating.balanceYesLabelA')}</option>
                      <option value="Ja, waarschijnlijk">{t('installations.heating.balanceYesLikely')}</option>
                    </select>
                  </FieldGroup>
                </div>
              </div>
            </div>
          </CollapsibleSection>
        )}

        {selectedCategory === 'Tapwater' && (
          <CollapsibleSection title={t('installations.tapwater.title')} showHeader={false}>
            <div className="space-y-6">
              <div className="bg-gray-50/50 p-3 rounded-sm border border-gray-100">
                <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">{t('installations.tapwater.systemGenerator')}</h3>
                <div className="space-y-3">


                  <div className="grid grid-cols-2 gap-4">
                    <FieldGroup 
                      label={t('installations.tapwater.generatorType')}
                      flagValue={getFieldFlag('tapTypeInstallatie')}
                      onFlagChange={(flag) => handleFlagChange('tapTypeInstallatie', flag)}
                    >
                      <select className={getInputClass('tapTypeInstallatie')}>
                        {(heatingSystemType === 'Individueel' || heatingSystemType === 'Gemeenschappelijk/collectief') ? (
                          <>
                            <option value="Compleet toestel">{t('installations.tapwater.completeDevice')}</option>
                            <option value="Direct verwarmd vat">{t('installations.tapwater.directlyHeatedVessel')}</option>
                            <option value="Indirect verwarmd vat">{t('installations.tapwater.indirectlyHeatedVessel')}</option>
                          </>
                        ) : (
                          <>
                            <option value="Externe warmtelevering via een afleverset">{t('installations.tapwater.externalDelivery')}</option>
                          </>
                        )}
                      </select>
                    </FieldGroup>
                    {heatingSystemType === 'Individueel' && (
                      <FieldGroup 
                        label={t('installations.tapwater.deviceType')}
                        flagValue={getFieldFlag('tapTypeToestel')}
                        onFlagChange={(flag) => handleFlagChange('tapTypeToestel', flag)}
                      >
                        <select className={getInputClass('tapTypeToestel')}>
                          <option value="Keukengeiser">{t('installations.tapwater.kitchenGeyser')}</option>
                          <option value="Gasgestookt warmwatertoestel (Badgeiser)">{t('installations.tapwater.bathGeyser')}</option>
                          <option value="Gasgestookt combitoestel">{t('installations.tapwater.gasCombi')}</option>
                          <option value="(micro) WKK">{t('installations.tapwater.microChp')}</option>
                          <option value="Elektrisch">{t('installations.tapwater.electric')}</option>
                          <option value="Boosterwarmtepomp">{t('installations.tapwater.boosterHP')}</option>
                          <option value="Elektrische doorstroomverwarmer">{t('installations.tapwater.electricInstantaneous')}</option>
                          <option value="Vast biobrandstoftoestel">{t('installations.tapwater.solidBiofuel')}</option>
                          <option value="Elektrische boiler">{t('installations.tapwater.electricBoiler')}</option>
                          <option value="Warmwaterboiler">{t('installations.tapwater.hotWaterBoiler')}</option>
                        </select>
                      </FieldGroup>
                    )}
                    <FieldGroup 
                      label={t('installations.heating.installationYear')}
                      flagValue={getFieldFlag('tapInstallationYear')}
                      onFlagChange={(flag) => handleFlagChange('tapInstallationYear', flag)}
                    >
                      <input type="number" className={getInputClass('tapInstallationYear')} placeholder="2015" />
                    </FieldGroup>
                  </div>

                  {/* Merk & Type moved to top-level division */}
                </div>
              </div>

              <div className="bg-gray-50/50 p-3 rounded-sm border border-gray-100">
                <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">{t('installations.tapwater.distribution')}</h3>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <FieldGroup 
                      label={t('installations.tapwater.kitchenDelivery')}
                      flagValue={getFieldFlag('tapAfgifteKeuken')}
                      onFlagChange={(flag) => handleFlagChange('tapAfgifteKeuken', flag)}
                    >
                      <select className={getInputClass('tapAfgifteKeuken')}>
                        <option>&lt; 2 m</option>
                        <option>2 m &lt;= l &lt; 4 m</option>
                        <option>4 m &lt;= l &lt; 6 m</option>
                        <option>6 m &lt;= l &lt; 8 m</option>
                        <option>8 m &lt;= l &lt; 10 m</option>
                        <option>10 m &lt;= l &lt; 12 m</option>
                        <option>12 m &lt;= l &lt; 14 m</option>
                        <option>&gt;= 14 m</option>
                      </select>
                    </FieldGroup>
                    <FieldGroup 
                      label={t('installations.tapwater.bathroomDelivery')}
                      flagValue={getFieldFlag('tapAfgifteBadkamer')}
                      onFlagChange={(flag) => handleFlagChange('tapAfgifteBadkamer', flag)}
                    >
                      <select className={getInputClass('tapAfgifteBadkamer')}>
                        <option>&lt; 2 m</option>
                        <option>2 m &lt;= l &lt; 4 m</option>
                        <option>4 m &lt;= l &lt; 6 m</option>
                        <option>6 m &lt;= l &lt; 8 m</option>
                        <option>8 m &lt;= l &lt; 10 m</option>
                        <option>10 m &lt;= l &lt; 12 m</option>
                        <option>12 m &lt;= l &lt; 14 m</option>
                        <option>&gt;= 14 m</option>
                      </select>
                    </FieldGroup>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FieldGroup 
                      label={t('installations.tapwater.circulationPipe')}
                      flagValue={getFieldFlag('tapCirculatieleiding')}
                      onFlagChange={(flag) => handleFlagChange('tapCirculatieleiding', flag)}
                    >
                      <select className={getInputClass('tapCirculatieleiding')}>
                        <option value="Nee">{t('common.no')}</option>
                        <option value="Ja, geïsoleerd">{t('installations.tapwater.yesInsulated')}</option>
                        <option value="Ja, ongeïsoleerd">{t('installations.tapwater.yesUninsulated')}</option>
                      </select>
                    </FieldGroup>
                    <FieldGroup 
                      label={t('installations.tapwater.showerHeatRecovery')}
                      flagValue={getFieldFlag('tapShowerHeatRecovery')}
                      onFlagChange={(flag) => handleFlagChange('tapShowerHeatRecovery', flag)}
                    >
                      <select className={getInputClass('tapShowerHeatRecovery')}>
                        <option value="Nee">{t('common.no')}</option>
                        <option value="Ja, douchepijp-WTW">{t('installations.tapwater.yesShowerPipe')}</option>
                        <option value="Ja, douchebak-WTW">{t('installations.tapwater.yesShowerTray')}</option>
                      </select>
                    </FieldGroup>
                  </div>
                </div>
              </div>
            </div>
          </CollapsibleSection>
        )}

        {selectedCategory === 'Ventilatie' && (
          <CollapsibleSection title={t('installations.ventilatie')} showHeader={false}>
            <div className="space-y-6">
              <div className="bg-gray-50/50 p-3 rounded-sm border border-gray-100">
                <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">{t('installations.ventilation.basicSystem')}</h3>
                <div className="space-y-3">
                  <FieldGroup 
                    label={t('installations.ventilation.system')}
                    flagValue={getFieldFlag('ventSysteem')}
                    onFlagChange={(flag) => handleFlagChange('ventSysteem', flag)}
                  >
                    <select 
                      className={getInputClass('ventSysteem')}
                      value={ventSysteemType}
                      onChange={(e) => {
                        const val = e.target.value;
                        setVentSysteemType(val);
                        onChange('installations.ventVentilatiesysteem', `Type ${val}`);
                        onChange('installations.ventSysteem', val === 'A' ? 'Natuurlijke ventilatie' : 'Mechanische afvoer');
                      }}
                    >
                      <option value="A">{t('installations.ventilation.sysA')}</option>
                      <option value="B">{t('installations.ventilation.sysB')}</option>
                      <option value="C">{t('installations.ventilation.sysC')}</option>
                      <option value="D">{t('installations.ventilation.sysD')}</option>
                      <option value="E">{t('installations.ventilation.sysE')}</option>
                    </select>
                  </FieldGroup>

                  {/* Merk & Type moved to top-level division */}

                  <div className="grid grid-cols-2 gap-4">
                    <FieldGroup 
                      label={t('installations.heating.installationYear')}
                      flagValue={getFieldFlag('ventInstallationYear')}
                      onFlagChange={(flag) => handleFlagChange('ventInstallationYear', flag)}
                    >
                      <input type="number" className={getInputClass('ventInstallationYear')} placeholder="2020" />
                    </FieldGroup>
                    <FieldGroup 
                      label={t('installations.ventilation.airTightness')}
                      flagValue={getFieldFlag('ventAirTightness')}
                      onFlagChange={(flag) => handleFlagChange('ventAirTightness', flag)}
                    >
                      <select className={getInputClass('ventAirTightness')}>
                        <option value="LUKA A,B of C">LUKA A, B of C</option>
                        <option value="LUKA D">LUKA D</option>
                        <option value="Geen kanaal">{t('installations.ventilation.noDuct')}</option>
                        <option value="Onbekend">{t('general.options.onbekend')}</option>
                      </select>
                    </FieldGroup>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                    <input type="checkbox" className="w-3.5 h-3.5 rounded border-gray-300 text-[#0097a7] focus:ring-[#0097a7] cursor-pointer" id="lintverwarmde" />
                    <label htmlFor="lintverwarmde" className="text-[11px] font-bold text-gray-500 cursor-pointer">{t('installations.ventilation.ribbonHeatingPresent')}</label>
                  </div>
                </div>
              </div>

              {(ventSysteemType === 'A' || ventSysteemType === 'B' || ventSysteemType === 'C' || ventSysteemType === 'D' || ventSysteemType === 'E') && (
                <div className="bg-white p-3 rounded-sm border border-blue-100 shadow-sm">
                  <h3 className="text-[11px] font-bold text-[#0097a7] uppercase tracking-wider mb-3">{t('installations.ventilation.demandControlDetails')}</h3>
                  <div className="space-y-3">
                    <FieldGroup 
                      label={t('installations.ventilation.demandControlSystem')}
                      flagValue={getFieldFlag('ventDemandControlSystem')}
                      onFlagChange={(flag) => handleFlagChange('ventDemandControlSystem', flag)}
                    >
                      <select className={getInputClass('ventDemandControlSystem')}>
                        {ventSysteemType === 'A' && (
                          <>
                            <option>A1 Standaard (toevoer niet luchtdruk gestuurd)</option>
                            <option>A2a Luchtdrukgestuurde toevoer delta p &lt;= 1 Pa</option>
                            <option>A2b Luchtdrukgestuurde toevoer 1 Pa &lt; delta p &lt;= 5 Pa</option>
                            <option>A2c Luchtdrukgestuurde toevoer 5 Pa &lt; delta p &lt;= 10</option>
                            <option>Type onbekend, zelfregelende klep aanwezig, bouwjaar rekenzone</option>
                            <option>Type onbekend, zelfregelende klep aanwezig, geplaatst &gt; 2003</option>
                          </>
                        )}
                        {ventSysteemType === 'B' && (
                          <>
                            <option>B1 Standaard</option>
                            <option>B2 Tijdssturing op installaties, zonder zonering</option>
                            <option>B3 CO2-meting per verblijfsruimte, CO2-sturing op installaties, met zonering</option>
                          </>
                        )}
                        {ventSysteemType === 'C' && (
                          <>
                            <option>C1 Standaard</option>
                            <option>C2a Luchtdrukgestuurde toevoer delta p &lt;= 1 Pa</option>
                            <option>C2b Luchtdrukgestuurde toevoer 1 Pa &lt; delta p &lt;= 5 Pa</option>
                            <option>C2c Luchtdrukgestuurde toevoer 5 Pa &lt; delta p &lt;= 10 Pa</option>
                            <option>Type onbekend, zelfregelende klep aanwezig, bouwjaar rekenzone</option>
                            <option>Type onbekend, zelfregelende klep aanwezig, geplaatst &gt; 2003</option>
                            <option>C3a Tijdsturing afvoer, zonder zonering</option>
                            <option>C3b Luchtdrukgestuurde toevoer delta p &lt;= 1 PA, tijdsturing afvoer, zonder zor</option>
                            <option>C3c Tijdsturing toevoer, afvoer zonder zonering</option>
                            <option>C4a Luchtdrukgestuurde toevoer delta p &lt;= 1 Pa, sturing op afvoer door CO2-m</option>
                            <option>C4b CO2-sturing op the toevoer in ten minste de woonk. en de hoofdslaapk., zo</option>
                            <option>C4c Luchtdrukgestuurde toevoer delta p &lt;= 1 Pa, sturing op afvoer door CO2-m</option>
                            <option>C5a Luchtdrukgestuurde toevoer delta p &lt;= 1 Pa, sturing op afvoer door CO2-m</option>
                            <option>C5b Luchtdrukgestuurde toevoer delta p &lt;= 1 Pa, sturing op afvoer door CO2-m</option>
                          </>
                        )}
                        {ventSysteemType === 'D' && (
                          <>
                            <option>D1 Standaard</option>
                            <option>D2 Centrale WTW-installatie zonder zoneringen en zonder sturing</option>
                            <option>D3 Centrale WTW, sturing van afvoer CO2-meting in the WTW, geen zonering</option>
                            <option>D4a Tijdsturing zonder zonering</option>
                            <option>D4b Tijdsturing met zonering</option>
                            <option>D5a Centrale WTW. CO2-metingen in ten minste de woonkamer en de hoofdslaapkamer</option>
                            <option>D5b Decentrale WTW. CO2-metingen in ten minste de woonkamer en de hoofdslaapkamer</option>
                            <option>D5c Centrale WTW. CO2-metingen in ten minste de woon- en hoofdslaapkamer</option>
                          </>
                        )}
                        {ventSysteemType === 'E' && (
                          <>
                            <option>E1 Systeemdeel D: decentrale WTW (Systeem D.5b)</option>
                          </>
                        )}
                      </select>
                    </FieldGroup>
                    
                    {ventSysteemType === 'D' && (
                      <div className="grid grid-cols-2 gap-4">
                        <FieldGroup 
                          label={t('installations.ventilation.bypassPresent')}
                          flagValue={getFieldFlag('ventBypassPresent')}
                          onFlagChange={(flag) => handleFlagChange('ventBypassPresent', flag)}
                        >
                          <select className={getInputClass('ventBypassPresent')}>
                            <option value="Ja, 100% bypass">{t('installations.ventilation.bypass100')}</option>
                            <option value="Ja, gedeeltelijk">{t('installations.ventilation.bypassPartial')}</option>
                            <option value="Nee">{t('common.no')}</option>
                          </select>
                        </FieldGroup>
                        <FieldGroup 
                          label={t('installations.ventilation.hrEfficiency')}
                          flagValue={getFieldFlag('ventHrEfficiency')}
                          onFlagChange={(flag) => handleFlagChange('ventHrEfficiency', flag)}
                        >
                          <div className="flex items-center gap-2">
                            <input type="number" className={getInputClass('ventHrEfficiency')} defaultValue="90" />
                            <span className="text-[11px] text-gray-400 font-bold">%</span>
                          </div>
                        </FieldGroup>
                      </div>
                    )}

                    <FieldGroup 
                      label={t('installations.ventilation.fans')}
                      flagValue={getFieldFlag('ventFans')}
                      onFlagChange={(flag) => handleFlagChange('ventFans', flag)}
                    >
                      <select 
                        className={getInputClass('ventFans')}
                        value={ventilatorSelection}
                        onChange={(e) => setVentilatorSelection(e.target.value)}
                      >
                        <option value="Nominaal vermogen">{t('installations.ventilation.fansNominal')}</option>
                        <option value="Nominaal vermogen onbekend">{t('installations.ventilation.fansNominalUnknown')}</option>
                        <option value="Kwaliteitsverklaring">{t('installations.ventilation.fansQuality')}</option>
                        <option value="Onbekend">{t('general.options.onbekend')}</option>
                      </select>
                    </FieldGroup>

                    {ventilatorSelection === 'Nominaal vermogen' && (
                      <FieldGroup 
                        label={t('installations.ventilation.power')}
                        flagValue={getFieldFlag('ventPower')}
                        onFlagChange={(flag) => handleFlagChange('ventPower', flag)}
                      >
                        <input type="number" className={getInputClass('ventPower')} placeholder="35" />
                      </FieldGroup>
                    )}

                    {ventilatorSelection === 'Kwaliteitsverklaring' && (
                      <div className="space-y-3 pt-1 border-t border-blue-50">
                        <FieldGroup 
                          label={t('installations.ventilation.flowRateKnown')}
                          flagValue={getFieldFlag('ventFlowRateKnown')}
                          onFlagChange={(flag) => handleFlagChange('ventFlowRateKnown', flag)}
                        >
                          <input type="number" className={getInputClass('ventFlowRateKnown')} placeholder="Integer" />
                        </FieldGroup>
                        <div className="grid grid-cols-2 gap-4">
                          <FieldGroup 
                            label="f ctrl"
                            flagValue={getFieldFlag('ventFCtrl')}
                            onFlagChange={(flag) => handleFlagChange('ventFCtrl', flag)}
                          >
                            <input type="number" className={getInputClass('ventFCtrl')} placeholder="Integer" />
                          </FieldGroup>
                          <FieldGroup 
                            label="Code"
                            flagValue={getFieldFlag('ventCode')}
                            onFlagChange={(flag) => handleFlagChange('ventCode', flag)}
                          >
                            <input type="number" className={getInputClass('ventCode')} placeholder="Integer" />
                          </FieldGroup>
                        </div>
                      </div>
                    )}

                    {ventilatorSelection === 'Onbekend' && (
                      <div className="grid grid-cols-2 gap-4">
                        <FieldGroup 
                          label={t('installations.ventilation.motorType')}
                          flagValue={getFieldFlag('ventMotorType')}
                          onFlagChange={(flag) => handleFlagChange('ventMotorType', flag)}
                        >
                          <select className={getInputClass('ventMotorType')}>
                            <option value="Gelijkstroom">{t('installations.ventilation.motorDC')}</option>
                            <option value="Wisselstroom">{t('installations.ventilation.motorAC')}</option>
                            <option value="Draaistroom">{t('installations.ventilation.motorThreePhase')}</option>
                          </select>
                        </FieldGroup>
                        <FieldGroup 
                          label={t('installations.ventilation.fabrication')}
                          flagValue={getFieldFlag('ventFabrication')}
                          onFlagChange={(flag) => handleFlagChange('ventFabrication', flag)}
                        >
                          <select className={getInputClass('ventFabrication')}>
                            <option value="tot 1980">{t('installations.ventilation.fabTo1980')}</option>
                            <option>1980 - 1990</option>
                            <option>1990 - 2000</option>
                            <option>&gt;2006</option>
                          </select>
                        </FieldGroup>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </CollapsibleSection>
        )}

        {selectedCategory === 'Koeling' && (
          <CollapsibleSection title={t('installations.koeling')} showHeader={false}>
            <div className="space-y-6">
              <div className="bg-gray-50/50 p-3 rounded-sm border border-gray-100">
                <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">{t('installations.cooling.generatorSystem')}</h3>
                <div className="space-y-3">
                  <FieldGroup 
                    label={t('installations.cooling.generatorType')}
                    flagValue={getFieldFlag('koelGeneratorType')}
                    onFlagChange={(flag) => handleFlagChange('koelGeneratorType', flag)}
                  >
                    <select className={getInputClass('koelGeneratorType')}>
                      <option value="Compressiekoeling">{t('installations.cooling.comp')}</option>
                      <option value="Absorptiekoeling">{t('installations.cooling.abs')}</option>
                      <option value="Passieve vrije koeling">{t('installations.cooling.passive')}</option>
                    </select>
                  </FieldGroup>
                  <FieldGroup 
                    label={t('installations.cooling.expansion')}
                    flagValue={getFieldFlag('koelExpansion')}
                    onFlagChange={(flag) => handleFlagChange('koelExpansion', flag)}
                  >
                    <select className={getInputClass('koelExpansion')}>
                      <option value="Directe koeling in de ruimte (airconditioning)">{t('installations.cooling.expDirect')}</option>
                      <option value="Directe koeling in het LBK (DX-systeem)">{t('installations.cooling.expLbk')}</option>
                      <option value="Met indirecte verdamping">{t('installations.cooling.expIndirect')}</option>
                    </select>
                  </FieldGroup>
                  {/* Merk & Type moved to top-level division */}
                  <div className="grid grid-cols-2 gap-4">
                    <FieldGroup 
                      label={t('installations.cooling.medium')}
                      flagValue={getFieldFlag('koelMedium')}
                      onFlagChange={(flag) => handleFlagChange('koelMedium', flag)}
                    >
                      <select className={getInputClass('koelMedium')}>
                        <option value="Water">{t('installations.cooling.medWater')}</option>
                        <option value="Lucht">{t('installations.cooling.medAir')}</option>
                        <option value="Koudemiddel">{t('installations.cooling.medRefrig')}</option>
                      </select>
                    </FieldGroup>
                    <FieldGroup 
                      label={t('installations.cooling.generatorsCount')}
                      flagValue={getFieldFlag('koelGeneratorsCount')}
                      onFlagChange={(flag) => handleFlagChange('koelGeneratorsCount', flag)}
                    >
                      <input type="number" className={getInputClass('koelGeneratorsCount')} defaultValue="1" />
                    </FieldGroup>
                  </div>
                  <FieldGroup 
                    label={t('installations.cooling.waterFlowTemp')}
                    flagValue={getFieldFlag('koelWaterFlowTemp')}
                    onFlagChange={(flag) => handleFlagChange('koelWaterFlowTemp', flag)}
                  >
                    <select className={getInputClass('koelWaterFlowTemp')}>
                      <option>6/12 °C</option>
                      <option>12/16 °C</option>
                      <option>12/18 °C</option>
                      <option>17/21 °C</option>
                      <option value="Onbekend">{t('general.options.onbekend')}</option>
                    </select>
                  </FieldGroup>
                  <FieldGroup 
                    label={t('installations.cooling.mainCirculationPump')}
                    flagValue={getFieldFlag('koelMainCirculationPump')}
                    onFlagChange={(flag) => handleFlagChange('koelMainCirculationPump', flag)}
                  >
                    <select className={getInputClass('koelMainCirculationPump')}>
                      <option value="Werkelijk vermogen en EI">{t('installations.cooling.pumpActualEi')}</option>
                      <option value="Werkelijk vermogen">{t('installations.cooling.pumpActual')}</option>
                      <option value="Onbekend">{t('general.options.onbekend')}</option>
                    </select>
                  </FieldGroup>
                  <div className="grid grid-cols-2 gap-4">
                    <FieldGroup 
                      label={t('installations.cooling.mainCirculationPump')}
                      flagValue={getFieldFlag('koelMainCirculationPump2')}
                      onFlagChange={(flag) => handleFlagChange('koelMainCirculationPump2', flag)}
                    >
                      <input type="number" className={getInputClass('koelMainCirculationPump2')} placeholder="W" />
                    </FieldGroup>
                    <FieldGroup 
                      label={t('installations.cooling.floorsWithPipesCount')}
                      flagValue={getFieldFlag('koelFloorsWithPipesCount')}
                      onFlagChange={(flag) => handleFlagChange('koelFloorsWithPipesCount', flag)}
                    >
                      <input type="number" className={getInputClass('koelFloorsWithPipesCount')} placeholder={t('installations.devicePlaceholder')} />
                    </FieldGroup>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50/50 p-3 rounded-sm border border-gray-100">
                <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">{t('installations.cooling.delivery')}</h3>
                <div className="space-y-3">
                  <FieldGroup 
                    label={t('installations.cooling.deliverySystem')}
                    flagValue={getFieldFlag('koelDeliverySystem')}
                    onFlagChange={(flag) => handleFlagChange('koelDeliverySystem', flag)}
                  >
                    <select className={getInputClass('koelDeliverySystem')}>
                      <option value="Vloerkoeling">{t('installations.cooling.delFloor')}</option>
                      <option value="Wandkoeling">{t('installations.cooling.delWall')}</option>
                      <option value="Plafondkoeling">{t('installations.cooling.delCeiling')}</option>
                      <option value="Ventilatorconvectoren (aan plafond)">{t('installations.cooling.delFanCeiling')}</option>
                      <option value="Ventilatorconvectoren (aan buitenmuur)">{t('installations.cooling.delFanWall')}</option>
                      <option value="Overig of onbekend">{t('installations.cooling.delOther')}</option>
                    </select>
                  </FieldGroup>
                  <FieldGroup 
                    label={t('installations.cooling.control')}
                    flagValue={getFieldFlag('koelControl')}
                    onFlagChange={(flag) => handleFlagChange('koelControl', flag)}
                  >
                    <select className={getInputClass('koelControl')}>
                      <option value="Standalone regeling">{t('installations.cooling.ctrlStandalone')}</option>
                      <option value="Centrale regeling">{t('installations.cooling.ctrlCentral')}</option>
                      <option value="Overig of onbekend">{t('installations.cooling.ctrlOther')}</option>
                    </select>
                  </FieldGroup>
                </div>
              </div>
            </div>
          </CollapsibleSection>
        )}

        {selectedCategory === 'Zonne-panelen' && (
          <CollapsibleSection title={t('installations.zonneEnergie')} showHeader={false}>
            <div className="space-y-6">
              <div className="bg-gray-50/50 p-3 rounded-sm border border-gray-100">
                <h3 className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-3">{t('installations.solar.installationType')}</h3>
                <div className="space-y-3">
                  <FieldGroup 
                    label={t('installations.solar.system')}
                    flagValue={getFieldFlag('zonSystem')}
                    onFlagChange={(flag) => handleFlagChange('zonSystem', flag)}
                  >
                    <select 
                      className={getInputClass('zonSystem')}
                      value={pvType}
                      onChange={(e) => setPvType(e.target.value)}
                    >
                      <option value="PV-panelen">{t('installations.solar.sysPv')}</option>
                      <option value="PVT-panelen">{t('installations.solar.sysPvt')}</option>
                      <option value="Zonneboiler">{t('installations.solar.sysBoiler')}</option>
                    </select>
                  </FieldGroup>
                  {/* Merk & Type moved to top-level division */}
                </div>
              </div>

              <div className="bg-white p-3 rounded-sm border border-blue-100 shadow-sm">
                <h3 className="text-[11px] font-bold text-[#0097a7] uppercase tracking-wider mb-3">{t('installations.solar.configuration')}</h3>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-4">
                    <FieldGroup 
                      label={pvType.includes('PV') ? t('installations.solar.power') : t('installations.solar.area')}
                      flagValue={getFieldFlag('zonPowerOrArea')}
                      onFlagChange={(flag) => handleFlagChange('zonPowerOrArea', flag)}
                    >
                      <input type="number" className={getInputClass('zonPowerOrArea')} defaultValue={pvType.includes('PV') ? "400" : "2.5"} />
                    </FieldGroup>
                    <FieldGroup 
                      label={t('installations.solar.count')}
                      flagValue={getFieldFlag('zonCount')}
                      onFlagChange={(flag) => handleFlagChange('zonCount', flag)}
                    >
                      <input type="number" className={getInputClass('zonCount')} defaultValue="10" />
                    </FieldGroup>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FieldGroup 
                      label={t('installations.solar.orientation')}
                      flagValue={getFieldFlag('zonOrientation')}
                      onFlagChange={(flag) => handleFlagChange('zonOrientation', flag)}
                    >
                      <select className={getInputClass('zonOrientation')}>
                        <option value="Zuid">{t('installations.solar.orientSouth')}</option>
                        <option value="Zuid-West">{t('installations.solar.orientSouthWest')}</option>
                        <option value="West">{t('installations.solar.orientWest')}</option>
                        <option value="Oost">{t('installations.solar.orientEast')}</option>
                        <option value="Noord">{t('installations.solar.orientNorth')}</option>
                      </select>
                    </FieldGroup>
                    <FieldGroup 
                      label={t('installations.solar.tiltAngle')}
                      flagValue={getFieldFlag('zonTiltAngle')}
                      onFlagChange={(flag) => handleFlagChange('zonTiltAngle', flag)}
                    >
                      <div className="flex items-center gap-2">
                        <input type="number" className={getInputClass('zonTiltAngle')} defaultValue="35" />
                        <span className="text-[11px] text-gray-400 font-bold">°</span>
                      </div>
                    </FieldGroup>
                  </div>
                  <FieldGroup 
                    label={t('installations.solar.shading')}
                    flagValue={getFieldFlag('zonShading')}
                    onFlagChange={(flag) => handleFlagChange('zonShading', flag)}
                  >
                    <select className={getInputClass('zonShading')}>
                      <option value="Niet geventileerd: zonder luchtspouw">{t('installations.solar.shadeUnventilated')}</option>
                      <option value="Matig geventileerd: met luchtspouw">{t('installations.solar.shadeModerate')}</option>
                      <option value="Sterk geventileerd: open draagconstructie">{t('installations.solar.shadeStrong')}</option>
                      <option value="Onbekend">{t('general.options.onbekend')}</option>
                    </select>
                  </FieldGroup>
                </div>
              </div>
            </div>
          </CollapsibleSection>
        )}

      </div>
    </div>
  </div>

  {/* Catalog Lookup Modal */}
  {isLookupOpen && (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
      <div className="bg-white rounded-sm border border-gray-200 w-full max-w-2xl shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
            {selectedCategory} Catalogus Zoeken
          </h3>
          <button onClick={() => setIsLookupOpen(false)} className="text-gray-400 hover:text-gray-700">
            <X size={18} />
          </button>
        </div>

        <div className="p-4 border-b border-gray-150 bg-gray-50/50 flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Zoek op merk, model, type..."
              value={lookupSearch}
              onChange={(e) => setLookupSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs border border-gray-200 rounded focus:ring-1 focus:ring-[#0097a7] focus:border-[#0097a7] outline-none bg-white"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {lookupLoading ? (
            <div className="flex flex-col justify-center items-center py-12">
              <Loader2 className="animate-spin text-[#0097a7] mb-3" size={28} />
              <span className="text-xs text-gray-500 font-medium">Catalogus laden...</span>
            </div>
          ) : lookupItems.length === 0 ? (
            <div className="text-center py-8 text-gray-400 italic text-xs">
              Geen resultaten gevonden.
            </div>
          ) : (
            <div className="border border-gray-200 rounded-sm overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Merk & Type</th>
                    <th className="px-4 py-3">Systeem</th>
                    {getLibraryCategory() === 'verwarming' && <th className="px-4 py-3">Opwekker</th>}
                    {getLibraryCategory() === 'ventilatie' && <th className="px-4 py-3">Ventilatie Type</th>}
                    {getLibraryCategory() === 'tapwater' && <th className="px-4 py-3">Opwekker</th>}
                    {getLibraryCategory() === 'koeling' && <th className="px-4 py-3">Expansie</th>}
                    {getLibraryCategory() === 'zonnepanelen' && <th className="px-4 py-3">Vermogen (Wp)</th>}
                    <th className="px-4 py-3 text-center">Actie</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium">
                  {lookupItems
                    .filter(item => {
                      const txt = `${item.merk} ${item.type} ${item.systeem}`.toLowerCase();
                      return txt.includes(lookupSearch.toLowerCase());
                    })
                    .map(item => (
                      <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-bold text-gray-900">{item.merk}</div>
                          <div className="text-gray-500 font-normal">{item.type}</div>
                        </td>
                        <td className="px-4 py-3 text-gray-600">{item.systeem}</td>
                        
                        {getLibraryCategory() === 'verwarming' && <td className="px-4 py-3 text-gray-600">{item.verwarm_type_opwekker || '-'}</td>}
                        {getLibraryCategory() === 'ventilatie' && <td className="px-4 py-3 text-gray-600">{item.vent_ventilatiesysteem || '-'}</td>}
                        {getLibraryCategory() === 'tapwater' && <td className="px-4 py-3 text-gray-600">{item.tap_type_opwekker || '-'}</td>}
                        {getLibraryCategory() === 'koeling' && <td className="px-4 py-3 text-gray-600">{item.koel_expansie || '-'}</td>}
                        {getLibraryCategory() === 'zonnepanelen' && <td className="px-4 py-3 text-gray-600">{item.zon_wattpiekvermogen ? `${item.zon_wattpiekvermogen} Wp` : '-'}</td>}

                        <td className="px-4 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleSelectLibraryItem(item)}
                            className="px-3 py-1 bg-[#0097a7] hover:bg-[#00838f] text-white font-bold text-[10px] rounded-sm transition-colors shadow-xs"
                          >
                            Selecteer
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end">
          <button
            type="button"
            onClick={() => setIsLookupOpen(false)}
            className="px-4 py-2 border border-gray-200 hover:bg-gray-100 text-gray-700 text-xs font-bold rounded-sm transition-all"
          >
            Sluiten
          </button>
        </div>
      </div>
    </div>
  )}
  </>
  );
};

export default InstallatieView;
