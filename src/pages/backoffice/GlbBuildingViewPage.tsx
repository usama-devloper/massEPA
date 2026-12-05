import React, { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Box, useGLTF, Center } from '@react-three/drei';
import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix for leaflet markers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

interface Props {
  address: string;
}

const GlbModel: React.FC<{ url: string }> = ({ url }) => {
  const { scene } = useGLTF(url);
  
  if (!scene) return <Box args={[1, 3, 2]}><meshStandardMaterial color="teal" /></Box>;
  
  return (
    <Center>
      <primitive object={scene} />
    </Center>
  );
};

export const GlbBuildingViewPage: React.FC<Props> = ({ address }) => {
  const [position, setPosition] = useState<[number, number] | null>(null);
  const [glbUrl, setGlbUrl] = useState<string | null>(null);

  useEffect(() => {
    if (address) {
      fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address + ', Netherlands')}`)
        .then(res => res.json())
        .then(data => {
          if (data && data.length > 0) {
            setPosition([parseFloat(data[0].lat), parseFloat(data[0].lon)]);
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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setGlbUrl(url);
    }
  };

  return (
    <div className="w-full h-[calc(100vh-64px)] flex flex-col md:flex-row bg-surface relative">
      {/* 3D Viewer */}
      <div className="w-full md:w-1/2 h-1/2 md:h-full relative border-b md:border-b-0 md:border-r border-outline-variant/20">
        <div className="absolute top-4 left-4 z-10 bg-white/90 p-4 rounded-xl shadow-md">
          <h2 className="text-lg font-bold text-on-surface">GLB Building View</h2>
          <p className="text-sm text-on-surface-variant max-w-[250px] mb-3">{address}</p>
          <label className="bg-primary text-white px-4 py-2 rounded-lg cursor-pointer text-sm font-bold shadow-sm hover:bg-primary/90 transition-colors">
            Upload .glb File
            <input type="file" accept=".glb,.gltf" className="hidden" onChange={handleFileUpload} />
          </label>
        </div>
        <Canvas camera={{ position: [20, 20, 20], fov: 50 }}>
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 20, 10]} intensity={1.5} />
          <OrbitControls makeDefault />
          {glbUrl ? <GlbModel url={glbUrl} /> : (
             <Box args={[5, 10, 5]} position={[0, 5, 0]}>
               <meshStandardMaterial color="teal" />
             </Box>
          )}
          <gridHelper args={[50, 50]} />
        </Canvas>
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

export default GlbBuildingViewPage;
