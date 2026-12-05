import React, { useState, useEffect } from 'react';
import { ProjectDossier } from '../../types';
import { InspectionData } from '../../../backoffice/backofficeTypes';
import { fileToPersistedUrl } from '../../../../utils/persistedFileUrl';
import { idbGet, idbPut } from '../../../../storage/idbKv';
import { uploadPhotoToAPI, deletePhotoFromAPI, getPhotoDisplayUrl, resolveActiveAuditId } from '../../../../utils/photoApiSync';
import { apiRequest } from '../../../../services/api';
import {
  Eye,
  Maximize2,
  MapPin,
  ExternalLink,
  Compass,
  Layers,
  Navigation,
  Download,
  Share2,
  ZoomIn,
  ZoomOut,
  X,
  Calendar,
  Building2,
  FileCheck,
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  ArrowUpRight,
  Trash2,
  Plus,
  ChevronLeft,
  FileText,
  RefreshCw,
  AlertTriangle,
  Box
} from 'lucide-react';
import { MediaViewerModal } from '../../../../components/common/MediaViewerModal';
import { useLanguage } from '../../../../context/LanguageContext';
import { PdfThumbnail } from '../../../../components/common/PdfThumbnail';
import { resolvePropertyMapPresentation } from '../../../../utils/propertyMap';
import { parseDutchAddress } from '../../utils/dossierHydrator';
import { HybridStreetView } from '../../../../components/common/HybridStreetView';
import { GlbOnMapViewer } from '../common/GlbOnMapViewer';
import { BimModelViewer } from '../common/BimModelViewer';
import { findGlbForAddress, getBimGlbForUnit, checkBimGlbExists } from '../../utils/glbAddressMatcher';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Leaflet map controller to recenter view dynamically
const LeafletMapController: React.FC<{ center: [number, number]; zoom?: number }> = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom || map.getZoom());
  }, [center, zoom, map]);
  return null;
};

// Fix Leaflet marker icons in Vite/React bundling
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;


const JAAGMEENT_1_CAMERA = {
  lat: 52.33702599569312,
  lng: 5.232569310471482,
  heading: 102,
  pitch: 0,
  zoom: 1,
  url: 'https://maps.google.com/maps?layer=c&cbll=52.33702599569312,5.232569310471482&cbp=0,102,0,1,0'
};

const isJaagmeent1Address = (addr?: string | null): boolean => {
  if (!addr) return false;
  const l = addr.toLowerCase();
  return /\bjaagmeent\s+1\b/i.test(l) && !/\bjaagmeent\s+1\d+/i.test(l);
};

const parseStreetViewUrl = (url?: string | null) => {
  if (!url) return null;
  const cbll = url.match(/cbll=([-\d.]+),([-\d.]+)/);
  const cbp = url.match(/cbp=([^,]+),([^,]+)(?:,([^,]+),([^,]+)(?:,([^,]+))?)?/);
  if (!cbll) return null;
  return {
    lat: parseFloat(cbll[1]),
    lng: parseFloat(cbll[2]),
    heading: cbp ? parseFloat(cbp[2]) || 0 : 0,
    zoom: cbp && cbp[4] ? parseFloat(cbp[4]) || 1 : 1,
    pitch: cbp && cbp[5] ? parseFloat(cbp[5]) || 0 : 0,
  };
};

