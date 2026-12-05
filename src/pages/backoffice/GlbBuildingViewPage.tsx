import React from 'react';

interface GlbBuildingViewPageProps {
  address?: string;
}

const GlbBuildingViewPage: React.FC<GlbBuildingViewPageProps> = ({ address }) => {
  return (
    <div className="p-8 text-center bg-gray-50 border border-dashed border-gray-300 rounded-2xl">
      <h2 className="text-lg font-bold text-gray-400">
        GLB Building view{address ? ` (${address})` : ''} is not available yet.
      </h2>
    </div>
  );
};

export default GlbBuildingViewPage;

