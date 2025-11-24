import React from 'react';
import { AppParams, GeometryType, MaterialType, Theme } from '../types';
import { Camera, Cuboid, Square, Cylinder, Circle, ArrowDownUp, Grid, Sparkles, Droplet, Sun, Box, Palette, Bot, Share2, Download, User, Printer, Cloud } from 'lucide-react';

interface SidebarProps {
  params: AppParams;
  setParams: React.Dispatch<React.SetStateAction<AppParams>>;
  onSnapshot: () => void;
  onExport: () => void;
  onShare: () => void;
  toggleAI: () => void;
  showAI: boolean;
  toggleGCode: () => void;
  showGCode: boolean;
  toggleCloud: () => void;
  showCloud: boolean;
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ params, setParams, onSnapshot, onExport, onShare, toggleAI, showAI, toggleGCode, showGCode, toggleCloud, showCloud, theme, setTheme }) => {
  const updateParam = <K extends keyof AppParams>(key: K, value: AppParams[K]) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const materialPresets: { type: MaterialType; icon: React.ReactNode; label: string }[] = [
    { type: 'standard', icon: <Box size={14} />, label: 'Standard' },
    { type: 'metallic', icon: <Sparkles size={14} />, label: 'Metallic' },
    { type: 'glossy', icon: <Droplet size={14} />, label: 'Glossy' },
    { type: 'matte', icon: <Palette size={14} />, label: 'Matte' },
    { type: 'emissive', icon: <Sun size={14} />, label: 'Emissive' },
  ];

  return (
    <div className="absolute top-0 left-0 h-full w-80 p-4 z-20 pointer-events-none overflow-y-auto no-scrollbar">
      <div className="glass-panel p-5 rounded-[var(--panel-radius)] pointer-events-auto space-y-6 animate-in slide-in-from-left duration-500">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[var(--border-panel)]">
          <div>
            <h1 className="text-lg font-bold flex items-center gap-2 text-[var(--accent)]">
              <Cuboid className="w-5 h-5" /> Sci-3D Pro
            </h1>
            <div className="flex items-center gap-2 mt-1">
                <p className="text-[10px] text-[var(--text-secondary)] uppercase tracking-wider font-semibold">
                Volumetric Modeler
                </p>
                {/* Theme Selector */}
                <select 
                    value={theme}
                    onChange={(e) => setTheme(e.target.value as Theme)}
                    className="bg-transparent text-[10px] border border-[var(--border-panel)] text-[var(--text-secondary)] rounded px-1 py-0.5 outline-none cursor-pointer hover:text-[var(--accent)]"
                >
                    <option value="default">Default</option>
                    <option value="gothic">Gothic</option>
                    <option value="futuristic">Futuristic</option>
                    <option value="steampunk">Steampunk</option>
                    <option value="retro">Retro</option>
                    <option value="cartoon">Cartoon</option>
                    <option value="anime">Anime</option>
                </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-1 w-[108px]">
             <button 
                onClick={toggleAI}
                className={`p-1.5 rounded-lg transition-colors flex justify-center items-center ${showAI ? 'bg-[var(--accent)] text-[var(--accent-text)]' : 'bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-panel)]'}`}
                title="AI Intelligence"
            >
                <Bot className="w-4 h-4" />
            </button>
             <button 
                onClick={toggleGCode}
                className={`p-1.5 rounded-lg transition-colors flex justify-center items-center ${showGCode ? 'bg-orange-600 text-white' : 'bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-panel)]'}`}
                title="Generate G-code"
            >
                <Printer className="w-4 h-4" />
            </button>
             <button 
                onClick={toggleCloud}
                className={`p-1.5 rounded-lg transition-colors flex justify-center items-center ${showCloud ? 'bg-cyan-600 text-white' : 'bg-[var(--bg-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-panel)]'}`}
                title="Cloud Import"
            >
                <Cloud className="w-4 h-4" />
            </button>
             <button 
                onClick={onShare}
                className="p-1.5 bg-[var(--bg-panel)] border border-[var(--border-panel)] hover:bg-[var(--border-panel)] rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors flex justify-center items-center"
                title="Share"
            >
                <Share2 className="w-4 h-4" />
            </button>
            <button 
                onClick={onSnapshot}
                className="p-1.5 bg-[var(--bg-panel)] border border-[var(--border-panel)] hover:bg-[var(--border-panel)] rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors flex justify-center items-center" 
                title="Save Snapshot"
            >
                <Camera className="w-4 h-4" />
            </button>
             <button 
                onClick={onExport}
                className="p-1.5 bg-[var(--bg-panel)] border border-[var(--border-panel)] hover:bg-[var(--border-panel)] rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors flex justify-center items-center" 
                title="Export STL"
            >
                <Download className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Geometry Mode */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-widest">Model Shape</label>
          <div className="grid grid-cols-4 gap-2 bg-[var(--bg-app-from)] p-1 rounded-xl border border-[var(--border-panel)]">
            {(['plane', 'cylinder', 'sphere', 'figure'] as GeometryType[]).map((type) => (
              <button
                key={type}
                onClick={() => updateParam('geometryType', type)}
                className={`py-2 rounded-lg text-[10px] font-bold transition-all flex flex-col items-center gap-1 ${
                  params.geometryType === type
                    ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-lg'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--border-panel)]'
                }`}
              >
                {type === 'plane' && <Square size={14} />}
                {type === 'cylinder' && <Cylinder size={14} />}
                {type === 'sphere' && <Circle size={14} />}
                {type === 'figure' && <User size={14} />}
                <span className="uppercase text-[8px]">{type === 'plane' ? 'Flat' : type === 'cylinder' ? 'Neck' : type === 'sphere' ? 'Head' : 'Fig'}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Material Presets */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-widest">Material</label>
          <div className="grid grid-cols-3 gap-2 bg-[var(--bg-app-from)] p-1 rounded-xl border border-[var(--border-panel)]">
            {materialPresets.map((preset) => (
              <button
                key={preset.type}
                onClick={() => updateParam('materialType', preset.type)}
                className={`py-2 px-1 rounded-lg text-[10px] font-bold transition-all flex flex-col items-center gap-1 ${
                  params.materialType === preset.type
                    ? 'bg-[var(--accent)] text-[var(--accent-text)] shadow-lg'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--border-panel)]'
                }`}
              >
                {preset.icon}
                <span>{preset.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Sliders */}
        <div className="space-y-5 pt-2">
          
          {/* Depth */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium text-[var(--text-secondary)]">
              <span>Depth Power</span>
              <span className="text-[var(--accent)]">{params.displacementScale.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0"
              max="10"
              step="0.1"
              value={params.displacementScale}
              onChange={(e) => updateParam('displacementScale', parseFloat(e.target.value))}
              className="w-full h-1 bg-[var(--border-panel)] rounded-lg appearance-none cursor-pointer accent-[var(--accent)]"
            />
          </div>

          {/* Resolution */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium text-[var(--text-secondary)]">
              <span>Mesh Resolution</span>
              <span className="text-green-400">{params.detailLevel}</span>
            </div>
            <input
              type="range"
              min="64"
              max="1024"
              step="64"
              value={params.detailLevel}
              onChange={(e) => updateParam('detailLevel', parseInt(e.target.value))}
              className="w-full h-1 bg-[var(--border-panel)] rounded-lg appearance-none cursor-pointer accent-green-500"
            />
          </div>

          {/* Lighting */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium text-[var(--text-secondary)]">
              <span>Lighting</span>
              <span className="text-yellow-400">{Math.round(params.directionalLight * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="3"
              step="0.1"
              value={params.directionalLight}
              onChange={(e) => updateParam('directionalLight', parseFloat(e.target.value))}
              className="w-full h-1 bg-[var(--border-panel)] rounded-lg appearance-none cursor-pointer accent-yellow-500"
            />
          </div>
        </div>

        {/* Toggles */}
        <div className="grid grid-cols-2 gap-2 pt-2">
          <button
            onClick={() => updateParam('invertDepth', !params.invertDepth)}
            className={`px-3 py-2 rounded-lg text-xs font-medium transition-all border flex items-center justify-center gap-2 ${
              params.invertDepth
                ? 'bg-purple-600 border-purple-500 text-white'
                : 'bg-[var(--bg-panel)] border-[var(--border-panel)] text-[var(--text-secondary)]'
            }`}
          >
            <ArrowDownUp size={14} /> Invert Z
          </button>
          
          <button
            onClick={() => updateParam('wireframe', !params.wireframe)}
            className={`px-3 py-2 rounded-lg text-xs font-medium transition-all border flex items-center justify-center gap-2 ${
              params.wireframe
                ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-text)]'
                : 'bg-[var(--bg-panel)] border-[var(--border-panel)] text-[var(--text-secondary)]'
            }`}
          >
            <Grid size={14} /> Wireframe
          </button>

          <button
            onClick={() => updateParam('colorMapEnabled', !params.colorMapEnabled)}
            className={`col-span-2 px-3 py-3 rounded-lg text-xs font-bold transition-all border mt-2 ${
              params.colorMapEnabled
                ? 'bg-[var(--bg-panel)] border-[var(--accent)] text-[var(--text-primary)] hover:bg-[var(--border-panel)]'
                : 'bg-[var(--bg-panel)] border-[var(--border-panel)] text-[var(--text-secondary)] hover:bg-[var(--border-panel)]'
            }`}
          >
            {params.colorMapEnabled ? 'View: TEXTURE + GEOMETRY' : 'View: GEOMETRY ONLY'}
          </button>
          
           <button
            onClick={() => updateParam('autoRotate', !params.autoRotate)}
            className={`col-span-2 px-3 py-2 rounded-lg text-xs font-bold transition-all border ${
              params.autoRotate
                ? 'bg-green-900/30 border-green-600 text-green-400'
                : 'bg-[var(--bg-panel)] border-[var(--border-panel)] text-[var(--text-secondary)] hover:bg-[var(--border-panel)]'
            }`}
          >
            {params.autoRotate ? 'Auto-Rotate: ON' : 'Auto-Rotate: OFF'}
          </button>
        </div>

      </div>
    </div>
  );
};

export default Sidebar;