import React from 'react';
import { UploadCloud } from 'lucide-react';

interface DropZoneProps {
  active: boolean;
}

const DropZone: React.FC<DropZoneProps> = ({ active }) => {
  if (!active) return null;

  return (
    <div className="absolute inset-0 z-50 bg-blue-900/40 backdrop-blur-md flex flex-col items-center justify-center m-4 rounded-3xl border-4 border-blue-400/50 border-dashed animate-in fade-in duration-200 pointer-events-none">
      <div className="bg-slate-900/80 p-8 rounded-full mb-4 animate-bounce">
        <UploadCloud size={64} className="text-blue-400" />
      </div>
      <h2 className="text-3xl font-bold text-white tracking-tight drop-shadow-lg">Drop Photos Here</h2>
      <p className="text-blue-200 mt-2 font-medium">Add images to your gallery</p>
    </div>
  );
};

export default DropZone;
