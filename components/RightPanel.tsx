import React, { useState, useEffect, useRef } from 'react';
import type { Brush, Layer, BlendMode, BrushProperties } from '../types';
import { BrushCategory } from '../brush-library';
import LayersPanel from './LayersPanel';
import { brushTips, textures } from '../assets/textures';

interface RightPanelProps {
    color: string;
    setColor: (color: string) => void;
    activeBrush: Brush;
    setActiveBrush: (brush: Brush) => void;
    brushSettings: Partial<BrushProperties>;
    setBrushSettings: React.Dispatch<React.SetStateAction<Partial<BrushProperties>>>;
    brushLibrary: BrushCategory[];
    onImportBrush: () => void;
    layers: Layer[];
    activeLayerIndex: number;
    addLayer: () => void;
    deleteLayer: (index: number) => void;
    selectLayer: (index: number) => void;
    updateLayerProperty: <K extends keyof Layer>(index: number, property: K, value: Layer[K]) => void;
}

const ColorPanel: React.FC<{ color: string, setColor: (c: string) => void }> = ({ color, setColor }) => {
    return (
        <div className="bg-[var(--panel-bg)] text-xs text-[var(--text-light)]">
            <h3 className="p-2 font-bold text-center bg-[var(--panel-header)] border-b border-[var(--border-color)]">Color</h3>
            <div className="p-2 flex justify-center items-center">
                <div className="relative w-24 h-24 rounded-full border-4 border-[#555] overflow-hidden" style={{ background: 'conic-gradient(from 90deg, hsl(0, 100%, 50%), hsl(60, 100%, 50%), hsl(120, 100%, 50%), hsl(180, 100%, 50%), hsl(240, 100%, 50%), hsl(300, 100%, 50%), hsl(360, 100%, 50%))' }}>
                    <div className="absolute inset-0" style={{ background: 'radial-gradient(circle, white, transparent)' }}></div>
                    <div className="absolute inset-0" style={{ background: 'radial-gradient(circle, transparent, black)' }}></div>
                    <input
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                </div>
            </div>
             <div className="p-2 flex items-center space-x-2 border-t border-[var(--border-color)]">
                <div className="w-8 h-8 rounded border-2 border-[#555]" style={{ backgroundColor: color }}></div>
                <div className="font-mono uppercase text-sm">{color}</div>
            </div>
        </div>
    );
};

