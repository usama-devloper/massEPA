import React from 'react';
import { InspectionData } from './backofficeTypes';

interface PhotosViewProps {
  data: InspectionData;
  onChange: (path: string, value: any) => void;
  onConstructieChange?: (constructies: any[]) => void;
}

const PhotosView: React.FC<PhotosViewProps> = () => {
  return (
    <div className="p-8 text-center bg-gray-50 border border-dashed border-gray-300 rounded-2xl">
      <h2 className="text-lg font-bold text-gray-400">Photos view is not available yet.</h2>
    </div>
  );
};

export default PhotosView;

