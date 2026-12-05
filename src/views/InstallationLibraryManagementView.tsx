import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Check, X, Search, Loader2 } from 'lucide-react';
import { installationLibraryService } from '../services/installationLibraryService';
import { useLanguage } from '../context/LanguageContext';

type TabType = 'verwarming' | 'ventilatie' | 'tapwater' | 'koeling' | 'zonnepanelen';

export const InstallationLibraryManagementView: React.FC = () => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabType>('verwarming');
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [formValues, setFormValues] = useState<any>({});
  const [saving, setSaving] = useState(false);

  const fetchItems = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await installationLibraryService.getLibraryItems(activeTab);
      setItems(data);
    } catch (err: any) {
      setError(err.message || 'Kon bibliotheekgegevens niet laden.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, [activeTab]);

  const handleDelete = async (id: string) => {
    if (!confirm('Weet je zeker dat je dit item wilt verwijderen?')) return;
    try {
      await installationLibraryService.deleteLibraryItem(activeTab, id);
      setItems(prev => prev.filter(item => item.id !== id));
    } catch (err: any) {
      alert(err.message || 'Fout bij het verwijderen.');
    }
  };

  const handleOpenAdd = () => {
    setEditingItem(null);
    // Initialize default values based on category
    const defaults: any = {
      name: '',
      systeem: '',
      merk: '',
      type: '',
    };
    if (activeTab === 'verwarming') {
      defaults.verwarm_specs_bcrg = '';
      defaults.verwarm_type_opwekker = '';
      defaults.verwarm_distributiemedium = '';
      defaults.verwarm_water_temp = '';
      defaults.verwarm_afgiftesysteem = '';
      defaults.verwarm_regeling = '';
    } else if (activeTab === 'ventilatie') {
      defaults.vent_specs_bcrg = '';
      defaults.vent_ventilatiesysteem = '';
      defaults.vent_subsysteem = '';
      defaults.vent_luchtdichtheid = '';
      defaults.vent_ventilatoren = '';
      defaults.vent_type_ventilator = '';
    } else if (activeTab === 'tapwater') {
      defaults.tap_specs_bcrg = '';
      defaults.tap_type_installatie = '';
      defaults.tap_type_opwekker = '';
      defaults.tap_afgifte_keuken = '';
      defaults.tap_afgifte_badkamer = '';
      defaults.tap_circulatieleiding = '';
      defaults.tap_dwtw = '';
    } else if (activeTab === 'koeling') {
      defaults.koel_specs_bcrg = '';
      defaults.koel_type_installatie = '';
      defaults.koel_expansie = '';
      defaults.koel_distributiemedium = '';
      defaults.koel_water_temp = '';
      defaults.koel_afgiftesysteem = '';
      defaults.koel_regeling = '';
    } else if (activeTab === 'zonnepanelen') {
      defaults.zon_specs_bcrg = '';
      defaults.zon_opp_per_panelen = '';
      defaults.zon_wattpiekvermogen = '';
      defaults.zon_bouwintegratie = '';
    }
    setFormValues(defaults);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: any) => {
    setEditingItem(item);
    setFormValues({ ...item });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingItem) {
        const updated = await installationLibraryService.updateLibraryItem(activeTab, editingItem.id, formValues);
        setItems(prev => prev.map(i => i.id === editingItem.id ? updated : i));
      } else {
        const created = await installationLibraryService.createLibraryItem(activeTab, formValues);
        setItems(prev => [...prev, created]);
      }
      setIsModalOpen(false);
    } catch (err: any) {
      alert(err.message || 'Fout bij het opslaan.');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormValues(prev => {
      const next = { ...prev, [field]: value };
      // Keep name synchronized if system/merk/type changes and name was auto-generated
      if (field === 'systeem' || field === 'merk' || field === 'type') {
        const parts = [next.merk, next.type].filter(Boolean);
        next.name = parts.length > 0 ? parts.join(' ') : next.systeem || '';
      }
      return next;
    });
  };

  const tabs: { id: TabType; label: string }[] = [
    { id: 'verwarming', label: t('installations.verwarming') || 'Verwarming' },
    { id: 'ventilatie', label: t('installations.ventilatie') || 'Ventilatie' },
    { id: 'tapwater', label: t('installations.tapwater.title') || 'Tapwater' },
    { id: 'koeling', label: t('installations.koeling') || 'Koeling' },
    { id: 'zonnepanelen', label: t('installations.zonneEnergie') || 'Zonnepanelen' }
  ];

  const filteredItems = items.filter(item => {
    const text = `${item.name} ${item.systeem} ${item.merk} ${item.type}`.toLowerCase();
    return text.includes(searchTerm.toLowerCase());
  });

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 border border-gray-200 rounded-sm shadow-xs">
        <div>
          <h1 className="text-xl font-bold text-gray-900">{t('library.title')}</h1>
          <p className="text-xs text-gray-500 mt-1">{t('library.subtitle')}</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-[#0097a7] hover:bg-[#00838f] text-white text-xs font-bold rounded-sm shadow-sm transition-all"
        >
          <Plus size={14} /> {t('library.addModel')}
        </button>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4 bg-white p-4 border border-gray-200 rounded-sm shadow-xs">
        <div className="flex border-b border-gray-200 md:border-b-0 overflow-x-auto gap-2">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => { setActiveTab(tab.id); setSearchTerm(''); }}
              className={`px-4 py-2.5 text-xs font-bold uppercase tracking-wider rounded-t-sm transition-all border-b-2 whitespace-nowrap ${
                activeTab === tab.id
                  ? 'border-[#0097a7] text-[#0097a7] bg-[#0097a7]/5'
                  : 'border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
          <input
            type="text"
            placeholder={t('library.searchPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-gray-200 rounded focus:ring-1 focus:ring-[#0097a7] focus:border-[#0097a7] outline-none"
          />
        </div>
      </div>

      {/* Main Grid / Table */}
      {loading ? (
        <div className="flex flex-col justify-center items-center py-20 bg-white border border-gray-200 rounded-sm">
          <Loader2 className="animate-spin text-[#0097a7] mb-3" size={32} />
          <span className="text-xs font-medium text-gray-500">{t('library.loading')}</span>
        </div>
      ) : error ? (
        <div className="p-8 text-center bg-white border border-red-200 rounded-sm shadow-xs">
          <span className="text-sm font-semibold text-red-600">{error}</span>
        </div>
      ) : (
        <div className="bg-white border border-gray-200 rounded-sm overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs text-gray-700">
              <thead className="bg-gray-50 text-[10px] font-bold text-gray-500 uppercase tracking-wider border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4">{t('library.brand')} & {t('library.typeModel')}</th>
                  <th className="px-6 py-4">{t('library.systemType')}</th>
                  {activeTab === 'verwarming' && (
                    <>
                      <th className="px-6 py-4">{t('library.generatorType')}</th>
                      <th className="px-6 py-4">{t('library.specs')}</th>
                      <th className="px-6 py-4">{t('library.waterTemp')}</th>
                      <th className="px-6 py-4">{t('library.regulation')}</th>
                    </>
                  )}
                  {activeTab === 'ventilatie' && (
                    <>
                      <th className="px-6 py-4">{t('library.systemType')}</th>
                      <th className="px-6 py-4">{t('library.specs')}</th>
                      <th className="px-6 py-4">Luchtdichtheid</th>
                      <th className="px-6 py-4">Ventilator Type</th>
                    </>
                  )}
                  {activeTab === 'tapwater' && (
                    <>
                      <th className="px-6 py-4">{t('library.generatorType')}</th>
                      <th className="px-6 py-4">Installatie</th>
                      <th className="px-6 py-4">Afgifte Bad</th>
                      <th className="px-6 py-4">DWTW</th>
                    </>
                  )}
                  {activeTab === 'koeling' && (
                    <>
                      <th className="px-6 py-4">{t('library.aircoExpansion')}</th>
                      <th className="px-6 py-4">{t('library.specs')}</th>
                      <th className="px-6 py-4">Afgiftesysteem</th>
                      <th className="px-6 py-4">{t('library.regulation')}</th>
                    </>
                  )}
                  {activeTab === 'zonnepanelen' && (
                    <>
                      <th className="px-6 py-4">{t('library.specs')}</th>
                      <th className="px-6 py-4">{t('library.surfArea')}</th>
                      <th className="px-6 py-4">Wattpiek</th>
                      <th className="px-6 py-4">{t('library.integration')}</th>
                    </>
                  )}
                  <th className="px-6 py-4 text-center">{t('library.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-medium">
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="px-6 py-12 text-center text-gray-400 italic">
                      {t('library.noResults')}
                    </td>
                  </tr>
                ) : (
                  filteredItems.map(item => (
                    <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-6 py-4">
                        <div className="font-bold text-gray-900">{item.merk || '-'}</div>
                        <div className="text-gray-500 font-normal">{item.type || '-'}</div>
                      </td>
                      <td className="px-6 py-4 text-gray-600">{item.systeem || '-'}</td>
                      
                      {/* Verwarming Columns */}
                      {activeTab === 'verwarming' && (
                        <>
                          <td className="px-6 py-4">{item.verwarm_type_opwekker || '-'}</td>
                          <td className="px-6 py-4 text-gray-500">{item.verwarm_specs_bcrg || '-'}</td>
                          <td className="px-6 py-4">{item.verwarm_water_temp || '-'}</td>
                          <td className="px-6 py-4">{item.verwarm_regeling || '-'}</td>
                        </>
                      )}
                      
                      {/* Ventilatie Columns */}
                      {activeTab === 'ventilatie' && (
                        <>
                          <td className="px-6 py-4">{item.vent_ventilatiesysteem || '-'}</td>
                          <td className="px-6 py-4 text-gray-500">{item.vent_specs_bcrg || '-'}</td>
                          <td className="px-6 py-4">{item.vent_luchtdichtheid || '-'}</td>
                          <td className="px-6 py-4">{item.vent_type_ventilator || '-'}</td>
                        </>
                      )}

                      {/* Tapwater Columns */}
                      {activeTab === 'tapwater' && (
                        <>
                          <td className="px-6 py-4">{item.tap_type_opwekker || '-'}</td>
                          <td className="px-6 py-4">{item.tap_type_installatie || '-'}</td>
                          <td className="px-6 py-4">{item.tap_afgifte_badkamer || '-'}</td>
                          <td className="px-6 py-4">{item.tap_dwtw || '-'}</td>
                        </>
                      )}

                      {/* Koeling Columns */}
                      {activeTab === 'koeling' && (
                        <>
                          <td className="px-6 py-4">{item.koel_expansie || '-'}</td>
                          <td className="px-6 py-4 text-gray-500">{item.koel_specs_bcrg || '-'}</td>
                          <td className="px-6 py-4">{item.koel_afgiftesysteem || '-'}</td>
                          <td className="px-6 py-4">{item.koel_regeling || '-'}</td>
                        </>
                      )}

                      {/* Zonnepanelen Columns */}
                      {activeTab === 'zonnepanelen' && (
                        <>
                          <td className="px-6 py-4 text-gray-500">{item.zon_specs_bcrg || '-'}</td>
                          <td className="px-6 py-4">{item.zon_opp_per_panelen} m²</td>
                          <td className="px-6 py-4">{item.zon_wattpiekvermogen} Wp</td>
                          <td className="px-6 py-4">{item.zon_bouwintegratie || '-'}</td>
                        </>
                      )}

                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2.5">
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-1.5 text-gray-400 hover:text-[#0097a7] hover:bg-[#0097a7]/5 rounded transition-all"
                            title="Item bewerken"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded transition-all"
                            title="Item verwijderen"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Editor Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white rounded-sm border border-gray-200 w-full max-w-lg shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
                {editingItem ? t('library.editModel') : t('library.addModel')}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-700">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col">
                  <label className="text-[10px] font-bold uppercase text-gray-500 tracking-wider mb-1.5">Merk</label>
                  <input
                    type="text"
                    required
                    value={formValues.merk || ''}
                    onChange={(e) => handleInputChange('merk', e.target.value)}
                    placeholder="bijv. Nefit"
                    className="px-3 py-2 text-xs border border-gray-200 rounded focus:ring-1 focus:ring-[#0097a7] focus:border-[#0097a7] outline-none"
                  />
                </div>
                <div className="flex flex-col">
                  <label className="text-[10px] font-bold uppercase text-gray-500 tracking-wider mb-1.5">Type / Model</label>
                  <input
                    type="text"
                    required
                    value={formValues.type || ''}
                    onChange={(e) => handleInputChange('type', e.target.value)}
                    placeholder="bijv. Trendline HRC30"
                    className="px-3 py-2 text-xs border border-gray-200 rounded focus:ring-1 focus:ring-[#0097a7] focus:border-[#0097a7] outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col">
                <label className="text-[10px] font-bold uppercase text-gray-500 tracking-wider mb-1.5">Systeem Categorie</label>
                <input
                  type="text"
                  required
                  value={formValues.systeem || ''}
                  onChange={(e) => handleInputChange('systeem', e.target.value)}
                  placeholder="bijv. HR-Combiketel of Warmtepomp"
                  className="px-3 py-2 text-xs border border-gray-200 rounded focus:ring-1 focus:ring-[#0097a7] focus:border-[#0097a7] outline-none"
                />
              </div>

              {/* Verwarming-specific inputs */}
              {activeTab === 'verwarming' && (
                <div className="border-t border-gray-100 pt-4 space-y-4">
                  <h4 className="text-[10px] font-black uppercase text-[#0097a7] tracking-widest">Kenmerken (Verwarming)</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Specs (BCRG)</label>
                      <input
                        type="text"
                        value={formValues.verwarm_specs_bcrg || ''}
                        onChange={(e) => handleInputChange('verwarm_specs_bcrg', e.target.value)}
                        placeholder="BCRG 2022.0911"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Type Opwekker</label>
                      <input
                        type="text"
                        value={formValues.verwarm_type_opwekker || ''}
                        onChange={(e) => handleInputChange('verwarm_type_opwekker', e.target.value)}
                        placeholder="Gasgestookte ketel"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Distributiemedium</label>
                      <input
                        type="text"
                        value={formValues.verwarm_distributiemedium || ''}
                        onChange={(e) => handleInputChange('verwarm_distributiemedium', e.target.value)}
                        placeholder="Water"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Watertemperatuur</label>
                      <input
                        type="text"
                        value={formValues.verwarm_water_temp || ''}
                        onChange={(e) => handleInputChange('verwarm_water_temp', e.target.value)}
                        placeholder="55°C / 45°C"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Afgiftesysteem</label>
                      <input
                        type="text"
                        value={formValues.verwarm_afgiftesysteem || ''}
                        onChange={(e) => handleInputChange('verwarm_afgiftesysteem', e.target.value)}
                        placeholder="LT Radiatoren"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Regeling</label>
                      <input
                        type="text"
                        value={formValues.verwarm_regeling || ''}
                        onChange={(e) => handleInputChange('verwarm_regeling', e.target.value)}
                        placeholder="Weersafhankelijk"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Ventilatie-specific inputs */}
              {activeTab === 'ventilatie' && (
                <div className="border-t border-gray-100 pt-4 space-y-4">
                  <h4 className="text-[10px] font-black uppercase text-[#0097a7] tracking-widest">Kenmerken (Ventilatie)</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Specs (BCRG)</label>
                      <input
                        type="text"
                        value={formValues.vent_specs_bcrg || ''}
                        onChange={(e) => handleInputChange('vent_specs_bcrg', e.target.value)}
                        placeholder="BCRG 2023.0124"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Ventilatiesysteem</label>
                      <input
                        type="text"
                        value={formValues.vent_ventilatiesysteem || ''}
                        onChange={(e) => handleInputChange('vent_ventilatiesysteem', e.target.value)}
                        placeholder="Type C.4a"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Subsysteem</label>
                      <input
                        type="text"
                        value={formValues.vent_subsysteem || ''}
                        onChange={(e) => handleInputChange('vent_subsysteem', e.target.value)}
                        placeholder="Woonhuisventilator"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Luchtdichtheid</label>
                      <input
                        type="text"
                        value={formValues.vent_luchtdichtheid || ''}
                        onChange={(e) => handleInputChange('vent_luchtdichtheid', e.target.value)}
                        placeholder="Klasse 2"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Ventilatoren</label>
                      <input
                        type="text"
                        value={formValues.vent_ventilatoren || ''}
                        onChange={(e) => handleInputChange('vent_ventilatoren', e.target.value)}
                        placeholder="Gelijkstroom"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Ventilator Type</label>
                      <input
                        type="text"
                        value={formValues.vent_type_ventilator || ''}
                        onChange={(e) => handleInputChange('vent_type_ventilator', e.target.value)}
                        placeholder="Centrifugaal"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Tapwater-specific inputs */}
              {activeTab === 'tapwater' && (
                <div className="border-t border-gray-100 pt-4 space-y-4">
                  <h4 className="text-[10px] font-black uppercase text-[#0097a7] tracking-widest">Kenmerken (Tapwater)</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Specs (BCRG)</label>
                      <input
                        type="text"
                        value={formValues.tap_specs_bcrg || ''}
                        onChange={(e) => handleInputChange('tap_specs_bcrg', e.target.value)}
                        placeholder="BCRG 2023.0089"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Type Installatie</label>
                      <input
                        type="text"
                        value={formValues.tap_type_installatie || ''}
                        onChange={(e) => handleInputChange('tap_type_installatie', e.target.value)}
                        placeholder="Individueel"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Type Opwekker</label>
                      <input
                        type="text"
                        value={formValues.tap_type_opwekker || ''}
                        onChange={(e) => handleInputChange('tap_type_opwekker', e.target.value)}
                        placeholder="Gasgestookte ketel combi"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Afgifte Keuken (Ja/Nee)</label>
                      <input
                        type="text"
                        value={formValues.tap_afgifte_keuken || ''}
                        onChange={(e) => handleInputChange('tap_afgifte_keuken', e.target.value)}
                        placeholder="Ja"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Afgifte Badkamer (Ja/Nee)</label>
                      <input
                        type="text"
                        value={formValues.tap_afgifte_badkamer || ''}
                        onChange={(e) => handleInputChange('tap_afgifte_badkamer', e.target.value)}
                        placeholder="Ja"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Circulatieleiding (Ja/Nee)</label>
                      <input
                        type="text"
                        value={formValues.tap_circulatieleiding || ''}
                        onChange={(e) => handleInputChange('tap_circulatieleiding', e.target.value)}
                        placeholder="Nee"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col w-1/2 pr-2">
                    <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">DWTW (Ja/Nee)</label>
                    <input
                      type="text"
                      value={formValues.tap_dwtw || ''}
                      onChange={(e) => handleInputChange('tap_dwtw', e.target.value)}
                      placeholder="Nee"
                      className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Koeling-specific inputs */}
              {activeTab === 'koeling' && (
                <div className="border-t border-gray-100 pt-4 space-y-4">
                  <h4 className="text-[10px] font-black uppercase text-[#0097a7] tracking-widest">Kenmerken (Koeling)</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Specs (BCRG)</label>
                      <input
                        type="text"
                        value={formValues.koel_specs_bcrg || ''}
                        onChange={(e) => handleInputChange('koel_specs_bcrg', e.target.value)}
                        placeholder="BCRG 2021.0566"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Type Installatie</label>
                      <input
                        type="text"
                        value={formValues.koel_type_installatie || ''}
                        onChange={(e) => handleInputChange('koel_type_installatie', e.target.value)}
                        placeholder="Individueel"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Expansie Type</label>
                      <input
                        type="text"
                        value={formValues.koel_expansie || ''}
                        onChange={(e) => handleInputChange('koel_expansie', e.target.value)}
                        placeholder="Directe expansie (DX)"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Distributiemedium</label>
                      <input
                        type="text"
                        value={formValues.koel_distributiemedium || ''}
                        onChange={(e) => handleInputChange('koel_distributiemedium', e.target.value)}
                        placeholder="Lucht"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Water Temp</label>
                      <input
                        type="text"
                        value={formValues.koel_water_temp || ''}
                        onChange={(e) => handleInputChange('koel_water_temp', e.target.value)}
                        placeholder="-"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Afgiftesysteem</label>
                      <input
                        type="text"
                        value={formValues.koel_afgiftesysteem || ''}
                        onChange={(e) => handleInputChange('koel_afgiftesysteem', e.target.value)}
                        placeholder="Wandmodel"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col w-1/2 pr-2">
                    <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Regeling</label>
                    <input
                      type="text"
                      value={formValues.koel_regeling || ''}
                      onChange={(e) => handleInputChange('koel_regeling', e.target.value)}
                      placeholder="Infrarood"
                      className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Zonnepanelen-specific inputs */}
              {activeTab === 'zonnepanelen' && (
                <div className="border-t border-gray-100 pt-4 space-y-4">
                  <h4 className="text-[10px] font-black uppercase text-[#0097a7] tracking-widest">Kenmerken (Zonnepanelen)</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Specs (BCRG)</label>
                      <input
                        type="text"
                        value={formValues.zon_specs_bcrg || ''}
                        onChange={(e) => handleInputChange('zon_specs_bcrg', e.target.value)}
                        placeholder="PV 2022.1105"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Oppervlakte per paneel (m²)</label>
                      <input
                        type="text"
                        value={formValues.zon_opp_per_panelen || ''}
                        onChange={(e) => handleInputChange('zon_opp_per_panelen', e.target.value)}
                        placeholder="1.65"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Wattpiekvermogen (Wp)</label>
                      <input
                        type="text"
                        value={formValues.zon_wattpiekvermogen || ''}
                        onChange={(e) => handleInputChange('zon_wattpiekvermogen', e.target.value)}
                        placeholder="370"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                    <div className="flex flex-col">
                      <label className="text-[9px] font-bold uppercase text-gray-400 mb-1">Bouwintegratie</label>
                      <input
                        type="text"
                        value={formValues.zon_bouwintegratie || ''}
                        onChange={(e) => handleInputChange('zon_bouwintegratie', e.target.value)}
                        placeholder="Matig (In/op dak)"
                        className="px-3 py-2 text-xs border border-gray-200 rounded outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}
            </form>

            <div className="bg-gray-50 px-6 py-4 border-t border-gray-200 flex justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 border border-gray-200 hover:bg-gray-100 text-gray-700 text-xs font-bold rounded-sm transition-all"
              >
                {t('library.cancel') || 'Annuleren'}
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="flex items-center justify-center gap-1.5 px-4 py-2 bg-[#0097a7] hover:bg-[#00838f] text-white text-xs font-bold rounded-sm shadow-sm transition-all disabled:opacity-50"
              >
                {saving && <Loader2 className="animate-spin" size={14} />}
                {t('library.save') || 'Opslaan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
