import React, { useState, useCallback } from 'react';

interface ImportBrushModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreateBrush: (name: string, shape: string, grain?: string) => void;
}

const fileToDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
};

const DropZone: React.FC<{ onFileDrop: (dataUrl: string) => void; title: string; filePreview: string | null; }> = ({ onFileDrop, title, filePreview }) => {
    const [isDragging, setIsDragging] = useState(false);

    const handleDragEnter = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    }, []);

    const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
    }, []);

    const handleDrop = useCallback(async (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            const file = e.dataTransfer.files[0];
            if (file.type.startsWith('image/')) {
                const dataUrl = await fileToDataURL(file);
                onFileDrop(dataUrl);
            }
        }
    }, [onFileDrop]);

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            const file = e.target.files[0];
            if (file.type.startsWith('image/')) {
                const dataUrl = await fileToDataURL(file);
                onFileDrop(dataUrl);
            }
        }
    };


    return (
        <div 
            onDragEnter={handleDragEnter}
            onDragLeave={handleDragLeave}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            className={`relative w-full h-32 rounded-lg border-2 border-dashed flex items-center justify-center text-center transition-colors
                ${isDragging ? 'border-blue-500 bg-blue-500/10' : 'border-gray-500 bg-black/20'}`}
        >
            {filePreview ? (
                <img src={filePreview} alt="Preview" className="max-w-full max-h-full object-contain p-2 invert" />
            ) : (
                <p className="text-sm text-gray-400">{title}</p>
            )}
             <input type="file" onChange={handleFileSelect} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" accept="image/png, image/jpeg" />
        </div>
    );
};

const ImportBrushModal: React.FC<ImportBrushModalProps> = ({ isOpen, onClose, onCreateBrush }) => {
    const [brushName, setBrushName] = useState('');
    const [shape, setShape] = useState<string | null>(null);
    const [grain, setGrain] = useState<string | null>(null);

    if (!isOpen) return null;

    const handleCreate = () => {
        if (brushName && shape) {
            onCreateBrush(brushName, shape, grain || undefined);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 controls" onClick={onClose}>
            <div className="bg-[var(--panel-bg)] w-full max-w-md rounded-lg shadow-2xl text-white border border-[var(--border-color)]" onClick={(e) => e.stopPropagation()}>
                <h2 className="p-4 text-lg font-bold border-b border-[var(--border-color)] bg-[var(--panel-header)] rounded-t-lg">Import Brush</h2>
                
                <div className="p-6 space-y-4">
                    <div className="text-xs text-gray-400 p-3 bg-black/20 rounded-md">
                        <p className="font-bold mb-1">How to Import:</p>
                        <ul className="list-disc list-inside space-y-1">
                            <li><strong>Procreate (.brush):</strong> Rename file to ".zip", extract it, then upload `shape.png` and `grain.png`.</li>
                            <li><strong>Photoshop (.abr):</strong> Open brush settings, right-click the brush, export the tip and texture as PNG files.</li>
                        </ul>
                    </div>
                    
                    <div>
                        <label htmlFor="brush-name" className="block text-sm font-bold text-gray-300 mb-1">Brush Name</label>
                        <input
                            id="brush-name"
                            type="text"
                            value={brushName}
                            onChange={(e) => setBrushName(e.target.value)}
                            placeholder="e.g., My Favorite Inker"
                            className="w-full bg-black/30 rounded p-2 text-white border border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                             <h4 className="text-sm font-bold text-gray-300 mb-1">Brush Tip (Shape) <span className="text-red-500">*</span></h4>
                             <DropZone onFileDrop={setShape} title="Drop shape.png" filePreview={shape} />
                        </div>
                         <div>
                             <h4 className="text-sm font-bold text-gray-300 mb-1">Grain (Texture)</h4>
                             <DropZone onFileDrop={setGrain} title="Drop grain.png" filePreview={grain} />
                        </div>
                    </div>
                </div>

                <div className="p-4 flex justify-end space-x-2 bg-[var(--panel-header)] border-t border-[var(--border-color)] rounded-b-lg">
                    <button onClick={onClose} className="px-4 py-2 rounded font-semibold bg-gray-600 hover:bg-gray-700 transition-colors">Cancel</button>
                    <button 
                        onClick={handleCreate} 
                        disabled={!brushName || !shape}
                        className="px-4 py-2 rounded font-semibold bg-blue-600 hover:bg-blue-700 disabled:bg-gray-500 disabled:cursor-not-allowed transition-colors"
                    >
                        Create Brush
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ImportBrushModal;