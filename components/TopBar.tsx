import React from 'react';
import { UndoIcon, RedoIcon, ClearIcon, SaveIcon } from './icons';

interface TopBarProps {
    brushSize: number;
    setBrushSize: (size: number) => void;
    brushOpacity: number;
    setBrushOpacity: (opacity: number) => void;
    handleUndo: () => void;
    handleRedo: () => void;
    handleClearCanvas: () => void;
    handleSaveImage: () => void;
}

const TopBar: React.FC<TopBarProps> = ({
    brushSize, setBrushSize, brushOpacity, setBrushOpacity,
    handleUndo, handleRedo, handleClearCanvas, handleSaveImage
}) => {
    return (
        <header className="h-14 bg-[var(--panel-bg)] border-b border-[var(--border-color)] flex items-center justify-between px-4 text-xs text-[var(--text-light)]">
            <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                    <label htmlFor="brush-size" className="text-[var(--text-dark)] font-semibold">Size:</label>
                    <input
                        id="brush-size" type="range" min="1" max="200" value={brushSize}
                        onChange={(e) => setBrushSize(Number(e.target.value))}
                        className="w-32 h-1.5 rounded-lg appearance-none cursor-pointer accent-blue-500 bg-black/20"
                    />
                    <span className="w-8 text-right">{brushSize}px</span>
                </div>
                <div className="flex items-center gap-2">
                    <label htmlFor="brush-opacity" className="text-[var(--text-dark)] font-semibold">Opacity:</label>
                    <input
                        id="brush-opacity" type="range" min="0" max="1" step="0.01" value={brushOpacity}
                        onChange={(e) => setBrushOpacity(Number(e.target.value))}
                        className="w-32 h-1.5 rounded-lg appearance-none cursor-pointer accent-blue-500 bg-black/20"
                    />
                    <span className="w-8 text-right">{Math.round(brushOpacity * 100)}%</span>
                </div>
            </div>
            <div className="flex items-center gap-2">
                 <button onClick={handleUndo} title="Undo" className="p-2 rounded-md text-[var(--text-dark)] hover:bg-[#555] hover:text-white transition-colors"><UndoIcon className="w-5 h-5" /></button>
                 <button onClick={handleRedo} title="Redo" className="p-2 rounded-md text-[var(--text-dark)] hover:bg-[#555] hover:text-white transition-colors"><RedoIcon className="w-5 h-5" /></button>
                 <button onClick={handleClearCanvas} title="Clear Layer" className="p-2 rounded-md text-[var(--text-dark)] hover:bg-[#555] hover:text-white transition-colors"><ClearIcon className="w-5 h-5" /></button>
                 <button onClick={handleSaveImage} title="Save Image" className="p-2 rounded-md text-[var(--text-dark)] hover:bg-[#555] hover:text-white transition-colors"><SaveIcon className="w-5 h-5" /></button>
            </div>
        </header>
    );
};

export default TopBar;
