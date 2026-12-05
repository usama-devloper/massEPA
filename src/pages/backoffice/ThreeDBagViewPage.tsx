import React from 'react';

interface ThreeDBagViewPageProps {
  address?: string;
}

const ThreeDBagViewPage: React.FC<ThreeDBagViewPageProps> = ({ address }) => {
  return (
    <div className="p-8 text-center bg-gray-50 border border-dashed border-gray-300 rounded-2xl">
      <h2 className="text-lg font-bold text-gray-400">
        3D BAG view{address ? ` (${address})` : ''} is not available yet.
      </h2>
    </div>
  );
};

export default ThreeDBagViewPage;

