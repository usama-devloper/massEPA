import React, { Component, Suspense, useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Box, OrbitControls, PerspectiveCamera, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { Box as BoxIcon, Compass, MapPin, RotateCcw, RotateCw } from 'lucide-react';

interface BimErrorBoundaryProps {
  onError?: () => void;
  children: React.ReactNode;
}

class BimErrorBoundary extends Component<BimErrorBoundaryProps, { hasError: boolean }> {
  constructor(props: BimErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: any) {
    console.warn('[BIM-VIEWER] Failed to load BIM model, falling back to 3D BAG:', error);
    this.props.onError?.();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

export interface ModelBounds {
  min: [number, number, number];
  max: [number, number, number];
  maxDim: number;
}

const BimMesh: React.FC<{
  url: string;
  clippingPlanes: THREE.Plane[];
  onBoundsReady?: (bounds: ModelBounds) => void;
}> = ({ url, clippingPlanes, onBoundsReady }) => {
  const { scene } = useGLTF(url);

  const { centeredScene, bounds } = useMemo(() => {
    if (!scene) return { centeredScene: null, bounds: null };
    const cloned = scene.clone(true);

    cloned.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.frustumCulled = false;

        if (!mesh.geometry?.attributes?.normal) {
          mesh.geometry?.computeVertexNormals();
        }

        const fixMat = (m: THREE.Material): THREE.Material => {
          const mat = m.clone() as THREE.MeshStandardMaterial & { transmission?: number };
          // Revit GLBs often have inward/single-sided normals on outer shell walls/roof:
          // always render DoubleSide so outer walls and roof stay visible from every angle.
          mat.side = THREE.DoubleSide;
          mat.clippingPlanes = clippingPlanes;
          mat.clipShadows = true;

          const nameLower = `${mesh.name || ''} ${mat.name || ''}`.toLowerCase();
          const isGlass =
            nameLower.includes('glas') ||
            nameLower.includes('glass') ||
            nameLower.includes('window') ||
            nameLower.includes('raam') ||
            nameLower.includes('glazing');

          if ('transmission' in mat && !isGlass && typeof mat.transmission === 'number' && mat.transmission > 0) {
            mat.transmission = 0;
          }

          if (!isGlass) {
            // Many Revit-to-GLB converters emit alphaMode BLEND or opacity=0 on walls/roofs:
            // keep opaque architectural shell elements solid unless genuinely glass.
            if (mat.opacity === 0 || mat.opacity >= 0.9 || mat.transparent) {
              mat.transparent = false;
              mat.opacity = 1;
              mat.depthWrite = true;
              mat.alphaTest = 0;
            }
          } else {
            mat.transparent = true;
            if (mat.opacity === 0 || mat.opacity >= 0.95) {
              mat.opacity = 0.35;
            }
            mat.depthWrite = false;
          }

          mat.needsUpdate = true;
          return mat;
        };

        if (Array.isArray(mesh.material)) {
          mesh.material = mesh.material.map(fixMat);
        } else if (mesh.material) {
          mesh.material = fixMat(mesh.material);
        }
      }
    });

    cloned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    cloned.position.set(
      cloned.position.x - center.x,
      cloned.position.y - box.min.y,
      cloned.position.z - center.z
    );
    cloned.updateMatrixWorld(true);

    const maxDim = Math.max(size.x, size.y, size.z, 1);
    const computedBounds: ModelBounds = {
      min: [-size.x / 2, 0, -size.z / 2],
      max: [size.x / 2, size.y, size.z / 2],
      maxDim,
    };

    return { centeredScene: cloned, bounds: computedBounds };
  }, [scene, clippingPlanes]);

  useEffect(() => {
    if (bounds && onBoundsReady) {
      onBoundsReady(bounds);
    }
  }, [bounds, onBoundsReady]);

  if (!centeredScene) {
    return (
      <Box args={[6, 6, 8]} position={[0, 3, 0]}>
        <meshStandardMaterial color="#94a3b8" wireframe />
      </Box>
    );
  }

  return <primitive object={centeredScene} />;
};

