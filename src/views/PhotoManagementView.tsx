import React, { useState, useEffect } from 'react';
import { Image as ImageIcon, Upload, Trash2, Loader2, AlertCircle, CheckCircle2, ChevronRight, Filter, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface Audit {
  id: string;
  short_id?: string;
  created_at: string;
  updated_at: string;
  building_details?: {
    adres: string;
    postcode: string;
    plaats: string;
  };
  client?: {
    name: string;
    address: string;
  };
}

interface Photo {
  id: string;
  audit_id: string;
  audit_short_id?: string;
  constructie_id?: string;
  scope?: string;
  room_id?: string;
  category?: string;
  subcategory?: string;
  floor_key?: string;
  file_name?: string;
  file_type?: string;
  file_size?: number;
  file_url: string;
  uploaded_at: string;
}

export default function PhotoManagementView() {
  const { t } = useLanguage();
  const [audits, setAudits] = useState<Audit[]>([]);
  const [selectedAuditId, setSelectedAuditId] = useState<string>('');
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loadingAudits, setLoadingAudits] = useState(true);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form states
  const [photoScope, setPhotoScope] = useState<'external' | 'internal'>('external');
  const [photoCategory, setPhotoCategory] = useState('voor');
  const [photoSubcategory, setPhotoSubcategory] = useState('');
  const [photoFloor, setPhotoFloor] = useState('BG');
  const [photoRoom, setPhotoRoom] = useState('');
  const [selectedPhotoForModal, setSelectedPhotoForModal] = useState<string | null>(null);

  const API_BASE = '';
  const PHOTO_BASE_URL = window.location.hostname ? `${window.location.protocol}//${window.location.hostname}:8000` : '';

  const getHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      'Authorization': token ? `Bearer ${token}` : ''
    };
  };

  const fetchAudits = async () => {
    setLoadingAudits(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/audits`, { headers: getHeaders() });
      if (!res.ok) throw new Error(t('photoManagement.errorLoadAudits'));
      const data = await res.json();
      setAudits(data);
      if (data.length > 0) {
        setSelectedAuditId(data[0].id);
      }
    } catch (err: any) {
      setError(err.message || t('photoManagement.errorLoadAudits'));
    } finally {
      setLoadingAudits(false);
    }
  };

  const fetchPhotos = async (auditId: string) => {
    if (!auditId) return;
    setLoadingPhotos(true);
    try {
      const res = await fetch(`${API_BASE}/api/audits/${auditId}/photos`, { headers: getHeaders() });
      if (!res.ok) throw new Error(t('photoManagement.errorLoadPhotos'));
      const data = await res.json();
      setPhotos(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoadingPhotos(false);
    }
  };

  useEffect(() => {
    fetchAudits();
  }, []);

  useEffect(() => {
    if (selectedAuditId) {
      fetchPhotos(selectedAuditId);
    } else {
      setPhotos([]);
    }
  }, [selectedAuditId]);

  const triggerSuccess = (msg: string) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(null), 3000);
  };

  const handleUpload = async (file: File) => {
    if (!selectedAuditId || !file) return;
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('scope', photoScope);
      formData.append('category', photoCategory);
      if (photoSubcategory) formData.append('subcategory', photoSubcategory);
      if (photoScope === 'internal') {
        formData.append('floor_key', photoFloor);
        if (photoRoom) formData.append('room_id', photoRoom);
      }

      const res = await fetch(`${API_BASE}/api/audits/${selectedAuditId}/photos`, {
        method: 'POST',
        headers: getHeaders(),
        body: formData
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || t('photoManagement.errorUpload'));
      }

      triggerSuccess(t('photoManagement.successUpload'));
      setPhotoSubcategory('');
      setPhotoRoom('');
      fetchPhotos(selectedAuditId);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (photoId: string) => {
    if (!confirm(t('photoManagement.confirmDelete'))) return;
    try {
      const res = await fetch(`${API_BASE}/api/photos/${photoId}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (!res.ok) throw new Error(t('photoManagement.errorDelete'));
      triggerSuccess(t('photoManagement.successDelete'));
      fetchPhotos(selectedAuditId);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const selectedAudit = audits.find(a => a.id === selectedAuditId);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{t('photoManagement.title')}</h1>
          <p className="text-sm text-gray-500 mt-1">{t('photoManagement.desc')}</p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-sm flex items-start gap-3 text-red-700 text-sm">
          <AlertCircle className="shrink-0 mt-0.5" size={16} />
          <div>{error}</div>
        </div>
      )}

      {success && (
        <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-sm flex items-start gap-3 text-emerald-700 text-sm">
          <CheckCircle2 className="shrink-0 mt-0.5" size={16} />
          <div>{success}</div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Gallery Section */}
        <div className="lg:col-span-2 space-y-6">
          {/* Dossier Selector */}
          <div className="bg-white border border-gray-200 rounded-sm p-4 shadow-xs flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex items-center gap-2 text-gray-700 shrink-0">
              <Filter size={16} className="text-primary" />
              <span className="text-xs font-bold uppercase tracking-wider">{t('photoManagement.lblSelectDossier')}:</span>
            </div>
            {loadingAudits ? (
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <Loader2 className="animate-spin" size={14} /> {t('photoManagement.loadingAudits')}
              </div>
            ) : (
              <select
                value={selectedAuditId}
                onChange={(e) => setSelectedAuditId(e.target.value)}
                className="flex-1 text-xs border border-gray-200 rounded-sm p-2 bg-gray-50 focus:ring-1 focus:ring-primary font-bold"
              >
                <option value="" disabled>{t('photoManagement.selectDossierPrompt')}</option>
                {audits.map((a) => {
                  const addr = a.building_details?.adres || a.client?.address || 'Onbekend adres';
                  const shortId = a.short_id ? ` (ID: ${a.short_id})` : '';
                  return (
                    <option key={a.id} value={a.id}>
                      {addr}{shortId}
                    </option>
                  );
                })}
              </select>
            )}
          </div>

          {/* Photos Grid */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-widest flex items-center justify-between">
              <span>{t('photoManagement.uploadedPhotos')} ({photos.length})</span>
              {loadingPhotos && <Loader2 className="animate-spin text-primary" size={12} />}
            </h3>

            {loadingPhotos && photos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 bg-white border border-gray-200 rounded-sm">
                <Loader2 className="animate-spin text-primary mb-3" size={24} />
                <span className="text-xs text-gray-400">{t('photoManagement.loadingPhotos')}</span>
              </div>
            ) : photos.length === 0 ? (
              <div className="bg-white border border-gray-200 rounded-sm p-12 text-center text-gray-400 italic text-sm">
                {t('photoManagement.noPhotosFound')}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {photos.map((photo) => (
                  <div key={photo.id} className="bg-white border border-gray-200 rounded-sm overflow-hidden hover:shadow-md transition-all flex flex-col group">
                    <div className="relative aspect-video bg-gray-50 flex items-center justify-center overflow-hidden">
                      <img
                        src={`${PHOTO_BASE_URL}/api/photos/${photo.id}/file`}
                        alt={photo.file_name}
                        onClick={() => setSelectedPhotoForModal(photo.id)}
                        className="w-full h-full object-cover cursor-pointer hover:scale-105 transition-transform duration-200"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.src = "https://placehold.co/400x300?text=Afbeelding+niet+gevonden";
                        }}
                      />
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleDelete(photo.id)}
                          className="p-1.5 bg-white hover:bg-red-50 text-red-500 rounded-full shadow-md border border-gray-200"
                          title={t('photoManagement.confirmDelete')}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <div className="p-4 text-xs space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`px-1.5 py-0.5 rounded-sm text-[8px] font-bold uppercase tracking-wider border ${
                          photo.scope === 'external'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-blue-50 border-blue-200 text-blue-700'
                        }`}>
                          {(photo.scope === 'external' || photo.scope === 'exterior') ? t('photoManagement.lblExternal') : t('photoManagement.lblInternal')}
                        </span>
                        <span className="bg-gray-100 text-gray-700 text-[8px] font-bold border border-gray-200 px-1.5 py-0.5 rounded-sm uppercase">
                          {photo.category}
                        </span>
                        {photo.floor_key && (
                          <span className="bg-purple-50 text-purple-700 text-[8px] font-bold border border-purple-200 px-1.5 py-0.5 rounded-sm">
                            {t('photoManagement.floorShort')}: {photo.floor_key}
                          </span>
                        )}
                      </div>
                      {photo.room_id && (
                        <div className="text-[10px] text-gray-500 font-medium">
                          {t('photoManagement.roomLabel')}: <span className="font-bold text-gray-700">{photo.room_id}</span>
                        </div>
                      )}
                      {photo.subcategory && (
                        <div className="text-[10px] text-gray-500 mt-0.5">
                          {t('photoManagement.tagLabel')}: <span className="font-bold text-gray-700">{photo.subcategory}</span>
                        </div>
                      )}
                      <div className="text-[9px] text-gray-400 mt-2 border-t pt-2 font-mono truncate flex items-center justify-between">
                        <span>{photo.file_name}</span>
                        <span>{photo.file_size ? `${(photo.file_size / 1024).toFixed(1)} KB` : ''}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Upload Form Section */}
        <div className="bg-white border border-gray-200 p-6 rounded-sm shadow-xs h-fit space-y-4">
          <h3 className="font-bold text-sm text-gray-800 uppercase tracking-wider flex items-center gap-2 border-b pb-2">
            <Upload size={15} className="text-primary" /> {t('photoManagement.uploadTitle')}
          </h3>

          {!selectedAuditId ? (
            <div className="text-xs text-gray-400 italic">Selecteer eerst een dossier om een foto te kunnen uploaden.</div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">{t('photoManagement.scopeLabel')}</label>
                <select
                  value={photoScope}
                  onChange={(e) => {
                    const sc = e.target.value as 'external' | 'internal';
                    setPhotoScope(sc);
                    setPhotoCategory(sc === 'external' ? 'voor' : 'general');
                  }}
                  className="w-full text-xs border border-gray-200 rounded-sm p-2 bg-gray-50 focus:ring-1 focus:ring-primary font-bold"
                >
                  <option value="external">{t('photoManagement.scopeExtOption')}</option>
                  <option value="internal">{t('photoManagement.scopeIntOption')}</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">
                  {t('photoManagement.categoryLabel')}
                </label>
                <select
                  value={photoCategory}
                  onChange={(e) => setPhotoCategory(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-sm p-2 bg-gray-50 focus:ring-1 focus:ring-primary font-bold"
                >
                  {photoScope === 'external' ? (
                    <>
                      <option value="voor">{t('photoManagement.optVoor')}</option>
                      <option value="achter">{t('photoManagement.optAchter')}</option>
                      <option value="links">{t('photoManagement.optLinks')}</option>
                      <option value="rechts">{t('photoManagement.optRechts')}</option>
                    </>
                  ) : (
                    <>
                      <option value="general">{t('photoManagement.optGeneral')}</option>
                      <option value="door">{t('photoManagement.optDoor')}</option>
                      <option value="window">{t('photoManagement.optWindow')}</option>
                      <option value="installatie">{t('photoManagement.optInstall')}</option>
                      <option value="insulatie">{t('photoManagement.optInsul')}</option>
                    </>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">{t('photoManagement.subcatLabel')}</label>
                <input
                  type="text"
                  placeholder={t('photoManagement.subcatPlaceholder')}
                  value={photoSubcategory}
                  onChange={(e) => setPhotoSubcategory(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-sm p-2 bg-gray-50 focus:ring-1 focus:ring-primary"
                />
              </div>

              {photoScope === 'internal' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">{t('photoManagement.floorLabel')}</label>
                    <select
                      value={photoFloor}
                      onChange={(e) => setPhotoFloor(e.target.value)}
                      className="w-full text-xs border border-gray-200 rounded-sm p-2 bg-gray-50 focus:ring-1 focus:ring-primary"
                    >
                      <option value="BG">{t('photoManagement.optBG')}</option>
                      <option value="1e">{t('photoManagement.opt1e')}</option>
                      <option value="2e">{t('photoManagement.opt2e')}</option>
                      <option value="3e">{t('photoManagement.opt3e')}</option>
                      <option value="zolder">{t('photoManagement.optZolder')}</option>
                      <option value="kelder">{t('photoManagement.optKelder')}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-500 mb-1">{t('photoManagement.roomCodeLabel')}</label>
                    <input
                      type="text"
                      placeholder={t('photoManagement.roomPlaceholder')}
                      value={photoRoom}
                      onChange={(e) => setPhotoRoom(e.target.value)}
                      className="w-full text-xs border border-gray-200 rounded-sm p-2 bg-gray-50 focus:ring-1 focus:ring-primary"
                    />
                  </div>
                </div>
              )}

              <div className="pt-2">
                <input
                  type="file"
                  id="page-photo-uploader-input"
                  className="hidden"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handleUpload(file);
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => document.getElementById('page-photo-uploader-input')?.click()}
                  className="w-full py-2.5 bg-primary text-white font-bold rounded-sm text-xs transition-all flex items-center justify-center gap-2 hover:bg-primary/95 disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="animate-spin" size={14} /> {t('photoManagement.btnUploading')}
                    </>
                  ) : (
                    <>
                      <ImageIcon size={14} /> {t('photoManagement.btnUpload')}
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* Lightbox / Full Size Photo View Modal */}
      {selectedPhotoForModal && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 animate-fade-in"
          onClick={() => setSelectedPhotoForModal(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] bg-white rounded-sm overflow-hidden shadow-2xl flex flex-col" onClick={(e) => e.stopPropagation()}>
            <button 
              className="absolute top-3 right-3 p-1.5 bg-black/60 hover:bg-black/80 text-white rounded-full transition-colors z-10"
              onClick={() => setSelectedPhotoForModal(null)}
            >
              <X size={18} />
            </button>
            <img 
              src={`${PHOTO_BASE_URL}/api/photos/${selectedPhotoForModal}/file`} 
              alt="Full Size View" 
              className="max-h-[80vh] object-contain"
              onError={(e) => {
                e.currentTarget.src = "https://placehold.co/800x600?text=Afbeelding+niet+gevonden";
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
