import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, GenerateContentResponse } from '@google/genai';
import { GalleryItem, AppParams } from '../types';
import { Sparkles, MessageSquare, Image as ImageIcon, Send, Loader2, Bot, MapPin, Search, BrainCircuit, Sliders, Sun, CircleDashed, Droplet } from 'lucide-react';

interface AIPanelProps {
  activeImage: GalleryItem | null;
  onImageGenerated: (dataUrl: string, name: string) => void;
  onClose: () => void;
  params: AppParams;
  setParams: React.Dispatch<React.SetStateAction<AppParams>>;
}

type ChatMode = 'flash-grounding' | 'pro-think';

const AIPanel: React.FC<AIPanelProps> = ({ activeImage, onImageGenerated, onClose, params, setParams }) => {
  const [activeTab, setActiveTab] = useState<'chat' | 'generate' | 'edit'>('chat');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [chatHistory, setChatHistory] = useState<{ role: 'user' | 'model'; text: string; sources?: any[] }[]>([]);
  const [chatMode, setChatMode] = useState<ChatMode>('flash-grounding');

  // Generation State
  const [genPrompt, setGenPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [resolution, setResolution] = useState('1K');

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatHistory]);

  const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Handle Chat / Analysis
  const handleSend = async () => {
    if (!prompt.trim()) return;
    const userMsg = prompt;
    setPrompt('');
    setChatHistory(prev => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    try {
      const ai = getAI();
      let response: GenerateContentResponse;
      let modelName = 'gemini-2.5-flash';
      let config: any = {};
      
      if (chatMode === 'pro-think') {
          modelName = 'gemini-3-pro-preview';
          config = {
             thinkingConfig: { thinkingBudget: 32768 }
          };
      } else {
          // Flash with Grounding
          modelName = 'gemini-2.5-flash';
          config = {
              tools: [{ googleSearch: {} }, { googleMaps: {} }],
          }
      }

      response = await ai.models.generateContent({
        model: modelName,
        contents: userMsg,
        config: config
      });

      const text = response.text || "I couldn't generate a response.";
      const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      
      setChatHistory(prev => [...prev, { role: 'model', text, sources: groundingChunks }]);

    } catch (error) {
      console.error(error);
      setChatHistory(prev => [...prev, { role: 'model', text: "Error connecting to AI service." }]);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeMedia = async () => {
    if (!activeImage) return;
    setLoading(true);
    setChatHistory(prev => [...prev, { role: 'user', text: `Analyze this ${activeImage.type}...` }]);

    try {
        const ai = getAI();
        const base64Data = activeImage.data.split(',')[1];
        const mimeType = activeImage.type === 'video' ? 'video/mp4' : 'image/png';

        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-preview',
            contents: {
                parts: [
                    { inlineData: { data: base64Data, mimeType: mimeType } },
                    { text: "Analyze this media deeply. Describe its visual composition, potential 3D structure, and key elements." }
                ]
            }
        });

        setChatHistory(prev => [...prev, { role: 'model', text: response.text || "No analysis returned." }]);
    } catch (err) {
        console.error(err);
        setChatHistory(prev => [...prev, { role: 'model', text: "Failed to analyze media. Ensure it's a valid format." }]);
    } finally {
        setLoading(false);
    }
  };

  // Handle Image Generation
  const handleGenerate = async () => {
    if (!genPrompt.trim()) return;
    setLoading(true);

    try {
      const ai = getAI();
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: { parts: [{ text: genPrompt }] },
        config: {
            imageConfig: {
                aspectRatio: aspectRatio as any,
                imageSize: resolution as any
            }
        }
      });

      // Extract image
      let foundImage = false;
      if (response.candidates?.[0]?.content?.parts) {
          for (const part of response.candidates[0].content.parts) {
              if (part.inlineData) {
                  const base64 = `data:image/png;base64,${part.inlineData.data}`;
                  onImageGenerated(base64, `AI Gen - ${genPrompt.slice(0, 10)}`);
                  setChatHistory(prev => [...prev, { role: 'model', text: "Image generated and added to gallery!" }]);
                  foundImage = true;
                  break;
              }
          }
      }
      if (!foundImage) {
           setChatHistory(prev => [...prev, { role: 'model', text: response.text || "Generation completed but no image found." }]);
      }

    } catch (error) {
      console.error(error);
       setChatHistory(prev => [...prev, { role: 'model', text: "Image generation failed." }]);
    } finally {
      setLoading(false);
    }
  };

  const updateParam = <K extends keyof AppParams>(key: K, value: AppParams[K]) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="absolute top-4 right-4 bottom-24 w-96 glass-panel rounded-[var(--panel-radius)] z-30 flex flex-col overflow-hidden animate-in slide-in-from-right duration-500 border border-[var(--accent)]/30">
        {/* Header */}
        <div className="p-4 border-b border-[var(--border-panel)] flex justify-between items-center bg-[var(--accent)]/10">
            <h2 className="text-lg font-bold flex items-center gap-2 text-[var(--text-primary)]">
                <Sparkles size={18} className="text-[var(--accent)]" /> AI Studio
            </h2>
            <button onClick={onClose} className="text-[var(--text-secondary)] hover:text-[var(--text-primary)]">&times;</button>
        </div>

        {/* Tabs */}
        <div className="flex p-2 gap-2 bg-[var(--bg-app-from)]/50">
            <button 
                onClick={() => setActiveTab('chat')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors ${activeTab === 'chat' ? 'bg-[var(--accent)] text-[var(--accent-text)]' : 'text-[var(--text-secondary)] hover:bg-[var(--border-panel)]'}`}
            >
                <MessageSquare size={14} /> Assistant
            </button>
            <button 
                onClick={() => setActiveTab('generate')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors ${activeTab === 'generate' ? 'bg-purple-600 text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--border-panel)]'}`}
            >
                <ImageIcon size={14} /> Generate
            </button>
            <button 
                onClick={() => setActiveTab('edit')}
                className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-colors ${activeTab === 'edit' ? 'bg-green-600 text-white' : 'text-[var(--text-secondary)] hover:bg-[var(--border-panel)]'}`}
            >
                <Sliders size={14} /> Edit
            </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar bg-[var(--bg-app-from)]/30 relative" ref={scrollRef}>
            {activeTab === 'chat' && (
                <>
                    <div className="space-y-4 pb-20">
                         {/* Intro / Welcome */}
                        {chatHistory.length === 0 && (
                             <div className="text-center text-[var(--text-secondary)] text-sm mt-10 space-y-2">
                                <Bot size={32} className="mx-auto text-[var(--accent)] mb-4" />
                                <p>Ask me about 3D concepts, materials, or analyze your media.</p>
                            </div>
                        )}

                        {chatHistory.map((msg, i) => (
                            <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                                <div className={`max-w-[85%] p-3 rounded-xl text-sm ${msg.role === 'user' ? 'bg-[var(--accent)] text-[var(--accent-text)] rounded-br-none' : 'bg-[var(--bg-panel)] text-[var(--text-primary)] rounded-bl-none border border-[var(--border-panel)]'}`}>
                                    {msg.text}
                                </div>
                                {/* Grounding Sources */}
                                {msg.sources && msg.sources.length > 0 && (
                                    <div className="mt-2 text-xs flex flex-wrap gap-2 max-w-[85%]">
                                        {msg.sources.map((chunk: any, idx: number) => {
                                            if (chunk.web) {
                                                return <a key={idx} href={chunk.web.uri} target="_blank" rel="noreferrer" className="bg-[var(--bg-panel)] border border-[var(--border-panel)] px-2 py-1 rounded text-[var(--accent)] hover:opacity-80 truncate max-w-full block">{chunk.web.title}</a>;
                                            } else if (chunk.maps) {
                                                 return <a key={idx} href={chunk.maps.uri} target="_blank" rel="noreferrer" className="bg-[var(--bg-panel)] border border-[var(--border-panel)] px-2 py-1 rounded text-green-400 hover:opacity-80 flex items-center gap-1"><MapPin size={10} /> {chunk.maps.title}</a>;
                                            }
                                            return null;
                                        })}
                                    </div>
                                )}
                            </div>
                        ))}
                        {loading && <div className="flex justify-center"><Loader2 size={20} className="animate-spin text-[var(--accent)]" /></div>}
                    </div>

                    {/* Input Area */}
                    <div className="absolute bottom-0 left-0 w-full p-3 bg-[var(--bg-app-from)] border-t border-[var(--border-panel)] space-y-2">
                        {/* Mode Selector */}
                        <div className="flex gap-2 px-1">
                             <button 
                                onClick={() => setChatMode('flash-grounding')}
                                className={`text-[10px] px-2 py-1 rounded-full border flex items-center gap-1 ${chatMode === 'flash-grounding' ? 'bg-green-900/30 border-green-500 text-green-400' : 'border-[var(--border-panel)] text-[var(--text-secondary)]'}`}
                             >
                                <Search size={10} /> Web & Maps
                             </button>
                             <button 
                                onClick={() => setChatMode('pro-think')}
                                className={`text-[10px] px-2 py-1 rounded-full border flex items-center gap-1 ${chatMode === 'pro-think' ? 'bg-purple-900/30 border-purple-500 text-purple-400' : 'border-[var(--border-panel)] text-[var(--text-secondary)]'}`}
                             >
                                <BrainCircuit size={10} /> Deep Thinking
                             </button>
                        </div>
                        
                        {activeImage && (
                            <button 
                                onClick={handleAnalyzeMedia}
                                disabled={loading}
                                className="w-full py-2 bg-[var(--accent)]/10 border border-[var(--accent)]/50 hover:bg-[var(--accent)]/20 rounded-lg text-[var(--accent)] text-xs font-semibold transition-colors flex items-center justify-center gap-2"
                            >
                                <Sparkles size={14} /> Analyze Active {activeImage.type === 'video' ? 'Video' : 'Image'}
                            </button>
                        )}
                        <div className="flex gap-2">
                            <input 
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                                placeholder="Type a message..."
                                className="flex-1 bg-[var(--bg-panel)] border-none rounded-lg px-3 py-2 text-sm text-[var(--text-primary)] focus:ring-1 focus:ring-[var(--accent)] outline-none placeholder-[var(--text-secondary)]"
                            />
                            <button onClick={handleSend} disabled={loading || !prompt.trim()} className="p-2 bg-[var(--accent)] rounded-lg text-[var(--accent-text)] hover:opacity-90 disabled:opacity-50">
                                <Send size={16} />
                            </button>
                        </div>
                    </div>
                </>
            )}

            {activeTab === 'generate' && (
                <div className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-xs font-bold text-[var(--text-secondary)] uppercase">Prompt</label>
                        <textarea 
                            value={genPrompt}
                            onChange={(e) => setGenPrompt(e.target.value)}
                            placeholder="Describe the texture or image you want to generate..."
                            className="w-full h-32 bg-[var(--bg-panel)] border-none rounded-lg p-3 text-sm text-[var(--text-primary)] focus:ring-1 focus:ring-purple-500 outline-none resize-none placeholder-[var(--text-secondary)]"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-[var(--text-secondary)] uppercase">Aspect Ratio</label>
                            <select 
                                value={aspectRatio}
                                onChange={(e) => setAspectRatio(e.target.value)}
                                className="w-full bg-[var(--bg-panel)] rounded-lg px-2 py-2 text-sm text-[var(--text-primary)] outline-none border border-[var(--border-panel)]"
                            >
                                <option value="1:1">1:1 (Square)</option>
                                <option value="3:4">3:4 (Portrait)</option>
                                <option value="4:3">4:3 (Landscape)</option>
                                <option value="16:9">16:9 (Widescreen)</option>
                                <option value="9:16">9:16 (Vertical)</option>
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-[var(--text-secondary)] uppercase">Resolution</label>
                            <select 
                                value={resolution}
                                onChange={(e) => setResolution(e.target.value)}
                                className="w-full bg-[var(--bg-panel)] rounded-lg px-2 py-2 text-sm text-[var(--text-primary)] outline-none border border-[var(--border-panel)]"
                            >
                                <option value="1K">1K</option>
                                <option value="2K">2K</option>
                                <option value="4K">4K</option>
                            </select>
                        </div>
                    </div>

                    <button 
                        onClick={handleGenerate}
                        disabled={loading || !genPrompt.trim()}
                        className="w-full py-3 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg text-white font-bold hover:opacity-90 transition-opacity disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-purple-900/20"
                    >
                        {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                        Generate Image
                    </button>
                    
                    <p className="text-[10px] text-[var(--text-secondary)] text-center">
                        Generated images will automatically be added to your gallery and applied to the model.
                    </p>
                </div>
            )}

            {activeTab === 'edit' && (
                <div className="space-y-6 pt-2">
                    <div className="p-3 bg-[var(--bg-panel)] rounded-lg border border-[var(--border-panel)]">
                        <p className="text-xs text-[var(--text-secondary)] mb-2 font-medium uppercase tracking-wider">Texture Adjustments</p>
                        
                        {/* Brightness */}
                        <div className="space-y-2 mb-4">
                            <div className="flex justify-between text-xs font-bold text-[var(--text-primary)]">
                                <span className="flex items-center gap-2"><Sun size={12} /> Brightness</span>
                                <span className="text-[var(--accent)]">{params.brightness > 0 ? '+' : ''}{params.brightness.toFixed(2)}</span>
                            </div>
                            <input
                                type="range"
                                min="-0.5"
                                max="0.5"
                                step="0.01"
                                value={params.brightness}
                                onChange={(e) => updateParam('brightness', parseFloat(e.target.value))}
                                className="w-full h-1 bg-[var(--border-panel)] rounded-lg appearance-none cursor-pointer accent-[var(--accent)]"
                            />
                        </div>

                        {/* Contrast */}
                        <div className="space-y-2 mb-4">
                            <div className="flex justify-between text-xs font-bold text-[var(--text-primary)]">
                                <span className="flex items-center gap-2"><CircleDashed size={12} /> Contrast</span>
                                <span className="text-green-400">{Math.round(params.contrast * 100)}%</span>
                            </div>
                            <input
                                type="range"
                                min="0"
                                max="2"
                                step="0.01"
                                value={params.contrast}
                                onChange={(e) => updateParam('contrast', parseFloat(e.target.value))}
                                className="w-full h-1 bg-[var(--border-panel)] rounded-lg appearance-none cursor-pointer accent-green-500"
                            />
                        </div>

                        {/* Saturation */}
                        <div className="space-y-2">
                            <div className="flex justify-between text-xs font-bold text-[var(--text-primary)]">
                                <span className="flex items-center gap-2"><Droplet size={12} /> Saturation</span>
                                <span className="text-purple-400">{Math.round(params.saturation * 100)}%</span>
                            </div>
                            <input
                                type="range"
                                min="0"
                                max="2"
                                step="0.01"
                                value={params.saturation}
                                onChange={(e) => updateParam('saturation', parseFloat(e.target.value))}
                                className="w-full h-1 bg-[var(--border-panel)] rounded-lg appearance-none cursor-pointer accent-purple-500"
                            />
                        </div>
                    </div>
                    
                    <div className="p-3 bg-yellow-900/10 border border-yellow-700/20 rounded-lg">
                        <p className="text-[10px] text-yellow-500/80 leading-relaxed">
                            Adjustments are applied in real-time to the shader. These are non-destructive and affect the visual output without altering the original image data.
                        </p>
                    </div>
                </div>
            )}
        </div>
    </div>
  );
};

export default AIPanel;