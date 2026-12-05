import React, { useState, useEffect } from 'react';
import { InspectionData } from './backofficeTypes';
import { Image, Upload, Trash2, AlertCircle, X, ChevronLeft, ChevronRight, Check, Link2 } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { AppSelectWithOptions } from '../../components/common/AppSelect';
import { apiRequest } from '../../services/api';
import { getPhotoDisplayUrl, uploadPhotoToAPI } from '../../utils/photoApiSync';

const ElementSelect: React.FC<any> = ({ className, ...props }) => {
  return (
    <AppSelectWithOptions
      {...props}
      placeholder={undefined}
      className={`w-full text-xs font-semibold cursor-pointer ${className || ''}`}
    />
  );
};

interface PhotosViewProps {
  data: InspectionData;
  onChange: (path: string, value: any) => void;
  onConstructieChange?: (constructies: any[]) => void;
}

export const PhotosView: React.FC<PhotosViewProps> = ({ data, onChange, onConstructieChange }) => {
  const { t } = useLanguage();
  const [selectedElementId, setSelectedElementId] = useState<string>('');

  // Lightbox / Popup State
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [linkConstructieId, setLinkConstructieId] = useState<string>('');
  const [linkInstallatieCat, setLinkInstallatieCat] = useState<string>('');

  const [photoFlags, setPhotoFlags] = useState<Record<string, 'red' | 'yellow' | 'green' | null>>(() => {
    try {
      const saved = localStorage.getItem(`fotos_flags_${data?.clientId || 'default'}`);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const [photosList, setPhotosList] = useState<any[]>(data.photos || []);

  useEffect(() => {
    if (Array.isArray(data.photos) && data.photos.length > 0) {
      setPhotosList(data.photos);
    }
  }, [data.photos]);

  useEffect(() => {
    const fetchPhotos = async () => {
      try {
        if (data && data.id && !data.id.startsWith('cli_')) {
          const res = await apiRequest(`/api/audits/${data.id}/photos`, { method: 'GET' });
          if (Array.isArray(res)) {
            setPhotosList(res);
            return;
          }
        }
        
        // Fallback: Fetch from active audit list
        const audits = await apiRequest('/api/audits', { method: 'GET' });
        if (Array.isArray(audits) && audits.length > 0) {
          const targetAuditId = localStorage.getItem('active_audit_id') || audits[0].id;
          const activeAudit = audits.find((a: any) => a.id === targetAuditId) || audits[0];
          const res = await apiRequest(`/api/audits/${activeAudit.id}/photos`, { method: 'GET' });
          if (Array.isArray(res)) {
            setPhotosList(res);
          }
        }
      } catch (err) {
        console.error('Failed to fetch photos in PhotosView:', err);
      }
    };

    void fetchPhotos();
  }, [data?.id]);

  const handleDeleteApiPhoto = async (photoId: string) => {
    if (!window.confirm('Weet u zeker dat u deze foto wilt verwijderen?')) return;
    try {
      await apiRequest(`/api/photos/${photoId}`, { method: 'DELETE' });
      setPhotosList(prev => prev.filter(p => p.id !== photoId));
      if (lightboxIndex !== null && photosList[lightboxIndex]?.id === photoId) {
        setLightboxIndex(null);
      }
      alert('Foto succesvol verwijderd!');
    } catch (e: any) {
      console.error(e);
      alert(`Verwijderen mislukt: ${e.message}`);
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem(`fotos_flags_${data?.clientId || 'default'}`, JSON.stringify(photoFlags));
    } catch (e) {
      console.error(e);
    }
  }, [photoFlags, data?.clientId]);

  const togglePhotoFlag = (fieldKey: string, status: 'red' | 'yellow' | 'green') => {
    setPhotoFlags(prev => {
      const current = prev[fieldKey];
      return {
        ...prev,
        [fieldKey]: current === status ? null : status
      };
    });
  };

  const getRoomName = (roomId: string) => {
    const rooms = (data as any).rooms || [];
    const room = rooms.find((r: any) => r.id === roomId);
    return room ? room.roomName : 'Onbekende kamer';
  };

  const getPhotoFormattedInfo = (photo: any) => {
    if (!photo) return '';
    const scopeStr = photo.scope || '';
    const catStr = photo.category || '';
    const subcatStr = photo.subcategory || '';
    const roomName = photo.room_id ? getRoomName(photo.room_id) : '';
    const floor = photo.floor_key || '';

    const labels: string[] = [];

    if (scopeStr.toLowerCase() === 'exterior' || scopeStr.toLowerCase() === 'exterieur') {
      labels.push('Exterieur');
      if (catStr === 'voor') labels.push('Voorgevel');
      else if (catStr === 'achter') labels.push('Achtergevel');
      else if (catStr === 'links') labels.push('Linkerzijgevel');
      else if (catStr === 'rechts') labels.push('Rechterzijgevel');
      else if (catStr) labels.push(catStr);
    } else if (scopeStr.toLowerCase() === 'interior' || scopeStr.toLowerCase() === 'interieur') {
      labels.push('Interieur');
      if (roomName) labels.push(roomName);
      if (floor) labels.push(`(${floor})`);
      if (catStr) labels.push(catStr);
    } else if (scopeStr.toLowerCase() === 'insulation' || scopeStr.toLowerCase() === 'isolatie') {
      labels.push('Isolatie');
      if (catStr) labels.push(catStr);
    } else {
      if (scopeStr) labels.push(scopeStr);
      if (catStr) labels.push(catStr);
    }

    if (subcatStr) labels.push(subcatStr);

    return labels.filter(Boolean).join(' - ');
  };

  const eligibleConstructies = (data.constructies || []).filter(r => 
    ['Deur', 'Raam', 'Paneel', 'Gevel', 'Vloer', 'Dak'].includes(r.type)
  );

  const handleLinkToConstructie = (constructieId: string, photoUrl: string) => {
    if (!constructieId || !onConstructieChange) return;
    const targetElement = data.constructies?.find(c => c.id === constructieId);
    if (!targetElement) return;

    const updated = (data.constructies || []).map(r => {
      if (r.id === constructieId) {
        return {
          ...r,
          photoUrl: photoUrl,
          photoTag: `[${r.type}] ${r.naam}`
        };
      }
      return r;
    });

    onConstructieChange(updated);
    alert(`Foto is gekoppeld aan constructie-element: ${targetElement.naam}`);
  };

  const handleLinkToInstallation = (category: string, photoUrl: string, fileName: string) => {
    if (!category) return;
    const categoryKey = `files_${category}`;
    const existingFiles = (data.installations as any)?.[categoryKey] || [];
    const newFileObj = {
      name: fileName || 'linked_image.jpg',
      type: 'image/jpeg',
      size: 'Gekoppeld',
      dataUrl: photoUrl
    };

    const updatedFiles = [...existingFiles, newFileObj];
    onChange(`installations.${categoryKey}`, updatedFiles);

    const clientIdKey = data.id || 'default';
    const activeId = localStorage.getItem('installatie_active_id_current') || localStorage.getItem('installatie_active_id') || '1';
    const categoryPhotoFieldMap: Record<string, string> = {
      Ventilatie: 'ventPhotoUrl',
      Verwarming: 'verwarmPhotoUrl',
      Tapwater: 'tapPhotoUrl',
      Koeling: 'koelPhotoUrl',
      'Zonnepanelen': 'zonPhotoUrl'
    };
    const detailKey = categoryPhotoFieldMap[category] || '';
    if (detailKey) {
      // Persist to the active installation row so the autosave writes photo_url to the
      // installations table instead of only storing a local file list.
      onChange(`installations.${activeId}.${detailKey}`, photoUrl);
    }

    try {
      const savedList = localStorage.getItem(`mepa_installations_list_${clientIdKey}`);
      const list = savedList ? JSON.parse(savedList) : [];
      const nextList = Array.isArray(list) && list.length > 0
        ? list.map((inst: any) => String(inst.id) === String(activeId) ? {
            ...inst,
            details: {
              ...(inst.details || {}),
              [categoryKey]: [...(inst.details?.[categoryKey] || []), newFileObj],
              ...(detailKey ? { [detailKey]: photoUrl } : {})
            }
          } : inst)
        : [{ id: activeId, details: { [categoryKey]: [newFileObj], ...(detailKey ? { [detailKey]: photoUrl } : {}) } }];

      if (!nextList.some((inst: any) => String(inst.id) === String(activeId))) {
        nextList.push({ id: activeId, details: { [categoryKey]: [newFileObj], ...(detailKey ? { [detailKey]: photoUrl } : {}) } });
      }

      localStorage.setItem(`mepa_installations_list_${clientIdKey}`, JSON.stringify(nextList));
    } catch (e) {
      console.error(e);
    }
    alert(`Foto is gekoppeld aan installatiecategorie: ${category}`);
  };

  // Check where a photo url is currently linked
  const getLinkedStatus = (photoUrl: string) => {
    const links: string[] = [];
    
    // Check constructies
    data.constructies?.forEach(c => {
      if (c.photoUrl === photoUrl) {
        links.push(`[Constructie] ${c.naam}`);
      }
    });

    // Check installations
    const installatieCats = ['Verwarming', 'Ventilatie', 'Tapwater', 'Koeling', 'Zonnepanelen'];
    installatieCats.forEach(cat => {
      const filesKey = `files_${cat}`;
      const files = (data.installations as any)?.[filesKey] || [];
      if (files.some((f: any) => f.dataUrl === photoUrl)) {
        links.push(`[Installatie] ${cat}`);
      }
    });

    return links;
  };

  const handlePrevPhoto = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (lightboxIndex === null || photosList.length === 0) return;
    setLightboxIndex(prev => (prev === 0 ? photosList.length - 1 : prev! - 1));
  };

  const handleNextPhoto = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (lightboxIndex === null || photosList.length === 0) return;
    setLightboxIndex(prev => (prev === photosList.length - 1 ? 0 : prev! + 1));
  };

  const currentLightboxPhoto = lightboxIndex !== null ? photosList[lightboxIndex] : null;
  const currentLightboxDisplayUrl = currentLightboxPhoto ? getPhotoDisplayUrl(currentLightboxPhoto.file_url) : '';
  const currentLightboxLinks = currentLightboxPhoto ? getLinkedStatus(currentLightboxDisplayUrl) : [];

  return (
    <div className="max-w-4xl animate-in fade-in slide-in-from-bottom-4 duration-500 relative w-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-black text-on-background tracking-tight">{t('photos.title') || "Foto's"}</h1>
          <p className="text-xs text-on-surface-variant/60 mt-1">{t('photos.subtitle') || 'Beheer en koppel foto\'s aan constructie-elementen.'}</p>
        </div>
      </div>

      <div className="space-y-6">
        <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4 flex gap-3 text-left">
          <AlertCircle className="text-primary shrink-0 mt-0.5" size={16} />
          <div>
            <h4 className="text-xs font-black text-primary uppercase tracking-wider">{t('woningdossier.constructionPhotos') || 'CONSTRUCTIE FOTO\'S'}</h4>
            <p className="text-[11px] text-on-surface-variant/70 mt-1 leading-relaxed">
              {t('woningdossier.constructionPhotosDesc') || 'Upload bewijslast voor isolatie, kozijnen, beglazing en deuren. Koppel de foto direct aan een specifiek element.'}
            </p>
          </div>
        </div>

        <div className="bg-white border border-outline-variant/10 p-5 rounded-2xl shadow-sm text-left">
          <h3 className="text-xs font-black text-on-background uppercase tracking-wider flex items-center gap-1.5 mb-3">
            <Upload size={13} className="text-primary" /> {t('woningdossier.uploadAndTag') || 'Foto uploaden en taggen'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase font-bold text-on-surface-variant/50 mb-1">
                {t('woningdossier.selectDestination') || 'Selecteer bestemming element'}
              </label>
              <ElementSelect
                className="input-field cursor-pointer"
                value={selectedElementId}
                onChange={(e: any) => setSelectedElementId(e.target.value)}
              >
                <option value="">{t('woningdossier.chooseElement') || 'Kies een element...'}</option>
                {eligibleConstructies.map((c) => (
                  <option key={c.id} value={c.id}>
                    [{c.type}] {c.naam}
                  </option>
                ))}
              </ElementSelect>
            </div>
            <div>
              <label className="block text-[10px] uppercase font-bold text-on-surface-variant/50 mb-1">
                {t('woningdossier.uploadPhotoFile') || 'Upload fotobestand'}
              </label>
              <input 
                type="file"
                id="photos-bulk-img-uploader"
                className="hidden"
                accept="image/*"
                onChange={async (e) => {
                  const targetId = selectedElementId;
                  const file = e.target.files?.[0];
                  if (!file) return;

                  try {
                    let category = 'Algemeen';
                    let targetElement: any = null;
                    if (targetId) {
                      targetElement = (data.constructies || []).find(r => r.id === targetId);
                      category = targetElement ? `[${targetElement.type}] ${targetElement.naam}` : 'Constructie';
                    }
                    const scope = targetId ? 'constructie' : 'general';

                    const uploadedUrl = await uploadPhotoToAPI(file, scope, category, undefined, undefined, data.id);

                    if (targetId && onConstructieChange) {
                      const updated = (data.constructies || []).map(r => {
                        if (r.id === targetId) {
                          return {
                            ...r,
                            photoUrl: uploadedUrl,
                            photoTag: `[${r.type}] ${r.naam}`
                          };
                        }
                        return r;
                      });
                      onConstructieChange(updated);
                    }

                    setPhotosList(prev => [
                      {
                        id: `p_${Date.now()}`,
                        audit_id: data.id,
                        file_url: uploadedUrl,
                        scope,
                        category,
                        created_at: new Date().toISOString()
                      },
                      ...prev
                    ]);

                    setSelectedElementId('');
                    e.target.value = '';
                    alert(targetId ? `Foto succesvol geüpload en gekoppeld aan [${targetElement?.type}] ${targetElement?.naam}!` : 'Foto succesvol geüpload naar dossier!');
                  } catch (err: any) {
                    console.error('Failed to upload photo:', err);
                    alert(`Uploaden mislukt: ${err.message}`);
                  }
                }}
              />
               <button 
                 type="button"
                 onClick={() => {
                   document.getElementById('photos-bulk-img-uploader')?.click();
                 }}
                 className="w-full py-2.5 bg-gray-50 hover:bg-primary/5 hover:border-primary/50 text-on-surface-variant/70 hover:text-primary font-bold border border-outline-variant/20 border-dashed rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
               >
                 <Image size={15} /> {selectedElementId ? (t('woningdossier.uploadAndTag') || 'Foto uploaden & koppelen') : (t('woningdossier.selectAndUpload') || 'Selecteer bestand & upload')}
               </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Photos Per Element */}
          <div className="space-y-3 text-left">
            <h3 className="text-xs font-black text-on-surface-variant/75 uppercase tracking-wider font-display">
              {t('woningdossier.photosPerElement', { count: eligibleConstructies.length }) || `Foto's per element (${eligibleConstructies.length})`}
            </h3>
            <div className="space-y-3">
              {eligibleConstructies.map((item) => (
                <div key={item.id} className="bg-white border border-outline-variant/10 rounded-2xl p-4 hover:shadow-sm transition-all flex items-start gap-4">
                  <div className="w-20 h-20 bg-gray-50 border border-outline-variant/10 flex-shrink-0 rounded-xl overflow-hidden relative flex items-center justify-center group/img">
                    {item.photoUrl ? (
                      <>
                        <img src={item.photoUrl} alt={item.naam} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <div className="absolute inset-0 bg-black/40 opacity-100 lg:opacity-0 lg:group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                          <button 
                            type="button"
                            onClick={() => {
                              if (onConstructieChange) {
                                onConstructieChange((data.constructies || []).map(r => r.id === item.id ? { ...r, photoUrl: undefined, photoTag: undefined } : r));
                              }
                            }}
                            className="p-1.5 bg-white hover:bg-red-50 text-red-500 rounded-full shadow-md cursor-pointer"
                            title={t('woningdossier.removePhoto') || 'Verwijder foto'}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="text-center p-2 text-on-surface-variant/40">
                        <Image size={24} className="mx-auto mb-1 opacity-50" />
                        <span className="text-[9px] block font-bold">{t('structural.noPhoto') || 'Geen foto'}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex-1 flex flex-col justify-between min-h-[80px]">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`px-1.5 py-0.5 rounded-md text-[8px] font-black uppercase tracking-wider border ${
                          item.type === 'Deur' ? 'bg-orange-50 border-orange-200 text-orange-700' :
                          item.type === 'Raam' ? 'bg-blue-50 border-blue-200 text-blue-700' :
                          item.type === 'Paneel' ? 'bg-purple-50 border-purple-200 text-purple-700' :
                          item.type === 'Gevel' ? 'bg-green-50 border-green-200 text-green-700' :
                          item.type === 'Vloer' ? 'bg-cyan-50 border-cyan-200 text-cyan-700' :
                          'bg-pink-50 border-pink-200 text-pink-700'
                        }`}>
                          {item.type}
                        </span>
                        {item.photoUrl && (
                          <span className="bg-green-50 text-green-700 text-[8px] font-black border border-green-200 px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                            {t('woningdossier.tagged') || 'GETAGD'}
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-black text-on-background mt-1 leading-tight">{item.naam}</h4>
                    </div>

                    <div className="mt-2 text-left">
                      <input 
                        type="file" 
                        id={`photos-indirect-${item.id}`} 
                        className="hidden" 
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            const uploadedUrl = await uploadPhotoToAPI(file, 'constructie', `[${item.type}] ${item.naam}`, undefined, undefined, data.id);
                            if (onConstructieChange) {
                              const updated = (data.constructies || []).map(r => {
                                if (r.id === item.id) {
                                  return {
                                    ...r,
                                    photoUrl: uploadedUrl,
                                    photoTag: `[${r.type}] ${r.naam}`
                                  };
                                }
                                return r;
                              });
                              onConstructieChange(updated);
                            }
                            setPhotosList(prev => [
                              {
                                id: `p_${Date.now()}`,
                                audit_id: data.id,
                                file_url: uploadedUrl,
                                scope: 'constructie',
                                category: `[${item.type}] ${item.naam}`,
                                created_at: new Date().toISOString()
                              },
                              ...prev
                            ]);
                            e.target.value = '';
                            alert(`Foto succesvol geüpload voor ${item.naam}!`);
                          } catch (err: any) {
                            console.error('Failed to upload element photo:', err);
                            alert(`Uploaden mislukt: ${err.message}`);
                          }
                        }}
                      />
                      <div className="flex items-center justify-between w-full">
                        <button 
                          type="button"
                          onClick={() => document.getElementById(`photos-indirect-${item.id}`)?.click()}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-primary/10 border border-primary/20 text-primary hover:bg-primary/20 text-[9px] font-black rounded-lg transition-colors cursor-pointer uppercase tracking-wider"
                        >
                          <Upload size={10} /> {item.photoUrl ? (t('woningdossier.changePhoto') || 'Wijzig foto') : (t('woningdossier.linkPhoto') || 'Koppel foto')}
                        </button>
                        
                        {item.photoUrl && (
                          <div className="flex items-center gap-0.5 w-16 h-2.5 rounded-full overflow-hidden bg-gray-150 border border-outline-variant/10 shadow-xs">
                            <button
                              type="button"
                              onClick={() => togglePhotoFlag(item.id, 'red')}
                              className={`flex-1 h-full cursor-pointer transition-all duration-150 ${photoFlags[item.id] === 'red' ? 'bg-red-600' : 'bg-red-200/30 hover:bg-red-200/60'}`}
                              title="Rood - Foto kan onjuist zijn / Hoge prioriteit"
                            />
                            <button
                              type="button"
                              onClick={() => togglePhotoFlag(item.id, 'yellow')}
                              className={`flex-1 h-full cursor-pointer transition-all duration-150 ${photoFlags[item.id] === 'yellow' ? 'bg-amber-50' : 'bg-amber-200/30 hover:bg-amber-250/60'}`}
                              title="Geel - Twijfel over deze foto"
                            />
                            <button
                              type="button"
                              onClick={() => togglePhotoFlag(item.id, 'green')}
                              className={`flex-1 h-full cursor-pointer transition-all duration-150 ${photoFlags[item.id] === 'green' ? 'bg-green-600' : 'bg-green-200/30 hover:bg-green-250/60'}`}
                              title="Groen - Foto is akkoord"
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

          {/* Resident Photos */}
          <div className="space-y-3 text-left">
            <h3 className="text-xs font-black text-on-surface-variant/75 uppercase tracking-wider flex items-center gap-1.5 font-display">
              <Image size={14} className="text-pink-600" /> Foto's van Bewoner ({photosList.length})
            </h3>
            <div className="bg-white border border-outline-variant/10 p-4 rounded-2xl shadow-xs">
              {photosList.length === 0 ? (
                <p className="text-[11px] text-on-surface-variant/40 font-bold italic py-2">Geen bewoner foto's geüpload.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {photosList.map((photo, index) => (
                    <div key={photo.id} className="border border-outline-variant/10 rounded-xl overflow-hidden relative bg-gray-50 flex flex-col group/photo">
                      <div 
                        onClick={() => setLightboxIndex(index)}
                        className="h-28 w-full relative overflow-hidden flex items-center justify-center cursor-pointer group-hover/photo:opacity-90 transition-opacity"
                      >
                        <img src={getPhotoDisplayUrl(photo.file_url)} alt={photo.file_name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/photo:opacity-100 transition-opacity flex items-center justify-center gap-2">
                          <span className="p-1.5 bg-white text-primary rounded-full shadow-md text-[10px] font-bold px-3">
                            Vergroot & Koppel
                          </span>
                        </div>
                      </div>
                      <div className="p-2 bg-white border-t border-outline-variant/5 flex flex-col gap-1">
                        <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider bg-primary/5 text-primary border border-primary/10 w-fit">
                          {getPhotoFormattedInfo(photo)}
                        </span>
                        <div className="text-[9px] text-on-surface-variant/50 font-semibold truncate flex items-center justify-between" title={photo.file_name}>
                          <span className="truncate flex-1">{photo.file_name}</span>
                          <button 
                            type="button" 
                            onClick={() => handleDeleteApiPhoto(photo.id)}
                            className="text-red-500 hover:text-red-700 ml-1 cursor-pointer shrink-0"
                            title="Verwijderen"
                          >
                            <Trash2 size={10} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Lightbox / Popup Modal */}
      {lightboxIndex !== null && currentLightboxPhoto && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-all duration-300">
          <div className="bg-white rounded-3xl overflow-hidden shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col md:flex-row relative animate-in zoom-in-95 duration-200">
            {/* Close Button */}
            <button 
              onClick={() => setLightboxIndex(null)}
              className="absolute top-4 right-4 z-10 p-2 bg-black/50 hover:bg-black/75 text-white rounded-full transition-all cursor-pointer shadow-md"
            >
              <X size={18} />
            </button>

            {/* Left Column: Image Viewer */}
            <div className="flex-1 bg-black/95 flex items-center justify-center relative min-h-[300px] md:min-h-[500px]">
              <img 
                src={currentLightboxDisplayUrl} 
                alt={currentLightboxPhoto.file_name} 
                className="max-w-full max-h-[75vh] object-contain"
                referrerPolicy="no-referrer"
              />

              {/* Navigation Arrows */}
              <button 
                onClick={handlePrevPhoto}
                className="absolute left-4 p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all cursor-pointer"
              >
                <ChevronLeft size={24} />
              </button>
              <button 
                onClick={handleNextPhoto}
                className="absolute right-4 p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all cursor-pointer"
              >
                <ChevronRight size={24} />
              </button>
            </div>

            {/* Right Column: Linking Options Panel */}
            <div className="w-full md:w-[320px] bg-gray-50 p-6 flex flex-col justify-between border-l border-outline-variant/10 text-left overflow-y-auto">
              <div className="space-y-5">
                <div>
                  <span className="text-[9px] font-black uppercase tracking-wider text-primary bg-primary/5 border border-primary/10 px-2 py-0.5 rounded-md">
                    {getPhotoFormattedInfo(currentLightboxPhoto)}
                  </span>
                  <h3 className="text-sm font-black text-on-background mt-2 break-all">{currentLightboxPhoto.file_name}</h3>
                </div>

                <hr className="border-outline-variant/10" />

                {/* Current Links status */}
                {currentLightboxLinks.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-[10px] font-bold text-on-surface-variant/50 uppercase tracking-wider flex items-center gap-1">
                      <Link2 size={12} className="text-green-600" /> Gekoppeld aan:
                    </h4>
                    <div className="space-y-1">
                      {currentLightboxLinks.map((link, idx) => (
                        <div key={idx} className="bg-green-50 border border-green-200 text-green-800 text-[10px] px-2.5 py-1 rounded-lg font-semibold flex items-center gap-1">
                          <Check size={11} /> {link}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Link to Constructie */}
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold text-on-surface-variant/60">
                    Koppelen aan Constructie-element
                  </label>
                  <ElementSelect
                    value={linkConstructieId}
                    onChange={(e: any) => setLinkConstructieId(e.target.value)}
                  >
                    <option value="">-- Selecteer element --</option>
                    {eligibleConstructies.map(c => (
                      <option key={c.id} value={c.id}>
                        [{c.type}] {c.naam}
                      </option>
                    ))}
                  </ElementSelect>
                  <button 
                    onClick={() => {
                      if (!linkConstructieId) return alert('Selecteer een element om te koppelen.');
                      handleLinkToConstructie(linkConstructieId, currentLightboxDisplayUrl);
                      setLinkConstructieId('');
                    }}
                    className="w-full py-2 bg-primary hover:bg-primary/95 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-xs active:scale-[0.98]"
                  >
                    Koppel aan Element
                  </button>
                </div>

                {/* Link to Installatie */}
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold text-on-surface-variant/60">
                    Koppelen aan Installatie-categorie
                  </label>
                  <ElementSelect
                    value={linkInstallatieCat}
                    onChange={(e: any) => setLinkInstallatieCat(e.target.value)}
                  >
                    <option value="">-- Selecteer categorie --</option>
                    {['Verwarming', 'Ventilatie', 'Tapwater', 'Koeling', 'Zonnepanelen'].map(cat => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </ElementSelect>
                  <button 
                    onClick={() => {
                      if (!linkInstallatieCat) return alert('Selecteer een installatiecategorie om te koppelen.');
                      handleLinkToInstallation(linkInstallatieCat, currentLightboxPhoto.file_url || currentLightboxDisplayUrl, currentLightboxPhoto.file_name);
                      setLinkInstallatieCat('');
                    }}
                    className="w-full py-2 bg-pink-600 hover:bg-pink-700 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer shadow-xs active:scale-[0.98]"
                  >
                    Koppel aan Installatie
                  </button>
                </div>
              </div>

              <div className="pt-6">
                <button 
                  onClick={() => setLightboxIndex(null)}
                  className="w-full py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 text-xs font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-[0.98]"
                >
                  Sluiten
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PhotosView;
