import React, { useState, useEffect, useRef } from 'react';
import { X, Camera, Upload, Check, ImageIcon } from 'lucide-react';
import { InspectionData } from '../../pages/backoffice/backofficeTypes';
import { apiRequest, getPhotoDisplayUrl } from '../../services/api';

interface GlobalPhotoSelectorModalProps {
  isOpen: boolean;
  title?: string;
  photoCategory?: string | string[];
  data: InspectionData;
  onClose: () => void;
  onSelect: (photoUrls: string[]) => void;
  onUpload: (capture: boolean) => void;
  initialPhotoUrls?: string[];
}

export const GlobalPhotoSelectorModal: React.FC<GlobalPhotoSelectorModalProps> = ({
  isOpen,
  title = 'Media Bibliotheek',
  photoCategory,
  data,
  onClose,
  onSelect,
  onUpload,
  initialPhotoUrls = []
}) => {
  const [selectedUrls, setSelectedUrls] = useState<string[]>([]);
  const [photosList, setPhotosList] = useState<any[]>(data.photos || []);

  const hasOpenedRef = useRef(false);
  const categoryFilters = photoCategory
    ? (Array.isArray(photoCategory) ? photoCategory : [photoCategory]).map(value => value.toLowerCase())
    : [];

  const matchesCategory = (photo: any) => {
    if (categoryFilters.length === 0) return true;
    const category = String(photo.category || '').toLowerCase();
    return categoryFilters.some(filter => {
      if (category === filter) return true;
      if (filter === 'constructie' && photo.constructie_id) return true;
      if (filter === 'bouwkundig' && (photo.scope === 'bouwkundig' || photo.scope === 'construction')) return true;
      return false;
    });
  };

  useEffect(() => {
    if (!isOpen) {
      hasOpenedRef.current = false;
      return;
    }

    if (isOpen && !hasOpenedRef.current) {
      hasOpenedRef.current = true;
      setSelectedUrls(initialPhotoUrls);
    }

    // 1. Immediately populate from data.photos so grid renders in 0ms
    const initialList = Array.isArray(data.photos) ? [...data.photos] : [];
    setPhotosList(initialList.filter(matchesCategory));

    // 2. Fetch remote photos and poll every 3 seconds while open
    const fetchPhotos = async () => {
      try {
        const currentPhotos = await apiRequest(`/api/audits/${data.id}/photos`, { method: 'GET' }).catch(() => []);
        if (Array.isArray(currentPhotos)) {
          const listMap = new Map<string, any>();
          
          // Pre-populate with initialList to guarantee no flicker
          initialList.forEach(p => {
            const key = getPhotoDisplayUrl(p.file_url || p.url);
            if (key) listMap.set(key, p);
          });
          
          currentPhotos.forEach(p => {
            const key = getPhotoDisplayUrl(p.file_url || p.url);
            if (key) listMap.set(key, p);
          });
          
          setPhotosList(Array.from(listMap.values()).filter(matchesCategory));
        }
      } catch (err) {
        console.error('Failed to fetch photos in GlobalPhotoSelectorModal:', err);
      }
    };

    void fetchPhotos();
    const interval = setInterval(fetchPhotos, 3000);
    return () => clearInterval(interval);
  }, [isOpen, initialPhotoUrls, data?.id, data?.photos, photoCategory]);

  if (!isOpen) return null;

  const getSourceLabel = (photo: any) => {
    if (photo.category) return photo.category;
    if (photo.room_id) return photo.room_id;
    if (photo.scope === 'installation') return `Installatie (${photo.category})`;
    if (photo.scope === 'exterior' || photo.scope === 'exterieur') return 'Exterieur';
    if (photo.scope === 'interior' || photo.scope === 'interieur') return 'Interieur';
    return photo.scope || 'Foto';
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-[100000] p-4 no-print">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[85vh] overflow-hidden flex flex-col shadow-2xl border border-outline-variant/10 animate-in fade-in zoom-in-95 duration-150 text-left">
        <div className="flex justify-between items-center px-6 py-4 border-b border-outline-variant/10">
          <h3 className="text-sm font-black text-[#191c1d] uppercase tracking-wider font-sans">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="text-on-surface-variant/60 hover:text-on-surface-variant bg-neutral-100 hover:bg-neutral-200 rounded-full p-1.5 transition cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 bg-neutral-50/50">
          {photosList.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center p-8 bg-neutral-50 rounded-2xl border border-dashed border-outline-variant/15 text-on-surface-variant/40 gap-2 h-full">
              <ImageIcon size={32} className="stroke-[1.5]" />
              <p className="text-xs font-bold">Nog geen foto's geüpload voor dit project</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {photosList.map((photo, idx) => {
                const photoUrl = getPhotoDisplayUrl(photo.file_url || photo.url);
                const rawUrl = photo.file_url || photo.url || '';
                
                const getPhotoIdFromUrl = (url: string) => {
                  if (!url) return '';
                  if (url.includes('/api/photos/')) {
                    const parts = url.split('/');
                    const pIdx = parts.indexOf('photos');
                    if (pIdx !== -1 && parts[pIdx + 1]) return parts[pIdx + 1];
                  }
                  const filename = url.split('/').pop() || '';
                  return filename.split('.')[0] || '';
                };

                const isSamePhoto = (u1: string, u2: string) => {
                  if (!u1 || !u2) return false;
                  if (u1 === u2) return true;
                  const id1 = getPhotoIdFromUrl(u1);
                  const id2 = getPhotoIdFromUrl(u2);
                  return id1 && id2 && id1 === id2;
                };

                const isSelected = selectedUrls.some(u => isSamePhoto(u, photoUrl) || isSamePhoto(u, rawUrl));

                return (
                  <div
                    key={photo.id || idx}
                    onClick={() => {
                      setSelectedUrls(prev => {
                        const isCurrentlySelected = prev.some(u => isSamePhoto(u, photoUrl) || isSamePhoto(u, rawUrl));
                        if (isCurrentlySelected) {
                          return prev.filter(u => !isSamePhoto(u, photoUrl) && !isSamePhoto(u, rawUrl));
                        } else {
                          return [...prev, photoUrl];
                        }
                      });
                    }}
                    className={`group relative aspect-square rounded-2xl overflow-hidden cursor-pointer border-2 transition-all ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary/20 shadow-md'
                        : 'border-outline-variant/10 hover:border-primary/50'
                    }`}
                  >
                    <img src={photoUrl} alt={`Foto ${idx + 1}`} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    {isSelected && (
                      <div className="absolute inset-0 bg-primary/10 flex items-center justify-center">
                        <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-white shadow-md">
                          <Check size={14} className="stroke-[3]" />
                        </div>
                      </div>
                    )}
                    <div className="absolute bottom-2 left-2 right-2 bg-black/60 backdrop-blur-xs text-white text-[9px] font-bold py-1 px-2 rounded-xl truncate text-center shadow-xs">
                      {getSourceLabel(photo)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="p-4 border-t border-outline-variant/10 bg-white">
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => onUpload(true)}
              className="py-3 bg-neutral-100 hover:bg-neutral-200 text-slate-700 rounded-xl font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
              title="Camera"
            >
              <Camera size={18} />
              <span className="text-[9px] uppercase tracking-wider">Camera</span>
            </button>
            <button
              type="button"
              onClick={() => onUpload(false)}
              className="py-3 bg-neutral-100 hover:bg-neutral-200 text-slate-700 rounded-xl font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors"
              title="Upload vanaf PC"
            >
              <Upload size={18} />
              <span className="text-[9px] uppercase tracking-wider">Upload</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onSelect(selectedUrls);
                onClose();
              }}
              className="py-3 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-colors shadow-sm"
              title="Klaar"
            >
              <Check size={18} />
              <span className="text-[9px] uppercase tracking-wider">Klaar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
export default GlobalPhotoSelectorModal;
