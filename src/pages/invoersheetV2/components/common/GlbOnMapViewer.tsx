import React from 'react';
import { ProjectDossier } from '../../types';

interface GlbOnMapViewerProps {
  dossier: ProjectDossier;
  isCompact?: boolean;
}

export const GlbOnMapViewer: React.FC<GlbOnMapViewerProps> = ({ isCompact }) => {
  return (
    <div
      className={`w-full flex items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-400 text-xs font-medium ${
        isCompact ? 'h-full min-h-[160px]' : 'h-[400px]'
      }`}
    >
      3D GLB Map Viewer is not available yet.
    </div>
  );
};

