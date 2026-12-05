import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Box } from '@react-three/drei';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { BimModelViewer } from '../invoersheetV2/components/common/BimModelViewer';
import { findGlbForAddress, getBimGlbForUnit, checkBimGlbExists } from '../invoersheetV2/utils/glbAddressMatcher';

// Fix for leaflet markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

interface Props {
  address: string;
  pandId?: string;
  vboId?: string;
}

export const ThreeDBagViewPage: React.FC<Props> = ({ address, pandId, vboId }) => {
  const matchedUnit = React.useMemo(() => findGlbForAddress(address, pandId, vboId), [address, pandId, vboId]);
  const bimInfo = React.useMemo(() => getBimGlbForUnit(matchedUnit), [matchedUnit]);
  const [bimExists, setBimExists] = useState(false);
  const [isBimChecking, setIsBimChecking] = useState(false);
  const [bimLoadFailed, setBimLoadFailed] = useState(false);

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

  const showBim = Boolean(bimInfo?.bimUrl && bimExists && !bimLoadFailed);
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [rdCoords, setRdCoords] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    // Geocode the address using PDOK Locatieserver to get both Lat/Lon and RD coordinates
    if (address) {
      const cleanAddress = address.replace(/Netherlands/i, '').trim();
      fetch(`https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?q=${encodeURIComponent(cleanAddress)}&fl=centroide_ll,centroide_rd`)
        .then(res => res.json())
        .then(data => {
          if (data && data.response && data.response.docs && data.response.docs.length > 0) {
            const doc = data.response.docs[0];
            
            if (doc.centroide_ll) {
              const llParts = doc.centroide_ll.replace(/[^\d. ]/g, '').trim().split(/\s+/);
              if (llParts.length >= 2) {
                setPosition([parseFloat(llParts[1]), parseFloat(llParts[0])]);
              }
            }
            
            if (doc.centroide_rd) {
              const rdParts = doc.centroide_rd.replace(/[^\d. ]/g, '').trim().split(/\s+/);
              if (rdParts.length >= 2) {
                setRdCoords({ x: parseFloat(rdParts[0]), y: parseFloat(rdParts[1]) });
              }
            }
          } else {
             setPosition([52.3676, 4.9041]); // Default to Amsterdam
          }
        })
        .catch(err => {
          console.error("Geocoding failed", err);
          setPosition([52.3676, 4.9041]);
        });
    } else {
        setPosition([52.3676, 4.9041]);
    }
  }, [address]);

  const iframeSrc = rdCoords 
    ? `https://3dbag.nl/en/viewer?rdx=${rdCoords.x}&rdy=${rdCoords.y}&ox=60&oy=60&oz=60&basemap=standaard&lod=lod22&placeMarker=true`
    : `https://3dbag.nl/en/viewer`;

  return (
    <div className="w-full h-[calc(100vh-64px)] flex flex-col md:flex-row bg-surface">
      {/* 3D Viewer */}
      <div className="w-full md:w-1/2 h-1/2 md:h-full relative border-b md:border-b-0 md:border-r border-outline-variant/20">
        {!showBim && (
          <div className="absolute top-4 left-4 z-10 bg-white/90 p-3 rounded-xl shadow-md pointer-events-none">
            <h2 className="text-lg font-bold text-on-surface">3D BAG View</h2>
            <p className="text-sm text-on-surface-variant max-w-[250px]">{address}</p>
          </div>
        )}
        <div className="w-full h-full relative overflow-hidden">
          {isBimChecking ? (
            <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-300 text-sm">
              3D / BIM model laden...
            </div>
          ) : showBim && bimInfo ? (
            <BimModelViewer
              url={bimInfo.bimUrl}
              fileName={bimInfo.bimFileName}
              address={address}
              onError={() => setBimLoadFailed(true)}
            />
          ) : (
            <iframe 
              src={iframeSrc}
              style={{
                position: 'absolute',
                top: '-54px',
                left: 0,
                width: '100%',
                height: 'calc(100% + 84px)',
                border: 0,
              }}
              title="3D BAG Viewer"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          )}
        </div>
      </div>

      {/* 2D Map */}
      <div className="w-full md:w-1/2 h-1/2 md:h-full relative z-0">
        {position && (
          <MapContainer center={position} zoom={18} style={{ height: '100%', width: '100%' }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Marker position={position} />
          </MapContainer>
        )}
      </div>
    </div>
  );
};

export default ThreeDBagViewPage;