const BrushSettingsPanel: React.FC<{ 
    settings: Partial<BrushProperties>, 
    setSettings: React.Dispatch<React.SetStateAction<Partial<BrushProperties>>> 
}> = ({ settings, setSettings }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [userTips, setUserTips] = useState<{ name: string, source: string }[]>([]);

    const updateSetting = <K extends keyof BrushProperties>(key: K, value: BrushProperties[K] | undefined) => {
        setSettings(prev => ({...prev, [key]: value}));
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && (file.type === 'image/png' || file.type === 'image/jpeg')) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const dataURL = reader.result as string;
                setUserTips(prev => [...prev, { name: file.name, source: dataURL }]);
            };
            reader.readAsDataURL(file);
        }
    };
    
    const builtInShapes: { name: string, type: BrushProperties['shape'], source?: string }[] = [
        { name: 'Round', type: 'round' },
        { name: 'Square', type: 'square' },
        ...Object.keys(brushTips).map(key => ({ name: key.charAt(0).toUpperCase() + key.slice(1), type: 'image' as 'image', source: key }))
    ];

    const customShapes = userTips.map(tip => ({ name: 'Custom', type: 'image' as 'image', source: tip.source }));

    const allShapes = [...builtInShapes, ...customShapes];

    return (
        <div className="bg-[var(--panel-bg)] text-xs text-[var(--text-light)]">
            <h3 className="p-2 font-bold text-center bg-[var(--panel-header)] border-b border-[var(--border-color)]">Brush Settings</h3>
            <div className="p-2 space-y-3">
                <div>
                    <label className="font-bold text-[var(--text-dark)]">Shape</label>
                    <div className="grid grid-cols-5 gap-1 mt-1">
                        {allShapes.map(s => (
                             <button key={s.source || s.name} onClick={() => {
                                updateSetting('shape', s.type);
                                updateSetting('shapeSource', s.source);
                             }}
                             className={`h-8 rounded border-2 ${ (settings.shape === s.type && settings.shapeSource === s.source) ? 'border-blue-500 bg-blue-500/30' : 'border-transparent bg-black/20 hover:bg-black/40'}`}>
                                 {s.source?.startsWith('data:image') ? <img src={s.source} alt="custom tip" className="w-full h-full object-contain p-1 invert" /> :
                                  s.source ? <img src={brushTips[s.source]} alt={s.name} className="w-full h-full object-contain p-1 invert" /> : 
                                  s.name.charAt(0)}
                             </button>
                        ))}
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="h-8 rounded border-2 border-dashed border-gray-500 text-gray-500 hover:bg-gray-600 hover:text-white transition-colors"
                            title="Upload Custom Tip">
                            +
                        </button>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/png, image/jpeg" />
                    </div>
                </div>
                
                {/* CONTEXTUAL REALISTIC PAINTING SETTINGS */}
                {settings.engine === 'wetMix' && (
                     <div className="p-2 border-t border-black/20 mt-3 space-y-2">
                         <h4 className="font-bold text-[var(--text-dark)] -mx-2 -mt-2 mb-1 px-2 py-1 bg-black/10">Wet Mix Settings</h4>
                        <div>
                            <div className="flex justify-between items-center mb-1">
                                <label className="font-bold text-[var(--text-dark)]">Wetness</label>
                                <span className="text-xs text-[var(--text-dark)] font-mono">{Math.round((settings.wetness ?? 0.5) * 100)}%</span>
                            </div>
                            <input type="range" min="0" max="1" step="0.01" value={settings.wetness ?? 0.5} 
                                onChange={e => updateSetting('wetness', parseFloat(e.target.value))}
                                className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-blue-500 bg-black/20"
                                title="How much existing color is picked up and mixed in." />
                        </div>
                        <div>
                            <div className="flex justify-between items-center mb-1">
                                <label className="font-bold text-[var(--text-dark)]">Flow</label>
                                <span className="text-xs text-[var(--text-dark)] font-mono">{Math.round((settings.flow ?? 1.0) * 100)}%</span>
                            </div>
                            <input type="range" min="0" max="1" step="0.01" value={settings.flow ?? 1.0} 
                                onChange={e => updateSetting('flow', parseFloat(e.target.value))}
                                className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-blue-500 bg-black/20"
                                title="How much paint is applied on each dab." />
                        </div>
                     </div>
                )}
                {settings.engine === 'paletteKnife' && (
                    <div className="p-2 border-t border-black/20 mt-3 space-y-2">
                        <h4 className="font-bold text-[var(--text-dark)] -mx-2 -mt-2 mb-1 px-2 py-1 bg-black/10">Palette Knife Settings</h4>
                        <div>
                            <div className="flex justify-between items-center mb-1">
                                <label className="font-bold text-[var(--text-dark)]">Pull</label>
                                <span className="text-xs text-[var(--text-dark)] font-mono">{Math.round((settings.pull ?? 0.5) * 100)}%</span>
                            </div>
                            <input type="range" min="0" max="1" step="0.01" value={settings.pull ?? 0.5} 
                                onChange={e => updateSetting('pull', parseFloat(e.target.value))}
                                className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-blue-500 bg-black/20"
                                title="How much the knife drags existing paint." />
                        </div>
                    </div>
                )}


                <div>
                    <div className="flex justify-between items-center mb-1">
                        <label className="font-bold text-[var(--text-dark)]">Hardness</label>
                        <span className="text-xs text-[var(--text-dark)] font-mono">{Math.round((settings.hardness ?? 1) * 100)}%</span>
                    </div>
                    <input type="range" min="0" max="1" step="0.01" value={settings.hardness ?? 1} 
                        disabled={settings.shape !== 'round'}
                        onChange={e => updateSetting('hardness', parseFloat(e.target.value))}
                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-blue-500 bg-black/20 disabled:opacity-50"
                        title="Controls the softness of the brush edge. Only for round brushes." />
                </div>
                 <div>
                    <div className="flex justify-between items-center mb-1">
                        <label className="font-bold text-[var(--text-dark)]">Rotation</label>
                        <span className="text-xs text-[var(--text-dark)] font-mono">{Math.round((settings.angle ?? 0) * 180 / Math.PI)}°</span>
                    </div>
                    <input type="range" min="0" max={Math.PI * 2} step="0.01" value={settings.angle ?? 0} 
                        onChange={e => updateSetting('angle', parseFloat(e.target.value))}
                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-blue-500 bg-black/20"
                        title="Rotates the brush tip." />
                </div>
                 <div>
                    <div className="flex justify-between items-center mb-1">
                        <label className="font-bold text-[var(--text-dark)]">Spacing</label>
                        <span className="text-xs text-[var(--text-dark)] font-mono">{Math.round((settings.spacing ?? 0.1) * 100)}%</span>
                    </div>
                    <input type="range" min="0.1" max="2" step="0.01" value={settings.spacing ?? 0.1} 
                        onChange={e => updateSetting('spacing', parseFloat(e.target.value))}
                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-blue-500 bg-black/20"
                        title="Adjusts the distance between brush marks." />
                </div>
                 <div>
                    <div className="flex justify-between items-center mb-1">
                        <label className="font-bold text-[var(--text-dark)]">Jitter</label>
                        <span className="text-xs text-[var(--text-dark)] font-mono">{(settings.scatter ?? 0).toFixed(1)}</span>
                    </div>
                    <input type="range" min="0" max="5" step="0.1" value={settings.scatter ?? 0} 
                        onChange={e => updateSetting('scatter', parseFloat(e.target.value))}
                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-blue-500 bg-black/20"
                        title="Adds random scattering to the brush stroke." />
                </div>
                
                <div>
                    <div className="flex justify-between items-center mb-1">
                        <label className="font-bold text-[var(--text-dark)]" title="Controls how much pen tilt affects brush size. 0 = off.">Tilt Sensitivity</label>
                        <span className="text-xs text-[var(--text-dark)] font-mono">{(settings.tiltSensitivity ?? 0).toFixed(1)}</span>
                    </div>
                    <input type="range" min="0" max="5" step="0.1" value={settings.tiltSensitivity ?? 0} 
                        onChange={e => updateSetting('tiltSensitivity', parseFloat(e.target.value))}
                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-blue-500 bg-black/20"
                        title="Controls how much the angle of your pen affects the brush size. 0 = off." />
                </div>

                <div>
                    <div className="flex justify-between items-center">
                        <label className="font-bold text-[var(--text-dark)]" title="Seed for procedural generation (e.g., jitter).">Procedural Seed</label>
                        <button 
                            onClick={() => updateSetting('proceduralSeed', Math.floor(Math.random() * 99999))} 
                            title="Randomize Seed" 
                            className="text-lg hover:scale-125 transition-transform p-1">
                            🎲
                        </button>
                    </div>
                    <input type="number" min="0" value={settings.proceduralSeed ?? 0} 
                        onChange={e => updateSetting('proceduralSeed', parseInt(e.target.value) || 0)}
                        className="w-full bg-black/20 rounded p-1 text-center font-mono text-xs mt-1" />
                </div>

                <div>
                    <label className="font-bold text-[var(--text-dark)]" htmlFor="texture-select">Texture</label>
                    <select
                        id="texture-select"
                        value={settings.texture || 'none'}
                        onChange={e => updateSetting('texture', e.target.value === 'none' ? undefined : e.target.value)}
                        className="w-full mt-1 p-1 rounded-sm border bg-[#333] border-black/50 text-[var(--text-light)] focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    >
                        <option value="none">None</option>
                        {Object.keys(textures).map(key => (
                            <option key={key} value={key}>
                                {key.charAt(0).toUpperCase() + key.slice(1)}
                            </option>
                        ))}
                    </select>
                </div>

                {settings.isPattern && (
                    <div className="p-2 border-t border-black/20 mt-3 space-y-2">
                        <h4 className="font-bold text-[var(--text-dark)] -mx-2 -mt-2 mb-1 px-2 py-1 bg-black/10">Screentone Settings</h4>
                        <div>
                            <label className="font-bold text-[var(--text-dark)]">Type</label>
                            <div className="flex gap-1 mt-1">
                                <button
                                    onClick={() => updateSetting('patternDetails', { ...settings.patternDetails!, type: 'dots' })}
                                    className={`flex-1 p-1 rounded ${settings.patternDetails?.type === 'dots' ? 'bg-blue-500 text-white' : 'bg-black/20 hover:bg-black/40'}`}
                                >
                                    Dots
                                </button>
                                <button
                                    onClick={() => updateSetting('patternDetails', { ...settings.patternDetails!, type: 'lines' })}
                                    className={`flex-1 p-1 rounded ${settings.patternDetails?.type === 'lines' ? 'bg-blue-500 text-white' : 'bg-black/20 hover:bg-black/40'}`}
                                >
                                    Lines
                                </button>
                            </div>
                        </div>
                        <div>
                            <div className="flex justify-between items-center mb-1 mt-2">
                                <label className="font-bold text-[var(--text-dark)]">Density</label>
                                <span className="text-xs text-[var(--text-dark)] font-mono">{settings.patternDetails?.density ?? 0}%</span>
                            </div>
                            <input
                                type="range"
                                min="5"
                                max="95"
                                step="1"
                                value={settings.patternDetails?.density ?? 50}
                                onChange={e => updateSetting('patternDetails', { ...(settings.patternDetails || {type: 'dots'}), density: parseInt(e.target.value) })}
                                className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-blue-500 bg-black/20"
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};


const BrushPreview: React.FC<{ brush: Brush }> = React.memo(({ brush }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        const props = brush.properties;
        const startX = w * 0.15;
        const endX = w * 0.85;
        const y = h / 2;
        const baseSize = h * 0.5;

        for (let i = 0; i <= 1; i += 0.05) {
            const x = startX + (endX - startX) * i;
            // Simulate pressure taper
            const pressure = Math.sin(i * Math.PI);
            const size = props.pressureSize ? baseSize * pressure : baseSize * 0.6;
            
            ctx.fillStyle = '#d1d1d1';
            ctx.globalAlpha = (props.pressureOpacity ? pressure : 1) * props.baseOpacity;
            ctx.beginPath();
            if (props.shape === 'round') {
                ctx.arc(x, y, Math.max(0.5, size / 2), 0, 2 * Math.PI);
            } else {
                ctx.rect(x - size / 2, y - size / 2, size, size);
            }
            ctx.fill();
        }
    }, [brush]);

    return <canvas ref={canvasRef} width="50" height="25" className="bg-black/20 rounded-sm"></canvas>
});

