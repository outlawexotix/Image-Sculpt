import React, { useState, useCallback, useEffect } from 'react';
import Viewer3D from './components/Viewer3D';
import Sidebar from './components/Sidebar';
import BottomBar from './components/BottomBar';
import DropZone from './components/DropZone';
import AIPanel from './components/AIPanel';
import GCodePanel from './components/GCodePanel';
import CloudPanel from './components/CloudPanel';
import { AppParams, GalleryItem, Theme } from './types';

const THEMES: Record<Theme, React.CSSProperties> = {
  default: {
    '--bg-app-from': '#0f172a',
    '--bg-app-to': '#020617',
    '--bg-panel': 'rgba(15, 23, 42, 0.85)',
    '--border-panel': 'rgba(255, 255, 255, 0.08)',
    '--text-primary': '#e2e8f0',
    '--text-secondary': '#94a3b8',
    '--accent': '#3b82f6',
    '--accent-hover': '#2563eb',
    '--accent-text': '#ffffff',
    '--panel-radius': '1rem',
    '--font-main': "'Inter', ui-sans-serif, system-ui, sans-serif",
    '--shadow-color': 'rgba(0, 0, 0, 0.3)'
  },
  gothic: {
    '--bg-app-from': '#1a0505',
    '--bg-app-to': '#000000',
    '--bg-panel': 'rgba(20, 5, 5, 0.9)',
    '--border-panel': '#4a0404',
    '--text-primary': '#d4d4d4',
    '--text-secondary': '#a1a1aa',
    '--accent': '#9f1239', // Rose 800
    '--accent-hover': '#881337',
    '--accent-text': '#fecdd3',
    '--panel-radius': '0.25rem',
    '--font-main': "'Cinzel', serif",
    '--shadow-color': 'rgba(0, 0, 0, 0.8)'
  },
  futuristic: {
    '--bg-app-from': '#000000',
    '--bg-app-to': '#050a14',
    '--bg-panel': 'rgba(0, 20, 40, 0.8)',
    '--border-panel': '#06b6d4', // Cyan
    '--text-primary': '#cffafe',
    '--text-secondary': '#67e8f9',
    '--accent': '#06b6d4',
    '--accent-hover': '#0891b2',
    '--accent-text': '#000000',
    '--panel-radius': '0px',
    '--font-main': "'Inter', sans-serif",
    '--shadow-color': '#06b6d440'
  },
  steampunk: {
    '--bg-app-from': '#2a231e',
    '--bg-app-to': '#1c1917',
    '--bg-panel': 'rgba(40, 30, 20, 0.9)',
    '--border-panel': '#b45309', // Bronze
    '--text-primary': '#fcd34d', // Gold
    '--text-secondary': '#d6d3d1',
    '--accent': '#d97706', // Amber
    '--accent-hover': '#b45309',
    '--accent-text': '#2a231e',
    '--panel-radius': '0.5rem',
    '--font-main': "'Rye', serif",
    '--shadow-color': 'rgba(0, 0, 0, 0.6)'
  },
  retro: {
    '--bg-app-from': '#2e0028',
    '--bg-app-to': '#1a0b2e',
    '--bg-panel': 'rgba(30, 0, 46, 0.85)',
    '--border-panel': '#d946ef', // Fuchsia
    '--text-primary': '#e879f9',
    '--text-secondary': '#c084fc',
    '--accent': '#d946ef',
    '--accent-hover': '#c026d3',
    '--accent-text': '#ffffff',
    '--panel-radius': '0px',
    '--font-main': "'VT323', monospace",
    '--shadow-color': '#d946ef40'
  },
  cartoon: {
    '--bg-app-from': '#eff6ff',
    '--bg-app-to': '#dbeafe',
    '--bg-panel': 'rgba(255, 255, 255, 0.95)',
    '--border-panel': '#1e293b', // Blackish borders
    '--text-primary': '#1e293b',
    '--text-secondary': '#475569',
    '--accent': '#3b82f6', // Bright Blue
    '--accent-hover': '#2563eb',
    '--accent-text': '#ffffff',
    '--panel-radius': '1.5rem',
    '--font-main': "'Fredoka', sans-serif",
    '--shadow-color': 'rgba(0,0,0,0.1)'
  },
  anime: {
    '--bg-app-from': '#ffffff',
    '--bg-app-to': '#f0f9ff',
    '--bg-panel': 'rgba(255, 255, 255, 0.9)',
    '--border-panel': '#e0e7ff',
    '--text-primary': '#374151',
    '--text-secondary': '#6b7280',
    '--accent': '#818cf8', // Indigo
    '--accent-hover': '#6366f1',
    '--accent-text': '#ffffff',
    '--panel-radius': '0.75rem',
    '--font-main': "'Inter', sans-serif",
    '--shadow-color': 'rgba(129, 140, 248, 0.2)'
  }
} as any;

