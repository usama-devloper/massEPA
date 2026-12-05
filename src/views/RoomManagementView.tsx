import React, { useState, useEffect } from 'react';
import { Layers, Plus, Trash2, Edit2, Link, X, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface RoomComponent {
  id: string;
  name: string;
  code: string;
}

interface RoomType {
  id: string;
  name: string;
  code: string;
  components: RoomComponent[];
}

export default function RoomManagementView() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'types' | 'components'>('types');
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [components, setComponents] = useState<RoomComponent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Forms states
  const [newTypeName, setNewTypeName] = useState('');
  const [newTypeCode, setNewTypeCode] = useState('');
  const [editingType, setEditingType] = useState<RoomType | null>(null);

  const [newCompName, setNewCompName] = useState('');
  const [newCompCode, setNewCompCode] = useState('');
  const [editingComp, setEditingComp] = useState<RoomComponent | null>(null);

  const getHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    };
  };

  const API_BASE = ''; // backend runs on port 8000

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [typesRes, compsRes] = await Promise.all([
        fetch(`${API_BASE}/api/admin/room-types`, { headers: getHeaders() }),
        fetch(`${API_BASE}/api/admin/room-components`, { headers: getHeaders() })
      ]);

      if (!typesRes.ok || !compsRes.ok) {
        throw new Error(t('roomManagement.errorLoad'));
      }

      const typesData = await typesRes.json();
      const compsData = await compsRes.json();

      setRoomTypes(typesData);
      setComponents(compsData);
    } catch (err: any) {
      setError(err.message || t('roomManagement.errorFetch'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const triggerSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  // --- Room Types Actions ---

  const handleCreateType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTypeName || !newTypeCode) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/room-types`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ name: newTypeName, code: newTypeCode.toUpperCase() })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || t('roomManagement.errorCreateType'));
      }
      triggerSuccess(t('roomManagement.successCreateType'));
      setNewTypeName('');
      setNewTypeCode('');
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleUpdateType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingType) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/room-types/${editingType.id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ name: editingType.name, code: editingType.code.toUpperCase() })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || t('roomManagement.errorUpdateType'));
      }
      triggerSuccess(t('roomManagement.successUpdateType'));
      setEditingType(null);
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteType = async (id: string) => {
    if (!confirm(t('roomManagement.confirmDeleteType'))) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/room-types/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (!res.ok) throw new Error(t('roomManagement.errorDeleteType'));
      triggerSuccess(t('roomManagement.successDeleteType'));
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // --- Room Components Actions ---

  const handleCreateComp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompName || !newCompCode) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/room-components`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ name: newCompName, code: newCompCode.toUpperCase() })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || t('roomManagement.errorCreateComp'));
      }
      triggerSuccess(t('roomManagement.successCreateComp'));
      setNewCompName('');
      setNewCompCode('');
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleUpdateComp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComp) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/room-components/${editingComp.id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ name: editingComp.name, code: editingComp.code.toUpperCase() })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || t('roomManagement.errorUpdateComp'));
      }
      triggerSuccess(t('roomManagement.successUpdateComp'));
      setEditingComp(null);
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteComp = async (id: string) => {
    if (!confirm(t('roomManagement.confirmDeleteComp'))) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/room-components/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (!res.ok) throw new Error(t('roomManagement.errorDeleteComp'));
      triggerSuccess(t('roomManagement.successDeleteComp'));
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  // --- Linking / Unlinking ---

  const handleLinkComponent = async (roomTypeId: string, componentId: string) => {
    if (!componentId) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/room-types/${roomTypeId}/components`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ component_id: componentId })
      });
      if (!res.ok) throw new Error(t('roomManagement.errorLink'));
      triggerSuccess(t('roomManagement.successLink'));
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleUnlinkComponent = async (roomTypeId: string, componentId: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/room-types/${roomTypeId}/components/${componentId}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (!res.ok) throw new Error(t('roomManagement.errorUnlink'));
      triggerSuccess(t('roomManagement.successUnlink'));
      fetchData();
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading && roomTypes.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="animate-spin text-primary mb-4" size={40} />
        <span className="text-sm text-gray-500">{t('roomManagement.loading')}</span>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{t('roomManagement.title')}</h1>
          <p className="text-sm text-gray-500 mt-1">{t('roomManagement.manageTypesDesc')}</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-sm flex items-start gap-3 text-red-700 text-sm">
          <AlertCircle className="shrink-0 mt-0.5" size={16} />
          <div>{error}</div>
        </div>
      )}

      {successMsg && (
        <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-sm flex items-start gap-3 text-emerald-700 text-sm">
          <CheckCircle2 className="shrink-0 mt-0.5" size={16} />
          <div>{successMsg}</div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-gray-200 mb-6 bg-white p-1 rounded-sm shadow-xs">
        <button
          onClick={() => setActiveTab('types')}
          className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider rounded-sm transition-all ${
            activeTab === 'types' ? 'bg-primary text-white' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          {t('roomManagement.typesTab')}
        </button>
        <button
          onClick={() => setActiveTab('components')}
          className={`flex-1 py-2.5 text-xs font-bold uppercase tracking-wider rounded-sm transition-all ${
            activeTab === 'components' ? 'bg-primary text-white' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
          }`}
        >
          {t('roomManagement.componentsTab')}
        </button>
      </div>

      {activeTab === 'types' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Grid: Room Types */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-xs font-bold text-gray-700 uppercase tracking-widest mb-4">{t('roomManagement.manageTypesTitle')} ({roomTypes.length})</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {roomTypes.map((rt) => {
                const linkedIds = new Set(rt.components.map(c => c.id));
                const availableToLink = components.filter(c => !linkedIds.has(c.id));

                return (
                  <div key={rt.id} className="bg-white border border-gray-200 rounded-sm p-5 hover:shadow-md transition-all flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-bold text-gray-900 text-sm tracking-tight">{rt.name}</h3>
                          <span className="text-[10px] font-mono bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-sm uppercase tracking-wider font-bold mt-1 inline-block">
                            {rt.code}
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setEditingType(rt)}
                            className="p-1 hover:bg-gray-100 rounded-sm text-gray-400 hover:text-gray-600 transition-colors"
                            title={t('roomManagement.tooltipEdit')}
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={() => handleDeleteType(rt.id)}
                            className="p-1 hover:bg-red-50 rounded-sm text-gray-400 hover:text-red-600 transition-colors"
                            title={t('roomManagement.tooltipDelete')}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      {/* Linked components */}
                      <div className="mt-4">
                        <span className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider mb-2">{t('roomManagement.linkedComponents')}</span>
                        {rt.components.length === 0 ? (
                          <span className="text-xs text-gray-400 italic">{t('roomManagement.noComponentsLinked')}</span>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {rt.components.map((comp) => (
                              <span key={comp.id} className="bg-blue-50 text-blue-700 text-[10px] font-medium px-2 py-0.5 border border-blue-200 rounded-sm flex items-center gap-1 group">
                                {comp.name}
                                <button
                                  onClick={() => handleUnlinkComponent(rt.id, comp.id)}
                                  className="text-blue-400 hover:text-blue-600 font-bold ml-1 rounded-full p-0.5 group-hover:bg-blue-100"
                                  title={t('roomManagement.tooltipUnlink')}
                                >
                                  <X size={10} />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Quick Link Dropdown */}
                    {availableToLink.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-gray-100">
                        <label className="block text-[9px] uppercase font-bold text-gray-400 tracking-wider mb-1">{t('roomManagement.addComponent')}</label>
                        <select
                          onChange={(e) => {
                            handleLinkComponent(rt.id, e.target.value);
                            e.target.value = '';
                          }}
                          className="w-full text-xs border border-gray-200 rounded-sm bg-gray-50 p-1.5 focus:ring-1 focus:ring-primary"
                          defaultValue=""
                        >
                          <option value="" disabled>{t('roomManagement.selectComponentPrompt')}</option>
                          {availableToLink.map(c => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Side form: Add / Edit Room Type */}
          <div className="bg-white border border-gray-200 p-6 rounded-sm shadow-xs h-fit">
            {editingType ? (
              <form onSubmit={handleUpdateType} className="space-y-4">
                <h3 className="font-bold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-2">
                  <Edit2 size={15} className="text-primary" /> {t('roomManagement.editTypeTitle')}
                </h3>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('roomManagement.typeNameLabel')}</label>
                  <input
                    type="text"
                    value={editingType.name}
                    onChange={(e) => setEditingType({ ...editingType, name: e.target.value })}
                    className="w-full text-xs border border-gray-200 rounded-sm p-2 focus:ring-1 focus:ring-primary"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('roomManagement.typeCodeLabel')}</label>
                  <input
                    type="text"
                    value={editingType.code}
                    onChange={(e) => setEditingType({ ...editingType, code: e.target.value.toUpperCase() })}
                    className="w-full text-xs border border-gray-200 rounded-sm p-2 focus:ring-1 focus:ring-primary uppercase"
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-2 bg-primary text-white text-xs font-bold rounded-sm hover:bg-primary/95 transition-all shadow-xs"
                  >
                    {t('roomManagement.btnSave')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingType(null)}
                    className="flex-1 py-2 bg-white border border-gray-200 text-xs font-bold text-gray-600 rounded-sm hover:bg-gray-50"
                  >
                    {t('roomManagement.btnCancel')}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleCreateType} className="space-y-4">
                <h3 className="font-bold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-2">
                  <Plus size={15} className="text-primary" /> {t('roomManagement.addTypeTitle')}
                </h3>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('roomManagement.typeNameLabel')}</label>
                  <input
                    type="text"
                    placeholder={t('roomManagement.typeNamePlaceholder')}
                    value={newTypeName}
                    onChange={(e) => setNewTypeName(e.target.value)}
                    className="w-full text-xs border border-gray-200 rounded-sm p-2 focus:ring-1 focus:ring-primary"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('roomManagement.typeCodeLabel')}</label>
                  <input
                    type="text"
                    placeholder={t('roomManagement.typeCodePlaceholder')}
                    value={newTypeCode}
                    onChange={(e) => setNewTypeCode(e.target.value)}
                    className="w-full text-xs border border-gray-200 rounded-sm p-2 focus:ring-1 focus:ring-primary uppercase"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-primary text-white text-xs font-bold rounded-sm hover:bg-primary/95 transition-all shadow-xs flex items-center justify-center gap-2"
                >
                  <Plus size={14} /> {t('roomManagement.btnCreateType')}
                </button>
              </form>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main List: Room Components */}
          <div className="lg:col-span-2 bg-white border border-gray-200 rounded-sm overflow-hidden">
            <div className="p-4 bg-gray-50/50 border-b border-gray-150 flex items-center justify-between">
              <h2 className="text-xs font-bold text-gray-700 uppercase tracking-widest">{t('roomManagement.existingComps')} ({components.length})</h2>
            </div>
            <div className="divide-y divide-gray-100">
              {components.length === 0 ? (
                <div className="p-8 text-center text-gray-400 italic text-sm">{t('roomManagement.noCompsFound')}</div>
              ) : (
                components.map((comp) => (
                  <div key={comp.id} className="p-4 flex items-center justify-between hover:bg-gray-50/30 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="bg-blue-50 text-blue-600 p-2 rounded-sm">
                        <Layers size={16} />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-gray-900">{comp.name}</h4>
                        <span className="text-[10px] font-mono font-bold bg-gray-100 text-gray-600 px-1 rounded-sm">{comp.code}</span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setEditingComp(comp)}
                        className="p-1.5 hover:bg-gray-100 rounded-sm text-gray-400 hover:text-gray-600 transition-all"
                        title={t('roomManagement.tooltipEdit')}
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => handleDeleteComp(comp.id)}
                        className="p-1.5 hover:bg-red-50 rounded-sm text-gray-400 hover:text-red-600 transition-all"
                        title={t('roomManagement.tooltipDelete')}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Side form: Add / Edit Room Component */}
          <div className="bg-white border border-gray-200 p-6 rounded-sm shadow-xs h-fit">
            {editingComp ? (
              <form onSubmit={handleUpdateComp} className="space-y-4">
                <h3 className="font-bold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-2">
                  <Edit2 size={15} className="text-primary" /> {t('roomManagement.editCompTitle')}
                </h3>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('roomManagement.compNameLabel')}</label>
                  <input
                    type="text"
                    value={editingComp.name}
                    onChange={(e) => setEditingComp({ ...editingComp, name: e.target.value })}
                    className="w-full text-xs border border-gray-200 rounded-sm p-2 focus:ring-1 focus:ring-primary"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('roomManagement.compCodeLabel')}</label>
                  <input
                    type="text"
                    value={editingComp.code}
                    onChange={(e) => setEditingComp({ ...editingComp, code: e.target.value.toUpperCase() })}
                    className="w-full text-xs border border-gray-200 rounded-sm p-2 focus:ring-1 focus:ring-primary uppercase"
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-2 bg-primary text-white text-xs font-bold rounded-sm hover:bg-primary/95 transition-all shadow-xs"
                  >
                    {t('roomManagement.btnSave')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingComp(null)}
                    className="flex-1 py-2 bg-white border border-gray-200 text-xs font-bold text-gray-600 rounded-sm hover:bg-gray-50"
                  >
                    {t('roomManagement.btnCancel')}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleCreateComp} className="space-y-4">
                <h3 className="font-bold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-2">
                  <Plus size={15} className="text-primary" /> {t('roomManagement.addCompTitle')}
                </h3>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('roomManagement.compNameLabel')}</label>
                  <input
                    type="text"
                    placeholder={t('roomManagement.compNamePlaceholder')}
                    value={newCompName}
                    onChange={(e) => setNewCompName(e.target.value)}
                    className="w-full text-xs border border-gray-200 rounded-sm p-2 focus:ring-1 focus:ring-primary"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">{t('roomManagement.compCodeLabel')}</label>
                  <input
                    type="text"
                    placeholder={t('roomManagement.compCodePlaceholder')}
                    value={newCompCode}
                    onChange={(e) => setNewCompCode(e.target.value)}
                    className="w-full text-xs border border-gray-200 rounded-sm p-2 focus:ring-1 focus:ring-primary uppercase"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-primary text-white text-xs font-bold rounded-sm hover:bg-primary/95 transition-all shadow-xs flex items-center justify-center gap-2"
                >
                  <Plus size={14} /> {t('roomManagement.btnCreateComp')}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