const GOOGLE_MAPS_API_KEY = (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY || "";

interface VisualsHouseInfoProps {
  dossier: ProjectDossier;
  inspectionData?: InspectionData;
  onNavigateToChapter?: (chapter: any) => void;
  onSaveStreetviewUrl?: (url: string) => void;
  onUpdateFloorPlans?: (files: { id?: string; url: string; isPdf: boolean }[]) => void;
}

type VisualModalType = 'gevelraster' | 'ahn' | 'streetview' | 'floorplan' | null;

export const VisualsHouseInfo: React.FC<VisualsHouseInfoProps> = ({
  dossier,
  inspectionData,
  onNavigateToChapter,
  onSaveStreetviewUrl,
  onUpdateFloorPlans
}) => {
  const { t } = useLanguage();
  const [activeModal, setActiveModal] = useState<VisualModalType>(null);
  const [modalZoom, setModalZoom] = useState(1);
  const [floorPlanFiles, setFloorPlanFiles] = useState<{ id?: string; url: string; isPdf: boolean }[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [activeModalIndex, setActiveModalIndex] = useState<number | null>(null);
  const [resolvedOutdoorSv, setResolvedOutdoorSv] = useState<string>('');
  const [rdCoords, setRdCoords] = useState<{ x: number; y: number } | null>(null);
  const [latLonCoords, setLatLonCoords] = useState<{ lat: number; lng: number } | null>(() => {
    if (dossier.bag?.latitude && dossier.bag?.longitude) {
      return { lat: Number(dossier.bag.latitude), lng: Number(dossier.bag.longitude) };
    }
    return null;
  });
  const [ahnViewMode, setAhnViewMode] = useState<'3d' | 'kadaster' | 'osm'>('3d');
  const [webGlAvailable, setWebGlAvailable] = useState<boolean>(true);
  const [iframeKey, setIframeKey] = useState<number>(0);
  const [isAhnLoading, setIsAhnLoading] = useState(false);
  const [activeSvUrl, setActiveSvUrl] = useState<string>('');

  // Sanitize address components to eliminate duplicates (e.g., "Jaagmeent 1 1356 AA Almere" + "1")
  const parsedBag = parseDutchAddress(`${dossier.bag?.address || ''} ${dossier.bag?.houseNumber || ''}`);
  const displayStreet = parsedBag.street || dossier.bag?.address || '';
  const displayHouseNum = parsedBag.houseNumber || dossier.bag?.houseNumber || '';
  const displayPostcode = parsedBag.postalCode || dossier.bag?.postalCode || '';
  const displayCity = parsedBag.city || dossier.bag?.city || '';

  const cleanFullAddress = `${displayStreet} ${displayHouseNum}, ${displayPostcode} ${displayCity}`.replace(/\s+/g, ' ').trim();
  const frontPhoto = dossier.facadesData?.[0]?.photoUrls?.[0] || dossier.facadesData?.[0]?.photoUrl;

  const houseKey = (dossier.bag?.pandId && dossier.bag.pandId !== '0034100000029155'
    ? dossier.bag.pandId
    : (cleanFullAddress || '')).toLowerCase().trim();

  const isJaagmeent1 = isJaagmeent1Address(cleanFullAddress) || isJaagmeent1Address(dossier.bag?.address);

  const rawScopedSv = cleanFullAddress
    ? localStorage.getItem(`streetview_url_${cleanFullAddress.toLowerCase().trim()}`)
    : null;
  const addressScopedSv = (isJaagmeent1 && rawScopedSv && (rawScopedSv.includes('52.3359') || rawScopedSv.includes('5.2361')))
    ? null
    : rawScopedSv;

  const isGoogleStreetViewUrl = (url?: string | null): boolean => {
    if (!url || typeof url !== 'string') return false;
    const lower = url.toLowerCase();
    if (
      lower.startsWith('data:') ||
      lower.startsWith('blob:') ||
      lower.includes('/uploads/') ||
      lower.includes('/images/') ||
      lower.endsWith('.jpg') ||
      lower.endsWith('.jpeg') ||
      lower.endsWith('.png') ||
      lower.endsWith('.webp')
    ) {
      return false;
    }
    return lower.includes('maps.google.') || lower.includes('google.com/maps') || lower.includes('output=svembed') || lower.includes('layer=c');
  };

  const threeDBagIframeSrc = rdCoords
    ? `https://3dbag.nl/en/viewer?rdx=${rdCoords.x}&rdy=${rdCoords.y}&ox=60&oy=60&oz=60&basemap=standaard&lod=lod22&placeMarker=true`
    : '';

  const threeDBagExternalUrl = rdCoords
    ? `https://3dbag.nl/en/viewer?rdx=${rdCoords.x}&rdy=${rdCoords.y}&ox=60&oy=60&oz=60&basemap=standaard&lod=lod22&placeMarker=true`
    : 'https://3dbag.nl/en/viewer';

  const matchedUnitForBim = React.useMemo(() => {
    const queryAddr = `${displayStreet} ${displayHouseNum}`.trim() || cleanFullAddress;
    return findGlbForAddress(queryAddr, dossier.bag?.pandId, dossier.bag?.vboId);
  }, [displayStreet, displayHouseNum, cleanFullAddress, dossier.bag?.pandId, dossier.bag?.vboId]);

  const bimInfo = React.useMemo(() => getBimGlbForUnit(matchedUnitForBim), [matchedUnitForBim]);
  const [bimExists, setBimExists] = useState<boolean>(false);
  const [isBimChecking, setIsBimChecking] = useState<boolean>(false);
  const [bimLoadFailed, setBimLoadFailed] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    setBimExists(false);
    setBimLoadFailed(false);
    if (!bimInfo?.bimUrl) {
      setIsBimChecking(false);
      return;
    }
    setIsBimChecking(true);
    checkBimGlbExists(bimInfo.bimUrl)
      .then((exists) => {
        if (isMounted) setBimExists(exists);
      })
      .finally(() => {
        if (isMounted) setIsBimChecking(false);
      });
    return () => { isMounted = false; };
  }, [bimInfo?.bimUrl]);

  const showBimIn3dBagWindow = Boolean(bimInfo?.bimUrl && bimExists && !bimLoadFailed);

  // Check if WebGL is available in browser (or if ANGLE driver pool was exhausted)
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) {
        setWebGlAvailable(false);
      } else {
        setWebGlAvailable(true);
      }
    } catch {
      setWebGlAvailable(false);
    }
  }, []);

  useEffect(() => {
    setResolvedOutdoorSv('');
    setActiveSvUrl('');
    setRdCoords(null);
  }, [cleanFullAddress]);

  // Dedicated effect to resolve RD & Lat/Lng coordinates for 3DBAG and OpenStreetMap
  useEffect(() => {
    let isMounted = true;
    if (!cleanFullAddress) return;

    setIsAhnLoading(true);
    const query = (displayPostcode && displayHouseNum)
      ? `${displayPostcode} ${displayHouseNum}`
      : cleanFullAddress.replace(/Netherlands/i, '').replace(/,/g, ' ').replace(/\s+/g, ' ').trim();

    fetch(`https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?q=${encodeURIComponent(query)}&fl=centroide_ll,centroide_rd`)
      .then(res => res.json())
      .then(data => {
        if (!isMounted) return;
        if (data?.response?.docs?.length > 0) {
          const doc = data.response.docs[0];
          if (doc.centroide_rd) {
            const rdParts = doc.centroide_rd.replace(/[^\d. ]/g, '').trim().split(/\s+/);
            if (rdParts.length >= 2) {
              setRdCoords({ x: parseFloat(rdParts[0]), y: parseFloat(rdParts[1]) });
            }
          }
          if (doc.centroide_ll) {
            const llParts = doc.centroide_ll.replace(/[^\d. ]/g, '').trim().split(/\s+/);
            if (llParts.length >= 2) {
              setLatLonCoords({ lat: parseFloat(llParts[1]), lng: parseFloat(llParts[0]) });
            }
          }
        }
      })
      .catch(err => {
        console.warn('PDOK 3DBAG geocoding failed:', err);
      })
      .finally(() => {
        if (isMounted) setIsAhnLoading(false);
      });

    return () => { isMounted = false; };
  }, [cleanFullAddress, displayPostcode, displayHouseNum]);

  useEffect(() => {
    if (!latLonCoords && isJaagmeent1) {
      setLatLonCoords({ lat: 52.33697, lng: 5.23268 });
    }
  }, [cleanFullAddress, isJaagmeent1, latLonCoords]);

  // Active check to purge corrupted 175 coordinates for Jaagmeent 1
  useEffect(() => {
    if (isJaagmeent1 && typeof localStorage !== 'undefined') {
      try {
        const fullKey = cleanFullAddress ? `streetview_url_${cleanFullAddress.toLowerCase().trim()}` : '';
        if (fullKey) {
          const r = localStorage.getItem(fullKey);
          if (r && (r.includes('52.3359') || r.includes('5.2361'))) {
            localStorage.removeItem(fullKey);
          }
        }
        ['jaagmeent 1 1356 aa almere', 'jaagmeent 1, 1356 aa almere', 'jaagmeent 1'].forEach(k => {
          const r = localStorage.getItem(`streetview_url_${k}`);
          if (r && (r.includes('52.3359') || r.includes('5.2361'))) {
            localStorage.removeItem(`streetview_url_${k}`);
          }
        });
      } catch { }
    }
  }, [isJaagmeent1, cleanFullAddress]);

  // Dedicated effect to resolve OUTDOOR street camera coordinates specifically for cleanFullAddress
  useEffect(() => {
    let isMounted = true;
    setResolvedOutdoorSv('');

    if (!cleanFullAddress) return;

    // Jaagmeent 1 always locks to verified outdoor camera facing the building
    if (isJaagmeent1) {
      if (addressScopedSv && !addressScopedSv.includes('52.3359') && !addressScopedSv.includes('5.2361') && addressScopedSv.includes('cbll=')) {
        setResolvedOutdoorSv(addressScopedSv);
        setActiveSvUrl(addressScopedSv);
        return;
      }
      setResolvedOutdoorSv(JAAGMEENT_1_CAMERA.url);
      setActiveSvUrl(JAAGMEENT_1_CAMERA.url);
      return;
    }

    // 1. If user specifically saved a custom camera angle for THIS address, use it
    if (addressScopedSv && addressScopedSv.includes('cbll=')) {
      setResolvedOutdoorSv(addressScopedSv);
      setActiveSvUrl(addressScopedSv);
      return;
    }

    // 2. Otherwise always resolve via geocoding & outdoor street camera check for the current address
    resolvePropertyMapPresentation(cleanFullAddress).then((res) => {
      if (isMounted && res?.embedUrl) {
        setResolvedOutdoorSv(res.embedUrl);
        setActiveSvUrl(res.embedUrl);
      }
    });

    return () => { isMounted = false; };
  }, [cleanFullAddress, addressScopedSv, isJaagmeent1]);

  let rawSv = activeSvUrl || resolvedOutdoorSv || addressScopedSv || dossier.streetviewUrl || '';
  if (isJaagmeent1 && (rawSv.includes('52.3359') || rawSv.includes('5.2361') || !rawSv)) {
    rawSv = JAAGMEENT_1_CAMERA.url;
  }
  const streetviewEmbedUrl = resolvedOutdoorSv || (rawSv && isGoogleStreetViewUrl(rawSv) && rawSv.includes('cbll=') ? rawSv : '');
  let savedSvUrl = activeSvUrl || resolvedOutdoorSv || addressScopedSv || dossier.streetviewUrl || '';
  if (isJaagmeent1 && (savedSvUrl.includes('52.3359') || savedSvUrl.includes('5.2361') || !savedSvUrl)) {
    savedSvUrl = JAAGMEENT_1_CAMERA.url;
  }
  let parsedSv = parseStreetViewUrl(savedSvUrl);
  if (isJaagmeent1 && (!parsedSv || parsedSv.lat < 52.3365)) {
    parsedSv = {
      lat: JAAGMEENT_1_CAMERA.lat,
      lng: JAAGMEENT_1_CAMERA.lng,
      heading: JAAGMEENT_1_CAMERA.heading,
      zoom: JAAGMEENT_1_CAMERA.zoom,
      pitch: JAAGMEENT_1_CAMERA.pitch
    };
  }

  const handleSaveCamera = async (pov: { heading: number; pitch: number; zoom: number; lat: number; lng: number }) => {
    const url = `https://maps.google.com/maps?layer=c&cbll=${pov.lat},${pov.lng}&cbp=0,${Math.round(pov.heading)},0,${Math.round(pov.zoom)},${Math.round(pov.pitch)}`;
    setActiveSvUrl(url);
    if (onSaveStreetviewUrl) {
      onSaveStreetviewUrl(url);
    }
    if (houseKey) {
      localStorage.setItem(`streetview_url_${houseKey}`, url);
    }
    if (cleanFullAddress) {
      localStorage.setItem(`streetview_url_${cleanFullAddress.toLowerCase().trim()}`, url);
    }

    try {
      const { apiRequest } = await import('../../../../services/api');
      const audits = await apiRequest('/api/audits', { method: 'GET' });
      if (Array.isArray(audits) && audits.length > 0) {
        const activeAudit = audits.find(a =>
          (a.client?.address?.toLowerCase().trim() === cleanFullAddress.toLowerCase().trim()) ||
          (a.building_details?.adres?.toLowerCase().trim() === cleanFullAddress.toLowerCase().trim())
        );
        if (activeAudit) {
          await apiRequest(`/api/audits/${activeAudit.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              building_details: {
                latitude: String(pov.lat),
                longitude: String(pov.lng),
                sv_heading: String(pov.heading),
                sv_pitch: String(pov.pitch),
                sv_zoom: String(pov.zoom),
                streetview_url: url
              }
            })
          });
        }
      }
    } catch (e) {
      console.warn('Failed to update audit with streetview:', e);
    }
  };

  const googleMapsExternalUrl = cleanFullAddress
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cleanFullAddress)}&layer=c`
    : 'https://www.google.com/maps';

  // Load stored floor plans on component mount (scoped to house and backed by API, bewoner, backoffice)
  useEffect(() => {
    let isMounted = true;
    const loadFloorPlans = async () => {
      const mergedPlans: { id?: string; url: string; isPdf: boolean; name?: string }[] = [];
      const seenUrls = new Set<string>();

      const addPlan = (item: { id?: string; url: string; isPdf: boolean; name?: string }) => {
        if (!item.url || seenUrls.has(item.url)) return;
        seenUrls.add(item.url);
        mergedPlans.push(item);
      };

      // 1. Try local IndexedDB first for instant UI response (Inspector & Bewoner keys)
      try {
        if (houseKey) {
          const stored = await idbGet<{ id?: string; url: string; isPdf: boolean; name?: string }[]>(`massEPA_v2_floorplans_${houseKey}`);
          if (Array.isArray(stored)) {
            stored.forEach(addPlan);
          }
        }
        if (dossier.floorplans && Array.isArray(dossier.floorplans)) {
          dossier.floorplans.forEach(addPlan);
        }
        // Also check bewoner local upload storage key
        const bewonerLocalFiles = await idbGet<any[]>('massEPA_upload_files_v1');
        if (Array.isArray(bewonerLocalFiles)) {
          bewonerLocalFiles.forEach((bf: any) => {
            const rawUrl = bf.url || bf.dataUrl;
            if (rawUrl) {
              const isPdf = bf.type === 'application/pdf' || (bf.name && bf.name.toLowerCase().endsWith('.pdf')) || rawUrl.toLowerCase().endsWith('.pdf');
              addPlan({
                id: bf.id || 'bewoner_local',
                url: getPhotoDisplayUrl(rawUrl),
                isPdf,
                name: bf.name || 'Bewoner Plattegrond'
              });
            }
          });
        }

        if (mergedPlans.length > 0 && isMounted) {
          setFloorPlanFiles([...mergedPlans]);
        }
      } catch (e) {
        console.warn('Could not load local floor plans from IndexedDB', e);
      }

      // 2. Fetch from backend API to get floorplans uploaded by Bewoner, Backoffice, or Inspector
      try {
        const auditId = await resolveActiveAuditId(
          inspectionData?.id,
          cleanFullAddress || dossier.bag?.address
        );

        if (auditId && !auditId.startsWith('cli_') && auditId !== 'default') {
          // A. Fetch all audit photos (now enriched with level floorplans)
          try {
            const photos = await apiRequest(`/api/audits/${auditId}/photos`, { method: 'GET' });
            if (Array.isArray(photos)) {
              photos.filter((p: any) =>
                p.scope === 'floorplan' ||
                p.category === 'floorplan' ||
                p.category === 'floor_plan' ||
                (typeof p.category === 'string' && p.category.startsWith('floorplan_')) ||
                p.subcategory === 'floorplan' ||
                p.subcategory === 'owner' ||
                p.subcategory === 'backoffice' ||
                p.subcategory === 'inspector' ||
                (typeof p.file_url === 'string' && p.file_url.includes('building-details'))
              ).forEach((p: any) => {
                const fileUrl = p.file_url || '';
                const fileName = p.file_name || '';
                const isPdf = p.file_type === 'application/pdf' ||
                  fileName.toLowerCase().endsWith('.pdf') ||
                  fileUrl.toLowerCase().endsWith('.pdf');
                addPlan({
                  id: p.id,
                  url: getPhotoDisplayUrl(fileUrl),
                  isPdf,
                  name: fileName
                });
              });
            }
          } catch (photoErr) {
            console.warn('Failed to query audit photos for floor plans:', photoErr);
          }

          // B. Direct query for multi-level building details (bewoner/owner, backoffice, inspector)
          try {
            const details = await apiRequest(`/api/audits/${auditId}/building-details`, { method: 'GET' });
            if (details && typeof details === 'object') {
              const levels = ['owner', 'backoffice', 'inspector', 'master'] as const;
              for (const lvl of levels) {
                const lvlData = (details as any)[lvl];
                if (lvlData && (lvlData.floor_plan_filename || lvlData.has_floor_plans === 'Ja')) {
                  const fn = lvlData.floor_plan_filename || '';
                  const isPdf = fn.toLowerCase().endsWith('.pdf') || fn.toLowerCase().includes('.pdf');
                  const lvlUrl = getPhotoDisplayUrl(`/api/audits/${auditId}/building-details/${lvl}/file`);
                  addPlan({
                    id: `fp_${auditId}_${lvl}`,
                    url: lvlUrl,
                    isPdf,
                    name: fn || `${lvl === 'owner' ? 'Bewoner' : lvl === 'backoffice' ? 'Backoffice' : 'Inspecteur'} Plattegrond`
                  });
                }
              }
            }
          } catch (detailsErr) {
            console.warn('Failed to query building details for floor plans:', detailsErr);
          }

          // C. Also check inspectionData prop if available for immediate owner/backoffice attachments
          if (inspectionData) {
            const bdo = (inspectionData as any).building_details_owner;
            const bdb = (inspectionData as any).building_details_backoffice;
            if (bdo && (bdo.floor_plan_filename || bdo.has_floor_plans === 'Ja')) {
              const fn = bdo.floor_plan_filename || '';
              addPlan({
                id: `fp_${auditId}_owner`,
                url: getPhotoDisplayUrl(`/api/audits/${auditId}/building-details/owner/file`),
                isPdf: fn.toLowerCase().endsWith('.pdf'),
                name: fn || 'Bewoner Plattegrond'
              });
            }
            if (bdb && (bdb.floor_plan_filename || bdb.has_floor_plans === 'Ja')) {
              const fn = bdb.floor_plan_filename || '';
              addPlan({
                id: `fp_${auditId}_backoffice`,
                url: getPhotoDisplayUrl(`/api/audits/${auditId}/building-details/backoffice/file`),
                isPdf: fn.toLowerCase().endsWith('.pdf'),
                name: fn || 'Backoffice Plattegrond'
              });
            }
          }

          if (isMounted) {
            setFloorPlanFiles([...mergedPlans]);
            if (houseKey && mergedPlans.length > 0) {
              await idbPut(`massEPA_v2_floorplans_${houseKey}`, mergedPlans);
            }
            onUpdateFloorPlans?.(mergedPlans);
          }
        }
      } catch (err) {
        console.warn('Could not fetch floor plans from API:', err);
      }
    };
    loadFloorPlans();
    return () => { isMounted = false; };
  }, [houseKey, inspectionData?.id, cleanFullAddress]);

  // Helper to persist floor plans locally and notify parent
  const persistFloorPlans = async (files: { id?: string; url: string; isPdf: boolean }[]) => {
    setFloorPlanFiles(files);
    try {
      if (houseKey) {
        await idbPut(`massEPA_v2_floorplans_${houseKey}`, files);
      }
    } catch (e) {
      console.error('Error saving floor plans to IndexedDB', e);
    }
    onUpdateFloorPlans?.(files);
  };

  const handleUploadClick = () => {
    if (isUploading) return;
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.accept = 'image/*,application/pdf';
    input.onchange = async (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (files && files.length > 0) {
        setIsUploading(true);
        try {
          // Resolve audit id for direct server storage
          const auditId = await resolveActiveAuditId(
            inspectionData?.id,
            cleanFullAddress || dossier.bag?.address
          );

          const newFiles: { id?: string; url: string; isPdf: boolean }[] = [];

          for (const file of Array.from(files)) {
            const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
            try {
              // Upload to backend API to persist in PostgreSQL & server filesystem
              const serverUrl = await uploadPhotoToAPI(file, 'floorplan', 'floorplan', null, null, auditId);
              const displayUrl = getPhotoDisplayUrl(serverUrl);
              newFiles.push({
                url: displayUrl,
                isPdf
              });
            } catch (upErr) {
              console.warn('API upload failed, saving locally via Base64:', upErr);
              const localUrl = await fileToPersistedUrl(file);
              newFiles.push({
                url: localUrl,
                isPdf
              });
            }
          }

          if (newFiles.length > 0) {
            const updated = [...floorPlanFiles, ...newFiles];
            await persistFloorPlans(updated);
          }
        } catch (err) {
          console.error('Failed to process floor plan uploads:', err);
        } finally {
          setIsUploading(false);
        }
      }
    };
    input.click();
  };

  const removeFloorPlanFile = async (e: React.MouseEvent, indexToRemove: number) => {
    e.stopPropagation();
    const fileToRemove = floorPlanFiles[indexToRemove];
    if (fileToRemove?.url) {
      try {
        if (fileToRemove.url.includes('/building-details/')) {
          const match = fileToRemove.url.match(/\/building-details\/([a-z]+)\/file/);
          if (match && match[1]) {
            const lvl = match[1];
            const auditId = await resolveActiveAuditId(inspectionData?.id, cleanFullAddress || dossier.bag?.address);
            if (auditId) {
              await apiRequest(`/api/audits/${auditId}/building-details/${lvl}/file`, { method: 'DELETE' });
            }
          }
        }
        await deletePhotoFromAPI(fileToRemove.url);
      } catch (err) {
        console.warn('Failed to delete floor plan photo from backend:', err);
      }
    }
    const updated = floorPlanFiles.filter((_, idx) => idx !== indexToRemove);
    await persistFloorPlans(updated);
  };

  const openModal = (type: VisualModalType) => {
    setActiveModal(type);
    setModalZoom(1);
  };

  const closeModal = () => {
    setActiveModal(null);
    setActiveModalIndex(null);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Chapter Top Header Bar (Format matching rest of the application) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-bold font-display text-slate-900 tracking-tight flex items-center space-x-2.5">
            <Eye className="w-5 h-5 text-primary" />
            <span>{t('invoersheetV2.visuals.title') || '1. Visuals (House information)'}</span>
          </h1>
        </div>


      </div>

      {/* Primary Visuals Matrix: 3 Top Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* 1. (EYE) Gevelraster Card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col hover:border-slate-300 transition">
          <div className="bg-primary text-white px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="font-display font-semibold text-xs tracking-wide">
                {t('invoersheetV2.visualsHouseInfo.gevelraster') || 'Facade grid'}
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-400/30">
                3D GLB & Kaart
              </span>
            </div>
            <div className="flex items-center space-x-1.5">
              <button
                onClick={() => openModal('gevelraster')}
                className="text-slate-300 hover:text-white p-1 rounded hover:bg-white/10 transition cursor-pointer"
                title={t('invoersheetV2.visualsHouseInfo.enlarge') || 'Vergroten'}
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            className="p-2 bg-slate-100/50 flex-1 flex flex-col relative min-h-[260px] h-[280px]"
          >
            <GlbOnMapViewer dossier={dossier} isCompact={true} lat={latLonCoords?.lat} lng={latLonCoords?.lng} />
          </div>


        </div>

        {/* 2. (EYE) AHN Model Card (OpenStreetMap / Kadaster Luchtfoto / 3DBAG 3D View) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col hover:border-slate-300 transition">
          <div className="bg-primary text-white px-3 py-2 flex items-center justify-between">
            <div className="flex items-center space-x-1.5 min-w-0">
              <span className="font-display font-semibold text-xs tracking-wide truncate">
                {t('invoersheetV2.visualsHouseInfo.ahnModel') || 'AHN Model (3D BAG)'}
              </span>
            </div>

            {/* View Mode Switcher & Tools */}
            <div className="flex items-center space-x-1 shrink-0">
              <div className="flex items-center bg-black/25 p-0.5 rounded border border-white/10 text-[10px]">
                <button
                  type="button"
                  onClick={() => setAhnViewMode('osm')}
                  className={`px-1.5 py-0.5 rounded font-medium transition flex items-center space-x-1 cursor-pointer ${ahnViewMode === 'osm'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-300 hover:text-white'
                    }`}
                  title="OpenStreetMap (Interactieve Kaart)"
                >
                  <MapPin className="w-2.5 h-2.5 text-emerald-600" />
                  <span>OSM</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAhnViewMode('kadaster')}
                  className={`px-1.5 py-0.5 rounded font-medium transition flex items-center space-x-1 cursor-pointer ${ahnViewMode === 'kadaster'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-300 hover:text-white'
                    }`}
                  title="Kadaster PDOK Luchtfoto (2D Satelliet)"
                >
                  <Layers className="w-2.5 h-2.5" />
                  <span>Kadaster</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAhnViewMode('3d')}
                  className={`px-1.5 py-0.5 rounded font-medium transition flex items-center space-x-1 cursor-pointer ${ahnViewMode === '3d'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-300 hover:text-white'
                    }`}
                  title="3D BAG Hoogtemodel (3dbag.nl)"
                >
                  <Building2 className="w-2.5 h-2.5" />
                  <span>3D BAG</span>
                </button>
              </div>

              {threeDBagExternalUrl && (
                <a
                  href={threeDBagExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="text-slate-300 hover:text-white p-1 rounded hover:bg-white/10 transition"
                  title="Openen in 3D BAG Viewer (Nieuw tabblad)"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setIframeKey((k) => k + 1)}
                className="text-slate-300 hover:text-white p-1 rounded hover:bg-white/10 transition cursor-pointer"
                title="Herladen"
              >
                <RefreshCw className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => openModal('ahn')}
                className="text-slate-300 hover:text-white p-1 rounded hover:bg-white/10 transition cursor-pointer"
                title={t('invoersheetV2.visualsHouseInfo.enlarge') || 'Vergroten'}
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3 bg-slate-100/50 flex-1 flex items-center justify-center relative group">
            <div className="w-full aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-900 shadow-2xs relative">
              {isAhnLoading ? (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-300 bg-slate-900">
                  <Compass size={24} className="text-emerald-400 animate-spin" />
                  <span className="text-xs font-medium">Kaartdata laden...</span>
                </div>
              ) : ahnViewMode === 'osm' ? (
                /* OpenStreetMap Interactive View (Default, 100% reliable) */
                <div className="w-full h-full relative">
                  {latLonCoords ? (
                    <MapContainer
                      key={`osm-card-${latLonCoords.lat}-${latLonCoords.lng}`}
                      center={[latLonCoords.lat, latLonCoords.lng]}
                      zoom={18}
                      zoomControl={false}
                      style={{ width: '100%', height: '100%' }}
                    >
                      <LeafletMapController center={[latLonCoords.lat, latLonCoords.lng]} />
                      <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        maxZoom={19}
                      />
                      <Marker position={[latLonCoords.lat, latLonCoords.lng]} />
                    </MapContainer>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-slate-400 bg-slate-800">
                      <Layers size={24} className="mb-2 opacity-50" />
                      <span className="text-xs font-medium">Geen coördinaten gevonden</span>
                    </div>
                  )}

                  {/* Address badge bottom-left */}
                  {cleanFullAddress && (
                    <div className="absolute bottom-2 left-2 bg-slate-900/85 text-white px-2 py-1 rounded text-[9.5px] leading-tight max-w-[190px] shadow-sm backdrop-blur-xs z-[1000] pointer-events-none flex items-center space-x-1">
                      <MapPin className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                      <span className="truncate">{cleanFullAddress}</span>
                    </div>
                  )}

                  {/* Quick enlarge button overlay on bottom right */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openModal('ahn');
                    }}
                    className="absolute bottom-2 right-2 bg-slate-900/90 hover:bg-slate-900 text-white text-[10px] font-medium px-2 py-1 rounded shadow-md border border-slate-700 flex items-center space-x-1 transition z-[1000] cursor-pointer"
                    title="Vergroten"
                  >
                    <Maximize2 className="w-3 h-3 text-emerald-400" />
                    <span>Vergroten</span>
                  </button>
                </div>
              ) : ahnViewMode === 'kadaster' ? (
                /* 2D Kadaster / PDOK Official Aerial Orthophoto */
                <div className="w-full h-full relative">
                  {latLonCoords ? (
                    <MapContainer
                      key={`kadaster-${latLonCoords.lat}-${latLonCoords.lng}`}
                      center={[latLonCoords.lat, latLonCoords.lng]}
                      zoom={19}
                      zoomControl={false}
                      style={{ width: '100%', height: '100%' }}
                    >
                      <LeafletMapController center={[latLonCoords.lat, latLonCoords.lng]} />
                      <TileLayer
                        attribution='&copy; Kadaster / PDOK'
                        url="https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/{z}/{x}/{y}.jpeg"
                        maxZoom={20}
                      />
                      <Marker position={[latLonCoords.lat, latLonCoords.lng]} />
                    </MapContainer>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-slate-400 bg-slate-800">
                      <Layers size={24} className="mb-2 opacity-50" />
                      <span className="text-xs font-medium">Geen coördinaten gevonden</span>
                    </div>
                  )}

                  {/* Address badge bottom-left */}
                  {cleanFullAddress && (
                    <div className="absolute bottom-2 left-2 bg-slate-900/85 text-white px-2 py-1 rounded text-[9.5px] leading-tight max-w-[190px] shadow-sm backdrop-blur-xs z-[1000] pointer-events-none flex items-center space-x-1">
                      <MapPin className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                      <span className="truncate">{cleanFullAddress}</span>
                    </div>
                  )}

                  {/* Quick enlarge button overlay on bottom right */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openModal('ahn');
                    }}
                    className="absolute bottom-2 right-2 bg-slate-900/90 hover:bg-slate-900 text-white text-[10px] font-medium px-2 py-1 rounded shadow-md border border-slate-700 flex items-center space-x-1 transition z-[1000] cursor-pointer"
                    title="Vergroten"
                  >
                    <Maximize2 className="w-3 h-3 text-emerald-400" />
                    <span>Vergroten</span>
                  </button>
                </div>
              ) : isBimChecking ? (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-300 bg-slate-900">
                  <Compass size={24} className="text-emerald-400 animate-spin" />
                  <span className="text-xs font-medium">3D / BIM model controleren...</span>
                </div>
              ) : showBimIn3dBagWindow && bimInfo ? (
                <div className="w-full h-full relative overflow-hidden bg-white">
                  <BimModelViewer
                    url={bimInfo.bimUrl}
                    fileName={bimInfo.bimFileName}
                    address={cleanFullAddress}
                    isCompact={true}
                    onError={() => setBimLoadFailed(true)}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openModal('ahn');
                    }}
                    className="absolute bottom-2 right-2 bg-slate-900/90 hover:bg-slate-900 text-white text-[10px] font-medium px-2 py-1 rounded shadow-md border border-slate-700 flex items-center space-x-1 transition z-10 cursor-pointer"
                    title="Vergroten"
                  >
                    <Maximize2 className="w-3 h-3 text-emerald-400" />
                    <span>Vergroten</span>
                  </button>
                </div>
              ) : threeDBagIframeSrc ? (
                /* 3D BAG Viewer */
                <div className="w-full h-full relative overflow-hidden bg-slate-950">
                  <iframe
                    key={`3dbag-iframe-${iframeKey}`}
                    src={threeDBagIframeSrc}
                    style={{
                      position: 'absolute',
                      top: '-54px',
                      left: 0,
                      width: '100%',
                      height: 'calc(100% + 84px)',
                      border: 0,
                    }}
                    title="3D BAG Model"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  />

                  {/* Address badge bottom-left */}
                  {cleanFullAddress && (
                    <div className="absolute bottom-2 left-2 bg-slate-900/85 text-white px-2 py-1 rounded text-[9.5px] leading-tight max-w-[190px] shadow-sm backdrop-blur-xs z-10 pointer-events-none flex items-center space-x-1">
                      <MapPin className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                      <span className="truncate">{cleanFullAddress}</span>
                    </div>
                  )}

                  {/* Quick controls on bottom right */}
                  <div className="absolute bottom-2 right-2 flex items-center space-x-1 z-10">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAhnViewMode('osm');
                      }}
                      className="bg-slate-900/90 hover:bg-slate-900 text-white text-[10px] font-medium px-2 py-1 rounded shadow-md border border-slate-700 flex items-center space-x-1 transition cursor-pointer"
                      title="Schakel over naar OpenStreetMap"
                    >
                      <MapPin className="w-2.5 h-2.5 text-emerald-400" />
                      <span>OSM</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAhnViewMode('kadaster');
                      }}
                      className="bg-slate-900/90 hover:bg-slate-900 text-white text-[10px] font-medium px-2 py-1 rounded shadow-md border border-slate-700 flex items-center space-x-1 transition cursor-pointer"
                      title="Schakel over naar Kadaster Luchtfoto"
                    >
                      <Layers className="w-2.5 h-2.5 text-emerald-400" />
                      <span>Luchtfoto</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openModal('ahn');
                      }}
                      className="bg-slate-900/90 hover:bg-slate-900 text-white text-[10px] font-medium px-2 py-1 rounded shadow-md border border-slate-700 flex items-center space-x-1 transition cursor-pointer"
                      title="Vergroten"
                    >
                      <Maximize2 className="w-2.5 h-2.5 text-emerald-400" />
                      <span>Vergroten</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-slate-400 bg-slate-800">
                  <Building2 size={24} className="mb-2 opacity-50" />
                  <span className="text-xs font-medium">Geen 3D BAG model beschikbaar</span>
                  <button
                    type="button"
                    onClick={() => setAhnViewMode('osm')}
                    className="mt-2 bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] px-3 py-1 rounded font-medium transition cursor-pointer"
                  >
                    Bekijk op OpenStreetMap
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3. (EYE) Street view / 360° Gevelzicht Card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col hover:border-slate-300 transition">
          <div className="bg-primary text-white px-4 py-2.5 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="font-display font-semibold text-xs tracking-wide">
                {t('invoersheetV2.visualsHouseInfo.streetView') || 'Street view (360° Gevelzicht)'}
              </span>
            </div>

            <div className="flex items-center space-x-1.5">
              <a
                href={googleMapsExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="text-slate-300 hover:text-white p-1 rounded hover:bg-white/10 transition"
                title="Openen in Google Maps Street View"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                onClick={() => openModal('streetview')}
                className="text-slate-300 hover:text-white p-1 rounded hover:bg-white/10 transition"
                title={t('invoersheetV2.visualsHouseInfo.enlarge') || 'Vergroten'}
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="p-3 bg-slate-100/50 flex-1 flex items-center justify-center relative">
            <HybridStreetView
              key={`sv-main-${cleanFullAddress}-${parsedSv?.lat ?? '0'}-${parsedSv?.lng ?? '0'}`}
              address={cleanFullAddress}
              latitude={parsedSv?.lat ?? null}
              longitude={parsedSv?.lng ?? null}
              heading={parsedSv?.heading ?? null}
              pitch={parsedSv?.pitch ?? null}
              zoom={parsedSv?.zoom ?? null}
              onSaveCamera={handleSaveCamera}
              containerClassName="relative w-full aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 shadow-2xs group bg-slate-900"
              onEnlarge={() => openModal('streetview')}
            />
          </div>
        </div>
      </div>

      {/* Featured Bottom Card: (EYE) Floor plan (Architecture & Dimensions) */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="bg-primary text-white px-5 py-3 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <h3 className="font-display font-semibold text-sm tracking-wide">
              {t('invoersheetV2.visualsHouseInfo.floorPlanTitle') || 'Floor plans & Elevation'}
            </h3>
          </div>
        </div>

        <div className="p-5 flex-1 bg-white w-full overflow-y-auto min-h-[360px] max-h-[500px]">
          <div className={`grid gap-4 flex-1 ${floorPlanFiles.length === 0 ? 'grid-cols-1 h-[320px]' :
            floorPlanFiles.length === 1 ? 'grid-cols-2 h-[320px]' :
              floorPlanFiles.length === 2 ? 'grid-cols-3 h-[240px]' :
                'grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 auto-rows-[200px]'
            }`}>
            {floorPlanFiles.map((file, idx) => (
              <div key={idx} className="w-full h-full rounded-lg overflow-hidden border border-slate-200 bg-white relative group flex items-center justify-center shadow-xs">
                <div onClick={() => { setActiveModalIndex(idx); setModalZoom(1); }} className="w-full h-full cursor-pointer relative">
                  {file.isPdf ? (
                    <PdfThumbnail url={file.url} altTitle={`Plattegrond ${idx + 1}`} />
                  ) : (
                    <img
                      src={file.url}
                      alt={`Floorplan ${idx}`}
                      className="w-full h-full object-cover group-hover:scale-103 transition duration-300"
                    />
                  )}
                  <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center pointer-events-none">
                    <span className="bg-white/95 text-slate-900 text-xs font-semibold px-3 py-1.5 rounded-lg shadow-md flex items-center space-x-1.5">
                      <Maximize2 className="w-3.5 h-3.5 text-primary" />
                      <span>{t('invoersheetV2.visualsHouseInfo.enlarge') || 'Vergroten'}</span>
                    </span>
                  </div>
                </div>

                <button
                  onClick={(e) => removeFloorPlanFile(e, idx)}
                  className="absolute top-2 right-2 p-1.5 bg-white/95 text-red-500 hover:bg-red-50 hover:text-red-600 rounded-md shadow-md transition z-20 cursor-pointer flex items-center justify-center border border-red-100"
                  title={t('invoersheetV2.visualsHouseInfo.delete') || 'Verwijder'}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}

            <div
              onClick={handleUploadClick}
              className={`w-full h-full rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center transition group ${isUploading ? 'cursor-wait opacity-75' : 'cursor-pointer hover:bg-slate-100'
                }`}
            >
              {isUploading ? (
                <>
                  <RefreshCw className="w-10 h-10 text-primary animate-spin mb-3" />
                  <span className="text-sm font-semibold text-primary">Bezig met uploaden...</span>
                  <span className="text-xs text-slate-400 mt-1">Opslaan op server</span>
                </>
              ) : floorPlanFiles.length === 0 ? (
                <>
                  <FileCheck className="w-12 h-12 text-slate-400 mb-4 group-hover:text-primary transition" />
                  <span className="text-sm font-medium text-slate-500 group-hover:text-primary transition">{t('invoersheetV2.visualsHouseInfo.addFloorPlan') || 'Floor plan toevoegen'}</span>
                  <span className="text-xs text-slate-400 mt-2">{t('invoersheetV2.visualsHouseInfo.multiplePhotosPdfs') || "Meerdere Foto's of PDF's"}</span>
                </>
              ) : (
                <>
                  <Plus className="w-8 h-8 text-slate-400 mb-2 group-hover:text-primary transition" />
                  <span className="text-xs font-medium text-slate-500 group-hover:text-primary transition">{t('invoersheetV2.visualsHouseInfo.addMore') || 'Meer toevoegen'}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Shared MediaViewerModal for Floorplans */}
      {activeModalIndex !== null && (
        <MediaViewerModal
          files={floorPlanFiles}
          initialIndex={activeModalIndex}
          onClose={() => setActiveModalIndex(null)}
          titlePrefix={t('invoersheetV2.visualsHouseInfo.uploadedFloorPlan') || 'Geüploade Floor plan'}
          footerText={`Dossier ${dossier.dossierNumber} • ${dossier.bag.address} ${dossier.bag.houseNumber}, ${dossier.bag.city}`}
        />
      )}

      {/* Fullscreen High-Resolution Inspection Modal (Inline for Gevelraster, AHN, Streetview) */}
      {activeModal && (
        <div className="fixed inset-0 z-[999] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-5xl w-full shadow-2xl border border-slate-300 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="bg-primary text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <Eye className="w-5 h-5 text-emerald-500" />
                <h3 className="font-display font-semibold text-base tracking-wide">
                  {activeModal === 'gevelraster' && (t('invoersheetV2.visualsHouseInfo.gevelrasterModalTitle') || 'Gevelraster & Kadastrale Kaart')}
                  {activeModal === 'ahn' && (t('invoersheetV2.visualsHouseInfo.ahnModalTitle') || 'AHN Model - 3D Gebouwhoogtedata (3DBAG NTA 8800)')}
                  {activeModal === 'streetview' && (t('invoersheetV2.visualsHouseInfo.streetViewModalTitle') || 'Google Street View - 360° Gevelzicht')}
                </h3>
              </div>

              <div className="flex items-center space-x-2">
                {activeModal === 'streetview' && (
                  <a
                    href={googleMapsExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-1.5 px-3 py-1.5 bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-400/30 rounded text-xs transition font-medium mr-2"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Google Maps ↗</span>
                  </a>
                )}
                {activeModal === 'ahn' && (
                  <div className="flex items-center space-x-2 mr-2">
                    <div className="flex items-center bg-black/30 p-0.5 rounded border border-white/10 text-xs">
                      <button
                        type="button"
                        onClick={() => setAhnViewMode('osm')}
                        className={`px-2.5 py-1 rounded font-medium transition flex items-center space-x-1.5 cursor-pointer ${ahnViewMode === 'osm'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-300 hover:text-white'
                          }`}
                      >
                        <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                        <span>OpenStreetMap</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAhnViewMode('kadaster')}
                        className={`px-2.5 py-1 rounded font-medium transition flex items-center space-x-1.5 cursor-pointer ${ahnViewMode === 'kadaster'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-300 hover:text-white'
                          }`}
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Kadaster Luchtfoto</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAhnViewMode('3d')}
                        className={`px-2.5 py-1 rounded font-medium transition flex items-center space-x-1.5 cursor-pointer ${ahnViewMode === '3d'
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-300 hover:text-white'
                          }`}
                      >
                        <Building2 className="w-3.5 h-3.5" />
                        <span>3D BAG</span>
                      </button>
                    </div>
                    {threeDBagExternalUrl && (
                      <a
                        href={threeDBagExternalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center space-x-1.5 px-3 py-1 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/30 rounded text-xs transition font-medium"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>3DBAG Tab ↗</span>
                      </a>
                    )}
                  </div>
                )}
                {activeModal !== 'streetview' && activeModal !== 'ahn' && (
                  <>
                    <button
                      onClick={() => setModalZoom((z) => Math.min(2.5, z + 0.25))}
                      className="p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded text-xs"
                      title={t('invoersheetV2.visualsHouseInfo.zoomIn') || 'Inzoomen'}
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setModalZoom((z) => Math.max(0.75, z - 0.25))}
                      className="p-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded text-xs"
                      title={t('invoersheetV2.visualsHouseInfo.zoomOut') || 'Uitzoomen'}
                    >
                      <ZoomOut className="w-4 h-4" />
                    </button>
                  </>
                )}
                <button
                  onClick={closeModal}
                  className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Canvas Viewer */}
            <div className="flex-1 p-6 overflow-auto bg-primary-dark flex items-center justify-center">
              <div
                className="transition-transform duration-150 origin-center max-w-full bg-white rounded-lg p-2 shadow-xl"
                style={{ transform: activeModal === 'streetview' || activeModal === 'ahn' ? 'none' : `scale(${modalZoom})` }}
              >
                {activeModal === 'gevelraster' && (
                  <div className="w-[980px] max-w-[95vw] h-[640px] max-h-[80vh]">
                    <GlbOnMapViewer dossier={dossier} isCompact={false} lat={latLonCoords?.lat} lng={latLonCoords?.lng} />
                  </div>
                )}

                {activeModal === 'ahn' && (
                  <div className="w-[840px] max-w-[94vw] h-[520px] overflow-hidden rounded bg-slate-900 relative">
                    {ahnViewMode === 'osm' ? (
                      latLonCoords ? (
                        <div className="w-full h-full relative">
                          <MapContainer
                            key={`modal-osm-${latLonCoords.lat}-${latLonCoords.lng}`}
                            center={[latLonCoords.lat, latLonCoords.lng]}
                            zoom={18}
                            style={{ width: '100%', height: '100%' }}
                          >
                            <LeafletMapController center={[latLonCoords.lat, latLonCoords.lng]} />
                            <TileLayer
                              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                              maxZoom={19}
                            />
                            <Marker position={[latLonCoords.lat, latLonCoords.lng]} />
                          </MapContainer>
                        </div>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                          <Layers size={28} className="mb-2 opacity-50" />
                          <span>Geen coördinaten beschikbaar</span>
                        </div>
                      )
                    ) : ahnViewMode === 'kadaster' ? (
                      latLonCoords ? (
                        <div className="w-full h-full relative">
                          <MapContainer
                            key={`modal-kadaster-${latLonCoords.lat}-${latLonCoords.lng}`}
                            center={[latLonCoords.lat, latLonCoords.lng]}
                            zoom={19}
                            style={{ width: '100%', height: '100%' }}
                          >
                            <LeafletMapController center={[latLonCoords.lat, latLonCoords.lng]} />
                            <TileLayer
                              attribution='&copy; Kadaster / PDOK'
                              url="https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/{z}/{x}/{y}.jpeg"
                              maxZoom={20}
                            />
                            <Marker position={[latLonCoords.lat, latLonCoords.lng]} />
                          </MapContainer>
                        </div>
                      ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                          <Layers size={28} className="mb-2 opacity-50" />
                          <span>Geen coördinaten beschikbaar</span>
                        </div>
                      )
                    ) : showBimIn3dBagWindow && bimInfo ? (
                      <div className="w-full h-full relative overflow-hidden bg-white">
                        <BimModelViewer
                          url={bimInfo.bimUrl}
                          fileName={bimInfo.bimFileName}
                          address={cleanFullAddress}
                          isCompact={false}
                          onError={() => setBimLoadFailed(true)}
                        />
                      </div>
                    ) : threeDBagIframeSrc ? (
                      <div className="w-full h-full relative overflow-hidden bg-slate-950">
                        <iframe
                          key={`modal-3dbag-${iframeKey}`}
                          src={threeDBagIframeSrc}
                          style={{
                            position: 'absolute',
                            top: '-54px',
                            left: 0,
                            width: '100%',
                            height: 'calc(100% + 84px)',
                            border: 0,
                          }}
                          title="3D BAG Fullscreen Viewer"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                        {/* Switch to OSM if 3dbag is offline */}
                        <div className="absolute bottom-3 right-3 z-10 flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={() => setAhnViewMode('osm')}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium px-3 py-1.5 rounded shadow-lg flex items-center space-x-1.5 transition cursor-pointer"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>Wissel naar OpenStreetMap</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-300">
                        <Compass size={28} className="text-emerald-400 animate-spin" />
                        <span className="text-sm font-medium">3D BAG Model laden...</span>
                      </div>
                    )}
                  </div>
                )}

                {activeModal === 'streetview' && (
                  <div className="w-[840px] max-w-[94vw] h-[520px] overflow-hidden rounded bg-slate-900 relative">
                    <HybridStreetView
                      key={`sv-modal-${cleanFullAddress}-${parsedSv?.lat ?? '0'}-${parsedSv?.lng ?? '0'}`}
                      address={cleanFullAddress}
                      latitude={parsedSv?.lat ?? null}
                      longitude={parsedSv?.lng ?? null}
                      heading={parsedSv?.heading ?? null}
                      pitch={parsedSv?.pitch ?? null}
                      zoom={parsedSv?.zoom ?? null}
                      onSaveCamera={handleSaveCamera}
                      containerClassName="relative w-full h-full rounded overflow-hidden bg-slate-900"
                      initialInteractive={true}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
              <span className="text-slate-600 font-mono">
                Dossier {dossier.dossierNumber} • {displayStreet} {displayHouseNum}, {displayCity}
              </span>
              <div className="flex items-center space-x-3">
                {activeModal === 'streetview' && (
                  <a
                    href={googleMapsExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline flex items-center space-x-1 font-medium"
                  >
                    <span>Google Maps Street View</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {activeModal === 'ahn' && (
                  <a
                    href={threeDBagExternalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline flex items-center space-x-1 font-medium"
                  >
                    <span>3D BAG Viewer (NTA 8800)</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                <button
                  onClick={closeModal}
                  className="px-4 py-1.5 bg-primary hover:bg-primary text-white rounded font-medium"
                >
                  {t('invoersheetV2.visualsHouseInfo.close') || 'Sluiten'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

