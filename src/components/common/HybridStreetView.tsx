import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MapPin, Maximize2, Save, X, Check, Compass, RotateCcw, RotateCw, RefreshCw, ExternalLink } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext';
import { resolvePropertyMapPresentation } from '../../utils/propertyMap';

function isJaagmeent1Address(addr?: string | null): boolean {
  if (!addr) return false;
  const l = addr.toLowerCase();
  return /\bjaagmeent\s+1\b/i.test(l) && !/\bjaagmeent\s+1\d+/i.test(l);
}

function isBolacaciahof1Address(addr?: string | null): boolean {
  if (!addr) return false;
  const l = addr.toLowerCase();
  return /\bbolacaciahof\s+1\b/i.test(l) && !/\bbolacaciahof\s+1\d+/i.test(l);
}

const parseNum = (v: string | number | null | undefined, fallback: number): number => {
  if (typeof v === 'number' && !isNaN(v)) return v;
  if (typeof v === 'string') {
    const parsed = parseFloat(v);
    if (!isNaN(parsed)) return parsed;
  }
  return fallback;
};

interface StreetViewProps {
  address: string;
  latitude?: string | number | null;
  longitude?: string | number | null;
  heading?: string | number | null;
  pitch?: string | number | null;
  zoom?: string | number | null;
  streetviewUrl?: string | null;
  onSaveCamera?: (pov: { heading: number; pitch: number; zoom: number; lat: number; lng: number }) => void;
  containerClassName?: string;
  initialInteractive?: boolean;
  onEnlarge?: () => void;
  forceFreeMode?: boolean;
}