export interface BimModelViewerProps {
  url: string;
  fileName?: string;
  address?: string;
  isCompact?: boolean;
  onError?: () => void;
}

export const BimModelViewer: React.FC<BimModelViewerProps> = ({
  url,
  fileName,
  address,
  isCompact = false,
  onError,
}) => {
  const [autoRotate, setAutoRotate] = useState(false);
  const [cameraKey, setCameraKey] = useState(0);
  const [bounds, setBounds] = useState<ModelBounds>({
    min: [-6, 0, -6],
    max: [6, 8, 6],
    maxDim: 12,
  });
  const [clipPct, setClipPct] = useState<{ x: number; y: number; z: number }>({
    x: 100,
    y: 100,
    z: 100,
  });

  const clippingPlanes = useMemo(
    () => [
      new THREE.Plane(new THREE.Vector3(-1, 0, 0), 9999),
      new THREE.Plane(new THREE.Vector3(0, -1, 0), 9999),
      new THREE.Plane(new THREE.Vector3(0, 0, -1), 9999),
    ],
    []
  );

  useEffect(() => {
    const pad = 0.5;
    const minX = bounds.min[0] - pad;
    const maxX = bounds.max[0] + pad;
    const minY = bounds.min[1] - 0.1;
    const maxY = bounds.max[1] + pad;
    const minZ = bounds.min[2] - pad;
    const maxZ = bounds.max[2] + pad;

    clippingPlanes[0].constant =
      clipPct.x >= 99.5 ? 9999 : minX + (maxX - minX) * (clipPct.x / 100);
    clippingPlanes[1].constant =
      clipPct.y >= 99.5 ? 9999 : minY + (maxY - minY) * (clipPct.y / 100);
    clippingPlanes[2].constant =
      clipPct.z >= 99.5 ? 9999 : minZ + (maxZ - minZ) * (clipPct.z / 100);
  }, [clipPct, bounds, clippingPlanes]);

  const camDist = Math.max(10, Math.min(120, Math.round(bounds.maxDim * 1.45)));
  const isClipped = clipPct.x < 100 || clipPct.y < 100 || clipPct.z < 100;

  return (
    <div className="w-full h-full flex flex-col bg-white rounded-lg overflow-hidden relative select-none">
      <style>{`
        .bim-axis-slider {
          -webkit-appearance: none;
          appearance: none;
          background: transparent;
          height: 14px;
          outline: none;
        }
        .bim-axis-slider::-webkit-slider-runnable-track {
          height: 3px;
          background: #1e3a8a;
          border-radius: 1px;
        }
        .bim-axis-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 9px;
          height: 9px;
          margin-top: -3px;
          border-radius: 1px;
          background: #0f3d82;
          border: 1px solid #ffffff;
          box-shadow: 0 0 0 1px #1e3a8a;
          cursor: pointer;
        }
        .bim-axis-slider::-moz-range-track {
          height: 3px;
          background: #1e3a8a;
          border-radius: 1px;
        }
        .bim-axis-slider::-moz-range-thumb {
          width: 9px;
          height: 9px;
          border-radius: 1px;
          background: #0f3d82;
          border: 1px solid #ffffff;
          box-shadow: 0 0 0 1px #1e3a8a;
          cursor: pointer;
        }
      `}</style>
      {/* Top-Left BIM File Badge */}
      <div className="absolute top-2 left-2 z-10 pointer-events-none max-w-[55%]">
        <div className="bg-white/90 backdrop-blur-sm px-2 py-1 rounded-md border border-slate-200 text-slate-800 shadow-xs pointer-events-auto flex items-center gap-1.5 min-w-0">
          <BoxIcon className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 shrink-0">BIM</span>
          {fileName && (
            <span className="text-[10px] font-mono text-slate-600 truncate" title={fileName}>
              {fileName}
            </span>
          )}
        </div>
      </div>

      {/* Top-Right Per-Axis (X / Y / Z) Section Sliders + Camera Controls (Matching Reference Viewer) */}
      <div
        className="absolute top-2 right-2 z-10 flex flex-col items-end gap-1 pointer-events-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-white/90 backdrop-blur-sm px-2 py-1.5 rounded-md border border-slate-200 shadow-xs flex flex-col gap-1">
          {(['x', 'y', 'z'] as const).map((axis) => (
            <div key={axis} className="flex items-center gap-1.5">
              <span className="text-[9px] font-mono font-bold uppercase text-[#1e3a8a] w-2.5 text-right">
                {axis}
              </span>
              <div className="relative flex items-center w-20 sm:w-24 h-3.5">
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[3px] bg-[#1e3a8a] rounded-full pointer-events-none" />
                <input
                  type="range"
                  min={5}
                  max={100}
                  step={1}
                  value={clipPct[axis]}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setClipPct((prev) => ({ ...prev, [axis]: val }));
                  }}
                  title={`${axis.toUpperCase()}-as doorsnede (${clipPct[axis]}%)`}
                  className="bim-axis-slider relative z-10 w-full cursor-pointer"
                />
              </div>
            </div>
          ))}

          <div className="flex items-center justify-end gap-1 pt-0.5 border-t border-slate-100">
            {isClipped && (
              <button
                type="button"
                onClick={() => setClipPct({ x: 100, y: 100, z: 100 })}
                className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-blue-50 text-[#1e3a8a] hover:bg-blue-100 flex items-center gap-0.5 transition cursor-pointer"
                title="Reset X/Y/Z snijvlakken"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Reset</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setAutoRotate((r) => !r)}
              className={`p-1 rounded text-xs transition cursor-pointer ${
                autoRotate ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
              title="Auto-rotatie aan/uit"
            >
              <RotateCw className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => setCameraKey((k) => k + 1)}
              className="p-1 rounded text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
              title="Herstel Camera"
            >
              <Compass className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>

      {/* 3D Canvas on White Studio Background */}
      <div className="flex-1 w-full h-full relative cursor-grab active:cursor-grabbing bg-white">
        <BimErrorBoundary onError={onError}>
          <Canvas
            key={`bim-canvas-${cameraKey}-${url}`}
            gl={{ localClippingEnabled: true, antialias: true }}
            shadows
          >
            <color attach="background" args={['#ffffff']} />
            <PerspectiveCamera
              makeDefault
              position={[camDist * 0.85, camDist * 0.65, camDist * 0.95]}
              fov={36}
              near={0.1}
              far={2000}
            />
            <ambientLight intensity={1.15} />
            <hemisphereLight groundColor="#e2e8f0" color="#ffffff" intensity={0.95} />
            <directionalLight position={[30, 50, 30]} intensity={1.1} />
            <directionalLight position={[-30, 35, -30]} intensity={0.75} />
            <directionalLight position={[0, -20, 20]} intensity={0.35} />

            <Suspense
              fallback={
                <Box args={[6, 6, 8]} position={[0, 3, 0]}>
                  <meshStandardMaterial color="#94a3b8" wireframe />
                </Box>
              }
            >
              <BimMesh
                url={url}
                clippingPlanes={clippingPlanes}
                onBoundsReady={setBounds}
              />
            </Suspense>

            <OrbitControls
              makeDefault
              target={[0, Math.max(1.5, bounds.max[1] * 0.4), 0]}
              autoRotate={autoRotate}
              autoRotateSpeed={1.2}
              enableDamping
              dampingFactor={0.08}
              maxPolarAngle={Math.PI}
              minDistance={2}
              maxDistance={Math.max(120, bounds.maxDim * 5)}
            />
          </Canvas>
        </BimErrorBoundary>
      </div>

      {/* Bottom address pill when non-compact */}
      {!isCompact && address && (
        <div className="bg-slate-50 px-3 py-1.5 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-700">
          <div className="flex items-center gap-1.5 truncate">
            <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
            <span className="truncate">{address}</span>
          </div>
          <span className="font-mono text-[10px] text-slate-500 shrink-0">
            Rotatie: Links • Pan: Rechts • Zoom: Scroll
          </span>
        </div>
      )}
    </div>
  );
};

export default BimModelViewer;
