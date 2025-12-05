import React from 'react';
import type { Layer, BlendMode } from '../types';
import { EyeOpenIcon, EyeClosedIcon, ClearIcon } from './icons';

interface LayersPanelProps {
    layers: Layer[];
    activeLayerIndex: number;
    addLayer: () => void;
    deleteLayer: (index: number) => void;
    selectLayer: (index: number) => void;
    updateLayerProperty: <K extends keyof Layer>(index: number, property: K, value: Layer[K]) => void;
}

const blendModes: { value: BlendMode, label: string }[] = [
    { value: 'source-over', label: 'Normal' }, { value: 'multiply', label: 'Multiply' },
    { value: 'screen', label: 'Screen' }, { value: 'overlay', label: 'Overlay' },
    { value: 'darken', label: 'Darken' }, { value: 'lighten', label: 'Lighten' },
    { value: 'color-dodge', label: 'Color Dodge' }, { value: 'color-burn', label: 'Color Burn' },
    { value: 'hard-light', label: 'Hard Light' }, { value: 'soft-light', label: 'Soft Light' },
    { value: 'difference', label: 'Difference' }, { value: 'exclusion', label: 'Exclusion' },
    { value: 'lighter', label: 'Lighter (Add)' },
];

const LayersPanel: React.FC<LayersPanelProps> = ({
    layers, activeLayerIndex, addLayer, deleteLayer, selectLayer, updateLayerProperty
}) => {
    return (
        <div className="flex flex-col h-full text-xs bg-[var(--panel-bg)] text-[var(--text-light)]">
            <h3 className="p-2 font-bold text-center bg-[var(--panel-header)] border-b border-[var(--border-color)]">Layers</h3>
            <div className="flex-grow overflow-y-auto p-1 space-y-1">
                {layers.slice().reverse().map((layer, revIndex) => {
                    const index = layers.length - 1 - revIndex;
                    const isActive = activeLayerIndex === index;
                    return (
                        <div key={layer.id} onClick={() => selectLayer(index)}
                            className={`p-1.5 rounded-sm cursor-pointer flex flex-col space-y-2 border ${isActive ? 'bg-blue-500/30 border-blue-500' : 'bg-[#555] border-transparent hover:bg-[#666]'}`}>
                            <div className="flex items-center justify-between space-x-2">
                               <input type="text" value={layer.name}
                                    onChange={(e) => updateLayerProperty(index, 'name', e.target.value)}
                                    onClick={(e) => e.stopPropagation()}
                                    className={`bg-transparent font-semibold w-full focus:outline-none focus:ring-1 focus:ring-blue-500 rounded px-1 ${isActive ? 'text-white' : 'text-[var(--text-light)]'}`} />
                                <div className="flex items-center space-x-1.5">
                                    <button onClick={(e) => { e.stopPropagation(); updateLayerProperty(index, 'isVisible', !layer.isVisible); }}
                                        className="text-[var(--text-dark)] hover:text-white" title={layer.isVisible ? "Hide" : "Show"}>
                                        {layer.isVisible ? <EyeOpenIcon className="w-4 h-4" /> : <EyeClosedIcon className="w-4 h-4" />}
                                    </button>
                                    <button onClick={(e) => { e.stopPropagation(); deleteLayer(index); }}
                                        className="text-[var(--text-dark)] hover:text-red-400" title="Delete Layer">
                                        <ClearIcon className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                             <div className="grid grid-cols-2 gap-2 items-center text-[10px]">
                                 <div>
                                    <label className="font-bold text-[var(--text-dark)]">Opacity</label>
                                     <input type="range" min="0" max="1" step="0.01" value={layer.opacity}
                                        onChange={(e) => updateLayerProperty(index, 'opacity', Number(e.target.value))}
                                        onClick={(e) => e.stopPropagation()}
                                        className="w-full h-1.5 rounded-lg appearance-none cursor-pointer accent-blue-500 bg-black/20" />
                                 </div>
                                 <div>
                                    <label className="font-bold text-[var(--text-dark)]">Blend</label>
                                    <select value={layer.blendMode}
                                        onChange={(e) => updateLayerProperty(index, 'blendMode', e.target.value as BlendMode)}
                                        onClick={(e) => e.stopPropagation()}
                                        className="w-full p-0.5 rounded-sm border bg-[#333] border-black/50 text-[var(--text-light)] focus:ring-1 focus:ring-blue-500 focus:outline-none">
                                        {blendModes.map(mode => <option key={mode.value} value={mode.value}>{mode.label}</option>)}
                                    </select>
                                </div>
                            </div>
                        </div>
                    )
                })}
            </div>
            <div className="p-1 border-t border-[var(--border-color)]">
                <button onClick={addLayer}
                    className="w-full bg-[var(--panel-header)] hover:bg-[#6f6f6f] font-bold py-1.5 px-4 rounded-sm transition-colors duration-200">
                    + Add Layer
                </button>
            </div>
        </div>
    );
};

export default LayersPanel;