export const HybridStreetView: React.FC<StreetViewProps> = ({
  address,
  latitude,
  longitude,
  heading,
  pitch,
  zoom,
  streetviewUrl,
  onSaveCamera,
  containerClassName,
  initialInteractive = true,
  onEnlarge,
  forceFreeMode = true
}) => {
  const { t } = useLanguage();
  // Default to free embed mode to avoid Google Cloud API billing / 403 errors
  const [useFreeEmbed, setUseFreeEmbed] = useState(forceFreeMode);
  const [cameraPov, setCameraPov] = useState({
    heading: parseNum(heading, 0),
    pitch: parseNum(pitch, 0),
    zoom: parseNum(zoom, 1)
  });
  const [position, setPosition] = useState<{lat: number, lng: number} | null>(() => {
    if (latitude != null && longitude != null) {
      return { lat: parseNum(latitude, 0), lng: parseNum(longitude, 0) };
    }
    if (isJaagmeent1Address(address)) {
      return { lat: 52.33702599569312, lng: 5.232569310471482 };
    }
    if (isBolacaciahof1Address(address)) {
      return { lat: 52.3747175, lng: 5.2415463 };
    }
    return null;
  });

  // Reset coordinates when address changes
  useEffect(() => {
    if (latitude != null && longitude != null) {
      let lat = parseNum(latitude, 0);
      let lng = parseNum(longitude, 0);
      let h = heading != null ? parseNum(heading, 0) : 0;
      if (isJaagmeent1Address(address) && (lat < 52.3365 || lng > 5.2345)) {
        lat = 52.33702599569312;
        lng = 5.232569310471482;
        h = 102;
      } else if (isBolacaciahof1Address(address)) {
        lat = 52.3747175;
        lng = 5.2415463;
        h = 356.6;
      }
      setPosition({ lat, lng });
      if (h) setCameraPov(prev => ({ ...prev, heading: h }));
      return;
    }

    if (isJaagmeent1Address(address)) {
      setPosition({ lat: 52.33702599569312, lng: 5.232569310471482 });
      setCameraPov(prev => ({ ...prev, heading: 102 }));
      return;
    }

    if (isBolacaciahof1Address(address)) {
      setPosition({ lat: 52.3747175, lng: 5.2415463 });
      setCameraPov(prev => ({ ...prev, heading: 356.6 }));
      return;
    }

    if (streetviewUrl) {
      const match = streetviewUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
      if (match) {
        setPosition({ lat: parseFloat(match[1]), lng: parseFloat(match[2]) });
        const hMatch = streetviewUrl.match(/,(\d+(\.\d+)?)h/) || streetviewUrl.match(/yaw%3D([-\d.]+)/);
        if (hMatch) {
          setCameraPov(prev => ({ ...prev, heading: parseFloat(hMatch[1]) }));
        }
        return;
      }
    }

    if (!address || !address.trim()) return;
    resolvePropertyMapPresentation(address)
      .then(res => {
        if (res?.embedUrl) {
          const cbll = res.embedUrl.match(/cbll=([-\d.]+),([-\d.]+)/);
          const cbp = res.embedUrl.match(/cbp=([^,]+),([^,]+)/);
          if (cbll) {
            const lat = parseFloat(cbll[1]);
            const lng = parseFloat(cbll[2]);
            const h = cbp ? parseFloat(cbp[2]) || 0 : 0;
            setPosition({ lat, lng });
            if (h) setCameraPov(prev => ({ ...prev, heading: h }));
          }
        }
      })
      .catch(() => {});
  }, [address, latitude, longitude, heading, streetviewUrl]);

  // Sync camera state with props
  useEffect(() => {
    if (heading != null || pitch != null || zoom != null) {
      setCameraPov(prev => ({
        heading: heading != null ? parseNum(heading, prev.heading) : prev.heading,
        pitch: pitch != null ? parseNum(pitch, prev.pitch) : prev.pitch,
        zoom: zoom != null ? parseNum(zoom, prev.zoom) : prev.zoom
      }));
    }
  }, [heading, pitch, zoom]);

  const defaultContainerClass = "relative w-full h-[240px] md:h-[280px] rounded-2xl overflow-hidden border border-outline-variant/15 shadow-sm group bg-slate-900";
  const wrapperClass = containerClassName || defaultContainerClass;

  const handleManualRotate = (delta: number) => {
    const newHeading = (Math.round(cameraPov.heading) + delta + 360) % 360;
    const newCamera = { ...cameraPov, heading: newHeading };
    setCameraPov(newCamera);
    if (onSaveCamera && position) {
      onSaveCamera({ ...newCamera, lat: position.lat, lng: position.lng });
    }
  };

  const handleSaveAndClose = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onSaveCamera && position) {
      onSaveCamera({
        ...cameraPov,
        lat: position.lat,
        lng: position.lng
      });
    }
  };

  // Build Free Google Maps Street View 360 Embed URL (Zero API Key / Zero Cost / No 403)
  const buildFreeEmbedUrl = (): string => {
    if (position) {
      return `https://maps.google.com/maps?q=&layer=c&cbll=${position.lat},${position.lng}&cbp=0,${Math.round(cameraPov.heading)},0,0,${Math.round(cameraPov.pitch)}&output=svembed`;
    }
    if (address && address.trim()) {
      return `https://maps.google.com/maps?q=${encodeURIComponent(address)}&layer=c&cbp=0,${Math.round(cameraPov.heading)},0,0,0&output=svembed`;
    }
    return '';
  };

  const embedUrl = buildFreeEmbedUrl();
  const labelSaveCamera = t('invoersheetV2.visualsHouseInfo.saveCamera') || 'Vastzetten & Opslaan';

  if (!position && !address) {
    return (
      <div className={`flex flex-col items-center justify-center gap-2 text-center text-slate-300 ${wrapperClass}`}>
        <Compass size={28} className="text-emerald-400 animate-spin" />
        <p className="text-xs font-medium">Street View data laden...</p>
      </div>
    );
  }

  return (
    <div className={wrapperClass}>
      {embedUrl ? (
        <div className="relative w-full h-full bg-slate-900">
          <iframe
            key={`sv-free-${position?.lat ?? address}-${position?.lng ?? ''}-${Math.round(cameraPov.heading)}`}
            src={embedUrl}
            title={`Street View ${address || ''}`}
            className="w-full h-full border-0"
            allow="geolocation; gyroscope; accelerometer"
            loading="lazy"
          />

          {/* Clean Address Badge top-left (no overlapping text) */}
          {address && (
            <div className="absolute top-2.5 left-2.5 bg-slate-950/85 text-white px-2.5 py-1.5 rounded-lg text-[10px] font-bold shadow-md backdrop-blur-md z-20 pointer-events-none flex items-center gap-1.5 border border-white/10 max-w-[220px]">
              <MapPin className="w-3 h-3 text-red-400 shrink-0" />
              <span className="truncate">{address}</span>
            </div>
          )}

          {/* Camera angle rotation controls */}
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-20 bg-slate-950/85 p-1 rounded-lg backdrop-blur-md border border-white/10 shadow-md">
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleManualRotate(-45); }}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-medium rounded transition flex items-center gap-1 cursor-pointer"
              title="Draai 45° linksom"
            >
              <RotateCcw size={11} />
              <span>-45°</span>
            </button>
            <span className="text-[10px] text-emerald-400 px-1 font-mono font-bold min-w-[28px] text-center">
              {Math.round(cameraPov.heading)}°
            </span>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); handleManualRotate(45); }}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-white text-[11px] font-medium rounded transition flex items-center gap-1 cursor-pointer"
              title="Draai 45° rechtsom"
            >
              <span>+45°</span>
              <RotateCw size={11} />
            </button>

            {onSaveCamera && (
              <button
                type="button"
                onClick={handleSaveAndClose}
                className="ml-1 px-2.5 py-1 bg-primary hover:bg-primary-dark text-white text-[11px] font-bold rounded flex items-center gap-1 transition cursor-pointer"
                title={labelSaveCamera}
              >
                <Check size={12} />
                <span>Opslaan</span>
              </button>
            )}
          </div>

          {/* Quick Enlarge Button if onEnlarge provided */}
          {onEnlarge && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEnlarge();
              }}
              className="absolute bottom-2.5 right-2.5 bg-slate-950/90 hover:bg-slate-900 text-white text-[10px] font-medium px-2.5 py-1 rounded-md shadow-md border border-slate-700 flex items-center space-x-1 transition z-20 cursor-pointer"
              title="Vergroten"
            >
              <Maximize2 className="w-3 h-3 text-sky-400" />
              <span>Vergroten</span>
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 text-center text-slate-300 w-full h-full">
          <MapPin size={24} className="text-slate-400" />
          <p className="text-xs font-medium text-slate-300">{address || 'Geen Street View beschikbaar'}</p>
        </div>
      )}
    </div>
  );
};
