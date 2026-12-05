import React, { useState, useEffect, useRef, useMemo, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF, Center, Box, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import { 
  Box as BoxIcon, 
  Layers, 
  RotateCw, 
  Compass, 
  MapPin, 
  RefreshCw,
  ExternalLink,
  Map as MapIcon,
  Sun
} from 'lucide-react';
import { ProjectDossier } from '../../types';
import { findGlbForAddress, GlbUnitInfo } from '../../utils/glbAddressMatcher';

// Earth Equatorial Circumference in meters (WGS 84 / Web Mercator EPSG:3857)
const EARTH_CIRCUMFERENCE = 40075016.686;

// Helper: Calculate meters per pixel at a given latitude and zoom level
function getMetersPerPixel(lat: number, zoom: number): number {
  return (EARTH_CIRCUMFERENCE * Math.cos((lat * Math.PI) / 180)) / (256 * Math.pow(2, zoom));
}

export type MapLayerType = 'osm' | 'ortho';

interface GroundMapProps {
  lat: number;
  lng: number;
  layer: MapLayerType;
  planeSize: number;
}

/**
 * Mathematically calibrated 3D Ground Map Plane.
 * 1. Matches 1 Three.js unit = EXACTLY 1 meter in real world (1:1 scale with BIM/GLB).
 * 2. Positions the house coordinates at the exact center pixel (512, 512), aligning the 3D model with its parcel.
 */
const GroundMapPlane: React.FC<GroundMapProps> = ({ lat, lng, layer, planeSize }) => {
  // Create persistent 1024x1024 canvas texture once per layer mode
  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = layer === 'ortho' ? '#1e293b' : '#f2efe9';
      ctx.fillRect(0, 0, 1024, 1024);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.needsUpdate = true;
    return { canvas: c, texture: tex };
  }, [layer]);

  // Clean up texture when layer changes or unmounts
  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  // Stream map tiles with exact sub-pixel alignment onto the canvas
  useEffect(() => {
    let isMounted = true;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Zoom 19 gives ultra-high parcel detail (~0.18 meters/pixel in NL)
    const zoom = 19;

    // 1. Precise Web Mercator world pixel coordinates
    const worldPixelX = ((lng + 180) / 360) * (256 * Math.pow(2, zoom));
    const sinLat = Math.sin((lat * Math.PI) / 180);
    const worldPixelY = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * (256 * Math.pow(2, zoom));

    // 2. Identify center tile and sub-pixel offset within that tile
    const centerTileX = Math.floor(worldPixelX / 256);
    const centerTileY = Math.floor(worldPixelY / 256);
    const pixelWithinTileX = worldPixelX - centerTileX * 256;
    const pixelWithinTileY = worldPixelY - centerTileY * 256;

    // 3. Anchor the house coordinates at EXACT center of the 1024x1024 canvas (512, 512)
    const centerTileDrawX = 512 - pixelWithinTileX;
    const centerTileDrawY = 512 - pixelWithinTileY;

    // Initial base fill
    ctx.fillStyle = layer === 'ortho' ? '#1e293b' : '#f2efe9';
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle grid guidelines
    ctx.strokeStyle = layer === 'ortho' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 1024; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 1024);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(1024, i);
      ctx.stroke();
    }
    texture.needsUpdate = true;

    const osmSubdomains = ['a', 'b', 'c'];

    // Load tiles covering the 1024x1024 canvas
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        const posX = centerTileDrawX + dx * 256;
        const posY = centerTileDrawY + dy * 256;

        // Skip tiles that do not intersect the 1024x1024 canvas area
        if (posX + 256 < 0 || posX > 1024 || posY + 256 < 0 || posY > 1024) {
          continue;
        }

        const tx = centerTileX + dx;
        const ty = centerTileY + dy;
        const sub = osmSubdomains[Math.abs(tx + ty) % 3];

        const primaryUrl = layer === 'ortho'
          ? `https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_orthoHR/EPSG:3857/${zoom}/${tx}/${ty}.jpeg`
          : `https://${sub}.tile.openstreetmap.org/${zoom}/${tx}/${ty}.png`;

        const fallbackUrl = layer === 'ortho'
          ? `https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0/standaard/EPSG:3857/${zoom}/${tx}/${ty}.png`
          : `https://${sub}.basemaps.cartocdn.com/rastertiles/voyager/${zoom}/${tx}/${ty}.png`;

        const img = new Image();
        img.crossOrigin = 'anonymous';

        img.onload = () => {
          if (!isMounted) return;
          ctx.drawImage(img, posX, posY, 256, 256);
          texture.needsUpdate = true;
        };

        img.onerror = () => {
          if (!isMounted) return;
          const fallbackImg = new Image();
          fallbackImg.crossOrigin = 'anonymous';
          fallbackImg.onload = () => {
            if (!isMounted) return;
            ctx.drawImage(fallbackImg, posX, posY, 256, 256);
            texture.needsUpdate = true;
          };
          fallbackImg.src = fallbackUrl;
        };

        img.src = primaryUrl;
      }
    }

    return () => {
      isMounted = false;
    };
  }, [canvas, texture, lat, lng, layer]);

  return (
    <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[planeSize, planeSize]} />
      <meshBasicMaterial map={texture} side={THREE.DoubleSide} />
    </mesh>
  );
};