const App: React.FC = () => {
  const [params, setParams] = useState<AppParams>({
    displacementScale: 3.0,
    displacementBias: -0.5,
    wireframe: false,
    detailLevel: 512,
    ambientLight: 0.6,
    directionalLight: 1.2,
    autoRotate: false,
    colorMapEnabled: true,
    geometryType: 'sphere',
    invertDepth: false,
    contrast: 1.0,
    brightness: 0.0,
    saturation: 1.0,
    materialType: 'metallic',
  });

  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [activeImageId, setActiveImageId] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [showAI, setShowAI] = useState(false);
  const [showGCode, setShowGCode] = useState(false);
  const [showCloud, setShowCloud] = useState(false);
  const [theme, setTheme] = useState<Theme>('default');

  // Apply Theme Variables
  useEffect(() => {
    const root = document.documentElement;
    const themeVars = THEMES[theme];
    Object.keys(themeVars).forEach((key) => {
      root.style.setProperty(key, String(themeVars[key as keyof typeof themeVars]));
    });
  }, [theme]);

  const handleFiles = useCallback((files: FileList | null) => {
    if (!files || files.length === 0) return;

    const filePromises = Array.from(files).map((file) => {
      return new Promise<GalleryItem>((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          let type: GalleryItem['type'] = 'image';
          const ext = file.name.split('.').pop()?.toLowerCase();
          
          if (file.type.startsWith('video')) {
            type = 'video';
          } else if (['stl', 'obj', 'glb', 'gltf'].includes(ext || '')) {
            type = 'model';
          }

          resolve({
            id: crypto.randomUUID(),
            name: file.name,
            data: e.target?.result as string,
            type: type
          });
        };
        reader.readAsDataURL(file);
      });
    });

    Promise.all(filePromises).then((newItems) => {
      setGallery((prev) => [...prev, ...newItems]);
      if (!activeImageId && newItems.length > 0) {
        setActiveImageId(newItems[0].id);
      }
    });
  }, [activeImageId]);

  const handleImageGenerated = useCallback((dataUrl: string, name: string) => {
      const newItem: GalleryItem = {
          id: crypto.randomUUID(),
          name: name,
          data: dataUrl,
          type: 'image'
      };
      setGallery(prev => [...prev, newItem]);
      setActiveImageId(newItem.id);
  }, []);

  const handleCloudImport = useCallback((items: { name: string, data: string, type: 'image' | 'video' | 'model' }[]) => {
      const newGalleryItems: GalleryItem[] = items.map(item => ({
          id: crypto.randomUUID(),
          name: item.name,
          data: item.data,
          type: item.type
      }));
      setGallery(prev => [...prev, ...newGalleryItems]);
      if (newGalleryItems.length > 0) {
          setActiveImageId(newGalleryItems[0].id);
      }
      setShowCloud(false);
  }, []);

  const onDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const activeImage = gallery.find(item => item.id === activeImageId) || null;

  return (
    <div 
      className="relative w-full h-screen font-sans overflow-hidden transition-colors duration-300"
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {/* 3D Viewport */}
      <Viewer3D params={params} activeImage={activeImage} />

      {/* Overlays */}
      <DropZone active={dragActive} />

      {/* AI Panel */}
      {showAI && (
          <AIPanel 
            activeImage={activeImage} 
            onImageGenerated={handleImageGenerated} 
            onClose={() => setShowAI(false)}
            params={params}
            setParams={setParams}
          />
      )}

      {/* G-Code Panel */}
      {showGCode && (
          <GCodePanel 
            activeImage={activeImage}
            onClose={() => setShowGCode(false)}
            depthScale={params.displacementScale}
            invert={params.invertDepth}
          />
      )}

      {/* Cloud Panel */}
      {showCloud && (
          <CloudPanel 
            onClose={() => setShowCloud(false)}
            onImport={handleCloudImport}
          />
      )}

      {/* Controls */}
      <Sidebar 
        params={params} 
        setParams={setParams} 
        onSnapshot={() => document.dispatchEvent(new Event('takeSnapshot'))}
        onExport={() => document.dispatchEvent(new Event('exportSTL'))}
        onShare={() => document.dispatchEvent(new Event('shareApp'))}
        toggleAI={() => setShowAI(!showAI)}
        showAI={showAI}
        toggleGCode={() => setShowGCode(!showGCode)}
        showGCode={showGCode}
        toggleCloud={() => setShowCloud(!showCloud)}
        showCloud={showCloud}
        theme={theme}
        setTheme={setTheme}
      />

      {/* Gallery */}
      <BottomBar 
        gallery={gallery} 
        activeImageId={activeImageId} 
        onSelect={setActiveImageId} 
        onUpload={handleFiles} 
      />
      
      {/* Gradient Overlay */}
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[var(--bg-app-to)]/50 to-transparent z-0" />
    </div>
  );
};

export default App;