const BrushItem: React.FC<{ brush: Brush; isActive: boolean; onClick: () => void; }> = ({ brush, isActive, onClick }) => (
    <button onClick={onClick}
        className={`w-full text-left p-1 rounded-sm flex items-center space-x-2 transition-colors ${isActive ? 'bg-blue-500/80 text-white' : 'hover:bg-[#555]'}`}>
        <BrushPreview brush={brush} />
        <span className="flex-1 truncate">{brush.name}</span>
    </button>
);

const CategoryView: React.FC<{ category: BrushCategory; activeBrush: Brush; setBrush: (b: Brush) => void; level?: number; }> = ({ category, activeBrush, setBrush, level = 0 }) => {
    const [isOpen, setIsOpen] = useState(level < 1 || category.name === 'Imported Brushes');

    return (
        <div>
            <button onClick={() => setIsOpen(!isOpen)}
                className="w-full text-left p-1.5 font-bold text-[var(--text-dark)] bg-[#404040] flex items-center justify-between hover:bg-[#4f4f4f] transition-colors">
                <span>{category.name}</span>
                <span className={`transform transition-transform duration-200 ${isOpen ? 'rotate-0' : '-rotate-90'}`}>▼</span>
            </button>
            {isOpen && (
                <div className="p-1 pl-2 space-y-0.5 border-l-2 border-[#404040]">
                    {category.brushes?.map(brush => (
                        <BrushItem key={brush.id} brush={brush} isActive={activeBrush.id === brush.id} onClick={() => setBrush(brush)} />
                    ))}
                    {category.subCategories?.map(subCat => (
                        <CategoryView key={subCat.name} category={subCat} activeBrush={activeBrush} setBrush={setBrush} level={level + 1} />
                    ))}
                </div>
            )}
        </div>
    )
}

