import React, { useState, useEffect } from 'react';
import { Cloud, Image as ImageIcon, HardDrive, Box, ShoppingCart, CheckCircle, Loader2, ArrowLeft, Download } from 'lucide-react';

interface CloudPanelProps {
  onClose: () => void;
  onImport: (items: { name: string; data: string; type: 'image' | 'video' | 'model' }[]) => void;
}

type Provider = 'google' | 'onedrive' | 'dropbox' | 'mega' | 'amazon';

const PROVIDERS: { id: Provider; name: string; icon: React.ReactNode; color: string }[] = [
  { id: 'google', name: 'Google Photos', icon: <ImageIcon size={20} />, color: 'border-blue-500 text-blue-400' },
  { id: 'onedrive', name: 'OneDrive', icon: <Cloud size={20} />, color: 'border-sky-600 text-sky-400' },
  { id: 'dropbox', name: 'Dropbox', icon: <Box size={20} />, color: 'border-indigo-500 text-indigo-400' },
  { id: 'mega', name: 'MEGA', icon: <HardDrive size={20} />, color: 'border-red-600 text-red-500' },
  { id: 'amazon', name: 'Amazon Photos', icon: <ShoppingCart size={20} />, color: 'border-slate-400 text-white' },
];

// Mock Files
const MOCK_FILES = [
  { id: '1', name: 'Canyon_Depth_Map.png', url: 'https://picsum.photos/id/1018/800/800', type: 'image' },
  { id: '2', name: 'Abstract_Waves.jpg', url: 'https://picsum.photos/id/1036/800/800', type: 'image' },
  { id: '3', name: 'Moon_Surface.png', url: 'https://picsum.photos/id/1002/800/800', type: 'image' },
  { id: '4', name: 'Architectural_Relief.jpg', url: 'https://picsum.photos/id/1033/800/800', type: 'image' },
  { id: '5', name: 'Organic_Texture.png', url: 'https://picsum.photos/id/1025/800/800', type: 'image' },
  { id: '6', name: 'Wood_Grain_Scan.jpg', url: 'https://picsum.photos/id/1028/800/800', type: 'image' },
];

const CloudPanel: React.FC<CloudPanelProps> = ({ onClose, onImport }) => {
  const [view, setView] = useState<'providers' | 'connecting' | 'files'>('providers');
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (view === 'connecting') {
      const timer = setTimeout(() => {
        setView('files');
      }, 1500); // Simulate auth delay
      return () => clearTimeout(timer);
    }
  }, [view]);

  const handleProviderClick = (id: Provider) => {
    setSelectedProvider(id);
    setView('connecting');
  };

  const toggleFile = (id: string) => {
    setSelectedFiles(prev => 
      prev.includes(id) ? prev.filter(f => f !== id) : [...prev, id]
    );
  };

  const handleImport = async () => {
    if (selectedFiles.length === 0) return;
    setImporting(true);

    try {
      // Fetch and convert to Base64 to avoid CORS issues in the main app Canvas
      const filesToImport = MOCK_FILES.filter(f => selectedFiles.includes(f.id));
      
      const processedFiles = await Promise.all(filesToImport.map(async (file) => {
        const response = await fetch(file.url);
        const blob = await response.blob();
        return new Promise<{ name: string; data: string; type: 'image' | 'video' | 'model' }>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => {
            resolve({
              name: file.name,
              data: reader.result as string,
              type: 'image' // Mock data is all images
            });
          };
          reader.readAsDataURL(blob);
        });
      }));

      onImport(processedFiles);
    } catch (err) {
      console.error("Import failed", err);
      setImporting(false);
    }
  };

  return (
    <div className="absolute top-4 left-80 ml-4 bottom-24 w-80 glass-panel rounded-[var(--panel-radius)] z-30 flex flex-col overflow-hidden animate-in slide-in-from-left duration-500 border border-cyan-500/30">
      {/* Header */}
      <div className="p-4 border-b border-[var(--border-panel)] flex justify-between items-center bg-cyan-900/20">
        <h2 className="text-lg font-bold flex items-center gap-2 text-[var(--text-primary)]">
          <Cloud size={18} className="text-cyan-400" /> Cloud Connect
        </h2>
        <button onClick={onClose} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">&times;</button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
        
        {view === 'providers' && (
          <>
            <p className="text-xs text-[var(--text-secondary)] mb-2">Connect to a service to import media.</p>
            <div className="space-y-2">
              {PROVIDERS.map(provider => (
                <button
                  key={provider.id}
                  onClick={() => handleProviderClick(provider.id)}
                  className={`w-full p-3 rounded-xl border bg-[var(--bg-app-from)] hover:bg-[var(--bg-panel)] flex items-center gap-3 transition-all group ${provider.color} border-opacity-20 hover:border-opacity-50`}
                >
                  <div className={`p-2 rounded-lg bg-[var(--bg-app-to)] ${provider.color.split(' ')[1]}`}>
                    {provider.icon}
                  </div>
                  <span className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-white">{provider.name}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {view === 'connecting' && (
          <div className="flex flex-col items-center justify-center h-full space-y-4">
            <Loader2 size={48} className="animate-spin text-cyan-400" />
            <p className="text-sm text-[var(--text-secondary)]">Connecting to {PROVIDERS.find(p => p.id === selectedProvider)?.name}...</p>
          </div>
        )}

        {view === 'files' && (
          <>
            <div className="flex items-center gap-2 mb-2">
              <button onClick={() => setView('providers')} className="p-1 rounded hover:bg-[var(--border-panel)] text-[var(--text-secondary)]">
                <ArrowLeft size={16} />
              </button>
              <span className="text-sm font-bold text-[var(--text-primary)]">{PROVIDERS.find(p => p.id === selectedProvider)?.name}</span>
            </div>
            
            <div className="grid grid-cols-2 gap-2">
              {MOCK_FILES.map(file => (
                <div 
                  key={file.id} 
                  onClick={() => toggleFile(file.id)}
                  className={`relative aspect-square rounded-lg overflow-hidden cursor-pointer border-2 transition-all ${selectedFiles.includes(file.id) ? 'border-cyan-500 opacity-100' : 'border-transparent opacity-70 hover:opacity-100'}`}
                >
                  <img src={file.url} alt={file.name} className="w-full h-full object-cover" />
                  {selectedFiles.includes(file.id) && (
                    <div className="absolute top-1 right-1 bg-cyan-500 rounded-full p-0.5 text-slate-900">
                      <CheckCircle size={12} fill="currentColor" className="text-white" />
                    </div>
                  )}
                  <div className="absolute bottom-0 left-0 right-0 bg-black/60 p-1 truncate text-[10px] text-white">
                    {file.name}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {view === 'files' && (
        <div className="p-4 border-t border-[var(--border-panel)] bg-[var(--bg-app-from)]/30">
          <button
            onClick={handleImport}
            disabled={selectedFiles.length === 0 || importing}
            className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 rounded-lg text-white font-bold shadow-lg shadow-cyan-900/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {importing ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />}
            {importing ? 'Downloading...' : `Import ${selectedFiles.length > 0 ? `(${selectedFiles.length})` : ''}`}
          </button>
        </div>
      )}
    </div>
  );
};

export default CloudPanel;