/**
 * 3D GLB Model Component
 * Preserves original GLB materials, textures, and colors (NO BLUE OVERRIDE).
 * Center top ensures the base of the building sits on the ground at y = 0.
 */
interface GlbBuildingProps {
  url: string;
}

const GlbBuildingMesh: React.FC<GlbBuildingProps> = ({ url }) => {
  const { scene } = useGLTF(url);

  // Clone scene so shadows and instance settings don't pollute global cache
  const clonedScene = useMemo(() => {
    if (!scene) return null;
    const cloned = scene.clone(true);
    
    // Enable shadows while KEEPING ORIGINAL MATERIALS and TEXTURES completely intact
    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return cloned;
  }, [scene]);

  if (!clonedScene) {
    return (
      <Box args={[6, 6, 8]} position={[0, 3, 0]}>
        <meshStandardMaterial color="#94a3b8" wireframe />
      </Box>
    );
  }

  return (
    <Center top>
      <primitive object={clonedScene} />
    </Center>
  );
};

export interface GlbOnMapViewerProps {
  dossier: ProjectDossier;
  isCompact?: boolean;
  lat?: number;
  lng?: number;
}

export const GlbOnMapViewer: React.FC<GlbOnMapViewerProps> = ({
  dossier,
  isCompact = false,
  lat: propLat,
  lng: propLng
}) => {
  const matchedUnit = useMemo(() => {
    return findGlbForAddress(
      `${dossier.bag?.address || ''} ${dossier.bag?.houseNumber || ''}`.trim(),
      dossier.bag?.pandId,
      dossier.bag?.vboId,
      (dossier.generalDetails as any)?.complex || (dossier.generalDetails as any)?.technischComplex
    );
  }, [dossier]);

  // Default to OpenStreetMap
  const [mapLayer, setMapLayer] = useState<MapLayerType>('osm');
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [cameraKey, setCameraKey] = useState<number>(0);

  const displayAddress = matchedUnit?.address || dossier.bag?.address || 'Adres';
  const glbFileName = matchedUnit?.glbFileName || (matchedUnit?.glbExists ? 'GLB Model' : 'Gebouwvolume');
  
  // Resolve coordinates
  const lat = propLat || matchedUnit?.lat || (dossier.bag?.latitude ? Number(dossier.bag.latitude) : 52.3702);
  const lng = propLng || matchedUnit?.lng || (dossier.bag?.longitude ? Number(dossier.bag.longitude) : 4.8952);

  // Exact 1:1 scale: Ground plane dimension in meters matching 1024 canvas pixels at zoom 19
  const planeSize = useMemo(() => {
    const metersPerPixel = getMetersPerPixel(lat, 19);
    return Math.round(1024 * metersPerPixel * 100) / 100; // ~186.8m in NL
  }, [lat]);

  return (
    <div className={`w-full h-full flex flex-col bg-slate-900 rounded-xl overflow-hidden relative select-none ${
      isCompact ? 'min-h-[240px]' : 'min-h-[500px]'
    }`}>
      {/* Top Floating Overlay Info Bar */}
      <div className="absolute top-2.5 left-2.5 right-2.5 z-10 flex items-center justify-between pointer-events-none">
        {/* Unit & Address Badge */}
        <div className="bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10 text-white shadow-lg pointer-events-auto flex items-center gap-2 max-w-[70%]">
          <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-bold leading-tight flex items-center gap-1.5 truncate">
              <span className="truncate">{displayAddress}</span>
              <span className="text-[10px] font-mono text-emerald-300 bg-emerald-950/70 border border-emerald-400/30 px-1.5 py-0.2 rounded shrink-0">
                {glbFileName}
              </span>
            </div>
            {!isCompact && (
              <div className="text-[10px] text-slate-400 truncate">
                OpenStreetMap Grondlaag • {matchedUnit?.vhe ? `VHE: ${matchedUnit.vhe}` : 'Kadastrale locatie'}
              </div>
            )}
          </div>
        </div>

        {/* Toolbar Controls */}
        <div className="bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-white/10 shadow-lg pointer-events-auto flex items-center gap-1">
          {/* Map Layer switcher: OSM (Default) & Luchtfoto */}
          <div className="flex items-center bg-black/40 rounded-lg p-0.5 mr-1 text-[10px]">
            <button
              type="button"
              onClick={() => setMapLayer('osm')}
              className={`px-2 py-0.5 rounded font-semibold transition cursor-pointer flex items-center gap-1 ${
                mapLayer === 'osm' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
              }`}
              title="OpenStreetMap ondergrond"
            >
              <MapIcon className="w-2.5 h-2.5" />
              <span>OSM</span>
            </button>
            <button
              type="button"
              onClick={() => setMapLayer('ortho')}
              className={`px-2 py-0.5 rounded font-semibold transition cursor-pointer flex items-center gap-1 ${
                mapLayer === 'ortho' ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
              }`}
              title="Kadaster PDOK Luchtfoto ondergrond"
            >
              <Layers className="w-2.5 h-2.5" />
              <span>Luchtfoto</span>
            </button>
          </div>

          {/* Auto-rotate */}
          <button
            type="button"
            onClick={() => setAutoRotate(r => !r)}
            className={`p-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              autoRotate ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white hover:bg-white/10'
            }`}
            title="Auto-rotatie aan/uit"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>

          {/* Reset Camera */}
          <button
            type="button"
            onClick={() => setCameraKey(k => k + 1)}
            className="p-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/10 transition cursor-pointer"
            title="Herstel Camera"
          >
            <Compass className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 3D Canvas with GLB on OpenStreetMap */}
      <div className="flex-1 w-full h-full relative cursor-grab active:cursor-grabbing">
        <Canvas
          key={`canvas-glb-map-${cameraKey}-${matchedUnit?.glbUrl}-${mapLayer}`}
          shadows
        >
          {/* Daylight sky background */}
          <color attach="background" args={['#e0f2fe']} />

          {/* Nicely framed Perspective Camera viewing house from elevated angle like Pic 1 */}
          <PerspectiveCamera
            makeDefault
            position={[10, 8, 12]}
            fov={36}
          />

          {/* Daylight illumination */}
          <ambientLight intensity={1.8} />
          <hemisphereLight groundColor="#cbd5e1" color="#ffffff" intensity={1.2} />
          <directionalLight
            position={[25, 40, 25]}
            intensity={1.5}
            castShadow
            shadow-mapSize={[2048, 2048]}
          />
          <directionalLight position={[-20, 25, -20]} intensity={0.6} />

          {/* 1. Real 3D Ground Map Plane (OpenStreetMap) precisely centered on property */}
          <GroundMapPlane
            lat={lat}
            lng={lng}
            layer={mapLayer}
            planeSize={planeSize}
          />

          {/* 2. 3D GLB Model in original colors sitting on the map */}
          <Suspense
            fallback={
              <Box args={[6, 6, 8]} position={[0, 3, 0]}>
                <meshStandardMaterial color="#94a3b8" wireframe />
              </Box>
            }
          >
            {matchedUnit?.glbUrl ? (
              <GlbBuildingMesh url={matchedUnit.glbUrl} />
            ) : (
              <Box args={[6, 6, 8]} position={[0, 3, 0]}>
                <meshStandardMaterial color="#cbd5e1" roughness={0.5} />
              </Box>
            )}
          </Suspense>

          {/* 3. Smooth Orbit Controls focused directly on the house */}
          <OrbitControls
            makeDefault
            target={[0, 2.5, 0]}
            autoRotate={autoRotate}
            autoRotateSpeed={1.2}
            enableDamping
            dampingFactor={0.08}
            maxPolarAngle={Math.PI / 2 - 0.15}
            minDistance={3}
            maxDistance={50}
          />
        </Canvas>
      </div>

      {/* Footer Info / Controls hint */}
      {!isCompact && (
        <div className="bg-slate-900/95 px-4 py-1.5 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-3">
            <span>Rotatie: <kbd className="bg-white/10 px-1 py-0.5 rounded text-white font-mono">Linkermuisknop</kbd></span>
            <span>Pannen: <kbd className="bg-white/10 px-1 py-0.5 rounded text-white font-mono">Rechtermuisknop</kbd></span>
            <span>Zoomen: <kbd className="bg-white/10 px-1 py-0.5 rounded text-white font-mono">Scroll</kbd></span>
          </div>
          <div className="font-mono text-slate-300">
            {matchedUnit?.glbName ? `GLB: ${matchedUnit.glbName}` : 'Kadastraal Model'}
          </div>
        </div>
      )}
    </div>
  );
};

export default GlbOnMapViewer;