const BrushPanel: React.FC<{ 
    activeBrush: Brush, 
    setBrush: (b: Brush) => void,
    brushLibrary: BrushCategory[],
    onImportBrush: () => void
}> = ({ activeBrush, setBrush, brushLibrary, onImportBrush }) => {
    return (
         <div className="flex flex-col h-full text-xs bg-[var(--panel-bg)] text-[var(--text-light)]">
            <div className="p-1 border-b border-[var(--border-color)]">
                 <button onClick={onImportBrush} className="w-full bg-[var(--panel-header)] hover:bg-[#6f6f6f] font-bold py-1.5 px-4 rounded-sm transition-colors duration-200">
                    + Import Brush
                </button>
            </div>
            <div className="flex-grow overflow-y-auto">
                {brushLibrary.map(category => (
                    <CategoryView key={category.name} category={category} activeBrush={activeBrush} setBrush={setBrush} />
                ))}
            </div>
        </div>
    );
};

const RightPanel: React.FC<RightPanelProps> = (props) => {
    const [activeTab, setActiveTab] = useState<'brushes' | 'layers'>('brushes');

    const currentBrushProps = { ...props.activeBrush.properties, ...props.brushSettings };

    return (
        <aside className="w-72 h-full bg-gray-700 flex flex-col border-l border-[var(--border-color)] text-xs">
            <div>
                <ColorPanel color={props.color} setColor={props.setColor} />
            </div>
            <div className="border-t border-[var(--border-color)]">
                <BrushSettingsPanel settings={currentBrushProps} setSettings={props.setBrushSettings} />
            </div>
            <div className="flex-grow border-t border-[var(--border-color)] overflow-hidden flex flex-col">
                <div className="flex-shrink-0 flex">
                    <button onClick={() => setActiveTab('brushes')} className={`flex-1 p-2 font-bold text-center ${activeTab === 'brushes' ? 'bg-[var(--panel-bg)] text-white' : 'bg-[var(--panel-header)] text-[var(--text-dark)] hover:bg-[#6f6f6f]'}`}>
                        Brushes
                    </button>
                    <button onClick={() => setActiveTab('layers')} className={`flex-1 p-2 font-bold text-center ${activeTab === 'layers' ? 'bg-[var(--panel-bg)] text-white' : 'bg-[var(--panel-header)] text-[var(--text-dark)] hover:bg-[#6f6f6f]'}`}>
                        Layers
                    </button>
                </div>
                 <div className="flex-grow overflow-y-auto">
                    {activeTab === 'brushes' && <BrushPanel activeBrush={props.activeBrush} setBrush={props.setActiveBrush} brushLibrary={props.brushLibrary} onImportBrush={props.onImportBrush} />}
                    {activeTab === 'layers' && <LayersPanel {...props} />}
                 </div>
            </div>
        </aside>
    );
};

export default RightPanel;