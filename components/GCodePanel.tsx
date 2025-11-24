import React, { useState } from 'react';
import { GalleryItem, GCodeParams } from '../types';
import { Printer, FileCode, Thermometer, Move, Download } from 'lucide-react';

interface GCodePanelProps {
  activeImage: GalleryItem | null;
  onClose: () => void;
  depthScale: number;
  invert: boolean;
}

const GCodePanel: React.FC<GCodePanelProps> = ({ activeImage, onClose, depthScale, invert }) => {
  const [config, setConfig] = useState<GCodeParams>({
    bedTemp: 60,
    nozzleTemp: 200,
    travelSpeed: 100, // mm/s
    printSpeed: 50, // mm/s
    layerHeight: 0.2,
    nozzleDiameter: 0.4,
    filamentDiameter: 1.75,
    printWidth: 100, // mm
    printDepth: 100, // mm (Y axis)
    zOffset: 0.2, // Initial layer height
    extrusionMultiplier: 1.0,
  });

  const [generating, setGenerating] = useState(false);
  const [status, setStatus] = useState('');

  const updateConfig = <K extends keyof GCodeParams>(key: K, value: number) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  const generateGCode = async () => {
    if (!activeImage) return;
    setGenerating(true);
    setStatus('Analyzing texture...');

    try {
      // 1. Extract Pixel Data
      const img = new Image();
      img.crossOrigin = "Anonymous";
      img.src = activeImage.data;
      await new Promise(resolve => img.onload = resolve);

      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error("Canvas context failed");

      ctx.drawImage(img, 0, 0);
      const imgData = ctx.getImageData(0, 0, img.width, img.height);
      const pixels = imgData.data;

      setStatus('Calculating toolpath...');

      // 2. Dimensions & Steps
      const widthMM = config.printWidth;
      const depthMM = config.printDepth;
      const stepX = config.nozzleDiameter; // Step size = nozzle size for full coverage
      const stepY = config.nozzleDiameter;
      
      const stepsX = Math.floor(widthMM / stepX);
      const stepsY = Math.floor(depthMM / stepY);

      const maxZ = Math.abs(depthScale); // Max height variation
      
      // 3. Extrusion Math (Simplified Volumetric)
      // Volume = Length * LayerHeight * NozzleWidth
      // E_dist = Volume / (PI * (FilamentDiam/2)^2)
      const filamentArea = Math.PI * Math.pow(config.filamentDiameter / 2, 2);
      
      const calculateE = (distMM: number, layerH: number) => {
          const volume = distMM * layerH * config.nozzleDiameter;
          return (volume / filamentArea) * config.extrusionMultiplier;
      };

      let gcode = [];
      let ePos = 0;

      // 4. Start G-code (Marlin Standard)
      gcode.push(`; Sci-3D Generated G-code`);
      gcode.push(`; Material: PLA`);
      gcode.push(`M140 S${config.bedTemp} ; Set Bed Temp`);
      gcode.push(`M104 S${config.nozzleTemp} ; Set Nozzle Temp`);
      gcode.push(`G28 ; Home all axes`);
      gcode.push(`M190 S${config.bedTemp} ; Wait for bed`);
      gcode.push(`M109 S${config.nozzleTemp} ; Wait for nozzle`);
      gcode.push(`G92 E0 ; Reset Extruder`);
      
      // Prime Line
      gcode.push(`G1 Z2.0 F3000 ; Move Z Axis up`);
      gcode.push(`G1 X0.1 Y20 Z0.3 F5000.0 ; Move to start position`);
      gcode.push(`G1 X0.1 Y200.0 Z0.3 F1500.0 E15 ; Draw the first line`);
      gcode.push(`G1 X0.4 Y200.0 Z0.3 F5000.0 ; Move to side`);
      gcode.push(`G1 X0.4 Y20 Z0.3 F1500.0 E30 ; Draw the second line`);
      gcode.push(`G92 E0 ; Reset Extruder`);
      gcode.push(`G1 Z2.0 F3000 ; Move Z Axis up`);

      // 5. Generate Relief Path
      // Strategy: Zig-zag scanning
      // Z height is modulated by pixel brightness
      // We treat the whole image as a single surface layer, OR we can stack layers.
      // For a true "Relief Map", we usually print a base, then vary Z on top.
      // This implementation generates a SINGLE pass variable-Z surface (Velocity Painting / Non-planar style)
      // or a specialized "Lithophane" style where we print lines with varying Z.
      
      const centerX = 110; // Assuming 220x220 bed, center is 110
      const centerY = 110;
      const startX = centerX - (widthMM / 2);
      const startY = centerY - (depthMM / 2);

      // Move to start
      gcode.push(`G0 F${config.travelSpeed * 60} X${startX.toFixed(2)} Y${startY.toFixed(2)} Z${(config.zOffset + 0.2).toFixed(2)}`);
      
      setStatus('Generating G1 moves...');

      for (let y = 0; y < stepsY; y++) {
          const yMM = startY + (y * stepY);
          
          // Zig-zag direction
          const isEven = y % 2 === 0;
          const xStart = isEven ? 0 : stepsX - 1;
          const xEnd = isEven ? stepsX : -1;
          const xDir = isEven ? 1 : -1;

          for (let x = xStart; x !== xEnd; x += xDir) {
              const xMM = startX + (x * stepX);

              // Sample Pixel
              // Map grid coordinates to image coordinates
              const u = x / stepsX;
              const v = 1 - (y / stepsY); // Flip Y for correct orientation
              
              const px = Math.floor(u * (img.width - 1));
              const py = Math.floor(v * (img.height - 1));
              
              const pIdx = (py * img.width + px) * 4;
              const r = pixels[pIdx];
              const g = pixels[pIdx + 1];
              const b = pixels[pIdx + 2];
              const brightness = (r * 0.299 + g * 0.587 + b * 0.114) / 255;
              
              // Calculate Z
              // Base Z + (Brightness * DepthScale)
              // If inverted: Base Z + ((1-Brightness) * DepthScale)
              const val = invert ? (1 - brightness) : brightness;
              const zMM = config.zOffset + (val * maxZ);

              // Calculate E
              const dist = stepX; // Approx distance moved
              const eStep = calculateE(dist, config.layerHeight); 
              ePos += eStep;

              gcode.push(`G1 X${xMM.toFixed(3)} Y${yMM.toFixed(3)} Z${zMM.toFixed(3)} E${ePos.toFixed(5)} F${config.printSpeed * 60}`);
          }
      }

      // 6. End G-code
      gcode.push(`G91 ; Relative positioning`);
      gcode.push(`G1 E-2 F2700 ; Retract a bit`);
      gcode.push(`G1 E-2 Z0.2 F2400 ; Retract and raise Z`);
      gcode.push(`G1 X5 Y5 F3000 ; Wipe out`);
      gcode.push(`G1 Z10 ; Raise Z more`);
      gcode.push(`G90 ; Absolute positioning`);
      gcode.push(`G1 X0 Y200 ; Present print`); // Assuming Ender 3 style bed size, moving Y forward
      gcode.push(`M106 S0 ; Turn-off fan`);
      gcode.push(`M104 S0 ; Turn-off hotend`);
      gcode.push(`M140 S0 ; Turn-off bed`);
      gcode.push(`M84 X Y E ; Disable all steppers but Z`);

      // 7. Download
      const blob = new Blob([gcode.join('\n')], { type: 'text/x-gcode' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `sci-3d-relief.gcode`;
      link.click();

      setStatus('Finished!');
      setTimeout(() => setGenerating(false), 2000);

    } catch (e) {
      console.error(e);
      setStatus('Error generating G-code');
      setTimeout(() => setGenerating(false), 2000);
    }
  };

  return (
    <div className="absolute top-4 left-80 ml-4 bottom-24 w-80 glass-panel rounded-[var(--panel-radius)] z-30 flex flex-col overflow-hidden animate-in slide-in-from-left duration-500 border border-orange-500/30">
        {/* Header */}
        <div className="p-4 border-b border-[var(--border-panel)] flex justify-between items-center bg-orange-900/20">
            <h2 className="text-lg font-bold flex items-center gap-2 text-[var(--text-primary)]">
                <Printer size={18} className="text-orange-400" /> G-code Generator
            </h2>
            <button onClick={onClose} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">&times;</button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-5 no-scrollbar">
            <div className="text-xs text-orange-200 bg-orange-900/20 p-2 rounded border border-orange-500/20">
                Generates a single-layer relief map compatible with Cura/Marlin printers (Ender 3, Ultimaker, etc).
            </div>

            {/* Temperatures */}
            <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider border-b border-[var(--border-panel)] pb-1">
                    <Thermometer size={12} /> Temperature
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className="text-[10px] text-[var(--text-secondary)]">Nozzle (°C)</label>
                        <input type="number" value={config.nozzleTemp} onChange={(e) => updateConfig('nozzleTemp', parseInt(e.target.value))} className="w-full bg-[var(--bg-app-from)] border border-[var(--border-panel)] rounded px-2 py-1 text-sm text-[var(--text-primary)]" />
                    </div>
                    <div>
                        <label className="text-[10px] text-[var(--text-secondary)]">Bed (°C)</label>
                        <input type="number" value={config.bedTemp} onChange={(e) => updateConfig('bedTemp', parseInt(e.target.value))} className="w-full bg-[var(--bg-app-from)] border border-[var(--border-panel)] rounded px-2 py-1 text-sm text-[var(--text-primary)]" />
                    </div>
                </div>
            </div>

            {/* Dimensions */}
            <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider border-b border-[var(--border-panel)] pb-1">
                    <Move size={12} /> Dimensions
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className="text-[10px] text-[var(--text-secondary)]">Width (mm)</label>
                        <input type="number" value={config.printWidth} onChange={(e) => updateConfig('printWidth', parseInt(e.target.value))} className="w-full bg-[var(--bg-app-from)] border border-[var(--border-panel)] rounded px-2 py-1 text-sm text-[var(--text-primary)]" />
                    </div>
                    <div>
                        <label className="text-[10px] text-[var(--text-secondary)]">Depth (mm)</label>
                        <input type="number" value={config.printDepth} onChange={(e) => updateConfig('printDepth', parseInt(e.target.value))} className="w-full bg-[var(--bg-app-from)] border border-[var(--border-panel)] rounded px-2 py-1 text-sm text-[var(--text-primary)]" />
                    </div>
                </div>
                <div>
                     <label className="text-[10px] text-[var(--text-secondary)]">Z-Scale (Max Height mm)</label>
                     <div className="text-[var(--text-primary)] text-sm font-mono">{depthScale.toFixed(1)} mm (from Sidebar)</div>
                </div>
            </div>

             {/* Speed & Extrusion */}
             <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider border-b border-[var(--border-panel)] pb-1">
                    <FileCode size={12} /> Print Settings
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className="text-[10px] text-[var(--text-secondary)]">Speed (mm/s)</label>
                        <input type="number" value={config.printSpeed} onChange={(e) => updateConfig('printSpeed', parseInt(e.target.value))} className="w-full bg-[var(--bg-app-from)] border border-[var(--border-panel)] rounded px-2 py-1 text-sm text-[var(--text-primary)]" />
                    </div>
                     <div>
                        <label className="text-[10px] text-[var(--text-secondary)]">Filament (mm)</label>
                        <input type="number" value={config.filamentDiameter} onChange={(e) => updateConfig('filamentDiameter', parseFloat(e.target.value))} className="w-full bg-[var(--bg-app-from)] border border-[var(--border-panel)] rounded px-2 py-1 text-sm text-[var(--text-primary)]" />
                    </div>
                </div>
            </div>

            <button 
                onClick={generateGCode}
                disabled={generating || !activeImage}
                className="w-full py-3 mt-4 bg-orange-600 hover:bg-orange-500 rounded-lg text-white font-bold shadow-lg shadow-orange-900/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                {generating ? (
                    <span className="animate-pulse">{status}</span>
                ) : (
                    <>
                        <Download size={18} /> Generate .gcode
                    </>
                )}
            </button>
        </div>
    </div>
  );
};

export default GCodePanel;