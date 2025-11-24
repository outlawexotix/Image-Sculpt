import React from 'react';
import { GalleryItem } from '../types';
import { Plus, ImagePlus, Video, Box } from 'lucide-react';

interface BottomBarProps {
  gallery: GalleryItem[];
  activeImageId: string | null;
  onSelect: (id: string) => void;
  onUpload: (files: FileList | null) => void;
}

const BottomBar: React.FC<BottomBarProps> = ({ gallery, activeImageId, onSelect, onUpload }) => {
  return (
    <div className="absolute bottom-0 left-0 w-full p-6 z-20 pointer-events-none">
      <div className="glass-panel mx-auto max-w-4xl rounded-[var(--panel-radius)] p-3 pointer-events-auto flex items-center gap-3 overflow-x-auto no-scrollbar shadow-2xl animate-in slide-in-from-bottom duration-500">
        
        {/* Upload Button */}
        <label className="flex-shrink-0 w-16 h-16 bg-[var(--bg-app-from)] hover:bg-[var(--accent)]/20 border-2 border-dashed border-[var(--border-panel)] hover:border-[var(--accent)] rounded-xl cursor-pointer flex flex-col items-center justify-center gap-1 transition-all group">
          <input
            type="file"
            multiple
            accept="image/*,video/*,.stl,.obj,.glb,.gltf"
            className="hidden"
            onChange={(e) => onUpload(e.target.files)}
          />
          <Plus size={20} className="text-[var(--text-secondary)] group-hover:text-[var(--accent)] transition-colors" />
        </label>

        {/* Empty State */}
        {gallery.length === 0 && (
          <div className="flex items-center gap-3 text-[var(--text-secondary)] text-sm px-4 animate-pulse">
            <ImagePlus size={16} />
            <span>Drag photos, videos, or 3D models here...</span>
          </div>
        )}

        {/* Gallery Items */}
        {gallery.map((item) => (
          <div
            key={item.id}
            onClick={() => onSelect(item.id)}
            className={`flex-shrink-0 w-16 h-16 rounded-xl overflow-hidden cursor-pointer relative transition-all duration-200 group ${
              activeImageId === item.id
                ? 'ring-2 ring-[var(--accent)] scale-105 shadow-lg shadow-[var(--accent)]/20'
                : 'opacity-60 hover:opacity-100 hover:scale-105'
            }`}
          >
            {item.type === 'video' ? (
                 <video src={item.data} className="w-full h-full object-cover pointer-events-none" muted />
            ) : item.type === 'model' ? (
                <div className="w-full h-full bg-[var(--bg-app-from)] flex items-center justify-center">
                    <Box size={24} className="text-[var(--accent)]" />
                </div>
            ) : (
                <img 
                    src={item.data} 
                    alt={item.name} 
                    className="w-full h-full object-cover"
                    loading="lazy"
                />
            )}
            
            {item.type === 'video' && (
                <div className="absolute bottom-1 right-1 bg-black/50 p-0.5 rounded text-white">
                    <Video size={10} />
                </div>
            )}

            {item.type === 'model' && (
                <div className="absolute bottom-1 right-1 bg-[var(--accent)]/80 p-0.5 rounded text-white">
                    <Box size={10} />
                </div>
            )}

            {activeImageId === item.id && (
                <div className="absolute inset-0 bg-[var(--accent)]/10 pointer-events-none" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default BottomBar;